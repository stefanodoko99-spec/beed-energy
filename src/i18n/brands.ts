// Words for the brand pages: /markat and /en/brands (views/Brands.astro), /markat/:slug and /en/brands/:slug
// (views/Brand.astro), plus the brand links on the product and shop pages. Albanian first, then English.
// BRAND_FACTS: the "about the brand" paragraph, only with what the maker's own website says (checked on CHECKED, the
// page linked as the source). A brand that is not here gets no paragraph: nothing is written from memory.
import type { Lang } from '../lib/i18n';

export const BRAND_FACTS_CHECKED = '2026-11-30';

export type BrandFact = {
  /** the maker's official website (Organization sameAs) */
  site: string;
  /** the page the facts were read on */
  source: string;
  sq: string;
  en: string;
};

/** keyed by brandSlug */
export const BRAND_FACTS: Record<string, BrandFact> = {
  fronius: {
    site: 'https://www.fronius.com',
    source: 'https://www.fronius.com/en/about-us',
    sq: 'Fronius është një kompani me seli në Wels të Austrisë, me histori që nga viti 1945. Punon në teknologjinë e saldimit, në fotovoltaikë dhe në karikimin e baterive. Në fushën e energjisë diellore bën inverterë, sisteme ruajtjeje të energjisë dhe karikues për makina elektrike.',
    en: 'Fronius is a company based in Wels, Austria, whose history goes back to 1945. It works in welding technology, photovoltaics and battery charging technology. For solar energy it makes inverters, energy storage systems and EV chargers.',
  },
  sma: {
    site: 'https://www.sma.de',
    source: 'https://www.sma.de/en/company',
    sq: 'SMA Solar Technology ka selinë në Niestetal të Gjermanisë. Është e specializuar në zgjidhje fotovoltaike dhe të ruajtjes së energjisë: inverterë fotovoltaikë, inverterë hibridë dhe për bateri, bateri diellore dhe karikues për makina elektrike.',
    en: 'SMA Solar Technology is headquartered in Niestetal, Germany. It specialises in photovoltaic and storage solutions: PV inverters, hybrid and battery inverters, solar batteries and EV charging.',
  },
  goodwe: {
    site: 'https://en.goodwe.com',
    source: 'https://en.goodwe.com/about-us',
    sq: 'GoodWe u themelua në vitin 2010 dhe e përshkruan veten si prodhues inverterësh fotovoltaikë dhe ofrues zgjidhjesh për energjinë. Përveç inverterëve, ofron bateri, karikues për makina elektrike dhe pompa nxehtësie.',
    en: 'GoodWe was founded in 2010 and describes itself as a PV inverter manufacturer and smart energy solution provider. Besides inverters it offers batteries, EV chargers and heat pumps.',
  },
  'k2-systems': {
    site: 'https://www.k2-systems.com',
    source: 'https://www.k2-systems.com/en/company',
    sq: 'K2 Systems është një kompani me seli në Renningen të Gjermanisë, e specializuar në sisteme montimi për panelet diellore në çati.',
    en: 'K2 Systems is a company from Renningen, Germany, specialising in roof-mounting systems for solar panels.',
  },
  rockwool: {
    site: 'https://www.rockwool.com',
    source: 'https://www.rockwool.com/group/about-us/',
    sq: 'ROCKWOOL i bën produktet e saj nga guri: lesh guri për izolimin e ndërtesave, si dhe për izolimin industrial e teknik. Leshi i gurit është material rezistent ndaj zjarrit.',
    en: 'ROCKWOOL makes its products from stone: stone wool for building insulation and for industrial and technical insulation, a fire-resilient material.',
  },
  vaillant: {
    site: 'https://www.vaillant-group.com',
    source: 'https://www.vaillant-group.com/unser-unternehmen/auf-einen-blick/',
    sq: 'Vaillant Group është një kompani familjare e themeluar në vitin 1874, me seli në Remscheid të Gjermanisë. Zhvillon dhe prodhon produkte për ngrohjen, ventilimin dhe klimatizimin, mes tyre pompa nxehtësie.',
    en: 'Vaillant Group is a family company founded in 1874 and headquartered in Remscheid, Germany. It develops and makes heating, ventilation and air-conditioning products, heat pumps among them.',
  },
  'trina-solar': {
    site: 'https://www.trinasolar.com',
    source: 'https://www.trinasolar.com/en-glb/about-us',
    sq: 'Trina Solar u themelua në vitin 1997 dhe ka selinë globale në Changzhou të Kinës. Merret kryesisht me produkte fotovoltaike, ruajtje energjie, zgjidhje sistemi dhe shërbime dixhitale për energjinë.',
    en: 'Trina Solar was founded in 1997 and has its global headquarters in Changzhou, China. It works mainly in PV products, energy storage, system solutions and digital energy services.',
  },
  'jinko-solar': {
    site: 'https://www.jinkosolar.com',
    source: 'https://www.jinkosolar.com/en/site/aboutus',
    sq: 'JinkoSolar e përshkruan veten si prodhues modulesh fotovoltaike dhe integrues sistemesh për ruajtjen e energjisë. Panelet e saj të tipit N shiten me emrin Tiger Neo.',
    en: 'JinkoSolar describes itself as a PV module manufacturer and energy storage system integrator. Its N-type panels are sold as Tiger Neo.',
  },
  'canadian-solar': {
    site: 'https://www.canadiansolar.com',
    source: 'https://www.canadiansolar.com/about-us/',
    sq: 'Canadian Solar e përshkruan veten si furnizues i integruar zgjidhjesh diellore dhe për ruajtjen e energjisë: bën module diellore, inverterë dhe sisteme baterish.',
    en: 'Canadian Solar describes itself as an integrated solar and energy storage solutions supplier: it makes solar modules, inverters and battery storage systems.',
  },
  rec: {
    site: 'https://www.recgroup.com',
    source: 'https://www.recgroup.com/en/about-rec',
    sq: 'REC Group u themelua në vitin 1996. Ka selinë në Norvegji dhe selinë operative në Singapor. Prodhon panele diellore dhe materiale për to.',
    en: 'REC Group was founded in 1996. It is headquartered in Norway, with operational headquarters in Singapore, and makes solar panels and solar materials.',
  },
  sika: {
    site: 'https://www.sika.com',
    source: 'https://www.sika.com/en/about-us.html',
    sq: 'Sika AG ka selinë në Baar të Zvicrës. Bën produkte kimike për ndërtimin, mes tyre aditivë për betonin, sisteme për çatitë, sisteme hidroizolimi dhe ngjitës ndërtimi.',
    en: 'Sika AG is headquartered in Baar, Switzerland. It makes construction products, among them concrete admixtures, roof systems, waterproofing systems and construction adhesives.',
  },
  philips: {
    site: 'https://www.signify.com',
    source: 'https://www.signify.com/global/our-company',
    sq: 'Signify, emri në kllapë pas markës, është një kompani ndriçimi me adresë në Eindhoven të Holandës. U nda nga Royal Philips dhe është e listuar në bursën Euronext të Amsterdamit që nga maji 2016. Bën ndriçues, llamba LED, elektronikë ndriçimi dhe sisteme të lidhura ndriçimi.',
    en: 'Signify, the name in brackets after the brand, is a lighting company with its address in Eindhoven, the Netherlands. It was spun off from Royal Philips and has been listed on Euronext Amsterdam since May 2016. It makes luminaires, LED lamps, lighting electronics and connected lighting.',
  },
  austrotherm: {
    site: 'https://www.austrotherm.at',
    source: 'https://www.austrotherm.at/',
    sq: 'Austrotherm GmbH ka adresën në Waldegg/Wopfing të Austrisë. Bën materiale izoluese, kryesisht pllaka polistireni të ekstruduar (XPS) dhe të zgjeruar (EPS).',
    en: 'Austrotherm GmbH has its address in Waldegg/Wopfing, Austria. It makes insulation, mainly extruded (XPS) and expanded (EPS) polystyrene boards.',
  },
  'kurum-international': {
    site: 'https://www.kurum.al',
    source: 'https://www.kurum.al/',
    sq: 'Kurum International sh.a. është një kompani shqiptare me qendër në Elbasan, në ish-Kombinatin Metalurgjik. Ka katër linja: përpunimin e hekurit, gazet industriale (oksigjen dhe azot), gëlqeren e hidratuar dhe energjinë elektrike nga hidrocentralet.',
    en: 'Kurum International sh.a. is an Albanian company based in Elbasan, at the former metallurgical plant. It has four lines: iron processing, industrial gases (oxygen and nitrogen), hydrated lime and electricity from hydropower plants.',
  },
  'antea-cement': {
    site: 'https://www.anteacement.com',
    source: 'https://www.anteacement.com/',
    sq: 'Antea Cement sh.a. është një investim i TITAN Group në Shqipëri, me fabrikë çimentoje pranë Fushë-Krujës. Fabrika mund të prodhojë deri në 1,4 milionë ton çimento në vit.',
    en: 'Antea Cement sh.a. is a TITAN Group investment in Albania, with a cement plant near Fushë-Krujë. The plant can produce up to 1.4 million tonnes of cement a year.',
  },
  huawei: {
    site: 'https://www.huawei.com',
    source: 'https://www.huawei.com/en/corporate-information',
    sq: 'Huawei u themelua në vitin 1987 dhe është ofrues global i teknologjisë së informacionit dhe komunikimit. Në dyqanin tonë shiten inverterët dhe bateritë e saj për sistemet diellore.',
    en: 'Huawei was founded in 1987 and is a global provider of information and communications technology. In our shop you will find its inverters and batteries for solar systems.',
  },
  daikin: {
    site: 'https://www.daikin.com',
    source: 'https://www.daikin.com/corporate/overview/summary',
    sq: 'Daikin punon kryesisht me klimatizimin: kondicionerë split dhe multi-split, sisteme VRV, çilerë, ventilim dhe pastrues ajri. Ka edhe biznese në kimikate, filtra dhe sisteme hidraulike me vaj.',
    en: 'Daikin works mainly in air conditioning: split and multi-split units, VRV systems, chillers, ventilation and air purifiers. It also has businesses in chemicals, filters and oil hydraulics.',
  },
};

/** Short, lower-case shelf names for titles and the subtitle ("inverterë dhe bateri"), keyed by categories.slug_en. */
const SHELF: Record<string, { sq: string; en: string }> = {
  'solar-panels': { sq: 'panele diellore', en: 'solar panels' },
  inverters: { sq: 'inverterë', en: 'inverters' },
  batteries: { sq: 'bateri', en: 'batteries' },
  'heat-pumps': { sq: 'pompa nxehtësie', en: 'heat pumps' },
  'solar-water-heaters': { sq: 'ngrohës uji diellorë', en: 'solar water heaters' },
  'ev-chargers': { sq: 'karikues makinash', en: 'EV chargers' },
  'energy-monitoring': { sq: 'matës energjie', en: 'energy meters' },
  'mounting-systems': { sq: 'sisteme montimi', en: 'mounting systems' },
  'pv-accessories': { sq: 'aksesorë fotovoltaikë', en: 'PV accessories' },
  'air-conditioners': { sq: 'kondicionerë', en: 'air conditioners' },
  insulation: { sq: 'izolim termik', en: 'thermal insulation' },
  windows: { sq: 'dritare PVC', en: 'PVC windows' },
  'led-lighting': { sq: 'ndriçim LED', en: 'LED lighting' },
  'cement-and-masonry': { sq: 'çimento dhe muraturë', en: 'cement and masonry' },
};
export function shelfWord(lang: Lang, c: { slug_en: string; name_sq: string; name_en: string }): string {
  return SHELF[c.slug_en]?.[lang] ?? (lang === 'sq' ? c.name_sq : c.name_en).toLowerCase();
}

/** "a, b dhe c" / "a, b and c" */
export function andList(lang: Lang, items: string[]): string {
  if (items.length <= 1) return items[0] ?? '';
  return `${items.slice(0, -1).join(', ')} ${lang === 'sq' ? 'dhe' : 'and'} ${items[items.length - 1]}`;
}

const sqN = (n: number) => `${n} ${n === 1 ? 'produkt' : 'produkte'}`;
const enN = (n: number) => `${n} ${n === 1 ? 'product' : 'products'}`;

const sq = {
  crumb: 'Markat',
  n: sqN,
  index: {
    title: 'Markat e paneleve, inverterëve dhe pompave',
    description: (brands: number, products: number) =>
      `${brands} marka në dyqanin BeeD Energy, nga panelet diellore te izolimi, me ${sqN(products)} gjithsej. Zgjidhni markën dhe shihni modelet e saj me çmime me TVSH.`,
    h1: 'Markat',
    lede: (brands: number, products: number) =>
      `${brands} prodhues, ${sqN(products)}. Çdo markë ka faqen e vet me produktet, çmimet dhe kategoritë ku i gjeni.`,
    azTitle: 'Markat nga A te Z',
    letters: 'Shkronjat',
    byCatTitle: 'Markat sipas kategorisë',
    byCatText: 'Të njëjtat marka, të renditura sipas raftit ku janë produktet e tyre.',
    tbBrands: 'Marka',
    tbProducts: 'Produkte',
    tbCats: 'Kategori',
    allIn: (name: string) => `Të gjitha produktet: ${name}`,
  },
  brand: {
    title: (name: string, shelves: string) => `${name} në Shqipëri: ${shelves}`,
    titleShort: (name: string) => `${name} në Shqipëri: produkte dhe çmime`,
    titleShorter: (name: string) => `${name}: produkte dhe çmime`,
    description: (name: string, n: number, shelves: string, priced: boolean) =>
      priced
        ? `${name} te BeeD Energy: ${sqN(n)} (${shelves}) me çmime me TVSH dhe fletë teknike. Krahasoni modelet ose kërkoni ofertë.`
        : `${name} te BeeD Energy: ${sqN(n)} (${shelves}) me fletë teknike. Çmimi jepet me ofertë: na shkruani dhe ju përgjigjemi.`,
    subtitle: (n: number, shelves: string) => `${shelves.charAt(0).toUpperCase() + shelves.slice(1)}: ${sqN(n)} në dyqanin tonë, me çmime me TVSH.`,
    subtitleNoPrice: (n: number, shelves: string) => `${shelves.charAt(0).toUpperCase() + shelves.slice(1)}: ${sqN(n)} në dyqanin tonë. Çmimin jua japim me ofertë.`,
    aboutTitle: (name: string) => `Rreth markës ${name}`,
    source: 'Burimi',
    checked: (d: string) => `kontrolluar më ${d}`,
    productsTitle: (name: string) => `Produktet e markës ${name}`,
    catsTitle: 'Kategoritë',
    catsText: (name: string) => `Produktet e markës ${name} janë në këto rafte të dyqanit. Në secilin mund t’i krahasoni me markat e tjera.`,
    inCat: (n: number) => sqN(n),
    allBrands: 'Të gjitha markat',
    tbProducts: 'Produkte',
    tbCats: 'Kategori',
    tbFrom: 'Nga',
    tbSite: 'Faqja zyrtare',
    other: 'Marka të tjera në të njëjtat kategori',
  },
  moreFrom: (name: string) => `Më shumë nga ${name}`,
  shopLink: 'Të gjitha markat',
};

type Words = typeof sq;

const en: Words = {
  crumb: 'Brands',
  n: enN,
  index: {
    title: 'Solar, inverter and heat pump brands',
    description: (brands: number, products: number) =>
      `${brands} brands in the BeeD Energy shop, from solar panels to insulation, ${enN(products)} in all. Pick a brand to see its models and VAT-inclusive prices.`,
    h1: 'Brands',
    lede: (brands: number, products: number) =>
      `${brands} makers, ${enN(products)}. Each brand has its own page with its products, prices and the shelves you find them on.`,
    azTitle: 'Brands from A to Z',
    letters: 'Letters',
    byCatTitle: 'Brands by category',
    byCatText: 'The same brands, listed by the shelf their products are on.',
    tbBrands: 'Brands',
    tbProducts: 'Products',
    tbCats: 'Categories',
    allIn: (name: string) => `All ${name}`,
  },
  brand: {
    title: (name: string, shelves: string) => `${name} in Albania: ${shelves}`,
    titleShort: (name: string) => `${name} in Albania: products and prices`,
    titleShorter: (name: string) => `${name}: products and prices`,
    description: (name: string, n: number, shelves: string, priced: boolean) =>
      priced
        ? `${name} at BeeD Energy: ${enN(n)} (${shelves}) with VAT-inclusive prices and datasheets. Compare the models or request a quote.`
        : `${name} at BeeD Energy: ${enN(n)} (${shelves}) with datasheets. Prices are given on request: write to us and we will reply.`,
    subtitle: (n: number, shelves: string) => `${shelves.charAt(0).toUpperCase() + shelves.slice(1)}: ${enN(n)} in our shop, prices include VAT.`,
    subtitleNoPrice: (n: number, shelves: string) => `${shelves.charAt(0).toUpperCase() + shelves.slice(1)}: ${enN(n)} in our shop. Prices are given on request.`,
    aboutTitle: (name: string) => `About ${name}`,
    source: 'Source',
    checked: (d: string) => `checked on ${d}`,
    productsTitle: (name: string) => `${name} products`,
    catsTitle: 'Categories',
    catsText: (name: string) => `${name} products are on these shelves of the shop. On each one you can compare them with other brands.`,
    inCat: (n: number) => enN(n),
    allBrands: 'All brands',
    tbProducts: 'Products',
    tbCats: 'Categories',
    tbFrom: 'From',
    tbSite: 'Official site',
    other: 'Other brands on the same shelves',
  },
  moreFrom: (name: string) => `More from ${name}`,
  shopLink: 'All brands',
};

export const tb = (lang: Lang): Words => (lang === 'sq' ? sq : en);
