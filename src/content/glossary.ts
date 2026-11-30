// The glossary (/fjalori, /en/glossary, 2026-11-30): the words a household meets when it buys solar and energy
// equipment in Albania, one entry per term with both languages. Content only: views/Glossary.astro renders it.
// Definitions are general engineering definitions in plain words. Every Albania-specific figure is taken from one of
// our articles (src/content/blog, each linked from its entry) or from a product's datasheet values in the database;
// the two operators named below (KESH, OSSH) were checked on their own sites on 2026-11-30 and are cited.
// Anchors (`id`) are the same in both languages, so other pages can deep-link: /fjalori#kwp, /en/glossary#kwp.
import type { Lang } from '../lib/i18n';

export type Bi = Record<Lang, string>;
export type TopicId = 'solar' | 'batteries' | 'grid' | 'heating' | 'insulation' | 'ev' | 'wiring';

/** Where a term leads in the site. `cat` is categories.slug_en; `product` is products.slug; `post` is the Albanian
 *  article's slug (the English page links its English version) and `sec` one of its section ids (sq). */
export type GlossaryLink =
  | { cat: string }
  | { product: string }
  | { post: string; sec?: string }
  | { route: 'calculator' | 'guide' | 'quiz' | 'builder' | 'financing' | 'installers' }
  | { city: string };

export type Term = {
  id: string;
  topic: TopicId;
  term: Bi;
  def: Bi;
  links: GlossaryLink[];
  /** other terms on this page worth reading next (ids) */
  see?: string[];
  /** older or narrower names that point at this entry: extra anchors on it, so /fjalori#kw still lands here */
  alsoIds?: string[];
  /** an outside page a statement was checked on, when none of our articles covers it */
  source?: { label: string; url: string };
};

export const TOPICS: { id: TopicId; name: Bi }[] = [
  { id: 'solar', name: { sq: 'Energjia diellore', en: 'Solar' } },
  { id: 'batteries', name: { sq: 'Bateritë', en: 'Batteries' } },
  { id: 'grid', name: { sq: 'Rrjeti dhe lejet', en: 'Grid and permits' } },
  { id: 'heating', name: { sq: 'Ngrohja dhe ftohja', en: 'Heating and cooling' } },
  { id: 'insulation', name: { sq: 'Izolimi dhe dritaret', en: 'Insulation and windows' } },
  { id: 'ev', name: { sq: 'Karikimi i makinës elektrike', en: 'EV charging' } },
  { id: 'wiring', name: { sq: 'Kabllot dhe montimi', en: 'Wiring and mounting' } },
];

/** The English versions of our Albanian articles (some are being translated now: until one is published, the
 *  English glossary still links its address and labels it with this title). */
export const EN_POST: Record<string, { slug: string; title: string }> = {
  'sa-kushton-sistemi-diellor-per-shtepi': { slug: 'how-much-does-a-home-solar-system-cost-in-albania', title: 'How much a home solar system costs in Albania' },
  'si-te-beheni-vetprodhues-energjie': { slug: 'how-to-become-a-self-producer-in-albania', title: 'How to become an energy self-producer in Albania' },
  'tarifat-e-energjise-elektrike-2026': { slug: 'albania-electricity-tariffs-2026', title: 'Electricity prices in Albania in 2026' },
  'bateria-per-shtepine-kur-ia-vlen': { slug: 'home-battery-for-solar-when-is-it-worth-it', title: 'Home battery for solar: when is it worth it?' },
  'sa-prodhon-paneli-diellor-ne-shqiperi': { slug: 'how-much-does-a-solar-panel-produce-in-albania', title: 'How much a solar panel produces in Albania' },
  'inverteri-si-zgjidhet-madhesia-dhe-lloji': { slug: 'how-to-choose-a-solar-inverter', title: 'How to choose a solar inverter' },
  'sistem-on-grid-hibrid-apo-off-grid': { slug: 'on-grid-hybrid-or-off-grid-solar', title: 'On-grid, hybrid or off-grid solar' },
  'pompa-e-nxehtesise-si-funksionon': { slug: 'how-a-heat-pump-works', title: 'How a heat pump works' },
  'ngrohesi-diellor-i-ujit-udhezues': { slug: 'solar-water-heater-guide', title: 'Solar water heater guide' },
  'izolimi-i-shtepise-eps-xps-apo-lesh-guri': { slug: 'home-insulation-eps-xps-or-stone-wool', title: 'Home insulation: EPS, XPS or stone wool' },
  'karikues-per-makine-elektrike-ne-shtepi': { slug: 'home-ev-charger-what-to-know', title: 'Home EV charger: what to know' },
  'energjia-ne-shqiperi-hidro-dhe-dielli': { slug: 'albania-energy-hydro-and-solar', title: 'Electricity in Albania: hydro and solar' },
};

export const TERMS: Term[] = [
  // ---------------------------------------------------------------- solar
  {
    id: 'kwp', topic: 'solar',
    term: { sq: 'kWp (kilovat pik)', en: 'kWp (kilowatt peak)' },
    def: {
      sq: 'Fuqia nominale e paneleve diellore, e matur në kushtet standarde të testimit (STC): rrezatim 1 000 W/m² dhe qeliza në 25 °C. Dy panele nga 485 W kanë së bashku 0,97 kWp. Me këtë shifrë krahasohen sistemet me madhësi të ndryshme.',
      en: 'The rated power of solar panels, measured under standard test conditions (STC): 1,000 W/m² of irradiance with the cells at 25 °C. Two 485 W panels add up to 0.97 kWp. It is the figure used to compare systems of different sizes.',
    },
    links: [{ post: 'sa-prodhon-paneli-diellor-ne-shqiperi', sec: 'cfare-do-te-thote-kwh-per-kwp' }, { cat: 'solar-panels' }],
    see: ['yield', 'kwh'],
  },
  {
    id: 'kwh', topic: 'solar', alsoIds: ['kw'],
    term: { sq: 'kW dhe kWh (kilovat dhe kilovat-orë)', en: 'kW and kWh (kilowatt and kilowatt-hour)' },
    def: {
      sq: 'kW është fuqia: sa shpejt prodhohet ose harxhohet energjia në një çast; në kW jepen inverteri, karikuesi i makinës dhe pompa e nxehtësisë. kWh është energjia që mblidhet me kalimin e kohës: një pajisje 1 kW që punon një orë harxhon 1 kWh. Fatura, prodhimi i paneleve dhe kapaciteti i baterisë maten në kWh.',
      en: 'kW is power: how fast energy is produced or used at a given moment; inverters, EV chargers and heat pumps are rated in kW. kWh is the energy that adds up over time: a 1 kW appliance running for one hour uses 1 kWh. Your bill, the output of your panels and the capacity of a battery are all in kWh.',
    },
    links: [{ post: 'tarifat-e-energjise-elektrike-2026', sec: 'sa-kurseni-per-kwh' }, { route: 'calculator' }],
    see: ['kwp', 'ere'],
  },

  {
    id: 'irradiation', topic: 'solar',
    term: { sq: 'Rrezatimi diellor (kWh/m²)', en: 'Solar irradiation (kWh/m²)' },
    def: {
      sq: 'Sasia e energjisë së diellit që bie mbi një metër katror gjatë një periudhe, zakonisht në kWh/m² në ditë ose në vit. Varet nga vendndodhja, moti, pjerrësia dhe orientimi i sipërfaqes. Mjeti PVGIS i Komisionit Evropian e llogarit për çdo pikë nga të dhënat satelitore.',
      en: 'The amount of solar energy falling on one square metre over a period, usually in kWh/m² per day or per year. It depends on location, weather, and the tilt and orientation of the surface. The European Commission’s PVGIS tool works it out for any spot from satellite data.',
    },
    links: [{ post: 'sa-prodhon-paneli-diellor-ne-shqiperi' }, { route: 'calculator' }],
    see: ['yield'],
  },
  {
    id: 'yield', topic: 'solar',
    term: { sq: 'Prodhimi specifik (kWh/kWp)', en: 'Specific yield (kWh/kWp)' },
    def: {
      sq: 'Sa kWh prodhon në vit çdo kWp panele. Sipas PVGIS, me pjerrësinë optimale, në Shqipëri shkon nga rreth 1 358 kWh/kWp në Kukës deri në 1 521 kWh/kWp në Fier; Tirana jep 1 435. Shumëzojeni me madhësinë e sistemit për të gjetur prodhimin vjetor.',
      en: 'How many kWh each kWp of panels produces in a year. According to PVGIS, at the optimal tilt it ranges in Albania from about 1,358 kWh/kWp in Kukës to 1,521 kWh/kWp in Fier; Tirana gives 1,435. Multiply it by the size of the system to get the yearly output.',
    },
    links: [{ post: 'sa-prodhon-paneli-diellor-ne-shqiperi', sec: 'prodhimi-sipas-qytetit' }, { city: 'tirane' }],
    see: ['kwp', 'irradiation', 'east-west'],
  },
  {
    id: 'bifacial', topic: 'solar',
    term: { sq: 'Panel dyfaqësor', en: 'Bifacial panel' },
    def: {
      sq: 'Panel që kap dritë edhe nga ana e pasme, zakonisht me xham në të dyja anët. Prodhimi shtesë nga pas varet nga drita e reflektuar poshtë tij, prandaj fiton më shumë mbi një tarracë të çelët ose në tokë sesa ngjitur me çatinë. Prodhuesi e jep dyfaqësinë në përqindje, p.sh. 80 %.',
      en: 'A panel that also catches light on its back, usually with glass on both sides. The extra output from the back depends on the light reflected underneath, so it gains more over a light-coloured flat roof or on the ground than flush on a pitched roof. The maker gives the bifaciality as a percentage, for example 80%.',
    },
    links: [{ product: 'canadian-solar-topbihiku6-535' }, { cat: 'solar-panels' }],
    see: ['topcon'],
  },
  {
    id: 'topcon', topic: 'solar',
    term: { sq: 'TOPCon', en: 'TOPCon' },
    def: {
      sq: 'Teknologji qelizash silici të tipit N (Tunnel Oxide Passivated Contact): një shtresë shumë e hollë oksidi në anën e pasme të qelizës ul humbjet dhe rrit efikasitetin. Shumë panele të reja janë TOPCon, si Jinko Tiger Neo me 24,80 % efikasitet në STC sipas prodhuesit.',
      en: 'An N-type silicon cell technology (Tunnel Oxide Passivated Contact): a very thin oxide layer on the back of the cell cuts losses and raises efficiency. Many new panels are TOPCon, such as the Jinko Tiger Neo at 24.80% efficiency at STC according to the maker.',
    },
    links: [{ product: 'jinko-tiger-neo-3-670' }, { cat: 'solar-panels' }],
    see: ['bifacial', 'half-cut'],
  },
  {
    id: 'half-cut', topic: 'solar',
    term: { sq: 'Qeliza të përgjysmuara', en: 'Half-cut cells' },
    def: {
      sq: 'Qelizat priten në dy gjysma, kështu rryma në secilën është më e vogël dhe humbjet në lidhjet e brendshme bien. Paneli ndahet zakonisht në dy pjesë që punojnë paralelisht, ndaj një hije në njërën pjesë e ul më pak prodhimin e tjetrës.',
      en: 'The cells are cut in half, so each carries less current and the losses in the internal connections drop. The panel is usually split into two halves working in parallel, so shade on one half hurts the other half less.',
    },
    links: [{ cat: 'solar-panels' }, { post: 'sa-prodhon-paneli-diellor-ne-shqiperi' }],
    see: ['topcon', 'string'],
  },
  {
    id: 'inverter', topic: 'solar', alsoIds: ['on-grid', 'off-grid'],
    term: { sq: 'Inverteri', en: 'Inverter' },
    def: {
      sq: 'Pajisja që e kthen rrymën e vazhduar (DC) të paneleve në rrymë alternative (AC) për shtëpinë dhe rrjetin, dhe ndjek pikën e fuqisë maksimale të paneleve. Inverteri on-grid punon vetëm me rrjetin dhe fiket kur bie rrjeti, edhe kur ka diell; inverteri hibrid menaxhon edhe një bateri. Në një sistem off-grid, pa lidhje me rrjetin, inverteri dhe bateria e furnizojnë vetë shtëpinë, ndaj bateria duhet të mbulojë netët dhe ditët me re.',
      en: 'The device that turns the direct current (DC) of the panels into alternating current (AC) for the house and the grid, and tracks the panels’ maximum power point. An on-grid inverter works only with the grid and switches off when the grid goes down, even in full sun; a hybrid inverter also manages a battery. In an off-grid system, with no grid connection, the inverter and battery supply the house on their own, so the battery has to cover nights and cloudy days.',
    },
    links: [{ post: 'sistem-on-grid-hibrid-apo-off-grid' }, { cat: 'inverters' }],
    see: ['hybrid', 'mppt', 'string'],
  },
  {
    id: 'hybrid', topic: 'solar',
    term: { sq: 'Inverter hibrid', en: 'Hybrid inverter' },
    def: {
      sq: 'Inverter që punon njëkohësisht me panelet, rrjetin dhe një bateri: e ruan tepricën e ditës për mbrëmjen. Bateria duhet të jetë në listën e përputhshmërisë së prodhuesit. Furnizimi gjatë ndërprerjeve nuk vjen gjithmonë vetvetiu: te disa modele kërkon pajisje shtesë.',
      en: 'An inverter that works with the panels, the grid and a battery at the same time: it stores the day’s surplus for the evening. The battery must be on the maker’s compatibility list. Power during outages does not always come built in: some models need extra equipment for it.',
    },
    links: [{ post: 'sistem-on-grid-hibrid-apo-off-grid', sec: 'hibrid' }, { product: 'deye-sun-10k-sg04lp3-eu' }],
    see: ['inverter', 'bms', 'lfp'],
  },

  {
    id: 'mppt', topic: 'solar',
    term: { sq: 'MPPT', en: 'MPPT' },
    def: {
      sq: 'Gjurmuesi i pikës së fuqisë maksimale (Maximum Power Point Tracking): pjesa e inverterit që e mban vargun e paneleve në tensionin ku prodhon më shumë. Një inverter me dy MPPT pranon dy vargje të pavarura, p.sh. në dy anë të çatisë.',
      en: 'Maximum Power Point Tracking: the part of the inverter that keeps a string of panels at the voltage where it produces the most. An inverter with two MPPTs takes two independent strings, for example on two sides of the roof.',
    },
    links: [{ post: 'inverteri-si-zgjidhet-madhesia-dhe-lloji', sec: 'tensioni' }, { product: 'huawei-sun2000-10ktl-m1' }],
    see: ['string', 'inverter'],
  },
  {
    id: 'string', topic: 'solar',
    term: { sq: 'Vargu i paneleve (string)', en: 'String' },
    def: {
      sq: 'Panele të lidhura në seri, njëri pas tjetrit, që hyjnë në një hyrje të inverterit. Tensionet e tyre mblidhen, ndaj tensioni i vargut duhet të jetë brenda dritares së MPPT-së dhe kurrë mbi tensionin maksimal të inverterit, edhe në mëngjeset e ftohta, kur tensioni i paneleve rritet.',
      en: 'Panels wired in series, one after another, into one inverter input. Their voltages add up, so the string voltage must sit inside the MPPT window and never above the inverter’s maximum input voltage, even on cold mornings, when panel voltage rises.',
    },
    links: [{ post: 'inverteri-si-zgjidhet-madhesia-dhe-lloji', sec: 'tensioni' }, { route: 'builder' }],
    see: ['mppt', 'h1z2z2-k', 'dc-isolator'],
  },
  {
    id: 'payback', topic: 'solar',
    term: { sq: 'Periudha e shlyerjes', en: 'Payback period' },
    def: {
      sq: 'Sa vjet duhen që kursimi të kthejë koston: kostoja e sistemit pjesëtuar me kursimin vjetor. Kursimi vjetor është energjia që përdorni vetë, shumëzuar me tarifën që do ta paguanit për të. Sa më shumë nga prodhimi të përdorni vetë, aq më e shkurtër është shlyerja.',
      en: 'How many years it takes for the savings to repay the cost: the cost of the system divided by the yearly saving. The yearly saving is the energy you use yourself, multiplied by the tariff you would otherwise pay for it. The more of the output you use yourself, the shorter the payback.',
    },
    links: [{ post: 'sa-kushton-sistemi-diellor-per-shtepi', sec: 'si-llogaritet-shlyerja' }, { route: 'calculator' }],
    see: ['net-metering', 'ere'],
  },

  // ---------------------------------------------------------------- batteries
  {
    id: 'lfp', topic: 'batteries',
    term: { sq: 'Bateri LFP', en: 'LFP battery' },
    def: {
      sq: 'Bateri litiumi me kimi litium-hekur-fosfat (LiFePO4), kimia e zakonshme e baterive për shtëpi; sipas prodhuesve, të gjitha bateritë për shtëpi në katalogun tonë janë LFP. Para blerjes krahasoni ciklet, thellësinë e shkarkimit dhe garancinë me shkrim.',
      en: 'A lithium battery with lithium iron phosphate chemistry (LiFePO4), the usual chemistry of home batteries; according to the makers, every home battery in our catalogue is LFP. Before you buy, compare the cycles, the depth of discharge and the written warranty.',
    },
    links: [{ post: 'bateria-per-shtepine-kur-ia-vlen', sec: 'pse-lfp' }, { cat: 'batteries' }],
    see: ['dod', 'cycles', 'bms'],
  },
  {
    id: 'dod', topic: 'batteries',
    term: { sq: 'DoD (thellësia e shkarkimit)', en: 'DoD (depth of discharge)' },
    def: {
      sq: 'Sa përqind e kapacitetit nominal të baterisë mund të përdoret. Pylontech US5000 ka 4,8 kWh nominale dhe DoD 95 %, pra 4,56 kWh të përdorshme. Për të gjetur madhësinë: kWh që përdorni nga mbrëmja deri në mëngjes ÷ DoD.',
      en: 'The share of a battery’s rated capacity that can actually be used. The Pylontech US5000 has 4.8 kWh rated and 95% DoD, so 4.56 kWh usable. To size a battery: the kWh you use from evening to morning ÷ DoD.',
    },
    links: [{ post: 'bateria-per-shtepine-kur-ia-vlen', sec: 'sa-kwh' }, { product: 'pylontech-us5000' }],
    see: ['lfp', 'cycles'],
  },
  {
    id: 'cycles', topic: 'batteries',
    term: { sq: 'Ciklet e baterisë', en: 'Battery cycles' },
    def: {
      sq: 'Një cikël është një mbushje dhe një shkarkim i plotë. Fleta teknike tregon sa cikle duron bateria derisa kapaciteti të bjerë në një përqindje të caktuar; Pylontech US5000 jep 6 000 cikle. Kur dy dokumente të prodhuesit nuk përputhen, mbështetuni te shifra më e ulët dhe te garancia.',
      en: 'One cycle is one full charge and one full discharge. The datasheet states how many cycles the battery lasts until its capacity drops to a set percentage; the Pylontech US5000 datasheet gives 6,000 cycles. When two of the maker’s documents disagree, rely on the lower figure and on the warranty.',
    },
    links: [{ post: 'bateria-per-shtepine-kur-ia-vlen', sec: 'pse-lfp' }, { cat: 'batteries' }],
    see: ['dod'],
  },
  {
    id: 'bms', topic: 'batteries',
    term: { sq: 'BMS (sistemi i menaxhimit të baterisë)', en: 'BMS (battery management system)' },
    def: {
      sq: 'Elektronika e baterisë që mbikëqyr tensionin, rrymën dhe temperaturën e qelizave, i balancon dhe e mbron baterinë. Inverteri hibrid duhet të komunikojë me BMS-në; tensioni i njëjtë nuk mjafton, prandaj vetëm listat e përputhshmërisë së prodhuesve tregojnë cilat çifte punojnë bashkë.',
      en: 'The battery’s electronics that watch the voltage, current and temperature of the cells, balance them and protect the battery. The hybrid inverter has to talk to the BMS; a matching voltage is not enough, so only the makers’ compatibility lists show which pairs work together.',
    },
    links: [{ post: 'bateria-per-shtepine-kur-ia-vlen', sec: 'perputhshmeria' }, { route: 'builder' }],
    see: ['hybrid', 'lfp'],
  },

  // ---------------------------------------------------------------- grid and permits
  {
    id: 'self-producer', topic: 'grid',
    term: { sq: 'Vetëprodhuesi', en: 'Self-producer' },
    def: {
      sq: 'Familje, biznes ose institucion që prodhon energji nga burime të rinovueshme për nevojat e veta dhe mbetet i lidhur me rrjetin. Ligji 24/2023 lejon impiante deri në 500 kW, por madhësinë e cakton konsumi juaj vjetor. Lidhjen me rrjetin e miraton OSSH-ja.',
      en: 'A household, business or institution that produces renewable energy for its own needs while staying connected to the grid. Law 24/2023 allows systems of up to 500 kW, but the size is set by your yearly consumption. The grid connection is approved by OSSH.',
    },
    links: [{ post: 'si-te-beheni-vetprodhues-energjie' }, { route: 'guide' }],
    see: ['ossh', 'net-metering', 'smart-meter'],
  },
  {
    id: 'net-metering', topic: 'grid',
    term: { sq: 'Matja neto, faturimi neto dhe teprica', en: 'Net metering, net billing and surplus' },
    def: {
      sq: 'Teprica është energjia e paneleve që nuk e përdorni dhe nuk e ruani, pra shkon në rrjet. Te matja neto ajo zbritet në kWh nga energjia që merrni; te faturimi neto paguhet me një çmim që e cakton ERE-ja. Ligji 24/2023 kalon te faturimi neto, por sipas burimeve që kemi lexuar ende nuk ka një çmim të publikuar në lekë/kWh, ndaj kalkulatori ynë e llogarit tepricën me 0 lekë.',
      en: 'The surplus is the solar energy you neither use nor store, so it flows into the grid. With net metering it is offset in kWh against the energy you take; with net billing it is paid at a price set by ERE. Law 24/2023 moves to net billing, but in the sources we have read no price in lekë/kWh has been published yet, so our calculator values the surplus at 0 lekë.',
    },
    links: [{ post: 'si-te-beheni-vetprodhues-energjie', sec: 'teprica' }, { post: 'tarifat-e-energjise-elektrike-2026', sec: 'teprica-ne-rrjet' }],
    see: ['self-producer', 'ere', 'payback'],
  },
  {
    id: 'ossh', topic: 'grid',
    term: { sq: 'OSSH (Operatori i Sistemit të Shpërndarjes)', en: 'OSSH (Distribution System Operator)' },
    def: {
      sq: 'Shoqëria që menaxhon rrjetin e shpërndarjes së energjisë elektrike dhe u ofron shërbimin e shpërndarjes të gjithë përdoruesve të rrjetit. Një vetëprodhues i dorëzon asaj kërkesën për lidhje; sipas Udhëzimit 3/2019, përgjigjja duhet të vijë brenda 30 ditëve pune.',
      en: 'The company that runs the electricity distribution network and provides distribution to every grid user. A self-producer files the connection request with it; under Instruction 3/2019 the answer is due within 30 working days.',
    },
    links: [{ post: 'si-te-beheni-vetprodhues-energjie', sec: 'hapat-dhe-dokumentet' }, { route: 'installers' }],
    see: ['self-producer', 'smart-meter'],
    source: { label: 'ossh.al', url: 'https://www.ossh.al/' },
  },
  {
    id: 'ere', topic: 'grid', alsoIds: ['threshold'],
    term: { sq: 'ERE (Enti Rregullator i Energjisë)', en: 'ERE (Energy Regulatory Authority)' },
    def: {
      sq: 'Autoriteti që miraton tarifat e energjisë elektrike, licencon prodhuesit dhe do ta caktojë çmimin e tepricës së vetëprodhuesve. Për vitin 2026 (Vendimi nr. 322, datë 15.12.2025) familjet paguajnë 8,5 lekë/kWh deri në 700 kWh në muaj; kur e kalojnë këtë prag, i gjithë konsumi i muajit paguhet 9,5 lekë/kWh. Sipas ERE-s, rreth 87 % e familjeve konsumojnë më pak se 700 kWh në muaj.',
      en: 'The authority that approves electricity tariffs, licenses producers and is to set the price of self-producers’ surplus. For 2026 (Decision no. 322 of 15 December 2025) households pay 8.5 lekë/kWh up to 700 kWh a month; above that threshold the whole month’s consumption is billed at 9.5 lekë/kWh. According to ERE, about 87% of households use less than 700 kWh a month.',
    },
    links: [{ post: 'tarifat-e-energjise-elektrike-2026', sec: 'pragu-700-kwh' }, { route: 'calculator' }],
    see: ['net-metering', 'kwh'],
  },

  {
    id: 'kesh', topic: 'grid',
    term: { sq: 'KESH (Korporata Elektroenergjetike Shqiptare)', en: 'KESH (Albanian Power Corporation)' },
    def: {
      sq: 'Prodhuesi që menaxhon hidrocentralet e kaskadës së Drinit (Fierza, Komani dhe Vau i Dejës), gjithsej 1 350 MW sipas ERE-s, si dhe disa impiante fotovoltaike mbi diga. Centrali diellor Karavasta Solar në Fier ia shet gjithë prodhimin KESH-it.',
      en: 'The producer that runs the hydropower plants of the Drin cascade (Fierza, Komani and Vau i Dejës), 1,350 MW in all according to ERE, as well as some photovoltaic plants on dams. The Karavasta Solar plant in Fier sells its entire output to KESH.',
    },
    links: [{ post: 'energjia-ne-shqiperi-hidro-dhe-dielli', sec: 'nga-vjen-energjia-elektrike' }, { route: 'guide' }],
    see: ['ere', 'ossh'],
    source: { label: 'kesh.al', url: 'https://www.kesh.al/' },
  },
  {
    id: 'phases', topic: 'grid',
    term: { sq: 'Lidhje njëfazore dhe trefazore', en: 'Single-phase and three-phase supply' },
    def: {
      sq: 'Mënyra si lidhet shtëpia me rrjetin: njëfazore (230 V) ose trefazore (400 V ndërmjet fazave). Inverteri, karikuesi i makinës dhe pompa e nxehtësisë duhet të përputhen me të. Lidhjen e gjeni në kontratën me OSHEE-në ose e pyesni elektricistin.',
      en: 'How the house is connected to the grid: single-phase (230 V) or three-phase (400 V between phases). The inverter, the EV charger and the heat pump must match it. You will find it in your contract with OSHEE, or ask your electrician.',
    },
    links: [{ post: 'inverteri-si-zgjidhet-madhesia-dhe-lloji', sec: 'fazat' }, { route: 'builder' }],
    see: ['charge-power', 'inverter'],
  },
  {
    id: 'smart-meter', topic: 'grid',
    term: { sq: 'Matësi dypalësh dhe matësi i energjisë', en: 'Bidirectional meter and energy meter' },
    def: {
      sq: 'Matësi inteligjent dypalësh mat veçmas energjinë që merrni nga rrjeti dhe atë që i jepni; për një vetëprodhues vendoset në pikën e lidhjes, me shpenzimet e klientit, bashkë me një matës prodhimi pas inverterit. Matësit në kuadrin elektrik, si Shelly Pro 3EM, nuk e zëvendësojnë matësin e faturimit: ata tregojnë konsumin për çdo fazë dhe disa inverterë hibridë i kërkojnë.',
      en: 'A bidirectional smart meter records separately the energy you take from the grid and the energy you send to it; for a self-producer it is fitted at the connection point, at the customer’s cost, together with a production meter after the inverter. Meters in your consumer unit, such as the Shelly Pro 3EM, do not replace the billing meter: they show consumption per phase, and some hybrid inverters require one.',
    },
    links: [{ cat: 'energy-monitoring' }, { post: 'si-te-beheni-vetprodhues-energjie', sec: 'hapat-dhe-dokumentet' }],
    see: ['self-producer', 'hybrid'],
  },

  // ---------------------------------------------------------------- heating and cooling
  {
    id: 'heat-pump', topic: 'heating',
    term: { sq: 'Pompa e nxehtësisë', en: 'Heat pump' },
    def: {
      sq: 'Pajisje që e merr nxehtësinë nga ajri, toka ose uji jashtë dhe e çon brenda me anë të një kompresori dhe një gazi ftohës. Për 1 kWh energji elektrike jep disa kWh nxehtësi. Pompa ajër–ujë ngroh radiatorët, ngrohjen me dysheme dhe ujin e përdorimit; disa modele ftohin edhe në verë.',
      en: 'A device that takes heat from the outside air, ground or water and moves it indoors with a compressor and a refrigerant. For 1 kWh of electricity it delivers several kWh of heat. An air-to-water heat pump heats radiators, underfloor heating and hot water; some models also cool in summer.',
    },
    links: [{ post: 'pompa-e-nxehtesise-si-funksionon', sec: 'si-funksionon' }, { cat: 'heat-pumps' }],
    see: ['cop', 'scop', 'split-ac'],
  },
  {
    id: 'cop', topic: 'heating',
    term: { sq: 'COP (koeficienti i performancës)', en: 'COP (coefficient of performance)' },
    def: {
      sq: 'Sa kWh nxehtësi jep pompa për 1 kWh energji elektrike në një pikë të vetme prove, p.sh. A7/W35: ajri jashtë 7 °C dhe uji 35 °C. Daikin Altherma 3 R 6 kW deklaron COP 4,85 në A7/W35. Në ditët më të ftohta dhe me ujë më të nxehtë, efikasiteti real është më i ulët.',
      en: 'How many kWh of heat a heat pump delivers per 1 kWh of electricity at a single test point, for example A7/W35: 7 °C outside air and 35 °C water. The 6 kW Daikin Altherma 3 R declares a COP of 4.85 at A7/W35. On colder days and with hotter water, real efficiency is lower.',
    },
    links: [{ post: 'pompa-e-nxehtesise-si-funksionon', sec: 'cop-dhe-scop' }, { product: 'daikin-altherma-3-r-w-ehbh08e6v-erga06evh' }],
    see: ['scop', 'heat-pump'],
  },
  {
    id: 'scop', topic: 'heating',
    term: { sq: 'SCOP dhe SEER', en: 'SCOP and SEER' },
    def: {
      sq: 'SCOP-i është efikasiteti mesatar i ngrohjes gjatë gjithë sezonit, ndaj është shifra më e mirë për të krahasuar modelet; krahasojini gjithmonë në të njëjtën temperaturë uji (35 °C ose 55 °C). SEER-i është i njëjti tregues për ftohjen e kondicionerëve; Daikin Perfera deklaron SEER 9,25 dhe SCOP 5,20.',
      en: 'SCOP is the average heating efficiency over the whole season, which makes it the best figure for comparing models; always compare at the same water temperature (35 °C or 55 °C). SEER is the same measure for an air conditioner’s cooling; the Daikin Perfera declares SEER 9.25 and SCOP 5.20.',
    },
    links: [{ post: 'pompa-e-nxehtesise-si-funksionon', sec: 'cop-dhe-scop' }, { product: 'daikin-perfera-ftxm35a-rxm35a' }],
    see: ['cop', 'energy-label'],
  },
  {
    id: 'energy-label', topic: 'heating',
    term: { sq: 'Klasa energjetike A+++', en: 'A+++ energy label' },
    def: {
      sq: 'Etiketa energjetike e BE-së i rendit pompat e nxehtësisë dhe kondicionerët sipas efikasitetit sezonal, deri në klasën A+++. Pompat ajër–ujë kanë dy klasa, për ujë 35 °C dhe 55 °C: Vaillant aroTHERM plus VWL 75/6 është A++ me ujë 55 °C. Kondicionerët kanë një klasë për ftohjen dhe një për ngrohjen.',
      en: 'The EU energy label ranks heat pumps and air conditioners by seasonal efficiency, up to class A+++. Air-to-water heat pumps carry two classes, for 35 °C and 55 °C water: the Vaillant aroTHERM plus VWL 75/6 is A++ at 55 °C. Air conditioners carry one class for cooling and one for heating.',
    },
    links: [{ post: 'pompa-e-nxehtesise-si-funksionon', sec: 'cfare-te-kontrolloni' }, { product: 'vaillant-arotherm-plus-vwl-75-6-a-230v' }],
    see: ['scop'],
  },
  {
    id: 'split-ac', topic: 'heating',
    term: { sq: 'Kondicioneri split', en: 'Split air conditioner' },
    def: {
      sq: 'Kondicioner me dy njësi: një e brendshme në dhomë dhe një e jashtme me kompresorin, të lidhura me tuba gazi ftohës. Ngroh dhe fton ajrin e dhomës ku ndodhet, pra është një pompë nxehtësie ajër–ajër. Në Shqipëri shitet shpesh sipas BTU-ve; kërkoni edhe fuqinë në kW.',
      en: 'An air conditioner with two units: an indoor one in the room and an outdoor one holding the compressor, joined by refrigerant pipes. It heats and cools the air of the room it is in, so it is an air-to-air heat pump. In Albania it is often sold by BTU; ask for the power in kW too.',
    },
    links: [{ cat: 'air-conditioners' }, { post: 'pompa-e-nxehtesise-si-funksionon', sec: 'pompe-kondicioner-apo-bojler' }],
    see: ['inverter-ac', 'heat-pump'],
  },
  {
    id: 'inverter-ac', topic: 'heating',
    term: { sq: 'Kondicioneri inverter', en: 'Inverter air conditioner' },
    def: {
      sq: 'Kondicioner, kompresori i të cilit e ndryshon shpejtësinë sipas nevojës, në vend që të ndizet e të fiket vazhdimisht. Kështu e mban temperaturën më të qëndrueshme dhe harxhon më pak energji se një model ndiz-fik me të njëjtën fuqi.',
      en: 'An air conditioner whose compressor changes speed to match demand instead of switching on and off all the time. It holds the temperature more steadily and uses less energy than an on/off model of the same power.',
    },
    links: [{ cat: 'air-conditioners' }, { product: 'gree-pular-gwh12agb-k6dna1a' }],
    see: ['split-ac', 'scop'],
  },
  {
    id: 'solar-water-heater', topic: 'heating',
    term: { sq: 'Ngrohësi diellor i ujit', en: 'Solar water heater' },
    def: {
      sq: 'Kolektor që e kthen rrezatimin e diellit në nxehtësi dhe ngroh ujin, i cili ruhet në një depozitë të izoluar. Kur dielli nuk mjafton, uji ngrohet me një rezistencë elektrike rezervë, p.sh. 3,5 kW. Te sistemet me termosifon depozita është mbi kolektor dhe uji i ngrohtë ngjitet vetë, pa pompë.',
      en: 'A collector that turns sunlight into heat and warms water, which is kept in an insulated tank. When the sun is not enough, a backup electric heater warms the water, for example 3.5 kW. In thermosiphon systems the tank sits above the collector and the hot water rises into it on its own, without a pump.',
    },
    links: [{ post: 'ngrohesi-diellor-i-ujit-udhezues' }, { cat: 'solar-water-heaters' }],
    see: ['collector'],
  },
  {
    id: 'collector', topic: 'heating',
    term: { sq: 'Kolektor me pllakë të sheshtë apo me tuba vakuumi', en: 'Flat-plate or vacuum-tube collector' },
    def: {
      sq: 'Kolektori me pllakë të sheshtë është një kuti e izoluar me një pllakë absorbuese të errët nën xham, lloji më i zakonshëm në shtëpi. Ai me tuba vakuumi ka rreshta tubash xhami me vakuum ndërmjet tubit të jashtëm dhe absorbuesit, ndaj humbet më pak nxehtësi. Zgjedhja varet nga klima, buxheti dhe sasia e ujit të ngrohtë.',
      en: 'A flat-plate collector is an insulated box with a dark absorber plate under glass, the most common type for homes. A vacuum-tube collector has rows of glass tubes with a vacuum between the outer tube and the absorber, so it loses less heat. The choice depends on climate, budget and how much hot water you need.',
    },
    links: [{ post: 'ngrohesi-diellor-i-ujit-udhezues', sec: 'pllake-apo-tuba-vakuumi' }, { product: 'cosmosolar-glass-cs-170-2-52-vs' }],
    see: ['solar-water-heater'],
  },

  // ---------------------------------------------------------------- insulation and windows
  {
    id: 'etics', topic: 'insulation',
    term: { sq: 'ETICS (sistemi i izolimit të jashtëm të fasadës)', en: 'ETICS (external wall insulation system)' },
    def: {
      sq: 'Sistemi i plotë për izolimin e fasadës nga jashtë: pllakat izoluese (EPS ose lesh guri) ngjiten dhe fiksohen me kunja, mbi to vendoset një shtresë përforcuese me rrjetë me fije qelqi dhe në fund suvaja. Përbërësit duhet të jenë të të njëjtit sistem, siç i jep prodhuesi.',
      en: 'The complete kit for insulating a facade from outside: insulation boards (EPS or stone wool) are glued and anchored, covered with a reinforcing coat with glass-fibre mesh, and finished with render. The components should all come from the same system, as the maker specifies.',
    },
    links: [{ product: 'ceresit-ceretherm-aquastatic-etics' }, { post: 'izolimi-i-shtepise-eps-xps-apo-lesh-guri', sec: 'eps' }],
    see: ['eps', 'stone-wool'],
  },
  {
    id: 'eps', topic: 'insulation',
    term: { sq: 'EPS (polistiren i zgjeruar)', en: 'EPS (expanded polystyrene)' },
    def: {
      sq: 'Pllakat e bardha ose gri që përdoren më shumë për fasadën. EPS-ja me grafit (gri) izolon rreth 20 % më mirë se e bardha: λ 0,031 kundrejt 0,039 W/(m·K) sipas Austrotherm-it. Klasa e reagimit ndaj zjarrit është E, prandaj mbrohet nga suvaja dhe detajet e sistemit.',
      en: 'The white or grey boards used most on facades. Graphite EPS (grey) insulates about 20% better than white: λ 0.031 against 0.039 W/(m·K) according to Austrotherm. Its reaction-to-fire class is E, so it is protected by the render and the system’s details.',
    },
    links: [{ product: 'austrotherm-eps-af-plus-100' }, { post: 'izolimi-i-shtepise-eps-xps-apo-lesh-guri', sec: 'eps' }],
    see: ['lambda', 'xps', 'etics'],
  },
  {
    id: 'xps', topic: 'insulation',
    term: { sq: 'XPS (polistiren i ekstruduar)', en: 'XPS (extruded polystyrene)' },
    def: {
      sq: 'Pllaka polistireni me qeliza të mbyllura, që thithin shumë pak ujë dhe mbajnë peshë. Zgjidhet për qëndrueshmërinë ndaj ujit dhe ngarkesës, jo për izolimin: përdoret nën themel, në anët e themeleve, në sokla, në tarraca dhe në çatitë e përmbysura.',
      en: 'Closed-cell polystyrene boards that absorb very little water and carry loads. It is chosen for resistance to water and weight, not for insulation value: it goes under and around foundations, on plinths, on terraces and on inverted roofs.',
    },
    links: [{ product: 'austrotherm-xps-top-30-50' }, { post: 'izolimi-i-shtepise-eps-xps-apo-lesh-guri', sec: 'xps' }],
    see: ['eps', 'lambda'],
  },
  {
    id: 'stone-wool', topic: 'insulation',
    term: { sq: 'Leshi i gurit', en: 'Stone wool' },
    def: {
      sq: 'Izolim prej fijesh të prodhuara nga guri i shkrirë. Nuk digjet (klasa A1) dhe e zbut zhurmën, ndaj zgjidhet kur zjarri dhe akustika kanë rëndësi. ROCKWOOL Frontrock MAX Plus për fasadë ka λ 0,035 W/(m·K).',
      en: 'Insulation made of fibres spun from molten rock. It does not burn (class A1) and it dampens noise, so it is chosen when fire safety and acoustics matter. ROCKWOOL Frontrock MAX Plus for facades has λ 0.035 W/(m·K).',
    },
    links: [{ product: 'rockwool-frontrock-max-plus-100' }, { post: 'izolimi-i-shtepise-eps-xps-apo-lesh-guri', sec: 'lesh-guri' }],
    see: ['eps', 'lambda'],
  },
  {
    id: 'lambda', topic: 'insulation',
    term: { sq: 'Lambda (λ), përçueshmëria termike', en: 'Lambda (λ), thermal conductivity' },
    def: {
      sq: 'Sa nxehtësi kalon nëpër një material, në W/(m·K): sa më e ulët, aq më mirë izolon. Rezistenca termike e një shtrese është R = trashësia në metra ÷ λ; për shembull, 10 cm me λ 0,035 japin R ≈ 2,86 m²K/W.',
      en: 'How much heat passes through a material, in W/(m·K): the lower it is, the better the material insulates. The thermal resistance of a layer is R = thickness in metres ÷ λ; for example, 10 cm at λ 0.035 gives R ≈ 2.86 m²K/W.',
    },
    links: [{ post: 'izolimi-i-shtepise-eps-xps-apo-lesh-guri', sec: 'si-krahasohen' }, { cat: 'insulation' }],
    see: ['u-value', 'eps', 'stone-wool'],
  },
  {
    id: 'u-value', topic: 'insulation',
    term: { sq: 'Vlera U', en: 'U-value' },
    def: {
      sq: 'Sa nxehtësi kalon nëpër një element të tërë (mur, çati ose dritare), në W/(m²K): vatët që kalojnë nëpër 1 m² kur diferenca e temperaturës është 1 °C. Sa më e ulët, aq më pak nxehtësi humbet. Te një mur me shtresa, U është afërsisht 1 ÷ shuma e rezistencave R të shtresave.',
      en: 'How much heat passes through a whole building element (wall, roof or window), in W/(m²K): the watts crossing 1 m² for each 1 °C of temperature difference. The lower it is, the less heat is lost. For a layered wall, U is roughly 1 ÷ the sum of the layers’ R values.',
    },
    links: [{ cat: 'insulation' }, { cat: 'windows' }],
    see: ['lambda', 'uf'],
  },
  {
    id: 'uf', topic: 'insulation',
    term: { sq: 'Uf, Ug dhe Uw e dritares PVC', en: 'Uf, Ug and Uw of a PVC window' },
    def: {
      sq: 'Vlerat U të dritares: Uf për kornizën (kasën dhe kanatin), Ug për xhamin dhe Uw për dritaren e plotë. Salamander deklaron për bluEvolution 82 Uf 0,98 W/m²K dhe, me xham trefish, Uw 0,73 W/m²K; VEKA SOFTLINE 82 MD ka Uf deri në 1,0 W/m²K.',
      en: 'The U-values of a window: Uf for the frame (frame and sash), Ug for the glazing and Uw for the whole window. Salamander states Uf 0.98 W/m²K for bluEvolution 82 and, with triple glazing, Uw 0.73 W/m²K; VEKA SOFTLINE 82 MD has a frame Uf of up to 1.0 W/m²K.',
    },
    links: [{ product: 'salamander-bluevolution-82' }, { cat: 'windows' }],
    see: ['u-value'],
  },

  // ---------------------------------------------------------------- EV charging
  {
    id: 'type-2', topic: 'ev',
    term: { sq: 'Lidhësi Type 2', en: 'Type 2 connector' },
    def: {
      sq: 'Lidhësi standard në Evropë për karikimin e makinave elektrike me rrymë alternative (AC), me kontakte për një ose tri faza. Karikuesit e shtëpisë vijnë me kabllo ose me prizë Type 2.',
      en: 'The standard connector in Europe for charging electric cars with alternating current (AC), with contacts for one or three phases. Home chargers come with a Type 2 cable or socket.',
    },
    links: [{ cat: 'ev-chargers' }, { post: 'karikues-per-makine-elektrike-ne-shtepi' }],
    see: ['charge-power'],
  },
  {
    id: 'charge-power', topic: 'ev',
    term: { sq: 'Karikim me 7, 11 apo 22 kW', en: 'Charging at 7, 11 or 22 kW' },
    def: {
      sq: 'Fuqitë e zakonshme të karikimit AC në shtëpi. Me një fazë (230 V, 32 A) arrihen rreth 7,4 kW; 11 dhe 22 kW kërkojnë lidhje trefazore. Makina merr vetëm aq sa lejon karikuesi i saj i brendshëm. Sipas ERE-s, tarifa 22 lekë/kWh vlen për pikat e karikimit mbi 11 kW, jo për karikuesit shtëpiakë deri në 11 kW.',
      en: 'The usual AC charging powers at home. One phase (230 V, 32 A) gives about 7.4 kW; 11 and 22 kW need a three-phase supply. The car only takes as much as its own on-board charger allows. According to ERE, the 22 lekë/kWh tariff applies to charging points above 11 kW, not to home chargers of up to 11 kW.',
    },
    links: [{ post: 'karikues-per-makine-elektrike-ne-shtepi', sec: 'sa-fuqi' }, { product: 'fronius-wattpilot-flex-home-22-c6' }],
    see: ['phases', 'type-2'],
  },

  // ---------------------------------------------------------------- wiring and mounting
  {
    id: 'dc-isolator', topic: 'wiring',
    term: { sq: 'Çelësi izolues DC', en: 'DC isolator' },
    def: {
      sq: 'Çelës që e shkëput me dorë vargun e paneleve nga inverteri, që të punohet në siguri. Duhet të jetë i klasifikuar për rrymë të vazhduar dhe për tensionin e vargut, p.sh. IMO SI32: 32 A në 1 000 V DC sipas IEC 60947-3. Kablloja nga ana e paneleve mbetet nën tension sa kohë ka dritë.',
      en: 'A switch that manually disconnects a string of panels from the inverter so work can be done safely. It must be rated for direct current and for the string voltage, for example the IMO SI32: 32 A at 1,000 V DC to IEC 60947-3. The cable on the panel side stays live as long as there is light.',
    },
    links: [{ product: 'imo-si32-pel64r-4-dc-isolator' }, { cat: 'pv-accessories' }],
    see: ['string', 'mc4-h4'],
  },
  {
    id: 'mc4-h4', topic: 'wiring',
    term: { sq: 'Lidhësit MC4 dhe H4', en: 'MC4 and H4 connectors' },
    def: {
      sq: 'Lidhës DC që bashkojnë panelet me njëri-tjetrin dhe me kabllot e vargut. Certifikohen për t’u lidhur vetëm me lidhës të së njëjtës familje: Amphenol H4 Plus, për shembull, lidhet vetëm me lidhës H4 dhe është i certifikuar për 1 500 V DC.',
      en: 'DC connectors that join the panels to each other and to the string cables. They are certified to mate only with connectors of the same family: the Amphenol H4 Plus, for example, mates only with H4 connectors and is certified for 1,500 V DC.',
    },
    links: [{ product: 'amphenol-amphe-pv-h4-plus-6mm2' }, { cat: 'pv-accessories' }],
    see: ['h1z2z2-k', 'dc-isolator'],
  },
  {
    id: 'h1z2z2-k', topic: 'wiring',
    term: { sq: 'Kablloja solare H1Z2Z2-K', en: 'H1Z2Z2-K solar cable' },
    def: {
      sq: 'Kabllo njëpërçuese me bakër të kallajosur për vargjet e paneleve, sipas standardit EN 50618, për tension deri në 1,5 kV DC dhe për punë jashtë, në diell dhe mot. Seksioni (p.sh. 6 mm²) zgjidhet nga instaluesi sipas rrymës dhe gjatësisë së vargut.',
      en: 'Single-core tinned-copper cable for panel strings, made to EN 50618, rated up to 1.5 kV DC and for outdoor use in sun and weather. The cross-section (for example 6 mm²) is chosen by the installer for the string’s current and length.',
    },
    links: [{ product: 'topcable-topsolar-pv-h1z2z2-k-6mm2' }, { cat: 'pv-accessories' }],
    see: ['mc4-h4', 'string'],
  },
  {
    id: 'rails', topic: 'wiring',
    term: { sq: 'Shinat e montimit', en: 'Mounting rails' },
    def: {
      sq: 'Profile alumini që fiksohen në çati me grepa ose me fiksues, dhe mbi to shtrëngohen panelet me kapëse. Ngarkesat nga era dhe bora verifikohen për çdo projekt; shina K2 SingleRail 36 është prej alumini EN AW-6063 T66.',
      en: 'Aluminium profiles fixed to the roof with hooks or fasteners, onto which the panels are clamped. Wind and snow loads are checked for each project; the K2 SingleRail 36 rail is made of EN AW-6063 T66 aluminium.',
    },
    links: [{ product: 'k2-singlerail-36' }, { cat: 'mounting-systems' }],
    see: ['east-west'],
  },
  {
    id: 'east-west', topic: 'wiring',
    term: { sq: 'Montim lindje-perëndim në tarracë', en: 'East-west flat-roof mounting' },
    def: {
      sq: 'Panele me pjerrësi të vogël, në rreshta të kthyer nga lindja dhe nga perëndimi, zakonisht mbi një strukturë me balast. Zënë më pak vend mes rreshtave dhe e shpërndajnë prodhimin në mëngjes e pasdite, por prodhojnë më pak gjatë vitit: në Tiranë rreth 16 % më pak se me pjerrësinë optimale, sipas PVGIS.',
      en: 'Panels at a low tilt, in rows facing east and west, usually on a ballasted frame. They need less space between rows and spread the output across morning and afternoon, but produce less over the year: in Tirana about 16% less than at the optimal tilt, according to PVGIS.',
    },
    links: [{ post: 'sa-prodhon-paneli-diellor-ne-shqiperi', sec: 'orientimi-dhe-pjerresia' }, { cat: 'mounting-systems' }],
    see: ['yield', 'rails'],
  },
];
