// Manhunt in the Warren. Four to six flyers come through the alleys to find you, and you have to last until the time is up. They search in their
// own way: a cone of light shows where each of them looks, what they see they tell the others, and when they lose you they start again from
// where you were last. Out of sight you can stand still and let time race past you, camouflaged. When they are close you can do the opposite and
// be the fast one. A hand on your shoulder still leaves you one chance to press a key and slip away. With `foot` nobody flies: js/afoot.js.
// With `card` friends hide with you (js/room.js). The host's game moves the hunters and tells the others where they are; whether a hand closes on you is settled in your own. Whoever is caught stays where
// they are until a friend has stood beside them for a moment, and it is over when all of you are caught. Time runs the same for everybody then, so nothing slows down.
import * as THREE from 'three';
import { clamp, lerp, rng } from './core.js';
import { Jet, flyPose } from './jets.js';
import { open } from './flyer.js';
import { dressed, figure } from './people.js';
import { aim, guess, pose as onFoot, step } from './afoot.js';
import { along, drop, replan, stood } from './route.js';
import { linger, moved, stays } from './camp.js';
import { kneel, presses } from './slipaway.js';
import { rest } from './fall.js';

const V = THREE.Vector3, HEAD = 12, TIME = 150, GRAB = 3.1, NAMES = ['Vex', 'Cinder', 'Halo', 'Rook', 'Slate', 'Onyx', 'Wren', 'Jinx', 'Moth', 'Flint'], FREE = 3.2, UNTIE = 2, SIZE = 24, MODES = ['search', 'look', 'chase', 'hold'], RED = new THREE.Color('#ff4a2a'), AMBER = new THREE.Color('#ffc46a'), DIM = new THREE.Color('#8fa8b8');
const pay = (n, t) => n * 15 + (t >= TIME ? 25 : 0);

// What each of them searches with: a lamp and the cone it throws, which you can see from any side.
function torch() {
  const g = new THREE.Group(), cone = new THREE.Mesh(new THREE.ConeGeometry(3.3, 13, 28, 10, true).rotateX(-Math.PI / 2).translate(0, 0, 6.5), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color() } },
    vertexShader: 'varying vec3 n,v;varying float l;void main(){l=position.z/13.;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}',
    fragmentShader: 'uniform vec3 c;varying vec3 n,v;varying float l;void main(){float e=abs(dot(n/max(length(n),1e-3),v/max(length(v),1e-3))),d=length(v);gl_FragColor=vec4(c*(.1+.9*e*sqrt(e))*pow(clamp(1.-l,0.,1.),1.3)*(1.+2.*exp(-l*14.))*smoothstep(.5,3.,d),1.);}' }));
  g.add(cone, new THREE.Mesh(new THREE.SphereGeometry(.09, 10, 8), new THREE.MeshBasicMaterial())); g.visible = false; return g;
}
export function createManhunt(scene, pl, alleys, { hint, snd, focus, reward, store, tight, films = () => true, soft = () => false }) {
  const hud = document.getElementById('race'), lights = Array.from({ length: 6 }, torch), tmp = new V(), dir = new V(), eye = new V(), goal = new V(); for (const l of lights) scene.add(l);
  const all = Array.from({ length: 6 }, (_, n) => { const jet = new Jet(n); return { n, jet, p: jet.p, v: new V(), want: new V(), goal: new V(), speed: 0, look: new V(0, 0, 1), way: null, wayT: 0, dest: -1, was: new V() }; });
  let net = alleys, foot = false, list = [], on = false, clock = 0, W = null, fuel = 1, dry = false, safe = 0, slips = 0, bye = 0, dressedUp = false, won = false, film = null, best = +store.get('manhunt', 0) || 0, seen = false, gap = 0, coop = 0, warned = 0, card = null, hidden = false, door = 0, seq = -1;
  // Everybody they look for: you, and your friends. last, known: where and when they were last seen. field: how far every point of the net is from them.
  const quarry = (seat, name, body) => ({ seat, name, body, p: body.p, v: body.v, last: new V(), known: -99, field: null, at: -1, tipped: false, caught: false, gone: false, hid: false, k: 0, since: 0 }), me = quarry(0, 'You', { p: pl.p, v: pl.v }); let prey = [me];
  const fair = q => !!q && !q.caught && !q.gone, hid = q => q === me ? focus.cloaked : q.hid, by = seat => prey.find(q => q.seat === seat), some = () => { const l = prey.filter(fair); return l[Math.random() * l.length | 0] || me; }, others = () => prey.filter(q => q !== me && !q.gone);
  const state = () => list.some(a => a.sees && a.prey === me) ? 'seen' : list.some(a => a.mode === 'chase' && a.prey === me) ? 'chased' : 'hidden';
  function dress() { if (dressedUp) return; dressedUp = true; all.forEach((a, i) => { const d = dressed('street', rng(i * 71 + 23)); a.jet.wear(figure({ ...d, visor: true, ink: { ...d.ink, top: ['#1d2126', '#23202a', '#2a1c1c'][i % 3], bot: '#15171c', shoe: '#e8542c', trim: '#ff4a2a', glass: '#ff4a2a' } })); }); }
  const free = p => !W.solid(p.x, p.y + .3, p.z) && !W.solid(p.x, p.y + 1, p.z) && !W.solid(p.x, p.y + 1.7, p.z);
  function clear(a, b) { const l = a.distanceTo(b), n = Math.ceil(l / .7); for (let i = 1; i < n; i++) { const k = i / n; if (W.solid(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k)) return false; } return true; }
  function send(a, n, mode) { a.dest = n; a.way = net.sweep(n, a.way || undefined); a.mode = mode; a.wayT = 0; }
  // Somewhere to look next. Half of them have a feeling for where you are, the others go anywhere.
  function search(a) { let pick = net.any(), s = 1e9; const P = net.points, near = a.n % 2 === 0; if (prey.length > 1 || !fair(a.prey)) a.prey = some(); goal.copy(a.prey.p); goal.x += (Math.random() - .5) * 44; goal.y += (Math.random() - .5) * 24; goal.z += (Math.random() - .5) * 44; for (let k = 0; k < (near ? 9 : 3); k++) { const n = net.any(), d = near ? P[n].distanceTo(goal) : Math.abs(P[n].distanceTo(a.p) - 30); if (d < s) { s = d; pick = n; } } send(a, pick, 'search'); }
  function tell(a) { const q = a.prey; // one of them has you: the rest come too, some of them round the other side
    if (clock - coop < 2.5) return; coop = clock; if (q === me) snd.warn?.(); if (!q.field) return; for (const b of list) { if (b === a || b.out > 0 || b.mode === 'chase') continue; const from = q.field[net.find(b.p)]; if (from > 26) continue; b.prey = q; if (b.n % 2) { let n = net.find(q.p); for (let s = 0; s < 6; s++) { let m = n, k = -1e9; for (const o of net.ways(n)) { const c = net.points[o], w = (c.x - q.p.x) * q.v.x + (c.y - q.p.y) * q.v.y + (c.z - q.p.z) * q.v.z + Math.random(); if (w > k) { k = w; m = o; } } n = m; } send(b, n, 'look'); } else send(b, net.find(q.last), 'look'); }
  }
  // You have stayed in one small spot too long: the two nearest know where, and take the shortest way, until you move on.
  function early(now) { const long = tight(pl.p) ? 8 : 12; if (!now && clock > warned && state() === 'hidden' && stays(me, long - 3)) { warned = clock + 8; hint('Move on soon, or they work out where you are.', 2.5); } }
  const told = l => { hint(`Too long in one spot. ${l.map(a => a.name).join(' and ')} ${l.length > 1 ? 'are' : 'is'} coming straight for you!`, 2.5); snd.warn?.(); };
  function tip(q) {
    const now = fair(q) && stays(q, tight(q.p) ? 8 : 12); if (q === me && fair(q)) early(now); if (now === q.tipped) return; q.tipped = now;
    if (!now) { for (const a of list) if (a.hound && a.prey === q) { a.hound = false; if (a.mode !== 'chase') { a.spots = 3; send(a, net.find(q.p), 'look'); } } return; }
    const news = !list.some(a => a.sees && a.prey === q), busy = a => a.prey !== q && (a.hound || a.mode === 'chase') ? 1e4 : 0, near = list.filter(a => a.out <= 0).sort((a, b) => q.field[net.find(a.p)] + busy(a) - q.field[net.find(b.p)] - busy(b)).slice(0, 2); for (const a of near) { a.prey = q; a.hound = true; a.pause = 0; } if (news && q === me && near.length) told(near);
  }
  function spies(a, q) { const chest = tmp.copy(q.p); chest.y += 1.1; eye.copy(a.p); eye.y += 1.55; const d = eye.distanceTo(chest); if (hid(q)) return d < 1.25 ? d : 0; if (d >= 38) return 0; dir.copy(chest).sub(eye).divideScalar(d || 1); return (d < 4.5 || dir.dot(a.look) > .35) && clear(eye, chest) ? Math.max(d, .01) : 0; }
  function sight(a, dt) {
    if (a.out > 0) { a.sees = false; return; } let q = null, s = 1e9; for (const o of prey) { if (!fair(o)) continue; const d = spies(a, o), k = d - (o === a.prey && a.mode === 'chase' ? 14 : 0); if (d && k < s) { s = k; q = o; } } // whoever they are after already, before anybody a little nearer
    const see = !!q; if (see && q !== a.prey) { a.prey = q; a.hound = false; } q = a.prey; if (!fair(q)) { a.sees = false; return; } eye.copy(a.p); eye.y += 1.55; dir.copy(q.p).setY(q.p.y + 1.1).sub(eye); const d = dir.length(); dir.divideScalar(d || 1);
    const still = q.v.length() < 1.2, rate = (d < 7 ? 5 : d < 16 ? 2.2 : 1.1) * (still ? .5 : 1) * (a.mode === 'chase' ? 3 : 1); a.wary = clamp((a.wary || 0) + (see ? rate : -.7) * dt, 0, 1); const was = a.sees; a.sees = see && a.wary >= 1;
    if (a.sees) { q.last.copy(q.p); q.known = clock; a.lost = 0; if (a.mode !== 'chase') { a.mode = 'chase'; if (!was && q === me) spotted(a); } tell(a); }
    else if (see && a.mode === 'search' && a.wary > .3) { a.turn = .5; a.look.lerp(dir, .3).normalize(); }
    else if (!see && a.mode === 'search') for (const o of prey) if (fair(o) && !hid(o) && o.v.length() > 15 && o.p.distanceTo(a.p) < 20 && Math.random() < .5) { a.prey = o; send(a, net.find(o.p), 'look'); break; } // a jet pack at full power is loud
  }
  function spotted(a) { if (clock - gap > 6) { gap = clock; hint(`${a.name} has seen you!`, 1.6); snd.alarm?.(); } }
  function think(a) {
    if (a.out > 0) return a.want.set(0, 0, 0); if (!fair(a.prey)) { a.prey = some(); a.sees = a.hound = false; a.spots = 3; search(a); } const q = a.prey, yours = q.field; let sure = false, speed = 0, to = null; const burst = (clock + a.n * 1.9) % 7 < 2;
    const stuck = stood(a, clock, a.pause > 0);
    const snap = () => { const n = net.find(a.p); if (!foot && open(W, a.p, net.points[n])) a.p.lerp(net.points[n], .5); else a.p.copy(foot && a.mode !== 'chase' && a.goal.distanceTo(a.p) < 9 ? a.goal : net.points[n]); a.wayT = 0; if (a.mode === 'search') search(a); };
    if (a.mode === 'chase') {
      speed = burst ? 18.5 : 14.2; const fresh = clock - q.known < 1.3 && !hid(q); if (!a.sees) { a.lost += .14; if (a.lost > 1.3 || hid(q)) { send(a, net.find(q.last), 'look'); a.spots = 3; } }
      const t = fresh ? goal.copy(q.p).addScaledVector(q.v, .12) : goal.copy(q.last); if (net.can(a.p, t)) to = t; else if (fresh && net.can(a.p, q.p)) to = goal.copy(q.p); else if (yours) to = net.next(a.p, yours, goal);
    }
    const hound = a.hound && a.mode !== 'chase'; if (hound) { a.mode = 'look'; a.dest = net.find(q.p); speed = burst ? 18.5 : 14.2; to = net.can(a.p, q.p) ? goal.copy(q.p) : net.next(a.p, yours, goal); }
    else if (a.mode !== 'chase') {
      speed = a.mode === 'look' ? 11.5 : 7.4; const P = net.points[a.dest];
      if (a.pause > 0) speed = 0; else if (a.p.distanceTo(P) < 2.4) { if (a.mode === 'look' && (a.spots = (a.spots ?? 3) - 1) > 0) { let n = a.dest; for (let s = 0; s < 5; s++) { const w = net.ways(n); n = w[Math.random() * w.length | 0]; } send(a, n, 'look'); a.pause = .5; } else { a.spots = 3; search(a); a.pause = .9 + Math.random() * .9; } speed = 0; }
      to = net.next(a.p, a.way, goal, 4);
    }
    // Stood still too long: a new way around whatever stopped them, and they keep to it.
    const end = a.mode === 'chase' ? net.find(clock - q.known < 1.3 && !hid(q) ? q.p : q.last) : a.dest; if (stuck) { if (!replan(a, net, end, clock)) snap(); } else if (a.route && (a.mode === 'chase' ? to && net.can(a.p, to) && a.sees || yours && yours[a.routeEnd] > 5 : a.routeEnd !== end)) drop(a);
    { const g = a.route && speed && along(a, net, clock, foot); if (g) { to = goal.copy(g); sure = true; } }
    if (to && speed) { a.want.subVectors(to, a.p); const l = a.want.length(); if (l > .01) a.want.multiplyScalar(Math.min(speed, l * 6) / l); } else a.want.set(0, 0, 0);
    if (foot) { if (to) aim(a, to, clock, sure || (hound || a.mode === 'chase') && net.can(a.p, to)); a.speed = to ? speed * (speed > 12 ? .66 : .72) : 0; a.wall = net.points[net.find(a.p)].n; return; }
    for (const b of list) if (b !== a) { dir.subVectors(a.p, b.p); const l = dir.length(); if (l < 1.8 && l > .01) a.want.addScaledVector(dir, 2.5 / l); }
  }
  function fly(a, dt) {
    if (a.hold) { // they have a friend of yours, or you: close behind them for a while
      const { q, f } = a.hold; a.mode = 'hold'; a.sees = a.hound = false; a.v.set(0, 0, 0); tmp.set(q.p.x - Math.sin(f) * .58, q.p.y, q.p.z - Math.cos(f) * .58); a.p.lerp(tmp, 1 - Math.exp(-dt * 12)); a.look.set(Math.sin(f), 0, Math.cos(f)); a.out = Math.max(0, a.out - dt); if (a.out <= 0 || !q.caught) { a.hold = null; a.out = 0; a.speed = 0; a.prey = some(); const n = net.find(a.p); a.p.copy(net.points[n]); a.goal.copy(a.p); a.way2 = 'run'; drop(a); a.spots = 3; a.wary = 0; let far = n; for (let k = 0, s = 0; k < 12; k++) { const o = net.any(), d = net.points[o].distanceTo(a.p); if (d > s && d < 60) { s = d; far = o; } } send(a, far, 'search'); } return; /* and then a long way off, so that somebody can get to them */
    }
    if (foot) { if (a.out > 0) a.speed = 0; step(a, W, dt, free); alleys.keep(a.p, a.v); } else {
    a.v.lerp(a.want, 1 - Math.exp(-dt * 5)); tmp.copy(a.p).addScaledVector(a.v, dt); if (free(tmp)) a.p.copy(tmp); else for (const k of ['x', 'y', 'z']) { tmp.copy(a.p); tmp[k] += a.v[k] * dt; if (free(tmp)) a.p[k] = tmp[k]; else a.v[k] = 0; } alleys.keep(a.p, a.v); const low = W.floor(a.p.x, a.p.z, a.p.y + .4) + .25; if (a.p.y < low) { a.p.y = low; a.v.y = Math.max(0, a.v.y); }
    }
    a.pause = Math.max(0, (a.pause || 0) - dt); a.out = Math.max(0, a.out - dt); a.turn = Math.max(0, (a.turn || 0) - dt);
    if (a.sees) dir.copy(a.prey.p).sub(a.p).normalize(); else if (a.v.length() > 2) dir.copy(a.v).normalize(); else dir.set(Math.sin(a.jet.face + Math.sin(clock * 2.1 + a.n) * 1.6), -.1, Math.cos(a.jet.face + Math.sin(clock * 2.1 + a.n) * 1.6)); if (a.turn <= 0) a.look.lerp(dir, 1 - Math.exp(-dt * 5)).normalize();
  }
  function grab(a, dt) {
    if (a.prey !== me || me.caught || safe > 0 || a.out > 0 || a.mode !== 'chase' || !a.sees || focus.prompt) { a.touch = 0; return; } const d = a.p.distanceTo(pl.p); if (d > GRAB) { a.touch = 0; return; }
    const ok = focus.offer(1, () => {
      if (!on) return; slips++; safe = 1.7; fuel = Math.min(1, fuel + .45); dry = false; dir.copy(pl.p).sub(a.p).setY(0); if (dir.lengthSq() < .01) dir.set(Math.sin(pl.yaw), 0, Math.cos(pl.yaw)); dir.normalize(); const s = Math.random() < .5 ? -1 : 1; let w = null;
      for (const [f, r] of [[1, 0], [.7, s * .7], [.7, -s * .7], [0, s], [0, -s], [-1, 0]]) { const x = dir.x * f + dir.z * r, z = dir.z * f - dir.x * r; tmp.copy(pl.p); tmp.x += x * 4; tmp.z += z * 4; if (!w || open(W, pl.p, tmp)) { w = [x, z]; if (open(W, pl.p, tmp)) break; } }
      focus.shove(w[0], w[1], pl.fly ? 25 : 15, .32); shake(a, pl.p); if (card && !card.host) card.send({ t: 'slip', a: a.n }); hint(slips > 1 ? `Slipped away again! That makes ${slips}.` : 'Slipped away! Break their line of sight, then hide.', 2);
    }, { save: 'Slip away!', done: 'Slipped!', badge: 'Dodge', real: Math.max(.6, 1.25 - slips * .12), skip: ['fly'], lose() { if (on) caught(a); } });
    if (!ok && d < 2 && (a.touch = (a.touch || 0) + dt) > .5) caught(a);
  }
  const shake = (a, p) => { for (const b of list) if (!b.hold && b.p.distanceTo(p) < 6) { b.out = b === a ? 2.4 : 1.5; b.touch = 0; } };
  function caught(a) { if (card) { me.caught = true; me.k = 0; me.since = clock; hold(a, Math.floor(clock)); card.send({ t: 'nab', who: me.seat, a: a.n, f: film.face }); return; } const s = Math.floor(clock), c = Math.floor(s / 10) * 2; finish(); if (s > best) store.set('manhunt', best = s); if (c) reward(c); snd.hit?.(.6); hold(a, s); hint(`${a.name} got you after ${s} seconds.${c ? ` +${c} credits.` : ''} Your best: ${best >= TIME ? 'all the way' : best + ' s'}.`, 6); }
  function finish() { on = false; focus.even = false; hud.hidden = true; bye = 3; for (const l of lights) l.visible = false; alleys.show(false); focus.drop(); }
  // They have you. Near the ground they bring you down on your knees, high up they lock their arms round you from behind. The others come to look.
  const HELD = 3.2, head = new V(), view = new V();
  function hold(a, s) {
    dir.copy(pl.p).sub(a.p).setY(0); if (dir.lengthSq() < .01) dir.set(-Math.sin(pl.yaw), 0, -Math.cos(pl.yaw)); dir.normalize(); const floor = W.floor(pl.p.x, pl.p.z, pl.p.y + .5), low = !!card || pl.p.y - floor < 7, at = pl.p.clone(); if (low) at.y = floor; const o = film = { a, t: 0, at, from: a.p.clone(), dir: dir.clone(), low, face: Math.atan2(dir.x, dir.z), eye: null, waits: false }; pl.v.set(0, 0, 0); bye = HELD + 1.4; focus.wake(); focus.glide(.5); snd.boom?.(.5); hud.hidden = false; hud.textContent = `CAUGHT  \u00b7  ${a.name}  \u00b7  ${s} s`;
    const mid = view.copy(at).setY(at.y + 1.1).clone(); let far = 0; for (const w of [.55, -.55, 1, -1, .15, 1.5, -1.5, 2.2, -2.2, 3.1]) { const x = Math.sin(o.face + w), z = Math.cos(o.face + w); let d = .4; for (; d < 3.7; d += .2) { const X = mid.x + x * d, Z = mid.z + z * d, Y = mid.y + d * .12; if (W.solid(X, Y, Z) || W.solid(X, Y + .3, Z)) break; } if (d > far + .5) { far = d; o.eye = mid.clone().add(tmp.set(x * (d - .35), d * .1, z * (d - .35))); } } if (!films() || far < 1.5) o.eye = null;
    let n = 0; for (const b of list) if (!card && b !== a && n < 2 && b.p.distanceTo(at) < 30) { const s = n++ ? -1 : 1; b.look0 = at.clone().add(tmp.set(dir.z * s * 1.9 - dir.x * 1.3, 0, -dir.x * s * 1.9 - dir.z * 1.3)); if (W.solid(b.look0.x, b.look0.y + 1, b.look0.z)) b.look0 = null; } else b.look0 = null;
  }
  const secs = v => `${Math.floor(v / 60)}:${String(Math.floor(v % 60)).padStart(2, '0')}`;
  // A game with friends. Word from one of them to the host: they slipped away, were caught, hide, or went indoors.
  function claim(seat, w) {
    const q = by(seat), a = list[w.a | 0]; if (!on || !card?.host || !q || q === me || clock < 0) return; if (w.t === 'hid') q.hid = !!w.on; if (w.t === 'door' && !q.caught) heard(q); if (q.caught || !a || a.p.distanceTo(q.p) > 16) return;
    if (w.t === 'slip') shake(a, q.p); else if (w.t === 'nab') card.send({ t: 'nab', who: seat, a: a.n, f: +w.f || 0 });
  }
  function heard(q) { q.last.copy(q.p); q.known = clock; for (const b of list) if (!b.hold) { b.prey = q; send(b, net.find(q.p), 'look'); } }
  // And from the host to everybody.
  function hear(w) {
    if (!on || !card) return; if (w.t === 'time') return over(!!w.won); const q = by(w.who | 0); if (!q) return;
    if (w.t === 'nab') { const a = list[w.a | 0]; q.caught = true; q.k = 0; q.since = clock; if (card.host && a) { a.out = HELD; a.hold = { q, f: +w.f || 0 }; } if (q !== me) { snd.hit?.(.4); hint(`${a?.name || 'One of them'} has caught ${q.name}.${me.caught ? '' : ' Stand beside them to free them.'}`, 4); } }
    else if (w.t === 'free') { const from = by(w.by | 0); q.caught = false; q.k = 0; moved(q); q.tipped = false; snd.chime?.(); if (q === me) { film = null; safe = 3; fuel = 1; dry = false; hint(`${from?.name || 'A friend'} has freed you. Run!`, 3); } else hint(from === me ? `You have freed ${q.name}!` : `${q.name} is free again.`, 2.5); }
  }
  function over(win) {
    const was = me.caught, full = pay(list.length, TIME), c = win ? was ? Math.round(full / 2) : full : Math.floor(clock / 10) * 2; film = null; me.caught = false; finish(); won = win; card = null; if (c) reward(c);
    hint((win ? was ? 'Time! They had you, but not all of you. That counts.' : 'Time! They could not hold all of you.' : `All of you are caught, after ${Math.floor(clock)} seconds.`) + (c ? ` +${c} credits.` : ''), 7);
  }
  // Who is beside somebody who is caught. Everybody counts along for the sign over them, and the host has the last word.
  function free4(dt) {
    for (const q of prey) { if (q !== me) q.gone = card.seats[q.seat].out || card.seats[q.seat].slot < 0; if (!q.caught || q.gone || clock - q.since < HELD) continue; const b = prey.find(o => fair(o) && o.p.distanceTo(q.p) < FREE); q.k = clamp(q.k + (b ? dt : -dt) / UNTIE, 0, 1); if (q.k >= 1 && card.host) card.send({ t: 'free', who: q.seat, by: b.seat }); }
    if (!on || !card.host) return; const l = prey.filter(q => !q.gone); if (clock >= TIME) card.send({ t: 'time', won: true }); else if (l.every(q => q.caught && clock - q.since > HELD + .6)) card.send({ t: 'time', won: false });
  }
  // The hunters, as the host sends them. 24 bytes each: what they do, whom they are after, where, how fast, where they look, how wary.
  function pack(n, count) {
    if (!on || !card?.host) return null; const b = new DataView(new ArrayBuffer(10 + list.length * SIZE)), s8 = v => clamp(Math.round(v * 127), -127, 127); b.setUint8(0, 5); b.setUint8(2, n & 255); b.setUint8(3, list.length); b.setFloat32(4, clock); b.setUint16(8, count);
    list.forEach((a, i) => { const at = 10 + i * SIZE; b.setUint8(at, MODES.indexOf(a.mode) | (a.sees ? 4 : 0) | (a.hound ? 8 : 0) | (a.out > 0 ? 16 : 0)); b.setUint8(at + 1, a.prey?.seat ?? 0); ['x', 'y', 'z'].forEach((c, k) => { b.setFloat32(at + 2 + k * 4, a.p[c]); b.setInt16(at + 14 + k * 2, clamp(Math.round(a.v[c] * 100), -32767, 32767)); b.setInt8(at + 20 + k, s8(a.look[c])); }); b.setUint8(at + 23, Math.round(clamp(a.wary || 0, 0, 1) * 255)); }); return b.buffer;
  }
  function unpack(b) {
    if (!on || !card || card.host || b.byteLength < 10) return; const n = b.getUint8(3), count = b.getUint16(8), c = b.getFloat32(4); if (n !== list.length || b.byteLength !== 10 + n * SIZE || !Number.isFinite(c) || seq >= 0 && (count - seq & 65535) > 32768) return; seq = count; if (Math.abs(c - clock) > .35) clock = c;
    const fresh = []; list.forEach((a, i) => {
      const at = 10 + i * SIZE, q = [0, 1, 2].map(k => b.getFloat32(at + 2 + k * 4)); if (!q.every(v => Number.isFinite(v) && Math.abs(v) < 20000)) return; const f = b.getUint8(at), was = a.mode === 'chase' && a.prey === me, hound = a.hound && a.prey === me;
      a.mode = MODES[f & 3]; a.sees = !!(f & 4); a.hound = !!(f & 8); a.out = f & 16 ? .3 : 0; a.prey = by(b.getUint8(at + 1)) || a.prey; a.wary = b.getUint8(at + 23) / 255; a.net = { at: performance.now() / 1000, q, v: [0, 1, 2].map(k => b.getInt16(at + 14 + k * 2) / 100), look: [0, 1, 2].map(k => b.getInt8(at + 20 + k) / 127) };
      if (a.prey === me && clock > 0 && fair(me)) { if (a.mode === 'chase' && !was) spotted(a); if (a.hound && !hound) fresh.push(a); }
    }); const tip = list.some(a => a.hound && a.prey === me); if (fresh.length && !me.tipped) told(fresh); me.tipped = tip;
  }
  function follow(a, dt) { const c = a.net; if (!c) return; const k = Math.min(.3, performance.now() / 1000 - c.at); a.v.set(...c.v); tmp.set(...c.q).addScaledVector(a.v, k); if (tmp.distanceTo(a.p) > 14) a.p.copy(tmp); else a.p.addScaledVector(a.v, dt).lerp(tmp, 1 - Math.exp(-dt * 10)); a.look.lerp(dir.set(...c.look), 1 - Math.exp(-dt * 9)); if (a.look.lengthSq() < .01) a.look.set(0, 0, 1); a.look.normalize(); if (foot) guess(a, W, dt, net.points[net.find(a.p)].n); }
  const closest = () => others().filter(fair).sort((a, b) => a.p.distanceTo(pl.p) - b.p.distanceTo(pl.p))[0];
  let aid = null; const threat = () => aid = net.sweep(list.map(a => net.find(a.p)), aid || undefined);
  const api = {
    // Your best way if you stand still too long: where none of them can be before you.
    help() { return !on || focus.cloaked || me.caught ? null : { net, key: 'hide', name: 'GO HERE', say: 'The arrows show the best way to get away from them.', pick: () => { const n = net.escape(pl.p, threat(), dir, 14); return n === net.find(pl.p) ? -1 : n; }, ok: n => threat()[n] > 4, shun: { has: n => aid[n] < 4 } }; },
    // The way the nearest of them takes to you while you stay in one spot too long.
    trail() { if (!on || !me.tipped || me.caught || clock < 0) return null; const a = list.filter(a => a.hound && a.prey === me && a.out <= 0).sort((a, b) => a.p.distanceTo(pl.p) - b.p.distanceTo(pl.p))[0]; return a ? { net, key: 'trail', live: true, now: true, from: a.p, pick: () => net.find(pl.p) } : null; },
    get active() { return on; }, get held() { return film; }, get film() { return !!film?.eye; },
    get card() { return on ? card : null; }, get prey() { return prey; }, me, claim, hear, pack, unpack,
    // For the signs over your friends (js/party.js): who is caught, and who can free you.
    down(slot) { const q = on && card && prey.find(q => q !== me && card.seats[q.seat].slot === slot); return q && q.caught && !q.gone ? { k: q.k, near: fair(me) && q.p.distanceTo(pl.p) < FREE } : null; },
    fallen() { if (!on || !card || !film?.waits) return null; const q = closest(); return { by: q ? card.seats[q.seat].slot : null, far: q ? q.p.distanceTo(pl.p) : 1e9, near: !!q && q.p.distanceTo(pl.p) < FREE, k: me.k }; },
    // While they have you, in real time. You are free to go once it is over.
    tick(real) {
      const o = film; if (!o) return; o.t += real; const k = 1 - Math.exp(-real * 11); pl.v.set(0, 0, 0); pl.p.lerp(o.at, k); pl.face = o.face; pl.tilt = pl.roll = 0; if (o.low && o.t > .25) { if (pl.fly) pl.fly = false; pl.ground = true; }
      if (o.waits) return; if (!o.eye) { const w = o.face; pl.yaw += Math.atan2(Math.sin(w - pl.yaw), Math.cos(w - pl.yaw)) * k * .5; pl.pitch += ((o.low ? .25 : .1) - pl.pitch) * k * .5; } if (!o.thud && o.low && o.t > .5) { o.thud = true; snd.hit?.(.7); snd.boom?.(.35); } if (o.t > HELD && card) { if (o.eye) { pl.yaw = o.face + Math.PI; pl.pitch = -.1; } o.eye = null; o.waits = true; } /* until a friend comes */ else if (o.t > HELD) { film = null; hud.hidden = true; bye = Math.min(bye, 2); pl.yaw = o.face + Math.PI; pl.pitch = 0; }
    },
    // Your body meanwhile, into the pose q. Returns how far it tips.
    pose(q) { const o = film; if (!o) return 0; for (let i = 0; i < 20; i++) q[i] = 0; if (o.low) { q[1] = .2; q[4] = -.2; return kneel(q, o.t); } const s = Math.sin(o.t * 13) * .16 * Math.exp(-o.t * .7); q[0] = .35 + s; q[1] = .12; q[2] = -1.5; q[3] = .35 - s; q[4] = -.12; q[5] = -1.5; q[6] = -.35 + s * 2; q[7] = .7; q[8] = -.05 - s * 2; q[9] = .8; q[11] = .12; q[13] = s * .8; q[16] = .3; q[17] = s; return 0; },
    // Feet, or knees, on the ground.
    sink: p => film?.low ? rest(p, 0, 0) : 0,
    frame(cam) { const o = film, calm = soft(), u = clamp(o.t / HELD, 0, 1); head.copy(o.at).setY(o.at.y + (o.low ? lerp(1.35, .95, clamp(o.t / .6, 0, 1)) : 1.05)); view.copy(o.a.p).setY(o.a.p.y + 1.35); head.lerp(view, .42); cam.position.copy(o.eye); if (!calm) cam.position.lerp(head, .14 * u); cam.up.set(0, 1, 0); cam.lookAt(head); const fov = 56 + (cam.aspect < .8 ? 16 : 0); if (Math.abs(cam.fov - fov) > .05) { cam.fov = fov; cam.updateProjectionMatrix(); } }, get list() { return list; }, get clock() { return clock; }, get state() { return on ? state() : ''; }, get seen() { return on && seen && fair(me); }, get slips() { return slips; }, get fuel() { return fuel; }, get foot() { return on && foot; }, get length() { return TIME; }, set clock(v) { clock = v; },
    // What the focus button does: race away while they are on you, camouflage while they are not.
    get kind() { return !on || me.caught || clock < -HEAD + .5 ? null : state() === 'hidden' ? 'sloth' : 'slow'; },
    // On the map: only the ones who are after you. For the rest you need your eyes, or the visor.
    dots: visor => on ? list.filter(a => visor || a.hound || a.mode === 'chase').map(a => ({ p: a.p, col: a.hound || a.mode === 'chase' ? '#ff3a1a' : '#ffc46a' })) : [],
    speed(run, dt) { if (foot) return 11 * (focus.mode === 'slow' ? 1.25 : 1); const go = run && !dry; fuel = clamp(fuel + (go ? -dt / 3.4 : dt / 5.5), 0, 1); if (fuel <= 0) dry = true; else if (fuel > .35) dry = false; return (go ? 20.5 : 11.5) * (focus.mode === 'slow' ? 1.25 : 1); },
    stop() { film = null; me.caught = false; card = null; if (on) { finish(); bye = 0; for (const a of all) { a.jet.hide(); a.jet.scan(false); } } },
    launch(world, count = 4 + (Math.random() * 3 | 0), walk = false, friends = null) {
      card = friends; prey = [me]; if (card) { pl.p.set(...card.at[card.me]); card.seats.forEach((s, i) => { const b = i !== card.me && s.slot >= 0 && card.who(i); if (b) prey.push(quarry(i, s.name, b)); }); count = Math.min(6, 3 + card.seats.filter(s => s.slot >= 0).length); } focus.even = !!card; me.seat = card ? card.me : 0; hidden = false; door = 0; seq = -1;
      for (const q of prey) { q.known = -99; q.field = null; q.at = -1; q.tipped = q.caught = false; q.k = 0; q.last.copy(q.p); moved(q); } W = world; dress(); alleys.ready(W); foot = walk; net = foot ? alleys.foot : alleys; aid = null; on = true; clock = -HEAD; fuel = 1; dry = false; safe = slips = bye = 0; coop = gap = -99; film = null; won = seen = false; warned = 0; hud.hidden = false; list = all.slice(0, count); const names = card ? NAMES.map((_, i) => NAMES[(i * 3 + card.n) % NAMES.length]) : [...NAMES].sort(() => Math.random() - .5), P = net.points, field = net.sweep(net.find(pl.p));
      me.field = field; me.at = net.find(pl.p); for (const a of all) { a.prey = prey[a.n % prey.length]; a.hold = a.net = null; a.mode = 'search'; a.way = null; a.way2 = 'run'; drop(a); a.jet.hide(); a.jet.scan(false); }
      list.forEach((a, i) => { a.name = names[i]; a.v.set(0, 0, 0); a.want.set(0, 0, 0); a.out = a.pause = a.turn = a.wary = a.lost = a.touch = a.held = 0; a.sees = a.hound = false; a.think = i * .03; a.spots = 3; let n = net.any(); for (let k = 0; k < 300; k++) { const m = net.any(); if (field[m] > 15 && field[m] < 26 && P[m].y < 34 && (!foot || P[m].stand)) { n = m; break; } } a.p.copy(P[n]); a.was.copy(a.p); a.goal.copy(a.p); a.speed = 0; a.jet.face = Math.random() * 6; a.look.set(Math.sin(a.jet.face), 0, Math.cos(a.jet.face)); search(a); });
      return count;
    },
    // dt: how much time passes for them. real: for you. indoors: rooms do not count as hiding places.
    update(dt, real, indoors) {
      if (card && !card.host && focus.cloaked !== hidden) card.send({ t: 'hid', on: hidden = focus.cloaked });
      const before = clock; clock += dt; safe = Math.max(0, safe - real); if (clock < 0) { hud.textContent = `MANHUNT  /  hide!  ${Math.ceil(-clock)}`; return; } if (before < 0) { hint(`${list.length} ${foot ? 'runners' : 'flyers'} are coming. Do not be found.`, 3); snd.alarm?.(); }
      if (card) { free4(dt); if (!on) return 'end'; } else if (clock >= TIME) { const c = pay(list.length, TIME); finish(); won = true; store.set('manhunt', best = TIME); reward(c); hint(`Time! ${list.length} ${foot ? 'runners' : 'flyers'} and not one of them could hold you. +${c} credits.`, 7); return 'end'; }
      const guest = card && !card.host; for (const q of prey) { if (!fair(q) || guest && q !== me) continue; const n = net.find(q.p); if (n !== q.at || !q.field) { q.field = net.sweep(n, q.field || undefined); q.at = n; } linger(q, real); if (guest) early(me.tipped); } if (!guest) for (const q of prey) if (q.field) tip(q);
      if (indoors && fair(me) && door < clock) { door = clock + 8; hint('No hiding indoors! They heard the door.', 3); if (guest) card.send({ t: 'door' }); else heard(me); } if (indoors && !guest) { me.last.copy(pl.p); me.known = clock; }
      for (const a of list) { if (guest) { follow(a, dt); grab(a, real); continue; } if (!a.hold && (a.think -= dt) <= 0) { a.think = .14; sight(a, .14); think(a); if (!on) return; } fly(a, dt); grab(a, real); if (!on) return; } seen = list.some(a => a.sees && a.prey === me);
      const s = state(), bar = Math.round(fuel * 5); if (film && !film.waits) return; const free = card ? `  \u00b7  ${prey.filter(fair).length} of ${prey.filter(q => !q.gone).length} free` : ''; hud.textContent = `MANHUNT  \u00b7  ${secs(Math.max(0, TIME - clock))}${free}  \u00b7  ${me.caught ? 'you are caught' : s === 'seen' ? 'THEY SEE YOU' : me.tipped ? 'THEY KNOW WHERE YOU ARE' : focus.cloaked ? 'camouflaged' : s === 'chased' ? 'they are after you' : list.some(a => a.wary > .3 && a.prey === me) ? 'someone is looking...' : 'hidden'}  \u00b7  ${list.length} ${foot ? 'runners, on foot' : `flyers  \u00b7  boost ${'\u25ae'.repeat(bar)}${'\u25af'.repeat(5 - bar)}`}`;
    },
    // eyes: you look through the visor, which sees them through walls.
    draw(dt, t, eyes, soft) {
      if (!on && bye <= 0) return; if (!on && (bye -= dt) <= 0) { for (const a of all) { a.jet.hide(); a.jet.scan(false); } return; } alleys.show(on, pl.p);
      for (const a of list) {
        if (film && !film.waits) { // whoever has you, and two who come to look
          const { jet } = a, o = film; if (a === o.a || !card && a.look0) { const mine = a === o.a, to = mine ? tmp.copy(o.at).addScaledVector(o.dir, o.low ? -.58 : -.42) : tmp.copy(a.look0), far = a.p.distanceTo(to); a.v.copy(to).sub(a.p); a.p.lerp(to, 1 - Math.exp(-dt * (mine ? 15 : 4))); if (o.low && !mine) a.p.y = Math.max(a.p.y, W.floor(a.p.x, a.p.z, a.p.y + .5)); const w = mine ? o.face : Math.atan2(o.at.x - a.p.x, o.at.z - a.p.z); jet.face += Math.atan2(Math.sin(w - jet.face), Math.cos(w - jet.face)) * Math.min(1, dt * 14); jet.tilt += ((far > 2 ? .6 : 0) - jet.tilt) * Math.min(1, dt * 8); const q = jet.goal; for (let i = 0; i < 20; i++) q[i] = 0;
            if (mine && o.low) presses(q, o.t); else if (mine) { q[0] = q[3] = -1.25; q[1] = -.1; q[4] = .1; q[2] = q[5] = -1.15; q[6] = -.3; q[7] = .6; q[8] = .1; q[9] = .8; q[11] = .12; q[20] = q[21] = 1; } else if (far > 1.5) flyPose(q, a.v.length() * 4, t + a.n); else { q[0] = -.45; q[1] = .5; q[2] = -1.9; q[3] = a.n % 2 ? -.45 : -2.75; q[4] = -.5; q[5] = a.n % 2 ? -1.9 : -.3 + Math.sin(t * 7) * .2; q[6] = -.12; q[8] = .12; q[7] = q[9] = .08; }
            jet.show(dt, scene, null, 0, 0); if (o.low && far < 1.5) jet.group.position.y += rest(jet.pose, 0, 0); jet.scan(false); continue; }
        }
        const { jet } = a; if (!on) { a.v.set(0, bye < 2 && !film ? 14 : 0, 0); a.p.addScaledVector(a.v, dt); } const sp = a.v.length(), flat = Math.hypot(a.v.x, a.v.z), to = Math.atan2(on ? a.look.x : pl.p.x - a.p.x, on ? a.look.z : pl.p.z - a.p.z), turn = Math.atan2(Math.sin(to - jet.face), Math.cos(to - jet.face)); jet.face += turn * Math.min(1, dt * 7);
        const runs = foot && on; jet.tilt += ((runs ? 0 : clamp(flat / 24, 0, 1) * 1.1) - jet.tilt) * Math.min(1, dt * 5); if (runs) onFoot(a, jet.goal, t + a.n); else flyPose(jet.goal, sp, t + a.n); if (a.mode === 'chase' && on && a.p.distanceTo(a.prey.p) < 9) { jet.goal[0] = jet.goal[3] = -2.2; jet.goal[2] = jet.goal[5] = -.2; } const holds = on && a.mode === 'hold'; a.grip = holds ? (a.grip || 0) + dt : 0; if (holds) { jet.goal.fill(0); presses(jet.goal, a.grip); } else if (a.out > 0) { jet.goal[0] = jet.goal[3] = -.6; jet.goal[1] = .9; jet.goal[4] = -.9; jet.goal[11] = .35; } if (!on) { jet.goal[3] = won ? -.6 : -2.75; jet.goal[4] = -.35 + Math.sin(t * 8 + a.n) * .3; }
        jet.show(dt, scene, null, 0, clamp(-turn, -.5, .5)); if (holds) jet.group.position.y += rest(jet.pose, 0, 0); jet.scan(eyes, a.hound || a.mode === 'chase' ? RED : AMBER);
        if (on) { tmp.copy(a.p).y += 1.5; const c = a.out > 0 ? DIM : a.hound || a.mode === 'chase' ? RED : AMBER; const l = lights[a.n]; l.position.copy(tmp).addScaledVector(a.look, .35); l.quaternion.setFromUnitVectors(dir.set(0, 0, 1), eye.copy(a.look).normalize()); l.visible = true; l.children[0].material.uniforms.c.value.copy(c).multiplyScalar((soft ? .35 : .7) * (clock < 0 ? .5 : 1)); l.children[1].material.color.copy(c).multiplyScalar(soft ? 1.2 : 2.2); }
      }
      for (let i = on ? list.length : 0; i < 6; i++) lights[i].visible = false;
    }
  };
  return api;
}
