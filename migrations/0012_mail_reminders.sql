-- Reminders the site sends on its own (2026-11-30 audit): one row per reminder that went out, so a digest or a retry
-- is never sent twice for the same thing. kind: quote-open (the shop's digest of quotes open > 24 h, one row per quote),
-- mail-retry (a failed order e-mail retried once, ref = the email_log id). Only a new table: no existing row is touched.
CREATE TABLE IF NOT EXISTS mail_reminders (
  kind TEXT NOT NULL,
  ref TEXT NOT NULL,
  at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (kind, ref)
);

-- the sweeps look up the log by kind and status
CREATE INDEX IF NOT EXISTS email_log_kind_status ON email_log (kind, status, created_at);
