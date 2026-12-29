// Every texture is painted on a canvas at load: facades, shopfronts, adverts and signs.
import * as THREE from 'three';
import { rng, G } from './core.js';
export const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: false }); return [c, x]; };
export const tex = (c, { repeat, near } = {}) => { const t = new THREE.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; if (near) t.magFilter = THREE.NearestFilter; return t; };
export const rr = (x, a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); };
const F1 = 'Michroma, sans-serif', F2 = '"Dela Gothic One", Impact, sans-serif', F3 = 'Audiowide, sans-serif', F4 = 'Saira, sans-serif';
export const FONTS = { F1, F2, F3, F4 };
// Largest size, in steps of two, at which the text fits. The first measurement gets within a step of it.
export const fit = (x, s, w, px, f, wt = '') => { x.font = `${wt} ${px}px ${f}`; const wide = x.measureText(s).width; if (wide > w) px = Math.max(10 + px % 2, px - 2 * Math.max(0, Math.ceil(px * (1 - w / wide) / 2) - 1)); do { x.font = `${wt} ${px}px ${f}`; px -= 2; } while (x.measureText(s).width > w && px > 8); return px; };

// facade tile: 4x4 bays. rgb = wall, alpha = window mask (the shader lights each window separately)
export function facade(kind) {
  const S = 512, B = S / 4, [a, x] = cv(S, S), [m, y] = cv(S, S), r = rng(kind * 77 + 5);
  const wall = ['#8fa9b8', '#b9b6ac', '#eef2f4', '#a45f48', '#9aa7ad'][kind]; x.fillStyle = wall; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 5000; i++) { x.fillStyle = `rgba(${r() > .5 ? '255,255,255' : '0,0,0'},${r() * .06})`; x.fillRect(r() * S, r() * S, 2 + r() * 5, 1 + r() * 3); }
  if (kind === 3) for (let j = 0; j < 64; j++) for (let i = 0; i < 33; i++) { x.fillStyle = `rgba(${r() * 60 | 0},20,10,${.08 + r() * .22})`; x.fillRect(i * 16 + (j % 2) * 8 - 8, j * 8, 15, 7); }
  if (kind === 4) for (let i = 0; i < S; i += 8) { x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(i, 0, 3, S); x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(i + 4, 0, 1, S); }
  y.fillStyle = '#fff';
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    const X = i * B, Y = j * B, win = (a0, b0, w, h, rad = 0) => { x.fillStyle = '#1c3a4c'; rr(x, X + a0, Y + b0, w, h, rad); x.fill(); rr(y, X + a0, Y + b0, w, h, rad); y.fill(); };
    if (kind === 0) { win(5, 5, B - 10, B - 26); x.fillStyle = '#e8f4f8'; x.fillRect(X, Y, 5, B); x.fillStyle = '#5f7d8c'; x.fillRect(X + 5, Y + B - 21, B - 5, 21); x.fillStyle = 'rgba(255,255,255,.5)'; x.fillRect(X, Y + B - 22, B, 3); }
    if (kind === 1) { win(0, 26, B, 58); x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(X, Y + 84, B, 7); x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(X, Y + 20, B, 5); y.clearRect(X + B - 6, Y + 26, 6, 58); x.fillStyle = '#7e7c75'; x.fillRect(X + B - 6, Y + 26, 6, 58); x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(X, Y + B - 2, B, 2); }
    if (kind === 2) { x.strokeStyle = 'rgba(70,100,120,.35)'; x.lineWidth = 2; x.strokeRect(X + 1, Y + 1, B - 2, B - 2); x.fillStyle = '#b8c6cd'; rr(x, X + 17, Y + 21, B - 34, B - 42, 34); x.fill(); win(23, 27, B - 46, B - 54, 28); x.fillStyle = ['#ff7a1a', '#c8f23c', '#2bb8e6', '#dfe6ea'][(i * 3 + j) % 4]; x.fillRect(X + 10, Y + B - 13, 24, 5); }
    if (kind === 3) { x.fillStyle = '#e9e2d4'; x.fillRect(X + 32, Y + 18, 64, 8); x.fillRect(X + 28, Y + 98, 72, 8); win(37, 28, 54, 68); x.fillStyle = '#f3efe6'; y.clearRect(X + 37, Y + 60, 54, 5); x.fillRect(X + 37, Y + 60, 54, 5); y.clearRect(X + 62, Y + 28, 4, 68); x.fillRect(X + 62, Y + 28, 4, 68); }
    if (kind === 4) { win(12, 44, B - 24, 34, 4); x.fillStyle = '#5c676c'; x.fillRect(X, Y + 116, B, 6); }
  }
  const d = x.getImageData(0, 0, S, S).data, k = y.getImageData(0, 0, S, S).data, o = new Uint8Array(S * S * 4);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const s = (j * S + i) * 4, t = ((S - 1 - j) * S + i) * 4; o[t] = d[s]; o[t + 1] = d[s + 1]; o[t + 2] = d[s + 2]; o[t + 3] = k[s + 3]; }
  const t = new THREE.DataTexture(o, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

export const SHOPS = [['CYBERCAFE 24', '#0a8fc4', 'pc'], ['Wax & Tape', '#ff6a13', 'rec'], ['PIXEL ARCADE', '#d8f03a', 'arc'], ['Fone Zone', '#e8eef2', 'fon'], ['NOODLE.NET', '#e2231a', 'bar'], ['Kebab 2000', '#f7b500', 'bar'], ['BLOCKHEAD VIDEO', '#1649d8', 'rec'], ['Sole Supply', '#f2f4f5', 'shoe'], ['photo-me-now', '#ff4f8b', 'fon'], ['CRISP CUTS', '#111820', 'bar'], ['Star Minicabs', '#ffd400', 'fon'], ['LAUNDERAMA', '#4fd0e8', 'wash'], ['Game Exchange', '#7ac70c', 'rec'], ['Corner Shop', '#0c7a4b', 'rec'], ['pharmacy +', '#13b27a', 'fon'], ['HELIX GYM', '#ff3b1f', 'shoe']];
export function shops() {
  const [c, x] = cv(2048, 1024), r = rng(9);
  SHOPS.forEach(([n, h, k], i) => {
    const X = (i % 4) * 512, Y = (i >> 2) * 256; x.save(); x.beginPath(); x.rect(X, Y, 512, 256); x.clip(); x.translate(X, Y);
    x.fillStyle = '#222b31'; x.fillRect(0, 0, 512, 256); const warm = i % 3 === 1, g = x.createLinearGradient(0, 64, 0, 240); g.addColorStop(0, warm ? '#fff0cf' : '#eefcff'); g.addColorStop(.5, warm ? '#e8b469' : '#a9d6e2'); g.addColorStop(1, warm ? '#7a4a22' : '#476c7a'); x.fillStyle = g; x.fillRect(12, 66, 488, 178);
    for (let q = 0; q < 6; q++) { x.fillStyle = 'rgba(255,255,255,.9)'; x.fillRect(30 + q * 82, 72, 50, 4); }
    const pal = ['#e2231a', '#0a8fc4', '#f7b500', '#13b27a', '#fff', '#14222c', '#ff6a13'], P = () => pal[r() * 7 | 0];
    if (k === 'rec') for (let s = 0; s < 4; s++) { x.fillStyle = '#4a3a2c'; x.fillRect(20, 122 + s * 32, 340, 4); for (let q = 0; q < 34; q++) { x.fillStyle = P(); x.fillRect(22 + q * 10, 100 + s * 32 + r() * 5, 8, 21); } }
    if (k === 'pc') for (let q = 0; q < 6; q++) { x.fillStyle = '#d7dde0'; rr(x, 24 + q * 56, 140, 46, 40, 6); x.fill(); x.fillStyle = q % 2 ? '#0b4ea8' : '#25c1d8'; x.fillRect(30 + q * 56, 146, 34, 26); x.fillStyle = '#6b7a82'; x.fillRect(20 + q * 56, 188, 54, 5); x.fillStyle = '#20303a'; x.beginPath(); x.arc(47 + q * 56, 200, 12, 0, 7); x.fill(); x.fillRect(32 + q * 56, 210, 30, 34); }
    if (k === 'arc') for (let q = 0; q < 6; q++) { x.fillStyle = pal[q]; rr(x, 22 + q * 57, 104, 48, 140, 8); x.fill(); x.fillStyle = '#041a2a'; x.fillRect(28 + q * 57, 126, 36, 34); for (let z = 0; z < 12; z++) { x.fillStyle = P(); x.fillRect(30 + q * 57 + (r() * 8 | 0) * 4, 128 + (r() * 7 | 0) * 4, 4, 4); } }
    if (k === 'fon') { for (let q = 0; q < 24; q++) { x.fillStyle = q % 3 ? '#1d2c36' : h; rr(x, 30 + (q % 8) * 42, 108 + (q >> 3) * 42, 16, 30, 5); x.fill(); x.fillStyle = '#b9e86a'; x.fillRect(33 + (q % 8) * 42, 113 + (q >> 3) * 42, 10, 8); } }
    if (k === 'bar') { x.fillStyle = 'rgba(30,20,15,.85)'; x.fillRect(20, 184, 340, 60); for (let q = 0; q < 7; q++) { x.fillStyle = '#24313a'; x.beginPath(); x.arc(46 + q * 48, 150, 11, 0, 7); x.fill(); rr(x, 32 + q * 48, 162, 28, 40, 8); x.fill(); x.fillStyle = P(); x.fillRect(24 + q * 48, 86, 40, 26); } }
    if (k === 'shoe') for (let q = 0; q < 21; q++) { const a = 28 + (q % 7) * 48, b = 112 + (q / 7 | 0) * 42; x.fillStyle = '#fff'; x.fillRect(a, b + 14, 38, 3); x.fillStyle = P(); rr(x, a + 4, b, 30, 13, 5); x.fill(); x.fillStyle = '#fff'; x.fillRect(a + 4, b + 10, 31, 4); }
    if (k === 'wash') for (let q = 0; q < 7; q++) { x.fillStyle = '#f4f8fa'; x.fillRect(22 + q * 50, 130, 46, 70); x.fillStyle = '#35505e'; x.beginPath(); x.arc(45 + q * 50, 168, 16, 0, 7); x.fill(); x.fillStyle = P(); x.beginPath(); x.arc(45 + q * 50, 172, 10, 0, 7); x.fill(); }
    x.fillStyle = '#1a242a'; [8, 180, 372, 496].forEach(a => x.fillRect(a, 62, 7, 194)); x.fillStyle = 'rgba(210,240,255,.35)'; x.fillRect(382, 74, 110, 176); x.fillStyle = '#dfe8ec'; x.fillRect(478, 150, 6, 40); x.fillStyle = h; rr(x, 398, 100, 60, 26, 6); x.fill(); x.fillStyle = '#fff'; x.font = `700 17px ${F4}`; x.textAlign = 'center'; x.fillText('OPEN', 428, 119); x.fillStyle = '#10181d'; x.fillRect(0, 244, 512, 12);
    const li = parseInt(h.slice(1, 3), 16) * .3 + parseInt(h.slice(3, 5), 16) * .59 + parseInt(h.slice(5), 16) * .11 > 150; x.fillStyle = h; x.fillRect(0, 0, 512, 62); x.fillStyle = 'rgba(255,255,255,.3)'; x.fillRect(0, 0, 512, 20); x.fillStyle = li ? '#0c1a24' : '#fff'; fit(x, n, 440, 38, [F1, F2, F3][i % 3]); x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText(n, 24, 34); x.beginPath(); x.arc(484, 31, 12, 0, 7); x.fill(); x.textBaseline = 'alphabetic'; x.restore();
  }); return tex(c);
}

const blob = (x, a, b, r, c0, c1) => { const g = x.createRadialGradient(a - r * .35, b - r * .4, r * .05, a, b, r); g.addColorStop(0, '#fff'); g.addColorStop(.25, c0); g.addColorStop(1, c1); x.fillStyle = g; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); };
// adverts: 8 landscape (512x256), 16 vertical (128x512), 4 square (512)
export function ads() {
  const [c, x] = cv(2048, 2048), r = rng(31), cell = (X, Y, w, h, f) => { x.save(); x.beginPath(); x.rect(X, Y, w, h); x.clip(); x.translate(X, Y); x.textBaseline = 'middle'; x.textAlign = 'left'; f(w, h); x.restore(); };
  const T = (s, a, b, px, f, col, w = 460, wt = '') => { fit(x, s, w, px, f, wt); x.fillStyle = col; x.fillText(s, a, b); };
  const L = [
    w => { x.fillStyle = '#0b63c8'; x.fillRect(0, 0, w, 256); for (let i = 0; i < 9; i++) blob(x, 270 + r() * 220, r() * 256, 14 + r() * 48, '#7fe3ff', '#0a4fb4'); T('hydra', 28, 110, 66, F1, '#fff', 270); T('water, version 2.0', 30, 164, 24, F4, '#d3f4ff', 300, 600); },
    w => { x.fillStyle = '#ff6410'; x.fillRect(0, 0, w, 256); x.strokeStyle = '#fff'; x.lineWidth = 12; for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(420, 128, 26 + i * 30, 0, 7); x.stroke(); } T('DIAL UP.', 26, 92, 52, F2, '#fff', 270); T('LOG ON.', 26, 158, 52, F2, '#12212b', 270); },
    w => { x.fillStyle = '#c9f02e'; x.fillRect(0, 0, w, 256); x.strokeStyle = '#12212b'; x.lineWidth = 5; for (let i = 0; i < 12; i++) { x.beginPath(); x.moveTo(300 + i * 20, 0); x.lineTo(220 + i * 20, 256); x.stroke(); } x.fillStyle = '#c9f02e'; x.fillRect(0, 60, 300, 136); T('GRIP/6', 24, 110, 60, F3, '#12212b', 270); T('trainers for low gravity', 26, 164, 22, F4, '#12212b', 270, 700); },
    w => { const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#dff3f8'); g.addColorStop(.5, '#7ea4b4'); g.addColorStop(.52, '#23414f'); g.addColorStop(1, '#cfe4ea'); x.fillStyle = g; x.fillRect(0, 0, w, 256); T('CHROME FM', 30, 90, 58, F1, '#0b1c26'); T('98.7  all night', 32, 190, 34, F4, '#fff', 400, 700); },
    w => { x.fillStyle = '#e2231a'; x.fillRect(0, 0, w, 256); x.fillStyle = '#fff'; for (let i = 0; i < 7; i++) x.fillRect(0, 20 + i * 34, 90 + (i * 53) % 160, 14); T('未来', 290, 100, 92, F2, '#fff', 210); T('MIRAI SODA', 270, 190, 30, F1, '#ffd9d2', 220); },
    w => { x.fillStyle = '#0e1c24'; x.fillRect(0, 0, w, 256); x.strokeStyle = '#35e0ff'; x.lineWidth = 2; for (let i = -6; i < 7; i++) { x.beginPath(); x.ellipse(390, 128, Math.abs(i) * 17, 102, 0, 0, 7); x.stroke(); x.beginPath(); x.moveTo(390 - Math.sqrt(1 - (i / 6.2) ** 2) * 102, 128 + i * 16); x.lineTo(390 + Math.sqrt(1 - (i / 6.2) ** 2) * 102, 128 + i * 16); x.stroke(); } T('orbit', 26, 108, 60, F1, '#fff', 250); T('the whole web on one disc', 28, 160, 20, F4, '#9adff0', 240, 600); },
    w => { x.fillStyle = '#f4f7f8'; x.fillRect(0, 0, w, 256); x.fillStyle = '#ff6410'; rr(x, 330, 30, 90, 196, 36); x.fill(); x.fillStyle = '#b9e86a'; rr(x, 346, 60, 58, 56, 8); x.fill(); x.fillStyle = '#fff'; for (let i = 0; i < 12; i++) { x.beginPath(); x.ellipse(354 + (i % 3) * 21, 138 + (i / 3 | 0) * 19, 8, 6, 0, 0, 7); x.fill(); } T('txt me', 28, 104, 62, F3, '#12212b', 280); T('160 characters is plenty', 30, 164, 22, F4, '#48606c', 270, 600); },
    w => { x.fillStyle = '#12a1b8'; x.fillRect(0, 0, w, 256); x.fillStyle = '#c9f02e'; x.beginPath(); x.moveTo(300, 256); x.bezierCurveTo(330, 60, 430, 180, 512, 20); x.lineTo(512, 256); x.fill(); T('Neo Airways', 26, 96, 46, F1, '#fff', 330); T('Moonbase from £49', 28, 150, 26, F4, '#e6fbff', 300, 700); }];
  L.forEach((f, i) => cell((i % 4) * 512, (i >> 2) * 256, 512, 256, f));
  ['HOTEL', 'レコード', 'ARCADE', 'カラオケ', 'CLUB', '24H', 'ラーメン', 'DISCO', 'BASS', 'ゲーム', 'SUSHI', 'クラブ', 'TAXI', '音楽', 'BINGO', 'ホテル'].forEach((s, i) => cell(i * 128, 512, 128, 512, (w, h) => {
    const p = [['#e2231a', '#fff'], ['#fff', '#0b63c8'], ['#c9f02e', '#12212b'], ['#0b63c8', '#fff'], ['#ff6410', '#fff'], ['#0e1c24', '#35e0ff'], ['#ffd400', '#e2231a'], ['#12a1b8', '#fff']][i % 8]; x.fillStyle = p[0]; x.fillRect(0, 0, w, h); x.strokeStyle = p[1]; x.lineWidth = 6; x.strokeRect(9, 9, w - 18, h - 18); x.fillStyle = p[1]; x.textAlign = 'center'; const ch = [...s], st = Math.min(108, 470 / ch.length); x.font = `${st * .86}px ${F2}`; ch.forEach((k, j) => x.fillText(k, 64, h / 2 + (j - (ch.length - 1) / 2) * st)); }));
  for (let i = 0; i < 4; i++) cell(i * 512, 1024, 512, 512, () => { x.fillStyle = ['#0b63c8', '#f4f7f8', '#ff6410', '#0e1c24'][i]; x.fillRect(0, 0, 512, 512); for (let k = 0; k < 16; k++) blob(x, 90 + r() * 332, 80 + r() * 260, 20 + r() * 74, ['#aef3ff', '#ffb37a', '#fff2a8', '#7fe3ff'][i], ['#0a3f9c', '#e2231a', '#e24a00', '#0b63c8'][i]); T(['softbody', 'PULP 3D', 'soda.wav', 'NIGHTBUS'][i], 40, 440, 58, F1, i === 1 ? '#12212b' : '#fff', 430); });
  return tex(c);
}
export const adUV = (i, kind) => { const S = 2048, k = kind === 'v' ? [i * 128, 512, 128, 512] : kind === 's' ? [i * 512, 1024, 512, 512] : [(i % 4) * 512, (i >> 2) * 256, 512, 256], a = (k[0] + 2) / S, b = 1 - (k[1] + k[3] - 2) / S, c = (k[0] + k[2] - 2) / S, d = 1 - (k[1] + 2) / S; return [[a, b], [c, b], [c, d], [a, d]]; };
export const shopUV = i => { const a = (i % 4) / 4, d = 1 - (i >> 2) / 4, e = .001; return [[a + e, d - .25 + e], [a + .25 - e, d - .25 + e], [a + .25 - e, d - e], [a + e, d - e]]; };

export function clubSign(name, sub, bg, fg, f = F1) { const [c, x] = cv(1024, 256); x.fillStyle = bg; x.fillRect(0, 0, 1024, 256); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = fg; x.shadowBlur = 26; fit(x, name, 940, 128, f); x.fillText(name, 512, 112); x.shadowBlur = 8; fit(x, sub, 900, 42, F4, '600'); x.fillText(sub, 512, 212); x.shadowBlur = 0; x.lineWidth = 8; x.strokeStyle = fg; rr(x, 12, 12, 1000, 232, 40); x.stroke(); return tex(c); }
export function wall(kind) {
  const S = 256, [c, x] = cv(S, S), r = rng(kind.length * 13); x.fillStyle = { brick: '#8a5140', concrete: '#a3a6a5', quilt: '#e9dcc2', panel: '#eef4f7', wood: '#a8713f', tile: '#dfeaf0' }[kind]; x.fillRect(0, 0, S, S); for (let i = 0; i < 1500; i++) { x.fillStyle = `rgba(${r() > .5 ? '255,255,255' : '0,0,0'},${r() * .09})`; x.fillRect(r() * S, r() * S, 1 + r() * 7, 1 + r() * 4); }
  if (kind === 'brick') for (let j = 0; j < 16; j++) for (let i = 0; i < 9; i++) { x.strokeStyle = '#3d2821'; x.lineWidth = 2; x.fillStyle = `rgba(${r() * 90 | 0},20,10,${r() * .35})`; x.fillRect(i * 32 - (j % 2) * 16, j * 16, 32, 16); x.strokeRect(i * 32 - (j % 2) * 16, j * 16, 32, 16); }
  if (kind === 'concrete') { x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 3; x.strokeRect(0, 0, S, S); for (const a of [40, 216]) for (const b of [40, 216]) { x.fillStyle = 'rgba(0,0,0,.5)'; x.beginPath(); x.arc(a, b, 6, 0, 7); x.fill(); } }
  if (kind === 'quilt') for (let j = -1; j < 5; j++) for (let i = -1; i < 5; i++) for (const o of [0, 32]) { const X = i * 64 + o, Y = j * 64 + o, g = x.createRadialGradient(X + 26, Y + 24, 2, X + 32, Y + 32, 32); g.addColorStop(0, '#fff6e2'); g.addColorStop(1, '#9d8a69'); x.fillStyle = g; x.beginPath(); x.moveTo(X + 32, Y); x.lineTo(X + 64, Y + 32); x.lineTo(X + 32, Y + 64); x.lineTo(X, Y + 32); x.fill(); x.fillStyle = '#c99b3f'; x.beginPath(); x.arc(X, Y + 32, 4, 0, 7); x.fill(); }
  if (kind === 'panel') { x.strokeStyle = 'rgba(40,80,110,.4)'; x.lineWidth = 3; rr(x, 8, 8, 112, 240, 26); x.stroke(); rr(x, 136, 8, 112, 112, 26); x.stroke(); rr(x, 136, 136, 112, 112, 26); x.stroke(); }
  if (kind === 'wood') for (let i = 0; i < 8; i++) { x.fillStyle = `rgba(50,20,0,${.08 + r() * .25})`; x.fillRect(i * 32, 0, 32, S); x.fillStyle = 'rgba(20,8,0,.6)'; x.fillRect(i * 32, 0, 2, S); x.fillRect(i * 32, r() * S, 32, 2); }
  if (kind === 'tile') { x.strokeStyle = 'rgba(40,90,120,.45)'; x.lineWidth = 2; for (let i = 0; i < 8; i++) { x.strokeRect(i * 32, -2, 32, 300); x.strokeRect(-2, i * 32, 300, 32); } }
  return tex(c, { repeat: true });
}

// Moving screens for the plaza, the blimp and the clubs
export function screen(kind, A, B, C, asp, beat, era = { value: 0 }) { // era: G.uEra for screens that die with the city
  return new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uTime: G.uTime, uBeat: beat || G.uBeat, A: { value: new THREE.Color(A) }, B: { value: new THREE.Color(B) }, C: { value: new THREE.Color(C) }, uK: { value: kind }, uAsp: { value: asp }, uAmt: { value: 1 }, uEra: era },
    vertexShader: `varying vec2 vU;varying float vD;void main(){vU=uv;vec4 p=modelViewMatrix*vec4(position,1.);vD=-p.z;gl_Position=projectionMatrix*p;}`,
    fragmentShader: `uniform float uTime,uBeat,uK,uAsp,uAmt,uEra;uniform vec3 A,B,C;varying vec2 vU;varying float vD;
    float h(float n){return fract(sin(n*91.7)*4375.5);} float h2(vec2 p){return h(p.x+p.y*57.);}
    void main(){vec2 px=vec2(48.*uAsp,48.);vec2 u=vU;if(uK<5.5)u=(floor(vU*px)+.5)/px;vec2 p=(u-.5)*vec2(uAsp,1.)*2.;float b=floor(uBeat),f=fract(uBeat),k=exp(-f*4.);vec3 c=A;
    if(uK<.5){float r=length(p);if(r<.82){float z=sqrt(.68-r*r);vec3 n=vec3(p,z);float a=atan(n.x,n.z)+uBeat*.2,l=asin(n.y/.83);float g=max(smoothstep(.86,.96,abs(sin(a*7.))),smoothstep(.86,.96,abs(sin(l*9.))));c=mix(A*1.5,B,g);c+=C*smoothstep(.2,.0,abs(l-sin(uBeat*.39)*1.2));}else{float q=fract(r*3.-uBeat*.5);c=mix(A,C*.6,step(.86,q));}}
    else if(uK<1.5){float r=length(p)+.02,a=atan(p.y,p.x);float t=.6/r+uBeat*.5;float q=step(.5,fract(t))*.7+step(.5,fract(a*2.546+floor(t)*.25))*.3;c=mix(A,mix(B,C,step(.5,fract(t*.25))),q*min(1.,r*2.2))*(.7+.6*k);}
    else if(uK<2.5){float m=0.;for(int i=0;i<6;i++){float j=float(i);vec2 o=vec2(sin(uTime*(.3+j*.07)+j*2.),cos(uTime*(.4+j*.05)+j*4.))*vec2(uAsp*.8,.75);m+=.09/(dot(p-o,p-o)+.02);}c=mix(A,B,smoothstep(.9,1.05,m));c=mix(c,C,smoothstep(2.,2.4,m));c+=smoothstep(3.6,5.,m)*.6;}
    else if(uK<3.5){float n=floor(u.x*uAsp*9.);float v=(.25+.7*h2(vec2(n,b*2.+floor(f*2.))))*(.45+.55*k);float y=abs(p.y);c=A;if(y<v&&fract(u.x*uAsp*9.)>.18)c=mix(B,C,y/.9);}
    else if(uK<4.5){float s=step(.5,fract(p.x*1.5+p.y*(mod(b,2.)*2.-1.)*1.5+uBeat*.5));c=mix(A,mod(b,4.)<3.?B:C,s*(.25+.9*k));if(mod(b,8.)>6.5)c=mix(A,C,step(.5,h2(floor(u*vec2(12.*uAsp,12.))+floor(uBeat))));}
    else {vec2 g=u*vec2(14.*uAsp,14.);vec2 q=floor(g);float w=h2(q+floor(uBeat*.5)*3.);float d=length(q-vec2(7.*uAsp,7.));float on=step(.55,fract(d*.11-uBeat*.25+w*.25));c=mix(A,w<.4?B:C,on*(.35+.75*k));vec2 e=abs(fract(g)-.5);c*=1.-.75*smoothstep(.42,.47,max(e.x,e.y));}
    if(uK<4.9&&vD<40.){vec2 d=fract(vU*px)-.5;c*=mix(1.,1.35*smoothstep(.62,.25,length(d)),smoothstep(40.,8.,vD));}
    c=mix(c*uAmt,vec3(.035,.04,.035)*(.7+.6*h2(floor(vU*px*.25))),max(uEra,0.));c=mix(c,mix(vec3(.93,.96,1.),B,step(.72,dot(c,vec3(.33)))),max(-uEra,0.));gl_FragColor=vec4(c,1.);}` });
}
