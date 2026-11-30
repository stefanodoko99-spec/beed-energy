// /sitemap.xml: every indexable public page in both languages, each with its hreflang alternates (xhtml:link).
// Static pages, the four renewable-energy routes among them, then active categories with a priced offer, published products
// that have an offer, and active sellers. Absolute URLs on the request's origin (or PUBLIC_ORIGIN when it is set, as the canonical tags in
// Site.astro do, so the two never disagree). Left out: basket, checkout, compare, search, order tracking, orders, quote threads,
// /admin, /api and /dev (robots.txt.ts).
import type { APIRoute } from 'astro';
import { all } from '../lib/db';
import { href, type RouteKey } from '../lib/i18n';
import { POSTS, englishOf } from '../lib/blog';

const STATIC: RouteKey[] = ['home', 'shop', 'guide', 'packages', 'calculator', 'sellers', 'sell', 'quote', 'about', 'contact', 'terms', 'privacy', 'quiz', 'builder', 'installers', 'projects', 'blog', 'financing'];
// 'track' (order tracking) is a utility form with no content of its own: noindex, and not listed here.

type Entry = { sq: string; en: string | null; lastmod?: string | null }; // en null: the page is in Albanian only (blog articles)

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** "2026-10-27 09:12:00" (SQLite, UTC) → "2026-10-27"; anything else → none. */
const day = (v: string | null | undefined) => (v && /^\d{4}-\d{2}-\d{2}/.test(v) ? v.slice(0, 10) : null);

export const GET: APIRoute = async ({ url, site }) => {
  const origin = site?.origin ?? url.origin;
  const [cats, products, sellers, projects] = await Promise.all([
    // only shelves with at least one priced offer: an empty shelf is noindex (Category.astro) until something is on sale
    all<{ slug_sq: string; slug_en: string }>(
      `SELECT c.slug_sq, c.slug_en FROM categories c WHERE c.active = 1 AND EXISTS (
         SELECT 1 FROM offers o JOIN products p ON p.id = o.product_id
          WHERE p.category_id = c.id AND p.status = 'published' AND o.active = 1
            AND o.seller_id IN (SELECT id FROM sellers WHERE status = 'active'))
       ORDER BY c.sort, c.id`,
    ),
    // only products with an offer to buy (finding 23): a page with no price is not a product listing yet
    all<{ slug: string; updated_at: string | null }>(
      `SELECT p.slug, p.updated_at FROM products p
        WHERE p.status = 'published'
          AND EXISTS (SELECT 1 FROM offers o JOIN sellers s ON s.id = o.seller_id WHERE o.product_id = p.id AND o.active = 1 AND s.status = 'active')
        ORDER BY p.id`,
    ),
    all<{ slug: string }>("SELECT slug FROM sellers WHERE status = 'active' ORDER BY id"),
    all<{ id: number }>("SELECT id FROM projects WHERE status = 'published' AND consent = 1 LIMIT 1"),
  ]);
  const installers = await all<{ id: number }>("SELECT id FROM sellers WHERE status = 'active' AND kind IN ('installer', 'contractor') LIMIT 1");
  // Same rule as the pages' noindex: the seller directory only with several sellers, /projekte only with a project,
  // /instaluesit only with an active installer or building company.
  const skip = (k: RouteKey) => (k === 'sellers' && sellers.length <= 1) || (k === 'projects' && projects.length === 0) || (k === 'installers' && installers.length === 0);
  const entries: Entry[] = STATIC.filter((k) => !skip(k)).map((k) => ({ sq: href('sq', k), en: href('en', k) }));
  for (const c of cats) entries.push({ sq: href('sq', 'category', { slug: c.slug_sq }), en: href('en', 'category', { slug: c.slug_en }) });
  for (const p of products) entries.push({ sq: href('sq', 'product', { slug: p.slug }), en: href('en', 'product', { slug: p.slug }), lastmod: day(p.updated_at) });
  for (const s of sellers) entries.push({ sq: href('sq', 'seller', { slug: s.slug }), en: href('en', 'seller', { slug: s.slug }) });
  const cities = await all<{ slug: string }>('SELECT slug FROM cities WHERE pv_yield IS NOT NULL ORDER BY sort');
  for (const c of cities) entries.push({ sq: href('sq', 'solarCity', { slug: c.slug }), en: href('en', 'solarCity', { slug: c.slug }) });

  for (const p of POSTS) {
    const en = englishOf(p.slug); // translated articles are a pair; the rest are Albanian only
    entries.push({ sq: href('sq', 'blogPost', { slug: p.slug }), en: en ? href('en', 'blogPost', { slug: en.slug }) : null, lastmod: p.updatedAt ?? p.publishedAt });
  }

  const alternates = (e: Entry) =>
    e.en === null
      ? `<xhtml:link rel="alternate" hreflang="sq" href="${esc(origin + e.sq)}"/>`
      : `<xhtml:link rel="alternate" hreflang="sq" href="${esc(origin + e.sq)}"/>` +
        `<xhtml:link rel="alternate" hreflang="en" href="${esc(origin + e.en)}"/>` +
        `<xhtml:link rel="alternate" hreflang="x-default" href="${esc(origin + e.sq)}"/>`;
  const urls = entries.flatMap((e) =>
    (e.en === null ? [e.sq] : [e.sq, e.en]).map((path) => `<url><loc>${esc(origin + path)}</loc>${e.lastmod ? `<lastmod>${e.lastmod}</lastmod>` : ''}${alternates(e)}</url>`),
  );
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
};
