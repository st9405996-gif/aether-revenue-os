# Revenue OS Runtime Setup

## Provisioned resources

- Dedicated D1 database: `aether-revenue-os`
- Database UUID: `b238ec41-3a06-47d5-85cf-0db5ec8f6f4c`
- Primary region: APAC
- Read replication: disabled
- Migrations `0001_foundation.sql` and `0002_crm.sql` have been applied and verified.
- Existing Mailflare D1 and production Workers are not used by this project.

## Worker configuration

The API Worker configuration is `workers/api/wrangler.jsonc`.

- Worker name: `aether-revenue-os`
- Static dashboard assets are built from `apps/dashboard/dist`.
- Only `/api/*` requests are sent through the Worker; other paths are served as dashboard assets.
- `workers_dev` and preview URLs are disabled to prevent accidental public exposure.
- No custom route or DNS record is configured.
- No Worker has been deployed yet.

Build the dashboard from the repository root before deployment:

```sh
npm install
npm run build
```

## Required account-holder setup before deployment

Cloudflare Access is not enabled on the connected account yet. The Access API currently returns `access.api.error.not_enabled`.

1. In Cloudflare Dashboard, open Zero Trust and enable Access for the account.
2. Create a Self-hosted Access application for the eventual Revenue OS hostname. Use a dedicated subdomain; do not reuse the production website hostname.
3. Add an Allow policy for the account holder's exact sign-in email only. Do not use broad email-domain access.
4. Copy the Access application's AUD tag.
5. Configure these Worker variables before adding a route:
   - `CF_ACCESS_TEAM_DOMAIN`: the Zero Trust team domain, without `https://`
   - `CF_ACCESS_AUD`: the Access application's AUD tag
   - `ALLOWED_EMAILS`: exact comma-separated permitted email addresses
   - `OWNER_EMAIL`: the exact account-holder email that receives bootstrap owner role
6. Confirm the dedicated hostname and Access policy are correct before adding the Worker route and deploying.

The API rejects requests when Access configuration is missing, validates the Access JWT issuer/signature/audience, checks an explicit email allowlist, and resolves the user's database role. Do not disable these checks to make the dashboard appear.

## Deployment gate

Do not deploy until all of the following are true:

- Access is enabled.
- The Access application covers the exact dedicated hostname.
- The Allow policy is restricted to the intended account holder.
- Worker variables are configured and verified.
- The Worker route points only to the dedicated Revenue OS hostname.
- The dashboard build and API type-check pass.

No email sending, social publishing, Mailflare connection, Sellbird connection, or production website changes are part of this setup.
