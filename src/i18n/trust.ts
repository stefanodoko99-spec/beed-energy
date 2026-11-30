// Words for the shop lane's additions (2026-11-30): the trust strip (seller, cash on delivery, returns, warranty), the
// minimum quantity in the buy box, products without a price, the cash-on-delivery limit explained before checkout, the
// return-cost line at checkout, one-seller wording and the WhatsApp/Viber contact buttons. Kept apart from shop.ts and
// checkout.ts so other edits to those files merge cleanly.
import type { Lang } from '../lib/i18n';

const sqYears = (n: number) => (n === 1 ? '1 vit' : `${n} vjet`);
const enYears = (n: number) => (n === 1 ? '1 year' : `${n} years`);

export const trust = {
  sq: {
    strip: {
      label: 'Shitësi, pagesa dhe kthimi',
      soldBy: (s: string) => `Shitet dhe dërgohet nga ${s}`,
      soldByMany: 'Çdo pako e shet dhe e dërgon shitësi i saj',
      verified: 'I verifikuar',
      cod: (limit: string) => `Pagesë në dorëzim për porosi deri në ${limit}`,
      returns: 'Kthim brenda 14 ditëve',
      warranty: (n: number) => `Garanci e prodhuesit: ${sqYears(n)}`,
      legal: 'Garanci ligjore: 2 vjet',
    },
    cod: {
      over: (limit: string) => `Kjo porosi kalon ${limit}, kufirin për pagesë në dorëzim. E paguani me transfertë bankare: të dhënat e llogarisë jua japim pas porosisë dhe porosia niset kur të mbërrijë pagesa.`,
      ok: (limit: string) => `Pagesa në dorëzim pranohet për porosi deri në ${limit}. Mbi këtë shumë paguhet me transfertë bankare.`,
      ask: 'Keni pyetje për pagesën? Na shkruani',
      packages: (limit: string) => `Pagesa në dorëzim pranohet për porosi deri në ${limit}. Paketat mbi këtë shumë paguhen me transfertë bankare: të dhënat e llogarisë jua japim pas porosisë.`,
      packageOver: (limit: string) => `Mbi ${limit}: paguhet me transfertë bankare.`,
    },
    qty: {
      // q: the quantity with its sale unit, "10 copë" / "50 m" (i18n/units.ts)
      add: (q: string, total: string) => `Shto ${q} · ${total}`,
      bar: (n: number) => `Shto ${n}`,
      barPrice: (q: string) => q,
      min: (q: string) => `Sasia minimale: ${q}`,
      per: (unit: string) => `${unit} për copë`,
    },
    noPrice: {
      alert: 'Njoftim kur të ketë çmim',
      intro: 'Ky produkt ende nuk ka çmim në dyqan. Lini emailin dhe ju shkruajmë një herë, kur të shtohet çmimi.',
      submit: 'Më njoftoni kur të ketë çmim',
      ok: 'U regjistrua. Do t’ju shkruajmë kur produkti të ketë çmim.',
      quote: 'Kërko ofertë',
    },
    // the return rule in /kushtet#kthimet (legal.ts): the buyer pays the return, never more than the order's delivery fee
    returnCost: ['Nëse hiqni dorë, kthimi ju kushton jo më shumë se dërgesa e kësaj porosie: ', '.'] as const,
    returnFree: 'Nëse hiqni dorë, kthimi nuk ju kushton asgjë, sepse dërgesa e kësaj porosie është falas.',
    returnPickup: 'Nëse hiqni dorë, e sillni produktin aty ku e tërhoqët, pa kosto kthimi.',
    offersIntroSolo: 'Çmimi për sasinë minimale, dërgesa në qytetin tuaj dhe totali.',
    chat: {
      title: 'Na shkruani në WhatsApp ose Viber',
      titleNoWa: 'Na shkruani në Viber ose na telefononi',
      text: 'Pyetni për një çmim, një produkt ose një porosi. Ju përgjigjemi në ditët e punës.',
      pill: 'Na shkruani',
      pillLabel: 'Na shkruani në WhatsApp',
      hello: (what: string | null) => (what ? `Përshëndetje, jam i interesuar për: ${what}` : 'Përshëndetje, kam një pyetje.'),
      page: (title: string, url: string) => `Përshëndetje, kam një pyetje për: ${title} – ${url}`,
    },
  },
  en: {
    strip: {
      label: 'Seller, payment and returns',
      soldBy: (s: string) => `Sold and shipped by ${s}`,
      soldByMany: 'Each parcel is sold and shipped by its seller',
      verified: 'Verified',
      cod: (limit: string) => `Cash on delivery for orders up to ${limit}`,
      returns: '14-day returns',
      warranty: (n: number) => `Manufacturer’s warranty: ${enYears(n)}`,
      legal: 'Legal guarantee: 2 years',
    },
    cod: {
      over: (limit: string) => `This order is over ${limit}, the limit for cash on delivery. You pay it by bank transfer: we give you the account details after you order, and the order ships when the payment arrives.`,
      ok: (limit: string) => `Cash on delivery is accepted for orders up to ${limit}. Above that, you pay by bank transfer.`,
      ask: 'Questions about paying? Write to us',
      packages: (limit: string) => `Cash on delivery is accepted for orders up to ${limit}. Packages above that are paid by bank transfer: we give you the account details after you order.`,
      packageOver: (limit: string) => `Over ${limit}: paid by bank transfer.`,
    },
    qty: {
      add: (q: string, total: string) => `Add ${q} · ${total}`,
      bar: (n: number) => `Add ${n}`,
      barPrice: (q: string) => q,
      min: (q: string) => `Minimum quantity: ${q}`,
      per: (unit: string) => `${unit} per piece`,
    },
    noPrice: {
      alert: 'Tell me when it has a price',
      intro: 'This product has no price in the shop yet. Leave your email and we will write to you once, when it gets a price.',
      submit: 'Tell me when it has a price',
      ok: 'Saved. We will write to you when the product has a price.',
      quote: 'Request a quote',
    },
    returnCost: ['If you withdraw, the return costs you no more than this order’s delivery: ', '.'] as const,
    returnFree: 'If you withdraw, the return costs you nothing, because this order’s delivery is free.',
    returnPickup: 'If you withdraw, you bring the goods back to where you collected them, at no return cost.',
    offersIntroSolo: 'The price for the minimum quantity, delivery to your city and the total.',
    chat: {
      title: 'Write to us on WhatsApp or Viber',
      titleNoWa: 'Write to us on Viber or call us',
      text: 'Ask about a price, a product or an order. We reply on working days.',
      pill: 'Write to us',
      pillLabel: 'Write to us on WhatsApp',
      hello: (what: string | null) => (what ? `Hello, I am interested in: ${what}` : 'Hello, I have a question.'),
      page: (title: string, url: string) => `Hello, I have a question about: ${title} – ${url}`,
    },
  },
} as const;

export type TrustWords = (typeof trust)['sq'];
export const tt = (lang: Lang): TrustWords => trust[lang] as unknown as TrustWords;
