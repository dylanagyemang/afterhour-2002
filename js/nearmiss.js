// A near miss in slow motion. When somebody who is after you grabs and just does not get you, in tag, a manhunt or a chase, time drags for a moment:
// you bend or spin out of their reach, or roll away in the air. A little film shows it, between two black bars: the view swings out to the side, or ahead of you where walls are close,
// out of your own eyes as well. Only where there is no room at all you look back over your shoulder instead. You keep steering all the while.
import * as THREE from 'three';
import { clamp, lerp } from './core.js';

const V = THREE.Vector3, LONG = 1.9, REST = 7, WIDE = 2.3, WORDS = ['Near miss!', 'So close!', 'Not today!', 'Missed you!'];
const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
// Leaning far back under the arm that comes for you, or a turn on one foot with the arms pulled in. In the air: a tucked roll.
const BACK = { 0: .75, 1: 1.15, 2: -.35, 3: .55, 4: -1.25, 5: -.3, 6: -.95, 7: 1.35, 8: -.25, 9: .95, 10: -.2, 11: -.95, 14: .16, 15: -.16, 16: -.35, 20: .1, 21: .1 }, TURN = { 0: -.9, 1: -.15, 2: -1.9, 3: -.7, 4: .2, 5: -2.0, 6: -.15, 7: .35, 8: -1.0, 9: 1.7, 10: -.05, 11: .12, 13: .18, 19: .5, 20: .8, 21: .8 }, ROLL = { 0: -.35, 1: .1, 2: -1.6, 3: -.35, 4: -.1, 5: -1.6, 6: -.7, 7: 1.2, 8: -.4, 9: .9, 11: .15 };

export function createNearMiss({ pl, focus, snd, hint }) {
  const seen = new WeakMap(), eye = new V(), at = new V(), side = new V(), q4 = new THREE.Quaternion(), m4 = new THREE.Matrix4(), up = new V(0, 1, 0), tmp = new V(), eul = new THREE.Euler(0, 0, 0, 'YXZ'); let now = null, rest = 3, wins = 0, clock = 0, all = [], W0 = null;
  const env = () => !now ? 0 : smooth(now.t / .16) * smooth((LONG - now.t) / .4);
  // Whoever missed you stays in the picture: they lunge, go past just beside you and fall behind again. Only those who can (own: their place is not held by something else).
  function lunge() {
    const { p, h, t } = now; if (!h?.own || t > LONG * .9) return; const u = t / LONG, s = now.side === -1 ? 1 : -1, back = u < .3 ? lerp(now.gap, .75, smooth(u / .3)) : u < .55 ? lerp(.75, -.35, smooth((u - .3) / .25)) : lerp(-.35, 4.5, smooth((u - .55) / .4)), out = lerp(.3, .95, smooth(u / .5));
    tmp.set(pl.p.x - now.hx * back + now.x * s * out, pl.p.y, pl.p.z - now.hz * back + now.z * s * out); if (W0) { if (W0.blocks(tmp.x, tmp.y + 1, tmp.z)) return; if (!pl.fly) { const f = W0.floor(tmp.x, tmp.z, tmp.y + .6); if (Math.abs(f - tmp.y) < 1.2) tmp.y = f; } } p.copy(tmp);
  }
  function begin(p, busy) {
    const s = side.copy(pl.p).sub(p).setY(0); if (s.lengthSq() < .01) s.set(Math.sin(pl.face), 0, Math.cos(pl.face)); s.normalize(); const v = pl.v, turn = Math.sign(s.x * v.z - s.z * v.x) || 1, l = Math.hypot(v.x, v.z), hx = l > 2 ? v.x / l : -s.x, hz = l > 2 ? v.z / l : -s.z;
    now = { t: 0, p, turn, kind: busy ? 'plain' : pl.fly ? 'roll' : pl.ground && Math.random() < .5 ? 'back' : 'turn', x: hz * turn, z: -hx * turn, hx, hz, h: all.find(h => h.p === p), gap: clamp(pl.p.distanceTo(p), 1, 3) }; rest = REST; focus.glide(LONG); focus.fill(.12); snd.whoosh?.(true); hint(WORDS[Math.random() * WORDS.length | 0], 1.4);
  }
  // No room beside you: you look back over your shoulder at whoever has just missed you, and ahead again before you run on.
  function glance(cam, k) { const p = tmp.copy(now.p); p.y += 1.35; p.sub(cam.position); const to = Math.atan2(-p.x, -p.z), up0 = clamp(Math.atan2(p.y, Math.hypot(p.x, p.z)), -.7, .7); eul.setFromQuaternion(cam.quaternion, 'YXZ'); let by = Math.atan2(Math.sin(to - eul.y), Math.cos(to - eul.y)); if (Math.abs(by) > 2.6) by = Math.abs(by) * now.turn; eul.y += by * k; eul.x += (up0 - eul.x) * k; cam.quaternion.setFromEuler(eul); return 0; }
  // Where the view stands: 1 and -1 beside you, 2 ahead and looking back, 3 above and ahead. w: -.5 to .5, it travels along while you pass.
  const way = (s, w) => s < 2 ? side.set(now.x * s + now.hx * (.75 - w * .9), pl.fly ? -.06 : -.16, now.z * s + now.hz * (.75 - w * .9)).normalize() : side.set(now.hx + now.x * (.35 + w * .5), s > 2 ? 1.1 : .12, now.hz + now.z * (.35 + w * .5)).normalize();
  function reach(W, dir) { let d = 0; for (; d < 3.5; d += .15) { eye.copy(at).addScaledVector(dir, d + .3); if (W.blocks(eye.x, eye.y, eye.z) || eye.y < W.floor(eye.x, eye.z, at.y) + .2) break; } return d; }
  return {
    get now() { return now; }, get k() { return env(); }, set rest(v) { rest = v; },
    // A hand is about to close on you while you run or fly: sometimes it closes on nothing. True if so.
    slip(p) { if (now || rest > 0 || pl.v.length() < 5) return false; if (Math.random() > .75) { rest = 2; return false; } begin(p, false); return true; },
    // list: who is after you, as { p, reach, off, own }, or nothing if this is no chase. off: out of it for now. busy: your body is doing something else, like running on a wall.
    update(dt, list, busy) {
      clock += dt; rest -= dt; all = list || []; if (now && (now.t += dt) >= LONG) now = null; if (now && list) lunge(); const won = focus.wins > wins; wins = focus.wins; if (!list) { if (now) { now = null; focus.glide(0); } rest = Math.max(rest, 1); return; } if (!list.length) return;
      if (won && !now && rest < REST - 1.5) { const h = list.reduce((a, b) => a.p.distanceToSquared(pl.p) < b.p.distanceToSquared(pl.p) ? a : b); if (h.p.distanceTo(pl.p) < 12) { focus.tidy(); return begin(h.p, busy); } }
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
    // Returns how far the view is from you, so that your body shows once it is outside. From the side and a little below, close by, looking at the two of you. W: so that no wall gets in the way.
    frame(cam, W, first, calm) {
      W0 = W;      const k = first ? env() : env() * (calm ? .3 : 1); if (k < .01) return 0; at.copy(pl.p); at.y += pl.fly ? .95 : 1.05; const w = now.t / LONG - .5; let d = 0;
      if (now.side === undefined) { let best = 0; now.side = 0; for (const s of [1, -1, 2, 3]) { const r = reach(W, way(s, 0)); if (r > 1.7 && r > best + .4) { best = r; now.side = s; } if (best > 2.2 && s !== 1) break; } }
      if (!now.side) return first ? glance(cam, k) : 0; d = reach(W, way(now.side, w)); if (d < 1.1) return first ? glance(cam, k) : 0;
      eye.copy(at).addScaledVector(side, d); side.copy(now.p).sub(pl.p).clampLength(0, 2.4).multiplyScalar(.42); at.add(side); cam.position.lerp(eye, k); m4.lookAt(cam.position, at, up); q4.setFromRotationMatrix(m4); cam.quaternion.slerp(q4, k); const fov = lerp(cam.fov, cam.aspect < .8 ? 68 : 50, k * .5); if (Math.abs(fov - cam.fov) > .05) { cam.fov = fov; cam.updateProjectionMatrix(); } if (!calm) cam.rotateZ(now.turn * .13 * k); return first ? cam.position.distanceTo(at) : 9;
    }
  };
}
