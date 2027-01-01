// Mach boost. Tap boost twice and hold it: you go faster than sound, every window you pass bursts, and walls are no longer in the way:
// you leave a hole where you go in and another where you come out. In a fight the same move is a strike: you hit the strongest of them,
// carry it through the front of a building, out again higher up, and drive it into the street. On foot you run as fast, see js/stride.js,
// and the two change into each other: a second jump takes off, and touching the ground sets you running.
import * as THREE from 'three';
import { Beams, GB, clamp, lerp, mat } from './core.js';
import { btn, key } from './binds.js';
import { createStride } from './stride.js';
import { inWarren } from './warren.js';

const V = THREE.Vector3, UP = new V(0, 1, 0), TAU = Math.PI * 2;
const FAR = 16; // seconds of running on a full charge
const SHOVE = .8, SPEED = 175, LONG = 2.6, LEAST = .4, STEP = .5, REFILL = 7, REST = 13; // metres and seconds. REST: to the next strike in a fight
const REACH = 75, STRONG = 270; // how far away somebody can be, and how much health makes them worth a building

export function createMach(scene, world, pl, { hint, snd, soft, xeno, wreck, near3, era, broke, done, gear, fly, cars, place, deep, off }) {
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

  /* ---- the shot: time nearly stops, and you see it from outside ---- */
  // kind: 'burst', the wave as you set off, or 'hit', as you meet somebody big. It runs on real time.
  let shot = null, films = true; const wave = { r: 0, on: false, t: 0, long: 1, far: 34, p: new V(), list: [], done: null, k: 1 };
  const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 26), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { k: { value: 0 }, c: { value: new THREE.Color('#e2f5ff') } }, vertexShader: 'varying vec3 n,v,q;void main(){q=position;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}',
    fragmentShader: 'uniform float k;uniform vec3 c;varying vec3 n,v,q;void main(){float e=1.-abs(dot(normalize(n),normalize(v))),r=.5+.5*sin(q.y*26.);gl_FragColor=vec4(c,k*(pow(max(0.,e),3.5)*.85+pow(max(0.,e),1.4)*.16*r+.03+(gl_FrontFacing?0.:.05+.13*r)));}' }));
  const skirt = new THREE.Mesh(new THREE.TorusGeometry(1, .02, 6, 72).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#e8f7ff', transparent: true, depthWrite: false })); for (const m of [shell, skirt]) { m.visible = false; m.frustumCulled = false; m.userData.wreck = true; m.renderOrder = 7; scene.add(m); }
  // far: how far it goes, long: how long it takes. rays: how many ways it looks for windows
  function blow(p, d, far, long, rays, k = 1, col = '#e2f5ff') { flush(); shell.material.uniforms.c.value.set(col); Object.assign(wave, { on: true, t: 0, r: .5, far, long, k, list: [], ground: world.floor(p.x, p.z, p.y + .5), puff: 0 }); wave.p.copy(p); const l = []; wave.film = false; if (rays) wreck().sonic(tmp.copy(p).setY(p.y - 1).clone(), d, far, era(), rays, l); wave.done = l.done || null; wave.list = l.sort((a, b) => a.l - b.l); }
  const flush = () => { let n = 0; for (const w of wave.list) n += w.go(); wave.list = []; wave.done?.(); wave.done = null; if (on) on.panes += n; };
  function spread(dt) {
    const w = wave; if (!w.on) return; w.t += dt; const u = Math.min(1, w.t / w.long); w.r = w.film ? .7 + w.far * u ** 1.9 : .6 + w.far * (1 - (1 - u) ** 2.2); let n = 0; while (w.list.length && w.list[0].l <= w.r) n += w.list.shift().go(); if (n) { if (on) on.panes += n; if (era() !== 1) snd.glass?.(); } if (!w.list.length && w.done) { w.done(); w.done = null; }
    const drop = w.p.y - w.ground; if (drop < w.r && w.r < 26 && (w.puff -= dt) <= 0) { w.puff = .07; const R = Math.sqrt(w.r * w.r - drop * drop); for (let i = 0; i < 5; i++) { const a = Math.random() * TAU; wreck().smoke(new V(w.p.x + Math.sin(a) * R, w.ground + .3, w.p.z + Math.cos(a) * R), 1, 1.5, 2.2, 1.3, .8); } }
    if (u >= 1) { flush(); w.on = false; }
  }
  // Somewhere to see it from: a clear view of the middle and as many of the windows about to go as possible.
  function stand(mid, d, spots, near, see = [], low = .7) {
    const road = cars(), free = (a, b) => { for (let i = 0; i <= 14; i++) { tmp.lerpVectors(a, b, i / 14); if (world.solid(tmp.x, tmp.y, tmp.z)) return false; for (const c of road) if (Math.abs(c.x - tmp.x) + Math.abs(c.z - tmp.z) < 3.4 && tmp.y > (c.y || 0) - .5 && tmp.y < (c.y || 0) + 1.9) return false; } return true; };
    const side = new V().crossVectors(d, UP); if (side.lengthSq() < .01) side.set(1, 0, 0); side.normalize(); const f = new V().crossVectors(UP, side).normalize(); let best = null, s = -1e9;
    for (const [a, up, k] of spots) for (const m of [1, -1]) for (const far of [near, near * .72]) {
      const e = mid.clone().addScaledVector(f, Math.cos(a) * far).addScaledVector(side, Math.sin(a) * far * m); e.y += up; e.y = Math.max(e.y, world.floor(e.x, e.z, e.y + .5) + low); if (![mid, ...see].every(q => free(e, q))) continue; const look = mid.clone().sub(e).normalize(); let v = k + (far === near ? 1.5 : 0) + Math.random() * .3; for (const w of wave.list) { tmp.copy(w.p).sub(e); const l = tmp.length(); if (tmp.dot(look) / l > .72 && l < 46) v += .7; } if (v > s) { s = v; best = { e, m }; }
    }
    return best;
  }
  function roll(kind, mid, d, long, near, spots, slow, see, low) { if (!films) return false; const at = stand(mid, d, spots, near, see, low); if (!at) return false; shot = { kind, t: 0, long, slow, mid: mid.clone(), eye: at.e, turn: at.m * (kind === 'hit' ? .3 : .3), d: d.clone() }; snd.noise?.('lowpass', 260, 40, long, .5); return true; }

  /* ---- walls ---- */
  const at = p => world.solid(p.x, p.y + 1, p.z);
  // Which way the wall faces here. from: a point just outside it.
  function facing(from, back) { const q = from.clone(), n = new V(); world.push(q, .8, 1.7); n.copy(q).sub(from).setY(0); if (n.lengthSq() < 1e-4) n.copy(back).setY(0); if (n.lengthSq() < 1e-4) n.set(0, 0, 1); n.normalize(); if (Math.abs(n.x) > .97) n.set(Math.sign(n.x), 0, 0); if (Math.abs(n.z) > .97) n.set(0, 0, Math.sign(n.z)); return n; }
  // From one side of a wall to the other, between a and b. o keeps count.
  function through(o, a, b, R) {
    const now = at(b); if (now === !!o.inside) return false; const out = !now, u = a.clone(), v = b.clone(), way = b.clone().sub(a).normalize(); for (let i = 0; i < 5; i++) { tmp.lerpVectors(u, v, .5); (at(tmp) === now ? v : u).copy(tmp); }
    if (!out) { let deep = 0; while (deep < 3.5 && at(tmp.copy(v).addScaledVector(way, deep + .5))) deep += .5; o.thin = deep < 2.5; } o.inside = now; if (o.thin) { if (!out) { wreck().rubble(v.clone(), 3, .6, 8, .4); snd.hit?.(.5); } return false; }
    const free = (out ? v : u).clone(), n = facing(free, out ? way : tmp.copy(way).negate()), p = free.clone().addScaledVector(n, -.14); p.y += 1; const flat = Math.abs(way.y) < .86;
    const hole = flat && wreck().pierce(p, n, R, era()); if (!hole) { wreck().rubble(p.clone(), 8, 1.5, 10, .8); wreck().smoke(p.clone(), 5, 4, 5, 2); if (!flat) wreck().crater(free, 3.4, era()); } ring(p, way, R * 2.6, .6); wreck().jolt(.4, p); snd.boom?.(.8); if (era() !== 1) snd.glass?.(); snd.hit?.(1); o.walls++; if (!out) { o.houses++; o.door = hole || null; broke(); return true; }
    // Out again: you can look right through, or the tower comes down.
    const push = tmp.copy(o.d).multiplyScalar(60).setY(0).clone(), door = o.door; o.door = null; if (o.kind === 'free' && (wreck().twice(u, push, era()) || !(hole && door) && wreck().fell(u, push, era()))) o.towers++; else if (hole && door) wreck().join(door, hole); return true;
  }
  // The rooms you see on the way, from where you went in.
  function rooms(p, d) { let l = 0; while (l < 64 && at(tmp.copy(p).addScaledVector(d, l + 1))) l++; const n = Math.min(18, Math.floor((l - 1) / 4)); bore.count = Math.max(0, n); if (n < 1) return; Q.setFromUnitVectors(tmp.set(0, 0, 1), d); if (Math.abs(d.y) < .9) { M4.lookAt(S.set(0, 0, 0), side.copy(d).negate(), UP); Q.setFromRotationMatrix(M4); } for (let i = 0; i < n; i++) bore.setMatrixAt(i, M4.compose(tmp.copy(p).addScaledVector(d, 2.6 + i * 4).setY(p.y + 1 + d.y * (2.6 + i * 4)), Q, S.set(1, 1, 1))); bore.instanceMatrix.needsUpdate = true; bore.visible = true; dark = .1; }

  /* ---- on foot ---- */
  const feet = createStride(place, pl, deep), maze = (p, pad) => deep() || inWarren(p, pad); let knew = false;
  function sprint() {
    const d = ahead(new V()).setY(0).normalize(); fly(false); on = { kind: 'run', towers: 0, t: 0, d, left: 1, inside: false, thin: false, walls: 0, houses: 0, panes: 0, run: 0, dust: 0, loud: 0 }; feet.begin(on, 8); const c = pl.p.clone().setY(pl.p.y + 1), tame = maze(pl.p, 8); thunder(.8); if (!deep()) wreck().jolt(.4, pl.p); if (!deep()) blow(c, d, tame ? 12 : 26, .4, tame ? 0 : 36, .85);
    if (!deep() && roll('burst', c.setY(c.y - .25), d, 1.5, 5.2, [[.7, .3, 2], [1.1, .5, 1.8], [1.5, .3, 1.3], [2.4, 1, .5]], .15, [], .35)) { wave.film = true; wave.long = 1.4; shot.set = true; } else ring(c, d, 9, .6);
    if (!knew) { knew = true; hint(near3('Keep holding Boost and steer. Run at a wall and you run up it. Up jumps, and once more in the air takes off.', `Keep holding ${key('run')} and steer with the mouse. Run at a wall and you run up it. ${key('up')} jumps, and once more in the air takes off.`, `Keep holding ${btn('run') || 'boost'} and steer. Run at a wall and you run up it. ${btn('up') || 'Jump'} jumps, and once more in the air takes off.`), 4.5); }
  }
  // What the feet report: a new surface, the top of a house, its far edge, a landing.
  function heard(what, o, hit = 0) {
    const p = tmp.copy(o.c).clone(), hard = what === 'land' ? clamp(hit / 40, .25, 1) : .4; if (deep()) return snd.hit?.(hard * .6); ring(p.clone().addScaledVector(o.n, .3), o.n, what === 'land' ? 3 + hard * 5 : 3.4, .45); snd.hit?.(hard * .8); wreck().jolt(hard * .3, p); if (o.alley) return; wreck().rubble(p.clone().addScaledVector(o.n, .3), 3, .8, 6, .4); wreck().smoke(p, 3, 2, 4, 1.6); if (what === 'land' && hit > 34) wreck().crater(p, 2.6, era());
  }
  function dash1(dt, held, x, up) {
    const o = on, p = o.c; o.t += dt; o.left = Math.max(0, o.left - dt / FAR); o.loose = held ? 0 : (o.loose || 0) + dt; feet.step(o, dt, x, up, gear.foot, heard, (q, a, b) => { if (through(q, a, b, 2.4) && q.inside) rooms(b, q.d); });
    if ((o.loud -= dt) < 0) { o.loud = .3; snd.noise?.('lowpass', 420, 90, .22, .16); }
    if (!o.air && (o.dust += o.sp * dt) > 6) { o.dust = 0; if (!deep()) wreck().smoke(p.clone().addScaledVector(o.n, .2), 1, .6, 2, .9, .4); }
    if (!maze(p, 26) && !o.inside && (o.run += o.sp * dt) > 8) { o.run = 0; const n = wreck().sonic(p.clone().addScaledVector(o.n, 1), Math.abs(o.d.y) > .6 ? new V().crossVectors(o.n, UP) : o.d, 25, era()); o.panes += n; if (n && era() !== 1 && (o.glass = (o.glass || 0) - 1) < 0) { o.glass = 3; snd.glass?.(); } }
    if ((!o.left || o.loose > .14 && o.t > LEAST) && !o.inside) stop();
  }
  // From your feet into the air at the same speed, and back down again. What is left of the charge stays what it is.
  function rise() { const o = on, d = ahead(new V()); d.y = Math.max(d.y, .3); if (Math.hypot(o.d.x, o.d.z) > .3 || o.air) { const f = o.air ? o.v : o.d; d.x = f.x; d.z = f.z; d.setY(0).setLength(.95); d.y = Math.max(.3, Math.sin(pl.pitch)); } d.normalize(); if (o.n.y < -.5) d.y = -.1; pl.p.addScaledVector(o.n, .3); pl.pitch = Math.max(pl.pitch, .28); fly(true); Object.assign(o, { kind: 'free', d, inside: at(pl.p), thin: false, run: 0, t: LONG * (1 - Math.max(.38, o.left)) }); shot = null; const c = pl.p.clone().setY(pl.p.y + 1); ring(c, d, 9, .6); ring(c, d, 5, .4); thunder(.7); wreck().jolt(.35, pl.p); }
  // high: you were properly up in the air. Then the ground takes you whether or not you have learned to set off from it.
  function touch() { const o = on, left = Math.max(.3, 1 - o.t / LONG), d = o.d.clone(), hit = -d.y * SPEED; fly(false); pl.p.y = world.floor(pl.p.x, pl.p.z, pl.p.y + .5); Object.assign(o, { kind: 'run', left, d, dust: 0, loud: 0, loose: 0, inside: false }); feet.begin(o, SPEED * .7); heard('land', o, Math.min(60, hit)); }

  /* ---- free flight ---- */
  const ahead = out => { const c = Math.cos(pl.pitch); return out.set(-Math.sin(pl.yaw) * c, Math.sin(pl.pitch), -Math.cos(pl.yaw) * c); };
  function free() {
    const d = ahead(new V()); if (pl.p.y - world.floor(pl.p.x, pl.p.z, pl.p.y + .3) < 1.5 && d.y < .03) d.setY(.03).normalize(); fly(true); on = { kind: 'free', towers: 0, t: 0, d, inside: at(pl.p), thin: false, walls: 0, houses: 0, panes: 0, run: 0 }; pl.p.y += .4; thunder(); const c = pl.p.clone().setY(pl.p.y + 1); wreck().jolt(.5, pl.p); blow(c, d, 34, .4, 44); if (roll('burst', c, d, 1.5, 6.4, [[.5, .7, 2], [.85, 1.2, 1.7], [1.3, .6, 1.1], [2.3, 1.6, .4]], .15)) { wave.film = true; wave.long = 1.4; } else ring(c, d, 11, .7);
    if (!told) { told = true; hint(near3('Faster than sound! Keep holding Boost and steer. Nothing stops you, but the police will hear about it.', `Faster than sound! Keep holding ${key('run')} and steer with the mouse. Nothing stops you, but the police will hear about it.`, `Faster than sound! Keep holding ${btn('run') || 'boost'} and steer. Nothing stops you, but the police will hear about it.`), 5); }
  }
  function cruise(dt, held) {
    const o = on, p = pl.p; o.t += dt; o.d.lerp(ahead(look), 1 - Math.exp(-dt * 3.4)).normalize(); const go = SPEED * Math.min(1, .35 + o.t * 3.5) * dt, n = Math.ceil(go / STEP), h = go / n;
    for (let i = 0; i < n; i++) {
      const a = p.clone(); p.addScaledVector(o.d, h); const f = Math.max(world.base(p.x, p.z, p.y), 0) + .5; if (p.y < f) { p.y = f; if (o.d.y < (o.high ? 0 : -.04) && (gear.stride || o.high) && !o.inside && !xeno().active) return touch(); } else if (p.y > f + 3) o.high = true; if (p.y > 318) p.y = 318; if (through(o, a, p, 2.4) && o.inside) rooms(p, o.d);
      if ((o.run += h) > 7) { o.run = 0; if (!o.inside) o.panes += wreck().sonic(p, o.d, 25, era()); }
    }
    pl.v.copy(o.d).multiplyScalar(SPEED); if ((o.t > LONG || !held && o.t > LEAST) && !o.inside) stop();
  }

  /* ---- the strike ---- */
  const strong = a => a.big || a.kind === 'captain' || a.kind === 'soldier' || a.d.hp / (a.scale || 1) >= STRONG;
  function target() { let best = null, s = -1e9; ahead(look); for (const a of xeno().foes) { if (!xeno().live(a) || a.st === 'led') continue; const d = tmp.copy(a.p).sub(pl.p).length(); if (d > REACH) continue; const w = (strong(a) ? 160 + a.hp * .4 : 0) - d + 45 * tmp.dot(look) / (d || 1); if (w > s) { s = w; best = a; } } return best; }
  function strike(a) { shot = null; fly(true); on = { kind: 'strike', part: 'in', a, t: 0, d: a.p.clone().sub(pl.p).normalize(), inside: at(pl.p), thin: false, walls: 0, houses: 0, panes: 0, run: 0, hit: new Set() }; thunder(.9); const c = pl.p.clone().setY(pl.p.y + 1); snd.whoosh?.(true); blow(c, on.d, 24, .35, 28, .8); if (roll('burst', c, on.d, .8, 5.6, [[.6, .6, 2], [1, 1, 1.6], [1.5, .6, 1], [2.4, 1.4, .4]], .15)) { wave.film = true; wave.long = .8; } else ring(c, on.d, 7, .5); }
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
  // While the picture stands still: fist against armour, and both of you creep forward.
  function hold(dt) { const o = on, a = o.a, u = shot.t / shot.long, k = SHOVE * u * u; a.st = 'led'; a.p.copy(o.from).addScaledVector(o.way, k); a.v.set(0, 0, 0); a.face = Math.atan2(-o.way.x, -o.way.z); pl.p.copy(a.p).addScaledVector(o.way, -(a.r + .8)); pl.p.y = a.p.y + a.h * .55 - 1; pl.v.copy(o.way).multiplyScalar(30); xeno().me.safe = Math.max(xeno().me.safe, .6); }
  function charge1(dt) {
    const o = on, a = o.a, p = pl.p, X = xeno(); if (!X.active || !X.foes.includes(a) || !X.live(a) && o.part !== 'past') return stop(); X.me.safe = Math.max(X.me.safe, .6); X.me.atk = null; X.me.next = 0; o.t += dt;
    if (o.part === 'in' || o.part === 'past') {
      const aim = look.copy(a.p); aim.y += Math.max(0, a.h * .55 - 1); if (o.part === 'in') o.d.copy(aim).sub(p).normalize(); const left = o.part === 'in' ? aim.distanceTo(p) : 9 - o.run, go = Math.min(150 * dt, Math.max(0, left - (o.part === 'in' ? a.r * .8 : 0))), n = Math.ceil(go / STEP) || 1; for (let i = 0; i < n; i++) { const u = p.clone(); p.addScaledVector(o.d, go / n); const f = world.base(p.x, p.z, p.y); if (p.y < f) p.y = f; through(o, u, p, 2); } o.run += go; pl.v.copy(o.d).multiplyScalar(110); hitAll(o, 2.2);
      if (o.part === 'past') { if (left < .6 && !o.inside || o.run > 40) { world.push(p, .4, 1.8); stop(); } return; } if (o.t > 1.5) return stop(); if (left > a.r + 1.2) return;
      const big = strong(a); a.guard = 0; X.burst(tmp.copy(a.p).setY(a.p.y + a.h * .6), 34, '#ffd9a0', 14, 8, 1.8); thunder(.8); const way = o.d.clone().setY(o.d.y * .4).normalize(), mid = a.p.clone().setY(a.p.y + a.h * .55).addScaledVector(way, -(a.r + .2)), me = mid.clone().addScaledVector(way, -.9), size = Math.max(4, a.h * .95 + a.r), film = big && roll('hit', mid, way, 1.6, size, [[1.57, .5, 2], [1.75, .8, 1.9], [2, 1, 1.6], [1.4, 1, 1.5], [2.3, 1.6, 1], [1.57, 3, .8], [2, 4, .6]], .035, [me], 1.1); if (!film) ring(mid, o.d, 8, .6); X.jolt(film ? 0 : .13, .4); blow(mid, o.d, film ? 24 : 18, .4, film ? 26 : 12); if (film) { wave.film = true; wave.long = 1.5; o.way = way; o.from = a.p.clone(); a.v.set(0, 0, 0); }
      if (!big) { X.damage(a, 60, p, 'away', 2); o.part = 'past'; o.run = 0; return; }
      const r = route(a); bite(a, 40); if (!X.live(a)) return stop(); o.part = 'carry'; o.t = 0; if (film) r.pts[0] = r.pts[0].clone().addScaledVector(way, SHOVE); o.path = new THREE.CatmullRomCurve3(r.pts, false, 'centripetal'); o.size = o.path.getLength(); o.long = clamp(o.size / 44, .35, 1.9); o.r = r; o.eye = seat(r); o.q = a.p.clone(); o.inside = at(a.p); o.thin = false; a.st = 'led'; a.lead = b => on?.a === b; return;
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
    const o = on; if (!o) return; if (o.kind !== 'strike') flush(); shot = null; on = null; if (o.a?.st === 'led') { o.a.lead = null; o.a.st = 'chase'; o.a.t = 0; o.a.cd = 1; o.a.air = true; } charge = o.kind === 'run' ? o.left * .9 : 0; rest = o.kind === 'strike' ? REST : REFILL;
    if (o.kind === 'run') { feet.end(o); if (pl.ground) { if (!deep()) wreck().smoke(pl.p.clone(), 4, 2, 5, 1.8); snd.noise?.('bandpass', 900, 200, .4, .2, .8); } done(o); } else if (o.kind === 'free') { pl.v.copy(o.d).multiplyScalar(Math.min(gear.top, 48)); snd.noise?.('bandpass', 1500, 200, .6, .16, .8); } else pl.v.set(0, 0, 0); done(o);
  }

  const api = {
    get shot() { return shot; }, get films() { return films; }, set films(v) { films = v; if (!v) shot = null; },
    // Real time in, the time that passes for everybody out.
    film(dt) { if (!shot) return dt; const s = shot; s.t += dt; if (s.t >= s.long) { shot = null; return dt; } const u = clamp((s.t / s.long - .74) / .26, 0, 1); return dt * lerp(s.slow, 1, u * u); },
    // Puts the camera there.
    frame(cam) { const s = shot, u = s.t / s.long, k = u * u * (3 - 2 * u), a = s.turn * (k - .5), c = Math.cos(a), n = Math.sin(a); look.copy(s.eye).sub(s.mid).multiplyScalar(s.kind === 'hit' ? 1.08 - .16 * k : (.96 + .1 * k) * (s.at ? lerp(.5, .95, clamp((s.t - s.at) / .5, 0, 1) ** .6) : 1)); cam.position.set(s.mid.x + look.x * c - look.z * n, s.mid.y + look.y, s.mid.z + look.x * n + look.z * c); cam.up.set(0, 1, 0); cam.lookAt(s.mid); const f = (s.kind === 'hit' ? 52 : 64) + (cam.aspect < .8 ? 16 : 0); if (Math.abs(cam.fov - f) > .05) { cam.fov = f; cam.updateProjectionMatrix(); } },
    get wave() { return wave; }, spread, puff(p, r) { ring(tmp.copy(p).setY(p.y + .2).clone(), UP, r, .5); wreck().smoke(p.clone(), 4, 1.6, 4, 1.5); },
    // For whoever lets go of a lot at once where they stand (js/surge.js): a wave that takes the windows with it, and a shot of it. at: seconds into the shot
    // when the view draws back.
    burst(p, d, { far = 30, rays = 40, k = 1, col } = {}) { blow(p, d, far, .55, rays, k, col); if (shot) { wave.film = true; wave.long = 1.3; } wreck().jolt(.5, p); },
    shoot(kind, p, d, long, near, spots, slow, at = 0) { if (on || shot || !roll(kind, p, d, long, near, spots, slow)) return false; shot.at = at; return true; },
    // Fist first. Says how far the body leans, or null if you stand as you like.
    pose(q) { if (on?.kind === 'run') return feet.pose(q, on, shot?.set ? shot.t / shot.long : null); if (on?.kind !== 'strike' && !shot || shot && shot.kind !== 'burst' && shot.kind !== 'hit') return null; const hit = shot?.kind === 'hit', d = on?.d || shot.d; if (shot?.kind === 'burst') { const k = Math.min(1, shot.t / shot.long * 1.6); q.fill(0); q[0] = .5 * k; q[3] = .5 * k; q[1] = .5; q[4] = -.5; q[2] = q[5] = -.7; q[6] = -1.1 * k; q[7] = 1.7 * k; q[8] = .25; q[9] = .5; q[11] = .25; q[20] = q[21] = 1; q[24] = .8; return .35 + .5 * k; } q.fill(0); q[3] = hit ? -2.62 : -2.75; q[4] = -.04; q[5] = -.05; q[0] = .55; q[1] = .35; q[2] = -1.5; q[6] = -.55; q[7] = 1.2; q[8] = .15; q[9] = .25; q[12] = .3; q[16] = -.5; q[20] = q[21] = 1; q[24] = 1; q[25] = .8; return 1.12 - Math.asin(clamp(d.y, -1, 1)) * .8; },
    // The run: which way your head points and where your eyes are. Null if you do not run.
    get run() { return on?.kind === 'run' ? on : null; }, eyes: (o, out) => { out.copy(o.c).addScaledVector(o.n, .95).add(o.slip); return out.addScaledVector(o.up, .65); }, place: (hero, lean) => feet.place(on, hero, lean),
    // Jump: off the surface, and once more to take off. now: at once
    leap(now) { const o = on; if (o?.kind !== 'run' || o.inside) return; if (shot) shot = null; if (o.air || now) { if (deep()) { stop(); off(); } else rise(); } else { feet.leap(o); snd.whoosh?.(true); ring(o.c, o.n, 4, .4); } },
    get on() { return on; }, get charge() { return on ? on.kind === 'run' ? on.left : 0 : charge; }, set charge(v) { charge = v; }, get eye() { return on?.eye || null; }, get focus() { return on?.q; }, REST,
    // Boost was pressed. The second time in a row it goes off.
    tap(can) { if (clock - tapped > .34) { tapped = clock; return false; } tapped = -9; return api.go(can); },
    // can: true, or the reason why not ('' to say nothing).
    go(can) {
      if (on) return false; if (can !== true) { if (can) hint(can, 2.4); return false; } if (charge < 1) { hint(`Mach boost is still charging. ${Math.ceil((1 - charge) * rest)} seconds.`, 1.6); return false; }
      if (!xeno().active) { gear.stride && pl.ground && !pl.fly ? sprint() : free(); return true; } const a = xeno().mode === 'fight' && target(); if (!a) { hint('Nobody close enough for a mach strike.', 1.8); return false; } strike(a); return true;
    },
    // Once a frame before you are moved. True: it moves you itself. dt: your time. held: boost is still down
    // x: how far you push to the side, up: jump is down
    step(dt, held, x = 0, up = false) { if (!on) return false; if (on.kind === 'run') { if (xeno().active) { stop(); return false; } const s = shot?.set ? shot.t / shot.long : 1; if (s < .62) { pl.v.set(0, 0, 0); pl.ground = true; } else dash1(dt, held, x, up); return true; } if (shot?.kind === 'burst') { pl.v.copy(on.d).multiplyScalar(4); pl.p.addScaledVector(pl.v, dt); return true; } if (shot?.kind === 'hit' && on.from) { hold(dt); return true; } if (on.kind === 'free') cruise(dt, held); else charge1(dt); return true; },
    cancel() { shot = null; if (on) { on.inside = false; stop(); } bore.visible = false; },
    update(dt) { clock += dt; if (!on && charge < 1) { charge = Math.min(1, charge + dt / rest); if (charge === 1) snd.tick?.(true); } },
    draw(dt, t, cam) {
      const p = pl.p, fast = !!on; cone += ((fast ? 1 : 0) - cone) * Math.min(1, dt * (fast ? 14 : 5)); veil.visible = cone > .02 && !on?.eye && !shot;
      shell.visible = skirt.visible = wave.on; if (wave.on) { const f = wave.k * (1 - wave.t / wave.long) ** .8 * (soft() ? .55 : 1); shell.position.copy(wave.p); shell.scale.setScalar(wave.r); shell.material.uniforms.k.value = f; const h = wave.p.y - wave.ground, low = h < wave.r; skirt.position.copy(wave.p); if (low) skirt.position.y = wave.ground + .15; skirt.scale.setScalar(Math.max(.1, low ? Math.sqrt(wave.r * wave.r - h * h) : wave.r)); skirt.visible = low; skirt.material.opacity = f * .7; } if (veil.visible) { const d = on ? on.air ? tmp.copy(on.v).normalize() : on.d : tmp.copy(pl.v).normalize(); veil.material.uniforms.k.value = cone * (soft() ? .6 : 1) * (on?.kind === 'run' ? on.alley ? .12 : .34 : 1); veil.material.uniforms.t.value = t; veil.position.copy(p).setY(p.y + 1); if (d.lengthSq() > .1) veil.quaternion.setFromUnitVectors(S.set(0, 0, 1), d); }
      for (const m of rings) if (m.visible) { const u = m.userData; u.t += dt; const k = u.t / u.long; if (k >= 1) { m.visible = false; continue; } m.scale.setScalar(.5 + u.r * (1 - (1 - k) ** 3)); m.material.opacity = .8 * (1 - k) ** 1.5; }
      if (bore.visible) { dark = on?.inside || at(tmp.copy(cam.position).setY(cam.position.y - 1)) && dark > -.4 ? Math.min(dark - dt * .3, .1) : dark - dt * 1.4; if (dark <= 0 && !on?.inside) bore.visible = false; }
      const show = on && on.kind !== 'strike' && !on.alley && !shot && !soft(); if (show) { side.crossVectors(on.d, UP).normalize(); if (side.lengthSq() < .1) side.set(1, 0, 0); const up = S.crossVectors(side, on.d).clone(), si = side.clone(); dash.forEach((q, i) => { q.z -= dt * 120; if (q.z < -34) { q.z += 68; q.a = Math.random() * TAU; } tmp.copy(p).setY(p.y + 1).addScaledVector(si, Math.cos(q.a) * q.r).addScaledVector(up, Math.sin(q.a) * q.r).addScaledVector(on.d, q.z); lines.set(i, tmp, on.d, 11, .035, .02, ICE, .8); }); lines.done(); } lines.mesh.visible = show;
    }
  };
  return api;
}
