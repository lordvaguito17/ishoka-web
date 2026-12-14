import products from './products.json';
import categories from './categories.json';
import pages from './pages.json';
import news from './news.json';
export { products, categories, pages, news };

const isLocal = (u) => u && u.startsWith('/img/') && u.endsWith('.webp');
/** URL de imagen al ancho pedido (Shopify redimensiona; las locales tienen versión de 800 px). */
export const img = (u, w = 800) => {
  if (!u) return u;
  if (u.includes('cdn.shopify.com')) return `${u}?width=${w}`;
  if (isLocal(u) && w <= 800) return u.replace(/\.webp$/, '-800.webp');
  return u;
};
/** srcset adaptable para <img> */
export const srcset = (u) => {
  if (!u) return undefined;
  if (u.includes('cdn.shopify.com')) return `${u}?width=600 600w, ${u}?width=1200 1200w`;
  if (isLocal(u)) return `${u.replace(/\.webp$/, '-800.webp')} 800w, ${u.replace(/\.webp$/, '-1200.webp')} 1200w, ${u} 1600w`;
  return undefined;
};
export const catLabel = (slug) => categories.find((c) => c.slug === slug)?.label || '';
