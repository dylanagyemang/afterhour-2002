// The storms that come with midnight in 1982 (dry, in fog) and in 2602 (in the rain): forked lightning over the water and the towers, thunder rolling in after it.
// The light swells and dies away. It never flickers: one strike has at most two soft pulses and the next is at least seven seconds off.
import * as THREE from 'three';
import { Beams, G, lerp } from './core.js';

const PARTS = 90, WHITE = new THREE.Color('#cfe0ff'), ease = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export function createStorm(scene, world, thunder) {
  const bolt = new Beams(PARTS), tmp = new THREE.Vector3(), segs = []; bolt.mesh.visible = false; bolt.mesh.frustumCulled = false; scene.add(bolt.mesh);
  let clock = 1e9, wait = 5, strong = 1, strikes = 0;
  function fork(from, to, width, rough, branches) { // a crooked line from the cloud down, with arms that give out on the way
    const n = Math.max(4, Math.round(from.distanceTo(to) / 13)), a = from.clone(), drift = new THREE.Vector3();
    for (let i = 1; i <= n && segs.length < PARTS; i++) {
      drift.multiplyScalar(.6).add(tmp.set(Math.random() - .5, 0, Math.random() - .5).multiplyScalar(rough)); const k = i / n, b = from.clone().lerp(to, k).addScaledVector(drift, 1 - k * k);
      segs.push({ a: a.clone(), b, w: width * (1 - .45 * k) }); if (branches && i > 1 && i < n - 1 && Math.random() < .3) { branches--; fork(b, b.clone().add(tmp.set((Math.random() - .5) * 150, -40 - Math.random() * 70, (Math.random() - .5) * 150)), width * .5, rough * .8, 0); } a.copy(b);
    }
  }
  function strike(at) {
    segs.length = 0; strikes++; const to = new THREE.Vector3(); let best = 0;
    if (strikes % 3 === 0) for (let i = 0; i < 60; i++) { const a = Math.random() * 6.283, d = 90 + Math.random() * 190, x = at.x + Math.sin(a) * d, z = at.z + Math.cos(a) * d, y = world.floor(x, z, 400); if (y > best) { best = y; to.set(x, y, z); } } // every third one finds a tower
    if (best < 40) { const a = Math.random() * 6.283, d = 420 + Math.random() * 260; to.set(at.x + Math.sin(a) * d, 0, at.z + Math.cos(a) * d); }
    const far = Math.hypot(to.x - at.x, to.z - at.z), from = to.clone().add(tmp.set((Math.random() - .5) * 120, 0, (Math.random() - .5) * 120)); from.y = 330 + Math.random() * 60; fork(from, to, Math.max(1.1, far * .0068), Math.max(9, far * .035), 4);
    G.uBolt.value.set(to.x - at.x, far * .35, to.z - at.z).normalize(); strong = far < 300 ? 1 : .8; clock = 0; wait = 7 + Math.random() * 10; thunder(Math.min(4, .25 + far / 170), strong);
  }
  return {
    strike, get wait() { return wait; }, get light() { return G.uFlash.value; }, get strikes() { return strikes; },
    // force 0 to 1: how much of a storm there is. at: whoever is watching.
    update(dt, force, at, calm) {
      clock += dt; if (force > .7) { if ((wait -= dt) <= 0) strike(at); } else wait = Math.max(wait, 3);
      const pulse = t => t < 0 ? 0 : ease(0, .1, t) * Math.exp(-Math.max(0, t - .1) / .24), glow = ease(0, .9, clock) * (1 - ease(.9, 2.8, clock)); // softer light shows: one slow, dim glow and no bolt
      G.uFlash.value = force * strong * (calm ? glow * .16 : Math.min(1, pulse(clock) + .45 * pulse(clock - .6)));
      const lit = calm ? 0 : force * Math.min(1, pulse(clock) * 1.3 + .3 * pulse(clock - .6)); bolt.mesh.visible = lit > .01; if (!bolt.mesh.visible) return;
      for (let i = 0; i < PARTS; i++) { const s = segs[i]; if (!s) { bolt.set(i, at, tmp.set(0, 1, 0), 0, 0, 0, WHITE, 0); continue; } tmp.subVectors(s.b, s.a); const l = tmp.length() || 1; bolt.set(i, s.a, tmp.divideScalar(l), l * 1.5, s.w, s.w * lerp(1, .85, i / PARTS), WHITE, lit * 1.6); } bolt.done();
    }
  };
}
