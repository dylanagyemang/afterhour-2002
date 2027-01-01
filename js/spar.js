// Two of them against each other with everything there is, for the bouts you bet on (observe() in js/xeno.js). The strings of blows come from brawl() there. This
// adds the rest: beams that meet, volleys from the air, throws, blows that vanish after whoever is flying, fists that meet all over the ring, full power.
// Every move is a small play for two, written as a generator: one step for each picture, with the time it took in `step`. Only one runs at a time, and whoever
// it is about to hit is always somewhere in it, so that nobody has to guess what the other one does. What it hurts goes through damage() like all else.
import * as THREE from 'three';
import { clamp, lerp } from './core.js';
import { AFLOAT, BLOWS, VANISH, limb, pose, ready, strike as act } from './kata.js';
import { SPOTS, out } from './impact.js';
import { evade } from './motion.js';
import { fling, gather } from './aura.js';
import { HOLDS as P, keys } from './grapple.js';

const V = THREE.Vector3, UP = new V(0, 1, 0), PI = Math.PI, TAU = PI * 2, flat = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, part = (t, a, b) => clamp((t - a) / (b - a), 0, 1), any = l => l[Math.random() * l.length | 0], luck = p => Math.random() < p;
export const GLOW = { street: ['#ff9a2c', '#fff0c8'], cyclone: ['#2cb4ff', '#e6faff'], flurry: ['#ffd21c', '#fffbe0'], titan: ['#ff4a1c', '#ffe0b8'], mind: ['#9a4cff', '#efe0ff'] };
// How much each style likes each move.
const LIKES = {
  street: { grab: 3, trade: 2.4, beam: 2, rush: 1.6, meteor: 1.2, volley: 1.2 }, cyclone: { trade: 2.8, meteor: 2.4, grab: 1.8, beam: 1.6, volley: 1.2, rush: 1 }, flurry: { rush: 3.2, trade: 2.6, volley: 2.2, beam: 1.2, meteor: 1, grab: 1 },
  titan: { grab: 3.6, meteor: 2.4, beam: 2.2, trade: 1.2, volley: .6, rush: .6 }, mind: { psi: 3.6, beam: 2.4, volley: 2.4, trade: 1.2, meteor: .6 }
};
const THROWS = { street: ['suplex', 'shoulder', 'swing'], cyclone: ['swing', 'swing', 'toss'], flurry: ['shoulder', 'toss'], titan: ['bomb', 'bomb', 'heave'], mind: ['heave', 'toss'] };
const NAMES = { trade: 'Fists meet', beam: 'Charged blast', rush: 'Rapid fire', meteor: 'Meteor drop', volley: 'Volley', grab: 'Grab', psi: 'Mind grip', suplex: 'Suplex', shoulder: 'Shoulder throw', swing: 'Giant swing', bomb: 'Powerbomb', heave: 'Overhead throw', toss: 'Sky toss', rise: 'Full power', wave: 'Explosion', back: 'Rebound', vanish: 'Vanish', counter: 'Counter', clash: 'Beam clash', clasp: 'Test of strength', behind: 'Behind you' };
const OFTEN = [.72, .4], SLIP = .24, ANSWER = .6, AFTER = .55, BACK = .4, FED = 1.5, LOW = .45, LIT = 11, WORTH = 1.2, LONGEST = 9; // OFTEN: how likely a turn is a move from here and not a string, after a string and after a move. SLIP, ANSWER: a blow that could land is slipped, and then answered. AFTER: whoever is sent flying is followed. BACK: off the wall again. FED: seconds of beating until they explode. LOW, LIT, WORTH: full power comes below this much health, lasts so long, and makes blows so much harder
export const CHARGE = pose({ aL: .5, sL: -.45, eL: -1.45, aR: .5, sR: -.05, eR: -1.35, tL: -.55, kL: .8, tR: .45, kR: .5, bob: -.14, lean: .22, turn: 0, spin: -.7 }), FIRE = pose({ aL: -1.55, sL: -.22, eL: -.12, aR: -1.55, sR: .22, eR: -.12, tL: -.6, kL: .85, tR: .55, kR: .4, bob: -.15, lean: .25, turn: 0, gL: 0, gR: 0, shout: .8 });
export const BRACE = pose({ aL: -1.75, sL: -.34, eL: -2.15, aR: -1.75, sR: .34, eR: -2.15, tL: -.75, kL: 1.05, tR: .55, kR: .55, bob: -.2, lean: .3, turn: 0, nod: .2, shout: .4 }), DART = pose({ aL: .55, sL: .35, eL: -.9, aR: -1.7, sR: -.05, eR: -.1, tL: -.5, kL: 1.1, tR: .45, kR: .5, lean: .35, nod: -.55, bob: 0, turn: .45, fL: .6, fR: .7, shout: .5 }), COIL = pose({ aL: .4, sL: .4, eL: -1.2, aR: .5, sR: -.4, eR: -1.4, tL: -1.3, kL: 1.9, tR: -.7, kR: 1.7, lean: .55, nod: -.4, bob: -.34, turn: 0 });

export function createSpar({ world, at, blaze, soft, snd, burst, pop, ring, dent, freeze, crash, sparks, warped, pulse, flatten, strikes, size, cheer }) {
  const tmp = new V(), tmp2 = new V(), dir = new V(); let pair = [], now = null, then = null, step = 0, clock = 0, last = '', moved = false, rest = 0, said = '', saidT = 0, off = true;
  const lamp = long => { const c0 = new THREE.Color(), c1 = new THREE.Color(), g = blaze.lamp(long, c0, c1); return { g, dye(c) { c0.set(c[0]); c1.set(c[1]); } }; };
  let beams = null, balls = null, knot = null; // made when the first bout begins
  const make = () => { beams ||= [0, 1].map(() => ({ tube: lamp(true), seed: lamp(false), tip: lamp(false) })); balls ||= Array.from({ length: 8 }, () => lamp(false)); knot ||= lamp(false); }, dark = () => { if (!beams) return; for (const b of beams) b.tube.g.visible = b.seed.g.visible = b.tip.g.visible = false; for (const b of balls) b.g.visible = false; knot.g.visible = false; };
  const hue = f => GLOW[f.who.style] || GLOW.street, foe = f => f === pair[0] ? pair[1] : pair[0], yaw = (p, q) => Math.atan2(q.x - p.x, q.z - p.z), gap = (a, b) => Math.hypot(a.p.x - b.p.x, a.p.z - b.p.z), near = w => Math.atan2(Math.sin(w), Math.cos(w)), ground = p => world().floor(p.x, p.z, p.y + .6), R = () => size() - .75;
  const inside = p => { const c = at(), r = R(); p.x = clamp(p.x, c.x - r, c.x + r); p.z = clamp(p.z, c.z - r, c.z + r); return p; }, say = (k, f) => { said = f ? `${f.who.name}: ${NAMES[k]}` : NAMES[k]; saidT = 2.2; };
  const fair = a => { const o = foe(a), x = (a.who.edge || 1) * (a.lit > 0 ? 1.3 : 1), y = (o.who.edge || 1) * (o.lit > 0 ? 1.3 : 1); return x / (x + y); }, sharp = f => 2 * fair(f), nerve = f => Math.random() / sharp(f); // fair: who comes out on top when both want the same. nerve: 0 to about 1, and the lower, the better f reacts

  /* ---------- holding them ---------- */
  // f is moved by the play from now on and looks like this. limp: how loosely the limbs hang.
  const keep = () => true;
  function look(f, how, { fast = 18, limp = 0 } = {}) {
    if (f.st !== 'led' || !f.grip) { f.st = 'led'; f.t = 0; f.lead = keep; f.move = ''; f.dodge = f.psi = f.splat = null; f.duck = f.blockT = f.float = f.spin = 0; f.air = f.thrown = false; f.v.set(0, 0, 0); }
    return f.grip = { pose: how, tilt: 0, spin: 0, up: 0, fast, limp, blow: null, legs: true };
  }
  function free(f, cd = .4) { if (!f.grip && f.st !== 'led') return; f.lead = f.grip = f.rise = null; f.st = 'chase'; f.t = 0; f.move = ''; f.cd = cd; f.tip = 0; if (f.jet) f.jet.tilt = 0; f.v.set(0, 0, 0); f.air = f.p.y > ground(f.p) + .3; }
  const still = (f, A, o) => { let g = look(f, q => { for (let i = 0; i < 26; i++) q[i] = A[i]; g.spin = A.spin || 0; const s = Math.sin(clock * 34 + f.pick) * .02; q[0] += s; q[3] += s; }, o); g.low = true; return g; }, stare = f => { look(f, q => ready(q, clock + f.pick, .04)).low = true; }, face = (f, p) => { f.face = yaw(f.p, p); }, hand = (f, o) => o.set(f.p.x + Math.sin(f.face) * .68, f.p.y + 1.16 * f.d.size, f.p.z + Math.cos(f.face) * .68);
  function hop(f, to) { inside(to); to.y = Math.max(to.y, ground(to)); warped(f, f.p.clone(), to.clone(), hue(f)); f.p.copy(to); f.v.set(0, 0, 0); snd.noise?.('bandpass', 3000, 700, .13, .18, 2); }
  const beside = (p, w, l, up = 0) => inside(new V(p.x + Math.sin(w) * l, p.y + up, p.z + Math.cos(w) * l));
  // The place in the ring that is about l metres from p, with the most room behind it.
  function away(p, l) { let best = null, far = -1; for (let i = 0; i < 12; i++) { const q = beside(p, i / 12 * TAU + Math.random() * .4, l); q.y = ground(q); const d = Math.min(l, Math.hypot(q.x - p.x, q.z - p.z)) + Math.random(); if (d > far) { far = d; best = q; } } return best; }

  /* ---------- what it does ---------- */
  // A blow from a reaches b. way: '' a light one, 'up', 'down' or 'away'. k: how heavy it looks.
  function land(a, b, n, way, { spot = 'body', k = 1, force = 1, from = null, side = 0, calm = false } = {}) {
    if (b.hp <= 0) return; b.lead = b.grip = b.psi = b.rise = null; b.st = 'hurt'; b.t = 0; b.blockT = 0; const p = new V(b.p.x, b.p.y + (SPOTS[spot]?.[0] ?? 1.1) * b.d.size, b.p.z); dir.copy(b.p).sub(from || a.p).setY(0); if (dir.lengthSq() < .01) dir.set(Math.sin(a.face), 0, Math.cos(a.face)); dir.normalize(); const d = dir.clone(); p.addScaledVector(d, -.15);
    strikes(a, b, n * (a.who.hit || 1) * (a.lit > 0 ? WORTH : 1), way, { spot, k, force, side, from: from || a.p }); const e = way === 'up' ? tmp.set(d.x * .3, 1, d.z * .3) : way === 'down' ? tmp.set(d.x * .4, -1, d.z * .4) : d; crash.hit(p, e.clone(), k * (way ? 1.5 : .6), { col: hue(a)[1], ground: b.p.y - ground(b.p) < 1 }); if (way && b.st === 'fly') crash.launch(p, b.v, k * .8);
    sparks(p, d, way ? 9 : 4, !!way); if (!calm) { pop(p, way ? .9 * k : .3, hue(a)[1], way ? .22 : .13); freeze(way ? .07 : .02, way ? .16 : .04); } snd.hit?.(way ? .95 : .4); if (way && k > 1.2) snd.boom?.(.5); if (way) cheer(1 + k);
  }
  const bruise = (b, n) => { b.hp = Math.max(1, b.hp - n); b.pop = .5; };
  function crater(p, k) { crash.land(p, k); burst(tmp.copy(p).setY(p.y + .1), Math.round(10 + 6 * k), '#c9c2b4', 8, 5, 1.2); ring(p, .35, 2 + 1.5 * k, .4, '#ffd9a0', false); dent(p.clone(), 1 + .6 * k); snd.boom?.(Math.min(1, .35 + .3 * k)); freeze(.05, .14); }
  // Flat on the boards, with the head this way.
  function floored(a, b, n, w) { const p = b.p; p.y = ground(p); land(a, b, n, 'down', { k: 1.3, calm: true }); p.y = ground(p); if (b.hp > 0) { b.st = 'fly'; b.air = b.thrown = true; b.face = w + PI; b.spin = 0; b.tip = -PI / 2; if (b.jet) b.jet.tilt = -PI / 2; flatten(b); } }

  /* ---------- the pieces ---------- */
  function* pause(s) { for (let t = 0; t < s; t += step) yield; }
  // Several at once, until the last is done.
  function* both(...l) { while ((l = l.filter(g => !g.next().done)).length) yield; }
  // One blow of f at T. It goes to where the blow lands and stays there until it has. miss: T is not there any more. air: as high up as T is.
  function* lash(f, T, blow, way, n, { left = false, pace = 1, air = false, stick = false, miss = false, k = 1, force = 1 } = {}) {
    const B = BLOWS[blow], hits = B.hits || 1, c = { ...VANISH.P, blow, way, left, hits, long: B.long * pace, at: B.at * pace }, from = Float32Array.from(f.jet.pose), want = B.reach * f.d.size + SPOTS[B.spot][1] * T.d.size + .04, beat = hits > 1 ? (c.long - c.at) * .86 / (hits - 1) : 0; let t = 0, done = 0; from.spin = 0;
    const g = look(f, q => { const r = act(q, c, t, from); g.spin = r.spin; g.tilt = r.flip; g.up = r.up; }, { fast: 1e4 }); if (!miss) g.blow = { c, T, get t() { return t; } }; snd.whoosh?.(!!way); const w0 = gap(f, T) > .1 ? yaw(T.p, f.p) : f.face + PI;
    for (; t < c.long; t += step) {
      if (done < hits && !miss) { const w = gap(f, T) > .25 ? yaw(T.p, f.p) : w0, u = stick || t > c.at * .6 ? 1 : 1 - Math.exp(-step * 18); f.face = w + PI; f.p.x += (T.p.x + Math.sin(w) * want - f.p.x) * u; f.p.z += (T.p.z + Math.cos(w) * want - f.p.z) * u; f.p.y = air ? lerp(f.p.y, Math.max(ground(f.p), T.p.y), u) : ground(f.p); inside(f.p); }
      while (done < hits && t >= c.at + done * beat) { const end = ++done === hits; if (miss) continue; land(f, T, hits > 1 ? end ? n * .4 : n * .6 / (hits - 1) : n, end ? way : '', { spot: B.spot, k: end ? k : .5, force, side: left ? -1 : 1 }); }
      yield;
    }
  }
  // Out of the way. to: and over there.
  function* sway(f, k, s, long = .42, to = null) {
    let u = 0; const from = f.p.clone(), g = look(f, q => { ready(q, clock + f.pick); const r = evade(q, k, u, s); g.spin = r.spin; g.tilt = r.flip; g.up = r.up * f.d.size; }, { fast: 30 }); if (to) inside(to); snd.whoosh?.(false);
    for (let t = 0; t < long; t += step) { u = t / long; if (to) { const v = 1 - (1 - u) ** 2; f.p.x = lerp(from.x, to.x, v); f.p.z = lerp(from.z, to.z, v); f.p.y = Math.max(ground(f.p), lerp(from.y, to.y, v)); } yield; }
  }
  // Up to T, to within l metres: at a run, or gone and there.
  function* reach(f, T, l = 1.2, run = false) {
    if (gap(f, T) < l + .25) return; if (!run && luck(.45)) { hop(f, beside(T.p, yaw(T.p, f.p) + (luck(.4) ? PI : Math.random() - .5), l)); face(f, T.p); stare(f); return yield* pause(.06); }
    still(f, run ? P.GO : DART, { fast: 24 }); snd.whoosh?.(true); for (let t = 0; t < .8 && gap(f, T) > l; t += step) { face(f, T.p); const go = Math.min(gap(f, T) - l + .02, 17 * step); f.p.x += Math.sin(f.face) * go; f.p.z += Math.cos(f.face) * go; f.p.y = ground(f.p); crash.skid(f.p, tmp.set(-Math.sin(f.face) * 9, 0, -Math.cos(f.face) * 9), step * .5); yield; }
  }
  // b is flying and a is there before them, up to three times.
  function* after(a, b, most = 1 + (Math.random() * 2.4 | 0)) {
    for (let i = 0; i < most; i++) {
      for (let t = 0; t < .13; t += step) { if (b.st !== 'fly') return; yield; } const h = b.p.y - ground(b.p); if (b.st !== 'fly' || b.hp <= 0 || h < .45 && b.v.y < 0) return; const end = i === most - 1, low = h < 1.7; tmp2.copy(b.v).setY(0); if (tmp2.lengthSq() < 1) tmp2.copy(b.p).sub(a.p).setY(0); tmp2.normalize();
      if (!i) say('vanish', a); hop(a, new V(b.p.x + tmp2.x * 1.1, b.p.y, b.p.z + tmp2.z * 1.1)); face(a, b.p); b.v.multiplyScalar(.2); b.float = .7; const way = end ? low ? 'away' : 'down' : 'up';
      yield* lash(a, b, way === 'down' ? any(['hammer', 'axe']) : way === 'up' ? any(['upper', 'flip']) : any(['round', 'heel', 'straight']), way, end ? 15 : 9, { air: true, stick: true, pace: .8, k: end ? 1.3 : .9 });
    }
  }
  const send = function* (a, b, n, k = 1.2) { const up = luck(.4); yield* lash(a, b, up ? 'upper' : any(['straight', 'side', 'palms', 'round']), up ? 'up' : 'away', n, { k, force: 1.25 }); if (luck(up ? .8 : .4)) yield* after(a, b); };

  /* ---------- the moves ---------- */
  // Here, there and up in the air: every time both strike and their fists meet.
  function* trade(a, b) {
    const n = 4 + (Math.random() * 3 | 0), m = a.p.clone().lerp(b.p, .5); let w = yaw(a.p, b.p); yield* reach(a, b, 1.5);
    for (let i = 0; i < n; i++) {
      if (i) { m.copy(away(m, 3 + Math.random() * 2.5)); m.y = ground(m); m.y += i % 2 ? 1.2 + Math.random() * 2.2 : 0; w = Math.random() * TAU; } else m.copy(a.p).lerp(b.p, .5); const x = any(['cross', 'hook', 'elbow', 'round', 'knee', 'straight']), y = any(['cross', 'hook', 'elbow', 'round', 'straight']), l = (BLOWS[x].reach + BLOWS[y].reach) * .43 + .1; inside(m); const r = R() - l, c = at(); m.x = clamp(m.x, c.x - r, c.x + r); m.z = clamp(m.z, c.z - r, c.z + r);
      let hit = false; const at_ = .15, side = luck(.5); [[a, x, w], [b, y, w + PI]].forEach(([f, blow, v], j) => { const to = new V(m.x - Math.sin(v) * l, m.y, m.z - Math.cos(v) * l); if (i) hop(f, to); else f.p.copy(to); f.face = v; const B = BLOWS[blow], c = { ...VANISH.P, blow, left: j ? !side : side, hits: 1, at: at_, long: at_ + .2 }; const g = look(f, q => { const r = act(q, c, t, null); g.spin = r.spin; g.tilt = r.flip; g.up = r.up; if (m.y - ground(m) > .6) for (const [k, z] of [[6, -.5], [7, 1.1], [8, .25], [9, 1]]) if (B.limb[0] !== 'f' && B.limb[0] !== 'k') q[k] = z; }, { fast: 1e4 }); });
      let t = 0; snd.whoosh?.(true); for (; t < .3; t += step) { if (!hit && t >= at_) { hit = true; const p = m.clone(); p.y += 1.3; dir.set(Math.sin(w), 0, Math.cos(w)); for (const s of [1, -1]) { crash.front(p, tmp.copy(dir).multiplyScalar(s).clone(), 1.5 + .18 * i, hue(s > 0 ? a : b)[1], .32); sparks(p, tmp.clone(), 6, true); bruise(s > 0 ? a : b, 3); } pop(p, .8, '#fff4dc', .2); if (m.y - ground(m) < .5) crash.dust(m, 5, { speed: 4 }); snd.hit?.(.8); if (i % 2) snd.boom?.(.35); freeze(.05, .1); } yield; }
    }
    const f = luck(fair(a)) ? a : b; yield* send(f, foe(f), 24);
  }
  // How far a beam gets from p before the cage stops it.
  function room(p, d) { const W = world(); for (let l = 1; l < 40; l += .4) if (W.solid(p.x + d.x * l, p.y + d.y * l, p.z + d.z * l)) return l; return 40; }
  // The ball in the hands (k: how much of it there is) and, once it burns, the beam as far as len.
  function shine(i, f, k, len = 0, w = .42, d = null) {
    const b = beams[i], c = hue(f), o = hand(f, new V()); d ||= dir.set(Math.sin(f.face), 0, Math.cos(f.face)); if (!len) { o.addScaledVector(d, -.42); o.x -= Math.cos(f.face) * .3; o.z += Math.sin(f.face) * .3; o.y -= .2; } for (const x of [b.tube, b.seed, b.tip]) x.dye(c); b.seed.g.visible = k > .02; b.seed.g.position.copy(o); b.seed.g.gather = len ? 0 : 1; b.seed.g.scale.setScalar(len ? w * 1.1 : w * (.2 + .8 * k) * (1 + .05 * Math.sin(clock * 20)));
    b.tube.g.visible = b.tip.g.visible = len > 0; if (!len) return o; const z = w * k * (1 + .05 * Math.sin(clock * 26)); b.tube.g.position.copy(o); b.tube.g.lookAt(tmp.copy(o).add(d)); b.tube.g.scale.set(z, z, len); b.tip.g.position.copy(o).addScaledVector(d, len); b.tip.g.scale.setScalar(z * 1.5); return o;
  }
  const level = (a, b) => { const o = hand(a, new V()), d = new V(b.p.x - o.x, b.p.y + 1.1 * b.d.size - o.y, b.p.z - o.z), l = d.length() || 1; return [o, d.divideScalar(l), l]; };
  // A charged beam. The other one takes it, holds it off, jumps aside, is suddenly behind it, or has one of their own.
  function* beam(a, b) {
    if (gap(a, b) < 7) { hop(a, away(b.p, 9)); } face(a, b.p); face(b, a.p); const r = nerve(b), does = r < .16 ? 'behind' : r < .34 ? 'leap' : r < .46 ? 'hold' : r < .72 ? 'clash' : 'take', long = .95 + Math.random() * .4, lit = a.lit > 0 ? 1.35 : 1; still(a, CHARGE); stare(b); snd.notes?.([[70, 330, 0, long]], 'sawtooth', .05); let mine = false;
    for (let t = 0; t < long; t += step) { shine(0, a, t / long, 0, .42 * lit); if (does === 'clash' && t > .22) { if (!mine) { mine = true; still(b, CHARGE); snd.notes?.([[80, 350, 0, long - t]], 'sawtooth', .04); } shine(1, b, part(t, .22, long), 0, .42); } if (does === 'hold' && t > long - .2 && !mine) { mine = true; still(b, BRACE, { fast: 24 }); } if (luck(step * 20)) burst(tmp.set(a.p.x + Math.random() * 2 - 1, ground(a.p) + .1, a.p.z + Math.random() * 2 - 1), 1, '#c9c2b4', .4, 7); yield; }
    still(a, FIRE, { fast: 30 }); snd.boom?.(.6); snd.noise?.('bandpass', 520, 180, 1, .3, .8); freeze(.02, .1); if (does === 'clash') return yield* clash(a, b); let len = .5, met = false, back = null; const [o, d0, l0] = level(a, b), d = d0.clone(), wall = room(o, d), w = .42 * lit; if (does === 'leap') back = sway(b, luck(.5) ? 'flip' : 'roll', luck(.5) ? 1 : -1, .5, beside(b.p, a.face + PI / 2 * (luck(.5) ? 1 : -1), 3.4));
    for (let t = 0; t < .85; t += step) {
      len = Math.min(len + 75 * step, does === 'hold' ? gap(a, b) - 1 : wall); if (!back) { if (does === 'behind' && len > l0 - 2) { say('behind', b); hop(b, beside(a.p, a.face + PI, 1.3)); back = (function* () { stare(b); face(b, a.p); yield* pause(.12); yield* send(b, a, 30); })(); } } else if (back.next().done && does === 'behind') return;
      if (does === 'behind' && a.st !== 'led') { dark(); yield; continue; } const p = shine(0, a, Math.min(1, t * 9 + .2, (.85 - t) * 7), len, w, d); tmp2.copy(p).addScaledVector(d, len);
      if (!met && len >= wall - .1) { met = true; burst(tmp2, 18, hue(a)[0], 8, 6, 1.3); pop(tmp2, 1.6, hue(a)[1], .3); snd.boom?.(.5); }
      if (does === 'take' && !back && len >= l0 - .6) { back = pause(0); land(a, b, 44, 'away', { k: 1.9, force: 1.75 }); }
      if (does === 'hold') { if (!met && len > l0 - 1.4) { met = true; snd.hit?.(.7); } if (met) { const g = 3.4 * step * (1 - t); b.p.x += d.x * g; b.p.z += d.z * g; inside(b.p); bruise(b, 15 * step); crash.skid(b.p, tmp.copy(d).multiplyScalar(6), step); if ((rest -= step) <= 0) { rest = .09; crash.splash(tmp2.clone(), d.clone(), .4, hue(a)[1]); } } } yield;
    }
    if (does === 'hold') { dark(); pulse(3.5, b.p.clone().setY(b.p.y + 1), hue(b), b.p); still(b, pose({}), { fast: 20 }); cheer(2); yield* pause(.15); if (luck(.45)) { yield* reach(b, a); yield* send(b, a, 24); } } else if (does === 'leap' && luck(.45)) { dark(); yield* reach(b, a); yield* send(b, a, 24); }
  }
  // Both of them fire, and the beams push against each other until one gives way or it all blows up between them.
  function* clash(a, b) {
    say('clash'); still(b, FIRE, { fast: 30 }); const end = 1.7 + Math.random() * 1.4, draw = luck(.15), won = draw ? null : luck(fair(a)) ? a : b; let u = .5, want = .5, turn = 0, beat = 0, lens = 0; cheer(3);
    for (let t = 0; t < end + .32; t += step) {
      const [o, d] = level(a, b), e = hand(b, new V()), l = o.distanceTo(e); d.copy(e).sub(o).divideScalar(l); if ((turn -= step) <= 0) { turn = .35 + Math.random() * .3; want = clamp(.5 + (Math.random() - .5) * .5, .25, .75); } if (t > end && won) want = won === a ? .97 : .03; u += (want - u) * (1 - Math.exp(-step * (t > end ? 14 : 4))); lens = Math.min(1, lens + step * 7); const w = .5 + .25 * Math.min(1, t / end);
      shine(0, a, 1, l * u * lens, w, d); shine(1, b, 1, l * (1 - u) * lens, w, tmp2.copy(d).negate()); const m = o.addScaledVector(d, l * u); beams[0].tip.g.visible = beams[1].tip.g.visible = lens < 1; knot.g.visible = lens >= 1; knot.dye(['#ffd9a0', '#ffffff']); knot.g.position.copy(m); knot.g.gather = 0; knot.g.scale.setScalar(w * (1 + .3 * t / end) * (soft() ? .9 : 1.2) * (1 + .06 * Math.sin(clock * 19)));
      if ((beat -= step) <= 0 && lens >= 1) { beat = .32; crash.front(m.clone(), UP, 1.6 + t, '#ffe9cc', .4); ring(m.clone().setY(ground(m) + .02), .5, 3 + t, .5, '#ffd9a0', false); snd.boom?.(.25); freeze(0, .07); } if (luck(step * (soft() ? 8 : 26))) burst(m, 2, hue(luck(.5) ? a : b)[0], 6, 5, .8); for (const f of [a, b]) crash.skid(f.p, tmp.set(Math.sin(f.face) * 4, 0, Math.cos(f.face) * 4), step * .5); yield;
    }
    const m = a.p.clone().lerp(b.p, u); dark(); pulse(won ? 4.5 : 7, m.clone().setY(m.y + 1.2), ['#ffb45a', '#fff4dc'], m); snd.boom?.(1); cheer(4); if (won) { const f = foe(won); land(won, f, 50, 'away', { k: 2, force: 1.9 }); return; } for (const f of [a, b]) land(foe(f), f, 18, 'away', { k: 1.2, force: 1.3, from: m });
  }
  // From up in the air, one after another.
  function* volley(a, b) {
    const to = away(b.p, 8); to.y += 2.5; hop(a, to); face(a, b.p); let t = 0, n = 0, turn = 0, shot = 9, dodge = null, back = null; const many = 7 + (Math.random() * 3 | 0), r = nerve(b), does = r < .22 ? 'through' : r < .55 ? 'weave' : 'take', list = [], c = hue(a), base = a.p.y; if (does === 'take') stare(b);
    look(a, q => { ready(q, clock + a.pick); for (const k of [['tL', 6], ['kL', 7], ['tR', 8], ['kR', 9], ['fL', 18], ['fR', 19]]) q[k[1]] = AFLOAT[k[0]]; q[10] = 0; const k = Math.max(0, 1 - shot * 7), s = n % 2, i = s ? 3 : 0, j = 3 - i; q[i] = lerp(-.5, -1.6, k); q[i + 1] = 0; q[i + 2] = lerp(-1.7, -.1, k); q[j] = lerp(-1.2, -.5, k); q[j + 2] = -1.5; q[12] = (s ? .6 : -.6) * k; q[20] = q[21] = 0; q[11] = .15; q[25] = .5; }, { fast: 34 });
    for (; t < 3 && (n < many || list.length); t += step) {
      shot += step; if (a.st === 'led') { a.p.y = base + .12 * Math.sin(t * 3); if (b.st !== 'led' || does !== 'take') face(a, b.p); }
      if (n < many && a.st === 'led' && t > .3 + n * .15) { const free = balls.find(x => !list.some(o => o.b === x)); if (free) { n++; shot = 0; const big = n === many, w = Math.random() * TAU, off_ = does === 'take' ? 0 : 1.3 + Math.random(), p = hand(a, new V()), q = new V(b.p.x + Math.sin(w) * off_, 0, b.p.z + Math.cos(w) * off_); inside(q); q.y = off_ ? ground(b.p) + .2 : b.p.y + 1.1; free.dye(c); list.push({ b: free, t: 0, from: p, to: q, big, bend: (Math.random() - .5) * 2.4 }); snd.noise?.('bandpass', 900, 2200, .12, .2, 2); } }
      for (const o of [...list]) { o.t += step / .4; if (does === 'take') o.to.set(b.p.x, b.p.y + 1.1, b.p.z); const u = Math.min(1, o.t), g = o.b.g; g.visible = true; g.gather = 0; g.position.lerpVectors(o.from, o.to, u); g.position.y += Math.sin(u * PI) * .5; g.position.x += Math.sin(u * PI) * o.bend * Math.cos(a.face); g.position.z -= Math.sin(u * PI) * o.bend * Math.sin(a.face); g.scale.setScalar(o.big ? .36 : .2); if (u < 1) continue; g.visible = false; list.splice(list.indexOf(o), 1); pop(o.to, o.big ? 1.5 : .8, c[1], .22); burst(o.to, o.big ? 14 : 7, c[0], 6, 4); ring(tmp.copy(o.to).setY(ground(b.p)), .3, o.big ? 3 : 1.6, .3, c[0], false); crash.dust(tmp.copy(o.to).setY(ground(b.p)), 3, { speed: 2.5 }); snd.boom?.(o.big ? .5 : .22); if (does === 'take' && b.hp > 0) land(a, b, o.big ? 16 : 3.6, o.big ? 'away' : '', { k: o.big ? 1.3 : .4, calm: !o.big, force: 1.2 }); }
      if (does !== 'take' && t > .2 && b.st !== 'hurt') { if (does === 'through' && !back && t > .95) { dark(); list.length = 0; n = many; back = (function* () { say('behind', b); hop(b, beside(a.p, yaw(b.p, a.p), 1.1)); face(b, a.p); yield* lash(b, a, any(['hammer', 'axe']), 'down', 32, { air: true, stick: true, k: 1.5 }); })(); } if (back) { if (back.next().done) return; } else if (!dodge || dodge.next().done) { if (!(turn++ % 2)) face(b, a.p); dodge = sway(b, any(['under', 'back', 'slip', 'whirl', 'roll']), luck(.5) ? 1 : -1, .34, beside(b.p, b.face + PI / 2 * (turn % 2 ? 1 : -1), .9)); } } yield;
    }
    dark(); if (does === 'weave') { cheer(2); if (luck(.4)) { yield* reach(b, a); yield* lash(b, a, 'hammer', 'down', 24, { air: true, stick: true, k: 1.3 }); } }
  }
  // Everything as fast as it goes, and one more.
  function* rush(a, b) {
    stare(b); yield* reach(a, b, 1); if (nerve(b) < .34) { // all of it slipped or parried, and then it is the other one's turn
      const l = ['slip', 'under', 'back', 'slip', 'whirl']; for (let i = 0; i < 5; i++) { face(b, a.p); yield* both(lash(a, b, ['jab', 'cross', 'hook', 'round', 'straight'][i], '', 0, { left: i % 2 === 0, miss: true, pace: .9 }), sway(b, l[i], i % 2 ? 1 : -1, .25, beside(b.p, a.face, .35))); a.p.addScaledVector(tmp.set(Math.sin(a.face), 0, Math.cos(a.face)), .3); inside(a.p); } say('counter', b); return yield* send(b, a, 28);
    }
    yield* lash(a, b, 'gatling', '', 15, { stick: true, k: .6 }); if (b.hp <= 0) return; yield* lash(a, b, luck(.5) ? 'storm' : 'gatling', '', 15, { stick: true, left: true, k: .6 }); if (b.hp <= 0) return; yield* send(a, b, 17, 1.4);
  }
  // Up under the lamps, and down on whoever stands below.
  function* meteor(a, b) {
    still(a, COIL, { fast: 26 }); yield* pause(.16); const from = a.p.clone(), G = ground(b.p), blow = any(['meteor', 'stomp', 'plunge', 'wheel']), B = BLOWS[blow], c = { ...VANISH.P, blow, hits: 1, long: B.long * 1.35, at: B.at * 1.35 }, top = G + 4.4, w = yaw(from, b.p), aside = nerve(b) < .42; let t = 0, hit = false, dodge = null, to = b.p.clone(); const g = look(a, q => { const r = act(q, c, t, null); g.spin = r.spin; g.tilt = r.flip; g.up = r.up; }, { fast: 1e4 }); crash.land(from, .8); snd.whoosh?.(true); if (aside || b.st === 'chase') stare(b); a.face = w;
    for (; t < c.long; t += step) {
      const u = part(t, 0, c.at * .62), v = part(t, c.at * .7, c.at); if (!v) to.copy(b.p); if (!hit) { a.p.x = lerp(from.x, to.x - Math.sin(w) * .35, flat(u)); a.p.z = lerp(from.z, to.z - Math.cos(w) * .35, flat(u)); a.p.y = lerp(lerp(from.y, top, 1 - (1 - u) ** 2), G + (aside ? 0 : .5), v * v); inside(a.p); } else a.p.y = lerp(a.p.y, ground(a.p), 1 - Math.exp(-step * 20));
      if (aside && !dodge && t > c.at * .62) dodge = sway(b, luck(.5) ? 'roll' : 'flip', luck(.5) ? 1 : -1, .46, beside(b.p, w + (luck(.5) ? 1 : -1) * 1.9, 3)); if (dodge && dodge.next().done) dodge = pause(0);
      if (!hit && t >= c.at) { hit = true; const p = to.clone().setY(G); if (!aside) { floored(a, b, 36, w); cheer(3); } crater(p, 1.8); ring(p, .5, 5, .45, hue(a)[0], false); } yield;
    }
    if (aside && luck(.5)) { say('counter', b); yield* reach(b, a); yield* send(b, a, 24); }
  }
  // Out with both hands. They step aside, take your hands and push, or go for a ride.
  function* grab(a, b) {
    stare(b); yield* reach(a, b, 1.05, true); face(a, b.p); face(b, a.p); const r = nerve(b); if (r < .17) { say('counter', b); a.p.x += Math.sin(a.face) * .5; a.p.z += Math.cos(a.face) * .5; yield* sway(b, 'whirl', luck(.5) ? 1 : -1, .36, beside(b.p, a.face + PI / 2, 1)); return yield* send(b, a, 24); } if (r < .42) return yield* clasp(a, b); snd.hit?.(.5); yield* hurl(a, b, any(THROWS[a.who.style] || THROWS.street));
  }
  function* clasp(a, b) {
    say('clasp'); const m = a.p.clone().lerp(b.p, .5), w = yaw(a.p, b.p), long = 1.3 + Math.random() * .9, won = luck(fair(a)) ? a : b; let beat = 0, x = 0; still(a, P.PUSH, { fast: 20 }); still(b, P.PUSH, { fast: 20 }); snd.hit?.(.8); cheer(2);
    for (let t = 0; t < long; t += step) { x += ((t > long - .3 ? won === a ? .5 : -.5 : Math.sin(t * 5) * .16) - x) * (1 - Math.exp(-step * 8)); a.p.set(m.x + Math.sin(w) * (x - .56), ground(m), m.z + Math.cos(w) * (x - .56)); b.p.set(m.x + Math.sin(w) * (x + .56), ground(m), m.z + Math.cos(w) * (x + .56)); inside(a.p); inside(b.p); a.face = w; b.face = w + PI; if ((beat -= step) <= 0) { beat = .36; ring(tmp.copy(m).setY(ground(m)), .5, 2.5 + t * 1.5, .45, hue(luck(.5) ? a : b)[0], false); freeze(0, .06); snd.boom?.(.2); } for (const f of [a, b]) crash.skid(f.p, tmp.set(Math.sin(f.face) * 4, 0, Math.cos(f.face) * 4), step * .6); yield; }
    yield* hurl(won, foe(won), luck(.5) ? 'heave' : any(THROWS[won.who.style] || THROWS.street));
  }
  // The throws themselves, as in js/grapple.js. u runs from 0 to 1, c is where the middle of b is, lie how far b is tipped.
  function* hurl(a, b, kind) {
    say(kind, a); const f = yaw(a.p, b.p), far = .76, mid = .95 * b.d.size, G = a.p.y = ground(a.p), start = b.p.clone(), long = { suplex: .8, shoulder: .6, swing: 1.3, bomb: .95, heave: .9, toss: .45 }[kind], c = new V(), F = new V(Math.sin(f), 0, Math.cos(f)), H = P; let u = 0, hit = false, end = f; start.y += mid;
    if (kind === 'swing' || kind === 'heave' || kind === 'shoulder') { const o = at(), list = [0, PI / 2, PI, -PI / 2].map(w => ({ w, l: R() - (Math.sin(w) * (a.p.x - o.x) + Math.cos(w) * (a.p.z - o.z)) })).filter(x => x.l > 2.5); end = luck(.65) && list.length ? list.sort((x, y) => x.l - y.l)[0].w : Math.random() * TAU; } const sweep = TAU + ((end - PI / 2 - f) % TAU + TAU) % TAU;
    const list = { suplex: [[0, H.HOLD], [.2, H.LOAD], [.5, H.ARCH], [.8, H.ARCH], [1, H.HOLD]], shoulder: [[0, H.HOLD], [.4, H.LOAD], [.85, H.OVER], [1, H.OVER]], swing: [[0, H.HOLD], [.2, H.WHIRL], [1, H.WHIRL]], bomb: [[0, H.HOLD], [.42, H.LIFT], [.58, H.LIFT], [.96, H.HEAVE], [1, H.HEAVE]], heave: [[0, H.HOLD], [.5, H.LIFT], [.72, H.LIFT], [1, H.HEAVE]], toss: [[0, H.LOAD], [.6, H.LIFT], [1, H.LIFT]] }[kind];
    const g = look(a, q => { keys(q, list, u); if (kind === 'swing') { const s = sweep * u * 1.8; q[6] += Math.sin(s) * .3; q[8] += Math.cos(s) * .3; } }, { fast: 40 }), h = look(b, q => { const L = u < .15 && kind !== 'swing' ? H.TAKEN : H.LIMP; for (let i = 0; i < 26; i++) q[i] = L[i]; if (kind === 'swing') { q[0] = q[3] = -2.7; q[1] = .5; q[4] = -.5; q[6] = q[8] = -.05; q[7] = q[9] = .05; q[11] = -.1; } const s = Math.sin(clock * 31) * .05; q[0] += s; q[3] -= s; }, { limp: .5 }); h.legs = kind !== 'swing'; snd.whoosh?.(true);
    const put = (w, lie) => { b.p.set(c.x, c.y - mid, c.z); b.face = w; h.tilt = lie; }; let drum = 0;
    for (let t = 0; t < long; t += step) {
      u = Math.min(1, t / long); a.face = f;
      if (kind === 'suplex') { const v = part(u, .2, .78), e = v * v * (1.7 - .7 * v), z = e * PI * .93; c.copy(a.p).addScaledVector(F, far * .9 * Math.cos(z) - .7 * e).setY(G + lerp(mid + .12, .62 - .32 * part(u, .78, .92), e) + Math.sin(z) * 1.05); put(f + PI, e * PI * 1.22 + PI * .28 * flat(part(u, .78, .92))); g.tilt = -1.2 * flat(part(u, .26, .74)) * (1 - flat(part(u, .8, 1))); g.up = .3 * g.tilt; if (v >= 1 && !hit) { hit = true; crater(tmp2.copy(c).setY(G).clone(), 1.5); } }
      else if (kind === 'shoulder') { const d = near(end - f), v = flat(u / .4), k = flat(part(u, .18, .95)); a.face = f + d * v; tmp.set(Math.sin(a.face), 0, Math.cos(a.face)); c.copy(a.p).addScaledVector(tmp, -far * .95 * Math.cos(k * PI)).setY(G + mid + Math.sin(k * PI) * 1.1); if (k < .5) { tmp2.copy(a.p).addScaledVector(F, far).setY(G + mid); c.lerp(tmp2, 1 - flat(k * 2.6)); } put(f + PI + near(end - f - PI) * v, k * PI * 1.35); }
      else if (kind === 'swing') { const v = u * u * (1.6 - .6 * u), w = f + sweep * v, k = flat(part(u, 0, .25)); a.face = w; c.copy(a.p).addScaledVector(tmp.set(Math.sin(w), 0, Math.cos(w)), lerp(far, .58 + mid * .98, k)).setY(G + lerp(mid + .12, 1.08 + u * .3, k)); put(w + PI, -k * PI / 2); if (u > .35 && luck(step * 30)) burst(tmp.set(a.p.x, G + .08, a.p.z), 1, '#c9c2b4', 5, 2); if ((drum += step) > .3) { drum = 0; snd.whoosh?.(u > .5); } }
      else if (kind === 'toss') { const k = flat(u); c.copy(a.p).addScaledVector(F, far * (1 - .75 * k)).setY(G + lerp(mid, 2.2, k)); put(f + PI, -k * 1.4); }
      else { const bomb = kind === 'bomb', k = flat(part(u, 0, bomb ? .46 : .5)), e = part(u, .56, .96) ** 1.7, o = flat(part(u, .72, 1)); if (!bomb) a.face = f + near(end - f) * flat(part(u, .3, .7)); tmp.set(Math.sin(a.face), 0, Math.cos(a.face)); c.set(lerp(start.x, a.p.x, k), lerp(start.y, G + 2.1 * a.d.size, k), lerp(start.z, a.p.z, k)); c.addScaledVector(tmp, bomb ? Math.sin(e * PI / 2) * 1.25 - .2 * flat(part(u, .44, .56)) * (1 - e) : o * 1 - .25 * flat(part(u, .5, .72)) * (1 - o)); c.y = bomb ? lerp(c.y + Math.sin(k * PI) * .2, G + .3, e) : c.y + Math.sin(k * PI) * .25 - o * .2; put(a.face + PI, -k * PI / 2); if (bomb && e >= 1 && !hit) { hit = true; crater(tmp2.copy(c).setY(G).clone(), 1.9); } } yield;
    }
    const lie = h.tilt, n = { suplex: 34, bomb: 38, swing: 32, heave: 30, shoulder: 28, toss: 14 }[kind]; inside(b.p); b.p.y = Math.max(b.p.y, G); if (kind === 'suplex' || kind === 'bomb') { floored(a, b, n, f); return cheer(3); } if (kind === 'toss') { land(a, b, n, 'up', { k: 1 }); return yield* after(a, b, 2); }
    land(a, b, n, 'away', { k: 1.4, force: 1.5, from: tmp2.set(b.p.x - Math.sin(end), 0, b.p.z - Math.cos(end)).clone() }); if (b.st === 'fly') { b.spin = -lie; b.tip = lie; b.v.set(Math.sin(end) * 21, 5, Math.cos(end) * 21); } cheer(2); yield* pause(.25);
  }
  // Off the ground and about, without a hand on them. Some break it.
  function* psi(a, b) {
    yield* reach(a, b, 5, true); const from = Float32Array.from(a.jet.pose), breaks = nerve(b) < .24, G = ground(b.p); let t = 0, blow = 'raise', c = null; from.spin = 0; const cast = k => { blow = k; t = 0; const B = BLOWS[k]; c = { ...VANISH.P, blow: k, hits: B.hits || 1, long: B.long * 1.6, at: B.at }; }; cast('raise'); const g = look(a, q => { const r = act(q, c, Math.min(t, c.at * 1.3), from); g.spin = r.spin; g.tilt = r.flip; g.up = .18; }, { fast: 16 });
    const grip = (kind, long, x = 0, z = 0, y = 1.5, side = 1) => { b.lead = b.grip = null; b.st = 'hurt'; b.t = 0; b.stay = 9; b.hung = 0; b.air = true; b.psi = { kind, t: 0, long: long + .2, y: G + y, x, z, turn: side, swing: 0 }; }, glow = () => { for (const s of [0, 1]) { const l = balls[s], o = out({ p: a.p, yaw: a.face + g.spin, tilt: g.tilt, rise: g.up, size: a.d.size }, limb(a.jet.pose, s ? 'hR' : 'hL', tmp)); l.dye(hue(a)); l.g.visible = true; l.g.gather = 0; l.g.position.copy(o); l.g.scale.setScalar(.1); } };
    const hold = function* (s) { for (let x = 0; x < s && b.hp > 0; x += step) { t += step; face(a, b.p); glow(); yield; } }; face(a, b.p); snd.notes?.([[180, 420, 0, .5]], 'sine', .07); grip('lift', .6); yield* hold(.6);
    if (breaks) { dark(); say('wave', b); look(b, q => gather(q, 1, clock, .8)); yield* pause(.2); look(b, q => fling(q, 1, clock), { fast: 30 }); pulse(5.5, b.p.clone().setY(b.p.y + 1), hue(b), b.p); cheer(3); if (gap(a, b) < 7) land(b, a, 20, 'away', { k: 1.3, force: 1.3 }); else stare(a); return yield* pause(.3); }
    for (let i = 0, s = luck(.5) ? 1 : -1; i < 2 + (luck(.5) ? 1 : 0) && b.hp > 0; i++, s = -s) { const k = any(i ? ['side', 'side', 'twist', 'crush'] : ['side', 'twist']); cast(k === 'side' ? 'flick' : k); const w = a.face + PI / 2 * s; grip(k, .42, k === 'side' ? Math.sin(w) * 13 : 0, k === 'side' ? Math.cos(w) * 13 : 0, 1 + Math.random() * .9, s); snd.whoosh?.(true); bruise(b, k === 'crush' ? 9 : 5); inside(b.p); yield* hold(.42); }
    if (b.hp <= 0) return; const down = luck(.55); cast(down ? 'slam' : 'sling'); yield* hold(.16); if (down) land(a, b, 24, 'down', { k: 1.4 }); else land(a, b, 24, 'away', { k: 1.4, force: 1.6 }); yield* hold(.3);
  }

  /* ---------- what one of them does about it ---------- */
  // Enough: everything flies off them.
  function* wave(f, o) { say('wave', f); look(f, q => gather(q, 1, clock, .9), { fast: 26 }); for (let t = 0; t < .34; t += step) { if (luck(step * 30)) burst(tmp.copy(f.p).setY(f.p.y + .2), 1, hue(f)[0], 2, 7); yield; } look(f, q => fling(q, 1, clock), { fast: 34 }); pulse(6, f.p.clone().setY(f.p.y + 1), hue(f), f.p); crash.front(f.p.clone().setY(ground(f.p) + .1), UP, 5, hue(f)[1], .5); snd.boom?.(.8); freeze(.04, .2); cheer(3); if (gap(f, o) < 5) land(f, o, 16, 'away', { k: 1.2, force: 1.35 }); yield* pause(.32); }
  // Nearly done for, and now they mean it.
  function* rise(f, o) {
    say('rise', f); if (gap(f, o) < 4 && o.st === 'chase') { yield* sway(f, 'flip', 1, .42, away(f.p, 5)); } face(f, o.p); if (o.st === 'chase') { stare(o); face(o, f.p); } const long = 1.25; look(f, q => { gather(q, Math.min(1, f.t * 4), clock); const u = clamp(f.t / long, 0, 1); q[11] -= .4 * u; q[16] -= .35 * u; q[25] = .4 + .6 * u; }); f.t = 0; f.stay = long; f.rise = { took: 0, level: 9, need: 1e9, beat: 0, real: 0 }; snd.noise?.('lowpass', 420, 60, 1.3, .35); let beat = 0;
    for (let t = 0; t < long; t += step) { f.t = t; if ((beat -= step) <= 0) { beat = .4; ring(f.p, 3.8 + t * 2, .5, .45, hue(f)[0], false); freeze(0, .05 + .05 * t); } if (luck(step * 30)) burst(tmp.set(f.p.x + Math.random() * 4 - 2, ground(f.p) + .1, f.p.z + Math.random() * 4 - 2), 1, '#c9c2b4', .4, 9, 1.1); yield; }
    f.rise = null; f.lit = LIT; look(f, q => fling(q, 1, clock), { fast: 34 }); pulse(7, f.p.clone().setY(f.p.y + 1), hue(f), f.p); dent(f.p.clone(), 2.2); snd.boom?.(1); freeze(.05, .26); cheer(5); if (gap(f, o) < 5.5) land(f, o, 10, 'away', { k: 1, force: 1.2 }); yield* pause(.4);
  }
  // Off the wall, and straight back.
  function* rebound(f, o) {
    const s = f.splat; if (s?.in) f.p.addScaledVector(s.n, s.in + .02); f.splat = null; f.open = 0; say('back', f); still(f, COIL, { fast: 40 }); face(f, o.p); ring(f.p, .3, 2.6, .35, hue(f)[0], false); yield* pause(.16); const g = still(f, DART, { fast: 40 }); g.tilt = .75; g.low = false; snd.whoosh?.(true); const slips = o.st === 'chase' && nerve(o) < .28;
    for (let t = 0; t < .9 && gap(f, o) > 1.3; t += step) { face(f, o.p); const l = gap(f, o), go = Math.min(l - 1.2, 25 * step); f.p.x += Math.sin(f.face) * go; f.p.z += Math.cos(f.face) * go; f.p.y = Math.max(ground(f.p), lerp(f.p.y, o.p.y + .2, Math.min(1, go / l * 2))); inside(f.p); if (luck(step * 40)) burst(tmp.copy(f.p).setY(f.p.y + 1), 1, hue(f)[1], 1, 2, .8); yield; }
    if (slips) { yield* sway(o, 'whirl', 1, .36, beside(o.p, f.face + PI / 2, 1.1)); return yield* send(o, f, 22); } yield* lash(f, o, any(['straight', 'side']), 'away', 27, { air: true, k: 1.5, force: 1.4 });
  }
  function* counter(f, o, left) { const s = left ? 1 : -1; face(f, o.p); yield* sway(f, any(['under', 'back', 'slip', 'whirl']), s, .32); if (!luck(ANSWER) || o.hp <= 0) return; say('counter', f); if (luck(.4)) { hop(f, beside(o.p, o.face + PI, 1.1)); face(f, o.p); } yield* send(f, o, 21); }

  const MOVES = { trade, beam, volley, rush, meteor, grab, psi };
  function play(g) { now = { g, t: 0 }; for (const f of pair) if (!f.grip) f.cd = Math.max(f.cd, .5); }
  function drop() { now = then = null; dark(); for (const f of pair) if (f.grip || f.rise) { free(f); if (f.hp <= 0) { f.st = 'hurt'; f.t = 0; f.stay = 9; } } }
  const up = f => f.hp > 0 && (f.st === 'chase' || f.st === 'wind' || f.st === 'strike');
  return {
    get on() { return !!now || !!then; }, get said() { return saidT > 0 ? said : ''; }, drop, moves: Object.keys(MOVES),
    begin(a, b) { make(); drop(); pair = [a, b]; off = false; last = said = ''; saidT = rest = 0; moved = true; for (const f of pair) Object.assign(f, { fed: 0, waveT: 8 + Math.random() * 8, backT: 0, risen: false, lit: 0, glow: hue(f) }); },
    end() { drop(); for (const f of pair) f.lit = 0; off = true; pair = []; },
    // For looking at one of them: this move, by a.
    show(k, a) { drop(); const b = foe(a); say(k, a); play(({ wave, rise, rebound })[k]?.(a, b) || (NAMES[k] && THROWS.street.concat('bomb', 'heave', 'toss').includes(k) ? hurl(a, b, k) : MOVES[k](a, b))); },
    // It is a's turn. True: they do something from here, or else it is a string of blows.
    next(a) {
      const b = foe(a); if (off || now || !b || a.air || b.air || !luck(OFTEN[moved ? 1 : 0])) { moved = false; return false; } const l = Object.entries(LIKES[a.who.style] || LIKES.street).filter(([k]) => k !== last); let s = Math.random() * l.reduce((x, y) => x + y[1], 0); const k = (l.find(x => (s -= x[1]) <= 0) || l[0])[0]; last = k; moved = true; say(k, k === 'trade' ? null : a); play(MOVES[k](a, b)); return true;
    },
    // A blow of a is about to land on b. True: it does not.
    slips(a, b, left) { if (off || now || then || b.st !== 'chase' || b.air || b.blockT > 0 || nerve(b) > SLIP) return false; then = () => counter(b, a, left); b.duck = b.duck0 = .1; b.way = 'slip'; b.sway = left; return true; },
    // The last blow of a string has landed.
    landed(a, b) { if (!off && !now && b.st === 'fly' && b.hp > 0 && luck(AFTER)) then = () => after(a, b); },
    tick(dt) {
      if (off) return; step = dt; clock += dt; saidT -= dt; for (const f of pair) { f.waveT -= dt; f.backT -= dt; if (f.lit > 0) f.lit = Math.max(0, f.lit - dt); f.fed = f.st === 'hurt' && !f.air && !f.psi ? f.fed + dt : f.st === 'chase' ? Math.max(0, f.fed - dt * .5) : f.fed; }
      if (pair.some(f => f.hp <= 0)) return drop(); if (then) { const g = then; then = null; play(g()); }
      if (!now) for (const f of pair) {
        const o = foe(f); if (f.splat?.k === 'wall' && f.splat.t > .2 && !f.splat.seen) { f.splat.seen = true; if (f.backT <= 0 && up(o) && luck(BACK)) { f.backT = 7; play(rebound(f, o)); break; } }
        if (f.fed > FED && f.waveT <= 0 && up(o) && gap(f, o) < 4) { f.fed = 0; f.waveT = 18; play(wave(f, o)); break; } if (!f.risen && f.hp < f.d.hp * LOW && f.st === 'chase' && !f.air && o.st !== 'strike' && o.st !== 'wind') { f.risen = true; if (luck(.8)) { play(rise(f, o)); break; } }
      }
      if (!now) return; for (const f of pair) if (f.grip?.low) f.p.y = Math.max(ground(f.p), f.p.y - 12 * dt); /* nobody stands on air */ now.t += dt; if (now.g.next().done || now.t > LONGEST) drop();
    }
  };
}
