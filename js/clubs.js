// Six venues. Five are walk-in rooms built into the city; the sixth is an open roof.
import * as THREE from 'three';
import { life, Beams, G, GB, circPts, clamp, col, glows, lerp, mat, rectPts, rgb, rng, roundPts, v3 } from './core.js';
import { FONTS, clubSign, facade, screen, wall } from './textures.js';
import { crowd } from './people.js';
import { P } from './city.js';
const { F1, F2, F3 } = FONTS, W1 = [1, 1, 1], blk = rgb('#12181c'), dk = rgb('#242d33'), wh = rgb('#e9f0f3'), stl = rgb('#8c9aa2');

export const CLUBS = [
  { id: 'ukg', name: 'MOTION', bx: -1, bz: 1, rot: 1, wall: 'quilt', wc: '#72969c', floor: ['#24494c', 1], pal: ['#28e6d5', '#df5da7', '#cbfffc', '#45aaff'], amb: '#18363e', fog: '#164956', scr: [3, '#031f28', '#28e6d5', '#cdfffa'], dance: [1, 1, 1, 2], ball: 1.1, sign: ['#092a32', '#8bfff5', F3], ext: '#8ca7ac', trim: '#28e6d5', beam: '#58ffd9' },
  { id: 'dnb', name: 'SUB:LEVEL', bx: 2, bz: 0, rot: 3, wall: 'brick', wc: '#655668', floor: ['#252230', 0], pal: ['#ff347e', '#da174f', '#a9b3ff', '#ff4c97'], amb: '#2e1a3c', fog: '#421b49', scr: [4, '#16091f', '#ff347e', '#ffe0ff'], dance: [3, 3, 3, 2], ball: 0, sign: ['#170e24', '#ff679f', F2], ext: '#685365', trim: '#ff347e', beam: '#ff428f' },
  { id: 'trance', name: 'ORBITAL', bx: 0, bz: -2, rot: 0, wall: 'panel', wc: '#d8ecf6', floor: ['#a9c4d2', 2], pal: ['#00ffad', '#146bff', '#6845ff', '#00dcff'], amb: '#071426', fog: '#073448', scr: [1, '#041123', '#05afbd', '#1bffc3'], dance: [2, 2, 1, 2], ball: 0, sign: ['#1a123b', '#dbcaff', F1], ext: '#eef4f7', trim: '#a58aff', beam: '#c8aaff' },
  { id: 'techno', name: 'WERK 9', bx: -2, bz: -1, rot: 1, wall: 'concrete', wc: '#a9acab', floor: ['#54585a', 0], pal: ['#ff0716', '#e51039', '#374eff', '#ff3811'], amb: '#2b2e33', fog: '#3a1010', scr: [4, '#050607', '#ffffff', '#ff1a1a'], dance: [3, 1, 3, 1], ball: 0, sign: ['#0c0e10', '#ff2a20', F2], ext: '#8e9290', trim: '#ff1a1a', beam: '#ff3a30' },
  { id: 'house', name: 'PARALLELOGRAM', bx: 1, bz: 2, rot: 2, wall: 'tile', wc: '#dbe9ee', floor: ['#ffffff', -1], pal: ['#ff4a3a', '#ffd21a', '#1fb4ff', '#6de84a'], amb: '#3a3f48', fog: '#33323c', scr: [2, '#1246c8', '#ffd21a', '#ff4a3a'], dance: [1, 2, 1, 1], ball: .9, sign: ['#1246c8', '#ffd84a', F3], ext: '#e4ecef', trim: '#ffd21a', beam: '#ffd84a' },
  { id: 'chill', name: 'SOFT RESET', bx: 1, bz: -1, rot: 0, roof: 88, pal: ['#38dcff', '#ff9a5a', '#c9f02e', '#38dcff'], amb: '#4a6a80', fog: '#2a6a84', dance: [4, 4, 1, 4], ball: 0, sign: ['#0b5f7c', '#e8fdff', F1], trim: '#38dcff', beam: '#7fe8ff' },
];
const H = 11, I = 21.5;

export function buildClubs(scene, city) {
  const w = city.world, L = city.addLight, sky = new Beams(CLUBS.length * 2), queues = [], tmp = v3(), tmp2 = v3(); scene.add(sky.mesh);
  const facT = {}; const fac = k => facT[k] ||= mat({ defs: ['FACADE'], map: facade(k) });
  for (const c of CLUBS) {
    const cx = c.bx * P, cz = c.bz * P, k = c.rot, top = c.roof || 0; c.x = cx; c.z = cz; const R = rng(c.id.charCodeAt(0) * 77 + c.id.length);
    const g = c.group = new THREE.Group(); g.position.set(cx, top, cz); g.rotation.y = k * Math.PI / 2; g.updateMatrixWorld(true); const inn = c.inner = new THREE.Group(); g.add(inn);
    const W = (x, y, z, o = v3()) => o.set(x, y, z).applyMatrix4(g.matrixWorld), cb = (x, z, a, b, y0, y1) => { const q = W(x, 0, z, tmp); k % 2 ? w.box(q.x, q.z, b, a, y0 + top, y1 + top) : w.box(q.x, q.z, a, b, y0 + top, y1 + top); }, gl = (x, y, z, h, s, b) => { const q = W(x, y, z, tmp); city.glow.push([q.x, q.y, q.z, h, s, b]); }, li = (x, z, r, h, a) => { const q = W(x, 0, z, tmp); L(q.x, q.z, r, h, a); };
    c.W = W; c.beat = { value: 0, tempo: { value: 125 }, move: { value: 0 } }; c.pc = c.pal.map(col); const lp = [[-9, 8, -6], [9, 8, -6], [-9, 8, 6], [9, 7, 8]].map(p => W(...p, v3()));
    c.env = { uCA: { value: col(c.amb) }, uCF: { value: col(c.fog) }, uPL: { value: lp }, uAim: { value: lp.map(() => v3()) }, uPC: { value: [0, 1, 2, 3].map(() => new THREE.Color()) }, uBall: { value: W(0, 8.4, -2, v3()) }, uBallAmt: { value: c.ball || 0 }, uCP: { value: 0 }, uWet: { value: 1 }, uBeat: c.beat, uOld: { value: 0 } }; c.amb0 = col(c.amb); c.fog0 = col(c.fog);
    const X = new GB(), XC = new GB(), XF = new GB(), N = new GB(), NW = new GB(), NC = new GB(), FL = new GB(), tc = rgb(c.trim), sg = c.sign, signT = clubSign(c.name, c.id === 'chill' ? 'rooftop  /  chill-out' : { ukg: 'UK garage', dnb: 'drum & bass', trance: 'uplifting trance', techno: 'warehouse techno', house: 'filter house' }[c.id], sg[0], sg[1], sg[2]);
    const signM = mat({ defs: ['MAP'], map: signT }), sign = (x, y, z, wd, ry = 0, par = g, env) => { const s = new GB(); s.at(x, y, z, ry).quad(v3(-wd / 2, 0, 0), v3(wd / 2, 0, 0), v3(wd / 2, wd / 4, 0), v3(-wd / 2, wd / 4, 0), v3(0, 0, 1), undefined, W1, .72); par.add(s.mesh(env ? mat({ defs: ['MAP'], map: signT, env }) : signM)); };
    const seat = (x, y, z, a, half, o) => { const q = W(x, y, z, tmp); w.seat(q.x, q.y, q.z, a + k * Math.PI / 2, half, o); };
    NW.metres = 4; const spots = [], put = (x, y, z, a, s) => spots.push([x, y, z, a, s]), cones = []; c.cones = cones; c.solidZ = 0;

    if (!c.roof) {
      /* shell: outside skin, inside skin, colliders */
      const ec = rgb(c.ext), wc = rgb(c.wc), O = 22.3, Hh = H + 1, D = 3, DH = 4.1, isDome = c.id === 'trance';
      const inQ = (a, b, y0, y1, n, m = NW) => { const len = a.distanceTo(b), u = len / 4, v0 = y0 / 4, v1 = y1 / 4; m.quad(a.clone().setY(y0), b.clone().setY(y0), b.clone().setY(y1), a.clone().setY(y1), n, [[0, v0], [u, v0], [u, v1], [0, v1]], wc); };
      inQ(v3(-I, 0, -I), v3(I, 0, -I), .15, H, v3(0, 0, 1)); inQ(v3(-I, 0, I), v3(-I, 0, -I), .15, H, v3(1, 0, 0)); inQ(v3(I, 0, -I), v3(I, 0, I), .15, H, v3(-1, 0, 0)); inQ(v3(I, 0, I), v3(D, 0, I), .15, H, v3(0, 0, -1)); inQ(v3(-D, 0, I), v3(-I, 0, I), .15, H, v3(0, 0, -1)); inQ(v3(D, 0, I), v3(-D, 0, I), DH, H, v3(0, 0, -1));
      const outM = c.id === 'dnb' ? 'brick' : c.id === 'techno' ? 'concrete' : null, OW = new GB(), oq = (a, b, y0, y1, n) => { const len = a.distanceTo(b) / 4; OW.quad(a.clone().setY(y0), b.clone().setY(y0), b.clone().setY(y1), a.clone().setY(y1), n, [[0, y0 / 4], [len, y0 / 4], [len, y1 / 4], [0, y1 / 4]], ec); };
      oq(v3(O, 0, -O), v3(-O, 0, -O), 0, Hh, v3(0, 0, -1)); oq(v3(-O, 0, -O), v3(-O, 0, O), 0, Hh, v3(-1, 0, 0)); oq(v3(O, 0, O), v3(O, 0, -O), 0, Hh, v3(1, 0, 0)); oq(v3(-O, 0, O), v3(-D, 0, O), 0, Hh, v3(0, 0, 1)); oq(v3(D, 0, O), v3(O, 0, O), 0, Hh, v3(0, 0, 1)); oq(v3(-D, 0, O), v3(D, 0, O), DH, Hh, v3(0, 0, 1));
      g.add(OW.mesh(mat({ defs: outM ? ['MAP', 'GRIT'] : ['GLOSS'], map: outM ? wall(outM) : undefined })));
      N.quad(v3(-D, .15, O), v3(-D, .15, I), v3(-D, DH, I), v3(-D, DH, O), v3(1, 0, 0), undefined, tc, .5); N.quad(v3(D, .15, O), v3(D, .15, I), v3(D, DH, I), v3(D, DH, O), v3(-1, 0, 0), undefined, tc, .5); N.quad(v3(-D, DH, O), v3(D, DH, O), v3(D, DH, I), v3(-D, DH, I), v3(0, -1, 0), undefined, W1, .9);
      // Keep the entrance open, but never treat the venue as a tunnelable tower.
      const dome = isDome ? { x: cx, z: cz, base: 10, radius: 32, rise: 15 } : null;
      const shell = (x, z, width, depth, y0 = 0, y1 = Hh) => {
        const p = W(x, 0, z, tmp);
        w.add({ x: p.x, z: p.z, hx: (k % 2 ? depth : width) / 2, hz: (k % 2 ? width : depth) / 2,
          y0, y1, clubWall: true, dome });
      };
      shell(0, -22, 44.6, 1);
      for (const side of [-1, 1]) {
        shell(side * 22, 0, 1, 44.6);
        shell(side * (O + D) / 2, 22, O - D, 1);
      }
      shell(0, 22, 2 * D, 1, DH);
      if (c.id === 'dnb') shell(0, 0, 46, 46, Hh, Hh + 1.2);
      if (!isDome) { N.quad(v3(-I, H, -I), v3(I, H, -I), v3(I, H, I), v3(-I, H, I), v3(0, -1, 0), undefined, dk); X.flat(0, Hh, 0, 44.6, 44.6, rgb('#5d6468')); cb(0, 0, 44.6, 44.6, H, Hh); }
      if (c.floor[1] >= 0) FL.flat(0, .17, 0, 43, 44.4, rgb(c.floor[0]), 0, c.floor[1]);
      else { FL.flat(0, .17, 0, 43, 44.4, rgb('#8fa0a8'), 0, 1); const m = new THREE.Mesh(new THREE.PlaneGeometry(26, 24).rotateX(-Math.PI / 2), c.floorScr = screen(5, '#101a2a', '#ff4a3a', '#ffd21a', 1.083, c.beat, G.uEra)); m.position.set(.5, .19, -2); inn.add(m); m.layers.set(1); }
      /* lobby */
      cb(0, 13.2, 13, .5, 0, 5); NW.box(0, .15, 13.2, 13, 4.8, .5, wc); sign(0, 2.1, 13.5, 8, 0, inn, c.env); sign(0, 6.6, -I + 25, 0.01, 0, inn, c.env);
      N.box(-14, .15, 18, 6, 1.1, .7, dk); N.box(-14, 1.25, 18, 6.2, .08, .9, tc, .5); cb(-14, 18, 6, .8, 0, 1.3); for (let i = 0; i < 16; i++) N.box(-17 + i * .4, 1.1, 20.6, .22, 1.2, .5, rgb(['#ff6410', '#e9f0f3', '#1f4fa0', '#222b31', '#c9f02e'][i % 5])); N.box(-14, 2.36, 20.6, 7, .06, .06, stl); put(-14, .15, 19.2, 0, 4);
      N.box(14, .15, 20.7, 6, 2.6, 1, dk); for (let i = 0; i < 3; i++) N.box(12 + i * 2, .9, 20.18, 1.6, 1.4, .05, rgb(['#0b63c8', '#ff6410', '#c9f02e'][i]), .9); cb(14, 20.7, 6, 1, 0, 2.8);
      /* stage, booth, decks */
      N.box(0, .15, -18.4, 19, .8, 6, blk); N.box(0, .78, -15.36, 19, .1, .06, tc, 1.6); cb(0, -18.4, 19, 6, 0, .95);
      N.box(0, .95, -16.6, 5.4, 1.02, 1.2, dk); N.box(0, 1.1, -15.98, 5, .7, .04, tc, .55); cb(0, -16.6, 5.4, 1.2, .9, 2.0); for (const s of [1, -1]) { N.box(s * 1.35, 1.97, -16.6, 1.1, .1, .9, stl); N.cyl(s * 1.4, 2.07, 2.1, -16.6, .38, .38, 20, blk); N.cyl(s * 1.4, 2.1, 2.11, -16.6, .13, .13, 12, tc, .8); N.box(s * 1.4 + .42, 2.1, -16.6, .04, .05, .5, wh); N.box(s * 2.35, 1.97, -16.6, .5, .55, .5, blk); } N.box(0, 1.97, -16.6, .7, .13, .8, blk); for (let i = 0; i < 8; i++) N.box(-.24 + (i % 4) * .16, 2.1, -16.8 + (i >> 2) * .3, .05, .03, .05, i % 3 ? [1, .6, .2] : [.4, 1, .5], 1.4);
      put(0, .95, -17.6, 0, 5); c.djSpot = W(0, .95, -17.6, v3());
      const sc = new THREE.Mesh(new THREE.PlaneGeometry(18, 6.8), c.scr = screen(...c.scr, 18 / 6.8, c.beat, G.uEra)); sc.position.set(0, 5.3, -21.2); inn.add(sc); N.box(0, 1.7, -21.35, 18.6, 7.2, .2, blk);
      /* speakers */
      const stack = (x, z, a, n) => { for (let i = 0; i < n; i++) { N.at(x, .15 + i * 2.05, z, a).box(0, 0, 0, 2, 2, 1.6, blk).box(0, .02, .81, 1.9, .05, .02, tc, i ? 0 : .8).home(); for (const [dx, dy, r] of i % 2 ? [[-.45, .5, .38], [.45, .5, .38], [-.45, 1.45, .38], [.45, 1.45, .38]] : [[0, 1, .82]]) cones.push([x + Math.cos(a) * dx + Math.sin(a) * .82, .15 + i * 2.05 + dy, z - Math.sin(a) * dx + Math.cos(a) * .82, a, r]); } cb(x, z, 2.1, 2.1, 0, .15 + n * 2.05); };
      stack(-12.2, -18.6, .25, 4); stack(12.2, -18.6, -.25, 4); stack(-19.6, 11.2, 2.3, 2); stack(12.6, 11.2, -2.6, 2);
      /* bar */
      N.box(16.6, .15, 0, .9, 1.05, 17, dk); N.box(16.5, 1.2, 0, 1.25, .08, 17.3, wh, .12); N.box(16.12, .3, 0, .03, .75, 16.4, tc, .7); cb(16.6, 0, 1.1, 17.2, 0, 1.28); cb(20.9, 0, 1, 17.2, 0, 4); for (let s = 0; s < 4; s++) { N.box(21, 1 + s * .85, 0, .7, .06, 16.6, [.9, .97, 1], .8); for (let i = 0; i < 44; i++) { const q = rgb(['#ff7a1a', '#2fb4e8', '#c9f02e', '#e23a2a', '#f3e6c0', '#3fae6a'][(i * 7 + s * 3) % 6]); N.cyl(20.9, 1.06 + s * .85, 1.38 + s * .85, -8 + i * .37, .07, .07, 5, q, .75); N.cyl(20.9, 1.38 + s * .85, 1.5 + s * .85, -8 + i * .37, .07, .025, 5, q, .5); } } for (let i = 0; i < 8; i++) { const z = -7.6 + i * 2.1; N.cyl(15.3, .15, .9, z, .04, .04, 6, stl); N.cyl(15.3, .88, .97, z, .22, .22, 12, tc, .1); seat(15.3, .97, z, Math.PI / 2, 0, { open: true }); if (i % 2) put(15.1, .15, z + .9, 1.57, 4); } put(18.6, .15, -3.5, -1.57, 5); put(18.6, .15, 4, -1.57, 4);
      /* booths on a raised tier */
      N.box(-18.4, .15, -2, 6.2, .45, 22, dk); N.box(-15.28, .5, -2, .05, .1, 22, tc, 1.2); cb(-18.4, -2, 6.2, 22, 0, .6); for (let i = 0; i < 4; i++) { const z = -10.4 + i * 5.6, q = rgb(c.pal[i % 2 ? 1 : 0]).map(v => v * .75 + .1); N.box(-20.7, .6, z, 1, .5, 4.4, q); N.box(-21.2, 1.0, z, .35, .85, 4.4, q); for (const s of [1, -1]) { N.box(-19.3, .6, z + s * 1.95, 2, .5, .75, q); seat(-19.3, 1.1, z + s * 1.95, s > 0 ? Math.PI : 0, .6); } seat(-20.6, 1.1, z, Math.PI / 2, 1.4); cb(-20.7, z, 1.2, 4.4, .5, 1.1); N.cyl(-18.9, .6, 1.25, z, .07, .07, 6, stl); N.cyl(-18.9, 1.25, 1.31, z, .55, .55, 16, wh, .25); for (let b = 0; b < 3; b++) N.cyl(-19 + b * .16, 1.31, 1.5, z + (b - 1) * .2, .045, .05, 6, rgb(c.pal[b]), .8); put(-17, .6, z + 1, 1.57, 4); if (i % 2) put(-17.4, .6, z - .9, .6, 4); }
      /* truss */
      const tr = (x, z, a, b) => { N.box(x, 9.1, z, a, .1, b, stl); N.box(x, 9.5, z, a, .1, b, stl); }; for (const s of [1, -1]) { tr(s * 9, -3, .1, 22); tr(s * 9.4, -3, .1, 22); tr(0, -3 + s * 11, 18, .1); tr(0, -3 + s * 11 + .4, 18, .1); } tr(0, -3, 18, .1); for (let i = 0; i < 22; i++) for (const s of [1, -1]) N.box(s * 9.2, 9.1, -14 + i, .5, .45, .06, stl);
      c.heads = []; for (let i = 0; i < 12; i++) { const x = i < 8 ? (i % 2 ? 9 : -9) : -6 + (i - 8) * 4, z = i < 8 ? -12 + (i >> 1) * 5.6 : -3; c.heads.push(v3(x, 8.7, z)); N.box(x, 8.75, z, .35, .35, .35, blk); } c.fans = [v3(-8, 9, -20.6), v3(8, 9, -20.6), v3(0, 9, -20.6)];
      /* dancers */
      const placed = []; for (let t = 0; t < 2600 && placed.length < 92; t++) { const x = -12.6 + R() * 26, z = -14 + R() ** 1.3 * 24; if (placed.every(p => (p[0] - x) ** 2 + (p[1] - z) ** 2 > 1.35)) { placed.push([x, z]); put(x, .15, z, Math.atan2(-x * .6, -17 - z) + (R() - .5) * .7, c.dance[R() * 4 | 0]); } }

      /* ---- theme pieces ---- */
      for (const s of [1, -1]) { N.box(s * 21.38, 9.9, 0, .12, .12, 42, tc, 1.3); N.box(s * 21.38, .2, 0, .1, .1, 42, tc, .9); }
      if (c.id === 'ukg') { for (const x of [-14, 14]) for (const z of [-12, 11]) { NC.cyl(x, .15, H, z, .55, .55, 18, rgb('#ffcf7a')); cb(x, z, 1.1, 1.1, 0, H); } for (let r = 1; r < 5; r++) for (let i = 0; i < r * 14; i++) { const a = i / (r * 14) * 6.283; N.box(Math.sin(a) * r * .75, 9.3 + r * .3, 4 + Math.cos(a) * r * .75, .07, .55, .07, [1, .86, .58], 1.5); }
        XF.walls(roundPts(0, -2, 38, 38, 9, 5), Hh, 76, { co: rgb('#f2dcae'), off: [640, 640], cap: dk, bay: 2.4 }); w.poly(roundPts(0, -2, 38, 38, 9, 5).map(p => { const q = W(p[0], 0, p[1], tmp); return [q.x, q.z]; }), Hh, 76, { clubWall: true }); for (const y of [26, 43, 60, 75.5]) X.walls(roundPts(0, -2, 38.7, 38.7, 9.3, 5), y, y + .6, { co: rgb('#ffc766') }); for (let i = -4; i <= 4; i++) if (Math.abs(i) > 0) XC.cyl(i * 5.1 - Math.sign(i) * .6, 0, 10, 23.4, .55, .5, 16, rgb('#ffd58a')); X.box(0, 10, 23, 45, 1.6, 2.4, rgb('#f7ecd4'), 0, { skip: 'B' }); X.box(0, .16, 26.5, 5, .02, 8, rgb('#b3121f')); }
      if (c.id === 'dnb') { for (let i = -2; i <= 2; i++) { const z = i * 8.2; for (const s of [1, -1]) { NW.box(s * 20.9, .15, z + 4.1, 1.2, H, 1.3, rgb(c.wc)); } const sg2 = 12; for (let j = 0; j < sg2; j++) { const a = j / sg2 * Math.PI, b = (j + 1) / sg2 * Math.PI, pt = q => v3(-Math.cos(q) * 21, 4.5 + Math.sin(q) * 6.2, 0); const p1 = pt(a), p2 = pt(b), n = v3(-(p1.x + p2.x), -(p1.y + p2.y - 9) * 4, 0).normalize(); for (const [o, wd] of [[4.1, .65]]) NW.quad(p1.clone().setZ(z + o - wd), p1.clone().setZ(z + o + wd), p2.clone().setZ(z + o + wd), p2.clone().setZ(z + o - wd), n, [[j * .7, 0], [j * .7, .4], [j * .7 + .7, .4], [j * .7 + .7, 0]], rgb(c.wc)); } }
        for (let i = 0; i < 6; i++) { N.mtx(g ? new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(-7 + i * 2.8, 10.4, 0) : null).cyl(0, -20, 20, 0, i % 3 ? .12 : .3, i % 3 ? .12 : .3, 8, i % 3 ? stl : rgb('#a9b4b8')).home(); }
        for (let i = -2; i <= 2; i++) { if (!i) continue; const x = i * 8.4; for (let j = 0; j < 12; j++) { const a = j / 12 * Math.PI, b = (j + 1) / 12 * Math.PI, r = 3.1, r2 = 3.7, q = (t, rr) => v3(x - Math.cos(t) * rr, 5.2 + Math.sin(t) * rr, 22.45); X.quad(q(a, r), q(b, r), q(b, r2), q(a, r2), v3(0, 0, 1), undefined, rgb('#d8c9b4')); X.quad(q(a, 0), q(a, r), q(b, r), q(b, 0), v3(0, 0, 1), undefined, i % 2 ? rgb('#2c2320') : [1, .5, .16], i % 2 ? 0 : .7); } X.box(x, 0, 22.4, 6.2, 5.2, .1, i % 2 ? rgb('#3b4a45') : [1, .5, .16], i % 2 ? 0 : .55); for (const s of [1, -1]) X.box(x + s * 3.4, 0, 22.5, .6, 5.2, .3, rgb('#d8c9b4')); } X.box(0, 12, 0, 46, 1.2, 46, rgb('#7a4738')); for (let i = 0; i < 9; i++) { X.box(-20 + i * 5, 13.2, 21, .3, 1.4, .3, stl); } X.box(0, 14.4, 21, 42, .1, .1, stl); }
      if (c.id === 'trance') { const pf = []; for (let i = 0; i <= 14; i++) { const a = i / 14 * Math.PI / 2; pf.push([Math.cos(a) * 32, 10 + Math.sin(a) * 15]); } X.lathe(pf, 48, wh); N.lathe(pf.map(([r, y]) => [Math.max(r - .3, 0), y - .3]).reverse(), 48, rgb('#c3dcea')); for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; for (let j = 0; j < 7; j++) { const e = (j + .5) / 8 * 1.5; NC.ball(Math.sin(a) * Math.cos(e) * 31.2, 10 + Math.sin(e) * 14.2, Math.cos(a) * Math.cos(e) * 31.2, .2, 6, W1); } if (i % 2 === 0) { const m = new THREE.Matrix4().makeRotationY(a).multiply(new THREE.Matrix4().makeTranslation(0, 14, 31)).multiply(new THREE.Matrix4().makeRotationX(.42)); X.mtx(m).cyl(0, -3, 24, 0, .35, .12, 8, rgb('#ff8a1a')).home(); } }
        const q = W(0, 0, 0, tmp); for (const [r, a, b] of [[31.5, 9.5, 13], [29, 13, 17], [24, 17, 20.5], [16, 20.5, 23.5], [8, 23.5, 25]]) { if (a > 12) w.cyl(q.x, q.z, r, Math.max(a, 23), Math.max(b, 25)); } w.cyl(q.x, q.z, 30, 22.5, 25); for (let i = 0; i < 3; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(6 + i * 3, .22, 8, 48)); const n = t.geometry.attributes.position.count; t.geometry.setAttribute('aCol', new THREE.Float32BufferAttribute(new Float32Array(n * 3).map((_, j) => [.45, .95, 1][j % 3]), 3)); t.geometry.setAttribute('aGlow', new THREE.Float32BufferAttribute(new Float32Array(n).fill(1), 1)); t.material = mat({ env: c.env }); t.position.set(0, 14 + i * 1.6, -2); inn.add(t); (c.rings ||= []).push(t); } }
      if (c.id === 'techno') { for (const x of [-12, 12]) for (const z of [-11, 0, 10]) { if (x > 0 && z === 0) continue; NW.box(x, .15, z, 1.1, H, 1.1, rgb(c.wc)); N.box(x, 1.2, z, 1.14, .12, 1.14, tc, 1.2); cb(x, z, 1.1, 1.1, 0, H); } for (let i = 0; i < 7; i++) { N.box(-9 + i * 3, 8.4, 4, .16, .16, 14, [1, .12, .1], 1.1); } for (const s of [1, -1]) { X.cyl(s * 15, 12, 27, -12, 5, 5, 24, rgb('#a9aeab')); X.cyl(s * 15, 27, 29.5, -12, 5, .6, 24, rgb('#7f8784')); const q = W(s * 15, 0, -12, tmp); w.cyl(q.x, q.z, 5, 12, 28); for (const y of [16, 21, 26]) X.cyl(s * 15, y, y + .3, -12, 5.1, 5.1, 24, tc, .8); } X.cyl(0, 12, 46, -16, 2, 1.3, 18, rgb('#8f5c4c')); X.cyl(0, 40, 43, -16, 1.55, 1.5, 18, wh); { const q = W(0, 0, -16, tmp); w.cyl(q.x, q.z, 2, 12, 46); } gl(0, 47, -16, '#ff3020', 6, 1.2); for (let i = 0; i < 11; i++) { X.box(-20 + i * 4, 7.4, 22.4, 2.6, 2.4, .1, [.95, .16, .12], .75); } X.box(-3.7, 0, 22.7, .5, 5, .5, tc, .9); X.box(3.7, 0, 22.7, .5, 5, .5, tc, .9); }
      if (c.id === 'house') { let yy = 12; ['#ff4a3a', '#ffd21a', '#1fb4ff', '#6de84a', '#e9f0f3', '#ff8a1a'].forEach((h, i) => { const o = (i % 2 ? 1 : -1) * 4, s = 32 - i * 3.6; XF.walls(rectPts(o, -2, s, s * .8), yy, yy + 9.6, { co: rgb(h).map(v => v * .65 + .35), off: [1280, 640 + i * 8], cap: dk }); X.box(o, yy, -2, s + .6, .5, s * .8 + .6, rgb(h), .7); shell(o, -2, s, s * .8, yy, yy + 9.6); yy += 9.6; }); for (let i = 0; i < 14; i++) { const h = rgb(c.pal[i % 4]), x = -20.8 + i * 3.2; if (Math.abs(x) < 4) continue; X.quad(v3(x - 1, .2, 22.5), v3(x + .6, .2, 22.5), v3(x + 2, 9.4, 22.5), v3(x + .4, 9.4, 22.5), v3(0, 0, 1), undefined, h, .3); } for (let i = 0; i < 5; i++) { const h = rgb(c.pal[i % 4]); for (const s of [1, -1]) NW.quad(v3(s * 21.4, 2, -12 + i * 5), v3(s * 21.4, 2, -9 + i * 5), v3(s * 21.4, 9, -6.5 + i * 5), v3(s * 21.4, 9, -9.5 + i * 5), v3(-s, 0, 0), undefined, h, .45); } }
      if (c.ball) { NC.ball(0, 8.4, -2, .85, 20, wh); N.cyl(0, 9.2, H, -2, .03, .03, 4, stl); }
      /* street front */
      const sz = c.id === 'ukg' ? 24.35 : 22.95; sign(0, 6.1, sz, 15); X.box(0, 5.8, sz - .25, 15.6, 4.35, .3, dk); X.box(0, 4.25, 24.2, 8, .3, 3.6, rgb(c.ext), 0, { skip: 'B' }); X.box(0, 4.2, 26, 8, .4, .08, tc, 1.4); for (let i = -3; i <= 3; i++) for (let j = 0; j < 3; j++) X.box(i * 1.05, 4.2, 23.2 + j * 1.1, .2, .05, .2, [1, .96, .85], 2);
      li(0, 25, 17, c.trim, 1); li(0, 24, 8, '#ffffff', .6); for (const s of [1, -1]) gl(s * 4.2, 4.4, 26, c.trim, 5); for (const s of [1, -1]) { put(s * 3.9, .15, 24.3, 0, 40); X.cyl(s * 3.2, .15, 1.1, 25, .05, .05, 6, wh); X.cyl(s * 3.2, .15, 1.1, 28.5, .05, .05, 6, wh); X.box(s * 3.2, .95, 26.75, .07, .1, 3.5, rgb('#b3121f')); } for (let i = 0; i < 9; i++) put(-5.6 - i * 1.15, .15, 24.6 + (i % 2) * .4, 1.4 + R() * .5, 40); for (let i = 0; i < 9; i++) { X.cyl(-5 - i * 1.3, .15, 1.1, 25.8, .04, .04, 6, wh); if (i) X.box(-5 - i * 1.3 + .65, .95, 25.8, 1.3, .08, .05, tc, .2); }
      c.door = W(0, .15, 22.5, v3()); c.spawn = W(0, .15, 30, v3()); c.inside = p => { const q = tmp2.copy(p).applyMatrix4(c.inv); return Math.abs(q.x) < 21.6 && Math.abs(q.z) < 22.2 && q.y < (isDome ? 24 : H); };
    } else {
      /* ---- the roof garden ---- */
      const Hh = 0; XF.walls(roundPts(0, 0, 46, 46, 13, 7), 5.2 - top, Hh, { co: rgb('#eef6f8'), off: [320, 1280], bay: 2.4 }); X.walls(roundPts(0, 0, 47, 47, 13.4, 7), -top, 5.2 - top, { co: rgb('#dfe9ed'), cap: wh }); for (const y of [-20, -40, -60]) X.walls(roundPts(0, 0, 47, 47, 13.4, 7), y, y + .8, { co: rgb('#3fdcff') }); w.poly(roundPts(cx, cz, 46, 46, 13, 7), 0, top + .15, { clubWall: true }); w.poly(roundPts(cx, cz, 47, 47, 13.4, 7), 0, 5.2, { clubWall: true });
      const deck = new GB(); { const p = roundPts(0, 0, 46.6, 46.6, 13.2, 7), up = v3(0, 1, 0), q = p.map(a => deck.vert(v3(a[0], .15, a[1]), up, [a[0] / 4, a[1] / 4], rgb('#d8b48c'), 0)); for (let i = 1; i < q.length - 1; i++) deck.tri(q[0], q[i], q[i + 1]); } inn.add(deck.mesh(mat({ defs: ['MAP'], map: wall('wood'), env: c.env })));
      const rail = new GB(); rail.walls(roundPts(0, 0, 46, 46, 13, 7), .15, 1.35, { co: rgb('#bfeaf5') }); g.add(Object.assign(rail.mesh(mat({ alpha: .22, side: THREE.DoubleSide })), { renderOrder: 3 })); N.walls(roundPts(0, 0, 46.2, 46.2, 13, 7), 1.33, 1.42, { co: wh }); for (const s of [1, -1]) { cb(s * 22.7, 0, .5, 24, 0, 1.3); cb(0, s * 22.7, 24, .5, 0, 1.3); }
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(17, 10).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: G, vertexShader: 'varying vec2 u;void main(){u=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float uTime;uniform vec3 uSkyHor;varying vec2 u;void main(){vec2 p=u*1.1;float t=uTime*.8,c=0.;for(int i=0;i<4;i++){float f=float(i);p+=vec2(cos(t+f+p.y*1.3),sin(t*.8-f+p.x*1.3))*.55;c+=1./(8.*abs(sin(p.x+p.y*.6+f))+.6);}vec2 g=abs(fract(u*1.2)-.5);float k=smoothstep(.44,.48,max(g.x,g.y));gl_FragColor=vec4(mix(vec3(.05,.62,.82),vec3(.0,.45,.68),k)+c*vec3(.1,.16,.15)*1.1,1.);}' })); pool.position.set(-6, .32, -4); inn.add(pool);
      for (const s of [1, -1]) { N.box(-6 + s * 8.8, .15, -4, .7, .28, 11.4, wh, .1); N.box(-6, .15, -4 + s * 5.3, 17, .28, .7, wh, .1); }
      const leaf = rgb('#3f9a4a'); for (const [x, z] of [[-17, 6], [-17, -12], [5, -12], [15, 12], [-5, 15], [17, -6]]) { for (let i = 0; i < 6; i++) N.cyl(x + Math.sin(i * .28) * .5, .15 + i * .85, 1.05 + i * .85, z, .17 - i * .012, .15 - i * .012, 7, rgb('#8a6b4a')); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, dx = Math.sin(a), dz = Math.cos(a), sx = Math.cos(a) * .34, sz = -Math.sin(a) * .34, o = v3(x + .5, 5.2, z); for (let j = 0; j < 4; j++) { const f = q => v3(o.x + dx * q * .75, o.y + Math.sin(q * .85) * .7 - q * q * .1, o.z + dz * q * .75), a1 = f(j), b1 = f(j + 1), w1 = 1 - j * .22, w2 = 1 - (j + 1) * .22; N.quad(v3(a1.x - sx * w1, a1.y, a1.z - sz * w1), v3(a1.x + sx * w1, a1.y, a1.z + sz * w1), v3(b1.x + sx * w2, b1.y, b1.z + sz * w2), v3(b1.x - sx * w2, b1.y, b1.z - sz * w2), v3(0, 1, 0), undefined, leaf, .12); } } N.cyl(x, .15, .55, z, .9, .7, 14, wh); { const q = W(x, 0, z, tmp); w.cyl(q.x, q.z, .5, top, top + 4.5); } }
      const pod = (x, z, a, h) => { N.at(x, .15, z, a); N.lathe([[0, .35], [1.5, .4], [1.85, 1.1], [1.7, 1.9], [1.1, 2.55], [0, 2.8]], 18, rgb('#f1f6f8'), 0, { a0: .75, a1: 5.53 }); N.lathe([[0, 2.72], [1.05, 2.48], [1.62, 1.88], [1.76, 1.1], [1.42, .44], [0, .42]], 18, rgb(h), .55, { a0: .75, a1: 5.53 }); N.cyl(0, 0, .4, 0, 1, 1.2, 16, wh); N.cyl(0, .4, .62, 0, 1.35, 1.3, 16, rgb(h), .1); N.home(); seat(x + Math.sin(a) * .35, .77, z + Math.cos(a) * .35, a, 0, { reach: 2.7 }); { const q = W(x, 0, z, tmp); w.cyl(q.x, q.z, 1.75, top, top + 2.9); } };
      pod(13, 2, -1.57, '#ff8a4a'); pod(14, -2.8 + 9.6, -1.8, '#38c8f0'); pod(-14.5, 14, 2.4, '#c9f02e'); pod(-19, 1, 1.57, '#ff8a4a');
      for (let i = 0; i < 5; i++) { const x = -13 + i * 3.4; N.box(x, .4, 4.2, .85, .12, 1.7, wh); N.at(x, .5, 3.1, 0).box(0, 0, 0, .85, .8, .12, wh).home(); seat(x, .58, 3.6, 0); N.box(x, .52, 4.2, .75, .06, 1.6, rgb(['#ff6410', '#e9f0f3', '#38c8f0'][i % 3])); }
      N.box(11, .15, -14.5, 5, 1.05, 1.2, wh); N.box(11, 1.2, -14.5, 5.2, .08, 1.4, rgb('#38dcff'), .8); cb(11, -14.5, 5, 1.2, 0, 1.25); for (const s of [1, -1]) { N.box(11 + s * 1.3, 1.28, -14.5, 1, .1, .8, stl); N.cyl(11 + s * 1.3, 1.38, 1.41, -14.5, .34, .34, 18, blk); N.box(11 + s * 3.6, .15, -14.8, 1, 2, 1, dk); cones.push([11 + s * 3.6, 1.5, -14.28, 0, .36]); cones.push([11 + s * 3.6, .7, -14.28, 0, .42]); } put(11, .15, -15.7, 0, 5); c.djSpot = W(11, .15, -15.7, v3());
      NC.at(11, 0, -17.4).lathe([[4.6, 0]], 2).home(); for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI, b = (i + 1.05) / 40 * Math.PI; N.mtx(new THREE.Matrix4().makeRotationZ((a + b) / 2 - Math.PI / 2).setPosition(11, .15, -17.2)).box(0, 5, 0, .45, .3, .5, [.45, .92, 1], 1.2).home(); } sign(11, 2.4, -17.3, 6.6, 0, inn, c.env);
      const st = (a, b) => { for (let i = 0; i <= 14; i++) { const t = i / 14, x = lerp(a[0], b[0], t), z = lerp(a[1], b[1], t), y = 5.6 - Math.sin(t * Math.PI) * 1.3; N.ball(x, y, z, .09, 6, [1, .86, .6], 1.6); if (i % 2) gl(x, y, z, '#ffc27a', 1.3); } }; st([-17, 6], [5, -12]); st([5, -12], [15, 12]); st([15, 12], [-5, 15]); st([-5, 15], [-17, 6]);
      for (let i = 0; i < 26; i++) { const x = 3 + R() * 14, z = -12 + R() * 12; put(x, .15, z, Math.atan2(11 - x, -15 - z) + (R() - .5), c.dance[R() * 4 | 0]); } for (let i = 0; i < 9; i++) put(-15 + R() * 22, .15, 7 + R() * 7, R() * 6, 4);
      // lift: street kiosk and rooftop cabin
      const kiosk = (GBX, y, z) => { GBX.box(0, y, z, 4.4, 3.4, .3, wh); GBX.box(-1.9, y, z + 1.1, .5, 3.4, 2.4, wh); GBX.box(1.9, y, z + 1.1, .5, 3.4, 2.4, wh); GBX.box(0, y + 3.4, z + .95, 4.4, .4, 2.8, wh, 0, { skip: 'B' }); GBX.box(0, y + .02, z + 1.1, 3.2, .05, 2.2, [.35, .9, 1], 1.1); GBX.box(0, y + .3, z + .18, 2.6, 2.7, .06, [.55, .93, 1], .8); };
      kiosk(X, .15 - top, 23.6); kiosk(N, .15, 17.4 + 2); c.lift = [W(0, .15 - top, 25.2, v3()), W(0, .15, 21, v3())]; sign(0, 4.2 - top, 23.9, 9); li(0, 26, 15, c.trim, 1); li(0, 25, 7, '#ffffff', .7); gl(0, 5 - top, 25, c.trim, 12);
      cb(0, 19.4, 4.4, .3, 0, 3.4); c.door = W(0, .15, 0, v3()); c.spawn = W(0, .15 - top, 31, v3()); c.inside = p => p.y > top - .5 && p.y < top + 14 && Math.abs(p.x - cx) < 24 && Math.abs(p.z - cz) < 24; c.heads = [v3(8, 5, -17), v3(14, 5, -17)]; c.fans = [];
    }
    c.inv = g.matrixWorld.clone().invert();
    g.add(X.mesh(mat({ defs: ['GLOSS'], side: THREE.DoubleSide }))); if (XC.p.length) g.add(XC.mesh(mat({ defs: ['CHROME'] }))); if (XF.p.length) g.add(XF.mesh(fac(c.id === 'house' ? 0 : c.id === 'ukg' ? 0 : 2)));
    inn.add(N.mesh(mat({ env: c.env, side: THREE.DoubleSide }))); if (NW.p.length) inn.add(NW.mesh(mat({ defs: c.id === 'dnb' || c.id === 'techno' ? ['MAP', 'GRIT'] : ['MAP'], map: wall(c.wall), env: c.env, side: THREE.DoubleSide }))); if (NC.p.length) inn.add(NC.mesh(mat({ defs: ['CHROME'], env: c.env, side: THREE.DoubleSide })));
    if (FL.p.length) { const m = FL.mesh(mat({ defs: ['GROUND'], env: c.env })); m.layers.set(1); inn.add(m); }
    { const cg = new GB(); cg.mtx(new THREE.Matrix4().makeRotationX(Math.PI / 2)); cg.lathe([[0, -.12], [.35, -.16], [.4, -.14], [.86, .03], [.95, .06], [1, .02]], 18, [[.5, .56, .6], [.5, .56, .6], blk, rgb('#2f3a41'), stl, stl]); const m = c.coneM = new THREE.InstancedMesh(cg.geo(), mat({ env: c.env, side: THREE.DoubleSide }), cones.length); m.frustumCulled = false; inn.add(m); }
    const ins = spots.filter(s => s[4] < 40), cr = crowd(ins.length, { env: c.env, beat: c.beat, seed: c.bx * 7 + c.bz * 3 + 40, style: c.id }), o = new THREE.Object3D(); ins.forEach((s, i) => { o.position.set(s[0], s[1], s[2]); o.rotation.set(0, s[3], 0); o.scale.setScalar(.92 + R() * .14); o.updateMatrix(); cr.setMatrixAt(i, o.matrix); cr.userData.iA.setY(i, s[4]); }); inn.add(cr); c.count = ins.length; c.folk = cr;
    spots.filter(s => s[4] === 40).forEach(s => { const q = W(s[0], s[1], s[2], v3()); queues.push([q.x, q.y, q.z, s[3] + k * Math.PI / 2]); });
    c.nB = c.heads.length; c.nL = c.fans.length * 8; c.beams = new Beams(c.nB + c.nL * 2); inn.add(c.beams.mesh); scene.add(g);
  }
  const qc = crowd(queues.length, { seed: 77, style: 'rave' }), o = new THREE.Object3D(); queues.forEach((s, i) => { o.position.set(s[0], s[1], s[2]); o.rotation.set(0, s[3], 0); o.updateMatrix(); qc.setMatrixAt(i, o.matrix); qc.userData.iA.setY(i, 4); }); scene.add(qc);
  // beam meshes hold world positions, so undo the parent transform
  CLUBS.forEach(c => { c.beams.mesh.matrixAutoUpdate = false; c.beams.mesh.matrix.copy(c.inv); });

  const dir = v3(), org = v3(), d3 = new THREE.Object3D(), q3 = new THREE.Quaternion(), tc = new THREE.Color(); CLUBS.forEach(c => { c.q = new THREE.Quaternion().setFromAxisAngle(v3(0, 1, 0), c.rot * Math.PI / 2); });
  function show(c, sec, t, calm, mv) {
    const b = c.beat.value, f = b % 1, bar = Math.floor(b / 4), ph = Math.floor(b / 16) % 4, dr = sec.includes('d') ? 1 : 0, pulse = Math.exp(-f * 5) * dr * (calm ? .4 : 1), soft = .5 + .5 * Math.sin(b * Math.PI / 4), e = c.env; e.uCP.value = pulse; if (c.scr) c.scr.uniforms.uAmt.value = lerp(.45, .62, dr) * (.86 + .14 * pulse); if (c.floorScr) c.floorScr.uniforms.uAmt.value = .28 + .22 * dr;
    const T = c.id === 'techno', pw = c.roof ? 1.3 : 1.65;
    for (let i = 0; i < 4; i++) { const on = T ? (i === bar % 4 ? 1 : .15) : .35 + .65 * (.5 + .5 * Math.sin(b * Math.PI / 2 + i * 1.57)); e.uPC.value[i].copy(c.pc[(i + (dr ? bar : 0)) % 4]).multiplyScalar(pw * (c.id === 'chill' ? .8 : on * (.45 + .75 * pulse + .35 * (1 - dr)))); }
    e.uCA.value.copy(c.amb0).multiplyScalar(.68 + pulse * .09 + (1 - dr) * .12); if (c.roof) e.uCA.value.lerp(G.uAmbSky.value, .7); e.uCF.value.copy(c.fog0).multiplyScalar(.44 + .12 * pulse + .14 * (1 - dr) * soft); if (c.roof) e.uCF.value.copy(G.uSkyHor.value).multiplyScalar(.8); if (c.ball) e.uBallAmt.value = c.ball * (dr ? .35 : .55);
    const E = G.uEra.value, old = Math.max(E, 0), fresh = Math.max(-E, 0); e.uOld.value = E; c.folk.count = Math.ceil(c.count * Math.max(life.people, c.wake || 0) * (1 - (c.gone || 0))); const evil = c.haunt || 0;
    if (E) { // long shut, or open for the first time with every light up
      const day = .35 + .65 * (1 - Math.min(1, G.uLamp.value)); for (const p of e.uPC.value) p.multiplyScalar(1 - old).lerp(tc.setRGB(.42, .45, .5), fresh * .8);
      e.uCA.value.lerp(tc.setRGB(.86, .92, .82).multiplyScalar(day), old).lerp(tc.setRGB(.8, .84, .9), fresh); e.uCF.value.lerp(tc.setRGB(.2, .235, .2).multiplyScalar(day), old).lerp(tc.setRGB(.72, .8, .88), fresh); e.uBallAmt.value *= 1 - old;
    }
    if (evil) { for (const p of e.uPC.value) p.lerp(tc.setRGB(1.1, .02, .05), evil * .85); e.uCA.value.lerp(tc.setRGB(.1, .012, .03), evil * .8); e.uCF.value.lerp(tc.setRGB(.12, .006, .02), evil * .85); e.uBallAmt.value *= 1 - evil; if (c.scr) c.scr.uniforms.uAmt.value *= 1 - evil * .8; if (c.floorScr) c.floorScr.uniforms.uAmt.value *= 1 - evil * .8; }
    for (let i = 0; i < c.nB; i++) { const h = c.heads[i]; if (c.roof) { dir.set(Math.sin(t * .3 + i * 3) * .4, 1, Math.cos(t * .25 + i) * .4 - .2); } else { const m = ph % 2 ? mv * .393 : mv * .196, s = i % 2 ? 1 : -1; dir.set(Math.sin(m + i * (ph > 1 ? .8 : .2)) * .85 * (ph % 2 ? s : 1), -1, Math.cos(m * .7 + i * .5) * .7); } dir.normalize().applyQuaternion(c.q); c.W(h.x, h.y, h.z, org); tc.copy(c.pc[(i + bar) % 4]); const chase = dr ? (ph === 2 ? ((i + Math.floor(b)) % 3 === 0 ? 1 : .12) : .55 + .5 * pulse) : .55 + .3 * soft;
      if (!c.roof && i >= 8) {
        const slot = i - 8;
        e.uPL.value[slot].copy(org);
        e.uAim.value[slot].copy(dir);
        tc.copy(e.uPC.value[slot]);
      }
      c.beams.set(i, org, dir, c.roof ? 34 : 13, .085, c.roof ? 1.25 : 1.65, tc, .34 * chase * life.show * (1 - evil * .8));
    }
    // Three banks cross over the dancers. Each ray has a narrow core and a soft halo.
    const phase = mv * (calm ? .14 : .32);
    for (let i = 0; i < c.nL; i++) {
      const bank = i >> 3, lane = ((i & 7) - 3.5) / 3.5;
      const side = bank === 0 ? 1 : bank === 1 ? -1 : 0;
      const spread = .48 + .22 * Math.cos(phase * .5);
      const sweep = side ? side * (.32 + .22 * Math.sin(phase)) : .35 * Math.cos(phase * .75);
      const tilt = .085 * Math.sin(phase + bank * 2.1);
      const wave = ph === 2 ? .055 * Math.sin(phase * 2 + lane * 4) : 0;
      dir.set(sweep + lane * spread, -.175 + tilt + lane * side * .07 + wave, 1);
      dir.normalize().applyQuaternion(c.q);
      const source = c.fans[bank];
      c.W(source.x, source.y, source.z, org);
      const power = (calm ? .48 : .76 + .24 * pulse) * (bank === 2 && ph === 1 ? .22 : 1) * life.show * (1 - evil * .9);
      tc.copy(c.pc[bank === 2 ? 2 : bank === 1 ? 3 : 0]);
      c.beams.set(c.nB + i, org, dir, 46, .066, .096, tc, power);
      c.beams.set(c.nB + c.nL + i, org, dir, 46, .11, .58, tc, power * .18);
    }
    c.beams.done(); if (c.rings) c.rings.forEach((r, i) => { r.rotation.x = Math.PI / 2 + Math.sin(mv * .13 + i) * .5; r.rotation.y = Math.cos(mv * .11 + i * 1.3) * .5; });
    c.cones.forEach((k, i) => { d3.position.set(k[0], k[1], k[2]); d3.rotation.set(0, k[3], 0); d3.scale.set(k[4], k[4], k[4] * (1 + pulse * .9)); d3.updateMatrix(); c.coneM.setMatrixAt(i, d3.matrix); }); c.coneM.instanceMatrix.needsUpdate = true;
  }
  return { list: CLUBS, update(t, cam, sound, calm, only) {
    qc.visible = life.people > .5;
    CLUBS.forEach((c, i) => { const dx = cam.x - c.x, dz = cam.z - c.z, dy = c.roof ? cam.y - c.roof : 0, near = dx * dx + dz * dz + dy * dy < 95 * 95; c.inner.visible = near; c.beat.value = sound.beat(c.id) % 4096; if (near) show(c, sound.section(c.id), t, calm, sound.move(c.id));
      for (const s of [0, 1]) { const a = t * .16 * (s ? 1 : -1) + i * 2 + s; dir.set(Math.sin(a) * .34, 1, Math.cos(a * 1.3) * .34).normalize(); c.W(s ? 17 : -17, c.roof ? 4 : c.id === 'ukg' || c.id === 'house' ? 12 : 13, 20, org); sky.set(i * 2 + s, org, dir, 210, .5, 9, tc.set(c.beam), .3 * G.uLamp.value * life.show); } }); sky.done(); } };
}
