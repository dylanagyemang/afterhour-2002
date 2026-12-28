// The sewer runner: a hover racer parked in B1. Getting in starts Channel 02.
// Built along z with the nose at +z. Colours with a glow above .6 are lights.
import * as THREE from 'three';
import { GB, rgb, v3 } from './core.js';

const shellC = rgb('#c9d2d6'), panel = rgb('#59656d'), black = rgb('#12181c'), lime = rgb('#c9f02e'), cyan = rgb('#39ffef'), amber = rgb('#ff8a2b'), white = [1, .97, .9];

// Faceted skin through a row of cross-sections: [z, [[x, y] ...]] with the same number of points each.
function loft(g, rows, colour) {
  const flat = (a, b, c, d, n, co, k = 0) => g.quad(a, b, c, d, n, undefined, co, k);
  for (let i = 0; i < rows.length - 1; i++) {
    const [z0, p] = rows[i], [z1, q] = rows[i + 1], n = p.length, mid = v3(0, 0, (z0 + z1) / 2);
    for (const [x, y] of [...p, ...q]) { mid.x += x / n / 2; mid.y += y / n / 2; }
    for (let k = 0; k < n; k++) {
      const m = (k + 1) % n, a = v3(...p[k], z0), b = v3(...p[m], z0), c = v3(...q[m], z1), d = v3(...q[k], z1);
      const N = c.clone().sub(a).cross(d.clone().sub(b)); if (N.lengthSq() < 1e-8) continue; N.normalize();
      if (N.dot(a.clone().add(b).add(c).add(d).multiplyScalar(.25).sub(mid)) < 0) N.negate();
      flat(a, b, c, d, N, Array.isArray(colour[0]) ? colour[k] : colour);
    }
  }
  for (const [e, s] of [[0, -1], [rows.length - 1, 1]]) { const [z, p] = rows[e]; for (let k = 1; k < p.length - 1; k += 2) flat(v3(...p[0], z), v3(...p[k], z), v3(...p[k + 1], z), v3(...p[Math.min(k + 2, p.length - 1)], z), v3(0, 0, s), black); }
}
const both = h => [...h, ...h.slice().reverse().map(([x, y]) => [-x, y])];

export function runnerBody() {
  const g = new GB(), hull = (w, low, belt, top, deck) => both([[w * .55, low], [w, belt], [w * .82, top], [deck, top + .06]]);
  loft(g, [[-2.5, hull(.62, .72, .95, 1.2, .3)], [-1.9, hull(.95, .5, .85, 1.32, .5)], [-.2, hull(1.02, .42, .8, 1.16, .55)], [1.3, hull(.78, .42, .72, .94, .42)], [2.5, hull(.42, .46, .62, .72, .2)], [3.05, hull(.16, .52, .57, .6, .08)]],
    [panel, shellC, shellC, shellC, shellC, shellC, panel, black]);
  g.box(0, 1.2, -1.7, .24, .03, 1.3, lime, .9); g.box(0, .84, 1.95, .1, .02, 1.1, lime, .9);
  for (const s of [-1, 1]) {
    // Side pods on short struts, each with an intake, a hover pad and an engine.
    const pod = w => both([[w * .6, -w * .55], [w, 0], [w * .6, w * .6]]).map(([x, y]) => [s * 1.62 + x, .72 + y]);
    loft(g, [[-2.35, pod(.3)], [-1.6, pod(.46)], [.5, pod(.42)], [1.6, pod(.24)], [2.1, pod(.08)]], [panel, shellC, shellC, shellC, shellC, panel]);
    g.box(s * 1.25, .72, -.9, .6, .12, .7, panel); g.box(s * 1.2, .72, .45, .5, .1, .35, panel);
    g.box(s * 1.62, .985, -.6, .1, .03, 1.7, lime, .9); g.box(s * 2.05, .74, -.55, .03, .05, 1.9, cyan, 1);
    g.box(s * 1.62, .36, -.7, .5, .05, 1.8, cyan, 1); g.box(s * 1.62, .4, -.7, .62, .08, 2, black);
    g.mtx(new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(s * 1.62, .72, -2.35));
    g.cyl(0, 0, .22, 0, .3, .34, 14, black).cyl(0, .2, .23, 0, .26, .26, 14, amber, 1.1).cyl(0, .22, .24, 0, .13, .13, 12, white, 1.2).home();
    // Swept tail fins.
    const a = v3(s * .55, 1.2, -1.5), b = v3(s * .62, 1.18, -2.45), c = v3(s * 1.0, 1.95, -2.95), d = v3(s * .96, 1.95, -2.5), N = v3(s, .35, 0).normalize();
    g.quad(a, b, c, d, N, undefined, shellC); g.quad(a.clone().add(v3(-s * .06, 0, 0)), b.clone().add(v3(-s * .06, 0, 0)), c.clone().add(v3(-s * .06, 0, 0)), d.clone().add(v3(-s * .06, 0, 0)), N.clone().negate(), undefined, panel);
    g.box(s * .97, 1.93, -2.72, .08, .05, .5, amber, 1);
    // Headlights, hazard stripes and panel gaps.
    g.box(s * .3, .63, 2.62, .26, .06, .16, white, 1.3); for (let i = 0; i < 4; i++) g.box(s * (.97 - i * .02), .9 - i * .015, .35 + i * .26, .06, .16, .12, i % 2 ? black : amber);
    g.box(s * .42, 1.18, -1.35, .02, .03, 1, black); g.box(s * .55, .96, 1.1, .5, .015, .03, black);
  }
  // Cockpit: tub, seat, sticks and a lit dash.
  g.box(0, .98, .05, .86, .2, 1.75, black); g.box(0, 1.12, -.35, .5, .12, .55, rgb('#3a2a22')); g.box(0, 1.15, -.66, .5, .62, .14, rgb('#3a2a22')); g.box(0, 1.7, -.66, .3, .16, .12, rgb('#3a2a22'));
  g.box(0, 1.12, .62, .78, .2, .2, panel); g.box(0, 1.33, .6, .3, .015, .12, cyan, 1); for (const s of [-1, 1]) { g.box(s * .28, 1.32, .58, .16, .015, .1, amber, 1); g.box(s * .3, 1.1, .2, .05, .24, .05, panel); g.box(s * .3, 1.32, .2, .08, .06, .08, lime, .9); }
  return g;
}
// The canopy hinges at its back edge, so its geometry starts there.
export const HINGE = [0, 1.22, -.95];
export function runnerCanopy() {
  const g = new GB(), rib = (w, h) => both([[w, 0], [w * .86, h * .62], [w * .4, h]]);
  loft(g, [[0, rib(.5, .42)], [.55, rib(.52, .62)], [1.15, rib(.48, .5)], [1.95, rib(.36, .06)]], rgb('#1d3f4c'));
  return g;
}
// The bay it is parked in: a lit pad, chevrons towards the tunnel, a crate and fuel lines.
export function runnerPad() {
  const g = new GB(); g.lathe([[2.75, .02], [3.2, .02]], 40, black).lathe([[3.2, .03], [3.32, .03]], 40, cyan, 1);
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const z = 4.1 + i * .75; g.quad(v3(0, .03, z + .5), v3(0, .03, z + .22), v3(s * .8, .03, z - .3), v3(s * .8, .03, z - .02), v3(0, 1, 0), undefined, lime, .9); }
  g.box(-3.1, 0, -2.3, 1.1, .9, .8, rgb('#7a4a2a')).box(-3.1, .9, -2.3, 1.16, .05, .86, panel).box(-3.1, .95, -2.35, .5, .3, .3, rgb('#b03a2c')); g.cyl(-2.1, 0, 1.15, -3, .3, .3, 12, amber).cyl(-2.1, .5, .62, -3, .31, .31, 12, black);
  for (let i = 0, p = v3(-2.1, 1.1, -2.9); i < 8; i++) { const k = (i + 1) / 8, q = v3(-2.1 + 1.2 * k, 1.1 - Math.sin(k * Math.PI) * .75 - .15 * k, -2.9 + .7 * k); g.quad(p, q, q.clone().add(v3(0, .07, 0)), p.clone().add(v3(0, .07, 0)), v3(.5, 0, -1).normalize(), undefined, black); p = q; }
  return g;
}
