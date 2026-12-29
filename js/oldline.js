// The Rust Line: the old elevated railway. It climbs out of the ground on the east shore, follows the edge of the
// island past both bridges, runs straight through the sixth floor of the Warren, curls back along the shore into the ground
// and crosses under everything through B1.
import * as THREE from 'three';
import { G, GB, mat, rgb, rng, v3 } from './core.js';
import { boxes } from './horizon.js';
import { FONTS, cv, tex } from './textures.js';
import { station } from './platforms.js';
import { drawn, hurry, measure, nextIn, railLanes, railTrail, timetable, track } from './train.js';
import { tiles } from './doors.js';
import { Trails, blurred } from './trails.js';

const X = 384.5, Z = 300.5, LANE = 127.6, HIDE = 345; // the shore viaduct, the B1 track and how far out of sight B1 trains start
const BOX = 28, UP = 196, DOWN = 140; // length of the two portals and where each closed end is
export const INSIDE = { x: -296, z0: 140, z1: 280, stop: 176 }; // the way through the Warren, north to south
const CARS = 3, GAP = 14.2, SPEED = 20, PUSH = 2, DWELL = 9, TRAINS = 3, MIDDLE = 1;
const W = 3.8, L = 13.4, ROOF = 2.98;
const HIGH = 7.6, LOW = 4.6, GROUND = .75, TOP = 18.65, MID = 14.15; // floor heights: along the shore, under the bridges, at the portals, inside the Warren and where it leaves

const line = track([[X, UP], [X, -Z, 20], [-X, -Z, 20], [-X, 126, 20], [INSIDE.x, 126, 14], [INSIDE.x, Z, 20], [-X, Z, 20], [-X, DOWN]]), SURFACE = line.length - 1, LENGTH = SURFACE + 2 * HIDE;
const at = (x, z) => line.reduce((best, q, i) => Math.hypot(q[0] - x, q[1] - z) < Math.hypot(line[best][0] - x, line[best][1] - z) ? i : best, 0);
export const oldPlan = line.filter((_, i) => i % 4 === 0 || i === SURFACE);

// Middle of each platform and the ring where you board. B1 is the only one below.
export const OLD_STOPS = [
  { name: 'East Shore', jp: '東海岸', x: X, z: -100, px: X, pz: -97 },
  { name: 'North Quay', jp: '北埠頭', x: 0, z: -Z, px: 5, pz: -Z },
  { name: 'The Warren', jp: '城寨', x: INSIDE.x, z: INSIDE.stop, px: -290.6, pz: 178, py: TOP - .1 },
  { name: 'B1', jp: '地下一階', x: 0, z: LANE, px: 0, pz: 122.6, under: true }
];
for (const p of OLD_STOPS) { p.s = p.under ? SURFACE + HIDE : measure(line, p.x, p.z); p.edge = 2.2; }
OLD_STOPS.forEach((p, i) => { p.turn = [Math.PI / 2, Math.PI, Math.PI / 2, Math.PI][i]; }); // like the monorail's
// The one door each side that opens, near the back of the middle carriage. There is room beside it for a leaf 1.7 m wide.
export const OLD_DOORS = { spots: [-5.55], half: .85, tall: 2.2 };

const heights = [[0, GROUND], [BOX + 2, GROUND], [UP - 100, LOW], [UP - 15, LOW], [UP + 35, HIGH], [at(-X, -190), HIGH], [at(-X, -140), LOW], [at(-X, -100), LOW], [at(-X, 100), TOP], [at(INSIDE.x, 229), TOP], [at(INSIDE.x, 279), MID], [at(-X, 279), MID], [at(-X, DOWN + BOX + 2), GROUND], [SURFACE, GROUND]];
function floorAt(s) {
  for (let i = 1; i < heights.length; i++) if (s <= heights[i][0]) {
    const [a, y] = heights[i - 1], [b, w] = heights[i];
    return y + (w - y) * THREE.MathUtils.smoothstep(s, a, b);
  }
  return GROUND;
}
function point(s) { // straight on past either end
  const i = Math.max(0, Math.min(SURFACE - 1, Math.floor(s))), k = s - i, a = line[i], b = line[i + 1];
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
}

for (const p of OLD_STOPS) if (!p.under) p.y = floorAt(p.s) - .1; else p.y = 0;
const { lap, legs, along } = timetable(OLD_STOPS, LENGTH, SPEED, PUSH, DWELL);
let shift = 0;
const wrap = (v, n) => (v % n + n) % n;
// Pose of one carriage. y counts from the street or from the floor of B1, edge is the distance to the nearest portal.
export function oldCarriage(t, train, car, o) {
  const s = wrap(along(t + shift + train * lap / TRAINS) - (car - MIDDLE) * GAP, LENGTH);
  o.under = s > SURFACE; o.edge = Math.min(s, Math.abs(s - SURFACE), LENGTH - s); o.lean = 0;
  if (o.under) { o.x = s - SURFACE - HIDE; o.y = GROUND; o.z = LANE; o.a = Math.PI / 2; return o; }
  const [ax, az] = point(s - 4.5), [bx, bz] = point(s + 4.5), y0 = floorAt(Math.max(0, s - 4.5)), y1 = floorAt(Math.min(SURFACE, s + 4.5));
  o.x = (ax + bx) / 2; o.z = (az + bz) / 2; o.y = (y0 + y1) / 2; o.a = Math.atan2(bx - ax, bz - az); o.lean = Math.atan2(y0 - y1, 9);
  return o;
}
const last = {};
export function oldSpeed(t, train) { // metres a second
  return wrap(along(t + shift + train * lap / TRAINS) - along(t - .1 + shift + train * lap / TRAINS), LENGTH) * 10;
}
// The nearest carriage on the same level: distance, train and offset.
export function oldNear(t, under, x, y, z, o = {}) {
  o.d = 1e9; o.train = -1;
  for (let i = 0; i < TRAINS; i++) for (let k = 0; k < CARS; k++) {
    oldCarriage(t, i, k, last); if (last.under !== under) continue;
    const d = Math.hypot(last.x - x, last.y + 1.5 - y, last.z - z);
    if (d < o.d) { o.d = d; o.train = i; o.dx = last.x - x; o.dz = last.z - z; }
  }
  return o;
}
// Moves the timetable on so that a train is standing at this stop. Only call it while the screen is black.
export function callOld(t, stop) {
  const arrive = legs[OLD_STOPS.indexOf(stop)].start; let train = 0, wait = 1e9;
  for (let i = 0; i < TRAINS; i++) {
    const past = wrap(t + shift + i * lap / TRAINS - arrive, lap), w = past < DWELL - 3 ? 0 : lap - past + .3;
    if (w < wait) { wait = w; train = i; }
  }
  shift += wait;
  return train;
}
export const OLD_STAY = DWELL, oldWait = (t, stop) => nextIn(t + shift, legs[OLD_STOPS.indexOf(stop)].start, lap, TRAINS, DWELL);
// Has a train pull in after lead seconds. Only while the screen is black, too.
export function hurryOld(t, stop, lead = 5) { let by = hurry(oldWait(t, stop), DWELL, lead); if (by === null) { shift += DWELL; by = hurry(oldWait(t, stop), DWELL, lead); } shift += by; }
// The train whose middle carriage is nearest to a place on the same level.
export function oldTrainAt(t, x, z, under) {
  let best = -1, near = 1e9;
  for (let i = 0; i < TRAINS; i++) { oldCarriage(t, i, MIDDLE, last); const d = last.under === under ? Math.hypot(last.x - x, last.z - z) : 1e9; if (d < near) { near = d; best = i; } }
  return best;
}
// Where along a platform the door stops.
function doorU(i) { const s = OLD_STOPS[i].s, [ax, az] = OLD_STOPS[i].under ? [0, 0] : point(s - 1), [bx, bz] = OLD_STOPS[i].under ? [1, 0] : point(s + 1), l = Math.hypot(bx - ax, bz - az), a = OLD_STOPS[i].turn; return Math.round(OLD_DOORS.spots[0] * ((bx - ax) * Math.cos(a) - (bz - az) * Math.sin(a)) / l * 100) / 100; }
export const oldPad = (p, under) => OLD_STOPS.find(q => !!q.under === under && Math.abs(p.y - (q.py || 0)) < 3 && Math.hypot(q.px - p.x, q.pz - p.z) < 3.2);
export const oldStopNear = (x, z, under, r) => OLD_STOPS.filter(q => !!q.under === under).map(q => [Math.hypot(q.x - x, q.z - z), q]).filter(q => q[0] < r).sort((a, b) => a[0] - b[0])[0]?.[1];
// A train pushes anyone on the track aside. In B1 that is always away from the wall. p.y counts like the carriage's.
// way: an open door { train, side } that lets you through.
export function oldShove(t, p, under, way) {
  let hit = false;
  for (let i = 0; i < TRAINS; i++) for (let k = 0; k < CARS; k++) {
    oldCarriage(t, i, k, last);
    if (last.under !== under || p.y > last.y + ROOF - .3 || p.y + 1.75 < last.y - .4) continue;
    const dx = p.x - last.x, dz = p.z - last.z, s = Math.sin(last.a), c = Math.cos(last.a), ahead = dx * s + dz * c, side = dx * c - dz * s, half = W / 2 + .4;
    if (Math.abs(ahead) > L / 2 + .4 || Math.abs(side) > half) continue;
    if (way && i === way.train && k === MIDDLE && side * way.side > 0 && Math.abs(ahead - OLD_DOORS.spots[0]) < OLD_DOORS.half - .36) continue;
    const to = (under ? 1 : Math.sign(side) || 1) * half - side;
    p.x += c * to; p.z -= s * to; hit = true;
  }
  return hit;
}

// Trails for one level. A streak ends where the train goes through a portal.
export function oldTrails(scene, under) {
  const trails = new Trails(scene, Array.from({ length: TRAINS }, () => railLanes(1.9, .7, 1.8, '#ffa040')), 64);
  const path = (s, o) => {
    s = wrap(s, LENGTH); if (s > SURFACE !== under) return false;
    if (under) { o.x = s - SURFACE - HIDE; o.y = GROUND; o.z = LANE; o.a = Math.PI / 2; return Math.abs(o.x) < 299; }
    if (s < BOX || s > SURFACE - BOX) return false;
    const [ax, az] = point(s - 3), [bx, bz] = point(s + 3); o.x = (ax + bx) / 2; o.z = (az + bz) / 2; o.y = floorAt(s); o.a = Math.atan2(bx - ax, bz - az);
  };
  return (t, riding = -1) => {
    if (!trails.begin()) return;
    for (let i = 0; i < TRAINS; i++) i === riding ? trails.hide(i) : railTrail(trails, i, along, t + shift + i * lap / TRAINS, LENGTH, GAP + L / 2, GAP + L / 2, path);
    trails.done();
  };
}

/* ---------- carriages ---------- */
// Both sides and the ends on one sheet. The bottom left corner stays white for the plain coloured parts.
let skin;
export function oldSkin() {
  if (skin) return skin;
  const [c, x] = cv(1024, 512), r = rng(1961), box = (f, a, b, w, h) => { x.fillStyle = f; x.fillRect(a, b, w, h); };
  for (let k = 0; k < 2; k++) {
    const y = k * 200; box('#6f7f6c', 0, y, 1024, 200); box('#a59a78', 0, y, 1024, 104); box('#5b2f22', 0, y + 100, 1024, 7); box('#3a332c', 0, y + 186, 1024, 14);
    for (let i = 0; i <= 12; i++) { box('rgba(20,16,12,.55)', i * 85, y, 3, 200); for (let j = 0; j < 9; j++) box('rgba(20,16,12,.6)', i * 85 + 6, y + 8 + j * 21, 3, 3); }
    for (const [d, w] of k ? [[23, 130], [480, 70], [840, 70]] : [[120, 70], [480, 70], [871, 130]]) { box('#4d574c', d, y + 26, w, 164); box('#15181a', d + w * .13, y + 40, w * .32, 62); box('#15181a', d + w * .55, y + 40, w * .32, 62); box('#1d1a16', d + w / 2 - 1, y + 26, 2, 164); if (w > 99) { box('#c9741f', d - 5, y + 20, w + 10, 6); box('#c9741f', d - 5, y + 20, 5, 170); box('#c9741f', d + w, y + 20, 5, 170); } }
    [['九龍', '#d6402c', 250], ['REKT', '#58c7d8', 640], ['2002', '#e0b43a', 905], ['SUMP', '#d85aa0', 330]].forEach(([s, col, X0], i) => {
      if ((i + k) % 2) return; x.save(); x.translate(X0, y + 146); x.rotate((r() - .5) * .16); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.font = `italic 900 74px ${FONTS.F2},"Noto Sans TC","Microsoft JhengHei"`; x.lineWidth = 13; x.strokeStyle = '#16120f'; x.strokeText(s, 0, 0, 200); x.fillStyle = col; x.fillText(s, 0, 0, 200); x.restore();
    });
    for (let i = 0; i < 70; i++) { // rust blooms and the streaks below them
      const a = r() * 1024, b = y + r() * 180, q = 4 + r() * 20, g = x.createRadialGradient(a, b, 0, a, b, q); g.addColorStop(0, `rgba(${110 + r() * 40 | 0},52,20,.9)`); g.addColorStop(1, 'rgba(90,40,16,0)'); x.fillStyle = g; x.fillRect(a - q, Math.max(y, b - q), 2 * q, Math.min(q * 2, y + 200 - b + q)); box(`rgba(84,38,16,${.15 + r() * .35})`, a - 2, b, 2 + r() * 4, Math.min(20 + r() * 80, y + 200 - b));
    }
  }
  box('#6a6250', 200, 400, 160, 112); box('#3c2a20', 200, 484, 160, 28); box('#121518', 222, 416, 44, 40); box('#121518', 294, 416, 44, 40); box('#4a4438', 270, 408, 20, 100);
  for (let i = 0; i < 1500; i++) box(`rgba(12,10,8,${r() * .3})`, r() * 1024, r() * 400, 1 + r() * 4, 1 + r() * 9);
  for (let i = 0; i < 160; i++) box(`rgba(90,42,18,${r() * .5})`, 200 + r() * 155, 400 + r() * 108, 2 + r() * 5, 2 + r() * 10);
  box('#fff', 0, 404, 120, 108);
  return skin = tex(c);
}
// Windows of the middle carriage as its inside has them.
export const OLD_PANES = [1, 2, 3, 4, 5, 6].map(i => { const z = -6.5 + (i + .5) * 13 / 7; return [z - .73, z + .73, 1.1, 2.05]; });
// The leaf of an old door, with the same paint as the wall around it.
export function oldLeaf(s) {
  const g = new GB(), { spots: [z], half, tall } = OLD_DOORS, row = s > 0 ? 0 : 200, px = s > 0 ? 871 : 23, u = q => q / 1024, v = q => 1 - q / 512, back = rgb('#5d6455');
  g.box(s * 1.85, .02, z, .05, tall - .03, 2 * half, back, 0, { uv: .03 });
  g.quad(v3(s * 1.879, .02, z + s * half), v3(s * 1.879, .02, z - s * half), v3(s * 1.879, tall, z - s * half), v3(s * 1.879, tall, z + s * half), v3(s, 0, 0), [[u(px), v(row + 190)], [u(px + 130), v(row + 190)], [u(px + 130), v(row + 28)], [u(px), v(row + 28)]]);
  for (const e of [-.42, .42]) g.box(s * 1.822, 1.15, z + e, .012, .75, .55, [.07, .09, .09], 0, { uv: .03 });
  return g;
}
// open: the middle carriage with real holes for its windows and doors.
export function oldShell(open = false) {
  const g = new GB(), o = { uv: .03 }, tin = rgb('#4b4034'), soot = rgb('#241f1b'), r = rng(12), E = L / 2, y0 = -.1, y1 = 2.7;
  for (const s of [1, -1]) {
    const v = s > 0 ? [1 - 200 / 512, 1] : [1 - 400 / 512, 1 - 200 / 512], x = s * W / 2;
    const { spots: [door], half, tall } = OLD_DOORS, U = z => .5 - s * z / L, V = y => v[0] + .004 + (y - y0) / (y1 - y0) * (v[1] - v[0] - .008);
    for (const [a, b, c, d] of tiles(-E, E, y0, y1, open ? [[door - half, door + half, 0, tall], ...OLD_PANES] : [])) g.quad(v3(x, c, a), v3(x, c, b), v3(x, d, b), v3(x, d, a), v3(s, 0, 0), [[U(a), V(c)], [U(b), V(c)], [U(b), V(d)], [U(a), V(d)]]);
    g.box(s * (W / 2 + .05), tall + .12, door, .1, .09, .5, [1, .55, .18], open ? 1.3 : .5, o); // lamp over the door
    if (open) for (const [a, b, c, d] of OLD_PANES) for (const [h, t] of [[c - .07, .07], [d, .07]]) g.box(s * (W / 2 + .03), h, (a + b) / 2, .05, t, b - a + .1, tin, 0, o);
    if (open) { for (const e of [-1, 1]) g.box(s * (W / 2 + .02), 0, door + e * (half + .04), .06, tall + .07, .08, [1, .52, .16], .7, o); g.box(s * (W / 2 + .02), tall, door, .06, .07, 2 * half + .16, [1, .52, .16], .7, o); }
    for (let i = 0; i < 9; i++) { // windows: some lit, some dead, some boarded over
      const z = -5.6 + i * 1.4, k = r(), dead = k < .28, board = k > .84;
      if (open || !i) continue; // the door is here
      if (board) g.box(s * (W / 2 + .02), 1.35, z, .05, .85, 1.05, rgb('#6b5238'), 0, o);
      else g.box(s * (W / 2 + .015), 1.4, z, .04, .72, .95, dead ? [.05, .06, .06] : k < .6 ? [.95, .66, .3] : [.62, .78, .5], dead ? 0 : .5 + k * .3, o);
      g.box(s * (W / 2 + .03), 1.3, z - .62, .05, .95, .07, tin, 0, o);
    }
    g.quad(v3(-s * W / 2, y0, s * E), v3(s * W / 2, y0, s * E), v3(s * W / 2, y1, s * E), v3(-s * W / 2, y1, s * E), v3(0, 0, s), [[200 / 1024, .01], [360 / 1024, .01], [360 / 1024, .215], [200 / 1024, .215]]);
    for (const q of [1, -1]) g.box(q * 1.35, .35, s * (E + .03), .3, .24, .06, s > 0 ? [1, .86, .55] : [1, .12, .06], s > 0 && q > 0 ? .25 : 1.3, o); // one headlamp has gone
    g.box(0, -.35, s * (E + .12), 1.6, .3, .35, soot, 0, o);
    for (const q of [1, -1]) g.box(q * .95, -.62, s * 4.4, .3, .55, 2.5, soot, 0, o);
  }
  g.quad(v3(-W / 2, y1, E), v3(W / 2, y1, E), v3(W / 2, y1, -E), v3(-W / 2, y1, -E), v3(0, 1, 0), [[.03, 0], [.03, 0], [.03, 0], [.03, 0]], tin);
  g.box(0, y1, 0, W - .7, .28, L - .5, tin, 0, o); for (const z of [-4, 0, 4]) g.box(0, y1 + .28, z, 1.5, .06, 1.8, soot, 0, o);
  g.box(0, -.35, 0, W - .5, .3, L - .3, soot, 0, o);
  return g;
}
// Places every carriage of one level in an instanced mesh and hides the rest.
const spot = new THREE.Object3D(), pose = {};
export function placeOld(mesh, t, under) {
  for (let i = 0; i < TRAINS; i++) for (let k = 0; k < CARS; k++) {
    oldCarriage(t, i, k, pose);
    // A carriage vanishes once it is wholly inside a portal, or behind the wall of B1.
    const seen = pose.under === under && (under ? Math.abs(pose.x) < 309 : pose.edge > L / 2) && !(i === drawn.old && k === MIDDLE) && !blurred();
    spot.position.set(pose.x, pose.y, pose.z); spot.rotation.set(pose.lean, pose.a, 0, 'YXZ'); spot.scale.setScalar(seen ? 1 : 0); spot.updateMatrix(); mesh.setMatrixAt(i * CARS + k, spot.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
}
export const OLD = { roof: ROOF, wide: W / 2, cars: TRAINS * CARS, lane: LANE, half: L / 2, middle: MIDDLE, trains: TRAINS, perTrain: CARS };

// What a Rust Line platform needs to know about its stop.
export const oldDoor = doorU;
export const oldSign = i => { const n = q => OLD_STOPS[(q + 4) % 4].name; return { jp: OLD_STOPS[i].jp, en: n(i), code: 'R' + (i + 1), colour: '#b0632a', before: n(i - 1), after: n(i + 1), stay: DWELL, every: lap / TRAINS, wait: t => nextIn(t + shift, legs[i].start, lap, TRAINS, DWELL) }; };

/* ---------- the viaduct ---------- */
export function buildOldLine(scene, world, glow, light) {
  const platforms = [], list = [], PLAIN = 1, LIGHT = 2, RUST = 4, r = rng(1961), iron = rgb('#5a4336'), dark = rgb('#33291f'), wood = rgb('#4a3d30'), rail = rgb('#8a7768'), conc = rgb('#76736a'), black = [.004, .004, .004], amber = rgb('#ff9a3a'), red = rgb('#ff3a20');
  const add = (p, s, c, kind = RUST, turn = [0, 0, 0]) => list.push({ p, s, c, kind, r: turn });
  const nearPad = (x, z) => OLD_STOPS.some(q => !q.under && !q.py && Math.hypot(q.px - x, q.pz - z) < 4.5);
  const clear = (x, z) => ![42, -126].some(b => Math.abs(z - b) < 7.5) && !nearPad(x, z) && !within(x, z); // no legs in the bridge ramps, on the rings or in the Warren
  const within = (x, z) => Math.abs(x - INSIDE.x) < 9 && z > INSIDE.z0 - 3 && z < INSIDE.z1 + 3;

  for (let s = 0; s < SURFACE; s += 3) {
    const e = Math.min(SURFACE, s + 3), [ax, az] = point(s), [bx, bz] = point(e), len = Math.hypot(bx - ax, bz - az), x = (ax + bx) / 2, z = (az + bz) / 2, a = Math.atan2(bx - ax, bz - az), y0 = floorAt(s), y1 = floorAt(e), y = (y0 + y1) / 2 - .4;
    const c = Math.cos(a), n = Math.sin(a), turn = [Math.abs(bz - az) > 2 ? -Math.atan((y1 - y0) / (bz - az)) : 0, a, 0] /* slopes only happen on the north-south stretches */, out = (k, up, size, color, kind) => add([x + c * k, y + up, z - n * k], size, color, kind, turn);
    for (const k of [-1, 1]) out(k * .72, -.06, [.13, .14, len + .1], rail);
    for (let i = 0; i < 2; i++) { const d = (i - .5) * 1.5; add([x + n * d, y - .22 + (y1 - y0) * d / 3, z + c * d], [3.3 + r() * .4, .18, .42], wood, RUST, turn); }
    if (y > 2.4) {
      for (const k of [-1, 1]) { out(k * 1.5, -.75, [.3, .85, len + .15], iron); out(k * 1.5, -1.16, [.52, .08, len + .15], dark); }
      if (s % 6 === 0) add([x, y - .85, z], [2.9, .16, .2], dark, RUST, [0, a, 0]);
      world.cyl(x, z, 1.9, y - 1.2, y - .15);
    } else { // embankment
      add([x, (y - .3) / 2 - .1, z], [4.1, y - .1, len + .1], conc, RUST, [0, a, 0]); if (s > BOX && s < SURFACE - BOX) world.box(x, z, 4.1, 3.1, -1, y - .15);
    }
    if (s % 12 === 0 && y > 2.4 && clear(x, z)) { // trestle, with a brace across it
      const h = y - 1.2;
      for (const k of [-1, 1]) { const lx = x + c * k * 1.75, lz = z - n * k * 1.75; add([lx, h / 2 + .1, lz], [.36, h, .36], iron, RUST, [0, a, 0]); add([lx, .4, lz], [.8, .6, .8], conc, RUST, [0, a, 0]); world.box(lx, lz, .5, .5, 0, h); }
      add([x, h - .2, z], [4.4, .5, .5], iron, RUST, [0, a, 0]);
      const up = Math.max(1, h - 2.9), tilt = Math.atan2(up, 3.4); // braces stay above head height
      for (const k of [-1, 1]) add([x, h - .5 - up / 2, z], [Math.hypot(up, 3.4), .14, .1], dark, RUST, [0, a, k * tilt]);
    }
    if (s % 48 === 24 && y > 2.4 && !within(x, z)) { const lit = r() < .62; add([x, y - 1.3, z], [.3, .14, 1.1], lit ? amber : dark, lit ? LIGHT : RUST, [0, a, 0]); if (lit) { light(x, z, 9, '#ff8a3a', .5); glow.push([x, y - 1.5, z, '#ff9a4a', 1.5]); } }
  }

  /* portals: concrete boxes with the dark inside */
  for (const [x, front, end, rising] of [[X, UP - BOX, UP, true], [-X, DOWN + BOX, DOWN, false]]) {
    const z = (front + end) / 2, g = Math.sign(end - front);
    for (const s of [-1, 1]) { add([x + s * 2.65, 2.6, z], [.4, 5.4, BOX], conc); add([x + s * 2.42, 2.6, z], [.06, 5.2, BOX - .4], black, PLAIN); }
    add([x, 5.25, z], [5.9, .5, BOX + .4], conc); add([x, 4.96, z], [4.9, .06, BOX - .4], black, PLAIN);
    add([x, 2.6, end - g * .2], [5.7, 5.4, .4], conc); add([x, 2.5, front + g * 7], [4.8, 5, .1], black, PLAIN); add([x, .12, z], [4.8, .1, BOX - .4], black, PLAIN);
    add([x, 5.9, front + g * .3], [6.3, 1, .7], conc);
    for (const s of [-1, 1]) { add([x + s * 2.1, 5.9, front - g * .1], [.4, .4, .1], s > 0 === rising ? amber : red, LIGHT); for (let i = 0; i < 4; i++) add([x + s * 2.88, 1.2, front + g * (4 + i * 6.6)], [.16, 2.6, .7], dark); }
    world.box(x, z, 5.7, BOX, -1, 5.5); world.box(x, front + g * .3, 6.3, .7, 5.4, 6.4);
    glow.push([x, 5.9, front - g * .3, '#ff5a2a', 3, 1]); light(x, front - g * 3, 10, '#ff6a30', .6);
  }

  /* stations: a plank platform on the sea side with half a roof */
  const w = 30, d = 2.7;
  for (const { x, z, s } of OLD_STOPS.filter(q => !q.under && !q.py)) {
    const ew = Math.abs(z) > 299, sx = ew ? 0 : Math.sign(x), sz = ew ? Math.sign(z) : 0, y = floorAt(s) - .1;
    const put = (go, out, up, l, h, t, c, kind = RUST) => add(ew ? [x + go, y + up, z + sz * out] : [x + sx * out, y + up, z + go], ew ? [l, h, t] : [t, h, l], c, kind);
    put(0, 3.55, -.15, w, .3, d, wood); put(0, 2.28, .02, w, .05, .14, amber, LIGHT); put(0, 4.85, .9, w, 1.5, .08, iron);
    for (let i = -2; i <= 2; i++) { const foot = y + 5; put(i * 7, 4.6, 2.9 - (foot + 2.9) / 2 + .1, .3, foot + 2.9, .3, dark); }
    put(0, 3.6, 3.75, 30.4, .12, 2.9, iron);
    platforms.push(station(scene, world, { kit: { len: 30, v0: 2.2, v1: 4.9, roof: 3.7, old: true, back: false, seed: 9, doors: [doorU(OLD_STOPS.findIndex(q => q.x === x && q.z === z))] }, x, y, z, turn: ew ? (sz > 0 ? 0 : Math.PI) : sx * Math.PI / 2, ...oldSign(OLD_STOPS.findIndex(q => q.x === x && q.z === z)) }));
    ew ? world.box(x, z + sz * 3.55, w, d, y - .3, y) : world.box(x + sx * 3.55, z, d, w, y - .3, y);
    ew ? world.box(x, z + sz * 4.85, w, .1, y, y + 1.7) : world.box(x + sx * 4.85, z, .1, w, y, y + 1.7);
    ew ? world.box(x, z + sz * 3.6, 30.4, 2.9, y + 3.7, y + 3.87) : world.box(x + sx * 3.6, z, 2.9, 30.4, y + 3.7, y + 3.87); // the roof over it
    light(x, z, 16, '#ff9a4a', .8); glow.push([x + sx * 3.6, y + 2.6, z + sz * 3.6, '#ffb060', 5]);
  }
  /* the station inside the Warren: a wide platform between the flats, level with the walkways */
  { const { x, stop } = INSIDE, y = TOP - .1, x0 = x + 2.2, x1 = -288, mid = (x0 + x1) / 2, wide = x1 - x0, tile = rgb('#8f9a86'), pale = rgb('#c9d0ae');
    add([mid, y - .2, stop], [wide, .4, 32], conc); add([x0 + .15, y + .02, stop], [.3, .05, 32], amber, LIGHT); world.box(mid, stop, wide, 32, y - .4, y);
    for (let i = -3; i <= 3; i++) { const z = stop + i * 5; if (i !== -1) { add([x1 - .3, y + 2.75, z], [.4, 5.5, .4], tile); world.box(x1 - .3, z, .4, .4, y, y + 5.5); } }
    platforms.push(station(scene, world, { kit: { len: 25, v0: 2.2, v1: 7.4, roof: 4.6, old: true, back: false, seed: 21, doors: [doorU(2) + 3.5 * -1] }, x, y, z: stop - 3.5, turn: Math.PI / 2, inside: true, lamp: '#ffc58a', ...oldSign(2) }));
    // concrete collars where the line breaks through a wall, with signal lamps
    for (const [z, g, low] of [[INSIDE.z0, -1, 18.15], [196, 1, 18.15], [224, -1, 18.15], [INSIDE.z1, 1, 12.15]]) { const h = 24.15 - low;
      for (const s of [-1, 1]) { add([x + s * 4.1, low + h / 2, z + g * .15], [.9, h + .6, .7], conc); add([x + s * 3.55, low + h - 1, z + g * .52], [.34, .34, .1], s > 0 ? amber : red, LIGHT); glow.push([x + s * 3.55, low + h - 1, z + g * .7, s > 0 ? '#ffb060' : '#ff3a20', 1.6]); }
      add([x, 24.3, z + g * .15], [9.1, .8, .8], conc); }
    light(x + 3, stop, 14, '#ffc080', .5); }
  scene.add(boxes(list, G.uEra));

  const cars = new THREE.InstancedMesh(oldShell().geo(), mat({ defs: ['MAP'], map: oldSkin() }), OLD.cars); cars.frustumCulled = false; scene.add(cars);
  const streaks = oldTrails(scene, false);
  return (t, riding, cam, dt = 0) => { if (cam) for (const p of platforms) p.update(t, dt, cam); placeOld(cars, t, false); streaks(t, riding); };
}
