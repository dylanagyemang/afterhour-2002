// One low-poly body, posed in the vertex shader, reused for the avatar, walkers and dancers.
import * as THREE from 'three';
import { GB, mat, rgb, rng, G } from './core.js';
const K = { top: 1, bot: 2, skin: 3, hair: 4 }, w = [1, 1, 1];
function limb(g, x, z, y0, y1, r0, r1, part, tint, c = w, seg = 6, glow = 0) { g.part = part; g.cyl(x, y0, y1, z, r0, r1, seg, c, glow, { uvx: tint }); }
export function bodyGeo(hero, more) { // more: adds clothes to the body before it is finished
  const g = new GB(), t = hero ? 0 : 1, C = hero ? { top: rgb('#e9eff2'), bot: rgb('#22303a'), skin: rgb('#8a5a3c'), hair: rgb('#15110f') } : { top: w, bot: w, skin: w, hair: w }, k = n => t ? K[n] : 0;
  for (const [s, up, lo, th, sh] of [[1, 2, 3, 6, 7], [-1, 4, 5, 8, 9]]) {
    limb(g, s * .1, 0, .5, .95, .085, .115, th, k('bot'), C.bot); limb(g, s * .1, 0, .08, .52, hero ? .13 : .1, .09, sh, k('bot'), C.bot);
    g.part = sh; g.box(s * .1, 0, .05, .12, .1, .3, hero ? rgb('#ff6410') : rgb('#e8edf0'), 0, { uv: .01 }); g.box(s * .1, 0, .05, .13, .035, .32, rgb('#ffffff'), 0, { uv: .01 });
    limb(g, s * .24, 0, 1.12, 1.45, hero ? .078 : .06, hero ? .1 : .078, up, k('top'), C.top); limb(g, s * .24, 0, .88, 1.15, hero ? .066 : .042, hero ? .078 : .055, lo, hero ? 0 : k('skin'), hero ? C.top : C.skin);
    g.part = up; g.ball(s * .225, 1.42, 0, hero ? .105 : .083, 8, C.top, 0, 1, { uvx: k('top') });
    g.part = lo; g.ball(s * .24, .84, 0, .05, 6, C.skin, 0, 1.2, { uvx: k('skin') });
    if (hero) { g.part = lo; g.cyl(s * .24, .93, .97, 0, .073, .073, 8, rgb('#c9f02e'), .8); g.part = sh; g.box(s * .1, .3, .125, .08, .1, .02, rgb('#c9f02e'), .4); }
  }
  g.part = 0; const S = v => { const m = new THREE.Matrix4().makeScale(1, 1, .62); g.mtx(m); v(); g.home(); };
  S(() => { g.lathe([[.0, .88], [.17, .9], [.175, 1.02], [hero ? .22 : .165, 1.05], [hero ? .245 : .2, 1.3], [hero ? .235 : .215, 1.42], [.08, 1.5], [.055, 1.56]], 10, C.top, 0, { uvx: k('top') }); });
  if (!hero) { S(() => g.cyl(0, .9, 1.0, 0, .176, .176, 10, w, 0, { uvx: K.bot })); }
  if (hero) for (const y of [1.12, 1.22, 1.32]) S(() => g.cyl(0, y, y + .012, 0, .25, .25, 10, rgb('#93a7b1')));
  g.part = 1; g.cyl(0, 1.48, 1.56, 0, .05, .05, 6, C.skin, 0, { uvx: k('skin') }); g.ball(0, 1.655, .005, .108, 10, C.skin, 0, 1.18, { uvx: k('skin') });
  g.mtx(new THREE.Matrix4().makeTranslation(0, 1.685, -.018)); g.lathe([[.124, -.03], [.128, .03], [.09, .095], [0, .118]], 10, C.hair, 0, { uvx: k('hair') }); g.home();
  if (hero) { // visor, headphones, float pack
    g.mtx(new THREE.Matrix4().makeTranslation(0, 1.66, .012)); g.lathe([[.118, -.028], [.128, 0], [.118, .03]], 12, rgb('#ff8a2a'), .7, { a0: -1.35, a1: 1.35 }); g.home();
    for (const s of [1, -1]) { g.box(s * .125, 1.6, -.01, .04, .11, .1, rgb('#dfe7ea')); g.box(s * .148, 1.63, -.01, .012, .05, .05, rgb('#35e0ff'), 1.4); } g.box(0, 1.795, -.01, .22, .022, .05, rgb('#dfe7ea'));
    g.part = 0; g.box(0, 1.08, -.2, .26, .32, .12, rgb('#c3ced3')); g.box(0, 1.2, -.264, .1, .06, .01, rgb('#35e0ff'), 1.6); for (const s of [1, -1]) { g.cyl(s * .1, 1.0, 1.1, -.2, .055, .04, 8, rgb('#5d6d76')); g.cyl(s * .1, .985, 1.0, -.2, .045, .045, 8, rgb('#9ff0ff'), 1.8); }
  } else {
    g.va = 1; g.ball(0, 1.72, -.13, .07, 6, w, 0, 1.4, { uvx: K.hair }); g.ball(0, 1.58, -.16, .05, 6, w, 0, 2, { uvx: K.hair });       // ponytail
    g.va = 2; g.cyl(0, 1.69, 1.82, 0, .19, .115, 10, w, 0, { uvx: K.top });                                                               // bucket hat
    g.va = 3; g.box(0, 1.635, .1, .2, .05, .04, rgb('#0c1418')); g.box(0, 1.65, .122, .16, .015, .005, rgb('#ff8a2a'), 1);               // shades
    g.va = 4; g.ball(0, 1.76, -.02, .15, 8, w, 0, .9, { uvx: K.hair });                                                                   // afro
    g.va = 5; g.cyl(0, 1.71, 1.8, 0, .128, .1, 10, w, 0, { uvx: K.bot }); g.box(0, 1.71, .15, .17, .02, .13, w, 0, { uv: K.bot });        // cap
    g.va = 0;
  }
  more?.(g);
  return g.geo(true);
}
const TOPS = ['#f4f7f8', '#ff6410', '#c9f02e', '#1f9fd0', '#1b242b', '#e2231a', '#b9c7ce', '#ffd400', '#0b63c8', '#f58fb0', '#3b4a35'], BOTS = ['#26323b', '#c3ccd1', '#8a7a5c', '#3d5c86', '#15191d', '#e9eef0', '#5b6b4a'], SKIN = ['#6b432c', '#8a5a3c', '#c58f6b', '#e6b795', '#4c2f20', '#a9714b'];
let shared;
export function crowd(n, { env, beat, seed = 1 }) {
  shared ||= bodyGeo(false); const g = shared.clone(), r = rng(seed * 991), A = new Float32Array(n * 4), T = new Float32Array(n * 3), B = new Float32Array(n * 3), S = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { A.set([r() * 6, 1, 0, r()], i * 4); T.set(rgb(TOPS[r() * TOPS.length | 0]), i * 3); B.set(rgb(BOTS[r() * BOTS.length | 0]), i * 3); S.set(rgb(SKIN[r() * SKIN.length | 0]), i * 3); }
  const ia = new THREE.InstancedBufferAttribute(A, 4); ia.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iA', ia); g.setAttribute('iTop', new THREE.InstancedBufferAttribute(T, 3)); g.setAttribute('iBot', new THREE.InstancedBufferAttribute(B, 3)); g.setAttribute('iSkin', new THREE.InstancedBufferAttribute(S, 3));
  const m = new THREE.InstancedMesh(g, mat({ defs: ['PERSON'], env, uniforms: { uCB: beat || G.uBeat } }), n); m.frustumCulled = false; m.userData.iA = ia; return m;
}
export const heroMat = (env, P) => mat({ defs: ['PERSON', 'AVATAR', 'GLOSS'], env, uniforms: { uP: { value: P } } });
