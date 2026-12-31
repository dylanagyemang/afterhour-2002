// Looking for somebody in a club. Bumping into people tells you nothing: you walk up to one, face them, and take a proper look. A ring on the floor
// and a small arrow over their head show whom you would pick. Bother too many who have nothing to do with it and the bouncer has enough of you. Used by js/bounty.js.
import * as THREE from 'three';
import { clamp, lerp } from './core.js';

const V = THREE.Vector3, NEAR = 2.9, LONG = .85, WRONG = ['Not them. They would like to go on dancing.', 'Not them either. They turn their back on you.', 'Wrong again. People are starting to stare.', 'No. They wave at the door.'];

export function createSearch(scene, { pl, cam, first, hint, snd }) {
  const tmp = new V(), look = new V(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new V(), P = new V(), E = new THREE.Euler();
  const mark = new THREE.Mesh(new THREE.TorusGeometry(.46, .022, 6, 40).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#8fe6ff', transparent: true, depthWrite: false, opacity: .9 })); mark.visible = false; mark.renderOrder = 6; mark.userData.wreck = true; scene.add(mark);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(.075, .17, 4).rotateX(Math.PI), mark.material); tip.position.y = 2.12; tip.renderOrder = 6; tip.userData.wreck = true; mark.add(tip);
  let now = null; // { c, them, wrong, most, asked, pick, eye }: pick is who you face, eye is how long you have been looking at them
  // Who stands there: number i of the crowd, or the one you are after for -1.
  const where = (i, o) => i < 0 ? o.copy(now.them.p) : o.fromArray(now.c.folk.instanceMatrix.array, i * 16 + 12).applyMatrix4(now.c.folk.matrixWorld);
  function choose() {
    if (first()) cam.getWorldDirection(look); else look.set(-Math.sin(pl.yaw), 0, -Math.cos(pl.yaw)); look.setY(0).normalize(); let best = null, k = -1e9;
    for (let i = -1; i < now.c.folk.count; i++) { if (now.asked.has(i)) continue; where(i, tmp); if (Math.abs(tmp.y - pl.p.y) > 1.2) continue; const x = tmp.x - pl.p.x, z = tmp.z - pl.p.z, d = Math.hypot(x, z); if (d > NEAR || d < .05) continue; const a = (x * look.x + z * look.z) / d; if (a < .72) continue; const v = a * 3 - d * .55 + (now.pick === i ? .18 : 0); if (v > k) { k = v; best = i; } } return best;
  }
  // They stop and turn to you.
  function turn(i) { const f = now.c.folk; if (i < 0) return; f.getMatrixAt(i, M); M.decompose(P, Q, S); tmp.copy(pl.p).applyMatrix4(M.copy(f.matrixWorld).invert()); E.set(0, Math.atan2(tmp.x - P.x, tmp.z - P.z), 0); f.setMatrixAt(i, M.compose(P, Q.setFromEuler(E), S)); f.instanceMatrix.needsUpdate = true; }
  const api = {
    get on() { return !!now; }, get now() { return now; }, get pick() { return now ? now.pick : null; }, get looking() { return !!now && now.eye > 0; },
    // c: the club, them: { p }. found: it is them. out: thrown out.
    begin(c, them, { found, out }) { now = { c, them, found, out, wrong: 0, most: Math.random() < .5 ? 4 : 5, asked: new Set(), pick: null, eye: 0 }; c.folk.updateWorldMatrix(true, false); },
    // The key. True if it was meant for this.
    look() { if (!now || now.pick === null) return false; if (now.eye > 0) return true; now.eye = .001; snd.tick?.(true); turn(now.pick); pl.v.set(0, 0, 0); return true; },
    update(dt) {
      const n = now; if (!n) return; if (!n.c.inside(pl.p)) { n.pick = null; n.eye = 0; return; } if (n.eye <= 0) { n.pick = pl.fly ? null : choose(); return; }
      where(n.pick, tmp); const d = Math.hypot(tmp.x - pl.p.x, tmp.z - pl.p.z); if (d > NEAR + .8) { n.eye = 0; return hint('Stay with them for a moment to see their face.', 2); } pl.face = Math.atan2(tmp.x - pl.p.x, tmp.z - pl.p.z); if ((n.eye += dt) < LONG) return;
      n.eye = 0; const i = n.pick; n.pick = null; if (i < 0) return n.found(); n.asked.add(i); n.wrong++; snd.tick?.(false); if (n.wrong >= n.most) return n.out();
      hint(n.wrong === n.most - 1 ? 'Not them. The bouncer is watching you now: one more and you are out!' : `${WRONG[(n.wrong - 1) % WRONG.length]}${n.wrong > 1 ? ' The bouncer looks over.' : ''}`, 3);
    },
    // A hand on their shoulder.
    pose(q) { if (!now || now.eye <= 0) return; const k = clamp(Math.min(now.eye / .16, (LONG - now.eye) / .12), 0, 1), s = (i, v) => { q[i] = lerp(q[i], v, k); }; s(3, -1.3); s(4, .05); s(5, -.35); s(0, -.1); s(2, -.3); s(11, .16); s(16, .12); s(10, -.03); },
    draw(t, shown) { const up = shown && now && now.pick !== null; mark.visible = !!up; if (!up) return; where(now.pick, tmp); mark.position.copy(tmp).setY(tmp.y + .06); const k = now.eye > 0 ? 1 - .35 * clamp(now.eye / LONG, 0, 1) : 1 + Math.sin(t * 2.4) * .04; mark.scale.set(k, 1, k); mark.material.color.set(now.eye > 0 ? '#ffd36a' : '#8fe6ff'); },
    clear() { now = null; mark.visible = false; }
  }; return api;
}
