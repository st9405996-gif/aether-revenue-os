# Phase A-D QA report

Date: 2026-12-04  
Branch: `feat/phase-a-to-d-revenue-os-hardening`  
Pull request: #22  
Scope: code, CI, local D1 migration chain and read-only production preflight. No production deployment.

## Implemented

- Phase A: opt-in scheduled prospect discovery/research, per-tick and market quotas, combined quota support, unique run keys, expiring lock, bounded retries, deadline terminal state, HTTPS-only homepage research, redirect rejection, DNS checks, IPv4/private IPv6 filtering and bounded response reads.
- Phase B: AI-generated draft-only workflow using existing tables, null recipient by default, review deadline/readiness fields, owner/admin review queue, editable draft fields, audit trail and in-app review alert.
- Phase C: email/domain suppression, inbound unsubscribe suppression and follow-up cancellation, append-only audit triggers, HMAC-SHA256 Mailflare webhook validation, body-size limit, delivery idempotency and sent/failed status updates.
- Phase D: global pause defaults ON, mailbox policies default disabled with zero daily cap, independent environment-level sending flag, IANA timezone validation/metadata, read-only SPF/DMARC/DKIM TXT inspector and country/office-aware company deduplication.

## CI and local migration validation

The CI workflow runs:
1. Dashboard production build.
2. API and dashboard TypeScript checks.
3. Node contract tests.
4. Wrangler D1 migrations against a fresh local database.

Run `47246788771` passed on commit `0cbb0cb955c0f7ed43e7b77ec23f6f5ad5e5d139`. Run `47247448606` passed on commit `f9c12223a09b54ff3b724209db6f6f9ac7aaee84`. Subsequent commits added opt-in defaults and stricter IPv6 SSRF filtering; their CI result must be checked on the current PR head before merge.

## Read-only production D1 preflight

- `companies`: 0 rows.
- `market_targets`: 0 rows.
- `prospecting_results`: 0 rows.
- No duplicate normalized domain + country groups were found in the existing `companies` table.
- Because there are no market targets, the scheduled pipeline has no locations to discover from. After deployment, an owner must configure Markets & Locations and explicitly enable research/drafting.

No production D1 migration was applied. No production Worker setting, secret, binding, DNS record or Mailflare Worker was changed.

## Security review findings / residual limitations

- Mailflare's source contract uses `X-Email-Platform-Signature`, `X-Email-Platform-Event`, and `X-Email-Platform-Delivery`; signature is lowercase hex HMAC-SHA256 of the raw JSON body. The Revenue OS receiver uses the same header and algorithm.
- Mailflare currently exposes `message.inbound`, `message.outbound`, and `message.failed`, but no separate bounce or complaint events. These are not fabricated or inferred.
- DNS pre-resolution plus no redirects and private-address filtering reduces SSRF risk. It cannot completely prevent DNS rebinding between the check and the Worker's subsequent fetch because the runtime does not pin the validated IP.
- The contract tests are not a substitute for route-level integration tests against a running Worker and D1.
- No isolated staging Worker/D1 is currently configured, so authenticated browser/API end-to-end QA is still outstanding.

## Not enabled / not performed

- No prospect email was sent or scheduled.
- `MAILFLARE_SENDING_ENABLED=false` remains the hard environment gate.
- No Mailflare webhook secret was configured and no provider webhook was created.
- No production migration or deployment was performed.
- No second domain purchase or redirect was configured.

## Release gate

Do not merge or deploy until CI is green on the latest PR head and an isolated staging Worker/D1 is available for authenticated API/UI smoke tests. Keep outbound sending disabled.
