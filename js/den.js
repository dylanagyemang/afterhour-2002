// NINE DRAGONS: the club hidden in the Warren. A low concrete room under fourteen storeys of flats, with no sign outside.
// Room coordinates: x right, z towards the door, y up from the floor. The DJ is at the far end (-z).
import * as THREE from 'three';
import { Beams, GB, circPts, col, glows, mat, rgb, rng, v3 } from './core.js';
import { FONTS, cv, tex, wall } from './textures.js';
import { crowd } from './people.js';

const H = 4.5, I = 11.5, RED = '#ff2412', GREEN = '#35ff5a', AMBER = '#ffab52';
const W1 = [1, 1, 1], black = rgb('#0d100f'), dark = rgb('#23282a'), steel = rgb('#77827f'), rust = rgb('#6e4028'), conc = rgb('#7d7f78');
const CJK = '"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';

// One picture for every painted thing: neon, wall tags, the trail mark and flyers.
function art() {
  const [c, x] = cv(1024, 512), r = rng(41); x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = '#0a0404'; x.fillRect(0, 0, 1024, 256);
  x.font = `900 190px ${CJK}`; x.lineJoin = 'round'; x.shadowColor = RED; x.shadowBlur = 34; x.strokeStyle = RED; x.lineWidth = 9; x.strokeText('九龍', 300, 134); x.shadowBlur = 8; x.strokeStyle = '#ffd9c8'; x.lineWidth = 3; x.strokeText('九龍', 300, 134);
  x.font = `italic 900 74px ${FONTS.F2}`; x.shadowBlur = 22; x.shadowColor = x.fillStyle = GREEN; x.fillText('NINE', 730, 90, 420); x.fillText('DRAGONS', 760, 172, 440); x.shadowBlur = 0;
  // the trail mark, with a cut-out background
  const paint = (X, w, draw) => { x.save(); x.beginPath(); x.rect(X, 256, w, 256); x.clip(); x.translate(X + w / 2, 384); draw(); x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 260; i++) x.fillRect((r() - .5) * w, (r() - .5) * 256, 1 + r() * 4, 1 + r() * 3); x.restore(); };
  paint(0, 256, () => { x.fillStyle = '#d8200f'; x.font = `900 150px ${CJK}`; x.fillText('九', 0, -26); x.fillRect(-52, 78, 80, 13); x.beginPath(); x.moveTo(20, 58); x.lineTo(66, 84); x.lineTo(20, 110); x.fill(); x.fillRect(-20, 38, 4, 46); x.fillRect(26, 34, 5, 28); });
  paint(256, 384, () => { x.rotate(-.08); x.font = `italic 900 82px ${FONTS.F2}`; x.fillStyle = '#c9d83a'; x.fillText('LOW', -60, -40, 340); x.fillStyle = '#d23a6a'; x.fillText('CEILING', 10, 46, 350); });
  paint(640, 384, () => { for (let i = 0; i < 8; i++) { x.save(); x.translate(-140 + (i % 4) * 92, -58 + (i >> 2) * 112); x.rotate((r() - .5) * .2); x.fillStyle = ['#d9d2bd', '#a83a2c', '#c9b04a', '#3f7a66'][(i * 3) % 4]; x.fillRect(-38, -50, 76, 100); x.fillStyle = 'rgba(10,10,10,.8)'; x.font = `900 40px ${CJK}`; x.fillText('九龍夜舞'[i % 4], 0, -14); for (let j = 0; j < 3; j++) x.fillRect(-28, 16 + j * 10, 40 + r() * 16, 4); x.restore(); } });
  return tex(c);
}
const UV = (x, y, w, h) => { const a = x / 1024, b = 1 - (y + h) / 512, c = (x + w) / 1024, d = 1 - y / 512; return [[a, b], [c, b], [c, d], [a, d]]; };
const NEON = UV(0, 0, 1024, 256), MARK = UV(0, 256, 256, 256), TAG = UV(256, 256, 384, 256), FLYERS = UV(640, 256, 384, 256);

// Smoke that hangs under the lamps. Colour comes from the red and green sides of the room.
export function smoke(env) {
  const n = 110, r = rng(7), p = [], g = new THREE.BufferGeometry(); for (let i = 0; i < n; i++) p.push(r(), r(), r());
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...env, uH: glows.h, time: { value: 0 } },
    vertexShader: `uniform float time,uH;uniform vec3 uPC[4];varying vec3 c;varying float a;void main(){
      vec3 q=vec3(fract(position.x+time*.008)*22.-11.,.5+position.y*3.6,fract(position.z+time*.005)*22.-11.);
      float s=smoothstep(-7.,7.,q.x);c=vec3(.035,.04,.036)+mix(uPC[0],uPC[1],s)*.11;
      vec4 v=modelViewMatrix*vec4(q,1.);float d=-v.z;a=smoothstep(1.2,5.,d)*(.4+.6*position.y)*.2*smoothstep(11.,9.,max(abs(q.x),abs(q.z)));
      gl_Position=projectionMatrix*v;gl_PointSize=min((2.4+position.x*2.6)*uH/max(d,.1),uH*.8);}`,
    fragmentShader: `varying vec3 c;varying float a;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c,a*pow(max(1.-r,0.),1.5));}` }));
  m.frustumCulled = false; m.renderOrder = 4; return m;
}

export function buildDen(scene, city, site) {
  const root = new THREE.Group(), world = city.world, r = rng(909), dx = site.door.x - site.x, beat = { value: 0 }; root.position.set(site.x, site.y, site.z); root.updateMatrixWorld(true); scene.add(root);
  const at = (x, y, z) => v3(site.x + x, site.y + y, site.z + z), hit = (x, z, w, d, y0, y1, b) => world.box(site.x + x, site.z + z, w, d, site.y + y0, site.y + y1, b);
  const env = {
    uCA: { value: col('#1a1c1b') }, uCF: { value: col('#120d0b') }, uBeat: beat, uBall: { value: at(0, 4, 0) }, uBallAmt: { value: 0 }, uCP: { value: 0 },
    uPL: { value: [at(-7, 3.9, -3), at(7, 3.9, -3), at(0, 4.2, 1), at(dx * .4, 3.6, 8.5)] }, uPC: { value: [RED, GREEN, AMBER, AMBER].map(col) }, uAim: { value: [v3(), v3(), v3(0, -1, 0), v3()] },
  };

  /* ---- shell ---- */
  const N = new GB(), T = new GB(), C = new GB(), P = new GB(), F = new GB(), bulbs = [], half = site.gap / 2, hi = site.high;
  const face = (g, a, b, y0, y1, n, c, k = 4) => { const l = a.distanceTo(b) / k; g.quad(a.clone().setY(y0), b.clone().setY(y0), b.clone().setY(y1), a.clone().setY(y1), n, [[0, y0 / k], [l, y0 / k], [l, y1 / k], [0, y1 / k]], c); };
  const both = (a, b, n) => { face(T, a, b, 0, 1.7, n, rgb('#8fa394')); face(C, a, b, 1.7, H, n, conc); const m = a.clone().add(b).multiplyScalar(.5).addScaledVector(n, .02); N.box(m.x, 1.68, m.z, Math.abs(b.x - a.x) + .04, .07, Math.abs(b.z - a.z) + .04, rust); };
  both(v3(-I, 0, -I), v3(I, 0, -I), v3(0, 0, 1)); both(v3(-I, 0, I), v3(-I, 0, -I), v3(1, 0, 0)); both(v3(I, 0, -I), v3(I, 0, I), v3(-1, 0, 0));
  both(v3(-I, 0, I), v3(dx - half, 0, I), v3(0, 0, -1)); both(v3(dx + half, 0, I), v3(I, 0, I), v3(0, 0, -1)); face(C, v3(dx - half, 0, I), v3(dx + half, 0, I), hi, H, v3(0, 0, -1), conc);
  for (const s of [-1, 1]) face(C, v3(dx + s * half, 0, I), v3(dx + s * half, 0, 12), 0, hi, v3(-s, 0, 0), conc);
  C.quad(v3(dx - half, hi, I), v3(dx + half, hi, I), v3(dx + half, hi, 12), v3(dx - half, hi, 12), v3(0, -1, 0), undefined, conc);
  C.quad(v3(-I, H, -I), v3(I, H, -I), v3(I, H, I), v3(-I, H, I), v3(0, -1, 0), [[0, 0], [5.75, 0], [5.75, 5.75], [0, 5.75]], rgb('#4e504b'));
  F.flat(0, .02, .25, 23, 23.5, rgb('#6a6d66'), 0, 0);
  const deep = site.top - site.y;
  hit(0, -11.75, 24, .5, 0, deep); hit(-11.75, 0, .5, 24, 0, deep); hit(11.75, 0, .5, 24, 0, deep);
  hit((-12 + dx - half) / 2, 11.75, dx - half + 12, .5, 0, deep); hit((12 + dx + half) / 2, 11.75, 12 - dx - half, .5, 0, deep); hit(dx, 11.75, site.gap, .5, hi, deep, { e: 1, w: 1, s: 1, n: 1 });
  hit(0, 0, 23, 23, H, deep, { e: 1, w: 1, s: 1, n: 1 }); // the ceiling only ever stops a climb

  /* ---- a wall inside the door, so nothing shows from the alley but the glow ---- */
  C.metres = 4; C.box(dx, 0, 8.6, 5, H, .3, conc); hit(dx, 8.6, 5, .3, 0, H);
  P.quad(v3(dx - 1.5, 1.1, 8.76), v3(dx + 1.5, 1.1, 8.76), v3(dx + 1.5, 3.1, 8.76), v3(dx - 1.5, 3.1, 8.76), v3(0, 0, 1), FLYERS, W1, .25);
  P.quad(v3(dx + 2, .9, 8.44), v3(dx - 2, .9, 8.44), v3(dx - 2, 3.5, 8.44), v3(dx + 2, 3.5, 8.44), v3(0, 0, -1), TAG, W1, .2);
  P.quad(v3(I - .03, .9, -1.8), v3(I - .03, .9, 2.2), v3(I - .03, 3.5, 2.2), v3(I - .03, 3.5, -1.8), v3(-1, 0, 0), TAG, W1, .2);

  /* ---- pillars, ceiling pipes, ducts and cables ---- */
  for (const x of [-4.4, 4.4]) for (const z of [-5.2, 2.6]) {
    C.box(x, 0, z, .75, H, .75, conc); hit(x, z, .75, .75, 0, H); N.box(x, 0, z, .82, .5, .82, rust); N.box(x, 2.75, z, .8, .05, .8, x < 0 ? rgb(RED) : rgb(GREEN), 1.1);
  }
  const run = (y, x, q, c, ry = 0) => { N.mtx(new THREE.Matrix4().makeRotationX(Math.PI / 2).premultiply(new THREE.Matrix4().makeRotationY(ry)).premultiply(new THREE.Matrix4().makeTranslation(ry ? 0 : x, y, ry ? x : 0))); N.cyl(0, -11.4, 11.4, 0, q, q, 8, c); for (let k = -9; k < 11; k += 4) N.cyl(0, k, k + .14, 0, q + .04, q + .04, 8, c); N.home(); };
  for (const [y, x, q, c] of [[4.15, -9.8, .22, rust], [4.25, -9.2, .1, steel], [4.28, -8.95, .07, rgb('#8c3a2c')], [4.1, 9.9, .28, steel], [4.3, 2.1, .09, rust], [4.3, 2.4, .06, steel]]) run(y, x, q, c);
  for (const [y, z, q, c] of [[4.02, -8.9, .13, steel], [3.98, 5.6, .16, rust], [4.05, 6, .08, steel]]) run(y, z, q, c, Math.PI / 2);
  N.box(-1.6, 3.95, -.5, .95, .5, 18, rgb('#5a6462')); for (let z = -9; z < 9; z += 1.5) N.box(-1.6, 3.92, z, 1.02, .56, .06, steel);
  for (let k = 0; k < 26; k++) { // slack cable between the pipes
    let a = v3((r() - .5) * 20, 4.35, (r() - .5) * 20); const b = v3(a.x + (r() - .5) * 7, 4.35, a.z + (r() - .5) * 7), s = a.clone(), sag = .2 + r() * .5, side = v3(b.z - a.z, 0, a.x - b.x).normalize();
    for (let n = 1; n <= 5; n++) { const e = s.clone().lerp(b, n / 5); e.y -= Math.sin(n / 5 * Math.PI) * sag; N.quad(a, e, e.clone().add(v3(0, .035, 0)), a.clone().add(v3(0, .035, 0)), side, undefined, black); a = e; }
  }
  for (const [x, z] of [[-7.5, 5], [-2.2, 4.2], [2.6, 5.2], [7.6, 4], [-7.6, -1.6], [7.8, -2.4], [0, -1.8], [dx - 1, 10.2], [-3.4, 7.4], [3.2, -6.4], [-3.2, -6.6]]) { // bare bulbs on flex
    const y = 3 + r() * .35; N.box(x, y + .12, z, .02, H - y - .12, .02, black); N.cyl(x, y + .08, y + .2, z, .045, .045, 6, dark); N.ball(x, y, z, .085, 8, [1, .8, .5], 1.6); bulbs.push([x, y, z, AMBER, .75]);
  }

  /* ---- DJ: scaffold cage, steel door for a desk, mismatched speakers ---- */
  N.box(0, 0, -9.6, 6, .5, 3.4, dark); hit(0, -9.6, 6, 3.4, 0, .5); N.box(0, .44, -7.88, 6, .05, .03, rgb(RED), 1.3);
  N.box(0, 1.35, -8.5, 3.2, .07, .85, steel); for (const s of [-1, 1]) { N.cyl(s * 1.25, .5, 1.35, -8.5, .3, .3, 12, rgb('#8c3a22')); N.cyl(s * 1.25, .85, .92, -8.5, .32, .32, 12, black); } hit(0, -8.5, 3.2, .85, .5, 1.45);
  for (const s of [-1, 1]) { N.cyl(s * .95, 1.42, 1.47, -8.55, .27, .27, 20, black); N.cyl(s * .95, 1.47, 1.475, -8.55, .09, .09, 12, rgb('#ff8a3a'), .8); } N.box(0, 1.42, -8.55, .5, .08, .5, dark); for (let i = 0; i < 6; i++) N.box(-.18 + i * .07, 1.5, -8.42, .03, .02, .03, rgb(i % 2 ? GREEN : RED), 1.6);
  const pole = (x, z, y0, y1) => N.cyl(x, y0, y1, z, .035, .035, 6, steel), rail = (x, y, z, w, d) => N.box(x, y, z, w || .05, .05, d || .05, steel);
  for (const s of [-1, 1]) { for (const z of [-11, -7.95]) pole(s * 2.9, z, .5, 4); rail(s * 2.9, 3.95, -9.5, 0, 3.1); rail(s * 2.9, 1.5, -9.5, 0, 3.1); } rail(0, 3.95, -7.95, 5.8);
  P.quad(v3(-3.3, 2.1, -11.42), v3(3.3, 2.1, -11.42), v3(3.3, 3.75, -11.42), v3(-3.3, 3.75, -11.42), v3(0, 0, 1), NEON, W1, 1);
  const cones = [], stack = (x, z, ry, list) => { let y = 0; for (const [w, h, d, c, q] of list) { N.at(x, 0, z, ry).box(0, y, 0, w, h, d, rgb(c)).box(0, y + .04, d / 2 + .01, w - .08, h - .08, .02, black).home(); for (const [ox, oy, rad] of q) { const o = v3(ox, y + h / 2 + oy, d / 2 + .03).applyAxisAngle(v3(0, 1, 0), ry); cones.push([x + o.x, o.y, z + o.z, ry, rad]); } y += h + .01; } hit(x, z, 1.5, 1.2, 0, y); };
  for (const s of [-1, 1]) {
    stack(s * 5.1, -9.6, -s * .16, [[1.35, 1.1, 1, '#1b1d1c', [[0, 0, .46]]], [1.35, 1.1, 1, '#2a2420', [[0, 0, .46]]], [1.15, .8, .8, '#191c1e', [[-.27, 0, .24], [.27, 0, .24]]], [.9, .5, .6, '#33281f', [[0, 0, .18]]]]);
    stack(s * 6.7, -9.5, -s * .24, [[1.35, 1.3, 1, '#20201e', [[0, 0, .54]]], [1.2, .9, .9, '#2b2320', [[0, 0, .36]]], [1.05, .7, .7, '#151718', [[-.24, 0, .2], [.24, 0, .2]]]]);
    stack(s * 10.6, 6.6, -s * 2.2, [[1.2, 1.2, .9, '#1b1d1c', [[0, 0, .48]]], [1, .8, .8, '#2a2420', [[0, 0, .3]]]]);
  }

  /* ---- three dancer's cages, a bar made from crates and fridges, old televisions ---- */
  const spots = [[0, .5, -9.55, 0, 5]], cage = (x, z) => {
    N.cyl(x, 0, .55, z, .95, .95, 14, dark); N.cyl(x, .5, .56, z, .98, .98, 14, rgb(x < 0 ? RED : GREEN), .9); world.cyl(site.x + x, site.z + z, 1, site.y, site.y + H);
    for (const [px, pz] of circPts(x, z, .9, 14)) N.box(px, .55, pz, .03, H - .55, .03, steel); for (const y of [1.5, 2.5, 3.5]) circPts(x, z, .9, 14).forEach(([a, b], i, q) => { const [c, d] = q[(i + 1) % 14]; N.quad(v3(a, y, b), v3(c, y, d), v3(c, y + .04, d), v3(a, y + .04, b), v3(a - x, 0, b - z).normalize(), undefined, steel); });
    spots.push([x, .56, z, Math.atan2(-x, 2), 1 + (spots.length % 2)]);
  };
  cage(-8.7, -5.2); cage(8.7, -5.2); cage(-8.9, 2.2);
  const bx = 10; for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) N.box(bx - 1.6, j * .34, -.2 + i * .62, .5, .32, .58, rgb(['#a83a2c', '#2f6f8c', '#b8922c', '#3f6a4a'][(i * 3 + j) % 4])); N.box(bx - 1.6, 1.03, 1.35, .75, .06, 4, rgb('#6f4a30')); hit(bx - 1.6, 1.35, .75, 4, 0, 1.1);
  for (const z of [.2, 1.3, 2.4]) { N.box(11.1, 0, z, .75, 2, 1, dark); N.box(10.71, .15, z, .02, 1.7, .86, [.45, .95, .6], .55); for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) N.box(10.69, .22 + j * .42, z - .34 + i * .17, .03, .26, .07, rgb([RED, AMBER, '#d8f0e0', GREEN][(i + j * 2) % 4]), .35); } hit(11.1, 1.3, .75, 3.3, 0, 2);
  const tv = new GB(); for (let j = 0; j < 3; j++) for (let i = 0; i < 3 - (j > 1); i++) { const x = -10.7, z = 6 + i * .95 + j * .12, y = j * .78; N.box(x, y, z, .8, .74, .88, rgb(['#3a3532', '#4a4844', '#2b2e30'][(i + j) % 3])); tv.quad(v3(x + .41, y + .12, z + .32), v3(x + .41, y + .12, z - .32), v3(x + .41, y + .64, z - .32), v3(x + .41, y + .64, z + .32), v3(1, 0, 0), undefined, rgb(['#3fa07a', '#7a2a24', '#2b4f6a', '#8a7a4a', '#1a3a2c'][(i * 2 + j) % 5]), .9); } hit(-10.7, 7, .8, 2.9, 0, 1.6);
  for (let i = 0; i < 90; i++) { const x = (r() - .5) * 21, z = (r() - .5) * 21; N.at(x, .025, z, r() * 6).box(0, 0, 0, .05 + r() * .14, .015 + r() * .05, .05 + r() * .1, rgb(['#8c8a7c', '#5a2a22', '#3f5f4a', '#1c1e1e'][i % 4])).home(); } // cups, flyers, tape

  /* ---- outside: a steel frame and one red bulb ---- */
  const O = new GB(), M = new GB(); for (const s of [-1, 1]) O.box(dx + s * (half + .06), 0, 12.02, .14, hi + .1, .16, rust); O.box(dx, hi, 12.02, site.gap + .26, .14, .16, rust); O.box(dx - half - .72, .02, 12.05, 1.3, hi - .06, .06, rgb('#4a5450')); O.box(dx, hi + .32, 12.12, .12, .16, .12, [1, .16, .08], 1.7);
  for (let k = 0; k < 9; k++) { const x = dx - half + .1 + k * .2; O.quad(v3(x - .085, .25 + (k % 3) * .12, 11.9), v3(x + .085, .25 + (k % 3) * .12, 11.9), v3(x + .085, hi, 11.9), v3(x - .085, hi, 11.9), v3(0, 0, 1), undefined, rgb(k % 2 ? '#5a1a14' : '#74271c'), .22); } // plastic strips
  for (const [x, y, z, a, way] of site.trail) { const k = way < 0 ? [MARK[1], MARK[0], MARK[3], MARK[2]] : MARK; M.at(x - site.x, y - site.y, z - site.z, a).quad(v3(-.55, -.55, 0), v3(.55, -.55, 0), v3(.55, .55, 0), v3(-.55, .55, 0), v3(0, 0, 1), k, W1, .3).home(); }
  city.addLight(site.door.x, site.door.z + 1.2, 6.5, '#ff2a14', 1); city.glow.push([site.door.x, site.y + hi + .4, site.door.z + .2, '#ff2a14', 2]);
  const pic = art(), outside = new THREE.Group(); outside.add(O.mesh(mat({ side: THREE.DoubleSide })), M.mesh(mat({ defs: ['MAP', 'CUT'], map: pic, side: THREE.DoubleSide }))); root.add(outside);

  /* ---- people ---- */
  const inner = new THREE.Group(), o = new THREE.Object3D(); root.add(inner);
  const blocked = (x, z) => [[-4.4, -5.2], [4.4, -5.2], [-4.4, 2.6], [4.4, 2.6]].some(([a, b]) => Math.abs(x - a) < .75 && Math.abs(z - b) < .75) || Math.abs(x) > 7 || z < -7.2 || z > 7.6;
  while (spots.length < 66) { const x = (r() + r() - 1) * 7.2, z = -7.4 + r() ** 1.3 * 14; if (blocked(x, z) || spots.some(s => Math.hypot(s[0] - x, s[2] - z) < .62)) continue; spots.push([x, .02, z, Math.PI + Math.atan2(x, z + 9.5) * .7 + (r() - .5) * .9, 1 + (r() * 3 | 0)]); }
  for (const [x, z, a] of [[7.6, .4, 1.6], [7.5, 2.7, 1.2], [9.6, 1.4, -1.6], [-9.2, 6, 2.4], [-8.4, 7, -2.2], [dx + 2.2, 10.2, -1.7], [3.4, 9.6, 2.6]]) spots.push([x, .02, z, a, 4]);
  const cr = crowd(spots.length, { env, beat, seed: 909, style: 'den' }); spots.forEach((s, i) => { o.position.set(s[0], s[1], s[2]); o.rotation.y = s[3]; o.scale.setScalar(.93 + r() * .13); o.updateMatrix(); cr.setMatrixAt(i, o.matrix); cr.userData.iA.setY(i, s[4]); });

  /* ---- meshes ---- */
  const side = THREE.DoubleSide, cone = new GB(); cone.mtx(new THREE.Matrix4().makeRotationX(Math.PI / 2)).lathe([[0, -.1], [.32, -.14], [.4, -.12], [.86, .03], [.95, .06], [1, .02]], 16, [[.4, .4, .38], [.4, .4, .38], black, dark, steel, steel]);
  const cm = new THREE.InstancedMesh(cone.geo(), mat({ env, side }), cones.length), tvM = mat({ env }), floor = F.mesh(mat({ defs: ['GROUND'], env })), haze = smoke(env), lamps = glows(bulbs), beams = new Beams(30); cm.frustumCulled = false; floor.layers.set(1);
  inner.add(N.mesh(mat({ defs: ['GRIT'], env, side })), T.mesh(mat({ defs: ['MAP', 'GRIT'], map: wall('tile'), env, side })), C.mesh(mat({ defs: ['MAP', 'GRIT'], map: wall('concrete'), env, side })), P.mesh(mat({ defs: ['MAP', 'CUT'], map: pic, env, side })), tv.mesh(tvM), floor, cr, cm, lamps, haze);
  scene.add(beams.mesh); // beams work in world positions

  const red = col(RED), green = col(GREEN), amber = col(AMBER), white = col('#e8ffe8'), tc = new THREE.Color(), org = v3(), dir = v3(), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), up = v3(0, 1, 0), sc = v3();
  // Every ray stops at the wall it meets.
  const reach = (o, d) => Math.min(...[[o.x - site.x, d.x, I], [o.z - site.z, d.z, I], [o.y - site.y - H / 2, d.y, H / 2]].map(([p, v, h]) => Math.abs(v) < 1e-4 ? 99 : (Math.sign(v) * h - p) / v)) - .02;
  function update(t, b, sec, calm, eye, mv = b) {
    const near = Math.max(Math.abs(eye.x - site.x), Math.abs(eye.z - site.z)); outside.visible = near < 130;
    inner.visible = beams.mesh.visible = near < 36 && eye.y < 12; if (!inner.visible) return;
    beat.value = b % 4096; haze.material.uniforms.time.value = t;
    const drums = sec.includes('d') ? 1 : 0, f = b % 1, bar = Math.floor(b / 4), kick = Math.exp(-f * 5) * drums * (calm ? .3 : 1), swell = .5 + .5 * Math.sin(b * Math.PI / 8), phrase = Math.floor(b / 32) % 3, PC = env.uPC.value;
    // Red and green trade the room every two bars. One white lamp fires on the first beat of a bar, never faster.
    const lean = .5 + .5 * Math.sin(b * Math.PI / 8), hitOne = calm ? 0 : Math.exp(-(b % 4) * 5) * drums * (phrase === 1 ? 1 : .35);
    env.uCP.value = kick; env.uCA.value.setRGB(.115 + .03 * kick, .12 + .02 * kick, .112).multiplyScalar(1 + (1 - drums) * .4); env.uCF.value.setRGB(.05 + .07 * lean, .03 + .05 * (1 - lean), .028);
    PC[0].copy(red).multiplyScalar((.6 + 1.1 * lean) * (.7 + .5 * kick)); PC[1].copy(green).multiplyScalar((.4 + .75 * (1 - lean)) * (.7 + .5 * kick)); PC[2].copy(amber).multiplyScalar(.34 + .2 * swell).lerp(white, .8 * hitOne).multiplyScalar(1 + hitOne * 1.6); PC[3].copy(amber).multiplyScalar(.42);
    env.uAim.value[2].set(Math.sin(mv * .2) * .5, -1, Math.cos(mv * .147) * .5).normalize();
    // Lasers: a green fan over the desk, red pairs crossing from the front pillars, two slow lamps in the smoke.
    const slow = mv * (calm ? .1 : .24), pw = (calm ? .34 : .55 + .35 * kick) * (.35 + .65 * drums);
    for (let i = 0; i < 14; i++) { const lane = (i - 6.5) / 6.5; org.copy(at(0, 3.55, -8)); dir.set(lane * (.75 + .3 * Math.sin(slow * .6)) + .2 * Math.sin(slow), -.12 + .1 * Math.sin(slow + (phrase === 2 ? lane * 4 : 0)), 1).normalize(); beams.set(i, org, dir, reach(org, dir), .03, .055, green, phrase === 1 ? pw * .35 : pw); }
    for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1, n = i >> 1; org.copy(at(s * 4.4, 3.1, -4.8)); dir.set(-s * (.25 + n * .16 + .2 * Math.sin(slow * .8)), -.1 + .09 * Math.sin(slow * 1.3 + n), 1).normalize(); beams.set(14 + i, org, dir, reach(org, dir), .03, .055, red, phrase === 0 ? pw * .3 : pw); }
    for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1; org.copy(at(s * 6, 4.3, i > 1 ? 4 : -3)); dir.set(Math.sin(slow + i * 2) * .5, -1, Math.cos(slow * .8 + i) * .5).normalize(); tc.copy(s < 0 ? PC[0] : PC[1]); beams.set(26 + i, org, dir, Math.min(6.5, reach(org, dir)), .07, .8, tc, .26); }
    beams.done();
    cones.forEach(([x, y, z, ry, rad], i) => { q4.setFromAxisAngle(up, ry); m4.compose(org.set(x, y, z), q4, sc.set(rad, rad, rad * (1 + kick * .9))); cm.setMatrixAt(i, m4); }); cm.instanceMatrix.needsUpdate = true;
  }
  const inside = p => Math.abs(p.x - site.x) < I && Math.abs(p.z - site.z) < 11.6 && p.y > -1 && p.y < site.y + H;
  return { id: 'den', folk: cr, name: 'NINE DRAGONS', trim: '#ff3a24', x: site.x, z: site.z, rot: 0, span: 13, env, beat, door: site.door.clone().setY(1.6), djSpot: at(0, .5, -9.5), spawn: v3(site.door.x, site.y, site.door.z + 1.4), inside, update, trail: site.trail };
}
