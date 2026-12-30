// Street traffic: cars keep their distance, stop at the lights and for you. js/city.js draws them.
// Each junction lets one direction go at a time, so nobody turns across the others. Lights answer to who is waiting.
import * as THREE from 'three';
import { GB, clamp, mat, rgb } from './core.js';

const P = 84, X0 = -294, Z0 = -210, NX = 8, NZ = 6, LINE = 14.6; // junctions stand 84 m apart. LINE: from the middle of one to where cars stop
const HALF = [2.15, 2.5, 5.2], SOFT = 3.6, HARD = 8, PULL = 2.8, SPACE = 1.7; // half lengths, braking, hardest braking, pulling away, room left at a standstill
const GREEN = 0, AMBER = 1, RED = 2, LAMP = ['#1aff80', '#ffa60d', '#ff1f0d'].map(rgb), HIGH = [2.59, 2.85, 3.11];
const junction = (x, z) => { const i = Math.round((x - X0) / P), j = Math.round((z - Z0) / P); return i < 0 || j < 0 || i >= NX || j >= NZ ? -1 : i * NZ + j; };

export class Traffic {
  // posts: [x, z, angle] of every signal post. It faces the cars that come towards it from across the junction.
  constructor(scene, cars, off, posts) {
    this.cars = cars; this.off = off; this.o = {}; this.was = false;
    this.lights = Array.from({ length: NX * NZ }, (_, i) => ({ way: i * 3 % 4, st: GREEN, t: i * 1.7 % 8, wait: [0, 0, 0, 0], full: 0 })); // way: 0 east, 1 south, 2 west, 3 north
    for (const c of cars) { c.dir = Math.sign(c.v); c.half = HALF[c.k]; c.cv = Math.abs(c.v); c.held = 0; c.pass = 0; c.go = -1; c.hid = off(c); }
    this.spread();
    const g = new GB(); g.box(0, -.11, 0, .22, .22, .03, [1, 1, 1], 2.2, { uv: 1 }); const geo = g.geo(); this.tint = new THREE.InstancedBufferAttribute(new Float32Array(posts.length * 3), 3); geo.setAttribute('iCol', this.tint);
    this.lens = new THREE.InstancedMesh(geo, mat({ defs: ['TINT'] }), posts.length); this.lens.frustumCulled = false; scene.add(this.lens);
    this.posts = posts.map(([x, z, a]) => { const n = [Math.sin(a), Math.cos(a)]; return { x: x + n[0] * .265, z: z + n[1] * .265, a, j: junction(x + n[0] * 13.5 - n[1] * 13.5, z + n[1] * 13.5 + n[0] * 13.5), way: Math.abs(n[0]) > .5 ? (n[0] > 0 ? 2 : 0) : n[1] > 0 ? 3 : 1, st: -1 }; }); this.show();
  }
  see(c) { const o = this.o; c.q.at(c.s, o); c.x = o.x; c.z = o.z; c.a = c.dir < 0 ? o.a + Math.PI : o.a; c.hx = Math.sin(c.a); c.hz = Math.cos(c.a); }
  over(c, d, r = 1.5) { const x = d.x - c.x, z = d.z - c.z, f = Math.abs(x * c.hx + z * c.hz), s = Math.abs(x * c.hz - z * c.hx), t = Math.abs(c.hx * d.hx + c.hz * d.hz), l = d.half * t + (1 - t); return f < c.half + l + r && s < 1.1 + d.half * (1 - t) + t; }
  settle(c, others) { // on along its route to a free place, clear of the junctions
    for (let k = 0; k < 160; k++, c.s += c.dir * 5) { this.see(c); const j = junction(c.x, c.z), i = j / NZ | 0, X = X0 + i * P, Z = Z0 + (j - i * NZ) * P; if (j >= 0 && Math.max(Math.abs(c.x - X), Math.abs(c.z - Z)) < LINE + c.half + 1) continue; if (!others.some(d => d !== c && this.over(c, d))) break; }
    c.go = -1; c.held = 0;
  }
  spread() { const set = []; for (const c of this.cars) if (!this.off(c)) { this.settle(c, set); set.push(c); } else this.see(c); }
  // pl: where you stand. gone: time runs so fast that only streaks are left
  step(dt, pl, gone) {
    const cars = this.cars; if (gone) { for (const c of cars) c.s += c.v * dt; this.was = true; return; } if (this.was) { this.was = false; this.spread(); }
    for (let n = Math.ceil(dt / .07) || 1, h = dt / n; n > 0; n--) this.move(h, pl);
  }
  move(dt, pl) {
    const on = this.on ||= []; on.length = 0; for (const c of this.cars) { const hid = this.off(c); if (hid) { c.hid = true; c.cv = 0; continue; } if (c.hid) { c.hid = false; this.settle(c, this.cars.filter(d => !d.hid)); } this.see(c); on.push(c); }
    for (const l of this.lights) { l.wait.fill(0); l.full = 0; }
    for (const c of on) { // where is the next line, and what does the light say
      const j = junction(c.x + c.hx * (P / 2 - 1), c.z + c.hz * (P / 2 - 1)), at = junction(c.x, c.z); c.line = 1e9; c.red = false;
      if (at >= 0) { const i = at / NZ | 0, r = 12.5 + c.half; if (Math.abs(c.x - X0 - i * P) < r && Math.abs(c.z - Z0 - (at - i * NZ) * P) < r) this.lights[at].full++; }
      const flat = Math.abs(c.hx) > .999 ? 0 : Math.abs(c.hz) > .999 ? 1 : -1; if (flat < 0 || j < 0) continue;
      const i = j / NZ | 0, d = (flat ? (Z0 + (j - i * NZ) * P - c.z) * c.hz : (X0 + i * P - c.x) * c.hx) - LINE - c.half, way = flat ? (c.hz > 0 ? 1 : 3) : c.hx > 0 ? 0 : 2; if (d < -.6) continue; c.line = d;
      const l = this.lights[j]; if (d < 30) l.wait[way]++; const st = l.way === way ? l.st : RED; if (st === GREEN) { c.go = -1; continue; } if (c.go === j) continue;
      if (st === AMBER && d < c.cv * c.cv / (2 * SOFT * 1.35)) { c.go = j; continue; } c.red = true; // too close to stop in time: carry on
    }
    this.change(dt);
    for (const c of on) {
      const top = Math.abs(c.v), v = c.cv; let to = top; const room = SPACE + v * .75, look = c.half + room + v * v / (2 * SOFT) + 3; if (c.red) to = Math.min(to, Math.sqrt(2 * SOFT * Math.max(0, c.line - .15)));
      let hit = null, gap = 1e9;
      if (!(c.pass > 0)) { const close = []; for (const d of on) { if (d === c) continue; const x = d.x - c.x, z = d.z - c.z, r = look + d.half; if (x * x + z * z < r * r && x * c.hx + z * c.hz > -4) close.push(d); }
        if (close.length) for (let f = c.half + .2; f < look && !hit; f += 1.4) { c.q.at(c.s + c.dir * f, this.o); for (const d of close) { const x = this.o.x - d.x, z = this.o.z - d.z; if (Math.abs(x * d.hx + z * d.hz) < d.half + .7 && Math.abs(x * d.hz - z * d.hx) < 1.8) { const e = f - c.half - .5; if (e < gap) { gap = e; hit = d; } } } } }
      if (hit) { const same = Math.max(0, c.hx * hit.hx + c.hz * hit.hz) * hit.cv, g = gap - SPACE - v * .75 * clamp(same / (v + .1), 0, 1); to = Math.min(to, g > 0 ? Math.sqrt(same * same + 2 * SOFT * g) : Math.max(0, same + g)); }
      let you = false; if (pl) { const x = pl.x - c.x, z = pl.z - c.z, f = x * c.hx + z * c.hz; if (f > 0 && f < c.half + 14 && Math.abs(x * c.hz - z * c.hx) < 1.8) { you = true; const g = f - c.half - 1.4; to = Math.min(to, Math.sqrt(2 * HARD * .7 * Math.max(0, g))); } }
      c.next = to < v ? Math.max(to, v - HARD * dt) : Math.min(to, v + PULL * dt); if (c.next < .03 && to < .2) c.next = 0;
      c.pass = Math.max(0, c.pass - dt); c.held = c.next < .1 && hit && !c.red && !you ? c.held + dt : 0; if (c.held > 20 + c.n % 7 && !(hit.red || hit.held === 0)) { c.pass = 2.5; c.held = 0; } // two that wait for each other: one slips by
    }
    for (const c of on) { c.cv = c.next; c.s += c.dir * c.cv * dt; }
  }
  change(dt) {
    for (const l of this.lights) { l.t += dt; const others = l.wait[0] + l.wait[1] + l.wait[2] + l.wait[3] - l.wait[l.way];
      if (l.st === GREEN) { if (l.t > (others ? l.wait[l.way] ? 8 : 3.5 : 15)) { l.st = AMBER; l.t = 0; } }
      else if (l.st === AMBER) { if (l.t > 1.8) { l.st = RED; l.t = 0; } }
      else if (l.t > .9 && !l.full || l.t > 14) { let k = 1; while (k < 4 && !l.wait[(l.way + k) % 4]) k++; l.way = (l.way + (k === 4 ? 1 : k)) % 4; l.st = GREEN; l.t = 0; } }
  }
  show() { // the lamp that is on, at every post
    let any = false; const m = this.lens.instanceMatrix.array; this.posts.forEach((p, i) => { const l = this.lights[p.j], st = !l || l.way !== p.way ? RED : l.st; if (st === p.st) return; p.st = st; any = true; const c = Math.cos(p.a), s = Math.sin(p.a); m.set([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, p.x, .15 + HIGH[st], p.z, 1], i * 16); this.tint.setXYZ(i, ...LAMP[st]); });
    if (any) this.lens.instanceMatrix.needsUpdate = this.tint.needsUpdate = true;
  }
}
