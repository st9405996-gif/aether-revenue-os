# Multi-market targeting

## Included in this phase

- Expandable country registry using ISO alpha-2 country codes (no hard-coded country list).
- Two quota modes: one combined daily target across enabled countries, or independent daily targets per country.
- Per-country minimum and maximum allocation guardrails (zero maximum means uncapped).
- Per-country location mode: all locations or selected locations.
- Location lists for states/provinces/regions, cities, and explicit exclusions.
- Owner/admin-only write access; all writes create audit events.
- Settings persist in the dedicated Revenue OS D1 database.
- The manual deployment workflow applies D1 migrations before deploying the Worker and dashboard.

## Important implementation boundary

This phase provides persistent market configuration and dashboard controls. It does **not** yet discover leads, search external sources, call an AI model, schedule daily jobs, calculate quota allocations, or send email. Those require separately implemented and verified discovery providers, AI provider configuration, a scheduler/queue worker, deduplication, and approval-gated execution. The UI must not imply that configured quotas are already being fulfilled.

## Quota semantics

- `combined`: combined_daily_target is the total desired daily volume across enabled markets. Per-country min/max are allocation guardrails for a future allocator.
- `per_country`: each enabled market's daily_target is an independent target.
- No automatic allocator is active in this phase.

## Location semantics

- `all`: all locations in the selected country, except configured exclusions.
- `selected`: restrict future discovery to the listed regions and/or cities, then apply exclusions.
- Region and city values are user-configured text. A future discovery provider must normalize them and validate that they belong to the selected country.

## Security

- Market configuration endpoints require a valid Cloudflare Access JWT and the existing allowlist.
- Only owner/admin roles can change market settings.
- No external outreach or social publishing is triggered by changing these settings.
