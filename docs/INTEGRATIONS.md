# Integration Contract — Mailflare

**Status:** Source contract verified; server-side scheduled-send adapter implemented behind an explicit disable-by-default flag. Dedicated credential configuration and test-mailbox runtime verification pending.  
**Provider:** Existing Mailflare Worker.  
**Policy:** Revenue OS integrates with Mailflare; it does not modify Mailflare.

## Base URL

Configure the actual deployed Mailflare Worker URL as a server-side setting. Do not hardcode it in frontend code. The known development URL should be confirmed against the current Worker custom domains/routes before activation.

## Authentication

Use:

```http
Authorization: Bearer <MAILFLARE_API_TOKEN>
```

The source also accepts Basic authentication, but Revenue OS should use Bearer authentication.

Mailflare API keys use the `ep_` prefix and are scope-based. The API checks:
- `send` for outbound sending
- `read` for message listing

Keys can be restricted to specific mailbox IDs. Create a dedicated key for Revenue OS with only the required mailbox and scopes. Never reuse a human's broad administrative key.

## Send endpoint

```http
POST /api/v1/send
Content-Type: application/json
Authorization: Bearer <MAILFLARE_API_TOKEN>
```

### Required JSON fields

- `from`: sender address (string)
- `to`: one or more recipient addresses (string or array)
- `subject`: non-empty string
- `mailboxId`: Mailflare mailbox ID

### Optional JSON fields

- `cc`: recipient address or array
- `bcc`: recipient address or array
- `text`: plain-text body
- `html`: HTML body
- `inReplyTo`: message identifier
- `references`: reference string or array
- `threadId`: thread identifier
- `scheduledAt`: ISO datetime
- `undoSend`: boolean
- `trackOpens`: boolean
- `followUpDays`: integer from 1 to 30
- `attachments`: array of attachment objects

Attachment object:
- `filename`: required string
- `type`: MIME type; defaults to `application/octet-stream`
- `contentBase64`: Base64-encoded content

Source-level validation limits include:
- Up to 50 recipients per address field; the send service also enforces 50 total unique recipients across To/Cc/Bcc.
- Up to 10 attachments.
- Attachment Base64 field max length: 14,680,064 characters.
- Request body limit: 40 MiB.
- Subject max length at API validation: 500 characters.
- HTML and text body max length: 2 MiB each.
- `followUpDays`: 1–30.

The configured administrator attachment-size limit and provider-specific limits may be lower. Revenue OS should apply conservative limits and surface Mailflare errors rather than retrying blindly.

### Success responses

Immediate send:
```json
{ "messageId": "..." }
```

Scheduled send:
```json
{
  "messageId": "...",
  "scheduled": true,
  "scheduledAt": "..."
}
```

The message is created in Mailflare's message store. Immediate sends are passed to the configured outbound provider; scheduled sends are queued. A returned message ID is not proof of final inbox delivery.

### Error behavior

Observed route behavior:
- 401: missing/invalid API key or missing `send` scope.
- 400: invalid request or validation/size error.
- 404: mailbox is not available within the key's mailbox scope.
- 403 may arise from sender/mailbox authorization checks in the send service.
- 500: provider or unexpected send failure.

The API route returns JSON errors. Revenue OS must record status and sanitized error details, never credentials or full sensitive payloads.

## Message listing endpoint

```http
GET /api/v1/messages?mailboxId=<id>&direction=outbound&limit=50
Authorization: Bearer <MAILFLARE_API_TOKEN>
```

Supported query parameters:
- `mailboxId`: optional mailbox filter
- `direction`: `inbound` or `outbound`
- `q`: optional search query
- `limit`: default 50, maximum 100

Success response:
```json
{ "messages": [ ... ] }
```

The source selects message records from Mailflare's database. Revenue OS should store only the fields needed for CRM activity and status tracking. Do not mirror complete message bodies or attachments unless a separately approved requirement justifies it.

## Revenue OS adapter requirements

Create a server-only Mailflare adapter with:
- Configurable base URL
- Secret token binding
- Request timeout
- Strict input validation
- Explicit mailbox allowlist
- Idempotency strategy controlled by Revenue OS
- Sanitized error mapping
- Audit logging
- Delivery-status distinction (accepted/sent vs delivered)
- No automatic retry of ambiguous send outcomes without reconciliation

## Safe activation sequence

1. Build the adapter with mocked tests first.
2. Configure a dedicated Mailflare API key through the Mailflare dashboard.
3. Store the key as an encrypted secret on the new Revenue OS Worker.
4. Verify a read-only `GET /api/v1/messages` request.
5. Verify send behavior only in an approved test mailbox with a test recipient.
6. Keep production sending disabled until the account owner explicitly enables it.

No API key or credential value belongs in this repository.


## Multi-country sender mailbox routing
- Configure each approved sender in `MAILFLARE_MAILBOXES_JSON` with `id`, `label`, `from`, and an optional ISO-3166-1 alpha-2 `country_code` (for example `AE`, `GB`, `US`).
- Email Studio maps the market/country to the matching configured mailbox and sets the draft sender address. Operators can manually choose another configured mailbox when appropriate.
- Scheduling resolves the provider mailbox from the draft's exact sender address when no mailbox ID is supplied, and rejects any mailbox whose sender address differs from the saved draft sender.
- Adding a country requires creating its Mailflare mailbox, granting the dedicated API key access to that mailbox, and adding one configuration entry with its country code. No code change is required for additional countries.
- Country matching is a convenience, not a compliance or deliverability check. No automatic sender rotation is performed.
- Keep `MAILFLARE_SENDING_ENABLED=false` until the owner has completed adult/legal review and a separately authorized test workflow. The dashboard feature only selects a sender for drafts; it does not enable sending.


Example configuration shape (IDs and addresses below are illustrative; use the actual mailbox records provisioned in Mailflare):

```json
[
  { "id": "mailbox-id-ae", "label": "UAE Sales", "from": "uae-sales@example.com", "country_code": "AE" },
  { "id": "mailbox-id-gb", "label": "UK Sales", "from": "uk-sales@example.com", "country_code": "GB" },
  { "id": "mailbox-id-us", "label": "USA Sales", "from": "usa-sales@example.com", "country_code": "US" }
]
```
