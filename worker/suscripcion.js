// POST /api/suscripcion · formulario "10% de descuento" del pie de página
// Manda el correo directo a un formulario de HubSpot (Forms API: no lleva llaves secretas), sin pasar por n8n.
// La página de origen va en pageName y NO en pageUri: mientras ishoka.mx no esté dado de alta como dominio del sitio
// en HubSpot, un envío con pageUri responde 200 pero cae en spam ("Unregistered Site Domain") y no crea el contacto.
import { limpio, json, origenValido } from './comun.js';

const PORTAL = '52458220';
// Código de Shopify: 10% en todo el pedido, un uso por cliente. Solo se entrega cuando el correo quedó guardado.
const CODIGO = 'BIENVENIDA10';
const TEXTO = 'Acepto el aviso de privacidad y recibir por correo novedades y promociones de ISHOKA.';

export async function suscripcion(request, env) {
  if (request.method !== 'POST') return json({ ok: false, error: 'metodo' }, 405);
  if (!origenValido(request)) return json({ ok: false, error: 'origen' }, 403);
  let b;
  try { b = await request.json(); } catch { return json({ ok: false, error: 'json' }, 400); }
  if (limpio(b?.sitio_web)) return json({ ok: true }); // trampa para bots
  const correo = limpio(b?.correo, 160).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) return json({ ok: false, error: 'correo' }, 400);
  if (!b.acepta) return json({ ok: false, error: 'aviso_privacidad' }, 400);
  if (!env.HUBSPOT_FORM_SUSCRIPCION) return json({ ok: false, error: 'no_configurado' }, 503);

  // Solo se acepta una dirección de este sitio como página de origen
  let pagina = '/';
  try { const u = new URL(limpio(b.pagina, 1000)); if (/^(www\.)?ishoka\.mx$/.test(u.hostname)) pagina = (u.pathname + u.search).slice(0, 180); } catch {}
  const r = await fetch(`https://api.hsforms.com/submissions/v3/integration/submit/${PORTAL}/${env.HUBSPOT_FORM_SUSCRIPCION}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      // HubSpot ignora los campos que el formulario no tenga; empresa y fuente entran en cuanto existan ahí como ocultos
      fields: Object.entries({ email: correo, empresa: 'ishoka', fuente: 'sitio_web' }).map(([name, value]) => ({ objectTypeId: '0-1', name, value })),
      context: { pageName: `ISHOKA · Suscripción 10% · ${pagina}`, ipAddress: request.headers.get('cf-connecting-ip') || undefined },
      legalConsentOptions: { consent: { consentToProcess: true, text: TEXTO } },
    }),
  }).catch(() => null);
  if (r && r.ok) return json({ ok: true, codigo: CODIGO });
  console.error('HubSpot suscripcion', r ? `${r.status} ${(await r.text()).replaceAll(correo, '[correo]').slice(0, 500)}` : 'sin respuesta');
  return json({ ok: false, error: 'hubspot' }, 502);
}
