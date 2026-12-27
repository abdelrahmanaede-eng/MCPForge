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
  ApiAnalysisResponseSchema,
  type ApiAnalysisPayload,
} from '../schemas/api-analysis.schema';
import {
  ToolDesignResponseSchema,
  type ToolDesignPayload,
} from '../schemas/tool-design.schema';
import {
  AIProviderError,
  classifyHttpError,
  extractJsonObject,
  withBoundedRetry,
  type AIProvider,
} from './base-provider';

export const DEFAULT_OPENROUTER_MODEL = 'openai/gpt-4o-mini';

export class OpenRouterProvider implements AIProvider {
  public readonly id = 'openrouter' as const;
  public readonly model: string;
  private readonly apiKey: string;
  private readonly timeoutMs: number;
  private readonly endpoint = 'https://openrouter.ai/api/v1/chat/completions';

  constructor(options: { apiKey: string; model?: string; timeoutMs?: number }) {
    if (!options.apiKey || !options.apiKey.trim()) {
      throw new AIProviderError(
        'OPENROUTER_API_KEY is missing.',
        'missing_key',
        'openrouter'
      );
    }
    this.apiKey = options.apiKey.trim();
    this.model = options.model?.trim() || DEFAULT_OPENROUTER_MODEL;
    this.timeoutMs = options.timeoutMs ?? 25_000;
  }

  private async chatCompletion(
    systemInstruction: string,
    userPrompt: string,
    jsonMode: boolean
  ): Promise<string> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const response = await fetch(this.endpoint, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
          'X-Title': 'MCPForge',
        },
        body: JSON.stringify({
          model: this.model,
          messages: [
            { role: 'system', content: systemInstruction },
            { role: 'user', content: userPrompt },
          ],
          ...(jsonMode ? { response_format: { type: 'json_object' } } : {}),
        }),
      });

      if (!response.ok) {
        const text = await response.text().catch(() => '');
        throw classifyHttpError('openrouter', response.status, text);
      }

      const data = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      return data.choices?.[0]?.message?.content?.trim() || '';
    } catch (err) {
      if (err instanceof AIProviderError) throw err;
      if ((err as Error).name === 'AbortError') {
        throw new AIProviderError(
          'OpenRouter request timed out.',
          'timeout',
          'openrouter'
        );
      }
      throw new AIProviderError(
        `OpenRouter request failed: ${(err as Error).message.slice(0, 180)}`,
        'service_unavailable',
        'openrouter'
      );
    } finally {
      clearTimeout(timer);
    }
  }

  async analyzeOpenAPI(spec: NormalizedOpenAPI): Promise<ApiAnalysisPayload> {
    return withBoundedRetry(async (attempt) => {
      const suffix =
        attempt === 1
          ? '\nReturn ONLY a JSON object with exact shape: {"summary": string, "endpointGroups": [{"name": string, "description": string, "endpointIds": string[]}], "riskNotes": string[], "warnings": string[]}.'
          : '\nIMPORTANT: Return strictly valid JSON with EXACT keys: summary (string), endpointGroups (array of {name, description, endpointIds}), riskNotes (string[]), warnings (string[]).';
      const content = await this.chatCompletion(
        API_ANALYSIS_SYSTEM_INSTRUCTION,
        buildApiAnalysisPrompt(spec) + suffix,
        true
      );
      let raw: unknown;
      try {
        raw = extractJsonObject(content);
      } catch (e) {
        throw new AIProviderError(
          `OpenRouter returned invalid JSON: ${(e as Error).message}`,
          'invalid_output',
          'openrouter'
        );
      }
      const parsed = ApiAnalysisResponseSchema.safeParse(raw);
      if (!parsed.success) {
        throw new AIProviderError(
          'OpenRouter analysis output failed schema validation.',
          'invalid_output',
          'openrouter'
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
      const suffix =
        attempt === 1
          ? '\nReturn ONLY a JSON object with exact shape: {"suggestions": [{"endpointId": string, "suggestedName": string, "suggestedDescription": string, "group": string, "recommendedEnabled": boolean, "riskAssessment": "read_only"|"write"|"destructive"|"requires_review", "rationale": string}], "groupedOperations": [{"name": string, "description": string, "endpointIds": string[], "rationale": string, "safeToGenerate": boolean}]}.'
          : '\nIMPORTANT: Return strictly valid JSON matching the exact suggestion keys: endpointId, suggestedName, suggestedDescription, group, recommendedEnabled, riskAssessment, rationale.';
      const content = await this.chatCompletion(
        TOOL_DESIGN_SYSTEM_INSTRUCTION,
        buildToolDesignPrompt(apiName, endpoints) + suffix,
        true
      );
      let raw: unknown;
      try {
        raw = extractJsonObject(content);
      } catch (e) {
        throw new AIProviderError(
          `OpenRouter returned invalid JSON: ${(e as Error).message}`,
          'invalid_output',
          'openrouter'
        );
      }
      const parsed = ToolDesignResponseSchema.safeParse(raw);
      if (!parsed.success) {
        throw new AIProviderError(
          'OpenRouter tool design output failed schema validation.',
          'invalid_output',
          'openrouter'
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
      const improved = await this.chatCompletion(
        TOOL_DESCRIPTION_SYSTEM_INSTRUCTION,
        buildToolDescriptionPrompt(tool),
        false
      );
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
