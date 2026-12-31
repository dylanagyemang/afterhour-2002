import * as THREE from 'three';
import { buildOrbs } from './orbs.js';
import { life, G, GB, MALL, WARREN, Beams, COMMON, chunked, LM_SIZE, circPts, clamp, col, facing, glows, lerp, mat, rectPts, rgb, rng, roundPts, v3 } from './core.js';
import { SHOPS, adUV, ads, cv, facade, screen, shopUV, shops, tex } from './textures.js';
import { crowd } from './people.js';
import { buildOldLine } from './oldline.js';
import { SPAN, Trails, blurred, streak } from './trails.js';
import { buildHorizon } from './horizon.js';
import { buildTrain } from './train.js';
import { openSea, seaFloor } from './ocean.js';
import { Fleet, MODELS, paintOf } from './vehicles.js';
import { Traffic } from './traffic.js';

export const P = 84, EDGE = 304; // block pitch, island half-size
export const EDGE_X = EDGE + P;
export const CLUB_BLOCKS = { '-1,1': 'ukg', '2,0': 'dnb', '0,-2': 'trance', '-2,-1': 'techno', '1,2': 'house', '1,-1': 'chill' };
// Blocks under the walled city and the mall, with the random draws each one used. Spending them keeps the rest of the city as it was.
const TAKEN = { '-3,2': 338, '-3,3': 392, '-4,2': 311, '-4,3': 331, '3,-3': 349, '3,-2': 368, '4,-3': 440, '4,-2': 409 };
export const PIER = { x0: -196, x1: -140, z0: 300, z1: 372, y: .15 };

export class World { // colliders in a coarse grid
  constructor() { this.g = new Map(); this.id = 0; this.seats = []; this.holes = []; }
  // Somewhere to sit: middle of the seat, height of its top, the way it faces and how far it runs to each side.
  // open: has no back, so you face the side you came from. reach: how close you must be. when: an extra condition.
  seat(x, y, z, a, half = 0, { open = false, reach = 1.35, when } = {}) { this.seats.push({ x, y, z, a, half, open, reach, when }); }
  seatNear(p) {
    let best = null, near = 1e9;
    for (const s of this.seats) {
      const dx = p.x - s.x, dz = p.z - s.z; if (Math.abs(dx) + Math.abs(dz) > 9 || p.y > s.y + .4 || p.y < s.y - 1.3 || (s.when && !s.when())) continue;
      const c = Math.cos(s.a), n = Math.sin(s.a), k = clamp(dx * c - dz * n, -s.half, s.half), x = s.x + c * k, z = s.z - n * k, d = Math.hypot(p.x - x, p.z - z);
      if (d < s.reach && d < near) { near = d; best = { x, y: s.y, z, shell: s.reach > 2, a: s.open && dx * n + dz * c < 0 ? s.a + Math.PI : s.a }; }
    }
    return best;
  }
  // The edge of a roof, walkway or platform within reach, with nothing in the way and a real drop beyond it.
  ledgeNear(p, reach = 1.3, drop = 2.2) {
    const low = (x, z) => this.floor(x, z, p.y + .1) < p.y - drop; let best = null, near = reach;
    if (low(p.x, p.z)) return null;
    for (let i = 0; i < 24; i++) {
      const a = i / 24 * Math.PI * 2, sx = Math.sin(a), sz = Math.cos(a); if (!low(p.x + sx * near, p.z + sz * near)) continue;
      let lo = 0, hi = near; for (let k = 0; k < 7; k++) { const m = (lo + hi) / 2; low(p.x + sx * m, p.z + sz * m) ? hi = m : lo = m; }
      if (hi > near - .004) continue;
      let clear = true; for (let d = .1; clear && d < hi + .8; d += .15) if (this.solid(p.x + sx * d, p.y + .7, p.z + sz * d) || (d > hi + .3 && this.solid(p.x + sx * d, p.y - .3, p.z + sz * d))) clear = false;
      if (clear) { near = hi; best = { x: p.x + sx * (hi - .1), y: p.y, z: p.z + sz * (hi - .1), a, ledge: true }; }
    }
    return best;
  }
  put(c, x0, x1, z0, z1) { for (let i = Math.floor(x0 / 16); i <= Math.floor(x1 / 16); i++) for (let j = Math.floor(z0 / 16); j <= Math.floor(z1 / 16); j++) { const k = i * 4096 + j; let a = this.g.get(k); a || this.g.set(k, a = []); a.push(c); } }
  // A ready-made collider. The same one can stand in two worlds, and its y0 and y1 may change later (lifts).
  add(c) { const a = c.r || c.hx, b = c.r || c.hz; this.put(c, c.x - a - 1, c.x + a + 1, c.z - b - 1, c.z + b + 1); return c; }
  take(c) { for (const a of this.g.values()) { const i = a.indexOf(c); if (i >= 0) a.splice(i, 1); } }
  // buried: sides (e, w, s, n) that continue into another collider, so they never push
  box(x, z, w, d, y0, y1, buried) { this.put({ x, z, hx: w / 2, hz: d / 2, y0, y1, buried }, x - w / 2 - 1, x + w / 2 + 1, z - d / 2 - 1, z + d / 2 + 1); }
  cyl(x, z, r, y0, y1) { this.put({ x, z, r, y0, y1 }, x - r - 1, x + r + 1, z - r - 1, z + r + 1); }
  // The outline of a tower as it is drawn, for the ones with round, cut off or twisted corners. more: anything else the collider should know
  poly(pts, y0, y1, more) {
    const q = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = l => { const o = []; for (const p of l) { while (o.length > 1 && (o.at(-1)[0] - o.at(-2)[0]) * (p[1] - o.at(-2)[1]) - (o.at(-1)[1] - o.at(-2)[1]) * (p[0] - o.at(-2)[0]) <= 1e-6) o.pop(); o.push(p); } o.pop(); return o; }, hull = [...half(q), ...half(q.reverse())];
    const X = hull.map(p => p[0]), Z = hull.map(p => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), z0 = Math.min(...Z), z1 = Math.max(...Z), x = (x0 + x1) / 2, z = (z0 + z1) / 2;
    const sides = hull.map((a, i) => { const b = hull[(i + 1) % hull.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l, nz = (a[0] - b[0]) / l; return [nx, nz, (a[0] - x) * nx + (a[1] - z) * nz]; });
    this.add({ x, z, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2, y0, y1, sides, ...more });
  }
  // ghost: on while somebody runs so fast that small things on the street do not stop them. Then those are left out.
  near(x, z) { const l = this.g.get(Math.floor(x / 16) * 4096 + Math.floor(z / 16)) || []; return this.ghost ? l.filter(c => !this.tiny(c)) : l; }
  // Parked cars, lamp posts, phone boxes, trees and stalls are small. Whatever is part of a wall is not.
  tiny(c) {
    if (c.tiny !== undefined) return c.tiny; const w = c.r ? c.r * 2 : Math.max(c.hx, c.hz) * 2, d = c.r ? w : Math.min(c.hx, c.hz) * 2, h = c.y1 - c.y0, inside = [WARREN, MALL].some(b => Math.max(Math.abs(c.x - b.x), Math.abs(c.z - b.z)) < 74) || this.indoors;
    return c.tiny = !c.buried && c.y0 < 1 && (c.r && c.r <= .4 && !inside || w <= 5.2 && d <= 3 && h <= (inside ? 2.2 : 4.2));
  }
  through(p) { for (const c of this.g.get(Math.floor(p.x / 16) * 4096 + Math.floor(p.z / 16)) || []) if (this.tiny(c) && p.y + .3 < c.y1 && p.y + 1.7 > c.y0 && this.over(c, p.x, p.z, .3)) return c; return null; }
  // The Warren carries on below the street: y tells the levels apart, and holes are the ways down.
  // Off the island it is the waves above -0.9 m and the seabed below that.
  // dry: set while the sea is gone. The height of its bed, or of what water is left.
  base(x, z, y = 9) { if (this.dry && Math.max(Math.abs(x) - EDGE_X, Math.abs(z) - EDGE) > 0 && (y < -.9 || !(x > PIER.x0 && x < PIER.x1 && z > 290 && z < PIER.z1))) return this.dry(x, z); if (y < -.9 && openSea(x, z)) return seaFloor(x, z); if (Math.abs(x - WARREN.x) < 74 && Math.abs(z - WARREN.z) < 74) return y < -.2 || (y < 9 && this.holes.some(h => x > h[0] && z > h[1] && x < h[2] && z < h[3])) ? -23.85 : .15; if (Math.abs(x - MALL.x) < 74 && Math.abs(z - MALL.z) < 74) return .15; const a = Math.abs(x), b = Math.abs(z); if (a < EDGE_X && b < EDGE) { if (a > EDGE_X - 10 || b > 294) return .15; const q = Math.abs(((x + P * 3.5) % P + P) % P - P / 2), w = Math.abs(((z + P * 3.5) % P + P) % P - P / 2); return q < 32 && w < 32 ? .15 : 0; } if (x > PIER.x0 && x < PIER.x1 && z > 290 && z < PIER.z1) return .15; return -1.25; }
  floor(x, z, y, r = 0) { let f = this.base(x, z, y); for (const c of this.near(x, z)) if (c.y1 <= y + .5 && c.y1 > f && this.over(c, x, z, r)) f = c.y1; return this.extra ? Math.max(f, this.extra(x, z, y)) : f; } // extra: floors that move, like the roof of a train
  ceil(x, z, y) { let f = 1e9; for (const c of this.near(x, z)) if (c.y0 >= y && c.y0 < f && this.over(c, x, z, 0)) f = c.y0; return f; }
  over(c, x, z, r) { return c.r ? Math.hypot(x - c.x, z - c.z) < c.r + r : Math.abs(x - c.x) < c.hx + r && Math.abs(z - c.z) < c.hz + r && (!c.sides || facing(c, x, z).d < r); }
  solid(x, y, z) { for (const c of this.near(x, z)) if (y > c.y0 && y < c.y1 && this.over(c, x, z, .18)) return true; return false; }
  // For the camera: like solid, but it looks past thin bars (c.thin).
  blocks(x, y, z) { for (const c of this.near(x, z)) if (!c.thin && y > c.y0 && y < c.y1 && this.over(c, x, z, .18)) return true; return false; }
  free(p, c, b, r) { // out through the nearest side that is not buried
    const side = [[b.e, 'x', c.x + c.hx + r], [b.w, 'x', c.x - c.hx - r], [b.s, 'z', c.z + c.hz + r], [b.n, 'z', c.z - c.hz - r]].filter(s => !s[0]).sort((m, n) => Math.abs(m[2] - p[m[1]]) - Math.abs(n[2] - p[n[1]]))[0];
    if (side) p[side[1]] = side[2];
  }
  push(p, r, h) { for (const c of this.near(p.x, p.z)) { if (p.y + .45 >= c.y1 || p.y + h <= c.y0) continue; const dx = p.x - c.x, dz = p.z - c.z;
    if (c.r) { const d = Math.hypot(dx, dz) || .01, o = c.r + r - d; if (o > 0) { p.x += dx / d * o; p.z += dz / d * o; } }
    else if (c.sides) { if (Math.abs(dx) < c.hx + r && Math.abs(dz) < c.hz + r) { const s = facing(c, p.x, p.z), o = r - s.d; if (o > 0) { p.x += s.nx * o; p.z += s.nz * o; } } }
    else { const ox = c.hx + r - Math.abs(dx), oz = c.hz + r - Math.abs(dz); if (ox > 0 && oz > 0) { const b = c.buried; if (b) { this.free(p, c, b, r); continue; } if (ox < oz) p.x += Math.sign(dx || 1) * ox; else p.z += Math.sign(dz || 1) * oz; } } } }
}

// closed rounded-rectangle route: distance -> position and heading
export function route(x0, z0, x1, z1, r) {
  const w = x1 - x0 - 2 * r, d = z1 - z0 - 2 * r, q = Math.PI / 2 * r, len = 2 * (w + d) + 4 * q;
  return { len, at(s, o) { s = ((s % len) + len) % len; const seg = [[w, x0 + r, z0, 1, 0], [q, x1 - r, z0 + r, -1], [d, x1, z0 + r, 0, 1], [q, x1 - r, z1 - r, 0], [w, x1 - r, z1, -1, 0], [q, x0 + r, z1 - r, 1], [d, x0, z1 - r, 0, -1], [q, x0 + r, z0 + r, 2]];
    for (const g of seg) { if (s <= g[0]) { if (g.length === 5) { o.x = g[1] + g[3] * s; o.z = g[2] + g[4] * s; o.a = Math.atan2(g[3], g[4]); } else { const t = (g[3] + s / q) * Math.PI / 2; o.x = g[1] + Math.cos(t) * r; o.z = g[2] + Math.sin(t) * r; o.a = Math.atan2(-Math.sin(t), Math.cos(t)); } return o; } s -= g[0]; } return o; } };
}

const white = rgb('#e9f0f3'), steel = rgb('#8b9aa2'), dark = rgb('#27333a'), conc = rgb('#9b9c97');
const FULL = 62 ** 2; // closer than this a car is drawn in full, see js/vehicles.js
function carGeo(kind) { // from afar

  const g = new GB(), T = { uv: 1 }, blk = rgb('#10171c'), body = [1, 1, 1], wheel = (x, z, r) => { g.mtx(new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(x, r, z)); g.lathe([[0, -.12], [r, -.12], [r, .12], [0, .12]], 10, blk); g.lathe([[0, -.13], [r * .55, -.13], [r * .55, .13], [0, .13]], 8, steel); g.home(); };
  const cab = (z0, z1, y0, y1, w, i, c, uvx) => g.walls(rectPts(0, (z0 + z1) / 2, w, z1 - z0), y0, y1, { top: rectPts(0, (z0 + z1) / 2 - i * .15, w - i * .5, z1 - z0 - i), co: c, cap: c, uvx });
  if (kind === 0) { cab(-2.05, 2.05, .3, .82, 1.72, .12, body, 1); cab(-1.75, .95, .82, 1.4, 1.6, 1.0, blk, 0); g.box(0, 1.39, -.47, 1.12, .05, 1.6, body, 0, T); for (const s of [1, -1]) { g.box(s * .62, .56, 2.02, .36, .16, .06, [1, .97, .85], 2.2); g.box(s * .64, .6, -2.03, .3, .14, .05, [1, .1, .06], 1.5); wheel(s * .8, 1.3, .31); wheel(s * .8, -1.3, .31); } g.box(0, .3, 2.03, 1.6, .14, .06, blk); g.box(0, .3, -2.05, 1.6, .14, .06, blk); }
  if (kind === 1) { cab(-2.4, 1.5, .35, 2.05, 1.9, .1, body, 1); cab(1.4, 2.45, .35, 1.15, 1.86, .1, body, 1); g.walls(rectPts(0, 1.75, 1.8, .9), 1.15, 1.95, { top: rectPts(0, 1.45, 1.7, .3), co: blk }); for (const s of [1, -1]) { g.box(s * .7, .7, 2.42, .3, .2, .06, [1, .97, .85], 2.2); g.box(s * .75, .8, -2.42, .2, .4, .04, [1, .1, .06], 1.4); wheel(s * .88, 1.6, .36); wheel(s * .88, -1.5, .36); } }
  if (kind === 2) { const red = rgb('#d3231c'); g.walls(roundPts(0, 0, 2.5, 10.4, .35, 2), .35, 4.3, { co: red, cap: rgb('#e8e8e4') }); for (const y of [1.35, 3.0]) { for (const s of [1, -1]) for (let i = 0; i < 6; i++) g.box(s * 1.25, y, -4 + i * 1.6, .04, .85, 1.4, [1, .9, .66], .75); g.box(0, y, 5.2, 2, .9, .05, y > 2 ? [1, .9, .66] : blk, y > 2 ? .6 : 0); } g.box(0, 2.45, 5.22, 1.7, .4, .06, [1, .75, .1], 1.2); for (const s of [1, -1]) { g.box(s * .9, .6, 5.22, .35, .2, .06, [1, .97, .85], 2.2); g.box(s * 1, .7, -5.22, .25, .4, .04, [1, .1, .06], 1.5); wheel(s * 1.15, 3.3, .5); wheel(s * 1.15, -3, .5); } }
  if (kind === 3) { g.mtx(new THREE.Matrix4().makeScale(1, .42, 2.1)); g.ball(0, 0, 0, 1.1, 14, body, 0, 1, { uvx: 1 }); g.ball(0, .62, .25, .7, 12, blk, 0, .8); g.home(); g.box(0, -.35, 0, 1.4, .06, 3, [.3, .9, 1], 1.8); g.box(0, 0, -2.25, 1.2, .14, .1, [1, .35, .1], 2); g.box(0, -.05, 2.2, .9, .1, .1, [1, 1, .9], 2.4); }
  return g.geo();
}
function inst(geo, m, list) { // list: [x,y,z,ry,s,colour]
  const me = new THREE.InstancedMesh(geo, m, list.length), d = new THREE.Object3D(), c = new Float32Array(list.length * 3);
  list.forEach((l, i) => { d.position.set(l[0], l[1], l[2]); d.rotation.set(0, l[3] || 0, 0); d.scale.setScalar(l[4] || 1); d.updateMatrix(); me.setMatrixAt(i, d.matrix); c.set(rgb(l[5] || '#ffffff'), i * 3); });
  geo.setAttribute('iCol', new THREE.InstancedBufferAttribute(c, 3)); me.frustumCulled = false; return me;
}
export function scatter(geo, m, list, cell = 150) { const b = {}; list.forEach(l => (b[Math.floor(l[0] / cell) + ',' + Math.floor(l[2] / cell)] ||= []).push(l)); return Object.values(b).map(l => { const me = inst(geo.clone(), m, l); me.frustumCulled = true; return me; }); }
const PAINT = ['#b8c4ca', '#1d4fa8', '#c4221b', '#12212b', '#f2c200', '#3a8f8a', '#7d8a92', '#ff6a13', '#a9d63a', '#5fb8dc'];

export function buildCity(scene) {
  const R = rng(20001), w = new World(), pick = a => a[R() * a.length | 0];
  const gF = [0, 1, 2, 3, 4].map(() => new GB()), M = new GB(), S = new GB(), A = new GB(), C = new GB(), GR = new GB(), MK = new GB(), GP = new GB(), glow = [], lamps = [], trees = [], signals = [], parked = [[], []], lights = [], L = (x, z, r, c, a = 1) => lights.push([x, z, r, c, a]);
  const shopT = shops(), adT = ads();

  /* ---- ground ---- */
  GR.flat(0, 0, 0, 756, 588, rgb('#3a4248'), 0, 0);
  for (const s of [1, -1]) { GR.flat(s * 383, .15, 0, 10, 608, rgb('#a9b0b0'), 0, 1); GR.flat(0, .15, s * 299, 756, 10, rgb('#a9b0b0'), 0, 1); GR.box(s * 378, 0, 0, .3, .15, 588, conc, 0, { uv: 1.0, skip: 't' }); GR.box(0, 0, s * 294, 756, .15, .3, conc, 0, { uv: 1.0, skip: 't' });
    M.box(s * EDGE_X, -8, 0, .6, 8.45, 608.6, conc); M.box(0, -8, s * 304, 776.6, 8.45, .6, conc); }
  const avenues = [-294, -210, -126, -42, 42, 126, 210, 294];
  const streets = avenues.slice(1, -1);
  for (const x of avenues) for (const z of streets) {
    for (const side of [-1, 1]) for (let k = -4; k <= 4; k++) {
      MK.flat(x + k * 2.05, .012, z + side * 12.4, 1, 3, white);
      MK.flat(x + side * 12.4, .012, z + k * 2.05, 3, 1, white);
    }
  }
  for (const x of avenues) for (let z = -288; z < 288; z += 8)
    if (streets.every(v => Math.abs(z - v) > 13)) MK.flat(x, .012, z, .16, 3.4, white);
  for (const z of streets) for (let x = -368; x < 368; x += 8)
    if (avenues.every(v => Math.abs(x - v) > 13)) MK.flat(x, .012, z, 3.4, .16, white);

  /* ---- helpers ---- */
  const lamp = (x, z, a, c = '#ffa24a') => { lamps.push([x, .15, z, a]); const lx = x + Math.sin(a) * 1.9, lz = z + Math.cos(a) * 1.9; glow.push([lx, 6.7, lz, c, 1.7]); L(lx, lz, 13, c, .85); w.cyl(x, z, .14, 0, 6); };
  const sideShop = (x, z, len, dir, y0, y1) => { // row of shopfronts along a wall; dir = outward heading
    const n = Math.max(1, Math.round(len / 8.6)), dx = Math.cos(dir), dz = -Math.sin(dir), nx = Math.sin(dir), nz = Math.cos(dir), N = v3(nx, 0, nz);
    for (let i = 0; i < n; i++) { const k = R() * SHOPS.length | 0, a = -len / 2 + len * i / n, b = a + len / n, e = .06, q = (t, y) => v3(x + dx * t + nx * e, y, z + dz * t + nz * e); S.quad(q(a, y0), q(b, y0), q(b, y1), q(a, y1), N, shopUV(k), [1, 1, 1], .82);
      const mx = x + dx * (a + b) / 2, mz = z + dz * (a + b) / 2; L(mx + nx * 3, mz + nz * 3, 8, k % 3 === 1 ? '#ffc98a' : '#a8e4f2', .55); L(mx + nx * 1.5, mz + nz * 1.5, 5, SHOPS[k][1], .4);
      if (R() < .4) { A.at(mx + nx * .9, 0, mz + nz * .9, dir); const c = rgb(SHOPS[k][1]); M.at(mx, 0, mz, dir).walls(rectPts(0, .75, len / n * .9, 1.5), y1 - 1.45, y1 - 1.35, { co: c, cap: c }); M.home(); A.home(); }
      if (R() < .33) { const v = R() * 16 | 0, h = 3 + R() * 5, ax = x + dx * a, az = z + dz * a; A.at(ax, 0, az, dir); for (const s of [1, -1]) A.quad(v3(s * .12, y1 + .4, s > 0 ? 1.9 : .3), v3(s * .12, y1 + .4, s > 0 ? .3 : 1.9), v3(s * .12, y1 + .4 + h, s > 0 ? .3 : 1.9), v3(s * .12, y1 + .4 + h, s > 0 ? 1.9 : .3), v3(s, 0, 0), adUV(v, 'v'), [1, 1, 1], .95); A.home(); M.at(ax, 0, az, dir).box(0, y1 + .35, 1.1, .2, h + .1, 1.66, dark).home(); L(ax + nx * 2, az + nz * 2, 7, ['#ff5a4a', '#8fc8ff', '#d8ff6a', '#5aa0ff', '#ff9a4a', '#5fe4ff', '#ffdc5a', '#5fe0ee'][v % 8], .4); } } };
  const billboard = (x, y, z, a, wd, i, sq) => { const h = sq ? wd : wd / 2;
    L(x + Math.sin(a)*3, z + Math.cos(a)*3, wd*1.2, i%3 ? '#36bcff' : '#ee559a', .65/(1+y*.045)); A.at(x, y, z, a).quad(v3(-wd / 2, 0, .2), v3(wd / 2, 0, .2), v3(wd / 2, h, .2), v3(-wd / 2, h, .2), v3(0, 0, 1), adUV(i, sq ? 's' : 'h'), [1, 1, 1], .95).home(); M.at(x, y, z, a).box(0, -.25, 0, wd + .5, h + .5, .3, dark, 0, { skip: 'B' }).home(); };
  const roof = (x, z, wd, d, y) => { const top = { x, z, wd, d, y, items: [] }; (plots.at(-1).tops ||= []).push(top); M.walls(rectPts(x, z, wd, d), y, y + .9, { co: conc }); M.walls(rectPts(x, z, wd - .6, d - .6), y, y + .9, { co: conc }); for (let i = 0; i < 2 + R() * 4; i++) { const a = x + (R() - .5) * (wd - 5), b = z + (R() - .5) * (d - 5), t = R(); if (t < .5) { R(); R(); R(); top.items.push(['unit', a, b, .85 + (i % 3) * .12]); } else if (t < .7) top.items.push(['tank', a, b, 1]); else if (t < .88) top.items.push(['dish', a, b, 1]); else { const h = 5 + R() * 9; M.cyl(a, y, y + h, b, .12, .03, 5, steel); glow.push([a, y + h, b, '#ff3020', 3, 1 + R()]); } } };

  /* ---- one building ---- */
  const plots = []; // kept for js/clutter.js
  function tower(x, z, wd, d, h, faces, style) {
    const off = [(R() * 50 | 0) * 64, (R() * 50 | 0) * 64], f = gF[style], pod = 5.2; const tint = pick([['#ffffff', '#cfe8f2', '#a8c8d8'], ['#ffffff', '#e8dcc8', '#c8d2d8'], ['#ffffff', '#f2f8fa'], ['#ffffff', '#e8c8b0', '#c8b0a8'], ['#ffffff', '#c8dce4', '#ffd8a8']][style]), c = rgb(tint), cap = [.4, .43, .45];
    M.walls(rectPts(x, z, wd, d), 0, pod, { co: dark, cap }); const foot = w.add({ x, z, hx: wd / 2, hz: d / 2, y0: 0, y1: pod }); const plot = { x, z, wd, d, h, faces, style, pod, form: 0 }; plots.push(plot);
    if (faces & 1) sideShop(x, z + d / 2, wd, 0, .15, 4.6); if (faces & 2) sideShop(x + wd / 2, z, d, Math.PI / 2, .15, 4.6); if (faces & 4) sideShop(x, z - d / 2, wd, Math.PI, .15, 4.6); if (faces & 8) sideShop(x - wd / 2, z, d, -Math.PI / 2, .15, 4.6);
    const form = h > 115 ? (wd > 22 ? 1 : 0) : h < 22 ? 0 : style === 3 ? R() * 2 | 0 : R() * 7 | 0, o = { co: c, off, cap }, m = Math.min(wd, d), bx = (a, b, y0, y1) => w.box(x, z, a, b, y0, y1); plot.form = form; if ([0, 1, 3, 5].includes(form)) foot.peak = h; // the wall goes straight on above the shops
    if (form === 0) { f.walls(rectPts(x, z, wd, d), pod, h, o); bx(wd, d, pod, h); roof(x, z, wd, d, h); }
    else if (form === 1) { const a = pod + (h - pod) * .5, b = pod + (h - pod) * .8; f.walls(rectPts(x, z, wd, d), pod, a, o); f.walls(rectPts(x, z, wd * .76, d * .76), a, b, o); f.walls(rectPts(x, z, wd * .5, d * .5), b, h, o); bx(wd, d, pod, a); bx(wd * .76, d * .76, a, b); bx(wd * .5, d * .5, b, h); roof(x, z, wd * .5, d * .5, h); M.box(x, a, z, wd * .77, .5, d * .77, [.6, .95, 1], .8); L(x, z, 0, '#000'); }
    else if (form === 2) { const r = m * .47; f.walls(circPts(x, z, r, 28), pod, h, { ...o, smooth: true }); w.cyl(x, z, r, pod, h); C.at(x, h, z).lathe([[r, 0], [r * .95, r * .22], [r * .7, r * .5], [r * .3, r * .68], [0, r * .72]], 24, [1, 1, 1]).home(); w.cyl(x, z, r * .7, h, h + r * .5); M.cyl(x, h - .6, h, z, r + .35, r + .35, 28, [.5, .92, 1], 1); M.cyl(x, h + r * .7, h + r * .7 + 12, z, .25, .05, 6, steel); glow.push([x, h + r * .7 + 12, z, '#ff3020', 4, 1.5]); }
    else if (form === 3) { const p = roundPts(x, z, wd, d, m * .32); f.walls(p, pod, h, { ...o, smooth: false, bay: 2.2 }); w.poly(p, pod, h); for (let y = pod + 13.6; y < h; y += 13.6) M.walls(roundPts(x, z, wd + .5, d + .5, m * .32), y, y + .35, { co: white }); roof(x, z, wd * .6, d * .6, h); }
    else if (form === 4) { const n = 14, r = m * .5; const q = j => { const a = j / n * 1.3, k = 1 - .28 * j / n; return [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([s, t]) => [x + (s * Math.cos(a) - t * Math.sin(a)) * r * .72 * k, z + (s * Math.sin(a) + t * Math.cos(a)) * r * .72 * k]); }; for (let i = 0; i < n; i++) { f.walls(q(i), pod + (h - pod) * i / n, pod + (h - pod) * (i + 1) / n, { co: c, off: [off[0], off[1] + i * Math.round((h - pod) / n / 3.4)], top: q(i + 1), bay: m * 1.44 / 6, cap: i === n - 1 ? cap : null }); } for (let i = 0; i < n * 3; i++) { const j = i / 3 | 0, a = q(j), b = q(j + 1), at = k => a.map((p, u) => [lerp(p[0], b[u][0], k), lerp(p[1], b[u][1], k)]), y = k => pod + (h - pod) * k / n / 3; w.poly([...at(i % 3 / 3), ...at((i % 3 + 1) / 3)], y(i), y(i + 1), { round: r * .8 * (1 - .28 * i / n / 3), peak: h }); } M.cyl(x, h, h + 9, z, .3, .05, 5, white); glow.push([x, h + 9, z, '#ff3020', 4, 2]); }
    else if (form === 5) { const k = m * .24, p = [[x - wd / 2 + k, z - d / 2], [x + wd / 2, z - d / 2], [x + wd / 2, z + d / 2 - k], [x + wd / 2 - k, z + d / 2], [x - wd / 2, z + d / 2], [x - wd / 2, z - d / 2 + k]]; f.walls(p, pod, h, o); w.poly(p, pod, h); const e = [.62, 1, .18]; for (const [a, b] of [[wd / 2, d / 2 - k], [-wd / 2 + k, -d / 2]]) M.box(x + a, pod, z + b, .35, h - pod + 2, .35, R() < .5 ? [1, .5, .15] : e, 1.1); roof(x, z, wd * .5, d * .5, h); }
    else { const b = d * .36; for (const s of [1, -1]) { const hh = s > 0 ? h : h * .82; f.walls(rectPts(x, z + s * (d - b) / 2, wd, b), pod, hh, { ...o, cap }); w.box(x, z + s * (d - b) / 2, wd, b, pod, hh); roof(x, z + s * (d - b) / 2, wd, b, hh); } f.walls(rectPts(x, z, wd * .3, d - 2 * b), pod, h * .75, { ...o }); w.box(x, z, wd * .3, d - 2 * b, pod, h * .75); for (const y of [.35, .6]) { M.box(x + wd * .36, h * y, z, wd * .2, 2.8, d - 2 * b, [.75, .93, 1], .35, { skip: 'B' }); w.box(x + wd * .36, z, wd * .2, d - 2 * b, h * y, h * y + 2.8); } }
    if (h < 40 && R() < .55 && faces) { const s = faces & 1 ? 0 : faces & 2 ? 1 : faces & 4 ? 2 : 3, bw = Math.min(16, wd * .85), a = s * Math.PI / 2; const hh = form ? pod : h; if (form === 0) { plot.board = [x + Math.sin(a) * wd * .3, z + Math.cos(a) * d * .3]; billboard(x + Math.sin(a) * wd * .3, hh + 1.6, z + Math.cos(a) * d * .3, a, bw, R() * 8 | 0); for (const k of [-1, 1]) M.at(x + Math.sin(a) * wd * .3, hh, z + Math.cos(a) * d * .3, a).box(k * bw * .35, 0, -.4, .25, 2 + bw / 2, .25, dark).home(); } }
    else if (form === 0 && R() < .78 && faces) { const s = faces & 1 ? 0 : faces & 2 ? 1 : faces & 4 ? 2 : 3, a = s * Math.PI / 2; const bw = Math.min(12, wd * .7); billboard(x + Math.sin(a) * (wd / 2 + .1), Math.min(22, h * .45), z + Math.cos(a) * (d / 2 + .1), a, bw, R() * 4 | 0, true); }
  }

  /* ---- blocks ---- */
  const small = (bx, bz) => { const cx = bx * P, cz = bz * P, dist = Math.hypot(bx, bz);
    const tall = clamp(1.32 - dist * .235, .25, 1), lay = R(), H = () => { const t = R(); return 12 + tall * (30 + 165 * t * t) + (R() < .1 ? 30 * tall : 0); }, st = () => dist > 2.7 ? pick([3, 0, 1, 2, 4, 0]) : pick([0, 0, 2, 2, 1, 3, 0]);
    if (lay < .3) { for (const i of [-1, 1]) for (const j of [-1, 1]) tower(cx + i * 14.2, cz + j * 14.2, 25, 25, H(), (j > 0 ? 1 : 4) | (i > 0 ? 2 : 8), st()); }
    else if (lay < .6) { for (const i of [-1, 0, 1]) for (const j of [-1, 1]) tower(cx + i * 18.2, cz + j * 14.2, 16.4, 25, H() * .85, (j > 0 ? 1 : 4) | (i > 0 ? 2 : i < 0 ? 8 : 0), st()); }
    else if (lay < .8) { tower(cx - 9.5, cz, 34, 53, H() * 1.15, 13, st()); for (const j of [-1, 1]) tower(cx + 18.5, cz + j * 14.2, 16, 24.6, H() * .7, (j > 0 ? 1 : 4) | 2, st()); }
    else { tower(cx, cz + 14.2, 53, 25, H() * .7, 11, st()); tower(cx - 14.2, cz - 14.2, 25, 25, H() * 1.2, 12, st()); for (const i of [6.4, 20]) tower(cx + i, cz - 14.2, 12.8, 25, H() * .5, i > 10 ? 6 : 4, 3); } };
  for (const ix of [-3, -2, -1, 0, 1, 2, 3, -4, 4]) for (let iz = -3; iz <= 3; iz++) {
    const cx = ix * P, cz = iz * P, key = ix + ',' + iz; if (TAKEN[key]) { for (let n = TAKEN[key]; n--;) R(); continue; }
    const special = CLUB_BLOCKS[key], plaza = key === '0,0', garden = key === '-1,-1', park = key === '2,2' || key === '-3,-3', cent = Math.max(Math.abs(ix), Math.abs(iz)) <= 1;
    const rp = roundPts(cx, cz, 64, 64, 5, 4); GR.walls(rp, 0, .15, { co: rgb('#c2c6c4'), uvx: 1, cap: null }); { const kd = plaza ? 2 : park ? 3 : 1, cc = plaza ? rgb('#cfdadd') : park ? rgb('#4f7a3a') : rgb(cent ? '#aab4b7' : '#94999a'), up = v3(0, 1, 0), k = rp.map(p => GR.vert(v3(p[0], .15, p[1]), up, [kd, 0], cc, 0)); for (let i = 1; i < k.length - 1; i++) GR.tri(k[0], k[i], k[i + 1]); }
    if (!special && !plaza && !garden && !park) small(ix, iz);
    if (park) { for (let i = 0; i < 34; i++) trees.push([cx + (R() - .5) * 54, .15, cz + (R() - .5) * 54, R() * 6, .9 + R() * .9]); C.at(cx, 1.6, cz).ball(0, 0, 0, 3.2, 20, [1, 1, 1]).home(); w.cyl(cx, cz, 3, 0, 4.8); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; M.at(cx + Math.sin(a) * 9, .15, cz + Math.cos(a) * 9, a).box(0, .35, 0, 2, .1, .5, white).box(-.8, 0, 0, .1, .4, .4, steel).box(.8, 0, 0, .1, .4, .4, steel).home(); w.seat(cx + Math.sin(a) * 9, .6, cz + Math.cos(a) * 9, a, .7, { open: true }); L(cx + Math.sin(a) * 9, cz + Math.cos(a) * 9, 8, '#8fbdff', .65); } }
    // kerbside
    for (let s = 0; s < 4; s++) { const a = s * Math.PI / 2, nx = Math.sin(a), nz = Math.cos(a), tx = Math.cos(a), tz = -Math.sin(a), at = (t, o = 30.6) => [cx + nx * o + tx * t, cz + nz * o + tz * t];
      for (const t of [-21, 0, 21]) { const [x, z] = at(t); if (special && t === 0) continue; lamp(x, z, a, cent ? '#a0dfff' : '#8abaff'); }
      for (const t of [-26, -15.5, -10, -5, 5, 10, 15.5, 26]) { const [x, z] = at(t), q = R(); if (special && Math.abs(t) < 14) continue; const m = M.at(x, .15, z, a), g = GP.at(x, .15, z, a);
        if (q < .24) trees.push([x, .15, z, R() * 6, .7 + R() * .45]); else if (q < .32) { g.box(0, 0, 0, 1, 2.35, 1, rgb('#d3231c')); m.box(0, .5, .51, .72, 1.5, .02, [.8, .95, 1], .8).box(.51, .5, 0, .02, 1.5, .72, [.8, .95, 1], .8).box(-.51, .5, 0, .02, 1.5, .72, [.8, .95, 1], .8).box(0, 2.05, .51, .8, .2, .03, [1, 1, 1], .9); for (const e of [-1, 0, 1]) m.box(e * .25, .5, .525, .03, 1.5, .02, rgb('#d3231c')).box(.525, .5, e * .25, .02, 1.5, .03, rgb('#d3231c')).box(-.525, .5, e * .25, .02, 1.5, .03, rgb('#d3231c')); for (let i = 1; i < 6; i++) m.box(0, .5 + i * .25, .525, .74, .025, .02, rgb('#d3231c')).box(.525, .5 + i * .25, 0, .02, .025, .74, rgb('#d3231c')).box(-.525, .5 + i * .25, 0, .02, .025, .74, rgb('#d3231c')); m.box(0, 0, 0, 1.06, .16, 1.06, dark).box(0, 2.35, 0, 1.08, .06, 1.08, rgb('#b01a14')).box(0, 2.41, 0, .8, .1, .8, rgb('#d3231c')); w.box(x, z, 1, 1, 0, 2.5); L(x, z, 4, '#dff6ff', .5); }
        else if (q < .42) { const c = rgb(pick(['#0b63c8', '#e2231a', '#e9f0f3', '#ff6410'])); g.at(x - nx * 3.7, .15, z - nz * 3.7, a).box(0, 0, 0, 1.1, 1.9, .8, c); M.at(x - nx * 3.7, .15, z - nz * 3.7, a).box(0, .85, .41, .95, .85, .02, [.85, .97, 1], .95); for (let i = 0; i < 10; i++) M.box((i % 5 - 2) * .18, 1 + (i > 4 ? .36 : 0), .43, .1, .24, .02, rgb(pick(['#e2231a', '#f7b500', '#13b27a', '#0b63c8', '#ff6410'])), .7); L(x - nx * 2.6, z - nz * 2.6, 4.5, '#cfeeff', .8); if (!special) w.box(x - nx * 3.7, z - nz * 3.7, 1.1, 1.1, 0, 2); }
        else if (q < .52) { for (let i = 0; i < 4; i++) m.box(0, .4, -.18 + i * .13, 1.8, .06, .1, rgb(i % 2 ? '#b8743c' : '#a9683a')); for (let i = 0; i < 3; i++) m.box(0, .54 + i * .14, -.25 - i * .025, 1.8, .1, .05, rgb(i % 2 ? '#a9683a' : '#b8743c')); for (const e of [-.78, 0, .78]) { m.box(e, .34, 0, .06, .06, .52, dark).box(e, 0, .2, .06, .36, .06, dark).box(e, 0, -.2, .06, .92, .06, dark).box(e, 0, 0, .1, .04, .5, dark); if (e) m.box(e, .62, .02, .06, .04, .46, dark).box(e, .4, .23, .05, .24, .05, dark); } w.seat(x, .61, z, a, .6); }
        else if (q < .6) { m.cyl(0, 0, .08, 0, .3, .3, 14, dark); g.cyl(0, .08, .9, 0, .26, .29, 14, rgb('#4d6a5e')); for (let i = 0; i < 14; i++) { const e = i / 14 * 6.283; m.box(Math.sin(e) * .285, .12, Math.cos(e) * .285, .03, .72, .03, rgb('#33463f')); } m.lathe([[.3, .88], [.33, .9], [.33, .95], [.3, .97]], 14, rgb('#c8a23a')); for (let i = 0; i < 4; i++) { const e = i * 1.571 + .785; m.box(Math.sin(e) * .27, .95, Math.cos(e) * .27, .04, .22, .04, dark); } m.lathe([[.34, 1.15], [.33, 1.2], [.18, 1.29], [0, 1.32]], 14, rgb('#4d6a5e')).box(0, .5, .305, .2, .2, .01, [.92, .92, .88], .15).box(0, .55, .312, .1, .1, .005, rgb('#2f8a5a')); }
        else if (q < .66) { m.box(-1.5, 0, -.6, .1, 2.5, .1, steel).box(1.5, 0, -.6, .1, 2.5, .1, steel).box(0, 2.5, -.1, 3.6, .12, 1.5, rgb('#e2231a')).box(0, .3, -.62, 3, 2, .03, [.6, .85, .92], .22).box(0, .5, -.35, 2.6, .07, .4, rgb('#ff6410')); A.at(x, .15, z, a).quad(v3(1.75, .5, .5), v3(1.75, .5, -.5), v3(1.75, 2.4, -.5), v3(1.75, 2.4, .5), v3(1, 0, 0), adUV(R() * 4 | 0, 's'), [1, 1, 1], .95).home(); w.seat(x - nx * .35, .72, z - nz * .35, a, 1); L(x, z, 5, '#eafaff', .6); }
        else if (q < .8) for (let i = -2; i <= 2; i++) m.cyl(i * .8, 0, .85, 0, .07, .07, 6, white); M.home(); GP.home(); }
      if (Math.abs(cx + nx * 42) < 374 && Math.abs(cz + nz * 42) < 290 && !special) for (let t = -20; t <= 20; t += 5.6) if (R() < .42) { const [x, z] = at(t + R() * .4, 33.6), v = R() < .16 ? 1 : 0; parked[v].push([x, 0, z, a + Math.PI / 2 + (R() < .5 ? 0 : Math.PI), 1, pick(PAINT)]); w.box(x, z, s % 2 ? 1.8 : 4.2, s % 2 ? 4.2 : 1.8, 0, v ? 2 : 1.35); }
      { const [x, z] = at(-28.5, 28.5); M.at(x, .15, z, a).cyl(0, 0, 3.3, 0, .07, .06, 8, dark).cyl(0, 0, .3, 0, .13, .1, 8, dark).cyl(0, 3.3, 3.36, 0, .075, .02, 8, dark).box(0, 2.4, .12, .32, .95, .22, rgb('#151c20')).box(0, 2.3, .03, .56, 1.15, .025, rgb('#151c20')); for (const [x, y, w, h] of [[0, 2.3, .6, .02], [0, 3.44, .6, .02], [-.29, 2.3, .02, 1.16], [.29, 2.3, .02, 1.16]]) M.box(x, y, .045, w, h, .005, [.92, .93, .9], .15); for (const y of [2.72, 2.98, 3.24]) { M.box(0, y, .33, .24, .015, .2, dark); for (const e of [-1, 1]) M.box(e * .115, y - .12, .31, .012, .13, .16, dark); } M.box(-.14, 1.75, 0, .14, .42, .2, rgb('#151c20')).box(0, .95, .09, .13, .22, .06, rgb('#e0b01c')).box(0, 1.02, .122, .05, .05, .01, [.95, .95, .95], .4); M.box(0, 3.02, .24, .18, .18, .03, [.16, .03, .02]).box(0, 2.76, .24, .18, .18, .03, [.16, .1, .02]).box(0, 2.5, .24, .18, .18, .03, [.02, .14, .08]).home(); signals.push([x, z, a]); }
    }
  }
  GR.box(WARREN.x, 0, WARREN.z, 148, .15, 148, rgb('#6a665c'), 0, { uv: 1 });
  // promenade
  for (const s of [1, -1]) for (let t = -384; t <= 384; t += 3) for (const v of [0, 1]) { if (!v && Math.abs(t) > 303) continue; const x = v ? t : s * 387.6, z = v ? s * 303.6 : t; if (v && s > 0 && x > PIER.x0 && x < PIER.x1) continue; M.box(x, .15, z, .07, 1.05, .07, white); }
  for (const s of [1, -1]) { for (const y of [.65, 1.15]) { M.box(s * 387.6, y, 0, .06, .06, 607, white); if (s < 0) M.box(0, y, -303.6, 775, .06, .06, white); else { M.box((-EDGE_X + PIER.x0) / 2, y, 303.6, PIER.x0 + EDGE_X, .06, .06, white); M.box((EDGE_X + PIER.x1) / 2, y, 303.6, EDGE_X - PIER.x1, .06, .06, white); } }
    for (let t = -285; t <= 285; t += 19) { lamp(s * 380, t, s * Math.PI / 2, '#c8f0ff');  if (t % 2) { const turn = R() * 6; trees.push(s > 0 && t > 190 ? [s * 382.5, .15, t + 9, turn, .8] : [s * 378.7, .15, t + 9, turn, .6]); /* the old line runs over the rest */ } } }

  for (const s of [1, -1]) for (let t = -380; t <= 380; t += 19)
    lamp(t, s * 296, s > 0 ? 0 : Math.PI, '#c8f0ff');

  /* ---- plaza: the Halo ---- */
  const halo = new THREE.Group(), rings = [], prof = [[8, .15], [6, 2], [4.4, 7], [3.2, 18], [2.4, 40], [2, 90], [2.2, 146], [3.4, 152], [13, 155], [15, 156.4], [14.4, 158], [0, 158.2]];
  GP.lathe(prof, 32, white); for (let i = 0; i < 5; i++) w.cyl(0, 0, [7, 5, 3.4, 2.6, 2.2][i], [0, 2, 7, 18, 50][i], [2, 7, 18, 50, 152][i]); w.cyl(0, 0, 14.6, 153.5, 158.1); M.cyl(0, 156, 156.7, 0, 15.2, 15.2, 40, [.45, .95, 1], 1.5); M.cyl(0, 158, 176, 0, .5, .06, 8, white); glow.push([0, 176, 0, '#ff3020', 8, 1]); glow.push([0, 156, 0, '#7fe8ff', 60]);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; M.box(Math.sin(a) * 2.3, 20, Math.cos(a) * 2.3, .3, 125, .3, [.4, .9, 1], .9); }
  [[24, 1.5, 100], [32, 1.1, 118], [18, 1.2, 134]].forEach(([r, t, y], i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, t, 10, 72)); const g = m.geometry; const n = g.attributes.position.count; g.setAttribute('aCol', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3)); g.setAttribute('aGlow', new THREE.Float32BufferAttribute(new Float32Array(n), 1)); m.material = mat({ defs: ['CHROME'] }); m.position.y = y; rings.push(m); scene.add(m); });
  const scr = new GB(); for (let i = 0; i < 3; i++) { const a = i / 3 * 6.283; scr.lathe([[9.5, 22], [9.5, 32]], 14, [1, 1, 1], 0, { a0: a - .8, a1: a + .8 }); for (const y of [21.6, 32]) GP.lathe([[9.3, y], [9.8, y], [9.8, y + .4], [9.3, y + .4]], 14, white, 0, { a0: a - .82, a1: a + .82 }); }
  { const g = scr.geo(), u = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < u.count; i++) u.setX(i, (i % 30 >> 1) / 14); const m = new THREE.Mesh(g, screen(0, '#04264a', '#7ff0ff', '#ff7a1a', 1.5, undefined, G.uEra)); scene.add(m); }
  L(0, 0, 46, '#4ac8e8', .5); L(0, 0, 18, '#ffffff', .6);
  const orbAt = []; for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + .4, r = 16 + (i % 3) * 4.5, s = 1 + (i * 37 % 10) / 7, x = Math.sin(a) * r, z = Math.cos(a) * r; orbAt.push([x, z, s * 1.12]); GP.cyl(x, .15, .5, z, s * 1.25, s, 20, white); M.cyl(x, .5, .54, z, s * .9, s * .9, 20, [.5, .95, 1], .5); L(x, z, 8, '#9fd4ff', .75); }
  const beads = buildOrbs(scene, orbAt); scene.add(beads.plate.mesh(mat({ defs: ['GRIT'], side: THREE.DoubleSide })));
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; const x = Math.sin(a) * 27, z = Math.cos(a) * 27; if (Math.abs(x) < 24 || Math.abs(z) < 24) trees.push([x * .98, .15, z * .98, a, .95]); }

  /* ---- glass garden ---- */
  const gx = -P, gz = -P, glass = new GB(), orbs = []; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { if (i === 0 && j === 0) continue; const r = Math.hypot(i, j), h = 3 + Math.max(0, 5.2 - r) * 7 * (.35 + R()) + R() * 3, x = gx + i * 6, z = gz + j * 6; glass.box(x, .15, z, 2.5, h, 2.5, rgb(R() < .12 ? '#a8f0ff' : '#2f86d8'), .5, { skip: '' }); w.box(x, z, 2.5, 2.5, 0, h + .15); M.box(x, .16, z, 2.7, .08, 2.7, [.5, .85, 1], .9); }
  L(gx, gz, 44, '#2f8cff', .95); L(gx, gz, 24, '#9fe4ff', .5); for (let i = 0; i < 7; i++) orbs.push(i);
  const orbPts = glows(orbs.map(i => [0, 0, 0, ['#ffffff', '#7fe8ff', '#5aa8ff', '#ff9a4a', '#c9f02e', '#ffffff', '#7fe8ff'][i], 7]), G.uEra); scene.add(orbPts);
  scene.add(Object.assign(new THREE.Mesh(glass.geo(), mat({ alpha: .34, defs: ['GLOSS'] })), { renderOrder: 3 }));

  /* ---- pier and wheel ---- */
  const px = (PIER.x0 + PIER.x1) / 2; GR.flat(px, .15, 336, 56, 72, rgb('#9a7a58'), 0, 1); M.box(px, -1.2, 336, 56, 1.3, 72, rgb('#6d5238'), 0, { skip: 't' }); for (let i = -2; i <= 2; i++) for (let j = 0; j < 5; j++) M.cyl(px + i * 12, -9, 0, 304 + j * 16, .6, .6, 8, conc);
  const wheel = new THREE.Group(), wg = new GB(), wy = 57, wz = 344; wheel.position.set(px, wy, wz); const N = 28, RW = 50;
  for (let i = 0; i < 56; i++) for (const s of [1, -1]) { const a = i / 56 * 6.283, b = (i + 1) / 56 * 6.283, m = (a + b) / 2, len = 6.283 * RW / 56; wg.mtx(new THREE.Matrix4().makeRotationZ(m).multiply(new THREE.Matrix4().makeTranslation(RW, 0, s * 1.6))).box(0, -len / 2, 0, .5, len, .5, white, .15).home(); if (i % 2) wg.mtx(new THREE.Matrix4().makeRotationZ(m)).box(RW / 2, -.05, s * .8, RW, .1, .1, steel).box(RW, -.1, 0, .2, .2, 3.2, steel).home(); wg.mtx(new THREE.Matrix4().makeRotationZ(m)).box(RW - .4, -.5, s * 1.6, .12, 1, .55, i % 4 < 2 ? [.45, .95, 1] : [1, 1, 1], 1.6).home(); }
  wg.mtx(new THREE.Matrix4().makeRotationX(Math.PI / 2)).cyl(0, -4, 4, 0, 2, 2, 16, white).home(); wheel.add(wg.mesh(mat({}))); const cab = new GB(); cab.ball(0, 0, 0, 1.9, 14, rgb('#cfeefa'), .3, .8); cab.box(0, -.7, 0, 3.4, .25, 2, white); const cabs = inst(cab.geo(), mat({ defs: ['GLOSS'] }), Array.from({ length: N }, () => [0, 0, 0])); wheel.add(glows(Array.from({ length: 84 }, (_, i) => { const a = i / 84 * 6.283; return [Math.cos(a) * RW, Math.sin(a) * RW, i % 2 ? 2 : -2, i % 6 < 2 ? '#ff8a3a' : i % 6 < 4 ? '#7fe8ff' : '#ffffff', 3.4]; }), G.uEra)); scene.add(wheel, cabs);
  for (const s of [1, -1]) for (const q of [1, -1]) { const a = v3(px, wy, wz + s * 4), b = v3(px + q * 17, 0, wz + s * 11), d = b.clone().sub(a), m = new THREE.Matrix4().compose(a, new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), d.clone().normalize()), v3(1, 1, 1)); M.mtx(m).cyl(0, 0, d.length(), 0, .8, 1.1, 10, white).home(); w.cyl(b.x, b.z, 1.2, 0, 8); } w.box(px, wz, 5, 9, wy - 2, wy + 2);
  L(px, 336, 40, '#7fdcff', .7); for (let i = 0; i < 4; i++) { const x = px + (i - 1.5) * 13; w.box(x, 312, 6, 4, 0, 2.75); L(x, 308, 7, '#ffe0b0', .7); }

  /* ---- traffic ---- */
  const cars = [], add = (n, k, fn) => { for (let i = 0; i < n; i++) cars.push({ k, ...fn(i) }); }, RL = [-210, -126, -42, 42, 126, 210];
  add(92, 0, i => { const a = R() * 5 | 0, b = a + 1 + (R() * (5 - a) | 0), c = R() * 5 | 0, d = c + 1 + (R() * (5 - c) | 0), cw = i % 2 ? 3.2 : -3.2; const q = route(RL[a] + cw, RL[c] + cw, RL[b] - cw, RL[d] - cw, 6); return { q, s: R() * q.len, v: (i % 2 ? 1 : -1) * (8 + R() * 6), c: pick(PAINT), y: 0 }; });
  add(20, 1, i => { const q = i % 2 ? route(-294 + 3.2, -210 + 3.2, 210 - 3.2, 126 - 3.2, 6) : route(-210 + 3.2, -126 + 3.2, 294 - 3.2, 210 - 3.2, 6); // both stay clear of the walled city and the mall
    return { q, s: i * 99, v: 9, c: pick(PAINT), y: 0 }; });
  add(15, 2, i => { const g = i % 3, q = route([-42, -126, -210][g] - 3.2, [-126, -42, -210][g] - 3.2, [126, 210, 42][g] + 3.2, [42, 126, 210][g] + 3.2, 8); return { q, s: R() * q.len, v: -8, c: '#ffffff', y: 0 }; });
  add(60, 3, i => { const e = 30 + i * 7 % 330, q = route(-e - 40, -e, e, e + 30, 26); return { q, s: R() * q.len, v: (i % 2 ? 1 : -1) * (18 + R() * 16), c: pick(PAINT), y: e > 180 && e < 328 ? 196 + (i * 13 % 60) * .7 : 46 + (i * 13 % 60) + (e > 95 && e < 335 ? 62 : 0) }; }); // those that cross the walled city stay above its towers
  // More flying traffic follows the streets between the towers. Its own random numbers leave the rest of the city as it was.
  { const r = rng(2049); add(56, 3, i => { const a = r() * 5 | 0, b = a + 1 + (r() * (5 - a) | 0), c = r() * 5 | 0, e = c + 1 + (r() * (5 - c) | 0), way = i % 2 ? 1 : -1, k = way * (3 + r() * 3.5), q = route(RL[a] + k, RL[c] + k, RL[b] - k, RL[e] - k, 11); return { q, s: r() * q.len, v: way * (16 + r() * 18), c: PAINT[r() * PAINT.length | 0], y: 25 + (i * 17 % 15) * 6.5 + r() * 3 }; }); }
  const kerb = [], off = c => (c.n * 37 % 101) / 101 >= (c.y ? life.air : life.cars); cars.forEach((c, i) => c.n = i);
  { const r = rng(82); for (const c of cars) { c.m = c.k === 0 ? [0, 0, 1, 2, 2, 3][r() * 6 | 0] : r() * MODELS[c.k].length | 0; c.c = paintOf(c.k, c.m, c.c); } } // which design
  const fleets = [0, 1, 2, 3].map(k => { const l = cars.filter(c => c.k === k), g = carGeo(k), cm = mat({ defs: ['TINT', 'GLOSS'] }), me = inst(g.clone(), cm, l.map(c => [0, 0, 0, 0, 1, c.k === 0 && c.c === '#ffffff' ? '#c4161c' : c.c])); if (parked[k]) { const q = scatter(g, cm, parked[k]); q.forEach(m => { m.userData.all = m.count; m.userData.kind = k; }); kerb.push(...q); scene.add(...q); } scene.add(me); return { me, l }; });
  const fine = new Fleet(scene, mat({ defs: ['TINT', 'GLOSS'] })), stood = [], sat = kerb.flatMap(me => { const k = me.userData.kind, out = []; for (let i = 0; i < me.userData.all; i++) { const at = new THREE.Matrix4(); me.getMatrixAt(i, at); const c = me.geometry.attributes.iCol, n = Math.abs(Math.round(at.elements[12] * 7 + at.elements[14] * 13)), m = k ? n % 2 : [0, 1, 0, 3, 2, 3][n % 6]; const red = !k && m === 2; if (red) c.setXYZ(i, ...rgb('#c4161c')); out.push({ me, i, k, m, at, x: at.elements[12], z: at.elements[14], c: red ? [1, 1, 1] : [c.getX(i), c.getY(i), c.getZ(i)] }); } return out; }), nil = new THREE.Matrix4().makeScale(0, 0, 0), look = v3(1e6, 0, 0); let nearT = 0;
  cars.forEach(c => c.rgb = rgb(c.c)); const flow = new Traffic(scene, cars.filter(c => !c.y), off, signals);
  // Every street car leaves three trails spread along its route, as if the shutter had been open for a while.
  const shots = cars.flatMap(c => c.y ? [[c, 0, 0]] : [[c, 0, 0], [c, .34, .5], [c, .67, -.45]]), trails = new Trails(scene, shots.map(([c, , lane]) => { const w = [.62, .7, .95, .75][c.k], y = c.y ? 0 : .65, half = c.y ? .16 : .1; return [[lane - w, y, half], [lane + w, y, half]]; })), carPath = c => (s, o) => { c.q.at(s, o); o.y = c.y; }; cars.forEach(c => c.path = carPath(c));
  const heads = new Beams(cars.length); scene.add(heads.mesh);

  /* ---- walkers ---- */
  const NW = 340, walk = crowd(NW, { seed: 4 }), wk = []; for (let i = 0; i < NW; i++) { const cb = i % 17 < 9 ? 1.5 : 3.4, ix = Math.round((R() - .5) * 2 * cb), iw = Math.round((R() - .5) * 2 * cb), iz = TAKEN[ix + ',' + 2] || TAKEN[ix + ',' + iw] ? 0 : iw, r = 28.4 + R() * 1.6, q = route(ix * P - r, iz * P - r, ix * P + r, iz * P + r, 2); wk.push({ q, s: R() * q.len, v: (R() < .5 ? 1 : -1) * (1.1 + R() * .6), ph: R() * 6 }); walk.userData.iA.setY(i, 0); } scene.add(walk);

  // Walkers left far behind rejoin on a pavement near the camera, so the streets around you stay busy at no extra cost.
  const crowdAt = v3(1e6, 0, 0), spot = {};
  function rejoin(p, cam, jumped) {
    const ix = clamp(Math.round(cam.x / P + (Math.random() - .5) * 3), -4, 4), iz = clamp(Math.round(cam.z / P + (Math.random() - .5) * 3), -3, 3); if (TAKEN[ix + ',' + iz]) return; const r = 28.4 + Math.random() * 1.6;
    const q = route(ix * P - r, iz * P - r, ix * P + r, iz * P + r, 2), s = Math.random() * q.len; q.at(s, spot);
    const far = Math.hypot(spot.x - cam.x, spot.z - cam.z);
    if (far < 135 && far > (jumped ? 7 : 80)) { p.q = q; p.s = s; }
  }

  /* ---- landscape instances ---- */
  // a street lamp: a cast foot with a door in it, a pole in two parts, a curved arm with a flat head over the road, a small lantern over the pavement and a cloth banner
  const lg = new GB(), slate = rgb('#3a474f'), pole = rgb('#8d9aa1'), RXM = a => new THREE.Matrix4().makeRotationX(a), warmL = [1, .93, .8];
  lg.lathe([[.25, 0], [.25, .06], [.19, .1], [.17, .42], [.2, .46], [.2, .52], [.13, .62], [.115, 1.0]], 8, slate).box(0, .16, .165, .13, .24, .03, dark).lathe([[.115, 1.0], [.125, 1.03], [.125, 1.09], [.085, 1.13], [.075, 3.3], [.1, 3.33], [.1, 3.41], [.066, 3.45], [.055, 5.8]], 6, pole);
  for (let i = 0; i < 5; i++) { const a = i / 5 * 1.4, b = (i + 1) / 5 * 1.4, y = 5.8 + Math.sin(a), z = (1 - Math.cos(a)) * 1.4; lg.mtx(RXM((a + b) / 2).setPosition(0, y, z)).lathe([[.055 - i * .003, 0], [.052 - i * .003, .33]], 6, pole).home(); } lg.mtx(RXM(.95).setPosition(0, 5.45, .03)).lathe([[.018, 0], [.018, 1.12]], 4, slate).home();
  { const top = [[-.42, .1, .02], [-.3, .17, .075], [.05, .235, .1], [.4, .22, .07], [.55, .13, .02]]; lg.mtx(new THREE.Matrix4().makeTranslation(0, 6.76, 1.82)); for (let i = 0; i < 4; i++) { const [z0, w0, h0] = top[i], [z1, w1, h1] = top[i + 1]; for (const e of [-1, 1]) lg.quad(v3(0, h0, z0), v3(e * w0, 0, z0), v3(e * w1, 0, z1), v3(0, h1, z1), v3(e * .45, .9, 0).normalize(), undefined, slate).quad(v3(0, -.012, z0), v3(e * w0, 0, z0), v3(e * w1, 0, z1), v3(0, -.012, z1), v3(0, -1, 0), undefined, dark); }
    for (let i = 0; i < 4; i++) lg.box(0, -.035, -.22 + i * .19, .3, .02, .14, warmL, 2.1); for (let i = 0; i < 5; i++) lg.box(0, .06, -.2 + i * .1, .1, .06, .02, dark); lg.box(0, .1, .3, .07, .07, .07, pole).home(); }
  lg.box(0, 3.35, -.36, .04, .04, .6, slate).box(0, 3.2, -.36, .02, .02, .4, slate).at(0, 3.02, -.66).lathe([[.13, .3], [.15, .26], [.06, .38], [0, .4]], 7, slate).lathe([[.07, .02], [.1, .26]], 7, warmL, 1.35).lathe([[0, -.02], [.05, -.02], [.075, .02]], 7, slate).home();
  for (const y of [3.95, 5.25]) lg.box(0, y, -.3, .025, .025, .52, slate); for (const e of [-1, 1]) lg.quad(v3(e * .008, 3.97, -.07), v3(e * .008, 3.97, -.53), v3(e * .008, 5.25, -.53), v3(e * .008, 5.25, -.07), v3(e, 0, 0), [[1, 0], [1, 0], [1, 0], [1, 0]]).box(e * .012, 4.45, -.3, .004, .3, .3, [.95, .95, .92], .12).box(e * .015, 4.52, -.3, .004, .16, .16, [1, 1, 1], 0, { uv: 1 }).box(e * .012, 4.12, -.3, .004, .03, .34, [.95, .95, .92], .12).box(e * .012, 5.08, -.3, .004, .03, .34, [.95, .95, .92], .12); lg.box(.09, 2.2, 0, .02, .34, .24, rgb('#1f5fae')).box(.102, 2.3, 0, .004, .1, .16, [1, 1, 1], .2);
  scatter(lg.geo(), mat({ side: THREE.DoubleSide, defs: ['TINT'] }), lamps.map((l, i) => [...l, 1, ['#1f7fc4', '#ff6410', '#1a9a72', '#c4286a'][(i * 7 >> 2) % 4]])).forEach(m => { m.layers.set(1); scene.add(m); });
  const tr = new GB(), bark = rgb('#5a4634'); tr.lathe([[.34, 0], [.22, .14], [.165, .5], [.14, 1.5], [.11, 2.7]], 9, [rgb('#46382a'), rgb('#4f3f2f'), bark, bark, bark]); for (let i = 0; i < 5; i++) { const a = i * 1.26, m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(1.25, a, 0, 'YXZ')).setPosition(Math.sin(a) * .1, .14, Math.cos(a) * .1); tr.mtx(m).lathe([[.07, 0], [.012, .42]], 5, rgb('#46382a')); } for (const [a, y, l, k] of [[.5, 1.9, 1.7, .62], [2.5, 2.05, 1.6, .7], [4.4, 1.75, 1.75, .75], [5.6, 2.35, 1.5, .4]]) tr.mtx(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(k, a, 0, 'YXZ')).setPosition(0, y, 0)).lathe([[.075, 0], [.03, l]], 6, bark); tr.home(); [[0, 4.1, 0, 1.45], [.95, 3.45, .5, 1.05], [-.85, 3.55, -.55, 1.1], [.1, 5.1, -.2, 1.05], [-.25, 3.35, 1, .95], [.85, 4.5, -.7, .85], [-.95, 4.45, .55, .9], [.55, 5, .7, .75], [.2, 3.2, -1.15, .8]].forEach(([x, y, z, r], i) => { tr.ball(x, y, z, r, 8, rgb(['#4f9a3c', '#3f8434', '#5aa845', '#74bf52', '#478f3a', '#68b34a', '#3b7c31', '#7fc75a', '#36732d'][i]), .05, .82); }); scene.add(...scatter(tr.geo(), mat({ defs: ['SWAYTREE'] }), trees)); trees.forEach(t => w.cyl(t[0], t[2], .2, 0, 3));

  /* ---- blimp ---- */
  const blimp = new THREE.Group(), bg = new GB(); bg.mtx(new THREE.Matrix4().makeRotationX(Math.PI / 2)); const bp = []; for (let i = 0; i <= 16; i++) { const t = i / 16; bp.push([Math.sin(Math.PI * t ** .85) * 7.5 + .01, (t - .5) * 44]); } bg.lathe(bp, 22, bp.map((_, i) => i % 8 < 2 ? rgb('#ff6410') : white)); bg.home(); bg.box(0, -9.3, 2, 3, 2.2, 9, steel, 0, { skip: 'B' }); bg.box(0, -8.6, 2, 3.05, .8, 7, [1, .9, .7], 1); for (const [a, b] of [[0, 6], [0, -6], [6, 0], [-6, 0]]) bg.box(a * .8, b * .8 - 3, -18, a ? 6 : .4, a ? .4 : 6, 6, rgb('#0b63c8'), 0, { skip: 'B' }); blimp.add(bg.mesh(mat({ defs: ['GLOSS'], side: THREE.DoubleSide }))); const bs = screen(2, '#0b3f8c', '#7fe3ff', '#c9f02e', 3); for (const s of [1, -1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(20, 7), bs); m.position.set(s * 7.4, 0, 2); m.rotation.y = s * Math.PI / 2; blimp.add(m); } scene.add(blimp);

  /* ---- meshes ---- */
  gF.forEach((g, i) => { const all = chunked(g.geo(), mat({ defs: i === 3 ? ['FACADE', 'BRICKS'] : ['FACADE'], map: facade(i) })); for (const m of all) m.userData.front = i; scene.add(...all); }); const ms = [[M, { defs: ['GRIT'], side: THREE.DoubleSide }], [GP, { defs: ['GLOSS'], side: THREE.DoubleSide }], [C, { defs: ['CHROME'] }], [S, { defs: ['MAP', 'PANE'], map: shopT }], [A, { defs: ['MAP'], map: adT }]].flatMap(([g, o]) => chunked(g.geo(), mat(o))); scene.add(...ms);
  const traffic = Array.from({length: 6}, () => new THREE.Vector4(9999, 9999, 0, 1));
  const streetMaterial = () => mat({ defs: ['GROUND'], uniforms: { uTraffic: { value: traffic } } });
  const ground = GR.mesh(streetMaterial()), marks = MK.mesh(streetMaterial()); marks.material.polygonOffset = true; marks.material.polygonOffsetFactor = -2; marks.material.polygonOffsetUnits = -4; ground.layers.set(1); marks.layers.set(1);
  const sg = new THREE.PlaneGeometry(6000, 6000, 1, 1).rotateX(-Math.PI / 2); sg.setAttribute('aCol', new THREE.Float32BufferAttribute(new Float32Array(12).fill(1), 3)); sg.setAttribute('aGlow', new THREE.Float32BufferAttribute(new Float32Array(4), 1)); const sea = new THREE.Mesh(sg, mat({ defs: ['SEA'] })); sea.position.y = -1.3; sea.layers.set(1); scene.add(ground, marks, sea);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthTest: false, depthWrite: false, uniforms: { ...G, uWorld: { value: 0 } }, vertexShader: `varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}`,
    fragmentShader: COMMON + `varying vec3 d;
     // The planet in 2602. Its core burst: the crust hangs in plates round a hollow, with rubble drifting off one side. p: 1 at the old edge.
     vec3 ruin(vec3 sky,vec2 p,vec3 sun,float k){
      const vec3 RED=vec3(1.,.085,.03);const vec2 core=vec2(.12,-.06),side=vec2(.82,.572);
      float R=length(p),out1=dot(p,side),push=k*(.06+.34*smoothstep(-.1,1.1,out1)),glowing=.88+.12*sin(uTime*.45);vec3 lit=uSkyHor*.9+.09,c=sky;
      vec2 q=core+(p-core)/(1.+push),x=q*2.7+7.,g=floor(x),f=fract(x),near=vec2(0.),mc=vec2(0.);float best=9.,edge=9.;
      for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 o=vec2(i,j),h=vec2(hash(g+o),hash(g+o+31.7))*.86+.07,v=o+h-f;float l=dot(v,v);if(l<best){best=l;near=v;mc=g+o;}}
      for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){vec2 o=mc-g+vec2(i,j),h=vec2(hash(g+o),hash(g+o+31.7))*.86+.07,v=o+h-f;if(dot(near-v,near-v)>1e-4)edge=min(edge,dot(.5*(near+v),normalize(v-near)));}
      vec2 at=(x+near-7.)/2.7;float id=hash(mc+3.3),r=length(q),deep=length(q-core),off=dot(at,side);edge=edge/2.7-(vnoise(q*17.)-.5)*.035;
      float gap=k*(.018+.035*id+.07*smoothstep(0.,.9,off)),here=step(.3*k,length(at-core))*(1.-k*step(.42,off)*step(id,.5)),ball=1.-smoothstep(.985,1.,r+(vnoise(p*9.)-.5)*.05*k);
      float plate=smoothstep(gap,gap+.012,edge)*here*ball,heat=exp(-deep*1.5);
      c+=RED*.16*k*glowing*exp(-R*1.5); // dust lit from inside
      // the hollow: burnt black, a few embers left where the core was
      float hollow=(1.-smoothstep(.9,.95,r+.5*k*smoothstep(.2,1.,out1)+(vnoise(q*6.)-.5)*.24+(vnoise(q*23.)-.5)*.07))*min(1.,k*4.);
      vec3 pit=vec3(.035,.012,.012)+RED*(.7*exp(-deep*4.)*smoothstep(.5,.85,vnoise(q*13.+uTime*.02))+.17*exp(-deep*2.6))*glowing;c=mix(c,pit,hollow*.94);
      // plates of dead crust, scorched and split
      float z=sqrt(max(0.,1.-r*r)),rough=vnoise(q*8.+id*9.)*.6+vnoise(q*21.)*.4,day=max(dot(normalize(vec3(q+(vec2(id,hash(mc+9.))-.5)*.5*k,z+.05)),sun),0.);
      vec3 rock=lit*mix(vec3(.62,.55,.5),vec3(.34,.27,.25),smoothstep(.3,.75,vnoise(vec2(q.x*1.5+q.y*.4,q.y*8.))))*(.55+.7*rough)*(.2+1.05*day);
      float w=vnoise(q*3.6+vnoise(q*9.)*.9+2.)-.5,w2=vnoise(q*8.5+vnoise(q*17.)*.7+8.)-.5,crack=(1.-smoothstep(.008,.034,abs(w)))+(1.-smoothstep(.01,.05,abs(w2)))*.55*smoothstep(.9,.2,deep);
      rock*=1.-.5*smoothstep(.12,.0,abs(w));rock+=RED*(crack*(.4+1.25*heat)+exp(-max(edge-gap,0.)*58.)*(.15+1.1*heat))*glowing*k;c=mix(c,rock,plate*.96);
      // rubble, thinning out as it drifts away
      for(int e=0;e<2;e++){float n1=e==0?5.5:11.;vec2 y=p*n1+float(e)*19.+vec2(uTime*.004,0.),b=floor(y),v=fract(y)-.5-(vec2(hash(b+1.),hash(b+2.))-.5)*.5;vec2 mid=p-v/n1;float far=length(mid),on=step(hash(b+5.),k*(e==0?.5:.6)*smoothstep(.1,.8,dot(normalize(mid),side))*smoothstep(2.5,1.1,far))*step(1.02,far),an=atan(v.y,v.x),rad=(.12+.2*hash(b+6.))*(.75+.5*vnoise(vec2(an*1.6+hash(b)*40.,3.)));
       float lump=on*(1.-smoothstep(rad-.05,rad,length(v)));c=mix(c,lit*(.2+.35*smoothstep(-.2,.25,dot(v,sun.xy)))+RED*.55*glowing*smoothstep(.0,.3,dot(v,normalize(core-mid)))*exp(-(far-1.)*1.3),lump*.95);}
      return c;}
     void main(){vec3 n=normalize(d);vec3 c=skyCol(n);float a=atan(n.x,n.z)*50.;
     if(n.y>0.){vec2 q=n.xz/(n.y+.12);float t=uWorld*.006;float f=vnoise(q*1.3+t)*.5+vnoise(q*2.9-t)*.28+vnoise(q*6.1+t*2.)*.15+vnoise(q*13.)*.07;float m=smoothstep(.62-uCloud*.32,.9-uCloud*.2,f)*smoothstep(.0,.16,n.y);c=mix(c,mix(uSkyHor*1.12,uSkyMid*1.5,smoothstep(.4,.85,f))+uSunCol*.12,m*.75);
      vec2 s=vec2(atan(n.x,n.z)*70.,n.y*90.);vec2 i=floor(s);float h=hash(i);c+=uStars*step(.965,h)*smoothstep(.2,.02,length(fract(s)-.5))*smoothstep(.12,.5,n.y)*(1.-m)*(.6+.4*sin(uTime*2.+h*900.));
      vec3 pd=normalize(vec3(.62,.34,-.7));float pr=acos(clamp(dot(n,pd),-1.,1.));vec3 clear=c;if(pr<.115){float sh=smoothstep(-.09,.09,dot(n-pd,normalize(vec3(-.6,.6,.2)))*1.);vec3 pc=mix(c,uSkyHor*1.25+.12,.25+.6*sh);pc*=.93+.14*vnoise(n.xy*46.+vec2(0.,n.y*90.));c=mix(pc,c,smoothstep(.111,.115,pr));}
      vec3 pu=cross(pd,normalize(vec3(.25,1.,.1)));vec3 pn=normalize(cross(pd,pu)+pd*.2);float dn=dot(n,pn);vec3 on=n/max(dot(n,pd),.01)-pd;float broke=smoothstep(.2,.95,uEra);vec2 pq=vec2(dot(on,pu),dot(on,cross(pu,pd)));
      if(uEra>.01&&pr<.36){vec3 sl=vec3(-.6,.6,.2);c=mix(c,ruin(clear,pq/.1155,normalize(vec3(dot(sl,pu),dot(sl,cross(pu,pd)),.45)),broke),smoothstep(.02,.35,uEra));}
      float er=length(vec2(dot(on,pu),dot(on,cross(pu,pd))*5.));float rg=smoothstep(.15,.155,er)*smoothstep(.235,.23,er)*(.55+.45*step(.3,fract(er*52.)));if(broke>0.){float ra=atan(pq.y*5.,pq.x);rg*=mix(1.,smoothstep(.42,.5,vnoise(vec2(ra*2.2+9.,er*14.)))*(.35+.65*step(.4,hash(floor(vec2(ra*70.,er*150.))))),broke);} // the ring is down to stretches of gravel
      if(dot(n,pd)>0.&&(pr>.115||dot(on,cross(pu,pd))<0.))c=mix(c,uSkyHor*1.3+.15,rg*.55);}
     for(int k=0;k<2;k++){float e=a*(k==0?1.:.63)+float(k)*31.;float id=floor(e),h=hash(vec2(id,float(k)+2.)),ht=.008+(k==0?.05:.032)*h*h*step(.25,hash(vec2(floor(e*.09),4.)));if(n.y<ht&&n.y>-.02){vec3 b=mix(uSkyHor,uSkyTop,k==0?.42:.6);vec2 w=vec2(fract(e)*7.,n.y*420.);b+=step(.8,hash(floor(w)+id))*vec3(1.,.8,.5)*.5*uWin;c=mix(b,c,uMist*.88);}}
     gl_FragColor=vec4(c,1.);}` })); sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);

  const buildLight = () => { const Z = 2048, [c, x] = cv(Z, Z), k = Z / LM_SIZE; x.fillStyle = '#000'; x.fillRect(0, 0, Z, Z); x.globalCompositeOperation = 'lighter'; for (const [a, b, r, h, i] of lights) { if (!r) continue; const X = (a + LM_SIZE / 2) * k, Y = (b + LM_SIZE / 2) * k, q = r * k, g = x.createRadialGradient(X, Y, 0, X, Y, q), t = col(h), s = v => `rgba(${t.r * 255 | 0},${t.g * 255 | 0},${t.b * 255 | 0},${v * i * .62})`; g.addColorStop(0, s(1)); g.addColorStop(.3, s(.55)); g.addColorStop(.65, s(.16)); g.addColorStop(1, s(0)); x.fillStyle = g; x.fillRect(X - q, Y - q, q * 2, q * 2); } const t = tex(c); t.flipY = false; G.uLM.value = t; };
  const updateHorizon = buildHorizon(scene, w, glow, { fine, rough: (k, l) => { const m = inst(carGeo(k), fine.sets[k][0].me.material, l.map(c => [0, 0, 0, 0, 1, c.far])); m.frustumCulled = false; return m; } }), updateTrain = buildTrain(scene, w, glow), updateOld = buildOldLine(scene, w, glow, L);
  const wheelSpeed = .03, cabinSpacing = Math.PI * 2 / N;
  function cabinPosition(time, index, out) {
    const angle = time * wheelSpeed + index * cabinSpacing;
    return out.set(px + Math.cos(angle) * (RW + 2.4), wy + Math.sin(angle) * (RW + 2.4), wz);
  }
  const wheelRide = {
    // Board on the rising side with the skyline already in view.
    board: time => Math.round((Math.PI / 4 - time * wheelSpeed) / cabinSpacing),
    position: cabinPosition
  };
  const city = { sea, sky, wheelRide, world: w, addLight: L, glow, buildLight, map: { shops: S }, ground, cars, traffic: flow, plots, trees, tower, M, A, GP };
  const d = new THREE.Object3D(), o = {}, fv = v3(), hc = col('#fff2d0'), JET = col('#ff7a30'), dn = v3();
  city.finishGlow = () => scene.add(glows(glow, G.uEra));
  // t and dt are city time, which can run slow or fast. Small wobbles keep to the ordinary clock.
  city.update = (t, dt, pl, cam, riding = -1, old = -1) => {
    const calmT = G.uTime.value, gone = blurred(), dim = 1 - streak.k;
    rings.forEach((r, i) => { r.rotation.x = Math.PI / 2 + Math.sin(calmT * (.21 + i * .06) + i * 2) * .5; r.rotation.y = Math.sin(calmT * .17 + i) * .5; });
    beads.update(pl, cam, dt); for (const q of beads.orbs) if (!(q.core.visible = G.uEra.value < .4)) q.beads.visible = false; // run dry
    const op = orbPts.geometry.attributes.position; orbs.forEach(i => { const a = t * (.35 + i * .05) + i * .9, r = 9 + (i * 5 % 13); op.setXYZ(i, gx + Math.sin(a) * r, 10 + 7 * Math.sin(t * .4 + i) + i * 2, gz + Math.cos(a) * r); }); op.needsUpdate = true;
    wheel.rotation.z = t * wheelSpeed; for (let i = 0; i < N; i++) { cabinPosition(t, i, d.position); d.rotation.set(0, 0, 0); d.scale.setScalar(1); d.updateMatrix(); cabs.setMatrixAt(i, d.matrix); } cabs.instanceMatrix.needsUpdate = true;
    walk.count = Math.ceil((G.uDetail.value ? NW : NW / 2) * life.people); for (const m of kerb) m.count = G.uEra.value < -.5 ? m.userData.all >> 3 : m.userData.all;
    fine.begin(); if (look.distanceToSquared(cam) > 9 || (nearT -= dt) < 0) { nearT = .5; look.copy(cam); for (const p of stood) p.me.setMatrixAt(p.i, p.at), p.me.instanceMatrix.needsUpdate = true; stood.length = 0; for (const p of sat) if (p.i < p.me.count && (p.x - cam.x) ** 2 + (p.z - cam.z) ** 2 + cam.y ** 2 < FULL) stood.push(p); stood.sort((a, b) => (a.x - cam.x) ** 2 + (a.z - cam.z) ** 2 - (b.x - cam.x) ** 2 - (b.z - cam.z) ** 2); if (stood.length > 40) stood.length = 40; for (const p of stood) p.me.setMatrixAt(p.i, nil), p.me.instanceMatrix.needsUpdate = true; } for (const p of stood) fine.put(p.k, p.m, p.at, p.c); updateHorizon(t, cam);
    blimp.visible = G.uEra.value < .5; // lighter crowds on Balanced and the retro modes
    updateTrain(t, riding, cam, dt);
    updateOld(t, old, cam, dt);
    { const a = t * .022; blimp.position.set(Math.sin(a) * 190, 172 + Math.sin(t * .2) * 4, Math.cos(a) * 190); blimp.rotation.y = a + Math.PI / 2; }
    flow.step(dt, pl.y < 2 ? pl : null, gone); if (!gone) flow.show(); let n = 0; const lit = G.uLamp.value; for (const f of fleets) { f.l.forEach((c, i) => { if (c.y) c.s += c.v * dt; c.q.at(c.s, o); const ha = c.v < 0 ? o.a + Math.PI : o.a; c.x = o.x; c.z = o.z; c.a = ha; d.position.set(o.x, c.y + (c.y ? Math.sin(calmT + i) * .8 : 0), o.z); d.rotation.set(0, ha, 0); const no = off(c); d.scale.setScalar(gone || no ? 0 : 1); d.updateMatrix(); f.me.setMatrixAt(i, !gone && !no && d.position.distanceToSquared(cam) < (c.k > 1 ? FULL * 1.6 : FULL) && fine.put(c.k, c.m, d.matrix, c.rgb) ? nil : d.matrix); fv.set(Math.sin(ha), c.y ? 0 : -.05, Math.cos(ha)); if (c.y) { dn.copy(fv).multiplyScalar(-1); heads.set(n++, d.position.clone().addScaledVector(fv, -2.2), dn, 16, .5, .1, JET, no ? 0 : .5 * dim); } else heads.set(n++, d.position.clone().addScaledVector(fv, 2.1).setY(.62), fv, 13, .25, 1.7, hc, no ? 0 : .16 * lit * dim); }); f.me.instanceMatrix.needsUpdate = true; } fine.done(); heads.done(); d.scale.setScalar(1);
    if (trails.begin()) { shots.forEach(([c, ahead], i) => off(c) ? trails.hide(i) : trails.put(i, c.path, c.s + ahead * c.q.len, Math.min(c.q.len * .9, Math.abs(c.v) * SPAN), Math.sign(c.v))); trails.done(); }
    walk.visible = !gone; // people blur away in a long exposure
    if (G.uDetail.value) {
      const distance = c => (c.x-cam.x)**2 + (c.z-cam.z)**2;
      const nearby = cars.filter(c => !c.y && !off(c)).sort((a,b) => distance(a)-distance(b));
      traffic.forEach((entry,i) => {
        const car = nearby[i];
        if (gone || !car) return entry.set(9999, 9999, 0, 1);
        entry.set(car.x, car.z, Math.sin(car.a), Math.cos(car.a));
      });
    }
    const ia = walk.userData.iA; const jumped = crowdAt.distanceToSquared(cam) > 1600; crowdAt.copy(cam); wk.forEach((p, i) => { p.s += p.v * dt; p.q.at(p.s, o); for (let k = jumped ? 6 : 1; k && cam.y < 90 && (o.x - cam.x) ** 2 + (o.z - cam.z) ** 2 > 21000; k--) { rejoin(p, cam, jumped); p.q.at(p.s, o); } if ((o.x - cam.x) ** 2 + (o.z - cam.z) ** 2 > 40000) return; d.position.set(o.x, .15, o.z); d.rotation.set(0, p.v < 0 ? o.a + Math.PI : o.a, 0); d.scale.setScalar(.94 + (i % 7) * .02); d.updateMatrix(); walk.setMatrixAt(i, d.matrix); ia.setX(i, p.ph + p.s * Math.sign(p.v) * 4.4); }); d.scale.setScalar(1); walk.instanceMatrix.needsUpdate = true; ia.needsUpdate = true;
  };
  return city;
}
