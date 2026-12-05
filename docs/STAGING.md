# Revenue OS staging

This config deploys the same Worker source and dashboard assets to an isolated staging Worker and the dedicated staging D1 database.

## Safety properties

- Worker name: `aether-revenue-os-staging`
- D1: `aether-revenue-os-staging` (never production D1)
- `workers_dev=false` and `preview_urls=false`: no public workers.dev or preview hostname
- `MAILFLARE_SENDING_ENABLED=false`
- No Mailflare API token, owner allowlist, or Cloudflare Access audience is stored in this file.
- API routes fail closed until a staging-specific Cloudflare Access application and secrets are configured.
- Do not bind production secrets or production D1 to staging.

## Deploy prerequisites

Before deploying, create a dedicated staging hostname and a separate Cloudflare Access self-hosted application that allows only the owner. Attach the staging Worker to that protected hostname using a Worker route/custom domain. Do not use a workers.dev URL for staging.

The current account has an Access application for `revenue.aethertrade.cloud`; do not reuse its audience or policy for staging. Staging needs its own application, audience, and owner-only policy.

## Deploy (after staging Access is configured)

From the repository root:

```sh
npm install
npm run build
npx wrangler@4 d1 migrations apply aether-revenue-os-staging --remote --config workers/api/wrangler.staging.jsonc
npx wrangler@4 deploy --config workers/api/wrangler.staging.jsonc
```

Configure staging-only secrets with Wrangler secrets after creating the dedicated Access application:

- `CF_ACCESS_TEAM_DOMAIN`
- `CF_ACCESS_AUD`
- `ALLOWED_EMAILS`
- `OWNER_EMAIL`

Do not configure `MAILFLARE_API_TOKEN` for staging unless using a dedicated test mailbox and test-only Mailflare tenant. Outbound sending must remain disabled.

## Smoke test

After the protected staging hostname is configured, request its `/health` route and verify unauthenticated `/api/me` returns 401. Then test authenticated API routes with the staging Access session. Do not test using a public workers.dev URL.
