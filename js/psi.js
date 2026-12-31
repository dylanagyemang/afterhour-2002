// Moving things without touching them, for the Mind style. Whoever a gesture takes hold of leaves the ground and hangs there, and is pushed, pulled,
// turned, squeezed or thrown by it. Stones float up round you while you do it. What each gesture does stands next to its poses in js/kata.js (psi).
import * as THREE from 'three';
import { clamp, lerp } from './core.js';
import { AFLOAT, limb } from './kata.js';
import { out } from './impact.js';

const V = THREE.Vector3, TAU = Math.PI * 2, STONES = 14;
// high: metres off the ground. long: seconds it holds them. go: how fast it moves them, in the way of the gesture.
const HOLD = { push: { high: .3, long: .5, go: 5 }, side: { high: .4, long: .5, go: 5.5 }, pull: { high: .3, long: .55, go: 9 }, lift: { high: 1.25, long: .7 }, twist: { high: .75, long: .65 }, crush: { high: .7, long: .55 } };
const TIRED = 2.6, FRESH = 1.6; // seconds in the air until they slip out of your hold, and until you can lift them again
const HANG = { 0: -.35, 1: .75, 2: -.35, 3: -.15, 4: -.85, 5: -.45, 6: -.25, 7: .55, 8: .18, 9: .75, 11: -.22, 14: .12, 15: -.12, 16: -.42, 18: .8, 19: .85, 20: .1, 21: .1, 24: 1, 25: .35, 27: .7 };
const CRUSHED = { 0: -.55, 1: -.12, 2: -1.5, 3: -.55, 4: .12, 5: -1.5, 6: -1.1, 7: 1.5, 8: -.8, 9: 1.4, 11: .4, 16: .35, 20: 1, 21: 1, 24: 1, 25: .6, 27: .95 };

export function createPsi({ me, pl, live, world, body, burst, ring, snd, soft, stoneG, light, add }) {
  const tmp = new V(), dir = new V(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new V(), self = { p: pl.p, yaw: 0, tilt: 0, rise: 0, size: 1 };
  const rocks = new THREE.InstancedMesh(stoneG, new THREE.ShaderMaterial({ uniforms: { col: { value: light } }, vertexShader: 'varying vec3 n,w;void main(){vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);w=p.xyz;n=mat3(instanceMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: 'uniform vec3 col;varying vec3 n,w;void main(){vec3 m=normalize(n);float r=pow(1.-abs(dot(m,normalize(cameraPosition-w))),2.);gl_FragColor=vec4(mix(vec3(.035,.03,.032),vec3(.17,.15,.13),m.y*.5+.5)+col*r*.3,1.);}' }), STONES), stones = Array.from({ length: STONES }, (_, i) => ({ w: i / STONES * TAU + (i % 3) * .3, r: 1.15 + (i * 7 % 5) * .17, y: .45 + (i * 5 % 7) * .24, size: .1 + (i * 3 % 4) * .04, p: new V(), k: 0, fly: null })); rocks.frustumCulled = false; rocks.visible = false; add(rocks);
  // Light round the hands and round whoever is held. It swells and fades, it never flashes.
  const ball = new THREE.IcosahedronGeometry(1, 3), haze = o => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { k: { value: 0 }, col: { value: light }, t: { value: 0 }, core: { value: o } },
    vertexShader: 'varying vec3 n,w,o;void main(){o=position;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: 'uniform float k,t,core;uniform vec3 col;varying vec3 n,w,o;void main(){float f=abs(dot(normalize(n),normalize(cameraPosition-w))),rim=pow(1.-f,2.4),b=.7+.3*sin(o.y*9.-t*3.+sin(o.x*5.+t)*1.4);float near=smoothstep(.5,1.6,distance(cameraPosition,w));gl_FragColor=vec4(col*mix(rim*b,f*f,core)*k*near,1.);}' });
  const glow = o => { const m = new THREE.Mesh(ball, haze(o)); m.visible = false; m.renderOrder = 6; m.frustumCulled = false; add(m); return m; }, palms = [glow(1), glow(1)], shells = Array.from({ length: 5 }, () => glow(0)); let k = 0, near = 0, clock = 0, idle = 0, spare = 0;
  const loose = a => !a.big && !a.d.fixed && !(a.guard > 0);

  return {
    // The gesture c has reached a. done: it is the last of a string, which throws them. Called after the damage, so it has the last word.
    take(c, psi, a, done) {
      if (!psi || !live(a)) return; if (psi === 'stones') hurl(a); a.psiK = 1; if (!loose(a)) return; dir.copy(a.p).sub(pl.p).setY(0); const l = dir.length() || 1; dir.divideScalar(l);
      if (done && c.end) { a.psi = null; if (a.st !== 'fly') return; if (psi === 'sling') { const s = c.left ? 1 : -1; a.v.set(dir.z * s * 17 + dir.x * 5, 6.5, -dir.x * s * 17 + dir.z * 5); } if (psi === 'slam') a.v.set(dir.x * 2, -30, dir.z * 2); return; }
      if (a.st !== 'hurt') return; const h = HOLD[psi] || HOLD.push, side = c.left ? 1 : -1; if ((a.hung || 0) > TIRED) return; const G = a.swat ? a.p.y : world().floor(a.p.x, a.p.z, a.p.y + .5);
      a.psi = { kind: psi, t: 0, long: h.long, y: a.swat ? a.p.y : Math.max(a.p.y, G + h.high), x: 0, z: 0, turn: side, swing: a.psi?.swing || 0 }; a.stay = Math.max(a.stay, h.long + .05); a.v.set(0, 0, 0);
      if (psi === 'push') { a.psi.x = dir.x * h.go; a.psi.z = dir.z * h.go; } else if (psi === 'side') { a.psi.x = dir.z * h.go * side + dir.x; a.psi.z = -dir.x * h.go * side + dir.z; } else if (psi === 'pull') { const s = Math.max(0, l - a.r - 1.7) * h.go; a.psi.x = -dir.x * Math.min(s, 55); a.psi.z = -dir.z * Math.min(s, 55); }
    },
    // dt: the fight's own time. Moves those who are held, before the ground and the walls have their say.
    tick(dt, foes) {
      for (const a of foes) {
        a.psiK = Math.max(0, (a.psiK || 0) - dt * 1.7); const o = a.psi; if (!o) { if (a.hung) a.hung = Math.max(0, a.hung - dt / FRESH * TIRED); continue; } o.t += dt; a.hung = (a.hung || 0) + dt; if (a.st !== 'hurt' || o.t > o.long || !live(a) || a.hung > TIRED) { a.psi = null; continue; }
        const s = Math.exp(-o.t * 7); a.psiK = 1; a.air = true; a.float = .1; a.v.set(o.x * s, clamp((o.y - a.p.y) * 9, -6, 9), o.z * s);
      }
    },
    // How somebody looks who is held. Returns the turn and the tilt of the whole body, or null.
    hangs(q, a) {
      const o = a.hang || a.psi; if (!o || a.st !== 'hurt') return null; // hang: the same in the short film of a counter, js/counter.js
      if (o.kind === 'tip') { for (const i in HANG) q[i] = HANG[i]; q[0] = -1.9; q[3] = -2.2; q[11] = .15; return { spin: 0, tilt: -1.35 * o.u, quick: true }; } const t = clock + a.pick * 3, s = Math.sin(t * 2.3), n = Math.sin(t * 3.1 + 1), P = o.kind === 'crush' ? CRUSHED : HANG; q.fill(0); for (const i in P) q[i] = P[i];
      if (o.kind === 'crush') { const j = (soft() ? .3 : 1) * .03 * Math.sin(t * 27); q[0] += j; q[3] -= j; q[17] = j * 2; } else { q[0] += s * .12; q[3] += n * .12; q[6] += n * .1; q[8] -= s * .1; q[13] = s * .08; }
      if (o.kind === 'push') { q[0] = q[3] = -1.25; q[6] = q[8] = -.75; q[7] = q[9] = .3; q[11] = .55; q[16] = .3; } else if (o.kind === 'pull') { q[0] = .5; q[3] = .55; q[6] = .25; q[8] = .4; q[11] = -.4; } else if (o.kind === 'side') { q[13] = o.turn * .4; q[1] = 1.2; q[4] = -1.2; }
      const u = clamp(o.t / o.long, 0, 1); return { spin: o.kind === 'twist' ? o.turn * TAU * (1 - (1 - u) ** 2) : 0, tilt: o.kind === 'lift' ? -.35 : o.kind === 'pull' ? .3 : o.kind === 'push' ? -.15 : 0, quick: !!a.hang };
    },
    // Standing ready without standing. Writes the legs into q and returns how high you are.
    hover(q, t, w = 1) { for (const [i, v] of [[6, AFLOAT.tL], [7, AFLOAT.kL], [8, AFLOAT.tR], [9, AFLOAT.kR], [18, .75], [19, .85], [10, 0]]) q[i] = lerp(q[i], v, w); q[0] = lerp(q[0], -.75 + .06 * Math.sin(t * 1.7), w); q[1] = lerp(q[1], .55, w); q[2] = lerp(q[2], -.8, w); q[3] = lerp(q[3], -1.1 + .06 * Math.sin(t * 1.9), w); q[4] = lerp(q[4], -.3, w); q[5] = lerp(q[5], -.75, w); q[20] = lerp(q[20], .1, w); q[21] = lerp(q[21], .1, w); q[11] = lerp(q[11], .04, w); return (.17 + .035 * Math.sin(t * 2.1)) * w; },
    get held() { return k; },
    // real: seconds since the last picture. on: in a fight in this style. line: draws one thread of light.
    draw(dt, real, on, foes, line) {
      clock += dt; const c = me.atk?.c, act = on && !!c?.psi, u = act ? clamp(me.atk.t / c.at, 0, 1) : 0; near = lerp(near, on && (act || me.chainT > 0 || me.charge > .2) ? 1 : on ? .35 : 0, 1 - Math.exp(-real * 4)); k = lerp(k, act ? 1 : 0, 1 - Math.exp(-real * 9));
      self.yaw = pl.face + (me.spun || 0); self.rise = me.rise; palms.forEach((m, i) => { m.visible = k > .02 && !body().first; if (!m.visible) return; out(self, limb(body().pose, i ? 'hR' : 'hL', tmp)); m.position.copy(tmp); m.scale.setScalar(.11 + .05 * k + .012 * Math.sin(clock * 5 + i * 2)); m.material.uniforms.k.value = k * (soft() ? .5 : .85); });
      let n = 0; for (const a of foes) if (a.psiK > 0 && n < shells.length && a.st !== 'dead') { const m = shells[n++], h = a.h * (a.jet ? a.d.size || 1 : 1); m.visible = true; m.position.copy(a.p).setY(a.p.y + h * .52); m.scale.set(Math.max(.62, a.r * 1.25), h * .62, Math.max(.62, a.r * 1.25)); m.material.uniforms.k.value = a.psiK * (soft() ? .3 : .52); m.material.uniforms.t.value = clock; if (act && line && me.atk.to === a && a.psiK > .3) for (const [i, y] of [[0, .8], [1, .28]]) { if (body().first) break; out(self, limb(body().pose, i ? 'hR' : 'hL', tmp)); line(tmp.clone(), S.copy(a.p).setY(a.p.y + h * y).clone(), .035, .16, .55 * a.psiK * (soft() ? .5 : 1)); } } for (; n < shells.length; n++) shells[n].visible = false;
      // The gust out of your open hand: it swells, widens and thins out.
      { const g = me.atk?.gust, a = me.atk?.a; if (g > 0 && a && line) { const w = Math.min(1, g * 14) * Math.exp(-g * 2.6) * (soft() ? .4 : 1), h = Math.min(a.h * .55, 1.7); if (body().first) tmp.set(pl.p.x + Math.sin(pl.face) * .7, pl.p.y + 1.3, pl.p.z + Math.cos(pl.face) * .7); else out(self, limb(body().pose, 'hR', tmp)); const o = tmp.clone(), to = S.copy(a.p).setY(a.p.y + h).clone(); line(o, to, .1, .5 + Math.min(1.3, g * 5), 1.1 * w); line(o, to, .05, .3, 1.3 * w); } }
      rocks.visible = near > .02; if (!rocks.visible) { for (const s of stones) s.k = 0; return; } const G = pl.p.y; idle += real * lerp(.35, 1.1, near);
      stones.forEach((s, i) => {
        if (s.fly) { const f = s.fly; f.t += dt / f.long; if (f.t >= 1 || !f.a) { if (f.a) burst(s.p, 4, '#b8b2a2', 4, 3, .8); s.fly = null; s.k = -.5; } else { tmp.copy(f.a.p).setY(f.a.p.y + f.a.h * f.y); s.p.lerpVectors(f.from, tmp, f.t * f.t); } }
        else { s.k = Math.min(near, s.k + real * (.9 + (i % 4) * .25)); const v = Math.max(0, s.k), w = s.w + idle * (i % 2 ? 1 : .8), r = s.r * (1 - .18 * u * k); s.p.set(pl.p.x + Math.sin(w) * r, G + v * s.y * (1 + .5 * k) + .05 * Math.sin(clock * 2 + i) * v, pl.p.z + Math.cos(w) * r); }
        const z = s.size * clamp(s.k * 4 + (s.fly ? 9 : 0), 0, 1) * (s.fly ? 1.5 : 1); M.compose(s.p, Q.setFromEuler(E.set(clock * 1.3 + i, clock + i * 2, i)), S.setScalar(z)); rocks.setMatrixAt(i, M);
      }); rocks.instanceMatrix.needsUpdate = true;
    },
    clear() { for (const m of [...palms, ...shells]) m.visible = false; rocks.visible = false; near = k = 0; for (const s of stones) { s.fly = null; s.k = 0; } }
  };
  // Two or three of the stones round you go for them.
  function hurl(a) { for (let i = 0; i < 2; i++) { const s = stones[spare++ % STONES]; if (s.fly) continue; s.fly = { a, from: s.p.clone(), t: 0, long: .13 + i * .05, y: .35 + Math.random() * .45 }; } snd.whoosh?.(false); if (Math.random() < .5) ring(a.p, .3, a.r + .7, .3, '#' + light.getHexString(), false); }
}
