# MCPForge Architecture

## High-Level Separation

MCPForge strictly separates **deterministic engineering** from **AI reasoning**:

1. **Deterministic Layer (`src/lib/`):**
   - `src/lib/openapi/parser.ts`: Parses OpenAPI 3.x and Swagger 2.0 (JSON & YAML with safe `JSON_SCHEMA`), resolves `$ref` pointers with circular-ref guards, extracts parameters/request bodies/responses/security schemes/pagination, classifies risks conservatively, and chunks large specs.
   - `src/lib/generator/deterministic-tools.ts`: Builds unique snake_case MCP tool definitions and strict JSON input schemas. Guarantees write/destructive operations stay disabled by default.
   - `src/lib/generator/mcp-generator.ts`: Renders a complete standalone Python ≥ 3.11 FastMCP project (`server.py`, `api_client.py`, `authentication.py`, `config.py`, `errors.py`, `schemas.py`, `generated_tools.py`, `setup_wizard.py`, `smoke_test.py`, `tests/*`, `Dockerfile`, `pyproject.toml`, `mcp_config.json`, `.env.example`, `.gitignore`, and dynamic `README.md`).
   - `src/lib/generator/validator.ts`: Validates package completeness, identifier uniqueness, endpoint traceability, archive path safety, and secret hygiene.
   - `src/lib/generator/client-configs.ts`: Generates exact JSON config snippets for Claude Desktop (`mcpServers`), Cursor (`mcpServers`), VS Code (`servers`), Generic STDIO, and Streamable HTTP.

2. **Server-Only AI & Security Layer (`src/server/`):**
   - `src/server/ai/providers/`: Isolated adapters implementing `AIProvider` (`base-provider.ts`, `gemini-provider.ts`, `groq-provider.ts`, `openrouter-provider.ts`).
   - `src/server/ai/provider-factory.ts`: Reports non-secret provider availability booleans and constructs providers using platform env vars or ephemeral BYOK keys.
   - `src/server/ai/provider-router.ts`: Executes bounded retries, transient-only fallback across configured platform providers, invalid-JSON correction retries, and deterministic fallback. Never falls back silently on invalid credentials or security violations.
   - `src/server/ai/prompts/`: Wraps sanitized API metadata inside explicit `<untrusted_api_spec>` / `<untrusted_api_endpoints>` fences to mitigate prompt injection.
   - `src/server/ssrf.ts`: Blocks private, loopback, link-local, metadata, multicast, and alternate-notation IPs; verifies DNS resolution and every redirect hop with strict timeouts and a 5 MB cap.
   - `src/server/zip.ts`: Streams DEFLATE-compressed archives using `jszip` after rejecting unsafe paths and scanning every file for credentials.
   - `src/server/rate-limit.ts`: Per-IP limiter that reports its backing store (`memory` or `external`) transparently via response headers.
   - `src/server/logger.ts`: Structured JSON logger with automatic redaction of sensitive keys and credential patterns.

3. **Express Server (`server.ts`):**
   - Serves API routes (`/api/health`, `/api/providers/status`, `/api/spec/parse`, `/api/spec/import-url`, `/api/spec/manual`, `/api/ai/analyze`, `/api/mcp/generate`, `/api/mcp/export`).
   - Mounts Vite middleware in development and serves `dist/` in production.

4. **Frontend SPA (`src/components/`):**
   - `LandingPage.tsx`: Product proposition, workflow overview, capabilities, security summary, client matrix.
   - `DashboardView.tsx`: Local non-sensitive project table, metrics, provider readiness status.
   - `WizardView.tsx` + `src/components/wizard/`: 9-step guided flow with dry-run Tool Schema Playground and ZIP download.
   - `DocsView.tsx`: Technical reference for local deployment and AI client setup.
