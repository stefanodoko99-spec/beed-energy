// The shop's e-mails, as templates: plain data in, { subject, text, html } out. Six kinds only (2026-11-29, "too many
// types ... make them less and more compact ... footer, privacy, like professional e-mails"):
//   to the customer: order confirmation · order update (every later change of an order, one layout) · quote answer ·
//                    price drop
//   to the shop:     new order · notice (quote request, customer reply, message, application, review, refund)
// One compact layout: logo bar, heading, a short lead, at most one summary table, one button, and a footer with the
// company's legal details, address, contact and links to privacy, terms and contact. A hidden preheader gives the
// inbox preview line. lib/mail-events.ts loads the data and sends; EMAIL_CATALOGUE below fills each kind with
// fictional example data for Admin → E-mails. Every value from a customer is escaped in the HTML.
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

/** A name typed into a form, safe to repeat back: short, and never a link. */
export const safeName = (n: string | null | undefined) => {
  const v = String(n ?? '').replace(/\s+/g, ' ').trim();
  return !v || v.length > 40 || /[:/@]|www|\.[a-z]{2,}/i.test(v) ? '' : v;
};

// ---------------------------------------------------------------- layout

const C = { ink: '#18221f', ink2: '#45524d', line: '#d9e1dc', paper: '#eef2ef', slate: '#33423e', sun: '#ece44c' };
export type Row = [string, string];
export type Mail = {
  lang: Lang;
  subject: string;
  preheader: string;
  heading: string;
  lead: string;
  steps?: { labels: string[]; at: number; stopped?: boolean }; // the order's progress, at = index of the current step
  quote?: string; // a message (the shop's note, the customer's text)
  items?: { name: string; qty: number; total: string }[];
  rows?: Row[];
  extra?: { title: string; rows: Row[] }; // e.g. bank details
  button?: { label: string; href: string };
  small?: string; // one short line under the button
  audience: 'customer' | 'shop';
  why?: string; // why the customer gets this e-mail (footer)
  optOut?: { label: string; href: string }; // a one-click cancel link in the footer (price alerts)
};

export async function render(m: Mail): Promise<Built> {
  const sq = m.lang === 'sq';
  const c = await contactSettings();
  const email = c.email?.trim() || 'info@beedenergy.com';
  const phone = c.phone?.trim() || '+355 68 514 4144';
  const address = c.address?.trim() || 'Rruga Kongresi i Manastirit, Tiranë';
  const o = origin();
  const links: Row[] = [
    [sq ? 'Privatësia' : 'Privacy', o + href(m.lang, 'privacy')],
    [sq ? 'Kushtet e blerjes' : 'Terms of use and purchase', o + href(m.lang, 'terms')],
    [sq ? 'Kontakt' : 'Contact', o + href(m.lang, 'contact')],
  ];
  const legal = `BeeD Consulting sh.p.k. · NIPT M41722050A · ${address}${sq ? ', Shqipëri' : ', Albania'}`;
  const why = m.audience === 'shop' ? (sq ? 'Njoftim i brendshëm i dyqanit BeeD Energy.' : 'Internal notice of the BeeD Energy shop.') : m.why ?? '';

  // ---- plain text
  const t: string[] = [m.heading, '', m.lead, ''];
  if (m.steps) t.push(`${sq ? 'Gjendja' : 'Status'}: ${m.steps.labels[m.steps.at]}${m.steps.stopped ? '' : ` (${m.steps.at + 1}/${m.steps.labels.length})`}`, '');
  if (m.quote) t.push(m.quote.split('\n').map((l) => `> ${l}`).join('\n'), '');
  if (m.items?.length) t.push(...m.items.map((i) => `${i.qty} × ${i.name} — ${i.total}`), '');
  if (m.rows?.length) t.push(...m.rows.map(([k, v]) => `${k}: ${v}`), '');
  if (m.extra) t.push(m.extra.title, ...m.extra.rows.map(([k, v]) => `${k}: ${v}`), '');
  if (m.button) t.push(`${m.button.label}: ${m.button.href}`, '');
  if (m.small) t.push(m.small, '');
  t.push('—', 'BeeD Energy', legal, `${email} · ${phone}`, links.map(([k, v]) => `${k}: ${v}`).join('\n'), why);
  if (m.optOut) t.push(`${m.optOut.label}: ${m.optOut.href}`);

  // ---- HTML (tables and inline styles: what mail programs render)
  const td = (s: string, extra = '') => `<td style="padding:7px 0;border-top:1px solid ${C.line};font-size:14px;line-height:1.4;color:${C.ink};${extra}">${s}</td>`;
  const table = (rows: Row[], strongLast = false) =>
    `<table role="presentation" width="100%" style="border-collapse:collapse;margin:0 0 18px">${rows
      .map(([k, v], i) => `<tr>${td(esc(k), `color:${C.ink2};width:42%`)}${td(esc(v), `text-align:right;${strongLast && i === rows.length - 1 ? 'font-weight:700' : 'font-weight:600'}`)}</tr>`)
      .join('')}</table>`;
  const parts: string[] = [];
  parts.push(`<h1 style="margin:0 0 8px;font-size:20px;line-height:1.3;color:${C.ink};font-weight:700">${esc(m.heading)}</h1>`);
  parts.push(`<p style="margin:0 0 18px;font-size:15px;line-height:1.55;color:${C.ink}">${esc(m.lead)}</p>`);
  if (m.steps) {
    const n = m.steps.labels.length;
    parts.push(
      `<table role="presentation" width="100%" style="border-collapse:separate;border-spacing:4px 0;margin:0 0 18px;table-layout:fixed"><tr>${m.steps.labels
        .map((l, i) => {
          const done = !m.steps!.stopped && i <= m.steps!.at;
          const here = i === m.steps!.at;
          return `<td style="padding:0;vertical-align:top"><div style="height:4px;border-radius:2px;background:${done ? C.slate : C.line}"></div><div style="padding-top:6px;font-size:11px;line-height:1.3;color:${here ? C.ink : C.ink2};font-weight:${here ? 700 : 400}">${esc(l)}</div></td>`;
        })
        .join('')}</tr></table>`.replace('width="100%"', `width="100%" aria-label="${esc(`${m.steps.labels[m.steps.at]} (${m.steps.at + 1}/${n})`)}"`),
    );
  }
  if (m.quote) parts.push(`<div style="margin:0 0 18px;padding:12px 14px;border-left:3px solid ${C.sun};background:${C.paper};font-size:14px;line-height:1.5;color:${C.ink};white-space:pre-wrap">${esc(m.quote)}</div>`);
  if (m.items?.length) parts.push(`<table role="presentation" width="100%" style="border-collapse:collapse;margin:0 0 4px">${m.items.map((i) => `<tr>${td(`${i.qty} × ${esc(i.name)}`)}${td(esc(i.total), 'text-align:right;white-space:nowrap')}</tr>`).join('')}</table>`);
  if (m.rows?.length) parts.push(table(m.rows, !!m.items?.length));
  if (m.extra) parts.push(`<p style="margin:0 0 6px;font-size:13px;font-weight:700;color:${C.ink}">${esc(m.extra.title)}</p>${table(m.extra.rows)}`);
  if (m.button) parts.push(`<table role="presentation" style="margin:4px 0 14px"><tr><td style="border-radius:999px;background:${C.slate}"><a href="${esc(m.button.href)}" style="display:inline-block;padding:11px 22px;font-size:14px;font-weight:700;color:${C.sun};text-decoration:none">${esc(m.button.label)}</a></td></tr></table>`);
  if (m.small) parts.push(`<p style="margin:0;font-size:12px;line-height:1.5;color:${C.ink2}">${esc(m.small)}</p>`);

  const html = `<!doctype html><html lang="${m.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(m.subject)}</title></head>
<body style="margin:0;padding:0;background:${C.paper};font-family:Helvetica,Arial,sans-serif;-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(m.preheader)}</div>
<table role="presentation" width="100%" style="border-collapse:collapse;background:${C.paper}"><tr><td align="center" style="padding:20px 12px">
<table role="presentation" width="100%" style="max-width:540px;border-collapse:collapse">
<tr><td style="padding:0 4px 12px"><span style="display:inline-block;padding:3px 8px;border-radius:5px;background:${C.sun};color:${C.ink};font-weight:700;font-size:15px">BeeD</span> <span style="font-size:15px;color:${C.ink}">Energy</span></td></tr>
<tr><td style="background:#ffffff;border-radius:14px;padding:24px 22px">${parts.join('\n')}</td></tr>
<tr><td style="padding:16px 6px 0;font-size:11px;line-height:1.6;color:${C.ink2}">
<div style="font-weight:700;color:${C.ink}">BeeD Energy</div>
<div>${esc(legal)}</div>
<div><a href="mailto:${esc(email)}" style="color:${C.ink2}">${esc(email)}</a> · ${esc(phone)}</div>
<div style="padding-top:6px">${links.map(([k, v]) => `<a href="${esc(v)}" style="color:${C.ink2};text-decoration:underline">${esc(k)}</a>`).join(' · ')}</div>
${why ? `<div style="padding-top:6px">${esc(why)}</div>` : ''}
${m.optOut ? `<div style="padding-top:6px"><a href="${esc(m.optOut.href)}" style="color:${C.ink2};text-decoration:underline">${esc(m.optOut.label)}</a></div>` : ''}
</td></tr></table></td></tr></table></body></html>`;
  return { subject: m.subject.replace(/[\r\n]+/g, ' ').slice(0, 200), text: t.join('\n'), html };
}

const WHY: Record<Lang, { order: string; quote: string; alert: string }> = {
  sq: {
    order: 'Ky është një email shërbimi për porosinë tuaj në beedenergy.com. Nuk e keni bërë ju këtë porosi? Na shkruani dhe do ta shqyrtojmë menjëherë.',
    quote: 'Ky është një email shërbimi për kërkesën tuaj për ofertë në beedenergy.com.',
    alert: 'E morët këtë email sepse kërkuat një njoftim për çmimin. Ky është njoftimi i vetëm për këtë kërkesë.',
  },
  en: {
    order: 'This is a service email about your order on beedenergy.com. Didn’t place this order? Write to us and we will look into it right away.',
    quote: 'This is a service email about your quote request on beedenergy.com.',
    alert: 'You received this email because you asked for a price alert. This is the only email for that alert.',
  },
};

// ---------------------------------------------------------------- the data the templates take

export type OrderMail = {
  id: number; code: string; name: string; phone: string | null; email: string | null; city: string | null; address: string | null; notes: string | null;
  delivery_method: string; payment_method: string; subtotal_all: number; delivery_all: number; total_all: number; status?: string;
  items: { product_name: string; qty: number; line_total_all: number }[];
  link: string; // the customer's order page, with its key
};
export type QuoteMail = { id: number; code: string; name: string; phone: string | null; email: string | null; city: string | null; project_type: string; budget_all: number | null; details: string | null; link: string };

const PAY: Record<Lang, Record<string, string>> = {
  sq: { cod: 'Pagesë në dorëzim', bank: 'Transfertë bankare', card: 'Pagesë me kartë' },
  en: { cod: 'Cash on delivery', bank: 'Bank transfer', card: 'Card payment' },
};
const PROJECT: Record<Lang, Record<string, string>> = { sq: tp('sq').projects as Record<string, string>, en: tp('en').projects as Record<string, string> };
const TOPIC = tp('sq').topics as Record<string, string>;
const lines = (o: OrderMail, lang: Lang) => o.items.map((i) => ({ name: i.product_name, qty: i.qty, total: lekLong(i.line_total_all, lang) }));
/** "Arta, e morëm …" with a usable name, else the sentence as it is ("E morëm …"). */
const withName = (name: string | null | undefined, sentence: string) => {
  const n = safeName(name);
  return n ? `${n}, ${sentence.charAt(0).toLowerCase()}${sentence.slice(1)}` : sentence;
};

// ---------------------------------------------------------------- 1. order confirmation (customer)

export function tplOrderPlaced(lang: Lang, o: OrderMail, bank: Bank | null): Promise<Built> {
  const sq = lang === 'sq';
  const pickup = o.delivery_method === 'pickup';
  const rows: Row[] = [
    [sq ? 'Produktet' : 'Products', lekLong(o.subtotal_all, lang)],
    [sq ? 'Dërgesa' : 'Delivery', pickup ? (sq ? 'Tërheqje në magazinë' : 'Collect from our warehouse') : lekLong(o.delivery_all, lang)],
    [sq ? 'Pagesa' : 'Payment', PAY[lang][o.payment_method] ?? o.payment_method],
    [sq ? 'Gjithsej me TVSH' : 'Total incl. VAT', lekLong(o.total_all, lang)],
  ];
  const bankRows = o.payment_method === 'bank' && bank
    ? ([[sq ? 'Përfituesi' : 'Beneficiary', bank.beneficiary ?? ''], [sq ? 'Banka' : 'Bank', bank.bank ?? ''], ['IBAN', bank.iban ?? ''], ['SWIFT', bank.swift ?? ''], [sq ? 'Përshkrimi' : 'Reference', o.code]] as Row[]).filter(([, v]) => v)
    : null;
  return render({
    lang, audience: 'customer', why: WHY[lang].order,
    subject: sq ? `Porosia ${o.code} u mor` : `Order ${o.code} received`,
    preheader: sq ? `Gjithsej ${lekLong(o.total_all, lang)} · do t’ju njoftojmë për hapat kryesorë.` : `Total ${lekLong(o.total_all, lang)} · we will keep you posted on the main steps.`,
    heading: sq ? `Faleminderit për porosinë` : 'Thank you for your order',
    lead: withName(o.name, sq ? `E morëm porosinë ${o.code}. Do ta kontrollojmë dhe do t’ju shkruajmë për çdo hap kryesor.` : `We have received order ${o.code}. We will check it and e-mail you at each main step.`),
    items: lines(o, lang),
    rows,
    extra: bankRows ? { title: sq ? 'Pagesa me transfertë: shkruani kodin e porosisë si përshkrim' : 'Bank transfer: write the order code as the reference', rows: bankRows } : bankPendingExtra(lang, o),
    button: { label: sq ? 'Shikoni porosinë' : 'View your order', href: o.link },
    small: sq ? 'Lidhja hap porosinë tuaj pa fjalëkalim: mos ia jepni të tjerëve.' : 'The link opens your order without a password: do not share it.',
  });
}

// ---------------------------------------------------------------- 2. order update (customer): one layout for every change

/** What can change after the order is placed. "processing" sends nothing (it is an internal step). */
export type OrderEvent = 'confirmed' | 'shipped' | 'delivered' | 'cancelled' | 'timeout' | 'paid' | 'refund';
export const ORDER_EVENTS: OrderEvent[] = ['confirmed', 'shipped', 'delivered', 'cancelled', 'timeout', 'paid', 'refund'];
/** Panel status → the e-mail it sends (none for "new" and "processing"). */
export const eventForStatus = (status: string, note?: string | null): OrderEvent | null =>
  status === 'cancelled' ? (note && /^payment timeout$/i.test(note) ? 'timeout' : 'cancelled') : status === 'confirmed' || status === 'shipped' || status === 'delivered' ? status : null;

export function tplOrderUpdate(lang: Lang, o: OrderMail, ev: OrderEvent, note: string | null): Promise<Built> {
  const sq = lang === 'sq';
  const pickup = o.delivery_method === 'pickup';
  const total = lekLong(o.total_all, lang);
  const steps = sq ? ['E re', 'E konfirmuar', pickup ? 'Gati për tërheqje' : 'E dërguar', pickup ? 'E tërhequr' : 'E dorëzuar'] : ['New', 'Confirmed', pickup ? 'Ready to collect' : 'Shipped', pickup ? 'Collected' : 'Delivered'];
  const T: Record<OrderEvent, { title: string; lead: string; at?: number; stopped?: boolean }> = sq
    ? {
        confirmed: { title: 'Porosia u konfirmua', lead: pickup ? 'E konfirmuam porosinë tuaj. Do t’ju shkruajmë kur të jetë gati për t’u tërhequr.' : 'E konfirmuam porosinë tuaj dhe po e përgatisim. Do t’ju shkruajmë kur të dërgohet.', at: 1 },
        shipped: { title: pickup ? 'Porosia është gati për t’u tërhequr' : 'Porosia u dërgua', lead: pickup ? 'Porosia juaj është gati për t’u tërhequr në magazinë. Adresën dhe orarin e magazinës jua konfirmojmë në telefon.' : 'Porosia juaj u dërgua dhe është në rrugë. Zakonisht korrieri ju telefonon para dorëzimit.', at: 2 },
        delivered: { title: pickup ? 'Porosia u tërhoq' : 'Porosia u dorëzua', lead: 'Faleminderit që zgjodhët BeeD Energy. Si ju duken produktet? Një vlerësim i shkurtër në faqen e porosisë ndihmon klientët e tjerë.', at: 3 },
        cancelled: { title: 'Porosia u anulua', lead: 'Porosia juaj u anulua. Nëse e keni paguar tashmë, do t’ju kontaktojmë për kthimin e pagesës.', at: 0, stopped: true },
        timeout: { title: 'Porosia u anulua', lead: 'Pagesa me kartë nuk u krye në kohë, prandaj porosia u anulua automatikisht. Nëse ju është tërhequr ndonjë shumë, do t’jua kthejmë. Mund të bëni një porosi të re kur të doni.', at: 0, stopped: true },
        paid: { title: 'Pagesa u mor', lead: `E morëm pagesën prej ${total}. Faleminderit.` },
        refund: { title: 'Pagesa do t’ju kthehet', lead: `Pagesa juaj prej ${total} mbërriti pasi porosia ishte anuluar. Do t’jua kthejmë dhe do t’ju kontaktojmë për këtë.` },
      }
    : {
        confirmed: { title: 'Your order is confirmed', lead: pickup ? 'We have confirmed your order. We will write when it is ready to collect.' : 'We have confirmed your order and are preparing it. We will write when it ships.', at: 1 },
        shipped: { title: pickup ? 'Your order is ready to collect' : 'Your order has shipped', lead: pickup ? 'Your order is ready to collect from our warehouse. We will confirm the address and hours by phone.' : 'Your order is on its way. The courier usually calls before delivery.', at: 2 },
        delivered: { title: pickup ? 'Your order was collected' : 'Your order was delivered', lead: 'Thank you for choosing BeeD Energy. How do you like the products? A short review on your order page helps other customers.', at: 3 },
        cancelled: { title: 'Your order was cancelled', lead: 'Your order was cancelled. If you have already paid, we will contact you about the refund.', at: 0, stopped: true },
        timeout: { title: 'Your order was cancelled', lead: 'The card payment was not completed in time, so the order was cancelled automatically. If any amount was taken, we will refund it. You can place a new order whenever you like.', at: 0, stopped: true },
        paid: { title: 'Payment received', lead: `We have received your payment of ${total}. Thank you.` },
        refund: { title: 'Your payment will be refunded', lead: `Your payment of ${total} arrived after the order had been cancelled. We will refund it and contact you about it.` },
      };
  const e = T[ev];
  return render({
    lang, audience: 'customer', why: WHY[lang].order,
    subject: `${e.title} · ${o.code}`,
    preheader: e.lead.split('. ')[0] + '.',
    heading: e.title,
    lead: withName(o.name, e.lead),
    steps: e.at !== undefined ? { labels: e.stopped ? [sq ? 'E anuluar' : 'Cancelled'] : steps, at: e.stopped ? 0 : e.at, stopped: e.stopped } : undefined,
    quote: note && ev !== 'timeout' ? note : undefined,
    rows: [[sq ? 'Porosia' : 'Order', o.code], [sq ? 'Gjithsej' : 'Total', total]],
    button: { label: ev === 'delivered' ? (sq ? 'Lini një vlerësim' : 'Leave a review') : sq ? 'Shikoni porosinë' : 'View your order', href: o.link },
  });
}

// ---------------------------------------------------------------- 3. quote answer (customer)

export function tplQuoteAnswer(lang: Lang, q: QuoteMail, body: string, priceAll: number | null): Promise<Built> {
  const sq = lang === 'sq';
  return render({
    lang, audience: 'customer', why: WHY[lang].quote,
    subject: sq ? (priceAll ? `Oferta për kërkesën ${q.code}` : `Përgjigje për kërkesën ${q.code}`) : `Our answer to request ${q.code}`,
    preheader: priceAll ? (sq ? `Çmimi: ${lekLong(priceAll, lang)} me TVSH.` : `Price: ${lekLong(priceAll, lang)} incl. VAT.`) : sq ? 'BeeD Energy ju përgjigj.' : 'BeeD Energy has answered.',
    heading: sq ? 'Përgjigjja jonë për kërkesën tuaj' : 'Our answer to your request',
    lead: withName(q.name, sq ? `Faleminderit për kërkesën (${PROJECT.sq[q.project_type] ?? q.project_type}). Ja përgjigjja jonë:` : `Thank you for your request (${PROJECT.en[q.project_type] ?? q.project_type}). Here is our answer:`),
    quote: body,
    rows: priceAll ? [[sq ? 'Çmimi me TVSH' : 'Price incl. VAT', lekLong(priceAll, lang)]] : undefined,
    button: { label: sq ? 'Shikoni dhe përgjigjuni' : 'View and reply', href: q.link },
  });
}

// ---------------------------------------------------------------- 4. price drop (customer)

export function tplAlertDue(lang: Lang, name: string, slug: string, now: number, target: number, cancelUrl?: string): Promise<Built> {
  const sq = lang === 'sq';
  return render({
    lang, audience: 'customer', why: WHY[lang].alert,
    subject: sq ? `Çmimi ra: ${name}` : `Price drop: ${name}`,
    preheader: sq ? `Tani ${lekLong(now, lang)}, sa çmimi që kërkuat ose më poshtë.` : `Now ${lekLong(now, lang)}, at or below your target.`,
    heading: sq ? 'Çmimi që prisnit' : 'The price you were waiting for',
    lead: sq ? `Çmimi i produktit ${name} ra në ${lekLong(now, lang)}.` : `The price of ${name} has fallen to ${lekLong(now, lang)}.`,
    rows: [[sq ? 'Çmimi sot' : 'Price today', lekLong(now, lang)], [sq ? 'Çmimi që kërkuat' : 'Your target', lekLong(target, lang)]],
    button: { label: sq ? 'Shikoni produktin' : 'View the product', href: origin() + href(lang, 'product', { slug }) },
    optOut: cancelUrl ? { label: sq ? 'Anuloni këtë njoftim për çmimin' : 'Cancel this price alert', href: cancelUrl } : undefined,
  });
}

// ---------------------------------------------------------------- newsletter confirmation (customer, 2026-11-30)

/** The double opt-in link for the newsletter (lib/newsletter.ts), with the unsubscribe link in the footer line. */
export function tplNewsletterConfirm(lang: Lang, token: string): Promise<Built> {
  const sq = lang === 'sq';
  const base = origin() + href(lang, 'newsletter');
  const confirm = `${base}?t=${encodeURIComponent(token)}&a=confirm`;
  const stop = `${base}?t=${encodeURIComponent(token)}&a=stop`;
  return render({
    lang, audience: 'customer',
    why: sq
      ? `E morët këtë email sepse dikush e shkroi këtë adresë në formularin e buletinit në beedenergy.com. Nëse nuk ishit ju, mos bëni asgjë: pa konfirmim nuk ju shkruajmë më. Çregjistrohuni: ${stop}`
      : `You received this email because this address was entered in the newsletter form on beedenergy.com. If it wasn’t you, do nothing: without confirmation we will not write again. Unsubscribe: ${stop}`,
    subject: sq ? 'Konfirmoni abonimin te buletini i BeeD Energy' : 'Confirm your BeeD Energy newsletter subscription',
    preheader: sq ? 'Një klikim dhe do të merrni udhëzuesit e rinj dhe ofertat.' : 'One click and you will get our new guides and offers.',
    heading: sq ? 'Konfirmoni adresën tuaj' : 'Confirm your address',
    lead: sq
      ? 'Faleminderit që u regjistruat. Shtypni butonin për ta konfirmuar abonimin: do t’ju shkruajmë rreth një herë në muaj me udhëzuesit e rinj dhe ofertat.'
      : 'Thank you for signing up. Press the button to confirm: we will write about once a month with new guides and offers.',
    button: { label: sq ? 'Konfirmoni abonimin' : 'Confirm subscription', href: confirm },
    small: sq ? 'Lidhja vlen derisa ta përdorni. Mund të çregjistroheni në çdo kohë nga lidhja në fund të çdo emaili.' : 'The link works until you use it. You can unsubscribe at any time from the link at the end of every e-mail.',
  });
}

// ---------------------------------------------------------------- 5. new order (shop)

export function tplShopOrder(o: OrderMail): Promise<Built> {
  return render({
    lang: 'sq', audience: 'shop',
    subject: `Porosi e re ${o.code} · ${lekLong(o.total_all, 'sq')}`,
    preheader: `${o.name} · ${PAY.sq[o.payment_method] ?? o.payment_method} · ${o.delivery_method === 'pickup' ? 'tërheqje' : o.city ?? ''}`,
    heading: `Porosi e re ${o.code}`,
    lead: `${o.name} bëri një porosi prej ${lekLong(o.total_all, 'sq')}. Kontrollojeni dhe konfirmojeni në panel.`,
    items: lines(o, 'sq'),
    rows: [['Telefoni', o.phone ?? '—'], ['Email', o.email ?? '—'], ['Dërgesa', o.delivery_method === 'pickup' ? 'Tërheqje në magazinë' : [o.city, o.address].filter(Boolean).join(', ')], ['Pagesa', PAY.sq[o.payment_method] ?? o.payment_method], ['Gjithsej', lekLong(o.total_all, 'sq')]],
    quote: o.notes ?? undefined,
    button: { label: 'Hapeni në panel', href: `${origin()}/admin/orders/${o.id}` },
  });
}

// ---------------------------------------------------------------- 6. notice (shop): everything else, one layout

export type Notice =
  | { kind: 'quote'; q: QuoteMail }
  | { kind: 'quote-reply'; q: QuoteMail; body: string }
  | { kind: 'contact'; m: { name: string; email: string | null; phone?: string | null; topic: string; body: string } }
  | { kind: 'application'; a: { company: string; contact_name: string; email: string; phone?: string | null } }
  | { kind: 'review'; product: string; rating: number }
  | { kind: 'refund'; o: OrderMail; payRef: string };

export function tplShopNotice(n: Notice): Promise<Built> {
  const o = origin();
  const base = { lang: 'sq' as const, audience: 'shop' as const };
  switch (n.kind) {
    case 'quote': {
      const p = PROJECT.sq[n.q.project_type] ?? n.q.project_type;
      return render({ ...base, subject: `Kërkesë për ofertë ${n.q.code} · ${p}`, preheader: `${n.q.name} · ${n.q.city ?? ''}`, heading: 'Kërkesë e re për ofertë', lead: `${n.q.name} kërkon një ofertë për: ${p}.`, quote: n.q.details ?? undefined, rows: [['Telefoni', n.q.phone ?? '—'], ['Email', n.q.email ?? '—'], ['Qyteti', n.q.city ?? '—'], ...(n.q.budget_all ? ([['Buxheti', lekLong(n.q.budget_all, 'sq')]] as Row[]) : [])], button: { label: 'Përgjigjuni në panel', href: `${o}/admin/quotes/${n.q.id}` } });
    }
    case 'quote-reply':
      return render({ ...base, subject: `Klienti u përgjigj · ${n.q.code}`, preheader: n.body.slice(0, 90), heading: 'Klienti u përgjigj', lead: `${n.q.name} shkroi te kërkesa ${n.q.code}:`, quote: n.body, button: { label: 'Përgjigjuni në panel', href: `${o}/admin/quotes/${n.q.id}` } });
    case 'contact':
      return render({ ...base, subject: `Mesazh i ri nga ${n.m.name.replace(/[\r\n]+/g, ' ').slice(0, 60)}`, preheader: n.m.body.slice(0, 90), heading: 'Mesazh i ri', lead: `${n.m.name} ju shkroi nga faqja e kontaktit (${TOPIC[n.m.topic] ?? n.m.topic}):`, quote: n.m.body, rows: [['Email', n.m.email ?? '—'], ['Telefoni', n.m.phone ?? '—']], button: { label: 'Hapeni në panel', href: `${o}/admin/messages` }, small: 'Mund t’i përgjigjeni direkt këtij emaili.' });
    case 'application':
      return render({ ...base, subject: `Kërkesë nga një shitës: ${n.a.company.replace(/[\r\n]+/g, ' ').slice(0, 60)}`, preheader: `${n.a.contact_name} · ${n.a.email}`, heading: 'Kërkesë e re nga një shitës', lead: `Kompania ${n.a.company} kërkon të shesë në BeeD Energy.`, rows: [['Kontakti', n.a.contact_name], ['Email', n.a.email], ['Telefoni', n.a.phone ?? '—']], button: { label: 'Shqyrtojeni në panel', href: `${o}/admin/applications` } });
    case 'review':
      return render({ ...base, subject: `Vlerësim për miratim · ${n.product.slice(0, 60)} (${n.rating}/5)`, preheader: `${n.rating} nga 5 yje`, heading: 'Vlerësim i ri për miratim', lead: `Një blerës la ${n.rating} nga 5 yje për ${n.product}. Vlerësimi del në dyqan vetëm pasi ta miratoni.`, button: { label: 'Shqyrtojeni në panel', href: `${o}/admin/reviews` } });
    case 'refund':
      return render({ ...base, subject: `Duhet rimbursim · ${n.o.code}`, preheader: `${lekLong(n.o.total_all, 'sq')} për një porosi të anuluar`, heading: 'Duhet rimbursim', lead: `Një pagesë prej ${lekLong(n.o.total_all, 'sq')} mbërriti për porosinë ${n.o.code}, e cila ishte anuluar. Kthejani pagesën klientit.`, rows: [['Klienti', n.o.name], ['Telefoni', n.o.phone ?? '—'], ['Email', n.o.email ?? '—'], ['Referenca e pagesës', n.payRef]], button: { label: 'Hapeni në panel', href: `${o}/admin/orders/${n.o.id}` } });
  }
}

export function tplTest(): Promise<Built> {
  return render({ lang: 'sq', audience: 'shop', subject: 'Email prove nga BeeD Energy', preheader: 'Emaili i dyqanit funksionon.', heading: 'Emaili funksionon', lead: 'Nëse e lexoni këtë, dyqani mund të dërgojë email: klientët do të marrin njoftimet për porositë, ofertat dhe çmimet.' });
}

// ---------------------------------------------------------------- the catalogue, for the previews

/** Fictional example data only (no real customer, phone numbers that cannot be dialled, id 0). */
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
const PANEL = (lang: Lang) => (lang === 'sq' ? 'Panel diellor Jinko Tiger Neo 3.0, 670 W' : 'Jinko Tiger Neo 3.0 solar panel, 670 W');

/** The seven kinds (the newsletter confirmation since 2026-11-30), each with its variants (the order update has one per change). */
export type CatalogueEntry = { key: string; kind: string; to: 'customer' | 'shop'; title: [string, string]; when: [string, string]; build: (lang: Lang) => Promise<Built> };
const upd = (ev: OrderEvent, when: [string, string], extra: Partial<OrderMail> = {}, note: (l: Lang) => string | null = () => null): CatalogueEntry => ({
  key: `order-update-${ev}${extra.delivery_method === 'pickup' ? '-pickup' : ''}`, kind: 'order-update', to: 'customer', title: ['Përditësim i porosisë', 'Order update'], when,
  build: (l) => tplOrderUpdate(l, SAMPLE_ORDER(l, extra), ev, note(l)),
});
export const EMAIL_CATALOGUE: CatalogueEntry[] = [
  { key: 'order-placed', kind: 'order-placed', to: 'customer', title: ['Konfirmimi i porosisë', 'Order confirmation'], when: ['Sapo klienti bën porosinë (me kartë: pasi paguan)', 'As soon as the customer orders (by card: once paid)'], build: (l) => tplOrderPlaced(l, SAMPLE_ORDER(l), SAMPLE_BANK) },
  upd('confirmed', ['Kur e konfirmoni, me shënimin tuaj për klientin', 'When you confirm it, with your note for the customer'], {}, (l) => (l === 'sq' ? 'Do ta sjellim të martën paradite.' : 'We will deliver it on Tuesday morning.')),
  upd('shipped', ['Kur e shënoni “E dërguar”', 'When you mark it “Shipped”']),
  upd('shipped', ['Porosi me tërheqje, kur e shënoni “E dërguar”', 'A pickup order marked “Shipped”'], { delivery_method: 'pickup' }),
  upd('delivered', ['Kur e shënoni “E dorëzuar”, me ftesë për vlerësim', 'When you mark it “Delivered”, with a review invite']),
  upd('paid', ['Kur mbërrin pagesa', 'When the payment arrives']),
  upd('cancelled', ['Kur e anuloni', 'When you cancel it']),
  upd('timeout', ['Kur pagesa me kartë nuk kryhet në kohë', 'When a card payment is not completed in time'], { payment_method: 'card' }),
  upd('refund', ['Kur paguhet një porosi tashmë e anuluar', 'When a cancelled order is paid'], { payment_method: 'card' }),
  { key: 'quote-answer', kind: 'quote-answer', to: 'customer', title: ['Përgjigje për ofertën', 'Quote answer'], when: ['Kur i përgjigjeni një kërkese për ofertë', 'When you answer a quote request'], build: (l) => tplQuoteAnswer(l, SAMPLE_QUOTE(l), l === 'sq' ? 'Për çatinë tuaj ju sugjerojmë 6 kWp panele dhe një bateri 10 kWh. Çmimi përfshin instalimin.' : 'For your roof we suggest 6 kWp of panels and a 10 kWh battery. The price includes installation.', 850_000) },
  { key: 'alert-due', kind: 'alert-due', to: 'customer', title: ['Çmimi ra', 'Price drop'], when: ['Automatikisht, kur ulni çmimin deri te shuma që priste klienti', 'Automatically, when you lower the price to the customer’s target'], build: (l) => tplAlertDue(l, PANEL(l), 'jinko-tiger-neo-3-670', 10_900, 11_000, `${origin()}/api/price-alert/cancel?id=0&sig=shembull${l === 'en' ? '&l=en' : ''}`) },
  { key: 'newsletter-confirm', kind: 'newsletter-confirm', to: 'customer', title: ['Konfirmimi i buletinit', 'Newsletter confirmation'], when: ['Kur dikush regjistrohet te buletini (nga një artikull ose kalkulatori)', 'When someone signs up for the newsletter (from an article or the calculator)'], build: (l) => tplNewsletterConfirm(l, 'shembull-shembull-shembull') },
  { key: 'shop-order', kind: 'shop-order', to: 'shop', title: ['Porosi e re', 'New order'], when: ['Për çdo porosi të re', 'For every new order'], build: () => tplShopOrder(SAMPLE_ORDER('sq', { notes: 'Ju lutem më telefononi para dërgesës.' })) },
  { key: 'notice-quote', kind: 'shop-notice', to: 'shop', title: ['Njoftim', 'Notice'], when: ['Kërkesë e re për ofertë', 'New quote request'], build: () => tplShopNotice({ kind: 'quote', q: SAMPLE_QUOTE('sq') }) },
  { key: 'notice-quote-reply', kind: 'shop-notice', to: 'shop', title: ['Njoftim', 'Notice'], when: ['Klienti u përgjigj te një kërkesë', 'The customer replied on a request'], build: () => tplShopNotice({ kind: 'quote-reply', q: SAMPLE_QUOTE('sq'), body: 'Faleminderit. A mund ta instaloni në fillim të dhjetorit?' }) },
  { key: 'notice-contact', kind: 'shop-notice', to: 'shop', title: ['Njoftim', 'Notice'], when: ['Mesazh nga faqja e kontaktit', 'A contact-page message'], build: () => tplShopNotice({ kind: 'contact', m: { name: 'Blerina Dervishi', email: 'blerina@example.com', phone: '+355 69 000 0001', topic: 'buying', body: 'A keni pompa nxehtësie 9 kW në stok?' } }) },
  { key: 'notice-application', kind: 'shop-notice', to: 'shop', title: ['Njoftim', 'Notice'], when: ['Një kompani aplikon për të shitur', 'A company applies to sell'], build: () => tplShopNotice({ kind: 'application', a: { company: 'Shembull Solar sh.p.k.', contact_name: 'Gentian Leka', email: 'gentian@example.com', phone: '+355 67 000 0000' } }) },
  { key: 'notice-review', kind: 'shop-notice', to: 'shop', title: ['Njoftim', 'Notice'], when: ['Një blerës lë një vlerësim', 'A buyer leaves a review'], build: () => tplShopNotice({ kind: 'review', product: PANEL('sq'), rating: 5 }) },
  { key: 'notice-refund', kind: 'shop-notice', to: 'shop', title: ['Njoftim', 'Notice'], when: ['Pagesë për një porosi të anuluar', 'A payment for a cancelled order'], build: () => tplShopNotice({ kind: 'refund', o: SAMPLE_ORDER('sq', { payment_method: 'card' }), payRef: 'POK-000000' }) },
];

// ---------------------------------------------------------------- bank details not set yet (shop lane, 2026-11-30)
// While Settings → Bank has no IBAN, a bank-transfer order cannot show account details. The customer's confirmation then
// says the details follow shortly by phone or e-mail (with the amount and the reference to use), and the shop gets a
// notice to send them by hand (mail-events.ts bankDetailsMissing()).

/** The confirmation's payment block for a bank-transfer order when no IBAN is set; undefined for any other order. */
export function bankPendingExtra(lang: Lang, o: OrderMail): { title: string; rows: Row[] } | undefined {
  if (o.payment_method !== 'bank') return undefined;
  const sq = lang === 'sq';
  return {
    title: sq
      ? 'Të dhënat e llogarisë bankare jua dërgojmë së shpejti, në telefon ose me email. Porosinë e nisim kur të mbërrijë pagesa.'
      : 'We will send you the bank account details shortly, by phone or email. We ship the order once the payment arrives.',
    rows: [
      [sq ? 'Shuma' : 'Amount', lekLong(o.total_all, lang)],
      [sq ? 'Përshkrimi i transfertës' : 'Transfer reference', o.code],
    ],
  };
}

/** To the shop: a bank-transfer order came in while no IBAN is set, so someone must send the account details by hand. */
export function tplShopBankMissing(o: OrderMail): Promise<Built> {
  return render({
    lang: 'sq', audience: 'shop',
    subject: `Mungojnë të dhënat bankare · porosia ${o.code}`,
    preheader: `${o.name} zgjodhi transfertë bankare për ${lekLong(o.total_all, 'sq')}, por IBAN-i nuk është vendosur.`,
    heading: 'Dërgojini klientit të dhënat bankare',
    lead: `${o.name} zgjodhi transfertë bankare për porosinë ${o.code}, por te Cilësimet → Banka nuk ka IBAN. Klientit i thamë se do t’ia dërgojmë të dhënat së shpejti, në telefon ose me email. Vendoseni IBAN-in, që porositë e ardhshme ta shfaqin vetë.`,
    rows: [['Telefoni', o.phone ?? '—'], ['Email', o.email ?? '—'], ['Shuma', lekLong(o.total_all, 'sq')], ['Përshkrimi', o.code]],
    button: { label: 'Hapeni porosinë në panel', href: `${origin()}/admin/orders/${o.id}` },
  });
}

// ---------------------------------------------------------------- "tell me when it has a price" (shop lane, 2026-11-30)
// A product with no price yet offers an alert with no target: it is stored with this target, which any first price
// reaches, and the e-mail says the product now has a price instead of "the price dropped".

/** The stored target of a "when it has a price" alert (price_alerts.target_all); the form's 9-digit maximum. */
export const ANY_PRICE_TARGET = 999_999_999;

export function tplPricedNow(lang: Lang, name: string, slug: string, now: number, cancelUrl?: string): Promise<Built> {
  const sq = lang === 'sq';
  return render({
    lang, audience: 'customer', why: WHY[lang].alert,
    subject: sq ? `Tani me çmim: ${name}` : `Now priced: ${name}`,
    preheader: sq ? `Çmimi: ${lekLong(now, lang)} me TVSH.` : `Price: ${lekLong(now, lang)} incl. VAT.`,
    heading: sq ? 'Produkti që prisnit ka çmim' : 'The product you were waiting for has a price',
    lead: sq ? `${name} tani ka çmim në dyqan: ${lekLong(now, lang)} me TVSH.` : `${name} now has a price in the shop: ${lekLong(now, lang)} incl. VAT.`,
    rows: [[sq ? 'Çmimi sot' : 'Price today', lekLong(now, lang)]],
    button: { label: sq ? 'Shikoni produktin' : 'View the product', href: origin() + href(lang, 'product', { slug }) },
    optOut: cancelUrl ? { label: sq ? 'Anuloni këtë njoftim' : 'Cancel this alert', href: cancelUrl } : undefined,
  });
}
