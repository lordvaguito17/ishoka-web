import products from './products.json';
import categories from './categories.json';
import pages from './pages.json';
import news from './news.json';
export { products, categories, pages, news };
export const img = (u, w = 800) => (u && u.includes('cdn.shopify.com') ? `${u}?width=${w}` : u);
export const catLabel = (slug) => categories.find((c) => c.slug === slug)?.label || '';
