// /sitemaps/<lang>-<kind>.xml, e.g. /sitemaps/sq-shop.xml: one language, one kind of page (lib/sitemap.ts KINDS),
// listed by the /sitemap.xml index. Anything else is a 404.
import type { APIRoute } from 'astro';
import { KINDS, sitemapEntries, urlset, XML_HEADERS, type SitemapKind } from '../../lib/sitemap';

export const GET: APIRoute = async ({ params, url, site }) => {
  const m = /^(sq|en)-([a-z]+)$/.exec(params.name ?? '');
  if (!m || !KINDS.includes(m[2] as SitemapKind)) return new Response('Not found', { status: 404 });
  const lang = m[1] as 'sq' | 'en';
  const entries = (await sitemapEntries()).filter((e) => e.kind === m[2]);
  return new Response(urlset(entries, lang, site?.origin ?? url.origin), { headers: XML_HEADERS });
};
