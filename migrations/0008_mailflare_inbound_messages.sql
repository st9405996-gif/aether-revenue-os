PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS inbound_messages (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  provider_event_id TEXT NOT NULL,
  provider_message_id TEXT NOT NULL,
  in_reply_to TEXT,
  sender_email TEXT NOT NULL,
  recipient_email TEXT NOT NULL,
  subject TEXT,
  body_text TEXT,
  received_at TEXT NOT NULL,
  matched_email_draft_id TEXT REFERENCES email_drafts(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL,
  UNIQUE(provider, provider_event_id)
);

CREATE INDEX IF NOT EXISTS idx_inbound_messages_sender_received
  ON inbound_messages(sender_email, received_at DESC);
CREATE INDEX IF NOT EXISTS idx_inbound_messages_matched_draft
  ON inbound_messages(matched_email_draft_id, received_at DESC);
