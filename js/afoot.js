// People who go through the Warren without a float pack: they run along the walkways, jump gaps, climb the walls and drop down to the next floor.
// Where that is possible is worked out in js/alleys.js. The points there that hang on a wall say which way it is.
import * as THREE from 'three';
import { clamp } from './core.js';
import { stride } from './jets.js';

const V = THREE.Vector3, CLIMB = 5.6, DROP = 15;
const tmp = new V(), dir = new V();

// Where to go next. sure: it is in plain sight. Otherwise they finish what they set out for, or they would waver between two ways.
export function aim(a, to, t, sure) { if (busy(a) || !sure && t - (a.aimed ?? -9) < 1.1 && t >= a.aimed && Math.hypot(a.goal.x - a.p.x, a.goal.z - a.p.z) > .7) return; if (!sure && a.goal.distanceToSquared(to) > .01) a.aimed = t; a.goal.copy(to); }

// On a wall nobody changes their mind before the next storey, or they would hang there dithering.
const busy = a => (a.way2 === 'climb' || a.way2 === 'fall') && Math.abs(a.goal.y - a.p.y) > .9 && Math.hypot(a.goal.x - a.p.x, a.goal.z - a.p.z) < 1;

// One step towards a.goal at a.speed. a: { p, v, jet }. free: is there room for a body at a point.
export function step(a, W, dt, free) {
  const p = a.p, v = a.v, to = a.goal, floor = W.floor(p.x, p.z, p.y + .5), up = p.y - floor, dx = to.x - p.x, dz = to.z - p.z, l = Math.hypot(dx, dz), dy = to.y - p.y, was = a.way2 || 'run'; let sp = Math.min(a.speed, l * 8), mode = 'run';
  if (dy > .8 && (l < .5 || was === 'climb')) { mode = 'climb'; sp = Math.min(2.5, l * 8); v.y = a.speed ? CLIMB * (a.speed > 10.5 ? 1.2 : 1) : 0; }
  else if (up > .5 && a.wall && Math.abs(dy) <= .9 && l < .6) { mode = 'climb'; v.y = dy * 5; } // holding on up there
  else if (up > .5 && dy < -.9 && l < 2.6) { mode = 'fall'; v.y = Math.max(-DROP, v.y - 26 * dt); sp = Math.min(4, l * 8); }
  else if (up > .5 && l > .4) { mode = was === 'climb' && up > 1 && l < 2.4 ? 'over' : 'leap'; v.y = clamp(dy * 5, -9, 6); if (a.speed) sp = Math.max(sp, 7); } // over a gap, or up over the edge
  else if (up > .5) { mode = 'fall'; v.y = Math.max(-DROP, v.y - 26 * dt); }
  else v.y = 0;
  const k = 1 - Math.exp(-dt * (mode === 'run' ? 9 : 14)); v.x += ((l > .02 ? dx / l * sp : 0) - v.x) * k; v.z += ((l > .02 ? dz / l * sp : 0) - v.z) * k;
  let over = false; // over something waist-high
  for (const c of ['x', 'z', 'y']) { tmp.copy(p); tmp[c] += v[c] * dt; if (free(tmp)) p[c] = tmp[c]; else { if (c !== 'y' && free(tmp.setY(tmp.y + .75))) p.copy(tmp); else if (c !== 'y' && mode !== 'climb' && free(tmp.setY(p.y + 1.45))) { p.y += 5 * dt; v.y = Math.max(0, v.y); over = true; } else v[c] = 0; } }
  const f = W.floor(p.x, p.z, p.y + .5); if (p.y < f || mode === 'run' && !over && p.y - f < .5) p.y = f; if (p.y <= f && v.y < 0) v.y = 0;
  a.way2 = mode; a.hang = mode === 'climb' || mode === 'over' ? 1 : 0; a.stepped = (a.stepped || 0) + (mode === 'climb' ? CLIMB * .55 : Math.hypot(v.x, v.z)) * dt * (Math.hypot(v.x, v.z) > 6 ? 1.75 : 2.9);
}
// Somebody who is moved by another player's game (js/room.js): only where they are and how fast is known, and this works out the rest. wall: which way the wall is there, if any.
export function guess(a, W, dt, wall) {
  const p = a.p, v = a.v, h = Math.hypot(v.x, v.z), up = p.y - W.floor(p.x, p.z, p.y + .5), climbs = up > .5 && (v.y > 3 && h < 3.2 || wall && Math.abs(v.y) < 1.5 && h < 1.5);
  a.way2 = climbs ? 'climb' : up > .6 ? h > 4.5 ? 'leap' : 'fall' : 'run'; a.wall = wall; a.hang = climbs ? 1 : 0; a.stepped = (a.stepped || 0) + (climbs ? CLIMB * .55 : h) * dt * (h > 6 ? 1.75 : 2.9);
}
// How that looks. Returns the way they face, or null if anything will do.
export function pose(a, q, t) {
  const sp = Math.hypot(a.v.x, a.v.z), w = a.stepped || 0, run = sp > 6;
  if (a.way2 === 'climb') { const s = a.v.y > .2 ? Math.sin(a.p.y * 2.9) : 0; q.fill(0); q[0] = -2.45 - s * .5; q[3] = -2.45 + s * .5; q[1] = .24; q[4] = -.24; q[2] = -.75 + s * .55; q[5] = -.75 - s * .55; q[6] = -.95 + s * .55; q[8] = -.95 - s * .55; q[7] = 1.55 - s * .5; q[9] = 1.55 + s * .5; q[14] = .22; q[15] = -.22; q[13] = s * .1; q[16] = -.35; q[20] = q[21] = .65; const n = a.wall; return n ? Math.atan2(n.x, n.z) : null; }
  if (a.way2 === 'side') { stride(q, w, t); const s = Math.sin(w), c = Math.cos(w); q[6] = -s * 1.05 - .15; q[8] = s * 1.05 - .15; q[7] = Math.max(0, c) * 1.5 + .1; q[9] = Math.max(0, -c) * 1.5 + .1; q[0] = s * .7; q[3] = -s * .7; q[1] = .55; q[4] = -.55; q[2] = q[5] = -1.1; q[11] = .16; q[20] = q[21] = .4; return sp > .8 ? Math.atan2(a.v.x, a.v.z) : null; }
  if (a.way2 === 'leap') { q.fill(0); q[6] = -1.15; q[7] = .5; q[8] = .6; q[9] = .9; q[0] = -.9; q[3] = .7; q[1] = .5; q[4] = -.5; q[2] = q[5] = -.6; q[11] = .25; q[20] = q[21] = .6; }
  else if (a.way2 === 'fall' || a.way2 === 'over') { q.fill(0); q[6] = -.7; q[7] = .9; q[8] = -.25; q[9] = .7; q[0] = q[3] = -1.1; q[1] = .7; q[4] = -.7; q[2] = q[5] = -.5; q[11] = .12; q[20] = q[21] = .4; }
  else if (sp < .5) stride(q, null, t);
  else { stride(q, w, t); if (run) { const s = Math.sin(w), c = Math.cos(w); q[6] = -s * .95; q[8] = s * .95; q[7] = Math.max(0, c) * 1.4 + .05; q[9] = Math.max(0, -c) * 1.4 + .05; q[0] = s * .85; q[3] = -s * .85; q[2] = q[5] = -1.5; q[11] = .22; q[10] = Math.abs(c) * .05 - .03; q[20] = q[21] = .8; } }
  return sp > .8 ? Math.atan2(a.v.x, a.v.z) : null;
}
