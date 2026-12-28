// Small things that make the streets look lived in: kerbside furniture, window units and fire escapes.
// None of it blocks anyone, it uses its own random numbers, and Balanced and the retro modes leave it out.
import * as THREE from 'three';
import { G, GB, WARREN, mat, rgb, rng } from './core.js';
import { CLUB_BLOCKS, P, scatter } from './city.js';

const W1 = [1, 1, 1], T = { uv: 1 }, steel = rgb('#7f8b90'), dark = rgb('#23292c'), FL = 3.4, BAY = 3.2;

export function buildClutter(scene, plots, avoid) {
  const r = rng(5150), pick = a => a[r() * a.length | 0], sets = [];
  const add = (g, list, far, side = THREE.FrontSide) => { if (!list.length) return; for (const m of scatter(g.geo(), mat({ defs: ['TINT'], side }), list, 60)) { m.computeBoundingSphere(); m.layers.set(1); m.userData.far = far; sets.push(m); scene.add(m); } };

  /* ---- kerbs ---- */
  const hydrant = new GB(); hydrant.cyl(0, 0, .12, 0, .17, .17, 8, W1, 0, { uvx: 1 }).cyl(0, .12, .58, 0, .11, .11, 8, W1, 0, { uvx: 1 }).ball(0, .6, 0, .13, 8, W1, 0, .8, { uvx: 1 }).box(0, .34, 0, .36, .12, .12, W1, 0, T).box(0, .3, .1, .14, .14, .1, steel);
  const meter = new GB(); meter.cyl(0, 0, 1.05, 0, .035, .035, 6, steel).box(0, 1.05, 0, .2, .3, .13, W1, 0, T).cyl(0, 1.35, 1.42, 0, .1, .04, 8, W1, 0, { uvx: 1 }).box(0, 1.2, .067, .13, .09, .01, [.6, .9, .7], .45);
  const bags = new GB(); for (const [x, z, s] of [[0, 0, .3], [.42, .1, .26], [.16, .34, .24]]) bags.ball(x, s * .72, z, s, 8, W1, 0, .8, { uvx: 1 }).cyl(x, s * 1.4, s * 1.75, z, .03, .07, 5, W1, 0, { uvx: 1 }); bags.box(-.42, 0, .1, .42, .3, .5, rgb('#a5835a'));
  const news = new GB(); for (const s of [-1, 1]) news.box(s * .27, .14, 0, .48, .86, .42, W1, 0, T).box(s * .27, .52, .212, .36, .34, .01, [.75, .85, .88], .3).box(s * .27, 0, 0, .1, .14, .3, dark);
  const box = new GB(); box.box(0, 0, 0, 1.1, 1.35, .45, W1, 0, T).box(0, 1.35, 0, 1.18, .05, .52, W1, 0, T); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) box.box(s * .27, .95 + i * .07, .23, .36, .03, .01, dark); box.box(0, .1, .228, .015, 1.15, .01, dark).box(-.3, .35, .232, .24, .3, .01, rgb('#d8c23a')).box(.24, .55, .232, .2, .2, .01, rgb('#d8527a'));
  const planter = new GB(); planter.box(0, 0, 0, 1.5, .5, .55, W1, 0, T); for (let i = 0; i < 6; i++) planter.ball(-.55 + i * .22, .6 + (i % 2) * .08, (i % 3 - 1) * .1, .19, 6, rgb(['#4f8a3c', '#3f7434', '#6aa04a'][i % 3])); for (let i = 0; i < 5; i++) planter.ball(-.5 + i * .25, .8, .05, .045, 5, rgb(i % 2 ? '#f2d24a' : '#e86a8a'));
  const cones = new GB(); for (const [x, z] of [[-.5, 0], [.4, .2]]) cones.box(x, 0, z, .36, .04, .36, dark).cyl(x, .04, .62, z, .13, .03, 8, W1, 0, { uvx: 1 }).cyl(x, .28, .4, z, .1, .076, 8, rgb('#f0f0ea'));
  const kinds = [[hydrant, ['#c4221b', '#d9a520', '#c4221b']], [meter, ['#4a565c', '#2f5f86']], [bags, ['#1b1e20', '#22302a', '#d9d9d2']], [news, ['#0b63c8', '#e2231a', '#e8b51a', '#2f8a5a']], [box, ['#5f7a6c', '#7a8488', '#8a8270']], [planter, ['#8c8a82', '#a86a4a']], [cones, ['#ff6410']]].map(([g, c]) => ({ g, c, list: [] })), order = [0, 1, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6];
  for (let ix = -4; ix <= 4; ix++) for (let iz = -3; iz <= 3; iz++) {
    const cx = ix * P, cz = iz * P; if (Math.max(Math.abs(cx - WARREN.x), Math.abs(cz - WARREN.z)) < 90) continue;
    const club = CLUB_BLOCKS[ix + ',' + iz];
    for (let s = 0; s < 4; s++) for (const t of [-23.6, -18.2, -12.8, -7.4, -2.4, 2.4, 7.4, 12.8, 18.2, 23.6]) {
      const q = r(), k = kinds[order[r() * order.length | 0]], tint = pick(k.c), a = s * Math.PI / 2, o = k === kinds[2] || k === kinds[4] ? 29.7 : 31.1, turn = (r() - .5) * .12;
      if (q > .5 || (club && Math.abs(t) < 14)) continue;
      const x = cx + Math.sin(a) * o + Math.cos(a) * t, z = cz + Math.cos(a) * o - Math.sin(a) * t;
      if (avoid.some(([u, v]) => Math.hypot(u - x, v - z) < 4)) continue;
      k.list.push([x, .15, z, a + turn, 1, tint]);
    }
  }
  for (const k of kinds) add(k.g, k.list, 75);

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
  add(unit, units, 120); add(flight, stairs, 170);
  if (ledge.p.length) { const m = ledge.mesh(mat({ defs: ['GRIT'] })); m.layers.set(1); m.userData.far = 1e9; m.geometry.computeBoundingSphere(); scene.add(m); sets.push(m); }

  return { count: kinds.reduce((n, k) => n + k.list.length, 0) + units.length + stairs.length, sets, update(cam) {
    const on = G.uDetail.value > 0;
    for (const m of sets) { const s = m.boundingSphere?.center; m.visible = on && (!s || Math.hypot(s.x - cam.x, s.z - cam.z) < m.userData.far + 42); }
  } };
}
