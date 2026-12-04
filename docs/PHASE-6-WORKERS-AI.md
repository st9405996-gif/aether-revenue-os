# Phase 6: Workers AI and Dashboard Serving

## What changed

- Added a Cloudflare Workers AI binding named `AI` to the dedicated Revenue OS Worker.
- Added authenticated `POST /api/ai/draft` for research summaries, lead-fit assessments, email drafts, reply classification, and social drafts.
- AI output is draft-only. This endpoint does not browse the public web, send email, publish posts, or invoke third-party actions.
- Added an AI Research & Draft Studio to the dashboard.
- Added a Worker asset fallback so non-API dashboard routes can be served by the configured static assets binding.
- AI requests are recorded in the existing audit log without storing submitted prompt content.

## Model

The current model is `@cf/google/gemma-4-26b-a4b-it`, centralized as `WORKERS_AI_MODEL` and shared by the manual draft endpoint and automated research workflows. The previous Llama 3.1 8B model was deprecated by Cloudflare and returned error `5028`. Confirm the replacement model is callable in the account after deployment; model availability and account usage limits must be confirmed in the Cloudflare account. Workers AI usage is not assumed to be unlimited or free.

## API

`POST /api/ai/draft`

Example body:

```json
{
  "task": "research_summary",
  "context": "Public company description and website text..."
}
```

Allowed task values:
- `research_summary`
- `lead_fit`
- `email_draft`
- `reply_classification`
- `social_draft`

The request requires an authenticated Cloudflare Access session and a non-viewer Revenue OS role. Context is limited to 6,000 characters.

## Deployment requirements

The existing GitHub Actions deployment workflow still requires a repository Actions secret named `CLOUDFLARE_API_TOKEN` with the required Worker and D1 permissions. Do not put the token in source code or chat.

After deployment:
1. Verify Cloudflare Access login.
2. Confirm `/api/me` returns the signed-in role.
3. Confirm `/api/markets` responds after migrations.
4. Open AI Research & Drafts and run a short test prompt.
5. Verify the AI action appears in Activity Logs.

## Not included

- Automated public-web lead discovery or a search-provider integration.
- Scheduled lead discovery or quota execution.
- Mailflare sending integration.
- Automatic email sending or social publishing.
- External CRM synchronization.
