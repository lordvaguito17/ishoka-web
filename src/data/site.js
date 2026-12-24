export const SITE = {
  name: 'ishōka',
  email: 'contacto@ishoka.mx',
  instagram: 'https://www.instagram.com/ishoka.mex',
  phone: '+528115386256',
  phoneLabel: '81 1538 6256',
  whatsapp: 'https://wa.me/528115386256',
  city: 'Monterrey, Nuevo León',
};
/** Qué es ISHOKA en una frase: datos estructurados y versión Markdown de la portada. */
export const DESCRIPCION = 'Tienda de piedra flexible y acabados arquitectónicos en Monterrey, Nuevo León: panel WPC, lambrín, panel PU, aluminio, acero inoxidable, acrílicos, concreto óptico, celosías y ratán. Venta en línea con envío a todo México, showroom con cita y cotización por proyecto.';
export const wa = (text) => `${SITE.whatsapp}?text=${encodeURIComponent(text)}`;
export const NAV = [
  { href: '/store/all', label: 'Materiales' },
  { href: '/muestras', label: 'Kit de muestras' },
  { href: '/agenda', label: 'Agenda tu cita' },
  { href: '/about', label: 'Nosotros' },
  { href: '/news', label: 'Guías & Diseño' },
  { href: '/contact', label: 'Contacto' },
  { href: '/stockists', label: 'Ubicaciones' },
];
export const FOOTER = [
  { href: '/terms', label: 'Términos y Condiciones' },
  { href: '/shipping', label: 'Envíos y Devoluciones' },
  { href: '/privacy-policy', label: 'Política de Privacidad' },
  { href: '/faq', label: 'Preguntas Frecuentes' },
];
export const money = (n) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n);
