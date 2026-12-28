// POST /api/muestras · kit de muestras (hasta 5 modelos/colores) con el formulario estándar CENTRAL-web-formulario v1
// Mismo contrato que /api/contacto: valida, verifica Turnstile y reenvía a n8n, que crea el contacto y el negocio en HubSpot
// (Empresa = ISHOKA, pipeline Proyectos, Fuente y UTM) y avisa al vendedor. Secretos del Worker (nunca en el código):
//   TURNSTILE_SECRET, N8N_WEBHOOK_URL, N8N_WEBHOOK_TOKEN
// Si falta alguno o n8n no responde, la página abre WhatsApp con la lista de muestras (no se pierde el prospecto).
import { porId, nombreMuestra, MAX_MUESTRAS, PRECIO_KIT } from '../src/data/muestras.js';
import { EMPRESA, PERFILES, limpio, json, telefonoMX, origenDe, revisarEntrada, turnstileOk, metaDe, enviarN8n } from './comun.js';

export async function muestras(request, env) {
  const error = revisarEntrada(request, env);
  if (error) return error;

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

  if (!(await turnstileOk(request, env, b['cf-turnstile-response']))) return json({ ok: false, error: 'turnstile' }, 400);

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
    consentimiento: { aviso_privacidad: true, respuesta_whatsapp: !!telefono, marketing_whatsapp: !!b.acepta_whatsapp, fecha: ahora },
    meta: metaDe(request, ahora),
  };

  return enviarN8n(env, prospecto);
}
