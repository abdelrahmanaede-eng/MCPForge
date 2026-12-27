import { toSnakeCaseIdentifier } from '../security';
import type {
  AIAnalysisResult,
  NormalizedEndpoint,
  NormalizedOpenAPI,
  ToolDefinition,
  ToolParameterSpec,
} from '../types';

function mapJsonType(rawType: unknown): ToolParameterSpec['type'] {
  if (rawType === 'integer') return 'integer';
  if (rawType === 'number') return 'number';
  if (rawType === 'boolean') return 'boolean';
  if (rawType === 'array') return 'array';
  if (rawType === 'object') return 'object';
  return 'string';
}

function buildToolParameters(endpoint: NormalizedEndpoint): ToolParameterSpec[] {
  const params: ToolParameterSpec[] = [];
  const usedNames = new Set<string>();

  const claimName = (raw: string, loc: string) => {
    let candidate = toSnakeCaseIdentifier(raw, `${loc}_param`);
    if (usedNames.has(candidate)) {
      candidate = `${loc}_${candidate}`;
    }
    let idx = 2;
    while (usedNames.has(candidate)) {
      candidate = `${candidate}_${idx++}`;
    }
    usedNames.add(candidate);
    return candidate;
  };

  for (const p of endpoint.parameters) {
    if (p.in === 'cookie') continue;
    const rawType = p.schema?.type;
    const enumVals = Array.isArray(p.schema?.enum) ? p.schema.enum : undefined;
    params.push({
      name: claimName(p.name, p.in),
      originalName: p.name,
      endpointId: endpoint.id,
      location: p.in,
      type: mapJsonType(rawType),
      required: p.in === 'path' ? true : p.required,
      description: p.description || `${p.in} parameter "${p.name}"`,
      defaultValue: p.schema?.default,
      enumValues: enumVals,
      schema: {
        ...p.schema,
        type: mapJsonType(rawType),
        ...(p.description ? { description: p.description } : {}),
        ...(enumVals ? { enum: enumVals } : {}),
      },
    });
  }

  if (endpoint.requestBody) {
    const schema = endpoint.requestBody.schema;
    const props =
      schema && typeof schema.properties === 'object' && schema.properties !== null
        ? (schema.properties as Record<string, Record<string, unknown>>)
        : null;
    const requiredSet = new Set<string>(
      Array.isArray(schema?.required) ? (schema.required as string[]) : []
    );

    if (props && Object.keys(props).length > 0) {
      for (const [propName, propSchema] of Object.entries(props)) {
        const cleanSchema = typeof propSchema === 'object' && propSchema !== null ? propSchema : { type: 'string' };
        const pType = mapJsonType(cleanSchema.type);
        const enumVals = Array.isArray(cleanSchema.enum) ? cleanSchema.enum : undefined;
        params.push({
          name: claimName(propName, 'body'),
          originalName: propName,
          endpointId: endpoint.id,
          location: 'body',
          type: pType,
          required: requiredSet.has(propName),
          description:
            typeof cleanSchema.description === 'string' && cleanSchema.description
              ? cleanSchema.description
              : `Request body field "${propName}"`,
          defaultValue: cleanSchema.default,
          enumValues: enumVals,
          schema: { ...cleanSchema, type: pType },
        });
      }
    } else {
      params.push({
        name: claimName('body', 'body'),
        originalName: 'body',
        endpointId: endpoint.id,
        location: 'body',
        type: 'object',
        required: endpoint.requestBody.required,
        description: endpoint.requestBody.description || 'JSON request body payload',
        schema: schema && Object.keys(schema).length > 0 ? schema : { type: 'object' },
      });
    }
  }

  return params;
}

export function buildInputJsonSchema(params: ToolParameterSpec[]): Record<string, unknown> {
  const properties: Record<string, unknown> = {};
  const required: string[] = [];

  for (const p of params) {
    const propSchema: Record<string, unknown> = {
      type: p.type,
      description: p.description,
    };
    if (p.enumValues && p.enumValues.length > 0) {
      propSchema.enum = p.enumValues;
    }
    if (p.defaultValue !== undefined) {
      propSchema.default = p.defaultValue;
    }
    if (p.type === 'array' && p.schema?.items) {
      propSchema.items = p.schema.items;
    }
    properties[p.name] = propSchema;
    if (p.required) {
      required.push(p.name);
    }
  }

  return {
    type: 'object',
    properties,
    ...(required.length > 0 ? { required } : {}),
    additionalProperties: false,
  };
}

export function generateDeterministicTools(spec: NormalizedOpenAPI): ToolDefinition[] {
  const usedNames = new Set<string>();

  return spec.endpoints.map((ep, index) => {
    let baseName = toSnakeCaseIdentifier(ep.operationId, `operation_${index + 1}`);
    if (usedNames.has(baseName)) {
      let c = 2;
      while (usedNames.has(`${baseName}_${c}`)) c++;
      baseName = `${baseName}_${c}`;
    }
    usedNames.add(baseName);

    const params = buildToolParameters(ep);
    const inputSchema = buildInputJsonSchema(params);

    const baseDesc = ep.description || ep.summary || `${ep.method} ${ep.path}`;
    const warningSuffix =
      ep.riskCategory === 'destructive'
        ? ' WARNING: Destructive or irreversible action. Confirm explicitly before invoking.'
        : ep.riskCategory === 'write'
          ? ' NOTE: Modifies backend data.'
          : ep.riskCategory === 'requires_review'
            ? ' NOTE: Flagged for review due to potential side effects.'
            : '';

    const enabledByDefault = ep.riskCategory === 'read_only';

    return {
      id: `tool_${index + 1}_${baseName}`,
      name: baseName,
      originalName: baseName,
      description: `${baseDesc}${warningSuffix}`.trim(),
      originalDescription: `${baseDesc}${warningSuffix}`.trim(),
      group: ep.tags[0] || 'general',
      enabled: enabledByDefault,
      riskCategory: ep.riskCategory,
      riskReasons: ep.riskReasons,
      source: 'deterministic',
      reviewStatus: enabledByDefault ? 'accepted' : 'pending',
      mappings: [
        {
          endpointId: ep.id,
          method: ep.method,
          path: ep.path,
          operationId: ep.operationId,
        },
      ],
      parameters: params,
      inputSchema,
      requiresAuth: ep.requiresAuth,
      paginationSupported: ep.pagination.supported,
      isGroupedOperation: false,
    };
  });
}

export function applyAISuggestionsToTools(
  baseTools: ToolDefinition[],
  analysis: AIAnalysisResult
): ToolDefinition[] {
  const suggestionMap = new Map(
    analysis.suggestions.map((s) => [s.endpointId, s])
  );
  const usedNames = new Set<string>();

  const singleTools: ToolDefinition[] = baseTools.map((tool): ToolDefinition => {
    const primaryEndpointId = tool.mappings[0]?.endpointId;
    const suggestion = primaryEndpointId ? suggestionMap.get(primaryEndpointId) : undefined;
    if (!suggestion) {
      let safeName = tool.name;
      while (usedNames.has(safeName)) safeName = `${safeName}_alt`;
      usedNames.add(safeName);
      return { ...tool, name: safeName };
    }

    let nextName = toSnakeCaseIdentifier(suggestion.suggestedName, tool.originalName);
    if (usedNames.has(nextName)) {
      let c = 2;
      while (usedNames.has(`${nextName}_${c}`)) c++;
      nextName = `${nextName}_${c}`;
    }
    usedNames.add(nextName);

    // Security invariant: never auto-enable write or destructive tools from AI output
    const isReadOnlySafe =
      tool.riskCategory === 'read_only' && suggestion.riskAssessment === 'read_only';
    const nextRisk =
      tool.riskCategory === 'destructive' || suggestion.riskAssessment === 'destructive'
        ? 'destructive'
        : tool.riskCategory === 'write' || suggestion.riskAssessment === 'write'
          ? 'write'
          : tool.riskCategory === 'requires_review' ||
              suggestion.riskAssessment === 'requires_review'
            ? 'requires_review'
            : 'read_only';

    const warningPrefix =
      nextRisk === 'destructive'
        ? 'WARNING: Destructive or irreversible action. '
        : '';

    const cleanDesc = suggestion.suggestedDescription.trim() || tool.originalDescription;
    const finalDesc =
      warningPrefix && !cleanDesc.toUpperCase().includes('WARNING')
        ? `${warningPrefix}${cleanDesc}`
        : cleanDesc;

    return {
      ...tool,
      name: nextName,
      description: finalDesc,
      group: suggestion.group?.trim() || tool.group,
      riskCategory: nextRisk,
      enabled: isReadOnlySafe ? tool.enabled : false,
      source: analysis.providerUsed === 'deterministic' ? 'deterministic' : 'ai',
      reviewStatus: isReadOnlySafe ? 'accepted' : 'pending',
      notes: suggestion.rationale,
    };
  });

  // Build real multi-endpoint composite tools from AI groupedOperations.
  // Always start disabled & pending explicit human mapping review.
  const toolByEndpointId = new Map<string, ToolDefinition>();
  for (const t of baseTools) {
    const epId = t.mappings[0]?.endpointId;
    if (epId && !toolByEndpointId.has(epId)) {
      toolByEndpointId.set(epId, t);
    }
  }

  const riskRank: Record<ToolDefinition['riskCategory'], number> = {
    read_only: 0,
    requires_review: 1,
    write: 2,
    destructive: 3,
  };

  const compositeTools: ToolDefinition[] = [];
  for (let gi = 0; gi < (analysis.groupedOperations || []).length; gi++) {
    const groupOp = analysis.groupedOperations[gi];
    const uniqueEpIds = Array.from(new Set(groupOp.endpointIds || []));
    const matchedTools = uniqueEpIds
      .map((id) => toolByEndpointId.get(id))
      .filter((t): t is ToolDefinition => Boolean(t));

    if (matchedTools.length < 2) continue;

    let compName = toSnakeCaseIdentifier(groupOp.name, `composite_workflow_${gi + 1}`);
    if (usedNames.has(compName)) {
      let c = 2;
      while (usedNames.has(`${compName}_${c}`)) c++;
      compName = `${compName}_${c}`;
    }
    usedNames.add(compName);

    const mappings = matchedTools.map((mt) => mt.mappings[0]).filter(Boolean);
    const combinedParams: ToolParameterSpec[] = [];
    const usedParamNames = new Set<string>();

    for (let si = 0; si < matchedTools.length; si++) {
      const mt = matchedTools[si];
      const epId = mt.mappings[0]?.endpointId;
      for (const p of mt.parameters) {
        let paramName = p.name;
        if (usedParamNames.has(paramName)) {
          paramName = toSnakeCaseIdentifier(`step_${si + 1}_${p.name}`, `${p.name}_${si + 1}`);
        }
        let suffix = 2;
        while (usedParamNames.has(paramName)) {
          paramName = `${paramName}_${suffix++}`;
        }
        usedParamNames.add(paramName);
        combinedParams.push({
          ...p,
          name: paramName,
          originalName: p.originalName || p.name,
          endpointId: p.endpointId || epId,
        });
      }
    }

    const combinedRisk = matchedTools.reduce<ToolDefinition['riskCategory']>(
      (worst, mt) => (riskRank[mt.riskCategory] > riskRank[worst] ? mt.riskCategory : worst),
      'read_only'
    );
    const combinedRiskReasons = Array.from(
      new Set(matchedTools.flatMap((mt) => mt.riskReasons || []))
    );
    const warningPrefix =
      combinedRisk === 'destructive'
        ? 'WARNING: Includes destructive operation(s). '
        : '';
    const baseDesc =
      groupOp.description?.trim() ||
      `Composite workflow executing ${mappings.map((m) => `${m.method} ${m.path}`).join(' -> ')}.`;
    const finalDesc =
      warningPrefix && !baseDesc.toUpperCase().includes('WARNING')
        ? `${warningPrefix}${baseDesc}`
        : baseDesc;

    compositeTools.push({
      id: `tool_composite_${gi + 1}_${compName}`,
      name: compName,
      originalName: compName,
      description: finalDesc,
      originalDescription: finalDesc,
      group: 'composite',
      enabled: false,
      riskCategory: combinedRisk,
      riskReasons: combinedRiskReasons,
      source: analysis.providerUsed === 'deterministic' ? 'deterministic' : 'ai',
      reviewStatus: 'pending',
      mappings,
      parameters: combinedParams,
      inputSchema: buildInputJsonSchema(combinedParams),
      requiresAuth: matchedTools.some((mt) => mt.requiresAuth),
      paginationSupported: matchedTools.some((mt) => mt.paginationSupported),
      isGroupedOperation: true,
      notes: groupOp.rationale || 'Suggested composite workflow — review each mapped step before enabling.',
    });
  }

  return [...singleTools, ...compositeTools];
}
