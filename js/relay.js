// Whoever you finish does not hang about for more blows. If somebody else is near, you take what is left of them and throw it at the next one, and your
// eyes go there with it. Somebody big, or in the air, is sent off by the last blow itself.
import * as THREE from 'three';
import { clamp } from './core.js';

const V = THREE.Vector3, FAR = 15, WAIT = .1, SPEED = 26, HURT = 20; // how far off the next one may be, seconds from the last blow until you have hold of them, metres a second, what it does
export function createRelay({ me, pl, live, foes, world, aim, grapple, snd, burst, pop, ring, damage, say, freeze, clearShot, off }) {
  const tmp = new V(), d = new V(), tall = a => a.h * (a.jet ? a.d.size : 1), good = b => foes.includes(b) && !b.far && live(b) && b.hp > 0 && !b.toss && b.st !== 'led';
  // The nearest one, rather ahead of you than behind.
  function next(a) { let o = null, s = 1e9; for (const b of foes) { if (b === a || !good(b) || b.st === 'fly') continue; const l = b.p.distanceTo(a.p); if (l > FAR || Math.abs(b.p.y - a.p.y) > 9 || !clearShot(a, b.p)) continue; const w = Math.atan2(b.p.x - pl.p.x, b.p.z - pl.p.z) - pl.face, k = l + 2.5 * (1 - Math.cos(w)); if (k < s) { s = k; o = b; } } return o; }
  // The blow that finished them has just landed. True: they are on their way to somebody else, or will be in a moment.
  function done(a) {
    if (a.toss || a.d.fixed || a.kind === 'colossus' || a.kind === 'brood' || a.grip || a.st === 'led') return false; const b = next(a); if (!b) return false;
    const by = !a.big && !a.swat && !a.air && !me.atk?.leap && !pl.fly && off() < .8 && a.p.distanceTo(pl.p) < a.r + 2.4; a.toss = { st: 'wait', b, t: 0, hands: by }; a.st = 'hurt'; a.t = 0; a.stay = 9; a.move = ''; a.mark = a.rip = a.beam = null; a.v.multiplyScalar(.2); a.bar.visible = false; if (a.ring) { a.ring.life = 0; a.ring = null; } me.chase = null; aim.set(b, aim.picked); return true;
  }
  function launch(a) {
    const o = a.toss; if (!o) return; if (!good(o.b)) o.b = next(a); a.lead = a.grip = null; a.st = 'fly'; a.t = 0; a.air = true; a.thrown = false; a.float = 0; o.st = 'fly'; o.t = 0; if (o.b) d.copy(o.b.p).sub(a.p); else d.set(Math.sin(pl.face), 0, Math.cos(pl.face)).multiplyScalar(6); o.T = clamp(d.length() / SPEED, .14, .6); a.v.set(d.x / o.T, d.y / o.T + 12 * o.T, d.z / o.T); (a.push ||= new V()).copy(d).setY(0).normalize(); snd.whoosh?.(true); ring(a.p, .3, a.r + 2, .32, '#ffd9a0', false); say('Into the next one');
  }
  function lands(a, b) {
    const p = tmp.copy(a.p).lerp(b.p, .6).clone(); p.y = b.p.y + Math.min(tall(b) * .6, 1.6); a.toss = null; a.hitBy = b; b.hitBy = a; const from = a.p.clone().addScaledVector(d.copy(a.v).setY(0).normalize(), -1.2); damage(b, HURT * (a.big ? 1.8 : 1), from, b.big ? '' : 'away', a.big ? 1 : .55); if (b.big && live(b) && b.hp > 0 && !b.nova && !b.rise && !b.beam) { b.st = 'hurt'; b.t = 0; b.stay = b.open = .8; } pop(p, 1.5, '#ffe2a0', .28); burst(p, 18, '#ffe2a0', 8, 5); snd.hit?.(1); snd.boom?.(.5); freeze(.05, .14); a.v.multiplyScalar(-.12).setY(3.5); a.thrown = false; if (good(b) && b.st === 'fly' && !me.atk) me.chase = { a: b, n: 0, t: .9 };
  }
  return {
    done, next,
    // One of them on the way. Nothing else moves them meanwhile.
    run(a, dt) {
      const o = a.toss, W = world(); o.t += dt; if (o.st === 'wait') { a.v.multiplyScalar(1 - Math.min(1, dt * 6)); if (a.air && !a.swat) a.v.y = 0; if (o.t < (o.hands ? WAIT : .05)) return; if (o.hands && good(o.b) && grapple.fling(a, Math.atan2(o.b.p.x - pl.p.x, o.b.p.z - pl.p.z), () => launch(a))) { o.st = 'held'; return; } return launch(a); }
      if (o.st === 'held') return launch(a); // your hands were needed for something else
      const b = good(o.b) ? o.b : null, left = o.T - o.t; if (b && left > .03) { a.v.x = (b.p.x - a.p.x) / left; a.v.z = (b.p.z - a.p.z) / left; const l = Math.hypot(a.v.x, a.v.z); if (l > SPEED * 1.4) { a.v.x *= SPEED * 1.4 / l; a.v.z *= SPEED * 1.4 / l; } } a.v.y -= 24 * dt; const n = Math.ceil(a.v.length() * dt / .4) || 1;
      for (let i = 0; i < n; i++) { a.p.addScaledVector(a.v, dt / n); const x = a.p.x, z = a.p.z; W.push(a.p, a.r, a.h); const f = W.floor(a.p.x, a.p.z, a.p.y + .5); if (a.p.y < f) { a.p.y = f; a.v.y = Math.max(0, a.v.y); } if (b && Math.hypot(b.p.x - a.p.x, b.p.z - a.p.z) < a.r + b.r + .35 && a.p.y < b.p.y + tall(b) + .4 && a.p.y + tall(a) > b.p.y - .4) return lands(a, b); if (Math.hypot(a.p.x - x, a.p.z - z) > .05) { a.toss = null; a.v.multiplyScalar(-.15); snd.boom?.(.4); burst(tmp.copy(a.p).setY(a.p.y + .8), 10, '#c9c2b4', 5, 4); return; } }
      if (o.t > o.T + .3) a.toss = null;
    }
  };
}
