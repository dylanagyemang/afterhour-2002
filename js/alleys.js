// The ways through the Warren above the street, for whoever has to find somebody in it. The same 4 m cells and 3 m storeys the walls are built
// from become a net of points in the open air of the alleys, the square and the shafts between them. From any point one sweep over the net gives
// the way there from everywhere else. Nobody in these games may leave: the last bit of air inside the outer walls is the edge.
import * as THREE from 'three';
import { WARREN } from './core.js';
import { open } from './flyer.js';

const V = THREE.Vector3, C = 4, N = 35, HIGH = 18, HALF = N * C / 2, X0 = WARREN.x - HALF, Z0 = WARREN.z - HALF, UP = 3, LOW = .5, NONE = 65535;
export const TOP = LOW + HIGH * UP - .6; // how high the games go: well below the roofs

export function createAlleys(scene) {
  let W = null, pts = null, id = null, near = null, line = null; const tmp = new V();
  const at = (i, k, j) => i < 0 || k < 0 || j < 0 || i >= N || k >= N || j >= HIGH ? -1 : (j * N + k) * N + i;
  function build(world) {
    W = world; id = new Int32Array(N * N * HIGH).fill(-1); const all = [], cells = [], clear = p => !W.solid(p.x, p.y + .3, p.z) && !W.solid(p.x, p.y + 1, p.z) && !W.solid(p.x, p.y + 1.7, p.z);
    for (let j = 0; j < HIGH; j++) for (let k = 0; k < N; k++) for (let i = 0; i < N; i++) { const p = new V(X0 + (i + .5) * C, LOW + j * UP, Z0 + (k + .5) * C); if (!clear(p)) continue; id[at(i, k, j)] = all.length; all.push(p); cells.push([i, k, j]); }
    const link = all.map(() => []), join = (a, b) => { link[a].push(b); link[b].push(a); };
    cells.forEach(([i, k, j], n) => { for (const [a, b, c] of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) { const o = at(i + a, k + b, j + c), m = o < 0 ? -1 : id[o]; if (m < 0) continue; if (c ? W.ceil(all[n].x, all[n].z, all[n].y + 1.6) > all[m].y + 1.9 : open(W, all[n], all[m])) join(n, m); } });
    // Only what hangs together with the most of the rest counts: no cupboards, no roofs of their own.
    const part = new Int32Array(all.length).fill(-1), sizes = []; for (let s = 0; s < all.length; s++) { if (part[s] >= 0) continue; const q = [s]; part[s] = sizes.length; for (let h = 0; h < q.length; h++) for (const m of link[q[h]]) if (part[m] < 0) { part[m] = sizes.length; q.push(m); } sizes.push(q.length); }
    const main = sizes.indexOf(Math.max(...sizes)), to = new Int32Array(all.length).fill(-1); pts = []; all.forEach((p, n) => { if (part[n] === main) { to[n] = pts.length; pts.push(p); } });
    near = []; all.forEach((p, n) => { if (to[n] >= 0) near.push(link[n].map(m => to[m])); }); for (let c = 0; c < id.length; c++) if (id[c] >= 0) id[c] = to[id[c]]; line = new Int32Array(pts.length);
  }
  // The edge of the game: a net of light that only shows close by.
  const shape = new THREE.BoxGeometry(HALF * 2 - .5, TOP + 1.9, HALF * 2 - .5), edge = new THREE.Mesh(shape, new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { you: { value: new V() }, tint: { value: new THREE.Color('#38e8ff') } }, vertexShader: 'varying vec3 w,n;void main(){w=(modelMatrix*vec4(position,1.)).xyz;n=normal;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
    fragmentShader: 'uniform vec3 you,tint;varying vec3 w,n;void main(){vec2 p=abs(n.y)>.5?w.xz:vec2(w.x+w.z,w.y);float d=distance(w,you),k=1.-smoothstep(2.,11.,d);if(k<=0.)discard;vec2 g=abs(fract(p)-.5),a=fwidth(p)*1.3+.012;float l=max(smoothstep(.5-a.x,.5,g.x),smoothstep(.5-a.y,.5,g.y));gl_FragColor=vec4(tint*(l*.75+.05)*k*k,1.);}' }));
  edge.position.set(WARREN.x, (TOP + 1.9) / 2, WARREN.z); edge.frustumCulled = false; edge.renderOrder = 6; edge.layers.set(1); edge.visible = false; scene.add(edge);
  const api = {
    get points() { return pts; }, ready(world) { if (!pts) build(world); return pts.length; }, ways: n => near[n],
    // The point that belongs to a place, or the nearest one with a clear line to it.
    find(p) {
      const i = Math.floor((p.x - X0) / C), k = Math.floor((p.z - Z0) / C), j = Math.round((p.y - LOW) / UP), o = at(i, k, Math.max(0, Math.min(HIGH - 1, j))); if (o >= 0 && id[o] >= 0) return id[o];
      let best = -1, s = 1e9, any = -1, sa = 1e9; for (let c = -1; c <= 1; c++) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const q = at(i + a, k + b, j + c), n = q < 0 ? -1 : id[q]; if (n < 0) continue; const d = pts[n].distanceToSquared(p); if (d < sa) { sa = d; any = n; } if (d < s && open(W, p, pts[n])) { s = d; best = n; } }
      if (best >= 0 || any >= 0) return best >= 0 ? best : any; for (let n = 0; n < pts.length; n++) { const d = pts[n].distanceToSquared(p); if (d < s) { s = d; best = n; } } return best;
    },
    // Steps from everywhere to one point. o: an old one to write into.
    sweep(n, o = new Uint16Array(pts.length)) { o.fill(NONE); o[n] = 0; line[0] = n; for (let h = 0, e = 1; h < e; h++) { const a = line[h], d = o[a] + 1; for (const m of near[a]) if (o[m] === NONE) { o[m] = d; line[e++] = m; } } return o; },
    // Where to head next from here: as far down the way as there is a clear line.
    next(p, field, out, look = 5) { let n = api.find(p), last = -1; for (let s = 0; s < look && field[n]; s++) { let b = -1; for (const m of near[n]) if (field[m] < field[n] && (b < 0 || pts[m].distanceToSquared(p) < pts[b].distanceToSquared(p))) b = m; if (b < 0) break; n = b; if (last < 0 || open(W, p, pts[n])) last = n; else break; } return out.copy(pts[last < 0 ? n : last]); },
    // The best point to run to from here, if danger is as far from everywhere as the field says: somewhere you reach first, and not a dead end.
    escape(p, field, out, reach = 7) {
      const s = api.find(p), seen = new Map([[s, [0, s]]]), q = [s]; let best = s, score = -1e9; for (let h = 0; h < q.length; h++) { const n = q[h], [d, first] = seen.get(n), k = field[n] - d * .55 + (d ? Math.min(3, near[n].length) * .7 : -4) + Math.random() * 1.2 - (pts[n].y > TOP - 6 ? 2 : 0); if (k > score) { score = k; best = n; } if (d < reach) for (const m of near[n]) if (!seen.has(m) && field[m] > d + 1) { seen.set(m, [d + 1, d ? first : m]); q.push(m); } }
      let n = seen.get(best)[1]; out.copy(pts[n]); if (open(W, p, pts[best])) out.copy(pts[best]); return best;
    },
    any: () => Math.random() * pts.length | 0,
    // Keeps somebody inside. True if they ran into the edge.
    keep(p, v) { const m = HALF - .75; let hit = false; for (const [a, c] of [['x', WARREN.x], ['z', WARREN.z]]) if (Math.abs(p[a] - c) > m) { const s = Math.sign(p[a] - c); p[a] = c + s * m; if (v[a] * s > 0) v[a] = 0; hit = true; } if (p.y > TOP) { p.y = TOP; if (v.y > 0) v.y = 0; hit = true; } return hit; },
    inside: p => Math.max(Math.abs(p.x - WARREN.x), Math.abs(p.z - WARREN.z)) < HALF - .5 && p.y > -.5 && p.y < TOP + .1,
    show(on, p) { edge.visible = on; if (on) edge.material.uniforms.you.value.copy(p); }
  };
  return api;
}
