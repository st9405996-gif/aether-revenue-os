import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const api = readFileSync("workers/api/src/index.ts", "utf8");
const ui = readFileSync("apps/dashboard/src/AiStudio.tsx", "utf8");
const skill = readFileSync(".agents/skills/aether-sales-strategist/SKILL.md", "utf8");
const fixtures = JSON.parse(readFileSync("tests/fixtures/sales-strategy/synthetic-profiles.json", "utf8"));

test("sales strategist is a separate AI task and UI option", () => {
  assert.match(api, /sales_strategy_eval/);
  assert.match(ui, /Sales Strategist \(synthetic test only\)/);
  assert.match(ui, /Evaluate synthetic profile/);
});

test("runtime accepts only a built-in synthetic fixture id for this task", () => {
  assert.match(api, /SYNTHETIC_TEST_PROFILE_ID:\\s\*/);
  assert.match(api, /syntheticSalesProfiles\.profiles\.find/);
  assert.match(api, /profile\.synthetic !== true/);
  assert.match(api, /Real-company inputs are not accepted in this test mode/);
  assert.ok(fixtures.profiles.every((profile) => profile.synthetic === true));
});

test("runtime passes the versioned product catalogue to the model", () => {
  assert.match(api, /product_catalogue: salesStrategyCatalog/);
  assert.match(api, /productCatalog|salesStrategyCatalog/);
  assert.match(api, /disconfirming evidence/);
  assert.match(api, /single_product, multiple_products, custom_solution_discovery/);
});

test("synthetic mode has no prospecting, outreach, or send action", () => {
  assert.match(skill, /Do not search for real prospects/);
  assert.match(skill, /Do not generate cold emails/);
  assert.match(ui, /No prospect research, contact discovery, outreach, or sending occurs/);
});

test("the synthetic selector includes every built-in fixture", () => {
  for (const profile of fixtures.profiles) {
    assert.ok(ui.includes(profile.id), `UI selector missing ${profile.id}`);
  }
});
