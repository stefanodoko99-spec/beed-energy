// Staff sign-in for the admin panel: scrypt password hashes, server-side sessions,
// the cookie carries a random token and the database keeps only its SHA-256.
import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import type { AstroCookies } from 'astro';
import { batch, get, run, stmt } from './db';

export const SESSION_COOKIE = 'beed_s';
// A session ends after 12 hours without a request (each request slides that forward) and in any case 7 days after
// sign-in. The cookie carries the 7-day limit; the database's expires_at carries the sliding one. Expired rows are
// deleted by the hourly maintenance (lib/ops.ts).
const SESSION_DAYS = 7;
const IDLE_MS = 12 * 3600e3;
/** expires_at is moved forward at most once every 5 minutes, not on every request. */
const SLIDE_STEP_MS = 5 * 60e3;

export type User = {
  id: number;
  email: string;
  name: string;
  role: 'admin' | 'seller';
  seller_id: number | null;
  csrf: string;
};

export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$16384$8$1$${salt.toString('base64')}$${hash.toString('base64')}`;
}

export function verifyPassword(password: string, stored: string | null | undefined): boolean {
  if (!stored) return false;
  const [algo, n, r, p, saltB64, hashB64] = stored.split('$');
  if (algo !== 'scrypt') return false;
  const expected = Buffer.from(hashB64, 'base64');
  const actual = scryptSync(password, Buffer.from(saltB64, 'base64'), expected.length, { N: Number(n), r: Number(r), p: Number(p) });
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');

export async function createSession(userId: number, cookies: AstroCookies, secure: boolean) {
  const token = randomBytes(32).toString('base64url');
  const csrf = randomBytes(18).toString('base64url');
  const expires = new Date(Date.now() + SESSION_DAYS * 864e5);
  const idle = new Date(Date.now() + IDLE_MS);
  await batch([
    stmt('INSERT INTO sessions (id, user_id, csrf, expires_at) VALUES (?, ?, ?, ?)', sha256(token), userId, csrf, idle.toISOString()),
    stmt("UPDATE users SET last_login_at = datetime('now') WHERE id = ?", userId),
  ]);
  cookies.set(SESSION_COOKIE, token, { path: '/', httpOnly: true, sameSite: 'lax', secure, expires });
}

export async function readSession(cookies: AstroCookies): Promise<User | null> {
  const token = cookies.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const id = sha256(token);
  const row = await get<User & { expires_at: string; created_at: string }>(
    `SELECT u.id, u.email, u.name, u.role, u.seller_id, s.csrf, s.expires_at, s.created_at
       FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = ?`,
    id,
  );
  if (!row) return null;
  const now = Date.now();
  // created_at is SQLite's datetime('now'): UTC, "YYYY-MM-DD HH:MM:SS"
  const hardEnd = Date.parse(`${row.created_at.replace(' ', 'T')}Z`) + SESSION_DAYS * 864e5;
  if (new Date(row.expires_at).getTime() < now || !(hardEnd > now)) {
    await run('DELETE FROM sessions WHERE id = ?', id);
    return null;
  }
  const next = Math.min(now + IDLE_MS, hardEnd);
  // also pulls in a row from before the idle limit (2026-11-30) that still carries a 7-day expiry
  if (Math.abs(next - new Date(row.expires_at).getTime()) > SLIDE_STEP_MS) await run('UPDATE sessions SET expires_at = ? WHERE id = ?', new Date(next).toISOString(), id);
  const { expires_at: _e, created_at: _c, ...user } = row;
  return user;
}

export async function endSession(cookies: AstroCookies) {
  const token = cookies.get(SESSION_COOKIE)?.value;
  if (token) await run('DELETE FROM sessions WHERE id = ?', sha256(token));
  cookies.delete(SESSION_COOKIE, { path: '/' });
}

/** Signs the user out everywhere except this browser: after a password change, a stolen session dies with the old password. */
export async function endOtherSessions(userId: number, cookies: AstroCookies) {
  const token = cookies.get(SESSION_COOKIE)?.value;
  await run('DELETE FROM sessions WHERE user_id = ? AND id <> ?', userId, token ? sha256(token) : '');
}

const LOOPBACK = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);

/**
 * Local development only: lets the "sign in as developer" button work without typing a password.
 * Needs all four: the dev server (never a production build), DEV_LOGIN=1, a loopback Host and a
 * loopback client address. The Host header alone is the client's to write; the socket address is not.
 */
export function devLoginAllowed(url: URL, clientAddress: string | null): boolean {
  // trim(): `set DEV_LOGIN=1 && npm run dev` in cmd.exe stores "1 " with the trailing space.
  return (
    import.meta.env.DEV &&
    process.env.DEV_LOGIN?.trim() === '1' &&
    (url.hostname === '127.0.0.1' || url.hostname === 'localhost') &&
    !!clientAddress &&
    LOOPBACK.has(clientAddress)
  );
}

/** Same-site form posts carry the session's CSRF token as well as passing Astro's origin check. */
export function csrfOk(user: User, form: FormData): boolean {
  const sent = String(form.get('_csrf') ?? '');
  return sent.length > 0 && sent.length === user.csrf.length && timingSafeEqual(Buffer.from(sent), Buffer.from(user.csrf));
}

export function randomToken(bytes = 16): string {
  return randomBytes(bytes).toString('base64url');
}
