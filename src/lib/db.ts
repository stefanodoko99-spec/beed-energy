// One SQLite database for the whole marketplace, a file opened with Node's own driver (node:sqlite). Rows come back
// as plain objects; callers pass positional params and await every call, the shape the code took on Cloudflare D1,
// so nothing outside this file changed when the site moved to Hostinger (2026-11-28).
//
// The file lives outside the app (lib/data-dir.ts): Hostinger replaces the app's folder on every deploy.
// Migrations (migrations/*.sql, bundled into the build) are applied on first use and recorded in d1_migrations,
// the table wrangler kept, so the database copied over from D1 carries on where it was.
import { DatabaseSync, type SQLInputValue, type StatementSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { dataDir } from './data-dir';

export type Row = Record<string, any>;
export type SQLValue = string | number | bigint | boolean | ArrayBuffer | Uint8Array | null | undefined;

const MIGRATIONS = import.meta.glob<string>('../../migrations/*.sql', { query: '?raw', import: 'default', eager: true });

let handle: DatabaseSync | null = null;

export function db(): DatabaseSync {
  if (handle) return handle;
  const dir = dataDir();
  mkdirSync(dir, { recursive: true });
  const d = new DatabaseSync(join(dir, 'beed.db'));
  // D1 enforced foreign keys; WAL lets readers carry on while an order is written
  d.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000; PRAGMA synchronous = NORMAL;');
  migrate(d);
  handle = d;
  return d;
}

function migrate(d: DatabaseSync) {
  d.exec('CREATE TABLE IF NOT EXISTS d1_migrations (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE, applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP)');
  const done = new Set((d.prepare('SELECT name FROM d1_migrations').all() as { name: string }[]).map((r) => r.name));
  for (const [path, sql] of Object.entries(MIGRATIONS).sort(([a], [b]) => a.localeCompare(b))) {
    const name = path.split('/').pop()!;
    if (done.has(name)) continue;
    d.exec('BEGIN IMMEDIATE');
    try {
      d.exec(sql);
      d.prepare('INSERT INTO d1_migrations (name) VALUES (?)').run(name);
      d.exec('COMMIT');
    } catch (e) {
      d.exec('ROLLBACK');
      throw e;
    }
  }
}

/** node:sqlite takes neither undefined nor booleans nor ArrayBuffers; D1 took all three. */
function clean(params: SQLValue[]): SQLInputValue[] {
  return params.map((p) => {
    if (p === undefined) return null;
    if (typeof p === 'boolean') return p ? 1 : 0;
    if (p instanceof ArrayBuffer) return new Uint8Array(p);
    return p;
  });
}

const cache = new Map<string, StatementSync>();
function prepare(sql: string): StatementSync {
  let s = cache.get(sql);
  if (!s) {
    s = db().prepare(sql);
    cache.set(sql, s);
  }
  return s;
}

export async function all<T = Row>(sql: string, ...params: SQLValue[]): Promise<T[]> {
  return prepare(sql).all(...clean(params)) as T[];
}

export async function get<T = Row>(sql: string, ...params: SQLValue[]): Promise<T | undefined> {
  return (prepare(sql).get(...clean(params)) as T | undefined) ?? undefined;
}

export type RunResult = { changes: number; id: number };

function runSync(sql: string, params: SQLValue[]): RunResult {
  const r = prepare(sql).run(...clean(params));
  return { changes: Number(r.changes ?? 0), id: Number(r.lastInsertRowid ?? 0) };
}

export async function run(sql: string, ...params: SQLValue[]): Promise<RunResult> {
  return runSync(sql, params);
}

export type Stmt = { sql: string; params: SQLValue[] };

/** Builds one statement for (await batch()). Nothing runs until the batch does. */
export function stmt(sql: string, ...params: SQLValue[]): Stmt {
  return { sql, params };
}

/**
 * The statements run in order inside one transaction and either all land or none do: a constraint failure anywhere
 * rolls the batch back and throws. The callers were written for D1's batch, so they keep its rules: every statement
 * is fixed before the batch starts (a decision that depends on an earlier result lives in SQL, a WHERE guard or a
 * CHECK constraint, as stock is held in orders.ts), and last_insert_rowid() carries across statements.
 */
export async function batch(stmts: Stmt[]): Promise<RunResult[]> {
  if (!stmts.length) return [];
  const d = db();
  d.exec('BEGIN IMMEDIATE');
  try {
    const out = stmts.map((s) => runSync(s.sql, s.params));
    d.exec('COMMIT');
    return out;
  } catch (e) {
    d.exec('ROLLBACK');
    throw e;
  }
}

/** True when an error is SQLite refusing the write (CHECK, UNIQUE, FK) rather than the database falling over. */
export function isConstraintError(err: unknown): boolean {
  return /SQLITE_CONSTRAINT|constraint failed/i.test(String((err as Error)?.message ?? err));
}

export async function setting<T>(key: string, fallback: T): Promise<T> {
  const row = await get<{ value_json: string }>('SELECT value_json FROM settings WHERE key = ?', key);
  if (!row) return fallback;
  try {
    return JSON.parse(row.value_json) as T;
  } catch {
    return fallback;
  }
}

export function saveSettingStmt(key: string, value: unknown): Stmt {
  return stmt(
    'INSERT INTO settings (key, value_json) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json',
    key,
    JSON.stringify(value),
  );
}

export async function saveSetting(key: string, value: unknown) {
  const s = saveSettingStmt(key, value);
  await run(s.sql, ...s.params);
}

export function auditStmt(userId: number | null, action: string, entity?: string, entityId?: number, detail?: string): Stmt {
  return stmt(
    'INSERT INTO audit_log (user_id, action, entity, entity_id, detail) VALUES (?, ?, ?, ?, ?)',
    userId,
    action,
    entity ?? null,
    entityId ?? null,
    detail ?? null,
  );
}

export async function audit(userId: number | null, action: string, entity?: string, entityId?: number, detail?: string) {
  const s = auditStmt(userId, action, entity, entityId, detail);
  await run(s.sql, ...s.params);
}
