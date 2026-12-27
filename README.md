# MCPForge

**Your REST API. Now MCP-Ready.**

MCPForge converts existing REST APIs (OpenAPI 3.x, Swagger 2.0, JSON/YAML files, public URLs, or manually defined endpoints) into standalone, production-ready Python Model Context Protocol (MCP) servers using the official `mcp` SDK (`FastMCP`), `httpx`, and `pydantic`.

Exported servers run completely independently of MCPForge on your machine or company infrastructure—no MCPForge runtime dependency and no LLM provider key required at runtime.

## Features

- **API Import & Discovery:** Upload OpenAPI JSON/YAML, paste specs, import public Swagger/OpenAPI URLs (with strict SSRF protection), define endpoints manually, or start with built-in ERP/HR sample specifications.
- **Deterministic Parser:** Supports OpenAPI 3.0/3.1 and Swagger 2.0 with `$ref` cycle guards, pagination detection, security scheme extraction, risk classification, and large-spec chunking.
- **Provider-Independent AI Layer:** Server-side abstraction supporting **Google Gemini** (`@google/genai` Interactions API), **Groq**, **OpenRouter**, **Platform Automatic** (with transient-error fallback), and **Deterministic Only** mode. Supports ephemeral **BYOK** (Bring Your Own Key) held in memory only.
- **Safe-by-Default Tool Designer:** Review, rename, edit descriptions, toggle enabled state, change risk classification, inspect JSON input schemas, and revert to original endpoint tools. Write (`POST`/`PUT`/`PATCH`), destructive (`DELETE`), and side-effect `GET` operations stay disabled until explicitly approved.
- **Standalone Python Generator:** Outputs a complete `uv`-ready Python ≥ 3.11 package with `FastMCP`, host-pinned `httpx` client, configuration-driven auth adapters (`none`, `bearer`, `api_key_header`, `api_key_query`, `basic`, `oauth2_client_credentials`), Pydantic schemas, interactive `setup_wizard.py`, `smoke_test.py`, `Dockerfile`, unit tests, client configs, and a dynamic `README.md`.
- **Validation & Playground:** Checks required files, path confinement, unique Python identifiers, endpoint traceability, destructive warnings, and scans every generated file for leaked secrets before ZIP export. Includes a dry-run Tool Schema Playground.
- **Bilingual & Dual-Theme UI:** Responsive English and Arabic (RTL) interface with Light and Dark themes.

## Architecture

See [ARCHITECTURE.md](./ARCHITECTURE.md) for module layout, security boundaries, and AI provider isolation.

## Local Development

```bash
npm install
cp .env.example .env
npm run dev
```

The server listens on `http://0.0.0.0:3000`.

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start full-stack Express + Vite server on port 3000 |
| `npm run lint` | Run TypeScript type check (`tsc --noEmit`) |
| `npm test` | Run automated unit, security, generator, and Python syntax tests |
| `npm run build` | Build production frontend bundle into `dist/` |

## Environment Variables

Configure AI provider keys **server-side only** (never prefix with `VITE_` or `NEXT_PUBLIC_`). See `.env.example`:

- `GEMINI_API_KEY` / `GEMINI_MODEL` (default: `gemini-helium`)
- `GROQ_API_KEY` / `GROQ_MODEL` (default: `llama-3.3-70b-versatile`)
- `OPENROUTER_API_KEY` / `OPENROUTER_MODEL` (default: `openai/gpt-4o-mini`)
- `PLATFORM_ADMIN_PASSCODE` (optional passcode protecting shared platform keys)
- `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` (optional external rate limiter)

## Security Highlights

- AI prompts receive only sanitized OpenAPI metadata—never user API tokens, passwords, or OAuth secrets.
- Remote OpenAPI URL imports block `localhost`, private IPv4/IPv6 ranges, cloud metadata addresses, numeric/hex IP tricks, and re-validate every redirect hop.
- Generated Python MCP servers pin outbound requests strictly to `API_BASE_URL` and never retry non-idempotent write methods automatically.
- Every exported ZIP passes path-traversal checks and secret scanning before download.

## License

MIT License — see [LICENSE](./LICENSE).