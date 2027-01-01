// The carriage you ride in. The radio station decides which club it borrows its look and light show from.
import * as THREE from 'three';
import { life, Beams, G, GB, col, mat, rgb, rng, v3 } from './core.js';
import { FONTS, clubSign, screen, wall } from './textures.js';
import { World } from './city.js';
import { CLUBS } from './clubs.js';
import { crowd } from './people.js';
import { DOORS, PANES, leaf, shell } from './train.js';
import { markMat, markQuad } from './goonmark.js';
import { doorWalls, slidingLeaves, tiles } from './doors.js';

const club = id => CLUBS.find(c => c.id === id);
// Three stations have no club of that kind: liquid takes after SUMP, synthwave gets a neon night drive, underground is a slice of CA$H ONLY.
const LOOKS = {
  garage: { ...club('ukg'), rays: 6, sub: 'UK garage' },
  jungle: { ...club('dnb'), rays: 10, sub: 'jungle / drum & bass' },
  trance: { ...club('trance'), rays: 16, sub: 'uplifting trance' },
  techno: { ...club('techno'), rays: 8, sub: 'warehouse techno' },
  house: { ...club('house'), rays: 6, sub: 'filter house' },
  chill: { ...club('chill'), rays: 0, sub: 'chill-out', wall: 'wood', wc: '#b98a5c', floor: ['#7d5a3c'], scr: [1, '#06222e', '#38dcff', '#ff9a5a'] },
  liquid: { name: 'SUMP', sub: 'liquid drum & bass', rays: 16, wall: 'concrete', wc: '#5d6a70', floor: ['#1b2530'], pal: ['#ff2479', '#18caff', '#7a41ff', '#ff2479'], amb: '#222144', fog: '#180829', scr: [4, '#050915', '#ff2479', '#18caff'], dance: [3, 2, 1, 3], ball: 0, sign: ['#031320', '#ff2479', FONTS.F2], trim: '#18caff' },
  synthwave: { name: 'NIGHT DRIVE', sub: 'synthwave', rays: 8, wall: 'panel', wc: '#6a4a86', floor: ['#2a1440'], pal: ['#ff3fa4', '#ff8a3a', '#8a4bff', '#28d7ff'], amb: '#2c1648', fog: '#3a1450', scr: [1, '#170628', '#ff3fa4', '#ffb14a'], dance: [2, 1, 2, 4], ball: 0, sign: ['#1a0830', '#ff8ad0', FONTS.F1], trim: '#ff3fa4' },
  underground: { name: 'CA$H ONLY', sub: 'underground hip hop & bass', rays: 0, wall: 'brick', wc: '#b98f7e', floor: ['#4c4640'], pal: ['#ff2a18', '#ffa64a', '#8a5cff', '#ffa64a'], amb: '#3a2c26', fog: '#1c120d', scr: null, dance: [1, 4, 1, 2], ball: 0, sign: ['#0b0606', '#ff5a2a', FONTS.F2], trim: '#ff5a2a' }
};
const W = 2.15, L = 7.3, H = 3.5; // inside half width, half length and height
const { spots: SPOTS, half: HALF, tall: TALL } = DOORS, HOLES = [...SPOTS.map(z => [z - HALF, z + HALF, 0, TALL]), ...PANES], CLEAR = [-4.4, -.9, .9, 4.4, -3.75, 0, 3.75]; // where dancers do not block a door

const SOFAS = [-4.75, 0, 4.2];

export function buildPartyCar(scene) {
  const root = new THREE.Group(), world = new World(), beat = { value: 0 }; root.visible = false; root.rotation.order = 'YXZ'; scene.add(root);
  world.base = () => 0;
  for (const s of [-1, 1]) world.box(0, s * (L + .5), 2 * W + 2, 1, -1, H + 1);
  const shut = doorWalls(world, { wide: W, long: L, high: H, spots: SPOTS, half: HALF, tall: TALL });
  world.box(0, 0, 2 * W + 2, 2 * L + 2, H, H + 1); world.box(0, 5.7, 2.4, .8, 0, 1.15);
  const env = {
    uCA: { value: col('#222') }, uCF: { value: col('#111') }, uPL: { value: [0, 1, 2, 3].map(() => v3()) }, uAim: { value: [0, 1, 2, 3].map(() => v3()) },
    uPC: { value: [0, 1, 2, 3].map(() => col('#fff')) }, uBall: { value: v3() }, uBallAmt: { value: 0 }, uCP: { value: 0 }, uWet: { value: 1 }, uBeat: beat
  };
  for (const s of [-1, 1]) for (const z of SOFAS) world.seat(s * 1.75, .42, z, -s * Math.PI / 2, .7, { when: () => built.chill?.group.visible });
  const built = {}, beams = new Beams(16), dark = rgb('#12181c'), steel = rgb('#8c9aa2'); beams.mesh.visible = false; scene.add(beams.mesh);
  const inside = m => { m.traverse(q => q.layers.set(1)); return m; }; // left out of the street reflections

  function fit(id) {
    const c = LOOKS[id], g = new THREE.Group(), A = new GB(), N = new GB(), C = new GB(), wc = rgb(c.wc), tc = rgb(c.trim), pal = c.pal.map(rgb), two = THREE.DoubleSide;
    A.metres = 3;
    const runs = [[-L, SPOTS[0] - HALF], [SPOTS[0] + HALF, SPOTS[1] - HALF], [SPOTS[1] + HALF, L]], along = (x, y, w, h, co, glow) => { for (const [a, b] of runs) N.box(x, y, (a + b) / 2, w, h, b - a, co, glow); }; // stops at the doors
    const panel = (z0, z1, y0, y1, s) => A.quad(v3(s * W, y0, z0), v3(s * W, y0, z1), v3(s * W, y1, z1), v3(s * W, y1, z0), v3(-s, 0, 0), [[z0 / 3, y0 / 3], [z1 / 3, y0 / 3], [z1 / 3, y1 / 3], [z0 / 3, y1 / 3]], wc);
    for (const s of [-1, 1]) { // open windows between posts, and two doors
      for (const [a, b, c, d] of tiles(-L, L, 0, H, HOLES)) panel(a, b, c, d, s);
      along(s * (W - .04), 1.02, .1, .06, tc, 1); N.box(s * (W - .05), 3.3, 0, .1, .1, 2 * L, tc, 1.3); along(s * (W - .05), .04, .08, .06, tc, .8);
      N.box(s * .9, 2.9, 0, .05, .05, 2 * L - 1, steel); for (let z = -5; z <= 4; z += 1.5) N.box(s * .9, 2.62, z, .05, .3, .12, tc, .25);
      for (const z of SPOTS) { for (const e of [-1, 1]) N.box(s * 2.2, 0, z + e * (HALF + .04), .2, TALL + .08, .08, [.79, .94, .18], 1.2); N.box(s * 2.2, TALL, z, .2, .08, 2 * HALF, [.79, .94, .18], 1.2); N.box(s * 2.32, -.06, z, .36, .065, 2 * HALF, steel); }
    }
    for (const s of [-1, 1]) A.quad(v3(-W, 0, s * L), v3(W, 0, s * L), v3(W, H, s * L), v3(-W, H, s * L), v3(0, 0, -s), [[0, 0], [1.4, 0], [1.4, H / 3], [0, H / 3]], wc);
    N.quad(v3(-W, H, -L), v3(W, H, -L), v3(W, H, L), v3(-W, H, L), v3(0, -1, 0), undefined, dark); N.flat(0, .005, 0, 2 * W, 2 * L, rgb(c.floor[0]));
    /* booth and speakers at the front */
    N.box(0, 0, 5.7, 2.2, 1.05, .7, dark); N.box(0, .25, 5.33, 2, .5, .03, tc, .7); for (const s of [-1, 1]) { N.cyl(s * .6, 1.05, 1.12, 5.7, .27, .27, 18, dark); N.cyl(s * .6, 1.12, 1.13, 5.7, .1, .1, 10, tc, .8); for (let i = 0; i < 2; i++) { N.box(s * 1.65, i * 1.1, 6.75, .85, 1.05, .8, dark); N.at(s * 1.65, i * 1.1 + .5, 6.33).box(0, -.3, 0, .6, .6, .03, steel).box(0, -.2, .0, .4, .4, .06, dark).home(); } }
    if (c.scr) { const show = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 1.2), c.view = screen(...c.scr, 2.9 / 1.2, beat)); show.position.set(0, 2.72, L - .06); show.rotation.y = Math.PI; g.add(show); }
    { const s = new GB(); s.at(0, 1.75, -L + .05).quad(v3(-1.7, 0, 0), v3(1.7, 0, 0), v3(1.7, .85, 0), v3(-1.7, .85, 0), v3(0, 0, 1), undefined, [1, 1, 1], .7); g.add(s.mesh(mat({ defs: ['MAP'], map: clubSign(c.name, c.sub, ...c.sign), env }))); }
    /* one or two pieces from each room */
    if (id === 'garage' || id === 'house') { C.ball(0, 2.95, -.5, .3, 16, [1, 1, 1]); N.cyl(0, 3.2, H, -.5, .02, .02, 4, steel); }
    if (id === 'house') { const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * W, 10).rotateX(-Math.PI / 2), c.tiles = screen(5, '#101a2a', '#ff4a3a', '#ffd21a', .43, beat)); m.position.set(0, .02, -.6); g.add(m); }
    if (id === 'garage') for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; N.box(Math.sin(a) * .6, 3.15 + (i % 3) * .06, 2.6 + Math.cos(a) * .6, .03, .28, .03, [1, .86, .58], 1.4); }
    if (id === 'jungle') for (const s of [-1, 1]) { N.at(0, 0, 0).box(s * 1.75, 3.1, 0, .22, .22, 2 * L, rgb('#a9b4b8')).box(s * 1.45, 3.2, 0, .12, .12, 2 * L, steel).home(); for (const z of [-4.88, 0, 4.88]) N.box(s * 2, 0, z, .3, H, .3, rgb('#5c3f38')); }
    if (id === 'techno') for (let z = -5; z <= 4; z += 1.5) N.box(0, 3.38, z, 3.6, .07, .07, [1, .12, .1], 1.2);
    if (id === 'trance') for (let i = 0; i < 6; i++) for (let k = 0; k < 18; k++) { const a = k / 17 * Math.PI, z = [-6, -4.3, -.8, .8, 4.3, 5.1][i]; N.at(-Math.cos(a) * 1.95, 1.5 + Math.sin(a) * 1.85, z).box(0, 0, 0, .1, .1, .06, i % 2 ? [.3, 1, .8] : [.5, .5, 1], 1.4).home(); }
    if (id === 'chill') { for (const s of [-1, 1]) for (let i = 0; i < 28; i++) N.ball(s * 1.5, 3.2 - Math.abs(Math.sin(i / 28 * Math.PI * 4)) * .3, -6.6 + i * .42, .045, 6, [1, .82, .55], 1.6); for (const s of [-1, 1]) for (const z of SOFAS) { const l = z > 4 ? 1.1 : 1.9; N.box(s * 1.8, 0, z, .65, .42, l, rgb(s > 0 ? '#ff9a5a' : '#38a5c0')); N.box(s * 2.05, .42, z, .18, .45, l, rgb('#e9e2d0')); } }
    if (id === 'liquid') for (let z = -5.5; z < 5; z += 2.1) for (const s of [-1, 1]) N.box(s * 1.2, 3.42, z, .08, .06, 1.6, pal[z > 0 ? 0 : 1], 1.3);
    if (id === 'synthwave') { for (let i = -4; i <= 4; i++) N.box(i * .5, .012, 0, .03, .01, 2 * L, tc, .9); for (let z = -7; z < 7; z += .75) N.box(0, .012, z, 2 * W, .01, .03, tc, .9); }
    if (id === 'underground') { // bulbs under green shades, a wall of boomboxes at the back, paint wherever there is wall
      const M = new GB(), box = rng(77), iron = rgb('#3a3f43'), blood = rgb('#6e1a16'), black = rgb('#101112'); markQuad(M, 0, 2.55, L - .05, Math.PI, 1.75, 1.75, 'bright', 1.1, .5);
      for (const s of [-1, 1]) { for (const z of [-5.1, -3.8, 0, 3.8, 5.1]) { N.box(s * 2.06, 0, z, .16, H, .22, iron); N.box(s * 2.02, 1.02, z, .1, .05, .3, blood); } markQuad(M, s * 2.08, .56, -4.45, -s * Math.PI / 2, 1, .41, 'tag', 1, .2); markQuad(M, s * 2.08, .55, .66, -s * Math.PI / 2, .72, .72, 'logo', 1, .2); markQuad(M, s * 2.08, .55, -.66, -s * Math.PI / 2, 1, .5, 'masks', 1, .2); markQuad(M, s * 1.72, 2.62, L - .05, Math.PI, .62, .82, 'poster', 1, .2); }
      for (let z = -5.4; z < 5; z += 1.8) { N.box(0, 3.1, z, .02, H - 3.1, .02, black); N.at(0, 2.86, z).lathe([[.3, 0], [.1, .17], [.04, .26]], 16, rgb('#2f4438')).home(); N.at(0, 2.86, z).lathe([[.28, .01], [.08, .14]], 16, [1, .78, .48], 1.15).home(); }
      for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { const x = -1.5 + i, y = .02 + j * .56, co = rgb(['#26282b', '#8f9498', '#9c1f18', '#b6b2a6', '#2d3f55'][box() * 5 | 0]); N.box(x, y, -L + .2, .94, .5, .34, co); for (const e of [-1, 1]) N.at(x + e * .3, y + .23, -L + .38).ball(0, 0, -.1, .15, 10, black).ball(0, 0, -.02, .06, 8, steel).home(); N.box(x, y + .1, -L + .375, .2, .14, .02, black); N.box(x, y + .33, -L + .378, .26, .035, .02, box() < .5 ? [1, .65, .3] : [.5, 1, .6], .8); }
      for (let i = 0; i < 4; i++) N.box(-.78 + i * .52, .02, 5.3, .49, .42, .12, rgb(['#a4301f', '#2d5f8c', '#c9932a', '#3f6b46'][i])); for (const [a, w, co] of [[1.34, .1, rgb('#c9bfa8')], [1.06, .05, blood]]) for (let i = 0; i < 40; i++) { const u = i / 40 * Math.PI * 2; N.at(Math.sin(u) * a, .012, Math.cos(u) * a, u).box(0, 0, 0, a * .16, .008, w, co).home(); }
      for (const s of [-1, 1]) N.box(s * 1.35, 3.3, 0, .025, .025, 12, black); for (let k = 0; k < 6; k++) { const s = k % 2 ? 1 : -1, z = -4.6 + k * 1.75, y = 2.92 - (k % 3) * .08; N.box(s * 1.35, y + .1, z, .012, 3.3 - y - .1, .012, rgb('#c9bfa8')); for (const e of [-.06, .06]) { const co = rgb(['#f2efe6', '#c4231a', '#d9a43a'][k % 3]); N.box(s * 1.35 + e, y - .06, z + e, .1, .09, .26, co); N.box(s * 1.35 + e, y - .09, z + e, .11, .035, .28, [.8, .8, .8]); } }
      g.add(M.mesh(markMat({ env })));
    }
    g.add(A.mesh(mat({ defs: ['MAP'], map: wall(c.wall), env, side: two })), N.mesh(mat({ env, side: two }))); if (C.p.length) g.add(C.mesh(mat({ defs: ['CHROME'], env })));
    /* dancers keep to the sides, with the DJ behind the decks */
    const r = rng(id.length * 31 + id.charCodeAt(0)), n = 15, people = crowd(n, { env, beat, seed: 60 + id.charCodeAt(1), style: { garage: 'ukg', jungle: 'dnb', liquid: 'rave', synthwave: 'synth', underground: 'hiphop' }[id] || id }), o = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const dj = !i, s = i % 2 ? 1 : -1, sit = id === 'chill' && !dj;
      o.position.set(dj ? 0 : s * (sit ? .95 + r() * .25 : 1.25 + r() * .45), 0, dj ? 6.35 : CLEAR[(i - 1 >> 1) % 7] + (r() - .5) * .25); o.rotation.y = dj ? Math.PI : (r() - .5) * 1.6; o.scale.setScalar(.92 + r() * .12); o.updateMatrix();
      people.setMatrixAt(i, o.matrix); people.userData.iA.setY(i, dj ? 5 : c.dance[r() * 4 | 0]);
    }
    c.home = people.instanceMatrix.array.slice(); if (id === 'underground') people.instanceMatrix.array.fill(0, 0, 12); // their DJ is one of the Goons, see js/takeover.js
    c.folk = people; g.add(people); c.group = inside(g); c.pc = c.pal.map(col); c.amb0 = col(c.amb); c.fog0 = col(c.fog); root.add(g);
    return c;
  }

  // The outside, drawn only for this carriage: walls you see through from within, and leaves that slide between the two skins.
  const paint = mat({ defs: ['GLOSS'] }), out = shell(true).mesh(paint), leaves = slidingLeaves(root, [-1, 1], (s, way) => { const g = new GB(); for (const z of SPOTS) leaf(g, s * 2.225, z + way * HALF / 2, rgb('#aebbc2'), .05); return g; }, HALF - .04);
  root.add(out); const skin = m => { for (const q of [out, ...leaves.list]) q.material = m || paint; }; skin();

  let ready = false, loading = 0, empty = ''; const org = v3(), dir = v3(), tone = col('#fff'), white = col('#fff');
  return {
    world, env, root, name: id => 'Party car / ' + LOOKS[id].name,
    look: id => id === 'hard' ? 'techno' : LOOKS[id] ? id : 'garage',
    // Build every look at once, behind the fade of the first boarding, so that a change of station never has to wait.
    warm(rd, cam, scene) {
      if (ready) return; ready = true; for (const id in LOOKS) (built[id] ||= fit(id)).group.visible = true;
      rd.compile(root, cam, scene);
      root.traverse(o => { for (const u of Object.values(o.material?.uniforms || {})) if (u.value?.isTexture && u.value.image && !u.value.isRenderTargetTexture) rd.initTexture(u.value); });
    },
    // The same, a piece at a time, for someone who walks up to a platform. True once id can be shown.
    prepare(id, rd, cam, scene, dt) {
      const c = built[id] ||= fit(id); if (ready || c.ready) { if (!ready && (loading += dt) > .5) { loading = 0; const next = Object.keys(LOOKS).find(k => !built[k]?.ready); if (next) this.prepare(next, rd, cam, scene, 0); else ready = true; } return true; }
      if (!c.asked) { c.asked = true; c.group.visible = true; root.traverse(o => { for (const u of Object.values(o.material?.uniforms || {})) if (u.value?.isTexture && u.value.image && !u.value.isRenderTargetTexture && !u.value.sent) { u.value.sent = true; rd.initTexture(u.value); } }); rd.compileAsync(root, cam, scene).then(() => { c.ready = true; }); c.group.visible = false; }
      return false;
    },
    attach(to, m) { if (root.parent !== to) to.add(root, beams.mesh); skin(m); },
    doors(side, open) { shut(side, open); leaves.set(side, open); },
    part(side, open) { leaves.set(side, open); }, // only for the eye: nobody can walk out
    // Takes some of the dancers away, or 'all' of them, because js/takeover.js has them now. Without a list everybody is back.
    clear(id, list = []) { const c = built[id] ||= fit(id), m = c.folk.instanceMatrix.array; empty = list === 'all' ? id : ''; m.set(c.home); for (const i of [...(id === 'underground' ? [0] : []), ...(empty ? [] : list)]) m.fill(0, i * 16, i * 16 + 12); },
    hide() { root.visible = beams.mesh.visible = false; },
    // Call with the carriage's position and heading for this frame.
    show(id, at, b, sec, calm, extra = 0) {
      const c = built[id] ||= fit(id); root.visible = beams.mesh.visible = true;
      for (const k in built) built[k].group.visible = k === id;
      c.folk.count = life.people < .05 || empty === id ? 0 : 15; // no one rides over the empty city
      root.position.set(at.x, at.y, at.z); root.rotation.y = at.a; root.updateMatrixWorld(true);
      const f = b % 1, bar = Math.floor(b / 4), drums = sec.includes('d') ? 1 : 0, pulse = Math.exp(-f * 5) * drums * (calm ? .35 : 1), hard = id === 'techno', easy = id === 'chill', deep = id === 'underground';
      beat.value = b % 4096; env.uCP.value = pulse;
      for (let i = 0; i < 4; i++) {
        env.uPL.value[i].set(i % 2 ? 1 : -1, 3.1, -4.8 + i * 3.1).applyMatrix4(root.matrixWorld);
        const on = calm ? .6 : hard ? (i === bar % 4 ? 1 : .2) : .4 + .6 * (.5 + .5 * Math.sin(b * Math.PI / 2 + i * 1.57));
        env.uPC.value[i].copy(c.pc[(i + bar) % 4]).multiplyScalar(easy ? .5 : deep ? (i % 2 ? 1.05 : .6 + .3 * Math.sin(b * Math.PI / 16 + i)) + .1 * pulse : on * (.45 + .55 * pulse));
      }
      env.uCA.value.copy(c.amb0).multiplyScalar(easy ? .9 : deep ? 1.05 + pulse * .06 : .75 + pulse * .15); env.uCF.value.copy(c.fog0).multiplyScalar(.6 + .3 * pulse);
      env.uBall.value.set(0, 2.95, -.5).applyMatrix4(root.matrixWorld); env.uBallAmt.value = c.ball ? .5 : 0;
      if (c.view) c.view.uniforms.uAmt.value = .5 + .14 * pulse; if (c.tiles) c.tiles.uniforms.uAmt.value = .4 + .15 * drums;
      // Rays fan down the carriage from above the booth.
      for (let i = 0; i < 16; i++) {
        const side = i % 2 ? 1 : -1, lane = ((i >> 1) + .5) / Math.max(1, c.rays / 2) * 2 - 1, m = (b + extra) * (calm ? .15 : .39);
        org.set(side * 1.7, 3.25, 5.2).applyMatrix4(root.matrixWorld);
        dir.set(-side * .14 + lane * .13 + .07 * Math.sin(m), -.13 + .1 * Math.sin(m * .7 + lane * 2 + side), -1).normalize().transformDirection(root.matrixWorld);
        const gate = calm ? .35 : hard ? ((i + Math.floor(b)) % 3 ? .15 : 1) : .45 + .55 * pulse;
        tone.copy(c.pc[(i + bar) % 4]); if (hard && !calm && bar % 8 === 7) tone.lerp(white, pulse);
        beams.set(i, org, dir, 12, .022, .05, tone, i < c.rays ? gate : 0);
      }
      beams.done();
    }
  };
}
