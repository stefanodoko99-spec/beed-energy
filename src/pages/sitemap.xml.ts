// /sitemap.xml: the sitemap index (the address Google Search Console and robots.txt already know). It points at one
// sitemap per language, built in lib/sitemap.ts.
import type { APIRoute } from 'astro';
import { esc, newest, sitemapEntries, XML_HEADERS } from '../lib/sitemap';

export const GET: APIRoute = async ({ url, site }) => {
  const origin = site?.origin ?? url.origin;
  const entries = await sitemapEntries();
  const item = (lang: 'sq' | 'en') => {
    const lm = newest(entries, lang);
    return `<sitemap><loc>${esc(`${origin}/sitemap-${lang}.xml`)}</loc>${lm ? `<lastmod>${lm}</lastmod>` : ''}</sitemap>`;
  };
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${item('sq')}\n${item('en')}\n</sitemapindex>\n`;
  return new Response(xml, { headers: XML_HEADERS });
};
