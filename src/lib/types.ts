export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD' | 'OPTIONS';

export type AuthType =
  | 'none'
  | 'bearer'
  | 'api_key_header'
  | 'api_key_query'
  | 'basic'
  | 'oauth2_client_credentials';

export type RiskCategory = 'read_only' | 'write' | 'destructive' | 'requires_review';

export type AIProviderId = 'auto' | 'gemini' | 'groq' | 'openrouter' | 'deterministic';

export type ConcreteAIProviderId = 'gemini' | 'groq' | 'openrouter';

export type TransportMode = 'stdio' | 'streamable-http' | 'both';

export type ClientTarget =
  | 'claude_desktop'
  | 'cursor'
  | 'vscode'
  | 'generic_stdio'
  | 'streamable_http';

export type Locale = 'en' | 'ar';
export type ThemeMode = 'light' | 'dark';

export interface AuthConfig {
  type: AuthType;
  headerName: string;
  queryParamName: string;
  tokenPrefix: string;
  oauthTokenUrl: string;
  oauthScopes: string;
}

export interface ApiParameter {
  name: string;
  in: 'path' | 'query' | 'header' | 'cookie';
  required: boolean;
  description: string;
  schema: Record<string, unknown>;
}

export interface RequestBodyInfo {
  required: boolean;
  contentType: string;
  description: string;
  schema: Record<string, unknown>;
}

export interface ResponseInfo {
  statusCode: string;
  description: string;
  contentType?: string;
  schema?: Record<string, unknown>;
}

export interface PaginationInfo {
  supported: boolean;
  style: 'page' | 'offset' | 'cursor' | 'none';
  params: string[];
}

export interface NormalizedEndpoint {
  id: string;
  path: string;
  method: HttpMethod;
  operationId: string;
  summary: string;
  description: string;
  tags: string[];
  parameters: ApiParameter[];
  requestBody: RequestBodyInfo | null;
  responses: ResponseInfo[];
  requiresAuth: boolean;
  securitySchemes: string[];
  pagination: PaginationInfo;
  riskCategory: RiskCategory;
  riskReasons: string[];
  issues: string[];
}

export interface SecuritySchemeSummary {
  name: string;
  type: string;
  scheme?: string;
  in?: string;
  paramName?: string;
}

export interface SpecAnalysisSummary {
  totalEndpoints: number;
  methodCounts: {
    GET: number;
    POST: number;
    PUT: number;
    PATCH: number;
    DELETE: number;
    OTHER: number;
  };
  tags: string[];
  securitySchemes: SecuritySchemeSummary[];
  missingDescriptionCount: number;
  incompleteSchemaCount: number;
  dangerousCount: number;
  ambiguousCount: number;
  requiresReviewCount: number;
  specVersion: string;
}

export interface NormalizedOpenAPI {
  title: string;
  description: string;
  version: string;
  baseUrl: string;
  specVersion: string;
  sourceType: 'json' | 'yaml' | 'url' | 'manual';
  endpoints: NormalizedEndpoint[];
  summary: SpecAnalysisSummary;
  parseWarnings: string[];
  rawChunksCount: number;
}

export interface ToolMapping {
  endpointId: string;
  method: HttpMethod;
  path: string;
  operationId: string;
}

export interface ToolParameterSpec {
  name: string;
  originalName?: string;
  endpointId?: string;
  location: 'path' | 'query' | 'body' | 'header';
  type: 'string' | 'integer' | 'number' | 'boolean' | 'object' | 'array';
  required: boolean;
  description: string;
  defaultValue?: unknown;
  enumValues?: unknown[];
  schema: Record<string, unknown>;
}

export interface ToolDefinition {
  id: string;
  name: string;
  originalName: string;
  description: string;
  originalDescription: string;
  group: string;
  enabled: boolean;
  riskCategory: RiskCategory;
  riskReasons: string[];
  source: 'ai' | 'deterministic' | 'user';
  reviewStatus: 'accepted' | 'pending' | 'rejected';
  mappings: ToolMapping[];
  parameters: ToolParameterSpec[];
  inputSchema: Record<string, unknown>;
  requiresAuth: boolean;
  paginationSupported: boolean;
  isGroupedOperation: boolean;
  notes?: string;
}

export interface ApiProjectConfig {
  projectName: string;
  apiName: string;
  apiDescription: string;
  baseUrl: string;
  apiVersion: string;
  specUrl: string;
  serverName: string;
  packageName: string;
  timeoutSeconds: number;
  customHeaders: Array<{ name: string; value: string }>;
  apiNotes: string;
  tenantId: string;
  apiRestrictions: string;
  transportMode: TransportMode;
  httpPort: number;
  auth: AuthConfig;
}

export interface AIAnalysisResult {
  providerUsed: ConcreteAIProviderId | 'deterministic';
  modelUsed: string;
  fallbackOccurred: boolean;
  fallbackReason?: string;
  summary: string;
  endpointGroups: Array<{
    name: string;
    description: string;
    endpointIds: string[];
  }>;
  riskNotes: string[];
  warnings: string[];
  suggestions: Array<{
    endpointId: string;
    suggestedName: string;
    suggestedDescription: string;
    group: string;
    recommendedEnabled: boolean;
    riskAssessment: RiskCategory;
    rationale: string;
  }>;
  groupedOperations: Array<{
    name: string;
    description: string;
    endpointIds: string[];
    rationale: string;
    safeToGenerate: boolean;
  }>;
}

export interface GeneratedFile {
  path: string;
  content: string;
  language: 'python' | 'toml' | 'markdown' | 'json' | 'dockerfile' | 'env' | 'text';
  description: string;
}

export interface ValidationCheck {
  id: string;
  category: 'structure' | 'schema' | 'security' | 'mcp' | 'documentation';
  label: string;
  status: 'pass' | 'warn' | 'fail';
  detail: string;
}

export interface ValidationReport {
  valid: boolean;
  passedCount: number;
  warningCount: number;
  errorCount: number;
  checks: ValidationCheck[];
  secretFindings: string[];
  generatedAt: string;
}

export interface StoredProjectSummary {
  id: string;
  projectName: string;
  apiName: string;
  apiDescription: string;
  baseUrl: string;
  serverName: string;
  endpointCount: number;
  toolCount: number;
  enabledToolCount: number;
  authType: AuthType;
  transportMode: TransportMode;
  lastProviderUsed: string;
  status: 'draft' | 'analyzed' | 'generated' | 'exported';
  updatedAt: string;
  createdAt: string;
  config: ApiProjectConfig;
  spec: NormalizedOpenAPI | null;
  tools: ToolDefinition[];
  aiAnalysis: AIAnalysisResult | null;
}

export interface ProviderStatus {
  id: ConcreteAIProviderId;
  label: string;
  configured: boolean;
  model: string;
  mode: 'platform' | 'byok_only';
}

export interface ProvidersStatusResponse {
  providers: ProviderStatus[];
  platformDefaultAvailable: boolean;
  adminPasscodeRequired: boolean;
  rateLimitMode: 'memory' | 'external';
}

export interface ByokProviderConfig {
  apiKey: string;
  model: string;
}

export interface ByokSessionConfig {
  keys: Record<ConcreteAIProviderId, ByokProviderConfig>;
  preferredProvider: AIProviderId;
  useOnlyOwnKeys: boolean;
}
