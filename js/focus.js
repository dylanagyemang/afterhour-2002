// Time as a tool. In a fight or a chase you can slow everything but yourself for a few seconds. In hiding you can do the
// opposite and go so slow that nobody notices you. Both draw on one store of focus. Quick dodges live here too: as a blow
// is about to land time drags, a key shows up, and pressing it in time gets you out of the way.
import * as THREE from 'three';
import { clamp } from './core.js';
import { gear } from './shop.js';

const LAST = { slow: 4, sloth: 11 }, REFILL = 17; // seconds of each in a full store, and seconds to fill it again
const KEYS = [['KeyQ', 'Q', 1], ['KeyF', 'F', 3], ['KeyR', 'R', 3], ['KeyZ', 'Z', 0], ['KeyT', 'T', 1]]; // keyboard key, its letter, controller button

export function createFocus({ hint, snd, near3, padName, usingPad, held, button }) {
  const box = document.getElementById('qte'), badge = box.querySelector('b'), word = box.querySelector('span'), hoop = box.querySelector('i');
  let store = 1, mode = null, slip = 0, ask = null, wait = 5, after = 0, rate = 1, self = 1, told = {}, on = true, wins = 0, tries = 0;
  const push = { v: new THREE.Vector3(), t: 0 };
  function end(word) { if (!mode) return; const was = mode; mode = null; snd.tick?.(false); if (word) hint(word, 2.2); return was; }
  function close(ok, how) {
    const a = ask; if (!a) return; ask = null; wait = 3.4 + Math.random() * 3; after = .55; tries++; box.dataset.end = ok ? 'yes' : 'no'; word.textContent = ok ? how : 'Too late';
    if (ok) { wins++; slip = 1.15; store = Math.min(1, store + (how === 'Perfect' ? .45 : .3)); snd.dodge?.(how === 'Perfect'); a.win(how === 'Perfect'); }
  }
  const api = {
    get mode() { return mode; }, get store() { return store; }, get prompt() { return ask; }, get rate() { return rate; }, get self() { return self; }, get cloaked() { return mode === 'sloth'; }, get wins() { return wins; }, get tries() { return tries; }, push, set wait(v) { wait = v; }, set store(v) { store = v; },
    get prompts() { return on; }, set prompts(v) { on = v; if (!v) close(false); },
    // How fast the city runs just now, or null to leave it alone.
    get pace() { return ask || slip > 0 || mode === 'slow' ? 'slow' : mode === 'sloth' ? 'fast' : null; },
    toggle(kind, words) {
      if (mode) return end(mode === 'sloth' ? 'You are back in step with everyone.' : ''); if (store < .3) return hint('Not enough focus yet. It fills with time, hits and dodges.', 2.2);
      mode = kind; snd.tick?.(true); hint(words || (kind === 'slow' ? 'Time slows for everyone but you.' : 'Sloth time. Keep still and they will look straight past you.'), 2.6);
    },
    fill(k) { store = Math.min(1, store + k); },
    // A blow is coming in `long` seconds of its own time. win runs if the player gets out of the way.
    offer(long, win) {
      if (!on || ask || wait > 0 || mode || slip > 0) return false; const free = KEYS.filter(k => usingPad() ? !button(k[2]) : !held[k[0]]); if (!free.length) return false; const k = free[Math.random() * free.length | 0], real = clamp(long / .3 * .92, .65, 1.35);
      ask = { key: k[0], pad: k[2], t: 0, long: real, win }; badge.textContent = near3('Dodge', k[1], padName(k[2])); badge.classList.toggle('long', badge.textContent.length > 2); word.textContent = 'Dodge!'; box.hidden = false; delete box.dataset.end; box.setAttribute('aria-label', 'Dodge: ' + badge.textContent); snd.warn?.(); if (!told.q) told.q = 1; return true;
    },
    // true: the key belonged to the dodge. A wrong one gives the dodge away but still does what it always does.
    key(code) { if (!ask) return false; if (code === ask.key) { api.hit(); return true; } if (KEYS.some(k => k[0] === code)) close(false); return false; },
    press(i) { if (!ask) return false; if (i === ask.pad) { api.hit(); return true; } if (KEYS.some(k => k[2] === i)) close(false); return false; },
    hit() { if (ask) close(true, ask.t > ask.long * .55 ? 'Perfect' : 'Dodged'); },
    shove(x, z, speed, time) { push.v.set(x, 0, z).normalize().multiplyScalar(speed); push.t = time; },
    drive(dt, v) { if (push.t <= 0) return false; push.t -= dt; v.x = push.v.x; v.z = push.v.z; v.y = Math.max(v.y, 0); return true; },
    // kind: what X does here ('slow', 'sloth' or null). still: not moving. seen: someone is looking right at you.
    update(dt, { kind, still, seen, fight }) {
      wait = Math.max(0, wait - dt); slip = Math.max(0, slip - dt); if (!kind) { end(); if (ask) { ask = null; box.hidden = true; } wait = Math.max(wait, 3); }
      if (mode && mode !== kind) end(); if (mode === 'sloth') { if (!still) end('You moved. They can notice you again.'); else if (seen) end('Someone walked right into you!'); }
      if (mode) { store -= dt / (LAST[mode] * gear.focus); if (store <= 0) { store = 0; end(mode === 'slow' ? 'Time catches up.' : 'You cannot hold it any longer.'); } } else store = Math.min(1, store + dt / REFILL * (fight ? 1 : .8));
      if (ask) { ask.t += dt; if (ask.t >= ask.long) close(false); else hoop.style.transform = `scale(${1 + 1.25 * (1 - ask.t / ask.long)})`; box.classList.toggle('now', !!ask && ask.t > ask.long * .55); } else if (after > 0 && (after -= dt) <= 0) box.hidden = true;
      const k = 1 - Math.exp(-dt * 12), to = ask ? .3 : slip > 0 ? .35 : mode === 'slow' ? .3 : mode === 'sloth' ? 2.4 : 1, me = ask ? .42 : slip > 0 ? .85 : 1; rate += (to - rate) * k; self += (me - self) * k; if (Math.abs(rate - 1) < .01 && to === 1) rate = 1; if (Math.abs(self - 1) < .01 && me === 1) self = 1;
    },
    reset() { end(); ask = null; box.hidden = true; slip = after = push.t = 0; rate = self = 1; wait = 5; }
  };
  box.addEventListener('pointerdown', e => { e.preventDefault(); api.hit(); });
  return api;
}

/* ---------- a cracked visor ---------- */
// Four blows to the glass, one in each channel. The screen pass adds them one after another as your health goes.
export function cracks() {
  const N = 512, out = new Uint8Array(N * N * 4), hits = [[.17, .8, 1], [.86, .27, 1.05], [.8, .86, .9], [.12, .16, 1.5]]; let s = 11; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  hits.forEach(([hx, hy, size], ch) => {
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = N; x.lineCap = 'round'; x.strokeStyle = '#fff'; const X = hx * N, Y = hy * N, arms = 13, ends = [];
    for (let i = 0; i < arms; i++) { // long ones that wander outwards and fork
      let a = (i + r() * .7) / arms * 6.283, px = X, py = Y; const long = (i % 3 ? 60 + r() * 60 : 140 + r() * 130) * size, pts = [[px, py]]; for (let d = 0; d < long;) { const l = 10 + r() * 22; d += l; a += (r() - .5) * .42; px += Math.cos(a) * l * .7; py += Math.sin(a) * l; pts.push([px, py]); x.lineWidth = Math.max(.7, 2.4 * (1 - d / long)); x.beginPath(); x.moveTo(...pts.at(-2)); x.lineTo(px, py); x.stroke(); if (r() < .2 && d < long * .8) { const b = a + (r() < .5 ? -1 : 1) * (.5 + r() * .5), m = 14 + r() * 38; x.lineWidth = .8; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(b) * m * .7, py + Math.sin(b) * m); x.stroke(); } } ends.push(pts);
    }
    for (const ring of [1, 2]) for (let i = 0; i < arms; i++) { const a = ends[i][ring], b = ends[(i + 1) % arms][ring]; if (a && b && r() < .8) { x.lineWidth = 1; x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.stroke(); } } // the web round the middle
    const px = x.getImageData(0, 0, N, N).data; for (let i = 0; i < N * N; i++) out[((N - 1 - (i / N | 0)) * N + i % N) * 4 + ch] = px[i * 4 + 3];
  });
  const t = new THREE.DataTexture(out, N, N); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
