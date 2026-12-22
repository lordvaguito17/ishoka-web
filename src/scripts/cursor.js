// Pastilla que sigue al cursor sobre las fotos ("Ver", "Leer", "Explorar"). Solo con ratón.
if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
  const TEXTO = [['.pcard .pimg', 'Ver'], ['.ncard .nimg', 'Leer'], ['a.wide-img', 'Explorar']];
  const p = document.querySelector('[data-cursor]'), t = p.querySelector('span');
  let x = 0, y = 0, en = false;
  const revisar = () => {
    const el = document.elementFromPoint(x, y), hit = el && TEXTO.find(([s]) => el.closest(s));
    if (hit) t.textContent = hit[1];
    p.classList.toggle('on', !!hit);
  };
  const pide = () => { if (!en) { en = true; requestAnimationFrame(() => { en = false; p.style.translate = `${x}px ${y}px`; revisar(); }); } };
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { x = e.clientX; y = e.clientY; pide(); } }, { passive: true });
  addEventListener('scroll', () => p.classList.contains('on') && pide(), { passive: true });
  document.documentElement.addEventListener('pointerleave', () => p.classList.remove('on'));
}
