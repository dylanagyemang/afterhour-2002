// The moment somebody you hunt gets away with it. Either they see your blast coming and go over, under or round it, or you have them by the arm and they
// tear loose. Time drags, the camera cuts in close for a second, and now and then keys show up: hit them and you catch them with a second blast, or get hold of
// them again. The first time that is three quick keys, and every try after it asks for less. In first person and with films off you see it from where you are. Used by js/bounty.js and js/cores.js.
import * as THREE from 'three';
import { clamp, lerp } from './core.js';
import { evade } from './motion.js';
import { rest } from './fall.js';

const V = THREE.Vector3, WAYS = ['flip', 'roll', 'whirl', 'slip'], LONG = { dodge: 1.15, grip: 1.3 }, MOVE = .78, HOLD = .42, ASK = { dodge: .5, grip: .56 }, ODDS = .4, REST = 6; // ODDS: how often there is a key to hit at all
// The first try, the second, and so on: how many keys, seconds for each, and how slowly they move meanwhile.
const HARD = [[3, .62, .34], [2, .72, .5], [1, .8, 1], [1, 1.05, 1]];
export const DODGE = .34, AGAIN = 6; // how likely somebody is to dodge a blast, and seconds before they can do it once more
const ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };

export function createSlipaway({ pl, focus, films, first, soft, snd }) {
  const tmp = new V(), at = new V(), eye = new V(), look = new V(), out = { tilt: 0, spin: 0, up: 0, face: 0 }; let now = null, quiet = 0; // now: { kind, a, n, w, t, dir, side, way, ... }
  const clear = (w, p) => !w.solid(p.x, p.y, p.z);
  // A place for the camera with a clear view of both of you.
  function seat(o) {
    if (!films() || first() || quiet > 0) return null; const mid = at.copy(o.a.p).setY(o.a.p.y + 1.15).clone(), f = o.dir, s = tmp.set(f.z, 0, -f.x).multiplyScalar(o.side).clone(), l = o.kind === 'grip' ? [[.25, 2.7, .1], [-.35, 2.8, .25], [.9, 2.6, .5]] : [[2.3, 1.9, -.25], [1.4, 2.6, .1], [2.8, .7, .7]];
    for (const m of [-1, 1]) for (const [ahead, wide, high] of l) { eye.copy(mid).addScaledVector(f, ahead).addScaledVector(s, wide * m); eye.y += high; let ok = true; for (let i = 1; ok && i <= 8; i++) if (!clear(o.w, tmp.lerpVectors(mid, eye, i / 8))) ok = false; if (ok && eye.y > o.w.floor(eye.x, eye.z, eye.y + .3) + .3) return { p: eye.clone(), mid }; } return null;
  }
  const api = {
    get on() { return !!now; }, get film() { return !!now?.seat; }, get now() { return now; }, holds: a => now?.a === a,
    // tame: no key this time, they get away. kind: 'dodge' or 'grip'. a: who, n: what they are up to, w: the walls. win: what happens if you hit the key, lose: if not. sure: always ask.
    begin(kind, a, n, w, { win, lose, sure, tame }) {
      if (now) return false; const dir = new V().copy(a.p).sub(pl.p).setY(0); if (dir.lengthSq() < .01) dir.set(Math.sin(pl.face), 0, Math.cos(pl.face)); dir.normalize(); const room = s => { for (const d of [.8, 1.6, 2.4]) { const x = a.p.x + dir.z * s * d, z = a.p.z - dir.x * s * d; if (w.solid(x, a.p.y + .9, z) || Math.abs(w.floor(x, z, a.p.y + .6) - a.p.y) > .6) return d - .8; } return 2.4; }, one = Math.random() < .5 ? 1 : -1, side = room(one) >= room(-one) ? one : -one;
      now = { kind, a, n, w, t: 0, dir, side, wide: Math.min(kind === 'dodge' ? 2 : .9, room(side)), way: kind === 'grip' ? 'whirl' : WAYS[Math.random() * WAYS.length | 0], from: a.p.clone(), win, lose, ask: !tame && (sure || Math.random() < ODDS) ? 1 : 0, hard: HARD[Math.min(n.tries || 0, HARD.length - 1)], m: 0, over: LONG[kind], face: Math.atan2(dir.x, dir.z) }; now.seat = seat(now); if (now.seat) quiet = REST; n.legs = []; n.mach = 0; a.v.set(0, 0, 0); focus.glide(.3);
      if (kind === 'grip') { pl.p.x = lerp(pl.p.x, a.p.x - dir.x * .72, .8); pl.p.z = lerp(pl.p.z, a.p.z - dir.z * .72, .8); if (Math.abs(pl.p.y - a.p.y) < 1.4) pl.p.y = a.p.y; pl.v.set(0, 0, 0); pl.face = now.face; snd.hit?.(.6); } else snd.whoosh?.(false); snd.noise?.('lowpass', 500, 120, .6, .3); return true;
    },
    // Real time, whatever the city does.
    update(real) {
      quiet = Math.max(0, quiet - real); const o = now; if (!o) return; o.t += real; o.m += real * (o.ask === 2 && focus.prompt ? o.hard[2] : 1); const g = o.kind === 'grip', from = g ? HOLD : 0, u = clamp((o.m - from) / MOVE, 0, 1), x = o.from.x + o.dir.z * o.side * o.wide * ease(u) + o.dir.x * ease(u) * (g ? 1.5 : .8), z = o.from.z - o.dir.x * o.side * o.wide * ease(u) + o.dir.z * ease(u) * (g ? 1.5 : .8); if (!o.w.solid(x, o.a.p.y + .9, z)) { o.a.p.x = x; o.a.p.z = z; const f = o.w.floor(x, z, o.a.p.y + .6); if (Math.abs(f - o.a.p.y) < .7) o.a.p.y = f; } if (g && !o.torn && o.t > HOLD) { o.torn = true; snd.whoosh?.(true); snd.hit?.(.8); }
      if (o.ask === 1 && o.t > ASK[o.kind]) {
        const [keys, each] = o.hard, more = { save: g ? 'Grab them again!' : 'Blast them!', badge: g ? 'Grab' : 'Blast', done: g ? 'Got them!' : 'Caught out!', fail: 'Too slow!', real: each, low: true, lose: () => { o.over = Math.min(o.over, o.t + .1); } }, long = () => { o.over = Math.max(o.over, o.t + each + .25); };
        if (keys > 1) { more.combo = more.steps = keys; more.title = g ? 'Hold on!' : 'Blast them!'; more.step = long; more.badge = 'Hit'; } else more.only = [g ? 'punch' : 'blast']; if (focus.offer(1, () => { o.got = true; o.over = o.t + .16; }, more)) { o.ask = 2; o.n.tries = (o.n.tries || 0) + 1; long(); }
      }
      if (o.t < o.over) { if (!focus.prompt) focus.glide(.14); return; } now = null; o.a.v.set(0, 0, 0); o.n.legs = []; focus.wake(); if (o.got) o.win?.(); else o.lose?.();
    },
    clear() { if (now) focus.drop(); now = null; },
    // How they move, into the pose q. Returns how the whole body stands, or null.
    theirs(a, q, t) {
      const o = now; if (o?.a !== a) return null; q.fill(0); q[1] = .2; q[4] = -.2; q[2] = q[5] = -1.1; q[0] = q[3] = -.4; q[6] = -.45; q[7] = .7; q[8] = .4; q[9] = .6; q[10] = -.08; const g = o.kind === 'grip'; let face = o.face;
      if (g && o.t < HOLD) { const s = Math.sin(o.t * 26) * .12; q[3] = .55; q[4] = -.35; q[5] = -.35; q[0] = -1.1 + s; q[2] = -1.3; q[11] = .38; q[12] = .35 + s; q[13] = s; q[16] = -.15; q[17] = -.7; out.tilt = .12; out.spin = 0; out.up = 0; out.face = face; return out; }
      const u = clamp((o.m - (g ? HOLD : 0)) / MOVE, 0, 1), r = evade(q, o.way, u, o.side); if (u > .92) q[11] = .3; out.tilt = r.flip; out.spin = r.spin; out.up = r.up; out.face = face; return out;
    },
    // After jet.show(): feet on the ground, or off it on the way over.
    stands(jet, r) { jet.group.position.y += r.up + (Math.abs(Math.sin(r.tilt / 2)) > .3 ? 0 : rest(jet.pose, 0, 0)); },
    // Your side of it: a hand on their shoulder, then thrown off.
    mine(q) {
      const o = now; if (o?.kind !== 'grip') return; const k = clamp(o.t / .1, 0, 1), s = (i, v) => { q[i] = lerp(q[i], v, k); }; if (o.t < HOLD) { const j = Math.sin(o.t * 26) * .08; s(3, -1.45 + j); s(4, .05); s(5, -.18); s(0, -.95 - j); s(1, .1); s(2, -.9); s(11, .28); s(12, .4); s(6, -.55); s(7, .8); s(8, .5); s(9, .35); s(10, -.12); s(21, 1); return; }
      if (o.got) { s(3, -1.6); s(4, .1); s(5, -.05); s(0, -1.5); s(1, -.05); s(2, -.1); s(11, .5); s(6, -.9); s(7, 1); s(8, .6); s(9, .4); s(10, -.15); return; } const u = 1 - ease((o.t - HOLD - .35) / .5); s(3, -.4 - u * .9); s(4, -.3 - u * .9); s(5, -.5); s(0, -.3 - u * .5); s(1, .3 + u * .8); s(2, -.6); s(11, .1 - u * .42); s(16, -.2 * u); s(6, .3); s(7, .35); s(8, -.6 * u); s(9, .9 * u); s(10, -.1);
    },
    frame(cam) {
      const o = now, s = o.seat, u = clamp(o.t / o.over, 0, 1), g = o.kind === 'grip', calm = soft(); cam.position.copy(s.p); look.copy(o.a.p).setY(o.a.p.y + (g ? 1.25 : 1.05)); tmp.copy(pl.p).setY(pl.p.y + 1.2); look.lerp(tmp, g ? .38 * (1 - ease((o.t - HOLD) / .6)) : .12); cam.position.lerp(look, calm ? .03 : .16 * ease(u)); const fov = (g ? 46 : 54) - (calm ? 0 : 5 * ease(u)) + (cam.aspect < .8 ? 16 : 0); cam.up.set(0, 1, 0); cam.lookAt(look); if (Math.abs(cam.fov - fov) > .05) { cam.fov = fov; cam.updateProjectionMatrix(); }
    }
  };
  return api;
}
