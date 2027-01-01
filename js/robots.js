// Machines that fight: a swordsman, a gunner on two legs, a walker as heavy as a warden, one that flies, and two turrets. In 2002 the special
// unit brings them along. By 2602 nobody is left to switch them off. The bodies and how they move come from the Cyberpunk Game Kit by Quaternius
// (CC0), packed into models/robots.bin. Paint, rust and the way one movement runs into the next are made here.
// To the rest of the game one of these is a Beast like those in js/beasts.js.
import * as THREE from 'three';
import { GB, clamp, mat } from './core.js';

const V = THREE.Vector3, Q = THREE.Quaternion, TAU = Math.PI * 2;
// Two coats of paint, by the names of the materials: the unit's, and what is left of it in 2602. The second number is how much it shines by itself.
const COATS = {
  law: { main: [[.035, .06, .15]], main2: [[.62, .67, .74]], edge: [[.8, .85, .9]], dark: [[.035, .04, .05]], eye: [[.25, .6, 1], 1.7], grey: [[.13, .15, .18]], light: [[.27, .3, .34]], accent: [[.95, .62, .06]], blade: [[.3, .75, 1], 1.1], rim: [[.75, .95, 1], 1.8] },
  wild: { main: [[.33, .13, .05]], main2: [[.27, .25, .21]], edge: [[.42, .36, .28]], dark: [[.05, .045, .04]], eye: [[1, .12, .04], 2.2], grey: [[.12, .11, .1]], light: [[.22, .2, .17]], accent: [[.5, .3, .05]], blade: [[1, .3, .06], 1.1], rim: [[1, .62, .2], 1.8] },
  // Half machine, half what hatched: shell instead of paint, and embers where the lamps were.
  xeno: { main: [[.075, .045, .09]], main2: [[.13, .075, .12]], edge: [[.5, .16, .06], .5], dark: [[.03, .022, .035]], eye: [[1, .34, .06], 2.6], grey: [[.06, .045, .07]], light: [[.17, .11, .15]], accent: [[.3, .07, .03], .25], blade: [[1, .36, .08], 1.5], rim: [[1, .7, .25], 2.1] }
};
const PART = { accent: 1, eye: 2, main: 3, main2: 3 }; // what the shader draws on it: warning stripes, the rings of a lens, plates of another colour
const LOOPS = new Set(['idle', 'walk', 'run', 'shoot']), KINDS = ['blade', 'gunner', 'hulk', 'hornet', 'turret', 'cannon'], shapes = {}, pool = {}, skins = {};
export const isRobot = k => KINDS.includes(k), ROBOTS = KINDS, built = () => !!shapes.blade;
const paint = coat => skins[coat] ||= mat({ defs: ['ROBOT', 'GLOSS'], side: THREE.DoubleSide, uniforms: { uEra: { value: 0 }, uWorn: { value: coat === 'wild' ? 1 : coat === 'xeno' ? .5 : .06 } } });
// What has grown out of one of those: horns along the back and shoulders and blisters that glow. where: bone, middle, how wide, how large.
const GROWN = { blade: [['chest', 0, 1.42, -.08, .3, .8], ['shoulderl', .2, 1.45, -.02, .12, .75], ['shoulderr', -.2, 1.45, -.02, .12, .75]], hulk: [['body', 0, 1.6, -.72, .8, 2], ['body', 0, .75, -.8, .6, 1.3], ['leg1l', 1.1, 1.5, -.05, .3, 1.35], ['leg1r', -1.1, 1.5, -.05, .3, 1.35]], gunner: [['body', 0, 1.2, -.2, .5, 1.2]], hornet: [['head', 0, .75, -.15, .3, .8]] }, SHELL = [.09, .05, .1], EMBER = [1, .3, .06]; let hide = null;
function growth(b, s) {
  hide ||= mat({ side: THREE.DoubleSide, uniforms: { uEra: { value: 0 } } }); const out = []; for (const [bone, x, y, z, w, k] of GROWN[b.kind] || []) {
    const i = b.names.indexOf(bone); if (i < 0) continue; const g = new GB(); for (let n = 0; n < 9; n++) { const u = n / 8 * 2 - 1, r = (n * 7 % 5) / 5, h = (.3 + .32 * r) * k * (1.15 - .5 * Math.abs(u)); g.mtx(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-.75 - .5 * r, 0, -u * .85)).setPosition(u * w, -.06 * k * Math.abs(u), (n % 2) * -.12 * k)); g.lathe([[.075 * k, -.05], [.06 * k, h * .35], [.03 * k, h * .75], [0, h]], 6, [SHELL, SHELL, [.32, .1, .06], EMBER], .5); g.home(); }
    for (let n = 0; n < 6; n++) { const u = n / 5 * 2 - 1; g.ball(u * w * .85, .03 * k, (n % 2 ? .1 : -.05) * k, (.045 + .02 * (n % 3)) * k, 6, EMBER, 1.7).ball(u * w * .7, -.05 * k, .03 * k, .1 * k, 6, SHELL, 0, .8); }
    const m = new THREE.Mesh(g.geo(), hide), p = s.bones[i].p; m.position.set(x - p.x, y - p.y, z - p.z); m.frustumCulled = false; b.bones[i].add(m); out.push(m);
  } return out;
}
let asked = null;
export const assemble = () => asked ||= fetch(new URL('../models/robots.bin', import.meta.url)).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => {
  const n = new DataView(b).getUint32(0, true), { fps, mats, robots } = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n)));
  for (const d of robots) {
    let at = 4 + n + d.at; const take = (T, k) => { const a = new T(b, at, k); at += Math.ceil(k * T.BYTES_PER_ELEMENT / 4) * 4; return a; }, P = take(Int16Array, d.n * 3), N = take(Int8Array, d.n * 3), M = take(Uint8Array, d.n), J = take(Uint8Array, d.n * 4), W = take(Uint8Array, d.n * 4), I = take(Uint16Array, d.t * 3), k = d.bones.length;
    const s = shapes[d.name] = { bones: d.bones.map(([name, up, x, y, z]) => ({ name, up, p: new V(x, y, z) })), clips: {}, pace: d.pace || {}, geo: {} }; for (const [name, l] of d.clips) s.clips[name] = { n: l, long: (l - 1) / fps, q: Float32Array.from(take(Int16Array, l * k * 4), v => v / 32767), t: Float32Array.from(take(Int16Array, l * k * 3), v => v / 8000) };
    const same = { position: new THREE.BufferAttribute(Float32Array.from(P, v => v / 8000), 3), normal: new THREE.BufferAttribute(Float32Array.from(N, v => v / 127), 3), uv: new THREE.BufferAttribute(Float32Array.from({ length: d.n * 2 }, (_, i) => i & 1 ? 0 : PART[mats[M[i >> 1]]] || 0), 2), skinIndex: new THREE.BufferAttribute(new Uint8Array(J), 4), skinWeight: new THREE.BufferAttribute(new Uint8Array(W), 4, true) }, index = new THREE.BufferAttribute(new Uint16Array(I), 1);
    for (const [coat, c] of Object.entries(COATS)) { const g = s.geo[coat] = new THREE.BufferGeometry(), col = new Float32Array(d.n * 3), glow = new Float32Array(d.n); for (let i = 0; i < d.n; i++) { const [rgb, g = 0] = c[mats[M[i]]]; col.set(rgb, i * 3); glow[i] = g; } for (const a in same) g.setAttribute(a, same[a]); g.setAttribute('aCol', new THREE.BufferAttribute(col, 3)); g.setAttribute('aGlow', new THREE.BufferAttribute(glow, 1)); g.setIndex(index); }
  }
}).catch(() => { asked = null; });

const qa = new Q(), qb = new Q(), va = new V(), vb = new V(), E = new THREE.Euler(), near = a => Math.atan2(Math.sin(a), Math.cos(a));
class Robot {
  constructor(kind) {
    const s = this.s = shapes[kind]; this.robot = true; this.kind = kind; this.names = s.bones.map(b => b.name); this.rest = s.bones.map(b => b.up < 0 ? b.p : b.p.clone().sub(s.bones[b.up].p)); this.bones = s.bones.map((b, i) => { const o = new THREE.Bone(); o.position.copy(this.rest[i]); return o; }); s.bones.forEach((b, i) => { if (b.up >= 0) this.bones[b.up].add(this.bones[i]); });
    this.mesh = new THREE.SkinnedMesh(s.geo.law, paint('law')); this.mesh.add(this.bones[0]); this.mesh.updateMatrixWorld(true); this.mesh.bind(new THREE.Skeleton(this.bones)); this.mesh.frustumCulled = false; this.wasQ = this.bones.map(() => new Q()); this.wasT = this.bones.map(() => new V()); this.reset();
  }
  wear(coat) { this.coat = coat; if (coat === 'xeno') this.grown ||= growth(this, this.s); for (const m of this.grown || []) m.visible = coat === 'xeno'; this.mesh.geometry = this.s.geo[coat]; this.mesh.material = paint(coat); return this; }
  reset() { this.clip = ''; this.at = Math.random() * 2; this.mix = 1; this.base = null; this.yaw = this.pitch = this.kick = 0; this.shot = 0; }
  // From one movement to the next: what it did just now fades out while the new one begins.
  go(name, soft = .14) { if (this.clip === name) return; this.bones.forEach((b, i) => { this.wasQ[i].copy(b.quaternion); this.wasT[i].copy(b.position); }); this.mix = this.clip ? 0 : 1; this.soft = soft; this.clip = name; this.at = LOOPS.has(name) ? Math.random() : 0; }
  // a: whose body it is. dt: nought while time stands still.
  play(a, dt, size) {
    const st = a.st, C = this.s.clips; if (!C.idle) return this.aim(a, dt);
    const sp = Math.hypot(a.v.x, a.v.z) / size, u = clamp(a.t / (a.stay || 1), 0, 1), cut = C.slash ? 'slash' : 'attack', loose = st === 'fly' || st === 'down' || st === 'hurt' && a.air, slam = !!C.jump && a.move !== 'throw' && a.kind === 'hulk' || a.rip || a.kind === 'blade'; let fix = null;
    if (st === 'dead') { this.go('death', .1); fix = Math.max(0, a.t - (a.fall?.from || 0)); }
    else if (loose) { this.go(C.hurt ? 'hurt' : C.jump ? 'jump' : 'idle', .1); fix = C[this.clip].long * (.45 + .2 * Math.sin(a.t * 9)); }
    else if (st === 'hurt') { this.go(C.hurt ? 'hurt' : 'idle', .06); if (C.hurt) fix = Math.min(C.hurt.long * .7, a.t); }
    else if (st === 'drop' && a.from > 0) { this.go(C.jump ? 'jump' : 'idle'); fix = C[this.clip].long * .5; }
    else if (st === 'wind' && slam) { this.go(cut, .1); fix = C[cut].long * .4 * u * (2 - u); }
    else if (st === 'strike' && slam) { this.go(cut, .1); fix = C[cut].long * Math.min(1, .4 + a.t * (a.kind === 'hulk' ? 1.5 : 1.9)); }
    else if (st === 'wind') this.go('idle');
    else if (st === 'strike') this.go('shoot', .05);
    else if (a.swat) this.go(sp > 7 ? 'run' : sp > 1.5 ? 'walk' : 'idle', .3);
    else this.go(sp < .5 ? 'idle' : sp > (this.s.pace.walk || 2) * 1.5 ? 'run' : 'walk', .18);
    const c = C[this.clip], pace = this.s.pace[this.clip]; this.at += dt * (pace && !a.swat ? clamp(sp / pace, .5, 1.9) : 1); const t = fix ?? this.at % c.long, f = clamp(t / c.long, 0, 1) * (c.n - 1), i = Math.min(c.n - 1, f | 0), j = Math.min(c.n - 1, i + 1), k = f - i, n = this.bones.length; this.mix = Math.min(1, this.mix + dt / (this.soft || .14)); const m = this.mix * this.mix * (3 - 2 * this.mix);
    for (let b = 0; b < n; b++) { qa.fromArray(c.q, (i * n + b) * 4).slerp(qb.fromArray(c.q, (j * n + b) * 4), k); va.fromArray(c.t, (i * n + b) * 3).lerp(vb.fromArray(c.t, (j * n + b) * 3), k); const o = this.bones[b]; if (m < 1) { o.quaternion.copy(this.wasQ[b]).slerp(qa.normalize(), m); o.position.copy(this.wasT[b]).lerp(va, m); } else { o.quaternion.copy(qa).normalize(); o.position.copy(va); } }
  }
  // A turret: the foot stays as it landed, the head turns and nods, and every shot kicks it back.
  aim(a, dt) {
    if (this.base === null || a.st === 'drop') this.base = a.face; const [foot, head] = this.bones, soft = r => 1 - Math.exp(-dt * r), dead = a.st === 'dead', loose = a.st === 'fly' || dead && !a.fall; if (a.fired > this.shot && a.st === 'strike') this.kick = 1; this.shot = a.st === 'strike' ? a.fired || 0 : 0; this.kick *= 1 - soft(14);
    const T = a.mark, l = T ? Math.hypot(T.x - a.p.x, T.z - a.p.z) : 1, want = dead ? .75 : a.st === 'hurt' ? .3 : T ? clamp(-Math.atan2(T.y - a.p.y - 1, l), -.9, .5) : Math.sin((this.at += dt) * .9) * .06; this.pitch += (want - this.pitch) * soft(dead ? 4 : 9); const turn = loose ? 0 : near(this.base - a.face);
    foot.quaternion.setFromEuler(E.set(0, turn, 0)); foot.position.copy(this.rest[0]); head.quaternion.setFromEuler(E.set(this.pitch - this.kick * .07, -turn + (dead ? .5 : 0), dead ? .2 : 0, 'YXZ')); head.position.copy(this.rest[1]); head.position.y -= dead ? .06 : 0; head.position.z -= this.kick * .07;
  }
}
export const build = (kind, coat = 'law') => { const b = pool[kind]?.pop() || new Robot(kind); b.reset(); return b.wear(coat); };
export const scrap = b => { b.mesh.removeFromParent(); (pool[b.kind] ||= []).push(b); };
