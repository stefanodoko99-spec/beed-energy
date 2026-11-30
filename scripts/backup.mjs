// Backs up the whole shop (database + photos) into <data folder>/backups/beed-YYYYMMDD-HHMMSS.tar.gz and keeps the
// newest 14. The site also makes one by itself once a day (src/lib/ops.ts); this script is for a Hostinger cron job
// or a backup by hand before a risky change. Restoring is described in README.md (Backups).
//
// Usage: BEED_DATA_DIR=/home/<account>/beed-site/beed-energy-data node scripts/backup.mjs [--keep 14]
// Without BEED_DATA_DIR it uses data/ in this project, the development data folder (as src/lib/data-dir.ts does in dev).
import { DatabaseSync } from 'node:sqlite';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { KEEP, makeBackup } from './lib/backup-core.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = process.env.BEED_DATA_DIR?.trim() ? resolve(process.env.BEED_DATA_DIR.trim()) : join(root, 'data');
const i = process.argv.indexOf('--keep');
const keep = i > 0 ? Math.max(1, Number(process.argv[i + 1]) || KEEP) : KEEP;

const file = join(dataDir, 'beed.db');
if (!existsSync(file)) {
  console.error(`No database at ${file}. Set BEED_DATA_DIR to the folder that holds beed.db.`);
  process.exit(1);
}
const db = new DatabaseSync(file);
db.exec('PRAGMA busy_timeout = 10000;');
try {
  const out = await makeBackup(db, dataDir, { keep });
  if (!out) {
    console.error('Another backup is running (backups/.lock). Try again in a few minutes.');
    process.exit(2);
  }
  console.log(`Backup written: ${out.path} (${(out.size / 1024 / 1024).toFixed(1)} MB)`);
} finally {
  db.close();
}
