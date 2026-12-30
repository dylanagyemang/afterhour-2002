// What the railways stand on, drawn as real parts: poured concrete columns under the monorail, riveted iron trestles under the Rust Line,
// and the road deck of the two bridges. js/train.js, js/oldline.js and js/horizon.js say where each one goes.
import * as THREE from 'three';
import { GB, mat, rgb, v3 } from './core.js';

const CONC = rgb('#b9bfc1'), CAST = rgb('#a3abad'), SEAM = rgb('#6d767a'), DARK = rgb('#2b3338'), STEEL = rgb('#8b969b'), AMBER = rgb('#f0ae1c'), INK = rgb('#17191b'), CYAN = rgb('#6fe4ff'), W = [1, 1, 1];
const PAPERS = ['#d8402f', '#e9e2cc', '#2f6fc0', '#f2c21c', '#3f9a6a', '#e87fb0'].map(rgb);

// A column with its corners cut off. rows: [height, half width across the track, half width along it, colour]
function column(g, rows, cut = .3) {
  const ring = ([y, a, b]) => { const k = Math.min(a, b) * cut; return [[a, -b + k], [a, b - k], [a - k, b], [-a + k, b], [-a, b - k], [-a, -b + k], [-a + k, -b], [a - k, -b]].map(([x, z]) => v3(x, y, z)); };
  for (let i = 0; i + 1 < rows.length; i++) {
    const p = ring(rows[i]), q = ring(rows[i + 1]);
    for (let j = 0; j < 8; j++) { const k = (j + 1) % 8, n = v3().crossVectors(q[j].clone().sub(p[j]), p[k].clone().sub(p[j])).normalize(); if (n.x * (p[j].x + p[k].x) + n.z * (p[j].z + p[k].z) < 0) n.negate(); g.quad(p[j], p[k], q[k], q[j], n, undefined, rows[i][3] || CONC); }
  }
  const top = ring(rows.at(-1)), c = g.vert(v3(0, rows.at(-1)[0], 0), v3(0, 1, 0), [0, 0], CONC, 0), e = top.map(p => g.vert(p, v3(0, 1, 0), [0, 0], CONC, 0)); e.forEach((a, j) => g.tri(c, a, e[(j + 1) % 8]));
}

// Under the monorail. a: which way the track runs, foot: the ground, or below the sea, top: the underside of the beam
export function pier(g, r, x, z, a, foot, top) {
  const wet = foot < -1, lift = 2.35, at = u => .74 - .16 * u, rows = [];
  g.at(x, 0, z, a);
  column(g, wet ? [[foot, 1.35, 1.35, CAST], [1.1, 1.35, 1.35, CAST], [1.4, 1.1, 1.1, CAST]] : [[foot, 1.02, 1.02, CAST], [.34, 1.02, 1.02, CAST], [.46, .9, .9, CAST]], .42);
  // the shaft, poured in lifts with a seam between them
  const y0 = wet ? 1.35 : .4, y1 = top - 2.9, n = Math.round((y1 - y0) / lift);
  for (let i = 0; i < n; i++) { const u = i / n, v = (i + 1) / n, h = y0 + (y1 - y0) * u, e = y0 + (y1 - y0) * v, shade = CONC.map(c => c * (.92 + r() * .14)); rows.push([h, at(u), at(u) * .94, shade], [e - .05, at(v) + .002, at(v) * .94, SEAM], [e - .045, at(v) - .025, at(v) * .94 - .025, SEAM]); }
  rows.push([y1, at(1), at(1) * .94, CONC], [top - 2.1, at(1) + .12, .6, CONC], [top - 1.35, 1.2, .68, CONC], [top - .95, 1.72, .72, CONC], [top - .8, 1.8, .74, CAST], [top - .3, 1.8, .74]);
  column(g, rows);
  for (const s of [-1, 1]) { // bearings, and the steel that holds the beam from the side
    g.box(s * .42, top - .3, 0, .4, .12, .8, DARK).box(s * .42, top - .18, 0, .3, .2, .6, STEEL);
    g.box(s * .84, top - .3, 0, .2, 1, .5, CAST).box(s * .73, top + .1, 0, .06, .42, .34, DARK); for (const k of [-.15, .15]) g.box(s * .95, top + .38, k, .05, .09, .09, STEEL);
    g.box(s * 1.35, top - .97, 0, .5, .05, .16, CYAN, 1.25); // work lights under the arms
  }
  // a rain pipe down one side, with its brackets and a gully, and a box for the signal cables
  const px = -.62, low = wet ? 1.4 : .12; g.box(px - .04, low, -.42, .11, y1 - low + .5, .11, STEEL); for (let h = low + 1; h < y1; h += 2.3) g.box(px - .02, h, -.42, .18, .06, .2, DARK);
  if (!wet) {
    for (let j = 0; j < 8; j++) { const t = j / 8 * Math.PI * 2 + .39; g.box(Math.sin(t) * .97, .33, Math.cos(t) * .97, .07, .08, .07, DARK); }
    column(g, [[1.02, .765, .72, AMBER], [1.2, .762, .717, INK], [1.38, .759, .714, AMBER], [1.56, .756, .711, INK], [1.74, .753, .708, INK]]);
    g.box(0, 2.05, .67, .52, .78, .16, rgb('#5d7a74')).box(.17, 2.4, .755, .04, .12, .02, STEEL).box(-.16, 2.66, .755, .07, .05, .02, [1, .62, .15], 1.6);
    for (let j = 0; j < 7; j++) { const s = j % 2 ? 1 : -1, w = .22 + r() * .16; g.box(s * (.728 - .004 * j), 1.85 + r() * .75, (r() - .5) * .7, .012, w * 1.35, w, PAPERS[r() * 6 | 0].map(c => c * .8)); }
  }
  g.home();
}

// Under the old line: two riveted legs, a cross girder and bracing between them. h: the underside of the track girders
export function trestle(g, a, x, z, h) {
  const iron = rgb('#6a4c3a'), dark = rgb('#3d3028'), plate = rgb('#7a5640'), stone = rgb('#837f74'); g.at(x, 0, z, a);
  const bar = (x0, y0, x1, y1, d, w, t, c) => { const l = Math.hypot(x1 - x0, y1 - y0), M = g.M; g.mtx(M.clone().multiply(new THREE.Matrix4().makeTranslation((x0 + x1) / 2, (y0 + y1) / 2, d)).multiply(new THREE.Matrix4().makeRotationZ(Math.atan2(y1 - y0, x1 - x0)))).box(0, -w / 2, 0, l, w, t, c, 0, { skip: 'B' }).mtx(M); };
  const rivet = (x, y, z) => g.box(x, y, z, .055, .055, .055, plate);
  for (const s of [-1, 1]) {
    const lx = s * 1.75; g.home().at(x + Math.cos(a) * lx, 0, z - Math.sin(a) * lx, a);
    column(g, [[-.1, .52, .52, stone], [.42, .44, .44, stone], [.58, .36, .36, stone]], .24);
    g.box(0, .56, 0, .62, .06, .62, dark); for (const i of [-1, 1]) for (const k of [-1, 1]) g.box(i * .24, .6, k * .24, .07, .1, .07, plate);
    for (const k of [-1, 1]) g.box(0, .6, k * .165, .36, h - .6, .045, iron); g.box(0, .6, 0, .05, h - .6, .3, dark); // an I beam on end
    for (const k of [-1, 1]) { g.box(0, .6, k * .2, .4, .5, .03, plate); for (let y = .7; y < h - .6; y += y < 1.1 || y > h - 1.3 ? .13 : .42) for (const i of [-.13, .13]) rivet(i, y, k * (y < 1.1 ? .225 : .195)); }
    for (let i = 0; i < 4; i++) for (const k of [-1, 1]) g.box(0, 1.25 + i * .15, k * .19, .365, .15, .012, i % 2 ? INK : AMBER.map(c => c * .72)); // mind your head
    g.home().at(x, 0, z, a);
    bar(s * 1.72, h - 1.25, s * .75, h - .45, 0, .16, .2, iron); bar(s * 1.6, h - .75, s * 1.2, h - .42, 0, .5, .05, dark); // the knee
  }
  g.box(0, h - .48, 0, 4.4, .05, .5, iron).box(0, h - .43, 0, 4.4, .42, .06, dark).box(0, h - .03, 0, 4.5, .06, .54, iron); // the girder across
  for (let i = -5; i <= 5; i++) { g.box(i * .4, h - .43, 0, .04, .42, .4, i % 5 ? dark : iron); for (const k of [-1, 1]) rivet(i * .4 + .2, h - .47, k * .255); }
  if (h > 4.4) { const y0 = 2.9, y1 = h - .6; for (const k of [-1, 1]) bar(-1.65 * k, y0, 1.65 * k, y1, k * .06, .13, .05, iron); g.box(0, (y0 + y1) / 2 - .2, 0, .42, .42, .19, plate); g.box(0, y0 - .06, 0, 3.4, .12, .12, dark); for (const i of [-1, 1]) for (const e of [-1, 1]) for (const k of [-1, 1]) rivet(i * .13, (y0 + y1) / 2 + e * .13, k * .1); }
  g.box(1.98, 1.9, .12, .05, h - 2, .05, INK); // a cable that somebody clipped on later
  g.home();
}

// The road over a bridge. side: 1 east, -1 west; it runs from x0 to x1 at height y in the middle of z
export function roadway(g, side, x0, x1, y, z, glow) {
  const tar = rgb('#2a3136'), kerb = rgb('#8d979c'), line = rgb('#e8ecec'), len = x1 - x0, mid = side * (x0 + x1) / 2, flat = (x, dz, l, w, c, up = .062, gl = 0) => g.flat(side * x, y + up, z + dz, l, w, c, gl);
  g.box(mid, y, z, len, .06, 13.6, tar, 0, { skip: 'lr' });
  for (const s of [-1, 1]) {
    flat((x0 + x1) / 2, s * .16, len, .1, AMBER, .066); flat((x0 + x1) / 2, s * 6.45, len, .14, line, .066);
    g.box(mid, y, z + s * 7.05, len, .24, .5, kerb).box(mid, y, z + s * 8.3, len, .46, .34, CAST);
    for (let x = x0 + 4; x < x1; x += 4) g.box(side * x, y + .44, z + s * 8.3, .12, .5, .16, DARK);
    g.box(mid, y + .62, z + s * 8.3, len, .07, .1, STEEL);
    for (let x = x0 + 4; x < x1 - 4; x += 9) flat(x + 1.5, s * 3.5, 3, .13, line, .066);
    for (let x = x0 + 9; x < x1; x += 27) flat(x, s * 6.68, .9, .26, INK, .067);
    // girders and ribs underneath
    g.box(mid, y - 3.1, z + s * 5.4, len, 1.2, .5, CAST, 0, { skip: 'B' });
  }
  for (let x = x0 + 6; x < x1; x += 12) g.box(side * x, y - 2.7, z, .4, .75, 15.6, SEAM, 0, { skip: 'B' });
  for (let x = x0 + 30; x < x1; x += 46) { flat(x, 0, .34, 13.6, INK, .067); for (const e of [-1, 1]) flat(x + e * .2, 0, .07, 13.6, STEEL, .07); } // joints
  for (let i = 0, x = x0 + 22; x < x1 - 10; x += 30, i++) { // lamps lean over the road from either side in turn
    const s = i % 2 ? 1 : -1, X = side * x; g.cyl(X, y, y + 6.6, z + s * 7.7, .13, .08, 8, DARK).box(X, y + 6.5, z + s * 6.75, .1, .1, 2, DARK).box(X, y + 6.42, z + s * 5.9, .34, .1, 1, STEEL).box(X, y + 6.38, z + s * 5.9, .26, .05, .86, [1, .86, .62], 1.5);
    glow.push([X, y + 6.3, z + s * 5.9, '#ffd9a0', 4]);
  }
}
export const standing = (g, foul) => g.mesh(mat({ defs: foul ? ['GRIT', 'FOUL'] : ['GRIT'], side: THREE.DoubleSide }));
export const parts = () => new GB();
