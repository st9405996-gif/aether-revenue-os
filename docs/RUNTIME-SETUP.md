# Revenue OS Runtime Setup

## Provisioned resources

- Dedicated D1 database: `aether-revenue-os`
- Migrations `0001_foundation.sql` and `0002_crm.sql` are applied and verified.
- Cloudflare Access organization is enabled.
- Access application: `AETHER Revenue OS`
- Protected hostname: `revenue.aethertrade.cloud`
- Access policy: allow the verified account-owner email only.
- Worker: `aether-revenue-os`
- The custom domain is attached to this Worker; preview URLs and workers.dev are disabled.
- Access variables are configured on the Worker; owner allowlist and bootstrap owner email are stored as Worker Secrets.
- Existing website, Mailflare, Sellbird and outreach Workers are separate and untouched.

## Deploy the dashboard and API

The first secured Worker version is a temporary placeholder. Deploy the application from GitHub Actions:

1. In Cloudflare, create an API token with **Workers Editor** scoped only to the `aether-revenue-os` Worker.
2. In GitHub, open repository Settings → Secrets and variables → Actions → New repository secret.
3. Add `CLOUDFLARE_API_TOKEN` with that token. Do not paste it into chat or commit it to the repository.
4. Open Actions → **Deploy Revenue OS** → Run workflow → select `main`.

The workflow installs dependencies, builds the dashboard, type-checks both workspaces, and deploys using `workers/api/wrangler.jsonc`. It is manual-only; normal pushes and pull requests do not deploy.

The custom domain was attached separately after the Access application and policy were created. Do not add a broad zone route or enable workers.dev/preview URLs.

## Security

- Cloudflare Access protects the entire hostname and permits only the exact account-owner identity.
- The API independently validates the Access JWT signature, issuer and audience, then checks the exact email allowlist.
- `ALLOWED_EMAILS` and `OWNER_EMAIL` are encrypted Worker Secrets, not repository variables.
- The dashboard has no public preview URL.
- No email sending, social publishing, Mailflare integration, Sellbird integration, or production website changes are part of this deployment.
