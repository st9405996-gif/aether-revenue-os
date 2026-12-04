-- Revenue orchestration metadata. Existing CRM/prospecting/email tables are reused.
ALTER TABLE companies ADD COLUMN office_location TEXT;
DROP INDEX IF EXISTS idx_companies_unique_domain;
CREATE UNIQUE INDEX IF NOT EXISTS idx_companies_unique_office
  ON companies(lower(domain), lower(coalesce(country_code,'')), lower(coalesce(office_location,'')))
  WHERE domain IS NOT NULL AND trim(domain) <> '';
CREATE TRIGGER IF NOT EXISTS audit_logs_append_only_update
  BEFORE UPDATE ON audit_logs BEGIN SELECT RAISE(ABORT, 'audit_logs is append-only'); END;
CREATE TRIGGER IF NOT EXISTS audit_logs_append_only_delete
  BEFORE DELETE ON audit_logs BEGIN SELECT RAISE(ABORT, 'audit_logs is append-only'); END;
ALTER TABLE email_drafts ADD COLUMN source_prospect_id TEXT;
ALTER TABLE email_drafts ADD COLUMN draft_ready_at TEXT;
ALTER TABLE email_drafts ADD COLUMN review_deadline_at TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_email_drafts_source_prospect
  ON email_drafts(source_prospect_id) WHERE source_prospect_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_email_drafts_review_queue
  ON email_drafts(status, review_deadline_at);

CREATE TABLE IF NOT EXISTS automation_settings (
  id TEXT PRIMARY KEY CHECK (id = 'default'),
  research_enabled INTEGER NOT NULL DEFAULT 1 CHECK (research_enabled IN (0,1)),
  drafting_enabled INTEGER NOT NULL DEFAULT 1 CHECK (drafting_enabled IN (0,1)),
  max_discoveries_per_tick INTEGER NOT NULL DEFAULT 1 CHECK (max_discoveries_per_tick BETWEEN 0 AND 5),
  max_drafts_per_tick INTEGER NOT NULL DEFAULT 1 CHECK (max_drafts_per_tick BETWEEN 0 AND 5),
  review_sla_hours INTEGER NOT NULL DEFAULT 24 CHECK (review_sla_hours BETWEEN 1 AND 168),
  updated_by TEXT NOT NULL DEFAULT 'migration',
  updated_at TEXT NOT NULL
);
INSERT OR IGNORE INTO automation_settings
  (id,research_enabled,drafting_enabled,max_discoveries_per_tick,max_drafts_per_tick,review_sla_hours,updated_by,updated_at)
VALUES ('default',1,1,1,1,24,'migration',datetime('now'));

CREATE TABLE IF NOT EXISTS automation_runs (
  id TEXT PRIMARY KEY,
  run_key TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL CHECK (status IN ('running','completed','partial','failed','skipped')),
  started_at TEXT NOT NULL,
  completed_at TEXT,
  metrics_json TEXT NOT NULL DEFAULT '{}',
  error_summary TEXT
);
CREATE INDEX IF NOT EXISTS idx_automation_runs_started
  ON automation_runs(started_at DESC);

CREATE TABLE IF NOT EXISTS suppression_domains (
  id TEXT PRIMARY KEY,
  domain TEXT NOT NULL COLLATE NOCASE UNIQUE,
  reason TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'manual',
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sending_controls (
  id TEXT PRIMARY KEY CHECK (id = 'default'),
  global_paused INTEGER NOT NULL DEFAULT 1 CHECK (global_paused IN (0,1)),
  updated_by TEXT NOT NULL DEFAULT 'migration',
  updated_at TEXT NOT NULL
);
INSERT OR IGNORE INTO sending_controls(id,global_paused,updated_by,updated_at)
VALUES ('default',1,'migration',datetime('now'));

CREATE TABLE IF NOT EXISTS mailbox_policies (
  mailbox_id TEXT PRIMARY KEY,
  country_code TEXT,
  timezone TEXT,
  daily_limit INTEGER NOT NULL DEFAULT 0 CHECK (daily_limit >= 0),
  sending_enabled INTEGER NOT NULL DEFAULT 0 CHECK (sending_enabled IN (0,1)),
  updated_by TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS automation_locks (
  id TEXT PRIMARY KEY CHECK (id = 'default'),
  owner_id TEXT NOT NULL,
  lease_until TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

ALTER TABLE email_schedules ADD COLUMN mailbox_id TEXT;
CREATE INDEX IF NOT EXISTS idx_email_schedules_mailbox_created
  ON email_schedules(mailbox_id, created_at DESC);

CREATE TABLE IF NOT EXISTS mailflare_webhook_events (
  id TEXT PRIMARY KEY,
  delivery_id TEXT NOT NULL UNIQUE,
  event_type TEXT NOT NULL CHECK (event_type IN ('message.inbound','message.outbound','message.failed')),
  payload_json TEXT NOT NULL,
  received_at TEXT NOT NULL,
  processed_at TEXT,
  processing_status TEXT NOT NULL DEFAULT 'recorded' CHECK (processing_status IN ('recorded','processed','ignored','failed'))
);
CREATE INDEX IF NOT EXISTS idx_mailflare_webhook_events_received
  ON mailflare_webhook_events(received_at DESC);

ALTER TABLE prospecting_results ADD COLUMN automation_attempts INTEGER NOT NULL DEFAULT 0;
ALTER TABLE prospecting_results ADD COLUMN automation_next_attempt_at TEXT;
ALTER TABLE prospecting_results ADD COLUMN automation_processed_at TEXT;
ALTER TABLE prospecting_results ADD COLUMN automation_error TEXT;
CREATE INDEX IF NOT EXISTS idx_prospecting_automation_queue
  ON prospecting_results(status, automation_processed_at, automation_next_attempt_at, created_at);
