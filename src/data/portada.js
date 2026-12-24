// Textos y selección de la portada. Solo datos confirmados: no publicar plazos de render, de entrega ni testimonios.
import { products, categories } from './content.js';
import { precioM2 } from './filtros.js';
import { money } from './site.js';

const modelo = (slug) => products.find((p) => p.slug === slug);
const piedras = products.filter((p) => p.category === 'piedra-flexible' && precioM2(p) > 0).map(precioM2);
export const DESDE = money(Math.min(...piedras));
export const HASTA = money(Math.max(...piedras));
export const cuantos = (slug) => categories.find((c) => c.slug === slug)?.count;

/** Hojas que se pueden cambiar en "¿Qué es la piedra flexible?" (la segunda foto es la hoja curvada). */
export const HOJAS = ['travertino-miel', 'terra-jaspe', 'cuarcita-grafito', 'concreto-aparente', 'granito-claro']
  .map(modelo).map((p) => ({ slug: p.slug, nombre: p.name, foto: p.images[1], precio: money(precioM2(p)) }));

/** Materiales que rellenan la palabra ISHOKA. Las texturas salen de la foto de cada hoja, en espejo: /img/palabra-{slug}.webp. Los botones usan un recorte chico, /img/mini/, que crea scripts/webp.mjs */
export const TEXTURAS = ['terra-jaspe', 'hibiki-1', 'travertino-almendra', 'bamboo-charcoal-panel-5', 'concreto-aparente']
  .map(modelo).map((p) => ({ slug: p.slug, nombre: p.name, material: categories.find((c) => c.slug === p.category).label, foto: `/img/palabra-${p.slug}.webp`, mini: `/img/mini/palabra-${p.slug}.webp` }));

/** Modelos con precio debajo de la explicación. */
export const MODELOS = ['travertino-solido', 'granito-rugoso', 'piedra-laja', 'travertino-almendra', 'cuarcita-plata', 'terra-arcilla'].map(modelo);

/** Los demás materiales, con una línea que explica para qué sirven. */
export const MATERIALES = [
  ['charcoal', 'bamboo-charcoal-panel-4', 'Mármol, ónix y madera en paneles de gran formato para forrar un muro completo.'],
  ['flexible', 'midnight-linear', 'Líneas continuas para muros y plafones, sin barniz.'],
  ['pu', 'mizu', 'Relieve 3D muy ligero que crea luz y sombra.'],
  ['aluminio', 'shoseki', 'Textura satinada para muros, plafones y fachadas.'],
  ['inoxidable', 'hibiki-1', 'Efecto agua y reflejo de espejo para plafones y barras.'],
  ['acrilicos', 'rokkaku', 'Paneles translúcidos que puedes iluminar por detrás.'],
  ['optico', 'non-opaque-cement-wave-starlight', 'Concreto con fibra óptica que deja pasar la luz.'],
  ['celosias', 'k-foam-component-1', 'Piezas de cemento que dejan pasar luz y aire.'],
  ['rattan', 'plastic-octagon-woven', 'Tejido en rollo para muebles, puertas y cabeceras.'],
].map(([slug, m, texto]) => ({ slug, texto, nombre: categories.find((c) => c.slug === slug).label, foto: modelo(m).images[slug === 'rattan' || slug === 'inoxidable' ? 1 : 0] }));

/** Renders de ambiente. Se rotulan como render hasta tener fotos de proyectos instalados. */
export const ESPACIOS = [
  { foto: '/img/YSztSVfqA6M2fBwEgS6hWLUXHWg.webp', nombre: 'Concreto Aparente', donde: 'Muro curvo en vestíbulo', href: '/store/concreto-aparente' },
  { foto: '/img/RIP2Jnzrcrs4umG53Zdrgzroyg.webp', nombre: 'Panel PU', donde: 'Muro con relieve en baño', href: '/store/pu' },
  { foto: '/img/pw9edSHg6YGtlFK17uJUlJyHHnc.webp', nombre: 'Piedra Estelar', donde: 'Muro exterior en terraza', href: '/store/piedra-estelar' },
];

export const FAQ = [
  ['¿Qué es la piedra flexible?', 'Es una lámina delgada de material mineral modificado (MCM) que reproduce el color y la textura de la piedra natural, el concreto o la madera. Pesa mucho menos que una placa de piedra y se puede curvar.'],
  ['¿Se puede usar en exterior?', 'Sí, la piedra flexible se usa en interior y exterior. El muro debe estar firme, seco y nivelado, y el adhesivo debe ser apto para exterior. En otros materiales depende del modelo: pregúntanos antes de comprar.'],
  ['¿Cuánto cuesta por m²?', `La piedra flexible va de ${DESDE} a ${HASTA} por m², con IVA incluido. Se vende por caja completa de 11 hojas, que cubre 7.92 m². El envío y la instalación se cotizan aparte.`],
  ['¿Puedo ver el material antes de comprar?', 'Sí. Agenda una visita al showroom de Monterrey o pide un kit con 5 muestras a tu elección.'],
  ['¿Envían fuera de Monterrey?', 'Sí, enviamos a todo México. El costo depende de cada compra y del destino.'],
];
