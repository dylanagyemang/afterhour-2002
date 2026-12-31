// The temper of the big monsters: warden, hybrid walker, ram, elder and colossus. Without it a string of blows would hold them for as long as you like.
// Once they have begun an attack, your punches and kicks still hurt but no longer stop it: that takes a counter, the shockwave, a blast, a rock or a tower.
// Beat on one for too long and it has had enough: it swipes at you, up where you are, and mostly more than once. Get out of the way of all of
// it and it is winded: then nothing holds it up, and that is when to hit it. A step too far for its arms it comes at you in a rush.
import * as THREE from 'three';
import { clamp } from './core.js';
import { key, btn } from './binds.js';
import { nameOf } from './riposte.js';

// hit: what a swipe takes from you. bear: how patient it is. more: how many swipes follow the first. rest: seconds between two attacks.
const WHO = { warden: { hit: 14, bear: .72, more: 0, rest: 1.6 }, hulk: { hit: 14, bear: .72, more: 0, rest: 1.6 }, ram: { hit: 13, bear: .6, more: 0, rest: 1.4 }, elder: { hit: 16, bear: .85, more: 1, rest: 1.1 }, colossus: { hit: 18, bear: .8, more: 1, rest: 1.4 } };
// On Normal, Hard and Brutal. BEAR: how many blows until it has had enough (not seconds: time drags as you land them), WARN and AGAIN: seconds before the first swipe and the next ones, MORE: swipes on top, WINDED: seconds.
const BEAR = [9, 7, 5], CALM = 1.6, WARN = [.68, .58, .5], AGAIN = [.52, .46, .4], MORE = [0, 1, 1], WINDED = [2.6, 2, 1.5], CHARGE = [.7, .6, .5];
const REACH = 2.3, FAR = 11, FAST = 18, LIVE = .16; // metres beyond its body that it reaches, from how far it rushes and how fast, and how long a swipe can hit you

// busy: a film or a struggle is on. slip: the quick dodge. grade: 0 to 2.
export function createTemper({ me, pl, live, foes, plan, grade, busy, focus, snd, ring, burst, say, hint, near3, hurt, slip, turn }) {
  let told = 0; const tmp = new THREE.Vector3();
  const who = a => a.big && !a.man && !a.swat ? WHO[a.kind] : null, acts = a => a.st === 'wind' || a.st === 'strike';
  const flat = a => Math.hypot(pl.p.x - a.p.x, pl.p.z - a.p.z), level = a => { const y = pl.p.y - a.p.y; return y > -1.8 && y < a.h + .7; };
  const within = (a, more = 0) => level(a) && flat(a) < a.r + REACH + more;
  // Does an ordinary blow of yours leave it standing?
  const firm = a => !!who(a) && !(a.open > 0) && !(a.stagger > 0) && !a.beam && !a.nova && !a.rise && !a.grab && a.hp > 0 && (a.iron || acts(a));
  // One of your blows has landed.
  function felt(a) { if (who(a) && !(a.winded > 0) && !a.iron) { a.vex = (a.vex || 0) + 1; a.vexT = CALM; } }
  function begin(a, move, stay) { a.st = 'wind'; a.t = 0; a.move = move; a.stay = stay; a.done = false; a.asked = false; a.fired = 0; a.rip = a.mark = null; if (a.ring) a.ring.life = 0; a.ring = ring(a.p, .3, a.r + (move === 'rush' ? 1.6 : REACH), stay, move === 'rush' ? '#ff7a2c' : '#ff3a1c', true); snd.warn?.(); }
  function swipes(a, stay = WARN[grade()]) { a.string = who(a).more + MORE[grade()]; a.got = false; begin(a, 'swipe', stay + (a.kind === 'colossus' ? .1 : 0)); }
  function enough(a) {
    a.vex = a.vexT = 0; a.iron = true; a.prey = null; a.v.multiplyScalar(.3); swipes(a); say(`${nameOf(a)} has had enough`); snd.shriek?.(); burst(tmp.copy(a.p).setY(a.p.y + a.h * .6), 14, '#ff7a3c', 6, 5, 1.1);
    if (told++ < 2) hint(near3(`${nameOf(a)} shrugs your blows off and swipes at you! Dash away, then hit it while it is winded.`, `${nameOf(a)} shrugs your blows off and swipes at you! ${key('dash')} gets you away. Then hit it while it is winded.`, `${nameOf(a)} shrugs your blows off and swipes at you! ${btn('dash')} gets you away. Then hit it while it is winded.`), 4);
  }
  function done(a) { a.st = 'chase'; a.t = 0; a.move = ''; a.string = 0; a.iron = false; a.cd = who(a).rest; a.vex = a.vexT = 0; if (!a.got) { a.winded = WINDED[grade()]; a.open = Math.max(a.open || 0, a.winded * .4); a.cd = Math.max(a.cd, a.winded); } }
  // Before it does anything else. far: how far it is to the one it is after, high: how much higher that one is.
  function think(a, dt, T, far, high) {
    const w = who(a); if (!w) return; a.winded = Math.max(0, (a.winded || 0) - dt); if (!acts(a)) { a.string = 0; if (a.st !== 'chase') a.iron = false; }
    if (a.vexT > 0) a.vexT -= dt; else a.vex = Math.max(0, (a.vex || 0) - dt * 2); // left alone it calms down
    if (T !== pl || plan().quiet || a.hp <= 0 || a.air || a.splat || a.toss || a.grip || a.beam || a.nova || a.rise || a.grab || a.open > 0 || a.stagger > 0 || !['chase', 'hurt'].includes(a.st) || focus.prompt || busy()) return;
    if (a.vex >= BEAR[grade()] * w.bear && within(a, 1.4)) return enough(a);
    if (a.st !== 'chase' || a.cd > 0 || a.t < .2 || a.winded > 0 || a.kind === 'ram') return;
    if (within(a)) { if (high > 1.2 || Math.random() < .55) swipes(a); return; }
    if (far < FAR && high < 2 && high > -2 && !(a.lazy > 0)) { a.lazy = .5; if (Math.random() < .65 && !foes.some(b => b !== a && b.big && live(b) && acts(b))) { a.string = grade() ? 1 : 0; a.got = false; begin(a, 'rush', CHARGE[grade()]); } }
    a.lazy = Math.max(0, (a.lazy || 0) - dt);
  }
  const mine = a => acts(a) && (a.move === 'swipe' || a.move === 'rush');
  function strike(a, n, push) { if (a.done || me.dash > 0 || me.duck > 0 || !hurt(n, a.p, push)) return; a.done = a.got = true; snd.boom?.(.6); }
  // A swipe or a rush, from the sign to the end.
  function act(a, dt) {
    const w = who(a), rush = a.move === 'rush', left = a.stay - a.t, still = k => { a.v.x -= a.v.x * Math.min(1, dt * k); a.v.z -= a.v.z * Math.min(1, dt * k); };
    if (a.st === 'wind') {
      still(9); if (left > .1) turn(a, pl.p, dt * (rush ? 9 : 7)); if (left < .33 && (rush ? flat(a) < FAR : within(a, .4))) { slip(a, left + (rush ? Math.max(0, flat(a) - a.r - 1.6) / FAST : 0)); if (a.st !== 'wind') return; }
      if (left <= 0) { a.st = 'strike'; a.t = 0; a.done = false; a.stay = rush ? .7 : .42; snd.whoosh?.(true); }
    } else if (rush) {
      if (!a.done && a.t < a.stay) { turn(a, pl.p, dt * 2.2); const s = clamp((flat(a) - a.r - .7) * 9, 0, FAST); a.v.x = Math.sin(a.face) * s; a.v.z = Math.cos(a.face) * s; if (within(a, -.7)) { strike(a, w.hit * .85, 15); if (!a.done && a.t > .12) a.t = Math.max(a.t, a.stay - .12); } } else still(8);
      if (a.t > a.stay || a.done && a.t > .3) after(a);
    } else { still(7); if (a.t < LIVE && within(a)) strike(a, w.hit, 13); if (a.t > a.stay) after(a); }
  }
  function after(a) { if (!(a.string > 0) || me.hp <= 0) return done(a); a.string--; if (within(a, 1.2)) begin(a, 'swipe', AGAIN[grade()]); else if (flat(a) < FAR && level(a) && grade() > 0) begin(a, 'rush', AGAIN[grade()]); else done(a); }
  return { who, firm, felt, think, mine, act, within, rest: a => who(a)?.rest ?? 2.6 };
}
