# Security Baseline

## Isolation

- Revenue OS uses a dedicated Worker and dedicated D1 database.
- Never bind Revenue OS to Mailflare's existing D1 database.
- Do not modify the production website Worker or existing Mailflare/AI Workers as part of Revenue OS foundation work.

## Authentication

- Put the dashboard behind Cloudflare Access.
- The API validates the Access JWT signature, issuer JWKS, and configured audience.
- Enforce an explicit email allowlist in the API as a second gate.
- Missing Access configuration fails closed.
- Never trust a client-supplied email or role.

## Secrets

- No secrets in Git, dashboard bundles, local committed files, logs, or error messages.
- Use encrypted Worker secrets for API tokens.
- The example environment file contains placeholders only.
- Never reuse the exposed plain-text Mailflare Cloudflare API bindings.

## External actions

- Sending email and publishing social posts are disabled by default.
- AI may draft and recommend, but may not approve its own external action.
- Approval must be checked server-side immediately before execution.
- Use idempotency keys and reconcile ambiguous outcomes before retrying.
- Log actor, action, target, approval ID, timestamps, and sanitized outcome.
- Do not log message bodies, credentials, recipient lists, or attachments by default.

## Deployment

- No production deployment or binding changes are included in this foundation commit.
- Verify account ownership and adult/account-holder authorization before configuring external credentials or enabling real-world sends/publishing.
