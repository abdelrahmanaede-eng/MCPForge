import { GoogleGenAI } from '@google/genai';
import type { NormalizedEndpoint, NormalizedOpenAPI } from '../../../lib/types';
import {
  API_ANALYSIS_SYSTEM_INSTRUCTION,
  buildApiAnalysisPrompt,
} from '../prompts/api-analysis';
import {
  buildToolDescriptionPrompt,
  TOOL_DESCRIPTION_SYSTEM_INSTRUCTION,
} from '../prompts/tool-description';
import {
  buildToolDesignPrompt,
  TOOL_DESIGN_SYSTEM_INSTRUCTION,
} from '../prompts/tool-design';
import {
  API_ANALYSIS_JSON_SCHEMA,
  ApiAnalysisResponseSchema,
  type ApiAnalysisPayload,
} from '../schemas/api-analysis.schema';
import {
  TOOL_DESIGN_JSON_SCHEMA,
  ToolDesignResponseSchema,
  type ToolDesignPayload,
} from '../schemas/tool-design.schema';
import {
  AIProviderError,
  extractJsonObject,
  withBoundedRetry,
  withTimeout,
  type AIProvider,
} from './base-provider';

export const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash';

function mapGeminiError(err: unknown): AIProviderError {
  if (err instanceof AIProviderError) return err;
  const message = err instanceof Error ? err.message : String(err);
  const lower = message.toLowerCase();
  if (
    lower.includes('api_key_invalid') ||
    lower.includes('permission_denied') ||
    lower.includes('401') ||
    lower.includes('403')
  ) {
    return new AIProviderError(
      'Gemini authentication failed. Check the GEMINI_API_KEY configuration.',
      'auth_invalid',
      'gemini'
    );
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return new AIProviderError(
      'Gemini quota or rate limit exceeded.',
      'rate_limit',
      'gemini',
      429
    );
  }
  if (lower.includes('not_found') || lower.includes('404')) {
    return new AIProviderError(
      'Configured Gemini model was not found.',
      'model_invalid',
      'gemini',
      404
    );
  }
  if (lower.includes('timeout') || lower.includes('aborted')) {
    return new AIProviderError('Gemini request timed out.', 'timeout', 'gemini');
  }
  return new AIProviderError(
    `Gemini request failed: ${message.slice(0, 180)}`,
    'service_unavailable',
    'gemini'
  );
}

export class GeminiProvider implements AIProvider {
  public readonly id = 'gemini' as const;
  public readonly model: string;
  private readonly client: GoogleGenAI;
  private readonly timeoutMs: number;

  constructor(options: { apiKey: string; model?: string; timeoutMs?: number }) {
    if (!options.apiKey || !options.apiKey.trim()) {
      throw new AIProviderError('GEMINI_API_KEY is missing.', 'missing_key', 'gemini');
    }
    this.model = options.model?.trim() || DEFAULT_GEMINI_MODEL;
    this.timeoutMs = options.timeoutMs ?? 25_000;
    this.client = new GoogleGenAI({
      apiKey: options.apiKey.trim(),
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }

  private async callStructuredJson(
    systemInstruction: string,
    input: string,
    schema: Record<string, unknown>
  ): Promise<unknown> {
    try {
      const interaction = await withTimeout(
        this.client.interactions.create({
          model: this.model,
          input,
          system_instruction: systemInstruction,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema,
          },
          store: false,
        }),
        this.timeoutMs,
        'gemini'
      );

      const text = interaction.output_text?.trim() || '';
      try {
        return extractJsonObject(text);
      } catch (parseErr) {
        throw new AIProviderError(
          `Gemini returned invalid JSON: ${(parseErr as Error).message}`,
          'invalid_output',
          'gemini'
        );
      }
    } catch (err) {
      throw mapGeminiError(err);
    }
  }

  async analyzeOpenAPI(spec: NormalizedOpenAPI): Promise<ApiAnalysisPayload> {
    return withBoundedRetry(async (attempt) => {
      const prompt =
        attempt === 1
          ? buildApiAnalysisPrompt(spec)
          : `${buildApiAnalysisPrompt(spec)}\n\nIMPORTANT: Your previous response failed schema validation. Return strictly valid JSON matching the schema.`;
      const json = await this.callStructuredJson(
        API_ANALYSIS_SYSTEM_INSTRUCTION,
        prompt,
        API_ANALYSIS_JSON_SCHEMA
      );
      const parsed = ApiAnalysisResponseSchema.safeParse(json);
      if (!parsed.success) {
        throw new AIProviderError(
          'Gemini analysis output failed schema validation.',
          'invalid_output',
          'gemini'
        );
      }
      return parsed.data;
    });
  }

  async designTools(
    apiName: string,
    endpoints: NormalizedEndpoint[]
  ): Promise<ToolDesignPayload> {
    return withBoundedRetry(async (attempt) => {
      const prompt =
        attempt === 1
          ? buildToolDesignPrompt(apiName, endpoints)
          : `${buildToolDesignPrompt(apiName, endpoints)}\n\nIMPORTANT: Return strictly valid JSON matching the schema with exact endpointId values.`;
      const json = await this.callStructuredJson(
        TOOL_DESIGN_SYSTEM_INSTRUCTION,
        prompt,
        TOOL_DESIGN_JSON_SCHEMA
      );
      const parsed = ToolDesignResponseSchema.safeParse(json);
      if (!parsed.success) {
        throw new AIProviderError(
          'Gemini tool design output failed schema validation.',
          'invalid_output',
          'gemini'
        );
      }
      return parsed.data;
    });
  }

  async improveToolDescriptions(
    tools: Array<{
      name: string;
      method: string;
      path: string;
      currentDescription: string;
      riskCategory: string;
    }>
  ): Promise<Record<string, string>> {
    const out: Record<string, string> = {};
    for (const tool of tools.slice(0, 20)) {
      const interaction = await withTimeout(
        this.client.interactions.create({
          model: this.model,
          input: buildToolDescriptionPrompt(tool),
          system_instruction: TOOL_DESCRIPTION_SYSTEM_INSTRUCTION,
          store: false,
        }),
        this.timeoutMs,
        'gemini'
      );
      const improved = interaction.output_text?.trim();
      if (improved) out[tool.name] = improved;
    }
    return out;
  }

  async suggestEndpointGroups(
    spec: NormalizedOpenAPI
  ): Promise<ApiAnalysisPayload['endpointGroups']> {
    const result = await this.analyzeOpenAPI(spec);
    return result.endpointGroups;
  }
}
