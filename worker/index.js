// Redirige www.ishoka.mx y http:// a https://ishoka.mx; /api/contacto recibe el formulario de contacto, /api/muestras el kit de muestras, /api/agenda las citas y /api/suscripcion el 10% de descuento; el resto lo sirven los archivos estáticos.
import { contacto } from './contacto.js';
import { muestras } from './muestras.js';
import { agenda } from './agenda.js';
import { suscripcion } from './suscripcion.js';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname === 'www.ishoka.mx' || (url.protocol === 'http:' && url.hostname === 'ishoka.mx')) {
      url.hostname = 'ishoka.mx';
      url.protocol = 'https:';
      return Response.redirect(url.toString(), 301);
    }
    if (url.pathname === '/api/contacto') return contacto(request, env);
    if (url.pathname === '/api/muestras') return muestras(request, env);
    if (url.pathname === '/api/agenda') return agenda(request, env);
    if (url.pathname === '/api/suscripcion') return suscripcion(request, env);
    return env.ASSETS.fetch(request);
  },
};
