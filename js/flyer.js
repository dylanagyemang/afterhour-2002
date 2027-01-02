// Hang in the air for a while and someone with a float pack comes over. They ask you to a club or a race, dressed for where
// they are heading. Say yes and they lead the way through the streets.
import * as THREE from 'three';
import { Beams, clamp, rgb } from './core.js';
import { dressed, figure } from './people.js';
import { Jet, flyPose } from './jets.js';
import { RUNS } from './runs.js';

const V = THREE.Vector3, any = a => a[Math.random() * a.length | 0];
/* ---------- clothes ---------- */
// What they say, and where the clothes come from. Every visit picks again.
export const STYLES = {
  ukg: { ask: ['MOTION is going off tonight. Two-step with me?', 'They are playing proper garage at MOTION. Coming?'] },
  dnb: { ask: ['Feel that bass? That\u2019s SUB:LEVEL. Come down with me.', 'SUB:LEVEL\u2019s shaking the pavement. You coming?'] },
  trance: { ask: ['The big one drops in ten minutes at ORBITAL. Fly with me?', 'ORBITAL. Hands up until sunrise. Are you in?'] },
  techno: { ask: ['WERK 9. No photos, no talking, just kick drums. Coming?', 'I\u2019m headed to WERK 9. Think you can keep up?'] },
  house: { ask: ['The floor lights up at PARALLELOGRAM. Come and dance!', 'Disco loops all night at PARALLELOGRAM. Shall we?'] },
  chill: { ask: ['SOFT RESET\u2019s got a rooftop pool. Wanna float for a bit?', 'You look relaxed already. SOFT RESET is even better. Follow me?'] },
  race: {}
};
export const outfit = id => { const o = dressed(id); return figure({ ...o, visor: !['shades', 'mask', 'glasses'].some(e => o.extra.includes(e)), ink: { ...o.ink, glass: o.ink.trim, glow: o.ink.trim } }); };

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
    const luck = Math.random(); if (luck < .22 && last !== 'tag') return { kind: 'tag', c: { id: 'tag' }, style: any(Object.keys(STYLES)), name: 'tag', say: any(['Two-minute game of tag. Wanna be our fourth?', 'We need one more for a game of tag. Are you fast enough?']) };
    const all = [...clubs.map(c => ['club', c]), ...RUNS.map(r => ['race', r]).sort((a, b) => Math.hypot(a[1].pad.x - p.x, a[1].pad.z - p.z) - Math.hypot(b[1].pad.x - p.x, b[1].pad.z - p.z)).slice(0, 1)];
    const wantRace = luck < .48, pick = all.filter(([k, c]) => c.id !== last && (k === 'race') === wantRace), [kind, c] = any(pick.length ? pick : all), way = route(W, p, goal(kind, c)); if (!way) return null;
    const style = kind === 'race' ? 'race' : c.id; return { way, kind, c, style, name: kind === 'race' ? 'the ' + c.name : c.name, say: kind === 'race' ? any([`Four racers. One spot left. You in for the ${c.name}?`, `We are one short for the ${c.name}. Want to race?`]) : any(STYLES[style].ask) };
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
