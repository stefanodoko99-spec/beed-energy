// Product and project photos. The bytes are files in the data folder (lib/data-dir.ts: media/<key>, outside the app
// so a deploy keeps them); product_images keeps the public path, size and alt text. Keys are content hashes, so a
// path never changes meaning and can be cached for a year. Until 2026-11-28 they were in Cloudflare KV; the three
// storage calls below are all that changed.
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { basename, dirname, join, normalize } from 'node:path';
import { dataDir } from './data-dir';

export const MEDIA_PREFIX = '/media/';
/** After the browser has resized it (src/scripts/admin/photos.ts) a photo is ~100–400 KB; this allows an unresized phone photo. */
export const MAX_BYTES = 8 * 1024 * 1024;

const TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' } as const;
const BY_EXT: Record<string, string> = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

/** The file behind a key; null for a key that would leave the media folder. */
function fileOf(key: string): string | null {
  const root = join(dataDir(), 'media');
  const f = normalize(join(root, key));
  return f.startsWith(root + '/') ? f : null;
}
type ImageType = keyof typeof TYPES;

export class MediaError extends Error {
  constructor(public code: 'type' | 'size' | 'empty') {
    super(code);
  }
}

/** The format the bytes actually are, whatever the upload claimed. */
function sniff(b: Uint8Array): ImageType | null {
  if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png';
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.length > 12 && String.fromCharCode(...b.subarray(0, 4)) === 'RIFF' && String.fromCharCode(...b.subarray(8, 12)) === 'WEBP') return 'image/webp';
  return null;
}

/** Pixel size from the file header; null when the header is not one this reads. */
export function imageSize(b: Uint8Array, type: ImageType): { width: number; height: number } | null {
  const be16 = (i: number) => (b[i] << 8) | b[i + 1];
  const le16 = (i: number) => b[i] | (b[i + 1] << 8);
  const le24 = (i: number) => b[i] | (b[i + 1] << 8) | (b[i + 2] << 16);
  if (type === 'image/png') {
    const w = ((b[16] << 24) | (b[17] << 16) | (b[18] << 8) | b[19]) >>> 0;
    const h = ((b[20] << 24) | (b[21] << 16) | (b[22] << 8) | b[23]) >>> 0;
    return w && h ? { width: w, height: h } : null;
  }
  if (type === 'image/jpeg') {
    // Walk the segments to the first start-of-frame marker (C0–CF, except DHT C4, JPG C8 and DAC CC).
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) return null;
      const m = b[i + 1];
      if (m === 0xff) { i++; continue; }
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { height: be16(i + 5), width: be16(i + 7) };
      i += 2 + be16(i + 2);
    }
    return null;
  }
  const chunk = String.fromCharCode(...b.subarray(12, 16));
  if (chunk === 'VP8 ') return { width: le16(26) & 0x3fff, height: le16(28) & 0x3fff };
  if (chunk === 'VP8L') {
    const [b0, b1, b2, b3] = [b[21], b[22], b[23], b[24]];
    return { width: 1 + (((b1 & 0x3f) << 8) | b0), height: 1 + (((b3 & 0x0f) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6)) };
  }
  if (chunk === 'VP8X') return { width: 1 + le24(24), height: 1 + le24(27) };
  return null;
}

// ---------- responsive variants (2026-11-30) ----------
// Next to every photo the shop keeps 320 px and 640 px wide WebP copies, <hash>.w320.webp and <hash>.w640.webp, so a
// 160 px shelf tile or a card does not download a 1600 px original (lib/photo.ts writes the srcset). They are made
// with sharp (installed with Astro) when a photo is stored, by scripts/media-variants.mjs for older photos, and
// otherwise on the first request for one (pages/media). Without sharp the original is served in their place.
export const VARIANT_WIDTHS = [320, 640] as const;
export type VariantWidth = (typeof VARIANT_WIDTHS)[number];
const VARIANT = /^(.+\/[0-9a-f]{20})\.w(320|640)\.webp$/;

type Sharp = (input: Uint8Array | Buffer) => {
  rotate(): ReturnType<Sharp>;
  resize(o: { width: number; withoutEnlargement: boolean }): ReturnType<Sharp>;
  webp(o: { quality: number; effort: number }): ReturnType<Sharp>;
  toBuffer(): Promise<Buffer>;
};
let sharpLoad: Promise<Sharp | null> | null = null;
/** sharp, or null where it is not installed (it is an optional dependency of Astro). */
function loadSharp(): Promise<Sharp | null> {
  const name = 'sharp';
  sharpLoad ??= import(/* @vite-ignore */ name).then((m) => (m.default ?? m) as Sharp).catch(() => null);
  return sharpLoad;
}

/** A WebP copy of the image `width` px wide (never wider than the original); null without sharp or on a bad file. */
async function makeVariant(bytes: Uint8Array, width: number): Promise<Buffer | null> {
  const sharp = await loadSharp();
  if (!sharp) return null;
  try {
    return await sharp(bytes).rotate().resize({ width, withoutEnlargement: true }).webp({ quality: 78, effort: 4 }).toBuffer();
  } catch {
    return null;
  }
}

/** Writes the missing variants of a stored photo; best effort, a failure leaves the original to be served. */
async function writeVariants(key: string, bytes: Uint8Array): Promise<void> {
  const base = key.replace(/\.(jpg|png|webp)$/, '');
  for (const w of VARIANT_WIDTHS) {
    const f = fileOf(`${base}.w${w}.webp`);
    const out = f ? await makeVariant(bytes, w) : null;
    if (f && out) await writeFile(f, out).catch(() => {});
  }
}

/** The original behind a variant key (any of the three formats), or null for a key that is not a variant. */
async function originalOf(key: string): Promise<{ key: string; bytes: Uint8Array } | null> {
  const m = VARIANT.exec(key);
  if (!m) return null;
  for (const ext of ['webp', 'jpg', 'png']) {
    const f = fileOf(`${m[1]}.${ext}`);
    if (!f) return null;
    try {
      return { key: `${m[1]}.${ext}`, bytes: new Uint8Array(await readFile(f)) };
    } catch {
      /* next format */
    }
  }
  return null;
}

async function sha256Hex(data: ArrayBuffer): Promise<string> {
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
  return [...d].map((x) => x.toString(16).padStart(2, '0')).join('');
}

/** Stores one product photo and returns what product_images needs. Throws MediaError on a bad file. */
export async function putProductImage(productId: number, file: File): Promise<{ path: string; width: number | null; height: number | null }> {
  return putImage(`p/${productId}`, file);
}

/** A project photo for the installation gallery (admin/projects): j/<project id>/<hash>. */
export async function putProjectImage(projectId: number, file: File): Promise<{ path: string; width: number | null; height: number | null }> {
  return putImage(`j/${projectId}`, file);
}

async function putImage(folder: string, file: File): Promise<{ path: string; width: number | null; height: number | null }> {
  if (!file.size) throw new MediaError('empty');
  if (file.size > MAX_BYTES) throw new MediaError('size');
  const data = await file.arrayBuffer();
  const bytes = new Uint8Array(data);
  const type = sniff(bytes);
  if (!type) throw new MediaError('type');
  const key = `${folder}/${(await sha256Hex(data)).slice(0, 20)}.${TYPES[type]}`;
  const f = fileOf(key)!;
  await mkdir(dirname(f), { recursive: true });
  await writeFile(f, bytes);
  await writeVariants(key, bytes);
  const size = imageSize(bytes, type);
  return { path: MEDIA_PREFIX + key, width: size?.width ?? null, height: size?.height ?? null };
}

const asBody = (b: Uint8Array) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
const typeOf = (key: string) => BY_EXT[key.split('.').pop() ?? ''] ?? 'application/octet-stream';

/** `standIn`: the original served for a variant that could not be made, so it must not be cached for long. */
export async function getMedia(key: string): Promise<{ body: ArrayBuffer; type: string; standIn?: boolean } | null> {
  const f = fileOf(key);
  if (!f) return null;
  try {
    return { body: asBody(await readFile(f)), type: typeOf(key) };
  } catch {
    // A variant not made yet: make it now and keep it; without sharp, the original stands in for it.
    const orig = await originalOf(key);
    if (!orig) return null;
    const w = Number(VARIANT.exec(key)?.[2]);
    const out = await makeVariant(orig.bytes, w);
    if (!out) return { body: asBody(orig.bytes), type: typeOf(orig.key), standIn: true };
    await writeFile(f, out).catch(() => {});
    return { body: asBody(out), type: 'image/webp' };
  }
}

/** Removes the stored file behind a product_images path. Paths from elsewhere are left alone. */
export async function deleteMedia(path: string): Promise<void> {
  if (!path.startsWith(MEDIA_PREFIX)) return;
  const key = path.slice(MEDIA_PREFIX.length);
  const f = fileOf(key);
  if (!f) return;
  await unlink(f).catch(() => {});
  const base = basename(key).replace(/\.(jpg|png|webp)$/, '');
  for (const w of VARIANT_WIDTHS) await unlink(join(dirname(f), `${base}.w${w}.webp`)).catch(() => {});
}
