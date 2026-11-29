// Motion state without GSAP: the energy-saving switch (html[data-motion]), its listeners and the smooth wheel (Lenis).
// Every page loads this (site.ts). GSAP and ScrollTrigger live in motion.ts, which only the pages that animate with
// them import (home, guide, packages; the product page loads it on demand). motion.ts hands its ticker in through
// useTicker(), so on those pages GSAP's ticker stays the one clock Lenis steps from; elsewhere Lenis steps from a
// plain requestAnimationFrame loop. Lenis itself is fetched only where it runs (not on touch-first devices or forms).
import type Lenis from 'lenis';

type Ticker = { add(fn: (time: number) => void): void; remove(fn: (time: number) => void): void };
type Engine = { pre(on: boolean): void; post(on: boolean): void };

let lenis: Lenis | null = null;
let loading = false;
let ticker: Ticker | null = null;
let engine: Engine | null = null;
let rafId = 0;
const listeners = new Set<(on: boolean) => void>();
const before = new Set<(on: boolean) => void>();
const lenisReady = new Set<(l: Lenis) => void>();

export function motionOn(): boolean {
  return document.documentElement.getAttribute('data-motion') !== 'off';
}

/** A motion token from tokens.css/base.css (--ease-out, --dur-ui…) for WAAPI, which cannot read var() itself. */
export function token(name: string, fallback: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
}
export const ms = (name: string, fallback: number) => parseFloat(token(name, `${fallback}ms`)) || fallback;

// ---------- the clock Lenis steps from ----------
const tickerStep = (time: number) => lenis?.raf(time * 1000);
function ownLoop(t: number) {
  lenis?.raf(t);
  rafId = requestAnimationFrame(ownLoop);
}
function attachClock() {
  if (!lenis) return;
  if (ticker) ticker.add(tickerStep);
  else if (!rafId) rafId = requestAnimationFrame(ownLoop);
}
function detachClock() {
  cancelAnimationFrame(rafId);
  rafId = 0;
  ticker?.remove(tickerStep);
}

/** motion.ts: GSAP's ticker becomes the clock (and its enable/refresh runs around every switch). */
export function useTicker(t: Ticker, e: Engine) {
  detachClock();
  ticker = t;
  engine = e;
  attachClock();
}

// Form pages (basket, checkout: <html data-native-scroll>, Site.astro nativeScroll) keep the browser's own scroll:
// no smooth-scroll inertia over forms and number entry (DESIGN.md "shop pages are calm").
// Touch-first devices (phones, tablets) keep their own momentum scrolling too: it is the smoothest scroll those
// devices have, and Lenis never smooths touch anyway, so it is not even downloaded there.
const touchFirst = () => matchMedia('(hover: none) and (pointer: coarse)').matches;
const nativeScroll = () => document.documentElement.hasAttribute('data-native-scroll') || touchFirst();

async function startLenis() {
  if (lenis || loading || nativeScroll()) return;
  loading = true;
  let Ctor: typeof Lenis;
  try {
    Ctor = (await import('lenis')).default;
  } catch {
    loading = false;
    return; // offline or blocked: the page keeps the browser's own scroll
  }
  loading = false;
  if (lenis || !motionOn()) return;
  // anchors: no offset of our own. Lenis already subtracts html's scroll-padding-top (the header, base.css) and the
  // target's scroll-margin-top. lerp 0.1: a slightly longer glide after each wheel notch, Lenis's own default.
  // allowNestedScroll: the wheel scrolls whatever scrollable panel is under the pointer (menu, filter lists, the film's
  // cards) instead of always the page.
  lenis = new Ctor({ lerp: 0.1, wheelMultiplier: 1, anchors: true, autoRaf: false, allowNestedScroll: true });
  // a menu or loader that opened while Lenis was still loading keeps the page behind it still
  if (document.documentElement.style.overflow === 'hidden') lenis.stop();
  attachClock();
  lenisReady.forEach((fn) => fn(lenis!));
}

function stopLenis() {
  if (!lenis) return;
  detachClock();
  lenis.destroy();
  lenis = null;
}

// A press freezes the smooth scroll where it is. While Lenis was still easing, the page moved under the pointer
// between pointerdown and pointerup, so the click went to whatever was under it on release, not the button
// pressed (the checkout's submit "did nothing" after a wheel scroll: reproduced 5 of 6 times with a 110 ms press).
window.addEventListener(
  'pointerdown',
  () => {
    if (lenis?.isScrolling === 'smooth') lenis.scrollTo(lenis.actualScroll, { immediate: true, force: true });
  },
  { capture: true, passive: true },
);

export function getLenis() {
  return lenis;
}

/** Runs fn with every Lenis instance, now and whenever one starts (it loads on demand). */
export function onLenis(fn: (l: Lenis) => void) {
  if (lenis) fn(lenis);
  lenisReady.add(fn);
}

/** Switch every moving part on or off: smooth scroll, GSAP tweens, ScrollTriggers (pages listen and rebuild). */
export function setMotion(on: boolean, persist = true) {
  // read the page as it is before the switch reflows it (home.ts keeps the reader on the same chapter)
  before.forEach((fn) => fn(on));
  const d = document.documentElement;
  d.setAttribute('data-motion', on ? 'on' : 'off');
  if (persist) {
    try {
      localStorage.setItem('beed-motion', on ? 'on' : 'off');
    } catch {
      /* private mode */
    }
  }
  engine?.pre(on);
  if (on) void startLenis();
  else stopLenis();
  listeners.forEach((fn) => fn(on));
  engine?.post(on);
}

export function onMotionChange(fn: (on: boolean) => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Runs before the switch changes anything, while the old layout can still be measured. */
export function onBeforeMotionChange(fn: (on: boolean) => void) {
  before.add(fn);
  return () => before.delete(fn);
}

// Touch-first devices keep native scrolling (nativeScroll above); mouse and trackpad get the smooth wheel.
if (motionOn()) void startLenis();
