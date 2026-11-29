// Plain-language help for every page of the admin panel (components/AdminHelp.astro). Written for someone
// opening the panel for the first time: what the page is for, how to work it, and what each option means.
// Editors that differ from their list page have their own entry (product, category, offer, order).
import type { Lang } from '../lib/i18n';

export type HelpKey =
  | 'dashboard' | 'orders' | 'order' | 'products' | 'product' | 'categories' | 'category' | 'sellers'
  | 'offers' | 'offer' | 'monitor' | 'quotes' | 'applications' | 'messages' | 'settings'
  | 'reviews' | 'alerts' | 'projects';

export type Help = {
  what: string;
  steps: string[];
  terms: [string, string][];
  /** Shown to seller accounts only. */
  seller?: string;
};

type Chrome = { summary: string; steps: string; terms: string };

const chrome: Record<Lang, Chrome> = {
  sq: { summary: 'Si funksionon kjo faqe dhe çfarë do të thonë opsionet', steps: 'Hap pas hapi', terms: 'Opsionet dhe fjalët në këtë faqe' },
  en: { summary: 'How this page works and what the options mean', steps: 'Step by step', terms: 'The options and words on this page' },
};

const sq: Record<HelpKey, Help> = {
  dashboard: {
    what: 'Përmbledhja e dyqanit: shitjet, porositë dhe çfarë pret për ju. Shumat përfshijnë TVSH-në 20%; porositë e anuluara nuk llogariten.',
    steps: [
      'Filloni te “Çfarë duhet bërë”: çdo detyrë ka një buton që ju çon drejt e te puna.',
      '“Stok i ulët” tregon produktet me 3 copë ose më pak; klikoni produktin për të përditësuar stokun para se të mbarojë.',
      'Kaloni mbi një shtyllë te “Shitjet sipas ditës” për shumën e asaj dite; “Shiko si tabelë” i jep të gjitha ditët.',
    ],
    terms: [
      ['Porosi të hapura', 'Të reja, të konfirmuara ose në përpunim: ende pa u dërguar.'],
      ['Shitje me TVSH', 'Sa paguan blerësit për produktet, me TVSH, pa transportin.'],
      ['Komisioni i platformës', 'Shfaqet vetëm kur ka disa shitës: pjesa e BeeD nga shitjet e shitësve të tjerë. Kur shet vetëm BeeD, nuk ka komision.'],
      ['Porositë sipas gjendjes', 'Ku ndodhen sot porositë e 90 ditëve të fundit.'],
      ['Fotot e katalogut', 'Sa produkte të publikuara kanë të paktën një foto. Ku mungon, dyqani shfaq markën.'],
    ],
    seller: 'Si shitës shihni vetëm rreshtat e porosive dhe ofertat tuaja.',
  },
  orders: {
    what: 'Të gjitha porositë e dyqanit, më të rejat në fillim. Porosia e një blerësi ndahet në një pako për çdo shitës.',
    steps: [
      'Filtroni sipas statusit, ose kërkoni me kodin e porosisë (BD-…) ose me numrin e telefonit.',
      'Hapni një porosi për të parë blerësin, pakot dhe historikun, dhe për t’i ndryshuar statusin.',
      'Çojeni porosinë përpara sapo ndodh diçka: E konfirmuar → Në përpunim → E dërguar → E dorëzuar.',
    ],
    terms: [
      ['E re', 'Blerësi e bëri, askush nuk e ka parë ende.'],
      ['E konfirmuar', 'Kontrolluat stokun dhe çmimin dhe e njoftuat blerësin.'],
      ['Në përpunim', 'Po paketohet ose po përgatitet.'],
      ['E dërguar / E dorëzuar', 'Në rrugë / në duart e blerësit.'],
      ['E anuluar', 'E ndalur. Stoku kthehet vetë në shitje, dhe një porosi e anuluar nuk rihapet.'],
      ['Pagesa', 'Para në dorë, transfertë bankare ose kartë. Porositë me kartë pa paguar pas 45 minutash anulohen vetë.'],
    ],
    seller: 'Shihni vetëm porositë që kanë produkte tuajat, dhe shumat e rreshtave tuaj.',
  },
  order: {
    what: 'Një porosi: kush bleu çfarë dhe gjithçka që i ka ndodhur.',
    steps: [
      'Kontrolloni të dhënat e blerësit dhe adresën e dorëzimit.',
      'Ndryshoni statusin me formularin. Shënimi për klientin del në historik dhe e sheh edhe klienti; për shënime private përdorni “Shënime të brendshme”.',
      'Kur mbërrijnë paratë e një transferte, shënoni pagesën. “Fleta e paketimit” hap fletën për ta printuar.',
    ],
    terms: [
      ['Pako', 'Produktet e një shitësi, që nisen bashkë. Kur shet vetëm BeeD, porosia ka një pako.'],
      ['Komisioni', 'Pjesa e BeeD nga çdo rresht.'],
      ['Historiku', 'Çdo ndryshim: çfarë, kush dhe kur.'],
      ['Anulimi', 'Kthen stokun në shitje. Nuk mund të zhbëhet.'],
    ],
  },
  products: {
    what: 'Katalogu: çdo produkt që dyqani mund të shesë. Çmimi dhe stoku nuk vendosen këtu, por te “Çmimet dhe stoku”.',
    steps: [
      'Filtroni sipas kategorisë, gjendjes ose fotos, ose kërkoni me markë, model ose emër.',
      'Hapni një produkt për t’i ndryshuar të dhënat, specifikimet dhe fotot.',
      '“Pa foto” shënon produktet që në dyqan shfaqin ende markën në vend të një fotoje.',
    ],
    terms: [
      ['Publikuar', 'Duket në dyqan.'],
      ['Skicë', 'E ruajtur por e fshehur: përdoreni kur produkti është ende në përgatitje.'],
      ['Arkivuar', 'E hequr nga dyqani; ruhet që porositë e vjetra ta tregojnë.'],
      ['I zgjedhur', 'Shfaqet në faqen kryesore.'],
      ['Çmime / Çmimi', 'Sa çmime ka produkti dhe çmimi më i ulët. “Pa çmim” do të thotë që blerësit nuk mund ta blejnë.'],
    ],
    seller: 'Katalogun e mban BeeD. Për të shitur një produkt, përdorni “Shto ofertën time” dhe vendosni çmimin dhe stokun tuaj.',
  },
  product: {
    what: 'Gjithçka që dyqani tregon për një produkt. Çmimin dhe stokun i shtoni në kutinë “Çmimi dhe stoku” në të djathtë.',
    steps: [
      'Zgjidhni në fillim kategorinë: ajo vendos cilat fusha specifikimesh dalin.',
      'Plotësoni emrat dhe përshkrimet në të dyja gjuhët, pastaj specifikimet.',
      'Ruajeni, pastaj shtoni foto në të djathtë (në telefon: poshtë). Fotoja e parë është ajo që blerësit shohin në fillim.',
    ],
    terms: [
      ['Adresa e faqes në internet', 'Fundi i adresës së produktit, p.sh. /produkt/jinko-tiger-neo. Lëreni bosh dhe krijohet nga marka dhe modeli.'],
      ['Përmasat', 'Në milimetra, si te fleta teknike; shfaqen në faqen e produktit.'],
      ['Specifikimet', 'Vlerat teknike me të cilat blerësit filtrojnë dhe krahasojnë. Ato të detyrueshme janë të shënuara.'],
      ['Fleta teknike', 'PDF-ja e prodhuesit, që hapet nga faqja e produktit.'],
      ['Fotot', 'JPG, PNG ose WebP. Zvogëlohen vetë; “Bëje kryesore” zgjedh atë që del në karta.'],
      ['Statusi', 'Skicë (e fshehur), Publikuar (në dyqan) ose Arkivuar (e hequr, ruhet për porositë e vjetra).'],
      ['I zgjedhur', 'Produkti del në faqen kryesore të dyqanit.'],
    ],
  },
  categories: {
    what: 'Repartet e dyqanit dhe, për secilin, lista e specifikimeve që kanë produktet e tij.',
    steps: [
      'Hapni një kategori për t’i ndryshuar emrat, adresat ose modelin e specifikimeve.',
      'Modeli vendos fushat në formularin e produktit dhe filtrat në dyqan.',
    ],
    terms: [
      ['Faqja në dyqan', 'Adresa e kategorisë në internet, për secilën gjuhë.'],
      ['Grupi', 'Ku del në menunë e dyqanit: energji, efiçencë ose ndërtim.'],
      ['Atributet', 'Specifikimet në modelin e saj.'],
      ['Aktive', 'Duket në dyqan. Një kategori joaktive fshihet bashkë me produktet e saj.'],
      ['Renditja', 'Numrat më të vegjël dalin të parët.'],
    ],
  },
  category: {
    what: 'Një kategori: emrat e saj dhe modeli i specifikimeve me të cilin plotësohen produktet.',
    steps: [
      'Vendosni emrat dhe hyrjen e shkurtër në të dyja gjuhët.',
      'Në model, shtoni një rresht për çdo specifikim; shënoni ato me të cilat blerësit duhet të filtrojnë ose krahasojnë.',
      'Nëse ndryshoni llojin e një specifikimi, vlerat ekzistuese kthehen; ato që nuk kthehen dot hiqen, dhe ju tregohet sa.',
    ],
    terms: [
      ['Emri i brendshëm', 'Emri i brendshëm i specifikimit, vetëm shkronja dhe _, p.sh. power_wp. Mos e ndryshoni pasi produktet e përdorin.'],
      ['Lloji', 'Numër (me njësi), listë (zgjedhje të caktuara), po/jo, ose tekst.'],
      ['Filtër në dyqan', 'Del si filtër në dyqan.'],
      ['Në tabelën e krahasimit', 'Del në tabelën e krahasimit.'],
      ['Në kartën e produktit', 'Shfaqet në kartën e produktit.'],
      ['Cila vlerë është më e mirë?', 'Për numrat: më e larta apo më e ulëta është më e mirë; krahasimi shënon vlerën më të mirë.'],
      ['Çmimi për njësi llogaritet sipas', 'Një numër (p.sh. fuqia në Wp) me të cilin pjesëtohet çmimi, që jep lekë/Wp ose lekë/m².'],
    ],
  },
  sellers: {
    what: 'Bizneset që shesin në dyqan: të dhënat, plani, komisioni dhe gjendja e tyre.',
    steps: [
      'Hapni një shitës për t’i ndryshuar të dhënat e kompanisë, planin dhe komisionin.',
      'Shitësit e rinj zakonisht vijnë nga “Aplikimet”: miratimi i një aplikimi e krijon shitësin këtu.',
    ],
    terms: [
      ['Plani', 'Start, Pro ose Partner; plani vendos komisionin.'],
      ['Komisioni', 'Përqindja e çdo shitjeje që shkon te BeeD.'],
      ['I verifikuar', 'Dokumentet e tij janë kontrolluar; dyqani tregon një shenjë.'],
      ['Gjendja', 'Ofertat e shitësve aktivë duken në dyqan; gjendjet e tjera i fshehin.'],
    ],
  },
  offers: {
    what: 'Çmimi dhe stoku i çdo produkti që shet BeeD. Nëse më vonë shtohen shitës të tjerë, çdo shitës ka çmimin e vet dhe blerësit i shohin krah për krah.',
    steps: [
      'Ndryshoni çmimin dhe stokun drejt në listë dhe shtypni “Ruaj” në atë rresht.',
      'Përdorni “Ndrysho të gjitha fushat” për transportin, sasinë minimale dhe çmimet për sasi.',
      'Mbajeni stokun të saktë: një porosi nuk mund të marrë më shumë se stoku.',
    ],
    terms: [
      ['Çmimi', 'Për njësi, me TVSH, në lekë.'],
      ['Stoku', 'Copët që ka sot. Porositë e ulin; anulimet e kthejnë.'],
      ['Aktive / Joaktive', 'Ofertat joaktive fshihen nga blerësit.'],
      ['Sponsorizuar', 'Del e para kur një produkt ka çmime nga disa shitës.'],
    ],
    seller: 'Shihni dhe ndryshoni vetëm ofertat tuaja.',
  },
  offer: {
    what: 'Çmimi dhe stoku i një produkti: çmimi, stoku, transporti dhe çmimet sipas sasisë.',
    steps: [
      'Vendosni çmimin për njësi me TVSH, dhe stokun.',
      'Vendosni transportin: tarifën për zonën 1 dhe, nëse doni, shumën mbi të cilën transporti është falas.',
      'Shtoni çmime për sasi nëse sasitë e mëdha marrin çmim më të ulët për njësi.',
    ],
    terms: [
      ['Koha e dorëzimit', 'Sa ditë pune zgjat zakonisht dorëzimi.'],
      ['Sasia minimale', 'Sasia më e vogël që mund të porosisë blerësi.'],
      ['Tarifa e transportit (zona 1)', 'Për porosi, deri në zonën 1; zonat 2 dhe 3 shtojnë shtesën e qytetit nga “Cilësimet”.'],
      ['Transport falas mbi', 'Shuma e porosisë nga e cila ky shitës nuk merr transport.'],
      ['Çmimet për sasi', 'Çmim më i ulët për njësi nga një sasi e caktuar, p.sh. nga 20 copë.'],
      ['Instalimi', 'Shitësi ofron edhe instalimin e produktit.'],
      ['Historiku i çmimit', 'Çdo ndryshim çmimi ruhet dhe u tregohet blerësve si grafik 90-ditor.'],
    ],
  },
  monitor: {
    what: 'Çmimet që duhen kontrolluar: produktet pa çmim dhe, kur ka disa shitës, ku çmimet ndryshojnë shumë.',
    steps: [
      'Kur ka disa shitës, një diferencë e madhe mund të jetë gabim shtypi në një çmim: hapni ofertën dhe kontrollojeni.',
      'Për produktet pa çmim, klikoni “Shto ofertë” dhe vendosni çmimin dhe stokun tuaj.',
    ],
    terms: [
      ['Diferenca', 'Sa është çmimi më i lartë mbi më të ulëtin, në përqindje.'],
      ['Një ofertë e vetme', 'Blerësi nuk ka me se ta krahasojë çmimin.'],
      ['Pa ofertë', 'Dyqani tregon “Kërko ofertë” në vend të çmimit.'],
      ['Çmim reference', 'Një çmim publik në euro, i gjetur në treg gjatë kërkimit, vetëm për krahasim.'],
    ],
  },
  quotes: {
    what: 'Kërkesa nga blerës që duan një çmim për një projekt të tërë. Ju përgjigjeni në bisedën e kërkesës.',
    steps: [
      'Hapni një kërkesë për të lexuar projektin dhe produktet e kërkuara.',
      'Përgjigjuni në bisedë me një çmim; blerësi e sheh në faqen e tij private.',
      'Mbylleni kërkesën kur zgjidhet.',
    ],
    terms: [
      ['E hapur / E mbyllur', 'Kërkesat e hapura marrin përgjigje; të mbyllurat jo.'],
      ['Çmimi i ofruar', 'Me TVSH; del i theksuar në bisedë.'],
    ],
  },
  applications: {
    what: 'Bizneset që kërkuan të shesin në dyqan përmes formularit “Shit me ne”.',
    steps: [
      'Lexoni aplikimin: kompania, NIPT-i, kategoritë dhe plani që duan.',
      'Miratojeni për ta krijuar shitësin (aktiv, me komisionin e planit), ose refuzojeni.',
      'Pas miratimit, hapni shitësin dhe kontrolloni të dhënat.',
    ],
    terms: [
      ['Plani i kërkuar', 'Plani që zgjodhi biznesi; komisioni merret nga Cilësimet → planet.'],
      ['NIPT', 'Numri tatimor shqiptar: një shkronjë, tetë shifra, një shkronjë.'],
    ],
  },
  messages: {
    what: 'Mesazhet e dërguara përmes formularit të kontaktit të dyqanit.',
    steps: [
      'Përgjigjuni me email ose telefon nga të dhënat në mesazh.',
      'Shënojeni si të trajtuar kur mbaroni, që të dalë nga numri “Në pritje të veprimit”.',
    ],
    terms: [['I trajtuar / Pa përgjigje', 'Nëse dikush i është përgjigjur apo jo.']],
  },
  settings: {
    what: 'Vlerat që përdor gjithë dyqani: transporti, pagesa në dorëzim, banka, kontakti, kursi i këmbimit dhe tarifat e energjisë.',
    steps: [
      'Çdo kuti ruhet më vete me “Ruaj këtë seksion”.',
      'Ndryshimet vlejnë menjëherë për porositë dhe kërkesat e reja; porositë e bëra i mbajnë çmimet e tyre.',
    ],
    terms: [
      ['Shtesa për zonën', 'I shtohet kostos bazë të transportit për qytetet e zonave 1, 2 dhe 3; qytetet e secilës zonë shfaqen te kutia “Dorëzimi”.'],
      ['Marrja në zyrën e BeeD', 'Blerësit mund ta marrin vetë porosinë në vend që të paguajnë transport.'],
      ['Kufiri i pagesës në dorëzim', 'Mbi këtë shumë, blerësit paguajnë me transfertë ose kartë.'],
      ['Të dhënat bankare', 'U tregohen blerësve që zgjedhin transfertë bankare.'],
      ['Planet', 'Komisioni në përqindje për çdo plan shitësi. Nuk përdoren sa kohë shet vetëm BeeD.'],
      ['Kursi i këmbimit', 'Lekë për një euro, për çmimet e referencës në euro.'],
      ['Tarifat e energjisë', 'I përdor kalkulatori diellor për të vlerësuar kursimin.'],
    ],
  },
  reviews: {
    what: 'Vlerësimet që klientët lënë për produktet. Asnjë vlerësim nuk del në dyqan pa e miratuar ju.',
    steps: [
      'Lexoni vlerësimet te “Presin miratim”.',
      'Shtypni “Publiko” që të dalë te faqja e produktit, ose “Refuzo” nëse është fyes, reklamë ose nuk ka lidhje me produktin.',
    ],
    terms: [
      ['Presin miratim', 'Ende pa u parë: nuk shfaqet në dyqan.'],
      ['Publikuar', 'Shfaqet te faqja e produktit.'],
      ['Refuzuar', 'Nuk shfaqet në dyqan.'],
    ],
  },
  alerts: {
    what: 'Klientët që kërkuan t’u tregoni kur bie çmimi i një produkti. “Gati për njoftim” do të thotë që çmimi arriti shumën që prisnin: dërgojuni emailin e përgatitur dhe shënojeni si të njoftuar.',
    steps: [
      'Hapni listën “Gati për njoftim”.',
      'Shtypni “Shkruaj e-mail”: hapet emaili juaj me tekstin gati. Dërgojeni.',
      'Shtypni “Shëno si të njoftuar”, që klienti të mos njoftohet dy herë.',
    ],
    terms: [
      ['Çmimi i kërkuar', 'Shuma që klienti tha se do të paguante.'],
      ['Çmimi sot', 'Çmimi më i ulët në dyqan sot; “pa ofertë” kur produkti nuk shitet tani.'],
      ['Çmimi ende lart', 'Çmimi është ende mbi shumën e kërkuar. “Mbylle pa njoftuar” e mbyll njoftimin pa i dërguar asgjë vizitorit.'],
      ['Njoftuar', 'Klientit i është dërguar emaili.'],
    ],
  },
  projects: {
    what: 'Galeria e instalimeve të përfunduara, që shfaqet në faqen publike “Projektet e përfunduara”. Një projekt del vetëm kur është publikuar dhe klienti ka dhënë pëlqimin.',
    steps: [
      'Shtypni “Projekt i ri” dhe plotësoni titullin, qytetin, llojin dhe shifrat.',
      'Shtoni një foto dhe shënoni që pronari ka dhënë lejen.',
      'Shënoni kutinë “Shfaqe në faqen…” kur projekti është gati të shfaqet.',
    ],
    terms: [
      ['E pa publikuar', 'I ruajtur, por nuk shfaqet në faqe.'],
      ['Pa leje', 'Pronari nuk ka dhënë ende pëlqimin: projekti nuk shfaqet.'],
    ],
  },
};

const en: Record<HelpKey, Help> = {
  dashboard: {
    what: 'A summary of the shop: sales, orders and what is waiting for you. Figures include 20% VAT; cancelled orders are left out.',
    steps: [
      'Start with “What needs doing”: each task has a button that takes you straight to the work.',
      '“Low stock” lists products with 3 pieces or fewer; click a product to update its stock before it sells out.',
      'Point at a column in “Sales per day” for that day’s total; “Show as a table” lists every day.',
    ],
    terms: [
      ['Open orders', 'New, confirmed or in progress: not shipped yet.'],
      ['Sales incl. VAT', 'What buyers paid for products, VAT included, delivery left out.'],
      ['Platform commission', 'Shown only when there are several sellers: BeeD’s share of the other sellers’ sales. While only BeeD sells, there is no commission.'],
      ['Orders by status', 'Where the orders of the last 90 days stand today.'],
      ['Catalogue photos', 'How many published products have at least one photo. Where one is missing, the shop shows the brand.'],
    ],
    seller: 'As a seller you see only your own order lines and offers.',
  },
  orders: {
    what: 'Every order placed in the shop, newest first. A buyer’s order is split into one parcel per seller.',
    steps: [
      'Filter by status, or search by order code (BD-…) or phone number.',
      'Open an order to see the buyer, the parcels and the timeline, and to change its status.',
      'Move the order forward as things happen: Confirmed → Processing → Shipped → Delivered.',
    ],
    terms: [
      ['New', 'The buyer placed it; nobody has looked at it yet.'],
      ['Confirmed', 'You checked stock and price and told the buyer.'],
      ['Processing', 'Being packed or prepared.'],
      ['Shipped / Delivered', 'On its way / in the buyer’s hands.'],
      ['Cancelled', 'Stopped. The stock goes back on sale by itself, and a cancelled order cannot be reopened.'],
      ['Payment', 'Cash on delivery, bank transfer or card. Card orders still unpaid after 45 minutes are cancelled automatically.'],
    ],
    seller: 'You see only orders that contain your products, and the totals of your own lines.',
  },
  order: {
    what: 'One order: who bought what, and everything that has happened to it.',
    steps: [
      'Check the buyer’s details and the delivery address.',
      'Change the status with the form. The note for the customer appears in the timeline and the customer sees it too; for private remarks use “Internal notes”.',
      'When a bank transfer arrives, record the payment. “Packing slip” opens the sheet to print.',
    ],
    terms: [
      ['Parcel', 'The products from one seller, sent together. When only BeeD sells, the order has one parcel.'],
      ['Commission', 'BeeD’s share of each line.'],
      ['Timeline', 'Every change: what, who and when.'],
      ['Cancelling', 'Puts the stock back on sale. It cannot be undone.'],
    ],
  },
  products: {
    what: 'The catalogue: every product the shop can sell. Price and stock are not set here but under “Prices & stock”.',
    steps: [
      'Filter by category, status or photo, or search by brand, model or name.',
      'Open a product to edit its details, specifications and photos.',
      '“No photo” marks products that still show the brand in the shop instead of a picture.',
    ],
    terms: [
      ['Published', 'Visible in the shop.'],
      ['Draft', 'Saved but hidden: use it while a product is still being prepared.'],
      ['Archived', 'Taken out of the shop; kept so old orders still show it.'],
      ['Featured', 'Shown on the home page.'],
      ['Prices / Price', 'How many prices the product has, and the lowest one. “No price” means buyers cannot buy it.'],
    ],
    seller: 'BeeD manages the catalogue. To sell a product, use “Add my offer” and set your own price and stock.',
  },
  product: {
    what: 'Everything the shop shows about one product. Add its price and stock in the “Price and stock” box on the right.',
    steps: [
      'Choose the category first: it decides which specification fields appear.',
      'Fill in the names and descriptions in both languages, then the specifications.',
      'Save, then add photos on the right (on a phone: further down). The first photo is the one buyers see first.',
    ],
    terms: [
      ['Web page address', 'The end of the product’s web address, e.g. /en/product/jinko-tiger-neo. Leave it empty and it is made from brand and model.'],
      ['Dimensions', 'In millimetres, as on the datasheet; shown on the product page.'],
      ['Specifications', 'The technical values buyers filter and compare by. Required ones are marked.'],
      ['Datasheet link', 'The manufacturer’s PDF, opened from the product page.'],
      ['Photos', 'JPG, PNG or WebP. They are resized automatically; “Make main” picks the one shown on cards.'],
      ['Status', 'Draft (hidden), Published (in the shop) or Archived (removed, kept for old orders).'],
      ['Featured', 'The product appears on the shop’s home page.'],
    ],
  },
  categories: {
    what: 'The shop’s departments and, for each one, the list of specifications its products have.',
    steps: [
      'Open a category to change its names, its addresses or its specification template.',
      'The template decides the fields in the product form and the filters in the shop.',
    ],
    terms: [
      ['Shop page', 'The category’s web address in each language.'],
      ['Group', 'Where it appears in the shop menu: energy, efficiency or building.'],
      ['Attributes', 'The specifications in its template.'],
      ['Active', 'Shown in the shop. An inactive category is hidden together with its products.'],
      ['Order', 'Lower numbers come first.'],
    ],
  },
  category: {
    what: 'One category: its names and the specification template its products are filled in with.',
    steps: [
      'Set the names and the short introduction in both languages.',
      'In the template, add a row for each specification; mark the ones buyers should filter or compare by.',
      'If you change a specification’s type, existing values are converted; values that cannot be are removed, and you are told how many.',
    ],
    terms: [
      ['Internal name', 'The specification’s internal name, letters and _ only, e.g. power_wp. Do not change it once products use it.'],
      ['Type', 'Number (with a unit), list (fixed choices), yes/no, or text.'],
      ['Filter in the shop', 'Appears as a filter in the shop.'],
      ['In the comparison table', 'Appears in the comparison table.'],
      ['On the product card', 'Shown on the product card.'],
      ['Which value is better?', 'For numbers: whether the higher or the lower is better; the comparison marks the best value.'],
      ['Unit price is worked out from', 'A number (e.g. power in Wp) the price is divided by, giving ALL/Wp or ALL/m².'],
    ],
  },
  sellers: {
    what: 'The businesses that sell in the shop: their details, plan, commission and status.',
    steps: [
      'Open a seller to edit their company details, plan and commission.',
      'New sellers usually come from “Applications”: approving one creates the seller here.',
    ],
    terms: [
      ['Plan', 'Start, Pro or Partner; the plan sets the commission.'],
      ['Commission', 'The percentage of each sale that goes to BeeD.'],
      ['Verified', 'Their documents have been checked; the shop shows a mark.'],
      ['Status', 'Offers from active sellers appear in the shop; any other status hides them.'],
    ],
  },
  offers: {
    what: 'The price and stock of every product BeeD sells. If other sellers join later, each has its own price and buyers see them side by side.',
    steps: [
      'Change price and stock straight in the list and press “Save” on that row.',
      'Use “Edit every field” for delivery, minimum quantity and volume prices.',
      'Keep stock accurate: an order can never take more than the stock.',
    ],
    terms: [
      ['Price', 'Per unit, VAT included, in lekë.'],
      ['Stock', 'Pieces available now. Orders lower it; cancellations put it back.'],
      ['Active / Inactive', 'Inactive offers are hidden from buyers.'],
      ['Sponsored', 'Shown first when a product has prices from several sellers.'],
    ],
    seller: 'You see and edit only your own offers.',
  },
  offer: {
    what: 'The price and stock of one product: price, stock, delivery and volume prices.',
    steps: [
      'Set the price per unit with VAT, and the stock.',
      'Set delivery: the fee to zone 1 and, if you like, an order total above which delivery is free.',
      'Add volume prices if larger quantities get a lower unit price.',
    ],
    terms: [
      ['Delivery time', 'How many working days delivery usually takes.'],
      ['Minimum quantity', 'The smallest amount a buyer can order.'],
      ['Delivery fee (zone 1)', 'Per order, to zone 1; zones 2 and 3 add the city surcharge from Settings.'],
      ['Free delivery above', 'The order total from which this seller does not charge delivery.'],
      ['Volume prices', 'A lower unit price from a given quantity, e.g. from 20 pieces.'],
      ['Installation', 'The seller also offers to install the product.'],
      ['Price history', 'Every price change is kept and shown to buyers as a 90-day chart.'],
    ],
  },
  monitor: {
    what: 'Prices that need checking: products without a price and, when there are several sellers, where prices differ a lot.',
    steps: [
      'When there are several sellers, a big spread can be a typing mistake in a price: open the offer and check.',
      'For products without a price, click “Add an offer” and enter your price and stock.',
    ],
    terms: [
      ['Spread', 'How far the highest price is above the lowest, in percent.'],
      ['Single offer', 'The buyer has nothing to compare the price with.'],
      ['No offer', 'The shop shows “Request a quote” instead of a price.'],
      ['Reference price', 'A public price in euro, found on the market during research, for comparison only.'],
    ],
  },
  quotes: {
    what: 'Requests from buyers who want a price for a whole project. You answer in the request’s thread.',
    steps: [
      'Open a request to read the project and the products asked for.',
      'Reply in the thread with a price; the buyer sees it on their private page.',
      'Close the request once it is settled.',
    ],
    terms: [
      ['Open / Closed', 'Open requests take replies; closed ones do not.'],
      ['Quoted price', 'VAT included; it stands out in the thread.'],
    ],
  },
  applications: {
    what: 'Businesses that asked to sell in the shop through the “Sell with us” form.',
    steps: [
      'Read the application: company, NIPT, categories and the plan they want.',
      'Approve it to create the seller (active, with the plan’s commission), or reject it.',
      'After approving, open the seller and check their details.',
    ],
    terms: [
      ['Requested plan', 'The plan the business chose; the commission comes from Settings → plans.'],
      ['NIPT', 'The Albanian tax number: one letter, eight digits, one letter.'],
    ],
  },
  messages: {
    what: 'Messages sent through the shop’s contact form.',
    steps: [
      'Answer by email or phone using the details in the message.',
      'Mark it handled when you are done, so it leaves the “Waiting for action” count.',
    ],
    terms: [['Handled / Not answered yet', 'Whether someone has answered it.']],
  },
  settings: {
    what: 'Values the whole shop uses: delivery, cash on delivery, bank details, contact, exchange rate and electricity tariffs.',
    steps: [
      'Each box saves on its own with “Save this section”.',
      'Changes apply at once to new orders and quotes; orders already placed keep their prices.',
    ],
    terms: [
      ['Zone surcharge', 'Added to the basic delivery cost for cities in zones 1, 2 and 3; the cities of each zone are listed in the “Delivery” box.'],
      ['Pick-up at the BeeD office', 'Buyers can collect their order themselves instead of paying for delivery.'],
      ['Cash-on-delivery limit', 'Above this total, buyers pay by transfer or card.'],
      ['Bank details', 'Shown to buyers who choose bank transfer.'],
      ['Plans', 'The commission percentage for each seller plan. Not used while only BeeD sells.'],
      ['Exchange rate', 'Lekë per euro, for reference prices in euro.'],
      ['Electricity tariffs', 'Used by the solar calculator to estimate savings.'],
    ],
  },
  reviews: {
    what: 'Reviews customers leave on products. No review appears in the shop until you approve it.',
    steps: [
      'Read the reviews under “Awaiting approval”.',
      'Press “Publish” to show it on the product page, or “Reject” if it is abusive, an advert or not about the product.',
    ],
    terms: [
      ['Awaiting approval', 'Not looked at yet: not shown in the shop.'],
      ['Published', 'Shown on the product page.'],
      ['Rejected', 'Not shown in the shop.'],
    ],
  },
  alerts: {
    what: 'Customers who asked to be told when a product’s price drops. “Ready to notify” means the price has reached their target: send the prepared email, then mark it as sent.',
    steps: [
      'Open the “Ready to notify” list.',
      'Press “Write e-mail”: your email program opens with the text ready. Send it.',
      'Press “Mark as sent”, so the customer is not told twice.',
    ],
    terms: [
      ['Target price', 'The price the customer said they would pay.'],
      ['Price today', 'The lowest price in the shop today; “no offer” when the product is not on sale right now.'],
      ['Price not reached yet', 'The price is still above the target. “Close without notifying” closes the alert without sending the visitor anything.'],
      ['Sent', 'The customer has been emailed.'],
    ],
  },
  projects: {
    what: 'The gallery of finished installations on the public “Completed projects” page. A project shows only when it is published and the customer has given consent.',
    steps: [
      'Press “New project” and fill in the title, city, kind and figures.',
      'Add a photo and tick that the owner gave permission.',
      'Tick “Show on the page…” when the project is ready to show.',
    ],
    terms: [
      ['Not published', 'Saved, but not shown on the site.'],
      ['No consent', 'The owner has not agreed yet: the project is not shown.'],
    ],
  },
};

const help: Record<Lang, Record<HelpKey, Help>> = { sq, en };

export const helpChrome = (lang: Lang): Chrome => chrome[lang];
export const helpFor = (lang: Lang, key: HelpKey): Help => help[lang][key];
export const isHelpKey = (k: unknown): k is HelpKey => typeof k === 'string' && k in sq;
