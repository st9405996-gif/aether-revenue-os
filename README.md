# AETHER Revenue OS

Private internal revenue-operations workspace for AETHER-TRADE.

## Current status

The private Cloudflare application is deployed on the dedicated aether-revenue-os Worker and protected by Cloudflare Access plus server-side JWT/email allowlist checks. The dedicated Revenue OS D1 database is separate from Mailflare.

- CRM foundation and multi-market targeting are implemented; migrations 0001–0003 are present, and migration 0003 has been applied to the dedicated D1.
- AETHER Business Brain is merged and uses Cloudflare Workers AI for draft-only analysis.
- PR #12 added research report storage, campaign records, email/social drafts, approval review, suppression checks and D1-backed analytics. Its CI passed, it is merged, and migration 0004 has been applied and verified. The new dashboard build still needs production deployment and live runtime checks.
- Live public-source lead discovery is not connected.
- Mailflare source-level API contract is documented; authenticated runtime verification and Revenue OS adapter are pending. Email sending is disabled.
- Social publishing is disabled; platform adapters and permissions are not configured.
- Existing Mailflare, Sellbird, outreach AI and production website Workers remain unchanged.

See docs/IMPLEMENTATION-STATUS.md for the PRD-by-PRD release checklist and verified blockers.

## Architecture

- apps/dashboard: React + Vite private dashboard UI.
- workers/api: TypeScript API Worker using Hono.
- migrations: independent Revenue OS D1 schema.
- docs: architecture, security, integration contracts and implementation status.

## Safety defaults

- Dashboard/API access fails closed without valid Cloudflare Access JWT and explicit email allowlist.
- Secrets stay in encrypted Worker Secrets; never commit credentials or expose them to the dashboard.
- Email and social external actions remain disabled until their integrations are verified and separately enabled.
- AI may draft and recommend, but may not approve its own external action.
- No lead or contact facts may be fabricated; preserve source URLs for sourced records.

## Local development

Install dependencies with npm install. Build the dashboard with npm run build. Type-check the API and dashboard with npm run typecheck.

## Deployment

The production Worker uses workers/api/wrangler.jsonc and the manual GitHub Actions workflow .github/workflows/deploy-revenue-os.yml. Apply D1 migrations separately and verify the target database before deployment. Do not modify the existing production website or other Workers.

## Documentation

- docs/ARCHITECTURE.md
- docs/INTEGRATIONS.md
- docs/SECURITY.md
- docs/IMPLEMENTATION-STATUS.md
- docs/RUNTIME-SETUP.md
