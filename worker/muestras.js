// POST /api/muestras · kit de muestras (hasta 5 modelos/colores) con el formulario estándar CENTRAL-web-formulario v1
// Mismo contrato que /api/contacto: valida, verifica Turnstile y reenvía a n8n, que crea el contacto y el negocio en HubSpot
// (Empresa = ISHOKA, pipeline Proyectos, Fuente y UTM) y avisa al vendedor. Secretos del Worker (nunca en el código):
//   TURNSTILE_SECRET, N8N_WEBHOOK_URL, N8N_WEBHOOK_TOKEN
// Si falta alguno o n8n no responde, la página abre WhatsApp con la lista de muestras (no se pierde el prospecto).
import { porId, nombreMuestra, MAX_MUESTRAS, PRECIO_KIT } from '../src/data/muestras.js';

const EMPRESA = 'ISHOKA';
const PERFILES = ['Arquitecto o interiorista', 'Constructora o desarrolladora', 'Contratista o instalador', 'Dueño de casa o local', 'Distribuidor'];
const limpio = (v, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

function telefonoMX(v) {
  const d = limpio(v, 30).replace(/\D/g, '');
  if (d.length === 10) return '+52' + d;
  if (d.length === 12 && d.startsWith('52')) return '+' + d;
  if (d.length === 13 && d.startsWith('521')) return '+52' + d.slice(3);
  return '';
}

function origenDe(o) {
  const u = (o && o.ultimo) || {}, p = (o && o.primero) || {};
  const pick = (x) => ({
    canal: limpio(x.canal, 60), medio: limpio(x.medio, 60),
    utm_source: limpio(x.utm_source, 150), utm_medium: limpio(x.utm_medium, 150), utm_campaign: limpio(x.utm_campaign, 150),
    utm_content: limpio(x.utm_content, 150), utm_term: limpio(x.utm_term, 150),
    gclid: limpio(x.gclid, 200), fbclid: limpio(x.fbclid, 300), ttclid: limpio(x.ttclid, 200),
    referrer: limpio(x.referrer, 300), landing: limpio(x.landing, 200), fecha: limpio(x.fecha, 40),
  });
  return { ultimo: pick(u), primero: pick(p), pagina: limpio(o && o.pagina, 200) };
}

export async function muestras(request, env) {
  if (request.method !== 'POST') return json({ ok: false, error: 'metodo' }, 405);
  const origin = request.headers.get('origin');
  if (origin && !/^https:\/\/(www\.)?ishoka\.mx$/.test(origin) && !origin.includes('localhost')) return json({ ok: false, error: 'origen' }, 403);
  if (!env.TURNSTILE_SECRET || !env.N8N_WEBHOOK_URL || !env.N8N_WEBHOOK_TOKEN) return json({ ok: false, error: 'no_configurado' }, 503);

  let b;
  try { b = await request.json(); } catch { return json({ ok: false, error: 'json' }, 400); }
  if (limpio(b.sitio_web)) return json({ ok: true }); // trampa para bots

  const ids = Array.isArray(b.muestras) ? [...new Set(b.muestras.map(String))] : [];
  const elegidas = ids.map((id) => porId.get(id)).filter(Boolean);
  if (!elegidas.length || elegidas.length !== ids.length || elegidas.length > MAX_MUESTRAS) return json({ ok: false, error: 'muestras' }, 400);

  const nombre = limpio(b.nombre, 120), telefono = telefonoMX(b.telefono), correo = limpio(b.correo, 160).toLowerCase();
  const ciudad = limpio(b.ciudad, 80), cp = limpio(b.cp, 5), perfil = PERFILES.includes(b.perfil) ? b.perfil : '';
  if (!nombre || !telefono || !ciudad || !/^\d{5}$/.test(cp) || !perfil) return json({ ok: false, error: 'faltan_datos' }, 400);
  if (correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) return json({ ok: false, error: 'correo' }, 400);
  if (!b.acepta_privacidad) return json({ ok: false, error: 'aviso_privacidad' }, 400);

  const ip = request.headers.get('cf-connecting-ip') || '';
  const ts = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: limpio(b['cf-turnstile-response'], 4096), remoteip: ip }),
  }).then((r) => r.json()).catch(() => ({ success: false }));
  if (!ts.success) return json({ ok: false, error: 'turnstile' }, 400);

  const proyecto = limpio(b.mensaje, 1000);
  const ahora = new Date().toISOString();
  const prospecto = {
    version: 1,
    empresa: EMPRESA,
    formulario: `${EMPRESA}-web-muestras`,
    tipo_solicitud: 'muestras',
    nombre, telefono, correo,
    empresa_cliente: limpio(b.empresa_cliente, 120),
    perfil,
    mensaje: `Kit de muestras $${PRECIO_KIT} (${elegidas.length}): ${elegidas.map(nombreMuestra).join('; ')}. Envío a ${ciudad}, C.P. ${cp}.${proyecto ? ' Proyecto: ' + proyecto : ''}`,
    producto: elegidas.map((m) => m.codigo || m.modelo).join(', '),
    muestras: elegidas.map((m) => ({ variante_shopify: m.id, modelo: m.modelo, color: m.color, codigo: m.codigo, material: m.material, url: `https://ishoka.mx/store/${m.slug}` })),
    precio_kit: { monto: PRECIO_KIT, moneda: 'MXN', iva_incluido: true, envio_incluido: true, reembolsable_en_primera_compra: true },
    envio: { ciudad, cp },
    proyecto,
    fuente: origenDe(b.origen),
    consentimiento: { aviso_privacidad: true, marketing_whatsapp: !!b.acepta_whatsapp, fecha: ahora },
    meta: { recibido: ahora, sitio: new URL(request.url).hostname, pais: request.cf?.country || '', ciudad: request.cf?.city || '', user_agent: limpio(request.headers.get('user-agent'), 300) },
  };

  const r = await fetch(env.N8N_WEBHOOK_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-origen-token': env.N8N_WEBHOOK_TOKEN },
    body: JSON.stringify(prospecto),
  }).catch(() => null);
  if (!r || !r.ok) return json({ ok: false, error: 'n8n' }, 502);
  return json({ ok: true });
}
