import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const moduleSource = readFileSync(new URL("../workers/api/src/followup-review.ts", import.meta.url), "utf8");
const migration = readFileSync(new URL("../migrations/0010_followup_review_queue.sql", import.meta.url), "utf8");
const api = readFileSync(new URL("../workers/api/src/index.ts", import.meta.url), "utf8");

test("due follow-ups enter a separate idempotent human-review queue", () => {
  assert.match(moduleSource, /st\.status = 'scheduled'/);
  assert.match(moduleSource, /st\.scheduled_at <= \?/);
  assert.match(moduleSource, /NOT EXISTS/);
  assert.match(moduleSource, /INSERT OR IGNORE INTO followup_review_queue/);
  assert.match(migration, /followup_step_id TEXT NOT NULL UNIQUE/);
  assert.match(migration, /pending_review/);
});

test("suppressed recipients and domains are cancelled before review", () => {
  assert.match(moduleSource, /FROM suppression_list/);
  assert.match(moduleSource, /FROM suppression_domains/);
  assert.match(moduleSource, /status='suppressed'/);
  assert.match(moduleSource, /status='cancelled'/);
});

test("due follow-up processor cannot send or schedule outbound email", () => {
  assert.doesNotMatch(moduleSource, /fetch\s*\(/);
  assert.doesNotMatch(moduleSource, /MAILFLARE_API_TOKEN/);
  assert.doesNotMatch(moduleSource, /\/api\/v1\/send/);
  assert.match(moduleSource, /outbound_action: "none"/);
});

test("API exposes the pending human-review queue behind privileged authorization", () => {
  assert.match(api, /api\/followups\/review-queue/);
  assert.match(api, /Only owners and admins can view due follow-up reviews/);
});
