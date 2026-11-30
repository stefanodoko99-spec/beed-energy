// Content-Security-Policy for HTML pages. The only inline scripts are the two snippets that have to run
// before first paint; they live here as strings so the layouts emit exactly the text we hash.
// Every other script is a file ('self'): astro.config sets assetsInlineLimit 0 so the build never
// inlines a bundled script into the page. JSON and JSON-LD <script> blocks are data, not code.
import { createHash } from 'node:crypto';

/** Reads the Stop-animations choice (or reduced motion) and marks <html> before the first paint. */
export const MOTION_SCRIPT =
  "(function(){var d=document.documentElement;d.classList.add('js');var off=false;" +
  "try{off=localStorage.getItem('beed-motion')==='off'}catch(e){}" +
  "if(!off&&window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)off=true;" +
  "d.setAttribute('data-motion',off?'off':'on')})();";

/**
 * On the page with the intro (home), since the 2026-11-30 performance audit: the intro is a 0.8 s CSS sting
 * (components/Loader.astro, styles/loader.css) that plays only where it hides a slow start. Once per browser
 * session (the beed_intro session cookie, which also tells Site.astro to stop sending its template), never with
 * motion off or when the address points into the page, and only when the hero photo has not painted 300 ms in;
 * on a fast load nobody waits for it. html.loader-run holds the hero's entrance (home.css) until the curtain lifts.
 */
export const LOADER_SCRIPT =
  "(function(){var d=document.documentElement,c=document.cookie.indexOf('beed_intro=1')>-1;" +
  "document.cookie='beed_intro=1;path=/;SameSite=Lax';if(c||d.getAttribute('data-motion')==='off'||location.hash)return;" +
  "setTimeout(function(){var t=document.querySelector('template[data-loader-tpl]'),h=document.querySelector('.vhero__img');" +
  "if(!t||!document.body||(h&&h.complete&&h.naturalWidth))return;document.body.prepend(t.content.cloneNode(true));" +
  "var l=document.body.firstElementChild;d.classList.add('loader-run');" +
  "setTimeout(function(){d.classList.remove('loader-run')},550);setTimeout(function(){l.remove()},850)},300)})();";

const sha = (s: string) => `'sha256-${createHash('sha256').update(s, 'utf8').digest('base64')}'`;
/** Speculation rules for every public page (Site.astro): prefetch internal links on hover or press, never prerender. */
export const SPECULATION = JSON.stringify({
  prefetch: [
    {
      where: {
        and: [
          { href_matches: '/*' },
          { not: { href_matches: ['/api/*', '/admin*', '/dev/*', '/media/*', '/arka', '/en/checkout', '/shporta', '/en/cart', '/porosia/*', '/en/order/*', '/oferta/*', '/en/quote/*'] } },
          { not: { selector_matches: '[rel~=nofollow], [download], [target=_blank]' } },
        ],
      },
      eagerness: 'moderate',
    },
  ],
});

const SCRIPT_HASHES = [sha(MOTION_SCRIPT), sha(LOADER_SCRIPT), sha(SPECULATION)];

/** The POK card form is on pokpay.io; the checkout's 303 to it is a form submission redirect. */
export function contentSecurityPolicy(opts: { pok: boolean }): string {
  return [
    "default-src 'self'",
    `script-src 'self' ${SCRIPT_HASHES.join(' ')}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    `form-action 'self'${opts.pok ? ' https://pokpay.io https://*.pokpay.io' : ''}`,
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "object-src 'none'",
  ].join('; ');
}
