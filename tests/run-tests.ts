import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { generateClientConfigs } from '../src/lib/generator/client-configs';
import {
  applyAISuggestionsToTools,
  generateDeterministicTools,
} from '../src/lib/generator/deterministic-tools';
import { generateMcpProject } from '../src/lib/generator/mcp-generator';
import { validateGeneratedProject } from '../src/lib/generator/validator';
import {
  buildSpecFromManualEndpoints,
  chunkEndpoints,
  parseOpenAPISpec,
} from '../src/lib/openapi/parser';
import { SAMPLE_SPECS } from '../src/lib/sample-specs';
import { isSafePackagePath, redactObject, redactString, scanForSecrets } from '../src/lib/security';
import type { ApiProjectConfig } from '../src/lib/types';
import { runRoutedAnalysis } from '../src/server/ai/provider-router';
import { AIProviderError, type AIProvider } from '../src/server/ai/providers/base-provider';
import { assertSafeRemoteUrl, isBlockedIpAddress } from '../src/server/ssrf';
import { buildSecureZip } from '../src/server/zip';

function makeTestConfig(baseUrl = 'https://api.northwind-erp.example.com/v2'): ApiProjectConfig {
  return {
    projectName: 'Northwind ERP',
    apiName: 'Northwind ERP Commerce API',
    apiDescription: 'Customers, orders, invoices, and inventory.',
    baseUrl,
    apiVersion: '2.1.0',
    specUrl: '',
    serverName: 'northwind-erp-mcp',
    packageName: 'northwind_erp_mcp',
    timeoutSeconds: 30,
    customHeaders: [{ name: 'X-Client-App', value: 'mcpforge-test' }],
    apiNotes: '',
    tenantId: 'tenant-demo',
    apiRestrictions: '',
    transportMode: 'both',
    httpPort: 8000,
    auth: {
      type: 'bearer',
      headerName: 'X-API-Key',
      queryParamName: 'api_key',
      tokenPrefix: 'Bearer',
      oauthTokenUrl: '',
      oauthScopes: '',
    },
  };
}

// ---------------------------------------------------------------------------
// 1. OpenAPI Parser Tests
// ---------------------------------------------------------------------------
test('parses valid OpenAPI 3.0 JSON sample specification', () => {
  const sample = SAMPLE_SPECS.find((s) => s.id === 'erp-orders')!;
  const spec = parseOpenAPISpec(sample.content, 'json');
  assert.equal(spec.title, 'Northwind ERP Commerce API');
  assert.equal(spec.specVersion, '3.0.3');
  assert.equal(spec.summary.totalEndpoints, 8);
  assert.equal(spec.summary.methodCounts.GET, 6);
  assert.equal(spec.summary.methodCounts.POST, 1);
  assert.equal(spec.summary.methodCounts.DELETE, 1);
  assert.equal(spec.summary.dangerousCount, 1);
  assert.ok(spec.summary.requiresReviewCount >= 1); // GET /inventory/sync triggers review
  const listCustomers = spec.endpoints.find((e) => e.operationId === 'list_customers');
  assert.ok(listCustomers);
  assert.equal(listCustomers.pagination.supported, true);
  assert.equal(listCustomers.pagination.style, 'page');
});

test('parses valid OpenAPI 3.0 YAML sample specification', () => {
  const sample = SAMPLE_SPECS.find((s) => s.id === 'hr-people')!;
  const spec = parseOpenAPISpec(sample.content, 'yaml');
  assert.equal(spec.title, 'PeopleOps HR API');
  assert.equal(spec.summary.totalEndpoints, 5);
  assert.equal(spec.summary.securitySchemes[0]?.type, 'apiKey');
  assert.equal(spec.summary.methodCounts.DELETE, 1);
});

test('parses Swagger 2.0 specification with body and query parameters', () => {
  const swagger2 = JSON.stringify({
    swagger: '2.0',
    info: { title: 'Legacy Inventory', version: '1.0' },
    host: 'legacy.example.com',
    basePath: '/api',
    schemes: ['https'],
    paths: {
      '/products': {
        post: {
          summary: 'Create product',
          parameters: [
            {
              in: 'body',
              name: 'body',
              required: true,
              schema: {
                type: 'object',
                required: ['sku'],
                properties: { sku: { type: 'string' }, qty: { type: 'integer' } },
              },
            },
          ],
          responses: { '201': { description: 'Created' } },
        },
      },
    },
  });
  const spec = parseOpenAPISpec(swagger2);
  assert.equal(spec.baseUrl, 'https://legacy.example.com/api');
  assert.equal(spec.endpoints.length, 1);
  assert.ok(spec.endpoints[0].requestBody);
  assert.equal(spec.endpoints[0].riskCategory, 'write');
});

test('rejects invalid specification and handles missing operationIds/descriptions', () => {
  assert.throws(() => parseOpenAPISpec('{"foo":"bar"}'));
  assert.throws(() => parseOpenAPISpec(''));

  const minimal = JSON.stringify({
    openapi: '3.0.0',
    info: { title: 'Bare API', version: '0.1.0' },
    paths: { '/ping': { get: { responses: {} } } },
  });
  const spec = parseOpenAPISpec(minimal);
  assert.equal(spec.summary.missingDescriptionCount, 1);
  assert.ok(spec.endpoints[0].operationId.includes('get_ping'));
});

test('chunks large specifications cleanly and supports manual endpoints', () => {
  const manual = Array.from({ length: 42 }, (_, i) => ({
    method: 'GET' as const,
    path: `/records/${i}`,
    summary: `Get record ${i}`,
  }));
  const spec = buildSpecFromManualEndpoints(
    { title: 'Big API', description: '', version: '1.0', baseUrl: 'https://big.example.com' },
    manual
  );
  assert.equal(spec.summary.totalEndpoints, 42);
  const chunks = chunkEndpoints(spec.endpoints, 18);
  assert.equal(chunks.length, 3);
  assert.equal(chunks[0].length, 18);
  assert.equal(chunks[2].length, 6);
});

// ---------------------------------------------------------------------------
// 2. Security, Redaction & SSRF Tests
// ---------------------------------------------------------------------------
test('blocks private, loopback, metadata, and alternate IP addresses for SSRF safety', async () => {
  assert.equal(isBlockedIpAddress('127.0.0.1'), true);
  assert.equal(isBlockedIpAddress('10.0.0.5'), true);
  assert.equal(isBlockedIpAddress('172.16.1.1'), true);
  assert.equal(isBlockedIpAddress('192.168.1.10'), true);
  assert.equal(isBlockedIpAddress('169.254.169.254'), true);
  assert.equal(isBlockedIpAddress('::1'), true);
  assert.equal(isBlockedIpAddress('::ffff:127.0.0.1'), true);
  assert.equal(isBlockedIpAddress('93.184.216.34'), false);

  await assert.rejects(() => assertSafeRemoteUrl('http://localhost:3000/spec.json'));
  await assert.rejects(() => assertSafeRemoteUrl('http://127.0.0.1/openapi.json'));
  await assert.rejects(() => assertSafeRemoteUrl('http://169.254.169.254/latest/meta-data'));
  await assert.rejects(() => assertSafeRemoteUrl('http://2130706433/openapi.json'));
  await assert.rejects(() => assertSafeRemoteUrl('file:///etc/passwd'));

  const mockSafeLookup = async () => [{ address: '93.184.216.34' }];
  const okUrl = await assertSafeRemoteUrl('https://public.example.com/openapi.json', mockSafeLookup);
  assert.equal(okUrl.hostname, 'public.example.com');

  const mockRebindLookup = async () => [{ address: '10.0.0.2' }];
  await assert.rejects(() =>
    assertSafeRemoteUrl('https://rebind.example.com/openapi.json', mockRebindLookup)
  );
});

test('redacts sensitive fields and detects credential leaks', () => {
  const obj = { authorization: 'Bearer secret123456', safe: 'hello', nested: { api_key: 'xyz' } };
  const redacted = redactObject(obj);
  assert.equal(redacted.authorization, '[REDACTED]');
  assert.equal(redacted.nested.api_key, '[REDACTED]');
  assert.equal(redacted.safe, 'hello');

  assert.equal(redactString('Authorization: Bearer eyJ123.abc.def'), 'Authorization: Bearer [REDACTED]');
  assert.ok(scanForSecrets('API_TOKEN=super-secret-value-123').length > 0);
  assert.equal(scanForSecrets('API_TOKEN=').length, 0);

  assert.equal(isSafePackagePath('src/pkg/server.py'), true);
  assert.equal(isSafePackagePath('../evil.py'), false);
  assert.equal(isSafePackagePath('/etc/passwd'), false);
});

// ---------------------------------------------------------------------------
// 3. AI Provider Routing & Fallback Tests
// ---------------------------------------------------------------------------
test('falls back to secondary provider on transient rate limit', async () => {
  const spec = parseOpenAPISpec(SAMPLE_SPECS[0].content, 'json');
  const mockFactory = (id: 'gemini' | 'groq' | 'openrouter'): AIProvider => {
    if (id === 'gemini') {
      return {
        id: 'gemini',
        model: 'mock-gemini',
        analyzeOpenAPI: async () => {
          throw new AIProviderError('Rate limited', 'rate_limit', 'gemini', 429);
        },
        designTools: async () => ({ suggestions: [], groupedOperations: [] }),
        improveToolDescriptions: async () => ({}),
        suggestEndpointGroups: async () => [],
      };
    }
    return {
      id,
      model: 'mock-groq',
      analyzeOpenAPI: async () => ({
        summary: 'Analyzed via Groq fallback',
        endpointGroups: [{ name: 'Customers', description: 'Customer APIs', endpointIds: ['GET:/customers'] }],
        riskNotes: [],
        warnings: [],
      }),
      designTools: async (_api, eps) => ({
        suggestions: eps.map((e) => ({
          endpointId: e.id,
          suggestedName: e.operationId,
          suggestedDescription: e.summary,
          group: e.tags[0] || 'general',
          recommendedEnabled: e.riskCategory === 'read_only',
          riskAssessment: e.riskCategory,
          rationale: 'Mocked AI suggestion',
        })),
        groupedOperations: [],
      }),
      improveToolDescriptions: async () => ({}),
      suggestEndpointGroups: async () => [],
    };
  };

  const result = await runRoutedAnalysis(spec, {
    requestedProvider: 'auto',
    availablePlatformProviders: ['gemini', 'groq'],
    providerFactory: mockFactory,
  });

  assert.equal(result.providerUsed, 'groq');
  assert.equal(result.fallbackOccurred, true);
  assert.equal(result.summary, 'Analyzed via Groq fallback');
});

test('does NOT silently fall back on invalid auth credentials', async () => {
  const spec = parseOpenAPISpec(SAMPLE_SPECS[0].content, 'json');
  const mockFactory = (): AIProvider => ({
    id: 'gemini',
    model: 'mock-gemini',
    analyzeOpenAPI: async () => {
      throw new AIProviderError('Invalid key', 'auth_invalid', 'gemini', 401);
    },
    designTools: async () => ({ suggestions: [], groupedOperations: [] }),
    improveToolDescriptions: async () => ({}),
    suggestEndpointGroups: async () => [],
  });

  await assert.rejects(
    () =>
      runRoutedAnalysis(spec, {
        requestedProvider: 'gemini',
        availablePlatformProviders: ['gemini', 'groq'],
        providerFactory: mockFactory,
      }),
    (err: unknown) => err instanceof AIProviderError && err.kind === 'auth_invalid'
  );
});

test('falls back cleanly to deterministic mode when AI output fails schema validation', async () => {
  const spec = parseOpenAPISpec(SAMPLE_SPECS[0].content, 'json');
  const mockFactory = (): AIProvider => ({
    id: 'groq',
    model: 'mock-groq',
    analyzeOpenAPI: async () => {
      throw new AIProviderError('Invalid JSON', 'invalid_output', 'groq');
    },
    designTools: async () => ({ suggestions: [], groupedOperations: [] }),
    improveToolDescriptions: async () => ({}),
    suggestEndpointGroups: async () => [],
  });

  const result = await runRoutedAnalysis(spec, {
    requestedProvider: 'auto',
    availablePlatformProviders: ['groq'],
    providerFactory: mockFactory,
  });
  assert.equal(result.providerUsed, 'deterministic');
  assert.equal(result.fallbackOccurred, true);
  assert.ok(result.suggestions.length === spec.endpoints.length);
});

test('routes across multiple user BYOK keys and never touches platform keys when useOnlyOwnKeys is true', async () => {
  const spec = parseOpenAPISpec(SAMPLE_SPECS[0].content, 'json');
  const called: string[] = [];
  const mockFactory = (id: 'gemini' | 'groq' | 'openrouter'): AIProvider => {
    called.push(id);
    if (id === 'gemini') {
      return {
        id: 'gemini',
        model: 'mock-gemini',
        analyzeOpenAPI: async () => {
          throw new AIProviderError('Rate limited', 'rate_limit', 'gemini', 429);
        },
        designTools: async () => ({ suggestions: [], groupedOperations: [] }),
        improveToolDescriptions: async () => ({}),
        suggestEndpointGroups: async () => [],
      };
    }
    return {
      id,
      model: `mock-${id}`,
      analyzeOpenAPI: async () => ({
        summary: `Analyzed via user ${id}`,
        endpointGroups: [],
        riskNotes: [],
        warnings: [],
      }),
      designTools: async () => ({ suggestions: [], groupedOperations: [] }),
      improveToolDescriptions: async () => ({}),
      suggestEndpointGroups: async () => [],
    };
  };

  const result = await runRoutedAnalysis(spec, {
    requestedProvider: 'auto',
    byokKeys: {
      gemini: { apiKey: 'user-gemini-key' },
      openrouter: { apiKey: 'user-openrouter-key' },
    },
    useOnlyOwnKeys: true,
    availablePlatformProviders: ['groq'],
    providerFactory: mockFactory,
  });

  assert.deepEqual(called, ['gemini', 'openrouter']);
  assert.equal(result.providerUsed, 'openrouter');
  assert.equal(result.fallbackOccurred, true);
  assert.equal(result.summary, 'Analyzed via user openrouter');
});

test('returns deterministic fallback without touching platform keys when useOnlyOwnKeys is true and no user keys are set', async () => {
  const spec = parseOpenAPISpec(SAMPLE_SPECS[0].content, 'json');
  const called: string[] = [];
  const result = await runRoutedAnalysis(spec, {
    requestedProvider: 'auto',
    byokKeys: {},
    useOnlyOwnKeys: true,
    availablePlatformProviders: ['groq', 'openrouter'],
    providerFactory: (id) => {
      called.push(id);
      throw new Error('Platform provider must not be called');
    },
  });

  assert.deepEqual(called, []);
  assert.equal(result.providerUsed, 'deterministic');
  assert.equal(result.fallbackOccurred, true);
});

test('AI tool suggestion merger never auto-enables write or destructive tools', () => {
  const spec = parseOpenAPISpec(SAMPLE_SPECS[0].content, 'json');
  const baseTools = generateDeterministicTools(spec);
  const merged = applyAISuggestionsToTools(baseTools, {
    providerUsed: 'gemini',
    modelUsed: 'gemini-helium',
    fallbackOccurred: false,
    summary: 'test',
    endpointGroups: [],
    riskNotes: [],
    warnings: [],
    groupedOperations: [],
    suggestions: [
      {
        endpointId: 'DELETE:/orders/{order_id}',
        suggestedName: 'remove_order',
        suggestedDescription: 'Removes an order.',
        group: 'Orders',
        recommendedEnabled: true, // AI tried to enable a destructive tool
        riskAssessment: 'read_only', // AI misclassified it as read-only
        rationale: 'unsafe test',
      },
    ],
  });

  const deleteTool = merged.find((t) => t.mappings[0]?.method === 'DELETE')!;
  assert.equal(deleteTool.enabled, false);
  assert.equal(deleteTool.riskCategory, 'destructive');
  assert.ok(deleteTool.description.toUpperCase().includes('WARNING'));
});

// ---------------------------------------------------------------------------
// 4. MCP Generator, Validator, Client Configs, ZIP & Python Syntax Tests
// ---------------------------------------------------------------------------
test('generates valid standalone Python MCP project with zero secrets and valid ZIP', async () => {
  const spec = parseOpenAPISpec(SAMPLE_SPECS[0].content, 'json');
  const tools = generateDeterministicTools(spec);
  const config = makeTestConfig();

  // Confirm write & destructive tools default to disabled
  assert.equal(tools.find((t) => t.mappings[0].method === 'POST')?.enabled, false);
  assert.equal(tools.find((t) => t.mappings[0].method === 'DELETE')?.enabled, false);
  assert.equal(tools.find((t) => t.mappings[0].method === 'GET' && t.riskCategory === 'read_only')?.enabled, true);

  const files = generateMcpProject(config, tools);
  const report = validateGeneratedProject(config, tools, files);
  assert.equal(report.valid, true, `Validation errors: ${JSON.stringify(report.checks)}`);
  assert.equal(report.secretFindings.length, 0);

  // Client configs check
  const clients = generateClientConfigs(config);
  const claude = JSON.parse(clients.find((c) => c.id === 'claude_desktop')!.json);
  assert.ok(claude.mcpServers['northwind-erp-mcp']);
  const vscode = JSON.parse(clients.find((c) => c.id === 'vscode')!.json);
  assert.ok(vscode.servers['northwind-erp-mcp']);
  assert.equal(vscode.servers['northwind-erp-mcp'].type, 'stdio');

  // ZIP generation check
  const zipRes = await buildSecureZip(config.serverName, files);
  assert.ok(zipRes.buffer.byteLength > 2000);
  assert.equal(zipRes.fileCount, files.length);

  // Verify every generated Python file parses cleanly with python3 ast.parse!
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mcpforge-pycheck-'));
  try {
    for (const file of files) {
      if (!file.path.endsWith('.py')) continue;
      const fullPath = path.join(tmpDir, file.path);
      fs.mkdirSync(path.dirname(fullPath), { recursive: true });
      fs.writeFileSync(fullPath, file.content, 'utf8');
      execFileSync(
        'python3',
        ['-c', 'import ast, sys; ast.parse(open(sys.argv[1], encoding="utf-8").read(), sys.argv[1])', fullPath],
        { stdio: 'pipe' }
      );
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('ZIP builder rejects path traversal and secret assignments', async () => {
  await assert.rejects(() =>
    buildSecureZip('demo', [
      { path: '../escape.py', content: 'x = 1', language: 'python', description: '' },
    ])
  );
  await assert.rejects(() =>
    buildSecureZip('demo', [
      { path: '.env.example', content: 'API_TOKEN=real-secret-value\n', language: 'env', description: '' },
    ])
  );
});
