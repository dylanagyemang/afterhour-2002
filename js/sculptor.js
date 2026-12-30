// Sculpts the bodies and clothes of you, SWAT, the fighters and everyone else who is drawn close up. It runs on a thread of its own, so
// nothing else waits for it. js/stitch.js lays out the creases and the sewing. js/people.js puts the pieces together, dyes them and adds the small hard parts.
// Everyone is sculpted with the arms and legs held out a little, so they do not melt into the body, and the points of a limb are turned
// back to where the pose in js/core.js expects them. Only one half is worked out: the other is its mirror image.
import { TOPPED, layer, tailor } from './stitch.js';
export const ARM = .85, LEG = .16; // how far out, in radians. The same numbers are in the shader
const sA = Math.sin(ARM), cA = Math.cos(ARM), sL = Math.sin(LEG), cL = Math.cos(LEG), { abs, min, max, hypot, sqrt, exp, floor } = Math;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, step = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hash = (x, y, z) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647 - 71) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
function noise(x, y, z) { const i = floor(x), j = floor(y), k = floor(z), s = t => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j), w = s(z - k), e = (a, b, c) => hash(i + a, j + b, k + c); return lerp(lerp(lerp(e(0, 0, 0), e(1, 0, 0), u), lerp(e(0, 1, 0), e(1, 1, 0), u), v), lerp(lerp(e(0, 0, 1), e(1, 0, 1), u), lerp(e(0, 1, 1), e(1, 1, 1), u), v), w); }
const crest = (x, y, z) => { const r = 1 - abs(2 * noise(x, y, z) - 1); return r * r; };

/* ---------- shapes ---------- */
// A point is known in three ways: on the body, on the hanging arm and on the straight leg. at: 0, 1 or 2 says which one a shape uses.
const spot = (x, y, z) => { x = abs(x); const u = x - .2, v = y - 1.42, s = x - .1, t = y - .92; return [x, y, z, .2 + u * cA + v * sA, 1.42 - u * sA + v * cA, .1 + s * cL + t * sL, .92 - s * sL + t * cL]; };
const limb = (a, b, ra, rb, k = .03, at = 0, o) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1; return { at, k, ...o, f(x, y, z) { const u = x - a[0], v = y - a[1], w = z - a[2], t = clamp((u * d[0] + v * d[1] + w * d[2]) / l, 0, 1); return hypot(u - d[0] * t, v - d[1] * t, w - d[2] * t) - ra - (rb - ra) * t; } }; };
const egg = (c, r, k = .03, at = 0, o) => { const t = o?.turn, ct = t ? Math.cos(t) : 1, st = t ? Math.sin(t) : 0; return { at, k, ...o, f(x, y, z) { let u = x - c[0], v = y - c[1]; const w = z - c[2]; if (t) { const q = u * ct + v * st; v = v * ct - u * st; u = q; } const k0 = sqrt((u / r[0]) ** 2 + (v / r[1]) ** 2 + (w / r[2]) ** 2); if (k0 < 1e-3) return -min(...r); return k0 * (k0 - 1) / sqrt((u / r[0] ** 2) ** 2 + (v / r[1] ** 2) ** 2 + (w / r[2] ** 2) ** 2); } }; };
// Rings one over the other: [height, half width, front, back, z, x], as in js/people.js. o: how much bigger, sq: how square.
const rings = (R, { o = 0, sq = 2.3, k = .03, at = 0, x = 0, ...more } = {}) => { const n = R.length - 1, T = R.map(r => [r[0], r[1] + o, r[2] + o, (r[3] ?? r[2]) + o, r[4] || 0, (r[5] || 0) + x]); return { at, k, ...more, f(px, y, pz) {
  const q = clamp(y, T[0][0], T[n][0]); let i = 0; while (i < n - 1 && q > T[i + 1][0]) i++; const a = T[i], b = T[i + 1], h = (q - a[0]) / (b[0] - a[0] || 1), t = n > 14 ? h : h * h * (3 - 2 * h) * .5 + h * .5, z = pz - lerp(a[4], b[4], t), W = lerp(a[1], b[1], t), D = z > 0 ? lerp(a[2], b[2], t) : lerp(a[3], b[3], t), u = abs(px - lerp(a[5], b[5], t)) / W, v = abs(z) / D, k0 = (u ** sq + v ** sq) ** (1 / sq), e = max(T[0][0] - y, y - T[n][0]);
  const d = k0 < .06 ? -min(W, D) : (k0 - 1) / hypot(u ** (sq - 1) / W, v ** (sq - 1) / D) * k0 ** (sq - 1); return e > 0 ? d > 0 ? hypot(d, e) : e : max(d, e); } }; };
const less = (s, k = .012) => ({ ...s, cut: true, k });
function far(p, l) { let d = 9; for (const s of l) { const i = s.at, e = i ? s.f(p[1 + i * 2], p[2 + i * 2], p[2]) : s.f(p[0], p[1], p[2]), k = s.k; if (s.cut) { const h = max(k - abs(d + e), 0) / k; d = max(d, -e) + h * h * k / 4; } else if (e < d + k) { const h = max(k - abs(d - e), 0) / k; d = min(d, e) - h * h * k / 4; } } return d; }

/* ---------- the body ---------- */
const TRUNK = [[.86, .15, .1, .112, -.004], [.93, .162, .108, .12, -.005], [1, .156, .104, .106, 0], [1.08, .146, .1, .098], [1.16, .152, .106, .104], [1.25, .168, .114, .114], [1.33, .176, .114, .12, -.003], [1.4, .16, .098, .116, -.008], [1.45, .12, .074, .096, -.014], [1.49, .066, .054, .068, -.014]];
const trunk = o => rings(TRUNK, { o }), NECK = [limb([0, 1.42, -.022], [0, 1.57, -.012], .054, .051, .03), limb([.046, 1.61, -.03], [.014, 1.455, .04], .011, .009, .03)], TRAP = limb([.02, 1.56, -.045], [.175, 1.448, -.026], .034, .034, .05);
const muscle = (o = 0) => [trunk(o), TRAP, egg([.078, 1.335, .082], [.086 + o, .054 + o, .046 + o], .035), limb([.15, 1.32, -.04], [.12, 1.12, -.03], .044 + o, .028 + o, .05), egg([.09, 1.335, -.092], [.06 + o, .07 + o, .036 + o], .04), limb([.04, 1.3, -.09], [.035, 1.02, -.085], .03 + o, .024 + o, .03), egg([.034, 1.0, .078], [.036 + o, .06 + o, .026 + o], .025), egg([.12, 1.14, .04], [.034 + o, .075 + o, .05 + o], .03)];
const DELT = (o = 0) => [egg([.23, 1.398, -.002], [.06 + o, .082 + o, .066 + o], .05, 1), limb([.234, 1.39, 0], [.238, 1.16, 0], .048 + o, .04 + o, .03, 1)];
const ARMS = [...DELT(), egg([.234, 1.272, .021], [.041, .078, .037], .02, 1), egg([.24, 1.295, -.025], [.041, .085, .035], .02, 1), egg([.244, 1.23, -.03], [.024, .06, .022], .02, 1), egg([.24, 1.142, -.014], [.033, .036, .034], .03, 1), limb([.238, 1.13, 0], [.237, .9, 0], .04, .0265, .03, 1), egg([.25, 1.075, .012], [.033, .078, .037], .03, 1), egg([.228, 1.06, -.012], [.028, .075, .034], .03, 1)];
const BODY = [...muscle(), limb([.02, 1.452, .058], [.165, 1.45, .034], .01, .012, .025), ...[1.222, 1.157, 1.09].map((y, i) => egg([.034, y, .083 - i * .003], [.034, .032, .027], .014)), ...NECK, ...ARMS, less(limb([0, 1.4, .128], [0, 1.03, .118], .003, .003), .022), less(limb([0, 1.42, -.142], [0, 1.03, -.122], .006, .006), .04)];
const THIGH = [limb([.1, .9, -.004], [.098, .56, .002], .084, .056, .04, 2), egg([.112, .72, .028], [.062, .16, .056], .03, 2), egg([.078, .59, .03], [.03, .05, .034], .02, 2), egg([.1, .7, -.034], [.058, .15, .05], .03, 2), egg([.098, .505, .024], [.034, .036, .036], .02, 2), limb([.098, .52, -.006], [.096, .08, -.012], .05, .033, .03, 2), egg([.082, .36, -.034], [.034, .09, .036], .025, 2), egg([.114, .37, -.032], [.032, .085, .036], .025, 2), egg([.098, .09, -.022], [.022, .05, .03], .02, 2), limb([.096, .45, .032], [.095, .14, .02], .018, .014, .03, 2)];
// How much a point belongs to its limb, 0 to 1. Skin and clothes ask the same thing, so they bend alike and nothing pokes through.
const SELF = trunk(0), HANG = limb([.236, 1.385, 0], [.238, .9, 0], .052, .04, .01, 1);
function hold(p) { if (p[0] > .4) return [1, 1]; if (p[1] > 1.06) return [1, step(-.055, .055, SELF.f(p[0], p[1], p[2]) - HANG.f(p[3], p[4], p[2]))]; return [2, step(.96, .8, p[1]) * step(0, .06, p[0] + max(0, .8 - p[1]) * .5)]; }
const rest = (p, [i, w]) => { if (!i || w >= 1) return i === 1 ? [p[3], p[4], p[2]] : [p[5], p[6], p[2]]; const a = i === 1 ? ARM : LEG, X = i === 1 ? .2 : .1, Y = i === 1 ? 1.42 : .92, u = p[0] - X, v = p[1] - Y, s = Math.sin(a * w), c = Math.cos(a * w); return [X + u * c + v * s, Y - u * s + v * c, p[2]]; };

/* ---------- cloth ---------- */
// Folds, as a height: they gather at elbows, knees, hems and where the legs meet, and hang loose elsewhere. n: how much, fat: how wide they are.
const folds = (n, fat = 1) => (p, h) => { const [x, y, z] = rest(p, h), f = 1 / fat, arm = h[0] === 1 && h[1] > .5, g = (a, b) => exp(-(((y - a) / b) ** 2)), side = arm ? x - .236 : x, wob = noise(x * 7, y * 5, z * 7) * 2;
  const pinch = arm ? g(1.14, .075) + .7 * g(.965, .045) + .45 * g(1.33, .05) : h[0] === 2 ? 1.1 * g(.5, .085) + g(.13, .07) + .8 * g(.85, .05) : .7 * g(1.0, .055) + .3 * g(1.33, .06);
  const tight = crest(side * 9 * f + wob, y * 25 * f + z * 9 * f + wob, z * 9 * f), loose = crest(side * 13 * f + y * 4 + wob, y * 4.5 * f + side * 5, z * 13 * f); return n * (pinch * (tight - .35) * .0105 + (loose - .35) * .0062); };
const CHEST = [[.945, .167, .117, .127, -.002], [1.04, .157, .113, .114], [1.14, .158, .117, .112], [1.24, .179, .13, .121], [1.33, .193, .134, .127, -.002], [1.4, .178, .114, .122, -.006], [1.45, .128, .084, .102, -.012], [1.492, .074, .062, .076, -.014]];
const shirt = (o, dy = 0) => [rings(CHEST.map((r, i) => i ? r : [r[0] + dy, ...r.slice(1)]), { o }), limb([.05, 1.485, -.04], [.168, 1.438, -.024], .031 + o * .8, .03 + o * .7, .05), egg([.08, 1.335, .082], [.084 + o, .054 + o, .05 + o], .045), egg([.09, 1.33, -.088], [.062 + o, .08 + o, .042 + o], .05), egg([.222, 1.36, -.002], [.044 + o * .7, .084 + o * .35, .057 + o * .75], .05, 1)];
const sleeve = (r, k = .045) => rings(r, { at: 1, x: .236, sq: 2, k });
const long = o => sleeve([[.925, .037 + o * .7, .041 + o * .7], [.96, .044 + o, .048 + o], [1.05, .047 + o, .051 + o, .052 + o], [1.13, .046 + o, .049 + o, .053 + o], [1.22, .05 + o, .053 + o], [1.3, .053 + o, .057 + o], [1.4, .045 + o * .8, .053 + o * .85], [1.445, .022 + o * .5, .034 + o * .6, .036 + o * .6, -.004]]);
const short = (o, y) => sleeve([[y, .066 + o, .071 + o], [1.29, .061 + o, .066 + o], [1.4, .048 + o, .055 + o], [1.445, .022 + o * .5, .034 + o * .6, .036 + o * .6, -.004]]);
const NAPE = less(limb([0, 1.47, .006], [0, 1.6, .012], .06, .075), .02), below = y => p => p[1] - y, above = y => p => y - p[1];
const HIPS = [[.835, .07, .075, .085], [.86, .14, .1, .115, -.002], [.9, .17, .112, .128, -.004], [.95, .172, .113, .126, -.004], [1, .165, .11, .114, -.002], [1.034, .163, .109, .112]];
const SEAT = o => egg([.075, .9, -.062], [.078 + o, .082 + o, .068 + o], .05), pants = (r, o = 0, extra = []) => [rings(HIPS, { o }), SEAT(o), rings(r, { at: 2, x: .1, sq: 2.1, k: .045 }), ...extra];
const wedge = f => p => -max(p[0] - f(p[1]), -p[2]), both = (...f) => p => max(...f.map(g => g(p))), skin = { slot: 3, m: 4 }, top = { slot: 1, m: 1 }, bot = { slot: 2, m: 1 };
const puffs = (n, y0, dy, w) => (p, h) => { const [, y] = rest(p, h), t = ((y - y0) / dy % 1 + 1) % 1; return n * (sqrt(max(0, 1 - (2 * t - 1) ** 2)) - .55) + (noise(p[0] * 16, p[1] * 16, p[2] * 16) - .5) * w; };
const VEE = y => max(0, (y - 1.1) * .3 + .004), SLIT = y => .05 + max(0, y - 1.3) * .12;

const WORK = {
  body: [{ ...skin, cell: .0125, list: BODY, clip: both(below(1.495), above(.95)) }],
  legs: [{ ...skin, cell: .0125, list: THIGH, clip: both(below(.9), above(.07)) }],
  hands: [{ ...skin, cell: .0046, list: [limb([.237, .935, 0], [.237, .885, .001], .0275, .0245, .02, 1), egg([.2365, .845, .002], [.0175, .05, .043], .022, 1), egg([.232, .858, .03], [.017, .034, .02], .014, 1),
    ...[[-.031, .054], [-.0105, .068], [.0105, .073], [.0315, .066]].flatMap(([z, l]) => [egg([.241, .806, z], [.0105, .012, .0098], .008, 1), limb([.2375, .812, z], [.234, .8 - l * .5, z], .0092, .0082, .003, 1), limb([.234, .8 - l * .5, z], [.223, .806 - l, z], .0082, .0066, .003, 1)]), limb([.2335, .872, .034], [.234, .838, .06], .0135, .011, .012, 1), limb([.234, .838, .06], [.231, .797, .072], .0108, .0078, .006, 1)], clip: p => p[4] - .925 }],
  head: [{ ...skin, cell: .0054, part: 1, list: [egg([0, 1.703, -.011], [.0925, .094, .109]), egg([0, 1.622, .012], [.0735, .098, .083], .04), egg([0, 1.716, .054], [.058, .036, .035], .04),
    limb([.0565, 1.594, -.012], [.0445, 1.541, .024], .0205, .0175, .03), limb([.0445, 1.541, .024], [.014, 1.5255, .066], .0175, .016, .025), egg([0, 1.5275, .0685], [.0205, .0165, .0185], .02), // jaw and chin
    egg([.0545, 1.6165, .056], [.0225, .0145, .0235], .026), limb([.058, 1.617, .05], [.082, 1.631, -.004], .011, .008, .022), limb([.012, 1.6695, .0915], [.036, 1.673, .086], .009, .0088, .02), limb([.036, 1.673, .086], [.068, 1.664, .062], .0088, .008, .02), egg([0, 1.578, .0715], [.034, .026, .025], .028), // cheekbones, brows, round the mouth
    limb([0, 1.666, .0905], [0, 1.628, .1045], .0068, .0082, .015), limb([0, 1.628, .1045], [0, 1.6125, .1135], .0082, .0096, .01), egg([0, 1.611, .1145], [.0105, .0092, .0105], .009), egg([.0122, 1.6065, .102], [.0072, .0072, .0105], .006), limb([0, 1.607, .1185], [0, 1.6005, .103], .0036, .0038, .005), // the nose
    limb([0, 1.5768, .0975], [.02, 1.5732, .0875], .0042, .0018, .006), limb([0, 1.5645, .0958], [.018, 1.5695, .0868], .0055, .0022, .006), // the lips
    less(egg([.0067, 1.601, .1105], [.0036, .003, .0058]), .004), less(limb([.0188, 1.614, .1], [.0208, 1.604, .0945], .0015, .0015), .007), less(limb([.0218, 1.604, .0955], [.0315, 1.579, .0855], .0014, .001), .012), less(limb([0, 1.5965, .103], [0, 1.584, .1015], .0018, .0018), .006), less(limb([0, 1.5715, .1055], [.0225, 1.5725, .0925], .0012, .001), .004), less(egg([.0252, 1.572, .087], [.003, .003, .005]), .008), less(limb([0, 1.5525, .0965], [.01, 1.553, .093], .003, .002), .012),
    less(egg([.041, 1.647, .106], [.0265, .0165, .022]), .018), less(egg([.02, 1.653, .1005], [.007, .012, .009]), .012), less(egg([.104, 1.688, .05], [.012, .03, .03]), .025), less(egg([.083, 1.584, .055], [.015, .02, .022]), .03), // sockets, temples, cheeks
    egg([.0985, 1.643, -.014], [.0088, .0325, .0208], .01, 0, { turn: -.16 }), less(egg([.1085, 1.647, -.008], [.0064, .0215, .0128]), .004), limb([.104, 1.657, -.02], [.1035, 1.629, -.016], .0028, .0028, .004), egg([.0975, 1.64, .006], [.0045, .0062, .0045], .004), egg([.0975, 1.6145, -.006], [.0062, .0095, .0082], .007), // the ear
    egg([0, 1.504, .036], [.008, .011, .008], .015), ...NECK], clip: above(1.45) }],
  scalp: [{ slot: 4, m: 11, part: 1, cell: .0068, list: [egg([0, 1.704, -.012], [.1, .1025, .1165]), egg([0, 1.625, -.045], [.079, .075, .072], .03), less(egg([.102, 1.638, -.006], [.03, .036, .024]), .01)], fold: p => (crest(p[0] * 46, p[1] * 11 + p[2] * 9, p[2] * 30) - .4) * .0042,
    clip: p => { const z = p[2], line = z > .05 ? 1.717 + (z > .085 ? .009 : 0) + p[0] * .04 : z > .02 ? lerp(1.628, 1.717, step(.02, .05, z)) : z > -.02 ? 1.628 : lerp(1.558, 1.628, step(-.075, -.02, z)); return line - p[1]; } }],
  shoes: [{ slot: 5, m: 3, cell: .0078, list: [egg([.1, .042, .122], [.0485, .036, .06], .03, 2), limb([.1, .056, .1], [.1, .098, .03], .033, .036, .03, 2), egg([.1, .054, .02], [.046, .046, .095], .03, 2), egg([.1, .066, -.036], [.0425, .062, .043], .03, 2), limb([.1, .09, -.008], [.1, .124, -.018], .042, .043, .03, 2), // toe, vamp, sides and heel
    limb([.092, .1, .062], [.092, .152, .036], .013, .014, .012, 2), limb([.108, .1, .062], [.108, .152, .036], .013, .014, .012, 2), egg([.1, .125, -.058], [.022, .018, .01], .014, 2), less(limb([.1, .14, -.014], [.1, .2, -.018], .035, .042, .01, 2), .012), less(egg([.148, .125, -.004], [.02, .016, .034], .012, 2), .014), less(egg([.052, .125, -.004], [.02, .016, .034], .012, 2), .014)], clip: p => .034 - p[6] }],

  tee: [{ ...top, cell: .0125, list: [...shirt(.012), short(.006, 1.175), NAPE], clip: above(.935), fold: folds(1) }],
  hoodie: [{ ...top, cell: .013, list: [...shirt(.024), long(.016), egg([0, 1.455, -.108], [.112, .058, .062], .03), limb([.1, 1.47, -.075], [.04, 1.44, .092], .03, .024, .03), rings([[1.0, .104, .15, .02], [1.06, .108, .155, .02], [1.12, .07, .158, .02]], { sq: 3, k: .01 }), NAPE], fold: folds(1.35, 1.15), clip: above(.95) }],
  puffer: [{ slot: 1, m: 3, cell: .0125, list: [...shirt(.034), long(.026), NAPE], plus: puffs(.015, .965, .082, .004), clip: above(.955) }],
  track: [{ slot: 1, m: 3, cell: .013, list: [...shirt(.015), long(.009), NAPE], fold: folds(1.1), clip: above(.95) }],
  suit: [{ slot: 1, m: 3, cell: .0125, list: [...shirt(.011), long(.004), NAPE], plus: (p, h) => h[0] === 1 && h[1] > .5 ? 0 : .014 * step(1.05, .95, p[1]) + (p[2] < 0 ? .008 * step(1.02, .94, p[1]) : 0), clip: above(.9), hem: above(.94), panel: 6 }],
  crop: [{ ...top, cell: .0125, list: [rings(TRUNK, { o: .014 }), egg([.078, 1.33, .08], [.096, .064, .062], .035), limb([.15, 1.32, -.04], [.12, 1.12, -.03], .056, .042, .05)], clip: both(below(1.392), above(1.168), p => .02 - HANG.f(p[3], p[4], p[2])), fold: folds(.45) }],
  harness: [{ ...top, cell: .0125, list: muscle(.008), clip: both(below(1.4), above(.94), p => .016 - HANG.f(p[3], p[4], p[2]), p => p[2] > 0 ? p[1] - 1.36 - p[0] * .25 : -1), fold: folds(.5) }],
  open: [{ slot: 6, m: 1, cell: .014, list: shirt(.004).slice(0, 4).concat(NAPE), clip: above(.94), fold: folds(.5) }, { ...top, cell: .0125, list: [...shirt(.024), short(.013, 1.15), NAPE], clip: both(above(.915), wedge(SLIT)), fold: folds(1.4) }],
  coat: [{ slot: 6, m: 1, cell: .014, list: shirt(.006).slice(0, 4).concat(NAPE), clip: above(1.1), fold: folds(.5) }, { ...top, cell: .0125, list: [...shirt(.028), long(.018), NAPE], clip: both(above(.96), wedge(y => .02 + max(0, y - 1.2) * .2)), fold: folds(1.1, 1.2) }],
  gi: [{ ...top, cell: .0125, list: [...shirt(.02), short(.012, 1.3), NAPE], clip: both(above(.96), wedge(VEE)), hem: p => 1.345 - p[4] - max(0, .165 - p[3]) * 9, fold: folds(1.1) }, { slot: 6, m: 1, cell: .009, list: [...shirt(.027), NAPE], clip: both(above(.97), wedge(VEE), p => p[0] - VEE(p[1]) - .03, p => -p[2] - .03) }],
  plate: [{ slot: 6, m: 1, cell: .013, list: [...shirt(.003), long(-.002), NAPE], fold: folds(.4), clip: above(.94) }],

  guard: [{ slot: 6, m: 1, cell: .013, list: [...shirt(.003).slice(0, 4), NAPE], clip: above(1.015), fold: folds(.45) }, { ...top, m: 3, cell: .0125, list: [...shirt(.019), short(.001, 1.222), NAPE], clip: both(above(1.095), wedge(y => .035 + max(0, 1.3 - y) * .16 + max(0, y - 1.36) * .5)) }],
  wrap: [{ ...top, cell: .0125, list: [...shirt(.011), short(.008, 1.3), NAPE], clip: above(.95), hem: p => 1.352 - p[4] - max(0, .165 - p[3]) * 9 }],

  baggy: [{ slot: 2, m: 2, cell: .0135, list: pants([[.028, .116, .124, .12, -.002, .008], [.12, .11, .115, .115, -.004, .008], [.24, .102, .102, .108, -.004, .006], [.38, .095, .096, .1, 0, .004], [.5, .091, .096, .094], [.62, .091, .096, .096], [.76, .093, .1, .104], [.9, .088, .096, .106]], .006), fold: folds(1.5, 1.25) }],
  cargo: [{ ...bot, cell: .013, list: pants([[.088, .054, .058, .064], [.13, .059, .064, .07], [.17, .07, .074, .082], [.3, .074, .076, .086], [.44, .07, .074, .08], [.54, .074, .08, .078], [.7, .083, .09, .092], [.9, .084, .094, .104]], 0), fold: folds(1.3) }],
  track2: [{ slot: 2, m: 3, cell: .013, list: pants([[.05, .078, .086, .098, -.002], [.2, .076, .08, .089], [.36, .075, .078, .086], [.5, .073, .079, .078], [.66, .08, .087, .088], [.9, .084, .094, .102]], 0), fold: folds(1.1) }],
  skirt: [{ ...bot, cell: .014, list: [rings(HIPS, {}), SEAT(0)] }],
  shorts: [{ ...bot, cell: .013, list: pants([[.545, .1, .105, .108, 0, .005], [.68, .097, .103, .108, 0, .003], [.82, .091, .1, .108], [.9, .086, .095, .104]], .002), fold: folds(1.2) }],
  fluffy: [{ slot: 2, m: 3, cell: .013, list: pants([[.73, .092, .099, .104, 0, .002], [.84, .09, .099, .11], [.9, .086, .095, .104]], .002), fold: folds(.5) }],
  slim: [{ ...bot, cell: .0125, list: pants([[.3, .058, .06, .072], [.38, .058, .062, .072], [.47, .058, .066, .062], [.56, .063, .071, .066], [.7, .076, .083, .085], [.82, .083, .09, .098], [.9, .083, .093, .102]], -.002) }],
  tech: [{ ...bot, cell: .0125, list: pants([[.11, .058, .062, .068], [.24, .066, .07, .078], [.36, .07, .073, .084], [.48, .066, .073, .072], [.6, .074, .081, .08], [.74, .083, .091, .093], [.9, .084, .094, .102]], 0), fold: folds(.75) }],
  gi2: [{ ...bot, cell: .0135, list: pants([[.225, .09, .098, .106, 0, .004], [.25, .1, .107, .116, 0, .006], [.33, .104, .107, .118, 0, .006], [.44, .097, .102, .106, 0, .004], [.52, .095, .106, .1], [.66, .099, .11, .112], [.9, .088, .098, .108]], .008), fold: folds(1.5, 1.2) }]
};
const PAD = egg([.232, 1.41, 0], [.092, .105, .1], .01, 1), patch = p => max(PAD.f(p[3], p[4], p[2]), 1.318 - p[4]); // the shoulder panel of the suit: part of the same cloth, cut out along this line and dyed

/* ---------- a mesh over it ---------- */
// One point in every small cube the surface passes through, pulled on to it, then lifted by the folds.
function mesh({ slot, m, cell, list, clip, fold, part: only = 0, hem, panel, sewn = false }) {
  const dist = (p, l) => { const d = far(p, l); if (!clip) return d; const e = clip(p), h = max(round - abs(d - e), 0) / round; return max(d, e) + h * h * round / 4; }, round = only ? .008 : .014, high = p => fold(p, hold(p)) * (clip ? step(.002, .032, -clip(p)) : 1), B = 4, lo = [-cell / 2, 0, -.34], n = [Math.ceil(.86 / cell / B) * B + 1, Math.ceil(1.92 / cell / B) * B + 1, Math.ceil(.68 / cell / B) * B + 1], id = (i, j, k) => i + n[0] * (j + n[1] * k), D = new Float32Array(n[0] * n[1] * n[2]).fill(9), X = i => lo[0] + i * cell, Y = j => lo[1] + j * cell, Z = k => lo[2] + k * cell, R = cell * B * .87, blocks = [];
  for (let k = 0; k < n[2] - 1; k += B) for (let j = 0; j < n[1] - 1; j += B) for (let i = 0; i < n[0] - 1; i += B) {
    const p = spot(X(i + 2), Y(j + 2), Z(k + 2)), d0 = far(p, list), d = clip ? max(d0, clip(p)) : d0; if (abs(d) > R + .05) { if (d < 0) for (let c = k; c <= k + B; c++) for (let b = j; b <= j + B; b++) for (let a = i; a <= i + B; a++) if (D[id(a, b, c)] === 9) D[id(a, b, c)] = d; continue; }
    const l = list.filter(s => { const e = s.at ? s.f(p[1 + s.at * 2], p[2 + s.at * 2], p[2]) : s.f(p[0], p[1], p[2]); return e < max(s.cut ? 0 : d0, 0) + R * 2 + s.k + .03; }); if (!l.some(s => !s.cut)) continue; blocks.push([i, j, k, l]);
    for (let c = k; c <= k + B; c++) for (let b = j; b <= j + B; b++) for (let a = i; a <= i + B; a++) { const q = id(a, b, c); if (D[q] === 9 || abs(D[q]) > R) D[q] = dist(spot(X(a), Y(b), Z(c)), l); }
  }
  const at = new Map(), P = [], N = [], Q = [], W = [], H = [], raw = [], E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]], c = new Float32Array(8); let I = [];
  const slope = (x, y, z, l, h) => { const e = h ? .0045 : .003, f = (a, b, c) => { const p = spot(x + a * e, y + b * e, z + c * e); return dist(p, l) - (h ? high(p) : 0); }, a = f(1, -1, -1), b = f(-1, -1, 1), d = f(-1, 1, -1), g = f(1, 1, 1), v = [a - b - d + g, -a - b + d + g, -a + b - d + g], s = hypot(...v) || 1; return [v[0] / s, v[1] / s, v[2] / s, s / (4 * e)]; };
  for (const [i0, j0, k0, l] of blocks) for (let k = k0; k < k0 + B; k++) for (let j = j0; j < j0 + B; j++) for (let i = i0; i < i0 + B; i++) {
    let s = 0; for (let b = 0; b < 8; b++) if ((c[b] = D[id(i + (b & 1), j + (b >> 1 & 1), k + (b >> 2))]) < 0) s++; if (!s || s === 8) continue; let x = 0, y = 0, z = 0, h = 0;
    for (const [a, b] of E) if (c[a] < 0 !== c[b] < 0) { const t = c[a] / (c[a] - c[b]); x += lerp(a & 1, b & 1, t); y += lerp(a >> 1 & 1, b >> 1 & 1, t); z += lerp(a >> 2, b >> 2, t); h++; }
    x = X(i + x / h); y = Y(j + y / h); z = Z(k + z / h); for (let t = 0; t < 2; t++) { const g = slope(x, y, z, l), d = clamp(dist(spot(x, y, z), l) / max(g[3], .4), -cell * .6, cell * .6); x -= g[0] * d; y -= g[1] * d; z -= g[2] * d; } if (!i) x = 0;
    let g = slope(x, y, z, l), dent = 0; if (fold) { const f = high(spot(x, y, z)); dent = f; const v = slope(x, y, z, l, true); x += g[0] * f; y += g[1] * f; z += g[2] * f; g = v; } if (!i) { x = 0; const s = hypot(g[1], g[2]) || 1; g = [0, g[1] / s, g[2] / s]; }
    at.set(id(i, j, k), add(x, y, z, g, dent));
  }
  function add(x, y, z, g, dent) { // one point of the mesh, in the space of the limb it goes along with
    const p = spot(x, y, z), o = hold(p), open = u => clamp(far(spot(x + g[0] * u, y + g[1] * u, z + g[2] * u), list) / u, 0, 1); let w = only ? 0 : o[1], part = only, q = [x, y, z], v = [g[0], g[1], g[2]];
    if (w > .004) { part = o[0] === 1 ? 2 : 6; const a = o[0] === 1 ? [sA, cA, 3] : [sL, cL, 5]; q = [p[a[2]], p[a[2] + 1], z]; v = [g[0] * a[1] + g[1] * a[0], -g[0] * a[0] + g[1] * a[1], g[2]]; } else w = only ? 1 : 0;
    if (panel || hem) raw.push([x, y, z, g, dent]); P.push(...q); N.push(...v); Q.push(part); W.push(w); H.push(clamp(.5 + .3 * open(.03) + .24 * open(.1) + dent * 10, .4, 1.1) * (sewn ? 1 - .6 * step(-.72, -.92, v[1]) : 1) /* dark inside a sleeve */); return Q.length - 1;
  }
  const quad = (a, b, c, d, flip) => { if (a === undefined || b === undefined || c === undefined || d === undefined) return; flip ? I.push(a, c, b, a, d, c) : I.push(a, b, c, a, c, d); };
  for (const key of at.keys()) { const k = floor(key / n[0] / n[1]), j = floor(key / n[0]) % n[1], i = key % n[0], s = D[key] < 0, g = (a, b, c) => at.get(id(i - a, j - b, k - c));
    if (j && k && s !== D[id(i + 1, j, k)] < 0) quad(g(0, 1, 1), g(0, 0, 1), g(0, 0, 0), g(0, 1, 0), !s); if (i && k && s !== D[id(i, j + 1, k)] < 0) quad(g(1, 0, 1), g(1, 0, 0), g(0, 0, 0), g(0, 0, 1), !s); if (i && j && s !== D[id(i, j, k + 1)] < 0) quad(g(1, 1, 0), g(0, 1, 0), g(0, 0, 0), g(1, 0, 0), !s); }
  // A clean edge: triangles are cut right where f is nought. Gives those inside and those outside.
  const cut = (I, f) => { const F = raw.map(r => f(spot(r[0], r[1], r[2]))), seam = new Map(), sides = [[], []];
    const cross = (a, b) => { if (a > b) [a, b] = [b, a]; const key = a * 1e6 + b; if (seam.has(key)) return seam.get(key); const A = raw[a], B = raw[b], mix = t => [0, 1, 2].map(i => lerp(A[i], B[i], t)); let lo = 0, hi = 1, t = .5; for (let i = 0; i < 9; i++) { t = (lo + hi) / 2; f(spot(...mix(t))) < 0 === F[a] < 0 ? lo = t : hi = t; }
      const g = [0, 1, 2].map(i => lerp(A[3][i], B[3][i], t)), s = hypot(...g) || 1, v = add(...mix(t), g.map(q => q / s), lerp(A[4], B[4], t)); seam.set(key, v); return v; };
    for (let i = 0; i < I.length; i += 3) { const v = [I[i], I[i + 1], I[i + 2]], n = v.map(q => F[q] < 0); if (n[0] === n[1] && n[1] === n[2]) { sides[n[0] ? 0 : 1].push(...v); continue; } const o = n[0] === n[1] ? 2 : n[0] === n[2] ? 1 : 0, a = v[o], b = v[(o + 1) % 3], d = v[(o + 2) % 3], p = cross(a, b), q = cross(a, d); sides[n[o] ? 0 : 1].push(a, p, q); sides[n[o] ? 1 : 0].push(p, b, d, p, d, q); }
    return [...sides, [...seam.values()]]; };
  if (hem) I = cut(I, hem)[0]; let inset = null; if (panel) { const [a, b, seam] = cut(I, patch); inset = a; I = b; for (const v of seam) H[v] *= .62; }
  // the other half
  const c0 = Q.length, twin = []; for (let i = 0; i < c0; i++) { if (Q[i] < 2 && P[i * 3] === 0) { twin.push(i); continue; } twin.push(Q.length); P.push(-P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); N.push(-N[i * 3], N[i * 3 + 1], N[i * 3 + 2]); Q.push(Q[i] > 1 ? Q[i] + 2 : Q[i]); W.push(W[i]); H.push(H[i]); }
  const whole = I => { for (let i = 0, e = I.length; i < e; i += 3) I.push(twin[I[i]], twin[I[i + 2]], twin[I[i + 1]]); return I; }, piece = (slot, I) => { const to = new Map(), S = []; for (let i = 0; i < I.length; i++) { let k = to.get(I[i]); if (k === undefined) { to.set(I[i], k = S.length); S.push(I[i]); } I[i] = k; } const take = (A, n) => { const o = new Float32Array(S.length * n); S.forEach((s, i) => { for (let k = 0; k < n; k++) o[i * n + k] = A[s * n + k]; }); return o; }; return { slot, m, sewn, P: take(P, 3), N: take(N, 3), Q: take(Q, 1), W: take(W, 1), H: take(H, 1), I: new Uint32Array(I) }; };
  whole(I); if (inset) return [piece(slot, I), piece(panel, whole(inset))];
  return { slot, m, sewn, P: new Float32Array(P), N: new Float32Array(N), Q: new Float32Array(Q), W: new Float32Array(W), H: new Float32Array(H), I: new Uint32Array(I) };
}
// coarse: bigger cubes, for fewer triangles. Fingers need theirs small.
export function sculpt(name, coarse = 1, size = 512) {
  const cut = layer(name) ? tailor(name, size, .013 * coarse) : null, main = cut && (name === 'plate' ? 6 : layer(name) <= TOPPED ? 1 : 2), big = cut?.big;
  // The big folds of a tailored garment, on the trunk and on the limb, and how the two run into each other.
  const drape = plus => (p, h) => { const [i, w] = h, t = w < 1 ? big(0, Math.atan2(p[0], p[2] * 1.4) * .16, p[1]) : 0, l = i && w > 0 ? i === 1 ? big(1, Math.atan2(p[3] - .236, p[2]) * .055, p[4]) : big(1, Math.atan2(p[5] - .098, p[2]) * .085, p[6]) : 0; return lerp(t, l, w) + (plus ? plus(p, h) : 0); };
  return { parts: (WORK[name] || []).flatMap(w => mesh({ ...w, ...main === w.slot ? { fold: drape(w.plus), sewn: true } : {}, cell: w.cell * (name === 'hands' ? Math.min(coarse, 1.25) : coarse) })), picture: cut?.picture };
}
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) onmessage = e => { const { parts, picture } = sculpt(e.data.name, e.data.coarse, e.data.size); postMessage({ name: e.data.name, parts, picture }, [...parts.flatMap(p => ['P', 'N', 'Q', 'W', 'H', 'I'].map(k => p[k].buffer)), ...picture ? [picture.buffer] : []]); };
