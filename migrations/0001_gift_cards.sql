-- P2: gift cards (one-time submit) + AI generation quotas
-- Apply with: wrangler d1 migrations apply classroom --remote
-- (or --local for wrangler dev)

CREATE TABLE IF NOT EXISTS gift_cards (
  id TEXT PRIMARY KEY NOT NULL,
  session_id TEXT NOT NULL,
  student_id TEXT NOT NULL,
  display_id TEXT NOT NULL,
  to_name TEXT NOT NULL DEFAULT '',
  from_name TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL DEFAULT '',
  item_name TEXT NOT NULL DEFAULT '',
  art_url TEXT NOT NULL DEFAULT '',
  poem_lines TEXT NOT NULL DEFAULT '[]',
  html_snapshot TEXT,
  submitted_at TEXT NOT NULL,
  deleted_at TEXT
);

-- One active gift card per student per session (soft-delete clears the slot)
CREATE UNIQUE INDEX IF NOT EXISTS idx_gift_cards_active_unique
  ON gift_cards (session_id, student_id)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_gift_cards_session
  ON gift_cards (session_id, submitted_at DESC);

CREATE TABLE IF NOT EXISTS ai_generations (
  id TEXT PRIMARY KEY NOT NULL,
  session_id TEXT NOT NULL,
  student_id TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('illustration', 'quatrain')),
  count INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL,
  UNIQUE (session_id, student_id, kind)
);

CREATE INDEX IF NOT EXISTS idx_ai_generations_lookup
  ON ai_generations (session_id, student_id, kind);

-- Optional mirror of interaction responses (P1 can stay on Render memory; ready for P4)
CREATE TABLE IF NOT EXISTS responses (
  id TEXT PRIMARY KEY NOT NULL,
  session_id TEXT NOT NULL,
  class_label TEXT NOT NULL DEFAULT '',
  student_no TEXT NOT NULL DEFAULT '',
  display_id TEXT NOT NULL,
  panel INTEGER NOT NULL DEFAULT 0,
  type TEXT NOT NULL,
  payload TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_responses_session
  ON responses (session_id, created_at DESC);
