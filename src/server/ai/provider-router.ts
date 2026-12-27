import { chunkEndpoints } from '../../lib/openapi/parser';
import { toSnakeCaseIdentifier } from '../../lib/security';
import type {
  AIAnalysisResult,
  AIProviderId,
  ConcreteAIProviderId,
  NormalizedOpenAPI,
} from '../../lib/types';
import { logEvent } from '../logger';
import {
  createAIProvider,
  listConfiguredPlatformProviders,
} from './provider-factory';
import { AIProviderError, type AIProvider } from './providers/base-provider';

export function buildDeterministicAnalysis(
  spec: NormalizedOpenAPI,
  fallbackReason?: string
): AIAnalysisResult {
  const groupMap = new Map<string, string[]>();
  for (const ep of spec.endpoints) {
    const tag = ep.tags[0] || 'general';
    const list = groupMap.get(tag) || [];
    list.push(ep.id);
    groupMap.set(tag, list);
  }

  const endpointGroups = Array.from(groupMap.entries()).map(([name, endpointIds]) => ({
    name,
    description: `Operations grouped under the "${name}" API tag.`,
    endpointIds,
  }));

  const riskNotes: string[] = [];
  if (spec.summary.dangerousCount > 0) {
    riskNotes.push(
      `${spec.summary.dangerousCount} destructive endpoint(s) detected and disabled by default.`
    );
  }
  if (spec.summary.requiresReviewCount > 0) {
    riskNotes.push(
      `${spec.summary.requiresReviewCount} endpoint(s) flagged for manual review due to possible side effects.`
    );
  }
  if (spec.summary.methodCounts.POST + spec.summary.methodCounts.PUT + spec.summary.methodCounts.PATCH > 0) {
    riskNotes.push(
      'Mutating POST/PUT/PATCH endpoints are disabled by default until explicitly approved.'
    );
  }

  const warnings: string[] = [...spec.parseWarnings];
  if (spec.summary.missingDescriptionCount > 0) {
    warnings.push(
      `${spec.summary.missingDescriptionCount} endpoint(s) are missing summary/description metadata.`
    );
  }
  if (spec.summary.incompleteSchemaCount > 0) {
    warnings.push(
      `${spec.summary.incompleteSchemaCount} endpoint(s) have incomplete request body schemas.`
    );
  }

  const suggestions = spec.endpoints.map((ep) => ({
    endpointId: ep.id,
    suggestedName: toSnakeCaseIdentifier(ep.operationId),
    suggestedDescription:
      ep.description || ep.summary || `${ep.method} ${ep.path} endpoint.`,
    group: ep.tags[0] || 'general',
    recommendedEnabled: ep.riskCategory === 'read_only',
    riskAssessment: ep.riskCategory,
    rationale: 'Generated deterministically from OpenAPI operation metadata.',
  }));

  return {
    providerUsed: 'deterministic',
    modelUsed: 'deterministic-parser',
    fallbackOccurred: Boolean(fallbackReason),
    fallbackReason,
    summary:
      spec.description ||
      `${spec.title} (${spec.summary.totalEndpoints} endpoints across ${endpointGroups.length} group(s)).`,
    endpointGroups,
    riskNotes,
    warnings,
    suggestions,
    groupedOperations: [],
  };
}

export interface RouteAnalysisOptions {
  requestedProvider: AIProviderId;
  byokApiKey?: string;
  modelOverride?: string;
  byokKeys?: Partial<Record<ConcreteAIProviderId, { apiKey?: string; model?: string }>>;
  useOnlyOwnKeys?: boolean;
  providerFactory?: (id: ConcreteAIProviderId) => AIProvider;
  availablePlatformProviders?: ConcreteAIProviderId[];
}

export async function runRoutedAnalysis(
  spec: NormalizedOpenAPI,
  options: RouteAnalysisOptions
): Promise<AIAnalysisResult> {
  if (options.requestedProvider === 'deterministic') {
    return buildDeterministicAnalysis(spec);
  }

  const singleByokKey = options.byokApiKey?.trim();
  const byokMap: Partial<Record<ConcreteAIProviderId, { apiKey: string; model?: string }>> = {};
  if (options.byokKeys) {
    for (const pid of ['gemini', 'groq', 'openrouter'] as const) {
      const entry = options.byokKeys[pid];
      const cleanedKey = entry?.apiKey?.trim();
      if (cleanedKey) {
        byokMap[pid] = {
          apiKey: cleanedKey,
          model: entry?.model?.trim() || undefined,
        };
      }
    }
  }
  if (
    singleByokKey &&
    (options.requestedProvider === 'gemini' ||
      options.requestedProvider === 'groq' ||
      options.requestedProvider === 'openrouter')
  ) {
    byokMap[options.requestedProvider] = {
      apiKey: singleByokKey,
      model: options.modelOverride?.trim() || byokMap[options.requestedProvider]?.model,
    };
  }

  const configuredByokProviders = (['gemini', 'groq', 'openrouter'] as const).filter(
    (pid) => Boolean(byokMap[pid]?.apiKey)
  );
  const useOnlyOwnKeys = Boolean(options.useOnlyOwnKeys);

  const buildProvider = (id: ConcreteAIProviderId): AIProvider => {
    if (options.providerFactory) return options.providerFactory(id);
    const userEntry = byokMap[id];
    return createAIProvider(id, {
      byokApiKey: userEntry?.apiKey,
      modelOverride:
        userEntry?.model ||
        (options.requestedProvider === id ? options.modelOverride?.trim() : undefined),
    });
  };

  let candidates: ConcreteAIProviderId[];
  if (options.requestedProvider === 'auto') {
    const platformList = useOnlyOwnKeys
      ? []
      : (options.availablePlatformProviders ?? listConfiguredPlatformProviders());
    const merged: ConcreteAIProviderId[] = [...configuredByokProviders];
    for (const pid of platformList) {
      if (!merged.includes(pid)) merged.push(pid);
    }
    candidates = merged;
    if (candidates.length === 0) {
      return buildDeterministicAnalysis(
        spec,
        useOnlyOwnKeys
          ? 'No personal API keys are configured in Configuration. Generated deterministic analysis and tool mappings.'
          : 'No AI provider credentials are configured. Generated deterministic analysis and tool mappings.'
      );
    }
  } else {
    const hasUserKeyForRequested = Boolean(byokMap[options.requestedProvider]?.apiKey);
    const platformList = useOnlyOwnKeys
      ? []
      : (options.availablePlatformProviders ?? listConfiguredPlatformProviders());
    candidates = [options.requestedProvider];

    // If the user configured multiple BYOK keys, allow fallback across THEIR other keys
    for (const alt of configuredByokProviders) {
      if (alt !== options.requestedProvider) candidates.push(alt);
    }
    // Only fall back to owner platform keys when not using own-keys-only mode and no single-key override blocked it
    if (!useOnlyOwnKeys && !singleByokKey && !hasUserKeyForRequested) {
      for (const alt of platformList) {
        if (!candidates.includes(alt)) candidates.push(alt);
      }
    }
  }

  const errors: string[] = [];
  let fallbackOccurred = false;

  for (let i = 0; i < candidates.length; i++) {
    const providerId = candidates[i];
    if (i > 0) fallbackOccurred = true;

    let provider: AIProvider;
    try {
      provider = buildProvider(providerId);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(`${providerId}: ${msg}`);
      if (
        err instanceof AIProviderError &&
        (err.kind === 'auth_invalid' || err.kind === 'security_violation')
      ) {
        throw err;
      }
      if (err instanceof AIProviderError && err.kind === 'missing_key' && candidates.length === 1) {
        throw err;
      }
      continue;
    }

    try {
      const analysis = await provider.analyzeOpenAPI(spec);
      const chunks = chunkEndpoints(spec.endpoints, 18);
      const allSuggestions = [];
      const allGrouped = [];

      for (const chunk of chunks.slice(0, 5)) {
        const design = await provider.designTools(spec.title, chunk);
        allSuggestions.push(...design.suggestions);
        allGrouped.push(...design.groupedOperations);
      }

      const validIds = new Set(spec.endpoints.map((e) => e.id));
      const cleanSuggestions = allSuggestions.filter((s) => validIds.has(s.endpointId));
      const cleanGrouped = allGrouped.filter(
        (g) =>
          g.endpointIds.length >= 2 &&
          g.endpointIds.every((id) => validIds.has(id))
      );

      logEvent('info', 'AI analysis completed', {
        provider: provider.id,
        model: provider.model,
        endpoints: spec.endpoints.length,
        suggestions: cleanSuggestions.length,
        fallbackOccurred,
      });

      return {
        providerUsed: provider.id,
        modelUsed: provider.model,
        fallbackOccurred,
        fallbackReason: fallbackOccurred ? errors.join(' | ') : undefined,
        summary: analysis.summary,
        endpointGroups: analysis.endpointGroups,
        riskNotes: analysis.riskNotes,
        warnings: [...spec.parseWarnings, ...analysis.warnings],
        suggestions: cleanSuggestions,
        groupedOperations: cleanGrouped,
      };
    } catch (err) {
      const pErr = err instanceof AIProviderError ? err : null;
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(`${providerId}: ${msg}`);

      logEvent('warn', 'AI provider failed during analysis', {
        provider: providerId,
        kind: pErr?.kind ?? 'unknown',
        transient: pErr?.isTransient() ?? false,
      });

      // Do NOT silently fall back on security violations or explicit primary auth/model errors
      const isPrimaryExplicit =
        options.requestedProvider !== 'auto' && i === 0;
      if (
        pErr &&
        (pErr.kind === 'security_violation' ||
          (isPrimaryExplicit &&
            (pErr.kind === 'auth_invalid' || pErr.kind === 'model_invalid')))
      ) {
        throw pErr;
      }

      if (pErr && pErr.kind === 'invalid_output' && i === candidates.length - 1) {
        return buildDeterministicAnalysis(
          spec,
          `AI output failed schema validation (${msg}). Fell back to deterministic generation.`
        );
      }

      if ((!pErr || !pErr.isTransient()) && i === candidates.length - 1) {
        return buildDeterministicAnalysis(
          spec,
          `AI providers could not complete analysis (${errors.join(' | ')}). Fell back to deterministic generation.`
        );
      }
    }
  }

  return buildDeterministicAnalysis(
    spec,
    `All AI providers were unavailable (${errors.join(' | ')}). Fell back to deterministic generation.`
  );
}
