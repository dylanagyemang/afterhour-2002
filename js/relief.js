// Surfaces with depth: asphalt, stone and render that catch the light from the side, and rain that stands and runs on things. The pictures
// are made here when the game loads, so nothing is downloaded. The shader that uses them is in js/core.js, look for "real".
// So far it is a trial on one street. STREET says where: x, z, how far it reaches, and how strong it is (0 switches it off).
import * as THREE from '../vendor/three.module.min.js';
import { G } from './core.js';

export const STREET = [42, 78, 96, 1];
const S = 512;

function noise(cells, seed) { // soft noise that repeats, one value for every point
  const v = new Float32Array(cells * cells), o = new Float32Array(S * S); let s = seed; for (let i = 0; i < v.length; i++) { s = (s * 1664525 + 1013904223) >>> 0; v[i] = s / 4294967296; }
  const at = Array.from({ length: S }, (_, i) => { const p = i / S * cells, a = Math.floor(p), f = p - a; return [a % cells, (a + 1) % cells, f * f * (3 - 2 * f)]; });
  for (let y = 0; y < S; y++) { const [a, b, g] = at[y]; for (let x = 0; x < S; x++) { const [c, d, f] = at[x], p = v[a * cells + c], q = v[a * cells + d], r = v[b * cells + c], t = v[b * cells + d]; o[y * S + x] = p + (q - p) * f + (r + (t - r) * f - p - (q - p) * f) * g; } }
  return o;
}
function stones(cells, seed) { // pebbles pressed into tar: each a small dome with a height of its own
  let s = seed; const P = new Float32Array(cells * cells * 3); for (let i = 0; i < P.length; i++) { s = (s * 1664525 + 1013904223) >>> 0; P[i] = s / 4294967296; }
  const o = new Float32Array(S * S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S * cells, v = y / S * cells, a = Math.floor(u), b = Math.floor(v); let best = 9, high = 0;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const k = ((b + j + cells) % cells * cells + (a + i + cells) % cells) * 3, dx = a + i + .15 + .7 * P[k] - u, dy = b + j + .15 + .7 * P[k + 1] - v, d = dx * dx + dy * dy; if (d < best) { best = d; high = P[k + 2]; } }
    o[y * S + x] = Math.max(0, 1 - best / .3) ** .6 * (.35 + .65 * high);
  }
  return o;
}
const mix = (...l) => { const o = new Float32Array(S * S); for (const [a, k] of l) for (let i = 0; i < o.length; i++) o[i] += a[i] * k; return o; };

export function carve() {
  if (G.uRelief.value) return; const data = new Uint8Array(S * S * 4 * 3);
  const fine = noise(128, 5), mid = noise(48, 11), broad = noise(6, 17), wide = noise(13, 23);
  const pits = noise(90, 29).map(v => v > .78 ? -(v - .78) * 3 : 0);
  [[mix([stones(84, 3), .62], [stones(150, 7), .22], [mid, .16]), 7], // asphalt
    [mix([fine, .3], [mid, .25], [pits, .6], [wide, .3], [noise(256, 31), .15]), 6], // stone and render
    [mix([broad, .62], [wide, .28], [mid, .1]), 30]].forEach(([h, deep], l) => { // how a road sags: where the water stands
    let lo = 9, hi = -9; for (const v of h) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const i = y * S + x, k = (l * S * S + i) * 4, dx = h[y * S + (x + 1) % S] - h[y * S + (x + S - 1) % S], dy = h[(y + 1) % S * S + x] - h[(y + S - 1) % S * S + x], a = -dx * deep / 2, b = -dy * deep / 2, n = Math.hypot(a, b, 1);
      data[k] = 128 + a / n * 127; data[k + 1] = 128 + b / n * 127; data[k + 2] = (h[i] - lo) / (hi - lo) * 255; data[k + 3] = 255;
    }
  });
  const t = new THREE.DataArrayTexture(data, S, S, 3); Object.assign(t, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 8, needsUpdate: true });
  G.uRelief.value = t; G.uReal.value.set(...STREET);
}
