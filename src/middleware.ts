import { defineMiddleware } from 'astro:middleware';
import { langFromPath } from './lib/i18n';
import { readSession } from './lib/auth';
import { contentSecurityPolicy } from './lib/csp';
import { isHttps } from './lib/origin';
import { maybeSweepUnpaidCardOrders } from './lib/orders';
import { maybeMaintenance } from './lib/ops';
import { maybeMailSweep } from './lib/mail-ops';
import { paymentMode } from './lib/payments';
import { rememberQueryCity } from './lib/city-pref';
import { displayFor, withDisplay } from './lib/currency';

// The sign-in lives at /admin-main (2026-11-29, the owner's choice). Signed out, every /admin page answers 404 rather
// than sending visitors to the sign-in, so the panel's address is not given away.
const LOGIN = '/admin-main';
const PUBLIC_ADMIN = new Set(['/admin/logout']);
const CITY_PAGES = /^(?:\/produkt\/[^/]+|\/en\/product\/[^/]+|\/shporta|\/en\/cart|\/kalkulatori-diellor|\/en\/solar-calculator|\/paketa-diellore|\/en\/solar-packages)\/?$/;

export const onRequest = defineMiddleware(async (ctx, next) => {
  const { pathname } = ctx.url;
  // one address: www.beedenergy.com answers too (wrangler.jsonc) and sends visitors to the bare domain
  if (ctx.url.hostname.startsWith('www.')) {
    return new Response(null, { status: 301, headers: { Location: `https://${ctx.url.hostname.slice(4)}${pathname}${ctx.url.search}` } });
  }
  ctx.locals.lang = langFromPath(pathname);
  ctx.locals.user = null;

  // Card orders nobody paid give their stock back; throttled to once every 5 minutes. It runs alongside the
  // request (a Node server keeps it going after the response); a failure is logged, never thrown at the visitor.
  void maybeSweepUnpaidCardOrders();
  // Hourly, after the response: expired sessions and old rate-limit rows out, the daily backup (lib/ops.ts).
  maybeMaintenance();
  // Every 10 minutes, after the response: payment and quote reminders, due price alerts, one retry of a failed
  // order e-mail (lib/mail-ops.ts). Nothing runs while no mail server is configured.
  maybeMailSweep();

  const isLogin = pathname === LOGIN || pathname === `${LOGIN}/`;
  const isAdmin = pathname === '/admin' || pathname.startsWith('/admin/') || isLogin;
  const isAdminApi = pathname.startsWith('/api/admin/');
  if (isAdmin || isAdminApi) {
    ctx.locals.user = await readSession(ctx.cookies);
    if (!ctx.locals.user && !isLogin && !PUBLIC_ADMIN.has(pathname)) {
      if (isAdminApi) return new Response(JSON.stringify({ error: 'auth' }), { status: 401, headers: { 'content-type': 'application/json' } });
      return ctx.rewrite('/404');
    }
  }

  // A city chosen on a product, basket, calculator or packages page (?qyteti= / ?city=) becomes the default for the
  // basket and the checkout (src/lib/city-pref.ts).
  if (ctx.request.method === 'GET' && CITY_PAGES.test(pathname)) await rememberQueryCity(ctx.url, ctx.cookies);

  // lekë or euros on this page (lib/currency.ts): every price formatted while it renders follows the visitor's choice
  const display = await displayFor(ctx.cookies, pathname);
  ctx.locals.display = display;
  const res = await withDisplay(display, () => next());
  const h = res.headers;
  h.set('X-Content-Type-Options', 'nosniff');
  // strict-origin-when-cross-origin keeps the Origin header on same-site form posts; no-referrer would send Origin: null.
  h.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  h.set('X-Frame-Options', 'DENY');
  h.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(self)');
  h.set('Cross-Origin-Opener-Policy', 'same-origin');
  // Same policy in dev and production: the dev server's scripts are files too ('self'), and its
  // HMR socket is same-origin (connect-src 'self' covers ws: on the same host in CSP 3).
  if ((h.get('content-type') ?? '').includes('text/html')) h.set('Content-Security-Policy', contentSecurityPolicy({ pok: paymentMode() === 'pok' }));
  // two years, every subdomain, preload-ready (2026-11-30 audit). includeSubDomains forces https on every subdomain:
  // check none needs plain http before submitting the domain at hstspreload.org
  if (isHttps(ctx.url, ctx.request)) h.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
  if (isAdmin || isAdminApi) {
    h.set('Cache-Control', 'no-store');
    h.set('X-Robots-Tag', 'noindex, nofollow');
  }
  // the dev pages (OG image, house test bench) are never indexed, even if one is reachable
  if (pathname === '/dev' || pathname.startsWith('/dev/')) h.set('X-Robots-Tag', 'noindex, nofollow');
  return res;
});
