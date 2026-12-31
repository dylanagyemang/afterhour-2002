// A run of quick keys against somebody strong. Every key is a blow from somewhere else: you are gone, the picture cuts to where you come out, up on the
// shoulder or down at the knee, and the blow lands on the real skin. After the last key you stand off for a moment, gather yourself and go through them.
import * as THREE from 'three';
import { clamp, lerp } from './core.js';
import { BLOWS, VANISH } from './kata.js';
import { SPOTS, girth, skin, touch } from './impact.js';

const V = THREE.Vector3, REACH = .1, WIND = .34, RUSH = .1, HANG = .3, BACK = .75; // seconds: from a key to its blow, gathering for the last one, going in, how long it hangs there, back to full speed
const SLOWER = .3; // when somebody jumps in between, so that you see them come
const RUN = [['hook', .72], ['side', .42], ['elbow', .86], ['round', .62], ['cross', .5], ['knee', .7]]; // the blows and how high up somebody big they land
export function createBarrage({ me, pl, live, foes, world, films, eyes, soft, focus, snd, say, freeze, burst, pop, ring, dent, crash, damage, jolt, stand, warped, moved, clearShot, cheer, colour, cover }) {
  let now = null; const tmp = new V(), d = new V(), look = new V(), tall = a => a.h * (a.jet ? a.d.size : 1), flat = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  const room = p => { const W = world(); return !W.solid(p.x, p.y + .9, p.z) && !W.solid(p.x, p.y + .2, p.z) && !W.solid(p.x, p.y + 1.6, p.z); };
  const free = (e, q) => { const W = world(); for (let i = 0; i <= 10; i++) { tmp.lerpVectors(e, q, i / 10); if (W.solid(tmp.x, tmp.y, tmp.z)) return false; } return true; };
  const mid = (a, o) => o.copy(a.p).setY(a.p.y + Math.min(tall(a) * .55, 2.4));

  function start(a) {
    const steps = a.d.hp > 900 ? 6 : a.d.hp > 500 ? 5 : 4, mine = { a, steps, n: 0, st: 'wait', t: 0, all: 0, reach: REACH, w: Math.atan2(pl.p.x - a.p.x, pl.p.z - a.p.z), side: Math.random() < .5 ? 1 : -1, home: pl.p.clone(), base: a.p.y, k: null, hit: new V(), film: films() && !eyes(), eye: null, fov: 52, from: new V(), to: new V() };
    if (!focus.offer(1, () => { if (now === mine) last(); }, { combo: steps, low: true, real: 1.05, steps, step() { if (now === mine) blow(); else focus.drop(); }, lose() { if (now === mine) finish(); } })) return false;
    now = mine; me.quickT = 9; me.atk = me.chase = null; me.buf = me.dash = me.duck = me.charge = 0; me.str = ''; hold(1.5); if (a.ring) { a.ring.life = 0; a.ring = null; } if (now.film) seat(now.w, true); return true;
  }
  function hold(s) { const a = now.a; a.st = 'hurt'; a.t = 0; a.stay = s; a.move = ''; a.mark = a.rip = null; a.v.multiplyScalar(.2); a.open = Math.max(a.open || 0, s); a.slipped = -1; }
  // Where you stand for this blow, coming from w. Down at the floor for somebody your size, up beside the spot for somebody big.
  function place(c, high, w, o, far = 0) {
    const a = now.a, W = world(), y0 = a.big && tall(a) > 2.3 ? a.p.y + tall(a) * high : a.p.y + SPOTS[BLOWS[c.blow].spot][0] * (a.jet ? a.d.size : Math.min(1, a.h / 1.8)), v = a.beast ? touch(a, w, y0) : -1; if (v >= 0) skin(a, v, now.hit); else now.hit.set(a.p.x + Math.sin(w) * girth(a, w, 1, 1.5), y0, a.p.z + Math.cos(w) * girth(a, w, 1, 1.5));
    const f = W.floor(a.p.x, a.p.z, a.p.y + .8); o.set(a.p.x, Math.max(f, a.swat ? a.p.y : f, now.hit.y - SPOTS[BLOWS[c.blow].spot][0]), a.p.z); if (o.y - f < .35 && !a.swat) o.y = f; const r = stand(c, a, { a, v }, w, o.y) + far; o.x += Math.sin(w) * r; o.z += Math.cos(w) * r; return v;
  }
  function go(to) { const from = pl.p.clone(); warped(null, from, to); pl.p.copy(to); pl.v.set(0, 0, 0); pl.ground = false; pl.face = Math.atan2(now.a.p.x - to.x, now.a.p.z - to.z); snd.noise?.('bandpass', 3200, 700, .11, .18, 2); moved(from); }
  function blow() {
    if (now?.st === 'go') land(); const h = now; if (!h) return; const a = h.a; if (!live(a) || a.hp <= 0) return finish(true); const [name, high] = RUN[h.n % RUN.length], c = { ...VANISH.P, blow: name, left: h.n % 2 === 0, long: .42, at: .12, end: false, hits: 1 }; h.n++; const q = h.to; let v = -1, ok = false;
    for (const s of [2.2, -2.2, 1.4, -1.4, 2.9, .7, -.7, 0]) { const w = h.w + s * h.side; v = place(c, high, w, q); if (room(q) && clearShot({ p: q }, a.p)) { h.w = w; ok = true; break; } } h.side = -h.side; h.reach = REACH; const shy = h.n > 1 ? shield(h, () => h.st === 'go' ? h.t / h.reach : 0) : 0; if (shy) { h.reach = SLOWER; v = place(c, high, h.w, q, shy); if (!room(q)) v = place(c, high, h.w, q); } if (ok) go(q); else v = place(c, high, h.w, q, shy);
    me.atk = { c, a, t: 0, hit: true, n: 1, way: '', v }; h.k = me.atk; h.st = 'go'; h.t = 0; hold(1.5); if (h.film) seat(h.w); snd.whoosh?.(false);
  }
  // One of the small ones comes in between, as far as the blow is on its way.
  const shield = (h, u, end) => cover.call(h.a, { u, end, ok: () => now === h, spot(p, d) { p.copy(h.hit); d.copy(h.a.p).sub(pl.p).setY(0).normalize(); } });
  function land() {
    const h = now, a = h.a; h.st = 'wait'; h.t = 0; if (cover.on) { if (h.k) h.k.t = h.k.c.at; h.reach = REACH; cover.meet(13); me.knockT = 0; hold(1.5); return; } d.copy(a.p).sub(pl.p).setY(0).normalize(); if (h.k) h.k.t = h.k.c.at; if (h.k?.v >= 0 && a.beast?.mesh.parent) skin(a, h.k.v, h.hit); jolt(a, pl.p, h.k.c.blow, 1.2, h.k.c.left); crash.hit(h.hit, d, .85 + h.n * .08, { col: colour()[1] }); damage(a, 13, pl.p, '', 1.5); if (now !== h) return; if (live(a) && a.hp > 0) hold(1.5); pop(h.hit, .7, '#ffffff', .16); snd.hit?.(.6 + h.n * .05); freeze(0, .07); say(`Combo ${h.n}`);
    a.p.addScaledVector(d, a.big ? .1 : .2); world().push(a.p, a.r, a.h); if (!live(a) || a.hp <= 0) { focus.drop(); finish(true); }
  }
  // The last one: back, a breath, and in.
  function last() {
    focus.tidy(); if (now.st === 'go') land(); const h = now; if (!h) return; const a = h.a; if (!live(a) || a.hp <= 0) return finish(true); const c = { ...VANISH.P, blow: 'straight', left: false, long: .7, at: .2, end: true, hits: 1 }, q = h.to; h.n++; let v = -1; for (const s of [3.14, 2.4, -2.4, 1.6, -1.6, .8, -.8, 0]) { const w = h.w + s; v = place(c, .6, w, q); if (!room(q)) continue; let far = 2.6; for (; far > .6; far -= .5) { h.from.set(q.x + Math.sin(w) * far, q.y, q.z + Math.cos(w) * far); if (room(h.from) && free(tmp.copy(h.from).setY(q.y + 1).clone(), look.copy(q).setY(q.y + 1))) break; } h.w = w; if (far > 1) break; } const shy = shield(h, () => h.st === 'wind' ? h.t / WIND * .6 : h.st === 'rush' ? .6 + .4 * h.t / RUSH : 0, true); if (shy) place(c, .6, h.w, q, shy);
    go(h.from); me.atk = { c, a, t: 0, hit: true, n: 1, way: '', v }; h.k = me.atk; h.st = 'wind'; h.t = 0; hold(2); if (h.film) seat(h.w, false, true); const e = colour(); ring(pl.p, 2.2, .3, WIND, e[1], false); if (!soft()) crash.dust(pl.p, 4, { speed: 1.4, size: .7 }); snd.noise?.('lowpass', 260, 40, .5, .4);
  }
  function through() {
    const h = now, a = h.a, all = 14 + h.steps * 9; h.st = 'hang'; h.t = 0; if (cover.on) { cover.meet(all); me.knockT = 0; a.t = 0; a.stay = .5; return; } d.copy(a.p).sub(pl.p).setY(0).normalize(); if (h.k.v >= 0 && a.beast?.mesh.parent) skin(a, h.k.v, h.hit); jolt(a, pl.p, 'straight', 1.7, false); crash.hit(h.hit, d, 2.7, { col: '#ffe2a0' }); pop(h.hit, 2, '#ffe2a0', .5); burst(h.hit, 28, '#ffe2a0', 10, 6, 1.2); const f = world().floor(a.p.x, a.p.z, a.p.y + .6); if (a.p.y - f < 1) { ring(a.p, .5, 6 + a.r, .5, '#ffd9a0', false); dent(tmp.copy(a.p).setY(f).clone(), 2.2 + a.r * .5); }
    damage(a, all, pl.p, 'away', 1.7); if (now !== h) return; if (live(a) && a.hp > 0 && a.st === 'hurt') { a.t = 0; a.stay = a.open = 1.3; a.v.copy(d).multiplyScalar(12); } if (live(a)) crash.launch(mid(a, tmp).clone(), a.v, a.big ? 1.6 : 1); snd.hit?.(1); snd.boom?.(1); freeze(0, .28); say(`${h.steps}-key combo`); cheer?.(3);
  }
  function finish(cut) { const h = now; if (!h) return; now = null; focus.drop(); if (me.atk === h.k) me.atk = null; me.buf = 0; me.safe = Math.max(me.safe, .5); me.chainT = .3; pl.v.set(0, 0, 0); if (h.film) { pl.yaw = pl.face + Math.PI; pl.pitch = -.05; } if (!cut && live(h.a) && h.st !== 'hang') { h.a.t = 0; h.a.stay = .5; } }

  // A clear view from the side on which you came out, so that both of you are in it. low: for the last one, from down by your feet.
  function seat(w, first, low) {
    const h = now, a = h.a, up = innerWidth < innerHeight ? 1.5 : 1, R = (2.7 + a.r * 1.2 + tall(a) * .5) * up * (low ? 1.12 : 1), at = mid(a, look).clone(); if (soft() && h.eye && !low) return; // one steady view
    for (const k of [1, .8, .62]) for (const s of [1.15, -1.15, .85, -.85, 1.5, -1.5, .5, -.5, 2]) { const e = new V(a.p.x + Math.sin(w + s * h.side) * R * k, 0, a.p.z + Math.cos(w + s * h.side) * R * k), f = world().floor(e.x, e.z, a.p.y + 1); e.y = Math.max(f + .3, low ? a.p.y + .55 : at.y + (h.n % 2 ? .5 : -.35)); if (free(e, at) && free(e, tmp.copy(pl.p).setY(pl.p.y + 1).clone())) { h.eye = e; h.cut = 0; return; } } if (!h.eye) h.film = false;
  }
  return {
    start, get on() { return !!now; }, get seen() { return !!now?.film && !!now.eye; }, get st() { return now?.st; },
    get pace() { if (!now) return 1; if (now.st === 'wind' || now.st === 'rush') return .12; if (now.st !== 'hang') return .5; return now.t < HANG ? .05 : lerp(.08, 1, clamp((now.t - HANG) / BACK, 0, 1) ** 2); },
    // real: seconds on your own clock.
    update(real) {
      const h = now, a = h.a, r = Math.min(.05, real); h.t += r; h.all += r; h.cut = (h.cut || 0) + r; me.safe = Math.max(me.safe, .6); me.buf = 0; if (!foes.includes(a) || (!live(a) && h.st !== 'hang') || h.all > 14) { focus.drop(); return finish(true); } const k = me.atk = h.k;
      if (h.st === 'go') { k.t = k.c.at * clamp(h.t / h.reach, 0, 1); if (h.t >= h.reach) land(); }
      else if (h.st === 'wait') { if (k) k.t = k.c.at + Math.min(h.t < .07 ? 0 : (h.t - .07) * .5, k.c.long - k.c.at - .01); if (live(a) && a.st === 'hurt') a.t = 0; if (!focus.prompt && h.t > .3) finish(); }
      else if (h.st === 'wind') { k.t = k.c.at * .5 * flat(h.t / WIND); a.t = 0; if (h.t >= WIND) { h.st = 'rush'; h.t = 0; warped(null, h.from.clone(), h.to.clone()); snd.whoosh?.(true); } }
      else if (h.st === 'rush') { const u = clamp(h.t / RUSH, 0, 1); pl.p.lerpVectors(h.from, h.to, u * u); k.t = k.c.at * (.5 + .5 * u); a.t = 0; if (u >= 1) through(); }
      else if (h.st === 'hang') { k.t = k.c.at + Math.max(0, h.t - HANG) * .5; if (h.t > HANG + BACK) finish(); }
    },
    // Up in the air beside somebody big you hang there until the next key.
    skip() { if (now?.st === 'wind') { pl.p.copy(now.to); through(); } else if (now?.st === 'hang') finish(); },
    frame(cam) {
      const h = now, a = h.a, end = h.st === 'wind' || h.st === 'rush' || h.st === 'hang', u = h.st === 'hang' ? clamp(h.t / (HANG + BACK), 0, 1) : 0, near = soft() ? 0 : Math.min(h.cut, 1) * .07; mid(a, look); tmp.copy(pl.p).y += 1.05; look.lerp(tmp, end ? h.st === 'hang' ? .45 * (1 - u) : .55 : .5); cam.position.copy(h.eye).lerp(look, near); cam.up.set(0, 1, 0); cam.lookAt(look); const fov = (h.st === 'wind' ? lerp(56, 47, flat(h.t / WIND)) : h.st === 'hang' ? lerp(50, 60, flat(u)) : 52 - (soft() ? 0 : 4 * Math.exp(-h.t * 8))) + (cam.aspect < .8 ? 14 : 0); if (Math.abs(cam.fov - fov) > .05) { cam.fov = fov; cam.updateProjectionMatrix(); }
    },
    clear() { if (now) focus.drop(); now = null; }
  };
}
