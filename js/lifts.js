// The Warren's lifts. A car runs in a one-cell shaft from the lowest street to the roof, with a gate at every stop.
// The car's floor, sides and gates are ordinary colliders that move with it, so you simply walk in and stand there.
import * as THREE from 'three';
import { GB, rgb, v3 } from './core.js';

const FAST = 15, PUSH = 5, WAIT = 1.1, GONE = -1e6, HALF = 1.8, HIGH = 2.5; // top speed, acceleration, seconds between choosing and leaving
const steel = rgb('#7e8a86'), dark = rgb('#2b2f2c'), brass = rgb('#a8803c'), red = rgb('#8c3026'), plate = rgb('#5c6260');

export class Lift {
  constructor(l, { x, z, y0, F, top, walks, streets, K, S, W, U, US, UW, wideUV, panelUV, add, light, lamp, material, label = j => `Floor ${j}${j === 6 ? ' / Rust Line' : ''}`, street = 'Street' }) {
    Object.assign(this, { x, z, fx: l.dx, fz: l.dz, top, v: 0, open: 1, want: -1, timer: 0 });
    const level = j => y0 + j * F;
    // The stops, lowest first. At the roof the doors open on the other side.
    this.stops = [...streets.map(j => ({ j, name: `${-j} floors down${j === -8 ? ' / Underground' : ''}` })), { j: 0, name: street }, ...walks.filter(j => j < top).map(j => ({ j, name: label(j) })), { j: top, name: 'Roof', back: true }].map(s => ({ ...s, y: level(s.j) }));
    this.at = this.stops.findIndex(s => !s.j); this.y = this.stops[this.at].y;
    const ew = !!l.dx, place = (u, w) => [x + (ew ? l.dx * w : u), z + (ew ? u : l.dz * w)]; // u across the doors, w out through them
    const size = (a, b) => ew ? [b, a] : [a, b];
    const box = (g, u, w, y, du, h, dw, c, glow = 0) => { const [a, b] = place(u, w), [sx, sz] = size(du, dw); g.box(a, y, b, sx, h, sz, c, glow, { skip: 'B' }); };
    const solid = (u, w, y, du, h, dw) => { const [a, b] = place(u, w), [sx, sz] = size(du, dw); return { x: a, z: b, hx: sx / 2, hz: sz / 2, y0: y, y1: y + h }; };
    const keep = c => { add(c); return c; };
    const wall = (j, g) => { // one closed storey of the shaft front, seen from both sides
      const y = level(j), n = v3(l.dx, 0, l.dz), uv = panelUV(j % 3 ? 8 : 11), c = [.62, .6, .55], P = (u, yy, w) => { const [a, b] = place(u, w); return v3(a, yy, b); };
      for (const [w, s] of [[2, 1], [1.86, -1]]) g.quad(P(-2, y, w), P(2, y, w), P(2, y + F, w), P(-2, y + F, w), n.clone().multiplyScalar(s), uv, c, 0);
    };
    /* the front of the shaft */
    const lowOpen = new Set(streets.flatMap(j => [j, j + 1])); let run = null;
    const close = () => { if (run) keep(solid(0, 1.93, level(run[0]), 4, (run[1] - run[0]) * F, .14)); run = null; };
    for (let j = -8; j < top; j++) {
      if (j < 0 && !lowOpen.has(j)) { close(); continue; }
      const stop = this.stops.some(s => s.j === j); if (!stop) { wall(j, j < 0 ? UW : W); run ? run[1]++ : run = [j, j + 1]; continue; }
      close(); const g = j < 0 ? U : K, y = level(j);
      for (const s of [-1, 1]) { box(g, s * 1.6, 1.93, y, .8, F, .14, plate); keep(solid(s * 1.6, 1.93, y, .8, F, .14)); box(g, s * 1.24, 2.02, y, .1, 2.5, .1, brass); }
      box(g, 0, 1.93, y + 2.5, 2.4, .5, .14, plate); keep(solid(0, 1.93, y + 2.5, 2.4, .5, .14)); box(g, 1.62, 2.02, y + 1.1, .2, .34, .05, dark); box(g, 1.62, 2.05, y + 1.2, .09, .09, .03, [1, .6, .2], 1.2);
      const [a, b] = place(0, 2.08), sign = j < 0 ? US : S; sign.at(a, y + 2.48, b, Math.atan2(l.dx, l.dz)).quad(v3(-1.15, 0, 0), v3(1.15, 0, 0), v3(1.15, .57, 0), v3(-1.15, .57, 0), v3(0, 0, 1), wideUV(8), [1, 1, 1], 1).home();
      const [p, q] = place(0, 3.2); j < 0 ? lamp(p, y, q, 7, '#ffd890', .9) : j === 0 && light(p, q, 7, '#ffd890', .8);
    }
    close();
    /* the winding house on the roof, open at the back */
    { const y = level(top); for (const s of [-1, 1]) { box(K, s * 1.92, 0, y, .16, 3.1, 4, plate); keep(solid(s * 1.92, 0, y, .16, 3.1, 4)); box(K, s * 1.6, -1.93, y, .8, 3.1, .14, plate); keep(solid(s * 1.6, -1.93, y, .8, 3.1, .14)); }
      box(K, 0, 1.92, y, 4, 3.1, .16, plate); keep(solid(0, 1.92, y, 4, 3.1, .16)); box(K, 0, -1.93, y + 2.5, 2.4, .6, .14, plate); box(K, 0, 0, y + 3.1, 4.5, .2, 4.5, dark); keep(solid(0, 0, y + 3.1, 4.5, .2, 4.5)); box(K, .6, .3, y + 3.3, 1.6, 1, 1.4, red);
      const [a, b] = place(0, -2.06); S.at(a, y + 2.5, b, Math.atan2(-l.dx, -l.dz)).quad(v3(-1.15, 0, 0), v3(1.15, 0, 0), v3(1.15, .57, 0), v3(-1.15, .57, 0), v3(0, 0, 1), wideUV(8), [1, 1, 1], 1).home(); }

    /* the car */
    this.group = new THREE.Group(); this.car = new THREE.Group(); this.group.add(this.car); this.car.position.set(x, 0, z); this.car.rotation.y = Math.atan2(l.dx, l.dz);
    const g = new GB(), tin = rgb('#8d9a8c'), H = HALF;
    g.box(0, -.12, 0, 2 * H, .12, 2 * H, dark, 0, { skip: 'B' }).box(0, HIGH, 0, 2 * H, .1, 2 * H, tin, .12, { skip: 'B' }).box(0, HIGH - .05, 0, .9, .05, .9, [1, .88, .6], 1.25);
    for (const s of [-1, 1]) {
      g.box(s * (H - .04), 0, 0, .06, 1, 2 * H, tin, .16).box(s * (H - .04), 1, 0, .08, .06, 2 * H, brass, .2);
      for (let i = 0; i < 9; i++) g.box(s * (H - .04), 1, -H + .2 + i * .4, .03, HIGH - 1, .03, steel, .12);
      for (const e of [-1, 1]) g.box(s * 1.5, 0, e * (H - .04), .6, HIGH, .06, tin, .16);
    }
    g.box(-1.3, .95, H - .1, .3, .75, .06, brass, .25); for (let i = 0; i < 8; i++) g.box(-1.37 + (i % 2) * .14, 1.04 + (i >> 1) * .16, H - .14, .07, .07, .03, [1, .75, .35], i % 3 ? .5 : 1.2);
    this.car.add(g.mesh(material));
    const fold = new GB(); for (let i = 0; i < 9; i++) fold.box(.12 + i * .28, 0, 0, .035, 2.4, .035, steel, .14); for (const y of [.1, 1.2, 2.3]) fold.box(1.2, y, 0, 2.4, .04, .03, brass, .14);
    const leaf = fold.mesh(material); this.front = leaf; this.back = leaf.clone();
    this.front.position.set(-1.2, 0, H - .06); this.back.position.set(-1.2, 0, -H + .06); this.car.add(this.front, this.back);
    const rope = new GB(); for (const s of [-.2, .2]) rope.box(s, 0, 0, .04, 1, .04, dark); this.rope = rope.mesh(material); this.rope.position.y = HIGH + .1; this.car.add(this.rope);
    // Landing gates: one folded leaf per stop.
    this.gates = this.stops.map(s => { const m = leaf.clone(), b = 0; m.position.set(0, s.y, b); m.rotation.y = this.car.rotation.y; this.group.add(m); return { m, c: keep(solid(0, s.back ? -1.93 : 1.93, s.y, 2.4, 2.5, .14)), y0: s.y, y1: s.y + 2.5 }; });
    if (ew) this.gates.forEach((q, i) => { const s = this.stops[i]; q.m.position.z = z + 1.2 * Math.sign(l.dx); q.m.position.x = x + l.dx * (s.back ? -1.98 : 1.98); });
    else this.gates.forEach((q, i) => { const s = this.stops[i]; q.m.position.x = x - 1.2 * Math.sign(l.dz); q.m.position.z = z + l.dz * (s.back ? -1.98 : 1.98); });
    // What you bump into in the car, as offsets from its floor.
    this.parts = [[solid(0, 0, 0, 2 * H + .2, .25, 2 * H + .2), -.25, 0], [solid(0, 0, 0, 2 * H, .12, 2 * H), HIGH, HIGH + .12], ...[-1, 1].map(s => [solid(s * (H + .06), 0, 0, .16, 1, 2 * H), 0, HIGH]), [solid(0, H + .02, 0, 2 * H, 1, .1), 0, HIGH, 'front'], [solid(0, -H - .02, 0, 2 * H, 1, .1), 0, HIGH, 'back']];
    for (const [c] of this.parts) { c.y0 = 0; c.y1 = 1; keep(c); }
    this.place();
  }
  get stop() { return this.stops[this.at]; }
  get moving() { return this.at < 0; }
  // Inside the car, or on the landing in front of a stop.
  holds(p) { return Math.abs(p.x - this.x) < 1.75 && Math.abs(p.z - this.z) < 1.75 && p.y > this.y - .6 && p.y < this.y + 2.6; }
  landing(p) {
    const dx = p.x - this.x, dz = p.z - this.z, w = dx * this.fx + dz * this.fz, u = Math.abs(dx * this.fz - dz * this.fx);
    return u > 1.8 ? -1 : this.stops.findIndex(s => Math.abs(p.y - s.y) < 1.2 && (s.back ? -w : w) > 1.7 && (s.back ? -w : w) < 4.6);
  }
  send(i) { if (i < 0 || i === this.at) { this.want = -1; return; } this.want = i; this.timer = this.busy ? WAIT : .15; }
  // E inside the car: the next stop up from the one already chosen. Past the roof it starts again at the bottom.
  press() { const n = this.stops.length, from = this.want >= 0 ? this.want : this.at < 0 ? this.to : this.at; let i = (from + 1) % n; if (i === this.at) i = (i + 1) % n; this.want = i; this.timer = WAIT; return this.stops[i]; }
  place() {
    const s = this.at >= 0 ? this.stops[this.at] : null, free = this.open > .6;
    for (const [c, a, b, side] of this.parts) { const off = side && free && s && (side === 'back') === !!s.back; c.y0 = off ? GONE : this.y + a; c.y1 = off ? GONE : this.y + b; }
    this.gates.forEach((g, i) => { const here = i === this.at, k = here ? this.open : 0; g.c.y0 = here && free ? GONE : g.y0; g.c.y1 = here && free ? GONE : g.y1; g.m.scale.x = 1 - .88 * k; });
    this.front.scale.x = 1 - .88 * (s && !s.back ? this.open : 0); this.back.scale.x = 1 - .88 * (s?.back ? this.open : 0);
    this.car.position.y = this.y; this.rope.scale.y = Math.max(.1, this.stops.at(-1).y + 3 - this.y - HIGH);
  }
  // Moves the car, and p (the player) with it. Returns 'arrive' on the frame it stops.
  update(dt, p) {
    const riding = p && this.holds(p); this.busy = riding; let out = null;
    if (this.at >= 0) {
      const leaving = this.want >= 0 && (this.timer -= dt) <= 0, dx = p ? p.x - this.x : 9, dz = p ? p.z - this.z : 9;
      const doorway = p && Math.abs(p.y - this.y) < 2 && Math.max(Math.abs(dx), Math.abs(dz)) < 2.4 && Math.max(Math.abs(dx), Math.abs(dz)) > 1.4 && this.open > .6; // never shut on anyone
      this.open += ((leaving && !doorway ? 0 : 1) - this.open) * (1 - Math.exp(-dt * 7));
      if (leaving && this.open < .04) { this.to = this.want; this.want = -1; this.at = -1; this.v = 0; this.open = 0; }
    } else {
      const goal = this.stops[this.to].y, left = goal - this.y, dir = Math.sign(left);
      this.v = Math.min(FAST, this.v + PUSH * dt, Math.sqrt(2 * PUSH * Math.abs(left)) + .25);
      const step = Math.min(Math.abs(left), this.v * dt) * dir; this.y += step; if (riding) p.y += step;
      if (Math.abs(goal - this.y) < .004) { if (riding) p.y += goal - this.y; this.y = goal; this.at = this.to; this.v = 0; out = 'arrive'; }
    }
    this.place(); return out;
  }
}
