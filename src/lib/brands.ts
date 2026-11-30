// Brand slugs, shared by the brand pages (/markat/:slug), the product page's brand link, the footer and the sitemaps.
// "Philips (Signify)" → "philips", "Antea Cement (TITAN Group)" → "antea-cement", "Top Cable" → "top-cable".
import { all } from './db';
import { productCardsByIds, type ProductCard } from './catalog';
export function brandSlug(brand: string): string {
  return brand
    .replace(/\(.*?\)/g, '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// ---------- brand pages (/markat, /en/brands; views/Brands.astro and views/Brand.astro) ----------
// Every brand with at least one published product. Two spellings that give the same slug ("Philips" and
// "Philips (Signify)") are one brand: one page, the spelling with most products as its name.

export type BrandEntry = {
  slug: string;
  /** the name shown (the spelling with most published products) */
  name: string;
  /** every spelling in the database that gives this slug */
  names: string[];
  /** published products */
  count: number;
  /** published products with at least one active offer from an active seller (a real price) */
  priced: number;
  /** product count per category id, in no particular order */
  byCategory: Map<number, number>;
};

export async function brandIndex(): Promise<BrandEntry[]> {
  const rows = await all<{ brand: string; category_id: number; n: number; priced: number }>(
    `SELECT p.brand, p.category_id, COUNT(*) AS n,
            SUM(CASE WHEN EXISTS (SELECT 1 FROM offers o WHERE o.product_id = p.id AND o.active = 1
                                   AND o.seller_id IN (SELECT id FROM sellers WHERE status = 'active')) THEN 1 ELSE 0 END) AS priced
       FROM products p
      WHERE p.status = 'published' AND TRIM(COALESCE(p.brand, '')) <> ''
      GROUP BY p.brand, p.category_id`,
  );
  const map = new Map<string, BrandEntry & { perName: Map<string, number> }>();
  for (const r of rows) {
    const slug = brandSlug(r.brand);
    if (!slug) continue;
    const e = map.get(slug) ?? { slug, name: r.brand, names: [], count: 0, priced: 0, byCategory: new Map(), perName: new Map() };
    e.count += Number(r.n);
    e.priced += Number(r.priced);
    e.byCategory.set(r.category_id, (e.byCategory.get(r.category_id) ?? 0) + Number(r.n));
    e.perName.set(r.brand, (e.perName.get(r.brand) ?? 0) + Number(r.n));
    map.set(slug, e);
  }
  return [...map.values()]
    .map(({ perName, ...e }) => {
      const names = [...perName.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
      return { ...e, name: names[0][0], names: names.map((x) => x[0]) };
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }));
}

export async function brandBySlug(slug: string): Promise<BrandEntry | undefined> {
  return (await brandIndex()).find((b) => b.slug === slug);
}

/** A brand page goes in the index once it sells something: a brand with only "no offer yet" products is thin (the
 *  same rule as a category shelf with no priced offer, views/Category.astro). The sitemap can use the same test. */
export const brandIndexable = (b: Pick<BrandEntry, 'priced'>) => b.priced > 0;

/** The brand's published product cards: priced ones first (featured, then lowest price), then the rest by name. */
export async function brandProducts(b: Pick<BrandEntry, 'names'>): Promise<ProductCard[]> {
  if (!b.names.length) return [];
  const ids = await all<{ id: number }>(
    `SELECT id FROM products WHERE status = 'published' AND brand IN (${b.names.map(() => '?').join(',')})`,
    ...b.names,
  );
  const cards = await productCardsByIds(ids.map((r) => r.id));
  return cards.sort((a, c) =>
    Number(c.min_price !== null) - Number(a.min_price !== null)
    || c.featured - a.featured
    || (a.min_price ?? 0) - (c.min_price ?? 0)
    || a.name_sq.localeCompare(c.name_sq, 'sq'));
}
