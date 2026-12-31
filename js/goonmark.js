// The mark of the Goons: a gun, a bottle and a skull over a red A in a circle, and H R $ below. It is sprayed on the walls of the Warren and of B1,
// hangs in the Pit and rides along on the Rust Line. The picture is art/goons.webp, white and red paint with nothing behind it.
import { cv, tex, FONTS } from './textures.js';
import { mat, rng } from './core.js';
import * as THREE from 'three';

const pic = new Image(); let here = false;
// Before the walls are painted. If the picture does not come the walls simply stay as they were, with plain letters for a mark.
export const markLoaded = new Promise(done => { pic.onload = () => { here = true; done(true); }; pic.onerror = () => done(false); setTimeout(() => done(false), 6000); pic.src = 'art/goons.webp'; });

const letters = (x, w, h) => { x.save(); x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 ${h * .8}px ${FONTS.F2}`; x.lineJoin = 'round'; x.strokeStyle = '#a5120c'; x.lineWidth = h * .14; x.strokeText('HR$', w / 2, h / 2, w * .84); x.fillStyle = '#efece4'; x.fillText('HR$', w / 2, h / 2, w * .84); x.restore(); };
// Paints it into a picture of somebody else: the whole mark, or only its letters.
export function paintMark(x, X, Y, w, h, only = false) { x.save(); x.translate(X, Y); if (!here) letters(x, w, h); else if (only) x.drawImage(pic, 0, 292, 512, 212, 0, 0, w, h); else x.drawImage(pic, 0, 0, w, h); x.restore(); }

/* ---------- one sheet for everything that gets stuck on a wall ---------- */
const S = 1024, CELL = { logo: [0, 0, 512, 512], poster: [512, 0, 384, 512], tag: [0, 512, 512, 212], masks: [512, 512, 512, 256], bright: [0, 768, 256, 256], small: [896, 0, 128, 128] };
export const markUV = k => { const [x, y, w, h] = CELL[k], e = 1.5; return [[(x + e) / S, 1 - (y + h - e) / S], [(x + w - e) / S, 1 - (y + h - e) / S], [(x + w - e) / S, 1 - (y + e) / S], [(x + e) / S, 1 - (y + e) / S]]; };
let sheet = null;
export function markSheet() {
  if (sheet) return sheet; const [c, x] = cv(S, S), r = rng(4242); x.clearRect(0, 0, S, S);
  const worn = (k, draw, n) => { const [X, Y, w, h] = CELL[k]; x.save(); x.beginPath(); x.rect(X, Y, w, h); x.clip(); x.translate(X, Y); draw(w, h); x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < n; i++) x.fillRect(r() * w, r() * h, 1 + r() * 5, 1 + r() * 3); x.restore(); };
  worn('logo', (w, h) => paintMark(x, 6, 6, w - 12, h - 12), 620); worn('tag', (w, h) => paintMark(x, 6, 4, w - 12, h - 8, true), 320); worn('bright', (w, h) => paintMark(x, 4, 4, w - 8, h - 8), 0); worn('small', (w, h) => paintMark(x, 2, 2, w - 4, h - 4), 0);
  worn('poster', (w, h) => { x.fillStyle = '#0b0a0b'; x.fillRect(8, 8, w - 16, h - 16); x.strokeStyle = '#a5120c'; x.lineWidth = 5; x.strokeRect(20, 20, w - 40, h - 40); paintMark(x, 34, 34, w - 68, w - 68); x.fillStyle = '#e9e5da'; x.textAlign = 'center'; x.font = `900 44px ${FONTS.F2}`; x.fillText('THE GOONS', w / 2, 408, w - 70); x.fillStyle = '#c9180f'; x.font = `700 26px ${FONTS.F4}`; x.fillText('PAY YOUR WAY THROUGH', w / 2, 448, w - 74); x.fillStyle = 'rgba(200,196,186,.1)'; for (let i = 0; i < 9; i++) x.fillRect(8, 20 + r() * (h - 40), w - 16, 1 + r() * 2); }, 90);
  worn('masks', (w, h) => { // three of their masks through a stencil
    for (const i of [0, 1, 2]) { const X = w * (i * 2 + 1) / 6, Y = 128, R = '#d3170d'; x.save(); x.translate(X, Y); x.fillStyle = '#0a090a'; x.beginPath(); x.moveTo(-66, -48); x.bezierCurveTo(-64, -128, 64, -128, 66, -48); x.bezierCurveTo(68, 34, 40, 92, 0, 112); x.bezierCurveTo(-40, 92, -68, 34, -66, -48); x.fill();
      x.fillStyle = x.strokeStyle = R; for (const s of [-1, 1]) { x.save(); x.scale(s, 1); x.beginPath(); x.moveTo(10, 8); x.quadraticCurveTo(26, -20, 52, -18); x.quadraticCurveTo(44, 10, 10, 8); x.fill(); x.fillStyle = '#0a090a'; x.fillRect(29, -16, 5, 24); x.restore(); for (let q = 0; q < 3; q++) { x.beginPath(); x.arc(s * 15, 36 + q * 17, 5, 0, 7); x.fill(); } }
      x.lineWidth = 4; x.translate(0, -56); if (i === 2) { x.beginPath(); x.ellipse(0, 0, 25, 19, 0, 0, 7); x.fill(); x.fillStyle = '#0a090a'; x.fillRect(-3, -17, 6, 34); } else { x.beginPath(); x.arc(0, 0, 24, 0, 7); x.stroke(); if (i) { x.beginPath(); x.arc(0, 0, 13, 0, 7); x.moveTo(-34, 0); x.lineTo(34, 0); x.moveTo(0, -34); x.lineTo(0, 30); x.stroke(); } else { x.beginPath(); for (let q = 0; q <= 5; q++) { const a = Math.PI / 2 + q * Math.PI * .8; x[q ? 'lineTo' : 'moveTo'](Math.cos(a) * 24, Math.sin(a) * 24); } x.stroke(); } } x.restore(); }
  }, 260);
  return sheet = tex(c);
}
// With no lamps handed over it takes the light of the street it is in.
export const markMat = (more = {}) => mat({ defs: ['MAP', 'CUT'], map: markSheet(), side: THREE.DoubleSide, ...more });
export const markQuad = (g, x, y, z, a, w, h, kind, f = 1, glow = 0) => { const u = w / 2, v = h / 2, V = (p, q) => new THREE.Vector3(p, q, 0); g.at(x, y, z, a).quad(V(-u, -v), V(u, -v), V(u, v), V(-u, v), new THREE.Vector3(0, 0, 1), markUV(kind), [f, f, f], glow).home(); };

/* ---------- on the walls of an alley ---------- */
const DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0]], SIZE = { logo: [2.3, 2.3, 1.55], poster: [.98, 1.3, 1.6], tag: [2.5, 1.03, 1.35], masks: [2.1, 1.05, 1.6] }, ORDER = ['logo', 'poster', 'tag', 'logo', 'masks', 'poster'];
// cells: where one can walk, wall(i, k, dx, dz): is there a plain wall on that side, xz: the middle of a cell, busy: what hangs there already, [x, y, z, half its width].
export function tagAlleys(g, { cells, wall, xz, y, busy, papers = [], r, often = .1, apart = 9 }) {
  const made = []; let n = r() * ORDER.length | 0;
  for (const [i, k] of cells) {
    if (r() > often) continue; const kind = ORDER[n % ORDER.length], [w, h, up] = SIZE[kind], [cx, cz] = xz(i, k), from = r() * 4 | 0; if (made.some(m => Math.hypot(m.x - cx, m.z - cz) < apart)) continue;
    for (let t = 0, done = false; t < 4 && !done; t++) {
      const [dx, dz] = DIRS[(from + t) % 4]; if (!wall(i, k, dx, dz)) continue;
      for (const e of [0, (r() - .5) * 1.5, .7, -.7]) {
        if (Math.abs(e) + w / 2 > 1.94) continue; const x = cx + dx * 1.95 - dz * e, z = cz + dz * 1.95 + dx * e, hit = l => l.some(b => Math.abs(b[1] - y) < 2.7 && Math.hypot(b[0] - x, b[2] - z) < w / 2 + (b[3] ?? .4)); if (hit(busy) || kind === 'poster' && hit(papers)) continue;
        markQuad(g, x, y + up, z, Math.atan2(-dx, -dz), w, h, kind, .74 + r() * .24, .12); busy.push([x, y, z, w / 2]); made.push({ x, y, z, dx, dz, kind }); n++; done = true; break;
      }
    }
  }
  return made;
}
