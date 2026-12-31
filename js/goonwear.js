// What the Goons wear over their hoodies: black masks with red marks, a bone half mask, a gas mask under a round helmet, a jersey with white
// piping, their colours on chest and back, and a vest. js/people.js hands over the tools it builds clothes with.
import { GB } from './core.js';
export const GOONWEAR = 'marks1 marks2 marks3 skull gas piping colours vest';

export function goonwear({ Ex, K, M, M4, loft, egg, slab, hose, tube, both, lie, at, cast }) {
  const RED = '#ff1c10', BLACK = '#0a0a0c', BONE = '#ddd6c2', H = M.hard, e = cast?.own ? .004 : cast ? .002 : 0;
  // How far forward the mask is at a height, and x to the side.
  const RINGS = [[1.5, .045, .068, .04], [1.525, .064, .1, .022], [1.565, .087, .122, .004], [1.61, .1, .13, 0], [1.65, .105, .126, .002], [1.69, .106, .123, .001], [1.73, .102, .116, -.002], [1.765, .087, .097, -.006], [1.785, .052, .06, -.01]];
  const front = (x, y) => { let i = 0; while (i < RINGS.length - 2 && y > RINGS[i + 1][0]) i++; const a = RINGS[i], b = RINGS[i + 1], t = (y - a[0]) / (b[0] - a[0]), l = k => a[k] + (b[k] - a[k]) * t; return l(3) + (l(2) + e) * Math.sqrt(Math.max(.05, 1 - (x / (l(1) + e)) ** 2)) + .0025; };
  const line = (pts, r, c, o = {}) => hose(pts.map(([x, y]) => [x, y, front(x, y)]), r, c, H, { glow: .85, part: 1, ...o });
  const ring = (y0, r, w) => { for (const f of [0, 1]) line(Array.from({ length: 9 }, (_, i) => { const a = (i / 8 + f) * Math.PI; return [Math.cos(a) * r, y0 + Math.sin(a) * r]; }), w, RED); };
  const dot = (x, y, r) => egg(x, y, front(x, y), r, r, .0035, RED, H, { glow: .85, seg: 8 });
  function marks(sign) {
    K.part = 1; loft(RINGS.map(([y, w, f, z]) => [y, w + e, f + e, .04, z]), BLACK, H, { seg: 20, a: [-1.5, 1.5] });
    both(s => { const x = s * .041, y = 1.652; egg(x, y, front(x, y), .0235, .0095, .004, RED, H, { rz: s * .42, ry: s * .36, glow: 1, seg: 12 }); egg(x, y, front(x, y) + .003, .0032, .0092, .003, '#050505', H, { rz: s * .12, ry: s * .36, seg: 8 }); });
    both(s => [1.597, 1.572, 1.547].forEach((y, i) => dot(s * (.023 - i * .002), y, .0058))); sign(1.714); K.part = 0;
  }
  Ex('marks1', () => marks(y => { ring(y, .031, .0021); const p = i => { const a = -Math.PI / 2 + i * Math.PI * .8; return [Math.cos(a) * .029, y + Math.sin(a) * .029]; }; for (let i = 0; i < 5; i++) { const a = p(i), b = p(i + 1); line([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], b], .0018, RED); } }));
  Ex('marks2', () => marks(y => { ring(y, .029, .0021); ring(y, .016, .0018); for (const [a, b] of [[1, 0], [0, 1]]) line([-.04, -.02, 0, .02, .04].map(u => [u * a, y + u * b]), .0019, RED); }));
  Ex('marks3', () => marks(y => { egg(0, y, front(0, y), .028, .021, .004, RED, H, { glow: 1, seg: 14 }); egg(0, y, front(0, y) + .003, .0045, .02, .003, '#050505', H, { seg: 8 }); }));
  // A jaw of bone, teeth and all, up to the eyes.
  Ex('skull', () => {
    K.part = 1; const R = RINGS.slice(0, 4).map(([y, w, f, z], i) => [y, w + e, f + e + (i === 1 ? .003 : 0), .04, z]); loft([...R, [1.626, .1, .121 + e, .04, 0]], BONE, H, { seg: 18, a: [-1.5, 1.5] });
    line([[-.046, 1.556], [-.02, 1.552], [0, 1.5515], [.02, 1.552], [.046, 1.556]], .0022, '#120d0b', { glow: 0 }); for (let i = -4; i <= 4; i++) line([[i * .0105, 1.538], [i * .0108, 1.552], [i * .0105, 1.569]], .0016, '#120d0b', { glow: 0 });
    egg(0, 1.603, front(0, 1.603) + .001, .011, .013, .006, '#120d0b', H, { seg: 8 }); both(s => { egg(s * .062, 1.585, front(s * .062, 1.585) - .002, .016, .02, .006, '#3a332b', H, { rz: -s * .5, ry: s * .6, seg: 8 }); }); K.part = 0;
  });
  // The big ones breathe through this.
  Ex('gas', () => {
    K.part = 1; loft([[1.655, .118, .128, .128, -.004, 0, .7], [1.665, .13, .142, .14, -.004], [1.69, .131, .143, .141, -.004], [1.73, .126, .136, .136, -.005], [1.775, .106, .115, .116, -.006], [1.81, .075, .08, .082, -.008], [1.832, .036, .038, .04, -.01], [1.838, 0, 0, 0, -.01]], '#1b1d1f', M.shiny, { seg: 22 }); loft([[1.663, .132, .145, .143, -.004], [1.673, .134, .147, .145, -.004], [1.68, .132, .145, .143, -.004]], '#9c1410', H, { seg: 22 });
    loft(RINGS.slice(0, 5).map(([y, w, f, z]) => [y, w + e + .004, f + e + .006, .04, z]), '#141517', M.shiny, { seg: 18, a: [-1.55, 1.55] });
    both(s => { const x = s * .043, y = 1.632, m = M4(x, y, .108 + e, Math.PI / 2, 0, -s * .34); loft([[0, .034, .034], [.018, .033, .033], [.022, .029, .029], [.022, .024, .024]], '#3b3f42', H, { seg: 16, mtx: m }); loft([[.016, .025, .025], [.02, .016, .016], [.0215, 0, 0]], RED, H, { seg: 16, mtx: m, glow: .7 }); });
    loft([[0, .038, .034], [.018, .036, .032], [.03, .03, .027], [.036, .02, .018], [.036, 0, 0]], '#26292b', H, { seg: 16, mtx: M4(0, 1.553, .108 + e, Math.PI / 2 + .1, 0, 0) }); both(s => loft([[0, .026, .026], [.03, .028, .028], [.034, .024, .024], [.034, 0, 0]], '#33373a', H, { seg: 14, mtx: M4(s * .052, 1.54, .083 + e, Math.PI / 2 + .25, 0, -s * .85) })); K.part = 0;
  });
  // A baseball jersey: white down the front, round the neck and round the sleeves.
  Ex('piping', () => {
    const W = '#eceae4', z = (x, y) => lie(x, y, .16) + .001; both(s => hose([1.43, 1.38, 1.32, 1.25, 1.18, 1.11, 1.04, .98].map(y => [s * .013, y, z(s * .013, y)]), .0035, W, M.cloth, {})); for (const y of [1.36, 1.27, 1.18, 1.09]) egg(0, y, z(0, y) + .001, .006, .006, .003, W, H, { seg: 8 });
    both(s => hose([[s * .013, 1.43, z(.013, 1.43)], [s * .045, 1.462, .092], [s * .075, 1.49, .045], [s * .084, 1.505, -.01], [s * .05, 1.51, -.072], [0, 1.512, -.088]], .0038, W, M.cloth, {}));
  });
  // The circled A they all wear: small over the heart, as big as it goes on the back.
  Ex('colours', () => {
    const sign = (X, Y, r, w, z0, tilt = 0) => { const p = (a, b) => { const x = X + a * r, y = Y + b * r; return [x, y, lie(x, y, z0) + Math.sign(z0) * .003]; }, l = (pts, c = '#d01a10', k = 1) => hose(pts, w * k, c, M.cloth, {}); for (const f of [0, 1]) l(Array.from({ length: 11 }, (_, i) => { const a = (i / 10 + f) * Math.PI; return p(Math.cos(a), Math.sin(a)); })); const q = (a, b, c, d) => [0, .33, .67, 1].map(t => p(a + (c - a) * t, b + (d - b) * t)); l(q(-.72, -1.08, .04, 1.12)); l(q(.72, -1.08, -.04, 1.12)); l(q(-1.05, -.22, 1.05, -.22)); };
    sign(.085, 1.315, .034, .0042, .15); sign(0, 1.255, .098, .0088, -.15);
  });
  // Plates and pouches over the hoodie.
  Ex('vest', () => {
    const c = '#17191a', d = '#24272a'; loft([[1.03, .186, .15, .148, 0, 0, .8], [1.045, .19, .154, .152], [1.15, .188, .156, .15], [1.27, .194, .16, .15], [1.3, .196, .158, .148], [1.312, .19, .15, .142]], c, M.shiny, { seg: 22, sq: 2.6, fit: true });
    const F = (x, y) => Math.max(.165, lie(x, y, .15) + .006); slab(0, 1.13, F(0, 1.25), .27, .26, .03, c, M.shiny); slab(0, 1.13, -F(0, 1.25), .28, .27, .03, c, M.shiny); for (const x of [-.09, 0, .09]) { slab(x, 1.05, F(x, 1.1) + .02, .07, .11, .035, d, M.shiny); slab(x, 1.135, F(x, 1.1) + .032, .074, .035, .018, '#2f3336', M.shiny); }
    slab(.065, 1.275, F(.06, 1.28) + .014, .095, .06, .008, '#b3160e', M.cloth); slab(-.075, 1.27, F(-.07, 1.28) + .014, .05, .09, .03, d, M.shiny); both(s => tube([[s * .1, 1.36, F(.1, 1.35)], [s * .108, 1.44, .12], [s * .11, 1.502, .01], [s * .105, 1.44, -.115], [s * .1, 1.36, -F(.1, 1.35)]], .02, c, M.shiny));
  });
}

// What some of them hold, along +z from the hand: a bottle, and a revolver with a long barrel.
let held = null;
export function armsGeo(kind) {
  if (held) return held[kind]; const b = new GB(), g = new GB(), glass = [.1, .2, .11], bone = [.78, .75, .68], dark = [.07, .07, .08], steel = [.4, .41, .43];
  b.lathe([[0, -.05], [.016, -.05], [.016, .05], [.04, .1], [.043, .24], [.038, .25], [0, .25]], 12, glass, .04).lathe([[.0435, .13], [.0445, .135], [.0445, .205], [.0435, .21]], 12, bone); const B = b.geo().rotateX(Math.PI / 2);
  g.box(0, -.075, -.045, .028, .085, .042, [.2, .09, .05]).box(0, -.1, -.06, .03, .05, .046, [.2, .09, .05]).box(0, .0, -.03, .034, .05, .1, steel).box(0, .032, .15, .024, .026, .26, steel).box(0, .008, .12, .018, .02, .2, steel).box(0, .06, .27, .006, .014, .016, dark).box(0, .05, -.075, .012, .035, .02, dark); g.at(0, .022, .04); g.box(0, -.03, -.035, .056, .056, .07, dark).home(); g.box(0, -.045, .035, .008, .03, .05, steel);
  held = { bottle: B, gun: g.geo().scale(.86, .86, .86) }; return held[kind];
}
