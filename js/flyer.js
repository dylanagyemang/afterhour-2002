// Hang in the air for a while and someone with a float pack comes over. They ask you to a club or a race, dressed for where
// they are heading. Say yes and they lead the way through the streets.
import * as THREE from 'three';
import { Beams, clamp, rgb } from './core.js';
import { bodyGeo } from './people.js';
import { Jet, flyPose } from './jets.js';
import { RUNS } from './runs.js';

const V = THREE.Vector3, any = a => a[Math.random() * a.length | 0];
const SKIN = ['#6b432c', '#8a5a3c', '#c58f6b', '#e6b795', '#4c2f20', '#a9714b'], HAIR = ['#15110f', '#15110f', '#3a2416', '#6b4a2c', '#c9a463'];

/* ---------- clothes ---------- */
// Small parts added to the body. Head parts belong to bone 1, the chest to 0, shins to 7 and 9.
const head = (g, f) => { g.part = 1; f(); g.home(); }, chest = f => (g, c) => { g.part = 0; f(g, c); };
const flatter = (g, f) => { g.mtx(new THREE.Matrix4().makeScale(1, 1, .62)); f(); g.home(); }; // the chest is wider than it is deep
const shins = f => (g, c) => { for (const s of [1, -1]) { g.part = s > 0 ? 7 : 9; f(g, s * .1, c); } };
const HATS = {
  none() {},
  cap: (g, c) => head(g, () => { g.cyl(0, 1.71, 1.815, -.015, .14, .105, 10, rgb(c.hat)); g.box(0, 1.715, .16, .18, .02, .14, rgb(c.hat)); }),
  back: (g, c) => head(g, () => { g.cyl(0, 1.71, 1.815, -.015, .14, .105, 10, rgb(c.hat)); g.box(0, 1.715, -.18, .18, .02, .13, rgb(c.hat)); }),
  bucket: (g, c) => head(g, () => g.cyl(0, 1.69, 1.84, -.01, .205, .125, 12, rgb(c.hat))),
  beanie: (g, c) => head(g, () => { g.cyl(0, 1.69, 1.75, -.012, .145, .145, 12, rgb(c.trim)); g.ball(0, 1.75, -.012, .138, 12, rgb(c.hat), 0, .9); }),
  straw: (g, c) => head(g, () => { g.cyl(0, 1.735, 1.75, -.01, .29, .28, 16, rgb('#d9b878')); g.cyl(0, 1.75, 1.86, -.01, .14, .115, 12, rgb('#d9b878')); g.cyl(0, 1.752, 1.785, -.01, .144, .14, 12, rgb(c.trim)); }),
  afro: (g, c) => head(g, () => g.ball(0, 1.76, -.045, .19, 12, rgb(c.hair), 0, .92)),
  buns: (g, c) => head(g, () => { for (const s of [1, -1]) { g.ball(s * .1, 1.85, -.02, .062, 8, rgb(c.hair)); g.cyl(s * .1, 1.79, 1.81, -.02, .05, .05, 8, rgb(c.trim), .8); } }),
  spikes: (g, c) => head(g, () => { for (let i = 0; i < 6; i++) g.box(0, 1.77 - Math.abs(i - 2) * .012, .08 - i * .042, .025, .14, .034, rgb(c.trim), .5); }),
  hood: (g, c) => head(g, () => { g.mtx(new THREE.Matrix4().makeTranslation(0, 1.66, -.02)); g.lathe([[.13, -.16], [.172, -.05], [.175, .06], [.13, .16], [0, .2]], 14, rgb(c.top), 0, { a0: .8, a1: 5.48 }); }),
  halo: (g, c) => head(g, () => { g.mtx(new THREE.Matrix4().makeTranslation(0, 1.93, -.02)); g.lathe([[.15, -.008], [.17, 0], [.15, .008]], 20, rgb(c.trim), 1.5); }),
  helmet: (g, c) => head(g, () => { g.ball(0, 1.675, -.01, .172, 14, rgb(c.hat)); g.mtx(new THREE.Matrix4().makeTranslation(0, 1.665, -.005)); g.lathe([[.165, -.05], [.182, 0], [.17, .055]], 14, rgb(c.trim), .6, { a0: -1.2, a1: 1.2 }); g.home(); g.part = 1; g.box(0, 1.85, -.03, .035, .03, .24, rgb(c.trim), .3); })
};
const MORE = {
  chain: chest(g => { flatter(g, () => g.cyl(0, 1.44, 1.465, 0, .225, .19, 12, rgb('#e8b83a'), .15)); g.box(0, 1.36, .152, .07, .07, .015, rgb('#e8b83a'), .2); }),
  harness: chest((g, c) => { for (const s of [1, -1]) g.box(s * .1, 1.05, .148, .035, .38, .02, rgb(c.trim), .25); for (const y of [1.1, 1.27]) flatter(g, () => g.cyl(0, y, y + .035, 0, .254, .254, 12, rgb('#08090a'))); }),
  bands: chest((g, c) => { [c.trim, c.hat, c.trim].forEach((h, i) => flatter(g, () => g.cyl(0, 1.12 + i * .09, 1.165 + i * .09, 0, .256, .256, 12, rgb(h), i === 1 ? 0 : .25))); }),
  open: chest((g, c) => { g.box(0, 1.08, .138, .1, .36, .02, rgb(c.skin)); }),
  beads: chest((g, c) => { for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; g.ball(Math.sin(a) * .15, 1.45 - .1 * Math.max(0, Math.cos(a)), Math.cos(a) * .15, .032, 6, rgb([c.trim, '#fff4e0', c.hat][i % 3]), .15); } }),
  fluffy: shins((g, x, c) => { for (let i = 0; i < 3; i++) g.cyl(x, .1 + i * .1, .21 + i * .1, 0, .165 - i * .012, .13 - i * .01, 10, rgb(c.trim), .35); }),
  stripes(g, c) { for (const s of [1, -1]) { g.part = s > 0 ? 6 : 8; g.box(s * .2, .53, 0, .012, .38, .05, rgb(c.trim), .2); g.part = s > 0 ? 7 : 9; g.box(s * .215, .12, 0, .012, .4, .05, rgb(c.trim), .2); g.part = s > 0 ? 2 : 4; g.box(s * .333, 1.14, 0, .012, .28, .04, rgb(c.trim), .2); } },
  pads(g, c) { for (const s of [1, -1]) { g.part = s > 0 ? 2 : 4; g.ball(s * .245, 1.43, 0, .125, 8, rgb(c.hat), 0, .7); g.part = s > 0 ? 7 : 9; g.box(s * .1, .4, .11, .15, .16, .06, rgb(c.hat)); } }
};
// What people wear to each place. Every visit picks again. cut: bare forearms or shins.
export const STYLES = {
  ukg: { top: ['#f2f6f7', '#1fae9e', '#12343c', '#df5da7'], legs: ['#f2f6f7', '#12343c', '#1b242b'], hat: ['#f2f6f7', '#12343c', '#28e6d5'], trim: ['#28e6d5', '#df5da7'], shoes: ['#ffffff'], hats: ['cap', 'back', 'bucket', 'none'], more: [['stripes', 'chain'], ['stripes'], ['chain']],
    ask: ['MOTION is going off tonight. Two-step with me?', 'They are playing proper garage at MOTION. Coming?'] },
  dnb: { top: ['#1c1620', '#3a2050', '#ff347e', '#4a5236'], legs: ['#15121a', '#4a5236', '#2b2630'], hat: ['#15121a', '#ff347e', '#4a5236'], trim: ['#ff347e', '#a9b3ff'], shoes: ['#ff347e', '#15121a'], hats: ['hood', 'beanie', 'bucket', 'hood'], more: [['harness'], [], ['stripes']],
    ask: ['Can you feel that bass? It is SUB:LEVEL. Come on down.', 'SUB:LEVEL, now. Your chest will thank you.'] },
  trance: { top: ['#e8e4ff', '#6845ff', '#00c98d', '#17245c'], legs: ['#e8e4ff', '#17245c', '#6845ff'], hat: ['#e8e4ff', '#00dcff'], trim: ['#00ffad', '#a58aff', '#00dcff'], shoes: ['#ffffff', '#00ffad'], hats: ['buns', 'spikes', 'halo', 'halo'], more: [['fluffy'], ['fluffy', 'beads'], ['fluffy', 'bands']], cut: ['arms', ''],
    ask: ['The big one drops in ten minutes at ORBITAL. Fly with me?', 'ORBITAL. Hands up until sunrise. Are you in?'] },
  techno: { top: ['#0b0c0e', '#17191c', '#2a2c2f'], legs: ['#0b0c0e', '#121316'], hat: ['#0b0c0e', '#3a0c0c'], trim: ['#ff1a1a', '#c8ccd0'], shoes: ['#0b0c0e'], hats: ['none', 'beanie', 'hood', 'spikes'], more: [['harness'], ['harness', 'pads'], ['chain']], cut: ['', 'arms'],
    ask: ['WERK 9. No photos, no talking, just kick drums. Coming?', 'I am off to WERK 9. You look like you could handle it.'] },
  house: { top: ['#ff4a3a', '#ffd21a', '#1fb4ff', '#6de84a', '#fff4e0'], legs: ['#fff4e0', '#1246c8', '#8a3a1c', '#ffd21a'], hat: ['#ffd21a', '#1246c8', '#ff4a3a'], trim: ['#ffd21a', '#ff4a3a', '#1fb4ff'], shoes: ['#ffffff', '#ff4a3a'], hats: ['afro', 'afro', 'bucket', 'cap'], more: [['bands'], ['open', 'chain'], ['beads']], cut: ['', 'arms'],
    ask: ['The floor lights up at PARALLELOGRAM. Come and dance!', 'Disco loops all night at PARALLELOGRAM. Shall we?'] },
  chill: { top: ['#fff4e0', '#8fd8e8', '#ff9a5a', '#cfe8b0'], legs: ['#d8c8a8', '#4a8aa0', '#fff4e0'], hat: ['#ff9a5a', '#c9f02e'], trim: ['#ff9a5a', '#38dcff', '#ff7a9a'], shoes: ['#c79a5a'], hats: ['straw', 'straw', 'bucket', 'none'], more: [['beads', 'open'], ['open'], ['beads']], cut: ['both', 'legs', 'arms'],
    ask: ['There is a pool on the roof at SOFT RESET. Come and float about?', 'You look relaxed already. SOFT RESET is even better. Follow me?'] },
  race: { top: ['#f4f7f8', '#ff5a2a', '#1246c8', '#e2231a', '#17191c'], legs: ['#17191c', '#f4f7f8', '#2a2c2f'], hat: ['#f4f7f8', '#ff5a2a', '#1246c8', '#17191c'], trim: ['#22d8ff', '#ffd21a', '#c9f02e', '#ff4fd0'], shoes: ['#17191c', '#ff5a2a'], hats: ['helmet'], more: [['bands', 'pads'], ['stripes', 'pads'], ['bands', 'stripes']] }
};
export function outfit(id) {
  const s = STYLES[id], c = { top: any(s.top), legs: any(s.legs), hat: any(s.hat), trim: any(s.trim), shoes: any(s.shoes), skin: any(SKIN), hair: any(HAIR), hats: any(s.hats), more: any(s.more), cut: s.cut ? any(s.cut) : '' };
  const swap = { '#e9eff2': c.top, '#22303a': c.legs, '#8a5a3c': c.skin, '#15110f': c.hats === 'beanie' ? c.hat : c.hair, '#c9f02e': c.trim, '#ff6410': c.shoes, '#ff8a2a': c.trim, '#35e0ff': c.trim, '#93a7b1': c.top }, from = Object.keys(swap).map(rgb), to = Object.values(swap).map(rgb);
  let own = 0; const g = bodyGeo(true, g => { own = g.p.length / 3; HATS[c.hats](g, c); for (const m of c.more) MORE[m](g, c); }), a = g.attributes.aCol, part = g.attributes.aPart, bare = rgb(c.skin);
  for (let i = 0; i < own; i++) { // recolour the plain suit
    const k = from.findIndex(q => Math.abs(a.getX(i) - q[0]) + Math.abs(a.getY(i) - q[1]) + Math.abs(a.getZ(i) - q[2]) < .004); if (k < 0) continue;
    const p = part.getX(i), skin = k === 0 && (p === 3 || p === 5) && /arms|both/.test(c.cut) || k === 1 && (p === 7 || p === 9) && /legs|both/.test(c.cut); a.setXYZ(i, ...(skin ? bare : to[k]));
  }
  g.userData = c; return g;
}

/* ---------- finding the way ---------- */
const LINES = [-294, -210, -126, -42, 42, 126, 210, 294], LEVELS = [24, 34, 46, 62];
export function open(W, a, b) { // room for a body all the way from a to b
  const n = Math.max(1, Math.ceil(a.distanceTo(b) / 1.2)), dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, sx = dz / l * .7, sz = -dx / l * .7;
  for (let i = 0; i <= n; i++) { const k = i / n, x = a.x + dx * k, y = a.y + (b.y - a.y) * k, z = a.z + dz * k; if (W.solid(x, y + .3, z) || W.solid(x, y + 1.7, z) || (i && (W.solid(x + sx, y + 1, z + sz) || W.solid(x - sx, y + 1, z - sz)))) return false; }
  return true;
}
// Where each trip ends: a point over the street (gate) and the way in from there.
function goal(kind, c) {
  if (kind === 'race') return c.id === 'city' ? { gate: [42, -21], tail: [new V(27, 3, -21), new V(c.pad.x + 1.6, c.pad.y + .5, c.pad.z)] } : { gate: [-278, 126], tail: [new V(-278, 4, 131), new V(-278, c.pad.y + .5, c.pad.z - 1.6)] };
  const at = (x, y, z) => c.W(x, y, z, new V()), out = at(0, 0, 42);
  if (c.roof) return { gate: [out.x, out.z], over: c.roof + 9, tail: [at(5, 7, 22), at(5, .5, 16), at(5, .02, 14)] };
  return { gate: [out.x, out.z], tail: [at(0, 1.2, 30), at(0, .7, 22), at(0, .7, 17), at(8.6, .6, 16), at(8.6, .5, 11), at(5, .17, 8)] };
}
function route(W, from, to) {
  let best = null; const far = LINES.flatMap(x => LINES.map(z => [x, z])), [gx, gz] = to.gate;
  for (const h of LEVELS) {
    const node = far.map(([x, z]) => new V(x, h, z)), gate = new V(gx, h, gz), end = to.over ? [gate, new V(gx, to.over, gz)] : [gate]; if (!open(W, end.at(-1), to.tail[0]) || (to.over && !open(W, ...end))) continue;
    // Onto this level: straight there, or up over whatever is in the way first.
    const near = [...node, gate].map((q, i) => [q.distanceTo(from), i]).sort((a, b) => a[0] - b[0]).slice(0, 7), start = new Map();
    for (let y = from.y; !start.size && (y === from.y || y < 210); y += 9) {
      const up = new V(from.x, y, from.z), rise = y > from.y ? [up] : []; if (rise.length && !open(W, from, up)) break;
      for (const [, i] of near) { const q = i === 64 ? gate : node[i]; if (open(W, up, q)) start.set(i, [rise, from.distanceTo(up) + up.distanceTo(q)]); }
      // Boxed in: along an alley to the next street, or over the roofs and down.
      if (!start.size) for (const [, i] of near) { const q = i === 64 ? gate : node[i]; for (const over of [new V(q.x, y, from.z), new V(from.x, y, q.z), new V(q.x, y, q.z)]) if (open(W, up, over) && open(W, over, q)) { start.set(i, [[...rise, over], from.distanceTo(up) + up.distanceTo(over) + over.distanceTo(q)]); break; } }
    }
    if (!start.size) continue;
    const cost = new Array(65).fill(1e9), prev = new Array(65).fill(-1), shut = new Set(); for (const [i, [, d]] of start) cost[i] = d;
    const links = i => { const [x, z] = i === 64 ? to.gate : far[i], o = []; far.forEach(([a, b], j) => { if (j !== i && ((a === x && Math.abs(b - z) <= 84) || (b === z && Math.abs(a - x) <= 84))) o.push(j); }); if (i < 64 && ((x === gx && Math.abs(z - gz) <= 84) || (z === gz && Math.abs(x - gx) <= 84))) o.push(64); return o; };
    for (;;) {
      let i = -1; for (let k = 0; k < 65; k++) if (!shut.has(k) && cost[k] < 1e9 && (i < 0 || cost[k] < cost[i])) i = k; if (i < 0 || i === 64) break; shut.add(i);
      for (const j of links(i)) { const a = node[i], b = j === 64 ? gate : node[j], d = cost[i] + a.distanceTo(b); if (d < cost[j] && open(W, a, b)) { cost[j] = d; prev[j] = i; } }
    }
    if (cost[64] === 1e9 || (best && best.cost <= cost[64])) continue;
    const mid = []; let i = 64; for (; prev[i] >= 0; i = prev[i]) mid.unshift(i === 64 ? gate : node[i]); mid.unshift(i === 64 ? gate : node[i]);
    best = { cost: cost[64], points: [from.clone(), ...start.get(i)[0], ...mid, ...end.slice(1), ...to.tail] };
  }
  return best && smooth(best.points);
}
function smooth(P) { // round corners, a point about every half metre
  const raw = [P[0]]; for (let i = 1; i < P.length - 1; i++) { const a = P[i - 1], c = P[i], b = P[i + 1], r = Math.min(9, a.distanceTo(c) * .4, c.distanceTo(b) * .4); if (r < .3) { raw.push(c); continue; } const u = a.clone().sub(c).setLength(r).add(c), w = b.clone().sub(c).setLength(r).add(c); for (let k = 0; k <= 8; k++) { const t = k / 8; raw.push(u.clone().multiplyScalar((1 - t) ** 2).addScaledVector(c, 2 * t * (1 - t)).addScaledVector(w, t * t)); } } raw.push(P.at(-1));
  const out = []; let left = 0; for (let i = 1; i < raw.length; i++) { const l = raw[i].distanceTo(raw[i - 1]); let s = left; for (; s < l; s += .5) out.push(raw[i - 1].clone().lerp(raw[i], s / l)); left = s - l; } out.push(P.at(-1).clone()); return out;
}

/* ---------- the visitor ---------- */
export function createFlyer(scene, clubs, { hint, dance, race, tag }) {
  const jet = new Jet(0), TAIL = 34, glow = new Beams(TAIL), trail = [], tc = new THREE.Color(), tmp = new V(), dir = new V(); scene.add(glow.mesh); glow.mesh.visible = false;
  let state = 'none', idle = 0, need = 15 + Math.random() * 15, trip = null, last = '', path = null, s = 0, v = 0, clock = 0, home = new V(), spot = new V(), calls = 0, told = false;
  const rest = (a = 15, b = 30) => { idle = 0; need = a + Math.random() * (b - a); }, set = q => { state = q; clock = 0; };
  const gone = () => { jet.hide(); glow.mesh.visible = false; trail.length = 0; path = null; set('none'); };
  function face(x, z, dt, k = 6) { const a = Math.atan2(x, z), turn = Math.atan2(Math.sin(a - jet.face), Math.cos(a - jet.face)); jet.face += turn * Math.min(1, dt * k); return turn; }
  function plan(W, p) { // somewhere they can really take you from here
    const luck = Math.random(); if (luck < .22 && last !== 'tag') return { kind: 'tag', c: { id: 'tag' }, style: any(Object.keys(STYLES)), name: 'tag', say: any(['Tag? Two minutes, three of us and you.', 'We need one more for a game of tag. Are you fast enough?']) };
    const all = [...clubs.map(c => ['club', c]), ...RUNS.map(r => ['race', r]).sort((a, b) => Math.hypot(a[1].pad.x - p.x, a[1].pad.z - p.z) - Math.hypot(b[1].pad.x - p.x, b[1].pad.z - p.z)).slice(0, 1)];
    const wantRace = luck < .48, pick = all.filter(([k, c]) => c.id !== last && (k === 'race') === wantRace), [kind, c] = any(pick.length ? pick : all), way = route(W, p, goal(kind, c)); if (!way) return null;
    const style = kind === 'race' ? 'race' : c.id; return { way, kind, c, style, name: kind === 'race' ? 'the ' + c.name : c.name, say: kind === 'race' ? any([`You, me and two others round the ${c.name}. Are you quick?`, `We are one short for the ${c.name}. Want to race?`]) : any(STYLES[style].ask) };
  }
  function arrive(W, pl) { // comes in from somewhere open, and in sight when there is room for it
    const f = new V(-Math.sin(pl.yaw), 0, -Math.cos(pl.yaw)), r = new V(-f.z, 0, f.x), p = pl.p;
    const next = [[2.7, 1.5], [2.7, -1.5], [1.6, 2.2], [1.6, -2.2], [0, 2.6], [0, -2.6], [2.6, 0]].map(([a, b]) => p.clone().addScaledVector(f, a).addScaledVector(r, b)).find(q => open(W, p, q)); if (!next) return false;
    for (const d of [48, 30, 16]) for (let i = 0; i < 14; i++) { const a = pl.yaw + Math.PI + (Math.random() - .5) * (i < 9 ? 1.7 : 6.2), e = Math.random() * .5, q = new V(p.x + Math.sin(a) * d, p.y + e * d * .5, p.z + Math.cos(a) * d); if (!open(W, q, next)) continue; spot.copy(next); home.copy(q); return true; }
    return false;
  }
  function wave(t) { jet.goal[3] = -2.75; jet.goal[4] = -.35 + Math.sin(t * 8) * .3; jet.goal[5] = -.35; }
  function streaks(W, on) {
    glow.mesh.visible = on || trail.length > 1; if (!glow.mesh.visible) return;
    tmp.copy(jet.p); tmp.y += 1; if (on && (!trail.length || trail[0].distanceTo(tmp) > 1.1)) { trail.unshift(tmp.clone()); if (trail.length > TAIL) trail.pop(); } else if (!on) trail.pop();
    for (let i = 0; i < TAIL; i++) { const a = i ? trail[i - 1] : tmp, b = trail[i]; if (!b) { glow.set(i, tmp, dir.set(0, 1, 0), 0, 0, 0, tc, 0); continue; } dir.subVectors(b, a); const l = dir.length(); if (l > 0) dir.divideScalar(l); const k = 1 - i / TAIL; glow.set(i, a, dir, l * 1.45, .34 * k + .03, .34 * k + .03, tc, .95 * k); } glow.done();
  }
  return {
    jet, get state() { return state; }, get trip() { return trip; }, get path() { return path; }, get asking() { return state === 'ask' && trip; }, get idle() { return idle; }, get need() { return need; }, gone, rest,
    get dot() { return state === 'lead' ? { p: jet.p, col: jet.mesh.geometry.userData.trim } : null; },
    accept(W) {
      if (state !== 'ask') return; if (trip.kind === 'tag') { const look = jet.mesh.geometry, p = jet.p.clone(); jet.lend(); gone(); rest(35, 60); return tag({ look, p }); }
      path = route(W, jet.p, goal(trip.kind, trip.c)) || [jet.p.clone(), ...trip.way]; s = 0; v = 0; trail.length = 0; told = false; set('lead'); hint(`Follow the trail to ${trip.name}. They wait if you fall behind.`, 5); },
    // free: you are out in the city, in the air and not busy. here: this level can be seen at all.
    update(dt, t, W, pl, club, free, here) {
      if (state !== 'none' && (!here || jet.p.distanceTo(pl.p) > 260)) { gone(); rest(); }
      if (state === 'none') {
        if (!free || pl.v.length() > .9) { idle = 0; return; }
        if ((idle += dt) < need) return;
        const next = plan(W, pl.p); if (!next || !arrive(W, pl)) { idle = need - 1.5; if (++calls > 8) { calls = 0; rest(); } return; } // boxed in here: look again, then give it a rest
        calls = 0; trip = next; last = trip.c.id; jet.wear(outfit(trip.style)); tc.set(jet.mesh.geometry.userData.trim); jet.p.copy(home); jet.face = Math.atan2(spot.x - home.x, spot.z - home.z); v = 0; set('come');
      }
      clock += dt; const gap = jet.p.distanceTo(pl.p); let roll = 0, spin = 0, parent = scene, env = null, trailOn = false;
      if (state === 'come' || state === 'ask') {
        const d = spot.distanceTo(jet.p), go = state === 'come' ? Math.min(17, d * 1.5 + .4) : 0; v += (go - v) * Math.min(1, dt * 5);
        if (d > .02 && go) jet.p.addScaledVector(tmp.subVectors(spot, jet.p).divideScalar(d), Math.min(d, v * dt)); flyPose(jet.goal, v, t); roll = clamp(-face(...(d > 5 ? [spot.x - jet.p.x, spot.z - jet.p.z] : [pl.p.x - jet.p.x, pl.p.z - jet.p.z]), dt), -.5, .5); trailOn = v > 6;
        if (state === 'come') { if (d < 9) wave(t); if (!free || spot.distanceTo(pl.p) > 14) set('leave'); else if (d < .25) { set('ask'); hint('\u201c' + trip.say + '\u201d', 9); } }
        else { if (clock < 1.4) wave(t); else { jet.goal[0] = -1 + Math.sin(t * 2.3) * .2; jet.goal[2] = -1.1; } jet.p.y += Math.cos(t * 1.7) * .1 * dt; if (clock > 16 || gap > 13 || !free) { if (free && clock > 16) hint('\u201cNo worries. See you out there.\u201d', 3); set('leave'); } }
      } else if (state === 'leave') { // back the way they came
        const d = home.distanceTo(jet.p); v += (20 - v) * Math.min(1, dt * 1.6); if (d > .1) jet.p.addScaledVector(tmp.subVectors(home, jet.p).divideScalar(d), Math.min(d, v * dt)); flyPose(jet.goal, v, t); if (clock < 1) wave(t); face(home.x - jet.p.x, home.z - jet.p.z, dt, 4); trailOn = true; if (d < 1 || clock > 9) { gone(); rest(35, 60); return; }
      } else if (state === 'lead') {
        const n = path.length - 1, left = (n - s) / 2, mine = path[n].distanceTo(pl.p), ahead = mine < path[n].distanceTo(jet.p) - 3, near = ahead ? 6 : gap, inside = left < (trip.kind === 'club' ? 24 : 4);
        let go = clamp(36 - near * .95, 0, near < 14 ? Math.max(24, Math.min(66, pl.v.length() * 1.08)) : 30); go = Math.min(go, left * 1.1 + 1.6, inside ? 7 : 66); if (inside && near > 24) go = 0; // waits at the door
        for (const k of [10, 24]) { const a = path[Math.min(n, Math.round(s) + k)], b = path[Math.min(n, Math.round(s) + k + 6)], c = path[Math.round(s)]; if (go > 26 && a !== b && tmp.subVectors(a, c).normalize().dot(dir.subVectors(b, a).normalize()) < .8) go = 26; } // eases off for a corner
        v += (go - v) * Math.min(1, dt * 2.5); s = Math.min(n, s + v * dt * 2); const i = Math.floor(s), q = path[i], w = path[Math.min(n, i + 1)]; jet.p.lerpVectors(q, w, s - i); const to = path[Math.min(n, i + 5)];
        flyPose(jet.goal, v, t); if (v < 2 && left > 2) { face(pl.p.x - jet.p.x, pl.p.z - jet.p.z, dt); wave(t); } else { clock = 0; if (Math.hypot(to.x - jet.p.x, to.z - jet.p.z) > .3) roll = clamp(-face(to.x - jet.p.x, to.z - jet.p.z, dt) * 1.4, -.7, .7); }
        trailOn = !inside; if (clock > 45) { set('leave'); home.copy(jet.p).y += 60; } // no one is coming
        else if (s >= n) { set('there'); if (trip.kind === 'race') hint('\u201cHere we are. Get ready.\u201d', 2.5); }
      } else if (state === 'there') {
        if (trip.kind === 'race') { flyPose(jet.goal, 0, t); face(pl.p.x - jet.p.x, pl.p.z - jet.p.z, dt); if (gap > 18) { wave(t); if (clock > 40) { gone(); rest(35, 60); return; } } else if (clock > 1.6) { const { c } = trip, look = jet.mesh.geometry; jet.lend(); gone(); rest(35, 60); race(c, look); return; } }
        else { spin = dance(jet.goal, trip.c.id); if (club === trip.c && !told) { told = true; hint('\u201cMade it! See you on the floor.\u201d', 3.5); } if (club === trip.c && gap < 9) face(pl.p.x - jet.p.x, pl.p.z - jet.p.z, dt, 2); if (gap > 90) { gone(); rest(); return; } }
      }
      const at = clubs.find(c => c.inside(jet.p)); env = at ? at.env : null; const lean = state === 'there' ? 0 : clamp(v / 24, 0, 1) * 1.25; jet.tilt += (lean - jet.tilt) * Math.min(1, dt * 4); jet.show(dt, parent, env, spin, roll); streaks(W, trailOn);
    }
  };
}
