// The Warren: a walled city of fused towers on the south-west corner. No roads, only alleys, stairs, shafts and roofs.
// Everything comes from one grid of 4 m cells and 3 m storeys, so walls, collisions and routes always agree.
import * as THREE from 'three';
import { markMat, tagAlleys } from './goonmark.js';
import { GB, WARREN, mat, rgb, rng, v3 } from './core.js';
import { crowd } from './people.js';
import { scatter } from './city.js';
import { FONTS, cv, fit, rr, tex } from './textures.js';
import { INSIDE } from './oldline.js';
import { buildLower } from './lower.js';
import { Lift } from './lifts.js';
import { post, signStuff } from './waysigns.js';
import { DECAL, paste, pieces, scraps } from './aerials.js';

const N = 35, C = 4, F = 3, TOP = 62, G0 = .15, WALKS = [6, 18, 30, 42], STAIR = 24; // cells, cell size, storey, tallest, pavement, walkway levels, stair height
const TIERS = [26, 36, 45, 54, TOP]; // storeys. The tallest come level with the highest tower in the city
const RAIL = [16, 17], railCell = (i, k) => (i === RAIL[0] || i === RAIL[1]) || (i === 18 && k > 4 && k < 13); // columns the Rust Line runs through, wider at its station
const railFloor = k => k < 22 ? 6 : 4, RAILTOP = 8; // storeys it needs
const X0 = WARREN.x - N * C / 2, Z0 = WARREN.z - N * C / 2;
const cx = i => X0 + (i + .5) * C, cz = k => Z0 + (k + .5) * C, level = j => G0 + j * F;
const DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0]]; // south, east, north, west; heading is index * 90 degrees
export const inWarren = (p, pad = 0) => Math.max(Math.abs(p.x - WARREN.x), Math.abs(p.z - WARREN.z)) < N * C / 2 + pad;

/* ---------- layout ---------- */
// Four wings turn round a courtyard like a pinwheel. Each is cut into small lots by one-cell alleys.
function plan(r) {
  const lots = [], own = Array.from({ length: N }, () => Array(N).fill(-1)), main = new Set();
  const cut = (x0, z0, x1, z1) => {
    const w = x1 - x0 + 1, d = z1 - z0 + 1;
    if (w <= 6 && d <= 6 && (Math.max(w, d) < 6 || r() < .5) || Math.max(w, d) < 7) {
      const id = lots.length;
      lots.push({ x0, z0, x1, z1, h: TIERS[r() * 5 | 0], tint: r() * TINTS.length | 0, look: r() * 8 | 0 });
      for (let i = x0; i <= x1; i++) for (let k = z0; k <= z1; k++) own[i][k] = id;
      return;
    }
    if (w > d || (w === d && r() < .5)) { const a = x0 + 3 + (r() * (w - 6) | 0); cut(x0, z0, a - 1, z1); cut(a + 1, z0, x1, z1); }
    else { const a = z0 + 3 + (r() * (d - 6) | 0); cut(x0, z0, x1, a - 1); cut(x0, a + 1, x1, z1); }
  };
  cut(0, 0, 20, 12); cut(22, 0, 34, 20); cut(14, 22, 34, 34); cut(0, 14, 12, 34);
  for (let i = 0; i <= 21; i++) { main.add(i + ',13'); main.add(N - 1 - i + ',21'); main.add('21,' + i); main.add('13,' + (N - 1 - i)); }
  return { lots, own, main };
}
const TINTS = ['#b9b2a2', '#a7b0a4', '#c0a894', '#9aa7ab', '#b3a08c', '#a9a296', '#c4bfae', '#8f9c96'];
const court = (i, k) => i >= 14 && i <= 20 && k >= 14 && k <= 20;

/* ---------- painted surfaces ---------- */
// 16 wall panels, 4 m by 3 m each. Alpha marks glass, which the shader lights room by room.
function panels() {
  const T = 256, S = T * 4, [a, x] = cv(S, S), [m, y] = cv(S, S), r = rng(909);
  y.fillStyle = '#fff';
  for (let n = 0; n < 16; n++) {
    x.save(); y.save();
    for (const q of [x, y]) { q.translate((n % 4) * T, (n >> 2) * T); q.beginPath(); q.rect(0, 0, T, T); q.clip(); }
    const box = (c, X, Y, w, h) => { x.fillStyle = c; x.fillRect(X, Y, w, h); };
    box(['#b8b3a6', '#a9a79d', '#bcb09c', '#a6aaa2'][n % 4], 0, 0, T, T);
    for (let i = 0; i < 900; i++) box(`rgba(${r() > .5 ? '255,250,235' : '10,14,10'},${r() * .08})`, r() * T, r() * T, 2 + r() * 9, 1 + r() * 5);
    const glass = (X, Y, w, h, room = '#7c8278') => { // a room seen through dirty glass
      box(room, X, Y, w, h); const g = x.createLinearGradient(0, Y, 0, Y + h); g.addColorStop(0, 'rgba(255,255,235,.5)'); g.addColorStop(.5, 'rgba(120,120,100,.1)'); g.addColorStop(1, 'rgba(0,0,0,.5)'); x.fillStyle = g; x.fillRect(X, Y, w, h);
      if (r() < .5) { x.fillStyle = `hsla(${r() * 360 | 0},45%,55%,.75)`; const c = w * (.2 + r() * .35); x.fillRect(r() < .5 ? X : X + w - c, Y, c, h); }
      for (let i = 0; i < 4; i++) box('rgba(20,20,16,.55)', X + r() * w * .8, Y + h * (.55 + r() * .3), w * (.08 + r() * .14), h * .4);
      x.fillStyle = '#000'; y.fillRect(X, Y, w, h);
    };
    const bars = (X, Y, w, h, step = 11) => { x.fillStyle = 'rgba(38,40,36,.9)'; for (let i = 0; i <= w; i += step) { x.fillRect(X + i, Y, 2, h); y.clearRect(X + i, Y, 2, h); } for (let j = 0; j <= h; j += h / 3) { x.fillRect(X, Y + j, w, 3); y.clearRect(X, Y + j, w, 3); } };
    const frame = (X, Y, w, h, c = '#5d6a66') => { x.strokeStyle = c; x.lineWidth = 6; x.strokeRect(X, Y, w, h); };
    if (n < 8) {
      if (n === 0) { glass(22, 58, 92, 92); frame(22, 58, 92, 92); glass(140, 58, 92, 92); frame(140, 58, 92, 92); bars(22, 58, 92, 92); }
      if (n === 1) { glass(14, 46, 228, 100); for (let i = 0; i < 6; i++) box('#6c7a74', 14 + i * 45, 46, 5, 100); box('#8b9a8e', 8, 146, 240, 66); for (let i = 0; i < 14; i++) box('rgba(0,0,0,.16)', 10 + i * 17, 148, 4, 62); }
      if (n === 2) { glass(40, 44, 70, 130); bars(40, 44, 70, 130, 13); box('#4b5854', 142, 40, 66, 180); box('#37423f', 150, 50, 50, 80); x.fillStyle = '#d8c25a'; x.fillRect(196, 134, 6, 10); }
      if (n === 3) { glass(18, 60, 60, 80); glass(98, 60, 60, 80); glass(178, 60, 60, 80); for (const q of [18, 98, 178]) frame(q, 60, 60, 80, '#7d5b43'); }
      if (n === 4) { for (let j = 0; j < 16; j++) for (let i = 0; i < 9; i++) { x.strokeStyle = 'rgba(40,24,18,.6)'; x.strokeRect(i * 32 - (j % 2) * 16, j * 16, 32, 16); x.fillStyle = `rgba(110,54,38,${.35 + r() * .4})`; x.fillRect(i * 32 - (j % 2) * 16, j * 16, 31, 15); } glass(82, 60, 92, 88); frame(82, 60, 92, 88, '#cfc8b4'); bars(82, 60, 92, 88); }
      if (n === 5) { for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { box(`rgba(${120 + r() * 50 | 0},${150 + r() * 40 | 0},150,.5)`, i * 32 + 1, j * 32 + 1, 30, 30); } glass(30, 52, 196, 84); frame(30, 52, 196, 84); box('#5d6a66', 124, 52, 6, 84); }
      if (n === 6) { glass(26, 56, 80, 76); frame(26, 56, 80, 76); box('#3a3f3b', 140, 56, 86, 76); for (let j = 0; j < 9; j++) box('#6d736c', 142, 59 + j * 8, 82, 4); }
      if (n === 7) { glass(10, 34, 236, 128); bars(10, 34, 236, 128, 16); box('#74807a', 4, 162, 248, 14); }
    } else if (n < 12) {
      if (n === 8) for (let i = 0; i < 5; i++) { box('#59635f', 24 + i * 44, 0, 13, T); box('rgba(255,255,255,.18)', 26 + i * 44, 0, 3, T); box('#3f4744', 20 + i * 44, 70 + i * 20, 21, 10); }
      if (n === 9) for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) { box('#6d7672', 26 + i * 42, 50 + j * 52, 34, 42); box('#d9ddd0', 34 + i * 42, 58 + j * 52, 18, 12); }
      if (n === 10) for (let i = 0; i < 9; i++) { x.save(); x.translate(r() * 220, 70 + r() * 110); x.rotate((r() - .5) * .3); box(['#d8d0b8', '#a8584c', '#b9a468', '#8fa3a0', '#d9d3c2'][r() * 5 | 0], 0, 0, 24 + r() * 18, 32 + r() * 22); for (let j = 0; j < 4; j++) box('rgba(20,20,20,.5)', 5, 8 + j * 9, 24, 3); x.restore(); }
      if (n === 11) { box('#2e3432', 62, 62, 130, 100); for (let j = 0; j < 10; j++) box('#70786f', 64, 65 + j * 10, 126, 5); }
    } else {
      if (n === 12) { box('#5e6b70', 14, 34, 228, 222); for (let j = 0; j < 22; j++) box('rgba(0,0,0,.28)', 14, 36 + j * 10, 228, 3); x.font = `italic 900 30px ${FONTS.F2}`; x.textAlign = 'center'; x.fillStyle = 'rgba(210,190,150,.75)'; x.fillText('24H', 70, 120, 90); x.strokeStyle = 'rgba(190,70,110,.7)'; x.lineWidth = 5; x.beginPath(); x.moveTo(120, 215); for (let i = 0; i < 12; i++) x.quadraticCurveTo(110 + r() * 110, 130 + r() * 90, 110 + r() * 110, 140 + r() * 80); x.stroke(); }
      if (n === 13) { box('#4a5450', 70, 40, 116, 216); glass(82, 54, 92, 96); bars(82, 54, 92, 190, 12); box('#b5402c', 30, 90, 24, 90); box('#e3c25a', 36, 98, 12, 74); }
      if (n > 13) { // shop shelves behind a counter
        glass(6, 26, 244, 226, n === 14 ? '#b9b294' : '#94a8a0');
        for (let j = 0; j < 4; j++) { box('#4d463a', 14, 74 + j * 36, 228, 5); for (let i = 0; i < 19; i++) box(`hsl(${[8, 40, 52, 150, 200, 345][r() * 6 | 0]},${40 + r() * 30 | 0}%,${42 + r() * 28 | 0}%)`, 16 + i * 12, 52 + j * 36 + r() * 6, 9, 21); }
        box('#5b4a38', 6, 206, 244, 46); box('#fff', 60, 34, 136, 7);
      }
    }
    for (let i = 0; i < 13; i++) { const X = r() * T, h = 40 + r() * 190, g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, `rgba(30,26,16,${.12 + r() * .3})`); g.addColorStop(1, 'rgba(30,26,16,0)'); x.fillStyle = g; x.fillRect(X, r() * 60, 3 + r() * 14, h); } // rain streaks
    box('rgba(20,18,12,.5)', 0, T - 9, T, 9); box('rgba(255,250,230,.12)', 0, 0, T, 5);
    x.restore(); y.restore();
  }
  const d = x.getImageData(0, 0, S, S).data, k = y.getImageData(0, 0, S, S).data, o = new Uint8Array(S * S * 4);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const s = (j * S + i) * 4, t = ((S - 1 - j) * S + i) * 4; o[t] = d[s]; o[t + 1] = d[s + 1]; o[t + 2] = d[s + 2]; o[t + 3] = k[s + 3]; }
  const t = new THREE.DataTexture(o, S, S); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}
export const panelUV = n => { const a = (n % 4) / 4, b = 1 - ((n >> 2) + 1) / 4, e = .004; return [[a + e, b + e], [a + .25 - e, b + e], [a + .25 - e, b + .25 - e], [a + e, b + .25 - e]]; };

// 16 hanging signs and 8 shop boards. Dentists, noodles and fishballs, as the alleys would have it.
const TALL = ['牙科', '魚蛋', '麻雀館', '冰室', '藥房', '五金', '理髮', '電器', '燒臘', '粥麵', '當舖', '茶樓', '診所', '裁縫', '唱片', '夜總會'];
const WIDE = [ /* the last eight hang below the street */ '樓梯 STAIRS', '九龍冰室 CAFE', '魚蛋大王 FISHBALLS', '電視維修 TV REPAIR', '五金水電 HARDWARE', '涼茶 HERBAL TEA', '理髮 BARBER 24H', '粥粉麵飯 NOODLES', '電梯 LIFT', '下城 LOWER WARREN', '出口 STREET', '地下 B1 / SUMP', '點心 DIM SUM', '車仔麵 CART NOODLES', '奶茶 MILK TEA', '串燒 SKEWERS'];
const NEON = ['#ff4a5c', '#48ffd0', '#ffd24a', '#ff5fc0', '#5fc8ff', '#a8ff5a', '#ff8a3a', '#f4f1dc'];
function signs() {
  const [c, x] = cv(2048, 1024); x.textAlign = 'center'; x.textBaseline = 'middle';
  const cjk = '"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';
  TALL.forEach((s, i) => { x.save(); x.translate(i * 128, 0); x.fillStyle = ['#2a0a0e', '#08201c', '#241a06', '#0a1626'][i % 4]; x.fillRect(0, 0, 128, 512); x.strokeStyle = x.fillStyle = x.shadowColor = NEON[i % 8]; x.lineWidth = 6; x.shadowBlur = 16; x.strokeRect(11, 11, 106, 490); const st = Math.min(150, 460 / s.length); x.font = `900 ${Math.min(94, st * .84)}px ${cjk}`; [...s].forEach((h, j) => x.fillText(h, 64, 256 + (j - (s.length - 1) / 2) * st)); x.restore(); });
  WIDE.forEach((s, i) => { x.save(); x.translate((i % 4) * 512, 512 + (i >> 2) * 128); const g = ['#b3261e', '#0f5c4a', '#d9a520', '#1c3f7a'][i % 4]; x.fillStyle = g; x.fillRect(0, 0, 512, 128); x.fillStyle = x.shadowColor = i % 4 === 2 ? '#3a0f08' : '#fff3d0'; x.shadowBlur = i % 4 === 2 ? 0 : 10; fit(x, s, 470, 60, cjk, '900'); x.fillText(s, 256, 66); x.restore(); });
  return tex(c);
}
const tallUV = i => { const a = i / 16, e = .001; return [[a + e, 1 / 2 + e], [a + 1 / 16 - e, 1 / 2 + e], [a + 1 / 16 - e, 1 - e], [a + e, 1 - e]]; };
const wideUV = i => { const a = (i % 4) / 4, b = 1 / 2 - ((i >> 2) + 1) / 8, e = .001; return [[a + e, b + e], [a + .25 - e, b + e], [a + .25 - e, b + 1 / 8 - e], [a + e, b + 1 / 8 - e]]; };

/* ---------- build ---------- */
export function buildWarren(scene, city) {
  const r = rng(1993), pick = a => a[r() * a.length | 0], { lots, own, main } = plan(r), world = city.world, light = city.addLight;
  /* lifts: one-cell shafts whose doors open on a main alley. i, k, the way the doors face */
  const LIFTS = [{ i: 20, k: 10, dx: 1, dz: 0 }, { i: 10, k: 14, dx: 0, dz: -1 }, { i: 22, k: 22, dx: 0, dz: -1 }];
  for (const l of LIFTS) { l.lot = lots[own[l.i][l.k]]; l.lot.h = l.i === 10 ? TIERS[3] : TOP; }
  // solid[i][k][j] is 1 where storey j is built.
  const solid = Array.from({ length: N }, (_, i) => Array.from({ length: N }, (_, k) => new Uint8Array(TOP).fill(1, 0, own[i][k] < 0 ? 0 : lots[own[i][k]].h)));
  const has = (i, j, k) => i >= 0 && k >= 0 && i < N && k < N && j >= 0 && j < TOP && !!solid[i][k][j];
  const alley = (i, k) => i >= 0 && k >= 0 && i < N && k < N && own[i][k] < 0 && !court(i, k);

  /* stairs: a two-cell shaft cut into a lot beside a main alley, from the ground to the roof */
  const stairs = [], front = new Set();
  const stair = (row, s, from, to) => {
    const ok = [];
    for (let i = from; i <= to; i++) { const a = own[i]?.[row + s], b = own[i]?.[row + 2 * s]; if (a >= 0 && a === b && own[i - 1]?.[row + s] === a && own[i + 1]?.[row + s] === a) ok.push(i); }
    const i = ok[r() * ok.length | 0], lot = lots[own[i][row + s]];
    lot.h = STAIR;
    for (let a = lot.x0; a <= lot.x1; a++) for (let k = lot.z0; k <= lot.z1; k++) solid[a][k].fill(0).fill(1, 0, STAIR);
    solid[i][row + s].fill(0); solid[i][row + 2 * s].fill(0);
    stairs.push({ i, k: row, s, lot }); front.add(i + ',' + row);
  };
  stair(13, -1, 3, 11); stair(21, 1, 23, 31); stair(13, 1, 1, 10);

  for (const l of LIFTS) { solid[l.i][l.k].fill(0); front.add(l.i + l.dx + ',' + (l.k + l.dz)); }

  /* upper floors that close over the alleys. Storeys 0-1 and the walkways stay open, so there is always a way through */
  const roofed = [];
  for (let i = 0; i < N; i++) for (let k = 0; k < N; k++) {
    if (!alley(i, k) || front.has(i + ',' + k)) continue;
    const ew = own[i - 1]?.[k] >= 0 && own[i + 1]?.[k] >= 0, ns = own[i]?.[k - 1] >= 0 && own[i]?.[k + 1] >= 0;
    if (ew === ns) continue; // only between two facing lots
    const A = lots[ew ? own[i - 1][k] : own[i][k - 1]], B = lots[ew ? own[i + 1][k] : own[i][k + 1]], q = (ew ? k : i) >> 1, h = Math.abs(Math.sin(q * 12.7 + (ew ? i : k) * 78.2) * 4375.5) % 1;
    const wide = main.has(i + ',' + k);
    let bits = 0;
    if (h < (wide ? .3 : .42)) bits |= (h < .2 ? 0b1100 : 0b111100);
    if (h > .62 && h < (wide ? .8 : .95)) bits |= h < .75 ? 0b11 << 8 : 0b1 << 8;
    // Higher up the bridges between towers thin out, so some light still falls down the gaps.
    const low = Math.min(A.h, B.h); let any = false;
    for (let j = 0; j < low; j++) {
      const band = Math.floor(j / 12), g = Math.abs(Math.sin(q * 7.3 + band * 41.7 + (ew ? i : k) * 19.1) * 9631.7) % 1, part = j % 12;
      if (j < 12 ? bits >> j & 1 : g < (wide ? .16 : .3) && part > 7 && part < 9 + g * 12) if (!(railCell(i, k) && j >= railFloor(k) && j < RAILTOP)) { solid[i][k][j] = 1; any = true; }
    }
    if (any) roofed.push([i, k]);
  }
  /* passages driven straight through some lots, one storey high */
  for (const lot of lots) {
    if (stairs.some(s => s.lot === lot) || r() > .55) continue; // lots with a lift lose theirs again below
    const w = lot.x1 - lot.x0, d = lot.z1 - lot.z0, j = pick([3, 4, 6, 6, 9]), alongX = r() < .5;
    if (alongX) { const k = lot.z0 + 1 + (r() * Math.max(1, d - 1) | 0); for (let i = lot.x0; i <= lot.x1; i++) solid[i][k][j] = 0; lot.pass = { j, k }; }
    else { const i = lot.x0 + 1 + (r() * Math.max(1, w - 1) | 0); for (let k = lot.z0; k <= lot.z1; k++) solid[i][k][j] = 0; lot.pass = { j, i }; }
  }
  /* open-fronted shops: one ground cell hollowed out */
  const shops = [];
  for (const lot of lots) for (let n = 0; n < 2; n++) {
    const a = r() * 4 | 0, [dx, dz] = DIRS[a], i = dx ? (dx > 0 ? lot.x1 : lot.x0) : lot.x0 + 1 + (r() * Math.max(1, lot.x1 - lot.x0 - 1) | 0), k = dz ? (dz > 0 ? lot.z1 : lot.z0) : lot.z0 + 1 + (r() * Math.max(1, lot.z1 - lot.z0 - 1) | 0);
    if (!has(i, 0, k) || has(i + dx, 0, k + dz) || !has(i - dx, 0, k - dz) || !has(i + dz, 0, k + dx) || !has(i - dz, 0, k - dx) || r() < .25) continue;
    solid[i][k][0] = 0; shops.push({ i, k, a, dx, dz });
  }

  /* a club hidden in the bottom two storeys of one large lot. The shell stays solid to look at; js/den.js fits out the room */
  const den = (() => {
    const lot = lots.find(l => l.x1 - l.x0 === 5 && l.z1 - l.z0 === 5 && !l.pass && !stairs.some(s => s.lot === l)), k = lot?.z1 + 1;
    const i = lot && [3, 2, 4, 1].map(n => lot.x0 + n).find(i => alley(i, k) && !has(i, 0, k));
    if (i == null) return null;
    for (let n = shops.length; n--;) if (own[shops[n].i][shops[n].k] === lots.indexOf(lot)) { solid[shops[n].i][shops[n].k][0] = 1; shops.splice(n, 1); }
    return { lot, i, k: lot.z1, x: X0 + (lot.x0 + 3) * C, z: Z0 + (lot.z0 + 3) * C, half: 12, y: G0, top: level(2), door: v3(cx(i), G0, Z0 + k * C), gap: 1.8, high: 2.4 };
  })();

  /* more ways through higher up, for anyone flying */
  { const q = rng(77);
    for (const lot of lots) for (let j = 13 + (q() * 6 | 0); j < lot.h - 3; j += 8 + (q() * 9 | 0)) {
      const w = lot.x1 - lot.x0, d = lot.z1 - lot.z0, alongX = q() < .5, o = 1 + (q() * Math.max(1, (alongX ? d : w) - 1) | 0), tall = q() < .4 ? 2 : 1;
      if (stairs.some(s => s.lot === lot)) continue;
      for (let n = 0; n <= (alongX ? w : d); n++) for (let e = 0; e < tall; e++) solid[alongX ? lot.x0 + n : lot.x0 + o][alongX ? lot.z0 + o : lot.z0 + n][j + e] = 0;
    }
  }
  /* the shaft walls must stay whole */
  for (const l of LIFTS) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const i = l.i + a, k = l.k + b; if ((a || b) && lots[own[i]?.[k]] === l.lot) for (let j = 0; j < l.lot.h; j++) if (!shops.some(s => s.i === i && s.k === k && !j)) solid[i][k][j] = 1; }
  /* the way through for the Rust Line, storeys 6 and 7, dropping as it leaves */
  for (let k = 0; k < N; k++) for (let i = 16; i <= 18; i++) if (railCell(i, k)) solid[i][k].fill(0, railFloor(k), RAILTOP);

  /* ---- colliders ---- */
  const storey = (lot, j) => { let s = ''; for (let k = lot.z0; k <= lot.z1; k++) for (let i = lot.x0; i <= lot.x1; i++) s += +has(i, j, k); return s; };
  const block = (i0, i1, k0, k1, j0, j1) => { // sides buried in the same wall must never push anyone along it
    const buried = (di, dk) => { for (let i = i0; i <= i1; i++) for (let k = k0; k <= k1; k++) if ((di > 0 ? i === i1 : di < 0 ? i === i0 : true) && (dk > 0 ? k === k1 : dk < 0 ? k === k0 : true) && !has(i + di, j0, k + dk)) return false; return true; };
    world.box(X0 + (i0 + i1 + 1) * C / 2, Z0 + (k0 + k1 + 1) * C / 2, (i1 - i0 + 1) * C, (k1 - k0 + 1) * C, level(j0), level(j1), { e: buried(1, 0), w: buried(-1, 0), s: buried(0, 1), n: buried(0, -1) });
  };
  for (const lot of lots) for (let j = lot === den?.lot ? 2 : 0; j < lot.h;) {
    const s = storey(lot, j); let e = j + 1; while (e < lot.h && storey(lot, e) === s) e++;
    const w = lot.x1 - lot.x0 + 1, d = lot.z1 - lot.z0 + 1, free = [...s].map(Number);
    for (let k = 0; k < d; k++) for (let i = 0; i < w; i++) {
      if (!free[k * w + i]) continue;
      let a = i; while (a + 1 < w && free[k * w + a + 1]) a++;
      let b = k; while (b + 1 < d && free.slice((b + 1) * w + i, (b + 1) * w + a + 1).every(Boolean)) b++;
      for (let q = k; q <= b; q++) for (let p = i; p <= a; p++) free[q * w + p] = 0;
      block(lot.x0 + i, lot.x0 + a, lot.z0 + k, lot.z0 + b, j, e);
    }
    j = e;
  }
  for (const [i, k] of roofed) for (let j = 0; j < TOP; j++) if (has(i, j, k)) { let e = j; while (has(i, e, k)) e++; block(i, i, k, k, j, e); j = e; }

  /* ---- walls, ceilings and roofs ---- */
  const W = new GB(), K = new GB(), S = new GB(), D = new GB(), grime = rgb('#6f6d62'), dark = rgb('#2b2f2c'), rust = rgb('#6e4630'), steel = rgb('#7e8a86'), bulbs = ['#ffb45e', '#c8ffd8', '#ffb45e', '#ff6a8a', '#7fe8ff'];
  // Crates, gas bottles, buckets and stools against the walls. Too small to block anyone.
  const junk = (x, z, dx, dz, a) => {
    const q = r(); K.at(x + dx * .28, G0, z + dz * .28, a * Math.PI / 2);
    if (q < .4) { let y = 0; for (let n = 0; n < 1 + (r() * 4 | 0); n++) { K.box((r() - .5) * .1, y, 0, .55, .3, .42, rgb(pick(['#8c5a34', '#3f6f8c', '#a83f34', '#6a7a4a', '#b99a5a']))); y += .31; } }
    else if (q < .6) for (const s of [-.18, .18]) K.cyl(s, 0, .75, 0, .14, .14, 7, rgb(pick(['#9a9a92', '#b5402c', '#4f6f6a'])));
    else if (q < .8) { K.box(0, .4, .1, .36, .05, .36, rgb(pick(['#c9382c', '#2f7fae', '#d9a52a']))); for (const s of [-1, 1]) for (const e of [-1, 1]) K.box(s * .14, 0, .1 + e * .14, .04, .4, .04, dark); world.seat(x + dx * .28 + Math.sin(a * Math.PI / 2) * .1, G0 + .45, z + dz * .28 + Math.cos(a * Math.PI / 2) * .1, a * Math.PI / 2); }
    else K.box(0, 0, 0, .7 + r() * .5, .9 + r() * .5, .4, rgb(pick(['#5c6a66', '#6f5a48', '#4a5a6a'])));
    K.home();
  };
  // Dishes, aerials and everything else nobody ever took down. A separate stream of chance, so the plan stays as it was.
  const old = rng(6117), any = a => a[old() * a.length | 0], stuck = new GB(), papers = [], relics = { dish: [], yagi: [], meters: [], loom: [], duct: [], weeds: [], bags: [], heap: [], dangle: [], mast: [], roofDish: [] };
  const OFFWHITE = ['#c9c6b8', '#b3ab96', '#d6d2c4', '#9aa39e', '#a8967c', '#7f8a88'];
  const cages = [], acs = [], pipes = [], dry = [], tubes = [], rnd = () => r();
  for (let i = 0; i < N; i++) for (let k = 0; k < N; k++) for (let j = 0; j < TOP; j++) {
    if (!has(i, j, k)) continue;
    const y = level(j), x = cx(i), z = cz(k), id = own[i][k], lot = id >= 0 ? lots[id] : lots[own[i - 1]?.[k] >= 0 ? own[i - 1][k] : own[i][k - 1]], tint = rgb(TINTS[lot.tint]);
    DIRS.forEach(([dx, dz], a) => {
      if (has(i + dx, j, k + dz)) return;
      const px = x + dx * 2, pz = z + dz * 2, tx = dz, tz = -dx, q = r(), shop = j === 0 && shops.find(s => s.i === i + dx && s.k === k + dz);
      const passage = own[i + dx]?.[k + dz] >= 0; // inside a tunnel, a stair or a shop
      const n = shop ? 14 + (r() * 2 | 0) : passage ? 8 + (r() * 4 | 0) : j === 0 ? pick([12, 13, 13, 8, 9, 10, 11, 11, 14, 15, 11]) : q < .2 ? pick([8, 8, 9, 10, 11, 11, 11]) : q < .72 ? (r() < .5 ? lot.look : (lot.look + 3) % 8) : r() * 8 | 0;
      const lit = shop ? .8 + r() * .2 : n > 13 ? .75 + r() * .2 : n < 8 && r() < .46 ? .35 + r() * .6 : 0, c = (f => tint.map(v => v * f))(.78 + r() * .34);
      const p = (s, yy) => v3(px + tx * s * 2, yy, pz + tz * s * 2);
      const doorway = den && j === 0 && a === 0 && i === den.i && k === den.k;
      if (doorway) { // bare wall round the hole
        const [A, B] = [panelUV(11)[0], panelUV(11)[2]], w = den.gap / 4, h = den.high / F;
        for (const [s0, s1, y0, y1] of [[-1, -w, 0, 1], [w, 1, 0, 1], [-w, w, h, 1]]) { const u = s => A[0] + (B[0] - A[0]) * (s + 1) / 2, t = q => A[1] + (B[1] - A[1]) * q; W.quad(p(s0, y + y0 * F), p(s1, y + y0 * F), p(s1, y + y1 * F), p(s0, y + y1 * F), v3(dx, 0, dz), [[u(s0), t(y0)], [u(s1), t(y0)], [u(s1), t(y1)], [u(s0), t(y1)]], c, 0); }
      } else W.quad(p(-1, y), p(1, y), p(1, y + F), p(-1, y + F), v3(dx, 0, dz), panelUV(n), c, lit);
      if (passage || doorway || (i > 14 && i < 20 && j >= railFloor(k) && j < RAILTOP)) return;
      {
        const e = (old() - .5) * 2.6, on = (s, yy, o) => [px + tx * s + dx * o, yy, pz + tz * s + dz * o, a * Math.PI / 2], q = old(), walk = WALKS.includes(j), k2 = j > 14 ? .55 : 1;
        if (j > 0 && !walk && q < .17 * k2) relics.dish.push([...on(e, y + 1 + old() * .9, 0), .8 + old() * .75, any(OFFWHITE)]);
        else if (j > 0 && !walk && q < .25 * k2) relics.yagi.push([...on(e, y + .9, 0), .8 + old() * .4]);
        if (old() < (j < 3 ? .34 : .1 * k2)) relics.loom.push([...on(0, y + 2.55 + old() * .3, 0), 1, any(['#6b7470', '#8c7a5e', '#59646a'])]);
        if (old() < (j < 8 ? .11 : .03)) relics.weeds.push([...on(e, y + (old() < .5 ? .06 : 2.9), 0), .8 + old() * .9]);
        if (j === 0 && !shop) {
          if (old() < .2) relics.meters.push([...on(e * .4, G0, 0), 1, any(['#8f958c', '#a39a82', '#76827e'])]);
          else if (old() < .16) relics.duct.push([...on(e * .8, 0, 0), 1, any(['#8f9490', '#7d7a70', '#a09a8a'])]);
          if (old() < .15) (old() < .72 ? relics.bags : relics.heap).push([...on(e * .5, G0, 0), .72 + old() * .2, any(['#8a8f86', '#5d5448', '#3c4042'])]);
        }
        const paper = (kind, w, h, yy, o = .012 + old() * .012) => { if (lit && n > 13) return; const [X, Y, Z, R] = on(e * .7, yy, o), f = .62 + old() * .4; paste(stuck, X, Y, Z, R, w, h, any(DECAL[kind]), [f, f, f]); if (kind !== 'leak') papers.push([X, Y, Z, w * .4]); };
        if (j < 16) { if (old() < .13) paper('hole', 1.3 + old() * 1.3, 1.1 + old(), y + .8 + old() * 1.3); if (old() < .2) paper('leak', 1.2 + old() * 1.8, 2.2, y + 1.9, .03); }
        if (j === 0 && !shop) { if (old() < .3) paper('bills', 1.3, 1.3, y + 1.45); if (old() < .22) paper('poster', .95, .95, y + 1.6); if (old() < .2) paper('tag', 1.8, 1.5, y + 1.35); if (old() < .06) paper('plate', .6, .6, y + 1.9); }
        else if (j < 5 && old() < .06) paper('tag', 2.2, 1.9, y + 1.4);
      }
      if (j > 14 && r() < .62) return; // fewer fittings where nobody looks closely
      const at = (s, yy, o) => [px + tx * s + dx * o, yy, pz + tz * s + dz * o, a * Math.PI / 2];
      if (j > 0 && n < 8) { if (r() < .44) cages.push([...at((r() - .5) * 1.1, y + .35, 0), 1, pick(['#8a8f86', '#6f7c78', '#93806a', '#5e6a66'])]); else if (r() < .72) acs.push([...at((r() - .5) * 2.6, y + .3 + r() * .3, 0), 1, pick(['#d8d6c8', '#b9b8aa', '#c9c2ac'])]); }
      if (j > 1 && r() < .17) dry.push([...at((r() - .5) * 2, y + 2.3, 0), .8 + r() * .3, pick(['#d9d4c4', '#c9574a', '#5f8fa8', '#d9b84a', '#7a9a72', '#c98aa0'])]);
      if (j === 0 && n > 13) light(px + dx * 1.6, pz + dz * 1.6, 7, r() < .6 ? '#ffc070' : '#d8ffe0', .7);
      if (j === 0 && n < 13 && r() < .5) junk(px + tx * (r() - .5) * 2.6, pz + tz * (r() - .5) * 2.6, dx, dz, a);
      if (j === 0 && r() < .42) pipes.push([px + tx * 1.7 + dx * .16, 0, pz + tz * 1.7 + dz * .16, a * Math.PI / 2, 1, pick(['#7e6a58', '#6f7c78', '#8a8f86'])]);
    });
    if (!has(i, j - 1, k) && j > 0) { K.quad(v3(x - 2, y, z - 2), v3(x + 2, y, z - 2), v3(x + 2, y, z + 2), v3(x - 2, y, z + 2), v3(0, -1, 0), undefined, dark); if (r() < (j < 15 ? .4 : .15)) tubes.push([x, y - .08, z, r() < .5 ? 0 : Math.PI / 2]); if (j < 12 && !railCell(i, k) && old() < .22) relics.dangle.push([x, y - .02, z, old() < .5 ? 0 : Math.PI / 2, .5 + old() * .3]); }
    if (!has(i, j + 1, k)) K.flat(x, y + F, z, 4, 4, (f => grime.map(v => v * f))(.72 + r() * .3));
  }
  for (const s of shops) { // counter, board and light
    const x = cx(s.i), z = cz(s.k), ry = s.a * Math.PI / 2, n = (r() * 8 | 0) || 5; // 0 is for the stairs
    K.at(x, G0, z, ry).box(.5, 0, 1.35, 2.7, .95, .55, pick([rgb('#7a5a3c'), steel, rgb('#8c3a2c')])).box(.5, .95, 1.35, 2.8, .05, .65, rgb('#c9c4b2')).home();
    const c = v3(x + s.dx * 1.35 + Math.cos(ry) * .5, 0, z + s.dz * 1.35 - Math.sin(ry) * .5);
    world.box(c.x, c.z, s.dx ? .55 : 2.7, s.dx ? 2.7 : .55, G0, G0 + 1);
    S.at(x + s.dx * 2.12, level(1) - .55, z + s.dz * 2.12, ry).quad(v3(-1.9, 0, 0), v3(1.9, 0, 0), v3(1.9, .95, 0), v3(-1.9, .95, 0), v3(0, 0, 1), wideUV(n), [1, 1, 1], .95).home();
    K.at(x + s.dx * 2, level(1) - .6, z + s.dz * 2, ry).box(0, -.12, .5, 3.9, .06, 1, rgb(pick(['#a83a2c', '#2f6a5a', '#b88a2c', '#3f5f86']))).home();
    light(x + s.dx * 3, z + s.dz * 3, 6, pick(['#ffc070', '#d8ffe0', '#ffd8a0']), .75);
  }

  /* ---- stairs, all the way from the lowest street to the roof ---- */
  const hits = []; // colliders from the street down. They stand in both worlds
  const hit = (x, z, w, d, y0, y1, buried) => hits.push({ x, z, hx: w / 2, hz: d / 2, y0, y1, buried });
  const flights = (g, lamps, x, edge, s, f0, f1, box) => { // two lanes, u across and v into the building
    const put = (u0, u1, v0, v1, y, h, c, solid = true) => { const a = x + (u0 + u1) / 2, b = edge + s * (v0 + v1) / 2; g.box(a, y - h, b, u1 - u0, h, v1 - v0, c, 0, { skip: 'B' }); if (solid) box(a, b, u1 - u0, v1 - v0, y - h, y); };
    for (let f = f0; f < f1; f++) {
      const y = level(f), even = f % 2 === 0, u = even ? [.06, 1.9] : [2.1, 3.94];
      for (let n = 0; n < 14; n++) { const v = even ? 2 + n * 2 / 7 : 6 - (n + 1) * 2 / 7; put(u[0], u[1], v, v + 2 / 7, y + F / 14 * (n + 1), .3, grime.map(q => q * (n % 2 ? 1 : .86))); }
      if (f !== -1) put(0, 4, even ? 6 : 0, even ? 8 : 2, y + F, .2, grime);
      for (let n = 0; n < 5; n++) put(1.98, 2.02, 2.4 + n * .8, 2.44 + n * .8, y + 1.2 + (even ? .8 + n * .6 : 3.2 - n * .6), 1, steel, false);
      lamps.push([x + 2, y + F - .3 - (f === -1 ? .3 : 0), edge + s * (even ? 7.6 : .5), 0]);
    }
  };
  for (const { i, k, s } of stairs) {
    const x = X0 + i * C, edge = Z0 + (s > 0 ? k + 1 : k) * C;
    flights(K, tubes, x, edge, s, 0, STAIR, (...a) => world.box(...a));
    S.at(x + 2, G0 + 2.45, edge - s * .06, s > 0 ? Math.PI : 0).quad(v3(-1.3, 0, 0), v3(1.3, 0, 0), v3(1.3, .5, 0), v3(-1.3, .5, 0), v3(0, 0, 1), wideUV(0), [1, 1, 1], .95).home();
    light(x + 2, edge + s * 3, 7, '#c8ffd8', .8);
  }

  /* ---- walkways along the main alleys, a ring round the courtyard, planks between roofs ---- */
  const slab = (x, z, w, d, y) => { K.box(x, y - .14, z, w, .14, d, rgb('#5c6260'), 0, { skip: 'B' }); world.box(x, z, w, d, y - .14, y); };
  for (const storey of WALKS) for (const key of main) {
    const [i, k] = key.split(',').map(Number), y = level(storey), x = cx(i), z = cz(k), ew = main.has(i - 1 + ',' + k) || main.has(i + 1 + ',' + k), ns = main.has(i + ',' + (k - 1)) || main.has(i + ',' + (k + 1));
    const crossing = storey === 6 && i > 15 && i < 19, full = front.has(key) || crossing || (ew && ns); // people walk over the rails at the crossings
    slab(x, z, full || !ns ? 4 : 2, full || !ew ? 4 : 2, y);
    if (full) continue;
    for (const s of [-1, 1]) for (const h of [.55, 1.05]) K.box(x + (ns ? s : 0), y + h, z + (ns ? 0 : s), ns ? .05 : 4, .05, ns ? 4 : .05, rust);
    for (const s of [-1, 1]) K.box(x + (ns ? s : 1.9), y, z + (ns ? 1.9 : s), .06, 1.1, .06, rust);
    if (r() < .5) tubes.push([x, y - .2, z, ns ? Math.PI / 2 : 0]);
  }
  for (let i = 1; i < N - 1; i++) for (let k = 1; k < N - 1; k++) {
    if (!alley(i, k) || r() > .16) continue;
    for (const [dx, dz] of [[1, 0], [0, 1]]) { const a = own[i - dx][k - dz], b = own[i + dx][k + dz]; if (a < 0 || b < 0 || lots[a].h !== lots[b].h || has(i, lots[a].h - 1, k)) continue; slab(cx(i), cz(k), dx ? 4.6 : 1.1, dx ? 1.1 : 4.6, level(lots[a].h) + .12); break; }
  }

  /* ---- alleys: bulbs, wires, hanging signs ---- */
  const wire = (a, b, sag, c = [.05, .06, .055]) => { let p = a; for (let n = 1; n <= 6; n++) { const t = n / 6, q = a.clone().lerp(b, t); q.y -= Math.sin(t * Math.PI) * sag; K.quad(p, q, q.clone().add(v3(0, .045, 0)), p.clone().add(v3(0, .045, 0)), v3(b.z - a.z, 0, a.x - b.x).normalize(), undefined, c); p = q; } };
  for (let i = 0; i < N; i++) for (let k = 0; k < N; k++) {
    if (!alley(i, k)) continue;
    const ew = own[i - 1]?.[k] >= 0 && own[i + 1]?.[k] >= 0, ns = own[i]?.[k - 1] >= 0 && own[i]?.[k + 1] >= 0, x = cx(i), z = cz(k);
    if ((i * 7 + k * 3) % 3 === 0) { const c = pick(bulbs); light(x, z, 7.5, c, .8); const y = level(2) - .5; K.box(x, y, z, .16, .2, .16, rgb(c), 1.3); if (r() < .6) city.glow.push([x, y, z, c, 1.5]); wire(v3(x - (ew ? 2 : 0), level(2), z - (ew ? 0 : 2)), v3(x + (ew ? 2 : 0), level(2), z + (ew ? 0 : 2)), .35); }
    if (ew === ns) continue;
    for (let n = 0; n < 8; n++) { const y = 4 + r() ** 1.7 * 130, o = (r() - .5) * 3.4, e = (r() - .5) * 3; if (has(i, (y / F) | 0, k) || (railCell(i, k) && y > 10 && y < 26)) continue; wire(ew ? v3(x - 2, y, z + o) : v3(x + o, y, z - 2), ew ? v3(x + 2, y + r(), z + o + e) : v3(x + o + e, y + r(), z + 2), .3 + r() * .5); }
    for (let e = 0; e < 2; e++) if (r() < .34) { // a sign that sticks out from one wall, above head height
      const n = r() * 16 | 0, y = level(1) + .3 + (r() < .3 ? 18 : 0), s = r() < .5 ? 1 : -1, h = 2.6, w = .78, o = ew ? [x + s * 1.5, z + (r() - .5) * 2] : [x + (r() - .5) * 2, z + s * 1.5];
      if (!has(i, (y / F) | 0, k) && !(railCell(i, k) && y > 10)) for (const f of [0, 1]) { S.at(o[0], y, o[1], (ew ? 0 : Math.PI / 2) + f * Math.PI).quad(v3(-w / 2, 0, .06), v3(w / 2, 0, .06), v3(w / 2, h, .06), v3(-w / 2, h, .06), v3(0, 0, 1), tallUV(n), [1, 1, 1], 1).home(); if (y < 6) light(o[0], o[1], 5.5, NEON[n % 8], .55); }
    }
  }
  /* red marks on the walls, from the old hall to the hidden door */
  const trail = [];
  if (den) {
    const open = (i, k) => i >= 0 && k >= 0 && i < N && k < N && own[i][k] < 0 && !has(i, 0, k), from = new Map([[den.i + ',' + (den.k + 1), null]]), queue = [[den.i, den.k + 1]];
    let end = null;
    while (queue.length && !end) { const [i, k] = queue.shift(); if (court(i, k)) { end = [i, k]; break; } for (const [dx, dz] of DIRS) { const q = [i + dx, k + dz], id = q.join(); if (open(...q) && !from.has(id)) { from.set(id, [i, k]); queue.push(q); } } }
    for (let c = end, n = 0; c; c = from.get(c.join()), n++) {
      const next = from.get(c.join()); if (!next || court(...c) || n % 2) continue;
      const wall = DIRS.findIndex(([dx, dz]) => has(c[0] + dx, 0, c[1] + dz) && !shops.some(s => s.i === c[0] + dx && s.k === c[1] + dz)); if (wall < 0) continue;
      const [dx, dz] = DIRS[wall]; trail.push([cx(c[0]) + dx * 1.95, G0 + 1.75, cz(c[1]) + dz * 1.95, (wall + 2) * Math.PI / 2, (next[0] - c[0]) * -dz + (next[1] - c[1]) * dx]);
    }
  }
  /* notices that know the way to the lifts and the stairs: on the ground, and on the walkways that lead to them */
  const notices = new GB(), posts = [], marks = new GB(), paint = rng(1313), tagged = []; // marks: the Goons were here, js/goonmark.js
  { const luck = rng(5309), hut = (i, k) => i > 15 && i < 19 && k > 15 && k < 19, taken = [...relics.meters, ...relics.duct, ...pipes.map(p => [p[0], G0, p[2], .3]), ...trail.map(t => [t[0], G0, t[2], .5])].map(b => [b[0], G0, b[2], b.length === 4 ? b[3] : .45]);
    if (den) taken.push([den.door.x, G0, den.door.z, 1.6]);
    for (const j of [0, ...WALKS]) {
      const open = j ? (i, k) => main.has(i + ',' + k) : (i, k) => i >= 0 && k >= 0 && i < N && k < N && own[i][k] < 0 && !has(i, 0, k) && !hut(i, k), cells = [];
      for (let i = 0; i < N; i++) for (let k = 0; k < N; k++) if (open(i, k)) cells.push([i, k]);
      const wall = (i, k, dx, dz) => has(i + dx, j, k + dz) && !(j && railCell(i, k) && j >= railFloor(k) && j < RAILTOP);
      posts.push(...post(notices, { cells, open, wall, xz: (i, k) => [cx(i), cz(k)], y: level(j), busy: j ? [] : taken, papers, r: luck, goals: [LIFTS.filter(l => j < l.lot.h).map(l => [l.i + l.dx, l.k + l.dz]), j < STAIR ? stairs.map(s => [s.i, s.k]) : []] }));
      const busy = [...(j ? [] : taken), ...posts.filter(p => Math.abs(p.y - level(j)) < 3).map(p => [p.x, level(j), p.z, .5]), ...shops.filter(s => !j).map(s => [cx(s.i), G0, cz(s.k), 1.2])]; tagged.push(...tagAlleys(marks, { cells, wall, xz: (i, k) => [cx(i), cz(k)], y: level(j), busy, papers, r: paint, often: j ? .12 : .3, apart: j ? 14 : 10 }));
    } }
  /* big signs on the outer walls, facing the streets */
  for (let n = 0; n < 130; n++) { const a = n % 4, [dx, dz] = DIRS[a], t = 1 + (r() * (N - 2) | 0), i = dx ? (dx > 0 ? N - 1 : 0) : t, k = dz ? (dz > 0 ? N - 1 : 0) : t, j = 1 + (r() ** 2 * 30 | 0); if (!has(i, j, k) || !has(i, j + 1, k) || (i > 14 && i < 20 && j > 1 && j < 9)) continue;
    const q = r() * 16 | 0, x = cx(i) + dx * 3, z = cz(k) + dz * 3; for (const f of [0, 1]) S.at(x, level(j), z, a * Math.PI / 2 + Math.PI / 2 + f * Math.PI).quad(v3(-.8, 0, .07), v3(.8, 0, .07), v3(.8, 5.2, .07), v3(-.8, 5.2, .07), v3(0, 0, 1), tallUV(q), [1, 1, 1], 1).home(); if (j < 6) light(x + dx * 2, z + dz * 2, 8, NEON[q % 8], .5); }

  /* ---- courtyard: an old hall that the towers grew round ---- */
  { const x = WARREN.x, z = WARREN.z, red = rgb('#8e2a20'), tile = rgb('#3f5a4c');
    K.box(x, G0, z, 13, .5, 10, rgb('#8c887a')); world.box(x, z, 13, 10, 0, G0 + .5);
    for (const a of [-5, -1.7, 1.7, 5]) for (const b of [-3.6, 3.6]) { K.cyl(x + a, G0 + .5, 4.4, z + b, .2, .2, 8, red); world.cyl(x + a, z + b, .22, 0, 4.4); }
    K.box(x, G0 + .5, z, 7, 3.4, 4.4, rgb('#9c8f78')); world.box(x, z, 7, 4.4, 0, 4.4);
    K.box(x, G0 + .5, z + 2.22, 1.8, 2.6, .06, red); K.box(x, 3.3, z + 2.26, 2.6, .6, .06, [1, .72, .2], .8);
    for (const s of [-1, 1]) K.quad(v3(x - 7.4, 4.3, z + s * 5.6), v3(x + 7.4, 4.3, z + s * 5.6), v3(x + 6, 7, z), v3(x - 6, 7, z), v3(0, .8, s * .6), undefined, tile);
    for (const s of [-1, 1]) K.quad(v3(x + s * 7.4, 4.3, z - 5.6), v3(x + s * 7.4, 4.3, z + 5.6), v3(x + s * 6, 7, z), v3(x + s * 6, 7, z), v3(s, .3, 0), undefined, tile);
    world.box(x, z, 13.4, 9, 4.3, 5.2); world.box(x, z, 12, 4, 5.2, 6.7);
    for (let n = 0; n < 9; n++) { const a = x - 6 + n * 1.5; K.ball(a, 3.7, z + 5.1, .24, 8, [1, .2, .1], 1.1, 1.2); if (n % 2) city.glow.push([a, 3.8, z + 5.1, '#ff4a2a', 1.6]); }
    light(x, z + 7, 13, '#ff7a4a', .8); light(x, z - 7, 11, '#ffb45e', .6); light(x, z, 20, '#9fc8d8', .25);
    K.at(x, G0, z + 8, 0).cyl(0, 0, .8, 0, .5, .62, 12, rgb('#7a6a3c')).home(); world.cyl(x, z + 8, .6, 0, 1); city.glow.push([x, 1.2, z + 8, '#ff9a4a', 2]); }

  /* ---- roofs: aerials, tanks and huts ---- */
  for (const lot of lots) {
    const y = level(lot.h), w = (lot.x1 - lot.x0 + 1) * C, d = (lot.z1 - lot.z0 + 1) * C, mx = X0 + (lot.x0 + lot.x1 + 1) * C / 2, mz = Z0 + (lot.z0 + lot.z1 + 1) * C / 2, st = stairs.find(s => s.lot === lot), lift = LIFTS.find(l => l.lot === lot);
    const clear = (x, z) => lift ? Math.hypot(x - cx(lift.i), z - cz(lift.k)) > 6 : !st || Math.hypot(x - cx(st.i), z - cz(st.k + 1.5 * st.s)) > 6.5;
    for (let n = 0; n < w * d / 34; n++) {
      const x = mx + (r() - .5) * (w - 2.4), z = mz + (r() - .5) * (d - 2.4), q = r(); if (!clear(x, z)) continue;
      if (q < .62) { const h = 2 + r() * 2.6, a = r() * 6; D.cyl(x, y, y + h, z, .035, .025, 4, steel); D.at(x, y + h, z, a).box(0, 0, 0, 1.9, .035, .035, steel); for (let e = -3; e <= 3; e++) D.box(e * .28, 0, 0, .03, .03, 1.1 - Math.abs(e) * .08, steel); D.home(); }
      else if (q < .8) { K.cyl(x, y + .5, y + 2, z, .8, .8, 10, rgb('#8f9a98')); K.box(x, y, z, 1.3, .5, 1.3, dark); world.cyl(x, z, .85, y, y + 2); }
      else if (q < .9) { const c = rgb(pick(['#6f8a8c', '#8c6a4a', '#7a7f6a'])); K.box(x, y, z, 2.2, 2.2, 1.8, c); K.box(x, y + 2.2, z, 2.6, .1, 2.2, rust); K.box(x, y + 1, z + .92, .8, .7, .03, [1, .78, .42], .75); world.box(x, z, 2.2, 1.8, y, y + 2.3); }
      else { D.cyl(x, y, y + 1.5, z, .03, .03, 4, steel); D.cyl(x + 2, y, y + 1.5, z, .03, .03, 4, steel); wire(v3(x, y + 1.45, z), v3(x + 2, y + 1.45, z), .1); dry.push([x + 1, y + 1.4, z, 0, .9, pick(['#d9d4c4', '#c9574a', '#5f8fa8'])]); }
    }
    for (let n = 0; n < w * d / 44; n++) { // the good signal is up here
      const x = mx + (old() - .5) * (w - 3), z = mz + (old() - .5) * (d - 3); if (!clear(x, z)) continue;
      if (old() < .6) relics.roofDish.push([x, y, z, old() * 6.28, .7 + old() * .7, any(OFFWHITE)]); else relics.mast.push([x, y, z, old() * 6.28, .8 + old() * .6, any(OFFWHITE)]);
    }
    for (const s of [-1, 1]) { K.box(mx, y, mz + s * (d / 2 - .1), w, .32, .2, grime); K.box(mx + s * (w / 2 - .1), y, mz, .2, .32, d, grime); }
    if (r() < .4) { const x = mx - w / 2 + .6, z = mz - d / 2 + .6; D.cyl(x, y, y + 6, z, .06, .03, 5, steel); city.glow.push([x, y + 6, z, '#ff3020', 3, 1 + r()]); }
  }

  /* ---- repeated fittings ---- */
  const wire3 = (g, x0, x1, y0, y1, z, n, c) => { for (let i = 0; i <= n; i++) g.box(x0 + (x1 - x0) * i / n, y0, z, .025, y1 - y0, .025, c, 0, { uv: 1 }); };
  const cage = new GB(), w1 = [1, 1, 1], T = { uv: 1 };
  cage.box(0, 0, .4, 2.3, .07, .8, w1, 0, T).box(0, 1.65, .42, 2.4, .05, .86, [.7, .62, .5], 0, T); wire3(cage, -1.12, 1.12, .07, 1.65, .78, 9, w1);
  for (const s of [-1, 1]) for (const z of [.25, .5]) cage.box(s * 1.13, .07, z, .025, 1.6, .025, w1, 0, T);
  for (const y of [.55, 1.1]) cage.box(0, y, .78, 2.3, .03, .03, w1, 0, T);
  cage.box(-.55, .07, .4, .5, .4, .4, rgb('#6a5a48')).box(.35, .07, .45, .34, .5, .34, rgb('#3f6a4a')).box(.8, .07, .35, .3, .3, .3, rgb('#a8483a'));
  const ac = new GB(); ac.box(0, 0, .28, .82, .52, .5, w1, 0, T); ac.box(-.1, .06, .535, .5, .4, .01, [.16, .18, .17]).box(0, -.08, .28, .7, .06, .5, [.25, .25, .23]);
  const pipe = new GB(); for (const [x, q] of [[0, .09], [.24, .055]]) { pipe.cyl(x, G0, level(10), 0, q, q, 6, w1, 0, { uvx: 1 }); for (let y = 2; y < 30; y += 3) pipe.cyl(x, y, y + .12, 0, q + .035, q + .035, 6, w1, 0, { uvx: 1 }); }
  const wash = new GB(); wash.box(0, 0, .75, .03, .03, 1.5, steel); [[.25, .62, 0], [.62, .5, 1], [1.0, .7, 0], [1.32, .42, 1]].forEach(([z, h, t]) => wash.quad(v3(.02, -h, z - .15), v3(.02, -h, z + .15), v3(.02, 0, z + .15), v3(.02, 0, z - .15), v3(1, .2, 0), t ? undefined : [[1, 0], [1, 0], [1, 0], [1, 0]], t ? [.75, .74, .68] : w1));
  const tube = new GB(); tube.box(0, 0, 0, 1.2, .06, .1, [.82, 1, .88], 1.15);
  const bands = list => Object.values(list.reduce((o, q) => ((o[q[1] / 27 | 0] ||= []).push(q), o), {}));
  const near = [], far = [], fit3 = (geo, m, list, set = near) => { for (const band of bands(list)) for (const q of scatter(geo.geo(), m, band, 36)) { q.computeBoundingSphere(); q.layers.set(1); set.push(q); scene.add(q); } };
  const plain = mat({ defs: ['TINT'] }), cloth = mat({ defs: ['TINT'], side: THREE.DoubleSide });
  fit3(cage, plain, cages); fit3(ac, plain, acs); fit3(pipe, plain, pipes, far); fit3(wash, cloth, dry); fit3(tube, mat({}), tubes);

  const kit = pieces(), small = []; for (const n in relics) fit3(kit[n], n === 'meters' || n === 'heap' || n === 'duct' ? plain : cloth, relics[n], n === 'mast' || n === 'roofDish' ? far : n === 'dish' || n === 'duct' ? near : small);
  const scrapMat = mat({ defs: ['MAP', 'CUT'], map: scraps() }), scrapMesh = stuck.mesh(scrapMat); scrapMesh.layers.set(1); scene.add(scrapMesh); far.push(scrapMesh); { const m = marks.mesh(markMat()); m.layers.set(1); scene.add(m); far.push(m); }

  /* ---- meshes ---- */
  const noticeMesh = notices.mesh(signStuff()); noticeMesh.layers.set(1); scene.add(noticeMesh);
  const wallMat = mat({ defs: ['FLATS', 'CLUB_WALL'], map: panels() }), signMat = mat({ defs: ['MAP'], map: signs(), side: THREE.DoubleSide }), solidMat = mat({ defs: ['GRIT', 'FOUL', 'CLUB_WALL'], side: THREE.DoubleSide });
  const lower = buildLower(scene, city, { panelUV, stairs, lifts: LIFTS, main, X0, Z0, G0, C, F, N, hits, hit, flights, wire, wideUV, tallUV, NEON, wallMat, signMat, solidMat, relics: { kit, scrapMat, OFFWHITE }, fittings: { cage, ac, wash, tube, plain, cloth }, bands });
  const lifts = LIFTS.map(l => new Lift(l, { x: cx(l.i), z: cz(l.k), y0: G0, F, top: l.lot.h, walks: WALKS, streets: lower.stops(l), K, S, W, U: lower.G, US: lower.S, UW: lower.W, wideUV, panelUV, add: c => hits.push(c), light, lamp: lower.lamp, material: solidMat }));
  lower.finish(lifts);
  const walls = W.mesh(wallMat), signMesh = S.mesh(signMat), fabric = K.mesh(solidMat), aerials = D.mesh(mat({}));
  fabric.layers.enable(0); aerials.layers.set(1); scene.add(walls, signMesh, fabric, aerials); far.push(aerials);

  /* ---- people: stallholders, loiterers and a few who pace the alleys ---- */
  const lanes = [];
  for (let k = 0; k < N; k++) for (let i = 0; i < N; i++) for (const [dx, dz] of [[1, 0], [0, 1]]) { if (!alley(i, k) || alley(i - dx, k - dz)) continue; let n = 0; while (alley(i + dx * (n + 1), k + dz * (n + 1))) n++; if (n >= 3) lanes.push({ x: cx(i), z: cz(k), dx, dz, len: n * C }); }
  const NP = 78, folk = crowd(NP, { seed: 12, style: 'warren' }), walkers = [], ia = folk.userData.iA, o = new THREE.Object3D();
  for (let i = 0; i < NP; i++) {
    if (i < 40) { const l = lanes[i % lanes.length]; walkers.push({ l, s: r() * l.len, v: (r() < .5 ? 1 : -1) * (.8 + r() * .5), side: (r() - .5) * 1.5, ph: r() * 6 }); ia.setY(i, 0); continue; }
    const s = shops[(i - 40) % shops.length], stall = i - 40 < shops.length, l = pick(lanes), q = r() * l.len, e = r() < .5 ? 1.35 : -1.35;
    if (stall) { o.position.set(cx(s.i) + s.dx * .4, G0, cz(s.k) + s.dz * .4); o.rotation.y = s.a * Math.PI / 2; } else { o.position.set(l.x + l.dx * q + l.dz * e, G0, l.z + l.dz * q + l.dx * e); o.rotation.y = Math.atan2(-l.dz * e, -l.dx * e); }
    ia.setY(i, 4); o.updateMatrix(); folk.setMatrixAt(i, o.matrix);
  }
  scene.add(folk);
  lower.stub(walls, fabric, signMesh);

  function update(dt, cam) {
    const d = Math.max(Math.abs(cam.x - WARREN.x), Math.abs(cam.z - WARREN.z)) - N * C / 2;
    for (const m of near) { const s = m.boundingSphere.center; m.visible = (s.x - cam.x) ** 2 + (s.y - cam.y) ** 2 * .8 + (s.z - cam.z) ** 2 < (d < 0 ? 62 : 85) ** 2; }
    for (const m of small) { const s = m.boundingSphere; m.visible = d < 60 && m.boundingSphere.center.distanceTo(cam) < 30 + s.radius * .7; }
    noticeMesh.visible = d < 60; for (const m of far) m.visible = d < 170;
    folk.visible = d < 60 && cam.y < 60;
    if (!folk.visible) return;
    walkers.forEach((p, i) => {
      p.s += p.v * dt; if (p.s < 0 || p.s > p.l.len) { p.s = Math.max(0, Math.min(p.l.len, p.s)); p.v = -p.v; }
      o.position.set(p.l.x + p.l.dx * p.s + p.l.dz * p.side, G0, p.l.z + p.l.dz * p.s + p.l.dx * p.side);
      o.rotation.y = Math.atan2(p.l.dx * p.v, p.l.dz * p.v); o.updateMatrix(); folk.setMatrixAt(i, o.matrix); ia.setX(i, p.ph + p.s * Math.sign(p.v) * 4.4);
    });
    folk.instanceMatrix.needsUpdate = true; ia.needsUpdate = true;
  }
  // Ground plan for the map: x, z, width, depth.
  const layout = lots.map(l => [X0 + l.x0 * C, Z0 + l.z0 * C, (l.x1 - l.x0 + 1) * C, (l.z1 - l.z0 + 1) * C]);
  return { wallMat, posts, tagged, den: den && { ...den, trail }, update, layout, lots, has, own, stairs, main, lower, lifts, size: { N, C, F, TOP, X0, Z0 } };
}
