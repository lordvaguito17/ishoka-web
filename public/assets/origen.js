/*
 * origen.js · CENTRAL-web-origen v1.1
 * Guarda de dónde llegó cada visita (UTM, clic de anuncio o sitio de procedencia)
 * y lo pega a los enlaces de WhatsApp y a los formularios del sitio.
 *
 * Uso (cualquier sitio estático):
 *   <script src="/assets/origen.js" data-empresa="MSR" defer></script>
 *
 * - Enlaces wa.me: al hacer clic se agrega al final del mensaje "(Ref: canal · página)".
 *   Se puede desactivar por enlace con data-origen="no".
 * - Formularios con data-origen: se llenan (o se crean) campos ocultos con el origen.
 * - window.Origen.datos() devuelve el objeto completo (primer y último contacto).
 * No usa cookies ni manda nada a terceros: todo queda en el navegador hasta que el
 * visitante envía un formulario o abre WhatsApp.
 */
(function () {
  'use strict';
  var script = document.currentScript;
  var EMPRESA = (script && script.dataset.empresa) || '';
  var K_PRIMERO = 'origen_primero', K_ULTIMO = 'origen_ultimo';
  var DIAS_PRIMERO = 90;
  var PARAMS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'gclid', 'gbraid', 'wbraid', 'fbclid', 'ttclid'];

  // Sitios de procedencia conocidos → canal
  var REFERERS = [
    [/(^|\.)instagram\.com$/, 'instagram'],
    [/(^|\.)(facebook\.com|fb\.com|fb\.me)$/, 'facebook'],
    [/(^|\.)(tiktok\.com)$/, 'tiktok'],
    [/(^|\.)(wa\.me|whatsapp\.com|wl\.co)$/, 'whatsapp'],
    [/(^|\.)(youtube\.com|youtu\.be)$/, 'youtube'],
    [/(^|\.)(linkedin\.com|lnkd\.in)$/, 'linkedin'],
    [/(^|\.)(t\.co|x\.com|twitter\.com)$/, 'x'],
    [/(^|\.)(chatgpt\.com|openai\.com)$/, 'chatgpt'],
    [/(^|\.)(perplexity\.ai)$/, 'perplexity'],
    [/(^|\.)(gemini\.google\.com)$/, 'gemini'],
    [/(^|\.)(claude\.ai)$/, 'claude'],
    [/(^|\.)(copilot\.microsoft\.com)$/, 'copilot'],
    [/(^|\.)google\.[a-z.]+$/, 'google'],
    [/(^|\.)bing\.com$/, 'bing'],
    [/(^|\.)(duckduckgo\.com)$/, 'duckduckgo'],
    [/(^|\.)(mercadolibre\.com\.mx)$/, 'mercadolibre']
  ];
  var BUSCADORES = { google: 1, bing: 1, duckduckgo: 1 };
  var IA = { chatgpt: 1, perplexity: 1, gemini: 1, claude: 1, copilot: 1 };

  function leer(k, store) { try { return JSON.parse(store.getItem(k) || 'null'); } catch (e) { return null; } }
  function guardar(k, v, store) { try { store.setItem(k, JSON.stringify(v)); } catch (e) {} }

  function canalDe(o) {
    if (o.utm_source) return o.utm_source.toLowerCase();
    if (o.gclid || o.gbraid || o.wbraid) return 'google';
    if (o.fbclid) return 'facebook';
    if (o.ttclid) return 'tiktok';
    if (o.referrer_host) {
      for (var i = 0; i < REFERERS.length; i++) if (REFERERS[i][0].test(o.referrer_host)) return REFERERS[i][1];
      return o.referrer_host.replace(/^www\./, '');
    }
    return 'directo';
  }
  function medioDe(o, canal) {
    if (o.utm_medium) return o.utm_medium.toLowerCase();
    if (o.gclid || o.gbraid || o.wbraid || o.ttclid) return 'pagado';
    if (BUSCADORES[canal]) return 'organico';
    if (IA[canal]) return 'ia';
    if (canal === 'directo') return '';
    return o.referrer_host ? 'referido' : '';
  }

  // 1. Lo que trae esta visita
  var url = new URL(location.href);
  var visita = { landing: location.pathname, fecha: new Date().toISOString() };
  var trae = false;
  PARAMS.forEach(function (p) { var v = url.searchParams.get(p); if (v) { visita[p] = v.slice(0, 150); trae = true; } });
  var ref = '';
  try { ref = document.referrer ? new URL(document.referrer).hostname : ''; } catch (e) {}
  var externo = ref && ref !== location.hostname && ref.replace(/^www\./, '') !== location.hostname.replace(/^www\./, '');
  if (externo) { visita.referrer = document.referrer.slice(0, 300); visita.referrer_host = ref; trae = true; }
  visita.canal = canalDe(visita);
  visita.medio = medioDe(visita, visita.canal);

  // 2. Último contacto (esta sesión): se reemplaza solo si la visita trae origen nuevo
  var ultimo = leer(K_ULTIMO, sessionStorage);
  if (trae || !ultimo) { ultimo = visita; guardar(K_ULTIMO, ultimo, sessionStorage); }

  // 3. Primer contacto (90 días en este navegador)
  var primero = leer(K_PRIMERO, localStorage);
  var vencido = primero && (Date.now() - Date.parse(primero.fecha)) > DIAS_PRIMERO * 864e5;
  if (!primero || vencido) { primero = visita; guardar(K_PRIMERO, primero, localStorage); }

  function datos() {
    return { empresa: EMPRESA, pagina: location.pathname, ultimo: ultimo, primero: primero };
  }

  // Etiqueta corta para el mensaje de WhatsApp: "ig-bio · /contacto"
  var CORTO = { instagram: 'ig', facebook: 'fb', tiktok: 'tt', whatsapp: 'wa', google: 'google', directo: 'directo' };
  function etiqueta() {
    var o = ultimo, c = CORTO[o.canal] || o.canal;
    var camp = (o.utm_campaign || '').toLowerCase();
    // de "msr-ig-bio" se queda "ig-bio"
    var partes = camp.split('-');
    var detalle = camp ? (partes.length > 2 ? partes.slice(1).join('-') : camp) : (o.medio && o.medio !== 'referido' ? c + '-' + o.medio : c);
    return detalle + ' · ' + (location.pathname || '/');
  }

  // 4. WhatsApp: agregar la referencia al mensaje al hacer clic
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="wa.me/"], a[href*="api.whatsapp.com/send"]');
    if (!a || a.dataset.origen === 'no') return;
    try {
      var u = new URL(a.href);
      var txt = u.searchParams.get('text') || '';
      txt = txt.replace(/\s*\(Ref: [^)]*\)\s*$/, '');
      u.searchParams.set('text', (txt ? txt + '\n\n' : '') + '(Ref: ' + etiqueta() + ')');
      // espacios como %20: no todas las versiones de WhatsApp leen "+" como espacio
      u.search = u.search.replace(/\+/g, '%20');
      a.href = u.toString();
    } catch (err) {}
  }, true);

  // 5. Formularios con data-origen: campos ocultos
  var CAMPOS = {
    origen_canal: function () { return ultimo.canal; },
    origen_medio: function () { return ultimo.medio || ''; },
    utm_source: function () { return ultimo.utm_source || ''; },
    utm_medium: function () { return ultimo.utm_medium || ''; },
    utm_campaign: function () { return ultimo.utm_campaign || ''; },
    utm_content: function () { return ultimo.utm_content || ''; },
    utm_term: function () { return ultimo.utm_term || ''; },
    referrer: function () { return ultimo.referrer || ''; },
    landing: function () { return ultimo.landing || ''; },
    pagina: function () { return location.pathname; },
    primer_canal: function () { return primero.canal; },
    primer_campaign: function () { return primero.utm_campaign || ''; },
    primer_fecha: function () { return primero.fecha; }
  };
  function llenar(form) {
    Object.keys(CAMPOS).forEach(function (n) {
      var el = form.querySelector('input[name="' + n + '"]');
      if (!el) { el = document.createElement('input'); el.type = 'hidden'; el.name = n; form.appendChild(el); }
      el.value = CAMPOS[n]();
    });
  }
  function init() { document.querySelectorAll('form[data-origen]').forEach(llenar); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  window.Origen = { datos: datos, etiqueta: etiqueta, llenar: llenar };
})();
