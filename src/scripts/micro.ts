// Micro-interactions that need a script (the CSS ones are in global.css "micro-interactions"): a small burst of
// lemon and ember sparks from a clicked filled button, and the basket button's tick once the server said yes.
import { motionOn } from './motion-state';

const COLOURS = ['var(--sun)', 'var(--glow)', 'var(--ember)'];
const SPARKABLE = '.btn:not(.btn--ghost):not([disabled]):not([aria-disabled="true"]):not([aria-busy="true"]), [data-spark]';

// pointerup, not pointerdown: a swipe that starts on a button turns into a scroll (pointercancel) and never gets here,
// so a scroll through a product grid or along the dock throws no sparks.
document.addEventListener('pointerup', (e) => {
  if (e.button !== 0 || !motionOn() || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!(e.target as Element).closest?.(SPARKABLE)) return;
  burst(e.clientX, e.clientY);
});

function burst(x: number, y: number, n = 9) {
  const box = document.createElement('span');
  box.className = 'spark-burst';
  box.setAttribute('aria-hidden', 'true');
  box.style.left = `${x}px`;
  box.style.top = `${y}px`;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.5;
    const d = 16 + Math.random() * 18;
    const s = document.createElement('i');
    s.style.setProperty('--dx', `${(Math.cos(a) * d).toFixed(1)}px`);
    s.style.setProperty('--dy', `${(Math.sin(a) * d).toFixed(1)}px`);
    s.style.background = COLOURS[i % COLOURS.length];
    box.append(s);
  }
  document.body.append(box);
  setTimeout(() => box.remove(), 480);
}

/** The basket button turns lemon with a tick beside its label for a moment once the item is in (with motion off too). */
const timers = new WeakMap<HTMLElement, number>();
export function confirmButton(btn: HTMLElement | null) {
  if (!btn) return;
  clearTimeout(timers.get(btn));
  btn.classList.remove('is-done');
  btn.querySelector('.btn__tick')?.remove();
  void btn.offsetWidth; // restart the pop when added twice in a row
  btn.classList.add('is-done');
  btn.insertAdjacentHTML('afterbegin', '<span class="btn__tick" aria-hidden="true">✓</span>');
  timers.set(
    btn,
    window.setTimeout(() => {
      btn.classList.remove('is-done');
      btn.querySelector('.btn__tick')?.remove();
    }, 1400),
  );
}
