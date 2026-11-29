// The home stage's film (public/scenes/stage-*.webp, ASSETS.md "Stage scenes"): the hero's dusk house with its
// energy equipment as the wide shot, and one close-up per piece of equipment that the camera cuts to. Shared by
// Home.astro (markup) and scripts/home.ts (the camera).
import type { Part } from '../content/story';

export type ShotId = 'pv' | 'inverter' | 'battery' | 'heatpump' | 'ev' | 'meter' | 'envelope';

/** The wide shot is drawn in a 1600 × 900 frame (16:9, the image's own ratio). */
export const FRAME = { w: 1600, h: 900 };
export const HOUSE_WIDTHS = [960, 1440, 2048];
export const SHOT_WIDTHS = [1024, 2048];
/** Upright close-ups (stage-<id>-tall-<w>.webp, 9:16) for screens taller than they are wide: the 16:9 one was blown
 *  up about 2.2 times to cover an upright phone. Also for narrow windows (up to 900 px, so the card sits below) that
 *  are about square: there the 16:9 close-up put its equipment behind the card. The same media query picks them in
 *  Home.astro, home.ts and home.css (written out there). */
export const TALL_SHOTS = '(max-aspect-ratio: 4/5), (max-width: 900px) and (max-aspect-ratio: 1/1)';
export const TALL_WIDTHS = [720, 1152];
/** Upright screens show the upright close-up in the top 62 % of the screen (home.css), its width the screen's, cropped
 *  top and bottom so the equipment's centre sits `tall[1]` of the way down that box: clear of the card below. */
export const TALL_BOX = 0.62;

/** Per close-up, all measured on the pictures (2026-11-29): the equipment's centre on the wide shot (frame units), how
 *  far the camera zooms in on it, and its centre in its own 16:9 close-up and in the upright one (0–1 of the image).
 *  The camera flies the house so the equipment already sits where the close-up will show it, so the cut is a match
 *  cut: the equipment stays put on screen while the picture changes (scripts/home.ts).
 *  Which object on the house is which follows the close-ups' own look and neighbours: the small white box lit from
 *  above and below is the inverter, the grey box with the black cable the meter, the glowing ring by the car's nose
 *  the wallbox (the EV close-up's ring is matched to it). The EV 16:9 close-up is mirrored (ASSETS.md) so its wallbox
 *  sits right of the card; the battery's upright one was re-framed so the cabinet sits above the card. */
export const SHOTS: Record<ShotId, { spot: [number, number]; zoom: number; focus: [number, number]; tall: [number, number] }> = {
  pv: { spot: [803, 290], zoom: 2, focus: [0.61, 0.483], tall: [0.488, 0.539] },
  inverter: { spot: [654, 529], zoom: 3, focus: [0.467, 0.48], tall: [0.497, 0.467] },
  battery: { spot: [811, 599], zoom: 3, focus: [0.723, 0.733], tall: [0.701, 0.5] },
  heatpump: { spot: [1398, 615], zoom: 3, focus: [0.597, 0.533], tall: [0.555, 0.624] },
  ev: { spot: [870, 557], zoom: 2.8, focus: [0.645, 0.492], tall: [0.324, 0.588] },
  meter: { spot: [740, 619], zoom: 3.2, focus: [0.488, 0.622], tall: [0.495, 0.623] },
  // the glass wall is big: matched on the point 82 % down its lower pane, at the zoom where the house's panes are the
  // close-up's size, so the floor beam and the window bar line up as well as the middle (2026-11-29 review)
  envelope: { spot: [488, 496], zoom: 1.33, focus: [0.501, 0.57], tall: [0.506, 0.61] },
};

/** The close-up a chapter cuts to: the one of its first part (the heat chapter's solar water heater has none). */
const OF_PART: Record<Part, ShotId> = { pv: 'pv', inverter: 'inverter', battery: 'battery', heatpump: 'heatpump', swh: 'heatpump', ev: 'ev', meter: 'meter', envelope: 'envelope' };
export const shotOf = (parts: readonly Part[]): ShotId | null => (parts.length ? OF_PART[parts[0]] : null);

/** Pictures that were replaced get a new file name (-v2): the host lets browsers keep a picture for a week, and the
 *  camera is aimed by the new picture's numbers, so a cached old one would put the cut in the wrong place. */
const REVISED: Record<string, number> = { 'stage-ev': 2, 'stage-battery-tall': 2 };
export const sceneFile = (name: string, w: number) => `/scenes/${name}${REVISED[name] ? `-v${REVISED[name]}` : ''}-${w}.webp`;
export const sceneSrcset = (name: string, widths: number[]) => widths.map((w) => `${sceneFile(name, w)} ${w}w`).join(', ');
