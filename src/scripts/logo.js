// El anillo de la cabecera cobra vida: las franjas nacen en el óvalo negro y recorren el anillo hasta quedar como el logo.
// Se mueve una vez por visita y otra cada vez que pasa el cursor. En reposo se ve siempre el SVG original.
// /logo/franjas.png guarda, por punto, el número de franja (verde y rojo, 16 bits) y la silueta del anillo (azul).
const liga = document.querySelector('.top .logo');
const quieto = matchMedia('(prefers-reduced-motion: reduce)');
const W = 192, H = 144, DURA = 2800, VUELTAS = 2;
let campo, corriendo = false;

const carga = () => campo ??= (async () => {
  const foto = new Image();
  foto.src = '/logo/franjas.png';
  await foto.decode();
  const lienzo = document.createElement('canvas');
  lienzo.width = W; lienzo.height = H;
  const x = lienzo.getContext('2d', { willReadFrequently: true });
  x.drawImage(foto, 0, 0);
  const d = x.getImageData(0, 0, W, H).data;
  const fase = new Float32Array(W * H), silueta = new Float32Array(W * H), puntos = [];
  for (let i = 0; i < W * H; i++) {
    fase[i] = (d[i * 4] * 256 + d[i * 4 + 1]) / 65535 * 12 - 1;
    silueta[i] = d[i * 4 + 2];
    if (silueta[i]) puntos.push(i);
  }
  // Qué tan rápido cambia la fase en cada punto, para suavizar el borde de cada franja
  const vecina = (i, j) => (silueta[j] ? fase[j] : fase[i]);
  const nitidez = puntos.map((i) => 1 / Math.max(Math.hypot(vecina(i, i + 1) - vecina(i, i - 1), vecina(i, i + W) - vecina(i, i - W)) / 2, .01));
  const vista = document.createElement('canvas');
  vista.width = W; vista.height = H; vista.className = 'franjas';
  vista.setAttribute('aria-hidden', 'true');
  liga.append(vista);
  const pincel = vista.getContext('2d'), cuadro = pincel.createImageData(W, H);
  const [r, g, b] = getComputedStyle(liga).color.match(/\d+/g).map(Number);
  puntos.forEach((i) => cuadro.data.set([r, g, b], i * 4));
  return (avance) => {
    puntos.forEach((i, k) => {
      const f = fase[i] - avance;
      const v = .5 + (.25 - Math.abs(f - Math.round(f))) * nitidez[k];
      cuadro.data[i * 4 + 3] = Math.max(0, Math.min(1, v)) * silueta[i];
    });
    pincel.putImageData(cuadro, 0, 0);
  };
})();

const mueve = async () => {
  if (corriendo || quieto.matches) return;
  corriendo = true;
  try {
    const pinta = await carga();
    const inicio = performance.now();
    await new Promise((fin) => {
      const paso = (ahora) => {
        const k = Math.min(1, Math.max(0, (ahora - inicio) / DURA));
        if (k >= 1) return fin();
        pinta(VUELTAS * (k < .5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2));
        liga.classList.add('fluye');
        requestAnimationFrame(paso);
      };
      requestAnimationFrame(paso);
    });
  } catch { campo = undefined; }
  liga.classList.remove('fluye');
  corriendo = false;
};

liga.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') mueve(); });

const entrada = () => {
  try { if (sessionStorage.getItem('logo')) return; sessionStorage.setItem('logo', '1'); } catch { return; }
  setTimeout(mueve, 500);
};
const alCargar = () => (document.readyState === 'complete' ? entrada() : addEventListener('load', entrada, { once: true }));
if (document.prerendering) document.addEventListener('prerenderingchange', alCargar, { once: true }); else alCargar();
