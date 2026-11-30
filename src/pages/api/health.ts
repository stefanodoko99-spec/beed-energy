// GET /api/health for an uptime monitor (UptimeRobot, Better Stack): 200 {"ok":true} when the database answers and
// the data folder takes a write, otherwise 503 with which of the two failed. No versions, paths or other details.
import type { APIRoute } from 'astro';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { get } from '../../lib/db';
import { dataDir } from '../../lib/data-dir';

export const GET: APIRoute = async () => {
  let database = false;
  let storage = false;
  try {
    database = (await get<{ ok: number }>('SELECT 1 AS ok'))?.ok === 1;
  } catch {
    database = false;
  }
  try {
    await writeFile(join(dataDir(), '.health'), String(Date.now()));
    storage = true;
  } catch {
    storage = false;
  }
  const ok = database && storage;
  return new Response(JSON.stringify(ok ? { ok } : { ok, database, storage }), {
    status: ok ? 200 : 503,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' },
  });
};
