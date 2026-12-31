// How people go down when they are beaten: on their knees and then on their face, spun right round, folded up, over backwards, or skidding
// along the ground after a great blow, with one last try to get up. And how the monsters fall: see topple() below.
import { clamp, lerp } from './core.js';
import { limb, mirror, pose } from './kata.js';

const LIE = { aL: -2.5, sL: .55, eL: -.75, aR: .1, sR: -.5, eR: -.35, tL: .05, kL: .5, tR: .02, kR: .12, look: .8, oL: .14, oR: -.1 }; // on the face
const FLAT = { aL: -2.2, sL: .9, eL: -.6, aR: -.15, sR: -.85, eR: -.35, tL: -.5, kL: 1, tR: -.03, kR: .12, look: -.6, oL: .2, oR: -.16 }; // on the back
const KNEEL = { aL: -.08, sL: .16, eL: -.3, aR: -.05, sR: -.16, eR: -.25, tL: -.12, kL: 1.62, tR: .02, kR: 1.6, lean: .24, nod: .55, fL: .7, fR: .7 };
// Each moment: seconds, the pose, and how the whole body stands. tilt: forwards, or back below nought. roll: to the left. spin: round.
// high: how far the point it falls over is below the middle of the body, .95 for the feet and .45 for the knees. fast: gravity does it.
const K = (t, p, o = {}) => ({ t, q: pose(p, {}), tilt: 0, roll: 0, spin: 0, high: .95, fast: false, ...o });
const JOLT = { lean: -.16, nod: -.3, aL: -.5, sL: .4, eL: -.8, aR: -.4, sR: -.4, eR: -.8, tL: -.35, kL: .5, tR: .15, kR: .5 };
export const FALLS = {
  knees: { ahead: 1, keys: [K(0, JOLT), K(.3, { lean: .5, nod: .45, aL: -.55, sL: -.1, eL: -1.6, aR: -.7, sR: .12, eR: -1.6, tL: -.75, kL: 1.3, tR: -.3, kR: 1.2 }), K(.62, KNEEL, { high: .45, fast: true }), K(1.2, { ...KNEEL, lean: .04, nod: -.1, look: .25, side: .07 }, { high: .45 }), K(1.75, LIE, { tilt: 1.5, high: .45, fast: true }), K(1.9, { ...LIE, kL: .75, kR: .35, aL: -2.35 }, { tilt: 1.5, high: .45 }), K(2.2, LIE, { tilt: 1.5, high: .45 })] },
  whirl: { ahead: 1, keys: [K(0, { ...JOLT, side: .3, look: 1 }), K(.42, { lean: .1, side: -.2, aL: -.7, sL: 1.3, eL: -.3, aR: -.5, sR: -1.3, eR: -.3, tL: -.1, kL: .5, tR: -.7, kR: 1.2, look: -.6 }, { spin: 3.4, tilt: .08 }), K(.72, { lean: .3, aL: -1.2, sL: .8, eL: -.5, aR: -.9, sR: -.9, eR: -.6, tL: -.6, kL: 1.3, tR: .2, kR: 1.1, nod: .3 }, { spin: 5.7, tilt: .35, high: .8 }), K(1.05, { ...LIE, aR: -2, sR: -.7 }, { spin: 6.28, tilt: 1.5, high: .8, fast: true }), K(1.2, { ...LIE, kL: .9, kR: .5, aR: -1.8, sR: -.8 }, { spin: 6.28, tilt: 1.5, high: .8 }), K(1.5, { ...LIE, aR: -1.9, sR: -.8 }, { spin: 6.28, tilt: 1.5, high: .8 })] },
  fold: { ahead: 0, keys: [K(0, JOLT), K(.25, { lean: .15, nod: .5, aL: .1, sL: .15, eL: -.2, aR: .1, sR: -.15, eR: -.2, tL: -.4, kL: .9, tR: -.2, kR: .9, look: .2 }), K(.6, { lean: .4, nod: .7, aL: -.3, sL: .2, eL: -.3, aR: -.2, sR: -.2, eR: -.3, tL: -1.5, kL: 2.35, tR: -1.2, kR: 2.3, side: .12 }, { high: .3, fast: true }), K(.98, { lean: .35, nod: .4, aL: -1.5, sL: .1, eL: -.7, aR: -.9, sR: .1, eR: -.9, tL: -1.1, kL: 1.7, tR: -.7, kR: 1.4 }, { roll: 1.45, high: .3, fast: true }), K(1.3, { lean: .28, nod: .3, aL: -1.6, sL: .1, eL: -.5, aR: -1, sR: .15, eR: -.8, tL: -.9, kL: 1.5, tR: -.55, kR: 1.2 }, { roll: 1.45, high: .3 })] },
  back: { ahead: -1, keys: [K(0, JOLT), K(.24, { lean: -.2, aL: -2.3, sL: .6, eL: -.4, aR: .7, sR: -.6, eR: -.5, tL: -.8, kL: .5, tR: .45, kR: .5, nod: .2 }, { tilt: -.1 }), K(.5, { lean: -.05, aL: .6, sL: .8, eL: -.5, aR: -2.4, sR: -.6, eR: -.4, tL: .5, kL: .6, tR: -.85, kR: .5, nod: .3 }, { tilt: -.22 }), K(.92, { ...FLAT, aL: -1.9, aR: -1.7, tL: -1, kL: .9, tR: -.75, kR: .7, nod: .5 }, { tilt: -1.5, fast: true }), K(1.1, { ...FLAT, tL: -.7, kL: 1, tR: -.2, kR: .3, nod: -.1, lean: .08 }, { tilt: -1.5 }), K(1.45, FLAT, { tilt: -1.5 })] },
  sit: { ahead: -1, keys: [K(0, JOLT), K(.5, { lean: .1, nod: .4, aL: .7, sL: .35, eL: -.2, aR: .7, sR: -.35, eR: -.2, tL: -1.45, kL: .75, tR: -1.35, kR: .5 }, { tilt: -.2, high: .4, fast: true }), K(1.15, { lean: .3, nod: .7, aL: .1, sL: .2, eL: -.4, aR: .2, sR: -.25, eR: -.4, tL: -1.5, kL: .7, tR: -1.4, kR: .4, side: .1 }, { tilt: -.12, high: .2 }), K(1.6, { ...FLAT, tL: -.35, kL: .7 }, { tilt: -1.5, high: .2, fast: true }), K(1.9, { ...FLAT, aR: -.6, eR: -1.4, tL: -.4, kL: .85 }, { tilt: -1.5, high: .2 })] },
  // Those who come down out of the air lie already.
  skid: { ahead: 0, lies: true, keys: [K(0, { ...FLAT, aL: -2.7, aR: -2.4, tL: -.9, kL: .7, tR: -.7, kR: .5 }, { tilt: -1.5 }), K(.45, { ...FLAT, aL: -2.6, aR: -2.3, tL: -.3, kL: .5 }, { tilt: -1.5 }), K(1, { lean: .55, nod: .5, aL: .75, sL: .4, eL: -1.5, aR: .7, sR: -.4, eR: -1.5, tL: -.8, kL: 1.5, tR: -.1, kR: .2 }, { tilt: -1.5 }), K(1.4, { ...FLAT, nod: -.1 }, { tilt: -1.5, fast: true }), K(1.7, FLAT, { tilt: -1.5 })] },
  plough: { ahead: 0, lies: true, keys: [K(0, { ...LIE, aR: -2.6, sR: -.5, kL: 1, kR: .8 }, { tilt: 1.5 }), K(.45, { ...LIE, aR: -2.4, sR: -.5 }, { tilt: 1.5 }), K(1.05, { lean: -.5, nod: .4, aL: -1.35, sL: .3, eL: -.9, aR: -1.2, sR: -.3, eR: -1, tL: -.05, kL: .3, tR: -.6, kR: 1.3 }, { tilt: 1.42 }), K(1.4, { ...LIE, aR: -1.7, sR: -.7 }, { tilt: 1.5, fast: true }), K(1.7, { ...LIE, aR: -1.6, sR: -.75 }, { tilt: 1.5 })] }
};
for (const f of Object.values(FALLS)) for (const k of f.keys) k.r = mirror(k.q);
export const long = f => FALLS[f.kind].keys.at(-1).t;

const at = { set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } }, TIPS = ['hL', 'hR', 'eL', 'eR', 'fL', 'fR', 'kL', 'kR'], BODY = [[0, .9, .13], [0, .9, -.14], [.15, .92, 0], [-.15, .92, 0], [0, 1.32, .14], [0, 1.32, -.13], [.21, 1.42, 0], [-.21, 1.42, 0], [0, 1.66, .1], [0, 1.66, -.1]];
// How far the body has to go up or down so that the lowest part of it just touches the ground.
export function rest(q, tilt, roll) {
  let low = 9; const c = Math.cos(tilt), s = Math.sin(tilt), C = Math.cos(roll), S = Math.sin(roll), see = (x, y, z, r) => { const Y = x * S + (y - .95) * C; low = Math.min(low, .95 + Y * c - z * s - r); }; for (const id of TIPS) { limb(q, id, at); see(at.x, at.y, at.z, id[0] === 'f' ? .06 : .05); }
  const l = Math.cos(q[11]), n = Math.sin(q[11]), a = Math.cos(q[13]), b = Math.sin(q[13]); for (const [x, y, z] of BODY) { const Y = y > 1 ? (y - .92) * l - z * n : y - .92, Z = y > 1 ? (y - .92) * n + z * l : z; see(x * a - Y * b, .92 + x * b + Y * a + q[10], Z, 0); } return -low;
}
// Which way somebody goes down. front: 1 if the blow pushes them forwards, -1 back. lies: they have come down on the ground already.
// room(ahead): is there space to fall that way?
export function fallen(front, lies, room = () => true) { const l = lies ? [front > .3 ? 'plough' : 'skid'] : front > .3 ? ['knees', 'whirl', 'knees'] : ['back', 'sit', 'knees', 'whirl', 'fold']; const ok = l.filter(k => !FALLS[k].ahead || room(FALLS[k].ahead)), kind = (ok.length ? ok : ['fold'])[Math.random() * (ok.length || 1) | 0]; return { kind, side: Math.random() < .5 ? 1 : -1, t: 0 }; }
const root = { tilt: 0, spin: 0, roll: 0, up: 0, go: 0, aside: 0 };
// The pose at this moment, into q. Returns how the body stands: up, and how far it has gone forwards and to the left of where the feet were.
export function act(q, f, t) {
  const l = FALLS[f.kind].keys; let i = 0; while (i < l.length - 2 && t >= l[i + 1].t) i++; const a = l[i], b = l[i + 1], u = clamp((t - a.t) / (b.t - a.t), 0, 1), e = b.fast ? u ** 2.1 : u * u * (3 - 2 * u), A = f.side > 0 ? a.q : a.r, B = f.side > 0 ? b.q : b.r; for (let n = 0; n < 26; n++) q[n] = lerp(A[n], B[n], e);
  root.tilt = lerp(a.tilt, b.tilt, e); root.roll = lerp(a.roll, b.roll, e) * f.side; root.spin = lerp(a.spin, b.spin, e) * f.side; const h = lerp(a.high, b.high, e); root.go = FALLS[f.kind].lies ? 0 : h * Math.sin(root.tilt); root.aside = -h * Math.sin(root.roll); root.up = rest(q, root.tilt, root.roll); q[24] = .8; q[25] = t < .5 ? .7 : .15; q[27] = clamp(t * 3, 0, 1) * .95; return root;
}
// The moments something hits the ground, for the dust and the thud: seconds since the start.
export const thud = f => FALLS[f.kind].lies ? .02 : FALLS[f.kind].keys.filter(k => k.fast).at(-1).t;

/* ---------- monsters ---------- */
// The tall ones reel, go down on a knee and then come over like a tree. The low ones roll on their side or their back.
// long: seconds until they hit the ground. lie: how long they lie there. thick: how much of them is under the middle when they do.
const BEAST = { colossus: { long: 2.5, lie: 1.1, thick: .4, sag: .62 }, elder: { long: 1.75, lie: .9, thick: .32, sag: .5 }, warden: { long: 1.5, lie: .8, thick: .3, sag: .5 }, stalker: { long: 1.15, lie: .6, thick: .2, sag: .5 }, ram: { long: .85, lie: .7, thick: .5, sag: .3, low: 1.35 }, skitter: { long: .5, lie: .7, thick: .3, sag: .15, low: 2.85 }, spitter: { long: .7, lie: .6, thick: .3, sag: .4, low: 1.4 }, mite: { long: .3, lie: .4, thick: .25, sag: .1, low: 2.9 }, brood: { long: .95, lie: 0, thick: 0, sag: .3, low: 0, swell: 1 }, blade: { long: 1.13, lie: 0.7, thick: 0, sag: 0, low: 0, own: true }, gunner: { long: 0.87, lie: 0.8, thick: 0, sag: 0, low: 0, own: true }, hulk: { long: 0.95, lie: 1, thick: .6, sag: 0, low: 0, own: true }, turret: { long: 0.5, lie: 0.7, thick: 0, sag: 0, low: 0, own: true }, cannon: { long: 0.5, lie: 0.7, thick: 0, sag: 0, low: 0, own: true } }; // own: a machine falls by a movement of its own
export const GONE = .75; // seconds in which what is left of one goes up in sparks
export const beastly = kind => BEAST[kind] || BEAST.skitter;
export const span = kind => { const b = beastly(kind); return b.long + b.lie + GONE; };
// t: since it was beaten. way: 1 forwards, -1 back. Returns tip and roll of the whole body, sag for the legs, whether it still stands, and how much is left of it.
const sum = { tip: 0, roll: 0, sag: 0, stand: true, lift: 0, left: 1, swell: 0, shake: 0 };
export function topple(kind, t, way, side) {
  const b = beastly(kind), u = t / b.long, last = clamp((t - b.long - b.lie) / GONE, 0, 1), fall = clamp((u - .56) / .44, 0, 1), f = fall ** 2.4, bump = u > 1 ? Math.exp(-(t - b.long) * 9) * Math.sin((t - b.long) * 22) * .05 : 0; sum.left = 1 - last; sum.shake = u < .56 ? Math.sin(t * 31) * .02 : 0; sum.swell = 0;
  if (b.own) { sum.tip = sum.roll = sum.sag = sum.lift = 0; sum.stand = false; }
  else if (b.low === undefined) { const reel = Math.sin(clamp(u / .3, 0, 1) * Math.PI) * .2, kneel = clamp((u - .26) / .24, 0, 1); sum.stand = u < .72; sum.sag = b.sag * kneel * kneel * (3 - 2 * kneel) * (1 - f); sum.tip = -way * reel + way * .12 * kneel * (1 - f) + way * (1.48 * f + bump); sum.roll = side * (.1 * kneel * (1 - f) + .22 * f); sum.lift = b.thick * f; }
  else { const s = clamp(u / .5, 0, 1); sum.stand = u < .6; sum.sag = b.sag * s; sum.tip = kind === 'ram' ? .2 * s * (1 - f) : 0; sum.roll = side * (b.low * clamp(u, 0, 1) ** 1.6 + bump); sum.lift = b.thick * clamp(u, 0, 1) + (b.low > 2 ? Math.sin(clamp(u, 0, 1) * Math.PI) * .5 : 0); if (b.swell) { sum.swell = clamp(u, 0, 1) ** 2 * .35 + Math.sin(t * 30) * .03 * u; sum.stand = true; sum.left = 1; } }
  return sum;
}
