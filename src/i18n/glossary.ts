// Words for the glossary page (/fjalori, /en/glossary; views/Glossary.astro). The terms themselves live in
// src/content/glossary.ts.
import type { Lang } from '../lib/i18n';

const sq = {
  title: 'Fjalori i energjisë diellore dhe efikasitetit',
  description: (n: number) => `${n} terma të shpjeguar thjesht: kWp, inverter hibrid, MPPT, bateri LFP, vetëprodhues, OSSH, SCOP, EPS, vlera U, karikues Type 2 dhe të tjera.`,
  crumb: 'Fjalori',
  eyebrow: 'Fjalori',
  h1: 'Fjalori i energjisë',
  lede: (n: number) => `${n} fjalë që i hasni kur blini panele, bateri, pompa nxehtësie, izolim ose karikues makine, të shpjeguara shkurt dhe thjesht. Çdo term çon te artikulli, kategoria ose produkti ku mësoni më shumë.`,
  azTitle: 'Nga A te Zh',
  topicsTitle: 'Temat',
  count: (n: number) => (n === 1 ? '1 term' : `${n} terma`),
  otherLang: 'EN',
  more: 'Lexoni më shumë',
  see: 'Shihni edhe',
  source: 'Burimi',
  checked: 'kontrolluar më 30 nëntor 2026',
  article: 'Artikull',
  shelf: 'Kategori',
  product: 'Produkt',
  tool: 'Mjet',
  city: (name: string) => `Prodhimi diellor në ${name}`,
  routes: {
    calculator: 'Kalkulatori diellor',
    guide: 'Udhëzuesi i energjisë së rinovueshme',
    quiz: 'Cili sistem më duhet?',
    builder: 'Ndërtoni sistemin tuaj',
    financing: 'Financimi',
    installers: 'Instaluesit',
  },
  next: {
    title: 'Nga fjalët te shifrat',
    p: 'Llogaritni sa prodhon një sistem në qytetin tuaj, ose lexoni udhëzuesin hap pas hapi për t’u bërë vetëprodhues.',
  },
  top: 'Kthehu te indeksi',
};

type Words = typeof sq;

const en: Words = {
  title: 'Solar and energy efficiency glossary',
  description: (n: number) => `${n} terms explained plainly: kWp, hybrid inverter, MPPT, LFP battery, self-producer, OSSH, SCOP, EPS, U-value, Type 2 charger and more.`,
  crumb: 'Glossary',
  eyebrow: 'Glossary',
  h1: 'Energy glossary',
  lede: (n: number) => `The ${n} words you meet when you buy solar panels, batteries, heat pumps, insulation or an EV charger, explained briefly and plainly. Each term leads to the article, shop category or product where you can read more.`,
  azTitle: 'A to Z',
  topicsTitle: 'Topics',
  count: (n: number) => (n === 1 ? '1 term' : `${n} terms`),
  otherLang: 'SQ',
  more: 'Read more',
  see: 'See also',
  source: 'Source',
  checked: 'checked on 30 November 2026',
  article: 'Article',
  shelf: 'Category',
  product: 'Product',
  tool: 'Tool',
  city: (name: string) => `Solar output in ${name}`,
  routes: {
    calculator: 'Solar calculator',
    guide: 'Renewable energy guide',
    quiz: 'Which system do I need?',
    builder: 'Build your system',
    financing: 'Financing',
    installers: 'Installers',
  },
  next: {
    title: 'From words to figures',
    p: 'Work out what a system produces in your city, or read the step-by-step guide to becoming a self-producer.',
  },
  top: 'Back to the index',
};

export const tg = (lang: Lang): Words => (lang === 'sq' ? sq : en);
