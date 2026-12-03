# Research UI, Mailflare inbound replies and release checks

## Dashboard
- Company Discovery now exposes multi-page research (up to six same-origin HTTPS pages) and evidence-backed decision-maker results.
- Email Studio exposes follow-up sequence creation from individually approved drafts for the same recipient, plus pause and mark-reply controls.
- Mailflare mailbox IDs, labels and sender addresses are read from the server-side allowlist; the API token is never returned to the browser.
- When a mailbox has a configured `from` address, scheduling rejects a draft whose sender does not match it.

## Mailflare inbound webhook

Configure a dedicated Worker secret named `MAILFLARE_WEBHOOK_SECRET`. Do not reuse the outbound API token. Configure Mailflare (or a trusted inbound relay) to POST events to:

`https://revenue.aethertrade.cloud/api/webhooks/mailflare`

The endpoint accepts a normalized JSON envelope:
```json
{
  "event_id": "provider-event-unique-id",
  "event_type": "email.received",
  "data": {
    "message_id": "inbound-message-id",
    "in_reply_to": "outbound-provider-message-id",
    "from": "prospect@example.com",
    "to": "sales@aethertrade.cloud",
    "subject": "Re: shipment follow-up",
    "text": "Please send more information.",
    "received_at": "2026-12-03T14:00:00.000Z"
  }
}
```

Send `Authorization: Bearer <MAILFLARE_WEBHOOK_SECRET>` over HTTPS. Event IDs are idempotent. A reply is associated only when `in_reply_to` exactly matches a stored outbound Mailflare message ID; the system never guesses a thread from sender or subject. Unmatched inbound messages are retained for review. Matched replies are stored in `inbound_messages` and `email_events`; any active local follow-up sequence is marked replied and its not-yet-submitted steps are cancelled.

**Provider limitation:** local cancellation cannot revoke a message already accepted and scheduled by Mailflare. A provider-side cancel endpoint is not implemented or assumed. Before enabling inbound automation, verify that Mailflare can emit inbound events and map its actual payload into the normalized contract above. If Mailflare does not support inbound webhooks, a trusted relay/poller must do that mapping.

## Database
Migration `0008_mailflare_inbound_messages.sql` adds an idempotent inbound-message store. It is additive and does not alter existing tables. It must be applied to the `aether-revenue-os` D1 database before deploying the webhook-enabled Worker.

Migrations 0001–0007 were applied directly through the D1 query API. The production database currently has no `d1_migrations` ledger table. Do **not** run `wrangler d1 migrations apply` against production: it would attempt to replay earlier migrations, including the non-idempotent 0006 `ALTER TABLE` statements. Apply 0008 once through the Cloudflare D1 query API after review, then continue using the same controlled manual migration process unless a migration-ledger baseline is safely established.

## Safety and test policy
- Email sending remains disabled unless explicitly enabled in Worker configuration.
- Every message still requires individual draft approval and owner/admin scheduling.
- No bulk auto-send, sender rotation, guessed contact details, or unapproved external actions.
- Test inbound webhook authentication, duplicate-event idempotency, unmatched messages, exact `in_reply_to` matching, sequence cancellation, suppression handling, and mailbox sender mismatch before enabling production sending.
