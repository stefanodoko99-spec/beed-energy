// Offers (prices and stock) as CSV (2026-11-30 audit). The same file comes back through Admin → Offers → Import:
// change price_all and stock_qty in Excel, keep offer_id (or sku, the product's address on the site), save as CSV.
// Sellers get only their own offers.
import type { APIRoute } from 'astro';
import { all, audit } from '../../../lib/db';
import { isAdmin } from '../../../lib/admin';
import { OFFER_CSV_HEAD, csvResponse, toCsv } from '../../../lib/csv';
import type { User } from '../../../lib/auth';

export const GET: APIRoute = async ({ locals }) => {
  const user = locals.user as User | null;
  if (!user || (!isAdmin(user) && !user.seller_id)) return new Response('Not found', { status: 404 });
  const scoped = !isAdmin(user);
  const rows = await all<any>(
    `SELECT o.id, p.slug, p.brand, p.model, s.name AS seller, o.price_all, o.stock_qty, o.active
       FROM offers o JOIN products p ON p.id = o.product_id JOIN sellers s ON s.id = o.seller_id
      ${scoped ? 'WHERE o.seller_id = ?' : ''} ORDER BY p.brand, p.model, s.name`,
    ...(scoped ? [user.seller_id!] : []),
  );
  await audit(user.id, 'offers.export', 'offer', undefined, String(rows.length));
  return csvResponse(toCsv(OFFER_CSV_HEAD, rows.map((r) => [r.id, r.slug, r.brand, r.model, r.seller, r.price_all, r.stock_qty, r.active])), `ofertat-${new Date().toISOString().slice(0, 10)}.csv`);
};
