// Holes punched through walls. The wall itself is cut into blocks along a rough grid: the ones that were hit fly out with their piece
// of the front still on them, and behind the hole there are floors, a room and bent bars. Two holes of one flight are joined by a
// tunnel you can see and fly through. At the end every triangle goes back.
import * as THREE from 'three';
import { GB, clamp } from './core.js';

const V = THREE.Vector3, CW = 1.5, CH = 1.42, THICK = .3, DEEP = 4.2, FLOOR = 3.4, MOST = 12, BLOCKS = 420, BACK = 2.1; // BACK: how far behind its collider a front may stand
// A polygon either side of a line: f says how far a corner is on the good side.
function split(poly, f) {
  const a = [], b = [], n = poly.length; for (let i = 0; i < n; i++) {
    const p = poly[i], q = poly[(i + 1) % n], u = f(p), v = f(q); if (u >= 0) a.push(p); if (u <= 0) b.push(p);
    if (u * v < 0) { const k = u / (u - v), c = p.map((x, j) => x + (q[j] - x) * k); a.push(c); b.push(c); }
  } return [a.length > 2 ? a : null, b.length > 2 ? b : null];
}
const fan = (poly, out) => { for (let i = 1; i < poly.length - 1; i++) out.push(poly[0], poly[i], poly[i + 1]); };
const extent = poly => { let s = 0; const a = poly[0]; for (let i = 1; i < poly.length - 1; i++) { const b = poly[i], c = poly[i + 1], x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], X = c[0] - a[0], Y = c[1] - a[1], Z = c[2] - a[2]; s += Math.hypot(y * Z - z * Y, z * X - x * Z, x * Y - y * X) / 2; } return s; };

export function createBreaches(scene, world, { rough, own, solidMesh, dusty, lumps }) {
  const list = [], tmp = new V(), Q = new THREE.Quaternion(), M4 = new THREE.Matrix4(), S = new V(), NONE = new THREE.Matrix4().makeScale(0, 0, 0);
  const blockM = own(new THREE.InstancedMesh((() => { const g = new GB(); g.box(0, -.5, 0, 1, 1, 1, [.44, .43, .41]).box(.28, -.62, .1, .3, .3, .8, [.36, .35, .34]).box(-.3, .36, -.1, .34, .28, .8, [.5, .49, .47]); return g.geo(); })(), rough, BLOCKS));

  // R is how many blocks across, from the middle. Gives back the hole, or null where there is no proper wall to break. Where the
  // front has a gap or a corner it looks a little to the side. from: whoever is watching. The hole furthest from there makes room.
  const TRY = [[0, 0, 1], [0, 1.5, 1], [2, 0, 1], [-2, 0, 1], [0, 0, .7], [3.4, 1, .8], [-3.4, 1, .8], [0, 3.2, .8]];
  let why = '', same = null;
  function open(p, n, R, era, from) {
    while (list.length >= MOST) { let far = null, s = -1; for (const b of list) { const d = b.tun && b.tun === last ? -1 : b.p.distanceTo(from || p); if (d > s) { s = d; far = b; } } close(far || list[0]); }
    let bare = 0; same = null; for (const [u, y, k] of TRY) { const q = p.clone(); q.x -= n.z * u; q.z += n.x * u; q.y += y; const b = cut(q, n, R * k, era); if (b) return b; if (why === 'same') return same; if (why === 'area' && ++bare > 3) break; } return null;
  }
  function cut(p, n, R, era) {
    const N = n.clone().setY(0).normalize(); for (const k of ['x', 'z']) if (Math.abs(N[k]) > .985) { N.set(0, 0, 0); N[k] = Math.sign(n[k]); }
    const U = new V(-N.z, 0, N.x), inside = (u, y, w) => world.solid(p.x + U.x * u + N.x * w, y, p.z + U.z * u + N.z * w), base = world.base(p.x, p.z);
    const reach = s => { let u = 0; while (u < (R + 1.5) * CW && inside(s * (u + .3), p.y, -1.1)) u += .3; return u; }, left = reach(-1), right = reach(1); if (left + right < 2.4 || !inside(0, p.y, -1.1)) return why = 'narrow', null;
    same = list.find(b => b.n.dot(N) > .8 && b.p.distanceTo(p) < b.R * CW * .75); if (same) return why = 'same', null; const taken = list.filter(b => b.p.distanceTo(p) < (b.R + R + 1.5) * CW * 1.4);
    const K = Math.ceil(R), wide = 2 * K + 1, u0 = -(K + .5) * CW, y0 = p.y - (K + .5) * CH, cells = new Map(), key = (i, j) => i * 100 + j;
    for (let i = 0; i < wide; i++) for (let j = 0; j < wide; j++) { const a = i - K, b = j - K, u = a * CW, y = p.y + b * CH; if (Math.hypot(a, b) > R - .5 + Math.random() * .85 && (a || b)) continue; if (u - CW / 2 < -left || u + CW / 2 > right || y - CH / 2 < base + .35 || !inside(u, y + CH * .5, -.6) || !inside(u, y - CH * .4, -.6)) continue; if (taken.length) { tmp.set(p.x + U.x * u, y, p.z + U.z * u); if (taken.some(b => b.cells.some(c => c.home.distanceToSquared(tmp) < 2.2))) continue; } cells.set(key(i, j), { i, j, u, y, w: 0, area: 0, sum: 0, bits: new Map() }); }
    if (cells.size < 3) return why = 'cells', null;
    const half = (K + .5) * CW, y1 = y0 + wide * CH, X = q => (q[0] - p.x) * U.x + (q[2] - p.z) * U.z, D = q => (q[0] - p.x) * N.x + (q[2] - p.z) * N.z, lim = [q => X(q) + half, q => half - X(q), q => q[1] - y0, q => y1 - q[1], q => D(q) + BACK, q => .95 - D(q)];
    const box = new THREE.Box3(); for (const s of [-half, half]) for (const w of [-BACK, .95]) box.expandByPoint(tmp.set(p.x + U.x * s + N.x * w, y0, p.z + U.z * s + N.z * w)).expandByPoint(tmp.clone().setY(y1));
    const cuts = [], sown = []; scene.traverseVisible(o => {
      if (!o.isMesh || o.userData.wreck && !o.userData.rest || !o.geometry.attributes.aCol || !o.geometry.index) return; const e = o.matrixWorld.elements, T = e[0] !== 1 || e[5] !== 1 || e[10] !== 1 || e[12] || e[13] || e[14] ? o.matrixWorld : null; if (T && (o.isInstancedMesh || !house(o, e))) return; // some houses are built somewhere else and put in place
      if (o.isInstancedMesh) { if (o.userData.far) sown.push(o); return; } if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); if (!(T ? ball.copy(o.geometry.boundingSphere).applyMatrix4(T) : o.geometry.boundingSphere).intersectsBox(box)) return;
      const A = o.geometry.attributes, a = o.geometry.index.array, P = T ? placed(o, T) : A.position.array, names = ['position', ...Object.keys(A).filter(k => k !== 'position')], keep = [], gone = [], vert = i => { const v = []; for (const k of names) { const q = A[k], s = q.itemSize; if (T && k === 'position') v.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); else if (T && k === 'normal') { S.fromArray(q.array, i * 3).transformDirection(T); v.push(S.x, S.y, S.z); } else for (let j = 0; j < s; j++) v.push(q.array[i * s + j]); } return v; };
      for (let t = 0; t < a.length; t += 3) {
        const i = a[t] * 3, j = a[t + 1] * 3, k = a[t + 2] * 3; if (i === j) continue; let out = false; for (const [d, lo, hi] of [[0, box.min.x, box.max.x], [1, y0, y1], [2, box.min.z, box.max.z]]) if (Math.max(P[i + d], P[j + d], P[k + d]) < lo || Math.min(P[i + d], P[j + d], P[k + d]) > hi) { out = true; break; } if (out) continue;
        let q = [vert(a[t]), vert(a[t + 1]), vert(a[t + 2])]; const rest = [], hits = []; for (const f of lim) { const [x, y] = split(q, f); if (y && extent(y) > 1e-6) rest.push(y); q = x; if (!q) break; } if (!q || extent(q) < 1e-5) continue;
        for (let c = 0; c < wide && q; c++) { const [r, l] = split(q, z => X(z) - (u0 + (c + 1) * CW)); q = r; let col = l; for (let d = 0; d < wide && col; d++) { const [u, b] = split(col, z => z[1] - (y0 + (d + 1) * CH)); col = u; if (!b) continue; const cell = cells.get(key(c, d)); if (cell) hits.push([cell, b]); else rest.push(b); } }
        if (!hits.length) continue; gone.push(t, a[t], a[t + 1], a[t + 2]); for (const r of rest) fan(r, keep); for (const [cell, b] of hits) { const s = extent(b); if (!cell.bits.has(o)) cell.bits.set(o, []); fan(b, cell.bits.get(o)); const e1 = tmp.set(b[1][0] - b[0][0], b[1][1] - b[0][1], b[1][2] - b[0][2]).clone(), nn = e1.cross(tmp.set(b[2][0] - b[0][0], b[2][1] - b[0][1], b[2][2] - b[0][2])).normalize(); if (Math.abs(nn.dot(N)) > .6) { cell.area += s; let w = 0; for (const z of b) w += D(z) / b.length; cell.sum += w * s; } }
      }
      if (gone.length) cuts.push({ o, a, ix: o.geometry.index, keep, gone });
    });
    // Blocks with hardly any front on them stay out of it. If that is most of them, this is a railing or a sign, not a wall.
    const all = cells.size, solid = [...cells.values()].filter(c => c.area > CW * CH * .4); if (solid.length < Math.max(3, all * .3)) return why = 'area', null;
    for (const [k, c] of cells) if (c.area <= CW * CH * .4) { for (const [o, l] of c.bits) cuts.find(q => q.o === o).keep.push(...l); cells.delete(k); }
    const b = { p: p.clone(), n: N, U, R, era, cells: [], kids: new Set(), undo: [], g: new THREE.Group(), t: 0 }; b.g.userData.wreck = true;
    for (const { o, a, ix, keep, gone } of cuts) { let lo = 1e9, hi = 0; for (let i = 0; i < gone.length; i += 4) { const t = gone[i]; a[t + 1] = a[t + 2] = a[t]; lo = Math.min(lo, t); hi = Math.max(hi, t + 3); } const send = () => { ix.addUpdateRange(lo, hi - lo); ix.needsUpdate = true; }; send(); b.undo.push(() => { for (let i = 0; i < gone.length; i += 4) { a[gone[i]] = gone[i + 1]; a[gone[i] + 1] = gone[i + 2]; a[gone[i] + 2] = gone[i + 3]; } send(); }); if (o.userData.rest) o.userData.rest.kids.add(b); if (!keep.length) continue; const m = solidMesh(o, keep, tmp.set(0, 0, 0)); m.geometry.setIndex(new THREE.BufferAttribute(Uint32Array.from(keep, (_, i) => i), 1)); m.userData.rest = b; b.g.add(m); } // a later hole may be cut out of what this one leaves
    for (const o of sown) { const m = o.instanceMatrix.array, was = []; for (let i = 0; i < m.length; i += 16) { const q = [m[i + 12], m[i + 13], m[i + 14]]; if (!m[i + 5] || Math.abs(X(q)) > R * CW || Math.abs(q[1] - p.y) > (R + .6) * CH || Math.abs(D(q)) > 1.9) continue; was.push([i / 16, new THREE.Matrix4().fromArray(m, i)]); o.setMatrixAt(i / 16, NONE); } if (was.length) { o.instanceMatrix.needsUpdate = true; b.undo.push(() => { for (const [i, M] of was) o.setMatrixAt(i, M); o.instanceMatrix.needsUpdate = true; }); } }
    for (const c of cells.values()) {
      c.w = c.area > .2 ? clamp(c.sum / c.area, -BACK, .6) : 0; const home = new V(p.x + U.x * c.u + N.x * c.w, c.y, p.z + U.z * c.u + N.z * c.w), g = new THREE.Group(); for (const [o, l] of c.bits) g.add(solidMesh(o, l, home)); g.position.copy(home); b.g.add(g);
      const r = Math.hypot(c.i - K, c.j - K), out = 5 + Math.random() * 9 + (R - r) * 1.6, v = N.clone().multiplyScalar(out).addScaledVector(U, (c.i - K) * 1.5 + (Math.random() - .5) * 5); v.y = (c.j - K) * 1.4 + 1 + Math.random() * 6; const box = new THREE.Vector3(CW * (.8 + Math.random() * .2), CH * (.8 + Math.random() * .2), THICK);
      b.cells.push({ p: home, n: N, size: 1, now: 1, wait: 0, group: null, home, at: home.clone(), v, q: new THREE.Quaternion(), ax: new V(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize(), spin: 3 + Math.random() * 7, still: false, back: 0, g, box, i: c.i, j: c.j, u: c.u, y: c.y, w: c.w, face: Math.atan2(N.x, N.z), inner: new V(-N.x * THICK * .62, 0, -N.z * THICK * .62) });
    }
    const us = b.cells.map(c => c.u), ys = b.cells.map(c => c.y); b.gap = { a: Math.min(...us) - CW / 2, z: Math.max(...us) + CW / 2, y0: Math.min(...ys) - CH / 2, y1: Math.max(...ys) + CH / 2, w: Math.min(...b.cells.map(c => c.w)) - THICK }; b.has = (i, j) => cells.has(key(i, j)); b.base = base;
    b.g.add(edge(b), b.room = room(b, left, right, inside)); b.g.traverse(m => m.userData.wreck = true); scene.add(b.g); list.push(b); why = ''; return b;
  }

  // Houses put in place as a whole, not a train or a crane going by.
  const ball = new THREE.Sphere(), house = (o, e) => { if (Math.abs(Math.hypot(e[0], e[1], e[2]) - 1) > .001 || Math.abs(e[5]) < .999) return false; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox; return b.max.y - b.min.y > 9 && b.max.x - b.min.x > 6 && b.max.z - b.min.z > 1; };
  const placed = (o, T) => { const P = o.geometry.attributes.position, a = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) S.fromBufferAttribute(P, i).applyMatrix4(T).toArray(a, i * 3); return a; };
  const BARE = [.3, .29, .28], STEEL = [.36, .2, .12];

  // Built looking out of the wall: x along it, z outwards.
  const frame = b => new GB().mtx(M4.makeBasis(b.U, UP, b.n).setPosition(b.p).clone());
  // The thickness of the wall round the hole, with teeth, bars and cables.
  function edge(b) {
    const g = frame(b), r = Math.random, bare = BARE, steel = STEEL, p = b.p; for (const q of b.cells) for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (b.has(q.i + di, q.j + dj)) continue;
      const h = q.y - p.y, W = q.w - THICK / 2 - .02; for (let k = 0; k < 3; k++) { const o = (k - 1) * .48 + (r() - .5) * .16, d = .1 + r() * .32, lit = 1 + r() * .5, C = bare.map(v => v * lit); if (di) g.box(q.u + di * (CW / 2 - d / 2 + .05), h + o - .27, W, d, .54, THICK, C); else g.box(q.u + o, h + dj * (CH / 2 + .05) - (dj > 0 ? d : 0), W, .54, d, THICK, C); }
      if (r() < .55) { const l = .5 + r() * .7; if (di) g.box(q.u + di * (CW / 2 - l / 2), h + (r() - .5), W, l, .045, .045, steel); else g.box(q.u + (r() - .5), h + dj * CH / 2 - (dj > 0 ? l : 0), W, .045, l, .045, steel); }
      if (dj > 0 && r() < .4) g.box(q.u + (r() - .5), h - .6 - r(), W - .2, .03, 1.3 + r(), .03, [.05, .05, .06]); }
    return g.mesh(rough);
  }

  // What you see through it.
  function room(b, left, right, inside) {
    const g = frame(b), { p, base } = b, c = b.cells, r = Math.random, us = c.map(q => q.u), ys = c.map(q => q.y), w = Math.min(...c.map(q => q.w)), a = Math.max(-left, Math.min(...us) - 2.2), z = Math.min(right, Math.max(...us) + 2.2); let deep = 1.2; while (deep < DEEP && inside(0, p.y, -deep - .6)) deep += .3;
    const low = Math.max(base, Math.min(...ys) - 2.4), top = Math.max(...ys) + 2.4, mid = (a + z) / 2, len = z - a, Z = q => w - THICK - q, wall = b.era === 1 ? [.2, .23, .18] : b.era === -1 ? [.8, .82, .84] : [[.4, .36, .3], [.24, .32, .36], [.42, .3, .26]][r() * 3 | 0], bare = BARE, steel = STEEL, glow = b.era === 1 ? 0 : .75;
    g.box(mid, low - p.y, Z(deep), len, top - low, .1, wall, .05); for (const s of [a, z]) g.box(s, low - p.y, Z(deep / 2), .1, top - low, deep, wall.map(v => v * .8), .03);
    for (let y = Math.floor((low - base) / FLOOR) * FLOOR + base; y < top + FLOOR; y += FLOOR) { // floors, torn off at the front, and what stood on them
      const h = y - p.y; g.box(mid, h - .34, Z(deep / 2 + .15), len, .34, deep - .1, bare, 0); for (let i = a + .4; i < z; i += .5 + r() * .5) { const l = .2 + r() * .6; g.box(i, h - .3, Z(.15 - l / 2), .35 + r() * .4, .22 + r() * .1, l, bare.map(v => v * (.9 + r() * .3))); if (r() < .5) g.box(i, h - .16, Z(-.35 - r() * .5), .04, .04, 1 + r(), steel); }
      if (glow && r() < .85) g.box(mid + (r() - .5) * len * .5, h + FLOOR - .5, Z(deep * .5), 1.5, .07, .3, [1, .95, .82], glow * 1.6); const x = a + .7 + r() * Math.max(.1, len - 1.8), T = [[.42, .28, .16], [.62, .6, .55], [.2, .3, .42]][r() * 3 | 0];
      g.box(x, h, Z(deep - .9), 1.4, .72, .7, T).box(x + .2, h + .72, Z(deep - .95), .5, .36, .08, [.1, .12, .14]).box(x + .2, h + .77, Z(deep - .9), .42, .26, .03, [.3, .7, .85], glow); if (len > 4) g.box(x > mid ? a + .6 : z - .6, h, Z(deep - .45), .9, 1.9, .45, T.map(v => v * .7)); g.box(mid - .4 + r(), h + .06, Z(deep * .55), .5, .5, .5, [.5, .14, .1]);
    }
    return g.mesh(rough);
  }
  /* ---- right through: the way from one hole to another ---- */
  const tunnels = [], OUT = [[-1, -.72], [-.78, -1], [0, -1], [.78, -1], [1, -.72], [1, 0], [1, .72], [.78, 1], [0, 1], [-.78, 1], [-1, .72], [-1, 0]]; let last = null; // the one you are in
  // a: where you went in, b: where you came out. False if the two do not face each other in any way.
  function join(a, b) {
    if (!a || !b || a === b || a.tun || b.tun || !list.includes(a) || !list.includes(b)) return false; const mid = q => new V(q.p.x + q.U.x * (q.gap.a + q.gap.z) / 2 + q.n.x * q.gap.w, (q.gap.y0 + q.gap.y1) / 2, q.p.z + q.U.z * (q.gap.a + q.gap.z) / 2 + q.n.z * q.gap.w), A = mid(a), B = mid(b), d = B.clone().sub(A), L = d.length(); if (L < 1.2 || L > 110) return false; d.divideScalar(L); if (a.n.dot(d) > -.25 || b.n.dot(d) < .25) return false;
    const side = new V().crossVectors(d, UP).normalize(), up = new V().crossVectors(side, d), r = Math.random, ends = [a, b].map(q => ({ C: q === a ? A : B, s: Math.sign(q.U.dot(side)) || 1, q, hw: (q.gap.z - q.gap.a) / 2 + .06, hh: (q.gap.y1 - q.gap.y0) / 2 + .06 })), ring = e => OUT.map(([x, y]) => e.C.clone().addScaledVector(e.q.U, e.s * x * e.hw).setY(e.C.y + y * e.hh)), P = ring(ends[0]), Q1 = ring(ends[1]), n = Math.max(2, Math.ceil(L / 2)), g = new GB(), era = a.era, wall = era === 1 ? [.2, .23, .18] : era === -1 ? [.72, .74, .76] : [.42, .38, .33];
    const rows = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, C = tmp.lerpVectors(A, B, t).clone(); return P.map((q, k) => { const o = q.clone().lerp(Q1[k], t); if (i && i < n) o.lerp(C, .02 + r() * .1); return o; }); }), m = OUT.length;
    for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { const j = (k + 1) % m, q = [rows[i][k], rows[i][j], rows[i + 1][j], rows[i + 1][k]], c = S.copy(q[0]).add(q[2]).multiplyScalar(.5), nn = new V().lerpVectors(A, B, (i + .5) / n).sub(c).normalize(), y = OUT[k][1] + OUT[j][1], f = .72 + r() * .5; g.quad(...q, nn, undefined, (y < -1.5 ? BARE : y > 1.5 ? [.24, .23, .22] : r() < .3 ? BARE : wall).map(v => v * f), era === 1 ? .03 : .07); }
    // Torn floors along both sides, what is left of the offices, and lamps that still burn.
    const at = (t, x, y, sx, sy, sz, c, glow) => { const C = tmp.lerpVectors(A, B, t), w = THREE.MathUtils.lerp(ends[0].hw, ends[1].hw, t), h = THREE.MathUtils.lerp(ends[0].hh, ends[1].hh, t); C.addScaledVector(side, x * w).addScaledVector(up, y * h); g.mtx(M4.makeBasis(side, up, S.copy(d).negate()).setPosition(C).clone()).box(0, 0, 0, sx, sy, sz, c, glow); };
    for (let l = 1; l < L - 1; l += 1.1 + r() * .7) { const t = l / L; for (const s of [-1, 1]) { const w = .5 + r() * 1; at(t, s * (1 - w * .1), .02 + r() * .06, w, .3, 1 + r() * .7, BARE.map(v => v * (.8 + r() * .5))); if (r() < .4) at(t, s * .8, .06, .9 + r() * .8, .05, .05, STEEL); if (r() < .35) at(t, s * .84, -.93, .7 + r() * .6, .4 + r() * .7, .6 + r() * .6, [[.42, .28, .16], [.62, .6, .55], [.2, .3, .42]][r() * 3 | 0]); if (r() < .5) at(t, s * (.5 + r() * .4), -.99, .4 + r() * .8, .15 + r() * .35, .4 + r() * .8, BARE); } if (r() < .5) at(t, (r() - .5) * 1.4, .72, .035, .6 + r(), .035, [.05, .05, .06]); if (era !== 1 && r() < .3) at(t, (r() < .5 ? -1 : 1) * .55, .9, 1.3, .07, .26, [1, .94, .8], 1.1); }
    // The corners the hole left standing, seen from behind.
    for (const { q } of ends) { g.mtx(M4.makeBasis(q.U, UP, q.n).setPosition(q.p).clone()); for (let u = q.gap.a + CW / 2; u < q.gap.z; u += CW) for (let y = q.gap.y0 + CH / 2; y < q.gap.y1; y += CH) if (!q.cells.some(c => Math.abs(c.u - u) < .3 && Math.abs(c.y - y) < .3)) g.box(u, y - q.p.y - CH / 2, q.gap.w + THICK * .4, CW + .02, CH + .02, THICK * .8, BARE.map(v => v * (.85 + r() * .4))); }
    const T = { a, b, A, B, d, L, side, up, hw: ends.map(e => e.hw * Math.abs(e.q.U.dot(side))), hh: ends.map(e => e.hh), m: g.mesh(rough) }; T.m.userData.wreck = true; T.m.userData.mine = true; scene.add(T.m); a.tun = b.tun = T; a.room.visible = b.room.visible = false; tunnels.push(T); return true;
  }
  function part(T) { for (const q of [T.a, T.b]) { q.tun = null; q.room.visible = true; } scene.remove(T.m); T.m.geometry.dispose(); tunnels.splice(tunnels.indexOf(T), 1); if (last === T) last = null; }
  const span = (h, T, l) => THREE.MathUtils.lerp(h[0], h[1], clamp(l / T.L, 0, 1));
  // Is somebody standing or flying at p in one of them? Once in there you only get out at the ends.
  function through(p) {
    for (const T of tunnels) { tmp.set(p.x - T.A.x, p.y + 1 - T.A.y, p.z - T.A.z); const l = tmp.dot(T.d); if (l < -1.6 || l > T.L + 1.6) continue; const x = tmp.dot(T.side), y = tmp.dot(T.up), w = Math.max(.3, span(T.hw, T, l) - .65), h = Math.max(.2, span(T.hh, T, l) - 1.05), out = Math.abs(x) > w || Math.abs(y) > h; if (out && (last !== T || l < .2 || l > T.L - .2)) continue; if (out) p.addScaledVector(T.side, clamp(x, -w, w) - x).addScaledVector(T.up, clamp(y, -h, h) - y); last = T; return true; } last = null; return false;
  }
  // The floor of a tunnel under a point, for anybody and anything that comes down in there.
  function ground(x, z, y) { let f = -1e9; for (const T of tunnels) { const e = T.d.x * T.d.x + T.d.z * T.d.z, l = ((x - T.A.x) * T.d.x + (z - T.A.z) * T.d.z) / (e || 1); if (l < -.3 || l > T.L + .3 || Math.abs((x - T.A.x) * T.side.x + (z - T.A.z) * T.side.z) > span(T.hw, T, l)) continue; const g = T.A.y + T.d.y * l - span(T.hh, T, l) + .1; if (g <= y + .5 && y < g + 2 * span(T.hh, T, l) && g > f) f = g; } return f; }

  // Holes that were cut out of what this one left have to go first.
  function close(b) { if (b.tun) part(b.tun); for (const k of [...b.kids]) close(k); for (const q of list) q.kids.delete(b); for (const u of b.undo) u(); scene.remove(b.g); b.g.traverse(m => m.geometry && m.geometry.dispose()); for (const c of b.cells) { c.size = 0; c.group = null; } const i = list.indexOf(b); if (i >= 0) list.splice(i, 1); }
  const api = {
    list, open, close, join, through, ground, get why() { return why; }, get last() { return last; }, get tunnels() { return tunnels; }, blockM, on: (x0, x1, z0, z1) => list.filter(b => b.p.x > x0 - 2 && b.p.x < x1 + 2 && b.p.z > z0 - 2 && b.p.z < z1 + 2),
    update(dt) {
      for (const b of [...list]) { let left = 0; b.t += dt; for (const c of b.cells) {
        if (c.size > 0 || !c.back) { left++; if (c.size <= 0) { c.back = 1e-4; c.from = c.at.clone(); c.q0 = c.q.clone(); } if (c.still || c.back) continue; c.v.y -= 19 * dt; c.at.addScaledVector(c.v, dt); c.q.premultiply(Q.setFromAxisAngle(c.ax, c.spin * dt));
          const f = world.floor(c.at.x, c.at.z, c.at.y + 1) + .24; if (c.at.y < f) { const hard = -c.v.y; c.at.y = f; if (hard > 9 && Math.random() < .5) { dusty(c.at, 1, 1.5, 2.2); if (Math.random() < .6) lumps(c.at, 2, .5, 4, .45); } c.v.y = hard * .24; c.v.x *= .5; c.v.z *= .5; c.spin *= .4; if (hard < 2.2) { c.still = true; tmp.set(0, 0, 1).applyQuaternion(Q.setFromAxisAngle(UP, c.face).premultiply(c.q)); c.q.premultiply(Q.setFromUnitVectors(tmp, S.set(tmp.x * .12, tmp.y < 0 ? -1 : 1, tmp.z * .12).normalize())); } } // most end up flat
          else if (world.solid(c.at.x, c.at.y, c.at.z) && b.t > .3) { c.v.x *= -.3; c.v.z *= -.3; c.at.addScaledVector(b.n, .3); } }
        else if (c.back < 1) { left++; c.back = Math.min(1, c.back + dt / .6); const u = c.back, k = u * u * (3 - 2 * u); c.at.lerpVectors(c.from, c.home, k); c.at.addScaledVector(b.n, Math.sin(Math.PI * u) * 1.6); c.q.slerpQuaternions(c.q0, Q.identity(), k); } }
        if (!left && !b.kids.size) close(b); }
    },
    draw() { let n = 0; for (const b of list) for (const c of b.cells) { c.g.position.copy(c.at); c.g.quaternion.copy(c.q); if (n < BLOCKS) blockM.setMatrixAt(n++, M4.compose(tmp.copy(c.inner).applyQuaternion(c.q).add(c.at), Q.setFromAxisAngle(UP, c.face).premultiply(c.q), c.box)); } blockM.count = n; blockM.visible = n > 0; if (n) blockM.instanceMatrix.needsUpdate = true; },
    reset() { while (list.length) close(list[0]); last = null; }
  };
  return api;
}
const UP = new V(0, 1, 0);
