// Orders as CSV for the accountant (2026-11-30 audit): ?from=YYYY-MM-DD&to=YYYY-MM-DD&status=… (all optional).
// Administrators only; the middleware already hides /admin from visitors who are not signed in. Amounts in lekë, VAT
// included, as stored; the VAT column is the 20% the total contains.
import type { APIRoute } from 'astro';
import { all } from '../../../lib/db';
import { ORDER_STATUSES } from '../../../lib/orders';
import { adminLang } from '../../../lib/admin-panel';
import { isAdmin } from '../../../lib/admin';
import { audit } from '../../../lib/db';
import { csvResponse, toCsv } from '../../../lib/csv';
import { ta } from '../../../i18n/admin';
import type { User } from '../../../lib/auth';

const day = (v: string | null) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);

export const GET: APIRoute = async ({ url, locals, cookies }) => {
  const user = locals.user as User | null;
  if (!user || !isAdmin(user)) return new Response('Not found', { status: 404 });
  const lang = adminLang(cookies);
  const t = ta(lang);
  const sq = lang === 'sq';
  const from = day(url.searchParams.get('from'));
  const to = day(url.searchParams.get('to'));
  const st = url.searchParams.get('status') ?? '';
  const status = (ORDER_STATUSES as readonly string[]).includes(st) ? st : '';
  const where: string[] = [];
  const params: string[] = [];
  if (from) (where.push("date(o.created_at) >= ?"), params.push(from));
  if (to) (where.push("date(o.created_at) <= ?"), params.push(to));
  if (status) (where.push('o.status = ?'), params.push(status));
  const rows = await all<any>(
    `SELECT o.code, o.created_at, o.status, o.payment_method, o.payment_status, o.payment_ref, o.customer_type, o.name, o.company, o.nipt,
            o.phone, o.email, c.name_sq AS city, o.address, o.delivery_method, o.subtotal_all, o.delivery_all, o.total_all, o.vat_all,
            (SELECT COALESCE(SUM(qty), 0) FROM order_items oi WHERE oi.order_id = o.id) AS pieces,
            (SELECT group_concat(oi.qty || ' x ' || oi.product_name, ' | ') FROM order_items oi WHERE oi.order_id = o.id) AS products
       FROM orders o LEFT JOIN cities c ON c.id = o.city_id ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
      ORDER BY o.created_at, o.id`,
    ...params,
  );
  const head = sq
    ? ['Kodi', 'Data', 'Statusi', 'Pagesa', 'Gjendja e pagesës', 'Referenca e pagesës', 'Klienti', 'Emri', 'Kompania', 'NIPT', 'Telefoni', 'Email', 'Qyteti', 'Adresa', 'Dorëzimi', 'Produktet (lekë)', 'Dërgesa (lekë)', 'Gjithsej me TVSH (lekë)', 'TVSH 20% (lekë)', 'Pa TVSH (lekë)', 'Copë', 'Produktet']
    : ['Code', 'Date', 'Status', 'Payment', 'Payment status', 'Payment reference', 'Customer type', 'Name', 'Company', 'NIPT', 'Phone', 'E-mail', 'City', 'Address', 'Delivery', 'Products (ALL)', 'Delivery (ALL)', 'Total incl. VAT (ALL)', 'VAT 20% (ALL)', 'Excl. VAT (ALL)', 'Pieces', 'Products'];
  const body = toCsv(
    head,
    rows.map((o) => [
      o.code, o.created_at, t.status[o.status] ?? o.status, t.payMethod[o.payment_method] ?? o.payment_method, t.payStatus[o.payment_status] ?? o.payment_status, o.payment_ref,
      o.customer_type === 'business' ? (sq ? 'Biznes' : 'Business') : (sq ? 'Individ' : 'Individual'), o.name, o.company, o.nipt, o.phone, o.email, o.city, o.address,
      t.deliveryMethod[o.delivery_method] ?? o.delivery_method, o.subtotal_all, o.delivery_all, o.total_all, o.vat_all, o.total_all - o.vat_all, o.pieces, o.products,
    ]),
  );
  await audit(user.id, 'orders.export', 'order', undefined, `${from ?? ''}..${to ?? ''} ${status}`.trim());
  return csvResponse(body, `porosite-${from ?? 'fillimi'}-${to ?? new Date().toISOString().slice(0, 10)}${status ? `-${status}` : ''}.csv`);
};
