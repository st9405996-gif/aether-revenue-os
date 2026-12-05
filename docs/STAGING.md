# Revenue OS staging

This config deploys the same Worker source and dashboard assets to an isolated staging Worker and the dedicated staging D1 database.

## Safety properties

- Worker name: `aether-revenue-os-staging`
- D1: `aether-revenue-os-staging` (never production D1)
- `workers_dev=false` and `preview_urls=false`: no public workers.dev or preview hostname
- Protected hostname: `staging.revenue.aethertrade.cloud`
- Dedicated Cloudflare Access application with an owner-only allow policy
- `MAILFLARE_SENDING_ENABLED=false`
- Staging research and drafting settings remain disabled; global sending pause remains ON.
- No Mailflare API token or webhook secret is copied from production.

## Staging D1

Migrations `0001` through `0010` have been applied and verified in the isolated staging D1 database. Do not run migrations against production from this workflow.

## Deployment permission

The existing GitHub `CLOUDFLARE_API_TOKEN` is scoped to the production Worker and cannot deploy the staging Worker. Do not broaden or reuse that token.

Create a separate Cloudflare API token for staging deployment with the minimum required `Workers Scripts Write` permission for the account. This permission is account-scoped, so keep the token dedicated to this workflow and do not use it elsewhere.

Then add it in GitHub:

1. Open repository Settings → Environments → create/select `staging`.
2. Add an environment secret named `CLOUDFLARE_STAGING_API_TOKEN`.
3. Open Actions → Deploy Revenue OS Staging → Run workflow, selecting `main`.

The workflow only builds and deploys `workers/api/wrangler.staging.jsonc`; it does not run D1 migrations or deploy production.

## Staging-only secrets

Already configured on the staging Worker:
- `CF_ACCESS_TEAM_DOMAIN`
- `OWNER_EMAIL`
- `ALLOWED_EMAILS`

The dedicated Access audience is configured as a non-secret staging Worker variable. Do not add production Mailflare tokens or webhook secrets.

## Smoke test

After deployment, verify the protected staging hostname requires Cloudflare Access, then test authenticated `/health`, `/api/me`, and synthetic-only workflows. Do not use a public workers.dev URL.
