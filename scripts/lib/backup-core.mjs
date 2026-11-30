// One backup of the whole shop: a consistent snapshot of beed.db (VACUUM INTO, safe while the site runs in WAL mode)
// plus every photo under media/, packed into <dataDir>/backups/beed-YYYYMMDD-HHMMSS.tar.gz. The newest 14 are kept.
// Shared by scripts/backup.mjs (cron or by hand) and the daily in-app backup (src/lib/ops.ts), so both make the same
// file. Plain JavaScript with no dependencies: the tar writer below is the small ustar subset `tar -xzf` reads.
//
// The backups folder sits next to beed.db in the data folder, outside the app and outside public/, and no route serves
// it: the only way out over the web is /api/admin/backup, for a signed-in administrator.
import { createReadStream, createWriteStream } from 'node:fs';
import { mkdir, open, readdir, rename, stat, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { createGzip } from 'node:zlib';

export const KEEP = 14;
export const BACKUP_RE = /^beed-\d{8}-\d{6}\.tar\.gz$/;

/** @param {string} dataDir */
export const backupsDir = (dataDir) => join(dataDir, 'backups');

const oct = (/** @type {number} */ n, /** @type {number} */ len) => n.toString(8).padStart(len - 1, '0') + '\0';

/** A ustar header for one regular file. Names are short ASCII (beed.db, media/p/12/<hash>.jpg). */
function header(/** @type {string} */ name, /** @type {number} */ size, /** @type {number} */ mtimeMs) {
  const b = Buffer.alloc(512);
  b.write(name, 0, 100, 'utf8');
  b.write(oct(0o644, 8), 100);
  b.write(oct(0, 8), 108);
  b.write(oct(0, 8), 116);
  b.write(oct(size, 12), 124);
  b.write(oct(Math.floor(mtimeMs / 1000), 12), 136);
  b.fill(' ', 148, 156);
  b.write('0', 156);
  b.write('ustar\0', 257);
  b.write('00', 263);
  let sum = 0;
  for (const x of b) sum += x;
  b.write(sum.toString(8).padStart(6, '0') + '\0 ', 148);
  return b;
}

/** @param {{ name: string, path: string }[]} files */
async function* tarStream(files) {
  for (const f of files) {
    if (Buffer.byteLength(f.name) > 100) continue; // never happens with the shop's keys; ustar would need a prefix
    const st = await stat(f.path).catch(() => null);
    if (!st?.isFile()) continue;
    yield header(f.name, st.size, st.mtimeMs);
    let written = 0;
    if (st.size > 0) {
      for await (const chunk of createReadStream(f.path, { start: 0, end: st.size - 1 })) {
        written += chunk.length;
        yield chunk;
      }
    }
    if (written < st.size) yield Buffer.alloc(st.size - written); // the file shrank while read: keep the archive valid
    const pad = (512 - (st.size % 512)) % 512;
    if (pad) yield Buffer.alloc(pad);
  }
  yield Buffer.alloc(1024);
}

/** Every file under media/, as tar entries named media/<key>. */
async function mediaFiles(/** @type {string} */ dataDir) {
  const root = join(dataDir, 'media');
  /** @type {string[]} */
  let rel = [];
  try {
    rel = /** @type {string[]} */ (await readdir(root, { recursive: true }));
  } catch {
    return [];
  }
  return rel
    .map((r) => r.split('\\').join('/'))
    .sort()
    .map((r) => ({ name: `media/${r}`, path: join(root, r) }));
}

/**
 * The newest backup, or null.
 * @param {string} dataDir
 * @returns {Promise<{ name: string, path: string, size: number, mtimeMs: number } | null>}
 */
export async function latestBackup(dataDir) {
  const dir = backupsDir(dataDir);
  let names = [];
  try {
    names = (await readdir(dir)).filter((n) => BACKUP_RE.test(n)).sort();
  } catch {
    return null;
  }
  for (const name of names.reverse()) {
    const st = await stat(join(dir, name)).catch(() => null);
    if (st?.isFile()) return { name, path: join(dir, name), size: st.size, mtimeMs: st.mtimeMs };
  }
  return null;
}

/** Keeps the newest `keep` backups; removes leftovers of a backup that died half-way after a day. */
export async function pruneBackups(/** @type {string} */ dataDir, keep = KEEP) {
  const dir = backupsDir(dataDir);
  const names = await readdir(dir).catch(() => /** @type {string[]} */ ([]));
  const done = names.filter((n) => BACKUP_RE.test(n)).sort().reverse();
  for (const n of done.slice(keep)) await unlink(join(dir, n)).catch(() => {});
  for (const n of names.filter((x) => x.startsWith('.tmp-') || x.endsWith('.partial'))) {
    const st = await stat(join(dir, n)).catch(() => null);
    if (st && Date.now() - st.mtimeMs > 864e5) await unlink(join(dir, n)).catch(() => {});
  }
}

/**
 * Makes one backup. `db` is an open node:sqlite DatabaseSync on beed.db. Only one backup runs at a time per data
 * folder (a lock file, so two server processes or the cron script and the app do not both run one); a second caller
 * gets null.
 * @param {{ exec(sql: string): void, prepare(sql: string): { run(...a: any[]): unknown } }} db
 * @param {string} dataDir
 * @param {{ keep?: number, now?: Date }} [opts]
 * @returns {Promise<{ name: string, path: string, size: number } | null>}
 */
export async function makeBackup(db, dataDir, opts = {}) {
  const dir = backupsDir(dataDir);
  await mkdir(dir, { recursive: true, mode: 0o700 });
  const lock = join(dir, '.lock');
  const held = await stat(lock).catch(() => null);
  if (held && Date.now() - held.mtimeMs > 3600e3) await unlink(lock).catch(() => {}); // a crashed run's lock
  let fh;
  try {
    fh = await open(lock, 'wx');
  } catch {
    return null;
  }
  const stamp = (opts.now ?? new Date()).toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
  const name = `beed-${stamp}.tar.gz`;
  const tmpDb = join(dir, `.tmp-${stamp}-${process.pid}.db`);
  const partial = join(dir, `${name}.${process.pid}.partial`);
  try {
    db.prepare('VACUUM INTO ?').run(tmpDb);
    const files = [{ name: 'beed.db', path: tmpDb }, ...(await mediaFiles(dataDir))];
    await pipeline(Readable.from(tarStream(files)), createGzip({ level: 6 }), createWriteStream(partial, { mode: 0o600 }));
    await rename(partial, join(dir, name));
    await pruneBackups(dataDir, opts.keep ?? KEEP);
    const st = await stat(join(dir, name));
    return { name, path: join(dir, name), size: st.size };
  } finally {
    await unlink(tmpDb).catch(() => {});
    await unlink(partial).catch(() => {});
    await fh.close().catch(() => {});
    await unlink(lock).catch(() => {});
  }
}
