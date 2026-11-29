// Home choreography. The stage (2026-11-29, "make it click showing or hover showing"): the hero's dusk house stands
// still with a numbered spot on each piece of equipment (lib/stage-scenes.ts). Pointing at a spot shows its chapter:
// on a computer hovering or clicking a spot (or a key under the picture) brings up its card beside the house and its
// product tag; on a phone a tap brings the card up under the picture, and the spots pulse one after another with a
// "tap a number" hint until the first tap. The picture never changes. Without scripts every chapter is a card.
// The rest: the manifesto inks in and the "why now" dimension lines draw as they scroll in (motion.ts, GSAP).
import { gsap, ScrollTrigger, motionOn, onMotionChange, getLenis } from './motion';

const stage = document.querySelector<HTMLElement>('[data-stage]');
const chapters = [...document.querySelectorAll<HTMLElement>('.chapters [data-chapter]')];
const dots = [...document.querySelectorAll<HTMLAnchorElement>('[data-pick]')];
const keys = [...document.querySelectorAll<HTMLAnchorElement>('[data-key-link]')];
const tags = [...document.querySelectorAll<HTMLElement>('[data-tag]')];
const caption = document.querySelector<HTMLElement>('[data-caption-layer]');
const wideScreen = matchMedia('(min-width: 1100px)'); // the card beside the house (home.css); under it below that
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');

let current = 0;
let triggers: ScrollTrigger[] = [];

// ---------- the stage: one chapter at a time, picked on the house ----------
stage?.classList.add('is-picker');

/** Shows chapter n (0: none). `bring` scrolls its card into view where it sits under the picture (phones). */
function pick(n: number, bring = false) {
  if (!stage) return;
  const changed = n !== current;
  current = n;
  if (n) stage.setAttribute('data-active', String(n));
  else stage.removeAttribute('data-active');
  if (n) stage.classList.add('has-picked'); // the hint has done its job
  chapters.forEach((c) => c.classList.toggle('is-active', Number(c.dataset.chapter) === n));
  dots.forEach((d) => {
    const on = Number(d.dataset.pick) === n;
    d.closest('.cine__spot')?.classList.toggle('is-active', on);
    d.setAttribute('aria-expanded', String(on));
  });
  keys.forEach((k) => (Number(k.dataset.keyLink) === n ? k.setAttribute('aria-current', 'step') : k.removeAttribute('aria-current')));
  tags.forEach((t) => t.classList.toggle('is-on', Number(t.dataset.tag) === n));
  const ch = chapters.find((c) => Number(c.dataset.chapter) === n);
  if (caption) caption.textContent = ch ? `${String(n).padStart(2, '0')} · ${ch.querySelector('h2')?.textContent ?? ''}` : '';
  const card = ch?.querySelector<HTMLElement>('.chapter__card');
  if (card && changed && motionOn()) gsap.fromTo(card, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power2.out', clearProps: 'transform,opacity,visibility' });
  // under the picture (phones), bring the card up if it is below the screen's edge; beside it (computers), it is in view
  if (card && bring && !wideScreen.matches) {
    const r = card.getBoundingClientRect();
    if (r.top > innerHeight - 120 || r.bottom > innerHeight) {
      const y = window.scrollY + r.top - Math.max(80, innerHeight - r.height - 24);
      const lenis = getLenis();
      if (lenis) lenis.scrollTo(Math.max(window.scrollY, y), { duration: 0.6 });
      else window.scrollTo({ top: Math.max(window.scrollY, y), behavior: motionOn() ? 'smooth' : 'auto' });
    }
  }
}

const numberOf = (el: HTMLElement, attr: 'pick' | 'keyLink') => Number(el.dataset[attr]);
for (const d of dots) {
  const n = numberOf(d, 'pick');
  // a mouse pointing at a spot shows its chapter; it stays up while the mouse goes over to the card
  d.addEventListener('pointerenter', (e) => {
    if (e.pointerType === 'mouse' && finePointer.matches) pick(n);
  });
  d.addEventListener('focus', () => pick(n));
  d.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation(); // the spots are in-page links: kept from Lenis's own anchor handler
    pick(n, true);
  });
}
for (const k of keys) {
  k.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    pick(numberOf(k, 'keyLink'), true);
  });
}
document.querySelectorAll<HTMLButtonElement>('[data-close]').forEach((b) =>
  b.addEventListener('click', () => {
    const n = current;
    pick(0);
    dots.find((d) => numberOf(d, 'pick') === n)?.focus({ preventScroll: true });
  }),
);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && current) pick(0);
});
// arriving on #shtresa-N (an old link to a chapter): show that chapter
const hashN = /^#shtresa-(\d+)$/.exec(location.hash);
if (hashN) pick(Number(hashN[1]));

// ---------- "Pse tani": each number is a dimension line drawn from the left ----------
const dims = [...document.querySelectorAll<HTMLElement>('[data-dim]')];

function build() {
  triggers.forEach((t) => t.kill());
  triggers = [];
  const dimEls = dims.flatMap((d) => [...d.querySelectorAll<HTMLElement>('[data-dim-rule], [data-dim-end], [data-dim-value], [data-dim-text]')]);
  if (!motionOn()) {
    gsap.killTweensOf(dimEls);
    gsap.set(dimEls, { clearProps: 'transform,opacity' });
    return;
  }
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

build();
onMotionChange(() => build());
