// Short buying guides for the five main energy shelves (categories.slug_en), shown under the product grid with their
// FAQ (FAQPage) — audit 2026-11-30, "category pages have almost no copy". Content only: views/Category.astro renders
// it through components/CategoryGuide.astro. Every figure comes from the sourced blog articles (src/content/blog/*.json)
// and the guide's research (src/content/renewables.ts, research/), with the same sources; "llogaritje jonë / our
// arithmetic" marks our own sums from those numbers. [n] = the n-th source of that guide.
// A FAQ marked `price: true` gets the shop's live price range for the shelf put in front of its answer (computed on the
// page from the offers, so it is never stale and never invented); with no priced offer the sentence is left out.
import type { Lang } from '../lib/i18n';

type Bi = Record<Lang, string>;
export type GuideSource = { label: Bi; url: string };
export type CategoryGuide = {
  h2: Bi;
  paragraphs: Bi[];
  faq: { q: Bi; a: Bi; price?: boolean }[];
  sources: GuideSource[];
};

const src = (sq: string, en: string, url: string): GuideSource => ({ label: { sq, en }, url });
/** A PVGIS 5.3 run for 1 kWp with 14% losses, in the same parameter order as research/pvgis-albania.json. */
const pvgis = (q: string) => `https://re.jrc.ec.europa.eu/api/v5_3/PVcalc?${q}&outputformat=json`;
const INSTR = src('Ministria e Infrastrukturës dhe Energjisë, Udhëzimi 3/2019', 'Ministry of Infrastructure and Energy, Instruction 3/2019', 'https://web.archive.org/web/20250420015647/https://ere.gov.al/doc/Udhezim_3_20.06.2019%20(2).pdf');
const ERE_TAR = src('ERE, tarifat për vitin 2026 (Vendimi 322/2025)', 'ERE, tariffs for 2026 (Decision 322/2025)', 'https://ere.gov.al/media/files/2025/12/24/Tarifat_dhe_%C3%87mimet_e_energjis%C3%AB_Elektrike_dhe_Gazit_natyror_p%C3%ABr_VITIN_2026.pdf');
const ERE_AR = src('ERE, Raporti vjetor 2025', 'ERE, Annual Report 2025', 'https://www.ere.gov.al/images/files/2026/09/11/Annual_Report_2025.pdf');
const LAW_24 = src('Ligji 24/2023 për burimet e rinovueshme (përkthimi i ERE-s)', 'Law 24/2023 on renewable sources (ERE translation)', 'https://www.ere.gov.al/media/files/2024/01/31/Law_no._24_2023_On_the_promotion_of_the_use_of_energy_from_renewable_sources.pdf');
const PV_MAG = src('pv magazine, 27.08.2026', 'pv magazine, 27 Aug 2026', 'https://www.pv-magazine.com/2026/08/27/albanias-solar-market-shifts-toward-storage-market-integration/');
const PVGIS_TIRANE = src('PVGIS 5.3, JRC (Tiranë)', 'PVGIS 5.3, JRC (Tirana)', pvgis('lat=41.32833&lon=19.81806&peakpower=1&loss=14&optimalangles=1'));
const DOE_SWH = src('Departamenti i Energjisë i SHBA-së (DOE), ngrohja diellore e ujit', 'US Department of Energy (DOE), solar water heating', 'http://www1.eere.energy.gov/solar/pdfs/34279.pdf');
const CALPAK = src('Calpak Mark-5, fleta teknike', 'Calpak Mark-5, datasheet', 'https://calpak.gr/wp-content/uploads/2024/10/Mark5_brochure_2022.05.08_EN_high-res-1.pdf');
const DAIKIN_HP = src('Daikin, katalogu i Altherma 3 R (ECPEN22-786)', 'Daikin, Altherma 3 R catalogue (ECPEN22-786)', 'https://www.daikin.eu/content/dam/global-assets/internet-denv/catalogues_brochures/commercial/Daikin%20Altherma%203%20R%20Product%20Catalogue%20ECPEN22-786.pdf');
const PYLONTECH = src('Pylontech US5000, fleta teknike', 'Pylontech US5000, datasheet', 'https://en.pylontech.com.cn/profile/upload/2026/06/23/US%205000%20Spec_1782186290116.pdf');
const SMA = src('SMA Sunny Tripower 10.0, fleta teknike', 'SMA Sunny Tripower 10.0, datasheet', 'https://files.sma.de/downloads/STP8-10-3AV-40-DS-en-41.pdf');

export const CATEGORY_GUIDES: Record<string, CategoryGuide> = {
  'solar-panels': {
    h2: { sq: 'Si të zgjidhni panelet diellore', en: 'How to choose solar panels' },
    paragraphs: [
      {
        sq: 'Nisuni nga konsumi, jo nga madhësia e çatisë. Udhëzimi 3/2019 e përmason impiantin sipas konsumit vjetor të dy viteve të fundit, me 1 400 kWh për çdo kWp [1]: një familjeje që harxhon 350 kWh në muaj, pra 4 200 kWh në vit, i duhen rreth 3 kWp. Për sa kohë teprica nuk paguhet, një sistem më i madh se nevoja juaj nuk sjell kursim shtesë.',
        en: 'Start from your consumption, not from the size of the roof. Instruction 3/2019 sizes a system from the annual consumption of the last two years, at 1,400 kWh per kWp [1]: a household using 350 kWh a month, i.e. 4,200 kWh a year, needs about 3 kWp. As long as the surplus is not paid for, a system larger than your needs brings no extra saving.',
      },
      {
        sq: 'Prodhimi ndryshon sipas qytetit: sipas PVGIS, 1 kWp me pjerrësinë më të mirë prodhon në vit nga 1 358 kWh në Kukës deri në 1 521 kWh në Fier [2][3]. Edhe montimi ka rëndësi: në Tiranë, panelet e vendosura ngjitur me një çati 30° prodhojnë rreth 4% më pak se panelet e ajrosura nga pas [4][5] (llogaritje jonë).',
        en: 'Output depends on the city: according to PVGIS, 1 kWp at the best tilt makes from 1,358 kWh a year in Kukës to 1,521 kWh in Fier [2][3]. Mounting matters too: in Tirana, panels fitted flush on a 30° roof make about 4% less than panels with air behind them [4][5] (our arithmetic).',
      },
      {
        sq: 'Kur krahasoni panelet, shikoni çmimin për Wp, koeficientin e temperaturës (sa më afër zeros, aq më pak humbet paneli në vapë) dhe dy garancitë: ajo e produktit mbulon defektet, ndërsa ajo e performancës tregon sa fuqi duhet të ketë paneli pas 25 ose 30 vjetësh. Për shembull, Jinko Tiger Neo 3.0 jep 12 vjet garanci produkti dhe 30 vjet garanci performance, me 88,85% të fuqisë në fund [6].',
        en: 'When you compare panels, look at the price per Wp, the temperature coefficient (the closer to zero, the less the panel loses in the heat) and the two warranties: the product warranty covers defects, while the performance warranty states how much power the panel must still have after 25 or 30 years. The Jinko Tiger Neo 3.0, for example, gives 12 years of product warranty and 30 years of performance warranty, with 88.85% of its power at the end [6].',
      },
    ],
    faq: [
      {
        price: true,
        q: { sq: 'Sa kushton një sistem diellor për shtëpi?', en: 'How much does a home solar system cost?' },
        a: {
          sq: 'Për një sistem të plotë të instaluar në Shqipëri nuk kemi gjetur një çmim publik të verifikuar. Si pikë krahasimi, në Itali një impiant shtëpiak kushtonte 1 200–1 600 € për kWp në vitin 2024 [7]; çmimin real e jep vetëm një ofertë për çatinë tuaj.',
          en: 'We have not found a verified public price for a complete installed system in Albania. As a reference, a home system in Italy cost €1,200–1,600 per kWp in 2024 [7]; only a quote for your own roof gives the real price.',
        },
      },
      {
        q: { sq: 'Sa panele më duhen?', en: 'How many panels do I need?' },
        a: {
          sq: 'Pjesëtoni konsumin vjetor me 1 400 kWh për të gjetur kWp-të [1], pastaj pjesëtoni vatët me fuqinë e një paneli. Për shembull, 3 kWp me panele 450 Wp janë 3 000 ÷ 450 ≈ 7 panele (llogaritje jonë).',
          en: 'Divide your annual consumption by 1,400 kWh to get the kWp [1], then divide the watts by the power of one panel. For example, 3 kWp with 450 Wp panels is 3,000 ÷ 450 ≈ 7 panels (our arithmetic).',
        },
      },
      {
        q: { sq: 'A më duhet leje për panele diellore në çati?', en: 'Do I need a permit for solar panels on my roof?' },
        a: {
          sq: 'Po. Sipas Udhëzimit 3/2019, ju duhet leja e bashkisë për punime me deklaratë paraprake dhe miratimi i OSSH-së, e cila përgjigjet brenda 30 ditëve pune; pas miratimit keni 6 muaj për instalimin [1]. Sipas pv magazine, rregullat e majit 2026 përcaktojnë procedurën e lidhjes [8], prandaj pyesni OSSH-në se cilën procedurë ndjek sot.',
          en: 'Yes. Under Instruction 3/2019 you need the municipality’s permit for works by prior declaration and the approval of the distribution operator (OSSH), which answers within 30 working days; after approval you have 6 months to install [1]. According to pv magazine, rules issued in May 2026 set the connection procedure [8], so ask the OSSH which procedure it follows today.',
        },
      },
      {
        q: { sq: 'A paguhet energjia që i jap rrjetit?', en: 'Am I paid for the energy I send to the grid?' },
        a: {
          sq: 'Ligji 24/2023 parashikon faturimin neto, me një çmim që e cakton ERE-ja [9], por deri në tetor 2026 nuk gjetëm asnjë çmim të publikuar në lekë/kWh. Prandaj vlera kryesore e paneleve është energjia që e përdorni vetë, dhe kalkulatori ynë e llogarit tepricën me 0 lekë.',
          en: 'Law 24/2023 provides for net billing, at a price set by ERE [9], but up to October 2026 we found no published price in lekë/kWh. So the panels’ main value is the energy you use yourself, and our calculator counts the surplus at 0 lekë.',
        },
      },
    ],
    sources: [
      INSTR,
      src('PVGIS 5.3, JRC (Kukës)', 'PVGIS 5.3, JRC (Kukës)', pvgis('lat=42.083&lon=20.417&peakpower=1&loss=14&optimalangles=1')),
      src('PVGIS 5.3, JRC (Fier)', 'PVGIS 5.3, JRC (Fier)', pvgis('lat=40.725&lon=19.55722&peakpower=1&loss=14&optimalangles=1')),
      src('PVGIS 5.3, JRC (Tiranë, 30° jug, panele të ajrosura)', 'PVGIS 5.3, JRC (Tirana, 30° south, ventilated panels)', pvgis('lat=41.32833&lon=19.81806&peakpower=1&loss=14&angle=30&aspect=0')),
      src('PVGIS 5.3, JRC (Tiranë, 30° jug, panele ngjitur me çatinë)', 'PVGIS 5.3, JRC (Tirana, 30° south, panels flush with the roof)', pvgis('lat=41.32833&lon=19.81806&peakpower=1&loss=14&angle=30&aspect=0&mountingplace=building')),
      src('Jinko Tiger Neo 3.0 670 Wp, fleta teknike', 'Jinko Tiger Neo 3.0 670 Wp, datasheet', 'https://jinkosolarcdn.shwebspace.com/uploads/6aac905e/JKM650-670N-66QL6-BDV-F4-EN.pdf'),
      src('IEA PVPS, raporti kombëtar i Italisë 2024', 'IEA PVPS, National Survey Report Italy 2024', 'https://iea-pvps.org/national_survey/nsr-italy-2024/'),
      PV_MAG,
      LAW_24,
    ],
  },

  inverters: {
    h2: { sq: 'Si të zgjidhni inverterin', en: 'How to choose an inverter' },
    paragraphs: [
      {
        sq: 'Inverteri e kthen rrymën e vazhduar (DC) të paneleve në rrymë alternative (AC) për shtëpinë dhe për rrjetin. Zgjedhja e parë varet nga lidhja juaj: inverter njëfazor për një lidhje njëfazore dhe trefazor për një lidhje trefazore. Nëse nuk e dini çfarë lidhjeje keni, shikoni kontratën ose pyesni OSHEE-në.',
        en: 'The inverter turns the panels’ direct current (DC) into alternating current (AC) for the house and the grid. The first choice depends on your connection: a single-phase inverter for a single-phase connection and a three-phase one for three-phase. If you do not know which you have, check your contract or ask OSHEE.',
      },
      {
        sq: 'Sa panele pranon një inverter e tregon “fuqia maksimale PV” në fletën teknike. Për shembull, Fronius Primo GEN24 5.0 Plus ka 5 kW fuqi AC dhe pranon deri në 7,5 kWp panele [1], ndërsa SMA Sunny Tripower 10.0 pranon deri në 15 kWp [2]. Kalkulatori dhe paketat tona zgjedhin një inverter me fuqi AC të paktën 70% të fuqisë së paneleve.',
        en: 'How many panels an inverter accepts is given by the “max PV power” on its datasheet. The Fronius Primo GEN24 5.0 Plus, for example, has 5 kW of AC power and accepts up to 7.5 kWp of panels [1], while the SMA Sunny Tripower 10.0 accepts up to 15 kWp [2]. Our calculator and packages choose an inverter with AC power of at least 70% of the panels’ power.',
      },
      {
        sq: 'Nëse mendoni të shtoni bateri, tani ose më vonë, merrni një inverter hibrid dhe kontrolloni listën e përputhshmërisë: Deye SUN-10K-SG04LP3-EU pranon vetëm bateri 40–60 V [3], ndërsa Huawei SUN2000-10KTL-M1 lejon vetëm bateritë e veta LUNA2000 [4]. Efikasiteti europian i inverterëve në katalogun tonë është 97,0–98,4% [5][6]; ai është më afër përdorimit të përditshëm se efikasiteti maksimal.',
        en: 'If you plan to add a battery, now or later, take a hybrid inverter and check the compatibility list: the Deye SUN-10K-SG04LP3-EU accepts only 40–60 V batteries [3], while the Huawei SUN2000-10KTL-M1 allows only Huawei’s own LUNA2000 batteries [4]. The European efficiency of the inverters in our catalogue is 97.0–98.4% [5][6]; it is closer to everyday use than peak efficiency.',
      },
    ],
    faq: [
      {
        price: true,
        q: { sq: 'Sa kushton një inverter?', en: 'How much does an inverter cost?' },
        a: {
          sq: 'Si krahasim, në shtator 2026 inverterët hibridë 1–20 kW kushtonin mesatarisht 94,66 €/kW në platformën europiane të shitjes me shumicë sun.store [7]. Ky është çmim mesatar me shumicë për bizneset, jo çmim për klientin.',
          en: 'As a reference, in September 2026 hybrid inverters of 1–20 kW averaged €94.66/kW on the European wholesale platform sun.store [7]. That is an average wholesale price for businesses, not a customer price.',
        },
      },
      {
        q: { sq: 'Inverter i lidhur me rrjetin apo hibrid?', en: 'Grid-tied or hybrid inverter?' },
        a: {
          sq: 'Inverteri i lidhur me rrjetin (on-grid) punon vetëm me panelet. Inverteri hibrid lidhet edhe me një bateri, por vetëm me bateritë që prodhuesi i ka në listën e përputhshmërisë. Nëse mund të shtoni bateri më vonë, zgjidhni një hibrid ose një model “gati për bateri”.',
          en: 'A grid-tied (on-grid) inverter works with panels only. A hybrid inverter also connects to a battery, but only to the batteries its maker lists as compatible. If you may add a battery later, choose a hybrid or a “battery ready” model.',
        },
      },
      {
        q: { sq: 'Sa garanci ka një inverter?', en: 'What warranty does an inverter have?' },
        a: {
          sq: 'Varet nga prodhuesi. Për shembull, SMA jep për Sunny Tripower 10.0 garanci 5 vjet si standard, 10 vjet falas me regjistrim dhe 15 vjet si opsion [2]. Kërkoni garancinë me shkrim dhe pyesni kush i trajton reklamimet në Shqipëri.',
          en: 'It depends on the maker. SMA, for example, gives the Sunny Tripower 10.0 a 5-year warranty as standard, 10 years free with registration and 15 years as an option [2]. Ask for the warranty in writing and who handles claims in Albania.',
        },
      },
    ],
    sources: [
      src('Fronius Primo GEN24 5.0 Plus, fleta teknike', 'Fronius Primo GEN24 5.0 Plus, datasheet', 'https://www.fronius.com/en/help-center/solar-energy/products/solar-inverters/gen24/primo-gen24-plus/fronius-primo-gen24-5-0-plus'),
      SMA,
      src('Deye SUN-5-12K-SG04LP3, fleta teknike', 'Deye SUN-5-12K-SG04LP3, datasheet', 'https://www.deyeinverter.com/deyeinverter/2024/10/21/datasheet_sun-5-12k-sg04lp3_241021_en.pdf'),
      src('Huawei SUN2000-10KTL-M1, specifikimet teknike', 'Huawei SUN2000-10KTL-M1, specifications', 'https://solar.huawei.com/en/products/sun2000-3-4-5-6-8-10ktl-m1/specs/'),
      src('Deye SUN-10K-SG04LP3-EU, fleta teknike', 'Deye SUN-10K-SG04LP3-EU, datasheet', 'https://hqcdn.hqsmartcloud.com/deyeinverter/2026/09/15/BDatasheetSUN-5-12K-SG04LP320260911en.pdf'),
      src('Huawei SUN2000-30KTL-M3, fleta teknike', 'Huawei SUN2000-30KTL-M3, datasheet', 'https://solar.huawei.com/en/products/sun2000-30-36-40ktl-m3/'),
      src('PV Tech, çmimet e paneleve dhe të inverterëve në Europë, shtator 2026', 'PV Tech, European module and inverter prices, September 2026', 'https://www.pv-tech.org/european-pv-module-prices-ease-out-in-september/'),
    ],
  },

  batteries: {
    h2: { sq: 'Si të zgjidhni baterinë', en: 'How to choose a battery' },
    paragraphs: [
      {
        sq: 'Bateria ia vlen kur panelet prodhojnë gjatë ditës më shumë se sa përdorni dhe energjinë e harxhoni kryesisht në mbrëmje. Sipas Udhëzimit 3/2019, teprica mbi konsumin mujor i kalon furnizuesit pa kundërshpërblim derisa të miratohet metodologjia e çmimit [1]; në mars 2026 kjo metodologji ishte ende në miratim [2]. Prandaj çdo kWh që ruani ju kursen sa një kWh e blerë: rreth 10,2 lekë me TVSH për shumicën e familjeve, duke supozuar se tarifa 8,5 lekë/kWh e ERE-s është pa TVSH (llogaritje jonë [3]).',
        en: 'A battery pays off when the panels make more during the day than you use and you use most of your energy in the evening. Under Instruction 3/2019 the surplus above the month’s consumption goes to the supplier without payment until the price methodology is approved [1]; in March 2026 that methodology was still awaiting approval [2]. So every kWh you store saves you as much as a kWh you would buy: about 10.2 lekë with VAT for most households, assuming ERE’s 8.5 lekë/kWh tariff excludes VAT (our arithmetic [3]).',
      },
      {
        sq: 'Për madhësinë, merrni kWh-të që përdorni nga perëndimi i diellit deri në mëngjes dhe pjesëtojini me thellësinë e shkarkimit (DoD): 6 kWh me DoD 95% kërkojnë rreth 6,3 kWh kapacitet nominal (llogaritje jonë). Krahasoni kapacitetin e përdorshëm, jo atë nominal: Pylontech US5000 ka 4,8 kWh nominale, nga të cilat 4,56 kWh të përdorshme [4].',
        en: 'For the size, take the kWh you use from sunset to morning and divide them by the depth of discharge (DoD): 6 kWh at 95% DoD need about 6.3 kWh of nominal capacity (our arithmetic). Compare usable capacity, not nominal: the Pylontech US5000 has 4.8 kWh nominal, of which 4.56 kWh are usable [4].',
      },
      {
        sq: 'Bateria punon vetëm me një inverter hibrid që pranon tensionin e saj (48 V ose tension të lartë) dhe që e ka në listën e përputhshmërisë; tensioni i njëjtë nuk mjafton. Faqja e çdo baterie në dyqanin tonë tregon me cilët inverterë punon.',
        en: 'A battery works only with a hybrid inverter that accepts its voltage (48 V or high voltage) and lists it as compatible; the same voltage alone is not enough. Each battery’s page in our shop shows which inverters it works with.',
      },
    ],
    faq: [
      {
        price: true,
        q: { sq: 'Sa kushton një bateri për shtëpi?', en: 'How much does a home battery cost?' },
        a: {
          sq: 'Për një bateri të instaluar në Shqipëri nuk kemi gjetur çmim publik. BloombergNEF raportoi për vitin 2025 një çmim mesatar prej 70 $/kWh për paketat e baterive për ruajtje stacionare [5], por ky është çmimi i paketës, jo i një baterie shtëpiake të instaluar bashkë me inverterin dhe punën.',
          en: 'We have not found a public price for an installed battery in Albania. BloombergNEF reported an average of $70/kWh for stationary storage battery packs in 2025 [5], but that is the pack price, not that of a home battery installed with its inverter and labour.',
        },
      },
      {
        q: { sq: 'A më furnizon bateria kur ndërpritet energjia?', en: 'Does the battery power my home during a power cut?' },
        a: {
          sq: 'Vetëm nëse inverteri dhe instalimi janë projektuar për funksionin rezervë (backup). Pyesni instaluesin cilat qarqe të shtëpisë do të mbeten me energji dhe sa kW mund të japë sistemi njëkohësisht.',
          en: 'Only if the inverter and the installation are designed for backup. Ask the installer which circuits in the house will stay powered and how many kW the system can supply at once.',
        },
      },
      {
        q: { sq: 'Sa zgjat një bateri?', en: 'How long does a battery last?' },
        a: {
          sq: 'Shikoni ciklet dhe garancinë me shkrim. Fleta teknike e Pylontech US5000 jep 6 000 cikle [4], ndërsa BYD Battery-Box Premium HVS 10.2 nuk i jep ciklet, por jep 10 vjet garanci [6]. Kur fleta teknike nuk i jep ciklet, kërkoni garancinë: sa vjet vlen, çfarë mbulon dhe kush i trajton reklamimet në Shqipëri.',
          en: 'Look at the cycle life and the written warranty. The Pylontech US5000 datasheet gives 6,000 cycles [4], while the BYD Battery-Box Premium HVS 10.2 gives no cycle count but a 10-year warranty [6]. When a datasheet gives no cycles, ask for the warranty: how many years, what it covers and who handles claims in Albania.',
        },
      },
    ],
    sources: [
      INSTR,
      ERE_AR,
      ERE_TAR,
      PYLONTECH,
      src('BloombergNEF, çmimet e paketave të baterive, 09.12.2025', 'BloombergNEF, battery pack prices, 9 Dec 2025', 'https://about.bnef.com/insights/clean-energy/lithium-ion-battery-pack-prices-fall-to-108-per-kilowatt-hour-despite-rising-metal-prices-bloombergnef/'),
      src('BYD Battery-Box Premium HVS, fleta teknike', 'BYD Battery-Box Premium HVS, datasheet', 'https://bydbatterybox.com/uploads/downloads/BCU2.0_BBOX_HVS_Datasheet_EN_V1.0_250328-67ee42d4ced21.pdf'),
    ],
  },

  'heat-pumps': {
    h2: { sq: 'Si të zgjidhni pompën e nxehtësisë', en: 'How to choose a heat pump' },
    paragraphs: [
      {
        sq: 'Pompa e nxehtësisë ajër–ujë e merr nxehtësinë nga ajri i jashtëm dhe e çon në ujin e radiatorëve, të ngrohjes me dysheme dhe të përdorimit. Për çdo 1 kWh energji elektrike ajo jep disa kWh nxehtësi: Daikin Altherma 3 R 6 kW deklaron COP 4,85 në A7/W35 (ajri jashtë 7 °C, uji 35 °C) dhe SCOP 4,47 me ujë 35 °C [1].',
        en: 'An air-to-water heat pump takes heat from the outside air and moves it into the water of the radiators, the underfloor heating and the hot-water tank. For every 1 kWh of electricity it gives several kWh of heat: the Daikin Altherma 3 R 6 kW declares a COP of 4.85 at A7/W35 (7 °C outside air, 35 °C water) and an SCOP of 4.47 with 35 °C water [1].',
      },
      {
        sq: 'Krahasoni modelet me SCOP-in, që tregon efikasitetin gjatë gjithë sezonit, në temperaturën e ujit që do të përdorni: 35 °C për ngrohjen me dysheme ose 55 °C për shumë radiatorë. Etiketa energjetike e BE-së jep një klasë për secilën temperaturë [2]. Fuqinë në kW e llogarit instaluesi nga humbjet e nxehtësisë së shtëpisë, jo me sy.',
        en: 'Compare models by their SCOP, the efficiency over the whole season, at the water temperature you will use: 35 °C for underfloor heating or 55 °C for many radiators. The EU energy label gives one class for each temperature [2]. The installer works out the capacity in kW from the house’s heat loss, not by eye.',
      },
      {
        sq: 'Shembull (llogaritje jonë): 6 000 kWh nxehtësi në një sezon kërkojnë rreth 1 342 kWh energji elektrike me SCOP 4,47, kundrejt rreth 6 000 kWh me një ngrohës me rezistencë. Kujdes me pragun e ERE-s: kur konsumi i muajit kalon 700 kWh, e gjithë fatura e muajit llogaritet me 9,5 lekë/kWh në vend të 8,5 [3].',
        en: 'Example (our arithmetic): 6,000 kWh of heat in a season take about 1,342 kWh of electricity at an SCOP of 4.47, against about 6,000 kWh with a resistance heater. Mind ERE’s threshold: once a month’s consumption passes 700 kWh, the whole month is billed at 9.5 lekë/kWh instead of 8.5 [3].',
      },
    ],
    faq: [
      {
        price: true,
        q: { sq: 'Sa kushton një pompë nxehtësie?', en: 'How much does a heat pump cost?' },
        a: {
          sq: 'Për pompat ajër–ujë të instaluara në Shqipëri nuk kemi gjetur çmime publike të verifikuara. Çmimi i plotë varet nga modeli, nga fuqia që i duhet shtëpisë dhe nga puna e instalimit.',
          en: 'We have not found verified public prices for installed air-to-water heat pumps in Albania. The full price depends on the model, the capacity the house needs and the installation work.',
        },
      },
      {
        q: { sq: 'A është kondicioneri inverter pompë nxehtësie?', en: 'Is an inverter air conditioner a heat pump?' },
        a: {
          sq: 'Po. Kondicioneri inverter që ngroh është pompë nxehtësie ajër–ajër: ngroh ajrin e dhomës. Pompa ajër–ujë ngroh ujin e radiatorëve, të ngrohjes me dysheme dhe ujin e përdorimit.',
          en: 'Yes. An inverter air conditioner that heats is an air-to-air heat pump: it heats the room’s air. An air-to-water heat pump heats the water of the radiators, the underfloor heating and the hot-water tank.',
        },
      },
      {
        q: { sq: 'A mund ta ushqej pompën e nxehtësisë me panele diellore?', en: 'Can I run a heat pump on solar panels?' },
        a: {
          sq: 'Pjesërisht. Sipas PVGIS, në Tiranë 1 kWp panele prodhon rreth 82 kWh në dhjetor dhe rreth 161 kWh në korrik [4], pra më pak pikërisht kur pompa punon më shumë. Izolimi e ul vetë nevojën për nxehtësi, prandaj zakonisht ia vlen të vijë i pari.',
          en: 'Partly. According to PVGIS, 1 kWp of panels in Tirana makes about 82 kWh in December and about 161 kWh in July [4], so less exactly when the pump works hardest. Insulation lowers the heat demand itself, so it is usually worth doing first.',
        },
      },
    ],
    sources: [
      DAIKIN_HP,
      src('Komisioni Evropian, etiketa energjetike e ngrohësve të ambienteve', 'European Commission, space heater energy label', 'https://energy-efficient-products.ec.europa.eu/product-list/space-heaters_en'),
      ERE_TAR,
      PVGIS_TIRANE,
    ],
  },

  'solar-water-heaters': {
    h2: { sq: 'Si të zgjidhni ngrohësin diellor të ujit', en: 'How to choose a solar water heater' },
    paragraphs: [
      {
        sq: 'Ngrohësi diellor e ngroh ujin me një kolektor në çati dhe e ruan në një depozitë të izoluar; në ditët pa diell e ndihmon një rezistencë elektrike. Në sistemin me termosifon, uji i ngrohtë ngjitet vetë në depozitë, prandaj sistemi nuk ka pompë dhe punon edhe kur ndërpritet energjia elektrike [1].',
        en: 'A solar water heater warms the water in a collector on the roof and stores it in an insulated tank; on sunless days an electric element helps. In a thermosiphon system the hot water rises into the tank by itself, so the system has no pump and keeps working during a power cut [1].',
      },
      {
        sq: 'Madhësinë e zgjidhni sipas numrit të personave. Për 4–5 veta, Calpak jep modelin 160/2.6, me depozitë 151 litra dhe kolektor 2,60 m², ndërsa për 5–6 veta një depozitë 192 litra [2]. Një depozitë prej 151 litrash, plot me ujë, peshon mbi 150 kg, prandaj instaluesi duhet ta kontrollojë çatinë [1].',
        en: 'Choose the size by the number of people. For 4–5 people Calpak gives the 160/2.6 model, with a 151-litre tank and a 2.60 m² collector, and a 192-litre tank for 5–6 people [2]. A 151-litre tank full of water weighs over 150 kg, so the installer should check the roof [1].',
      },
      {
        sq: 'Calpak deklaron se modeli 160/2.6 jep 2 323 kWh nxehtësi në vit në kushtet e provës për Athinën [2]; me bojler elektrik, me 8,5 lekë/kWh, kjo do të kushtonte rreth 19 700 lekë në vit pa TVSH [3] (llogaritje jonë). Në zonat ku temperatura bie shpesh nën zero, DOE nuk i këshillon sistemet pasive pa mbrojtje nga ngrirja [1]; temperatura mesatare vjetore është 11,3 °C në Korçë dhe 17,3 °C në Vlorë [4][5].',
        en: 'Calpak declares that the 160/2.6 gives 2,323 kWh of heat a year under the test conditions for Athens [2]; with an electric boiler at 8.5 lekë/kWh that would cost about 19,700 lekë a year without VAT [3] (our arithmetic). Where temperatures often fall below zero, the DOE does not advise passive systems without freeze protection [1]; the mean annual temperature is 11.3 °C in Korçë and 17.3 °C in Vlorë [4][5].',
      },
    ],
    faq: [
      {
        q: { sq: 'Sa litra duhet të ketë ngrohësi diellor për një familje me 4 veta?', en: 'How many litres does a family of four need?' },
        a: {
          sq: 'Calpak jep për 4–5 veta një sistem me depozitë 151 litra dhe kolektor 2,60 m² [2]. Nëse familja përdor shumë ujë të ngrohtë, për shembull me shumë dushe në mbrëmje, zgjidhni një model më të madh.',
          en: 'For 4–5 people Calpak gives a system with a 151-litre tank and a 2.60 m² collector [2]. If the family uses a lot of hot water, for example many evening showers, choose a larger model.',
        },
      },
      {
        q: { sq: 'A funksionon ngrohësi diellor në dimër?', en: 'Does a solar water heater work in winter?' },
        a: {
          sq: 'Po, por dielli është më i dobët dhe rezistenca elektrike punon më shumë. Në zonat malore, si në Korçë ose në Kukës, pyesni instaluesin si mbrohet sistemi nga ngrirja dhe nëse ju duhet një sistem me pompë dhe lëng antingrirës [1].',
          en: 'Yes, but the sun is weaker and the electric element works more. In mountain areas such as Korçë or Kukës, ask the installer how the system is protected from freezing and whether you need a pumped system with antifreeze [1].',
        },
      },
      {
        q: { sq: 'Kolektor me pllakë të sheshtë apo me tuba vakuumi?', en: 'Flat-plate or evacuated-tube collector?' },
        a: {
          sq: 'Kolektori me pllakë të sheshtë është lloji më i zakonshëm në shtëpi. Ai me tuba vakuumi humbet më pak nxehtësi falë vakuumit, por është më pak i përhapur [1]; zgjedhja varet nga klima, buxheti dhe sasia e ujit të ngrohtë që ju duhet.',
          en: 'The flat-plate collector is the most common type for homes. The evacuated-tube collector loses less heat thanks to the vacuum but is less widespread [1]; the choice depends on the climate, the budget and how much hot water you need.',
        },
      },
    ],
    sources: [
      DOE_SWH,
      CALPAK,
      ERE_TAR,
      src('Global Solar Atlas, Banka Botërore (Korçë)', 'Global Solar Atlas, World Bank (Korçë)', 'https://api.globalsolaratlas.info/data/lta?loc=40.6186,20.7808'),
      src('Global Solar Atlas, Banka Botërore (Vlorë)', 'Global Solar Atlas, World Bank (Vlorë)', 'https://api.globalsolaratlas.info/data/lta?loc=40.4667,19.4897'),
    ],
  },
};
