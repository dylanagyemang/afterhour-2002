// Other people with float packs. They hang about at the race pads, race you round the city and join your conga line.
import * as THREE from 'three';
import { JOINTS, clamp, lerp, rng } from './core.js';
import { Loose, Shock } from './impact.js';
import { figure, heroMat, dressed } from './people.js';

const SUITS = [['#ff5a2a', '#2b1a1a'], ['#22b8ff', '#13283a'], ['#c9f02e', '#26301a'], ['#ff5fc0', '#33182c'], ['#ffd21a', '#3a2c10'], ['#9a7bff', '#221a3a'], ['#35e08a', '#12302a'], ['#f4f1dc', '#5a2020']];
const looks = new Map(); // one body for each suit
function look(n) {
  if (looks.has(n)) return looks.get(n);
  const r = rng(n * 77 + 5), d = dressed('street', r), [top, bot] = SUITS[n], g = figure({ face: n % 2 ? 'orin' : 'vale', head: ['pony', 'crop', 'locs', 'buns', 'cap', 'bob', 'afro', 'long'][n % 8], extra: 'phones', visor: true, ink: { ...d.ink, top, bot, shoe: '#f4f7f8', trim: SUITS[(n + 3) % SUITS.length][0], glass: SUITS[(n + 3) % SUITS.length][0] } });
  looks.set(n, g); return g;
}
export class Jet {
  constructor(n) {
    this.n = n; this.pose = new Float32Array(JOINTS); this.goal = new Float32Array(JOINTS); this.mats = new Map(); this.p = new THREE.Vector3(); this.face = 0; this.tilt = 0; this.walk = 0; this.shock = new Shock(); this.loose = new Loose();
    this.group = new THREE.Group(); this.mesh = new THREE.Mesh(look(n % SUITS.length), this.material(null)); this.mesh.position.y = -.95; this.mesh.frustumCulled = false; this.group.add(this.mesh); this.group.rotation.order = 'YXZ'; this.group.visible = false;
  }
  material(env) { if (!this.mats.has(env)) this.mats.set(env, heroMat(env, this.pose)); return this.mats.get(env); }
  // One number that is none would stay in the pose for good, and nobody with such a pose can be seen. So start again from standing there.
  mend() { let s = this.tilt + this.face; for (let i = 0; i < JOINTS; i++) s += this.pose[i]; if (Number.isFinite(s)) return; this.pose.fill(0); this.goal.fill(0); this.loose.clear(); this.shock.clear(); if (!Number.isFinite(this.tilt)) this.tilt = 0; if (!Number.isFinite(this.face)) this.face = 0; }
  // Eases into the wanted pose and puts the body where it belongs.
  show(dt, parent, env, spin = 0, roll = 0) {
    if (!Number.isFinite(spin)) spin = 0; if (!Number.isFinite(roll)) roll = 0; this.mend();
    if (this.group.parent !== parent) parent.add(this.group);
    this.mesh.material = this.material(env); const k = 1 - Math.exp(-dt * 14); for (let i = 0; i < JOINTS; i++) this.pose[i] += (this.goal[i] - this.pose[i]) * k;
    if (dt > 0) this.loose.move(this.pose, dt, this.p, this.face + spin + this.pose[12]); this.group.visible = true; this.group.position.copy(this.p); this.group.position.y += .95; this.group.rotation.set(this.tilt, this.face + spin, roll);
  }
  hide() { this.group.visible = false; }
  // Seen through walls: the same body as a glowing outline, only where something is in front of it. glow is the other way round: only where nothing is.
  scan(on, tint) { this.outline('ray', on, tint, THREE.GreaterDepth); }
  glow(on, tint) { this.outline('halo', on, tint, THREE.LessEqualDepth); }
  outline(which, on, tint, depthFunc) {
    if (!on) { if (this[which]) this[which].visible = false; return; }
    if (!this[which]) { const m = this.material(null), o = this[which] = new THREE.Mesh(this.mesh.geometry, new THREE.ShaderMaterial({ vertexShader: m.vertexShader, uniforms: { ...m.uniforms, tint: { value: new THREE.Color() } }, defines: m.defines, transparent: true, depthWrite: false, depthFunc, polygonOffset: true, polygonOffsetFactor: which === 'halo' ? -1 : 0, polygonOffsetUnits: which === 'halo' ? -2 : 0, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, // seen against a bright shop as well as in the dark
      fragmentShader: 'uniform vec3 tint;varying vec3 vN,vW;void main(){float r=1.-abs(dot(normalize(vN),normalize(cameraPosition-vW)));float k=(.22+1.1*r*r)*(.8+.2*step(.5,fract(vW.y*9.)));gl_FragColor=vec4(tint*k,min(.8,.25+k*.6));}' })); o.position.copy(this.mesh.position); o.scale.copy(this.mesh.scale); o.frustumCulled = false; o.renderOrder = 8; o.layers.set(1); this.group.add(o); }
    const o = this[which]; o.geometry = this.mesh.geometry; o.visible = true; o.material.uniforms.tint.value.copy(tint);
  }
  // Other clothes. They belong to this one until lent to someone else.
  wear(geometry) { if (this.own) this.mesh.geometry.dispose(); this.mesh.geometry = geometry; this.mesh.scale.setScalar(geometry.userData.tall || 1); this.ray?.scale.copy(this.mesh.scale); this.halo?.scale.copy(this.mesh.scale); this.own = true; }
  lend() { this.own = false; }
}
export { flyPose } from './motion.js';
// Walking or running by the angle w, or standing about with hands in front if it is null.
export function stride(q, w, t) { q.fill(0); q[1] = .12; q[4] = -.12; if (w === null) { q[0] = -.5 + Math.sin(t * 2) * .08; q[2] = -1.1; q[3] = -.08; q[5] = -.2; q[7] = q[9] = .04; return; } const s = Math.sin(w), c = Math.cos(w), a = .55; q[6] = -s * a; q[8] = s * a; q[7] = Math.max(0, c) * a * 1.5 + .05; q[9] = Math.max(0, -c) * a * 1.5 + .05; q[0] = s * a * .9; q[3] = -s * a * .9; q[2] = q[5] = -.35; }
// Conga: three steps and a kick, hands on the shoulders of the one in front. The leader's hands are free.
export function congaPose(q, b, air, lead) {
  const step = Math.sin(Math.PI * b), beat = ((Math.floor(b) % 4) + 4) % 4, f = b - Math.floor(b), kick = beat === 3 ? Math.sin(f * Math.PI) : 0, side = Math.floor(b / 4) % 2 ? 1 : 0;
  if (lead) { q[0] = -2.3 + step * .35; q[3] = -2.3 - step * .35; q[1] = .45; q[4] = -.45; q[2] = q[5] = -.55; } else { q[0] = q[3] = -1.42 + step * .06; q[1] = .06; q[4] = -.06; q[2] = q[5] = -.12; }
  q[6] = -.1 - Math.max(0, step) * .42; q[7] = .15 + Math.max(0, step) * .75; q[8] = -.1 - Math.max(0, -step) * .42; q[9] = .15 + Math.max(0, -step) * .75;
  if (kick) { const a = side ? 6 : 8; q[a] = lerp(q[a], -1.05, kick); q[a + 1] = lerp(q[a + 1], .1, kick); }
  if (air) { q[6] += .1; q[8] += .1; q[7] += .25; q[9] += .25; }
  q[10] = air ? 0 : -Math.abs(step) * .035; q[11] = .05;
}

/* ---------- the conga line ---------- */
const GAP = .95;
export function createConga(size) {
  const jets = Array.from({ length: size }, (_, i) => new Jet(i + 3)), trail = [], tmp = new THREE.Vector3(); let on = false, room = () => true;
  // Room for the whole line straight behind you is not certain, so it starts as a loose crowd and forms up as you move.
  function gather(p, face) {
    trail.length = 0; trail.push(p.clone());
    jets.forEach((j, i) => { const a = face + Math.PI + (i - size / 2) * .5, d = 2.2 + (i % 3) * .9; j.p.set(p.x + Math.sin(a) * d, p.y, p.z + Math.cos(a) * d); if (!room(j.p)) j.p.copy(p); j.face = Math.atan2(p.x - j.p.x, p.z - j.p.z); j.home = j.p.clone(); });
  }
  // A point this far back along the way the leader came.
  function behind(d, o) { let left = d; for (let i = 1; i < trail.length; i++) { const l = trail[i].distanceTo(trail[i - 1]); if (left <= l && l > 0) return o.lerpVectors(trail[i - 1], trail[i], left / l); left -= l; } return left < .02 ? o.copy(trail.at(-1)) : null; }
  return {
    get active() { return on; }, jets,
    start(p, face, free) { on = true; room = free; gather(p, face); },
    stop() { on = false; for (const j of jets) j.hide(); },
    update(dt, p, face, air, beat, parent, env) {
      if (!on) return;
      if (trail[0].distanceTo(p) > 7) gather(p, face); // you were taken somewhere else
      if (trail[0].distanceTo(p) > .12) trail.unshift(p.clone()); if (trail.length > 900) trail.length = 900;
      let ahead = p; jets.forEach((j, i) => {
        const spot = behind((i + 1) * GAP, tmp) || j.home, dx = spot.x - j.p.x, dy = spot.y - j.p.y, dz = spot.z - j.p.z, far = Math.hypot(dx, dy, dz), move = Math.min(far, Math.max(far * 9, 2.5) * dt);
        if (far > .001) j.p.addScaledVector(new THREE.Vector3(dx, dy, dz).divideScalar(far), move);
        const lx = ahead.x - j.p.x, lz = ahead.z - j.p.z, want = Math.hypot(lx, lz) > .15 ? Math.atan2(lx, lz) : j.face, turn = Math.atan2(Math.sin(want - j.face), Math.cos(want - j.face)); j.face += turn * Math.min(1, dt * 10);
        congaPose(j.goal, beat, air, false); if (spot === j.home) { j.goal[0] = -.9; j.goal[3] = -.9; j.goal[2] = j.goal[5] = -1.4; }
        j.tilt += ((air ? .16 : 0) - j.tilt) * Math.min(1, dt * 4); j.show(dt, parent, env, 0, Math.sin(Math.PI * beat) * .05); ahead = j.p;
      });
    }
  };
}
