// Inside a Rust Line carriage: patched panels, dying tubes and a boombox that plays whatever station you pick.
// It has the same shape as partycar.js, so main.js can ride either.
import { paintMark } from './goonmark.js';
import * as THREE from 'three';
import { GB, col, mat, rgb, rng, v3 } from './core.js';
import { FONTS, cv, tex } from './textures.js';
import { World } from './city.js';
import { crowd } from './people.js';
import { OLD_DOORS, OLD_PANES, oldLeaf, oldShell, oldSkin } from './oldline.js';
import { doorWalls, slidingLeaves, tiles } from './doors.js';

const W = 1.8, L = 6.5, H = 2.65; // inside half width, half length and height
const { spots: [DOOR], half: HALF, tall: TALL } = OLD_DOORS;

function lining() { // one wall, 13 m by 2.65 m, plus a floor strip below it
  const [c, x] = cv(2048, 768), r = rng(77), box = (f, a, b, w, h) => { x.fillStyle = f; x.fillRect(a, b, w, h); };
  box('#8d8a70', 0, 0, 2048, 512); box('#5f6a55', 0, 300, 2048, 212); box('#3f2d22', 0, 296, 2048, 8);
  for (let i = 0; i < 20; i++) { box('rgba(20,18,12,.55)', i * 104, 0, 4, 512); for (let j = 0; j < 12; j++) box('rgba(20,18,12,.6)', i * 104 + 9, 12 + j * 42, 5, 5); }
  ['#b8a67c', '#8f5a4a', '#5d7f86', '#c2b98f', '#7b6a92', '#a8894e'].forEach((f, i) => { // adverts nobody has changed for years
    const a = 60 + i * 340; box(f, a, 14, 210, 78); box('rgba(255,250,230,.35)', a + 8, 22, 60, 62); x.fillStyle = '#1c1712'; x.font = `900 30px ${FONTS.F2},"Noto Sans TC","Microsoft JhengHei"`; x.fillText(['牙科', '夜總會', 'NOODLES', 'NIGHT BUS', '當舖', 'LOANS'][i], a + 78, 62, 126);
    x.fillStyle = '#6a6552'; x.beginPath(); x.moveTo(a + 210, 92); x.lineTo(a + 210 - 30 - r() * 60, 92); x.lineTo(a + 210, 92 - 20 - r() * 40); x.fill();
  });
  [['STAY LOW', '#d8482f'], ['九龍', '#e2b83c'], ['174', '#53c2d4'], ['NO EXIT', '#e9e2cf'], ['', ''], ['2002', '#8bd05a']].forEach(([s, f], i) => { x.save(); x.translate(190 + i * 340, 400); x.rotate((r() - .5) * .22); x.textAlign = 'center'; x.lineJoin = 'round'; x.font = `italic 900 ${70 + r() * 40 | 0}px ${FONTS.F2},"Noto Sans TC","Microsoft JhengHei"`; x.lineWidth = 12; x.strokeStyle = '#15110d'; x.strokeText(s, 0, 30, 280); x.fillStyle = f; x.fillText(s, 0, 30, 280); x.restore(); }); paintMark(x, 1392, 276, 232, 232); paintMark(x, 24, 312, 250, 104, true); paintMark(x, 706, 330, 210, 88, true);
  for (let i = 0; i < 120; i++) { const a = r() * 2048, b = r() * 500, q = 6 + r() * 34, g = x.createRadialGradient(a, b, 0, a, b, q); g.addColorStop(0, 'rgba(104,50,20,.85)'); g.addColorStop(1, 'rgba(90,42,16,0)'); x.fillStyle = g; x.fillRect(a - q, b - q, 2 * q, 2 * q); box(`rgba(74,34,14,${.1 + r() * .35})`, a - 2, b, 3 + r() * 5, 30 + r() * 120); }
  box('#4b463c', 0, 512, 2048, 256); for (let i = 0; i < 24; i++) box('rgba(10,9,7,.6)', 0, 512 + i * 11, 2048, 3);
  for (let i = 0; i < 260; i++) box(`rgba(${r() < .3 ? '110,62,30' : '14,12,9'},${r() * .55})`, r() * 2048, 512 + r() * 256, 5 + r() * 80, 3 + r() * 26);
  for (let i = 0; i < 4000; i++) box(`rgba(12,10,7,${r() * .28})`, r() * 2048, r() * 768, 1 + r() * 5, 1 + r() * 12);
  return tex(c);
}

export function buildOldCar(scene) {
  const root = new THREE.Group(), world = new World(), beat = { value: 0 }, two = THREE.DoubleSide; root.visible = false; root.rotation.order = 'YXZ'; scene.add(root);
  world.base = () => 0;
  for (const s of [-1, 1]) { world.box(0, s * (L + .5), 2 * W + 2, 1, -1, H + 1); world.box(s * 1.5, 1.1, .6, 7.4, 0, .5); world.seat(s * 1.45, .5, 1.1, -s * Math.PI / 2, 3.4); }
  const shut = doorWalls(world, { wide: W, long: L, high: H, spots: [DOOR], half: HALF, tall: TALL });
  world.box(0, 0, 2 * W + 2, 2 * L + 2, H, H + 1); world.box(1.2, 6, 1, .7, 0, .8);
  const env = {
    uCA: { value: col('#1d2018') }, uCF: { value: col('#0c0b08') }, uPL: { value: [0, 1, 2, 3].map(() => v3()) }, uAim: { value: [0, 1, 2, 3].map(() => v3()) },
    uPC: { value: [0, 1, 2, 3].map(() => col('#000')) }, uBall: { value: v3() }, uBallAmt: { value: 0 }, uCP: { value: 0 }, uWet: { value: .4 }, uBeat: beat
  };
  const A = new GB(), N = new GB(), r = rng(8), steel = rgb('#75776c'), soot = rgb('#1e1b17'), wood = rgb('#6d4d31'), U = z => (z + L) / (2 * L), V = y => 1 / 3 + y / H * 2 / 3;
  const panel = (z0, z1, y0, y1, s) => A.quad(v3(s * W, y0, z0), v3(s * W, y0, z1), v3(s * W, y1, z1), v3(s * W, y1, z0), v3(-s, 0, 0), [[U(s * z0), V(y0)], [U(s * z1), V(y0)], [U(s * z1), V(y1)], [U(s * z0), V(y1)]]);
  for (const s of [-1, 1]) {
    for (const [a, b, c, d] of tiles(-L, L, 0, H, [[DOOR - HALF, DOOR + HALF, 0, TALL], ...OLD_PANES])) panel(a, b, c, d, s);
    for (let i = 0; i <= 7; i++) {
      if (i === 7) continue;
      const m = -L + (i + .5) * 2 * L / 7, k = r(); if (!i) { if (k >= .2 && k < .5) r(); continue; }
      if (k < .2) for (let j = 0; j < 3; j++) N.at(s * (W - .03), 1.12 + j * .31, m).box(0, 0, 0, .04, .27, 1.7, wood).home(); // boarded over
      else { N.box(s * (W - .02), 1.56, m, .04, .04, 1.5, steel); if (k < .5) N.box(s * W, 1.1, m, .02, .22 + r() * .2, 1.5, [.05, .05, .035]); }
    }
    N.box(s * 1.5, 0, 1.1, .5, .42, 7.4, soot); N.box(s * 1.48, .42, 1.1, .56, .08, 7.4, wood); // benches
    for (let z = -2; z < 5; z += 1.5) { N.cyl(s * 1.1, .02, H, z, .022, .022, 6, steel); N.at(s * .95, 2.05, z + .7).box(0, 0, 0, .02, .28, .02, soot).box(0, -.12, 0, .14, .12, .03, steel).home(); }
    N.box(s * .95, 2.3, .6, .04, .04, 9, steel);
    for (const e of [-1, 1]) N.box(s * 1.84, 0, DOOR + e * (HALF + .03), .12, TALL + .06, .06, [1, .52, .16], .9); N.box(s * 1.84, TALL, DOOR, .12, .06, 2 * HALF, [1, .52, .16], .9); N.box(s * 2, -.06, DOOR, .4, .065, 2 * HALF, steel);
  }
  for (const s of [-1, 1]) A.quad(v3(-W, 0, s * L), v3(W, 0, s * L), v3(W, H, s * L), v3(-W, H, s * L), v3(0, 0, -s), [[.3, V(0)], [.58, V(0)], [.58, V(H)], [.3, V(H)]]);
  A.quad(v3(-W, 0, -L), v3(-W, 0, L), v3(W, 0, L), v3(W, 0, -L), v3(0, 1, 0), [[0, .005], [1, .005], [1, .325], [0, .325]]);
  N.quad(v3(-W, H, -L), v3(W, H, -L), v3(W, H, L), v3(-W, H, L), v3(0, -1, 0), undefined, rgb('#3b382e')); for (let z = -6; z < 6.5; z += 1.3) N.box(0, H - .08, z, 2 * W, .08, .08, soot);
  for (let i = 0; i < 26; i++) { const q = .05 + r() * .13; N.at((r() - .5) * 1.7, .006, (r() - .5) * 12, r() * 6).box(0, 0, 0, q * 1.5, .012 + r() * .03, q, [rgb('#b9ad8c'), rgb('#7d2f22'), rgb('#4f5a4a')][i % 3]).home(); } // litter
  /* a boombox on a crate at the front */
  N.box(1.2, 0, 6, .9, .55, .6, wood); N.box(1.2, .55, 6, .82, .42, .24, rgb('#2a2d30')); N.box(1.2, .97, 6, .5, .05, .05, steel); N.box(1.2, .84, 5.87, .34, .06, .02, [1, .5, .15], 1);
  for (const s of [-1, 1]) { N.at(1.2 + s * .26, .74, 5.875).box(0, -.13, 0, .24, .26, .01, soot).box(0, -.08, -.006, .15, .16, .01, steel).home(); }
  root.add(A.mesh(mat({ defs: ['MAP'], map: lining(), env, side: two })), N.mesh(mat({ env, side: two })));
  /* tubes on the ceiling. Each has its own mesh so that it can die on its own. */
  const LAMPS = [[-.35, -4.6], [.35, -1.5], [-.35, 1.7], [.35, 4.7]], tubes = LAMPS.map(([x, z]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(.1, .06, 1.3), new THREE.MeshBasicMaterial()); m.position.set(x, H - .12, z); root.add(m); return m; });
  const tint = ['#cfe0a0', '#ffc070', '#cfe0a0', '#ffb060'].map(col), base = [1, .16, .75, .95];
  /* a few people on their way home, and two who like the boombox */
  const n = 8, people = crowd(n, { env, beat, seed: 31, style: 'rust' }), o = new THREE.Object3D(), spots = [[-.75, -2.7, 1.5], [.8, -3.4, -1.2], [-.8, .4, 1.9], [.8, 1.4, -1.6], [-.85, 2.9, 1.2], [.85, 3.6, -2], [-.45, 5.1, .6], [.35, 4.5, .4]];
  spots.forEach(([x, z, a], i) => { o.position.set(x, 0, z); o.rotation.y = a; o.scale.setScalar(.92 + r() * .1); o.updateMatrix(); people.setMatrixAt(i, o.matrix); const ia = people.userData.iA; ia.setY(i, i < 6 ? -1 : 1 + i % 2); /* -1 stands still */ });
  root.add(people); root.traverse(q => q.layers.set(1)); // left out of the street reflections
  // The outside and a sliding door each side, which runs forwards between the two skins.
  const paint = mat({ defs: ['MAP'], map: oldSkin() }), out = oldShell(true).mesh(paint), leaves = slidingLeaves(root, [1], s => oldLeaf(s), 2 * HALF - .06);
  root.add(out); const skin = m => { for (const q of [out, ...leaves.list]) q.material = m || paint; }; skin();
  let state = 0;

  return {
    world, env, root, half: L, name: () => 'Rust Line',
    prepare(id, rd, cam, scene) { if (!state) { state = 1; root.traverse(o => { const m = o.material?.uniforms?.map?.value; if (m?.image) rd.initTexture(m); }); rd.compileAsync(root, cam, scene).then(() => { state = 2; }); } return state === 2; },
    attach(to, m) { if (root.parent !== to) to.add(root); skin(m); },
    doors(side, open) { shut(side, open); leaves.set(side, open); },
    hide() { root.visible = false; },
    show(at, b, sec, calm, t) {
      root.visible = true; root.position.set(at.x, at.y, at.z); root.rotation.y = at.a; root.updateMatrixWorld(true); beat.value = b % 4096;
      env.uCP.value = sec.includes('d') ? Math.exp(-(b % 1) * 5) * .4 : 0;
      LAMPS.forEach(([x, z], i) => {
        // Soft wavering, and now and then a tube drops out for a third of a second or more. Never a fast strobe.
        const slot = Math.floor(t * 1.5 + i * .37), drop = Math.abs(Math.sin(slot * 91.7 + i * 47.3)) > .93, wave = calm ? 1 : .9 + .1 * Math.sin(t * 5 + i * 2) * Math.sin(t * 1.7 + i), k = base[i] * (!calm && drop ? .12 : wave);
        env.uPL.value[i].set(x, H - .25, z).applyMatrix4(root.matrixWorld); env.uPC.value[i].copy(tint[i]).multiplyScalar(k * .62); tubes[i].material.color.copy(tint[i]).multiplyScalar(.1 + k);
      });
    }
  };
}
