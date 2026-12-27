import type {
  ConcreteAIProviderId,
  NormalizedEndpoint,
  NormalizedOpenAPI,
} from '../../../lib/types';
import type { ApiAnalysisPayload } from '../schemas/api-analysis.schema';
import type { ToolDesignPayload } from '../schemas/tool-design.schema';

export type AIErrorKind =
  | 'rate_limit'
  | 'timeout'
  | 'service_unavailable'
  | 'invalid_output'
  | 'auth_invalid'
  | 'model_invalid'
  | 'security_violation'
  | 'missing_key';

export class AIProviderError extends Error {
  public readonly kind: AIErrorKind;
  public readonly provider: ConcreteAIProviderId;
  public readonly statusCode?: number;

  constructor(
    message: string,
    kind: AIErrorKind,
    provider: ConcreteAIProviderId,
    statusCode?: number
  ) {
    super(message);
    this.name = 'AIProviderError';
    this.kind = kind;
    this.provider = provider;
    this.statusCode = statusCode;
  }

  public isTransient(): boolean {
    return (
      this.kind === 'rate_limit' ||
      this.kind === 'timeout' ||
      this.kind === 'service_unavailable'
    );
  }
}

export interface AIProvider {
  readonly id: ConcreteAIProviderId;
  readonly model: string;

  analyzeOpenAPI(spec: NormalizedOpenAPI): Promise<ApiAnalysisPayload>;

  designTools(
    apiName: string,
    endpoints: NormalizedEndpoint[]
  ): Promise<ToolDesignPayload>;

  improveToolDescriptions(
    tools: Array<{
      name: string;
      method: string;
      path: string;
      currentDescription: string;
      riskCategory: string;
    }>
  ): Promise<Record<string, string>>;

  suggestEndpointGroups(
    spec: NormalizedOpenAPI
  ): Promise<ApiAnalysisPayload['endpointGroups']>;
}

export function extractJsonObject(raw: string): unknown {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error('Model returned an empty response.');
  }
  try {
    return JSON.parse(trimmed);
  } catch {
    // Strip markdown code fences if a model wrapped JSON anyway
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced && fenced[1]) {
      return JSON.parse(fenced[1].trim());
    }
    const start = trimmed.indexOf('{');
    const end = trimmed.lastIndexOf('}');
    if (start >= 0 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1));
    }
    throw new Error('Could not parse JSON object from model output.');
  }
}

export async function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  provider: ConcreteAIProviderId
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(
        new AIProviderError(
          `${provider} request timed out after ${Math.round(timeoutMs / 1000)}s.`,
          'timeout',
          provider
        )
      );
    }, timeoutMs);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function withBoundedRetry<T>(
  fn: (attempt: number) => Promise<T>,
  options: { maxAttempts?: number; baseDelayMs?: number } = {}
): Promise<T> {
  const maxAttempts = options.maxAttempts ?? 2;
  const baseDelayMs = options.baseDelayMs ?? 350;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn(attempt);
    } catch (err) {
      lastError = err;
      const shouldRetry =
        err instanceof AIProviderError
          ? err.isTransient() || err.kind === 'invalid_output'
          : false;
      if (!shouldRetry || attempt === maxAttempts) {
        throw err;
      }
      const delay = baseDelayMs * Math.pow(2, attempt - 1);
      await new Promise((r) => setTimeout(r, delay));
    }
  }
  throw lastError;
}

export function classifyHttpError(
  provider: ConcreteAIProviderId,
  status: number,
  bodyText: string
): AIProviderError {
  const snippet = bodyText.slice(0, 220).replace(/\s+/g, ' ');
  if (status === 401 || status === 403) {
    return new AIProviderError(
      `${provider} authentication failed (HTTP ${status}). Verify the configured API key.`,
      'auth_invalid',
      provider,
      status
    );
  }
  if (status === 404 || (status === 400 && /model/i.test(snippet))) {
    return new AIProviderError(
      `${provider} rejected the configured model (HTTP ${status}).`,
      'model_invalid',
      provider,
      status
    );
  }
  if (status === 429) {
    return new AIProviderError(
      `${provider} rate limit exceeded (HTTP 429).`,
      'rate_limit',
      provider,
      status
    );
  }
  if (status >= 500 || status === 408) {
    return new AIProviderError(
      `${provider} temporarily unavailable (HTTP ${status}).`,
      'service_unavailable',
      provider,
      status
    );
  }
  return new AIProviderError(
    `${provider} request failed (HTTP ${status}): ${snippet || 'Unknown error'}`,
    'service_unavailable',
    provider,
    status
  );
}
