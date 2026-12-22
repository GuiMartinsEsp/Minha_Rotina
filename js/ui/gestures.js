const MIN_DISTANCE = 60;
const SCREEN_EDGE = 28; // a borda é do gesto de voltar do iOS

const scrollsSideways = (el, root) => {
  for (let node = el; node && node !== root; node = node.parentElement) if (node.scrollWidth > node.clientWidth + 4 && getComputedStyle(node).overflowX !== 'visible') return true;
  return false;
};

/** Chama run(1) ao arrastar para a esquerda (próximo) e run(-1) para a direita (anterior). */
export const onSwipe = (root, run) => {
  let from = null;
  root.addEventListener('touchstart', e => {
    const t = e.touches[0];
    const usable = e.touches.length === 1 && t.clientX > SCREEN_EDGE && t.clientX < innerWidth - SCREEN_EDGE;
    from = usable && !scrollsSideways(e.target, root) ? { x: t.clientX, y: t.clientY } : null;
  }, { passive: true });
  root.addEventListener('touchend', e => {
    if (!from) return;
    const dx = e.changedTouches[0].clientX - from.x;
    const dy = e.changedTouches[0].clientY - from.y;
    from = null;
    if (Math.abs(dx) >= MIN_DISTANCE && Math.abs(dx) > 2 * Math.abs(dy)) run(dx < 0 ? 1 : -1);
  }, { passive: true });
};
