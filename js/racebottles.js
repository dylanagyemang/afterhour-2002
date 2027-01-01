// The Goons in the Warren race. Break a window there and nobody calls the police: for a while they lean out of other windows further on and throw beer
// bottles at you. A red ring shows where a bottle will be when it gets to you, so you can swerve out of it. A hit slows you down for a moment.
import * as THREE from 'three';
import { clamp, mat } from './core.js';
import { Jet } from './jets.js';
import { crewman } from './goons.js';
import { armsGeo } from './goonwear.js';

const V = THREE.Vector3, UP = new V(0, 1, 0), WIND = .6, FLY = .8, DROP = 9, MAD = 22, GAP = [4.4, 3.3, 2.5]; // winding up, in the air, how it falls, how long they stay angry, seconds between bottles
export function createBottles(scene, pl, { hint, snd, world, goons, pop }) {
  let anger = 0, left = 0, wait = 0, dazed = 0, had = false, crew = null, turn = 0;
  const q = new V(), S = new V(), T = new V(), a = new V(), b = new V(), tmp = new V();
  function call() {
    if (crew) return; const ringG = new THREE.RingGeometry(.8, 1, 40), skin = mat({ side: THREE.DoubleSide, uniforms: { uEra: { value: 0 } } });
    crew = [0, 1].map(n => { const j = new Jet(50 + n); j.wear(crewman(n ? 'lookout' : 'bottler', n)); j.lend(); const jar = new THREE.Mesh(armsGeo('bottle'), skin), ring = new THREE.Mesh(ringG, new THREE.MeshBasicMaterial({ color: '#ff3a1c', transparent: true, opacity: 0, depthWrite: false, depthTest: false, side: THREE.DoubleSide })); jar.frustumCulled = ring.frustumCulled = false; jar.visible = ring.visible = false; ring.renderOrder = 9; ring.layers.set(1); scene.add(jar, ring); return { j, jar, ring, st: '', t: 0, n: new V(), p: new V(), v: new V(), to: new V(), live: false, air: 0 }; });
  }
  function clear() { anger = left = dazed = 0; had = false; for (const c of crew || []) { c.st = ''; c.live = false; c.j.hide(); c.jar.visible = c.ring.visible = false; } }
  const free = (W, a, b) => { const l = a.distanceTo(b), n = Math.ceil(l / .5); for (let i = 1; i < n; i++) { tmp.lerpVectors(a, b, i / n); if (W.solid(tmp.x, tmp.y, tmp.z)) return false; } return true; };
  // A wall beside the path, far enough ahead for the bottle to get there, that you can see from here.
  function place(c, r, W) {
    a.copy(pl.p).setY(pl.p.y + 1); const first = clamp(pl.v.length() * (WIND + FLY) + 5, 14, 34);
    for (let d = first; d > 9; d -= 3) {
      r.point(r.run, r.s + d, q); r.heading(r.run, r.s + d, T); S.set(T.z, 0, -T.x); if (Math.abs(S.x) > Math.abs(S.z)) S.set(Math.sign(S.x), 0, 0); else S.set(0, 0, Math.sign(S.z)); if (Math.random() < .5) S.negate();
      for (const way of [1, -1]) for (let w = .8; w < 4.5; w += .15) {
        const x = q.x + S.x * way * w, z = q.z + S.z * way * w; if (!W.solid(x, q.y, z)) continue;
        if (![-1.1, .7].every(y => W.solid(x + S.x * way * .3, q.y + y, z + S.z * way * .3)) || ![-.5, .5].every(o => W.solid(x + S.z * o + S.x * way * .3, q.y, z + S.x * o + S.z * way * .3))) break;
        c.n.copy(S).multiplyScalar(-way); b.set(x, q.y + .3, z).addScaledVector(c.n, .8); if (!free(W, a, b)) break; c.j.p.set(x, q.y - 1.05, z).addScaledVector(c.n, -.12); return true;
      }
    }
    return false;
  }
  function pose(c, time) { // leaning out with the arm back, then over the top
    const g = c.j.goal; g.fill(0); g[1] = .35; g[2] = -.5; const u = clamp(c.t / (WIND * .7), 0, 1); if (c.st === 'wind') { g[3] = -.6 - 2.45 * u; g[4] = -.25; g[5] = -1.2 * u; g[0] = -1.1 * u; g[12] = .45 * u; } else { const v = clamp(c.t / .16, 0, 1); g[3] = -3.05 + 2.35 * v; g[4] = -.1; g[5] = -1.2 + v; g[0] = -1.1 + 1.4 * v; g[12] = .45 - .9 * v; } g[16] = .15 * Math.sin(time * 2);
  }
  return {
    get slow() { return dazed > 0 ? 1 - .5 * Math.min(1, dazed / .9) : 1; }, get mad() { return anger > 0; }, get had() { return had; }, get crew() { return crew; }, clear,
    glass() {
      if (!goons()) return hint('Glass costs you speed. Let go of Boost before the bends.', 3); call(); if (!anger) hint('That was a window of the Goons! They throw bottles at you for a while. Swerve out of the red ring.', 5);
      anger = Math.min(3, anger + 1); left = MAD; wait = anger > 1 ? Math.min(wait, 1.5) : 1.2 + Math.random();
    },
    // Once for every picture. dt is 0 while nothing moves. r: see js/racelaw.js.
    run(dt, time, parent, r, cam) {
      if (!crew) return; const W = world(); dazed = Math.max(0, dazed - dt);
      if (anger && (left -= dt) <= 0) anger = 0;
      if (anger && dt && (wait -= dt) <= 0) { const c = crew[turn % 2]; if (c.st || c.live || !place(c, r, W)) wait = .25; else { turn++; c.st = 'wind'; c.t = 0; c.j.face = Math.atan2(c.n.x, c.n.z); snd.whoosh?.(false); wait = GAP[anger - 1] * (.6 + Math.random() * .9); } }
      for (const c of crew) {
        if (c.st) {
          c.t += dt; const want = Math.atan2(pl.p.x - c.j.p.x, pl.p.z - c.j.p.z), base = Math.atan2(c.n.x, c.n.z), o = clamp(Math.atan2(Math.sin(want - base), Math.cos(want - base)), -1.1, 1.1); c.j.face = base + o;
          if (c.st === 'wind' && c.t >= WIND) { // to where you will be, give or take
            c.st = 'thrown'; c.t = 0; c.live = true; c.air = 0; c.p.copy(c.j.p).addScaledVector(c.n, .7).addScaledVector(UP, 1.7); a.copy(pl.p).setY(pl.p.y + .9); r.point(r.run, r.s, q); if (q.distanceTo(a) < 2.6) { q.subVectors(a, q); r.point(r.run, r.s + pl.v.length() * FLY, c.to); c.to.addScaledVector(q, .5); } else c.to.copy(a).addScaledVector(pl.v, FLY); c.to.add(tmp.set(Math.random() - .5, (Math.random() - .5) * .6, Math.random() - .5)); /* round the corner, if you follow the path */ for (let k = 0; k < 20 && !free(W, c.p, c.to); k++) c.to.lerp(a, .12); /* not behind a wall */
            c.v.copy(c.to).sub(c.p).divideScalar(FLY); c.v.y += DROP * FLY / 2; snd.whoosh?.(true);
          }
          if (c.st === 'thrown' && c.t > 1.1) { c.st = ''; c.j.hide(); } else { pose(c, time); c.j.tilt = .5 * clamp(c.st === 'wind' ? c.t / .25 : (1.1 - c.t) / .3, 0, 1); c.j.show(dt, parent, null); }
        }
        c.jar.visible = c.live || c.st === 'wind'; c.ring.visible = c.live && c.air < FLY;
        if (c.st === 'wind') { c.jar.position.copy(c.j.p).addScaledVector(c.n, .25).addScaledVector(UP, 1.95); c.jar.rotation.set(-1.9, c.j.face, 0); }
        if (!c.live) continue; c.air += dt; c.v.y -= DROP * dt; c.p.addScaledVector(c.v, dt); c.jar.position.copy(c.p); c.jar.rotation.set(c.air * 13, c.j.face, 0);
        const k = clamp(c.air / FLY, 0, 1); c.ring.position.copy(c.to); c.ring.lookAt(cam); c.ring.scale.setScalar(1.9 - .9 * k); c.ring.material.opacity = .25 + .6 * k;
        b.copy(pl.p).setY(pl.p.y + .9); if (c.p.distanceTo(b) < 1.15) { c.live = false; had = true; dazed = 2.2; pl.v.multiplyScalar(.45); pop?.(c.p, tmp.copy(c.v).negate().normalize(), false); snd.hit?.(.6); snd.noise?.('highpass', 3800, 2200, .22, .3); hint('A bottle got you. You are slower for a moment.', 2.2); }
        else if (c.air > FLY * .9 && W.solid(c.p.x, c.p.y, c.p.z) || c.air > FLY + 1) { c.live = false; if (c.air <= FLY + 1) { pop?.(tmp.copy(c.p).addScaledVector(c.v, -.02), S.copy(c.v).negate().normalize(), false); if (c.p.distanceTo(b) < 25) snd.noise?.('highpass', 3800, 2200, .16, .18); } }
        if (!c.live) c.jar.visible = c.ring.visible = false;
      }
    }
  };
}
