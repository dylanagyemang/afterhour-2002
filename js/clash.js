// Those you fight can hold back a blast of their own. You see the ball grow, then a thin line shows where it will go: step off it, stop them with
// a blow, or warp behind them and let go of yours, which goes wrong for them unless they notice. If your beam meets theirs the two of you push against
// each other: keys light up one after another. Get them right and an ordinary one gives way. A big or powerful one gives way only when a tower comes
// down on it, so there the keys are good for a draw. Against the rest rubble is enough to make them look away.
import * as THREE from 'three';
import { clamp, lerp } from './core.js';
import { key, btn } from './binds.js';
import { nameOf } from './riposte.js';
import { gear } from './shop.js';

const V = THREE.Vector3, UP = new V(0, 1, 0);
// Who can do it. odds: how often they do when they could strike from far off, hit: what it takes from you, wide: how thick it is, col: its light.
const WHO = { man: { odds: .24, hit: 17, wide: .36, col: '#ff7a1c' }, stalker: { odds: .26, hit: 16, wide: .34, col: '#5a5cff' }, rifle: { odds: .17, hit: 13, wide: .3, col: '#ffa01c' }, captain: { odds: .3, hit: 20, wide: .42, col: '#ffb81c' }, soldier: { odds: .5, hit: 23, wide: .5, col: '#ff2434' }, warden: { odds: .36, hit: 19, wide: .55, col: '#ff3a14' }, elder: { odds: .44, hit: 23, wide: .7, col: '#ff3a14' }, colossus: { odds: .46, hit: 26, wide: 1, col: '#ff3a14' } };
const MORE = [.85, 1, 1.25], LONG = [1.7, 1.45, 1.25], GAP = [9, 7, 5.5], NOTICE = [.25, .35, .45], BURN = .85, CALM = .8, NEAR = 6, CLOSE = 4.2, FAR = 36, LOCK = .78, AFTER = 2.3, FAST = [.16, .24, .32], RUSH = .75, SNAP = .36; // the first four and FAST: Normal, Hard, Brutal. FAST: how often one does not take its time, RUSH: how long that takes, SNAP: what is left of it when you have sensed it

export function createClash({ eyes = () => false, me, pl, foes, live, hard, ray, world, base, wits, inside, grade, focus, snd, soft, near3, hint, say, freeze, burst, pop, ring, damage, hurt, films, bang, dent, slip, clearShot, busy, lamp, ballG, tubeG, glow, tower, toss, rock, aim, light = '#8fe0ff', settled = () => { }, full = () => false, stoneG, skin, add, ruin = () => { }, tear = () => { }, front = () => { }, sense = () => false, swats = () => false, shots = [], warped = () => { }, blasted = () => { } }) {
  const m = glow(), g = lamp(tubeG, m, .5), seed = lamp(ballG, m, .6), knot = lamp(ballG, m, .7), tmp = new V(), to = new V(), e = new V(), o = new V(); let now = null, held = null, tail = null, gap = 4, told = 0, taught = 0;
  // At full power on both sides: stones that leave the ground while the two of you push, and how far it has all grown (0 to 1).
  const STONES = 44, stones = Array.from({ length: STONES }, () => ({ p: new V(), v: 0, s: 0, r: 0, on: 0 })), stoneM = stoneG && new THREE.InstancedMesh(stoneG, skin, add, STONES), sM = new THREE.Matrix4(), sQ = new THREE.Quaternion(), sE = new THREE.Euler(), sS = new V(); if (stoneM) { stoneM.frustumCulled = false; stoneM.visible = false; add(stoneM); } let stoneN = 0;
  const grown = () => held?.mega ? 1 - (1 - clamp(held.t / 4, 0, 1)) ** 2 : 0, thick = a => a.beam.w.wide * (held?.a === a && held.mega ? lerp(1.25, 2.1, grown()) * (a.big ? .8 : 1) * (1 + .5 * clamp(.5 - held.u, -.3, .3)) : 1);
  function rises(p, n, near = 1) { const W = world(); for (let i = 0; i < n; i++) { const s = stones[stoneN++ % STONES], w = Math.random() * 6.3, l = near + Math.random() * 6; s.p.set(p.x + Math.sin(w) * l, 0, p.z + Math.cos(w) * l); s.p.y = W.floor(s.p.x, s.p.z, p.y + 1) - .1; s.floor = s.p.y; s.v = .5 + Math.random() * 1.6; s.s = .22 + Math.random() ** 2 * .75; s.r = Math.random() * 9; s.on = 1; s.near = false; } }
  function hover(dt, lift = !!held?.mega) { if (!stoneM) return; let any = false; stones.forEach((s, i) => { if (!s.on) { stoneM.setMatrixAt(i, sM.makeScale(0, 0, 0)); return; } any = true; if (lift) { s.p.y += s.v * dt * (s.p.y - s.floor < 4 ? 1 : .15); s.r += dt * s.v; } else { s.v = Math.min(s.v, 3) - 16 * dt; s.p.y += s.v * dt; s.r += dt * 4; if (s.p.y < s.floor - .3) s.on = 0; } stoneM.setMatrixAt(i, sM.compose(s.p, sQ.setFromEuler(sE.set(s.r, i, s.r * .6)), sS.setScalar(s.near ? 0 : s.s))); }); stoneM.visible = any; if (any) stoneM.instanceMatrix.needsUpdate = true; }
  const from = (a, q) => q.set(a.p.x + Math.sin(a.face) * (a.r + .35), a.p.y + a.h * (a.big ? .58 : .62), a.p.z + Math.cos(a.face) * (a.r + .35));
  // The beam is over for them. How: they go back to what they were doing.
  function end(a) { if (now === a) now = null; if (!a.beam) return; a.beam = null; gap = GAP[grade()] * (.8 + Math.random() * .5); }
  function over(a, st, stay = 0) { end(a); a.st = st; a.t = 0; a.stay = stay; a.move = ''; }
  function begin(a, far) {
    const w = WHO[a.kind]; if (!w) return false; if (a.cd > 0) return a.beamed = false; if (a.beamed || now || held || gap > 0 || a.air && !a.swat || a.t < .3 || a.open > 0 || busy() || focus.prompt || far > FAR) return false; const hops = a.man || a.kind === 'stalker'; if (!hops && far < (a.big ? CLOSE * a.d.size : NEAR)) return false;
    a.beamed = true; if (Math.random() > w.odds * MORE[grade()] * (a.who?.wild && !(a.lit > 0) ? .5 : 1) * (a.lit > 0 ? me.lit > 0 ? 2.2 : 1.5 : 1) || !clearShot(a) || hops && far < NEAR && !hop(a)) return false;
    const fast = told > 0 && Math.random() < FAST[grade()], feels = Math.random() < gear.sense; now = a; a.st = 'wind'; a.t = 0; a.move = 'beam'; a.mark = null; a.stay = (fast ? RUSH : LONG[grade()]) + (a.big ? fast ? .12 : .25 : 0); a.beam = { st: 'charge', w, d: new V(Math.sin(a.face), 0, Math.cos(a.face)), len: 0, t: 0, fast, feels }; snd.notes?.([[70, 330, 0, a.stay]], 'sawtooth', .06);
    const way = near3('Hold Blast', `Hold ${key('blast')}`, `Hold ${btn('blast')}`); told++; a.beam.word = fast ? `${nameOf(a)} does not wait! Get off the line!` : `${nameOf(a)} is charging a blast! ${way} and let go to meet it${told < 4 ? ', or step off the line' : ''}.`;
    for (const b of foes) if (b !== a && live(b) && b.st === 'chase') b.cd = Math.max(b.cd || 0, a.stay * CALM); // the others hold back a little, so that there is time to answer
    if (!feels) return true; // you did not feel it coming: there is only the light, the sound and the thin line
    aim.keep(a); snd.warn?.(); say(`${nameOf(a)} charges a blast`); if (a.beam.felt = sense(a)) { if (fast) a.stay = SNAP + (a.big ? .1 : 0); } else { hint(a.beam.word, 3.5); if (!fast) focus.glide(.4); } return true;
  }
  // Out of reach first: gone, and back where there is room and a clear shot.
  function hop(a) { const W = world(), b = base(), w0 = Math.atan2(a.p.x - pl.p.x, a.p.z - pl.p.z); for (const R of [10, 8.5, 7]) for (const w of [0, .6, -.6, 1.3, -1.3, 2.1, -2.1, 3.1]) { to.set(pl.p.x + Math.sin(w0 + w) * R, pl.p.y, pl.p.z + Math.cos(w0 + w) * R); to.y = W.floor(to.x, to.z, pl.p.y + .8); if (Math.abs(to.y - pl.p.y) > 1.2 || wits() && Math.max(Math.abs(to.x - b.x), Math.abs(to.z - b.z)) > 12 || W.solid(to.x, to.y + .9, to.z) || W.solid(to.x, to.y + .2, to.z) || !clearShot({ p: to })) continue; warped(a, a.p, to); a.p.copy(to); a.v.set(0, 0, 0); a.face = Math.atan2(pl.p.x - to.x, pl.p.z - to.z); snd.noise?.('bandpass', 3000, 700, .13, .2, 2); return true; } return false; }
  // Along the beam until something solid. It grows by `more` metres at most.
  function reach(q, d, len, more) { const W = world(), most = Math.min(70, len + more); let l = .6; for (; l < most; l += .5) { const x = q.x + d.x * l, y = q.y + d.y * l, z = q.z + d.z * l; if (W.solid(x, y, z) || y < W.floor(x, z, y + .5)) return [l, true]; } return [l, false]; }
  const off = (q, d, len, p) => { tmp.copy(p).sub(q); const u = clamp(tmp.dot(d), 0, len); return tmp.addScaledVector(d, -u).length(); }, chest = () => o.copy(pl.p).setY(pl.p.y + 1);
  // One of them, while the blast is theirs to look after. False: they are free again.
  function run(a, dt) {
    const b = a.beam; if (!b) return false; if (held?.a === a) { a.v.multiplyScalar(1 - Math.min(1, dt * 9)); return true; } if (a.st !== 'wind' && a.st !== 'strike' || a.move !== 'beam') { burst(from(a, e), 10, b.w.col, 5, 4); end(a); return false; }
    a.v.multiplyScalar(1 - Math.min(1, dt * 8));
    if (b.st === 'charge') {
      if (b.feels && !b.fast && !b.felt && a.t < a.stay * .4 && (b.felt = sense(a))) return true; // you were in the middle of something
      const u = a.t / a.stay, left = a.stay - a.t; if (u < LOCK || !b.set) { const w = Math.atan2(pl.p.x - a.p.x, pl.p.z - a.p.z) - a.face, t = Math.atan2(Math.sin(w), Math.cos(w)), k = 2.4 * dt; a.face += clamp(t, -k, k); from(a, e); chest(); const l = Math.max(2, Math.hypot(o.x - e.x, o.z - e.z)); b.d.set(Math.sin(a.face) * l, clamp(o.y - e.y, -l * 1.2, l * 1.2), Math.cos(a.face) * l).normalize(); b.set = u >= LOCK; }
      from(a, e); b.len = reach(e, b.d, 0, 70)[0]; if (left < .34 && me.charge < .2 && ray.t <= 0 && off(e, b.d, b.len, chest()) < 2) { slip(a, left + .08); if (a.st !== 'wind') return true; }
      if (a.t >= a.stay) loose(a);
    } else {
      b.t -= dt; from(a, e); const [l, wall] = reach(e, b.d, b.len, dt * 170); b.len = l; if (wall && !b.broke) { b.broke = true; to.copy(e).addScaledVector(b.d, l); const W = world(); if (W.solid(to.x, to.y, to.z)) { const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, z]) => new V(x, 0, z)).filter(n => n.dot(b.d) < 0 && !W.solid(to.x + n.x * 1.4, to.y, to.z + n.z * 1.4)).sort((x, y) => x.dot(b.d) - y.dot(b.d))[0]; if (n) bang(to.clone(), n, 1.2 + b.w.wide); } else dent(to.clone(), 1.6 + b.w.wide); burst(to, 18, b.w.col, 8, 6, 1.3); snd.boom?.(.5); }
      if (!b.spent && off(e, b.d, l, chest()) < b.w.wide + .45 && hurt(b.w.hit, a.p, 18)) { b.spent = true; blasted(a.big ? .52 : .42); pop(chest(), 1.4, b.w.col, .25); }
      if (b.t <= 0) { aim.free(!b.met); over(a, 'chase'); a.cd = 1.6 + Math.random(); }
    } return true;
  }
  function loose(a) { const b = a.beam; b.st = 'burn'; b.t = BURN; b.len = 1; a.st = 'strike'; a.t = 0; a.stay = BURN; if (!soft()) freeze(.02, .12); snd.boom?.(.6); snd.noise?.('bandpass', 520, 180, BURN + .2, .35, .8); }

  /* ---- beam against beam ---- */
  // Asked while yours burns: do the two meet? A blast that has barely begun is too weak to answer yours. Once you have sensed it, almost any will do.
  function meets() {
    if (held) return true; const a = now, b = a?.beam; if (!b || ray.lost || focus.prompt || busy() || b.st === 'charge' && a.t < a.stay * (aim.kept === a ? .08 : .35)) return false; from(a, e); to.copy(e).sub(ray.o); const l = to.length(); if (l < 2.5) return false; to.divideScalar(l);
    if (to.dot(ray.d) < .93 || -(to.x * Math.sin(a.face) + to.z * Math.cos(a.face)) < .4 || !clearShot(a)) return false;
    ray.w = lerp(.4, .72, ray.k); b.st = 'held'; b.met = true; a.st = 'strike'; a.t = 0; a.stay = 99; a.open = 0; const mega = full(a); held = { a, mega, big: hard(a) && !mega, u: .5, want: .5, st: 'wait', next: mega ? 1.5 : .5, tries: 0, miss: 0, done: 0, t: 0, all: mega ? 6 : hard(a) ? 5 : 4, quake: .35, n: 0, view: 0, viewT: 0 }; aim.set(a, true); held.eye = films() && !eyes() ? side() : null; a.beam.d.copy(to).negate(); me.go++;
    freeze(.05, .22); snd.boom?.(1); snd.noise?.('bandpass', 300, 900, 1.2, .4, .7); mid(tmp); pop(tmp, 2.4, '#ffffff', .4); burst(tmp, 24, '#dff6ff', 9, 6, 1.2); say(mega ? 'Full power against full power' : 'Beam struggle'); if (mega) { rises(pl.p, 8); rises(a.p, 8); front(tmp.clone(), 40); ring(pl.p, .5, 9, .7, light, false); ring(a.p, .5, 9, .7, a.beam.w.col, false); snd.noise?.('lowpass', 200, 900, 5, .5, .8); } const name = nameOf(a), T = me.power >= 1, R = !held.big && me.cool.rubble <= 0, way = (n, id) => near3(n, key(id), btn(id) || n);
    hint(mega ? `Both of you at full power! Push ${name} back before ${inside() ? 'the cage' : 'the street'} gives way. Hit the keys!` : held.big ? T ? `${name} is too strong to push back. Hit the keys to hold on, or drop a tower on it: ${way('Tower', 'tower')}.` : `${name} is too strong to push back. Hit the keys to hold on for a draw.` : `Hit the keys to push it back!${R || T ? ` Or make them look away: ${[R && `rubble (${way('Rubble', 'rubble')})`, T && `a tower (${way('Tower', 'tower')})`].filter(Boolean).join(' or ')}.` : ''}`, taught++ < 3 ? 6 : 3); return true;
  }
  // From the side, where both can be seen: the first angle with nothing in the way. Seen from upright screens it is more from behind you.
  function side() {
    const W = world(), a = held.a, w0 = Math.atan2(pl.p.x - a.p.x, pl.p.z - a.p.z), l = pl.p.distanceTo(a.p), tall = innerWidth < innerHeight, R = clamp(l * .56 + 3 + (a.big ? a.h * .8 : 0), 5.5, 18) * (tall ? 1.7 : 1), c = pl.p.clone().add(a.p).multiplyScalar(.5).setY(Math.min(pl.p.y, a.p.y) + Math.abs(pl.p.y - a.p.y) * .5 + Math.max(1.2, a.h * .36));
    for (const w of tall ? [.62, -.62, .85, -.85, .4, -.4] : [1.35, -1.35, 1.1, -1.1, .85, -.85, .6, -.6]) { const p = new V(c.x + Math.sin(w0 + w) * R, c.y + .5 + R * .09, c.z + Math.cos(w0 + w) * R); let ok = true; for (let i = 1; i <= 24 && ok; i++) { tmp.copy(c).lerp(p, i / 23); ok = !W.solid(tmp.x, tmp.y, tmp.z) && tmp.y > W.floor(tmp.x, tmp.z, tmp.y + .4) + .3; } if (ok) return { w: w0 + w, R, c, tall }; } return null;
  }
  // Two full powers: from the side first, then with every key somewhere else. Low behind you, up high over all of it, low behind them.
  const VIEWS = ['side', 'you', 'high', 'them'];
  function wideShot(cam) {
    const h = held, a = h.a, f = h.eye, W = world(), v = VIEWS[h.view], t = h.viewT, l = pl.p.distanceTo(a.p), j = soft() ? 0 : .012 + .03 * grown(); let fov = 58; tmp.copy(a.p).sub(pl.p).setY(0).normalize(); o.copy(pl.p).add(a.p).multiplyScalar(.5); o.y += 1.4; const s = Math.sin(f.w) * tmp.z - Math.cos(f.w) * tmp.x > 0 ? 1 : -1;
    if (v === 'you' || v === 'them') { const you = v === 'you', b = you ? pl.p : a.p, k = you ? 1 : -1, z = you ? 1 : Math.max(1, a.h * (a.jet ? a.d.size : 1) / 2), R = (2.7 - t * .12) * z; cam.position.set(b.x - tmp.x * k * R + tmp.z * s * 1.25 * z, b.y + .75 * z + 1.9 * grown(), b.z - tmp.z * k * R - tmp.x * s * 1.25 * z); to.copy(b).setY(b.y + 1.5 * z).lerp(o, .35); }
    else { const high = v === 'high', R = high ? f.R * 1.05 + 4 + t * .8 : f.R * (1.06 - .03 * t), y = high ? inside() ? 4 : 6.5 + l * .32 + t * .5 : .5 + f.R * .06 + 3.2 * grown(), w = f.w + h.t * .025 + (high ? s * .25 : 0); cam.position.set(o.x + Math.sin(w) * R, o.y + y, o.z + Math.cos(w) * R); to.copy(o); if (!high) to.y += f.tall ? .2 : f.R * .1; }
    e.copy(cam.position); for (let i = 1; i <= 14; i++) { tmp.lerpVectors(to, e, i / 14); if (W.solid(tmp.x, tmp.y, tmp.z) || tmp.y < W.floor(tmp.x, tmp.z, tmp.y + .4) + .2) { cam.position.lerpVectors(to, e, Math.max(.25, (i - 1.2) / 14)); break; } } cam.position.x += Math.sin(h.t * 57) * j; cam.position.y += Math.sin(h.t * 69) * j; for (const s of stones) s.near = s.on && s.p.distanceTo(cam.position) < 4.5; cam.up.set(0, 1, 0); cam.lookAt(to); fov += f.tall ? 14 : 0; if (Math.abs(cam.fov - fov) > .05) { cam.fov = fov; cam.updateProjectionMatrix(); }
  }
  // The end of it, from above and further and further away.
  function trail(cam) { const q = tail, W = world(), u = clamp(q.t / AFTER, 0, 1), v = 1 - (1 - u) ** 2, R = lerp(13, 21, v) * (q.f.tall ? 1.2 : 1), j = soft() ? 0 : .09 * (1 - u) ** 2, w = q.w + u * .12; to.copy(q.p).y += 1; e.set(to.x + Math.sin(w) * R, to.y + (inside() ? 3.2 : lerp(8, 13, v)), to.z + Math.cos(w) * R); let k = 1; for (let i = 4; i <= 24; i++) { tmp.lerpVectors(to, e, i / 24); if (W.solid(tmp.x, tmp.y, tmp.z)) { k = (i - 1.5) / 24; break; } } q.k = Math.min(k, (q.k ?? k) + .02); cam.position.lerpVectors(to, e, q.k); cam.position.x += Math.sin(q.t * 57) * j; cam.position.y += (inside() ? 0 : (1 - q.k) * 7) + Math.sin(q.t * 69) * j; cam.up.set(0, 1, 0); cam.lookAt(to); const fov = q.f.tall ? 74 : 62; if (Math.abs(cam.fov - fov) > .05) { cam.fov = fov; cam.updateProjectionMatrix(); } }
  function frame(cam) { if (tail && !held) return trail(cam); if (held.mega) return wideShot(cam); const f = held.eye, w = f.w + Math.min(held.t, 6) * .02; cam.position.set(f.c.x + Math.sin(w) * f.R, f.c.y + .5 + f.R * .09, f.c.z + Math.cos(w) * f.R); cam.up.set(0, 1, 0); cam.lookAt(tmp.copy(f.c).setY(f.c.y + (f.tall ? .2 : f.R * .13))); const fov = f.tall ? 66 : 52; if (Math.abs(cam.fov - fov) > .05) { cam.fov = fov; cam.updateProjectionMatrix(); } }
  const mid = q => { from(held.a, e); return q.copy(ray.o).lerp(e, held.u); };
  function ask() {
    const h = held, left = Math.max(2, h.all - h.done), step = () => { if (!held) return focus.drop(); if (h.mega) { h.done++; h.want = .5 + .3 * h.done / h.all - .1 * h.miss; h.view = (h.view + 1) % VIEWS.length; h.viewT = 0; h.quake = 0; snd.hit?.(.6); mid(tmp); pop(tmp, 2.6, '#dff6ff', .25); return; } h.done++; h.want = .5 + (h.big ? .14 : .36) * h.done / h.all; snd.hit?.(.3); mid(tmp); pop(tmp, 1.2, '#dff6ff', .2); };
    if (focus.offer(1, () => { if (held !== h) return; if (h.mega) { h.st = 'end'; h.next = 1; h.want = .96; h.view = 2; h.viewT = 0; say('Full force!'); snd.noise?.('bandpass', 400, 1800, 1, .5, .8); return; } h.big ? draw() : won(); }, { combo: left, steps: left, real: [1.2, 1.05, .9][grade()], step, title: 'Push', badge: 'Push', done: h.big ? 'Held!' : 'Overpowered!', fail: 'You slip', skip: ['rubble'], lose() { if (held === h) slips(); } })) { h.st = 'ask'; return; }
    if (focus.prompts && h.tries++ < 5) { h.next = .3; return; } h.st = 'auto'; h.next = 1; h.want = h.mega ? me.hp > 35 ? .85 : .3 : ray.k > .9 && !h.big ? .85 : .55; // no quick prompts: a full charge decides it
  }
  // A wrong key, or something that throws you off. The second time it is lost.
  function slips() { const h = held; h.miss++; h.want -= .2; snd.hit?.(.5); if (h.miss > 1) { if (!h.mega) return lost(); h.st = 'fail'; h.next = .9; h.want = .05; h.view = 2; h.viewT = 0; return; } h.st = 'wait'; h.next = .7; h.tries = 0; }
  // Somebody helps you (js/aid.js): an ordinary one breaks, a strong one can be pushed back from now on.
  function aided() { const h = held; if (!h || ['lift', 'fall', 'end', 'fail'].includes(h.st)) return; if (!h.big && !h.mega) { focus.drop(); return won(true); } focus.drop(); if (h.mega) h.done = Math.min(h.all - 1, h.done + 2); h.big = false; h.miss = 0; h.want = Math.max(h.want, .5) + .1; h.st = 'wait'; h.next = .35; h.tries = 0; hint(`${nameOf(h.a)} loses its footing. Now push!`, 2); }
  function shoved(all) { const h = held; if (!h || ['lift', 'fall', 'end', 'fail'].includes(h.st)) return; focus.drop(); if (all) h.miss = 1; slips(); }
  // What it does to everything round it, worse and worse: the ground breaks under both of you and along the line between, stones rise, windows and fronts go.
  function shatters(h, real) {
    const a = h.a, k = grown(); h.viewT += real; if (h.viewT > 2.4 && h.st !== 'end' && h.st !== 'fail') { h.view = (h.view + 1) % VIEWS.length; h.viewT = 0; } me.lit = Math.max(me.lit, 4); a.lit = Math.max(a.lit, 4); ray.w = lerp(.7, 1.35, k) * (1 + .5 * clamp(h.u - .5, -.3, .3)); if (Math.random() < real * (soft() ? 6 : 26)) { const p = Math.random() < .5 ? pl.p : a.p, w = Math.random() * 6.3, l = 1 + Math.random() * 6; burst(tmp.set(p.x + Math.sin(w) * l, p.y + .1, p.z + Math.cos(w) * l), 2, '#b8b2a2', .8, 11, 1.4); }
    if ((h.quake -= real) > 0) return; const n = h.n++, W = world(); h.quake = .62 - .16 * k; const u = n < 2 ? n : [.2, .8, .35, .65, .5][n % 5], q = to.copy(pl.p).lerp(a.p, u).clone(); q.y = W.floor(q.x, q.z, q.y + .8); if (Math.min(pl.p.y, a.p.y) - q.y < 5) dent(q, 2 + 1.1 * k); rises(q, soft() ? 3 : 6); mid(tmp); front(tmp.clone(), 24 + 20 * k); ring(q, .5, 5 + 6 * k, .5, n & 1 ? a.beam.w.col : light, false); if (n > 0) tear(mid(new V()), 9 + n * 2.4, 2); snd.boom?.(.5 + .4 * k); freeze(0, soft() ? 0 : .1 + .12 * k);
  }
  // real: seconds on your own clock.
  function update(dt, real) {
    gap -= dt; hover(real); if (tail && (tail.t += real) > AFTER) tail = null; if (!held) return; const h = held, a = h.a; if (!live(a) || a.hp <= 0 || a.st !== 'strike' || a.move !== 'beam') return won(true);
    h.t += real; me.safe = Math.max(me.safe, .35); me.cast = .35; me.kind = 'beam'; me.atk = me.chase = null; me.buf = me.holdP = me.charge = me.stun = me.knockT = me.dash = 0; me.str = ''; ray.t = .5; ray.long = 1;
    from(a, e); to.copy(e).sub(ray.o); const l = to.length() || 1; ray.d.copy(to).divideScalar(l); pl.face = Math.atan2(to.x, to.z); a.face = pl.face + Math.PI; a.beam.d.copy(ray.d).negate(); h.u += (h.want + Math.sin(h.t * 7) * .012 - h.u) * (1 - Math.exp(-real * 5)); ray.len = l * h.u; a.beam.len = l * (1 - h.u);
    if (h.mega) { shatters(h, real); if (held !== h) return; } if (Math.random() < real * (soft() ? 6 : 22)) burst(mid(tmp), 2, Math.random() < .5 ? light : a.beam.w.col, 6, 5, .8);
    if (h.st === 'ask') { if (!focus.prompt) { h.st = 'auto'; h.next = .4; } return; } h.next -= h.st === 'fall' || h.st === 'rock' ? dt : real; if (h.st === 'end') { if (h.next <= 0) won(); return; } if (h.st === 'fail') { if (h.next <= 0) lost(); return; }
    if (h.st === 'rock' && !h.huge && h.guards === undefined) { const q = shots.find(q => q.life > 0 && q.mine && q.wait <= 0 && q.p.distanceTo(a.p) < 5 + a.r); if (q) { h.guards = swats(a); if (h.guards) { q.life = 0; burst(q.p, 16, '#b8b2a2', 8, 5, 1.4); pop(q.p, 1.2, '#d8c8ff', .24); ring(a.p, .3, a.r + 1.8, .3, '#b48cff', false); snd.boom?.(.4); say(`${nameOf(a)} knocks it aside`); h.guards = undefined; h.st = 'wait'; h.next = .4; h.tries = 0; return; } } }
    if (h.st === 'lift') { const G = tower.grip; if (!G || h.next < -4) { h.st = 'fall'; h.next = .1; return; } tower.carry(pl.p, tmp.set(-Math.sin(pl.yaw), 0, -Math.cos(pl.yaw)), dt); if (G.ready && h.next <= 0) { h.st = 'fall'; h.next = 2.3; toss(); say('Look up!'); } return; }
    if (h.next > 0) return; if (h.st === 'wait') ask(); else if (h.st === 'auto') { if (h.mega) { h.st = h.want > .5 ? 'end' : 'fail'; h.next = .9; h.want = h.want > .5 ? .96 : .05; } else if (h.big) draw(); else if (ray.k > .9) won(); else draw(); } else won(true);
  }
  // Something heavy from the side, and they are no longer looking at you. True: it was meant for this, whatever came of it.
  function distract(k) {
    const h = held; if (!h) return false; if (h.st === 'lift' || h.st === 'fall' || h.st === 'rock') return true; const name = nameOf(h.a);
    if (k === 'rubble') { if (h.big) hint(`${name} does not even blink. That takes a tower.`, 2.5); else if (me.cool.rubble > 0) hint('Rubble is not ready yet.', 1.5); else { focus.drop(); h.st = 'rock'; h.huge = false; h.guards = undefined; h.next = 1.2; h.want = .55; rock(false); say('Distraction'); } return true; }
    if (me.power < 1) { hint('Not enough power for a tower.', 1.8); return true; } focus.drop(); h.want = .55;
    if (!inside() && tower.grab(pl.p, tmp.set(-Math.sin(pl.yaw), 0, -Math.cos(pl.yaw)))) { h.st = 'lift'; h.next = 1; me.power = 0; ring(pl.p, .4, 5, .6, '#a57bff', false); snd.notes?.([[60, 190, 0, 1.4]], 'sawtooth', .08); say('Tower!'); }
    else { h.st = 'rock'; h.huge = true; h.next = 1.2; me.power = 0; rock(true); say('Boulder!'); } return true; // as always, when there is no tower to be had
  }
  function let_() { const h = held; held = null; for (const s of stones) s.near = false; settled(); focus.drop(); aim.tight(); return h; }
  // They give way, and the whole of it goes over them. look: because something else had their attention.
  function won(look) {
    const h = let_(), a = h.a; me.cast = ray.t = ray.long = .5; ray.lost = 0; me.safe = Math.max(me.safe, .9); end(a); focus.fill(.25); from(a, e); burst(e, 34, light, 11, 7, 1.5); pop(e, 3, '#dff6ff', .45); snd.boom?.(1); freeze(.09, .3); say(look ? 'Broken through' : 'Overpowered'); if (h.mega) after(h, e.clone(), ['#1c6cff', '#a8dcff']);
    if (!live(a)) return; if (a.move === 'beam') { a.st = 'hurt'; a.t = 0; a.stay = 1.1; a.move = ''; } a.wary = 2.4; a.open = Math.max(a.open || 0, 1.2); damage(a, h.mega ? 170 : h.big ? 90 : 70, pl.p, 'away', h.mega ? 2.4 : 1.7);
  }
  // Neither gives way, and it blows up between you.
  function draw() {
    const h = let_(), a = h.a, q = new V(); from(a, e); q.copy(ray.o).lerp(e, h.u); ray.t = 0; me.cast = 0; me.safe = Math.max(me.safe, 1); over(a, 'hurt', 1); a.cd = Math.max(a.cd, 1.2); a.wary = 1.5; to.copy(pl.p).sub(a.p).setY(0).normalize(); me.knock.copy(to).multiplyScalar(15); me.knockT = .28; me.stun = .3; a.v.copy(to).multiplyScalar(a.big ? -7 : -12);
    burst(q, 40, '#dff6ff', 13, 8, 1.7); burst(q, 24, WHO[a.kind].col, 11, 8, 1.5); pop(q, 4.5, '#ffffff', .5); ring(q, .6, 8, .5, '#dff6ff', false); if (q.y - world().floor(q.x, q.z, q.y) < 4) dent(q.clone().setY(world().floor(q.x, q.z, q.y)), 3.2); snd.boom?.(1); freeze(.1, .32); say('A draw'); if (h.mega) after(h, q.clone());
  }
  // And then all of it goes off at once, seen from far away if there is room for that.
  function after(h, p, c) { if (h.eye) { tail = { t: 0, f: h.eye, w: h.eye.w + h.t * .025, p: p.clone() }; me.safe = Math.max(me.safe, AFTER); focus.glide(.8); } const d = p.clone().sub(pl.p).setY(0); if (d.lengthSq() < .1) d.set(Math.sin(pl.face), 0, Math.cos(pl.face)); ruin(p, 24, 12, true, c); for (const s of stones) if (s.on) s.v = 5 + Math.random() * 9; }
  function lost() { const h = let_(), a = h.a, b = a.beam; if (h.mega) after(h, pl.p.clone().setY(pl.p.y + 1), [b.w.col, '#fff0d8']); ray.t = 0; me.cast = 0; b.st = 'burn'; b.t = .4; b.spent = true; b.len = 1; a.t = 0; a.stay = .4; me.safe = 0; say('Pushed back'); snd.boom?.(1); if (hurt(b.w.hit * (h.mega ? 1.6 : 1.3), a.p, 20)) blasted(h.mega ? .6 : .5); }

  return {
    begin, run, meets, update, distract, aided, shoved, get holds() { return held; }, get seen() { return !!(held?.eye || tail); }, get vast() { return !!(held?.mega && held.eye || tail); }, frame, get now() { return now; }, get lifting() { return held?.st === 'lift'; }, set gap(v) { gap = v; }, start(a) { gap = 0; const w = WHO[a.kind], was = w.odds; w.odds = 99; a.cd = a.open = 0; a.beamed = false; a.t = 1; try { return begin(a, Math.hypot(pl.p.x - a.p.x, pl.p.z - a.p.z)); } finally { w.odds = was; } },
    // You stand at their back while they charge. notice: how likely they are to counter all the same.
    behind: a => !!a.beam && a.beam.st !== 'held' && (pl.p.x - a.p.x) * Math.sin(a.face) + (pl.p.z - a.p.z) * Math.cos(a.face) < -.1 * Math.hypot(pl.p.x - a.p.x, pl.p.z - a.p.z), notice: () => NOTICE[grade()],
    // Your blast in their back: theirs goes off in their hands.
    burstOut(a) { from(a, e); burst(e, 26, a.beam.w.col, 9, 6, 1.4); pop(e, 2.2, a.beam.w.col, .35); snd.boom?.(.8); freeze(.06, .2); say('Caught from behind'); over(a, 'hurt', 1.5); a.open = 1.5; a.wary = 1.5; a.cd = Math.max(a.cd, 1); return 45; },
    show(t) {
      const a = now, b = a?.beam, on = !!b; seed.visible = on; g.visible = on && (b.st !== 'charge' || a.t > a.stay * .45); knot.visible = !!held; if (!on) return; m.color.set(b.w.col); from(a, e); const u = b.st === 'charge' ? lerp(b.swell || 0, 1, clamp(a.t / a.stay, 0, 1)) : 1, W = thick(a); seed.position.copy(e); seed.gather = b.st === 'charge' ? 1 : 0; seed.scale.setScalar(b.st === 'charge' ? W * (.25 + u * .95) * (1 + .06 * Math.sin(t * 24)) : W * 1.15);
      if (g.visible) { const w = b.st === 'charge' ? .018 + .03 * u : W * (b.st === 'held' ? 1 : Math.min(1, (BURN - b.t) * 9 + .2, b.t * 7)) * (1 + .05 * Math.sin(t * 26)); g.position.copy(e); g.lookAt(tmp.copy(e).add(b.d)); g.scale.set(w, w, b.len); } if (held) { knot.position.copy(e).lerp(ray.o, 1 - held.u); knot.scale.setScalar((W + ray.w) * (soft() ? .5 : .68) * (1 + .08 * Math.sin(t * 19))); }
    },
    // The stones, for js/overdrive.js: n of them leave the ground round p, they hang or fall, they are thrown up, and those between the camera and whoever it looks at are left out.
    rises, hover, bursts() { for (const s of stones) if (s.on) s.v = 4 + Math.random() * 8; }, clears(p, ...who) { for (const s of stones) s.near = s.on && s.p.distanceToSquared(p) < 12; for (const q of who) { const d = o.copy(q).sub(p), L = d.length() || 1; d.divideScalar(L); for (const s of stones) { if (!s.on || s.near) continue; tmp.copy(s.p).sub(p); const l = tmp.dot(d); s.near = l > 0 && l < L + .5 && tmp.addScaledVector(d, -l).length() < .7 + s.s * 1.7; } } },
    clear() { if (held?.st === 'lift' && tower.grip) tower.hurl(tower.grip.p.clone()); if (now) now.beam = null; now = held = tail = null; gap = 4; for (const s of stones) s.on = 0; if (stoneM) stoneM.visible = false; g.visible = seed.visible = knot.visible = false; }
  };
}
