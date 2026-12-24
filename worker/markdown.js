// Markdown para agentes de IA: la portada y el error 404 se entregan en Markdown cuando el cliente lo pide con
// "Accept: text/markdown" (https://acceptmarkdown.com). Los navegadores siguen recibiendo el mismo HTML.
// El texto de la portada sale de src/pages/index.md.js, que se genera en cada build con los datos del sitio.
const TIPO = 'text/markdown; charset=utf-8';

export const ERROR_404 = `# 404: página no encontrada

La página que pediste no existe en ishoka.mx o cambió de dirección. Estas ligas te llevan al contenido vigente:

- [Guía del sitio para agentes (llms.txt)](https://ishoka.mx/llms.txt)
- [Mapa del sitio](https://ishoka.mx/sitemap-index.xml)
- [Todos los materiales](https://ishoka.mx/store/all)
- [Inicio](https://ishoka.mx/)
- [Contacto](https://ishoka.mx/contact)
`;

/**
 * ¿El cliente prefiere Markdown? Solo si nombra text/markdown y su prioridad (q) es igual o mayor que la de HTML.
 * Un comodín solo no cuenta: así los navegadores, los buscadores y curl reciben HTML como siempre.
 */
export function prefiereMarkdown(accept) {
  const q = {};
  for (const parte of (accept || '').toLowerCase().split(',')) {
    const [tipo, ...params] = parte.split(';').map((s) => s.trim());
    const peso = params.find((p) => /^q\s*=/.test(p));
    const n = peso ? Number(peso.split('=')[1]) : 1;
    if (tipo) q[tipo] = Math.max(q[tipo] ?? 0, n >= 0 && n <= 1 ? n : 0);
  }
  const md = q['text/markdown'] ?? 0;
  return md > 0 && md >= (q['text/html'] ?? q['text/*'] ?? q['*/*'] ?? 0);
}

/** Copia la respuesta y avisa a las cachés que el contenido depende de Accept. */
function conVary(r, cambios = {}) {
  const headers = new Headers(r.headers);
  const vary = headers.get('vary');
  if (!/(^|,)\s*(accept|\*)\s*(,|$)/i.test(vary || '')) headers.set('vary', vary ? `${vary}, Accept` : 'Accept');
  for (const [k, v] of Object.entries(cambios)) headers.set(k, v);
  return new Response(r.body, { status: r.status, statusText: r.statusText, headers });
}

/** Sirve los archivos del sitio y, en la portada y los 404, elige entre HTML y Markdown. */
export async function servirSitio(request, env) {
  const url = new URL(request.url);
  const lectura = request.method === 'GET' || request.method === 'HEAD';
  const quiereMd = lectura && prefiereMarkdown(request.headers.get('accept'));

  if (lectura && (url.pathname === '/index.md' || (url.pathname === '/' && quiereMd))) {
    const r = await env.ASSETS.fetch(new Request(new URL('/index.md', url), request));
    // La versión para buscadores es la portada en HTML
    if (r.ok || r.status === 304) return conVary(r, { 'content-type': TIPO, link: '<https://ishoka.mx/>; rel="canonical"' });
  }

  const r = await env.ASSETS.fetch(request);
  if (r.status === 404 && quiereMd) {
    await r.body?.cancel();
    return new Response(request.method === 'HEAD' ? null : ERROR_404, {
      status: 404,
      headers: { 'content-type': TIPO, vary: 'Accept', 'cache-control': 'public, max-age=0, must-revalidate', 'x-robots-tag': 'noindex' },
    });
  }
  // Un 404 nunca se guarda: public/_headers marca /img y /fonts por un año, y mientras se publica un cambio
  // un archivo nuevo puede dar 404 unos segundos. Sin esto el navegador recordaría ese error todo el año.
  if (r.status === 404) return conVary(r, { 'cache-control': 'no-store' });
  return lectura && url.pathname === '/' ? conVary(r) : r;
}
