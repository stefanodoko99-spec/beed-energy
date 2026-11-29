// The home stage (public/scenes/stage-house-*.webp, ASSETS.md "Stage scenes"): the hero's dusk house with its energy
// equipment, standing still, with a numbered spot on each piece. Shared by Home.astro (markup) and scripts/home.ts.
// 2026-11-29: the scroll film with its close-ups was replaced by this one picture ("I want the exact same image").
import type { Part } from '../content/story';

export type ShotId = 'pv' | 'inverter' | 'battery' | 'heatpump' | 'ev' | 'meter' | 'envelope';

/** The house is drawn in a 1600 × 900 frame (16:9, the image's own ratio). */
export const FRAME = { w: 1600, h: 900 };
export const HOUSE_WIDTHS = [960, 1152, 1440, 2048];

/** Each piece of equipment's centre on the house, in frame units, measured on the picture (2026-11-29). The inverter is
 *  the small white box lit above and below, the meter the grey box with the black cable, the wallbox the glowing ring
 *  by the car's nose. */
export const SPOTS: Record<ShotId, [number, number]> = {
  pv: [803, 290],
  inverter: [654, 529],
  battery: [811, 629], // lower on the cabinet: keeps a 24px gap to ev and meter on a 360px phone (target size)
  heatpump: [1398, 615],
  ev: [870, 557],
  meter: [740, 619],
  envelope: [488, 496],
};

/** The equipment a chapter points at: the one of its first part (the heat chapter's solar water heater has none). */
const OF_PART: Record<Part, ShotId> = { pv: 'pv', inverter: 'inverter', battery: 'battery', heatpump: 'heatpump', swh: 'heatpump', ev: 'ev', meter: 'meter', envelope: 'envelope' };
export const shotOf = (parts: readonly Part[]): ShotId | null => (parts.length ? OF_PART[parts[0]] : null);

export const sceneSrcset = (name: string, widths: number[]) => widths.map((w) => `/scenes/${name}-${w}.webp ${w}w`).join(', ');
