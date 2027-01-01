// Thrown at a wall you stick to it for a moment, and slammed into the ground you lie flat in the crater: they do, and so do you. Whoever still has a
// dash left may not take it lying down: they push off the wall or the ground and shoot straight back at whoever did it. A revenge rebound.
import * as THREE from 'three';
import { clamp, lerp } from './core.js';
import { key, btn } from './binds.js';
import { pose } from './kata.js';
import { rest as touchdown } from './fall.js';
import { nameOf } from './riposte.js';
import { might } from './mettle.js';

// Where somebody hit a wall: a star of cracks that stays a while.
const CRACK = `uniform float k,seed;varying vec2 q;float h(float n){return fract(sin(n*77.3+seed)*4931.7);}
 void main(){float r=length(q),w=atan(q.y,q.x)/6.2832+.5,a=0.;for(int i=0;i<2;i++){float n=i==0?11.:17.,c=w*n+.35*sin(r*9.+seed+float(i)*2.),j=floor(c),l=.45+.55*h(j+float(i)*20.),d=abs(fract(c)-.5-.3*(h(j+5.)-.5))*r*6.2832/n;a=max(a,smoothstep(.02*(1.2-r),.004,d)*step(r,l)*step(.05,r));}
 for(int i=1;i<4;i++){float R=float(i)*.2+.05*sin(w*31.+float(i)*4.+seed);a=max(a,smoothstep(.014,.003,abs(r-R))*step(.45,h(floor(w*11.)+float(i)*9.))*.8);}a=max(a,(1.-smoothstep(.06,.3,r+.05*sin(w*44.+seed)))*.6);gl_FragColor=vec4(.035,.035,.045,a*k*.9);}`;

const V = THREE.Vector3, flat = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
// How likely each of them is to come back, when their dash is ready. Fighters go by their health, see `odds`.
const WHO = { stalker: .3, blade: .26, soldier: .4, captain: .34, shield: .14, rifle: .1, outlaw: .18, skitter: .1, hybrid: .3 };
const HARDER = [.8, 1, 1.25], AGAIN = 7, GAP = 2.5, WALL = 1.6; // on Normal, Hard and Brutal. Seconds until the same one can again, and between any two. How much likelier it is off a wall
const YOU = .3, LIT = .2, HURT = .12, OFFWALL = .22; // you: always, more at full power, more when badly hurt, more off a wall
const FLUNG = 11.5, FLOORED = 19, STUCK = [.42, .5], LIE = .95, MINE = .62, SPEED = 27, TELL = .2; // how hard a push has to be to throw you, and to lay you flat. Seconds: on the wall and sliding down it, in the crater, both of them for you. Their dash
// In the Pit everybody is thrown further and lies down sooner. LAND: how likely a throw ends flat on the boards, YOURS: the same for you, HEAVY: big fighters, down on the boards or, close enough to it, into the cage, HEAVYAGAIN: seconds until the same one can again
const LAND = .5, YOURS = .45, HEAVY = .4, REACH = 4.5, HEAVYAGAIN = 6;
const WALLED = pose({ aL: -.35, sL: 1.5, eL: -.55, aR: -.2, sR: -1.35, eR: -.75, tL: -.3, kL: .55, tR: .1, kR: .35, oL: .3, oR: -.34, lean: -.06, nod: .3, look: .35, bob: 0, turn: 0, fL: .4, fR: .5, gL: .1, gR: .15, shout: .7 });
const SPREAD = pose({ aL: -.12, sL: 1.35, eL: -.3, aR: -.05, sR: -1.15, eR: -.55, tL: -.22, kL: .42, tR: -.04, kR: .12, oL: .3, oR: -.36, lean: 0, nod: -.1, look: .4, bob: 0, turn: 0, fL: .3, fR: .3, gL: .1, gR: .1, shout: .5 });
const CROUCH = pose({ aL: .4, sL: .4, eL: -1.2, aR: .5, sR: -.4, eR: -1.4, tL: -1.3, kL: 1.9, tR: -.7, kR: 1.7, lean: .55, nod: -.4, bob: -.34, turn: 0, gL: 1, gR: 1 });
const RUSH = pose({ aL: .55, sL: .35, eL: -.9, aR: -1.7, sR: -.05, eR: -.1, tL: -.5, kL: 1.1, tR: .45, kR: .5, lean: .35, nod: -.55, bob: 0, turn: .45, fL: .6, fR: .7, gL: 1, gR: 1, shout: .5 });

export function createRebound({ me, pl, live, foes, world, plan, grade, off, aim, focus, snd, soft, near3, hint, say, freeze, burst, pop, ring, bang, dent, shake, hurt, slip, clearShot, busy, lunge, wish, add, crash, calmly = () => false, pit = () => false, cheer = () => { } }) {
  const tmp = new V(), d = new V(); let gap = 0, told = 0, taught = 0, fling = null; // fling: you have just been thrown. { push, t, a, back }

  const plane = new THREE.PlaneGeometry(2, 2), marks = Array.from({ length: 6 }, () => { const u = { k: { value: 0 }, seed: { value: 0 } }, m = new THREE.Mesh(plane, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, vertexShader: 'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: CRACK })); m.visible = false; add(m); return { m, u, t: 0 }; }); let markN = 0;
  // p: on the wall, n: away from it.
  function cracks(p, n, size) { if (pit()) { burst(tmp.copy(p).addScaledVector(n, .15), 22, '#ffd08a', 8, 5, .8); snd.notes?.([[310, 290, 0, .35], [467, 440, .01, .3], [742, 700, .02, .22]], 'triangle', .07); cheer(2); return; } // the cage rings, it does not crack
    const c = marks[markN++ % marks.length]; c.t = 9; c.u.seed.value = Math.random() * 9; c.m.scale.setScalar(size); c.m.position.copy(p).addScaledVector(n, .03); c.m.lookAt(d.copy(c.m.position).add(n)); burst(tmp.copy(p).addScaledVector(n, .15), 18, '#c9c2b4', 7, 4, 1.3); }

  /* ---- them ---- */
  const free = a => { a.hitBy = 0; for (const b of foes) if (b.hitBy === a) b.hitBy = 0; };
  const odds = a => (a.man ? lerp(.12, .34, clamp((a.who.hp - 100) / 700, 0, 1)) : WHO[a.kind] || 0) * HARDER[grade()] * (a.lit > 0 ? 1.6 : 1) * (a.hp < a.d.hp * .4 ? 1.3 : 1);
  const can = (a, k) => gap <= 0 && !(a.dashT > 0) && !plan().quiet && !(a.prey?.hp > 0) && !(a.guard > 0) && !busy() && !focus.prompt && me.hp > 0 && a.p.distanceTo(pl.p) < 32 && clearShot(a) && Math.random() < odds(a) * k;
  function begin(a, k, more) { a.splat = { k, t: 0, ...more }; a.st = 'hurt'; a.t = 0; a.stay = 9; a.move = ''; a.mark = a.rip = a.psi = a.dodge = null; a.air = a.thrown = false; a.float = a.spin = 0; a.v.set(0, 0, 0); free(a); }
  // Too heavy to be thrown. In the Pit only the colossus is, and whatever goes on four legs.
  const heavy = a => a.big && !(pit() && (a.man || a.d.walks && a.kind !== 'colossus'));
  // They hit a wall. n: away from it. True: it is looked after here.
  function wall(a, n, blast = false) {
    if (heavy(a) || a.d.fixed || a.splat || (!blast && a.hp <= 0) || a.st !== 'fly') return false; n = n.clone().setY(0).normalize(); const at = a.p.clone().addScaledVector(n, -a.r).setY(a.p.y + a.h * .55); if (!blast && can(a, WALL)) { bang(at, n.clone()); spring(a); return true; } cracks(at, n, 1.15 + a.r * .5);
    begin(a, 'wall', { n, in: Math.max(0, a.r - .2) }); a.p.addScaledVector(n, -a.splat.in); a.face = Math.atan2(n.x, n.z); a.open = Math.max(a.open || 0, STUCK[0] + STUCK[1]); crash.front(tmp.copy(at).addScaledVector(n, .2), n, 1.6 + a.r, '#ffe2a0', .4); crash.dust(at, 8, { speed: 3, d: n, size: .8 + a.r * .4 }); crash.punch(n.clone().multiplyScalar(-1), .12); pop(tmp.copy(at).addScaledVector(n, .4), 1.3, '#ffe2a0', .24); snd.hit?.(.8); snd.boom?.(.5); shake(.14); freeze(.04, .16); say('Wall splat'); return true;
  }
  // They come down on the ground at this speed. True: they stay flat, or are already on their way back.
  function ground(a, v) {
    if (heavy(a) || a.d.fixed || a.splat || a.hp <= 0) return false; if (can(a, 1)) { spring(a); return true; } if (v > -12.5 && !(pit() && (a.big || Math.random() < LAND))) return false;
    crash.land(a.p, a.big ? 2 : 1.3); begin(a, 'flat', {}); a.open = Math.max(a.open || 0, LIE); if (v > -18) { dent(a.p, 1.3); burst(a.p, 12, '#c9c2b4', 7, 4, 1.1); snd.boom?.(.45); } shake(.12); if (pit()) cheer(2); say('Ground splat'); return true;
  }
  // A heavy blow on one of the big fighters of the Pit, who otherwise only takes a step back. dir: the way it pushes. True: off their feet.
  function topple(a, way, dir) {
    if (!a.big || heavy(a) || a.splat || a.air || a.heavyT > 0 || a.hp <= 0 || a.nova || a.rise || a.beam || a.grab) return false; const W = world(); let near = false; if (way !== 'down') for (let l = a.r; l < REACH + a.r && !near; l += .4) near = W.solid(a.p.x + dir.x * l, a.p.y + 1, a.p.z + dir.z * l);
    if (Math.random() > (near || way === 'down' ? HEAVY * 1.8 : HEAVY)) return false; a.heavyT = HEAVYAGAIN; a.st = 'fly'; a.t = 0; a.move = ''; a.air = a.thrown = true; a.float = 0; a.v.copy(dir).multiplyScalar(near ? 14 : 7).setY(near ? 3.5 : 4.5); if (a.ring) { a.ring.life = 0; a.ring = null; } return true;
  }
  // Thrown about or beaten for long enough, they are up again early and come straight at you, and light blows do not stop them. The stronger, the more often.
  function revenge(a) {
    if (!(a.sore > 0) || a.splat || !(a.st === 'down' && a.t > .3 || a.st === 'chase') || gap > 0 || a.dashT > 0 || plan().quiet || a.prey?.hp > 0 || a.hp <= 0 || a.d.fixed || a.beam || a.nova || a.rise || a.grab || a.dodge || heavy(a) || busy() || focus.prompt || me.hp <= 0 || a.p.distanceTo(pl.p) > 28 || !clearShot(a)) return false;
    const s = a.sore; a.sore = 0; if (Math.random() >= Math.min(.9, (.05 + .5 * might(a)) * s * HARDER[grade()])) return false; spring(a, true); return true;
  }
  let vowed = 0; function spring(a, rage) {
    begin(a, 'dash', { asked: false, rage }); a.st = 'strike'; a.done = false; a.dashT = rage ? AGAIN - 3 * might(a) : AGAIN; if (rage) { a.tough = 1.7; a.wary = 1.4; } a.open = a.stagger = a.missT = 0; gap = GAP; if (me.chase?.a === a) me.chase = null; tmp.copy(a.p).setY(a.p.y + a.h * .5); ring(a.p, .3, a.r + (rage ? 3.2 : 2.4), .35, rage ? '#ff5a3c' : '#ff9a5c', false); burst(tmp, rage ? 18 : 12, rage ? '#ff9a6c' : '#ffc79a', 6, 5); snd.warn?.(); say(rage ? 'Revenge charge' : `${nameOf(a)} rebounds`);
    if (rage) { if (vowed++ < 2) hint(near3(`${nameOf(a)} has had enough and charges at you! Light blows do not stop it. Dash.`, `${nameOf(a)} has had enough and charges at you! Light blows do not stop it. ${key('dash')} to slip it.`, `${nameOf(a)} has had enough and charges at you! Light blows do not stop it. ${btn('dash')} to slip it.`), 4); } else if (told++ < 2) hint(near3('Some push off and dash straight back at you. Hit them on the way, or Dash.', `Some push off and dash straight back at you. Hit them on the way, or ${key('dash')} to slip it.`, `Some push off and dash straight back at you. Hit them on the way, or ${btn('dash')} to slip it.`), 4);
  }
  function done(a, st, stay = .4) { const s = a.splat, W = world(); a.splat = null; if (s?.in) a.p.addScaledVector(s.n, s.in + .02); a.st = st; a.t = 0; a.stay = stay; a.move = ''; a.v.set(0, 0, 0); if (!a.swat) a.air = a.p.y > W.floor(a.p.x, a.p.z, a.p.y + .5) + .3; }
  // One of them, while it lasts. False: they are on their own again.
  function run(a, dt) {
    const s = a.splat; if (!s) return false; const W = world(); s.t += dt; if (s.k === 'dash' ? a.st !== 'strike' : a.st !== 'hurt') { if (s.in) a.p.addScaledVector(s.n, s.in + .02); a.splat = null; return false; } // somebody hit them out of it
    if (a.hp <= 0 && (s.k === 'dash' || s.t > .3)) { done(a, 'hurt', 0); a.air = false; return false; } a.v.set(0, 0, 0); a.air = false; a.t = 0; const f = W.floor(a.p.x, a.p.z, a.p.y + .5);
    if (s.k === 'flat') { a.p.y = a.swat ? Math.max(f, a.p.y) : f; if (s.t > LIE) { done(a, a.swat ? 'chase' : 'down'); a.cd = Math.max(a.cd, .5); } return true; }
    if (s.k === 'wall') {
      if (s.t > STUCK[0]) { const u = (s.t - STUCK[0]) / STUCK[1], v = 1 + 4 * u; a.p.y = Math.max(f, a.p.y - v * dt); if (Math.random() < dt * 24) burst(tmp.copy(a.p).setY(a.p.y + a.h * .7), 1, '#c9c2b4', 1.2, 2); if (u >= 1 || a.p.y <= f + .01) { const n = s.n, low = a.p.y <= f + .3; done(a, low ? 'hurt' : a.swat ? 'chase' : 'fly', .5); if (!low && !a.swat) { a.air = true; a.v.copy(n).multiplyScalar(2.2); } else a.cd = Math.max(a.cd, .5); } } return true;
    }
    // Straight back at you.
    d.copy(pl.p).sub(a.p); d.y += a.swat ? 0 : .1; const l = d.length() || 1, left = l - a.r - 1.1; a.face = Math.atan2(d.x, d.z); if (s.t < TELL) return true; if (s.t > 1.3 || busy()) { done(a, 'chase'); a.cd = .6; return true; }
    if (!s.asked && left / SPEED < .32) { s.asked = true; a.asked = false; slip(a, Math.max(.3, left / SPEED) + .06); if (a.st !== 'strike') { a.splat = null; return true; } }
    if (left <= .15) { d.setY(0).normalize(); const strong = a.d.hard || a.kind === 'soldier' || a.kind === 'captain'; if (hurt((strong ? 13 : 9) * (s.rage ? 1.5 : 1), a.p, s.rage ? 16 : 13)) { pop(tmp.copy(pl.p).setY(pl.p.y + 1.2), 1.1, '#ffd9b0', .22); snd.hit?.(.8); freeze(.05, .14); } done(a, 'chase'); a.cd = .9; a.v.copy(d).multiplyScalar(-3); return true; }
    const go = Math.min(left, SPEED * dt), n = Math.ceil(go / .4); d.divideScalar(l); for (let i = 0; i < n; i++) { a.p.addScaledVector(d, go / n); const x = a.p.x, z = a.p.z; W.push(a.p, a.r, a.h); a.p.y = Math.max(a.p.y, W.floor(a.p.x, a.p.z, a.p.y + .5)); if (Math.hypot(a.p.x - x, a.p.z - z) > .3) { done(a, 'hurt', .5); a.open = .5; return true; } } if (Math.random() < dt * 40) burst(tmp.copy(a.p).setY(a.p.y + a.h * .5), 1, '#ffc79a', 1, 2, .8); return true;
  }
  // How they look meanwhile, for those with arms and legs. Returns the tilt and the height of the whole body.
  function shows(q, a) {
    const s = a.splat, P = s.k === 'wall' ? WALLED : s.k === 'flat' ? SPREAD : s.t < TELL ? CROUCH : RUSH; for (let i = 0; i < 26; i++) q[i] = P[i]; q[24] = 1; const j = soft() ? 0 : Math.sin(s.t * 60) * .05 * Math.exp(-s.t * 7);
    if (s.k === 'wall') { const u = flat((s.t - STUCK[0]) / STUCK[1]); q[0] -= u * .2; q[1] -= u * .7; q[4] += u * .7; q[7] += u * .5; q[9] += u * .5; q[11] += u * .2 + j; q[16] += .2 * u; return { tilt: -.05, up: 0, flat: false }; }
    if (s.k === 'flat') { q[1] += j; q[4] -= j; return { tilt: -1.5, up: .3 * Math.sin(clamp(s.t / .26, 0, 1) * Math.PI), flat: true }; } return { tilt: s.t < TELL ? 0 : .75, up: 0, flat: false };
  }

  /* ---- you ---- */
  // calmly: you missed somebody behind you and your view stays where it is. Then nothing turns you round but you yourself.
  const chance = more => !calmly() && Math.random() < YOU + (me.lit > 0 ? LIT : 0) + (me.hp < 35 ? HURT : 0) + more;
  function ready(a) { if (!a || !foes.includes(a) || !live(a) || a.hp <= 0 || a.beam || me.cool.dash > 0 || me.hp <= 0 || me.tower || me.charge || busy() || focus.prompt || a.p.distanceTo(pl.p) > 32 || !clearShot(a)) return false; d.copy(a.p).sub(pl.p).setY(0).normalize(); return !(wish.lengthSq() > .02 && wish.dot(d) / wish.length() < -.3); } // steer away and you stay where you are
  function back(a) {
    me.splat = fling = null; me.stun = me.knockT = me.reelT = 0; lunge(a); aim.tight(); me.safe = Math.max(me.safe, .5); me.key = 'P'; me.buf = .3; ring(pl.p, .3, 3.2, .35, '#7fe8ff', false); burst(tmp.copy(pl.p).setY(pl.p.y + 1), 14, '#dffaff', 6, 5); snd.whoosh?.(true); say('Revenge rebound'); if (taught++ < 2) hint('You push off and go straight back at them. Steer away if you do not want to.', 3.5); return true;
  }
  // You have been hit this hard, from there.
  function thrown(push, from) {
    if (push < FLUNG || me.hp <= 0) return; let a = null, s = 9; for (const b of foes) { const l = live(b) ? b.p.distanceTo(from) - b.r : 9; if (l < Math.min(s, 3)) { s = l; a = b; } } a ||= aim.at; fling = { push, t: 0, a, back: chance(0), floor: push >= FLOORED || pit() && Math.random() < YOURS, long: .23 }; if (pit()) { me.knockT = Math.max(me.knockT, .32); fling.long = .33; } const h = off(), W = world();
    if (push >= 15 && h > 1.5 && h < 14 && Math.random() < .6 && W.floor(pl.p.x, pl.p.z, pl.p.y + .3) > -.8) { me.splat = { k: 'drop', t: 0 }; fling.back = false; }
  }
  // A charged blast carries you much further than a fist: off your feet and back for `long` seconds, and into whatever wall is on the way.
  function blasted(long) { if (!fling || !(me.knockT > 0) || me.splat) return; me.knockT = long; fling.long = long + .02; fling.back = false; me.stun = Math.max(me.stun, long); me.safe = Math.max(me.safe, long + .15); if (!pl.fly && off() < .6) { pl.v.y = Math.max(pl.v.y, 3); pl.ground = false; } }
  function flatten() { me.splat = { k: 'flat', t: 0, a: fling?.a, back: chance(0) }; me.reelT = me.knockT = 0; dent(pl.p.clone(), 1.9); burst(pl.p, 16, '#c9c2b4', 8, 5, 1.2); ring(pl.p, .4, 3.2, .4, '#ffd9a0', false); snd.boom?.(.6); shake(.2); say('Ground splat'); tell(); }
  const tell = () => { if (taught < 2 && me.cool.dash <= 0) hint(near3('Tap Dash to push off and go straight back at them.', `${key('dash')} pushes you off, straight back at them.`, `${btn('dash')} pushes you off, straight back at them.`), 2.5); };
  // Called from the walk. True: this decides where you go.
  function drive(dt, v) {
    const s = me.splat, hold = pl.fly ? 0 : 15 * dt; if (s) { if (s.k === 'drop') { v.x = me.knock.x * .45; v.z = me.knock.z * .45; v.y = -27; } else { v.set(0, s.k === 'wall' ? hold - (s.t > .3 ? 2.4 : 0) : pl.fly ? -4 : v.y, 0); } return true; }
    if (!(me.knockT > 0) || !fling) return false; const l = Math.hypot(me.knock.x, me.knock.z); if (l < FLUNG) return false; d.set(me.knock.x / l, 0, me.knock.z / l); const W = world(), x = pl.p.x + d.x * .66, z = pl.p.z + d.z * .66; if (!W.solid(x, pl.p.y + 1, z) || !W.solid(x, pl.p.y + 1.5, z)) return false;
    me.splat = { k: 'wall', t: 0, n: d.clone().negate(), a: fling.a, back: chance(OFFWALL) }; me.knockT = me.reelT = 0; pl.face = Math.atan2(-d.x, -d.z); { let l = .3; while (l < .8 && !W.solid(pl.p.x + d.x * l, pl.p.y + 1, pl.p.z + d.z * l)) l += .02; cracks(pl.p.clone().addScaledVector(d, l - .02).setY(pl.p.y + 1), me.splat.n, 1.3); } me.hp = Math.max(1, me.hp - 4); snd.hit?.(.9); snd.boom?.(.6); shake(.25); crash.front(pl.p.clone().addScaledVector(d, .2).setY(pl.p.y + 1), me.splat.n, 1.8, '#ffe2a0', .4); crash.dust(pl.p, 8, { speed: 3, size: 1 }); say('Wall splat'); tell(); v.set(0, hold, 0); return true;
  }
  function tick(dt) {
    gap -= dt; for (const a of foes) { if (a.dashT > 0) a.dashT -= dt; if (a.heavyT > 0) a.heavyT -= dt; } const s = me.splat; if (busy()) { me.splat = fling = null; return; }
    if (s) { s.t += dt; me.stun = Math.max(me.stun, .06); me.safe = Math.max(me.safe, .12); me.buf = 0; if (s.k === 'drop') { if (off() < .25) flatten(); else if (s.t > 1) me.splat = null; } else { if (s.back && s.t > .24) { s.back = false; if (ready(s.a)) return back(s.a); } if (s.t > MINE) { me.splat = null; me.stun = 0; me.safe = Math.max(me.safe, .3); } } fling = null; return; }
    if (!fling) return; fling.t += dt; if (fling.back && fling.t > .16) { fling.back = false; if (ready(fling.a)) return back(fling.a); } if (fling.t > fling.long) { const f = fling; if (f.floor && off() < .6 && !pl.fly) flatten(); fling = null; }
  }
  // How you look. False: nothing to do with this.
  function stance(q) {
    const s = me.splat; if (!s) return false; me.flip = me.rise = 0; const home = s.k === 'drop' ? 0 : flat((s.t - MINE + .16) / .16), P = s.k === 'wall' ? WALLED : SPREAD, j = soft() ? 0 : Math.sin(s.t * 60) * .06 * Math.exp(-s.t * 7); for (let i = 0; i < 26; i++) q[i] = lerp(P[i], q[i], home); q[11] += j;
    if (s.k === 'wall') { pl.face = Math.atan2(s.n.x, s.n.z); me.flip = -.06 * (1 - home); } else { const u = s.k === 'drop' ? flat(s.t / .2) : 1 - home; me.flip = -1.5 * u; if (s.k === 'flat') me.rise = touchdown(q, me.flip, 0) + .22 * Math.sin(clamp(s.t / .24, 0, 1) * Math.PI); } return true;
  }
  return {
    wall, ground, topple, run, revenge, shows, spring, thrown, blasted, drive, tick, stance, get fling() { return fling; }, set gap(v) { gap = v; }, draw(dt) { for (const c of marks) { c.m.visible = (c.t -= dt) > 0; if (c.m.visible) c.u.k.value = Math.min(1, c.t / 2); } },
    // Dash while you are stuck: off you go, if you have one. True: that is what the key was for.
    kick() { const s = me.splat; if (!s) return false; const a = s.a && live(s.a) ? s.a : aim.at; if (s.k !== 'drop' && s.t > .1 && ready(a)) back(a); return true; },
    // Seconds until one of them is back at you.
    due: a => a.splat?.k === 'dash' ? Math.max(0, TELL - a.splat.t) + Math.max(0, a.p.distanceTo(pl.p) - a.r - 1.1) / SPEED : 9,
    clear() { me.splat = fling = null; gap = 0; for (const a of foes) a.splat = null; }
  };
}
