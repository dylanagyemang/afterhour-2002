// Guns from the outfitter. They change what a quick tap on Blast does: more shots, harder ones, or both. Hold Blast and you still use your bare hands.
// The gun comes out as you fire and goes away again. Its lights and its shots have the colour of your exhaust.
import * as THREE from 'three';
import { GB } from './core.js';
import { limb } from './kata.js';

// shots: from one tap. gap: seconds between them (0: all at once). hurt: of each shot, next to 8 from the bare hand. rest: seconds to the next tap.
// spread: how far they scatter, speed and far: metres a second and seconds in the air, through: goes on through those it hits, size: of the bolt. two: one in each hand, both: held with both.
// mag: how many taps until it is empty, load: seconds to fill it again. Bare hands never run out.
// pit: how much of its harm is left in the Pit, .6 if it does not say.
export const HANDS = { id: 'hands', name: 'Bare hands', what: 'One bolt a tap. Tap fast for a storm of them out of both hands, with a big one to end it, then six seconds to recover', cost: 0, shots: 1, gap: 0, hurt: 8, rest: .3, spread: 0, speed: 46, far: 1.3, size: .27 };
export const GUNS = [HANDS,
  { id: 'spark', name: 'Spark pistol', what: 'Bolts hit 75% harder. 12 taps', mag: 12, load: 0.85, cost: 120, shots: 1, gap: 0, hurt: 14, rest: .28, spread: 0, speed: 56, far: 1.3, size: .25 },
  { id: 'twins', name: 'Twin pistols', what: 'One in each hand: two bolts a tap. 10 taps', mag: 10, load: 1.1, cost: 240, shots: 2, gap: .09, hurt: 11, rest: .3, spread: .012, speed: 56, far: 1.3, size: .23, two: true },
  { id: 'burst', name: 'Burst rifle', what: 'Four quick bolts a tap. 8 taps', mag: 8, load: 1.15, cost: 380, shots: 4, gap: .07, hurt: 9, rest: .5, spread: .014, speed: 66, far: 1.3, size: .2, both: true },
  { id: 'scatter', name: 'Scatter gun', what: 'Eight bolts in a wide cone. Best up close. 6 taps', mag: 6, load: 1.35, cost: 420, shots: 8, gap: 0, hurt: 8.5, rest: .75, spread: .12, speed: 44, far: .4, size: .18, both: true },
  { id: 'goonz', name: 'GOONZ Gun', what: 'Break a King guard shield with three shots. 12 shots per reload', mag: 12, load: 1.25, cost: 3000, shots: 1, gap: 0, hurt: 32, rest: .29, spread: .003, speed: 85, far: 1, size: .25, both: true, pit: .55 },
  { id: 'rail', name: 'Rail cannon', what: 'One charged beam through everyone in its path. 1 shot per reload', mag: 1, load: 1.6, cost: 650, shots: 1, gap: 0, hurt: 60, rest: .85, spread: 0, speed: 95, far: 1, size: .4, through: true, both: true, pit: .36 }
];
export const gunOf = id => GUNS.find(g => g.id === id) || HANDS;

// Turns an arm until its hand is at `to`, as seen from the body, by a few small steps the right way. w: how much of it.
const arm = [0, 1, 2, 3].map(() => new THREE.Vector3()), off = new THREE.Vector3(), N3 = new THREE.Matrix3(), LIMITS = [[-2.6, .6], [-.9, .9], [-2.3, 0], [-1.3, 1.3]];
function reach(q, id, to, w) {
  const at = id === 'hL' ? [0, 1, 2, 22] : [3, 4, 5, 23], was = at.map(k => q[k]); // lift, out to the side, elbow, and across the chest
  for (let n = 0; n < 10; n++) {
    limb(q, id, off); off.negate().add(to); if (off.lengthSq() < 1e-5) break; at.forEach((k, i) => { q[k] += .02; limb(q, id, arm[i]); q[k] -= .02; arm[i].add(off).sub(to).multiplyScalar(50); });
    const d = (a, b) => arm.reduce((s, v) => s + v[a] * v[b], 0) + (a === b ? .004 : 0); N3.set(d('x', 'x'), d('x', 'y'), d('x', 'z'), d('y', 'x'), d('y', 'y'), d('y', 'z'), d('z', 'x'), d('z', 'y'), d('z', 'z')).invert(); off.applyMatrix3(N3);
    at.forEach((k, i) => { q[k] = Math.max(LIMITS[i][0], Math.min(LIMITS[i][1], q[k] + Math.max(-.45, Math.min(.45, arm[i].dot(off))))); });
  }
  const miss = limb(q, id, off).distanceTo(to); if (w < 0) { if (miss > .05) at.forEach((k, i) => { q[k] = was[i]; }); return miss; } // below 0: only if it gets there
  at.forEach((k, i) => { q[k] = was[i] + (q[k] - was[i]) * w; }); return miss;
}
const made = new Map(), DARK = [.05, .055, .07], STEEL = [.30, .33, .38], PALE = [.74, .77, .8], GRIP = [.10, .09, .085], BRASS = [.62, .42, .16], MUZZLE = { spark: .3, twins: .31, burst: .62, scatter: .5, goonz: .62, rail: .8 }; // MUZZLE: how far in front of the grip the shot comes out
// Two pieces, barrel along +z and the grip at the origin: the gun, and what glows on it.
export function gunGeo(id) {
  if (made.has(id)) return made.get(id); const g = new GB(), l = new GB(), W = [1, 1, 1], turn = new THREE.Matrix4();
  // Along the barrel: a tube, a run of rings round it. Leaning: a block tipped forwards or back, for grips and magazines.
  const tube = (b, x, y, z0, z1, r, c, r1 = r, n = 10) => { b.mtx(new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(x, y, 0)); b.cyl(0, z0, z1, 0, r, r1, n, c); b.home(); }, rings = (b, x, y, z0, n, step, r, c, w = .008) => { for (let i = 0; i < n; i++) tube(b, x, y, z0 + i * step, z0 + i * step + w, r, c); };
  const lean = (b, x, y, z, a, sx, sy, sz, c) => { b.mtx(turn.clone().makeRotationX(a).setPosition(x, y, z)); b.box(0, 0, 0, sx, sy, sz, c); b.home(); }, sides = f => { f(1); f(-1); };
  const grip = (y = -.115, z = -.035, w = .034) => { lean(g, 0, y, z, .2, w, .13, .05, GRIP); for (let i = 0; i < 4; i++) lean(g, 0, y + .022 + i * .022, z + .006 + i * .0044, .2, w + .004, .007, .052, DARK); }, guard = (z = .035) => { g.box(0, -.032, z, .01, .006, .062, DARK).box(0, -.03, z + .03, .01, .034, .006, DARK); g.box(0, -.02, z - .004, .006, .024, .007, STEEL); };
  if (id === 'spark' || id === 'twins') {
    const two = id === 'twins', shell = two ? PALE : STEEL; grip(); guard();
    g.box(0, .004, .07, .036, .026, .24, DARK).box(0, .03, .06, .04, .034, .26, shell).box(0, .064, .055, .03, .008, .23, shell); // frame and slide
    sides(s => { for (let i = 0; i < 5; i++) g.box(s * .0205, .034, -.05 + i * .011, .003, .026, .005, DARK); g.box(s * .0205, .046, .1, .002, .012, .08, DARK); l.box(s * .0212, .037, .11, .002, .005, .12, W); });
    g.box(0, .072, -.055, .018, .012, .012, DARK).box(0, .072, .17, .006, .01, .012, DARK); tube(g, 0, .047, .18, .235, .0135, DARK); tube(g, 0, .047, .225, .3, .017, STEEL, .015); rings(g, 0, .047, .238, 3, .018, .0185, DARK, .006); tube(l, 0, .047, .294, .302, .009, W);
    if (two) { g.box(0, -.022, .15, .022, .022, .1, DARK); l.box(0, -.017, .202, .01, .01, .005, W); g.box(0, .074, .02, .014, .016, .05, DARK); l.box(0, .081, .047, .008, .006, .003, W); } else { tube(g, 0, -.006, .1, .2, .011, BRASS); g.box(0, -.01, .19, .018, .012, .02, DARK); } // a light under the twins, a power cell under the other
    lean(g, 0, -.128, -.043, .2, .03, .014, .048, shell);
  } else if (id === 'burst' || id === 'goonz') {
    if (id === 'goonz') for (const x of [-.046, .046]) g.box(x, .02, .18, .012, .06, .37, [.94, .02, .04]);
    grip(-.12); guard(.03); g.box(0, .004, .05, .05, .046, .34, DARK).box(0, .046, .03, .046, .036, .36, PALE); // lower and upper receiver
    lean(g, 0, -.13, .1, -.18, .03, .14, .056, STEEL); for (let i = 0; i < 3; i++) lean(g, 0, -.115 + i * .03, .097 - i * .0054, -.18, .034, .006, .058, DARK); // magazine
    g.box(0, .01, -.16, .03, .04, .08, DARK).box(0, .0, -.27, .036, .07, .16, PALE).box(0, -.03, -.345, .04, .12, .022, DARK).box(0, .07, -.26, .03, .014, .11, DARK); // stock
    g.box(0, .016, .33, .046, .056, .24, PALE); sides(s => { for (let i = 0; i < 5; i++) g.box(s * .0235, .028, .245 + i * .042, .003, .026, .022, DARK); l.box(s * .0242, .058, .33, .002, .005, .22, W); l.box(s * .0236, .064, .02, .002, .006, .2, W); g.box(s * .025, .03, -.02, .004, .02, .07, STEEL); });
    tube(g, 0, .044, .44, .56, .0115, STEEL); tube(g, 0, .044, .54, .615, .018, DARK, .016); rings(g, 0, .044, .556, 3, .017, .0195, STEEL, .005); tube(l, 0, .044, .612, .62, .009, W);
    g.box(0, .082, .12, .02, .01, .44, DARK); for (let i = 0; i < 12; i++) g.box(0, .092, -.08 + i * .036, .022, .005, .016, DARK); g.box(0, .097, .03, .034, .008, .07, DARK); tube(g, 0, .122, -.005, .065, .019, DARK, .021, 14); tube(l, 0, .122, .063, .067, .014, W, .014, 14); lean(g, 0, -.07, .36, .1, .024, .09, .03, GRIP); // rail, sight and foregrip
  } else if (id === 'scatter') {
    const WOOD = [.3, .16, .09]; grip(-.12, -.05, .038); guard(.02); g.box(0, -.002, .01, .062, .076, .2, STEEL).box(0, .074, .0, .04, .012, .16, DARK); sides(s => { g.box(s * .032, .016, -.01, .003, .036, .1, DARK); for (const z of [-.06, .07]) tube(g, s * .027, .012, z - .008, z + .008, .007, BRASS); });
    lean(g, 0, -.065, -.3, .24, .042, .09, .2, WOOD); g.box(0, -.005, -.12, .038, .05, .07, WOOD).box(0, -.052, -.395, .046, .118, .018, DARK); // stock
    sides(s => { tube(g, s * .024, .05, .1, .485, .0215, DARK, .0215, 14); tube(g, s * .024, .05, .46, .5, .025, STEEL, .025, 14); tube(l, s * .024, .05, .497, .502, .015, W, .015, 14); rings(g, s * .024, .05, .16, 2, .2, .0245, STEEL, .014); }); g.box(0, .07, .28, .01, .008, .4, STEEL).box(0, .078, .47, .006, .01, .01, BRASS);
    g.box(0, -.008, .26, .066, .05, .17, WOOD); for (let i = 0; i < 6; i++) g.box(0, -.01, .193 + i * .027, .069, .046, .008, DARK); // pump
    sides(s => { for (let i = 0; i < 4; i++) { tube(g, s * .04, .03, -.05 + i * .034, -.028 + i * .034, .011, [.55, .08, .05]); tube(g, s * .04, .03, -.055 + i * .034, -.05 + i * .034, .0115, BRASS); } l.box(s * .0315, .063, .01, .002, .005, .18, W); }); // spare shells
  } else {
    grip(-.13, -.04, .038); guard(.02); g.box(0, -.03, -.01, .08, .1, .3, PALE).box(0, .07, -.03, .05, .016, .22, DARK).box(0, -.01, -.21, .06, .08, .12, DARK).box(0, -.055, -.285, .05, .15, .03, STEEL).box(0, -.045, .17, .06, .1, .08, STEEL);
    sides(s => { g.box(s * .036, .008, .46, .018, .05, .6, STEEL).box(s * .047, .02, .46, .006, .024, .58, DARK); g.box(s * .042, -.018, -.02, .004, .06, .2, STEEL); tube(g, s * .05, .078, -.1, .1, .014, BRASS, .014, 12); rings(g, s * .05, .078, -.07, 4, .045, .0165, DARK, .01); l.box(s * .0425, .03, -.02, .003, .008, .2, W); });
    for (let i = 0; i < 6; i++) { g.box(0, -.006, .2 + i * .1, .1, .078, .026, DARK).box(0, .07, .2 + i * .1, .05, .012, .03, STEEL); l.box(0, .0, .232 + i * .1, .05, .006, .012, W); } // coils
    l.box(0, .03, .47, .02, .014, .58, W); g.box(0, -.014, .775, .11, .095, .03, STEEL); g.box(0, .086, .02, .024, .01, .16, DARK); tube(g, 0, .125, -.07, .12, .02, DARK, .026, 14); tube(l, 0, .125, .118, .122, .018, W, .018, 14); lean(g, 0, -.13, .3, -.06, .03, .13, .04, GRIP); sides(s => lean(g, s * .045, -.17, .62, s * .0, .01, .16, .014, DARK));
  }
  const both = [g.geo(), l.geo()]; made.set(id, both); return both;
}
// In your hands. skin: what the metal is drawn with.
export function createHolster(skin) {
  const glow = new THREE.MeshBasicMaterial(), one = () => { const g = new THREE.Group(), a = new THREE.Mesh(new THREE.BufferGeometry(), skin), b = new THREE.Mesh(a.geometry, glow); g.add(a, b); a.frustumCulled = b.frustumCulled = false; g.visible = false; return g; }, held = [one(), one()], tip = new THREE.Vector3(), back = new THREE.Vector3(), up = new THREE.Vector3(), x = new THREE.Vector3(), M = new THREE.Matrix4(), roll = new THREE.Quaternion(), lean = new THREE.Euler(), about = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI); let now = '', full = 1;
  const dress = (gun, colour) => { if (gun.id !== now) { now = gun.id; if (gun.cost) { const [a, b] = gunGeo(gun.id); for (const h of held) { h.children[0].geometry = a; h.children[1].geometry = b; } } } glow.color.copy(colour).multiplyScalar(.12 + .88 * full); };
  const inv = new THREE.Matrix4(), goal = new THREE.Vector3(), RIGHT = new THREE.Vector3(0, -.1, -.03), LEFT = { spark: new THREE.Vector3(.035, -.125, .0), burst: new THREE.Vector3(0, -.06, .35), scatter: new THREE.Vector3(0, -.04, .27), goonz: new THREE.Vector3(0, -.06, .35), rail: new THREE.Vector3(0, -.13, .3) };
  const sway = new THREE.Vector2(), last = new THREE.Vector2(); let seenAt = 0;
  return {
    // Where the shot leaves it, or null if it is not out. i: 0 right, 1 left.
    muzzle(i, out) { const h = held[i]; if (!h.visible || !(now in MUZZLE)) return null; h.updateWorldMatrix(true, false); return out.set(0, .045, MUZZLE[now]).applyMatrix4(h.matrixWorld); },
    // How full it is, 0 to 1: its light goes down with every shot.
    set full(v) { full = v; },
    // body: the mesh they belong to, with its feet at the origin. out: 0 to 1, whether the gun is drawn.
    show(body, pose, gun, out, colour) {
      if (!body) return; dress(gun, colour);
      held.forEach((h, i) => { h.visible = out > 0 && !!gun.cost && (!i || !!gun.two); if (!h.visible) return; if (h.parent !== body) body.add(h); limb(pose, i ? 'hL' : 'hR', tip); limb(pose, i ? 'hL' : 'hR', back, 1); back.sub(tip).negate().normalize(); up.set(0, 1, 0); if (Math.abs(back.y) > .95) up.set(0, 0, -1); x.crossVectors(up, back).normalize(); up.crossVectors(back, x); h.quaternion.setFromRotationMatrix(M.makeBasis(x, up, back)); h.position.copy(tip).addScaledVector(back, .045).addScaledVector(x, (i ? 1 : -1) * (body.geometry?.userData.hand || 0)); h.scale.setScalar(out); });
    },
    // Through your own eyes: low in the picture, pointing where you look. world: what to put it in, kick: 1 just after a shot, then down to 0.
    eyes(world, cam, gun, out, colour, kicks, load = 0, move = 0, calm = false) { // kicks: one for each hand. It climbs and comes back, and hangs behind a little when you turn. move: how fast you go, 0 to 1
       // load: how far on you are with filling it, 0 to 1. It dips and rolls to the side meanwhile
      dress(gun, colour); const t = performance.now() / 1000, dt = Math.min(.1, t - seenAt); seenAt = t; lean.setFromQuaternion(cam.quaternion, 'YXZ'); const dy = Math.atan2(Math.sin(lean.y - last.x), Math.cos(lean.y - last.x)), dx = lean.x - last.y; last.set(lean.y, lean.x); lean.order = 'XYZ'; if (!calm && Math.abs(dy) < .5) { sway.x += dy * .55; sway.y += dx * .45; } sway.multiplyScalar(Math.exp(-dt * 9)); sway.clampLength(0, .12); const bob = calm ? 0 : move, dip = load > 0 && load < 1 ? Math.min(1, load * 5, (1 - load) * 5) : 0, tap = Math.max(0, 1 - Math.abs(load - .62) * 14);
      held.forEach((h, i) => { h.visible = out > 0 && !!gun.cost && (!i || !!gun.two); if (!h.visible) return; if (h.parent !== world) world.add(h); h.quaternion.copy(cam.quaternion).multiply(about); const k = kicks[i] || 0, side = i ? -1 : 1, s = Math.sin(t * 9 + i * 1.6); h.quaternion.multiply(roll.setFromEuler(lean.set(-.5 * dip - k * (gun.both ? .16 : .3) + sway.y, .25 * dip + k * .05 * side - sway.x, side * (.75 * dip + k * .08) + sway.x * .8))); h.position.set((i ? -1 : 1) * (gun.two ? .3 : .24), -.25 - (1 - out) * .3 + k * .035 - .07 * dip + .03 * tap + Math.abs(s) * .008 * bob, -(gun.both ? .52 : .66) + k * (gun.both ? .13 : .09)).applyQuaternion(cam.quaternion).add(cam.position); h.scale.setScalar(1); });
    },
    // Through your own eyes again: your arms reach for the gun and hold it where it is, and it gives way where they cannot. busy: the left hand is at your belt.
    grasp(pose, mesh, out, busy) {
      if (!held[0].visible) return; mesh.updateWorldMatrix(true, false); inv.copy(mesh.matrixWorld).invert(); const two = held[1].visible, hold = (id, h, at, move) => {
        h.updateMatrix(); goal.copy(at).applyMatrix4(h.matrix); tip.copy(goal).applyMatrix4(inv); reach(pose, id, tip, out); if (!move) return; limb(pose, id, back).applyMatrix4(mesh.matrixWorld).sub(goal); h.position.add(back.clampLength(0, .3)); };
      hold('hR', held[0], RIGHT, true); if (two) hold('hL', held[1], RIGHT, true); else if (!busy) for (const k of [1, .8, .6, .45, .3]) { held[0].updateMatrix(); tip.copy(RIGHT).lerp(LEFT[now] || RIGHT, k).applyMatrix4(held[0].matrix).applyMatrix4(inv); if (reach(pose, 'hL', tip, k > .3 ? -1 : out) < .05) break; } // as far along the barrel as the arm goes
    },
    hide() { for (const h of held) h.visible = false; }
  };
}
