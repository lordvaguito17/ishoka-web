// Kit de muestras: cada modelo y color del catálogo es una muestra que el cliente puede elegir (máximo 5 por kit).
// Lo usan la página /muestras (para pintar la retícula) y el Worker /api/muestras (para validar lo que llega).
import products from './products.json';
import categories from './categories.json';

export const MAX_MUESTRAS = 5;
// Precio del kit al público (Diego, 16-dic-2026): MXN con IVA, envío incluido a todo México, se descuenta completo en la primera compra.
export const PRECIO_KIT = 499;

const sinColor = (t) => !t || /default title/i.test(t);
const label = (slug) => categories.find((c) => c.slug === slug)?.label || '';

/** Lista plana de muestras: una por variante de color (o una por modelo si no tiene colores). */
export const muestras = products.flatMap((p) => {
  const vs = p.shopify?.variants?.length ? p.shopify.variants : [{ id: p.slug, title: '' }];
  return vs.map((v) => ({
    id: String(v.id),
    modelo: p.name,
    color: sinColor(v.title) ? '' : v.title,
    codigo: p.code || '',
    categoria: p.category,
    material: label(p.category),
    slug: p.slug,
    // Foto del color si Shopify la tiene; si el modelo tiene un solo color, la foto principal del modelo
    foto: vs.length > 1 && v.image ? v.image : p.images[0],
  }));
});

export const porId = new Map(muestras.map((m) => [m.id, m]));
export const nombreMuestra = (m) => `${m.modelo}${m.color ? ' · ' + m.color : ''}${m.codigo ? ' (' + m.codigo + ')' : ''}`;
