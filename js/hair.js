// Hairstyles for the modelled heads, combed lock by lock. Every lock starts on the scalp of the head it is made for, lies along it, falls when
// the head curves away, and keeps clear of ears, neck and shoulders. Used by js/people.js. The crowd far off wears simpler shapes.
import * as THREE from 'three';

const V = THREE.Vector3, TAU = Math.PI * 2, MID = new V(0, 1.69, -.012), A = 64, E = 36, LOW = -.95, HIGH = Math.PI / 2, sizes = new Map();
export const CUTS = new Set(['crop', 'bob', 'long', 'pony', 'buns', 'locs', 'afro', 'spikes', 'swept', 'shag', 'mane', 'twins']);
const mod = (a, n) => (a % n + n) % n, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), soft = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const to = (az, el) => new V(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
const line = az => { const c = Math.cos(az); return c > 0 ? .1 + .34 * soft(.25, .85, c) : .1 - .72 * soft(.15, .8, -c); }; // how high the hair starts, all the way round

// How far the head reaches in every direction, measured once from its own points.
export function measure(name, parts) {
  if (sizes.has(name)) return sizes.get(name); let r = new Float32Array(A * E); const p = new V();
  for (const { P } of parts) for (let i = 0; i < P.length; i += 3) { p.set(P[i], P[i + 1], P[i + 2]).sub(MID); const l = p.length(), el = Math.asin(p.y / l); if (el < LOW) continue; const a = Math.round(mod(Math.atan2(p.x, p.z), TAU) / TAU * A) % A, e = Math.min(E - 1, Math.round((el - LOW) / (HIGH - LOW) * (E - 1))); r[e * A + a] = Math.max(r[e * A + a], l); }
  for (let k = 0; k < 40 && r.includes(0); k++) { const o = r.slice(); for (let e = 0; e < E; e++) for (let a = 0; a < A; a++) if (!r[e * A + a]) { let s = 0, n = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const v = r[clamp(e + j, 0, E - 1) * A + mod(a + i, A)]; if (v) { s += v; n++; } } if (n) o[e * A + a] = s / n; } r = o; }
  for (let k = 0; k < 2; k++) { const o = r.slice(); for (let e = 0; e < E; e++) for (let a = 0; a < A; a++) { let s = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) s += r[clamp(e + j, 0, E - 1) * A + mod(a + i, A)] * (i || j ? 1 : 4); o[e * A + a] = Math.max(s / 12, r[e * A + a] * .985); } r = o; }
  const at = d => { const a = mod(Math.atan2(d.x, d.z), TAU) / TAU * A, e = clamp((Math.asin(clamp(d.y, -1, 1)) - LOW) / (HIGH - LOW) * (E - 1), 0, E - 1), i = Math.floor(a), j = Math.min(E - 2, Math.floor(e)), u = a - i, v = e - j, g = (x, y) => r[y * A + x % A]; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; };
  sizes.set(name, at); return at;
}

export function comb(style, skull, { ribbon, hose, egg, M, luck }) {
  const any = (a, b) => a + (b - a) * luck(), both = f => { f(1); f(-1); }, on = (az, el, up = 0) => { const d = to(az, el); return d.multiplyScalar(skull(d) + up).add(MID); }, away = p => new V(p.x, (p.y - 1.66) * .9, p.z + .012);
  // pull(t, p, o): where the lock wants to go. lift: how far above the scalp it lies, end: the height where it was cut, len: or how long it is
  function path(az, el, { pull, lift = .006, len = .5, end = -9, step = .013, stiff = .5, from = null, wave = 0, turn = any(0, 6) }) {
    const o = to(az, 0), p = from ? from.clone() : on(az, el, -.002), P = [p.clone()], d = from ? pull(0, p, o).normalize() : null, n = new V(), T = new V(), n0 = Math.ceil(len / step); let way = d;
    for (let i = 1; i <= n0; i++) {
      const t = i / n0; T.copy(pull(t, p, o)); if (!T.lengthSq()) break; T.normalize(); n.copy(p).sub(MID); const l = n.length(); n.divideScalar(l); const gap = l - skull(n);
      if (p.y > 1.6 && gap < .035) { const k = T.dot(n); if (k < 0) T.addScaledVector(n, -k); if (T.lengthSq() < 1e-4) T.copy(o); T.normalize(); }
      if (way) way.lerp(T, stiff).normalize(); else way = T.clone(); p.addScaledVector(way, step);
      n.copy(p).sub(MID); const m = n.length(); n.divideScalar(m); const least = skull(n) + lift * Math.min(1, .45 + i * .2); if (n.y > -.8 && m < least) p.addScaledVector(n, least - m);
      if (p.y < 1.6) { const q = Math.hypot(p.x, p.z + .018), r = .07 + lift + .05 * soft(1.52, 1.44, p.y); if (q < r) { p.x *= r / q; p.z = (p.z + .018) * r / q - .018; } }
      if (p.y < 1.485 && Math.abs(p.x) < .24) { const f = Math.min(1, (1.485 - p.y) / .07); p.z = p.z < .035 ? Math.min(p.z, -.06 - .08 * f) : Math.max(p.z, .055 + .09 * f); }
      const v = p.clone(); if (wave) { const a = turn + P.length * step * 42, k = wave * soft(0, .1, i * step); v.x += Math.sin(a) * k; v.z += Math.cos(a) * k; } P.push(v); if (p.y < end) break;
    } return P;
  }
  const lay = (P, w, { thick = .0052, tip = .16, dark = .66, part = 1.15, out = away, fray = 1 } = {}) => { if (P.length < 3) return; const k = any(.88, 1.1); ribbon(P, t => w * Math.min(1, .62 + t * 2) * (t < .55 ? 1 : 1 - (1 - tip) * ((t - .55) / .45) ** 1.8), t => thick * Math.min(1, .4 + t * 3) * (1 - .8 * t ** 3), 'hair', M.hair, { part, out, fray, n: Math.round(P.length * (P.length > 14 ? .8 : 1.3)), dye: t => k * (dark + (1.02 - dark) * soft(0, .5, t)) }); };
  const lock = (az, el, w, o) => lay(path(az, el, o), w, o), ring = (k, a, b, f) => { for (let i = 0; i < k; i++) f(a + (b - a) * (i + any(.25, .75)) / k, i / k); };
  const fall = (out = .5, down = 1, side = 0, front = 0) => (t, p, o) => { const k = out * soft(1.7, 1.78, p.y); return new V(o.x * k + side * (1 - t), -down, o.z * k + front); }; // away from the crown, then straight down
  const over = p => soft(1.725, 1.775, p.y); // 1 on top of the head, 0 once a lock has come over the side
  const near = p => 1 - soft(.05, .086, Math.abs(p.x)); // 1 between the temples, 0 beside the face
  const flick = (f, k) => (t, p, o) => f(t, p, o).add(new V(o.x, .25, o.z).multiplyScalar(k * t * t)); // tips that turn out, or in if k is below 0
  const gather = (tie, a0, a1, w, rows = 3, k = 20) => { for (let j = 0; j < rows; j++) ring(k - j * 2, a0, a1, a => { const e = line(a) + .03 + j * .3, q = path(a, Math.min(e, 1.3), { pull: (t, p) => p.distanceTo(tie) < .016 ? new V() : tie.clone().sub(p), lift: .0035 + j * .0022, len: .34, step: .011, stiff: .8 }); q.push(tie.clone()); lay(q, w, { tip: .5, thick: .0045, dark: .8, part: 1.05 }); }); };
  const band = (at, axis, r, w = .009) => { const u = new V(axis.y, -axis.x, .01).normalize(), v = new V().crossVectors(axis, u); ribbon(Array.from({ length: 13 }, (_, i) => { const a = i / 12 * TAU; return at.clone().addScaledVector(u, Math.cos(a) * r).addScaledVector(v, Math.sin(a) * r); }), () => w, () => .004, 'trim', M.cloth, { part: 1.05, n: 24, out: p => p.clone().sub(at) }); };

  const S = {
    crop() { // short, combed forward and a little to one side, close at the sides
      for (const up of [.16, .36, .56, .76, .96, 1.16]) ring(20, .7, TAU - .7, a => line(a) + up < .8 && lock(a, line(a) + up, .0135, { pull: (t, p, o) => new V(-o.x * .25, -1, -.2 - o.z * .3), lift: .003, len: any(.04, .052), step: .009, thick: .004, part: 1.05 }));
      for (const [e, k, l] of [[.72, 18, .006], [1, 16, .009], [1.28, 11, .012], [1.5, 5, .014]]) ring(k, 0, TAU, a => lock(a, e, .0135, { pull: flick((t, p, o) => new V(.45 + o.x * .3, -.35 - t * .4, .6 + o.z * .25), .25), lift: l, len: any(.05, .068), step: .009, thick: .005, part: 1.05 }));
      ring(11, -.72, .72, a => lock(a, .74, .012, { pull: flick((t, p, o) => new V(.55, -.6 - t * .5, .35), .4), lift: .009, len: any(.045, .06), step: .009, end: 1.722, part: 1.05 }));
    },
    bob() { // to the jaw, with a straight fringe
      const cut = flick(fall(.55, 1), -.5); for (const [e, k, l] of [[.3, 24, .005], [.75, 24, .01], [1.2, 18, .015]]) ring(k, .62, TAU - .62, a => lock(a, Math.max(e, line(a) + .08), .0165, { pull: cut, lift: l, len: .4, end: 1.556 + any(-.004, .004), tip: .7, fray: .4 }));
      for (const [e, k, l] of [[.8, 15, .008], [1.15, 12, .012]]) ring(k, -.72, .72, a => lock(a, e, .0135, { pull: (t, p, o) => new V(o.x * .35 * over(p), -.6, .7 * over(p) - .1), lift: l, len: .3, end: 1.683 + any(-.003, .003), tip: .7, fray: .4, part: 1.05 }));
    },
    long() { // parted in the middle, down over the shoulders
      for (const [e, k, l] of [[.25, 22, .005], [.7, 22, .01], [1.15, 18, .015], [1.45, 7, .017]]) ring(k, .85, TAU - .85, a => lock(a, Math.max(e, line(a) + .08), .018, { pull: fall(.5, 1), lift: l, len: .5, end: any(1.31, 1.36), tip: .3, wave: .0025, fray: .7 }));
      both(s => { for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) lock(s * (.06 + j * .02 + i * .02), .62 + i * .13, .0165, { pull: (t, p) => new V(s * 1.1 * near(p), -.3 - (1 - near(p)), .1 * near(p) - .07), lift: .006 + j * .004, len: .52, end: any(1.33, 1.38), stiff: .42, tip: .3, wave: .002 }); });
    },
    pony() { // pulled back tight, tied high
      const tie = on(Math.PI, .72, .01), axis = tie.clone().sub(MID).normalize(); gather(tie, .02, TAU - .02, .0145, 4, 26); band(tie.clone().addScaledVector(axis, .01), axis, .0165);
      for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, r = i % 2 ? .011 : .005, from = tie.clone().add(new V(Math.cos(a) * r, Math.sin(a) * r * .6, 0)); lay(path(Math.PI, 0, { from, pull: t => new V(Math.cos(a) * .16 * (1 - t * 1.6), .55 - 7 * t, -1.2 * (1 - t) ** 2 + .05), stiff: .4, lift: .01, len: .44, end: any(1.36, 1.42), wave: .003 }), .0145, { dark: .8, tip: .1 }); }
      both(s => lock(s * .98, line(.98) + .06, .006, { pull: (t, p) => new V(s * .1, -1, .25 - t * .4), lift: .004, len: .13, step: .01, tip: .1, thick: .0025 })); // two strands that got away
    },
    buns() { // two of them, wound up high
      both(s => { const tie = on(s * .95, .86, .004), n = tie.clone().sub(MID).normalize(), c = tie.clone().addScaledVector(n, .03), u = new V(0, 0, 1).addScaledVector(n, -n.z).normalize(), v = new V().crossVectors(n, u);
        gather(tie, s * .04, s * (Math.PI - .02), .0135, 4, 14); band(tie.clone().addScaledVector(n, .006), n, .024, .007); egg(c.x, c.y, c.z, .031, .029, .031, 'hair', M.hair, { part: 1.05, seg: 12 });
        for (let k = 0; k < 4; k++) ribbon(Array.from({ length: 22 }, (_, i) => { const t = i / 21, a = k / 4 * TAU + t * 5.2, f = 2.35 - t * 2.2, r = .0345 + .003 * Math.sin(t * 9 + k); return c.clone().addScaledVector(n, Math.cos(f) * r).addScaledVector(u, Math.cos(a) * Math.sin(f) * r).addScaledVector(v, Math.sin(a) * Math.sin(f) * r); }), t => .0125 * (1 - .55 * t), () => .006, 'hair', M.hair, { part: 1.05, n: 34, out: p => p.clone().sub(c), dye: t => .82 + .2 * t });
        for (const a of [.75, 1]) lock(s * a, line(a) + .08, .0065, { pull: (t, p) => new V(s * .12, -1, .3 - t * .5), lift: .005, len: any(.11, .15), step: .01, tip: .1, thick: .0025 }); });
    },
    locs() { // rolled strands from the whole scalp
      for (const [e, k, l] of [[.18, 19, .008], [.55, 19, .013], [.95, 16, .019], [1.25, 11, .023], [1.48, 6, .026]]) ring(k, 0, TAU, a => { const c = Math.cos(a), s = Math.sign(Math.sin(a)) || 1, el = Math.max(e, line(a) + .05), front = soft(.35, .8, c), P = path(a, el, { pull: (t, p, o) => new V((o.x * .12 * over(p) + s * front * 1.1 * near(p)), -.35 - (1 - near(p)), o.z * .4 * (1 - front) * over(p) - front * .2), lift: l, len: .46, end: any(1.4, 1.5), wave: .003, stiff: .55 }); if (P.length > 2) hose(P.filter((_, i) => !(i % 3) || i === P.length - 1).map(q => [q.x, q.y, q.z]), .0082, 'hair', M.fluff, { part: 1.15, dye: any(.5, .68) }); });
    },
    afro() { // a round cloud of small curls that thins out at the hairline
      egg(0, 1.742, -.045, .118, .116, .118, 'hair', M.hair, { part: 1.05, seg: 14, n: 9, dye: [.4, .4, .4] });
      const c = new V(0, 1.722, -.022), R = .163, N = 430; for (let i = 0; i < N; i++) { const y = 1 - (i + .5) / N * 1.62, a = i * 2.39996, q = Math.sqrt(Math.max(0, 1 - y * y)), d = new V(Math.sin(a) * q, y, Math.cos(a) * q), el = Math.asin(y), rim = el - line(Math.atan2(d.x, d.z)); if (rim < .02) continue;
        const b = MID.clone().sub(c).dot(d), far = -b + Math.sqrt(Math.max(0, b * b - c.distanceToSquared(MID) + R * R)), near = skull(d) + .004, k = soft(-.05, .55, rim), r = near + Math.max(.004, far - near) * k + any(-.004, .004), z = .009 + .0075 * k + any(-.002, .005), p = d.multiplyScalar(r).add(MID); egg(p.x, p.y, p.z, z, z * .9, z, 'hair', M.hair, { part: 1.05, n: 5, seg: 7, rx: any(0, 6), ry: any(0, 6), dye: Array(3).fill(any(.72, 1.06)) }); }
    },
    spikes() { // shaved sides and a tall crest from the forehead to the neck
      for (let i = 0; i < 15; i++) { const u = i / 14, f = .5 + u * (Math.PI + .1 - .5), az = f > HIGH ? Math.PI : 0, el = f > HIGH ? Math.PI - f : f, long = .105 - .055 * Math.abs(u - .32) ** 1.3 * 1.6; for (const s of [-1, 0, 1]) { const p = on(az, el, -.004); p.x += s * .009; const n = to(az, el), back = new V(s * .16 + any(-.05, .05), Math.cos(el) * .35, az ? -.1 : -.5 * n.y - .12), P = [0, .3, .65, 1].map(t => p.clone().addScaledVector(n, long * t * (s ? .88 : 1)).addScaledVector(back, long * t * t * .55)); lay(P, .015, { thick: .008, tip: .05, dark: .6, part: 1.05, out: () => new V(s || 1, 0, 0) }); } }
    },
    shag() { // choppy layers, every tip its own way
      for (const [e, k, l, len] of [[.2, 22, .003, .07], [.6, 24, .008, .095], [1, 20, .013, .115], [1.35, 10, .017, .13]]) ring(k, .5, TAU - .5, a => lock(a, Math.max(e, line(a) + .08), .0145, { pull: flick(fall(.6, 1, any(-.5, .5), any(-.25, .25)), .55), lift: l, len: len * any(.85, 1.15), step: .01, tip: .06 }));
      for (const [e, l] of [[.85, .008], [1.2, .012]]) ring(10, -.7, .7, a => lock(a, e, .0125, { pull: flick((t, p, o) => new V(.3 + o.x * .3, -.6, .7 * over(p)), .3), lift: l, len: .14, step: .01, end: any(1.675, 1.7), tip: .06, part: 1.05 })); both(s => { for (const a of [.9, 1.08]) lock(s * a, .5, .011, { pull: fall(.2, 1, 0, .25), lift: .006, len: any(.12, .15), step: .011, tip: .05 }); });
    },
    swept() { // parted on one side, feathered across the forehead, longer over one shoulder
      for (const [e, k, l] of [[.22, 20, .004], [.65, 21, .009], [1.1, 17, .014], [1.42, 7, .016]]) ring(k, .8, TAU - .8, a => { const right = Math.sin(a) > .2; lock(a, Math.max(e, line(a) + .08), .0165, { pull: flick(fall(.5, 1, right ? .1 : 0), right ? .3 : .7), lift: l, len: right ? .34 : .2, end: right ? any(1.4, 1.46) : any(1.55, 1.6), tip: .08 }); });
      for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) lock(-.42 + i * .05, .62 + i * .1, .0145, { pull: (t, p) => new V(1.25 * near(p), -.12 - 1.2 * (1 - near(p)), .5 * near(p) - .15), lift: .007 + j * .0045, len: .25 + i * .008, end: any(1.56, 1.6), stiff: .4, tip: .07, part: 1.05 });
      for (let i = 0; i < 9; i++) lock(-.5 - i * .05, .6 + i * .09, .0145, { pull: (t, p) => new V(-1.1 * near(p), -.3 - (1 - near(p)), .2 * near(p) - .1), lift: .008, len: .2, end: any(1.6, 1.64), stiff: .45, tip: .07 });
    },
    mane() { // long, thick and never quite tidy
      for (const [e, k, l] of [[.2, 22, .006], [.6, 23, .013], [1, 20, .02], [1.35, 13, .024]]) ring(k, .5, TAU - .8, a => lock(a, Math.max(e, line(a) + .08), .019, { pull: flick(fall(.7, 1, any(-.2, .2)), .55), lift: l, len: .5, end: any(1.26, 1.42), tip: .06, wave: .006, stiff: .4 }));
      both(s => { for (let i = 0; i < 12; i++) lock(s * (.08 + i % 6 * .07), .6 + i * .07, .0145, { pull: flick((t, p) => new V(s * .95 * near(p), .05 - 1.2 * (1 - near(p)), .45 * near(p) - .08), .3), lift: .01 + i % 3 * .006, len: .4, end: any(1.42, 1.6), stiff: .38, tip: .06, wave: .005 }); });
    },
    twins() { // a tail high on each side, wound into curls, and a soft fringe
      both(s => { const tie = on(s * 1.75, .62, .006), n = tie.clone().sub(MID).normalize(); gather(tie, s * .45, s * (Math.PI - .03), .0135, 4, 14); band(tie.clone().addScaledVector(n, .008), n, .017, .008);
        for (let i = 0; i < 11; i++) { const f = i / 11 * TAU, w = i % 3 === 2 ? 1.35 : 1, P = [tie.clone()]; for (let k = 1; k <= 14; k++) { const t = k / 14, a = f + s * t * 9 * w, r = .008 + .024 * Math.sin(Math.min(1, t * 1.3) * 2.5); P.push(new V(tie.x + s * (.012 + .055 * Math.sin(Math.min(1, t * 2) * 1.57)) + Math.cos(a) * r, tie.y + .05 * Math.sin(Math.min(1, t * 2.6) * 3.1) * .5 - t * t * .06 - t * (.23 + i % 4 * .02), tie.z - .012 + Math.sin(a) * r)); } lay(P, .0125, { tip: .05, dark: .78, thick: .006, out: p => new V(p.x - tie.x - s * .05, .1, p.z - tie.z) }); } });
      for (const [e, l] of [[.8, .007], [1.15, .011]]) ring(12, -.75, .75, a => lock(a, e, .0125, { pull: (t, p, o) => new V(o.x * .5, -.6, .7 * over(p) - .05), lift: l, len: .2, step: .01, end: 1.684 + any(-.008, .008) + Math.abs(a) * -.02, tip: .08, part: 1.05 })); both(s => { for (const a of [.88, 1.02]) lock(s * a, .5, .009, { pull: fall(.1, 1, 0, .15), lift: .006, len: any(.19, .23), tip: .05 }); });
    }
  };
  S[style]();
}
