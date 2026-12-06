import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const skill = readFileSync(".agents/skills/aether-sales-strategist/SKILL.md", "utf8");
const rubric = readFileSync("docs/sales-strategy/decision-rubric.md", "utf8");
const catalog = JSON.parse(readFileSync("docs/sales-strategy/product-catalog.json", "utf8"));
const fixtures = JSON.parse(readFileSync("tests/fixtures/sales-strategy/synthetic-profiles.json", "utf8"));

test("skill defines all five allowed evaluation outcomes", () => {
  for (const outcome of ["single_product", "multiple_products", "custom_solution_discovery", "insufficient_evidence", "no_fit"]) {
    assert.ok(skill.includes(outcome), `missing outcome: ${outcome}`);
  }
});

test("skill separates evidence classes and requires disconfirming evidence", () => {
  for (const status of ["verified", "reported", "inferred", "hypothesis", "unknown", "contradicted"]) {
    assert.ok(skill.includes(status), `missing evidence status: ${status}`);
  }
  assert.match(skill, /disconfirm/i);
});

test("catalogue has unique ids and explicit implementation limits", () => {
  const ids = catalog.items.map(item => item.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const item of catalog.items) {
    assert.ok(item.name);
    assert.ok(item.positioning);
    assert.ok(item.capabilities.length > 0);
    assert.ok(item.limitations.length > 0);
    assert.ok(item.implementation_status);
    assert.ok(item.match_rule);
  }
});

test("demo links are only attached to the two matching preview products", () => {
  const shipment = catalog.items.find(item => item.id === "shipment_follow_up");
  const docs = catalog.items.find(item => item.id === "document_intelligence");
  const custom = catalog.items.find(item => item.id === "custom_workflow_discovery");
  assert.equal(shipment.demo_url, "https://aethertrade.cloud/shipment-follow-up#interactive-demo");
  assert.equal(docs.demo_url, "https://aethertrade.cloud/document-intake");
  assert.equal(custom.demo_url, null);
});

test("all test profiles are explicitly synthetic and cover all decision paths", () => {
  assert.ok(fixtures.profiles.length >= 5);
  assert.ok(fixtures.profiles.every(profile => profile.synthetic === true));
  const outcomes = new Set(fixtures.profiles.map(profile => profile.expected_decision));
  for (const outcome of ["single_product", "multiple_products", "custom_solution_discovery", "insufficient_evidence", "no_fit"]) {
    assert.ok(outcomes.has(outcome), `fixture missing decision path: ${outcome}`);
  }
});

test("skill prohibits prospect discovery, unsolicited messages, and external actions", () => {
  assert.match(skill, /Do not search for real prospects/i);
  assert.match(skill, /unsolicited/i);
  assert.match(skill, /Do not send messages/i);
  assert.match(skill, /external actions/i);
});

test("rubric protects against unsupported government, OCR, and integration claims", () => {
  for (const phrase of ["customs clearance", "government-system integration", "production OCR", "deployed ERP/TMS/CRM integrations"]) {
    assert.ok(rubric.toLowerCase().includes(phrase.toLowerCase()), `missing restriction: ${phrase}`);
  }
});
