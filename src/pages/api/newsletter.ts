// Newsletter sign-up (components/Newsletter.astro, lib/newsletter.ts): honeypot, rate limit, consent checkbox, e-mail
// check, then a pending row and the confirmation e-mail, and PRG back to the page with ?buletin=<state>#buletini.
// The answer is "ok" for a new, pending or already confirmed address alike, and for bots, so nothing is revealed.
// The typed address never goes into the URL.
import type { APIRoute } from 'astro';
import { clientKey, isBot, rateLimited, str } from '../../lib/forms';
import { href } from '../../lib/i18n';
import { validAddress } from '../../lib/mail';
import { newsletterConfirm } from '../../lib/mail-events';
import { cleanSource, subscribe } from '../../lib/newsletter';

export const POST: APIRoute = async ({ request, redirect, clientAddress }) => {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return new Response('Bad request', { status: 400 });
  }
  const lang = str(form, 'lang', 2) === 'en' ? 'en' : 'sq';
  // back to the page the form was on: a path on this site only
  const backRaw = str(form, 'back', 600);
  let back = href(lang, 'blog');
  if (backRaw.startsWith('/') && !backRaw.startsWith('//') && !backRaw.includes('\\')) {
    const u = new URL(backRaw, 'http://x');
    u.searchParams.delete('buletin');
    back = u.pathname + u.search;
  }
  const to = (state: string) => `${back}${back.includes('?') ? '&' : '?'}buletin=${state}#buletini`;

  if (isBot(form)) return redirect(to('ok'), 303);
  if (rateLimited(`newsletter:${clientKey(request, clientAddress)}`, 5)) return redirect(to('rate'), 303);
  const email = str(form, 'email', 254).toLowerCase();
  if (!validAddress(email)) return redirect(to('email'), 303);
  if (form.get('consent') !== 'yes') return redirect(to('consent'), 303);

  const r = await subscribe(email, lang, cleanSource(str(form, 'source', 100)));
  if (!r) return redirect(to('email'), 303);
  if (r.send) newsletterConfirm(r.id);
  return redirect(to('ok'), 303);
};
