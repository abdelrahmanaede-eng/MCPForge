import * as yaml from 'js-yaml';
import {
  classifyRisk,
  sanitizeUntrustedText,
  toSnakeCaseIdentifier,
} from '../security';
import type {
  ApiParameter,
  HttpMethod,
  NormalizedEndpoint,
  NormalizedOpenAPI,
  PaginationInfo,
  RequestBodyInfo,
  ResponseInfo,
  SecuritySchemeSummary,
  SpecAnalysisSummary,
} from '../types';

const HTTP_METHODS = new Set<HttpMethod>([
  'GET',
  'POST',
  'PUT',
  'PATCH',
  'DELETE',
  'HEAD',
  'OPTIONS',
]);

const MAX_SPEC_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_REF_DEPTH = 10;

export interface ManualEndpointInput {
  method: HttpMethod;
  path: string;
  summary: string;
  description?: string;
  tag?: string;
  requiresAuth?: boolean;
  parameters?: Array<{
    name: string;
    in: 'path' | 'query' | 'header';
    type: 'string' | 'integer' | 'number' | 'boolean';
    required: boolean;
    description?: string;
  }>;
  requestBodyFields?: Array<{
    name: string;
    type: 'string' | 'integer' | 'number' | 'boolean' | 'object' | 'array';
    required: boolean;
    description?: string;
  }>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function resolveJsonPointer(root: Record<string, unknown>, ref: string): unknown {
  if (!ref.startsWith('#/')) return undefined;
  const parts = ref
    .slice(2)
    .split('/')
    .map((p) => p.replace(/~1/g, '/').replace(/~0/g, '~'));
  let cur: unknown = root;
  for (const part of parts) {
    if (!isRecord(cur) || !(part in cur)) return undefined;
    cur = cur[part];
  }
  return cur;
}

function dereference(
  node: unknown,
  root: Record<string, unknown>,
  depth = 0,
  seen: Set<string> = new Set()
): unknown {
  if (depth > MAX_REF_DEPTH || node === null || typeof node !== 'object') {
    return node;
  }
  if (Array.isArray(node)) {
    return node.map((item) => dereference(item, root, depth + 1, new Set(seen)));
  }
  const rec = node as Record<string, unknown>;
  if (typeof rec.$ref === 'string') {
    const ref = rec.$ref;
    if (seen.has(ref)) {
      return { type: 'object', description: `Circular reference (${ref})` };
    }
    const target = resolveJsonPointer(root, ref);
    if (!target) {
      return { type: 'object', description: `Unresolved reference (${ref})` };
    }
    const nextSeen = new Set(seen);
    nextSeen.add(ref);
    const resolved = dereference(target, root, depth + 1, nextSeen);
    if (isRecord(resolved)) {
      const merged: Record<string, unknown> = { ...resolved };
      for (const [k, v] of Object.entries(rec)) {
        if (k !== '$ref') merged[k] = v;
      }
      return merged;
    }
    return resolved;
  }
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rec)) {
    out[k] = dereference(v, root, depth + 1, seen);
  }
  return out;
}

function detectPagination(params: ApiParameter[]): PaginationInfo {
  const queryNames = params
    .filter((p) => p.in === 'query')
    .map((p) => p.name.toLowerCase());

  const cursorHits = queryNames.filter((n) =>
    ['cursor', 'next_cursor', 'page_token', 'after', 'starting_after'].includes(n)
  );
  if (cursorHits.length > 0) {
    return { supported: true, style: 'cursor', params: cursorHits };
  }

  const offsetHits = queryNames.filter((n) =>
    ['offset', 'skip', 'limit', 'top'].includes(n)
  );
  if (offsetHits.includes('offset') || offsetHits.includes('skip')) {
    return { supported: true, style: 'offset', params: offsetHits };
  }

  const pageHits = queryNames.filter((n) =>
    ['page', 'page_size', 'per_page', 'page_number', 'pagesize', 'limit', 'size'].includes(n)
  );
  if (pageHits.some((h) => h.includes('page'))) {
    return { supported: true, style: 'page', params: pageHits };
  }

  return { supported: false, style: 'none', params: [] };
}

function extractSecuritySchemes(doc: Record<string, unknown>): SecuritySchemeSummary[] {
  const schemes: SecuritySchemeSummary[] = [];
  const oas3 = isRecord(doc.components) && isRecord(doc.components.securitySchemes)
    ? doc.components.securitySchemes
    : null;
  const swagger2 = isRecord(doc.securityDefinitions) ? doc.securityDefinitions : null;
  const source = oas3 || swagger2;
  if (!source) return schemes;

  for (const [name, raw] of Object.entries(source)) {
    if (!isRecord(raw)) continue;
    schemes.push({
      name: sanitizeUntrustedText(name, 80),
      type: sanitizeUntrustedText(String(raw.type || 'unknown'), 40),
      scheme: typeof raw.scheme === 'string' ? sanitizeUntrustedText(raw.scheme, 40) : undefined,
      in: typeof raw.in === 'string' ? sanitizeUntrustedText(raw.in, 40) : undefined,
      paramName: typeof raw.name === 'string' ? sanitizeUntrustedText(raw.name, 80) : undefined,
    });
  }
  return schemes;
}

function extractBaseUrl(doc: Record<string, unknown>): string {
  // OpenAPI 3.x servers
  if (Array.isArray(doc.servers) && doc.servers.length > 0) {
    const first = doc.servers[0];
    if (isRecord(first) && typeof first.url === 'string') {
      let url = first.url.trim();
      if (isRecord(first.variables)) {
        for (const [vName, vObj] of Object.entries(first.variables)) {
          if (isRecord(vObj) && typeof vObj.default === 'string') {
            url = url.replaceAll(`{${vName}}`, vObj.default);
          }
        }
      }
      if (/^https?:\/\//i.test(url)) {
        return url.replace(/\/+$/, '');
      }
    }
  }
  // Swagger 2.0 host/basePath/schemes
  if (typeof doc.host === 'string' && doc.host.trim()) {
    const schemes = Array.isArray(doc.schemes) ? doc.schemes : ['https'];
    const scheme = schemes.includes('https') ? 'https' : String(schemes[0] || 'https');
    const basePath = typeof doc.basePath === 'string' ? doc.basePath : '';
    return `${scheme}://${doc.host.trim()}${basePath}`.replace(/\/+$/, '');
  }
  return '';
}

function extractParameters(
  rawParams: unknown[],
  root: Record<string, unknown>,
  isSwagger2: boolean
): { params: ApiParameter[]; swaggerBody: RequestBodyInfo | null } {
  const params: ApiParameter[] = [];
  let swaggerBody: RequestBodyInfo | null = null;
  const formProps: Record<string, unknown> = {};
  const formRequired: string[] = [];

  for (const raw of rawParams) {
    const resolved = dereference(raw, root);
    if (!isRecord(resolved)) continue;
    const loc = String(resolved.in || 'query');
    const name = sanitizeUntrustedText(String(resolved.name || ''), 120);
    if (!name) continue;

    if (isSwagger2 && loc === 'body') {
      const schema = isRecord(resolved.schema)
        ? (dereference(resolved.schema, root) as Record<string, unknown>)
        : { type: 'object' };
      swaggerBody = {
        required: Boolean(resolved.required),
        contentType: 'application/json',
        description: sanitizeUntrustedText(String(resolved.description || ''), 500),
        schema,
      };
      continue;
    }

    if (isSwagger2 && loc === 'formData') {
      formProps[name] = {
        type: typeof resolved.type === 'string' ? resolved.type : 'string',
        description: sanitizeUntrustedText(String(resolved.description || ''), 300),
      };
      if (resolved.required) formRequired.push(name);
      continue;
    }

    if (loc !== 'path' && loc !== 'query' && loc !== 'header' && loc !== 'cookie') {
      continue;
    }

    const schema = isRecord(resolved.schema)
      ? (dereference(resolved.schema, root) as Record<string, unknown>)
      : {
          type: typeof resolved.type === 'string' ? resolved.type : 'string',
          ...(resolved.enum ? { enum: resolved.enum } : {}),
          ...(resolved.default !== undefined ? { default: resolved.default } : {}),
        };

    params.push({
      name,
      in: loc,
      required: loc === 'path' ? true : Boolean(resolved.required),
      description: sanitizeUntrustedText(String(resolved.description || ''), 400),
      schema,
    });
  }

  if (Object.keys(formProps).length > 0 && !swaggerBody) {
    swaggerBody = {
      required: formRequired.length > 0,
      contentType: 'application/x-www-form-urlencoded',
      description: 'Form parameters',
      schema: {
        type: 'object',
        properties: formProps,
        ...(formRequired.length > 0 ? { required: formRequired } : {}),
      },
    };
  }

  return { params, swaggerBody };
}

function extractRequestBody(
  op: Record<string, unknown>,
  root: Record<string, unknown>
): RequestBodyInfo | null {
  if (!op.requestBody) return null;
  const resolved = dereference(op.requestBody, root);
  if (!isRecord(resolved) || !isRecord(resolved.content)) return null;

  const contentTypes = Object.keys(resolved.content);
  const preferred =
    contentTypes.find((ct) => ct.includes('application/json')) ||
    contentTypes.find((ct) => ct.includes('json')) ||
    contentTypes[0];

  if (!preferred) return null;
  const media = resolved.content[preferred];
  const schema =
    isRecord(media) && isRecord(media.schema)
      ? (dereference(media.schema, root) as Record<string, unknown>)
      : { type: 'object' };

  return {
    required: Boolean(resolved.required),
    contentType: preferred,
    description: sanitizeUntrustedText(String(resolved.description || ''), 500),
    schema,
  };
}

function extractResponses(
  op: Record<string, unknown>,
  root: Record<string, unknown>
): ResponseInfo[] {
  if (!isRecord(op.responses)) return [];
  const results: ResponseInfo[] = [];

  for (const [statusCode, rawResp] of Object.entries(op.responses)) {
    const resolved = dereference(rawResp, root);
    if (!isRecord(resolved)) continue;
    let schema: Record<string, unknown> | undefined;
    let contentType: string | undefined;

    if (isRecord(resolved.content)) {
      const cts = Object.keys(resolved.content);
      contentType = cts.find((c) => c.includes('json')) || cts[0];
      const media = contentType ? resolved.content[contentType] : undefined;
      if (isRecord(media) && isRecord(media.schema)) {
        schema = dereference(media.schema, root) as Record<string, unknown>;
      }
    } else if (isRecord(resolved.schema)) {
      contentType = 'application/json';
      schema = dereference(resolved.schema, root) as Record<string, unknown>;
    }

    results.push({
      statusCode,
      description: sanitizeUntrustedText(String(resolved.description || ''), 300),
      contentType,
      schema,
    });
  }
  return results;
}

function parseRawDocument(rawText: string): {
  doc: Record<string, unknown>;
  format: 'json' | 'yaml';
} {
  if (!rawText || !rawText.trim()) {
    throw new Error('Specification content is empty.');
  }
  if (Buffer.byteLength(rawText, 'utf8') > MAX_SPEC_BYTES) {
    throw new Error('Specification exceeds the 5 MB limit.');
  }

  const trimmed = rawText.trim();
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (!isRecord(parsed)) {
        throw new Error('Root JSON value must be an object.');
      }
      return { doc: parsed, format: 'json' };
    } catch (err) {
      throw new Error(`Invalid JSON specification: ${(err as Error).message}`);
    }
  }

  try {
    // JSON_SCHEMA prevents arbitrary JS tag execution in js-yaml
    const parsed = yaml.load(trimmed, { schema: yaml.JSON_SCHEMA });
    if (!isRecord(parsed)) {
      throw new Error('Root YAML value must be a mapping/object.');
    }
    return { doc: parsed, format: 'yaml' };
  } catch (err) {
    throw new Error(`Invalid YAML specification: ${(err as Error).message}`);
  }
}

export function chunkEndpoints<T>(items: T[], chunkSize = 18): T[][] {
  if (items.length === 0) return [];
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += chunkSize) {
    chunks.push(items.slice(i, i + chunkSize));
  }
  return chunks;
}

export function parseOpenAPISpec(
  rawText: string,
  sourceOverride?: 'json' | 'yaml' | 'url' | 'manual'
): NormalizedOpenAPI {
  const { doc, format } = parseRawDocument(rawText);

  const isOpenAPI3 = typeof doc.openapi === 'string';
  const isSwagger2 = typeof doc.swagger === 'string';
  if (!isOpenAPI3 && !isSwagger2) {
    throw new Error(
      'Unsupported specification format: missing "openapi" (3.x) or "swagger" (2.0) field.'
    );
  }
  if (!isRecord(doc.paths)) {
    throw new Error('Invalid specification: missing "paths" object.');
  }

  const specVersion = String(isOpenAPI3 ? doc.openapi : doc.swagger);
  const info = isRecord(doc.info) ? doc.info : {};
  const title = sanitizeUntrustedText(String(info.title || 'Untitled API'), 160);
  const description = sanitizeUntrustedText(String(info.description || ''), 1200);
  const version = sanitizeUntrustedText(String(info.version || '1.0.0'), 40);
  const baseUrl = extractBaseUrl(doc);
  const securitySchemes = extractSecuritySchemes(doc);
  const rootSecurity = Array.isArray(doc.security) ? doc.security : [];

  const endpoints: NormalizedEndpoint[] = [];
  const parseWarnings: string[] = [];
  const usedOperationIds = new Set<string>();
  const allTags = new Set<string>();

  if (!baseUrl) {
    parseWarnings.push(
      'No absolute server base URL found in specification. Configure it in Step 2.'
    );
  }

  for (const [pathKey, rawPathItem] of Object.entries(doc.paths)) {
    const pathItem = dereference(rawPathItem, doc);
    if (!isRecord(pathItem)) continue;

    const pathParams = Array.isArray(pathItem.parameters) ? pathItem.parameters : [];

    for (const [methodKey, rawOp] of Object.entries(pathItem)) {
      const method = methodKey.toUpperCase() as HttpMethod;
      if (!HTTP_METHODS.has(method)) continue;
      if (!isRecord(rawOp)) continue;

      const opParams = Array.isArray(rawOp.parameters) ? rawOp.parameters : [];
      const mergedRawParams = [...pathParams, ...opParams];

      const { params, swaggerBody } = extractParameters(mergedRawParams, doc, isSwagger2);
      const requestBody = isOpenAPI3 ? extractRequestBody(rawOp, doc) : swaggerBody;
      const responses = extractResponses(rawOp, doc);

      // Deduplicate parameters by (in, name), preferring operation-level override
      const paramMap = new Map<string, ApiParameter>();
      for (const p of params) {
        paramMap.set(`${p.in}:${p.name}`, p);
      }
      const dedupedParams = Array.from(paramMap.values());

      // Ensure path placeholders exist as required path parameters
      const placeholderMatches = pathKey.match(/\{([^}]+)\}/g) || [];
      for (const token of placeholderMatches) {
        const pName = token.slice(1, -1).trim();
        if (pName && !paramMap.has(`path:${pName}`)) {
          dedupedParams.push({
            name: pName,
            in: 'path',
            required: true,
            description: `Path parameter ${pName}`,
            schema: { type: 'string' },
          });
        }
      }

      const rawSummary = sanitizeUntrustedText(String(rawOp.summary || ''), 240);
      const rawDescription = sanitizeUntrustedText(String(rawOp.description || ''), 1200);
      const rawOpId = typeof rawOp.operationId === 'string' ? rawOp.operationId : '';

      let operationId = rawOpId
        ? toSnakeCaseIdentifier(rawOpId)
        : toSnakeCaseIdentifier(`${method}_${pathKey.replace(/[{}]/g, '')}`);

      if (usedOperationIds.has(operationId)) {
        let suffix = 2;
        while (usedOperationIds.has(`${operationId}_${suffix}`)) suffix++;
        operationId = `${operationId}_${suffix}`;
      }
      usedOperationIds.add(operationId);

      const tags = Array.isArray(rawOp.tags)
        ? rawOp.tags
            .filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
            .map((t) => sanitizeUntrustedText(t, 60))
        : ['general'];
      for (const t of tags) allTags.add(t);

      const opSecurity = Array.isArray(rawOp.security) ? rawOp.security : rootSecurity;
      const securityNames: string[] = [];
      let explicitlyAnonymous = false;
      for (const entry of opSecurity) {
        if (isRecord(entry)) {
          const keys = Object.keys(entry);
          if (keys.length === 0) {
            explicitlyAnonymous = true;
          } else {
            securityNames.push(...keys);
          }
        }
      }
      const requiresAuth = !explicitlyAnonymous && securityNames.length > 0;

      const { category: riskCategory, reasons: riskReasons } = classifyRisk(
        method,
        pathKey,
        rawSummary,
        rawDescription,
        operationId
      );

      const issues: string[] = [];
      if (!rawSummary && !rawDescription) {
        issues.push('Missing summary and description.');
      }
      if (
        (method === 'POST' || method === 'PUT' || method === 'PATCH') &&
        !requestBody
      ) {
        issues.push('Mutating endpoint has no documented request body schema.');
      }
      if (responses.length === 0) {
        issues.push('No response schemas documented.');
      }
      if (
        requestBody &&
        (!isRecord(requestBody.schema) ||
          (requestBody.schema.type === 'object' &&
            !isRecord(requestBody.schema.properties)))
      ) {
        issues.push('Request body schema is generic/incomplete.');
      }
      if (!rawOpId) {
        issues.push('Missing operationId; generated deterministically.');
      }

      const pagination = detectPagination(dedupedParams);

      endpoints.push({
        id: `${method}:${pathKey}`,
        path: pathKey,
        method,
        operationId,
        summary: rawSummary || `${method} ${pathKey}`,
        description: rawDescription,
        tags,
        parameters: dedupedParams,
        requestBody,
        responses,
        requiresAuth,
        securitySchemes: Array.from(new Set(securityNames)),
        pagination,
        riskCategory,
        riskReasons,
        issues,
      });
    }
  }

  if (endpoints.length === 0) {
    throw new Error('Specification contains no valid HTTP operations under "paths".');
  }

  const methodCounts = {
    GET: 0,
    POST: 0,
    PUT: 0,
    PATCH: 0,
    DELETE: 0,
    OTHER: 0,
  };

  let missingDescriptionCount = 0;
  let incompleteSchemaCount = 0;
  let dangerousCount = 0;
  let ambiguousCount = 0;
  let requiresReviewCount = 0;

  for (const ep of endpoints) {
    if (ep.method in methodCounts && ep.method !== 'HEAD' && ep.method !== 'OPTIONS') {
      methodCounts[ep.method as keyof typeof methodCounts]++;
    } else {
      methodCounts.OTHER++;
    }
    if (!ep.description && ep.issues.some((i) => i.includes('Missing summary'))) {
      missingDescriptionCount++;
    } else if (!ep.description) {
      ambiguousCount++;
    }
    if (
      ep.issues.some(
        (i) => i.includes('incomplete') || i.includes('no documented request body')
      )
    ) {
      incompleteSchemaCount++;
    }
    if (ep.riskCategory === 'destructive') dangerousCount++;
    if (ep.riskCategory === 'requires_review') requiresReviewCount++;
  }

  const summary: SpecAnalysisSummary = {
    totalEndpoints: endpoints.length,
    methodCounts,
    tags: Array.from(allTags).sort(),
    securitySchemes,
    missingDescriptionCount,
    incompleteSchemaCount,
    dangerousCount,
    ambiguousCount,
    requiresReviewCount,
    specVersion,
  };

  const rawChunksCount = chunkEndpoints(endpoints, 18).length;

  return {
    title,
    description,
    version,
    baseUrl,
    specVersion,
    sourceType: sourceOverride || format,
    endpoints,
    summary,
    parseWarnings,
    rawChunksCount,
  };
}

export function buildSpecFromManualEndpoints(
  meta: {
    title: string;
    description: string;
    version: string;
    baseUrl: string;
  },
  manualEndpoints: ManualEndpointInput[]
): NormalizedOpenAPI {
  const paths: Record<string, Record<string, unknown>> = {};
  for (const ep of manualEndpoints) {
    const cleanPath = ep.path.startsWith('/') ? ep.path : `/${ep.path}`;
    if (!paths[cleanPath]) paths[cleanPath] = {};
    const parameters = (ep.parameters || []).map((p) => ({
      name: p.name,
      in: p.in,
      required: p.in === 'path' ? true : p.required,
      description: p.description || '',
      schema: { type: p.type },
    }));
    const bodyProps: Record<string, unknown> = {};
    const bodyReq: string[] = [];
    for (const f of ep.requestBodyFields || []) {
      bodyProps[f.name] = { type: f.type, description: f.description || '' };
      if (f.required) bodyReq.push(f.name);
    }

    paths[cleanPath][ep.method.toLowerCase()] = {
      summary: ep.summary,
      description: ep.description || ep.summary,
      tags: [ep.tag || 'general'],
      parameters,
      ...(Object.keys(bodyProps).length > 0
        ? {
            requestBody: {
              required: bodyReq.length > 0,
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: bodyProps,
                    ...(bodyReq.length > 0 ? { required: bodyReq } : {}),
                  },
                },
              },
            },
          }
        : {}),
      responses: {
        '200': {
          description: 'Successful response',
          content: { 'application/json': { schema: { type: 'object' } } },
        },
      },
      ...(ep.requiresAuth ? { security: [{ apiAuth: [] }] } : { security: [] }),
    };
  }

  const generated = {
    openapi: '3.0.3',
    info: {
      title: meta.title || 'Custom REST API',
      description: meta.description || '',
      version: meta.version || '1.0.0',
    },
    servers: meta.baseUrl ? [{ url: meta.baseUrl }] : [],
    components: {
      securitySchemes: {
        apiAuth: { type: 'http', scheme: 'bearer' },
      },
    },
    paths,
  };

  return parseOpenAPISpec(JSON.stringify(generated), 'manual');
}
