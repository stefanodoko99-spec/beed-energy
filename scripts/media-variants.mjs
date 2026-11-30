// Makes the 320 px and 640 px WebP copies (<hash>.w320.webp, <hash>.w640.webp) of every stored product and project
// photo that does not have them yet, the ones src/lib/media.ts writes for new uploads. Run once on the server after
// the deploy that added them: `node scripts/media-variants.mjs` (BEED_DATA_DIR as for the site; default
// ~/beed-energy-data). Safe to run again: existing copies are left alone. Any copy still missing is made on its first
// request, and without sharp the original is served in its place, so skipping this only costs a slower first view.
import { readdir, readFile, writeFile, access } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

const WIDTHS = [320, 640];
const ORIGINAL = /^[0-9a-f]{20}\.(jpg|png|webp)$/;
const dir = resolve(process.env.BEED_DATA_DIR?.trim() || resolve(homedir(), 'beed-energy-data'), 'media');

let sharp;
try {
  sharp = (await import('sharp')).default;
} catch {
  console.error('sharp is not installed here (it comes with Astro: run npm install). Nothing done.');
  process.exit(1);
}

async function* files(d) {
  let entries;
  try {
    entries = await readdir(d, { withFileTypes: true });
  } catch {
    return;
  }
  for (const e of entries) {
    const p = join(d, e.name);
    if (e.isDirectory()) yield* files(p);
    else if (ORIGINAL.test(e.name)) yield p;
  }
}
const exists = (p) => access(p).then(() => true, () => false);

let made = 0, kept = 0, failed = 0;
for await (const f of files(dir)) {
  const base = f.replace(/\.(jpg|png|webp)$/, '');
  let bytes;
  for (const w of WIDTHS) {
    const out = `${base}.w${w}.webp`;
    if (await exists(out)) { kept++; continue; }
    try {
      bytes ??= await readFile(f);
      await writeFile(out, await sharp(bytes).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: 78, effort: 4 }).toBuffer());
      made++;
    } catch (e) {
      failed++;
      console.error(`${f} (${w} px): ${e.message}`);
    }
  }
}
console.log(`${dir}: ${made} made, ${kept} already there, ${failed} failed.`);
