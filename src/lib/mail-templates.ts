// Every e-mail the shop sends, as a template: plain data in, { subject, text, html } out (2026-11-29). No database
// reads here except the footer's contact line, so the same templates build the real e-mails (lib/mail-events.ts,
// which loads the order, quote or alert and sends) and the previews in Admin → E-mails (EMAIL_CATALOGUE below, filled
// with example data). Every value from a customer is escaped in the HTML.
import { href, type Lang } from './i18n';
import { lekLong } from './money';
import { configuredOrigin } from './origin';
import { contactSettings } from './pages-db';
import { tp } from '../i18n/pages';
import type { Bank } from './checkout-view';

export type Built = { subject: string; text: string; html: string };
export const L = (v: string | null | undefined): Lang => (v === 'en' ? 'en' : 'sq');
export const origin = () => configuredOrigin() ?? 'https://beedenergy.com';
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
export const safeName = (n: string | null | undefined) => {
  const v = String(n ?? '').replace(/\s+/g, ' ').trim();
  return !v || v.length > 40 || /[:/@]|www|\.[a-z]{2,}/i.test(v) ? '' : v;
};

async function compose(lang: Lang, subject: string, heading: string, blocks: Block[], forCustomer = true): Promise<Built> {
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
  const page = `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(subject)}</title></head>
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
  return { subject: subject.replace(/[\r\n]+/g, ' '), text: text.join('\n'), html: page };
}
/** The shop's own notices: in Albanian, without the customer line in the footer. */
const shop = (subject: string, blocks: Block[]) => compose('sq', subject, subject, blocks, false);
const thanks = (lang: Lang, name: string | null | undefined) => {
  const n = safeName(name);
  return lang === 'sq' ? `Faleminderit${n ? `, ${n}` : ''}.` : `Thank you${n ? `, ${n}` : ''}.`;
};
const hello = (lang: Lang, name: string | null | undefined) => {
  const n = safeName(name);
  return `${lang === 'sq' ? 'Përshëndetje' : 'Hello'}${n ? ` ${n}` : ''},`;
};

// ---------------------------------------------------------------- the data the templates take

export type OrderMail = {
  id: number; code: string; name: string; phone: string | null; email: string | null; city: string | null; address: string | null; notes: string | null;
  delivery_method: string; payment_method: string; subtotal_all: number; delivery_all: number; total_all: number; status?: string;
  items: { product_name: string; qty: number; line_total_all: number }[];
  link: string; // the customer's order page, with its key
};
export type QuoteMail = { id: number; code: string; name: string; phone: string | null; email: string | null; city: string | null; project_type: string; budget_all: number | null; details: string | null; link: string };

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
export const ORDER_STATUSES_MAILED = ['confirmed', 'processing', 'shipped', 'delivered', 'cancelled'] as const;
const PAY: Record<Lang, Record<string, string>> = {
  sq: { cod: 'Pagesë në dorëzim', bank: 'Transfertë bankare', card: 'Pagesë me kartë' },
  en: { cod: 'Cash on delivery', bank: 'Bank transfer', card: 'Card payment' },
};
const PROJECT: Record<Lang, Record<string, string>> = { sq: tp('sq').projects as Record<string, string>, en: tp('en').projects as Record<string, string> };
const TOPIC = tp('sq').topics as Record<string, string>;
const lines = (o: OrderMail, lang: Lang) => o.items.map((i) => ({ name: i.product_name, qty: i.qty, total: lekLong(i.line_total_all, lang) }));

// ---------------------------------------------------------------- orders

export async function tplOrderPlaced(lang: Lang, o: OrderMail, bank: Bank | null): Promise<Built> {
  const sq = lang === 'sq';
  const blocks: Block[] = [
    { p: `${thanks(lang, o.name)} ${sq ? 'E morëm porosinë tuaj dhe do ta kontrollojmë së shpejti. Do t’ju shkruajmë sa herë që ndryshon gjendja e saj.' : 'We have received your order and will check it shortly. We will e-mail you whenever its status changes.'}` },
    { items: lines(o, lang) },
    {
      rows: [
        [sq ? 'Kodi i porosisë' : 'Order code', o.code],
        [sq ? 'Produktet' : 'Products', lekLong(o.subtotal_all, lang)],
        [sq ? 'Dërgesa' : 'Delivery', o.delivery_method === 'pickup' ? (sq ? 'Tërheqje te shitësi' : 'Collect from the seller') : lekLong(o.delivery_all, lang)],
        [sq ? 'Gjithsej me TVSH' : 'Total incl. VAT', lekLong(o.total_all, lang)],
        [sq ? 'Pagesa' : 'Payment', PAY[lang][o.payment_method] ?? o.payment_method],
      ],
    },
  ];
  if (o.payment_method === 'bank' && bank) {
    blocks.push({
      p: sq ? 'Për pagesën me transfertë, përdorni këto të dhëna dhe shkruani kodin e porosisë si përshkrim:' : 'To pay by bank transfer, use these details and write the order code as the reference:',
      rows: ([[sq ? 'Përfituesi' : 'Beneficiary', bank.beneficiary ?? ''], [sq ? 'Banka' : 'Bank', bank.bank ?? ''], ['IBAN', bank.iban ?? ''], ['SWIFT', bank.swift ?? ''], [sq ? 'Përshkrimi' : 'Reference', o.code]] as [string, string][]).filter(([, v]) => v),
    });
  }
  blocks.push({ button: { label: sq ? 'Shikoni porosinë' : 'View your order', href: o.link } });
  blocks.push({ note: sq ? 'Ruajeni këtë email: lidhja e mësipërme hap porosinë tuaj pa fjalëkalim.' : 'Keep this e-mail: the link above opens your order without a password.' });
  const subject = sq ? `Porosia ${o.code} u mor` : `Order ${o.code} received`;
  return compose(lang, subject, subject, blocks);
}

export function tplShopOrder(o: OrderMail): Promise<Built> {
  return shop(`Porosi e re ${o.code} · ${lekLong(o.total_all, 'sq')}`, [
    { rows: [['Klienti', o.name], ['Telefoni', o.phone ?? ''], ['Email', o.email ?? '—'], ['Qyteti', o.city ?? ''], ['Adresa', o.delivery_method === 'pickup' ? 'Tërheqje te shitësi' : o.address ?? ''], ['Pagesa', PAY.sq[o.payment_method] ?? o.payment_method], ['Gjithsej', lekLong(o.total_all, 'sq')]] },
    { items: lines(o, 'sq') },
    ...(o.notes ? [{ quote: o.notes }] : []),
    { button: { label: 'Hapeni në panel', href: `${origin()}/admin/orders/${o.id}` } },
  ]);
}

/** null when this status sends nothing (e.g. back to "new"). `note`: the panel's note for the customer. */
export async function tplOrderStatus(lang: Lang, o: OrderMail, status: string, note: string | null): Promise<Built | null> {
  const timeout = status === 'cancelled' && !!note && /^payment timeout$/i.test(note);
  const s = (o.delivery_method === 'pickup' ? PICKUP[lang][status] : undefined) ?? STATUS[lang][status];
  if (!s) return null;
  const sq = lang === 'sq';
  const blocks: Block[] = [{ p: hello(lang, o.name) }, { p: timeout ? TIMEOUT[lang] : s[1] }];
  if (note && !timeout) blocks.push({ p: sq ? 'Shënim nga BeeD Energy:' : 'A note from BeeD Energy:', quote: note });
  blocks.push({ rows: [[sq ? 'Kodi i porosisë' : 'Order code', o.code], [sq ? 'Gjithsej' : 'Total', lekLong(o.total_all, lang)]] });
  if (status === 'delivered') {
    blocks.push({ items: lines(o, lang) });
    blocks.push({ p: sq ? 'Si ju duken produktet? Mund të lini një vlerësim për secilin në faqen e porosisë: ndihmon klientët e tjerë të zgjedhin.' : 'How do you like the products? You can review each one on your order page: it helps other customers choose.' });
    blocks.push({ button: { label: sq ? 'Lini një vlerësim' : 'Leave a review', href: o.link } });
  } else {
    blocks.push({ button: { label: sq ? 'Shikoni porosinë' : 'View your order', href: o.link } });
  }
  return compose(lang, `${s[0]} · ${o.code}`, s[0], blocks);
}

export function tplOrderPaid(lang: Lang, o: OrderMail): Promise<Built> {
  const sq = lang === 'sq';
  return compose(lang, sq ? `Pagesa për porosinë ${o.code} u mor` : `Payment for order ${o.code} received`, sq ? 'Pagesa u mor' : 'Payment received', [
    { p: `${thanks(lang, o.name)} ${sq ? `E morëm pagesën prej ${lekLong(o.total_all, lang)} për porosinë ${o.code}.` : `We have received your payment of ${lekLong(o.total_all, lang)} for order ${o.code}.`}` },
    { button: { label: sq ? 'Shikoni porosinë' : 'View your order', href: o.link } },
  ]);
}

export function tplOrderRefund(lang: Lang, o: OrderMail): Promise<Built> {
  const sq = lang === 'sq';
  const subject = sq ? `Pagesa për porosinë ${o.code} do t’ju kthehet` : `Your payment for order ${o.code} will be refunded`;
  return compose(lang, subject, subject, [{ p: sq ? `Pagesa juaj prej ${lekLong(o.total_all, lang)} mbërriti pasi porosia ${o.code} ishte anuluar. Do t’jua kthejmë dhe do t’ju kontaktojmë për këtë.` : `Your payment of ${lekLong(o.total_all, lang)} arrived after order ${o.code} had been cancelled. We will refund it and contact you about it.` }]);
}

export function tplShopRefund(o: OrderMail, payRef: string): Promise<Built> {
  return shop(`Duhet rimbursim: pagesë për porosinë e anuluar ${o.code}`, [
    { p: `Një pagesë prej ${lekLong(o.total_all, 'sq')} mbërriti për porosinë ${o.code}, e cila ishte anuluar. Kthejani pagesën klientit.` },
    { rows: [['Klienti', o.name], ['Telefoni', o.phone ?? ''], ['Email', o.email ?? '—'], ['Referenca e pagesës', payRef]] },
    { button: { label: 'Hapeni në panel', href: `${origin()}/admin/orders/${o.id}` } },
  ]);
}

// ---------------------------------------------------------------- quote requests

const project = (lang: Lang, k: string) => PROJECT[lang][k] ?? k;

export function tplQuoteReceived(lang: Lang, q: QuoteMail): Promise<Built> {
  const sq = lang === 'sq';
  return compose(lang, sq ? `Kërkesa juaj për ofertë ${q.code}` : `Your quote request ${q.code}`, sq ? 'E morëm kërkesën tuaj' : 'We received your request', [
    { p: `${thanks(lang, q.name)} ${sq ? 'E morëm kërkesën tuaj për ofertë dhe do t’ju përgjigjemi sa më shpejt të jetë e mundur, në ditët e punës.' : 'We have received your quote request and will answer as soon as we can, on working days.'}` },
    { rows: [[sq ? 'Kodi' : 'Code', q.code], [sq ? 'Projekti' : 'Project', project(lang, q.project_type)]] },
    { button: { label: sq ? 'Shikoni kërkesën' : 'View your request', href: q.link } },
    { note: sq ? 'Përgjigjen tonë do ta gjeni në këtë faqe dhe do t’ju njoftojmë me email.' : 'Our answer will appear on that page and we will e-mail you when it does.' },
  ]);
}

export function tplShopQuote(q: QuoteMail): Promise<Built> {
  return shop(`Kërkesë e re për ofertë ${q.code} · ${project('sq', q.project_type)}`, [
    { rows: [['Klienti', q.name], ['Telefoni', q.phone ?? ''], ['Email', q.email ?? '—'], ['Qyteti', q.city ?? ''], ['Projekti', project('sq', q.project_type)], ...(q.budget_all ? ([['Buxheti', lekLong(q.budget_all, 'sq')]] as [string, string][]) : [])] },
    ...(q.details ? [{ quote: q.details }] : []),
    { button: { label: 'Përgjigjuni në panel', href: `${origin()}/admin/quotes/${q.id}` } },
  ]);
}

export function tplQuoteAnswer(lang: Lang, q: QuoteMail, body: string, priceAll: number | null): Promise<Built> {
  const sq = lang === 'sq';
  return compose(lang, sq ? `Përgjigje për kërkesën tuaj ${q.code}` : `An answer to your request ${q.code}`, sq ? 'Ju erdhi një përgjigje' : 'You have an answer', [
    { p: `${hello(lang, q.name)} ${sq ? 'BeeD Energy ju përgjigj për kërkesën tuaj:' : 'BeeD Energy has answered your request:'}`, quote: body },
    ...(priceAll ? [{ rows: [[sq ? 'Çmimi i ofertës me TVSH' : 'Quoted price incl. VAT', lekLong(priceAll, lang)]] as [string, string][] }] : []),
    { button: { label: sq ? 'Shikoni dhe përgjigjuni' : 'View and reply', href: q.link } },
  ]);
}

export function tplShopQuoteReply(q: QuoteMail, body: string): Promise<Built> {
  return shop(`Përgjigje nga klienti për ${q.code}`, [{ p: `${q.name} shkroi te kërkesa ${q.code}:`, quote: body }, { button: { label: 'Përgjigjuni në panel', href: `${origin()}/admin/quotes/${q.id}` } }]);
}

// ---------------------------------------------------------------- contact, applications, reviews

export function tplContactReceipt(lang: Lang): Promise<Built> {
  const sq = lang === 'sq';
  const subject = sq ? 'E morëm mesazhin tuaj' : 'We received your message';
  // a fixed text only: the address is not confirmed, so nothing the sender typed is repeated to it
  return compose(lang, subject, subject, [{ p: sq ? 'Faleminderit për mesazhin. E morëm dhe do t’ju përgjigjemi sa më shpejt të jetë e mundur, në ditët e punës.' : 'Thank you for your message. We have received it and will answer as soon as we can, on working days.' }]);
}

export function tplShopContact(m: { name: string; email: string | null; phone?: string | null; topic: string; body: string }): Promise<Built> {
  return shop(`Mesazh i ri nga ${m.name.replace(/[\r\n]+/g, ' ').slice(0, 60)}`, [
    { rows: [['Emri', m.name], ['Email', m.email ?? '—'], ['Telefoni', m.phone ?? '—'], ['Tema', TOPIC[m.topic] ?? m.topic]] },
    { quote: m.body },
    { button: { label: 'Hapeni në panel', href: `${origin()}/admin/messages` } },
  ]);
}

export function tplApplicationReceipt(lang: Lang): Promise<Built> {
  const sq = lang === 'sq';
  const subject = sq ? 'E morëm kërkesën tuaj për të shitur në BeeD Energy' : 'We received your application to sell on BeeD Energy';
  return compose(lang, subject, subject, [{ p: sq ? 'Faleminderit. E morëm kërkesën e kompanisë suaj dhe do t’ju kontaktojmë pasi ta shqyrtojmë.' : 'Thank you. We have received your company’s application and will contact you once we have reviewed it.' }]);
}

export function tplShopApplication(a: { company: string; contact_name: string; email: string; phone?: string | null }): Promise<Built> {
  return shop(`Kërkesë e re nga një shitës: ${a.company.replace(/[\r\n]+/g, ' ').slice(0, 60)}`, [
    { rows: [['Kompania', a.company], ['Kontakti', a.contact_name], ['Email', a.email], ['Telefoni', a.phone ?? '—']] },
    { button: { label: 'Shqyrtojeni në panel', href: `${origin()}/admin/applications` } },
  ]);
}

export function tplShopReview(productName: string, rating: number): Promise<Built> {
  return shop(`Vlerësim i ri për miratim: ${productName.slice(0, 60)} (${rating}/5)`, [
    { p: 'Një klient la një vlerësim nga faqja e porosisë së tij. Ai shfaqet në dyqan vetëm pasi ta miratoni.' },
    { button: { label: 'Shqyrtojeni në panel', href: `${origin()}/admin/reviews` } },
  ]);
}

// ---------------------------------------------------------------- price alerts

export function tplAlertSaved(lang: Lang, name: string, slug: string, target: number): Promise<Built> {
  const sq = lang === 'sq';
  return compose(lang, sq ? `Do t’ju njoftojmë kur të ulet çmimi: ${name}` : `We will tell you when the price drops: ${name}`, sq ? 'Njoftimi për çmimin u ruajt' : 'Price alert saved', [
    { p: sq ? `Do t’ju shkruajmë një herë, kur çmimi i produktit ${name} të bjerë në ${lekLong(target, lang)} ose më poshtë.` : `We will e-mail you once, when the price of ${name} falls to ${lekLong(target, lang)} or less.` },
    { button: { label: sq ? 'Shikoni produktin' : 'View the product', href: origin() + href(lang, 'product', { slug }) } },
  ]);
}

export function tplAlertDue(lang: Lang, name: string, slug: string, now: number, target: number): Promise<Built> {
  const sq = lang === 'sq';
  return compose(lang, sq ? `Çmimi ra: ${name} tani ${lekLong(now, lang)}` : `Price drop: ${name} is now ${lekLong(now, lang)}`, sq ? 'Çmimi që prisnit' : 'The price you were waiting for', [
    { p: sq ? `Çmimi i produktit ${name} ra në ${lekLong(now, lang)}, aq sa ose më pak se shuma që kërkuat (${lekLong(target, lang)}).` : `The price of ${name} has fallen to ${lekLong(now, lang)}, at or below the ${lekLong(target, lang)} you asked for.` },
    { button: { label: sq ? 'Shikoni produktin' : 'View the product', href: origin() + href(lang, 'product', { slug }) } },
    { note: sq ? 'Ky ishte njoftimi i vetëm për këtë produkt. Mund të vendosni një të ri në faqen e produktit.' : 'This was the only alert for this product. You can set a new one on the product page.' },
  ]);
}

export function tplTest(): Promise<Built> {
  return shop('Email prove nga BeeD Energy', [{ p: 'Nëse e lexoni këtë, dyqani mund të dërgojë email: klientët do të marrin njoftimet për porositë, kërkesat për ofertë dhe çmimet.' }]);
}

// ---------------------------------------------------------------- the catalogue, for the previews

/** Example data only (no real customer): what each e-mail looks like. */
const SAMPLE_ORDER = (lang: Lang, extra: Partial<OrderMail> = {}): OrderMail => ({
  id: 0, code: 'BD-2611-00042', name: 'Arben Hoxha', phone: '+355 69 000 0000', email: 'arben@example.com', city: 'Tiranë', address: 'Rruga e Durrësit 12', notes: null,
  delivery_method: 'courier', payment_method: 'bank', subtotal_all: 386_000, delivery_all: 2_500, total_all: 388_500,
  items: [
    { product_name: 'Panel diellor Jinko Tiger Neo 3.0, 670 W', qty: 8, line_total_all: 92_400 },
    { product_name: 'Inverter hibrid Deye SUN-10K-SG04LP3-EU', qty: 1, line_total_all: 189_600 },
    { product_name: 'Bateri Pylontech US5000, 4,8 kWh', qty: 1, line_total_all: 104_000 },
  ],
  link: `${origin()}${href(lang, 'order', { code: 'BD-2611-00042' }, { k: 'shembull' })}`,
  ...extra,
});
const SAMPLE_QUOTE = (lang: Lang): QuoteMail => ({ id: 0, code: 'RFQ-2611-00007', name: 'Elira Kola', phone: '+355 68 000 0000', email: 'elira@example.com', city: 'Durrës', project_type: 'solar', budget_all: 900_000, details: 'Shtëpi 140 m² me çati nga jugu. Fatura rreth 7 000 lekë në muaj. Dua panele dhe një bateri.', link: `${origin()}${href(lang, 'quoteThread', { code: 'RFQ-2611-00007' }, { k: 'shembull' })}` });
const SAMPLE_BANK: Bank = { beneficiary: 'BeeD Consulting sh.p.k.', bank: 'Banka e shembullit', iban: 'AL00 0000 0000 0000 0000 0000 0000', swift: 'XXXXALTR' };

export type CatalogueEntry = { key: string; to: 'customer' | 'shop'; when: [string, string]; build: (lang: Lang) => Promise<Built | null> };
export const EMAIL_CATALOGUE: CatalogueEntry[] = [
  { key: 'order-placed', to: 'customer', when: ['Kur klienti bën një porosi (me kartë: pasi paguan)', 'When a customer places an order (by card: once paid)'], build: (l) => tplOrderPlaced(l, SAMPLE_ORDER(l), SAMPLE_BANK) },
  { key: 'order-confirmed', to: 'customer', when: ['Kur e kaloni porosinë në “E konfirmuar”', 'When you set the order to “Confirmed”'], build: (l) => tplOrderStatus(l, SAMPLE_ORDER(l), 'confirmed', l === 'sq' ? 'Do ta dërgojmë të martën paradite.' : 'We will deliver it on Tuesday morning.') },
  { key: 'order-processing', to: 'customer', when: ['Kur e kaloni porosinë në “Në përpunim”', 'When you set the order to “Processing”'], build: (l) => tplOrderStatus(l, SAMPLE_ORDER(l), 'processing', null) },
  { key: 'order-shipped', to: 'customer', when: ['Kur e kaloni porosinë në “E dërguar”', 'When you set the order to “Shipped”'], build: (l) => tplOrderStatus(l, SAMPLE_ORDER(l), 'shipped', null) },
  { key: 'order-ready', to: 'customer', when: ['Porosi me tërheqje, kur e kaloni në “E dërguar”', 'A pickup order set to “Shipped”'], build: (l) => tplOrderStatus(l, SAMPLE_ORDER(l, { delivery_method: 'pickup' }), 'shipped', null) },
  { key: 'order-delivered', to: 'customer', when: ['Kur e kaloni porosinë në “E dorëzuar”', 'When you set the order to “Delivered”'], build: (l) => tplOrderStatus(l, SAMPLE_ORDER(l), 'delivered', null) },
  { key: 'order-cancelled', to: 'customer', when: ['Kur e anuloni porosinë', 'When you cancel the order'], build: (l) => tplOrderStatus(l, SAMPLE_ORDER(l), 'cancelled', null) },
  { key: 'order-timeout', to: 'customer', when: ['Kur pagesa me kartë nuk kryhet në kohë', 'When a card payment is not completed in time'], build: (l) => tplOrderStatus(l, SAMPLE_ORDER(l, { payment_method: 'card' }), 'cancelled', 'payment timeout') },
  { key: 'order-paid', to: 'customer', when: ['Kur mbërrin pagesa (kartë, ose kur e shënoni të paguar)', 'When the payment arrives (card, or when you mark it paid)'], build: (l) => tplOrderPaid(l, SAMPLE_ORDER(l)) },
  { key: 'order-refund', to: 'customer', when: ['Kur një pagesë mbërrin për një porosi të anuluar', 'When a payment arrives for a cancelled order'], build: (l) => tplOrderRefund(l, SAMPLE_ORDER(l)) },
  { key: 'quote-received', to: 'customer', when: ['Kur klienti kërkon një ofertë', 'When a customer requests a quote'], build: (l) => tplQuoteReceived(l, SAMPLE_QUOTE(l)) },
  { key: 'quote-answer', to: 'customer', when: ['Kur i përgjigjeni një kërkese për ofertë', 'When you answer a quote request'], build: (l) => tplQuoteAnswer(l, SAMPLE_QUOTE(l), l === 'sq' ? 'Për çatinë tuaj ju sugjerojmë 6 kWp panele dhe një bateri 10 kWh. Çmimi përfshin instalimin.' : 'For your roof we suggest 6 kWp of panels and a 10 kWh battery. The price includes installation.', 850_000) },
  { key: 'alert-saved', to: 'customer', when: ['Kur klienti vendos një njoftim për çmimin', 'When a customer sets a price alert'], build: (l) => tplAlertSaved(l, l === 'sq' ? 'Panel diellor Jinko Tiger Neo 3.0, 670 W' : 'Jinko Tiger Neo 3.0 solar panel, 670 W', 'jinko-tiger-neo-3-670', 11_000) },
  { key: 'alert-due', to: 'customer', when: ['Kur ulni çmimin deri te shuma që priste klienti (automatikisht)', 'When you lower the price to the customer’s target (automatic)'], build: (l) => tplAlertDue(l, l === 'sq' ? 'Panel diellor Jinko Tiger Neo 3.0, 670 W' : 'Jinko Tiger Neo 3.0 solar panel, 670 W', 'jinko-tiger-neo-3-670', 10_900, 11_000) },
  { key: 'contact-receipt', to: 'customer', when: ['Kur dikush ju shkruan nga faqja e kontaktit', 'When someone writes from the contact page'], build: (l) => tplContactReceipt(l) },
  { key: 'application-receipt', to: 'customer', when: ['Kur një kompani aplikon për të shitur', 'When a company applies to sell'], build: (l) => tplApplicationReceipt(l) },
  { key: 'shop-order', to: 'shop', when: ['Juve, për çdo porosi të re', 'To you, for every new order'], build: () => tplShopOrder(SAMPLE_ORDER('sq', { notes: 'Ju lutem më telefononi para dërgesës.' })) },
  { key: 'shop-quote', to: 'shop', when: ['Juve, për çdo kërkesë të re për ofertë', 'To you, for every new quote request'], build: () => tplShopQuote(SAMPLE_QUOTE('sq')) },
  { key: 'shop-quote-reply', to: 'shop', when: ['Juve, kur klienti përgjigjet te kërkesa', 'To you, when the customer replies on a request'], build: () => tplShopQuoteReply(SAMPLE_QUOTE('sq'), 'Faleminderit. A mund ta instaloni në fillim të dhjetorit?') },
  { key: 'shop-contact', to: 'shop', when: ['Juve, për çdo mesazh nga faqja e kontaktit', 'To you, for every contact-page message'], build: () => tplShopContact({ name: 'Blerina Dervishi', email: 'blerina@example.com', phone: '+355 69 000 0001', topic: 'buying', body: 'A keni pompa nxehtësie 9 kW në stok?' }) },
  { key: 'shop-application', to: 'shop', when: ['Juve, kur një kompani aplikon për të shitur', 'To you, when a company applies to sell'], build: () => tplShopApplication({ company: 'Shembull Solar sh.p.k.', contact_name: 'Gentian Leka', email: 'gentian@example.com', phone: '+355 67 000 0000' }) },
  { key: 'shop-review', to: 'shop', when: ['Juve, kur një blerës lë një vlerësim', 'To you, when a buyer leaves a review'], build: () => tplShopReview('Panel diellor Jinko Tiger Neo 3.0, 670 W', 5) },
  { key: 'shop-refund', to: 'shop', when: ['Juve, kur një pagesë mbërrin për një porosi të anuluar', 'To you, when a payment arrives for a cancelled order'], build: () => tplShopRefund(SAMPLE_ORDER('sq', { payment_method: 'card' }), 'POK-123456') },
];
