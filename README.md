# AETHER Revenue OS

Private internal revenue-operations workspace for AETHER-TRADE.

## Current status

- Phase 0 infrastructure and source audit recorded in `docs/PHASE-0-AUDIT.md`.
- Mailflare API contract verified from deployed source and recorded in `docs/INTEGRATIONS.md`.
- Phase 1 foundation scaffold started on branch `phase-1/foundation`.
- Dashboard shell, API Worker source, D1 migration, security baseline and workspace manifests are present.
- No production Cloudflare resource has been created or modified.
- No email or social post has been sent or published.

## Architecture

- `apps/dashboard`: React + Vite private dashboard UI.
- `workers/api`: TypeScript API Worker using Hono.
- `migrations`: independent Revenue OS D1 schema.
- Existing Mailflare, Sellbird, outreach AI and production website Workers remain separate.

## Safety defaults

- Dashboard/API access is designed to fail closed until Cloudflare Access JWT validation and an explicit email allowlist are configured.
- Mailflare and social integrations remain disabled until dedicated credentials and safe runtime checks are completed.
- No AI-generated action can approve itself.
- Never commit real credentials. Use encrypted Worker secrets for credentials.

## Local development

Install dependencies with `npm install`. Build the dashboard with `npm run build`. Type-check the API and dashboard with `npm run typecheck`.

Cloudflare local execution/deployment configuration is intentionally not yet added. The current Cloudflare account supports a `cf`-based workflow; confirm the correct project configuration and deployment target before adding platform-specific config or creating resources.

## Documents

- `docs/PHASE-0-AUDIT.md`
- `docs/INTEGRATIONS.md`
- `docs/SECURITY.md`
