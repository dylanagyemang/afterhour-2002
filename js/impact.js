// What makes a blow look like it lands: a hand or a foot that reaches the very spot, a body that gives where it is hit and swings back, and
// cloth and hair that come along a moment later. The poses themselves are in js/kata.js.
import { clamp, lerp } from './core.js';
import * as THREE from 'three';
import { limb } from './kata.js';

/* ---------- where people are hit ---------- */
// How high it is on somebody 1.8 metres tall, and how far the skin is from the middle.
export const SPOTS = { head: [1.6, .1], chin: [1.53, .1], body: [1.24, .15], belly: [1.08, .14], leg: [.42, .08] };
// That spot on a body in this pose, seen from the body itself.
export function spotOn(q, spot, o) {
  const y0 = SPOTS[spot][0]; let y = y0, x = 0, z = 0; if (y0 > .92) { const n = spot === 'head' || spot === 'chin' ? q[16] : 0; if (n) { const h = y - 1.5; y = 1.5 + h * Math.cos(n); z = h * Math.sin(n); } const c = Math.cos(q[11]), s = Math.sin(q[11]), Y = y - .92, Z = z; y = Y * c - Z * s + .92; z = Y * s + Z * c; const C = Math.cos(q[13]), S = Math.sin(q[13]), H = y - .92; x = -H * S; y = H * C + .92; } return o.set(x, y + q[10] * clamp((y0 - .1) / .7, 0, 1), z);
}
// From the world into a body and back. b: { p, yaw, tilt, rise, size }
export function into(b, o) { const s = b.size || 1, x = (o.x - b.p.x) / s, y = (o.y - b.p.y - (b.rise || 0)) / s - .95, z = (o.z - b.p.z) / s, c = Math.cos(b.yaw), n = Math.sin(b.yaw), X = x * c - z * n, Z = x * n + z * c, C = Math.cos(b.tilt || 0), S = Math.sin(b.tilt || 0); return o.set(X, y * C + Z * S + .95, Z * C - y * S); }
export function out(b, o) { const s = b.size || 1, C = Math.cos(b.tilt || 0), S = Math.sin(b.tilt || 0), h = o.y - .95, y = h * C - o.z * S, z = h * S + o.z * C, c = Math.cos(b.yaw), n = Math.sin(b.yaw); return o.set(b.p.x + (o.x * c + z * n) * s, b.p.y + (b.rise || 0) + (y + .95) * s, b.p.z + (z * c - o.x * n) * s); }

// A monster or a machine: a blow lands on its real skin, wherever that is just now. touch() finds the place once, a point of its mesh, and
// skin() says where that point has got to, so the hand stays on a body that moves. w: from which side you come, y: how high, head: only there,
// and top: on the crown of it. Arms do not count, unless it has nothing else.
const S0 = new THREE.Vector3(), ARMS = /^(sh|el|wr|fi)[LR]$|arm|hand|finger|shoulder/i;
export function skin(a, i, o) { const m = a.beast.mesh; return m.getVertexPosition(i, o).applyMatrix4(m.matrixWorld); }
const tallest = a => (a.h || 3) * 1.6 + 1;
export function touch(a, w, y, head, top) {
  const b = a.beast, m = b?.mesh; if (!m?.isSkinnedMesh || !m.parent) return -1; m.updateWorldMatrix(true, true); const G = m.geometry.attributes, n = G.position.count, step = Math.max(1, Math.floor(n / 500)), kind = b.places ||= b.names.map(s => /^(head|jaw|neck)$/i.test(s) ? 2 : ARMS.test(s) ? 0 : 1), heads = head && kind.includes(2), s = Math.sin(w), c = Math.cos(w); let best = -1, most = -1e9;
  for (let i = 0; i < n; i += step) { let j = 0; for (let k = 1; k < 4; k++) if (G.skinWeight.getComponent(i, k) > G.skinWeight.getComponent(i, j)) j = k; const p = kind[G.skinIndex.getComponent(i, j)]; if (heads ? p !== 2 : !p) continue; skin(a, i, S0); const x = S0.x - a.p.x, z = S0.z - a.p.z, f = x * s + z * c, l = Math.abs(x * c - z * s), score = top ? S0.y * 1.6 + f * .4 - l : f - l * 1.3 - (heads ? 0 : Math.abs(S0.y - y) * .8 + Math.max(0, Math.abs(S0.y - y) - .5) * 3); if (score > most) { most = score; best = i; } }
  if (best >= 0) { skin(a, best, S0); if (Math.hypot(S0.x - a.p.x, S0.z - a.p.z) > (a.r || 1) + 2.2 || Math.abs(S0.y - a.p.y) > tallest(a)) return -1; } // it has moved since it was last drawn
  return best;
}

// How far its skin is from its middle on the side w, between these heights above its feet. Nobody stands nearer than that. The skin is looked at
// again every few steps, tick() counts them, and at every one while b.close says that you stand right beside it. People: about their chest.
let steps = 0; export const tick = () => { steps++; };
export function girth(a, w, lo = .2, hi = 1.7, wide = .36) {
  const b = a.beast, m = b?.mesh; if (!m?.isSkinnedMesh || !m.parent) return a.jet ? .16 * (a.d?.size || 1) : (a.r || .4) * .7; let H = b.hull;
  if (!H || steps - H.at > (b.close ? 0 : 3)) { const G = m.geometry.attributes, n = G.position.count; if (!H || H.n !== n) { const kind = b.places ||= b.names.map(s => /^(head|jaw|neck)$/i.test(s) ? 2 : ARMS.test(s) ? 0 : 1), all = kind.some(Boolean), l = [], fine = Math.max(1, Math.floor(n / 1500)); m.updateWorldMatrix(true, true); for (let i = 0; i < n; i += fine) { if ((i / fine) % 4 && skin(a, i, S0).y - a.p.y > 1.9) continue; /* what is as low as you are counts most: feet and knees stick out */ let j = 0; for (let k = 1; k < 4; k++) if (G.skinWeight.getComponent(i, k) > G.skinWeight.getComponent(i, j)) j = k; if (!all || kind[G.skinIndex.getComponent(i, j)]) l.push(i); } H = b.hull = { n, l, p: new Float32Array(l.length * 3) }; } m.updateWorldMatrix(true, true); H.at = steps; H.face = a.face; const o = a.drawn || a.p; /* where it stood when it was last drawn: leaning over, the model itself is somewhere else */ H.l.forEach((i, j) => { skin(a, i, S0); H.p[j * 3] = S0.x - o.x; H.p[j * 3 + 1] = S0.y - o.y; H.p[j * 3 + 2] = S0.z - o.z; }); }
  const t = w - a.face + H.face, s = Math.sin(t), c = Math.cos(t); let far = 0; for (let i = 0, p = H.p; i < p.length; i += 3) { if (p[i + 1] < lo || p[i + 1] > hi || Math.abs(p[i] * c - p[i + 2] * s) > wide) continue; const f = p[i] * s + p[i + 2] * c; if (f > far) far = f; } return Math.min(far, (a.r || 1) * 1.9 + .5);
}

// How far it would have to give way so that nothing of it is inside somebody who stands at p: a column as wide as they are. fists: its arms count too.
const WIDE = .22, TALL = 1.8, DENSE = 2200;
export function inside(a, p, fists) {
  const b = a.beast, m = b?.mesh; if (!m?.isSkinnedMesh || !m.parent) return 0; const G = m.geometry.attributes, n = G.position.count; let l = b.every;
  if (l?.n !== n) { l = b.every = { n, i: [], arm: [] }; const step = Math.max(1, Math.floor(n / DENSE)); for (let i = 0; i < n; i += step) { let j = 0; for (let k = 1; k < 4; k++) if (G.skinWeight.getComponent(i, k) > G.skinWeight.getComponent(i, j)) j = k; l.i.push(i); l.arm.push(ARMS.test(b.names[G.skinIndex.getComponent(i, j)])); } }
  const x = p.x - a.p.x, z = p.z - a.p.z, d = Math.hypot(x, z); if (d < .05) return 0; const s = x / d, c = z / d; let most = 0; m.updateWorldMatrix(true, true);
  for (let k = 0; k < l.i.length; k++) { if (l.arm[k] && !fists) continue; skin(a, l.i[k], S0); const y = S0.y - p.y; if (y < .05 || y > TALL) continue; const X = S0.x - a.p.x, Z = S0.z - a.p.z, t = X * c - Z * s; if (t > WIDE || t < -WIDE) continue; const f = X * s + Z * c + Math.sqrt(WIDE * WIDE - t * t) - d; if (f > most && !(l.arm[k] && f > .7)) most = f; }
  return most;
}

/* ---------- reaching it ---------- */
const at = { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } }, near = { ...at }, J = [[], [], []], q2 = new Float32Array(32);
const ARM = [[3, -3.1, 1.2], [4, -1.7, 1], [5, -2.5, 0], [23, -1.3, 1.3]], ARM_L = [[0, -3.1, 1.2], [1, -1, 1.7], [2, -2.5, 0], [22, -1.3, 1.3]], LEG = [[8, -2.9, 1], [15, -1.9, .4], [9, 0, 2.5]], LEG_L = [[6, -2.9, 1], [14, -.4, 1.9], [7, 0, 2.5]];
// Bends the arm or the leg (id as in limb) so that it ends at p. w: how much of the way. It changes no more than it must.
export function reachFor(q, id, p, w) {
  if (!(w > .001) || !Number.isFinite(p.x + p.y + p.z)) return; const set = 'he'.includes(id[0]) ? id[1] === 'L' ? ARM_L : ARM : id[1] === 'L' ? LEG_L : LEG; for (let i = 0; i < 28; i++) q2[i] = q[i];
  for (let n = 0; n < 6; n++) {
    limb(q2, id, at); let rx = p.x - at.x, ry = p.y - at.y, rz = p.z - at.z; const l = Math.hypot(rx, ry, rz); if (l < .008) break; if (l > .16) { rx *= .16 / l; ry *= .16 / l; rz *= .16 / l; }
    set.forEach(([i], k) => { const was = q2[i]; q2[i] = was + .01; limb(q2, id, near); q2[i] = was; J[0][k] = (near.x - at.x) * 100; J[1][k] = (near.y - at.y) * 100; J[2][k] = (near.z - at.z) * 100; });
    const m = (a, b) => { let s = a === b ? .012 : 0; for (let k = 0; k < set.length; k++) s += J[a][k] * J[b][k]; return s; }, a = m(0, 0), b = m(0, 1), c = m(0, 2), d = m(1, 1), e = m(1, 2), f = m(2, 2), A = d * f - e * e, B = c * e - b * f, C = b * e - c * d, D = a * A + b * B + c * C || 1e-6;
    const x = (A * rx + B * ry + C * rz) / D, y = (B * rx + (a * f - c * c) * ry + (b * c - a * e) * rz) / D, z = (C * rx + (b * c - a * e) * ry + (a * d - b * b) * rz) / D;
    set.forEach(([i, lo, hi], k) => { q2[i] = clamp(q2[i] + clamp(J[0][k] * x + J[1][k] * y + J[2][k] * z, -.5, .5), lo, hi); });
  }
  for (const [i] of set) q[i] = lerp(q[i], q2[i], w);
}

/* ---------- giving way ---------- */
// lean, side, turn, nod, look, dip, knees, arms, pain. Every one is a spring that a blow kicks and that swings back.
const STIFF = [13, 13, 12, 17, 17, 15, 14, 10, 7], SOFT = [.5, .5, .55, .42, .42, .6, .6, .6, 1], MOST = [.7, .5, .7, .55, .9, .2, 1, 1, 1];
export class Shock {
  constructor() { this.x = new Float32Array(9); this.v = new Float32Array(9); this.busy = false; }
  // spot: where. f and s: which way it pushes, forwards and to the left as the body sees it. k: how hard (1: a good punch)
  hit(spot, f, s, k = 1) {
    const kick = (i, a) => { this.v[i] += a * k * STIFF[i] * (SOFT[i] >= 1 ? 2.72 : 1.75); }; this.busy = true;
    if (spot === 'head') { kick(3, f * .75); kick(4, s * 1.05); kick(2, s * .42); kick(0, f * .36); kick(1, -s * .32); kick(6, .16); kick(7, .4); }
    else if (spot === 'chin') { kick(3, -.6); kick(0, f * .34); kick(4, s * .3); kick(5, .05); kick(7, .8); }
    else if (spot === 'leg') { kick(6, .6); kick(5, -.11); kick(1, s * .26); kick(0, .22); kick(7, .5); }
    else { kick(0, -f * .4 + .06); kick(3, .34); kick(5, -.08); kick(6, .34); kick(2, s * .28); kick(1, -s * .2); kick(7, -.55); } // round the fist
    kick(8, .9);
  }
  step(dt) { if (!this.busy || dt <= 0) return; const n = Math.ceil(dt / .008), h = dt / n; let any = 0; for (let i = 0; i < 9; i++) { let x = this.x[i], v = this.v[i]; const w = STIFF[i]; for (let j = 0; j < n; j++) { v += (-w * w * x - 2 * SOFT[i] * w * v) * h; x += v * h; } if (Math.abs(x) > MOST[i]) { x = Math.sign(x) * MOST[i]; v *= .3; } this.x[i] = x; this.v[i] = v; any += Math.abs(x) + Math.abs(v) * .02; } this.busy = any > .004; if (!this.busy) this.clear(); }
  clear() { this.x.fill(0); this.v.fill(0); this.busy = false; }
  apply(q) {
    if (!this.busy) return; const [lean, side, turn, nod, look, dip, knee, arms, pain] = this.x, k = Math.max(0, knee), a = Math.max(0, arms), b = Math.max(0, -arms); q[11] += lean; q[13] += side; q[12] += turn; q[16] += nod; q[17] += look; q[10] += dip - k * .05; q[6] -= k * .5; q[7] += k; q[8] -= k * .42; q[9] += k * .85;
    q[1] += a * .5; q[4] -= a * .5; q[0] += a * .35; q[3] += a * .25; q[2] = lerp(q[2], -.7, a * .6); q[5] = lerp(q[5], -.8, a * .6); if (b) { q[0] = lerp(q[0], -.62, b); q[3] = lerp(q[3], -.55, b); q[2] = lerp(q[2], -1.75, b); q[5] = lerp(q[5], -1.85, b); q[22] = lerp(q[22], -.5, b); q[23] = lerp(q[23], .5, b); }
    const p = clamp(pain * 1.6, 0, 1); q[25] = Math.max(q[25], p * .7); q[27] = Math.max(q[27], p * .85); q[24] = Math.max(q[24], p); q[20] = Math.max(0, q[20] - a * .7);
  }
}

/* ---------- what hangs loose ---------- */
// Hems and hair: they stay behind when you start, turn or stop, and swing on. Joints 28 and 29, in metres to the left and forwards.
export class Loose {
  constructor() { this.clear(); }
  clear() { this.x = this.z = this.vx = this.vz = 0; this.w = null; this.px = this.pz = this.sx = this.sz = 0; }
  // yaw: which way the chest points, p: where the body is
  move(q, dt, p, yaw) {
    if (dt <= 0) { q[28] = this.x; q[29] = this.z; return; } if (this.w === null || Math.abs(p.x - this.px) + Math.abs(p.z - this.pz) > 3) { this.w = yaw; this.px = p.x; this.pz = p.z; this.sx = this.sz = 0; }
    const d = yaw - this.w, turn = clamp(Math.atan2(Math.sin(d), Math.cos(d)) / dt, -14, 14), sx = (p.x - this.px) / dt, sz = (p.z - this.pz) / dt, ax = clamp((sx - this.sx) / dt, -90, 90), az = clamp((sz - this.sz) / dt, -90, 90), c = Math.cos(yaw), s = Math.sin(yaw); this.w = yaw; this.px = p.x; this.pz = p.z; this.sx = sx; this.sz = sz;
    const fx = -(ax * c - az * s) * .5 - turn * 1.5, fz = -(ax * s + az * c) * .5 - Math.abs(turn) * .5 - clamp(sx * s + sz * c, -8, 14) * .7; for (let n = Math.ceil(dt / .01), h = dt / n; n > 0; n--) { this.vx += (fx - 150 * this.x - 9 * this.vx) * h; this.vz += (fz - 150 * this.z - 9 * this.vz) * h; this.x = clamp(this.x + this.vx * h, -.16, .16); this.z = clamp(this.z + this.vz * h, -.16, .12); } q[28] = this.x; q[29] = this.z;
  }
}
