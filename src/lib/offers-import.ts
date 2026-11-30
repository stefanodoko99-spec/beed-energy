// Offers CSV import (2026-11-30 audit): read the file, match each line to an offer by offer_id (or by sku, the
// product's address on the site, when that product has exactly one offer the user may edit), and show what would
// change. Applying writes each change through quickOffer() (lib/admin.ts), so each one is audit-logged, gets a
// price_history row when the price moves, and sends the price alerts it reaches; one more audit row sums it up.
import { all, audit } from './db';
import { isAdmin, quickOffer } from './admin';
import { parseCsv } from './csv';
import type { User } from './auth';

export const IMPORT_MAX_BYTES = 512 * 1024;
const MAX_LINES = 3000;

export type ImportLine = {
  line: number; // line number in the file (the header is line 1)
  key: string; // what the line named: #12 or the sku
  offerId: number | null;
  product: string;
  seller: string;
  oldPrice: number | null;
  oldStock: number | null;
  price: number | null;
  stock: number | null;
  error: 'notFound' | 'ambiguous' | 'price' | 'stock' | 'noKey' | null;
  changed: boolean;
};
export type ImportPlan = { lines: ImportLine[]; headerError: boolean; tooLong: boolean };

const H = {
  id: ['offer_id', 'id', 'oferta', 'offer'],
  sku: ['sku', 'slug', 'kodi'],
  price: ['price_all', 'price', 'cmimi', 'çmimi'],
  stock: ['stock_qty', 'stock', 'stoku'],
};

/** "12 500", "12.500", "12500,00", "12500" → 12500; null when empty; NaN when not a number. */
export function readNumber(raw: string): number | null {
  const s = raw.replace(/^'/, '').replace(/[\s  ]/g, '').replace(/(lek[ëe]?|ALL)$/i, '');
  if (s === '') return null;
  let n: number;
  if (/^\d{1,3}([.,])\d{3}(\1\d{3})*$/.test(s)) n = Number(s.replace(/[.,]/g, ''));
  else if (/^\d+([.,]\d+)?$/.test(s)) n = Number(s.replace(',', '.'));
  else return NaN;
  return Number.isFinite(n) ? n : NaN;
}

export async function planImport(u: User, text: string): Promise<ImportPlan> {
  const rows = parseCsv(text);
  const head = (rows[0] ?? []).map((h) => h.replace(/^'/, '').trim().toLowerCase());
  const col = (names: string[]) => head.findIndex((h) => names.includes(h));
  const ci = { id: col(H.id), sku: col(H.sku), price: col(H.price), stock: col(H.stock) };
  if ((ci.id < 0 && ci.sku < 0) || (ci.price < 0 && ci.stock < 0)) return { lines: [], headerError: true, tooLong: false };

  const scoped = !isAdmin(u);
  const offers = await all<{ id: number; slug: string; brand: string; model: string; seller: string; price_all: number; stock_qty: number }>(
    `SELECT o.id, p.slug, p.brand, p.model, s.name AS seller, o.price_all, o.stock_qty
       FROM offers o JOIN products p ON p.id = o.product_id JOIN sellers s ON s.id = o.seller_id ${scoped ? 'WHERE o.seller_id = ?' : ''}`,
    ...(scoped ? [u.seller_id!] : []),
  );
  const byId = new Map(offers.map((o) => [o.id, o]));
  const bySku = new Map<string, typeof offers>();
  for (const o of offers) bySku.set(o.slug.toLowerCase(), [...(bySku.get(o.slug.toLowerCase()) ?? []), o]);

  const body = rows.slice(1, MAX_LINES + 1);
  const lines: ImportLine[] = body.map((r, i) => {
    const idRaw = ci.id >= 0 ? (r[ci.id] ?? '').replace(/^#/, '') : '';
    const sku = ci.sku >= 0 ? (r[ci.sku] ?? '').replace(/^'/, '').trim().toLowerCase() : '';
    const base: ImportLine = { line: i + 2, key: idRaw ? `#${idRaw}` : sku, offerId: null, product: '', seller: '', oldPrice: null, oldStock: null, price: null, stock: null, error: null, changed: false };
    let o: (typeof offers)[number] | undefined;
    if (idRaw) {
      o = /^\d+$/.test(idRaw) ? byId.get(Number(idRaw)) : undefined;
      if (!o) return { ...base, error: 'notFound' };
    } else if (sku) {
      const hits = bySku.get(sku) ?? [];
      if (hits.length > 1) return { ...base, error: 'ambiguous' };
      o = hits[0];
      if (!o) return { ...base, error: 'notFound' };
    } else return { ...base, error: 'noKey' };
    const line = { ...base, offerId: o.id, product: `${o.brand} ${o.model}`, seller: o.seller, oldPrice: o.price_all, oldStock: o.stock_qty };
    const p = ci.price >= 0 ? readNumber(r[ci.price] ?? '') : null;
    const s = ci.stock >= 0 ? readNumber(r[ci.stock] ?? '') : null;
    if (p !== null && (Number.isNaN(p) || Math.round(p) <= 0)) return { ...line, error: 'price' };
    if (s !== null && (Number.isNaN(s) || !Number.isInteger(s) || s < 0)) return { ...line, error: 'stock' };
    const price = p === null ? o.price_all : Math.round(p);
    const stock = s === null ? o.stock_qty : s;
    return { ...line, price, stock, changed: price !== o.price_all || stock !== o.stock_qty };
  });
  return { lines, headerError: false, tooLong: rows.length - 1 > MAX_LINES };
}

/** Applies the changed, valid lines (the last line wins when one offer appears twice). Returns how many were saved. */
export async function applyImport(u: User, text: string): Promise<{ saved: number; failed: number }> {
  const plan = await planImport(u, text);
  const last = new Map<number, ImportLine>();
  for (const l of plan.lines) if (!l.error && l.changed && l.offerId) last.set(l.offerId, l);
  let saved = 0;
  let failed = 0;
  for (const l of last.values()) {
    if (await quickOffer(u, l.offerId!, l.price!, l.stock!)) saved++;
    else failed++;
  }
  await audit(u.id, 'offers.import', 'offer', undefined, `${saved} saved, ${failed} failed`);
  return { saved, failed };
}
