# Prospecting and scheduling — current implementation

## What this adds
- Company Discovery screen using OpenStreetMap's public Nominatim geocoder and Overpass API. Search is city + country + industry keywords and is limited to 35 returned business records with public website tags.
- Website research fetches a public HTTPS homepage, extracts page text and sends that evidence to Cloudflare Workers AI for an evidence-first company summary and AETHER fit assessment.
- Research result stores its website URL and source evidence in the prospecting record and research report.
- Operator can import a discovered company into the CRM. Domain duplicates are rejected.
- An email schedule can be queued only after the email draft has individually passed the existing approval workflow. Suppressed recipients and missing recipients are blocked.

## Important coverage and safety limits
- OpenStreetMap coverage is incomplete and uneven, especially for service businesses and companies without a physical mapped listing. A zero-result search does not mean there are no businesses in that market.
- This is not a Google Search / Google Maps crawler. Do not claim it has Sellbird's full provider coverage.
- Website research currently reads the homepage only. It does not yet crawl About, Team, Services or Careers pages, and it does not extract/verify decision-maker contacts or email addresses.
- The free public endpoints have fair-use limits and may be temporarily unavailable.
- Company records must be checked before outreach. Never treat AI scores as verified facts.
- Email scheduling submits an individually approved draft to Mailflare with its `scheduledAt` value when the dedicated Mailflare integration is configured and explicitly enabled. Mailflare owns timed delivery; Revenue OS does not need a laptop or its own Cron Trigger for this provider schedule. Without the base URL, mailbox ID, dedicated send-scoped token and `MAILFLARE_SENDING_ENABLED=true`, the API blocks scheduling. Runtime verification is still required.
- No bulk auto-send, sender rotation, guessed recipient addresses, or social publishing is enabled.

## Operator flow
1. Open the private Revenue OS dashboard and select **Company Discovery**.
2. Enter one city, country and focused industry phrase (e.g. Dubai / United Arab Emirates / freight forwarding).
3. Select **Discover companies**. Review each company name, website and OpenStreetMap source.
4. Select **Research website** for a company. Review the AI summary and evidence; unknowns should remain unknown.
5. Select **Import to CRM** only after checking the company. Duplicate domains are blocked.
6. Create or edit an email draft in Email Studio. Use only a published/verified recipient address and accurate evidence.
7. Request approval. An owner/admin must review the exact recipient, subject and body.
8. An approved draft can be given a future schedule time. When Mailflare is configured and enabled, Revenue OS submits it to Mailflare; Mailflare handles scheduled delivery. If the integration is not enabled, the action is blocked.

## Next engineering gates
- Expand discovery coverage with a permitted search provider (TinyFish or a verified search API) after provider contract, fair-use and cost are confirmed.
- Add safe multi-page crawling for About/Team/Services/Careers with redirect and DNS/IP protections.
- Add explicit company research UI with saved report rendering and buyer/contact verification.
- Implement Mailflare adapter using a dedicated scoped token stored only as a Worker secret, never in D1 or browser code.
- Add Cron Trigger and idempotent scheduled executor; retain per-message approval and suppression checks immediately before send.
- Add unit/integration tests for provider parsing, SSRF boundaries, deduplication, approval enforcement, schedule timezones, retries and idempotency.


## Initial two-product sales focus (December 2026)
- Initial outbound campaign scope is restricted to **Shipment Follow-Up** and **Document Intelligence**. Generic AI workflow automation, custom agents and bespoke software are not the cold-email pitch in this phase.
- Company Discovery accepts a product preference and an employee-size preference (1–50, 51–100, 101–200, 200+, or any). The size preference is not verified company data and must not be presented as a factual employee count.
- Website research currently reads the public homepage only. Workers AI recommends one of the two products from the available evidence; if evidence is weak, it must label the pain as a hypothesis or insufficient evidence.
- Email Studio now provides an AI email strategy flow: company context, optional evidence, product choice (AI recommendation or a specific product), objective and tone. It returns a draft-only strategy and editable email.
- Generated emails append the official Shipment Follow-Up and Document Intelligence demo URLs. The copy must describe these as limited interactive previews, not full product access or a free implementation. A small, scoped paid pilot may be discussed after a relevant demo; no price is invented.
- The operator must review the strategy, evidence, recipient, sender, subject and body, then save the draft and use the existing approval workflow. No email is sent by generation.
- Demo destinations: `https://aethertrade.cloud/shipment-follow-up#interactive-demo` and `https://aethertrade.cloud/document-intake`.
- This change does not add verified contact discovery, a broad web-search provider, multi-page crawling, automatic replies or automatic follow-ups. Those remain separate engineering tasks and are not implied by the homepage-only research screen.
