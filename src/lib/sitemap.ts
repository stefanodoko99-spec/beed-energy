// The sitemaps: /sitemap.xml is an index of eight sitemaps, one per language and kind of page:
// /sitemaps/<sq|en>-<pages|shop|blog|places>.xml (src/pages/sitemaps/[name].xml.ts). /sitemap-sq.xml and /sitemap-en.xml
// still list a whole language (already submitted in Search Console; left working, not in the index). Every URL carries its hreflang alternates (xhtml:link) and, on product pages, every product photo
// (image:image) so Google Images finds them. Absolute URLs on the request's origin (or PUBLIC_ORIGIN when set, as the
// canonical tags in Site.astro do, so the two never disagree).
// Listed: static pages, active categories with a priced offer (an empty shelf is noindex, Category.astro), every
// published product (priced or "ask for a quote": both pages are indexable), active sellers, city pages and blog
// articles. Left out: basket, checkout, compare, search, order tracking, orders, quote threads, /admin, /api and /dev
// (robots.txt.ts), and the directory pages while they are noindex.
import { all } from './db';
import { href, type Lang, type RouteKey } from './i18n';
import { POSTS, englishOf } from './blog';
import { brandSlug } from './brands';

const STATIC: RouteKey[] = ['home', 'shop', 'guide', 'packages', 'calculator', 'sellers', 'sell', 'quote', 'about', 'contact', 'terms', 'privacy', 'quiz', 'builder', 'installers', 'projects', 'blog', 'financing', 'glossary', 'sitemapPage'];
const SHOP_STATIC: RouteKey[] = ['shop', 'packages'];
// 'track' (order tracking) is a utility form with no content of its own: noindex, and not listed here.

/** en null: the page is in Albanian only (blog articles without a translation). */
export type SitemapKind = 'pages' | 'shop' | 'blog' | 'places';
export const KINDS: SitemapKind[] = ['pages', 'shop', 'blog', 'places'];
export type SitemapEntry = { kind: SitemapKind; sq: string; en: string | null; lastmod?: string | null; images?: string[] };

export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** "2026-10-27 09:12:00" (SQLite, UTC) → "2026-10-27"; anything else → none. */
const day = (v: string | null | undefined) => (v && /^\d{4}-\d{2}-\d{2}/.test(v) ? v.slice(0, 10) : null);

export async function sitemapEntries(): Promise<SitemapEntry[]> {
  const [cats, products, images, sellers, projects, installers, cities, brands] = await Promise.all([
    all<{ slug_sq: string; slug_en: string }>(
      `SELECT c.slug_sq, c.slug_en FROM categories c WHERE c.active = 1 AND EXISTS (
         SELECT 1 FROM offers o JOIN products p ON p.id = o.product_id
          WHERE p.category_id = c.id AND p.status = 'published' AND o.active = 1
            AND o.seller_id IN (SELECT id FROM sellers WHERE status = 'active'))
       ORDER BY c.sort, c.id`,
    ),
    all<{ id: number; slug: string; updated_at: string | null }>("SELECT id, slug, updated_at FROM products WHERE status = 'published' ORDER BY id"),
    all<{ product_id: number; path: string }>('SELECT product_id, path FROM product_images ORDER BY product_id, sort, id'),
    all<{ slug: string }>("SELECT slug FROM sellers WHERE status = 'active' ORDER BY id"),
    all<{ id: number }>("SELECT id FROM projects WHERE status = 'published' AND consent = 1 LIMIT 1"),
    all<{ id: number }>("SELECT id FROM sellers WHERE status = 'active' AND kind IN ('installer', 'contractor') LIMIT 1"),
    all<{ slug: string }>('SELECT slug FROM cities WHERE pv_yield IS NOT NULL ORDER BY sort'),
    all<{ brand: string; updated_at: string | null }>("SELECT brand, MAX(updated_at) AS updated_at FROM products WHERE status = 'published' GROUP BY brand ORDER BY brand"),
  ]);
  // Same rule as the pages' noindex: the seller directory only with several sellers, /projekte only with a project,
  // /instaluesit only with an active installer or building company.
  const skip = (k: RouteKey) => (k === 'sellers' && sellers.length <= 1) || (k === 'projects' && projects.length === 0) || (k === 'installers' && installers.length === 0);
  const photos = new Map<number, string[]>();
  for (const im of images) photos.set(im.product_id, [...(photos.get(im.product_id) ?? []), im.path]);

  const entries: SitemapEntry[] = STATIC.filter((k) => !skip(k)).map((k) => ({ kind: k === 'blog' ? 'blog' : SHOP_STATIC.includes(k) ? 'shop' : 'pages', sq: href('sq', k), en: href('en', k) }));
  if (brands.length) entries.push({ kind: 'shop', sq: href('sq', 'brands'), en: href('en', 'brands') });
  for (const c of cats) entries.push({ kind: 'shop', sq: href('sq', 'category', { slug: c.slug_sq }), en: href('en', 'category', { slug: c.slug_en }) });
  for (const p of products) entries.push({ kind: 'shop', sq: href('sq', 'product', { slug: p.slug }), en: href('en', 'product', { slug: p.slug }), lastmod: day(p.updated_at), images: photos.get(p.id) });
  // one page per brand slug (two spellings of a brand share a page: lib/brands.ts)
  const seen = new Map<string, string | null>();
  for (const b of brands) { const slug = brandSlug(b.brand); const lm = day(b.updated_at); if (slug && (!seen.has(slug) || (lm && lm > (seen.get(slug) ?? '')))) seen.set(slug, lm); }
  for (const [slug, lm] of seen) entries.push({ kind: 'shop', sq: href('sq', 'brand', { slug }), en: href('en', 'brand', { slug }), lastmod: lm });
  for (const s of sellers) entries.push({ kind: 'shop', sq: href('sq', 'seller', { slug: s.slug }), en: href('en', 'seller', { slug: s.slug }) });
  for (const c of cities) entries.push({ kind: 'places', sq: href('sq', 'solarCity', { slug: c.slug }), en: href('en', 'solarCity', { slug: c.slug }) });
  for (const p of POSTS) {
    const en = englishOf(p.slug); // translated articles are a pair; the rest are Albanian only
    entries.push({ kind: 'blog', sq: href('sq', 'blogPost', { slug: p.slug }), en: en ? href('en', 'blogPost', { slug: en.slug }) : null, lastmod: p.updatedAt ?? p.publishedAt });
  }
  return entries;
}

/** The urlset for one language: that language's URL of every entry, with its alternates and photos. */
export function urlset(entries: SitemapEntry[], lang: Lang, origin: string): string {
  const abs = (p: string) => esc(origin + p);
  const alternates = (e: SitemapEntry) =>
    e.en === null
      ? `<xhtml:link rel="alternate" hreflang="sq" href="${abs(e.sq)}"/>`
      : `<xhtml:link rel="alternate" hreflang="sq" href="${abs(e.sq)}"/><xhtml:link rel="alternate" hreflang="en" href="${abs(e.en)}"/><xhtml:link rel="alternate" hreflang="x-default" href="${abs(e.sq)}"/>`;
  const urls = entries.flatMap((e) => {
    const loc = lang === 'sq' ? e.sq : e.en;
    if (!loc) return [];
    const imgs = (e.images ?? []).map((src) => `<image:image><image:loc>${abs(src)}</image:loc></image:image>`).join('');
    return [`<url><loc>${abs(loc)}</loc>${e.lastmod ? `<lastmod>${e.lastmod}</lastmod>` : ''}${alternates(e)}${imgs}</url>`];
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.join('\n')}\n</urlset>\n`;
}

/** The newest lastmod among the entries a language lists (for the index). */
export function newest(entries: SitemapEntry[], lang: Lang): string | null {
  let max: string | null = null;
  for (const e of entries) if ((lang === 'sq' || e.en) && e.lastmod && (!max || e.lastmod > max)) max = e.lastmod;
  return max;
}

export const XML_HEADERS = { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'public, max-age=3600' };
