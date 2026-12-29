// Clay for the xenoforms: simple shapes that melt into each other, a mesh over the lot, and bones inside. js/beasts.js and js/swarm.js work with it.
import * as THREE from 'three';
import { GB, clamp, lerp } from './core.js';

export const V = THREE.Vector3, TAU = Math.PI * 2, both = f => { f(1, 'L'); f(-1, 'R'); };

export class Clay {
  constructor() { this.names = []; this.bones = []; this.list = []; this.g = new GB(); }
  bone(name, x, y, z, parent) { this.names.push(name); this.bones.push({ name, p: new V(x, y, z), parent: parent ? this.names.indexOf(parent) : -1 }); return this; }
  at(name) { return this.bones[this.names.indexOf(name)].p; }
  // A limb from a to b, or an egg. o: bone, k (how softly it melts into the rest), c (colour), glow, crack (how much fire shows through), wet, cut (takes away)
  limb(a, b, ra, rb, o) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; this.list.push({ a, d, l: d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1, ra, rb, ...o, b: this.names.indexOf(o.bone) }); return this; }
  egg(c, r, o) { let m = null; if (o.turn) m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...o.turn)).invert().elements; this.list.push({ e: c, r, m, ...o, b: this.names.indexOf(o.bone) }); return this; }
  one(q, x, y, z) {
    if (q.e) { let u = x - q.e[0], v = y - q.e[1], w = z - q.e[2]; const m = q.m; if (m) { const a = m[0] * u + m[4] * v + m[8] * w, b = m[1] * u + m[5] * v + m[9] * w; w = m[2] * u + m[6] * v + m[10] * w; u = a; v = b; } const [a, b, c] = q.r, k0 = Math.sqrt((u / a) ** 2 + (v / b) ** 2 + (w / c) ** 2); if (k0 < 1e-4) return -Math.min(a, b, c); const k1 = Math.sqrt((u / a / a) ** 2 + (v / b / b) ** 2 + (w / c / c) ** 2); return k0 * (k0 - 1) / k1; }
    const u = x - q.a[0], v = y - q.a[1], w = z - q.a[2], t = clamp((u * q.d[0] + v * q.d[1] + w * q.d[2]) / q.l, 0, 1), e = u - q.d[0] * t, f = v - q.d[1] * t, g = w - q.d[2] * t; return Math.sqrt(e * e + f * f + g * g) - q.ra - (q.rb - q.ra) * t;
  }
  // How far from the skin a point is: below nought inside.
  far(x, y, z, l = this.list) { let d = 9; for (const q of l) { const e = this.one(q, x, y, z), k = q.k; if (q.cut) { const h = Math.max(k - Math.abs(d + e), 0) / k; d = Math.max(d, -e) + h * h * k / 4; } else if (e < d + k) { const h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k / 4; } } return d; }
  slope(x, y, z, o, l) { const e = .004, a = this.far(x + e, y - e, z - e, l), b = this.far(x - e, y - e, z + e, l), c = this.far(x - e, y + e, z - e, l), d = this.far(x + e, y + e, z + e, l); return o.set(a - b - c + d, -a - b + c + d, -a + b - c + d).normalize(); }
  // A mesh over it: one point in every small cube the skin passes through.
  * skin(cell, soft) { // gives way now and then, so that nothing else has to stand still
    const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const q of this.list) if (!q.cut) for (let i = 0; i < 3; i++) { const R = q.e ? Math.max(...q.r) : Math.max(q.ra, q.rb), a = q.e ? q.e[i] : Math.min(q.a[i], q.a[i] + q.d[i]), b = q.e ? q.e[i] : Math.max(q.a[i], q.a[i] + q.d[i]); lo[i] = Math.min(lo[i], a - R - cell * 2); hi[i] = Math.max(hi[i], b + R + cell * 2); }
    const B = 4, n = lo.map((a, i) => Math.ceil((hi[i] - a) / cell / B) * B + 1), D = new Float32Array(n[0] * n[1] * n[2]).fill(9), id = (i, j, k) => i + n[0] * (j + n[1] * k), X = i => lo[0] + i * cell, Y = i => lo[1] + i * cell, Z = i => lo[2] + i * cell, R = cell * B * .87;
    const near = (x, y, z, r) => { const d = this.far(x, y, z); return Math.abs(d) > r + .07 ? d : this.list.filter(q => this.one(q, x, y, z) < Math.max(d, 0) + r * 2 + q.k + .02); }, cells = new Map();
    for (let k = 0; k < n[2] - 1; k += B, yield) for (let j = 0; j < n[1] - 1; j += B) for (let i = 0; i < n[0] - 1; i += B) { // whole blocks at a time: most of them are empty air
      const l = near(X(i + B / 2), Y(j + B / 2), Z(k + B / 2), R); if (typeof l === 'number') { if (l < 0) for (let c = k; c <= k + B; c++) for (let b = j; b <= j + B; b++) for (let a = i; a <= i + B; a++) if (D[id(a, b, c)] === 9) D[id(a, b, c)] = l; continue; }
      cells.set(id(i, j, k), l); for (let c = k; c <= k + B; c++) for (let b = j; b <= j + B; b++) for (let a = i; a <= i + B; a++) { const q = id(a, b, c); if (D[q] === 9 || D[q] < -.07) D[q] = this.far(X(a), Y(b), Z(c), l); }
    }
    const at = new Map(), P = [], N = [], C = [], G = [], U = [], SI = [], SW = [], I = [], p = new V(), m = new V(), w = new Float32Array(this.bones.length); let blocks = 0; const E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
    for (const [q0, l] of cells) { const k0 = Math.floor(q0 / n[0] / n[1]), j0 = Math.floor(q0 / n[0]) % n[1], i0 = q0 % n[0]; if (++blocks % 24 === 0) yield; for (let k = k0; k < k0 + B; k++) for (let j = j0; j < j0 + B; j++) for (let i = i0; i < i0 + B; i++) {
      const c = [0, 1, 2, 3, 4, 5, 6, 7].map(b => D[id(i + (b & 1), j + (b >> 1 & 1), k + (b >> 2))]); let s = 0; for (const v of c) if (v < 0) s++; if (!s || s === 8) continue;
      let x = 0, y = 0, z = 0, h = 0; for (const [a, b] of E) if (c[a] < 0 !== c[b] < 0) { const t = c[a] / (c[a] - c[b]); x += lerp(a & 1, b & 1, t); y += lerp(a >> 1 & 1, b >> 1 & 1, t); z += lerp(a >> 2, b >> 2, t); h++; }
      p.set(X(i + x / h), Y(j + y / h), Z(k + z / h)); this.slope(p.x, p.y, p.z, m, l); p.addScaledVector(m, -clamp(this.far(p.x, p.y, p.z, l), -cell * .6, cell * .6)); this.slope(p.x, p.y, p.z, m, l); at.set(id(i, j, k), P.length / 3); P.push(p.x, p.y, p.z); N.push(m.x, m.y, m.z);
      // Whose skin it is: the nearest shapes share the colour, and their bones share the point.
      const ds = l.map(q => q.cut ? 9 : Math.max(this.one(q, p.x, p.y, p.z), 0)), least = Math.min(...ds), col = [0, 0, 0]; let glow = 0, crack = 0, wet = 0, sum = 0; w.fill(0); l.forEach((q, e) => { if (q.cut) return; const o = ds[e] - least, u = Math.exp(-o / .018); w[q.b] = Math.max(w[q.b], Math.exp(-o / soft)); sum += u; for (let r = 0; r < 3; r++) col[r] += q.c[r] * u; glow += (q.glow || 0) * u; crack += (q.crack || 0) * u; wet += (q.wet ?? .5) * u; });
      for (let r = 0; r < 3; r++) col[r] /= sum; glow /= sum; crack /= sum; wet /= sum; for (const q of l) if (q.cut && q.c) { const u = clamp(1 - Math.abs(this.one(q, p.x, p.y, p.z)) / .022, 0, 1); for (let r = 0; r < 3; r++) col[r] = lerp(col[r], q.c[r], u); glow = lerp(glow, q.glow || 0, u); crack *= 1 - u; }
      const open = clamp(.42 + this.far(p.x + m.x * .05, p.y + m.y * .05, p.z + m.z * .05) / .05 * .3 + this.far(p.x + m.x * .16, p.y + m.y * .16, p.z + m.z * .16) / .16 * .34, .25, 1.12), dark = glow > .4 ? 1 : open; // little light gets into the folds
      C.push(col[0] * dark, col[1] * dark, col[2] * dark); G.push(glow); U.push(crack, wet); const o = [...w].map((v, b) => [v, b]).sort((a, b) => b[0] - a[0]).slice(0, 4).map(([v, b]) => [v < .04 ? 0 : v, b]), t = o.reduce((s, q) => s + q[0], 0); for (const [v, b] of o) { SI.push(b); SW.push(v / t); }
    } }
    const quad = (a, b, c, d, flip) => { if ([a, b, c, d].some(v => v === undefined)) return; flip ? I.push(a, c, b, a, d, c) : I.push(a, b, c, a, c, d); };
    for (const key of at.keys()) { const k = Math.floor(key / n[0] / n[1]), j = Math.floor(key / n[0]) % n[1], i = key % n[0], s = D[key] < 0, g = (a, b, c) => at.get(id(i - a, j - b, k - c));
      if (j && k && s !== D[id(i + 1, j, k)] < 0) quad(g(0, 1, 1), g(0, 0, 1), g(0, 0, 0), g(0, 1, 0), !s); if (i && k && s !== D[id(i, j + 1, k)] < 0) quad(g(1, 0, 1), g(1, 0, 0), g(0, 0, 0), g(0, 0, 1), !s); if (i && j && s !== D[id(i, j, k + 1)] < 0) quad(g(1, 1, 0), g(0, 1, 0), g(0, 0, 0), g(1, 0, 0), !s); }
    return { P, N, C, G, U, SI, SW, I };
  }
  // Something hard on one bone, along a bent line: horn, claw, tooth. flat: how thin it is across. c0, c1: colour at the root and the tip.
  horn(bone, pts, r0, r1, c0, c1, { seg = 7, glow = 0, flat = 1, n = 7, bump = 0 } = {}) {
    const g = this.g, line = new THREE.CatmullRomCurve3(pts.map(p => new V(...p))), base = g.p.length / 3, up = new V(), side = new V(), q = new V(), nn = new V(), t = new V(); g.part = this.names.indexOf(bone); line.getTangent(0, t); side.set(1, 0, 0); if (Math.abs(t.x) > .8) side.set(0, 0, 1);
    for (let i = 0; i <= n; i++) { const u = i / n, o = line.getPoint(u), r = lerp(r0, r1, u ** .85) * (1 + bump * (i % 2 ? -1 : 1) * (1 - u)); line.getTangent(u, t); up.crossVectors(t, side).normalize(); side.crossVectors(up, t).normalize(); const c = c0.map((v, k) => lerp(v, c1[k], u * u)); for (let j = 0; j <= seg; j++) { const a = j / seg * TAU, x = Math.cos(a) * flat, y = Math.sin(a); q.copy(o).addScaledVector(side, x * r).addScaledVector(up, y * r); nn.copy(side).multiplyScalar(Math.cos(a) / flat).addScaledVector(up, y).normalize(); g.vert(q.clone(), nn.clone(), [0, .9], c, glow * u); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) { const a = base + i * (seg + 1) + j, b = a + seg + 1; g.tri(a, b, b + 1); g.tri(a, b + 1, a + 1); } return this;
  }
  bead(bone, x, y, z, r, c, glow, sy = 1) { this.g.part = this.names.indexOf(bone); this.g.ball(x, y, z, r, 8, c, glow, sy); return this; }
  * done(cell, soft = .035) {
    const s = yield* this.skin(cell, soft), g = this.g, off = s.P.length / 3, m = g.p.length / 3, geo = new THREE.BufferGeometry(), f = (n, a, k) => geo.setAttribute(n, new THREE.Float32BufferAttribute(a, k)), si = s.SI, sw = s.SW, uv = s.U; for (let i = 0; i < m; i++) { si.push(g.x[i * 2], 0, 0, 0); sw.push(1, 0, 0, 0); uv.push(0, .9); }
    f('position', s.P.concat(g.p), 3); f('normal', s.N.concat(g.n), 3); f('aCol', s.C.concat(g.c), 3); f('aGlow', s.G.concat(g.g), 1); f('uv', uv, 2); geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); f('skinWeight', sw, 4); geo.setIndex(s.I.concat(g.i.map(i => i + off))); geo.boundingSphere = new THREE.Sphere(new V(0, 1.2, 0), 4); return { geo, bones: this.bones, names: this.names };
  }
}

// What they are made of.
export const HOT = [1, .2, .05], EMBER = [1, .46, .13], ICE = [.42, .55, 1], HIDE = [.17, .125, .118], PLATE = [.075, .062, .07], FLESH = [.3, .16, .12], BONE = [.52, .44, .36], TIP = [.1, .075, .07], CHITIN = [.125, .078, .084], RUST = [.34, .13, .07], ASH = [.27, .27, .33], PALE = [.44, .43, .47], NIGHT = [.09, .09, .13], LIME = [.55, 1, .14], ROSE = [1, .16, .5], MOSS = [.12, .15, .075], PLUM = [.2, .085, .125];
