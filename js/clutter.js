// Small things that make the streets look lived in: kerbside furniture, window units and fire escapes.
// Also the painted walls and lamps in the alleys between towers.
// Only the alley bins block the way. Everything here uses its own random numbers.
// Balanced and the retro modes keep just the painted walls, their lights and the bins.
import * as THREE from 'three';
import { G, GB, MALL, WARREN, chunked, mat, rgb, rng, v3 } from './core.js';
import { CLUB_BLOCKS, P, scatter } from './city.js';
import { word } from './lettering.js';
import { panelUV } from './warren.js';

const W1 = [1, 1, 1], T = { uv: 1 }, steel = rgb('#7f8b90'), dark = rgb('#23292c'), FL = 3.4, BAY = 3.2;

/* ---- the older streets, away from the plaza: poles and wires, awnings, bicycles, boards, plants ---- */
function street(plots, r, pick, add, sets, scene, city, avoid) {
  const conc = rgb('#8b8a84'), X = { uvx: 1 }, near = (x, z, d) => avoid.some(([u, v]) => Math.hypot(u - x, v - z) < d), wires = new GB(), black = rgb('#101416'), taken = (x, z) => Math.max(Math.abs(x - WARREN.x), Math.abs(z - WARREN.z)) < 78 || Math.max(Math.abs(x - MALL.x), Math.abs(z - MALL.z)) < 78;
  // a pole: steps, two cross arms with insulators, a pair of transformers, a cabinet, a lamp and its stickers. The arms lie across the street (z)
  const pole = new GB(); pole.cyl(0, 0, 10.4, 0, .17, .11, 10, conc).cyl(0, .5, 1.5, 0, .185, .183, 10, rgb('#e0b01c')); for (let i = 0; i < 3; i++) pole.cyl(0, .6 + i * .3, .72 + i * .3, 0, .19, .188, 10, dark);
  for (const [y, w] of [[9.9, 2.3], [9.05, 1.9]]) { pole.box(0, y, 0, .1, .12, w, steel).box(.09, y - .3, 0, .04, .04, w * .5, steel); for (const k of [-1, -.45, .45, 1]) pole.cyl(0, y + .12, y + .2, k * w * .47, .035, .06, 7, dark).cyl(0, y + .2, y + .32, k * w * .47, .06, .035, 7, rgb('#e9ebe6')); }
  for (const k of [-1, 1]) { pole.cyl(0, 7.1, 8.15, k * .5, .3, .3, 12, rgb('#7d868a')).cyl(0, 8.15, 8.24, k * .5, .33, .2, 12, rgb('#6a7276')).cyl(.08, 8.24, 8.5, k * .5 - .1, .03, .045, 6, rgb('#e9ebe6')).cyl(-.08, 8.24, 8.5, k * .5 + .1, .03, .045, 6, rgb('#e9ebe6')); for (let i = 0; i < 5; i++) pole.box(.29 * k * 0 + .3, 7.25, k * .5 - .2 + i * .1, .08, .75, .03, rgb('#6a7276')); } pole.box(0, 7, 0, .12, .1, 1.5, steel).box(0, 6.5, 0, .3, .1, .3, steel);
  pole.box(-.26, 4.6, 0, .3, .62, .42, rgb('#9aa09c')).box(.22, 3.2, 0, .16, .5, .3, rgb('#5c6468')).box(0, 6.1, 0, .06, .06, 1.7, steel); for (let i = 0; i < 9; i++) pole.box(i % 2 ? .22 : -.22, 2.3 + i * .42, 0, .2, .025, .025, steel); pole.box(.06, .2, .17, .05, 6.4, .05, dark).box(-.05, .2, .17, .035, 8.8, .035, dark);
  pole.box(0, 5.7, -.95, .16, .1, .8, dark).box(0, 5.67, -1.05, .12, .03, .5, [1, .95, .82], 1.6).box(0, 1.75, .19, .26, .5, .02, W1, 0, T).box(0, 2.35, .19, .3, .3, .02, rgb('#1f5fae')).box(0, 2.42, .203, .2, .05, .01, [1, 1, 1], .3);
  const spots = [], where = new Map(), clubby = (ix, iz) => CLUB_BLOCKS[ix + ',' + iz];
  for (let ix = -4; ix <= 4; ix++) for (let iz = -3; iz <= 3; iz++) { if (Math.max(Math.abs(ix), Math.abs(iz)) < 2 || clubby(ix, iz)) continue; for (const s of [0, 1]) for (const t of [-16.4, 16.4]) { // the south and the east kerb of a block
    const x = ix * P + (s ? 31.5 : t), z = iz * P + (s ? t : 31.5); if (taken(x, z) || near(x, z, 5) || city.world.solid(x, 1, z)) continue; spots.push([x, .15, z, s ? Math.PI / 2 : 0, 1, pick(['#e2231a', '#f2ede0', '#2f7fc8', '#f2c200'])]); city.world.cyl(x, z, .2, 0, 10.4); where.set(s + ',' + (s ? ix : iz) + ',' + Math.round((s ? z : x) * 10), [x, z, s]); } }
  add(pole, spots, 150);
  const sag = (a, b, drop, w) => { let e = a; const n = 9; for (let j = 1; j <= n; j++) { const f = a.clone().lerp(b, j / n); f.y -= Math.sin(j / n * Math.PI) * drop; const s = Math.abs(b.x - a.x) > Math.abs(b.z - a.z) ? v3(0, 0, 1) : v3(1, 0, 0), up = v3(0, w, 0), sd = s.clone().multiplyScalar(w); wires.quad(e, f, f.clone().add(up), e.clone().add(up), s, undefined, black); wires.quad(e, f, f.clone().add(sd), e.clone().add(sd), v3(0, 1, 0), undefined, black); e = f; } };
  const lines = {}; for (const [k, v] of where) { const [s, l] = k.split(','); (lines[s + ',' + l] ||= []).push(v); }
  let spans = 0; for (const list of Object.values(lines)) { const s = list[0][2], a = s ? 1 : 0; list.sort((p, q) => p[a] - q[a]); for (let i = 1; i < list.length; i++) { const p = list[i - 1], q = list[i], d = q[a] - p[a]; if (d > 56) continue; spans++; for (const [y, w, o] of [[10.37, 2.3, -1], [10.37, 2.3, -.45], [10.37, 2.3, 1], [9.52, 1.9, -1], [9.52, 1.9, .45], [6.3, 1.7, -.45], [6.28, 1.7, .4], [6.1, 0, 0]]) { const k = o * w * .47, A = s ? v3(p[0] + k, y, p[1]) : v3(p[0], y, p[1] + k), B = s ? v3(q[0] + k, y, q[1]) : v3(q[0], y, q[1] + k); sag(A, B, d * (y < 7 ? .02 : .016) + r() * .12, y < 7 ? .045 : .024); } } }
  for (const [x, z, s] of where.values()) { let g = 0; for (let o = .8; o < 9; o += .4) if (city.world.solid(s ? x - o : x, 6, s ? z : z - o)) { g = o; break; } if (g) for (const e of [-1.6, 1.2]) sag(v3(x, 6.2, z), s ? v3(x - g, 5.6 + r(), z + e) : v3(x + e, 5.6 + r(), z - g), .35, .03); }
  if (wires.p.length) for (const m of chunked(wires.geo(), mat({ side: THREE.DoubleSide }), 90)) { m.boundingSphere = m.geometry.boundingSphere; m.layers.set(1); m.userData.far = 170; sets.push(m); scene.add(m); }

  /* in front of the shops */
  const awn = new GB(); for (let i = 0; i < 8; i++) { const a = -1.5 + i * .375, c = i % 2 ? [.93, .92, .88] : W1, uv = i % 2 ? undefined : [[1, 0], [1, 0], [1, 0], [1, 0]]; awn.quad(v3(a, .55, .02), v3(a + .375, .55, .02), v3(a + .375, 0, 1.15), v3(a, 0, 1.15), v3(0, .9, .43), uv, c); awn.quad(v3(a, -.2, 1.15), v3(a + .375, -.2, 1.15), v3(a + .375, 0, 1.15), v3(a, 0, 1.15), v3(0, 0, 1), uv, c); } for (const s of [-1.48, 1.48]) awn.box(s, 0, .58, .03, .03, 1.15, steel).box(s, .5, .05, .05, .06, .1, steel);
  const cloth = new GB(); cloth.box(0, 0, .22, 2.3, .04, .04, rgb('#7a5a3a')); for (let i = 0; i < 4; i++) cloth.box(-.83 + i * .555, -.62, .22, .52, .62, .015, W1, 0, T).box(-.83 + i * .555, -.42, .232, .2, .2, .005, [.95, .93, .86], .15);
  const lantern = new GB(); for (let i = 0; i < 3; i++) { const u = (i - 1) * .7; lantern.box(u, 0, .32, .02, .16, .02, dark).ball(u, -.24, .32, .2, 10, [1, .30, .16], .85, 1.15).cyl(u, -.02, .02, .32, .1, .1, 8, dark).cyl(u, -.5, -.46, .32, .1, .1, 8, dark); } lantern.box(0, .14, .16, 1.7, .03, .03, dark);
  const blade = new GB(); blade.box(0, 0, .5, .16, 2.3, .74, W1, 0, T).box(0, 2.2, .25, .05, .05, .5, steel).box(0, .1, .25, .05, .05, .5, steel); for (const s of [-1, 1]) { blade.box(s * .084, .08, .5, .004, 2.14, .6, [.96, .96, .92], .85); for (let i = 0; i < 5; i++) { const y = 1.82 - i * .42; blade.box(s * .089, y, .5, .004, .05, .34, rgb('#c8221b'), .6).box(s * .089, y + .16, .5, .004, .04, .4, rgb('#c8221b'), .6).box(s * .089, y - .08, .5 + (i % 2 ? .1 : -.08), .004, .3, .05, rgb('#c8221b'), .6); } }
  const easel = new GB(); for (const s of [-1, 1]) easel.box(0, .02, s * .2, .6, .95, .035, W1, 0, T).box(0, .16, s * .222, .48, .7, .005, rgb('#1c2422')); for (let i = 0; i < 5; i++) easel.box(-.04 + (i % 2) * .05, .72 - i * .12, .228, .34 - (i % 3) * .07, .03, .004, [.95, .9, .75], .3); easel.box(0, .94, 0, .6, .04, .42, dark);
  const bikes = new GB(); for (let b = 0; b < 3; b++) { const u = (b - 1) * .62, co = b === 1 ? W1 : rgb(['#2b3034', '', '#b8c0c4'][b]), uv = b === 1 ? { uvx: 1 } : {}; for (const z of [-.52, .52]) { bikes.mtx(new THREE.Matrix4().makeRotationZ(Math.PI / 2 - .12).setPosition(u, .33, z)).lathe([[.3, -.02], [.335, 0], [.3, .02], [.29, 0], [.3, -.02]], 16, dark).cyl(0, -.05, .05, 0, .03, .03, 6, steel); for (let q = 0; q < 6; q++) { const a = q * Math.PI / 6; bikes.mtx(new THREE.Matrix4().makeRotationX(a).setPosition(u, .33, z)).box(0, -.3, 0, .008, .6, .008, steel); } } const tube = (y0, z0, y1, z1, w = .035) => { const l = Math.hypot(y1 - y0, z1 - z0); bikes.mtx(new THREE.Matrix4().makeRotationX(-Math.atan2(y1 - y0, z1 - z0)).setPosition(u, (y0 + y1) / 2, (z0 + z1) / 2)).box(0, -w / 2, 0, w, w, l, co, 0, b === 1 ? T : {}); }; tube(.33, -.52, .36, -.1); tube(.36, -.1, .8, -.2); tube(.36, -.1, .74, .36); tube(.33, -.52, .72, -.18); tube(.33, .52, .98, .32); bikes.home().box(u, .8, -.22, .13, .06, .26, dark).box(u, .97, .3, .5, .03, .03, steel).box(u, .72, .55, .32, .22, .26, rgb('#8a8f92')).box(u, .68, -.55, .16, .02, .34, dark); bikes.home(); }
  const pots = new GB(); for (let i = 0; i < 5; i++) { const u = -.8 + i * .4, h = .2 + (i * 7 % 3) * .06; pots.cyl(u, 0, h, .2, .1, .14, 8, i % 2 ? rgb('#a2583a') : W1, 0, i % 2 ? {} : X); for (let k = 0; k < 3; k++) pots.ball(u + (k - 1) * .07, h + .12 + k * .09, .2 + (k % 2) * .06, .13 - k * .02, 6, rgb(['#4f8a3c', '#3f7434', '#6aa04a'][(i + k) % 3]), 0, 1.1); if (i % 2) pots.ball(u, h + .36, .26, .05, 5, rgb('#e86a8a')); }
  const mirror = new GB(); mirror.cyl(0, 0, 2.7, 0, .045, .045, 8, rgb('#ff6410')).at(0, 2.55, .08, 0).mtx(new THREE.Matrix4().makeRotationX(Math.PI / 2 + .15).setPosition(0, 2.5, .08)).cyl(0, 0, .05, 0, .4, .4, 20, rgb('#ff6410')).cyl(0, .05, .07, 0, .35, .3, 20, rgb('#cfe4ee'), .25).home();
  const crates = new GB(); for (const [x, y, c] of [[0, 0, W1], [.52, 0, rgb('#e2b01c')], [.05, .3, rgb('#2f7fc8')], [.02, .6, W1]]) { for (const s of [-1, 1]) crates.box(x + s * .22, y, .25, .03, .28, .34, c, 0, c === W1 ? T : {}).box(x, y, .25 + s * .16, .46, .28, .03, c, 0, c === W1 ? T : {}); crates.box(x, y + .02, .25, .44, .03, .32, c, 0, c === W1 ? T : {}); for (let i = 0; i < 6; i++) crates.cyl(x - .14 + (i % 3) * .14, y + .04, y + .33, .18 + (i > 2 ? .14 : 0), .045, .02, 6, rgb(i % 2 ? '#5a3a1c' : '#2f6a3a')); }
  const L = { awn: [], cloth: [], lantern: [], blade: [], easel: [], bikes: [], pots: [], crates: [], mirror: [] }, hues = ['#c8352c', '#1f5fae', '#2f7d5a', '#e08a2a', '#5a3a6a'];
  for (const p of plots) { if (Math.max(Math.abs(Math.round(p.x / P)), Math.abs(Math.round(p.z / P))) < 1 || taken(p.x, p.z)) continue; for (let s = 0; s < 4; s++) { if (!(p.faces >> s & 1)) continue; const a = s * Math.PI / 2, nx = Math.sin(a), nz = Math.cos(a), len = s % 2 ? p.d : p.wd, out = (s % 2 ? p.wd : p.d) / 2, n = Math.floor(len / 3.6);
    const cx = Math.round(p.x / P), cz = Math.round(p.z / P); if (clubby(cx, cz)) continue;
    for (let i = 0; i < n; i++) { const t = (i + .5) * len / n - len / 2, put = (o, y, e = 0, turn = 0) => [p.x + nx * (out + e) + nz * (t + o), y, p.z + nz * (out + e) - nx * (t + o), a + turn, 1, pick(hues)], q = r(), y0 = 2.75; if (near(p.x + nx * (out + 1.5) + nz * t, p.z + nz * (out + 1.5) - nx * t, 4)) continue;
      if (q < .34) L.awn.push(put(0, y0, .06)); else if (q < .48) L.cloth.push(put(0, 2.62, .06)); else if (q < .62) L.lantern.push(put(0, 2.72, .06)); if (r() < .22) L.blade.push(put(1.6, 4.4 + r() * .8, .05)); const g = r(); if (g < .13) L.easel.push(put(.6, .15, 1.35, (r() - .5) * .6)); else if (g < .3) L.pots.push(put(0, .15, .1)); else if (g < .4) L.crates.push(put(.4, .15, .12)); else if (g < .5) L.bikes.push(put(0, .15, 1.0, Math.PI / 2 * 0 + .25)); } } }
  for (let ix = -4; ix <= 4; ix++) for (let iz = -3; iz <= 3; iz++) { const x = ix * P + 29.6, z = iz * P - 29.6; if (clubby(ix, iz) || taken(x, z) || near(x, z, 4) || (!ix && !iz) || r() < .4) continue; L.mirror.push([x, .15, z, Math.PI * .75, 1, '#ffffff']); }
  add(awn, L.awn, 120, THREE.DoubleSide); add(cloth, L.cloth, 80); add(lantern, L.lantern, 110); add(blade, L.blade, 130); add(easel, L.easel, 70); add(bikes, L.bikes, 70, THREE.DoubleSide); add(pots, L.pots, 60); add(crates, L.crates, 60); add(mirror, L.mirror, 90);

  /* set into the ground: manholes and drains */
  const lid = new GB(); lid.cyl(0, 0, .012, 0, .42, .41, 20, rgb('#3b4043')).cyl(0, .012, .016, 0, .36, .36, 20, rgb('#53595c')); for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if (Math.hypot(i, j) < 3.4 && (i + j) % 2) lid.box(i * .095, .012, j * .095, .07, .012, .07, rgb('#6b7276'));
  const drain = new GB(); drain.box(0, 0, 0, 1, .012, .42, rgb('#2a2e30')); for (let i = 0; i < 12; i++) drain.box(-.44 + i * .08, .012, 0, .035, .01, .38, rgb('#6b7276'));
  const lids = [], drains = []; for (let ix = -4; ix <= 4; ix++) for (let iz = -3; iz <= 3; iz++) for (let s = 0; s < 4; s++) { const a = s * Math.PI / 2, at = (t, o) => [ix * P + Math.sin(a) * o + Math.cos(a) * t, iz * P + Math.cos(a) * o - Math.sin(a) * t]; for (const t of [-22, 4, 20]) { const [x, z] = at(t + r() * 5, 37 + r() * 3); if (r() < .5 && !taken(x, z)) lids.push([x, .012, z, r() * 6, 1, '#ffffff']); } for (const t of [-18, 9]) { const [x, z] = at(t, 32.35); if (!taken(x, z)) drains.push([x, .008, z, a, 1, '#ffffff']); } }
  add(lid, lids, 60); add(drain, drains, 60); street.count = { poles: spots.length, spans, ...Object.fromEntries(Object.entries(L).map(([k, v]) => [k, v.length])) };
}

export function buildClutter(scene, city, avoid, wallMat) {
  const { plots, world } = city, r = rng(5150), pick = a => a[r() * a.length | 0], sets = [];
  const add = (g, list, far, side = THREE.FrontSide) => { if (!list.length) return; for (const m of scatter(g.geo(), mat({ defs: ['TINT'], side }), list, 60)) { m.computeBoundingSphere(); m.layers.set(1); m.userData.far = far; sets.push(m); scene.add(m); m.userData.always = far < 0; } };

  /* ---- kerbs ---- */
  const X1 = { uvx: 1 }, hydrant = new GB(); hydrant.lathe([[.19, 0], [.19, .05], [.13, .07], [.12, .1], [.12, .46], [.155, .48], [.155, .53], [.13, .55], [.125, .62], [.09, .7], [.03, .74], [.03, .79], [0, .79]], 12, W1, 0, X1); for (let i = 0; i < 6; i++) { const a = i * 1.047; hydrant.box(Math.sin(a) * .16, .05, Math.cos(a) * .16, .03, .03, .03, steel).box(Math.sin(a) * .135, .53, Math.cos(a) * .135, .025, .03, .025, steel); }
  for (const s of [-1, 1]) hydrant.mtx(new THREE.Matrix4().makeRotationZ(-s * Math.PI / 2).setPosition(0, .37, 0)).cyl(0, .1, .17, 0, .055, .055, 10, W1, 0, X1).cyl(0, .17, .2, 0, .07, .07, 10, steel).cyl(0, .2, .23, 0, .025, .025, 5, steel).home(); hydrant.mtx(new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0, .33, 0)).cyl(0, .1, .18, 0, .075, .075, 12, W1, 0, X1).cyl(0, .18, .21, 0, .09, .09, 12, steel).cyl(0, .21, .24, 0, .03, .03, 5, steel).home(); hydrant.cyl(0, .415, .435, 0, .125, .125, 12, [.92, .92, .88], .1);
  const meter = new GB(); meter.lathe([[.11, 0], [.11, .03], [.045, .06], [.035, .1], [.035, 1.02], [.055, 1.04], [.055, 1.08]], 10, steel).box(0, 1.08, 0, .19, .2, .13, W1, 0, T); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI, c = (i + 1) / 6 * Math.PI, p = (q, z) => v3(Math.cos(q) * .095, 1.28 + Math.sin(q) * .11, z), m = (a + c) / 2; meter.quad(p(a, .065), p(c, .065), p(c, -.065), p(a, -.065), v3(Math.cos(m), Math.sin(m), 0), [[1, 0], [1, 0], [1, 0], [1, 0]]); for (const z of [-1, 1]) meter.quad(p(a, z * .065), p(c, z * .065), v3(0, 1.28, z * .065), v3(0, 1.28, z * .065), v3(0, 0, z), [[1, 0], [1, 0], [1, 0], [1, 0]]); } for (const z of [-1, 1]) meter.box(0, 1.27, z * .067, .13, .07, .008, [.55, .85, .7], .5).box(0, 1.2, z * .069, .05, .05, .012, steel).box(0, 1.11, z * .069, .1, .05, .008, dark).box(.05, 1.215, z * .069, .012, .03, .01, dark);
  const bags = new GB(); for (const [x, z, s] of [[0, 0, .3], [.42, .1, .26], [.16, .34, .24]]) bags.ball(x, s * .72, z, s, 8, W1, 0, .8, { uvx: 1 }).cyl(x, s * 1.4, s * 1.75, z, .03, .07, 5, W1, 0, { uvx: 1 }); bags.box(-.42, 0, .1, .42, .3, .5, rgb('#a5835a'));
  // newspaper boxes. They open towards the shops
  const paper = [.9, .89, .84], inky = [.12, .12, .13], news = new GB(); news.box(0, 0, 0, 1.12, .05, .4, dark); for (const s of [-1, 1]) {
    const x = s * .28; news.box(x, .05, 0, .09, .2, .26, dark).box(x, .25, -.01, .5, .62, .42, W1, 0, T).box(x, .87, .02, .5, .14, .36, W1, 0, T); news.quad(v3(x - .25, .87, .23), v3(x + .25, .87, .23), v3(x + .25, 1.01, .2), v3(x - .25, 1.01, .2), v3(0, .2, 1).normalize(), [[1, 0], [1, 0], [1, 0], [1, 0]]).box(x, 1.01, .0, .52, .04, .44, W1, 0, T).box(x, 1.05, .0, .34, .12, .05, W1, 0, T).box(x, 1.07, .027, .28, .08, .006, [.95, .95, .92], .3).box(x, 1.095, .032, .22, .03, .004, inky);
    news.box(x, .4, .203, .42, .42, .012, dark).box(x, .43, .209, .37, .36, .01, [.55, .62, .66], .1).box(x - .01, .45, .214, .29, .32, .008, paper, .3).box(x - .01, .71, .219, .26, .045, .004, inky).box(x - .075, .53, .219, .12, .15, .004, rgb(s > 0 ? '#3f6f9a' : '#a5603a'), .15).box(x + .07, .64, .219, .1, .02, .004, inky); for (let i = 0; i < 4; i++) news.box(x + .07, .53 + i * .025, .219, .1, .01, .004, [.4, .4, .4]); for (let i = 0; i < 2; i++) news.box(x - .01, .47 + i * .025, .219, .25, .01, .004, [.4, .4, .4]);
    news.box(x, .34, .215, .2, .03, .04, steel).box(x + .17, .9, .215, .08, .1, .06, steel).box(x + .17, .95, .247, .035, .008, .004, dark).box(x + .17, .915, .247, .03, .02, .004, dark).box(x, .3, -.225, .4, .5, .006, [.92, .92, .88], .1).box(x, .62, -.23, .34, .1, .004, inky).box(x, .36, -.23, .3, .2, .004, W1, 0, T); }
  // a news stand: papers on the counter, magazines in rows under a lit sign, a striped blind, drinks in a cold box
  const stand = new GB(), wood = rgb('#6d5238'), ply = rgb('#2c3a3f'); stand.box(0, 0, -.05, 2.5, .1, 1.25, dark).box(0, .1, .0, 2.4, .78, 1.05, W1, 0, T).box(0, .88, .02, 2.5, .05, 1.2, wood).box(0, .93, -.5, 2.4, 1.5, .06, ply); for (const s of [-1, 1]) stand.box(s * 1.18, .93, -.1, .06, 1.5, .86, ply).box(s * 1.215, 1.05, -.1, .01, 1.2, .7, W1, 0, T); stand.box(0, 2.43, -.02, 2.66, .08, 1.3, dark).box(0, 2.51, .5, 2.5, .36, .12, W1, 0, T).box(0, 2.51, -.56, 2.5, .36, .06, W1, 0, T).box(0, 2.38, .1, 2.2, .04, .1, [1, .95, .85], 1.7);
  for (const z of [1, -1]) word('NEWS', 1.25, .22, (a, b, c, d) => stand.box((a + b) / 2 * z, 2.58 + c, z > 0 ? .565 : -.595, b - a, d - c, .01, [1, .97, .88], .95)); stand.box(-.95, 2.6, .565, .3, .2, .01, [1, .97, .88], .8).box(.95, 2.6, .565, .3, .2, .01, [1, .97, .88], .8);
  const covers = ['#e2231a', '#1f9fd0', '#f2c200', '#c4286a', '#2f8a5a', '#f2ede0', '#7a4ab8', '#ff8a3a', '#17324a'].map(rgb); for (let j = 0; j < 4; j++) { const y = 1.0 + j * .34, z = -.2 - j * .075; stand.box(0, y - .02, z, 2.28, .02, .12, wood).box(0, y + .05, z + .058, 2.28, .012, .012, steel); for (let i = 0; i < 10; i++) { const x = -1.02 + i * .226, c = covers[(i * 5 + j * 7 + (i * j) % 3) % 9], q = covers[(i * 2 + j * 4 + 3) % 9], h = .25 + (i * 3 + j) % 3 * .015; stand.box(x, y, z, .19, h, .02, c, .3).box(x, y + h - .055, z + .012, .15, .035, .004, [.96, .95, .9], .4).box(x + .02, y + .05, z + .012, .09, .1, .004, q, .3); } }
  for (let i = 0; i < 6; i++) { const x = -1.02 + i * .3, h = .09 + (i * 7 % 4) * .035; stand.box(x, .93, .4, .25, h, .33, paper).box(x, .93 + h, .3, .21, .004, .045, inky).box(x - .05, .93 + h, .44, .1, .004, .12, covers[i]).box(x + .06, .93 + h, .44, .08, .004, .1, [.55, .55, .54]); } stand.box(.92, .93, .36, .44, .42, .34, [.85, .9, .93]).box(.92, .97, .533, .38, .33, .006, [.5, .75, .85], .4); for (let i = 0; i < 8; i++) stand.box(.77 + (i % 4) * .1, i > 3 ? 1.14 : .98, .538, .055, .12, .006, covers[i], .5);
  for (let i = 0; i < 10; i++) { const x = -1.25 + i * .25, c = i % 2 ? [.93, .92, .88] : W1, uv = i % 2 ? undefined : [[1, 0], [1, 0], [1, 0], [1, 0]]; stand.quad(v3(x, 2.46, .56), v3(x + .25, 2.46, .56), v3(x + .25, 2.2, 1.12), v3(x, 2.2, 1.12), v3(0, .9, .42), uv, c).quad(v3(x, 2.09, 1.12), v3(x + .25, 2.09, 1.12), v3(x + .25, 2.2, 1.12), v3(x, 2.2, 1.12), v3(0, 0, 1), uv, c); }
  stand.box(0, .2, .535, 1.0, .58, .015, paper, .12).box(0, .62, .545, .86, .1, .006, inky).box(-.2, .27, .545, .42, .3, .006, covers[1], .15); for (let i = 0; i < 5; i++) stand.box(.24, .29 + i * .055, .545, .34, .022, .006, [.35, .35, .35]); for (const s of [-.85, .85]) stand.box(s, .26, .535, .5, .46, .015, covers[s > 0 ? 2 : 0], .12).box(s, .56, .545, .4, .07, .006, [.96, .95, .9], .15);
  const box = new GB(); box.box(0, 0, 0, 1.16, .08, .5, dark).box(0, .08, 0, 1.1, 1.27, .45, W1, 0, T).box(0, 1.35, 0, 1.2, .04, .54, W1, 0, T).box(0, 1.39, 0, 1.06, .03, .42, W1, 0, T); for (const s of [-1, 1]) { box.box(s * .27, .14, .228, .5, 1.16, .012, W1, 0, T); for (let i = 0; i < 5; i++) box.box(s * .27, .98 + i * .055, .238, .36, .022, .014, dark); for (const y of [.25, 1.1]) box.box(s * .515, y, .236, .02, .1, .02, steel); } box.box(.045, .66, .24, .03, .14, .025, steel).box(-.3, .4, .238, .2, .18, .006, rgb('#e8c21a')).box(-.3, .45, .243, .03, .09, .004, dark).box(.24, .5, .238, .2, .26, .006, rgb('#d8527a')).box(.22, .56, .243, .12, .05, .004, [.95, .95, .92]).box(.36, .33, .238, .16, .12, .006, rgb('#39a0c8')).box(-.12, .3, .238, .1, .12, .006, [.92, .92, .88]).box(.57, .5, 0, .02, .3, .2, steel);
  const planter = new GB(); planter.box(0, 0, 0, 1.5, .5, .55, W1, 0, T); for (let i = 0; i < 6; i++) planter.ball(-.55 + i * .22, .6 + (i % 2) * .08, (i % 3 - 1) * .1, .19, 6, rgb(['#4f8a3c', '#3f7434', '#6aa04a'][i % 3])); for (let i = 0; i < 5; i++) planter.ball(-.5 + i * .25, .8, .05, .045, 5, rgb(i % 2 ? '#f2d24a' : '#e86a8a'));
  const cones = new GB(); for (const [x, z] of [[-.5, 0], [.4, .2]]) cones.box(x, 0, z, .36, .04, .36, dark).cyl(x, .04, .62, z, .13, .03, 8, W1, 0, { uvx: 1 }).cyl(x, .28, .4, z, .1, .076, 8, rgb('#f0f0ea'));
  const kinds = [[hydrant, ['#c4221b', '#d9a520', '#c4221b']], [meter, ['#4a565c', '#2f5f86']], [bags, ['#1b1e20', '#22302a', '#d9d9d2']], [news, ['#0b63c8', '#e2231a', '#e8b51a', '#2f8a5a']], [box, ['#5f7a6c', '#7a8488', '#8a8270']], [planter, ['#8c8a82', '#a86a4a']], [cones, ['#ff6410']]].map(([g, c]) => ({ g, c, list: [] })), order = [0, 1, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6];
  for (let ix = -4; ix <= 4; ix++) for (let iz = -3; iz <= 3; iz++) {
    const cx = ix * P, cz = iz * P; if (Math.max(Math.abs(cx - WARREN.x), Math.abs(cz - WARREN.z)) < 90 || Math.max(Math.abs(cx - MALL.x), Math.abs(cz - MALL.z)) < 90) continue;
    const club = CLUB_BLOCKS[ix + ',' + iz];
    for (let s = 0; s < 4; s++) for (const t of [-23.6, -18.2, -12.8, -7.4, -2.4, 2.4, 7.4, 12.8, 18.2, 23.6]) {
      const q = r(), k = kinds[order[r() * order.length | 0]], tint = pick(k.c), a = s * Math.PI / 2, o = k === kinds[2] || k === kinds[4] ? 29.7 : 31.1, turn = (r() - .5) * .12;
      if (q > .5 || (club && Math.abs(t) < 14)) continue;
      const x = cx + Math.sin(a) * o + Math.cos(a) * t, z = cz + Math.cos(a) * o - Math.sin(a) * t;
      if (avoid.some(([u, v]) => Math.hypot(u - x, v - z) < 4)) continue;
      k.list.push([x, .15, z, a + turn + (k === kinds[3] ? Math.PI : 0), 1, tint]);
    }
  }
  // Every third place for newspaper boxes has a whole news stand, if nothing is in its way.
  const papers = kinds[3], stands = []; papers.list = papers.list.filter(([x, y, z, a, , c], i) => {
    if (i % 3) return true; a = Math.round(a / (Math.PI / 2)) * Math.PI / 2; const u = Math.cos(a), w = -Math.sin(a), f = Math.sin(a), g = Math.cos(a), px = x + f * .15, pz = z + g * .15;
    for (const t of [-1.6, -.8, 0, .8, 1.6]) for (const o of [-.7, 0, .9]) if (world.solid(px + u * t + f * o, 1, pz + w * t + g * o)) return true;
    for (const k of kinds) if (k.list.some(q => q[0] !== x && Math.hypot(q[0] - px, q[2] - pz) < 2.6)) return true;
    stands.push([px, y, pz, a, 1, c]); const e = Math.abs(u) > .5; world.box(px, pz, e ? 2.5 : 1.25, e ? 1.25 : 2.5, 0, 2.7); city.addLight(px + f * .9, pz + g * .9, 5, '#ffe2b0', .7); return false; });
  { const n = sets.length; add(stand, stands, -130, THREE.DoubleSide); for (const m of sets.slice(n)) m.userData.keep = true; } // solid, so it is there in every mode and every year
  for (const k of kinds) add(k.g, k.list, 75);
  street(plots, r, pick, add, sets, scene, city, avoid);

  /* ---- walls: window units on concrete, brick and stone, fire escapes on the brick blocks ---- */
  const unit = new GB(); unit.box(0, 0, .24, .8, .5, .46, W1, 0, T).box(-.08, .06, .475, .5, .38, .01, dark).box(0, -.07, .24, .6, .07, .4, dark);
  const flight = new GB(), F2 = 2.9; flight.box(0, 0, .55, F2, .06, 1, W1, 0, T); // one storey of a fire escape: landing, rails and a steep ladder
  for (const y of [.5, 1]) flight.box(0, y, 1.03, F2, .04, .04, W1, 0, T).box(-F2 / 2, y, .55, .04, .04, 1, W1, 0, T).box(F2 / 2, y, .55, .04, .04, 1, W1, 0, T);
  for (let i = 0; i <= 6; i++) flight.box(-F2 / 2 + F2 * i / 6, 0, 1.03, .03, 1.02, .03, W1, 0, T);
  for (let i = 0; i < 9; i++) flight.box(-1.05 + i * .25, .25 + i * .36, .6, .24, .03, .5, W1, 0, T);
  for (const z of [.34, .86]) for (let i = 0; i < 4; i++) flight.box(-.92 + i * .56, .2 + i * .8, z, .1, .84, .04, W1, 0, T);
  const units = [], stairs = [], ledge = new GB();
  for (const p of plots) {
    if (p.form > 1 || (p.style !== 1 && p.style !== 3)) continue;
    const top = p.form ? p.pod + (p.h - p.pod) * .5 : p.h, floors = Math.max(1, Math.round((top - p.pod) / FL)), fh = (top - p.pod) / floors, low = Math.min(floors, 12);
    for (let j = 4; j < floors; j += 4) { const y = p.pod + j * fh, c = p.style === 3 ? rgb('#cdbfa8') : rgb('#a5a49c'); for (const s of [-1, 1]) ledge.box(p.x, y - .12, p.z + s * (p.d / 2 + .11), p.wd + .44, .22, .22, c, 0, { skip: 'B' }).box(p.x + s * (p.wd / 2 + .11), y - .12, p.z, .22, .22, p.d, c, 0, { skip: 'B' }); }
    for (let s = 0; s < 4; s++) {
      const a = s * Math.PI / 2, nx = Math.sin(a), nz = Math.cos(a), len = s % 2 ? p.d : p.wd, out = (s % 2 ? p.wd : p.d) / 2, n = Math.max(1, Math.round(len / BAY)), bw = len / n;
      if (!(p.faces >> s & 1)) continue; // the sides that face a street
      const at = (t, y, o = 0) => [p.x + nx * (out + o) + nz * t, y, p.z + nz * (out + o) - nx * t, a], esc = p.style === 3 && r() < .6 ? 1 + (r() * Math.max(1, n - 2) | 0) : -9;
      if (esc > 0) for (let j = 1; j < Math.min(low, 9); j++) stairs.push([...at((esc + .5) * bw - len / 2, p.pod + j * fh + .04), 1, '#3a3f40']);
      for (let j = 0; j < low; j++) for (let i = 0; i < n; i++) if (Math.abs(i - esc) > 1 && r() < .15) units.push([...at((i + .5) * bw - len / 2, p.pod + j * fh + fh * (p.style === 3 ? .24 : .36)), 1, pick(['#d6d4c6', '#b5b4a8', '#c9c0a8'])]);
    }
  }

  /* ---- alleys: the sides of towers that no shop covers ---- */
  const bin = new GB(); bin.box(0, .1, .36, 1.3, .95, .66, W1, 0, T).box(0, 1.05, .36, 1.36, .07, .74, dark).box(0, .62, .7, 1.34, .05, .04, dark); for (const s of [-1, 1]) bin.box(s * .5, 0, .36, .1, .1, .5, dark).box(s * .68, .7, .36, .05, .12, .4, dark);
  const pipe = new GB(); pipe.cyl(0, 0, 11, .12, .07, .07, 7, W1, 0, { uvx: 1 }).cyl(.2, 0, 7.5, .1, .035, .035, 5, W1, 0, { uvx: 1 }); for (let y = 1.6; y < 11; y += 2.4) pipe.box(.06, y, .07, .36, .06, .14, dark); pipe.box(.2, 7.4, .12, .3, .34, .2, W1, 0, T);
  const lamp = new GB(); lamp.box(0, 0, .16, .07, .07, .34, dark).box(0, -.06, .34, .34, .1, .24, dark).box(0, -.1, .34, .28, .04, .18, [1, .86, .6], 1.6);
  const walls = new GB(), wires = new GB(), bins = [], pipes = [], lamps = [], tints = ['#a8a49a', '#8f7568', '#9a9c98', '#7f8a88', '#a0917a', '#8a6a5c'].map(rgb), cord = rgb('#0f1416');
  for (const p of plots) for (let s = 0; s < 4; s++) {
    if (p.faces >> s & 1) continue;
    const a = s * Math.PI / 2, nx = Math.sin(a), nz = Math.cos(a), len = s % 2 ? p.d : p.wd, out = (s % 2 ? p.wd : p.d) / 2, n = Math.max(1, Math.round(len / 4)), bw = len / n, tint = pick(tints), look = r() * 8 | 0;
    const at = (t, y, o) => v3(p.x + nx * (out + o) + nz * t, y, p.z + nz * (out + o) - nx * t);
    const gap = (t, y) => { for (let o = .4; o < 9; o += .3) { const q = at(t, y, o); if (world.solid(q.x, y, q.z)) return o; } return 9; }; // clear space in front of the wall
    for (let i = 0; i < n; i++) {
      const t = (i + .5) * bw - len / 2, g = gap(t, 2.5); if (g < .9) continue;
      const N = v3(nx, 0, nz), shade = .82 + r() * .3, c = tint.map(v => v * shade), low = pick([12, 13, 13, 8, 9, 10, 11, 9, 12, 4]), up = r() < .55 ? look : pick([8, 11, 4, 0, 6]);
      for (const [k, y0, y1, cut] of [[low, .15, 3.4, 0], [up, 3.4, 5.2, .36]]) { const [A, , B] = panelUV(k), v = A[1] + (B[1] - A[1]) * cut; walls.quad(at(t - bw / 2, y0, .03), at(t + bw / 2, y0, .03), at(t + bw / 2, y1, .03), at(t - bw / 2, y1, .03), N, [[A[0], v], [B[0], v], [B[0], B[1]], [A[0], B[1]]], c, k < 8 && r() < .4 ? .4 + r() * .5 : 0); }
      const put = (o, y, d = .02) => { const q = at(t + o, y, d); return [q.x, q.y, q.z, a]; };
      if (r() < .34) pipes.push([...put(bw * .44, .15), 1, pick(['#6f7c78', '#8a6a52', '#7e8587'])]);
      if (g > 2.4 && low !== 13 && low !== 12 && r() < .5) { const o = (r() - .5) * .8, q = at(t + o, 0, .38); bins.push([...put(o, .15), 1, pick(['#2f5f4a', '#3a4a5c', '#5a5f60'])]); world.box(q.x, q.z, s % 2 ? .74 : 1.36, s % 2 ? 1.36 : .74, .15, 1.27); }
      if (i % 3 === (look % 3) % n) { // a bulkhead lamp, with its pool of light
        lamps.push([...put(0, 3.42), 1, '#ffffff']); const q = at(t, 0, Math.min(1.1, g / 2)), h = pick(['#ffb45e', '#ffb45e', '#ffd8a0', '#a8e8ff']); city.addLight(q.x, q.z, 6.5, h, .85); const e = at(t, 3.3, .4); city.glow.push([e.x, e.y, e.z, h, 1.3]);
      }
      for (let k = 0; k < 2; k++) if (g < 7 && r() < .45) { // cables across to the next building
        const y = 5.6 + r() * 7, o = (r() - .5) * 2, wide = gap(t + o, y); if (wide > 7) continue;
        const A = at(t + o, y, 0), B = at(t + o + (r() - .5) * 3, y + (r() - .5), wide), side = v3(nz, 0, -nx); let e = A;
        for (let j = 1; j <= 6; j++) { const f = A.clone().lerp(B, j / 6); f.y -= Math.sin(j / 6 * Math.PI) * .4; wires.quad(e, f, f.clone().add(v3(0, .04, 0)), e.clone().add(v3(0, .04, 0)), side, undefined, cord); e = f; }
      }
      if (p.form < 2 && (p.style === 1 || p.style === 3)) { const top = p.form ? p.pod + (p.h - p.pod) * .5 : p.h, fh = (top - p.pod) / Math.max(1, Math.round((top - p.pod) / FL)), m = Math.max(1, Math.round(len / BAY)); for (let j = 0; j < Math.min(6, (top - p.pod) / fh | 0); j++) if (r() < .3) { const q = at(((r() * m | 0) + .5) * len / m - len / 2, p.pod + j * fh + fh * (p.style === 3 ? .24 : .36), 0); units.push([q.x, q.y, q.z, a, 1, pick(['#d6d4c6', '#b5b4a8'])]); } }
    }
  }
  scene.add(...chunked(walls.geo(), wallMat, 170));
  add(bin, bins, -75); add(pipe, pipes, 90); add(lamp, lamps, 90);
  for (const m of chunked(wires.geo(), mat({ side: THREE.DoubleSide }), 90)) { m.boundingSphere = m.geometry.boundingSphere; m.layers.set(1); m.userData.far = 90; sets.push(m); scene.add(m); }
  add(unit, units, 120); add(flight, stairs, 170);
  if (ledge.p.length) { const m = ledge.mesh(mat({ defs: ['GRIT'] })); m.layers.set(1); m.userData.far = 1e9; m.geometry.computeBoundingSphere(); scene.add(m); sets.push(m); }

  return { stands, kerbs: kinds.map(k => k.list), alleys: { panels: walls.p.length / 12, bins: bins.length, pipes: pipes.length, lamps }, count: kinds.reduce((n, k) => n + k.list.length, 0) + units.length + stairs.length, sets, update(cam) {
    const on = G.uDetail.value > 0, swept = G.uEra.value < -.5; // nothing has been left lying about yet
    for (const m of sets) { const s = m.boundingSphere?.center; m.visible = (!swept || m.userData.keep) && (on || m.userData.always) && (!s || Math.hypot(s.x - cam.x, s.z - cam.z) < Math.abs(m.userData.far) + 42); }
  } };
}
