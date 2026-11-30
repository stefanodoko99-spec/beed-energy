// Signed links in e-mails (2026-11-30 audit): the one-click "cancel this price alert" link carries the alert's id and
// an HMAC of it, never the e-mail address. The key is MAIL_LINK_SECRET from the environment when set, otherwise a
// random key the site makes once and keeps in the settings table (so links keep working across restarts and deploys).
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { get, run } from './db';
import { origin } from './mail-templates';

const KEY = 'mail_link_secret';
let cached: string | null = null;

async function secret(): Promise<string> {
  const env = process.env.MAIL_LINK_SECRET?.trim();
  if (env && env.length >= 16) return env;
  if (cached) return cached;
  // INSERT OR IGNORE: two processes starting at once agree on the first key written
  await run('INSERT OR IGNORE INTO settings (key, value_json) VALUES (?, ?)', KEY, JSON.stringify(randomBytes(32).toString('base64url')));
  const row = await get<{ value_json: string }>('SELECT value_json FROM settings WHERE key = ?', KEY);
  cached = row ? (JSON.parse(row.value_json) as string) : randomBytes(32).toString('base64url');
  return cached;
}

/** The signature for one alert. The address is part of what is signed, so a reused id never matches an old link. */
async function sign(alertId: number, email: string): Promise<string> {
  return createHmac('sha256', await secret()).update(`price-alert-cancel:${alertId}:${email.trim().toLowerCase()}`).digest('base64url').slice(0, 32);
}

export async function alertCancelUrl(alertId: number, email: string, lang: string): Promise<string> {
  return `${origin()}/api/price-alert/cancel?id=${alertId}&sig=${await sign(alertId, email)}${lang === 'en' ? '&l=en' : ''}`;
}

/** true when `sig` is the signature of this alert (and the alert still exists). */
export async function alertSigOk(alertId: number, sig: string): Promise<{ ok: boolean; productId?: number }> {
  if (!Number.isInteger(alertId) || alertId <= 0 || !/^[A-Za-z0-9_-]{32}$/.test(sig)) return { ok: false };
  const a = await get<{ email: string; product_id: number }>('SELECT email, product_id FROM price_alerts WHERE id = ?', alertId);
  if (!a) return { ok: false };
  const want = Buffer.from(await sign(alertId, a.email));
  const got = Buffer.from(sig);
  return { ok: want.length === got.length && timingSafeEqual(want, got), productId: a.product_id };
}

/** Deletes the alert (the address goes with it). true when it was there. */
export async function cancelAlert(alertId: number, sig: string): Promise<boolean> {
  const v = await alertSigOk(alertId, sig);
  if (!v.ok) return false;
  return (await run('DELETE FROM price_alerts WHERE id = ?', alertId)).changes === 1;
}

/** RFC 2369 / RFC 8058 headers for the price-alert e-mail only: mail programs show their own "unsubscribe" button. */
export function listUnsubscribeHeaders(url: string): Record<string, string> {
  return { 'List-Unsubscribe': `<${url}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' };
}
