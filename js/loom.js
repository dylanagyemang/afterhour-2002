// A tower in the air while two beams stand against each other, yours or theirs. It hangs high up behind one of you, far outside the picture from the side.
// So the camera goes behind the other one and looks up along the beams, with both of you in front and the tower over you. Through your own eyes, or with
// films off, you turn your head to it instead and back again. Neither turns you round: your beam stays where it is.
import * as THREE from 'three';
import { clamp, lerp } from './core.js';

const V = THREE.Vector3, IN = [.45, .85], DOWN = 1, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), ease = u => u * u * (3 - 2 * u), DEG = 180 / Math.PI; // seconds there or back, and with softer light shows

export function createLoom({ pl, world, tower, clash, soft }) {
  const T = new V(), c = new V(), p = new V(), q = new V(), d = new V(), e = new V(), keep = new V(); let k = 0, on = false, spot = null, turn = 0, off = 0; // off: how long it has been on its way down
  // Where to stand: on the far side of the two of you as seen from the tower, a little to one side, with as little as possible in the way.
  function stand(h, g) {
    const W = world(), a = h.a; c.copy(pl.p).add(a.p).multiplyScalar(.5).y += 1.2; const w0 = Math.atan2(c.x - g.at.x, c.z - g.at.z), l = pl.p.distanceTo(a.p) / 2; let best = null, least = 9;
    for (const far of [5.5, 3.6]) for (const w of [.4, -.4, .65, -.65, .95, -.95, 1.3, -1.3]) {
      const R = (l + far) * (innerWidth < innerHeight ? 1.2 : 1) + (a.big ? a.h * .6 : 0); p.set(c.x + Math.sin(w0 + w) * R, c.y + .5, c.z + Math.cos(w0 + w) * R); p.y = Math.max(p.y, W.floor(p.x, p.z, p.y + .4) + .7); let n = 0;
      for (let i = 1; i <= 20 && n < 9; i++) { q.lerpVectors(c, p, i / 19); if (W.solid(q.x, q.y, q.z)) n = 9; } for (let i = 1; i <= 24 && n < 9; i++) { q.lerpVectors(p, g.at, i / 40); if (W.solid(q.x, q.y, q.z)) n += .5; }
      n += Math.abs(w) * .4; if (n < least) { least = n; best = p.clone(); }
    } return best;
  }
  return {
    // 0 to 1: how far the head is turned away from where the body faces.
    get away() { return clamp((Math.abs(turn) - .45) / .45, 0, 1); }, get on() { return on; }, get k() { return k; },
    clear() { k = turn = 0; on = false; spot = null; off = 0; },
    update(real) {
      const h = clash.holds, g = h && tower.aloft, was = on; off = g && !tower.grip ? off + real : 0; on = !!g && (off < DOWN || h.st === 'fall'); if (on) { if (!was) { if (k <= 0) T.copy(g.p); spot = h.eye ? stand(h, g) : null; } T.lerp(g.p, 1 - Math.exp(-real * 12)); }
      k = clamp(k + (on ? real : -real) / IN[soft() ? 1 : 0], 0, 1); if (!k) { spot = null; turn = 0; }
    },
    // After the view from the side has been set.
    shot(cam) {
      const h = clash.holds; if (!k || !h) return; const W = world(), u = ease(k); c.copy(pl.p).add(h.a.p).multiplyScalar(.5).y += 1.2; cam.getWorldDirection(keep); if (spot) { q.copy(cam.position).lerp(spot, u); for (let i = 1; i <= 14; i++) { e.lerpVectors(c, q, i / 14); if (W.solid(e.x, e.y, e.z)) { q.lerpVectors(c, q.clone(), Math.max(.25, (i - 1.2) / 14)); break; } } cam.position.copy(q); }
      d.copy(c).sub(cam.position).normalize(); e.copy(T).sub(cam.position).normalize(); const wide = d.angleTo(e) * DEG; d.add(e).normalize(); keep.lerp(d, u).normalize(); cam.up.set(0, 1, 0); cam.lookAt(q.copy(cam.position).add(keep)); cam.fov = lerp(cam.fov, clamp(wide + 36, 58, 92), u); cam.updateProjectionMatrix();
    },
    // After your own view has been set.
    pan(cam) {
      if (!k) return; cam.getWorldDirection(d); e.copy(T).sub(cam.position).normalize(); const u = ease(k), y0 = Math.atan2(d.x, d.z), p0 = Math.asin(clamp(d.y, -1, 1)); let w = wrap(Math.atan2(e.x, e.z) - y0); if (Math.abs(w) > 2.4 && turn && Math.sign(w) !== Math.sign(turn)) w += Math.sign(turn) * Math.PI * 2; // straight behind you: keep turning the way you began
      turn = w * u || 1e-6 * Math.sign(w); const y = y0 + w * u, v = lerp(p0, clamp(Math.asin(clamp(e.y, -1, 1)), -.9, 1.1), u); cam.up.set(0, 1, 0); cam.lookAt(q.set(Math.sin(y) * Math.cos(v), Math.sin(v), Math.cos(y) * Math.cos(v)).add(cam.position));
    }
  };
}
