// Carrito con Shopify Storefront API (sin dependencias).
import { wa } from '../data/site.js';
import { medir } from './medir.js';
const DOMAIN = import.meta.env.PUBLIC_SHOPIFY_DOMAIN;
const TOKEN = import.meta.env.PUBLIC_SHOPIFY_STOREFRONT_TOKEN;
const VERSION = import.meta.env.PUBLIC_SHOPIFY_API_VERSION || '2026-07';
const KEY = 'ishoka_cart_id';
const CODE = 'ishoka_codigo'; // código del 10% que recibió al suscribirse; se manda al pago de Shopify
const codes = () => (localStorage.getItem(CODE) ? [localStorage.getItem(CODE)] : []);
const fmt = (a) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: a?.currencyCode || 'MXN' }).format(Number(a?.amount || 0));
const $ = (s) => document.querySelector(s);

const CART = `id checkoutUrl totalQuantity cost { subtotalAmount { amount currencyCode } }
  lines(first: 100) { nodes { id quantity cost { totalAmount { amount currencyCode } }
    merchandise { ... on ProductVariant { id title image { url } product { title handle } } } } }`;

async function gql(query, variables) {
  if (!DOMAIN || !TOKEN) throw new Error('Shopify no está configurado (PUBLIC_SHOPIFY_DOMAIN / PUBLIC_SHOPIFY_STOREFRONT_TOKEN).');
  const r = await fetch(`https://${DOMAIN}/api/${VERSION}/graphql.json`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Shopify-Storefront-Access-Token': TOKEN },
    body: JSON.stringify({ query, variables }),
  });
  const j = await r.json();
  if (j.errors) throw new Error(j.errors.map((e) => e.message).join('; '));
  return j.data;
}
const gid = (id) => (String(id).startsWith('gid://') ? id : `gid://shopify/ProductVariant/${id}`);

async function getCart() {
  const id = localStorage.getItem(KEY);
  if (!id) return null;
  const d = await gql(`query($id: ID!) { cart(id: $id) { ${CART} } }`, { id });
  if (!d.cart) localStorage.removeItem(KEY);
  return d.cart;
}
async function add(variantId, quantity) {
  const lines = [{ merchandiseId: gid(variantId), quantity }];
  const id = localStorage.getItem(KEY);
  let cart;
  if (id) {
    const d = await gql(`mutation($id: ID!, $lines: [CartLineInput!]!) { cartLinesAdd(cartId: $id, lines: $lines) { cart { ${CART} } userErrors { message } } }`, { id, lines });
    cart = d.cartLinesAdd.cart;
  }
  if (!cart) {
    const d = await gql(`mutation($lines: [CartLineInput!]!, $codes: [String!]) { cartCreate(input: { lines: $lines, discountCodes: $codes }) { cart { ${CART} } userErrors { message } } }`, { lines, codes: codes() });
    cart = d.cartCreate.cart;
    if (cart) localStorage.setItem(KEY, cart.id);
  }
  return cart;
}
async function applyCode(codigo) {
  localStorage.setItem(CODE, codigo);
  const id = localStorage.getItem(KEY);
  if (!id) return;
  await gql(`mutation($id: ID!, $codes: [String!]!) { cartDiscountCodesUpdate(cartId: $id, discountCodes: $codes) { userErrors { message } } }`, { id, codes: [codigo] });
}
async function remove(lineId) {
  const d = await gql(`mutation($id: ID!, $ids: [ID!]!) { cartLinesRemove(cartId: $id, lineIds: $ids) { cart { ${CART} } } }`, { id: localStorage.getItem(KEY), ids: [lineId] });
  return d.cartLinesRemove.cart;
}

async function update(lineId, quantity) {
  const d = await gql(`mutation($id: ID!, $lines: [CartLineUpdateInput!]!) { cartLinesUpdate(cartId: $id, lines: $lines) { cart { ${CART} } } }`, { id: localStorage.getItem(KEY), lines: [{ id: lineId, quantity }] });
  return d.cartLinesUpdate.cart;
}
const ic = (d) => `<svg class="ico" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round"><circle cx="8" cy="8" r="7.25"/><path d="${d}"/></svg>`;
// Lo que se manda a la medición: el producto de la ficha abierta, o todo el carrito
const compra = (q) => { const p = JSON.parse($('[data-producto]').dataset.producto); return { currency: 'MXN', value: p.price * q, items: [{ ...p, quantity: q }] }; };
let enCarrito = {};
function render(cart) {
  const lines = cart?.lines?.nodes || [];
  enCarrito = { currency: 'MXN', value: Number(cart?.cost?.subtotalAmount?.amount || 0), items: lines.map((l) => ({ item_id: l.merchandise.product.handle, item_name: l.merchandise.product.title, price: l.cost.totalAmount.amount / l.quantity, quantity: l.quantity })) };
  document.querySelectorAll('[data-cart-count]').forEach((e) => (e.textContent = cart?.totalQuantity || 0));
  $('[data-cart-lines]').innerHTML = lines.map((l) => `
    <li><img src="${l.merchandise.image?.url ? l.merchandise.image.url + '&width=120' : ''}" alt="" />
      <div class="ln"><a href="/store/${l.merchandise.product.handle}">${l.merchandise.product.title}</a><span>${l.merchandise.title === 'Default Title' ? '' : l.merchandise.title}</span></div>
      <div class="lq"><span class="stepper"><button data-line="${l.id}" data-q="${l.quantity - 1}" aria-label="Menos">${ic('M5.5 8h5')}</button><span>${l.quantity}</span><button data-line="${l.id}" data-q="${l.quantity + 1}" aria-label="Más">${ic('M8 5.5v5M5.5 8h5')}</button></span>
      <span class="lp">${fmt(l.cost.totalAmount)} <button data-remove="${l.id}" aria-label="Quitar">${ic('M6 6l4 4M10 6l-4 4')}</button></span></div></li>`).join('');
  $('[data-cart-empty]').hidden = lines.length > 0;
  $('[data-cart-subtotal]').textContent = fmt(cart?.cost?.subtotalAmount);
  const co = $('[data-cart-checkout]');
  co.href = cart?.checkoutUrl || '#';
  co.classList.toggle('disabled', !lines.length);
}
const open = () => window.__openDrawer?.($('[data-cart-drawer]'));

document.addEventListener('click', async (e) => {
  const t = e.target.closest('[data-cart-open],[data-remove],[data-line],[data-add-to-cart],[data-buy-now],[data-cart-checkout]');
  if (!t) return;
  try {
    if (t.matches('[data-cart-open]')) open();
    if (t.matches('[data-cart-checkout]') && t.classList.contains('disabled')) e.preventDefault();
    else if (t.matches('[data-cart-checkout]')) medir('begin_checkout', enCarrito);
    if (t.matches('[data-remove]')) render(await remove(t.dataset.remove));
    if (t.matches('[data-line]')) { const q = Number(t.dataset.q); render(q < 1 ? await remove(t.dataset.line) : await update(t.dataset.line, q)); }
    if (t.matches('[data-buy-now]')) {
      // Compra directa: carrito nuevo solo con este producto y directo al pago de Shopify
      const q = Number(document.querySelector('[data-qty]')?.value || 1);
      const label = t.innerHTML; t.disabled = true; t.textContent = 'Abriendo pago…';
      const d = await gql(`mutation($lines: [CartLineInput!]!, $codes: [String!]) { cartCreate(input: { lines: $lines, discountCodes: $codes }) { cart { checkoutUrl } userErrors { message } } }`, { lines: [{ merchandiseId: gid(t.dataset.variant), quantity: q }], codes: codes() }).catch((err) => { t.disabled = false; t.innerHTML = label; throw err; });
      const u = d.cartCreate.cart?.checkoutUrl;
      if (!u) throw new Error(d.cartCreate.userErrors?.map((x) => x.message).join('; ') || 'sin checkout');
      medir('begin_checkout', compra(q));
      location.href = u; return;
    }
    if (t.matches('[data-add-to-cart]')) {
      const q = Number(document.querySelector('[data-qty]')?.value || 1);
      t.disabled = true; const label = t.innerHTML; t.textContent = 'Agregando…';
      try { render(await add(t.dataset.variant, q)); medir('add_to_cart', compra(q)); open(); } finally { t.disabled = false; t.innerHTML = label; }
    }
  } catch (err) { console.error(err); alert('No se pudo actualizar el carrito. Intenta de nuevo.'); }
});
// 10% de descuento: el correo se guarda en HubSpot (/api/suscripcion). Solo da las gracias si de verdad se guardó.
document.querySelector('[data-newsletter]')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target, msg = document.querySelector('[data-newsletter-msg]'), btn = form.querySelector('button');
  const datos = Object.fromEntries(new FormData(form));
  btn.disabled = true;
  // La página de origen lleva los UTM con los que llegó, aunque se haya suscrito en otra página
  const pagina = new URL(location.href), u = window.Origen?.datos().ultimo || {};
  ['utm_source', 'utm_medium', 'utm_campaign'].forEach((k) => u[k] && pagina.searchParams.set(k, u[k]));
  try {
    const r = await fetch('/api/suscripcion', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...datos, pagina: pagina.href }) });
    if (!r.ok) throw new Error(r.status);
    const { codigo } = await r.json();
    form.hidden = true;
    medir('suscripcion');
    if (codigo) {
      const c = Object.assign(document.createElement('strong'), { className: 'codigo', textContent: codigo });
      msg.replaceChildren('¡Gracias! Tu código de 10% es ', c, '. Se aplica solo al pagar tu primera compra.');
      applyCode(codigo).catch(console.error);
    } else msg.textContent = '¡Gracias! Ya quedó registrado tu correo.';
  } catch {
    const a = Object.assign(document.createElement('a'), { href: wa(`Hola, quiero mi 10% de descuento. Mi correo es ${datos.correo}`), rel: 'noopener', textContent: 'Pídelo por WhatsApp' });
    msg.replaceChildren('No pudimos guardar tu correo. ', a);
  } finally { btn.disabled = false; msg.hidden = false; }
});
getCart().then(render).catch(() => render(null));
