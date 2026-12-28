// POST /api/agenda · solicitud de cita en showroom o visita de medición (formulario estándar CENTRAL-web-formulario v1)
// n8n crea contacto y negocio en HubSpot (pipeline Proyectos), aparta el espacio en Google Calendar y avisa al vendedor.
// Si faltan secretos o n8n no responde, la página abre WhatsApp con la solicitud (no se pierde el prospecto).
import { porId, nombreMuestra, MAX_MUESTRAS } from '../src/data/muestras.js';
import { TIPOS, MOMENTOS, MUROS, INSTALACION, hoyMX } from '../src/data/agenda.js';
import { EMPRESA, PERFILES, limpio, json, telefonoMX, origenDe, revisarEntrada, turnstileOk, metaDe, enviarN8n } from './comun.js';

const uno = (lista, v) => (lista.includes(v) ? v : '');
const fecha = (v) => {
  const f = limpio(v, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(f) && !Number.isNaN(Date.parse(f)) && f > hoyMX() ? f : '';
};

export async function agenda(request, env) {
  const error = revisarEntrada(request, env);
  if (error) return error;

  let b;
  try { b = await request.json(); } catch { return json({ ok: false, error: 'json' }, 400); }
  if (limpio(b.sitio_web)) return json({ ok: true }); // trampa para bots

  const tipo = Object.hasOwn(TIPOS, b.tipo) ? b.tipo : '';
  const nombre = limpio(b.nombre, 120), telefono = telefonoMX(b.telefono), correo = limpio(b.correo, 160).toLowerCase();
  const perfil = uno(PERFILES, b.perfil), dia = fecha(b.fecha), momento = uno(MOMENTOS, b.momento), dia2 = fecha(b.fecha_alterna);
  if (!tipo || !nombre || !telefono || (tipo === 'visita' && !perfil) || !dia || !momento) return json({ ok: false, error: 'faltan_datos' }, 400);
  if (b.fecha_alterna && !dia2) return json({ ok: false, error: 'fecha' }, 400);
  if (correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) return json({ ok: false, error: 'correo' }, 400);
  if (!b.acepta_privacidad) return json({ ok: false, error: 'aviso_privacidad' }, 400);

  let visita = null, elegidas = [];
  if (tipo === 'visita') {
    const m2 = Number(b.m2);
    visita = { municipio: limpio(b.municipio, 80), m2, tipo_muro: uno(MUROS, b.muro), instalacion: uno(INSTALACION, b.instalacion) };
    if (!visita.municipio || !(m2 > 0 && m2 <= 100000) || !visita.tipo_muro || !visita.instalacion) return json({ ok: false, error: 'faltan_datos' }, 400);
    const ids = Array.isArray(b.muestras) ? [...new Set(b.muestras.map(String))] : [];
    elegidas = ids.map((id) => porId.get(id)).filter(Boolean);
    if (elegidas.length !== ids.length || elegidas.length > MAX_MUESTRAS) return json({ ok: false, error: 'muestras' }, 400);
  }
  if (!(await turnstileOk(request, env, b['cf-turnstile-response']))) return json({ ok: false, error: 'turnstile' }, 400);

  const proyecto = limpio(b.mensaje, 1000), ahora = new Date().toISOString();
  const detalle = visita ? ` ${visita.municipio}, ${visita.m2} m², muro: ${visita.tipo_muro}, instalación: ${visita.instalacion}. Muestras: ${elegidas.map(nombreMuestra).join('; ') || 'por definir'}.` : '';
  return enviarN8n(env, {
    version: 1,
    empresa: EMPRESA,
    formulario: `${EMPRESA}-web-agenda`,
    tipo_solicitud: tipo === 'visita' ? 'visita_sitio' : 'cita_showroom',
    nombre, telefono, correo, perfil,
    empresa_cliente: limpio(b.empresa_cliente, 120),
    mensaje: `Solicita ${TIPOS[tipo].pedir}: ${dia}, ${momento}${dia2 ? ` (o ${dia2})` : ''}.${detalle}${proyecto ? ' Proyecto: ' + proyecto : ''}`,
    producto: elegidas.map((m) => m.codigo || m.modelo).join(', '),
    muestras: elegidas.map((m) => ({ variante_shopify: m.id, modelo: m.modelo, color: m.color, codigo: m.codigo, material: m.material, url: `https://ishoka.mx/store/${m.slug}` })),
    cita: { tipo, estado: 'solicitada', fecha: dia, momento, fecha_alterna: dia2, zona_horaria: 'America/Monterrey' },
    visita,
    proyecto,
    fuente: origenDe(b.origen),
    consentimiento: { aviso_privacidad: true, respuesta_whatsapp: !!telefono, marketing_whatsapp: !!b.acepta_whatsapp, fecha: ahora },
    meta: metaDe(request, ahora),
  });
}
