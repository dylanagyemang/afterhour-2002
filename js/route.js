// The best way through the Warren for anybody who stands still too long. Runners and flyers of the computer who are stuck plan a whole new
// route and keep to it, around the spot that stopped them. You get yours drawn as a trail of arrows, by the visor.
import * as THREE from 'three';
import { clamp } from './core.js';

const V = THREE.Vector3, STILL = 2.5, LONG = 14, GAP = 1.5, MANY = 44, LIFE = 9, tmp = new V();

/* ---------- theirs ---------- */
// Has this one stood still too long? Either on one spot, or up and down the same few metres without getting anywhere.
export function stood(a, t, paused) {
  a.base ||= new V(1e6, 0, 0); if (paused) { a.held = a.baseT = t; return false; }
  if (a.p.distanceToSquared(a.base) > 30) { a.base.copy(a.p); a.baseT = t; a.tries = 0; } if (a.p.distanceToSquared(a.was) > 2) { a.was.copy(a.p); a.held = t; }
  if (t - a.held > .9 || t - a.baseT > 3.2 && !a.route) { a.held = a.baseT = t; return true; } return false;
}
// a: { p, goal }. n: the point of the net to get to. The point that could not be reached last time is left out. False: nothing helps, put them down somewhere else.
export function replan(a, net, n, t) {
  a.tries = (a.tries || 0) + 1; if (a.tries > 3) { drop(a); a.tries = 0; return false; }
  a.shun ||= new Set(); const at = net.find(a.p), bad = a.route?.length ? net.find(a.route[0]) : a.goal ? net.find(a.goal) : -1; if (bad >= 0 && bad !== n && bad !== at) a.shun.add(bad);
  a.route = net.way(a.p, n, a.shun) || net.way(a.p, n); a.routeEnd = n; a.routeT = t; return !!a.route;
}
export function drop(a) { a.route = null; a.shun?.clear(); }
// Where to go next on it, or null once they are there.
export function along(a, net, t, foot) {
  const r = a.route; if (!r) return null; if (t - a.routeT > LIFE) { drop(a); return null; }
  const there = q => foot ? Math.hypot(q.x - a.p.x, q.z - a.p.z) < .7 && Math.abs(q.y - a.p.y) < .9 : q.distanceTo(a.p) < 1.3;
  while (r.length && (there(r[0]) || r.length > 1 && (!foot || r[0].stand && r[1].stand) && net.can(a.p, r[1]))) r.shift();
  if (!r.length) { drop(a); return null; } return r[0];
}

/* ---------- yours ---------- */
export function createRoute(scene, pl, hint) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, .5, 0, -.5, 0, 0, -.5, -.34, 0, 0, .16, 0, .5, 0, 0, .5, -.34, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 5, 0, 5, 4]);
  const at = new THREE.InstancedBufferAttribute(new Float32Array(MANY * 4), 4), way = new THREE.InstancedBufferAttribute(new Float32Array(MANY * 3), 3); for (const b of [at, way]) b.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', at); g.setAttribute('iD', way); g.instanceCount = 0;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { k: { value: 0 }, tint: { value: new THREE.Color('#5cffd2') } },
    vertexShader: 'attribute vec4 iA;attribute vec3 iD;varying float a;void main(){vec3 e=cameraPosition-iA.xyz,s=normalize(cross(iD,e)+vec3(1e-4,0.,0.)),c=iA.xyz+(s*position.x*.62+iD*position.y*.62);a=iA.w*smoothstep(.8,2.2,length(e));gl_Position=projectionMatrix*viewMatrix*vec4(c,1.);}',
    fragmentShader: 'uniform float k;uniform vec3 tint;varying float a;void main(){gl_FragColor=vec4(tint*1.15,a*k);}' })); m.frustumCulled = false; m.renderOrder = 7; m.layers.set(1); m.visible = false; scene.add(m);
  const was = new V(), goal = { p: new V(), name: '' }; let still = 0, on = false, left = 0, tick = 0, key = '', end = -1, line = [], k = 0, told = null;
  function plan(game) {
    const { net } = game; if (end < 0 || game.live || !game.ok(end)) end = game.pick(); if (end < 0) return false;
    const all = net.way(pl.p, end); if (!all || all.length < 2) return false; const p = [pl.p.clone()]; for (let i = 0; i < all.length;) { let j = i; for (let n = i + 1; n < Math.min(all.length, i + 7) && net.can(p.at(-1), all[n]); n++) j = n; p.push(all[j]); i = j + 1; } line = p; return true;
  }
  function draw(t, calm) { // arrows at even steps along the line, drifting the way you should go
    let n = 0, d = GAP * (calm ? 1 : 1 + t * 1.6 % 1), run = 0, total = 0; for (let i = 1; i < line.length; i++) total += line[i].distanceTo(line[i - 1]);
    for (let i = 1; i < line.length && n < MANY; i++) { const a = line[i - 1], b = line[i], l = a.distanceTo(b); if (l < .01) continue; const ya = a.stand === false || pl.fly ? 1 : .3, yb = b.stand === false || pl.fly ? 1 : .3;
      for (; d < run + l && n < MANY; d += GAP) { const q = (d - run) / l; tmp.lerpVectors(a, b, q); at.setXYZW(n, tmp.x, tmp.y + ya + (yb - ya) * q, tmp.z, clamp((d - .8) / 1.5, 0, 1) * clamp((total - d) / 2 + .3, 0, 1) * clamp((MANY - n) / 10, 0, 1)); way.setXYZ(n++, (b.x - a.x) / l, (b.y - a.y) / l, (b.z - a.z) / l); } run += l; }
    g.instanceCount = n; at.needsUpdate = way.needsUpdate = true;
  }
  return {
    get on() { return on; }, get line() { return line; }, get goal() { return on ? goal : null; },
    // game: { net, key, name, live, pick(), ok(n) } from the game that is on, or nothing. eyes: you look through the visor, which also draws it through walls.
    update(dt, t, game, eyes, calm) {
      if (!game) { on = false; still = 0; key = ''; end = -1; told = null; } else {
        if (pl.p.distanceToSquared(was) > 2.2) { was.copy(pl.p); still = 0; } else still += dt; if (game.key !== key) { key = game.key; end = -1; tick = 0; }
        if (still > STILL && !on) { on = true; tick = 0; end = -1; } if (still > STILL) left = LONG; else left -= dt; if (left <= 0) on = false;
        if (on && (tick -= dt) <= 0) { tick = .4; if (!plan(game)) { on = false; still = 0; end = -1; } else { if (told !== key) { told = key; hint(game.say, 3); } goal.name = game.name; } }
        if (on) { line[0].copy(pl.p); let i = 1; while (i < line.length - 1 && line[i].distanceTo(pl.p) < 4) i++; goal.p.copy(line[i]); if (line.at(-1).distanceTo(pl.p) < 2.4 && !game.live) { on = false; still = 0; end = -1; } }
      }
      k += ((on ? 1 : 0) - k) * Math.min(1, dt * 6); m.visible = k > .02 && line.length > 1; if (!m.visible) return;
      m.material.depthTest = !eyes; m.material.uniforms.k.value = k * (eyes ? .62 : .8); draw(t, calm);
    }
  };
}
