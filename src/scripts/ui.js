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
  if (step) { const i = document.querySelector('[data-qty]'); i.value = Math.max(1, Number(i.value) + Number(step.dataset.step)); }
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
document.querySelectorAll('[data-calc]').forEach((c) => {
  const per = Number(c.dataset.per), unit = c.dataset.unit;
  const m2 = c.querySelector('[data-m2]'), waste = c.querySelector('[data-waste]'), out = c.querySelector('[data-calc-out]');
  const qty = document.querySelector('[data-qty]');
  const run = () => {
    const a = Number(m2.value);
    if (!a) { out.textContent = `Cada ${unit} cubre ${per} m².`; return; }
    const n = Math.ceil((a * (waste.checked ? 1.1 : 1)) / per);
    out.textContent = `Necesitas ${n} ${unit}${n === 1 ? '' : unit === 'caja' ? 's' : 's'} (${(n * per).toFixed(1)} m²). Ya lo puse en la cantidad.`;
    if (qty) qty.value = n;
  };
  m2.addEventListener('input', run); waste.addEventListener('change', run);
});
