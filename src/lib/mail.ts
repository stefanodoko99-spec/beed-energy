// E-mail out (2026-11-29, "clients purchasing ... can receive emails about order status and other things").
// SMTP through the shop's own mailbox (Hostinger: smtp.hostinger.com, port 465, the mailbox address and its password),
// set in the host's environment, never in the code:
//   SMTP_HOST, SMTP_PORT (465 = TLS from the start, 587 = STARTTLS), SMTP_USER, SMTP_PASS,
//   MAIL_FROM (default "BeeD Energy <SMTP_USER>"), SHOP_EMAIL (where the shop's own notices go; default the contact
//   e-mail in Settings, then SMTP_USER).
// Without them nothing is sent: each message is logged as "skipped" so the admin can see what would have gone out.
// Sending never throws and never holds up the page: send() logs, notify() fires and forgets.
import nodemailer, { type Transporter } from 'nodemailer';
import { get, run } from './db';
import { recordAlert } from './ops';
import { contactSettings } from './pages-db';

export type Mail = { to: string; subject: string; text: string; html: string; kind: string; ref?: string; replyTo?: string; headers?: Record<string, string> };

let transport: Transporter | null | undefined;
const CAPPED = new Set<string>(['newsletter-confirm']); // e-mails to addresses typed into public forms and not yet confirmed (the newsletter's confirmation link, 2026-11-30)

export function mailConfigured(): boolean {
  return !!(process.env.SMTP_HOST?.trim() && process.env.SMTP_USER?.trim() && process.env.SMTP_PASS);
}

function transporter(): Transporter | null {
  if (transport !== undefined) return transport;
  if (!mailConfigured()) return (transport = null);
  const port = Number(process.env.SMTP_PORT?.trim() || 465);
  transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST!.trim(),
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER!.trim(), pass: process.env.SMTP_PASS! },
    connectionTimeout: 15_000,
    greetingTimeout: 15_000,
    socketTimeout: 30_000,
  });
  return transport;
}

export function fromAddress(): string {
  const f = process.env.MAIL_FROM?.trim();
  if (f) return f;
  return `BeeD Energy <${process.env.SMTP_USER?.trim() || 'info@beedenergy.com'}>`;
}

/** Where the shop's own notices go (new order, new quote request, new message). */
export async function shopAddress(): Promise<string | null> {
  const env = process.env.SHOP_EMAIL?.trim();
  if (env) return env;
  const c = await contactSettings();
  return c.email?.trim() || process.env.SMTP_USER?.trim() || null;
}

const EMAIL_RE = /^[^\s@<>(),;:"\\]+@[^\s@<>(),;:"\\]+\.[^\s@<>(),;:"\\]+$/;
/** A single plain address, nothing that could add recipients or headers. */
export const validAddress = (s: string | null | undefined): s is string => !!s && s.length <= 254 && EMAIL_RE.test(s.trim());

/** Already sent once for this kind and ref (e.g. the confirmation for order:12)? */
export async function alreadySent(kind: string, ref: string): Promise<boolean> {
  return !!(await get("SELECT 1 FROM email_log WHERE kind = ? AND ref = ? AND status = 'sent' LIMIT 1", kind, ref));
}

/** Sends one message and logs it. Returns the logged status; never throws. */
export async function send(m: Mail): Promise<'sent' | 'failed' | 'skipped'> {
  const to = m.to?.trim();
  const subject = m.subject.replace(/[\r\n]+/g, ' ').slice(0, 200);
  if (!validAddress(to)) {
    await log(m.kind, String(to ?? ''), subject, m.ref, 'failed', 'invalid address');
    return 'failed';
  }
  // Receipts to addresses typed into public forms: at most 5 a day per address, so the forms cannot be used to flood
  // someone else's inbox. Order and quote e-mails and the shop's own notices are not capped.
  if (CAPPED.has(m.kind)) {
    const n = (await get<{ n: number }>("SELECT COUNT(*) AS n FROM email_log WHERE to_addr = ? AND kind IN ('contact-receipt', 'application-receipt', 'alert-saved', 'quote-received', 'newsletter-confirm') AND created_at >= datetime('now', '-1 day')", to))?.n ?? 0;
    if (n >= 5) {
      await log(m.kind, to, subject, m.ref, 'skipped', 'daily limit for this address');
      return 'skipped';
    }
  }
  const t = transporter();
  if (!t) {
    await log(m.kind, to, subject, m.ref, 'skipped', 'mail server not configured');
    return 'skipped';
  }
  try {
    await t.sendMail({ from: fromAddress(), to, subject, text: m.text, html: m.html, ...(validAddress(m.replyTo) ? { replyTo: m.replyTo.trim() } : {}), ...(m.headers ? { headers: m.headers } : {}) });
    await log(m.kind, to, subject, m.ref, 'sent', null);
    return 'sent';
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error(`[mail] ${m.kind} to ${to} failed: ${msg}`);
    await log(m.kind, to, subject, m.ref, 'failed', msg.slice(0, 500));
    await recordAlert('mail', `${m.kind}: ${msg}`); // the overview shows it; the address stays in the e-mail log
    return 'failed';
  }
}

async function log(kind: string, to: string, subject: string, ref: string | undefined, status: string, error: string | null) {
  try {
    await run('INSERT INTO email_log (kind, to_addr, subject, ref, status, error) VALUES (?, ?, ?, ?, ?, ?)', kind, to.slice(0, 254), subject, ref ?? null, status, error);
  } catch (e) {
    console.error('[mail] could not log', e);
  }
}

/** Runs an e-mail job after the response, so a slow mail server never slows a page. Errors are logged only. */
export function notify(job: () => Promise<unknown>): void {
  setTimeout(() => {
    job().catch((e) => console.error('[mail] job failed', e));
  }, 0);
}
