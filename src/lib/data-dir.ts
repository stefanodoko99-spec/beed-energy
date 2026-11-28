// Where the database and the uploaded photos live. Hostinger replaces the app's folder on every deploy
// (~/domains/<domain>/hbuilds/…), so in production they sit in the hosting account's home directory instead,
// ~/beed-energy-data, unless BEED_DATA_DIR names another folder. In development: data/ in the project, the
// folder the seed scripts already write (scripts/lib/db.mjs).
import { homedir } from 'node:os';
import { resolve } from 'node:path';

export function dataDir(): string {
  const set = process.env.BEED_DATA_DIR?.trim();
  if (set) return resolve(set);
  return import.meta.env.PROD ? resolve(homedir(), 'beed-energy-data') : resolve(process.cwd(), 'data');
}
