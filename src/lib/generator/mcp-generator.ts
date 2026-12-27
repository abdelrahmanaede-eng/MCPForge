import { toSnakeCaseIdentifier } from '../security';
import type {
  ApiProjectConfig,
  GeneratedFile,
  ToolDefinition,
  ToolParameterSpec,
} from '../types';
import { buildEnvTemplate, generateClientConfigs } from './client-configs';

function pyStr(value: string): string {
  const escaped = value
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\r/g, '\\r')
    .replace(/\n/g, '\\n')
    .replace(/\t/g, '\\t')
    .replace(/\0/g, '');
  return `"${escaped}"`;
}

function pyType(param: ToolParameterSpec): string {
  switch (param.type) {
    case 'integer':
      return 'int';
    case 'number':
      return 'float';
    case 'boolean':
      return 'bool';
    case 'array':
      return 'list[Any]';
    case 'object':
      return 'dict[str, Any]';
    default:
      return 'str';
  }
}

function pyClassName(toolName: string): string {
  const parts = toolName.split('_').filter(Boolean);
  const pascal = parts
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join('');
  return `${pascal || 'Tool'}Input`;
}

function renderEnvExample(config: ApiProjectConfig): string {
  const env = buildEnvTemplate(config);
  const lines = [
    '# Copy this file to .env and fill in your credentials locally.',
    '# Never commit .env to version control.',
    '',
  ];
  for (const [k, v] of Object.entries(env)) {
    const cleanVal = v.startsWith('<') ? '' : v;
    lines.push(`${k}=${cleanVal}`);
  }
  lines.push(`MCP_TRANSPORT=${config.transportMode === 'streamable-http' ? 'streamable-http' : 'stdio'}`);
  if (config.transportMode !== 'stdio') {
    lines.push(`MCP_HTTP_HOST=127.0.0.1`);
    lines.push(`MCP_HTTP_PORT=${config.httpPort || 8000}`);
  }
  lines.push('MCP_LOG_LEVEL=INFO');
  return lines.join('\n') + '\n';
}

function renderGitignore(): string {
  return [
    '.env',
    '.env.*',
    '!.env.example',
    '__pycache__/',
    '*.py[cod]',
    '.venv/',
    'dist/',
    'build/',
    '*.egg-info/',
    '.pytest_cache/',
    '.DS_Store',
    '',
  ].join('\n');
}

function renderPyproject(config: ApiProjectConfig, pkg: string): string {
  const distName = config.serverName.replace(/[^a-zA-Z0-9_-]/g, '-').toLowerCase() || 'generated-mcp-server';
  return `[project]
name = ${pyStr(distName)}
version = "0.1.0"
description = ${pyStr(config.apiDescription || `Standalone MCP server for ${config.apiName}`)}
readme = "README.md"
requires-python = ">=3.11"
dependencies = [
    "mcp[cli]>=1.2.0",
    "httpx>=0.27.0",
    "pydantic>=2.7.0",
    "python-dotenv>=1.0.1",
]

[project.optional-dependencies]
dev = [
    "pytest>=8.2.0",
]

[project.scripts]
${distName} = "${pkg}.server:main"

[build-system]
requires = ["hatchling>=1.24.0"]
build-backend = "hatchling.build"

[tool.hatch.build.targets.wheel]
packages = ["src/${pkg}"]
`;
}

function renderDockerfile(pkg: string, config: ApiProjectConfig): string {
  const transport = config.transportMode === 'streamable-http' ? 'streamable-http' : 'stdio';
  const port = config.httpPort || 8000;
  return `FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \\
    PYTHONUNBUFFERED=1 \\
    MCP_TRANSPORT=${transport} \\
    MCP_HTTP_HOST=0.0.0.0 \\
    MCP_HTTP_PORT=${port}

WORKDIR /app

COPY pyproject.toml README.md ./
COPY src ./src

RUN pip install --no-cache-dir .

USER nobody
${transport === 'streamable-http' ? `EXPOSE ${port}\n` : ''}
CMD ["python", "-m", "${pkg}"]
`;
}

function renderConfigPy(config: ApiProjectConfig): string {
  const customHeaders = config.customHeaders
    .filter((h) => h.name.trim() && h.value.trim())
    .filter((h) => !/(authorization|cookie|token|api[-_]?key|secret|password)/i.test(h.name));

  const headersEntries = customHeaders
    .map((h) => `        ${pyStr(h.name.trim())}: ${pyStr(h.value.trim())},`)
    .join('\n');

  return `"""Runtime configuration loaded strictly from environment variables."""

from __future__ import annotations

import os
from dataclasses import dataclass, field
from urllib.parse import urlparse

from dotenv import load_dotenv

load_dotenv()

DEFAULT_BASE_URL = ${pyStr(config.baseUrl || '')}
DEFAULT_AUTH_TYPE = ${pyStr(config.auth.type)}
DEFAULT_TIMEOUT = ${Number.isFinite(config.timeoutSeconds) && config.timeoutSeconds > 0 ? config.timeoutSeconds : 30}


@dataclass(frozen=True)
class Settings:
    """Validated runtime settings for the MCP server."""

    server_name: str = ${pyStr(config.serverName || 'mcpforge-server')}
    api_name: str = ${pyStr(config.apiName || 'REST API')}
    api_base_url: str = field(default_factory=lambda: os.getenv("API_BASE_URL", DEFAULT_BASE_URL).strip().rstrip("/"))
    api_auth_type: str = field(default_factory=lambda: os.getenv("API_AUTH_TYPE", DEFAULT_AUTH_TYPE).strip().lower())
    api_token: str = field(default_factory=lambda: os.getenv("API_TOKEN", "").strip())
    api_key: str = field(default_factory=lambda: os.getenv("API_KEY", "").strip())
    api_key_header_name: str = field(default_factory=lambda: os.getenv("API_KEY_HEADER_NAME", ${pyStr(config.auth.headerName || 'X-API-Key')}).strip())
    api_key_query_name: str = field(default_factory=lambda: os.getenv("API_KEY_QUERY_NAME", ${pyStr(config.auth.queryParamName || 'api_key')}).strip())
    api_username: str = field(default_factory=lambda: os.getenv("API_USERNAME", "").strip())
    api_password: str = field(default_factory=lambda: os.getenv("API_PASSWORD", "").strip())
    oauth_token_url: str = field(default_factory=lambda: os.getenv("OAUTH_TOKEN_URL", ${pyStr(config.auth.oauthTokenUrl || '')}).strip())
    oauth_client_id: str = field(default_factory=lambda: os.getenv("OAUTH_CLIENT_ID", "").strip())
    oauth_client_secret: str = field(default_factory=lambda: os.getenv("OAUTH_CLIENT_SECRET", "").strip())
    oauth_scopes: str = field(default_factory=lambda: os.getenv("OAUTH_SCOPES", ${pyStr(config.auth.oauthScopes || '')}).strip())
    api_tenant_id: str = field(default_factory=lambda: os.getenv("API_TENANT_ID", ${pyStr(config.tenantId || '')}).strip())
    timeout_seconds: float = field(default_factory=lambda: float(os.getenv("API_TIMEOUT", str(DEFAULT_TIMEOUT))))
    transport: str = field(default_factory=lambda: os.getenv("MCP_TRANSPORT", "stdio").strip().lower())
    http_host: str = field(default_factory=lambda: os.getenv("MCP_HTTP_HOST", "127.0.0.1").strip())
    http_port: int = field(default_factory=lambda: int(os.getenv("MCP_HTTP_PORT", ${pyStr(String(config.httpPort || 8000))})))
    log_level: str = field(default_factory=lambda: os.getenv("MCP_LOG_LEVEL", "INFO").strip().upper())
    static_headers: dict[str, str] = field(default_factory=lambda: {
${headersEntries || '        # No extra non-sensitive static headers configured'}
    })

    def allowed_origin(self) -> tuple[str, str]:
        """Return (scheme, netloc) of the configured API base URL."""
        parsed = urlparse(self.api_base_url)
        if parsed.scheme not in ("http", "https") or not parsed.netloc:
            raise ValueError("API_BASE_URL must be a valid http:// or https:// URL.")
        return parsed.scheme, parsed.netloc

    def masked_summary(self) -> dict[str, object]:
        """Return non-sensitive diagnostic info safe for logging."""
        return {
            "server_name": self.server_name,
            "api_base_url": self.api_base_url,
            "api_auth_type": self.api_auth_type,
            "credentials_configured": bool(
                self.api_token
                or self.api_key
                or (self.api_username and self.api_password)
                or (self.oauth_client_id and self.oauth_client_secret)
                or self.api_auth_type == "none"
            ),
            "timeout_seconds": self.timeout_seconds,
            "transport": self.transport,
        }
`;
}

function renderErrorsPy(): string {
  return `"""Readable, credential-safe exception types returned to MCP clients."""

from __future__ import annotations


class MCPServerError(Exception):
    """Base error for generated MCP server operations."""

    def __init__(self, message: str, status_code: int | None = None) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code

    def to_user_message(self) -> str:
        if self.status_code is not None:
            return f"API error (HTTP {self.status_code}): {self.message}"
        return self.message


class ConfigurationError(MCPServerError):
    """Raised when required runtime configuration is missing or invalid."""


class AuthenticationError(MCPServerError):
    """Raised when authentication credentials are missing or rejected."""


class DestinationNotAllowedError(MCPServerError):
    """Raised when a request attempts to leave the configured API base URL."""
`;
}

function renderAuthenticationPy(): string {
  return `"""Configuration-driven authentication adapters for outbound REST requests."""

from __future__ import annotations

import base64
import time
from typing import Any

import httpx

from .config import Settings
from .errors import AuthenticationError


class AuthAdapter:
    """Applies configured authentication to outgoing HTTP requests."""

    def __init__(self, settings: Settings) -> None:
        self.settings = settings
        self._oauth_token: str | None = None
        self._oauth_expires_at: float = 0.0

    def _fetch_oauth2_token(self) -> str:
        if self._oauth_token and time.monotonic() < self._oauth_expires_at - 30:
            return self._oauth_token

        if not self.settings.oauth_token_url:
            raise AuthenticationError("OAUTH_TOKEN_URL is required for OAuth2 client credentials.")
        if not self.settings.oauth_client_id or not self.settings.oauth_client_secret:
            raise AuthenticationError(
                "OAUTH_CLIENT_ID and OAUTH_CLIENT_SECRET are required for OAuth2."
            )

        payload: dict[str, str] = {"grant_type": "client_credentials"}
        if self.settings.oauth_scopes:
            payload["scope"] = self.settings.oauth_scopes

        with httpx.Client(timeout=self.settings.timeout_seconds) as client:
            resp = client.post(
                self.settings.oauth_token_url,
                data=payload,
                auth=(self.settings.oauth_client_id, self.settings.oauth_client_secret),
                headers={"Accept": "application/json"},
            )

        if resp.status_code >= 400:
            raise AuthenticationError(
                "Failed to acquire OAuth2 access token.", status_code=resp.status_code
            )

        data = resp.json()
        token = data.get("access_token")
        if not token or not isinstance(token, str):
            raise AuthenticationError("OAuth2 token endpoint did not return access_token.")

        expires_in = float(data.get("expires_in", 3600))
        self._oauth_token = token
        self._oauth_expires_at = time.monotonic() + max(expires_in, 60.0)
        return token

    def apply(
        self, headers: dict[str, str], params: dict[str, Any]
    ) -> tuple[dict[str, str], dict[str, Any]]:
        """Return updated (headers, params) with authentication applied."""
        auth_type = self.settings.api_auth_type
        out_headers = dict(headers)
        out_params = dict(params)

        if self.settings.api_tenant_id:
            out_headers.setdefault("X-Tenant-ID", self.settings.api_tenant_id)

        if auth_type == "none":
            return out_headers, out_params

        if auth_type == "bearer":
            if not self.settings.api_token:
                raise AuthenticationError("API_TOKEN is missing for bearer authentication.")
            out_headers["Authorization"] = f"Bearer {self.settings.api_token}"
            return out_headers, out_params

        if auth_type == "api_key_header":
            if not self.settings.api_key:
                raise AuthenticationError("API_KEY is missing for header API key authentication.")
            header_name = self.settings.api_key_header_name or "X-API-Key"
            out_headers[header_name] = self.settings.api_key
            return out_headers, out_params

        if auth_type == "api_key_query":
            if not self.settings.api_key:
                raise AuthenticationError("API_KEY is missing for query API key authentication.")
            param_name = self.settings.api_key_query_name or "api_key"
            out_params[param_name] = self.settings.api_key
            return out_headers, out_params

        if auth_type == "basic":
            if not self.settings.api_username or not self.settings.api_password:
                raise AuthenticationError(
                    "API_USERNAME and API_PASSWORD are required for basic authentication."
                )
            raw = f"{self.settings.api_username}:{self.settings.api_password}".encode("utf-8")
            encoded = base64.b64encode(raw).decode("ascii")
            out_headers["Authorization"] = f"Basic {encoded}"
            return out_headers, out_params

        if auth_type == "oauth2_client_credentials":
            token = self._fetch_oauth2_token()
            out_headers["Authorization"] = f"Bearer {token}"
            return out_headers, out_params

        raise AuthenticationError(f"Unsupported API_AUTH_TYPE: {auth_type}")
`;
}

function renderApiClientPy(): string {
  return `"""Constrained HTTP client pinned to the configured API_BASE_URL."""

from __future__ import annotations

import logging
import time
from typing import Any
from urllib.parse import quote, urljoin, urlparse

import httpx

from .authentication import AuthAdapter
from .config import Settings
from .errors import (
    AuthenticationError,
    ConfigurationError,
    DestinationNotAllowedError,
    MCPServerError,
)

logger = logging.getLogger("mcpforge.api_client")

IDEMPOTENT_METHODS = {"GET", "HEAD", "OPTIONS"}
TRANSIENT_STATUS_CODES = {429, 502, 503, 504}


class RestApiClient:
    """Executes approved REST operations without exposing arbitrary URL access."""

    def __init__(
        self,
        settings: Settings,
        transport: httpx.BaseTransport | None = None,
    ) -> None:
        self.settings = settings
        self.auth = AuthAdapter(settings)
        self._transport = transport

    def _build_safe_url(self, path_template: str, path_params: dict[str, Any]) -> str:
        if not self.settings.api_base_url:
            raise ConfigurationError("API_BASE_URL is not configured. Run setup_wizard.py or set .env.")

        if "://" in path_template or path_template.startswith("//"):
            raise DestinationNotAllowedError("Operation path must be relative to API_BASE_URL.")

        rendered_path = path_template
        for key, value in path_params.items():
            encoded = quote(str(value), safe="")
            if ".." in encoded:
                raise DestinationNotAllowedError("Path traversal sequence rejected.")
            rendered_path = rendered_path.replace("{" + key + "}", encoded)

        base = self.settings.api_base_url.rstrip("/") + "/"
        relative = rendered_path.lstrip("/")
        full_url = urljoin(base, relative)

        base_scheme, base_netloc = self.settings.allowed_origin()
        target = urlparse(full_url)
        if target.scheme != base_scheme or target.netloc != base_netloc:
            raise DestinationNotAllowedError(
                "Resolved URL does not match configured API_BASE_URL host."
            )
        return full_url

    def request(
        self,
        method: str,
        path_template: str,
        *,
        path_params: dict[str, Any] | None = None,
        query_params: dict[str, Any] | None = None,
        header_params: dict[str, Any] | None = None,
        json_body: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        upper_method = method.upper()
        url = self._build_safe_url(path_template, path_params or {})

        clean_query = {
            k: v for k, v in (query_params or {}).items() if v is not None
        }
        headers = {
            "Accept": "application/json",
            "User-Agent": f"MCPForge-Server/{self.settings.server_name}",
            **self.settings.static_headers,
        }
        for hk, hv in (header_params or {}).items():
            if hv is not None:
                headers[str(hk)] = str(hv)

        headers, clean_query = self.auth.apply(headers, clean_query)

        # Safe retry policy: ONLY retry idempotent methods. Never auto-retry writes.
        max_attempts = 2 if upper_method in IDEMPOTENT_METHODS else 1
        last_error: Exception | None = None

        for attempt in range(1, max_attempts + 1):
            try:
                logger.info(
                    "HTTP %s %s (attempt %d/%d)",
                    upper_method,
                    path_template,
                    attempt,
                    max_attempts,
                )
                with httpx.Client(
                    timeout=self.settings.timeout_seconds,
                    transport=self._transport,
                    follow_redirects=False,
                ) as client:
                    response = client.request(
                        method=upper_method,
                        url=url,
                        params=clean_query,
                        headers=headers,
                        json=json_body if json_body is not None else None,
                    )

                if response.status_code in (401, 403):
                    raise AuthenticationError(
                        "Upstream API rejected credentials.",
                        status_code=response.status_code,
                    )

                if response.status_code in TRANSIENT_STATUS_CODES and attempt < max_attempts:
                    time.sleep(0.4 * attempt)
                    continue

                if response.status_code >= 400:
                    detail = self._extract_error_message(response)
                    raise MCPServerError(detail, status_code=response.status_code)

                return self._normalize_response(response)
            except (httpx.TimeoutException, httpx.TransportError) as exc:
                last_error = exc
                if attempt < max_attempts:
                    time.sleep(0.4 * attempt)
                    continue
                raise MCPServerError(f"Network error contacting API: {type(exc).__name__}") from None

        raise MCPServerError(f"Request failed: {type(last_error).__name__ if last_error else 'Unknown'}")

    @staticmethod
    def _extract_error_message(response: httpx.Response) -> str:
        try:
            body = response.json()
            if isinstance(body, dict):
                for key in ("message", "error", "detail", "title"):
                    val = body.get(key)
                    if isinstance(val, str) and val.strip():
                        return val.strip()[:400]
        except ValueError:
            pass
        text = response.text.strip()
        return text[:300] if text else response.reason_phrase or "Request failed"

    @staticmethod
    def _normalize_response(response: httpx.Response) -> dict[str, Any]:
        if response.status_code == 204 or not response.content:
            return {"status": response.status_code, "ok": True, "data": None}
        content_type = response.headers.get("content-type", "")
        if "json" in content_type.lower():
            return {"status": response.status_code, "ok": True, "data": response.json()}
        return {"status": response.status_code, "ok": True, "text": response.text[:8000]}
`;
}

function renderSchemasPy(tools: ToolDefinition[]): string {
  const models: string[] = [
    '"""Pydantic input validation models for generated MCP tools."""',
    '',
    'from __future__ import annotations',
    '',
    'from typing import Any',
    '',
    'from pydantic import BaseModel, Field',
    '',
  ];

  for (const tool of tools) {
    const cls = pyClassName(tool.name);
    models.push(`class ${cls}(BaseModel):`);
    models.push(`    """Validated input schema for ${tool.name}."""`);
    if (tool.parameters.length === 0) {
      models.push('    pass');
    } else {
      for (const p of tool.parameters) {
        const t = pyType(p);
        const desc = pyStr(p.description.slice(0, 300));
        if (p.required) {
          models.push(`    ${p.name}: ${t} = Field(..., description=${desc})`);
        } else {
          models.push(`    ${p.name}: ${t} | None = Field(default=None, description=${desc})`);
        }
      }
    }
    models.push('');
    models.push('');
  }

  return models.join('\n');
}

function renderGeneratedToolsPy(tools: ToolDefinition[]): string {
  const lines: string[] = [
    '"""Generated MCP tool registrations mapped deterministically to REST operations."""',
    '',
    'from __future__ import annotations',
    '',
    'from typing import Any',
    '',
    'from mcp.server.fastmcp import FastMCP',
    '',
    'from .api_client import RestApiClient',
    'from .errors import MCPServerError',
    '',
    'TOOL_REGISTRY: list[dict[str, Any]] = [',
  ];

  for (const t of tools) {
    const m = t.mappings[0];
    const isComposite = t.isGroupedOperation && t.mappings.length >= 2;
    lines.push('    {');
    lines.push(`        "name": ${pyStr(t.name)},`);
    lines.push(`        "method": ${pyStr(isComposite ? 'COMPOSITE' : m?.method || 'GET')},`);
    lines.push(`        "path": ${pyStr(isComposite ? t.mappings.map((mp) => `${mp.method} ${mp.path}`).join(' -> ') : m?.path || '/')},`);
    lines.push(`        "risk_category": ${pyStr(t.riskCategory)},`);
    lines.push(`        "requires_auth": ${t.requiresAuth ? 'True' : 'False'},`);
    lines.push(`        "is_grouped": ${isComposite ? 'True' : 'False'},`);
    if (isComposite) {
      lines.push(
        `        "steps": [${t.mappings.map((mp) => `{"method": ${pyStr(mp.method)}, "path": ${pyStr(mp.path)}}`).join(', ')}],`
      );
    }
    lines.push(`        "description": ${pyStr(t.description.slice(0, 400))},`);
    lines.push('    },');
  }
  lines.push(']');
  lines.push('');
  lines.push('');
  lines.push('def register_tools(mcp: FastMCP, client: RestApiClient) -> None:');
  lines.push('    """Register all approved MCP tools on the FastMCP server instance."""');

  if (tools.length === 0) {
    lines.push('    return None');
    return lines.join('\n') + '\n';
  }

  for (const t of tools) {
    const m = t.mappings[0];
    const method = m?.method || 'GET';
    const path = m?.path || '/';
    const isComposite = t.isGroupedOperation && t.mappings.length >= 2;

    // Build Python parameter signature: required parameters first
    const requiredParams = t.parameters.filter((p) => p.required);
    const optionalParams = t.parameters.filter((p) => !p.required);
    const orderedParams = [...requiredParams, ...optionalParams];

    const sigParts = orderedParams.map((p) => {
      const typ = pyType(p);
      return p.required ? `${p.name}: ${typ}` : `${p.name}: ${typ} | None = None`;
    });

    const emitRequestBlock = (
      stepMethod: string,
      stepPath: string,
      stepParams: ToolParameterSpec[],
      indent: string,
      assignVar?: string
    ) => {
      const pathEntries = stepParams
        .filter((p) => p.location === 'path')
        .map((p) => `${indent}        ${pyStr(p.originalName || originalKeyFromPath(stepPath, p.name))}: ${p.name},`);
      const queryEntries = stepParams
        .filter((p) => p.location === 'query')
        .map((p) => `${indent}        ${pyStr(p.originalName || p.name)}: ${p.name},`);
      const headerEntries = stepParams
        .filter((p) => p.location === 'header')
        .map((p) => `${indent}        ${pyStr(p.originalName || p.name)}: ${p.name},`);
      const bodyParams = stepParams.filter((p) => p.location === 'body');

      if (pathEntries.length > 0) {
        lines.push(`${indent}    path_params = {`);
        lines.push(...pathEntries);
        lines.push(`${indent}    }`);
      } else {
        lines.push(`${indent}    path_params: dict[str, Any] = {}`);
      }

      if (queryEntries.length > 0) {
        lines.push(`${indent}    query_params = {`);
        lines.push(...queryEntries);
        lines.push(`${indent}    }`);
      } else {
        lines.push(`${indent}    query_params: dict[str, Any] = {}`);
      }

      if (headerEntries.length > 0) {
        lines.push(`${indent}    header_params = {`);
        lines.push(...headerEntries);
        lines.push(`${indent}    }`);
      } else {
        lines.push(`${indent}    header_params: dict[str, Any] = {}`);
      }

      if (
        bodyParams.length === 1 &&
        (bodyParams[0].originalName === 'body' || bodyParams[0].name === 'body') &&
        bodyParams[0].type === 'object'
      ) {
        lines.push(`${indent}    json_body: dict[str, Any] | None = ${bodyParams[0].name}`);
      } else if (bodyParams.length > 0) {
        lines.push(`${indent}    json_body: dict[str, Any] | None = {`);
        lines.push(`${indent}        k: v for k, v in {`);
        for (const bp of bodyParams) {
          lines.push(`${indent}            ${pyStr(bp.originalName || bp.name)}: ${bp.name},`);
        }
        lines.push(`${indent}        }.items() if v is not None`);
        lines.push(`${indent}    }`);
      } else {
        lines.push(`${indent}    json_body = None`);
      }

      const callPrefix = assignVar ? `${assignVar} = ` : 'return ';
      lines.push(`${indent}    ${callPrefix}client.request(`);
      lines.push(`${indent}        method=${pyStr(stepMethod)},`);
      lines.push(`${indent}        path_template=${pyStr(stepPath)},`);
      lines.push(`${indent}        path_params=path_params,`);
      lines.push(`${indent}        query_params=query_params,`);
      lines.push(`${indent}        header_params=header_params,`);
      lines.push(`${indent}        json_body=json_body,`);
      lines.push(`${indent}    )`);
    };

    lines.push('');
    lines.push(`    @mcp.tool(name=${pyStr(t.name)}, description=${pyStr(t.description.slice(0, 600))})`);
    lines.push(`    def ${t.name}(${sigParts.join(', ')}) -> dict[str, Any]:`);
    lines.push(`        """${t.description.replace(/"""/g, '\\"\\"\\"').replace(/\n/g, ' ')}"""`);

    if (isComposite) {
      lines.push('        step_results: list[dict[str, Any]] = []');
      for (let si = 0; si < t.mappings.length; si++) {
        const step = t.mappings[si];
        const stepParams = t.parameters.filter((p) => p.endpointId === step.endpointId);
        lines.push('        try:');
        emitRequestBlock(step.method, step.path, stepParams, '        ', `step_${si + 1}_res`);
        lines.push(`            step_results.append({`);
        lines.push(`                "step": ${si + 1},`);
        lines.push(`                "operation": ${pyStr(`${step.method} ${step.path}`)},`);
        lines.push(`                "result": step_${si + 1}_res,`);
        lines.push('            })');
        lines.push('        except MCPServerError as exc:');
        lines.push('            return {');
        lines.push('                "ok": False,');
        lines.push(`                "failed_step": ${si + 1},`);
        lines.push(`                "operation": ${pyStr(`${step.method} ${step.path}`)},`);
        lines.push('                "error": exc.to_user_message(),');
        lines.push('                "completed_steps": step_results,');
        lines.push('            }');
      }
      lines.push(`        return {"ok": True, "tool": ${pyStr(t.name)}, "steps": step_results}`);
    } else {
      lines.push('        try:');
      emitRequestBlock(method, path, t.parameters, '        ');
      lines.push('        except MCPServerError as exc:');
      lines.push('            return {"ok": False, "error": exc.to_user_message()}');
    }
  }

  return lines.join('\n') + '\n';
}

function originalKeyFromPath(pathTemplate: string, paramName: string): string {
  const matches = pathTemplate.match(/\{([^}]+)\}/g) || [];
  for (const m of matches) {
    const raw = m.slice(1, -1);
    if (raw === paramName || toSnakeCaseIdentifier(raw) === paramName) {
      return raw;
    }
  }
  return paramName;
}

function renderServerPy(): string {
  return `"""Standalone MCP server entrypoint supporting STDIO and Streamable HTTP."""

from __future__ import annotations

import logging
import sys

from mcp.server.fastmcp import FastMCP

from .api_client import RestApiClient
from .config import Settings
from .generated_tools import register_tools


def configure_logging(level: str) -> None:
    """Log strictly to stderr so STDIO JSON-RPC frames on stdout remain clean."""
    logging.basicConfig(
        level=getattr(logging, level, logging.INFO),
        format="%(asctime)s %(levelname)s %(name)s %(message)s",
        stream=sys.stderr,
    )


def create_server(settings: Settings | None = None) -> FastMCP:
    cfg = settings or Settings()
    configure_logging(cfg.log_level)
    logger = logging.getLogger("mcpforge.server")
    logger.info("Initializing server %s", cfg.masked_summary())

    if cfg.transport == "streamable-http":
        mcp = FastMCP(cfg.server_name, host=cfg.http_host, port=cfg.http_port)
    else:
        mcp = FastMCP(cfg.server_name)

    client = RestApiClient(cfg)
    register_tools(mcp, client)
    return mcp


def main() -> None:
    cfg = Settings()
    server = create_server(cfg)
    if cfg.transport == "streamable-http":
        server.run(transport="streamable-http")
    else:
        server.run(transport="stdio")


if __name__ == "__main__":
    main()
`;
}

function renderSetupWizardPy(config: ApiProjectConfig): string {
  return `#!/usr/bin/env python3
"""Interactive local setup wizard that creates .env with restrictive permissions."""

from __future__ import annotations

import getpass
import os
import stat
from pathlib import Path
from urllib.parse import urlparse


def prompt_url(label: str, default: str) -> str:
    while True:
        raw = input(f"{label} [{default}]: ").strip() or default
        parsed = urlparse(raw)
        if parsed.scheme in ("http", "https") and parsed.netloc:
            return raw.rstrip("/")
        print("Please enter a valid http:// or https:// URL.")


def main() -> None:
    print("=== MCPForge Local Setup Wizard ===")
    print("Credentials are saved ONLY to your local .env file and never sent to MCPForge.\\n")

    base_url = prompt_url("API Base URL", ${pyStr(config.baseUrl || 'https://api.example.com')})
    auth_options = ["none", "bearer", "api_key_header", "api_key_query", "basic", "oauth2_client_credentials"]
    default_auth = ${pyStr(config.auth.type)}
    auth_type = input(f"Auth type ({'/'.join(auth_options)}) [{default_auth}]: ").strip().lower() or default_auth
    if auth_type not in auth_options:
        raise SystemExit(f"Unsupported auth type: {auth_type}")

    env_lines = [
        f"API_BASE_URL={base_url}",
        f"API_AUTH_TYPE={auth_type}",
        "API_TIMEOUT=${config.timeoutSeconds || 30}",
    ]

    if auth_type == "bearer":
        token = getpass.getpass("Bearer Token / JWT: ").strip()
        env_lines.append(f"API_TOKEN={token}")
    elif auth_type == "api_key_header":
        header = input("API Key Header Name [${config.auth.headerName || 'X-API-Key'}]: ").strip() or ${pyStr(config.auth.headerName || 'X-API-Key')}
        key = getpass.getpass("API Key: ").strip()
        env_lines.append(f"API_KEY_HEADER_NAME={header}")
        env_lines.append(f"API_KEY={key}")
    elif auth_type == "api_key_query":
        param = input("API Key Query Param [${config.auth.queryParamName || 'api_key'}]: ").strip() or ${pyStr(config.auth.queryParamName || 'api_key')}
        key = getpass.getpass("API Key: ").strip()
        env_lines.append(f"API_KEY_QUERY_NAME={param}")
        env_lines.append(f"API_KEY={key}")
    elif auth_type == "basic":
        username = input("API Username: ").strip()
        password = getpass.getpass("API Password: ").strip()
        env_lines.append(f"API_USERNAME={username}")
        env_lines.append(f"API_PASSWORD={password}")
    elif auth_type == "oauth2_client_credentials":
        token_url = prompt_url("OAuth2 Token URL", ${pyStr(config.auth.oauthTokenUrl || 'https://auth.example.com/oauth/token')})
        client_id = input("OAuth2 Client ID: ").strip()
        client_secret = getpass.getpass("OAuth2 Client Secret: ").strip()
        scopes = input("OAuth2 Scopes (optional): ").strip()
        env_lines.append(f"OAUTH_TOKEN_URL={token_url}")
        env_lines.append(f"OAUTH_CLIENT_ID={client_id}")
        env_lines.append(f"OAUTH_CLIENT_SECRET={client_secret}")
        if scopes:
            env_lines.append(f"OAUTH_SCOPES={scopes}")

    env_path = Path(".env")
    env_path.write_text("\\n".join(env_lines) + "\\n", encoding="utf-8")
    try:
        os.chmod(env_path, stat.S_IRUSR | stat.S_IWUSR)
    except OSError:
        pass

    print(f"\\nSaved configuration to {env_path.resolve()} (mode 0600 where supported).")


if __name__ == "__main__":
    main()
`;
}

function renderSmokeTestPy(pkg: string): string {
  return `#!/usr/bin/env python3
"""Safe read-only smoke test helper for verifying local configuration."""

from __future__ import annotations

from ${pkg}.config import Settings
from ${pkg}.generated_tools import TOOL_REGISTRY


def main() -> None:
    settings = Settings()
    print("MCPForge Server Configuration Check")
    print(f"  Server Name : {settings.server_name}")
    print(f"  Base URL    : {settings.api_base_url or '(missing)'}")
    print(f"  Auth Type   : {settings.api_auth_type}")
    print(f"  Transport   : {settings.transport}")
    print(f"  Tools Count : {len(TOOL_REGISTRY)}")
    print("  Registered  :")
    for tool in TOOL_REGISTRY:
        print(f"    - {tool['name']} [{tool['method']} {tool['path']}] ({tool['risk_category']})")
    print("\\nNo destructive or live write operations were executed.")


if __name__ == "__main__":
    main()
`;
}

function renderTests(pkg: string, tools: ToolDefinition[]): string[] {
  const firstTool = tools[0];
  const sampleTestTool = firstTool
    ? `    def test_first_tool_registered(self) -> None:
        names = [t["name"] for t in TOOL_REGISTRY]
        self.assertIn(${pyStr(firstTool.name)}, names)
`
    : `    def test_registry_is_list(self) -> None:
        self.assertIsInstance(TOOL_REGISTRY, list)
`;

  const testTools = `"""Unit tests for generated MCP tool registry."""

from __future__ import annotations

import unittest

from ${pkg}.generated_tools import TOOL_REGISTRY


class TestGeneratedTools(unittest.TestCase):
    def test_tool_names_unique(self) -> None:
        names = [t["name"] for t in TOOL_REGISTRY]
        self.assertEqual(len(names), len(set(names)))

    def test_all_tools_have_traceable_mapping(self) -> None:
        for tool in TOOL_REGISTRY:
            self.assertTrue(tool["method"])
            self.assertTrue(tool["path"].startswith("/"))
            self.assertIn(tool["risk_category"], {"read_only", "write", "destructive", "requires_review"})

${sampleTestTool}

if __name__ == "__main__":
    unittest.main()
`;

  const testAuth = `"""Unit tests for authentication adapters."""

from __future__ import annotations

import unittest

from ${pkg}.authentication import AuthAdapter
from ${pkg}.config import Settings
from ${pkg}.errors import AuthenticationError


class TestAuthentication(unittest.TestCase):
    def test_none_auth(self) -> None:
        adapter = AuthAdapter(Settings(api_auth_type="none"))
        headers, params = adapter.apply({}, {})
        self.assertNotIn("Authorization", headers)
        self.assertEqual(params, {})

    def test_bearer_auth(self) -> None:
        adapter = AuthAdapter(Settings(api_auth_type="bearer", api_token="test-token-value"))
        headers, _ = adapter.apply({}, {})
        self.assertEqual(headers["Authorization"], "Bearer test-token-value")

    def test_bearer_missing_token_raises(self) -> None:
        adapter = AuthAdapter(Settings(api_auth_type="bearer", api_token=""))
        with self.assertRaises(AuthenticationError):
            adapter.apply({}, {})

    def test_api_key_header_auth(self) -> None:
        adapter = AuthAdapter(
            Settings(
                api_auth_type="api_key_header",
                api_key="key-123",
                api_key_header_name="X-Custom-Key",
            )
        )
        headers, _ = adapter.apply({}, {})
        self.assertEqual(headers["X-Custom-Key"], "key-123")

    def test_api_key_query_auth(self) -> None:
        adapter = AuthAdapter(
            Settings(
                api_auth_type="api_key_query",
                api_key="query-123",
                api_key_query_name="api_key",
            )
        )
        _, params = adapter.apply({}, {})
        self.assertEqual(params["api_key"], "query-123")


if __name__ == "__main__":
    unittest.main()
`;

  const testClient = `"""Unit tests for constrained REST API client using mocked httpx transport."""

from __future__ import annotations

import unittest

import httpx

from ${pkg}.api_client import RestApiClient
from ${pkg}.config import Settings
from ${pkg}.errors import DestinationNotAllowedError, MCPServerError


class TestApiClient(unittest.TestCase):
    def test_mocked_get_request(self) -> None:
        def handler(request: httpx.Request) -> httpx.Response:
            self.assertEqual(request.method, "GET")
            self.assertEqual(request.url.host, "api.example.com")
            return httpx.Response(200, json={"ok": True, "items": [1, 2, 3]})

        settings = Settings(api_base_url="https://api.example.com", api_auth_type="none")
        client = RestApiClient(settings, transport=httpx.MockTransport(handler))
        result = client.request("GET", "/items")
        self.assertTrue(result["ok"])
        self.assertEqual(result["data"]["items"], [1, 2, 3])

    def test_blocks_arbitrary_absolute_url(self) -> None:
        settings = Settings(api_base_url="https://api.example.com", api_auth_type="none")
        client = RestApiClient(settings)
        with self.assertRaises(DestinationNotAllowedError):
            client.request("GET", "https://evil.example.net/steal")

    def test_handles_api_error_cleanly(self) -> None:
        def handler(_request: httpx.Request) -> httpx.Response:
            return httpx.Response(404, json={"message": "Record not found"})

        settings = Settings(api_base_url="https://api.example.com", api_auth_type="none")
        client = RestApiClient(settings, transport=httpx.MockTransport(handler))
        with self.assertRaises(MCPServerError) as ctx:
            client.request("GET", "/missing")
        self.assertEqual(ctx.exception.status_code, 404)


if __name__ == "__main__":
    unittest.main()
`;

  return [testTools, testAuth, testClient];
}

function renderReadme(
  config: ApiProjectConfig,
  pkg: string,
  tools: ToolDefinition[],
  allTools: ToolDefinition[]
): string {
  const clientConfigs = generateClientConfigs(config);
  const envVars = buildEnvTemplate(config);
  const disabledTools = allTools.filter((t) => !t.enabled);
  const readTools = tools.filter((t) => t.riskCategory === 'read_only');
  const writeTools = tools.filter((t) => t.riskCategory === 'write');
  const destructiveTools = tools.filter((t) => t.riskCategory === 'destructive');

  const toolsTable = tools
    .map((t) => {
      const m = t.mappings[0];
      const params = t.parameters.length
        ? t.parameters.map((p) => `\`${p.name}\`${p.required ? '*' : ''}`).join(', ')
        : '—';
      const cleanDesc = t.description.replace(/\|/g, '\\|').replace(/\n/g, ' ');
      return `| \`${t.name}\` | ${cleanDesc} | ${params} | \`${m?.method || 'GET'}\` | \`${m?.path || '/'}\` | ${t.riskCategory} | ${t.requiresAuth ? 'Yes' : 'No'} |`;
    })
    .join('\n');

  const envDocs = Object.entries(envVars)
    .map(([k, v]) => `| \`${k}\` | ${v.startsWith('<') ? 'Required secret (fill locally)' : `Default: \`${v}\``} |`)
    .join('\n');

  const clientSections = clientConfigs
    .map(
      (c) => `### ${c.label}\n\n${c.note}\n\nConfig location: \`${c.configPath}\`\n\n\`\`\`json\n${c.json}\n\`\`\``
    )
    .join('\n\n');

  return `# ${config.serverName}

Standalone Python Model Context Protocol (MCP) server generated by **MCPForge** for **${config.apiName}**.

This package runs completely independently of MCPForge on your local machine or company infrastructure.

## Project Overview

- **Generated MCP server:** \`${config.serverName}\`
- **Original API:** ${config.apiName} (${config.apiVersion || '1.0.0'})
- **Description:** ${config.apiDescription || 'REST API wrapped as typed MCP tools.'}
- **Enabled tools:** ${tools.length} (${disabledTools.length} disabled at export time)
- **Authentication method:** \`${config.auth.type}\`
- **Supported transports:** ${config.transportMode === 'both' ? 'STDIO (default), Streamable HTTP' : config.transportMode === 'streamable-http' ? 'Streamable HTTP' : 'STDIO'}
- **Requirements:** Python 3.11+ and \`uv\` (recommended)

## Installation

\`\`\`bash
uv sync
\`\`\`

To include dev/test dependencies:

\`\`\`bash
uv sync --extra dev
\`\`\`

## Configuration

Run the interactive setup wizard to generate your local \`.env\` file with restrictive permissions:

\`\`\`bash
uv run python setup_wizard.py
\`\`\`

Or copy \`.env.example\` manually:

\`\`\`bash
cp .env.example .env
\`\`\`

| Environment Variable | Description |
| --- | --- |
${envDocs}
| \`MCP_TRANSPORT\` | \`stdio\` (default) or \`streamable-http\` |
| \`MCP_LOG_LEVEL\` | \`INFO\`, \`DEBUG\`, \`WARNING\`, or \`ERROR\` |

> Credentials are never included in this exported package and are never sent to MCPForge.

## Running the Server

Start in STDIO mode (for Claude Desktop, Cursor, VS Code):

\`\`\`bash
uv run python -m ${pkg}
\`\`\`

Run a safe read-only configuration check without calling destructive endpoints:

\`\`\`bash
uv run python smoke_test.py
\`\`\`

Run the included unit tests (uses mocked HTTP responses):

\`\`\`bash
uv run python -m unittest discover -s tests
\`\`\`

## Connecting to AI Clients

Note the difference between the AI provider used in MCPForge during design time and the MCP client running this server locally: **this exported server does not require a Gemini, Groq, or OpenRouter API key.**

${clientSections}

## Generated Tools Documentation

| Tool Name | Description | Input Parameters (* required) | Method | Endpoint | Risk | Auth |
| --- | --- | --- | --- | --- | --- | --- |
${toolsTable || '| *(no enabled tools)* | — | — | — | — | — | — |'}

## Security

- **Read-only tools (${readTools.length}):** ${readTools.map((t) => `\`${t.name}\``).join(', ') || 'None'}
- **Write tools (${writeTools.length}):** ${writeTools.map((t) => `\`${t.name}\``).join(', ') || 'None'}
- **Destructive tools (${destructiveTools.length}):** ${destructiveTools.map((t) => `\`${t.name}\``).join(', ') || 'None'}
- **Host pinning:** Outbound HTTP requests are strictly pinned to \`API_BASE_URL\`. Tool arguments cannot supply arbitrary destination URLs.
- **Retry safety:** Only idempotent methods (\`GET\`, \`HEAD\`, \`OPTIONS\`) are retried automatically on transient failures.
- **Credential storage:** Store secrets only in local \`.env\` (excluded by \`.gitignore\`) or your secret manager. Rotate credentials immediately if exposed.
- **Disabling tools:** Remove or comment out the corresponding \`@mcp.tool\` function in \`src/${pkg}/generated_tools.py\`.

## Troubleshooting

- **\`API_BASE_URL is not configured\`**: Run \`uv run python setup_wizard.py\` or set \`API_BASE_URL\` in \`.env\`.
- **HTTP 401 / 403**: Verify your token/API key matches \`API_AUTH_TYPE\` and has not expired.
- **Client cannot launch \`uv\`**: Use the absolute path to \`uv\` (from \`which uv\`) and the absolute path to this folder in \`--directory\`.
- **Inspect tools interactively**: Run \`npx @modelcontextprotocol/inspector uv run python -m ${pkg}\`.
`;
}

export function generateMcpProject(
  config: ApiProjectConfig,
  allTools: ToolDefinition[]
): GeneratedFile[] {
  const pkg = toSnakeCaseIdentifier(
    config.packageName || config.serverName || 'generated_server',
    'generated_server'
  );
  const enabledTools = allTools.filter((t) => t.enabled);
  const [testTools, testAuth, testClient] = renderTests(pkg, enabledTools);

  const clientConfigBundle = {
    serverName: config.serverName,
    packageName: pkg,
    transportMode: config.transportMode,
    clients: Object.fromEntries(
      generateClientConfigs(config).map((c) => [c.id, JSON.parse(c.json)])
    ),
  };

  return [
    {
      path: 'README.md',
      content: renderReadme(config, pkg, enabledTools, allTools),
      language: 'markdown',
      description: 'Dynamic setup, client configuration, tools, and security guide.',
    },
    {
      path: 'pyproject.toml',
      content: renderPyproject(config, pkg),
      language: 'toml',
      description: 'Python >=3.11 package manifest using official mcp SDK and httpx.',
    },
    {
      path: '.env.example',
      content: renderEnvExample(config),
      language: 'env',
      description: 'Environment template containing only non-secret placeholders.',
    },
    {
      path: '.gitignore',
      content: renderGitignore(),
      language: 'text',
      description: 'Excludes .env, virtual environments, caches, and build artifacts.',
    },
    {
      path: 'Dockerfile',
      content: renderDockerfile(pkg, config),
      language: 'dockerfile',
      description: 'Containerized runtime image running as nobody.',
    },
    {
      path: 'mcp_config.json',
      content: JSON.stringify(clientConfigBundle, null, 2) + '\n',
      language: 'json',
      description: 'Portable client config snippets for Claude Desktop, Cursor, and VS Code.',
    },
    {
      path: 'setup_wizard.py',
      content: renderSetupWizardPy(config),
      language: 'python',
      description: 'Interactive local wizard to generate .env with 0600 permissions.',
    },
    {
      path: 'smoke_test.py',
      content: renderSmokeTestPy(pkg),
      language: 'python',
      description: 'Safe read-only configuration check before connecting to an AI client.',
    },
    {
      path: `src/${pkg}/__init__.py`,
      content: `"""${config.apiName} MCP server package generated by MCPForge."""\n\n__version__ = "0.1.0"\n`,
      language: 'python',
      description: 'Package initialization.',
    },
    {
      path: `src/${pkg}/__main__.py`,
      content: `"""Allow execution via: python -m ${pkg}"""\n\nfrom .server import main\n\nif __name__ == "__main__":\n    main()\n`,
      language: 'python',
      description: 'Module runner entrypoint.',
    },
    {
      path: `src/${pkg}/config.py`,
      content: renderConfigPy(config),
      language: 'python',
      description: 'Environment-driven runtime settings.',
    },
    {
      path: `src/${pkg}/errors.py`,
      content: renderErrorsPy(),
      language: 'python',
      description: 'Readable, credential-safe error definitions.',
    },
    {
      path: `src/${pkg}/authentication.py`,
      content: renderAuthenticationPy(),
      language: 'python',
      description: 'Configuration-driven authentication adapters.',
    },
    {
      path: `src/${pkg}/api_client.py`,
      content: renderApiClientPy(),
      language: 'python',
      description: 'Host-pinned HTTPX client with safe retry policy.',
    },
    {
      path: `src/${pkg}/schemas.py`,
      content: renderSchemasPy(enabledTools),
      language: 'python',
      description: 'Pydantic input models for every approved tool.',
    },
    {
      path: `src/${pkg}/generated_tools.py`,
      content: renderGeneratedToolsPy(enabledTools),
      language: 'python',
      description: 'Approved MCP tool registrations and endpoint mapping registry.',
    },
    {
      path: `src/${pkg}/server.py`,
      content: renderServerPy(),
      language: 'python',
      description: 'FastMCP server entrypoint supporting STDIO and Streamable HTTP.',
    },
    {
      path: 'tests/test_tools.py',
      content: testTools,
      language: 'python',
      description: 'Unit tests verifying unique names and endpoint traceability.',
    },
    {
      path: 'tests/test_authentication.py',
      content: testAuth,
      language: 'python',
      description: 'Unit tests verifying auth header and query adapters.',
    },
    {
      path: 'tests/test_api_client.py',
      content: testClient,
      language: 'python',
      description: 'Unit tests using mocked httpx transport.',
    },
  ];
}
