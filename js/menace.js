// The strong ones power up as well. You sense it: you turn to them, everything holds still for a moment, and then they gather for a few seconds. In
// that time you can power up yourself or stop them. A weak one stops at any blow, a strong one only at heavy ones, and the strongest at nothing less than
// finishers, blasts and throws. Once they are full they hit harder, take less and move faster, and now and then they vanish and come out behind you.
// If you are at full power too you catch the blow without looking, and send them back where they came from.
import * as THREE from 'three';
import { clamp, lerp } from './core.js';
import { key, btn } from './binds.js';
import { VANISH, pose, strike as act } from './kata.js';
import { girth, into, reachFor } from './impact.js';
import { Storm } from './aura.js';
import { armsOf, bendArm } from './grapple.js';
import { nameOf } from './riposte.js';
import { gear } from './shop.js';

const V = THREE.Vector3, UP = new V(0, 1, 0), PI = Math.PI, flat = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
// Who can do it. odds: how likely each time there is a chance, level: what it takes to stop them (see HEAVY), need: how much of it.
const WHO = { man: { odds: .3, level: 1, need: 55 }, stalker: { odds: .28, level: 1, need: 50 }, blade: { odds: .2, level: 1, need: 45 }, hulk: { odds: .3, level: 2, need: 80 }, warden: { odds: .22, level: 2, need: 70 }, captain: { odds: .4, level: 2, need: 80 }, elder: { odds: .45, level: 2, need: 95 }, soldier: { odds: .5, level: 3, need: 110 }, colossus: { odds: .5, level: 3, need: 130 } };
const HEAVY = [1, 1, .3, 0]; // by level: how much a light blow counts. A heavy one always counts in full.
const LONG = [4.6, 4, 3.5], GAP = [24, 19, 15], FIRST = 9, LAST = [13, 15, 17], EVERY = .5; // seconds, on Normal, Hard and Brutal: to fill up, until the next one, and how long it lasts
export const TAKES = .62, DEALS = 1.35, FASTER = 1.2; // at full power: what is left of your blows, what theirs are worth, and their speed
const HOP = [4.4, 3.4, 2.6], AGAIN = 9, SENSE = 1.75, SHORT = 1.15, BRIEF = .95, QUICK = .6, CATCH = .4; // CATCH: how likely you catch one of them at full power as it comes out behind you. between two times that one comes out behind you, between two catches, and how long the first and the later warnings are (the last two: of a blast, and of one that comes at once)
const MEET = .24, HELD = 1.3, DONE = 1.95; // the catch: when the blow arrives, how long you hold it, when it is over
const TURN = pose({ aL: -.4, sL: .5, eL: -1.1, aR: -1.35, sR: -.5, eR: -.5, tL: -.5, kL: .75, tR: .35, kR: .5, bob: -.14, lean: .08, turn: 0, nod: -.05, fR: .4, gL: 1, gR: 0 });

export function createMenace({ me, pl, live, foes, world, plan, grade, tier, hard, aim, focus, surge, snd, soft, films, open, near3, hint, say, freeze, burst, pop, ring, dent, damage, behind, pounce, body, front, busy, add, crash, clearShot, tint, cheer }) {
  const storms = [new Storm(), new Storm()]; for (const s of storms) add(s.g); const tmp = new V(), F = new V(), S = new V(), C = new V(), mine = { p: null, yaw: 0, tilt: 0, rise: 0, size: 1 }, his = { ...mine };
  let gap = FIRST, tick = 0, chance = false, scene = null, seenN = 0, hop = 3, rest = 0, told = 0, felt = 0, caught = 0, clock = 0; // scene: { kind: 'sense' or 'catch', a, t, ... }
  const who = a => a.man && !hard(a) && !a.who.wild && !a.boss && plan().wits ? null : WHO[a.kind], levelOf = a => a.boss ? 3 : (WHO[a.kind]?.level || 1) + (a.man && a.d.hard ? 1 : 0), tall = a => a.h * (a.jet ? a.d.size : 1);
  const hue = a => a.glow || (a.who?.wild ? ['#a03cff', '#ecd8ff'] : a.kind === 'stalker' ? ['#4a4cff', '#dfe4ff'] : a.kind === 'captain' || a.man ? ['#ffa51c', '#fff0c0'] : ['#ff2f0c', '#ffd9a0']);

  /* ---- they power up ---- */
  function starts(a, far) {
    if (!chance || a.st !== 'chase' || a.lit > 0 || gap > 0) return false; const w = who(a); if (!w || a.t < .3 || a.open > 0 || a.air && !a.swat || a.hp <= 0 || a.nova || a.beam || a.grab || a.prey?.hp > 0 || busy() || focus.prompt || far > 30 || foes.some(b => b.rise || b.nova || b.beam) || foes.filter(b => b.lit > 0).length > (plan().many ? 1 : 0) || plan().quiet || !clearShot(a)) return false;
    chance = false; if (Math.random() > w.odds * (a.boss ? 2 : 1) * (a.hp < a.d.hp * .7 ? 1.5 : .8)) return false; return start(a);
  }
  function start(a) {
    const w = WHO[a.kind] || WHO.man, g = grade(), name = nameOf(a); a.st = 'wind'; a.t = 0; a.move = 'rise'; a.mark = a.rip = null; a.v.multiplyScalar(.2); a.asked = true; a.stay = LONG[g] + (a.big ? .4 : 0); a.fade = 0; a.rise = { took: 0, level: levelOf(a), need: w.need * (tier()?.hp || 1) * (a.boss ? 1.5 : 1), beat: 0, real: 0 }; gap = GAP[g] * (.8 + Math.random() * .5);
    surge.free(a.stay + 1.5); const p = near3('tap Blast twice and hold to power up too', `press ${key('blast')} twice and hold to power up too`, `press ${btn('blast')} twice and hold to power up too`), way = ['', 'Any blow stops it', 'Heavy blows stop it: finishers, blasts, throws', 'Only finishers, blasts and throws can stop it'][a.rise.level]; a.rise.word = `${name} is powering up! ${way}, or ${p}.`;
    snd.noise?.('lowpass', 420, 60, 1.3, .4); if (Math.random() >= gear.sense) return true; // you did not feel it: see for yourself
    aim.set(a, true); snd.warn?.(); snd.notes?.([[52, 44, 0, 1.2], [620, 590, .05, .5]], 'sine', .1); say('You sense danger'); ring(a.p, .3, a.r + 3, .8, hue(a)[0], false);
    const eye = films() && !body().first && view(a); if (eye) { me.atk = me.chase = me.lunge = null; me.str = ''; me.buf = me.dash = me.duck = me.charge = me.holdP = 0; me.want.blast = false; scene = { kind: 'sense', a, t: 0, long: seenN++ ? SHORT : SENSE, eye, face: pl.face }; hint('You sense danger.', 1.4); } else hint(a.rise.word, 4);
    return true;
  }
  // The same moment for somebody who charges a blast (js/clash.js), so that you know who it is and can answer with yours. A blast of your own that
  // you are already holding stays with you, and so does your combo. False: no room for it, or no films.
  function sense(a) {
    const eye = !scene && films() && !body().first && view(a); if (!eye) return false; me.atk = me.chase = null; me.buf = me.dash = me.duck = me.holdP = 0; scene = { kind: 'sense', a, t: 0, long: a.beam?.fast ? QUICK : felt++ < 2 ? SENSE : BRIEF, eye, face: pl.face };
    snd.notes?.([[52, 44, 0, 1], [620, 590, .05, .4]], 'sine', .08); ring(a.p, .3, a.r + 3, .8, glare(a)[0], false); say('You sense a blast'); hint(`${nameOf(a)} is charging a blast!`, 1.4); return true;
  }
  const glare = a => a.beam ? [a.beam.w.col, '#fff0d8'] : hue(a);
  // From behind your shoulder towards them, and whether that is free.
  function view(a) {
    const W = world(), w = Math.atan2(a.p.x - pl.p.x, a.p.z - pl.p.z), l = pl.p.distanceTo(a.p), free = (p, q) => { for (let i = 0; i <= 12; i++) { tmp.lerpVectors(p, q, i / 12); if (W.solid(tmp.x, tmp.y, tmp.z)) return false; } return true; }, face = pl.p.clone().setY(pl.p.y + 1.58), top = a.p.clone().setY(a.p.y + tall(a) * .6);
    for (const s of [1, -1]) { const near = new V(face.x + Math.sin(w + s * .5) * 1.15, face.y + .02, face.z + Math.cos(w + s * .5) * 1.15), R = clamp(2.2 + tall(a) * .95, 3.4, 10), k = Math.min(R, l * .8), away = new V(a.p.x + Math.sin(w + PI + s * .5) * k, 0, a.p.z + Math.cos(w + PI + s * .5) * k); away.y = Math.max(a.p.y + .45, W.floor(away.x, away.z, a.p.y + .8) + .4); if (free(near, face) && free(away, top)) return { near, away, face, s, w }; } return null;
  }
  // A blow while they gather. True: it does not make them flinch.
  function took(a, n, way) {
    const r = a.rise; if (!r) return false; const heavy = !!way || n >= 21; r.took += n * (way === 'beam' ? 2.2 : heavy ? 1 : HEAVY[r.level]); if (!heavy && r.level > 1 && !(r.weak > 0)) { r.weak = 1.2; say(r.level > 2 ? 'Too weak' : 'Barely felt it'); } if (r.took < r.need * (r.level < 2 && !heavy ? .8 : 1)) return true;
    stop(a); a.st = 'hurt'; a.t = 0; a.stay = a.open = 1.7; a.move = ''; return false;
  }
  function stop(a, quiet) { if (!a.rise) return; a.rise = null; if (scene?.a === a) scene = null; if (quiet) return; tmp.copy(a.p).setY(a.p.y + a.h * .6); burst(tmp, 24, hue(a)[1], 8, 6, 1.2); pop(tmp, 2.2, hue(a)[1], .35); snd.crack?.(); focus.fill(.2); say('Interrupted'); hint(`${nameOf(a)} loses it all.`, 2); cheer?.(2); }
  // One of them, while they gather. False: they are free again.
  function run(a, dt) {
    const r = a.rise; if (!r) return false; if (a.st !== 'wind' || a.move !== 'rise' || a.hp <= 0) { stop(a, a.hp <= 0); return false; } a.v.multiplyScalar(1 - Math.min(1, dt * 7)); a.face = Math.atan2(pl.p.x - a.p.x, pl.p.z - a.p.z); r.weak = Math.max(0, (r.weak || 0) - dt); const u = a.t / a.stay;
    if ((r.beat -= dt) <= 0) { r.beat = .5; ring(a.p, a.r + 3.4 + u * 2, .5, .45, hue(a)[0], false); if (!soft()) freeze(0, .05 + .08 * u); } grit(dt * (18 + 44 * u), a.p, a.r + 2.6); if (u < 1) return true; full(a); return true;
  }
  const grit = (n, p, R) => { if (Math.random() > n * (soft() ? .5 : 1)) return; const w = Math.random() * 6.3, l = .6 + Math.random() * R; burst(tmp.set(p.x + Math.sin(w) * l, world().floor(p.x, p.z, p.y + .4) + .1, p.z + Math.cos(w) * l), 1, '#c9c2b4', .4, 9, 1.1); };
  function full(a) {
    const g = grade(), c = hue(a), p = a.p.clone().setY(a.p.y + a.h * .55); a.rise = null; a.st = 'chase'; a.t = 0; a.move = ''; a.cd = .7; a.lit = LAST[g] * (a.boss ? 1.3 : 1); a.d = { ...a.d, speed: a.d.speed * FASTER }; a.haste = (a.haste || 1) * 1.3; a.wary = 1; hop = 1.6; burst(p, 34, c[0], 12, 8, 1.5); pop(p, 3.4, c[1], .45); ring(a.p, .5, 9, .6, c[1], false); ring(a.p, .4, 6, .45, c[0], false); front(p, 26, c[1]); if (a.p.y - world().floor(a.p.x, a.p.z, a.p.y + .4) < 1) dent(a.p, 2.2 + a.r * .6); snd.boom?.(1); snd.noise?.('lowpass', 1500, 60, .9, .4); freeze(.05, .3); say(`${nameOf(a)}: full power`);
    if (pl.p.distanceTo(a.p) < 5 + a.r && me.safe <= 0) { tmp.copy(pl.p).sub(a.p).setY(0).normalize(); me.knock.copy(tmp).multiplyScalar(13); me.knockT = .22; me.stun = Math.max(me.stun, .2); }
    if (told++ < 3) hint(`${nameOf(a)} is at full power for ${Math.round(a.lit)} seconds: harder blows, tougher, and it may turn up behind you.`, 4.5);
  }
  function fades(a) { a.lit = 0; a.d = { ...a.d, speed: a.d.speed / FASTER }; a.haste = (a.haste || 1) / 1.3; if (live(a)) say(`${nameOf(a)} is spent`); }

  /* ---- gone, and then behind you ---- */
  function comes(a, far) {
    if (!(a.lit > 0) || hop > 0 || a.st !== 'chase' || a.t < .25 || a.cd > .5 || a.air && !a.swat || a.d.fixed || a.r > 2 && !(me.lit > 0) || a.prey?.hp > 0 || far > 32 || busy() || focus.prompt || me.safe > .3 || foes.some(b => b !== a && b.st === 'strike' && b.p.distanceTo(pl.p) < 4)) return false; hop = HOP[grade()] * (.8 + Math.random() * .7);
    if (!behind(a)) return false; const eye = me.lit > 0 && Math.random() < CATCH && rest <= 0 && a.hp > 0 && armsOf(a) && films() && !body().first && side(a); if (eye) { grab(a, eye); return true; } pounce(a, a.big ? 19 : 15); return true;
  }
  // Somewhere at the side from where both of you can be seen.
  function side(a) { const W = world(), w = Math.atan2(a.p.x - pl.p.x, a.p.z - pl.p.z), R = (2.5 + a.r + (a.big ? tall(a) * .5 : 0)) * (innerWidth < innerHeight ? 1.5 : 1); for (const o of [1.5, -1.5, 1.1, -1.1, 1.9, -1.9]) { const e = new V(pl.p.x + Math.sin(w + o) * R, pl.p.y + 1.25, pl.p.z + Math.cos(w + o) * R); let ok = true; for (let i = 0; i <= 12 && ok; i++) { tmp.copy(pl.p).setY(pl.p.y + 1.35).lerp(e, i / 12); ok = !W.solid(tmp.x, tmp.y, tmp.z); } if (ok) return { o, R }; } return null; }
  function grab(a, eye) {
    rest = AGAIN; const w = Math.atan2(a.p.x - pl.p.x, a.p.z - pl.p.z), kick = !!a.jet && Math.random() < .45, z = a.jet ? a.d.size : 1, arms = armsOf(a), gap = kick ? 1.28 * z : a.jet ? 1.05 * z + .15 : Math.max(.55 + arms.len * .72 + .1, girth(a, a.face, .3, 2.6) + .3); me.atk = me.chase = me.lunge = null; me.str = ''; me.buf = me.dash = me.duck = me.charge = me.holdP = me.stun = me.knockT = me.reelT = 0; me.want.blast = false; pl.v.set(0, 0, 0);
    scene = { kind: 'catch', a, t: 0, w, eye, kick, arms, c: { ...VANISH.P, blow: kick ? 'round' : 'straight', at: .14, long: .42, hits: 1, end: true }, hit: false, sent: false, from: Float32Array.from(body().pose), gap, y: kick ? 1.42 : 1.36, high: a.big ? Math.max(0, Math.min(arms.sh - 1.9, a.h * .4)) : 0, base: pl.p.y, at: a.p.clone() };
    if (scene.high < .25) scene.high = 0; a.st = 'led'; a.t = 0; a.move = ''; a.mark = a.rip = null; a.v.set(0, 0, 0); a.air = true; a.lead = () => scene?.a === a; a.grip = { tilt: 0, fast: 1e4, pose: theirs, arms: a.jet ? null : reaches }; if (a.jet?.gun) { const j = a.jet; scene.kit = [j.gun.visible, j.wall.visible, j.plate.visible]; j.gun.visible = j.wall.visible = false; } snd.whoosh?.(true); set();
  }
  function set() { const s = scene, a = s.a, u = flat(s.t / MEET); F.set(Math.sin(s.w), 0, Math.cos(s.w)); S.set(F.z, 0, -F.x); a.p.x = lerp(s.at.x, pl.p.x + F.x * s.gap, u); a.p.z = lerp(s.at.z, pl.p.z + F.z * s.gap, u); a.p.y = s.at.y; pl.p.y = s.base + s.high * u; if (s.high) pl.ground = false; pl.v.set(0, 0, 0); a.v.set(0, 0, 0); pl.face = s.w - 1.05 * (s.sent ? 1 - flat((s.t - HELD) / .16) : 1); a.face = s.w + PI; const j = s.hit && !s.sent ? Math.sin(s.t * 47) * .008 * (soft() ? .3 : 1) : 0; C.copy(pl.p).addScaledVector(F, .5 + j).setY(pl.p.y + s.y + j); }
  // Their pose: the blow, stopped in your hand.
  function theirs(q, a) { const s = scene; if (!s) return; const t = Math.min(s.t / MEET, 1) * s.c.at, r = act(q, s.c, t, null); a.face = s.w + PI + r.spin; a.grip.tilt = r.flip; his.p = a.p; his.yaw = a.face; his.size = a.d.size; if (s.t > MEET * .55) reachFor(q, s.kick ? 'fR' : 'hR', into(his, tmp.copy(C)), flat((s.t / MEET - .55) / .45)); if (s.hit) { q[25] = .9; q[11] += Math.sin(s.t * 41) * .015; } }
  function reaches(a) { const s = scene; if (!s || s.t < MEET * .4) return; F.set(Math.sin(s.w), 0, Math.cos(s.w)); bendArm(a, s.arms, 1, F, C); }
  // Yours: half turned, looking over your shoulder, one hand out to the side.
  function stance(q) {
    const s = scene; if (!s) return false; me.flip = me.rise = 0; if (s.kind === 'sense') { for (let i = 0; i < 26; i++) q[i] = 0; const u = flat(s.t / .3); q[0] = -.25 * u; q[1] = .3 * u; q[2] = -1.1 * u; q[3] = -.2 * u; q[4] = -.32 * u; q[5] = -1 * u; q[6] = -.22 * u; q[7] = .35 * u; q[8] = .2 * u; q[9] = .25 * u; q[10] = -.06 * u; q[11] = .05; q[16] = -.06; q[20] = q[21] = u; q[24] = 1; return true; }
    const u = flat(s.t / (MEET * .8)); for (let i = 0; i < 26; i++) q[i] = lerp(s.from[i], TURN[i], u); q[17] = -.75 * u; q[24] = 1; q[25] = s.hit ? .35 : 0; if (s.hit) q[11] += Math.sin(s.t * 41 + 1) * .012; if (s.high) { q[6] = -.4; q[7] = .85; q[8] = .15; q[9] = .7; q[10] = 0; } if (!s.sent) { mine.p = pl.p; mine.yaw = pl.face; reachFor(q, 'hR', into(mine, tmp.copy(C)), u); } return true;
  }
  function play(dt, real) {
    const s = scene, a = s.a; if (!foes.includes(a) || a.hp <= 0 || !['wind', 'led'].includes(a.st)) { let_(); return; } s.t += real; me.safe = Math.max(me.safe, .5); me.buf = 0; pl.v.set(0, 0, 0);
    if (s.kind === 'sense') { if (!a.rise && !a.beam) return let_(); if (a.rise) a.rise.real = s.t; else a.beam.swell = (a.beam.fast ? .9 : .45) * flat(s.t / s.long); pl.face = s.eye.w + lerp(1.1, 0, flat(s.t / .28)); grit(real * 40, a.p, a.r + 2.6); if (!s.cut && s.t > s.long * .42) { s.cut = true; if (a.beam) a.face = Math.atan2(pl.p.x - a.p.x, pl.p.z - a.p.z); snd.boom?.(a.beam ? .4 : .7); ring(a.p, .4, a.r + 5, .5, glare(a)[1], false); burst(tmp.copy(a.p).setY(a.p.y + .4), 16, glare(a)[0], 6, 9, 1.2); if (!soft()) freeze(0, .16); } if (s.t >= s.long) let_(); return; }
    set(); if (!s.hit && s.t >= MEET) { s.hit = true; crash.hit(C, tmp.copy(F).multiplyScalar(-1).clone(), 1.8, { col: tint()[1] }); crash.land(pl.p, 1.1); pop(C, 1.6, '#ffffff', .3); pop(C, 2.6, tint()[1], .5); burst(C, 26, tint()[1], 9, 5, 1.1); burst(C, 14, hue(a)[0], 7, 5); ring(tmp.copy(pl.p).setY(pl.p.y + .1), .4, 7, .55, '#ffe9c0', false); front(C.clone(), 18, '#ffffff'); if (!s.high) dent(pl.p, 2.6); snd.hit?.(1); snd.boom?.(1); freeze(.06, .34); say('Caught it'); if (caught++ < 2) hint(`At full power you catch ${s.kick ? 'the kick' : 'the punch'} before it lands.`, 2.6); cheer?.(4); }
    if (s.hit && !s.sent) { grit(real * 60, pl.p, 3); if (Math.random() < real * (soft() ? 5 : 16)) burst(C, 1, Math.random() < .5 ? tint()[1] : hue(a)[0], 4, 4, .6); }
    if (!s.sent && s.t >= HELD) { s.sent = true; const p = a.p.clone(); free(a); me.atk = { c: { ...VANISH.P, blow: 'round', long: .5, at: .12, hurt: 0, hits: 1, end: true, name: '' }, a, t: .06, hit: true, n: 9, way: '' }; a.open = .3; damage(a, 52, pl.p, 'away', 1.6); if (live(a)) { if (a.big) { a.st = 'hurt'; a.t = 0; a.stay = a.open = 1.3; } else me.chase = { a, n: 0, t: 1.2 }; } p.y += Math.min(1.5, a.h * .6); crash.hit(p, F, 2.4); if (live(a)) crash.launch(p, a.v, 1.2); pop(p, 2.2, '#ffe2a0', .35); burst(p, 22, '#ffe2a0', 9, 6); snd.hit?.(1); snd.boom?.(.8); say('Sent back'); let_(); me.safe = Math.max(me.safe, .5); }
  }
  function free(a) { if (scene?.kit && a.jet) [a.jet.gun.visible, a.jet.wall.visible, a.jet.plate.visible] = scene.kit; a.lead = a.grip = null; if (a.st === 'led') { a.st = 'chase'; a.t = 0; } a.air = false; a.tip = 0; if (a.jet) a.jet.tilt = 0; a.cd = Math.max(a.cd, .8); }
  // Back to the fight, whatever was on.
  function let_() { const s = scene; scene = null; if (!s) return; const a = s.a; if (s.kind === 'sense') { pl.yaw = s.eye.w + PI; pl.pitch = -.04; if (a.rise) hint(a.rise.word, 4.5); if (a.beam) { pl.pitch = clamp(Math.atan2(a.p.y + a.h * .5 - pl.p.y - 1.25, Math.max(3, Math.hypot(a.p.x - pl.p.x, a.p.z - pl.p.z))) - .07, -.95, .8); hint(a.beam.word, 3.5); } if (!a.beam?.fast) focus.glide(.35); } else { if (a.grip) free(a); if (s.high) pl.p.y = Math.max(s.base, world().floor(pl.p.x, pl.p.z, pl.p.y + .5)); pl.yaw = pl.face + PI; pl.pitch = -.05; } }

  return {
    starts, run, sense, took, stop, start, comes, hue, stance, get on() { return !!scene; }, get scene() { return scene; }, get seen() { return !!scene; }, set gap(v) { gap = v; }, get gap() { return gap; }, set hop(v) { hop = v; }, set rest(v) { rest = v; },
    // Whoever stands behind a blow, by where it came from: how much more it does.
    worth: from => foes.some(a => a.lit > 0 && (a.p === from || a.spot === from)) ? DEALS : 1, skip() { if (!scene) return; if (scene.kind === 'sense') let_(); else scene.t = Math.max(scene.t, HELD); },
    // True while nothing else in the fight should move. real: seconds on your own clock.
    update(dt, real) {
      gap -= dt; hop -= dt; rest -= dt; clock += dt; if ((tick -= dt) <= 0) { tick = EVERY; chance = true; } for (const a of foes) if (a.lit > 0 && (a.lit -= dt) <= 0) fades(a); if (!scene) return false; play(dt, real); return !!scene;
    },
    frame(cam) {
      const s = scene, a = s.a, up = cam.aspect < .8; let fov; cam.up.set(0, 1, 0);
      if (s.kind === 'sense') { const e = s.eye, u = s.t / s.long; if (!s.cut) { cam.position.copy(e.near).addScaledVector(tmp.set(Math.sin(e.w), 0, Math.cos(e.w)), .12 * u); cam.lookAt(tmp.copy(e.face).setY(e.face.y + .02)); fov = up ? 52 : 34; } else { const v = (u - .42) / .58; cam.position.copy(e.away); cam.position.y += .12 * v; tmp.copy(a.p).setY(a.p.y + tall(a) * .58); cam.position.lerp(tmp, .1 * flat(v)); cam.lookAt(tmp); fov = up ? 66 : 50; } }
      else { const e = s.eye, close = s.hit ? flat((s.t - MEET) / .22) : 0, w = s.w + e.o * (1 - .16 * close) + s.t * .05, R = e.R * lerp(1, a.big ? .85 : .8, close), k = soft() ? 0 : s.hit ? .01 * Math.exp(-(s.t - MEET) * 3) + .002 : 0; tmp.copy(C).setY(lerp(pl.p.y + 1.15, C.y, close) + (a.big ? .25 : 0)); cam.position.set(tmp.x + Math.sin(w) * R + Math.sin(s.t * 60) * k, tmp.y + .12 + Math.sin(s.t * 71) * k, tmp.z + Math.cos(w) * R); cam.lookAt(tmp); fov = up ? 60 : 46; }
      if (Math.abs(cam.fov - fov) > .05) { cam.fov = fov; cam.updateProjectionMatrix(); }
    },
    draw(dt, r, cam) { const l = foes.filter(a => live(a) && (a.rise || a.lit > 0)); storms.forEach((s, i) => { const a = l[i]; if (!a) return s.hide(); if (s.a_ !== a) { s.hide(); s.a_ = a; s.tint(...hue(a)); } s.show(a.rise && scene ? r : dt, a.p, a.rise ? .5 + .6 * clamp(a.t / a.stay, 0, 1) : .3 * clamp(a.lit / 3, .3, 1), a.rise ? clamp(a.t / a.stay, 0, 1) : .8, a.p.y - world().floor(a.p.x, a.p.z, a.p.y + .4), soft()); const z = Math.max(1, tall(a) / 2); s.coil.scale.multiplyScalar(z); s.pool.scale.multiplyScalar(z); }); },
    clear() { if (scene?.a.grip) free(scene.a); scene = null; gap = FIRST; tick = 0; chance = false; hop = 3; rest = 0; for (const a of foes) { a.rise = null; a.lit = 0; } for (const s of storms) s.hide(); }
  };
}
