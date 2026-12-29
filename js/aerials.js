// What builds up on old walls when nobody takes anything down: dishes, aerials, meters, cable runs, greasy ducts, weeds,
// rubbish, torn posters and fallen plaster. Used by the Warren, the streets below it and the B1 tunnels.
// Wall pieces start at the wall and stick out along +z. In the TINT material uv.x = 1 takes the colour of the copy.
import * as THREE from 'three';
import { GB, rgb, rng, v3 } from './core.js';
import { FONTS, cv, fit, tex } from './textures.js';

const W1 = [1, 1, 1], T = { uv: 1 }, X = { uvx: 1 }, steel = rgb('#7e8a86'), dark = rgb('#23272a'), rust = rgb('#6e4630'), black = [.045, .048, .05];
const aim = (x, y, z, tilt, turn = 0, s = 1) => new THREE.Matrix4().compose(v3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, turn, 0, 'YXZ')), v3(s, s, s));
const bowl = (g, r, seg) => { // a dish that opens along +y, with rust eating in from the rim and round the bolts
  const at = k => [r * k, r * .3 * k * k];
  g.lathe([at(.02), at(.16)], seg, rust); g.lathe([at(.16), at(.5), at(.8), at(.94)], seg, W1, 0, X); g.lathe([at(.94), at(1), [r * 1.015, r * .27]], seg, rust);
  for (const a of [-.55, .55]) g.box(a * r, r * .2, r * .45, .025, .02, .3 * r, rust);
  const h = r * .82; // three struts and the receiver
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5, s = Math.sin(a), c = Math.cos(a), p = v3(s * r * .9, r * .25, c * r * .9), q = v3(0, h, 0); for (const u of [v3(c * .024, 0, -s * .024), v3(0, .024, 0)]) g.quad(p, q, q.clone().add(u), p.clone().add(u), u.y ? v3(c, 0, -s) : v3(s, 1, c).normalize(), undefined, dark); }
  g.cyl(0, h - .06, h + .1, 0, .05, .035, 6, W1, 0, X); g.box(0, h + .08, 0, .1, .1, .1, dark);
};
const comb = (g, len, n, wide) => { g.box(0, 0, 0, .035, .035, len, steel); for (let e = 0; e < n; e++) g.box(0, 0, -len / 2 + .06 + e * (len - .12) / (n - 1), wide * (1 - e / n * .45), .022, .022, e % 4 === 2 ? rust : steel); };

let kit;
export function pieces() {
  if (kit) return kit; const r = rng(4402), g = {}, make = n => g[n] = new GB();
  { const d = make('dish'); d.box(0, -.12, .02, .16, .3, .04, rust).box(0, -.02, .16, .045, .045, .3, steel).box(0, -.3, .3, .05, .42, .05, steel).box(0, -.34, .02, .02, .3, .02, black);
    d.mtx(aim(0, .1, .36, .95, .35)); bowl(d, .44, 11); d.home(); for (let i = 0; i < 5; i++) d.box(.03 + .02 * Math.sin(i * 2), -.6 - i * .3, .03, .018, .32, .018, black); }
  { const d = make('roofDish'); for (const [a, b] of [[-.5, -.4], [.5, -.4], [0, .6]]) d.box(a, 0, b, .3, .12, .3, rgb('#6b6a62'));
    d.cyl(0, 0, 1.5, 0, .06, .05, 6, steel); d.box(0, .1, 0, 1.2, .05, .05, rust).box(0, .1, .1, .05, .05, 1.1, rust); d.mtx(aim(0, 1.6, .1, .8)); bowl(d, .95, 16); d.home(); }
  { const m = make('mast'); m.cyl(0, 0, 5.4, 0, .045, .03, 5, steel); m.box(0, .8, 0, .14, .3, .12, rust);
    for (const [y, a, l, n, w] of [[5.2, .2, 1.9, 9, .8], [4.4, 1.7, 1.3, 7, .6], [3.6, -.8, 1.5, 6, 1]]) { m.mtx(aim(0, y, 0, 0, a)); comb(m, l, n, w); m.home(); }
    m.mtx(aim(0, 2.7, .1, .9, 2.4)); bowl(m, .34, 9); m.home();
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + .3, s = Math.sin(a) * 1.7, c = Math.cos(a) * 1.7; m.quad(v3(0, 4.1, 0), v3(.012, 4.1, 0), v3(s + .012, 0, c), v3(s, 0, c), v3(c, 0, -s).normalize(), undefined, black); m.quad(v3(0, 4.1, 0), v3(0, 4.115, 0), v3(s, .02, c), v3(s, 0, c), v3(c, 0, -s).normalize(), undefined, black); } }
  { const y = make('yagi'); y.box(0, 0, .16, .04, .04, .34, rust).box(0, -.5, .02, .1, .12, .04, rust).box(0, -.44, .16, .035, .035, .32, rust); y.cyl(0, -.6, 1.7, .32, .022, .02, 5, steel);
    y.mtx(aim(0, 1.6, .32, 0, 1.25)); comb(y, 1.25, 8, .62); y.home(); y.mtx(aim(0, 1.05, .32, .15, .8)); comb(y, .7, 5, .4); y.home(); for (let i = 0; i < 5; i++) y.box(.035, -.9 + i * .45, .33 - (i < 1 ? .28 : 0), .014, .46, .014, black); }
  { const m = make('meters'); for (let i = 0; i < 5; i++) { const x = -.72 + i * .36, y = 1.25 + (i % 2) * .34; m.box(x, y, .09, .27, .36, .18, W1, 0, T).box(x, y + .17, .185, .17, .12, .01, [.62, .66, .58]).box(x, y + .05, .185, .1, .04, .01, rust); m.box(x - .05, y + .36, .04, .025, 2.6 - y - .36, .025, black).box(x + .05, 0, .04, .03, y, .03, i % 2 ? steel : black); }
    m.box(1.05, .9, .12, .42, .8, .24, rgb('#5d6b62')).box(1.05, 1.5, .245, .16, .13, .01, rgb('#d8b13a')).box(1.05, .9, .245, .02, .8, .01, dark).box(1.0, 1.7, .08, .07, 1.3, .07, steel); m.box(.1, 2.55, .06, 2.4, .07, .1, rust); }
  { const l = make('loom'); // a bundle along one bay of wall, with a few that have worked loose
    for (let c = 0; c < 9; c++) { const y = c * .035 - .1, z = .05 + (c % 3) * .035, sag = c < 6 ? .05 + r() * .1 : .35 + r() * .6, co = c === 4 ? rgb('#7a2f22') : c === 7 ? rgb('#5f6a5a') : black, n = 8; for (let i = 0; i < n; i++) { const h = t => y - Math.sin(t * Math.PI) * sag, a = i / n, b = (i + 1) / n, p = v3(-2 + a * 4, h(a), z), q = v3(-2 + b * 4, h(b), z); for (const [u, o] of [[v3(0, .026, 0), v3(0, 0, 1)], [v3(0, 0, .026), v3(0, 1, 0)]]) l.quad(p, q, q.clone().add(u), p.clone().add(u), o, undefined, co); } }
    for (const x of [-1.9, -.65, .65, 1.9]) l.box(x, -.16, .06, .05, .42, .12, rust); l.box(-1.2, -.2, .1, .34, .3, .18, W1, 0, T); }
  { const d = make('duct'); d.box(0, 2.3, .3, .5, 5.4, .46, W1, 0, T); for (let y = 2.9; y < 7.6; y += 1.15) d.box(0, y, .3, .56, .06, .52, rust); d.box(0, 2.05, .42, .62, .36, .7, rgb('#54514a')).box(0, 2.0, .5, .5, .08, .5, black).box(0, 7.7, .42, .6, .42, .7, W1, 0, T).box(0, 7.76, .78, .46, .28, .02, black);
    for (let i = 0; i < 5; i++) d.box(-.18 + i * .09, 1.85 - r() * .4, .54, .025, .3 + r() * .3, .02, rgb('#2c2015')); }
  { const w = make('weeds'); for (let i = 0; i < 22; i++) { const a = (r() - .5) * 2.8, l = .22 + r() * .4, x = (r() - .5) * .3, dx = Math.sin(a) * l, up = .12 + r() * .25, c = rgb(['#3f5a2c', '#56702f', '#6e7a38', '#2f4a2a'][i % 4]), q = .035; w.quad(v3(x - q, 0, .02), v3(x + q, 0, .02), v3(x + dx * .6 + q, up, .2), v3(x + dx * .6 - q, up, .2), v3(0, .5, .8), undefined, c); w.quad(v3(x + dx * .6 - q, up, .2), v3(x + dx * .6 + q, up, .2), v3(x + dx, up - .16 - r() * .2, .34), v3(x + dx, up - .17 - r() * .2, .34), v3(0, .8, .5), undefined, c); } w.box(0, -.04, .04, .4, .06, .08, rgb('#2c2a20')); }
  { const b = make('bags'); for (const [x, z, s, c] of [[-.4, .4, .34, 0], [.12, .34, .38, 1], [.55, .5, .28, 0], [-.05, .72, .27, 2], [.1, .36, .24, 0]]) { const y = s === .24 ? .55 : s * .72; b.ball(x, y, z, s, 8, [black, [.07, .075, .085], rgb('#3a4a5c')][c], 0, .8); b.box(x, y + s * .7, z, .06, .12, .06, [.1, .1, .1]); }
    b.box(-.95, 0, .3, .6, .42, .44, rgb('#7d6244')).box(-.95, .42, .3, .62, .02, .1, rgb('#a58a5e')).box(.98, 0, .24, .08, .95, .7, rgb('#8a6d4b')); for (let i = 0; i < 7; i++) b.box((r() - .5) * 2.2, 0, .8 + r() * .5, .08 + r() * .14, .02 + r() * .05, .07 + r() * .1, rgb(['#c9c4b2', '#a83f34', '#3f6f8c', '#8a8f86'][i % 4])); }
  { const h = make('heap'); // where dead televisions go
    for (const [x, y, z, s, a] of [[-.7, 0, .42, .62, .2], [.1, 0, .5, .74, -.15], [-.35, .5, .42, .5, .4]]) { h.mtx(aim(x, y, z, 0, a)); h.box(0, 0, 0, s, s * .78, s * .7, W1, 0, T).box(-s * .08, s * .12, s * .352, s * .66, s * .54, .01, [.05, .07, .065]).box(s * .37, s * .2, s * .352, s * .12, s * .4, .01, dark); h.home(); }
    h.mtx(aim(1.15, .35, .4, 1.25, -.3)); bowl(h, .5, 11); h.mtx(aim(-.3, 1.05, .45, .3, 1)); bowl(h, .33, 9); h.mtx(aim(.5, 1, .2, .7, .5)); comb(h, 1.5, 9, .6); h.home(); h.cyl(1.9, 0, .5, .4, .28, .28, 9, rust); for (let i = 0; i < 8; i++) h.box((r() - .5) * 3, 0, .7 + r() * .6, .1 + r() * .2, .05, .1 + r() * .16, i % 2 ? rust : dark); }
  { const d = make('dangle'); // cables that have come away from a ceiling
    for (let c = 0; c < 6; c++) { const x = (r() - .5) * 1.6, z = (r() - .5) * .5, l = .7 + r() * 2; let a = v3(x, 0, z); for (let i = 1; i <= 5; i++) { const t = i / 5, b = v3(x + Math.sin(t * 2.4 + c) * .16, -l * t, z + Math.sin(t * 3 + c * 2) * .1); for (const u of [v3(.03, 0, 0), v3(0, 0, .03)]) d.quad(a, a.clone().add(u), b.clone().add(u), b, v3(u.z, 0, u.x).normalize(), undefined, c === 2 ? rgb('#6a2c20') : black); a = b; } }
    for (let n = 0; n < 8; n++) { const h = t => -Math.sin(t * Math.PI) * 1.1, a = n / 8, b = (n + 1) / 8; for (const u of [v3(0, .03, 0), v3(0, 0, .03)]) d.quad(v3(-2 + a * 4, h(a), .1), v3(-2 + b * 4, h(b), .1), v3(-2 + b * 4, h(b), .1).add(u), v3(-2 + a * 4, h(a), .1).add(u), v3(0, u.z, u.y).normalize(), undefined, black); }
    d.box(-1.4, -.16, 0, .4, .16, .3, rust); }
  return kit = g;
}

/* ---- torn paper, paint and damage: a 4 by 4 sheet, cut out along ragged edges ---- */
let sheet;
export const DECAL = { poster: [0, 1, 2, 3], tag: [4, 5, 6], bills: [7, 8], hole: [9, 10, 11], leak: [12, 13], plate: [14, 15] };
export function scraps() {
  if (sheet) return sheet; const S = 512, [c, x] = cv(S * 4, S * 4), r = rng(8821), any = a => a[r() * a.length | 0];
  const cell = (n, f) => { x.save(); x.translate(n % 4 * S, (n >> 2) * S); x.beginPath(); x.rect(6, 6, S - 12, S - 12); x.clip(); f(); x.restore(); };
  const text = (s, X, Y, px, w, col, f = FONTS.F2, al = 'center') => { x.textAlign = al; x.textBaseline = 'middle'; fit(x, s, w, px, f, '900'); x.fillStyle = col; x.fillText(s, X, Y); };
  const rip = (n, big = 40) => { x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; for (let i = 0; i < n; i++) { const e = r() * 4 | 0, t = r() * S, d = r() * 46, X = e < 2 ? t : e < 3 ? 20 + d : S - 20 - d, Y = e > 1 ? t : e ? 20 + d : S - 20 - d; x.beginPath(); x.moveTo(X, Y); for (let k = 0; k < 7; k++) x.lineTo(X + (r() - .5) * big * 2.4, Y + (r() - .5) * big * 2.4); x.fill(); } x.globalCompositeOperation = 'source-atop'; };
  const foul = (n, a = .22) => { for (let i = 0; i < n; i++) { const X = r() * S, l = 40 + r() * 260, Y = r() * S, g = x.createLinearGradient(0, Y, 0, Y + l); g.addColorStop(0, `rgba(48,34,20,${r() * a})`); g.addColorStop(1, 'rgba(48,34,20,0)'); x.fillStyle = g; x.fillRect(X, Y, 2 + r() * 12, l); } for (let i = 0; i < n * 5; i++) { x.fillStyle = `rgba(${any(['20,22,18', '70,52,30', '235,230,210'])},${r() * a})`; x.fillRect(r() * S, r() * S, 1 + r() * 7, 1 + r() * 5); } };
  [['#b9402c', '#f0dfb4', '夜市', 'NIGHT MARKET'], ['#d9c06a', '#23302f', '修理', 'TV / DISH REPAIR'], ['#2f5f6c', '#e8e0c8', '無線', 'RADIO 2002'], ['#cfc6ac', '#8c2a22', '貸間', 'ROOM TO LET']].forEach(([a, b, jp, en], n) => cell(n, () => {
    x.fillStyle = any(['#a49c84', '#8d8a78']); x.fillRect(60, 24, 380, 460); x.save(); x.translate(256, 256); x.rotate((r() - .5) * .08); x.fillStyle = a; x.fillRect(-190, -225, 380, 450); x.strokeStyle = b; x.lineWidth = 8; x.strokeRect(-172, -207, 344, 414); text(jp, 0, -96, 150, 310, b); text(en, 0, 20, 46, 310, b); for (let i = 0; i < 5; i++) { x.fillStyle = b; x.globalAlpha = .6; x.fillRect(-140, 70 + i * 24, 140 + r() * 140, 8); } x.globalAlpha = 1; x.restore();
    foul(36, .4); rip(34, 34); }));
  [['NO SIGNAL', '#c9432f'], ['九龍', '#2f7f9c'], ['2002', '#c9a53a']].forEach(([s, col], n) => cell(4 + n, () => { x.save(); x.translate(256, 250); x.rotate((r() - .5) * .3); x.lineJoin = 'round'; x.lineWidth = 34; x.strokeStyle = '#141614'; fit(x, s, 400, n === 1 ? 210 : 150, FONTS.F2, '900'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.strokeText(s, 0, 0); x.fillStyle = col; x.fillText(s, 0, 0); for (let i = 0; i < 9; i++) x.fillRect(-180 + r() * 360, 30, 5 + r() * 4, 40 + r() * 120); x.restore(); x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 900; i++) x.fillRect(r() * S, r() * S, 1 + r() * 6, 1 + r() * 4); x.globalCompositeOperation = 'source-over'; }));
  for (const n of [7, 8]) cell(n, () => { for (let i = 0; i < 26; i++) { x.save(); x.translate(50 + r() * 400, 50 + r() * 400); x.rotate((r() - .5) * .5); const w = 60 + r() * 70, h = 40 + r() * 60; x.fillStyle = any(['#d6cfb6', '#c9b88a', '#b9553f', '#8fa39a', '#d8d4c6', '#c7a83c']); x.fillRect(-w / 2, -h / 2, w, h); text(any(['通渠', '開鎖', '搬屋', '電工', '修理', 'CASH', 'DISH', 'KEYS']), 0, -h * .16, 26, w * .8, '#26221e'); x.fillStyle = 'rgba(30,26,22,.7)'; for (let k = 0; k < 2; k++) x.fillRect(-w * .38, h * (.12 + k * .16), w * .76, 4); x.restore(); } x.globalCompositeOperation = 'source-atop'; foul(24, .35); });
  for (const n of [9, 10, 11]) cell(n, () => { // plaster gone, brick showing
    const blob = (k, col) => { x.fillStyle = col; x.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * 6.283, q = k * (150 + 40 * Math.sin(a * 3 + n) + 26 * Math.sin(a * 7 + n * 2) + 12 * Math.sin(a * 17)); x.lineTo(256 + Math.cos(a) * q, 256 + Math.sin(a) * q * (n === 10 ? .7 : 1)); } x.fill(); };
    blob(1.1, '#8f897a'); blob(1.02, '#2c2620'); x.globalCompositeOperation = 'source-atop'; x.save(); x.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * 6.283, q = 150 + 40 * Math.sin(a * 3 + n) + 26 * Math.sin(a * 7 + n * 2) + 12 * Math.sin(a * 17); x.lineTo(256 + Math.cos(a) * q, 262 + Math.sin(a) * q * (n === 10 ? .7 : 1)); } x.clip();
    for (let j = 0; j < 22; j++) for (let i = 0; i < 10; i++) { const v = .6 + r() * .5; x.fillStyle = `rgb(${118 * v | 0},${58 * v | 0},${42 * v | 0})`; x.fillRect(i * 58 - (j % 2) * 29 + 2, j * 24 + 2, 54, 20); } x.restore(); foul(50, .5); });
  for (const n of [12, 13]) cell(n, () => { for (let i = 0; i < 16; i++) { const X = 90 + r() * 330, w = 8 + r() * 26, l = 120 + r() * 350; x.fillStyle = any(n === 12 ? ['#4a2c1a', '#5e3820', '#38251a'] : ['#2f3a26', '#262c22', '#3d4a2c']); x.beginPath(); x.moveTo(X - w, 10); x.lineTo(X + w, 10); x.quadraticCurveTo(X + w * .5, l * .5, X + 2, l); x.lineTo(X - 2, l); x.quadraticCurveTo(X - w * .5, l * .5, X - w, 10); x.fill(); } foul(40, .5); x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 2600; i++) x.fillRect(r() * S, r() ** .6 * S, 1 + r() * 4, 1 + r() * 7); });
  [['#c9a83a', '#1c1b18', '危険', 'HIGH VOLTAGE'], ['#3f6a5c', '#d8d4c0', '九龍巷', 'LANE 9']].forEach(([a, b, jp, en], n) => cell(14 + n, () => { x.fillStyle = a; x.fillRect(70, 120, 372, 270); x.strokeStyle = b; x.lineWidth = 9; x.strokeRect(84, 134, 344, 242); text(jp, 256, 215, 110, 310, b); text(en, 256, 316, 46, 310, b); x.globalCompositeOperation = 'source-atop'; foul(46, .6); x.fillStyle = '#5a3520'; for (let i = 0; i < 40; i++) { x.beginPath(); x.arc(any([70, 442]) + (r() - .5) * 50, 120 + r() * 270, r() * 16, 0, 7); x.fill(); } }));
  return sheet = tex(c);
}
// One scrap on a wall: centre, direction the wall faces, size, which picture.
export function paste(g, x, y, z, ry, w, h, n, co = W1) {
  const e = .008, a = n % 4 / 4 + e / 4, b = 1 - ((n >> 2) + 1) / 4 + e / 4, s = .25 - e / 2;
  g.at(x, y, z, ry).quad(v3(-w / 2, -h / 2, 0), v3(w / 2, -h / 2, 0), v3(w / 2, h / 2, 0), v3(-w / 2, h / 2, 0), v3(0, 0, 1), [[a, b], [a + s, b], [a + s, b + s], [a, b + s]], co).home();
}
