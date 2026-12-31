// Fighting something bigger than you. You do not stand at its feet and punch its shins: every blow leaps to where it hurts, on the knee, the
// chest, the jaw, and at full power the last one of a string comes down on its head from above. The strings are GIANT in js/kata.js. The great ones are seen
// from down by its feet, looking up, with the world almost standing still as they land. So is your own defeat.
import * as THREE from 'three';
import { clamp, lerp } from './core.js';
import { BLOWS, FLOOR, GIANT, limb } from './kata.js';
import { girth, skin, touch } from './impact.js';

const V = THREE.Vector3, UP = new V(0, 1, 0), HOLD = .34, BACK = .6, REST = 8; // seconds: how long it hangs as it lands, and back to full speed. REST: between two of these shots
const PACE = { street: [1, 1], cyclone: [.95, .95], flurry: [.78, .74], titan: [1.28, 1.35], mind: [1.05, .95] }; // how long and how hard, by style
const tall = a => a.h * (a.jet ? a.d.size : 1);
export const isGiant = a => a.big || a.kind === 'soldier';

// real: seconds since the last picture, however slow the world is. off: how high you are.
export function createGiant({ me, pl, live, foes, world, films, real, snd, soft, burst, pop, ring, dent, freeze, damage, off, spotted, crash, warped, moved }) {
  let film = null, rest = 0, low = 0; const tmp = new V(), look = new V(), at = new V(), side = new V();
  const fits = a => !!a && live(a) && a.hp > 0 && isGiant(a) && (a.swat ? true : !a.air) && a.st !== 'fly';
  const solid = p => { const W = world(); return W.solid(p.x, p.y + .25, p.z) || W.solid(p.x, p.y + 1, p.z) || W.solid(p.x, p.y + 1.65, p.z); };
  const clear = (a, b) => { const W = world(); for (let i = 0; i <= 12; i++) { tmp.lerpVectors(a, b, i / 12); if (W.solid(tmp.x, tmp.y, tmp.z)) return false; } return true; };
  // The blow for this string, quicker or slower with your style.
  function blow(str) { const c = !(me.lit > 0) && FLOOR[str] || GIANT[str], [l, h] = PACE[me.style.id] || PACE.street; return { ...c, long: c.long * l, at: c.at * l, hurt: c.hurt * h }; }
  // Where the hand or the foot is as it lands, seen from the feet: ahead and up, with a somersault in it.
  function tip(c) { const h = BLOWS[c.blow][c.left ? 'L' : 'R'][1], id = BLOWS[c.blow].limb, f = h.flip || 0; limb(h, c.left ? id[0] + 'L' : id, at); const cs = Math.cos(h.spin), sn = Math.sin(h.spin), z = at.z * cs - at.x * sn, y = at.y - .95; return { z: Math.max(.2, y * Math.sin(f) + z * Math.cos(f) - .05), y: .95 + y * Math.cos(f) - z * Math.sin(f) + (h.up || 0) * .4 }; }
  // Where you have to be for it. w: from which side. A monster is hit on its own skin (js/impact.js), somebody big where people are.
  const find = (l, w) => { const { a, c } = l; l.v = touch(a, w, a.p.y + tall(a) * c.high, c.high > .84, c.over > 0); };
  function spot(l, w, o) { const { a, c } = l; if (l.v >= 0 && a.beast?.mesh.parent) skin(a, l.v, l.hit); else spotted(a, c.over ? 'head' : c.high > .72 ? 'chin' : c.high > .55 ? 'body' : 'belly', w, l.hit); if (c.over && !(l.v >= 0)) l.hit.y += .1 * a.d.size; { const z = l.tip.z + (l.shy || 0); o.set(l.hit.x + Math.sin(w) * z, l.hit.y - l.tip.y, l.hit.z + Math.cos(w) * z); }
    const x = o.x - a.p.x, z = o.z - a.p.z, r = x * Math.sin(w) + z * Math.cos(w), lo = o.y - a.p.y, g = girth(a, w, lo + .1, lo + 1.85) + .26; if (g > r) { const k = Math.min(g - r, 1.6); o.x += Math.sin(w) * k; o.z += Math.cos(w) * k; } return o; } // never inside it, however round it is
  // Sets off on it. k: the blow under way. False if there is no room up there: then it has to be an ordinary one.
  // shy: somebody is about to jump in between, so stay that much further off.
  function leap(k) {
    const { a, c } = k, W = world(), w0 = Math.atan2(pl.p.x - a.p.x, pl.p.z - a.p.z), l = { a, c, tip: tip(c), hit: new V(), from: pl.p.clone(), w0, r0: Math.hypot(pl.p.x - a.p.x, pl.p.z - a.p.z), to: new V(), over: 0, w: w0, out: 0, v: -1 }, turns = [c.side, -c.side, 0, .5, -.5, 1, -1];
    let ok = false; for (const s of turns) { l.w = w0 + s; find(l, l.w); for (const over of c.over ? [c.over, c.over * .5, .35] : [0]) { l.over = over; spot(l, l.w, l.to); l.to.y = Math.max(l.to.y, W.floor(l.to.x, l.to.z, a.p.y + .8)); const mid = tmp.copy(l.to).lerp(l.from, .3).setY(l.to.y + over).clone(); if (!solid(l.to) && !solid(mid) && clear(mid.setY(mid.y + 1), side.copy(l.from).setY(l.from.y + 1).clone())) { ok = true; break; } } if (ok) break; }
    if (!ok) return false; k.leap = l; pl.ground = false; me.safe = Math.max(me.safe, .12); if (c.end && films() && rest <= 0) { blink(l); shoot(k); } if (off() < .8) { burst(tmp.copy(pl.p).setY(pl.p.y + .1), 8, '#c9c2b4', 4, 3); if (c.over > 1) ring(pl.p, .3, 2, .3, '#ffd9a0', false); } return true;
  }
  // The great ones begin somewhere else: you are gone, come out up beside it, and go in from there.
  function blink(l) { const { a } = l; for (const s of [.9, -.9, .5, -.5, 0]) for (const r of [2.7, 1.9]) { const w = l.w + s, R = Math.hypot(l.to.x - a.p.x, l.to.z - a.p.z) + r, q = new V(a.p.x + Math.sin(w) * R, l.to.y + (l.over ? l.over * .6 : .5), a.p.z + Math.cos(w) * R); if (solid(q) || !clear(q.clone().setY(q.y + 1), side.copy(l.to).setY(l.to.y + 1).clone())) continue; const was = pl.p.clone(); warped(null, was, q); pl.p.copy(q); l.from.copy(q); l.w0 = w; l.r0 = R; moved(was); snd.noise?.('bandpass', 3200, 700, .13, .2, 2); return; } }
  // Somewhere on the ground near its feet with a clear view up to where the blow lands.
  function seat(a, mid, from, R) {
    const W = world(), w = Math.atan2(from.x - mid.x, from.z - mid.z), s = Math.random() < .5 ? 1 : -1; for (const r of [R, R * .75, R * .55]) for (const t of [.85, 1.2, .55, 1.55, 2, 2.4]) for (const m of [s, -s]) { const e = new V(mid.x + Math.sin(w + t * m) * r, 0, mid.z + Math.cos(w + t * m) * r), g = W.floor(e.x, e.z, a.y + 1); e.y = Math.max(g + .24, a.y - (pl.fly ? 4 + R * .4 : 3)); if (e.y > mid.y - .5 && mid.y - a.y > 1.4) continue; if (clear(e, mid) && !W.solid(e.x, e.y + .3, e.z)) return e; } return null;
  }
  function shoot(k) { const l = k.leap, h = tall(l.a), eye = seat(l.a.p, l.hit, l.from, 2.1 + l.a.r + h * .42); if (!eye) return; film = { kind: 'blow', k, eye, t: 0, hit: -1, mid: l.hit.clone() }; rest = REST; if (soft()) return; snd.noise?.('lowpass', 240, 45, .9, .35); }
  // You are beaten: the last thing anyone sees, from the ground beside you.
  function beaten() { if (!films()) return; const mid = pl.p.clone(); mid.y += .8; const from = tmp.set(pl.p.x + Math.sin(pl.face), 0, pl.p.z + Math.cos(pl.face)).clone(), eye = seat(pl.p, mid, from, 2.9); if (!eye) return; eye.y = Math.max(eye.y, pl.p.y + .2); film = { kind: 'down', eye, t: 0, hit: -1, mid }; }
  // It has landed.
  function land(k, got, done) {
    const l = k.leap, { a, c } = l; if (film?.k === k && film.hit < 0) film.hit = film.t; if (!got || !done) return; if (c.over && live(a)) { a.sagT = .5; a.sag0 = .34; }
    side.copy(l.hit).sub(pl.p).setY(c.over ? -2 : 0).normalize(); if (!c.end) return crash.hit(l.hit, side, .9, { ground: false }); crash.hit(l.hit, side, film?.k === k ? 2.6 : 2); if (!c.over) crash.land(a.p, .7); if (c.quake) crash.land(a.p, 1.7); pop(l.hit, 1.7, '#ffe2a0', film?.k === k ? .5 : .26); burst(l.hit, 22, '#ffe2a0', 9, 5, 1.2); snd.boom?.(.9); if (c.quake) { const p = a.p.clone(); dent(p, film?.k === k ? 1.5 : 2.4 + a.r); ring(p, .6, c.quake + a.r, .45, '#ffd9a0', false); burst(p, 20, '#c9c2b4', 10, 5, 1.5); for (const b of [...foes]) if (b !== a && live(b) && b.st !== 'fly' && b.p.distanceTo(p) < c.quake + a.r) damage(b, 10, p, b.big ? '' : 'away', .8); }
  }
  const stop = () => { const f = film; film = null; if (f?.k) { pl.yaw = pl.face + Math.PI; pl.pitch = .08; } };
  return {
    fits, blow, leap, land, beaten, get film() { return film; }, get low() { return low; },
    get pace() { if (!film) return 1; const f = film; if (f.kind === 'down') return f.t < .55 ? .3 : lerp(.3, 1, clamp((f.t - .55) / .8, 0, 1)); if (f.hit < 0) return .42; const t = f.t - f.hit - HOLD; return t < 0 ? .045 : lerp(.06, 1, clamp(t / BACK, 0, 1) ** 2); },
    // Once a picture, also while a blow holds everything still.
    tick(dt) { const r = Math.min(.05, real()); rest -= r; const up = me.atk?.leap && !film ? 1 : 0; low += (up - low) * (1 - Math.exp(-r * (up ? 6 : 2.2))); if (!film) return; film.t += r; if (film.k) { me.safe = Math.max(me.safe, .35); me.buf = 0; if (me.atk !== film.k && film.hit < 0 || film.hit >= 0 && film.t > film.hit + HOLD + BACK * .8 || film.t > 3.5) stop(); } },
    // Along the way: up, over the top and down on it, or straight in. Then off it again.
    carry(k, dt) {
      const l = k.leap, { a, c } = l; if (live(a) && k.t < c.at * 1.05) { spot(l, l.w, l.to); l.to.y = Math.max(l.to.y, world().floor(l.to.x, l.to.z, a.p.y + .8)); }
      const u = clamp(k.t / c.at, 0, 1), at1 = Math.atan2(l.to.x - a.p.x, l.to.z - a.p.z), dw = Math.atan2(Math.sin(at1 - l.w0), Math.cos(at1 - l.w0)), turn = u * u * (3 - 2 * u), r1 = Math.hypot(l.to.x - a.p.x, l.to.z - a.p.z), w = l.w0 + dw * turn, r = lerp(l.r0, r1, l.over ? 1 - (1 - u) ** 2 : u * u * (.4 + .6 * u)), p = pl.p; let y;
      if (l.over) y = u < .62 ? lerp(l.from.y, l.to.y + l.over, 1 - (1 - u / .62) ** 2) : lerp(l.to.y + l.over, l.to.y, ((u - .62) / .38) ** 2); else y = lerp(l.from.y, l.to.y, 1 - (1 - u) ** 2);
      if (k.t <= c.at) p.set(a.p.x + Math.sin(w) * r, y, a.p.z + Math.cos(w) * r); else { const s = clamp((k.t - c.at) / Math.max(.05, c.long - c.at), 0, 1), b = (c.hits > 1 ? .1 : c.end ? .9 : .75) * s * (2 - s), q = tmp.set(l.to.x + Math.sin(l.w) * b, l.to.y + (c.end ? .55 * Math.sin(s * Math.PI * .5) : c.hits > 1 ? .1 * s : .2 * Math.sin(s * Math.PI) - .1 * s), l.to.z + Math.cos(l.w) * b);
        // It doubles over towards you: you give way as fast as it comes.
        if (a.beast?.mesh.parent) { const lo = q.y - a.p.y, R = (q.x - a.p.x) * Math.sin(l.w) + (q.z - a.p.z) * Math.cos(l.w), need = girth(a, l.w, lo + .1, lo + 1.85) + .24 - R; l.give = Math.max(l.give || 0, Math.min(need, (l.give || 0) + Math.min(.05, real()) * 14)); q.x += Math.sin(l.w) * l.give; q.z += Math.cos(l.w) * l.give; } if (!solid(q)) p.copy(q); }
      pl.v.set(0, 0, 0); pl.ground = false; pl.face = Math.atan2(a.p.x - p.x, a.p.z - p.z);
    },
    // The string is over: off its head and away.
    off(k) { const w = k.leap.w; if (k.c.end) { pl.v.set(Math.sin(w) * 5, pl.fly ? 1 : 4.2, Math.cos(w) * 5); me.lift = .3; } },
    skip() { if (film?.kind === 'down') me.ko = 0; stop(); }, clear() { film = null; rest = 0; low = 0; },
    frame(cam) {
      const f = film, wide = cam.aspect < .8 ? 14 : 0; let fov; if (f.kind === 'down') { const u = clamp(f.t / 2.6, 0, 1); cam.position.copy(f.eye).lerp(tmp.copy(f.mid).setY(f.eye.y), .14 * u); look.set(pl.p.x, pl.p.y + lerp(1.15, .4, clamp((f.t - .8) / 1.4, 0, 1)), pl.p.z); fov = 50; }
      else { const a = f.k.leap.a, u = f.hit < 0 ? 0 : clamp((f.t - f.hit) / (HOLD + BACK), 0, 1); cam.position.copy(f.eye); tmp.copy(pl.p).y += .9; look.copy(f.k.leap.hit).lerp(tmp, f.hit < 0 ? .55 : .35); look.y -= u * tall(a) * .1; const jolt = f.hit >= 0 && !soft() ? Math.exp(-(f.t - f.hit) * 9) * .05 : 0; cam.position.y += jolt * Math.sin(f.t * 70); fov = soft() ? 60 : lerp(66, 55, clamp(f.t / Math.max(.3, f.hit < 0 ? 1 : f.hit), 0, 1)) + u * 6; }
      cam.up.copy(UP); cam.lookAt(look); fov += wide; if (Math.abs(cam.fov - fov) > .05) { cam.fov = fov; cam.updateProjectionMatrix(); }
    }
  };
}
