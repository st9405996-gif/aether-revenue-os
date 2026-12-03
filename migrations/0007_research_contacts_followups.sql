PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS prospect_decision_makers (
  id TEXT PRIMARY KEY,
  prospect_id TEXT NOT NULL REFERENCES prospecting_results(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  job_title TEXT,
  source_url TEXT NOT NULL,
  evidence_text TEXT NOT NULL,
  confidence TEXT NOT NULL DEFAULT 'medium' CHECK (confidence IN ('low','medium','high')),
  created_at TEXT NOT NULL,
  UNIQUE(prospect_id, full_name, job_title, source_url)
);
CREATE INDEX IF NOT EXISTS idx_prospect_decision_makers_prospect
  ON prospect_decision_makers(prospect_id, created_at DESC);

CREATE TABLE IF NOT EXISTS followup_sequences (
  id TEXT PRIMARY KEY,
  original_draft_id TEXT NOT NULL UNIQUE REFERENCES email_drafts(id) ON DELETE CASCADE,
  recipient_email TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','paused','replied','suppressed','completed','cancelled')),
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS followup_steps (
  id TEXT PRIMARY KEY,
  sequence_id TEXT NOT NULL REFERENCES followup_sequences(id) ON DELETE CASCADE,
  step_number INTEGER NOT NULL,
  email_draft_id TEXT NOT NULL UNIQUE REFERENCES email_drafts(id) ON DELETE CASCADE,
  delay_days INTEGER NOT NULL CHECK (delay_days BETWEEN 2 AND 30),
  status TEXT NOT NULL DEFAULT 'awaiting_approval' CHECK (status IN ('awaiting_approval','approved','scheduled','cancelled','sent','failed')),
  scheduled_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE(sequence_id, step_number)
);
CREATE INDEX IF NOT EXISTS idx_followup_sequences_status
  ON followup_sequences(status, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_followup_steps_sequence
  ON followup_steps(sequence_id, step_number);
