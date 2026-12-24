// Regla ISHOKA: todas las fotos del sitio en WebP.
// Corre solo antes de cada build (npm run build → prebuild) y también a mano: `npm run webp`.
// 1) Convierte cualquier PNG/JPG/JPEG/GIF/AVIF/TIFF de public/img a WebP (1600 px + versiones -1200 y -800 para móvil) y borra el original.
// 2) Crea las versiones -1200 y -800 de cualquier WebP que no las tenga.
// 3) Recorta de cada textura palabra-*.webp la miniatura cuadrada de sus botones en la portada: mini/palabra-*.webp.
// 4) Cambia en src/ las rutas /img/foto.png|jpg por /img/foto.webp.
import { readdir, readFile, writeFile, unlink, stat, mkdir } from 'node:fs/promises';
import { join, extname, basename } from 'node:path';
import sharp from 'sharp';

const DIR = 'public/img';
const SRC = 'src';
const RASTER = new Set(['.png', '.jpg', '.jpeg', '.gif', '.avif', '.tif', '.tiff']);
const QUALITY = 80;
const SIZES = [1200, 800]; // versiones reducidas: foto-1200.webp, foto-800.webp
const isVariant = (b) => SIZES.some((w) => b.endsWith(`-${w}`));

const toWebp = (input, out, width) =>
  sharp(input, { animated: false })
    .rotate()
    .resize({ width, withoutEnlargement: true })
    .webp({ quality: QUALITY, effort: 6 })
    .toFile(out);

let converted = 0, small = 0, before = 0, after = 0;
for (const f of (await readdir(DIR)).sort()) {
  const ext = extname(f).toLowerCase();
  const base = basename(f, extname(f));
  const src = join(DIR, f);
  if (RASTER.has(ext)) {
    before += (await stat(src)).size;
    const buf = await readFile(src);
    await toWebp(buf, join(DIR, `${base}.webp`), 1600);
    for (const w of SIZES) await toWebp(buf, join(DIR, `${base}-${w}.webp`), w);
    after += (await stat(join(DIR, `${base}.webp`))).size;
    await unlink(src);
    converted++;
  } else if (ext === '.webp' && !isVariant(base)) {
    for (const w of SIZES) {
      const out = join(DIR, `${base}-${w}.webp`);
      try { await stat(out); } catch { await toWebp(src, out, w); small++; }
    }
  }
}

// Miniaturas de los botones de la portada: 48 px en pantalla, 144 px para pantallas de alta densidad.
// El recorte empieza al 22% del ancho libre, igual que object-position en .p-palabra .p-tonos img.
await mkdir(join(DIR, 'mini'), { recursive: true });
for (const f of (await readdir(DIR)).filter((n) => /^palabra-.+\.webp$/.test(n) && !isVariant(basename(n, '.webp')))) {
  const out = join(DIR, 'mini', f);
  try { await stat(out); } catch {
    const { width, height } = await sharp(join(DIR, f)).metadata();
    await sharp(join(DIR, f))
      .extract({ left: Math.round((width - height) * 0.22), top: 0, width: height, height })
      .resize(144, 144)
      .webp({ quality: QUALITY, effort: 6 })
      .toFile(out);
    small++;
  }
}

// Rutas en el código: /img/x.png → /img/x.webp
const re = /(\/img\/[\w.-]+?)\.(png|jpe?g|gif|avif|tiff?)\b/gi;
let fixed = 0;
async function walk(d) {
  for (const e of await readdir(d, { withFileTypes: true })) {
    const p = join(d, e.name);
    if (e.isDirectory()) { await walk(p); continue; }
    if (!/\.(astro|js|mjs|json|css|md)$/.test(e.name)) continue;
    const s = await readFile(p, 'utf8');
    const t = s.replace(re, (m, path) => (m.includes('cdn.shopify') ? m : `${path}.webp`));
    if (t !== s) { await writeFile(p, t); fixed++; }
  }
}
await walk(SRC);

if (converted || small || fixed) {
  console.log(`[webp] ${converted} foto(s) convertidas${converted ? ` (${(before / 1e6).toFixed(1)} MB → ${(after / 1e6).toFixed(1)} MB)` : ''}, ${small} versión(es) reducidas creadas, ${fixed} archivo(s) de código actualizados.`);
} else {
  console.log('[webp] Todas las fotos ya están en WebP.');
}
