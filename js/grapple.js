// Punch and Kick together: you grab whoever is in front of you and throw them. A grab does not care whether they duck, slip away or hide behind
// a shield. What they can do is tear loose, or turn it round on you, and then a key lights up. The strong ones take your hands instead: both of
// you push, both of you power up, and whoever gives way goes flying. They may grab you as well. What you do with them once you have them depends on
// your style (MOVES). Somebody who was reeling is a weapon: you warp from one of the others to the next and hit them with whoever you hold, or slam them
// from side to side if nobody else is near.
import * as THREE from 'three';
import { clamp, lerp } from './core.js';
import { key, btn } from './binds.js';
import { pose } from './kata.js';
import { girth, into, reachFor } from './impact.js';
import { Flame, Storm } from './aura.js';
import { nameOf } from './riposte.js';
import { gear } from './shop.js';

const V = THREE.Vector3, UP = new V(0, 1, 0), PI = Math.PI, flat = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, part = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
export const TOGETHER = .1; // seconds between the two keys at most
// What each kind does about it. loose: how often they tear free, turn: how often they turn it round, grab: how often they go for you, hit: what their throw does.
const WHO = { man: { loose: .14, turn: .16, grab: .16, hit: 15, hands: .16 }, captain: { loose: .14, turn: .26, grab: .22, hit: 17, hands: .5 }, soldier: { loose: .12, turn: .28, grab: .26, hit: 21, hands: 1 }, shield: { loose: .22, turn: .1, grab: .12, hit: 13, hands: .15 }, rifle: { loose: .14, turn: .1, grab: 0, hit: 11, hands: .1 }, outlaw: { loose: .16, turn: .12, grab: .08, hit: 12, hands: .1 },
  stalker: { loose: .2, turn: .22, grab: .14, hit: 14, hands: .3 }, blade: { loose: .14, turn: .2, grab: .12, hit: 14, hands: .25 }, warden: { loose: 0, turn: 0, grab: .2, hit: 18, hands: 1 }, elder: { loose: 0, turn: 0, grab: .24, hit: 22, hands: 1 }, colossus: { loose: 0, turn: 0, grab: .2, hit: 25, hands: 1 } };
const REST = { loose: .12, turn: .08, grab: 0, hit: 10, hands: 0 }, HARDER = [.8, 1, 1.25], GAP = [11, 8.5, 6.5], REACH = .32, BIG = 3.4, WEAK = .3, HEFT = { man: .5, hulk: .22, warden: .3, ram: .3, elder: .2, colossus: .15 }, OPEN = .3, WORN = .2, STRONG = .25, SLOW = 1.5, DRINK = [0, 1.5, 2.2, 2.9, 2.9], GAIN = [0, 12, 24, 35, 45]; // HEFT: how likely you get hold of somebody big at all, and how much likelier it is when they are open or reeling, below two fifths of their health, and when you are at full power. SLOW: how much longer it takes to lift them. The others: how little health somebody must have left before you can drain them, and by rank how long it takes and what it gives you
// What you do when you steer nowhere in particular, by style: on the ground, and up in the air. Somebody big only goes over your head or down on their back.
const MOVES = { street: [['suplex', 'shoulder', 'swing'], ['swing', 'shoulder']], cyclone: [['whip', 'swing'], ['swing']], flurry: [['drum', 'drum', 'shoulder'], ['drum']], titan: [['bomb', 'bomb', 'heave'], ['heave']], mind: [['psi'], ['psi']] };
const CLUB = .8, DAZED = .35, NEAR = 14, LEG = .4, MEET = .5, SLAM = .34, REST_ = .07; // how often somebody who reels becomes a weapon, and somebody only just hit; how far off the others may be; seconds for one swing at somebody, how far into it it lands, seconds for one slam, and how long it lies there
const ARMS = [['shL', 'elL', 'wrL', 'shR', 'elR', 'wrR'], ['upperarml', 'lowerarml', 'handl', 'upperarmr', 'lowerarmr', 'handr']];

/* ---- how it looks ---- */
const GO = pose({ aL: -1.42, sL: .42, eL: -.42, aR: -1.42, sR: -.42, eR: -.42, tL: -.95, kL: .95, tR: .72, kR: .3, bob: -.16, lean: .42, turn: 0, nod: -.3, fR: .6, gL: .15, gR: .15, shout: .4 });
const HOLD = pose({ aL: -1.2, sL: .1, eL: -.7, aR: -1.2, sR: -.1, eR: -.7, tL: -.6, kL: .75, tR: .45, kR: .4, bob: -.12, lean: .16, turn: 0, gL: 1, gR: 1, nod: 0 });
const LOAD = pose({ aL: -1.9, sL: .15, eL: -1.2, aR: -1.9, sR: -.15, eR: -1.2, tL: -.85, kL: 1.35, tR: -.5, kR: 1.35, bob: -.24, lean: .62, turn: 0, nod: -.2, gL: 1, gR: 1, shout: .4 });
const OVER = pose({ aL: -.95, sL: .1, eL: -.2, aR: -.95, sR: -.1, eR: -.2, tL: -.95, kL: .9, tR: .35, kR: .55, bob: -.2, lean: 1.0, turn: .1, nod: -.35, gL: .3, gR: .3, shout: 1 });
const WHIRL = pose({ aL: -1.45, sL: -.14, eL: -.08, aR: -1.45, sR: .14, eR: -.08, tL: -.75, kL: 1.0, tR: -.15, kR: .85, oL: .3, oR: -.3, bob: -.16, lean: -.3, turn: 0, nod: .1, gL: 1, gR: 1, shout: .6 });
const LIFT = pose({ aL: -2.85, sL: .22, eL: -.25, aR: -2.85, sR: -.22, eR: -.25, tL: -.4, kL: .55, tR: .2, kR: .3, oL: .16, oR: -.16, bob: -.05, lean: -.12, turn: 0, nod: -.45, gL: .4, gR: .4, shout: .7 });
const HEAVE = pose({ aL: -1.1, sL: .1, eL: -.05, aR: -1.1, sR: -.1, eR: -.05, tL: -1.05, kL: 1.0, tR: .7, kR: .2, bob: -.2, lean: .75, turn: 0, nod: -.5, fR: .6, gL: .1, gR: .1, shout: 1 });
const LIMP = pose({ aL: -.5, sL: .75, eL: -.5, aR: -.4, sR: -.8, eR: -.6, tL: -.35, kL: .6, tR: .1, kR: .7, bob: 0, lean: .12, turn: 0, side: 0, nod: .2, fL: .7, fR: .6, gL: .2, gR: .2, shout: .7 });
const TAKEN = pose({ aL: -1.25, sL: -.1, eL: -1.35, aR: -1.25, sR: .1, eR: -1.35, tL: -.55, kL: .9, tR: -.2, kR: .95, bob: 0, lean: -.12, turn: 0, nod: .15, fL: .7, fR: .7, gL: 1, gR: 1, shout: .5 });
const PUSH = pose({ aL: -1.5, sL: .3, eL: -.7, aR: -1.5, sR: -.3, eR: -.7, tL: -.82, kL: .92, tR: .62, kR: .14, oL: .14, oR: -.14, bob: -.18, lean: .34, turn: 0, side: 0, nod: -.2, look: 0, fR: .55, gL: .62, gR: .62, shout: .55 });
const DRAW = pose({ aL: -.2, sL: .35, eL: -1.5, aR: -1.45, sR: -.1, eR: -.2, tL: -.7, kL: .8, tR: .45, kR: .25, oL: .1, oR: -.1, bob: -.12, lean: .12, turn: .25, nod: -.05, fR: .5, gL: 1, gR: 0 });
const ARCH = pose({ aL: -2.5, sL: .2, eL: -.5, aR: -2.5, sR: -.2, eR: -.5, tL: .1, kL: 1.2, tR: .1, kR: 1.2, bob: -.1, lean: -.55, turn: 0, nod: -.5, fL: .5, fR: .5, gL: .8, gR: .8, shout: 1 });
const FIST = pose({ aL: -1.35, sL: .1, eL: -.5, aR: -.7, sR: -.25, eR: -2.1, tL: -.6, kL: .75, tR: .45, kR: .4, bob: -.12, lean: .14, turn: 0, nod: 0, gL: 1, gR: 1, shout: .3 });
const FLOAT = { tL: -.5, kL: 1.0, tR: .22, kR: .95, bob: 0, fL: .6, fR: .6 };
// The arms of a monster or a machine: left and right, shoulder, elbow and wrist. sh: how high the shoulders are, len: how long an arm is. A person has none of these but may use them.
export function armsOf(a) {
  if (a.jet) { const z = a.d.size; return { sh: 1.42 * z, len: .62 * z }; } const n = a.beast?.names, l = n && ARMS.find(l => l.every(x => n.includes(x))); if (!l) return null; const b = l.map(x => a.beast.bones[n.indexOf(x)]); a.beast.mesh.updateWorldMatrix(true, true); const p = b.map(o => o.getWorldPosition(new V())); let sh = (p[0].y + p[3].y) / 2 - a.p.y; if (!(sh > .5 && sh < 9)) sh = a.h * .72; return { bones: b, sh, len: p[0].distanceTo(p[1]) + p[1].distanceTo(p[2]) };
}
// One arm (0 left, 1 right) to a place: elbow and shoulder turn a little at a time until the hand is there. F: the way between the two of you.
const pB = new V(), pE = new V(), pT = new V(), wQ = new THREE.Quaternion(), pQ = new THREE.Quaternion(), dQ = new THREE.Quaternion();
export function bendArm(a, arms, n, F, to) {
  const [sh, el, wr] = arms.bones.slice(n * 3, n * 3 + 3), w = n ? 1 : -1; if (!n) a.beast.mesh.updateWorldMatrix(true, true); el.getWorldPosition(pE); dQ.setFromAxisAngle(F, w * -.55); sh.getWorldQuaternion(wQ).premultiply(dQ); sh.parent.getWorldQuaternion(pQ).invert(); sh.quaternion.copy(pQ.multiply(wQ)); sh.updateWorldMatrix(false, true);
  for (let n = 0; n < 9; n++) for (const b of n < 1 ? [sh] : [el, sh]) { b.getWorldPosition(pB); wr.getWorldPosition(pE); if (pE.distanceTo(to) < .02) return; dQ.setFromUnitVectors(pE.sub(pB).normalize(), pT.copy(to).sub(pB).normalize()); b.getWorldQuaternion(wQ).premultiply(dQ); b.parent.getWorldQuaternion(pQ).invert(); b.quaternion.copy(pQ.multiply(wQ)); b.updateWorldMatrix(false, true); }
}
const mix = (q, A, B, u) => { for (let i = 0; i < 26; i++) q[i] = lerp(A[i], B[i], u); };
// From one pose through the next without stopping at any of them: only where a joint turns back or holds still does it come to rest.
const slope = (l, i, j) => { if (i < 1 || i > l.length - 2) return 0; const a = (l[i][1][j] - l[i - 1][1][j]) / (l[i][0] - l[i - 1][0]), b = (l[i + 1][1][j] - l[i][1][j]) / (l[i + 1][0] - l[i][0]); return a * b > 0 ? 2 * a * b / (a + b) : 0; };
const keys = (q, l, t) => { let i = 1; while (i < l.length - 1 && t > l[i][0]) i++; const A = l[i - 1], B = l[i], d = B[0] - A[0], u = part(t, A[0], B[0]), v = u * u, w = v * u; for (let j = 0; j < 26; j++) q[j] = (2 * w - 3 * v + 1) * A[1][j] + (w - 2 * v + u) * d * slope(l, i - 1, j) + (3 * v - 2 * w) * B[1][j] + (w - v) * d * slope(l, i, j); };

export function createGrapple({ me, pl, live, foes, world, grade, hard, focus, snd, soft, films, near3, hint, say, freeze, burst, pop, ring, dent, damage, hurt, nearest, off, wish, add, busy, body, tint, cheer, crash, warped, moved, aim, flat: flatten }) {
  const flames = [new Flame(), new Flame()], storms = [new Storm(), new Storm()]; for (const f of flames) add(f.g); for (const s of storms) add(s.g);
  const M = new V(), F = new V(), S = new V(), tmp = new V(), tmp2 = new V(), c0 = new V(), mine = { p: null, yaw: 0, tilt: 0, rise: 0, size: 1 }, his = { ...mine }; let now = null, gap = 5, told = 0, taught = 0, shot = 0;
  const who = a => WHO[a.kind] || REST, turn = (a, b) => Math.atan2(b.x - a.x, b.z - a.z), near = w => Math.atan2(Math.sin(w), Math.cos(w)), size = a => a.jet ? a.d.size : 1, tall = a => a.h * size(a), pivot = a => a.jet ? .95 * a.d.size : a.d.walks ? 1.2 : .55;
  const FREE = ['chase', 'wind', 'strike', 'hurt', 'down', 'fly'], can = a => live(a) && FREE.includes(a.st) && !a.d.fixed && a.kind !== 'ray' && !a.nova && !(a.rise?.level > 2) && a.hp > 0;
  const armed = a => { if (a.jet) return true; const n = a.beast?.names; return !!n && ARMS.some(l => l.every(x => n.includes(x))); };
  // Bosses, once they are nearly done for: a grab takes what is left of their power.
  // Whom you can drain, by how far you have learned it at the outfitter: 1 small ones, 2 strong ones your size, 3 big ones, 4 bosses.
  const rank = a => a.boss || a.kind === 'elder' || a.kind === 'colossus' ? 4 : a.big ? 3 : a.called || a.d.hard || a.kind === 'captain' || a.kind === 'soldier' ? 2 : 1;
  const ready = a => can(a) && a.hp < a.d.hp * WEAK, weak = a => gear.drain >= rank(a) && ready(a);
  // Their middle at c, turned and tipped.
  function place(a, c, face, tilt) { a.p.set(c.x, c.y - pivot(a), c.z); a.face = face; a.v.set(0, 0, 0); a.grip.tilt = tilt; }
  function take(a, look) { a.lead = () => now?.a === a; a.st = 'led'; a.t = 0; a.move = ''; a.mark = a.rip = a.grab = null; a.beam = null; a.duck = a.fade = a.blockT = 0; a.dodge = null; a.air = true; a.thrown = false; a.v.set(0, 0, 0); if (a.ring) { a.ring.life = 0; a.ring = null; } a.grip = { tilt: 0, fast: 18, pose: look }; }
  function free(a, st = 'chase', stay = .3) { arm(a, true); a.lead = a.grip = null; a.st = st; a.t = 0; a.stay = stay; a.move = st === 'strike' && a.swat ? 'charge' : ''; if (st === 'strike' && a.man) { a.seq = []; a.i = a.ct = 0; } a.wary = 1.5; a.cd = Math.max(a.cd, .9); a.tip = 0; if (a.jet) a.jet.tilt = 0; }
  // Guns and shields hang aside while both hands are busy.
  function arm(a, back) { const j = a.jet; if (!j?.gun) return; if (back) { if (a.kit0) { [j.gun.visible, j.wall.visible, j.plate.visible] = a.kit0; a.kit0 = null; } } else { a.kit0 ||= [j.gun.visible, j.wall.visible, j.plate.visible]; j.gun.visible = j.wall.visible = j.plate.visible = false; } }
  const still = () => { me.atk = me.chase = me.lunge = null; me.str = ''; me.buf = me.chainT = me.charge = me.cast = me.dash = me.duck = me.holdP = 0; me.want.blast = me.want.tower = false; me.tall = false; };

  /* ---- you grab them ---- */
  const rim = a => Math.max(a.r * .7, a.big && a.beast ? girth(a, Math.atan2(pl.p.x - a.p.x, pl.p.z - a.p.z)) - .1 : 0); // how near your hands have to come
  function go() {
    if (now?.st === 'held') return loose(); if (now || busy() || me.stun > 0 || me.knockT > 0 || me.cool.grab > 0) return false; still(); me.cool.grab = .55; me.go++; const a = nearest(BIG) || null; now = { st: 'reach', a: a && can(a) ? a : null, no: a && !can(a) ? a : null, t: 0, real: 0, from: Float32Array.from(body().pose) }; if (now.a) pl.face = turn(pl.p, now.a.p); else if (!wish.lengthSq()) pl.face = pl.yaw + PI; snd.whoosh?.(false); return true;
  }
  function caught(a) {
    const h = now, slips = a.duck > 0, w = who(a), k = HARDER[grade()], shaky = a.open > 0 || a.st === 'hurt' || a.st === 'down' || a.st === 'fly', up = a.st === 'wind' && a.move === 'grab';
    if (a.kind === 'colossus' && !(me.lit > 0) && !weak(a)) { now = null; me.stun = .35; me.knock.copy(pl.p).sub(a.p).setY(0).normalize().multiplyScalar(9); me.knockT = .2; a.cd = Math.min(a.cd, .4); say('Too heavy'); hint(`${nameOf(a)} is too heavy to grab, unless you are at full power.`, 3); snd.hit?.(.6); return; }
    if (weak(a) && (rank(a) > 1 || !wish.lengthSq() && !me.up)) return drain(a); /* steer or jump and a small one is thrown as ever */
    if (a.big && Math.random() > Math.min(.9, ((HEFT[a.kind] ?? .25) + (a.open > 0 || a.stagger > 0 || a.st === 'down' ? OPEN : 0) + (a.hp < a.d.hp * .4 ? WORN : 0) + (me.lit > 0 ? STRONG : 0)) * gear.hold / k)) return shrug(a); if (a.big) me.cool.grab = 1.4; snd.hit?.(.5); freeze(.04, .1); burst(tmp.copy(a.p).setY(a.p.y + Math.min(1.3, tall(a) * .6)), 7, '#ffe2a0', 4, 3, .7); if (slips) say('Caught mid-dodge'); cheer?.(1);
    if (armed(a) && (a.big || up || !shaky && Math.random() < (hard(a) ? Math.max(.6, w.hands) : w.hands * k))) return clasp(a);
    if (a.big && !(me.lit > 0) && a.kind !== 'ram' && a.kind !== 'hulk') { now = null; return; }
    const reeling = a.stagger > 0 || a.open > .25 || a.st === 'down' ? CLUB : a.st === 'hurt' ? DAZED : 0; a.stagger = 0; h.club = !a.big && Math.random() < reeling;
    take(a, q => { for (let i = 0; i < 26; i++) q[i] = h.st === 'hold' ? TAKEN[i] : LIMP[i]; if (h.H || h.st === 'swing') { q[0] = q[3] = -2.7; q[1] = .5; q[4] = -.5; q[6] = q[8] = -.05; q[7] = q[9] = .05; q[11] = -.1; } const s = Math.sin(h.t * 31) * .05; q[0] += s; q[3] -= s; a.grip.legs = !(h.H || h.st === 'swing'); });
    Object.assign(h, { st: 'hold', a, t: 0, f: turn(pl.p, a.p), long: a.big ? .34 : .2, y: pl.p.y, at: a.p.clone().setY(a.p.y + pivot(a)) }); weigh(a); const r = Math.random() * gear.hold / k / (shaky ? .25 : 1) / (a.hp < a.d.hp * .3 ? .6 : 1); h.fate = h.club ? '' : r < w.turn ? 'turn' : r < w.turn + w.loose ? 'loose' : '';
  }
  // Somebody big does not let you: they shake you off, and for a moment you stand there.
  let shrugs = 0; function shrug(a) {
    now = null; me.stun = .32; me.cool.grab = 2; tmp.copy(pl.p).sub(a.p).setY(0).normalize(); me.knock.copy(tmp).multiplyScalar(12); me.knockT = .24; a.wary = 1; if (a.st === 'chase') a.cd = Math.min(a.cd, .35); const p = tmp2.copy(a.p).addScaledVector(tmp, girth(a, Math.atan2(tmp.x, tmp.z), .8, 1.6)).setY(pl.p.y + 1.2).clone(); crash.hit(p, tmp.clone(), 1.5); snd.hit?.(.7); snd.boom?.(.4); freeze(.05, .16); say('Shaken off');
    if (shrugs++ < 3) hint(`${nameOf(a)} is hard to get hold of. Make it stagger or wear it down first, or grab at full power.`, 4);
  }
  // Which way they go: up with Jump, down from the air, over your shoulder when you steer away from them, and otherwise round and round and off.
  // How far their front and their back are from their middle, for as long as you hold them.
  function weigh(a) { const h = now; h.front = a.beast ? girth(a, a.face, .3, 1.8) : 0; h.back = a.beast ? girth(a, a.face + PI, .3, a.h, .5) : a.r * .1; }
  const near2 = a => Math.max(a.r * .75, .3, (now?.front || 0) - .16) + .42; // as near as you fit
  function pick() {
    arm(now.a); const h = now, a = h.a, want = wish.lengthSq() > .02 ? Math.atan2(wish.x, wish.z) : null, ahead = want === null || Math.cos(want - h.f) > .8, back = !ahead && Math.cos(want - h.f) < -.25, low = off() < .8, air = off() > 1.3 && !pl.fly; h.t = 0; h.at.copy(a.p).setY(a.p.y + pivot(a)); h.mark = null;
    if (h.club && !me.up && !back) { const l = around(a); if (l.length && gear.warp && gear.grip && !(me.warpC > 0) ? club(l) : low && pound()) return; }
    const own = MOVES[me.style.id] || MOVES.street, any = l => l[Math.random() * l.length | 0]; h.st = me.up ? 'toss' : air ? 'slam' : a.big ? low && Math.random() < (me.style.id === 'titan' ? .75 : .4) ? 'bomb' : 'heave' : back ? 'shoulder' : ahead ? any(own[low ? 0 : 1]) : 'swing';
    if (ahead && !['toss', 'slam', 'suplex', 'bomb'].includes(h.st)) h.mark = target(a); h.end = h.mark ? h.mark.w : want ?? h.f; if (h.st === 'suplex' || h.st === 'bomb') h.end = h.f; if (h.st === 'psi') room(h);
    if (h.st === 'swing' || h.st === 'whip') { const to = h.end + (h.st === 'whip' ? PI : 0); h.sweep = 2 * PI + ((to - PI / 2 * (h.st === 'whip' ? 0 : 1) - h.f) % (2 * PI) + 2 * PI) % (2 * PI); if (h.sweep > 3.4 * PI) h.sweep -= 2 * PI; if (me.style.id === 'cyclone' && h.st === 'swing') h.sweep += 2 * PI; h.struck = new Set([a]); }
    h.long = { shoulder: .56, swing: .42 + (h.sweep || 0) * .085, toss: .42, slam: .42, heave: .92, suplex: .78, whip: .66 + (h.sweep || 0) * .07, drum: 1.02, bomb: .86, psi: 1.75 }[h.st] * (a.big ? SLOW : 1); if (['suplex', 'whip', 'drum', 'bomb', 'psi'].includes(h.st)) say(NAMES[h.st]); snd.whoosh?.(true);
  }
  /* ---- where they go, and whom you hit with them ---- */
  const fit = b => live(b) && b.hp > 0 && !b.toss && b.st !== 'led' && b.st !== 'fly', around = (a, R = NEAR) => foes.filter(b => b !== a && fit(b) && b.p.distanceTo(pl.p) < R && Math.abs(b.p.y - pl.p.y) < (pl.fly ? 6 : 2.6)).sort((x, y) => x.p.distanceTo(pl.p) - y.p.distanceTo(pl.p));
  const open = (from, w, l) => { const W = world(); for (let r = .8; r < l; r += .5) if (W.solid(from.x + Math.sin(w) * r, from.y + 1.1, from.z + Math.cos(w) * r)) return r; return 0; };
  // Whoever is nearest with nothing in between, or else a wall to throw them at. Null: just off somewhere.
  function target(a) {
    for (const b of around(a, 13)) { const w = turn(pl.p, b.p); if (b.p.distanceTo(pl.p) > 1.6 && !open(pl.p, w, b.p.distanceTo(pl.p) - b.r)) return { w, b }; }
    let o = null; for (let i = 0; i < 16; i++) { const w = i / 16 * 2 * PI, r = open(pl.p, w, 9); if (r > 2 && (!o || r < o.r)) o = { w, r }; } return o;
  }
  const bruise = n => { const a = now.a; a.hp = Math.max(1, a.hp - n * (now.won ? 1.5 : 1)); a.bar.visible = true; a.pop = .5; a.calm = 0; focus.fill(.02); };
  // A body meets the ground at p. k: how hard. Anybody standing there feels it too.
  function thump(p, k, n = 0) { const a = now.a; crash.land(p, k); burst(tmp.copy(p).setY(p.y + .1), Math.round(10 + 6 * k), '#c9c2b4', 8, 5, 1.2); ring(p, .35, 2 + 1.5 * k, .4, '#ffd9a0', false); if (off() < 1) dent(p.clone(), 1 + .8 * k); snd.boom?.(Math.min(1, .35 + .3 * k)); snd.hit?.(.8); freeze(.05, .13); if (n) for (const b of [...foes]) if (b !== a && fit(b) && b.p.distanceTo(p) < 1.6 + k + b.r) damage(b, n, p, b.big ? '' : 'away', .8); }
  const arm_ = a => (a.d.walks || a.jet ? pivot(a) : a.r) * .98; // from their ankles to their middle
  // Held by the ankles at H. w: which way, lie: how far they are tipped over that way (0 is straight up over your hands, half a turn is hanging down).
  function dangle(H, w, lie, flip) { const h = now, a = h.a, l = arm_(a); (h.H ||= new V()).copy(H); c0.copy(H); c0.y += Math.cos(lie) * l; c0.x += Math.sin(w) * Math.sin(lie) * l; c0.z += Math.cos(w) * Math.sin(lie) * l; if (flip) place(a, c0, w, lie); else place(a, c0, w + PI, -lie); }
  // Over your head from behind to in front. lie: -1.6 behind you on the ground, 0 above you, 1.6 in front.
  const overhead = (w, lie) => { const c = Math.max(0, Math.cos(lie)), s = Math.sin(lie); return tmp.set(pl.p.x + Math.sin(w) * s * .55, pl.p.y + .3 + 1.6 * c ** .7, pl.p.z + Math.cos(w) * s * .55); };
  // Where you have to stand to reach b with somebody in your hands. False: there is no room.
  function stand(b, o, l) {
    const W = world(), w0 = turn(b.p, pl.p), high = b.p.y - W.floor(b.p.x, b.p.z, b.p.y + .6) > 1, R = b.r + .55 + l; for (const r of [R, R * .8]) for (const t of [0, .5, -.5, 1, -1, 1.7, -1.7, 2.5, -2.5, PI]) { const w = w0 + t; o.set(b.p.x + Math.sin(w) * r, b.p.y, b.p.z + Math.cos(w) * r); if (!high) { const f = W.floor(o.x, o.z, b.p.y + .8); if (Math.abs(f - b.p.y) > 1.2) continue; o.y = f; } if (!W.solid(o.x, o.y + .2, o.z) && !W.solid(o.x, o.y + .9, o.z) && !W.solid(o.x, o.y + 1.6, o.z) && !open(o, w + PI, r - b.r)) return true; } return false;
  }
  // From one to the next, two to four of them, and every one is hit with whoever you hold.
  function club(l) { const h = now; h.st = 'club'; h.long = 1e9; h.all = 2 + (Math.random() * 3 | 0); h.done = new Set(); h.n = 0; if (leg()) { me.warpC = gear.pause; say('Human club'); return true; } h.st = 'hold'; return false; }
  function leg() {
    const h = now, a = h.a, to = new V(); if (h.n >= h.all) return false; const l = around(a, NEAR + 4).filter(b => !h.done.has(b)); while (l.length) {
      const b = l.shift(); h.done.add(b); if (!stand(b, to, arm_(a))) continue; const from = pl.p.clone(), was = a.p.clone(), last = !l.length || h.n === h.all - 1; if (from.distanceTo(to) > .8) { warped(null, from, to); snd.noise?.('bandpass', 3200, 700, .12, .2, 2); } pl.p.copy(to); pl.v.set(0, 0, 0); moved(from); if (was.distanceTo(b.p) > 3) warped(a, was, b.p.clone().lerp(to, .5));
      Object.assign(h, { b, t: 0, y2: to.y, w: turn(to, b.p), s: h.n % 2 ? -1 : 1, over: last && !b.big && !pl.fly && off() < .8, met: false }); h.n++; aim.set(b, aim.picked); snd.whoosh?.(true); return true;
    } return false;
  }
  function swat() {
    const h = now, a = h.a, b = h.b, heavy = me.style.id === 'titan' ? 1.3 : 1; h.met = true; F.set(Math.sin(h.w), 0, Math.cos(h.w)); bruise(7); const n = (h.over ? 24 : 18) * heavy;
    for (const o of [...foes]) if (o !== a && (o === b && live(o) || fit(o) && Math.hypot(o.p.x - a.p.x, o.p.z - a.p.z) < o.r + .8 && Math.abs(o.p.y - a.p.y) < 2)) { damage(o, o === b ? n : n * .6, pl.p, o.big ? '' : h.over && o === b ? 'down' : 'away', 1.1); if (o.big && live(o) && o.hp > 0 && !o.nova && !o.rise && !o.beam) { o.st = 'hurt'; o.t = 0; o.stay = o.open = .7; } }
    const p = tmp2.copy(pl.p).addScaledVector(F, arm_(a) + .6).setY(pl.p.y + 1.1).clone(); if (h.over) thump(p.setY(pl.p.y), 1.3 * heavy, 8); else { crash.hit(p, F.clone(), 1.7 * heavy); burst(p, 16, '#ffe2a0', 8, 5); pop(p, 1.3, '#ffe2a0', .24); snd.hit?.(1); snd.boom?.(.45); freeze(.06, .16); } me.landed = .9; say(h.n > 1 ? `Human club ${h.n}` : 'Human club'); cheer?.(2);
  }
  // Nobody else about: up, over and down, from one side of you to the other.
  function pound() { const h = now, w = h.f; if (open(pl.p, w, 2.4) || open(pl.p, w + PI, 2.4)) return false; h.st = 'pound'; h.long = 1e9; h.n = 0; h.all = (me.style.id === 'titan' ? 4 : 3) + (Math.random() < .4 ? 1 : 0); h.end = w; h.w = w; say('Rag doll'); snd.whoosh?.(true); return true; }
  // How far out in front there is room for whatever you do without touching them.
  function room(h) { h.far = 2.5; h.wide = 1.5; while (h.far > 1.3 && [0, .55, -.55].some(t => open(pl.p, h.f + t, h.far + .6))) h.far -= .3; if (h.far < 1.8) h.wide = .5; }
  const NAMES = { shoulder: 'Shoulder throw', swing: 'Giant swing', toss: 'Sky toss', slam: 'Meteor drop', heave: 'Overhead throw', suplex: 'Suplex', whip: 'Whirlwind slam', drum: 'Rapid fire', bomb: 'Powerbomb', psi: 'Hands off', club: 'Human club', pound: 'Rag doll' }, FORCE = { shoulder: 24, swing: 28, toss: 18, slam: 30, heave: 46, suplex: 30, whip: 34, drum: 14, bomb: 34, psi: 18, club: 16, pound: 16 }, DOWN = ['slam', 'suplex', 'whip', 'bomb', 'pound'];
  // Somebody you have just finished, straight from the last blow: up and over, towards w. then: they have left your hands.
  function fling(a, w, then) {
    if (now || busy() || me.stun > 0 || me.knockT > 0 || !live(a)) return false; const f = turn(pl.p, a.p), d = near(w - f), st = Math.abs(d) < 1.3 ? 'heave' : 'shoulder'; still(); me.go++; now = { st: 'hold', a, t: 0, real: 0, f, y: pl.p.y }; take(a, q => { for (let i = 0; i < 26; i++) q[i] = LIMP[i]; }); arm(a); Object.assign(now, { st, end: f + d, long: st === 'heave' ? .5 : .42, at: a.p.clone().setY(a.p.y + pivot(a)), then }); snd.whoosh?.(true); return true;
  }
  function let_go() {
    if (now.then) { const { a, then, end } = now, tip = a.grip.tilt; now = null; free(a, 'fly'); a.p.y = Math.max(a.p.y, world().floor(a.p.x, a.p.z, a.p.y + 1.5)); a.spin = -tip; a.tip = tip; pl.face = end; me.landed = .9; me.safe = Math.max(me.safe, .3); return then(); }
    const h = now, a = h.a, D = tmp2.set(Math.sin(h.end), 0, Math.cos(h.end)).clone(), kind = h.st, n = FORCE[kind] * (kind === 'bomb' && a.big ? 1.3 : 1) * (h.won ? 1.7 : 1) * (h.sure ? 1.25 : 1), was = me.safe, tip = a.grip.tilt; now = null; free(a); a.p.y = Math.max(a.p.y, world().floor(a.p.x, a.p.z, a.p.y + 1.5)); world().push(a.p, a.r, a.h); a.open = Math.max(a.open || 0, .05);
    const lies = kind === 'club' ? h.over && h.w : kind === 'pound' ? h.w : ['suplex', 'bomb', 'whip'].includes(kind) ? kind === 'whip' ? h.end : h.f : false; // which way the head points, for whoever is on the ground already
    const way = kind === 'toss' ? 'up' : DOWN.includes(kind) || kind === 'club' && h.over ? 'down' : 'away', from = pl.p.clone(), at = a.p.clone(); damage(a, n, pl.p, way, 1.25); me.safe = Math.max(was, .35); me.landed = .9;
    if (live(a)) { a.st = 'fly'; a.t = 0; a.air = a.thrown = true; a.push?.copy(D); if (way === 'away') a.v.copy(D).multiplyScalar(a.big ? 13 : h.won ? 26 : 20).setY(a.big ? 6 : 5); else if (way === 'up') { a.v.copy(D).multiplyScalar(.8).setY(a.big ? 8 : 13); a.float = .9; } else a.v.copy(D).multiplyScalar(5).setY(-28); if (a.big) a.float = Math.max(a.float, .5); a.spin = -tip; a.tip = tip; const b = h.mark?.b; if (way === 'away' && b && fit(b)) { const d = tmp.copy(b.p).sub(a.p), T = clamp(Math.hypot(d.x, d.z) / 21, .12, .75); a.v.set(d.x / T, (d.y + b.h * .3) / T + (a.swat ? 6.5 : 12) * T, d.z / T); aim.set(b, aim.picked); } if (!a.big) me.chase = { a, n: 0, t: .8 }; }
    if (lies !== false && live(a) && a.hp > 0) { a.face = lies + PI; a.p.y = world().floor(a.p.x, a.p.z, a.p.y + .6); a.spin = 0; a.tip = -PI / 2; if (a.jet) a.jet.tilt = -PI / 2; flatten(a); }
    tmp.copy(at).setY(at.y + pivot(a)); crash.hit(tmp.clone(), way === 'up' ? tmp2.set(0, 1, 0).clone() : D, a.big ? 2.2 : 1.4, { ground: way !== 'up' }); if (live(a) && a.st === 'fly') crash.launch(tmp.clone(), a.v, a.big ? 1.8 : 1); if (way === 'up') { pl.v.y = 6; } if (kind === 'bomb') for (const b of [...foes]) if (b !== a && fit(b) && b.p.distanceTo(at) < 3.4 + b.r + (a.big ? a.r : 0)) damage(b, 12, at, b.big ? '' : 'away', .8); if (kind === 'club' || kind === 'pound') me.cool.grab = 1.2; pl.face = h.end; say(NAMES[kind]); burst(tmp.copy(at).setY(at.y + pivot(a)), a.big ? 26 : 12, '#ffe2a0', 8, 4); ring(from, .4, a.big ? 5 : 3, .4, '#ffd9a0', false); snd.boom?.(a.big ? .9 : .5); freeze(a.big ? .1 : .06, .2); cheer?.(2);
  }
  const apart = (a, k = 8) => { tmp.copy(pl.p).sub(a.p).setY(0).normalize(); me.knock.copy(tmp).multiplyScalar(k); me.knockT = .2; a.v.copy(tmp).multiplyScalar(-k * .8); };
  function torn(a) { now = null; free(a, 'hurt', .35); a.air = false; apart(a); me.stun = .16; say(`${nameOf(a)} tears loose`); burst(tmp.copy(a.p).setY(a.p.y + 1.2), 9, '#ffcf9a', 5, 3); snd.whoosh?.(true); snd.hit?.(.4); }
  function turned(a) { const fr = now?.front || 0; now = { front: fr, st: 'thrown', a, t: 0, real: 0, f: turn(a.p, pl.p), y: pl.p.y }; take(a, q => { keys(q, [[0, HOLD], [.18, LOAD], [.34, OVER], [.5, HOLD]], now?.t ?? .5); }); say(`${nameOf(a)} turns it round`); snd.whoosh?.(true); }

  /* ---- they grab you ---- */
  function begin(a, far) {
    const w = WHO[a.kind]; if (!w?.grab) return false; if (a.cd > .15) { if (a.cd > .4) a.reached = false; return false; } if (a.reached || gap > 0 || now || a.t < .3 || a.air && !a.swat || a.open > 0 || busy() || focus.prompt || far > a.r + 4.2 || Math.abs(a.p.y - pl.p.y) > 1.6) return false; a.reached = true; if (Math.random() > w.grab * HARDER[grade()] || !armed(a)) return false; return reach(a);
  }
  function reach(a) {
    a.st = 'wind'; a.t = 0; a.move = 'grab'; a.stay = [.72, .6, .5][grade()] + (a.big ? .2 : 0); a.grab = { st: 'wind' }; a.mark = null; gap = GAP[grade()] * (.8 + Math.random() * .5); snd.warn?.(); ring(a.p, .3, a.r + 1.4, a.stay, '#ffb03c', true); say(`${nameOf(a)} reaches for you`);
    if (told++ < 3) hint(near3('A grab! Dodging does not help. Hit them first, or press Punch and Kick together.', `A grab! Dodging does not help. Hit them first, or press ${key('punch')} and ${key('kick')} together.`, `A grab! Dodging does not help. Hit them first, or press ${btn('punch')} and ${btn('kick')} together.`), 4); return true;
  }
  // One of them on the way to you. False: it came to nothing.
  function run(a, dt) {
    const g = a.grab; if (!g) return false; if (a.st !== 'wind' && a.st !== 'strike' || a.move !== 'grab' || now && now.a !== a && now.st !== 'reach') { a.grab = null; if (a.move === 'grab') { a.move = ''; a.st = 'chase'; a.cd = 1; } return false; }
    a.face += near(turn(a.p, pl.p) - a.face) * Math.min(1, dt * (g.st === 'wind' ? 10 : 5)); const l = Math.hypot(pl.p.x - a.p.x, pl.p.z - a.p.z); if (g.st === 'wind') { a.v.multiplyScalar(1 - Math.min(1, dt * 9)); if (a.t >= a.stay) { g.st = 'go'; a.st = 'strike'; a.t = 0; a.stay = .42; snd.whoosh?.(true); } return true; }
    const s = clamp((l - a.r * .6 - .5) / .06, 0, a.big ? 13 : 16); a.v.set(Math.sin(a.face) * s, a.swat ? clamp((pl.p.y - a.p.y) * 6, -8, 8) : 0, Math.cos(a.face) * s); if (!a.swat) { a.p.addScaledVector(a.v, dt); world().push(a.p, a.r, a.h); a.p.y = Math.max(a.p.y - 9 * dt, world().floor(a.p.x, a.p.z, a.p.y + .6)); }
    if (l < a.r * .6 + (a.big ? 1.25 : .95) && Math.abs(pl.p.y - a.p.y) < (a.big ? 2.2 : 1.1) && !focus.prompt && !busy()) { a.grab = null; if (now?.st === 'reach' || hard(a) && Math.random() < .4) { still(); clasp(a); } else held(a); return true; }
    if (a.t > a.stay) { a.grab = null; a.st = 'hurt'; a.t = 0; a.stay = .5; a.open = .5; a.move = ''; a.cd = 1.2; a.v.multiplyScalar(.2); say('Missed you'); } return true;
  }
  function held(a) {
    still(); me.dash = 0; me.stun = 0; now = { st: 'held', a, t: 0, real: 0, f: turn(a.p, pl.p), y: pl.p.y, wait: 1 }; const h = now; take(a, q => { mix(q, HOLD, HOLD, 0); q[0] = q[3] = -1.5; q[2] = q[5] = -.25; const s = Math.sin(h.real * 27) * .03; q[0] += s; q[3] -= s; }); weigh(a); snd.hit?.(.6); freeze(.05, .15); say(`${nameOf(a)} has you`);
    h.ask = focus.offer(1, () => { if (now === h) loose(); }, { save: 'Break free!', done: 'Broken!', badge: 'Break', real: [1.15, .95, .8][grade()], lose() { if (now === h) turned(a); } });
  }
  function loose() { const a = now.a; now = null; focus.drop(); free(a, 'hurt', .7); a.air = false; a.open = .7; me.safe = Math.max(me.safe, .5); apart(a, 7); say('Broken free'); pop(tmp.copy(pl.p).setY(pl.p.y + 1.3), 1.3, '#dff6ff', .25); burst(tmp, 14, '#dff6ff', 6, 4); ring(pl.p, .3, 2.6, .35, '#bff4ff', false); snd.hit?.(.8); cheer?.(1); return true; }

  /* ---- hand against hand ---- */
  // Both of you hold on, power up and push. It is settled by keys, and seen from close by.
  function clasp(a) {
    if (!armed(a)) { now = null; return; }
    const h = now = { st: 'hands', a, t: 0, real: 0, u: 0, want: 0, step: 'meet', next: 1.15, done: 0, miss: 0, tries: 0, f: turn(pl.p, a.p), y: pl.p.y, all: a.kind === 'colossus' ? 6 : hard(a) ? 5 : 4, view: -1, viewT: 0, side: 1, from: Float32Array.from(body().pose) }; still(); me.stun = me.knockT = me.reelT = 0; pl.v.set(0, 0, 0);
    Object.assign(h, armsOf(a));
    h.gap = Math.max(.5 + h.len * .78, a.beast ? girth(a, a.face, .4, 2.6) + .3 : 0); h.up = Math.max(0, h.sh - .08 * a.h / 1.8 - 1.42); if (h.up < .22) h.up = 0; h.floor = world().floor(a.p.x, a.p.z, a.p.y + .6); if (a.p.y - h.floor < .5) a.p.y = h.floor; h.base = a.p.y; h.at = pl.p.clone();
    take(a, q => hands(q, a)); a.grip.fast = 1e4; a.grip.arms = h.bones ? bend : null; arm(a); h.c = (() => { const [x, y] = tint(); return [x, y]; })(); flames.forEach((f, i) => f.tint(...(i ? [col(a), '#ffe9c9'] : h.c), i ? false : h.c.rain)); storms.forEach((s, i) => s.tint(...(i ? [col(a), '#ffe9c9'] : h.c), i ? false : h.c.rain)); set(0); h.eye = films() ? wide() : null; shot++;
    freeze(.06, .24); snd.boom?.(1); snd.hit?.(1); pop(M, 2, '#ffffff', .3); burst(M, 20, '#fff0cc', 8, 5); ring(tmp.copy(M).setY(h.base + .05), .4, 6, .5, '#ffd9a0', false); say('Hand to hand'); cheer?.(3); hint(taught++ < 3 ? `${nameOf(a)} takes your hands. Hit the keys as they light up and push!` : 'Push!', taught < 4 ? 4 : 1.6);
  }
  const col = a => a.kind === 'stalker' ? '#5a5cff' : a.kind === 'captain' ? '#ffb81c' : a.kind === 'soldier' ? '#ff2434' : a.big ? '#ff3a14' : '#ff7a1c';
  // Where everybody is and where the hands meet: closer to whoever is losing. Seen from close by they stand further apart, to leave room for the camera.
  const near_ = () => now.view >= 0 && !!now.eye;
  function set(k) {
    const h = now, a = h.a, u = h.u, s = soft() ? .3 : 1, q = Math.sin(h.real * 43) * .006 * s; F.set(Math.sin(h.f), 0, Math.cos(h.f)); S.set(F.z, 0, -F.x); const go = flat(k), c = near_() ? .14 : 0, D = h.gap + c * 2; a.p.y = h.base; pl.p.x = lerp(h.at.x, a.p.x - F.x * D, go); pl.p.z = lerp(h.at.z, a.p.z - F.z * D, go); pl.p.y = lerp(h.at.y, h.base + h.up, go); pl.v.set(0, 0, 0); if (h.up || h.base - h.floor > .5) pl.ground = false; pl.face = h.f; a.face = h.f + PI; a.v.set(0, 0, 0);
    M.copy(pl.p).addScaledVector(F, .5 + c + u * (c ? .05 : .13) + q).setY(pl.p.y + 1.4 + Math.abs(u) * .03 + Math.sin(h.real * 37) * .005 * s); h.wide = .23 + .015 * Math.sin(h.real * 2.1) + (near_() ? .22 : .08) * Math.min(1, Math.max(0, tall(a) / 1.8 - 1) * 1.6); mine.p = pl.p; mine.yaw = pl.face; his.p = a.p; his.yaw = a.face; his.size = size(a); his.rise = 0;
  }
  const palm = (side, own, o) => o.copy(M).addScaledVector(S, side * now.wide).addScaledVector(F, own * .045); // side: 1 is your left hand
  function hands(q, a) {
    const h = now; if (!h || h.st !== 'hands') return; const own = !a, u = own ? h.u : -h.u, s = (soft() ? .3 : 1) * (h.real > 1 ? 1 : .4), b = Math.sin(h.real * 39 + (own ? 0 : 1)) * .014 * s; for (let i = 0; i < 26; i++) q[i] = PUSH[i]; if (own ? h.up > 0 || h.base - h.floor > .5 : h.base - h.floor > .5) { q[6] = FLOAT.tL; q[7] = FLOAT.kL; q[8] = FLOAT.tR; q[9] = FLOAT.kR; q[10] = 0; q[18] = q[19] = .6; }
    else if (u < 0) { q[6] -= .22 * -u; q[7] += .5 * -u; q[8] += .1 * u; q[9] += .55 * -u; q[10] -= .12 * -u; } if (near_()) q[11] = .15; q[11] += u * (near_() ? .1 : .3) + b; q[13] = Math.sin(h.real * 1.7) * .05 + b * .5; q[16] = lerp(-.34, .08, clamp(.5 + u * .5, 0, 1)) + (own ? -.05 * Math.min(4, h.up) : a.big ? .1 : 0) - b; q[24] = 1; q[25] = clamp(.45 + .3 * Math.sin(h.real * 2.6 + (own ? 0 : 2)) - u * .3, .1, 1);
    const B = own ? mine : his; for (const [id, side] of own ? [['hL', 1], ['hR', -1]] : [['hR', 1], ['hL', -1]]) { palm(side, own ? -1 : 1, tmp); if (own && h.real < .16) { const v = h.real / .16; for (const i of id[1] === 'L' ? [0, 1, 2] : [3, 4, 5]) q[i] = lerp(h.from[i], q[i], v); } reachFor(q, id, into(B, tmp), 1); }
  }
  const bend = a => { if (now?.bones) for (const n of [0, 1]) bendArm(a, now, n, F, palm(n ? 1 : -1, 1.6 * Math.min(2, now.len), tmp2)); };
  function ask() {
    const h = now, left = Math.max(2, h.all - h.done); if (focus.offer(1, () => { if (now === h) { h.step = 'won'; h.next = .75; h.want = 1; h.view = -1; } }, { combo: left, steps: left, real: [1.25, 1.05, .9][grade()], title: 'Push', badge: 'Push', done: 'Overpowered!', fail: 'You give way', step() { if (now !== h) return focus.drop(); h.done++; h.want = .15 + .5 * h.done / h.all - h.miss * .15; h.surge = 1; snd.hit?.(.35); pop(M, 1, '#dff6ff', .2); look(); }, lose() { if (now !== h) return; h.miss++; h.want -= .55; snd.hit?.(.6); if (h.miss > 1) { h.step = 'lost'; h.next = .6; h.want = -1; h.view = -1; } else { h.step = 'wait'; h.next = .9; h.tries = 0; look(1); } } })) { h.step = 'ask'; look(0); return; }
    if (focus.prompts && h.tries++ < 6) { h.next = .25; return; } h.step = 'auto'; h.next = 1.6; h.want = me.lit > 0 || me.hp > 55 ? .5 : -.3; // no quick keys: the fresher one wins
  }
  const look = v => { const h = now; if (h.viewT < .5 && v === undefined) return; h.view = v ?? (h.view === 0 ? 1 : 0); h.viewT = 0; h.side = -h.side; };
  function struggle(dt, real) {
    const h = now, a = h.a; if (!foes.includes(a) || a.hp <= 0) { if (foes.includes(a)) free(a); now = null; focus.drop(); return; } h.viewT += real; h.surge = Math.max(0, (h.surge || 0) - real * 1.5); h.u += (h.want + Math.sin(h.real * 5.3) * .05 - h.u) * (1 - Math.exp(-real * (h.step === 'won' || h.step === 'lost' ? 9 : 4))); set(h.real / .16); me.safe = 1; me.buf = 0;
    const close = near_(); if (Math.random() < real * (soft() ? 4 : 13)) burst(palm(Math.random() < .5 ? 1 : -1, 0, tmp), close ? 1 : 2, Math.random() < .5 ? h.c[1] : col(a), close ? 1.5 : 4, close ? 2 : 4, close ? .14 : .6); if (!close && h.real > .7 && Math.random() < real * (soft() ? 3 : 11)) { const w = Math.random() * 6.3, r = .8 + Math.random() * 2.2; burst(tmp.set(M.x + Math.sin(w) * r, h.floor + .1, M.z + Math.cos(w) * r), 1, '#b8b2a2', .6, 7, 1.2); }
    if (!h.broke && h.real > .2) { h.broke = true; if (h.base - h.floor < 1) dent(tmp.copy(M).setY(h.floor).clone(), a.big ? 3.4 : 2.4); snd.boom?.(.8); snd.noise?.('bandpass', 240, 900, 2.2, .35, .7); ring(tmp.copy(M).setY(h.floor + .05), .5, 7, .6, '#ffd9a0', false); }
    if (h.viewT > 2.1 && h.step === 'ask') look(); if (h.step === 'ask') { if (!focus.prompt) { h.step = 'auto'; h.next = .5; } return; } h.next -= real; if (h.next > 0) return;
    if (h.step === 'meet' || h.step === 'wait') ask(); else if (h.step === 'auto') { h.step = h.want > 0 ? 'won' : 'lost'; h.want = Math.sign(h.want); h.next = .6; h.view = -1; } else if (h.step === 'won') won(); else lost();
  }
  function calm() { const h = now; h.eye = null; me.spent = 9; h.st = 'none'; pl.p.y = Math.max(h.up ? h.y : pl.p.y, world().floor(pl.p.x, pl.p.z, pl.p.y + .6)); }
  function won() {
    const h = now, a = h.a; calm(); focus.fill(.25); burst(M, 34, h.c[1], 11, 7, 1.4); pop(M, 3, '#dff6ff', .4); snd.boom?.(1); freeze(.08, .26); say('Overpowered'); cheer?.(3); take(a, q => { for (let i = 0; i < 26; i++) q[i] = LIMP[i]; }); Object.assign(h, { won: true, t: 0, real: 0, st: 'heave', long: .92, y: pl.p.y, end: wish.lengthSq() > .02 ? Math.atan2(wish.x, wish.z) : h.f, at: a.p.clone().setY(a.p.y + pivot(a)) }); weigh(a); if (h.base - h.floor < 1 && !h.up && !pl.fly && Math.random() < (me.style.id === 'titan' ? .75 : .4)) { h.st = 'bomb'; h.long = .86; h.end = h.f; arm(a); say('Powerbomb'); } h.long *= a.big ? SLOW : 1; me.safe = 1.2;
  }
  function lost() { const h = now, a = h.a; calm(); now = null; free(a, 'strike', .4); a.done = true; a.air = false; me.safe = 0; me.stun = 0; burst(M, 26, col(a), 10, 6, 1.3); snd.boom?.(1); hurt(who(a).hit * 1.35, a.p, 22); say('Thrown back'); }

  /* ---- the last of their power ---- */
  // One hand on their chest. What is left in them runs up your arm, their flame goes out and yours grows, and then they drop.
  const orbs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.05, 1), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .85 }), 56), oM = new THREE.Matrix4(), oC = new THREE.Color(), oD = new THREE.Color(); orbs.frustumCulled = false; orbs.visible = false; orbs.renderOrder = 7; for (let i = 0; i < 56; i++) orbs.setColorAt(i, oC); add(orbs);
  function drain(a) {
    const n = rank(a), h = now = { st: 'drain', a, n, long: DRINK[n], t: 0, real: 0, u: 0, want: 0, f: turn(pl.p, a.p), y: pl.p.y, base: a.p.y, floor: world().floor(a.p.x, a.p.z, a.p.y + .6), hp0: a.hp, me0: me.hp, view: -1, viewT: 0, at: pl.p.clone(), from: Float32Array.from(body().pose) }; still(); me.stun = me.knockT = me.reelT = 0; pl.v.set(0, 0, 0); if (h.base - h.floor < .5) h.base = h.floor;
    const z = size(a), top = a.jet ? 1.24 * z : a.d.walks ? a.h * .66 : a.h * .55; h.top = top; h.up = Math.max(0, top - 1.75); if (h.up < .2) h.up = 0; h.gap = a.jet ? .78 : girth(a, a.face, Math.max(.2, h.up), h.up + 1.7) + .5; take(a, q => limp(q)); a.grip.fast = 14; arm(a); h.c = (() => { const [x, y] = tint(); return [x, y]; })(); flames.forEach((f, i) => f.tint(...(i ? [col(a), '#ffe9c9'] : h.c))); storms.forEach((s, i) => s.tint(...(i ? [col(a), '#ffe9c9'] : h.c))); h.lift = a.big || a.jet ? 0 : Math.max(0, 1.15 - top); /* small ones are held up */ near_drain(0); h.eye = films() && n > 1 ? wide() : null; shot++;
    freeze(.05, .2); snd.hit?.(.8); snd.boom?.(.6); snd.notes?.([[90, 420, .2, h.long - .3]], 'sawtooth', .05); snd.noise?.('bandpass', 300, 1500, h.long, .22, .9); say('Power drain'); if (n > 1) hint(`You take what ${nameOf(a)} has left.`, 2.4); cheer?.(3);
  }
  function near_drain(u) { const h = now, a = h.a, go = flat(u); F.set(Math.sin(h.f), 0, Math.cos(h.f)); S.set(F.z, 0, -F.x); a.p.y = h.base + (a.jet ? .22 : h.lift) * go; a.v.set(0, 0, 0); a.face = h.f + PI; pl.face = h.f; pl.p.x = lerp(h.at.x, a.p.x - F.x * h.gap, go); pl.p.z = lerp(h.at.z, a.p.z - F.z * h.gap, go); pl.p.y = lerp(h.at.y, h.base + h.up, go); pl.v.set(0, 0, 0); if (h.up) pl.ground = false; M.copy(a.p).addScaledVector(F, -(a.jet ? .17 : Math.max(.1, h.gap - .55))).setY(a.p.y + h.top); mine.p = pl.p; mine.yaw = pl.face; }
  function limp(q) { const h = now; if (!h) return; const u = flat(h.t / .5), s = Math.sin(h.real * 33) * .03; q[0] = -.25 + s; q[1] = .55 * u; q[2] = -.35; q[3] = -.25 - s; q[4] = -.55 * u; q[5] = -.35; q[6] = -.12; q[7] = .55 * u; q[8] = .12; q[9] = .4 * u; q[11] = -.3 * u; q[16] = -.6 * u; q[18] = q[19] = .7 * u; q[25] = .8 * (1 - h.real / h.long * .7); }
  function drink(dt, real) {
    const h = now, a = h.a; if (!foes.includes(a) || a.hp <= 0) { if (foes.includes(a)) free(a); now = null; return; } near_drain(h.real / .2); a.grip.tilt = a.jet ? 0 : -.1 * flat(h.real / .6); me.safe = 1; me.buf = 0; const u = clamp((h.real - .45) / (h.long - .8), 0, 1); h.u = u; a.hp = Math.max(1, lerp(h.hp0, 1, u)); me.hp = Math.max(me.hp, Math.min(100, h.me0 + GAIN[h.n] * u)); h.surge = .5 + .3 * Math.sin(h.real * 5);
    if (Math.random() < real * (soft() ? 5 : 20) * (.3 + u)) { const w = Math.random() * 6.3; burst(tmp.set(pl.p.x + Math.sin(w) * 1.6, h.floor + .1, pl.p.z + Math.cos(w) * 1.6), 1, '#c9c2b4', .5, 7, 1); } if (h.real < h.long) return;
    now = null; free(a, 'hurt', .5); a.air = false; pl.p.y = Math.max(h.up ? h.y : pl.p.y, world().floor(pl.p.x, pl.p.z, pl.p.y + .6)); if (h.n > 1) me.spent = 9; me.safe = 1; focus.fill(h.n > 1 ? .5 : .15); burst(M, 30, h.c[1], 9, 6, 1.3); pop(tmp.copy(pl.p).setY(pl.p.y + 1.1), 3, h.c[1], .45); ring(pl.p, .4, 6, .5, h.c[0], false); snd.boom?.(1); freeze(.06, .24); damage(a, 60, pl.p, 'away', .9); pl.yaw = pl.face + PI; pl.pitch = -.05; say('Drained'); const got = Math.round(me.hp - h.me0); hint(got > 0 ? `${got} health taken from ${nameOf(a)}.` : `Nothing is left of ${nameOf(a)}.`, 3);
  }
  // Lights that run from them to you, in a wide coil at first and close along your arm at the end.
  function flow(r) { const h = now, on = h?.st === 'drain' && h.real > .3 && h.real < h.long; orbs.visible = on; if (!on) return; const from = tmp2.copy(M).addScaledVector(F, .12), k = Math.min(1, (h.real - .3) * 2, (h.long - h.real) * 4); oC.set(col(h.a)); oD.set(h.c[1]); for (let i = 0; i < 56; i++) { const u = (h.real * (.55 + i % 5 * .06) + i / 56 * 3.7) % 1, w = i * 2.4 + h.real * 5, R = Math.sin(u * PI) * (.12 + i % 7 * .05) * (h.a.big ? 1.5 : 1), s = k * Math.sin(u * PI) ** .5 * (.5 + i % 3 * .35); tmp.copy(from).lerp(c0.copy(pl.p).setY(pl.p.y + 1.25), u).addScaledVector(S, Math.cos(w) * R); tmp.y += Math.sin(w) * R; orbs.setMatrixAt(i, oM.makeScale(s, s, s).setPosition(tmp)); orbs.setColorAt(i, pcol.copy(oC).lerp(oD, u)); } orbs.instanceMatrix.needsUpdate = orbs.instanceColor.needsUpdate = true; } const pcol = new THREE.Color();
  function sip(q) { const h = now, u = flat(h.real / .2), v = flat((h.real - h.long * .35) / (h.long * .4)), s = Math.sin(h.real * 39) * .012 * (soft() ? .3 : 1); for (let i = 0; i < 26; i++) q[i] = lerp(h.from[i], DRAW[i], u); q[0] = lerp(q[0], .25, v); q[1] = lerp(q[1], .75, v); q[2] = lerp(q[2], -1.35, v); q[11] += s - .16 * v; q[16] -= .3 * v; q[25] = .5 * v; if (h.up > 0) { q[6] = FLOAT.tL; q[7] = FLOAT.kL; q[8] = FLOAT.tR; q[9] = FLOAT.kR; q[10] = 0; q[18] = q[19] = .6; } reachFor(q, 'hR', into(mine, tmp.copy(M)), u); }

  /* ---- what you look like, and them with you ---- */
  function step(dt) {
    const h = now, a = h.a, t = h.t; F.set(Math.sin(h.f), 0, Math.cos(h.f)); me.buf = 0;
    if (h.st === 'reach') { const l = a ? Math.hypot(a.p.x - pl.p.x, a.p.z - pl.p.z) : 0; if (a && can(a) && l < rim(a) + .95 && Math.abs(a.p.y - pl.p.y) < Math.max(1.6, tall(a) * .7)) return caught(a); if (t > REACH) { const no = h.no; now = null; me.stun = Math.max(me.stun, .12); if (no?.d.fixed) hint('That is bolted to the ground.', 1.6); } return; }
    if (!foes.includes(a) || a.hp <= 0 && a.st !== 'led') { now = null; if (a.grip) free(a); return; } me.safe = Math.max(me.safe, .3);
    const mid = pivot(a), far = near2(a);
    if (h.st === 'hold') { const u = flat(t / .14), s = h.fate ? Math.sin(h.real * 33) * .05 : 0; pl.face = h.f; c0.copy(pl.p).addScaledVector(F, far + s).setY(pl.p.y + mid + .12 * u); c0.lerp(h.at, 1 - u); place(a, c0, a.face + near(h.f + PI - a.face) * u, 0);
      if (h.long === 9 && !focus.prompt) return torn(a); if (t < h.long) return; if (h.fate === 'loose') return torn(a); if (h.fate === 'turn') { h.fate = ''; h.long = 9; if (!focus.offer(1, () => { if (now === h) { h.sure = true; say('Held on'); pick(); } }, { save: 'Hold on!', done: 'Held!', badge: 'Hold', real: [1.1, .92, .78][grade()], lose() { if (now === h) turned(a); } })) torn(a); return; } if (h.long === 9) return torn(a); return pick(); }
    if (h.st === 'held') { const s = Math.sin(h.real * 29) * .03; F.set(Math.sin(h.f), 0, Math.cos(h.f)); a.face = h.f; a.v.set(0, 0, 0); a.grip.tilt = 0; const l = near2(a) + .03; pl.p.set(a.p.x + F.x * (l + s), Math.max(pl.p.y, lerp(h.y, a.p.y + (a.big ? a.h * .3 : .24), flat(t / .3))), a.p.z + F.z * (l + s)); pl.v.set(0, 0, 0); pl.ground = false; pl.face = h.f + PI; if (!focus.prompt && t > (h.ask ? .1 : .7)) turned(a); return; }
    if (h.st === 'thrown') { const f0 = h.f, u = flat(t / .34), w = f0 + PI * u, l = near2(a) + .03; a.face = f0 + PI * flat(t / .2); a.v.set(0, 0, 0); const up = Math.sin(u * PI), k = Math.cos(u * PI); pl.p.set(a.p.x + Math.sin(f0) * l * k, Math.max(a.p.y, h.y) + up * (tall(a) * .55 + .2) + .1, a.p.z + Math.cos(f0) * l * k); pl.v.set(0, 0, 0); pl.ground = false; pl.face = f0 + PI; h.flip = -u * 3.4; if (t < .36) return; now = null; free(a, 'strike', .35); a.done = true; a.air = false; const x = a.p.clone(); me.safe = 0; me.stun = 0; hurt(who(a).hit, x, 18); say('Thrown'); snd.boom?.(.5); return; }
    if (h.won) pl.p.y += (Math.max(h.y, world().floor(pl.p.x, pl.p.z, pl.p.y + .5)) - pl.p.y) * Math.min(1, dt * 9); const u = t / h.long;
    if (h.st === 'shoulder') { const E = h.end, d = near(E - h.f), v = flat(u / .4); pl.face = h.f + d * v; const k = flat(part(u, .18, .95)), w = lerp(-1, 1, k), l = far * .95, y = pl.p.y + mid + Math.sin(k * PI) * (1.05 + a.r * .3); tmp.set(Math.sin(h.f + d * v), 0, Math.cos(h.f + d * v)); c0.copy(pl.p).addScaledVector(k < .02 ? F : tmp, k < .02 ? far : -l * Math.cos(k * PI)).setY(y); if (k < .5) { tmp2.copy(pl.p).addScaledVector(F, far).setY(pl.p.y + mid); c0.lerp(tmp2, 1 - flat(k * 2.6)); } place(a, c0, h.f + PI + near(E - h.f - PI) * v, k * PI * 1.35); void w; }
    else if (h.st === 'swing') { const v = u * u * (1.6 - .6 * u), w = h.f + h.sweep * v, k = flat(part(u, 0, .28)); pl.face = w; tmp.set(Math.sin(w), 0, Math.cos(w)); c0.copy(pl.p).addScaledVector(tmp, lerp(far, .58 + (a.d.walks || a.jet ? mid : a.r) * .98, k)).setY(pl.p.y + lerp(mid + .12, 1.08 + u * .3, k)); place(a, c0, w + PI, -k * PI / 2); if (k > .9) graze(); if (u > .35 && !soft() && Math.random() < dt * 30) burst(tmp.set(pl.p.x, pl.p.y + .08, pl.p.z), 1, '#c9c2b4', 5, 2); if (!h.whoosh && u > .5) { h.whoosh = true; snd.whoosh?.(true); } }
    else if (h.st === 'club') {
      if (u * h.long >= LEG && h.met) { if (leg()) return; h.end = h.w + (h.over ? 0 : .5 * h.s); h.mark = h.over ? null : target(a); if (h.mark) h.end = h.mark.w; return let_go(); } const v = clamp(t / LEG, 0, 1), H = clamp((h.b?.h || 1.8) * .6, .55, 1.25); pl.p.y = h.y2;
      if (h.over) { const k = Math.min(1, v / MEET), lie = lerp(-2, 1.56, k * k * (.4 + .6 * k)); pl.face = h.w; dangle(overhead(h.w, lie), h.w, lie); } else { const w = h.w - h.s * (v < MEET ? 2.3 * (1 - (v / MEET) ** 1.7) : -1.5 * Math.sin((v - MEET) / (1 - MEET) * PI / 2)); pl.face = w; dangle(tmp.set(pl.p.x + Math.sin(w) * .56, pl.p.y + H, pl.p.z + Math.cos(w) * .56), w, 1.5); }
      if (!h.met && v >= MEET) swat(); return;
    }
    else if (h.st === 'pound') {
      const first = !h.n, long = first ? SLAM * 1.25 : SLAM, k = Math.min(1, t / long), e = first ? k < .45 ? -.75 * flat(k / .45) : lerp(-.75, 1.56, ((k - .45) / .55) ** 1.6) : lerp(-1.56, 1.56, k ** 1.55), w = h.w; pl.face = first ? w : w + PI * (1 - flat(Math.min(1, k * 1.7))); const H = overhead(w, e); if (first && k < .3) H.lerp(tmp2.copy(h.at).setY(h.at.y - arm_(a)), 1 - flat(k / .3)); dangle(H, w, e, h.n % 2);
      if (!h.met && k >= 1) { h.met = true; h.n++; bruise(9 + h.n); thump(tmp2.copy(pl.p).addScaledVector(tmp.set(Math.sin(w), 0, Math.cos(w)), arm_(a) + .5).clone(), .8 + h.n * .22, 8); if (h.n > 1) say(`Rag doll ${h.n}`); cheer?.(1); }
      if (t < long + REST_) return; if (h.n >= h.all) { h.end = w; return let_go(); } h.w = w + PI; h.t = 0; h.met = false; snd.whoosh?.(true); return;
    }
    else if (h.st === 'whip') { // round and round, and down over your head
      if (u < .66) { const v = u / .66, x = v * v * (1.6 - .6 * v), w = h.f + h.sweep * x, k = flat(part(v, 0, .3)); pl.face = w; tmp.set(Math.sin(w), 0, Math.cos(w)); c0.copy(pl.p).addScaledVector(tmp, lerp(far, .58 + arm_(a), k)).setY(pl.p.y + lerp(mid + .12, 1.15, k)); place(a, c0, w + PI, -k * PI / 2); if (k > .9) (h.H ||= new V()).copy(pl.p).addScaledVector(tmp, .56).setY(pl.p.y + 1.15); graze(); }
      else { const v = part(u, .66, .94), lie = lerp(-PI / 2, 1.56, v ** 1.5); pl.face = h.end + PI * (1 - flat(Math.min(1, v * 1.8))); const H = overhead(h.end, lie); if (v < .3) H.y = lerp(pl.p.y + 1.15, H.y, v / .3); dangle(H, h.end, lie, true); if (v >= 1 && !h.met) { h.met = true; thump(tmp2.copy(pl.p).addScaledVector(tmp.set(Math.sin(h.end), 0, Math.cos(h.end)), arm_(a) + .5).clone(), 1.6, 10); } }
    }
    else if (h.st === 'suplex') { const v = part(u, .2, .78), e = v * v * (1.7 - .7 * v), z = e * PI * .93; pl.face = h.f; c0.copy(pl.p).addScaledVector(F, far * .9 * Math.cos(z) - .7 * e).setY(pl.p.y + lerp(mid + .12, .62 - .32 * part(u, .78, .92), e) + Math.sin(z) * 1.05); if (u < .2) c0.y += .12 * flat(u / .2); place(a, c0, h.f + PI, e * PI * 1.22 + PI * .28 * flat(part(u, .78, .92))); const back = flat(part(u, .8, 1)); h.flip = -1.2 * flat(part(u, .26, .74)) * (1 - back); h.rise = .3 * h.flip; if (v >= 1 && !h.met) { h.met = true; bruise(6); thump(tmp2.copy(a.p).setY(pl.p.y).clone(), 1.4, 8); } }
    else if (h.st === 'drum') { const n = clamp(Math.floor((t - .1) / .105) + 1, 0, 7), w = near(h.end - h.f) * flat(part(u, .72, .9)); pl.face = h.f + w; tmp.set(Math.sin(pl.face), 0, Math.cos(pl.face)); if (n > (h.n || 0)) { h.n = n; bruise(4); a.shock?.hit?.(n % 2 ? 'head' : 'body', -1, 0, .7); a.jet?.shock?.hit?.(n % 2 ? 'head' : 'body', -1, 0, .7); const p = tmp2.copy(a.p).addScaledVector(tmp, -a.r * .5).setY(a.p.y + (a.jet ? n % 2 ? 1.5 : 1.15 : a.h * .6)).clone(); pop(p, .45, '#fff0b0', .14); burst(p, 4, '#ffe2a0', 5, 3); snd.hit?.(.35 + n * .04); freeze(0, .03); } h.punch = clamp((t - .1) / .105, 0, 7) % 1; c0.copy(pl.p).addScaledVector(tmp, far + .05 + .07 * (1 - h.punch) * (h.n ? 1 : 0) + .15 * part(u, .8, 1)).setY(pl.p.y + mid + .16); place(a, c0, pl.face + PI, -.1 * (1 - h.punch) * (h.n ? 1 : 0)); }
    else if (h.st === 'bomb') { const k = flat(part(u, 0, .46)), top = pl.p.y + 2.05 + (h.back || a.r * .1), v = part(u, .56, .96), e = v ** 1.7, out = a.big ? a.r + .9 : 1.25; pl.face = h.f; if (a.big && !h.up2 && u > .46) { h.up2 = true; crash.land(pl.p, 1.2); snd.boom?.(.5); } const over = a.big ? flat(part(u, .16, .46)) : k; c0.set(lerp(h.at.x, pl.p.x, over), lerp(h.at.y, top, k), lerp(h.at.z, pl.p.z, over)); c0.addScaledVector(F, Math.sin(e * PI / 2) * out - .22 * flat(part(u, .44, .56)) * (1 - e)); c0.y = lerp(c0.y + Math.sin(k * PI) * .2, pl.p.y + (a.big ? Math.max(.4, (h.back || a.r) * .8) : .3), e); place(a, c0, h.f + PI, -k * PI / 2); if (v >= 1 && !h.met) { h.met = true; thump(tmp2.copy(pl.p).addScaledVector(F, out).clone(), a.big ? 2.4 : 1.7); } }
    else if (h.st === 'psi') { // lifted out of your hands, down on one side, down on the other, and away
      let i = 1; while (i < PULL.length - 1 && u > PULL[i][0]) i++; const A = PULL[i - 1], B = PULL[i], fall = B[2] < 1, x = part(u, A[0], B[0]), k = fall ? x ** 2.2 : flat(x), at = (n, m = 1) => lerp(A[n], B[n], k) * m; pl.face = h.f + near(h.end - h.f) * flat(part(u, .8, .95)); tmp.set(Math.sin(pl.face), 0, Math.cos(pl.face)); const out = lerp(far, h.far, at(1)), side = at(3, h.wide); c0.copy(pl.p).addScaledVector(tmp, out); c0.x += tmp.z * side; c0.z -= tmp.x * side; c0.y = pl.p.y + (i === 1 ? lerp(mid + .12, B[2], k) : at(2)); place(a, c0, pl.face + PI, at(4)); a.psiK = 1; (h.pull ||= new V()).copy(c0);
      const n = u > .66 ? 2 : u > .36 ? 1 : 0; if (n > (h.n || 0)) { h.n = n; bruise(9); thump(tmp2.copy(c0).setY(pl.p.y).clone(), 1.1 + n * .2, 8); } if (!h.whoosh && u > .84) { h.whoosh = true; snd.whoosh?.(true); }
    }
    else if (h.st === 'heave') { const k = flat(part(u, 0, .5)), o = flat(part(u, .72, 1)), top = pl.p.y + 2.05 + (h.back || a.r * .1), up = flat(part(u, 0, .3)), over = flat(part(u, .2, .5)); pl.face = h.f + near(h.end - h.f) * flat(part(u, .3, .7)); tmp.set(Math.sin(pl.face), 0, Math.cos(pl.face)); c0.set(lerp(h.at.x, pl.p.x, a.big ? over : k), lerp(h.at.y, top, a.big ? up : k), lerp(h.at.z, pl.p.z, a.big ? over : k)); if (a.big && !h.up2 && u > .5) { h.up2 = true; crash.land(pl.p, 1.2); snd.boom?.(.5); if (off() < .6) dent(pl.p, 1.8); } c0.addScaledVector(tmp, o * (a.r + .7) - .25 * flat(part(u, .5, .72)) * (1 - o)); c0.y += Math.sin(k * PI) * .25 - o * .2; place(a, c0, pl.face + PI, -(a.big ? up : k) * PI / 2); }
    else if (h.st === 'toss') { const k = flat(u); pl.face = h.f; c0.copy(pl.p).addScaledVector(F, far * (1 - .75 * (a.big ? flat(part(u, .45, 1)) : k))).setY(pl.p.y + lerp(mid, 2.1 + (h.back || a.r * .4), a.big ? flat(u / .6) : k) - Math.sin(u * PI) * .1); place(a, c0, h.f + PI, -k * PI / 2 * .9); }
    else { const k = flat(u); pl.face = h.f; pl.v.y = Math.max(pl.v.y, 0); h.flip = u * 2 * PI; const w = u * 2 * PI; c0.copy(pl.p); c0.y += .95 + Math.cos(w) * .1 - Math.sin(w) * far; c0.addScaledVector(F, Math.cos(w) * far); place(a, c0, h.f + PI, -w); void k; }
    if (u >= 1) let_go();
  }
  // Whoever stands in the way while they go round.
  function graze() { const h = now, a = h.a; for (const b of [...foes]) if (!h.struck.has(b) && fit(b) && Math.hypot(b.p.x - a.p.x, b.p.z - a.p.z) < b.r + .75 && a.p.y < b.p.y + b.h && a.p.y + pivot(a) > b.p.y - .3) { h.struck.add(b); damage(b, 12, pl.p, b.big ? '' : 'away', .9); bruise(3); snd.hit?.(.8); pop(tmp2.copy(b.p).setY(b.p.y + b.h * .6), .9, '#ffe2a0', .2); } }
  const PULL = [[0, 0, 1, 0, 0], [.2, 1, 2.7, 0, -.5], [.36, 1, .35, -1, -1.57], [.5, 1, 2.7, 0, -.8], [.66, 1, .35, 1, -1.57], [.84, .8, 1.9, 0, -1.2], [1, 1.05, 1.5, 0, -1.57]]; // when, how far out, how high, to which side, how far tipped over
  // Your pose. Returns nothing when none of this is going on.
  function stance(q) {
    const h = now; if (!h) return false; me.flip = h.flip || 0; me.rise = h.rise || 0; const t = h.t, u = t / (h.long || 1); if (h.st === 'hands') { hands(q); return true; } if (h.st === 'drain') { sip(q); return true; }
    if (h.st === 'reach') { const v = flat(t / .13); for (let i = 0; i < 26; i++) q[i] = lerp(h.from[i], GO[i], v); if (pl.fly || off() > .8) { q[6] = -.3; q[7] = .5; q[8] = .3; q[9] = .5; } return true; }
    if (h.st === 'held') { mix(q, TAKEN, TAKEN, 0); const s = Math.sin(h.real * 17) * .3; q[6] += s; q[8] -= s; q[7] += s * .5; grip(q, h, h.a, .1, 1.3, true); return true; } if (h.st === 'thrown') { mix(q, LIMP, LIMP, 0); return true; }
    if (h.st === 'hold') { mix(q, GO, HOLD, flat(t / .14)); if (h.fate || h.long === 9 || h.a.big) { const s = Math.sin(h.real * 33) * .05; q[11] += s; q[13] = s; } grip(q, h, h.a, .16, 1.28); return true; }
    if (h.st === 'shoulder') { keys(q, [[0, HOLD], [.4, LOAD], [.85, OVER], [1, OVER]], u); return true; } if (h.st === 'swing') { keys(q, [[0, HOLD], [.28, WHIRL], [1, WHIRL]], u); const s = h.sweep * u * 1.8; q[6] += Math.sin(s) * .3; q[8] += Math.cos(s) * .3; q[13] = Math.sin(s * .5) * .08; if (u > .2) ankles(q, h); return true; }
    if ((h.st === 'club' || h.st === 'pound') && !h.H) { mix(q, HOLD, HOLD, 0); return true; } if (h.st === 'club' || h.st === 'pound' || h.st === 'whip' && h.H) { const y = clamp((h.H.y - pl.p.y - .3) / 1.6, 0, 1), up = h.st === 'club' && !h.over ? .3 : y; mix(q, OVER, LIFT, up); if (h.st === 'club' && !h.over) { mix(q, WHIRL, WHIRL, 0); q[12] = -.35 * h.s; q[11] = -.12; } else if (h.st === 'whip' && u < .66) mix(q, WHIRL, WHIRL, 0); hold(q, h); return true; }
    if (h.st === 'whip') { keys(q, [[0, HOLD], [.2, WHIRL], [1, WHIRL]], u); return true; }
    if (h.st === 'suplex') { keys(q, [[0, HOLD], [.2, LOAD], [.5, ARCH], [.8, ARCH], [1, HOLD]], u); return true; }
    if (h.st === 'drum') { const k = flat(part(u, .8, .93)), p = Math.sin((h.punch || 0) * PI); mix(q, HOLD, FIST, flat(part(u, 0, .1))); q[3] = lerp(-.75, -1.5, p); q[5] = lerp(-2.1, -.12, p); q[12] = lerp(.28, -.28, p); if (k > 0) { q[8] = lerp(q[8], -1.75, k); q[9] = lerp(1.5, .05, k); q[11] = lerp(q[11], -.4, k); q[19] = -.3 * k; } else { const one = q.slice(3, 6); grip(q, h, h.a, .1, 1.3); q[3] = one[0]; q[4] = one[1]; q[5] = one[2]; } return true; }
    if (h.st === 'bomb') { keys(q, [[0, HOLD], [.46, LIFT], [.56, LIFT], [.9, OVER], [1, OVER]], u); return true; }
    if (h.st === 'psi') { mix(q, HOLD, DRAW, flat(part(u, 0, .12))); if (h.pull && u > .06) { mine.p = pl.p; mine.yaw = pl.face; tmp2.copy(pl.p).setY(pl.p.y + 1.42); tmp.copy(h.pull).sub(tmp2).setLength(.56).add(tmp2); reachFor(q, 'hR', into(mine, tmp), flat(part(u, .06, .16))); q[21] = 0; q[11] += .12 * Math.cos(u * 14); } return true; }
    if (h.st === 'heave') { keys(q, [[0, HOLD], [.5, LIFT], [.72, LIFT], [.92, HEAVE], [1, HEAVE]], u); const s = Math.sin(h.real * 37) * .02; if (u < .75) q[11] += s; return true; } if (h.st === 'toss') { keys(q, [[0, HOLD], [.35, LOAD], [.8, LIFT], [1, LIFT]], u); return true; } mix(q, HOLD, WHIRL, flat(u * 3)); return true;
  }
  // Both hands on them: at the collar, or round the ankles.
  function grip(q, h, a, wide, y, theirs) { mine.p = pl.p; mine.yaw = pl.face; const s = size(a), top = a.jet ? y * s : Math.min(1.3, a.h * .62), d = a.jet ? .16 : a.r * .55; F.set(Math.sin(pl.face), 0, Math.cos(pl.face)); S.set(F.z, 0, -F.x); for (const [id, k] of [['hL', 1], ['hR', -1]]) { tmp.copy(theirs ? pl.p : a.p).addScaledVector(F, theirs ? .3 : -d).addScaledVector(S, k * wide); tmp.y = theirs ? pl.p.y + y : a.p.y + top; reachFor(q, id, into(mine, tmp), 1); } }
  function hold(q, h) { mine.p = pl.p; mine.yaw = pl.face; S.set(Math.cos(pl.face), 0, -Math.sin(pl.face)); for (const [id, k] of [['hL', 1], ['hR', -1]]) reachFor(q, id, into(mine, tmp.copy(h.H).addScaledVector(S, k * .1)), 1); q[20] = q[21] = 1; }
  function ankles(q, h) { const a = h.a; mine.p = pl.p; mine.yaw = pl.face; F.set(Math.sin(pl.face), 0, Math.cos(pl.face)); S.set(F.z, 0, -F.x); const l = pivot(a), y = a.p.y + l; for (const [id, k] of [['hL', 1], ['hR', -1]]) { tmp.copy(a.p).addScaledVector(F, -l * (a.jet || a.d.walks ? .84 : .5)).addScaledVector(S, k * .11); tmp.y = y; reachFor(q, id, into(mine, tmp), 1); } }

  /* ---- the camera ---- */
  // While you drain them: round to the side and in, first on the hand, then up to your face as it fills you.
  function watch(cam) { const h = now, e = h.eye, u = flat(h.real / h.long), w = e.w + near(h.f + PI * .72 * Math.sign(near(e.w - h.f) || 1) - e.w) * .45 * u, R = e.R * lerp(.95, .62, flat(h.real / 1.6)), j = soft() ? 0 : .004 * (.4 + h.u); cam.up.set(0, 1, 0); tmp.copy(pl.p).setY(pl.p.y + 1.35).lerp(M, .55 - .25 * u); cam.position.set(tmp.x + Math.sin(w) * R + Math.sin(h.real * 53) * j, Math.max(e.y, tmp.y - .5) + Math.sin(h.real * 61) * j, tmp.z + Math.cos(w) * R); cam.lookAt(tmp); const fov = cam.aspect < .8 ? 58 : 44; if (Math.abs(cam.fov - fov) > .05) { cam.fov = fov; cam.updateProjectionMatrix(); } }
  // Wide: from low at the side, the first angle with nothing in the way. Then close: a face, and in front of it the hands.
  function wide() { const h = now, W = world(), a = h.a, high = innerWidth < innerHeight, R = clamp(h.gap * .9 + 2.1 + (a.big ? a.h * .75 : 0), 3.2, 14) * (high ? 1.75 : 1); for (const w of [1.35, -1.35, 1.05, -1.05, .7, -.7, 2, -2]) { const p = new V(M.x + Math.sin(h.f + PI + w) * R, 0, M.z + Math.cos(h.f + PI + w) * R); p.y = Math.max(h.base + .55, W.floor(p.x, p.z, h.base + 1) + .4); let ok = true; for (let i = 1; i <= 20 && ok; i++) { tmp.copy(M).lerp(p, i / 19); ok = !W.solid(tmp.x, tmp.y, tmp.z); } if (ok) return { w: h.f + PI + w, R, y: p.y }; } return { w: h.f + PI + .6, R: 2.6, y: M.y + .4 }; }
  function frame(cam) {
    if (now.st === 'drain') return watch(cam); const h = now, a = h.a, high = cam.aspect < .8, j = soft() ? 0 : .004 + .006 * (h.surge || 0) + (h.real > .9 ? .003 : 0), sh = Math.sin(h.real * 51) * j, sv = Math.sin(h.real * 63 + 1) * j; let fov; cam.up.set(0, 1, 0);
    if (h.view < 0) { const e = h.eye, w = e.w + Math.min(h.real, 9) * .03, R = e.R * (1 - .12 * flat(h.real / 1.2)); cam.position.set(M.x + Math.sin(w) * R + sh, e.y + sv, M.z + Math.cos(w) * R); cam.lookAt(tmp.copy(M).setY(lerp(h.base, M.y, .72) + (a.big ? .35 * (a.h - 1.8) * .3 : 0))); fov = high ? 58 : 46; }
    else { const you = h.view === 0, z = you ? 1 : Math.max(1, tall(a) / 1.8), d = you ? 1 : -1, k = h.side, drift = Math.min(h.viewT, 3) * .02; // between the arms of the other one, so that the hands frame the face
      if (you) tmp2.copy(pl.p).setY(pl.p.y + 1.56).addScaledVector(F, .1); else tmp2.copy(a.p).setY(h.base + (a.jet ? 1.56 * size(a) : h.sh + .16 * a.h / 1.8)).addScaledVector(F, -.1 * z);
      cam.position.copy(M).addScaledVector(F, d * ((you && a.big ? .12 : .27) - drift * .5)).addScaledVector(S, k * .05); cam.position.y = M.y + .06 + sv; cam.position.x += sh; cam.lookAt(tmp.copy(tmp2).lerp(M, .12)); fov = high ? 80 : 60; }
    if (Math.abs(cam.fov - fov) > .05) { cam.fov = fov; cam.updateProjectionMatrix(); }
  }
  return {
    moves: MOVES, go, fling, begin, run, reach, clasp, stance, frame, wide: () => shot, get on() { return !!now; }, get st() { return now?.st || ''; }, get now() { return now; }, get seen() { return (now?.st === 'hands' || now?.st === 'drain') && !!now.eye; }, get hands() { return now?.st === 'hands' || now?.st === 'drain'; }, weak, rank, ready, drain, get spare() { return now ? null : foes.find(a => weak(a) && a.p.distanceTo(pl.p) < a.r + 6) || null; }, set gap(v) { gap = v; },
    // The other one's body is in the way of a close picture.
    get view() { return now?.st === 'hands' && now.eye ? now.view : -1; }, reaches: a => !!a.grab, wait: GO,
    // A blow got through to you first.
    hit() { if (now?.st === 'reach') now = null; },
    drive(dt, v) { const h = now; if (!h) return false; if (h.st === 'reach') { const a = h.a; if (a) { tmp.copy(a.p).sub(pl.p); const y = tmp.y, l = Math.hypot(tmp.x, tmp.z) || 1, s = clamp((l - rim(a) - .6) / .05, 0, 19); v.x = tmp.x / l * s; v.z = tmp.z / l * s; pl.face = Math.atan2(tmp.x, tmp.z); if (pl.fly || off() > .7 || a.swat) v.y = clamp(y * 9, -18, 18); } else { v.x = Math.sin(pl.face) * 6; v.z = Math.cos(pl.face) * 6; } return true; } v.set(0, 0, 0); if (off() > .3) pl.ground = false; return true; },
    // True while nothing else in the fight should move. real: seconds on your own clock.
    update(dt, real) { gap -= dt; me.cool.grab = Math.max(0, (me.cool.grab || 0)); if (!now) return false; const h = now; h.t += dt; h.real += real; if (h.st === 'hands') { struggle(dt, real); return now?.st === 'hands'; } if (h.st === 'drain') { drink(dt, real); return now?.st === 'drain'; } step(dt); return false; },
    draw(dt, cam) { flow(dt); const h = now, sips = h?.st === 'drain', on = h?.st === 'hands' || sips, k = on ? flat((h.real - .25) / 1.1) : 0, s = soft(); for (let i = 0; i < 2; i++) { const a = i ? h?.a : null, f = flames[i], o = storms[i]; if (!on) { if (f.k > .01) f.k *= .8; if (f.k <= .01) { f.hide(); o.hide(); } else { f.show(dt, f.p, f.h, f.r, 0, null, cam, s); o.show(dt, f.p, 0, .5, 0, s); } continue; } const close = h.view >= 0 && h.eye, u = sips ? i ? 1 - h.u * 3 : h.u * 2 : i ? -h.u : h.u; (f.p ||= new V()).copy(i ? a.p : pl.p); f.h = i ? tall(a) : 1.85; f.r = i ? Math.max(.5, a.r * .8) : .5; f.show(dt, f.p, f.h, f.r, k * (.62 + .3 * u + .35 * (h.surge || 0)) * (close ? h.view === i ? 1.7 : 0 : 1), null, cam, s); o.show(dt, f.p, close ? 0 : k * (sips ? .3 : .6 + .3 * u), .4, f.p.y - h.floor, s); } },
    clear() { if (now?.a?.grip) free(now.a); if (now) focus.drop(); now = null; gap = 5; me.cool.grab = 0; for (const f of flames) f.hide(); for (const s of storms) s.hide(); }
  };
}
