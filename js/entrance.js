// How the special unit turns up when a chase becomes a fight. First a super cop, faster than sound, with one hand out for you. Slip away and it shoots past, and the whole
// team arrives the same way. Too slow, and it runs you down, carries you off and drives you into the ground or a wall, and you fight it alone before the others come. In the air they run into you from all sides, on the ground
// they come down round you like meteors. In first person you see it coming out of your own eyes, and how you dodge it or get carried off from outside. With the films off you keep your own eyes all the while.
import * as THREE from 'three';
import { Beams, clamp, lerp } from './core.js';
import { btn, key } from './binds.js';
import { pose } from './kata.js';
import { evade } from './motion.js';
import { figure } from './people.js';
import { Flame } from './aura.js';
import { DIVE, DOWN, TUCK } from './stomp.js';

const V = THREE.Vector3, UP = new V(0, 1, 0), PI = Math.PI, flat = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const WAIT = .9, IN = .6, ASK = 1.05, GRAB = 1.35, PAST = .95, BREATH = 1.7; // seconds: before it shows, until the key lights up, to press it, how close it gets (metres), until it is gone, and after you have beaten it
const HANG = .62, DIVES = .4, GAP = .13, RUSH = .42, AFTER = .5; // the team: how long you see them coming, the way down, between two of them, the way in, and until you may fight
const PACE = 88, WIND = .8, EVERY = [6.5, 5.4, 4.4]; // the super cop on its own: metres a second, how long it gathers for a run, and seconds between two of them
const HAUL = { hard: [58, 1.25], soft: [44, .5] }, LIE = .75, TURN = 5, FINDS = 4, LATE = 2.2; // how fast and how long it carries you off (the first catch, and later ones), how long you lie there, how sharply it turns after you, how often it finds you again, and how long it waits for a mach boost to end
const LONE = { hp: 150, speed: 16.5, size: 1.15, pays: 30 };
const FLY = pose({ aL: .5, sL: .35, eL: -1.3, aR: -2.75, sR: -.05, eR: -.06, tL: -.5, kL: 1.05, tR: .16, kR: .22, bob: 0, lean: 0, turn: 0, nod: -.55, fL: .5, fR: .5, gL: 1, gR: 0 }); // one arm out, one knee up
const TACKLE = pose({ aL: -1.35, sL: .28, eL: -.7, aR: -1.35, sR: -.28, eR: -.7, tL: -.25, kL: .9, tR: .3, kR: .25, bob: 0, lean: .1, turn: 0, nod: -.5, fL: .5, fR: .5, gL: 1, gR: 1 }); // both arms round you
const CAUGHT = pose({ aL: -1.75, sL: .5, eL: -.35, aR: -1.5, sR: -.55, eR: -.5, tL: -1.05, kL: .55, tR: -.8, kR: .85, bob: 0, lean: .35, turn: .1, nod: .35, fL: .3, fR: .3, gL: 0, gR: 0 }); // you: folded over its shoulder
const BRACE = pose({ aL: -1.5, sL: -.25, eL: -1.95, aR: -1.5, sR: .25, eR: -1.95, tL: -.75, kL: 1.15, tR: .2, kR: .75, bob: -.2, lean: .2, turn: .1, nod: .15, fL: .1, fR: .1, gL: 1, gR: 1 });

export function createEntrance({ me, pl, foes, world, off, grade, films, soft, near3, body, focus, snd, hint, say, freeze, shake, burst, pop, ring, dent, front, hurt, slip, clearShot, enlist, drop, open, pay, manual, aim, running, halt, cars, busy, add }) {
  const flames = [], beams = new Beams(18), tmp = new V(), D = new V(), S = new V(), F = new V(), vel = new V(), ICE = new THREE.Color('#9fd0ff'), HOT = new THREE.Color('#ffb060'), RED = new THREE.Color('#ff5a4a'); beams.mesh.visible = false; beams.mesh.frustumCulled = false; add(beams.mesh);
  let st = null, t = 0, cop = null, eye = null, base = new V(), far = 60, side = 1, best = false, team = [], how = '', hit = false, end = 0, gap = 3, suit = null, clock = 0, told = 0, from = null, haul = null, blind = 0, finds = 0;
  // st: 'wait', 'rush', 'ask', 'past' (you slipped away), 'carry' (too slow: it has you), 'solo', 'breath', 'team'
  const mine = { tilt: 1.3, fast: 1e4, pose: q => { for (let i = 0; i < 26; i++) q[i] = FLY[i]; } }, grips = { tilt: 1.3, fast: 1e4, pose: q => { for (let i = 0; i < 26; i++) q[i] = haul && !haul.end ? TACKLE[i] : BRACE[i]; } }, held = a => !!st && st !== 'solo' && (a === cop || team.some(m => m.a === a)), film = () => !!eye, middle = p => tmp.copy(p).setY(p.y + 1);
  const dress = () => suit ||= figure({ head: 'bandit', top: 'plate', bot: 'boot', extra: ['guard', 'rig'], visor: true, ink: { top: '#e8edf4', bot: '#16244c', shoe: '#0c1020', trim: '#2458c8', glass: '#ff2a3a', skin: '#8a5a3c', hair: '#15110f' } });
  const free = (p, q) => { const W = world(), n = Math.ceil(p.distanceTo(q) / .5); for (let i = 0; i <= n; i++) { tmp.lerpVectors(p, q, i / n); if (W.solid(tmp.x, tmp.y, tmp.z)) return false; } return true; };
  const seen = (p, e) => { if (!free(p, e)) return false; for (const c of cars()) { const y = c.y || 0, x = e.x - p.x, z = e.z - p.z, k = clamp(((c.x - p.x) * x + (c.z - p.z) * z) / (x * x + z * z || 1), 0, 1); if (Math.hypot(p.x + x * k - c.x, p.z + z * k - c.z) < 2.9 && lerp(p.y, e.y, k) < y + 2.1 && lerp(p.y, e.y, k) > y - .5) return false; } return true; };
  // How far it is open from you that way.
  function room(d, most) { const W = world(), high = pl.p.y + 1; let l = 1.5; while (l < most && !W.solid(pl.p.x + d.x * l, high + d.y * l, pl.p.z + d.z * l)) l += 1.5; return l; }
  // Ways to come at you from: far enough and apart from each other. The first is behind you.
  function ways(n, most) {
    const ground = off() < 1.5 && !pl.fly, l = [], out = [], back = pl.face + PI; for (let i = 0; i < 20; i++) for (const e of ground ? [.05, .3, .75] : [0, .3, -.3]) { const w = back + i / 20 * 2 * PI, d = new V(Math.sin(w) * Math.cos(e), Math.sin(e), Math.cos(w) * Math.cos(e)); l.push({ d, l: room(d, most), k: (Math.cos(w - back) + 1) * 6 - Math.abs(e) * 14 }); }
    while (out.length < n) { let b = null, s = -1e9; for (const o of l) { let v = Math.min(o.l, most) + (out.length ? 0 : o.k); for (const u of out) v -= Math.max(0, u.d.dot(o.d) + .1) * 70; if (v > s) { s = v; b = o; } } out.push({ d: b.d.clone(), l: b.l }); } return out;
  }

  /* ---- the super cop ---- */
  function begin() { st = 'wait'; t = 0; hit = false; how = ''; team = []; eye = null; snd.siren?.(); snd.warn?.(); hint('The police pull back. Something is coming, faster than sound.', 2.4); }
  function hush() { me.atk = me.chase = me.lunge = null; me.str = ''; me.buf = me.dash = me.duck = me.charge = me.holdP = 0; me.want.blast = false; }
  function take(a) { a.st = 'led'; a.t = 0; a.move = ''; a.v.set(0, 0, 0); a.lead = held; a.asked = true; a.bar.visible = false; }
  function give(a) { a.lead = null; a.grip = null; a.st = 'chase'; a.t = 0; a.move = ''; a.v.set(0, 0, 0); a.air = false; if (a.jet) a.jet.tilt = 0; }
  function equipCop(a) {
    cop = a;
    const k = cop.d.hp / 190; cop.d = { ...cop.d, hp: LONE.hp * k, speed: LONE.speed, size: LONE.size }; cop.hp = cop.d.hp; cop.name = 'Super cop'; cop.r = .65; cop.h = 2.05; cop.guard = 0; if (cop.jet) cop.jet.plate.visible = false;
  }
  function bribed(spawn) {
    equipCop(spawn('soldier', dress()));
    cop.bribed = true;
    cop.name = 'Bribed Super Cop';
    st = 'solo'; t = finds = blind = told = 0; gap = 3;
    return cop;
  }
  function rush() {
    const w = ways(1, 72)[0]; st = 'rush'; t = 0; finds = blind = 0; D.copy(w.d); far = Math.max(8, w.l - 1); base.copy(pl.p); S.crossVectors(UP, D).normalize(); equipCop(enlist('soldier', dress())); take(cop); cop.grip = mine; place(far); side = Math.random() < .5 ? 1 : -1;
    if (!clear2(side)) side = -side; aim.set(cop, true); if (films() && !body().first) { eye = seat(); if (eye) { halt(); hush(); say('Super cop'); } } snd.whoosh?.(true); snd.noise?.('bandpass', 300, 1900, IN + ASK * .7, .3, 1.4); hint('A super cop is right behind you!', 1.6);
  }
  const clear2 = s => { const W = world(); return !W.solid(pl.p.x + S.x * s * 1.3, pl.p.y + 1, pl.p.z + S.z * s * 1.3) && free(tmp.copy(pl.p).setY(pl.p.y + 1).clone(), pl.p.clone().addScaledVector(S, s * 1.2).setY(pl.p.y + 1)); };
  // In front of you, looking back past you at what is coming.
  function seat() { const h = D.clone().setY(0).normalize(), at = pl.p.clone().setY(pl.p.y + 1.2); for (const s of [-side, side]) for (const [b, a, y] of [[3.3, 1.7, .25], [2.6, 1.3, .4], [3.6, .5, .9], [1.2, 2.8, .3]]) { const e = at.clone().addScaledVector(h, -b).addScaledVector(S, s * a); e.y += y - clamp(D.y, -.3, .75) * .8; e.y = Math.max(e.y, world().floor(e.x, e.z, pl.p.y + 1.4) + .35); if (seen(at, e)) return e; } return null; }
  function place(l) { cop.p.copy(film() || st === 'past' ? base : pl.p).addScaledVector(D, l); cop.face = Math.atan2(-D.x, -D.z); mine.tilt = 1.32 + Math.asin(clamp(D.y, -1, 1)); vel.copy(D).multiplyScalar(-60); }
  function ask() {
    st = 'ask'; t = 0; const l = far; far = Math.min(22, l * .55); const said = focus.offer(.5, b => { if (st === 'ask') away(b); }, { title: 'Dodge', save: 'Dodge!', badge: 'Dodge', done: 'Slipped away', real: ASK, lose: () => { if (st === 'ask') caught(); } }); from = said ? null : 'dash'; if (!said) hint(near3('Dash!', `${key('dash')}: dash!`, `${btn('dash')}: dash!`), 1.2); snd.notes?.([[90, 60, 0, ASK]], 'sawtooth', .05);
  }
  // Past you, close enough to feel it.
  function away(b) {
    best = b; st = 'past'; t = 0; hit = false; base.copy(pl.p); if (!eye && films()) eye = seat(); me.safe = Math.max(me.safe, 1.4); hush(); far = Math.max(6, room(D.clone().negate(), 60)); snd.whoosh?.(true); say(b ? 'By a hair' : 'Dodged'); focus.fill(.2); me.power = Math.min(1, me.power + .12);
  }
  function past(real) {
    const u = clamp(t / .3, 0, 1), go = u * (2 - u), W = world(); if (u < 1) { const x = pl.p.x, z = pl.p.z; pl.p.x = base.x + S.x * side * 1.25 * go; pl.p.z = base.z + S.z * side * 1.25 * go; if (W.solid(pl.p.x, pl.p.y + 1, pl.p.z)) { pl.p.x = x; pl.p.z = z; } }
    const v = t < .36 ? lerp(GRAB, -1.7, t / .36) : -1.7 - 95 * (t - .36) - 90 * (t - .36) ** 2; place(v); if (-v > far - 6) cop.p.y += (-v - far + 6) * 1.6; // a wall ahead: over it
    if (!hit && t > .16) { hit = true; const p = middle(base).clone(); ring(p, .3, 2.6, .4, '#dff0ff', false); burst(p, 14, '#dff0ff', 6, 3, .8); snd.noise?.('bandpass', 2400, 260, .7, .45, 1.1); if (!soft()) shake(.3); } if (t > .4 && !how) { how = 'boom'; snd.boom?.(1); front(middle(cop.p).clone(), 26, '#dff0ff'); }
    if (t >= PAST) { const a = cop; cop = null; aim.clear(); drop(a); call('It missed you! Here comes the whole team.'); }
  }
  function caught() {
    const a = cop; place(GRAB); halt(); const p = middle(pl.p).addScaledVector(D, .5).clone(); pop(p, 2.2, '#ffffff', .3); burst(p, 26, '#ffd9b0', 9, 5, 1.1); ring(p, .4, 5, .45, '#ffd9b0', false); front(p, 20, '#ffd9b0'); snd.hit?.(1); snd.boom?.(1); freeze(.09, .34); me.safe = 0; me.dash = 0; hurt(14, a.p.clone(), 17);
    if (me.hp > 0) return carry(a, D.clone().negate(), true); st = 'solo'; eye = null; give(a);
  }
  /* ---- it has you ---- */
  // Off your feet and away with it, down if you were in the air, until something is in the way.
  function carry(a, d, hard) {
    const [v, long] = HAUL[hard ? 'hard' : 'soft'], air = pl.fly || off() > 1.6; if (!hard) d.y = Math.min(d.y, .1); haul = { a, v, long, hard, air, d: d.normalize(), way: new V(d.x, 0, d.z), end: '', t: 0, yaw: pl.yaw, dust: 0, hit: false }; if (haul.way.lengthSq() < .04) haul.way.set(Math.sin(pl.face), 0, Math.cos(pl.face)); haul.way.normalize(); if (!air) haul.d.copy(haul.way);
    st = 'carry'; t = 0; hush(); me.stun = me.knockT = me.reelT = 0; pl.v.set(0, 0, 0); take(a); a.grip = grips; aim.set(a, true); const was = eye; eye = null; if (films() && (hard || was)) eye = trail(); if (!eye && was) focus.glide(.12); say(hard ? 'Caught' : 'Run down'); if (hard) hint('Too slow. It has you!', 1.6); snd.noise?.('bandpass', 1500, 260, long, .4, 1.2); hold();
  }
  // Beside the two of you and a little ahead.
  function trail() { const w = haul.way, at = middle(pl.p).clone(); for (const s of [side, -side]) for (const [o, f, y] of [[4.2, 1.6, .7], [3.4, .6, .9], [2.6, -2.2, 1.2], [1.2, -3.6, 1.6]]) { const e = at.clone().addScaledVector(w, f); e.x += w.z * s * o; e.z -= w.x * s * o; e.y += y; if (seen(at, e)) { haul.cam = e.clone().sub(at); return e; } } return null; }
  const inHead = () => body().first && !eye;
  function hold() { const { a, d, way } = haul, u = haul.end ? flat((t - haul.t) / .3) : 0, eyes = inHead() && !haul.end, l = lerp(inHead() ? 2.75 : .8, 3.4, u); F.copy(d).lerp(way, u).normalize(); a.p.copy(pl.p).addScaledVector(F, -l); if (eyes) a.p.y += .35; if (haul.end) { world().push(a.p, a.r, a.h); if (!haul.high) a.p.y = Math.max(world().floor(a.p.x, a.p.z, pl.p.y + 1.2), pl.p.y - 3); } else if (!haul.air) a.p.y = pl.p.y; a.face = Math.atan2(way.x, way.z); grips.tilt = lerp((eyes ? 1.4 : 1.2) - Math.asin(clamp(d.y, -1, 1)) * (eyes ? 1 : .8), 0, u); vel.copy(d).multiplyScalar(haul.end ? 0 : haul.v); pl.face = Math.atan2(-way.x, -way.z); }
  function haulOn(real) {
    const h = haul, W = world(), a = h.a; if (!foes.includes(a)) { haul = null; st = 'breath'; t = 0; eye = null; return; } me.safe = Math.max(me.safe, .4); pl.v.set(0, 0, 0);
    { const to = Math.atan2(h.way.x, h.way.z), k = 1 - Math.exp(-real * 16), up = inHead() ? clamp(-h.d.y * .95, 0, .8) : clamp(-h.d.y * .5, 0, .45); if (t < .7 || h.end && t - h.t < .5) { pl.yaw += Math.atan2(Math.sin(to - pl.yaw), Math.cos(to - pl.yaw)) * k; pl.pitch += ((h.end ? .1 : up) - pl.pitch) * k; } } // your eyes go to who has you
    if (!h.end) {
      if (h.air) { h.d.y = Math.max(-.86, h.d.y - real * (h.hard ? 2.2 : 1.6)); const l = Math.sqrt(1 - Math.min(.99, h.d.y * h.d.y)); h.d.x = h.way.x * l; h.d.z = h.way.z * l; } const go = h.v * Math.min(1, .35 + t * 5) * real, n = Math.ceil(go / .35) || 1;
      for (let i = 0; i < n && !h.end; i++) {
        const p = pl.p; F.copy(p); p.addScaledVector(h.d, go / n); const f = W.floor(p.x, p.z, F.y + .6); if (p.y <= f) { p.y = f; if (h.air) h.end = 'ground'; } else if (!h.air && p.y - f > .7) h.air = true; else if (!h.air) p.y = f;
        if (h.air && p.y < .15 && f < -.4) h.end = 'water'; if (!h.end && (W.solid(p.x, p.y + .9, p.z) || W.solid(p.x, p.y + 1.5, p.z) || !h.air && W.solid(p.x + h.way.x * .3, p.y + .7, p.z + h.way.z * .3))) { p.copy(F); h.end = 'wall'; }
      }
      if (!h.air && (h.dust += go) > 1.4) { h.dust = 0; burst(tmp.copy(pl.p).setY(pl.p.y + .1), 3, '#c9c2b4', 4, 3, .9); } if (!h.end && t > h.long) h.end = h.air ? 'air' : 'ground'; if (h.end) slam();
    }
    hold(); if (eye) { F.copy(pl.p).setY(pl.p.y + (h.end === 'ground' && h.air ? 2.6 : 1)).add(h.cam); if (seen(tmp.copy(pl.p).setY(pl.p.y + 1).clone(), F.clone())) eye.lerp(F, 1 - Math.exp(-real * (h.end ? 5 : 22))); }
    if (h.end && t - h.t > (h.end === 'air' ? .25 : LIE)) freed();
  }
  function slam() {
    const h = haul, p = pl.p, wall = h.end === 'wall', c = middle(p).clone(); h.t = t; h.high = h.air && p.y - world().floor(p.x, p.z, p.y + .6) > 1; snd.hit?.(1); if (h.end === 'air') return snd.whoosh?.(true);
    if (wall) { c.addScaledVector(h.way, .5); ring(c, .4, 3.4, .4, '#ffd9a0', false); burst(c, 24, '#c9c2b4', 9, 6, 1.4); } else { c.y = p.y + .15; if (h.end === 'ground' && h.air) dent(p, h.hard ? 2.4 : 1.6); ring(c, .4, h.hard ? 6 : 4, .5, '#ffd9a0', false); burst(c, h.hard ? 28 : 16, h.end === 'water' ? '#dff0ff' : '#c9c2b4', 10, 7, 1.4); }
    front(c, h.hard ? 24 : 14, '#ffd9a0'); snd.boom?.(1); snd.noise?.('lowpass', 1200, 45, .7, .35); shake(h.hard ? .4 : .25); freeze(.05, .3); me.safe = 0; hurt(Math.min(h.hard ? 8 : 4, Math.max(1, (me.hp - 6) / 2)), h.a.p.clone(), 0); me.stun = me.knockT = me.reelT = 0; pl.v.set(0, 0, 0); if (h.end !== 'water') pl.fly = false;
  }
  function freed() {
    const h = haul, a = h.a; haul = null; st = 'solo'; t = 0; if (eye) { eye = null; focus.glide(.15); } give(a); a.cd = h.hard ? 1.1 : 1.4; a.asked = false; gap = h.hard ? 3.2 : EVERY[grade()] * (.8 + Math.random() * .5); me.safe = Math.max(me.safe, .5); aim.set(a, true); if (h.end === 'air') pl.v.copy(h.d).multiplyScalar(20);
    if (h.hard) hint('Too slow. The super cop has you to itself, and you cannot outrun it. Dodge when it takes a run at you.', 5);
  }
  const slipped = () => me.dash > 0 || me.duck > 0 || me.safe > .6;
  // On its own it does what it came for: now and then it takes a run at you. True: it needs no telling where to go.
  function run(a, dt) {
    if (a !== cop || st !== 'solo') return false; if (a.move !== 'mach' || a.st !== 'wind' && a.st !== 'strike' || a.hp <= 0) { if (a.grip === mine) { a.grip = null; if (a.jet) a.jet.tilt = 0; } if (a.move === 'mach') { a.move = ''; gap = EVERY[grade()]; } let l = a.p.distanceTo(pl.p); gap -= dt; if (a.hp <= 0 || a.st !== 'chase') return false; blind = clearShot(a) ? 0 : blind + dt; if ((l > 60 || blind > 1.4) && finds < FINDS && !busy() && !focus.prompt) { const w = ways(1, 55)[0]; if (w.l > 7) { finds++; blind = 0; a.p.copy(pl.p).addScaledVector(w.d, w.l - 1.5); a.v.set(0, 0, 0); l = w.l; gap = 0; hint('It has found you!', 1.4); } } if (l > 20) gap = Math.min(gap, .2); if (gap > 0 || a.t < .15 || a.open > 0 || a.rise || a.nova || a.beam || a.grab || a.dodge || l > 125 || l < 2 || busy() || focus.prompt || !clearShot(a)) return false; a.st = 'wind'; a.t = 0; a.move = 'mach'; a.stay = WIND; a.asked = false; a.mark = null; snd.notes?.([[140, 900, 0, WIND]], 'sine', .06); snd.warn?.(); if (told++ < 2) hint('It is going to take a run at you!', 1.4); }
    const l = a.p.distanceTo(pl.p); if (a.st === 'wind') {
      a.v.multiplyScalar(1 - Math.min(1, dt * 6)); if (l < 11) a.v.addScaledVector(tmp.copy(a.p).sub(pl.p).setY(0).normalize(), dt * 60); a.p.addScaledVector(a.v, dt); world().push(a.p, a.r, a.h); a.p.y = Math.max(a.p.y, world().floor(a.p.x, a.p.z, a.p.y + .5)); a.face = Math.atan2(pl.p.x - a.p.x, pl.p.z - a.p.z); if (a.t < a.stay * .8) (a.goal ||= new V()).copy(pl.p); if (Math.random() < dt * 40) burst(middle(a.p), 1, '#ffd0c0', 3, 4, .8);
      const left = a.stay - a.t; if (left < .24) slip(a, left + l / PACE + .05, true); if (a.st !== 'wind') return true; if (left > 0) return true; a.st = 'strike'; a.t = 0; a.done = false; if (!slipped()) a.goal.copy(pl.p).addScaledVector(pl.v, Math.min(.35, l / PACE)); F.copy(a.goal).sub(a.p); a.way = F.length() + 12; a.dir = F.normalize().clone(); a.after = true; a.grip = mine; ring(middle(a.p).clone(), .4, 5, .4, '#ffd0c0', false); snd.noise?.('bandpass', 2600, 240, .6, .45, 1.1); snd.boom?.(.7);
    }
    if (a.after) { // it comes after you, wherever you fly, until you dodge or it is past
      F.copy(pl.p).addScaledVector(pl.v, Math.min(.35, l / PACE)).sub(a.p); const far = F.length() || 1; F.divideScalar(far); if (a.done || a.t > 2.5 || slipped() || F.dot(a.dir) < .1) { a.after = false; a.way = Math.min(a.way, 14); } else { const off = Math.acos(clamp(F.dot(a.dir), -1, 1)); a.dir.lerp(F, off < .001 ? 1 : Math.min(1, (TURN + 40 / far) * dt / off)).normalize(); a.way = far + 12; }
    }
    mine.tilt = 1.32 - Math.asin(clamp(a.dir.y, -1, 1)); a.face = Math.atan2(a.dir.x, a.dir.z); a.v.copy(a.dir).multiplyScalar(PACE); const W = world(), go = Math.min(PACE * dt, a.way), n = Math.ceil(go / .5) || 1; let wall = false;
    for (let i = 0; i < n && !wall; i++) { F.copy(a.p); a.p.addScaledVector(a.dir, go / n); const f = W.floor(a.p.x, a.p.z, a.p.y + .6); if (a.p.y < f) a.p.y = f; if (W.solid(a.p.x, a.p.y + 1, a.p.z)) { a.p.copy(F); wall = true; } if (!a.done && Math.hypot(a.p.x - pl.p.x, a.p.z - pl.p.z) < 1.5 && Math.abs(a.p.y - pl.p.y) < 1.8) { a.done = true; if (hurt(15, a.p, 16)) { const p = middle(pl.p).clone(); pop(p, 1.8, '#ffffff', .25); burst(p, 18, '#ffd9b0', 8, 5); ring(p, .3, 4, .4, '#ffd9b0', false); freeze(.06, .3); if (me.hp > 0 && me.knockT > 0) { carry(a, a.dir.clone(), false); return true; } } } }
    a.way -= go; if (wall || a.way <= 0) { F.copy(a.p).sub(pl.p).setY(0); if (F.length() < 1.4 && Math.abs(a.p.y - pl.p.y) < 1.8) { a.p.copy(pl.p).addScaledVector(a.dir, -1.5); W.push(a.p, a.r, a.h); a.p.y = Math.max(a.p.y, W.floor(a.p.x, a.p.z, a.p.y + .6)); } const open = wall ? 1.7 : a.done ? 0 : .8; a.grip = null; if (a.jet) a.jet.tilt = 0; a.move = ''; a.v.multiplyScalar(wall ? 0 : .12); gap = EVERY[grade()] * (.8 + Math.random() * .5); a.st = open ? 'hurt' : 'chase'; a.t = 0; a.stay = a.open = open; a.cd = 1; if (wall) { burst(middle(a.p), 20, '#c9c2b4', 8, 5, 1.2); snd.boom?.(.6); say('Into the wall'); } } return true;
  }

  /* ---- the team ---- */
  function call(word) {
    st = 'team'; t = 0; hit = false; eye = null; base.copy(pl.p); hush(); const l = open(), W = world(); team = l.map(k => ({ a: enlist(k), done: false })); hint(word, 2.6); snd.siren?.();
    const roof = W.ceil(pl.p.x, pl.p.z, pl.p.y + 1) - pl.p.y, ground = !pl.fly && off() < 2.2, spots = ground && roof > 9 ? round(team.length) : null; how = spots ? 'stomp' : 'ram';
    if (spots) team.forEach((m, i) => { m.spot = spots[i]; m.high = Math.min(13, W.ceil(m.spot.x, m.spot.z, m.spot.y + 1) - m.spot.y - 2.4); m.at = HANG + i * GAP + DIVES; }); else ways(team.length, 40).forEach((w, i) => { team[i].d = w.d; team[i].l = Math.max(6, w.l - 1); team[i].at = HANG + i * .07 + RUSH; });
    end = team.at(-1).at + AFTER; for (const m of team) { take(m.a); m.a.grip = { tilt: 0, fast: 1e4, pose: q => stands(q, m) }; } set(); if (films() && !body().first) eye = look(); if (!eye) focus.glide(.3); snd.noise?.('bandpass', 260, 1700, HANG + .35, .35, 1.3);
  }
  // Places in a ring round you, on the same floor and open to the sky.
  function round(n) { const W = world(), out = [], w0 = pl.face + PI / n; for (let i = 0; i < n; i++) { let ok = null; for (const e of [0, .3, -.3, .6, -.6]) { for (const R of [4.4, 3.6, 5.6, 6.8]) { const w = w0 + i / n * 2 * PI + e, x = pl.p.x + Math.sin(w) * R, z = pl.p.z + Math.cos(w) * R, y = W.floor(x, z, pl.p.y + 1.2); if (Math.abs(y - pl.p.y) > 1.3 || W.solid(x, y + 1, z) || W.ceil(x, z, y + 1) - y < 9 || out.some(o => Math.hypot(o.x - x, o.z - z) < 2.2) || !free(new V(x, y + 1.2, z), pl.p.clone().setY(pl.p.y + 1.2))) continue; ok = new V(x, y, z); break; } if (ok) break; } if (!ok) return null; out.push(ok); } return out; }
  function look() {
    const c = pl.p.clone().setY(pl.p.y + 1.2), narrow = innerWidth < innerHeight ? 1.35 : 1; let bestE = null, s = -1e9; const w0 = how === 'stomp' ? Math.atan2(team[0].spot.x - pl.p.x, team[0].spot.z - pl.p.z) + PI / team.length : Math.atan2(team[0].d.x, team[0].d.z) + PI / 2;
    for (let i = 0; i < 12; i++) for (const R of how === 'stomp' ? [8.5, 7, 5.5] : [7.5, 6, 4.5]) { const w = w0 + i / 12 * 2 * PI, e = new V(c.x + Math.sin(w) * R * narrow, c.y + (how === 'stomp' ? .7 : 1.2), c.z + Math.cos(w) * R * narrow); e.y = Math.max(e.y, world().floor(e.x, e.z, e.y + .3) + .6); if (!seen(c, e)) continue; let v = R * .4 - i * .01; for (const m of team) { const q = m.spot || m.d; if (m.spot) { v -= Math.max(0, 2.6 - Math.hypot(q.x - e.x, q.z - e.z)) * 3; F.set(q.x - pl.p.x, 0, q.z - pl.p.z).normalize(); tmp.set(Math.sin(w), 0, Math.cos(w)); v -= Math.max(0, tmp.dot(F) - .75) * 12; } else v -= Math.max(0, q.x * Math.sin(w) + q.z * Math.cos(w) - .6) * 9; } if (v > s) { s = v; bestE = e; } } return bestE;
  }
  function stands(q, m) {
    const a = m.a; if (m.spot) { const u = (t - (m.at - DIVES)) / DIVES, k = m.done ? flat((t - m.at) / .07) : 0, tuck = u < 0 ? 1 : 1 - flat(u / .3); for (let i = 0; i < 26; i++) q[i] = lerp(lerp(DIVE[i], TUCK[i], tuck), DOWN[i], k); a.grip.tilt = u < 0 ? .2 : -.12 * (1 - k); const up = m.done ? flat((t - m.at - .28) / .22) : 0; if (up) for (let i = 0; i < 26; i++) q[i] = lerp(q[i], BRACE[i], up * .7); return; }
    if (!m.done) { for (let i = 0; i < 26; i++) q[i] = FLY[i]; a.grip.tilt = 1.32 + Math.asin(clamp(m.d.y, -1, 1)); } else { const u = flat((t - m.at) / .25); for (let i = 0; i < 26; i++) q[i] = lerp(FLY[i], BRACE[i], u); a.grip.tilt = lerp(1.1, -.15, u); }
  }
  // Where each of them is, and what happens when it arrives.
  function set() {
    for (const m of team) {
      const a = m.a; if (!foes.includes(a)) continue; if (m.spot) { const u = clamp((t - (m.at - DIVES)) / DIVES, 0, 1), h = m.high * (1 - u * u * lerp(1, u, .4)), k = h / m.high; a.p.copy(m.spot); a.p.x -= (m.spot.x - base.x) * k * .4; a.p.z -= (m.spot.z - base.z) * k * .4; a.p.y += h; if (u < 1) a.p.y += Math.sin(clock * 5 + m.at * 20) * .12; a.face = Math.atan2(base.x - m.spot.x, base.z - m.spot.z); if (t >= m.at && !m.done) lands(m); }
      else { const u = clamp((t - (m.at - RUSH)) / RUSH, 0, 1), l = m.done ? 1.2 + 5.6 * (1 - Math.exp(-(t - m.at) * 5)) : lerp(m.l - Math.min(3, m.l * .1) * clamp(t / HANG, 0, 1), 1.2, u * u * (1.6 - .6 * u)); a.p.copy(m.done ? m.hit : pl.p).addScaledVector(m.d, l); a.p.y = Math.max(a.p.y, m.done ? world().floor(a.p.x, a.p.z, a.p.y + .6) : -1e9); a.face = Math.atan2(-m.d.x, -m.d.z); if (t >= m.at && !m.done) rams(m); }
    }
  }
  const last = m => team.at(-1) === m, blow = (n, p, push) => { hit = true; if (eye || me.dash <= 0) me.safe = 0; hurt(Math.min(n, Math.max(1, me.hp - 8)), p, push); };
  function lands(m) {
    m.done = true; const p = m.spot, c = tmp.copy(p).setY(p.y + .15).clone(); dent(p, 1.9); ring(p, .4, 5.4, .5, '#ffd9a0', false); ring(p, .2, 3.4, .36, '#ff8a3c', false); burst(c, 22, '#c9c2b4', 10, 7, 1.4); burst(c, 12, '#ff8a3c', 8, 8, 1.1); pop(c, 1.7, '#ffe2a0', .28); snd.boom?.(1); snd.hit?.(.8); snd.noise?.('lowpass', 1200, 45, .7, .35); freeze(.03, .3); shake(.32);
    if (last(m)) { front(middle(base).clone(), 24, '#ffd9a0'); if (!hit && Math.hypot(pl.p.x - base.x, pl.p.z - base.z) < 7.5 && Math.abs(pl.p.y - base.y) < 2.5) blow(9, p.clone(), 7); }
  }
  function rams(m) {
    m.done = true; m.hit = pl.p.clone(); const p = middle(pl.p).addScaledVector(m.d, .5).clone(); pop(p, 2, '#ffffff', .28); burst(p, 20, '#dff0ff', 9, 5, 1); ring(p, .4, 5, .42, '#dff0ff', false); snd.hit?.(1); snd.boom?.(.9); freeze(.035, .3); shake(.3); if (!hit) { front(p, 24, '#dff0ff'); blow(12, m.a.p.clone(), 15); m.first = true; } if (eye) { F.copy(m.d).multiplyScalar(-1); kick.addScaledVector(F, 9); }
  }
  const kick = new V();
  function done() {
    const l = team; st = null; team = []; const was = eye; eye = null; focus.glide(.25); let b = null; l.forEach((m, i) => { if (!foes.includes(m.a)) return; give(m.a); m.a.cd = .8 + i * .55; b ||= m.a; }); me.stun = 0; me.knockT = Math.min(me.knockT, .1); if (b) { aim.set(b, true); if (was) { pl.yaw = Math.atan2(pl.p.x - b.p.x, pl.p.z - b.p.z); pl.pitch = -.05; } } manual();
  }

  return {
    begin, bribed, run, get st() { return st; }, get t() { return t; }, get cop() { return cop; }, get team() { return team; }, get how() { return how; }, get told() { return from; },
    get holds() { return !!st; }, get on() { return !!eye || st === 'ask' || st === 'carry'; }, get seen() { return !!eye; }, get scene() { return st === 'team' && !!eye; }, get still() { return !!eye || st === 'carry'; }, get solo() { return st === 'solo' || st === 'carry' || st === 'breath'; },
    // The dash works too, whether or not the key is lit.
    dash() { if (st !== 'ask' || t < ASK * .25) return !!eye || st === 'carry'; focus.drop(); away(t > ASK * .6); return true; },
    // Space: straight to the fight.
    skip() { if (st === 'team' && eye) { t = end; set(); done(); } },
    // real: seconds on your own clock. True while nothing else in the fight should move.
    update(dt, real) {
      clock += real; if (!st) return false; t += real; if (eye) { me.safe = Math.max(me.safe, .5); me.buf = 0; pl.v.set(0, 0, 0); }
      if (st === 'wait') { if (t > WAIT && (!running() || t > LATE) && me.knockT <= 0) rush(); return false; }
      if (st === 'rush' || st === 'ask' || st === 'past') {
        if (!foes.includes(cop)) { st = 'breath'; t = 0; eye = null; return false; } if (st === 'rush') { const u = clamp(t / IN, 0, 1); place(lerp(far, Math.min(22, far * .55), u)); if (t >= IN) ask(); }
        else if (st === 'ask') { const u = clamp(t / ASK, 0, 1); place(GRAB + (far - GRAB) * (1 - u) ** 1.7); if (t > ASK + (from ? 0 : .35)) { focus.drop(); caught(); } } else past(real); return !!eye;
      }
      if (st === 'carry') { haulOn(real); return true; }
      if (st === 'solo') { if (foes.includes(cop) && cop.st !== 'dead') return false;
        // A hired cop pays the taunt reward and leaves without calling SWAT.
        if (cop?.bribed) { st = cop = null; return false; }
        st = 'breath'; t = 0; cop = null; pay(LONE.pays); me.hp = Math.min(100, me.hp + 30); snd.cheer?.(.4); snd.chime(); hint(`The super cop is down: ${LONE.pays} credits. The team heard that.`, 2.2); return false; }
      if (st === 'breath') { if (t > BREATH && !busy()) call('Here comes the whole team.'); return false; }
      set(); if (eye && how === 'ram' && kick.lengthSq() > .01) { const p = pl.p.clone().addScaledVector(kick, real); if (free(middle(pl.p).clone(), middle(p).clone())) pl.p.copy(p); world().push(pl.p, .4, 1.8); pl.p.y = Math.max(pl.p.y, world().floor(pl.p.x, pl.p.z, pl.p.y + .6)); kick.multiplyScalar(Math.exp(-real * 7)); } if (t >= end) { kick.set(0, 0, 0); done(); return false; } return !!eye;
    },
    stance(q) { // yours, in the films
      if (st === 'past') { if (!eye && t > .5) return null; const u = clamp(t / .7, 0, 1); for (let i = 0; i < 26; i++) q[i] = BRACE[i] * .4; q[24] = 1; const r = evade(q, best ? 'back' : 'whirl', u, side); if (pl.fly || off() > .6) q[10] = 0; pl.face = Math.atan2(D.x, D.z) - side * .5; me.flip = r.flip; me.rise = r.up; return r.spin; }
      if (st === 'carry' && haul) { const h = haul, u = h.end ? flat((t - h.t - LIE * .35) / (LIE * .65)) : 0, in_ = flat(t / .12), down = h.end === 'ground' || h.end === 'water'; for (let i = 0; i < 26; i++) q[i] = CAUGHT[i] * (h.end ? 1 - u : in_); q[24] = 1; me.rise = 0; me.flip = h.end ? (down ? -1.35 : -.35) * (1 - u) : (-.5 + h.d.y * .5) * in_; return 0; }
      if (!eye) return null; me.flip = me.rise = 0; for (let i = 0; i < 26; i++) q[i] = 0; const air = pl.fly || off() > .6;
      if (st === 'team') { const k = team.some(m => t > m.at - .22) ? 1 : 0; me.brace = lerp(me.brace || 0, k, .3); for (let i = 0; i < 26; i++) q[i] = BRACE[i] * lerp(.35, 1, me.brace); q[16] = how === 'stomp' ? -.6 * (1 - me.brace) : 0; if (air) { q[6] = -.55; q[7] = 1; q[8] = .1; q[9] = .6; q[10] = 0; } q[24] = 1; return 0; }
      const u = st === 'ask' ? flat(t / .35) : flat(t / IN) * .4; pl.face = Math.atan2(-D.x, -D.z) + side * 2.2 * u; q[17] = side * .75 * u; q[0] = -.45; q[3] = -.6; q[1] = .5; q[4] = -.5; q[2] = q[5] = -1.1; q[6] = -.5; q[7] = .8; q[8] = .25; q[9] = .6; q[10] = air ? 0 : -.12; q[11] = .15; q[12] = side * .3 * u; q[20] = q[21] = .4; q[24] = 1; q[25] = .4 * u; return 0;
    },
    frame(cam) {
      const up = cam.aspect < .8; let fov; cam.up.set(0, 1, 0); cam.position.copy(eye); if (st === 'team') { const s = how === 'stomp', u = flat((t - HANG * .7) / (s ? .5 : .4)); tmp.copy(base).lerp(pl.p, s ? 0 : .7); tmp.y += s ? lerp(6.8, 1, u) : 1.2; cam.lookAt(tmp); fov = s ? lerp(76, 60, u) : lerp(74, 60, u); }
      else { const u = st === 'rush' ? 0 : st === 'ask' ? t / ASK : 1; tmp.copy(base).setY(base.y + 1.15).addScaledVector(D, st === 'past' ? lerp(.6, 0, flat(t / .3)) : lerp(1.6, .6, u)); if (st === 'past') tmp.lerp(middle(pl.p), 0).lerp(F.copy(pl.p).setY(pl.p.y + 1.1), flat(t / .3) * .6); cam.lookAt(tmp); fov = lerp(56, 46, flat(u)); }
      if (st === 'carry') { tmp.copy(pl.p).setY(pl.p.y + (haul.end ? .7 : 1)); cam.lookAt(tmp); fov = haul.end ? 58 : 66; }
      if (!soft() && (st === 'ask' || st === 'past' && t < .5)) { const k = .012; cam.position.x += Math.sin(clock * 61) * k; cam.position.y += Math.sin(clock * 73) * k; } if (up) fov = Math.min(84, fov * 1.35); if (Math.abs(cam.fov - fov) > .05) { cam.fov = fov; cam.updateProjectionMatrix(); }
    },
    // The light round them and the long streaks behind.
    draw(dt, cam) {
      let n = 0, f = 0; const glow = (a, v, c0, c1, k, col) => { const fl = flames[f] ||= (() => { const o = new Flame(); add(o.g); return o; })(); f++; fl.tint(c0, c1); const big = 1 + clamp((a.p.distanceTo(cam.position) - 9) / 22, 0, 1.6); fl.show(dt, tmp.copy(a.p), 1.9 * (a.d.size || 1) * big, .6 * big, k, v, cam, soft()); const l = v.length(); if (l < 20) return; F.copy(v).multiplyScalar(-1 / l); for (let i = 0; i < 3 && n < 18; i++) { const w = i * 2.1 + clock * 2; beams.set(n++, tmp.set(a.p.x + Math.cos(w) * .35, a.p.y + 1 + Math.sin(w) * .4, a.p.z + Math.sin(w) * .35), F, 7 + i * 5, .1 * big, .02, col, .75 * (soft() ? .5 : 1)); } };
      if (cop && foes.includes(cop) && (st === 'rush' || st === 'ask' || st === 'past' || st === 'carry' || cop.move === 'mach')) glow(cop, st === 'solo' ? cop.v : vel, '#ff4a2a', '#ffe0c8', 1.2, RED);
      if (st === 'team') for (const m of team) { const u = m.spot ? (t - m.at + DIVES) / DIVES : (t - m.at + RUSH) / RUSH; if (m.done && t > m.at + .3) continue; if (m.spot) vel.copy(m.spot).sub(base).setY(0).multiplyScalar(-4).setY(-60 * clamp(u, 0, 1)); else vel.copy(m.d).multiplyScalar(-20 - 60 * clamp(u, 0, 1)); if (m.done) vel.set(0, 0, 0); m.spot ? glow(m.a, vel, '#ff5a14', '#ffe2a0', m.done ? 0 : .8 + .6 * clamp(u, 0, 1), HOT) : glow(m.a, vel, '#2f7dff', '#e4f1ff', m.done ? 0 : 1.2, ICE); }
      for (; f < flames.length; f++) if (flames[f].k > 0) flames[f].hide(); beams.mesh.visible = n > 0; if (n) { for (; n < 18; n++) beams.set(n, tmp.set(0, -900, 0), UP, 0, 0, 0, ICE, 0); beams.done(); }
    },
    clear() { st = null; haul = null; cop = null; team = []; eye = null; kick.set(0, 0, 0); for (const f of flames) f.hide(); beams.mesh.visible = false; }
  };
}
