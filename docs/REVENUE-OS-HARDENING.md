# Revenue OS automation and safety controls

This document describes the Phase A-D hardening branch. It is not a production deployment statement.

## Phase A — scheduled discovery and research

- The existing five-minute Revenue OS Cron now invokes the scheduled pipeline and continues to run the existing Mailflare inbound-message sync.
- Discovery is bounded by per-tick settings and the configured market daily targets. In combined quota mode, the global combined daily target is also respected.
- Discovery uses only cities explicitly listed in an enabled market target. A market with no configured city list is skipped; the pipeline does not guess cities or silently run a country-wide scan.
- The existing OpenStreetMap Nominatim/Overpass sources are reused. Coverage remains incomplete and depends on public map data.
- Website research reads the prospect homepage only. It uses HTTPS, rejects IP-literal/private-looking and local hostnames, checks A/AAAA DNS answers for public addresses, and does not follow redirects. DNS checks reduce SSRF risk but cannot fully eliminate DNS rebinding between verification and the subsequent fetch.
- Research and drafting are opt-in and default OFF until an owner enables them in the dashboard. A five-minute run key and an expiring database lock prevent duplicate and overlapping Cron runs.
- Failed/insufficient research gets a one-hour retry delay and stops after three attempts; missed review deadlines are marked terminal so the same prospect is not retried every five minutes.

## Phase B — draft preparation and human review

- The pipeline uses Workers AI to prepare a draft from public website evidence and saves it in the existing `email_drafts` table.
- Drafts have no recipient email address. The system does not infer or guess a person's email.
- Drafts are stored in `draft` status with `draft_ready_at` and `review_deadline_at`; the authenticated Review Queue API and dashboard section display them, with an in-app alert while drafts await review.
- If the prospect's review deadline is already inside the 30-minute readiness buffer, the pipeline marks the run metric as missed and does not create a late draft.
- The AI is constrained to the two limited-preview products and may return insufficient evidence. Generated copy must not claim live inbox, ERP/TMS, customs or government integrations.
- A human must verify the contact address, sender, evidence, subject and body before the existing approval workflow can be used.

## Phase C — suppression and audit hardening

- Email and domain suppressions are supported. Domain suppression covers the domain and its subdomains.
- Inbound replies containing unsubscribe / stop-contact language are added to the email suppression list and active local follow-up sequences are cancelled.
- Audit log UPDATE and DELETE operations are blocked by database triggers.
- Mailflare webhook events can be accepted only with a configured `MAILFLARE_WEBHOOK_SECRET` and valid HMAC signature. Delivery IDs are idempotent. The receiver stores the supported Mailflare event types for traceability.
- **Provider limitation:** the current Mailflare webhook contract exposes `message.inbound`, `message.outbound`, and `message.failed`; it does not expose distinct bounce or complaint events. A failed send is not automatically treated as a bounce or a complaint. Those signals cannot be safely automated until the provider emits a documented event/payload or another verified event source is connected.
- Signed `message.outbound` and `message.failed` events update matching Revenue OS schedule/draft status; duplicate deliveries are safe to retry. The webhook receiver is inactive until the owner configures the matching secret in the Revenue OS Worker and creates the webhook in Mailflare. No Mailflare Worker code or configuration is changed by this branch.

## Phase D — controls and diagnostics

- A database-level global sending pause defaults to ON.
- Per-mailbox policies default to disabled with a daily cap of zero. A policy must be explicitly configured before the scheduling adapter will accept a send request.
- The environment-level `MAILFLARE_SENDING_ENABLED=false` remains an independent hard gate. Removing the database pause or enabling a mailbox policy cannot override it.
- Mailbox schedule limits are counted by UTC creation day. A mailbox's IANA timezone is validated and stored for schedule metadata; per-prospect local-day send windows are not implemented because outbound sending remains disabled.
- A read-only DNS inspector checks SPF and DMARC TXT record presence and optionally a DKIM selector. It does not prove alignment, provider-side signing, reputation or inbox placement.
- Company deduplication now keys on normalized domain + country code + office location, allowing the same corporate domain to exist in different country/city offices while blocking duplicate office records.

## Safety invariants

- `MAILFLARE_SENDING_ENABLED` remains false.
- No prospect email is sent or scheduled by the automated pipeline.
- Mailflare production Worker, its secrets, DNS and production bindings are not modified.
- No production D1 migration is applied by this PR.
- No domain purchase or redirect is part of this implementation.

## Validation required before merge/deploy

1. CI must pass the dashboard build, both workspace type-checks and the complete migration/test script.
2. Apply migration 0009 to a fresh local D1 and verify the full migration chain.
3. Run API-level tests for authorization, HMAC rejection/acceptance, duplicate webhook delivery, domain suppression, office deduplication, timezone validation and global pause.
4. Verify the dashboard's Automation & Safety section against a local/staging Worker and D1.
5. Only after review, plan a controlled staging deployment. Do not turn on outbound sending.
