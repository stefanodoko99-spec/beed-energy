// What the site e-mails, and when (lib/mail.ts sends and logs). Customers get one message per event in the language
// they used on the site; the shop gets its own notice for each new order, quote request, message, application and
// review. Each function reads what it needs from the database, so a caller only passes ids. Plain text plus a simple
// HTML version; every value from a customer is escaped.
//   Order:   placed (customer + shop) · confirmed · processing · shipped · delivered (with the review invite) ·
//            cancelled · paid
//   Quotes:  received (customer + shop) · answered (customer)
//   Other:   contact message, seller application, review (shop + a receipt to the sender where there is one) ·
//            price alert saved (customer) · price alert reached (customer, automatic when a price drops)
import { all, get, run } from './db';
import { alreadySent, notify, send, shopAddress, validAddress } from './mail';
import { configuredOrigin } from './origin';
import { href, type Lang } from './i18n';
import { lekLong } from './money';
import { bankDetails } from './checkout-view';
import { contactSettings } from './pages-db';
import { tp } from '../i18n/pages';

const L = (v: string | null | undefined): Lang => (v === 'en' ? 'en' : 'sq');
const origin = () => configuredOrigin() ?? 'https://beedenergy.com';
const esc = (s: unknown) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ---------------------------------------------------------------- layout

type Block = { p?: string; rows?: [string, string][]; items?: { name: string; qty: number; total: string }[]; button?: { label: string; href: string }; note?: string; quote?: string };

async function footer(lang: Lang, forCustomer: boolean): Promise<string[]> {
  const c = await contactSettings();
  const contact = [c.email, c.phone].filter(Boolean).join(' · ');
  const base = lang === 'sq' ? ['BeeD Energy · BeeD Consulting sh.p.k. · NIPT M41722050A · Tiranë', contact || 'info@beedenergy.com'] : ['BeeD Energy · BeeD Consulting sh.p.k. · NIPT M41722050A · Tirana', contact || 'info@beedenergy.com'];
  if (!forCustomer) return base;
  return [...base, lang === 'sq' ? 'Ky email ju dërgohet sepse bëtë një porosi, një kërkesë ose regjistruat një njoftim çmimi në beedenergy.com.' : 'You are receiving this e-mail because you placed an order, made a request or set a price alert on beedenergy.com.'];
}

/** A name typed into a public form, safe to repeat to an address nobody confirmed: short, and never a link. */
const safeName = (n: string | null | undefined) => {
  const v = String(n ?? '').replace(/\s+/g, ' ').trim();
  return !v || v.length > 40 || /[:/@]|www|\.[a-z]{2,}/i.test(v) ? '' : v;
};

async function compose(lang: Lang, heading: string, blocks: Block[], forCustomer = true): Promise<{ text: string; html: string }> {
  const foot = await footer(lang, forCustomer);
  const text: string[] = [heading, ''];
  const html: string[] = [];
  for (const b of blocks) {
    if (b.p) { text.push(b.p, ''); html.push(`<p style="margin:0 0 16px;font-size:16px;line-height:1.55;color:#18221f">${esc(b.p)}</p>`); }
    if (b.quote) { text.push(b.quote.split('\n').map((l) => `> ${l}`).join('\n'), ''); html.push(`<blockquote style="margin:0 0 16px;padding:12px 16px;border-left:4px solid #ece44c;background:#e8ede9;font-size:15px;line-height:1.5;color:#18221f;white-space:pre-wrap">${esc(b.quote)}</blockquote>`); }
    if (b.rows?.length) {
      for (const [k, v] of b.rows) text.push(`${k}: ${v}`);
      text.push('');
      html.push(`<table role="presentation" style="width:100%;border-collapse:collapse;margin:0 0 16px;font-size:15px">${b.rows.map(([k, v]) => `<tr><td style="padding:6px 0;color:#45524d;width:40%;vertical-align:top">${esc(k)}</td><td style="padding:6px 0;color:#18221f;font-weight:600">${esc(v)}</td></tr>`).join('')}</table>`);
    }
    if (b.items?.length) {
      for (const it of b.items) text.push(`- ${it.qty} × ${it.name}: ${it.total}`);
      text.push('');
      html.push(`<table role="presentation" style="width:100%;border-collapse:collapse;margin:0 0 16px;font-size:15px">${b.items.map((it) => `<tr><td style="padding:8px 0;border-top:1px solid #d2dbd5;color:#18221f">${it.qty} × ${esc(it.name)}</td><td style="padding:8px 0;border-top:1px solid #d2dbd5;text-align:right;white-space:nowrap;color:#18221f">${esc(it.total)}</td></tr>`).join('')}</table>`);
    }
    if (b.button) { text.push(`${b.button.label}: ${b.button.href}`, ''); html.push(`<p style="margin:8px 0 24px"><a href="${esc(b.button.href)}" style="display:inline-block;padding:13px 22px;border-radius:999px;background:#33423e;color:#ece44c;font-weight:600;text-decoration:none;font-size:15px">${esc(b.button.label)}</a></p>`); }
    if (b.note) { text.push(b.note, ''); html.push(`<p style="margin:0 0 16px;font-size:14px;line-height:1.5;color:#45524d">${esc(b.note)}</p>`); }
  }
  text.push('--', ...foot);
  const page = `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(heading)}</title></head>
<body style="margin:0;padding:0;background:#e8ede9;font-family:Helvetica,Arial,sans-serif">
<table role="presentation" style="width:100%;border-collapse:collapse;background:#e8ede9"><tr><td style="padding:24px 12px">
<table role="presentation" style="width:100%;max-width:560px;margin:0 auto;border-collapse:collapse">
<tr><td style="padding:0 0 16px"><span style="display:inline-block;padding:4px 10px;border-radius:6px;background:#ece44c;color:#18221f;font-weight:700;font-size:18px">BeeD</span> <span style="font-size:18px;color:#18221f">Energy</span></td></tr>
<tr><td style="background:#ffffff;border-radius:18px;padding:28px 24px">
<h1 style="margin:0 0 18px;font-size:22px;line-height:1.25;color:#18221f">${esc(heading)}</h1>
${html.join('\n')}
</td></tr>
<tr><td style="padding:16px 8px;font-size:12px;line-height:1.5;color:#45524d">${foot.map(esc).join('<br>')}</td></tr>
</table></td></tr></table></body></html>`;
  return { text: text.join('\n'), html: page };
}

/** The shop's own notices: in Albanian, without the customer line in the footer. */
const composeShop = (subject: string, blocks: Block[]) => compose('sq', subject, blocks, false);

// ---------------------------------------------------------------- orders

/** Pickup orders: "ready to collect" instead of "on its way". */
const PICKUP: Record<Lang, Record<string, [string, string]>> = {
  sq: {
    confirmed: ['Porosia juaj u konfirmua', 'E kemi konfirmuar porosinë tuaj. Do t’ju njoftojmë kur të jetë gati për t’u tërhequr.'],
    shipped: ['Porosia juaj është gati për t’u tërhequr', 'Porosia juaj është gati. Mund ta tërhiqni te BeeD Energy në orarin e punës.'],
    delivered: ['Porosia juaj u tërhoq', 'Porosia juaj u tërhoq. Faleminderit që zgjodhët BeeD Energy.'],
  },
  en: {
    confirmed: ['Your order is confirmed', 'We have confirmed your order. We will tell you when it is ready to collect.'],
    shipped: ['Your order is ready to collect', 'Your order is ready. You can collect it from BeeD Energy during working hours.'],
    delivered: ['Your order was collected', 'Your order was collected. Thank you for choosing BeeD Energy.'],
  },
};
const TIMEOUT: Record<Lang, string> = {
  sq: 'Pagesa me kartë nuk u krye brenda kohës, prandaj porosia u anulua automatikisht dhe nuk ju është tërhequr asnjë shumë. Nëse i doni ende produktet, mund të bëni një porosi të re.',
  en: 'The card payment was not completed in time, so the order was cancelled automatically and nothing was charged. If you still want the products, you can place a new order.',
};

const STATUS: Record<Lang, Record<string, [string, string]>> = {
  sq: {
    confirmed: ['Porosia juaj u konfirmua', 'E kemi konfirmuar porosinë tuaj dhe po e përgatisim. Do t’ju njoftojmë kur të niset.'],
    processing: ['Porosia juaj po përgatitet', 'Po e përgatisim porosinë tuaj për dërgim.'],
    shipped: ['Porosia juaj u nis', 'Porosia juaj është nisur dhe është në rrugë drejt jush.'],
    delivered: ['Porosia juaj u dorëzua', 'Porosia juaj u dorëzua. Faleminderit që zgjodhët BeeD Energy.'],
    cancelled: ['Porosia juaj u anulua', 'Porosia juaj u anulua. Nëse e keni paguar tashmë, do t’ju kontaktojmë për kthimin e pagesës.'],
  },
  en: {
    confirmed: ['Your order is confirmed', 'We have confirmed your order and are preparing it. We will tell you when it ships.'],
    processing: ['Your order is being prepared', 'We are preparing your order for shipping.'],
    shipped: ['Your order has shipped', 'Your order has left us and is on its way to you.'],
    delivered: ['Your order was delivered', 'Your order was delivered. Thank you for choosing BeeD Energy.'],
    cancelled: ['Your order was cancelled', 'Your order was cancelled. If you have already paid, we will contact you about the refund.'],
  },
};
const PAY: Record<Lang, Record<string, string>> = {
  sq: { cod: 'Pagesë në dorëzim', bank: 'Transfertë bankare', card: 'Pagesë me kartë' },
  en: { cod: 'Cash on delivery', bank: 'Bank transfer', card: 'Card payment' },
};

async function orderData(orderId: number) {
  const o = await get<any>('SELECT o.*, c.name_sq AS city_sq, c.name_en AS city_en FROM orders o LEFT JOIN cities c ON c.id = o.city_id WHERE o.id = ?', orderId);
  if (!o) return null;
  const items = await all<{ product_name: string; qty: number; line_total_all: number }>('SELECT product_name, qty, line_total_all FROM order_items WHERE order_id = ? ORDER BY id', orderId);
  const lang = L(o.lang);
  const link = origin() + href(lang, 'order', { code: o.code }, { k: o.token });
  return { o, items, lang, link };
}

const orderItems = (items: { product_name: string; qty: number; line_total_all: number }[], lang: Lang) => items.map((i) => ({ name: i.product_name, qty: i.qty, total: lekLong(i.line_total_all, lang) }));

/** A new order: the customer's receipt (with bank details for a transfer) and the shop's notice. */
export function orderPlaced(orderId: number) {
  notify(async () => {
    const d = await orderData(orderId);
    if (!d) return;
    const { o, items, lang, link } = d;
    const ref = `order:${o.id}`;
    const sq = lang === 'sq';
    const totals: [string, string][] = [
      [sq ? 'Kodi i porosisë' : 'Order code', o.code],
      [sq ? 'Produktet' : 'Products', lekLong(o.subtotal_all, lang)],
      [sq ? 'Dërgesa' : 'Delivery', o.delivery_method === 'pickup' ? (sq ? 'Tërheqje te shitësi' : 'Collect from the seller') : lekLong(o.delivery_all, lang)],
      [sq ? 'Gjithsej me TVSH' : 'Total incl. VAT', lekLong(o.total_all, lang)],
      [sq ? 'Pagesa' : 'Payment', PAY[lang][o.payment_method] ?? o.payment_method],
    ];
    if (validAddress(o.email) && !(await alreadySent('order-placed', ref))) {
      const blocks: Block[] = [
        { p: sq ? `Faleminderit${safeName(o.name) ? `, ${safeName(o.name)}` : ''}. E morëm porosinë tuaj dhe do ta kontrollojmë së shpejti. Do t’ju shkruajmë sa herë që ndryshon gjendja e saj.` : `Thank you${safeName(o.name) ? `, ${safeName(o.name)}` : ''}. We have received your order and will check it shortly. We will e-mail you whenever its status changes.` },
        { items: orderItems(items, lang) },
        { rows: totals },
      ];
      if (o.payment_method === 'bank') {
        const b = await bankDetails();
        if (b) blocks.push({ p: sq ? 'Për pagesën me transfertë, përdorni këto të dhëna dhe shkruani kodin e porosisë si përshkrim:' : 'To pay by bank transfer, use these details and write the order code as the reference:', rows: [[sq ? 'Përfituesi' : 'Beneficiary', b.beneficiary ?? ''], [sq ? 'Banka' : 'Bank', b.bank ?? ''], ['IBAN', b.iban ?? ''], ['SWIFT', b.swift ?? ''], [sq ? 'Përshkrimi' : 'Reference', o.code]].filter(([, v]) => v) as [string, string][] });
      }
      blocks.push({ button: { label: sq ? 'Shikoni porosinë' : 'View your order', href: link } });
      blocks.push({ note: sq ? 'Ruajeni këtë email: lidhja e mësipërme hap porosinë tuaj pa fjalëkalim.' : 'Keep this e-mail: the link above opens your order without a password.' });
      const subject = sq ? `Porosia ${o.code} u mor` : `Order ${o.code} received`;
      await send({ to: o.email, subject, ...(await compose(lang, subject, blocks)), kind: 'order-placed', ref });
    }
    const shop = await shopAddress();
    if (shop && !(await alreadySent('shop-order', ref))) {
      const subject = `Porosi e re ${o.code} · ${lekLong(o.total_all, 'sq')}`;
      const body = await composeShop(subject, [
        { rows: [['Klienti', o.name], ['Telefoni', o.phone ?? ''], ['Email', o.email ?? '—'], ['Qyteti', o.city_sq ?? ''], ['Adresa', o.address ?? ''], ['Pagesa', PAY.sq[o.payment_method] ?? o.payment_method], ['Gjithsej', lekLong(o.total_all, 'sq')]] },
        { items: orderItems(items, 'sq') },
        ...(o.notes ? [{ quote: String(o.notes) }] : []),
        { button: { label: 'Hapeni në panel', href: `${origin()}/admin/orders/${o.id}` } },
      ]);
      await send({ to: shop, subject, ...body, kind: 'shop-order', ref, replyTo: validAddress(o.email) ? o.email : undefined });
    }
  });
}

/** A status change made in the panel (or by the system), with the note for the customer if there is one. */
export function orderStatusChanged(orderId: number, status: string, note?: string | null) {
  notify(async () => {
    const d = await orderData(orderId);
    if (!d || !validAddress(d.o.email)) return;
    const { o, lang, link, items } = d;
    const timeout = status === 'cancelled' && !!note && /^payment timeout$/i.test(note);
    const s = (o.delivery_method === 'pickup' ? PICKUP[lang][status] : undefined) ?? STATUS[lang][status];
    if (!s) return;
    const ref = `order:${o.id}:${status}`;
    if (await alreadySent('order-status', ref)) return;
    const sq = lang === 'sq';
    const greet = safeName(o.name);
    const blocks: Block[] = [{ p: `${sq ? 'Përshëndetje' : 'Hello'}${greet ? ` ${greet}` : ''},` }, { p: timeout ? TIMEOUT[lang] : s[1] }];
    if (note && !timeout) blocks.push({ p: sq ? 'Shënim nga BeeD Energy:' : 'A note from BeeD Energy:', quote: note });
    blocks.push({ rows: [[sq ? 'Kodi i porosisë' : 'Order code', o.code], [sq ? 'Gjithsej' : 'Total', lekLong(o.total_all, lang)]] });
    if (status === 'delivered') {
      blocks.push({ items: orderItems(items, lang) });
      blocks.push({ p: sq ? 'Si ju duken produktet? Mund të lini një vlerësim për secilin në faqen e porosisë: ndihmon klientët e tjerë të zgjedhin.' : 'How do you like the products? You can review each one on your order page: it helps other customers choose.' });
      blocks.push({ button: { label: sq ? 'Lini një vlerësim' : 'Leave a review', href: link } });
    } else {
      blocks.push({ button: { label: sq ? 'Shikoni porosinë' : 'View your order', href: link } });
    }
    const subject = `${s[0]} · ${o.code}`;
    await send({ to: o.email, subject, ...(await compose(lang, s[0], blocks)), kind: 'order-status', ref });
  });
}

/** Payment received (card, or a transfer marked paid in the panel). */
export function orderPaid(orderId: number) {
  notify(async () => {
    const d = await orderData(orderId);
    if (!d || !validAddress(d.o.email) || d.o.status === 'cancelled') return;
    const { o, lang, link } = d;
    const ref = `order:${o.id}`;
    if (await alreadySent('order-paid', ref)) return;
    const sq = lang === 'sq';
    const subject = sq ? `Pagesa për porosinë ${o.code} u mor` : `Payment for order ${o.code} received`;
    const body = await compose(lang, sq ? 'Pagesa u mor' : 'Payment received', [
      { p: sq ? `Faleminderit${safeName(o.name) ? `, ${safeName(o.name)}` : ''}. E morëm pagesën prej ${lekLong(o.total_all, lang)} për porosinë ${o.code}.` : `Thank you${safeName(o.name) ? `, ${safeName(o.name)}` : ''}. We have received your payment of ${lekLong(o.total_all, lang)} for order ${o.code}.` },
      { button: { label: sq ? 'Shikoni porosinë' : 'View your order', href: link } },
    ]);
    await send({ to: o.email, subject, ...body, kind: 'order-paid', ref });
  });
}

/** A payment arrived for an order that was already cancelled (e.g. a late card payment after the timeout): the shop
 *  must refund it, and the customer is told so. Once per payment reference. */
export function paidAfterCancel(orderId: number, ref: string) {
  notify(async () => {
    const d = await orderData(orderId);
    if (!d) return;
    const { o, lang } = d;
    const key = `order:${o.id}:${ref}`;
    const shop = await shopAddress();
    if (shop && !(await alreadySent('shop-refund', key))) {
      const subject = `Duhet rimbursim: pagesë për porosinë e anuluar ${o.code}`;
      await send({ to: shop, subject, kind: 'shop-refund', ref: key, ...(await composeShop(subject, [{ p: `Një pagesë prej ${lekLong(o.total_all, 'sq')} mbërriti për porosinë ${o.code}, e cila ishte anuluar. Kthejani pagesën klientit.` }, { rows: [['Klienti', o.name], ['Telefoni', o.phone ?? ''], ['Email', o.email ?? '—'], ['Referenca e pagesës', ref]] }, { button: { label: 'Hapeni në panel', href: `${origin()}/admin/orders/${o.id}` } }])) });
    }
    if (validAddress(o.email) && !(await alreadySent('order-refund', key))) {
      const sq = lang === 'sq';
      const subject = sq ? `Pagesa për porosinë ${o.code} do t’ju kthehet` : `Your payment for order ${o.code} will be refunded`;
      await send({ to: o.email, subject, kind: 'order-refund', ref: key, ...(await compose(lang, subject, [{ p: sq ? `Pagesa juaj prej ${lekLong(o.total_all, lang)} mbërriti pasi porosia ${o.code} ishte anuluar. Do t’jua kthejmë dhe do t’ju kontaktojmë për këtë.` : `Your payment of ${lekLong(o.total_all, lang)} arrived after order ${o.code} had been cancelled. We will refund it and contact you about it.` }])) });
    }
  });
}

// ---------------------------------------------------------------- quote requests

const PROJECT: Record<Lang, Record<string, string>> = { sq: tp('sq').projects as Record<string, string>, en: tp('en').projects as Record<string, string> };

async function quoteData(quoteId: number) {
  const q = await get<any>('SELECT q.*, c.name_sq AS city_sq FROM quote_requests q LEFT JOIN cities c ON c.id = q.city_id WHERE q.id = ?', quoteId);
  if (!q) return null;
  const lang = L(q.lang);
  return { q, lang, link: origin() + href(lang, 'quoteThread', { code: q.code }, { k: q.token }) };
}

/** A new quote request: a receipt to the customer and a notice to the shop. */
export function quoteReceived(quoteId: number) {
  notify(async () => {
    const d = await quoteData(quoteId);
    if (!d) return;
    const { q, lang, link } = d;
    const sq = lang === 'sq';
    const ref = `quote:${q.id}`;
    if (validAddress(q.email) && !(await alreadySent('quote-received', ref))) {
      const subject = sq ? `Kërkesa juaj për ofertë ${q.code}` : `Your quote request ${q.code}`;
      await send({
        to: q.email, subject, kind: 'quote-received', ref,
        ...(await compose(lang, sq ? 'E morëm kërkesën tuaj' : 'We received your request', [
          { p: sq ? `Faleminderit${safeName(q.name) ? `, ${safeName(q.name)}` : ''}. E morëm kërkesën tuaj për ofertë dhe do t’ju përgjigjemi sa më shpejt të jetë e mundur, në ditët e punës.` : `Thank you${safeName(q.name) ? `, ${safeName(q.name)}` : ''}. We have received your quote request and will answer as soon as we can, on working days.` },
          { rows: [[sq ? 'Kodi' : 'Code', q.code], [sq ? 'Projekti' : 'Project', PROJECT[lang][q.project_type] ?? q.project_type]] },
          { button: { label: sq ? 'Shikoni kërkesën' : 'View your request', href: link } },
          { note: sq ? 'Përgjigjen tonë do ta gjeni në këtë faqe dhe do t’ju njoftojmë me email.' : 'Our answer will appear on that page and we will e-mail you when it does.' },
        ])),
      });
    }
    const shop = await shopAddress();
    if (shop && !(await alreadySent('shop-quote', ref))) {
      const subject = `Kërkesë e re për ofertë ${q.code} · ${PROJECT.sq[q.project_type] ?? q.project_type}`;
      await send({
        to: shop, subject, kind: 'shop-quote', ref, replyTo: validAddress(q.email) ? q.email : undefined,
        ...(await composeShop(subject, [
          { rows: [['Klienti', q.name], ['Telefoni', q.phone ?? ''], ['Email', q.email ?? '—'], ['Qyteti', q.city_sq ?? ''], ['Projekti', PROJECT.sq[q.project_type] ?? q.project_type], ...(q.budget_all ? ([['Buxheti', lekLong(q.budget_all, 'sq')]] as [string, string][]) : [])] },
          ...(q.details ? [{ quote: String(q.details) }] : []),
          { button: { label: 'Përgjigjuni në panel', href: `${origin()}/admin/quotes/${q.id}` } },
        ])),
      });
    }
  });
}

/** The shop answered a quote request in the panel. */
export function quoteAnswered(quoteId: number, body: string, priceAll: number | null) {
  notify(async () => {
    const d = await quoteData(quoteId);
    if (!d || !validAddress(d.q.email)) return;
    const { q, lang, link } = d;
    const sq = lang === 'sq';
    const subject = sq ? `Përgjigje për kërkesën tuaj ${q.code}` : `An answer to your request ${q.code}`;
    await send({
      to: q.email, subject, kind: 'quote-answer', ref: `quote:${q.id}`,
      ...(await compose(lang, sq ? 'Ju erdhi një përgjigje' : 'You have an answer', [
        { p: sq ? `Përshëndetje${safeName(q.name) ? ` ${safeName(q.name)}` : ''}, BeeD Energy ju përgjigj për kërkesën tuaj:` : `Hello${safeName(q.name) ? ` ${safeName(q.name)}` : ''}, BeeD Energy has answered your request:`, quote: body },
        ...(priceAll ? [{ rows: [[sq ? 'Çmimi i ofertës me TVSH' : 'Quoted price incl. VAT', lekLong(priceAll, lang)]] as [string, string][] }] : []),
        { button: { label: sq ? 'Shikoni dhe përgjigjuni' : 'View and reply', href: link } },
      ])),
    });
  });
}

/** The customer wrote again in a quote thread: tell the shop. */
export function quoteBuyerReplied(quoteId: number, body: string) {
  notify(async () => {
    const d = await quoteData(quoteId);
    const shop = await shopAddress();
    if (!d || !shop) return;
    const { q } = d;
    const subject = `Përgjigje nga klienti për ${q.code}`;
    await send({ to: shop, subject, kind: 'shop-quote-reply', ref: `quote:${q.id}`, replyTo: validAddress(q.email) ? q.email : undefined, ...(await composeShop(subject, [{ p: `${q.name} shkroi te kërkesa ${q.code}:`, quote: body }, { button: { label: 'Përgjigjuni në panel', href: `${origin()}/admin/quotes/${q.id}` } }])) });
  });
}

// ---------------------------------------------------------------- contact, applications, reviews

/** A message from the contact page: the shop's notice, and a receipt to the sender. */
export function contactReceived(m: { name: string; email: string | null; phone?: string | null; topic: string; body: string; lang: string }) {
  notify(async () => {
    const lang = L(m.lang);
    const shop = await shopAddress();
    if (shop) {
      const subject = `Mesazh i ri nga ${m.name.replace(/[\r\n]+/g, ' ').slice(0, 60)}`;
      await send({ to: shop, subject, kind: 'shop-contact', replyTo: m.email ?? undefined, ...(await composeShop(subject, [{ rows: [['Emri', m.name], ['Email', m.email ?? '—'], ['Telefoni', m.phone ?? '—'], ['Tema', (tp('sq').topics as Record<string, string>)[m.topic] ?? m.topic]] }, { quote: m.body }, { button: { label: 'Hapeni në panel', href: `${origin()}/admin/messages` } }])) });
    }
    if (validAddress(m.email)) {
      const sq = lang === 'sq';
      const subject = sq ? 'E morëm mesazhin tuaj' : 'We received your message';
      // a fixed text only: the address is not confirmed, so nothing the sender typed is repeated to it
      await send({ to: m.email, subject, kind: 'contact-receipt', ...(await compose(lang, subject, [{ p: sq ? 'Faleminderit për mesazhin. E morëm dhe do t’ju përgjigjemi sa më shpejt të jetë e mundur, në ditët e punës.' : 'Thank you for your message. We have received it and will answer as soon as we can, on working days.' }])) });
    }
  });
}

/** A company applied to sell: the shop's notice and a receipt to the applicant. */
export function applicationReceived(a: { company: string; contact_name: string; email: string; phone?: string | null; lang?: string }) {
  notify(async () => {
    const shop = await shopAddress();
    if (shop) {
      const subject = `Kërkesë e re nga një shitës: ${a.company.replace(/[\r\n]+/g, ' ').slice(0, 60)}`;
      await send({ to: shop, subject, kind: 'shop-application', replyTo: a.email, ...(await composeShop(subject, [{ rows: [['Kompania', a.company], ['Kontakti', a.contact_name], ['Email', a.email], ['Telefoni', a.phone ?? '—']] }, { button: { label: 'Shqyrtojeni në panel', href: `${origin()}/admin/applications` } }])) });
    }
    if (validAddress(a.email)) {
      const lang = L(a.lang);
      const sq = lang === 'sq';
      const subject = sq ? 'E morëm kërkesën tuaj për të shitur në BeeD Energy' : 'We received your application to sell on BeeD Energy';
      await send({ to: a.email, subject, kind: 'application-receipt', ...(await compose(lang, subject, [{ p: sq ? 'Faleminderit. E morëm kërkesën e kompanisë suaj dhe do t’ju kontaktojmë pasi ta shqyrtojmë.' : 'Thank you. We have received your company’s application and will contact you once we have reviewed it.' }])) });
    }
  });
}

/** A buyer left a review: the shop approves it in the panel. */
export function reviewSubmitted(productName: string, rating: number) {
  notify(async () => {
    const shop = await shopAddress();
    if (!shop) return;
    const subject = `Vlerësim i ri për miratim: ${productName.slice(0, 60)} (${rating}/5)`;
    await send({ to: shop, subject, kind: 'shop-review', ...(await composeShop(subject, [{ p: 'Një klient la një vlerësim nga faqja e porosisë së tij. Ai shfaqet në dyqan vetëm pasi ta miratoni.' }, { button: { label: 'Shqyrtojeni në panel', href: `${origin()}/admin/reviews` } }])) });
  });
}

// ---------------------------------------------------------------- price alerts

/** A price alert was saved: tell the customer what will happen. */
export function priceAlertSaved(productId: number, email: string, target: number, lang: string) {
  notify(async () => {
    const p = await get<{ slug: string; name_sq: string; name_en: string }>('SELECT slug, name_sq, name_en FROM products WHERE id = ?', productId);
    if (!p || !validAddress(email)) return;
    const l = L(lang);
    const sq = l === 'sq';
    const name = sq ? p.name_sq : p.name_en;
    const subject = sq ? `Do t’ju njoftojmë kur të ulet çmimi: ${name}` : `We will tell you when the price drops: ${name}`;
    await send({ to: email, subject, kind: 'alert-saved', ref: `product:${productId}`, ...(await compose(l, sq ? 'Njoftimi për çmimin u ruajt' : 'Price alert saved', [{ p: sq ? `Do t’ju shkruajmë një herë, kur çmimi i produktit ${name} të bjerë në ${lekLong(target, l)} ose më poshtë.` : `We will e-mail you once, when the price of ${name} falls to ${lekLong(target, l)} or less.` }, { button: { label: sq ? 'Shikoni produktin' : 'View the product', href: origin() + href(l, 'product', { slug: p.slug }) } }])) });
  });
}

/** Sends every alert on this product whose target the lowest live price has now reached, once each. Called after a
 *  price or stock change in the panel; also from the alerts page. Returns nothing: it runs after the response. */
export function sendDueAlerts(productId?: number) {
  notify(async () => {
    const due = await all<{ id: number; email: string; target_all: number; lang: string; product_id: number; slug: string; name_sq: string; name_en: string; now_all: number }>(
      `SELECT a.id, a.email, a.target_all, a.lang, a.product_id, p.slug, p.name_sq, p.name_en,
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
      const sq = l === 'sq';
      const name = sq ? a.name_sq : a.name_en;
      const subject = sq ? `Çmimi ra: ${name} tani ${lekLong(a.now_all, l)}` : `Price drop: ${name} is now ${lekLong(a.now_all, l)}`;
      const status = await send({ to: a.email, subject, kind: 'alert-due', ref: `alert:${a.id}`, ...(await compose(l, sq ? 'Çmimi që prisnit' : 'The price you were waiting for', [{ p: sq ? `Çmimi i produktit ${name} ra në ${lekLong(a.now_all, l)}, aq sa ose më pak se shuma që kërkuat (${lekLong(a.target_all, l)}).` : `The price of ${name} has fallen to ${lekLong(a.now_all, l)}, at or below the ${lekLong(a.target_all, l)} you asked for.` }, { button: { label: sq ? 'Shikoni produktin' : 'View the product', href: origin() + href(l, 'product', { slug: a.slug }) } }, { note: sq ? 'Ky ishte njoftimi i vetëm për këtë produkt. Mund të vendosni një të ri në faqen e produktit.' : 'This was the only alert for this product. You can set a new one on the product page.' }])) });
      if (status !== 'sent') await run('UPDATE price_alerts SET notified_at = NULL WHERE id = ?', a.id); // try again next time
    }
  });
}

// ---------------------------------------------------------------- admin test

/** The "send a test e-mail" button in Settings. Awaited, so the page can say whether it worked. */
export async function sendTest(to: string): Promise<'sent' | 'failed' | 'skipped'> {
  const body = await composeShop('Email prove nga BeeD Energy', [{ p: 'Nëse e lexoni këtë, dyqani mund të dërgojë email: klientët do të marrin njoftimet për porositë, kërkesat për ofertë dhe çmimet.' }]);
  return await send({ to, subject: 'Email prove nga BeeD Energy', ...body, kind: 'test' });
}
