// Those you fight read you, the fighters of the Pit best of all. Each time you go for one of them there is a chance that they see it coming: they are gone before
// it lands, and mostly come out behind you with a blow of their own. Often a key lights up then. Press it in time and you counter
// their counter. Now and then that turns into a short film: the two of you dodge, vanish and strike until you stand apart again.
import * as THREE from 'three';
import { clamp, lerp } from './core.js';
import { girth } from './impact.js';
import { VANISH } from './kata.js';
import { NAMES } from './aim.js';
import { gear } from './shop.js';
import { might } from './mettle.js';

export const READ = [.22, .54], ANSWER = .35, FILM = .35; /* READ: the last on the list of the Pit, and the first */ // chances: that they see it coming, that a key lights up so that you may answer, that the answer becomes a film
const SLACK = .1; // seconds more to dash away when no key lights up
// The other film: they go round your blow or out of your hands, and are at your side with their own. FOX: how often, for the weakest and the strongest. FOXREST: seconds until it can
// happen again. ROUND: seconds they take to get there, TURNED: when the key lights up. Too late, and either you stagger or their blow throws you back.
const FOX = [.05, .5], FOXREST = [14, 7], ROUND = .5, TURNED = .3, FOXKIND = ['blade', 'stalker', 'captain', 'soldier', 'shield'], STUNNED = .95, QUICKEST = [1.15, .75];
const BEAT = .36, BEATS = 7, PART = .6, REST = 12, V = THREE.Vector3;
// Outside the Pit: how often each kind sees a blow coming. Those in SLIP only get out of the way, those in FAR also when it comes from far off.
// What their own blow does, and how long the others leave you alone after one of them did it (Normal, Hard, Brutal).
const SENSE = { blade: .26, gunner: .14, hulk: .22, hornet: .18, man: .22, stalker: .3, captain: .38, soldier: .42, shield: .24, rifle: .18, outlaw: .18, warden: .24, elder: .3, colossus: .24, brood: .12, skitter: .14, spitter: .16, drifter: .16, ray: .16 }, SLIP = ['hornet', 'skitter', 'spitter', 'drifter', 'ray', 'outlaw'], FAR = ['man', 'stalker', 'captain', 'soldier'];
const BACK = { blade: 14, gunner: 11, hulk: 18, stalker: 14, captain: 17, soldier: 21, shield: 13, rifle: 10, warden: 17, elder: 21, colossus: 21, brood: 11 }, GAP = [4, 3.2, 2.4], MEEK = ['turret', 'cannon', 'mite', 'ram', 'spitter'];
export const nameOf = a => a.name || a.who?.name || NAMES[a.kind] || a.kind[0].toUpperCase() + a.kind.slice(1);
const HIGH = ['cross', 'hook', 'round', 'elbow', 'backfist', 'straight'], blow = (name, long = .36, at = .14, hurt = 0) => ({ ...VANISH.P, blow: name, long, at, hurt, hits: 1, end: false, name: '' });

// Under it, or away from it.
const WAY = () => ['under', 'back', 'slip'][Math.random() * 3 | 0];
export function weave(q, back) { if (back) { q[0] = q[3] = -.9; q[1] = .5; q[4] = -.5; q[2] = q[5] = -1.7; q[6] = -.45; q[7] = .7; q[8] = .3; q[9] = .5; q[10] = -.12; q[11] = -.6; } else { q[0] = q[3] = -1.3; q[1] = -.1; q[4] = .1; q[2] = q[5] = -2.1; q[6] = -1.15; q[7] = 1.75; q[8] = -.45; q[9] = 1.5; q[10] = -.4; q[11] = .5; } }

// world, base, plan and grade (0, 1 or 2: how hard it is) are functions, as they change from fight to fight. wits: this is the Pit.
export function createRiposte({ me, pl, live, world, base, plan, grade, focus, snd, films, burst, pop, ring, damage, hurt, moved, say, freeze, reel, told = () => { }, warped = () => { }, eyes = () => false, stays = () => { }, turns = () => { } }) {
  let now = null, rest = 0, foxed = 0, gap = 0, shoved = 0; const wits = () => !!plan().wits, pits = () => wits() && !plan().many; /* many: a crowd in the ring, and they read you no better than outside */ const p2 = new V(), look = new V();
  const gone = p => { burst(p2.copy(p).setY(p.y + 1), 8, '#dffaff', 4, 3, .8); pop(p2.copy(p).setY(p.y + 1), .8, '#bff4ff', .2); };
  const free = p => { const W = world(), b = base(); return (!wits() || Math.max(Math.abs(p.x - b.x), Math.abs(p.z - b.z)) < 13) && !W.solid(p.x, p.y + .9, p.z) && !W.solid(p.x, p.y + .2, p.z) && Math.abs(W.floor(p.x, p.z, p.y + .6) - p.y) < .6; };
  const turn = (a, to) => Math.atan2(to.x - a.x, to.z - a.z);
  // How far apart you stand when they face you, and when you are at their back.
  const front = a => Math.max(a.r + .85, girth(a, a.face) + .55), back = a => a.beast ? girth(a, a.face + Math.PI) + .75 : a.r + .95;
  // Puts q beside p, R away, at the first of these angles that has room. air: for somebody who flies, so there need not be a floor.
  function beside(p, R, w0, turns, q, air) { const W = world(); for (const w of turns) { q.set(p.x + Math.sin(w0 + w) * R, p.y, p.z + Math.cos(w0 + w) * R); const f = W.floor(q.x, q.z, p.y + .6); if (air) { q.y = Math.max(p.y, f); if (q.y - p.y < 1.6 && !W.solid(q.x, q.y + .9, q.z) && !W.solid(q.x, q.y + .2, q.z)) return true; } else { q.y = f; if (Math.abs(f - p.y) < 1.6 && free(q)) return true; } } return false; }
  function halt(a, st, stay = 0) { a.st = st; a.t = 0; a.stay = stay; a.v.set(0, 0, 0); a.move = ''; a.blockT = 0; a.rip = a.mark = null; a.fade = 0; if (a.ring) { a.ring.life = 0; a.ring = null; } }
  function wind(a, stay, c) { halt(a, 'wind', stay); a.seq = [c]; a.i = a.ct = a.miss = 0; a.hitT = false; a.move = 'hit'; }
  const sense = a => pits() ? lerp(...READ, might(a)) * [.9, 1, 1.12][grade()] : (SENSE[a.kind] || 0) ? Math.min(.5, (SENSE[a.kind] + .12 * might(a) + (a.d.hard ? .12 : 0)) * [.85, 1.05, 1.3][grade()]) : 0;

  // Out of the way so that you can see it: to q in one move, if nothing stands between. Those with two legs whirl or roll there, the rest hop.
  function step(a, q) { const W = world(); for (const u of [.35, .7]) { p2.copy(a.p).lerp(q, u); if (W.solid(p2.x, p2.y + .9, p2.z) || W.solid(p2.x, p2.y + .3, p2.z)) return null; } const s = (q.x - a.p.x) * Math.cos(a.face) - (q.z - a.p.z) * Math.sin(a.face) > 0 ? 1 : -1, back = (q.x - a.p.x) * Math.sin(a.face) + (q.z - a.p.z) * Math.cos(a.face) < -1.6; return { from: a.p.clone(), to: q.clone(), t: 0, long: .36, s, k: a.jet ? back ? 'flip' : Math.random() < .5 ? 'whirl' : 'roll' : 'hop' }; }
  // The same without leaving the spot.
  function sway(a, t) { a.duck = a.duck0 = t; a.sway = Math.random() < .5; a.way = ['under', 'back', 'slip', 'whirl'][Math.random() * 4 | 0]; }

  // One of your blows is about to land on them. True if it does not.
  // sure: they are busy and you stand behind them, so this is the only chance they have of noticing.
  function read(a, far, sure = 0) {
    if (a.slipped === me.go) return true; if (now || a.rise || a.rolled === me.go || a.wary > 0 || focus.prompt || a.open > 0 && !sure || a.air || me.tower || !['chase', 'wind', 'strike', 'hurt'].includes(a.st)) return false;
    a.rolled = me.go; const pit = pits(), level = grade(), man = a.man, slips = SLIP.includes(a.kind); if (!pit && gap > 0 && !sure || Math.random() >= (sure || sense(a))) return false; const q = new V(), back = pl.face + Math.PI, near = !far || FAR.includes(a.kind), hit = !slips && near && (sure || Math.random() < (far ? .5 : .7));
    if (a.big) { if (far || !hit) return false; q.copy(a.p); } else if (!near || slips) { if (!beside(a.p, 2.6, turn(a.p, pl.p), [1.5, -1.5, 2.1, -2.1, 2.8], q, a.swat)) return false; } else if (!beside(pl.p, hit ? front(a) : a.r + 2.4, back, hit ? [0, .5, -.5, 1, -1, 1.5, -1.5] : [1.5, -1.5, 1, -1, 2.2, -2.2, 0], q, a.swat)) return false; if (!pit) gap = GAP[level] * (hit ? 1 : .6);
    if (hit && !far && Math.random() < lerp(...FOX, might(a)) && outfox(a)) { a.slipped = me.go; told(); return true; }
    a.slipped = me.go; a.wary = 2.4; a.prey = null; const seen = !hit && !a.big && !a.fade && step(a, q); if (!a.big && !seen) { warped(a, a.p, q); a.p.copy(q); if (hit) stays(a); } a.face = turn(a.p, pl.p); snd.noise?.('bandpass', 3000, 700, .13, .2, 2); if (!far) { me.atk = me.chase = null; me.str = ''; me.chainT = me.buf = 0; }
    if (!hit) { halt(a, 'chase'); a.cd = .45; if (seen) a.dodge = seen; else sway(a, .34); say(`${nameOf(a)} ${seen ? 'dodges' : 'slips away'}`); told(); return true; }
    const key = Math.random() < ANSWER * gear.read, stay = [.5, .43, .37][level] + (key ? 0 : SLACK); if (man) wind(a, stay, { ...blow('straight', .44, .13, pit ? 17 : 22), end: true, way: 'away' }); else { halt(a, 'wind', stay + (a.big ? .16 : .06)); a.rip = { n: BACK[a.kind] || 12 }; ring(a.p, .3, a.r + 1.9, a.stay, '#ff3a1c', true); snd.warn?.(); } a.asked = true; say(`${nameOf(a)} counters!`);
    if (key && focus.offer(1, () => answer(a), { save: 'Counter back!', done: 'Countered!', badge: 'Counter', real: [1.05, .9, .75][level] })) { now = { a }; me.charge = 0; }
    return true;
  }
  // Gone, and out again at your back. False: there is no room.
  function behind(a) { const q = new V(); if (now || !beside(pl.p, front(a), pl.face + Math.PI, [0, .5, -.5, 1, -1, 1.5, -1.5], q, a.swat)) return false; warped(a, a.p, q); a.p.copy(q); stays(a); a.v.set(0, 0, 0); a.air = false; a.face = turn(a.p, pl.p); a.wary = 1; snd.noise?.('bandpass', 3000, 700, .13, .2, 2); return true; }
  // The blow that follows. n: what it takes. Dash gets you away from it, and mostly a key lights up as well.
  function pounce(a, n) {
    const level = grade(), key = Math.random() < ANSWER * gear.read, stay = [.62, .54, .46][level] + (key ? 0 : SLACK); if (a.man) wind(a, stay, { ...blow('straight', .44, .13, n), end: true, way: 'away' }); else { halt(a, 'wind', stay + (a.big ? .16 : .04)); a.rip = { n }; ring(a.p, .3, a.r + 1.9, a.stay, '#ff3a1c', true); } a.asked = true; snd.warn?.(); say('Behind you!');
    if (key && focus.offer(1, () => answer(a), { save: 'Behind you!', done: 'Countered!', badge: 'Counter', real: [1.1, .95, .8][level] })) { now = { a }; me.charge = 0; }
  }
  // You were quicker.
  function answer(a) {
    now = null; if (!live(a)) return; focus.wake(); me.go++; a.wary = 2.4;
    if (!eyes() && films() && rest <= 0 && Math.random() < FILM && begin(a)) return; // through your own eyes you turn round and hit them where they stand
    const from = pl.p.clone(), q = new V(); if (eyes()) turns(a); else if (beside(a.p, back(a), a.face + Math.PI, [0, .6, -.6, 1.3, -1.3, 2.2, -2.2], q, a.swat)) { warped(null, from, q); pl.p.copy(q); pl.v.set(0, 0, 0); moved(from); }
    pl.face = turn(pl.p, a.p); me.atk = { c: { ...blow('cross', .4, .1), end: true }, a, t: .06, hit: true, n: 9, way: '' }; me.safe = Math.max(me.safe, .7); me.landed = .9; halt(a, 'hurt', .5); a.open = .3; damage(a, 24, pl.p); if (live(a)) reel(a); say('Counter!'); pop(p2.copy(a.p).setY(a.p.y + 1.2), 1.4, '#ffe2a0', .28); snd.hit?.(1); freeze(.08, .2); plan().cheer?.(2);
  }
  // The blow back of one that is not a fighter: what it does is up to its kind, and a step away saves you.
  function lash(a, dt) {
    a.v.multiplyScalar(1 - Math.min(1, dt * 9)); a.face = turn(a.p, pl.p); if (a.t < a.stay) return; const n = a.rip.n; a.rip = null; a.st = 'strike'; a.t = 0; a.stay = .4; a.done = true; a.move = a.swat ? 'charge' : ''; if (a.kind === 'stalker') { a.stay = .6; a.t = .32; }
    snd.whoosh?.(true); const d = a.p.distanceTo(pl.p); if (d < a.r + 2.1 && hurt(n, a.p, 13)) { pop(p2.copy(pl.p).setY(pl.p.y + 1.2), 1, '#ffd9b0', .18); if (a.big) snd.boom?.(.6); }
  }

  /* ---- they slip you ---- */
  // Your blow or your grab goes past them. grab: it was one. False: no room for it, or it is not their kind of thing.
  function outfox(a, grab) {
    if (now || foxed > 0 || a.big && !a.man || !(a.man || FOXKIND.includes(a.kind)) || focus.prompt || me.hp <= 0 || Math.abs(a.p.y - pl.p.y) > 1.4) return false; const W = world(), air = !!a.swat, w0 = turn(pl.p, a.p), R0 = Math.max(.8, Math.hypot(a.p.x - pl.p.x, a.p.z - pl.p.z)), R1 = front(a), ok = p => air ? !W.solid(p.x, p.y + .9, p.z) && !W.solid(p.x, p.y + .2, p.z) : free(p); let side = 0;
    for (const s of Math.random() < .5 ? [1, -1] : [-1, 1]) { let clear = true; for (const u of [.3, .65, 1]) { const w = w0 + s * 2.3 * u, r = lerp(R0, R1, u); if (!ok(p2.set(pl.p.x + Math.sin(w) * r, pl.p.y, pl.p.z + Math.cos(w) * r))) clear = false; } if (clear) { side = s; break; } } if (!side) return false;
    let eye = null; if (films() && !eyes()) for (const s of [side * 1.5, -side * 1.5, side * .9, -side * .9, side * 2.2]) { p2.set(pl.p.x + Math.sin(w0 + s) * 3.6, pl.p.y + .2, pl.p.z + Math.cos(w0 + s) * 3.6); if (air ? ok(p2) : !W.solid(p2.x, p2.y + 1.2, p2.z)) { eye = w0 + s; break; } }
    const m = might(a); foxed = lerp(...FOXREST, m); Object.assign(me, { atk: null, chase: null, lunge: null, str: '', buf: 0, chainT: 0, charge: 0, cast: 0, dash: 0, stun: 0, knockT: 0, duck: 0 }); halt(a, 'chase'); a.duck = 0; a.open = a.stagger = 0; a.air = false; a.prey = null; a.wary = 1.6; a.dodge = { k: ['whirl', 'roll', 'slip'][Math.random() * 3 | 0], t: 0, long: ROUND + .1, s: side, from: a.p.clone(), to: a.p.clone() };
    now = { a, fox: true, film: eye !== null, t: 0, st: 'round', w0, side, R0, R1, eye, at: pl.p.clone().lerp(a.p, .5), m, y: pl.p.y, heavy: Math.random() < .5 }; pl.v.set(0, 0, 0); pl.face = w0; me.atk = { c: blow(grab ? 'straight' : 'cross', .62, .15), a: null, t: 0, hit: true, n: 9, way: '' }; focus.glide(.25); snd.whoosh?.(true); snd.noise?.('lowpass', 500, 120, .6, .3); say(`${nameOf(a)} ${grab ? 'slips your grab' : 'reads you'}`); return true;
  }
  function foxing(dt) {
    const f = now, a = f.a; if (!live(a) || a.hp <= 0) return unfox(); f.t += dt; me.safe = 1; me.buf = 0; pl.v.set(0, 0, 0); if (me.atk) me.atk.t += dt;
    if (f.st === 'round') {
      const u = clamp(f.t / ROUND, 0, 1), e = u * u * (3 - 2 * u), w = f.w0 + f.side * 2.3 * e, r = lerp(f.R0, f.R1, e), y = a.p.y; a.p.set(pl.p.x + Math.sin(w) * r, y, pl.p.z + Math.cos(w) * r); if (!a.swat) a.p.y = world().floor(a.p.x, a.p.z, pl.p.y + .6); else a.p.y += (pl.p.y - y) * Math.min(1, dt * 8); a.face = turn(a.p, pl.p); a.v.set(0, 0, 0); if (a.dodge) a.dodge.t = f.t;
      if (!f.asked && f.t > TURNED) { f.asked = true; snd.warn?.(); f.can = focus.offer(1, () => { if (now === f) { a.dodge = null; now = null; answer(a); } }, { save: 'Behind you!', done: 'Countered!', fail: 'Too slow!', badge: 'Counter', real: lerp(...QUICKEST, f.m) * [1.1, 1, .88][grade()] * (.8 + .2 * gear.read), lose() { if (now === f) land(f); } }); if (!f.can) f.luck = Math.random() < ANSWER * gear.read; }
      if (now !== f || f.st !== 'round') return; if (f.asked && f.t > ROUND && !focus.prompt) { if (f.luck) { a.dodge = null; now = null; return answer(a); } land(f); } return;
    }
    a.ct = Math.min((a.ct || 0) + dt, .44); a.t += dt; a.face = turn(a.p, pl.p);
    if (!f.met && f.t > .14) { f.met = true; const n = f.heavy ? 13 + 7 * f.m : 7 + 4 * f.m; me.safe = 0; me.atk = null; hurt(n, a.p, f.heavy ? 15 : 8); if (me.hp > 0 && !f.heavy) { me.stun = STUNNED; me.knockT = .12; me.reelT = Math.max(me.reelT || 0, .8); me.reelWay = (pl.p.x - a.p.x) * Math.sin(pl.face) + (pl.p.z - a.p.z) * Math.cos(pl.face); } pop(p2.copy(pl.p).setY(pl.p.y + 1.2), 1.2, '#ffd9b0', .22); snd.hit?.(1); snd.boom?.(.4); freeze(.07, .18); say(f.heavy ? 'Countered' : 'Staggered'); plan().cheer?.(2); if (me.hp <= 0) return unfox(); }
    if (f.met && f.t > .3) unfox();
  }
  // You were too late.
  function land(f) { const a = f.a; f.st = 'hit'; f.t = 0; a.dodge = null; halt(a, 'strike', .5); a.done = true; if (a.jet) { a.seq = [{ ...blow('straight', .44, .13), end: true }]; a.i = a.ct = 0; a.hitT = true; a.from = Float32Array.from(a.jet.pose); a.from.spin = 0; } if (a.swat) a.move = 'charge'; else if (!a.man) a.move = 'cut'; snd.whoosh?.(true); }
  function unfox() { const f = now, a = f.a; now = null; focus.drop(); a.dodge = null; me.atk = null; if (live(a)) { const go = f.met && !f.heavy; halt(a, 'chase'); a.cd = go ? .15 : .7; a.wary = 1; } if (me.safe > .5) me.safe = f.met ? .35 : .2; }

  /* ---- the film ---- */
  function begin(a) {
    if (!a.man || pl.fly || Math.abs(a.p.y - pl.p.y) > 1.2) return false; const b = base(), mid = pl.p.clone().add(a.p).multiplyScalar(.5); if (wits()) { mid.x = clamp(mid.x, b.x - 7, b.x + 7); mid.z = clamp(mid.z, b.z - 7, b.z + 7); } mid.y = world().floor(mid.x, mid.z, pl.p.y + .6); const w = turn(mid, pl.p); let eye = null;
    for (const s of [1.57, -1.57, .9, -.9]) { p2.set(mid.x + Math.sin(w + s) * 5, mid.y + .2, mid.z + Math.cos(w + s) * 5); if (free(p2)) { eye = w + s; break; } } if (eye === null) return false;
    now = { a, film: true, t: 0, i: -1, w, mid, eye, at: mid.clone() }; rest = REST; Object.assign(me, { atk: null, chase: null, str: '', buf: 0, chainT: 0, charge: 0, cast: 0, dash: 0, stun: 0, knockT: 0 }); halt(a, 'chase'); a.duck = 0; snd.whoosh?.(true); return true;
  }
  function stand(R) { const f = now, x = Math.sin(f.w) * R, z = Math.cos(f.w) * R; pl.p.set(f.mid.x + x, f.mid.y, f.mid.z + z); f.a.p.set(f.mid.x - x, f.mid.y, f.mid.z - z); pl.v.set(0, 0, 0); pl.face = turn(pl.p, f.a.p); f.a.face = turn(f.a.p, pl.p); }
  function beat(i) {
    const f = now, a = f.a, last = i === BEATS - 1, yours = last || i % 2 === 0, theirs = last || !yours, pick = () => blow(last ? 'straight' : HIGH[Math.random() * HIGH.length | 0], .4, last ? .16 : .13);
    if (i) { gone(pl.p); gone(a.p); const w = f.w, m = f.mid.clone(); f.w += (i % 3 ? 1 : -1) * (1.5 + Math.random() * 1.3); f.mid.x += Math.random() * 1.6 - .8; f.mid.z += Math.random() * 1.6 - .8; stand(.78); if (!free(pl.p) || !free(a.p)) { f.w = w; f.mid.copy(m); stand(.78); } gone(pl.p); gone(a.p); snd.noise?.('bandpass', 3200 - i * 120, 700, .1, .16, 2); } else stand(.78);
    me.atk = yours ? { c: pick(), a: null, t: 0, hit: true, n: 9, way: '' } : null; me.duck = me.duck0 = yours ? 0 : BEAT; me.sway = Math.random() < .5; me.way = WAY(); halt(a, theirs ? 'strike' : 'chase'); a.duck = a.duck0 = theirs ? 0 : BEAT; a.sway = Math.random() < .5; a.way = WAY(); if (theirs) { a.seq = [pick()]; a.i = a.ct = 0; a.from = Float32Array.from(a.jet.pose); a.from.spin = 0; } snd.whoosh?.(last);
  }
  function play(dt) {
    const f = now, a = f.a, end = BEATS * BEAT; if (!live(a)) return finish(); f.t += dt; const i = Math.min(BEATS - 1, f.t / BEAT | 0); if (i !== f.i) beat(f.i = i); if (me.atk) me.atk.t += dt; if (a.st === 'strike') a.ct = Math.min(a.ct + dt, .4); me.safe = 1; f.at.lerp(f.mid, 1 - Math.exp(-dt * 7));
    if (i === BEATS - 1 && !f.met && f.t > i * BEAT + .16) { f.met = true; pop(p2.copy(f.mid).setY(f.mid.y + 1.35), 1.7, '#ffe2a0', .32); ring(f.mid, .4, 4, .4, '#ffd9a0', false); burst(p2, 16, '#ffe2a0', 7, 4); snd.hit?.(1); snd.boom?.(.5); plan().cheer?.(3); }
    if (f.t > end) { me.atk = null; me.duck = a.duck = 0; if (a.st !== 'chase') halt(a, 'chase'); const u = clamp((f.t - end) / PART, 0, 1); stand(lerp(.78, 2.5, 1 - (1 - u) ** 3)); if (!free(pl.p) || !free(a.p)) return finish(); if (u >= 1) finish(); }
  }
  // Back to where it all began: apart, on your feet, nobody the better for it.
  function finish() { const f = now; now = null; if (!f?.film) return; const a = f.a; me.atk = null; me.duck = a.duck = 0; me.buf = 0; me.safe = Math.max(me.safe, .5); if (live(a)) { halt(a, 'chase'); a.cd = 1; a.wary = 1.5; } pl.yaw = pl.face + Math.PI; pl.pitch = -.05; }

  return { told, behind, pounce,
    read, lash, sway, outfox, get foxed() { return !!now?.fox; }, set foxRest(v) { foxed = v; }, get now() { return now; }, get film() { return !!now?.film; }, get holds() { return !!now; }, set rest(v) { rest = v; gap = 0; }, begin,
    // A second time over the same string and they know it. And after a block, a quick one back.
    guard: a => (a.who.guard || 0) + Math.min(pits() ? .42 : .3, (me.rep || 0) * (pits() ? .14 : .1)),
    blocked(a) { if (now || a.wary > 0 || Math.random() < .5) return; wind(a, .3, { ...blow('jab', .28, .09, 8) }); a.blockT = 0; me.str = ''; me.chainT = me.buf = 0; me.atk = null; me.stun = Math.max(me.stun, .14); },
    // Beaten for too long without a turn of their own: they shove you off and come at you, and light blows do not stop them for a moment.
    shake(a) {
      if (!wits() && (shoved > 0 || MEEK.includes(a.kind))) return; a.held = 0; if (Math.random() < .15 + .6 * might(a)) a.sore = Math.max(a.sore || 0, 1.8); if (now || focus.prompt || a.p.distanceTo(pl.p) > 4) return; shoved = 2.2; a.prey = null; a.wary = 1.2; a.tough = 1.3; halt(a, 'chase'); a.cd = 0; ring(a.p, .3, 3, .35, '#ffb27a', false); burst(p2.copy(a.p).setY(a.p.y + 1), 12, '#ffcf9a', 6, 4); snd.boom?.(.35); say(`${nameOf(a)} breaks free`);
      if (me.safe < .3) { me.atk = me.chase = null; me.str = ''; me.chainT = me.buf = 0; me.stun = Math.max(me.stun, .2); me.knock.copy(pl.p).sub(a.p).setY(0).normalize().multiplyScalar(8); me.knockT = .16; }
    },
    // True while nothing else in the fight should move.
    update(dt) {
      rest -= dt; foxed -= dt; gap -= dt; shoved -= dt; me.duck = Math.max(0, (me.duck || 0) - dt); if (!now) return false; if (now.fox) { foxing(dt); return true; } if (now.film) { play(dt); return true; }
      const a = now.a; me.buf = 0; me.atk = null; me.charge = 0; if (!live(a) || a.st !== 'wind') { now = null; focus.drop(); } else if (!focus.prompt) { now = null; a.t = a.stay; me.safe = 0; me.stun = .3; } return false;
    },
    skip() { if (now?.film && !now.fox && now.t > .5) { now.mid.y = pl.p.y; stand(2.2); finish(); } },
    clear() { if (now?.fox) now.a.dodge = null; now = null; me.duck = 0; gap = shoved = 0; foxed = 3; },
    frame(cam) { const f = now; if (f.fox) f.at.lerp(p2.copy(pl.p).lerp(f.a.p, .5), .2); const w = f.eye + (f.fox ? f.side * f.t * .35 : (f.t - 1.5) * .16), R = (cam.aspect < .8 ? 6 : 5) * (f.fox ? .68 : 1); cam.position.set(f.at.x + Math.sin(w) * R, f.at.y + 1.55, f.at.z + Math.cos(w) * R); cam.up.set(0, 1, 0); cam.lookAt(look.copy(f.at).setY(f.at.y + 1.05)); const fov = cam.aspect < .8 ? 66 : 50; if (Math.abs(cam.fov - fov) > .05) { cam.fov = fov; cam.updateProjectionMatrix(); } }
  };
}
