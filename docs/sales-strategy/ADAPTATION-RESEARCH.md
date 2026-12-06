# AETHER Sales Strategist — Research and Adaptation Notes

Reviewed: 2026-12-07

## Decision

Use an original AETHER-specific evaluation skill rather than importing a large generic sales-agent package. The strongest base is the evidence-first, composable approach in Zarif's GTM Skills, supplemented by the discovery and demo-planning patterns in Doris Labs and the concise source-led research format in Microsoft's B2B Outreach Suite.

## Repository comparison

| Repository | Strongest contribution | Weakness for AETHER | Decision |
|---|---|---|---|
| [zarif3624/gtm-skills](https://github.com/zarif3624/gtm-skills) | Evidence ledger, shared context, account research, positioning, qualification, buyer-specific demo, adversarial evals | Full 25-skill suite is broader than this first AETHER workflow | Primary methodology |
| [Doris-Labs/sales-skills](https://github.com/Doris-Labs/sales-skills) | Account research, hypothesis-led discovery, pain→impact→priority, demo strategy | Some examples and assumptions are generic SaaS; optional Doris connector is not part of AETHER | Borrow discovery and demo logic, rewrite for trade ops |
| [microsoft/cat-agent-skills](https://github.com/microsoft/cat-agent-skills) | Compact source-backed account brief, explicit hypotheses, no invented facts | Outreach-first suite; does not deeply evaluate custom-solution fit or implementation truth | Borrow research discipline only |
| [Autter-dev/agentic-sales-skills](https://github.com/Autter-dev/agentic-sales-skills) | Broad founder-led sales coverage and dedicated sales strategist/demo customizer | 11 agents + 48 skills is a large install; some demo examples assume customer proof/results not present in AETHER evidence | Do not import wholesale |
| [mbfinotti/sales-skills](https://github.com/mbfinotti/sales-skills) | Ranked outreach angles with evidence/confidence and operational scorecards | Heavy outbound, sequence, and sales-org scope; not the right runtime abstraction | Useful secondary reference |
| [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills) | ICP branching, disqualifiers, evidence scoring, demand-signal distinction | Strongly prospecting-oriented and names multiple paid enrichment platforms | Do not use for this runtime |
| [TheCraigHewitt/sales-skills](https://github.com/TheCraigHewitt/sales-skills) | Founder sales context, buyer persona, discovery and demo skills | Repository now points to a unified replacement; broad sales lifecycle | Reference only; avoid old path |
| [cooperman411/ai-sales-prospecting-outreach](https://github.com/cooperman411/ai-sales-prospecting-outreach) | Free-first, vendor-neutral, draft/review boundary, offline tests | Primarily a prospecting and outreach playbook | Not the core strategist |
| [patareshivraj/AI-Sales-Copilot](https://github.com/patareshivraj/AI-Sales-Copilot) | Typed multi-agent architecture and deterministic qualification gates | More complex Python/Apollo-oriented system; repository license was not confirmed in this review | Do not copy or adopt without license review |
| [gtm-skills/gtm](https://github.com/gtm-skills/gtm) | Large GTM toolkit, MCP and workflow ecosystem | Commercial/premium elements and broad platform scope | Not suitable for a zero-budget, narrow AETHER implementation |

## License review

MIT license files were inspected for:
- Zarif GTM Skills (Copyright 2026 Zarif)
- Doris Labs Sales Skills (Copyright 2026 Doris Labs)
- Microsoft CAT Agent Skills (Microsoft Corporation)
- Autter Agentic Sales Skills (Autter.dev)
- mbfinotti Sales Skills (Maya-Beth Finotti)
- Corey Haines Marketing Skills (Corey Haines)
- TheCraigHewitt Sales Skills (Craig Hewitt)

This implementation is a newly authored AETHER workflow specification. It does not copy their skill text or source code. The cited repositories are methodological references. If source files are copied in a future change, preserve the applicable copyright and MIT license notices in full.

The AI-Sales-Copilot repository did not expose a LICENSE file at the checked path, so it is excluded from adaptation.

## Why this architecture

AETHER needs a solution consultant, not an autonomous SDR:
1. Understand the actual trade/logistics business.
2. Map the operating workflow.
3. Keep verified facts, reported statements, inferences, and hypotheses separate.
4. Challenge up to three pain hypotheses.
5. Match against a versioned product catalogue.
6. Return one product, multiple independently justified products, custom-solution discovery, insufficient evidence, or no fit.
7. Gate all claims by actual implementation status.
8. Recommend only a relevant demo.
9. Produce a reviewable internal evaluation with human approval.

The product catalogue is separate from the skill instructions. A new product can be added by adding a catalogue item and its evidence-backed match rules, rather than rewriting the strategist prompt.

## Current AETHER constraints reflected

- Shipment Follow-Up and Document Intelligence are limited interactive previews.
- Document Intelligence covers trade-document intake/review concepts and commercial-invoice / packing-list consistency concepts.
- Bill-of-lading support is workflow support, not a claim of government integration or automatic clearance.
- Custom workflow discovery is a discovery path, not a delivery promise.
- Do not claim production OCR, live government/customs data, official clearance, certified compliance, deployed ERP/TMS/CRM integrations, customer proof, or quantified savings without current approval.

## Runtime status

This PR adds the skill specification, versioned catalogue, rubric, six synthetic examples, contract tests, and a synthetic-only AI Studio task backed by a server-side fixture allowlist. The Worker does not accept arbitrary company context for this task: it resolves a profile ID against the checked-in fictional fixtures and sends only that fixture plus the catalogue to Workers AI. It does not activate real-company prospecting, contact discovery, unsolicited messaging, automated research, email sending, or publishing. Production controls remain unchanged.

The synthetic evaluator is integrated in source but still requires CI to pass and a separately authorized production deployment before it is available on the live dashboard. No production deployment was triggered by this PR.
