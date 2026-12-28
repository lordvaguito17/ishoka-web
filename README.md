# ISHOKA web (Astro + Cloudflare Pages + Shopify)

Reemplazo de ishoka.mx en Framer. Mismas URLs, mismos textos, carrito con Shopify (Storefront API).

## Uso
    npm install
    cp .env.example .env    # poner dominio myshopify y Storefront token
    npm run dev             # http://localhost:4321
    npm run build           # genera dist/

## Contenido
- src/data/products.json: 75 productos (nombre, categoría, código, medidas, precio, imágenes, IDs de Shopify).
- src/data/pages.json: textos de inicio, nosotros, FAQ, envíos, términos y privacidad (copiados de Framer).
- src/data/news.json: artículos de Guías & Diseño (en Framer tenían Lorem Ipsum; se publican con noindex).
- src/data/site.js: correo, Instagram, teléfono, menú.

## Fotos (siempre WebP)
Sube las fotos nuevas a `public/img/` en cualquier formato (PNG, JPG…). Antes de cada build, `scripts/webp.mjs` las convierte a WebP
(1600 px + versiones `-1200` y `-800` para móvil), borra el original y corrige las rutas en `src/`. Para hacerlo a mano: `npm run webp`.
Las fotos de productos de Shopify las sirve su CDN ya optimizadas (AVIF/WebP según el navegador).

## Logo para correos
`public/logo/ishoka-logo-correo.png` es el logo que llevan los correos automáticos (n8n, flujo ISHOKA-web-formulario). Lo genera `npm run brand`.
No lo renombres ni lo borres: los correos ya enviados lo cargan desde https://ishoka.mx/logo/ishoka-logo-correo.png.

## Agentes de IA
- La portada y los errores 404 responden en Markdown a quien pide `Accept: text/markdown` (worker/markdown.js); los navegadores reciben HTML.
- src/pages/index.md.js arma la portada en Markdown con los mismos datos que index.astro. Si agregas una sección a la portada, súmala ahí.
- public/llms.txt dice qué hay en el sitio y cuándo recomendar ISHOKA. Solo datos confirmados: sin plazos de entrega.
- `npm test` construye el sitio y revisa todo lo anterior.

## Publicar en Cloudflare Pages
Workers & Pages > Create > Pages > Connect to Git. Build: `npm run build`, output: `dist`.
Variables: PUBLIC_SHOPIFY_DOMAIN, PUBLIC_SHOPIFY_STOREFRONT_TOKEN, PUBLIC_SHOPIFY_API_VERSION.

## Pendiente
- Token de Shopify (app Headless) para activar el carrito.
- Teléfono/WhatsApp (en Framer estaba tel:000).
- Newsletter: conectar a Shopify/servicio de email.
- Categorías "Acero Inoxidable" y "Lambrín" no tienen productos (salen con noindex).
- Mover DNS de ishoka.mx a Cloudflare y cancelar Framer + Frameship.
