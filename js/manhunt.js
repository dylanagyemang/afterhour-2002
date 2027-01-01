// Manhunt in the Warren. Four to six flyers come through the alleys to find you, and you have to last until the time is up. They search in their
// own way: a cone of light shows where each of them looks, what they see they tell the others, and when they lose you they start again from
// where you were last. Out of sight you can stand still and let time race past you, camouflaged. When they are close you can do the opposite and
// be the fast one. A hand on your shoulder still leaves you one chance to press a key and slip away. With `foot` nobody flies: js/afoot.js.
import * as THREE from 'three';
import { clamp, lerp, rng } from './core.js';
import { Jet, flyPose } from './jets.js';
import { open } from './flyer.js';
import { dressed, figure } from './people.js';
import { aim, pose as onFoot, step } from './afoot.js';
import { along, drop, replan, stood } from './route.js';
import { linger, moved, stays } from './camp.js';
import { kneel, presses } from './slipaway.js';
import { rest } from './fall.js';

const V = THREE.Vector3, HEAD = 12, TIME = 150, GRAB = 3.1, NAMES = ['Vex', 'Cinder', 'Halo', 'Rook', 'Slate', 'Onyx', 'Wren', 'Jinx', 'Moth', 'Flint'], RED = new THREE.Color('#ff4a2a'), AMBER = new THREE.Color('#ffc46a'), DIM = new THREE.Color('#8fa8b8');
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
  let net = alleys, foot = false, list = [], on = false, clock = 0, W = null, fuel = 1, dry = false, safe = 0, slips = 0, last = new V(), known = -99, bye = 0, dressedUp = false, won = false, film = null, yours = null, yoursAt = -1, best = +store.get('manhunt', 0) || 0, seen = false, gap = 0, coop = 0, tipped = false, warned = 0; const you = { p: pl.p };
  const state = () => list.some(a => a.sees) ? 'seen' : list.some(a => a.mode === 'chase') ? 'chased' : 'hidden';
  function dress() { if (dressedUp) return; dressedUp = true; all.forEach((a, i) => { const d = dressed('street', rng(i * 71 + 23)); a.jet.wear(figure({ ...d, visor: true, ink: { ...d.ink, top: ['#1d2126', '#23202a', '#2a1c1c'][i % 3], bot: '#15171c', shoe: '#e8542c', trim: '#ff4a2a', glass: '#ff4a2a' } })); }); }
  const free = p => !W.solid(p.x, p.y + .3, p.z) && !W.solid(p.x, p.y + 1, p.z) && !W.solid(p.x, p.y + 1.7, p.z);
  function clear(a, b) { const l = a.distanceTo(b), n = Math.ceil(l / .7); for (let i = 1; i < n; i++) { const k = i / n; if (W.solid(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k)) return false; } return true; }
  function send(a, n, mode) { a.dest = n; a.way = net.sweep(n, a.way || undefined); a.mode = mode; a.wayT = 0; }
  // Somewhere to look next. Half of them have a feeling for where you are, the others go anywhere.
  function search(a) { let pick = net.any(), s = 1e9; const P = net.points, near = a.n % 2 === 0; goal.copy(pl.p); goal.x += (Math.random() - .5) * 44; goal.y += (Math.random() - .5) * 24; goal.z += (Math.random() - .5) * 44; for (let k = 0; k < (near ? 9 : 3); k++) { const n = net.any(), d = near ? P[n].distanceTo(goal) : Math.abs(P[n].distanceTo(a.p) - 30); if (d < s) { s = d; pick = n; } } send(a, pick, 'search'); }
  function tell(a) { // one of them has you: the rest come too, some of them round the other side
    if (clock - coop < 2.5) return; coop = clock; snd.warn?.(); if (!yours) return; for (const b of list) { if (b === a || b.out > 0 || b.mode === 'chase') continue; const from = yours[net.find(b.p)]; if (from > 26) continue; if (b.n % 2) { let n = net.find(pl.p); for (let s = 0; s < 6; s++) { let m = n, k = -1e9; for (const o of net.ways(n)) { const q = net.points[o], w = (q.x - pl.p.x) * pl.v.x + (q.y - pl.p.y) * pl.v.y + (q.z - pl.p.z) * pl.v.z + Math.random(); if (w > k) { k = w; m = o; } } n = m; } send(b, n, 'look'); } else send(b, net.find(last), 'look'); }
  }
  // You have stayed in one small spot too long: the two nearest know where, and take the shortest way, until you move on.
  function tip() {
    const long = tight(pl.p) ? 8 : 12, now = stays(you, long); if (!now && clock > warned && state() === 'hidden' && stays(you, long - 3)) { warned = clock + 8; hint('Move on soon, or they work out where you are.', 2.5); } if (now === tipped) return; tipped = now;
    if (!now) { for (const a of list) if (a.hound) { a.hound = false; if (a.mode !== 'chase') { a.spots = 3; send(a, net.find(pl.p), 'look'); } } return; }
    const news = !list.some(a => a.sees), near = [...list].sort((a, b) => yours[net.find(a.p)] - yours[net.find(b.p)]).slice(0, 2); for (const a of near) { a.hound = true; a.pause = 0; } if (news) hint(`Too long in one spot. ${near.map(a => a.name).join(' and ')} are coming straight for you!`, 2.5), snd.warn?.();
  }
  function sight(a, dt) {
    const chest = tmp.copy(pl.p); chest.y += 1.1; eye.copy(a.p); eye.y += 1.55; const d = eye.distanceTo(chest), hid = focus.cloaked; let see = false;
    if (hid) see = d < 1.25; else if (d < 38) { dir.copy(chest).sub(eye).divideScalar(d || 1); if ((d < 4.5 || dir.dot(a.look) > .35) && clear(eye, chest)) see = true; }
    const still = pl.v.length() < 1.2, rate = (d < 7 ? 5 : d < 16 ? 2.2 : 1.1) * (still ? .5 : 1) * (a.mode === 'chase' ? 3 : 1); a.wary = clamp((a.wary || 0) + (see ? rate : -.7) * dt, 0, 1); const was = a.sees; a.sees = see && a.wary >= 1;
    if (a.sees) { last.copy(pl.p); known = clock; a.lost = 0; if (a.mode !== 'chase') { a.mode = 'chase'; if (!was && clock - gap > 6) { gap = clock; hint(`${a.name} has seen you!`, 1.6); snd.alarm?.(); } } tell(a); }
    else if (see && a.mode === 'search' && a.wary > .3) { a.turn = .5; a.look.lerp(dir, .3).normalize(); }
    else if (!see && !hid && d < 20 && pl.v.length() > 15 && a.mode === 'search' && Math.random() < .5) send(a, net.find(pl.p), 'look'); // a jet pack at full power is loud
  }
  function think(a) {
    if (a.out > 0) return a.want.set(0, 0, 0); let sure = false, speed = 0, to = null; const burst = (clock + a.n * 1.9) % 7 < 2;
    const stuck = stood(a, clock, a.pause > 0);
    const snap = () => { const n = net.find(a.p); if (!foot && open(W, a.p, net.points[n])) a.p.lerp(net.points[n], .5); else a.p.copy(foot && a.mode !== 'chase' && a.goal.distanceTo(a.p) < 9 ? a.goal : net.points[n]); a.wayT = 0; if (a.mode === 'search') search(a); };
    if (a.mode === 'chase') {
      speed = burst ? 18.5 : 14.2; const fresh = clock - known < 1.3 && !focus.cloaked; if (!a.sees) { a.lost += .14; if (a.lost > 1.3 || focus.cloaked) { send(a, net.find(last), 'look'); a.spots = 3; } }
      const t = fresh ? goal.copy(pl.p).addScaledVector(pl.v, .12) : goal.copy(last); if (net.can(a.p, t)) to = t; else if (fresh && net.can(a.p, pl.p)) to = goal.copy(pl.p); else if (yours) to = net.next(a.p, yours, goal);
    }
    const hound = a.hound && a.mode !== 'chase'; if (hound) { a.mode = 'look'; a.dest = net.find(pl.p); speed = burst ? 18.5 : 14.2; to = net.can(a.p, pl.p) ? goal.copy(pl.p) : net.next(a.p, yours, goal); }
    else if (a.mode !== 'chase') {
      speed = a.mode === 'look' ? 11.5 : 7.4; const P = net.points[a.dest];
      if (a.pause > 0) speed = 0; else if (a.p.distanceTo(P) < 2.4) { if (a.mode === 'look' && (a.spots = (a.spots ?? 3) - 1) > 0) { let n = a.dest; for (let s = 0; s < 5; s++) { const w = net.ways(n); n = w[Math.random() * w.length | 0]; } send(a, n, 'look'); a.pause = .5; } else { a.spots = 3; search(a); a.pause = .9 + Math.random() * .9; } speed = 0; }
      to = net.next(a.p, a.way, goal, 4);
    }
    // Stood still too long: a new way around whatever stopped them, and they keep to it.
    const end = a.mode === 'chase' ? net.find(clock - known < 1.3 && !focus.cloaked ? pl.p : last) : a.dest; if (stuck) { if (!replan(a, net, end, clock)) snap(); } else if (a.route && (a.mode === 'chase' ? to && net.can(a.p, to) && a.sees || yours && yours[a.routeEnd] > 5 : a.routeEnd !== end)) drop(a);
    { const q = a.route && speed && along(a, net, clock, foot); if (q) { to = goal.copy(q); sure = true; } }
    if (to && speed) { a.want.subVectors(to, a.p); const l = a.want.length(); if (l > .01) a.want.multiplyScalar(Math.min(speed, l * 6) / l); } else a.want.set(0, 0, 0);
    if (foot) { if (to) aim(a, to, clock, sure || (hound || a.mode === 'chase') && net.can(a.p, to)); a.speed = to ? speed * (speed > 12 ? .66 : .72) : 0; a.wall = net.points[net.find(a.p)].n; return; }
    for (const b of list) if (b !== a) { dir.subVectors(a.p, b.p); const l = dir.length(); if (l < 1.8 && l > .01) a.want.addScaledVector(dir, 2.5 / l); }
  }
  function fly(a, dt) {
    if (foot) { if (a.out > 0) a.speed = 0; step(a, W, dt, free); alleys.keep(a.p, a.v); } else {
    a.v.lerp(a.want, 1 - Math.exp(-dt * 5)); tmp.copy(a.p).addScaledVector(a.v, dt); if (free(tmp)) a.p.copy(tmp); else for (const k of ['x', 'y', 'z']) { tmp.copy(a.p); tmp[k] += a.v[k] * dt; if (free(tmp)) a.p[k] = tmp[k]; else a.v[k] = 0; } alleys.keep(a.p, a.v); const low = W.floor(a.p.x, a.p.z, a.p.y + .4) + .25; if (a.p.y < low) { a.p.y = low; a.v.y = Math.max(0, a.v.y); }
    }
    a.pause = Math.max(0, (a.pause || 0) - dt); a.out = Math.max(0, a.out - dt); a.turn = Math.max(0, (a.turn || 0) - dt);
    if (a.sees) dir.copy(pl.p).sub(a.p).normalize(); else if (a.v.length() > 2) dir.copy(a.v).normalize(); else dir.set(Math.sin(a.jet.face + Math.sin(clock * 2.1 + a.n) * 1.6), -.1, Math.cos(a.jet.face + Math.sin(clock * 2.1 + a.n) * 1.6)); if (a.turn <= 0) a.look.lerp(dir, 1 - Math.exp(-dt * 5)).normalize();
  }
  function grab(a, dt) {
    if (safe > 0 || a.out > 0 || a.mode !== 'chase' || !a.sees || focus.prompt) { a.touch = 0; return; } const d = a.p.distanceTo(pl.p); if (d > GRAB) { a.touch = 0; return; }
    const ok = focus.offer(1, () => {
      if (!on) return; slips++; safe = 1.7; fuel = Math.min(1, fuel + .45); dry = false; dir.copy(pl.p).sub(a.p).setY(0); if (dir.lengthSq() < .01) dir.set(Math.sin(pl.yaw), 0, Math.cos(pl.yaw)); dir.normalize(); const s = Math.random() < .5 ? -1 : 1; let w = null;
      for (const [f, r] of [[1, 0], [.7, s * .7], [.7, -s * .7], [0, s], [0, -s], [-1, 0]]) { const x = dir.x * f + dir.z * r, z = dir.z * f - dir.x * r; tmp.copy(pl.p); tmp.x += x * 4; tmp.z += z * 4; if (!w || open(W, pl.p, tmp)) { w = [x, z]; if (open(W, pl.p, tmp)) break; } }
      focus.shove(w[0], w[1], pl.fly ? 25 : 15, .32); for (const b of list) if (b.p.distanceTo(pl.p) < 6) { b.out = b === a ? 2.4 : 1.5; b.touch = 0; } hint(slips > 1 ? `Slipped away again! That makes ${slips}.` : 'Slipped away! Break their line of sight, then hide.', 2);
    }, { save: 'Slip away!', done: 'Slipped!', badge: 'Dodge', real: Math.max(.6, 1.25 - slips * .12), skip: ['fly'], lose() { if (on) caught(a); } });
    if (!ok && d < 2 && (a.touch = (a.touch || 0) + dt) > .5) caught(a);
  }
  function caught(a) { const s = Math.floor(clock), c = Math.floor(s / 10) * 2; finish(); if (s > best) store.set('manhunt', best = s); if (c) reward(c); snd.hit?.(.6); hold(a, s); hint(`${a.name} got you after ${s} seconds.${c ? ` +${c} credits.` : ''} Your best: ${best >= TIME ? 'all the way' : best + ' s'}.`, 6); }
  function finish() { on = false; hud.hidden = true; bye = 3; for (const l of lights) l.visible = false; alleys.show(false); focus.drop(); }
  // They have you. Near the ground they bring you down on your knees, high up they lock their arms round you from behind. The others come to look.
  const HELD = 3.2, head = new V(), view = new V();
  function hold(a, s) {
    dir.copy(pl.p).sub(a.p).setY(0); if (dir.lengthSq() < .01) dir.set(-Math.sin(pl.yaw), 0, -Math.cos(pl.yaw)); dir.normalize(); const floor = W.floor(pl.p.x, pl.p.z, pl.p.y + .5), low = pl.p.y - floor < 7, at = pl.p.clone(); if (low) at.y = floor; const o = film = { a, t: 0, at, from: a.p.clone(), dir: dir.clone(), low, face: Math.atan2(dir.x, dir.z), eye: null }; pl.v.set(0, 0, 0); bye = HELD + 1.4; focus.wake(); focus.glide(.5); snd.boom?.(.5); hud.hidden = false; hud.textContent = `CAUGHT  \u00b7  ${a.name}  \u00b7  ${s} s`;
    const mid = view.copy(at).setY(at.y + 1.1).clone(); let far = 0; for (const w of [.55, -.55, 1, -1, .15, 1.5, -1.5, 2.2, -2.2, 3.1]) { const x = Math.sin(o.face + w), z = Math.cos(o.face + w); let d = .4; for (; d < 3.7; d += .2) { const X = mid.x + x * d, Z = mid.z + z * d, Y = mid.y + d * .12; if (W.solid(X, Y, Z) || W.solid(X, Y + .3, Z)) break; } if (d > far + .5) { far = d; o.eye = mid.clone().add(tmp.set(x * (d - .35), d * .1, z * (d - .35))); } } if (!films() || far < 1.5) o.eye = null;
    let n = 0; for (const b of list) if (b !== a && n < 2 && b.p.distanceTo(at) < 30) { const s = n++ ? -1 : 1; b.look0 = at.clone().add(tmp.set(dir.z * s * 1.9 - dir.x * 1.3, 0, -dir.x * s * 1.9 - dir.z * 1.3)); if (W.solid(b.look0.x, b.look0.y + 1, b.look0.z)) b.look0 = null; } else b.look0 = null;
  }
  const secs = v => `${Math.floor(v / 60)}:${String(Math.floor(v % 60)).padStart(2, '0')}`;
  let aid = null; const threat = () => aid = net.sweep(list.map(a => net.find(a.p)), aid || undefined);
  const api = {
    // Your best way if you stand still too long: where none of them can be before you.
    help() { return !on || focus.cloaked ? null : { net, key: 'hide', name: 'GO HERE', say: 'The arrows show the best way to get away from them.', pick: () => { const n = net.escape(pl.p, threat(), dir, 14); return n === net.find(pl.p) ? -1 : n; }, ok: n => threat()[n] > 4, shun: { has: n => aid[n] < 4 } }; },
    // The way the nearest of them takes to you while you stay in one spot too long.
    trail() { if (!on || !tipped || clock < 0 || !yours) return null; const a = list.filter(a => a.hound && a.out <= 0).sort((a, b) => a.p.distanceTo(pl.p) - b.p.distanceTo(pl.p))[0]; return a ? { net, key: 'trail', live: true, now: true, from: a.p, pick: () => net.find(pl.p) } : null; },
    get active() { return on; }, get held() { return film; }, get film() { return !!film?.eye; },
    // While they have you, in real time. You are free to go once it is over.
    tick(real) {
      const o = film; if (!o) return; o.t += real; const k = 1 - Math.exp(-real * 11); pl.v.set(0, 0, 0); pl.p.lerp(o.at, k); pl.face = o.face; pl.tilt = pl.roll = 0; if (o.low && o.t > .25) { if (pl.fly) pl.fly = false; pl.ground = true; }
      if (!o.eye) { const w = o.face; pl.yaw += Math.atan2(Math.sin(w - pl.yaw), Math.cos(w - pl.yaw)) * k * .5; pl.pitch += ((o.low ? .25 : .1) - pl.pitch) * k * .5; } if (!o.thud && o.low && o.t > .5) { o.thud = true; snd.hit?.(.7); snd.boom?.(.35); } if (o.t > HELD) { film = null; hud.hidden = true; bye = Math.min(bye, 2); pl.yaw = o.face + Math.PI; pl.pitch = 0; }
    },
    // Your body meanwhile, into the pose q. Returns how far it tips.
    pose(q) { const o = film; if (!o) return 0; for (let i = 0; i < 20; i++) q[i] = 0; if (o.low) { q[1] = .2; q[4] = -.2; return kneel(q, o.t); } const s = Math.sin(o.t * 13) * .16 * Math.exp(-o.t * .7); q[0] = .35 + s; q[1] = .12; q[2] = -1.5; q[3] = .35 - s; q[4] = -.12; q[5] = -1.5; q[6] = -.35 + s * 2; q[7] = .7; q[8] = -.05 - s * 2; q[9] = .8; q[11] = .12; q[13] = s * .8; q[16] = .3; q[17] = s; return 0; },
    // Feet, or knees, on the ground.
    sink: p => film?.low ? rest(p, 0, 0) : 0,
    frame(cam) { const o = film, calm = soft(), u = clamp(o.t / HELD, 0, 1); head.copy(o.at).setY(o.at.y + (o.low ? lerp(1.35, .95, clamp(o.t / .6, 0, 1)) : 1.05)); view.copy(o.a.p).setY(o.a.p.y + 1.35); head.lerp(view, .42); cam.position.copy(o.eye); if (!calm) cam.position.lerp(head, .14 * u); cam.up.set(0, 1, 0); cam.lookAt(head); const fov = 56 + (cam.aspect < .8 ? 16 : 0); if (Math.abs(cam.fov - fov) > .05) { cam.fov = fov; cam.updateProjectionMatrix(); } }, get list() { return list; }, get clock() { return clock; }, get state() { return on ? state() : ''; }, get seen() { return on && seen; }, get slips() { return slips; }, get fuel() { return fuel; }, get foot() { return on && foot; }, get length() { return TIME; }, set clock(v) { clock = v; },
    // What the focus button does: race away while they are on you, camouflage while they are not.
    get kind() { return !on || clock < -HEAD + .5 ? null : state() === 'hidden' ? 'sloth' : 'slow'; },
    // On the map: only the ones who are after you. For the rest you need your eyes, or the visor.
    dots: visor => on ? list.filter(a => visor || a.hound || a.mode === 'chase').map(a => ({ p: a.p, col: a.hound || a.mode === 'chase' ? '#ff3a1a' : '#ffc46a' })) : [],
    speed(run, dt) { if (foot) return 11 * (focus.mode === 'slow' ? 1.25 : 1); const go = run && !dry; fuel = clamp(fuel + (go ? -dt / 3.4 : dt / 5.5), 0, 1); if (fuel <= 0) dry = true; else if (fuel > .35) dry = false; return (go ? 20.5 : 11.5) * (focus.mode === 'slow' ? 1.25 : 1); },
    stop() { film = null; if (on) { finish(); bye = 0; for (const a of all) { a.jet.hide(); a.jet.scan(false); } } },
    launch(world, count = 4 + (Math.random() * 3 | 0), walk = false) {
      W = world; dress(); alleys.ready(W); foot = walk; net = foot ? alleys.foot : alleys; aid = null; on = true; clock = -HEAD; fuel = 1; dry = false; safe = slips = bye = 0; known = coop = gap = -99; film = null; won = seen = tipped = false; warned = 0; moved(you); hud.hidden = false; last.copy(pl.p); list = all.slice(0, count); const names = [...NAMES].sort(() => Math.random() - .5), P = net.points, field = net.sweep(net.find(pl.p));
      yours = field; yoursAt = net.find(pl.p); for (const a of all) { a.way = null; a.way2 = 'run'; drop(a); a.jet.hide(); a.jet.scan(false); }
      list.forEach((a, i) => { a.name = names[i]; a.v.set(0, 0, 0); a.want.set(0, 0, 0); a.out = a.pause = a.turn = a.wary = a.lost = a.touch = a.held = 0; a.sees = a.hound = false; a.think = i * .03; a.spots = 3; let n = net.any(); for (let k = 0; k < 300; k++) { const m = net.any(); if (field[m] > 15 && field[m] < 26 && P[m].y < 34 && (!foot || P[m].stand)) { n = m; break; } } a.p.copy(P[n]); a.was.copy(a.p); a.goal.copy(a.p); a.speed = 0; a.jet.face = Math.random() * 6; a.look.set(Math.sin(a.jet.face), 0, Math.cos(a.jet.face)); search(a); });
      return count;
    },
    // dt: how much time passes for them. real: for you. indoors: rooms do not count as hiding places.
    update(dt, real, indoors) {
      const before = clock; clock += dt; safe = Math.max(0, safe - real); if (clock < 0) { hud.textContent = `MANHUNT  /  hide!  ${Math.ceil(-clock)}`; return; } if (before < 0) { hint(`${list.length} ${foot ? 'runners' : 'flyers'} are coming. Do not be found.`, 3); snd.alarm?.(); }
      if (clock >= TIME) { const c = pay(list.length, TIME); finish(); won = true; store.set('manhunt', best = TIME); reward(c); hint(`Time! ${list.length} ${foot ? 'runners' : 'flyers'} and not one of them could hold you. +${c} credits.`, 7); return 'end'; }
      const n = net.find(pl.p); if (n !== yoursAt) { yours = net.sweep(n, yours); yoursAt = n; }
      linger(you, real); tip();
      if (indoors) { const a = list[0]; last.copy(pl.p); known = clock; if ((a.told || 0) < clock) { a.told = clock + 8; hint('No hiding indoors! They heard the door.', 3); for (const b of list) { send(b, n, 'look'); } } }
      for (const a of list) { if ((a.think -= dt) <= 0) { a.think = .14; sight(a, .14); think(a); if (!on) return; } fly(a, dt); grab(a, real); if (!on) return; } seen = list.some(a => a.sees);
      const s = state(), bar = Math.round(fuel * 5); hud.textContent = `MANHUNT  \u00b7  ${secs(TIME - clock)}  \u00b7  ${s === 'seen' ? 'THEY SEE YOU' : tipped ? 'THEY KNOW WHERE YOU ARE' : focus.cloaked ? 'camouflaged' : s === 'chased' ? 'they are after you' : list.some(a => a.wary > .3) ? 'someone is looking...' : 'hidden'}  \u00b7  ${list.length} ${foot ? 'runners, on foot' : `flyers  \u00b7  boost ${'\u25ae'.repeat(bar)}${'\u25af'.repeat(5 - bar)}`}`;
    },
    // eyes: you look through the visor, which sees them through walls.
    draw(dt, t, eyes, soft) {
      if (!on && bye <= 0) return; if (!on && (bye -= dt) <= 0) { for (const a of all) { a.jet.hide(); a.jet.scan(false); } return; } alleys.show(on, pl.p);
      for (const a of list) {
        if (film) { // whoever has you, and two who come to look
          const { jet } = a, o = film; if (a === o.a || a.look0) { const mine = a === o.a, to = mine ? tmp.copy(o.at).addScaledVector(o.dir, o.low ? -.58 : -.42) : tmp.copy(a.look0), far = a.p.distanceTo(to); a.v.copy(to).sub(a.p); a.p.lerp(to, 1 - Math.exp(-dt * (mine ? 15 : 4))); if (o.low && !mine) a.p.y = Math.max(a.p.y, W.floor(a.p.x, a.p.z, a.p.y + .5)); const w = mine ? o.face : Math.atan2(o.at.x - a.p.x, o.at.z - a.p.z); jet.face += Math.atan2(Math.sin(w - jet.face), Math.cos(w - jet.face)) * Math.min(1, dt * 14); jet.tilt += ((far > 2 ? .6 : 0) - jet.tilt) * Math.min(1, dt * 8); const q = jet.goal; for (let i = 0; i < 20; i++) q[i] = 0;
            if (mine && o.low) presses(q, o.t); else if (mine) { q[0] = q[3] = -1.25; q[1] = -.1; q[4] = .1; q[2] = q[5] = -1.15; q[6] = -.3; q[7] = .6; q[8] = .1; q[9] = .8; q[11] = .12; q[20] = q[21] = 1; } else if (far > 1.5) flyPose(q, a.v.length() * 4, t + a.n); else { q[0] = -.45; q[1] = .5; q[2] = -1.9; q[3] = a.n % 2 ? -.45 : -2.75; q[4] = -.5; q[5] = a.n % 2 ? -1.9 : -.3 + Math.sin(t * 7) * .2; q[6] = -.12; q[8] = .12; q[7] = q[9] = .08; }
            jet.show(dt, scene, null, 0, 0); if (o.low && far < 1.5) jet.group.position.y += rest(jet.pose, 0, 0); jet.scan(false); continue; }
        }
        const { jet } = a; if (!on) { a.v.set(0, bye < 2 && !film ? 14 : 0, 0); a.p.addScaledVector(a.v, dt); } const sp = a.v.length(), flat = Math.hypot(a.v.x, a.v.z), to = Math.atan2(on ? a.look.x : pl.p.x - a.p.x, on ? a.look.z : pl.p.z - a.p.z), turn = Math.atan2(Math.sin(to - jet.face), Math.cos(to - jet.face)); jet.face += turn * Math.min(1, dt * 7);
        const runs = foot && on; jet.tilt += ((runs ? 0 : clamp(flat / 24, 0, 1) * 1.1) - jet.tilt) * Math.min(1, dt * 5); if (runs) onFoot(a, jet.goal, t + a.n); else flyPose(jet.goal, sp, t + a.n); if (a.mode === 'chase' && on && a.p.distanceTo(pl.p) < 9) { jet.goal[0] = jet.goal[3] = -2.2; jet.goal[2] = jet.goal[5] = -.2; } if (a.out > 0) { jet.goal[0] = jet.goal[3] = -.6; jet.goal[1] = .9; jet.goal[4] = -.9; jet.goal[11] = .35; } if (!on) { jet.goal[3] = won ? -.6 : -2.75; jet.goal[4] = -.35 + Math.sin(t * 8 + a.n) * .3; }
        jet.show(dt, scene, null, 0, clamp(-turn, -.5, .5)); jet.scan(eyes, a.hound || a.mode === 'chase' ? RED : AMBER);
        if (on) { tmp.copy(a.p).y += 1.5; const c = a.out > 0 ? DIM : a.hound || a.mode === 'chase' ? RED : AMBER; const l = lights[a.n]; l.position.copy(tmp).addScaledVector(a.look, .35); l.quaternion.setFromUnitVectors(dir.set(0, 0, 1), eye.copy(a.look).normalize()); l.visible = true; l.children[0].material.uniforms.c.value.copy(c).multiplyScalar((soft ? .35 : .7) * (clock < 0 ? .5 : 1)); l.children[1].material.color.copy(c).multiplyScalar(soft ? 1.2 : 2.2); }
      }
      for (let i = on ? list.length : 0; i < 6; i++) lights[i].visible = false;
    }
  };
  return api;
}
