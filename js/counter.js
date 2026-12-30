// Weave under a blow and whoever threw it may lose their balance. The weak do it at once. The strong mostly keep coming, but every miss makes it
// likelier. So do a quick dodge, several blows in a row and the shockwave. Punch somebody who staggers and they stay open for a whole combo. Kick them, or end
// the combo, and you get one great blow: time nearly stops, you see it from the side, and they fly as far as they are light.
import * as THREE from 'three';
import { clamp, lerp } from './core.js';
import { VANISH } from './kata.js';
import { reach } from './signs.js';

const V = THREE.Vector3, UP = new V(0, 1, 0);
export const STAGGER = 1.35, MORE = .3, REST = 5; // how long they reel, how much likelier each miss in a row makes it, seconds between two short films
// How likely the first miss is to stagger each kind, and how hard the great blow throws them (1: about fifteen metres a second).
const FOOT = { hulk: .15, gunner: .8, blade: .8, turret: 0, cannon: 0, colossus: .05, warden: .15, ram: .15, elder: .25, brood: .6, stalker: .7, shield: .65, captain: .35, soldier: .2 }, THROW = { shield: 1.5, stalker: 1.7, captain: 1.15, soldier: .7 };
const steady = a => a.man ? a.big ? .2 : clamp(lerp(1, .3, (a.who.hp - 130) / 650), .3, 1) : FOOT[a.kind] ?? 1;
const POISE = 3, FIRM = 6, LONGER = .3, MOST = 1.8; // seconds without a blow until they have their feet back, and until enough blows can do it again; how much longer each blow of a combo keeps them open, and at most
export const odds = a => Math.min(.95 + (steady(a) >= 1 ? 1 : 0), steady(a) + MORE * (a.slips || 0));
const thrown = a => a.man ? a.big ? 1.1 : lerp(2, 1, clamp((a.who.hp - 100) / 700, 0, 1)) : THROW[a.kind] ?? 2.2;
const MEET = .52, HANG = .42, BACK = .85, LONG = MEET + HANG + BACK; // seconds: until it lands, how long it hangs there, and back to full speed

// real: seconds since the last picture, however slow the world is.
export function createCounter({ me, pl, live, foes, world, films, real, snd, soft, burst, pop, ring, damage, say, freeze, colour }) {
  let now = null, rest = 0; const look = new V(), tmp = new V(), side = new V();
  const chest = a => tmp.copy(a.p).setY(a.p.y + Math.min(1.35, a.h * .62));
  // They have missed. Off balance, or on with it?
  function missed(a) {
    a.missT = 0; if (!live(a) || a.beam || a.nova || a.rise || !['wind', 'strike', 'chase'].includes(a.st)) return; if (Math.random() < odds(a)) return reel(a); a.slips = (a.slips || 0) + 1; a.slipT = 4; if (a.rip) return;
    if (a.man) { a.miss = 0; a.tough = Math.max(a.tough || 0, .3); if (a.st === 'strike' && a.i + 1 >= a.seq.length) a.seq = [...a.seq, a.seq[0]]; } else { a.st = 'wind'; a.t = 0; a.stay = .34; a.done = false; a.mark = null; a.fired = 0; a.asked = true; if (a.swat) a.move = 'charge'; }
  }
  function reel(a) {
    a.st = 'hurt'; a.t = 0; a.stay = a.open = a.stagger = STAGGER; a.move = ''; a.rip = a.mark = null; a.miss = a.slips = a.tough = a.poise = a.reeled = 0; a.dodged = false; a.firm = FIRM; a.prey = null; a.wary = 0; a.v.multiplyScalar(.15); if (a.ring) { a.ring.life = 0; a.ring = null; } burst(chest(a), 10, '#ffe27a', 4, 4, .9); ring(a.p, .3, a.r + 1.3, .4, '#ffe27a', false); snd.tick?.(true);
  }
  const can = a => live(a) && !a.beam && !a.nova && !a.rise && !(a.stagger > 0) && (!a.air || a.swat) && ['chase', 'wind', 'strike', 'hurt'].includes(a.st);
  // One of your blows has landed close up. Enough of them and they may lose their footing: four or so for the weak, eight for the strongest.
  function struck(a) {
    if (a.stagger > 0) { if ((a.reeled = (a.reeled || 0) + LONGER) <= MOST) a.stagger += LONGER; a.st = 'hurt'; a.t = 0; a.stay = a.stagger; a.open = Math.max(a.open || 0, a.stagger); return; }
    a.poise = (a.poise || 0) + 1; a.poiseT = POISE; const s = clamp(steady(a), 0, 1); if (a.firm > 0 || a.poise < lerp(8, 4, s) || !can(a) || Math.random() > lerp(.18, .4, s)) return; reel(a);
  }
  // The shockwave: does this one stagger where it stands instead of being thrown?
  const shaken = a => can(a) && Math.random() < lerp(.2, .6, clamp(steady(a), 0, 1));
  // Whoever is near enough for the great blow.
  function near() { let a = null, s = 99; for (const b of foes) { const l = b.p.distanceTo(pl.p) - b.r; if (b.stagger > 0 && live(b) && b.hp > 0 && b.st !== 'fly' && l < reach(b) && l < s) { s = l; a = b; } } return a; }
  // Somewhere at the side with a clear view of both.
  function seat(mid, d) {
    const W = world(), free = (e, q) => { for (let i = 0; i <= 10; i++) { tmp.lerpVectors(e, q, i / 10); if (W.solid(tmp.x, tmp.y, tmp.z)) return false; } return true; }; side.crossVectors(d, UP).normalize(); const first = Math.random() < .5 ? 1 : -1;
    for (const R of [4.4, 3.3]) for (const w of [1.35, 1.7, 1, 2.1, .7]) for (const m of [first, -first]) { const e = mid.clone().addScaledVector(d, -Math.cos(w) * R).addScaledVector(side, Math.sin(w) * R * m); e.y = Math.max(mid.y + .25, W.floor(e.x, e.z, mid.y + .5) + .7); if (free(e, mid) && free(e, tmp.copy(mid).addScaledVector(d, 2.5).clone())) return e; } return null;
  }
  // The great blow. True if somebody close by was reeling.
  function go(key) {
    const a = near(); if (!a) return false;
    const d = a.p.clone().sub(pl.p).setY(0); if (d.lengthSq() < .01) d.set(Math.sin(pl.face), 0, Math.cos(pl.face)); d.normalize(); const c = { ...VANISH.P, blow: key === 'K' ? 'round' : 'straight', long: .62, at: .17, hurt: 0, hits: 1, end: true, name: 'Counter' }, to = a.p.clone().addScaledVector(d, -(a.r + .8)), W = world(); to.y = pl.fly ? a.p.y : Math.max(a.p.y, W.floor(to.x, to.z, a.p.y + .6)); if (W.solid(to.x, to.y + .9, to.z)) to.copy(pl.p);
    const mid = a.p.clone().addScaledVector(d, -a.r * .8); mid.y += 1.2; const eye = films() && rest <= 0 ? seat(mid, d) : null; now = { a, d, key, t: 0, from: pl.p.clone(), to, eye, mid, hit: false, meet: eye ? MEET : .16 }; if (eye) rest = REST;
    me.atk = { c, a, t: 0, hit: true, n: 9, way: '' }; me.duck = me.buf = me.dash = me.charge = 0; me.chase = null; me.str = ''; me.safe = Math.max(me.safe, .5); pl.v.set(0, 0, 0); pl.face = Math.atan2(d.x, d.z); say('Counter'); snd.whoosh?.(true); if (eye) snd.noise?.('lowpass', 260, 40, 1, .4); return true;
  }
  function land() {
    const { a, d, key, eye } = now, k = thrown(a), p = chest(a).addScaledVector(d, -a.r * .7).clone(); now.hit = true; if (!live(a)) return; a.stagger = 0; a.open = Math.max(a.open || 0, .4); a.asked = true;
    pop(p, 1.5, colour()[1], eye ? .6 : .3); pop(p, .8, '#ffffff', eye ? .4 : .2); burst(p, 26, '#ffe2a0', 10, 5, 1.2); ring(a.p, .4, 5, .5, '#ffe2a0', false); snd.hit?.(1); snd.boom?.(.9); damage(a, key === 'K' ? 44 : 38, pl.p, 'away', k); if (!eye) freeze(.13, .3); say(k > 1.6 ? 'Sent flying!' : 'Great counter'); if (live(a)) me.chase = { a, n: 0, t: 1 }; if (a.big && live(a)) { a.stay = 1.1; a.open = 1.1; }
  }
  return {
    missed, reel, go, near, struck, shaken, get on() { return now; }, get film() { return !!now?.eye; },
    // How much of its speed the world keeps.
    get pace() { if (!now?.eye) return 1; const t = now.t - MEET - HANG; return t < 0 ? now.hit ? .035 : .06 : lerp(.05, 1, clamp(t / BACK, 0, 1) ** 2); },
    // dt: the fight's own time, for those who reel
    tick(dt) { rest -= dt; for (const a of foes) { if (a.missT > 0 && (a.missT -= dt) <= 0) missed(a); if (a.firm > 0) a.firm -= dt; if (a.poiseT > 0 && (a.poiseT -= dt) <= 0) a.poise = 0; if (a.slipT > 0 && (a.slipT -= dt) <= 0) a.slips = 0; } },
    update() {
      const n = now; if (!n) return; if (!live(n.a) && !n.hit) { now = null; me.atk = null; return; } n.t += Math.min(.05, real()); me.safe = Math.max(me.safe, .35); me.buf = 0; const u = clamp(n.t / n.meet, 0, 1), k = me.atk; pl.p.lerpVectors(n.from, n.to, n.eye ? clamp(u * 1.6, 0, 1) ** .7 : u); if (!n.hit) n.a.t = 0;
      if (k) k.t = n.t < n.meet ? .17 * (u < .72 ? .62 * Math.sqrt(u / .72) : lerp(.62, 1, (u - .72) / .28)) : n.eye ? .17 + Math.min(.03, (n.t - n.meet) * .1) + Math.max(0, n.t - MEET - HANG) * .5 : .17 + n.t - n.meet;
      if (!n.hit && n.t >= n.meet) land(); if (n.t > (n.eye ? LONG : n.meet + .2)) { now = null; me.atk = null; me.buf = 0; me.chainT = .4; if (n.eye) { pl.yaw = pl.face + Math.PI; pl.pitch = -.05; } }
    },
    skip() { if (now?.eye) { if (!now.hit) land(); now = null; me.atk = null; } }, clear() { now = null; rest = 0; },
    // In towards the two of you until it lands, then after whoever goes flying.
    frame(cam) {
      const n = now, after = clamp((n.t - MEET) / (LONG - MEET), 0, 1), u = clamp(n.t / MEET, 0, 1), R = lerp(1, .72, u * u * (3 - 2 * u)) + .24 * after; cam.position.copy(n.eye).sub(n.mid).multiplyScalar(R).add(n.mid); look.copy(n.a.p).setY(n.a.p.y + 1).sub(n.mid).clampLength(0, 9).multiplyScalar(after * .8).add(n.mid); cam.up.set(0, 1, 0); cam.lookAt(look); const fov = (soft() ? 52 : lerp(56, 46, u) + after * 12) + (cam.aspect < .8 ? 16 : 0); if (Math.abs(cam.fov - fov) > .05) { cam.fov = fov; cam.updateProjectionMatrix(); }
    }
  };
}
