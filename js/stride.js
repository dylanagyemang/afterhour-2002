// Mach running. Feet that hold on to whatever they touch: the street, a front, a roof and down the other side, and in the Warren the
// underside of a floor as well. It only reads the colliders. js/mach.js starts it, ends it and does everything you hear and see.
import * as THREE from 'three';
import { clamp, facing, lerp } from './core.js';
import { inWarren } from './warren.js';

const V = THREE.Vector3, UP = new V(0, 1, 0), STEP = .25, WAIST = .95, WADE = -.45; // WADE: how deep your feet go on open water
export const PACE = 95, ALLEY = 36, TALL = 60; // metres a second in the open and between the walls of the Warren, and from what height a building is run through
const GROUND = { ground: true };

// W: the colliders you are among, deep: are you in the lower Warren?
export function createStride(W, pl, deep) {
  const q = new V(), a = new V(), b = new V(), m = new V(), t = new V(), side = new V(), L = new V(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), LEAN = new THREE.Quaternion();
  const maze = (p, pad) => deep() || inWarren(p, pad);
  const base = p => Math.max(W().base(p.x, p.z, p.y), p.y > -3 && !maze(p, 2) ? WADE : -1e9);
  // What a point is in. Posts, bars and thin trunks do not count: you are past them before anybody sees it.
  function at(p) {
    if (p.y < base(p)) return GROUND;
    for (const c of W().near(p.x, p.z)) { if (c.thin || p.y <= c.y0 || p.y >= c.y1) continue; if (c.r) { if (c.r >= 2 && Math.hypot(p.x - c.x, p.z - c.z) < c.r) return c; } else if (Math.abs(p.x - c.x) < c.hx && Math.abs(p.z - c.z) < c.hz && (c.hx > .4 || c.hz > .4) && (!c.sides || facing(c, p.x, p.z).d < 0)) return c; }
    return null;
  }
  // Through which side the way from f (outside) to g (inside) goes into c. Puts it in m.
  function entry(c, f, g) {
    if (c.ground) return m.copy(UP); let best = -1; const take = (k, x, y, z) => { if (k > best) { best = k; m.set(x, y, z); } };
    if (f.y >= c.y1) take((f.y - c.y1) / (f.y - g.y || 1), 0, 1, 0); if (f.y <= c.y0) take((c.y0 - f.y) / (g.y - f.y || 1), 0, -1, 0);
    if (c.r) { const dx = f.x - c.x, dz = f.z - c.z, l = Math.hypot(dx, dz) || 1; if (l >= c.r) take(.5, dx / l, 0, dz / l); if (best < 0) m.set(dx / l, 0, dz / l); return m; }
    if (c.sides) { const s = facing(c, f.x, f.z); if (s.d >= 0) take(.5, s.nx, 0, s.nz); if (best < 0) m.set(s.nx, 0, s.nz); return m; }
    const u = c.buried || {}; for (const [k, h, plus, minus] of [['x', c.hx, 'e', 'w'], ['z', c.hz, 's', 'n']]) { const o = f[k] - c[k], v = Math.abs(o) - h; if (v >= 0 && !u[o > 0 ? plus : minus]) take(v / (Math.abs(f[k] - g[k]) || 1), k === 'x' ? Math.sign(o) : 0, 0, k === 'z' ? Math.sign(o) : 0); }
    if (best < 0) { const o = [[c.hx - Math.abs(f.x - c.x), Math.sign(f.x - c.x) || 1, 0, 0], [c.hz - Math.abs(f.z - c.z), 0, 0, Math.sign(f.z - c.z) || 1], [c.y1 - f.y, 0, 1, 0]].sort((x, y) => x[0] - y[0])[0]; m.set(o[1], o[2], o[3]); }
    return m;
  }
  // How high it goes on above you, looking a little way in.
  function height(c, n, from) { let y = 1; for (; y < TALL + 8; y += 1.5) if (!at(t.copy(from).addScaledVector(n, -1).setY(from.y + y)) && !at(t.addScaledVector(n, -2.5))) break; return y; }
  const flat = (o, d) => { o.d.copy(d).addScaledVector(o.n, -d.dot(o.n)); if (o.d.lengthSq() < 1e-5) o.d.set(-Math.sin(pl.yaw), 0, -Math.cos(pl.yaw)).addScaledVector(o.n, -o.d.dot(o.n)); o.d.normalize(); };
  const middle = (o, out) => out.copy(o.c).addScaledVector(o.n, WAIST);
  // Anything that moves you in one go is spread over the next moments for the eye.
  function shift(o, change) { const x = middle(o, new V()); change(); o.slip.add(x.sub(middle(o, side))).clampLength(0, 2.4); }
  // Down on to the surface under your feet. Says whether there is one.
  function settle(o, deep) {
    let c = at(o.c), k = 0; if (c) { while (c && k < 1.4) { k += .1; c = at(q.copy(o.c).addScaledVector(o.n, k)); } if (c) return false; shift(o, () => o.c.copy(q)); }
    for (k = .1; k <= deep; k += .1) { c = at(q.copy(o.c).addScaledVector(o.n, -k)); if (c) { o.on = c; if (k > .11) shift(o, () => o.c.addScaledVector(o.n, .1 - k));
        // Carry the sideways component around each facet of a rounded facade.
        if (c.clubWall && c.sides && Math.abs(o.n.y) < .5) {
          const { nx, nz } = facing(c, o.c.x, o.c.z);
          const tangent = o.d.x * o.n.z - o.d.z * o.n.x;
          o.n.set(nx, 0, nz);
          o.d.set(tangent * nz, o.d.y, -tangent * nx).normalize();
        }
        return true; } } return false;
  }
  const loose = (o, v, hang = 0) => { middle(o, o.c).y -= WAIST; o.air = true; o.arc = null; o.span = 0; o.fell = 0; o.hang = hang; o.last = o.n.clone(); o.v.copy(v); o.n.copy(UP); };
  // Round an inside corner: on to the wall, or from a wall on to the floor. What you had along it you keep.
  function corner(o, ev) { const into = -o.d.dot(m), was = o.n.clone(); shift(o, () => { o.n.copy(m); o.d.addScaledVector(m, into).addScaledVector(was, into).normalize(); }); if (o.alley && m.y < -.5 && was.y < .5) under(o, was); if (++o.turns > 7) { o.turns = 0; loose(o, t.copy(o.n).multiplyScalar(9).addScaledVector(UP, 6)); } else ev('turn', o); }
  // Straight up against an underside in the Warren: on along the passage, whichever way is longer.
  function under(o, was) { t.crossVectors(was, o.n).normalize(); const s = o.d.dot(t); if (Math.abs(s) > .5) return; const far = k => { let l = 1; while (l < 14 && !at(q.copy(o.c).addScaledVector(o.n, 1).addScaledVector(t, k * l)) && at(q.addScaledVector(o.n, -1.2))) l += 1; return l; }, k = Math.abs(s) > .12 ? Math.sign(s) : far(1) >= far(-1) ? 1 : -1; o.d.multiplyScalar(.25).addScaledVector(t, k).normalize(); }
  // Past the end of what you ran on.
  function brink(o, ev) {
    const n = o.n, d = o.d, wall = Math.abs(n.y) < .5, S = o.on;
    if (wall) {
      if (d.y > .55) { // over the top
        const old = n.clone(), rise = d.y; q.copy(o.c).addScaledVector(old, -.4); if (!at(a.copy(q).addScaledVector(UP, .9))) { shift(o, () => { o.c.copy(q); o.n.copy(UP); d.y = 0; d.addScaledVector(old, -rise).normalize(); }); if (settle(o, 1.6)) { ev('top', o); return; } }
        return loose(o, t.copy(d).multiplyScalar(o.sp).setY(Math.min(16, Math.max(6, d.y * o.sp * .3))));
      }
      return d.y < -.55 ? loose(o, t.copy(d).multiplyScalar(Math.min(o.sp, 40))) : loose(o, t.copy(d).multiplyScalar(o.sp), .5);
    }
    if (n.y > 0) { let k = 1; while (k < 5 && !at(q.copy(o.c).addScaledVector(d, .6).addScaledVector(UP, -k))) k += .5; if (k < 5 || !S || S.ground || o.c.y - 5 < -1) return loose(o, t.copy(d).multiplyScalar(o.sp)); }
    if (n.y < 0 && o.alley) { // upside down across an alley to the next underside, a little higher or lower
      for (let l = 1; l < 17; l += .5) { a.copy(o.c).addScaledVector(d, l); if (at(q.copy(a).addScaledVector(UP, -1.2))) break; for (let y = -1; y <= 3.5; y += .3) if (!at(q.copy(a).setY(a.y + y - .3)) && at(q.setY(a.y + y))) { o.span = l + .4; o.climb = (y - .1) / l; o.c.addScaledVector(d, .02); return; } }
    }
    // Down the other side, or from an underside up the outside.
    if (!S || S.ground) return loose(o, t.copy(d).multiplyScalar(o.sp)); const face = S.sides && facing(S, o.c.x, o.c.z); if (face) m.set(face.nx, 0, face.nz); else if (S.r) m.set(o.c.x - S.x, 0, o.c.z - S.z).normalize(); else { const x = Math.abs(o.c.x - S.x) - S.hx, z = Math.abs(o.c.z - S.z) - S.hz; x > z ? m.set(Math.sign(o.c.x - S.x), 0, 0) : m.set(0, 0, Math.sign(o.c.z - S.z)); }
    const out = d.dot(m), way = -Math.sign(n.y); if (out < .05) return loose(o, t.copy(d).multiplyScalar(o.sp)); shift(o, () => { if (face) o.c.addScaledVector(m, .05 - face.d); else if (S.r) { o.c.x = S.x + m.x * (S.r + .05); o.c.z = S.z + m.z * (S.r + .05); } else if (m.x) o.c.x = S.x + m.x * (S.hx + .05); else o.c.z = S.z + m.z * (S.hz + .05); o.c.y += way * .5; o.n.copy(m); d.addScaledVector(m, -out).addScaledVector(UP, way * out).normalize(); });
    if (!settle(o, 1.5)) return loose(o, t.copy(d).multiplyScalar(Math.min(o.sp, 40)).addScaledVector(o.n, 3)); ev('edge', o);
  }
  // ORBITAL is hollow. Follow the underside of its lip and then the
  // elliptical roof, without putting a solid cylinder through the dance floor.
  function domeStep(o, h, ev) {
    const dome = o.on?.dome;
    if (!o.arc && dome && o.d.y > .5 && o.c.y >= dome.base && Math.abs(o.n.y) < .5) {
      const radial = new V(o.c.x - dome.x, 0, o.c.z - dome.z).normalize();
      if (radial.dot(o.n) < .5) return false;
      o.arc = { dome, radial, angle: 0 };
      shift(o, () => { o.c.y = dome.base; o.n.set(0, -1, 0); o.d.copy(radial); });
      ev('turn', o);
    }
    if (!o.arc) return false;
    const arc = o.arc, { radial, dome: roof } = arc;
    if (!arc.angle) {
      const gap = roof.radius - Math.hypot(o.c.x - roof.x, o.c.z - roof.z);
      o.d.copy(radial);
      if (gap > h) { o.c.addScaledVector(radial, h); return true; }
      h -= gap;
      shift(o, () => o.n.copy(radial));
    }
    const { radius, rise } = roof;
    arc.angle += h / Math.hypot(radius * Math.sin(arc.angle), rise * Math.cos(arc.angle));
    const angle = Math.min(arc.angle, Math.PI / 2), s = Math.sin(angle), c = Math.cos(angle);
    o.c.copy(radial).multiplyScalar(radius * c);
    o.c.x += roof.x; o.c.z += roof.z; o.c.y = roof.base + rise * s;
    o.n.copy(radial).multiplyScalar(rise * c).setY(radius * s).normalize();
    o.d.copy(radial).multiplyScalar(-radius * s).setY(rise * c).normalize();
    if (angle === Math.PI / 2) { o.arc = null; settle(o, 1); ev('top', o); }
    return true;
  }
  function onward(o, h, ev) {
    if ((o.arc || o.on?.dome) && domeStep(o, h, ev)) return;
    if (o.span > 0) { a.copy(o.c).addScaledVector(o.d, h); a.y += o.climb * h; o.span -= h; if (!at(q.copy(a).addScaledVector(o.n, .6)) && !at(a)) { o.c.copy(a); if (o.span < .5 && settle(o, .5)) o.span = 0; return; } o.span = 0; }
    a.copy(o.c).addScaledVector(o.n, .55); b.copy(a).addScaledVector(o.d, h + .3); let c = at(b);
    if (c) {
      for (let k = .25; k <= 1.05; k += .2) if (!at(q.copy(b).addScaledVector(o.n, k)) && !at(t.copy(a).addScaledVector(o.n, k))) { shift(o, () => o.c.addScaledVector(o.n, k + .5)); c = null; break; } // a kerb, a box, an awning
      if (c) {
        entry(c, a, b); if (o.d.dot(m) > -.02) m.copy(o.d).negate(); if (!o.soles && !c.clubWall && o.n.y > .9 && Math.abs(m.y) < .5 && !maze(o.c, 6) && height(c, m, b) >= TALL) { o.bore = 4; o.d.setY(0).normalize(); o.c.addScaledVector(o.d, -.5); return; }
        for (let i = 0; i < 5; i++) { q.lerpVectors(a, b, .5); (at(q) ? b : a).copy(q); } o.c.copy(a); corner(o, ev); return;
      }
    }
    o.c.addScaledVector(o.d, h); if (!settle(o, 1.35)) brink(o, ev);
  }
  function aloft(o, dt, ev) {
    const v = o.v; o.fell += dt; o.hang -= dt; if (o.lift > 0 && o.held) { o.lift -= dt; v.y += 56 * dt; } v.y -= (o.hang > 0 ? 5 : 28) * dt; if (v.y < -60) v.y = -60; const n = Math.max(1, Math.ceil(v.length() * dt / STEP)), h = dt / n;
    for (let i = 0; i < n && o.air; i++) {
      a.copy(o.c); b.copy(a).addScaledVector(v, h); let c = at(b), head = false; if (!c && v.y > 0 && (c = at(q.copy(b).setY(b.y + 1.8)))) { if (c.y0 > a.y + 1) { head = true; m.set(0, -1, 0); } else { a.y += 1.8; b.y += 1.8; } }
      if (!c) { o.c.copy(b); if (o.hang > 0 && !o.lift) for (let k = .2; k < 1.3; k += .2) if (at(q.copy(b).addScaledVector(o.last, -k))) { shift(o, () => { o.n.copy(o.last); flat(o, v); o.c.addScaledVector(o.last, -k + .2); }); o.air = false; settle(o, 1.4); break; } continue; }
      if (!head) entry(c, a, b);
      if (m.y < -.5) { if (!maze(o.c, 2) || Math.hypot(v.x, v.z) < 4) { v.y = -1; continue; } shift(o, () => { o.c.y = c.y0 - .05; o.n.copy(m); flat(o, v); }); o.air = false; ev('turn', o); break; }
      if (!head) { for (let j = 0; j < 5; j++) { q.lerpVectors(a, b, .5); (at(q) ? b : a).copy(q); } o.c.copy(a); if (m.y < .5 && c.y1 > o.c.y + 3) { const w = v.clone().normalize(), into = Math.max(0, -w.dot(m)); shift(o, () => { o.n.copy(m); w.addScaledVector(m, into); w.y = Math.max(w.y, 0) + into; flat(o, w); }); o.air = false; ev('turn', o); break; } }
      if (m.y < .5) { o.c.y = Math.min(c.y1 + .02, o.c.y + 3); } o.n.copy(UP); flat(o, t.copy(v).setY(0)); o.air = false; ev('land', o, -v.y); settle(o, 1); break;
    }
    if (o.c.y > 316) { o.c.y = 316; v.y = Math.min(v.y, 0); }
  }
  const look = out => { const c = Math.cos(pl.pitch); return out.set(-Math.sin(pl.yaw) * c, Math.sin(pl.pitch), -Math.cos(pl.yaw) * c); };

  return {
    // Sweep the sprint before the ordinary player collision stops it.
    wallStart(dt, top) {
      const speed = Math.hypot(pl.v.x, pl.v.z);
      if (speed < top * .95) return null;
      t.copy(pl.v).setY(0).normalize();
      a.copy(pl.p).y += .55;
      const reach = speed * dt + .55;
      for (let k = 1; k <= Math.ceil(reach / .2); k++) {
        b.copy(a).addScaledVector(t, Math.min(reach, k * .2));
        const c = at(b);
        if (!c) continue;
        if (c.ground || c.y1 < pl.p.y + 2.4 || t.dot(entry(c, a, b)) > (c.clubWall && c.sides ? -.6 : -.72)) return null;
        for (let i = 0; i < 8; i++) {
          q.lerpVectors(a, b, .5);
          (at(q) ? b : a).copy(q);
        }
        const o = { soles: true, d: t.clone(), start: a.clone(), normal: m.clone() };
        this.begin(o, Math.min(speed, top));
        o.delay = Math.max(0, o.c.distanceTo(o.start) - .65) / o.sp;
        o.c.copy(o.start);
        m.copy(o.normal);
        corner(o, () => {});
        return o;
      }
      return null;
    },
    // sp: how fast you set off
    begin(o, sp = 30) { Object.assign(o, { c: pl.p.clone(), n: new V(0, 1, 0), v: new V(), slip: new V(), look: look(new V()), q: new THREE.Quaternion(), sp, air: false, on: null, turns: 0, calm: 0, bore: 0, span: 0, lift: 0, hang: 0, fell: 0, ph: 0, up: new V(0, 1, 0) }); o.d.setY(0); if (o.d.lengthSq() < .01) o.d.set(-Math.sin(pl.yaw), 0, -Math.cos(pl.yaw)); o.d.normalize(); if (o.c.y < base(o.c)) o.c.y = base(o.c); settle(o, 1.4); this.turn(o, 1); },
    // One frame. x: how far you push to the side, held: jump is still down, ev: what happens on the way, through: one step inside a building
    step(o, dt, x, held, quick, ev, through) {
      o.held = held; if ((o.calm += dt) > .3) { o.calm = 0; o.turns = 0; } const on = maze(o.c, 1.5); o.alley = on; if (!o.soles) o.sp = lerp(o.sp, (on ? ALLEY : PACE) * quick, 1 - Math.exp(-dt * (on ? 9 : 2.6)));
      // You turn by what you move the view, so left stays left on any wall. Pushing to the side does the same, and against a wall it is up and down.
      look(L).sub(o.look); side.set(Math.cos(pl.yaw), 0, -Math.sin(pl.yaw)); if (!o.inside && !o.bore) { L.addScaledVector(side, x * dt * 1.7); const n = o.n; if (Math.abs(n.y) < .5) L.addScaledVector(UP, -side.dot(n) * x * dt * 2.6); if (o.air) { const s = Math.hypot(o.v.x, o.v.z); t.copy(o.v).setY(0).addScaledVector(L.setY(0), s); if (t.lengthSq() > .1) { t.setLength(s); o.v.x = t.x; o.v.z = t.z; } } else flat(o, t.copy(o.d).add(L)); }
      if (o.air) aloft(o, dt, ev); else { const go = o.sp * dt, n = Math.max(1, Math.ceil(go / STEP)), h = go / n; for (let i = 0; i < n && !o.air; i++) { if (o.bore > 0 || o.inside) { a.copy(o.c); o.c.addScaledVector(o.d, h); o.c.y = Math.max(o.c.y, base(o.c)); through(o, a.clone(), o.c); if (o.inside) o.bore = .01; else if ((o.bore -= o.bore <= .01 ? 1 : h) <= 0) o.bore = 0; } else onward(o, h, ev); } }
      const d = o.air ? t.copy(o.v).normalize() : o.d, f = Math.hypot(d.x, d.z); // the view comes along
      if (f > .3) { const w = Math.atan2(-d.x, -d.z) - pl.yaw; pl.yaw += Math.atan2(Math.sin(w), Math.cos(w)) * (1 - Math.exp(-dt * 7)); } if (!o.air || o.v.y < -8) pl.pitch += (clamp(Math.asin(clamp(d.y, -1, 1)) * .8, -.95, .9) - .07 - pl.pitch) * (1 - Math.exp(-dt * (Math.abs(d.y) > .3 ? 6 : 2.5))); look(o.look);
      o.slip.multiplyScalar(Math.exp(-dt * 13)); this.turn(o, 1 - Math.exp(-dt * 15)); o.ph += dt * (o.air ? 5 : 25); middle(o, pl.p).add(o.slip); pl.p.y -= WAIST; pl.v.copy(o.air ? o.v : t.copy(o.d).multiplyScalar(o.sp)); pl.ground = !o.air; pl.fly = false;
    },
    // How you stand: head away from the surface, face where you go.
    turn(o, k) { t.copy(o.air ? o.v : o.d); t.addScaledVector(o.n, -t.dot(o.n)); if (t.lengthSq() < 1e-4) t.copy(o.d); t.normalize(); side.crossVectors(o.n, t).normalize(); M.makeBasis(side, o.n, t); o.q.slerp(Q.setFromRotationMatrix(M), k); o.up.set(0, 1, 0).applyQuaternion(o.q); },
    place(o, hero, lean) { hero.quaternion.copy(o.q).multiply(LEAN.setFromAxisAngle(t.set(1, 0, 0), lean)); },
    // Off the surface you are on.
    leap(o) { const n = o.n.clone(); o.c.addScaledVector(n, .15); loose(o, t.copy(o.d).multiplyScalar(o.sp * (n.y > .5 ? 1 : .8)).addScaledVector(n, n.y > .5 ? 0 : 13)); o.v.y += n.y > .5 ? 13 : n.y > -.5 ? 8 : 0; o.lift = .5; },
    // Back to your own feet.
    end(o) { pl.p.copy(o.c); if ((o.arc || o.n.y < .5) && !o.air) { middle(o, pl.p); pl.p.y -= WAIST; pl.v.copy(o.d).multiplyScalar(Math.min(o.sp, 13)).addScaledVector(o.n, 4); } else pl.v.copy(o.air ? o.v : o.d).setLength(o.air ? Math.min(30, o.v.length()) : 24); pl.ground = !o.air && o.n.y > .5; },
    pose(q, o, k) { // k: 0 to 1 through the start, or null once you run
      const s = Math.sin(o.ph), c = Math.cos(o.ph), run = i => { q[6] = -.3 - s * 1.1; q[8] = -.3 + s * 1.1; q[7] = .3 + Math.max(0, c) * 1.75; q[9] = .3 + Math.max(0, -c) * 1.75; q[0] = 1.0 + s * .14; q[3] = 1.0 - s * .14; q[1] = .3; q[4] = -.3; q[2] = q[5] = -.22; q[10] = Math.abs(c) * .05 - .04; q[11] = .34; q[12] = -s * .1; q[16] = -.42; q[18] = Math.max(0, -s) * .6; q[19] = Math.max(0, s) * .6; q[20] = q[21] = .35; q[24] = .7; };
      q.fill(0); if (k !== null) { const u = clamp((k - .62) / .2, 0, 1), w = u * u * (3 - 2 * u), S = { 0: -1.15, 1: .24, 2: -.05, 3: -1.15, 4: -.24, 5: -.05, 6: -1.95, 7: 1.9, 8: -.62, 9: 1.8, 10: -.4 - .03 * k, 11: .78 + .12 * k, 16: -.5 - .2 * k, 18: .2, 19: .8, 20: .2, 21: .2, 24: .8 }; o.ph = 1.2; run(); for (const i in S) q[i] = lerp(S[i], q[i], w); return .06 + .3 * w; }
      if (o.air) { q[6] = -1.25; q[7] = 1.35; q[8] = .35; q[9] = .8; q[0] = q[3] = .8; q[1] = .5; q[4] = -.5; q[2] = q[5] = -.3; q[11] = .2; q[16] = -.3; q[20] = q[21] = .4; q[24] = .6; return .25; } run(); return .3;
    }
  };
}
