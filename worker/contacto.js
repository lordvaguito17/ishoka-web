// POST /api/contacto · formulario de contacto (estándar CENTRAL-web-formulario v1)
// Mismo camino que /api/muestras y /api/agenda: valida, verifica Turnstile y reenvía a n8n, que lo guarda en HubSpot.
// Si faltan secretos o n8n no responde, la página abre WhatsApp con el mensaje (no se pierde el prospecto).
import { EMPRESA, limpio, json, telefonoMX, origenDe, revisarEntrada, turnstileOk, metaDe, enviarN8n } from './comun.js';

export async function contacto(request, env) {
  const error = revisarEntrada(request, env);
  if (error) return error;

  let b;
  try { b = await request.json(); } catch { return json({ ok: false, error: 'json' }, 400); }
  if (limpio(b.sitio_web)) return json({ ok: true }); // trampa para bots

  const nombre = limpio(b.nombre, 120), texto = limpio(b.mensaje, 2000);
  const telefono = telefonoMX(b.telefono), correo = limpio(b.correo, 160).toLowerCase();
  if (!nombre || !texto || (!telefono && !correo)) return json({ ok: false, error: 'faltan_datos' }, 400);
  if (correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) return json({ ok: false, error: 'correo' }, 400);
  if (!b.acepta_privacidad) return json({ ok: false, error: 'aviso_privacidad' }, 400);

  if (!(await turnstileOk(request, env, b['cf-turnstile-response']))) return json({ ok: false, error: 'turnstile' }, 400);

  const ahora = new Date().toISOString();
  // Un teléfono que no es mexicano de 10 dígitos no se descarta: queda en el mensaje
  const otroTel = !telefono && limpio(b.telefono, 30);
  return enviarN8n(env, {
    version: 1,
    empresa: EMPRESA,
    formulario: `${EMPRESA}-web-contacto`,
    tipo_solicitud: 'contacto',
    nombre, telefono, correo,
    mensaje: otroTel ? `${texto} (Teléfono: ${otroTel})` : texto,
    fuente: origenDe(b.origen),
    consentimiento: { aviso_privacidad: true, respuesta_whatsapp: !!telefono, marketing_whatsapp: !!b.acepta_whatsapp, fecha: ahora },
    meta: metaDe(request, ahora),
  });
}
