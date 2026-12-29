// Mach boost. Tap boost twice and hold it: you go faster than sound, every window you pass bursts, and walls are no longer in the way:
// you leave a hole where you go in and another where you come out. In a fight the same move is a strike: you hit the strongest of them,
// carry it through the front of a building, out again higher up, and drive it into the street.
import * as THREE from 'three';
import { Beams, GB, clamp, lerp, mat } from './core.js';
import { btn, key } from './binds.js';

const V = THREE.Vector3, UP = new V(0, 1, 0), TAU = Math.PI * 2;
const SPEED = 175, LONG = 2.6, LEAST = .4, STEP = .5, REFILL = 7, REST = 13; // metres and seconds. REST: to the next strike in a fight
const REACH = 75, STRONG = 90; // how far away somebody can be, and how much health makes them worth a building

export function createMach(scene, world, pl, { hint, snd, soft, xeno, wreck, near3, era, broke, done, gear, fly }) {
  const tmp = new V(), dir = new V(), look = new V(), side = new V(), Q = new THREE.Quaternion(), M4 = new THREE.Matrix4(), S = new V();
  let on = null, charge = 1, rest = REFILL, tapped = -9, clock = 0, told = false, cone = 0, dark = 0; // on: { kind: 'free' or 'strike', ... }

  /* ---- what it looks like ---- */
  const veil = new THREE.Mesh(new THREE.CylinderGeometry(.25, 3.4, 5.2, 28, 6, true).rotateX(Math.PI / 2).translate(0, 0, -1.4), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { k: { value: 0 }, t: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float k,t;varying vec2 u;void main(){float a=u.x*6.283,s=.6+.25*sin(a*5.+t*3.)+.15*sin(a*11.-t*4.);gl_FragColor=vec4(.86,.95,1.,smoothstep(0.,.25,u.y)*smoothstep(1.,.45,u.y)*s*.58*k);}' }));
  const rings = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, .045, 6, 40), new THREE.MeshBasicMaterial({ color: '#dff4ff', transparent: true, depthWrite: false })); m.visible = false; m.userData = { t: 9, long: 1, r: 1, wreck: true }; m.frustumCulled = false; scene.add(m); return m; }); let ringN = 0;
  const lines = new Beams(26), dash = Array.from({ length: 26 }, () => ({ a: Math.random() * TAU, r: 2 + Math.random() * 5, z: Math.random() * 60 - 30 })), ICE = new THREE.Color('#9fd8ff'); lines.mesh.visible = false; lines.mesh.frustumCulled = false;
  veil.visible = false; veil.frustumCulled = false; for (const m of [veil, lines.mesh]) { m.userData.wreck = true; scene.add(m); }
  // The way through a building: rooms with their walls already out. One steady line of light, nothing that flickers past.
  const bore = new THREE.InstancedMesh((() => { const g = new GB(), c = [.34, .32, .3], d = [.24, .23, .22], w = [.46, .43, .38]; g.box(0, -3.4, 0, 7, .4, 4, c).box(0, 3.2, 0, 7, .4, 4, d).box(-3.5, -3, 0, .3, 6.2, 4, w).box(3.5, -3, 0, .3, 6.2, 4, w); for (const s of [-1, 1]) g.box(s * 3.1, -3, 1.2 * s, .5, 6.2, .5, d).box(s * 2.7, -3, -.9 * s, 1.2, .75, .7, [.42, .28, .16]).box(s * 2.9, 1.4, s * .4, .9, .9, .14, w); g.box(0, 3.1, 0, .5, .1, 4, [1, .93, .8], .9); return g.geo(); })(), mat({ defs: ['GRIT'], side: THREE.DoubleSide }), 18);
  bore.visible = false; bore.frustumCulled = false; bore.userData.wreck = true; scene.add(bore);
  function ring(p, n, r, long = .55) { const m = rings[ringN++ % rings.length]; m.position.copy(p); m.quaternion.setFromUnitVectors(tmp.set(0, 0, 1), side.copy(n).normalize()); Object.assign(m.userData, { t: 0, long, r }); m.visible = true; }
  function thunder(k = 1) { snd.boom?.(k); snd.noise?.('lowpass', 1800, 60, .9, .5 * k); snd.noise?.('bandpass', 500, 2400, .5, .2 * k, .9); }

  /* ---- walls ---- */
  const at = p => world.solid(p.x, p.y + 1, p.z);
  // Which way the wall faces here. from: a point just outside it.
  function facing(from, back) { const q = from.clone(), n = new V(); world.push(q, .8, 1.7); n.copy(q).sub(from).setY(0); if (n.lengthSq() < 1e-4) n.copy(back).setY(0); if (n.lengthSq() < 1e-4) n.set(0, 0, 1); n.normalize(); if (Math.abs(n.x) > .97) n.set(Math.sign(n.x), 0, 0); if (Math.abs(n.z) > .97) n.set(0, 0, Math.sign(n.z)); return n; }
  // From one side of a wall to the other, between a and b. o keeps count.
  function through(o, a, b, R) {
    const now = at(b); if (now === !!o.inside) return false; const out = !now, u = a.clone(), v = b.clone(), way = b.clone().sub(a).normalize(); for (let i = 0; i < 5; i++) { tmp.lerpVectors(u, v, .5); (at(tmp) === now ? v : u).copy(tmp); }
    if (!out) { let deep = 0; while (deep < 3.5 && at(tmp.copy(v).addScaledVector(way, deep + .5))) deep += .5; o.thin = deep < 2.5; } o.inside = now; if (o.thin) { if (!out) { wreck().rubble(v.clone(), 3, .6, 8, .4); snd.hit?.(.5); } return false; }
    const free = (out ? v : u).clone(), n = facing(free, out ? way : tmp.copy(way).negate()), p = free.clone().addScaledVector(n, -.14); p.y += 1; const flat = Math.abs(way.y) < .86;
    if (!(flat && wreck().pierce(p, n, R, era()))) { wreck().rubble(p.clone(), 8, 1.5, 10, .8); wreck().smoke(p.clone(), 5, 4, 5, 2); } ring(p, way, R * 2.6, .6); wreck().jolt(.4, p); snd.boom?.(.8); if (era() !== 1) snd.glass?.(); snd.hit?.(1); o.walls++; if (!out) { o.houses++; broke(); } else if (o.kind === 'free' && wreck().twice(u, tmp.copy(o.d).multiplyScalar(60).setY(0), era())) o.towers++; return true;
  }
  // The rooms you see on the way, from where you went in.
  function rooms(p, d) { let l = 0; while (l < 64 && at(tmp.copy(p).addScaledVector(d, l + 1))) l++; const n = Math.min(18, Math.floor((l - 1) / 4)); bore.count = Math.max(0, n); if (n < 1) return; Q.setFromUnitVectors(tmp.set(0, 0, 1), d); if (Math.abs(d.y) < .9) { M4.lookAt(S.set(0, 0, 0), side.copy(d).negate(), UP); Q.setFromRotationMatrix(M4); } for (let i = 0; i < n; i++) bore.setMatrixAt(i, M4.compose(tmp.copy(p).addScaledVector(d, 2.6 + i * 4).setY(p.y + 1 + d.y * (2.6 + i * 4)), Q, S.set(1, 1, 1))); bore.instanceMatrix.needsUpdate = true; bore.visible = true; dark = .1; }

  /* ---- free flight ---- */
  const ahead = out => { const c = Math.cos(pl.pitch); return out.set(-Math.sin(pl.yaw) * c, Math.sin(pl.pitch), -Math.cos(pl.yaw) * c); };
  function free() {
    const d = ahead(new V()); if (pl.p.y - world.floor(pl.p.x, pl.p.z, pl.p.y + .3) < 1.5 && d.y < .03) d.setY(.03).normalize(); fly(true); on = { kind: 'free', towers: 0, t: 0, d, inside: at(pl.p), thin: false, walls: 0, houses: 0, panes: 0, run: 0 }; pl.p.y += .4; thunder(); ring(tmp.copy(pl.p).setY(pl.p.y + 1).clone(), d, 11, .7); wreck().jolt(.5, pl.p); on.panes += wreck().sonic(pl.p, d, 26, era(), 5);
    if (!told) { told = true; hint(near3('Faster than sound! Keep holding Boost and steer. Nothing stops you, but the police will hear about it.', `Faster than sound! Keep holding ${key('run')} and steer with the mouse. Nothing stops you, but the police will hear about it.`, `Faster than sound! Keep holding ${btn('run') || 'boost'} and steer. Nothing stops you, but the police will hear about it.`), 5); }
  }
  function cruise(dt, held) {
    const o = on, p = pl.p; o.t += dt; o.d.lerp(ahead(look), 1 - Math.exp(-dt * 3.4)).normalize(); const go = SPEED * Math.min(1, .35 + o.t * 3.5) * dt, n = Math.ceil(go / STEP), h = go / n;
    for (let i = 0; i < n; i++) {
      const a = p.clone(); p.addScaledVector(o.d, h); const f = Math.max(world.base(p.x, p.z, p.y), 0) + .5; if (p.y < f) p.y = f; if (p.y > 318) p.y = 318; if (through(o, a, p, 2.4) && o.inside) rooms(p, o.d);
      if ((o.run += h) > 7) { o.run = 0; if (!o.inside) o.panes += wreck().sonic(p, o.d, 25, era()); }
    }
    pl.v.copy(o.d).multiplyScalar(SPEED); if ((o.t > LONG || !held && o.t > LEAST) && !o.inside) stop();
  }

  /* ---- the strike ---- */
  const strong = a => a.big || a.kind === 'captain' || a.d.hp >= STRONG;
  function target() { let best = null, s = -1e9; ahead(look); for (const a of xeno().foes) { if (!xeno().live(a) || a.st === 'led') continue; const d = tmp.copy(a.p).sub(pl.p).length(); if (d > REACH) continue; const w = (strong(a) ? 160 + a.hp * .4 : 0) - d + 45 * tmp.dot(look) / (d || 1); if (w > s) { s = w; best = a; } } return best; }
  function strike(a) { fly(true); on = { kind: 'strike', part: 'in', a, t: 0, d: a.p.clone().sub(pl.p).normalize(), inside: at(pl.p), thin: false, walls: 0, houses: 0, panes: 0, run: 0, hit: new Set() }; thunder(.9); ring(tmp.copy(pl.p).setY(pl.p.y + 1).clone(), on.d, 7, .5); snd.whoosh?.(true); }
  // In through a front, up inside, out again and down. Or, with no house in reach, up and down. Or along the floor under a roof.
  function route(a) {
    const F = a.p.clone(), g = world.floor(F.x, F.z, F.y + .5), high = F.y - g > 12, low = high ? F.y : g; let best = null, s = -1e9;
    if (world.ceil(F.x, F.z, F.y + 2) < F.y + 26) { const d = on.d.clone().setY(0).normalize(); let l = 0; while (l < 15 && !world.solid(F.x + d.x * (l + 1.5), F.y + 1, F.z + d.z * (l + 1.5))) l += .5; return { pts: [F, F.clone().addScaledVector(d, l * .4).setY(F.y + 1), F.clone().addScaledVector(d, Math.max(.5, l))], ground: true }; }
    for (let i = 0; i < 20; i++) {
      const w = i / 20 * TAU, x = Math.sin(w), z = Math.cos(w); for (let d = 3; d < 36; d += .5) {
        const q = tmp.set(F.x + x * d, low + 5, F.z + z * d); if (!world.solid(q.x, q.y, q.z)) continue; const back = new V(F.x + x * (d - .5), low + 5, F.z + z * (d - .5)), n = facing(back.clone().setY(low + 4), side.set(-x, 0, -z)), In = (l, y) => world.solid(back.x - n.x * l, y, back.z - n.z * l);
        if (In(1.2, low + 5) && In(8, low + 5) && In(1.2, low + 13) && In(1.2, low + 21) && In(7, low + 21) && -(n.x * x + n.z * z) > .55) { const v = 18 * (x * on.d.x + z * on.d.z) - d; if (v > s) { s = v; best = { E: back, n }; } } break;
      }
    }
    const S1 = F.clone(); S1.y = high ? F.y : g; if (!best) { const d = on.d.clone().setY(0).normalize(); return { pts: [F, F.clone().addScaledVector(d, 6).setY(low + 16), F.clone().addScaledVector(d, 3).setY(low + 30), F.clone().addScaledVector(d, -1).setY(low + 18), S1], ground: !high }; }
    const { E, n } = best, l = new V(n.z, 0, -n.x).multiplyScalar(Math.random() < .5 ? -3 : 3), off = (k, y, m = 0) => E.clone().addScaledVector(n, k).addScaledVector(l, m).setY(low + y); if (high) S1.copy(off(16, 14, 1));
    return { pts: [F, off(3, 3.4), off(-1.5, 4.2), off(-6.5, 8.5, .4), off(-3, 14.5, .9), off(1.5, 17.5, 1), off(9, 20, 1), S1], ground: !high, n, E };
  }
  // Somewhere to watch it from.
  function seat(r) { const S1 = r.pts.at(-1), n = r.n || on.d.clone().setY(0).normalize().negate(), l = new V(n.z, 0, -n.x), aim = r.E ? r.E.clone().setY(S1.y + 9) : S1.clone().setY(S1.y + 9); for (const k of [18, 14, 22, 10]) for (const m of [13, -13, 20, -20, 6, -6]) { const e = S1.clone().addScaledVector(n, r.E ? Math.max(4, k - S1.distanceTo(r.E) * .35) : k).addScaledVector(l, m); e.y = world.floor(e.x, e.z, S1.y + 1.5) + 2.6; let ok = e.y - S1.y < 6 && !world.solid(e.x, e.y, e.z); for (const to of [aim, S1.clone().setY(S1.y + 1.5)]) for (let i = 1; i < 14 && ok; i++) { tmp.lerpVectors(e, to, i / 15); if (world.solid(tmp.x, tmp.y, tmp.z)) ok = false; } if (ok) return e; } return null; }
  function hitAll(o, R) { for (const b of [...xeno().foes]) if (b !== o.a && xeno().live(b) && !o.hit.has(b) && b.p.distanceTo(pl.p) < R + b.r) { o.hit.add(b); xeno().damage(b, 34, pl.p, 'away', 1.5); } }
  function charge1(dt) {
    const o = on, a = o.a, p = pl.p, X = xeno(); if (!X.active || !X.foes.includes(a) || !X.live(a) && o.part !== 'past') return stop(); X.me.safe = Math.max(X.me.safe, .6); X.me.atk = null; X.me.next = 0; o.t += dt;
    if (o.part === 'in' || o.part === 'past') {
      if (o.part === 'in') o.d.copy(a.p).sub(p).normalize(); const left = o.part === 'in' ? a.p.distanceTo(p) : 9 - o.run, go = Math.min(150 * dt, Math.max(0, left - (o.part === 'in' ? a.r * .8 : 0))), n = Math.ceil(go / STEP) || 1; for (let i = 0; i < n; i++) { const u = p.clone(); p.addScaledVector(o.d, go / n); const f = world.base(p.x, p.z, p.y); if (p.y < f) p.y = f; through(o, u, p, 2); } o.run += go; pl.v.copy(o.d).multiplyScalar(110); hitAll(o, 2.2);
      if (o.part === 'past') { if (left < .6 && !o.inside || o.run > 40) { world.push(p, .4, 1.8); stop(); } return; } if (o.t > 1.5) return stop(); if (left > a.r + 1.2) return;
      const big = strong(a); a.guard = 0; X.burst(tmp.copy(a.p).setY(a.p.y + a.h * .6), 34, '#ffd9a0', 14, 8, 1.8); ring(tmp.copy(a.p).setY(a.p.y + a.h * .5).clone(), o.d, 8, .6); thunder(.8); X.jolt(.13, .4); o.panes += wreck().sonic(p, o.d, 22, era(), 5);
      if (!big) { X.damage(a, 60, p, 'away', 2); o.part = 'past'; o.run = 0; return; }
      const r = route(a); bite(a, 40); if (!X.live(a)) return stop(); o.part = 'carry'; o.t = 0; o.path = new THREE.CatmullRomCurve3(r.pts, false, 'centripetal'); o.size = o.path.getLength(); o.long = clamp(o.size / 44, .35, 1.9); o.r = r; o.eye = seat(r); o.q = a.p.clone(); o.inside = at(a.p); o.thin = false; a.st = 'led'; a.lead = b => on?.a === b; return;
    }
    const was = o.q.clone(), u = Math.min(1, o.t / o.long), n = Math.max(1, Math.ceil(o.size / o.long * dt / STEP)), u0 = o.u || 0; for (let i = 1; i <= n; i++) { o.path.getPointAt(lerp(u0, u, i / n), o.q); if (through(o, was, o.q, a.big ? 2.7 : 2.1)) { bite(a, 24); X.jolt(.06, .3); } was.copy(o.q); } o.u = u;
    o.path.getTangentAt(u, o.d); a.p.copy(o.q); a.v.set(0, 0, 0); a.st = 'led'; a.face = Math.atan2(-o.d.x, -o.d.z); p.copy(o.q).addScaledVector(o.d, -(a.r + .5)); p.y += a.h * .25; pl.v.copy(o.d).multiplyScalar(60);
    if (u < 1) return;
    // Down.
    const end = o.r.pts.at(-1); a.p.copy(end); a.lead = null; a.st = 'chase'; if (o.r.ground) { wreck().crater(end, a.big ? 4.6 : 3.4, era()); X.ring(end, .6, 9, .6, '#ffd9a0', false); wreck().rubble(end.clone(), 14, 3, 13, 1); wreck().smoke(end.clone(), 9, 9, 6, 2.2); } thunder(); wreck().jolt(.6, end); X.jolt(.14, .5); o.panes += wreck().sonic(end, o.d, 28, era(), 12);
    p.copy(end).addScaledVector(o.r.n || tmp.copy(o.d).setY(0).normalize().negate(), a.r + 1.8); p.y = o.r.ground ? world.floor(p.x, p.z, end.y + 1) : end.y; world.push(p, .4, 1.8); hitAll(o, 7); X.damage(a, 55, p, 'away', 1.2); if (X.foes.includes(a) && X.live(a) && a.big) { a.st = 'hurt'; a.t = 0; a.stay = a.open = 2.2; a.v.set(0, 0, 0); } pl.face = Math.atan2(a.p.x - p.x, a.p.z - p.z); if (o.r.ground) { fly(false); pl.ground = true; } stop();
  }
  // Hurt it, but never so much that it is gone before it lands.
  function bite(a, n) { const hp = a.hp; xeno().damage(a, n, pl.p); if (a.hp <= 0) { if (hp <= 0) return; a.hp = 1; } a.st = 'led'; }
  function stop() {
    const o = on; if (!o) return; on = null; if (o.a?.st === 'led') { o.a.lead = null; o.a.st = 'chase'; o.a.t = 0; o.a.cd = 1; o.a.air = true; } charge = 0; rest = o.kind === 'free' ? REFILL : REST;
    if (o.kind === 'free') { pl.v.copy(o.d).multiplyScalar(Math.min(gear.top, 48)); snd.noise?.('bandpass', 1500, 200, .6, .16, .8); } else pl.v.set(0, 0, 0); done(o);
  }

  const api = {
    get on() { return on; }, get charge() { return on ? 0 : charge; }, set charge(v) { charge = v; }, get eye() { return on?.eye || null; }, get focus() { return on?.q; }, REST,
    // Boost was pressed. The second time in a row it goes off.
    tap(can) { if (clock - tapped > .34) { tapped = clock; return false; } tapped = -9; return api.go(can); },
    // can: true, or the reason why not ('' to say nothing).
    go(can) {
      if (on) return false; if (can !== true) { if (can) hint(can, 2.4); return false; } if (charge < 1) { hint(`Mach boost is still charging. ${Math.ceil((1 - charge) * rest)} seconds.`, 1.6); return false; }
      if (!xeno().active) { free(); return true; } const a = xeno().mode === 'fight' && target(); if (!a) { hint('Nobody close enough for a mach strike.', 1.8); return false; } strike(a); return true;
    },
    // Once a frame before you are moved. True: it moves you itself. dt: your time. held: boost is still down
    step(dt, held) { if (!on) return false; if (on.kind === 'free') cruise(dt, held); else charge1(dt); return true; },
    cancel() { if (on) { on.inside = false; stop(); } bore.visible = false; },
    update(dt) { clock += dt; if (!on && charge < 1) { charge = Math.min(1, charge + dt / rest); if (charge === 1) snd.tick?.(true); } },
    draw(dt, t, cam) {
      const p = pl.p, fast = !!on; cone += ((fast ? 1 : 0) - cone) * Math.min(1, dt * (fast ? 14 : 5)); veil.visible = cone > .02 && !on?.eye; if (veil.visible) { const d = on ? on.d : tmp.copy(pl.v).normalize(); veil.material.uniforms.k.value = cone * (soft() ? .6 : 1); veil.material.uniforms.t.value = t; veil.position.copy(p).setY(p.y + 1); if (d.lengthSq() > .1) veil.quaternion.setFromUnitVectors(S.set(0, 0, 1), d); }
      for (const m of rings) if (m.visible) { const u = m.userData; u.t += dt; const k = u.t / u.long; if (k >= 1) { m.visible = false; continue; } m.scale.setScalar(.5 + u.r * (1 - (1 - k) ** 3)); m.material.opacity = .8 * (1 - k) ** 1.5; }
      if (bore.visible) { dark = on?.inside || at(tmp.copy(cam.position).setY(cam.position.y - 1)) && dark > -.4 ? Math.min(dark - dt * .3, .1) : dark - dt * 1.4; if (dark <= 0 && !on?.inside) bore.visible = false; }
      const show = on?.kind === 'free' && !soft(); if (show) { side.crossVectors(on.d, UP).normalize(); if (side.lengthSq() < .1) side.set(1, 0, 0); const up = S.crossVectors(side, on.d).clone(), si = side.clone(); dash.forEach((q, i) => { q.z -= dt * 120; if (q.z < -34) { q.z += 68; q.a = Math.random() * TAU; } tmp.copy(p).setY(p.y + 1).addScaledVector(si, Math.cos(q.a) * q.r).addScaledVector(up, Math.sin(q.a) * q.r).addScaledVector(on.d, q.z); lines.set(i, tmp, on.d, 11, .035, .02, ICE, .8); }); lines.done(); } lines.mesh.visible = show;
    }
  };
  return api;
}
