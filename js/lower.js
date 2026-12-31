// The lower Warren: eight storeys below the street, down to the floor of B1. Four double-height streets follow the main
// alleys above and end in a market hall, open from top to bottom, that fills the south-west block of the tunnels.
// It is carved out of the same 4 m by 3 m cells as the towers. The stairs and lifts run straight on from above, so nothing
// has to load on the way down: the city and B1 swap places out of sight, halfway down a shaft (see cross() in main.js).
import * as THREE from 'three';
import { G, GB, UNDER, col, glows, rgb, rng, v3 } from './core.js';
import { crowd } from './people.js';
import { scatter } from './city.js';
import { cv, tex } from './textures.js';
import { DECAL, paste } from './aerials.js';
import { post, signStuff } from './waysigns.js';
import { markMat, tagAlleys } from './goonmark.js';

const DEEP = 8, NI = 38, K0 = -3, NK = 40; // storeys, columns, first row and rows of the grid
export const HALL = { x0: -289, x1: -215, z0: 131, z1: 205 }; // the block of B1 it replaces
// Doorways between the hall, the two lower streets and the tunnels: middle, half width, and which way they face.
export const DOORS = [
  { x: -289, z: 168, w: 8, ew: true }, { x: -289, z: 194, w: 4, ew: true }, { x: -215, z: 168, w: 8, ew: true },
  { x: -252, z: 205, w: 8 }, { x: -278, z: 205, w: 4 }, { x: -300, z: 194, w: 4, ew: true }, { x: -278, z: 216, w: 4 }
];
const DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0]];

export function buildLower(scene, city, ctx) {
  const { stairs, lifts, X0, Z0, G0, C, F, hits, hit, flights, wire, wideUV, tallUV, NEON, wallMat, signMat, solidMat, fittings, bands, relics } = ctx;
  const r = rng(2047), pick = a => a[r() * a.length | 0], level = j => G0 + j * F, cx = i => X0 + (i + .5) * C, cz = k => Z0 + (k + .5) * C;
  const cells = new Map(), id = (i, k, j) => (i + 1) + (k - K0) * 50 + (j + DEEP) * 5000;
  const STREET = 1, VOID = 2, SHAFT = 3, SHOP = 4, ROOM = 5; // ROOM: empty here, js/cash.js fills it
  const kind = (i, k, j) => cells.get(id(i, k, j)) || 0;
  const carve = (i0, i1, k0, k1, j0, j1, what = STREET) => { for (let i = i0; i <= i1; i++) for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) cells.set(id(i, k, j), what); };

  /* ---------- plan ---------- */
  for (const j of [-8, -6, -4, -2]) { // the pinwheel of main alleys again, one below the other
    const west = j === -8 ? 15 : j === -6 ? 13 : 21;
    carve(0, west, 13, 13, j, j + 1); carve(13, 13, 13, 34, j, j + 1); carve(13, 34, 21, 21, j, j + 1);
    if (j > -5) { carve(21, 21, 0, 21, j, j + 1); carve(22, 22, 6, 7, j, j + 1); }
  }
  carve(21, 21, 19, 21, -8, -7); // out into the south tunnel
  carve(23, 32, 2, 11, -8, -1); carve(24, 31, 3, 10, -8, -1, VOID); // galleries round the open middle
  carve(19, 22, 6, 7, -8, -7); carve(33, 36, 6, 7, -8, -7); carve(27, 28, 12, 15, -8, -7); carve(21, 21, 8, 15, -8, -7); carve(19, 20, 13, 13, -8, -7);
  const wells = [...stairs, { i: 28, k: 2, s: -1, hall: true }]; // one more stair inside the hall
  for (const { i, k, s } of wells) carve(i, i, Math.min(k + s, k + 2 * s), Math.max(k + s, k + 2 * s), -DEEP, -1, SHAFT);
  for (const l of lifts) carve(l.i, l.i, l.k, l.k, -DEEP, -1, SHAFT);
  // Sides left open where a street runs into a tunnel: cell and direction.
  const exits = new Set(), exit = (i, k, d) => { for (const j of [-8, -7]) exits.add([i, k, j, d].join()); };
  exit(15, 13, 1); exit(19, 13, 3); exit(19, 6, 3); exit(19, 7, 3); exit(36, 6, 1); exit(36, 7, 1); exit(27, 15, 0); exit(28, 15, 0); exit(21, 15, 0); exit(21, 19, 2);
  // Shops hollowed out of the street walls, one storey high.
  const shops = [];
  for (const j of [-8, -6, -4, -2]) for (let i = 0; i < NI; i++) for (let k = -1; k < 35; k++) {
    if (kind(i, k, j) !== STREET) continue;
    DIRS.forEach(([dx, dz], a) => {
      const p = i + dx, q = k + dz, inHall = i > 22 && i < 33 && k > 1 && k < 12;
      if (r() > (inHall ? .62 : .26) || kind(p, q, j) || p < 0 || p >= NI || q < K0 + 1) return;
      if (kind(p + dx, q + dz, j) || kind(p + dz, q + dx, j) || kind(p - dz, q - dx, j) || kind(p, q, j + 1) || (j > -8 && kind(p, q, j - 1)) || tunnel(p + dx, q + dz, j) || tunnel(p + dz, q + dx, j) || tunnel(p - dz, q - dx, j)) return;
      if ([...exits].some(e => { const [ei, ek, ej] = e.split(','); return +ej === j && Math.abs(ei - p) < 2 && Math.abs(ek - q) < 2; })) return;
      cells.set(id(p, q, j), SHOP); shops.push({ i: p, k: q, j, a: (a + 2) % 4, dx: -dx, dz: -dz });
    });
  }
  // The club of the Goons, in the solid ground south of the lowest street: six by six cells and a way in.
  carve(16, 21, 23, 28, -8, -7, ROOM); carve(18, 18, 22, 22, -8, -8, ROOM); for (let n = shops.length; n--;) if (shops[n].j === -8 && shops[n].k === 22 && Math.abs(shops[n].i - 18) < 2) { cells.delete(id(shops[n].i, 22, -8)); shops.splice(n, 1); }
  const club = { x: X0 + 19 * C, y: level(-8), z: Z0 + 26 * C, dx: cx(18) - X0 - 19 * C, out: 16, gap: 2.4, high: 2.6 };
  // The tunnels of B1 take up everything else north and east of its outer walls, up to its ceiling.
  function tunnel(i, k, j) { const x = cx(i), z = cz(k); return j < -4 && x > -300 && z < 216 && !(x > HALL.x0 && x < HALL.x1 && z > HALL.z0 && z < HALL.z1); }

  /* ---------- colliders ---------- */
  const near = (i, k, j) => { if (kind(i, k, j) || tunnel(i, k, j)) return false; if (kind(i, k, j + 1) || kind(i, k, j - 1)) return true; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (kind(i + a, k + b, j)) return true; return false; };
  const layer = j => { let s = ''; for (let k = K0; k < K0 + NK; k++) for (let i = -1; i < NI + 1; i++) s += +near(i, k, j); return s; }, WI = NI + 2;
  for (let j = -DEEP; j < 0;) {
    const s = layer(j); let e = j + 1; while (e < 0 && layer(e) === s) e++;
    const free = [...s].map(Number);
    for (let b = 0; b < NK; b++) for (let a = 0; a < WI; a++) {
      if (!free[b * WI + a]) continue;
      let a1 = a, b1 = b; while (a1 + 1 < WI && free[b * WI + a1 + 1]) a1++;
      while (b1 + 1 < NK && free.slice((b1 + 1) * WI + a, (b1 + 1) * WI + a1 + 1).every(Boolean)) b1++;
      for (let q = b; q <= b1; q++) for (let p = a; p <= a1; p++) free[q * WI + p] = 0;
      const i0 = a - 1, i1 = a1 - 1, k0 = b + K0, k1 = b1 + K0;
      const buried = (di, dk) => { for (let i = i0; i <= i1; i++) for (let k = k0; k <= k1; k++) if ((di > 0 ? i === i1 : di < 0 ? i === i0 : true) && (dk > 0 ? k === k1 : dk < 0 ? k === k0 : true) && (kind(i + di, k + dk, j) || tunnel(i + di, k + dk, j))) return false; return true; };
      hit(X0 + (i0 + i1 + 1) * C / 2, Z0 + (k0 + k1 + 1) * C / 2, (i1 - i0 + 1) * C, (k1 - k0 + 1) * C, level(j), j < 0 && e === 0 ? G0 - .001 : level(e), { e: buried(1, 0), w: buried(-1, 0), s: buried(0, 1), n: buried(0, -1) });
    }
    j = e;
  }
  // Pavement overhead, with a way through at each stair and lift. The hall's own stair stops short of it.
  const roofY = [-.35, G0], ROOF = roofY[1] - roofY[0], holes = [];
  const lid = (x0, x1, z0, z1) => { hit((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, roofY[0], roofY[1]); K.box((x0 + x1) / 2, roofY[0], (z0 + z1) / 2, x1 - x0, ROOF - .03, z1 - z0, slabC, 0, { skip: 'Bt' }); };
  const W = new GB(), K = new GB(), S = new GB(), slabC = rgb('#4a4d46'), grime = rgb('#6f6d62'), dark = rgb('#2b2f2c'), steel = rgb('#7e8a86'), rust = rgb('#6e4630'), wood = rgb('#7a5a3c');
  for (let i = 0; i < NI; i++) for (let k = K0; k < K0 + NK; k++) { const q = kind(i, k, -1); if (q && q !== SHAFT) lid(X0 + i * C, X0 + (i + 1) * C, Z0 + k * C, Z0 + (k + 1) * C); }
  for (const { i, k, s, hall } of wells) {
    const x = X0 + i * C, edge = Z0 + (s > 0 ? k + 1 : k) * C, strip = (u0, u1, a, b) => lid(x + u0, x + u1, Math.min(edge + s * a, edge + s * b), Math.max(edge + s * a, edge + s * b));
    if (hall) { strip(0, 4, 0, 8); continue; }
    strip(0, 4, 0, 2); strip(0, 2, 2, 6); strip(0, 4, 6, 8);
    holes.push([x + 2, Math.min(edge + s * 2, edge + s * 6), x + 4, Math.max(edge + s * 2, edge + s * 6)]);
  }
  for (const l of lifts) holes.push([X0 + l.i * C, Z0 + l.k * C, X0 + (l.i + 1) * C, Z0 + (l.k + 1) * C]);
  city.world.holes.push(...holes); holes.forEach((h, i) => G.uHoles.value[i].set(...h));

  /* ---------- lamps ---------- */
  const lamps = [], lamp = (x, y, z, rad, c, a = 1) => lamps.push([x, y, z, rad, c, a]), tubes = [], glow = [];

  /* ---------- walls, floors and ceilings ---------- */
  const { panelUV } = ctx, cages = [], acs = [], dry = [], TINT = ['#b9b2a2', '#a7b0a4', '#c0a894', '#9aa7ab', '#b3a08c', '#8f9c96'];
  const old = rng(7331), any = a => a[old() * a.length | 0], stuck = new GB(), papers = [], junk = { dish: [], yagi: [], meters: [], loom: [], weeds: [], bags: [], heap: [], dangle: [] };
  const hall = (i, k) => i > 22 && i < 33 && k > 1 && k < 12;
  for (const [key, what] of cells) {
    if (what === ROOM) continue;
    const n = key, j = Math.floor(n / 5000) - DEEP, k = Math.floor(n % 5000 / 50) + K0, i = n % 5000 % 50 - 1, x = cx(i), z = cz(k), y = level(j), base = j % 2 === 0;
    DIRS.forEach(([dx, dz], a) => {
      if (kind(i + dx, k + dz, j) || exits.has([i, k, j, a].join())) return;
      const px = x + dx * 2, pz = z + dz * 2, tx = -dz, tz = dx, big = hall(i, k), q = r(), tint = rgb(TINT[((i + dx) * 3 + (k + dz) * 5 + (j >> 1) * 7 + 200) % 6]), c = (f => tint.map(v => v * f))(.7 + r() * .34);
      const shut = what === SHAFT || what === SHOP, m = what === SHOP ? 14 + (r() * 2 | 0) : shut ? 8 + (r() * 4 | 0) : base ? pick([12, 13, 13, 8, 9, 10, 11, 13]) : q < .2 ? 8 + (r() * 4 | 0) : r() * 8 | 0;
      const lit = what === SHOP ? .85 : m < 8 && r() < .62 ? .4 + r() * .6 : 0, p = (s, yy) => v3(px + tx * s * 2, yy, pz + tz * s * 2);
      W.quad(p(-1, y), p(1, y), p(1, y + F), p(-1, y + F), v3(-dx, 0, -dz), panelUV(m), c, lit);
      if (shut) return;
      const face = Math.atan2(-dx, -dz), at = (s, yy, o) => [px + tx * s - dx * o, yy, pz + tz * s - dz * o, face];
      {
        const e = (old() - .5) * 2.4, on = (s, yy, o) => at(s, yy, o), q = old();
        if (!base && q < (big ? .3 : .16)) junk.dish.push([...on(e, y + .8 + old() * .8, 0), big ? .9 + old() * .7 : .7 + old() * .3, any(relics.OFFWHITE)]);
        else if (!base && q < (big ? .4 : .2)) junk.yagi.push([...on(e, y + .8, 0), .7 + old() * .3]);
        if (old() < (base ? .28 : .14)) junk.loom.push([...on(0, y + 2.5 + old() * .3, 0), 1, any(['#6b7470', '#8c7a5e', '#59646a'])]);
        if (old() < .1) junk.weeds.push([...on(e, y + (old() < .4 ? .06 : 2.8), 0), .8 + old() * .8]);
        if (base) { if (old() < .15) junk.meters.push([...on(e * .4, y, 0), 1, any(['#8f958c', '#a39a82', '#76827e'])]); if (old() < .13) (old() < .7 ? junk.bags : junk.heap).push([...on(e * .5, y, 0), .7 + old() * .2, any(['#8a8f86', '#5d5448', '#3c4042'])]); }
        const paper = (kind, w, h, yy, o = .012 + old() * .012) => { const [X, Y, Z, R] = on(e * .7, yy, o), f = .66 + old() * .4; paste(stuck, X, Y, Z, R, w, h, any(DECAL[kind]), [f, f, f]); if (kind !== 'leak') papers.push([X, Y, Z, w * .4]); };
        if (old() < .15) paper('hole', 1.3 + old() * 1.3, 1.1 + old(), y + .8 + old() * 1.2); if (old() < .24) paper('leak', 1.2 + old() * 1.8, 2.2, y + 1.88, .03);
        if (base) { if (old() < .3) paper('bills', 1.3, 1.3, y + 1.45); if (old() < .2) paper('poster', .95, .95, y + 1.6); if (old() < .2) paper('tag', 1.8, 1.5, y + 1.35); if (old() < .06) paper('plate', .6, .6, y + 1.9); }
      }
      if (!base && m < 8) { if (big && r() < .5) cages.push([...at((r() - .5) * 1.1, y + .35, 0), 1, pick(['#8a8f86', '#6f7c78', '#93806a'])]); else if (r() < .5) acs.push([...at((r() - .5) * 2.4, y + .3 + r() * .3, 0), 1, pick(['#d8d6c8', '#b9b8aa', '#c9c2ac'])]); }
      if (!base && r() < .16) dry.push([...at((r() - .5) * 2, y + 2.2, 0), .9, pick(['#d9d4c4', '#c9574a', '#5f8fa8', '#d9b84a', '#7a9a72'])]);
      if (base && r() < .16) { const e = r() < .5 ? 1.3 : -1.3, n2 = r() * 16 | 0, sx = px + tx * e - dx * .62, sz = pz + tz * e - dz * .62; for (const f of [0, 1]) S.at(sx, y + 2.9, sz, face + Math.PI / 2 + f * Math.PI).quad(v3(-.5, 0, .05), v3(.5, 0, .05), v3(.5, 2.2, .05), v3(-.5, 2.2, .05), v3(0, 0, 1), tallUV(n2), [1, 1, 1], 1).home(); lamp(sx, y, sz, 6, NEON[n2 % 8], .6); }
    });
    const under = kind(i, k, j - 1), above = kind(i, k, j + 1);
    if (what === SHAFT) { if (j === -DEEP) K.flat(x, y, z, 4, 4, grime); continue; }
    if (!under) { K.flat(x, y, z, 4, 4, grime.map(v => v * (.7 + r() * .25))); if (tunnel(i, k, j - 1)) hit(x, z, 4, 4, y - .35, y); } // over the tunnels there is only a slab
    else if (base && what === STREET) { // a street over a street
      K.box(x, y - .35, z, 4, .35, 4, grime.map(v => v * (.72 + r() * .2)), 0, { skip: 'B' }); hit(x, z, 4, 4, y - .35, y);
    }
    if (!above && j < -1) K.quad(v3(x - 2, y + F, z - 2), v3(x + 2, y + F, z - 2), v3(x + 2, y + F, z + 2), v3(x - 2, y + F, z + 2), v3(0, -1, 0), undefined, what === SHOP ? steel : dark);
    // Tubes under every ceiling, and a few that have gone out.
    if (what === STREET && !base && !above && old() < .3) junk.dangle.push([x, y + F - .02, z, old() < .5 ? 0 : Math.PI / 2, .5 + old() * .3]);
    if (what === STREET && !base && (i + k) % 2 === 0) { const e = r() < .86; if (e) tubes.push([x, y + F - .5, z, (i + k) % 4 ? 0 : Math.PI / 2]); lamp(x, y, z, 8, r() < .6 ? '#c8ffd8' : '#ffc88a', e ? .62 : .14); }
  }

  /* ---------- stairs ---------- */
  for (const { i, k, s, hall: inside } of wells) {
    const x = X0 + i * C, edge = Z0 + (s > 0 ? k + 1 : k) * C;
    flights(K, tubes, x, edge, s, -DEEP, inside ? -2 : 0, hit);
    for (const j of [-8, -6, -4, -2]) {
      S.at(x + 2, level(j) + 2.5, edge - s * .06, s > 0 ? Math.PI : 0).quad(v3(-1.5, 0, 0), v3(1.5, 0, 0), v3(1.5, .7, 0), v3(-1.5, .7, 0), v3(0, 0, 1), wideUV(inside ? 9 : 10), [1, 1, 1], .95).home();
      lamp(x + 2, level(j), edge + s * 3.5, 7, '#c8ffd8', .8);
    }
  }

  /* ---------- shops ---------- */
  const cooks = [];
  const goods = (x, y, z) => { for (let n = 0; n < 4; n++) K.box(x + (r() - .5) * 2, y, z + (r() - .5) * .3, .16 + r() * .2, .1 + r() * .22, .2, rgb(pick(['#c9382c', '#d9a52a', '#4f8f5a', '#e8dcc0', '#2f7fae']))); };
  for (const s of shops) {
    const x = cx(s.i), z = cz(s.k), y = level(s.j), ry = Math.atan2(s.dx, s.dz), n = pick([1, 2, 5, 7, 12, 12, 13, 13, 14, 15]), warm = pick(['#ffc070', '#ffd8a0', '#d8ffe0']);
    K.at(x, y, z, ry).box(.5, 0, 1.35, 2.7, .95, .55, pick([wood, steel, rgb('#8c3a2c')])).box(.5, .95, 1.35, 2.8, .05, .65, rgb('#c9c4b2')).home();
    const c = v3(x + s.dx * 1.35 + Math.cos(ry) * .5, 0, z + s.dz * 1.35 - Math.sin(ry) * .5); hit(c.x, c.z, s.dx ? .55 : 2.7, s.dx ? 2.7 : .55, y, y + 1);
    S.at(x + s.dx * 2.12, y + F - .55, z + s.dz * 2.12, ry).quad(v3(-1.9, 0, 0), v3(1.9, 0, 0), v3(1.9, .95, 0), v3(-1.9, .95, 0), v3(0, 0, 1), wideUV(n), [1, 1, 1], .95).home();
    K.at(x + s.dx * 2, y + F - .6, z + s.dz * 2, ry).box(0, -.12, .5, 3.9, .06, 1, rgb(pick(['#a83a2c', '#2f6a5a', '#b88a2c', '#3f5f86']))).home();
    lamp(x + s.dx * 2.4, y, z + s.dz * 2.4, 7.5, warm, .95); cooks.push([x + s.dx * .4, y, z + s.dz * .4, ry]);
  }

  /* ---------- the hall ---------- */
  const mx = (HALL.x0 + HALL.x1) / 2, mz = (HALL.z0 + HALL.z1) / 2, H = 16, floor = level(-DEEP), seats = [];
  const seat = (x, z, a, open = true) => seats.push([x, floor + .47, z, a, 0, { open }]);
  for (const j of [-6, -4, -2]) for (const [dx, dz] of DIRS) { // rails and pillars round each gallery
    const y = level(j); for (const h of [.55, 1.05]) K.box(mx + dx * (H + .08), y + h, mz + dz * (H + .08), dx ? .06 : 32, .06, dx ? 32 : .06, rust);
    for (let n = -8; n <= 8; n++) K.box(mx + dx * (H + .08) + dz * n * 2, y, mz + dz * (H + .08) + dx * n * 2, .06, 1.1, .06, rust);
    hit(mx + dx * (H + .1), mz + dz * (H + .1), dx ? .1 : 32, dx ? 32 : .1, y, y + 1.05);
  }
  for (const [dx, dz] of DIRS) for (const n of [-16, -8, 8, 16]) { if (dz && Math.abs(n) === 16) continue; const x = mx + dx * (H + .5) + dz * n, z = mz + dz * (H + .5) + dx * n; K.box(x, floor, z, .55, 21.4, .55, rgb('#6f7168')); hit(x, z, .55, .55, floor, G0); }
  const stall = (x, z, a, n) => {
    const s = Math.cos(a), cloth = rgb(pick(['#b03a2c', '#2f6f5e', '#c08f2c', '#38608f', '#8f3a6a'])), P = (u, w) => [x + u * s, z + w * s]; // a is 0 or 180 degrees
    K.at(x, floor, z, a).box(0, 0, 1, 3.6, .95, .6, pick([wood, steel, rgb('#5f7a72')])).box(0, .95, 1, 3.8, .05, .75, rgb('#cfcaba')).box(0, 0, -1.1, 3.6, 1.1, .5, steel);
    for (const u of [-1.8, 1.8]) for (const w of [-1.3, 1.3]) K.box(u, 0, w, .08, 2.7, .08, dark);
    K.quad(v3(-2.1, 2.55, 2), v3(2.1, 2.55, 2), v3(2.1, 2.95, -1.5), v3(-2.1, 2.95, -1.5), v3(0, 1, .1), undefined, cloth);
    for (const u of [-1.1, .1, 1]) { K.cyl(u, 1.1, 1.45, -1.1, .22, .24, 9, steel); K.cyl(u, 1.45, 1.47, -1.1, .2, .2, 9, [1, .8, .5], .5); }
    goods(-1, 1, 1); goods(1, 1, .95); K.box(0, 2.35, .4, 1.2, .06, .1, [1, .9, .7], 1.2).home();
    S.at(x, floor + 2.45, z, a).quad(v3(-1.8, 0, 2.02), v3(1.8, 0, 2.02), v3(1.8, .8, 2.02), v3(-1.8, .8, 2.02), v3(0, 0, 1), wideUV(n), [1, 1, 1], 1).home();
    const [bx, bz] = P(0, 1); hit(bx, bz, 3.6, .6, floor, floor + 1); { const [ax, az] = P(0, -1.1); hit(ax, az, 3.6, .5, floor, floor + 1.1); }
    for (const u of [-1.3, 0, 1.3]) { const [ax, az] = P(u, 1.95); stool(ax, az); seat(ax, az, a + Math.PI); }
    cooks.push([...(([q, w]) => [q, floor, w])(P(.4, 0)), a]); lamp(x, floor, z + 1.4 * s, 9, '#ffc27a', 1); glow.push([x, floor + 2.3, z + 1.2 * s, '#ffb865', 3]);
  };
  const stool = (x, z) => { K.at(x, floor, z).cyl(0, .4, .46, 0, .2, .2, 9, rgb(pick(['#c9382c', '#2f7fae', '#d9a52a', '#3f8f5a']))).cyl(0, 0, .4, 0, .05, .12, 6, dark).home(); };
  [[-11.5, 12], [-5.8, 13], [5.8, 14], [11.5, 15]].forEach(([x, n], q) => { stall(mx + x, mz - 11, 0, n); stall(mx + x, mz + 11, Math.PI, [7, 15, 12, 1][q]); });
  for (const [x, z] of [[-12, -4.6], [-7, -4.2], [7, -4.6], [12.4, -4.2], [-12.4, 4.4], [-7, 4.8], [7, 4.2], [12, 4.8]]) { // folding tables
    K.at(mx + x, floor, mz + z).cyl(0, .72, .77, 0, .62, .62, 14, rgb(pick(['#d8d2c0', '#c94a3a', '#5f9a8a']))).cyl(0, 0, .72, 0, .05, .28, 7, steel).home(); hit(mx + x, mz + z, .8, .8, floor, floor + .75);
    for (let e = 0; e < 3; e++) { const a = e * 2.09 + x, sx = mx + x + Math.sin(a) * 1.1, sz = mz + z + Math.cos(a) * 1.1; stool(sx, sz); seat(sx, sz, a + Math.PI, false); }
  }
  // Strings of lanterns, washing lines and long signs hang down the middle.
  for (let n = 0; n < 9; n++) {
    const across = n % 2, y = level(-2) - 1 - (n * 5 % 14), o = -13 + n * 3.25, a = across ? v3(mx - H, y, mz + o) : v3(mx + o, y, mz - H), b = across ? v3(mx + H, y + .6, mz + o) : v3(mx + o, y + .6, mz + H);
    wire2(a, b, 2); for (let e = 1; e < 8; e++) { const t = e / 8, p = a.clone().lerp(b, t), hue = e % 3 ? [1, .24, .1] : [1, .72, .28]; p.y -= Math.sin(t * Math.PI) * 2 + .3; K.ball(p.x, p.y, p.z, .27, 8, hue, 1.05, 1.15); if (e % 2) glow.push([p.x, p.y, p.z, e % 3 ? '#ff4a2a' : '#ffb04a', 1.8]); }
  }
  function wire2(a, b, sag) { let p = a; for (let n = 1; n <= 10; n++) { const t = n / 10, q = a.clone().lerp(b, t); q.y -= Math.sin(t * Math.PI) * sag; K.quad(p, q, q.clone().add(v3(0, .05, 0)), p.clone().add(v3(0, .05, 0)), v3(b.z - a.z, 0, a.x - b.x).normalize(), undefined, [.05, .06, .055]); p = q; } }
  DIRS.forEach(([dx, dz], a) => { for (const n of [-10, -3.3, 3.3, 10]) { const y = level(pick([-6, -5, -4])) + .4, x = mx + dx * (H - .1) + dz * n, z = mz + dz * (H - .1) + dx * n, q = r() * 16 | 0, turn = Math.atan2(-dx, -dz); for (const f of [0, 1]) S.at(x, y, z, turn + f * Math.PI).quad(v3(-.75, 0, .05), v3(.75, 0, .05), v3(.75, 4.9, .05), v3(-.75, 4.9, .05), v3(0, 0, 1), tallUV(q), [1, 1, 1], 1).home(); lamp(x - dx * 2, y, z - dz * 2, 9, NEON[q % 8], .7); } });
  for (const j of [-8, -6, -4, -2]) lamp(mx, level(j), mz, 26, j === -8 ? '#ffc890' : '#ff9a5a', .5);
  // Boards over the doorways, readable from both sides.
  for (const d of DOORS) { const turn = d.ew ? Math.PI / 2 : 0, w = Math.min(2.6, d.w / 2 - .1); for (const f of [0, 1]) { const out = (f ? -1 : 1) * (d.x === -300 || d.z === 216 ? 1.08 : .6); S.at(d.x + (d.ew ? out : 0), floor + 4.4, d.z + (d.ew ? 0 : out), turn + f * Math.PI).quad(v3(-w, 0, 0), v3(w, 0, 0), v3(w, w * .5, 0), v3(-w, w * .5, 0), v3(0, 0, 1), wideUV(inward(d, f) ? 9 : 11), [1, 1, 1], 1).home(); } lamp(d.x, floor, d.z, 10, '#ffb870', .8); }
  function inward(d, f) { // does this side of the board face the tunnels?
    const s = f ? -1 : 1; return d.x === -289 ? s < 0 : d.x === -215 ? s > 0 : d.x === -300 ? s > 0 : d.z === 205 ? s > 0 : s < 0; }
  // Junk along the street walls.
  for (const [n, what] of cells) {
    if (what !== STREET || r() > .3) continue; const j = Math.floor(n / 5000) - DEEP, k = Math.floor(n % 5000 / 50) + K0, i = n % 5000 % 50 - 1; if (j % 2) continue;
    const a = DIRS.findIndex(([dx, dz]) => !kind(i + dx, k + dz, j) && !exits.has([i, k, j, DIRS.findIndex(q => q[0] === dx && q[1] === dz)].join())); if (a < 0) continue;
    const [dx, dz] = DIRS[a], e = (r() - .5) * 2.4, x = cx(i) + dx * 1.72 + dz * e, z = cz(k) + dz * 1.72 + dx * e; K.at(x, level(j), z, r() * .4 + (dx ? Math.PI / 2 : 0));
    if (r() < .6) for (let q = 0, y = 0; q < 1 + (r() * 4 | 0); q++, y += .31) K.box((r() - .5) * .1, y, 0, .55, .3, .42, rgb(pick(['#8c5a34', '#3f6f8c', '#a83f34', '#6a7a4a', '#b99a5a']))); else K.box(0, 0, 0, .7, .9 + r() * .5, .4, rgb(pick(['#5c6a66', '#6f5a48', '#4a5a6a']))); K.home();
  }

  /* ---------- notices that know the way to the lifts and the stairs up: see js/waysigns.js ---------- */
  const notices = new GB(), posts = [], luck = rng(5311);
  for (const j of [-8, -6, -4, -2]) {
    const list = []; for (const [n, what] of cells) if (Math.floor(n / 5000) - DEEP === j && (what === STREET || (what === VOID && j === -8))) list.push([n % 5000 % 50 - 1, Math.floor(n % 5000 / 50) + K0]);
    const on = new Set(list.map(c => c.join())), open = (i, k) => on.has(i + ',' + k), taken = junk.meters.filter(m => Math.abs(m[1] - level(j)) < 1).map(m => [m[0], m[1], m[2], .45]); if (j === -8) for (const d of DOORS) taken.push([d.x, level(j), d.z, d.w + .3]); // their frames stand out from the wall
    const wall = (i, k, dx, dz) => !kind(i + dx, k + dz, j) && !exits.has([i, k, j, DIRS.findIndex(q => q[0] === dx && q[1] === dz)].join());
    posts.push(...post(notices, { cells: list, open, wall, xz: (i, k) => [cx(i), cz(k)], y: level(j), busy: taken, papers, r: luck, goals: [lifts.map(l => [l.i + l.dx, l.k + l.dz]), stairs.map(s => [s.i, s.k])] }));
  }

  /* ---------- and the mark of the Goons: see js/goonmark.js ---------- */
  const marks = new GB(), paint = rng(1312), tagged = []; lamp(club.x + club.dx, club.y, club.z - club.out - 1.5, 9, '#ff7a3c', 1);
  for (const j of [-8, -6, -4, -2]) {
    const list = []; for (const [n, what] of cells) if (Math.floor(n / 5000) - DEEP === j && what === STREET) list.push([n % 5000 % 50 - 1, Math.floor(n % 5000 / 50) + K0]);
    const taken = [...junk.meters, ...junk.bags, ...junk.heap].filter(m => Math.abs(m[1] - level(j)) < 1).map(m => [m[0], m[1], m[2], .45]); for (const p of posts) taken.push([p.x, level(j), p.z, Math.abs(p.y - level(j)) < 3 ? .5 : -9]); if (j === -8) { for (const d of DOORS) taken.push([d.x, level(j), d.z, d.w + .3]); taken.push([club.x + club.dx, club.y, club.z - club.out, 3]); }
    tagged.push(...tagAlleys(marks, { cells: list, wall: (i, k, dx, dz) => !kind(i + dx, k + dz, j) && !exits.has([i, k, j, DIRS.findIndex(q => q[0] === dx && q[1] === dz)].join()), xz: (i, k) => [cx(i), cz(k)], y: level(j), busy: taken, papers, r: paint, often: j === -8 ? .5 : .24, apart: j === -8 ? 8 : 11 }));
  }

  /* ---------- people ---------- */
  const lanes = []; for (const j of [-8, -4, -2, -6]) { const y = level(j), a = (x, z, dx, dz, len) => lanes.push({ x, y, z, dx, dz, len });
    a(cx(0), cz(13), 1, 0, (j === -8 ? 15 : j === -6 ? 13 : 20) * C); a(cx(13), cz(14), 0, 1, 20 * C); a(cx(14), cz(21), 1, 0, 20 * C); a(cx(23), cz(2), 1, 0, 9 * C); a(cx(23), cz(11), 1, 0, 9 * C); a(cx(23), cz(2), 0, 1, 9 * C); a(cx(32), cz(2), 0, 1, 9 * C); if (j > -5) a(cx(21), cz(0), 0, 1, 20 * C); }
  lanes.push({ x: cx(24), y: floor, z: mz - 1.5, dx: 1, dz: 0, len: 28 }, { x: cx(24), y: floor, z: mz + 1.5, dx: 1, dz: 0, len: 28 });
  const stands = cooks.slice(0, 60), loiter = 26, WALK = 58, folk = crowd(WALK + loiter + stands.length, { seed: 31, style: 'warren' }), ia = folk.userData.iA, o = new THREE.Object3D(), walkers = [];
  const put = (n, x, y, z, a, st) => { o.position.set(x, y, z); o.rotation.y = a; o.updateMatrix(); folk.setMatrixAt(n, o.matrix); ia.setY(n, st); };
  for (let n = 0; n < WALK; n++) { const l = n < 12 ? lanes[lanes.length - 1 - n % 2] : lanes[n % lanes.length]; walkers.push({ l, s: r() * l.len, v: (r() < .5 ? 1 : -1) * (.8 + r() * .5), side: (r() - .5) * 1.6, ph: r() * 6 }); ia.setY(n, 0); }
  for (let n = 0; n < loiter; n++) { const l = pick(lanes), q = r() * l.len, e = r() < .5 ? 1.3 : -1.3; put(WALK + n, l.x + l.dx * q + l.dz * e, l.y, l.z + l.dz * q + l.dx * e, Math.atan2(-l.dz * e, -l.dx * e) + (r() - .5), 4); }
  stands.forEach((s, n) => put(WALK + loiter + n, ...s, 4));

  /* ---------- light map ---------- */
  function lightmap() {
    const Z = 1024, T = Z / 2, k = T / UNDER.size, [c, x] = cv(Z, Z); x.fillStyle = '#000'; x.fillRect(0, 0, Z, Z); x.globalCompositeOperation = 'lighter';
    for (const [a, y, b, rad, h, i] of lamps) {
      const d = Math.max(0, Math.min(3, Math.floor((UNDER.top - y - .5) / UNDER.deck))), X = (a - UNDER.x) * k + (d % 2) * T, Y = (b - UNDER.z) * k + (d >> 1) * T, q = rad * k, g = x.createRadialGradient(X, Y, 0, X, Y, q), t = col(h), s = v => `rgba(${t.r * 255 | 0},${t.g * 255 | 0},${t.b * 255 | 0},${v * i * .5})`;
      g.addColorStop(0, s(1)); g.addColorStop(.35, s(.55)); g.addColorStop(.7, s(.15)); g.addColorStop(1, s(0)); x.save(); x.beginPath(); x.rect((d % 2) * T, (d >> 1) * T, T, T); x.clip(); x.fillStyle = g; x.fillRect(X - q, Y - q, q * 2, q * 2); x.restore();
    }
    const t = tex(c); t.flipY = false; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; G.uUnder.value = t;
  }

  /* ---------- meshes ---------- */
  const group = new THREE.Group(), detail = [], ghost = new THREE.Group(); let cars = [], home = null;
  function finish(lifts) {
    cars = lifts; lightmap();
    const { cage, ac, wash, tube, plain, cloth } = fittings;
    for (const [geo, m, list] of [[cage, plain, cages], [ac, plain, acs], [wash, cloth, dry], [tube, plain, tubes], ...Object.keys(junk).map(n => [relics.kit[n], n === 'meters' || n === 'heap' ? plain : cloth, junk[n]])]) for (const band of bands(list)) for (const q of scatter(geo.geo(), m, band, 40)) { q.computeBoundingSphere(); detail.push(q); group.add(q); }
    group.add(stuck.mesh(relics.scrapMat), W.mesh(wallMat), K.mesh(solidMat), S.mesh(signMat), notices.mesh(signStuff()), marks.mesh(markMat()), folk, glows(glow));
    for (const l of lifts) group.add(l.group);
    group.traverse(q => q.layers.set(1)); // never in the street's reflections
    for (const c of hits) if (c.y1 > -9) city.world.add(c); // the shafts, as far as the city needs them
  }
  // In B1 the towers above are only ever seen up a stair or a lift shaft, so a second look at the same geometry is enough.
  function stub(...meshes) { for (const m of meshes) { const q = new THREE.Mesh(m.geometry, m.material); q.layers.set(1); ghost.add(q); } }
  const inside = p => p.y < G0 - .6 && ((p.x > HALL.x0 && p.x < HALL.x1 && p.z > HALL.z0 && p.z < HALL.z1) || (p.x > -368 && p.x < -224 && p.z > 140 && p.z < 280 && (p.y > -12.5 || p.x < -301 || p.z > 217)));
  const shaftAt = p => p.y < 8 && [...wells.filter(w => !w.hall).map(({ i, k, s }) => [i, Math.min(k + s, k + 2 * s), i + 1, Math.max(k + s, k + 2 * s) + 1]), ...lifts.map(l => [l.i, l.k, l.i + 1, l.k + 1])].some(([a, b, c, d]) => p.x > X0 + a * C - .3 && p.x < X0 + c * C + .3 && p.z > Z0 + b * C - .3 && p.z < Z0 + d * C + .3);

  function update(dt, cam, parent, below) {
    if (home !== parent) { home = parent; parent.add(group); if (below) parent.add(ghost); else ghost.removeFromParent(); }
    const close = Math.abs(cam.x + 288) < 130 && Math.abs(cam.z - 206) < 125;
    group.visible = close && (below || cam.y < 40); ghost.visible = below && close && cam.y > -9;
    for (const l of cars) { l.group.visible = true; }
    if (!group.visible) { if (close || cam.y > 40) { group.visible = !below && close; for (const q of group.children) q.visible = cars.some(l => l.group === q); } return; }
    for (const q of group.children) q.visible = true;
    for (const m of detail) { const s = m.boundingSphere.center; m.visible = (s.x - cam.x) ** 2 + (s.y - cam.y) ** 2 + (s.z - cam.z) ** 2 < 70 ** 2; }
    folk.visible = cam.y < 3; if (!folk.visible) return;
    walkers.forEach((p, i) => {
      p.s += p.v * dt; if (p.s < 0 || p.s > p.l.len) { p.s = Math.max(0, Math.min(p.l.len, p.s)); p.v = -p.v; }
      o.position.set(p.l.x + p.l.dx * p.s + p.l.dz * p.side, p.l.y, p.l.z + p.l.dz * p.s + p.l.dx * p.side); o.rotation.y = Math.atan2(p.l.dx * p.v, p.l.dz * p.v); o.updateMatrix(); folk.setMatrixAt(i, o.matrix); ia.setX(i, p.ph + p.s * Math.sign(p.v) * 4.4);
    });
    folk.instanceMatrix.needsUpdate = true; ia.needsUpdate = true;
  }
  // The B1 side: colliders, seats, floor height and the plan on the underground map.
  function fit(world, map) {
    for (const c of hits) world.add(c); for (const s of seats) world.seat(...s);
    map.fillStyle = '#5b3a35'; map.fillRect(HALL.x0, HALL.z0, 74, 74); map.fillStyle = '#d98a5a';
    for (const [n, what] of cells) { const j = Math.floor(n / 5000) - DEEP, k = Math.floor(n % 5000 / 50) + K0, i = n % 5000 % 50 - 1; if (j === -8 && what !== SHOP) { map.fillStyle = what === SHAFT ? '#5ffff4' : what === VOID ? '#f0b070' : what === ROOM ? '#ff5a2a' : '#d98a5a'; map.fillRect(X0 + i * C, Z0 + k * C, C + .2, C + .2); } }
  }
  const stops = l => [-8, -6, -4, -2].filter(j => kind(l.i + l.dx, l.k + l.dz, j) === STREET);
  return { G: K, S, W, posts, club, tagged, lamp, glow, stops, finish, stub, inside, shaftAt, mouths: stairs.map(({ i, k }) => [X0 + (i + .5) * C, .15, Z0 + (k + .5) * C]), update, fit, floor, group, shops, lanes, kind, seats };
}
