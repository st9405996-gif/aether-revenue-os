import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHmac } from "node:crypto";
import { verifyMailflareSignature } from "../workers/api/src/mailflare-webhook-security.js";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const automation = read("../workers/api/src/automation.ts");
const api = read("../workers/api/src/index.ts");
const migration = read("../migrations/0009_revenue_orchestration.sql");
const wrangler = read("../workers/api/wrangler.jsonc");
const webhookSecurity = read("../workers/api/src/mailflare-webhook-security.js");
const dashboard = read("../apps/dashboard/src/AutomationWorkspace.tsx");


test("all Workers AI workflows use the supported centralized model", () => {
  assert.ok(api.includes('const WORKERS_AI_MODEL = "@cf/google/gemma-4-26b-a4b-it";'));
  assert.equal(api.includes("@cf/meta/llama-3.1-8b-instruct"), false);
  assert.equal(api.split("AI.run(WORKERS_AI_MODEL,").length - 1, 4);
  assert.ok(api.includes("model: WORKERS_AI_MODEL"));
});

test("scheduled automation is draft-only and cannot call the Mailflare send API", () => {
  assert.match(automation, /recipient_email,sender_email,subject,body_text,status/);
  assert.match(automation, /VALUES \(\?,NULL,/);
  assert.doesNotMatch(automation, /\/api\/v1\/send/);
  assert.match(wrangler, /MAILFLARE_SENDING_ENABLED": "false"/);
});

test("scheduled runs are idempotent, bounded and respect configured market quotas", () => {
  assert.match(migration, /research_enabled INTEGER NOT NULL DEFAULT 0/);
  assert.match(migration, /drafting_enabled INTEGER NOT NULL DEFAULT 0/);
  assert.match(migration, /CREATE TABLE IF NOT EXISTS automation_locks/);
  assert.match(migration, /run_key TEXT NOT NULL UNIQUE/);
  assert.match(automation, /automation_locks/);
  assert.match(automation, /max_discoveries_per_tick/);
  assert.match(automation, /max_drafts_per_tick/);
  assert.match(migration, /automation_attempts INTEGER NOT NULL DEFAULT 0/);
  assert.match(automation, /deferProspect/);
  assert.match(automation, /automation_processed_at IS NULL/);
  assert.match(automation, /daily_target/);
  assert.match(automation, /combined_daily_target/);
});

test("automated drafts have a review deadline and never infer a recipient address", () => {
  assert.match(migration, /draft_ready_at TEXT/);
  assert.match(migration, /review_deadline_at TEXT/);
  assert.match(api, /api\/review-queue/);
  assert.match(api, /requires_human_recipient_verification:true/);
  assert.ok(api.includes('app.patch("/api/email-drafts/:id"'));
  assert.match(dashboard, /Review required:/);
  assert.match(automation, /recipient_address_missing:true/);
});

test("suppression and audit controls are enforced", () => {
  assert.match(migration, /CREATE TABLE IF NOT EXISTS suppression_domains/);
  assert.match(migration, /audit_logs_append_only_update/);
  assert.match(migration, /audit_logs_append_only_delete/);
  assert.match(api, /suppressedDomain/);
  assert.match(api, /suppression.unsubscribe.received/);
  assert.match(api, /safeEmail\(sender\)/);
  assert.match(api, /suppression_domains WHERE lower\(\?\)=lower\(domain\)/);
});

test("country-specific offices can share a domain without duplicating the same office", () => {
  assert.match(migration, /idx_companies_unique_office/);
  assert.match(migration, /office_location/);
  assert.match(api, /office_location/);
});

test("webhook receiver requires a valid HMAC and deduplicates deliveries", () => {
  assert.match(migration, /mailflare_webhook_events/);
  assert.match(api, /MAILFLARE_WEBHOOK_SECRET/);
  assert.match(api, /verifyMailflareSignature/);
  assert.match(api, /readRequestBodyLimited\(c\.req\.raw,32768\)/);
  assert.match(webhookSecurity, /crypto\.subtle\.sign/);
  assert.match(api, /INSERT OR IGNORE INTO mailflare_webhook_events/);
  assert.match(api, /UPDATE email_schedules SET status/);
  assert.match(api, /UPDATE email_drafts SET status/);
});

test("Mailflare HMAC verifier accepts valid signatures and rejects tampering", async () => {
  const secret = "test-webhook-secret";
  const body = JSON.stringify({ type: "message.failed", data: { messageId: "msg_test" } });
  const signature = createHmac("sha256", secret).update(body).digest("hex");
  assert.equal(await verifyMailflareSignature(secret, body, signature), true);
  assert.equal(await verifyMailflareSignature(secret, body + " ", signature), false);
  assert.equal(await verifyMailflareSignature("wrong-secret", body, signature), false);
  assert.equal(await verifyMailflareSignature(secret, body, "not-a-signature"), false);
});

test("public website research checks DNS and caps downloaded content", () => {
  assert.match(automation, /resolvePublicHost/);
  assert.match(automation, /Only global-unicast 2000::\/3 is allowed/);
  assert.match(automation, /6to4 can tunnel to non-public IPv4 ranges/);
  assert.match(automation, /readLimitedText/);
  assert.match(automation, /redirect:"manual"/);
  assert.match(automation, /Company website page exceeds the research size limit/);
});

test("schedule and mailbox controls remain independently gated", () => {
  assert.match(migration, /mailbox_policies/);
  assert.match(migration, /sending_controls/);
  assert.match(api, /global_paused/);
  assert.match(api, /valid IANA timezone/);
  assert.match(api, /daily_limit/);
});


test("dashboard automation settings sends boolean flags accepted by the API", () => {
  assert.ok(dashboard.includes("research_enabled:Boolean(ad.settings.research_enabled)"));
  assert.ok(dashboard.includes("drafting_enabled:Boolean(ad.settings.drafting_enabled)"));
  assert.ok(dashboard.includes("research_enabled:e.target.checked"));
  assert.ok(dashboard.includes("drafting_enabled:e.target.checked"));
  assert.ok(api.includes('typeof body.research_enabled!=="boolean"'));
  assert.ok(api.includes('typeof body.drafting_enabled!=="boolean"'));
});
