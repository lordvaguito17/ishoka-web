// Genera los archivos de marca a partir del logotipo oficial (src/data/logo.js):
// favicon.svg/ico, apple-touch-icon, íconos de la app (manifest), logos SVG/PNG, el logo para correos y la imagen para compartir (OG).
// Uso: `npm run brand` (solo hace falta si cambia el logotipo).
import { writeFile, mkdir } from 'node:fs/promises';
import sharp from 'sharp';
import { SYMBOL, WORD } from '../src/data/logo.js';

const BG = '#EAE9E5';
const sym = (fill, x = 0, y = 0, h = SYMBOL.h) => `<svg x="${x}" y="${y}" width="${(h * SYMBOL.w) / SYMBOL.h}" height="${h}" viewBox="${SYMBOL.viewBox}"><path fill="${fill}" fill-rule="evenodd" d="${SYMBOL.d}"/></svg>`;
const word = (fill, x = 0, y = 0, h = WORD.h) => `<svg x="${x}" y="${y}" width="${(h * WORD.w) / WORD.h}" height="${h}" viewBox="${WORD.viewBox}"><path fill="${fill}" d="${WORD.d}"/></svg>`;
const svg = (w, h, body, bg) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${bg ? `<rect width="100%" height="100%" fill="${bg}"/>` : ''}${body}</svg>`;

// Logotipo vertical (proporciones del archivo original): palabra = 1.163 × ancho del anillo.
const TW = 104.7, TH = (TW * WORD.h) / WORD.w, VH = 67 + 6.8 + TH;
const vertical = (fill, bg) => svg(TW, VH, sym(fill, (TW - 90) / 2, 0, 67) + word(fill, 0, 73.8, TH), bg);
const horizontal = (fill) => { const sw = (40 * SYMBOL.w) / SYMBOL.h, ww = (17 * WORD.w) / WORD.h; return svg(sw + 11 + ww, 40, sym(fill, 0, 0, 40) + word(fill, sw + 11, 11.5, 17)); };
// Ícono cuadrado: anillo centrado con margen.
const square = (size, fill, bg, pad = 0.16) => { const w = size * (1 - 2 * pad), h = (w * SYMBOL.h) / SYMBOL.w; return svg(size, size, sym(fill, size * pad, (size - h) / 2, h), bg); };
const png = (s, out, width) => sharp(Buffer.from(s), { density: 300 }).resize({ width }).png({ compressionLevel: 9 }).toFile(out);

await mkdir('public/logo', { recursive: true });
await writeFile('public/logo/ishoka-logo.svg', vertical('#000'));
await writeFile('public/logo/ishoka-logo-blanco.svg', vertical('#fff'));
await writeFile('public/logo/ishoka-logo-horizontal.svg', horizontal('#000'));
await writeFile('public/logo/ishoka-simbolo.svg', square(100, '#000', null, 0));
await png(vertical('#000', BG).replace(`viewBox="0 0 ${TW} ${VH}"`, `viewBox="-20 -20 ${TW + 40} ${TW + 40}"`).replace(/width="[\d.]+" height="[\d.]+">/, `width="${TW + 40}" height="${TW + 40}">`), 'public/logo/ishoka-logo-512.png', 512);

// Logo para los correos automáticos (n8n, flujo ISHOKA-web-formulario): Gmail y Outlook no muestran SVG, así que va en PNG.
// Es el horizontal a 36 px de alto sobre fondo blanco (para que se lea en modo oscuro), con 3 px de aire a la izquierda
// y 8 px en los demás lados, a 3× para pantallas de alta densidad. En el correo se muestra a 149 × 52 px.
// No renombrar ni borrar: los correos ya enviados lo cargan desde https://ishoka.mx/logo/ishoka-logo-correo.png
const correo = () => { const sw = (40 * SYMBOL.w) / SYMBOL.h, w = sw + 11 + (17 * WORD.w) / WORD.h; return svg(149, 52, `<svg x="3" y="8" width="${(36 * w) / 40}" height="36" viewBox="0 0 ${w} 40">${sym('#000', 0, 0, 40) + word('#000', sw + 11, 11.5, 17)}</svg>`, '#fff'); };
await sharp(Buffer.from(correo()), { density: 300 }).resize({ width: 447 }).flatten({ background: '#fff' }).toColourspace('b-w').png({ compressionLevel: 9 }).toFile('public/logo/ishoka-logo-correo.png');

// Favicon SVG: negro en pestañas claras, blanco en modo oscuro.
const fav = square(100, '#000', null, 0.04).replace('<svg x=', '<style>path{fill:#000}@media (prefers-color-scheme:dark){path{fill:#fff}}</style><svg x=').replace(/ fill="#000"/g, '');
await writeFile('public/favicon.svg', fav);
await png(square(180, '#000', BG), 'public/apple-touch-icon.png', 180);
await png(square(192, '#000', BG), 'public/icon-192.png', 192);
await png(square(512, '#000', BG, 0.22), 'public/icon-512.png', 512);

// favicon.ico con PNG de 16, 32 y 48 px.
const sizes = [16, 32, 48];
const imgs = await Promise.all(sizes.map((s) => sharp(Buffer.from(square(s, '#000', null, 0.02)), { density: 600 }).resize(s, s).png().toBuffer()));
const head = Buffer.alloc(6 + 16 * sizes.length); head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4);
let off = head.length;
sizes.forEach((s, i) => { const e = 6 + 16 * i; head.writeUInt8(s, e); head.writeUInt8(s, e + 1); head.writeUInt16LE(1, e + 4); head.writeUInt16LE(32, e + 6); head.writeUInt32LE(imgs[i].length, e + 8); head.writeUInt32LE(off, e + 12); off += imgs[i].length; });
await writeFile('public/favicon.ico', Buffer.concat([head, ...imgs]));

await writeFile('public/site.webmanifest', JSON.stringify({
  name: 'ISHOKA · Acabados arquitectónicos', short_name: 'ISHOKA', lang: 'es-MX', start_url: '/', display: 'standalone',
  background_color: BG, theme_color: BG,
  icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }],
}, null, 2) + '\n');

// Imagen para compartir (WhatsApp, Facebook, etc.): foto a la derecha, logotipo a la izquierda, 1200×630, WebP.
const photo = await sharp('public/img/QjZnt1DhOywrQwa4fIhL3BlhINw.webp').resize(600, 630, { fit: 'cover' }).toBuffer();
const lw = 300, lh = (lw * VH) / TW;
const left = svg(1200, 630, `<rect width="600" height="630" fill="${BG}"/><svg x="${300 - lw / 2}" y="${315 - lh / 2 - 10}" width="${lw}" height="${lh}" viewBox="0 0 ${TW} ${VH}">${sym('#000', (TW - 90) / 2, 0, 67) + word('#000', 0, 73.8, TH)}</svg><rect x="599.5" width="1" height="630" fill="#000"/>`);
await sharp(Buffer.from(left)).composite([{ input: photo, left: 600, top: 0 }, { input: Buffer.from(svg(1200, 630, '<rect x="599.5" width="1" height="630" fill="#000"/>')), left: 0, top: 0 }]).webp({ quality: 85 }).toFile('public/og-ishoka.webp');
console.log('Archivos de marca generados.');
