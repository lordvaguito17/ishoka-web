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

// Barra de la tienda: al bajar se esconde la cabecera y queda solo la barra; al subir regresa
const bar = document.querySelector('[data-catbar]');
if (bar) {
  const root = document.documentElement, menu = bar.querySelector('[data-catmenu]'), chips = bar.querySelector('[data-catchips]');
  const panel = bar.querySelector('[data-f-panel]'), opens = [...bar.querySelectorAll('[data-f-open]')];
  let vista = ''; // grupo de filtros abierto: tono, uso, espacio, mas o todo
  const abrir = (v) => {
    if (!panel) return;
    vista = v;
    panel.hidden = !v;
    opens.forEach((b) => b.setAttribute('aria-expanded', b.dataset.fOpen === v));
    if (!v) return;
    menu.open = false;
    panel.className = `f-panel ${v === 'mas' || v === 'todo' ? v : 'uno'}`;
    panel.querySelectorAll('[data-f-group]').forEach((g) => (g.hidden = !(v === 'todo' || (v === 'mas' ? g.classList.contains('mas') : g.dataset.fGroup === v))));
    panel.scrollTop = 0;
  };
  let last = scrollY;
  addEventListener('scroll', () => {
    const y = Math.max(0, scrollY);
    if (menu.open || vista || Math.abs(y - last) < 6) return;
    root.classList.toggle('head-up', y > last && y > 120);
    last = y;
  }, { passive: true });
  document.querySelector('.top').addEventListener('focusin', () => root.classList.remove('head-up'));
  menu.addEventListener('toggle', () => menu.open && abrir(''));
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (menu.open) { menu.open = false; menu.querySelector('summary').focus(); }
    if (vista) { const b = opens.find((x) => x.dataset.fOpen === vista); abrir(''); b.focus(); }
  });
  // Fila deslizable: deja a la vista el material actual y difumina el borde si hay más
  const on = chips.querySelector('[aria-current]');
  if (on) chips.scrollLeft = on.offsetLeft - chips.offsetLeft - (chips.clientWidth - on.offsetWidth) / 2;
  const more = () => chips.classList.toggle('more', chips.scrollLeft + chips.clientWidth < chips.scrollWidth - 4);
  chips.addEventListener('scroll', more, { passive: true });
  new ResizeObserver(more).observe(chips);

  // Filtros: dentro de un grupo se suman (negro o gris); entre grupos se cruzan (negro y exterior).
  // Se guardan en la dirección (?tono=negro,gris&uso=exterior) para compartirlos y conservarlos al cambiar de material.
  const grid = document.querySelector('#modelos .pgrid'), msg = document.querySelector('[data-f-msg]');
  const btns = [...bar.querySelectorAll('[data-f]')], ordenes = [...bar.querySelectorAll('[data-orden]')];
  const grupos = ['tono', 'uso', 'espacio', 'efecto', 'textura', 'medida', 'precio', 'extra'];
  const cells = grid ? [...grid.children] : [];
  const cards = cells.filter((c) => c.matches('[data-filtros]')).map((el) => {
    const im = el.querySelector('img'), name = el.querySelector('[data-name]');
    return { el, im, name, ...JSON.parse(el.dataset.filtros), base: { href: el.getAttribute('href'), src: im.getAttribute('src'), srcset: im.getAttribute('srcset'), name: name.textContent } };
  });
  const links = [...bar.querySelectorAll('[data-cat]')].map((a) => [a, a.getAttribute('href')]);
  const nombres = JSON.parse(bar.dataset.nombres);
  const sel = {}; let orden = '';
  const q0 = new URLSearchParams(location.search);
  grupos.forEach((g) => (sel[g] = (q0.get(g) || '').split(',').filter((v) => nombres[`${g}:${v}`])));
  if (['menor', 'mayor'].includes(q0.get('orden'))) orden = q0.get('orden');
  const query = () => [...grupos.filter((g) => sel[g].length).map((g) => `${g}=${sel[g].join(',')}`), ...(orden ? [`orden=${orden}`] : [])].join('&');
  const cumple = (c, salvo) => grupos.every((g) => g === salvo || !sel[g].length || (c.f[g] || []).some((v) => sel[g].includes(v)));
  // Orden: primero lo que tiene precio por m², luego lo que se vende por pieza, al final lo que se cotiza
  const nivel = (c) => (c.m2 ? 0 : c.precio > 0 ? 1 : 2);
  const comparar = (a, b) => nivel(a) - nivel(b) || (orden === 'menor' ? 1 : -1) * ((a.m2 || a.precio) - (b.m2 || b.precio));
  const nuevo = (tag, props) => Object.assign(document.createElement(tag), props);
  const pintar = () => {
    const activos = grupos.reduce((n, g) => n + sel[g].length, 0);
    let ok = cards.filter((c) => cumple(c));
    if (orden) ok = [...ok].sort(comparar);
    cards.forEach((c) => {
      const v = c.colores.find((x) => sel.tono.includes(x.tono));
      c.name.textContent = v ? `${c.base.name} · ${v.title === 'White' ? 'Blanco' : v.title}` : c.base.name;
      c.el.setAttribute('href', v ? `${c.base.href}#color-${v.id}` : c.base.href);
      const src = v ? v.image : c.base.src;
      if (c.im.getAttribute('src') !== src) {
        if (v || !c.base.srcset) c.im.removeAttribute('srcset'); else c.im.setAttribute('srcset', c.base.srcset);
        c.im.setAttribute('src', src);
      }
      if (activos || orden) c.el.classList.add('in');
    });
    if (grid) { grid.replaceChildren(...(activos || orden ? ok.map((c) => c.el) : cells)); grid.hidden = !ok.length; }
    btns.forEach((b) => {
      const { f, v } = b.dataset, on = sel[f].includes(v), n = cards.filter((c) => cumple(c, f) && (c.f[f] || []).includes(v)).length;
      b.setAttribute('aria-pressed', on); b.disabled = !n && !on; b.querySelector('.num').textContent = n;
    });
    ordenes.forEach((b) => b.setAttribute('aria-pressed', b.dataset.orden === orden));
    const q = query();
    links.forEach(([a, h]) => a.setAttribute('href', q ? `${h}?${q}` : h));
    const cuenta = { todo: activos, mas: activos - ['tono', 'uso', 'espacio'].reduce((n, g) => n + sel[g].length, 0) };
    bar.querySelectorAll('[data-f-n]').forEach((b) => (b.textContent = (cuenta[b.dataset.fN] ?? sel[b.dataset.fN].length) || ''));
    const n = ok.length, modelos = `${n} ${n === 1 ? 'modelo' : 'modelos'}`;
    if (panel) {
      panel.querySelector('[data-f-done]').textContent = n ? `Ver ${modelos}` : 'Sin modelos';
      panel.querySelector('[data-f-clear]').hidden = !activos && !orden;
    }
    msg.hidden = !activos;
    if (activos) {
      msg.querySelector('[data-f-status]').textContent = n ? modelos : 'Ningún modelo cumple con todo. Quita un filtro:';
      const chipsOn = grupos.flatMap((g) => sel[g].map((v) => {
        const t = nombres[`${g}:${v}`];
        const b = nuevo('button', { type: 'button', className: 'pill', textContent: `${t} ×` });
        b.dataset.quitar = `${g}:${v}`; b.setAttribute('aria-label', `Quitar ${t}`);
        return b;
      }));
      const todos = nuevo('a', { className: 'pill dark', href: `/store/all?${q}`, textContent: 'Buscar en todos los materiales' });
      msg.querySelector('[data-f-activos]').replaceChildren(...chipsOn, ...(location.pathname === '/store/all' ? [] : [todos]));
    }
  };
  // Lleva al inicio de los modelos, con la cabecera visible, para que el resultado siempre quede a la vista
  const verModelos = () => { root.classList.remove('head-up'); last = Infinity; document.querySelector('#modelos').scrollIntoView(); };
  const aplicar = () => {
    const q = query();
    history.replaceState(history.state, '', location.pathname + (q ? `?${q}` : ''));
    pintar();
    verModelos();
  };
  const alternar = (g, v) => { sel[g] = sel[g].includes(v) ? sel[g].filter((x) => x !== v) : [...sel[g], v]; aplicar(); };
  document.addEventListener('click', (e) => {
    const t = e.target, o = t.closest('[data-f-open]'), b = t.closest('[data-f]'), r = t.closest('[data-orden]'), x = t.closest('[data-quitar]');
    if (menu.open && !menu.contains(t)) menu.open = false;
    if (o) return abrir(vista === o.dataset.fOpen ? '' : o.dataset.fOpen);
    if (b) return alternar(b.dataset.f, b.dataset.v);
    if (x) return alternar(...x.dataset.quitar.split(':'));
    if (r) { orden = r.dataset.orden; return aplicar(); }
    if (t.closest('[data-f-clear]')) { grupos.forEach((g) => (sel[g] = [])); orden = ''; return aplicar(); }
    if (vista && (t.closest('[data-f-done]') || !panel.contains(t))) abrir('');
  });
  if (grid && query()) {
    pintar();
    if (!location.hash) verModelos();
  }
}
// Al llegar desde el filtro de color, la ficha abre con ese color elegido
const elegido = /^#color-(\d+)$/.exec(location.hash);
if (elegido) document.querySelector(`[data-pick="${elegido[1]}"]`)?.click();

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
