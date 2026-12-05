import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("staging config is isolated from production and keeps outbound sending disabled", async () => {
  const raw = await readFile(new URL("../workers/api/wrangler.staging.jsonc", import.meta.url), "utf8");
  const config = JSON.parse(raw);
  assert.equal(config.name, "aether-revenue-os-staging");
  assert.equal(config.workers_dev, false);
  assert.equal(config.preview_urls, false);
  assert.equal(config.vars.CF_ACCESS_AUD, "d425505bd68a1ee26101a3348b65486faab6e97987b628d4c365f3b91e4ee4ee");
  assert.deepEqual(config.routes, [{ pattern: "staging.revenue.aethertrade.cloud/*", zone_name: "aethertrade.cloud" }]);
  assert.equal(config.vars.MAILFLARE_SENDING_ENABLED, "false");
  assert.equal(config.d1_databases.length, 1);
  assert.equal(config.d1_databases[0].database_name, "aether-revenue-os-staging");
  assert.equal(config.d1_databases[0].database_id, "21081e70-c075-4df5-92db-0dc2dd91558c");
  assert.notEqual(config.d1_databases[0].database_id, "b238ec41-3a06-47d5-85cf-0db5ec8f6f4c");
  assert.deepEqual(config.triggers.crons, ["*/5 * * * *"]);
});

test("staging config does not contain production access credentials or mailflare secrets", async () => {
  const raw = await readFile(new URL("../workers/api/wrangler.staging.jsonc", import.meta.url), "utf8");
  assert.doesNotMatch(raw, /CF_ACCESS_AUD|MAILFLARE_API_TOKEN|OWNER_EMAIL|ALLOWED_EMAILS/);
});
