// Brand slugs, shared by the brand pages (/markat/:slug), the product page's brand link, the footer and the sitemaps.
// "Philips (Signify)" → "philips", "Antea Cement (TITAN Group)" → "antea-cement", "Top Cable" → "top-cable".
export function brandSlug(brand: string): string {
  return brand
    .replace(/\(.*?\)/g, '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
