// /llms.txt (llmstxt.org): a plain-text map of the site for AI answer engines (ChatGPT search, Claude, Perplexity,
// Gemini). Who runs the shop, what it sells, the pages worth citing in both languages, the shop shelves with live
// product counts and lowest prices, each city's solar yield, and the renewable-energy guide's FAQ in full (sourced
// answers, content/renewables.ts). Built from the live database, like the sitemaps (lib/sitemap.ts). Added 2026-11-29.
import type { APIRoute } from 'astro';
import { all } from '../lib/db';
import { categories } from '../lib/catalog';
import { href, type RouteKey } from '../lib/i18n';
import { FAQ } from '../content/renewables';
import { POSTS, POSTS_EN, plain } from '../lib/blog';

const PAGES: [RouteKey, string][] = [
  ['shop', 'Shop: every product by category, with prices in lekë (ALL)'],
  ['guide', 'Renewable energy in Albania: self-producer rules, ERE tariffs, solar yield, equipment, FAQ (sourced)'],
  ['calculator', 'Solar calculator: yearly production and savings for a roof in any Albanian city (PVGIS data)'],
  ['packages', 'Ready solar packages: panels, inverter and battery sized together'],
  ['quiz', 'Which system do I need? A short questionnaire'],
  ['builder', 'Build your own system: matching panels, inverter and battery'],
  ['quote', 'Request a quote'],
  ['installers', 'Installers'],
  ['blog', 'Blog: articles in Albanian on costs, tariffs, permits, batteries and heat pumps, each with sources'],
  ['about', 'About BeeD Energy'],
  ['contact', 'Contact'],
  ['terms', 'Terms of sale, returns and withdrawal'],
  ['privacy', 'Privacy'],
];

const lek = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

export const GET: APIRoute = async ({ url, site }) => {
  const o = site?.origin ?? url.origin;
  const [cats, cities] = await Promise.all([
    categories(),
    all<{ slug: string; name_en: string; pv_yield: number }>('SELECT slug, name_en, pv_yield FROM cities WHERE pv_yield IS NOT NULL ORDER BY sort'),
  ]);
  const products = cats.reduce((n, c) => n + (c.product_count ?? 0), 0);
  // the installer finder is listed only once it lists someone (the same rule as its noindex and the sitemap)
  const hasInstallers = (await all("SELECT 1 FROM sellers WHERE status = 'active' AND kind IN ('installer', 'contractor') LIMIT 1")).length > 0;
  const L: string[] = [
    '# BeeD Energy',
    '',
    `> BeeD Energy (${o}) is an online shop in Albania for solar panels, inverters, home batteries, heat pumps, EV chargers, solar water heaters and insulation, run by BeeD Consulting sh.p.k. (NIPT M41722050A, Tirana). Prices are in Albanian lekë (ALL). The site is in Albanian (main) and English (under /en).`,
    '',
    `- Operator: BeeD Consulting sh.p.k., Rruga Kongresi i Manastirit, Tiranë, Albania. Registered 22 May 2024.`,
    '- Contact: info@beedenergy.com, +355 68 514 4144',
    `- Catalogue: ${products} products in ${cats.length} categories; each product page lists its datasheet values.`,
    '- Delivery: to every part of Albania, priced by zone.',
    '',
    '## Main pages',
    '',
    ...PAGES.filter(([k]) => k !== 'installers' || hasInstallers).map(([k, d]) => `- [${d.split(':')[0]}](${o}${href('en', k)}): ${d}. Albanian: ${o}${href('sq', k)}`),
    '',
    '## Shop categories',
    '',
    ...cats
      .filter((c) => (c.product_count ?? 0) > 0)
      .map((c) => `- [${c.name_en}](${o}${href('en', 'category', { slug: c.slug_en })}) (${c.name_sq}): ${c.product_count} products${c.min_price ? `, from ${lek(c.min_price)} lekë` : ''}. Albanian: ${o}${href('sq', 'category', { slug: c.slug_sq })}`),
    '',
    '## Solar yield by city (PVGIS, kWh per kWp per year)',
    '',
    ...cities.map((c) => `- [${c.name_en}](${o}${href('en', 'solarCity', { slug: c.slug })}): ${Math.round(c.pv_yield)} kWh/kWp/year`),
    '',
    '## Frequently asked questions (Albania)',
    '',
    `Answers from the renewable-energy guide (${o}${href('en', 'guide')}#faq), each with its sources on that page.`,
    '',
    ...FAQ.flatMap((f) => [`### ${f.q.en}`, '', ...f.a.map((a) => a.en), '', `Sources: ${f.sources.map((s) => s.url).join(', ')}`, '']),
    '## Blog articles in English',
    '',
    ...POSTS_EN.map((p) => `- [${p.title}](${o}${href('en', 'blogPost', { slug: p.slug })}) (${p.publishedAt}): ${plain(p.description)}`),
    '',
    '## Blog articles (in Albanian)',
    '',
    ...POSTS.map((p) => `- [${p.title}](${o}${href('sq', 'blogPost', { slug: p.slug })}) (${p.publishedAt}): ${plain(p.description)}`),
    '',
    '## Optional',
    '',
    `- [Sitemap](${o}/sitemap.xml): every public page in both languages`,
    `- [Search](${o}${href('en', 'search')}?q=inverter): site search, ?q= query`,
    '',
  ];
  return new Response(L.join('\n'), { headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
};
