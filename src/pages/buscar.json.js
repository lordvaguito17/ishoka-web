// Índice del buscador (se descarga solo al abrirlo): modelos, materiales, guías y páginas útiles.
import { products, categories, news, img } from '../data/content.js';
import { CATEGORY_KW } from '../data/seo.js';
import { ARTICLES } from '../data/articles.js';
import { FILTROS, filtrosDe, coloresDe } from '../data/filtros.js';
import { NAV } from '../data/site.js';

// n: nombre, d: detalle, u: liga, i: foto, k: palabras extra con las que también se encuentra
const etiquetas = (p) => {
  const f = filtrosDe(p);
  return FILTROS.flatMap((g) => (['medida', 'precio'].includes(g.id) ? [] : g.opciones.filter((o) => (f[g.id] || []).includes(o.id)).map((o) => o.label)));
};
const indice = [
  ...categories.map((c) => ({ n: c.label, d: `Material · ${c.count} modelos`, u: `/store/${c.slug}`, i: img(products.find((p) => p.category === c.slug).images[0], 160), k: CATEGORY_KW[c.slug], m: 1 })),
  ...products.map((p) => ({ n: p.name, d: [CATEGORY_KW[p.category], p.code].filter(Boolean).join(' · '), u: `/store/${p.slug}`, i: img(p.images[0], 160), k: [...etiquetas(p), ...coloresDe(p).map((c) => c.title)].join(' ') })),
  ...news.map((n) => ({ n: ARTICLES[n.slug].title, d: 'Guía', u: `/news/${n.slug}`, i: img(n.cover, 160), k: 'guía guías artículo instalar instalación consejos' })),
  ...[...NAV.filter((x) => x.href !== '/store/all'), { href: '/faq', label: 'Preguntas Frecuentes' }, { href: '/shipping', label: 'Envíos y Devoluciones' }].map((x) => ({ n: x.label, d: 'Página', u: x.href, k: '' })),
];
export const GET = () => new Response(JSON.stringify(indice), { headers: { 'content-type': 'application/json' } });
