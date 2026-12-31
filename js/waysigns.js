// The way to the lifts and the stairs, the way people who live there would tell you: in the corner of a dentist's poster, under the name of a
// noodle shop, in old paint on a wall. Every one tells the truth. The arrows come from the same grid of cells as the walls.
import { mat, rng, v3 } from './core.js';
import { FONTS, cv, fit, tex } from './textures.js';

const DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0]], KINDS = 8, S = 320; // each kind of notice comes four times: for the lift or the stairs, pointing left or right
const SIZE = [1.15, 1.25, .8, 1.9, .85, .85, .95, .7], HIGH = [1.62, 1.5, 1.95, 2.2, 1.6, 1.55, 1.5, 1.6], LIT = 3; // width and height of the middle in metres, and the one with a lamp in it
const CJK = '"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif', HAND = `"Segoe Print","Bradley Hand","Comic Sans MS",${CJK}`, TYPED = `"Courier New",${CJK}`;

let sheet = null, stuff = null;
function draw() {
  if (sheet) return sheet; const [c, x] = cv(S * 8, S * 4), r = rng(4127), M = S / 2;
  const box = (col, X, Y, w, h) => { x.fillStyle = col; x.fillRect(X, Y, w, h); }, text = (s, X, Y, px, w, col, f = CJK, wt = '900') => { x.textAlign = 'center'; x.textBaseline = 'middle'; fit(x, s, w, px, f, wt); x.fillStyle = col; x.fillText(s, X, Y); };
  // d: 1 to the right, -1 to the left
  const arrow = (X, Y, l, d, col, w = 5) => { x.strokeStyle = col; x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(X - d * l / 2, Y); x.lineTo(X + d * l / 2, Y); x.moveTo(X + d * (l / 2 - w * 2.2), Y - w * 2); x.lineTo(X + d * l / 2, Y); x.lineTo(X + d * (l / 2 - w * 2.2), Y + w * 2); x.stroke(); };
  // A line of words with the arrow on the side it points to.
  const line = (s, Y, px, w, d, col, f, wt, l = 34) => { text(s, M - d * (l / 2 + 5), Y, px, w - l - 12, col, f, wt); const q = Math.min(w - l - 12, x.measureText(s).width); arrow(M + d * (q / 2 + 7), Y, l, d, col, Math.max(3, px / 7)); };
  const wear = (n, a = .3) => { x.globalCompositeOperation = 'source-atop'; for (let i = 0; i < n; i++) { const X = r() * S, Y = r() * S, l = 30 + r() * 150, g = x.createLinearGradient(0, Y, 0, Y + l); g.addColorStop(0, `rgba(48,34,20,${r() * a})`); g.addColorStop(1, 'rgba(48,34,20,0)'); x.fillStyle = g; x.fillRect(X, Y, 2 + r() * 8, l); for (let k = 0; k < 4; k++) box(`rgba(${r() < .6 ? '30,28,22' : '235,230,210'},${r() * a})`, r() * S, r() * S, 1 + r() * 5, 1 + r() * 4); } x.globalCompositeOperation = 'source-over'; };
  const torn = (X, Y, w, h, n) => { x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; for (let i = 0; i < n; i++) { const e = r() * 4 | 0, a = X + (e < 2 ? r() * w : e < 3 ? 0 : w), b = Y + (e > 1 ? r() * h : e ? 0 : h); x.beginPath(); for (let k = 0; k < 6; k++) x.lineTo(a + (r() - .5) * 26, b + (r() - .5) * 26); x.fill(); } x.globalCompositeOperation = 'source-over'; };
  const sheetOf = (col, w, h, tilt = .05) => { x.translate(M, M); x.rotate((r() - .5) * tilt); x.translate(-M, -M); box('rgba(24,22,18,1)', M - w / 2 + 2, M - h / 2 + 3, w, h); box(col, M - w / 2, M - h / 2, w, h); };
  const paint = [
    (up, d) => { const a = up ? '#cfc6a8' : '#b8473a', b = up ? '#7c2a22' : '#f0e2bc'; sheetOf(a, 224, 292); x.strokeStyle = b; x.lineWidth = 4; x.strokeRect(56, 22, 208, 276); text(up ? '裁縫' : '牙科', M, 84, 84, 190, b); text(up ? 'MADAM KO, TAILOR' : 'PAINLESS DENTIST', M, 146, 24, 186, b, FONTS.F2); for (let i = 0; i < 3; i++) box(b, 78, 172 + i * 13, 100 + r() * 60, 4); text(up ? '3/F, FRONT ROOM' : '18/F, FLAT C', M, 222, 20, 180, b, FONTS.F2); wear(26); torn(48, 14, 224, 200, 10); line(up ? '樓梯 by the stairs' : '電梯 by the lift', 256, 22, 200, d, b, CJK, '700', 30); },
    (up, d) => { const col = up ? '#d8674e' : '#7fc0c4'; text(up ? '樓梯' : '電梯', M - d * 34, M - 6, 92, 190, col); text(up ? 'STAIRS' : 'LIFT', M - d * 34, M + 58, 36, 170, col, FONTS.F2); arrow(M + d * 104, M + 4, 62, d, col, 11); for (let i = 0; i < 7; i++) box(col, 80 + r() * 160, M + 60, 2 + r() * 3, 14 + r() * 40); x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 520; i++) box('#000', r() * S, r() * S, 1 + r() * 5, 1 + r() * 3); x.globalCompositeOperation = 'source-over'; },
    (up, d) => { const a = up ? '#3f6a5c' : '#274a72', b = '#dcd7c2'; box(a, 22, 96, 276, 128); x.strokeStyle = b; x.lineWidth = 4; x.strokeRect(31, 105, 258, 110); text(up ? '九龍巷  LANE 9' : '東頭巷  LANE 4', M, 142, 38, 236, b); line(up ? 'STAIRS' : 'LIFT', 188, 24, 170, d, b, FONTS.F2, '700', 32); wear(34, .5); x.fillStyle = '#5a3520'; for (const X of [40, 280]) for (const Y of [114, 206]) { x.beginPath(); x.arc(X, Y, 4 + r() * 6, 0, 7); x.fill(); } },
    (up, d) => { const a = up ? '#0f4a3e' : '#8c241c', b = '#ffeec4'; box('#1c1d1a', 4, 104, 312, 112); box(a, 9, 109, 302, 102); text(up ? '記興茶餐廳' : '和記粥麵', M, 142, 52, 280, b); line(up ? 'HING KEE TEA, past the stairs' : 'WO KEE NOODLES, past the lift', 190, 21, 290, d, b, CJK, '700', 28); wear(10, .2); },
    (up, d) => { sheetOf('#d8d3c0', 218, 270); const b = '#2a2824'; text('通告 NOTICE', M, 60, 32, 190, '#8c2a22'); (up ? ['Do not leave', 'bicycles, stoves or', 'mahjong tables on', 'the STAIRS.'] : ['No carts. No pigs.', 'Not more than six', 'persons in the LIFT', 'at one time.']).forEach((s, i) => text(s, M, 104 + i * 27, 21, 196, b, TYPED, '700')); line(up ? '樓梯' : '電梯', 226, 24, 130, d, b, CJK, '700', 30); text('Residents’ committee', M, 262, 15, 180, b, TYPED, '400'); wear(20); torn(51, 25, 218, 270, 6); },
    (up, d) => { sheetOf(up ? '#c9b25a' : '#a9b8a6', 230, 230, .12); const b = '#26221e'; text(up ? '貸間' : '搬屋', M, 100, 70, 190, b); text(up ? 'ROOM TO LET' : 'WE MOVE HOUSES', M, 154, 26, 200, b, FONTS.F2); text(up ? 'dry, one window, no dogs' : 'also pianos, also at night', M, 186, 17, 200, b, TYPED, '700'); line(up ? 'up the stairs' : 'ask by the lift', 232, 19, 190, d, b, TYPED, '700', 26); for (let i = 1; i < 7; i++) box('rgba(30,26,22,.55)', 45 + i * 33, 254, 2, 20); wear(18); torn(45, 45, 230, 230, 8); },
    (up, d) => { sheetOf('#a07c50', 262, 190, .1); const b = '#1f1a16'; for (let i = 0; i < 16; i++) box('rgba(60,40,20,.2)', 29, 68 + i * 12, 262, 2); text(up ? '魚蛋 upstairs!!' : '送貨 deliveries', M, 116, 38, 230, b, HAND, '700'); line(up ? 'stairs' : 'use lift', 176, 38, 200, d, b, HAND, '700', 50); text(up ? 'best in the city' : 'ring twice', M, 224, 20, 200, '#7c241c', HAND, '700'); wear(14); },
    (up, d) => { const a = up ? '#d9d4c4' : '#c9a83a', b = '#1c1b18'; x.fillStyle = a; x.beginPath(); x.arc(M, M, 128, 0, 7); x.fill(); x.strokeStyle = b; x.lineWidth = 5; x.beginPath(); x.arc(M, M, 116, 0, 7); x.stroke(); text(up ? '幼稚園' : '小心', M, 106, 50, 170, b); text(up ? 'KINDERGARTEN 2/F' : 'MIND YOUR FINGERS', M, 158, 20, 200, b, FONTS.F2); line(up ? 'hold the rail' : 'lift gate', 204, 21, 180, d, b, CJK, '700', 30); wear(26, .4); }
  ];
  for (let n = 0; n < KINDS * 4; n++) { x.save(); x.translate(n % 8 * S, (n >> 3) * S); x.beginPath(); x.rect(4, 4, S - 8, S - 8); x.clip(); paint[n % 8](n >> 3 & 1, n >> 4 ? -1 : 1); x.restore(); }
  return sheet = tex(c);
}
export const signStuff = () => stuff ||= mat({ defs: ['MAP', 'CUT'], map: draw() });

/* One floor. cells: every place you can stand, open(i, k): is it one, wall(i, k, dx, dz): is there a plain wall on that side of it, goals: the cells in front
   of the lifts and of the stairs, xz: the middle of a cell, busy: places on the walls that are taken, papers: posters that paint would disappear on. Returns what it put up. */
export function post(g, { cells, open, wall, goals, xz, y, busy, papers = [], r }) {
  const made = [], key = (i, k) => i * 1000 + k;
  const fields = goals.map(list => { const next = new Map(), dist = new Map(), q = []; for (const c of list) if (open(...c)) { dist.set(key(...c), 0); q.push(c); } for (let h = 0; h < q.length; h++) { const [i, k] = q[h]; for (const [dx, dz] of DIRS) { const a = i + dx, b = k + dz, n = key(a, b); if (dist.has(n) || !open(a, b)) continue; dist.set(n, dist.get(key(i, k)) + 1); next.set(n, [-dx, -dz]); q.push([a, b]); } } return { next, dist }; });
  const put = (i, k, up, choice) => {
    const way = fields[up].next.get(key(i, k)); if (!way || fields[up].dist.get(key(i, k)) < 2 || made.some(m => m.up === up && Math.abs(m.i - i) + Math.abs(m.k - k) < 3)) return;
    const from = r() * 4 | 0; for (let t = 0; t < 4; t++) {
      const [dx, dz] = DIRS[(from + t) % 4], side = way[0] * -dz + way[1] * dx; if (!side || !wall(i, k, dx, dz)) continue; // somebody who looks at the wall has (-dz, dx) on their right
      const w = SIZE[choice], [cx, cz] = xz(i, k); for (const e of [(r() - .5) * 1.6, -1, 1, 0]) {
        if (Math.abs(e) + w / 2 > 1.95) continue; const x = cx + dx * 1.955 - dz * e, z = cz + dz * 1.955 + dx * e; if (busy.some(b => Math.abs(b[1] - y) < 2.6 && Math.hypot(b[0] - x, b[2] - z) < w / 2 + (b[3] ?? .4)) || (choice === 1 && papers.some(b => Math.abs(b[1] - y) < 2.6 && Math.hypot(b[0] - x, b[2] - z) < w / 2 + b[3]))) continue;
        const n = choice + up * 8 + (side < 0 ? 16 : 0), a = n % 8 / 8, b = 1 - ((n >> 3) + 1) / 4, u = 1 / 8, v = 1 / 4, h = w / 2, f = .72 + r() * .28;
        g.at(x, y + HIGH[choice], z, Math.atan2(-dx, -dz)).quad(v3(-h, -h, 0), v3(h, -h, 0), v3(h, h, 0), v3(-h, h, 0), v3(0, 0, 1), [[a, b], [a + u, b], [a + u, b + v], [a, b + v]], [f, f, f], choice === LIT ? .55 : 0).home();
        busy.push([x, y, z, w / 2]); made.push({ i, k, up, choice, side, way, x, y: y + HIGH[choice], z, dx, dz }); return true;
      }
    }
  };
  let turn = r() * KINDS | 0; const go = (i, k, up) => { if (put(i, k, up, turn % KINDS)) turn += 3; else if (put(i, k, up, 2)) turn++; };
  for (const [i, k] of cells) {
    const ways = DIRS.filter(([dx, dz]) => open(i + dx, k + dz)), straight = ways.length === 2 && ways[0][0] === -ways[1][0] && ways[0][1] === -ways[1][1];
    const near = +((fields[1].dist.get(key(i, k)) ?? 1e9) < (fields[0].dist.get(key(i, k)) ?? 1e9)); // mostly to whichever is closer
    if (!straight) { go(i, k, near); if (r() < .5) go(i, k, 1 - near); } else if (r() < .16) go(i, k, r() < .7 ? near : 1 - near);
  }
  return made;
}
