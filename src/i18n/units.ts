// The unit a product is sold in (products.sale_unit, migrations/0010) and the English units of the spec table
// (spec_attributes.unit_en, migrations/0009). Kept in its own file so the shop and admin texts merge cleanly.
import type { Lang } from '../lib/i18n';

export const SALE_UNITS = ['cope', 'm', 'thes', 'pako', 'shufer', 'm2'] as const;
export type SaleUnit = (typeof SALE_UNITS)[number];

export function saleUnit(v: unknown): SaleUnit {
  return (SALE_UNITS as readonly string[]).includes(String(v)) ? (v as SaleUnit) : 'cope';
}

type UnitWords = {
  /** "5 copë", "12 m", "2 thasë" */
  qty: (n: number) => string;
  /** after a price: "për copë", "për metër" */
  per: string;
  /** admin select */
  name: string;
};

const sq: Record<SaleUnit, UnitWords> = {
  cope: { qty: (n) => `${n} copë`, per: 'për copë', name: 'Copë' },
  m: { qty: (n) => `${n} m`, per: 'për metër', name: 'Metër (m)' },
  thes: { qty: (n) => (n === 1 ? '1 thes' : `${n} thasë`), per: 'për thes', name: 'Thes' },
  pako: { qty: (n) => `${n} pako`, per: 'për pako', name: 'Pako' },
  shufer: { qty: (n) => (n === 1 ? '1 shufër' : `${n} shufra`), per: 'për shufër', name: 'Shufër' },
  m2: { qty: (n) => `${n} m²`, per: 'për m²', name: 'Metër katror (m²)' },
};

const en: Record<SaleUnit, UnitWords> = {
  cope: { qty: (n) => (n === 1 ? '1 pc' : `${n} pcs`), per: 'per piece', name: 'Piece' },
  m: { qty: (n) => `${n} m`, per: 'per metre', name: 'Metre (m)' },
  thes: { qty: (n) => (n === 1 ? '1 bag' : `${n} bags`), per: 'per bag', name: 'Bag' },
  pako: { qty: (n) => (n === 1 ? '1 pack' : `${n} packs`), per: 'per pack', name: 'Pack' },
  shufer: { qty: (n) => (n === 1 ? '1 bar' : `${n} bars`), per: 'per bar', name: 'Bar' },
  m2: { qty: (n) => `${n} m²`, per: 'per m²', name: 'Square metre (m²)' },
};

export const unitWords = (lang: Lang, u: unknown): UnitWords => (lang === 'sq' ? sq : en)[saleUnit(u)];

/** UN/CEFACT codes for schema.org referenceQuantity; units without a common code are left out. */
export const UNIT_CODE: Partial<Record<SaleUnit, string>> = { m: 'MTR', m2: 'MTK', thes: 'BG', pako: 'PK' };

/** English for the spec units the admin types in Albanian, used when spec_attributes.unit_en is empty. */
const SPEC_UNIT_EN: Record<string, string> = { vjet: 'years', vit: 'year', orë: 'h', ditë: 'days', muaj: 'months' };

export function specUnit(a: { unit: string; unit_en?: string | null }, lang: Lang, value?: number): string {
  if (lang === 'sq' || !a.unit) return a.unit ?? '';
  const u = a.unit_en || SPEC_UNIT_EN[a.unit] || a.unit;
  return value === 1 && u === 'years' ? 'year' : u;
}

export const unitsText = {
  sq: {
    toOrder: 'Me porosi',
    stockN: (q: string) => `Ka stok: ${q}`,
    tier: (q: string, p: string) => `nga ${q}: ${p}`,
    forQty: (q: string) => `për ${q}`,
    min: (q: string) => `Sasia minimale: ${q}`,
    admin: {
      saleUnit: 'Njësia e shitjes',
      saleUnitHint: 'Çmimi, stoku, sasia minimale dhe shporta numërohen në këtë njësi, p.sh. kabllo me metër.',
      specEn: (label: string) => `${label} (anglisht)`,
      specEnHint: 'Shfaqet në faqen angleze. Bosh: shfaqet teksti shqip.',
    },
  },
  en: {
    toOrder: 'To order',
    stockN: (q: string) => `In stock: ${q}`,
    tier: (q: string, p: string) => `from ${q}: ${p}`,
    forQty: (q: string) => `for ${q}`,
    min: (q: string) => `Minimum quantity: ${q}`,
    admin: {
      saleUnit: 'Sale unit',
      saleUnitHint: 'Price, stock, minimum quantity and the basket count in this unit, e.g. cable by the metre.',
      specEn: (label: string) => `${label} (English)`,
      specEnHint: 'Shown on the English page. Empty: the Albanian text is shown.',
    },
  },
} as const;

export const tu = (lang: Lang) => unitsText[lang];
