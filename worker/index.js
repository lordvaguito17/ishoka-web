// Redirige www.ishoka.mx a https://ishoka.mx; el resto lo sirven los archivos estáticos.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname === 'www.ishoka.mx') {
      url.hostname = 'ishoka.mx';
      url.protocol = 'https:';
      return Response.redirect(url.toString(), 301);
    }
    return env.ASSETS.fetch(request);
  },
};
