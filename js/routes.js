// How somebody on the run gets about where the buildings stand close together: from roof to roof, over to the wall of a taller one and up it, and through
// the alleys along the walls, from one side to the other and so up to the roof. Roofs are set back and stepped, so nothing here goes by the plans:
// it feels its way along what is really there. Used by js/bounty.js, and through that by js/cores.js.
import * as THREE from 'three';
import { clamp } from './core.js';

const V = THREE.Vector3, RAYS = 20, OUT = 34, GAP = 27, UP = 9, DOWN = 30, CLIMB = 30, SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]]; // OUT: how far they look for the edge, GAP: the widest leap, UP and DOWN: how much higher or lower they land, CLIMB: how far up a wall
const NARROW = 2.2, WIDE = 9, GRIP = .46, RISE = 3.9, SHIFT = 2.1; // how wide an alley may be, how far from a wall you run along it, and how much higher and further on each kick takes you

// walk, arc and body: see js/bounty.js. banned: where nobody runs to.
export function createRoutes({ walk, arc, body, banned, plots }) {
  let known = null, lanes = [], links = new Map(); const fresh = () => { const l = plots(); if (l === known) return; known = l; links = new Map(); lanes = gaps(l); };
  const roomy = (w, x, y, z) => !body(w, x, y, z) && [[.7, 0], [-.7, 0], [0, .7], [0, -.7]].every(([u, v]) => Math.abs(w.floor(x + u, z + v, y + .5) - y) < .5);
  // The wall right beside a point, as the way from it to you. Nothing if there is none, or it is round the corner.
  const wallAt = (w, x, y, z) => SIDES.find(([u, v]) => w.solid(x - u * .75, y, z - v * .75) && w.solid(x - u * .75, y + 1.4, z - v * .75)) || null;
  // Up a wall from a point beside it: as things to do, or nothing.
  function scale(w, x, y, z, n) {
    const X = x - n[0] * 2, Z = z - n[1] * 2, top = w.floor(X, Z, y + CLIMB); if (top < y + 1.2 || body(w, X, top, Z)) return null; for (let h = y + .5; h < top + 1.8; h += .8) if (w.solid(x, h, z)) return null; for (let h = y + 1; h < top - .8; h += 2.4) if (!w.solid(x - n[0] * .8, h, z - n[1] * .8)) return null;
    return [{ kind: 'climb', to: new V(x, top - .15, z), wall: { x: n[0], z: n[1] } }, { kind: 'over', to: new V(X, top, Z) }];
  }
  // Every way on from a roof without coming down to the street. p: where they are, few: only whether there is one.
  function hops(w, p, few) {
    const out = [], n = few ? 12 : RAYS, turn = few ? 0 : Math.random() * .3; for (let i = 0; i < n; i++) {
      const k = turn + i / n * 6.283, u = Math.sin(k), v = Math.cos(k); let e = p, d = 0; for (let r = 1.4; r < OUT; r += 1.4) { const q = walk(w, e, p.x + u * r, p.z + v * r); if (!q || q.y < p.y - 5) break; e = q; d = r; } if (d >= OUT - 2) continue;
      for (let g = 2; g < GAP; g += 1.1) { const x = e.x + u * g, z = e.z + v * g; if (banned(x, z)) break;
        if (w.solid(x, e.y + 1.2, z) && w.solid(x, e.y + 2.6, z)) { // something taller: on to its side, and up
          if (g < 3) break; let X = x, Z = z; for (let s = 0; s < 12 && w.solid(X, e.y + 1.2, Z); s++) { X -= u * .2; Z -= v * .2; } const m = wallAt(w, X, e.y + 1.2, Z); if (!m) break; for (let s = 0; s < 5 && !w.solid(X - m[0] * GRIP, e.y + 1.2, Z - m[1] * GRIP); s++) { X -= m[0] * .1; Z -= m[1] * .1; }
          const up = scale(w, X, e.y - .5, Z, m); if (up) { const to = new V(X, e.y - .5, Z), j = arc(w, e, to, 18); if (j) { out.push({ to: up[1].to, wall: true, legs: [{ kind: 'run', to: e.clone() }, { kind: 'leap', to, ...j }, ...up] }); if (few) return out; } } break; }
        const y = w.floor(x, z, e.y + UP); if (y < 8 || y < e.y - DOWN || Math.abs(y - e.y) < .8 && g < 3) continue; const x1 = x + u * 1.2, z1 = z + v * 1.2, y1 = w.floor(x1, z1, y + 1); if (Math.abs(y1 - y) > .6 || !roomy(w, x1, y1, z1)) continue;
        const to = new V(x1, y1, z1), j = arc(w, e, to, 15 + g * .25); if (!j) continue; out.push({ to, legs: [...(d ? [{ kind: 'run', to: e.clone() }] : []), { kind: 'leap', to, ...j }] }); if (few) return out; break; }
    } return out;
  }
  // Is there a way on from up there? Worked out once for each place, as it takes a moment.
  function leads(w, p) { fresh(); const k = `${Math.round(p.x / 3)},${Math.round(p.z / 3)},${Math.round(p.y / 3)}`; let v = links.get(k); if (v === undefined) links.set(k, v = hops(w, p, true).length > 0); return v; }

  /* ---- alleys ---- */
  // Between two buildings: where its middle runs, how wide it is, and which way the walls face.
  function gaps(l) {
    const o = []; for (let i = 0; i < l.length; i++) for (let j = 0; j < l.length; j++) { const a = l[i], b = l[j]; if (i === j) continue;
      for (const t of [0, 1]) { const A = t ? 'z' : 'x', B = t ? 'x' : 'z', wa = t ? a.d : a.wd, wb = t ? b.d : b.wd, la = t ? a.wd : a.d, lb = t ? b.wd : b.d, lo = a[A] + wa / 2, hi = b[A] - wb / 2, g = hi - lo; if (g < NARROW || g > WIDE) continue; const s = Math.max(a[B] - la / 2, b[B] - lb / 2), e = Math.min(a[B] + la / 2, b[B] + lb / 2); if (e - s < 9) continue; const m = (lo + hi) / 2; o.push({ t, m, s, e, g }); } } return o;
  }
  const at = (g, side, along) => g.t ? [along, g.m + side] : [g.m + side, along]; // side: off its middle, along: how far down it
  // How far to one side of the middle the wall is, at this height. Nothing if there is none within reach.
  function flank(w, g, s, along, y) { for (let d = .3; d < g.g / 2 + 2.5; d += .15) { const [x, z] = at(g, s * d, along); if (w.solid(x, y + .9, z)) return d - GRIP > .1 ? d - GRIP : null; } return null; }
  // In at one end and out at the other, running along the walls, or up between them to the roof.
  function alleys(w, p, out, worth) {
    fresh(); for (const g of lanes) { const [cx, cz] = at(g, 0, (g.s + g.e) / 2); if (Math.hypot(cx - p.x, cz - p.z) > 75 || banned(cx, cz)) continue;
      for (const f of [1, -1]) { const from = f > 0 ? g.s - 1.5 : g.e + 1.5, to = f > 0 ? g.e + 3 : g.s - 3, [x0, z0] = at(g, 0, from), [x1, z1] = at(g, 0, to), d = Math.hypot(x0 - p.x, z0 - p.z); if (d > 48 || d > Math.hypot(x1 - p.x, z1 - p.z)) continue; const u = g.t ? 0 : 1; // which way its walls face: along x or along z
        const mouth = () => { const l = walk(w, p, x0, z0); if (l) return [{ kind: 'run', to: l }]; const [a, b] = g.t ? [x0, p.z] : [p.x, z0], m = walk(w, p, a, b), n = m && walk(w, m, x0, z0); return n ? [{ kind: 'run', to: m }, { kind: 'run', to: n }] : null; }, wall = s => ({ x: -s * u, z: -s * (1 - u) });
        out.push({ s: worth(x1, 0, z1) + 11 - d * .1, alley: true, make() { const l = mouth(); return l && along(w, g, f, from, to, l, wall); } });
        out.push({ s: worth(cx, 20, cz) + 9 - d * .1, alley: true, up: true, make() { const l = mouth(); return l && kicks(w, g, f, from, l, wall); } }); } }
  }
  function along(w, g, f, from, to, legs, wall) {
    const y0 = legs.at(-1).to.y, l = [...legs]; let s = Math.random() < .5 ? 1 : -1, k = from + f * 4, y = y0 + 2.1, any = false; const end = f * (to - 3 * f) - 2.5;
    while (f * k < end) { const stop = f * Math.min(f * k + 9 + Math.random() * 4, end); if (f * (stop - k) < 3) break; let d = 9; for (let a = f * k; a <= f * stop; a += 1.2) { const q = flank(w, g, s, f * a, y), r = flank(w, g, s, f * a, y + 1); if (q === null || r === null || Math.abs(q - (d === 9 ? q : d)) > .4) { d = null; break; } d = q; } if (d === null) { if (any) break; s = -s; const q = flank(w, g, s, k, y); if (q === null) return null; d = q; if (flank(w, g, s, stop, y) === null || Math.abs(flank(w, g, s, stop, y) - d) > .4) return null; }
      const [ax, az] = at(g, s * d, k), [bx, bz] = at(g, s * d, stop); let clear = true; for (let u = 0; u <= 1 && clear; u += .1) { const x = ax + (bx - ax) * u, z = az + (bz - az) * u; if (w.solid(x, y + .4, z) || w.solid(x, y + 1.9, z)) clear = false; } if (!clear) { if (any) break; return null; }
      l.push({ kind: 'kick', to: new V(ax, y, az) }, { kind: 'side', to: new V(bx, y, bz), wall: wall(s) }); any = true; s = -s; k = stop + f * 2.4; }
    if (!any) return null; const p = l.at(-1).to, [x, z] = at(g, 0, to), q = new V(x, w.floor(x, z, y0 + 1.5), z); if (Math.abs(q.y - y0) > 1.6 || body(w, x, q.y, z)) return null; const j = arc(w, p, q, 15); return j && [...l, { kind: 'leap', to: q, ...j }];
  }
  function kicks(w, g, f, from, legs, wall) {
    const y0 = legs.at(-1).to.y, l = [...legs]; let s = Math.random() < .5 ? 1 : -1, k = from + f * 4.5, y = y0 + 2.2, turn = f; if (g.g > 7.5) return null;
    for (let i = 0; i < 12; i++, y += RISE) { if (f * k > f * (f > 0 ? g.e : g.s) - 2.5 || f * k < f * from + 3.5) { turn = -turn; k += turn * SHIFT * 2; } const d = flank(w, g, s, k, y); if (d === null) break; const [x, z] = at(g, s * d, k), p = new V(x, y, z), n = wall(s), a = l.at(-1).to; for (let u = .2; u < 1; u += .2) if (body(w, a.x + (x - a.x) * u, a.y + (y - a.y) * u, a.z + (z - a.z) * u)) return null; if (w.solid(x, y + 1.6, z)) return null; l.push({ kind: 'kick', to: p, wall: n });
      const up = scale(w, x, y, z, [n.x, n.z]); if (up && up[1].to.y - y < RISE + 2.5 && up[1].to.y > 8) return leads(w, up[1].to) ? [...l, ...up] : null; s = -s; k += turn * SHIFT; }
    return null;
  }
  return { hops, leads, alleys, get lanes() { fresh(); return lanes; } };
}
export const landing = (l, k) => clamp(l.long / (l.kind === 'kick' ? 15 : k), .2, .6); // seconds a kick takes
