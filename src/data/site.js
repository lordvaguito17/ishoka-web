export const SITE = {
  name: 'ishōka',
  email: 'rafa@ishoka.mx',
  instagram: 'https://www.instagram.com/ishoka.mex',
  phone: '', // TODO: teléfono / WhatsApp (en Framer estaba "tel:000")
  city: 'Monterrey, Nuevo León',
};
export const NAV = [
  { href: '/store/all', label: 'Tienda' },
  { href: '/news', label: 'Guías & Diseño' },
  { href: '/about', label: 'Nosotros' },
  { href: '/stockists', label: 'Ubicaciones' },
  { href: '/contact', label: 'Contacto' },
];
export const FOOTER = [
  { href: '/terms', label: 'Términos y Condiciones' },
  { href: '/shipping', label: 'Envíos y Devoluciones' },
  { href: '/privacy-policy', label: 'Política de Privacidad' },
  { href: '/faq', label: 'Preguntas Frecuentes' },
];
export const money = (n) => new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(n);
