// The Underground station belongs to the Goons, and so does the party car once you tune in to it. Three of them come through the back door, clear the
// carriage with their boots and put a DJ of their own behind the decks. They stay for as long as the station does. With films off, or through your
// own eyes, the same thing happens round you and you can walk about in it. Everything here is measured inside the carriage: +z is the front.
import { clamp, lerp, rng } from './core.js';
import { Jet, stride } from './jets.js';
import { dressed, figure } from './people.js';
import { crewman } from './goons.js';

const PI = Math.PI, CUTS = [0, 1.55, 3.1, 4.8, 6.35], SWAP = 6.35, END = 9.4, AGAIN = 60, DOOR = 2.5; // seconds. AGAIN: until they would do it once more
const ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
/* ---------- how they hold themselves. The numbers are in JOINTS, js/core.js ---------- */
const POSE = {
  folded(q, t, n) { const w = t * .8 + n * 3; q.fill(0); q[0] = -.5; q[3] = -.42; q[2] = -1.55; q[5] = -1.62; q[1] = -.28; q[4] = .3; q[13] = Math.sin(w) * .03; q[14] = .09; q[15] = -.09; q[16] = .05 + Math.sin(w * 1.3) * .04; q[17] = Math.sin(w * .5) * .4; },
  scared(q, t, n) { const s = Math.sin(t * 21 + n) * .05; q.fill(0); q[0] = -2.35 + s; q[3] = -2.35 - s; q[1] = .5; q[4] = -.5; q[2] = q[5] = -.75; q[6] = q[8] = -.2; q[7] = q[9] = .42; q[11] = -.14; q[14] = .1; q[15] = -.1; q[10] = -.03; },
  boot(q, k) { const out = ease((k - .4) / .22) * (1 - ease((k - .75) / .25)), up = ease(k / .4) * (1 - ease((k - .8) / .2)); q.fill(0); q[8] = -1.55 * up; q[9] = 1.75 * up * (1 - out) + .05; q[6] = .08; q[7] = .14; q[11] = -.42 * out - .1 * up; q[12] = .3 * out; q[0] = -.9; q[1] = .35; q[2] = -1.5; q[3] = -.3 + .5 * out; q[4] = -.6; q[5] = -1; q[20] = q[21] = 1; },
  shove(q, k) { const o = ease((k - .35) / .25); q.fill(0); q[0] = q[3] = -1.35; q[1] = .16; q[4] = -.16; q[2] = q[5] = -1.7 * (1 - o) - .08; q[11] = .12 + .26 * o; q[6] = -.55 * o; q[7] = .6 * o + .06; q[8] = .4 * o; q[9] = .12; q[10] = -.06 * o; },
  flail(q, t, n) { const s = Math.sin(t * 13 + n * 2), c = Math.cos(t * 11 + n); q.fill(0); q[0] = -1.7 + s; q[3] = -1.7 - s; q[1] = .9; q[4] = -.9; q[2] = q[5] = -.5; q[6] = -.7 + c * .6; q[8] = -.7 - c * .6; q[7] = .8 - c * .4; q[9] = .8 + c * .4; q[14] = .25; q[15] = -.25; },
  point(q, t) { stand(q, t); q[3] = -1.5; q[4] = -.12; q[5] = -.06; q[12] = .18; q[11] = .1; },
  decks(q, b, n = 1) { const s = Math.sin(PI * b), d = (.5 + .5 * Math.cos(2 * PI * b)) ** 1.4, up = ease(((b % 32) - 24) * 1.5) * (1 - ease(((b % 32) - 31) * 1.4)) * n; q.fill(0); q[0] = -.85 + s * .1; q[2] = -.75; q[1] = .16; q[3] = lerp(-.85 - s * .14, -2.75 + d * .3, up); q[4] = lerp(-.16, -.3, up); q[5] = lerp(-.7, -.4, up); q[6] = q[8] = -.06 - d * .06; q[7] = q[9] = .12 + d * .12; q[10] = -.02 * d; q[16] = .1 + d * .22; q[13] = s * .03; }
};
const stand = (q, t) => { q.fill(0); q[1] = .12; q[4] = -.12; q[2] = q[5] = -.2; q[14] = .06; q[15] = -.06; q[16] = Math.sin(t * 2) * .03; };

// car: from js/partycar.js. soft(): softer light.
export function createTakeover(car, { snd, hint, soft }) {
  const { root, env } = car, r = rng(88), made = [], all = Array.from({ length: 10 }, (_, i) => new Jet(i)), [boss, left, right, dj, old, ...riders] = all, gang = [boss, left, right]; let now = null, clock = 0, last = -1e9, door = 0, side = 1;
  for (const j of all) { root.add(j.group); j.mesh.layers.set(1); j.walk = 0; j.act = null; }
  const make = [() => crewman('bruiser', 0), () => crewman('lookout', 0), () => crewman('trigger', 1), () => crewman('bottler', 2, 'phones'), ...Array.from({ length: 6 }, (_, i) => () => { const d = dressed(['ukg', 'street', 'rave', 'synth', 'street', 'ukg'][i], r); return figure({ ...d, face: i % 2 ? 'orin' : 'vale', extra: [].concat(d.extra || []).filter(e => e !== 'none') }); })];
  const sew = () => { const i = made.length; if (i < make.length) { all[i].wear(make[i]()); all[i].lend(); made.push(1); } return i + 1 >= make.length; };
  const put = (j, x, z, face, act) => { j.p.set(x, 0, z); j.face = face; j.act = act; j.to = null; j.v = null; j.t = 0; j.spin = 0; j.tilt = 0; j.group.visible = true; }, walk = (j, x, z, speed, then, look = null) => { j.to = [x, z, speed, look]; j.then = then; };
  const act = (j, a, long = 9) => { j.act = a; j.t = 0; j.long = long; };
  const out = (j, x, y, z) => { j.v = [x, y, z]; j.to = null; act(j, 'flail'); snd.hit?.(.8); snd.whoosh?.(true); };
  function settle() { put(boss, -1.62, 5.3, PI - .25, 'folded'); put(left, 1.62, 5.3, PI + .25, 'folded'); right.hide(); right.act = null; put(dj, 0, 6.35, PI, 'decks'); for (const j of [old, ...riders]) { j.hide(); j.act = null; } }

  /* ---- what happens when. s: the side they throw people out on ---- */
  const S = () => side, SCRIPT = [
    [0, () => { const s = S(); put(boss, 0, -6.3, 0, 'stand'); put(left, -.5, -6.9, 0, 'stand'); put(right, .5, -6.9, 0, 'stand'); walk(boss, -s * .35, -3.1, 2.5, 'point'); walk(left, -s * .75, -4.6, 1.7, 'folded'); walk(right, s * .3, -4.9, 1.7, 'folded');
      put(riders[0], s * 1.45, -3.75, PI * .9, 'stand'); put(riders[1], -s * 1.45, -3.75, PI * 1.1, 'stand'); put(riders[2], s * 1.45, 0, PI, 'stand'); put(riders[3], -s * 1.45, 3.75, PI, 'stand'); put(riders[4], s * 1.45, 3.75, PI, 'stand'); put(old, 0, 6.35, PI, 'decks'); }],
    [.35, () => hint('\u201cParty\u2019s over. This is our car now. Everybody off.\u201d', 3.4)], [.75, () => { for (const j of riders) act(j, 'scared'); }], [1, () => { door = .01; snd.chime?.(); snd.noise?.('bandpass', 300, 900, 1.6, .16, .5); }],
    [1.05, () => { const s = S(); walk(riders[0], s * 1.15, -DOOR, 1.6, 'scared', -s * PI / 2); }], [1.45, () => walk(boss, -S() * .02, -DOOR, 2.4, 'stand', S() * PI / 2)], [1.72, () => act(boss, 'boot', .62)], [2, () => out(riders[0], S() * 7.5, 2.1, .3)],
    [1.7, () => { const s = S(); left.p.set(-s * 1.5, 0, -4.7); riders[1].p.set(-s * 1.3, 0, -3.8); }], [2.05, () => { const s = S(); walk(boss, s * 1.15, -1.05, 2.6, 'folded', s * PI / 2); walk(riders[1], s * 1.05, -DOOR, 3.6, 'scared', s * 2); walk(left, s * .3, -DOOR - .35, 3.7, 'shove', s * PI / 2); }], [2.72, () => act(left, 'shove', .5)], [2.88, () => out(riders[1], S() * 6.4, 1.5, .6)],
    [3.1, () => { car.clear(now.from, 'all'); const s = S(); put(right, 0, 1.2, 0, 'stand'); put(boss, -s * .95, 5, PI, 'stand'); put(left, s * 1.2, -1.2, 0, 'stand'); put(riders[2], s * .9, 1.3, 0, 'scared'); walk(riders[4], s * 1.2, DOOR, 2.4, 'scared', -s * PI / 2); walk(right, -s * .02, DOOR, 3, 'stand', s * PI / 2); walk(boss, -s * 1.3, 4.7, 2, 'shove', -s * PI); }],
    [3.42, () => act(right, 'boot', .62)], [3.7, () => out(riders[4], S() * 7.8, 2.4, 0)], [3.72, () => { const s = S(); walk(right, s * .75, .85, 2.6, 'point', s * .6); walk(riders[2], s * 1.7, DOOR - .3, 4.2, 'scared', s * PI / 2); walk(riders[3], s * 1, DOOR, 3.5, 'scared', s * PI / 2); walk(boss, 0, DOOR + .2, 3.5, 'shove', s * PI / 2); }],
    [4.1, () => out(riders[2], S() * 4.6, 1.9, 0)], [4.42, () => act(boss, 'shove', .5)], [4.56, () => out(riders[3], S() * 6.8, 1.7, 0)],
    [4.8, () => { const s = S(); put(boss, -s * 1.02, 6.5, s * PI / 2, 'folded'); put(left, -s * 1.45, 4.2, 0, 'folded'); put(right, -s * .55, 3.9, 0, 'point'); act(old, 'scared'); old.face = -s * PI / 2; }], [5.15, () => act(boss, 'boot', .7)], [5.46, () => { out(old, S() * 3.3, 3.5, -6.3); snd.notes?.([[900, 180, 0, .16], [260, 1100, .1, .12]], 'sawtooth', .035); }], [5.6, () => snd.cheer?.(.35)],
    [SWAP, () => { swap(); snd.boom?.(.5); snd.cheer?.(.9); hint(`${car.name('underground')}. New crew, new DJ, same train.`, 4); }]
  ];
  SCRIPT.sort((a, c) => a[0] - c[0]);
  function swap() { if (!now || now.swapped) return; now.swapped = true; door = 0; car.clear(now.from); car.clear('underground'); settle(); }
  function begin(from, film) { side = Math.random() < .5 ? 1 : -1; now = { t: 0, n: 0, from, film, swapped: false }; last = clock; for (const j of all) { j.hide(); j.act = null; } car.clear(from, [0, 9, 10, 11, 12, 13, 14]); }
  function finish() { if (!now) return; swap(); now = null; door = 0; }

  function play(j, dt, t, b, n) {
    if (!j.act) return; j.t += dt; const q = j.goal, was = j.act; let turn = null;
    if (j.v) { const v = j.v; j.p.x += v[0] * dt; j.p.y += v[1] * dt; j.p.z += v[2] * dt; const gone = Math.abs(j.p.x) > 2.3; v[1] += (gone && j.t > .45 ? 7 : -7.5) * dt; if (gone) { v[2] -= 13 * dt; v[0] *= Math.exp(-dt * .8); } if (!gone && j.p.y < .05) { j.p.y = .05; v[1] = 0; } if (Math.abs(j.p.x) < 1.9 && Math.abs(j.p.x + v[0] * .1) > 1.8 && Math.abs(Math.abs(j.p.z) - DOOR) > .8) j.p.z += (Math.sign(j.p.z) * DOOR - j.p.z) * .5; j.spin += dt * 5; j.tilt = -Math.min(1.9, j.t * 3.2); if (j.t > 1.7) { j.hide(); j.act = null; return; } }
    if (j.to) { const [x, z, speed, look] = j.to, dx = x - j.p.x, dz = z - j.p.z, l = Math.hypot(dx, dz), step = speed * dt; if (l <= step) { j.p.x = x; j.p.z = z; if (look !== null) j.face = j.face + wrap(look - j.face) * .6; j.to = null; if (j.act === was) { j.act = j.then; j.t = 0; j.long = 9; } if (look !== null) j.look = look; } else { j.p.x += dx / l * step; j.p.z += dz / l * step; j.walk += step * 3.1; turn = was === 'scared' && look !== null ? look : Math.atan2(dx, dz); } }
    else if (j.look != null) { turn = j.look; if (Math.abs(wrap(turn - j.face)) < .02) j.look = null; }
    if (turn !== null) j.face += wrap(turn - j.face) * (1 - Math.exp(-dt * 13));
    if (j.act === 'flail') POSE.flail(q, t, n); else if (j.act === 'boot' || j.act === 'shove') { POSE[j.act](q, clamp(j.t / j.long, 0, 1)); if (j.act === 'shove' && j.to) { stride(q, j.walk, t); q[0] = q[3] = -1.35; q[2] = q[5] = -.7; } if (j.t > j.long) act(j, 'stand'); }
    else if (j.act === 'decks') POSE.decks(q, b); else { if (POSE[j.act]) POSE[j.act](q, t, n); else stand(q, t); if (j.to) { const a = [q[0], q[1], q[2], q[3], q[4], q[5]]; stride(q, j.walk, t); if (j.act === 'scared') a.forEach((v, i) => { q[i] = v; }); } }
    j.show(dt, root, env);
  }
  return {
    all, get on() { return !!now; }, get film() { return !!now?.film; }, get t() { return now ? now.t : -1; }, get side() { return side; }, get door() { return door; }, get seat() { return { x: -side * 1.6, z: 0, face: side * PI / 2 }; },
    get dim() { return now ? clamp(Math.abs(now.t - SWAP) / (soft() ? .5 : .28), soft() ? .4 : .06, 1) : 1; }, // the lights dip once, as the carriage changes
    get look() { return !now ? null : now.swapped ? 'underground' : now.from; },
    ready: sew, may: () => made.length >= make.length && clock - last > AGAIN, begin, skip: finish, forget() { last = -1e9; },
    stop() { if (now) { car.clear(now.from); now = null; } door = 0; for (const j of all) { j.hide(); j.act = null; } },
    // look: what the carriage shows. b: the beat to nod to.
    update(dt, t, look, b, people) {
      clock += dt; if (now) { now.t += dt; while (now.n < SCRIPT.length && SCRIPT[now.n][0] <= now.t) SCRIPT[now.n++][1](); if (door > 0) door = Math.min(1, door + dt * 2.4); if (now.t >= END) finish(); }
      else if (look === 'underground' && people && made.length >= 4) { if (dj.act !== 'decks') settle(); } else if (dj.act || boss.act) for (const j of all) { j.hide(); j.act = null; }
      all.forEach((j, n) => play(j, dt, t, b, n));
    },
    // Five shots: down the aisle, one at each door, the booth, and then what became of it.
    frame(cam) {
      const { t } = now, s = side, i = CUTS.findLastIndex(c => t >= c), k = ease((t - CUTS[i]) / ((CUTS[i + 1] ?? END) - CUTS[i])); let e, l, fov = 60;
      if (i === 0) { e = [-s * .55, lerp(1.9, 1.7, k), lerp(1.7, .7, k)]; l = [0, 1.15, -5]; }
      else if (i === 1) { e = [-s * 1.72, 1.72, lerp(-.2, -.45, k)]; l = [s * 1.5, .95, -2.75]; fov = 66; }
      else if (i === 2) { e = [-s * 1.72, 1.6, lerp(.25, .5, k)]; l = [s * 1.5, .95, 2.85]; fov = 66; }
      else if (i === 3) { e = [-s * .1, lerp(1.75, 1.6, k), lerp(1.5, 1.9, k)]; l = [s * lerp(-.1, .35, k), 1.25, 6.3]; }
      else { e = [lerp(.5, 0, k), lerp(2.35, 1.85, k), lerp(-3.4, 1.7, k)]; l = [0, 1.45, 6]; }
      cam.position.set(...e); cam.up.set(0, 1, 0); cam.lookAt(...l); if (Math.abs(cam.fov - fov) > .1) { cam.fov = fov; cam.updateProjectionMatrix(); }
    }
  };
}
