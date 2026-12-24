// Agenda de citas: textos y opciones que comparten la página /agenda y el Worker /api/agenda.
// La página manda una SOLICITUD (día y momento preferidos); el equipo confirma la hora exacta por WhatsApp.
// Aún no hay horarios ni zonas de visita definidos: no publicar horas ni cobertura hasta que Diego los confirme.
export const TIPOS = {
  showroom: { titulo: 'Visitar el showroom', texto: 'Ven a ver y tocar los acabados en persona, en Cumbres 1er Sector, Monterrey. Solo con cita.', pedir: 'cita en el showroom' },
  visita: { titulo: 'Visita de medición en sitio', texto: 'Vamos a tu obra o espacio, tomamos medidas y te llevamos las muestras que elijas.', pedir: 'visita de medición en sitio' },
};
export const MOMENTOS = ['Mañana', 'Mediodía', 'Tarde'];
/** Cómo se lee cada momento dentro del mensaje de WhatsApp. */
export const CUANDO = { Mañana: 'por la mañana', Mediodía: 'a mediodía', Tarde: 'por la tarde' };
export const MUROS = ['Plano', 'Curvo', 'Plano y curvo', 'No sé'];
export const INSTALACION = ['Sí', 'No', 'No sé todavía'];

/** Fecha de hoy en Monterrey como AAAA-MM-DD. */
export const hoyMX = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Monterrey' }).format(new Date());
