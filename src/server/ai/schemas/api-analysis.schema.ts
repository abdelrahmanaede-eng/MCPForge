import { z } from 'zod';

export const RiskCategorySchema = z.enum([
  'read_only',
  'write',
  'destructive',
  'requires_review',
]);

export const ApiAnalysisResponseSchema = z.object({
  summary: z.string().min(1).max(2000),
  endpointGroups: z
    .array(
      z.object({
        name: z.string().min(1).max(120),
        description: z.string().max(600),
        endpointIds: z.array(z.string().min(1)),
      })
    )
    .default([]),
  riskNotes: z.array(z.string().max(500)).default([]),
  warnings: z.array(z.string().max(500)).default([]),
});

export type ApiAnalysisPayload = z.infer<typeof ApiAnalysisResponseSchema>;

export const API_ANALYSIS_JSON_SCHEMA = {
  type: 'object',
  properties: {
    summary: { type: 'string', description: 'Concise overview of what this REST API does.' },
    endpointGroups: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          description: { type: 'string' },
          endpointIds: { type: 'array', items: { type: 'string' } },
        },
        required: ['name', 'description', 'endpointIds'],
      },
    },
    riskNotes: { type: 'array', items: { type: 'string' } },
    warnings: { type: 'array', items: { type: 'string' } },
  },
  required: ['summary', 'endpointGroups', 'riskNotes', 'warnings'],
};
