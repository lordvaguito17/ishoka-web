// POST /api/contacto · formulario estándar CENTRAL-web-formulario v1
// Valida, verifica Turnstile y reenvía el prospecto a n8n (que lo crea en HubSpot, avisa al vendedor
// y dispara la respuesta automática). Secretos en el Worker (wrangler secret put …), nunca en el código:
//   TURNSTILE_SECRET   llave secreta de Cloudflare Turnstile
//   N8N_WEBHOOK_URL    webhook de n8n, p. ej. https://n8n.<dominio>/webhook/web-formulario
//   N8N_WEBHOOK_TOKEN  token compartido; n8n lo revisa en el encabezado X-Origen-Token
// Si falta alguno, responde 503 y la página abre WhatsApp con el mensaje (no se pierde el prospecto).

const EMPRESA = 'ISHOKA';
const limpio = (v, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

function telefonoMX(v) {
  const d = limpio(v, 30).replace(/\D/g, '');
  if (d.length === 10) return '+52' + d;
  if (d.length === 12 && d.startsWith('52')) return '+' + d;
  if (d.length === 13 && d.startsWith('521')) return '+52' + d.slice(3);
  return d ? '+' + d : '';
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

export async function contacto(request, env) {
  if (request.method !== 'POST') return json({ ok: false, error: 'metodo' }, 405);
  const origin = request.headers.get('origin');
  if (origin && !/^https:\/\/(www\.)?ishoka\.mx$/.test(origin) && !origin.includes('localhost')) return json({ ok: false, error: 'origen' }, 403);
  if (!env.TURNSTILE_SECRET || !env.N8N_WEBHOOK_URL || !env.N8N_WEBHOOK_TOKEN) return json({ ok: false, error: 'no_configurado' }, 503);

  let b;
  try { b = await request.json(); } catch { return json({ ok: false, error: 'json' }, 400); }
  if (limpio(b.sitio_web)) return json({ ok: true }); // trampa para bots: se descarta sin avisar

  const nombre = limpio(b.nombre, 120), mensaje = limpio(b.mensaje, 2000);
  const telefono = telefonoMX(b.telefono), correo = limpio(b.correo, 160).toLowerCase();
  if (!nombre || !mensaje || (!telefono && !correo)) return json({ ok: false, error: 'faltan_datos' }, 400);
  if (correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) return json({ ok: false, error: 'correo' }, 400);
  if (!b.acepta_privacidad) return json({ ok: false, error: 'aviso_privacidad' }, 400);

  const ip = request.headers.get('cf-connecting-ip') || '';
  const ts = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: limpio(b['cf-turnstile-response'], 4096), remoteip: ip }),
  }).then((r) => r.json()).catch(() => ({ success: false }));
  if (!ts.success) return json({ ok: false, error: 'turnstile' }, 400);

  const ahora = new Date().toISOString();
  const prospecto = {
    version: 1,
    empresa: EMPRESA,
    formulario: limpio(b.formulario, 80) || `${EMPRESA}-web-contacto`,
    nombre, telefono, correo, mensaje,
    producto: limpio(b.producto, 200),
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
