// Menú, cajones, acordeones, aparición al hacer scroll y cantidad.
const scrim = document.querySelector('[data-scrim]');
const drawers = () => document.querySelectorAll('.drawer');
export function openDrawer(el) {
  drawers().forEach((d) => d !== el && close(d));
  el.hidden = false; scrim.hidden = false;
  requestAnimationFrame(() => { el.classList.add('open'); scrim.classList.add('open'); });
  document.documentElement.classList.add('locked');
  lastFocus = document.activeElement;
  document.querySelectorAll(`[aria-controls="${el.id}"]`).forEach((b) => b.setAttribute('aria-expanded', 'true'));
  setTimeout(() => el.querySelector('[data-close]')?.focus(), 50);
}
let lastFocus;
function close(el) {
  if (el.hidden) return;
  el.classList.remove('open'); scrim.classList.remove('open');
  setTimeout(() => { el.hidden = true; if (![...drawers()].some((d) => !d.hidden)) scrim.hidden = true; }, 350);
  document.documentElement.classList.remove('locked');
  document.querySelectorAll(`[aria-controls="${el.id}"]`).forEach((b) => b.setAttribute('aria-expanded', 'false'));
  lastFocus?.focus?.();
}
window.__openDrawer = openDrawer;
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-menu-open]')) openDrawer(document.querySelector('[data-menu]'));
  if (e.target.closest('[data-close]') || e.target === scrim) drawers().forEach(close);
  const step = e.target.closest('[data-step]');
  if (step) { const i = document.querySelector('[data-qty]'); i.value = Math.max(1, Number(i.value) + Number(step.dataset.step)); i.dispatchEvent(new Event('input')); }
  const pick = e.target.closest('[data-pick]');
  if (pick) {
    pick.parentElement.querySelectorAll('[data-pick]').forEach((b) => { b.classList.toggle('dark', b === pick); b.setAttribute('aria-checked', b === pick); });
    document.querySelectorAll('[data-add-to-cart],[data-buy-now],[data-muestra-add]').forEach((b) => (b.dataset.variant = pick.dataset.pick));
  }
  // Kit de muestras: agrega el color elegido (máximo 5) y lleva a /muestras
  const sample = e.target.closest('[data-muestra-add]');
  if (sample) {
    try {
      const k = 'ishoka-muestras', sel = JSON.parse(localStorage.getItem(k)) || [];
      if (!sel.includes(sample.dataset.variant) && sel.length < 5) sel.push(sample.dataset.variant);
      localStorage.setItem(k, JSON.stringify(sel));
    } catch {}
  }
});
document.addEventListener('keydown', (e) => e.key === 'Escape' && drawers().forEach(close));

// Aparición suave (como las animaciones de Framer)
const io = new IntersectionObserver((es) => es.forEach((x) => { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }), { rootMargin: '0px 0px -8% 0px' });
document.querySelectorAll('.reveal, .cell, .big-text p').forEach((el) => io.observe(el));

// Galería del producto
document.querySelectorAll('[data-slider]').forEach((s) => {
  const imgs = s.querySelectorAll('img'); let i = 0;
  const show = (n) => { imgs[i].classList.remove('on'); i = (n + imgs.length) % imgs.length; imgs[i].classList.add('on'); s.querySelector('[data-idx]').textContent = `${i + 1}/${imgs.length}`; };
  s.querySelector('[data-prev]')?.addEventListener('click', () => show(i - 1));
  s.querySelector('[data-next]')?.addEventListener('click', () => show(i + 1));
});

// Calculadora de m²: piezas o cajas necesarias y ajuste de la cantidad
const mxn = (n) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n);
const plural = (n, u) => `${n} ${u}${n === 1 ? '' : u === 'caja' ? 's' : 's'}`;
// Total en vivo junto a la cantidad
const buy = document.querySelector('[data-buy]');
const qtyInput = document.querySelector('[data-qty]');
if (buy && qtyInput) {
  const price = Number(buy.dataset.price), per = Number(buy.dataset.per), unit = buy.dataset.unit;
  const upd = () => {
    const n = Math.max(1, Math.floor(Number(qtyInput.value) || 1));
    buy.querySelector('[data-total]').textContent = mxn(n * price);
    buy.querySelector('[data-qty-label]').textContent = n === 1 ? unit : unit + (unit === 'caja' ? 's' : 's');
    buy.title = per ? `${plural(n, unit)} = ${(n * per).toFixed(2)} m²` : '';
  };
  qtyInput.addEventListener('input', upd); upd();
}
// Calculadora: m² -> cajas/piezas completas, redondeando hacia arriba
document.querySelectorAll('[data-calc]').forEach((c) => {
  const per = Number(c.dataset.per), unit = c.dataset.unit, price = Number(c.dataset.price), sheets = Number(c.dataset.sheets);
  const m2 = c.querySelector('[data-m2]'), waste = c.querySelector('[data-waste]'), out = c.querySelector('[data-calc-out]');
  const base = out.textContent;
  const run = () => {
    const a = Number(m2.value);
    if (!a) { out.textContent = base; return; }
    const need = a * (waste.checked ? 1.1 : 1);
    const n = Math.ceil(need / per - 1e-9);
    const got = n * per, extra = got - a;
    out.textContent = `Necesitas ${plural(n, unit)}${sheets ? ` (${n * sheets} hojas)` : ''} = ${got.toFixed(2)} m² por ${mxn(n * price)}. Te quedan ${extra.toFixed(2)} m² extra para cortes y repuesto. Ya lo puse en la cantidad.`;
    if (qtyInput) { qtyInput.value = n; qtyInput.dispatchEvent(new Event('input')); }
  };
  m2.addEventListener('input', run); waste.addEventListener('change', run);
});
