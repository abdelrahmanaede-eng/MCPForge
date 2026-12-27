import { isSafePackagePath, scanForSecrets } from '../security';
import type {
  ApiProjectConfig,
  GeneratedFile,
  ToolDefinition,
  ValidationCheck,
  ValidationReport,
} from '../types';

const PYTHON_IDENTIFIER = /^[a-z_][a-z0-9_]*$/;

export function validateGeneratedProject(
  config: ApiProjectConfig,
  allTools: ToolDefinition[],
  files: GeneratedFile[]
): ValidationReport {
  const checks: ValidationCheck[] = [];
  const secretFindings: string[] = [];

  // 1. Required files present
  const requiredSuffixes = [
    'README.md',
    'pyproject.toml',
    '.env.example',
    '.gitignore',
    'mcp_config.json',
    'setup_wizard.py',
    'server.py',
    'api_client.py',
    'authentication.py',
    'generated_tools.py',
    'tests/test_tools.py',
  ];
  const paths = files.map((f) => f.path);
  const missing = requiredSuffixes.filter(
    (req) => !paths.some((p) => p === req || p.endsWith(`/${req}`))
  );

  checks.push({
    id: 'required_files',
    category: 'structure',
    label: 'Required package files',
    status: missing.length === 0 ? 'pass' : 'fail',
    detail:
      missing.length === 0
        ? `All ${requiredSuffixes.length} required project files are generated.`
        : `Missing required files: ${missing.join(', ')}`,
  });

  // 2. Safe ZIP paths
  const unsafePaths = paths.filter((p) => !isSafePackagePath(p));
  checks.push({
    id: 'safe_paths',
    category: 'security',
    label: 'Archive path confinement',
    status: unsafePaths.length === 0 ? 'pass' : 'fail',
    detail:
      unsafePaths.length === 0
        ? 'All generated file paths are relative and traversal-free.'
        : `Unsafe paths detected: ${unsafePaths.join(', ')}`,
  });

  // 3. Enabled tools check
  const enabledTools = allTools.filter((t) => t.enabled);
  checks.push({
    id: 'enabled_tools_count',
    category: 'mcp',
    label: 'Approved MCP tools',
    status: enabledTools.length > 0 ? 'pass' : 'warn',
    detail:
      enabledTools.length > 0
        ? `${enabledTools.length} tool(s) enabled for export (${allTools.length - enabledTools.length} disabled).`
        : 'No tools are currently enabled. Enable at least one tool in Step 6 before using the server.',
  });

  // 4. Unique & valid Python identifiers
  const seen = new Set<string>();
  const duplicates: string[] = [];
  const invalidIds: string[] = [];
  for (const t of enabledTools) {
    if (!PYTHON_IDENTIFIER.test(t.name)) invalidIds.push(t.name);
    if (seen.has(t.name)) duplicates.push(t.name);
    seen.add(t.name);
  }
  checks.push({
    id: 'tool_identifiers',
    category: 'schema',
    label: 'Tool names and uniqueness',
    status: duplicates.length === 0 && invalidIds.length === 0 ? 'pass' : 'fail',
    detail:
      duplicates.length === 0 && invalidIds.length === 0
        ? 'Every enabled tool has a unique, valid Python snake_case identifier.'
        : `Duplicates: ${duplicates.join(', ') || 'none'} · Invalid: ${invalidIds.join(', ') || 'none'}`,
  });

  // 5. Endpoint traceability
  const untraceable = enabledTools.filter(
    (t) => t.mappings.length === 0 || !t.mappings[0].path.startsWith('/')
  );
  checks.push({
    id: 'traceable_mappings',
    category: 'mcp',
    label: 'REST endpoint traceability',
    status: untraceable.length === 0 ? 'pass' : 'fail',
    detail:
      untraceable.length === 0
        ? 'Every enabled tool maps deterministically to a real REST operation.'
        : `Missing valid endpoint mapping on: ${untraceable.map((t) => t.name).join(', ')}`,
  });

  // 6. Destructive tool warning check
  const enabledDestructive = enabledTools.filter((t) => t.riskCategory === 'destructive');
  const unwarnedDestructive = enabledDestructive.filter(
    (t) => !/(warning|irreversible|destructive|delete|permanent)/i.test(t.description)
  );
  checks.push({
    id: 'destructive_guard',
    category: 'security',
    label: 'Write and destructive safeguards',
    status:
      unwarnedDestructive.length > 0
        ? 'warn'
        : enabledDestructive.length > 0
          ? 'warn'
          : 'pass',
    detail:
      enabledDestructive.length === 0
        ? 'No destructive tools are enabled in this export.'
        : unwarnedDestructive.length > 0
          ? `Enabled destructive tools missing explicit warnings: ${unwarnedDestructive.map((t) => t.name).join(', ')}`
          : `${enabledDestructive.length} destructive tool(s) explicitly enabled with client warnings.`,
  });

  // 7. Base URL configured check
  let validBaseUrl = false;
  try {
    const u = new URL(config.baseUrl);
    validBaseUrl = u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    validBaseUrl = false;
  }
  checks.push({
    id: 'base_url',
    category: 'structure',
    label: 'API base URL format',
    status: validBaseUrl ? 'pass' : 'warn',
    detail: validBaseUrl
      ? `Outbound HTTP client pinned to ${config.baseUrl}.`
      : 'No valid API_BASE_URL set yet. Configure it locally via setup_wizard.py or .env.',
  });

  // 8. Secret scan across all exported files
  for (const file of files) {
    const hits = scanForSecrets(file.content);
    for (const h of hits) {
      secretFindings.push(`${file.path}: ${h}`);
    }
  }
  checks.push({
    id: 'secret_scan',
    category: 'security',
    label: 'Zero credentials in export',
    status: secretFindings.length === 0 ? 'pass' : 'fail',
    detail:
      secretFindings.length === 0
        ? `Scanned ${files.length} generated files with zero credential leaks.`
        : `Blocked: ${secretFindings.length} potential secret(s) detected.`,
  });

  // 9. README & mcp_config.json integrity
  const readme = files.find((f) => f.path === 'README.md');
  const mcpConfig = files.find((f) => f.path === 'mcp_config.json');
  let configValidJson = false;
  if (mcpConfig) {
    try {
      JSON.parse(mcpConfig.content);
      configValidJson = true;
    } catch {
      configValidJson = false;
    }
  }
  checks.push({
    id: 'documentation_check',
    category: 'documentation',
    label: 'Dynamic README and client configs',
    status: readme && readme.content.length > 400 && configValidJson ? 'pass' : 'fail',
    detail:
      readme && configValidJson
        ? 'README.md and mcp_config.json generated and JSON-validated.'
        : 'README.md or mcp_config.json is missing or invalid.',
  });

  const passedCount = checks.filter((c) => c.status === 'pass').length;
  const warningCount = checks.filter((c) => c.status === 'warn').length;
  const errorCount = checks.filter((c) => c.status === 'fail').length;

  return {
    valid: errorCount === 0,
    passedCount,
    warningCount,
    errorCount,
    checks,
    secretFindings,
    generatedAt: new Date().toISOString(),
  };
}
