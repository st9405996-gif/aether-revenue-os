CREATE TABLE IF NOT EXISTS followup_review_queue (
  id TEXT PRIMARY KEY,
  followup_step_id TEXT NOT NULL UNIQUE REFERENCES followup_steps(id) ON DELETE CASCADE,
  sequence_id TEXT NOT NULL REFERENCES followup_sequences(id) ON DELETE CASCADE,
  email_draft_id TEXT NOT NULL REFERENCES email_drafts(id) ON DELETE CASCADE,
  recipient_email TEXT NOT NULL,
  due_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending_review' CHECK (status IN ('pending_review','reviewed','dismissed','suppressed')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_followup_review_queue_status_due
  ON followup_review_queue(status, due_at);
