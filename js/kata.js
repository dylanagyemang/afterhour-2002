// The blows and how they are strung together. A blow is three poses, drawn back, landing and following through, for the right side;
// the left is its mirror image. Each style has strings of punches (P) and kicks (K). What you press decides which blow comes next, and
// the last one of a string has a name and sends them flying.
import { JOINTS, clamp, lerp } from './core.js';

const TAU = Math.PI * 2, SLOT = { aL: 0, sL: 1, eL: 2, aR: 3, sR: 4, eR: 5, tL: 6, kL: 7, tR: 8, kR: 9, bob: 10, lean: 11, turn: 12, side: 13, oL: 14, oR: 15, nod: 16, look: 17, fL: 18, fR: 19, gL: 20, gR: 21, yL: 22, yR: 23, mood: 24, shout: 25 };
const PAIRS = [[0, 3], [1, 4], [2, 5], [6, 8], [7, 9], [14, 15], [18, 19], [20, 21], [22, 23]], SIGNED = [1, 4, 12, 13, 14, 15, 17, 22, 23];
const REST = { aL: -1.05, sL: .2, eL: -1.75, aR: -.8, sR: -.2, eR: -1.9, tL: -.42, kL: .42, tR: .28, kR: .4, bob: -.08, lean: .1, turn: -.3, oL: .1, oR: -.1, gL: 1, gR: 1, mood: .8 };
export const pose = (o, from = REST) => { const q = new Float32Array(JOINTS), s = { ...from, ...o }; for (const k in s) if (k in SLOT) q[SLOT[k]] = s[k]; return Object.assign(q, { spin: o.spin || 0, flip: o.flip || 0, up: o.up || 0 }); };
export const mirror = p => { const q = Float32Array.from(p); for (const [a, b] of PAIRS) { q[a] = p[b]; q[b] = p[a]; } for (const i of SIGNED) q[i] = -q[i]; return Object.assign(q, { spin: -p.spin, flip: p.flip, up: p.up }); };
export const GUARD = pose({}), GUARD_L = mirror(GUARD);

/* ---------- the blows ---------- */
// long: how long it takes. at: when it lands. hurt: what it does. w, h, f: the poses, h and f start from the one before. limb: what leaves a
// streak. spot: where it hits them, see js/impact.js. hits: lands so many times, with arms or legs going like pistons (beat).
const LEAN = { tL: -.75, kL: .8, tR: .6, kR: .12, bob: -.17, fR: .55 }; // the heel behind comes up
export const BLOWS = {
  jab: { spot: 'head', long: .25, at: .085, hurt: 8, limb: 'hR', w: { aR: -.45, eR: -2.2, sR: -.3, turn: -.5 }, h: { aR: -1.58, sR: -.02, eR: -.03, turn: .5, lean: .2, tL: -.55, kL: .55, tR: .42, kR: .15, bob: -.11, spin: .1 } },
  cross: { spot: 'head', long: .27, at: .095, hurt: 8.5, limb: 'hR', w: { aR: -.35, eR: -2.25, sR: -.4, turn: -.85, spin: -.25, bob: -.12 }, h: { ...LEAN, aR: -1.6, sR: .04, eR: -.02, turn: .8, spin: .32, lean: .28, aL: -.75, eL: -2.2, shout: .4 } },
  hook: { spot: 'head', long: .3, at: .115, hurt: 10, limb: 'hR', w: { aR: -1.1, eR: -1.1, yR: -1.25, turn: -.95, spin: -.3, side: .12 }, h: { ...LEAN, aR: -1.5, eR: -.85, yR: .75, turn: .85, spin: .5, side: -.12, shout: .4 }, f: { yR: 1.1, turn: 1.1, spin: .7 } },
  body: { spot: 'belly', long: .28, at: .1, hurt: 9.5, limb: 'hR', w: { aR: .5, eR: -1.6, turn: -.8, spin: -.2, bob: -.26, tL: -.95, kL: 1.25, tR: .3, kR: .95, lean: .3 }, h: { aR: -1.05, eR: -.55, yR: .2, turn: .85, spin: .35, bob: -.27, tL: -1.05, kL: 1.25, tR: .5, kR: .7, lean: .42, nod: -.3 } },
  upper: { spot: 'chin', long: .42, at: .15, hurt: 16, limb: 'hR', w: { aR: .55, eR: -1.7, turn: -.8, spin: -.35, bob: -.34, tL: -1.1, kL: 1.5, tR: -.2, kR: 1.2, lean: .42, nod: -.3 }, h: { aR: -2.95, eR: -.3, sR: .12, turn: .7, spin: .5, bob: .04, up: .28, tL: -.15, kL: .15, tR: -.75, kR: 1.5, lean: -.22, aL: .35, eL: -1.2, nod: -.35, shout: 1, fL: .7 }, f: { up: .34, turn: .9, spin: .9 } },
  elbow: { spot: 'head', long: .28, at: .105, hurt: 10, limb: 'eR', w: { aR: -.9, eR: -2.4, yR: -.9, turn: -.7 }, h: { ...LEAN, aR: -1.5, eR: -2.55, yR: .55, turn: 1, spin: .6, lean: .25, tL: -.95, bob: -.2 } },
  backfist: { spot: 'head', long: .36, at: .16, hurt: 9.5, limb: 'hR', turns: true, w: { aR: -.9, eR: -2, yR: .8, turn: .7, spin: .7 }, h: { aR: 0, sR: -1.5, eR: -.08, turn: -.25, spin: 1.5 - TAU, side: .1, lean: .05, aL: -.5, sL: .7, eL: -1.6 }, f: { spin: -TAU, sR: -1.1, turn: -.7 } },
  palms: { pair: true, spot: 'body', long: .46, at: .16, hurt: 17, limb: 'hR', push: true, w: { aL: .1, aR: .1, eL: -2, eR: -2, sL: .35, sR: -.35, turn: 0, lean: -.12, bob: -.2, tL: -.7, kL: 1.1, tR: .1, kR: .9, gL: .15, gR: .15 }, h: { ...LEAN, aL: -1.56, aR: -1.56, eL: -.05, eR: -.05, sL: -.06, sR: .06, turn: 0, lean: .36, tL: -1, kL: 1.05, tR: .8, bob: -.27, gL: 0, gR: 0, shout: 1 } },
  hammer: { pair: true, spot: 'head', long: .5, at: .19, hurt: 18, limb: 'hR', w: { aL: -3, aR: -3, eL: -.7, eR: -.7, sL: -.12, sR: .12, turn: 0, lean: -.38, bob: .02, up: .3, tL: -.4, kL: 1.2, tR: .1, kR: 1.3, shout: .5 }, h: { aL: -.8, aR: -.8, eL: -.1, eR: -.1, sL: -.1, sR: .1, turn: 0, lean: .75, bob: -.32, tL: -1.05, kL: 1.35, tR: .35, kR: 1, shout: 1 } },
  straight: { spot: 'body', long: .48, at: .17, hurt: 16, limb: 'hR', w: { aR: .55, eR: -1.9, sR: -.3, turn: -1.1, spin: -.55, bob: -.22, tL: -.7, kL: 1, tR: .1, kR: .95, aL: -1.5, eL: -.5, lean: -.05 }, h: { aR: -1.6, sR: .06, eR: 0, turn: 1, spin: .5, lean: .4, tL: -1.05, kL: 1.15, tR: .95, kR: .05, bob: -.31, aL: .7, eL: -1.1, shout: 1, fR: .6 }, f: { turn: 1.1 } },
  gatling: { spot: 'body', long: .82, at: .1, hurt: 23, hits: 6, beat: 'arms', limb: 'hR', w: { aR: .2, eR: -2, aL: .2, eL: -2, turn: 0, bob: -.2 }, h: { ...LEAN, aR: -1.58, eR: -.03, aL: -.35, eL: -2.2, turn: .55, lean: .3, shout: 1, tL: -.95, kL: .95, bob: -.23 } },
  front: { spot: 'body', long: .32, at: .125, hurt: 10, limb: 'fR', w: { tR: -1.6, kR: 2.1, lean: .05, turn: .1, tL: -.05, kL: .2, bob: -.03 }, h: { tR: -1.68, kR: .03, lean: -.32, turn: .35, aR: .35, eR: -1, aL: -1, tL: .1, kL: .15, bob: .01, fR: -.5 } },
  round: { spot: 'head', long: .37, at: .15, hurt: 11, limb: 'fR', w: { tR: -.35, kR: 1.9, oR: -.55, spin: -.2, turn: -.5, tL: 0, kL: .15, bob: 0 }, h: { tR: 0, kR: .05, oR: -1.72, side: -.5, spin: 1.35, turn: -.35, aR: .5, sR: -.6, eR: -.6, aL: -1.1, tL: .05, kL: .15, bob: .02, fR: .8, shout: .5 }, f: { spin: 2.1, kR: .8, oR: -1.35 } },
  side: { spot: 'body', long: .46, at: .18, hurt: 17, limb: 'fR', w: { tR: -1.5, kR: 2.3, oR: -.5, spin: 1.1, side: -.2, turn: -.2, tL: -.1, kL: .3, bob: -.06 }, h: { tR: 0, kR: 0, oR: -1.58, side: -.78, spin: 1.57, turn: -.1, aR: -.2, sR: -.9, eR: -.5, aL: -.9, eL: -1.9, tL: .05, kL: .2, bob: 0, fR: -.35, shout: 1 } },
  low: { spot: 'leg', long: .38, at: .16, hurt: 9.5, limb: 'fR', w: { tL: -1.5, kL: 2.35, tR: -.6, kR: 1.7, bob: -.5, lean: .35, spin: -.9, aL: -.7, eL: -.7 }, h: { tL: -1.5, kL: 2.35, tR: -.25, kR: .05, oR: -1.05, bob: -.52, lean: .3, spin: 1.4, aL: -.6, sL: .8, aR: -.3, sR: -.9, eR: -.3 }, f: { spin: 2.6 } },
  knee: { spot: 'belly', long: .32, at: .12, hurt: 11, limb: 'kR', w: { tR: .7, kR: .9, lean: .25, aL: -1.8, aR: -1.8, eL: -.6, eR: -.6, turn: -.3 }, h: { tR: -2, kR: 2.35, lean: -.12, bob: .05, up: .12, aL: -.55, aR: -.45, eL: -.9, eR: -.9, turn: .35, tL: .12, kL: .08, fR: .8, fL: .5, shout: .5 } },
  heel: { spot: 'head', long: .46, at: .2, hurt: 14, limb: 'fR', turns: true, w: { tR: -.7, kR: 1.6, oR: -.2, spin: .7, turn: .6, bob: -.08 }, h: { tR: .1, kR: .04, oR: -1.68, side: -.6, spin: 1.45 - TAU, turn: -.2, aR: -.1, sR: -1, eR: -.5, aL: -.6, sL: .8, tL: .05, kL: .15, up: .1, fR: -.3, shout: .6 }, f: { spin: .5 - TAU, oR: -1.1, kR: .7 } },
  axe: { spot: 'head', long: .54, at: .23, hurt: 19, limb: 'fR', w: { tR: -2.85, kR: .06, lean: -.3, bob: .05, up: .2, aL: -.4, sL: .9, aR: -.4, sR: -.9, eL: -.6, eR: -.6, tL: .15, kL: .1, fL: .6 }, h: { tR: -.75, kR: .05, lean: .42, bob: -.16, tL: .2, kL: .6, aL: .4, aR: .4, eL: -.5, eR: -.5, shout: 1, fR: -.2 } },
  flip: { spot: 'chin', long: .56, at: .17, hurt: 15, limb: 'fR', turns: true, w: { bob: -.36, tL: -1.3, kL: 1.9, tR: -1, kR: 1.8, lean: .3, aL: .5, aR: .5, eL: -.4, eR: -.4, nod: -.3 }, h: { tR: -1.75, kR: .03, tL: -.6, kL: .7, bob: 0, up: .6, flip: -1.5, lean: -.35, aL: -2.6, aR: -2.6, eL: -.2, eR: -.2, fR: .8, fL: .8, shout: 1 }, f: { flip: 1.2 - TAU, up: .7, tR: -.9, tL: -.8, kL: 1.4, kR: 1.2 }, end: { flip: -TAU } },
  storm: { spot: 'body', long: .84, at: .12, hurt: 23, hits: 6, beat: 'legs', limb: 'fR', w: { tR: -1.4, kR: 2, lean: -.2, up: .2 }, h: { tR: -1.62, kR: .04, tL: -.75, kL: 1.7, lean: -.42, up: .42, aL: -.3, sL: 1, aR: -.3, sR: -1, eL: -.5, eR: -.5, fR: .5, fL: .5, shout: 1 } },
  // Off the ground, against something big. The somersaults go once round before they land.
  skyknee: { spot: 'chin', long: .44, at: .2, hurt: 13, limb: 'kR', w: { tR: .5, kR: 1.5, tL: -.5, kL: 1.3, lean: .3, aL: -.4, sL: .9, aR: -.4, sR: -.9, eL: -.7, eR: -.7, turn: -.3 }, h: { tR: -1.95, kR: 2.3, lean: -.12, aL: .7, aR: .7, sL: .4, sR: -.4, eL: -.9, eR: -.9, turn: .25, tL: .35, kL: .5, fR: .8, fL: .9, shout: .6 } },
  plunge: { spot: 'head', long: .86, at: .42, hurt: 27, limb: 'hR', w: { aR: -3.5, sR: -.25, eR: -1.5, aL: -2.2, sL: .4, eL: -.4, lean: -.5, turn: -.7, tL: -.2, kL: 1.7, tR: .55, kR: 1.7, nod: .3, shout: .5, fL: .6, fR: .6 }, h: { aR: -1.05, sR: .04, eR: -.02, aL: .7, sL: .5, eL: -1, lean: .85, turn: .6, tL: -.6, kL: 1.5, tR: .5, kR: .7, nod: -.4, shout: 1, fL: .6, fR: .7 } },
  drop: { spot: 'head', long: .8, at: .4, hurt: 25, limb: 'eR', w: { aR: -2.9, eR: -2.2, aL: -1.2, sL: .8, eL: -.6, lean: -.35, turn: -.6, tL: -1.1, kL: 1.8, tR: .3, kR: 1.7, shout: .4 }, h: { aR: -1.15, eR: -2.5, sR: .1, aL: .5, sL: .8, eL: -.7, lean: .8, turn: .7, tL: -.9, kL: 1.7, tR: .5, kR: 1.1, nod: -.3, shout: 1 } },
  cannon: { spot: 'body', long: .74, at: .34, hurt: 23, limb: 'fR', w: { tL: -2.2, tR: -2.2, kL: 2.4, kR: 2.4, lean: .35, aL: -.8, aR: -.8, sL: .6, sR: -.6, eL: -1, eR: -1, turn: 0, flip: -.3 }, h: { tL: -.72, tR: -.72, kL: .03, kR: .03, lean: -.1, flip: -.85, aL: -.3, aR: -.3, sL: 1.2, sR: -1.2, eL: -.3, eR: -.3, turn: 0, fL: -.4, fR: -.4, shout: 1, nod: .3 }, f: { tL: -1.1, tR: -1.1, kL: 1, kR: 1, flip: -.5 } },
  stomp: { spot: 'head', long: .86, at: .44, hurt: 27, limb: 'fR', w: { tR: -1.9, kR: 2.3, tL: -1.3, kL: 2.1, lean: .2, aL: -2.6, aR: -2.6, sL: .5, sR: -.5, eL: -.3, eR: -.3, turn: 0, shout: .5 }, h: { tR: -.32, kR: .03, tL: -1.6, kL: 2.3, lean: .1, aL: -2.2, aR: -2.2, sL: 1, sR: -1, eL: -.3, eR: -.3, turn: 0, nod: .4, fR: -.5, shout: 1 } },
  wheel: { spot: 'head', long: .9, at: .46, hurt: 28, limb: 'fR', w: { flip: 1.7, tL: -2, tR: -2, kL: 2.3, kR: 2.3, lean: .55, aL: -.9, aR: -.9, eL: -1.8, eR: -1.8, turn: 0, nod: .4 }, h: { flip: TAU, tR: -1.02, kR: .03, tL: .1, kL: .9, lean: .3, aL: .4, sL: .8, aR: .4, sR: -.8, eL: -.5, eR: -.5, turn: 0, fR: -.3, shout: 1 }, end: { flip: TAU } },
  meteor: { pair: true, spot: 'head', long: .92, at: .46, hurt: 30, limb: 'hR', w: { flip: 1.9, aL: -2.9, aR: -2.9, sL: -.1, sR: .1, eL: -.8, eR: -.8, tL: -1.9, tR: -1.9, kL: 2.2, kR: 2.2, lean: .3, turn: 0 }, h: { flip: TAU, aL: -1, aR: -1, eL: -.08, eR: -.08, sL: -.1, sR: .1, lean: .8, tL: -.5, kL: 1.5, tR: .3, kR: 1.3, turn: 0, nod: -.4, shout: 1 }, end: { flip: TAU } },
  mind: { spot: 'body', long: .36, at: .14, hurt: 7.5, limb: 'hR', w: { aR: -.9, sR: -.7, eR: -1.7, turn: -.6, gR: 0, gL: 0 }, h: { aR: -1.56, eR: -.03, turn: .5, lean: .12, aL: -.3, sL: .5, eL: -.9, gR: 0, gL: 0, bob: -.04 } },
  fling: { pair: true, spot: 'body', long: .56, at: .22, hurt: 15, limb: 'hR', w: { aL: -.6, aR: -.6, sL: 1.2, sR: -1.2, eL: -1.4, eR: -1.4, turn: 0, lean: -.25, gL: 0, gR: 0 }, h: { aL: -1.65, aR: -1.65, sL: .25, sR: -.25, eL: -.08, eR: -.08, turn: 0, lean: .26, bob: -.12, gL: 0, gR: 0, shout: 1 } },
  raise: { pair: true, spot: 'chin', long: .56, at: .22, hurt: 14, limb: 'hR', w: { aL: -.3, aR: -.3, eL: -.9, eR: -.9, turn: 0, bob: -.26, tL: -.9, kL: 1.3, tR: .2, kR: 1.2, lean: .3, gL: 0, gR: 0 }, h: { aL: -2.8, aR: -2.8, sL: .4, sR: -.4, eL: -.2, eR: -.2, turn: 0, lean: -.18, bob: .02, gL: 0, gR: 0, shout: 1, nod: -.3 } }
};
// The poses above are drawn by eye. This turns each so that the hand or foot lands straight ahead: an arm half from the body and half from
// the shoulder, a leg and a spinning blow from the body alone. The pose after it follows along.
function aim(b, h, f) {
  const o = { set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } }, off = () => { limb(h, b.limb, o); const c = Math.cos(h.spin), s = Math.sin(h.spin); return Math.atan2(o.x * c + o.z * s, o.z * c - o.x * s); }, spin = a => { h.spin += a; f.spin += a; };
  if (b.limb[0] !== 'f' && b.limb[0] !== 'k' && !b.turns) { spin(-clamp(off() * .5, -.6, .6)); for (let i = 0; i < 8; i++) { const a = off(), was = h[23]; h[23] += .01; const g = (off() - a) / .01; h[23] = clamp(was - clamp(a / (Math.abs(g) < .15 ? .15 : g), -.3, .3), -1.2, 1.2); f[23] = clamp(f[23] + h[23] - was, -1.3, 1.3); } }
  spin(-off());
}
for (const b of Object.values(BLOWS)) { const w = pose(b.w), hs = { ...b.h }, h = pose(hs), f = pose({ ...hs, ...b.f }), e = pose(b.end || (b.turns && b.f?.spin < -3 ? { spin: -TAU } : {})); b.R = [w, h, f, e]; if (!b.beat && !b.pair) aim(b, h, f); b.L = b.R.map(mirror); }

/* ---------- the strings ---------- */
// blow, then options: '<' the left side, 'away' 'up' 'down' where it sends them, '*' hits all round you, '~' shakes the ground.
const S = s => { const [n, ...o] = s.split(' '), way = o.find(q => q === 'away' || q === 'up' || q === 'down') || ''; return { blow: n, left: o.includes('<'), way, all: o.includes('*'), quake: o.includes('~') ? 5 : 0 }; };
// moves: string -> blow. named: string -> what its last blow is called. pace and force: how quick and how hard next to the figures above.
const build = ({ moves, named, pace = 1, force = 1, stop, all, far }) => { const o = {}; for (const [k, v] of Object.entries(moves)) { const m = S(v), b = BLOWS[m.blow], end = !!named[k]; o[k] = { ...m, all: m.all || !!all, far, long: b.long * pace, at: b.at * pace, hurt: b.hurt * force * (end ? 1.05 : 1), hits: b.hits || 1, end, name: named[k] || '', stop, force: m.blow === 'side' || m.blow === 'palms' ? 1.25 : 1 }; } return o; };
const run = (c, n, a, b) => Object.fromEntries(Array.from({ length: n }, (_, i) => [c.repeat(i + 1), i % 2 ? b : a]));
export const KATA = {
  street: build({ force: .9, moves: { P: 'jab <', PP: 'cross', PPP: 'hook <', PPPP: 'straight away', PPPK: 'side away', PPK: 'round', PPKK: 'flip up', PPKP: 'hammer down ~', PK: 'knee', PKP: 'upper up', PKK: 'round <', PKKK: 'heel away *', K: 'front', KK: 'round', KKK: 'heel <', KKKK: 'axe down ~', KKP: 'body', KKPP: 'palms away', KP: 'elbow', KPP: 'backfist <', KPPP: 'gatling away', KPK: 'storm up' },
    named: { PPPP: 'Straight Shot', PPPK: 'Wall Breaker', PPKK: 'Rising Moon', PPKP: 'Meteor Fist', PKP: 'Skylift', PKKK: 'Cyclone Heel', KKKK: 'Falling Star', KKPP: 'Thunder Palm', KPPP: 'Gatling Rush', KPK: 'Storm Kicks' } }),
  cyclone: build({ all: true, force: .92, moves: { P: 'backfist', PP: 'backfist <', PPP: 'heel away', PPK: 'storm up', PK: 'low', PKK: 'flip up', PKP: 'hammer down ~', K: 'round', KK: 'heel <', KKK: 'heel away', KKP: 'palms away', KP: 'backfist', KPK: 'low <', KPKK: 'axe down ~', KPP: 'gatling away' },
    named: { PPP: 'Whirlwind', PPK: 'Rotor', PKK: 'Updraft', PKP: 'Eye of the Storm', KKK: 'Tornado', KKP: 'Shockfront', KPKK: 'Downburst', KPP: 'Hailstorm' } }),
  flurry: (() => { const p = { long: .125, at: .05, hurt: 3.8, stop: .012 }, k = { long: .15, at: .06, hurt: 4.6, stop: .012 }, o = {}, e = build({ moves: { a: 'straight away', b: 'flip up', c: 'side away', d: 'gatling away', e: 'storm up' }, named: { a: 'Final Word', b: 'Swallow Kick', c: 'Rapid Fire', d: 'Hundred Fists', e: 'Hundred Kicks' } });
    const q = build({ moves: { ...run('P', 8, 'jab <', 'cross'), ...run('K', 6, 'front', 'round <') }, named: {} }); for (const s in q) o[s] = { ...q[s], ...(s[0] === 'P' ? p : k), snap: true };
    o['P'.repeat(9)] = e.a; o['K'.repeat(7)] = e.c; for (let i = 1; i < 9; i++) o['P'.repeat(i) + 'K'] = i > 4 ? e.e : e.b; for (let i = 1; i < 7; i++) o['K'.repeat(i) + 'P'] = i > 3 ? e.d : { ...e.b, ...build({ moves: { x: 'upper up' }, named: { x: 'Quick Lift' } }).x }; return o; })(),
  titan: build({ pace: 1.55, force: 1.5, stop: .08, moves: { P: 'hook', PP: 'hook <', PPP: 'hammer away ~', PPK: 'side away', PK: 'knee', PKP: 'upper up', PKK: 'axe down ~', K: 'knee', KK: 'side <', KKK: 'axe down ~', KKP: 'palms away', KP: 'elbow', KPP: 'palms away', KPK: 'heel away *' },
    named: { PPP: 'Earthshaker', PPK: 'Battering Ram', PKP: 'Volcano', PKK: 'Rockfall', KKK: 'Guillotine', KKP: 'Landslide', KPP: 'Cannon', KPK: 'Wrecking Ball' } }),
  mind: build({ far: 15, moves: { P: 'mind', PP: 'mind <', PPP: 'mind', PPPP: 'fling away', PPPK: 'raise up', PPK: 'heel away', PK: 'round', PKP: 'raise up', PKK: 'axe down', K: 'round', KK: 'heel <', KKK: 'flip up', KKP: 'fling away', KP: 'mind', KPK: 'axe down', KPP: 'fling away' }, force: .82,
    named: { PPPP: 'Push', PPPK: 'Levitate', PPK: 'Unseen Heel', PKP: 'Gravity Well', PKK: 'Crush', KKK: 'Undertow', KKP: 'Repulse', KPK: 'Dead Weight', KPP: 'Mind Blast' } })
};
// Against something big every blow leaps to where it hurts (js/giant.js). high: how far up its body, from 0 to 1. over: metres above that before it
// comes down on it. side: how far round it you go on the way. The same strings whatever your style, which only makes them quicker or harder.
export const GIANT = (() => {
  const o = build({ force: 1.15, moves: { P: 'cross', PP: 'hook <', PPP: 'plunge down ~', PPK: 'cannon away', PK: 'skyknee', PKP: 'meteor down ~', PKK: 'wheel down ~', K: 'front', KK: 'skyknee <', KKK: 'heel away', KKP: 'gatling away', KP: 'upper', KPP: 'drop down ~', KPK: 'stomp down ~' },
    named: { PPP: 'Skyfall', PPK: 'Twin Cannon', PKP: 'Dawn Hammer', PKK: 'Guillotine Wheel', KKK: 'Halo Kick', KKP: 'Thousand Stones', KPP: 'Falling Anvil', KPK: 'Comet Heel' } });
  const to = { P: [.64], PP: [.76, .6], PPP: [.96, .2, 2.2], PPK: [.6], PK: [.74], PKP: [.96, 0, 2.7], PKK: [.96, -.3, 2.5], K: [.48], KK: [.7, -.5], KKK: [.9, 1.1], KKP: [.82], KP: [.78, .3], KPP: [.95, -.4, 2], KPK: [.98, .3, 3.2] };
  for (const k in o) { const [high, side = 0, over = 0] = to[k], c = o[k]; Object.assign(c, { high, side, over, giant: true }); if (!c.end) { c.at = Math.max(c.at, .17); c.long = Math.max(c.long, .4); } else if (!over) { c.at = Math.max(c.at, .3); c.long = Math.max(c.long, c.hits > 1 ? 1.15 : .7); } } return o;
})();
// Out of thin air: what follows when you vanish and come out in front of them. And the burst at arm's length that ends a string with a blast.
export const VANISH = { P: { ...S('hammer down'), long: .34, at: .13, hurt: 13, hits: 1, end: true, name: 'Vanish' }, K: { ...S('round away'), long: .34, at: .13, hurt: 13, hits: 1, end: true, name: 'Vanish', force: 1.2 } };
export const BURST = { ...S('palms away'), long: .56, at: .2, hurt: 26, hits: 1, end: true, name: 'Point Blank', force: 1.6, burst: true };
export const next = (style, was, key) => { const m = style === 'giant' ? GIANT : KATA[style]; return m[was + key] ? was + key : key; };
export const strings = style => Object.entries(style === 'giant' ? GIANT : KATA[style]).filter(([, m]) => m.end).map(([k, m]) => [k, m.name]);

// How far in front of you the hand or foot is when it lands: that is how close you have to stand.
{ const o = { set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } }; for (const b of Object.values(BLOWS)) { const h = b.R[1]; limb(h, b.limb, o); b.reach = Math.max(.42, Math.cos(h.spin) * o.z - Math.sin(h.spin) * o.x); } }

const out3 = x => 1 - (1 - x) ** 3, in2 = x => x * x, flat = x => x * x * (3 - 2 * x), root = { spin: 0, flip: 0, up: 0 }, over = x => 1 + 2.1 * (x - 1) ** 3 + 1.1 * (x - 1) ** 2;
// A blow comes out of the ground: the legs and hips go first, then the chest, then the shoulder, and the elbow or the knee snaps out last.
// When each joint sets off and gets there, between drawn back and landing (0 to 1). On the way back the arm comes home first and the feet last.
const HIP = [0, .72], CHEST = [.1, .84], HEAD = [.3, 1], IDLE = [.06, .86], SHOULDER = [.26, .97], ELBOW = [.44, 1], THIGH = [.12, .92], KNEE = [.46, 1], order = foot => { const l = Array(26).fill(HEAD); for (const i of [6, 7, 14, 18, 10, 8, 9, 15, 19]) l[i] = HIP; l[11] = l[12] = l[13] = CHEST; for (const i of [0, 1, 2, 22]) l[i] = IDLE; for (const i of foot ? [8, 15] : [3, 4, 23]) l[i] = foot ? THIGH : SHOULDER; l[foot ? 9 : 5] = foot ? KNEE : ELBOW; if (foot) for (const i of [3, 4, 5, 23]) l[i] = IDLE; return l; }, swap = l => { const o = [...l]; for (const [a, b] of PAIRS) { o[a] = l[b]; o[b] = l[a]; } return o; };
const ARMS = order(false), LEGS = order(true), WAYS = { h: [ARMS, swap(ARMS)], e: [ARMS, swap(ARMS)], f: [LEGS, swap(LEGS)], k: [LEGS, swap(LEGS)] }, TWO = /^(palms|hammer|fling|raise|gatling|meteor)$/;
const part = (u, [a, b]) => clamp((u - a) / (b - a), 0, 1);
// Writes the pose at this moment of a blow into q. Returns how the whole body turns, tumbles and rises.
// from: the pose you come out of, with its spin, if you were not simply standing ready.
// whirl: a blow out of a full turn is round just before it lands and stays there for a moment, or it would sweep past.
export function strike(q, m, t, from) {
  const b = BLOWS[m.blow], [w, h, f, e] = m.left ? b.L : b.R, guard = from || (m.left ? GUARD_L : GUARD), back = m.at * .56, end = m.at + (m.long - m.at) * (m.hits > 1 ? .86 : .46), way = WAYS[b.limb[0]][m.left ? 1 : 0], both = TWO.test(m.blow), whirl = Math.abs(h.spin - w.spin) > 2.5, turn = (a, c, u) => { root.spin = lerp(a.spin || 0, c.spin, u); root.flip = lerp(a.flip || 0, c.flip, u); root.up = lerp(a.up || 0, c.up, u); };
  if (m.snap) { const home = m.left ? GUARD_L : GUARD, go = t < m.at, u = go ? t / m.at : clamp((t - m.at) / (m.long - m.at) * 1.1 - .1, 0, 1); for (let i = 0; i < 26; i++) q[i] = go ? lerp(guard[i], h[i], in2(part(u, way[i]))) : lerp(h[i], home[i], flat(u) * .6); turn(go ? guard : h, go ? h : home, go ? in2(u) : flat(u) * .6); }
  else if (t < back) { const u = t / back; for (let i = 0; i < 26; i++) q[i] = lerp(guard[i], w[i], out3(part(u, [way[i][0] * .4, 1]))); turn(guard, w, out3(u)); }
  else if (t < m.at) { const u = (t - back) / (m.at - back); for (let i = 0; i < 26; i++) { const l = both && way[i] === IDLE ? SHOULDER : way[i], k = part(u, l); q[i] = lerp(w[i], h[i], l === HIP || l === CHEST ? flat(k) : k ** 1.7); } turn(w, h, whirl ? Math.sin(part(u, [0, .88]) * Math.PI / 2) : flat(part(u, HIP)) * .55 + in2(part(u, [0, 1])) * .45); }
  else if (t < end) { const u = out3((t - m.at) / (end - m.at)); for (let i = 0; i < 26; i++) q[i] = lerp(h[i], f[i], u); turn(h, f, whirl ? in2((t - m.at) / (end - m.at)) : u); }
  else { const u = clamp((t - end) / Math.max(.05, m.long - end), 0, 1); for (let i = 0; i < 26; i++) { const l = way[i], k = l === HIP ? flat(part(u, [.16, 1])) : l === CHEST ? flat(part(u, [.04, .92])) : l === ELBOW || l === KNEE ? over(part(u, [0, .78])) : over(part(u, [.05, .95])); q[i] = lerp(f[i], e[i], k); } turn(f, e, flat(u)); }
  if (t >= m.at && !b.beat) { // it meets something hard: the elbow or knee gives, the shoulder rolls on, and it trembles out
    const s = t - m.at, k = Math.exp(-s * 17), r = k * Math.sin(s * 40), l = m.left, g = m.end ? 1.35 : 1, c = l ? -1 : 1; if (b.limb[0] === 'f' || b.limb[0] === 'k') { q[l ? 7 : 9] += .3 * g * Math.abs(r); q[11] -= .07 * r * g; q[13] += .06 * r * c * g; } else { q[l ? 2 : 5] -= .34 * g * Math.abs(r); if (both) q[l ? 5 : 2] -= .34 * g * Math.abs(r); q[12] += .12 * r * c * g; q[11] += .06 * r * g; q[16] += .1 * r; } q[10] -= .018 * r * g;
  }
  if (b.beat && t >= m.at && t < end) { // pistons
    const n = (t - m.at) / (end - m.at) * (m.hits - 1), s = Math.cos(n * Math.PI), k = .5 + .5 * s, L = m.left ? 1 - k : k; if (b.beat === 'arms') { q[3] = lerp(-.3, -1.58, L); q[5] = lerp(-2.2, -.03, L); q[0] = lerp(-1.58, -.3, L); q[2] = lerp(-.03, -2.2, L); q[12] = lerp(-.6, .6, L); q[4] = -.1 + .16 * Math.sin(n * 2.1); q[1] = .1 + .16 * Math.sin(n * 1.7); } else { q[8] = lerp(-.8, -1.66, L); q[9] = lerp(1.8, .03, L); q[6] = lerp(-1.66, -.8, L); q[7] = lerp(.03, 1.8, L); q[15] = -.12 * Math.sin(n * 1.9); q[14] = .12 * Math.sin(n * 2.3); root.spin += .25 * s; }
  }
  return root;
}
// Standing ready, never quite still.
export function ready(q, t, low = 0) { for (let i = 0; i < 26; i++) q[i] = GUARD[i]; const s = Math.sin(t * 5.2), c = Math.cos(t * 5.2); q[10] += s * .016 - low; q[7] += -s * .05 + low * 2.4; q[9] += -s * .05 + low * 2.4; q[6] -= low * 1.4; q[8] -= low; q[0] += c * .05; q[3] -= c * .04; q[12] += c * .03; }

/* ---------- where a hand or a foot is ---------- */
// The same turns as in the vertex shader, for one point: h hand, e elbow, f foot, k knee, then the side. in: a little nearer to the body.
export function limb(q, id, o, inner = 0) {
  const l = id[1] === 'L', s = l ? 1 : -1, part = id[0]; let x, y, z; const rx = (a, py) => { const c = Math.cos(a), n = Math.sin(a), Y = y - py; y = Y * c - z * n + py; z = Y * n + z * c; }, rz = (a, px, py) => { const c = Math.cos(a), n = Math.sin(a), X = x - px, Y = y - py; x = X * c - Y * n + px; y = X * n + Y * c + py; }, ry = a => { const c = Math.cos(a), n = Math.sin(a), X = x; x = X * c + z * n; z = z * c - X * n; };
  if (part === 'h' || part === 'e') { x = s * .236; z = 0; y = part === 'h' ? .8 + inner * .24 : 1.14 + inner * .2; if (part === 'h') rx(q[l ? 2 : 5], 1.14); rx(q[l ? 0 : 3], 1.42); rz(q[l ? 1 : 4], s * .2, 1.42); x -= s * .2; ry(q[l ? 22 : 23]); x += s * .2; ry(clamp((q[0] - q[3]) * .14, -.24, .24) + q[12]); rx(q[11], .92); rz(q[13], 0, .92); }
  else { x = s * .1; z = part === 'f' ? .06 : .05; y = part === 'f' ? .06 + inner * .3 : .5 + inner * .25; if (part === 'f') rx(q[l ? 7 : 9], .5); rx(q[l ? 6 : 8], .92); rz(q[l ? 14 : 15], s * .1, .92); }
  y += q[10]; return o.set(x, y, z);
}
