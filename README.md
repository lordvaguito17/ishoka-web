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

## Publicar en Cloudflare Pages
Workers & Pages > Create > Pages > Connect to Git. Build: `npm run build`, output: `dist`.
Variables: PUBLIC_SHOPIFY_DOMAIN, PUBLIC_SHOPIFY_STOREFRONT_TOKEN, PUBLIC_SHOPIFY_API_VERSION.

## Pendiente
- Token de Shopify (app Headless) para activar el carrito.
- Teléfono/WhatsApp (en Framer estaba tel:000).
- Newsletter: conectar a Shopify/servicio de email.
- Categorías "Acero Inoxidable" y "Lambrín" no tienen productos (salen con noindex).
- Mover DNS de ishoka.mx a Cloudflare y cancelar Framer + Frameship.
