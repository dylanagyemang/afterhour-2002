// Roof runs: two timed routes across the rooftops, on foot. No float pack until you finish or give up. The roofs are the city's
// own; the decks, bars and boards between them are built here. In first person or third, it is all done with js/parkour.js.
import * as THREE from 'three';
import { Beams, GB, clamp, mat } from './core.js';
import { Jet } from './jets.js';

const V = THREE.Vector3, RED = [.9, .09, .05], WHITE = [.93, .95, .96], STEEL = [.3, .33, .36], LAMP = [1, .5, .12], BAR = 1.02; // BAR: room under a bar you slide below
/* Along: which way the route runs. Positions are s (metres along) and l (metres across).
   path: s, l, height and what is there: j a gap to jump, g a bar to slide under, c a mark you come back to after a fall. */
export const ROUTES = [
  { id: 'south', name: 'South roofs', along: 'x', medals: [56, 66, 84], ring: [-103, 266, 20.6], street: [-84, .15, 283], near: '#ff5a2a', build(k) {
    const { deck, box, gate, link, sign } = k;
    k.mark(-103, 266, 20.6); box(-88, -87.2, 266, 7, 20.6, .9); box(-74, -73.2, 266, 7, 20.6, .9); sign(-62, 266, 20.6); k.pt(-88, 266, 20.6); k.pt(-58.4, 266, 20.6, 'j');
    link(-57.5, 20.6, -25.4, 22.6, 266); deck(-53.4, -47.6, 266, 20.9); k.pt(-48.4, 266, 20.9, 'j'); deck(-42.6, -36, 266, 21.5); box(-40, -39.4, 266, 3, 21.5, .85); k.pt(-36.8, 266, 21.5, 'j'); deck(-31, -27.4, 266, 22.1);
    k.mark(-23, 266, 22.6); gate(-10, 266, 11, 22.6); k.pt(-10, 266, 22.6, 'g'); box(4, 5, 266, 12, 22.6, 2.2); k.pt(4, 266, 22.6); box(14, 14.8, 268, 9, 22.6, .9); sign(20, 271, 22.6); k.pt(24.4, 271, 22.6, 'j');
    link(25.4, 22.6, 57, 22.8, 275.5); deck(29.8, 35.6, 272.5, 22.8); k.pt(30.6, 272.5, 22.8); k.pt(34.8, 273.4, 22.8, 'j'); deck(40, 45.6, 276.6, 22.8); k.pt(41, 276.6, 22.8); k.pt(44.8, 277.4, 22.8, 'j'); deck(50, 57.6, 280.5, 22.9);
    k.mark(52.5, 280.4, 22.9); k.pt(56.9, 279.4, 22.9, 'jw'); deck(68.5, 74.4, 280.3, 22.7, 3.2); k.pt(69.5, 279.9, 22.7); k.pt(73.6, 279.9, 22.7, 'j'); deck(79.4, 88.4, 280.3, 22.7, 3.2); box(82, 82.7, 280.3, 3.2, 22.7, .9); k.pt(87.6, 279.4, 22.7, 'jw'); deck(99.4, 111, 280.3, 22.5, 3.2); gate(104.5, 280.3, 3.2, 22.5); k.pt(104.5, 280.3, 22.5, 'g');
    k.mark(101, 280.3, 22.5, 3); k.pt(110.2, 280.3, 22.5, 'j'); link(111, 22.5, 141.3, 22.4, 280.3); deck(116, 127, 280.3, 22.5, 1.2); k.pt(126.2, 280.3, 22.5, 'j'); deck(132, 142.4, 280.3, 22.4, 3.2);
    k.mark(134.5, 280.3, 22.4); k.pt(141.6, 279.4, 22.4, 'jw'); deck(153, 169.6, 280.3, 22.2, 3.2); box(159.6, 169.6, 280.3, 3.2, 22.2, 2.2, WHITE); box(164.4, 169.6, 280.3, 3.2, 24.4, 2.2); k.pt(160.5, 280.2, 24.4); k.pt(168.7, 279.6, 26.6, 'j'); deck(172.6, 178.6, 277.6, 28.2, 3.4); k.pt(174.5, 277.2, 28.2);
    k.mark(178, 270.5, 29.3); sign(187, 268, 29.3); k.pt(190.6, 267.6, 29.3, 'j'); link(191.4, 29.3, 225.5, 28, 269.5); deck(196, 209.4, 268.6, 28.9); gate(200, 268.6, 3, 28.9); gate(205, 268.6, 3, 28.9); k.pt(200, 268.6, 28.9, 'g'); k.pt(205, 268.6, 28.9, 'g'); k.pt(208.6, 269, 28.9, 'j'); deck(214.6, 220.2, 271.4, 28.5); k.pt(219.4, 271.8, 28.5, 'j');
    k.mark(229, 274.2, 28); box(236, 236.8, 274.2, 8.6, 28, .9); box(245, 246, 274.2, 8.6, 28, 2.2); gate(257, 274.2, 8.8, 28); k.pt(236, 274.2, 28); k.pt(245, 274.2, 28); k.pt(257, 274.2, 28, 'g'); box(266, 266.8, 274.2, 8.6, 28, .9); k.pt(277.6, 273.6, 28, 'j');
    link(278.5, 28, 313.7, 26.5, 271); deck(283.4, 289, 272.4, 27.6); k.mark(284.8, 272.4, 27.6, 2); box(288.6, 302, 270.5, .4, 25.5, 6.2, WHITE); k.pt(288.4, 271.2, 27.6, 'jw'); deck(301, 307, 271.6, 26.9); k.pt(306.2, 270.8, 26.9, 'j');
    k.pt(314.6, 268.2, 26.5); k.pt(321.2, 267, 26.5, 'j'); k.pt(330, 266, 20.4); k.end(339, 266, 20.4);
  } },
  { id: 'west', name: 'West side', along: 'z', medals: [50, 59, 76], ring: [-275, -350, 20], street: [-350, .15, -222.5], near: '#ffb21a', build(k) {
    const { deck, box, gate, link, sign } = k;
    k.mark(-275, -350, 20); box(-263.5, -259, -350, 5, 20, 1.2, WHITE); box(-259, -254, -350, 5, 20, 3.1); k.pt(-262, -350, 21.2); k.pt(-254.9, -350, 23.1, 'j');
    k.mark(-248, -350, 26); gate(-241, -350, 12, 26); k.pt(-241, -350, 26, 'g'); box(-233, -232.2, -350, 10, 26, .9); k.pt(-226.2, -350, 26, 'j');
    link(-225.3, 26, -194.7, 24.5, -350); deck(-220.6, -213.8, -350, 25.9); k.mark(-219.4, -350, 25.9, 2); box(-214, -201.5, -351.8, .4, 23.6, 6.2, WHITE); k.pt(-214.6, -351.1, 25.9, 'jw'); deck(-202.4, -199.2, -350.4, 25.2); k.pt(-200, -350.2, 25.2, 'j');
    k.mark(-192.6, -350, 24.5); box(-184, -183, -350, 12, 24.5, 2.2); k.pt(-184, -350, 24.5); sign(-174, -350, 24.5); k.pt(-170.6, -350, 24.5, 'j');
    k.mark(-163, -349, 20.3); box(-157, -156.2, -347, 9, 20.3, .9); gate(-149, -345, 12, 20.3); k.pt(-149, -345, 20.3, 'g'); k.pt(-142.2, -340.6, 20.3, 'j');
    link(-141.3, 20.3, -110.5, 16, -330); deck(-137.4, -131.6, -337.4, 20); k.pt(-136, -337.4, 20); k.pt(-132.4, -336.3, 20, 'j'); deck(-127.8, -122.6, -331, 19.2); k.pt(-126.4, -331, 19.2); k.pt(-123.4, -330, 19.2, 'j'); deck(-118.6, -113.8, -325, 18.2); k.pt(-117.4, -325, 18.2); k.pt(-114.5, -324.2, 18.2, 'j');
    k.mark(-107, -318, 16); box(-99, -98.2, -317.5, 13, 16, .9); k.pt(-86.8, -317.5, 16, 'j'); k.pt(-80, -317.5, 17.5); gate(-70, -317.5, 13, 17.5); k.pt(-70, -317.5, 17.5, 'g'); k.pt(-58.4, -318, 17.5, 'j');
    link(-57.5, 17.5, -27, 17.9, -322); deck(-53, -46.4, -319.4, 17.7); k.mark(-52, -319.4, 17.7, 2); k.pt(-47.2, -320.4, 17.7, 'j'); deck(-41.8, -31.6, -323.4, 17.9, 1.2); k.pt(-41, -323.4, 17.9); k.pt(-32.4, -323.6, 17.9, 'j'); deck(-27.2, -22.6, -327, 17.9, 2.8);
    k.mark(-26, -327, 17.9, 2); k.pt(-23.4, -326.2, 17.9, 'jw'); deck(-12, -8.2, -327, 17.7, 2.8); k.pt(-11, -327, 17.7); k.pt(-9, -327, 17.7, 'j'); deck(-3, 4.4, -327, 17.4, 2.8); k.pt(3.2, -326.6, 17.4);
    k.mark(6.4, -320, 17.2); box(14, 15, -317.5, 13, 17.2, 2.2); k.pt(14, -317.5, 17.2); k.pt(25.6, -317.5, 17.2, 'j');
    link(26.5, 17.2, 57.3, 19.2, -317.5); deck(31.4, 37, -317.5, 17.6); k.mark(32.6, -317.5, 17.6, 2); box(36.6, 49.4, -315.7, .4, 15.6, 6.2, WHITE); k.pt(36.2, -316.4, 17.6, 'jw'); deck(48.2, 52.6, -317.2, 18.2); k.pt(51.8, -317.4, 18.2, 'j');
    k.mark(60, -317.8, 19.2); box(67, 67.8, -317.8, 12, 19.2, .9); box(77.4, 82.3, -317.8, 5, 19.2, 1.3); k.pt(79, -317.8, 20.5); k.pt(81.5, -317.8, 20.5, 'j'); k.pt(90, -317.8, 22.2); k.end(102, -317.8, 22.2);
  } }
];
for (const r of ROUTES) { // the plan of each, before anything is built. js/eras.js keeps clear of these points
  r.parts = []; r.path = []; r.marks = []; r.ropes = []; const w = r.along === 'x' ? (s, l) => [s, l] : (s, l) => [l, s], add = (s0, s1, l, wide, y0, y1, c, kind) => { const [x, z] = w((s0 + s1) / 2, l), len = s1 - s0; r.parts.push({ x, z, w: r.along === 'x' ? len : wide, d: r.along === 'x' ? wide : len, y0, y1, c, kind }); };
  const pt = (s, l, y, how = '') => { const [x, z] = w(s, l); r.path.push({ p: new V(x, y, z), how }); }, mark = (s, l, y) => { pt(s, l, y, 'c'); r.marks.push(r.path.at(-1).p); };
  r.build({ pt, mark, end(s, l, y) { mark(s, l, y); }, deck: (a, b, l, y, wide = 3) => add(a, b, l, wide, y - .35, y, RED, 'deck'), box: (a, b, l, wide, y, h, c = RED) => add(a, b, l, wide, y, y + h, c, 'box'),
    gate(s, l, wide, y) { add(s - .3, s + .3, l, wide, y + BAR, y + BAR + 1.5, RED, 'gate'); for (const q of [-1, 1]) add(s - .12, s + .12, l + q * (wide / 2 - .1), .2, y, y + BAR, STEEL, 'post'); },
    link(a, ya, b, yb, l) { for (const q of [-1, 1]) { const [x0, z0] = w(a, l + q * 2.4), [x1, z1] = w(b, l + q * 2.4); r.ropes.push([new V(x0, ya - .5, z0), new V(x1, yb - .5, z1)]); } }, sign(s, l, y) { r.arrow = r.arrow || []; const [x, z] = w(s, l); r.arrow.push([x, y, z]); } });
  r.at = Object.fromEntries([['ring', new V(...(r.along === 'x' ? [r.ring[0], r.ring[2], r.ring[1]] : [r.ring[1], r.ring[2], r.ring[0]]))], ['street', new V(...r.street)]]);
}
export const roofPoints = () => ROUTES.flatMap(r => { const o = []; for (const q of r.parts) for (let a = 0; a <= 1; a += .25) o.push([q.x + (a - .5) * (q.w > q.d ? q.w : 0), (q.y0 + q.y1) / 2 + .8, q.z + (a - .5) * (q.d > q.w ? q.d : 0), 3]); for (let i = 1; i < r.path.length; i++) { const a = r.path[i - 1].p, b = r.path[i].p, n = Math.ceil(a.distanceTo(b) / 4); for (let k = 0; k <= n; k++) o.push([a.x + (b.x - a.x) * k / n, a.y + (b.y - a.y) * k / n + 1, a.z + (b.z - a.z) * k / n, 3]); } o.push([r.at.street.x, 2, r.at.street.z, 4]); return o; });

export function createRoofs(scene, world, pl, store, { hint, snap, chime }) {
  const hud = document.getElementById('race'), glow = new Beams(3), ghost = new Jet(5), tmp = new V(), up = new V(0, 1, 0), orange = new THREE.Color('#ff7a2a'), g = new GB();
  for (const r of ROUTES) {
    for (const q of r.parts) {
      world.add({ x: q.x, z: q.z, hx: q.w / 2, hz: q.d / 2, y0: q.y0, y1: q.y1, thin: q.kind === 'gate' || q.kind === 'post' }); const h = q.y1 - q.y0, long = Math.max(q.w, q.d), wide = Math.min(q.w, q.d), X = q.w > q.d;
      if (q.kind === 'deck') { // red deck, white edges with a lamp strip under each, ribs below
        g.box(q.x, q.y0, q.z, q.w, h, q.d, RED, 0, { skip: 'B' }); for (const s of [-1, 1]) { const o = s * (wide / 2 - .09), a = X ? 0 : o, b = X ? o : 0; g.box(q.x + a, q.y1, q.z + b, X ? q.w : .16, .02, X ? .16 : q.d, WHITE, .12); const e = s * (wide / 2 + .02); g.box(q.x + (X ? 0 : e), q.y0 + .06, q.z + (X ? e : 0), X ? q.w - .3 : .04, .07, X ? .04 : q.d - .3, LAMP, 1.3); }
        for (const s of [-1, 1]) { const o = s * (long / 2 - .5); g.box(q.x + (X ? o : 0), q.y0 - .2, q.z + (X ? 0 : o), X ? .22 : 5, .2, X ? 5 : .22, STEEL, 0, { skip: 'B' }); }
      } else if (q.kind === 'gate') { const n = Math.max(2, Math.round(Math.max(q.w, q.d) / .8)), A = q.d > q.w; for (let i = 0; i < n; i++) { const o = ((i + .5) / n - .5) * Math.max(q.w, q.d); g.box(q.x + (A ? 0 : o), q.y0, q.z + (A ? o : 0), A ? q.w : q.w / n, h, A ? q.d / n : q.d, i % 2 ? WHITE : RED, 0, { skip: 'B' }); } g.box(q.x, q.y0 - .05, q.z, A ? .08 : q.w, .05, A ? q.d : .08, LAMP, 1.5); }
      else { g.box(q.x, q.y0, q.z, q.w, h, q.d, q.c, 0, { skip: 'B' }); if (q.kind === 'box') g.box(q.x, q.y1, q.z, q.w + .06, .03, q.d + .06, q.c === RED ? WHITE : RED, .1); }
    }
    for (const [a, b] of r.ropes) { const l = a.distanceTo(b); g.mtx(new THREE.Matrix4().compose(a.clone().lerp(b, .5), new THREE.Quaternion().setFromUnitVectors(new V(0, 0, 1), b.clone().sub(a).normalize()), new V(1, 1, 1))).box(0, -.06, 0, .12, .12, l + 1.4, STEEL, 0, { skip: 'B' }).home(); }
    for (const [x, y, z] of r.arrow || []) for (let k = 0; k < 3; k++) for (const s of [-1, 1]) { const c = Math.SQRT1_2, d = k * 1.1; g.at(x + (r.along === 'x' ? d : s * .5), y, z + (r.along === 'x' ? s * .5 : d), (r.along === 'x' ? Math.PI / 2 : 0) + s * Math.PI / 4 * (r.along === 'x' ? -1 : -1)).box(0, .012, 0, .26, .014, 1.5, RED, .1).home(); }
  }
  const body = g.mesh(mat({})); body.geometry.computeBoundingSphere(); scene.add(body); glow.mesh.visible = false; scene.add(glow.mesh);
  let run = null, clock = 0, mark = 0, falls = 0, log = [], old = null, lowest = 0, shown = 0;
  const secs = v => `${Math.floor(v / 60)}:${(v % 60).toFixed(1).padStart(4, '0')}`, medal = (r, t) => ['Gold', 'Silver', 'Bronze'][r.medals.findIndex(m => t <= m)] || '';
  function place() { const a = run.marks[mark], b = run.path[run.path.findIndex(q => q.p === a) + 1]?.p || a; pl.p.copy(a); pl.p.y += .02; pl.v.set(0, 0, 0); pl.fly = false; pl.ground = true; pl.yaw = Math.atan2(a.x - b.x, a.z - b.z); pl.pitch = -.08; pl.face = pl.yaw + Math.PI; snap(); }
  function stop() { if (!run) return; document.body.classList.remove('running'); run = null; hud.hidden = true; glow.mesh.visible = false; ghost.hide(); }
  return {
    get active() { return !!run; }, get waiting() { return !!run && clock < 0; }, get run() { return run; }, get mark() { return mark; }, get goal() { return run?.marks[mark + 1] || null; }, get clock() { return clock; }, get falls() { return falls; }, stop, body, ghost,
    near: p => ROUTES.find(r => p.distanceTo(r.at.ring) < 2.6 || p.distanceTo(r.at.street) < 2.6),
    launch(r, words) { run = r; clock = -3; mark = 0; falls = 0; log = []; const b = store.get('roof-' + r.id, null); old = b?.log?.length ? b : null; hud.hidden = false; document.body.classList.add('running'); place(); hint(words, 6); },
    update(dt) {
      clock += dt; const next = run.marks[mark + 1]; if (clock < 0) { hud.textContent = `${run.name.toUpperCase()}  /  ${Math.ceil(-clock)}`; return; }
      if (clock * 8 >= log.length / 4) log.push(+pl.p.x.toFixed(2), +pl.p.y.toFixed(2), +pl.p.z.toFixed(2), +pl.face.toFixed(2));
      for (const k of [mark + 1, mark + 2]) { const q = run.marks[k]; if (q && Math.hypot(q.x - pl.p.x, q.z - pl.p.z) < 5 && Math.abs(q.y - pl.p.y) < 3.2) { mark = k; if (k < run.marks.length - 1) chime(k); break; } }
      if (mark === run.marks.length - 1) {
        const key = 'roof-' + run.id, best = store.get(key, null), record = !best || clock < best.t, m = medal(run, clock); if (record) store.set(key, { t: +clock.toFixed(2), log });
        hint(`${run.name}: ${secs(clock)}${m ? '. ' + m : ''}${record ? (best ? '. Your best yet!' : '') : '. Best ' + secs(best.t)}${falls ? `. ${falls} ${falls === 1 ? 'fall' : 'falls'}` : '. No falls'}`, 8); stop(); return 'end';
      }
      lowest = Math.min(run.marks[mark].y, next.y) - 4.2; if (pl.p.y < lowest) { falls++; place(); hint('Back to the last mark.', 1.6); }
      const b = store.get('roof-' + run.id, null); hud.textContent = `${run.name}  \u00b7  ${mark}/${run.marks.length - 1}  \u00b7  ${secs(clock)}${b ? '  \u00b7  best ' + secs(b.t) : '  \u00b7  gold ' + secs(run.medals[0])}`;
    },
    draw(dt, t) { // a light at the next mark, and your best run beside you
      if (!run) return; const q = run.marks[mark + 1]; glow.mesh.visible = !!q; if (q) { glow.set(0, tmp.copy(q).setY(q.y - .1), up, 13, .5, .34, orange, .55); glow.set(1, tmp, up, 26, .12, .1, orange, .8); glow.set(2, tmp, up, 2.2, 1.7, 1.5, orange, .22 + .06 * Math.sin(t * 3)); glow.done(); }
      if (!old || clock < 0) return ghost.hide(); const f = clock * 8, i = Math.floor(f), L = old.log, n = L.length / 4; if (i >= n - 1) return ghost.hide();
      const k = f - i, a = i * 4, b = a + 4, dx = L[b] - L[a], dz = L[b + 2] - L[a + 2], dy = (L[b + 1] - L[a + 1]) * 8, sp = Math.hypot(dx, dz) * 8; if (sp > 40) return; ghost.p.set(L[a] + dx * k, L[a + 1] + (L[b + 1] - L[a + 1]) * k, L[a + 2] + dz * k); ghost.face += Math.atan2(Math.sin(L[b + 3] - ghost.face), Math.cos(L[b + 3] - ghost.face)) * Math.min(1, dt * 9);
      const G = ghost.goal; G.fill(0); if (Math.abs(dy) > 1.6) { G[0] = G[3] = -.8; G[1] = .7; G[4] = -.7; G[2] = G[5] = -.5; G[6] = -.6; G[7] = 1; G[8] = .15; G[9] = .5; } else { shown += sp * dt * 1.75; const s = Math.sin(shown), c = Math.cos(shown), w = clamp(sp / 9, 0, 1) * .95; G[6] = -s * w; G[8] = s * w; G[7] = Math.max(0, c) * w * 1.5; G[9] = Math.max(0, -c) * w * 1.5; G[0] = s * w; G[3] = -s * w; G[2] = G[5] = -1.4 * w; G[1] = .1; G[4] = -.1; G[11] = .2 * w; } ghost.show(dt, scene, null);
    },
    best: r => { const b = store.get('roof-' + r.id, null); return b ? `Best ${secs(b.t)}${medal(r, b.t) ? ', ' + medal(r, b.t).toLowerCase() : ''}` : 'Not run yet'; }
  };
}
