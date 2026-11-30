// GET /api/admin/backup: streams the newest backup (lib/ops.ts, scripts/lib/backup-core.mjs) to a signed-in
// administrator, the "Shkarko kopjen e fundit" button on the overview. The middleware already answers 401 without a
// session; sellers get 403. The backups folder is in the data folder, never under public/, and this is its only route.
import type { APIRoute } from 'astro';
import { createReadStream } from 'node:fs';
import { Readable } from 'node:stream';
import { isAdmin } from '../../../lib/admin';
import { audit } from '../../../lib/db';
import { latest } from '../../../lib/ops';

const text = (body: string, status: number) => new Response(body, { status, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } });

export const GET: APIRoute = async ({ locals }) => {
  const user = locals.user;
  if (!user) return text('Sign in first.', 401);
  if (!isAdmin(user)) return text('Administrators only.', 403);
  const b = await latest();
  if (!b) return text('No backup yet.', 404);
  await audit(user.id, 'backup.download', undefined, undefined, b.name);
  return new Response(Readable.toWeb(createReadStream(b.path)) as ReadableStream, {
    headers: {
      'content-type': 'application/gzip',
      'content-length': String(b.size),
      'content-disposition': `attachment; filename="${b.name}"`,
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    },
  });
};
