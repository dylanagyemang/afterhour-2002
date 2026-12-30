// A near miss in slow motion. When somebody who is after you grabs and just does not get you, in tag, a manhunt or a chase, time drags for a moment:
// you bend or spin out of their reach, or roll away in the air, and the view swings round to the side to show it. You keep steering all the while.
import * as THREE from 'three';
import { clamp, lerp } from './core.js';

const V = THREE.Vector3, LONG = 1.25, REST = 8, WIDE = 2.3, WORDS = ['Near miss!', 'So close!', 'Not today!', 'Missed you!'];
const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
// Leaning far back under the arm that comes for you, or a turn on one foot with the arms pulled in. In the air: a tucked roll.
const BACK = { 0: .75, 1: 1.15, 2: -.35, 3: .55, 4: -1.25, 5: -.3, 6: -.95, 7: 1.35, 8: -.25, 9: .95, 10: -.2, 11: -.95, 14: .16, 15: -.16, 16: -.35, 20: .1, 21: .1 }, TURN = { 0: -.9, 1: -.15, 2: -1.9, 3: -.7, 4: .2, 5: -2.0, 6: -.15, 7: .35, 8: -1.0, 9: 1.7, 10: -.05, 11: .12, 13: .18, 19: .5, 20: .8, 21: .8 }, ROLL = { 0: -.35, 1: .1, 2: -1.6, 3: -.35, 4: -.1, 5: -1.6, 6: -.7, 7: 1.2, 8: -.4, 9: .9, 11: .15 };

export function createNearMiss({ pl, focus, snd, hint }) {
  const seen = new WeakMap(), eye = new V(), at = new V(), side = new V(), q4 = new THREE.Quaternion(), m4 = new THREE.Matrix4(), up = new V(0, 1, 0); let now = null, rest = 3, wins = 0, clock = 0;
  const env = () => !now ? 0 : smooth(now.t / .16) * smooth((LONG - now.t) / .4);
  function begin(p, busy) {
    const s = side.copy(pl.p).sub(p).setY(0); if (s.lengthSq() < .01) s.set(Math.sin(pl.face), 0, Math.cos(pl.face)); s.normalize(); const v = pl.v, turn = Math.sign(s.x * v.z - s.z * v.x) || 1, l = Math.hypot(v.x, v.z), hx = l > 2 ? v.x / l : -s.x, hz = l > 2 ? v.z / l : -s.z;
    now = { t: 0, p, turn, kind: busy ? 'plain' : pl.fly ? 'roll' : pl.ground && Math.random() < .5 ? 'back' : 'turn', x: hz * turn, z: -hx * turn, hx, hz }; rest = REST; focus.glide(LONG); focus.fill(.12); snd.whoosh?.(true); hint(WORDS[Math.random() * WORDS.length | 0], 1.4);
  }
  return {
    get now() { return now; }, get k() { return env(); }, set rest(v) { rest = v; },
    // A hand is about to close on you while you run or fly: sometimes it closes on nothing. True if so.
    slip(p) { if (now || rest > 0 || pl.v.length() < 5) return false; if (Math.random() > .55) { rest = 3; return false; } begin(p, false); return true; },
    // list: who is after you, as { p, reach, off }, or nothing if this is no chase. off: out of it for now. busy: your body is doing something else, like running on a wall.
    update(dt, list, busy) {
      clock += dt; rest -= dt; if (now && (now.t += dt) >= LONG) now = null; const won = focus.wins > wins; wins = focus.wins; if (!list) { if (now) { now = null; focus.glide(0); } rest = Math.max(rest, 1); return; } if (!list.length) return;
      if (won && !now && rest < REST - 3.5) { const h = list.reduce((a, b) => a.p.distanceToSquared(pl.p) < b.p.distanceToSquared(pl.p) ? a : b); if (h.p.distanceTo(pl.p) < 12) return begin(h.p, busy); }
      for (const h of list) if (!h.off) {
        const d = h.p.distanceTo(pl.p); let s = seen.get(h.p); if (!s || clock - s.at > .3) seen.set(h.p, s = { d, low: 1e9, rush: 0, at: 0 }); const rate = (s.d - d) / Math.max(dt, 1e-3); s.d = d; s.at = clock;
        if (d > h.reach + WIDE) { s.low = 1e9; s.rush = Math.max(0, s.rush - dt * 12, Math.min(rate, 40)); continue; } s.rush = Math.max(s.rush, Math.min(rate, 40)); s.low = Math.min(s.low, d); // close, and how fast they came
        if (s.low < h.reach + WIDE - .3 && d > s.low + .35 && s.rush > 3.5) { const ok = !now && rest <= 0 && !focus.prompt && pl.v.length() > 3; s.low = 1e9; s.rush = 0; if (ok) return begin(h.p, busy); }
      }
    },
    // Works the pose over. Returns how far you have turned.
    pose(q) {
      const k = env(); if (!now || now.kind === 'plain') return 0; const P = now.kind === 'back' ? BACK : now.kind === 'turn' ? TURN : ROLL; for (const i in P) q[i] = lerp(q[i], P[i], k); if (now.kind === 'back') { q[12] += .5 * now.turn * k; return 0; } return now.kind === 'turn' ? now.turn * 6.283 * smooth((now.t - .06) / (LONG * .72)) : 0;
    },
    get roll() { return now?.kind === 'roll' ? now.turn * 6.283 * smooth((now.t - .06) / (LONG * .74)) : 0; },
    // From the side and a little below, close by, looking at the two of you. W: so that no wall gets in the way.
    frame(cam, W, first, calm) {
      const k = env() * (calm ? .3 : 1); if (k < .01 || first) return; at.copy(pl.p); at.y += pl.fly ? .95 : 1.05; const w = now.t / LONG - .5; let d = 0;
      side.set(now.x + now.hx * (.75 - w * .9), pl.fly ? -.06 : -.16, now.z + now.hz * (.75 - w * .9)).normalize(); for (; d < 3.5; d += .15) { eye.copy(at).addScaledVector(side, d + .3); if (W.blocks(eye.x, eye.y, eye.z) || eye.y < W.floor(eye.x, eye.z, at.y) + .2) break; } if (d < 1.4) return;
      eye.copy(at).addScaledVector(side, d); side.copy(now.p).sub(pl.p).clampLength(0, 2.4).multiplyScalar(.3); at.add(side); cam.position.lerp(eye, k); m4.lookAt(cam.position, at, up); q4.setFromRotationMatrix(m4); cam.quaternion.slerp(q4, k); if (!calm) cam.rotateZ(now.turn * .13 * k);
    }
  };
}
