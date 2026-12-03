# Research UI, Mailflare inbound replies and release checks

## Dashboard
- Company Discovery now exposes multi-page research (up to six same-origin HTTPS pages) and evidence-backed decision-maker results.
- Email Studio exposes follow-up sequence creation from individually approved drafts for the same recipient, plus pause and mark-reply controls.
- Mailflare mailbox IDs, labels and sender addresses are read from the server-side allowlist; the API token is never returned to the browser.
- When a mailbox has a configured `from` address, scheduling rejects a draft whose sender does not match it.

## Mailflare inbound reply sync

AETHER uses Mailflare's existing read API; no custom Mailflare webhook or Mailflare production Worker change is required.

Configure the same Mailflare API key with both:
- \`send\` scope for approved outbound sends/scheduling.
- \`read\` scope for inbound message retrieval.

The key must be authorized for every mailbox in \`MAILFLARE_MAILBOXES_JSON\` (or the legacy single \`MAILFLARE_MAILBOX_ID\`). Mailflare's official endpoint is:

\`GET /api/v1/messages?mailboxId=<id>&direction=inbound&limit=100\`

AETHER polls inbound messages every five minutes using a Cloudflare Cron Trigger. Email Studio also has a **Sync Mailflare now** control that runs the same sync immediately. The dashboard lists received messages and indicates whether each was matched to an outbound draft.

Matching is evidence-based: AETHER fetches the latest outbound Mailflare messages for each configured mailbox, maps Mailflare's internal message ID to its provider Message-ID, and compares the inbound \`inReplyTo\` header against that exact provider Message-ID. It does not guess based on sender or subject. Inbound messages are deduplicated by Mailflare's internal message ID. A matched reply is saved to \`inbound_messages\` and \`email_events\`; an active local follow-up sequence is marked replied and its not-yet-submitted steps are cancelled.

**API limits:** Mailflare's current messages API returns at most 100 messages per direction per mailbox. The five-minute poll and idempotent storage suit normal early-stage volumes, but a mailbox receiving more than 100 inbound messages between successful syncs needs a pagination/cursor enhancement before relying on it for complete high-volume reply capture. The API key must have the \`read\` scope; a send-only key will not work for inbound sync.

A local database cancellation cannot revoke a message already accepted and scheduled by Mailflare. The follow-up sequence UI does not automatically submit its steps to Mailflare; each message remains a separate owner-approved scheduling action.


## Database
Migration `0008_mailflare_inbound_messages.sql` adds an idempotent inbound-message store. It is additive and does not alter existing tables. It must be applied to the `aether-revenue-os` D1 database before deploying the webhook-enabled Worker.

Migrations 0001–0007 were applied directly through the D1 query API. The production database currently has no `d1_migrations` ledger table. Do **not** run `wrangler d1 migrations apply` against production: it would attempt to replay earlier migrations, including the non-idempotent 0006 `ALTER TABLE` statements. Apply 0008 once through the Cloudflare D1 query API after review, then continue using the same controlled manual migration process unless a migration-ledger baseline is safely established.

## Safety and test policy
- Email sending remains disabled unless explicitly enabled in Worker configuration.
- Every message still requires individual draft approval and owner/admin scheduling.
- No bulk auto-send, sender rotation, guessed contact details, or unapproved external actions.
- Test inbound webhook authentication, duplicate-event idempotency, unmatched messages, exact `in_reply_to` matching, sequence cancellation, suppression handling, and mailbox sender mismatch before enabling production sending.
