// Imprime cada HTML a PDF con Chromium. Argumento: JSON [[html, pdf, titulo], ...]
import { createRequire } from 'node:module';
// Playwright se resuelve desde la instalación global o local (no es dependencia del sitio)
const { chromium } = createRequire(import.meta.url)('playwright');
import { statSync } from 'node:fs';

const jobs = JSON.parse(process.argv[2]);
const browser = await chromium.launch();
const page = await browser.newPage();
for (const [src, out, title] of jobs) {
  await page.goto('file://' + src, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.pdf({ path: out, format: 'Letter', printBackground: true, preferCSSPageSize: true, tagged: true, outline: false });
  console.log(`${title}: ${(statSync(out).size / 1024).toFixed(0)} KB -> ${out}`);
}
await browser.close();
