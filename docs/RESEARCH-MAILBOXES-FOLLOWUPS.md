# Multi-page Research, Mailboxes and Follow-ups

This feature set is implemented on branch `feat/research-contacts-mailboxes-followups` (PR #15). It is not live until PR merge, D1 migration 0007 and deployment are complete.

## Multi-page company research

- `POST /api/prospecting/:id/research-pages`
- Owner/operator write roles only.
- Starts from the prospect's saved HTTPS homepage.
- Reads at most six HTML pages, only on the same HTTPS origin.
- Redirects are not followed; non-HTML pages are skipped.
- Prioritizes About, Team, Leadership, Contact, Services and trade/logistics-related links.
- Returns page URLs and AI research. Public page content is treated as untrusted input.

## Decision-maker discovery

- Runs as part of the multi-page research endpoint.
- `GET /api/prospecting/:id/decision-makers` returns stored candidates.
- A person is stored only when the model returns a name, role, exact URL from the fetched page set and supporting evidence text.
- This is evidence extraction, not identity verification. It does not guess email addresses, phone numbers or authority.

## Multiple Mailflare mailboxes

Set a Worker secret named `MAILFLARE_MAILBOXES_JSON` to a JSON array such as:

```json
[
  {"id":"MAILBOX_ID_1","label":"Sales UAE","from":"sales-uae@example.com"},
  {"id":"MAILBOX_ID_2","label":"Sales UK","from":"sales-uk@example.com"}
]
```

Keep the existing `MAILFLARE_BASE_URL`, `MAILFLARE_API_TOKEN` and explicit `MAILFLARE_SENDING_ENABLED` controls. Each schedule request may pass `mailbox_id`; when multiple mailboxes exist, one must be selected. No automatic rotation is implemented. The configured mailbox's `from` value should match the draft sender; configure the allowlist carefully.

## Follow-up sequences

- `POST /api/followups` creates a sequence from an already approved original draft and 1-3 already approved follow-up drafts for the same recipient.
- Each step requires a delay between 2 and 30 days.
- `GET /api/followups` lists sequences.
- `POST /api/followups/:id/replied` marks a reply and cancels future local steps.
- `POST /api/followups/:id/pause` pauses a sequence and cancels future local steps.

Sequence creation does not send or schedule messages. Existing individually approved-draft scheduling remains a separate owner action. Reply marking is currently manual; no inbound Mailflare webhook or provider-side cancellation endpoint has been assumed. A provider-scheduled message cannot be guaranteed cancelled by changing local D1 state alone.

## Database and release

Apply migration `0007_research_contacts_followups.sql` to the Revenue OS D1 database before using these endpoints. Migration automation is not enabled by the current Worker-deployment credential. Mailflare sending remains disabled until the owner configures the secrets securely in Cloudflare.
