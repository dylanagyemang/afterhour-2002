// What happens to the city when you fly into it. Fast: a window goes. Faster: a whole patch of the front. Flat out: the top of the
// tower breaks off, leans over the street and comes down in pieces. The pieces are the real building: its triangles are lifted out
// of the city meshes, cut into storeys and given back at the end, so nothing extra is drawn while everything still stands.
// Repair robots turn up a few seconds later, glaze the windows and carry the tower back up piece by piece.
import * as THREE from 'three';
import { Beams, G, GB, MALL, WARREN, clamp, lerp, mat } from './core.js';

const V = THREE.Vector3, UP = new V(0, 1, 0), TAU = Math.PI * 2, STREET = 15.3; // from a front to the middle of the street
const GLASS = 20, BAND = 33, FALL = 52, TIRED = 34; // how hard you must hit. TIRED: enough for a tower while boost is short, in a chase
const LEAN = 2.1, REST = 6, LIFT = 2.4, TALLEST = 56, HOLES = 72, BITS = 150, ROCKS = 110, PUFFS = 130, WAIT = 5;
const ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };

export function createWreck(scene, city, { snd, soft, open, shove, crush }) {
  const world = city.world, tmp = new V(), dir = new V(), side = new V(), Q = new THREE.Quaternion(), QI = new THREE.Quaternion(), E = new THREE.Euler(), S = new V(), M4 = new THREE.Matrix4(), C = new THREE.Color(), skin = mat({ side: THREE.DoubleSide }), rough = mat({ defs: ['GRIT'], side: THREE.DoubleSide });
  let W = world, era = 0, shake = 0, clock = 0, busy = 0; const own = m => { m.userData.wreck = true; m.frustumCulled = false; m.visible = false; root.add(m); return m; }, root = new THREE.Group(); scene.add(root);

  /* ---- broken windows ---- */
  const holes = Array.from({ length: HOLES }, () => ({ p: new V(), n: new V(), turn: 0, size: 0, now: 0, wait: 0, group: null })); let holeN = 0;
  const holeM = own((() => { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 256; x.translate(128, 128); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, pts = Array.from({ length: 17 }, (_, i) => { const a = i / 17 * TAU, d = i % 2 ? 42 + r() * 20 : 70 + r() * 24; return [Math.cos(a) * d, Math.sin(a) * d]; }); x.strokeStyle = 'rgba(225,244,250,.8)'; for (let i = 0; i < 17; i++) { const [a, b] = pts[i], k = 1.2 + r() * .45; x.lineWidth = 1 + r() * 1.6; x.beginPath(); x.moveTo(a, b); x.lineTo(a * k + r() * 9, b * k + r() * 9); x.stroke(); } x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fillStyle = 'rgba(8,12,17,.97)'; x.fill(); x.lineWidth = 3; x.stroke(); x.fillStyle = 'rgba(190,225,236,.42)'; for (let i = 0; i < 17; i += 3) { const [a, b] = pts[i], [e, f] = pts[(i + 1) % 17]; x.beginPath(); x.moveTo(a, b); x.lineTo(e, f); x.lineTo(a * .55, b * .55); x.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.InstancedMesh(new THREE.PlaneGeometry(3.4, 3.4), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: THREE.DoubleSide }), HOLES); })());
  const groups = []; // windows broken in one crash, mended together

  /* ---- splinters, lumps and dust ---- */
  const pool = n => Array.from({ length: n }, () => ({ p: new V(), v: new V(), life: 0, size: 1, still: false }));
  const bits = pool(BITS), rocks = pool(ROCKS), puffs = pool(PUFFS); let bitN = 0, rockN = 0, puffN = 0;
  const bitM = own(new THREE.InstancedMesh(new THREE.CircleGeometry(.16, 3), new THREE.MeshBasicMaterial({ color: '#d5f0f8', side: THREE.DoubleSide, transparent: true, opacity: .8, depthWrite: false }), BITS));
  const rockM = own(new THREE.InstancedMesh((() => { const g = new GB(); g.box(0, -.5, 0, 1, 1, .8, [.47, .46, .44]).box(.3, -.3, .3, .7, .9, .6, [.38, .37, .36]); return g.geo(); })(), rough, ROCKS));
  const dust = own((() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PUFFS * 3), 3)); g.setAttribute('aS', new THREE.BufferAttribute(new Float32Array(PUFFS * 3), 3)); return new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uSkyHor: G.uSkyHor, uAmbSky: G.uAmbSky, uH: { value: 600 } },
    vertexShader: 'uniform float uH;attribute vec3 aS;varying vec2 vS;void main(){vec4 v=modelViewMatrix*vec4(position,1.);vS=vec2(aS.y*smoothstep(1.,9.,-v.z),aS.z);gl_Position=projectionMatrix*v;gl_PointSize=min(aS.x*uH/max(-v.z,.5),900.);}',
    fragmentShader: 'uniform vec3 uSkyHor,uAmbSky;varying vec2 vS;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}void main(){vec2 q=gl_PointCoord-.5;float r=length(q)*2.,k=n(q*5.+vS.y*37.)*.6+n(q*11.+vS.y*19.)*.4,a=smoothstep(1.,.25,r+(k-.5)*.7)*vS.x;if(a<.004)discard;gl_FragColor=vec4((uSkyHor*.42+uAmbSky*.4+vec3(.1,.095,.085))*(.75+.5*k-.25*q.y),a);}' })); })());
  function splash(p, n, count, force, far = 1.2) { bitM.visible = true; bitM.material.color.set(era === 1 ? '#a7a294' : '#d5f0f8'); for (let i = 0; i < count; i++) { const b = bits[bitN++ % BITS]; b.p.copy(p).add(tmp.set((Math.random() - .5) * 2 * far, (Math.random() - .5) * 2 * far, (Math.random() - .5) * 2 * far)); b.v.copy(n).multiplyScalar(2 + Math.random() * force).add(tmp.set((Math.random() - .5) * force, Math.random() * force * .7, (Math.random() - .5) * force)); b.life = .8 + Math.random() * .9; } }
  function lumps(p, count, spread, force, size = 1) { rockM.visible = true; for (let i = 0; i < count; i++) { const b = rocks[rockN++ % ROCKS], a = Math.random() * TAU; b.p.set(p.x + Math.sin(a) * spread * Math.random(), p.y + Math.random() * 2, p.z + Math.cos(a) * spread * Math.random()); b.v.set(Math.sin(a) * force * Math.random(), force * (.3 + Math.random() * .6), Math.cos(a) * force * Math.random()); b.size = size * (.35 + Math.random() ** 2 * 1.5); b.life = 14 + Math.random() * 3; b.still = false; } }
  function smoke(p, count, spread, size, long, rise = 1.5) { dust.visible = true; for (let i = 0; i < count; i++) { const b = puffs[puffN++ % PUFFS], a = Math.random() * TAU, e = .3 + Math.random() * .7; b.p.set(p.x + Math.sin(a) * spread * e * .5, p.y + Math.random() * size * .3, p.z + Math.cos(a) * spread * e * .5); b.v.set(Math.sin(a) * spread * e, rise * (.4 + Math.random()), Math.cos(a) * spread * e); b.size = size * (.6 + Math.random() * .7); b.life = b.long = long * (.7 + Math.random() * .6); } }

  /* ---- robots: a white hull, four small rotors, two arms with welding tips ---- */
  const bots = Array.from({ length: 8 }, (_, n) => ({ n, on: false, p: new V(), v: new V(), to: new V(), look: new V(), job: null, face: 0, tool: null }));
  const botG = (() => { const g = new GB(), hull = [.9, .92, .9], amber = [1, .55, .08], dark = [.1, .12, .14]; g.lathe([[0, -.3], [.42, -.24], [.62, 0], [.5, .22], [.2, .34], [0, .36]], 8, [dark, hull, hull, hull, amber, amber]).lathe([[.63, -.05], [.68, 0], [.63, .05]], 8, amber, .5).ball(0, 0, .55, .17, 12, [.45, 1, .9], 1.7).box(0, .36, 0, .05, .26, .05, dark).ball(0, .66, 0, .07, 8, [1, .6, .1], 1.8); for (const s of [-1, 1]) { for (const k of [-1, 1]) g.box(s * .52, .04, k * .42, .5, .05, .08, dark).cyl(s * .8, 0, .09, k * .5, .3, .3, 16, hull).cyl(s * .8, .02, .07, k * .5, .33, .33, 16, amber, .25); g.box(s * .34, -.3, .3, .09, .1, .5, dark).box(s * .34, -.42, .62, .07, .07, .5, hull).box(s * .34, -.41, .92, .04, .05, .14, [.5, 1, .9], 1.8); } return g.geo(); })();
  for (const b of bots) { b.m = own(new THREE.Mesh(botG, skin)); b.m.frustumCulled = true; b.m.rotation.order = 'YXZ'; }
  const beams = new Beams(26); own(beams.mesh); const mint = new THREE.Color('#7fffe0'), warm = new THREE.Color('#ffc27a');
  const hire = (at, out) => { const b = bots.find(b => !b.on) || bots.find(b => !b.job); if (!b) return null; if (!b.on) { b.p.copy(at).addScaledVector(out, 10 + Math.random() * 8); b.p.y += 42 + b.n * 3; b.p.x += (Math.random() - .5) * 20; b.v.set(0, 0, 0); b.on = true; } b.tool = null; return b; };

  /* ---- which towers may fall, and which way ---- */
  const WAYS = [[1, 0, 1], [2, 1, 0], [4, 0, -1], [8, -1, 0]];
  const plots = city.plots.filter(p => { if (p.h < 24 || [WARREN, MALL].some(q => Math.max(Math.abs(p.x - q.x), Math.abs(p.z - q.z)) < 82)) return false; const m = f => p.faces & f ? 3.2 : .8; p.rect = [p.x - p.wd / 2 - m(8), p.x + p.wd / 2 + m(2), p.z - p.d / 2 - m(4), p.z + p.d / 2 + m(1)]; return !open.some(([x, y, z]) => y > 7 && x > p.rect[0] - .5 && x < p.rect[1] + .5 && z > p.rect[2] - .5 && z < p.rect[3] + .5); });
  const within = (r, x, z) => x > r[0] && x < r[1] && z > r[2] && z < r[3];
  function way(p, v) { // over a street, and best the way you were going
    let best = null, w = -1e9; for (const [f, x, z] of WAYS) { const depth = x ? p.wd : p.d; if (!(p.faces & f) || depth > 31) continue; const cx = p.x + x * (depth / 2 + STREET), cz = p.z + z * (depth / 2 + STREET); let clear = true; for (const o of [-14, 0, 14]) for (const y of [11.5, 15, 19]) if (W.solid(cx + (x ? 0 : o), y, cz + (x ? o : 0))) clear = false; if (!clear) continue; const s = x * v.x + z * v.z + Math.random() * 6; if (s > w) { w = s; best = { x, z, depth }; } } return best;
  }

  /* ---- cutting a piece out of the city ---- */
  const cutters = { up: (y, k) => p => (p[1] - y) * k };
  function clip(poly, y, keep) { const f = cutters.up(y, keep), o = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], u = f(a), v = f(b); if (u >= 0) o.push(a); if (u * v < 0) { const k = u / (u - v), c = new Array(a.length); for (let j = 0; j < c.length; j++) c[j] = a[j] + (b[j] - a[j]) * k; o.push(c); } } return o; }
  function solidMesh(src, list, c) { // list: vertices one after another, laid out as in src
    const g = new THREE.BufferGeometry(), A = src.geometry.attributes, n = list.length; let at = 0; for (const k of ['position', ...Object.keys(A).filter(k => k !== 'position')]) { const s = A[k].itemSize, o = new Float32Array(n * s); for (let i = 0; i < n; i++) for (let j = 0; j < s; j++) o[i * s + j] = list[i][at + j] - (at + j < 3 ? c.getComponent(at + j) : 0); g.setAttribute(k, new THREE.BufferAttribute(o, s)); at += s; } const m = new THREE.Mesh(g, src.material); m.layers.mask = src.layers.mask; m.renderOrder = src.renderOrder; m.userData.mine = true; return m;
  }
  function carve(job) {
    const { plot, ys, chunks } = job, cut = ys[0], r = plot.rect, box = new THREE.Box3(new V(r[0], cut, r[2]), new V(r[1], plot.h + 60, r[3])), still = o => { const e = o.matrixWorld.elements; return e[0] === 1 && e[5] === 1 && e[10] === 1 && !e[12] && !e[13] && !e[14]; }, found = [];
    scene.traverseVisible(o => { if (!o.geometry || o.userData.wreck || !still(o)) return; const A = o.geometry.attributes; if (o.isPoints) { if (A.aS && A.aCol) found.push(o); return; } if (!o.isMesh || !A.aCol || !o.geometry.index || o.geometry.userData.mine) return; if (o.isInstancedMesh) { if (o.userData.far) found.push(o); return; } if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); if (o.geometry.boundingSphere.intersectsBox(box)) found.push(o); });
    for (const o of found) {
      const A = o.geometry.attributes;
      if (o.isPoints) { const p = A.position, s = A.aS, was = []; for (let i = 0; i < p.count; i++) if (p.getY(i) > cut && within(r, p.getX(i), p.getZ(i))) { was.push([i, s.getX(i)]); s.setX(i, 0); } if (was.length) { s.needsUpdate = true; job.undo.push(() => { for (const [i, v] of was) s.setX(i, v); s.needsUpdate = true; }); } continue; }
      if (o.isInstancedMesh) {
        const was = [], per = chunks.map(() => []); for (let i = 0; i < o.instanceMatrix.count; i++) { const m = o.instanceMatrix.array, x = m[i * 16 + 12], y = m[i * 16 + 13], z = m[i * 16 + 14]; if (y < cut || !within(r, x, z)) continue; const M = new THREE.Matrix4().fromArray(m, i * 16); was.push([i, M]); const k = chunks.findIndex((c, j) => y < ys[j + 1]); per[k < 0 ? chunks.length - 1 : k].push([i, M]); }
        if (!was.length) continue; const none = new THREE.Matrix4().makeScale(0, 0, 0); for (const [i] of was) o.setMatrixAt(i, none); o.instanceMatrix.needsUpdate = true; job.undo.push(() => { for (const [i, M] of was) o.setMatrixAt(i, M); o.instanceMatrix.needsUpdate = true; });
        per.forEach((l, k) => { if (!l.length) return; const g = new THREE.BufferGeometry(); g.setIndex(o.geometry.index); for (const n in A) { const a = A[n]; if (!a.isInstancedBufferAttribute) { g.setAttribute(n, a); continue; } const b = new THREE.InstancedBufferAttribute(new Float32Array(l.length * a.itemSize), a.itemSize); l.forEach(([i], j) => { for (let q = 0; q < a.itemSize; q++) b.array[j * a.itemSize + q] = a.array[i * a.itemSize + q]; }); g.setAttribute(n, b); } const m = new THREE.InstancedMesh(g, o.material, l.length); l.forEach(([, M], j) => m.setMatrixAt(j, M4.makeTranslation(-chunks[k].home.x, -chunks[k].home.y, -chunks[k].home.z).multiply(M))); m.layers.mask = o.layers.mask; m.frustumCulled = false; chunks[k].g.add(m); });
        continue;
      }
      const ix = o.geometry.index, a = ix.array, p = A.position.array, names = ['position', ...Object.keys(A).filter(k => k !== 'position')], per = chunks.map(() => []), stump = [], gone = []; let lo = 1e9, hi = -1;
      const vert = i => { const o = []; for (const n of names) { const q = A[n], s = q.itemSize; for (let j = 0; j < s; j++) o.push(q.array[i * s + j]); } return o; }, fan = (poly, out) => { for (let i = 1; i < poly.length - 1; i++) out.push(poly[0], poly[i], poly[i + 1]); };
      for (let i = 0; i < a.length; i += 3) {
        const u = a[i] * 3, x = p[u], z = p[u + 2]; if (x < r[0] || x > r[1] || z < r[2] || z > r[3]) continue; const v = a[i + 1] * 3, w = a[i + 2] * 3; if (u === v) continue; const y0 = p[u + 1], y1 = p[v + 1], y2 = p[w + 1], top = Math.max(y0, y1, y2); if (top <= cut + .01 || !within(r, p[v], p[v + 2]) || !within(r, p[w], p[w + 2])) continue;
        const low = Math.min(y0, y1, y2), poly = [vert(a[i]), vert(a[i + 1]), vert(a[i + 2])]; gone.push(i, a[i], a[i + 1], a[i + 2]); a[i + 1] = a[i + 2] = a[i]; lo = Math.min(lo, i); hi = Math.max(hi, i + 3); if (low < cut) fan(clip(poly, cut, -1), stump);
        for (let k = 0; k < chunks.length; k++) { if (top <= ys[k] || low >= ys[k + 1]) continue; let q = poly; if (low < ys[k]) q = clip(q, ys[k], 1); if (top > ys[k + 1]) q = clip(q, ys[k + 1], -1); if (q.length > 2) fan(q, per[k]); }
      }
      if (hi < 0) continue; const send = () => { ix.clearUpdateRanges(); ix.addUpdateRange(lo, hi - lo); ix.needsUpdate = true; }; send(); job.undo.push(() => { for (let i = 0; i < gone.length; i += 4) { a[gone[i]] = gone[i + 1]; a[gone[i] + 1] = gone[i + 2]; a[gone[i] + 2] = gone[i + 3]; } send(); });
      per.forEach((l, k) => l.length && chunks[k].g.add(solidMesh(o, l, chunks[k].home))); if (stump.length) job.stump.add(solidMesh(o, stump, tmp.set(0, 0, 0)));
    }
  }
  // Torn floors at each break: a slab, lumps along the edge and bent bars, so that you never look into an empty shell.
  function torn(g, cols, y, c, up) { for (const q of cols) { if (q.was[0] > y - .2 || q.was[1] < y + .2) continue; const w = (q.c.r || q.c.hx) * 1.96, d = (q.c.r || q.c.hz) * 1.96, x = q.c.x - c.x, z = q.c.z - c.z, Y = y - c.y; if (q.c.r) g.cyl(x, Y - .3, Y + .1, z, w / 2, w / 2, 20, [.4, .39, .37]).lathe([[0, Y - .32], [w / 2, Y - .32]].map(([a, b]) => [a, b]), 20, [.32, .31, .3]); else g.box(x, Y - .3, z, w, .4, d, [.4, .39, .37], 0, { skip: 'B' }); const n = Math.min(26, (w + d) / 1.6 | 0); for (let i = 0; i < n; i++) { const a = Math.random() * TAU, e = Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a))), k = q.c.r ? .97 : .97 / e, px = x + Math.sin(a) * w / 2 * k, pz = z + Math.cos(a) * d / 2 * k, s = .4 + Math.random() * 1.3; if (i % 3) g.box(px, Y - (up ? .3 : s * .7), pz, s, s * (.5 + Math.random()), s, [.34 + Math.random() * .16, .37, .35]); else g.box(px, Y - (up ? 0 : 1.5), pz, .09, 1 + Math.random(), .09, [.42, .2, .11]); } } }

  own(new THREE.Mesh(botG, rough)); // never seen: it gets the torn floors' shader ready in good time
  let job = null;
  function topple(plot, p, v) {
    const cut = clamp(p.y - 1, Math.max(plot.pod + 4, plot.h - TALLEST), plot.h - 11), to = way(plot, v); if (!to || cut > plot.h - 10.9) return false; const long = plot.h - cut, n = clamp(Math.round(long / 12), 1, 5), ys = Array.from({ length: n + 1 }, (_, i) => cut + long * i / n);
    const cols = [], seen = new Set(), r = plot.rect; for (let i = Math.floor(r[0] / 16); i <= Math.floor(r[1] / 16); i++) for (let j = Math.floor(r[2] / 16); j <= Math.floor(r[3] / 16); j++) for (const c of world.near(i * 16 + 1, j * 16 + 1)) { if (seen.has(c) || c.y1 <= cut || !within(r, c.x, c.z)) continue; seen.add(c); if (!within(r, c.x - (c.r || c.hx) + .4, c.z - (c.r || c.hz) + .4) || !within(r, c.x + (c.r || c.hx) - .4, c.z + (c.r || c.hz) - .4)) continue; cols.push({ c, was: [c.y0, c.y1] }); }
    const chunks = ys.slice(0, -1).map((y, i) => { const home = new V(plot.x, (y + ys[i + 1]) / 2, plot.z), g = new THREE.Group(); g.userData.wreck = true; return { i, g, home, half: new V(plot.wd / 2, (ys[i + 1] - y) / 2, plot.d / 2), p: home.clone(), q: new THREE.Quaternion(), p0: new V(), q0: new THREE.Quaternion(), p1: new V(), q1: new THREE.Quaternion(), st: 'lean', t: 0, col: null }; }); ys[n] = 1e4;
    job = { plot, ys, cut, cols, chunks, to, t: 0, st: 'lean', undo: [], stump: new THREE.Group(), axis: new V(to.z, 0, -to.x), hinge: new V(plot.x + to.x * to.depth / 2, cut, plot.z + to.z * to.depth / 2), crew: [], struck: false }; job.stump.userData.wreck = true; carve(job);
    const under = new GB(); torn(under, cols, cut, new V(), true); if (under.p.length) job.stump.add(under.mesh(rough)); chunks.forEach((c, i) => { const g = new GB(); torn(g, cols, ys[i] + .35, c.home, false); if (i < n - 1) torn(g, cols, ys[i + 1] - .15, c.home, true); if (g.p.length) c.g.add(g.mesh(rough)); scene.add(c.g); }); scene.add(job.stump); job.stump.traverse(m => m.userData.wreck = true);
    // where each lies in the end: across the street, two beside the first and the rest on top
    const wide = to.x ? plot.d : plot.wd, H = long / n; chunks.forEach((c, i) => { const s = [0, 1, -1, .45, -.5][i], o = s * Math.min(wide * .93, 30), tilt = (Math.random() < .5 ? -1 : 1) * (.09 + Math.random() * .13), roll = (Math.random() - .5) * .2; c.q1.setFromAxisAngle(job.axis, tilt).multiply(Q.setFromAxisAngle(tmp.set(to.x, 0, to.z), roll)); const x = plot.x + to.x * (to.depth / 2 + STREET) + (to.x ? 0 : o), z = plot.z + to.z * (to.depth / 2 + STREET) + (to.x ? o : 0); c.p1.set(x, Math.max(0, world.base(x, z)) + H / 2 + to.depth / 2 * Math.sin(Math.abs(tilt)) * .55 - .5 + (i > 2 ? H * .92 : 0), z); });
    level(cut); for (const h of holes) if (h.size && h.p.y > cut && within(r, h.p.x, h.p.z)) h.size = h.now = 0; job.push = v.clone(); snd.noise?.('lowpass', 420, 60, 2.4, .5); snd.boom?.(1); smoke(p, 14, 8, 9, 3.4); splash(p, tmp.set(-v.x, 0, -v.z).normalize().clone(), 40, 14, 3); jolt(.5, p); return true;
  }
  // The colliders of the tower end at this height for now.
  function level(y) { for (const { c, was } of job.cols) { if (was[0] >= y - .1) { c.y0 = -99; c.y1 = -98; } else { c.y0 = was[0]; c.y1 = Math.min(was[1], y); } } }
  function finish() { if (!job) return; for (const u of job.undo) u(); level(1e9); for (const c of job.chunks) { unblock(c); scene.remove(c.g); c.g.traverse(m => m.geometry && (m.isInstancedMesh ? m.dispose() : m.geometry.dispose())); } scene.remove(job.stump); job.stump.traverse(m => m.geometry?.dispose()); for (const b of job.crew) b.job = null; job = null; }
  function block(c) { const e = new THREE.Box3(), h = c.half; for (const a of [-1, 1]) for (const b of [-1, 1]) for (const d of [-1, 1]) e.expandByPoint(tmp.set(a * h.x, b * h.y, d * h.z).applyQuaternion(c.p1 && c.q1).add(c.p1)); c.col = world.add({ x: c.p1.x, z: c.p1.z, hx: (e.max.x - e.min.x) / 2 * .95, hz: (e.max.z - e.min.z) / 2 * .95, y0: e.min.y, y1: e.max.y - 1.2 }); }
  function unblock(c) { if (c.col) world.take(c.col); c.col = null; }
  function jolt(k, p) { if (!soft()) shake = Math.max(shake, k * clamp(1.25 - p.distanceTo(eyes) / 130, 0, 1)); } const eyes = new V();

  // You, under a piece on its way down or up.
  function inside(c, pl, dt) {
    tmp.copy(pl.p).setY(pl.p.y + .9).sub(c.p).applyQuaternion(QI.copy(c.q).invert()); if (Math.abs(tmp.x) > c.half.x + .7 || Math.abs(tmp.y) > c.half.y + 1 || Math.abs(tmp.z) > c.half.z + .7) return;
    const o = job.to.x ? pl.p.z - c.p.z : pl.p.x - c.p.x; dir.set(job.to.x ? 0 : o < 0 ? -1 : 1, 0, job.to.x ? o < 0 ? -1 : 1 : 0); // along the street, where there is room
    pl.p.addScaledVector(dir, 34 * dt); pl.v.x = dir.x * 24; pl.v.z = dir.z * 24; if (c.st === 'fall' && !job.struck) { job.struck = true; snd.hit?.(1); shove(c.p); }
  }
  function fallen(dt, pl) {
    const J = job, W1 = J.chunks; J.t += dt;
    if (J.st === 'lean') {
      const u = Math.min(1, J.t / LEAN), a = .44 * u ** 2.4 + (u < 1 ? Math.sin(J.t * 23) * .0025 * (1 - u) : 0); Q.setFromAxisAngle(J.axis, a); for (const c of W1) { c.p.copy(c.home).sub(J.hinge).applyQuaternion(Q).add(J.hinge); c.q.copy(Q); inside(c, pl, dt); }
      if ((J.crumb = (J.crumb || 0) - dt) <= 0) { J.crumb = .13; tmp.copy(J.hinge); const s = (Math.random() - .5) * (J.to.x ? J.plot.d : J.plot.wd); tmp.x += J.to.x ? 0 : s; tmp.z += J.to.x ? s : 0; const at = tmp.clone(); lumps(at, 2, 1.5, 4, .8); smoke(at, 2, 4, 6, 2.6, -2); }
      if (u >= 1) { J.st = 'fall'; J.t = 0; const w = .5; for (const c of W1) { c.st = 'fall'; c.t = 0; c.p0.copy(c.p); c.q0.copy(c.q); c.vy = -w * (c.p.y - J.hinge.y) * .42; const h = c.p.y - c.p1.y; c.T = Math.max(.5, (c.vy + Math.sqrt(c.vy * c.vy + 44 * Math.max(0, h))) / 22); } snd.noise?.('lowpass', 900, 90, 1.6, .5); }
      return;
    }
    if (J.st === 'fall') {
      let left = 0; for (const c of W1) { if (c.st !== 'fall') continue; left++; c.t += dt; const u = Math.min(1, c.t / c.T); c.p.lerpVectors(c.p0, c.p1, u); c.p.y = c.p0.y + c.vy * c.t - 11 * c.t * c.t; c.q.slerpQuaternions(c.q0, c.q1, u); inside(c, pl, dt);
        if (u >= 1) { c.st = 'lie'; c.p.copy(c.p1); c.q.copy(c.q1); block(c); if (world.over(c.col, pl.p.x, pl.p.z, .4) && pl.p.y + 1.8 > c.col.y0 && pl.p.y < c.col.y1) { pl.p.y = c.col.y1 + .05; pl.v.set(0, 0, 0); } const at = tmp.set(c.p1.x, Math.max(.2, c.p1.y - c.half.y), c.p1.z).clone(); snd.boom?.(1); snd.noise?.('lowpass', 1400, 80, 1.2, .55); if (era !== 1) snd.glass?.(); smoke(at, 24, 21, 15, 5.5, 3.5); lumps(at, 16, 13, 13, 1.2); splash(at, UP, 24, 16, 9); jolt(.75, at); crush(at, 19); } }
      if (!left) { J.st = 'lie'; J.t = 0; } return;
    }
    if (J.st === 'lie') { if (J.t < REST) return; J.st = 'mend'; J.t = 0; const n = Math.min(6, W1.length * 2 + 1); for (let i = 0; i < n; i++) { const b = hire(W1[0].p1, tmp.set(J.to.x, 0, J.to.z)); if (b) { b.job = J; J.crew.push(b); } } snd.notes?.([[660, 660, 0, .12], [880, 880, .14, .12], [990, 990, .28, .2]], 'triangle', .07); return; }
    // carried back up, lowest first
    for (const c of W1) {
      const u = (J.t - 2 - c.i * 1.5) / LIFT; if (u <= 0 || c.st === 'home') continue; if (c.st === 'lie') { c.st = 'lift'; unblock(c); smoke(c.p1, 5, 8, 9, 2.4); snd.whoosh?.(true); }
      const k = ease(u), over = ease(u * 1.9 - .9); c.p.set(lerp(c.p1.x, c.home.x, over), lerp(c.p1.y, c.home.y, ease(u * 1.35)) + Math.sin(Math.PI * clamp(u, 0, 1)) * 5, lerp(c.p1.z, c.home.z, over)); c.q.slerpQuaternions(c.q1, Q.identity(), k); inside(c, pl, dt);
      if (u >= 1) { c.st = 'home'; c.p.copy(c.home); c.q.identity(); level(J.ys[c.i + 1]); c.weld = 1.4; snd.hit?.(.6); snd.chime?.(); if (pl.p.y > c.home.y - c.half.y - 1 && pl.p.y < c.home.y + c.half.y && W.solid(pl.p.x, pl.p.y + 1, pl.p.z)) { W.push(pl.p, .4, 1.8); } }
    }
    if (W1.every(c => c.st === 'home' && (c.weld -= dt) <= 0)) finish();
  }

  /* ---- one of the crew ---- */
  function work(b, dt) {
    if (b.job === job && job) { const i = job.crew.indexOf(b), n = job.crew.length, c = job.chunks.find(c => c.st === 'lift' || c.st === 'home' && c.weld > .3) || job.chunks.find(c => c.st === 'lie') || job.chunks.at(-1), a = i / n * TAU + clock * .35, R = Math.max(c.half.x, c.half.z) + 5; b.to.set(c.p.x + Math.sin(a) * R, c.p.y + c.half.y + (i % 2 ? 6 : 1), c.p.z + Math.cos(a) * R); b.look.copy(c.p); if (c.st === 'home') b.look.y = c.p.y - c.half.y; b.tool = c.st === 'lift' || c.st === 'home' ? b.tool || new V() : null; if (b.tool) { b.tool.copy(b.p).sub(c.p); const k = Math.max(Math.abs(b.tool.x) / c.half.x, Math.abs(b.tool.z) / c.half.z) || 1; b.tool.multiplyScalar(.98 / k); b.tool.y = c.st === 'home' ? -c.half.y : clamp(b.tool.y, -c.half.y, c.half.y); b.tool.add(c.p); b.weld = c.st === 'home'; } }
    else if (b.job?.list) {
      const g = b.job, h = g.list.find(h => h.group === g && h.size > 0); if (!h) { b.job = null; b.tool = null; return; } b.to.copy(h.p).addScaledVector(h.n, 3.1); b.to.y += .5; b.look.copy(h.p); if (b.p.distanceTo(b.to) < 1.6) { b.tool = b.tool || new V(); b.tool.copy(h.p).add(tmp.set(Math.sin(clock * 7), Math.cos(clock * 5.3), 0).applyAxisAngle(UP, Math.atan2(h.n.x, h.n.z)).multiplyScalar(h.now * .9)); b.weld = true; g.at += dt; if (g.at > .5) { h.size = 0; h.group = null; g.at = 0; snd.tick?.(true); } } else b.tool = null;
    } else { b.tool = null; b.to.copy(b.p).addScaledVector(UP, 30); b.look.copy(b.p).add(b.v); b.out = (b.out || 0) + dt; if (b.out > 4) { b.on = false; b.out = 0; b.m.visible = false; } }
    if (b.job) b.out = 0; tmp.copy(b.to).sub(b.p); const l = tmp.length(); tmp.multiplyScalar(Math.min(26, l * 2.6) / (l || 1)); b.v.lerp(tmp, 1 - Math.exp(-dt * 4)); b.p.addScaledVector(b.v, dt); const w = Math.atan2(b.look.x - b.p.x, b.look.z - b.p.z); b.face += Math.atan2(Math.sin(w - b.face), Math.cos(w - b.face)) * Math.min(1, dt * 6);
  }

  function pane(p, n, size, wait, g) { const h = holes[holeN++ % HOLES]; if (h.group) h.group.list = h.group.list.filter(q => q !== h); h.p.copy(p); h.n.copy(n); h.turn = Math.random() * TAU; h.size = size; h.now = 0; h.wait = wait; h.group = g; g.list.push(h); holeM.visible = true; }
  // Break the front round p. n points out of the wall, wide and high in metres.
  function smash(p, n, wide, high) {
    side.set(-n.z, 0, n.x); const g = { list: [], t: 0, at: 0, crew: [], p: p.clone(), n: n.clone() }; if (era === 1) { lumps(p, 5, 1, 5, .6); smoke(p, 3, 3, 4, 2); return; }
    for (let i = -wide; i <= wide; i++) for (let j = -high; j <= high; j++) { if ((i || j) && Math.random() < .16 + .1 * (Math.abs(i) + Math.abs(j))) continue; const q = new V().copy(p).addScaledVector(side, i * 3.1 + (i ? Math.random() - .5 : 0)); q.y += j * 3.4 + (j ? (Math.random() - .5) * .8 : 0); if ((i || j) && (q.y < 1.5 || !W.solid(q.x - n.x * .5, q.y, q.z - n.z * .5) || W.solid(q.x + n.x * .6, q.y, q.z + n.z * .6))) continue; const d = Math.hypot(i, j); pane(q, n, (i || j ? .75 : 1) + Math.random() * .4, d * .045, g); if (d) splash(q, n, 5, 7, .9); }
    groups.push(g);
  }

  const api = {
    root, holes, bots, plots, groups, get job() { return job; }, get busy() { return !!job || groups.length > 0 || bots.some(b => b.on); }, get towers() { return plots.length; }, smash, topple(plot, p, v, now = 0) { W = world; era = now; return !job && topple(plot, p, v); },
    // Called when a wall pushes you back. n points out of the wall, k is how hard you met it. Says what broke.
    ram(w, pl, n, k, now, chase) {
      if (k < GLASS || busy > 0) return null; W = w; era = now ?? 0; const p = pl.p; side.set(-n.z, 0, n.x); for (const s of [-1.6, 0, 1.6]) for (const y of [.4, 2.6]) if (!W.solid(p.x - n.x * 1.1 + side.x * s, p.y + y, p.z - n.z * 1.1 + side.z * s)) return null; // a wall, not a lamp post
      busy = .7; const v = pl.v.clone(), c = new V(p.x - n.x * .31, p.y + 1.1, p.z - n.z * .31), hard = k >= FALL || chase && k >= TIRED; pl.v.addScaledVector(n, k * 1.35).multiplyScalar(.6); era === 1 ? snd.boom?.(.5) : snd.glass?.(); snd.hit?.(.8); splash(c, n, 44, 7);
      if (hard && !job && now !== null) { const x = p.x - n.x * 1.5, z = p.z - n.z * 1.5, plot = plots.find(q => Math.abs(x - q.x) < q.wd / 2 + .3 && Math.abs(z - q.z) < q.d / 2 + .3 && p.y < q.h); if (plot && topple(plot, p, v)) return 'tower'; }
      if (k >= (chase ? 28 : BAND)) { smash(c, n, hard ? 3 : 2, hard ? 2 : 1); lumps(c, 6, 1, 7, .5); smoke(c, 4, 4, 5, 2); snd.boom?.(.6); jolt(.25, p); return 'front'; } smash(c, n, 0, 0); return 'window';
    },
    update(dt, pl, cam, h) { // city time. h: height of the picture, for the dust
      eyes.copy(cam.position); clock += dt; if (busy > 0) busy -= dt; shake = Math.max(0, shake - dt * .8); dust.material.uniforms.uH.value = h; if (job) fallen(dt, pl);
      for (let i = groups.length - 1; i >= 0; i--) { const g = groups[i]; g.t += dt; g.list = g.list.filter(h => h.group === g && h.size > 0); if (!g.list.length) { groups.splice(i, 1); continue; } if (g.t < WAIT || g.crew.some(b => b.job === g)) continue; if (g.p.distanceTo(pl.p) > 260) { for (const h of g.list) h.size = 0; continue; } g.crew = []; for (let k = 0; k < (g.list.length > 5 ? 2 : 1); k++) { const b = hire(g.p, g.n); if (b) { b.job = g; g.crew.push(b); } } }
      for (const b of bots) if (b.on) work(b, dt);
    },
    draw(dt, t, out) { // out: outdoors
      if (job) for (const c of job.chunks) { c.g.position.copy(c.p); c.g.quaternion.copy(c.q); }
      if (holeM.visible) { let any = false; holes.forEach((h, i) => { if (h.wait > 0) h.wait -= dt; const to = h.wait > 0 ? 0 : h.size; h.now += (to - h.now) * Math.min(1, dt * (to ? 26 : 9)); if (h.now < .01) h.now = 0; any ||= h.now > 0 || h.size > 0; Q.setFromAxisAngle(UP, Math.atan2(h.n.x, h.n.z)).multiply(new THREE.Quaternion().setFromAxisAngle(tmp.set(0, 0, 1), h.turn)); holeM.setMatrixAt(i, M4.compose(tmp.copy(h.p).addScaledVector(h.n, .05), Q, S.setScalar(h.now))); }); holeM.instanceMatrix.needsUpdate = true; holeM.visible = any; }
      if (bitM.visible) { let any = false; bits.forEach((b, i) => { b.life -= dt; if (b.life > 0) { any = true; b.v.y -= 15 * dt; b.p.addScaledVector(b.v, dt); } bitM.setMatrixAt(i, M4.compose(b.p, Q.setFromEuler(E.set(b.life * 8 + i, i * 2, b.life * 6)), S.setScalar(b.life > 0 ? Math.min(1, b.life * 2) * (.5 + i % 5 * .2) : 0))); }); bitM.instanceMatrix.needsUpdate = true; bitM.visible = any; }
      if (rockM.visible) { let any = false; rocks.forEach((b, i) => { b.life -= dt; if (b.life > 0) { any = true; if (!b.still) { b.v.y -= 20 * dt; b.p.addScaledVector(b.v, dt); const f = world.floor(b.p.x, b.p.z, b.p.y + 1); if (b.p.y < f + b.size * .3) { b.p.y = f + b.size * .3; b.v.y *= -.3; b.v.x *= .55; b.v.z *= .55; if (Math.abs(b.v.y) < 1.2) b.still = true; } b.turn = (b.turn || 0) + b.v.length() * dt * .5; } } rockM.setMatrixAt(i, M4.compose(b.p, Q.setFromEuler(E.set((b.turn || 0) + i, i * 2, (b.turn || 0) * .7)), S.setScalar(b.life > 0 ? Math.min(1, b.life) * b.size : 0))); }); rockM.instanceMatrix.needsUpdate = true; rockM.visible = any; }
      if (dust.visible) { let any = false; const P = dust.geometry.attributes.position, A = dust.geometry.attributes.aS; puffs.forEach((b, i) => { b.life -= dt; if (b.life > 0) { any = true; b.v.multiplyScalar(1 - Math.min(1, dt * 1.3)); b.p.addScaledVector(b.v, dt); const u = 1 - b.life / b.long; P.setXYZ(i, b.p.x, Math.max(b.p.y, b.size * .22), b.p.z); A.setXYZ(i, b.size * (.5 + 1.1 * Math.sqrt(u)), Math.min(1, u * 9) * (1 - u) ** 1.2 * .92, i * .37 % 1); } else A.setXYZ(i, 0, 0, 0); }); P.needsUpdate = A.needsUpdate = true; dust.visible = any; }
      let n = 0; for (const b of bots) { b.m.visible = b.on && out; if (!b.m.visible) continue; b.m.position.copy(b.p); b.m.position.y += Math.sin(t * 3 + b.n) * .08; const s = Math.hypot(b.v.x, b.v.z); b.m.rotation.set(clamp(s * .02, 0, .45), b.face, Math.sin(t * 2 + b.n) * .06); b.m.scale.setScalar(b.job === job && job ? 1.9 : 1.15); if (b.tool && n < 25) { const from = tmp.copy(b.p).addScaledVector(dir.set(Math.sin(b.face), -.3, Math.cos(b.face)), b.m.scale.x * .8), l = dir.copy(b.tool).sub(from).length() || 1; const c = b.weld ? warm : mint; beams.set(n++, from, dir.divideScalar(l), l * 1.25, .06, b.weld ? .09 : 1.4, c, b.weld ? 1.2 : .55); b.weld = false; } }
      if (n || beams.mesh.visible) { beams.mesh.visible = n > 0; for (; n < 26; n++) beams.set(n, tmp.set(0, -900, 0), UP, 0, 0, 0, mint, 0); beams.done(); }
    },
    jar(cam, t) { if (shake > 0 && !soft()) { const k = shake * .5; cam.position.x += Math.sin(t * 47) * k; cam.position.y += Math.sin(t * 59 + 1) * k; cam.rotateZ(Math.sin(t * 31) * k * .03); } },
    // Everything whole again at once: when the years go by, or when you are taken somewhere else.
    reset() { finish(); for (const h of holes) { h.size = h.now = 0; h.group = null; } groups.length = 0; for (const l of [bits, rocks, puffs]) for (const b of l) b.life = 0; for (const b of bots) { b.on = false; b.job = b.tool = null; b.m.visible = false; } shake = 0; }
  };
  return api;
}
