// The scene photographs (src/assets/scenes/, ASSETS.md) go through Vite, so each is served from /_astro/ under a
// content-hashed name with a one-year immutable cache (the Node adapter's rule for that folder). Files in public/ only
// ever got a short cache, and a changed picture now gets a new address by itself.
const FILES = import.meta.glob<string>('../assets/scenes/*.webp', { eager: true, query: '?url', import: 'default' });

/** The served address of one scene file, e.g. sceneUrl('dusk-house-1440.webp'). A missing file fails the build. */
export function sceneUrl(file: string): string {
  const u = FILES[`../assets/scenes/${file}`];
  if (!u) throw new Error(`scene not found: ${file}`);
  return u;
}

/** A srcset of one scene at several widths: name-960.webp 960w, … */
export const sceneSet = (name: string, widths: number[]) => widths.map((w) => `${sceneUrl(`${name}-${w}.webp`)} ${w}w`).join(', ');
