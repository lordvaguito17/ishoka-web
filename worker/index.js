// Redirige www.ishoka.mx y http:// a https://ishoka.mx; /api/muestras recibe el kit de muestras y /api/agenda las citas; el resto lo sirven los archivos estáticos.
import { muestras } from './muestras.js';
import { agenda } from './agenda.js';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname === 'www.ishoka.mx' || (url.protocol === 'http:' && url.hostname === 'ishoka.mx')) {
      url.hostname = 'ishoka.mx';
      url.protocol = 'https:';
      return Response.redirect(url.toString(), 301);
    }
    if (url.pathname === '/api/muestras') return muestras(request, env);
    if (url.pathname === '/api/agenda') return agenda(request, env);
    return env.ASSETS.fetch(request);
  },
};
