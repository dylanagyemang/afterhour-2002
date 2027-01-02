// Bounties. Somebody with something in them is running through the city: along the pavements, up the walls, from roof to roof. The
// police ask you to bring them in, or you see them go by. They are a little faster than you, but a blast slows them down. Now and
// then they go at mach speed, and when they can they dive into B1 or into a club and hide. While you are after them they leave a
// faint trail, and in first person you see them through the walls. Once they hide, only visor vision tells them from the others,
// and only if nothing stands between you. Some of them are Goons with a bag that is not theirs: they leave a red trail and head home for the
// Warren, and their crew may come for them. In a club you pick people out one by one: js/search.js. What you throw at them is js/fling.js. js/cores.js borrows the way they run: see lend(). They also run through the Warren. The way they go is worked out one piece at a time, from the walls of the city itself.
import * as THREE from 'three';
import { Beams, clamp, glows, lerp, rng } from './core.js';
import { Jet, stride } from './jets.js';
import { pose as onFoot } from './afoot.js';
import { dressed, figure } from './people.js';
import { possessed } from './possessed.js';
import { robber } from './goons.js';
import { sees } from './loot.js';
import { opened } from './deeds.js';
import { RANGE, TRIPPED, createFling, settle as ground, sprawl, stumble } from './fling.js';
import { createSearch } from './search.js';
import { AGAIN, DODGE, createSlipaway } from './slipaway.js';
import { createRoutes, landing } from './routes.js';

const V = THREE.Vector3, ROADS = [-210, -126, -42, 42, 126, 210], TOP = 24, CLOSE = 16, PACE = 1.07, SLOW = 2.6, G = 30, FAR = 240, PING = 2, HIDE = 85, PAY = 140, NAMES = ['the Courier', 'the Tenant', 'the Usher', 'the Lodger', 'the Night Clerk', 'the Drummer'];
const PURPLE = new THREE.Color('#a45cff'), VIOLET = new THREE.Color('#c79aff'), ICE = new THREE.Color('#8fe6ff');
// The Goons on the run: who they are, how they dress and what they did.
const GANG = [['Deuce', 'lookout', 'emptied the till at Star Minicabs'], ['Half Dollar', 'trigger', 'held up a jeweller'], ['Razor', 'bottler', 'cleaned out a record shop'], ['Switch', 'lookout', 'lifted a crate of phones off a van'], ['Pockets', 'bottler', 'went through the coats at WERK 9'], ['Big Quarter', 'bruiser', 'walked off with a cash machine']], SOME = .45, HUES = [['#a45cff', '#c79aff', '#a03cff'], ['#ff3a24', '#ff8a6a', '#ff2a14']];

export function createBounty(scene, pl, store, { hint, snd, xeno, knock = () => {}, wreck = () => null, pay, fame, caughtTarget, near3, keys, clubs, plots, city, basement, alleys, shafts, floorOf, no: refuse, use, police, soft, films, cam, inWarren, inMall, focus, first, real, bounce, canWarp = () => false, intercept, goons = () => false, crew = () => {} }) {
  const panel = document.getElementById('plea'), box = document.getElementById('chase'), over = document.getElementById('sense'), tmp = new V(), dir = new V(), a3 = new V(), b3 = new V(), eye = new V();
  const jet = new Jet(9), own = { jet, p: jet.p, v: new V(), way2: 'run', stepped: 0, wall: null }; let a = own; const beams = new Beams(8), under = new Beams(8); for (const b of [beams, under]) { b.mesh.visible = false; b.mesh.frustumCulled = false; } scene.add(beams.mesh);
  let on = store.get('bounty', true), wait = 95 + Math.random() * 70, now = null, asking = false, W = null, visor = false, sense = 0;
  const F = createFling(scene, pl, { snd, cam, wreck, soft, near3 }), shots = F.shots, S = createSlipaway({ pl, focus, films, first, soft, snd }), L = createSearch(scene, { pl, cam, first, hint, snd });

  /* ---- the trail ---- */
  const N = 200, trail = { i: 0, last: new V(1e9, 0, 0), below: false }, tg = new THREE.BufferGeometry(), tp = new THREE.BufferAttribute(new Float32Array(N * 3).fill(-9999), 3), tb = new THREE.BufferAttribute(new Float32Array(N * 2).fill(-99), 2); tg.setAttribute('position', tp); tg.setAttribute('aB', tb);
  const tm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uH: glows.h, uK: { value: 0 }, uC: { value: new THREE.Color(.5, .24, .95) } }, vertexShader: 'uniform float uT,uH;attribute vec2 aB;varying float a;void main(){float u=(uT-aB.x)/13.;vec3 q=position;q.x+=sin(aB.x*7.+u*5.)*.16*u;q.y+=u*.7+sin(aB.x*3.)*.1;vec4 v=modelViewMatrix*vec4(q,1.);float d=-v.z;a=step(0.,u)*smoothstep(0.,.05,u)*pow(max(1.-u,0.),1.4)*smoothstep(.6,3.,d);gl_Position=projectionMatrix*v;gl_PointSize=min(aB.y*(1.+u*.9)*uH/max(d,.1),90.);}', fragmentShader: 'uniform float uK;uniform vec3 uC;varying float a;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(uC*pow(max(1.-r,0.),1.7)*a*uK,1.);}' });
  const wisp = new THREE.Points(tg, tm); wisp.frustumCulled = false; wisp.renderOrder = 4; wisp.visible = false; let clock = 0;
  let hues = HUES[0]; const tint = gang => { hues = HUES[gang ? 1 : 0]; PURPLE.set(hues[0]); VIOLET.set(hues[1]); gang ? tm.uniforms.uC.value.setRGB(.95, .16, .1) : tm.uniforms.uC.value.setRGB(.5, .24, .95); dome.material.uniforms.c.value.set(hues[0]); rim.material.color.set(hues[1]); pull.material.color.set(hues[1]); };
  const puff = (p, s = .9) => { const i = trail.i++ % N; tp.setXYZ(i, p.x, p.y + .95, p.z); tb.setXY(i, clock, s); tp.needsUpdate = tb.needsUpdate = true; };
  function mark() { const d = trail.last.distanceTo(a.p); if (d < .95) return; if (d < 30) for (let k = .95; k < d; k += .95) puff(b3.lerpVectors(trail.last, a.p, k / d), .8 + Math.random() * .4); trail.last.copy(a.p); }

  /* ---- finding a way ---- */
  const world = () => now?.under && basement() ? basement().world : city, body = (w, x, y, z) => w.solid(x, y + .75, z) || w.solid(x, y + 1.6, z);
  // Can somebody run from here to there, hopping over what is low? Gives the ground along the way, or nothing.
  function walk(w, p, x, z) {
    const l = Math.hypot(x - p.x, z - p.z), n = Math.max(1, Math.ceil(l / .55)); let y = p.y; for (let i = 1; i <= n; i++) { const k = i / n, X = lerp(p.x, x, k), Z = lerp(p.z, z, k), f = w.floor(X, Z, y + 1.35); if (f < y - 1.6 || w.solid(X, f + 1.5, Z) || w.solid(X, f + .8, Z)) return null; y = f; } return new V(x, y, z);
  }
  // A leap: how long it takes, and whether anything is in the way.
  function arc(w, p, q, speed) {
    const flat = Math.hypot(q.x - p.x, q.z - p.z), h = q.y - p.y, T = Math.max(flat / speed, h > 0 ? .55 + Math.sqrt(2 * h / G) : .5, h < -2 ? Math.sqrt(-2 * (h - 3) / G) : 0), vy = h / T + G * T / 2, n = Math.ceil(flat + Math.abs(h)) + 6;
    for (let i = 1; i < n; i++) { const t = T * i / n, k = i / n, y = p.y + vy * t - G * t * t / 2; if (body(w, lerp(p.x, q.x, k), y + (k > .85 ? .5 : 0), lerp(p.z, q.z, k))) return null; } return { T, vy };
  }
  const banned = (x, z) => inWarren({ x, y: 1, z }) || inMall({ x, y: 1, z }) || Math.abs(x) > 300 || Math.abs(z) > 285, LANE = [8.4, -8.4, 7.2, -7.2, 5.5, -5.5, 3, -3];
  const R = createRoutes({ walk, arc, body, banned, plots });
  // How good a place is to run to: away from you, but somewhere you can still follow.
  function worth(x, y, z) { const d = Math.hypot(x - pl.p.x, z - pl.p.z), me = Math.hypot(a.p.x - pl.p.x, a.p.z - pl.p.z), way = ((x - a.p.x) * (a.p.x - pl.p.x) + (z - a.p.z) * (a.p.z - pl.p.z)) / ((Math.hypot(x - a.p.x, z - a.p.z) || 1) * (me || 1)); if (now.home) { const h = now.home; if (now.mode === 'roam') return 40 - Math.hypot(x - h.x, z - h.z) * .3 + Math.random() * 22; } if (now.mode === 'pass') return 20 - Math.abs(d - 42) * .5 + Math.random() * 16; return Math.min(d, 90) * .22 + way * 17 + Math.random() * 13 - (now.been && Math.hypot(x - now.been.x, z - now.been.z) < 25 ? 14 : 0) - Math.max(0, Math.hypot(x, z) - 235) * .2 + (now.lure && !(now.maze > 0) ? 34 - Math.hypot(x + 224, z - 140) * (now.gang ? .3 : .16) : 0); }
  function streets(w, out) {
    const lanes = now.under ? [0, 2.4, -2.4, 3.6, -3.6] : LANE; for (const X of ROADS) for (const Z of ROADS) {
      const far = Math.hypot(X - a.p.x, Z - a.p.z); if (far < 12 || far > 122 || !now.under && banned(X, Z)) continue; if (Math.min(Math.abs(X - a.p.x), Math.abs(Z - a.p.z)) > 14) continue; // along one street at a time
      out.push({ s: worth(X, 0, Z), make() { for (const o of lanes) for (const u of lanes.slice(0, 4)) { const q = walk(w, a.p, X + o, Z + u); if (q) return [{ kind: 'run', to: q }]; } return null; } });
    }
  }
  const nearest = (p, m) => [clamp(a.p.x, p.x - p.wd / 2 + m, p.x + p.wd / 2 - m), clamp(a.p.z, p.z - p.d / 2 + m, p.z + p.d / 2 - m)];
  function walls(w, out) { // up the side of something not too high
    for (const p of plots()) {
      const near = Math.max(Math.abs(p.x - a.p.x) - p.wd / 2, Math.abs(p.z - a.p.z) - p.d / 2); if (near > 30 || p.h < 9 || banned(p.x, p.z) || !p.up && p.h > 72) continue;
      out.push({ s: worth(p.x, p.h, p.z) + 7 + (now.climbs ? -now.climbs * 3 : 4), make() {
        for (let k = 0; k < 4; k++) { const e = (k + (a.p.x > p.x ? 1 : 0)) % 4, n = [[0, 1], [1, 0], [0, -1], [-1, 0]][e], half = e % 2 ? p.wd / 2 : p.d / 2, wide = (e % 2 ? p.d : p.wd) / 2 - 2; if ((a.p.x - p.x) * n[0] + (a.p.z - p.z) * n[1] < half + .4) continue;
          for (const s of [0, .45, -.45, .8, -.8]) { const x = p.x + n[0] * (half + .5) + n[1] * s * wide, z = p.z + n[1] * (half + .5) + n[0] * s * wide, X = x - n[0] * 1.9, Z = z - n[1] * 1.9, top = w.floor(X, Z, 60); if (top < 8 || top > 58) continue; const foot = walk(w, a.p, x, z); if (!foot) continue; let ok = true; for (let y = foot.y + .5; ok && y < top + 1.8; y += .9) if (w.solid(x, y, z) || y < top - .5 && !w.solid(X, y, Z)) ok = false; if (ok && !body(w, X, top, Z) && (R.leads(w, tmp.set(X, top, Z).clone()) || now.boxed > 2)) return [{ kind: 'run', to: foot }, { kind: 'climb', to: new V(x, top - .15, z), wall: { x: n[0], z: n[1] } }, { kind: 'over', to: new V(X, top, Z) }]; } } return null; } });
    }
  }
  function roofs(w, out) { // on to the next roof or up the side of a taller one, and down to the street only after a few of them
    const own = plots().find(p => Math.abs(a.p.x - p.x) < p.wd / 2 && Math.abs(a.p.z - p.z) < p.d / 2), more = (now.roofs || 0) < (now.want ||= 2 + Math.random() * 4 | 0), been = now.trod ||= [];
    for (const h of R.hops(w, a.p)) out.push({ s: worth(h.to.x, h.to.y, h.to.z) + (more ? 34 : 6) - (h.wall ? 5 : 0) - been.filter(q => q.distanceTo(h.to) < 11).length * 22, make: () => h.legs });
    for (const X of ROADS) for (const Z of ROADS) for (const [ox, oz] of [[0, 8], [0, -8], [8, 0], [-8, 0], [30, 0], [0, 30], [-30, 0], [0, -30]]) { const x = X + ox, z = Z + oz; if (Math.hypot(x - a.p.x, z - a.p.z) > 46 || banned(x, z)) continue; out.push({ s: worth(x, 0, z) - 5 + (now.roofs || 0) * 3, make() { const y = w.floor(x, z, 2), u = own ? clamp(x, own.x - own.wd / 2 + .9, own.x + own.wd / 2 - .9) : a.p.x, v = own ? clamp(z, own.z - own.d / 2 + .9, own.z + own.d / 2 - .9) : a.p.z; if (y > 1.6 || body(w, x, y, z)) return null; const e = walk(w, a.p, u, v), q = new V(x, y, z), j = e && arc(w, e, q, 19); return j && [{ kind: 'run', to: e }, { kind: 'leap', to: q, ...j }]; } }); }
  }
  // Somewhere to go to ground: a hatch down to B1, or a club.
  function holes(w, out) {
    if (now.under || a.p.y > 2) return; for (const [x, z, u, v] of shafts) if (Math.hypot(x - a.p.x, z - a.p.z) < 95) out.push({ s: 40 + Math.random() * 20 + (now.burrow ? 50 : 0), make() { const q = walk(w, a.p, x, z); return q && [{ kind: 'run', to: q }, { kind: 'sink', to: new V(x, q.y - 2.4, z), down: [u, v] }]; } });
    if (a === own) for (const c of clubs) if (!c.roof && c !== now.last && !c.wake && c.door.distanceTo(a.p) < 95) out.push({ s: 40 + Math.random() * 20, make() { const s = c.W(0, .2, 31, new V()), q = walk(w, a.p, s.x, s.z); return q && [{ kind: 'run', to: q }, { kind: 'run', to: c.W(0, .2, 23.4, new V()), loose: true, enter: c }]; } });
  }
  // A hatch or the door of a club so close by that nobody can stop them. Gives the way in from wherever they are by then, or nothing.
  function refuge() {
    if (a !== own || now.under || now.pit || a.p.y > 2 || lost(a.p)) return null; const l = []; for (const [x, z, u, v] of shafts) { const d = Math.hypot(x - a.p.x, z - a.p.z); if (d < CLOSE) l.push({ d, way() { const q = walk(city, a.p, x, z); return q && [{ kind: 'run', to: q }, { kind: 'sink', to: new V(x, q.y - 2.4, z), down: [u, v] }]; } }); }
    for (const c of clubs) { if (c.roof || c === now.last || c.wake || c.inside(a.p)) continue; const s = c.W(0, .2, 31, new V()), d = Math.min(Math.hypot(s.x - a.p.x, s.z - a.p.z), Math.hypot(c.door.x - a.p.x, c.door.z - a.p.z)); if (d < CLOSE) l.push({ d, name: c.name, way() { const q = walk(city, a.p, s.x, s.z); return q && [{ kind: 'run', to: q }, { kind: 'run', to: c.W(0, .2, 23.4, new V()), loose: true, enter: c }]; } }); }
    return l.sort((p, q) => p.d - q.d).find(o => o.way()) || null;
  }
  const inside = o => o.name ? `into ${o.name}` : 'down the hatch', bolt = (n, o) => () => { const l = o.way(); flee(n)(); if (!l) return; n.legs = l; n.bolt = true; n.free = 9; n.rest = n.stun = n.slow = 0; n.trip = null; begin(); hint(`Too close to a way out! They get away from you and run ${inside(o)}.`, 3.5); };

  /* ---- in the Warren ---- */
  // They run in from the street and through its alleys, over the walkways and up the walls, by the net people on foot use in js/alleys.js.
  const lost = p => inWarren(p) && p.y < 56, doors = []; let net = null;
  function learn() { // the ways in: a point of the net at the edge, and a clear bit of street before it. Only on the sides towards the city
    if (net || !alleys.soon(city)) return; net = alleys.foot; net.points.forEach((p, n) => { if (!p.stand || p.y > 1.2) return; for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = p.x + x * 9, Z = p.z + z * 9; if (inWarren({ x: X, z: Z }, 1) || X < -330 || Z > 270) continue; const y = city.floor(X, Z, 2), o = new V(X, y, Z); if (y > 1 || body(city, X, y, Z)) continue; const q = walk(city, o, p.x, p.z); if (q && Math.abs(q.y - p.y) < .6) doors.push({ n, at: p, out: o }); } });
  }
  function entrances(w, out) {
    if (a !== own || !net || now.maze > 0) return; for (const o of doors) { const d = Math.hypot(o.out.x - a.p.x, o.out.z - a.p.z); if (d < 125) out.push({ s: 34 + Math.random() * 14 - d * .06, make() { const q = walk(w, a.p, o.out.x, o.out.z); return q && [{ kind: 'run', to: q }, { kind: 'run', to: o.at.clone() }]; } }); }
  }
  // Points of the net as things to do: run, up a wall, over an edge, or a drop.
  function follow(w, pts) {
    const l = []; let p = a.p.clone(); for (let i = 0; i < pts.length; i++) {
      let q = pts[i]; if (q.stand && Math.abs(q.y - p.y) < .7) { let to = walk(w, p, q.x, q.z); if (to) { while (pts[i + 1]?.stand) { const m = pts[i + 1], t = Math.abs(m.y - p.y) < .7 && net.can(p, m) && walk(w, p, m.x, m.z); if (!t) break; to = t; i++; } if (Math.hypot(to.x - p.x, to.z - p.z) > .3) l.push({ kind: 'run', to }); p = to; continue; } }
      if (q.y > p.y + .5 && !q.stand && q.n) { l.push({ kind: 'climb', to: q.clone(), wall: { x: -q.n.x, z: -q.n.z } }); p = q; continue; }
      while (q.y < p.y - .5 && pts[i + 1] && pts[i + 1].y < q.y - .5 && Math.hypot(pts[i + 1].x - q.x, pts[i + 1].z - q.z) < 2.7) q = pts[++i]; const j = Math.abs(q.y - p.y) > .7 || Math.hypot(q.x - p.x, q.z - p.z) > 5 ? arc(w, p, q, 11) : null; l.push(j ? { kind: 'leap', to: q.clone(), ...j } : { kind: 'over', to: q.clone() }); p = q;
    } return l;
  }
  // With you right behind them: any way that leads off somewhere, but not back past you.
  function deeper(s) {
    const mine = net.sweep(s), here = a.p.distanceTo(pl.p), tight = now.stuck > 1; let best = null, k = -1e9; for (let i = 0; i < 40; i++) { const n = net.any(), q = net.points[n], d = mine[n]; if (!q.stand || d < 6 || d > (tight ? 140 : 40)) continue; const v = q.distanceTo(pl.p) - a.p.distanceTo(q) * .4 - Math.abs(d - 16) * .8; if (v <= k) continue; const l = net.way(a.p, n); if (!l || !tight && l.slice(1, 5).some(m => m.distanceTo(pl.p) < Math.min(here, 3))) continue; k = v; best = l; } return best;
  }
  function through() { // away from you, and out again after a while
    const w = city, s = net.find(a.p), field = net.sweep(net.find(pl.p)); if (!now.deep) { now.deep = now.t; now.stay = 26 + Math.random() * 22; if (now.mode === 'chase') hint(now.gang ? 'They have made it home to the Warren! Follow the red trail through the alleys.' : 'They run into the Warren! Follow the trail through the alleys.', 4); }
    if (now.t - now.deep > now.stay) { const mine = net.sweep(s); let best = null, k = -1e9; for (const o of doors) { const v = field[o.n] - mine[o.n] * 1.1 + Math.random() * 3; if (mine[o.n] < 60000 && v > k) { k = v; best = o; } } if (best && k > -14) { const l = net.way(a.p, best.n); if (l) { now.legs = [...follow(w, l), { kind: 'run', to: best.out.clone() }]; return begin(); } } now.stay += 6; }
    const n = net.escape(a.p, field, tmp, 13); let l = n === s ? null : net.way(a.p, n); if (!l || l.length < 3) l = deeper(s) || l; if (l) now.legs = follow(w, l); if (!now.legs.length) { now.stuck = (now.stuck || 0) + 1; const q = net.points[s]; if (now.stuck > 5 && a.p.distanceTo(q) > .5) now.legs = [{ kind: 'over', to: q.clone() }]; else { now.rest = .35; return; } } else now.stuck = 0; begin();
  }
  // From anywhere in a club to its door, round the booth and the wall in the entrance.
  function way4out(c) { const q = tmp.copy(a.p).applyMatrix4(c.inv), x = q.x, z = q.z, s = x < 0 ? -1 : 1, l = []; if (z < 8.5) l.push([lerp(x, s * 8.6, .7), lerp(z, 10.4, .6)]); if (z < 11) l.push([s * 8.6, 11.2]); if (z < 15.5) l.push([s * 7.4, 15.6]); if (z < 19.5) l.push([s * 1.4, 19.6]); l.push([0, 23.4], [0, 31]); return l.map(([u, v]) => ({ kind: 'run', to: c.W(u, .2, v, new V()), loose: true })); }
  // You come after them through a hatch: they are not far from where you come out.
  function meet(close = 34) { if (close && a.p.distanceTo(pl.p) < close) return; const w = world(), y = w.floor(pl.p.x, pl.p.z, pl.p.y + 1), at = new V(pl.p.x, y, pl.p.z); for (const r of [24, 20, 28, 16, 12]) for (let i = 0, o = Math.random() * 6; i < 32; i++) { const q = walk(w, at, at.x + Math.sin(o + i * .196) * r, at.z + Math.cos(o + i * .196) * r); if (q) { a.p.copy(q); trail.last.copy(q); now.legs = []; now.cool = Math.max(now.cool, 7); return; } } }
  function plan() {
    const w = world(), out = [], high = !now.under && a.p.y > 2.2, room = !now.under && clubs.find(c => !c.roof && c.inside(a.p)); if (room) { now.legs = way4out(room); return begin(); } if (net && lost(a.p) && !now.under) { now.legs = []; return through(); } if (now.deep) { now.deep = 0; now.maze = 45; } now.been = a.p.clone(); now.legs = []; if (high) roofs(w, out); else { streets(w, out); if (!now.under) { walls(w, out); if (now.mode !== 'pass') R.alleys(w, a.p, out, worth); } if (now.mode === 'chase' && now.t > now.dive || now.burrow) holes(w, out); if (now.mode === 'chase' && now.t > 5) entrances(w, out); }
    out.sort((p, q) => q.s - p.s); let tries = 0, first = null; for (const o of out.slice(0, 40)) { if (tries++ > 22) break; const l = o.make(); if (l) { now.legs = l; first = o; break; } }
    if (!now.legs.length) { now.boxed = (now.boxed || 0) + 1; // boxed in: a jump to any clear bit of road close by
      for (let i = 0; i < 40; i++) { const r = 5 + i * .7, k = i * 2.4, x = a.p.x + Math.sin(k) * r, z = a.p.z + Math.cos(k) * r, y = w.floor(x, z, a.p.y + 3); if (y < a.p.y - 60 || body(w, x, y, z)) continue; const q = new V(x, y, z), j = arc(w, a.p, q, 13); if (j) { now.legs = [{ kind: 'leap', to: q, ...j }]; break; } } if (!now.legs.length) { now.stuck = (now.stuck || 0) + 1; now.rest = .4; if (now.stuck > 6) jump(); return; } }
    now.stuck = 0; const l = now.legs; if (l.some(q => q.kind === 'climb')) now.climbs = (now.climbs || 0) + 1; else if (first?.up) now.climbs = (now.climbs || 0) + 1; if (high && l.at(-1)?.to.y > 5) { now.roofs = (now.roofs || 0) + 1; (now.trod ||= []).push(a.p.clone()); if (now.trod.length > 6) now.trod.shift(); } else if (!high && l.at(-1)?.to.y > 5) { now.roofs = 0; now.want = 0; } else if (!high) now.climbs = now.roofs = 0; begin();
  }
  function jump() { const w = world(); let best = null, s = 1e9; for (const X of ROADS) for (const Z of ROADS) { if (!now.under && banned(X, Z)) continue; const y = w.floor(X, Z, now.under ? a.p.y + 2 : 2), d = Math.hypot(X - a.p.x, Z - a.p.z); if (d < s && !body(w, X, y, Z)) { s = d; best = new V(X, y, Z); } } if (best) a.p.copy(best); now.stuck = 0; trail.last.copy(a.p); }
  // Along a wall the whole body leans away from it. r.lean: how far, eased in and out.
  function leaning(r, dt) { const f = r.jet.face, on = r.way2 === 'side' && r.wall, s = on ? Math.sign(r.wall.x * Math.cos(f) - r.wall.z * Math.sin(f)) : 0; r.lean = (r.lean || 0) + (-s * .42 - (r.lean || 0)) * Math.min(1, dt * 11); return r.lean; }
  function begin() { const l = now.legs[0]; if (!l) return; l.from = a.p.clone(); l.t = 0; l.long = l.from.distanceTo(l.to); }

  /* ---- the shockwave ---- */
  // Come close and now and then they let one go: smoke gathers round them while a ring on the ground shows how far it will reach. Whoever is inside
  // it with nothing in between is thrown back, cannot move for half a second, and neither flies nor goes at mach speed for three.
  const NEAR = 10.5, REACH = 12.5, GATHER = .75, FRONT = 30, STUN = .5, JAM = 3, wave = { st: '', t: 0, r: 0, p: new V(), hit: false, next: 9, below: false, n: 0 }, me = { stun: 0, jam: 0, way: new V() };
  const skin = c => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 }, c: { value: new THREE.Color(c) } }, vertexShader: 'varying vec3 n,v,q;void main(){q=position;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform float k;uniform vec3 c;varying vec3 n,v,q;void main(){float e=1.-abs(dot(normalize(n),normalize(v)));gl_FragColor=vec4(c*k*(pow(e,3.)*.9+pow(e,1.2)*.14+.02),1.);}' });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 14, 0, Math.PI * 2, 0, Math.PI * .5), skin('#a45cff')), rim = new THREE.Mesh(new THREE.TorusGeometry(1, .012, 5, 72).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#c79aff', transparent: true, depthWrite: false })), pull = new THREE.Mesh(rim.geometry, rim.material.clone()); for (const m of [dome, rim, pull]) { m.visible = false; m.frustumCulled = false; m.renderOrder = 6; m.userData.wreck = true; }
  function gather() { Object.assign(wave, { st: 'gather', t: 0, r: 0, hit: false, below: now.under, next: 13 + Math.random() * 12 }); wave.p.copy(a.p); snd.warn?.(); snd.noise?.('bandpass', 240, 1100, GATHER, .22, 1.2); if (wave.n++ < 3) hint('They are gathering a shockwave. Drop back out of the ring, or put a wall in between!', 2.6); }
  function pulse(dt, d) {
    const w = wave; me.stun = Math.max(0, me.stun - dt); me.jam = Math.max(0, me.jam - dt); if (!w.st) { const l = now?.legs[0]; if (!now || now.mode !== 'chase') return; w.next -= dt * (d < 22 ? 1 : .3); if (w.next <= 0 && d < NEAR && now.under === now.pit && now.stun <= 0 && now.mach <= 0 && l && (l.kind === 'run' && !l.loose || l.kind === 'climb') && seen() && (w.next = .5) && Math.random() < .5) gather(); return; }
    w.t += dt; if (w.st === 'gather') { if (!now || now.mode !== 'chase' || now.stun > .2) { w.st = ''; return; } w.p.copy(a.p); if (w.t >= GATHER) { w.st = 'out'; w.t = 0; snd.boom?.(.7); snd.noise?.('lowpass', 1500, 70, .6, .4); if (!now.under) { xeno.burst(tmp.copy(w.p).setY(w.p.y + .4), 18, hues[0], 8, 3, 1.2); wreck()?.jolt(.25, w.p); } } return; }
    w.r = REACH * (1 - (1 - Math.min(1, w.t * FRONT / REACH / 1.6)) ** 1.6); const l = w.p.distanceTo(pl.p); if (!w.hit && now && now.mode === 'chase' && w.below === now.pit && l < REACH && l <= w.r + .3) { w.hit = true; if (sees(world(), eye.copy(w.p).setY(w.p.y + 1.1), tmp.copy(pl.p).setY(pl.p.y + 1.1))) thrown(); } if (w.t * FRONT / REACH / 1.6 >= 1.35) w.st = '';
  }
  function thrown() {
    me.stun = STUN; me.jam = JAM; me.way.copy(pl.p).sub(wave.p).setY(0); if (me.way.lengthSq() < .01) me.way.set(Math.sin(pl.yaw), 0, Math.cos(pl.yaw)); me.way.normalize(); F.clear(); knock(me.way); snd.hit?.(.9); snd.noise?.('lowpass', 900, 90, .5, .3); if (!now.under) xeno.burst(tmp.copy(pl.p).setY(pl.p.y + 1.1), 14, hues[1], 7, 4); hint(`Shockwave! No flying and no mach speed for ${JAM} seconds.`, JAM);
  }

  /* ---- running ---- */
  const seen = () => { return !!now && now.under === now.pit && sees(world(), eye.copy(pl.p).setY(pl.p.y + 1.6), tmp.copy(a.p).setY(a.p.y + 1.2)); };
  // A little faster than you are, whatever you are doing. Far ahead they ease off, right in front of you they push.
  function pace(d) { const you = clamp(now.you, 11, TOP); let s = you * PACE + (d < 9 ? 2.6 : 0); if (d > 48) s *= lerp(1, .62, clamp((d - 48) / 60, 0, 1)); if (now.mode === 'pass' || now.mode === 'roam') s = 10.5; if (now.slow > 0) s *= .5; if (now.stumble > 0) s *= .55; return now.bolt ? Math.max(s, 17) : s; }
  // Roll once at the start of a Mach burst. Use the remaining straight
  // stretch, never a point past a turn, doorway or drop.
  function interceptBurst() {
    const leg = now.legs[0];
    if (!canWarp() || now.under !== now.pit || now.bolt || me.stun > 0 || me.jam > 0 || leg.enter) return false;
    const route = leg.to.clone().sub(a.p).setY(0);
    const lead = Math.min(now.under ? 30 : 42, route.length() - 2);
    if (lead < 20 || Math.random() >= .5) return false;
    route.normalize();
    const w = world();
    const dest = walk(w, a.p, a.p.x + route.x * lead, a.p.z + route.z * lead);
    if (!dest || dest.distanceTo(pl.p) < 3 || w.ceil(dest.x, dest.z, dest.y + .1) < dest.y + 2) return false;
    const test = dest.clone();
    w.push(test, .4, 1.9);
    if (test.distanceToSquared(dest) > .0001) return false;
    if (!now.under) xeno.ring(pl.p, .3, 3, .32, hues[0], false);
    intercept(dest, Math.atan2(route.x, route.z));
    if (!now.under) xeno.ring(dest, .3, 3, .32, hues[0], false);
    snd.zap?.();
    hint('Warp! You cut them off.', 1.6);

    // Give the runner a moment to react, then take a clear side route.
    if (Math.random() < .35 && !now.deep) {
      const turn = walk(w, a.p, a.p.x + route.x * 14, a.p.z + route.z * 14);
      const side = Math.random() < .5 ? 1 : -1;
      if (turn) for (const width of [18, 9]) for (const sign of [side, -side]) {
        const x = turn.x + sign * route.z * width + route.x * 6;
        const z = turn.z - sign * route.x * width + route.z * 6;
        if (!now.under && banned(x, z)) continue;
        const exit = walk(w, turn, x, z);
        if (!exit) continue;
        now.legs = [{ kind: 'run', to: turn }, { kind: 'run', to: exit }];
        begin();
        return true;
      }
    }
    return true;
  }
  function burst(d) { // mach speed, along a street with nothing in the way
    if (wave.st === 'gather' || now.mach > 0 || now.slow > 0 || now.legs[0]?.kind !== 'run' || now.legs[0].loose || now.legs[0].long < 34 || now.cool > 0 || now.mode !== 'chase') return; if (!(d < 13 || Math.random() < .004)) return; now.mach = now.under ? .45 : 1.15; now.cool = 10 + Math.random() * 7; snd.boom?.(.5); snd.whoosh?.(true); if (!now.under) xeno.ring(a.p, .5, 7, .5, hues[0], false); if (interceptBurst()) return; if (!now.told) { now.told = true; hint('They can go at mach speed too. Follow the trail.', 3); }
  }
  function go(dt) {
    const d = a.p.distanceTo(pl.p); if (now.stun > 0) { now.stun -= dt; const w = world(); if (now.trip) { now.trip.t += dt; const x = a.p.x + a.v.x * dt, z = a.p.z + a.v.z * dt; if (!body(w, x, a.p.y, z) && w.floor(x, z, a.p.y + .5) > a.p.y - .6) { a.p.x = x; a.p.z = z; } else a.v.set(0, 0, 0); } a.v.multiplyScalar(Math.exp(-dt * (now.trip ? 3.6 : 7))); const f = w.floor(a.p.x, a.p.z, a.p.y + .5); if (a.p.y > f + .02) { now.fall = (now.fall || 0) + 26 * dt; a.p.y = Math.max(f, a.p.y - now.fall * dt); a.way2 = 'fall'; if (a.p.y > f + .02) now.stun = Math.max(now.stun, .05); else { now.stun = Math.max(now.stun, .9); snd.hit?.(.6); } } else { now.fall = 0; a.way2 = 'run'; } if (now.stun <= 0) { now.legs = []; now.trip = null; } return; }
    if (now.rest > 0) { now.rest -= dt; a.v.set(0, 0, 0); a.way2 = 'run'; return; } if (!now.legs.length) { plan(); if (!now?.legs.length) return; } burst(d);
    const l = now.legs[0], w = world(), old = a3.copy(a.p), sp = now.mach > 0 ? 78 : pace(d); let done = false;
    if (l.kind === 'run') {
      const x = l.to.x - a.p.x, z = l.to.z - a.p.z, r = Math.hypot(x, z), m = Math.min(r, sp * dt); if (r > .01) { a.p.x += x / r * m; a.p.z += z / r * m; } const f = l.loose ? w.floor(a.p.x, a.p.z, a.p.y + .8) : w.floor(a.p.x, a.p.z, a.p.y + 1.35), up = f - a.p.y; if (up > .02) { a.p.y = Math.min(f, a.p.y + Math.max(9, sp * .9) * dt); if (up > .3) now.hop = .22; } else if (up < -.02) { now.fall = (now.fall || 0) + 26 * dt; a.p.y = Math.max(f, a.p.y - now.fall * dt); } else now.fall = 0; now.hop = Math.max(0, (now.hop || 0) - dt); a.way2 = now.hop > 0 || up < -.6 ? 'leap' : 'run'; a.stepped += Math.min(sp, 26) * dt * 1.55; done = r - m < .05;
    } else if (l.kind === 'climb') { const k = now.slow > 0 ? 4.5 : 10.5; a.p.x += (l.to.x - a.p.x) * Math.min(1, dt * 12); a.p.z += (l.to.z - a.p.z) * Math.min(1, dt * 12); a.p.y = Math.min(l.to.y, a.p.y + k * dt); a.way2 = 'climb'; a.wall = { x: -l.wall.x, z: -l.wall.z }; done = a.p.y >= l.to.y - .01; }
    else if (l.kind === 'over') { l.t += dt / .3; const k = Math.min(1, l.t); a.p.lerpVectors(l.from, l.to, k); a.p.y = lerp(l.from.y, l.to.y, Math.min(1, k * 2)) + Math.sin(k * Math.PI) * .5; a.way2 = 'over'; done = k >= 1; }
    else if (l.kind === 'leap') { l.t += dt; const t = Math.min(l.t, l.T), k = t / l.T; a.p.set(lerp(l.from.x, l.to.x, k), l.from.y + l.vy * t - G * t * t / 2, lerp(l.from.z, l.to.z, k)); a.way2 = l.vy - G * t < -9 ? 'fall' : 'leap'; done = l.t >= l.T; if (done) { a.p.copy(l.to); if (l.from.y - l.to.y > 9) { snd.boom?.(.35); if (!now.under) xeno.burst(a.p, 12, '#c9c2b4', 6, 3, 1.1); now.rest = .16; } } }
    else if (l.kind === 'side') { const x = l.to.x - a.p.x, z = l.to.z - a.p.z, r = Math.hypot(x, z), v = now.slow > 0 ? sp : Math.max(sp, 13), m = Math.min(r, v * dt); if (r > .01) { a.p.x += x / r * m; a.p.z += z / r * m; } const u = 1 - (r - m) / (l.long || 1); a.p.y = l.from.y + Math.sin(u * Math.PI) * .7; a.way2 = 'side'; a.wall = l.wall; a.stepped += Math.min(v, 26) * dt * 1.55; done = r - m < .05; } // along a wall
    else if (l.kind === 'kick') { l.t += dt / (landing(l, 15) * (now.slow > 0 ? 1.8 : 1)); const k = Math.min(1, l.t); a.p.lerpVectors(l.from, l.to, k); a.p.y += Math.sin(k * Math.PI) * .45; a.way2 = 'leap'; done = k >= 1; if (done) snd.hit?.(.12); } // off one wall and on to the next
    else if (l.kind === 'sink') { l.t += dt / .5; a.p.y = lerp(l.from.y, l.to.y, Math.min(1, l.t)); a.way2 = 'fall'; done = l.t >= 1; if (done) return dive(l.down); }
    if (dt > 0) a.v.copy(a.p).sub(old).divideScalar(dt); if (done) { if (l.enter) return hide(l.enter); now.legs.shift(); now.legs.length ? begin() : now.mach = Math.min(now.mach, .1); }
  }

  /* ---- going to ground ---- */
  function dive([x, z]) { now.under = true; now.bolt = false; now.free = .8; const y = floorOf(); a.p.set(x, y, z); trail.last.copy(a.p); now.legs = []; now.quiet = 0; now.wait = 0; now.dive = 1e9; now.hatch = null; now.burrow = false; if (a !== own) { if (a.p.distanceTo(tmp.set(pl.p.x, a.p.y, pl.p.z)) < 80) { if (!now.pit) hint(`${now.who} drops through a hatch into B1, out of the fog.`, 3.5); snd.boom?.(.3); } return; } hint(now.pit ? 'They have come down here.' : 'They dive through a hatch into B1. Go after them!', 4.5); snd.boom?.(.3); }
  function hide(c) {
    now.legs = []; now.last = c; now.mach = 0; now.bolt = false; now.free = 0; const f = c.folk, m = f.instanceMatrix.array, r = tmp; let spot = null; for (let i = 0; i < 260 && !spot; i++) { const x = (Math.random() - .5) * 17, z = -3 + Math.random() * 13.5; let near = 1e9; for (let k = 0; k < f.count; k++) near = Math.min(near, Math.hypot(m[k * 16 + 12] - x, m[k * 16 + 14] - z)); if (near < .62 || near > 2.2) continue; c.W(x, .2, z, r); const y = city.floor(r.x, r.z, r.y + .7); if (Math.abs(y - r.y) > .5 || body(city, r.x, y, r.z)) continue; spot = new V(r.x, y, r.z); now.local = [x, z]; }
    if (!spot) { c.W(0, .2, 12, r); spot = r.clone(); now.local = [0, 12]; } settle(spot); now.club = c; const q = wearing(c); jet.wear(q); jet.own = false; hint(`They have gone into ${c.name}, in among the dancers. ${picking()}`, 8); L.begin(c, a, { found() { touch(); if (now?.mode === 'hide') flush('Found them! They break away and run.'); }, out: () => thrownOut(c) });
  }
  function cower() { // in B1: a spot by a wall, out of your sight
    const w = world(); for (let i = 0; i < 160; i++) { const k = Math.random() * 6.283, r = 12 + Math.random() * 46, x = a.p.x + Math.sin(k) * r, z = a.p.z + Math.cos(k) * r, y = w.floor(x, z, a.p.y + 1); if (Math.abs(y - a.p.y) > .6 || body(w, x, y, z) || Math.hypot(x - pl.p.x, z - pl.p.z) < 14) continue; let wall = null; for (let e = 0; e < 4; e++) { const n = [[0, 1], [1, 0], [0, -1], [-1, 0]][e]; if (w.solid(x + n[0] * .9, y + 1.2, z + n[1] * .9)) wall = n; } if (!wall || sees(w, eye.copy(pl.p).setY(pl.p.y + 1.6), tmp.set(x, y + 1, z))) continue; settle(new V(x, y, z)); now.turn = Math.atan2(-wall[0], -wall[1]); hint(`They have gone to ground somewhere close by. ${way()}`, 6); return true; } return false;
  }
  const way = () => near3('Tap Visor vision and look for them.', `Turn on visor vision with ${keys.key('rubble')} and look for them.`, `Turn on visor vision with ${keys.btn('rubble')} and look for them.`);
  const picking = () => near3('Go up to people one at a time and tap Take a look. The visor shows who it is, but only from close by.', `Go up to people one at a time and take a look with ${keys.key('use')}. The visor (${keys.key('rubble')}) shows who it is, but only from close by.`, `Go up to people one at a time and take a look with ${keys.btn('use')}. The visor (${keys.btn('rubble')}) shows who it is, but only from close by.`);
  // The bouncer has had enough of you. He stands in the door for a while, and whoever you were after is gone.
  let guard = null; function thrownOut(c) {
    const n = now; L.clear(); snd.hit?.(.5); hint('A heavy hand on your collar...', 2); sight(false); n.leaving = true; bounce(c.W(0, .2, 27.5, new V()), Math.atan2(c.W(0, 0, 9, tmp).x - c.W(0, 0, 0, b3).x, tmp.z - b3.z), () => {
      if (now !== n) return; guard ||= figure({ head: 'bald', top: 'suit', bot: 'cargo', extra: ['shades', 'beard'], pack: false, face: 'orin', tall: 1.1, ink: { top: '#15171b', bot: '#101114', shoe: '#08090a', trim: '#2a2e35', skin: '#8a5a3c', hair: '#15100c' } }); n.mode = 'caught'; n.thrown = true; n.t = 0; n.club = null; n.trip = null; n.stun = 0; c.W(0, .2, 23.6, a.p); a.p.y = city.floor(a.p.x, a.p.z, a.p.y + .6); a.v.set(0, 0, 0); a.way2 = 'run'; jet.wear(guard); jet.own = false; jet.scan(false); jet.glow(false); box.hidden = true; document.body.classList.remove('bounty'); me.way.copy(c.W(0, 0, 9, tmp)).sub(c.W(0, 0, 0, b3)).setY(0).normalize(); knock(me.way); snd.boom?.(.25); verdict('lost', 'Thrown out', title() + ' slips away'); hint(`The bouncer throws you out of ${c.name} for bothering the dancers. ${n.name[0].toUpperCase() + n.name.slice(1)} slips away.`, 6.5); });
  }
  function settle(p) { a.p.copy(p); a.v.set(0, 0, 0); now.mode = 'hide'; now.hid = 0; now.spot = 0; now.legs = []; now.turn = Math.random() * 6; trail.last.copy(p); }
  const clothes = new Map(), wearing = c => { if (!clothes.has(c.id)) { const d = dressed(c.id, rng(c.id.length * 57 + 11)); clothes.set(c.id, figure({ ...d, pack: false })); } return clothes.get(c.id); };
  // Lying low in the Warren there is always a place to search: it is off at first, and people who saw something bring you closer. How warm you are, and which floor.
  const CLUES = [[0, 17, ''], [16, 12, '\u201cSomebody ran past my door!\u201d'], [34, 8, '\u201cI hear somebody moving outside!\u201d'], [52, 5, '\u201cThere is somebody right outside!\u201d']], inDen = () => !!net && now?.mode === 'hide' && !now.under && !now.pit && !now.club && lost(a.p);
  const storeys = () => { const n = Math.round((a.p.y - pl.p.y) / 3); return n ? `${Math.abs(n) > 1 ? Math.abs(n) + ' floors' : 'one floor'} ${n > 0 ? 'up' : 'down'}` : 'this floor'; }, warmth = d => d < 7 ? 'Very hot' : d < 14 ? 'Hot' : d < 24 ? 'Warm' : d < 40 ? 'Cool' : 'Cold';
  function trace() {
    if (!inDen()) { now.clue = null; return; } let i = CLUES.length - 1; while (i && now.hid < CLUES[i][0]) i--; if (now.clue?.i >= i) return; const r = CLUES[i][1]; let best = null, s = 1e9; net.points.forEach(p => { if (!p.stand) return; const d = p.distanceTo(a.p); if (d > r || Math.abs(p.y - a.p.y) > 4) return; const k = Math.abs(d - r * .7) + Math.random() * r * .5; if (k < s) { s = k; best = p; } });
    const first1 = !now.clue; now.clue = { i, r, p: (best || a.p).clone() }; if (lost(pl.p)) hint(first1 ? `They have gone quiet somewhere in here. Follow the arrows. ${way()}` : `${CLUES[i][2]} The arrows lead closer now: ${storeys()}.`, first1 ? 6 : 4); snd.tick?.(true);
  }
  function flush(words) { // found: off again
    if (now.mode !== 'hide') return; L.clear(); now.mode = 'chase'; now.quiet = 0; now.dive = now.t + 26 + Math.random() * 14; now.found = (now.found || 0) + 1; jet.wear(now.look); jet.own = false; now.cool = 5; snd.shriek?.(); hint(words, 3.2); if (visor) sight(false); if (!now.under) xeno.burst(tmp.copy(a.p).setY(a.p.y + 1.2), 18, hues[2], 4, 5, 1.2);
    now.club = null; now.legs = []; now.free = 1.2;
  }

  /* ---- beginning and ending ---- */
  function place(near, far) { // a clear bit of street
    for (let i = 0; i < 90; i++) { const X = ROADS[Math.random() * 6 | 0] + LANE[Math.random() * 4 | 0], k = ROADS[Math.random() * 6 | 0] + (Math.random() - .5) * 70, flip = Math.random() < .5, x = flip ? k : X, z = flip ? X : k, d = Math.hypot(x - pl.p.x, z - pl.p.z); if (d < near || d > far || banned(x, z)) continue; const y = city.floor(x, z, 2); if (y > 1 || body(city, x, y, z)) continue; return new V(x, y, z); } return null;
  }
  function start(how, w) { // 'police' or 'sight'
    W = w || W; if (now) return false; const p = place(how === 'police' ? 55 : 24, how === 'police' ? 110 : 60); if (!p) return false; const i = Math.random() * 6 | 0, id = clubs[i % clubs.length].id, gang = goons() && Math.random() < SOME, look = gang ? robber(GANG[i][1], i) : possessed(id, i).dress(); tint(gang);
    now = { how, mode: 'ask', t: 0, name: gang ? GANG[i][0] : NAMES[i], gang, did: gang ? GANG[i][2] : '', look, under: false, pit: false, legs: [], vigour: 100, slow: 0, stun: 0, mach: 0, cool: 6, you: 14, dive: 24 + Math.random() * 14, quiet: 0, away: 0, hits: 0 }; a.p.copy(p); a.v.set(0, 0, 0); jet.wear(look); jet.own = false; trail.last.copy(p); scene.add(wisp);
    if (how === 'police') ask(true); else { now.mode = 'pass'; snd.shriek?.(); hint(now.gang ? 'A Goon just ran by, straight up the wall with a bag of money that is not theirs. Get close, or hit them with a blast.' : 'Somebody just ran by, straight up the wall and trailing purple smoke. There is something in them. Get close, or hit them with a blast.', 6.5); } return true;
  }
  function ask(v) { asking = v; panel.hidden = !v; if (!v) return; const [y, n] = panel.querySelectorAll('button'); panel.querySelector('b').textContent = 'Police request'; panel.querySelector('p').textContent = now.gang ? `${now.name}, one of the Goons, ${now.did} and is running for the Warren. Can you bring them in? ${PAY} credits.` : `Something has got into ${now.name}, and they are running over the roofs. Can you bring them in? ${PAY} credits.`; y.innerHTML = `<kbd>${use()}</kbd>Take the bounty`; n.innerHTML = `<kbd>${refuse()}</kbd>Not now`; snd.siren?.(); }
  function choose(yes) { if (!asking) return; ask(false); if (!yes) { hint('They will ask somebody else.', 2); return end(); } now.mode = 'pass'; now.t = 0; hint(`The marker shows where ${now.name} was last seen. Get close to begin.`, 5); }
  panel.addEventListener('click', e => { const b = e.target.closest('[data-plea]'); if (b && asking) choose(b.dataset.plea === 'yes'); });
  function hunt() { now.lure = Math.random() < (now.gang ? .8 : .4); now.mode = 'chase'; now.t = 0; now.legs = []; now.vigour = 100; now.start = clock; wave.st = ''; wave.next = 7 + Math.random() * 8; box.hidden = false; document.body.classList.add('bounty'); snd.warn?.(); const t = near3('Tap Blast to slow them down.', `${keys.key('blast')} fires a blast: it slows them down.`, `${keys.btn('blast')} fires a blast: it slows them down.`); hint(`${now.name[0].toUpperCase() + now.name.slice(1)} runs! ${t} ${near3('Tap Slow time to catch up.', `${keys.key('focus')} slows time so that you can catch up.`, `${keys.btn('focus')} slows time so that you can catch up.`)}`, 6); }
  function end(words, secs = 5, head = 'They got away') { if (words) { hint(words, secs); if (now && (now.mode === 'chase' || now.mode === 'hide')) verdict('lost', head, title() + ' is gone'); } ask(false); S.clear(); L.clear(); now = null; tint(false); wave.st = ''; jet.hide(); jet.scan(false); jet.glow(false); sight(false); wisp.visible = false; box.hidden = true; document.body.classList.remove('bounty'); wait = 150 + Math.random() * 150; tb.array.fill(-99); tb.needsUpdate = true; F.clear(); beams.mesh.visible = under.mesh.visible = false; }
  // Large across the picture, so that there is no doubt that it is over. how: 'won' or 'lost'.
  const sign = document.getElementById('verdict'); let signT = 0; function verdict(how, head, line) { clearTimeout(signT); sign.hidden = true; sign.className = how; sign.children[0].textContent = head; sign.children[1].textContent = line; void sign.offsetWidth; sign.hidden = false; signT = setTimeout(() => { sign.hidden = true; }, 3800); }
  const title = () => now.name[0].toUpperCase() + now.name.slice(1);
  function caught() {
    const quick2 = now.t < 75, n = PAY + (quick2 ? 60 : 0); now.mode = 'caught'; now.t = 0; now.legs = []; a.v.set(0, 0, 0); jet.scan(false); sight(false); box.hidden = true; document.body.classList.remove('bounty'); now.trip = null; now.stun = now.stumble = now.mach = 0; pay(n); store.set('bounties', (+store.get('bounties', 0) || 0) + 1); caughtTarget?.(); const n0 = now, says = fame(6) + opened(store, 'bounties');
    S.nab(a, now, world(), { down() { if (now !== n0) return; if (!now.under) { xeno.burst(tmp.copy(a.p).setY(a.p.y + .9), 40, hues[2], 3, 10, 1.6); xeno.ring(a.p, .4, 6, .9, hues[0], false); } snd.hit?.(1); snd.boom?.(.6); snd.cheer?.(.4); snd.chime(); verdict('won', 'Bounty caught', `${title()}  /  +${n} credits`); } }); hint(`Got them! ${now.gang ? `${now.name} drops the bag` : `The smoke leaves ${now.name}, and they come to`}. ${n} credits${quick2 ? ', with 60 of them for being quick' : ''}.${says}`, 8);
  }
  function touch() { // you have hold of them
    const weak = now.vigour <= 22 || now.slow > 0 && now.vigour <= 40; if (weak) return caught(); now.vigour -= now.slow > 0 ? 28 : 18; now.free = 2.4; now.slow = 0; now.stun = 0; now.hard = 2.2; now.legs = []; now.cool = Math.min(now.cool, .2); /* away at once, at mach speed if there is room */ const near = refuge(); snd.hit?.(.7); dir.copy(a.p).sub(pl.p).setY(0).normalize(); if (!now.under) xeno.burst(tmp.copy(a.p).setY(a.p.y + 1.1), 12, hues[1], 6, 4); if (!near) hint('They twist out of your grip! Slow them with a blast first.', 2.8); tear(() => now && caught());
  }

  /* ---- what you can do ---- */
  function sight(v) { visor = v; over.classList.toggle('on', v); if (v) snd.tick?.(true); }
  function vision() { if (now?.mode === 'hide') sight(!visor); }
  // One key for both: rubble while they run, visor vision once they hide.
  function second() { now?.mode === 'hide' ? vision() : rock(); }
  function blast() { if (ready() && !S.on) said('blast', F.blast(aimed())); }
  // What came of it, if it did not go off.
  function said(kind, r) { if (r === null) hint('No blasts left. Give your hand a moment, or throw rubble.', 1.8); else if (r === 'far') { snd.tick?.(false); hint(kind === 'blast' ? `Too far off. A blast carries ${RANGE.blast} metres.` : `Too far off. You can throw a rock ${RANGE.rock} metres.`, 1.8); } }
  // What a hit does to whoever runs. how: 'blast', 'rock', or 'near' when the rock only just missed. A blast throws them off their stride, a rock brings
  // them down. No slowing them for good: they shake it off, and it takes a moment before it works again.
  function trip() { now.trip = { t: 0, side: Math.random() < .5 ? 1 : -1 }; now.stun = TRIPPED; now.legs = []; now.mach = 0; now.fall = 0; now.stumble = 0; a.v.setY(0).clampLength(0, 11); snd.hit?.(.8); snd.noise?.('lowpass', 700, 120, .5, .3); }
  function shaken(how) {
    if (now.bolt) return ''; // on their way in
    const fresh = now.hard <= 0, fast = now.mach > 0, l = now.legs[0], k = l?.kind, rock = how === 'rock' || how === 'snap', firm = now.sure > 0 && how !== 'snap'; now.hits++; now.vigour = Math.max(0, now.vigour - (rock ? firm ? 8 : 24 : fresh ? 10 : 2)); now.cool = Math.max(now.cool, 2.5);
    if (now.trip) return 'down'; if (k === 'climb' || k === 'side' || k === 'kick') { if (!fresh && !rock) return ''; now.stun = .35; now.legs = []; now.fall = 0; now.mach = 0; now.slow = SLOW; now.hard = SLOW + 2.4; return 'wall'; }
    if ((rock || fast && how === 'blast') && !firm && !l?.loose && (k === 'run' || !k)) { trip(); now.slow = SLOW + TRIPPED; now.hard = now.slow + 1.6; now.sure = TRIPPED + 5; return 'trip'; }
    now.mach = 0; if (!fresh) return ''; now.slow = how === 'near' ? 1.3 : SLOW; now.hard = now.slow + 2.4; now.stumble = .7; snd.hit?.(.5); return 'slow';
  }
  // Will they get out of the way of this one? Only on their feet, on open ground, and not twice in a row.
  function duck(win) {
    const l = now.legs[0]; if (S.on || now.mode !== 'chase' || now.duck > 0 || now.slow > 0 || now.stun > 0 || now.mach > 0 || now.stumble > 0 || now.trip || now.bolt || a.way2 !== 'run' || l && (l.kind !== 'run' || l.loose) || a === own && wave.st || Math.random() >= DODGE) return false;
    now.duck = AGAIN; return slip('dodge', win);
  }
  const flee = n => () => { n.free = Math.max(n.free || 0, .8); n.cool = Math.min(n.cool, .3); };
  function tear(win) { return slip('grip', win); }
  // Right by a hatch or a club there is no key to hit: they win that one and are gone inside.
  function slip(kind, win) { const o = refuge(); return S.begin(kind, a, now, now.pit ? basement().world : city, { win, lose: o ? bolt(now, o) : flee(now), tame: !!o }); }
  const TOLD = { wall: 'Knocked off the wall!', trip: 'The ground breaks up under them, and down they go. Grab them!', slow: '' };
  function struck(how = 'blast') { if (now.mode === 'pass') hunt(); else if (now.mode === 'hide') return flush('That got them moving!'); const r = shaken(how); if (TOLD[r]) hint(TOLD[r], 1.8); }
  const prey = [{ p: own.p, v: own.v, get mach() { return now?.mach > 0; }, get hide() { return !now || now.mode === 'hide' || now.under !== now.pit; }, get away() { return !now || now.mode === 'caught' || now.under !== now.pit; } }], aimed = () => ({ list: () => prey, w: now.pit ? basement().world : city, pit: now.pit });
  const ready = () => !!now && me.stun <= 0 && now.mode !== 'ask' && now.mode !== 'caught';
  function rock() { if (ready() && !S.on) said('rock', F.rock(aimed())); }

  const bar = v => '\u25ae'.repeat(Math.round(clamp(v, 0, 100) / 12.5)) + '\u25af'.repeat(8 - Math.round(clamp(v, 0, 100) / 12.5));
  // The buttons: rubble or visor vision, whichever is of use.
  function keysFor(hidden, l = prey) { const b = box.querySelector('[data-hunt=blast]'); b.dataset.left = F.pips(); b.classList.toggle('wait', F.charges < 1 || !F.reaches('blast', l)); b.hidden = hidden && !!now?.club; const r = box.querySelector('[data-hunt=rubble]'); r.hidden = hidden; r.classList.toggle('wait', F.heavy > 0 || !F.reaches('rock', l)); box.querySelector('[data-hunt=visor]').hidden = !hidden; box.querySelector('[data-hunt=look]').hidden = !hidden || L.pick === null; }
  function write(d) {
    const m = now.mode, s = m === 'hide' && me.jam <= 0 ? now.club ? `In ${now.club.name}` : now.clue ? lost(pl.p) ? `${warmth(d)}, ${storeys()}` : 'Hiding in the Warren' : 'Hiding close by' : now.under && !now.pit ? 'Down in B1' : !now.under && now.pit ? 'Back up in the street' : me.jam > 0 ? `No flying: ${Math.ceil(me.jam)}` : now.slow > 0 ? 'Slowed' : now.deep && now.quiet > 3 ? 'In the Warren' : now.away > 4 ? 'Losing them' : `${Math.round(d)} m`; const t = `${s}|${bar(now.vigour)}|${visor}|${L.pick !== null}|${F.charges}|${F.heavy > 0}|${F.reaches('blast', prey)}|${F.reaches('rock', prey)}`; if (box.last === t) return; box.last = t; box.querySelector('b').textContent = s; box.querySelector('span').textContent = bar(now.vigour); keysFor(m === 'hide'); box.querySelector('[data-hunt=visor]').setAttribute('aria-pressed', visor); 
  }
  box.addEventListener('click', e => { const b = e.target.closest('[data-hunt]'); if (!b || !now) return; b.dataset.hunt === 'look' ? L.look() : b.dataset.hunt === 'rubble' ? rock() : b.dataset.hunt === 'blast' ? blast() : b.dataset.hunt === 'visor' ? vision() : give(); });
  // The nearest way up to you, or the nearest way down to where they are.
  // Far enough off to need the glow round them in first person. Two distances, so that it does not come and go at the edge.
  const distant = (n, r) => n.afar = r.p.distanceTo(pl.p) > (n.afar ? 13 : 17);
  function ladder(pit, p) { const f = pit ? 2 : 0, o = pit ? pl.p : p, s = [...shafts].sort((p, q) => Math.hypot(p[f] - o.x, p[f + 1] - o.z) - Math.hypot(q[f] - o.x, q[f + 1] - o.z))[0]; return { p: new V(s[f], pit ? pl.p.y : .2, s[f + 1]), name: pit ? 'UP' : 'DOWN' }; }
  const give = () => now && end('You let them go. Somebody else will find them.', 4, 'You let them go');

  return {
    jet, body: a, trail, shots, start, choose, blast, rock, vision, second, fling: F, slip: S, get scene() { return S.on; }, get film() { return S.film; }, frame: cam => S.frame(cam), bar, keysFor, plan, end, give, flush, hunt, struck, hide, cower, touch,
    // For js/cores.js: f() with somebody else in the place of the one who runs here. r: { jet, p, v, way2, stepped, wall }, n: what they are up to.
    lend(r, n, f) { const x = a, y = now; a = r; now = n; try { return f(); } finally { a = x; now = y; } }, run: { distant, leaning, go, shaken, seen, pace, duck, tear, dive, meet }, ladder, said, shafts, level: () => basement(), refuge, learn, doors, routes: R, alley: p => lost(p), clear2: (x, z) => { if (banned(x, z)) return null; const y = city.floor(x, z, 2); return y > 1 || body(city, x, y, z) ? null : new V(x, y, z); },
    get now() { return now; }, get jet() { return jet; }, get asking() { return asking; }, get visor() { return visor; }, get on() { return on; }, set on(v) { on = v; store.set('bounty', v); if (!v && now) end(); }, set wait(v) { wait = v; },
    get hunting() { return !!now && (now.mode === 'chase' || now.mode === 'hide'); }, get armed() { return !!now && now.mode !== 'ask' && now.mode !== 'caught'; }, get hot() { return now?.mode === 'chase'; },
    limit: () => now?.mode === 'chase' ? TOP : 1e9,
    get stun() { return me.stun; }, get jam() { return me.jam; }, set jam(v) { me.jam = v; }, wave, gather, clear() { me.stun = me.jam = 0; wave.st = ''; },
    pose(q) { if (me.stun > 0) { const k = Math.min(1, (STUN - me.stun) * 14, me.stun * 7); const s = (i, v) => { q[i] = lerp(q[i], v, k); }; s(0, -.95); s(3, -.7); s(1, .95); s(4, -1.05); s(2, -.7); s(5, -.9); s(6, -.55); s(8, .12); s(7, .75); s(9, .5); s(10, -.12); s(11, -.42); s(16, .38); return; } F.pose(q); S.mine(q); L.pose(q); }, get throwing() { return F.busy || S.on || L.looking; }, search: L, look: () => !!now && now.mode === 'hide' && !now.leaving && !xeno.active && L.look(),
    dots: () => !now || now.mode === 'ask' || now.mode === 'caught' || now.under !== now.pit || now.mode === 'hide' ? [] : [{ p: now.mode === 'chase' && now.quiet >= 3 && now.mark ? now.mark : a.p, col: '#b57aff' }],
    // Where the visor points: at them while you can see them, or else to the way they went.
    // What the visor points at. Out of sight they still show up every few seconds, and once they hide you know where they were last.
    goal() {
      if (!now || now.mode === 'ask' || now.mode === 'caught') return null; if (now.mode === 'hide' && now.club) return Math.hypot(pl.p.x - now.club.door.x, pl.p.z - now.club.door.z) > 9 && !now.club.inside(pl.p) ? { p: now.club.door, name: 'IN HERE' } : null;
      if (now.under !== now.pit) return ladder(now.pit, a.p); if (now.mode !== 'pass' && (now.quiet >= 3 || now.mode === 'hide') && now.deep && doors.length && !lost(pl.p)) return { p: doors.reduce((p, q) => q.out.distanceToSquared(pl.p) < p.out.distanceToSquared(pl.p) ? q : p).out, name: 'WARREN' };
      if (now.clue) return pl.p.distanceTo(now.clue.p) > now.clue.r * .6 + 2 ? { p: now.clue.p, name: 'SEARCH HERE' } : null;
      if (now.mode === 'hide') return now.mark && Math.hypot(pl.p.x - now.mark.x, pl.p.z - now.mark.z) > 14 ? { p: now.mark, name: 'LAST SEEN' } : null; return now.mode !== 'pass' && now.quiet >= 3 && now.mark ? { p: now.mark, name: 'TRAIL' } : { p: a.p, name: 'BOUNTY' };
    },
    // Arrows to where to search (js/route.js).
    help: () => now?.clue && inDen() && lost(pl.p) && pl.p.distanceTo(now.clue.p) > 4 ? { net: pl.fly ? alleys : net, key: 'den', live: true, now: true, name: 'SEARCH HERE', pick: () => (pl.fly ? alleys : net).find(now.clue.p) } : null,
    update(dt, c) { // c: W, era, open (out in the city, nothing going on), below, club, busy, real, moving
      clock += dt; W = c.W; if (now) now.pit = !!c.below; if (c.busy) me.stun = me.jam = 0; pulse(dt, now ? a.p.distanceTo(pl.p) : 1e9); if (!now) { if (on && c.open && (wait -= dt) <= 0) { wait = 12; start(police() && Math.random() < .55 ? 'police' : 'sight'); } return; }
      if (c.busy && !(now.gang && now.mode === 'caught') || c.era === null || c.era === 1) return end(now.mode === 'chase' || now.mode === 'hide' ? 'You lose track of them.' : ''); now.t += dt; learn(); let d = a.p.distanceTo(pl.p); now.you += (Math.min(Math.hypot(pl.v.x, pl.v.z) + Math.max(0, Math.abs(pl.v.y) - 3) * .6, TOP) - now.you) * Math.min(1, dt * .7);
      F.update(focus.mode === 'slow' ? dt / Math.max(.05, focus.rate) : dt, prey, (b, how) => { if (now && !b.away) struck(how); }, () => duck(() => now && F.snap(aimed(), prey[0]))); S.update(real()); if (!now) return; if (now.mode === 'ask') { if (now.t > 16) { ask(false); end(); } return; }
      if (now.mode === 'caught') { if (now.gang && !now.thrown && !now.called && now.t > 5.5) { now.called = true; if (Math.random() < .6) crew(now.name); } const f = world().floor(a.p.x, a.p.z, a.p.y + .5); now.fall = a.p.y > f ? (now.fall || 0) + 26 * dt : 0; a.p.y = Math.max(f, a.p.y - now.fall * dt); a.way2 = a.p.y > f + .3 ? 'fall' : 'run'; if (now.t > 6 && (d > 25 || now.t > 14)) end(); return; }
      for (const k of ['duck', 'sure', 'stumble', 'slow', 'hard', 'mach', 'cool', 'free', 'maze']) now[k] = Math.max(0, (now[k] || 0) - dt);
      if (S.on) return write(d); if (now.mode === 'pass') { go(dt); if (!now) return; if (d < 17 && seen()) hunt(); else if (now.t > (now.how === 'police' ? 110 : 55) || d > FAR) end(now.how === 'police' ? 'Too late. They have gone.' : ''); return; }
      write(d);
      if (now.mode === 'hide') { // still, among the others or against a wall
        const was = now.hid; now.hid += dt; trace(); for (const k of [20, 45, 68]) if (was < k && now.hid >= k && now.under === now.pit && !(now.club && now.club.inside(pl.p))) hint(`You can hear them breathing, about ${Math.max(5, Math.round(d / 5) * 5)} metres away${now.clue ? ', ' + storeys() : ''}.`, 4); const same = now.under === now.pit, clear = same && d < 60 && seen(); L.update(dt); if (now?.mode !== 'hide' || now.leaving) return; if (visor && clear && d < 48 && !now.club) { tmp.copy(a.p).setY(a.p.y + 1.1).sub(cam.position); const l = tmp.length(); cam.getWorldDirection(dir); if (tmp.dot(dir) / l > .9) { now.spot += dt; if (now.spot > .75) return flush('There! Visor vision picks them out, and they run.'); } } else now.spot = Math.max(0, now.spot - dt);
        if (clear && d < 1.9 && !now.club) return touch(), now?.mode === 'hide' && flush('You bumped right into them!'); if (now.hid > (now.club ? HIDE + 45 : HIDE) || d > FAR && now.hid > 20) end('They have slipped away for good. Another time.', 5); return;
      }
      const same = now.under === now.pit; if (!same) { now.wait = (now.wait || 0) + dt; if (now.wait > 40) return end('You lost them in the tunnels.'); if (now.under && !now.pit) { a.v.set(0, 0, 0); return; } if (!now.under && now.pit && now.wait > 2) now.legs.length && go(dt); return; } if (now.wait) { now.wait = 0; now.quiet = 0; meet(); }
      go(dt); if (!now || now.mode !== 'chase') return; d = a.p.distanceTo(pl.p); const s = seen(); now.quiet = s ? 0 : now.quiet + dt; if (!now.mark || now.quiet < 3 || (now.ping -= dt) <= 0) { (now.mark ||= new V()).copy(a.p); now.ping = PING; } now.away = d > 85 && !s ? now.away + dt : Math.max(0, now.away - dt * 2); if (now.away > 16 || d > FAR) return end('They are too far off. You lose them.'); if (now.t > 300) return end('They have worn you out. They are gone.');
      if (now.under && now.quiet > 3.2 && d > 14 && now.t > 6) { if (!cower()) now.quiet = 1.5; if (now.mode === 'hide') return; }
      if (net && now.deep && now.quiet > 7 && d > 16 && a.way2 === 'run' && lost(a.p)) { if (!cower()) now.quiet = 4; if (now.mode === 'hide') return; } // in the Warren they lie low as well
      if (now.free <= 0 && d < 1.75 + (pl.fly ? .5 : 0)) touch();
    },
    draw(dt, t, { eyes, lighting, below, city: out }) { // eyes: you look through the visor in first person
      sense += ((visor ? 1 : 0) - sense) * Math.min(1, dt * 7); const live = now && now.mode !== 'ask', here = live && now.under === !!below && out; const parent = below ? basement()?.scene : scene; if (below && parent && under.mesh.parent !== parent) parent.add(under.mesh);
      const B = below ? under : beams; beams.mesh.visible = under.mesh.visible = false; if (!here) { L.draw(t, false); jet.hide(); jet.scan(false); jet.glow(false); wisp.visible = false; } else {
        const q = jet.goal; let w = null; if (now.mode === 'hide') { if (now.club) { q.fill(0); const s = Math.sin(t * 5.2), c = Math.sin(t * 2.6); q[0] = -1.1 - s * .35; q[3] = -1.1 + s * .35; q[1] = .3; q[4] = -.3; q[2] = q[5] = -1.1; q[6] = -.18 - s * .14; q[8] = -.18 + s * .14; q[7] = q[9] = .34 + c * .12; q[10] = -.05 + s * .02; q[13] = c * .1; w = now.turn; } else { q.fill(0); q[6] = q[8] = -1.5; q[7] = q[9] = 2.2; q[10] = -.42; q[11] = .5; q[0] = q[3] = -1.1; q[2] = q[5] = -1.5; q[16] = .3; w = now.turn; } }
        else if (now.thrown) { q.fill(0); q[0] = q[3] = -.32; q[1] = -.3; q[4] = .3; q[2] = q[5] = -.72; q[6] = -.06; q[8] = .06; q[20] = q[21] = .6; w = Math.atan2(pl.p.x - a.p.x, pl.p.z - a.p.z); } // hands folded in front of him
        else if (now.mode === 'caught') { q.fill(0); const k = Math.min(1, now.t / .8); q[6] = -.35 * k; q[7] = 1.9 * k; q[8] = -1.45 * k; q[9] = 1.6 * k; q[10] = -.46 * k; q[11] = .35 * k; q[0] = -.5 * k; q[3] = -.3 * k; q[2] = q[5] = -.7 * k; q[16] = .4 * k; w = Math.atan2(pl.p.x - a.p.x, pl.p.z - a.p.z); }
        else if (now.stun > 0 && a.way2 === 'run') { stride(q, null, t); q[11] = .3; q[0] = -.9; q[3] = -.6; q[1] = .7; q[4] = -.7; q[13] = Math.sin(t * 7) * .15; } else { w = onFoot(a, q, t); if (now.stumble > 0) stumble(q, Math.min(1, now.stumble * 5), t); } const down = now.trip ? sprawl(q, now.trip.t, now.trip.side) : null; if (down) w = null; const slip = S.theirs(a, q, t); if (slip) w = slip.face;
        if (wave.st === 'gather' && now.mode === 'chase') { const k = Math.min(1, wave.t / .3); q[0] = lerp(q[0], -.5, k); q[3] = lerp(q[3], -.5, k); q[1] = lerp(q[1], 1.15, k); q[4] = lerp(q[4], -1.15, k); q[2] = lerp(q[2], -1.2, k); q[5] = lerp(q[5], -1.2, k); } else if (wave.st === 'out' && wave.t < .3 && now.mode === 'chase') { q[0] = q[3] = -.2; q[1] = 1.5; q[4] = -1.5; q[2] = q[5] = -.1; }
        if (w !== null) jet.face += Math.atan2(Math.sin(w - jet.face), Math.cos(w - jet.face)) * Math.min(1, dt * (now.mach > 0 ? 25 : 12)); if (down) jet.tilt = down.tilt; else if (slip) jet.tilt = slip.tilt; else jet.tilt += ((now.mach > 0 ? .5 : a.way2 === 'run' && now.mode !== 'hide' && now.mode !== 'caught' ? clamp(Math.hypot(a.v.x, a.v.z) * .009, 0, .24) : 0) - jet.tilt) * Math.min(1, dt * 8);
        const inClub = !below && clubs.find(c => !c.roof && c.inside(a.p)), env = below ? lighting?.env || basement().env : inClub ? inClub.env : null; jet.show(slip ? real() : dt, parent, env, slip ? slip.spin : 0, slip ? 0 : leaning(a, dt)); if (down) ground(jet); if (slip) { S.stands(jet, slip); jet.tilt = slip.tilt < -6 ? 0 : slip.tilt; }
        const hunted = now.mode === 'chase', clear = now.mode === 'hide' && visor && (now.glimpse = (now.glimpse || 0) - dt) < .2 ? seen() : now.lit; if (now.mode === 'hide' && visor) { if (now.glimpse <= 0) { now.glimpse = .12; now.lit = clear && (!now.club || a.p.distanceTo(pl.p) < 6); } } else now.lit = false; jet.scan(hunted && eyes, PURPLE); jet.glow(hunted ? eyes && distant(now, a) : now.mode === 'hide' && visor && now.lit, hunted ? PURPLE : VIOLET); L.draw(t, now.mode === 'hide' && !below);
        if (hunted || now.mode === 'pass') mark(); if (wisp.parent !== parent) parent.add(wisp); if (trail.below !== !!below) { trail.below = !!below; tb.array.fill(-99); tb.needsUpdate = true; trail.last.copy(a.p); } wisp.visible = now.mode !== 'caught' || !!now.thrown && now.t < 1; tm.uniforms.uT.value = clock; tm.uniforms.uK.value += ((hunted || now.mode === 'pass' ? eyes ? .85 : .6 : .35) - tm.uniforms.uK.value) * Math.min(1, dt * 2);
      }
      { const w = wave, up = w.st && out && w.below === !!below, k = soft() ? .5 : 1; for (const m of [dome, rim, pull]) { m.visible = !!up && (m !== pull || w.st === 'gather'); if (m.visible && m.parent !== parent) parent.add(m); }
        if (up) { const u = w.st === 'gather' ? w.t / GATHER : w.t * FRONT / REACH / 1.6, y = w.p.y + .09; if (w.st === 'gather') { rim.position.copy(w.p).setY(y); rim.scale.set(REACH, 1, REACH); rim.material.opacity = .75 * k * Math.min(1, w.t / .15); pull.position.copy(w.p).setY(y); const r = REACH * (1 - u * u * .94); pull.scale.set(r, 1, r); pull.material.opacity = .5 * k * u; dome.position.copy(w.p); dome.scale.setScalar(2.7 - 1.3 * u); dome.material.uniforms.k.value = .8 * k * u; } else { const f = clamp(1.35 - u, 0, 1), r = Math.max(.3, w.r); rim.position.copy(w.p).setY(y); rim.scale.set(r, 4, r); rim.material.opacity = Math.min(1, f * 1.6) * k; dome.position.copy(w.p); dome.scale.setScalar(r); dome.material.uniforms.k.value = Math.min(1, f * 1.4) * .85 * k; } } }
      if (sense > .02 || over.style.opacity !== '0') over.style.opacity = sense < .02 ? '0' : sense.toFixed(2);
      if (now) F.draw(dt, parent, !!below); let any = false; for (let i = 0; i < 6; i++) B.set(i, tmp.set(0, -900, 0), dir.set(0, 1, 0), 0, 0, 0, ICE, 0);
      if (here && now.mach > 0 && !soft()) { any = true; dir.copy(a.v).setY(0).normalize(); for (const k of [6, 7]) { b3.copy(a.p).setY(a.p.y + (k === 6 ? .7 : 1.4)); B.set(k, b3, tmp.copy(dir).negate(), 9, .4, .02, PURPLE, .8); } } else for (const k of [6, 7]) B.set(k, tmp.set(0, -900, 0), dir.set(0, 1, 0), 0, 0, 0, ICE, 0); B.mesh.visible = any; if (any) B.done();
    }
  };
}
