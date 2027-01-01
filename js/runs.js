// Casual races against three others with float packs: one round the city, one through the Warren. A see-through path of light
// shows the way. The city one winds through alleys no wider than your arms, and through a hall of columns (the police in it: racelaw.js). In first person it closes round you like the sewer run. Hold forward and the path does most of the steering.
import * as THREE from 'three';
import { G, clamp, v3 } from './core.js';
import { Jet, flyPose } from './jets.js';
import { createRaceLaw } from './racelaw.js';

const V = THREE.Vector3;
// Corners of each loop: x, y, z, how wide to take it and how wide the path is from there on, if that changes.
export const RUNS = [
  { id: 'city', name: 'City loop', laps: 2, wide: 5, cruise: 46, boost: 62, pace: 62, bend: 125, near: '#22d8ff', far: '#ff4fd0', pad: { x: 22, y: .15, z: -21, a: .8 },
    at: [[42, 28, -10, 0, 5], [42, 20, 84, 13, 1.15], [84, 20, 84, 3], [84, 24, 126, 13, 5], [0, 24, 126, 13, 1.15], [0, 22, 168, 3], [-27, 22, 168, 0, 3.5], [-57, 22, 168, 0, 1.15], [-111, 22, 168, 0, 3.5], [-141, 22, 168, 0, 1.15], [-210, 22, 168, 13, 5],
      [-210, 21, 0, 13, 1.15], [-141, 21, 0, 0, 3.5], [-111, 21, 0, 0, 1.15], [-42, 18, 0, 13, 5], [-42, 5, -87, 12, 1.15], [-126, 5, -87, 12, 3], [-126, 7, -130, 0, 4], [-126, 20, -168, 13, 1.15], [-168, 20, -168, 3], [-168, 24, -210, 13, 5], [42, 26, -210, 14], [42, 22, -168, 13, 1.15], [126, 22, -168, 13, 5], [126, 34, -42, 14], [42, 32, -42, 14]] },
  { id: 'warren', name: 'Warren loop', laps: 2, wide: 1.75, cruise: 20, boost: 27, pace: 29, bend: 110, near: '#ff9a3a', far: '#6dff8a', pad: { x: -278, y: .15, z: 137.6, a: Math.PI },
    at: [[-278, 21.6, 135, 0], [-278, 21.6, 226, 3], [-210, 24, 226, 9], [-210, 57.6, 290, 12], [-310, 57.6, 290, 8], [-310, 57.6, 194, 3], [-372, 57.6, 194, 8], [-372, 32, 133, 9], [-278, 25, 133, 3]] }
];
function loop(r) { // corners cut with a curve, one point about every metre. r.w: how wide the path is at each of them
  const { at } = r, P = at.map(q => new V(q[0], q[1], q[2])), n = P.length, raw = [], wide = []; let now = r.wide; const W = at.map(q => now = q[4] || now);
  at.forEach((q, i) => {
    const out = W[i], into = W[(i + n - 1) % n], c = P[i]; if (!q[3]) { raw.push(c.clone()); wide.push(Math.max(into, out)); return; }
    const a = P[(i + n - 1) % n], b = P[(i + 1) % n], u = a.clone().sub(c).setLength(q[3]).add(c), w = b.clone().sub(c).setLength(q[3]).add(c);
    for (let k = 0; k <= 12; k++) { const t = k / 12; raw.push(u.clone().multiplyScalar((1 - t) ** 2).addScaledVector(c, 2 * t * (1 - t)).addScaledVector(w, t * t)); wide.push(Math.max(into, out)); }
  });
  raw.push(raw[0].clone()); wide.push(wide[0]); const out = [], w = []; let left = 0;
  for (let i = 1; i < raw.length; i++) { const l = raw[i].distanceTo(raw[i - 1]), both = Math.min(wide[i], wide[i - 1]), k = at.findIndex((q, m) => l > 4 && raw[i - 1].distanceTo(P[m]) <= (q[3] || .01) + .01 && raw[i].distanceTo(P[(m + 1) % n]) <= (at[(m + 1) % n][3] || .01) + .01); let s = left; for (; s < l; s++) { out.push(raw[i - 1].clone().lerp(raw[i], s / l)); w.push(k < 0 ? both : W[k]); } left = s - l; }
  const N = out.length; for (const way of [1, -1]) for (let k = 0; k < N * 2; k++) { const i = (k * way % N + N) % N, o = ((i - way) % N + N) % N; w[i] = Math.min(w[i], w[o] + .3); } /* it opens up bit by bit */
  r.path = out; r.w = w; r.len = N; r.at = (list, s) => list[((Math.floor(s) % N) + N) % N];
}
// The way the others take: out wide before a bend, close past the inside of it and wide again, which makes every bend a gentler one. lane: how far to the
// side of the middle, top: how fast you can be there and still make the bends to come. Both once for every metre.
function plan(r) {
  const P = r.path, n = P.length, K = r.wide > 3 ? 6 : 3, at = i => (i + n * 4) % n, X = new Float32Array(n), Z = new Float32Array(n), lane = new Float32Array(n), top = new Float32Array(n);
  for (let i = 0; i < n; i++) { const a = P[at(i - 2)], b = P[at(i + 2)], x = b.x - a.x, z = b.z - a.z, l = Math.hypot(x, z) || 1; X[i] = z / l; Z[i] = -x / l; }
  const x = i => P[i].x + X[i] * lane[i], z = i => P[i].z + Z[i] * lane[i];
  for (let k = 0; k < 500; k++) for (let i = 0; i < n; i++) { const a = at(i - K), b = at(i + K); lane[i] = clamp(lane[i] + .6 * (((x(a) + x(b)) / 2 - x(i)) * X[i] + ((z(a) + z(b)) / 2 - z(i)) * Z[i]), -r.w[i] * .52, r.w[i] * .52); }
  for (let i = 0; i < n; i++) { const a = at(i - K), b = at(i + K), u = Math.atan2(x(i) - x(a), z(i) - z(a)), w = Math.atan2(x(b) - x(i), z(b) - z(i)), t = Math.abs(Math.atan2(Math.sin(w - u), Math.cos(w - u))), l = Math.hypot(x(b) - x(a), z(b) - z(a)) / 2; top[i] = clamp(Math.sqrt(r.bend * l / Math.max(t, 1e-4)), r.pace * (r.wide > 3 ? .36 : .62), r.pace * 1.2); if (r.wide > 3) top[i] = Math.min(top[i], r.pace * clamp(.66 + (r.w[i] - 1.2) * .15, .66, 1.2)); }
  for (let i = n * 2; i--;) top[i % n] = Math.min(top[i % n], Math.sqrt(top[at(i + 1)] ** 2 + 2 * r.pace * 1.1)); /* braking in time */
  r.lane = lane; r.top = top;
}
const VS = `attribute float along;attribute float ring;varying float s,a;varying vec3 w;void main(){s=along;a=ring;w=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
const FS = `uniform float uTime,at,len,view,inside;uniform vec3 near,far;varying float s,a;varying vec3 w;
void main(){
  float d=mod(s-at+len*.5,len)-len*.5; // metres ahead of the player
  if(d<-6.||d>view)discard;
  float fade=smoothstep(-6.,4.,d)*(1.-smoothstep(view*.55,view,d))*smoothstep(.6,3.,distance(w,cameraPosition));
  float low=1.-smoothstep(.09,.13,abs(a-.75)),rail=smoothstep(.022,.008,min(abs(a-.63),abs(a-.87)));
  float chev=smoothstep(.62,.78,fract((s-abs(a-.75)*26.)*.16-uTime*1.1))*low;
  vec3 c=mix(near,far,.5+.5*sin(s*.021));
  float path=.09+.1*low+.42*rail+.4*chev;
  // The tunnel look: ribs, long neon lines and dark glass between them.
  float rib=smoothstep(.1,.02,abs(fract(s*.125)-.5)*.5),lines=smoothstep(.09,.02,abs(fract(a*12.)-.5)*.8),dash=step(.55,fract(s*.06+floor(a*12.)*.37-uTime*.7));
  float tunnel=.34+.5*rib+.42*lines*dash+.3*chev;
  vec3 neon=c*(.16+1.15*rib+.9*lines*dash+1.1*chev);
  gl_FragColor=vec4(mix(c*1.15,neon,inside),fade*mix(path,min(tunnel,.94),inside));
}`;
export function createRuns(scene, pl, store, hint, more) {
  const hud = document.getElementById('race'), jets = [0, 1, 2].map(n => new Jet(n)), tmp = new V(), tmp2 = new V(), tan = new V(), side = new V();
  for (const r of RUNS) {
    loop(r); plan(r);
    const pos = [], along = [], ring = [], ix = [], M = 20, step = 1, N = Math.floor(r.len / step);
    for (let i = 0; i <= N; i++) { const s = Math.min(i * step, r.len), p = r.path[s % r.len], q = r.path[(s + 2) % r.len], o = r.path[(s - 2 + r.len) % r.len]; tan.subVectors(q, o).normalize(); side.set(tan.z, 0, -tan.x).normalize(); const up = new V().crossVectors(tan, side);
      for (let k = 0; k <= M; k++) { const a = k / M * Math.PI * 2, x = Math.cos(a) * r.at(r.w, s), y = Math.sin(a) * r.at(r.w, s); pos.push(p.x + side.x * x + up.x * y, p.y + up.y * y, p.z + side.z * x + up.z * y); along.push(i === N ? r.len : s); ring.push(k / M); if (i < N && k < M) { const b = i * (M + 1) + k; ix.push(b, b + 1, b + M + 2, b, b + M + 2, b + M + 1); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('along', new THREE.Float32BufferAttribute(along, 1)); g.setAttribute('ring', new THREE.Float32BufferAttribute(ring, 1)); g.setIndex(ix);
    r.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: G.uTime, at: { value: 0 }, len: { value: r.len }, view: { value: r.wide > 3 ? 230 : 75 }, inside: { value: 0 }, near: { value: new THREE.Color(r.near) }, far: { value: new THREE.Color(r.far) } } }));
    r.mesh.frustumCulled = false; r.mesh.visible = false; r.mesh.renderOrder = 6; r.mesh.layers.set(1); scene.add(r.mesh);
  }
  let run = null, draft = 0, clock = 0, s = 0, done = 0, lost = 0, field = [], look = 9;
  const point = (r, s, o) => { s = ((s % r.len) + r.len) % r.len; const i = Math.floor(s); return o.lerpVectors(r.path[i], r.path[(i + 1) % r.len], s - i); };
  const heading = (r, s, o) => { point(r, s + 3, o); point(r, s - 1, side); return o.sub(side).normalize(); };
  function locate(p) { // the nearest point of the path, a little behind or ahead of the last one
    let best = 0, near = 1e9; for (let d = -8; d <= 14; d++) { const q = run.path[((Math.round(s) + d) % run.len + run.len) % run.len], l = q.distanceToSquared(p); if (l < near) { near = l; best = d; } }
    const step = Math.round(s) + best - s; done += step; s = ((s + step) % run.len + run.len) % run.len; return Math.sqrt(near);
  }
  const law = createRaceLaw(scene, pl, { hint, ...more }), at = { point: (r, s, o) => point(r, s, o), heading: (r, s, o) => heading(r, s, o), get run() { return run; }, get s() { return s; }, get done() { return done; }, get field() { return field; },
    move(d) { done += d; s = ((s + d) % run.len + run.len) % run.len; },
    rejoin() { let best = -1, near = 64; for (let d = -10; d < 170; d++) { const l = run.path[((Math.round(s) + d) % run.len + run.len) % run.len].distanceToSquared(tmp.copy(pl.p).setY(pl.p.y + .9)); if (l < near) { near = l; best = d; } } if (near === 64) return false; this.move(best); return true; } }; /* a way round the houses may get you a little further on */
  // A race with friends (js/room.js). card: who sits where. A friend flies for themselves, computer players are flown by whoever card.lead says.
  let card = null; const friend = f => { const q = card?.seats[f.seat]; return q && q.slot >= 0 && !q.out ? q : null; };
  function theirs(f, q) { const a = card.who(f.seat); if (!a) return; f.j = a.jet; f.v = a.v.length(); f.d = Math.max(0, a.done + Math.min(.3, performance.now() / 1000 - a.at) * f.v); if (q.end) f.end = q.end; point(run, f.d, tmp2); heading(run, f.d, tan); const l = Math.hypot(tan.x, tan.z) || 1; f.o = clamp(((a.p.x - tmp2.x) * tan.z - (a.p.z - tmp2.z) * tan.x) / l, -6, 6); }
  const wideAt = d => run.at(run.w, d), big = () => run.wide > 3;
  function stop() { if (!run) return; law.clear(); run.mesh.visible = false; run = null; card = null; for (const j of jets) j.hide(); hud.hidden = true; }
  const ordinal = n => ['1st', '2nd', '3rd', '4th'][n - 1], clockText = v => `${Math.floor(v / 60)}:${(v % 60).toFixed(1).padStart(4, '0')}`;
  const back = () => { point(run, s, pl.p); pl.p.y -= .9; heading(run, s, tan); pl.yaw = Math.atan2(-tan.x, -tan.z); pl.pitch = Math.asin(clamp(tan.y, -1, 1)); pl.v.set(0, 0, 0); };
  return {
    get active() { return !!run; }, get waiting() { return !!run && clock < 0; }, get run() { return run; }, get field() { return field; }, get done() { return done; }, jets, stop, turned() { look = 0; },
    near: p => RUNS.find(r => Math.abs(p.y - r.pad.y) < 2.5 && Math.hypot(p.x - r.pad.x, p.z - r.pad.z) < 3.4),
    ahead(d, o) { return run ? point(run, s + d, o) || o : null; }, // further along the path
    // Slower between close walls. Without Boost you take every bend as it comes; with it you have to let go in time yourself.
    speed(fast) { const v = (fast ? run.boost : run.cruise) * (1 + .13 * draft) * law.slow; if (!big() || law.away) return v; const d = s + pl.v.length() * .35, top = run.at(run.top, d); return Math.min(v * clamp(.66 + (wideAt(s + 4) - 1.2) * .15, .66, 1), fast ? 1e9 : top); },
    law, get film() { return law.film; }, frame: cam => law.frame(cam, at), drive: dt => !!run && law.drive(dt, at), skip() { law.skip(); }, look(q) { if (run) law.look(q, 0); }, glass(kind) { if (run && big() && clock > 0) law.glass(kind, run, s); },
    mark(o) { return !run || law.st === 'shake' || law.film ? null : this.ahead(law.st === 'back' ? 45 : big() ? 12 + wideAt(s + 10) * 4 : 30, o); }, // where the arrow points get draft() { return draft; }, // faster in somebody's slipstream
    get card() { return run ? card : null; },
    launch(r, friends) {
      stop(); run = r; card = friends || null; draft = 0; clock = -3.2; s = 0; done = 0; lost = 0; hud.hidden = false; r.mesh.visible = true; back(); pl.face = pl.yaw + Math.PI;
      field = jets.map((j, i) => ({ j, d: 2 + i * 1.6, v: 0, w: [.985, 1.01, .955][i], line: [.85, 1, .65][i], o: (i - 1) * r.wide * .45, ph: i * 2.1, end: 0, own: j }));
      if (card) { const rest = [0, 1, 2, 3].filter(k => k !== card.me); field.forEach((f, i) => { f.seat = rest[i]; }); heading(run, 0, tan); const o = (card.me - 1.5) * r.wide * .32; pl.p.x += tan.z * o; pl.p.z -= tan.x * o; } // side by side
      hint('Hold forward and follow the light. Boost, and fly close behind somebody to use their slipstream. Change the view to fly inside the path.', 6);
    },
    // Bends the flight along the path. Looking around by hand always wins over the steering.
    guide(dt, forward) {
      look += dt; if (!run || !forward || law.away) return; const off = locate(pl.p.clone().setY(pl.p.y + .9)), fast = pl.v.length(), w = wideAt(s + 3), tight = !big() || w < 3, ahead = !big() ? 4.5 : clamp(3.4 + (w - 1.15) * 3, 3.4, 14);
      if (off > run.wide * 5) return;
      point(run, s + ahead, tmp); tmp.y -= .9; tmp.sub(pl.p).normalize(); const pull = clamp(off / w, tight && big() ? .6 : .25, 1); pl.v.lerp(tmp.clone().multiplyScalar(fast), 1 - Math.exp(-dt * (tight ? big() ? 16 * clamp(run.at(run.top, s + 2) * 1.25 / Math.max(fast, 1), .1, 1) ** 4 : 9 : 3) * pull * (look > .5 ? 1.6 : 1)));
      if (look > .5) { const a = Math.atan2(-tmp.x, -tmp.z), turn = Math.atan2(Math.sin(a - pl.yaw), Math.cos(a - pl.yaw)), k = 1 - Math.exp(-dt * (tight ? big() ? 9 : 6 : 3)); pl.yaw += turn * k; pl.pitch += (Math.asin(clamp(tmp.y, -1, 1)) - pl.pitch) * k; }
    },
    update(dt, inside) {
      clock += dt; run.mesh.material.uniforms.inside.value += ((inside ? 1 : 0) - run.mesh.material.uniforms.inside.value) * Math.min(1, dt * 5); run.mesh.material.uniforms.at.value = s;
      if (clock < 0) { hud.textContent = `${run.name.toUpperCase()}  /  ${Math.ceil(-clock)}`; return; }
      const told = law.step(dt, at); if (told === 'snap') return 'back'; if (told === 'lost') { lost = 0; back(); hint('Back on the path.', 2); return 'back'; }
      const off = law.away ? 0 : locate(tmp.copy(pl.p).setY(pl.p.y + .9)); lost = off > (big() && wideAt(s) < 3 ? 6 : run.wide * 7) ? lost + dt : 0; if (lost > 3.5) { lost = 0; back(); hint('Back on the path.', 2); return 'back'; }
      const behind = field.some(f => !f.end && f.d - done > 1.5 && f.d - done < (run.wide > 3 ? 18 : 8) && f.j.p.distanceTo(pl.p) < (run.wide > 3 ? 19 : 8.5)); draft += ((behind ? 1 : 0) - draft) * (1 - Math.exp(-dt * (behind ? 3 : 1.1)));
      const total = run.len * run.laps, place = 1 + field.filter(f => f.end || f.d > done).length;
      if (done >= total) {
        const key = 'run-' + run.id, best = store.get(key, 0), record = !best || clock < best; if (record) store.set(key, clock);
        hint(`${ordinal(place)} of 4 in ${clockText(clock)}${record ? '. Your best yet!' : '. Best ' + clockText(best)}`, 8); const c = card, time = clock; stop(); c?.done(time); return 'end';
      }
      hud.textContent = `${ordinal(place)} of 4  ·  lap ${Math.min(run.laps, 1 + Math.floor(Math.max(0, done) / run.len))}/${run.laps}  ·  ${Math.max(0, Math.round(total - done))} m  ·  ${clockText(clock)}${draft > .4 ? '  ·  slipstream' : ''}${law.st === 'back' ? '  ·  back to the path' : law.st ? '  ·  police' : ''}`;
    },
    // The others: racing, or hovering at the nearest pad until you turn up.
    others(dt, t, cam, parent, home, taken) {
      if (run) {
        law.draw(dt, t, parent, at); const big = run.wide > 3, near = big ? 7 : 3.5, gap = big ? 2 : 1.1; heading(run, s, tan); point(run, s, tmp); const l = Math.hypot(tan.x, tan.z) || 1, mine = ((pl.p.x - tmp.x) * tan.z - (pl.p.z - tmp.z) * tan.x) / l, you = { d: done, o: mine }; let front = done;
        if (card) { const d = [done]; for (const f of field) { const q = friend(f); if (q) { theirs(f, q); if (!f.end) d.push(f.d); } } front = d.reduce((a, b) => a + b) / d.length; } // the computer players keep to the middle of you all
        for (const f of field) {
          if (friend(f)) continue; f.j = f.own;
          const at2 = ((Math.floor(f.d) % run.len) + run.len) % run.len, w = run.w[at2], apart = Math.min(gap, w * .9), all = [...field.filter(q => q !== f && !q.end), you]; /* you last: nobody gives way to another by flying into you */
          const far = card && !card.lead() && card.cpu[f.seat]; if (far) { const [d, o, e] = far.q; f.v = far.v[0]; f.d += f.v * dt; f.d += (d + f.v * Math.min(.5, performance.now() / 1000 - far.at) - f.d) * (1 - Math.exp(-dt * 6)); f.o += (o - f.o) * (1 - Math.exp(-dt * 8)); if (e || f.d > run.len * run.laps) f.end ||= clock; }
          else if (clock > 0 && !f.end) { // flat out on the straights, only as slow as a bend needs, and quicker behind somebody, just like you
            const lead = f.d - front, ease = card ? 1 : law.st === 'shake' || law.st === 'back' ? lead > 170 ? .25 : .6 : law.film ? .7 : 1, tow = all.some(q => q.d - f.d > 1.5 && q.d - f.d < (big ? 16 : 7)) ? 1.05 : 1, fair = Math.min(run.pace * f.w * tow * (1 + .02 * Math.sin(clock * .6 + f.ph)), run.top[at2] * (.94 + .06 * f.line)) * (1 + clamp(-lead / (big ? 300 : 100), law.had ? -.2 : -.09, .1)) * ease; let goal = fair;
            for (const q of all) { const g = q.d - f.d; if (g > 0 && g < (big && run.w[at2] < 2 ? 3 : 1.8) && Math.abs(q.o - f.o) < .8) goal = Math.min(goal, (q === you ? pl.v.length() : q.v) * .93); } /* no way past yet: wait behind */
            f.v += (goal - f.v) * (1 - Math.exp(-dt * (goal < f.v ? 5 : 1.8))); f.d += f.v * dt; if (f.d > run.len * run.laps) f.end = clock;
          }
          let want = run.lane[at2] * f.line + Math.sin(clock * .5 + f.ph) * w * .06; /* round whoever is in the way, on the side with more room */
          for (const q of all) { const g = q.d - f.d; if (g < -2 || g > near || Math.abs(q.o - want) > apart) continue; const way = Math.abs(q.o) > w * .2 ? -Math.sign(q.o) : f.o >= q.o ? 1 : -1; want = q.o + way * apart; }
          want = far ? f.o : clamp(want, -w * .6, w * .6); if (f.mate) { want = f.mate * 1.55; f.d = done + .35; f.v = 17; } f.o = clamp(f.o, -w * .75, w * .75); f.o += (want - f.o) * (1 - Math.exp(-dt * (big ? 3.2 : 4.5)));
          const { j } = f, sway = f.mate ? 0 : w * .3, a = clock * .7 + f.ph; point(run, f.d, j.p); heading(run, f.d, tan); const bend = Math.atan2(tan.x, tan.z), turn = Math.atan2(Math.sin(bend - j.face), Math.cos(bend - j.face)); j.face += turn * Math.min(1, dt * 8);
          j.p.x += Math.cos(bend) * f.o; j.p.z -= Math.sin(bend) * f.o; j.p.y += Math.sin(a * 1.3) * sway * .5 - .9; const moving = f.end ? 0 : f.v; j.tilt += (clamp(moving / 24, 0, 1) * 1.25 - j.tilt) * Math.min(1, dt * 4); flyPose(j.goal, moving, t + f.ph); if (f.mate) law.look(j.goal, f.mate); if (f.end) j.hide(); else j.show(dt, parent, null, f.mate ? law.turned(f.mate) : 0, clamp(-turn * 1.5, -.7, .7));
        }
        return;
      }
      const r = RUNS.map(r => [Math.hypot(cam.x - r.pad.x, cam.z - r.pad.z), r]).sort((a, b) => a[0] - b[0])[0]; if (!home || r[0] > 130) { for (const j of jets) j.hide(); return; }
      jets.forEach((j, i) => { const { pad } = r[1], a = pad.a + (i - 1) * .75, hi = i === 1 ? .5 : .15; j.p.set(pad.x + Math.sin(a) * 2.6, pad.y + hi + Math.sin(t * 1.5 + i * 2) * .08, pad.z + Math.cos(a) * 2.6); j.face = a + Math.PI; j.tilt = 0; flyPose(j.goal, 0, t + i); if (Math.sin(t * .5 + i * 2.1) > .55) { j.goal[0] = -2.7; j.goal[1] = .4 + Math.sin(t * 7) * .25; j.goal[2] = -.3; } j.show(dt, parent, null); });
    }
  };
}
