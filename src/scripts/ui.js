// Menú, cajones, acordeones, aparición al hacer scroll y cantidad.
const scrim = document.querySelector('[data-scrim]');
const drawers = () => document.querySelectorAll('.drawer');
export function openDrawer(el) {
  drawers().forEach((d) => d !== el && close(d));
  el.hidden = false; scrim.hidden = false;
  requestAnimationFrame(() => { el.classList.add('open'); scrim.classList.add('open'); });
  document.documentElement.classList.add('locked');
}
function close(el) {
  if (el.hidden) return;
  el.classList.remove('open'); scrim.classList.remove('open');
  setTimeout(() => { el.hidden = true; if (![...drawers()].some((d) => !d.hidden)) scrim.hidden = true; }, 350);
  document.documentElement.classList.remove('locked');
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
