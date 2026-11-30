// When the site e-mails (lib/mail.ts sends and logs; lib/mail-templates.ts builds each message). Six kinds since
// 2026-11-29 ("make them less type and more compact"): the customer gets an order confirmation, an order update for each
// later change (confirmed, shipped or ready to collect, delivered, paid, cancelled, refund; "processing" sends
// nothing), the answer to a quote request and a price drop; the shop gets a new-order e-mail and a notice for
// everything else. No more automatic receipts for contact messages, applications, quote requests or saved alerts: the
// site shows those on screen. Each function loads what it needs, so a caller passes ids; repeatable events are
// deduplicated through the e-mail log.
import { all, get, run } from './db';
import { alreadySent, notify, send, shopAddress, validAddress } from './mail';
import { href } from './i18n';
import { bankDetails } from './checkout-view';
import { ANY_PRICE_TARGET, tplPricedNow, tplShopBankMissing } from './mail-templates';
import { alertCancelUrl, listUnsubscribeHeaders } from './mail-links';
import { L, eventForStatus, origin, type OrderEvent, type OrderMail, type QuoteMail, tplAlertDue, tplNewsletterConfirm, tplOrderPlaced, tplOrderUpdate, tplQuoteAnswer, tplShopNotice, tplShopOrder, tplTest } from './mail-templates';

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

export async function sendUpdate(orderId: number, ev: OrderEvent, note: string | null, key: string) {
  const d = await orderData(orderId);
  if (!d || !validAddress(d.o.email)) return;
  if (ev === 'paid' && d.o.status === 'cancelled') return;
  const ref = `order:${d.o.id}:${key}`;
  if (await alreadySent('order-update', ref)) return;
  await send({ to: d.o.email, ...(await tplOrderUpdate(d.lang, d.o, ev, note)), kind: 'order-update', ref });
}

/** A status change made in the panel (or by the system), with the note for the customer if there is one. */
export function orderStatusChanged(orderId: number, status: string, note?: string | null) {
  const ev = eventForStatus(status, note);
  if (ev) notify(() => sendUpdate(orderId, ev, ev === 'timeout' ? null : note ?? null, status));
}

/** Payment received (card, or a transfer marked paid in the panel). */
export function orderPaid(orderId: number) {
  notify(() => sendUpdate(orderId, 'paid', null, 'paid'));
}

/** A payment arrived for an order that was already cancelled (e.g. a late card payment after the timeout): the shop
 *  must refund it, and the customer is told so. Once per payment reference. */
export function paidAfterCancel(orderId: number, payRef: string) {
  notify(async () => {
    const d = await orderData(orderId);
    if (!d) return;
    const key = `order:${d.o.id}:${payRef}`;
    const shop = await shopAddress();
    if (shop && !(await alreadySent('shop-notice', `refund:${key}`))) await send({ to: shop, ...(await tplShopNotice({ kind: 'refund', o: d.o, payRef })), kind: 'shop-notice', ref: `refund:${key}` });
    await sendUpdate(orderId, 'refund', null, `refund:${payRef}`);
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

/** A new quote request: a notice to the shop (the customer sees the confirmation and the request's page on screen). */
export function quoteReceived(quoteId: number) {
  notify(async () => {
    const d = await quoteData(quoteId);
    const shop = await shopAddress();
    if (!d || !shop) return;
    const ref = `quote:${d.q.id}`;
    if (await alreadySent('shop-notice', ref)) return;
    await send({ to: shop, ...(await tplShopNotice({ kind: 'quote', q: { ...d.q, city: d.cityShop } })), kind: 'shop-notice', ref, replyTo: validAddress(d.q.email) ? d.q.email : undefined });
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
    await send({ to: shop, ...(await tplShopNotice({ kind: 'quote-reply', q: d.q, body })), kind: 'shop-notice', ref: `quote-reply:${d.q.id}`, replyTo: validAddress(d.q.email) ? d.q.email : undefined });
  });
}

// ---------------------------------------------------------------- contact, applications, reviews

/** A message from the contact page: a notice to the shop, which can answer by replying to it. */
export function contactReceived(m: { name: string; email: string | null; phone?: string | null; topic: string; body: string; lang: string }) {
  notify(async () => {
    const shop = await shopAddress();
    if (shop) await send({ to: shop, ...(await tplShopNotice({ kind: 'contact', m })), kind: 'shop-notice', ref: 'contact', replyTo: validAddress(m.email) ? m.email : undefined });
  });
}

/** A company applied to sell: a notice to the shop. */
export function applicationReceived(a: { company: string; contact_name: string; email: string; phone?: string | null; lang?: string }) {
  notify(async () => {
    const shop = await shopAddress();
    if (shop) await send({ to: shop, ...(await tplShopNotice({ kind: 'application', a })), kind: 'shop-notice', ref: 'application', replyTo: validAddress(a.email) ? a.email : undefined });
  });
}

/** A buyer left a review: the shop approves it in the panel. */
export function reviewSubmitted(productName: string, rating: number) {
  notify(async () => {
    const shop = await shopAddress();
    if (shop) await send({ to: shop, ...(await tplShopNotice({ kind: 'review', product: productName, rating })), kind: 'shop-notice', ref: 'review' });
  });
}

// ---------------------------------------------------------------- price alerts

/** The newsletter's double opt-in e-mail (lib/newsletter.ts). Capped per address in lib/mail.ts like every e-mail to an
 *  address nobody has confirmed yet. */
export function newsletterConfirm(subscriberId: number) {
  notify(async () => {
    const s = await get<{ email: string; lang: string; token: string; status: string }>('SELECT email, lang, token, status FROM newsletter_subscribers WHERE id = ?', subscriberId);
    if (!s || s.status !== 'pending' || !validAddress(s.email)) return;
    await send({ to: s.email, ...(await tplNewsletterConfirm(L(s.lang), s.token)), kind: 'newsletter-confirm', ref: `newsletter:${subscriberId}` });
  });
}

/** A new price alert: no e-mail (the product page confirms it on screen); kept so callers need not change. */
export function priceAlertSaved(_productId: number, _email: string, _target: number, _lang: string) {}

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
      // the sweep retries a failed alert every few minutes: give up for the day after 3 failures
      if (((await get<{ n: number }>("SELECT COUNT(*) AS n FROM email_log WHERE kind = 'alert-due' AND ref = ? AND status = 'failed' AND created_at >= datetime('now', '-1 day')", `alert:${a.id}`))?.n ?? 0) >= 3) continue;
      // claim it first, so two jobs running at once never send the same alert twice
      const claimed = await run("UPDATE price_alerts SET notified_at = datetime('now') WHERE id = ? AND notified_at IS NULL", a.id);
      if (claimed.changes !== 1) continue;
      const l = L(a.lang);
      const name = l === 'sq' ? a.name_sq : a.name_en;
      const cancel = await alertCancelUrl(a.id, a.email, l);
      const built = a.target_all >= ANY_PRICE_TARGET ? await tplPricedNow(l, name, a.slug, a.now_all, cancel) : await tplAlertDue(l, name, a.slug, a.now_all, a.target_all, cancel);
      const status = await send({ to: a.email, ...built, kind: 'alert-due', ref: `alert:${a.id}`, headers: listUnsubscribeHeaders(cancel) });
      if (status !== 'sent') await run('UPDATE price_alerts SET notified_at = NULL WHERE id = ?', a.id); // try again next time
    }
  });
}

// ---------------------------------------------------------------- admin test

/** The "send a test e-mail" button in Admin → E-mails. Awaited, so the page can say whether it worked. */
export async function sendTest(to: string): Promise<'sent' | 'failed' | 'skipped'> {
  return await send({ to, ...(await tplTest()), kind: 'test' });
}

// ---------------------------------------------------------------- bank details missing (shop lane, 2026-11-30)

/** A bank-transfer order while Settings → Bank has no IBAN: tell the shop to send the account details by hand. Once per
 *  order; nothing when an IBAN is set or the order is paid another way. */
export function bankDetailsMissing(orderId: number) {
  notify(async () => {
    if (await bankDetails()) return;
    const d = await orderData(orderId);
    if (!d || d.o.payment_method !== 'bank') return;
    const shop = await shopAddress();
    const ref = `bank-missing:order:${d.o.id}`;
    if (!shop || (await alreadySent('shop-notice', ref))) return;
    await send({ to: shop, ...(await tplShopBankMissing({ ...d.o, city: d.cityShop })), kind: 'shop-notice', ref, replyTo: validAddress(d.o.email) ? d.o.email : undefined });
  });
}
