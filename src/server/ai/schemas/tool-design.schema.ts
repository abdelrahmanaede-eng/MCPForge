import { z } from 'zod';
import { RiskCategorySchema } from './api-analysis.schema';

export const ToolSuggestionItemSchema = z.object({
  endpointId: z.string().min(1),
  suggestedName: z.string().min(1).max(80),
  suggestedDescription: z.string().min(1).max(1000),
  group: z.string().min(1).max(80),
  recommendedEnabled: z.boolean(),
  riskAssessment: RiskCategorySchema,
  rationale: z.string().max(400),
});

export const GroupedOperationSchema = z.object({
  name: z.string().min(1).max(80),
  description: z.string().min(1).max(800),
  endpointIds: z.array(z.string().min(1)).min(2),
  rationale: z.string().max(400),
  safeToGenerate: z.boolean(),
});

export const ToolDesignResponseSchema = z.object({
  suggestions: z.array(ToolSuggestionItemSchema).default([]),
  groupedOperations: z.array(GroupedOperationSchema).default([]),
});

export type ToolDesignPayload = z.infer<typeof ToolDesignResponseSchema>;

export const TOOL_DESIGN_JSON_SCHEMA = {
  type: 'object',
  properties: {
    suggestions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          endpointId: { type: 'string' },
          suggestedName: {
            type: 'string',
            description: 'Clear snake_case MCP tool name describing the action.',
          },
          suggestedDescription: {
            type: 'string',
            description: 'Helpful AI-agent description of what the tool does and key warnings.',
          },
          group: { type: 'string' },
          recommendedEnabled: { type: 'boolean' },
          riskAssessment: {
            type: 'string',
            enum: ['read_only', 'write', 'destructive', 'requires_review'],
          },
          rationale: { type: 'string' },
        },
        required: [
          'endpointId',
          'suggestedName',
          'suggestedDescription',
          'group',
          'recommendedEnabled',
          'riskAssessment',
          'rationale',
        ],
      },
    },
    groupedOperations: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          description: { type: 'string' },
          endpointIds: { type: 'array', items: { type: 'string' } },
          rationale: { type: 'string' },
          safeToGenerate: { type: 'boolean' },
        },
        required: ['name', 'description', 'endpointIds', 'rationale', 'safeToGenerate'],
      },
    },
  },
  required: ['suggestions', 'groupedOperations'],
};
