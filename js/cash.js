// CA$H ONLY: the club of the Goons, on the lowest street of the Warren. A brick cellar where the Underground station comes from: two turntables on
// crates, a ring on the floor with somebody dancing in the middle of it, boomboxes to the ceiling and a till that never gives change.
// Room coordinates: x right, z away from the door, y up from the floor. The door is on the street side (-z), the DJ at the far end (+z).
import * as THREE from 'three';
import { G, GB, circPts, col, glows, mat, rgb, rng, v3 } from './core.js';
import { FONTS, cv, tex, wall } from './textures.js';
import { crowd } from './people.js';
import { smoke } from './den.js';
import { markMat, markQuad, paintMark } from './goonmark.js';

const H = 5.6, I = 11.5, AMBER = '#ffa64a', RED = '#ff2a18', VIOLET = '#8a5cff', W1 = [1, 1, 1];
const black = rgb('#101112'), dark = rgb('#23262a'), steel = rgb('#868d92'), iron = rgb('#3a3f43'), wood = rgb('#7a5434'), pale = rgb('#c9bfa8'), brick = rgb('#b98f7e'), conc = rgb('#8a8880'), oxblood = rgb('#6e1a16');

// One picture for all that is painted: the sign, chain-link, banknotes, a price list and flyers.
function art() {
  const [c, x] = cv(1024, 512), r = rng(1988); x.clearRect(0, 0, 1024, 512); x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = '#0b0606'; x.fillRect(0, 0, 1024, 256); x.lineJoin = 'round'; x.font = `900 150px ${FONTS.F2}`; x.shadowColor = '#ff3a1c'; x.shadowBlur = 30; x.strokeStyle = '#ff3a1c'; x.lineWidth = 8; x.strokeText('CA$H', 400, 104, 520); x.shadowBlur = 6; x.strokeStyle = '#ffe2d2'; x.lineWidth = 3; x.strokeText('CA$H', 400, 104, 520);
  x.font = `italic 900 78px ${FONTS.F2}`; x.shadowColor = x.fillStyle = '#ffb04a'; x.shadowBlur = 20; x.fillText('ONLY', 560, 206, 330); x.shadowBlur = 0; paintMark(x, 770, 14, 228, 228);
  x.strokeStyle = '#9aa1a4'; x.lineWidth = 3.4; for (let i = -9; i < 9; i++) { x.save(); x.beginPath(); x.rect(0, 256, 256, 256); x.clip(); for (const s of [1, -1]) { x.beginPath(); x.moveTo(128 + i * 32 - 128 * s, 256); x.lineTo(128 + i * 32 + 128 * s, 512); x.stroke(); } x.restore(); }
  for (let i = 0; i < 42; i++) { x.save(); x.beginPath(); x.rect(256, 256, 256, 256); x.clip(); x.translate(270 + (i % 6) * 45, 274 + (i / 6 | 0) * 36); x.rotate((r() - .5) * .5); x.fillStyle = ['#8fa27c', '#7f9370', '#a3ad8a'][i % 3]; x.fillRect(-27, -12, 54, 25); x.strokeStyle = '#3f5238'; x.lineWidth = 1.5; x.strokeRect(-24, -9, 48, 19); x.fillStyle = '#3f5238'; x.beginPath(); x.ellipse(0, 0, 6, 8, 0, 0, 7); x.fill(); x.restore(); }
  x.fillStyle = '#131211'; x.fillRect(512, 256, 256, 256); x.fillStyle = '#e9e2cf'; x.font = `900 32px ${FONTS.F2}`; x.fillText('NO CREDIT', 640, 292, 230); x.textAlign = 'left'; x.font = `700 24px ${FONTS.F4}`; [['BEER', '2'], ['RUM', '4'], ['SODA', '1'], ['NOODLES', '3'], ['ASKING', '50']].forEach(([a, b], i) => { x.fillText(a, 540, 342 + i * 34); x.fillText('$' + b, 696, 342 + i * 34); });
  for (let i = 0; i < 8; i++) { x.save(); x.translate(802 + (i % 4) * 63, 316 + (i >> 2) * 124); x.rotate((r() - .5) * .16); x.fillStyle = ['#e9e2cf', '#0d0c0d', '#a5180f', '#c9a23a'][(i * 3) % 4]; x.fillRect(-29, -52, 58, 104); x.fillStyle = i * 3 % 4 === 1 ? '#c9180f' : '#141213'; x.textAlign = 'center'; x.font = `900 22px ${FONTS.F2}`; x.fillText(['BATTLE', 'CYPHER', 'TAPES', 'WAX'][i % 4], 0, -28, 52); for (let j = 0; j < 4; j++) x.fillRect(-22, -4 + j * 11, 24 + r() * 20, 4); x.restore(); }
  return tex(c);
}
const UV = (x, y, w, h) => { const a = (x + 1) / 1024, b = 1 - (y + h - 1) / 512, c = (x + w - 1) / 1024, d = 1 - (y + 1) / 512; return [[a, b], [c, b], [c, d], [a, d]]; };
const SIGN = UV(0, 0, 1024, 256), LINK = UV(0, 256, 256, 256), NOTES = UV(256, 256, 256, 256), LIST = UV(512, 256, 256, 256), FLYERS = UV(768, 256, 256, 256);

// site: from js/lower.js. x, y, z the middle of the floor, dx: where the door is, gap and high: how wide and how high, out: how far the street wall is from the middle.
export function planCash(site) {
  const { x, y, z, dx, out } = site; let room = null;
  const inside = p => p.y > y - 1 && p.y < y + H && (Math.abs(p.x - x) < I && Math.abs(p.z - z) < I + .4 || Math.abs(p.x - x - dx) < 2 && p.z > z - out + .1 && p.z < z - I);
  return {
    id: 'cash', deep: true, name: 'CA$H ONLY', trim: '#ff5a2a', what: 'Underground hip hop and bass, at the bottom of the Warren', x, z, rot: 2, span: 12, door: v3(x + dx, y + 1.6, z - out), spawn: v3(x + dx, y + .05, z - out - 2), djSpot: v3(x, y + .5, z + 9.8), inside,
    breach(p, r) { G.uClubBreach.value.set(p?.x ?? x, p?.y ?? y, z - 13.75, r); },
    get env() { return room?.env; }, get beat() { return room?.beat; }, get folk() { return room?.folk; }, build(scene, world) { room ||= build(scene, world, site); }, update(...a) { room?.update(...a); }
  };
}

function build(scene, world, { x: SX, y: SY, z: SZ, dx, gap, high, out }) {
  const root = new THREE.Group(), r = rng(1991), beat = { value: 0 }; root.position.set(SX, SY, SZ); scene.add(root);
  const at = (x, y, z) => v3(SX + x, SY + y, SZ + z), hit = (x, z, w, d, y0, y1, b) => world.box(SX + x, SZ + z, w, d, SY + y0, SY + y1, b);
  const env = {
    uCA: { value: col('#241b18') }, uCF: { value: col('#160f0c') }, uBeat: beat, uBall: { value: at(0, 5, 0) }, uBallAmt: { value: 0 }, uCP: { value: 0 },
    uPL: { value: [at(-7, 4.6, 2), at(7, 4.6, 2), at(0, 5, -1), at(dx, 3.4, -8.5)] }, uPC: { value: [RED, VIOLET, AMBER, AMBER].map(col) }, uAim: { value: [v3(), v3(), v3(0, -1, 0), v3()] }
  };
  /* ---- shell ---- */
  const N = new GB(), B = new GB(), C = new GB(), P = new GB(), F = new GB(), M = new GB(), bulbs = [], half = gap / 2, mid = -(I + out) / 2, X0 = dx - 1.9, X1 = dx + 1.9, low = 2.95;
  const face = (g, a, b, y0, y1, n, c, k = 3) => { const l = a.distanceTo(b) / k; g.quad(a.clone().setY(y0), b.clone().setY(y0), b.clone().setY(y1), a.clone().setY(y1), n, [[0, y0 / k], [l, y0 / k], [l, y1 / k], [0, y1 / k]], c); };
  const side = (a, b, n) => { face(B, a, b, 0, H, n, brick); const m = a.clone().add(b).multiplyScalar(.5).addScaledVector(n, .02), w = Math.abs(b.x - a.x) + .04, d = Math.abs(b.z - a.z) + .04; N.box(m.x, 0, m.z, w, .9, d, black); N.box(m.x, .9, m.z, w, .06, d, oxblood); };
  side(v3(-I, 0, I), v3(I, 0, I), v3(0, 0, -1)); side(v3(-I, 0, -I), v3(-I, 0, I), v3(1, 0, 0)); side(v3(I, 0, I), v3(I, 0, -I), v3(-1, 0, 0)); side(v3(-I, 0, -I), v3(X0, 0, -I), v3(0, 0, 1)); side(v3(X1, 0, -I), v3(I, 0, -I), v3(0, 0, 1)); face(B, v3(X0, 0, -I), v3(X1, 0, -I), low, H, v3(0, 0, 1), brick);
  C.quad(v3(-I, H, -I), v3(I, H, -I), v3(I, H, I), v3(-I, H, I), v3(0, -1, 0), [[0, 0], [6, 0], [6, 6], [0, 6]], rgb('#4a4845')); F.flat(0, .02, 0, 23, 23, rgb('#6b665e')); F.flat(dx, .02, mid, 3.8, out - I, rgb('#5a564f'));
  for (const [X, n] of [[X0, 1], [X1, -1]]) face(B, v3(X, 0, -out + .16), v3(X, 0, -I), 0, low, v3(n, 0, 0), brick); C.quad(v3(X0, low, -out), v3(X1, low, -out), v3(X1, low, -I), v3(X0, low, -I), v3(0, -1, 0), undefined, conc);
  hit(0, 11.75, 24, .5, 0, H); hit(-11.75, 0, .5, 24, 0, H); hit(11.75, 0, .5, 24, 0, H); hit((X0 - 12) / 2, -11.75, X0 + 12, .5, 0, H); hit((X1 + 12) / 2, -11.75, 12 - X1, .5, 0, H); hit(dx, -11.75, X1 - X0, .5, low, H, { e: 1, w: 1, s: 1, n: 1 }); hit(0, 0, 23, 23, H, H + .4, { e: 1, w: 1, s: 1, n: 1 });
  for (const s of [-1, 1]) hit(dx + s * 1.95, mid, .1, out - I, 0, low);
  /* ---- the front: a steel frame in the street wall, a sign you can see from the end of the street ---- */
  const O = new GB(), S = new GB(), R = -out; for (const s of [-1, 1]) { const w = 2 - half; O.box(dx + s * (half + w / 2), 0, R + .06, w, 3, .2, rgb('#1c1a1a')); O.box(dx + s * half, 0, R - .02, .12, high, .3, steel); hit(dx + s * (half + w / 2), R + .06, w, .24, 0, 3); }
  O.box(dx, high, R + .06, gap, 3 - high, .2, rgb('#1c1a1a')); O.box(dx, high - .1, R - .02, gap + .12, .12, .3, steel); hit(dx, R + .06, gap, .24, high, 3, { e: 1, w: 1, s: 1, n: 1 });
  S.quad(v3(dx - 2.5, 3.1, R - .16), v3(dx + 2.5, 3.1, R - .16), v3(dx + 2.5, 4.35, R - .16), v3(dx - 2.5, 4.35, R - .16), v3(0, 0, -1), [SIGN[1], SIGN[0], SIGN[3], SIGN[2]], W1, 1); O.box(dx, 3.04, R - .07, 5.1, 1.37, .14, black);
  for (const f of [0, 1]) S.at(dx + 2.3, 0, R - .75, Math.PI / 2 + f * Math.PI).quad(v3(-.7, 4.5, .04), v3(.7, 4.5, .04), v3(.7, 5.9, .04), v3(-.7, 5.9, .04), v3(0, 0, 1), UV(768, 12, 232, 232), W1, .9).home(); O.box(dx + 2.3, 4.46, R - .75, .07, 1.48, 1.46, black); // sticks out over the street
  for (const s of [-1, 1]) { O.box(dx + s * (half + .32), 1.95, R - .1, .16, .3, .14, dark); O.box(dx + s * (half + .32), 2, R - .18, .1, .18, .04, [1, .5, .22], 1.6); }
  for (const s of [-1, 1]) { for (const e of [.55, 1.75]) O.cyl(dx + s * (half + .3), 0, .95, R - e, .035, .035, 6, steel); for (const h of [.93, .55]) O.box(dx + s * (half + .3), h, R - 1.15, .05, .04, 1.2, oxblood); hit(dx + s * (half + .3), R - 1.15, .1, 1.3, 0, 1); } // the queue that nobody stands in
  /* ---- pillars, beams, pipes and lamps ---- */
  for (const X of [-6.6, 6.6]) for (const Z of [-5.6, 4.4]) { B.metres = 3; B.box(X, 0, Z, .8, H, .8, brick); hit(X, Z, .8, .8, 0, H); N.box(X, 0, Z, .88, .5, .88, black); N.box(X, 2.9, Z, .86, .05, .86, X < 0 ? rgb(RED) : rgb(VIOLET), .9); }
  for (const Z of [-8.6, -3.4, 1.8, 7]) { N.box(0, H - .42, Z, 23, .4, .22, iron); N.box(0, H - .46, Z, 23, .05, .4, iron); }
  const run = (y, x, q, c) => { N.mtx(new THREE.Matrix4().makeRotationX(Math.PI / 2).premultiply(new THREE.Matrix4().makeTranslation(x, y, 0))); N.cyl(0, -11.4, 11.4, 0, q, q, 9, c); N.home(); }; run(4.7, -10.9, .2, rgb('#7a3a26')); run(4.95, -10.5, .08, steel); run(4.8, 10.8, .26, steel); run(4.3, 11.1, .1, rgb('#7a3a26'));
  const lampAt = (X, Z, y, c = AMBER, k = 1.3) => { N.box(X, y + .3, Z, .02, H - y - .3, .02, black); N.at(X, y, Z).lathe([[.42, 0], [.14, .24], [.05, .34]], 18, rgb('#2f4438')).home(); N.at(X, y, Z).lathe([[.4, .012], [.1, .2]], 18, [1, .78, .48], 1.1).home(); bulbs.push([X, y, Z, c, k]); };
  for (const [X, Z] of [[-3.2, -3.6], [3.2, -3.6], [-3.2, 1.8], [3.2, 1.8]]) lampAt(X, Z, 3.7); for (const Z of [-6, -3, 0]) lampAt(9.2, Z, 2.9, '#ffbf70', 1.1); lampAt(-9.3, -5.2, 2.9, '#ff7a50', 1); lampAt(-9.3, 3.4, 2.9, '#ff7a50', 1); N.ball(dx, 2.72, mid, .09, 9, [1, .5, .24], 1.5); bulbs.push([dx, 2.7, mid, '#ff7a3c', 1.4]);
  for (let k = 0; k < 8; k++) { // pairs of trainers thrown over a cable
    const Z = -7 + k * 2, X = k % 2 ? 4.9 : -4.9, y = 4.35 - (k % 3) * .22; if (!k) for (const s of [-4.9, 4.9]) N.box(s, 4.82, 0, .025, .025, 22, black); N.box(X, y + .1, Z, .012, 4.82 - y - .1, .012, pale); for (const s of [-.07, .07]) { const c = rgb(['#f2efe6', '#c4231a', '#1c1d20', '#d9a43a'][k % 4]); N.box(X + s, y - .06, Z + s, .1, .09, .27, c); N.box(X + s, y - .09, Z + s, .11, .035, .29, W1.map(() => .8)); N.box(X + s, y + .02, Z + s - .07, .09, .1, .12, c); }
  }
  /* ---- the DJ: two turntables on crates, a wall of paint behind ---- */
  N.box(0, 0, 9.8, 8, .4, 3.3, dark); hit(0, 9.8, 8, 3.3, 0, .4); N.box(0, .35, 8.13, 8, .05, .03, rgb(RED), 1.2);
  for (let i = 0; i < 7; i++) for (let j = 0; j < 2; j++) N.box(-1.55 + i * .52, .4 + j * .42, 8.95, .48, .4, .55, rgb(['#a4301f', '#2d5f8c', '#c9932a', '#3f6b46'][(i * 3 + j) % 4])); N.box(0, 1.24, 8.95, 3.9, .06, .8, wood); hit(0, 8.95, 3.9, .8, .4, 1.4);
  for (const s of [-1, 1]) { N.box(s * 1.05, 1.3, 8.95, .72, .1, .56, rgb('#b9bec2')); N.cyl(s * 1.05 - .06, 1.4, 1.425, 8.95, .235, .235, 26, black); N.cyl(s * 1.05 - .06, 1.425, 1.43, 8.95, .08, .08, 16, rgb(s < 0 ? '#c4231a' : '#e9e2cf')); N.box(s * 1.05 + .27, 1.42, 8.9, .03, .03, .3, steel); } N.box(0, 1.3, 8.95, .5, .13, .5, black); for (let i = 0; i < 8; i++) N.box(-.17 + i * .05, 1.43, 8.82 + (i % 3) * .1, .025, .02, .025, rgb(i % 2 ? AMBER : RED), 1.4);
  markQuad(M, 0, 3.05, 11.42, Math.PI, 4.6, 4.6, 'bright', 1.1, .55); P.quad(v3(9.6, 3.4, 11.4), v3(4.3, 3.4, 11.4), v3(4.3, 4.75, 11.4), v3(9.6, 4.75, 11.4), v3(0, 0, -1), SIGN, W1, .95);
  const cones = [], stack = (x, z, ry, list) => { let y = 0; for (const [w, h, d, c, q] of list) { N.at(x, 0, z, ry).box(0, y, 0, w, h, d, rgb(c)).box(0, y + .04, d / 2 + .01, w - .08, h - .08, .02, black).home(); for (const [ox, oy, rad] of q) { const o = v3(ox, y + h / 2 + oy, d / 2 + .03).applyAxisAngle(v3(0, 1, 0), ry); cones.push([x + o.x, o.y, z + o.z, ry, rad]); } y += h + .01; } hit(x, z, 1.5, 1.2, 0, y); };
  for (const s of [-1, 1]) { stack(s * 5.4, 10.1, Math.PI + s * .18, [[1.5, 1.4, 1, '#1c1b1b', [[0, 0, .58]]], [1.5, 1.4, 1, '#251f1c', [[0, 0, .58]]], [1.2, .7, .8, '#191a1c', [[-.28, 0, .23], [.28, 0, .23]]]]); stack(s * 10.4, -9.9, s > 0 ? -.7 : .7, [[1.3, 1.3, 1, '#1c1b1b', [[0, 0, .52]]], [1.1, .8, .8, '#251f1c', [[0, 0, .3]]]]); }
  /* ---- the ring on the floor, where they take turns ---- */
  const Q = new GB(), RX = 0, RZ = -.6, rad = 3; for (const [a, b, c] of [[rad, rad + .13, pale], [rad - .4, rad - .34, oxblood]]) { const p = circPts(RX, RZ, a, 48), q = circPts(RX, RZ, b, 48); p.forEach((u, i) => { const j = (i + 1) % 48; Q.quad(v3(u[0], .032, u[1]), v3(p[j][0], .032, p[j][1]), v3(q[j][0], .032, q[j][1]), v3(q[i][0], .032, q[i][1]), v3(0, 1, 0), undefined, c); }); }
  { const m = new THREE.Matrix4().makeRotationX(-Math.PI / 2).premultiply(new THREE.Matrix4().makeRotationY(Math.PI)).premultiply(new THREE.Matrix4().makeTranslation(RX, .034, RZ)), g = new GB(); markQuad(g, 0, 0, 0, 0, 4, 4, 'logo', .8); const base = M.p.length / 3; for (let i = 0; i < g.p.length; i += 3) { const p = v3(g.p[i], g.p[i + 1], g.p[i + 2]).applyMatrix4(m); M.vert(p, v3(0, 1, 0), [g.u[i / 3 * 2], g.u[i / 3 * 2 + 1]], [.8, .8, .8], 0); } M.i.push(...g.i.map(i => i + base)); }
  /* ---- the bar on the right: planks on beer crates, a till, a wall of banknotes ---- */
  for (let i = 0; i < 10; i++) for (let j = 0; j < 3; j++) N.box(8.4, j * .34, -5.9 + i * .66, .5, .32, .62, rgb(['#a4301f', '#c9932a', '#3f6b46', '#2d5f8c'][(i * 3 + j) % 4])); N.box(8.4, 1.03, -2.95, .85, .07, 6.9, wood); hit(8.4, -2.95, .85, 6.9, 0, 1.1); P.quad(v3(I - .03, 1.3, -6), v3(I - .03, 1.3, .2), v3(I - .03, 3.6, .2), v3(I - .03, 3.6, -6), v3(-1, 0, 0), NOTES, W1, .2);
  N.box(8.4, 1.1, -5.2, .46, .24, .42, rgb('#8e8262')); N.at(8.36, 1.34, -5.2).box(0, 0, 0, .3, .2, .36, rgb('#a3966f')).home(); N.box(8.2, 1.42, -5.2, .02, .09, .22, [.4, 1, .5], .8); for (const Z of [-4.4, -2.4, -.4]) { N.box(11.05, 0, Z, .75, 1.15, 1.3, dark); N.box(10.66, .1, Z, .02, .95, 1.16, [1, .74, .42], .5); for (let j = 0; j < 2; j++) for (let i = 0; i < 6; i++) N.box(10.64, .18 + j * .46, Z - .45 + i * .18, .03, .3, .08, rgb(['#3f6b46', '#7a4a1c', '#e9e2cf', '#a4301f'][(i + j) % 4]), .25); } hit(11.05, -2.4, .75, 5.4, 0, 1.15);
  for (let i = 0; i < 9; i++) N.cyl(8.4 + (r() - .5) * .4, 1.1, 1.3 + r() * .1, -4.3 + i * .58, .035, .04, 7, rgb(['#3f6b46', '#7a4a1c', '#d9d3c2'][i % 3])); P.quad(v3(I - .04, 1.5, 1.2), v3(I - .04, 1.5, 3.1), v3(I - .04, 3.3, 3.1), v3(I - .04, 3.3, 1.2), v3(-1, 0, 0), [LIST[1], LIST[0], LIST[3], LIST[2]].map((_, i) => LIST[i]), W1, .3);
  for (const Z of [-5, -3.6, -2.2, -.8]) { N.cyl(7.35, 0, .7, Z, .04, .2, 8, iron); N.cyl(7.35, .7, .78, Z, .21, .21, 14, oxblood); world.cyl(SX + 7.35, SZ + Z, .22, SY, SY + .78); }
  /* ---- the left: old leather, and boomboxes up to the roof behind chain-link ---- */
  for (const Z of [-6.4, -2.2]) { N.box(-10.6, 0, Z, 1.1, .42, 3.2, oxblood); N.box(-11.05, .4, Z, .35, .55, 3.2, oxblood); for (const e of [-1, 1]) N.box(-10.6, .4, Z + e * 1.48, 1.1, .26, .28, oxblood); hit(-10.6, Z, 1.1, 3.2, 0, .45); N.box(-9.1, 0, Z, .7, .34, 1.1, wood); hit(-9.1, Z, .7, 1.1, 0, .36); N.cyl(-9.1, .34, .52, Z + .2, .04, .04, 8, rgb('#7a4a1c')); }
  for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) { // each with two speakers, a tape deck and a handle
    const Z = 1.6 + i * 1.12 + (r() - .5) * .08, y = j * .62, c = rgb(['#26282b', '#8f9498', '#3a2f2a', '#9c1f18', '#b6b2a6', '#2d3f55'][r() * 6 | 0]), X = -10.95; if (y > 4) continue; N.box(X, y, Z, .42, .5 + r() * .06, 1.04, c); for (const s of [-1, 1]) cones.push([X + .235, y + .24, Z + s * .33, Math.PI / 2, .16]); N.box(X + .215, y + .12, Z, .02, .14, .24, black); N.box(X + .222, y + .34, Z, .02, .035, .3, rgb(r() < .5 ? AMBER : '#7dff9a'), r() < .6 ? .9 : .15); for (let q = 0; q < 4; q++) N.box(X + .222, y + .41, Z - .12 + q * .08, .02, .03, .04, steel);
  } hit(-10.95, 4.4, .5, 6.8, 0, 4.3);
  for (let i = 0; i < 4; i++) { const Z = 1.05 + i * 1.75; P.quad(v3(-10.05, .1, Z), v3(-10.05, .1, Z + 1.75), v3(-10.05, 1.85, Z + 1.75), v3(-10.05, 1.85, Z), v3(1, 0, 0), LINK, W1, .05); P.quad(v3(-10.05, 1.85, Z), v3(-10.05, 1.85, Z + 1.75), v3(-10.05, 3.6, Z + 1.75), v3(-10.05, 3.6, Z), v3(1, 0, 0), LINK, W1, .05); N.cyl(-10.05, 0, 3.64, Z, .035, .035, 7, steel); } N.cyl(-10.05, 0, 3.64, 8.05, .035, .035, 7, steel); N.box(-10.05, 3.6, 4.55, .06, .06, 7, steel); hit(-10.05, 4.55, .1, 7, 0, 3.6);
  /* ---- paint and paper ---- */
  markQuad(M, -I + .03, 2.9, -4.3, Math.PI / 2, 2.6, 2.6, 'logo', .95, .12); markQuad(M, I - .03, 2.7, 6.4, -Math.PI / 2, 3.4, 1.7, 'masks', 1, .14); markQuad(M, 7.2, 2.5, -I + .03, 0, 4.2, 1.74, 'tag', 1, .14); markQuad(M, -7.8, 2.4, -I + .03, 0, 1.3, 1.74, 'poster', 1, .16); markQuad(M, -6.3, 2.4, -I + .03, 0, 1.3, 1.74, 'poster', 1, .16); markQuad(M, X0 + .03, 1.7, mid - .2, Math.PI / 2, 1.9, 1.9, 'logo', .95, .16); markQuad(M, X1 - .03, 1.7, mid - .2, -Math.PI / 2, 2.6, 1.3, 'masks', .95, .16);
  P.quad(v3(2, 1.1, -I + .03), v3(4.4, 1.1, -I + .03), v3(4.4, 3.5, -I + .03), v3(2, 3.5, -I + .03), v3(0, 0, 1), FLYERS, W1, .16);
  for (let i = 0; i < 70; i++) { const X = (r() - .5) * 21, Z = (r() - .5) * 21; if (Math.hypot(X - RX, Z - RZ) < 3.3 || Z > 8) continue; N.at(X, .025, Z, r() * 6).box(0, 0, 0, .05 + r() * .13, .012 + r() * .05, .05 + r() * .1, rgb(['#c9c2ac', '#5a2a22', '#8fa27c', '#1c1e1e'][i % 4])).home(); }

  /* ---- people: a ring of them round whoever is in the middle, the rest in front of the turntables ---- */
  const spots = [[0, .4, 10.1, Math.PI, 5], [.9, .4, 10.5, Math.PI + .4, 1], [RX - .5, .03, RZ + .2, 2.4, 2], [RX + .9, .03, RZ - .5, -1.1, 3]], o = new THREE.Object3D(), inner = new THREE.Group(); root.add(inner);
  for (let i = 0; i < 19; i++) { const a = i / 19 * Math.PI * 2, d = rad + .55 + r() * .3, X = RX + Math.sin(a) * d, Z = RZ + Math.cos(a) * d; if (Z < -3.4 && Math.abs(X - dx) < 1) continue; spots.push([X, .02, Z, a + Math.PI + (r() - .5) * .3, r() < .55 ? 1 : 4]); }
  for (let n = 0; n < 900 && spots.length < 56; n++) { const X = (r() - .5) * 13, Z = 3.6 + r() * 4; if (Math.abs(Math.abs(X) - 6.6) < .8 && Math.abs(Z - 4.4) < .8 || Math.hypot(X - RX, Z - RZ) < 4.4 || spots.some(s => Math.hypot(s[0] - X, s[2] - Z) < .68)) continue; spots.push([X, .02, Z, Math.atan2(-X, 9.6 - Z) * .6 + (r() - .5) * .7, 1 + (r() * 3 | 0)]); }
  for (const [X, Z, a] of [[6.9, -4.3, 1.4], [6.8, -1.5, 1.7], [9.5, -4.6, -1.6], [9.5, -1.4, -1.5], [-8.3, -5, -1.9], [-8.2, -1.4, -1.3], [-8.4, -7.6, 2.4], [-7.7, -8.6, -.9], [5.2, -9.4, .4], [6, -8.6, -2.6], [dx + 1.3, mid - .9, -1.7]]) spots.push([X, .02, Z, a, 4]);
  const folk = crowd(spots.length, { env, beat, seed: 1993, style: 'hiphop' }); spots.forEach((s, i) => { o.position.set(s[0], s[1], s[2]); o.rotation.y = s[3]; o.scale.setScalar(.94 + r() * .13); o.updateMatrix(); folk.setMatrixAt(i, o.matrix); folk.userData.iA.setY(i, s[4]); });

  /* ---- meshes ---- */
  const two = THREE.DoubleSide, pic = art(), cone = new GB(); cone.mtx(new THREE.Matrix4().makeRotationX(Math.PI / 2)).lathe([[0, -.1], [.32, -.14], [.4, -.12], [.86, .03], [.95, .06], [1, .02]], 16, [[.4, .4, .38], [.4, .4, .38], black, dark, steel, steel]);
  const cm = new THREE.InstancedMesh(cone.geo(), mat({ env, side: two }), cones.length), haze = smoke(env), outside = new THREE.Group(); cm.frustumCulled = false; haze.position.set(0, .4, 0);
  outside.add(O.mesh(mat({ side: two })), S.mesh(mat({ defs: ['MAP', 'CUT'], map: pic, side: two })), glows([[dx, 3.7, R - .5, '#ff5a2a', 3], [dx - half - .32, 2.1, R - .3, '#ff8a3c', .8], [dx + half + .32, 2.1, R - .3, '#ff8a3c', .8]])); root.add(outside);
  inner.add(N.mesh(mat({ defs: ['GRIT', 'CLUB_WALL'], env, side: two })), B.mesh(mat({ defs: ['MAP', 'GRIT', 'CLUB_WALL'], map: wall('brick'), env, side: two })), C.mesh(mat({ defs: ['MAP', 'GRIT'], map: wall('concrete'), env, side: two })), F.mesh(mat({ defs: ['GRIT'], env })), Q.mesh(mat({ env, side: two })), M.mesh(markMat({ env })), P.mesh(mat({ defs: ['MAP', 'CUT'], map: pic, env, side: two })), folk, cm, glows(bulbs), haze);
  const red = col(RED), violet = col(VIOLET), amber = col(AMBER), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), up = v3(0, 1, 0), p3 = v3(), s3 = v3();
  function update(t, b, sec, calm, eye) {
    const dX = Math.abs(eye.x - SX), dZ = Math.abs(eye.z - SZ), dY = Math.abs(eye.y - SY - 2); outside.visible = dX < 70 && dZ < 70 && dY < 9; inner.visible = dX < 40 && dZ < 34 && dY < 7; if (!inner.visible) return;
    beat.value = b % 4096; haze.material.uniforms.time.value = t; const drums = sec?.includes('d') ? 1 : 0, kick = Math.exp(-(b % 1) * 5) * drums * (calm ? .25 : 1), lean = .5 + .5 * Math.sin(b * Math.PI / 16), PC = env.uPC.value; // warm lamps that breathe with the beat: nothing in here flashes
    env.uCP.value = kick * .5; env.uCA.value.setRGB(.27 + .025 * kick, .215 + .015 * kick, .18); env.uCF.value.setRGB(.11 + .03 * lean, .07, .06 + .03 * (1 - lean));
    PC[0].copy(red).multiplyScalar(.75 + .55 * lean + .15 * kick); PC[1].copy(violet).multiplyScalar(.65 + .55 * (1 - lean) + .15 * kick); PC[2].copy(amber).multiplyScalar(1.15 + .12 * kick); PC[3].copy(amber).multiplyScalar(.6); env.uAim.value[2].set(0, -1, .05).normalize();
    cones.forEach(([x, y, z, ry, rr], i) => { q4.setFromAxisAngle(up, ry); m4.compose(p3.set(x, y, z), q4, s3.set(rr, rr, rr * (1 + kick * .8))); cm.setMatrixAt(i, m4); }); cm.instanceMatrix.needsUpdate = true;
  }
  return { env, beat, folk, update };
}
