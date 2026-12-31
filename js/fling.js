// What you throw while you run after somebody, with nothing but an open hand. A blast is a wave of pressed air: your arm goes back, snaps out, and it runs
// along the street and breaks the ground up under their feet. Rubble is a piece of the street: your hand comes up, the piece tears loose and comes up with
// it, then you hurl it at the ground where they are about to be. And how somebody trips over that and gets up again. Used by js/bounty.js and js/cores.js.
import * as THREE from 'three';
import { Beams, clamp, lerp } from './core.js';
import { mirror, pose } from './kata.js';
import { rest } from './fall.js';
import { sees } from './loot.js';

const V = THREE.Vector3, UP = new V(0, 1, 0), SPEED = 95, SHOTS = 3, ROCKS = 2, WIND = .13, LIFT = .4;
export const RELOAD = { blast: .5, rock: 4 }, CHARGES = 3, REFILL = 3.6, REACH = 3.3; // CHARGES: blasts in a row, REFILL: seconds until one of them is back. RELOAD: seconds between two of
// them. REACH: how far from where the rock lands somebody still trips.
export const RANGE = { blast: 28, rock: 22 }; // how far each of them carries, in metres
const ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, ARMS = [0, 1, 2, 3, 4, 5, 12, 16, 20, 21];
// seconds, pose. Only the arms and the twist of the body: your legs go on running.
const MOVES = {
  blast: [[0, null], [.11, pose({ aL: -1, sL: .35, eL: -.9, aR: .75, sR: -.35, eR: -2.1, turn: -.55, nod: -.05, gL: .3, gR: .5 }, {})], [.19, pose({ aL: .6, sL: .5, eL: -1.4, aR: -1.68, sR: .02, eR: 0, turn: .6, nod: -.1, gL: .6, gR: 0 }, {})], [.4, pose({ aL: .5, sL: .5, eL: -1.4, aR: -1.6, sR: .04, eR: -.03, turn: .5, gL: .6, gR: 0 }, {})], [.62, null]],
  rock: [[0, null], [.12, pose({ aL: -.5, sL: .5, eL: -.7, aR: .15, sR: -.55, eR: -.25, turn: -.35, nod: .2, gL: .3, gR: .1 }, {})], [.33, pose({ aL: -1.35, sL: .15, eL: -.35, aR: -2.75, sR: -.35, eR: -.9, turn: -.6, nod: -.2, gL: 0, gR: .5 }, {})], [.45, pose({ aL: .7, sL: .55, eL: -1.2, aR: -1.35, sR: .15, eR: -.08, turn: .7, nod: .1, gL: .5, gR: 0 }, {})], [.6, pose({ aL: .5, sL: .5, eL: -1.2, aR: -.75, sR: .3, eR: -.2, turn: .6, gL: .5, gR: .1 }, {})], [.86, null]]
};

/* ---------- tripping ---------- */
// Head first over the broken ground, sliding on the chest, then up again on both hands.
const TRIP = [[0, pose({ aL: -1.2, sL: .6, eL: -.5, aR: -.6, sR: -.7, eR: -.6, tL: .5, kL: 1.2, tR: -.5, kR: .5, lean: .3, nod: -.2 }, {}), .25], [.2, pose({ aL: -2.5, sL: .5, eL: -.4, aR: -2.2, sR: -.6, eR: -.5, tL: .45, kL: .9, tR: .1, kR: 1.3, lean: .15, nod: -.4 }, {}), 1.15], [.38, pose({ aL: -2.6, sL: .5, eL: -.7, aR: -2.3, sR: -.55, eR: -.6, tL: .15, kL: .9, tR: .05, kR: .5, nod: -.35 }, {}), 1.52], [.85, pose({ aL: -2.4, sL: .5, eL: -.8, aR: -2.1, sR: -.5, eR: -.8, tL: .05, kL: .4, tR: .02, kR: .15, nod: -.2 }, {}), 1.52], [1.15, pose({ aL: -1.5, sL: .3, eL: -.5, aR: -1.4, sR: -.3, eR: -.5, tL: -.6, kL: 1.5, tR: .05, kR: .5, lean: .1, nod: -.3 }, {}), 1.05], [1.45, pose({ aL: -.5, sL: .3, eL: -.7, aR: -.3, sR: -.3, eR: -.7, tL: -1.1, kL: 1.5, tR: .4, kR: 1.2, lean: .45 }, {}), .25]];
for (const k of TRIP) k.push(mirror(k[1]));
export const TRIPPED = 1.55;
const lie = { tilt: 0, up: 0 };
export function sprawl(q, t, side) {
  let i = 0; while (i < TRIP.length - 2 && t >= TRIP[i + 1][0]) i++; const a = TRIP[i], b = TRIP[i + 1], e = ease((t - a[0]) / (b[0] - a[0])), m = side > 0 ? 1 : 3; for (let n = 0; n < 26; n++) q[n] = lerp(a[m][n], b[m][n], e); q[25] = t < .5 ? .8 : .1; lie.tilt = lerp(a[2], b[2], e); return lie;
}
// After jet.show(): the lowest part of them touches the ground.
export const settle = jet => { jet.group.position.y += rest(jet.pose, jet.tilt, 0); };
// Off balance for a moment, arms out, still on their feet.
export function stumble(q, k, t) { const s = Math.sin(t * 17) * .4; q[0] = lerp(q[0], -.7 + s, k); q[1] = lerp(q[1], 1.15, k); q[2] = lerp(q[2], -.4, k); q[3] = lerp(q[3], -.7 - s, k); q[4] = lerp(q[4], -1.15, k); q[5] = lerp(q[5], -.4, k); q[11] = lerp(q[11], .55, k); q[13] += Math.sin(t * 9) * .22 * k; q[10] -= .12 * k; }

export function createFling(scene, pl, { snd, cam, wreck, soft, near3 }) {
  const tmp = new V(), dir = new V(), side = new V(), at = new V(), M = new THREE.Matrix4(), ICE = new THREE.Color('#bfeaff'), root = new THREE.Group(); root.visible = false; scene.add(root);
  const shots = Array.from({ length: SHOTS }, () => ({ life: 0, p: new V(), v: new V(), trod: 0 })), rocks = Array.from({ length: ROCKS }, (_, i) => ({ st: '', t: 0, T: 0, p: new V(), from: new V(), to: new V(), n: i })), rings = Array.from({ length: 5 }, () => ({ t: 9, p: new V(), d: new V(), r: 1 })); let ringN = 0;
  let cast = null, turn = 0, reload = 0, heavy = 0, thrown = 0, charges = CHARGES, fill = 0; // cast: { kind, t, sent, list, w, pit }
  /* ---- how it looks ---- */
  // Pressed air seen from any side: a pale rim, hardly anything in the middle, and rings that run outwards.
  const airM = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { k: { value: 0 }, u: { value: 0 } }, vertexShader: 'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float k,u;varying vec2 q;void main(){float r=length(q),e=smoothstep(.55,.94,r)*smoothstep(1.,.95,r),w=.5+.5*sin(r*26.-u*30.);gl_FragColor=vec4(.86,.95,1.,clamp(k*(e*.8+.1*w*smoothstep(1.,.3,r)+.05*step(r,1.)),0.,.9));}' });
  const plate = new THREE.CircleGeometry(1, 40), disc = () => { const m = new THREE.Mesh(plate, airM()); m.frustumCulled = false; m.renderOrder = 6; m.visible = false; m.userData.wreck = true; root.add(m); return m; };
  for (const s of shots) s.m = [disc(), disc()]; for (const r of rings) r.m = disc(); const lines = new Beams(SHOTS * 3); lines.mesh.userData.wreck = true; root.add(lines.mesh);
  const stoneG = (() => { const g = new THREE.IcosahedronGeometry(.62, 1), p = g.attributes.position, n = p.count, z = new Map(); for (let i = 0; i < n; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(2)).join(); if (!z.has(k)) z.set(k, .72 + Math.random() * .5); const s = z.get(k); p.setXYZ(i, p.getX(i) * s * 1.15, p.getY(i) * s * .8, p.getZ(i) * s); } g.computeVertexNormals(); return g; })();
  // The city lights itself, so a plain material would stay black: this one brings its own light from above.
  const chipG = new THREE.IcosahedronGeometry(.13, 0), rockM = new THREE.ShaderMaterial({ vertexShader: 'varying vec3 n,w;void main(){n=mat3(modelMatrix)*normal;vec4 p=modelMatrix*vec4(position,1.);w=position;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: 'varying vec3 n,w;float h(vec3 p){return fract(sin(dot(floor(p),vec3(12.9,78.2,37.7)))*43758.5);}void main(){vec3 N=normalize(n);float l=.32+.5*max(dot(N,normalize(vec3(.35,.85,.4))),0.)+.14*N.y;gl_FragColor=vec4(vec3(.47,.45,.41)*l*(.86+.28*h(w*9.)),1.);}' });
  for (const r of rocks) { r.g = new THREE.Group(); r.g.add(new THREE.Mesh(stoneG, rockM)); r.bits = Array.from({ length: 7 }, () => { const m = new THREE.Mesh(chipG, rockM); r.g.add(m); return m; }); r.g.visible = false; r.g.userData.wreck = true; root.add(r.g); }
  function ripple(p, d, r) { const o = rings[ringN++ % rings.length]; o.p.copy(p); o.d.copy(d); o.r = r; o.t = 0; }
  function hoop(m, p, d, r, k, u) { m.visible = k > .01; if (!m.visible) return; m.position.copy(p); m.quaternion.setFromRotationMatrix(M.lookAt(tmp.copy(p).add(d), p, Math.abs(d.y) > .95 ? side.set(1, 0, 0) : UP)); m.scale.setScalar(r); m.material.uniforms.k.value = k * (soft() ? .5 : 1); m.material.uniforms.u.value = u; }

  /* ---- who it is meant for ---- */
  // list: [{ p, v, mach, hide }]. The one nearest to where you look, if there is a way through to them.
  function mark(o) {
    cam.getWorldDirection(dir); let best = null, s = near3(1, 0, 0) ? .72 : .86; for (const a of o.list()) { if (a.hide) continue; tmp.copy(a.p).setY(a.p.y + 1).sub(cam.position); const l = tmp.length(), k = tmp.dot(dir) / (l || 1) + (l < 16 ? .08 : 0); if (a.p.distanceTo(pl.p) > RANGE[o.kind] + 1.5 || k < s || !sees(o.w, side.copy(pl.p).setY(pl.p.y + 1.5), at.copy(a.p).setY(a.p.y + 1))) continue; s = k; best = a; } return best;
  }
  const hand = o => o.copy(pl.p).add(tmp.set(Math.sin(pl.face) * .75 - Math.cos(pl.face) * .22, 1.42, Math.cos(pl.face) * .75 + Math.sin(pl.face) * .22));
  const ahead = (a, sec) => at.copy(a.p).addScaledVector(a.v, a.mach ? sec * .25 : Math.min(.9, sec));
  // Is anybody within reach of it at all? True as well if there is nobody to hit.
  const reaches = (kind, l) => { l = l.filter(a => !a.hide && !a.away); return !l.length || l.some(a => a.p.distanceTo(pl.p) <= RANGE[kind]); };
  function send() {
    const o = cast, a = o.at || mark(o); o.sent = true; thrown++;
    if (o.kind === 'blast') {
      const s = shots.find(q => q.life <= 0) || shots[0]; hand(s.p); if (a) { ahead(a, a.p.distanceTo(s.p) / SPEED); at.y += .55; dir.copy(at).sub(s.p).normalize(); } else cam.getWorldDirection(dir); s.v.copy(dir).multiplyScalar(SPEED); s.life = 1.05; s.far = o.at ? 90 : RANGE.blast + 5; s.pit = o.pit; s.w = o.w; s.trod = 0; s.asked = !!o.at; s.miss = null; s.home = o.at || null; ripple(s.p, dir, 1.5); snd.whoosh?.(true); snd.noise?.('lowpass', 1300, 90, .32, .4); return;
    }
    const r = o.rock; if (!r || r.st !== 'lift') return; r.st = 'fly'; r.t = 0; r.from.copy(r.p); if (a) { r.T = clamp(a.p.distanceTo(r.p) / 58, .22, .95); r.to.copy(ahead(a, r.T)); r.high = a.p.y - o.w.floor(a.p.x, a.p.z, a.p.y + .5) > 1; } else { cam.getWorldDirection(dir); let l = 6; while (l < RANGE.rock && !o.w.solid(pl.p.x + dir.x * l, pl.p.y + 1.4 + dir.y * l, pl.p.z + dir.z * l)) l += 1; r.to.copy(pl.p).addScaledVector(dir, l - 1); r.T = clamp(l / 58, .22, .9); r.high = false; }
    if (!r.high) r.to.y = o.w.floor(r.to.x, r.to.z, r.to.y + 1.5); else r.to.y += 1; snd.whoosh?.(true); snd.noise?.('bandpass', 500, 160, .35, .35, 1);
  }
  function lift(o) { // it comes up out of the street beside you
    const r = rocks.find(q => !q.st) || rocks[0]; o.rock = r; Object.assign(r, { st: 'lift', t: 0, pit: o.pit, w: o.w }); r.p.copy(pl.p); snd.noise?.('lowpass', 220, 60, .4, .5); snd.hit?.(.35); const g = o.w.floor(pl.p.x, pl.p.z, pl.p.y + .5); if (!o.pit && pl.p.y - g < 2.5) { beside(0, at); at.y = g; wreck()?.rubble(at.clone(), 4, .5, 2.2, .3); wreck()?.smoke(at.clone(), 3, .9, 1.1, .8); }
  }
  const beside = (u, o) => o.set(pl.p.x - Math.cos(pl.face) * 1.05 + Math.sin(pl.face) * lerp(.35, -.35, u), pl.p.y + lerp(-.5, 2.35, ease(u)), pl.p.z + Math.sin(pl.face) * 1.05 + Math.cos(pl.face) * lerp(.35, -.35, u));
  // Broken ground: slabs stand up, stones and dust fly. Down in the tunnels there is only the noise and the wave.
  function breakUp(p, r, pit) { snd.boom?.(r > 2 ? .75 : .4); snd.hit?.(r > 2 ? .8 : .45); ripple(tmp.copy(p).setY(p.y + .12).clone(), UP, r * 1.9); if (pit) return; const W = wreck(); if (!W) return; W.crater(p.clone(), r); if (r > 2) { W.rubble(p.clone(), 7, 1.2, 7, .5); W.jolt(.3, p); } }

  const api = {
    shots, rocks, reaches, get reload() { return reload; }, get charges() { return charges; }, set charges(v) { charges = v; }, pips: () => '\u25cf'.repeat(charges) + '\u25cb'.repeat(CHARGES - charges), get heavy() { return heavy; }, get busy() { return !!cast; }, get thrown() { return thrown; }, breakUp, ripple,
    // o: { list(): who it may hit, w: the walls, pit: whether that is down in B1 }
    // false: not now, null: none left, 'far': out of reach, and it costs nothing.
    blast(o) { if (reload > 0 || cast?.kind === 'rock' && !cast.sent) return false; if (!reaches('blast', o.list())) return 'far'; if (charges < 1) { snd.tick?.(false); return null; } charges--; reload = RELOAD.blast; cast = { kind: 'blast', t: 0, ...o }; return true; },
    // The second one, after they dodged: it costs nothing, and it follows them. at: whom.
    snap(o, at) { cast = { kind: 'blast', t: WIND - .05, ...o, at }; },
    rock(o) { if (heavy > 0 || cast && !cast.sent) return false; if (!reaches('rock', o.list())) return 'far'; heavy = RELOAD.rock; cast = { kind: 'rock', t: 0, ...o }; lift(cast); return true; },
    clear() { cast = null; reload = heavy = 0; for (const s of shots) s.life = 0; for (const r of rocks) r.st = ''; for (const r of rings) r.t = 9; root.visible = false; },
    // dodge(a): a blast is about to reach them; true if they get out of its way. targets: as in list(). hit(a, how): 'blast' or 'rock' has got them, or 'near' if the rock only just missed.
    update(dt, targets, hit, dodge) {
      if (charges < CHARGES && (fill += dt) >= REFILL) { fill = 0; charges++; } reload = Math.max(0, reload - dt); heavy = Math.max(0, heavy - dt); if (cast) { const c = cast; c.t += dt; if (!c.sent) { const a = c.at || mark(c); if (a) { const w = Math.atan2(a.p.x - pl.p.x, a.p.z - pl.p.z); turn = clamp(Math.atan2(Math.sin(w - pl.face), Math.cos(w - pl.face)), -1.1, 1.1); } else turn = clamp(Math.atan2(Math.sin(pl.yaw + Math.PI - pl.face), Math.cos(pl.yaw + Math.PI - pl.face)), -1.1, 1.1); if (c.t >= (c.kind === 'blast' ? WIND : LIFT)) send(); } if (c.t > MOVES[c.kind].at(-1)[0]) cast = null; }
      for (const r of rings) r.t += dt;
      for (const s of shots) { if (s.life <= 0) continue; s.life -= dt; if (s.home) { if (s.home.away) s.home = null; else { at.copy(s.home.p).y += .8; at.sub(s.p).normalize(); s.v.copy(at).multiplyScalar(SPEED); } } if (!s.asked) for (const a of targets) if (!a.hide && !a.away && s.v.dot(tmp.copy(a.p).sub(s.p)) > 0 && a.p.distanceTo(s.p) < 9.5) { s.asked = true; if (dodge?.(a)) s.miss = a; break; } const n = Math.ceil(SPEED * dt / .7); for (let i = 0; i < n && s.life > 0; i++) {
        s.p.addScaledVector(s.v, dt / n); const f = s.w.floor(s.p.x, s.p.z, s.p.y + .5); s.trod += SPEED * dt / n; if ((s.far -= SPEED * dt / n) <= 0) { s.life = 0; ripple(s.p, dir.copy(s.v).normalize(), 1.7); break; } /* the air runs out of push */ if (s.trod > 4.5 && s.p.y - f < 2.4 && !s.pit) { s.trod = 0; tmp.set(s.p.x, f + .1, s.p.z); wreck()?.smoke(tmp.clone(), 1, .5, 1, .55); wreck()?.rubble(tmp.clone(), 1, .3, 2, .16); }
        if (s.w.solid(s.p.x, s.p.y, s.p.z) || s.p.y < f) { s.life = 0; const down = s.p.y < f + .3; if (down) breakUp(tmp.set(s.p.x, f, s.p.z).clone(), 1.2, s.pit); else ripple(s.p, dir.copy(s.v).normalize().negate(), 1.6); for (const a of down ? targets : []) if (!a.hide && a !== s.miss && a.p.distanceTo(s.p) < 2) { hit(a, 'blast'); break; } }
        else for (const a of targets) if (!a.away && a !== s.miss && Math.abs(s.p.y - a.p.y - 1) < 1.5 && Math.hypot(s.p.x - a.p.x, s.p.z - a.p.z) < 1.2) { s.life = 0; ripple(s.p, dir.copy(s.v).normalize(), 1.9); const g = s.w.floor(a.p.x, a.p.z, a.p.y + .5); if (a.p.y - g < .6) breakUp(at.set(a.p.x, g, a.p.z).clone(), 1.35, s.pit); hit(a, s.home ? 'snap' : 'blast'); break; } } }
      for (const r of rocks) { if (!r.st) continue; r.t += dt; if (r.st === 'lift') { beside(r.t / .33, r.p); if (r.t > LIFT + .3) r.st = ''; continue; } const u = Math.min(1, r.t / r.T); r.p.lerpVectors(r.from, r.to, u); r.p.y += Math.sin(u * Math.PI) * Math.min(3.2, r.T * 4.2); if (u < 1) continue; r.st = ''; const q = r.to.clone(), g = r.w.floor(q.x, q.z, q.y + .6); if (q.y - g < 1.2) breakUp(q.setY(g), 2.7, r.pit); else { ripple(q, dir.copy(r.to).sub(r.from).normalize(), 2.4); if (!r.pit) wreck()?.rubble(q.clone(), 8, .6, 6, .4); snd.hit?.(.8); }
        for (const a of targets) { if (a.hide) continue; const l = Math.hypot(a.p.x - r.to.x, a.p.z - r.to.z); if (Math.abs(a.p.y - r.to.y) < 3 && l < REACH + 3) hit(a, l < REACH ? 'rock' : 'near'); } }
    },
    // Into the pose of whoever throws. k: 0 to 1, first is through your own eyes.
    pose(q) {
      const c = cast; if (!c) return false; const l = MOVES[c.kind]; let i = 0; while (i < l.length - 2 && c.t >= l[i + 1][0]) i++; const a = l[i], b = l[i + 1], u = ease((c.t - a[0]) / (b[0] - a[0])), k = clamp(c.t / l[1][0], 0, 1) * clamp((l.at(-1)[0] - c.t) / (l.at(-1)[0] - l.at(-2)[0]), 0, 1), A = a[1] || b[1], B = b[1] || a[1]; for (const j of ARMS) q[j] = lerp(q[j], lerp(A[j], B[j], u) + (j === 12 ? turn : 0), k); q[17] = lerp(q[17] || 0, -lerp(A[12], B[12], u) * .8, k); q[11] += .16 * k * (c.sent ? 1 : -.4); q[10] -= .07 * k; return true;
    },
    draw(dt, parent, pit) {
      let any = false; for (const [i, s] of shots.entries()) { const on = s.life > 0 && !!s.pit === !!pit, age = 1.05 - s.life; if (on) { any = true; dir.copy(s.v).normalize(); hoop(s.m[0], s.p, dir, .62 + Math.min(.75, age * 2.2), .95, age); hoop(s.m[1], at.copy(s.p).addScaledVector(dir, -1.1), dir, .45 + Math.min(.6, age * 1.8), .5, age + .2); for (let k = 0; k < 3; k++) { const w = k * 2.094 + age * 14; side.set(dir.z, 0, -dir.x).normalize(); at.copy(s.p).addScaledVector(side, Math.cos(w) * .7).addScaledVector(UP, Math.sin(w) * .7).addScaledVector(dir, -3); lines.set(i * 3 + k, at, dir, 3, .01, .05, ICE, soft() ? .3 : .75); } } else { s.m[0].visible = s.m[1].visible = false; for (let k = 0; k < 3; k++) lines.set(i * 3 + k, at.set(0, -900, 0), UP, 0, 0, 0, ICE, 0); } }
      for (const r of rings) { const u = r.t / .5; if (u < 1) any = true; if (u < 1) hoop(r.m, r.p, r.d, r.r * (.25 + .75 * (1 - (1 - u) ** 3)), (1 - u) ** 1.3 * .9, u); else r.m.visible = false; }
      for (const r of rocks) { r.g.visible = !!r.st && !!r.pit === !!pit; if (!r.g.visible) continue; any = true; r.g.position.copy(r.p); const s = r.st === 'lift' ? ease(r.t / .16) : 1, t = r.t + (r.st === 'fly' ? .4 : 0); r.g.rotation.set(t * (r.st === 'fly' ? 11 : 2), t * 3 + r.n, 0); r.g.scale.setScalar(Math.max(.01, s * .72)); r.bits.forEach((m, i) => { const w = i * .9 + t * 6, R = .85 + (i % 3) * .22; m.position.set(Math.cos(w) * R, Math.sin(i * 2.3 + t * 3) * .7, Math.sin(w) * R); m.rotation.set(t * 5 + i, i, 0); }); }
      if (root.parent !== parent) parent.add(root); root.visible = any; if (any) lines.done();
    }
  };
  return api;
}
