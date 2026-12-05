import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const automation = readFileSync(new URL("../workers/api/src/automation.ts", import.meta.url), "utf8");
const api = readFileSync(new URL("../workers/api/src/index.ts", import.meta.url), "utf8");
const followup = readFileSync(new URL("../workers/api/src/followup-review.ts", import.meta.url), "utf8");

test("scheduled research gathers bounded same-host pages and records its evidence URLs", () => {
  assert.match(automation, /discoverInternalLinks/);
  assert.match(automation, /link\.hostname\.toLowerCase\(\)!==base\.hostname\.toLowerCase\(\)/);
  assert.match(automation, /slice\(0,3\)/);
  assert.match(automation, /evidencePages\.length>=4/);
  assert.match(automation, /pages_read:evidencePages\.length/);
  assert.match(automation, /sources:evidencePages\.map/);
});

test("scheduled research normalizes Workers AI output before JSON parsing", () => {
  assert.match(automation, /normalizeWorkersAiResponse\(ai\)/);
  assert.match(automation, /@cf\/google\/gemma-4-26b-a4b-it/);
  assert.doesNotMatch(automation, /@cf\/meta\/llama-3\.1-8b-instruct/);
});

test("Mailflare connection check is owner-only, read-only and never exposes the token", () => {
  assert.match(api, /api\/mailflare\/connection-check/);
  assert.match(api, /identity\.role!==\"owner\"/);
  assert.match(api, /url\.searchParams\.set\(\"direction\",\"inbound\"\)/);
  assert.match(api, /token_value_exposed:false/);
  assert.match(api, /read_only:true/);
  assert.doesNotMatch(api.slice(api.indexOf('app.post("/api/mailflare/connection-check"'), api.indexOf('app.post("/api/mailflare/sync-inbound"')), /console\.log\([^)]*MAILFLARE_API_TOKEN/);
});

test("follow-up reminders are explicitly human-review-only", () => {
  assert.match(api, /api\/followups\/steps\/:stepId\/schedule-review/);
  assert.match(api, /api\/followups\/review-queue/);
  assert.match(api, /automatic_sending:false/);
  assert.match(followup, /outbound_action: "none"/);
});
