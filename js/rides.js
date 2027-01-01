// What Glitch comes through the rift on: a white and red fighter with two prongs, a long grey and green one with an engine pod on each side, and a broad
// black bike with light in its wheels. Built along z with the nose at +z and the ground at 0. seat: where the hips of whoever sits in it go.
import * as THREE from 'three';
import { GB, mat, rgb, v3 } from './core.js';
import { hull, mirror, skin, tube } from './vehicles.js';

const M4 = THREE.Matrix4, MV = (x, y, z) => new M4().makeTranslation(x, y, z), RX = a => new M4().makeRotationX(a), RZ = a => new M4().makeRotationZ(a), within = (g, m, f) => { const M = g.M; g.M = M ? M.clone().multiply(m) : m; f(); g.M = M; };
const WHITE = rgb('#d9dde0'), RED = rgb('#a3161c'), COAL = rgb('#14171b'), DARK = rgb('#23282e'), STEEL = rgb('#6c757d'), GREY = rgb('#7d8780'), GREEN = rgb('#3f9a3c'), GUN = rgb('#2b3037'), LIT = [1, .05, .1], HOT = [1, .42, .3];
// A flat plate: corners [x, z] going round, from one height to another. paint: top, edge.
function plate(g, pts, y0, y1, top, edge = top) {
  const up = v3(0, 1, 0), dn = v3(0, -1, 0), fan = (y, n, c) => { const k = pts.map(([x, z]) => g.vert(v3(x, y, z), n, [0, 0], c, 0)); for (let i = 1; i < k.length - 1; i++) g.tri(k[0], k[i], k[i + 1]); }; fan(y1, up, top); fan(y0, dn, edge);
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cz = pts.reduce((s, p) => s + p[1], 0) / pts.length; pts.forEach(([x, z], i) => { const [a, b] = pts[(i + 1) % pts.length], n = v3(b - z, 0, x - a).normalize(); if (n.x * (x - cx) + n.z * (z - cz) < 0) n.negate(); g.quad(v3(x, y0, z), v3(a, y0, b), v3(a, y1, b), v3(x, y1, z), n, undefined, edge); });
}
// A body from rows [z, half width, bottom, top, how wide the roof is]. paint(row, side): 0 the floor, 1 and 2 the flank, 3 the roof.
const shell = (g, rows, paint) => skin(g, rows.map(([z, w, a, b, t = .5]) => [z, mirror([[0, a], [w * .66, a], [w, a + (b - a) * .42], [w * (t + .18), b - (b - a) * .12], [0, b]])]), (i, k) => [paint(i, k < 0 ? 0 : k > 3 ? 7 - k : k)]);
function jet(g, x, y, z, r, long, c = DARK) { within(g, MV(x, y, z).multiply(RX(-Math.PI / 2)), () => { g.lathe([[r * .8, -long * .4], [r, 0], [r * .96, long * .5], [r * .78, long], [r * .68, long], [r * .6, long * .55]], 16, c).cyl(0, long * .5, long * .56, 0, r * .62, r * .62, 14, HOT, 2.2); g.lathe([[r * .99, long * .3], [r * 1.03, long * .36], [r * .98, long * .42]], 16, LIT, 1.5); }); }
// An open cockpit: a collar, a low windscreen and a headrest. y: the top of the body there.
function cockpit(g, y, z) {
  const ring = Array.from({ length: 13 }, (_, i) => { const a = i / 12 * 6.2832; return [Math.sin(a) * .36, y + .03, z + Math.cos(a) * .62]; }); for (let i = 0; i < 12; i++) tube(g, ring[i], ring[i + 1], .045, COAL); plate(g, ring.slice(0, 12).map(p => [p[0], p[2]]), y - .02, y + .015, COAL);
  const pane = (u, h) => { const a = u * 1.1; return v3(Math.sin(a) * (.4 - h * .25), y + .03 + h, z + .28 + Math.cos(a) * (.44 - h * .9)); }; for (let i = 0; i < 6; i++) { const a = i / 3 - 1, b = (i + 1) / 3 - 1, n = q => v3(Math.sin(q), .7, Math.cos(q)).normalize(); g.quad(pane(a, 0), pane(b, 0), pane(b, .3), pane(a, .3), [n(a), n(b), n(b), n(a)], undefined, [.03, .05, .07], .04); tube(g, pane(a, .3).toArray(), pane(b, .3).toArray(), .012, STEEL); }
  within(g, MV(0, y + .22, z - .52), () => hull(g, .24, .36, .22, .24, () => [DARK], 4));
}
function fighter() {
  const g = new GB();
  shell(g, [[3.7, .05, .96, 1.04], [2.7, .25, .86, 1.16], [1.4, .5, .74, 1.32, .55], [.2, .66, .7, 1.42, .6], [-1.1, .74, .72, 1.44, .55], [-2.4, .52, .84, 1.26]], (i, k) => !k ? GUN : k === 2 && i < 4 ? RED : k === 3 && i > 3 ? GUN : WHITE); cockpit(g, 1.4, .35);
  for (const s of [-1, 1]) {
    within(g, MV(s * 1.72, .02, 0), () => { shell(g, [[3.5, .05, .96, 1.04], [2.4, .17, .88, 1.13], [.6, .32, .82, 1.24], [-1.2, .36, .84, 1.26], [-2.3, .25, .92, 1.18]], (i, k) => !k ? GUN : k === 3 && i < 3 ? RED : WHITE); g.box(0, 1.0, 3.46, .05, .04, .12, LIT, 2); for (const z of [1.5, .2, -.9]) g.box(0, 1.2, z, .5, .035, .025, COAL); });
    plate(g, [[s * .45, 1.0], [s * 1.6, 1.5], [s * 1.6, -1.9], [s * .45, -1.5]], 1.0, 1.11, WHITE, GUN); plate(g, [[s * .6, .1], [s * 1.42, .5], [s * 1.42, -.5], [s * .6, -.6]], 1.1, 1.13, RED, COAL); plate(g, [[s * 1.95, .3], [s * 2.95, -1.5], [s * 2.95, -2.35], [s * 1.95, -1.8]], 1.02, 1.09, RED, COAL); g.box(s * 2.95, 1.0, -1.9, .05, .12, .9, GUN).box(s * 2.98, 1.05, -1.9, .02, .025, .6, LIT, 1.8);
    within(g, MV(s * .5, 1.3, -1.7).multiply(RZ(-s * .35)), () => within(g, RZ(Math.PI / 2), () => plate(g, [[0, .55], [.95, -.45], [.95, -.85], [0, -.6]], -.03, .03, WHITE, RED))); jet(g, s * .34, 1.04, -2.3, .23, .5); jet(g, s * 1.74, 1.06, -2.2, .17, .4); tube(g, [s * .3, .82, 2.3], [s * .3, .8, 3.3], .035, GUN); g.box(s * .69, 1.06, -.2, .03, .03, 1.1, LIT, 1.5);
  }
  return g.geo();
}
function hauler() {
  const g = new GB();
  shell(g, [[4.3, .14, .94, 1.12, .7], [3.5, .34, .82, 1.24, .7], [1.9, .48, .72, 1.34, .7], [.2, .56, .66, 1.42, .7], [-1.8, .6, .66, 1.5, .7], [-3.6, .46, .8, 1.36, .7]], (i, k) => !k ? GUN : k === 2 && (i === 1 || i === 3) ? GREEN : k === 1 && i % 2 ? STEEL : GREY); cockpit(g, 1.37, 1.15);
  within(g, MV(0, 1.5, -1.5), () => hull(g, 1.7, .62, .3, .1, (i, k) => [k > 5 && k < 8 ? GUN : STEEL], 5)); for (let i = 0; i < 7; i++) g.box(0, 1.34, 2.05 + i * .22, .5, .03, .03, i % 2 ? GUN : STEEL); for (let i = 0; i < 6; i++) g.box(0, 1.79, -2.1 + i * .22, .4, .03, .09, GUN);
  for (const s of [-1, 1]) {
    within(g, MV(s * 1.72, .04, -.3), () => { shell(g, [[2.0, .12, .9, 1.1, .7], [1.3, .28, .78, 1.24, .7], [-.4, .36, .7, 1.32, .7], [-1.9, .3, .78, 1.24, .7]], (i, k) => !k ? GUN : k === 3 ? GREEN : k === 2 && i === 1 ? GREEN : GREY); g.box(0, .98, 1.98, .14, .05, .08, LIT, 2); for (const z of [.9, .1, -.8]) g.box(0, 1.0, z, .74, .04, .05, GUN); });
    plate(g, [[s * .4, .4], [s * 1.5, .1], [s * 1.5, -1.3], [s * .4, -.9]], .98, 1.1, GREY, GUN); tube(g, [s * .5, .9, 1.0], [s * 1.5, .92, .3], .05, GUN); jet(g, s * 1.72, 1.06, -2.15, .27, .55); jet(g, s * .24, 1.06, -3.55, .2, .5); g.box(s * .6, 1.08, -1, .03, .03, 1.5, LIT, 1.5); tube(g, [s * .2, .84, 3.4], [s * .2, .84, 4.6], .03, GUN); plate(g, [[s * .35, -2.5], [s * 1.0, -3.3], [s * 1.0, -3.8], [s * .35, -3.5]], 1.16, 1.22, GREEN, GUN);
  }
  return g.geo();
}
const R = .47, AXLE = [1.02, -1.02];
function wheel() {
  const g = new GB(); within(g, RZ(Math.PI / 2), () => { g.lathe([[.3, -.15], [.41, -.16], [R, -.09], [R, .09], [.41, .16], [.3, .15]], 32, COAL); for (const s of [-1, 1]) { g.lathe([[.3, s * .148], [.335, s * .168], [.37, s * .168], [.395, s * .156]], 32, LIT, 2.2); g.lathe(s > 0 ? [[.3, .12], [.14, .15], [.1, .17], [0, .17]] : [[0, -.17], [.1, -.17], [.14, -.15], [.3, -.12]], 20, DARK); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.2832; tube(g, [Math.sin(a) * .1, s * .155, Math.cos(a) * .1], [Math.sin(a) * .31, s * .14, Math.cos(a) * .31], .028, GUN); } g.lathe([[.045, s * .172], [.07, s * .178], [.085, s * .172]], 16, LIT, 1.4); } }); return g.geo();
}
function bike() {
  const g = new GB();
  // the nose with its one red eye, the hump over the tank, the seat, the tail
  shell(g, [[1.5, .12, .74, .9, .6], [1.25, .24, .62, 1.08, .6], [.95, .3, .98, 1.2, .55], [.62, .32, .56, 1.2, .5], [.3, .3, .42, 1.08, .5], [0, .27, .4, .9, .6]], (i, k) => !k ? COAL : k === 3 ? GUN : k === 2 ? DARK : COAL); shell(g, [[.05, .25, .42, .88, .7], [-.4, .24, .5, .82, .75], [-.85, .26, .96, 1.06, .6], [-1.3, .2, 1.0, 1.14, .6], [-1.55, .08, 1.06, 1.14, .6]], (i, k) => k === 3 && i < 2 ? COAL : k === 2 ? GUN : DARK);
  within(g, MV(0, .83, 1.49).multiply(RX(Math.PI / 2)), () => g.lathe([[.1, -.1], [.105, .03], [.08, .05]], 18, STEEL).cyl(0, .0, .04, 0, .08, .078, 16, LIT, 2.2)); g.box(0, 1.02, 1.28, .26, .025, .02, LIT, 1.8);
  for (const s of [-1, 1]) {
    plate(g, [[s * .17, 1.1], [s * .27, 1.1], [s * .27, .2], [s * .17, .2]], .44, .58, GUN, COAL); plate(g, [[s * .17, -.2], [s * .27, -.2], [s * .27, -1.14], [s * .17, -1.14]], .42, .56, GUN, COAL); // the arms that hold the wheels
    within(g, MV(s * .34, .6, .42), () => hull(g, 1.05, .2, .3, .2, (i, k) => [k > 4 && k < 9 ? GUN : DARK], 5)); g.box(s * .445, .66, .5, .012, .04, .6, LIT, 1.5); within(g, MV(s * .36, .46, -.25).multiply(RX(-Math.PI / 2)), () => g.lathe([[.07, -.5], [.1, -.45], [.1, .7], [.085, 1.0], [.06, 1.0], [.05, .9]], 14, STEEL).cyl(0, .86, .9, 0, .055, .055, 10, HOT, 1.6)); // a broad flank, and an exhaust like a cannon
    tube(g, [s * .12, 1.16, .66], [s * .42, 1.13, .5], .026, COAL); tube(g, [s * .3, 1.145, .565], [s * .46, 1.125, .48], .034, GUN); g.box(s * .3, .36, -.18, .2, .035, .1, STEEL); within(g, MV(s * .2, 1.1, -1.2), () => g.box(0, 0, -.2, .05, .03, .3, LIT, 1.7)); tube(g, [s * .3, .98, .9], [s * .26, .62, 1.06], .03, STEEL);
  }
  within(g, MV(0, 1.0, .98).multiply(RX(-.5)), () => hull(g, .7, .5, .06, .05, () => [GUN], 5)); within(g, MV(0, .93, -.98), () => hull(g, .7, .36, .06, .2, () => [COAL], 4)); // covers over the wheels
  return g.geo();
}
const KINDS = { fighter: { make: fighter, seat: [0, 1.28, .2], off: [2.75, 1.5], r: 3.6, rift: [3.4, 2.5, 1.5], lift: .5 }, hauler: { make: hauler, seat: [0, 1.25, 1.0], off: [2.6, 1.9], r: 4.3, rift: [3.4, 2.5, 1.5], lift: .5 }, bike: { make: bike, seat: [0, .86, -.3], r: 2, rift: [1.9, 2.1, 1.25], lift: 0 } };
export const RIDES = Object.keys(KINDS);
// One of them, ready to be put into the city. roll(d): the wheels turn by so many metres.
export function ride(kind) {
  const k = KINDS[kind], g = new THREE.Group(), m = ride.m ||= mat({ side: THREE.DoubleSide, uniforms: { uEra: { value: 0 } } }), wheels = []; g.add(new THREE.Mesh(k.geo ||= k.make(), m)); g.rotation.order = 'YXZ';
  if (kind === 'bike') for (const z of AXLE) { const w = new THREE.Mesh(KINDS.wheel ||= wheel(), m); w.position.set(0, R, z); g.add(w); wheels.push(w); }
  return { ...k, kind, g, roll(d) { for (const w of wheels) w.rotation.x += d / R; } };
}
