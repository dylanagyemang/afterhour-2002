// What the police call when you are too fast for them: motorcycles that ride the streets and lift off when you do, flying patrol cars that
// hold you in a beam, and cyber cops, who run and fly nearly as fast as anybody can. Run from a cyber cop in one straight line for a few blocks
// and it may go mach. js/heat.js says who comes, what they know and where they want to go. This is how they get there and what they look like.
import * as THREE from 'three';
import { gear } from './shop.js';
import { clamp, mat } from './core.js';
import { Flame, Wake } from './aura.js';
import { Jet, flyPose, stride } from './jets.js';
import { figure } from './people.js';
import { cyberKit, policeBike, policeCar } from './vehicles.js';

const V = THREE.Vector3, tmp = new V(), way = new V(), best = new V(), side = new V();
// wide: room it needs, turn: radians a second at speed, pull: metres a second gained every second, top: against the best your pack can do. Your fastest sprint is .9 of that.
export const RIGS = { bike: { wide: .55, turn: 2.5, pull: 34, top: .9 }, car: { wide: 1.35, turn: 1.8, pull: 28, top: .9 }, cyber: { wide: .4, turn: 5, pull: 70, top: .95 } };
export const BLOCKS = 150; // metres in one line before a cyber cop thinks of going mach
const WIND = .7, TRY = .45;

const skin = mat({ side: THREE.DoubleSide }); let cloth = null, armour = null;
const rider = () => cloth ||= figure({ head: 'modular', top: 'suit', bot: 'cargo', visor: true, pack: false, ink: { top: '#16264e', bot: '#0d1424', shoe: '#0a0c12', trim: '#f0f6fa', glass: '#ffc65a', skin: '#8a5a3c', hair: '#15110f' } });
const cyborg = () => armour ||= figure({ head: 'lacquer', top: 'plate', bot: 'boot', extra: ['guard', 'rig'], visor: true, pack: false, tall: 1.09, ink: { top: '#5b6b80', bot: '#10151f', shoe: '#0a0c12', trim: '#1b56d8', glass: '#ff3a4a', skin: '#8a5a3c', hair: '#15110f' } });
const turnTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

// The line you have been fleeing along.
export class Straight {
  constructor() { this.d = 0; this.dir = new V(); this.was = null; }
  add(p, dt) { // says true each time you have gone far enough for somebody to try
    if (!this.was || dt <= 0) { this.was = p.clone(); return false; } way.copy(p).sub(this.was).setY(0); this.was.copy(p); const d = way.length(), sp = d / dt; if (sp > 260) { this.d = 0; return false; } if (sp < 13) { this.d = Math.max(0, this.d - 60 * dt); return false; }
    way.divideScalar(d); if (this.d <= 0 || way.dot(this.dir) < .93) { this.d = .01; this.dir.copy(way); return false; } this.dir.lerp(way, Math.min(1, dt)).normalize(); this.d += d; if (this.d < BLOCKS) return false; this.d -= 70; return true;
  }
  clear() { this.d = 0; this.was = null; }
}

export class Rig {
  constructor(u) { this.u = u; Object.assign(this, RIGS[u.kind]); this.lift = 0; this.bank = 0; this.pitch = 0; this.keep = 0; this.dash = null; this.on = false; this.wheel = 0; this.flat = 0; }
  // Made the first time one is called.
  make(scene) {
    const u = this.u; if (this.on) return; this.on = true;
    if (u.kind !== 'cyber') { u.m = u.kind === 'car' ? policeCar(skin) : policeBike(skin); scene.add(u.m); }
    if (u.kind !== 'car') { u.jet = new Jet(40 + u.n); u.jet.wear(u.kind === 'bike' ? rider() : cyborg()); u.jet.lend(); if (u.kind === 'cyber') u.jet.mesh.add(cyberKit(skin)); }
    if (u.kind === 'cyber') { this.flame = new Flame(); this.flame.tint('#1f5cff', '#d6ecff'); this.wake = new Wake(); this.wake.tint('#1f5cff', '#d6ecff'); }
  }
  hide() { this.dash = null; this.flame?.hide(); this.wake?.cut(); }
  start() { this.lift = this.bank = this.pitch = this.keep = 0; this.hide(); }
  // How fast it comes: flat out from afar, and only a little faster than you when it is close, so that you can still throw it off.
  quick(far, mine, tight) { const top = tight ? 19 : gear.top * this.top; return clamp(Math.max(mine + 5 + (far - 7) * .9, 13), 0, top); }
  // Where it wants to be: a car above and behind you, a motorcycle beside you, a cyber cop on you.
  aim(o, pl, far, clock) { const u = this.u; o.copy(pl.p).addScaledVector(pl.v, Math.min(.45, far / 60)); if (u.kind === 'car') { const a = clock * .35 + u.n * 3.1; o.x += Math.sin(a) * 4; o.z += Math.cos(a) * 4; o.y += 5; } else if (far > 5) { const s = (u.n ? 1 : -1) * Math.min(3, far * .1), l = far || 1; o.x += (pl.p.z - u.p.z) / l * s; o.z -= (pl.p.x - u.p.x) / l * s; } return o; }
  // Keeps clear of the others.
  part(W, units, dt) { const u = this.u; for (const o of units) if (o !== u && o.on && o.rig && !this.dash) { const r = this.wide + o.rig.wide + 1.1; side.copy(u.p).sub(o.p); const d = side.length(); if (d >= r) continue; if (d < .05) side.set(u.n ? 1 : -1, 0, .3).normalize(); else side.divideScalar(d); tmp.copy(u.p).addScaledVector(side.setY(u.fly ? side.y : 0), Math.min(r - d, 6 * dt)); if (this.open(W, tmp)) u.p.copy(tmp); } }
  open(W, p) { const r = this.wide, y = p.y + .75; return !W.solid(p.x, y, p.z) && !W.solid(p.x + r, y, p.z) && !W.solid(p.x - r, y, p.z) && !W.solid(p.x, y, p.z + r) && !W.solid(p.x, y, p.z - r) && !W.solid(p.x, p.y + 1.6, p.z); }
  clear(W, d, L) { const u = this.u, r = this.wide, sx = d.z * r, sz = -d.x * r; for (let k = 2; k <= L; k += 2.4) { const x = u.p.x + d.x * k, y = u.p.y + d.y * k + .75, z = u.p.z + d.z * k; if (W.solid(x, y, z) || W.solid(x + sx, y, z + sz) || W.solid(x - sx, y, z - sz)) return k - 2; } return L; }
  // Now and then: looks ahead and turns the wish away from walls. to: the place it wants, or null.
  steer(W, to, low) {
    const u = this.u, w = u.want, sp = w.length(); if (u.kind === 'car') u.fly = true; else if (to) { const gap = to.y - u.p.y; u.fly = this.lift > 0 || gap > 2.4 || (!low && u.p.y - W.floor(u.p.x, u.p.z, u.p.y + .4) > 1); } if (!u.fly) w.y = 0; if (sp < 3) return;
    const L = Math.min(clamp(u.v.length() * .7, 7, 34), to ? Math.max(3, to.distanceTo(u.p)) : 40); way.copy(w).normalize(); const first = this.clear(W, way, L); if (first >= L) { this.keep *= .7; return; }
    let top = -9, room = 0; for (const e of u.fly ? [0, .5, 1.1] : [0]) for (const a of [0, .35, -.35, .7, -.7, 1.15, -1.15, 1.7, -1.7]) { const c = Math.cos(a), s = Math.sin(a); tmp.set(way.x * c + way.z * s, way.y + e, way.z * c - way.x * s).normalize(); const free = this.clear(W, tmp, L), v = free / L * 2.2 + tmp.dot(way) + (a * this.keep > 0 ? .25 : 0) - e * .15; if (v > top) { top = v; best.copy(tmp); room = free; this.side = a; } }
    this.keep = this.side; if (room < L * .45) this.lift = Math.max(this.lift, .9); w.copy(best).multiplyScalar(sp * clamp(room / L, .4, 1));
  }
  // One frame on the way. Returns true while it does what it likes with itself.
  move(W, pl, dt, puff) {
    const u = this.u, d = this.dash; this.lift = Math.max(0, this.lift - dt);
    if (d) { d.t += dt; if (u.stun > 0 && !d.go) { this.dash = null; return; }
      if (!d.go) { u.v.multiplyScalar(Math.exp(-dt * 3)); u.face += turnTo(u.face, Math.atan2(pl.p.x - u.p.x, pl.p.z - u.p.z)) * Math.min(1, dt * 9); this.step(W, dt); if (d.t > WIND) { d.go = true; d.t = 0; puff(u.p, 7); } return; }
      tmp.copy(pl.p).addScaledVector(pl.v, .12); side.copy(pl.v).setY(0); if (side.lengthSq() > 1) tmp.addScaledVector(side.normalize(), 3); way.copy(tmp).sub(u.p); const left = way.length(), sp = clamp(pl.v.length() * 1.4, 130, 190); way.divideScalar(left || 1); u.fly = u.fly || way.y > .12; u.face = Math.atan2(way.x, way.z);
      const go = Math.min(left, sp * dt), n = Math.ceil(go / .8); let hit = false; for (let i = 0; i < n && !hit; i++) { tmp.copy(u.p).addScaledVector(way, go / n); const f = W.floor(tmp.x, tmp.z, u.p.y + .6); if (tmp.y < f) tmp.y = f; if (this.open(W, tmp)) u.p.copy(tmp); else hit = true; }
      u.v.copy(way).multiplyScalar(sp); if (hit || left < 1.5 || d.t > 2.4) { this.dash = null; u.v.copy(pl.v).clampLength(0, gear.top * this.top); u.stun = Math.max(u.stun, hit ? 1.4 : .25); puff(u.p, 5); } return; }
    const w = u.stun > 0 ? tmp.set(0, 0, 0) : tmp.copy(u.want), want = w.length(), sp = u.v.length(); if (this.lift > 0 && u.kind !== 'car') u.fly = true; if (u.fly && this.lift > 0 && u.stun <= 0) w.y += 13;
    let goal = 0; if (want > .3) { w.normalize(); if (sp > .5) way.copy(u.v).divideScalar(sp); else way.copy(w); const a = way.angleTo(w), most = this.turn * dt * (1 + 16 / (sp + 4)); if (a > .001) { if (a > 3) way.x += .1; way.lerp(w, Math.min(1, most / a)).normalize(); } goal = want * (a > 1.57 ? .3 : .4 + .6 * Math.cos(a)); } else if (sp > .01) way.copy(u.v).divideScalar(sp); else way.set(0, 0, 0);
    u.v.copy(way).multiplyScalar(goal > sp ? Math.min(goal, sp + this.pull * dt) : Math.max(goal, sp - this.pull * 1.7 * dt)); this.step(W, dt);
    if (Math.hypot(u.v.x, u.v.z) > .8) { const t = turnTo(u.face, Math.atan2(u.v.x, u.v.z)) * Math.min(1, dt * 9); u.face += t; const b = clamp(-t / Math.max(dt, .004) * Math.min(1, sp / 22) * .42, -.75, .75); this.bank += (b - this.bank) * Math.min(1, dt * 5); } else this.bank *= Math.exp(-dt * 5);
  }
  step(W, dt) {
    const u = this.u, n = Math.max(1, Math.ceil(u.v.length() * dt / .7)), h = dt / n; let hit = false;
    for (let i = 0; i < n; i++) for (const k of ['x', 'z', 'y']) { if (k === 'y' && !u.fly) continue; tmp.copy(u.p); tmp[k] += u.v[k] * h; const under = k === 'y' ? W.floor(tmp.x, tmp.z, u.p.y + .4) + (u.kind === 'car' ? .6 : 0) : -1e9; if (tmp.y < under) { u.p.y = Math.max(u.p.y, under); u.v.y = 0; } else if (this.open(W, tmp)) u.p[k] = tmp[k]; else { u.v[k] *= .2; hit ||= k !== 'y'; } }
    if (hit) { this.lift = Math.max(this.lift, .7); if (u.fly) { tmp.copy(u.p); tmp.y += 11 * dt; if (this.open(W, tmp)) u.p.y = tmp.y; } } if (!u.fly) { const f = W.floor(u.p.x, u.p.z, u.p.y + .55); u.p.y = u.p.y - f > .5 ? Math.max(f, u.p.y - 15 * dt) : f; u.v.y = 0; }
  }
  // Goes mach if it feels like it.
  chance(far) { if (this.dash || this.u.stun > 0 || !this.u.see || far < 9 || Math.random() > TRY) return false; this.dash = { t: 0, go: false }; return true; }
  get wild() { return !!this.dash; }

  draw(dt, t, cam, parent, env, outside, soft) {
    const u = this.u, m = u.m, sp = u.v.length(), flat = Math.hypot(u.v.x, u.v.z); if (m) { if (m.parent !== parent) parent.add(m); m.visible = outside; m.rotation.order = 'YXZ'; }
    if (u.kind === 'car') { this.pitch += (clamp(-u.v.y * .02, -.35, .35) + clamp(sp / 60, 0, 1) * .07 - this.pitch) * Math.min(1, dt * 4); m.position.copy(u.p); m.position.y += .55 + Math.sin(t * 1.9 + u.n) * .06; m.rotation.set(this.pitch, u.face, this.bank * .8); u.lamp.position.copy(m.position); u.lamp.position.y += 1; return; }
    const j = u.jet;
    if (u.kind === 'bike') {
      this.flat += ((u.fly ? 1 : 0) - this.flat) * Math.min(1, dt * 5); this.wheel += (u.fly ? 14 : flat / .34) * dt; this.pitch += (clamp(-u.v.y * .03, -.45, .45) - this.pitch) * Math.min(1, dt * 5); const b = this.bank, s = Math.sin(u.face), c = Math.cos(u.face); m.position.copy(u.p); m.position.y += this.flat * (.25 + Math.sin(t * 2.3 + u.n) * .05); m.rotation.set(this.pitch, u.face, b); m.roll(this.flat, this.wheel);
      const off = -Math.sin(b) * .84, z = -.2; j.p.set(m.position.x + c * off + s * z, m.position.y + .84 * Math.cos(b) - .92, m.position.z - s * off + c * z); j.face = u.face; const q = j.goal; q.fill(0); q[0] = q[3] = -1.32; q[1] = .2; q[4] = -.2; q[2] = q[5] = -.25; q[6] = q[8] = -1.45; q[7] = q[9] = 1.55; q[16] = -.35; j.tilt = .42 + this.pitch; j.show(dt, parent, env, 0, b); u.lamp.position.copy(m.position); u.lamp.position.y += 1.2; u.lamp.position.x -= s * .95; u.lamp.position.z -= c * .95; return;
    }
    const wind = this.dash && !this.dash.go, mach = this.dash?.go; j.p.copy(u.p); j.face = u.face; if (u.fly || mach) flyPose(j.goal, mach ? 60 : sp, t + u.n); else { u.walk += Math.min(flat, 14) * dt * 1.6; stride(j.goal, flat > .4 ? u.walk : null, t); if (flat > 8) { const q = j.goal; q[0] *= 1.5; q[3] *= 1.5; q[6] *= 1.5; q[8] *= 1.5; q[2] = q[5] = -1.3; } }
    if (wind) { const q = j.goal, k = clamp(this.dash.t / WIND, 0, 1); q[0] = .5 * k; q[3] = .5 * k; q[2] = q[5] = -1.1 * k; q[6] = -.95 * k; q[7] = 1.1 * k; q[8] = .25 * k; q[9] = .7 * k; q[10] = -.18 * k; }
    const lean = wind ? .5 : u.fly || mach ? clamp(sp / 26, 0, 1) * 1.25 : clamp(flat / 40, 0, 1) * .5; j.tilt += (lean - j.tilt) * Math.min(1, dt * 6); j.show(dt, parent, env, 0, this.bank * .6);
    if (this.flame.g.parent !== parent) parent.add(this.flame.g, this.wake.m); this.flame.show(dt, u.p, 1.95, .5, wind ? .4 + clamp(this.dash.t / WIND, 0, 1) : mach ? 1.3 : sp > 20 ? .5 : .22, u.v, cam, soft); tmp.copy(u.p); tmp.y += 1; this.wake.show(dt, tmp, sp > 30, mach ? .8 : .28, cam, soft);
    u.lamp.position.copy(u.p); u.lamp.position.y += j.tilt > .6 ? 1.5 : 2.12;
  }
}
