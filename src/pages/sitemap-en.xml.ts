// /sitemap-en.xml: every indexable English page, with hreflang alternates and product photos (lib/sitemap.ts).
import type { APIRoute } from 'astro';
import { sitemapEntries, urlset, XML_HEADERS } from '../lib/sitemap';

export const GET: APIRoute = async ({ url, site }) =>
  new Response(urlset(await sitemapEntries(), 'en', site?.origin ?? url.origin), { headers: XML_HEADERS });
