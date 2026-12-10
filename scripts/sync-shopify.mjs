// Actualiza precios y disponibilidad de src/data/products.json desde Shopify (Storefront API).
// Uso: node --env-file=.env.production scripts/sync-shopify.mjs
import fs from 'node:fs';
const { PUBLIC_SHOPIFY_DOMAIN: D, PUBLIC_SHOPIFY_STOREFRONT_TOKEN: T, PUBLIC_SHOPIFY_API_VERSION: V = '2026-07' } = process.env;
const f = new URL('../src/data/products.json', import.meta.url);
const products = JSON.parse(fs.readFileSync(f, 'utf8'));
const q = `query($ids:[ID!]!){ nodes(ids:$ids){ ... on Product { id variants(first:50){ nodes { id title availableForSale price { amount } } } } } }`;
const ids = products.map((p) => `gid://shopify/Product/${String(p.shopify.productId).replace(/\D/g, '')}`);
let changed = 0;
for (let i = 0; i < ids.length; i += 50) {
  const r = await fetch(`https://${D}/api/${V}/graphql.json`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Shopify-Storefront-Access-Token': T }, body: JSON.stringify({ query: q, variables: { ids: ids.slice(i, i + 50) } }) });
  const { data, errors } = await r.json();
  if (errors) throw new Error(JSON.stringify(errors));
  for (const n of data.nodes.filter(Boolean)) {
    const p = products.find((x) => `gid://shopify/Product/${String(x.shopify.productId).replace(/\D/g, '')}` === n.id);
    for (const v of n.variants.nodes) {
      const pv = p.shopify.variants.find((x) => String(v.id).endsWith('/' + String(x.id).replace(/\D/g, '')));
      if (!pv) continue;
      const price = Number(v.price.amount).toFixed(2);
      if (pv.price !== price || pv.available !== v.availableForSale) { changed++; console.log(p.slug, v.title, pv.price, '->', price); }
      pv.price = price; pv.available = v.availableForSale;
    }
    p.price = Number(p.shopify.variants[0].price);
  }
}
fs.writeFileSync(f, JSON.stringify(products, null, 1) + '\n');
console.log('variantes actualizadas:', changed);
