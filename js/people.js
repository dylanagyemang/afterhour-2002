// Everyone in the city. One builder makes the bodies and their clothes from smooth rings, and the vertex shader poses them.
// People far away wear a lighter copy of their outfit. The nearest ones are drawn with faces, fingers and folds.
import * as THREE from 'three';
import { GB, mat, rgb, rng, G } from './core.js';

/* ---------- the wardrobe ---------- */
const list = s => Object.fromEntries(s.split(' ').map((n, i) => [n, i + 1]));
export const HEADS = list('crop afro pony long buns spikes cap bucket beanie bob locs back straw hood halo helmet'); // bald is 0
export const TOPS = list('tee hoodie puffer crop track open coat harness suit');
export const BOTS = list('baggy cargo track skirt shorts fluffy tech');
export const EXTRAS = list('shades phones pack chain bag bangles beard apron mask beads');
const SLOT = { top: 1, bot: 2, skin: 3, hair: 4, shoe: 5, trim: 6 }, M = { plain: 0, cloth: 1, denim: 2, shiny: 3, skin: 4, hair: 5, fluff: 6, hard: 7 };
export const SKIN = ['#6b432c', '#8a5a3c', '#c58f6b', '#e6b795', '#4c2f20', '#a9714b'], HAIR = ['#15110f', '#15110f', '#1c1512', '#3a2416', '#6b4a2c', '#c9a463'], DYED = ['#ff4fa0', '#2fd0ff', '#b6ff3a', '#a06bff', '#ff5a2a'];
const w = s => s.split(' '); // repeats make a thing more common
export const WARDROBE = {
  street: { head: w('crop crop afro pony long bob locs cap beanie buns bald'), top: w('tee tee hoodie puffer track open coat'), bot: w('baggy baggy cargo track skirt shorts'), extra: w('none none none shades phones pack bag beard'), tops: ['#f4f7f8', '#ff6410', '#c9f02e', '#1f9fd0', '#1b242b', '#e2231a', '#b9c7ce', '#ffd400', '#0b63c8', '#f58fb0', '#3b4a35'], bots: ['#2c4a70', '#3d5c86', '#26323b', '#c3ccd1', '#8a7a5c', '#15191d', '#5b6b4a'], shoes: ['#ffffff', '#e8edf0', '#ff6410', '#15191d'], trims: ['#ffffff', '#c9f02e', '#ff6410', '#12181c'] },
  ukg: { head: w('cap cap back bucket crop pony locs bob'), top: w('track track puffer tee crop open'), bot: w('track baggy skirt cargo'), extra: w('chain chain none shades bag'), tops: ['#f2f6f7', '#1fae9e', '#12343c', '#df5da7', '#0f1a20'], bots: ['#f2f6f7', '#12343c', '#1b242b', '#3d5c86'], shoes: ['#ffffff'], trims: ['#28e6d5', '#df5da7', '#ffffff'] },
  dnb: { head: w('hood hood beanie bucket cap locs crop pony'), top: w('hoodie hoodie puffer tee track'), bot: w('baggy cargo cargo'), extra: w('phones pack none none mask'), tops: ['#1c1620', '#3a2050', '#ff347e', '#4a5236', '#25212c'], bots: ['#15121a', '#4a5236', '#2b2630', '#2c4a70'], shoes: ['#ff347e', '#15121a', '#ffffff'], trims: ['#ff347e', '#a9b3ff', '#c9f02e'] },
  trance: { head: w('buns buns spikes pony long bob'), top: w('crop crop tee track suit'), bot: w('fluffy fluffy baggy skirt'), extra: w('bangles bangles shades phones'), tops: ['#e8e4ff', '#6845ff', '#00c98d', '#17245c', '#ff5fd0'], bots: ['#e8e4ff', '#17245c', '#6845ff'], shoes: ['#ffffff', '#00ffad'], trims: ['#00ffad', '#a58aff', '#00dcff', '#ff5fd0'], dye: .7 },
  techno: { head: w('crop bald spikes beanie bob long hood'), top: w('harness harness tee coat hoodie'), bot: w('cargo cargo skirt baggy'), extra: w('shades shades none none beard mask'), tops: ['#17191c', '#22252a', '#33363b'], bots: ['#15171a', '#1d1f23', '#292c31'], shoes: ['#0b0c0e'], trims: ['#ff1a1a', '#c8ccd0', '#c8ccd0'] },
  house: { head: w('afro afro bucket locs cap long pony'), top: w('open open crop tee suit'), bot: w('baggy shorts skirt baggy'), extra: w('chain chain shades bangles beads'), tops: ['#ff4a3a', '#ffd21a', '#1fb4ff', '#6de84a', '#fff4e0'], bots: ['#fff4e0', '#1246c8', '#8a3a1c', '#ffd21a', '#2c4a70'], shoes: ['#ffffff', '#ff4a3a'], trims: ['#ffd21a', '#ff4a3a', '#1fb4ff'] },
  chill: { head: w('straw straw bucket long pony bob crop'), top: w('open open tee crop'), bot: w('shorts shorts skirt baggy'), extra: w('beads beads shades bag none'), tops: ['#fff4e0', '#8fd8e8', '#ff9a5a', '#cfe8b0'], bots: ['#d8c8a8', '#4a8aa0', '#fff4e0'], shoes: ['#c79a5a', '#ffffff'], trims: ['#ff9a5a', '#38dcff', '#ff7a9a'] },
  warren: { head: w('crop crop bob bald beanie straw pony cap'), top: w('coat tee tee open hoodie'), bot: w('cargo cargo baggy shorts'), extra: w('apron apron bag beard none none mask'), tops: ['#6d6a58', '#8c8371', '#4d5a55', '#7a4a38', '#c9c2ac', '#39454c'], bots: ['#3a3d3c', '#54503f', '#2c3a48', '#2a2623'], shoes: ['#2a2623', '#6d6a58', '#c9c2ac'], trims: ['#c9c2ac', '#a83a28', '#d08a3a'] },
  mall: { head: w('buns bob long spikes pony crop cap'), top: w('puffer suit crop track coat'), bot: w('skirt baggy track fluffy cargo'), extra: w('phones shades bag bag bangles none'), tops: ['#f4f7f8', '#ff4fd0', '#38dcff', '#c9f02e', '#b9b4ff', '#1b1830'], bots: ['#1b1830', '#e9eef0', '#5a4a9a', '#2b2f3a'], shoes: ['#ffffff', '#ff4fd0', '#38dcff'], trims: ['#38dcff', '#ff4fd0', '#c9f02e'], dye: .45 },
  rust: { head: w('beanie hood crop bald locs cap'), top: w('hoodie coat puffer tee'), bot: w('baggy cargo'), extra: w('pack beard phones none mask'), tops: ['#4a4338', '#5c3a2a', '#2f3a3c', '#7d7460', '#27231f'], bots: ['#2a2826', '#3a4654', '#4a4338'], shoes: ['#27231f', '#9a9484'], trims: ['#c06a2a', '#9a9484'] },
  race: { head: w('helmet'), top: w('suit'), bot: w('tech'), extra: w('none'), tops: ['#f4f7f8', '#ff5a2a', '#1246c8', '#e2231a', '#17191c'], bots: ['#17191c', '#f4f7f8', '#2a2c2f'], shoes: ['#17191c', '#ff5a2a'], trims: ['#22d8ff', '#ffd21a', '#c9f02e', '#ff4fd0'] },
  // 1982: pressed, plain and all alike. 2602: whatever could be mended.
  past: { head: w('crop crop bob bob pony bald'), top: w('suit suit coat tee'), bot: w('cargo cargo skirt track'), extra: w('none none none bag shades'), tops: ['#f6f8fa', '#f6f8fa', '#e9eef2', '#e2231a', '#ffc814'], bots: ['#f6f8fa', '#dfe5ea', '#c9d2d9'], shoes: ['#ffffff', '#e2231a'], trims: ['#e2231a', '#0b63c8', '#ffc814'] },
  future: { head: w('locs beanie hood long crop bald'), top: w('coat coat hoodie open harness'), bot: w('cargo cargo baggy tech'), extra: w('pack pack mask mask beard beads'), tops: ['#5a5a44', '#6e5c42', '#3f4a3a', '#7b7a6c', '#4a3a30'], bots: ['#38382e', '#4a4638', '#2e3430'], shoes: ['#3a3228', '#5a5a44'], trims: ['#8fae4a', '#c08a3a', '#4fb8a0'] }
};
WARDROBE.rave = { ...WARDROBE.dnb, head: w('hood beanie buns spikes locs cap pony crop'), top: w('hoodie crop tee harness puffer'), bot: w('baggy cargo fluffy skirt'), extra: w('bangles phones shades none mask'), dye: .3 };
WARDROBE.den = { ...WARDROBE.techno, head: w('hood crop bald locs beanie bob'), top: w('harness hoodie tee coat'), trims: ['#ff2a1a', '#3aff7a', '#c8ccd0'] };
WARDROBE.synth = { ...WARDROBE.mall, extra: w('shades shades phones none') };

/* ---------- making a body ---------- */
// has(slot, name): is this piece wanted. ink: real colours by slot, or none for a crowd, which is dyed in the shader.
const all = o => Object.keys(o);
function build({ fine = true, wear, ink, pack = false, visor = false }) {
  const g = new GB(), crowd = !ink, K = { slot: 0, m: 0, part: 0, va: 0 };
  const tint = c => typeof c === 'string' && SLOT[c] ? crowd ? [[1, 1, 1], SLOT[c]] : [rgb(ink[c]), 0] : [Array.isArray(c) ? c : rgb(c), 0];
  // Rings [y, half width, front, back, z, x, shade], bottom to top. a: open from one angle to another, 0 is the front.
  function loft(rings, c, m, { seg = 12, sq = 2, glow = 0, a = null, part = K.part, mtx = null, dye = [1, 1, 1] } = {}) {
    if (!fine) { rings = rings.filter((_, i) => rings.length < 5 || i % 2 === 0 || i === rings.length - 1); seg = Math.max(4, Math.round(seg * .45)); }
    const [co, slot] = tint(c), n = rings.length, P = [], open = !!a, cols = seg + (open ? 1 : 0), V = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), pw = q => Math.sign(q) * Math.abs(q) ** (2 / sq);
    for (const [y, rw, f, b, z = 0, x = 0] of rings) for (let i = 0; i < cols; i++) { const t = open ? a[0] + (a[1] - a[0]) * i / seg : i / seg * Math.PI * 2, s = Math.sin(t), k = Math.cos(t), p = new THREE.Vector3(x + pw(s) * rw, y, z + pw(k) * (k > 0 ? f : b ?? f)); P.push(mtx ? p.applyMatrix4(mtx) : p); }
    const at = (r, i) => P[Math.min(n - 1, Math.max(0, r)) * cols + (open ? Math.min(cols - 1, Math.max(0, i)) : (i + cols) % cols)], base = g.p.length / 3; g.part = part; g.va = K.va;
    for (let r = 0; r < n; r++) { const sh = rings[r][6] ?? 1; for (let i = 0; i < cols; i++) {
      A.subVectors(at(r, i + 1), at(r, i - 1)); B.subVectors(at(r + 1, i), at(r - 1, i)); if (A.lengthSq() < 1e-9) { const q = r > n / 2 ? r - 1 : r + 1; A.subVectors(at(q, i + 1), at(q, i - 1)); if (rings[r][1] < .001) A.set(0, 0, 0); }
      V.crossVectors(A, B); if (V.lengthSq() < 1e-14) { V.subVectors(at(r, i), at(r > n / 2 ? r - 1 : r + 1, i + (cols >> 1))); if (rings[r][1] < .001) { V.set(0, 0, 0); for (let j = 0; j < cols; j++) V.sub(at(r > n / 2 ? r - 1 : r + 1, j)); V.divideScalar(cols).add(at(r, 0)); } if (V.lengthSq() < 1e-10) { V.set(0, r > n / 2 ? 1 : -1, 0); if (mtx) V.transformDirection(mtx); } } // the middle of a flat end
      g.vert(at(r, i), V.normalize(), [slot, m], co.map((q, j) => q * sh * dye[j]), glow); } }
    for (let r = 0; r < n - 1; r++) for (let i = 0; i < seg; i++) { const j = open ? i + 1 : (i + 1) % cols, q = base + r * cols; g.i.push(q + i, q + j, q + cols + j, q + i, q + cols + j, q + cols + i); }
  }
  const M4 = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
  const egg = (x, y, z, rx, ry, rz, c, m, o = {}) => { const n = fine ? o.n || 6 : 4, r = []; for (let i = 0; i <= n; i++) { const t = -Math.PI / 2 + Math.PI * i / n; r.push([Math.sin(t) * ry, Math.max(Math.cos(t), 0) * rx, Math.max(Math.cos(t), 0) * rz]); } r[0][1] = r[0][2] = r[n][1] = r[n][2] = 0; const f = fine; if (!f) fine = true; loft(r, c, m, { seg: f ? o.seg || 10 : 5, ...o, mtx: M4(x, y, z, o.rx, o.ry, o.rz) }); fine = f; };
  // A block with softened edges.
  const slab = (x, y, z, sx, sy, sz, c, m, o = {}) => { const a = sx / 2, b = sz / 2, e = Math.min(a, b, sy / 2) * .35, f = fine; fine = true; loft([[0, 0, 0], [0, a - e, b - e], [e, a, b], [sy - e, a, b], [sy, a - e, b - e], [sy, 0, 0]], c, m, { sq: 7, seg: f ? 12 : 4, ...o, mtx: M4(x, y, z, o.rx, o.ry, o.rz) }); fine = f; };
  const tube = (pts, r, c, m, o = {}) => { for (let i = 1; i < pts.length; i++) { const a = new THREE.Vector3(...pts[i - 1]), b = new THREE.Vector3(...pts[i]), d = b.clone().sub(a), l = d.length(), q = new THREE.Matrix4().compose(a, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)); loft([[0, r, r], [l, r, r]], c, m, { seg: 5, ...o, mtx: q }); } };
  const both = f => { f(1, 2, 6); f(-1, 4, 8); }; // side, arm, leg
  const one = (slot, names, table, name, f) => { if (!wear[slot].includes(name)) return; K.va = crowd ? ['head', 'top', 'bot', 'extra'].indexOf(slot) * 32 + table[name] : 0; f(); K.va = 0; };
  const at = (rings, dx, s) => rings.map(([y, a, f, b, z = 0, x = 0, sh]) => [y, a, f, b, z, s * (dx + x), sh]);

  /* skin and bones */
  const legs = (y0, y1, grow, c, m) => both((s, arm, leg) => loft(at([[.05, .036, .04, .045, -.005], [.11, .034, .036, .042, -.004], [.2, .041, .042, .052, -.006], [.32, .052, .05, .068, -.008], [.42, .052, .052, .058, -.004], [.47, .053, .058, .052], [.52, .054, .06, .052], [.58, .06, .064, .06], [.7, .074, .078, .076], [.8, .082, .086, .09], [.88, .07, .08, .084], [.96, .04, .05, .05]].filter(r => r[0] >= y0 && r[0] <= y1).map(r => [r[0], r[1] + grow, r[2] + grow, r[3] + grow, r[4]]), .097, s), c, m, { seg: 12, part: leg }));
  const arms = (y0, c, m, grow = 0) => both((s, arm) => loft(at([[.905, .026, .034], [.95, .029, .035], [1.02, .037, .041], [1.09, .042, .045], [1.14, .042, .045], [1.2, .045, .048], [1.3, .052, .055], [1.37, .059, .063, .063, 0, -.004], [1.42, .056, .06, .062, 0, -.014], [1.455, .05, .05, .054, -.003, -.034], [1.478, .04, .034, .04, -.008, -.066], [1.488, 0, 0, 0, -.01, -.1]].filter(r => r[0] >= y0).map(r => [r[0], r[1] && r[1] + grow, r[2] && r[2] + grow, r[3] && r[3] + grow, r[4], r[5]]), .236, s), c, m, { seg: 10, part: arm }));
  legs(0, 1, 0, 'skin', M.skin); arms(0, 'skin', M.skin);
  both((s, arm) => { // a loose hand: thumb forward, fingers a little curled
    loft(at([[.79, .012, .036, .034, .002], [.82, .016, .042, .036, .002], [.86, .018, .04, .034, .002], [.905, .021, .028, .028]], .238, s), 'skin', M.skin, { seg: 10, sq: 2.6, part: arm });
    if (!fine) { loft([[.72, .008, .02, .02, .004, s * .23], [.8, .014, .036, .032, .002, s * .238]], 'skin', M.skin, { seg: 9, part: arm }); return; }
    [[-.027, .054], [-.009, .068], [.01, .073], [.029, .066]].forEach(([z, l], i) => loft([[.8 - l, 0, 0, 0, z, s * .222], [.803 - l, .006, .0065, .0065, z, s * .223], [.8 - l * .55, .0085, .0085, .0085, z, s * .234], [.808, .0105, .0098, .0098, z, s * .239]], 'skin', M.skin, { seg: 6, part: arm }));
    loft([[0, 0, 0], [.006, .0085, .009], [.035, .011, .012], [.062, .009, .014]], 'skin', M.skin, { seg: 6, part: arm, mtx: M4(s * .234, .795, .064, -.5, 0, 0) });
  });
  K.part = 1;
  loft([[1.44, .062, .056, .062, -.012, 0, .8], [1.49, .05, .05, .055, -.01, 0, .72], [1.55, .048, .048, .058, -.008, 0, .7], [1.6, .05, .05, .06, -.01]], 'skin', M.skin, { seg: 10 });
  loft([[1.512, 0, 0, 0, .058], [1.514, .022, .024, .02, .058, 0, .85], [1.528, .044, .05, .05, .045, 0, .9], [1.555, .067, .083, .072, .016], [1.59, .083, .1, .09, 0], [1.625, .092, .102, .104, -.002], [1.655, .095, .099, .112, -.004], [1.69, .098, .104, .117, -.004], [1.73, .095, .1, .113, -.006], [1.765, .078, .08, .092, -.008], [1.788, .045, .046, .054, -.01], [1.796, 0, 0, 0, -.01]], 'skin', M.skin, { seg: 18, sq: 2.25 });
  const ex = .041, ey = 1.648;
  if (fine) {
    loft([[1.606, 0, 0, 0, .1], [1.608, .013, .021, .01, .1], [1.62, .013, .02, .012, .1], [1.645, .008, .009, .012, .097], [1.67, .006, .004, .01, .096]], 'skin', M.skin, { seg: 8 });
    both(s => { egg(s * .098, 1.642, -.008, .012, .03, .019, 'skin', M.skin, { rz: -s * .15, ry: s * .3, seg: 8 });
      egg(s * ex, ey, .083, .0205, .0145, .0145, '#f7f7f2', 0, { ry: s * .3 }); egg(s * (ex - .001), ey, .0935, .0098, .0118, .0055, '#1a1210', M.hard, { ry: s * .2, seg: 8 }); egg(s * (ex - .004), ey + .005, .0985, .0026, .003, .0014, '#ffffff', 0, { glow: .4, seg: 6, n: 4 });
      slab(s * (ex + .002), ey + .013, .0905, .046, .0045, .013, '#17100e', 0, { rz: -s * .05, ry: s * .3 }); });
    both(s => egg(s * .0105, 1.5745, .1, .0145, .0046, .006, 'skin', 0, { rz: s * .24, dye: [.62, .4, .38] }));
    egg(0, 1.562, .097, .018, .006, .007, 'skin', M.skin, { seg: 8, dye: [.86, .58, .55] });
  } else both(s => slab(s * ex, ey - .011, .093, .026, .02, .012, '#1a1210', 0));
  both(s => slab(s * (ex + .002), ey + .027, .098, .043, .0085, .012, wear.head.includes('bald') && !crowd ? '#2a1d16' : 'hair', M.hair, { rz: -s * .13, ry: s * .32 }));

  /* hair and hats */
  const back = [Math.PI * .4, Math.PI * 1.6], H = (n, f) => one('head', all(HEADS), HEADS, n, f), wants = n => wear.head.includes(n);
  const nape = (lo = 1.57, up = 1.726, out = 0) => loft([[lo, .08 + out, .02, .088 + out, -.006], [lo + .03, .093 + out, .02, .104 + out, -.005], [(lo + up) / 2 + .02, .102 + out, .02, .117 + out, -.004], [up, .106 + out, .03, .124 + out, -.004]], 'hair', M.hair, { seg: 14, a: back, sq: 2.25 });
  const crown = (o = 0, h = 0, front = 1.712) => loft([[front, .104 + o, .109 + o, .123 + o, -.004], [1.735, .106 + o, .114 + o, .123 + o, -.004], [1.765 + h * .5, .092 + o, .1 + o, .106 + o, -.006], [1.795 + h, .06 + o, .066 + o, .068 + o, -.008], [1.808 + h, .025, .03, .03, -.01], [1.81 + h, 0, 0, 0, -.01]], 'hair', M.hair, { seg: 18, sq: 2.25 });
  H('crop', () => { nape(1.575); crown(.002, .008); });
  H('afro', () => { const r = []; for (let i = 0; i <= 9; i++) { const a = -Math.PI * .42 + Math.PI * .92 * i / 9; r.push([1.765 + Math.sin(a) * .15, Math.max(Math.cos(a) * .185, 0), Math.max(Math.cos(a) * .15, 0), Math.max(Math.cos(a) * .185, 0), -.035]); } loft(r, 'hair', M.fluff, { seg: 18 }); });
  H('pony', () => { nape(1.59); crown(); slab(0, 1.715, -.146, .034, .03, .03, 'trim', 0); loft([[1.44, .004, .006, .006, -.2], [1.5, .024, .022, .022, -.198], [1.58, .036, .03, .03, -.192], [1.67, .034, .03, .03, -.18], [1.73, .02, .018, .018, -.155]], 'hair', M.hair, { seg: 9 }); });
  H('long', () => { loft([[1.36, .1, .03, .085, -.052], [1.42, .115, .03, .092, -.045], [1.5, .115, .03, .098, -.03], [1.58, .112, .04, .112, -.014], [1.66, .11, .045, .122, -.006], [1.728, .108, .09, .125, -.004]], 'hair', M.hair, { seg: 16, a: [Math.PI * .34, Math.PI * 1.66] }); crown(.004, .006); });
  H('bob', () => { loft([[1.535, .118, .055, .115, -.006], [1.55, .124, .06, .128, -.006], [1.62, .12, .06, .13, -.005], [1.728, .109, .09, .126, -.004]], 'hair', M.hair, { seg: 16, a: [Math.PI * .28, Math.PI * 1.72], sq: 2.4 }); crown(.004, .006); loft([[1.678, .098, .112, .02, 0], [1.7, .104, .116, .02, 0], [1.735, .108, .117, .02, -.003]], 'hair', M.hair, { seg: 12, a: [-1.25, 1.25] }); });
  H('buns', () => { nape(1.585); crown(); both(s => { egg(s * .088, 1.835, -.02, .054, .05, .054, 'hair', M.hair, { seg: 12 }); loft([[1.782, .035, .035, .035, -.018, s * .074], [1.798, .035, .035, .035, -.018, s * .077]], 'trim', 0, { seg: 10, glow: .3 }); }); });
  H('spikes', () => { nape(1.58); crown(); for (let i = 0; i < 7; i++) loft([[0, .017, .024], [.055, .01, .015], [.11 - Math.abs(i - 2) * .008, 0, 0]], i % 2 ? 'trim' : 'hair', M.hair, { seg: 6, mtx: M4(0, 1.79 - Math.max(0, i - 2) ** 1.6 * .012, .066 - i * .034, .55 - i * .32) }); });
  H('locs', () => { crown(.006, .014); for (let i = 0; i < (fine ? 15 : 7); i++) { const a = .36 * Math.PI + 1.28 * Math.PI * i / (fine ? 14 : 6), l = 1.42 + (i * 7 % 5) * .02, s = Math.sin(a), c = Math.cos(a); tube([[s * .118, l, c * .118 - .012 + Math.min(0, c) * .02], [s * .122, 1.58, c * .13 - .006], [s * .1, 1.74, c * .112]], fine ? .014 : .024, 'hair', M.fluff); } });
  const cap = f => { nape(1.585, 1.7); loft([[1.7, .107, .112, .126, -.004], [1.735, .11, .117, .126, -.004], [1.78, .098, .108, .108, -.006], [1.812, .062, .068, .068, -.008], [1.822, 0, 0, 0, -.008]], 'trim', M.cloth, { seg: 18, sq: 2.25 }); loft([[0, 0, 0], [0, .078, .082, .03], [.008, .08, .086, .03], [.012, .074, .08, .03], [.012, 0, 0]], 'trim', M.cloth, { seg: 14, mtx: M4(0, 1.708, f * .108, f > 0 ? .16 : -2.98 + Math.PI, f > 0 ? 0 : Math.PI) }); egg(0, 1.824, -.008, .01, .006, .01, 'trim', 0, { seg: 6 }); };
  H('cap', () => cap(1)); H('back', () => cap(-1));
  H('bucket', () => { nape(1.585, 1.7); loft([[1.672, .168, .17, .18, -.004], [1.68, .17, .172, .182, -.004], [1.73, .116, .12, .13, -.004], [1.745, .111, .115, .126, -.004], [1.81, .1, .104, .112, -.006], [1.825, .085, .09, .096, -.006], [1.827, 0, 0, 0, -.006]], 'top', M.cloth, { seg: 20 }); loft([[1.69, .1, .1, .1, -.004], [1.671, .165, .168, .178, -.004]], 'top', 0, { seg: 20 }); });
  H('beanie', () => { nape(1.585, 1.68); loft([[1.678, .108, .113, .127, -.004], [1.683, .115, .12, .133, -.004], [1.728, .116, .121, .133, -.005], [1.735, .108, .114, .125, -.005], [1.79, .1, .106, .118, -.012], [1.838, .062, .066, .078, -.022], [1.852, 0, 0, 0, -.025]], 'trim', M.fluff, { seg: 18 }); });
  H('straw', () => { nape(1.585, 1.72); const c = '#d9b878'; loft([[1.708, .27, .27, .27, -.006], [1.716, .272, .272, .272, -.006], [1.735, .16, .16, .165, -.006], [1.745, .114, .118, .126, -.006], [1.83, .094, .098, .105, -.008], [1.846, .06, .065, .07, -.008], [1.838, 0, 0, 0, -.008]], c, M.cloth, { seg: 22 }); loft([[1.712, .255, .255, .255, -.006], [1.72, .1, .1, .1, -.006]].reverse(), '#a88a52', 0, { seg: 22 }); loft([[1.746, .117, .121, .129, -.006], [1.772, .112, .116, .123, -.006]], 'trim', 0, { seg: 18 }); });
  H('hood', () => { loft([[1.44, .1, .02, .12, -.02], [1.5, .108, .03, .128, -.018], [1.58, .122, .05, .14, -.01], [1.68, .13, .075, .148, -.008], [1.75, .124, .085, .138, -.01], [1.8, .1, .08, .11, -.014], [1.835, .055, .05, .062, -.018], [1.845, 0, 0, 0, -.02]], 'top', M.cloth, { seg: 18, a: [Math.PI * .27, Math.PI * 1.73] }); loft([[1.706, .102, .108, .11], [1.76, .108, .112, .12, -.004], [1.8, .1, .1, .11, -.012], [1.836, .05, .046, .06, -.018]], 'top', M.cloth, { seg: 16 }); });
  if (!crowd) { H('halo', () => { nape(1.58); crown(); loft([[1.915, .15, .15, .15, -.02], [1.925, .172, .172, .172, -.02], [1.935, .15, .15, .15, -.02]], 'trim', 0, { seg: 26, glow: 1.5 }); });
    H('helmet', () => { loft([[1.52, .1, .07, .12, 0], [1.53, .115, .085, .13, 0], [1.6, .14, .135, .152, -.004], [1.68, .148, .152, .16, -.006], [1.75, .138, .14, .15, -.01], [1.81, .1, .1, .11, -.014], [1.843, .04, .04, .045, -.016], [1.848, 0, 0, 0, -.016]], 'top', M.hard, { seg: 22 }); loft([[1.585, .136, .142, .1], [1.6, .147, .15, .1], [1.66, .155, .163, .1], [1.72, .15, .156, .1], [1.735, .14, .146, .1]], '#0a1016', M.hard, { seg: 14, a: [-1.3, 1.3] }); loft([[1.738, .143, .148, .1, -.004], [1.75, .143, .147, .1, -.006]], 'trim', 0, { seg: 14, a: [-1.3, 1.3], glow: 1 }); slab(0, 1.8, -.04, .03, .055, .2, 'trim', M.hard); }); }
  K.part = 0;

  /* shoes: chunky trainers for everybody */
  const suit = wear.bot.includes('tech') && !crowd;
  both((s, arm, leg) => { const X = s * .1, o = { seg: 14, sq: 2.7, part: leg };
    loft([[0, 0, 0, 0, 0, X], [0, .05, .172, .082, 0, X], [.012, .056, .186, .09, 0, X], [.034, .056, .188, .09, 0, X], [.04, .051, .178, .083, 0, X]], crowd ? '#e9edf0' : suit ? '#f4f7f8' : '#e9edf0', 0, o);
    loft([[.036, .051, .178, .084, 0, X], [.055, .052, .168, .084, 0, X], [.075, .05, .128, .083, 0, X], [.095, .047, .086, .08, 0, X], [.118, .046, .062, .074, 0, X], [.14, .046, .056, .068, 0, X], [.142, .036, .04, .05, 0, X]], 'shoe', M.shiny, o);
    if (fine) { for (let i = 0; i < 4; i++) slab(X, .081 + i * .012, .108 - i * .016, .046 - i * .003, .007, .009, '#ffffff', 0, { part: leg, rx: .5 }); slab(X + s * .05, .05, -.005, .006, .022, .075, 'trim', 0, { part: leg, rx: .35, glow: .1 }); slab(X, .1, -.082, .022, .045, .012, 'trim', 0, { part: leg }); }
  });

  /* trousers */
  const Bt = (n, f) => one('bot', all(BOTS), BOTS, n, f);
  const hips = (c, m, o = 0) => { loft([[.82, .05, .07, .08, 0, 0, .7], [.85, .135 + o, .098 + o, .11 + o, -.002, 0, .8], [.89, .176 + o, .114 + o, .127 + o, -.004], [.95, .178 + o, .116 + o, .127 + o, -.004], [1, .168 + o, .112 + o, .115 + o, -.002], [1.03, .166 + o, .111 + o, .113 + o]], c, m, { seg: 18, sq: 2.3 }); };
  const leg = (r, c, m, o = {}) => both((s, arm, l) => loft(at(r, o.x ?? .1, s), c, m, { seg: 14, ...o, part: l }));
  const belt = (c, m = M.shiny) => { loft([[1.003, .172, .115, .118], [1.006, .175, .119, .121], [1.034, .172, .118, .119], [1.036, .167, .113, .115]], c, m, { seg: 18, sq: 2.3 }); if (fine) slab(0, 1.005, .115, .034, .03, .011, '#c8ccd0', M.hard); };
  Bt('baggy', () => { hips('bot', M.denim, .004); belt('#2a211b'); leg([[.05, .096, .1, .1, -.004, .006, .6], [.032, .114, .122, .118, -.002, .008, .8], [.045, .119, .13, .122, -.002, .008], [.12, .112, .118, .118, -.004, .008], [.24, .106, .106, .112, -.004, .006], [.38, .1, .1, .104, 0, .004], [.5, .096, .1, .098], [.62, .097, .101, .101], [.76, .1, .106, .112], [.87, .096, .106, .118], [.96, .078, .09, .104, 0, -.008]], 'bot', M.denim); if (fine) both((s, a, l) => { slab(s * .108, .8, -.118, .082, .095, .008, 'bot', M.denim, { part: l, rx: .08 }); }); });
  Bt('cargo', () => { hips('bot', M.cloth); belt('#17191b'); leg([[.085, .046, .05, .05], [.09, .056, .06, .066], [.13, .058, .062, .068], [.16, .07, .072, .08], [.3, .076, .076, .086], [.44, .072, .074, .08], [.54, .076, .08, .08], [.7, .088, .092, .096], [.84, .092, .1, .11], [.96, .078, .09, .104, 0, -.008]], 'bot', M.cloth); both((s, a, l) => { slab(s * .196, .6, 0, .035, .14, .115, 'bot', M.cloth, { part: l }); if (fine) { slab(s * .203, .715, 0, .034, .032, .123, 'bot', M.cloth, { part: l }); slab(s * .221, .715, 0, .005, .012, .022, 'trim', M.hard, { part: l }); } }); });
  Bt('track', () => { hips('bot', M.shiny); leg([[.055, .05, .056, .06], [.06, .078, .086, .086], [.2, .077, .08, .086], [.36, .077, .079, .087], [.5, .076, .08, .08], [.66, .085, .09, .093], [.82, .092, .1, .108], [.96, .078, .09, .104, 0, -.008]], 'bot', M.shiny); both((s, a, l) => { const q = [[.065, .182], [.36, .18], [.5, .178], [.7, .19], [.86, .194]]; for (const z of fine ? [-.017, .017] : [0]) loft(q.map(([y, x]) => [y, .005, fine ? .008 : .022, fine ? .008 : .022, z, s * x]), 'trim', 0, { seg: 6, part: l, sq: 5, glow: .08 }); }); });
  Bt('skirt', () => { hips('bot', M.cloth); belt('trim'); loft([[.64, .16, .13, .14, 0, 0, .55], [.615, .222, .182, .188, 0, 0, .8], [.63, .226, .186, .192], [.72, .212, .166, .172], [.82, .197, .143, .15], [.92, .184, .124, .134, -.003], [1.01, .17, .114, .118]], 'bot', M.cloth, { seg: fine ? 26 : 18, part: 10 }); legs(.05, .5, .004, 'trim', M.fluff); });
  Bt('shorts', () => { hips('bot', M.cloth); belt('trim', M.cloth); leg([[.56, .08, .085, .085, 0, .004, .55], [.545, .1, .105, .108, 0, .006, .8], [.56, .102, .107, .11, 0, .006], [.68, .099, .104, .11, 0, .003], [.82, .096, .105, .115], [.96, .078, .09, .104, 0, -.008]], 'bot', M.cloth); legs(.05, .25, .006, '#f4f7f8', M.fluff); });
  Bt('fluffy', () => { hips('bot', M.shiny); belt('trim', M.fluff); leg([[.74, .084, .088, .09, 0, 0, .6], [.73, .094, .1, .105, 0, .002], [.84, .096, .104, .116], [.96, .078, .09, .104, 0, -.008]], 'bot', M.shiny); leg([[.045, .08, .09, .09, 0, 0, .5], [.03, .126, .14, .13, 0, .014, .8], [.07, .142, .155, .146, 0, .018], [.14, .118, .13, .128, 0, .012], [.17, .132, .142, .138, 0, .014], [.24, .108, .116, .118, 0, .008], [.27, .12, .128, .128, 0, .01], [.36, .092, .096, .102, 0, .004], [.42, .058, .062, .066]], 'trim', M.fluff, { glow: .12 }); });
  Bt('tech', () => { hips('bot', M.cloth); belt('trim', M.hard); leg([[.11, .05, .052, .058], [.13, .064, .066, .072], [.24, .07, .072, .08], [.36, .072, .074, .084], [.48, .069, .074, .074], [.6, .076, .082, .082], [.74, .087, .094, .098], [.86, .092, .1, .11], [.96, .078, .09, .104, 0, -.008]], 'bot', M.cloth);
    both((s, a, l) => { const X = s * .1; loft([[.09, .054, .056, .064, 0, X], [.1, .068, .072, .078, 0, X], [.2, .073, .075, .084, 0, X], [.235, .071, .073, .082, 0, X], [.24, .06, .06, .06, 0, X]], 'top', M.hard, { part: l }); if (fine) loft([[.205, .076, .078, .087, 0, X], [.218, .076, .078, .087, 0, X]], 'trim', 0, { part: l, glow: .7 });
      loft([[.44, 0, 0, 0, .062, X], [.445, .04, .028, 0, .062, X], [.5, .052, .036, 0, .06, X], [.555, .042, .028, 0, .064, X], [.562, 0, 0, 0, .064, X]], 'top', M.hard, { part: l, sq: 3 }); slab(X + s * .083, .66, 0, .025, .12, .085, '#3a4650', M.hard, { part: l }); if (fine) slab(X + s * .096, .74, 0, .006, .012, .055, 'trim', 0, { part: l, glow: .8 }); }); });

  /* tops */
  const Tp = (n, f) => one('top', all(TOPS), TOPS, n, f);
  const chest = [[.95, .178, .122, .13, -.002, 0, .8], [.965, .182, .126, .134, -.002], [1.04, .172, .12, .12], [1.14, .17, .122, .114], [1.24, .186, .132, .12], [1.32, .202, .136, .124, -.002], [1.39, .204, .124, .12, -.006], [1.44, .18, .1, .108, -.01], [1.474, .126, .074, .086, -.012], [1.495, .078, .06, .068, -.012]];
  const torso = (c, m, o = 0, from = 0, neck = 9) => loft(chest.filter(r => r[0] >= from && r[0] < neck).map(r => [r[0], r[1] + o * (r[0] < 1.42 ? 1 : .4), r[2] + o, r[3] + o, r[4], r[5], r[6]]), c, m, { seg: 20, sq: 2.35 });
  const sleeve = (r, c, m, o = {}) => both((s, a) => loft(at(r, .236, s), c, m, { seg: 12, ...o, part: a }));
  const cuff = (y, c, r = .042) => both((s, a) => loft(at([[y, r, r + .006], [y + .006, r + .005, r + .011], [y + .034, r + .005, r + .011], [y + .04, r, r + .006]], .237, s), c, M.fluff, { seg: 10, part: a }));
  const cap3 = o => [[1.36, .061 + o, .066 + o, .066 + o, 0, -.004], [1.415, .06 + o, .064 + o, .066 + o, 0, -.014], [1.452 + o * .5, .055 + o * .8, .054 + o, .058 + o, -.003, -.036], [1.478 + o * .7, .045 + o * .6, .036 + o, .044 + o, -.008, -.07], [1.49 + o * .8, 0, 0, 0, -.01, -.11]]; // rounds off into the collar
  const long = (o, c, m) => sleeve([[.93, .034, .038, .038, 0, 0, .7], [.945, .046 + o * .8, .05 + o * .8], [1, .05 + o, .054 + o], [1.08, .053 + o, .056 + o, .058 + o], [1.14, .053 + o, .055 + o, .059 + o], [1.22, .056 + o, .058 + o], ...cap3(o)], c, m);
  const short = (o, c, m, y = 1.18) => sleeve([[y + .012, .05, .054, .054, 0, .004, .6], [y, .064 + o, .07 + o, .07 + o, 0, .008, .85], [y + .02, .066 + o, .072 + o, .072 + o, 0, .008], [1.28, .066 + o, .071 + o, .071 + o, 0, .003], ...cap3(o)], c, m);
  const zip = (y0, y1, c = 'trim', glow = 0) => { if (fine) loft(chest.filter(r => r[0] >= y0 && r[0] <= y1).map(r => [r[0], .007, .008, .002, r[2] + (r[4] || 0) + .012]), c, M.hard, { seg: 6, glow }); };
  const collar = (h, o, c, m, lean = 0) => loft([[1.465, .092 + o, .074 + o, .088 + o, -.012], [1.5, .08 + o, .078 + o, .084 + o, -.008 + lean], [1.48 + h, .082 + o, .086 + o, .086 + o, -.004 + lean], [1.485 + h, .074 + o, .078 + o, .078 + o, -.004 + lean], [1.5, .06 + o, .06 + o, .066 + o, -.008]], c, m, { seg: 16 });
  Tp('tee', () => { torso('top', M.cloth, .008); short(.004, 'top', M.cloth); loft([[1.486, .086, .066, .076, -.012], [1.5, .078, .062, .07, -.012], [1.502, .066, .054, .062, -.012]], 'trim', M.fluff, { seg: 14 }); });
  Tp('hoodie', () => { torso('top', M.cloth, .02); long(.014, 'top', M.cloth); cuff(.915, 'top'); loft([[.925, .176, .126, .134, -.002, 0, .7], [.93, .188, .136, .144, -.002], [.968, .192, .14, .148, -.002], [.975, .186, .134, .142, -.002]], 'top', M.fluff, { seg: 20, sq: 2.35 });
    loft([[1.4, .06, .03, .04, -.16], [1.405, .1, .05, .055, -.155], [1.44, .125, .09, .066, -.13], [1.49, .125, .11, .05, -.105], [1.53, .108, .1, .036, -.085], [1.525, .08, .07, .02, -.085]], 'top', M.cloth, { seg: 16 }); loft([[1.455, .104, .09, .09, -.01], [1.49, .096, .086, .086, -.008], [1.525, .088, .068, .088, -.014], [1.522, .07, .05, .07, -.014]], 'top', M.cloth, { seg: 16 });
    loft([[1, .1, .013, 0, .135], [1.005, .11, .018, 0, .134], [1.07, .108, .02, 0, .132], [1.12, .066, .016, 0, .138], [1.125, .06, .004, 0, .138]], 'top', M.cloth, { seg: 14, sq: 3 }); if (fine) both(s => tube([[s * .034, 1.31, .158], [s * .04, 1.4, .14], [s * .046, 1.475, .086]], .0045, '#f4f7f8', 0)); });
  Tp('puffer', () => { const r = []; [.97, 1.05, 1.13, 1.21, 1.29, 1.37].forEach((y, i) => { const q = chest.find(c => c[0] >= y) || chest[6], k = [.03, .034, .036, .036, .034, .022][i]; r.push([y, q[1] + k * .35, q[2] + k * .3, q[3] + k * .3, 0, 0, .72], [y + .022, q[1] + k * 1.25, q[2] + k * 1.3, q[3] + k * 1.3], [y + .058, q[1] + k * 1.25, q[2] + k * 1.3, q[3] + k * 1.3]); }); const f = fine; loft([[.968, .16, .1, .1], ...r, [1.46, .175, .11, .12, -.008, 0, .8], [1.5, .1, .08, .09, -.01]], 'top', M.shiny, { seg: f ? 20 : 17, sq: 2.35 });
    const a = [[.925, .034, .038, .038, 0, 0, .6]]; for (let i = 0; i < 6; i++) { const y = .935 + i * .076, k = .058 + i * .0035; a.push([y, k - .008, k - .004, k - .004, 0, 0, .72], [y + .022, k + .012, k + .016], [y + .056, k + .012, k + .016]); } a.push([1.4, .07, .076, .076, 0, -.008, .85], [1.45, .072, .072, .074, 0, -.03], [1.49, .056, .056, .06, -.004, -.066], [1.508, 0, 0, 0, -.01, -.11]); sleeve(a, 'top', M.shiny); collar(.075, .012, 'top', M.shiny); zip(.96, 1.4); if (fine) zip(1.2, 1.4); });
  Tp('crop', () => { torso('skin', M.skin, -.008, 1); loft([[1.175, .165, .118, .108, 0, 0, .6], [1.17, .178, .132, .118, 0, 0, .85], [1.19, .18, .136, .12], [1.26, .19, .142, .122], [1.33, .203, .143, .126], [1.375, .203, .134, .124, -.004], [1.385, .192, .118, .112, -.005]], 'top', M.cloth, { seg: 20, sq: 2.35 }); both(s => tube([[s * .1, 1.37, .122], [s * .108, 1.43, .098], [s * .108, 1.474, .045], [s * .106, 1.486, -.02], [s * .104, 1.45, -.09], [s * .1, 1.36, -.122]], .014, 'top', M.cloth)); loft([[1.17, .183, .138, .123], [1.196, .184, .14, .124]], 'trim', 0, { seg: 20, sq: 2.35, glow: .15 }); });
  Tp('track', () => { torso('top', M.shiny, .014); long(.006, 'top', M.shiny); cuff(.915, 'trim'); collar(.06, .002, 'trim', M.shiny); zip(.96, 1.44, '#f4f7f8'); loft([[.932, .176, .124, .132, -.002, 0, .7], [.936, .184, .132, .14, -.002], [.968, .188, .136, .144, -.002]], 'trim', M.fluff, { seg: 20, sq: 2.35 });
    both((s, a) => { for (const z of fine ? [-.016, .016] : [0]) loft([[.965, .004, .007, .007, z, s * .293], [1.14, .004, .007, .007, z, s * .297], [1.3, .004, .007, .007, z, s * .306], [1.4, .004, .007, .007, z, s * .305], [1.45, .004, .007, .007, z, s * .284]], 'trim', 0, { seg: 5, part: a, sq: 5, glow: .08 }); }); });
  Tp('open', () => { torso('trim', M.cloth, -.002); loft(chest.map((r, i) => [r[0] - .02 * (i < 2), r[1] + .02 * (r[0] < 1.42 ? 1 : .5), r[2] + .02, r[3] + .02, r[4], 0, r[6]]), 'top', M.cloth, { seg: 20, sq: 2.35, a: [.34, Math.PI * 2 - .34] }); short(.012, 'top', M.cloth, 1.15); both(s => loft([[1.3, .004, .008, .008, .158, s * .058], [1.36, .034, .01, .01, .142, s * .07, 1.1], [1.44, .034, .012, .012, .1, s * .078, 1.1], [1.5, .014, .02, .02, .03, s * .084]], 'top', M.cloth, { seg: 8 })); if (fine) slab(-.1, 1.27, .146, .066, .07, .008, 'top', M.cloth, { ry: -.4 }); });
  Tp('coat', () => { torso('trim', M.cloth, 0, 1.2); loft(chest.map(r => [r[0], r[1] + .022 * (r[0] < 1.42 ? 1 : .5), r[2] + .024, r[3] + .022, r[4]]), 'top', M.cloth, { seg: 20, sq: 2.35, a: [.16, Math.PI * 2 - .16] }); long(.014, 'top', M.cloth); loft([[.475, .2, .15, .16, 0, 0, .55], [.455, .238, .182, .196, 0, 0, .8], [.47, .24, .186, .2], [.6, .23, .172, .186], [.76, .217, .16, .172], [.9, .204, .15, .16], [1, .194, .144, .144]], 'top', M.cloth, { seg: 22, a: [.2, Math.PI * 2 - .2], part: 10 });
    loft([[1.02, .196, .147, .146], [1.024, .202, .154, .15], [1.058, .2, .153, .149], [1.062, .194, .146, .144]], 'top', M.shiny, { seg: 20, sq: 2.35 }); both(s => loft([[1.2, .004, .006, .006, .168, s * .035], [1.32, .042, .012, .012, .156, s * .075, 1.12], [1.42, .044, .014, .014, .12, s * .085, 1.12], [1.5, .018, .026, .026, .05, s * .088]], 'top', M.cloth, { seg: 8 })); collar(.05, .016, 'top', M.cloth, -.008); if (fine) { slab(0, 1.02, .152, .05, .042, .01, '#c8ccd0', M.hard); for (const y of [1.12, 1.2]) both(s => egg(s * .05, y, .15, .009, .009, .005, '#17191c', M.hard, { seg: 6, n: 4 })); } });
  Tp('harness', () => { torso('top', M.cloth, -.002, 0, 1.4); loft([[1.38, .17, .124, .118, -.005], [1.42, .13, .1, .108, -.008], [1.46, .09, .074, .09, -.012]], 'top', M.cloth, { seg: 18, sq: 2.35 }); torso('skin', M.skin, -.004, 1.38); const S = '#0b0c0e'; for (const y of [1.13, 1.27]) loft([[y, .178, .13, .12], [y + .003, .194, .14, .127], [y + .031, .196, .142, .128], [y + .034, .18, .13, .12]], S, M.shiny, { seg: 20, sq: 2.35 }); both(s => { tube([[s * .07, 1.13, .13], [s * .09, 1.27, .145], [s * .105, 1.4, .125], [s * .108, 1.462, .03], [s * .1, 1.44, -.09], [s * .07, 1.29, -.132], [s * .06, 1.13, -.122]], .012, S, M.shiny); if (fine) egg(s * .09, 1.287, .15, .016, .016, .007, 'trim', M.hard, { seg: 10 }); }); if (fine) loft([[0, .02, .02], [.007, .026, .026], [.014, .02, .02], [.007, .014, .014], [0, .02, .02]], 'trim', M.hard, { seg: 14, mtx: M4(0, 1.285, .142, Math.PI / 2) }); cuff(.93, S, .034); });
  Tp('suit', () => { torso('top', M.shiny, .014); long(.004, 'top', M.shiny); collar(.07, .002, 'top', M.shiny); zip(1, 1.44, 'trim', .3); both((s, a) => { loft(at([[1.32, .07, .075], [1.34, .074, .08, .08, 0, -.002], [1.415, .073, .078, .08, 0, -.014], [1.46, .066, .066, .07, -.003, -.038], [1.49, .05, .046, .054, -.008, -.072], [1.503, 0, 0, 0, -.01, -.112]], .236, s), 'trim', M.shiny, { seg: 12, part: a }); loft(at([[.94, .05, .054], [.944, .056, .06], [.972, .056, .06], [.976, .05, .054]], .237, s), 'trim', 0, { seg: 10, part: a, glow: .5 }); }); loft([[1.17, .187, .14, .131], [1.176, .19, .143, .134], [1.196, .192, .145, .135], [1.202, .19, .143, .133]], 'trim', M.shiny, { seg: 20, sq: 2.35, glow: .12 }); });

  /* extras */
  const Ex = (n, f) => one('extra', all(EXTRAS), EXTRAS, n, f);
  Ex('shades', () => { K.part = 1; loft([[1.632, .098, .106, .02, .004], [1.638, .103, .115, .02, .004], [1.664, .104, .116, .02, .004], [1.67, .099, .107, .02, .004]], '#0c1418', M.hard, { seg: 14, a: [-1.35, 1.35] }); both(s => slab(s * .104, 1.652, -.018, .006, .01, .08, '#0c1418', M.hard)); K.part = 0; });
  const phones = (c, lit) => { K.part = 1; both(s => { loft([[0, .001, .001], [0, .036, .042], [.006, .042, .048], [.026, .042, .048], [.034, .034, .04], [.034, 0, 0]], c, M.hard, { seg: 14, mtx: M4(s * .1, 1.64, -.008, 0, 0, -s * Math.PI / 2) }); if (fine) loft([[0, .014, .018], [.004, .018, .022], [.004, 0, 0]], lit, 0, { seg: 10, glow: 1.3, mtx: M4(s * .135, 1.64, -.008, 0, 0, -s * Math.PI / 2) }); }); const n = fine ? 10 : 5, q = []; for (let i = 0; i <= n; i++) { const a = -1.45 + 2.9 * i / n; q.push([Math.sin(a) * .124, 1.69 + Math.cos(a) * .137, -.01]); } tube(q, .0095, c, M.hard, { seg: 6 }); K.part = 0; };
  Ex('phones', () => phones(crowd ? '#dfe7ea' : '#dfe7ea', crowd ? 'trim' : '#35e0ff'));
  Ex('pack', () => { slab(0, 1.06, -.205, .27, .36, .14, 'trim', M.cloth); slab(0, 1.08, -.28, .19, .15, .05, 'trim', M.cloth); both(s => tube([[s * .1, 1.1, -.14], [s * .13, 1.12, .1], [s * .125, 1.28, .158], [s * .115, 1.42, .125], [s * .112, 1.488, .01], [s * .1, 1.42, -.14]], .015, 'trim', M.cloth)); });
  Ex('chain', () => { const n = fine ? 16 : 8, q = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2 - Math.PI, c = Math.cos(a); q.push([Math.sin(a) * .098, 1.475 - Math.max(0, c) * .1, c > 0 ? .075 + c * .075 : c * .1]); } tube(q, .0075, '#e8b83a', M.hard, { glow: .1 }); slab(0, 1.33, .158, .042, .042, .01, '#e8b83a', M.hard, { glow: .1 }); });
  Ex('bag', () => { slab(-.225, .9, .04, .07, .15, .2, 'trim', M.shiny, { ry: .1 }); tube([[-.22, 1.04, .1], [-.09, 1.24, .165], [.06, 1.4, .14], [.105, 1.495, .01], [.05, 1.38, -.14], [-.1, 1.2, -.15], [-.22, 1.04, -.03]], .011, 'trim', M.shiny); });
  Ex('bangles', () => { both((s, a) => { ['trim', '#fff04a', '#ff5fd0', 'trim'].forEach((c, i) => loft(at([[.925 + i * .022, .036, .042], [.933 + i * .022, .043, .049], [.941 + i * .022, .036, .042]], .237, s), c, 0, { seg: 10, part: a, glow: .9 })); }); });
  Ex('beard', () => { K.part = 1; loft([[1.496, .02, .024, .01, .056], [1.51, .048, .06, .03, .042], [1.54, .07, .088, .03, .014], [1.575, .084, .1, .03, .004], [1.59, .089, .098, .03, .002]], 'hair', M.fluff, { seg: 14, a: [-1.5, 1.5] }); slab(0, 1.583, .104, .056, .01, .012, 'hair', M.fluff); K.part = 0; });
  Ex('apron', () => { loft([[.56, .14, .16, .02, .0, 0, .9], [.75, .15, .15, .02, 0], [.92, .16, .148, .02, 0], [1.06, .16, .146, .02, 0]], '#d8d2c0', M.cloth, { seg: 12, a: [-1.1, 1.1], part: 10 }); loft([[1.05, .15, .148, .02, 0], [1.2, .14, .158, .02, 0], [1.34, .12, .164, .02, 0]], '#d8d2c0', M.cloth, { seg: 10, a: [-.85, .85] }); loft([[1.045, .2, .15, .146], [1.063, .201, .151, .147]], '#a83a28', 0, { seg: 18, sq: 2.35 }); });
  Ex('mask', () => { K.part = 1; loft([[1.508, .04, .058, .03, .044], [1.53, .062, .09, .04, .022], [1.57, .087, .116, .04, .003], [1.61, .1, .124, .04, 0], [1.625, .099, .108, .04, 0]], 'trim', M.cloth, { seg: 14, a: [-1.55, 1.55] }); both(s => loft([[0, .02, .02], [.02, .022, .022], [.024, .014, .014], [.024, 0, 0]], '#2a2e30', M.hard, { seg: 10, mtx: M4(s * .058, 1.56, .088, Math.PI / 2, 0, -s * .6) })); K.part = 0; });
  Ex('beads', () => { const n = fine ? 18 : 8; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, c = Math.cos(a); egg(Math.sin(a) * .115, 1.465 - Math.max(0, c) * .13, c > 0 ? .07 + c * .088 : c * .11, .017, .017, .017, i % 3 === 1 ? '#fff4e0' : 'trim', M.hard, { seg: 6, n: 4 }); } });

  /* the float pack */
  if (visor && !wear.head.includes('helmet')) { K.part = 1; loft([[1.622, .1, .104, .02, .004], [1.628, .107, .118, .02, .004], [1.65, .11, .124, .02, .004], [1.672, .109, .121, .02, .004], [1.679, .102, .108, .02, .004]], ink.trim === ink.top ? '#ff8a2a' : ink.glass || '#ff8a2a', M.hard, { seg: 18, a: [-1.3, 1.3], glow: .55 }); both(s => slab(s * .108, 1.632, -.002, .008, .036, .07, '#dfe7ea', M.hard)); K.part = 0; }
  if (pack) {
    const shell = '#c9d3d8', dark = '#3a4650', L = ink.glow || '#35e0ff', T = 'trim', m = M.hard;
    loft([[1.04, 0, 0, 0, -.2], [1.04, .06, .03, .035, -.2], [1.06, .084, .045, .056, -.2], [1.16, .095, .05, .07, -.2], [1.32, .1, .05, .066, -.2], [1.39, .086, .045, .05, -.196], [1.41, .05, .03, .03, -.194], [1.41, 0, 0, 0, -.194]], shell, m, { seg: 18, sq: 3.4 });
    slab(0, 1.13, -.268, .06, .19, .018, dark, m); slab(0, 1.15, -.28, .022, .15, .008, L, 0, { glow: 1.6 }); slab(0, 1.345, -.262, .1, .018, .02, T, m, { rx: -.12, glow: .2 });
    both((s, a) => { const X = s * .142; loft([[1.0, 0, 0, 0, -.205, X], [1.0, .034, .034, .034, -.205, X], [.985, .044, .044, .044, -.205, X], [1.03, .032, .032, .032, -.205, X], [1.045, .046, .046, .046, -.205, X], [1.12, .054, .054, .054, -.205, X], [1.28, .052, .052, .052, -.205, X], [1.34, .036, .036, .036, -.2, X], [1.375, .012, .012, .012, -.196, X], [1.378, 0, 0, 0, -.196, X]], shell, m, { seg: 16 });
      loft([[.99, 0, 0, 0, -.205, X], [.991, .036, .036, .036, -.205, X]], L, 0, { seg: 14, glow: 2 }); loft([[1.036, .038, .038, .038, -.205, X], [1.043, .05, .05, .05, -.205, X], [1.056, .05, .05, .05, -.205, X]], dark, m, { seg: 16 }); loft([[1.24, .0545, .0545, .0545, -.205, X], [1.262, .0545, .0545, .0545, -.205, X]], T, 0, { seg: 16, glow: .35 });
      loft([[0, .005, .05], [.05, .005, .042, .03], [.085, .003, .008, .034]], dark, m, { seg: 8, sq: 4, mtx: M4(s * .19, 1.12, -.215, 0, 0, -s * 1.35) });
      tube([[s * .07, 1.12, -.16], [s * .168, 1.13, -.04], [s * .15, 1.17, .115], [s * .105, 1.29, .16], [s * .105, 1.41, .13], [s * .112, 1.487, .02], [s * .098, 1.44, -.12], [s * .07, 1.36, -.17]], .0145, dark, M.shiny); slab(s * .108, 1.31, .165, .042, .04, .014, shell, m, { rx: -.1 }); });
    if (pack === 'wings') both(s => { for (let i = 0; i < 4; i++) { const M = M4(s * .1, 1.33 - i * .06, -.25 - i * .006, -.28, 0, -s * (.82 + i * .3)), l = .78 - i * .11; loft([[0, .035, .012], [l * .35, .062, .01, .01, -.01], [l * .8, .04, .007, .007, -.03], [l, .006, .004, .004, -.045]], i % 2 ? '#e8eef0' : shell, m, { seg: 8, sq: 3, mtx: M }); loft([[l * .3, .066, .003, .003, -.012], [l * .82, .044, .003, .003, -.032], [l * 1.01, .008, .003, .003, -.046]], i ? T : L, 0, { seg: 6, sq: 3, mtx: M, glow: i ? .2 : 1.3 }); } });
    if (pack === 'twin') both(s => { const X = s * .245, Z = -.3; loft([[.9, 0, 0, 0, Z, X], [.9, .07, .07, .07, Z, X], [.93, .084, .084, .084, Z, X], [1.02, .096, .096, .096, Z, X], [1.34, .1, .1, .1, Z, X], [1.42, .088, .088, .088, Z, X], [1.44, .07, .07, .07, Z, X], [1.4, .05, .05, .05, Z, X], [1.4, 0, 0, 0, Z, X]], '#aab4ba', m, { seg: 20 }); loft([[.885, 0, 0, 0, Z, X], [.89, .068, .068, .068, Z, X]], L, 0, { seg: 16, glow: 2 }); for (const y of [1.06, 1.3]) loft([[y, .099, .099, .099, Z, X], [y + .022, .102, .102, .102, Z, X]], T, 0, { seg: 20, glow: .4 }); slab(s * .16, 1.16, -.29, .1, .09, .05, dark, m); loft([[1.405, .02, .02, .02, Z, X], [1.47, 0, 0, 0, Z, X]], T, m, { seg: 8 }); });
    if (pack === 'comet') { const Z = -.36, R = '#e8432a'; loft([[.84, 0, 0, 0, Z], [.84, .085, .085, .085, Z], [.9, .062, .062, .062, Z], [.95, .1, .1, .1, Z], [1.1, .118, .118, .118, Z], [1.34, .112, .112, .112, Z], [1.5, .07, .07, .07, Z], [1.62, 0, 0, 0, Z]], '#f2f4f2', m, { seg: 22 }); loft([[.825, 0, 0, 0, Z], [.83, .082, .082, .082, Z]], L, 0, { seg: 18, glow: 2.4 }); loft([[1.36, .111, .111, .111, Z], [1.5, .072, .072, .072, Z], [1.625, 0, 0, 0, Z]], R, m, { seg: 22 }); loft([[1.14, .12, .12, .12, Z], [1.17, .12, .12, .12, Z]], L, 0, { seg: 22, glow: 1.2 }); for (const a of [-1.2, 1.2, Math.PI]) loft([[0, .008, .1, .02], [.12, .008, .12, .0], [.3, .005, .03, .01]], R, m, { seg: 8, sq: 4, mtx: new THREE.Matrix4().makeTranslation(Math.sin(a) * .1, .87, Z + Math.cos(a) * .1).multiply(new THREE.Matrix4().makeRotationY(a)) }); slab(0, 1.16, -.26, .09, .12, .1, dark, m); }
    slab(0, 1.2, .15, .15, .02, .012, dark, M.shiny); slab(0, 1.19, .158, .04, .04, .012, T, m, { glow: .3 });
  }
  const o = g.geo(true); o.userData.triangles = g.i.length / 3; return o;
}

/* ---------- people with a float pack: you, the racers and the ones who fly over ---------- */
const pick = (a, r = Math.random) => a[r() * a.length | 0];
export function dressed(id, r) { // one full outfit from a wardrobe
  const s = WARDROBE[id], head = pick(s.head, r), dye = (s.dye || 0) > (r || Math.random)();
  return { head, top: pick(s.top, r), bot: pick(s.bot, r), extra: pick(s.extra.filter(e => e !== 'pack' && e !== 'bag'), r), ink: { top: pick(s.tops, r), bot: pick(s.bots, r), shoe: pick(s.shoes, r), trim: pick(s.trims, r), skin: pick(SKIN, r), hair: pick(dye ? DYED : HAIR, r) } };
}
export function figure({ head = 'crop', top = 'suit', bot = 'tech', extra = 'none', ink, visor = false, pack = true }) {
  const g = build({ wear: { head: [head], top: [top], bot: [bot], extra: [extra] }, ink, pack, visor }); g.userData = { ...g.userData, ...ink }; return g;
}
export const OUTFITS = { // what you can wear yourself
  float: { name: 'Float suit', head: 'crop', extra: 'phones', visor: true, ink: { top: '#eef3f5', bot: '#22303a', shoe: '#ff6410', trim: '#ff6410', skin: '#8a5a3c', hair: '#15110f' } },
  street: { name: 'Hoodie and jeans', head: 'back', top: 'hoodie', bot: 'baggy', extra: 'phones', visor: true, ink: { top: '#ff6410', bot: '#2c4a70', shoe: '#ffffff', trim: '#12343c', skin: '#8a5a3c', hair: '#15110f' } },
  puffer: { name: 'Puffer and tracksuit', head: 'beanie', top: 'puffer', bot: 'track', extra: 'phones', visor: true, ink: { top: '#c9f02e', bot: '#17191c', shoe: '#ffffff', trim: '#1fae9e', skin: '#8a5a3c', hair: '#15110f' } },
  rave: { name: 'Rave kit', head: 'buns', top: 'crop', bot: 'fluffy', extra: 'bangles', visor: true, ink: { top: '#6845ff', bot: '#e8e4ff', shoe: '#ffffff', trim: '#00ffad', glass: '#ff4fd0', skin: '#8a5a3c', hair: '#ff4fa0' } },
  techno: { name: 'Warehouse black', head: 'crop', top: 'harness', bot: 'cargo', extra: 'shades', ink: { top: '#101214', bot: '#17191c', shoe: '#0b0c0e', trim: '#c8ccd0', glow: '#ff2a1a', skin: '#8a5a3c', hair: '#15110f' } },
  disco: { name: 'Disco', head: 'afro', top: 'open', bot: 'baggy', extra: 'chain', visor: true, ink: { top: '#ff4a3a', bot: '#fff4e0', shoe: '#ffffff', trim: '#ffd21a', glass: '#ffd21a', skin: '#8a5a3c', hair: '#15110f' } },
  racer: { name: 'Racer', head: 'helmet', ink: { top: '#f4f7f8', bot: '#17191c', shoe: '#ff5a2a', trim: '#22d8ff', skin: '#8a5a3c', hair: '#15110f' } },
  // from the outfitter
  skater: { name: 'Skater', cost: 40, head: 'beanie', top: 'tee', bot: 'shorts', extra: 'beads', visor: true, ink: { top: '#1f9fd0', bot: '#8a7a5c', shoe: '#ffffff', trim: '#ffd400', skin: '#8a5a3c', hair: '#15110f' } },
  court: { name: 'Court tracksuit', cost: 50, head: 'cap', top: 'track', bot: 'track', extra: 'chain', visor: true, ink: { top: '#0b63c8', bot: '#0b63c8', shoe: '#ffffff', trim: '#ffffff', glass: '#ffd21a', skin: '#8a5a3c', hair: '#15110f' } },
  coat: { name: 'Long coat', cost: 70, head: 'locs', top: 'coat', bot: 'cargo', extra: 'shades', ink: { top: '#2b2118', bot: '#17191c', shoe: '#0b0c0e', trim: '#c08a3a', skin: '#8a5a3c', hair: '#15110f' } },
  wastes: { name: '2602 scavenger', cost: 90, head: 'hood', top: 'coat', bot: 'cargo', extra: 'mask', ink: { top: '#5a5a44', bot: '#38382e', shoe: '#3a3228', trim: '#8fae4a', glow: '#b6ff5a', skin: '#8a5a3c', hair: '#15110f' } },
  cyber: { name: 'Cyber', cost: 110, head: 'spikes', top: 'harness', bot: 'fluffy', extra: 'bangles', visor: true, ink: { top: '#12141a', bot: '#1d2a14', shoe: '#0b0c0e', trim: '#8dff2a', glass: '#8dff2a', glow: '#8dff2a', skin: '#8a5a3c', hair: '#8dff2a' } },
  gold: { name: 'Gold rush', cost: 150, head: 'bucket', top: 'puffer', bot: 'track', extra: 'chain', visor: true, ink: { top: '#ffc21a', bot: '#ffffff', shoe: '#ffc21a', trim: '#fff0b0', glass: '#ff8a2a', glow: '#ffc21a', skin: '#8a5a3c', hair: '#15110f' } },
  unit: { name: 'Special unit', cost: 180, head: 'helmet', top: 'suit', bot: 'cargo', ink: { top: '#15181d', bot: '#0c0e12', shoe: '#08090b', trim: '#ff4a2a', glass: '#ff5a3a', glow: '#ff4a2a', skin: '#8a5a3c', hair: '#15110f' } },
  halo: { name: 'Halo', cost: 260, head: 'halo', top: 'suit', bot: 'tech', visor: true, ink: { top: '#ffffff', bot: '#eef4ff', shoe: '#ffffff', trim: '#bfe6ff', glass: '#fff0b0', glow: '#fff0b0', skin: '#8a5a3c', hair: '#f4f0e4' } }
};
export const heroMat = (env, P, ghost = { value: 0 }) => mat({ defs: ['PERSON', 'AVATAR'], side: THREE.DoubleSide, env, uniforms: { uP: { value: P }, uGhost: ghost } });

/* ---------- crowds ---------- */
// A crowd is a list of places and poses that the city fills in. Each frame the people in view are dealt out to complete outfits,
// light bodies for the far ones and detailed bodies for the nearest.
const packed = h => { const c = rgb(h).map(q => Math.round(Math.sqrt(Math.max(0, q)) * 255)); return c[0] + c[1] * 256 + c[2] * 65536; }; // a colour in one number
const used = k => [...new Set(Object.values(WARDROBE).flatMap(s => s[k]))].filter(n => n !== 'helmet' && n !== 'halo');
const whole = {}, body = fine => whole[+fine] ||= build({ fine, wear: { head: used('head'), top: used('top'), bot: used('bot'), extra: used('extra') } }); // every garment at once, to cut outfits from
const LOOKS = 12, cuts = new Map();
function looks(id) { // the outfits seen in one place
  if (cuts.has(id)) return cuts.get(id); const s = WARDROBE[id] || WARDROBE.street, r = rng([...id].reduce((n, c) => n * 31 + c.charCodeAt(0) | 0, 7) >>> 0), o = [], deck = k => { const a = []; while (a.length < LOOKS) a.push(...[...s[k]].sort(() => r() - .5)); return a.slice(0, LOOKS).sort(() => r() - .5); }, h = deck('head'), t = deck('top'), b = deck('bot'), e = deck('extra');
  for (let i = 0; i < LOOKS; i++) o.push({ head: h[i], top: t[i], bot: b[i], extra: h[i] === 'hood' && e[i] === 'phones' ? 'none' : e[i], cut: {} }); cuts.set(id, o); return o;
}
function tailor(l, fine) { // one outfit, without the rest of the wardrobe or the skin it hides
  if (l.cut[+fine]) return l.cut[+fine];
  const g = body(fine), A = g.attributes, V = A.aVar.array, Q = A.aPart.array, U = A.uv.array, Y = A.position.array, X = g.index.array, ok = new Set([0, HEADS[l.head] || -1, 32 + TOPS[l.top], 64 + BOTS[l.bot], EXTRAS[l.extra] ? 96 + EXTRAS[l.extra] : -1]);
  const legs = ['baggy', 'cargo', 'track', 'tech'].includes(l.bot), arms = ['hoodie', 'puffer', 'track', 'coat', 'suit'].includes(l.top), hid = i => V[i] === 0 && U[i * 2] === SLOT.skin && (legs && Q[i] > 5.5 && Y[i * 3 + 1] > .15 || arms && Q[i] > 1.5 && Q[i] < 5.5 && Y[i * 3 + 1] > .99);
  const at = new Map(), ix = [], keep = i => { let k = at.get(i); if (k === undefined) at.set(i, k = at.size); return k; };
  for (let i = 0; i < X.length; i += 3) { const p = X[i], q = X[i + 1], r = X[i + 2]; if (!ok.has(V[p]) || hid(p) && hid(q) && hid(r)) continue; ix.push(keep(p), keep(q), keep(r)); }
  const o = new THREE.BufferGeometry(), from = [...at.keys()]; for (const k of ['position', 'normal', 'uv', 'aCol', 'aGlow', 'aPart']) { const n = A[k].itemSize, s = A[k].array, d = new Float32Array(from.length * n); from.forEach((v, j) => { for (let c = 0; c < n; c++) d[j * n + c] = s[v * n + c]; if (k === 'uv' && (V[v] === 32 + TOPS.tee || V[v] === 32 + TOPS.hoodie) && Q[v] === 0 && s[v * n] === SLOT.top) d[j * n + 1] += 10; }); o.setAttribute(k, new THREE.BufferAttribute(d, n)); } // 10 and up can carry a print
  o.setIndex(ix); o.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4); return l.cut[+fine] = o;
}
const crowds = [], CLOSE = 30, REACH = 17;
const shadow = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  vertexShader: 'varying vec2 vU;varying float vD;void main(){vU=position.xz/.42;vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\np=modelMatrix*p;p.y+=.018;vD=distance(p.xyz,cameraPosition);gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader: `varying vec2 vU;varying float vD;void main(){float r=length(vU*vec2(1.,1.25));gl_FragColor=vec4(0.,.004,.01,.5*pow(max(0.,1.-r),1.4)*smoothstep(${REACH.toFixed(1)},${(REACH * .6).toFixed(1)},vD));}` });
const disc = new THREE.PlaneGeometry(.84, .84).rotateX(-Math.PI / 2);
export const footShadow = () => { const m = new THREE.Mesh(disc, shadow); m.renderOrder = 1; return m; };

class Rack { // everybody in one outfit
  constructor(m, size, look, fine) { this.m = m; this.look = look; this.fine = fine; this.size = Math.min(size, 8); this.n = 0; this.max = size; this.mesh = null; }
  fit() { // makes room, a little at a time
    const old = this.mesh; if (old) this.size = Math.min(this.max, this.size * 2); const base = tailor(this.look, this.fine), g = new THREE.BufferGeometry(); for (const k in base.attributes) g.setAttribute(k, base.attributes[k]); g.setIndex(base.index); g.boundingSphere = base.boundingSphere;
    for (const k of ['iA', 'iPal', 'iPal2']) { const a = new THREE.InstancedBufferAttribute(new Float32Array(this.size * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); if (old) a.array.set(old.geometry.attributes[k].array); }
    const h = this.mesh = new THREE.InstancedMesh(g, this.m.userData.cloth, this.size); h.instanceMatrix.setUsage(THREE.DynamicDrawUsage); h.frustumCulled = false; h.matrixAutoUpdate = false; if (old) { h.instanceMatrix.array.set(old.instanceMatrix.array); this.drop(old); } this.m.add(h); this.a = g.attributes;
  }
  drop(h = this.mesh) { if (!h) return; h.removeFromParent(); for (const k of ['position', 'normal', 'uv', 'aCol', 'aGlow', 'aPart']) h.geometry.deleteAttribute(k); h.geometry.setIndex(null); h.geometry.dispose(); h.dispose(); }
  add(M, i, u) {
    if (!this.mesh || this.n === this.size) this.fit(); const j = this.n++, H = this.mesh.instanceMatrix.array, a = i * 16, b = j * 16; for (let k = 0; k < 16; k++) H[b + k] = M[a + k];
    const { iA, iPal, iPal2 } = this.a, s = u.iA.array, p = u.pal, q = u.pal2; for (let k = 0; k < 4; k++) { iA.array[j * 4 + k] = s[i * 4 + k]; iPal.array[j * 4 + k] = p[i * 4 + k]; iPal2.array[j * 4 + k] = q[i * 4 + k]; }
  }
  done() { if (!this.mesh) return; this.mesh.count = this.n; this.mesh.visible = this.n > 0; if (!this.n) return; for (const a of [this.mesh.instanceMatrix, this.a.iA, this.a.iPal, this.a.iPal2]) { a.clearUpdateRanges(); a.addUpdateRange(0, this.n * a.itemSize); a.needsUpdate = true; } }
}
function dress(m, id, seed) { // everyone in this crowd picks clothes
  const s = WARDROBE[id] || WARDROBE.street, r = rng(seed * 991), u = m.userData, L = looks(id), n = u.iA.count;
  for (const k of u.racks || []) k.drop(); u.racks = [...L.map(l => new Rack(m, n, l, false)), ...L.map(l => new Rack(m, CLOSE, l, true))];
  for (let i = 0; i < n; i++) {
    u.who[i] = r() * LOOKS | 0; const dye = r() < (s.dye || 0);
    u.pal.set([packed(pick(s.tops, r)), packed(pick(s.bots, r)), packed(pick(SKIN, r)), packed(pick(dye ? DYED : HAIR, r))], i * 4); u.pal2.set([packed(pick(s.shoes, r)), packed(pick(s.trims, r)), r() * 2 - 1, 0], i * 4);
  }
}
const ghost = new THREE.MeshBasicMaterial({ visible: false }), nobody = new THREE.BufferGeometry();
// style: which wardrobe they dress from. The eras dress everybody again.
export function crowd(n, { env, beat, seed = 1, style = 'street' }) {
  const r = rng(seed * 991 + 5), m = new THREE.InstancedMesh(nobody, ghost, n), A = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); m.frustumCulled = false;
  for (let i = 0; i < n; i++) A.setXYZW(i, r() * 6, 1, 0, r());
  const c = Math.min(n, CLOSE), feet = new THREE.InstancedMesh(disc, shadow, c); feet.count = 0; feet.renderOrder = 1; feet.frustumCulled = false; m.add(feet);
  Object.assign(m.userData, { iA: A, who: new Uint8Array(n), pal: new Float32Array(n * 4), pal2: new Float32Array(n * 4), feet, cloth: mat({ defs: ['PERSON'], side: THREE.DoubleSide, env, uniforms: { uCB: beat || G.uBeat } }) });
  dress(m, style, seed); crowds.push({ m, style, seed }); return m;
}
export function dressCrowds(era) { for (const c of crowds) dress(c.m, era < 0 ? 'past' : era > 0 ? 'future' : c.style, c.seed); }

const inv = new THREE.Matrix4(), eye = new THREE.Vector3(), way = new THREE.Vector3(), order = [];
export function dealOut(cam) { // before each picture
  const most = G.uDetail.value ? CLOSE : CLOSE / 2, R = REACH * REACH, half = Math.tan(cam.fov * Math.PI / 360), wide = Math.cos(Math.min(1.5, Math.atan(half * Math.hypot(1, cam.aspect)) + .3)); let sewn = 0;
  for (const { m } of crowds) {
    let seen = m.visible && m.count > 0 && !!m.parent; for (let p = m.parent; seen && p; p = p.parent) seen = p.visible; if (!seen) continue;
    m.updateWorldMatrix(true, false); inv.copy(m.matrixWorld).invert(); eye.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(inv); way.set(0, 0, -1).transformDirection(cam.matrixWorld).transformDirection(inv);
    const u = m.userData, M = m.instanceMatrix.array, K = u.racks; order.length = 0; for (const k of K) k.n = 0;
    for (let i = 0; i < m.count; i++) {
      const x = M[i * 16 + 12] - eye.x, y = M[i * 16 + 13] + 1 - eye.y, z = M[i * 16 + 14] - eye.z, d = x * x + y * y + z * z; if (d > 48400 || d > 30 && x * way.x + y * way.y + z * way.z < wide * Math.sqrt(d)) continue; // out of sight
      if (d < R) order.push([d, i]); else K[u.who[i]].add(M, i, u);
    }
    if (order.length > most) order.sort((a, b) => a[0] - b[0]);
    const F = u.feet.instanceMatrix.array; u.feet.count = Math.min(order.length, most); u.feet.visible = order.length > 0;
    order.forEach(([, i], j) => {
      if (j < most) for (let k = 0; k < 16; k++) F[j * 16 + k] = M[i * 16 + k];
      let k = K[u.who[i] + (j < most ? LOOKS : 0)]; if (k.fine && !k.look.cut[1] && ++sewn > 2) k = K[u.who[i]]; // a few new outfits per picture, so nothing stutters
      k.add(M, i, u);
    });
    if (order.length) u.feet.instanceMatrix.needsUpdate = true; for (const k of K) k.done();
  }
}
export const sew = () => { body(false); body(true); }; // while the city loads
