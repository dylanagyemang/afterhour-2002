// Overdrive: the biggest blast you have. At full power (js/surge.js), hold Blast and press Punch. You stand with the light in your hands while a red fire
// swells round you in four steps, each bigger than the last: the ground gives way and stones rise. Then all of it goes out in one beam. Strong people brace
// themselves or answer with a beam of their own, and hold yours for a moment, until you put in what you have left: it doubles in width and carries them off
// until it bursts. It takes all of your full power. calm: the same, with the steps softer, no shaking and less grit.
import * as THREE from 'three';
import { clamp, lerp } from './core.js';
import { Flame, Storm } from './aura.js';
import { BRACE, CHARGE, FIRE } from './spar.js';

const V = THREE.Vector3, flat = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const RED = ['#ff1408', '#ffc2a0'], STEPS = [.05, .33, .6, .83], GLOW = [.4, .62, .84, 1.15]; // when each step comes, as a part of the wind-up, and how big the fire is then
const LONG = 2.9, SHORT = 1.7, MORE = 1.25, TAKEN = 1.75, BURST = 2.35, AFTER = 1.5, OUT = .45; // seconds: the wind-up with and without the film; then, from the moment it goes: the second surge, when they give way, when it bursts, and how long the picture stays on that, or without a film
const HIT = 230, ALSO = 150, NEAR = 85, WIDE = 12, REACH = 75, ROOM = 7.5; // what it does to whoever you aimed at, to others in the way, to those near the burst and how near; how far it goes; and how far off they end up before it starts

// point(o, d): where your hands aim, and at whom. K: js/clash.js, for its stones.
export function createOverdrive({ me, pl, foes, live, hard, world, blaze, K, surge, tint, hue, point, hand, muzzle, body, films, soft, snd, say, freeze, burst, pop, ring, dent, damage, crash, outside, front, strength, busy, settled, cheer, add }) {
  const tmp = new V(), to = new V(), e = new V(), F = new V(), S = new V(), P = new Float32Array(28); let now = null, runs = 0;
  const lamp = (long, c) => { const c0 = new THREE.Color(c?.[0]), c1 = new THREE.Color(c?.[1]), g = blaze.lamp(long, c0, c1); return { g, dye(a, b) { c0.set(a); c1.set(b); } }; };
  const sheath = lamp(true, RED), core = lamp(true), ball = lamp(false), tip = lamp(false, RED), theirs = lamp(true), theirBall = lamp(false), knot = lamp(false, RED), lamps = [sheath, core, ball, tip, theirs, theirBall, knot];
  const inner = new Flame(), outer = new Flame(), storm = new Storm(); inner.tint('#ff2a10', '#ffd9b0'); outer.tint(...RED); storm.tint(...RED); add(inner.g); add(outer.g); add(storm.g);
  const floor = p => world().floor(p.x, p.z, p.y + .5), off = () => pl.p.y - floor(pl.p), chest = () => new V(pl.p.x, pl.p.y + 1, pl.p.z), up = a => a.h * (a.jet ? a.d.size : 1), heart = (a, o) => o.set(a.p.x, a.p.y + up(a) * .55, a.p.z), there = a => !!a && foes.includes(a) && live(a) && a.hp > 0;

  /* ---------- who it is for ---------- */
  function takes(a) { // somebody your size is held by the play; the big ones only stagger
    if (a.ring) { a.ring.life = 0; a.ring = null; } surge.stopIt(a, true); a.mark = a.rip = a.grab = a.beam = a.dodge = a.rise = a.psi = a.splat = null; a.duck = a.blockT = a.fade = a.float = 0; a.move = ''; a.t = 0; a.v.set(0, 0, 0); a.thrown = false;
    if (!a.man && !a.jet) { a.st = 'hurt'; a.stay = 9; a.open = 9; return; }
    a.st = 'led'; a.air = true; a.lead = () => now?.a === a; a.grip = { tilt: 0, fast: 12, low: true, pose: q => { const h = now, A = !h ? BRACE : h.st === 'gather' ? h.vs && h.n > 1 ? CHARGE : BRACE : h.vs && h.t < TAKEN ? FIRE : BRACE, s = Math.sin((h?.all || 0) * 36) * .025; for (let i = 0; i < 26; i++) q[i] = A[i]; q[0] += s; q[3] -= s; if (a.grip) a.grip.spin = A.spin || 0; } };
  }
  function frees(a, st = 'hurt') { if (!a || !foes.includes(a)) return; a.lead = a.grip = null; if (a.jet) a.jet.tilt = 0; if (a.st === 'led' || a.st === 'hurt') { a.st = st; a.t = 0; a.stay = a.open = .8; } }
  function shove(a, x, z) { const W = world(), px = a.p.x, pz = a.p.z, low = a.p.y - floor(a.p) < .4; a.p.x += x; a.p.z += z; W.push(a.p, a.r, a.h); const f = floor(a.p); if (W.solid(a.p.x, a.p.y + 1, a.p.z) || f > a.p.y + .7) { a.p.x = px; a.p.z = pz; return false; } if (low && a.p.y - f < 1) a.p.y = f; return Math.hypot(a.p.x - px, a.p.z - pz) > Math.hypot(x, z) * .5; }

  /* ---------- the play ---------- */
  const can = () => !now && me.lit > 0 && !busy();
  function go() {
    if (!can()) return false; const o = hand(), d = new V(), a = point(o, d), film = films(); runs++; /* seen from outside even by those who play through their own eyes: there is nothing to see of it from in there */
    now = { st: 'gather', t: 0, all: 0, long: film ? LONG : SHORT, n: 0, k: surge.glow || .3, want: .4, w: 0, len: 1, a: there(a) ? a : null, vs: false, film, d, u: .62, side: 1, from: Float32Array.from(body().pose), end: new V(), met: new Set(), tick: 0, grit: 0, kick: 0, ease: 0 };
    me.charge = 0; me.want.blast = false; me.atk = me.chase = me.volley = null; me.str = ''; me.buf = 0; me.knockT = me.reelT = 0; me.safe = Math.max(me.safe, 1);
    if (now.a) { const b = now.a; now.vs = (!!b.man || !!b.jet) && (hard(b) || !!b.beam || b.lit > 0); takes(b); theirs.dye(...hue(b)); theirBall.dye(...hue(b)); aimAt(1); } else { pl.face = Math.atan2(d.x, d.z); }
    now.side = free(1) >= free(-1) ? 1 : -1; for (const s of surge.shots) if (s.life > 0) s.life = 0; snd.notes?.([[55, 240, 0, now.long]], 'sawtooth', .06); snd.noise?.('bandpass', 160, 1500, now.long, .28, .8); if (now.film) pl.v.set(0, 0, 0); return true;
  }
  function aimAt(k) { const h = now; if (there(h.a)) { heart(h.a, tmp).sub(chest().setY(pl.p.y + 1.15)); if (tmp.lengthSq() > .2) h.d.lerp(tmp.normalize(), k).normalize(); } if (Math.hypot(h.d.x, h.d.z) > .05) pl.face = Math.atan2(h.d.x, h.d.z); }
  function step() {
    const h = now, n = h.n++, c = chest(), calm = soft(); h.want = GLOW[n]; say(n ? `Overdrive ×${n + 1}` : 'Overdrive'); ring(pl.p, .4, 4 + n * 2, .6, RED[0], false); ring(pl.p, 3 + n * 1.5, .6, .5, RED[1], false); surge.pulse(2.6 + n * 1.1, c, RED); K.rises(pl.p, calm ? 2 : 3 + n * 2, 2.6); burst(c, 10 + n * 6, '#ff5a30', 8 + n * 2, 8, 1.2);
    if (off() < 1.2) { crash.dust(pl.p, 5 + n * 2, { speed: 3 + n, size: 1.1 }); if (n === 1 || n === 3) dent(pl.p.clone(), 1.2 + n * .5); } snd.boom?.(.45 + .17 * n); snd.notes?.([[80 + n * 46, 190 + n * 90, 0, .55]], 'sawtooth', .06); snd.noise?.('lowpass', 1500 + n * 400, 70, .7, .35); freeze(0, .1 + .07 * n); if (n === 3 && outside()) front(c.clone(), 30);
    for (const b of foes) if (b !== h.a && live(b) && !b.big && !b.d.fixed && b.st !== 'fly' && b.p.distanceTo(pl.p) < 3.5 + n) { b.st = 'hurt'; b.t = 0; b.stay = 1; b.move = ''; b.beam = b.grab = null; tmp.copy(b.p).sub(pl.p).setY(0).normalize(); b.v.x = tmp.x * 12; b.v.z = tmp.z * 12; }
  }
  function gathers(dt) {
    const h = now, a = h.a, u = h.t / h.long; while (h.n < 4 && u >= STEPS[h.n]) step(); aimAt(1 - Math.exp(-dt * 6));
    if (there(a)) { const l = Math.hypot(a.p.x - pl.p.x, a.p.z - pl.p.z); if (h.n && !a.d.fixed && l < ROOM && (a.man || a.jet)) { F.set(h.d.x, 0, h.d.z).normalize(); const s = Math.min(ROOM - l, dt * 7); if (shove(a, F.x * s, F.z * s) && a.p.y - floor(a.p) < .5) crash.skid(a.p, F.clone().multiplyScalar(7), dt, a.r); } a.face = Math.atan2(pl.p.x - a.p.x, pl.p.z - a.p.z); } else if (a) { h.a = null; h.vs = false; }
    if ((h.grit -= dt) <= 0) { h.grit = soft() ? .12 : .035; const w = Math.random() * 6.3, l = .8 + Math.random() * 4; burst(tmp.set(pl.p.x + Math.sin(w) * l, floor(pl.p) + .1, pl.p.z + Math.cos(w) * l), 1, Math.random() < .5 ? '#ff7a4a' : '#c9c2b4', .5, 6 + 5 * u, 1.3); }
    if (h.t >= h.long) fires();
  }
  function fires() {
    const h = now; h.st = 'fire'; h.t = 0; h.len = 1; h.kick = 1; h.ease = 0; h.end.copy(pl.p); me.go++; say('Overdrive blast'); snd.boom?.(1); snd.noise?.('bandpass', 900, 200, BURST + .2, .5, .7); snd.noise?.('lowpass', 1800, 50, 1.2, .5); snd.notes?.([[170, 70, 0, BURST], [85, 45, 0, BURST]], 'sawtooth', .08); const o = hand(); pop(o, 3.4, RED[1], .4); burst(o, 34, '#ff8a5a', 14, 5, 1.4); ring(pl.p, .5, 9, .6, RED[0], false); if (off() < 1.2) crash.dust(pl.p, 14, { speed: 6, size: 1.5 }); freeze(.04, .35);
  }
  // How far it gets this way before something is in it.
  function reaches(o, most) { const W = world(); let l = 1; for (; l < most; l += .5) { const x = o.x + h_.x * l, y = o.y + h_.y * l, z = o.z + h_.z * l; if (W.solid(x, y, z) || y < W.floor(x, z, y + .5) - .05) break; } return Math.min(l, most); } const h_ = new V();
  function burns(dt) {
    const h = now, a = h.a, second = h.t > MORE; if (second && !h.more) { h.more = true; h.kick = 1; h.want = 1.45; say('Everything you have'); surge.pulse(6.5, chest(), RED); ring(pl.p, .5, 13, .7, RED[1], false); K.rises(pl.p, soft() ? 4 : 9, 2.8); if (off() < 1.2) dent(pl.p.clone(), 3.4); snd.boom?.(1); snd.notes?.([[90, 520, 0, .7]], 'sawtooth', .08); snd.noise?.('bandpass', 400, 2400, .8, .5, .7); freeze(.03, .4); if (outside()) front(chest(), 46); }
    aimAt(1 - Math.exp(-dt * 5)); const o = hand(); h_.copy(h.d); h.w += ((second ? 1.75 : .8) * Math.min(1, h.t * 7) - h.w) * (1 - Math.exp(-dt * (second ? 6 : 12)));
    if (a && !there(a)) { h.a = null; h.vs = false; } const b = h.a; let most = Math.min(REACH, h.len + dt * (h.t < .6 ? 110 : 160));
    if (b) { const l = Math.max(1.2, heart(b, tmp).distanceTo(o)), at = h.vs && h.t < TAKEN ? l * h.u : Math.max(.8, l - b.r * .7); if (h.vs) { const want = h.t < .3 ? .7 : h.t < MORE ? .36 + .05 * Math.sin(h.t * 9) : 1; h.u += (want - h.u) * (1 - Math.exp(-dt * (second ? 5 : 3.5))); } most = Math.min(most, at); h.len = Math.max(1, most);
      if (!h.hit && h.len > at - .8) { h.hit = true; h.shock = .2; tmp.copy(o).addScaledVector(h.d, h.len); pop(tmp, 2.6, RED[1], .35); burst(tmp, 22, '#ffb08a', 10, 6, 1.3); snd.boom?.(.8); freeze(.04, .25); }
      if (h.hit) { F.set(h.d.x, 0, h.d.z); const going = h.t >= TAKEN; if (going && !h.gone) { h.gone = true; h.wall = false; h.ran = 0; if (b.man || b.jet) b.grip && (b.grip.tilt = -.45); crash.splash(heart(b, tmp).clone(), h.d, h.w * 1.6, RED[1]); snd.hit?.(1); freeze(.05, .35); } const v = b.big && !b.man && !b.jet ? going ? 3 : .8 : going ? 34 : 1.5; if (!b.d.fixed && !h.wall && (!going || (h.ran += v * dt) < 17)) { if (!shove(b, F.x * v * dt, F.z * v * dt) && going && h.ran > 1) { h.wall = true; h.t = Math.max(h.t, BURST - .12); } } b.face = Math.atan2(-h.d.x, -h.d.z); if (b.p.y - floor(b.p) < .5) crash.skid(b.p, F.clone().multiplyScalar(going ? 20 : 8), dt, b.r); if (!going && !h.vs && (b.big && !b.man)) { b.st = 'hurt'; b.t = 0; b.stay = 2; } } }
    else { h.len = reaches(o, most); if (!h.hit && h.len < most - .01) { h.hit = true; tmp.copy(o).addScaledVector(h.d, h.len); pop(tmp, 2.6, RED[1], .35); } }
    h.end.copy(o).addScaledVector(h.d, h.len); if ((h.tick -= dt) <= 0) { h.tick = .09; if (h.hit || !b) crash.splash(h.end.clone().addScaledVector(h.d, -.2), h.d, h.w, h.vs ? '#ffe2d0' : RED[1]); burst(h.end, soft() ? 2 : 6, '#ffa070', 7, 5, 1); if (off() < 1.2) crash.dust(pl.p, 1, { speed: 4, d: tmp.copy(h.d).negate().clone() });
      for (const q of [...foes]) { if (q === b || !live(q) || h.met.has(q)) continue; heart(q, tmp).sub(o); const u = clamp(tmp.dot(h.d), 0, h.len); if (tmp.addScaledVector(h.d, -u).length() > h.w + q.r + .35) continue; h.met.add(q); surge.stopIt(q, true); damage(q, ALSO * strength(), pl.p, 'away', 1.9); } for (const s of surge.shots) if (s.life > 0 && !s.mine) s.life = 0; if (!soft()) freeze(0, second ? .2 : .1); }
    if (h.t >= BURST) bursts();
  }
  function bursts() {
    const h = now, a = h.a, p = h.end.clone(), inn = !outside(), k = strength(); h.st = 'end'; h.t = 0; h.want = 0; h.a = null; if (a) heart(a, p); p.y = Math.max(p.y, world().floor(p.x, p.z, p.y + .6) + .8); h.end.copy(p); surge.ruin(p, inn ? 12 : 15, 9, true, Object.assign([...RED], { rain: false })); K.bursts(); K.rises(p, 10); cheer?.(6);
    let n = a ? 1 : 0; n += h.met.size; for (const b of [...foes]) { if (b === a || !live(b) || h.met.has(b)) continue; const d = b.p.distanceTo(p) - b.r; if (d < (inn ? WIDE * .6 : WIDE)) { damage(b, NEAR * k * lerp(1, .5, clamp(d / WIDE, 0, 1)), p, 'away', 1.6); n++; } } if (n > 1) say(`Overdrive blast, ${n} hit`);
    // Resolve splash first so the direct hit can decide a multi-opponent match.
    if (a) { frees(a); if (a.guard > 0) a.guard = Math.min(a.guard, 3); damage(a, HIT * k, pl.p, 'away', 2.2, 'overdrive'); if (a.big && live(a) && a.st !== 'fly') { a.st = 'hurt'; a.t = 0; a.stay = a.open = 2; } }
    me.lit = 0; settled(); me.safe = Math.max(me.safe, (h.film ? AFTER : OUT) + .7); h.seat = h.film ? { w: Math.atan2(pl.p.x - p.x, pl.p.z - p.z) + h.side * .7 } : null;
  }
  function done() { const h = now; if (!h) return; now = null; frees(h.a, 'chase'); for (const l of lamps) l.g.visible = false; me.buf = 0; me.was.blast = true; }
  function update(dt, real) {
    const h = now; if (!h) return false; const r = Math.min(real, .05); h.all += r; h.t += r; h.ease += r; h.kick *= Math.exp(-r * 5); h.k += (h.want - h.k) * (1 - Math.exp(-r * (soft() ? 3.5 : 8))); me.safe = Math.max(me.safe, .6); me.atk = me.chase = null; me.buf = 0; me.lit = h.st === 'end' ? 0 : Math.max(me.lit, 2); K.hover(r, h.st !== 'end');
    if (h.st === 'gather') gathers(r); else if (h.st === 'fire') burns(r); else if (h.t > (h.film ? AFTER : OUT)) done(); return true;
  }

  /* ---------- how it looks ---------- */
  function stance(q) {
    const h = now; if (!h) return null; me.flip = me.rise = 0; const g = h.st === 'gather', A = g ? CHARGE : FIRE, u = g ? clamp(h.t / .25, 0, 1) : clamp(h.t / .09, 0, 1), s = Math.sin(h.all * 41) * (.012 + .02 * Math.min(1, h.k)), air = pl.fly || off() > .7; if (h.was !== h.st) { if (h.was) h.from = Float32Array.from(P); h.was = h.st; }
    for (let i = 0; i < 26; i++) q[i] = A[i]; if (g) { const v = h.t / h.long; q[11] += .16 * v; q[10] -= air ? 0 : .07 * v; q[7] += .2 * v; q[16] = -.15; q[25] = clamp(v * 1.3 - .2, 0, .9); } else { const v = h.more ? 1 : 0; q[11] += .1 * v - .12 * h.kick; q[16] = -.22 * v; q[25] = .7 + .3 * v; if (h.st === 'end') { const v = flat(h.t / .5); q[0] = lerp(q[0], -1.05, v); q[3] = lerp(q[3], -1.05, v); q[2] = lerp(q[2], -.5, v); q[5] = lerp(q[5], -.5, v); q[25] = .7 * (1 - v); q[16] = .2 * v; } }
    if (air) { q[6] = -.5; q[7] = 1; q[8] = .25; q[9] = .7; q[10] = 0; } q[0] += s; q[3] += s; q[20] = q[21] = g ? .35 : 0; if (u < 1) for (let i = 0; i < 26; i++) q[i] = lerp(h.from[i], q[i], flat(u)); for (let i = 0; i < 26; i++) P[i] = q[i]; h.spin = lerp(h.spin ?? -.7, g ? A.spin : 0, g ? 1 : flat(u)); return h.spin;
  }
  function line(l, o, p, w) { const g = l.g, d = o.distanceTo(p); g.visible = w > .02 && d > .05; if (!g.visible) return; g.position.copy(o); g.lookAt(p); g.scale.set(w, w, d); }
  const dot = (l, p, r, pull = 0) => { l.g.visible = r > .01; l.g.position.copy(p); l.g.scale.setScalar(Math.max(.001, r)); l.g.gather = pull; };
  function draw(r, cam) {
    const h = now, s = soft(), k = h ? h.k : 0, first = body().first && !h?.film, d = Math.max(0, off()); if (!h && inner.k < .01 && storm.k < .01) { if (inner.g.visible || outer.g.visible || storm.g.visible) { inner.hide(); outer.hide(); storm.hide(); } return; }
    const b = h ? 1 + .05 * Math.sin(h.all * 11) + .22 * h.kick : 1; inner.show(r, pl.p, 1.95 * (.9 + .25 * k), .62 * (.85 + .3 * k), k * .62 * b, pl.v, cam, s); outer.show(r, pl.p, 2.5 + 1.9 * k, 1 + .75 * k, h ? clamp(k - .3, 0, 1) * .85 * b : 0, pl.v, cam, s); storm.show(r, pl.p, h && h.st !== 'end' ? Math.min(1.25, k * 1.1) : 0, h?.st === 'gather' ? .4 + .6 * h.t / h.long : 1, d, s);
    if (!h) return; const [c0, c1] = tint(); core.dye(c0, c1); ball.dye(c0, c1);
    if (h.st === 'gather') { const u = h.t / h.long, f = pl.face, o = tmp.set(pl.p.x + Math.cos(f) * -.38 + Math.sin(f) * .12, pl.p.y + .95, pl.p.z + Math.sin(f) * .38 + Math.cos(f) * .12); if (first) o.copy(muzzle(cam)); dot(ball, o, (first ? .5 : 1) * (.1 + .035 * h.n + .03 * u) * b, 1); dot(tip, o, (first ? .5 : 1) * (.05 + .05 * Math.max(0, h.n - 1)) * b, 1); core.g.visible = sheath.g.visible = theirs.g.visible = knot.g.visible = false; if (h.vs && h.n > 1 && there(h.a)) { const a = h.a; o.set(a.p.x + Math.sin(a.face) * .3, a.p.y + up(a) * .55, a.p.z + Math.cos(a.face) * .3); dot(theirBall, o, (.08 + .05 * h.n) * (a.d.size || 1), 1); } else theirBall.g.visible = false; return; }
    const thin = h.st === 'end' ? Math.max(0, 1 - h.t / .28) : 1, w = h.w * thin * (1 + .05 * Math.sin(h.all * 27) + .16 * h.kick), o = first ? muzzle(cam) : hand(), z = first ? .4 : 1, end = h.end; line(sheath, o, end, w * 1.3 * z); line(core, o, end, w * .74 * z); dot(ball, o, w * .42 * z); dot(tip, end, w * (h.st === 'end' ? 0 : .8));
    const a = h.a, vs = h.st === 'fire' && h.vs && there(a) && h.t < TAKEN; theirs.g.visible = theirBall.g.visible = knot.g.visible = false; if (vs) { const f = a.face, q = e.set(a.p.x + Math.sin(f) * .7, a.p.y + up(a) * .6, a.p.z + Math.cos(f) * .7), v = .8 * Math.min(1, h.t * 7) * clamp((TAKEN - h.t) * 4, .25, 1); line(theirs, q, end, v); dot(theirBall, q, v * .6); if (h.hit) dot(knot, end, w * .95 * (1 + .1 * Math.sin(h.all * 19))); }
  }

  /* ---------- where it is seen from ---------- */
  const sight = (p, q) => { const W = world(); let k = 1; for (let i = 2; i <= 16; i++) { tmp.lerpVectors(p, q, i / 16); if (W.solid(tmp.x, tmp.y, tmp.z) || tmp.y < W.floor(tmp.x, tmp.z, tmp.y + .4) + .15) { k = (i - 1.4) / 16; break; } } return k; };
  function free(s) { F.set(Math.sin(pl.face), 0, Math.cos(pl.face)); S.set(F.z, 0, -F.x); const c = chest(); return sight(c, c.clone().addScaledVector(S, s * 7).addScaledVector(F, 3)) + sight(c, c.clone().addScaledVector(S, s * 2).addScaledVector(F, -4)); }
  function frame(cam) {
    const h = now, tall = innerWidth < innerHeight, j = soft() ? 0 : h.st === 'gather' ? .006 + .012 * h.k : h.st === 'fire' ? h.more ? .05 : .022 : .07 * Math.max(0, 1 - h.t / .9) ** 2; let fov = 54, s = h.side, id = 0; F.set(Math.sin(pl.face), 0, Math.cos(pl.face)); S.set(F.z, 0, -F.x); const at = (f, r, y) => e.copy(pl.p).addScaledVector(F, f).addScaledVector(S, r).setY(pl.p.y + y);
    if (h.st === 'gather') {
      const u = h.t / h.long, v = i => clamp((u - STEPS[i]) / ((STEPS[i + 1] ?? 1) - STEPS[i]), 0, 1);
      if (h.n < 2) { const x = flat(v(0)); at(lerp(3.3, 2.5, x), s * lerp(1.9, 1.5, x), lerp(.5, .8, x)); to.copy(pl.p).setY(pl.p.y + 1.15); } // low in front of you, coming closer
      else if (h.n < 3) { const x = v(1); at(lerp(1.5, 1.9, x), -lerp(2.9, 2.5, x), lerp(1.3, 1.2, x)); to.copy(pl.p).setY(pl.p.y + 1.15); fov = 46; id = 1; } // the light in your hands
      else if (h.n < 4) { const x = v(2); id = 2; at(-lerp(4.6, 3.8, x), s * 1.8, .9); to.copy(pl.p).setY(pl.p.y + 1.5); if (there(h.a)) to.lerp(heart(h.a, tmp), .3); else to.addScaledVector(F, 3); fov = 58; } // from behind, and who it is for
      else { const x = flat(v(3)); id = 3; at(lerp(8, 6, x), s * lerp(3.6, 2.6, x), 1.25); to.copy(pl.p).setY(pl.p.y + 1.75); fov = 54; } // all of it, from the ground
    } else if (h.st === 'fire') {
      if (h.t < .36) { id = 4; at(-3.7 - h.t * 2, s * 1.9, 1.1); to.copy(pl.p).addScaledVector(h.d, 7).setY(pl.p.y + 1.3 + h.d.y * 7); fov = 64; }
      else if (h.t > MORE - .05 && h.t < MORE + .4) { const x = h.t - MORE; id = 5; at(-.9 + x, s * (3.3 - x * .8), 1.2); to.copy(pl.p).addScaledVector(F, .8).setY(pl.p.y + 1.25); fov = 52; } // your own face, when you put in the rest
      else { id = h.more ? 7 : 6; const l = clamp(h.a ? heart(h.a, tmp).distanceTo(pl.p) : h.len, 7, 34), R = clamp(l * .62 + 3.5, 7, 20) * (tall ? 1.5 : 1); to.copy(chest()).addScaledVector(h.d, l * .5); e.copy(to).addScaledVector(S, s * R).addScaledVector(F, -R * .25).setY(to.y + .4 + R * .1); fov = 58; }
    } else { id = 8; const u = flat(h.t / AFTER), R = lerp(14, 21, u), w = h.seat.w + h.side * u * .15; to.copy(h.end); e.set(to.x + Math.sin(w) * R, to.y + (outside() ? lerp(5, 9, u) : 3), to.z + Math.cos(w) * R); fov = 60; }
    cam.up.set(0, 1, 0); if (h.shot !== id) { h.shot = id; h.flip = h.shut = false; const k = sight(to, e); if (k < .8) { tmp.subVectors(e, to); const c = e.clone(); e.addScaledVector(S, -2 * tmp.dot(S)); const m = sight(to, e); h.flip = m > k + .1; h.shut = Math.max(k, m) < .5 && id > 5 && id < 8; e.copy(c); } } if (h.shut) { at(-4.6, s * 1.5, 2.3); to.copy(chest()).addScaledVector(h.d, 8); fov = 64; } /* no room beside it: over your shoulder */ else if (h.flip) { tmp.subVectors(e, to); e.addScaledVector(S, -2 * tmp.dot(S)); } /* from the other side, if something stands in the way on this one */ const wide = id > 5 && !h.shut; if (wide && id < 8 && sight(to, e) < .3) h.shut = true; const eye = wide ? to : chest(), k = sight(eye, e); cam.position.lerpVectors(eye, e, k); if (k < .35) cam.position.y += (1 - k) * 1.4; cam.position.x += Math.sin(h.all * 57) * j; cam.position.y += Math.sin(h.all * 69) * j; K.clears(cam.position, to, chest()); cam.lookAt(to); if (tall) fov += 12; if (Math.abs(cam.fov - fov) > .05) { cam.fov = fov; cam.updateProjectionMatrix(); }
  }
  return {
    go, can, update, stance, draw, frame, get on() { return !!now; }, get now() { return now; }, get film() { return !!now?.film; }, get seen() { return !!now?.film; }, get runs() { return runs; }, long: () => now?.long,
    // While it gathers you go straight to the blast, after it straight back to the fight.
    skip() { const h = now; if (!h) return; if (h.st === 'gather') { h.n = Math.max(h.n, 3); h.t = h.long; } else if (h.st === 'end') h.t = AFTER + 1; },
    drive(dt, v) { const h = now; if (!h) return false; v.set(0, 0, 0); if (h.st === 'fire' && pl.ground) { v.x = -h.d.x * (h.more ? 1.5 : .6); v.z = -h.d.z * (h.more ? 1.5 : .6); } return true; },
    clear() { const a = now?.a; now = null; frees(a, 'chase'); for (const l of lamps) l.g.visible = false; inner.hide(); outer.hide(); storm.hide(); }
  };
}
