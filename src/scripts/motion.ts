// GSAP and ScrollTrigger for the pages that animate with them (home, guide, packages; product loads it on demand).
// The motion state itself (data-motion, listeners, Lenis) is motion-state.ts, which every page has without GSAP.
// GSAP's ticker owns requestAnimationFrame here; Lenis steps from it (useTicker), so there is one clock.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motionOn, onLenis, onMotionChange, useTicker } from './motion-state';

export * from './motion-state';

gsap.registerPlugin(ScrollTrigger);
gsap.ticker.lagSmoothing(0);
// Phones: the address bar sliding in and out resizes the viewport on every change of scroll direction. Without this,
// each of those re-measured every trigger mid-swipe, a visible hitch on iPhone and Android (GSAP's documented fix).
ScrollTrigger.config({ ignoreMobileResize: true });

useTicker(gsap.ticker, {
  pre: (on) => {
    if (on) ScrollTrigger.enable();
  },
  // after the pages rebuilt their triggers; with motion off nothing scrolls by script, which also ends the idle check
  post: (on) => (on ? ScrollTrigger.refresh() : ScrollTrigger.disable(false)),
});
onLenis((l) => l.on('scroll', ScrollTrigger.update));
if (!motionOn()) ScrollTrigger.disable(false);

// ---------- reveals: [data-reveal] fade-rise once; never on tap targets inside the first screen (home, guide) ----------
let revealsSet = false;
export function reveals() {
  if (!revealsSet) {
    revealsSet = true;
    onMotionChange((on) => {
      if (on) return;
      ScrollTrigger.getAll().forEach((st) => st.vars.once && st.kill());
      gsap.set('[data-reveal]', { clearProps: 'opacity,transform,transition' });
    });
  }
  if (!motionOn()) return;
  gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach((el) => {
    if (el.getBoundingClientRect().top < innerHeight * 0.9) return;
    // While GSAP moves the element its own CSS transition (a card's hover lift) is off, or every frame would restart
    // it; at the end the inline transform/opacity go, so :hover transforms work again (inline style beats them).
    gsap.fromTo(el, { opacity: 0, y: 16 }, {
      opacity: 1, y: 0, duration: 0.4, ease: 'power2.out', delay: Number(el.dataset.revealDelay ?? 0),
      scrollTrigger: { trigger: el, start: 'top 88%', once: true },
      onStart: () => { el.style.transition = 'none'; },
      onComplete: () => { el.style.transition = ''; gsap.set(el, { clearProps: 'transform,opacity,translate,rotate,scale' }); },
    });
  });
  // Dimension lines draw themselves: [data-draw] svg paths/lines with pathLength.
  gsap.utils.toArray<SVGElement>('[data-draw] line, [data-draw] path, [data-draw] rect, [data-draw] circle').forEach((p) => p.setAttribute('pathLength', '1'));
}

export { gsap, ScrollTrigger };
