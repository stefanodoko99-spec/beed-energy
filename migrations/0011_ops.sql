-- Operations (2026-11-30 audit): rate-limit counters that survive a restart or deploy, alerts for the admin when
-- something fails in the background (an e-mail, the unpaid-orders sweep, the daily backup), and an index so the
-- hourly clean-up of expired sessions stays cheap. Only new tables and indexes: no existing row is touched.

-- One row per counted attempt. `key` is e.g. admin-login:<ip>, admin-login-acct:<email>, track:<ip>; `at` is ms since
-- 1970. Rows older than a day are deleted by the hourly maintenance (src/lib/ops.ts).
CREATE TABLE IF NOT EXISTS rate_hits (
  key TEXT NOT NULL,
  at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS rate_hits_key_at ON rate_hits (key, at);
CREATE INDEX IF NOT EXISTS rate_hits_at ON rate_hits (at);

-- Something that went wrong without anyone watching. One open row per kind: a repeat raises `count` and `last_at`.
-- kind: mail | sweep | backup. seen_at is set when an admin marks it as read on the overview.
CREATE TABLE IF NOT EXISTS admin_alerts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL,
  detail TEXT NOT NULL DEFAULT '',
  count INTEGER NOT NULL DEFAULT 1,
  first_at TEXT NOT NULL DEFAULT (datetime('now')),
  last_at TEXT NOT NULL DEFAULT (datetime('now')),
  seen_at TEXT,
  seen_by INTEGER
);
CREATE INDEX IF NOT EXISTS admin_alerts_open ON admin_alerts (seen_at, kind);

CREATE INDEX IF NOT EXISTS sessions_expires ON sessions (expires_at);
