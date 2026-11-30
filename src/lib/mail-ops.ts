// Reminders and recovery for the shop's e-mail (2026-11-30 audit), kept apart from mail-events.ts so the two can change
// independently. Same compact layout as every other e-mail (mail-templates.ts render()).
//
// The sweep (maybeMailSweep, started by the middleware, at most every 10 minutes, after the response) sends:
//   · the customer one payment reminder for a bank-transfer order still unpaid after 3 days (kind order-reminder)
//   · the shop one notice for a bank-transfer order still unpaid after 10 days: the owner decides whether to cancel,
//     nothing is cancelled automatically, since transfers can be slow (shop-notice, ref unpaid:ID)
//   · the shop one digest of the quote requests open for more than 24 hours (shop-notice, ref quote-digest; each quote
//     is listed once, mail_reminders remembers it)
//   · the customer one polite follow-up 5 days after the shop answered a quote and the customer has not replied
//     (kind quote-followup)
//   · price alerts that are due (a failed one is retried here instead of waiting for the next price change)
//   · one retry of an order confirmation or new-order notice that failed in the last day
// Nothing runs while the mail server is not configured (there is nothing to deliver, and the log would fill with
// "not sent" rows). Each reminder is deduplicated through the e-mail log; a reminder that keeps failing stops after
// 3 attempts a day. resendLogged() is the "Resend" button in Admin → E-mails.
import { all, get, run } from './db';
import { alreadySent, mailConfigured, send, shopAddress, validAddress } from './mail';
import { bankDetails } from './checkout-view';
import { href, type Lang } from './i18n';
import { lekLong } from './money';
import { tp } from '../i18n/pages';
import { L, origin, render, safeName, type Built, type CatalogueEntry, type Row } from './mail-templates';
import { orderPaid, orderPlaced, orderStatusChanged, paidAfterCancel, quoteAnswered, quoteBuyerReplied, quoteReceived, sendDueAlerts } from './mail-events';
import type { Bank } from './checkout-view';

export const REMIND_AFTER_DAYS = 3; // the customer's payment reminder
export const FLAG_AFTER_DAYS = 10; // the shop's "still unpaid" notice
const QUOTE_OPEN_HOURS = 24;
const FOLLOWUP_DAYS = 5;

const withName = (name: string | null | undefined, sentence: string) => {
  const n = safeName(name);
  return n ? `${n}, ${sentence.charAt(0).toLowerCase()}${sentence.slice(1)}` : sentence;
};
const PROJECT: Record<Lang, Record<string, string>> = { sq: tp('sq').projects as Record<string, string>, en: tp('en').projects as Record<string, string> };
const WHY: Record<Lang, { order: string; quote: string }> = {
  sq: { order: 'Ky është një email shërbimi për porosinë tuaj në beedenergy.com.', quote: 'Ky është një email shërbimi për kërkesën tuaj për ofertë në beedenergy.com.' },
  en: { order: 'This is a service e-mail about your order on beedenergy.com.', quote: 'This is a service e-mail about your quote request on beedenergy.com.' },
};

// ---------------------------------------------------------------- templates

export type ReminderOrder = { id: number; code: string; name: string; phone: string | null; email: string | null; total_all: number; created_at: string; link: string };
export type DigestQuote = { id: number; code: string; name: string; project_type: string; created_at: string };

const shortDate = (iso: string) => {
  const d = new Date(iso.replace(' ', 'T') + (iso.includes('Z') ? '' : 'Z'));
  return Number.isNaN(d.getTime()) ? iso.slice(0, 10) : `${String(d.getUTCDate()).padStart(2, '0')}.${String(d.getUTCMonth() + 1).padStart(2, '0')}.${d.getUTCFullYear()}`;
};

/** Customer: the bank transfer for this order has not arrived yet (sent once, 3 days after the order). */
export function tplPaymentReminder(lang: Lang, o: ReminderOrder, bank: Bank | null): Promise<Built> {
  const sq = lang === 'sq';
  const total = lekLong(o.total_all, lang);
  const bankRows = bank
    ? ([[sq ? 'Përfituesi' : 'Beneficiary', bank.beneficiary ?? ''], [sq ? 'Banka' : 'Bank', bank.bank ?? ''], ['IBAN', bank.iban ?? ''], ['SWIFT', bank.swift ?? ''], [sq ? 'Përshkrimi' : 'Reference', o.code]] as Row[]).filter(([, v]) => v)
    : null;
  return render({
    lang, audience: 'customer', why: WHY[lang].order,
    subject: sq ? `Kujtesë për pagesën · ${o.code}` : `Payment reminder · ${o.code}`,
    preheader: sq ? `Porosia ${o.code} pret ende transfertën bankare.` : `Order ${o.code} is still waiting for the bank transfer.`,
    heading: sq ? 'Porosia juaj pret pagesën' : 'Your order is waiting for payment',
    lead: withName(o.name, sq
      ? `Porosia ${o.code} prej ${total} është ende në pritje të transfertës bankare. Nëse e keni paguar tashmë, ju faleminderit: nuk keni nevojë të bëni asgjë.`
      : `Order ${o.code} for ${total} is still waiting for the bank transfer. If you have already paid, thank you: there is nothing more to do.`),
    rows: [[sq ? 'Porosia' : 'Order', o.code], [sq ? 'Për t’u paguar' : 'Amount due', total]],
    extra: bankRows ? { title: sq ? 'Pagesa me transfertë: shkruani kodin e porosisë si përshkrim' : 'Bank transfer: write the order code as the reference', rows: bankRows } : undefined,
    button: { label: sq ? 'Shikoni porosinë' : 'View your order', href: o.link },
    small: bankRows
      ? sq ? 'Nëse nuk doni ta vazhdoni porosinë, përgjigjuni këtij emaili dhe do ta anulojmë.' : 'If you no longer want the order, reply to this e-mail and we will cancel it.'
      : sq ? 'Për të dhënat bankare ose për ta anuluar porosinë, përgjigjuni këtij emaili ose na telefononi.' : 'For the bank details, or to cancel the order, reply to this e-mail or call us.',
  });
}

/** Shop: a bank-transfer order is still unpaid after 10 days. Nothing is cancelled: the owner decides. */
export function tplShopUnpaid(o: ReminderOrder, days: number): Promise<Built> {
  const total = lekLong(o.total_all, 'sq');
  return render({
    lang: 'sq', audience: 'shop',
    subject: `Pa pagesë prej ${days} ditësh · ${o.code}`,
    preheader: `${o.name} · ${total} · transferta bankare nuk ka mbërritur`,
    heading: 'Transferta nuk ka mbërritur',
    lead: `Porosia ${o.code} prej ${total} pret transfertën bankare që prej ${days} ditësh dhe stoku i saj mbetet i rezervuar. Kontrolloni llogarinë bankare: nëse pagesa ka ardhur, shënojeni porosinë si të paguar; përndryshe telefononi klientin ose anulojeni porosinë. Faqja nuk e anulon vetë.`,
    rows: [['Klienti', o.name], ['Telefoni', o.phone ?? '—'], ['Email', o.email ?? '—'], ['Porosia u bë më', shortDate(o.created_at)]],
    button: { label: 'Hapeni në panel', href: `${origin()}/admin/orders/${o.id}` },
  });
}

/** Shop: the quote requests open for more than 24 hours, in one e-mail. */
export function tplQuoteDigest(qs: DigestQuote[]): Promise<Built> {
  const n = qs.length;
  return render({
    lang: 'sq', audience: 'shop',
    subject: n === 1 ? `1 kërkesë për ofertë pret përgjigje · ${qs[0].code}` : `${n} kërkesa për ofertë presin përgjigje`,
    preheader: n === 1 ? `${qs[0].name} pret prej më shumë se 24 orësh.` : 'Disa klientë presin prej më shumë se 24 orësh.',
    heading: n === 1 ? 'Një kërkesë pret përgjigje' : `${n} kërkesa presin përgjigje`,
    lead: n === 1 ? 'Kjo kërkesë për ofertë është hapur më shumë se 24 orë më parë dhe ende nuk ka përgjigje:' : 'Këto kërkesa për ofertë janë hapur më shumë se 24 orë më parë dhe ende nuk kanë përgjigje:',
    rows: qs.slice(0, 20).map((q) => [`${q.code} · ${q.name}`, `${PROJECT.sq[q.project_type] ?? q.project_type} · ${shortDate(q.created_at)}`] as Row),
    button: { label: 'Përgjigjuni në panel', href: `${origin()}/admin/quotes?status=open` },
    small: n > 20 ? `Edhe ${n - 20} të tjera në panel.` : undefined,
  });
}

/** Customer: one polite follow-up, 5 days after the shop answered and the customer has not written back. */
export function tplQuoteFollowup(lang: Lang, q: { code: string; name: string; project_type: string; link: string }): Promise<Built> {
  const sq = lang === 'sq';
  const p = PROJECT[lang][q.project_type] ?? q.project_type;
  return render({
    lang, audience: 'customer', why: WHY[lang].quote,
    subject: sq ? `Keni pyetje për ofertën? · ${q.code}` : `Any questions about our quote? · ${q.code}`,
    preheader: sq ? 'Jemi këtu nëse doni të ndryshoni diçka në ofertë.' : 'We are here if you would like to change anything in the quote.',
    heading: sq ? 'Keni ndonjë pyetje për ofertën?' : 'Any questions about our quote?',
    lead: withName(q.name, sq
      ? `Disa ditë më parë ju dërguam përgjigjen tonë për kërkesën ${q.code} (${p}). Nëse keni pyetje ose doni të ndryshojmë diçka, na shkruani te faqja e kërkesës dhe do t’ju përgjigjemi.`
      : `A few days ago we sent you our answer to request ${q.code} (${p}). If you have questions or would like us to change anything, write to us on the request’s page and we will answer.`),
    button: { label: sq ? 'Shikoni ofertën dhe përgjigjuni' : 'View the quote and reply', href: q.link },
    small: sq ? 'Kjo është e vetmja kujtesë që ju dërgojmë për këtë kërkesë.' : 'This is the only reminder we will send about this request.',
  });
}

// ---------------------------------------------------------------- one send each, deduplicated

/** Attempts (any result) for this kind and ref in the last day: a reminder that keeps failing stops at 3. */
async function attemptsToday(kind: string, ref: string): Promise<number> {
  return (await get<{ n: number }>("SELECT COUNT(*) AS n FROM email_log WHERE kind = ? AND ref = ? AND created_at >= datetime('now', '-1 day')", kind, ref))?.n ?? 0;
}

async function reminderOrder(orderId: number): Promise<(ReminderOrder & { lang: Lang; status: string; payment_method: string; payment_status: string }) | null> {
  const r = await get<any>('SELECT id, code, token, name, phone, email, total_all, created_at, lang, status, payment_method, payment_status FROM orders WHERE id = ?', orderId);
  if (!r) return null;
  const lang = L(r.lang);
  return { ...r, lang, link: origin() + href(lang, 'order', { code: r.code }, { k: r.token }) };
}

const awaitingTransfer = (o: { payment_method: string; payment_status: string; status: string }) => o.payment_method === 'bank' && o.payment_status === 'pending' && o.status !== 'cancelled';

export async function sendPaymentReminder(orderId: number): Promise<'sent' | 'failed' | 'skipped' | 'no'> {
  const o = await reminderOrder(orderId);
  if (!o || !awaitingTransfer(o) || !validAddress(o.email)) return 'no';
  const ref = `order:${o.id}`;
  if (await alreadySent('order-reminder', ref)) return 'no';
  return send({ to: o.email, ...(await tplPaymentReminder(o.lang, o, await bankDetails())), kind: 'order-reminder', ref });
}

export async function sendShopUnpaid(orderId: number): Promise<'sent' | 'failed' | 'skipped' | 'no'> {
  const o = await reminderOrder(orderId);
  const shop = await shopAddress();
  if (!o || !shop || !awaitingTransfer(o)) return 'no';
  const ref = `unpaid:${o.id}`;
  if (await alreadySent('shop-notice', ref)) return 'no';
  const days = Math.max(FLAG_AFTER_DAYS, Math.floor((Date.now() - Date.parse(o.created_at.replace(' ', 'T') + 'Z')) / 864e5));
  return send({ to: shop, ...(await tplShopUnpaid(o, days)), kind: 'shop-notice', ref, replyTo: validAddress(o.email) ? o.email : undefined });
}

/** The quotes open for more than 24 h that no digest has listed yet, in one e-mail; each is then remembered. */
export async function sendQuoteDigest(): Promise<'sent' | 'failed' | 'skipped' | 'no'> {
  const shop = await shopAddress();
  if (!shop) return 'no';
  const qs = await all<DigestQuote>(
    `SELECT q.id, q.code, q.name, q.project_type, q.created_at FROM quote_requests q
      WHERE q.status = 'open' AND q.created_at <= datetime('now', ?) AND q.created_at >= datetime('now', '-30 days')
        AND NOT EXISTS (SELECT 1 FROM mail_reminders r WHERE r.kind = 'quote-open' AND r.ref = CAST(q.id AS TEXT))
      ORDER BY q.created_at`,
    `-${QUOTE_OPEN_HOURS} hours`,
  );
  if (!qs.length) return 'no';
  const status = await send({ to: shop, ...(await tplQuoteDigest(qs)), kind: 'shop-notice', ref: 'quote-digest' });
  if (status === 'sent') for (const q of qs) await run("INSERT OR IGNORE INTO mail_reminders (kind, ref) VALUES ('quote-open', ?)", String(q.id));
  return status;
}

export async function sendQuoteFollowup(quoteId: number): Promise<'sent' | 'failed' | 'skipped' | 'no'> {
  const q = await get<any>('SELECT id, code, token, name, email, project_type, lang, status FROM quote_requests WHERE id = ?', quoteId);
  if (!q || q.status !== 'answered' || !validAddress(q.email)) return 'no';
  const ref = `quote:${q.id}`;
  if (await alreadySent('quote-followup', ref)) return 'no';
  const lang = L(q.lang);
  return send({ to: q.email, ...(await tplQuoteFollowup(lang, { ...q, link: origin() + href(lang, 'quoteThread', { code: q.code }, { k: q.token }) })), kind: 'quote-followup', ref });
}

// ---------------------------------------------------------------- the sweep

async function sweep(): Promise<void> {
  if (!mailConfigured()) return;

  // 1. bank transfers: the customer's reminder after 3 days (orders up to 14 days old, so a deploy never e-mails
  //    customers about old orders), the shop's notice after 10 days (up to 60 days old)
  const remind = await all<{ id: number }>(
    `SELECT id FROM orders WHERE payment_method = 'bank' AND payment_status = 'pending' AND status != 'cancelled'
        AND created_at <= datetime('now', ?) AND created_at >= datetime('now', '-14 days')`,
    `-${REMIND_AFTER_DAYS} days`,
  );
  for (const o of remind) if ((await attemptsToday('order-reminder', `order:${o.id}`)) < 3) await sendPaymentReminder(o.id);
  const flag = await all<{ id: number }>(
    `SELECT id FROM orders WHERE payment_method = 'bank' AND payment_status = 'pending' AND status != 'cancelled'
        AND created_at <= datetime('now', ?) AND created_at >= datetime('now', '-60 days')`,
    `-${FLAG_AFTER_DAYS} days`,
  );
  for (const o of flag) if ((await attemptsToday('shop-notice', `unpaid:${o.id}`)) < 3) await sendShopUnpaid(o.id);

  // 2. quotes: the shop's digest, then the customers' follow-up (the last message is the shop's, 5 to 21 days old)
  if ((await attemptsToday('shop-notice', 'quote-digest')) < 3) await sendQuoteDigest();
  const quiet = await all<{ id: number }>(
    `SELECT q.id FROM quote_requests q
      WHERE q.status = 'answered' AND q.email IS NOT NULL
        AND (SELECT m.author_role FROM messages m WHERE m.thread_type = 'rfq' AND m.thread_id = q.id ORDER BY m.created_at DESC, m.id DESC LIMIT 1) IN ('admin', 'seller')
        AND (SELECT MAX(m.created_at) FROM messages m WHERE m.thread_type = 'rfq' AND m.thread_id = q.id) BETWEEN datetime('now', '-21 days') AND datetime('now', ?)`,
    `-${FOLLOWUP_DAYS} days`,
  );
  for (const q of quiet) if ((await attemptsToday('quote-followup', `quote:${q.id}`)) < 3) await sendQuoteFollowup(q.id);

  // 3. price alerts that are due (sendDueAlerts caps a failing alert at 3 attempts a day)
  sendDueAlerts();

  // 4. one retry of an order confirmation or new-order notice that failed in the last day
  const failed = await all<{ id: number; ref: string }>(
    `SELECT f.id, f.ref FROM email_log f
      WHERE f.kind IN ('order-placed', 'shop-order') AND f.status = 'failed' AND f.ref LIKE 'order:%' AND f.created_at >= datetime('now', '-1 day')
        AND NOT EXISTS (SELECT 1 FROM email_log s WHERE s.kind = f.kind AND s.ref = f.ref AND s.status = 'sent')
        AND NOT EXISTS (SELECT 1 FROM mail_reminders r WHERE r.kind = 'mail-retry' AND r.ref = CAST(f.id AS TEXT))`,
  );
  for (const f of failed) {
    const claimed = await run("INSERT OR IGNORE INTO mail_reminders (kind, ref) VALUES ('mail-retry', ?)", String(f.id));
    const m = /^order:(\d+)$/.exec(f.ref);
    if (claimed.changes === 1 && m) orderPlaced(Number(m[1])); // deduplicated on each part already sent
  }
}

let lastSweep = 0;
let sweeping = false;
/** Started by the middleware on every request; runs at most every 10 minutes per server process, after the response. */
export function maybeMailSweep(): void {
  const now = Date.now();
  if (sweeping || now - lastSweep < 10 * 60 * 1000) return;
  lastSweep = now;
  sweeping = true;
  setTimeout(() => {
    sweep()
      .catch((e) => console.error('[mail-ops] sweep failed', e))
      .finally(() => {
        sweeping = false;
      });
  }, 0);
}

// ---------------------------------------------------------------- Admin → E-mails: resend

const RESEND: [string, RegExp][] = [
  ['order-placed', /^order:\d+$/],
  ['shop-order', /^order:\d+$/],
  ['order-update', /^order:\d+:.+$/],
  ['order-reminder', /^order:\d+$/],
  ['quote-answer', /^quote:\d+$/],
  ['quote-followup', /^quote:\d+$/],
  ['alert-due', /^alert:\d+$/],
  ['shop-notice', /^(?:quote:\d+|quote-reply:\d+|refund:order:\d+:.+|unpaid:\d+|quote-digest)$/],
];
/** Whether a logged e-mail that did not go out can be sent again from the log (its data still exists in the database). */
export const canResend = (kind: string, ref: string | null | undefined) => !!ref && RESEND.some(([k, re]) => k === kind && re.test(ref));

/**
 * Sends a failed or skipped e-mail again, rebuilt from the current data. Safe to press twice: the order e-mails are
 * deduplicated on a sent copy, and a row that a later copy already replaced is refused.
 * 'queued': on its way (the result appears in the log); 'done': a later copy was already sent; 'no': cannot be resent.
 */
export async function resendLogged(logId: number): Promise<'queued' | 'done' | 'no'> {
  const r = await get<{ id: number; kind: string; ref: string | null; status: string }>('SELECT id, kind, ref, status FROM email_log WHERE id = ?', logId);
  if (!r || r.status === 'sent' || !canResend(r.kind, r.ref)) return 'no';
  const ref = r.ref!;
  if (await get("SELECT 1 FROM email_log WHERE kind = ? AND ref = ? AND status = 'sent' AND id > ? LIMIT 1", r.kind, ref, r.id)) return 'done';
  const num = (re: RegExp) => Number(re.exec(ref)?.[1]);
  // these kinds are sent once per ref: a copy that went out since (or before) means there is nothing to resend
  const once = !['quote-answer', 'alert-due'].includes(r.kind) && !(r.kind === 'shop-notice' && (ref.startsWith('quote-reply:') || ref === 'quote-digest'));
  if (once && (await alreadySent(r.kind, ref))) return 'done';
  switch (r.kind) {
    case 'order-placed':
    case 'shop-order':
      orderPlaced(num(/^order:(\d+)$/));
      return 'queued';
    case 'order-update': {
      const m = /^order:(\d+):(.+)$/.exec(ref)!;
      const id = Number(m[1]);
      const key = m[2];
      if (key === 'paid') orderPaid(id);
      else if (key.startsWith('refund:')) paidAfterCancel(id, key.slice(7));
      else {
        const ev = await get<{ note: string | null }>('SELECT note FROM order_events WHERE order_id = ? AND status = ? ORDER BY id DESC LIMIT 1', id, key);
        orderStatusChanged(id, key, ev?.note ?? null);
      }
      return 'queued';
    }
    case 'order-reminder':
      void sendPaymentReminder(num(/^order:(\d+)$/));
      return 'queued';
    case 'quote-answer': {
      const id = num(/^quote:(\d+)$/);
      const m = await get<{ body: string; price_all: number | null }>("SELECT body, price_all FROM messages WHERE thread_type = 'rfq' AND thread_id = ? AND author_role != 'buyer' ORDER BY id DESC LIMIT 1", id);
      if (!m) return 'no';
      quoteAnswered(id, m.body, m.price_all);
      return 'queued';
    }
    case 'quote-followup':
      void sendQuoteFollowup(num(/^quote:(\d+)$/));
      return 'queued';
    case 'alert-due': {
      const a = await get<{ product_id: number }>('SELECT product_id FROM price_alerts WHERE id = ? AND notified_at IS NULL', num(/^alert:(\d+)$/));
      if (!a) return 'no';
      sendDueAlerts(a.product_id);
      return 'queued';
    }
    case 'shop-notice': {
      let m: RegExpExecArray | null;
      if ((m = /^quote:(\d+)$/.exec(ref))) quoteReceived(Number(m[1]));
      else if ((m = /^refund:order:(\d+):(.+)$/.exec(ref))) paidAfterCancel(Number(m[1]), m[2]);
      else if ((m = /^unpaid:(\d+)$/.exec(ref))) void sendShopUnpaid(Number(m[1]));
      else if (ref === 'quote-digest') void sendQuoteDigest();
      else if ((m = /^quote-reply:(\d+)$/.exec(ref))) {
        const b = await get<{ body: string }>("SELECT body FROM messages WHERE thread_type = 'rfq' AND thread_id = ? AND author_role = 'buyer' ORDER BY id DESC LIMIT 1", Number(m[1]));
        if (!b) return 'no';
        quoteBuyerReplied(Number(m[1]), b.body);
      }
      return 'queued';
    }
  }
  return 'no';
}

/** E-mails that failed in the last 7 days and were not sent since (a later copy with the same kind and ref). */
export async function failedLastWeek(): Promise<number> {
  try {
    return (
      (await get<{ n: number }>(
        `SELECT COUNT(*) AS n FROM email_log f WHERE f.status = 'failed' AND f.created_at >= datetime('now', '-7 days')
            AND NOT EXISTS (SELECT 1 FROM email_log s WHERE s.kind = f.kind AND s.ref IS f.ref AND s.status = 'sent' AND s.id > f.id)`,
      ))?.n ?? 0
    );
  } catch {
    return 0;
  }
}

// ---------------------------------------------------------------- previews (Admin → E-mails), fictional data only

const SAMPLE: (lang: Lang) => ReminderOrder = (lang) => ({
  id: 0, code: 'BD-2611-00042', name: 'Arben Hoxha', phone: '+355 69 000 0000', email: 'arben@example.com', total_all: 388_500, created_at: '2026-11-20 09:30:00',
  link: `${origin()}${href(lang, 'order', { code: 'BD-2611-00042' }, { k: 'shembull' })}`,
});
const SAMPLE_BANK: Bank = { beneficiary: 'BeeD Consulting sh.p.k.', bank: 'Banka e shembullit', iban: 'AL00 0000 0000 0000 0000 0000 0000', swift: 'XXXXALTR' };
export const OPS_CATALOGUE: CatalogueEntry[] = [
  { key: 'order-reminder', kind: 'order-reminder', to: 'customer', title: ['Kujtesë për pagesën', 'Payment reminder'], when: [`Një herë, kur transferta nuk ka ardhur pas ${REMIND_AFTER_DAYS} ditësh`, `Once, when the transfer has not arrived after ${REMIND_AFTER_DAYS} days`], build: (l) => tplPaymentReminder(l, SAMPLE(l), SAMPLE_BANK) },
  { key: 'quote-followup', kind: 'quote-followup', to: 'customer', title: ['Kujtesë për ofertën', 'Quote follow-up'], when: [`Një herë, ${FOLLOWUP_DAYS} ditë pas përgjigjes suaj, nëse klienti nuk është përgjigjur`, `Once, ${FOLLOWUP_DAYS} days after your answer, if the customer has not replied`], build: (l) => tplQuoteFollowup(l, { code: 'RFQ-2611-00007', name: 'Elira Kola', project_type: 'solar', link: `${origin()}${href(l, 'quoteThread', { code: 'RFQ-2611-00007' }, { k: 'shembull' })}` }) },
  { key: 'notice-unpaid', kind: 'shop-notice', to: 'shop', title: ['Njoftim', 'Notice'], when: [`Porosi me transfertë ende e papaguar pas ${FLAG_AFTER_DAYS} ditësh`, `A bank-transfer order still unpaid after ${FLAG_AFTER_DAYS} days`], build: () => tplShopUnpaid(SAMPLE('sq'), FLAG_AFTER_DAYS) },
  { key: 'notice-quote-digest', kind: 'shop-notice', to: 'shop', title: ['Njoftim', 'Notice'], when: ['Kërkesa për ofertë pa përgjigje pas 24 orësh', 'Quote requests unanswered after 24 hours'], build: () => tplQuoteDigest([{ id: 0, code: 'RFQ-2611-00007', name: 'Elira Kola', project_type: 'solar', created_at: '2026-11-26 10:15:00' }, { id: 0, code: 'RFQ-2611-00008', name: 'Dritan Meta', project_type: 'heat-pump', created_at: '2026-11-27 16:40:00' }]) },
];
