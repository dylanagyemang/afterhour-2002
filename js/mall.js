// PRISM: a mega mall on the north-east corner. Eight floors round an open atrium, cut by four canyons full of escalators.
// Like the Warren it is one grid of 4 m cells, so walls, floors, railings and collisions always agree.
import * as THREE from 'three';
import { life, COMMON, G, GB, MALL, clamp, glows, mat, rgb, rng, roundPts, v3 } from './core.js';
import { crowd } from './people.js';
import { FONTS, cv, facade, fit, rr, screen, tex } from './textures.js';
import { Lift } from './lifts.js';

const N = 34, C = 4, F = 6, LV = MALL.floors, G0 = .15, SLAB = .35, ROOF = G0 + LV * F, H = MALL.r, X0 = MALL.x - H, Z0 = MALL.z - H, TAU = Math.PI * 2;
const cx = i => X0 + (i + .5) * C, cz = k => Z0 + (k + .5) * C, level = j => G0 + j * F;
export const inMall = (p, pad = 0) => Math.max(Math.abs(p.x - MALL.x), Math.abs(p.z - MALL.z)) < H + pad;
export const mallFloor = y => clamp(Math.floor((y - G0 + .6) / F), 0, LV);
const FLOORS = ['Atrium / Hover showroom', 'Arcade / Noodle deck', 'Aquarium / Records', 'Food court / Capsule rooms', 'Game centre / Cinema', 'Holo dance floor / Reef', 'Sleep pods / Synth shop', 'Sky garden / Lounge', 'Roof garden'];
export const mallName = y => (y >= ROOF - .6 ? '' : `Floor ${mallFloor(y) + 1} / `) + FLOORS[mallFloor(y)];

/* ---------- layout ---------- */
const VOID = 0, WALK = 1, SHOP = 2, HALL = 3, SHAFT = 4, OUT = 5;
// Open floors between the shops: storey, quadrant, which way they lie, what is in them.
const HALLS = [[0, 1, 1, 0, 'garden'], [0, -1, 1, 1, 'cars'], [1, 1, -1, 0, 'arcade'], [1, -1, 1, 0, 'food'], [2, -1, -1, 1, 'aqua'], [2, 1, 1, 1, 'music'], [3, 1, 1, 0, 'food'], [3, -1, 1, 1, 'pods'],
  [4, -1, -1, 0, 'arcade'], [4, 1, -1, 1, 'cinema'], [5, 1, 1, 1, 'dance'], [5, -1, 1, 0, 'aqua'], [6, -1, -1, 1, 'pods'], [6, 1, -1, 0, 'music'], [7, -1, 1, 1, 'garden'], [7, 1, 1, 0, 'dance']];
const LIFTS = [{ i: 24, k: 19, dx: 0, dz: -1 }, { i: 9, k: 14, dx: 0, dz: 1 }];
function kind(i, k, j) {
  if (i < 0 || k < 0 || i >= N || k >= N) return OUT;
  if (LIFTS.some(l => l.i === i && l.k === k)) return SHAFT;
  const u = i - 16.5, v = k - 16.5, a = Math.abs(u), b = Math.abs(v), hi = Math.max(a, b), lo = Math.min(a, b), low = j === 0 ? WALK : VOID;
  if (hi < 5 && a + b < 8.5) return low; if (hi < 7) return WALK;
  if (lo < 1) return hi === 10.5 || hi === 14.5 ? WALK : low; if (lo < 2) return WALK;
  if (lo > 9 && hi < 12) return low; if (lo > 8 && hi < 13) return WALK;
  if (hi === 14.5 || (a === 10.5 && b < 15) || (b === 10.5 && a < 15)) return WALK; if (hi > 15) return j === 0 && lo === 10.5 ? WALK : SHOP;
  for (const [f, su, sv, o] of HALLS) if (f === j && Math.sign(u) === su && Math.sign(v) === sv && (o ? b > 11 && b < 14 && a < 8 : a > 11 && a < 14 && b < 8)) return HALL;
  return SHOP;
}
const on = t => t === WALK || t === HALL;
/* Escalators: in each canyon the way zigzags from floor to floor between the two bridges. East and west go up, north and south down. */
const NEAR = 44, FAR = 56, SPEED = 1.7, WIDE = 1.3, STEPS = [];
for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let j = 0; j < LV; j++) STEPS.push({ dx, dz, j, lane: j % 2 ? -1 : 1, from: j % 2 ? FAR : NEAR, to: j % 2 ? NEAR : FAR, up: !!dx });
const stepY = (e, r) => level(e.j) + F * (r - e.from) / (e.to - e.from);
const landing = (i, k, di, dk, j) => { // is this edge the end of an escalator
  const u = i - 16.5, v = k - 16.5, a = Math.abs(di ? u : v), b = di ? v : u, out = Math.sign(di ? u * di : v * dk) > 0; if (Math.abs(b) > 1 || !j) return false;
  return a === 14.5 && !out ? j % 2 === 1 : a === 10.5 && out ? j % 2 === 0 && (b < 0 || j < LV) : false;
};
function onStep(p, x = p.x - MALL.x, z = p.z - MALL.z, reach = .4) {
  const ew = Math.abs(x) > Math.abs(z), r = Math.abs(ew ? x : z), s = ew ? z : x; if (r < NEAR || r > FAR || Math.abs(Math.abs(s) - 2) > WIDE) return null;
  for (const e of STEPS) if (!!e.dx === ew && (ew ? e.dx : e.dz) === Math.sign(ew ? x : z) && e.lane === Math.sign(s) && Math.abs(p.y - stepY(e, r)) < reach) return e; return null;
}

/* ---------- painted surfaces ---------- */
const NAMES = ['NEON KIMONO', 'OPTIC 9', 'ZERO-G SHOES', 'HOLO PETS', 'CHROME & CO', 'SYNTH LAB', 'MOON MILK', 'AEROGEL', 'PIXEL BAKERY', 'DATA DENIM', 'ORBIT OPTICS', '未来 MIRAI TOYS', 'VAPOR TEA', 'KAIJU GYM', 'SOLAR SKIN', 'NANO NAILS', 'BENTO DROID', 'LASER HALL', 'GLASS FLORA', 'CLOUD BEDS', 'RETRO FUTURES', 'ロボ ROBO REPAIR', 'SUSHI ORBITAL', 'DISC WAREHOUSE', 'LUNAR LOUNGE', 'PULSE AUDIO', 'BIO BLOOM', 'HYPER HATS', 'JUMPGATE TRAVEL', 'CANDY CIRCUIT', 'INFINITE INK', 'SILVER SCREEN'];
const EXTRA = ['PRISM', 'LIFT', '1F', '2F', '3F', '4F', '5F', '6F', '7F', '8F', 'ROOF', 'ARCADE', 'FOOD COURT', 'AQUARIUM', 'RECORDS', 'CAPSULE ROOMS', 'CINEMA', 'HOLO FLOOR', 'HOVER SHOWROOM', 'SKY GARDEN', 'OPEN 24H', 'SALE 70%', 'WELCOME', 'PRISM MEGAMALL'];
const HUES = ['#ff2440', '#d9f3ff', '#9a86ff', '#ffffff', '#6ff5de', '#ff2440', '#ff62c0', '#d9f3ff'];
function signs() { // 4 across, 16 down: the shops, then everything else
  const [c, x] = cv(2048, 2048); x.textAlign = 'center'; x.textBaseline = 'middle';
  [...NAMES, ...EXTRA].forEach((s, i) => { x.save(); x.translate((i % 4) * 512, (i >> 2) * 128); x.beginPath(); x.rect(0, 0, 512, 128); x.clip(); const h = HUES[(i * 5 + (i >> 2)) % 8], bar = i % 5 === 2;
    x.fillStyle = bar ? h : '#0a0d18'; x.fillRect(0, 0, 512, 128); x.fillStyle = x.shadowColor = bar ? '#0a0d18' : h; x.shadowBlur = bar ? 0 : 18; const f = `${[FONTS.F1, FONTS.F3, FONTS.F2, FONTS.F1][i % 4].split(',')[0]},"Noto Sans JP","Yu Gothic",sans-serif`; fit(x, s, 470, 66, f); x.fillText(s, 256, 68); if (!bar) { x.fillStyle = '#fff'; x.globalAlpha = .5; x.shadowBlur = 0; x.fillText(s, 256, 68); } x.restore(); });
  return tex(c);
}
const signUV = i => { const a = (i % 4) / 4, b = 1 - ((i >> 2) + 1) / 16, e = .001; return [[a + e, b + e], [a + .25 - e, b + e], [a + .25 - e, b + 1 / 16 - e], [a + e, b + 1 / 16 - e]]; }, extra = s => signUV(32 + EXTRA.indexOf(s));
function wares() { // top half: 16 back walls. bottom half: 16 window displays on a clear background
  const [c, x] = cv(2048, 2048), r = rng(77), any = a => a[r() * a.length | 0], hue = () => `hsl(${r() * 360 | 0},${55 + r() * 40 | 0}%,${50 + r() * 22 | 0}%)`;
  const circle = (a, b, q) => { x.beginPath(); x.arc(a, b, q, 0, 7); x.fill(); }, box = (a, b, w, h, q = 3) => { rr(x, a, b, w, h, q); x.fill(); };
  const item = [ // centred on the shelf at 0,0, up to 44 wide and 46 high
    () => { x.fillStyle = hue(); x.beginPath(); x.moveTo(-15, -40); x.lineTo(15, -40); x.lineTo(21, -28); x.lineTo(13, -24); x.lineTo(13, 0); x.lineTo(-13, 0); x.lineTo(-13, -24); x.lineTo(-21, -28); x.fill(); },
    () => { x.fillStyle = hue(); box(-19, -13, 38, 11, 6); box(-19, -24, 18, 18, 5); x.fillStyle = '#fff'; box(-19, -4, 38, 4, 2); },
    () => { x.fillStyle = '#0c1220'; box(-21, -36, 42, 32); x.fillStyle = hue(); box(-18, -33, 36, 26); x.fillStyle = 'rgba(255,255,255,.6)'; box(-14, -28, 14, 4); },
    () => { x.fillStyle = hue(); circle(0, -14, 14); circle(-10, -28, 6); circle(10, -28, 6); x.fillStyle = '#111'; circle(-5, -17, 2); circle(5, -17, 2); },
    () => { for (const a of [-13, 0, 13]) { x.fillStyle = hue(); box(a - 5, -26, 10, 26, 3); box(a - 2, -36, 4, 12, 1); } },
    () => { x.fillStyle = '#d8d3c8'; box(-9, -12, 18, 12); x.fillStyle = `hsl(${100 + r() * 50 | 0},55%,42%)`; for (let i = 0; i < 6; i++) circle((r() - .5) * 26, -20 - r() * 18, 6 + r() * 4); },
    () => { for (let i = 0; i < 6; i++) { x.fillStyle = hue(); x.fillRect(-20 + i * 7, -36, 6, 36); } },
    () => { x.fillStyle = '#cfd8e0'; box(-14, -34, 28, 24, 8); x.fillStyle = hue(); circle(-6, -23, 4); circle(6, -23, 4); x.fillStyle = '#8b97a3'; box(-10, -10, 20, 10); }];
  for (let n = 0; n < 16; n++) {
    x.save(); x.translate((n % 4) * 512, (n >> 2) * 256); x.beginPath(); x.rect(0, 0, 512, 256); x.clip(); const h = [330, 190, 268, 28, 205, 350, 285, 170, 312, 220, 15, 255, 185, 340, 240, 40][n], dark = n % 3 === 1, g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, dark ? `hsl(${h},60%,26%)` : `hsl(${h},60%,88%)`); g.addColorStop(1, dark ? `hsl(${h + 40},70%,10%)` : `hsl(${h + 30},45%,62%)`); x.fillStyle = g; x.fillRect(0, 0, 512, 256); const f = item[n % 8];
    for (let j = 0; j < 4; j++) { const y = 64 + j * 58; x.fillStyle = dark ? 'rgba(255,255,255,.16)' : 'rgba(20,30,50,.22)'; x.fillRect(14, y, 484, 5); x.fillStyle = dark ? `hsla(${h + 160},100%,65%,.9)` : 'rgba(255,255,255,.95)'; x.fillRect(14, y + 5, 484, 3); for (let i = 0; i < 10; i++) if (r() < .92) { x.save(); x.translate(40 + i * 48, y); f(); x.restore(); } }
    x.restore();
    x.save(); x.translate((n % 4) * 512, 1024 + (n >> 2) * 256); x.beginPath(); x.rect(0, 0, 512, 256); x.clip(); const kind = n % 8;
    for (const a of [90, 200, 330, 432]) { if (r() < .16) continue; x.save(); x.translate(a, 256); const A = hue(), B = hue();
      if (kind < 3 || kind === 6) { const s = .94 + r() * .1; x.scale(s, s); x.fillStyle = kind === 6 ? '#b9c6d2' : '#e9e4ee'; circle(0, -222, 15); x.fillRect(-4, -208, 8, 10); x.fillStyle = A; if (kind === 1) { x.beginPath(); x.moveTo(-18, -198); x.lineTo(18, -198); x.lineTo(13, -140); x.lineTo(44, -30); x.lineTo(-44, -30); x.lineTo(-13, -140); x.fill(); } else { box(-24, -200, 48, 82, 10); x.fillStyle = B; box(-20, -122, 18, 112, 5); box(2, -122, 18, 112, 5); } x.fillStyle = A; box(-36, -196, 13, 76, 6); box(23, -196, 13, 76, 6); if (kind === 6) { x.fillStyle = '#35e8ff'; box(-11, -228, 22, 7, 3); } if (kind === 2) { x.fillStyle = B; box(-19, -240, 38, 14, 6); } }
      else if (kind === 3) { x.fillStyle = '#e8edf4'; box(-34, -70, 68, 70); x.save(); x.translate(0, -70); x.scale(1.9, 1.9); item[1](); x.restore(); }
      else if (kind === 4) for (let j = 0; j < 4; j++) { x.save(); x.translate((r() - .5) * 8, -j * 46); x.scale(1.5, 1.2); item[2](); x.restore(); }
      else if (kind === 5) { x.fillStyle = '#efe9e0'; box(-20, -58, 40, 58); x.save(); x.translate(0, -52); x.scale(2.6, 3); item[5](); x.restore(); }
      else { x.fillStyle = '#dfe7f0'; box(-30, -84, 60, 84); x.save(); x.translate(0, -84); x.scale(2.2, 2.4); item[any([3, 4, 7])](); x.restore(); }
      x.restore(); }
    x.restore();
  }
  return tex(c);
}

/* Leaves, grass and grass in flower, side by side. Red is the shade, green the outline, blue the petals. */
export function foliage() {
  const [c, x] = cv(1536, 512), r = rng(612); x.fillStyle = 'rgb(120,0,0)'; x.fillRect(0, 0, 1536, 512);
  const tone = (v, b = 0) => `rgb(${clamp(v, 0, 255) | 0},255,${b})`;
  for (let i = 0; i < 150; i++) { const a = r() * TAU, q = 178 * (1 - i / 150) ** .6 + r() * 18, l = 58 + r() * 44, w = l * (.2 + r() * .1), v = 75 + 130 * r(); x.save(); x.translate(256 + Math.cos(a) * q, 256 + Math.sin(a) * q); x.rotate(a + (r() - .5) * 1.5);
    for (const [e, k] of [[-1, v], [1, v + 34]]) { x.fillStyle = tone(k); x.beginPath(); x.moveTo(-l / 2, 0); x.quadraticCurveTo(-l * .1, e * w * 1.7, l / 2, 0); x.fill(); } x.strokeStyle = tone(v - 45); x.lineWidth = 2; x.beginPath(); x.moveTo(-l / 2 - 8, 0); x.lineTo(l * .42, 0); x.stroke(); for (let n = -1; n < 3; n++) for (const e of [-1, 1]) { x.lineWidth = 1; x.beginPath(); x.moveTo(n * l * .13, 0); x.lineTo(n * l * .13 + l * .12, e * w * .55); x.stroke(); } x.restore(); }
  for (const [o, n] of [[512, 74], [1024, 44]]) { x.save(); x.beginPath(); x.rect(o + 4, 0, 504, 512); x.clip();
    for (let i = 0; i < n; i++) { const a = o + 256 + (r() - .5) * 300, h = 170 + r() * 300, b = (a - o - 256) * .5 + (r() - .5) * 170, w = 6 + r() * 7, v = 95 + r() * 110, g = x.createLinearGradient(0, 512, 0, 512 - h); g.addColorStop(0, tone(v * .38)); g.addColorStop(.6, tone(v)); g.addColorStop(1, tone(v + 45)); x.fillStyle = g; x.beginPath(); x.moveTo(a - w, 512); x.quadraticCurveTo(a, 512 - h * .6, a + b, 512 - h); x.quadraticCurveTo(a + w * 1.6, 512 - h * .5, a + w, 512); x.fill(); }
    if (o > 1000) for (let i = 0; i < 6; i++) { const a = o + 70 + i * 74, y = 60 + r() * 190; x.strokeStyle = tone(120); x.lineWidth = 5; x.beginPath(); x.moveTo(o + 256 + (a - o - 256) * .4, 512); x.quadraticCurveTo(a, 400, a, y); x.stroke(); for (let p = 0; p < 7; p++) { const t = p / 7 * TAU; x.fillStyle = tone(215 + r() * 40, 255); x.beginPath(); x.ellipse(a + Math.cos(t) * 17, y + Math.sin(t) * 14, 14, 9, t, 0, 7); x.fill(); } x.fillStyle = tone(70, 130); x.beginPath(); x.arc(a, y, 9, 0, 7); x.fill(); }
    x.restore(); }
  return tex(c);
}

/* The adverts: 16 wide ones over 16 tall ones, mostly light on black, because the light in here comes from them. */
const ICE = '#d9f3ff', RED = '#ff2440', VIO = '#9a86ff', TEAL = '#6ff5de', ROSE = '#ff62c0', ACID = '#e2ff3a', INK = '#030409';
function adverts() {
  const [c, x] = cv(2048, 2048), r = rng(4021), JP = ',"Noto Sans JP","Yu Gothic","Hiragino Sans",sans-serif', f = i => [FONTS.F1, FONTS.F2, FONTS.F3, FONTS.F4][i % 4].split(',')[0] + JP;
  const T = (s, a, b, px, w, col, i = 0, al = 'left', wt = '') => { x.textAlign = al; x.textBaseline = 'middle'; fit(x, s, w, px, f(i), wt); x.fillStyle = col; x.fillText(s, a, b); };
  const bars = (a, b, w, h) => { for (let q = 0; q < w;) { const n = 1 + (r() * 4 | 0); x.fillRect(a + q, b, n, h); q += n + 1 + (r() * 4 | 0); } }, hazard = (a, b, w, h) => { x.save(); x.beginPath(); x.rect(a, b, w, h); x.clip(); x.lineWidth = 7; for (let q = -h; q < w; q += 16) { x.beginPath(); x.moveTo(a + q, b + h); x.lineTo(a + q + h, b); x.stroke(); } x.restore(); };
  const lines = (a, b, w, n) => { for (let i = 0; i < n; i++) { let q = 0; while (q < w) { const l = 4 + r() * 22; if (q + l < w) x.fillRect(a + q, b + i * 8, l, 3); q += l + 4; } } }, code = (a, b, n, k) => { for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (r() < .5) x.fillRect(a + i * k, b + j * k, k, k); };
  const frame = (w, h) => { x.lineWidth = 3; for (const [a, b, p, q] of [[8, 8, 1, 1], [w - 8, 8, -1, 1], [8, h - 8, 1, -1], [w - 8, h - 8, -1, -1]]) { x.beginPath(); x.moveTo(a + p * 24, b); x.lineTo(a, b); x.lineTo(a, b + q * 24); x.stroke(); } };
  const glyph = [ // drawn in a box from -1 to 1
    () => { x.beginPath(); x.arc(0, -.1, .62, Math.PI, 0); x.lineTo(.62, .45); x.lineTo(.3, .75); x.lineTo(-.3, .75); x.lineTo(-.62, .45); x.closePath(); x.fill(); x.fillStyle = INK; rr(x, -.5, -.18, 1, .34, .12); x.fill(); },
    () => { for (let i = 0; i < 5; i++) { x.beginPath(); x.ellipse(0, 0, .9 - i * .17, (.9 - i * .17) * .5, 0, 0, 7); x.stroke(); } x.beginPath(); x.arc(0, 0, .17, 0, 7); x.fill(); },
    () => { x.beginPath(); x.moveTo(-.85, .35); x.lineTo(-.8, -.35); x.quadraticCurveTo(-.4, -.2, -.25, -.45); x.lineTo(.2, .02); x.quadraticCurveTo(.85, .05, .9, .35); x.closePath(); x.fill(); x.fillRect(-.88, .42, 1.8, .13); },
    () => { x.beginPath(); x.arc(0, 0, .52, 0, 7); x.fill(); x.beginPath(); x.ellipse(0, 0, 1, .24, -.35, 0, 7); x.stroke(); },
    () => { rr(x, -.36, -.75, .72, 1.5, .14); x.fill(); x.fillStyle = INK; x.fillRect(-.36, -.25, .72, .5); },
    () => { rr(x, -.7, -.55, 1.4, 1, .3); x.fill(); x.fillStyle = INK; x.beginPath(); x.arc(-.3, -.1, .17, 0, 7); x.arc(.3, -.1, .17, 0, 7); x.fill(); x.fillRect(-.25, .2, .5, .08); },
    () => { for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(-.9, -.8 + i * .2); x.bezierCurveTo(-.3, -1.2 + i * .28, .3, -.2 + i * .1, .9, -.8 + i * .2); x.stroke(); } },
    () => { for (let i = 0; i < 6; i++) { x.save(); x.rotate(i * Math.PI / 3); x.beginPath(); x.ellipse(0, -.5, .2, .42, 0, 0, 7); x.fill(); x.restore(); } x.fillStyle = INK; x.beginPath(); x.arc(0, 0, .16, 0, 7); x.fill(); }];
  const draw = (i, a, b, k, col) => { x.save(); x.translate(a, b); x.scale(k, k); x.fillStyle = x.strokeStyle = col; x.lineWidth = .045; x.shadowColor = col; x.shadowBlur = 22; glyph[i % 8](); x.restore(); };
  const WIDE = [['MIRAI TOYS', 'ミライ', 'play tomorrow'], ['OPTIC 9', '視界', 'see in every band'], ['ZERO-G', 'ゼロG', 'shoes for low gravity'], ['ORBITAL', '軌道', 'weekend on the ring'], ['MOON MILK', '月乳', 'cold since 2002'], ['ROBO REPAIR', 'ロボ', 'while you wait'], ['SYNTH LAB', 'シンセ', 'build a sound'], ['BIO BLOOM', '花', 'grown under neon'], ['HOLO PETS', 'ペット', 'never needs feeding'], ['SILVER SCREEN', '映画', 'late show 02:00'], ['HYPER HATS', '帽子', 'wear the signal'], ['JUMPGATE', '旅', 'gate 7 now boarding'], ['VAPOR TEA', 'お茶', 'steam, no water'], ['LASER HALL', 'レーザー', 'floor 5'], ['PULSE AUDIO', '音', 'feel it first'], ['CLOUD BEDS', '睡眠', '20 minutes, 8 hours']];
  const TALL = [['ネオン', 'NEON KIMONO'], ['未来都市', 'PRISM CARD'], ['ラーメン', 'NOODLE DECK 2F'], ['無重力', 'ZERO-G'], ['電脳', 'DATA DENIM'], ['ゲーム', 'ARCADE 5F'], ['レコード', 'RECORDS 3F'], ['夢', 'CAPSULE 4F'], ['水族館', 'AQUARIUM 3F'], ['映画', 'CINEMA 5F'], ['踊', 'HOLO FLOOR 6F'], ['光', 'SOLAR SKIN'], ['寿司', 'SUSHI ORBITAL'], ['怪獣', 'KAIJU GYM'], ['香', 'AEROGEL'], ['空', 'SKY GARDEN 8F']];
  const cell = (X, Y, w, h, i, fn) => { x.save(); x.beginPath(); x.rect(X, Y, w, h); x.clip(); x.translate(X, Y); const col = [ICE, RED, VIO, ICE, TEAL, RED, ROSE, ICE][i % 8], full = i % 5 === 1, bg = full ? [RED, ICE, VIO, ACID][(i / 5 | 0) % 4] : INK, ink = full ? INK : col; x.fillStyle = bg; x.fillRect(0, 0, w, h); if (!full) { x.shadowColor = col; x.shadowBlur = 9; } x.fillStyle = x.strokeStyle = ink; fn(ink, full ? '#fff' : i % 2 ? ICE : RED, full); x.shadowBlur = 0; x.restore(); };
  WIDE.forEach(([a, b, d], i) => cell((i % 4) * 512, (i >> 2) * 256, 512, 256, i, (ink, two, full) => {
    const flip = i % 3 === 1, gx = flip ? 116 : 396, tx = flip ? 226 : 26; draw(i, gx, 116, 92, full ? INK : two); x.fillStyle = x.strokeStyle = ink; frame(512, 256); T(b, tx, 74, 74, 250, ink, 1); T(a, tx, 142, 46, 262, ink, i % 3 === 2 ? 2 : 0); T(d, tx, 180, 19, 250, ink, 3, 'left', '600');
    x.fillStyle = ink; bars(tx, 204, 110, 26); lines(tx + 124, 206, 120, 3); x.strokeStyle = full ? INK : i % 4 ? two : ACID; hazard(flip ? 24 : 330, 222, 150, 14); x.fillStyle = ink; code(flip ? 28 : 456, 24, 6, 5); T('No.' + String(i * 37 + 12).padStart(4, '0'), flip ? 70 : 420, 40, 14, 60, ink, 3, 'left', '700'); }));
  TALL.forEach(([a, b], i) => cell((i % 8) * 256, 1024 + (i >> 3) * 512, 256, 512, i + 3, (ink, two, full) => {
    const ch = [...a], up = i % 2; draw(i * 3 + 1, up ? 128 : 172, up ? 116 : 396, up ? 90 : 60, full ? INK : two); x.fillStyle = x.strokeStyle = ink; frame(256, 512); const p = Math.min(118, 270 / ch.length); ch.forEach((q, n) => T(q, up ? 78 : 76, (up ? 250 : 74) + n * p * (up ? .72 : 1.02), p * (up ? .7 : .94), 120, ink, 1, 'center'));
    T(b, 24, 470, 30, 210, ink, i % 3 ? 0 : 2); x.fillStyle = ink; lines(up ? 140 : 156, up ? 240 : 40, 84, up ? 16 : 24); bars(24, 486, 90, 12); x.strokeStyle = full ? INK : two; hazard(130, 486, 100, 12); if (up) code(152, 384, 9, 8); }));
  return tex(c);
}
function ribbon() { // the text that runs along every balcony
  const [c, x] = cv(4096, 64); x.fillStyle = '#000'; x.fillRect(0, 0, 4096, 64); x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.font = `44px ${FONTS.F1.split(',')[0]},"Noto Sans JP","Yu Gothic",sans-serif`; let a = 20;
  for (const s of ['PRISM MEGAMALL', '///', '営業中 24H', '+', '8 FLOORS / 32 BRANDS', '<<<', 'セール 70%', '||||||', 'HOLO FLOOR 6F', '+', 'ようこそ', '///', 'SKY GARDEN 8F', '>>>', '未来は今']) { const w = x.measureText(s).width; if (a + w > 4070) break; x.fillText(s, a, 34); a += w + 56; } return tex(c, { repeat: true });
}

/* ---------- shaders ---------- */
const PLACE = `const vec2 MID=vec2(${MALL.x.toFixed(1)},${MALL.z.toFixed(1)});const float TOP=${ROOF.toFixed(2)};
vec3 pal(float h){return .5+.5*cos(6.28318*(h+vec3(0.,.33,.67)));}
vec3 neon(float h){h=fract(h)*5.;vec3 a=vec3(1.,.14,.25),b=vec3(.72,.92,1.),c=vec3(.58,.46,1.),d=vec3(.38,.95,.85),e=vec3(1.,.32,.72);return h<1.?mix(a,b,smoothstep(.6,1.,h)):h<2.?mix(b,c,smoothstep(.6,1.,h-1.)):h<3.?mix(c,d,smoothstep(.6,1.,h-2.)):h<4.?mix(d,e,smoothstep(.6,1.,h-3.)):mix(e,a,smoothstep(.6,1.,h-4.));}
vec3 tint(float y){float l=floor((y-${G0 - .02})/6.);return neon(l*.2+.05);}
bool hole(vec2 q){vec2 c=floor(abs(q)/4.)+.5;float hi=max(c.x,c.y),lo=min(c.x,c.y);if(hi<4.6&&c.x+c.y<8.1)return true;if(lo<.6&&hi>6.6&&abs(hi-10.5)>.1&&abs(hi-14.5)>.1)return true;return lo>9.&&hi<12.;}
float tubes(vec2 q,float w){if(hash(floor(q/4.)+3.)<.66)return 0.;vec2 f=abs(fract(q/4.)-.5);float a=smoothstep(.30+w,.29,f.x)*smoothstep(.028+w,.02,f.y),b=smoothstep(.02+w,.01,abs(max(f.x,f.y)-.46));return a;}
float lines(vec2 q,float w){vec2 e=abs(fract(q/8.)-.5);return smoothstep(.012+w,.004,abs(min(e.x,e.y)-.0));}
vec3 wash(vec3 p){float a=vnoise(p.xz*.06+floor((p.y-.13)/6.)*5.),b=vnoise(p.xz*.09-p.y*.21+9.);return neon(a*1.6+b)*(.25+b);} // light spilt by the adverts
uniform sampler2D uRefl;uniform mat4 uReflMat;uniform float uPlane;
float outside(vec2 q){return smoothstep(${H - .6},${H + .4},max(abs(q.x),abs(q.y)));}
vec3 outdoors(vec3 n){return uAmbSky*(.75+.35*n.y)+uAmbGnd*.35+uKey*max(dot(n,uSunDir),0.)+uLamp*vec3(.16,.13,.24);}
vec3 air(vec3 c,vec3 p,float glow){ // the haze between you and it: tinted indoors, sky outside
  vec3 v=p-cameraPosition;float d=length(v);bool in1=outside(cameraPosition.xz-MID)<.5&&cameraPosition.y<TOP+1.;
  float day=1.-min(uLamp,1.);vec3 fog=in1?mix(vec3(.012,.011,.022),vec3(.10,.12,.16),day*.6)+tint(p.y)*.022:skyCol(normalize(vec3(v.x,max(v.y,0.)*.6,v.z)));
  float f=in1?1.-exp(-d*.0065):min(.78+.19*uMist,1.-exp(-d*uFog*(.55+.6*uMist)));return mix(c,fog,f*(1.-.45*glow));}
`;
const VERT = `attribute vec3 aCol;attribute float aGlow;varying vec3 p,n,k;varying vec2 q;varying float g;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;n=mat3(modelMatrix)*normal;k=aCol;q=uv;g=aGlow;gl_Position=projectionMatrix*viewMatrix*w;}`;
const HEAD = `varying vec3 p,n,k;varying vec2 q;varying float g;`;
const uPlane = { value: .08 };
/* What the years do to PRISM. body() draws the mall as it is now, then this puts dust, concrete and creepers over it, or new white paint. */
const AGES = {
  solid: ['mix(beton(p,m,d),k*.35,.22)*l', 'q.x>7.5&&q.x<8.5?vec3(.80,.83,.87)+vec3(.35)*tubes(s,fwidth(s.x)*.25+.004):q.x>6.5?vec3(.86,.89,.93)*mix(1.,l.g,.5)*(.8+.25*lum)*(1.-.07*smoothstep(.485,.497,max(abs(fract(s.x/4.)-.5),abs(fract(s.y/4.)-.5)))):fresh(k)*l'], plant: ['mix(c,vec3(dot(c,vec3(.6)))*vec3(.75,1.1,.5),.7)+.02', 'mix(vec3(dot(c,vec3(.4))+.3),vec3(.86,.93,.84),.4)*l'],
  shop: ['c*.07+vec3(.02,.024,.022)+.05*l', 'mix(vec3(.90,.94,.98),vec3(lum),.22)*mix(vec3(1.),accent(id),.5*step(.8,id)*step(3.4,mod(p.y-.15,6.)))'], sign: ['mix(lum*.2*l,c*.6*(.75+.25*vnoise(vec2(uTime*1.3,id*9.))),step(.94,id))+.012', 'mix(vec3(.96),accent(id),smoothstep(.2,.6,lum))'],
  ad: ['mix(lum*.16*l,c*.5*(.75+.25*vnoise(vec2(uTime*1.3,id*9.))),step(.95,id))+.012', 'mix(vec3(.95),mix(accent(id),c,.25),step(q.y,.2+.5*id))'], step: ['mix(beton(p,m,d)*.6,vec3(.33,.18,.1),.5)*l', 'mix(c,vec3(.85),.6)'],
  tank: ['mix(vec3(.05,.10,.055),vec3(.12,.2,.08),vnoise(q*1.7))*(.4+l)', 'mix(c,vec3(.75,.93,1.),.35)'], tick: ['vec3(.03)', 'mix(vec3(.95),accent(.1),smoothstep(.2,.6,lum))'],
  skin: ['mix(beton(p,m,d)*l,c*.3+vec3(.03),step(.62,hash(floor(q/vec2(2.4,3.)))))', 'mix(vec3(.95,.97,1.)*l,c,.3)'], other: ['c*.3', 'mix(vec3(lum),vec3(.95),.6)'] };
const aged = (frag, age = 'other') => frag.replace('void main(){', 'void body(){') + `
void main(){body();float e=eraAt(p);if(e==0.)return;vec3 c=gl_FragColor.rgb,m=normalize(n),r;float d=distance(cameraPosition,p),lum=max(c.r,max(c.g,c.b)),id=hash(floor(p.xz/9.)+floor(p.y/6.)*3.);vec2 s=p.xz-MID;
  float in1=1.-max(outside(s),step(TOP-.5,p.y)),open=1.-smoothstep(12.,52.,length(s));vec3 l=uAmbSky*(.75+.35*m.y)+uAmbGnd*.35+uKey*max(dot(m,uSunDir),0.);
  if(e>0.){l=mix(l,uAmbSky*(.28+.5*open+.16*m.y)+.04,in1);r=${AGES[age][0]};
    ${age === 'plant' ? '' : 'vec4 v=wilds(p,m,d);r=mix(r,v.rgb*l*1.1,v.a);'}
    bool here=outside(cameraPosition.xz-MID)<.5&&cameraPosition.y<TOP+1.;vec3 to=p-cameraPosition;r=mix(r,here?uAmbSky*.34:skyCol(normalize(vec3(to.x,max(to.y,0.)*.6,to.z))),here?1.-exp(-d*.006):min(.78+.19*uMist,1.-exp(-d*uFog*(.55+.6*uMist))));
    ${age === 'glass' ? 'if(hash(floor(vec2(p.x+p.z,p.y)*vec2(.9,1.3)))<.62*e)discard;r=vec3(.5,.56,.48)*l;' : ''}c=mix(c,r,e);
  }else{l=mix(l,vec3(.92,.95,1.)*(.9+.1*m.y),in1);r=${AGES[age][1]};c=mix(c,r,-e);}
  gl_FragColor.rgb=${age === 'holo' ? 'gl_FragColor.rgb*(1.-max(e,0.))*(1.+.6*min(e,0.))' : 'c'};}`;
AGES.glass = AGES.holo = AGES.other;
const make = (frag, o = {}) => { const { age, uniforms, vertex = VERT, head = !o.vertex, ...rest } = o; return new THREE.ShaderMaterial({ uniforms: { ...G, uPlane, ...uniforms }, vertexShader: COMMON + PLACE + vertex, fragmentShader: COMMON + PLACE + (head ? HEAD : '') + aged(frag, age), ...rest }); };
const solidMat = () => make(`void main(){if(q.x>6.5&&q.x<7.5&&cameraPosition.y<p.y)discard;vec3 m=normalize(n),v=normalize(cameraPosition-p);vec2 s=p.xz-MID;float d=distance(cameraPosition,p),h=mod(p.y-${G0 - .02},6.),out1=max(outside(s),step(TOP-.5,p.y)),day=1.-min(uLamp,1.);vec3 t=tint(p.y),c;
  float open=1.-smoothstep(18.,46.,length(s));
  vec3 l=vec3(.085,.085,.125)+.04*m.y+wash(p)*.16+t*.07*(1.-h/6.)+uAmbSky*open*(.10+.35*day)+day*.05;l=mix(l,outdoors(m),out1);
  if(q.x>6.5&&q.x<7.5){ // polished floor: it mirrors the ceiling lights, or the sky where there is no ceiling
    float far=smoothstep(20.,70.,d);vec2 e=abs(fract(s)-.5),big=floor(s/4.);float line=smoothstep(.485,.497,max(e.x,e.y))*(1.-far),alt=mod(big.x+big.y,2.);
    vec3 b=mix(vec3(.17,.17,.22),vec3(.11,.11,.15),alt)*(1.-.4*line);if(out1>.5)b=mix(vec3(.36,.37,.42),vec3(.30,.31,.37),alt)*(1.-.25*line);
    c=b*l*mix(1.6,.9,out1);vec3 r=reflect(-v,m);float gr=vnoise(p.xz*.8),f=mix(.42,.10,out1)*(.75+.5*gr)+.5*pow(1.0001-max(dot(m,v),0.),4.);vec3 up;
    if(abs(p.y-uPlane)<.12){vec4 w=uReflMat*vec4(p.x,uPlane,p.z,1.);vec2 u=w.xy/w.w;float sp=(.0016+.0055*gr*gr)*(1.+far);u.x+=(hash(floor(s))-.5)*.0035*alt;up=vec3(0.);float n1=0.;
      for(int i=0;i<7;i++){float a=float(i)-3.,z=exp(-a*a*.14);up+=texture2D(uRefl,u+vec2((fract(float(i)*.618)-.5)*sp*.8,a*sp)).rgb*z;n1+=z;}up/=n1;}
    else{vec2 z=s+r.xz/max(r.y,.03)*5.65;up=hole(z)||outside(z)>.5?mix(vec3(.02,.02,.05),skyCol(vec3(r.x,abs(r.y),r.z)),.35+.4*day):vec3(.02,.02,.03)+t*tubes(z,.03+d*.002);up=mix(up,wash(vec3(z.x,p.y,z.y))*.35,smoothstep(.3,.05,r.y));}
    c=mix(c,up,min(f,.92));c+=t*line*.05*(1.-out1);
  }else if(q.x>7.5&&q.x<8.5){float w=fwidth(s.x)*.25+.004;c=vec3(.030,.030,.042)+wash(p)*.035+mix(vec3(.85,.93,1.),t,step(.5,hash(floor(s/4.))))*tubes(s,w)*1.1+vec3(1.,.08,.16)*lines(s+2.,w*.5)*.55;}
  else{float gl=pow(1.0001-max(dot(m,v),0.),3.);c=k*l*1.25+gl*.3*wash(p+reflect(-v,m)*6.)*(1.-out1);}
  c=mix(c,k*1.15,clamp(g,0.,1.))+k*max(g-1.,0.);gl_FragColor=vec4(air(c,p,min(g,1.)),1.);}`, { age: 'solid', side: THREE.DoubleSide });
// Shop windows look into a real room: the ray carries on behind the glass to a floor, walls, shelves and a display.
const shopMat = map => make(`uniform sampler2D map;
  void main(){vec3 m=normalize(n),r=normalize(p-cameraPosition),t=vec3(m.z,0.,-m.x);float w=floor(k.y*16.+.5),id=floor(k.x*64.+.5),D=k.z*10.,TALL=4.6,d=distance(p,cameraPosition),h1=hash(vec2(id,3.)),out1=outside(p.xz-MID-m.xz*2.);
    vec3 a=vec3(q,0.),b=vec3(dot(r,t),r.y,max(-dot(r,m),.02));vec3 hue=neon(h1),lamp=mix(vec3(.78,.86,.98),hue,.25+.6*step(.45,fract(h1*7.)))*(.42+.4*fract(h1*13.));
    float tx=(b.x>0.?w-a.x:-a.x)/(b.x>0.?max(b.x,.0005):min(b.x,-.0005)),ty=(b.y>0.?TALL-a.y:-a.y)/(b.y>0.?max(b.y,.0005):min(b.y,-.0005)),tz=D/b.z,hit=min(tz,min(tx,ty));vec3 e=a+b*hit,c;
    vec2 cell=vec2(mod(id,4.),floor(mod(id,16.)/4.));float lod=log2(max(1.,d*.055))+.3;
    if(hit==tz)c=textureLod(map,vec2((cell.x+clamp(e.x/w,.004,.996))*.25,1.-(cell.y+1.-clamp(e.y/TALL,.01,.99))*.125),lod).rgb;
    else if(hit==ty)c=b.y>0.?vec3(.25)+lamp*1.3*smoothstep(.22,.16,abs(fract(e.x/1.6)-.5))*smoothstep(.4,.36,abs(fract(e.z/1.8)-.5)):mix(vec3(.55,.5,.5),hue*.5,.3)*(.7+.3*step(.5,fract((floor(e.x*1.2)+floor(e.z*1.2))*.5)));
    else{vec2 s=vec2(e.z/D*.9,e.y/TALL);c=textureLod(map,vec2((mod(cell.x+1.,4.)+clamp(s.x,.004,.996))*.25,1.-(cell.y+1.-clamp(s.y,.01,.99))*.125),lod).rgb*.8;}
    c*=lamp*(1.12-.45*e.z/D);
    float dt=1.05/b.z;vec3 o=a+b*dt;if(dt<hit&&o.y<2.9){vec2 s=vec2(o.x/w*max(1.,floor(w/5.)),o.y/2.9);vec4 z=textureLod(map,vec2((mod(id,4.)+clamp(fract(s.x),.004,.996))*.25,.5-(floor(mod(id*7.,16.)/4.)+1.-clamp(s.y,.004,.996))*.125),max(0.,lod-.6));c=mix(c,z.rgb/max(z.a,.05)*lamp*1.08,smoothstep(.4,.6,z.a));}
    float f=.05+.6*pow(1.0001-max(-dot(r,m),0.),4.);vec3 mir=reflect(r,m);c=mix(c,mix(vec3(.04,.04,.07)+wash(p+mir*8.)*.4,skyCol(vec3(mir.x,abs(mir.y),mir.z)),out1),f);
    vec2 fr=vec2(min(a.x,w-a.x),min(a.y,TALL-a.y));float aw=max(fwidth(a.x),.004),bar=smoothstep(.11+aw,.11-aw,min(fr.x,fr.y)),mull=min(1.,.04/aw)*smoothstep(.035+aw,.035-min(aw,.03),abs(fract(a.x/w*max(2.,floor(w/2.)))-.5)*w/max(2.,floor(w/2.)));c=mix(c,vec3(.07,.075,.1),max(bar,mull*step(.1,a.y)*.9));c+=hue*smoothstep(.2,.13,fr.x)*smoothstep(.09,.13,fr.x)*1.;
    gl_FragColor=vec4(air(c*.95,p,.8),1.);}`, { age: 'shop', uniforms: { map: { value: map } } });
const signMat = map => make(`uniform sampler2D map;void main(){vec3 c=texture2D(map,q).rgb;gl_FragColor=vec4(air(c*(.9+g*.35),p,1.),1.);}`, { age: 'sign', uniforms: { map: { value: map } }, side: THREE.DoubleSide });
const glassMat = () => make(`void main(){vec3 m=normalize(n),v=normalize(cameraPosition-p);float f=pow(1.0001-abs(dot(m,v)),3.);vec3 c=mix(vec3(.5,.85,1.),pal(p.y*.02+dot(p.xz,vec2(.01))),.35);gl_FragColor=vec4(c*(.35+.65*min(uLamp+.4,1.)),.10+.42*f+g);}`, { age: 'glass', side: THREE.DoubleSide, transparent: true, depthWrite: false });
const stepMat = () => make(`void main(){vec3 l=vec3(.24,.25,.32);float s=q.y-uWorld*k.y*${SPEED.toFixed(2)},f=fract(s/.42),w=clamp(fwidth(s/.42),.02,1.),e=smoothstep(.12+w,.04,f)*(1.-smoothstep(.3,.9,w));vec3 c=vec3(.16,.17,.2)*(.75+.5*f)*l*2.;c+=tint(p.y)*e*.9;
  c=mix(c,(k.x>.5?vec3(.2,1.,.6):vec3(1.,.35,.5))*1.1,smoothstep(1.16,1.2,abs(q.x)));gl_FragColor=vec4(air(c,p,0.),1.);}`, { age: 'step', side: THREE.DoubleSide });
const tankMat = () => make(`void main(){ // fish swim in a few layers behind the glass
    vec3 m=normalize(n),r=normalize(p-cameraPosition),t=abs(m.y)>.5?vec3(1.,0.,0.):vec3(m.z,0.,-m.x);vec2 u=q;vec2 s=vec2(dot(r,t),r.y)/max(-dot(r,m),.25);vec3 c=mix(vec3(.0,.10,.26),vec3(.05,.55,.75),clamp(u.y/3.4,0.,1.));
    float a=vnoise(u*1.6+uWorld*.3),b=vnoise(u*1.9-uWorld*.24+5.);c+=vec3(.25,.8,.9)*pow(1.0001-abs(a-b),14.)*.5;
    for(int i=0;i<4;i++){float z=.4+float(i)*.7;vec2 o=u+s*z;float row=floor(o.y/.62),w=hash(vec2(row,float(i)+2.)),way=w>.5?1.:-1.;float x=o.x*way-uWorld*(.35+.7*w)+w*40.,id=floor(x/1.7);float on=step(.45,hash(vec2(id,row+float(i)*9.)));
      vec2 f=vec2(fract(x/1.7)*1.7-.85,(fract(o.y/.62)-.5)*.62+.05*sin(uWorld*2.+id));float body=length(f*vec2(1.,2.1))-.2,tail=max(abs(f.y)-(-.17-f.x)*.7,max(f.x+.17,-.36-f.x));float fish=smoothstep(.02,0.,min(body,tail))*on;c=mix(c,mix(pal(w*3.+id*.13),vec3(.1,.5,.7),float(i)*.2)*(1.05-.12*float(i)),fish);}
    c+=vec3(.3,.6,.8)*pow(1.0001-max(-dot(r,m),0.),4.);gl_FragColor=vec4(air(c,p,.8),1.);}`, { age: 'tank' });
// An advert: a picture from the atlas that gives way to the next one line by line, or a moving picture made on the spot.
const adMat = (map, holo) => make(`uniform sampler2D map;
  vec3 pic(vec2 u,float id,float tall,float lod){id=mod(id,16.);vec2 e=clamp(u,.006,.994);return textureLod(map,tall>.5?vec2((mod(id,8.)+e.x)*.125,.5-(floor(id/8.)+1.-e.y)*.25):vec2((mod(id,4.)+e.x)*.25,1.-(floor(id/4.)+1.-e.y)*.125),lod).rgb;}
  vec3 film(vec2 u,float id){float t=uWorld*.35+id*7.;vec2 z=(u-.5)*vec2(1.8,1.);id=mod(id,5.);
    if(id<1.){vec3 c=vec3(0.);for(int i=0;i<4;i++){float f=float(i),y=.62-f*.16+.13*vnoise(vec2(u.x*(2.5+f)+t*(.6+f*.3),t*.4+f*7.))+.03*vnoise(vec2(u.x*16.+t*2.,f));float d=y-u.y;if(d>0.)c=mix(vec3(.02,.16,.26),vec3(.10,.42,.52),f*.33)*(1.-d*1.1)+vec3(.85,.97,1.)*smoothstep(.05,0.,d)*(.4+.6*vnoise(vec2(u.x*40.,t*3.+f)));}return c;}
    if(id<2.){float a=0.;for(int i=0;i<5;i++){float f=float(i);vec2 o=vec2(sin(t*(.7+f*.21)+f*2.)*.55,cos(t*(.6+f*.17)+f)*.28);a+=.028/dot(z-o,z-o);}float e=smoothstep(.75,1.1,a);return neon(a*.35+t*.1)*e*(.35+.65*abs(sin(a*3.)))+vec3(.9)*smoothstep(.12,0.,abs(a-1.05));}
    if(id<3.){vec2 g=fract(z*26.)-.5,o=floor(z*26.)/26.;float b=smoothstep(.55,.1,length(o-vec2(sin(t*.8)*.45,cos(t*.6)*.16)))+.25*vnoise(o*4.+t);return mix(vec3(1.,.09,.18),vec3(.02,.0,.02),smoothstep(b*.72,b*.72-.12,length(g)));}
    if(id<4.){float y=abs(z.y)+.03,q=.16/y;vec2 g=abs(fract(vec2(z.x*q*5.,q*3.-t*2.))-.5);float w=.02+.05*q;return mix(vec3(.62,.45,1.),vec3(1.,.25,.6),step(0.,z.y))*(smoothstep(.5-w,.5,g.x)+smoothstep(.5-w,.5,g.y))*smoothstep(.02,.3,y)+vec3(1.,.2,.35)*smoothstep(.23,.22,length(z-vec2(0.,.12)))*step(.25,fract((z.y+t*.05)*18.));}
    float a=atan(z.y,z.x),l=length(z);vec3 c=vec3(.75,.94,1.)*smoothstep(.1,.0,abs(l-.34)-.09)*(.35+.65*vnoise(vec2(a*9.,l*9.-t)));c*=smoothstep(.13,.16,length(z-vec2(sin(t)*.05,0.)));return c*step(abs(z.y),.30+.08*sin(t*.5)-.2*z.x*z.x);}
  void main(){float d=distance(p,cameraPosition),sd=k.y,t=uWorld/(7.+6.*sd)+sd*31.,n0=floor(t),f=fract(t),tall=step(.5,k.z)*step(k.z,1.5),id=floor(k.x*64.+.5);vec3 c;vec2 u=q;
    if(k.z>2.5){float run=fract(q.x*.5-uWorld*(.05+.07*sd)+sd*9.);c=vec3(1.,.06,.14)*(.35+2.2*smoothstep(.82,1.,run));}
    else if(k.z>1.5){c=film(u,id+n0);float w=smoothstep(.93,.97,f);c=mix(c,film(u,id+n0+1.),step(1.-w,hash(vec2(floor(u.y*24.),n0))));vec2 e=(u-vec2(.05,.06))/vec2(.46);if(max(abs(e.x-.5),abs(e.y-.5))<.5){vec3 o=pic(e,id*3.+n0,0.,max(0.,log2(d*.10)));c=c*(1.-.75*min(max(o.r,max(o.g,o.b))*1.5,1.))*.8+o;}}
    else{float w=smoothstep(.90,.98,f),row=floor(u.y*mix(16.,32.,tall)),hr=hash(vec2(row,n0+id)),on=step(1.-w,hr);float slip=(smoothstep(.88,.92,f)*(1.-smoothstep(.98,1.,f))+.0)*(hr-.5)*.14;u.x=fract(u.x+slip);float lod=max(0.,log2(max(d,.1)*mix(.09,.07,tall)/max(g,.4)))*.9,pi=id+(n0+on)*5.,s2=.0035+abs(slip)*.12;
      c=pic(u,pi,tall,lod);if(d<60.){c.r=pic(u+vec2(s2,0.),pi,tall,lod).r;c.b=pic(u-vec2(s2,0.),pi,tall,lod).b;}}
    float ln=q.y*110.,aa=smoothstep(.6,.15,fwidth(ln));if(k.z<2.5){c*=1.-.32*aa*step(.5,fract(ln));c*=.88+.12*sin(q.y*5.-uWorld*1.3+sd*20.);${holo ? 'c+=vec3(.10,.13,.2)*(.12+.25*smoothstep(.02,.0,min(min(q.x,1.-q.x),min(q.y,1.-q.y))));' : 'c+=vec3(.012,.013,.02);'}}
    ${holo ? 'float a=1.-smoothstep(120.,260.,d);gl_FragColor=vec4(c*1.15*a*min(1.,d*.45),1.);' : 'gl_FragColor=vec4(air(c*1.12,p,1.),1.);'}}`, { age: holo ? 'holo' : 'ad', uniforms: { map: { value: map } }, side: THREE.DoubleSide, ...(holo ? { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending } : {}) });
// Everything that grows. g: 0 leaves and blades cut out of a picture, 2 bark, 3 lawn, 4 soil.
const TURF = `vec3 turf(vec2 w){float a=vnoise(w*.31),b=vnoise(w*1.3+7.),mow=smoothstep(-.25,.25,sin(w.x*1.9));vec3 c=mix(vec3(.10,.27,.085),vec3(.23,.43,.12),a*.55+b*.45);c=mix(c,vec3(.40,.41,.15),smoothstep(.62,.9,vnoise(w*.6+31.))*.55);return c*(.90+.16*mow);}
`;
const plantMat = (map, vertex) => make(`${TURF}uniform sampler2D map;
  void main(){vec3 m=normalize(n),v=normalize(cameraPosition-p);vec2 s=p.xz-MID;float d=distance(cameraPosition,p),h=mod(p.y-${G0 - .02},6.),out1=max(outside(s),step(TOP-.5,p.y)),day=1.-min(uLamp,1.);vec3 c;
    if(g<1.){vec4 t=texture2D(map,q);if(t.g<mix(.5,.24,smoothstep(6.,45.,d)))discard;c=k*(.22+1.45*t.r);vec3 bloom=mix(vec3(1.,.55,.80),vec3(1.,.93,.72),step(.5,hash(floor(p.xz*1.4))));c=mix(c,mix(vec3(.95,.72,.15),bloom,smoothstep(.55,.9,t.b))*(.35+.75*t.r),smoothstep(.2,.5,t.b));}
    else if(g<2.5){float a=vnoise(q*vec2(9.,2.2)),b=vnoise(q*vec2(26.,7.)+3.);c=k*(.35+.95*smoothstep(.25,.7,a*.65+b*.35));c=mix(c,vec3(.17,.27,.09),smoothstep(.55,.8,vnoise(q*vec2(2.,1.1)+p.xz))*.6);}
    else{float near=1.-smoothstep(10.,38.,d),a=vnoise(p.xz*vec2(38.,23.)),b=vnoise(p.xz*vec2(15.,27.)+5.);
      if(g>3.5)c=vec3(.13,.095,.07)*(.45+1.1*mix(.5,a*.6+b*.4,near));
      else{c=turf(p.xz);float cl=smoothstep(.60,.74,vnoise(p.xz*3.1+50.));c*=mix(vec3(1.),vec3(.72,.95,.8),cl*.7);c*=mix(1.,.42+1.15*(a*.5+b*.5),near);vec2 e=fract(p.xz*2.3)-.5,o=floor(p.xz*2.3);float ds=step(.93,hash(o))*smoothstep(.085,.05,length(e-(vec2(hash(o+3.),hash(o+8.))-.5)*.6));c=mix(c,vec3(.85,.86,.78),ds*(1.-smoothstep(12.,30.,d)));}}
    vec3 l=vec3(.085,.085,.125)+.05*m.y+wash(p)*.24+tint(p.y)*.07*(1.-h/6.)+uAmbSky*(1.-smoothstep(18.,46.,length(s)))*(.10+.35*day)+day*.05;l=mix(l*1.25,outdoors(m)+uKey*max(dot(-v,uSunDir),0.)*.35*step(g,1.),out1);
    gl_FragColor=vec4(air(c*l*1.35,p,0.),1.);}`, { age: 'plant', head: true, uniforms: { map: { value: map } }, vertex: vertex || VERT.replace('gl_Position', 'if(g<1.&&p.y>TOP)w.xz+=sin(uTime*1.2+p.xz*.45)*.05*smoothstep(TOP+.4,TOP+3.,p.y);gl_Position'), side: THREE.DoubleSide });
const tickMat = map => make(`uniform sampler2D map;void main(){float a=texture2D(map,vec2(q.x/27.5+uWorld*.012*(k.y>.5?1.:-1.),q.y)).r;vec3 h=neon(k.x+.02);gl_FragColor=vec4(air(h*(.07+1.15*a),p,1.),1.);}`, { age: 'tick', uniforms: { map: { value: map } } });
const skinMat = () => make(`void main(){ // the outside: scales of glass with a slow picture running through them
    vec3 m=normalize(n),v=normalize(cameraPosition-p);float d=distance(cameraPosition,p),day=1.-min(uLamp,1.);vec2 u=q/vec2(2.4,3.);u.x+=.5*mod(floor(u.y),2.);vec2 f=fract(u)-.5,id=floor(u);float h=hash(id),fine=smoothstep(.25,.9,max(fwidth(u.x),fwidth(u.y)));
    vec3 b=normalize(m+(vec3(h,fract(h*7.),fract(h*13.))-.5)*.22*(1.-fine));vec3 r=reflect(-v,b);float fr=.16+.8*pow(1.0001-max(dot(b,v),0.),3.);vec3 sky=skyCol(vec3(r.x,abs(r.y),r.z)),c=mix(vec3(.05,.06,.1)+uAmbSky*.10+uKey*max(dot(b,uSunDir),0.)*.25,sky,fr*(.55+.45*day));
    float seam=max(smoothstep(.45,.485,abs(f.x)),smoothstep(.455,.485,abs(f.y)))*(1.-fine);c=mix(c,vec3(.02,.025,.04),seam*.8);
    float a=vnoise(q*vec2(.045,.06)+vec2(uTime*.05,-uTime*.03)),w=vnoise(q*vec2(.09,.05)+a*3.-uTime*.04);vec3 led=pal(.62+a*.55+w*.25)*smoothstep(.36,.74,w)+pal(.1+a)*.16;
    vec2 px=fract(q*2.5)-.5;float dots=mix(smoothstep(.42,.2,length(px))*1.5,.62,smoothstep(.15,.6,fwidth(q.x)*2.5));c+=led*dots*(1.-seam)*mix(.42,.12,day)*(.7+.3*h);
    float edge=smoothstep(.9,.4,abs(q.y-${(ROOF + 2 - 6.15).toFixed(2)}))+smoothstep(.7,.2,q.y);c+=mix(vec3(.3,.9,1.),vec3(1.,.3,.8),.5+.5*sin(q.x*.05+uTime*.3))*edge*mix(1.1,.4,day);
    gl_FragColor=vec4(air(c,p,.4),1.);}`, { age: 'skin' });

/* ---------- build ---------- */
export function buildMall(scene, city) {
  const world = city.world, light = city.addLight, r = rng(2099), any = a => a[r() * a.length | 0];
  const B = new GB(), S = new GB(), SG = new GB(), GL = new GB(), ES = new GB(), TK = new GB(), SK = new GB(), PL = new GB(), TW = new GB(), AD = new GB(), HO = new GB(), TI = new GB(), SCR = [new GB(), new GB(), new GB()], glow = [];
  const white = rgb('#c9cede'), dark = rgb('#0c0d14'), steel = rgb('#8d95ab'), pink = rgb('#ff3f9f'), cyan = rgb('#bfeaff'), lime = rgb('#6ff5de'), violet = rgb('#8f78ff'), orange = rgb('#ff2440'), wood = rgb('#b98a5c'), leaf = [rgb('#3f9a52'), rgb('#5cb85a'), rgb('#2f7d56')];
  const NEON = [orange, cyan, violet, lime, pink], solid = (x, z, w, d, y0, y1) => world.box(x, z, w, d, y0, y1);
  const map = Array.from({ length: LV + 1 }, (_, j) => Array.from({ length: N + 2 }, (_, i) => Array.from({ length: N + 2 }, (_, k) => kind(i - 1, k - 1, Math.min(j, LV - 1))))), at = (i, k, j) => map[j][i + 1][k + 1];
  for (const col of map[LV]) for (let k = 0; k < col.length; k++) if (col[k] === HALL || col[k] === WALK) col[k] = WALK; // the roof
  const rects = test => { const done = new Set(), out = []; for (let k = 0; k < N; k++) for (let i = 0; i < N; i++) { const ok = (a, b) => a < N && b < N && !done.has(a * 100 + b) && test(a, b); if (!ok(i, k)) continue; let w = 1, d = 1; while (ok(i + w, k)) w++; grow: for (;; d++) for (let a = 0; a < w; a++) if (!ok(i + a, k + d)) break grow; for (let a = 0; a < w; a++) for (let b = 0; b < d; b++) done.add((i + a) * 100 + k + b); out.push([X0 + (i + w / 2) * C, Z0 + (k + d / 2) * C, w * C, d * C]); } return out; };
  // Straight runs of edge between two kinds of cell. n points from the first to the second.
  const edges = (j, test) => { const out = []; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) { const cell = q => dx ? [a, q] : [q, a], ok = q => q < N && test(...cell(q), cell(q)[0] + dx, cell(q)[1] + dz, dx, dz); if (!ok(b)) continue; let e = b; while (ok(e + 1)) e++; const line = (a + (dx + dz > 0 ? 1 : 0)) * C, m = (b + e + 1) / 2 * C, len = (e - b + 1) * C; out.push({ x: X0 + (dx ? line : m), z: Z0 + (dx ? m : line), len, dx, dz, n: e - b + 1 }); b = e; } return out; };
  // A wall quad facing nx, nz. s runs to the viewer's right from the middle.
  const face = (g, x, z, nx, nz, s0, s1, y0, y1, uv, c, gl = 0, off = 0) => { const P = (s, y) => v3(x + nz * s + nx * off, y, z - nx * s + nz * off); g.quad(P(s0, y0), P(s1, y0), P(s1, y1), P(s0, y1), v3(nx, 0, nz), uv, c, gl); };
  const bar = (e, y, h, w, c, gl = 0, off = 0, g = B) => g.box(e.x + e.dx * off, y, e.z + e.dz * off, e.dx ? w : e.len, h, e.dx ? e.len : w, c, gl, { skip: 'B' });
  const FL = [[7, 0], [7, 0], [7, 0], [7, 0]], CE = [[8, 0], [8, 0], [8, 0], [8, 0]];

  // kind 0 wide, 1 tall, 2 moving picture. g is its height in metres, which keeps small print sharp for as long as it matters.
  let adN = 0; const ad = (g, x, z, nx, nz, w, h, y, kind, both = true, off = .03) => { const c = [(adN++ * 7 % 16) / 64, r(), kind]; for (const f of both ? [1, -1] : [1]) face(g, x, z, nx * f, nz * f, -w / 2, w / 2, y, y + h, undefined, c, h, both ? off : 0); };
  const laser = (a, b, w = .035) => { const l = a.distanceTo(b) / 14, dir = b.clone().sub(a).normalize(), s = v3(0, 1, 0).cross(dir); if (s.length() < .1) s.set(1, 0, 0); s.normalize(); const t = dir.clone().cross(s), c = [0, r(), 3]; for (const n of [s, t]) { const e = n.clone().multiplyScalar(w); HO.quad(a.clone().sub(e), b.clone().sub(e), b.clone().add(e), a.clone().add(e), n, [[0, 0], [l, 0], [l, 1], [0, 1]], c, 1); } };

  /* floors, ceilings and what stands on them */
  B.box(MALL.x, 0, MALL.z, 148, G0 - .005, 148, rgb('#8b90a0'));
  let shop = 0; const fronts = [];
  for (let j = 0; j <= LV; j++) {
    const y = level(j), hue = NEON[j % 5];
    for (const [x, z, w, d] of rects((i, k) => j ? ![VOID, SHAFT, OUT].includes(at(i, k, j)) : on(at(i, k, 0)))) {
      B.quad(v3(x - w / 2, y, z + d / 2), v3(x + w / 2, y, z + d / 2), v3(x + w / 2, y, z - d / 2), v3(x - w / 2, y, z - d / 2), v3(0, 1, 0), FL, white);
      if (j) { B.quad(v3(x - w / 2, y - SLAB, z - d / 2), v3(x + w / 2, y - SLAB, z - d / 2), v3(x + w / 2, y - SLAB, z + d / 2), v3(x - w / 2, y - SLAB, z + d / 2), v3(0, -1, 0), CE, white); solid(x, z, w, d, y - SLAB, y); }
    }
    if (j < LV) for (const [x, z, w, d] of rects((i, k) => at(i, k, j) === SHOP)) solid(x, z, w, d, y, y + F - SLAB);
    if (j) { // lit edges, glass railings
      for (const e of edges(j, (i, k, a, b) => ![VOID, SHAFT, OUT].includes(at(i, k, j)) && [VOID, OUT].includes(at(a, b, j)) && (j === LV || at(i, k, j) !== SHOP))) { if (j === LV && Math.max(Math.abs(e.x - MALL.x), Math.abs(e.z - MALL.z)) > H - .1 && e.len > 20) continue; bar(e, y - SLAB - .08, SLAB + .08, .14, dark, 0, .05); bar(e, y - .02, .03, .05, hue, 1.4, .13); face(TI, e.x, e.z, e.dx, e.dz, -e.len / 2, e.len / 2, y - SLAB - .06, y - .02, [[0, 0], [e.len, 0], [e.len, 1], [0, 1]], [(j % 5) / 5, j % 2, 0], 1, .135); }
      for (const e of edges(j, (i, k, a, b, dx, dz) => (on(at(i, k, j)) || (j === LV && at(i, k, j) === SHOP)) && (at(a, b, j) === VOID || (at(a, b, j) === OUT && at(i, k, j) === WALK && j < LV)) && !landing(i, k, dx, dz, j))) {
        face(GL, e.x, e.z, e.dx, e.dz, -e.len / 2, e.len / 2, y + .06, y + 1.02, undefined, white, 0, -.12); bar(e, y + 1.02, .07, .09, steel, 0, -.12); solid(e.x - e.dx * .12, e.z - e.dz * .12, e.dx ? .14 : e.len, e.dx ? e.len : .14, y, y + 1.09);
      }
    }
    if (j === LV) break;
    /* shop fronts: units of one to three cells */
    for (const e of edges(j, (i, k, a, b) => (on(at(i, k, j)) || at(i, k, j) === VOID) && at(a, b, j) === SHOP).concat(j ? [] : edges(0, (i, k, a, b) => at(i, k, 0) === SHOP && at(a, b, 0) === OUT).map(e => ({ ...e, out: true })))) {
      const nx = e.out ? e.dx : -e.dx, nz = e.out ? e.dz : -e.dz; let s = 0;
      while (s < e.n) { const n = Math.min(e.n - s, e.n - s === 4 ? 2 : 1 + (r() * 2.6 | 0)), w = n * C, m = -e.len / 2 + s * C + w / 2, id = shop++ * 13 % 32, tall = 4.6; s += n; if (!e.out) fronts.push({ x: e.x + nz * m, z: e.z - nx * m, y, id, name: NAMES[id] }); const u = [[0, 0], [w, 0], [w, tall], [0, tall]];
        face(S, e.x, e.z, nx, nz, m - w / 2, m + w / 2, y, y + tall, u, [id / 64, w / 16, (n > 1 ? .6 : .42)], 0, .02); const sw = Math.min(w - .7, 5.2);
        face(SG, e.x, e.z, nx, nz, m - sw / 2, m + sw / 2, y + 4.72, y + 4.72 + Math.min(.86, sw / 4), signUV(id), white, .6, .2);
        if (e.out) light(e.x + nx * 3 + nz * m, e.z + nz * 3 - nx * m, 8, any(['#a8e4ff', '#ff9ad8', '#cfe0ff']), .6);
        if (!e.out && r() < .42) { const a = m - w / 2 + .1; ad(AD, e.x + nx * .75 + nz * a, e.z + nz * .75 - nx * a, nz, -nx, .95, 1.9, y + 2.6, 1); }
        if (r() < .1 && !e.out) { const bx = e.x + nx * 1.1 + nz * m, bz = e.z + nz * 1.1 - nx * m; const uv = extra(any(['SALE 70%', 'OPEN 24H'])); for (const f of [0, Math.PI]) SG.at(bx, y + 3.1, bz, Math.atan2(nz, -nx) + f).quad(v3(-.8, 0, .04), v3(.8, 0, .04), v3(.8, .4, .04), v3(-.8, .4, .04), v3(0, 0, 1), uv, white, .8).home(); } }
      const back = { ...e, dx: nx, dz: nz }; bar(back, y + 4.6, F - SLAB - 4.6, .16, dark, 0, .02); bar(back, y + 4.6, .06, .05, NEON[(j + e.n) % 5], 1.2, .12); bar(back, y, .1, .06, NEON[(j + 2) % 5], .9, .05);
    }
    // the lift shafts
    for (const e of edges(j, (i, k, a, b, dx, dz) => at(i, k, j) === SHAFT && !LIFTS.some(l => l.i === i && l.k === k && l.dx === dx && l.dz === dz))) { face(B, e.x, e.z, -e.dx, -e.dz, -2, 2, y - SLAB, y + F - SLAB, undefined, dark, 0, .02); const i = Math.round((e.x + e.dx * 2 - X0) / C - .5), k = Math.round((e.z + e.dz * 2 - Z0) / C - .5); if (!on(at(i, k, j))) continue; face(B, e.x, e.z, e.dx, e.dz, -2, 2, y, y + F - SLAB, undefined, steel, 0, .1); for (const s of [-1, 0, 1]) face(B, e.x, e.z, e.dx, e.dz, s * 1.2 - .04, s * 1.2 + .04, y, y + F - SLAB, undefined, hue, 1.2, .13); solid(e.x, e.z, e.dx ? .2 : 4, e.dx ? 4 : .2, y - SLAB, y + F - SLAB); }
  }

  /* escalators */
  for (const e of STEPS) {
    const X = (q, s) => e.dx ? [MALL.x + e.dx * q, MALL.z + s] : [MALL.x + s, MALL.z + e.dz * q], s0 = e.lane * 2, lo = Math.min(e.from, e.to), P = (q, s, dy = 0) => { const [x, z] = X(q, s0 + s); return v3(x, stepY(e, q) + dy, z); }, len = Math.hypot(F, FAR - NEAR), way = e.up ? 1 : -1, k = [e.up ? 1 : 0, way, 0], a = e.from, b = e.to;
    ES.quad(P(a, -1.2), P(a, 1.2), P(b, 1.2), P(b, -1.2), v3(0, 1, 0), [[-1.2, 0], [1.2, 0], [1.2, len], [-1.2, len]], k); B.quad(P(a, -1.35, -.75), P(a, 1.35, -.75), P(b, 1.35, -.75), P(b, -1.35, -.75), v3(0, -1, 0), undefined, rgb('#5a6078'));
    for (const s of [-1.3, 1.3]) { const nn = e.dx ? v3(0, 0, Math.sign(s)) : v3(Math.sign(s), 0, 0); B.quad(P(a, s * 1.04, -.75), P(b, s * 1.04, -.75), P(b, s * 1.04, .12), P(a, s * 1.04, .12), nn, undefined, steel); GL.quad(P(a, s, .1), P(b, s, .1), P(b, s, .98), P(a, s, .98), nn, undefined, white); for (const [y0, y1, c, g] of [[.98, 1.08, dark, 0], [-.45, -.35, e.up ? lime : pink, 1.2]]) B.quad(P(a, s * 1.05, y0), P(b, s * 1.05, y0), P(b, s * 1.05, y1), P(a, s * 1.05, y1), nn, undefined, c, g); }
    for (const s of [-.7, 0, .7]) B.quad(P(a, s - .05, -.77), P(b, s - .05, -.77), P(b, s + .05, -.77), P(a, s + .05, -.77), v3(0, -1, 0), undefined, s ? steel : e.up ? lime : pink, s ? .6 : 1.2);
    for (let i = 0; i < 6; i++) { const q0 = lo + i * 2, y0 = Math.min(stepY(e, q0), stepY(e, q0 + 2)), [x, z] = X(q0 + 1, s0); solid(x, z, e.dx ? 2 : 2.7, e.dx ? 2.7 : 2, y0 - .75, y0 - .02); for (const s of [-1, 1]) { const [u, v] = X(q0 + 1, s0 + s * 1.42); solid(u, v, e.dx ? 2 : .12, e.dx ? .12 : 2, y0 - .75, y0 + 1.9); } }
  }
  /* ---- adverts ---- */
  for (const s of [-1, 1]) for (const t of [-1, 1]) { // floating stacks in the corners of the atrium
    const n = Math.SQRT1_2, tall = (s + t) / 2; for (let y = 8 + r() * 3; y < 45;) { const kind = r() < .3 ? 2 : r() < .55 ? 0 : 1, w = kind === 1 ? 2.2 + r() * 1.2 : 4.6 + r() * 1.8, h = kind === 1 ? w * 2 : w / 2, o = (r() - .5) * 2.4, q = 13 + r() * 1.2, x = MALL.x + s * q + t * o * n, z = MALL.z + t * q - s * o * n; ad(r() < .35 ? AD : HO, x, z, -s * n, -t * n, w, h, y, kind); if (kind === 1) ad(HO, x + t * n * (w / 2 + 1.6), z - s * n * (w / 2 + 1.6), -s * n, -t * n, 2.6, 1.3, y + h - 1.5 - r() * 2, 0); y += h + .5 + r() * 1.2; } }
  [[1, 0, 4], [0, -1, 3], [-1, 0, 5], [0, 1, 6]].forEach(([dx, dz, j]) => { ad(HO, MALL.x + dx * 19.2, MALL.z + dz * 19.2, -dx, -dz, 13, 6.5, level(j) + .3, 2); for (const s of [-1, 1]) for (const q of [2, 7]) ad(HO, MALL.x + dx * 19.4 + dz * s * 7, MALL.z + dz * 19.4 + dx * s * 7, -dx, -dz, 1.9, 3.8, level(q) - 1 + r() * 2, 1); });
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { for (let j = 1; j < LV; j++) if (j !== 2) ad(j % 3 ? HO : AD, MALL.x + dx * (33 + j % 2 * 3), MALL.z + dz * (33 + j % 2 * 3), dx, dz, 6.6, 3.3, level(j) + 2.6, j % 2 ? 2 : 0); for (let j = 1; j < LV; j++) ad(HO, MALL.x + dx * 64, MALL.z + dz * 64, dx, dz, 6.4, 3.2, level(j) + 3.6, j % 2 ? 0 : 2); }
  for (const a of [-1, 1]) for (const b of [-1, 1]) for (let j = 1; j < LV; j++) { const e = (j + a + b + 8) % 4, dx = [1, 0, -1, 0][e], dz = [0, 1, 0, -1][e]; ad(HO, MALL.x + a * 42 + dx * 7.4, MALL.z + b * 42 + dz * 7.4, -dx, -dz, j % 3 ? 2.4 : 8, j % 3 ? 4.8 : 4, level(j) + (j % 3 ? -1.4 : 1.8), j % 3 ? 1 : 2); }
  for (let j = 0; j < LV; j++) for (const [q, ts] of [[58, [-46, -26, 0, 26, 46]], [42, [-20, 20]], [24, [-9, 9]]]) for (const s of [-1, 1]) for (const t of ts) { if ((j * 3 + t + q * s + 99) % 4 === 0) continue; ad(HO, MALL.x + s * q, MALL.z + t, 0, 1, 2.9, 1.45, level(j) + 3.95, 0); ad(HO, MALL.x + t, MALL.z + s * q, 1, 0, 2.9, 1.45, level(j) + 3.95, 0); }
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .3, b = a + 2.2 + r(), p = (q, y) => v3(MALL.x + Math.sin(q) * 21, y, MALL.z + Math.cos(q) * 21); laser(p(a, 5.4 + r() * 12), p(b, 28 + r() * 18)); }
  for (const s of [-1, 1]) for (const t of [-1.2, 1.2]) for (const j of [2, 4, 6]) { laser(v3(MALL.x + s * 22, level(j) + 5.3, MALL.z + t), v3(MALL.x + s * 67, level(j) + 5.3, MALL.z + t)); laser(v3(MALL.x + t, level(j) + 5.3, MALL.z + s * 22), v3(MALL.x + t, level(j) + 5.3, MALL.z + s * 67)); }

  // Floor numbers hang over the inner bridges.
  for (let j = 0; j < LV; j++) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const s of [-1, 1]) { const q = 40 - .1, x = MALL.x + dx * (s < 0 ? q : 44.1), z = MALL.z + dz * (s < 0 ? q : 44.1); face(SG, x, z, dx * s, dz * s, -1.9, 1.9, level(j) + 4.55, level(j) + 5.5, extra(`${j + 1}F`), white, .8, .05); }

  /* lifts: the Warren's machine with bigger storeys */
  const stub = { quad: (a, b, c, d, n) => B.quad(a, b, c, d, n, undefined, steel) }, inside = solidMat();
  const lifts = LIFTS.map(l => new Lift(l, { x: cx(l.i), z: cz(l.k), y0: G0, F: F / 2, top: LV * 2, walks: Array.from({ length: LV - 1 }, (_, i) => i * 2 + 2), streets: [], K: B, S: SG, W: stub, U: B, US: SG, UW: stub, wideUV: () => extra('LIFT'), panelUV: () => undefined, add: c => world.add(c), light: () => { }, lamp: () => { }, material: inside, label: j => `Floor ${j / 2 + 1} / ${FLOORS[j / 2].split(' / ')[1]}`, street: 'Floor 1 / Atrium' }));

  /* columns, benches and planting */
  const rp = rng(515), bark = rgb('#7a5f49'), leafUV = [[.004, .01], [.329, .01], [.329, .99], [.004, .99]];
  const limb = (a, b, r0, r1, seg = 7) => { // a round branch from a to b
    const d = b.clone().sub(a), l = d.length(); d.normalize(); const u = v3(d.z, 0, -d.x); if (u.length() < .05) u.set(1, 0, 0); u.normalize(); const w = d.clone().cross(u); let was;
    for (let i = 0; i <= seg; i++) { const t = i / seg * TAU, o = u.clone().multiplyScalar(Math.cos(t)).addScaledVector(w, Math.sin(t)), now = [a.clone().addScaledVector(o, r0), b.clone().addScaledVector(o, r1), o, i / seg]; if (was) PL.quad(was[0], now[0], now[1], was[1], [was[2], now[2], now[2], was[2]], [[was[3], 0], [now[3], 0], [now[3], l], [was[3], l]], bark, 2); was = now; } };
  const clump = (x, y, z, R, co, n) => { // a dark heart with overlapping sprays of leaves round it
    B.ball(x, y, z, R * .62, 6, co.map(q => q * .22), 0, .85); const o = rp() * TAU;
    for (let i = 0; i < n; i++) { const h = 1 - 2 * (i + .5) / n, a = o + i * 2.4, q = Math.sqrt(1 - h * h), d = v3(q * Math.cos(a), h, q * Math.sin(a)), f = d.clone().add(v3(rp() - .5, rp() - .5, rp() - .5)).normalize(), t = rp() * TAU, u = v3(f.z, 0, -f.x); if (u.length() < .05) u.set(1, 0, 0); u.normalize(); const w = f.clone().cross(u), e = u.clone().multiplyScalar(Math.cos(t)).addScaledVector(w, Math.sin(t)), g = f.clone().cross(e), k = R * (.62 + rp() * .2), m = v3(x + d.x * R * .66, y + d.y * R * .56, z + d.z * R * .66), P = (i, j) => m.clone().addScaledVector(e, i * k).addScaledVector(g, j * k), v = (.72 + .5 * rp()) * (.78 + .26 * h);
      PL.quad(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), d, leafUV, [co[0] * v * (.9 + rp() * .35), co[1] * v, co[2] * v], 0); } };
  const plant = (x, y, z, s = 1, tree) => { const crown = []; for (let i = 0; i < (tree ? 5 : 4); i++) crown.push([x + (r() - .5) * 1.5 * s, y + (tree ? 2.6 : .25) * s + r() * .9 * s, z + (r() - .5) * 1.5 * s, (tree ? .85 : .42) * s * (.7 + r() * .5), any(leaf)]);
    if (tree) { const fork = v3(x + (rp() - .5) * .2 * s, y + 1.75 * s, z + (rp() - .5) * .2 * s); limb(v3(x, y - .05, z), v3(x, y + .22 * s, z), .24 * s, .14 * s); limb(v3(x, y + .2 * s, z), fork, .14 * s, .1 * s); for (const [a, b, c] of crown) limb(fork.clone(), v3(a, b, c), .075 * s, .03 * s, 5); }
    for (const [a, b, c, q, co] of crown) clump(a, b, c, q * (tree ? 1.08 : 1.15), co, tree ? 17 : 10); };
  const planter = (x, y, z, w, d, tree) => { B.box(x, y, z, w, .55, d, white); B.box(x, y + .06, z, w + .06, .07, d + .06, cyan, 1); PL.box(x, y + .55, z, w - .12, .015, d - .12, white, 4); solid(x, z, w, d, y, y + .55); const n = Math.max(1, Math.round(Math.max(w, d) / 1.3)); for (let i = 0; i < n; i++) { const t = (i + .5) / n - .5; plant(x + (w > d ? t * w : 0), y + .5, z + (w > d ? 0 : t * d), .8, tree && i % 2 === 0); } };
  const bench = (x, y, z, a, len = 2) => { const w = Math.abs(Math.cos(a)) > .5; B.box(x, y + .36, z, w ? len : .55, .1, w ? .55 : len, white).box(x, y + .28, z, w ? len - .1 : .4, .05, w ? .4 : len - .1, cyan, 1.1).box(x, y, z, w ? len * .6 : .3, .28, w ? .3 : len * .6, dark); world.seat(x, y + .46, z, a, len / 2 - .3, { open: true }); };
  for (const [a, b] of [[26, 26], [32.6, 32.6], [51.4, 51.4], [51.4, 32.6], [32.6, 51.4]]) for (const s of [-1, 1]) for (const t of [-1, 1]) { const x = MALL.x + a * s, z = MALL.z + b * t; B.cyl(x, G0, ROOF - SLAB, z, .55, .55, 12, white); for (let j = 0; j < LV; j++) B.cyl(x, level(j) + 2.9, level(j) + 3.05, z, .6, .6, 12, NEON[(j + (a > 40 ? 2 : 0)) % 5], 1.2); world.cyl(x, z, .55, 0, ROOF); for (let j = 0; j < LV; j++) for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if ((j + (nx ? 0 : 1)) % 2 || a < 30) { ad(AD, x + nx * .6, z + nz * .6, nx, nz, 1.06, 2.12, level(j) + .62, 1, false); if (a < 50) ad(AD, x + nx * .6, z + nz * .6, nx, nz, 1.06, .53, level(j) + 3.3, 0, false); } }
  for (let j = 0; j <= LV; j++) for (const s of [-1, 1]) { const y = level(j); for (const t of [-1, 1]) { planter(MALL.x + s * 24, y, MALL.z + t * 12.5, 1, 3.4, j % 2 === 0); planter(MALL.x + t * 12.5, y, MALL.z + s * 24, 3.4, 1, j % 2 === 1); } if (j) { bench(MALL.x + s * 24, y, MALL.z + 5.5, s > 0 ? -Math.PI / 2 : Math.PI / 2); bench(MALL.x - 5.5, y, MALL.z + s * 24, s > 0 ? Math.PI : 0); } }

  /* the halls */
  const people = [], tellers = (x, y, z, a, st) => people.push([x, y, z, a, st]);
  for (const [j, su, sv, o, what] of HALLS) {
    const y = level(j), mx = MALL.x + su * (o ? 20 : 50), mz = MALL.z + sv * (o ? 50 : 20), pos = (s, t) => o ? [mx + s, mz + t] : [mx + t, mz + s], turn = o ? 0 : Math.PI / 2; // s runs along the 24 m side, t across. turn faces +t
    const bx = (s, t, ds, h, dt, c, g = 0, up = 0, hard = true) => { const [x, z] = pos(s, t); B.box(x, y + up, z, o ? ds : dt, h, o ? dt : ds, c, g, { skip: 'B' }); if (hard) solid(x, z, o ? ds : dt, o ? dt : ds, y + up, y + up + h); };
    const seat = (s, t, a, half = 0, h = .5, opt) => { const [x, z] = pos(s, t); world.seat(x, y + h, z, a, half, opt); }, who = (s, t, a, st) => tellers(...(([x, z]) => [x, y, z])(pos(s, t)), a, st), board = (name, w) => { for (const f of [-1, 1]) for (const g of [-1, 1]) { const [x, z] = pos(0, f * 5.95); face(SG, x, z, o ? 0 : g, o ? g : 0, -w / 2, w / 2, y + 5.6 - w / 4, y + 5.6, extra(name), white, .8, .04); } };
    for (const s of [-11.4, 11.4]) for (const t of [-5.4, 5.4]) { const [x, z] = pos(s, t); B.cyl(x, y, y + F - SLAB, z, .22, .22, 8, white); world.cyl(x, z, .22, y, y + F - SLAB); }
    if (what === 'garden') { board(j ? 'SKY GARDEN' : 'WELCOME', 6); for (const s of [-8, 0, 8]) for (const t of [-3, 3]) { const [x, z] = pos(s, t); planter(x, y, z, o ? 4 : 2, o ? 2 : 4, true); const [u, v] = pos(s, t + (t > 0 ? -1.6 : 1.6)); bench(u, y, v, turn + (t > 0 ? Math.PI : 0)); } for (const s of [-4, 4]) { const [x, z] = pos(s, 0); B.cyl(x, y, y + .5, z, 1.3, 1.3, 20, white).cyl(x, y + .5, y + .54, z, 1.1, 1.1, 20, cyan, .9); world.cyl(x, z, 1.3, y, y + .5); who(s, 2, turn + Math.PI, 4); } }
    if (what === 'arcade') { board('ARCADE', 6); for (const t of [-3.4, 0, 3.4]) for (let i = 0; i < 12; i++) { const s = -9.4 + i * 1.7, c = NEON[i % 5]; for (const f of [-1, 1]) { bx(s, t + f * .45, 1.1, 1.95, .8, dark, 0, 0, false); bx(s, t + f * .87, .9, .62, .04, NEON[(i * 3 + (f > 0 ? 1 : 0)) % 5], .95, 1.05, false); bx(s, t + f * .87, .96, .24, .06, c, 1.2, 1.72, false); bx(s, t + f * 1, 1, .1, .34, steel, 0, .86, false); if (r() < .3) who(s, t + f * 1.55, turn + (f > 0 ? Math.PI : 0), 4); } } for (const t of [-3.4, 0, 3.4]) { const [x, z] = pos(-.05, t); solid(x, z, o ? 20 : 1.8, o ? 1.8 : 20, y, y + 1.95); } }
    if (what === 'food') { board('FOOD COURT', 7); for (const s of [-1, 1]) { bx(s * 10.6, 0, 1, 1.1, 8, white); bx(s * 10.6, 0, 1.1, .1, 8.1, orange, 1.1, 1.1, false); bx(s * 11.2, 0, .1, 1.1, 8, NEON[s + 2], .9, 2.8, false); for (const t of [-3, 0, 3]) who(s * 11.6, t, o ? -s * Math.PI / 2 : s > 0 ? Math.PI : 0, 4); }
      for (const s of [-7.4, -3.7, 0, 3.7, 7.4]) for (const t of [-3.7, 0, 3.7]) { const [x, z] = pos(s, t); B.cyl(x, y, y + .74, z, .08, .08, 6, steel).cyl(x, y + .74, y + .8, z, .62, .62, 14, white).cyl(x, y + .8, y + .83, z, .12, .12, 8, any(NEON), 1.1); world.cyl(x, z, .4, y, y + .8); for (let q = 0; q < 4; q++) { const a = q * Math.PI / 2 + .78, u = x + Math.sin(a) * 1.05, v = z + Math.cos(a) * 1.05; B.cyl(u, y, y + .42, v, .05, .05, 5, steel).cyl(u, y + .42, y + .5, v, .24, .24, 10, any([pink, cyan, orange])); world.seat(u, y + .5, v, a + Math.PI, 0); if (r() < .22) who(s + (o ? Math.sin(a) : Math.cos(a)) * 1.6, t + (o ? Math.cos(a) : Math.sin(a)) * 1.6, a + Math.PI, 4); } } }
    if (what === 'cars') { board('HOVER SHOWROOM', 8); [['#ff4fc3', -7.6], ['#e9eef8', 0], ['#35e8ff', 7.6]].forEach(([c, s]) => { const [x, z] = pos(s, 0), k = rgb(c), a = turn + .5; B.cyl(x, y, y + .3, z, 3.1, 3.1, 32, white).cyl(x, y + .3, y + .34, z, 2.9, 2.9, 32, dark).cyl(x, y + .12, y + .2, z, 3.14, 3.14, 32, cyan, 1.2); world.cyl(x, z, 3.1, y, y + .34); solid(x, z, 3, 3, y, y + 1.5); B.at(x, y + .75, z, a); B.box(0, 0, 0, 1.9, .42, 4.4, k).box(0, .42, -.3, 1.6, .42, 2.1, dark).box(0, -.1, 0, 1.6, .1, 3.8, cyan, 1.2).box(0, .12, 2.21, 1.6, .1, .04, [1, 1, .9], 1.3).box(0, .16, -2.21, 1.7, .08, .04, [1, .2, .3], 1.3); for (const f of [-1, 1]) B.box(f * 1.05, .02, 1.2, .3, .24, 1, k).box(f * 1.05, .02, -1.3, .3, .3, 1.1, k); B.home(); who(s + 2.2, 4, turn + Math.PI, 4); }); }
    if (what === 'aqua') { board('AQUARIUM', 7); for (const [s, t, w, d] of [[-7, 0, 6, 3], [1, -3, 6, 2.4], [1, 3.4, 6, 2.4], [8.4, 0, 3, 6]]) { bx(s, t, w + .2, .5, d + .2, dark); const [x, z] = pos(s, t), W = o ? w : d, D = o ? d : w; for (const [nx, nz, l, q] of [[1, 0, D, W / 2], [-1, 0, D, W / 2], [0, 1, W, D / 2], [0, -1, W, D / 2]]) face(TK, x + nx * q, z + nz * q, nx, nz, -l / 2, l / 2, y + .5, y + 3.9, [[s, 0], [s + l, 0], [s + l, 3.4], [s, 3.4]], white); bx(s, t, w + .2, .3, d + .2, dark, 0, 3.9, false); bx(s, t, w + .24, .06, d + .24, cyan, 1.2, 3.95, false); solid(x, z, W, D, y, y + 4.2); who(s + r() * 2 - 1, t + d / 2 + 1, turn + Math.PI, 4); } }
    if (what === 'music') { board('RECORDS', 6); for (const s of [-8, -4, 0, 4, 8]) for (const t of [-3, 2.6]) { bx(s, t, 1.4, .85, 4, white); for (let i = 0; i < 9; i++) bx(s, t - 1.8 + i * .45, 1.2, .2 + r() * .1, .3, any(NEON), .25, .85, false); bx(s, t, 1.44, .06, 4.04, pink, 1.1, .3, false); if (r() < .7) who(s + 1.3, t + r() * 2 - 1, o ? -Math.PI / 2 : Math.PI, 4); } }
    if (what === 'pods') { board('CAPSULE ROOMS', 7); for (const s of [-9, -5.4, -1.8, 1.8, 5.4, 9]) for (const f of [-1, 1]) for (const h of [0, 1.7]) { bx(s, f * 3.6, 3.2, .16, 3, white, 0, h + 1.48, false); bx(s, f * 3.6, 3.2, .22, 3, white, 0, h, false); bx(s, f * 3.6, 2.9, .2, 2.8, any([rgb('#ffd9ee'), rgb('#d9f4ff'), rgb('#e6dcff')]), .25, h + .22, false); for (const e of [-1.55, 1.55]) bx(s + e, f * 3.6, .1, 1.3, 3, white, 0, h + .2, false); bx(s, f * 2.12, 3.2, .06, .04, h ? pink : cyan, 1.3, h + 1.52, false); bx(s, f * 5, 2.9, 1.2, .06, violet, .55, h + .3, false); if (!h) seat(s, f * 2.35, turn + (f > 0 ? Math.PI : 0), 1, .42); }
      for (const s of [-9, -5.4, -1.8, 1.8, 5.4, 9]) for (const f of [-1, 1]) { const [x, z] = pos(s, f * 3.7); solid(x, z, o ? 3.2 : 2.6, o ? 2.6 : 3.2, y, y + .42); solid(x, z, o ? 3.2 : 3, o ? 3 : 3.2, y + 1.48, y + 3.36); const [u, v] = pos(s + 1.6, f * 3.6); solid(u, v, o ? .2 : 3, o ? 3 : .2, y, y + 1.6); } who(0, 0, 1, 4); who(4, .6, 2, 4); }
    if (what === 'cinema') { board('CINEMA', 6); const [x, z] = pos(-11, 0), nx = o ? 1 : 0, nz = o ? 0 : 1; face(SCR[1], x, z, nx, nz, -5.2, 5.2, y + 1, y + 4.9, undefined, white); bx(-11.3, 0, .4, 4.6, 11, dark, 0, .6); for (let i = 0; i < 5; i++) for (const t of [-3, 0, 3]) { const s = -4 + i * 2.6, a = o ? -Math.PI / 2 : Math.PI; bx(s, t, .8, .42, 2.2, pink, 0, 0, false); bx(s + .42, t, .16, 1.05, 2.2, violet, .1, 0, false); bx(s, t, .82, .05, 2.22, cyan, 1, .06, false); const [u, v] = pos(s, t); solid(u, v, o ? .8 : 2.2, o ? 2.2 : .8, y, y + .42); seat(s - .05, t, a, .7, .42); } }
    if (what === 'dance') { board('HOLO FLOOR', 7); for (let i = 0; i < 10; i++) for (let q = 0; q < 5; q++) { const c = NEON[(i * 2 + q * 3) % 5]; bx(-9 + i * 2, -4 + q * 2, 1.86, .06, 1.86, c.map(v => v * .5), .8, .005, false); } for (let i = 0; i < 16; i++) who(-9 + r() * 18, -4 + r() * 8, r() * 6, 1 + (r() * 3 | 0)); for (const s of [-1, 1]) { bx(s * 11, 0, 1, 2.6, 3, dark); bx(s * 10.47, 0, .04, 2, 2.4, violet, 1, .3, false); } }
  }

  /* the wells: a tree, a tall tank, rings of light, a stack of old televisions */
  { const w = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [MALL.x + a * 42, MALL.z + b * 42]);
    { const [x, z] = w[0]; B.cyl(x, G0, .9, z, 3, 3, 28, white).cyl(x, .5, .6, z, 3.04, 3.04, 28, lime, 1.1); limb(v3(x, .85, z), v3(x, 1.6, z), .85, .55, 10); limb(v3(x, 1.5, z), v3(x, 13, z), .55, .28, 10); PL.cyl(x, .88, .905, z, 2.9, 2.9, 28, white, 4); world.cyl(x, z, 3, 0, .9); world.cyl(x, z, .6, 0, 13); for (let i = 0; i < 26; i++) { const a = i * 2.4, h = 7 + i * .42, q = 2.6 * (1 - i / 40) * (.5 + r() * .7); clump(x + Math.sin(a) * q, h, z + Math.cos(a) * q, 1.1 + r() * .7, any([pink, rgb('#ff9ad8'), rgb('#ffc2e6')]), 16); } }
    { const [x, z] = w[1], R = 3.4; for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, b = (i + 1) / 20 * TAU, l = R * TAU / 20; TK.quad(v3(x + Math.sin(a) * R, .8, z + Math.cos(a) * R), v3(x + Math.sin(b) * R, .8, z + Math.cos(b) * R), v3(x + Math.sin(b) * R, 30, z + Math.cos(b) * R), v3(x + Math.sin(a) * R, 30, z + Math.cos(a) * R), [a, b, b, a].map(q => v3(Math.sin(q), 0, Math.cos(q))), [[i * l, 0], [i * l + l, 0], [i * l + l, 29.2], [i * l, 29.2]], white); } for (const y of [0, 9.9, 19.9, 30]) B.cyl(x, y + G0, y + .9, z, R + .25, R + .25, 24, dark).cyl(x, y + .4, y + .5, z, R + .3, R + .3, 24, cyan, 1.2); world.cyl(x, z, R + .2, 0, 30.9); }
    { const [x, z] = w[2]; B.cyl(x, G0, .6, z, 2.4, 2.4, 24, dark); world.cyl(x, z, 2.4, 0, .6); for (let i = 0; i < 22; i++) { const q = 2.5 + 1.6 * Math.sin(i * .55); B.at(x, 2 + i * 1.95, z, i * .3).lathe([[q, 0], [q + .16, .08], [q, .16], [q - .16, .08], [q, 0]], 28, NEON[i % 5], 1.15).home(); } }
    { const [x, z] = w[3]; for (let i = 0; i < 9; i++) for (let q = 0; q < 4; q++) { const a = q * Math.PI / 2 + i * .16, y = G0 + i * 2.3; B.at(x + Math.sin(a) * 1.3, y, z + Math.cos(a) * 1.3, a).box(0, 0, 0, 2.5, 2.2, 1.6, any([dark, rgb('#50443c'), steel])).home(); const g = SCR[(i + q) % 3]; g.at(x + Math.sin(a) * 2.12, y + .25, z + Math.cos(a) * 2.12, a).quad(v3(-1, 0, 0), v3(1, 0, 0), v3(1, 1.7, 0), v3(-1, 1.7, 0), v3(0, 0, 1), undefined, white).home(); } world.cyl(x, z, 2.4, 0, 21); } }

  /* the atrium: a pool, a ring of seats, the prism */
  { const { x, z } = MALL; B.at(x, 0, z).lathe([[7.6, G0], [7.6, .7], [7.2, .75], [7.2, .4], [0, .4]], 48, white).lathe([[7.62, .3], [7.66, .36], [7.62, .42]], 48, cyan, 1.3).home(); GL.cyl(x, .5, .52, z, 7.15, 7.15, 48, white, .5); world.cyl(x, z, 7.6, 0, .72);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + .13, sx = x + Math.sin(a) * 9.4, sz = z + Math.cos(a) * 9.4; B.at(sx, G0, sz, a).box(0, .36, 0, 2.4, .1, .6, white).box(0, .28, 0, 2.3, .05, .45, pink, 1.1).box(0, 0, 0, 1.4, .28, .3, dark).home(); world.seat(sx, G0 + .46, sz, a, .8, { open: true }); }
    for (const s of [-1, 1]) for (const t of [-1, 1]) { const u = x + s * 14.5, v = z + t * 14.5; B.cyl(u, G0, .7, v, 1.9, 1.9, 20, white).cyl(u, .4, .5, v, 1.94, 1.94, 20, lime, 1.1); world.cyl(u, v, 1.9, 0, .7); plant(u, .7, v, 1.5, true); }
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const f of [-1, 1]) face(SG, x + dx * 33, z + dz * 33, dx * f, dz * f, -3.6, 3.6, 1.2 + F * 2, 3 + F * 2, extra('PRISM MEGAMALL'), white, .9, .06); }

  /* ---- outside ---- */
  const spans = []; for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const s of [-1, 1]) {
    const y0 = 6.15, y1 = ROOF + 2, NS = 30, NY = 18, q0 = 8, q1 = H, phase = nx * 2 + nz * 5 + s, P = (a, b) => { const e = Math.sin(Math.PI * clamp(a, 0, 1)) ** .6, d = .3 + 3.5 * e * Math.sin(Math.PI * clamp(b, 0, 1)) ** .7 * (.55 + .45 * Math.sin(a * 6 + b * 4 + phase)), t = s * (q0 + (q1 - q0) * a), o = H + d; return v3(MALL.x + nx * o + nz * t, y0 + (y1 - y0) * b, MALL.z + nz * o + nx * t); };
    const id = []; for (let b = 0; b <= NY; b++) for (let a = 0; a <= NS; a++) { const u = a / NS, v = b / NY, p = P(u, v), n = P(Math.min(1, u + .01), v).sub(P(Math.max(0, u - .01), v)).cross(P(u, Math.min(1, v + .01)).sub(P(u, Math.max(0, v - .01)))).normalize(); if (n.x * nx + n.z * nz < 0) n.negate(); id.push(SK.vert(p, n, [u * (q1 - q0) * s + phase * 40, v * (y1 - y0)], white, 0)); }
    for (let b = 0; b < NY; b++) for (let a = 0; a < NS; a++) { const k = b * (NS + 1) + a; SK.tri(id[k], id[k + 1], id[k + NS + 2]); SK.tri(id[k], id[k + NS + 2], id[k + NS + 1]); }
    const m = s * (q0 + q1) / 2, w = q1 - q0, bx = (o, t, dO, dT) => [MALL.x + nx * o + nz * t, MALL.z + nz * o + nx * t, nx ? dO : dT, nx ? dT : dO]; { const [x, z, a, b] = bx(H + 2.2, m, 4.4, w - 4); solid(x, z, a, b, 9, ROOF - 2); }
    for (let t = 11.5; t < 62;) { const w = Math.min(65.5 - t, 4.5 + r() * 7.5); let y = 8.6 + r() * 2; while (y < 45) { const kind = w < 7 && r() < .7 ? 1 : r() < .35 ? 2 : 0, h = Math.min(kind === 1 ? w * 2 : w / 2, 49 - y); if (h < (kind === 1 ? w * 1.9 : w * .48)) break; const clash = spans.length % 2 === 0 && t + w > 28 && t < 48 && y + h > 20.2 && y < 32; if (!clash && r() < .8) { const [u, v] = bx(H + 4.15 + r() * .5, s * (t + w / 2), 0, 0); ad(AD, u, v, nx, nz, w, h, y, kind, false); } y += h + .45; } t += w + .5; }
    { const [x, z, a, b] = bx(H - .1, m, .5, w); solid(x, z, a, b, ROOF, y1); B.box(x, ROOF, z, a, 2, b, dark); const [u, v, c, d] = bx(H + .15, m, .5, w); B.box(u, 4.75, v, c, 1.45, d, dark, 0, { skip: 'B' }); }
    spans.push([nx, nz, s, bx]);
    // a big screen on each half, and the gate post
    { const g = SCR[(spans.length) % 3], sx = 38 * s, o = H + 4.3, x = MALL.x + nx * o + nz * sx, z = MALL.z + nz * o + nx * sx; if (spans.length % 2) { B.at(x, 21, z, Math.atan2(nx, nz)).box(0, -.4, -.35, 18.8, 10.8, .5, dark).home(); face(g, x, z, nx, nz, -9, 9, 21, 31, undefined, white, 0, .05); light(x + nx * 6, z + nz * 6, 20, '#c08cff', .5); } }
    { const [x, z, a, b] = bx(H - 1, s * 8.5, 5, 1); B.box(x, 0, z, a, ROOF + 6, b, dark); solid(x, z, a, b, 0, ROOF + 6); for (const e of [-.55, .55]) { const [u, v, c, d] = bx(H + 1.55, s * 8.5 + e * .8, .12, .16); B.box(u, .2, v, c, ROOF + 5.6, d, s > 0 ? cyan : pink, 1.3); } }
  }
  for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = MALL.x + nx * (H - 1), z = MALL.z + nz * (H - 1); B.box(x, ROOF + 1.5, z, nx ? 5 : 18, 4.5, nx ? 18 : 5, dark); solid(x, z, nx ? 5 : 18, nx ? 18 : 5, ROOF + 1.5, ROOF + 6); face(SG, x, z, nx, nz, -8, 8, ROOF + 1.8, ROOF + 5.8, extra('PRISM'), white, 1, 2.55); B.box(MALL.x + nx * (H + .6), 7.4, MALL.z + nz * (H + .6), nx ? 1.4 : 16, .3, nx ? 16 : 1.4, cyan, 1.2); face(SG, MALL.x + nx * (H + 1.3), MALL.z + nz * (H + 1.3), nx, nz, -6, 6, 7.8, 10.8, extra('PRISM MEGAMALL'), white, .9); solid(MALL.x + nx * (H + .9), MALL.z + nz * (H + .9), nx ? 1 : 13, nx ? 13 : 1, 7.4, 10.9); B.box(MALL.x + nx * (H + .9), 7.7, MALL.z + nz * (H + .9), nx ? .5 : 12.6, 3.2, nx ? 12.6 : .5, dark); light(MALL.x + nx * 73, MALL.z + nz * 73, 26, '#d79cff', .9); for (const s of [-9.4, 9.4]) planter(MALL.x + nx * 71 + nz * s, G0 - .01, MALL.z + nz * 71 + nx * s, 1.6, 1.6, true); }

  /* ---- the roof ---- */
  const lawns = [];
  const tops = [[1, 1, 34], [1, -1, 52], [-1, 1, 44], [-1, -1, 26]]; tops.forEach(([a, b, h], n) => { const x = MALL.x + a * 57, z = MALL.z + b * 57, y = ROOF, pts = roundPts(x, z, 19, 19, 5.5); TW.walls(pts, y + 4, y + h, { co: rgb(['#d8ecff', '#e6d8ff', '#ffe0f2', '#d8fff4'][n]), off: [n * 640, n * 640], bay: 2.2, cap: [.4, .43, .45] }); B.walls(pts, y, y + 4, { co: dark }); for (let q = y + 4; q <= y + h + .1; q += 10) B.walls(roundPts(x, z, 19.5, 19.5, 5.6), q - .2, q + .15, { co: NEON[n], g: 1.1 }); solid(x, z, 18.6, 18.6, y, y + h); B.cyl(x, y + h, y + h + 9, z, .3, .05, 6, white); glow.push([x, y + h + 9, z, '#ff3a5a', 4, 1 + n * .4]); });
  for (const s of [-1, 1]) for (const t of [-1, 1]) { planter(MALL.x + s * 40, ROOF, MALL.z + t * 14, 6, 2, true); bench(MALL.x + s * 40, ROOF, MALL.z + t * 11.6, t > 0 ? Math.PI : 0, 3); const x = MALL.x + s * 24, z = MALL.z + t * 42; B.box(x, ROOF, z, 9, .5, 6, white).box(x, ROOF + .5, z, 8.4, .03, 5.4, cyan, .75); solid(x, z, 9, 6, ROOF, ROOF + .5); for (const q of [-3, 0, 3]) bench(x + q, ROOF, z + 4.2, 0, 1.8); }
  for (const s of [-1, 1]) for (const t of [-1, 1]) for (const [a, b, w, d] of [[57, 27, 14, 22], [27, 58, 14, 14]]) { const x = MALL.x + s * a, z = MALL.z + t * b, y = ROOF; B.box(x, y, z, w, .35, d, white).box(x, y + .06, z, w + .06, .07, d + .06, NEON[s + t + 2], 1); PL.box(x, y + .35, z, w - .5, .06, d - .5, white, 3); lawns.push([x, z, w - .8, d - .8]); solid(x, z, w, d, y, y + .41); for (let i = 0; i < 7; i++) plant(x + (r() - .5) * (w - 3), y + .4, z + (r() - .5) * (d - 3), .9 + r() * .7, i % 3 > 0); }
  for (const s of [-1, 1]) { const x = MALL.x + s * 9, z = MALL.z + 46 * s, y = ROOF; B.box(x, y, z, 5, 1.1, 2.4, white).box(x, y + 1.1, z, 5.2, .08, 2.6, orange, 1).box(x, y + 2.9, z, 6, .16, 3.6, dark).box(x, y + 2.84, z, 5.6, .06, 3.2, s > 0 ? pink : cyan, 1.1); for (const a of [-2.3, 2.3]) B.box(x + a, y + 1.1, z, .1, 1.8, .1, steel); solid(x, z, 5, 2.4, y, y + 1.1); for (const f of [-1, 1]) face(SG, x, z, 0, f, -1.6, 1.6, y + 3.06, y + 3.86, extra('SKY GARDEN'), white, .9, .05); }
  { const { x, z } = MALL; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, m = new THREE.Matrix4().makeRotationY(a).setPosition(x, 0, z); for (let q = 0; q < 6; q++) { const f = t => [23.5 - 12 * t ** 1.6, ROOF + 15 * Math.sin(t * Math.PI / 2)], [r0, y0] = f(q / 6), [r1, y1] = f((q + 1) / 6), l = Math.hypot(r1 - r0, y1 - y0); B.mtx(m.clone().multiply(new THREE.Matrix4().makeRotationX(-Math.atan2(r0 - r1, y1 - y0)).setPosition(0, y0, r0))).box(0, 0, 0, .3, l + .05, .5, white).box(0, 0, .27, .1, l + .05, .05, i % 2 ? pink : cyan, 1.2).home(); } } B.at(x, ROOF + 15, z).lathe([[11, -.3], [12, 0], [11, .5], [10.4, .1], [11, -.3]], 48, white).lathe([[10.35, 0], [10.3, .15], [10.35, .3]], 48, cyan, 1.5).home(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; glow.push([x + Math.sin(a) * 11.5, ROOF + 15.6, z + Math.cos(a) * 11.5, i % 2 ? '#ff6fd0' : '#7fe8ff', 5]); } }
  for (let t = -66; t <= 66; t += 12) for (const s of [-1, 1]) { light(MALL.x + t, MALL.z + s * 73, 11, t % 24 ? '#8fb8ff' : '#ff9ae0', .7); light(MALL.x + s * 73, MALL.z + t, 11, t % 24 ? '#8fb8ff' : '#ff9ae0', .7); }

  /* ---- meshes ---- */
  const near = [], far = [], put = (g, m, list, o = 0) => { const q = new THREE.Mesh(g.geo ? g.geo() : g, m); q.renderOrder = o; list?.push(q); scene.add(q); return q; };
  const signT = signs(), sm = signMat(signT); put(B, inside, null); put(SK, skinMat(), null); put(TW, mat({ defs: ['FACADE'], map: facade(0) }), null); put(S, shopMat(wares()), far); put(SG, sm, null); put(GL, glassMat(), near, 3); put(ES, stepMat(), far); put(TK, tankMat(), far); const adT = adverts(); put(AD, adMat(adT, false), null); put(HO, adMat(adT, true), near, 5); put(TI, tickMat(ribbon()), null);
  const leaves = foliage(); put(PL, plantMat(leaves), far);
  /* blades of grass on the roof lawns, thinning out and sinking away with distance */
  const blades = new THREE.InstancedBufferGeometry(), NB = 15000, area = lawns.reduce((a, l) => a + l[2] * l[3], 0), bi = new Float32Array(NB * 4), bp = [], bu = [], bx = []; for (const [i, a] of [0, 1.05, 2.1].entries()) { const u = Math.cos(a) * .5, w = Math.sin(a) * .5, k = i * 4; bp.push(-u, 0, -w, u, 0, w, u, 1, w, -u, 1, -w); bu.push(0, 0, 1, 0, 1, 1, 0, 1); bx.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  { const list = lawns.flatMap(([x, z, w, d]) => Array.from({ length: Math.floor(NB * w * d / area) }, () => [x + (rp() - .5) * w, z + (rp() - .5) * d, rp() * TAU, rp()])); for (let i = list.length - 1; i > 0; i--) { const j = rp() * (i + 1) | 0; [list[i], list[j]] = [list[j], list[i]]; } list.forEach((q, i) => bi.set(q, i * 4)); blades.userData.n = list.length; }
  blades.setAttribute('position', new THREE.Float32BufferAttribute(bp, 3)); blades.setAttribute('uv', new THREE.Float32BufferAttribute(bu, 2)); blades.setIndex(bx); blades.setAttribute('iS', new THREE.InstancedBufferAttribute(bi, 4));
  const lawn = put(blades, plantMat(leaves, `${TURF}attribute vec4 iS;varying vec3 p,n,k;varying vec2 q;varying float g;void main(){float a=fract(iS.w*7.),c=cos(iS.z),e=sin(iS.z),d=distance(cameraPosition.xz,iS.xy),w=.34+.26*a,h=(.13+.24*iS.w*iS.w+.1*vnoise(iS.xy*.7))*(1.-smoothstep(26.+20.*a,34.+22.*a,d));vec3 o=position;o.xz=vec2(o.x*c-o.z*e,o.x*e+o.z*c)*w;
    p=vec3(iS.x+o.x,${(ROOF + .4).toFixed(2)}+o.y*h,iS.y+o.z);p.xz+=o.y*o.y*(sin(uTime*1.6+iS.xy*.5)*.03+(vec2(a,iS.w)-.5)*.16);n=normalize(vec3(o.x*.6,1.,o.z*.6));k=turf(iS.xy)*(1.05+.5*a);float bl=step(.94,fract(iS.w*31.));q=vec2((1.+bl+.01+uv.x*.98)/3.,uv.y*.985+.005);if(bl>.5)p.y+=o.y*.06*step(.01,h);g=0.;gl_Position=h<.01?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(p,1.);}`), null); lawn.frustumCulled = false;
  const beats = [[0, '#12063a', '#ff7ad8', '#35e8ff'], [2, '#04142e', '#35e8ff', '#ff4fc3'], [1, '#0c0626', '#a97bff', '#c9ff3d']]; SCR.forEach((g, i) => put(g, screen(beats[i][0], beats[i][1], beats[i][2], beats[i][3], 1.8, undefined, G.uEra), null)); scene.add(glows(glow, G.uEra));

  /* the prism, and the shards that hang round it all the way up */
  const holo = put(new THREE.OctahedronGeometry(1, 0), make(`varying vec3 p,n;void main(){vec3 m=normalize(n),v=normalize(cameraPosition-p);float f=pow(1.0001-abs(dot(m,v)),1.6);vec3 c=pal(dot(m,v)*.9+p.y*.06+uTime*.05)*(.35+.9*f);c+=vec3(1.)*smoothstep(.93,1.,sin(p.y*9.-uTime*2.5))*.16;gl_FragColor=vec4(c*mix(1.,.8,1.-min(uLamp,1.)),1.);}`, { vertex: `varying vec3 p,n;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;n=mat3(modelMatrix)*(normal/vec3(16.,64.,16.));gl_Position=projectionMatrix*viewMatrix*w;}`, side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), far, 4); holo.position.set(MALL.x, 23, MALL.z); holo.scale.set(4, 8, 4);
  const shard = new THREE.InstancedBufferGeometry(), oct = new THREE.OctahedronGeometry(1, 0), NS = 760, si = new Float32Array(NS * 4); shard.setAttribute('position', oct.attributes.position); shard.setAttribute('normal', oct.attributes.normal); for (let i = 0; i < NS; i++) { const t = i / NS; si.set([t * TAU * 9 + (i % 3) * TAU / 3, 7 + t * 47, 8 + 5.5 * Math.sin(t * 9) ** 2, r()], i * 4); } shard.setAttribute('iS', new THREE.InstancedBufferAttribute(si, 4)); shard.instanceCount = NS;
  const shards = put(shard, make(`varying vec3 p,n;varying float s;void main(){vec3 m=normalize(n),v=normalize(cameraPosition-p);float f=pow(1.0001-abs(dot(m,v)),2.);vec3 c=pal(p.y*.022+s*.12+dot(reflect(-v,m),vec3(.3,.5,.2))*.4-uTime*.03)*(.42+.7*f)+.12;gl_FragColor=vec4(air(c,p,.8),1.);}`, { vertex: `attribute vec4 iS;varying vec3 p,n;varying float s;void main(){float a=iS.x+uWorld*.06,y=iS.y+sin(uWorld*.5+iS.x*2.)*.5,r=iS.z+.8*sin(uWorld*.35+iS.y*.4),b=iS.x*3.+uWorld*(.3+iS.w*.4),c=cos(b),d=sin(b);vec3 q=position*vec3(.13,.5+.35*iS.w,.13);q=vec3(q.x*c-q.z*d,q.y,q.x*d+q.z*c);n=vec3(normal.x*c-normal.z*d,normal.y*.3,normal.x*d+normal.z*c);s=iS.w;p=q+vec3(MID.x+sin(a)*r,y,MID.y+cos(a)*r);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}` }), far); shards.frustumCulled = false;

  /* little delivery drones */
  const dg = new GB(); dg.box(0, 0, 0, .7, .16, .7, white).box(0, -.32, 0, .42, .3, .42, orange).box(0, .02, .36, .3, .06, .03, cyan, 1.4); for (const a of [-1, 1]) for (const b of [-1, 1]) dg.cyl(a * .45, .06, .1, b * .45, .26, .26, 10, steel).cyl(a * .45, -.02, .05, b * .45, .05, .05, 6, a > 0 ? lime : pink, 1.4); const ND = 20, dmesh = new THREE.InstancedMesh(dg.geo(), make(`void main(){vec3 c=k*(.5+.3*normalize(n).y)+k*g;gl_FragColor=vec4(air(c,p,.5),1.);}`, { vertex: undefined }), ND);
  dmesh.material.vertexShader = dmesh.material.vertexShader.replace('modelMatrix*vec4(position,1.)', 'modelMatrix*instanceMatrix*vec4(position,1.)').replace('mat3(modelMatrix)*normal', 'mat3(instanceMatrix)*normal'); dmesh.frustumCulled = false; far.push(dmesh); scene.add(dmesh);

  /* ---- people ---- */
  const env = { uCA: { value: new THREE.Color(.24, .24, .34) }, uCF: { value: new THREE.Color(.02, .018, .035) }, uPL: { value: [0, 1, 2, 3].map(() => v3()) }, uAim: { value: [0, 1, 2, 3].map(() => v3()) }, uPC: { value: ['#ff3048', '#a8dcff', '#d8ecff', '#8a70ff'].map(c => new THREE.Color(c).multiplyScalar(.75)) }, uBall: { value: v3() }, uBallAmt: { value: 0 }, uCP: { value: 0 }, uWet: { value: 1 }, uBeat: G.uBeat };
  const standing = people.length, NW = 210, crew = crowd(standing + NW, { env, seed: 31, style: 'mall' }), ia = crew.userData.iA, o = new THREE.Object3D(), out = [], RINGS = [];
  // Walkers keep to loops: round the atrium, round the outside, round each well.
  const loop = (x, z, h) => (s, q) => { const L = h * 2, t = ((s % (4 * L)) + 4 * L) % (4 * L), e = t / L | 0, f = t - e * L - h; q.x = x + [f, h, -f, -h][e]; q.z = z + [-h, f, h, -f][e]; q.a = [Math.PI / 2, 0, -Math.PI / 2, Math.PI][e]; };
  RINGS.push([MALL.x, MALL.z, 22], [MALL.x, MALL.z, 58], [MALL.x, MALL.z, 58], [MALL.x, MALL.z, 26.2]); for (const a of [-42, 42]) for (const b of [-42, 42]) RINGS.push([MALL.x + a, MALL.z + b, 8]);
  people.forEach(([x, y, z, a, st], i) => { o.position.set(x, y, z); o.rotation.y = a; o.scale.setScalar(.93 + (i % 6) * .02); o.updateMatrix(); crew.setMatrixAt(i, o.matrix); ia.setY(i, st); });
  for (let i = 0; i < NW; i++) { const g = RINGS[i % 8], side = (r() - .5) * 1.3; out.push({ at: loop(g[0], g[1], g[2] + side), s: r() * g[2] * 8, v: (r() < .5 ? 1 : -1) * (.9 + r() * .6), ph: r() * 6, j: i % LV, pick: i % 5 < 2 ? -1 : i % 3 }); ia.setY(standing + i, 0); }
  far.push(crew); scene.add(crew);
  const spot = {}, away = v3();

  return {
    lifts, env, room: { env }, adverts: adT, fronts, shops: shop, people: standing + NW, at,
    /* the floor that works as a mirror: the one below the camera */
    plane(p) { const y = inMall(p) && p.y > G0 && p.y < ROOF + 14 ? level(mallFloor(p.y - .6)) : .08; uPlane.value = y > 1 || inMall(p) ? y : G0; return y; },
    /* the highest moving step under y at x, z */
    step(x, z, y) { x -= MALL.x; z -= MALL.z; const ew = Math.abs(x) > Math.abs(z), q = Math.abs(ew ? x : z), s = ew ? z : x; if (q < NEAR || q > FAR || Math.abs(Math.abs(s) - 2) > WIDE) return -1e9; const j0 = s > 0 ? 0 : 1, rise = F * (j0 ? FAR - q : q - NEAR) / (FAR - NEAR); let best = -1e9; for (let j = j0; j < LV; j += 2) { const h = level(j) + rise; if (h <= y + .5) best = h; } return best; },
    /* carries whoever stands on an escalator */
    carry(p, dt) { if (G.uEra.value > .5) return false; const e = onStep(p); if (!e) return false; const way = (e.up ? 1 : -1) * Math.sign(e.to - e.from) * SPEED * dt; p.x += e.dx * way; p.z += e.dz * way; const q = Math.abs(e.dx ? p.x - MALL.x : p.z - MALL.z); if (q > NEAR && q < FAR) p.y = stepY(e, q); else p.y = Math.max(p.y, stepY(e, clamp(q, NEAR, FAR))); return true; },
    update(dt, t, cam) {
      const d = Math.max(Math.abs(cam.x - MALL.x), Math.abs(cam.z - MALL.z)) - H, show = d < 210; for (const m of far) m.visible = show; for (const m of near) m.visible = d < 120; lawn.visible = d < 60 && cam.y > ROOF - 1 && cam.y < ROOF + 45; lawn.geometry.instanceCount = blades.userData.n * (G.uDetail.value > 1 ? 1 : G.uDetail.value ? .7 : .3) | 0; if (!show) return;
      holo.visible = shards.visible = dmesh.visible = G.uEra.value < .5;
      holo.rotation.y = t * .16; holo.position.y = 23 + Math.sin(t * .4) * .8;
      for (let i = 0; i < ND; i++) { const a = t * (.09 + (i % 5) * .02) * (i % 2 ? 1 : -1) + i * 2.1, R = 15 + (i * 7 % 4) * .9; o.position.set(MALL.x + Math.sin(a) * R * (i % 3 ? 1 : .9), 5 + (i * 11 % 40) + Math.sin(t * .7 + i) * .6, MALL.z + Math.cos(a) * R); o.rotation.y = a + (i % 2 ? Math.PI / 2 : -Math.PI / 2); o.scale.setScalar(1); o.updateMatrix(); dmesh.setMatrixAt(i, o.matrix); } dmesh.instanceMatrix.needsUpdate = true;
      [[7, 3, 5], [-7, 3, -4], [3, 4, -8], [-4, 3, 8]].forEach(([a, b, c], i) => env.uPL.value[i].set(cam.x + a, cam.y + b, cam.z + c));
      const full = G.uDetail.value > 0; crew.visible = d < 70 && cam.y < ROOF + 40; crew.count = standing + (full ? NW : NW / 2); if (life.people < 1) crew.count = life.people * 130 | 0; if (!crew.visible || !crew.count) return; const here = mallFloor(cam.y - 1.5);
      out.forEach((w, i) => { if (standing + i >= crew.count) return; w.s += w.v * dt; if (w.pick >= 0) { const f = [-1, 0, 1].map(e => here + e).find(f => ((f % 3) + 3) % 3 === w.pick); w.j = clamp(f, 0, LV - 1); } // three in five stay on the floors near you
        w.at(w.s, spot); o.position.set(spot.x, level(w.j), spot.z); o.rotation.y = w.v < 0 ? spot.a + Math.PI : spot.a; o.scale.setScalar(.94 + (i % 7) * .02); o.updateMatrix(); crew.setMatrixAt(standing + i, o.matrix); ia.setX(standing + i, w.ph + w.s * Math.sign(w.v) * 4.4); }); crew.instanceMatrix.needsUpdate = true; ia.needsUpdate = true;
    }
  };
}
