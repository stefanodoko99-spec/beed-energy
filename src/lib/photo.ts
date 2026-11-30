// A product's photo, or, until it has one, its brand and model set as type in the same box. This
// replaced the generated line drawings: every product picture on the shop side goes through here or
// through ProductPhoto.astro, which renders the same markup for templates.

export type PhotoInput = {
  src: string | null | undefined;
  brand: string;
  model: string;
  /** Empty for a decorative picture next to the product's own name (cards, basket lines). */
  alt?: string;
  width?: number | null;
  height?: number | null;
  eager?: boolean;
  /** How wide the picture is drawn, for the srcset (the `sizes` attribute). Default: a card or tile. */
  sizes?: string;
};

const MEDIA = /^\/media\/[pj]\/\d+\/[0-9a-f]{20}\.(?:jpg|png|webp)$/;
/** Default `sizes`: a card in a two-up grid on phones, at most about 320 px wide elsewhere. */
export const CARD_SIZES = '(max-width: 600px) 50vw, 320px';

/** srcset for a stored photo (lib/media.ts keeps 320 and 640 px WebP copies of each); '' for any other path.
 *  The original is listed too when its width is known and larger, for big screens and the product page. */
export function mediaSrcset(src: string | null | undefined, width?: number | null): string {
  if (!src || !MEDIA.test(src)) return '';
  const base = src.replace(/\.(?:jpg|png|webp)$/, '');
  const set = [`${base}.w320.webp 320w`, `${base}.w640.webp 640w`];
  if (width && width > 640) set.push(`${src} ${width}w`);
  return set.join(', ');
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** HTML for places that build markup as a string (basket and order lines). */
export function photoHtml(p: PhotoInput): string {
  const alt = p.alt ?? '';
  if (p.src) {
    const size = p.width && p.height ? ` width="${p.width}" height="${p.height}"` : '';
    // a big picture (the product page's) only gets a srcset when the original's width is known, so it can be chosen
    const set = p.eager && !p.width ? '' : mediaSrcset(p.src, p.width);
    const srcset = set ? ` srcset="${esc(set)}" sizes="${esc(p.sizes ?? CARD_SIZES)}"` : '';
    return `<img class="ph" src="${esc(p.src)}"${srcset} alt="${esc(alt)}"${size} ${p.eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" />`;
  }
  const label = alt ? ` role="img" aria-label="${esc(alt)}"` : ' aria-hidden="true"';
  return `<span class="ph ph--none"${label}><b translate="no">${esc(p.brand)}</b><span translate="no">${esc(p.model)}</span></span>`;
}
