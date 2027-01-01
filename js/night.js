// The panels, buttons and maps in the colours of Night City. Nothing is listed twice: every blue in the page's own styles is turned, the dark ones to violet,
// the bright cyan ones and the lime to the pink of the signs, and put back when you leave. Warm colours stay, because they mean something.
import { clamp, lerp } from './core.js';

const PINK = 318, VIOLET = 267, known = new Map(), maps = new WeakMap(); let on = false, sheets = null;
// One colour, r g b from 0 to 255. Returns three of them.
function turn(r, g, b) {
  const M = Math.max(r, g, b), m = Math.min(r, g, b), d = (M - m) / 255; let l = (M + m) / 510, s = d ? d / (1 - Math.abs(2 * l - 1)) : 0; if (s < .06) return [r, g, b]; let h = (M === r ? (g - b) / (M - m) + 6 : M === g ? (b - r) / (M - m) + 2 : (r - g) / (M - m) + 4) * 60 % 360;
  const bright = s > .55 && l > .42 && l < .87; if (h > 158 && h < 256) { h = bright ? lerp(PINK, VIOLET, clamp((h - 194) / 14, 0, 1)) : VIOLET; if (l > .45 && l < .85) l += .03; } else if (h > 58 && h < 90 && s > .6 && l > .4) { h = PINK; s = Math.min(s, .95); l = Math.max(l, .68); } else return [r, g, b];
  const a = s * Math.min(l, 1 - l), f = n => { const k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }; return [f(0), f(8), f(4)];
}
const two = n => n.toString(16).padStart(2, '0');
function dye(c) {
  let o = known.get(c); if (o) return o; if (c[0] === '#') { const x = c.slice(1), l = x.length < 5 ? [...x].map(k => k + k) : x.match(/../g); o = '#' + turn(...l.slice(0, 3).map(k => parseInt(k, 16))).map(two).join('') + (l[3] || ''); }
  else { const n = c.match(/[\d.]+/g); o = n?.length > 2 ? `rgba(${turn(+n[0], +n[1], +n[2]).join()},${n[3] ?? 1})` : c; } known.set(c, o); return o;
}
// For whoever draws on a canvas.
export const ink = c => on && typeof c === 'string' && /^(#|rgb)/.test(c) ? dye(c) : c;
// A map that has been drawn already.
export function inked(c) {
  if (!on || !c) return c; if (maps.has(c)) return maps.get(c); const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; const x = o.getContext('2d', { willReadFrequently: true }); x.drawImage(c, 0, 0); const d = x.getImageData(0, 0, o.width, o.height), p = d.data, seen = new Map();
  for (let i = 0; i < p.length; i += 4) { const k = p[i] << 16 | p[i + 1] << 8 | p[i + 2]; let q = seen.get(k); if (!q) seen.set(k, q = turn(p[i], p[i + 1], p[i + 2])); p[i] = q[0]; p[i + 1] = q[1]; p[i + 2] = q[2]; } x.putImageData(d, 0, 0); maps.set(c, o); return o;
}
// Only what stands after a property, so that names such as #fade are left alone.
const paint = s => s.replace(/([;{]\s*[-\w]+\s*:)([^;{}]+)(?=[;}])/g, (_, name, v) => name + v.replace(/%23([0-9a-f]{3,8})\b/gi, (_, x) => '%23' + dye('#' + x).slice(1)).replace(/#[0-9a-f]{3,8}\b|rgba?\([^)]*\)/gi, dye));
export function nightly(v) { if (v === on) return; on = v; sheets ||= [...document.querySelectorAll('style')].map(el => ({ el, day: el.textContent, night: paint(el.textContent) })); for (const s of sheets) s.el.textContent = v ? s.night : s.day; }
