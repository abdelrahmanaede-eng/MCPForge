import crypto from 'node:crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { generateMcpProject } from '../lib/generator/mcp-generator';
import { validateGeneratedProject } from '../lib/generator/validator';
import {
  buildSpecFromManualEndpoints,
  parseOpenAPISpec,
} from '../lib/openapi/parser';
import { redactString } from '../lib/security';
import type { ApiProjectConfig, NormalizedOpenAPI, ToolDefinition } from '../lib/types';
import { createAIProvider, getPlatformProviderStatus } from './ai/provider-factory';
import { runRoutedAnalysis } from './ai/provider-router';
import { AIProviderError } from './ai/providers/base-provider';
import { logEvent } from './logger';
import { createRateLimiter } from './rate-limit';
import { fetchOpenApiSpecSafely } from './ssrf';
import { buildSecureZip } from './zip';

function timingSafeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

const ParseSpecBodySchema = z.object({
  content: z.string().min(1).max(5_200_000),
  sourceType: z.enum(['json', 'yaml']).optional(),
});

const ImportUrlSchema = z.object({
  url: z.string().url().max(2048),
});

const ManualSpecSchema = z.object({
  meta: z.object({
    title: z.string().min(1).max(160),
    description: z.string().max(1000).default(''),
    version: z.string().max(40).default('1.0.0'),
    baseUrl: z.string().max(500).default(''),
  }),
  endpoints: z
    .array(
      z.object({
        method: z.enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS']),
        path: z.string().min(1).max(240),
        summary: z.string().min(1).max(200),
        description: z.string().max(800).optional(),
        tag: z.string().max(60).optional(),
        requiresAuth: z.boolean().optional(),
        parameters: z
          .array(
            z.object({
              name: z.string().min(1).max(80),
              in: z.enum(['path', 'query', 'header']),
              type: z.enum(['string', 'integer', 'number', 'boolean']),
              required: z.boolean(),
              description: z.string().max(300).optional(),
            })
          )
          .optional(),
        requestBodyFields: z
          .array(
            z.object({
              name: z.string().min(1).max(80),
              type: z.enum(['string', 'integer', 'number', 'boolean', 'object', 'array']),
              required: z.boolean(),
              description: z.string().max(300).optional(),
            })
          )
          .optional(),
      })
    )
    .min(1)
    .max(200),
});

const ByokEntrySchema = z.object({
  apiKey: z.string().max(300).optional(),
  model: z.string().max(120).optional(),
});

const AnalyzeRequestSchema = z.object({
  spec: z.custom<NormalizedOpenAPI>(
    (val) => typeof val === 'object' && val !== null && Array.isArray((val as NormalizedOpenAPI).endpoints)
  ),
  provider: z.enum(['auto', 'gemini', 'groq', 'openrouter', 'deterministic']).default('auto'),
  byokApiKey: z.string().max(300).optional(),
  modelOverride: z.string().max(120).optional(),
  byokKeys: z
    .object({
      gemini: ByokEntrySchema.optional(),
      groq: ByokEntrySchema.optional(),
      openrouter: ByokEntrySchema.optional(),
    })
    .optional(),
  useOnlyOwnKeys: z.boolean().optional(),
});

const TestKeySchema = z.object({
  provider: z.enum(['gemini', 'groq', 'openrouter']),
  apiKey: z.string().min(4).max(300),
  model: z.string().max(120).optional(),
});

const GenerateRequestSchema = z.object({
  config: z.custom<ApiProjectConfig>(
    (val) => typeof val === 'object' && val !== null && typeof (val as ApiProjectConfig).serverName === 'string'
  ),
  tools: z.custom<ToolDefinition[]>((val) => Array.isArray(val)),
});

export function createApiApp(): express.Express {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Security headers (no X-Frame-Options so preview iframe works cleanly)
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    next();
  });

  app.use(express.json({ limit: '6mb' }));

  const generalLimiter = createRateLimiter({
    windowMs: 60_000,
    maxRequests: 60,
    prefix: 'api',
  });

  const aiLimiter = createRateLimiter({
    windowMs: 60_000,
    maxRequests: 15,
    prefix: 'ai',
  });

  app.use('/api', generalLimiter);

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: 'mcpforge',
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/providers/status', (_req: Request, res: Response) => {
    res.json(getPlatformProviderStatus());
  });

  app.post('/api/spec/parse', (req: Request, res: Response) => {
    const parsedBody = ParseSpecBodySchema.safeParse(req.body);
    if (!parsedBody.success) {
      res.status(400).json({ error: 'Provide a non-empty OpenAPI JSON or YAML specification (max 5 MB).' });
      return;
    }

    try {
      const spec = parseOpenAPISpec(parsedBody.data.content, parsedBody.data.sourceType);
      logEvent('info', 'Parsed OpenAPI specification', {
        title: spec.title,
        endpoints: spec.summary.totalEndpoints,
        sourceType: spec.sourceType,
      });
      res.json({ spec });
    } catch (err) {
      res.status(400).json({
        error: redactString((err as Error).message || 'Failed to parse specification.'),
      });
    }
  });

  app.post('/api/spec/import-url', async (req: Request, res: Response) => {
    const parsedBody = ImportUrlSchema.safeParse(req.body);
    if (!parsedBody.success) {
      res.status(400).json({ error: 'Please enter a valid HTTP or HTTPS specification URL.' });
      return;
    }

    try {
      const fetched = await fetchOpenApiSpecSafely(parsedBody.data.url);
      const spec = parseOpenAPISpec(fetched.text, 'url');
      logEvent('info', 'Imported OpenAPI specification from URL', {
        host: new URL(fetched.finalUrl).hostname,
        endpoints: spec.summary.totalEndpoints,
      });
      res.json({ spec, finalUrl: fetched.finalUrl });
    } catch (err) {
      logEvent('warn', 'OpenAPI URL import rejected or failed', {
        reason: (err as Error).message,
      });
      res.status(400).json({
        error: redactString((err as Error).message || 'Could not import specification URL.'),
      });
    }
  });

  app.post('/api/spec/manual', (req: Request, res: Response) => {
    const parsed = ManualSpecSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid manual endpoint definition.' });
      return;
    }

    try {
      const spec = buildSpecFromManualEndpoints(parsed.data.meta, parsed.data.endpoints);
      res.json({ spec });
    } catch (err) {
      res.status(400).json({ error: redactString((err as Error).message) });
    }
  });

  app.post('/api/ai/analyze', aiLimiter, async (req: Request, res: Response) => {
    const parsed = AnalyzeRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid analysis request payload.' });
      return;
    }

    const { spec, provider, byokApiKey, modelOverride, byokKeys, useOnlyOwnKeys } = parsed.data;
    const headerByok =
      typeof req.headers['x-byok-api-key'] === 'string'
        ? req.headers['x-byok-api-key'].trim()
        : undefined;
    const effectiveByok = byokApiKey?.trim() || headerByok;
    const hasAnyByok =
      Boolean(effectiveByok) ||
      Boolean(byokKeys?.gemini?.apiKey?.trim()) ||
      Boolean(byokKeys?.groq?.apiKey?.trim()) ||
      Boolean(byokKeys?.openrouter?.apiKey?.trim());

    const adminPasscode = process.env.PLATFORM_ADMIN_PASSCODE?.trim();
    const isUsingPlatformKeys =
      !hasAnyByok && !useOnlyOwnKeys && provider !== 'deterministic';
    if (isUsingPlatformKeys && adminPasscode) {
      const supplied =
        typeof req.headers['x-platform-passcode'] === 'string'
          ? req.headers['x-platform-passcode'].trim()
          : '';
      if (!supplied || !timingSafeCompare(supplied, adminPasscode)) {
        res.status(403).json({
          error:
            'Platform AI keys are protected. Add your own API key in Configuration or enter the workspace passcode.',
        });
        return;
      }
    }

    try {
      const analysis = await runRoutedAnalysis(spec, {
        requestedProvider: provider,
        byokApiKey: effectiveByok,
        modelOverride: modelOverride?.trim() || undefined,
        byokKeys,
        useOnlyOwnKeys,
      });
      res.json({ analysis });
    } catch (err) {
      if (err instanceof AIProviderError) {
        const status =
          err.kind === 'auth_invalid'
            ? 401
            : err.kind === 'rate_limit'
              ? 429
              : err.kind === 'missing_key'
                ? 400
                : 502;
        res.status(status).json({
          error: redactString(err.message),
          provider: err.provider,
          kind: err.kind,
        });
        return;
      }
      logEvent('error', 'Unexpected error during AI analysis', {
        error: (err as Error).message,
      });
      res.status(500).json({ error: 'Analysis failed unexpectedly. Try deterministic mode or retry.' });
    }
  });

  app.post('/api/ai/test-key', aiLimiter, async (req: Request, res: Response) => {
    const parsed = TestKeySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, error: 'Please enter a valid provider and API key.' });
      return;
    }

    const { provider, apiKey, model } = parsed.data;
    try {
      const minimalSpec = parseOpenAPISpec(
        JSON.stringify({
          openapi: '3.0.3',
          info: { title: 'Key Check API', version: '1.0.0' },
          paths: {
            '/health': {
              get: { operationId: 'checkHealth', summary: 'Health check', responses: { '200': { description: 'OK' } } },
            },
          },
        }),
        'json'
      );
      const instance = createAIProvider(provider, {
        byokApiKey: apiKey.trim(),
        modelOverride: model?.trim() || undefined,
        timeoutMs: 12_000,
      });
      await instance.analyzeOpenAPI(minimalSpec);
      res.json({ ok: true, provider, model: instance.model });
    } catch (err) {
      const msg =
        err instanceof AIProviderError
          ? redactString(err.message)
          : redactString((err as Error).message || 'Key verification failed.');
      res.status(400).json({ ok: false, error: msg });
    }
  });

  app.post('/api/mcp/generate', (req: Request, res: Response) => {
    const parsed = GenerateRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid project configuration or tools list.' });
      return;
    }

    try {
      const files = generateMcpProject(parsed.data.config, parsed.data.tools);
      const validation = validateGeneratedProject(parsed.data.config, parsed.data.tools, files);
      res.json({ files, validation });
    } catch (err) {
      logEvent('error', 'MCP generation failed', { error: (err as Error).message });
      res.status(500).json({ error: redactString((err as Error).message) });
    }
  });

  app.post('/api/mcp/export', async (req: Request, res: Response) => {
    const parsed = GenerateRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid export request payload.' });
      return;
    }

    try {
      const files = generateMcpProject(parsed.data.config, parsed.data.tools);
      const validation = validateGeneratedProject(parsed.data.config, parsed.data.tools, files);
      if (validation.secretFindings.length > 0) {
        res.status(400).json({
          error: 'Export blocked because potential credentials were detected in the generated files.',
          secretFindings: validation.secretFindings,
        });
        return;
      }

      const zipResult = await buildSecureZip(parsed.data.config.serverName, files);
      logEvent('info', 'Exported MCP server ZIP', {
        serverName: zipResult.rootFolder,
        fileCount: zipResult.fileCount,
        bytes: zipResult.buffer.byteLength,
      });

      res.setHeader('Content-Type', 'application/zip');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${zipResult.rootFolder}.zip"`
      );
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'no-store');
      res.send(zipResult.buffer);
    } catch (err) {
      logEvent('error', 'MCP export failed', { error: (err as Error).message });
      res.status(400).json({ error: redactString((err as Error).message) });
    }
  });

  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    logEvent('error', 'Unhandled server error', { error: err.message });
    res.status(500).json({ error: 'An internal server error occurred.' });
  });

  return app;
}
