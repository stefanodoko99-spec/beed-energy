// /sitemap.xml: the sitemap index (the address Google Search Console and robots.txt know). It lists eight sitemaps,
// one per language and kind of page (lib/sitemap.ts): pages, shop (categories, products, brands), blog, places (cities).
import type { APIRoute } from 'astro';
import { esc, KINDS, newest, sitemapEntries, XML_HEADERS } from '../lib/sitemap';

export const GET: APIRoute = async ({ url, site }) => {
  const origin = site?.origin ?? url.origin;
  const entries = await sitemapEntries();
  const items = (['sq', 'en'] as const).flatMap((lang) =>
    KINDS.filter((kind) => entries.some((e) => e.kind === kind && (lang === 'sq' || e.en))).map((kind) => {
      const lm = newest(entries.filter((e) => e.kind === kind), lang);
      return `<sitemap><loc>${esc(`${origin}/sitemaps/${lang}-${kind}.xml`)}</loc>${lm ? `<lastmod>${lm}</lastmod>` : ''}</sitemap>`;
    }),
  );
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items.join('\n')}\n</sitemapindex>\n`;
  return new Response(xml, { headers: XML_HEADERS });
};
