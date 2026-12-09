// Carrito con Shopify Storefront API (sin dependencias).
const DOMAIN = import.meta.env.PUBLIC_SHOPIFY_DOMAIN;
const TOKEN = import.meta.env.PUBLIC_SHOPIFY_STOREFRONT_TOKEN;
const VERSION = import.meta.env.PUBLIC_SHOPIFY_API_VERSION || '2026-07';
const KEY = 'ishoka_cart_id';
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
    const d = await gql(`mutation($lines: [CartLineInput!]!) { cartCreate(input: { lines: $lines }) { cart { ${CART} } userErrors { message } } }`, { lines });
    cart = d.cartCreate.cart;
    if (cart) localStorage.setItem(KEY, cart.id);
  }
  return cart;
}
async function remove(lineId) {
  const d = await gql(`mutation($id: ID!, $ids: [ID!]!) { cartLinesRemove(cartId: $id, lineIds: $ids) { cart { ${CART} } } }`, { id: localStorage.getItem(KEY), ids: [lineId] });
  return d.cartLinesRemove.cart;
}

function render(cart) {
  const lines = cart?.lines?.nodes || [];
  document.querySelectorAll('[data-cart-count]').forEach((e) => (e.textContent = cart?.totalQuantity || 0));
  $('[data-cart-lines]').innerHTML = lines.map((l) => `
    <li><img src="${l.merchandise.image?.url || ''}&width=128" alt="" />
      <div><a href="/store/${l.merchandise.product.handle}">${l.merchandise.product.title}</a><br><span class="small">${l.quantity} × ${fmt({ amount: l.cost.totalAmount.amount / l.quantity, currencyCode: l.cost.totalAmount.currencyCode })}</span></div>
      <button data-remove="${l.id}" aria-label="Quitar">Quitar</button></li>`).join('');
  $('[data-cart-empty]').hidden = lines.length > 0;
  $('[data-cart-subtotal]').textContent = fmt(cart?.cost?.subtotalAmount);
  const co = $('[data-cart-checkout]');
  co.href = cart?.checkoutUrl || '#';
  co.toggleAttribute('disabled', !lines.length);
}
const open = () => ($('[data-cart-drawer]').hidden = false);
const close = () => ($('[data-cart-drawer]').hidden = true);

document.addEventListener('click', async (e) => {
  const t = e.target.closest('[data-cart-open],[data-cart-close],[data-remove],[data-add-to-cart],[data-cart-checkout]');
  if (!t) return;
  if (t.matches('[data-cart-open]')) open();
  if (t.matches('[data-cart-close]')) close();
  if (t.matches('[data-cart-checkout]') && t.hasAttribute('disabled')) e.preventDefault();
  if (t.matches('[data-remove]')) render(await remove(t.dataset.remove));
  if (t.matches('[data-add-to-cart]')) {
    const q = Number(document.querySelector('[data-qty]')?.value || 1);
    t.disabled = true; const label = t.textContent; t.textContent = 'Agregando…';
    try { render(await add(t.dataset.variant, q)); open(); }
    catch (err) { alert('No se pudo agregar al carrito. ' + err.message); }
    finally { t.disabled = false; t.textContent = label; }
  }
});
document.addEventListener('keydown', (e) => e.key === 'Escape' && close());
document.querySelector('[data-newsletter]')?.addEventListener('submit', (e) => {
  e.preventDefault(); // TODO: conectar a Shopify Customer (newsletter) o servicio de email
  e.target.hidden = true; document.querySelector('[data-newsletter-msg]').hidden = false;
});
getCart().then(render).catch(() => render(null));
