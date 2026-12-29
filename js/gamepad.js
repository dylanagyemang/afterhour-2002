// Finds controllers (Gamepad API) and turns their buttons into presses. main.js decides what the presses do.
// Browsers only reveal a controller after one of its buttons is pressed while the page is open.
const dead = v => Math.abs(v || 0) < .16 ? 0 : v;
const FACES = {
  xbox: ['A', 'B', 'X', 'Y', 'Menu', 'View'],
  playstation: ['Cross', 'Circle', 'Square', 'Triangle', 'Options', 'Create'],
  nintendo: ['B', 'A', 'Y', 'X', '+', '-']
};

// Bumpers, triggers and pressing the sticks.
const MORE = { xbox: ['LB', 'RB', 'LT', 'RT', 'LS', 'RS'], playstation: ['L1', 'R1', 'L2', 'R2', 'L3', 'R3'], nintendo: ['L', 'R', 'ZL', 'ZR', 'LS', 'RS'] };

function describe({ id }) {
  const family = /054c|sony|playstation|dual ?(shock|sense)/i.test(id) ? 'playstation' : /057e|nintendo|joy-?con|switch/i.test(id) ? 'nintendo' : 'xbox';
  const name = id.replace(/\s*\([^)]*\)?\s*$/, '').replace(/^[0-9a-f]{4}-[0-9a-f]{4}-/i, '').trim() || 'Controller';
  return { name, family, faces: FACES[family] };
}

export function createPad({ onChange, onUse }) {
  let index = null, info = null, held = [], nav = 0;
  const all = () => { try { return [...navigator.getGamepads?.() || []].filter(g => g?.connected); } catch { return []; } };
  const busy = g => g.buttons.some(b => b.pressed) || g.axes.slice(0, 4).some(a => Math.abs(a) > .5);
  const pad = {
    x: 0, y: 0, lookX: 0, lookY: 0, pressed: new Set(), using: false,
    get connected() { return !!info; },
    get name() { return info?.name; },
    face: i => (info?.faces || FACES.xbox)[i],
    // What is printed on any button. The D-pad has a short form for small badges.
    label(i, short) { const f = info?.faces || FACES.xbox, own = MORE[info?.family] || MORE.xbox; return i < 4 ? f[i] : i < 8 ? own[i - 4] : i === 8 ? f[5] : i === 9 ? f[4] : i < 12 ? own[i - 6] : i < 16 ? (short ? '' : 'D-pad ') + '\u2191\u2193\u2190\u2192'[i - 12] : 'Button ' + (i + 1); },
    down: i => !!held[i],
    // Call once per frame. `pressed` then holds the buttons that went down since the last call.
    poll() {
      const list = all();
      let g = list.find(p => p.index === index);
      if (!g || !busy(g)) g = list.find(busy) || g || list.find(p => p.mapping === 'standard') || list[0]; // the one in your hands wins
      pad.pressed.clear();
      if (!g) {
        held = []; pad.x = pad.y = pad.lookX = pad.lookY = 0; pad.using = false;
        if (info) { const was = info; index = info = null; onChange(false, was.name); }
        return;
      }
      if (g.index !== index || !info) {
        const first = !info;
        index = g.index; info = describe(g); held = [];
        if (first) onChange(true, info.name);
      }
      const now = g.buttons.map(b => b.pressed || b.value > .5);
      now.forEach((on, i) => { if (on && !held[i]) pad.pressed.add(i); });
      held = now;
      [pad.x, pad.y, pad.lookX, pad.lookY] = [0, 1, 2, 3].map(i => dead(g.axes[i]));
      if (busy(g) && !pad.using) { pad.using = true; onUse(true); }
    },
    release() { if (pad.using) { pad.using = false; onUse(false); } },
    // Stick or D-pad as single menu steps, repeating while held: [sideways, down].
    step(now) {
      const x = Math.sign((held[15] ? 1 : 0) - (held[14] ? 1 : 0) || (Math.abs(pad.x) > .55 ? pad.x : 0));
      const y = Math.sign((held[13] ? 1 : 0) - (held[12] ? 1 : 0) || (Math.abs(pad.y) > .55 ? pad.y : 0));
      if (!x && !y) { nav = 0; return [0, 0]; }
      if (now < nav) return [0, 0];
      nav = now + (nav ? 130 : 380);
      return y ? [0, y] : [x, 0];
    }
  };
  return pad;
}
