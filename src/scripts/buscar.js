// Buscador: ventana con resultados al escribir. El índice (/buscar.json) se pide la primera vez que se abre.
import { wa } from '../data/site.js';
const dlg = document.querySelector('[data-buscar]');
const input = dlg.querySelector('input'), lista = dlg.querySelector('[data-b-lista]'), nota = dlg.querySelector('[data-b-nota]');
const limpio = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
// "mármoles" y "paneles" encuentran "mármol" y "panel"
const raiz = (t) => (t.length > 5 ? t.replace(/(es|s)$/, '') : t.length > 3 ? t.replace(/s$/, '') : t);
const VACIAS = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'para', 'con', 'en', 'y', 'tipo']);
let indice, sel = 0;
const cargar = async () => {
  if (indice) return;
  const r = await fetch('/buscar.json');
  if (!r.ok) throw new Error(r.status);
  indice = (await r.json()).map((x) => ({ ...x, nombre: limpio(x.n), todo: ` ${limpio(`${x.n} ${x.d} ${x.k}`)}` }));
};
const buscar = (q) => {
  const t = limpio(q).split(/[^a-z0-9]+/).filter((x) => x && !VACIAS.has(x)).map(raiz);
  if (!t.length) return indice.filter((x) => x.m);
  const inicia = (s, x) => new RegExp(`(^|[^a-z0-9])${x}`).test(s);
  return indice.filter((x) => t.every((w) => inicia(x.todo, w)))
    .map((x) => [x, t.filter((w) => inicia(x.nombre, w)).length * 2 + (x.m ? 1 : 0)])
    .sort((a, b) => b[1] - a[1]).map(([x]) => x);
};
const nuevo = (tag, props, ...hijos) => { const e = Object.assign(document.createElement(tag), props); e.append(...hijos); return e; };
const marcar = (i) => {
  const a = [...lista.querySelectorAll('a')];
  sel = a.length ? (i + a.length) % a.length : 0;
  a.forEach((x, j) => x.classList.toggle('on', j === sel));
  a[sel]?.scrollIntoView({ block: 'nearest' });
};
const pintar = () => {
  if (!indice) return;
  const q = input.value.trim(), r = buscar(q), ver = r.slice(0, 12);
  lista.replaceChildren(...ver.map((x) => nuevo('li', {}, nuevo('a', { href: x.u },
    x.i ? nuevo('img', { src: x.i, alt: '', width: 48, height: 48, loading: 'lazy' }) : nuevo('i', {}),
    nuevo('span', {}, nuevo('b', { textContent: x.n }), nuevo('small', { textContent: x.d }))))));
  nota.replaceChildren(...(ver.length
    ? [q ? (r.length > ver.length ? `${ver.length} de ${r.length} resultados. Escribe algo más para afinar.` : `${r.length} ${r.length === 1 ? 'resultado' : 'resultados'}`) : 'Busca por nombre, código, color, efecto o espacio']
    : ['No encontramos ese material. ', nuevo('a', { href: wa(`Hola, busco este acabado: ${q}`), rel: 'noopener', textContent: 'Pregúntanos por WhatsApp' })]));
  marcar(0);
};
const abrir = async () => {
  if (dlg.open) return;
  dlg.showModal(); input.select();
  try { await cargar(); pintar(); } catch { nota.textContent = 'No se pudo cargar el buscador. Intenta de nuevo.'; }
};
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-buscar-open]');
  if (b && !e.metaKey && !e.ctrlKey) { e.preventDefault(); abrir(); }
  if (e.target === dlg || e.target.closest('[data-b-cerrar]') || (dlg.open && e.target.closest('[data-b-lista] a'))) dlg.close();
});
document.addEventListener('keydown', (e) => {
  if (e.key === '/' && !e.target.closest('input, textarea, select') && document.documentElement.className !== 'locked') { e.preventDefault(); abrir(); }
});
input.addEventListener('input', pintar);
input.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); marcar(sel + (e.key === 'ArrowDown' ? 1 : -1)); }
  if (e.key === 'Enter') { e.preventDefault(); lista.querySelector('a.on')?.click(); }
});
