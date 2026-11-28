-- The company's public contact details (2026-11-28), shown on /kontakt, in the footer and in the terms. Only fills a
-- contact setting that is still empty, so anything set since in the admin (Settings) is kept.
INSERT INTO settings (key, value_json) VALUES ('contact', '{"email":null,"phone":null,"address":null,"hours_sq":null,"hours_en":null}')
  ON CONFLICT(key) DO NOTHING;
UPDATE settings
  SET value_json = json_object(
    'email', 'info@beedenergy.com',
    'phone', '+355 68 514 4144',
    'address', 'Rruga Kongresi i Manastirit, Tiranë',
    'hours_sq', json_extract(value_json, '$.hours_sq'),
    'hours_en', json_extract(value_json, '$.hours_en'))
  WHERE key = 'contact' AND json_extract(value_json, '$.email') IS NULL AND json_extract(value_json, '$.phone') IS NULL;
