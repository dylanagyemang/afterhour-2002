// How you dance. The song's speed decides which moves there are: slow songs sway and roll, house steps and jacks, garage and trance shuffle
// and throw their hands up, drum & bass and hard techno skank and kick. A move lasts eight beats and melts into the next one. Arms and heads
// come a little after the body, and the hips sink exactly as far as the knees bend, so the feet stay on the floor.
import { JOINTS, clamp, lerp } from './core.js';

const PI = Math.PI, sin = Math.sin, max = Math.max, smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const S = (b, late = 0) => sin(PI * (b - late)), half = (b, late = 0) => sin(PI / 2 * (b - late)); // once there and back in two beats, or in four
const down = (b, late = 0) => (.5 + .5 * Math.cos(2 * PI * (b - late))) ** 1.4; // the bounce: lowest on the beat, soft at both ends
const lift = x => max(0, x) ** 1.25; // one foot at a time
// Joints, see JOINTS in js/core.js: arms 0 1 2 and 3 4 5 (forward, out, elbow), legs 6 7 and 8 9 (thigh, knee), 11 lean, 12 turn, 13 hips to the
// side, 14 15 legs apart, 16 nod, 17 look, 20 21 fists, 22 23 wrists. The right side counts outwards as minus.
const arms = (q, a, o, e, A, O, E) => { q[0] = a; q[1] = o; q[2] = e; q[3] = A; q[4] = -O; q[5] = E; }, legs = (q, t, k, T, K, o = .05, O = .05) => { q[6] = t; q[7] = k; q[8] = T; q[9] = K; q[14] = o; q[15] = -O; }, hands = (q, g, G = g) => { q[20] = g; q[21] = G; };
const MOVES = {
  /* slow */
  sway(q, b) { const s = half(b), l = half(b, .5), d = down(b) * .1; legs(q, -.1 - d - lift(-s) * .16, .2 + d * 2 + lift(-s) * .34, -.1 - d - lift(s) * .16, .2 + d * 2 + lift(s) * .34, .1, .1); q[13] = s * .085; q[12] = -s * .16; arms(q, -.35 + l * .3, .22 + lift(l) * .25, -.95 - l * .2, -.35 - l * .3, .22 + lift(-l) * .25, -.95 + l * .2); q[16] = .06 + down(b, .15) * .1; q[17] = l * .3; hands(q, .35); },
  roll(q, b) { const s = S(b / 1), c = S(b, .35), e = S(b, .7); legs(q, -.24 - s * .12, .48 + s * .24, -.24 - s * .12, .48 + s * .24, .12, .12); q[11] = .07 + c * .13; q[16] = e * .2; q[13] = half(b) * .05; q[12] = half(b, .3) * .12; arms(q, -.85 - c * .22, .3, -1.25 + e * .3, -.85 - c * .22, .3, -1.25 + e * .3); hands(q, .3); },
  wave(q, b) { const s = half(b), l = half(b, .45), m = half(b, .9), d = down(b); legs(q, -.12 - d * .08, .24 + d * .16, -.12 - d * .08, .24 + d * .16, .12, .12); q[13] = s * .09; q[12] = l * .1; arms(q, -2.65 + l * .12, .28 + l * .42, -.42 - m * .3, -2.65 - l * .12, .28 - l * .42, -.42 + m * .3); q[22] = m * .4; q[23] = m * .4; q[16] = -.1; q[17] = -l * .3; hands(q, .1); },
  stroll(q, b) { const s = S(b / 2), l = S(b / 2, .6), d = down(b); legs(q, -.1 - lift(s) * .3, .16 + lift(s) * .62 + d * .1, -.1 - lift(-s) * .3, .16 + lift(-s) * .62 + d * .1, .06 + lift(s) * .22, .06 + lift(-s) * .22); q[13] = -s * .06; q[12] = l * .2; arms(q, -.55 - l * .5, .16, -1.05 - lift(l) * .35, -.55 + l * .5, .16, -1.05 - lift(-l) * .35); q[16] = d * .12; q[17] = l * .25; hands(q, .5); },
  /* house and everything about that fast */
  touch(q, b) { const s = half(b), l = half(b, .35), d = down(b); legs(q, -.1 - d * .12, .2 + d * .24, -.1 - d * .12, .2 + d * .24, .08 + lift(s) * .34, .08 + lift(-s) * .34); q[13] = -s * .085; q[12] = s * .14; q[11] = .05; arms(q, -.9 - lift(l) * .5, .25 + lift(l) * .5, -1.35 + lift(l) * .7, -.9 - lift(-l) * .5, .25 + lift(-l) * .5, -1.35 + lift(-l) * .7); q[16] = down(b, .1) * .16; q[17] = l * .35; hands(q, .55); },
  jack(q, b) { const c = S(b * 2, .1), e = S(b * 2, .4), s = S(b), l = S(b, .2); legs(q, -.22 - lift(s) * .22, .44 + lift(s) * .3, -.22 - lift(-s) * .22, .44 + lift(-s) * .3, .12, .12); q[11] = .1 + c * .1; q[16] = e * .16; q[13] = s * .04; arms(q, -1.05 - e * .24 + l * .2, .34, -1.45 + e * .28, -1.05 - e * .24 - l * .2, .34, -1.45 + e * .28); q[12] = l * .1; hands(q, .75); },
  point(q, b) { const s = half(b), up = smooth(.5 + half(b, .15) * 1.1), l = half(b, .3), d = down(b); legs(q, -.12 - lift(-s) * .24, .2 + lift(-s) * .5 + d * .1, -.1 - d * .05, .18 + d * .12, .12, .16); q[13] = s * .09; q[12] = .16 - l * .22; arms(q, .12, .72, -1.25, lerp(-.5, -2.75, up), lerp(-.34, .5, up), lerp(-.35, -.08, up)); q[16] = lerp(.12, -.16, up); q[17] = lerp(.35, -.4, up); hands(q, .7, .45); },
  clap(q, b) { const s = S(b), l = S(b, .12), c = max(0, -Math.cos(PI * b + 0)) ** 2.2, d = down(b); legs(q, -.1 - lift(s) * .34, .18 + lift(s) * .72, -.1 - lift(-s) * .34, .18 + lift(-s) * .72, .08, .08); q[13] = -s * .06; q[12] = l * .1; const o = lerp(.5, -.2, c); arms(q, -1.35 - c * .3, o, -.95 + c * .2, -1.35 - c * .3, o, -.95 + c * .2); q[16] = d * .18; hands(q, .05); },
  /* garage, trance and techno */
  step2(q, b) { const s = S(b), t = S(b * 2, .1), l = S(b, .22); legs(q, -.14 - lift(s) * .5, .2 + lift(s) * .95 + lift(t) * .1, -.14 - lift(-s) * .5, .2 + lift(-s) * .95 + lift(t) * .1, .06 + lift(s) * .2, .06 + lift(-s) * .2); q[13] = -s * .07; q[12] = l * .24; q[11] = .08; arms(q, -.95 + l * .62, .2, -1.45 + l * .25, -.95 - l * .62, .2, -1.45 - l * .25); q[16] = down(b, .1) * .14; q[17] = -l * .2; hands(q, .7); },
  shuffle(q, b) { const s = S(b), u = lift(s), v = lift(-s), l = S(b, .15); legs(q, -.95 * u + .3 * v, .14 + 1.35 * u + .12 * v, -.95 * v + .3 * u, .14 + 1.35 * v + .12 * u); q[11] = .12; q[13] = -s * .03; q[12] = l * .16; arms(q, -.75 + l * .75, .14, -1.55, -.75 - l * .75, .14, -1.55); q[16] = .05 + down(b, .12) * .1; hands(q, .8); },
  charleston(q, b) { const s = S(b), u = lift(s), v = lift(-s), l = S(b, .2); legs(q, -.16 - u * .2, .3 + u * .5, -.16 - v * .2, .3 + v * .5, .06 + u * .55, .06 + v * .55); q[18] = -u * .4; q[19] = -v * .4; q[13] = -s * .07; q[12] = s * .28; arms(q, -.6 + l * .35, .3 + v * .5, -1.2, -.6 - l * .35, .3 + u * .5, -1.2); q[17] = -s * .2; hands(q, .3); },
  hands(q, b) { const d = down(b), up = 1 - d, l = half(b, .3), w = S(b, .2); legs(q, -.1 - d * .22, .16 + d * .46, -.1 - d * .22, .16 + d * .46, .13, .13); q[10] = up * .05; q[13] = half(b) * .05; q[12] = l * .1; arms(q, -2.7 - up * .12 + w * .1, .34 + l * .16, -.5 - d * .55, -2.7 - up * .12 - w * .1, .34 - l * .16, -.5 - d * .55); q[16] = -.18 + d * .12; hands(q, .1); },
  stomp(q, b) { const s = half(b), k = S(b), d = down(b, .04), l = S(b, .18); legs(q, -.16 - lift(k) * .52, .28 + lift(k) * .74, -.16 - lift(-k) * .52, .28 + lift(-k) * .74, .13, .13); q[11] = .12 + d * .08; q[13] = -k * .06; q[12] = l * .2; const f = lift(l), g = lift(-l); arms(q, -1.15 - f * 1.35, .22, -1.75 + f * 1.25, -1.15 - g * 1.35, .22, -1.75 + g * 1.25); q[16] = d * .24; q[17] = s * .2; hands(q, 1); },
  /* drum & bass and hard techno: b is half the beat of the song, so twice as much happens in it */
  skank(q, b) { const s = S(b), t = down(b * 2, .05), l = S(b, .16); legs(q, -.2 - lift(s) * .7, .3 + lift(s) * 1.05 + t * .08, -.2 - lift(-s) * .7, .3 + lift(-s) * 1.05 + t * .08, .08 + lift(-s) * .24, .08 + lift(s) * .24); q[11] = .16; q[13] = -s * .06; q[12] = l * .3; arms(q, -1.2 + l * .55, .24, -1.5 - l * .3, -1.2 - l * .55, .24, -1.5 + l * .3); q[16] = t * .16; hands(q, .85); },
  hakken(q, b) { const s = S(b * 2), u = lift(s), v = lift(-s), l = S(b * 2, .15), m = half(b); legs(q, -.12 - u * .62 + v * .16, .2 + u * .5, -.12 - v * .62 + u * .16, .2 + v * .5, .06, .06); q[11] = .05; q[13] = m * .05; q[12] = m * .25 + l * .07; arms(q, -.62 + l * .26, .3, -1.72, -.62 - l * .26, .3, -1.72); q[16] = .08; q[17] = -m * .25; hands(q, 1); },
  gunfinger(q, b) { const t = down(b * 2, .05), s = half(b), l = half(b, .3); legs(q, -.2 - t * .16, .38 + t * .32, -.2 - t * .16, .38 + t * .32, .16, .16); q[11] = .1 + t * .05; q[13] = s * .08; q[12] = -.1 + l * .14; arms(q, -.75, .3, -1.7 + t * .12, -2.35 + t * .22, .32 + l * .12, -.5 - t * .5); q[16] = t * .2; q[17] = -.15 + l * .2; hands(q, .8, .75); },
  heel(q, b) { const s = S(b), u = lift(s), v = lift(-s), t = down(b * 2), l = S(b, .15); legs(q, -.16 - u * .75, .34 - u * .1 + v * .3, -.16 - v * .75, .34 - v * .1 + u * .3, .06, .06); q[18] = u * .5; q[19] = v * .5; q[11] = -.02 - (u + v) * .05; q[13] = s * .03; q[12] = -l * .26; arms(q, -.7 - l * .6, .3, -1.3, -.7 + l * .6, .3, -1.3); q[16] = t * .1; hands(q, .7); }
};
// The slowest song each list is for. A list never has to be gone through in order.
const SETS = [[0, ['sway', 'roll', 'wave', 'stroll']], [106, ['touch', 'point', 'roll', 'clap', 'stroll', 'jack']], [121, ['jack', 'touch', 'clap', 'shuffle', 'point', 'charleston']], [130, ['step2', 'shuffle', 'hands', 'charleston', 'stomp', 'jack']], [150, ['skank', 'hakken', 'gunfinger', 'heel', 'shuffle', 'stomp']]];
export const movesFor = bpm => SETS.findLast(s => bpm >= s[0])[1];
const LONG = 8, MELT = 1.25; // beats a move lasts, and how many of them it takes to become the next one
const dice = n => { const x = sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
// The n-th move of an evening: never the same twice running.
const bags = new Map();
function bag(list, round) { // every move once, in an order of its own each round
  const k = list.join() + round; if (bags.has(k)) return bags.get(k); const l = [...list]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(dice(round * 31.7 + i * 5.3) * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
  if (bags.size > 60) bags.clear(); bags.set(k, l); return l;
}
export function pick(list, n) { // never the same twice running, across rounds either
  const L = list.length, r = Math.floor(n / L), i = n - r * L, l = bag(list, r); if (L < 3) return l[i]; const clash = l[0] === bag(list, r - 1)[L - 1]; return clash && i < 2 ? l[1 - i] : l[i];
}
const one = new Float32Array(JOINTS), two = new Float32Array(JOINTS), PAIRS = [[0, 3, 1], [1, 4, -1], [2, 5, 1], [6, 8, 1], [7, 9, 1], [14, 15, -1], [18, 19, 1], [20, 21, 1], [22, 23, 1]];
function show(q, list, n, b) { // every other time the other way round
  q.fill(0); MOVES[pick(list, n)](q, b); if (dice(n + .25) < .5) return; for (const [i, j, s] of PAIRS) { const a = q[i]; q[i] = q[j] * s; q[j] = a * s; } q[12] *= -1; q[13] *= -1; q[17] *= -1;
}
const BONE = [.42, .4], foot = (q, i, o) => (BONE[0] * Math.cos(q[i]) + BONE[1] * Math.cos(q[i] + q[i + 1])) * Math.cos(q[o]); // how far a foot is below the hip
// q: the pose to fill in. b: the beat, halved for songs from 150 on. air: nothing under your feet. Gives back how far round you turn.
export function dance(q, b, bpm, { air = false, calm = false, t = 0 } = {}) {
  const list = movesFor(bpm), n = Math.floor(b / LONG), f = b - n * LONG, k = smooth((f - LONG + MELT) / MELT); show(one, list, n, b); if (k > 0) { show(two, list, n + 1, b); for (let i = 0; i < JOINTS; i++) one[i] = lerp(one[i], two[i], k); }
  for (let i = 0; i < JOINTS; i++) q[i] = one[i];
  if (!air) q[10] += max(foot(q, 6, 14), foot(q, 8, 15)) - .82;
  else { const s = S(b), fl = sin(t * 1.6) * .08; q[6] = lerp(q[6], -.3 + s * .7, .6) + fl; q[8] = lerp(q[8], -.3 - s * .7, .6) - fl; q[7] = lerp(q[7], .5 + lift(-s) * .7, .6); q[9] = lerp(q[9], .5 + lift(s) * .7, .6); q[1] += .2; q[4] -= .2; q[10] = -down(b) * .12; q[11] = q[11] * .5 + s * .05; }
  const turn = air ? (b % 32 - 28) / 4 : dice(n + .75) < .22 ? (f - 3.5) / 2.5 : -1; return calm || turn <= 0 || turn >= 1 ? 0 : smooth(turn) * PI * 2 * (dice(n + .6) < .5 || air ? 1 : -1);
}
