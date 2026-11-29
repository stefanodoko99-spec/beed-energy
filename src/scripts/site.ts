// Shell behaviour on every public page: energy-saving switch, menu dialog, header hide on scroll,
// basket and compare forms without reloads and toasts. No GSAP here (motion-state.ts): the few movements are WAAPI,
// transform/opacity/clip only. The loader is home.ts; the [data-reveal] reveals are motion.ts (home, guide).
import { motionOn, setMotion, getLenis, token, ms } from './motion-state';
import { setCount } from './counts';
import { confirmButton } from './micro';

const root = document.documentElement;
const toasts = document.querySelector<HTMLElement>('[data-toasts]');
const msg: Record<string, string> = toasts ? JSON.parse(toasts.dataset.msg ?? '{}') : {};

// ---------- energy-saving switch ----------
const savers = [...document.querySelectorAll<HTMLButtonElement>('[data-saver]')];
const paintSavers = () => savers.forEach((b) => b.setAttribute('aria-pressed', String(!motionOn())));
paintSavers();
savers.forEach((b) =>
  b.addEventListener('click', () => {
    setMotion(!motionOn());
    paintSavers();
    toast(motionOn() ? msg.saverOff : msg.saverOn);
  }),
);

// ---------- toasts ----------
export function toast(text: string, link?: { href: string; label: string }) {
  if (!toasts || !text) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = text;
  if (link) {
    const a = document.createElement('a');
    a.href = link.href;
    a.textContent = link.label;
    el.append(a);
  }
  toasts.append(el);
  // fades out after 4.2 s; a pointer on it or keyboard focus in it holds it (its countdown line pauses in CSS)
  let t = 0;
  const out = () => {
    el.classList.add('is-out');
    setTimeout(() => el.remove(), motionOn() ? 200 : 0);
  };
  const wait = (n: number) => {
    clearTimeout(t);
    t = window.setTimeout(out, n);
  };
  const hold = () => clearTimeout(t);
  const go = () => {
    if (!el.matches(':hover') && !el.contains(document.activeElement)) wait(1500);
  };
  el.addEventListener('pointerenter', hold);
  el.addEventListener('focusin', hold);
  el.addEventListener('pointerleave', go);
  el.addEventListener('focusout', () => setTimeout(go));
  // a toast with a link stays longer, so a keyboard or screen-reader user can reach it (its line runs 8 s in CSS)
  if (link) el.classList.add('toast--long');
  wait(link ? 8000 : 4200);
}

// ---------- menu (a modal dialog: focus trapped, Esc closes, focus returns) ----------
const menu = document.querySelector<HTMLElement>('[data-menu]');
const openers = [...document.querySelectorAll<HTMLButtonElement>('[data-menu-open]')];
let lastOpener: HTMLElement | null = null;
function openMenu(from: HTMLElement) {
  if (!menu) return;
  lastOpener = from;
  menu.hidden = false;
  openers.forEach((b) => b.setAttribute('aria-expanded', 'true'));
  root.style.overflow = 'hidden';
  getLenis()?.stop(); // the page behind holds still; the wheel scrolls the menu itself
  menu.getAnimations().forEach((x) => x.cancel()); // a close still running
  if (motionOn()) {
    const ease = token('--ease-out', 'ease-out');
    menu.animate([{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)' }], { duration: 340, easing: ease });
    // the whole stagger spreads over 180 ms however many rows there are, so the last row settles about 0.5 s after the tap
    const rows = [...menu.querySelectorAll('.menu__cat, .menu__big a, .menu__links a')];
    const step = rows.length > 1 ? 180 / (rows.length - 1) : 0;
    rows.forEach((el, i) =>
      el.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 280, delay: 60 + i * step, easing: ease, fill: 'backwards' }),
    );
  }
  menu.querySelector<HTMLElement>('[data-menu-close]')?.focus();
}
function closeMenu() {
  if (!menu || menu.hidden) return;
  const done = () => {
    menu.hidden = true;
    root.style.overflow = '';
    getLenis()?.start();
    openers.forEach((b) => b.setAttribute('aria-expanded', 'false'));
    lastOpener?.focus();
  };
  if (motionOn()) {
    const dur = 240;
    const a = menu.animate([{ clipPath: 'inset(0 0 0% 0)' }, { clipPath: 'inset(0 0 100% 0)' }], { duration: dur, easing: token('--ease-in-out', 'ease-in'), fill: 'forwards' });
    let over = false;
    const end = () => {
      if (over) return;
      over = true;
      done();
      a.cancel();
    };
    a.onfinish = end;
    setTimeout(end, dur + 100); // a page that renders no frames (a background tab) never fires onfinish
  } else done();
}
openers.forEach((b) => b.addEventListener('click', () => openMenu(b)));
menu?.querySelector('[data-menu-close]')?.addEventListener('click', closeMenu);
document.addEventListener('keydown', (e) => {
  if (!menu || menu.hidden) return;
  if (e.key === 'Escape') closeMenu();
  if (e.key === 'Tab') {
    const f = [...menu.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])')].filter((x) => x.offsetParent !== null);
    if (!f.length) return;
    const first = f[0];
    const last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
});

// ---------- header hides while reading down, returns on the way up ----------
let lastY = window.scrollY;
let headerState = root.getAttribute('data-header') ?? '';
// written only when it changes: every write to <html> restyles the document mid-scroll
const setHeader = (v: string) => {
  if (v === headerState) return;
  headerState = v;
  root.setAttribute('data-header', v);
};
window.addEventListener(
  'scroll',
  () => {
    const y = window.scrollY;
    // the film's touch snap moves the page by itself (home.ts): that is not the reader scrolling
    if (root.hasAttribute('data-autoscroll')) {
      lastY = y;
      return;
    }
    if (Math.abs(y - lastY) < 6) return;
    setHeader(y > lastY && y > 240 && !document.body.hasAttribute('data-keep-header') ? 'hidden' : 'shown');
    lastY = y;
  },
  { passive: true },
);

// ---------- lazy photos fade in once loaded (global.css img.is-loading; cached and no-JS ones never hide) ----------
function fadeLazy(scope: ParentNode = document) {
  scope.querySelectorAll<HTMLImageElement>('img.ph[loading="lazy"], img.vcard__img').forEach((img) => {
    if (img.complete) return;
    img.classList.add('is-loading');
    const done = () => img.classList.remove('is-loading');
    img.addEventListener('load', done, { once: true });
    img.addEventListener('error', done, { once: true });
  });
}
fadeLazy();

// ---------- the product card's photo becomes the product page's photo (cross-document view transition) ----------
// Only the clicked card's photo carries the name, and the product page's own main photo gives its name up first, so
// a product-to-product step never has two elements named prod-photo (that would skip the transition altogether).
const clearPhotoNames = () =>
  document.querySelectorAll<HTMLElement>('.pcard .ph[style*="view-transition-name"], .gallery__main > .ph').forEach((x) => (x.style.viewTransitionName = 'none'));
document.addEventListener('click', (e) => {
  if (!motionOn() || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = (e.target as Element).closest?.<HTMLAnchorElement>('.pcard a[href]');
  const ph = a?.closest('.pcard')?.querySelector<HTMLElement>('.ph');
  if (!ph) return;
  clearPhotoNames();
  ph.style.viewTransitionName = 'prod-photo';
});
// back from the product page (bfcache): the card would still hold the name
window.addEventListener('pageshow', (e) => {
  if (e.persisted) document.querySelectorAll<HTMLElement>('.pcard .ph, .gallery__main > .ph').forEach((x) => (x.style.viewTransitionName = ''));
});

// ---------- counts: number, screen-reader sentence and stamp for both counters (src/scripts/counts.ts) ----------

// ---------- basket forms: <form data-cart-form method=post action=/api/cart> ----------
document.addEventListener('submit', async (e) => {
  const form = e.target as HTMLFormElement;
  if (!form.matches('[data-cart-form], [data-compare-form]')) return;
  e.preventDefault();
  // One request per form at a time: a double click on "add the whole package" would otherwise add the kit twice. The
  // button is not disabled for the request, because disabling the focused button drops keyboard focus to the page.
  if (form.dataset.busy) return;
  form.dataset.busy = '1';
  const isCart = form.matches('[data-cart-form]');
  const btn = form.querySelector<HTMLButtonElement>('button[type=submit], button:not([type])');
  const fd = new FormData(form, (e as SubmitEvent).submitter ?? undefined);
  const body: Record<string, unknown> = Object.fromEntries(fd.entries());
  // A whole package (action=add-many) repeats offerId and qty, which fromEntries would collapse to the last pair.
  if (body.action === 'add-many') {
    const qtys = fd.getAll('qty');
    body.lines = fd.getAll('offerId').map((id, i) => ({ offerId: Number(id), qty: Number(qtys[i] ?? 1) }));
  }
  btn?.setAttribute('aria-busy', 'true');
  try {
    // form.action would return an <input name="action"> inside the form, so read the attribute.
    const res = await fetch(form.getAttribute('action') ?? '/api/cart', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json' }, body: JSON.stringify(body) });
    if (!res.ok) throw new Error(String(res.status));
    const data = await res.json();
    if (isCart) {
      setCount('cart', data.count);
      document.dispatchEvent(new CustomEvent('beed:cart', { detail: data }));
      if (body.action === 'add' || body.action === 'add-many' || !body.action) {
        toast(msg.added, { href: msg.cartHref, label: msg.view });
        confirmButton(btn);
      }
    } else {
      setCount('compare', data.ids.length);
      renderTray(data);
      document.dispatchEvent(new CustomEvent('beed:compare', { detail: data }));
      if (data.note === 'full') toast(msg.full);
      else if (data.note === 'reset') toast(msg.reset);
      else if (body.action !== 'remove' && body.action !== 'clear' && data.ids.includes(Number(body.productId))) toast(msg.compared, { href: `${msg.compareHref}?p=${data.ids.join(',')}`, label: '→' });
    }
  } catch {
    toast(msg.error);
  } finally {
    btn?.removeAttribute('aria-busy');
    delete form.dataset.busy;
  }
});

function renderTray(data: { ids: number[]; items: { id: number; brand: string; model: string }[] }) {
  const tray = document.querySelector<HTMLElement>('[data-tray]');
  if (!tray) return;
  const list = tray.querySelector<HTMLElement>('[data-tray-items]')!;
  const removeLabel = tray.dataset.labelRemove ?? '✕';
  list.replaceChildren(
    ...data.items.map((p) => {
      const span = document.createElement('span');
      span.className = 'tray__item';
      span.append(`${p.brand} ${p.model}`);
      const f = document.createElement('form');
      f.method = 'post';
      f.action = '/api/compare';
      f.setAttribute('data-compare-form', '');
      f.innerHTML = `<input type="hidden" name="action" value="remove"><input type="hidden" name="productId" value="${p.id}"><button type="submit">✕</button>`;
      f.querySelector('button')!.setAttribute('aria-label', `${removeLabel}: ${p.brand} ${p.model}`);
      span.append(f);
      return span;
    }),
  );
  tray.querySelector('[data-tray-n]')!.textContent = String(data.items.length);
  const go = tray.querySelector<HTMLAnchorElement>('[data-tray-go]');
  if (go) go.href = `${msg.compareHref}?p=${data.ids.join(',')}`;
  const hiddenByPage = document.body.hasAttribute('data-no-tray');
  tray.hidden = hiddenByPage || data.items.length === 0;
  if (!tray.hidden && motionOn()) tray.animate([{ transform: 'translateY(16px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: ms('--dur-slow', 300), easing: token('--ease-out', 'ease-out') });
}
