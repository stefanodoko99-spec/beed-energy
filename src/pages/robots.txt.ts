// /robots.txt: everything public may be crawled except the admin, the API and the dev pages; the sitemap is on the
// same origin as the request (or PUBLIC_ORIGIN, like the canonical tags and sitemap.xml.ts).
// The AI search and answer crawlers are named and welcomed one by one (2026-11-29, "seo geo aeo"): a crawler that
// finds its own group reads only that group, so each one repeats the same Disallow lines.
import type { APIRoute } from 'astro';

// /admin-main (the sign-in) is not named: Disallow: /admin already covers it as a prefix, and the page sends noindex.
const PRIVATE = ['/admin', '/api', '/dev', '/arka', '/en/checkout', '/porosia/', '/en/order/', '/oferta/', '/en/quote/'];
const AI_BOTS = [
  'Googlebot', 'Bingbot', 'Google-Extended', 'GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User',
  'PerplexityBot', 'Perplexity-User', 'Applebot', 'Applebot-Extended', 'DuckAssistBot', 'meta-externalagent', 'MistralAI-User', 'CCBot',
];

export const GET: APIRoute = ({ url, site }) => {
  const origin = site?.origin ?? url.origin;
  const rules = ['Allow: /', ...PRIVATE.map((p) => `Disallow: ${p}`)];
  const body = [
    ...AI_BOTS.map((b) => `User-agent: ${b}`),
    ...rules,
    '',
    'User-agent: *',
    ...rules,
    '',
    `Sitemap: ${origin}/sitemap.xml`,
    `Sitemap: ${origin}/sitemap-sq.xml`,
    `Sitemap: ${origin}/sitemap-en.xml`,
    '',
  ].join('\n');
  return new Response(body, { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
};
