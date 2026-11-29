// Admin panel enhancements. Every form works without this file; it only adds:
// focus on the error summary, confirm prompts, auto-refresh of the spec form when the category changes,
// photo resizing before upload, quick price/stock saves without a reload, print.
// No animation library and no requestAnimationFrame here: forms and number entry stay still.
import './photos';
import './charts';

// ---------- first error gets focus ----------
const summary = document.querySelector<HTMLElement>('[data-errors]');
if (summary) summary.focus();
else document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();

// ---------- save confirmations ("Saved.") ----------
// A live region that already holds its text at load is not announced: empty it, refill it a moment later, and drop
// ?ok= from the address so a reload does not show the message again.
const flash = document.querySelector<HTMLElement>('[data-flash]');
if (flash && !summary) {
  const msg = flash.textContent ?? '';
  flash.textContent = '';
  setTimeout(() => { flash.textContent = msg; }, 150);
  const u = new URL(location.href);
  if (u.searchParams.has('ok')) {
    u.searchParams.delete('ok');
    history.replaceState(history.state, '', u.pathname + u.search + u.hash);
  }
}

/** Write to a live region so the same text twice in a row is still announced. */
function announce(el: HTMLElement, msg: string, state: 'ok' | 'bad') {
  el.textContent = '';
  el.dataset.state = state;
  setTimeout(() => { el.textContent = msg; }, 50);
}

// ---------- confirm before destructive submits ----------
// A form marked data-dirty-guard becomes "dirty" once something is typed in it. A button with data-confirm-dirty
// (e.g. a photo form beside the product form, whose post reloads the page) then warns that those edits are lost.
// data-confirm always asks; both messages go into one prompt.
let dirty = false;
document.querySelectorAll<HTMLFormElement>('form[data-dirty-guard]').forEach((f) => {
  const mark = () => { dirty = true; };
  f.addEventListener('input', mark);
  f.addEventListener('change', mark);
  f.addEventListener('submit', () => { dirty = false; });
});
document.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-confirm], [data-confirm-dirty]');
  if (!b) return;
  const parts = [b.dataset.confirm, dirty ? b.dataset.confirmDirty : ''].filter(Boolean);
  if (parts.length && !window.confirm(parts.join('\n\n'))) e.preventDefault();
});

// ---------- after a template row moved, was added or removed: focus that row (#row-N) ----------
if (!summary && /^#row-\d+$/.test(location.hash)) {
  const row = document.getElementById(location.hash.slice(1));
  row?.querySelector<HTMLElement>('input:not([type=hidden]), select, textarea, button')?.focus();
}
// A status form asks only when the chosen status is "cancelled" (irreversible: stock returns, no reopening).
document.querySelectorAll<HTMLFormElement>('form[data-confirm-cancel]').forEach((f) => {
  f.addEventListener('submit', (e) => {
    const s = f.querySelector<HTMLSelectElement>('select[name=status]');
    if (s?.value === 'cancelled' && !window.confirm(f.dataset.confirmCancel ?? '')) e.preventDefault();
  });
});
// A form with data-confirm-leave-active asks only when its status select moves away from "active" (it was active
// when the page loaded): e.g. suspending a seller hides every one of their offers from the shop.
document.querySelectorAll<HTMLFormElement>('form[data-confirm-leave-active]').forEach((f) => {
  const s = f.querySelector<HTMLSelectElement>('select[name=status]');
  const was = s?.value;
  f.addEventListener('submit', (e) => {
    if (was === 'active' && s && s.value !== 'active' && !window.confirm(f.dataset.confirmLeaveActive ?? '')) e.preventDefault();
  });
});

// ---------- selects that refresh their form (e.g. product category → spec fields) ----------
document.querySelectorAll<HTMLSelectElement>('select[data-autosubmit]').forEach((sel) => {
  sel.addEventListener('change', () => {
    const btn = document.getElementById(sel.dataset.autosubmit ?? '') as HTMLButtonElement | null;
    if (btn && sel.form) sel.form.requestSubmit(btn);
  });
});

// ---------- quick price / stock edit in the offers grid ----------
document.querySelectorAll<HTMLFormElement>('form[data-quick]').forEach((form) => {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = form.dataset.quick;
    // getAttribute, not form.id: the form holds an input named "id", which shadows the property.
    const fields = [...document.querySelectorAll<HTMLInputElement>(`[form="${form.getAttribute('id')}"]`)];
    const price = fields.find((f) => f.name === 'price')?.value ?? '';
    const stock = fields.find((f) => f.name === 'stock')?.value ?? '';
    const status = form.querySelector<HTMLElement>('[data-quick-status]');
    const csrf = (form.querySelector<HTMLInputElement>('input[name="_csrf"]')?.value) ?? '';
    const btn = form.querySelector<HTMLButtonElement>('button');
    btn?.setAttribute('aria-busy', 'true');
    try {
      const res = await fetch('/api/admin/offers/quick', {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ id: Number(id), price, stock, _csrf: csrf }),
      });
      const j = await res.json().catch(() => ({}));
      for (const f of fields) {
        if (res.ok) f.removeAttribute('aria-invalid');
        else f.setAttribute('aria-invalid', 'true');
      }
      if (status) announce(status, res.ok ? (form.dataset.ok ?? 'OK') : (j.message ?? form.dataset.bad ?? 'Error'), res.ok ? 'ok' : 'bad');
      if (res.ok && j.price_label) {
        const cell = document.querySelector<HTMLElement>(`[data-updated="${id}"]`);
        if (cell && j.updated_label) cell.textContent = j.updated_label;
      }
    } catch {
      fields.forEach((f) => f.setAttribute('aria-invalid', 'true'));
      if (status) announce(status, form.dataset.bad ?? 'Error', 'bad');
    } finally {
      btn?.removeAttribute('aria-busy');
    }
  });
});

// ---------- print ----------
document.querySelectorAll<HTMLButtonElement>('[data-print]').forEach((b) => {
  b.hidden = false;
  b.addEventListener('click', () => window.print());
});

// ---------- page help: remember per page whether the guide is open ----------
document.querySelectorAll<HTMLDetailsElement>('details[data-help]').forEach((d) => {
  const key = `adm-help:${d.dataset.help}`;
  try {
    if (localStorage.getItem(key) === 'open') d.open = true;
  } catch { /* storage blocked: it simply starts closed */ }
  d.addEventListener('toggle', () => {
    try {
      localStorage.setItem(key, d.open ? 'open' : 'closed');
    } catch { /* ignore */ }
  });
});
