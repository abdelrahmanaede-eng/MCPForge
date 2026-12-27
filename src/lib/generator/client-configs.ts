import type { ApiProjectConfig, AuthConfig, ClientTarget } from '../types';

export function buildEnvTemplate(config: ApiProjectConfig): Record<string, string> {
  const env: Record<string, string> = {
    API_BASE_URL: config.baseUrl || 'https://api.example.com',
    API_TIMEOUT: String(config.timeoutSeconds || 30),
  };

  if (config.tenantId) {
    env.API_TENANT_ID = config.tenantId;
  }

  appendAuthEnvVars(env, config.auth);
  return env;
}

function appendAuthEnvVars(env: Record<string, string>, auth: AuthConfig) {
  switch (auth.type) {
    case 'bearer':
      env.API_AUTH_TYPE = 'bearer';
      env.API_TOKEN = '<your_bearer_token>';
      break;
    case 'api_key_header':
      env.API_AUTH_TYPE = 'api_key_header';
      env.API_KEY = '<your_api_key>';
      env.API_KEY_HEADER_NAME = auth.headerName || 'X-API-Key';
      break;
    case 'api_key_query':
      env.API_AUTH_TYPE = 'api_key_query';
      env.API_KEY = '<your_api_key>';
      env.API_KEY_QUERY_NAME = auth.queryParamName || 'api_key';
      break;
    case 'basic':
      env.API_AUTH_TYPE = 'basic';
      env.API_USERNAME = '<your_username>';
      env.API_PASSWORD = '<your_password>';
      break;
    case 'oauth2_client_credentials':
      env.API_AUTH_TYPE = 'oauth2_client_credentials';
      env.OAUTH_TOKEN_URL = auth.oauthTokenUrl || 'https://auth.example.com/oauth/token';
      env.OAUTH_CLIENT_ID = '<your_client_id>';
      env.OAUTH_CLIENT_SECRET = '<your_client_secret>';
      if (auth.oauthScopes) env.OAUTH_SCOPES = auth.oauthScopes;
      break;
    default:
      env.API_AUTH_TYPE = 'none';
      break;
  }
}

export interface ClientConfigSnippet {
  id: ClientTarget;
  label: string;
  configPath: string;
  note: string;
  json: string;
}

export function generateClientConfigs(config: ApiProjectConfig): ClientConfigSnippet[] {
  const serverKey = config.serverName || 'mcpforge-server';
  const pkg = config.packageName || 'generated_server';
  const env = buildEnvTemplate(config);
  const projectDir = `/path/to/${serverKey}`;

  const stdioEntry = {
    command: 'uv',
    args: ['--directory', projectDir, 'run', 'python', '-m', pkg],
    env,
  };

  const claudeConfig = {
    mcpServers: {
      [serverKey]: stdioEntry,
    },
  };

  const cursorConfig = {
    mcpServers: {
      [serverKey]: stdioEntry,
    },
  };

  const vscodeConfig = {
    servers: {
      [serverKey]: {
        type: 'stdio',
        ...stdioEntry,
      },
    },
  };

  const genericStdio = {
    mcpServers: {
      [serverKey]: stdioEntry,
    },
  };

  const httpConfig = {
    mcpServers: {
      [serverKey]: {
        url: `http://127.0.0.1:${config.httpPort || 8000}/mcp`,
        transport: 'streamable-http',
      },
    },
  };

  return [
    {
      id: 'claude_desktop',
      label: 'Claude Desktop',
      configPath:
        'macOS: ~/Library/Application Support/Claude/claude_desktop_config.json · Windows: %APPDATA%\\Claude\\claude_desktop_config.json',
      note: 'Replace /path/to/... with the extracted folder path and fill in your local credentials.',
      json: JSON.stringify(claudeConfig, null, 2),
    },
    {
      id: 'cursor',
      label: 'Cursor',
      configPath: 'Project: .cursor/mcp.json · Global: ~/.cursor/mcp.json',
      note: 'Cursor reads servers under the top-level "mcpServers" key.',
      json: JSON.stringify(cursorConfig, null, 2),
    },
    {
      id: 'vscode',
      label: 'VS Code (MCP)',
      configPath: 'Workspace: .vscode/mcp.json',
      note: 'Native VS Code MCP config uses the top-level "servers" key with "type": "stdio".',
      json: JSON.stringify(vscodeConfig, null, 2),
    },
    {
      id: 'generic_stdio',
      label: 'Generic STDIO Client',
      configPath: 'Client-specific MCP JSON configuration',
      note: 'Standard STDIO launcher command compatible with any MCP host supporting uv.',
      json: JSON.stringify(genericStdio, null, 2),
    },
    {
      id: 'streamable_http',
      label: 'Streamable HTTP',
      configPath: `Start locally: MCP_TRANSPORT=streamable-http uv run python -m ${pkg}`,
      note:
        config.transportMode === 'stdio'
          ? 'Streamable HTTP is disabled in this server configuration. Enable it in Step 2 to expose /mcp.'
          : 'Bind behind TLS / authentication before exposing beyond localhost.',
      json: JSON.stringify(httpConfig, null, 2),
    },
  ];
}
