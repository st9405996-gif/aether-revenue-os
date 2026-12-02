# AETHER Revenue OS — Architecture

## Deployment boundary

Revenue OS is a separate internal application. Its dashboard and API are intended to be served from a private Cloudflare application boundary protected by Cloudflare Access. The API also validates the Access JWT and an explicit email allowlist.

Existing production Workers are integration dependencies only:
- `mailflare`
- `sellbird-ai`
- `aether-trade-outreach-ai`
- `aethertrade` (production website; not an integration target)

Do not share their D1 databases with Revenue OS.

## Components

### Dashboard
- React + TypeScript + Vite
- Private navigation and internal operations views
- No API credentials in browser code
- All actions call the Revenue OS API

### API Worker
- TypeScript + Hono
- Cloudflare Access JWT validation via the Access JWKS endpoint
- Explicit email allowlist as a second access gate
- D1 binding to the dedicated Revenue OS database
- Server-only integration adapters
- Fail-closed behavior when auth configuration is missing

### D1 database
- Dedicated database, separate from Mailflare
- Migration-managed schema
- Approval records, audit events, integration state and idempotency keys
- No email bodies or attachments mirrored by default

## External integrations

Mailflare is the outbound email provider. Its source-level API contract is documented in `INTEGRATIONS.md`. The adapter must be server-side, use a dedicated scoped API key, and remain disabled until authenticated runtime verification is complete.

Sellbird and the other outreach AI Worker are candidates for reuse. Their endpoint and authentication contracts must be verified before activation. Avoid maintaining duplicate AI functionality without a clear reason.

Social integrations are deferred until platform permissions, API availability and approval requirements are confirmed.

## External action lifecycle

1. AI or an operator prepares a draft/action proposal.
2. The API stores a pending approval record.
3. An authorized reviewer approves or rejects it.
4. The executor checks approval status server-side immediately before action.
5. The executor uses an idempotency key and records a sanitized result.
6. Audit log records actor, action, target and timestamps.

The foundation currently provides approval-request creation and read-only approval/activity listings. Review/execute endpoints and the external action executor are not yet implemented.

## Current limitation

The repository currently contains a dashboard shell and API foundation, not a deployable production application. Cloudflare project configuration, D1 provisioning, Access application setup, runtime tests and deployment remain pending. Do not infer successful deployment from the presence of source files.
