// Guns from the outfitter. They change what a quick tap on Blast does: more shots, harder ones, or both. Hold Blast and you still use your bare hands.
// The gun comes out as you fire and goes away again. Its lights and its shots have the colour of your exhaust.
import * as THREE from 'three';
import { GB } from './core.js';
import { limb } from './kata.js';

// shots: from one tap. gap: seconds between them (0: all at once). hurt: of each shot, next to 8 from the bare hand. rest: seconds to the next tap.
// spread: how far they scatter, speed and far: metres a second and seconds in the air, through: goes on through those it hits, size: of the bolt. two: one in each hand, both: held with both.
// mag: how many taps until it is empty, load: seconds to fill it again. Bare hands never run out.
// pit: how much of its harm is left in the Pit, .6 if it does not say.
export const HANDS = { id: 'hands', name: 'Bare hands', what: 'One bolt a tap', cost: 0, shots: 1, gap: 0, hurt: 8, rest: .3, spread: 0, speed: 46, far: 1.3, size: .27 };
export const GUNS = [HANDS,
  { id: 'spark', name: 'Spark pistol', what: 'Bolts hit 75% harder. 12 taps', mag: 12, load: 0.85, cost: 120, shots: 1, gap: 0, hurt: 14, rest: .28, spread: 0, speed: 56, far: 1.3, size: .25 },
  { id: 'twins', name: 'Twin pistols', what: 'One in each hand: two bolts a tap. 10 taps', mag: 10, load: 1.1, cost: 240, shots: 2, gap: .09, hurt: 11, rest: .3, spread: .012, speed: 56, far: 1.3, size: .23, two: true },
  { id: 'burst', name: 'Burst rifle', what: 'Four quick bolts a tap. 8 taps', mag: 8, load: 1.15, cost: 380, shots: 4, gap: .07, hurt: 9, rest: .5, spread: .014, speed: 66, far: 1.3, size: .2, both: true },
  { id: 'scatter', name: 'Scatter gun', what: 'Eight bolts in a wide cone. Best up close. 6 taps', mag: 6, load: 1.35, cost: 420, shots: 8, gap: 0, hurt: 8.5, rest: .75, spread: .12, speed: 44, far: .4, size: .18, both: true },
  { id: 'rail', name: 'Rail cannon', what: 'One heavy shot that goes through everyone in its way. 4 taps', mag: 4, load: 1.6, cost: 650, shots: 1, gap: 0, hurt: 60, rest: .85, spread: 0, speed: 95, far: 1, size: .4, through: true, both: true, pit: .36 }
];
export const gunOf = id => GUNS.find(g => g.id === id) || HANDS;

const made = new Map(), DARK = [.06, .065, .08], STEEL = [.34, .37, .42], PALE = [.72, .76, .8];
// Two pieces, barrel along +z and the grip at the origin: the gun, and what glows on it.
export function gunGeo(id) {
  if (made.has(id)) return made.get(id); const g = new GB(), l = new GB(), W = [1, 1, 1];
  if (id === 'spark' || id === 'twins') {
    g.box(0, -.09, -.02, .034, .13, .05, DARK).box(0, .02, .07, .042, .06, .25, id === 'twins' ? PALE : STEEL).box(0, .078, .05, .03, .014, .18, DARK).box(0, -.005, .15, .03, .03, .1, DARK).box(0, -.02, .05, .012, .03, .07, DARK); l.box(.022, .04, .08, .004, .014, .16, W).box(-.022, .04, .08, .004, .014, .16, W).box(0, .034, .197, .02, .026, .006, W);
  } else if (id === 'burst') {
    g.box(0, -.1, -.02, .036, .14, .055, DARK).box(0, .015, .06, .055, .085, .42, PALE).box(0, .03, -.24, .042, .075, .2, DARK).box(0, -.02, -.33, .045, .13, .03, STEEL).box(0, -.11, .12, .034, .13, .06, STEEL).box(0, .1, .02, .03, .035, .16, DARK).box(0, .02, .32, .036, .044, .16, DARK).box(0, .03, .44, .022, .022, .12, STEEL); for (const s of [-1, 1]) l.box(s * .029, .055, .1, .004, .012, .3, W); l.box(0, .032, .502, .016, .016, .006, W);
  } else if (id === 'scatter') {
    g.box(0, -.1, -.03, .038, .14, .055, DARK).box(0, .01, .0, .07, .09, .24, STEEL).box(0, .0, -.22, .045, .08, .24, [.3, .17, .1]).box(0, -.03, .24, .07, .05, .16, [.3, .17, .1]); for (const s of [-1, 1]) g.box(s * .026, .035, .28, .044, .044, .4, DARK); for (const s of [-1, 1]) l.box(s * .026, .045, .482, .024, .024, .006, W).box(s * .037, .055, -.01, .004, .014, .16, W);
  } else {
    g.box(0, -.11, -.02, .04, .15, .06, DARK).box(0, -.01, -.02, .09, .12, .34, PALE).box(0, .0, -.26, .07, .1, .16, DARK).box(0, -.09, .24, .034, .1, .05, DARK); for (const s of [-1, 1]) g.box(s * .038, .015, .4, .02, .07, .58, STEEL); for (let i = 0; i < 4; i++) g.box(0, .0, .2 + i * .15, .11, .1, .035, DARK); l.box(0, .034, .4, .034, .03, .56, W).box(.047, .06, -.02, .004, .02, .24, W).box(-.047, .06, -.02, .004, .02, .24, W);
  }
  const both = [g.geo(), l.geo()]; made.set(id, both); return both;
}
// In your hands. skin: what the metal is drawn with.
export function createHolster(skin) {
  const glow = new THREE.MeshBasicMaterial(), one = () => { const g = new THREE.Group(), a = new THREE.Mesh(new THREE.BufferGeometry(), skin), b = new THREE.Mesh(a.geometry, glow); g.add(a, b); a.frustumCulled = b.frustumCulled = false; g.visible = false; return g; }, held = [one(), one()], tip = new THREE.Vector3(), back = new THREE.Vector3(), up = new THREE.Vector3(), x = new THREE.Vector3(), M = new THREE.Matrix4(), roll = new THREE.Quaternion(), lean = new THREE.Euler(), about = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI); let now = '', full = 1;
  const dress = (gun, colour) => { if (gun.id !== now) { now = gun.id; if (gun.cost) { const [a, b] = gunGeo(gun.id); for (const h of held) { h.children[0].geometry = a; h.children[1].geometry = b; } } } glow.color.copy(colour).multiplyScalar(.12 + .88 * full); };
  return {
    // How full it is, 0 to 1: its light goes down with every shot.
    set full(v) { full = v; },
    // body: the mesh they belong to, with its feet at the origin. out: 0 to 1, whether the gun is drawn.
    show(body, pose, gun, out, colour) {
      if (!body) return; dress(gun, colour);
      held.forEach((h, i) => { h.visible = out > 0 && !!gun.cost && (!i || !!gun.two); if (!h.visible) return; if (h.parent !== body) body.add(h); limb(pose, i ? 'hL' : 'hR', tip); limb(pose, i ? 'hL' : 'hR', back, 1); back.sub(tip).negate().normalize(); up.set(0, 1, 0); if (Math.abs(back.y) > .95) up.set(0, 0, -1); x.crossVectors(up, back).normalize(); up.crossVectors(back, x); h.quaternion.setFromRotationMatrix(M.makeBasis(x, up, back)); h.position.copy(tip).addScaledVector(back, .045).addScaledVector(x, (i ? 1 : -1) * (body.geometry?.userData.hand || 0)); h.scale.setScalar(out); });
    },
    // Through your own eyes: low in the picture, pointing where you look. world: what to put it in, kick: 1 just after a shot, then down to 0.
    eyes(world, cam, gun, out, colour, kick, load = 0) { // load: how far on you are with filling it, 0 to 1. It dips and rolls to the side meanwhile
      dress(gun, colour); const k = Math.max(0, kick * 3 - 2), dip = load > 0 && load < 1 ? Math.min(1, load * 5, (1 - load) * 5) : 0, tap = Math.max(0, 1 - Math.abs(load - .62) * 14);
      held.forEach((h, i) => { h.visible = out > 0 && !!gun.cost && (!i || !!gun.two); if (!h.visible) return; if (h.parent !== world) world.add(h); h.quaternion.copy(cam.quaternion).multiply(about); if (dip) h.quaternion.multiply(roll.setFromEuler(lean.set(-.5 * dip, .25 * dip, (i ? -1 : 1) * .75 * dip))); h.position.set((i ? -1 : 1) * (gun.two ? .3 : .24), -.25 - (1 - out) * .3 + k * .02 - .07 * dip + .03 * tap, -(gun.both ? .68 : .66) + k * .07).applyQuaternion(cam.quaternion).add(cam.position); h.scale.setScalar(1); });
    },
    hide() { for (const h of held) h.visible = false; }
  };
}
