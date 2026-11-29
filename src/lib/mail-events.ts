// What the site e-mails, and when (lib/mail.ts sends and logs; lib/mail-templates.ts builds each message). Customers
// get one message per event in the language they used on the site; the shop gets its own notice for each new order,
// quote request, reply, message, application, review and refund case. Each function loads what it needs from the
// database, so a caller only passes ids, and every send is deduplicated where an event could repeat.
//   Order:   placed (customer + shop; card orders once paid) · confirmed · processing · shipped/ready to collect ·
//            delivered (with the review invite) · cancelled · paid · paid after cancellation (refund)
//   Quotes:  received (customer + shop) · answered (customer) · the customer replied (shop)
//   Other:   contact message, seller application (shop + a fixed receipt), review (shop) · price alert saved and
//            price alert reached (customer, automatic when a price drops)
import { all, get, run } from './db';
import { alreadySent, notify, send, shopAddress, validAddress } from './mail';
import { href } from './i18n';
import { bankDetails } from './checkout-view';
import {
  L, origin, type OrderMail, type QuoteMail,
  tplAlertDue, tplAlertSaved, tplApplicationReceipt, tplContactReceipt, tplOrderPaid, tplOrderPlaced, tplOrderRefund,
  tplOrderStatus, tplQuoteAnswer, tplQuoteReceived, tplShopApplication, tplShopContact, tplShopOrder, tplShopQuote,
  tplShopQuoteReply, tplShopRefund, tplShopReview, tplTest,
} from './mail-templates';

// ---------------------------------------------------------------- orders

async function orderData(orderId: number): Promise<{ o: OrderMail & { lang: string; status: string }; lang: ReturnType<typeof L>; cityShop: string | null } | null> {
  const r = await get<any>('SELECT o.*, c.name_sq AS city_sq, c.name_en AS city_en FROM orders o LEFT JOIN cities c ON c.id = o.city_id WHERE o.id = ?', orderId);
  if (!r) return null;
  const items = await all<{ product_name: string; qty: number; line_total_all: number }>('SELECT product_name, qty, line_total_all FROM order_items WHERE order_id = ? ORDER BY id', orderId);
  const lang = L(r.lang);
  return {
    lang,
    cityShop: r.city_sq,
    o: {
      id: r.id, code: r.code, name: r.name, phone: r.phone, email: r.email, city: lang === 'sq' ? r.city_sq : r.city_en, address: r.address, notes: r.notes,
      delivery_method: r.delivery_method, payment_method: r.payment_method, subtotal_all: r.subtotal_all, delivery_all: r.delivery_all, total_all: r.total_all,
      status: r.status, lang: r.lang, items, link: origin() + href(lang, 'order', { code: r.code }, { k: r.token }),
    },
  };
}

/** A new order: the customer's receipt (with bank details for a transfer) and the shop's notice. */
export function orderPlaced(orderId: number) {
  notify(async () => {
    const d = await orderData(orderId);
    if (!d) return;
    const { o, lang, cityShop } = d;
    const ref = `order:${o.id}`;
    if (validAddress(o.email) && !(await alreadySent('order-placed', ref))) {
      await send({ to: o.email, ...(await tplOrderPlaced(lang, o, o.payment_method === 'bank' ? await bankDetails() : null)), kind: 'order-placed', ref });
    }
    const shop = await shopAddress();
    if (shop && !(await alreadySent('shop-order', ref))) {
      await send({ to: shop, ...(await tplShopOrder({ ...o, city: cityShop })), kind: 'shop-order', ref, replyTo: validAddress(o.email) ? o.email : undefined });
    }
  });
}

/** A status change made in the panel (or by the system), with the note for the customer if there is one. */
export function orderStatusChanged(orderId: number, status: string, note?: string | null) {
  notify(async () => {
    const d = await orderData(orderId);
    if (!d || !validAddress(d.o.email)) return;
    const ref = `order:${d.o.id}:${status}`;
    if (await alreadySent('order-status', ref)) return;
    const m = await tplOrderStatus(d.lang, d.o, status, note ?? null);
    if (m) await send({ to: d.o.email, ...m, kind: 'order-status', ref });
  });
}

/** Payment received (card, or a transfer marked paid in the panel). */
export function orderPaid(orderId: number) {
  notify(async () => {
    const d = await orderData(orderId);
    if (!d || !validAddress(d.o.email) || d.o.status === 'cancelled') return;
    const ref = `order:${d.o.id}`;
    if (await alreadySent('order-paid', ref)) return;
    await send({ to: d.o.email, ...(await tplOrderPaid(d.lang, d.o)), kind: 'order-paid', ref });
  });
}

/** A payment arrived for an order that was already cancelled (e.g. a late card payment after the timeout): the shop
 *  must refund it, and the customer is told so. Once per payment reference. */
export function paidAfterCancel(orderId: number, payRef: string) {
  notify(async () => {
    const d = await orderData(orderId);
    if (!d) return;
    const key = `order:${d.o.id}:${payRef}`;
    const shop = await shopAddress();
    if (shop && !(await alreadySent('shop-refund', key))) await send({ to: shop, ...(await tplShopRefund(d.o, payRef)), kind: 'shop-refund', ref: key });
    if (validAddress(d.o.email) && !(await alreadySent('order-refund', key))) await send({ to: d.o.email, ...(await tplOrderRefund(d.lang, d.o)), kind: 'order-refund', ref: key });
  });
}

// ---------------------------------------------------------------- quote requests

async function quoteData(quoteId: number): Promise<{ q: QuoteMail; lang: ReturnType<typeof L>; cityShop: string | null } | null> {
  const r = await get<any>('SELECT q.*, c.name_sq AS city_sq, c.name_en AS city_en FROM quote_requests q LEFT JOIN cities c ON c.id = q.city_id WHERE q.id = ?', quoteId);
  if (!r) return null;
  const lang = L(r.lang);
  return {
    lang,
    cityShop: r.city_sq,
    q: { id: r.id, code: r.code, name: r.name, phone: r.phone, email: r.email, city: lang === 'sq' ? r.city_sq : r.city_en, project_type: r.project_type, budget_all: r.budget_all, details: r.details, link: origin() + href(lang, 'quoteThread', { code: r.code }, { k: r.token }) },
  };
}

/** A new quote request: a receipt to the customer and a notice to the shop. */
export function quoteReceived(quoteId: number) {
  notify(async () => {
    const d = await quoteData(quoteId);
    if (!d) return;
    const ref = `quote:${d.q.id}`;
    if (validAddress(d.q.email) && !(await alreadySent('quote-received', ref))) await send({ to: d.q.email, ...(await tplQuoteReceived(d.lang, d.q)), kind: 'quote-received', ref });
    const shop = await shopAddress();
    if (shop && !(await alreadySent('shop-quote', ref))) await send({ to: shop, ...(await tplShopQuote({ ...d.q, city: d.cityShop })), kind: 'shop-quote', ref, replyTo: validAddress(d.q.email) ? d.q.email : undefined });
  });
}

/** The shop answered a quote request in the panel. */
export function quoteAnswered(quoteId: number, body: string, priceAll: number | null) {
  notify(async () => {
    const d = await quoteData(quoteId);
    if (!d || !validAddress(d.q.email)) return;
    await send({ to: d.q.email, ...(await tplQuoteAnswer(d.lang, d.q, body, priceAll)), kind: 'quote-answer', ref: `quote:${d.q.id}` });
  });
}

/** The customer wrote again in a quote thread: tell the shop. */
export function quoteBuyerReplied(quoteId: number, body: string) {
  notify(async () => {
    const d = await quoteData(quoteId);
    const shop = await shopAddress();
    if (!d || !shop) return;
    await send({ to: shop, ...(await tplShopQuoteReply(d.q, body)), kind: 'shop-quote-reply', ref: `quote:${d.q.id}`, replyTo: validAddress(d.q.email) ? d.q.email : undefined });
  });
}

// ---------------------------------------------------------------- contact, applications, reviews

/** A message from the contact page: the shop's notice, and a fixed receipt to the sender. */
export function contactReceived(m: { name: string; email: string | null; phone?: string | null; topic: string; body: string; lang: string }) {
  notify(async () => {
    const shop = await shopAddress();
    if (shop) await send({ to: shop, ...(await tplShopContact(m)), kind: 'shop-contact', replyTo: m.email ?? undefined });
    if (validAddress(m.email)) await send({ to: m.email, ...(await tplContactReceipt(L(m.lang))), kind: 'contact-receipt' });
  });
}

/** A company applied to sell: the shop's notice and a fixed receipt to the applicant. */
export function applicationReceived(a: { company: string; contact_name: string; email: string; phone?: string | null; lang?: string }) {
  notify(async () => {
    const shop = await shopAddress();
    if (shop) await send({ to: shop, ...(await tplShopApplication(a)), kind: 'shop-application', replyTo: a.email });
    if (validAddress(a.email)) await send({ to: a.email, ...(await tplApplicationReceipt(L(a.lang))), kind: 'application-receipt' });
  });
}

/** A buyer left a review: the shop approves it in the panel. */
export function reviewSubmitted(productName: string, rating: number) {
  notify(async () => {
    const shop = await shopAddress();
    if (shop) await send({ to: shop, ...(await tplShopReview(productName, rating)), kind: 'shop-review' });
  });
}

// ---------------------------------------------------------------- price alerts

/** A new price alert: tell the customer what will happen. */
export function priceAlertSaved(productId: number, email: string, target: number, lang: string) {
  notify(async () => {
    const p = await get<{ slug: string; name_sq: string; name_en: string }>('SELECT slug, name_sq, name_en FROM products WHERE id = ?', productId);
    if (!p || !validAddress(email)) return;
    const l = L(lang);
    await send({ to: email, ...(await tplAlertSaved(l, l === 'sq' ? p.name_sq : p.name_en, p.slug, target)), kind: 'alert-saved', ref: `product:${productId}` });
  });
}

/** Sends every alert on this product (or all) whose target the lowest live price has now reached, once each. Called
 *  after a price or stock change in the panel, and from Admin → E-mails. Runs after the response. */
export function sendDueAlerts(productId?: number) {
  notify(async () => {
    const due = await all<{ id: number; email: string; target_all: number; lang: string; slug: string; name_sq: string; name_en: string; now_all: number | null }>(
      `SELECT a.id, a.email, a.target_all, a.lang, p.slug, p.name_sq, p.name_en,
              (SELECT MIN(o.price_all) FROM offers o JOIN sellers s ON s.id = o.seller_id WHERE o.product_id = a.product_id AND o.active = 1 AND o.stock_qty > 0 AND s.status = 'active') AS now_all
         FROM price_alerts a JOIN products p ON p.id = a.product_id
        WHERE a.notified_at IS NULL ${productId ? 'AND a.product_id = ?' : ''}`,
      ...(productId ? [productId] : []),
    );
    for (const a of due) {
      if (a.now_all === null || a.now_all > a.target_all || !validAddress(a.email)) continue;
      // claim it first, so two jobs running at once never send the same alert twice
      const claimed = await run("UPDATE price_alerts SET notified_at = datetime('now') WHERE id = ? AND notified_at IS NULL", a.id);
      if (claimed.changes !== 1) continue;
      const l = L(a.lang);
      const status = await send({ to: a.email, ...(await tplAlertDue(l, l === 'sq' ? a.name_sq : a.name_en, a.slug, a.now_all, a.target_all)), kind: 'alert-due', ref: `alert:${a.id}` });
      if (status !== 'sent') await run('UPDATE price_alerts SET notified_at = NULL WHERE id = ?', a.id); // try again next time
    }
  });
}

// ---------------------------------------------------------------- admin test

/** The "send a test e-mail" button in Admin → E-mails. Awaited, so the page can say whether it worked. */
export async function sendTest(to: string): Promise<'sent' | 'failed' | 'skipped'> {
  return await send({ to, ...(await tplTest()), kind: 'test' });
}
