# Revenue OS staging

This config deploys the same Worker source and dashboard assets to an isolated staging Worker and the dedicated staging D1 database.

## Safety properties

- Worker name: `aether-revenue-os-staging`
- D1: `aether-revenue-os-staging` (never production D1)
- `MAILFLARE_SENDING_ENABLED=false`
- No Mailflare API token, owner allowlist, or Cloudflare Access audience is stored in this file.
- API routes fail closed until a staging-specific Cloudflare Access application and secrets are configured.
- Do not bind production secrets or production D1 to staging.

## Deploy (after staging Access is configured)

From the repository root:

```sh
npm install
npm run build
npx wrangler@4 d1 migrations apply aether-revenue-os-staging --remote --config workers/api/wrangler.staging.jsonc
npx wrangler@4 deploy --config workers/api/wrangler.staging.jsonc
```

Configure staging-only secrets with Wrangler secrets after creating a dedicated Cloudflare Access application for the staging hostname:

- `CF_ACCESS_TEAM_DOMAIN`
- `CF_ACCESS_AUD`
- `ALLOWED_EMAILS`
- `OWNER_EMAIL`

Do not configure `MAILFLARE_API_TOKEN` for staging unless using a dedicated test mailbox and a test-only Mailflare tenant. Outbound sending must remain disabled.

## Smoke test

```sh
curl -fsS https://aether-revenue-os-staging.<account-subdomain>.workers.dev/health
```

Expected response includes `"status":"ok"`. Authenticated API checks require the staging-only Access app and secrets.
