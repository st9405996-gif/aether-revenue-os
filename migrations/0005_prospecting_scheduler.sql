PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS prospecting_results (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  external_id TEXT NOT NULL,
  company_name TEXT NOT NULL,
  website TEXT,
  domain TEXT,
  city TEXT,
  country TEXT,
  industry_query TEXT,
  source_url TEXT NOT NULL,
  details_json TEXT NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'discovered' CHECK (status IN ('discovered','researched','imported','rejected')),
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(provider, external_id)
);
CREATE INDEX IF NOT EXISTS idx_prospecting_status_created ON prospecting_results(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_prospecting_domain ON prospecting_results(domain);

CREATE TABLE IF NOT EXISTS email_schedules (
  id TEXT PRIMARY KEY,
  email_draft_id TEXT NOT NULL UNIQUE REFERENCES email_drafts(id) ON DELETE CASCADE,
  scheduled_at TEXT NOT NULL,
  timezone TEXT NOT NULL DEFAULT 'UTC',
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued','ready','sent','cancelled','failed')),
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_email_schedules_due ON email_schedules(status, scheduled_at);
