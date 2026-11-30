-- Newsletter opt-in (audit #44, 2026-11-30): visitors who ask for new guides and offers by e-mail, from a blog article
-- or the calculator. Double opt-in: a row starts 'pending' and becomes 'confirmed' only from the link in the
-- confirmation e-mail; 'unsubscribed' keeps the row (and when) so a later sign-up starts over. token: the secret in the
-- confirm and unsubscribe links. consent_text: the exact checkbox wording the visitor agreed to, in their language.
-- Nothing is sent to this list automatically; the owner decides when and what.
CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  lang TEXT NOT NULL DEFAULT 'sq',
  source TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  token TEXT NOT NULL UNIQUE,
  consent_text TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  confirmed_at TEXT,
  unsubscribed_at TEXT
);
CREATE INDEX IF NOT EXISTS newsletter_status ON newsletter_subscribers (status, created_at);
