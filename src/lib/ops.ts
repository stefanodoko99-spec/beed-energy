// Operations (2026-11-30 audit): rate limits kept in SQLite, alerts for the admin when something fails unseen, and the
// hourly maintenance the middleware starts (expired sessions and old rate-limit rows out, the daily backup in).
// Nothing here throws at a visitor: a failure is logged, and where it matters, recorded as an admin alert.
import { all, db, get, run } from './db';
import { dataDir } from './data-dir';
import { rateLimited } from './forms';
import { latestBackup, makeBackup } from '../../scripts/lib/backup-core.mjs';

// ---------- rate limits that survive a restart ----------

/** How many attempts `key` made in the last `windowMs`. */
async function hits(key: string, windowMs: number): Promise<number> {
  return (await get<{ n: number }>('SELECT COUNT(*) AS n FROM rate_hits WHERE key = ? AND at > ?', key, Date.now() - windowMs))?.n ?? 0;
}

/** Counts one attempt for `key`. Returns the row's id (for forgetHit), or 0 when it could not be stored. */
export async function recordHit(key: string): Promise<number> {
  try {
    return (await run('INSERT INTO rate_hits (key, at) VALUES (?, ?)', key, Date.now())).id;
  } catch (e) {
    console.error('[ops] rate hit not stored', e);
    return 0;
  }
}

/** Takes back attempts counted by recordHit (a sign-in that turned out right). */
export async function forgetHit(...ids: number[]): Promise<void> {
  for (const id of ids) if (id > 0) await run('DELETE FROM rate_hits WHERE rowid = ?', id).catch(() => {});
}

/** true when `key` already made `max` attempts in `windowMs`. Counts nothing; pair it with recordHit. */
export async function overLimit(key: string, max: number, windowMs: number): Promise<boolean> {
  try {
    return (await hits(key, windowMs)) >= max;
  } catch (e) {
    console.error('[ops] rate limit read failed', e);
    return rateLimited(key, max, windowMs); // the database is down: the in-memory limit still holds
  }
}

/** Same meaning as forms.ts rateLimited (counts this attempt, true above `max`), but the count lives in SQLite. */
export async function persistentLimited(key: string, max = 8, windowMs = 10 * 60 * 1000): Promise<boolean> {
  const over = await overLimit(key, max, windowMs);
  await recordHit(key);
  return over;
}

// ---------- admin alerts ----------

export type AlertKind = 'mail' | 'sweep' | 'backup';
export type AdminAlert = { id: number; kind: AlertKind; detail: string; count: number; first_at: string; last_at: string };

/** Records that something failed. One open alert per kind: a repeat counts up instead of adding a row. Never throws. */
export async function recordAlert(kind: AlertKind, detail: string): Promise<void> {
  try {
    const d = detail.replace(/\s+/g, ' ').slice(0, 300);
    const r = await run("UPDATE admin_alerts SET count = count + 1, last_at = datetime('now'), detail = ? WHERE kind = ? AND seen_at IS NULL", d, kind);
    if (!r.changes) await run('INSERT INTO admin_alerts (kind, detail) VALUES (?, ?)', kind, d);
  } catch (e) {
    console.error('[ops] alert not stored', kind, detail, e);
  }
}

export async function openAlerts(): Promise<AdminAlert[]> {
  try {
    return await all<AdminAlert>('SELECT id, kind, detail, count, first_at, last_at FROM admin_alerts WHERE seen_at IS NULL ORDER BY last_at DESC LIMIT 20');
  } catch {
    return [];
  }
}

export async function markAlertsSeen(userId: number): Promise<void> {
  await run("UPDATE admin_alerts SET seen_at = datetime('now'), seen_by = ? WHERE seen_at IS NULL", userId);
}

// ---------- backups ----------

export const latest = () => latestBackup(dataDir());

/** Runs a backup now. Null when another one is already running. */
export async function backupNow() {
  return makeBackup(db(), dataDir());
}

/** On in production unless BEED_AUTO_BACKUP=0; in development only with BEED_AUTO_BACKUP=1. */
function autoBackupOn(): boolean {
  const v = process.env.BEED_AUTO_BACKUP?.trim();
  return import.meta.env.PROD ? v !== '0' : v === '1';
}

async function dailyBackup() {
  if (!autoBackupOn()) return;
  const last = await latest();
  if (last && Date.now() - last.mtimeMs < 23.5 * 3600e3) return;
  try {
    await backupNow();
  } catch (e) {
    console.error('[ops] backup failed', e);
    await recordAlert('backup', e instanceof Error ? e.message : String(e));
  }
}

// ---------- hourly maintenance ----------

let lastRun = 0;
let running = false;

async function maintenance() {
  try {
    await run('DELETE FROM sessions WHERE expires_at < ?', new Date().toISOString());
    await run('DELETE FROM rate_hits WHERE at < ?', Date.now() - 864e5);
  } catch (e) {
    console.error('[ops] clean-up failed', e);
  }
  await dailyBackup();
}

/**
 * Started by the middleware on every request; does its work at most once an hour per server process, after the
 * response has gone (setTimeout), so no visitor waits for a backup.
 */
export function maybeMaintenance(): void {
  const now = Date.now();
  if (running || now - lastRun < 3600e3) return;
  lastRun = now;
  running = true;
  setTimeout(() => {
    maintenance()
      .catch((e) => console.error('[ops] maintenance failed', e))
      .finally(() => {
        running = false;
      });
  }, 0);
}
