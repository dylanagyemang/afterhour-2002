// The monorail line. It comes in beside the west bridge, crosses the city and leaves beside the east bridge.
// Both ends sit behind a gate, so trains loop round the world the same way the road does.
import * as THREE from 'three';
import { G, GB, lerp, mat, rgb, rng, v3 } from './core.js';
import { station } from './platforms.js';
import { SPAN, Trails, blurred } from './trails.js';
import { GATE, boxes } from './horizon.js';
import { tiles } from './doors.js';
import { parts, pier, standing } from './piers.js';
import { hull, mirror, skin, tube } from './vehicles.js';

const BEAM = 14, FLOOR = 15.4, CARS = 4, GAP = 15.8, SPEED = 24, PUSH = 2.2, DWELL = 9, END = GATE + 8;
export const SPACING = GAP, PARTY = 1; // this carriage of every train has the dance floor
// x, z and corner radius. The line runs up the middle of the streets and swings out beside the bridge ramps.
const PLAN = [[-END, -111.5], [-394, -111.5, 40], [-366, -117, 40], [-330, -117, 40], [-300, -126, 40], [-126, -126, 16], [-126, 126, 16], [126, 126, 16], [126, 42, 16], [300, 42, 40], [330, 51, 40], [366, 51, 40], [394, 56.5, 40], [END, 56.5]];
// Middle of each platform and its pad on the pavement below. turn: a platform's u and v axes to the world, with v pointing away from the track.
export const STOPS = [
  { name: 'West Bridge station', jp: '西橋', x: -252, z: -126, px: -249.5, pz: -112.8 },
  { name: 'Garden station', jp: '庭園', x: -126, z: 0, px: -112.8, pz: 2.5 },
  { name: 'South station', jp: '南町', x: 0, z: 126, px: 2.5, pz: 112.8 },
  { name: 'East Bridge station', jp: '東橋', x: 252, z: 42, px: 249.5, pz: 55.2 }
];
for (const p of STOPS) { const u = p.px - p.x, w = p.pz - p.z; p.turn = Math.abs(w) > Math.abs(u) ? (w > 0 ? 0 : Math.PI) : Math.sign(u) * Math.PI / 2; p.y = 15.25; p.edge = 2.5; }
// Doors of the party car. They stop level with the platform gates.
export const DOORS = { spots: [-2.5, 2.5], half: 1.15, tall: 2.5 };
// Trains drawn whole by partycar.js or oldcar.js instead, because their doors can open or you are inside: which city train, which old one, and the metro.
export const drawn = { city: -1, old: -1, metro: false };

export function track(plan) { // corners rounded, one point every metre
  const raw = [];
  plan.forEach(([x, z, r], i) => {
    if (!r) return raw.push([x, z]);
    const a = plan[i - 1], b = plan[i + 1], u = norm(a[0] - x, a[1] - z), w = norm(b[0] - x, b[1] - z);
    const half = Math.acos(Math.max(-1, Math.min(1, u[0] * w[0] + u[1] * w[1]))) / 2, cut = r / Math.tan(half);
    const mid = norm(u[0] + w[0], u[1] + w[1]), reach = r / Math.sin(half), cx = x + mid[0] * reach, cz = z + mid[1] * reach;
    const a0 = Math.atan2(z + u[1] * cut - cz, x + u[0] * cut - cx), a1 = Math.atan2(z + w[1] * cut - cz, x + w[0] * cut - cx);
    const sweep = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)), n = Math.ceil(Math.abs(sweep) * r);
    for (let k = 0; k <= n; k++) raw.push([cx + Math.cos(a0 + sweep * k / n) * r, cz + Math.sin(a0 + sweep * k / n) * r]);
  });
  const out = [raw[0]]; let left = 1;
  for (let i = 1; i < raw.length; i++) {
    const [x0, z0] = raw[i - 1], [x1, z1] = raw[i], d = Math.hypot(x1 - x0, z1 - z0); let s = left;
    for (; s <= d; s++) out.push([x0 + (x1 - x0) * s / d, z0 + (z1 - z0) * s / d]);
    left = s - d;
  }
  return out;
  function norm(x, z) { const d = Math.hypot(x, z); return [x / d, z / d]; }
}
const line = track(PLAN);
const LENGTH = line.length - 1;
function point(s) { // runs straight on past either end
  const i = Math.max(0, Math.min(LENGTH - 1, Math.floor(s))), k = s - i, a = line[i], b = line[i + 1];
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
}
export const trackPlan = line.filter((_, i) => i % 4 === 0);

// Distance along a line to the point nearest x, z, between two of its points if need be.
export function measure(line, x, z) {
  const i = line.reduce((best, q, i) => Math.hypot(q[0] - x, q[1] - z) < Math.hypot(line[best][0] - x, line[best][1] - z) ? i : best, 0), a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return i + ((x - line[i][0]) * (b[0] - a[0]) + (z - line[i][1]) * (b[1] - a[1])) / l;
}
for (const p of STOPS) p.s = measure(line, p.x, p.z);
// Stops carry s, their distance along a line that closes on itself. Each leg starts with the wait at its stop.
export function timetable(stops, length, speed, push, dwell) {
  let lap = 0;
  const legs = stops.map((p, i) => {
    const far = (stops[(i + 1) % stops.length].s - p.s + length) % length, time = far / speed + speed / push, start = lap;
    lap += time + dwell;
    return { from: p.s, far, time, start };
  });
  function along(t) { // distance along the line at a given time
    t = (t % lap + lap) % lap;
    for (const { from, far, time } of legs) {
      if (t < dwell) return from;
      t -= dwell;
      if (t < time) {
        const ramp = speed / push, end = time - t;
        return from + (t < ramp ? push * t * t / 2 : end < ramp ? far - push * end * end / 2 : speed * (t - ramp / 2));
      }
      t -= time;
    }
    return legs[0].from;
  }
  return { lap, legs, along };
}
const { lap: LAP, legs, along } = timetable(STOPS, LENGTH, SPEED, PUSH, DWELL), TRAINS = 3;
let moved = 0; // how far the city timetable has been moved on
// Seconds until the next train pulls in at a stop. Zero or less while one is standing there.
export function nextIn(t, start, lap, trains, dwell) { let best = 1e9; for (let i = 0; i < trains; i++) { const past = (((t + i * lap / trains - start) % lap) + lap) % lap; best = Math.min(best, past < dwell ? -past : lap - past); } return best; }
// Moves a timetable on so that the next train pulls in after lead seconds, unless one is here for a while yet or nearly here.
export function hurry(wait, stay, lead) { return wait <= 0 ? (wait > 5 - stay ? 0 : null) : Math.max(0, wait - lead); }
export const STAY = DWELL, trainWait = (t, stop) => nextIn(t + moved, legs[STOPS.indexOf(stop)].start, LAP, TRAINS, DWELL);
// Only call it while the screen is black.
export function callTrain(t, stop, lead = 5) { let by = hurry(trainWait(t, stop), DWELL, lead); if (by === null) { moved += DWELL; by = hurry(trainWait(t, stop), DWELL, lead); } moved += by; }
// Position and heading of one carriage. Carriage 0 leads.
export function carriage(t, train, car, o) {
  let s = along(t + moved + train * LAP / TRAINS) - (car - PARTY) * GAP; // the party car stops level with the pad
  s = (s % LENGTH + LENGTH) % LENGTH;
  const [ax, az] = point(s - 5), [bx, bz] = point(s + 5);
  o.x = (ax + bx) / 2; o.z = (az + bz) / 2; o.y = FLOOR; o.a = Math.atan2(bx - ax, bz - az);
  return o;
}
// Light trails: where a train has been over the last few seconds, from its nose to its tail.
export const railLanes = (half, up, band, color) => [[-half * .6, up, .16], [half * .6, up, .16], [-half, band, .3, color], [half, band, .3, color]];
export function railTrail(trails, id, along, t, length, ahead, behind, path) {
  const s = along(t), back = along(t - SPAN);
  trails.put(id, path, s + ahead, ((s - back) % length + length) % length + ahead + behind);
}
export function nearestTrain(t, x, z) {
  const o = {}; let best = 0, near = 1e9;
  for (let i = 0; i < TRAINS; i++) { carriage(t, i, PARTY, o); const d = Math.hypot(o.x - x, o.z - z); if (d < near) { near = d; best = i; } }
  return best;
}
export const stopNear = (x, z, r) => STOPS.find(p => Math.hypot(p.x - x, p.z - z) < r);
export const padNear = p => p.y < 3 ? STOPS.find(q => Math.hypot(q.px - p.x, q.pz - p.z) < 3.2) : undefined;

/* The B1 metro hangs from the roof of the tunnel south of SUMP and runs west to east, high enough to walk under. */
export const METRO = { z: 42, y: 3.5, stop: 4, cars: CARS, px: 9, pz: 36.5, exit: 284 };
const M = { from: -384, to: 384, v: 18, a: 2.2, dwell: 10, every: 84 };
Object.assign(METRO, { x: METRO.stop, turn: 0, edge: 2.85, stay: M.dwell, name: 'B1' });
const inn = (METRO.stop - M.from) / M.v + M.v / M.a / 2, outward = (M.to - METRO.stop) / M.v + M.v / M.a / 2;
let shift = 0;
// Where the party car is: x, speed and whether any of the train is in the tunnel.
export function metro(t, o = {}) {
  const u = ((t + shift) % M.every + M.every) % M.every, ramp = M.v / M.a;
  o.on = u < inn + M.dwell + outward; o.stopped = false; o.speed = M.v;
  const left = inn - u, gone = u - inn - M.dwell;
  if (left > ramp) o.x = METRO.stop - M.v * (left - ramp / 2);
  else if (left > 0) { o.x = METRO.stop - M.a * left * left / 2; o.speed = M.a * left; }
  else if (gone < 0) { o.x = METRO.stop; o.speed = 0; o.stopped = true; }
  else if (gone < ramp) { o.x = METRO.stop + M.a * gone * gone / 2; o.speed = M.a * gone; }
  else o.x = METRO.stop + M.v * (gone - ramp / 2);
  o.wait = left > 0 ? left : M.every - u + inn;
  o.due = o.stopped ? -(u - inn) : o.wait; // the same, but zero or less while it stands there
  return o;
}
// Has the metro pull in after lead seconds. Only call it while the screen is black.
export function callMetro(t, lead = 5) { let by = hurry(metro(t).due, M.dwell, lead); if (by === null) { shift += M.dwell; by = hurry(metro(t).due, M.dwell, lead); } shift += by; }

// open: the party car seen from outside, with holes for the doors and windows, so that you can see and walk in. lamps: at both ends, for the metro.
const WIDE = 4.6, LONG = 15, ORANGE = rgb('#ff6410');
export function shell(open = false, lamps = false) {
  const g = new GB(), W = WIDE, L = LONG, white = rgb('#e9f0f3'), black = rgb('#10181d'), grey = rgb('#aebbc2'), roof = rgb('#c3ced4'), zero = [[0, 0], [0, 0], [0, 0], [0, 0]], lime = rgb('#c9f02e'), { spots, half, tall } = DOORS;
  const ring = cut => { const p = []; for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= 4; i++) { const a = (a0 + i / 4) * Math.PI / 2; p.push([sx * (W / 2 - 1) + Math.cos(a) * (1 - cut), sz * (L / 2 - 1) + Math.sin(a) * (1 - cut * .5), Math.cos(a), Math.sin(a)]); } return p; };
  const pts = ring(0), end = L / 2 - 1, holes = [...spots.map(z => [z - half, z + half, 0, tall]), ...PANES], EAVES = 3.15;
  pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; if (Math.abs(a[1] - b[1]) > 3) return; g.quad(v3(a[0], 0, a[1]), v3(b[0], 0, b[1]), v3(b[0], EAVES, b[1]), v3(a[0], EAVES, a[1]), [v3(a[2], 0, a[3]), v3(b[2], 0, b[3]), v3(b[2], 0, b[3]), v3(a[2], 0, a[3])], zero, white); });
  for (const s of [1, -1]) for (const [z0, z1, y0, y1] of tiles(-end, end, 0, EAVES, open ? holes : [])) { const x = s * W / 2; g.quad(v3(x, y0, z0), v3(x, y0, z1), v3(x, y1, z1), v3(x, y1, z0), v3(s, 0, 0), zero, white); }
  // the roof bends over
  const bend = [[EAVES, 0, 0], [3.5, .06, .3], [3.78, .2, .8], [3.94, .42, 1.8], [4, .7, 6]]; for (let k = 0; k < bend.length - 1; k++) { const [y0, c0, n0] = bend[k], [y1, c1, n1] = bend[k + 1], A = ring(c0), B = ring(c1), N = (p, n) => v3(p[2], n, p[3]).normalize(); A.forEach((a, i) => { const j = (i + 1) % A.length; g.quad(v3(a[0], y0, a[1]), v3(A[j][0], y0, A[j][1]), v3(B[j][0], y1, B[j][1]), v3(B[i][0], y1, B[i][1]), [N(a, n0), N(A[j], n0), N(B[j], n1), N(B[i], n1)], zero, k ? roof : white); }); }
  const top = ring(.7).map(p => g.vert(v3(p[0], 4, p[1]), v3(0, 1, 0), [0, 0], roof, 0)); for (let i = 1; i < top.length - 1; i++) g.tri(top[0], top[i], top[i + 1]);
  for (const s of [1, -1]) {
    const x = s * W / 2, side = (z0, z1, y0, y1, out, co, glow = 0) => g.quad(v3(x + s * out, y0, z0), v3(x + s * out, y0, z1), v3(x + s * out, y1, z1), v3(x + s * out, y1, z0), v3(s, 0, 0), zero, co, glow);
    for (const [z0, z1, y0, y1] of tiles(-6.5, 6.5, .95, 2.82, holes)) side(z0, z1, y0, y1, .012, black); // one dark band from end to end, the panes in it
    if (!open) for (const [z0, z1, y0, y1] of PANES) { // a lit saloon behind the glass: bright above, seats and people below
      side(z0, z1, y0, y1, .012, [.2, .25, .29], .22); side(z0 + .04, z1 - .04, y0 + .75, y1 - .04, .018, [.86, .9, .88], .5); side(z0 + .04, z1 - .04, y1 - .2, y1 - .1, .024, [1, .97, .9], 1.1); for (let q = z0 + .3, i = 0; q < z1 - .15; q += .42, i++) { const h = [.62, .34, .7, .55][(i + Math.round(z0 * 3 + s) + 40) % 4]; side(q - .15, q + .15, y0 + .02, y0 + h, .03, [.1, .13, .17]); if (h > .5) side(q - .085, q + .085, y0 + h, y0 + h + .24, .03, [.13, .11, .1]); } }
    let from = -6.45; for (const z of [...spots, null]) { const to = z === null ? 6.45 : z - half - .08; side(from, to, .46, .72, .014, ORANGE, .4); side(from, to, .36, .4, .014, rgb('#1f9fd0'), .3); side(from, to, .78, .8, .014, black); from = z + half + .08; }
    for (const z of [-5.75, 0, 5.75]) side(z - .3, z + .3, 2.9, 3.04, .012, black); side(-.26, .26, 2.92, 3.02, .02, [1, .7, .2], 1); side(-.004, .004, .1, .95, .016, black);
    for (const z of spots) {
      if (!open) for (const q of [-1, 1]) leaf(g, s * W / 2, z + q * half / 2, grey);
      for (const q of [-1, 1]) g.box(s * (W / 2 + .01), 0, z + q * (half + .04), .08, tall + .08, .08, open ? lime : black, open ? 1.1 : 0);
      g.box(s * (W / 2 + .01), tall, z, .08, open ? .16 : .08, 2 * half + .16, open ? lime : black, open ? 1.3 : 0).box(s * (W / 2 + .02), tall + .2, z, .06, .05, .5, lime, .9).box(s * (W / 2 + .03), -.06, z, .1, .06, 2 * half + .1, grey);
    }
  }
  if (lamps) g.box(0, 1.4, L / 2, 2.4, 1.3, .06, [1, .98, .9], .9).box(0, 1.4, -L / 2, 2.4, 1.3, .06, [1, .3, .2], .7);
  else for (const s of [-1, 1]) for (let i = 0; i < 4; i++) g.box(0, .1, s * (L / 2 + .02 + i * .1), i % 2 ? 2.3 : 2.5, i % 2 ? 2.8 : 3, .1, i % 2 ? black : rgb('#28323a')); // the folds between two carriages
  return g;
}
// What a carriage on the beam has besides: skirts that reach down on both sides of it, wheels, and machines on the roof.
function chassis() {
  const g = new GB(), dark = rgb('#1d262c'), mid = rgb('#4c5a63'), pale = rgb('#b4c0c6');
  for (const s of [-1, 1]) {
    const p = (x, y, z) => v3(s * x, y, z), N = v3(s, -.3, 0).normalize(); g.quad(p(2.28, 0, -7), p(2.28, 0, 7), p(2.02, -.78, 6.7), p(2.02, -.78, -6.7), N, undefined, mid).quad(p(2.02, -.78, -6.7), p(2.02, -.78, 6.7), p(1.0, -.86, 6.7), p(1.0, -.86, -6.7), v3(0, -1, 0), undefined, dark).quad(p(1.0, 0, -6.7), p(1.0, 0, 6.7), p(1.0, -.86, 6.7), p(1.0, -.86, -6.7), v3(-s, 0, 0), undefined, dark);
    for (const e of [-1, 1]) g.quad(p(2.28, 0, e * 7), p(1.0, 0, e * 7), p(1.0, -.86, e * 6.7), p(2.02, -.78, e * 6.7), v3(0, 0, e), undefined, dark);
    for (const z of [-5.4, -1.1, 1.1, 5.4]) for (let i = 0; i < 4; i++) { const y = -.2 - i * .12, x = 2.285 + y * .333; g.box(s * x, y, z, .03, .04, 1.1, dark); } g.box(s * 2.17, -.4, 0, .02, .05, 13, ORANGE, .35);
    for (const z of [-4.9, 4.9]) g.mtx(new THREE.Matrix4().makeRotationY(0).setPosition(s * .84, -.62, z)).cyl(0, -.12, .12, 0, .16, .16, 12, dark).home();
  }
  g.box(0, -.12, 0, 4.4, .12, 14, dark, 0, { skip: 'B' });
  for (const z of [-4.3, 4.3]) { g.box(0, 3.98, z, 1.9, .3, 2.8, pale).box(0, 4.28, z, 1.5, .03, 2.4, mid); for (const k of [-.62, .62]) g.cyl(0, 4.3, 4.33, z + k, .45, .45, 18, dark).cyl(0, 4.33, 4.36, z + k, .12, .1, 8, pale); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) g.box(s * .96, 4.04, z - 1.1 + i * .44, .02, .18, .3, dark); }
  g.box(0, 3.98, 0, 1.1, .16, 3.6, pale); for (const s of [-1, 1]) g.box(s * 1.35, 3.95, 0, .07, .1, 13, mid); return g;
}
// The streamlined end of a train, from the last ring of a carriage to its tip. back: with red lamps.
function nose(back) {
  const g = new GB(), white = rgb('#e9f0f3'), glass = [.016, .026, .034], dark = rgb('#1d262c'), grey = rgb('#c3ced4');
  const rows = [[-.55, 2.3, 0, .95, 2.82, 4], [.25, 2.29, 0, .95, 2.8, 3.98], [.9, 2.24, 0, .97, 2.7, 3.82], [1.55, 2.13, .01, 1, 2.5, 3.46], [2.15, 1.96, .03, 1.02, 2.2, 2.94], [2.7, 1.73, .07, 1.0, 1.82, 2.34], [3.15, 1.45, .12, .94, 1.44, 1.76], [3.5, 1.1, .2, .84, 1.12, 1.3], [3.68, .74, .32, .72, .88, .98]].map(([z, w, lo, belt, sh, hi]) => [z + LONG / 2, mirror([[0, lo], [w * .9, lo], [w, lo + (belt - lo) * .3], [w * 1.005, lerp(lo, belt, .5)], [w * 1.005, lerp(lo, belt, .78)], [w, belt], [w * .965, sh], [w * .8, lerp(sh, hi, .72)], [w * .42, hi - .015], [0, hi]])]);
  skin(g, rows, (i, k) => { const q = k > 8 ? 17 - k : k; if (k < 0) return [dark]; if (q === 0) return [dark]; if (q === 3) return [ORANGE, .35]; if (q === 5) return i < 6 ? [glass] : [white]; if (q > 5) return i > 2 && i < 6 ? [glass] : i > 5 ? [white] : i < 1 || q > 6 ? [grey] : [white]; return [white]; }, { crease: .62 });
  const Z = LONG / 2; for (const s of [-1, 1]) {
    g.mtx(new THREE.Matrix4().makeRotationY(s * .62).setPosition(s * 1.3, .98, Z + 3.12)); hull(g, .3, .74, .07, .06, () => [dark]); g.box(0, -.028, .11, .56, .056, .06, back ? [1, .1, .06] : [.95, .98, 1], back ? 1.5 : 2.2).home();
    g.mtx(new THREE.Matrix4().makeRotationY(s * .45).setPosition(s * .75, .34, Z + 3.5)).box(0, 0, 0, .3, .035, .05, back ? [1, .3, .06] : [.7, .9, 1], 1.3).home(); tube(g, [s * .1, 1.62, Z + 3.0], [s * .7, 2.3, Z + 2.5], .014, dark);
    g.quad(v3(s * 2.24, .02, Z - .5), v3(s * 1.75, .06, Z + 2.65), v3(s * 1.5, -.55, Z + 2.2), v3(s * 2.02, -.78, Z - .8), v3(s, -.3, .3).normalize(), undefined, rgb('#4c5a63'));
  }
  g.box(0, .16, Z + 3.45, .5, .16, .5, dark).box(0, 3.0, Z + 1.86, 1.5, .24, .9, dark).box(0, 3.05, Z + 2.315, 1.3, .15, .01, [1, .7, .2], 1.1); return g;
}

// Windows of the party car, between its posts and doors.
export const PANES = [[-6.4, -5.1], [-4.65, -3.85], [-1.13, -.2], [.2, 1.13], [3.85, 4.65], [5.1, 6.4]].map(q => [...q, 1.05, 2.7]);
// One door leaf with a pane in it.
export function leaf(g, x, z, co, thick = .09) {
  const w = DOORS.half - .02, s = Math.sign(x); g.box(x, .02, z, thick, DOORS.tall - .04, w, co);
  for (const q of thick < .09 ? [s, -s] : [s]) { g.box(x + q * thick / 2, 1.05, z, .02, 1.15, w * .62, [.55, .78, .86], .45); g.box(x + q * thick / 2, .56, z, .02, .12, w - .04, rgb('#ff6410'), .4); }
}

export function buildTrain(scene, world, glow) {
  const white = rgb('#e9f0f3'), dark = rgb('#2b3a44'), cyan = rgb('#6fe4ff'), amber = rgb('#ffb060'), platforms = [], list = [], PLAIN = 1, LIGHT = 2, FIELD = 3;
  /* beam: a girder with a rail to roll on, a tray of cables under it and a collar at every joint */
  const under = rgb('#7f8d95'); let seg = 0;
  for (let s = 0; s < LENGTH; s += 6) {
    const [ax, az] = point(s), [bx, bz] = point(s + 6), x = (ax + bx) / 2, z = (az + bz) / 2, a = Math.atan2(bx - ax, bz - az);
    list.push({ p: [x, BEAM + .65, z], s: [1.3, 1.3, 6.2], r: [0, a, 0], c: white });
    for (const k of [-1, 1]) list.push({ p: [x + Math.cos(a) * .68 * k, BEAM + .92, z - Math.sin(a) * .68 * k], s: [.05, .09, 6.2], r: [0, a, 0], c: cyan, kind: LIGHT });
    const at = (off, y, sx, sy, sz, co) => list.push({ p: [x + Math.cos(a) * off, y, z - Math.sin(a) * off], s: [sx, sy, sz], r: [0, a, 0], c: co }), v = seg++ % 2;
    at(0, BEAM + 1.32, .8, .06, 6.2, dark); at(0, BEAM - .06, .5, .12, 6.2, dark); for (const k of [-1, 1]) at(k * .66, BEAM + .2, .06, .1, 6.2, under); if (v) { at(0, BEAM + .62, 1.42, 1.34, .22, under); for (const k of [-1, 1]) at(k * .74, BEAM + .3, .12, .34, .5, dark); }
  }
  /* pillars: clear of junctions on land, evenly spaced over the water */
  const legs = parts(), chance = rng(77), pillar = (x, z, foot, a) => {
    pier(legs, chance, x, z, a, foot, BEAM);
    world.box(x, z, 1.5, 1.5, foot, BEAM);
  };
  let last = -99;
  for (let s = 12; s < LENGTH - 12; s++) {
    const [x, z] = point(s), [u, w] = point(s + 1), wet = Math.abs(x) > 389;
    const q = Math.abs(u - x) > .9 ? x : Math.abs(w - z) > .9 ? z : null; // skip the curves
    if (q === null || s - last < 30) continue;
    const m = ((q % 84) + 84) % 84;
    if (wet ? s - last >= 42 : Math.abs(m - 24) < .6 || Math.abs(m - 60) < .6) { pillar(x, z, wet ? -6 : 0, Math.atan2(u - x, w - z)); last = s; }
  }
  /* stations */
  for (const { x, z, px, pz } of STOPS) {
    const ew = Math.abs(pz - z) > Math.abs(px - x), side = ew ? Math.sign(pz - z) : Math.sign(px - x);
    const put = (along, out, y, l, h, d, c, kind = PLAIN) => list.push({ p: ew ? [x + along, y, z + side * out] : [x + side * out, y, z + along], s: ew ? [l, h, d] : [d, h, l], c, kind });
    pillar(x, z, 0, ew ? Math.PI / 2 : 0);
    put(0, 5.25, 14.65, 30, 1.2, 5.5, white); put(0, 2.42, 15.05, 30, .08, .08, amber, LIGHT); put(0, 3.6, 13.6, 2, 1.1, 8.4, white); for (const k of [-10, 10]) put(k, 5.2, 13.8, .7, .6, 5, white);
    put(0, 5.55, 19.5, 30.6, .12, 5.6, dark); put(0, 2.74, 19.42, 30.6, .3, .06, cyan, LIGHT);
    ew ? world.box(x, z + side * 5.25, 30, 5.5, 14.05, 15.25) : world.box(x + side * 5.25, z, 5.5, 30, 14.05, 15.25);
    ew ? world.box(x, z + side * 5.55, 30.6, 5.6, 19.25, 19.56) : world.box(x + side * 5.55, z, 5.6, 30.6, 19.25, 19.56); // the canopy holds your weight
    glow.push([px, 3.4, pz, '#c9f02e', 7]);
    const n = STOPS.findIndex(q => q.x === x && q.z === z), short = q => STOPS[(q + 4) % 4].name.replace(' station', ''), turn = STOPS[n].turn;
    { const deck = ew ? [x, z + side * 7.95, 30, .14] : [x + side * 7.95, z, .14, 30]; world.box(...deck, 15.25, 16.4); }
    platforms.push(station(scene, world, { kit: { len: 30, v0: 2.5, v1: 8, roof: 4.1, gates: true, seed: 5 }, x, y: 15.25, z, turn, jp: STOPS[n].jp, en: short(n), code: 'AH' + (n + 1), colour: '#c8352c', before: short(n - 1), after: short(n + 1), wait: t => trainWait(t, STOPS[n]), stay: DWELL, every: LAP / TRAINS }));
  }
  /* loop gates, matching the ones on the road bridges */
  for (const [x, z] of [[-GATE, -111.5], [GATE, 56.5]]) {
    for (const k of [-1, 1]) { list.push({ p: [x, 8, z + k * 3.7], s: [4, 28, 1], c: dark }); world.box(x, z + k * 3.7, 4, 1, -6, 22); }
    list.push({ p: [x, 21.6, z], s: [4, 1.6, 8.4], c: dark }, { p: [x, 17, z], s: [.2, 7.6, 6.4], c: cyan, kind: FIELD });
    for (const e of [-1, 1]) list.push({ p: [x + e * 2.1, 21, z], s: [.2, .3, 6.4], c: amber, kind: LIGHT });
  }
  scene.add(boxes(list, G.uEra), standing(legs));

  /* carriages */
  const coat = mat({ defs: ['GLOSS'], side: THREE.DoubleSide }), many = (g, n) => { const m = new THREE.InstancedMesh(g.geo(), coat, n); m.frustumCulled = false; scene.add(m); return m; }, shells = many(shell(), TRAINS * CARS), frames = many(chassis(), TRAINS * CARS), ends = [many(nose(false), TRAINS), many(nose(true), TRAINS)];
  const o = {}, d = new THREE.Object3D(), trails = new Trails(scene, Array.from({ length: TRAINS }, () => railLanes(2.3, .9, 2, '#6fd8ff')), 64);
  const path = (s, o) => { s = (s % LENGTH + LENGTH) % LENGTH; const [ax, az] = point(s - 3), [bx, bz] = point(s + 3); o.x = (ax + bx) / 2; o.z = (az + bz) / 2; o.y = FLOOR; o.a = Math.atan2(bx - ax, bz - az); };
  return (t, riding = -1, cam, dt = 0) => {
    if (cam) for (const p of platforms) p.update(t, dt, cam);
    for (let i = 0; i < TRAINS; i++) for (let k = 0; k < CARS; k++) {
      carriage(t, i, k, o); d.position.set(o.x, o.y, o.z); d.rotation.set(0, o.a, 0); d.scale.setScalar(blurred() || (i === drawn.city && k === PARTY) ? 0 : 1);
      d.updateMatrix(); shells.setMatrixAt(i * CARS + k, d.matrix); if (!blurred()) d.scale.setScalar(1); d.updateMatrix(); frames.setMatrixAt(i * CARS + k, d.matrix);
      if (k === 0) ends[0].setMatrixAt(i, d.matrix); else if (k === CARS - 1) { d.rotation.y += Math.PI; d.updateMatrix(); ends[1].setMatrixAt(i, d.matrix); }
    }
    for (const m of [shells, frames, ...ends]) m.instanceMatrix.needsUpdate = true;
    if (!trails.begin()) return;
    for (let i = 0; i < TRAINS; i++) i === riding ? trails.hide(i) : railTrail(trails, i, along, t + moved + i * LAP / TRAINS, LENGTH, PARTY * GAP + 10, (CARS - 1 - PARTY) * GAP + 10, path);
    trails.done();
  };
}
