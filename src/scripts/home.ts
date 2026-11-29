// Home choreography. The stage is a film (public/scenes/stage-*, lib/stage-scenes.ts): the hero's dusk house with
// its equipment, pinned full screen, with the chapter cards pinned inside it. Scroll is the camera, and one timeline
// drives everything, so the picture, the card, the tag and the keys can never disagree: each chapter is one fixed
// step of scroll in which the camera flies in (scale and pan) to that chapter's equipment in one eased move while
// its card and product tag rise, cuts to the close-up, which pushes in and orbits a few degrees in 3D while the card
// is read; behind the close-up the camera eases back to the next equipment, so when card, tag and close-up leave
// together the house underneath is still. The finale switches the house on. Transform and opacity only, all through
// motion.ts (one GSAP ticker); scrubbed without lag, so it plays backwards too.
// 2026-11-29 ("on the home page with the scroll and on the product heros they jump"): measured 10 px steps showed the
// fly-in, the stop at the cut and the pull-back each changing the zoom by up to 0.29 per 10 px, and phones snapping a
// whole chapter after every swipe. The schedule below keeps every visible camera move under 0.08 per 10 px.
import { gsap, ScrollTrigger, motionOn, onMotionChange, onBeforeMotionChange, getLenis } from './motion';
import { TALL_BOX, TALL_SHOTS } from '../lib/stage-scenes';

const stage = document.querySelector<HTMLElement>('[data-stage]');
const cine = document.querySelector<HTMLElement>('[data-cine]');
const view = cine?.querySelector<HTMLElement>('[data-view]') ?? null;
const cam = cine?.querySelector<HTMLElement>('[data-cam]') ?? null;
const frame = cine?.querySelector<HTMLElement>('[data-frame]') ?? null;
const glow = cine?.querySelector<HTMLElement>('[data-glow]') ?? null;
const mist = cine?.querySelector<HTMLElement>('[data-mist]') ?? null;
const dust = cine?.querySelector<HTMLElement>('[data-dust]') ?? null;
const spots = [...(frame?.querySelectorAll<HTMLElement>('.cine__spot') ?? [])]; // the chapters carry data-spot too
const shots = new Map([...(cine?.querySelectorAll<HTMLElement>('[data-shot]') ?? [])].map((el) => [Number(el.dataset.shot), el]));
const tags = new Map([...(cine?.querySelectorAll<HTMLElement>('[data-tag]') ?? [])].map((el) => [Number(el.dataset.tag), el]));
const chapters = [...document.querySelectorAll<HTMLElement>('[data-chapter]')];
const keys = [...document.querySelectorAll<HTMLAnchorElement>('[data-key-link]')];
const caption = document.querySelector<HTMLElement>('[data-caption-layer]');
const FINALE = Number(cine?.dataset.finale ?? chapters.length);
const FRAME_W = 1600;
const FRAME_H = 900;

let current = -1;
let triggers: ScrollTrigger[] = [];
let film: gsap.core.Timeline | null = null;
/** Where each chapter's step begins and where its card is fully read, in px of scroll from the moment the film
 *  pins (set by buildFilm, used by the keys, keyboard focus and #shtresa-N links). */
let steps = new Map<number, { from: number; read: number; to: number }>();
let unit = 1;
let stepLen = 1;
let introLen = 0;
let filmST: ScrollTrigger | null = null;

// ---------- keeping the reader's place when the film is rebuilt (resize, rotation, the energy-saving switch) ----------
// A place is a part of a chapter and how far into it, so it survives the film changing length.
type Place = { n: number; part: 'in' | 'hold' | 'out'; k: number };
type Snap = { where: 'above' | 'in' | 'below'; place: Place | null; anchor: { el: Element; top: number } | null };
let place: Place | null = null;
/** Where the energy-saving switch last put the reader in the static list (restore). */
let parked: { n: number; y: number } | null = null;
let lastP = 0;
let rebuildTimer = 0;
let refreshing = false;
let resizedAt = 0;
ScrollTrigger.addEventListener('refreshInit', () => (refreshing = true));
ScrollTrigger.addEventListener('refresh', () => (refreshing = false));
addEventListener('resize', () => (resizedAt = performance.now()), { passive: true });
/** Not in the middle of a refresh or a resize, so the scroll position is the reader's own. */
const quiet = () => !refreshing && !rebuildTimer && performance.now() - resizedAt > 400;

// ---------- the camera ----------
type Pose = { x: number; y: number; scale: number };
type Geo = { vw: number; vh: number; fw: number; fh: number; side: boolean };
const clamp = (v: number, a: number) => Math.max(-a, Math.min(a, v));

function geo(): Geo | null {
  if (!view || !frame) return null;
  // the cards cover the left of the shot on wide screens, the lower part on phones: what the camera looks at goes
  // right of them, or above them
  return { vw: view.clientWidth, vh: view.clientHeight, fw: frame.offsetWidth, fh: frame.offsetHeight, side: matchMedia('(min-width: 900.02px)').matches };
}

/** The whole house, a touch closer than the frame. */
const wide = (s = 1.06): Pose => ({ x: 0, y: 0, scale: s });

/** The camera on a spot of the wide shot (frame units): that spot moved to `aim` (fractions of the view) at `s`
 *  times, the frame always covering the view. 2D only: a 3D turn on a layer zoomed three times over is more than a
 *  compositor will draw (the page went blank in Chromium), so the 3D lives on the screen-sized close-ups. */
function pose(g: Geo, [sx, sy]: number[], s: number, aim: number[] = g.side ? [0.66, 0.46] : [0.5, 0.3]): Pose {
  const px = (sx / FRAME_W - 0.5) * g.fw;
  const py = (sy / FRAME_H - 0.5) * g.fh;
  const tx = (aim[0] - 0.5) * g.vw;
  const ty = (aim[1] - 0.5) * g.vh;
  return {
    x: clamp(tx - px * s, Math.max(0, (g.fw * s - g.vw) / 2)),
    y: clamp(ty - py * s, Math.max(0, (g.fh * s - g.vh) / 2)),
    scale: s,
  };
}

const easeInOut = (t: number) => 0.5 - Math.cos(Math.PI * Math.min(1, Math.max(0, t))) / 2; // GSAP's sine.inOut

// A flight draws the camera from its own progress through this one-line plugin: { beedFlight: { draw(t) } }. Not an
// onUpdate callback: ScrollTrigger re-renders the film with callbacks switched off (a refresh, the energy-saving
// switch), which left the camera on a flight's first frame; GSAP always draws plugins.
type FlightData = { draw: (t: number) => void };
gsap.registerPlugin({
  name: 'beedFlight',
  rawVars: 1, // hand over { draw } as it is: GSAP would otherwise call draw once as a function-based value
  init(this: FlightData, _target: unknown, value: FlightData) {
    this.draw = value.draw;
  },
  render(ratio: number, data: FlightData) {
    data.draw(ratio);
  },
});

/** A flight's length in screen heights of scroll; the close-up cuts in 0.4 in, and the spot settles on its match point
 *  a third of the way into the cross-fade (sooner made the far heat pump's slide too quick). */
const FLIGHT = 0.62;
const ARRIVE = 0.44 / FLIGHT;
/** The camera's speed limit: at most 0.08 of zoom per 10 px of scroll, so the most one flight's sine ease may add. */
const zoomBudget = (vh: number) => (0.08 * (FLIGHT * vh)) / 10 / (Math.PI / 2);

/** A flight between two poses as a function of its progress t (0–1), before the frame's limits: the scale eases over
 *  the whole flight; the spot's place on screen eases separately and arrives at ARRIVE, after which the camera only
 *  pushes in about it. */
function path(g: Geo, [sx, sy]: number[], a: Pose, b: Pose) {
  const px = (sx / FRAME_W - 0.5) * g.fw;
  const py = (sy / FRAME_H - 0.5) * g.fh;
  // where each pose puts the spot, in px from the view's centre
  const ax = a.x + px * a.scale, ay = a.y + py * a.scale;
  const bx = b.x + px * b.scale, by = b.y + py * b.scale;
  return (t: number): Pose => {
    const s = a.scale + (b.scale - a.scale) * easeInOut(t);
    const e = easeInOut(t / ARRIVE);
    return { x: ax + (bx - ax) * e - px * s, y: ay + (by - ay) * e - py * s, scale: s };
  };
}
const room = (g: Geo, s: number) => [Math.max(0, (g.fw * s - g.vw) / 2), Math.max(0, (g.fh * s - g.vh) / 2)];

/** The flight as drawn: its path, clamped like pose() so the frame always covers the view. */
function fly(g: Geo, spot: number[], a: Pose, b: Pose) {
  const p = path(g, spot, a, b);
  return (t: number): Pose => {
    const q = p(t);
    const [rx, ry] = room(g, q.scale);
    return { x: clamp(q.x, rx), y: clamp(q.y, ry), scale: q.scale };
  };
}

/** Whether a flight from `a` ending at zoom `s` lands the spot on its aim and never needs the clamp on the way: where
 *  the frame's edge held the camera back and then let go, the house's slide slowed by 40 % in one frame. */
function smooth(g: Geo, spot: number[], aim: number[], a: Pose, s: number) {
  if (s < reach(g, spot, aim) - 1e-6) return false;
  const p = path(g, spot, a, pose(g, spot, s, aim));
  for (let k = 1; k <= 48; k++) {
    const q = p(k / 48);
    const [rx, ry] = room(g, q.scale);
    if (Math.abs(q.x) > rx + 0.5 || Math.abs(q.y) > ry + 0.5) return false;
  }
  return true;
}

/** The least zoom from `lo` up to `hi` (the speed limit) that gives a smooth flight from `a`; `hi` when none does, and
 *  the frame then keeps the spot as near its aim as it can. More zoom only widens the frame's room, so a halving
 *  search finds it. */
function flightZoom(g: Geo, spot: number[], aim: number[], a: Pose, lo: number, hi: number) {
  if (lo >= hi || smooth(g, spot, aim, a, lo)) return lo;
  if (!smooth(g, spot, aim, a, hi)) return hi;
  let l = lo;
  let h = hi;
  for (let k = 0; k < 20; k++) {
    const m = (l + h) / 2;
    if (smooth(g, spot, aim, a, m)) h = m;
    else l = m;
  }
  return h;
}

/** The camera's rest before a chapter: its spot as near its match point as the frame allows at `base` zoom, or closer
 *  in when the next flight could not otherwise end smooth within the speed limit (the far heat pump, short screens).
 *  The camera gets there while the previous close-up hides the house. */
function restFor(g: Geo, spot: number[], aim: number[], base: number, budget: number, lo: number) {
  const ok = (r: number) => smooth(g, spot, aim, pose(g, spot, r, aim), Math.max(lo, r + budget));
  if (ok(base)) return pose(g, spot, base, aim);
  let l = base;
  let h = Math.max(base, reach(g, spot, aim));
  if (!ok(h)) return pose(g, spot, h, aim);
  for (let k = 0; k < 20; k++) {
    const m = (l + h) / 2;
    if (ok(m)) h = m;
    else l = m;
  }
  return pose(g, spot, h, aim);
}

/** The least zoom at which the frame, still covering the view, lets a spot sit at `aim`: |t − p·s| ≤ (f·s − v)/2 on
 *  both axes, solved for s. */
function reach(g: Geo, [sx, sy]: number[], aim: number[]) {
  // a spot is always inside the frame (|p| < f/2); the cap only guards against bad data
  const axis = (p: number, t: number, f: number, v: number) => Math.max((t + v / 2) / Math.max(1, f / 2 + p), (v / 2 - t) / Math.max(1, f / 2 - p));
  return Math.min(9, Math.max(
    axis((sx / FRAME_W - 0.5) * g.fw, (aim[0] - 0.5) * g.vw, g.fw, g.vw),
    axis((sy / FRAME_H - 0.5) * g.fh, (aim[1] - 0.5) * g.vh, g.fh, g.vh),
  ));
}

/** How big a close-up starts when it cuts in: the 16:9 one (push) and the upright one. */
const PUSH_IN = 1.12;
const TALL_IN = 1.02;

type Move = { scale: number; x?: number; y?: number; rotationY?: number; rotationX?: number; transformPerspective: number };
/** Where a point of a close-up (fractions of the view, before it moves) shows on screen once the close-up is moved
 *  by `m`, as GSAP draws it about the centre: perspective · translate · rotateY · rotateX · scale. The 3D turn moves
 *  a point off the middle by up to ~30 px on a wide screen, so the camera aims at this, not at the flat position. */
function seen(g: Geo, [px, py]: number[], m: Move) {
  const X = (px - 0.5) * g.vw * m.scale;
  const Y = (py - 0.5) * g.vh * m.scale;
  const ax = ((m.rotationX ?? 0) * Math.PI) / 180;
  const ay = ((m.rotationY ?? 0) * Math.PI) / 180;
  const y1 = Y * Math.cos(ax);
  const z1 = Y * Math.sin(ax);
  const x2 = X * Math.cos(ay) + z1 * Math.sin(ay);
  const z2 = -X * Math.sin(ay) + z1 * Math.cos(ay);
  const w = 1 - z2 / m.transformPerspective;
  return [0.5 + (x2 + (m.x ?? 0)) / w / g.vw, 0.5 + (y1 + (m.y ?? 0)) / w / g.vh];
}
/** The upright close-up's first frame (buildFilm pushes it on from here). */
const tallIn = (turn: number): Move => ({ scale: TALL_IN, rotationY: turn / 2, transformPerspective: 1400 });

/** A close-up's push: scaled about its centre, slid so the equipment sits right of the cards (above them on
 *  phones) where it can, and turned `turn` degrees in perspective (the orbit). The slide keeps 8 % back, so the
 *  turned far edge never shows. */
function push(g: Geo, [fx, fy]: number[], s: number, turn: number) {
  const room = Math.max(0, (s - 1.08) / 2);
  const x = g.side ? (0.62 - fx * s - 0.5 * (1 - s)) * g.vw : 0;
  const y = g.side ? 0 : (0.3 - fy * s - 0.5 * (1 - s)) * g.vh;
  // the perspective grows with very wide windows, so the turned far edge never pulls inside the screen
  return { scale: s, x: clamp(x, room * g.vw), y: clamp(y, room * g.vh), rotationY: turn, rotationX: turn / -4, transformPerspective: Math.max(1400, 0.6 * g.vw) };
}

// ---------- the live chapter: its key, its tag and the caption ----------
function setLayer(n: number) {
  if (n === current) return;
  current = n;
  stage?.setAttribute('data-active', String(n));
  if (n <= 0) stage?.removeAttribute('data-active');
  // only the live card takes clicks: the others are see-through and stacked in the same place
  chapters.forEach((c) => c.classList.toggle('is-active', Number(c.dataset.chapter) === n));
  keys.forEach((k) => (Number(k.dataset.keyLink) === n ? k.setAttribute('aria-current', 'step') : k.removeAttribute('aria-current')));
  // On narrow phones the key row scrolls sideways: bring the live key into view (scrollLeft only, no page scroll).
  const liveKey = keys.find((k) => Number(k.dataset.keyLink) === n);
  const row = liveKey?.parentElement;
  if (liveKey && row && row.scrollWidth > row.clientWidth) row.scrollLeft = liveKey.offsetLeft - (row.clientWidth - liveKey.offsetWidth) / 2;
  if (caption) {
    const ch = chapters.find((c) => Number(c.dataset.chapter) === n);
    const title = ch?.querySelector('h2')?.textContent ?? '';
    // chapters carry their key; the finale (the whole house switched on) is the title alone
    caption.textContent = !ch ? '' : n >= FINALE ? title : `${String(n).padStart(2, '0')} · ${title}`;
  }
  // the product tags are on the film's timeline (buildFilm), so they follow the scroll like the close-ups
}

function buildFilm() {
  const g = geo();
  if (!g || !cine || !cam) return;
  // the pinned view is 100svh: a phone's toolbar coming and going does not change it, so the film keeps its length
  const vh = g.vh;
  unit = vh;
  // the film's length: a short establishing shot, one step per chapter, a longer step for the finale. Each step holds
  // its close-up and card for most of its length (2026-11-01, "it changes the product very fast"): 1.6 screens of
  // scroll on wide screens, 2.2 on phones, where one flick of the thumb travels several screens.
  const intro = 0.45 * vh;
  const step = (g.side ? 1.6 : 2.2) * vh;
  stepLen = step;
  introLen = intro;
  const ordered = chapters.map((c) => Number(c.dataset.chapter)).sort((a, b) => a - b);
  const total = intro + step * ordered.length + 0.3 * vh;
  cine.style.height = `${Math.round(total + vh)}px`;
  // every later tween starts from where the one before left it: none may render ahead of its turn
  const tl = gsap.timeline({ defaults: { ease: 'none', immediateRender: false } });
  const tall = matchMedia(TALL_SHOTS).matches; // the upright close-ups are showing (Home.astro <picture>)
  steps = new Map();
  // between chapters the camera rests on the next equipment, a little closer than the whole house, so the next
  // fly-in is mostly a push in rather than a whip-pan across the frame
  const restZoom = g.side ? 1.15 : 1.2;
  // the flights set the camera from their own progress (fly); every other camera move is a plain tween
  const qx = gsap.quickSetter(cam, 'x', 'px');
  const qy = gsap.quickSetter(cam, 'y', 'px');
  const qsx = gsap.quickSetter(cam, 'scaleX'); // a quick setter takes no shorthand: 'scale' set nothing
  const qsy = gsap.quickSetter(cam, 'scaleY');
  const setCam = (p: Pose) => (qx(p.x), qy(p.y), qsx(p.scale), qsy(p.scale));
  const nums = (v: string | undefined, d: string) => (v ?? d).split(' ').map(Number);
  // the orbit turns the other way on every other chapter
  const turnOf = (n: number) => (ordered.indexOf(n) % 2 ? -4 : 4);
  /** A chapter's equipment: its spot on the house, and the point of the view (fractions) where its close-up shows it
   *  as it cuts in. The camera aims the spot at that point, so the cut is a match cut (lib/stage-scenes.ts). */
  const targetOf = (n?: number) => {
    if (n === undefined || n >= FINALE) return null;
    const c = chapters.find((x) => Number(x.dataset.chapter) === n);
    if (!c?.dataset.spot || !shots.has(n)) return null;
    let aim: number[];
    if (tall) {
      // the upright picture is as wide as the view and placed so the equipment's centre is tall[1] down the box
      const [x, y] = nums(c.dataset.tall, '0.5 0.5');
      aim = seen(g, [x, TALL_BOX * y], tallIn(turnOf(n)));
    } else {
      // the 16:9 picture covers the view with the equipment at focus (object-position), then the push moves it
      const f = nums(c.dataset.focus, '0.5 0.5');
      aim = seen(g, f, push(g, f, PUSH_IN, turnOf(n)));
    }
    return { spot: c.dataset.spot.split(' ').map(Number), aim };
  };
  // the zoom a chapter's flight is designed to end at. Phones: the house already fills an upright screen at about
  // twice its pixels, so the flight stops short of the wide-screen zoom and lets the sharp close-up do the rest
  const zoomOf = (n: number) => 1.22 * Math.min(Number(chapters.find((x) => Number(x.dataset.chapter) === n)?.dataset.zoom || 2.6), g.side ? 9 : 1.8);
  const budget = zoomBudget(vh);

  // the establishing shot: a slow dolly in on the whole house, every spot lit, no card yet
  tl.fromTo(cam, { ...wide(1.16), x: -0.03 * g.vw }, { ...wide(), duration: intro, ease: 'power1.out', immediateRender: true }, 0);
  const cards = new Map(chapters.map((c) => [Number(c.dataset.chapter), c.querySelector<HTMLElement>('.chapter__card')]));
  gsap.set([...cards.values()].filter(Boolean), { autoAlpha: 0, y: 48 });
  gsap.set([...tags.values()], { autoAlpha: 0, y: 18, scale: 0.94 });
  if (glow) tl.set(glow, { opacity: 0 }, 0);
  // mist and dust drift against the camera at their own depths
  if (mist) tl.fromTo(mist, { xPercent: 6 }, { xPercent: -6, duration: total }, 0);
  if (dust) tl.fromTo(dust, { yPercent: 0 }, { yPercent: -18, duration: total }, 0);

  let from: Pose = wide();
  ordered.forEach((n, i) => {
    const a = intro + i * step;
    const ch = chapters.find((x) => Number(x.dataset.chapter) === n)!;
    const card = cards.get(n);
    const shot = shots.get(n);
    const tag = tags.get(n);
    const last = i === ordered.length - 1;
    const end = last ? total : a + step;
    const finale = n >= FINALE || !ch.dataset.spot || !shot;
    const cut = a + 0.4 * vh;
    const out = end - 0.3 * vh;
    // the finale is read once its spots have popped (a + 0.25vh + 6 × 0.04vh + 0.2vh)
    steps.set(n, { from: a, read: a + (finale ? 0.7 : 0.55) * vh, to: end });
    // the card rises in as the camera arrives and leaves with the close-up (the finale's stays)
    if (card) {
      tl.fromTo(card, { autoAlpha: 0, y: 48 }, { autoAlpha: 1, y: 0, duration: 0.28 * vh, ease: 'power2.out' }, a + 0.12 * vh);
      if (!last) tl.fromTo(card, { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -40, duration: 0.22 * vh, ease: 'power1.in' }, out);
    }
    // the product tag arrives with its close-up and leaves with it, on the same clock (no timer, no stacking)
    if (tag) {
      tl.fromTo(tag, { autoAlpha: 0, y: 18, scale: 0.94 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.12 * vh, ease: 'power2.out' }, shot ? cut : a + 0.12 * vh);
      if (!last) tl.fromTo(tag, { autoAlpha: 1, y: 0, scale: 1 }, { autoAlpha: 0, y: -10, duration: 0.22 * vh, ease: 'power1.in' }, out);
    }
    if (finale) {
      // the finale: back to the whole house, which switches on, every spot popping in from dark
      tl.fromTo(cam, from, { ...wide(1.02), duration: 0.6 * vh, ease: 'sine.inOut' }, a);
      if (glow) tl.fromTo(glow, { opacity: 0 }, { opacity: 1, duration: 0.45 * vh, ease: 'power1.inOut' }, a + 0.1 * vh);
      tl.fromTo(spots, { autoAlpha: 0, scale: 0.4 }, { autoAlpha: 1, scale: 1, duration: 0.2 * vh, stagger: 0.04 * vh, ease: 'back.out(2)' }, a + 0.25 * vh);
      from = wide(1.02);
      return;
    }
    const { spot, aim } = targetOf(n)!;
    const focus = nums(ch.dataset.focus, '0.5 0.5');
    // one eased flight onto the equipment: the zoom eases over the whole flight, still pushing in gently as the
    // close-up cuts in over it, but the equipment settles on the point where the close-up shows it a third of the way
    // into the dissolve, so the dissolve shows one object, not two copies sliding apart (2026-11-29). It goes in at
    // least as far as the frame needs for that path to stay clear of its edges, within the speed limit. The spots fade
    // as the camera leaves the whole house.
    const past = pose(g, spot, flightZoom(g, spot, aim, from, zoomOf(n), from.scale + budget), aim);
    const flight = fly(g, spot, from, past);
    tl.to(cam, { beedFlight: { draw: (t: number) => setCam(flight(t)) }, duration: FLIGHT * vh, lazy: false }, a);
    tl.to(spots, { autoAlpha: 0, duration: 0.12 * vh }, a + 0.12 * vh);
    tl.fromTo(shot, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.12 * vh }, cut);
    const turn = turnOf(n);
    // upright screens: the close-up is already framed on its equipment (home.css), so it only pushes in, gently
    if (tall) tl.fromTo(shot, tallIn(turn), { scale: 1.1, rotationY: turn * -0.3, transformPerspective: 1400, duration: out + 0.22 * vh - cut }, cut);
    else tl.fromTo(shot, push(g, focus, PUSH_IN, turn), { ...push(g, focus, 1.24, turn * -0.6), duration: out + 0.22 * vh - cut }, cut);
    // behind the opaque close-up the camera eases back to the next equipment and comes to rest exactly as the
    // close-up starts to dissolve, so the house it reveals is still; the spots come on for the next chapter. It
    // rests with that equipment as near its own match point as the frame allows, so the next flight is a push in.
    const after = ordered[i + 1];
    const next = targetOf(after);
    const rest = next ? restFor(g, next.spot, next.aim, restZoom, budget, zoomOf(after)) : wide(1.06);
    const back = Math.max(a + 0.64 * vh, out - 0.6 * vh);
    tl.fromTo(cam, past, { ...rest, duration: out - back, ease: 'sine.inOut' }, back);
    tl.fromTo(shot, { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.22 * vh }, out);
    if (next) tl.to(spots, { autoAlpha: 1, duration: 0.12 * vh }, end - 0.25 * vh);
    from = rest;
  });
  tl.set({}, {}, total);
  film = tl;
  // Touch screens scroll natively (motion.ts). When a swipe comes to rest inside a change (a card or close-up half
  // in or out), the film settles to the nearer edge of it; at rest on a read card, the still house between chapters,
  // the intro or the finale, nothing moves. A function, not a list: a list snaps to the next point in the scroll's
  // direction, which carried the page a whole chapter (1 857 px on a phone) after every small swipe. Snaps never cross
  // the chapter switch (a + 0.3vh, chapterAt), and the header ignores them (site.ts, data-autoscroll).
  const rests: [number, number][] = [[0, intro + 0.08 * vh]];
  const turns: number[] = [];
  for (const [, s] of steps) {
    turns.push(s.from + 0.3 * vh);
    if (s.to === total) rests.push([s.read, total]);
    else rests.push([s.read, s.to - 0.3 * vh], [s.to - 0.08 * vh, s.to + 0.08 * vh]);
  }
  const settle = (p: number) => {
    const t = p * total;
    let edge = 0;
    for (const [s, e] of rests) {
      if (t <= e) {
        if (t >= s) return p;
        const turn = turns.find((x) => x > edge && x < s) ?? (edge + s) / 2;
        return (t < turn ? edge : s) / total;
      }
      edge = e;
    }
    return p;
  };
  const root = document.documentElement;
  const snap = matchMedia('(hover: none) and (pointer: coarse)').matches
    ? {
        snapTo: settle,
        inertia: false,
        delay: 0.3,
        duration: { min: 0.3, max: 0.45 },
        ease: 'sine.inOut',
        onStart: () => root.setAttribute('data-autoscroll', ''),
        onComplete: () => root.removeAttribute('data-autoscroll'),
        onInterrupt: () => root.removeAttribute('data-autoscroll'),
      }
    : undefined;
  // no scrub lag: Lenis already smooths the scroll, and a second delay put the picture behind the words
  filmST = ScrollTrigger.create({
    trigger: cine,
    start: 'top top',
    end: () => `+=${total}`,
    scrub: true,
    snap,
    animation: tl,
    // the live chapter comes from the same clock as the camera; the reader's place is remembered for a rebuild
    onUpdate: (self) => {
      const t = self.progress * total;
      setLayer(chapterAt(t));
      if (quiet()) {
        lastP = self.progress;
        place = placeAt(t);
      }
    },
    onLeaveBack: () => setLayer(0),
  });
  triggers.push(filmST);
}

/** The chapter whose step holds this point of the film (0 before the first card has risen). */
function chapterAt(t: number): number {
  let live = 0;
  // the switch waits until the card is 95 % in (it rises from a + 0.12vh over 0.28vh); the touch snap splits here too
  for (const [n, s] of steps) if (t >= s.from + 0.3 * unit) live = n;
  return live;
}

/** Where in the film a point is: the intro (chapter 0), or a chapter's arrival, hold or departure, and how far in. */
function placeAt(t: number): Place {
  if (t < introLen) return { n: 0, part: 'in', k: t / unit };
  const all = [...steps];
  for (const [i, [n, s]] of all.entries()) {
    if (t >= s.to && i < all.length - 1) continue;
    const holdEnd = n >= FINALE ? s.to : s.to - 0.3 * unit;
    if (t < s.read) return { n, part: 'in', k: (t - s.from) / unit };
    if (t <= holdEnd) return { n, part: 'hold', k: (t - s.read) / Math.max(1, holdEnd - s.read) };
    return { n, part: 'out', k: (s.to - t) / unit };
  }
  return { n: 0, part: 'in', k: 0 };
}

/** The same place in the film as it is now built. */
function timeOf(p: Place): number {
  if (p.n === 0) return Math.min(introLen, p.k * unit);
  const s = steps.get(p.n);
  if (!s) return 0;
  const holdEnd = p.n >= FINALE ? s.to : s.to - 0.3 * unit;
  const t = p.part === 'in' ? s.from + p.k * unit : p.part === 'hold' ? s.read + p.k * (holdEnd - s.read) : s.to - p.k * unit;
  return Math.max(s.from, Math.min(s.to, t));
}

function jump(y: number) {
  const lenis = getLenis();
  if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
  else window.scrollTo(0, y);
}

/** Below the film, the section in view and its offset, so a rebuild that changes the film's length keeps it put. */
function anchorBelow(): Snap['anchor'] {
  let el = stage?.nextElementSibling ?? null;
  while (el && el.getBoundingClientRect().bottom <= 0) el = el.nextElementSibling;
  return el ? { el, top: el.getBoundingClientRect().top } : null;
}

function snapshot(): Snap {
  const where = !filmST || lastP <= 0 ? 'above' : lastP >= 1 ? 'below' : 'in';
  return { where, place, anchor: where === 'below' ? anchorBelow() : null };
}

/** With motion off the chapters are a list: the one in the middle of the screen is the place. */
function staticSnapshot(): Snap {
  // switched straight back without scrolling: the chapter the switch left the reader on (it may share a row)
  if (parked && Math.abs(window.scrollY - parked.y) < 4) return { where: 'in', place: { n: parked.n, part: parked.n ? 'hold' : 'in', k: 0 }, anchor: null };
  const mid = innerHeight / 2;
  const box = stage?.getBoundingClientRect();
  if (!box || box.top > mid) return { where: 'above', place: null, anchor: null };
  if (box.bottom < mid) return { where: 'below', place: null, anchor: anchorBelow() };
  // the chapter being read: the first of the last row whose top has passed the middle of the screen (the list can be
  // two cards wide). Asking which chapter is under the middle lost the place whenever it fell in the gap between two
  // cards, and the film came back a chapter early.
  let n = 0;
  let row = -Infinity;
  for (const c of chapters) {
    const top = c.getBoundingClientRect().top;
    const k = Number(c.dataset.chapter);
    if (top > mid) continue;
    if (top > row + 1) [row, n] = [top, k];
    else if (top >= row - 1) n = Math.min(n, k);
  }
  return { where: 'in', place: { n, part: n ? 'hold' : 'in', k: 0 }, anchor: null };
}

function restore(s: Snap, on: boolean) {
  if (s.where === 'in' && s.place) {
    if (on && filmST) jump(filmST.start + timeOf(s.place));
    else {
      (s.place.n ? document.querySelector(`[data-chapter="${s.place.n}"]`) : cine)?.scrollIntoView({ block: 'start' });
      parked = { n: s.place.n, y: window.scrollY };
    }
  } else if (s.anchor) jump(window.scrollY + s.anchor.el.getBoundingClientRect().top - s.anchor.top);
  ScrollTrigger.update();
}

/** Scroll the page to where a chapter's card is read (keys, keyboard focus, #shtresa-N links). */
function goTo(n: number, smooth = true) {
  const s = steps.get(n);
  if (!s || !cine) return;
  const top = cine.getBoundingClientRect().top + window.scrollY + s.read;
  // a neighbouring chapter glides through one change; a far one is a clean cut, since a long glide would flash
  // every chapter in between
  const glide = smooth && Math.abs(top - window.scrollY) <= 1.5 * stepLen;
  const lenis = getLenis();
  if (lenis) lenis.scrollTo(top, glide ? { duration: 1.2, easing: (t: number) => 0.5 - Math.cos(Math.PI * t) / 2 } : { immediate: true });
  else window.scrollTo({ top, behavior: glide ? 'smooth' : 'auto' });
}
keys.forEach((k) =>
  k.addEventListener('click', (e) => {
    if (!film) return;
    e.preventDefault();
    // the key is an in-page link: kept from Lenis's own anchor handler, which scrolled to the stacked card instead
    e.stopPropagation();
    goTo(Number(k.dataset.keyLink));
  }),
);
// a keyboard user tabbing into a card that is not on screen yet: bring its chapter up
chapters.forEach((c) =>
  c.addEventListener('focusin', () => {
    const n = Number(c.dataset.chapter);
    if (film && n !== current) goTo(n, false);
  }),
);

/** Motion off: hand the film back to CSS (the still and the cards). A rebuild with motion on keeps the film's
 *  height: collapsing it for a moment clamped the scroll and threw the reader to the footer. */
function clearStage(keepHeight = false) {
  film?.kill();
  film = null;
  const cards = chapters.map((c) => c.querySelector<HTMLElement>('.chapter__card'));
  const els = [cam, glow, mist, dust, ...spots, ...shots.values(), ...tags.values(), ...cards].filter((e): e is HTMLElement => !!e);
  gsap.killTweensOf(els);
  gsap.set(els, { clearProps: 'transform,opacity,visibility' });
  if (!keepHeight) cine?.style.removeProperty('height');
  filmST = null;
  steps = new Map();
  stage?.removeAttribute('data-active');
  chapters.forEach((c) => c.classList.remove('is-active'));
  keys.forEach((k) => k.removeAttribute('aria-current'));
  if (caption) caption.textContent = '';
  current = -1;
}

// ---------- "Pse tani": each number is a dimension line drawn from the left ----------
const dims = [...document.querySelectorAll<HTMLElement>('[data-dim]')];

function build() {
  triggers.forEach((t) => t.kill());
  triggers = [];
  clearStage(motionOn());
  const dimEls = dims.flatMap((d) => [...d.querySelectorAll<HTMLElement>('[data-dim-rule], [data-dim-end], [data-dim-value], [data-dim-text]')]);
  if (!motionOn()) {
    // Static: the still of the house, every chapter a card with its close-up.
    gsap.killTweensOf(dimEls);
    gsap.set(dimEls, { clearProps: 'transform,opacity' });
    return;
  }
  buildFilm();
  setLayer(0);
  // Manifesto: words ink in as the paragraph crosses the screen.
  const words = gsap.utils.toArray<HTMLElement>('[data-manifesto] .w');
  if (words.length) {
    triggers.push(
      ScrollTrigger.create({
        trigger: '[data-manifesto]',
        start: 'top 80%',
        end: 'bottom 45%',
        scrub: true,
        onUpdate: (self) => {
          const lit = self.progress * words.length;
          words.forEach((w, i) => w.style.setProperty('--o', String(Math.min(1, Math.max(0.16, lit - i + 0.16)))));
        },
      }),
    );
  }
  // Dimension lines: the rule is drawn from its left tick, then the end tick, the value and the note appear.
  for (const d of dims) {
    const rule = d.querySelector('[data-dim-rule]');
    const end = d.querySelector('[data-dim-end]');
    const value = d.querySelector('[data-dim-value]');
    const text = d.querySelectorAll('[data-dim-text]');
    const tl = gsap.timeline({ scrollTrigger: { trigger: d, start: 'top 82%', once: true } });
    tl.fromTo(rule, { scaleX: 0 }, { scaleX: 1, duration: 0.9, ease: 'power2.inOut', immediateRender: true })
      .fromTo(end, { opacity: 0 }, { opacity: 1, duration: 0.15, ease: 'none', immediateRender: true }, '>-0.05')
      .fromTo(value, { opacity: 0 }, { opacity: 1, duration: 0.4, ease: 'power1.out', immediateRender: true }, 0.35)
      .fromTo(text, { opacity: 0 }, { opacity: 1, duration: 0.4, ease: 'power1.out', immediateRender: true }, 0.6);
    if (tl.scrollTrigger) triggers.push(tl.scrollTrigger);
  }
}

// The yearly production counter in the last chapter follows the chosen city.
const final = document.querySelector<HTMLElement>('[data-final]');
if (final) {
  const data: { s: string; y: number }[] = JSON.parse(final.dataset.cities ?? '[]');
  const sel = final.querySelector<HTMLSelectElement>('[data-final-city]');
  const out = final.querySelector<HTMLElement>('[data-final-num]');
  const sq = document.documentElement.lang === 'sq';
  // same grouping as the server render in Home.astro: a no-break space in Albanian, a comma in English
  const fmt = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, sq ? ' ' : ',');
  sel?.addEventListener('change', () => {
    const y = data.find((d) => d.s === sel.value)?.y ?? 0;
    if (!out) return;
    if (!motionOn()) {
      out.textContent = fmt(y);
      return;
    }
    const from = { v: Number(out.textContent?.replace(/\D/g, '') || 0) };
    gsap.to(from, { v: y, duration: 0.6, ease: 'power2.out', onUpdate: () => (out.textContent = fmt(from.v)) });
  });
}

// A new size (resize, rotation): the camera's numbers are in pixels, so build it again, at the same place.
if (view && 'ResizeObserver' in window) {
  let last = '';
  let saved: Snap | null = null;
  new ResizeObserver(() => {
    const size = `${view.clientWidth}x${view.clientHeight}`;
    const first = !last;
    if (size === last) return;
    last = size;
    if (first || !motionOn()) return;
    if (!rebuildTimer) {
      saved = snapshot();
      filmST?.disable(false); // the old film neither snaps nor drives the picture with stale geometry meanwhile
    }
    clearTimeout(rebuildTimer);
    rebuildTimer = window.setTimeout(() => {
      rebuildTimer = 0;
      build();
      ScrollTrigger.refresh();
      if (saved) restore(saved, true);
      saved = null;
    }, 150);
  }).observe(view);
}
build();
// the energy-saving switch changes the film's length by thousands of pixels: keep the reader on the same chapter
let pending: Snap | null = null;
onBeforeMotionChange(() => {
  pending = film ? snapshot() : staticSnapshot();
});
onMotionChange((on) => {
  const s = pending;
  pending = null;
  build();
  requestAnimationFrame(() => s && restore(s, on));
});
// arriving on #shtresa-N: the chapters are stacked inside the pinned film, so go to where that card is read
const hashN = /^#shtresa-(\d+)$/.exec(location.hash);
if (hashN && film) requestAnimationFrame(() => goTo(Number(hashN[1]), false));
