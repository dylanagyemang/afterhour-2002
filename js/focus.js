// Time as a tool. In a fight or a chase you can slow everything but yourself for a few seconds. In hiding you can do the
// opposite and go so slow that nobody notices you. Both draw on one store of focus. Quick dodges live here too: as a blow
// is about to land time drags, a key shows up, and pressing it in time gets you out of the way.
import * as THREE from 'three';
import { clamp } from './core.js';
import { gear } from './shop.js';
import { btnAt, key as keyFor, keyOf, padOf } from './binds.js';

const LAST = { slow: 4, sloth: 11 }, REFILL = 17; // seconds of each in a full store, and seconds to fill it again
// What may light up: the code of a move, its name and the move whose controller button stands for it. Follows the player's own controls.
const KEYS = [['KeyQ', 'dash', 'dash'], ['KeyF', 'fly', 'kick'], ['KeyR', 'shock', 'kick'], ['KeyZ', 'style', 'up'], ['KeyT', 'rubble', 'dash']];

export function createFocus({ hint, snd, beat = () => null, near3, usingPad, held, button }) {
  const box = document.getElementById('qte'), badge = box.querySelector('b'), word = box.querySelector('span'), hoop = box.querySelector('i');
  const RUN = [['KeyE', 'punch', 'punch'], ['KeyG', 'kick', 'kick'], ['KeyQ', 'dash', 'dash'], ['KeyT', 'rubble', 'rubble'], ['KeyB', 'blast', 'blast']]; // a combo is made of moves
  let field = 1, store = 1, mode = null, slip = 0, glide = 0, ask = null, wait = 5, after = 0, rate = 1, self = 1, even = false, told = {}, on = true, wins = 0, tries = 0;
  const push = { v: new THREE.Vector3(), t: 0 };
  function end(word) { if (!mode) return; const was = mode; mode = null; snd.tick?.(false); if (word) hint(word, 2.2); return was; }
  // Keep the threat deadline independent of the music. Subdivide slow beats
  // when the player would otherwise get no usable beat before impact.
  function timing() {
    const p = beat();
    if (!p || !(p.bps > 0)) return { perfect: ask.t > ask.long * .55 };
    let divisions = 1;
    while (p.bps * divisions * ask.long < 1.15 && divisions < 8) divisions *= 2;
    const phase = p.at * divisions, nearest = Math.round(phase);
    const distance = Math.abs(phase - nearest);
    const mark = p.id + '/' + nearest / divisions;
    const perfect = mark !== ask.lastBeat && distance <= Math.min(.23, .105 * p.bps * divisions);
    return { perfect, mark, distance };
  }
  function paint() {
    const { perfect, distance } = timing();
    box.classList.toggle('now', perfect);
    box.classList.toggle('onbeat', ask.t < ask.bonusUntil);
    box.classList.toggle('rhythm', distance != null);
    box.style.setProperty('--pulse', distance == null ? 0 : 1 - 2 * distance);
    hoop.style.transform = 'scale(' + (1 + 1.25 * (1 - ask.t / ask.long)) + ')';
  }
  function close(ok, how) {
    const a = ask; if (!a) return; ask = null; box.classList.remove('rhythm', 'onbeat'); wait = 3.4 + Math.random() * 3; after = .55; tries++; box.dataset.end = ok ? 'yes' : 'no'; word.textContent = ok ? a.combo ? a.done || 'Finisher!' : a.save ? a.done || 'Saved!' : how : a.combo ? a.fail || 'Combo broken' : 'Too late';
    if (ok && how === 'Perfect' && (a.combo || a.save)) word.textContent += ' ? Perfect';
    if (ok) { wins++; slip = a.save ? .8 : 1.15; store = Math.min(1, store + (how === 'Perfect' ? .45 : .3)); snd.dodge?.(how === 'Perfect'); a.win(how === 'Perfect'); } else a.lose?.();
  }
  function call(k) { ask.key = k[0]; ask.pad = padOf(k[2]); badge.textContent = near3(ask.combo ? ask.badge || 'Hit' : ask.save ? ask.badge || 'Save' : 'Dodge', keyFor(k[1]), btnAt(ask.pad)); if (ask.combo) word.textContent = `${ask.title || 'Combo'} ${ask.combo - ask.steps + 1} / ${ask.combo}`; badge.classList.toggle('long', badge.textContent.length > 2); }
  const api = {
    get mode() { return mode; }, get store() { return store; }, get prompt() { return ask; }, get rate() { return rate; }, get self() { return self; }, get cloaked() { return mode === 'sloth'; }, get wins() { return wins; }, get tries() { return tries; }, push, set wait(v) { wait = v; }, set store(v) { store = v; },
    get prompts() { return on; }, set prompts(v) { on = v; if (!v) close(false); },
    // How fast the city runs just now, or null to leave it alone.
    get pace() { return even ? null : field < 1 || ask || slip > 0 || glide > 0 || mode === 'slow' ? 'slow' : mode === 'sloth' ? 'fast' : null; },
    toggle(kind, words) {
      if (mode) return end(mode === 'sloth' ? 'You are back in step with everyone.' : ''); if (store < .3) return hint('Not enough focus yet. It fills with time, hits and dodges.', 2.2);
      mode = kind; snd.tick?.(true); hint(words || (kind === 'slow' ? 'Time slows for everyone but you.' : 'Sloth time. Keep still and they will look straight past you.'), 2.6);
    },
    // With friends nobody's time may run differently: the moves and prompts stay, the slowing down does not.
    get even() { return even; }, set even(v) { even = v; if (v) rate = self = 1; },
    // Time drags for so many seconds, also a little for you: a near miss (js/nearmiss.js).
    glide(s) { glide = s; },
    fill(k) { store = Math.min(1, store + k); },
    // How fast the city runs while nothing special happens. Below 1 a whole battle goes by in bullet time.
    get field() { return field; }, set field(v) { field = v; },
    // Back to full speed at once.
    wake() { slip = 0; rate = self = 1; },
    // The danger has passed some other way.
    drop() { if (ask?.save || ask?.combo) { ask = null; box.hidden = true; } },
    // Takes the ring away at once, so that nothing covers what comes next.
    tidy() { if (!ask) { after = 0; box.hidden = true; } },
    // combo: a run of so many keys that are blows of your own; the first moment forgives a wrong one, since you may still be hitting.
    // A blow is coming in `long` seconds of its own time. win runs if the player gets out of the way.
    // more: save (what the ring says when it is about somebody else), real (seconds to press), steps (how many keys), step (after each),
    // title, done, fail (words of its own), lose (runs if it fails), calm (so many seconds at first in which a wrong key is forgiven), skip (moves that never light up, because they do something else meanwhile), only (nothing but these blows).
    offer(long, win, more = {}) {
      const set = (more.combo || more.only ? RUN : KEYS).filter(k => more.only ? more.only.includes(k[1]) : !more.skip?.includes(k[1])); if (!on || ask || !more.save && !more.combo && (wait > 0 || mode || slip > 0)) return false; const free = set.filter(k => usingPad() ? padOf(k[2]) >= 0 && !button(padOf(k[2])) : keyOf(k[1]) && !held(keyOf(k[1]))); if (!free.length) return false; const k = free[Math.random() * free.length | 0], real = more.real || clamp(long / .3 * .92, .65, 1.35);
      ask = { t: 0, long: real, win, steps: 1, set, ...more }; if (!more.combo) word.textContent = more.save || 'Dodge!'; call(k); box.classList.toggle('save', !!more.save); box.classList.toggle('combo', !!more.combo); box.classList.toggle('low', !!(more.title || more.low)); box.hidden = false; delete box.dataset.end; paint(); box.setAttribute('aria-label', (more.save || 'Dodge') + ': ' + badge.textContent); snd.warn?.(); if (!told.q) told.q = 1; return true;
    },
    // true: the key belonged to the dodge. A wrong one gives the dodge away but still does what it always does.
    key(code) { if (!ask) return false; if (code === ask.key) { api.hit(); return true; } if (ask.set.some(k => k[0] === code)) { if (ask.t < (ask.combo ? .4 : ask.calm || 0)) return true; close(false); } return false; },
    press(i) { if (!ask) return false; if (i === ask.pad) { api.hit(); return true; } if (ask.set.some(k => padOf(k[2]) === i)) { if (ask.t < (ask.combo ? .4 : ask.calm || 0)) return true; close(false); } return false; },
    hit() {
      if (!ask) return;
      const { perfect, mark } = timing();
      if (ask.steps <= 1) return close(true, perfect ? 'Perfect' : 'Dodged');
      ask.bonusUntil = perfect && mark ? .24 : 0;
      if (perfect && mark) {
        ask.lastBeat = mark;
        api.fill(.04);
      }
      ask.steps--; ask.t = 0; ask.step?.();
      if (!ask) return;
      snd.tick?.(true);
      const next = ask.set.filter(k => usingPad() ? padOf(k[2]) >= 0 && padOf(k[2]) !== ask.pad : k[0] !== ask.key && keyOf(k[1]));
      call(next.length ? next[Math.random() * next.length | 0] : ask.set.find(k => k[0] === ask.key));
      box.setAttribute('aria-label', (ask.title || ask.save || 'Combo') + ': ' + badge.textContent);
      paint();
    },
    shove(x, z, speed, time) { push.v.set(x, 0, z).normalize().multiplyScalar(speed); push.t = time; },
    drive(dt, v) { if (push.t <= 0) return false; push.t -= dt; v.x = push.v.x; v.z = push.v.z; v.y = Math.max(v.y, 0); return true; },
    // kind: what X does here ('slow', 'sloth' or null). still: not moving. seen: someone is looking right at you.
    update(dt, { kind, still, seen, fight }) {
      wait = Math.max(0, wait - dt); slip = Math.max(0, slip - dt); glide = Math.max(0, glide - dt); if (!kind) { end(); if (ask) { ask = null; box.hidden = true; } wait = Math.max(wait, 3); }
      if (mode && mode !== kind) end(); if (mode === 'sloth') { if (!still) end('You moved. They can notice you again.'); else if (seen) end('Someone walked right into you!'); }
      if (mode) { store -= dt / (LAST[mode] * gear.focus); if (store <= 0) { store = 0; end(mode === 'slow' ? 'Time catches up.' : 'You cannot hold it any longer.'); } } else store = Math.min(1, store + dt / REFILL * (fight ? 1 : .8));
      if (ask) { ask.t += dt; if (ask.t >= ask.long) close(false); else paint(); } else if (after > 0 && (after -= dt) <= 0) box.hidden = true;
      const k = 1 - Math.exp(-dt * 12), to = even ? 1 : ask ? ask.save ? .1 : ask.combo ? .14 : .3 : glide > 0 ? .1 : slip > 0 ? .35 * (field < 1 ? .7 : 1) : mode === 'slow' ? field < 1 ? .18 : .3 : mode === 'sloth' ? 2.4 : field, me = even ? 1 : ask ? ask.save ? .3 : ask.combo ? .5 : .42 : glide > 0 ? .24 : slip > 0 ? .85 : 1; rate += (to - rate) * k; self += (me - self) * k; if (Math.abs(rate - 1) < .01 && to === 1) rate = 1; if (Math.abs(self - 1) < .01 && me === 1) self = 1;
    },
    reset() { end(); ask = null; box.hidden = true; slip = glide = after = push.t = 0; rate = self = 1; wait = 5; }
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
