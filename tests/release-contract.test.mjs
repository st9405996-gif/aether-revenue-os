import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const worker = readFileSync("workers/api/src/index.ts", "utf8");
const dashboard = readFileSync("apps/dashboard/src/ResearchFollowups.tsx", "utf8");
const workspaces = readFileSync("apps/dashboard/src/Workspaces.tsx", "utf8");
const inboundMigration = readFileSync("migrations/0008_mailflare_inbound_messages.sql", "utf8");

test("inbound sync uses Mailflare's official read API and is scheduled", () => {
  assert.match(worker, /app\.post\("\\/api\\/mailflare\\/sync-inbound"/);
  assert.match(worker, /\\/api\\/v1\\/messages/);
  assert.match(worker, /direction/);
  assert.match(worker, /Authorization:"Bearer "\\+env\\.MAILFLARE_API_TOKEN/);
  assert.match(worker, /INSERT OR IGNORE INTO inbound_messages/);
  assert.match(worker, /scheduled\\(/);
  assert.match(inboundMigration, /UNIQUE\\(provider, provider_event_id\\)/);
});

test("reply matching uses exact outbound provider message ID", () => {
  assert.match(worker, /WHERE provider_message_id=\? LIMIT 1/);
  assert.match(worker, /in_reply_to/);
  assert.doesNotMatch(worker, /event_data_json/);
});

test("email event writes match the existing event schema", () => {
  assert.match(worker, /email_events \(id,email_draft_id,provider,provider_event_id,event_type,status,detail,occurred_at\)/);
});

test("dashboard exposes multi-page research and follow-up management", () => {
  assert.match(dashboard, /research-pages/);
  assert.match(dashboard, /decision-makers/);
  assert.match(dashboard, /Create follow-up sequence/);
  assert.match(dashboard, /Mark reply received/);
  assert.match(dashboard, /Recent inbound messages/);
  assert.match(workspaces, /ResearchFollowups/);
  assert.match(workspaces, /mailbox_id/);
});

test("inbound migration stores the minimum auditable message fields", () => {
  for (const column of ["provider_event_id", "provider_message_id", "in_reply_to", "sender_email", "recipient_email", "matched_email_draft_id"]) {
    assert.match(inboundMigration, new RegExp(column));
  }
});
