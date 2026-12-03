import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const worker = readFileSync("workers/api/src/index.ts", "utf8");
const dashboard = readFileSync("apps/dashboard/src/ResearchFollowups.tsx", "utf8");
const workspaces = readFileSync("apps/dashboard/src/Workspaces.tsx", "utf8");
const wrangler = readFileSync("workers/api/wrangler.jsonc", "utf8");
const inboundMigration = readFileSync("migrations/0008_mailflare_inbound_messages.sql", "utf8");

test("inbound sync uses Mailflare's official read API and is scheduled", () => {
  assert.ok(worker.includes('app.post("/api/mailflare/sync-inbound"'));
  assert.ok(worker.includes('new URL("/api/v1/messages",base)'));
  assert.ok(worker.includes('url.searchParams.set("direction",direction)'));
  assert.ok(worker.includes('Authorization:"Bearer "+env.MAILFLARE_API_TOKEN'));
  assert.ok(worker.includes("INSERT OR IGNORE INTO inbound_messages"));
  assert.ok(worker.includes("scheduled(_controller"));
  assert.ok(wrangler.includes('"crons": ["*/5 * * * *"]'));
  assert.ok(inboundMigration.includes("UNIQUE(provider, provider_event_id)"));
});

test("reply matching uses exact provider Message-ID and verifies the sender", () => {
  assert.ok(worker.includes("WHERE provider_message_id=? LIMIT 1"));
  assert.ok(worker.includes("...(inReplyTo?[inReplyTo]:[])"));
  assert.ok(worker.includes(".map(normalizeMessageId)"));
  assert.ok(worker.includes("message.references"));
  assert.ok(worker.includes("draft.recipient_email?.toLowerCase()===sender.toLowerCase()"));
  assert.ok(!worker.includes("event_data_json"));
});

test("email event writes match the existing event schema", () => {
  assert.ok(worker.includes("email_events (id,email_draft_id,provider,provider_event_id,event_type,status,detail,occurred_at)"));
});

test("dashboard exposes multi-page research, inbound messages and follow-up management", () => {
  for (const feature of ["research-pages", "decision-makers", "Create follow-up sequence", "Mark reply received", "Recent inbound messages", "Sync Mailflare now"]) {
    assert.ok(dashboard.includes(feature), "Missing dashboard feature: " + feature);
  }
  assert.ok(workspaces.includes("ResearchFollowups"));
  assert.ok(workspaces.includes("mailbox_id"));
});

test("inbound migration stores the minimum auditable message fields", () => {
  for (const column of ["provider_event_id", "provider_message_id", "in_reply_to", "sender_email", "recipient_email", "matched_email_draft_id"]) {
    assert.ok(inboundMigration.includes(column), "Missing migration column: " + column);
  }
});
