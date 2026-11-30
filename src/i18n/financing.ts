// Words for /financim and /en/financing (views/Financing.astro, audit #40, 2026-11-30). General options only: no bank,
// rate or offer is named that we have not checked on the lender's own site. The only programme named (EBRD GEFF) is
// linked to its official page with the date we checked it; its terms are left to that page and to the banks.
import type { Lang } from '../lib/i18n';

export const GEFF_URL = 'https://ebrdgeff.com/albania/';
export const GEFF_CHECKED = '2026-11-30';

const sq = {
  title: 'Si ta financoni sistemin diellor ose pompën e nxehtësisë',
  description: 'Mënyrat për të paguar një sistem diellor, bateri ose pompë nxehtësie në Shqipëri: pagesa në dorëzim, transferta bankare, karta, kreditë bankare dhe çfarë të pyesni bankën.',
  crumb: 'Financimi',
  eyebrow: 'Pagesa dhe financimi',
  h1: 'Si ta financoni',
  lede: 'Një sistem diellor, një bateri ose një pompë nxehtësie paguhet një herë dhe kursen për vite. Këtu janë mënyrat për ta paguar: ato që ofrojmë ne sot dhe ato që mund t’i kërkoni bankës suaj. Nuk japim norma interesi të bankave: ato ndryshojnë dhe i jep vetëm banka, me shkrim.',
  toc: 'Në këtë faqe',
  sections: {
    pay: 'Si mund të paguani te ne sot',
    loan: 'Kredi nga banka juaj',
    green: 'Programe për efiçencën e energjisë',
    instal: 'Pagesa me këste',
    math: 'Si ta krahasoni këstin me kursimin',
    next: 'Hapi i radhës',
  },
  pay: {
    intro: 'Në arkë mund të zgjidhni një nga tre mënyrat e mëposhtme. Për një projekt të madh me instalim, kërkoni më parë ofertë: aty bien dakord edhe për mënyrën dhe afatet e pagesës.',
    cod: (limit: string) => `Pagesë në dorëzim: paguani në lekë kur merrni porosinë, për porosi deri në ${limit}.`,
    bank: 'Transfertë bankare: për çdo shumë. Pas porosisë merrni të dhënat tona bankare dhe kodin e porosisë që shkruani në përshkrimin e transfertës.',
    card: 'Kartë debiti ose krediti (Visa, Mastercard): paguani në faqen e sigurt të ofruesit të pagesave. Nëse banka juaj ofron pagesë me këste për blerjet me kartë krediti, kushtet i vendos banka, jo ne.',
  },
  loan: {
    intro: 'Shumë familje e paguajnë një sistem diellor me një kredi nga banka e tyre: zakonisht një kredi konsumatore ose një kredi për rikonstruksionin e shtëpisë. Krahasoni të paktën dy banka dhe kërkoni çdo kusht me shkrim.',
    askTitle: 'Çfarë të pyesni bankën',
    ask: [
      'Norma efektive e interesit (NEI): përfshin interesin dhe tarifat, ndaj është shifra më e mirë për të krahasuar dy kredi.',
      'Shuma totale që do të paguani deri në fund, jo vetëm kësti mujor.',
      'Afati në muaj dhe nëse interesi është fiks apo ndryshon.',
      'Tarifat: e hapjes së kredisë, e mbylljes para afatit dhe e sigurimit.',
      'Garancitë që kërkon: rroga, hipoteka, një dorëzanës.',
      'Çfarë dokumentesh i duhen nga shitësi: shumë banka kërkojnë një ofertë me shkrim për pajisjet dhe instalimin.',
    ],
    offer: 'Ne ju japim një ofertë me shkrim, me pajisjet, instalimin dhe çmimin me TVSH, që mund t’ia çoni bankës. Kërkojeni nga formulari i ofertës dhe shkruani që do ta përdorni për kredi.',
  },
  green: {
    p1: 'BERZH-i (Banka Evropiane për Rindërtim dhe Zhvillim) ka programin GEFF, që përmes bankave partnere financon investime të familjeve për kursimin e energjisë. Faqja e programit për Shqipërinë shpjegon si aplikohet dhe cilat pajisje pranohen.',
    p2: 'Nuk e dimë nëse programi ka sot fonde të lira ose cilat banka e ofrojnë në degën tuaj: kontrollojeni në faqen zyrtare dhe pyesni bankën. Nëse ju duhet që pajisja të jetë në listën e programit, na e thoni në kërkesën për ofertë dhe do ta kontrollojmë për produktin që ju propozojmë.',
    link: 'Faqja zyrtare e GEFF për Shqipërinë',
    checked: (d: string) => `kontrolluar më ${d}`,
  },
  instal: {
    p: 'Sot nuk ofrojmë pagesë me këste si mundësi të zakonshme në arkë. Nëse ju intereson për një projekt të madh, për shembull pagesë në dy pjesë, para dhe pas instalimit, shkruajeni në kërkesën për ofertë: do t’ju themi nëse është e mundur për porosinë tuaj dhe, nëse po, kushtet do të jenë në ofertën me shkrim.',
  },
  math: {
    intro: 'Një kredi ka kuptim kur kësti mujor është afër kursimit mujor që sjell sistemi. Llogaritni kursimin me kalkulatorin diellor dhe krahasojeni me këstin që ju jep banka.',
    formula: 'Kësti mujor = S × i ÷ (1 − (1 + i)^−n), ku S është shuma e kredisë, i norma vjetore ÷ 12 dhe n numri i muajve.',
    exampleTitle: 'Shembull me norma të supozuara (jo ofertë bankare)',
    exampleIntro: (amount: string, years: number) => `Kredi ${amount}, për ${years} vjet. Normat më poshtë janë zgjedhur vetëm për të treguar llogaritjen; norma juaj do të jetë ajo që ju jep banka.`,
    head: ['Norma vjetore e supozuar', 'Kësti mujor', 'Totali i paguar'],
    note: 'Kursimi i kalkulatorit është një vlerësim me tarifat e ERE-s dhe prodhimin e PVGIS për qytetin tuaj, jo një premtim. Mos e zgjidhni kredinë vetëm nga kësti: krahasoni edhe totalin që paguani.',
  },
  next: {
    p: 'Na shkruani çfarë doni të instaloni dhe si mendoni ta paguani. Ju përgjigjemi me një ofertë me shkrim, që mund ta përdorni edhe për bankën.',
    quote: 'Kërkoni ofertë',
    calc: 'Llogaritni kursimin',
    packages: 'Shikoni paketat diellore',
  },
  tags: { fact: 'Fakt', tip: 'Këshillë', assumption: 'Supozim', warning: 'Kujdes' },
};

type Words = typeof sq;

const en: Words = {
  title: 'How to finance a solar system or a heat pump',
  description: 'Ways to pay for a solar system, battery or heat pump in Albania: cash on delivery, bank transfer, card, bank loans and what to ask your bank.',
  crumb: 'Financing',
  eyebrow: 'Payment and financing',
  h1: 'How to finance it',
  lede: 'A solar system, a battery or a heat pump is paid for once and saves for years. Here are the ways to pay: what we offer today and what you can ask your bank for. We do not quote bank interest rates: they change, and only the bank can give them, in writing.',
  toc: 'On this page',
  sections: {
    pay: 'How you can pay us today',
    loan: 'A loan from your bank',
    green: 'Energy-efficiency programmes',
    instal: 'Paying in instalments',
    math: 'How to compare the instalment with the saving',
    next: 'Next step',
  },
  pay: {
    intro: 'At checkout you can choose one of the three methods below. For a large project with installation, ask for a quote first: the payment method and terms are agreed there too.',
    cod: (limit: string) => `Cash on delivery: pay in lekë when the order arrives, for orders up to ${limit}.`,
    bank: 'Bank transfer: for any amount. After ordering you get our bank details and the order number to write in the transfer description.',
    card: 'Debit or credit card (Visa, Mastercard): pay on the payment provider’s secure page. If your bank offers instalments on credit-card purchases, the bank sets the terms, not us.',
  },
  loan: {
    intro: 'Many households pay for a solar system with a loan from their bank: usually a consumer loan or a home-renovation loan. Compare at least two banks and get every term in writing.',
    askTitle: 'What to ask your bank',
    ask: [
      'The annual percentage rate (in Albania “norma efektive e interesit”, NEI): it includes interest and fees, so it is the best figure for comparing two loans.',
      'The total you will pay by the end, not only the monthly instalment.',
      'The term in months and whether the rate is fixed or variable.',
      'The fees: for opening the loan, for repaying early and for insurance.',
      'The guarantees it asks for: salary, mortgage, a guarantor.',
      'Which documents it needs from the seller: many banks ask for a written offer for the equipment and installation.',
    ],
    offer: 'We give you a written offer, with the equipment, the installation and the price including VAT, that you can take to your bank. Ask for it through the quote form and say you will use it for a loan.',
  },
  green: {
    p1: 'The EBRD (European Bank for Reconstruction and Development) runs the GEFF programme, which finances households’ energy-saving investments through partner banks. The programme’s page for Albania explains how to apply and which equipment qualifies.',
    p2: 'We do not know whether the programme has funds available today or which banks offer it at your branch: check the official page and ask your bank. If you need the equipment to be on the programme’s list, tell us in your quote request and we will check it for the product we propose.',
    link: 'Official GEFF page for Albania',
    checked: (d: string) => `checked on ${d}`,
  },
  instal: {
    p: 'Today we do not offer instalments as a standard option at checkout. If you are interested for a large project, for example paying in two parts, before and after installation, say so in your quote request: we will tell you whether it is possible for your order and, if it is, the terms will be in the written offer.',
  },
  math: {
    intro: 'A loan makes sense when the monthly instalment is close to the monthly saving the system brings. Work out the saving with the solar calculator and compare it with the instalment your bank gives you.',
    formula: 'Monthly instalment = P × i ÷ (1 − (1 + i)^−n), where P is the loan amount, i the annual rate ÷ 12 and n the number of months.',
    exampleTitle: 'Example with assumed rates (not a bank offer)',
    exampleIntro: (amount: string, years: number) => `A loan of ${amount} over ${years} years. The rates below are chosen only to show the calculation; your rate is the one your bank gives you.`,
    head: ['Assumed annual rate', 'Monthly instalment', 'Total paid'],
    note: 'The calculator’s saving is an estimate from ERE tariffs and PVGIS production for your city, not a promise. Do not choose a loan by the instalment alone: compare the total you pay too.',
  },
  next: {
    p: 'Tell us what you want to install and how you plan to pay. We answer with a written offer that you can also use for the bank.',
    quote: 'Request a quote',
    calc: 'Work out the saving',
    packages: 'See the solar packages',
  },
  tags: { fact: 'Fact', tip: 'Tip', assumption: 'Assumption', warning: 'Caution' },
};

export const tf = (lang: Lang): Words => (lang === 'sq' ? sq : en);
