// Lo que leen los agentes de IA: Markdown en la portada y en los 404, llms.txt y datos estructurados.
// Usa el Worker real y el sitio ya construido en dist/ (npm test construye antes).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { registerHooks } from 'node:module';

// Wrangler permite importar .json sin atributos; Node no
registerHooks({
  load: (url, ctx, next) => (url.endsWith('.json') ? { format: 'module', shortCircuit: true, source: `export default ${readFileSync(new URL(url), 'utf8')}` } : next(url, ctx)),
});
const { default: worker } = await import('../worker/index.js');
const { prefiereMarkdown } = await import('../worker/markdown.js');

const dist = (f) => new URL(`../dist/${f}`, import.meta.url);
const leer = (f) => readFileSync(dist(f), 'utf8');
/** Página construida que corresponde a una ruta del sitio, o null. */
const archivo = (ruta) => (ruta === '/' ? 'index.html' : [ruta.slice(1), `${ruta.slice(1)}.html`].find((f) => /\.\w+$/.test(f) && existsSync(dist(f)))) || null;

const ASSETS = {
  fetch: async (req) => {
    const f = archivo(new URL(req.url).pathname);
    const cuerpo = leer(f || '404.html');
    const etag = `"${cuerpo.length}"`;
    if (f && req.headers.get('if-none-match') === etag) return new Response(null, { status: 304, headers: { etag } });
    return new Response(req.method === 'HEAD' ? null : cuerpo, { status: f ? 200 : 404, headers: { 'content-type': f?.endsWith('.md') ? 'text/markdown' : 'text/html', etag } });
  },
};
const pedir = (ruta, accept, init = {}) => worker.fetch(new Request(`https://ishoka.mx${ruta}`, { ...init, headers: { ...(accept ? { accept } : {}), ...init.headers } }), { ASSETS });
const NAVEGADOR = 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8';

test('preferencia por Markdown según Accept', () => {
  for (const a of ['text/markdown', 'text/markdown, text/html', 'text/markdown, text/html;q=0.9, */*;q=0.1', 'TEXT/Markdown; charset=utf-8', 'text/markdown, */*', 'text/html;q=0.5, text/markdown;q=0.8'])
    assert.equal(prefiereMarkdown(a), true, a);
  for (const a of [null, '', '*/*', 'text/*', 'text/html', NAVEGADOR, 'text/markdown;q=0', 'text/markdown;q=0.5, text/html', 'text/markdown;q=0.5, */*', 'text/markdown;q=x'])
    assert.equal(prefiereMarkdown(a), false, String(a));
});

test('portada: Markdown para agentes', async () => {
  const r = await pedir('/', 'text/markdown');
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-type'), /^text\/markdown/);
  assert.equal(r.headers.get('vary'), 'Accept');
  const md = await r.text();
  assert.match(md, /^# ISHOKA/);
  assert.doesNotMatch(md, /undefined|NaN|\[object|<\/?[a-z]+>/);
});

test('portada: HTML igual que siempre para navegadores y clientes sin preferencia', async () => {
  for (const a of [NAVEGADOR, 'text/html', '*/*', undefined]) {
    const r = await pedir('/', a);
    assert.equal(r.status, 200);
    assert.match(r.headers.get('content-type'), /^text\/html/);
    assert.equal(r.headers.get('vary'), 'Accept');
    assert.equal(await r.text(), leer('index.html'));
  }
});

test('portada: HEAD y revalidación conservan Vary', async () => {
  const head = await pedir('/', 'text/markdown', { method: 'HEAD' });
  assert.match(head.headers.get('content-type'), /^text\/markdown/);
  assert.equal(await head.text(), '');
  const etag = head.headers.get('etag');
  const r = await pedir('/', 'text/markdown', { headers: { 'if-none-match': etag } });
  assert.equal(r.status, 304);
  assert.equal(r.headers.get('vary'), 'Accept');
});

test('/index.md se sirve directo y apunta a la portada como canónica', async () => {
  const r = await pedir('/index.md');
  assert.match(r.headers.get('content-type'), /^text\/markdown/);
  assert.equal(r.headers.get('link'), '<https://ishoka.mx/>; rel="canonical"');
  assert.match(leer('index.html'), /<link rel="alternate" type="text\/markdown" href="https:\/\/ishoka\.mx\/index\.md"/);
});

test('404: estado correcto en Markdown y en HTML', async () => {
  const md = await pedir('/no-existe', 'text/markdown');
  assert.equal(md.status, 404);
  assert.match(md.headers.get('content-type'), /^text\/markdown/);
  assert.equal(md.headers.get('vary'), 'Accept');
  const texto = await md.text();
  assert.ok(texto.length > 20);
  for (const u of ['llms.txt', 'sitemap-index.xml']) assert.ok(texto.includes(`https://ishoka.mx/${u}`));
  const html = await pedir('/no-existe', NAVEGADOR);
  assert.equal(html.status, 404);
  assert.match(html.headers.get('content-type'), /^text\/html/);
  assert.equal(html.headers.get('vary'), 'Accept');
  assert.equal(await html.text(), leer('404.html'));
});

test('las demás páginas y las redirecciones no cambian', async () => {
  const r = await pedir('/store/all', 'text/markdown');
  assert.match(r.headers.get('content-type'), /^text\/html/);
  assert.equal(r.headers.get('vary'), null);
  const www = await worker.fetch(new Request('https://www.ishoka.mx/faq', { headers: { accept: 'text/markdown' } }), { ASSETS });
  assert.equal(www.status, 301);
  assert.equal(www.headers.get('location'), 'https://ishoka.mx/faq');
});

test('llms.txt sigue el formato de llmstxt.org e incluye cuándo usar ISHOKA', () => {
  const lineas = leer('llms.txt').split('\n');
  assert.equal(lineas[0], '# ISHOKA');
  assert.equal(lineas.filter((l) => /^# /.test(l)).length, 1);
  assert.match(lineas.find((l, i) => i && l), /^> /);
  assert.ok(lineas.some((l) => /^## .*when to use/i.test(l)));
  const secciones = lineas.join('\n').split(/^## /m).slice(1);
  for (const s of secciones) {
    const items = s.split('\n').filter((l) => l.startsWith('- '));
    assert.ok(items.length, s);
    for (const l of items) assert.match(l, /^- \[[^\]]+\]\(https:\/\/[^)]+\)(: .+)?$/);
  }
});

test('todas las ligas internas para agentes existen', async () => {
  const textos = [leer('llms.txt'), leer('index.md'), await (await pedir('/no-existe', 'text/markdown')).text()];
  for (const [, u] of textos.join('\n').matchAll(/\]\((https:\/\/ishoka\.mx[^)]*)\)/g)) assert.ok(archivo(new URL(u).pathname), u);
});

test('JSON-LD Store: descripción y términos de producto que se leen en la portada', () => {
  const html = leer('index.html');
  const store = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)].map((m) => JSON.parse(m[1])).find((x) => x['@type'] === 'Store');
  assert.ok(store.description.length > 50);
  assert.equal(store.knowsAbout[0], 'Piedra flexible');
  const visible = html.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').toLowerCase();
  for (const t of store.knowsAbout) assert.ok(visible.includes(t.toLowerCase()), t);
});

test('404: ningún navegador guarda el error, tampoco en /img', async () => {
  const env = { ASSETS: { fetch: async () => new Response('no', { status: 404, headers: { 'content-type': 'text/html', 'cache-control': 'public, max-age=31536000, immutable' } }) } };
  const r = await worker.fetch(new Request('https://ishoka.mx/img/nueva.webp', { headers: { accept: 'image/webp,*/*' } }), env);
  assert.equal(r.status, 404);
  assert.equal(r.headers.get('cache-control'), 'no-store');
});

test('imágenes que sí existen conservan su caché de un año', async () => {
  const cache = 'public, max-age=31536000, immutable';
  const env = { ASSETS: { fetch: async () => new Response('ok', { headers: { 'content-type': 'image/webp', 'cache-control': cache } }) } };
  const r = await worker.fetch(new Request('https://ishoka.mx/img/foto.webp'), env);
  assert.equal(r.headers.get('cache-control'), cache);
});
