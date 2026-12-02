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
- Email scheduling currently stores an approved schedule record only. It does not execute a send. The Mailflare adapter, dedicated server-side credential, scheduled Worker trigger, idempotent send executor and runtime verification are still required. The UI/API explicitly report that sending is disabled.
- No bulk auto-send, sender rotation, guessed recipient addresses, or social publishing is enabled.

## Operator flow
1. Open the private Revenue OS dashboard and select **Company Discovery**.
2. Enter one city, country and focused industry phrase (e.g. Dubai / United Arab Emirates / freight forwarding).
3. Select **Discover companies**. Review each company name, website and OpenStreetMap source.
4. Select **Research website** for a company. Review the AI summary and evidence; unknowns should remain unknown.
5. Select **Import to CRM** only after checking the company. Duplicate domains are blocked.
6. Create or edit an email draft in Email Studio. Use only a published/verified recipient address and accurate evidence.
7. Request approval. An owner/admin must review the exact recipient, subject and body.
8. An approved draft can be given a future schedule time. It remains queued; it will not send until the Mailflare scheduled-send adapter is implemented and explicitly enabled.

## Next engineering gates
- Expand discovery coverage with a permitted search provider (TinyFish or a verified search API) after provider contract, fair-use and cost are confirmed.
- Add safe multi-page crawling for About/Team/Services/Careers with redirect and DNS/IP protections.
- Add explicit company research UI with saved report rendering and buyer/contact verification.
- Implement Mailflare adapter using a dedicated scoped token stored only as a Worker secret, never in D1 or browser code.
- Add Cron Trigger and idempotent scheduled executor; retain per-message approval and suppression checks immediately before send.
- Add unit/integration tests for provider parsing, SSRF boundaries, deduplication, approval enforcement, schedule timezones, retries and idempotency.
