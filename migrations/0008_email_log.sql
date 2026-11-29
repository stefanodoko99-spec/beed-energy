-- Every e-mail the site sends (or could not send), for the admin's e-mail page and for not sending twice.
-- status: sent | failed | skipped (no mail server configured yet). ref: what it is about, e.g. order:12.
CREATE TABLE IF NOT EXISTS email_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL,
  to_addr TEXT NOT NULL,
  subject TEXT NOT NULL,
  ref TEXT,
  status TEXT NOT NULL,
  error TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS email_log_ref ON email_log (ref, kind);
CREATE INDEX IF NOT EXISTS email_log_created ON email_log (created_at);
