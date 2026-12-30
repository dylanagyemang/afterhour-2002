// The monorail line. It comes in beside the west bridge, crosses the city and leaves beside the east bridge.
// Both ends sit behind a gate, so trains loop round the world the same way the road does.
import * as THREE from 'three';
import { G, GB, mat, rgb, rng, v3 } from './core.js';
import { station } from './platforms.js';
import { SPAN, Trails, blurred } from './trails.js';
import { GATE, boxes } from './horizon.js';
import { tiles } from './doors.js';
import { parts, pier, standing } from './piers.js';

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

// open: the party car seen from outside, with holes for the doors and windows, so that you can see and walk in.
export function shell(open = false) {
  const g = new GB(), W = 4.6, L = 15, white = rgb('#e9f0f3');
  const pts = []; for (const [sx, sz, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= 4; i++) { const a = (a0 + i / 4) * Math.PI / 2; pts.push([sx * (W / 2 - 1) + Math.cos(a), sz * (L / 2 - 1) + Math.sin(a)]); }
  const cap = rgb('#cdd8dd'), zero = [[0, 0], [0, 0], [0, 0], [0, 0]], lime = rgb('#c9f02e'), grey = rgb('#aebbc2'), { spots, half, tall } = DOORS;
  if (!open) g.walls(pts, 0, 4, { co: white, cap, smooth: true, uvx: 0 });
  else {
    const n = p => v3(p[0], 0, p[1]).normalize(), holes = [...spots.map(z => [z - half, z + half, 0, tall]), ...PANES], end = L / 2 - 1, e = n([W / 2, end]);
    pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; if (Math.abs(a[1] - b[1]) > 3) return; g.quad(v3(a[0], 0, a[1]), v3(b[0], 0, b[1]), v3(b[0], 4, b[1]), v3(a[0], 4, a[1]), [n(a), n(b), n(b), n(a)], zero, white); });
    for (const s of [1, -1]) for (const [z0, z1, y0, y1] of tiles(-end, end, 0, 4, holes)) { const x = s * W / 2, m = z => v3(s * e.x, 0, e.z * z / end); g.quad(v3(x, y0, z0), v3(x, y0, z1), v3(x, y1, z1), v3(x, y1, z0), [m(z0), m(z1), m(z1), m(z0)], zero, white); }
    const k = pts.map(p => g.vert(v3(p[0], 4, p[1]), v3(0, 1, 0), [0, 0], cap, 0)); for (let i = 1; i < k.length - 1; i++) g.tri(k[0], k[i], k[i + 1]);
  }
  for (const s of [1, -1]) {
    if (!open) g.box(s * W / 2, 1.3, 0, .06, 1.4, 12, [.8, .96, 1], .85);
    let from = -6.2; for (const z of [...spots, null]) { const to = z === null ? 6.2 : z - half - .08; g.box(s * W / 2, .5, (from + to) / 2, .07, .24, to - from, rgb('#ff6410'), .5); from = z + half + .08; }
    for (const z of spots) {
      if (!open) for (const q of [-1, 1]) leaf(g, s * W / 2, z + q * half / 2, grey);
      for (const q of [-1, 1]) g.box(s * (W / 2 + .01), 0, z + q * (half + .04), .08, tall + .08, .08, open ? lime : white, open ? 1.1 : 0);
      g.box(s * (W / 2 + .01), tall, z, .08, open ? .16 : .08, 2 * half + .16, open ? lime : white, open ? 1.3 : 0);
    }
  }
  g.box(0, 1.4, L / 2, 2.4, 1.3, .06, [1, .98, .9], .9); g.box(0, 1.4, -L / 2, 2.4, 1.3, .06, [1, .3, .2], .7);
  return g;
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
  /* beam */
  for (let s = 0; s < LENGTH; s += 6) {
    const [ax, az] = point(s), [bx, bz] = point(s + 6), x = (ax + bx) / 2, z = (az + bz) / 2, a = Math.atan2(bx - ax, bz - az);
    list.push({ p: [x, BEAM + .65, z], s: [1.3, 1.3, 6.2], r: [0, a, 0], c: white });
    for (const k of [-1, 1]) list.push({ p: [x + Math.cos(a) * .68 * k, BEAM + .65, z - Math.sin(a) * .68 * k], s: [.05, .25, 6.2], r: [0, a, 0], c: cyan, kind: LIGHT });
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
  const shells = new THREE.InstancedMesh(shell().geo(), mat({ defs: ['GLOSS'] }), TRAINS * CARS); shells.frustumCulled = false; scene.add(shells);
  const o = {}, d = new THREE.Object3D(), trails = new Trails(scene, Array.from({ length: TRAINS }, () => railLanes(2.3, .9, 2, '#6fd8ff')), 64);
  const path = (s, o) => { s = (s % LENGTH + LENGTH) % LENGTH; const [ax, az] = point(s - 3), [bx, bz] = point(s + 3); o.x = (ax + bx) / 2; o.z = (az + bz) / 2; o.y = FLOOR; o.a = Math.atan2(bx - ax, bz - az); };
  return (t, riding = -1, cam, dt = 0) => {
    if (cam) for (const p of platforms) p.update(t, dt, cam);
    for (let i = 0; i < TRAINS; i++) for (let k = 0; k < CARS; k++) {
      carriage(t, i, k, o); d.position.set(o.x, o.y, o.z); d.rotation.set(0, o.a, 0); d.scale.setScalar(blurred() || (i === drawn.city && k === PARTY) ? 0 : 1);
      d.updateMatrix(); shells.setMatrixAt(i * CARS + k, d.matrix);
    }
    shells.instanceMatrix.needsUpdate = true;
    if (!trails.begin()) return;
    for (let i = 0; i < TRAINS; i++) i === riding ? trails.hide(i) : railTrail(trails, i, along, t + moved + i * LAP / TRAINS, LENGTH, PARTY * GAP + 7, (CARS - 1 - PARTY) * GAP + 7, path);
    trails.done();
  };
}
