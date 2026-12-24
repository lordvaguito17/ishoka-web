// Portada en Markdown para agentes de IA. La sirve worker/markdown.js en "/" cuando piden Accept: text/markdown.
// Mismos datos que index.astro; aquí no se escriben precios a mano.
import { news, categories } from '../data/content.js';
import { ARTICLES } from '../data/articles.js';
import { precioM2 } from '../data/filtros.js';
import { SITE, DESCRIPCION, money } from '../data/site.js';
import { PRECIO_KIT, MAX_MUESTRAS } from '../data/muestras.js';
import { MODELOS, MATERIALES, FAQ, DESDE, HASTA, cuantos } from '../data/portada.js';

export const GET = ({ site }) => {
  const liga = (texto, ruta) => `[${texto}](${new URL(ruta, site)})`;
  const md = `# ISHOKA: piedra flexible y acabados arquitectónicos en Monterrey

> ${DESCRIPCION}

Superficies ligeras para muros, fachadas y plafones. Precios en pesos mexicanos con IVA incluido. Garantía de 1 año.

## Piedra flexible

Lámina delgada de mineral modificado que reproduce la veta y la textura de la piedra natural. Pesa mucho menos que una placa, se curva sobre columnas y esquinas redondeadas, y se pega directo al muro.

- Hoja: 120 × 60 cm
- Caja: 11 hojas, 7.92 m² (se vende por caja completa)
- Uso: interior y exterior
- Precio: de ${DESDE} a ${HASTA} por m²
- ${liga(`Ver ${cuantos('piedra-flexible')} modelos`, '/store/piedra-flexible')}

| Modelo | Precio por m² |
| --- | --- |
${MODELOS.map((p) => `| ${liga(p.name, `/store/${p.slug}`)} | ${money(precioM2(p))} |`).join('\n')}

## Más materiales

${MATERIALES.map((m) => `- ${liga(m.nombre, `/store/${m.slug}`)} (${categories.find((c) => c.slug === m.slug).count} modelos): ${m.texto}`).join('\n')}
- ${liga('Todos los materiales', '/store/all')}

## Cómo empezar

- ${liga('Agenda tu cita', '/agenda')}: showroom en Cumbres 1er Sector, Monterrey, solo con cita, o visita de medición en tu obra.
- ${liga(`Pide ${MAX_MUESTRAS} muestras`, '/muestras')}: tú eliges los modelos. El kit cuesta $${PRECIO_KIT} MXN con envío a todo México y se descuenta completo en la primera compra.
- [Pide un render por WhatsApp](${SITE.whatsapp}): manda una foto, las medidas aproximadas y el material. No tiene costo.
- Arquitectos e interioristas: registro de despacho por [WhatsApp](${SITE.whatsapp}), muestras sin costo, cotización por proyecto y fichas técnicas en PDF.
- ${liga('Quiero ser distribuidor', '/stockists')}

## Preguntas frecuentes

${FAQ.map(([q, a]) => `### ${q}\n\n${a}`).join('\n\n')}

## Guías

${news.map((n) => `- ${liga(ARTICLES[n.slug].title, `/news/${n.slug}`)}`).join('\n')}

## Contacto

- WhatsApp: [${SITE.phoneLabel}](${SITE.whatsapp})
- Correo: ${SITE.email}
- Instagram: ${SITE.instagram}
- ${liga('Guía del sitio para agentes (llms.txt)', '/llms.txt')}
`;
  return new Response(md, { headers: { 'content-type': 'text/markdown; charset=utf-8' } });
};
