// Medición: Google Analytics 4 y píxel de Meta. Los identificadores están en src/data/medicion.js.
// medir('evento', datos) registra una acción en las dos herramientas. Nunca mandar nombre, correo, teléfono ni mensajes.
// Solo mide en ishoka.mx (no en vistas previas) y respeta a quien la apagó en /privacy-policy o en su navegador.
import { GA4_ID, META_PIXEL_ID } from '../data/medicion.js';

const APAGADA = 'ishoka_sin_medicion';
const apagada = () => { try { return localStorage.getItem(APAGADA) === '1'; } catch { return false; } };
const activa = location.hostname === 'ishoka.mx' && !navigator.globalPrivacyControl && !apagada();

// Evento del sitio → evento estándar de Meta (los que no están aquí van solo a Analytics)
const META = {
  solicitud_muestras: 'Lead', solicitud_cita: 'Schedule', solicitud_contacto: 'Lead', suscripcion: 'CompleteRegistration', clic_whatsapp: 'Contact', clic_telefono: 'Contact', clic_correo: 'Contact',
  view_item: 'ViewContent', add_to_cart: 'AddToCart', begin_checkout: 'InitiateCheckout',
};

export function medir(evento, datos = {}) {
  if (!activa) return;
  if (GA4_ID) window.gtag('event', evento, datos);
  if (META_PIXEL_ID && META[evento]) {
    const { items, value, currency } = datos;
    window.fbq('track', META[evento], {
      ...(items ? { content_type: 'product', content_ids: items.map((i) => i.item_id), content_name: items[0]?.item_name } : { content_name: datos.motivo || evento }),
      ...(value ? { value, currency } : {}),
    });
  }
}
// Los formularios de /muestras y /agenda son scripts en línea y la usan desde aquí
window.medir = medir;

const cargar = (src) => document.head.append(Object.assign(document.createElement('script'), { src, async: true }));

function iniciar() {
  if (GA4_ID) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA4_ID);
  }
  if (META_PIXEL_ID) {
    const f = (window.fbq = window._fbq = function () { f.callMethod ? f.callMethod.apply(f, arguments) : f.queue.push(arguments); });
    Object.assign(f, { push: f, loaded: true, version: '2.0', queue: [] });
    f('set', 'autoConfig', false, META_PIXEL_ID); // sin eventos automáticos: leen botones y formularios
    f('init', META_PIXEL_ID);
    f('track', 'PageView');
  }
  // Las librerías se bajan al terminar la página para no frenarla; lo ocurrido antes queda en la fila
  const bajar = () => {
    if (GA4_ID) cargar(`https://www.googletagmanager.com/gtag/js?id=${GA4_ID}`);
    if (META_PIXEL_ID) cargar('https://connect.facebook.net/en_US/fbevents.js');
  };
  if (document.readyState === 'complete') bajar(); else addEventListener('load', bajar, { once: true });

  const ficha = document.querySelector('[data-producto]');
  if (ficha) { const p = JSON.parse(ficha.dataset.producto); medir('view_item', { currency: 'MXN', value: p.price, items: [p] }); }
}
if (activa) {
  // El navegador prepara páginas antes de abrirlas: solo cuentan cuando la persona de verdad entra
  if (document.prerendering) document.addEventListener('prerenderingchange', iniciar, { once: true }); else iniciar();
}

document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href]');
  if (!a) return;
  if (a.hostname === 'wa.me') medir('clic_whatsapp', { motivo: a.dataset.motivo || 'general' });
  else if (a.protocol === 'tel:') medir('clic_telefono');
  else if (a.protocol === 'mailto:') medir('clic_correo');
  else if (a.hasAttribute('download')) medir('descarga_ficha', { archivo: a.pathname.split('/').pop() });
});

// Botón de /privacy-policy para apagar o encender la medición en este navegador
const boton = document.querySelector('[data-medicion]');
if (boton) {
  const pintar = () => (boton.textContent = apagada() ? 'Activar la medición' : 'Desactivar la medición');
  boton.addEventListener('click', () => { apagada() ? localStorage.removeItem(APAGADA) : localStorage.setItem(APAGADA, '1'); location.reload(); });
  pintar(); boton.hidden = false;
}
