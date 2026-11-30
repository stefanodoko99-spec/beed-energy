// The blog (/blog, 2026-11-29: "add blog with details in albanian with correct grammar"): articles in Albanian, one
// JSON file each in src/content/blog/, written from the sourced research in research/ (the same base as the guide),
// fact-checked against it and proofread. The most commercial articles also exist in English (2026-11-30, audit #42):
// one JSON file each in src/content/blog-en/, with "translationOf" naming the Albanian slug and the same sources. Those
// pairs carry hreflang both ways and are served at /en/blog/<english-slug>; the rest stay Albanian only, so on the
// English site they are linked at /blog/<slug> with an SQ pill.
// Inline syntax in any text: [label](/path) for an internal link, [n] for the article's n-th source.

export type Block =
  | { type: 'p'; text: string }
  | { type: 'ul' | 'ol'; items: string[] }
  | { type: 'table'; caption?: string; head: string[]; rows: string[][] }
  | { type: 'note'; kind: 'fact' | 'tip' | 'warning' | 'assumption'; text: string };
export type Section = { id: string; h2: string; blocks: Block[] };
export type Post = {
  slug: string;
  title: string;
  description: string;
  excerpt: string;
  tag: string;
  keywords: string[];
  lede: string;
  sections: Section[];
  faq: { q: string; a: string }[];
  sources: { label: string; url: string }[];
  related: { label: string; href: string }[];
  shopCategories: string[];
  publishedAt: string;
  updatedAt?: string;
  /** English translations only: the slug of the Albanian original. */
  translationOf?: string;
};

import { href, type Lang } from './i18n';

const files = import.meta.glob<Post>('../content/blog/*.json', { eager: true, import: 'default' });

/** Articles published on the same day are listed in this order (the questions asked most first). */
const ORDER = ['sa-kushton-sistemi-diellor-per-shtepi', 'si-te-beheni-vetprodhues-energjie', 'sa-prodhon-paneli-diellor-ne-shqiperi', 'tarifat-e-energjise-elektrike-2026', 'bateria-per-shtepine-kur-ia-vlen', 'pompa-e-nxehtesise-si-funksionon', 'ngrohesi-diellor-i-ujit-udhezues', 'energjia-ne-shqiperi-hidro-dhe-dielli'];
const rank = (slug: string) => (ORDER.includes(slug) ? ORDER.indexOf(slug) : ORDER.length);
/** Every article, newest first, then in ORDER, then by title. */
export const POSTS: Post[] = Object.values(files).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt) || rank(a.slug) - rank(b.slug) || a.title.localeCompare(b.title, 'sq'));
export const postBySlug = (slug: string) => POSTS.find((p) => p.slug === slug);

const enFiles = import.meta.glob<Post>('../content/blog-en/*.json', { eager: true, import: 'default' });
/** The English translations, in the order of their Albanian originals. */
export const POSTS_EN: Post[] = Object.values(enFiles)
  .filter((p) => p.translationOf && postBySlug(p.translationOf))
  .sort((a, b) => POSTS.findIndex((p) => p.slug === a.translationOf) - POSTS.findIndex((p) => p.slug === b.translationOf));
export const enPostBySlug = (slug: string) => POSTS_EN.find((p) => p.slug === slug);
/** The language an article is written in. */
export const postLang = (p: Post): Lang => (p.translationOf ? 'en' : 'sq');
/** The English version of an Albanian article, when there is one. */
export const englishOf = (sqSlug: string) => POSTS_EN.find((p) => p.translationOf === sqSlug);
/** The article as a reader of this language should get it: the English version on the English site when it exists. */
export const localPost = (lang: Lang, p: Post): Post => (lang === 'en' && !p.translationOf ? englishOf(p.slug) ?? p : p);
/** The article's own address (an English article under /en/blog, an Albanian one under /blog). */
export const postHref = (p: Post) => href(postLang(p), 'blogPost', { slug: p.slug });
/** Every article for one site: on the English site the English ones first, then the Albanian-only ones. */
export function postsFor(lang: Lang): Post[] {
  if (lang === 'sq') return POSTS;
  const local = POSTS.map((p) => localPost('en', p));
  return [...local.filter((p) => p.translationOf), ...local.filter((p) => !p.translationOf)];
}

export type Seg = { t: 'text'; v: string } | { t: 'link'; v: string; href: string } | { t: 'cite'; n: number };
/** Splits a text into plain text, internal links and source markers. Only site paths become links; a marker past the
 *  end of the source list stays plain text. */
export function inline(text: string, sourceCount: number): Seg[] {
  const out: Seg[] = [];
  const re = /\[([^\]]+)\]\((\/[^)\s]*)\)|\[(\d{1,2})\]/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    const i = m.index ?? 0;
    if (m[3] && (Number(m[3]) < 1 || Number(m[3]) > sourceCount)) continue;
    if (i > last) out.push({ t: 'text', v: text.slice(last, i) });
    if (m[2]) out.push({ t: 'link', v: m[1], href: m[2] });
    else out.push({ t: 'cite', n: Number(m[3]) });
    last = i + m[0].length;
  }
  if (last < text.length) out.push({ t: 'text', v: text.slice(last) });
  return out;
}
/** The same text without links and markers (meta tags, structured data, llms.txt). */
export const plain = (text: string) => text.replace(/\[([^\]]+)\]\((\/[^)\s]*)\)/g, '$1').replace(/\s?\[\d{1,2}\]/g, '');

/** Minutes to read at 200 words a minute. */
export function minutes(p: Post): number {
  const words = [p.lede, ...p.sections.flatMap((s) => [s.h2, ...s.blocks.flatMap((b) => ('text' in b ? [b.text] : 'items' in b ? b.items : 'rows' in b ? b.rows.flat() : []))]), ...p.faq.flatMap((f) => [f.q, f.a])]
    .join(' ')
    .split(/\s+/).length;
  return Math.max(1, Math.round(words / 200));
}
