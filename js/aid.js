// While two blasts or two shockwaves stand against each other, both sides can cheat. You can call a friend, who dives at whoever holds you, or throw
// rubble or a tower by thought. They can do the same: one of the others leaps at you, or a rock or half a tower comes your way. What flies at you
// can be knocked aside with rubble or power of your own, and now and then you do that without thinking. They sometimes do it too.
import * as THREE from 'three';
import { clamp, lerp } from './core.js';
import { key, btn } from './binds.js';
import { pose } from './kata.js';
import { nameOf } from './riposte.js';

const V = THREE.Vector3, UP = new V(0, 1, 0);
const TRY = [.45, .58, .7], AGAIN = .4, FIRST = [.9, 2], WAIT = 12; // how likely they are to cheat (Normal, Hard, Brutal) and to do it a second time. Seconds until they do, and until the same one can lift something again
const YOURS = .35, MIND = .25, THEIRS = [.2, .3, .4], FLIGHT = 1.35, LOST = 7; // you answer without thinking, more so in the Mind style. They swat what you send. Seconds until it reaches you, and until a friend who is called must be there
const LEAP = pose({ aL: .55, sL: .35, eL: -.9, aR: -1.7, sR: -.05, eR: -.1, tL: -.5, kL: 1.1, tR: .45, kR: .5, lean: .35, nod: -.55, bob: 0, turn: .45, fL: .6, fR: .7, gL: 1, gR: 1, shout: .5 });

export function createAid({ me, pl, live, foes, world, plan, grade, hard, clash, backlash, tower, inside, outside, allies, rally, near3, hint, say, snd, soft, burst, pop, ring, dent, damage, clearShot, costs, focus, stoneG, skin, add }) {
  const tmp = new V(), to = new V(), bits = Array.from({ length: 4 }, () => { const m = new THREE.Mesh(stoneG, skin); m.visible = false; m.frustumCulled = false; add(m); return { m, p: new V(), from: new V(), on: false }; });
  let now = null, clock = 0, said = 0, taught = 0, used = -9; // now: { h, beam, t, next, tries, in: what is on its way to you, out: what you sent, friend }
  const which = () => { const k = clash.holds, b = backlash.now; return k && ['wait', 'ask', 'auto', 'rock'].includes(k.st) ? { h: k, beam: true } : b && ['wait', 'ask', 'auto'].includes(b.step) ? { h: b, beam: false } : null; };
  const lifts = a => a.lit > 0 || a.big || hard(a) || a.kind === 'stalker' || a.man && (a.who.style === 'mind' || a.d.hp > 260), chest = (b, o) => o.copy(b.p).setY(b.p.y + (b === pl ? 1.1 : b.h * .55));
  const stone = (p, size) => { const b = bits.find(b => !b.on) || bits[0]; b.on = true; b.size = size; b.spin = Math.random() * 6; b.p.copy(p); b.from.copy(p); return b; }, breaks = (b, col = '#b8b2a2') => { if (!b.on) return; b.on = false; burst(b.p, b.size > 1.5 ? 26 : 14, col, 8, 5, 1.4); snd.boom?.(.4); };
  const able = a => lifts(a) && !(a.teleT > 0), way = id => near3(id === 'rubble' ? 'Rubble' : 'Tower', key(id), btn(id) || (id === 'rubble' ? 'Rubble' : 'Tower'));

  /* ---- they cheat ---- */
  function cheat() {
    const n = now, a = n.h.a, l = foes.filter(b => b !== a && !b.far && live(b) && b.hp > 0 && !b.big && !b.d.fixed && !b.beam && !b.nova && !b.rise && !b.toss && !b.grip && ['chase', 'wind', 'strike'].includes(b.st) && b.p.distanceTo(pl.p) < 30 && b.p.distanceTo(pl.p) > 2.5 && clearShot(b)); const lift = able(a), more = l.length && (!lift || Math.random() < .55); if (!more && !lift) return;
    if (more) {
      l.sort((p, q) => p.p.distanceTo(pl.p) - q.p.distanceTo(pl.p)); const b = l[0], from = b.p.clone(); n.in = { k: 'foe', b, t: 0, long: FLIGHT, from }; b.st = 'led'; b.t = 0; b.move = ''; b.mark = b.rip = b.grab = b.dodge = null; b.v.set(0, 0, 0); b.lead = () => now?.in?.b === b; b.grip = { tilt: 0, fast: 24, pose(q) { for (let i = 0; i < 26; i++) q[i] = LEAP[i]; q[24] = 1; } }; ring(b.p, .3, b.r + 2, .5, '#ff7a3c', false); say(`${nameOf(a)} calls for help`);
    } else {
      const f = tmp.copy(pl.p).sub(a.p).setY(0).normalize().clone(); a.teleT = WAIT; const big = n.beam && outside() && !inside() && (a.lit > 0 || a.kind === 'colossus' || a.kind === 'soldier') && !tower.grip && tower.grab(a.p, f);
      if (big) { n.in = { k: 'tower', t: 0, long: 2.5, f }; say(`${nameOf(a)} lifts a tower!`); snd.notes?.([[60, 190, 0, 1.4]], 'sawtooth', .08); }
      else { const huge = a.big || a.lit > 0, s = new V(f.z, 0, -f.x).multiplyScalar(Math.random() < .5 ? 2.6 : -2.6).add(a.p); s.y = world().floor(s.x, s.z, a.p.y + .8); n.in = { k: 'rock', b: stone(s, huge ? 2.1 : 1.05), t: 0, long: FLIGHT }; burst(s, 12, '#b8b2a2', 3, 5); say(`${nameOf(a)} throws ${huge ? 'a boulder' : 'rubble'}`); }
    }
    n.in.auto = Math.random() < YOURS + (me.style.id === 'mind' ? MIND : 0); snd.warn?.(); if (said++ < 4) { const r = me.cool.rubble <= 0, p = me.power >= 1; hint(r || p ? `Something is coming at you! ${[r && way('rubble'), p && way('tower')].filter(Boolean).join(' or ')} knocks it aside.` : 'Something is coming at you, and your rubble is not ready!', 2.4); }
  }
  // It reaches you, or you knock it away. how: 'hit' or 'stopped'.
  function lands(hit) {
    const n = now, i = n.in; n.in = null; if (i.k === 'foe') { const b = i.b; if (foes.includes(b) && b.st === 'led') freed(b); if (hit) { snd.hit?.(.8); pop(chest(pl, tmp), 1.2, '#ffd9b0', .22); } }
    else if (i.k === 'rock') { breaks(i.b); if (hit) pop(chest(pl, tmp), 1.4, '#ffd9b0', .24); }
    else if (tower.grip && !i.sent) { to.set(pl.p.x + i.f.z * 34, 0, pl.p.z - i.f.x * 34); to.y = world().floor(to.x, to.z, pl.p.y + 1); api.theirs = 4; tower.hurl(to.clone()); }
    if (!hit) return; say(i.k === 'foe' ? `${nameOf(i.b)} gets in the way` : 'It throws you off'); (n.beam ? clash : backlash).shoved(i.k === 'tower');
  }
  function freed(b) { b.lead = b.grip = null; b.st = 'chase'; b.t = 0; b.tip = 0; if (b.jet) b.jet.tilt = 0; b.cd = 1; b.v.copy(b.p).sub(pl.p).setY(0).normalize().multiplyScalar(5); if (!b.swat) b.air = b.p.y > world().floor(b.p.x, b.p.z, b.p.y + .5) + .2; }
  // Rubble or power against it.
  function stop(k) {
    const n = now, i = n?.in; if (!i || i.met || i.sent) return false; if (k === 'rubble') { if (me.cool.rubble > 0) return false; me.cool.rubble = costs.rubble; } else { if (me.power < 1) return false; me.power = 0; }
    i.met = { t: 0, long: .26, b: stone(tmp.set(pl.p.x + Math.cos(pl.yaw) * .9, pl.p.y + 1.7, pl.p.z - Math.sin(pl.yaw) * .9), k === 'rubble' ? .8 : 1.6) }; ring(pl.p, .3, 2.4, .3, '#b48cff', false); snd.whoosh?.(true); return true;
  }
  function coming(real) {
    const n = now, i = n.in, a = n.h.a; i.t += real; const u = clamp(i.t / i.long, 0, 1); chest(pl, to);
    if (i.k === 'foe') { const b = i.b; if (!foes.includes(b) || b.st !== 'led' || b.hp <= 0) { if (foes.includes(b) && b.st === 'led') freed(b); if (i.met) breaks(i.met.b); n.in = null; return; } const e = u * u, l = i.from.distanceTo(pl.p) || 1, k = 1 - Math.min(.9, (b.r + .9) / l); b.p.lerpVectors(i.from, pl.p, e * k); b.p.y += Math.sin(e * Math.PI) * Math.min(3, l * .16); b.v.set(0, 0, 0); b.face = Math.atan2(pl.p.x - b.p.x, pl.p.z - b.p.z); b.grip.tilt = lerp(-.3, .8, Math.min(1, u * 3)); chest(b, tmp); }
    else if (i.k === 'rock') { const b = i.b; if (u < .42) b.p.copy(i.b.from).setY(i.b.from.y + (a.h * .9 + 1) * (1 - (1 - u / .42) ** 2)); else { i.top ||= b.p.clone(); const e = ((u - .42) / .58) ** 1.7; b.p.lerpVectors(i.top, to, e); b.p.y += Math.sin(e * Math.PI) * 1.1; } b.spin += real * 4; tmp.copy(b.p); if (Math.random() < real * 22) burst(b.p, 1, '#b48cff', .8, 2, .6); }
    else if (!i.sent) { if (!tower.grip) { if (i.met) breaks(i.met.b); n.in = null; return; } tower.carry(a.p, i.f, real); tmp.copy(tower.grip.p); if (u > .7 && !i.met) { i.sent = true; to.copy(pl.p).addScaledVector(i.f, 15); to.y = world().floor(to.x, to.z, pl.p.y + 1); api.theirs = 4; tower.hurl(to.clone()); } }
    const at = tmp.clone(); if (i.auto && !i.met && u > (i.k === 'tower' ? .6 : .5)) { i.auto = false; if (stop('rubble') || stop('tower')) say('You feel it coming'); }
    if (i.met) { const m = i.met; m.t += real; m.b.p.lerpVectors(m.b.from, at, clamp(m.t / m.long, 0, 1)); m.b.spin += real * 9; if (m.t >= m.long) { m.b.p.copy(at); breaks(m.b, '#d8c8ff'); pop(at, 1.6, '#d8c8ff', .28); say('Knocked aside'); const b = i.k === 'foe' && i.b; lands(false); if (b && live(b)) damage(b, 16, pl.p, 'away', 1); focus.fill(.1); } return; } if (u >= 1) lands(true);
  }

  /* ---- you do ---- */
  // Whether they knock away what you send.
  const swats = a => { if (!able(a) || Math.random() > THEIRS[grade()]) return false; a.teleT = WAIT; return true; };
  function call() {
    if (!now) return false; if (now.friend) return true; let a = near(); if (!a) { rally(); if (taught++ < 2) hint('Hold on until they are here!', 2); } now.friend = { a, t: 0 }; if (a) sends(a); else now.friend.wait = true; return true;
  }
  const near = () => { let o = null, s = 60; for (const a of allies) { const l = a.p.distanceTo(now.h.a.p); if (a.on !== false && a.hp > 0 && a.sting && l < s) { s = l; o = a; } } return o; };
  function sends(a) { const f = now.friend; f.a = a; f.wait = false; f.t = 0; f.from = a.p.clone(); f.long = clamp(a.p.distanceTo(now.h.a.p) / 26, .7, 1.4); f.swat = Math.random() < .8 && swats(now.h.a); a.held = true; a.st = 'strike'; a.move = 'charge'; snd.whoosh?.(true); say(`${a.name} dives in`); }
  function lets(a) { a.held = false; a.st = 'chase'; a.move = ''; a.mode = 'fight'; a.wt = 1.2; a.v.copy(a.p).sub(now?.h.a.p || pl.p).setY(0).normalize().multiplyScalar(7).setY(6); }
  function friend(real) {
    const f = now.friend, foe = now.h.a; f.t += real; if (f.wait) { const a = near(); if (a) return sends(a); if (f.t > LOST) now.friend = null; return; } const a = f.a; if (!allies.includes(a)) { a.held = false; if (f.rock) breaks(f.rock); now.friend = null; return; }
    const u = clamp(f.t / f.long, 0, 1); chest(foe, to); tmp.copy(to).sub(f.from); const l = tmp.length() || 1; to.addScaledVector(tmp.divideScalar(l), -(foe.r + .7)); to.y -= .8; a.p.lerpVectors(f.from, to, u * u); a.v.copy(tmp).multiplyScalar(16); a.face = Math.atan2(tmp.x, tmp.z);
    if (f.swat && u > .3) { f.rock ||= stone(tmp.set(foe.p.x, foe.p.y + foe.h + .6, foe.p.z), .9); const e = (u - .3) / .5; f.rock.p.lerpVectors(f.rock.from, chest(a, tmp), Math.min(1, e)); f.rock.spin += real * 8; if (e >= 1) { breaks(f.rock); snd.hit?.(.6); a.sting(24); if (allies.includes(a)) lets(a); else a.held = false; say(`${nameOf(foe)} swats ${a.name} aside`); now.friend = null; } return; }
    if (u < 1) return; lets(a); now.friend = null; helped(foe, `${a.name} breaks it up`);
  }
  function helped(foe, word) { chest(foe, tmp); burst(tmp, 18, '#ffe9a0', 8, 5, 1.2); pop(tmp, 1.8, '#ffe9a0', .3); snd.hit?.(1); say(word); (now.beam ? clash : backlash).aided(); }
  // Your own rubble or a boulder into a struggle of shockwaves. Struggles of beams have their own (js/clash.js).
  function throws(k) {
    const n = now, a = n.h.a; if (n.out) return true; if (k === 'rubble') { if (me.cool.rubble > 0) { hint('Rubble is not ready yet.', 1.5); return true; } me.cool.rubble = costs.rubble; } else { if (me.power < 1) { hint('Not enough power yet.', 1.6); return true; } me.power = 0; }
    tmp.set(pl.p.x + Math.cos(pl.yaw) * 1.6, pl.p.y + .1, pl.p.z - Math.sin(pl.yaw) * 1.6); n.out = { t: 0, long: .95, b: stone(tmp, k === 'rubble' ? 1 : 2.4), swat: k === 'rubble' && swats(a) }; burst(tmp, 12, '#b8b2a2', 3, 5); snd.whoosh?.(true); say(k === 'rubble' ? 'Distraction' : 'Boulder!'); return true;
  }
  function flies(real) {
    const o = now.out, a = now.h.a, b = o.b; o.t += real; const u = clamp(o.t / o.long, 0, 1); b.spin += real * 6; if (u < .35) b.p.copy(b.from).setY(b.from.y + 3 * (1 - (1 - u / .35) ** 2)); else { o.top ||= b.p.clone(); const e = (u - .35) / .65; b.p.lerpVectors(o.top, chest(a, to), e * e); b.p.y += Math.sin(e * Math.PI) * 1.4; if (o.swat && e > .6) { breaks(b, '#d8c8ff'); pop(b.p, 1.2, '#d8c8ff', .24); say(`${nameOf(a)} knocks it aside`); now.out = null; return; } } if (u < 1) return; breaks(b); now.out = null; if (b.size > 1.5) damage(a, 20, pl.p); if (now) helped(a, 'Broke its balance');
  }

  const api = {
    theirs: 0, get now() { return now; }, swats, get used() { return clock - used < .4; },
    // The keys, while you struggle. True: that was for this.
    call, rubble() { if (!now || !now.in && now.beam) return false; used = clock; return stop('rubble') || !now.beam && !now.in && throws('rubble') || !!now.in; }, tower() { if (!now || !now.in && now.beam) return false; used = clock; return stop('tower') || !now.beam && !now.in && throws('tower') || !!now.in; },
    cheat() { if (now && !now.in) cheat(); },
    // real: seconds on your own clock.
    update(real) {
      clock += real; api.theirs = Math.max(0, api.theirs - real); for (const a of foes) if (a.teleT > 0) a.teleT -= real; const w = which();
      if (!w || now && w.h !== now.h) { if (now) end(); if (!w) return; } if (!now) { now = { ...w, t: 0, next: lerp(...FIRST, Math.random()), tries: 2, in: null, out: null, friend: null }; }
      const n = now; n.t += real; if (!n.in && n.tries > 0 && (n.next -= real) <= 0) { if (!plan().quiet && Math.random() < TRY[grade()] * (n.tries > 1 ? 1 : AGAIN)) cheat(); n.tries--; n.next = 2.2; } if (n.in) coming(real); if (now && n.out) flies(real); if (now && n.friend) friend(real);
    },
    draw() { for (const b of bits) { b.m.visible = b.on; if (!b.on) continue; b.m.position.copy(b.p); b.m.rotation.set(b.spin, b.spin * .7, 0); b.m.scale.setScalar(b.size); } }, clear() { if (now) end(); for (const b of bits) { b.on = false; b.m.visible = false; } }
  };
  function end() { const n = now; if (n.friend?.a) { if (n.friend.a.held) lets(n.friend.a); } if (n.friend?.rock) breaks(n.friend.rock); if (n.in) { const i = n.in; if (i.met) breaks(i.met.b); if (i.k === 'foe') { if (foes.includes(i.b) && i.b.st === 'led') freed(i.b); } else if (i.k === 'rock') breaks(i.b); else if (tower.grip && !i.sent) { to.copy(tower.grip.p).setY(world().floor(tower.grip.p.x, tower.grip.p.z, 1)); api.theirs = 4; tower.hurl(to.clone()); } } if (n.out) breaks(n.out.b); now = null; }
  return api;
}
