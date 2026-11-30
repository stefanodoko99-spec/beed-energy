// One e-mail template filled with example data, as the customer would see it (Admin → E-mails → "Hap të plotë").
// Admin only; the middleware already hides /admin from visitors who are not signed in.
import type { APIRoute } from 'astro';
import { EMAIL_CATALOGUE } from '../../../lib/mail-templates';
import { OPS_CATALOGUE } from '../../../lib/mail-ops';
import type { User } from '../../../lib/auth';

export const GET: APIRoute = async ({ url, locals }) => {
  const user = locals.user as User | null;
  if (!user || user.role !== 'admin') return new Response('Not found', { status: 404 });
  const entry = [...EMAIL_CATALOGUE, ...OPS_CATALOGUE].find((e) => e.key === url.searchParams.get('k'));
  if (!entry) return new Response('Not found', { status: 404 });
  const m = await entry.build(url.searchParams.get('lang') === 'en' ? 'en' : 'sq');
  if (!m) return new Response('Not found', { status: 404 });
  return new Response(m.html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
};
