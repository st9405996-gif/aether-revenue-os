# CRM Data Model

**Status:** Schema proposal implemented as migration; API routes and runtime database deployment are separate follow-up work.

## Entities

- **Companies:** prospect/customer accounts, domain, geography, market, industry, employee range, owner and notes.
- **Contacts:** people associated with a company, with role and business contact fields.
- **Leads:** qualification records linked to a company/contact, status, source, market, fit score and next step.
- **Deals:** commercial opportunities linked to a company/contact/lead, pipeline stage, value, currency and expected close date.
- **Activities:** timestamped notes, calls, meetings, emails and status changes attached to a CRM entity.
- **Tasks:** follow-up work with assignee, priority, due date and completion status.

## Data rules

- All IDs are application-generated opaque text IDs.
- Monetary values use integer minor units (for example, cents), never floating-point amounts.
- Currency is a three-character code; API validation must normalize it to uppercase.
- Fit score and probability are bounded from 0 to 100.
- Company/contact deletion uses SET NULL for linked records; the CRM should normally archive records rather than hard-delete them.
- Activity entity references are polymorphic; the API must validate that the referenced entity exists before creating an activity.
- created_by is assigned from the verified server-side identity, never accepted from the client.
- User-provided notes and descriptions are untrusted input and must be rendered as text, not HTML.
- No outbound email, social publishing, lead enrichment, or external API calls are triggered by these tables.

## Not yet implemented

- CRM API routes and dashboard screens.
- Role-based read/write authorization for CRM operations.
- D1 database provisioning and migration execution.
- Runtime and integration tests.
