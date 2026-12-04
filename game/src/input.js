// Keyboard and mouse input.
export function createInput(canvas, view) {
  const keys = new Set();
  const state = { thrustX: 0, thrustY: 0, scan: false, waypoint: null, pressed: new Set(), clicked: false };
  const toWorld = { x: 0, y: 0 };

  function refresh() {
    state.thrustX = (keys.has('d') || keys.has('arrowright') ? 1 : 0) - (keys.has('a') || keys.has('arrowleft') ? 1 : 0);
    state.thrustY = (keys.has('s') || keys.has('arrowdown') ? 1 : 0) - (keys.has('w') || keys.has('arrowup') ? 1 : 0);
    state.scan = keys.has(' ');
  }

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
    if (!keys.has(k)) state.pressed.add(k);
    keys.add(k);
    refresh();
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(e.key.toLowerCase());
    refresh();
  });
  canvas.addEventListener('pointerdown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(rect.width / view.width, rect.height / view.height);
    const ox = (rect.width - view.width * scale) / 2;
    const oy = (rect.height - view.height * scale) / 2;
    toWorld.x = (e.clientX - rect.left - ox) / scale;
    toWorld.y = (e.clientY - rect.top - oy) / scale;
    state.clicked = true;
    state.clickView = { x: toWorld.x, y: toWorld.y };
  });

  return {
    state,
    consumePressed() {
      const p = new Set(state.pressed);
      state.pressed.clear();
      return p;
    },
    consumeClick() {
      if (!state.clicked) return null;
      state.clicked = false;
      return state.clickView;
    },
  };
}
