// Filtros de la tienda (barra de materiales). Todo sale de datos ya publicados en el sitio:
// - tono, efecto y textura: clasificados viendo la foto y la descripción de cada modelo (22-dic-2026).
// - uso, espacio y resistencia: de las fichas técnicas por material (scripts/fichas/contenido.py). Ahí están
//   marcados "Típico": son referencia de mercado hasta que el fabricante los confirme.
// - precio: solo por m² donde está confirmada la unidad (piedra flexible, que se vende por caja).
// Si a un modelo le falta un dato, no aparece en esa opción: no se inventa.
const TONOS = [
  { id: 'blanco', label: 'Blanco', color: '#F4F2EC' },
  { id: 'beige', label: 'Beige', color: '#DCC9A6' },
  { id: 'miel', label: 'Miel', color: '#C9984E' },
  { id: 'terracota', label: 'Terracota', color: '#9A4F3A' },
  { id: 'cafe', label: 'Café', color: '#5B3A29' },
  { id: 'gris', label: 'Gris', color: '#8D8F90' },
  { id: 'plata', label: 'Plata', color: 'linear-gradient(135deg, #F2F3F5, #9FA3A8 55%, #E3E5E8)' },
  { id: 'negro', label: 'Negro', color: '#151515' },
  { id: 'verde', label: 'Verde', color: '#7FA765' },
  { id: 'indigo', label: 'Índigo', color: '#6A6887' },
];
const COLOR = { white: 'blanco', blanco: 'blanco', beige: 'beige', arena: 'beige', terracota: 'terracota', cafe: 'cafe', café: 'cafe', gris: 'gris', silver: 'plata', negro: 'negro', verde: 'verde', purple: 'indigo' };
const TONO_MODELOS = {
  blanco: ['seiko', 'rokkaku', 'suiseki', 'k-foam-component-1', 'k-foam-component-2', 'k-foam-component-3', 'bamboo-charcoal-panel-4', 'travertino-fosilizado'],
  beige: ['travertino-luz', 'travertino-niebla', 'travertino-miel', 'travertino-almendra', 'travertino-lino', 'travertino-lunar', 'travertino-fosilizado', 'terra-arcilla', 'terra-duna', 'terra-arenisca', 'mizu'],
  miel: ['pa270-ice-plate', 'plastic-octagon-woven', 'plastic-square-woven', 'plastic-plain-woven'],
  terracota: ['terra-jaspe', 'travertino-terracota'],
  cafe: ['bamboo-charcoal-panel-3', 'bamboo-charcoal-panel-5', 'bamboo-charcoal-panel-7', 'bamboo-charcoal-panel-9', 'burnt-umber-black', 'terra-pardo', 'kazan', 'sumikon', 'mizu'],
  gris: ['rokkaku', 'suiseki', 'pa252-ice-plate', 'pa265-ice-plate', 'bamboo-charcoal-panel', 'bamboo-charcoal-panel-10', 'obsidian-vein', 'granito-claro', 'granito-claro-1', 'cuarcita-grafito', 'cuarcita-plata', 'cuarcita-plata-1', 'cuarcita-mineral', 'travertino-marfil', 'travertino-luz', 'travertino-lunar', 'pizarra-volcanica', 'marmol-ceniza-1', 'pale-mineral-surface'],
  plata: ['cortex', 'shoseki', 'komo-1', 'hibiki-1', 'nagare-1', 'koshi', 'bamboo-charcoal-panel'],
  negro: ['bamboo-charcoal-panel-2', 'bamboo-charcoal-panel-6', 'bamboo-charcoal-panel-8', 'black-obsidian-vein', 'void-black', 'midnight-depth', 'midnight-linear', 'midnight-linear-narrow', 'granito-pizarra'],
  verde: ['non-opaque-cement-star', 'non-opaque-cement-wavy-star-river', 'non-opaque-cement-wave-starlight'],
  indigo: ['granito-indigo'],
};
/** Colores comprables de un modelo con su tono: [{ tono, id, title, image }] (vacío si es de un solo color). */
export const coloresDe = (p) => {
  const vs = p.shopify.variants.filter((v) => v.available);
  return vs.length > 1 ? vs.map((v) => ({ tono: COLOR[v.title.toLowerCase()], id: v.id, title: v.title, image: v.image })) : [];
};
/** Tonos de un modelo, en el orden de TONOS. */
const tonosDe = (p) => {
  const colores = coloresDe(p).map((c) => c.tono);
  let ids = colores.length ? colores : Object.keys(TONO_MODELOS).filter((t) => TONO_MODELOS[t].includes(p.slug));
  // Modelo nuevo todavía sin clasificar: usa el color que tenga en Shopify
  if (!ids.length) ids = p.shopify.variants.map((v) => COLOR[v.title.toLowerCase()]);
  return TONOS.map((t) => t.id).filter((t) => ids.includes(t));
};

// ---- Datos por material (fichas técnicas)
const MATERIAL = {
  'piedra-flexible': { uso: ['interior', 'exterior', 'cubierto'], espacio: ['fachada', 'recepcion', 'bano', 'comercial', 'columnas', 'mueble'], extra: ['curva', 'humedad'] },
  charcoal: { uso: ['interior'], espacio: ['recepcion', 'recamara', 'bano', 'cocina', 'comercial', 'mueble'], extra: ['humedad'] },
  flexible: { uso: ['interior'], espacio: ['recepcion', 'recamara', 'barra', 'comercial'], extra: ['humedad'] },
  pu: { uso: ['interior', 'cubierto'], espacio: ['recepcion', 'comercial'], extra: ['humedad'] },
  aluminio: { uso: ['interior', 'exterior', 'cubierto'], espacio: ['fachada', 'barra', 'columnas', 'mueble'], extra: ['humedad'] },
  inoxidable: { uso: ['interior', 'exterior', 'cubierto'], espacio: ['fachada', 'recepcion', 'barra', 'columnas', 'comercial'], extra: ['humedad'] },
  acrilicos: { uso: ['interior'], espacio: ['recepcion', 'comercial', 'division', 'mueble'], extra: ['humedad', 'luz'] },
  // Concreto óptico y celosías aguantan exterior solo con sellador: no se marcan como resistentes a humedad
  optico: { uso: ['interior', 'exterior', 'cubierto'], espacio: ['fachada', 'recepcion', 'barra', 'comercial', 'division'], extra: ['luz'] },
  celosias: { uso: ['interior', 'exterior', 'cubierto'], espacio: ['fachada', 'terraza', 'division'], extra: [] },
  rattan: { uso: ['interior'], espacio: ['recamara', 'division', 'mueble'], extra: [] },
};

// ---- Datos por modelo (foto y descripción)
const VETAS = ['travertino-solido', 'cuarcita-grafito', 'cuarcita-plata', 'cuarcita-plata-1', 'cuarcita-mineral', 'travertino-marfil', 'travertino-luz', 'travertino-niebla', 'travertino-miel', 'travertino-almendra', 'travertino-lino', 'travertino-lunar', 'travertino-fosilizado', 'travertino-terracota', 'terra-pardo', 'terra-arcilla', 'terra-duna', 'terra-arenisca', 'terra-jaspe'];
const MARMOL = ['bamboo-charcoal-panel-4', 'bamboo-charcoal-panel-5', 'bamboo-charcoal-panel-6', 'black-obsidian-vein', 'marmol-ceniza-1'];
const MADERA = ['madera-pino', 'bamboo-charcoal-panel-7', 'bamboo-charcoal-panel-8', 'bamboo-charcoal-panel-9'];
const LISOS = ['bamboo-charcoal-panel-2', 'bamboo-charcoal-panel-3', 'burnt-umber-black', 'void-black', 'midnight-depth'];
const EFECTO = {
  piedra: [...VETAS, 'granito-rugoso', 'piedra-estelar', 'piedra-laja', 'piedra-pizarra', 'piedra-tiras-finas', 'granito-claro', 'granito-claro-1', 'granito-indigo', 'granito-pizarra', 'pizarra-volcanica', 'pale-mineral-surface', 'bamboo-charcoal-panel-10', 'obsidian-vein'],
  marmol: MARMOL,
  madera: MADERA,
  concreto: ['concreto-aparente', 'k-foam-component-1', 'k-foam-component-2', 'k-foam-component-3', 'non-opaque-cement-star', 'non-opaque-cement-wavy-star-river', 'non-opaque-cement-wave-starlight'],
  metal: ['cortex', 'shoseki', 'komo-1', 'hibiki-1', 'nagare-1', 'koshi', 'bamboo-charcoal-panel'],
  espejo: ['hibiki-1', 'nagare-1'],
  liso: LISOS,
  translucido: ['seiko', 'rokkaku', 'suiseki', 'pa270-ice-plate', 'pa252-ice-plate', 'pa265-ice-plate'],
  tejido: ['muselina', 'plastic-octagon-woven', 'plastic-square-woven', 'plastic-plain-woven'],
};
const TEXTURA = {
  lisa: [...LISOS, 'bamboo-charcoal-panel', 'pale-mineral-surface', 'non-opaque-cement-wave-starlight'],
  vetas: [...VETAS, ...MARMOL, ...MADERA, 'bamboo-charcoal-panel-10', 'obsidian-vein', 'pizarra-volcanica'],
  grano: ['granito-claro', 'granito-claro-1', 'granito-indigo', 'cortex', 'rokkaku', 'k-foam-component-1', 'k-foam-component-2', 'k-foam-component-3'],
  rugosa: ['granito-rugoso', 'concreto-aparente', 'piedra-estelar', 'piedra-laja', 'piedra-pizarra', 'granito-pizarra', 'pizarra-volcanica'],
  lineas: ['seiko', 'piedra-tiras-finas', 'midnight-linear', 'midnight-linear-narrow', 'non-opaque-cement-wavy-star-river'],
  relieve: ['kazan', 'sumikon', 'mizu', 'komo-1', 'koshi', 'shoseki', 'suiseki', 'pa265-ice-plate'],
  ondas: ['hibiki-1', 'nagare-1'],
  calada: ['k-foam-component-1', 'k-foam-component-2', 'k-foam-component-3', 'kazan', 'sumikon', 'mizu', 'pa270-ice-plate'],
  tejida: ['muselina', 'pa252-ice-plate', 'plastic-octagon-woven', 'plastic-square-woven', 'plastic-plain-woven'],
};
const de = (tabla, slug) => Object.keys(tabla).filter((k) => tabla[k].includes(slug));

/** Precio por m² solo cuando la unidad está confirmada (caja de hojas de 0.72 m²); si no, null. */
export const precioM2 = (p) => {
  const caja = /Caja \((\d+) paneles\)/.exec(p.presentation || '');
  if (!caja || !(p.price > 0)) return null;
  return p.price > 5000 ? p.price / (Number(caja[1]) * 0.72) : p.price;
};
const medidaDe = (p) => {
  if (p.category === 'piedra-flexible') return ['60x120'];
  if (p.category === 'rattan') return ['rollo'];
  // Titanio Niebla trae la medida dentro de la descripción
  const n = (p.size || (/Medidas:(.+)/.exec(p.description) || [])[1] || '').match(/[\d.]+/g)?.slice(0, 2).map(Number).sort((a, b) => a - b);
  if (!n || n.length < 2) return [];
  if (n[1] <= 30) return ['pieza'];
  if (n[1] === 120) return ['60x120'];
  if (n[1] === 280) return ['122x280'];
  return n[1] >= 244 && n[1] <= 245 ? ['122x244'] : [];
};

/** Filtros en orden. `barra: true` = botón propio en la barra; los demás van en "Más filtros". */
export const FILTROS = [
  { id: 'tono', label: 'Color', barra: true, opciones: TONOS },
  { id: 'uso', label: 'Uso', barra: true, opciones: [['interior', 'Interior'], ['exterior', 'Exterior'], ['cubierto', 'Exterior techado']] },
  { id: 'espacio', label: 'Espacio', barra: true, opciones: [['fachada', 'Fachada'], ['recepcion', 'Recepción'], ['bano', 'Baño (fuera de regadera)'], ['cocina', 'Cocina'], ['recamara', 'Cabecera'], ['comercial', 'Local u oficina'], ['barra', 'Barra'], ['columnas', 'Columnas'], ['division', 'Divisiones'], ['terraza', 'Terraza y jardín'], ['mueble', 'Mobiliario']] },
  { id: 'efecto', label: 'Efecto', opciones: [['piedra', 'Piedra'], ['marmol', 'Mármol'], ['madera', 'Madera'], ['concreto', 'Concreto'], ['metal', 'Metal'], ['espejo', 'Espejo'], ['liso', 'Color liso'], ['translucido', 'Translúcido'], ['tejido', 'Tejido']] },
  { id: 'textura', label: 'Textura', opciones: [['lisa', 'Lisa'], ['vetas', 'Con vetas'], ['grano', 'Grano fino'], ['rugosa', 'Rugosa'], ['lineas', 'Líneas'], ['relieve', 'Relieve 3D'], ['ondas', 'Ondas'], ['calada', 'Calada'], ['tejida', 'Tejida']] },
  { id: 'medida', label: 'Medidas', opciones: [['60x120', '60 × 120 cm'], ['122x244', '122 × 244 cm aprox.'], ['122x280', '122 × 280 cm'], ['pieza', 'Pieza de 20 a 26 cm'], ['rollo', 'Rollo de 30 m']] },
  { id: 'precio', label: 'Precio por m²', nota: 'Solo piedra flexible', opciones: [['1000', 'Hasta $1,000'], ['1500', '$1,000 a $1,500'], ['mas', 'Más de $1,500']] },
  { id: 'extra', label: 'Características', opciones: [['curva', 'Se puede curvar'], ['humedad', 'Resiste humedad'], ['luz', 'Deja pasar la luz']] },
].map((f) => ({ ...f, opciones: f.opciones.map((o) => (Array.isArray(o) ? { id: o[0], label: o[1] } : o)) }));

/** Valores de un modelo en cada filtro: { tono: [...], uso: [...], … } */
export const filtrosDe = (p) => {
  const m2 = precioM2(p);
  return {
    ...(MATERIAL[p.category] || {}),
    tono: tonosDe(p), efecto: de(EFECTO, p.slug), textura: de(TEXTURA, p.slug), medida: medidaDe(p),
    precio: m2 ? [m2 <= 1000 ? '1000' : m2 <= 1500 ? '1500' : 'mas'] : [],
  };
};
