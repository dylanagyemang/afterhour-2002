// Body shapes and faces. A finished figure from js/people.js is pushed into shape once, when it is put on. The joints stay where they are, so
// every animation fits every body, and clothes, straps and packs go along with what is under them. Heights change the scale of the whole person.
import { clamp } from './core.js';

export const TALL = [160, 195, 180]; // centimetres: least, most, and what the bodies are made at
export const BODY = { build: ['Build', 'Slight', 'Heavy'], muscle: ['Muscle', 'Soft', 'Strong'], shoulders: ['Shoulders', 'Narrow', 'Broad'], hips: ['Hips', 'Narrow', 'Wide'] };
export const FACE = { jaw: ['Jaw', 'Narrow', 'Wide'], chin: ['Chin', 'Short', 'Long'], cheeks: ['Cheeks', 'Hollow', 'Full'], nose: ['Nose', 'Small', 'Large'], eyes: ['Eyes', 'Small', 'Large'], lips: ['Lips', 'Thin', 'Full'], brows: ['Brows', 'Thin', 'Thick'] };
export const TUNES = [...Object.keys(BODY), ...Object.keys(FACE)]; // each from -1 to 1
// Where you can start from.
export const BODIES = { Average: [0, 0, 0, 0], Slim: [-.8, -.2, -.2, -.2], Athletic: [-.2, .6, .3, -.1], Strong: [.3, 1, .8, -.1], Curvy: [.3, -.1, -.1, .9], Broad: [.5, .3, .7, .4], Heavy: [1, .1, .3, .6] };
export const FACES = { Even: [0, 0, 0, 0, 0, 0, 0], Soft: [-.3, -.4, .7, -.4, .5, .5, -.3], Sharp: [-.5, .6, -.7, .1, -.1, -.2, .2], Square: [.9, .3, -.2, .3, -.2, -.1, .7], Round: [.6, -.6, 1, .1, .2, .3, 0], Narrow: [-.9, .4, -.3, .4, .1, -.4, -.2], Bold: [.3, .1, .2, .9, .4, .9, .9], Fine: [-.6, -.1, -.1, -.8, .7, .1, -.8] };

const step = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, bump = (x, a, b, c) => x < b ? step(a, b, x) : 1 - step(b, c, x), bell = (x, y, z, a, b, c) => Math.exp(-((x / a) ** 2 + (y / b) ** 2 + (z / c) ** 2));

// s: numbers by the names above. Whatever is missing or 0 stays as it was made.
export function shape(g, s) {
  if (!s || !TUNES.some(k => s[k])) return g; const P = g.attributes.position.array, Q = g.attributes.aPart.array, W = g.attributes.aBind.array, U = g.attributes.uv.array, v = Object.fromEntries(TUNES.map(k => [k, s[k] || 0])), b = v.build, m = v.muscle, fat = Math.max(0, b), broad = v.shoulders * .17 + b * .07 + Math.max(0, m) * .07;
  for (let i = 0; i < Q.length; i++) {
    const n = i * 3, q = Q[i], y = P[n + 1], x0 = P[n], z0 = P[n + 2]; let x = x0, z = z0; const o = Math.sign(x) || 1, a = Math.abs(x), arm = q > 1.5 && q < 5.5, leg = q > 5.5 && q < 9.5;
    if (q < .5 || q > 1.5) { // how a limb changes and how the trunk does meet at the shoulder and the hip the way the joints do
      const w = Math.min(a, .2), d = clamp(z, -.15, .15), belly = bump(y, .82, 1.09, 1.36), chest = bump(y, 1.14, 1.35, 1.5), k = arm || leg ? Math.min(1, W[i]) : 0;
      let tx = o * w * (broad * step(1.1, 1.36, y) + v.hips * .2 * bump(y, .5, .9, 1.12) + (b * (b > 0 ? .33 : .19) - m * .02) * belly * (leg ? .4 : 1) + m * .05 * chest);
      let tz = d * (b * (b > 0 ? .55 : .22) * belly * (d > 0 ? 1 : .6) + (m * .17 + b * .09) * chest + v.hips * (d < 0 ? .3 : .08) * bump(y, .72, .92, 1.08)), lx = tx, lz = tz;
      if (arm) { const u = x - o * .236, l = Math.hypot(u, z) || 1, grow = Math.min(l, .07) * step(.93, 1.06, y) * (1 - step(1.36, 1.46, y)) * (b * .27 + m * (.13 + .22 * bump(y, 1.12, 1.27, 1.42))); lx = u / l * grow + o * (w * broad + fat * .045 * (1 - step(1.12, 1.36, y))); lz = z / l * grow; }
      else if (leg) { const u = x - o * .098, l = Math.hypot(u, z) || 1, grow = Math.min(l, .1) * step(.1, .32, y) * (1 - step(.84, .95, y)) * (b * .22 + m * (.05 + .1 * bump(y, .5, .74, .9)) + v.hips * .12 * step(.5, .75, y)) * (b < 0 || m < 0 ? step(0, .06, a) : 1); lx = tx + u / l * grow; lz = tz + z / l * grow; }
      else { const wide = .1 * Math.max(0, b * .26 + v.hips * .14 + Math.max(0, m) * .14) * (1 - step(.88, 1, y)); lx = tx += x / Math.max(.12, Math.hypot(x, z)) * wide; lz = tz += z / Math.max(.12, Math.hypot(x, z)) * wide * 1.3; } // skirts and coats go round the thighs
      if (arm && U[i * 2] < -.5) { U[i * 2] -= lx * o * 4; g.userData.hand = lx * o; } // a closed fist is drawn from a picture of its points, so it has to be told how far out this arm hangs
      x += tx + (lx - tx) * k; z += tz + (lz - tz) * k; if (leg && x * o < .003 && a > .003) x = o * .003; // thighs meet, they do not cross
    } else {
      const neck = bump(y, 1.4, 1.49, 1.56); x += x * neck * (m * .2 + b * .14) * (q < 1.1 ? 1 : 0); z += clamp(z, -.07, .07) * neck * (m * .16 + b * .12) * (q < 1.1 ? 1 : 0);
      const jaw = v.jaw + fat * .5, full = v.cheeks + fat * .4;
      if (q > 1.3 && q < 1.4) { x += (a - .041) * o * v.eyes * .22; P[n + 1] = y + (y - 1.648) * v.eyes * (v.eyes > 0 ? .34 : .28); }
      else if (q > 1.2 && q < 1.3) P[n + 1] = y + (y - 1.6785) * v.brows * (v.brows > 0 ? .8 : .45);
      else if (q > 1.4) { x += x * v.lips * .13; P[n + 1] = y + (y - 1.5715) * v.lips * (v.lips > 0 ? .55 : .4); z += v.lips * .0025; }
      else if (y > 1.47 && y < 1.7) {
        const front = step(-.07, .01, z), low = bump(y, 1.5, 1.545, 1.635); x += o * Math.min(a, .08) * jaw * .27 * low * front; const c = bell(a - .058, y - 1.6, z - .06, .035, .032, .05); x += o * full * .014 * c; z += full * .01 * c;
        const t = bell(x, y - 1.522, z - .066, .05, .024, .05); P[n + 1] -= t * v.chin * .02; z += t * v.chin * .003; const e = bell(x, y - 1.616, z - .112, .021, .026, .026); x += x * e * v.nose * .6; z += e * v.nose * .014; if (y < 1.62) P[n + 1] -= e * v.nose * .003;
        z += bell(x, y - 1.572, z - .097, .026, .012, .02) * v.lips * .003;
      }
    }
    P[n] = x; P[n + 2] = z;
  }
  g.attributes.position.needsUpdate = true; return g;
}
export const mended = (s, k) => Number.isFinite(s?.[k]) ? clamp(s[k], -1, 1) : 0;
