/**
 * Una miniatura de la pieza sale del botón "Añadir a la bolsa" y cae en la bolsa del encabezado.
 * La bolsa responde con un pequeño salto. Resuelve al terminar (o enseguida con movimiento reducido).
 */
export const flyToCart = (from: HTMLElement | DOMRect, imageUrl: string | null): Promise<void> => {
  const target = document.querySelector<HTMLElement>('[data-cart-target]');
  if (!target || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return Promise.resolve();

  const start = from instanceof HTMLElement ? from.getBoundingClientRect() : from;
  const end = target.getBoundingClientRect();
  const size = 56;
  const x0 = start.left + start.width / 2 - size / 2;
  const y0 = start.top + start.height / 2 - size / 2;
  const dx = end.left + end.width / 2 - size / 2 - x0;
  const dy = end.top + end.height / 2 - size / 2 - y0;

  const dot = document.createElement('div');
  dot.setAttribute('aria-hidden', 'true');
  Object.assign(dot.style, {
    position: 'fixed',
    left: `${x0}px`,
    top: `${y0}px`,
    width: `${size}px`,
    height: `${size}px`,
    borderRadius: '9999px',
    zIndex: '60',
    pointerEvents: 'none',
    background: imageUrl ? `center / cover no-repeat url("${imageUrl}") var(--color-rm-sand)` : 'var(--color-rm-gold)',
    boxShadow: '0 10px 24px -8px rgb(20 25 35 / 0.45), 0 0 0 2px var(--color-rm-cream)',
  });
  document.body.appendChild(dot);

  // Arco: sube un poco antes de bajar hacia la bolsa
  const lift = Math.min(120, Math.abs(dy) * 0.25 + 40);
  const flight = dot.animate(
    [
      { transform: 'translate(0, 0) scale(0.6)', opacity: 0 },
      { transform: 'translate(0, -8px) scale(1)', opacity: 1, offset: 0.12 },
      { transform: `translate(${dx * 0.55}px, ${dy * 0.55 - lift}px) scale(0.8)`, opacity: 1, offset: 0.55 },
      { transform: `translate(${dx}px, ${dy}px) scale(0.3)`, opacity: 0.9 },
    ],
    { duration: 720, easing: 'cubic-bezier(0.45, 0, 0.25, 1)', fill: 'forwards' },
  );

  return flight.finished
    .catch(() => undefined)
    .then(() => {
      dot.remove();
      target.animate(
        [{ transform: 'scale(1)' }, { transform: 'scale(1.18) rotate(-6deg)' }, { transform: 'scale(1)' }],
        { duration: 320, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
      );
    });
};
