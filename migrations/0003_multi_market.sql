PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS market_settings (
  id TEXT PRIMARY KEY CHECK (id = 'default'),
  quota_mode TEXT NOT NULL DEFAULT 'combined' CHECK (quota_mode IN ('combined', 'per_country')),
  combined_daily_target INTEGER NOT NULL DEFAULT 100 CHECK (combined_daily_target >= 0),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

INSERT OR IGNORE INTO market_settings (id, quota_mode, combined_daily_target, created_at, updated_at)
VALUES ('default', 'combined', 100, datetime('now'), datetime('now'));

CREATE TABLE IF NOT EXISTS market_targets (
  country_code TEXT PRIMARY KEY,
  country_name TEXT NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0, 1)),
  daily_target INTEGER NOT NULL DEFAULT 0 CHECK (daily_target >= 0),
  min_daily_target INTEGER NOT NULL DEFAULT 0 CHECK (min_daily_target >= 0),
  max_daily_target INTEGER NOT NULL DEFAULT 0 CHECK (max_daily_target >= 0),
  locations_json TEXT NOT NULL DEFAULT '{"mode":"all","regions":[],"cities":[],"excludedRegions":[],"excludedCities":[]}',
  industries_json TEXT NOT NULL DEFAULT '[]',
  timezone TEXT,
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK (max_daily_target = 0 OR max_daily_target >= min_daily_target)
);

CREATE INDEX IF NOT EXISTS idx_market_targets_enabled ON market_targets(enabled, country_name);
