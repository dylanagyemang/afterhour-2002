// The meteor stomp. Hold Jump in mid-air: you turn over at the top and come down feet first, burning, on whoever you have in your sights. The higher you
// were, the harder it lands and the wider the ground gives way. Somebody tall takes it on the head, and somebody who flies is ridden into the ground.
import * as THREE from 'three';
import { clamp, lerp } from './core.js';
import { pose } from './kata.js';
import { Flame } from './aura.js';

const V = THREE.Vector3, flat = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const HOLD = .22, LATE = .46, TWICE = .36; // seconds: how long Jump is held in the air, how long if you held on to it from the ground, and between two presses if you already fly
const RISE = .34, SPEED = 48, LONGEST = 1.5, AGAIN = 3.5, LAND = .42, REACH = 20, SLANT = 1.5; // the turn at the top, metres a second, the longest fall, seconds until the next, the landing, how far off a target may be, and how many metres to the side for each one down
const HURT = [30, 58], WIDE = [4, 7.6], TOP = 16; // what it does and how far it reaches, from a hop and from TOP metres up
export const TUCK = pose({ aL: -.7, sL: .5, eL: -1.7, aR: -.7, sR: -.5, eR: -1.7, tL: -1.75, kL: 2.1, tR: -1.6, kR: 2.1, bob: 0, lean: .55, turn: 0, nod: .3, fL: .5, fR: .5, gL: 1, gR: 1 });
export const DIVE = pose({ aL: .55, sL: .95, eL: -.45, aR: .7, sR: -1.05, eR: -.35, tL: -1.45, kL: 1.95, tR: -.06, kR: .04, bob: 0, lean: .12, turn: -.12, nod: .3, fL: .5, fR: -.5, gL: 1, gR: 1, shout: .7 });
export const DOWN = pose({ aL: -.75, sL: .15, eL: -.12, aR: .75, sR: -.95, eR: -.4, tL: -1.62, kL: 2.05, tR: -.5, kR: 1.95, bob: -.52, lean: .72, turn: .12, nod: -.5, fR: .7, gL: 1, gR: 1, shout: .3 });

export function createStomp({ me, pl, live, foes, world, off, aim, nearest, bought, focus, snd, soft, burst, pop, ring, dent, freeze, shake, damage, say, tint, front, tear, cheer, busy, add }) {
  const flame = new Flame(), heat = new Flame(); add(flame.g); add(heat.g); heat.tint('#ff5a14', '#ffe2a0'); const D = new V(), tmp = new V(), was = new V(), tail = new V(); let now = null, held = false, up = 0, air = false, tap = 0, wait = 0, fly = null, land = 0, clock = 0; // air: this press began in mid-air
  const tall = a => a.h * (a.jet ? a.d.size : 1), may = () => !now && wait <= 0 && me.stun <= 0 && me.knockT <= 0 && !me.tower && !me.lunge && !me.atk && me.dash <= 0 && !me.chase && !busy();
  // Somebody below you that you can reach at a slant.
  const under = a => a && live(a) && a.hp > 0 && a.p.y < pl.p.y + 1.5 && Math.hypot(a.p.x - pl.p.x, a.p.z - pl.p.z) < Math.min(REACH, 5 + SLANT * Math.max(1, pl.p.y - a.p.y));
  function go() {
    let a = under(aim.at) ? aim.at : null; if (!a) { const l = foes.filter(under).sort((p, q) => p.p.distanceTo(pl.p) - q.p.distanceTo(pl.p)); a = l[0] || null; }
    now = { st: 'rise', t: 0, a, top: pl.p.y, hit: new Set(), stuck: 0 }; wait = AGAIN; fly = null; me.atk = me.chase = null; me.str = ''; me.buf = me.charge = me.duck = 0; me.go++; me.safe = Math.max(me.safe, .5); const p = tmp.copy(pl.p).setY(pl.p.y + .6).clone(); ring(p, .3, 2.4, .35, tint()[0], false); burst(p, 10, tint()[1], 4, 3, .8); snd.whoosh?.(true); snd.notes?.([[180, 620, 0, RISE]], 'sine', .06); say('Meteor stomp'); return true;
  }
  function hits(from) { // everybody in the way, once
    for (const b of [...foes]) {
      if (!live(b) || now.hit.has(b) || b.hp <= 0 || b.toss) continue; const x = b.p.x - pl.p.x, z = b.p.z - pl.p.z, h = tall(b); if (Math.hypot(x, z) > b.r + .75 || pl.p.y > b.p.y + h + .3 || from < b.p.y - .3) continue; now.hit.add(b); const ground = world().floor(b.p.x, b.p.z, b.p.y + .5), high = b.p.y - ground > 1.6;
      if (high && !b.big) { damage(b, power(26, 44), pl.p, 'down', 1.2); tmp.copy(b.p).setY(b.p.y + h * .6); pop(tmp, 1.6, '#ffe2a0', .28); burst(tmp, 14, '#ffe2a0', 7, 4); snd.hit?.(.9); freeze(.05, .12); if (live(b)) b.v.y = -SPEED * .8; continue; } // down with you
      if (h > 2.2 || high) { pl.p.y = Math.max(pl.p.y, b.p.y + h * .86); return b; }
    } return null;
  }
  const drop = () => clamp((now.peak - pl.p.y) / TOP, 0, 1), power = (a, b) => lerp(a, b, drop()) * bought() * (me.lit > 0 ? 1.15 : 1);
  function crash(b) { // b: on whose head
    const u = drop(), R = lerp(...WIDE, u) * (me.lit > 0 ? 1.2 : 1), W = world(), p = b ? b.p.clone() : pl.p.clone(), c = tint(), n0 = power(...HURT); p.y = W.floor(p.x, p.z, p.y + .6); const at = pl.p.clone(), solid = Math.abs(p.y - pl.p.y) < .8 || b && b.p.y - p.y < 1; now = null; let n = 0; me.safe = Math.max(me.safe, .55); land = LAND; pl.v.set(0, 0, 0);
    if (b) { damage(b, n0 * 1.25, at, 'away', 1.2); if (live(b) && b.hp > 0) { b.st = 'hurt'; b.t = 0; b.stay = b.open = 1.5; b.sagT = .5; b.sag0 = .4; } n++; pop(at, 2.4, '#ffe2a0', .34); burst(at, 24, '#ffe2a0', 10, 6, 1.2); land = 0; pl.v.set(-D.x * 4, 6.5, -D.z * 4); pl.ground = false; me.lift = .35; }
    if (solid) {
      for (const q of [...foes]) { if (q === b || !live(q) || q.toss) continue; const l = Math.hypot(q.p.x - p.x, q.p.z - p.z) - q.r; if (l > R || Math.abs(q.p.y - p.y) > 2.6) continue; if (damage(q, n0 * lerp(1, .5, clamp(l / R, 0, 1)), p, 'away', lerp(1, 1.5, u)) !== false) n++; if (q.big && live(q)) q.open = Math.max(q.open || 0, .9); }
      dent(p, lerp(2.6, 4.8, u)); ring(p, .4, R, .5, '#ffd9a0', false); ring(p, .2, R * .7, .38, c[1], false); ring(p, .6, R * 1.35, .8, c[0], false); burst(tmp.copy(p).setY(p.y + .15), 26, '#c9c2b4', 11, 8, 1.5); burst(tmp, 14, c[1], 8, 10, 1); burst(tmp, 16, '#ff8a3c', 9, 9, 1.2); pop(tmp, lerp(1.6, 3, u), c[1], .3); front(p.clone().setY(p.y + .8), R * 2.4, c[1]); if (u > .45) tear(p.clone().setY(p.y + 1), R * 1.3, u > .8 ? 4 : 2, false); snd.boom?.(1); snd.noise?.('lowpass', 1300, 45, .8, .4);
    }
    snd.hit?.(1); freeze(lerp(.06, .11, u), .26); shake(lerp(.18, .38, u)); if (n) { me.landed = .9; focus.fill(.03 * n); me.power = Math.min(1, me.power + .05 * n); say(n > 1 ? `Meteor stomp, ${n} hit` : 'Meteor stomp'); cheer?.(n > 1 ? 3 : 2); }
  }
  function stop() { now = null; pl.v.multiplyScalar(.2); }
  return {
    get on() { return !!now; }, get now() { return now; }, get wait() { return wait; }, set wait(v) { wait = v; }, go, get lands() { return land > 0; },
    // Jump pressed in mid-air, where a tap would take off. True: hold that until it is clear whether it was one.
    later(f) { if (!may() || off() < .7) return false; fly = f; return true; },
    // on: Jump is down. dt: seconds on your own clock.
    update(dt, on) {
      clock += dt; wait -= dt; land = Math.max(0, land - dt); const high = off() > .7 && !pl.ground; if (on && !held) { up = 0; air = high; if (pl.fly) { air = clock - tap < TWICE; } tap = clock; } held = on; if (!on) { if (fly) { const f = fly; fly = null; if (!now && !pl.fly && !pl.ground) f(); } up = 0; } else up += dt;
      if (!now) { if (on && high && up > (air ? HOLD : LATE) && (air || !pl.fly) && may()) { up = -9; go(); now.peak = pl.p.y; was.copy(pl.p); } return; }
      const s = now; if (busy() || me.knockT > 0) return stop(); s.t += dt; me.buf = 0; me.atk = null; me.safe = Math.max(me.safe, .3); s.peak = Math.max(s.peak, pl.p.y);
      if (s.st === 'rise') { if (s.t >= RISE) { s.st = 'dive'; s.t = 0; D.set(0, -1, 0); was.copy(pl.p); pl.ground = false; ring(tmp.copy(pl.p).setY(pl.p.y + .9), .4, 3, .35, tint()[1], false); pop(tmp, 1.5, tint()[1], .25); snd.whoosh?.(true); snd.noise?.('bandpass', 2600, 300, .5, .35, 1.2); } return; }
      const low = off() < .35 || pl.ground, b = hits(Math.max(was.y, pl.p.y)); if (b || low) return crash(b); s.stuck = was.distanceTo(pl.p) < SPEED * dt * .12 ? s.stuck + dt : 0; was.copy(pl.p); if (s.stuck > .08 || s.t > LONGEST) return off() < 2.5 ? crash(null) : stop(); if (Math.random() < dt * (soft() ? 16 : 50)) burst(tmp.copy(pl.p).addScaledVector(D, -.4).setY(pl.p.y + .9), 1, Math.random() < .5 ? '#ff8a3c' : tint()[1], 2, 4, 1.1);
    },
    // Where it takes you. True: nothing else has a say.
    drive(dt, v) {
      if (land > LAND * .45 && !now) { v.x *= .3; v.z *= .3; return true; } const s = now; if (!s) return false; pl.ground = false; if (s.st === 'rise') { const k = 1 - Math.min(1, dt * 8); v.x *= k; v.z *= k; v.y = lerp(8.5, 0, flat(s.t / RISE)) + (pl.fly ? 0 : 15 * dt); if (s.a && live(s.a)) pl.face = Math.atan2(s.a.p.x - pl.p.x, s.a.p.z - pl.p.z); return true; }
      const a = s.a && live(s.a) ? s.a : null; if (a) { D.copy(a.p).sub(pl.p); D.y += tall(a) > 2.2 ? tall(a) * .9 : 0; const h = Math.hypot(D.x, D.z), down = Math.max(.6, -D.y), k = Math.min(1, SLANT * 1.6 * down / (h || 1)); D.set(D.x * k, -down, D.z * k).normalize(); if (h > .4) pl.face = Math.atan2(D.x, D.z); } else D.lerp(tmp.set(Math.sin(pl.face) * .3, -1, Math.cos(pl.face) * .3).normalize(), Math.min(1, dt * 9)).normalize(); v.copy(D).multiplyScalar(SPEED); return true;
    },
    stance(q) {
      if (!now && land <= 0) return false; me.flip = me.rise = 0; if (!now) { const u = flat((LAND - land) / .07), g = 1 - flat(land / (LAND * .5)); for (let i = 0; i < 26; i++) q[i] = lerp(lerp(DIVE[i], DOWN[i], u), q[i], g); return true; }
      const s = now; if (s.st === 'rise') { const u = s.t / RISE, k = Math.sin(clamp(u, 0, 1) * Math.PI); for (let i = 0; i < 26; i++) q[i] = lerp(DIVE[i], TUCK[i], Math.min(1, k * 1.5)); me.flip = flat(u) * Math.PI * 2; return true; }
      for (let i = 0; i < 26; i++) q[i] = DIVE[i]; me.flip = -Math.atan2(Math.hypot(D.x, D.z), -D.y) * .8; const w = Math.sin(clock * 47) * .03 * (soft() ? .3 : 1); q[0] += w; q[3] -= w; return true;
    },
    // Your own light close to you, and round it the heat of the fall.
    draw(dt, cam) { const s = now, dive = s?.st === 'dive', k = s ? dive ? 1.5 : .6 * s.t / RISE : 0, c = tint(); if (s) { flame.tint(c[0], c[1], c.rain); tail.copy(pl.v); } if (!s && flame.k < .02) { flame.hide(); return heat.hide(); } flame.show(dt, pl.p, 1.85, .55, k, tail, cam, soft()); heat.show(dt, tmp.copy(pl.p).setY(pl.p.y - .25), 1.9, .95, dive ? 1.7 : 0, tail, cam, soft()); },
    clear() { now = fly = null; held = false; up = land = 0; wait = 0; flame.hide(); heat.hide(); }
  };
}
