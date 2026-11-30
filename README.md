# BeeD Energy

A bilingual (Albanian / English) online marketplace for renewable energy in Albania: solar panels, inverters, batteries, heat pumps, solar water heaters and EV chargers, with insulation, windows and building materials as the second shelf. Suppliers, installers and construction companies list offers on a shared catalogue, and buyers compare prices, specifications and delivery side by side.

**Status: working prototype, not live.** Product models, specifications, dimensions and datasheet links are real. Sellers, their prices, stock and delivery fees are **sample data** (tagged "shembull / sample" on the site). See [`NEEDS_VERIFICATION.md`](NEEDS_VERIFICATION.md) for everything that must be confirmed before launch.

## What is in it
- **Story home page:** one house, seven chapters, energy first (`src/content/story.ts`): solar panels, inverter, battery, heating / cooling / hot water, the car charger, meter and grid, and "the energy you don't lose" (insulation, windows, LED). Each chapter names the equipment it lights up in the house illustration (`parts`, see [`ASSETS.md`](ASSETS.md)), carries sourced Albanian figures and links to its shop categories with the live product count and lowest price. Cement and masonry are in the shop, not in the story.
- **Shop:** 14 categories, renewable energy first (the order is the array order in `scripts/catalog/categories.mjs`), with filters generated from each category's specification template, product pages with technical drawings at real dimensions, an offers table comparing every seller (price incl. VAT, price per Wp / kWh / m², volume prices, stock, delivery to your city, total delivered), 90-day price history, price alerts, side-by-side product comparison and search.
- **Basket and checkout:** one parcel per seller, Albanian phone and NIPT validation, cash on delivery, bank transfer, card through POK (a labelled local test gateway when no keys are set).
- **Solar calculator:** PVGIS yields for 14 Albanian cities, the ERE 2026 household tariff (including its 700 kWh cliff), a kit priced from live offers, payback.
- **Request a quote:** private buyer–seller threads.
- **Product photos:** uploaded in the admin product editor (resized in the browser to ≤1600 px WebP), stored as files in the data folder (`media/`, see below) and served from `/media/…` with year-long caching. Products without a photo show their brand and model as type; `src/lib/media.ts` is the one file that knows where they live.
- **Admin panel** (`/admin`): every page opens with a plain-language guide (what it is for, the steps, what each option means; `src/i18n/admin-help.ts`), a dashboard with sales, status, category and best-seller charts, and a layout that works on phones. Orders, products with spec forms generated from the category template, a spec-template editor, sellers, offers with quick edit and volume tiers, a price-comparison monitor, quote threads, seller applications, settings. Seller accounts see only their own data.

## Stack
Astro 7 (server rendering on Node through `@astrojs/node`, standalone), SQLite through Node's own `node:sqlite` (Node ≥ 22.13), GSAP + ScrollTrigger + Lenis on one ticker, vanilla TypeScript. Fonts: Archivo and Geist Mono, both SIL Open Font License (`public/fonts/*-OFL.txt`).

## Run it locally
```bash
npm install
cp .env.example .env              # DEV_LOGIN=1 and the other local-only settings
npm run seed -- --demo            # builds data/beed.db: categories, real products, sample sellers and offers
npm run dev                       # http://127.0.0.1:3810 on data/beed.db (migrations apply on first use)
```
`npm run build && npm start` runs the production server (`dist/server/entry.mjs`; `PORT`, `HOST`).

Admin: with `DEV_LOGIN=1` in `.env`, `/admin-main` (the sign-in; signed-out `/admin` pages answer 404) shows a developer sign-in button (dev server and 127.0.0.1 only; production builds never have it). To set a real password: `npm run admin:password -- you@example.com "Your Name"` (writes `data/beed.db`, or the file `BEED_DB` names).

Useful flags: `npm run seed -- --force` overwrites settings, categories and products from the catalogue files (otherwise a reseed keeps admin edits).

## Hosting: Hostinger (since 2026-11-28)
The site is a Hostinger Web App deployed from this repository's `main`: every push builds and goes live. Settings in hPanel: application type Astro, Node.js 24, build script `build`, output directory `dist`, entry file `server/entry.mjs`. Environment variables there: `PUBLIC_ORIGIN=https://beedenergy.com` (canonical tags, sitemap, payment return URLs) and `TRUST_PROXY=1` (Hostinger's HTTPS proxy speaks for the visitor's address).

Hostinger replaces the app's folder on every deploy, so the database and the photos live outside it, in the hosting account's home folder: `BEED_DATA_DIR=/home/u203491630/beed-site/beed-energy-data` (`beed.db`, `media/`), set in hPanel › Environment variables, because Hostinger's Node launcher does not run with the account's home as `~`. That folder is the whole shop; see Backups below. The domain is registered at Hostinger and uses Hostinger's nameservers.

### Backups
The site backs itself up once a day: the first request after 24 hours starts it in the background (`src/lib/ops.ts`), and it never holds up a visitor. Each backup is one file, `<data folder>/backups/beed-YYYYMMDD-HHMMSS.tar.gz` (time in UTC), holding a consistent snapshot of `beed.db` (made with `VACUUM INTO`, so orders still in the WAL file are included) and every photo under `media/`. The newest 14 are kept. The folder is outside the app and outside `public/`, and nothing serves it except the overview's **Shkarko kopjen e fundit** button (`/api/admin/backup`, signed-in administrators only). `BEED_AUTO_BACKUP=0` turns the daily backup off; in development it runs only with `BEED_AUTO_BACKUP=1`.

By hand, or as a Hostinger cron job (hPanel › Advanced › Cron Jobs):
```bash
BEED_DATA_DIR=/home/u203491630/beed-site/beed-energy-data node scripts/backup.mjs   # --keep 14
```
Hostinger's own account backups live on the same server, so download the latest backup from the overview at least once a week and keep it somewhere else.

To restore:
1. Stop the app in hPanel (so nothing writes to the database while you swap it).
2. Unpack the backup somewhere new: `mkdir restore && tar -xzf beed-YYYYMMDD-HHMMSS.tar.gz -C restore` (it holds `beed.db` and `media/`).
3. In the data folder, move the current `beed.db`, `beed.db-wal`, `beed.db-shm` and `media/` aside (do not delete them until the restore is checked), then copy `restore/beed.db` and `restore/media/` in their place. Leave out the old `-wal` and `-shm` files: they belong to the database you replaced.
4. Start the app, open `/api/health` (should answer `{"ok":true}`) and check the latest orders and a few product photos in the admin.

Test a restore once on your own computer: unpack into a folder and run `BEED_DATA_DIR=<that folder> npm run dev`.

### Monitoring
`GET /api/health` answers 200 `{"ok":true}` when the database responds and the data folder accepts a write, and 503 otherwise. Point a free uptime monitor (UptimeRobot, Better Stack) at it and at the home page. A failed e-mail, a failed unpaid-orders sweep or a failed daily backup is recorded as an alert and shown at the top of the admin overview until an administrator marks it as read.

Card payments stay off until the POK keys are set as environment variables (`POK_KEY_ID`, `POK_KEY_SECRET`, `POK_MERCHANT_ID`; `POK_ENV=staging` for POK's test API).

### How the database layer works
The code was written for Cloudflare D1 (October–November 2026) and keeps its shape on SQLite: every query is awaited, and multi-statement writes are batches, a fixed list of statements run in one transaction with no reading back in between (`src/lib/db.ts`). Placing an order holds stock through the `CHECK (stock_qty >= 0)` on offers: a line that would oversell aborts the whole batch, and the buyer sees the current quote. Cancelling returns stock only if the order is still in the status that was read, so two cancels cannot return it twice.

## Documents
- [`DESIGN.md`](DESIGN.md): the design contract (world, colour, type, the signature, technique map, motion rules).
- [`PLAN.md`](PLAN.md): build plan and acceptance criteria.
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md): routes, data model, money, basket and checkout, admin, security headers.
- [`research/`](research/): sourced research (energy and construction facts, tariffs, PVGIS yields, product datasheets, Albanian glossary, Awwwards references, marketplace UX). Every figure on the site traces back to a source listed there.
- [`NEEDS_VERIFICATION.md`](NEEDS_VERIFICATION.md): sample data, assumptions and open legal items.

## Not included
No payment keys and no email sending. Hosting is a Hostinger Web App (see above).
