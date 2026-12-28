// Small things that make the streets look lived in: kerbside furniture, window units and fire escapes.
// Also the painted walls and lamps in the alleys between towers.
// Only the alley bins block the way. Everything here uses its own random numbers.
// Balanced and the retro modes keep just the painted walls, their lights and the bins.
import * as THREE from 'three';
import { G, GB, WARREN, chunked, mat, rgb, rng, v3 } from './core.js';
import { CLUB_BLOCKS, P, scatter } from './city.js';
import { panelUV } from './warren.js';

const W1 = [1, 1, 1], T = { uv: 1 }, steel = rgb('#7f8b90'), dark = rgb('#23292c'), FL = 3.4, BAY = 3.2;

export function buildClutter(scene, city, avoid, wallMat) {
  const { plots, world } = city, r = rng(5150), pick = a => a[r() * a.length | 0], sets = [];
  const add = (g, list, far, side = THREE.FrontSide) => { if (!list.length) return; for (const m of scatter(g.geo(), mat({ defs: ['TINT'], side }), list, 60)) { m.computeBoundingSphere(); m.layers.set(1); m.userData.far = far; sets.push(m); scene.add(m); m.userData.always = far < 0; } };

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

  return { alleys: { panels: walls.p.length / 12, bins: bins.length, pipes: pipes.length, lamps }, count: kinds.reduce((n, k) => n + k.list.length, 0) + units.length + stairs.length, sets, update(cam) {
    const on = G.uDetail.value > 0;
    for (const m of sets) { const s = m.boundingSphere?.center; m.visible = (on || m.userData.always) && (!s || Math.hypot(s.x - cam.x, s.z - cam.z) < Math.abs(m.userData.far) + 42); }
  } };
}
