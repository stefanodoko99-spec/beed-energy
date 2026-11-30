// Newsletter opt-in (audit #44, 2026-11-30): "new guides and offers by e-mail", offered under every blog article and
// under the calculator's result. Double opt-in: the form stores a pending row and e-mails a confirmation link (lib/
// mail-events.ts newsletterConfirm); only a click on that link, then the button on /buletini, confirms it. Every
// e-mail carries the unsubscribe link (the same token). The form's answer is the same whether the address was new,
// pending or already confirmed, so it never tells anyone who is on the list. Nothing is sent to the list
// automatically: Admin → Newsletter lists the confirmed addresses and exports them as CSV for the owner's own sends.
import { randomBytes } from 'node:crypto';
import { get, run } from './db';
import { validAddress } from './mail';
import type { Lang } from './i18n';

export type Subscriber = { id: number; email: string; lang: string; source: string | null; status: 'pending' | 'confirmed' | 'unsubscribed'; token: string; consent_text: string; created_at: string; confirmed_at: string | null; unsubscribed_at: string | null };

/** The checkbox wording, stored with each sign-up as the record of what the visitor agreed to. */
export const CONSENT: Record<Lang, string> = {
  sq: 'Pranoj të marr nga BeeD Energy me email udhëzuesit e rinj dhe ofertat, rreth një herë në muaj. Mund të çregjistrohem në çdo kohë nga lidhja në çdo email.',
  en: 'I agree to receive new guides and offers from BeeD Energy by e-mail, about once a month. I can unsubscribe at any time from the link in every e-mail.',
};

const newToken = () => randomBytes(24).toString('base64url');
export const validToken = (t: string | null | undefined): t is string => !!t && /^[A-Za-z0-9_-]{20,64}$/.test(t);

/** Where the sign-up came from: "blog:<slug>" or "calculator". */
export const cleanSource = (s: string) => (/^(blog:[a-z0-9-]{1,90}|calculator)$/.test(s) ? s : null);

/**
 * Stores a sign-up and says whether a confirmation e-mail should go out (and for which row). A confirmed address is
 * left as it is; a pending one keeps its token (the e-mail is sent again, within the mail cap); an unsubscribed one
 * starts over with a new token.
 */
export async function subscribe(email: string, lang: Lang, source: string | null): Promise<{ id: number; send: boolean } | null> {
  const addr = email.trim().toLowerCase();
  if (!validAddress(addr)) return null;
  const row = await get<Subscriber>('SELECT * FROM newsletter_subscribers WHERE email = ?', addr);
  if (!row) {
    await run('INSERT INTO newsletter_subscribers (email, lang, source, status, token, consent_text) VALUES (?, ?, ?, ?, ?, ?)', addr, lang, source, 'pending', newToken(), CONSENT[lang]);
    const id = (await get<{ id: number }>('SELECT id FROM newsletter_subscribers WHERE email = ?', addr))!.id;
    return { id, send: true };
  }
  if (row.status === 'confirmed') return { id: row.id, send: false };
  if (row.status === 'unsubscribed') {
    await run("UPDATE newsletter_subscribers SET status = 'pending', token = ?, lang = ?, source = ?, consent_text = ?, created_at = datetime('now'), confirmed_at = NULL, unsubscribed_at = NULL WHERE id = ?", newToken(), lang, source, CONSENT[lang], row.id);
  } else {
    await run('UPDATE newsletter_subscribers SET lang = ?, consent_text = ? WHERE id = ?', lang, CONSENT[lang], row.id);
  }
  return { id: row.id, send: true };
}

export const byToken = (token: string) => get<Subscriber>('SELECT * FROM newsletter_subscribers WHERE token = ?', token);
export const byId = (id: number) => get<Subscriber>('SELECT * FROM newsletter_subscribers WHERE id = ?', id);

/** Confirms the sign-up behind this token. An unsubscribed row is not brought back by an old link. */
export async function confirmToken(token: string): Promise<Subscriber | null> {
  const s = await byToken(token);
  if (!s || s.status === 'unsubscribed') return null;
  if (s.status === 'pending') await run("UPDATE newsletter_subscribers SET status = 'confirmed', confirmed_at = datetime('now') WHERE id = ?", s.id);
  return (await byId(s.id)) ?? null;
}

export async function unsubscribeToken(token: string): Promise<Subscriber | null> {
  const s = await byToken(token);
  if (!s) return null;
  if (s.status !== 'unsubscribed') await run("UPDATE newsletter_subscribers SET status = 'unsubscribed', unsubscribed_at = datetime('now') WHERE id = ?", s.id);
  return (await byId(s.id)) ?? null;
}
