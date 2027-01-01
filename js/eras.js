// The super time lapse. Forward: the far future, a drowned coast run dry and a city of raw concrete under trees, with everyone
// living in the Warren and below it. Back: the day the city opened, white, spotless and nearly empty.
// The surfaces change in the shaders (uEra in js/core.js). This file moves the clock and brings up what only one era has.
import * as THREE from 'three';
import { G, GB, MALL, WARREN, chunked, clamp, lerp, life, mat, rgb, rng, v3 } from './core.js';
import { PIER, scatter } from './city.js';
import { foliage } from './mall.js';
import { SEA } from './ocean.js';
import { carriage } from './train.js';
import { oldCarriage } from './oldline.js';
import { RUNS } from './runs.js';

export const YEARS = { '-1': 1982, 0: 2002, 1: 2602 };
export const NAMES = { '-1': 'Opening year', 0: 'The present', 1: 'The far future' };
const LOW = -15.6, X = 388, Z = 304, TAU = Math.PI * 2, P = 84; // LOW: what is left of the sea
const ease = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

/* ---------- skies ---------- */
// The same four skies in each era. What is left out stays as it is in 2002.
const NIGHT = { ni: .15, win: 0, wet: .5 };
const SKIES = {
  '1': [
    { top: '#16262b', mid: '#3f6263', hor: '#a3ab78', sun: '#ffb46a', sk: .5, as: '#68806e', ag: '#39452f', lamp: .7, fog: .0044, st: .6, cl: .8, ...NIGHT, mist: .5 },
    { top: '#050d12', mid: '#12271f', hor: '#355139', as: '#5e7c6c', ag: '#233022', lamp: 1.2, fog: .0048, st: 0, cl: 1, wet: 1.5, ...NIGHT, storm: 1, mist: .12 },
    { top: '#6f8f98', mid: '#b9c2ae', hor: '#ecc791', sun: '#ffb870', sk: .6, as: '#96a096', ag: '#6c6853', key: '#8f6f45', lamp: .4, win: 0, fog: .0036, cl: .9, wet: .4 },
    { top: '#6d9db2', mid: '#b4cbc4', hor: '#e9e6cd', sun: '#fff0c4', sk: .45, sd: [.42, .6, .38], as: '#aebaae', ag: '#83886f', key: '#a3966e', lamp: .05, win: 0, fog: .0020, cl: .85, wet: .25 }],
  '-1': [
    { top: '#0f4a92', mid: '#5fa6d8', hor: '#dfeaf0', sun: '#ffc890', sk: .4, as: '#9db4cc', ag: '#7d8ea2', lamp: .7, win: .16, fog: .0010, st: .3, cl: .2, wet: .3, ni: .1 },
    { top: '#0b1b30', mid: '#1f3c56', hor: '#4d6f86', as: '#6e88a4', ag: '#43566c', lamp: 1, win: .22, fog: .0038, st: 0, cl: 1, wet: .6, rain: 0, ni: .3, storm: 1, mist: 1 },
    { top: '#3f94e0', mid: '#a5d8f2', hor: '#ffe6c8', sun: '#ffc070', sk: .5, as: '#b2c2d2', ag: '#a89a90', key: '#7a5a38', lamp: .1, win: .05, fog: .0011, cl: .3, wet: .2 },
    { top: '#0a62d2', mid: '#46a8f4', hor: '#d2f0fc', sun: '#fffbe8', sk: .5, sd: [.4, .72, .35], as: '#c6d3e0', ag: '#aab8c6', key: '#8d897c', lamp: 0, win: .02, fog: .0008, cl: .28, wet: .15 }]
};
const A = new THREE.Color(), B = new THREE.Color();
function blend(a, b, k) {
  const o = {}; for (const key in a) { const p = a[key], q = b[key] ?? p;
    o[key] = key === 'n' ? p : typeof p === 'number' ? lerp(p, q, k) : Array.isArray(p) ? p.map((v, i) => lerp(v, q[i], k)) : '#' + A.set(p).lerp(B.set(q), k).getHexString(); }
  return o;
}

/* ---------- what stands in only one era ---------- */
// Points that must stay open: rails, race courses, landing pads and doors.
function clearings(extra) {
  const g = new Map(), id = (x, z) => Math.floor(x / 12) * 4096 + Math.floor(z / 12);
  const add = (x, y, z, r) => { const k = id(x, z); g.has(k) || g.set(k, []); g.get(k).push([x, y, z, r]); };
  for (const r of RUNS) { for (let i = 0; i < r.path.length; i += 3) { const p = r.path[i]; add(p.x, p.y, p.z, r.w[i] + (r.w[i] < 1.5 && r.wide > 3 ? 1.2 : 3)); } add(r.pad.x, r.pad.y + 2, r.pad.z, 5); }
  const o = {}; for (let t = 0; t < 420; t += .35) { carriage(t, 0, 0, o); add(o.x, o.y + 2, o.z, 6); oldCarriage(t, 0, 0, o); if (!o.under) add(o.x, o.y + 1.5, o.z, 5); }
  for (const [x, y, z, r] of extra) add(x, y, z, r);
  return (x0, x1, y0, y1, z0, z1) => {
    for (let i = Math.floor((x0 - 12) / 12); i <= Math.floor((x1 + 12) / 12); i++) for (let j = Math.floor((z0 - 12) / 12); j <= Math.floor((z1 + 12) / 12); j++)
      for (const [x, y, z, r] of g.get(i * 4096 + j) || []) if (x > x0 - r && x < x1 + r && y > y0 - r && y < y1 + r && z > z0 - r && z < z1 + r) return true;
    return false;
  };
}

/* The bed of the sea, as a grid of heights shared by the picture and the feet. */
const STEP = 13, SIDE = 200, half = STEP * SIDE / 2, shore = (x, z) => Math.max(Math.abs(x) - X, Math.abs(z) - Z);
const beds = new Float32Array((SIDE + 1) ** 2);
for (let j = 0; j <= SIDE; j++) for (let i = 0; i <= SIDE; i++) {
  const x = i * STEP - half, z = j * STEP - half, s = Math.max(0, shore(x, z)), hills = 4.4 * Math.sin(x * .013 + 1.3 * Math.sin(z * .009)) * Math.cos(z * .0167) + 2 * Math.sin(x * .041 + z * .023) + .9 * Math.sin(z * .083 - x * .037);
  beds[j * (SIDE + 1) + i] = lerp(lerp(-9.4, -14, ease(4, 70, s)) + hills * ease(0, 60, s), -.9, ease(735, 822, Math.hypot(x, z)));
}
function bed(x, z) { // the same two triangles to a square as the mesh
  const u = clamp((x + half) / STEP, 0, SIDE - .001), w = clamp((z + half) / STEP, 0, SIDE - .001), i = u | 0, j = w | 0, a = u - i, b = w - j, k = j * (SIDE + 1) + i, h00 = beds[k], h10 = beds[k + 1], h01 = beds[k + SIDE + 1], h11 = beds[k + SIDE + 2];
  return a + b < 1 ? h00 + (h10 - h00) * a + (h01 - h00) * b : h11 + (h01 - h11) * (1 - a) + (h10 - h11) * (1 - b);
}
function bedGeo() {
  const g = new GB(), up = v3(0, 1, 0), W = SIDE + 1, at = new Int32Array(W * W).fill(-1), n = v3(), c = [.5, .5, .45];
  const vert = (i, j) => { const k = j * W + i; if (at[k] >= 0) return at[k]; const x = i * STEP - half, z = j * STEP - half; n.set(bed(x - 6, z) - bed(x + 6, z), 12, bed(x, z - 6) - bed(x, z + 6)).normalize(); return at[k] = g.vert(v3(x, beds[k], z), n, [0, 0], c, 0); };
  for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) {
    const x = (i + .5) * STEP - half, z = (j + .5) * STEP - half; if (shore(x, z) < -STEP || Math.hypot(x, z) > half) continue;
    const a = vert(i, j), b = vert(i + 1, j), d = vert(i, j + 1), e = vert(i + 1, j + 1); g.tri(a, b, d, up); g.tri(b, e, d, up);
  }
  return g.geo();
}

/* Plants made of cards cut from the mall's picture of leaves. Third 0 is a spray of leaves, 1 is grass, 2 is grass in flower. */
const third = n => { const a = n / 3 + .004, b = (n + 1) / 3 - .004; return [[a, .004], [b, .004], [b, .996], [a, .996]]; };
function plants() {
  const r = rng(3303), leaf = rgb('#5c7f36'), pale = rgb('#7f9a48'), bark = rgb('#6b5d49'), dim = (c, k) => c.map(v => v * k), solid = [1 / 6, .5], tree = new GB(), bush = new GB(), vine = new GB();
  const limb = (g, a, b, ra, rb) => { const d = b.clone().sub(a), m = new THREE.Matrix4().compose(a, new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), d.clone().normalize()), v3(1, 1, 1)); g.mtx(m); for (let i = 0; i < 6; i++) { const p = i / 6 * TAU, q = (i + 1) / 6 * TAU, l = d.length(), V = (t, y, s) => v3(Math.sin(t) * s, y, Math.cos(t) * s), n = t => v3(Math.sin(t), 0, Math.cos(t)); g.quad(V(p, 0, ra), V(q, 0, ra), V(q, l, rb), V(p, l, rb), [n(p), n(q), n(q), n(p)], [solid, solid, solid, solid], bark, -1); } g.home(); };
  const card = (g, c, w, h, yaw, tilt, n, co, tile = 0) => { const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(tilt, yaw, 0, 'YXZ')).setPosition(c), q = (x, y) => v3(x * w / 2, y * h / 2, 0).applyMatrix4(m); g.quad(q(-1, -1), q(1, -1), q(1, 1), q(-1, 1), n, third(tile), co); };
  const fork = v3(.1, 2.9, 0); limb(tree, v3(0, -.4, 0), fork, .3, .19); const tips = [];
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + r(), t = v3(Math.sin(a) * (1.5 + r() * .7), 4.4 + r() * 1.6, Math.cos(a) * (1.5 + r() * .7)); limb(tree, fork, t, .13, .05); tips.push(t); } tips.push(v3(0, 6.3, 0));
  for (const t of tips) for (let i = 0; i < 3; i++) { const c = t.clone().add(v3((r() - .5) * 1.4, (r() - .3) * 1.3, (r() - .5) * 1.4)), n = c.clone().sub(v3(0, 4.2, 0)).normalize().add(v3(0, .55, 0)).normalize(), k = 2.5 + r() * 1.1, l = .75 + .4 * r(); card(tree, c, k, k, r() * TAU, (r() - .5) * 1.3, n, leaf.map(v => v * l)); }
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI + r() * .4; card(bush, v3((r() - .5) * .5, .5, (r() - .5) * .5), 1.5, 1.1, a, 0, v3(0, 1, 0), i % 2 ? pale : leaf, i === 3 ? 2 : i ? 1 : 0); } card(bush, v3(0, .45, 0), 1.7, 1.5, .4, -1.2, v3(0, 1, 0), leaf);
  // Creeper: strands (the grass, hung upside down) under a few sprays of leaves.
  for (let i = 0; i < 6; i++) { const h = 3 - i * .22, w = 1.7 - i * .16; card(vine, v3((r() - .5) * .7, -.9 - i * .92, .08 + r() * .3), w, -h, (r() - .5) * 1.1, (r() - .5) * .12, v3((r() - .5) * .6, .5, 1).normalize(), dim(i % 2 ? pale : leaf, .5 + .4 * r()), 1); }
  for (let i = 0; i < 4; i++) card(vine, v3((r() - .5) * 1.1, .1 - i * .85, .2 + r() * .2), 1.25 - i * .17, 1.1 - i * .12, (r() - .5) * .9, .3 - r() * .5, v3((r() - .5) * .5, .6, 1).normalize(), dim(leaf, .7 + .4 * r()));
  return { tree: tree.geo(), bush: bush.geo(), vine: vine.geo() };
}

const boxCol = (x, y, z, sx, sy, sz) => ({ x, z, hx: sx / 2, hz: sz / 2, y0: -99, y1: -98, low: y, top: y + sy });
// What the years hung on a tower, for when it is knocked over: parts belong to it, spans lean on two towers.
const extras = (p, way) => (p.extra ||= {})[way] ||= { parts: [], spans: [] };
const span = (p, q, way, c) => { const s = { c, ends: [p, q] }; extras(p, way).spans.push(s); extras(q, way).spans.push(s); };
/* Each builder is a generator, so the work is spread over many frames while the time lapse starts. */
function* future(scene, city, set, busy) {
  const { plots, world } = city, r = rng(26020), g = [new GB()], cols = set.cols, trees = [], bushes = [], vines = [], conc = [.6, .6, .57], dark = [.3, .3, .29];
  const near = (x, z, c, pad) => Math.max(Math.abs(x - c.x), Math.abs(z - c.z)) < c.r + pad;
  const put = (x, y, z, sx, sy, sz, { co = conc, free = false } = {}) => { if (!free && busy(x - sx / 2, x + sx / 2, y, y + sy, z - sz / 2, z + sz / 2)) return false; g[0].box(x, y, z, sx, sy, sz, co, 0, { skip: 'B' }); const c = boxCol(x, y, z, sx, sy, sz); cols.push(c); if (host) extras(host, 1).parts.push({ c }); return true; };
  let host = null; const grow = (x, y, z, s) => trees.push([x, y, z, r() * TAU, s]), scrub = (x, y, z, s = .7 + r() * .9) => bushes.push([x, y, z, r() * TAU, s]), hang = (x, y, z, a, s = .7 + r() * .9) => { if (y - 5 * s > .5 || y < 2) vines.push([x, y, z, a, s]); };
  const fringe = (x, y, z, sx, sz, every = 2.6) => { for (let s = 0; s < 4; s++) { const a = s * Math.PI / 2, len = s % 2 ? sz : sx, out = (s % 2 ? sx : sz) / 2 + .05; for (let t = -len / 2 + r() * every; t < len / 2; t += every * (.5 + r())) if (r() < .5) hang(x + Math.sin(a) * out + Math.cos(a) * t, y, z + Math.cos(a) * out - Math.sin(a) * t, a); } };
  const deck = (x, y, z, sx, sz, n) => { for (let i = 0; i < n; i++) { const a = x + (r() - .5) * (sx - 2), b = z + (r() - .5) * (sz - 2); r() < .34 ? grow(a, y, b, .55 + r() * .75) : scrub(a, y, b); } };
  let done = 0;
  for (const p of plots) {
    const { x, z, wd, d, h, form, faces } = p; if (near(x, z, MALL, 3) || near(x, z, WARREN, 3)) continue; host = p; const round = form === 2 || form === 4, m = Math.min(wd, d), pick = r();
    // The crown: slabs that step outwards as they rise.
    const tw = form === 1 ? wd * .5 : round ? m * .9 : form === 3 ? wd * .9 : wd, td = form === 1 ? d * .5 : round ? m * .9 : form === 3 ? d * .9 : d, n = pick < .7 ? 2 + (r() * 2 | 0) : 1; let y = h + .05, a = tw, b = td;
    if (form !== 6) for (let i = 0; i < n; i++) { const w1 = tw + 2.4 + i * 2.2, d1 = td + 2.4 + i * 2.2, t = 2.6 + r() * 1.6; if (!put(x, y, z, tw * .9, 1.5, td * .9, { co: dark }) || !put(x, y + 1.5, z, w1, t, d1)) break; fringe(x, y + 1.5 + t * .4, z, w1, d1, 3.4); y += 1.5 + t; a = w1; b = d1; }
    if (y > h + 1) { for (const s of [-1, 1]) { put(x, y, z + s * (b / 2 - .2), a, 1, .4); put(x + s * (a / 2 - .2), y, z, .4, 1, b - .8); } deck(x, y, z, a, b, 4 + a * b / 90 | 0); fringe(x, y + .3, z, a, b, 2.4); }
    // Shafts at a corner, blind and taller than the rest.
    if (h > 26 && r() < .62) { const sx = r() < .5 ? -1 : 1, sz = r() < .5 ? -1 : 1, top = h + 7 + r() * 13, w = 4.6 + r() * 2.4, cx = x + sx * (wd / 2 - w / 2 + 1.3), cz = z + sz * (d / 2 - w / 2 + 1.3); if (put(cx - w * .27, 5.2, cz, w * .42, top - 5.2, w) && put(cx + w * .27, 5.2, cz, w * .42, top - 5.2 - 2.5, w)) for (let e = 14; e < top - 6; e += 11) put(cx, e, cz, w * .2, 1.2, w * .8, { co: dark }); }
    if (!round && form !== 1 && form !== 6) for (let s = 0; s < 4; s++) {
      if (!(faces >> s & 1)) continue; const e = s * Math.PI / 2, nx = Math.sin(e), nz = Math.cos(e), len = s % 2 ? d : wd, out = (s % 2 ? wd : d) / 2, side = s % 2;
      const on = (t, o) => [x + nx * (out + o) + nz * t, z + nz * (out + o) - nx * t], bar = (t, o, y0, l, hh, dd, co) => { const [u, w] = on(t, o); return put(u, y0, w, side ? dd : l, hh, side ? l : dd, { co }); };
      if (r() < .52) { // planted terraces, one above the other
        for (let q = 9 + r() * 5; q < h - 4; q += 10.2 * (r() < .25 ? 2 : 1)) { const l = len * (.55 + r() * .42), t = (len - l) * (r() - .5), o = 2.1 + r() * 1.7; if (!bar(t, o / 2, q, l, .9, o)) continue; bar(t, o - .18, q + .9, l, .85, .36);
          for (let i = -l / 2 + .6; i < l / 2; i += 1.5) { const [u, w] = on(t + i, o * .5); if (r() < .62) scrub(u, q + .9, w); else if (r() < .3) grow(u, q + .9, w, .4 + r() * .35); if (r() < .72) { const [u1, w1] = on(t + i, o + .02); hang(u1, q + 1.6, w1, e); } } }
      } else { // deep fins
        const step = 4.4 + r() * 3, top = h + 1.5; for (let t = -len / 2 + .5; t <= len / 2 - .4; t += step) { bar(t, 1, 6.2, .8, top - 6.2, 2.1); if (r() < .7) { const [u, w] = on(t, 2.05); hang(u, 8 + r() * (h - 8), w, e, 1 + r()); } } if (r() < .6) bar(0, 1.2, h * .55, len, 3.4, 2.6);
      }
    }
    if (++done % 5 === 0) yield;
  }
  host = null;
  // Bridges from block to block, high over the streets and the gaps.
  for (let i = 0; i < plots.length; i++) for (let j = i + 1; j < plots.length; j++) {
    const p = plots[i], q = plots[j], dx = Math.abs(p.x - q.x), dz = Math.abs(p.z - q.z); if (dx > 70 && dz > 70 || dx + dz > 95) continue; if (near(p.x, p.z, MALL, 9) || near(q.x, q.z, MALL, 9)) continue;
    for (const ax of ['x', 'z']) { const pa = ax === 'x' ? [p.x, p.wd, p.z, p.d] : [p.z, p.d, p.x, p.wd], qa = ax === 'x' ? [q.x, q.wd, q.z, q.d] : [q.z, q.d, q.x, q.wd], lo = Math.max(pa[2] - pa[3] / 2, qa[2] - qa[3] / 2), hi = Math.min(pa[2] + pa[3] / 2, qa[2] + qa[3] / 2), [a, b] = pa[0] < qa[0] ? [pa, qa] : [qa, pa], from = a[0] + a[1] / 2, to = b[0] - b[1] / 2, gap = to - from;
      if (hi - lo < 9 || gap < 1.5 || gap > 34 || r() > (gap < 12 ? .5 : .3)) continue; const top = Math.min(p.h, q.h) - 7; if (top < 14) continue; const y = 13 + r() * Math.min(60, top - 13), w = Math.min(hi - lo - 2, 5 + r() * 6), c = (lo + hi) / 2, m = (from + to) / 2, l = gap + 1.6, tall = gap > 12 ? 4.6 : 6.5;
      const X1 = ax === 'x' ? m : c, Z1 = ax === 'x' ? c : m, sx = ax === 'x' ? l : w, sz = ax === 'x' ? w : l; if (!put(X1, y, Z1, sx, tall, sz)) continue; span(p, q, 1, cols.at(-1)); fringe(X1, y + tall - .5, Z1, sx, sz, 2.2); deck(X1, y + tall, Z1, sx, sz, 5); }
    if (j === plots.length - 1 && i % 24 === 0) yield;
  }
  yield;
  // Trees and scrub that came up through the roads.
  const open = (x, z, q) => !busy(x - q, x + q, 0, 7, z - q, z + q) && !world.solid(x, .6, z) && !world.solid(x + q, 1.5, z) && !world.solid(x - q, 1.5, z) && !world.solid(x, 1.5, z + q) && !world.solid(x, 1.5, z - q);
  for (let i = 0; i < 2600; i++) {
    const road = r() < .55, k = Math.round((r() - .5) * (r() < .5 ? 9 : 7)), line = (k + .5) * P; let x = (r() - .5) * 770, z = (r() - .5) * 600; if (road) { const e = (r() - .5) * 13; r() < .5 ? x = clamp(line, -378, 378) + e : z = clamp(line, -294, 294) + e; }
    if (Math.abs(x) > 384 || Math.abs(z) > 300 || near(x, z, WARREN, 6) || near(x, z, MALL, 3)) continue; const y = world.base(x, z);
    if (r() < .27) { if (!open(x, z, 1.4)) continue; const s = .8 + r() * r() * 1.9; grow(x, y, z, s); cols.push({ x, z, r: .28 * s, y0: -99, y1: -98, low: y, top: y + 3 * s }); } else if (open(x, z, .3)) scrub(x, y, z, .7 + r() * 1.3);
    if (i % 260 === 0) yield;
  }
  // Rubble: blocks shed by the towers.
  for (let i = 0; i < 150; i++) { const x = (r() - .5) * 740, z = (r() - .5) * 580, s = .7 + r() * 1.9; if (near(x, z, WARREN, 6) || near(x, z, MALL, 3) || !open(x, z, s)) continue; const y = world.base(x, z); put(x, y - .1, z, s, .4 + r() * 1.1, s * (.5 + r()), {}); scrub(x + s * .6, y, z + s * .4); }
  yield;
  /* PRISM: creepers over the balconies, trees where the light comes down, blocks fallen from the roof */
  const F = 6, G0 = .15, hole = (u, v) => { const a = Math.floor(Math.abs(u) / 4) + .5, b = Math.floor(Math.abs(v) / 4) + .5, hi = Math.max(a, b), lo = Math.min(a, b); return (hi < 4.6 && a + b < 8.1) || (lo < .6 && hi > 6.6 && Math.abs(hi - 10.5) > .1 && Math.abs(hi - 14.5) > .1) || (lo > 9 && hi < 12); };
  for (let j = 1; j <= 8; j++) for (let i = -16; i < 16; i++) for (let k = -16; k < 16; k++) { const u = i * 4 + 2, v = k * 4 + 2; if (!hole(u, v)) continue; for (let s = 0; s < 4; s++) { const a = s * Math.PI / 2, nx = Math.sin(a), nz = Math.cos(a); if (hole(u + nx * 4, v + nz * 4) || r() < .42) continue; for (let e = 0; e < 2; e++) { const t = (r() - .5) * 3.6; vines.push([MALL.x + u + nx * 1.9 + nz * t, G0 + j * F + .7 - r() * .5, MALL.z + v + nz * 1.9 - nx * t, a + Math.PI, .55 + r() * .75]); } } }
  for (let i = 0; i < 260; i++) { const j = r() < .4 ? 0 : r() * 8 | 0, u = (r() - .5) * 112, v = (r() - .5) * 112, x = MALL.x + u, z = MALL.z + v, y = G0 + j * F; if ((j && hole(u, v)) || world.solid(x, y + 1, z) || world.floor(x, z, y + .4) < y - .2) continue; const c = Math.hypot(u, v); if (j === 0 && c < 19 && c > 5 && r() < .5) { grow(x, y, z, 1.1 + r() * 1.5); } else if (r() < .12 && j) grow(x, y, z, .45 + r() * .2); else scrub(x, y, z, .4 + r() * .7); }
  for (let i = 0; i < 26; i++) { const a = r() * TAU, c = 6 + r() * 15, x = MALL.x + Math.sin(a) * c, z = MALL.z + Math.cos(a) * c, s = .7 + r() * 1.6; if (!world.solid(x, 1, z)) put(x, .1, z, s, .3 + r() * .9, s * (.5 + r()), { free: true }); }
  yield;
  /* the coast: a cliff of old sea wall, legs under everything that stood in the water, forts and wrecks out on the bed */
  const W = 21; for (const s of [-1, 1]) { g[0].box(s * (X - .4), -W, 0, .8, W + .02, Z * 2, dark); g[0].box(0, -W, s * (Z - .4), X * 2, W + .02, .8, dark); for (let t = -372; t <= 372; t += 21) { g[0].box(t, -W, s * (Z + .5), 2.4, W - 1.2, 1.6, conc); if (r() < .75) hang(t + 5 + r() * 8, -.3, s * (Z + .1), s > 0 ? 0 : Math.PI, 1 + r() * 1.3); } for (let t = -288; t <= 288; t += 21) { g[0].box(s * (X + .5), -W, t, 1.6, W - 1.2, 2.4, conc); if (r() < .75) hang(s * (X + .1), -.3, t + 5 + r() * 8, s * Math.PI / 2, 1 + r() * 1.3); } }
  const px = (PIER.x0 + PIER.x1) / 2; for (let i = -2; i <= 2; i++) for (let j = 0; j < 5; j++) g[0].cyl(px + i * 12, -22, -1, 304 + j * 16, 1.1, .8, 8, conc);
  for (const [side, z] of [[1, 42], [-1, -126]]) { for (const q of [505, 735]) for (const s of [-1, 1]) put(side * q, -21, z + s * 9.6, 6.5, 13.5, 5, { free: true }); for (const q of [401, 752]) put(side * q, -21, z, 7, 17, 22, { free: true }); for (const q of [440, 472, 545, 580, 620, 660, 700]) put(side * q, -21, z, 3, 31, 9, { free: true }); put(side * 391.5, -21, z, 2.6, 16, 8, { free: true }); }
  for (let t = 0; t < 420; t += 1.1) { const o = {}; carriage(t, 0, 0, o); if (Math.abs(o.x) > 392 && Math.abs(o.x) < 745 && !cols.some(c => c.leg && Math.hypot(c.x - o.x, c.z - o.z) < 36)) { g[0].box(o.x, -21, o.z, 2.6, 21 + o.y - 2, 2.6, conc); cols.push({ ...boxCol(o.x, -21, o.z, 2.6, 21 + o.y - 2, 2.6), leg: true }); } }
  for (let i = 0; i < 13; i++) { // forts on four legs
    const a = i / 13 * TAU + r() * .3, x = Math.sin(a) * (470 + r() * 130), z = Math.cos(a) * (400 + r() * 150); if (Math.abs(z - 42) < 34 || Math.abs(z + 126) < 34 || busy(x - 12, x + 12, 0, 40, z - 12, z + 12)) continue; const y0 = bed(x, z) - 2, hh = 13 + r() * 16, w = 11 + r() * 9;
    for (const s of [-1, 1]) for (const t of [-1, 1]) put(x + s * w * .36, y0, z + t * w * .36, 2.2, hh - y0 + 1, 2.2, { free: true }); put(x, hh, z, w, 5.5, w, { free: true }); put(x, hh + 5.5, z, w * .7, 1.2, w * .7, { co: dark, free: true }); put(x, hh + 6.7, z, w + 3, 4.6, w + 3, { free: true }); fringe(x, hh + 11, z, w + 3, w + 3, 1.7); deck(x, hh + 11.3, z, w + 3, w + 3, 7); fringe(x, hh + 5, z, w, w, 2.5);
  }
  for (const [x, z, a, s] of [[446, -60, .5, 1.25], [-455, 40, -1.1, 1], [-60, 372, 1.9, 1.5], [170, -372, .9, 1.15], [430, 190, 2.6, .9], [-300, -365, -.4, 1.05]]) { // ships that never left
    const y = bed(x, z) - .8, hull = rgb('#6d3b24'), m = new THREE.Matrix4().compose(v3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(.05, a, .16, 'YXZ')), v3(s, s, s)), w = set.rust; w.mtx(m); const sec = [[-19, 3.6], [-15, 5], [8, 5], [15, 3.4], [21, .3]], lo = q => q * .62;
    for (let i = 0; i < sec.length - 1; i++) { const [z0, w0] = sec[i], [z1, w1] = sec[i + 1]; for (const e of [-1, 1]) w.quad(v3(e * lo(w0), 0, z0), v3(e * lo(w1), 0, z1), v3(e * w1, 6.4, z1), v3(e * w0, 6.4, z0), v3(e, .1, 0), undefined, hull); w.quad(v3(-w0, 5.6, z0), v3(w0, 5.6, z0), v3(w1, 5.6, z1), v3(-w1, 5.6, z1), v3(0, 1, 0), undefined, [.3, .3, .27]); }
    w.quad(v3(-lo(3.6), 0, -19), v3(lo(3.6), 0, -19), v3(3.6, 6.4, -19), v3(-3.6, 6.4, -19), v3(0, 0, -1), undefined, hull); w.box(0, 5.6, -12, 7.4, 4.6, 7, [.62, .6, .55]).box(0, 10.2, -12.5, 5, 2.4, 4.6, [.62, .6, .55]).cyl(0, 10, 16.5, -14, .9, .8, 10, hull); w.home();
    for (let q = -16; q <= 16; q += 4) { const t = 4.4 * s; cols.push(boxCol(x + Math.sin(a) * q * s, y, z + Math.cos(a) * q * s, t * 1.7, 5.9 * s, t * 1.7)); } for (let i = 0; i < 6; i++) { const q = (r() - .3) * 26 * s; scrub(x + Math.sin(a) * q, y + 5.5 * s, z + Math.cos(a) * q, 1); }
  }
  for (let i = 0; i < 900; i++) { const a = r() * TAU, q = r(), x = Math.sin(a) * (400 + q * 330), z = Math.cos(a) * (330 + q * 380), y = bed(x, z); if (shore(x, z) < 6 || y < -13.4 || busy(x - 2, x + 2, y, y + 8, z - 2, z + 2)) continue; if (r() < .3) grow(x, y, z, .9 + r() * 1.7); else scrub(x, y, z, .9 + r() * 1.6); if (i % 300 === 299) yield; }
  yield;

  const { uRise, uGrow, root } = set, wild = mat({ defs: ['WILD', 'RISING'], uniforms: { uRise } }), kit = plants(), green = mat({ defs: ['LEAF', 'GROWN'], map: foliage(), side: THREE.DoubleSide, uniforms: { uGrow } }); delete green.defines.TWOSIDE; yield;
  yield* tiles(g[0], wild, root); root.add(new THREE.Mesh(set.rust.geo(), mat({ defs: ['WILD', 'GLOSS', 'RISING'], side: THREE.DoubleSide, uniforms: { uRise } })));
  const floor = new THREE.Mesh(bedGeo(), mat({ defs: ['BED'] })); floor.layers.set(1); root.add(floor); yield;
  for (const [geo, list, far] of [[kit.tree, trees, 420], [kit.bush, bushes, 130], [kit.vine, vines, 260]]) { for (const m of scatter(geo, green, list, 100)) { m.computeBoundingSphere(); m.userData.far = far; if (far < 300) m.layers.set(1); set.sown.push(m); root.add(m); } yield; }
}
function* tiles(gb, m, root) { // one mesh for each patch of the map, so that what is behind you costs nothing
  root.add(...chunked(gb.geo(), m, 170)); yield;
}

function* past(scene, city, set, busy) {
  const { plots } = city, r = rng(1982), g = new GB(), cols = set.cols, red = [.93, .1, .05], amber = [1, .42, .02], gold = [1, .78, .04], blue = [.04, .38, .86], white = [.95, .97, 1];
  const put = (x, y, z, sx, sy, sz, co, solid = true) => { if (busy(x - sx / 2, x + sx / 2, y, y + sy, z - sz / 2, z + sz / 2)) return false; g.box(x, y, z, sx, sy, sz, co, 0, { skip: 'B' }); if (solid) cols.push(boxCol(x, y, z, sx, sy, sz)); return true; };
  const flat = plots.filter(p => p.form === 0 && Math.max(Math.abs(p.x - MALL.x), Math.abs(p.z - MALL.z)) > MALL.r); let cranes = 0;
  for (const p of plots) {
    const { x, z, wd, d, h, form, faces } = p; if (form !== 0 && form !== 5) continue; const y = h + .02;
    // The roofs are the way through town: vents to vault, ramps, and one red thing to run for.
    for (let i = 0; i < 3; i++) put(x + (r() - .5) * (wd - 6), y, z + (r() - .5) * (d - 6), 1.4 + r() * 2.6, 1 + r() * 1.4, 1.4 + r() * 2.6, white);
    if (r() < .7) { const a = x + (r() - .5) * (wd - 7), b = z + (r() - .5) * (d - 7), c = r() < .6 ? red : r() < .5 ? amber : gold; for (let i = 0; i < 6; i++) put(a, y, b + i * .5, 1.6, .18 * (i + 1), .5, c); }
    if (r() < .5) put(x + (r() < .5 ? 1 : -1) * (wd / 2 - 1.1), y, z, .35, .35, d - 2, red);
    // pipes up a street corner
    for (let s = 0; s < 4; s++) if (faces >> s & 1 && r() < .4) { const e = s * Math.PI / 2, nx = Math.sin(e), nz = Math.cos(e), len = s % 2 ? d : wd, o = (s % 2 ? wd : d) / 2 + .3, t = (r() < .5 ? 1 : -1) * (len / 2 - 1.2), c = r() < .7 ? red : blue, u = x + nx * o + nz * t, w = z + nz * o - nx * t; if (!busy(u - 1, u + 1, 5.2, h, w - 1, w + 1)) { g.cyl(u, 5.2, h + 1.3, w, .22, .22, 8, c); g.cyl(u + nz * .7, 5.2, h * .8, w - nx * .7, .14, .14, 6, white); } }
    if (form === 0 && h > 55 && cranes < 9 && r() < .3) { // still building
      const top = h + 24, c = cranes++ % 2 ? gold : red, a = r() * TAU, cx = x + wd * .25, cz = z - d * .25; if (busy(cx - 34, cx + 34, top - 2, top + 8, cz - 34, cz + 34)) continue; extras(p, -1).parts.push({ jib: { x: cx, z: cz, sin: Math.sin(a), cos: Math.cos(a), y0: top - 19, y1: top + 9 } }); cols.push(boxCol(cx, h, cz, 1.8, 24, 1.8));
      for (const s of [-1, 1]) for (const t of [-1, 1]) g.box(cx + s * .75, h, cz + t * .75, .22, 24, .22, c); for (let i = 0; i < 12; i++) g.box(cx, h + i * 2, cz, 1.6, .16, 1.6, c);
      g.at(cx, top, cz, a); for (const s of [-1, 1]) g.box(s * .6, 0, 13, .2, .2, 38, c); g.box(0, 1.3, 13, .2, .2, 38, c); for (let i = -5; i <= 32; i += 2.4) g.box(0, 0, i, 1.3, 1.4, .14, c); g.box(0, -1.4, -5, 2.4, 2.6, 2.6, [.55, .58, .62]); g.box(1.2, -.6, 1.6, 1.5, 2, 1.8, white); g.box(0, 1.4, 0, .3, 5, .3, c); g.box(0, -17, 24, .06, 17, .06, [.2, .22, .25]); g.box(0, -18.4, 24, 3, 1.4, 1, c); g.home();
    }
  }
  yield;
  // Planks and beams from roof to roof where the drop is small enough to dare.
  for (let i = 0; i < flat.length; i++) for (let j = i + 1; j < flat.length; j++) { const p = flat[i], q = flat[j], dx = Math.abs(p.x - q.x), dz = Math.abs(p.z - q.z), gx = dx - (p.wd + q.wd) / 2, gz = dz - (p.d + q.d) / 2; if (Math.abs(p.h - q.h) > 5) continue;
    const y = Math.max(p.h, q.h) + .9; const n = cols.length; if (gx > .5 && gx < 26 && dz < (p.d + q.d) / 2 - 4) put((p.x + q.x + Math.sign(q.x - p.x) * (p.wd - q.wd) / 2) / 2, y, (p.z + q.z) / 2, gx + 2, .22, 1.1, red); else if (gz > .5 && gz < 26 && dx < (p.wd + q.wd) / 2 - 4) put((p.x + q.x) / 2, y, (p.z + q.z + Math.sign(q.z - p.z) * (p.d - q.d) / 2) / 2, 1.1, .22, gz + 2, amber); if (cols.length > n) span(p, q, -1, cols[n]); }
  yield; yield* tiles(g, mat({ defs: ['PURE', 'RISING'], side: THREE.DoubleSide, uniforms: { uRise: set.uRise } }), set.root);
}

/* ---------- the clock ---------- */
export function createEras(scene, city, { clear, sinks = [], prepare }) { // prepare(group): gets its shaders ready, returns a promise
  const world = city.world, busy = clearings(clear), sets = {};
  const make = way => { const root = new THREE.Group(); root.userData.era = way; const s = { root, cols: [], sown: [], rust: new GB(), uRise: { value: -60 }, uGrow: { value: 0 }, up: false }; root.visible = false; s.job = (way > 0 ? future : past)(scene, city, s, busy); return s; };
  let at = 0, to = 0, from = 0, clock = 0, span = 0, on = false, drift = 0, held = null, level = SEA;
  const ready = way => { if (!way) return true; const s = sets[way] ||= make(way); if (s.ready) return true; if (s.built) { s.ready = s.warm || ++s.wait > 150; return s.ready; } const t = performance.now(); do { if (s.job.next().done) { s.built = true; s.wait = 0; scene.add(s.root); for (const c of s.cols) world.add(c); prepare(s.root).catch(() => {}).then(() => s.warm = true); break; } } while (performance.now() - t < 9); return !!s.ready; };
  const dry = (x, z) => Math.max(bed(x, z), level + (level > -2 ? .05 : -.45));
  function show(player) { // everything that follows from the value of at
    G.uEra.value = at; const f = Math.max(at, 0), p = Math.max(-at, 0);
    life.people = (1 - f) * (1 - .9 * p); life.cars = (1 - f) * (1 - .9 * p); life.air = (1 - f) * (1 - p); life.show = (1 - f) * (1 - .8 * p); life.sound = (1 - ease(.2, .9, f)) * (1 - .35 * p);
    level = lerp(SEA, LOW, ease(.12, .85, f)); city.sea.position.y = level; world.dry = f > 0 ? dry : null; for (const s of sinks) s.position.y = Math.max(level, f > 0 ? bed(s.userData.x, s.userData.z) : level) - SEA;
    for (const [way, k] of [[1, f], [-1, p]]) { const s = sets[way]; if (!s?.ready) continue;
      s.root.visible = k > .02; const rise = s.uRise.value = k >= 1 ? 1e4 : lerp(-30, 245, ease(.05, 1, k)); s.uGrow.value = ease(.3, 1, k);
      for (const c of s.cols) { const up = k > .3 && rise > c.top; if (up === (c.y1 > -98)) continue; c.y0 = up ? c.low : -99; c.y1 = up ? c.top : -98; if (up && player && player.y < c.top && player.y + 1.7 > c.low && world.over(c, player.x, player.z, .2) && (c.top - player.y < 7 || c.r)) player.y = c.top + .05; }
    }
  }
  return {
    get at() { return at; }, get to() { return to; }, get on() { return on; }, get drift() { return drift; }, get level() { return level; }, sets, bed,
    /* how far through the journey, 0 to 1, and the year on the way */
    get part() { return on ? clamp(clock / span, 0, 1) : 1; },
    get year() { return Math.round(at < 0 ? lerp(YEARS[0], YEARS[-1], -at) : lerp(YEARS[0], YEARS[1], at)); },
    go(way) { if (on || way === to) return false; from = at; to = way; clock = 0; span = 9.5 + 3.5 * (Math.abs(to - from) > 1); on = true; return true; },
    /* true in the frame it arrives */
    update(dt, player, cam) {
      if (on) {
        const set = ready(to) && ready(from); if (set) clock += dt; drift += dt * 260 * ease(0, .08, clock / span) * (1 - ease(.8, 1, clock / span)); const k = ease(.04, .94, clock / span); at = lerp(from, to, k); if (k >= 1) at = to; show(player);
      }
      const s = at > 0 ? sets[1] : null; if (s?.ready) for (const m of s.sown) { const c = m.boundingSphere.center, far = m.userData.far * (G.uDetail.value ? 1 : .6); m.visible = (c.x - cam.x) ** 2 + (c.z - cam.z) ** 2 < (far + 55) ** 2; }
      if (on && clock >= span) { on = false; return true; }
      return false;
    },
    /* the sky for now: the chosen one as it looks in this era, or days flying past */
    sky(list, i, calm) {
      const of = n => { const way = Math.sign(at); return way ? blend(list[n], SKIES[way][n], Math.abs(at)) : list[n]; };
      if (!on || calm || !clock) return of(i);
      const u = clock / span, days = clock * .36, seq = [3, 0, 2, 3], x = days % 1 * 3, n = x | 0, run = blend(of(seq[n]), of(seq[n + 1]), ease(0, 1, x - n)), edge = ease(0, .1, u) * (1 - ease(.8, .97, u)); return blend(of(i), run, edge);
    }
  };
}
