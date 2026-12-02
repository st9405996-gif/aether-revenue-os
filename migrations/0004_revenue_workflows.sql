PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS research_reports (
  id TEXT PRIMARY KEY,
  company_id TEXT REFERENCES companies(id) ON DELETE SET NULL,
  lead_id TEXT REFERENCES leads(id) ON DELETE SET NULL,
  report_type TEXT NOT NULL DEFAULT 'company_research',
  summary TEXT NOT NULL,
  evidence_json TEXT NOT NULL DEFAULT '[]',
  sources_json TEXT NOT NULL DEFAULT '[]',
  fit_score INTEGER CHECK (fit_score IS NULL OR (fit_score BETWEEN 0 AND 100)),
  confidence TEXT,
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_research_company_created ON research_reports(company_id, created_at DESC);

CREATE TABLE IF NOT EXISTS campaigns (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('email','linkedin','facebook','instagram','youtube')),
  market TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','active','paused','completed','archived')),
  notes TEXT,
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_campaigns_status ON campaigns(status, updated_at DESC);

CREATE TABLE IF NOT EXISTS email_drafts (
  id TEXT PRIMARY KEY,
  company_id TEXT REFERENCES companies(id) ON DELETE SET NULL,
  contact_id TEXT REFERENCES contacts(id) ON DELETE SET NULL,
  lead_id TEXT REFERENCES leads(id) ON DELETE SET NULL,
  campaign_id TEXT REFERENCES campaigns(id) ON DELETE SET NULL,
  recipient_email TEXT,
  sender_email TEXT,
  subject TEXT NOT NULL,
  body_text TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','awaiting_approval','approved','sent','failed','cancelled')),
  approval_id TEXT REFERENCES approvals(id) ON DELETE SET NULL,
  provider_message_id TEXT,
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_email_drafts_status ON email_drafts(status, updated_at DESC);

CREATE TABLE IF NOT EXISTS email_events (
  id TEXT PRIMARY KEY,
  email_draft_id TEXT NOT NULL REFERENCES email_drafts(id) ON DELETE CASCADE,
  provider TEXT NOT NULL,
  provider_event_id TEXT,
  event_type TEXT NOT NULL,
  status TEXT NOT NULL,
  detail TEXT,
  occurred_at TEXT NOT NULL,
  UNIQUE(provider, provider_event_id)
);
CREATE INDEX IF NOT EXISTS idx_email_events_draft ON email_events(email_draft_id, occurred_at DESC);

CREATE TABLE IF NOT EXISTS social_posts (
  id TEXT PRIMARY KEY,
  campaign_id TEXT REFERENCES campaigns(id) ON DELETE SET NULL,
  platform TEXT NOT NULL CHECK (platform IN ('linkedin','facebook','instagram','youtube')),
  title TEXT,
  content TEXT NOT NULL,
  scheduled_at TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','awaiting_approval','approved','scheduled','published','failed','cancelled')),
  approval_id TEXT REFERENCES approvals(id) ON DELETE SET NULL,
  external_post_id TEXT,
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_social_posts_calendar ON social_posts(scheduled_at, status);

CREATE TABLE IF NOT EXISTS suppression_list (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL COLLATE NOCASE UNIQUE,
  reason TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'manual',
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_companies_unique_domain ON companies(lower(domain)) WHERE domain IS NOT NULL AND trim(domain) <> '';
