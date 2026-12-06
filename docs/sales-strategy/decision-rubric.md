# AETHER Sales Strategist — Decision Rubric

This rubric is the policy layer for the AETHER Sales Evaluation Strategist. It is intentionally conservative.

## Evidence strength

| Status | Meaning | May support a product recommendation? |
|---|---|---|
| Verified | Directly supported by supplied source material | Yes |
| Reported | Explicitly stated by an existing customer/inbound party or user | Yes, but keep the attribution |
| Inferred | Interpretation of verified/reported facts | Only as a hypothesis |
| Hypothesis | Testable possibility with incomplete evidence | No, not by itself |
| Unknown | Not established | No |
| Contradicted | Sources disagree | No, until reconciled |

A sector label is not proof of a workflow. "Freight forwarder" does not automatically mean shipment follow-up pain; "importer" does not automatically mean document-processing pain.

## Fit dimensions

Score each dimension 0–5 and record the evidence. Do not use a numeric score if evidence is too thin.

1. **Trade-operations relevance (20%)** — recurring cross-border trade/logistics activity is established.
2. **Workflow evidence (25%)** — a specific shipment coordination or trade-document workflow is evidenced.
3. **Problem clarity (20%)** — the current process and friction are described, not assumed.
4. **Capability match (20%)** — catalogue capability directly addresses the workflow and is not blocked by a known limitation.
5. **Implementation realism (10%)** — the requested outcome is compatible with current preview/discovery status and known dependencies.
6. **Evidence quality (5%)** — material claims have traceable supplied sources and contradictions are surfaced.

Weighted score is a prioritization aid, not proof of buying intent or a forecast.

## Decision thresholds

- **Strong product fit:** 75–100, with no critical contradiction and at least one verified/reported workflow fact.
- **Potential fit / discovery required:** 55–74, with a clear testable hypothesis and a specific evidence gap.
- **Insufficient evidence:** below 55 when the profile is incomplete, or whenever the key workflow cannot be established.
- **No fit:** use when the known business model/workflow is outside AETHER's trade-operations scope or a hard disqualifier is established.
- **Custom-solution discovery:** only when a real workflow problem is evidenced, existing catalogue products do not cover it, and a scoped discovery is the honest next step.

Never force a numeric score where the inputs do not justify one. A low score caused by missing information is not the same as a proven no-fit.

## Multi-product rule

Recommend multiple products only if:
- there are at least two distinct workflows;
- each workflow has its own evidence;
- each product maps to a different operational problem;
- the combined recommendation is not merely a way to show more demo links.

Otherwise choose the single best match or return insufficient evidence.

## Demo selection

- Shipment Follow-Up demo only for a supported shipment-status/follow-up workflow.
- Document Intelligence demo only for supported trade-document intake/review workflows.
- Multiple links only when both workflows independently qualify.
- Custom Workflow Discovery has no demo URL.
- Never append every demo link by default.

## Mandatory claim restrictions

Do not claim:
- customs clearance or official regulatory decisions;
- CBP, HMRC, Dubai Customs, or other government-system integrations;
- live customs data access;
- guaranteed compliance or error-free outcomes;
- production OCR;
- bank integrations;
- deployed ERP/TMS/CRM integrations unless verified;
- customer references, measured savings, or performance results without approved proof;
- implementation timelines, pricing, or delivery commitments without approved authority.

## Stop conditions

Return `insufficient_evidence` or `no_fit` when:
- the business identity or operating model is unclear;
- there is no evidence of cross-border trade or a relevant operational workflow;
- the only rationale is industry stereotypes;
- the needed capability is absent or its implementation status is unclear;
- the evidence is contradictory or materially untrusted.

## Human review

The strategist can recommend and explain. It cannot approve its own commercial, legal, product, security, privacy, or implementation claims. All external actions remain outside this skill.
