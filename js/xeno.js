// The xenoform fight, in 2602 only. When the planet broke open, something in its core hatched. Five waves of it land in Halo Plaza.
// Four punches make a chain and the last one sends them flying: away from you, up if you hold jump, down if you are off the
// ground. Dash through what they throw, and use the shockwave and the rubble when they crowd you.
import * as THREE from 'three';
import { GB, clamp, lerp, mat } from './core.js';
import { words } from './loot.js';

const V = THREE.Vector3, TAU = Math.PI * 2, SHELL = [.075, .06, .085], EDGE = [.2, .15, .21], HOT = [1, .16, .05], EMBER = [1, .42, .12], BONE = [.42, .36, .34];
export const NEST = { x: -32, z: 32, r: 24, out: 60 };
const WAVES = [{ skitter: 3 }, { skitter: 5 }, { skitter: 3, warden: 1 }, { skitter: 4, warden: 2 }, { skitter: 5, elder: 1 }], PAY = [20, 30, 40, 50, 60];
const KIND = { skitter: { hp: 46, r: .7, h: 1, speed: 7.4, size: 1 }, warden: { hp: 95, r: 1.05, h: 2.9, speed: 3.5, size: 1 }, elder: { hp: 230, r: 1.45, h: 3.9, speed: 3.9, size: 1.38 } };
// The chain: how long each punch takes, when it lands, what it does.
const CHAIN = [{ long: .27, at: .09, hurt: 8 }, { long: .27, at: .09, hurt: 8 }, { long: .31, at: .11, hurt: 10 }, { long: .46, at: .16, hurt: 16 }];
const COOL = { dash: .9, shock: 7, rubble: 5 };

/* ---------- what they look like: black glass over something hot ---------- */
const turned = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z);
const spike = (g, m, r, h, seg = 5, hot = .8) => { g.mtx(m); g.lathe([[r, 0], [r * .8, h * .45], [0, h]], seg, [SHELL, EDGE, [HOT[0] * hot + .1, HOT[1] * hot, HOT[2] * hot]], .12); g.home(); };
function skitterBody() {
  const g = new GB(); g.ball(0, .56, -.12, .44, 9, SHELL, .02, .62).ball(0, .56, .34, .27, 8, EDGE, .02, .7);
  for (let i = 0; i < 5; i++) spike(g, turned((i % 2 ? .1 : -.1) * (i > 0), .72, .16 - i * .16, -.55 - i * .1, 0, i % 2 ? -.3 : .3), .1, .5 - i * .05);
  for (const s of [-1, 1]) { g.mtx(turned(s * .15, .55, .5, .25, s * -.35)); g.box(0, 0, 0, .05, .17, .34, SHELL).box(0, -.01, .3, .03, .07, .16, BONE); g.home(); g.box(s * .1, .64, .56, .055, .035, .05, HOT, 2); g.box(s * .3, .5, -.12, .05, .06, .5, HOT, 1.3); }
  g.box(0, .63, .59, .04, .06, .04, EMBER, 2); return g.geo();
}
function skitterLegs(side) { // three of the six, so that the two sets can take turns
  const g = new GB(); for (const [s, a] of [[side, .75], [-side, 0], [side, -.8]]) { const M = turned(s * .28, .52, a * .42, 0, s * (Math.PI / 2 - a * .75)); g.mtx(M.clone().multiply(turned(0, 0, 0, -.62))); g.box(0, -.04, .28, .075, .08, .58, EDGE); g.mtx(M.clone().multiply(turned(0, .33, .44, 1.13))); g.box(0, -.035, .46, .055, .06, .94, SHELL).box(0, -.03, .1, .062, .02, .16, HOT, 1.1); g.home(); } return g.geo();
}
function wardenBody() {
  const g = new GB(); g.lathe([[.3, 1.05], [.36, 1.25], [.5, 1.72], [.68, 2.12], [.62, 2.42], [.26, 2.6], [0, 2.62]], 7, [EDGE, SHELL, SHELL, EDGE, SHELL, SHELL, EDGE], .02);
  for (const [y, r] of [[1.42, .4], [1.68, .5]]) g.lathe([[r + .02, y - .03], [r + .035, y], [r + .02, y + .03]], 7, HOT, 1.1); g.box(0, 1.86, .57, .3, .34, .12, EMBER, 1.5).box(0, 1.78, .62, .44, .04, .08, SHELL).box(0, 1.98, .62, .44, .04, .08, SHELL);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) spike(g, turned(s * (.42 + i * .1), 2.2 - i * .08, -.12 - i * .1, -.5, 0, -s * (.35 + i * .3)), .15 - i * .02, .85 - i * .14, 5);
  g.mtx(turned(0, 2.5, .22, .3)); g.lathe([[.17, 0], [.2, .16], [.1, .34], [0, .4]], 6, [SHELL, EDGE, SHELL, SHELL], .02).box(0, .13, .15, .22, .035, .06, HOT, 2); g.home(); return g.geo();
}
function wardenArm(s) { const g = new GB(); g.ball(0, 0, 0, .27, 7, EDGE).cyl(0, -.72, 0, 0, .15, .2, 6, SHELL); g.mtx(turned(0, -.7, .02, -.28)); g.lathe([[0, -.98], [.3, -.8], [.36, -.42], [.2, 0]], 6, [EMBER, HOT, EDGE, SHELL], .16); g.home(); g.box(s * .3, -1.2, .14, .06, .3, .1, HOT, 1.2); return g.geo(); }
function wardenLeg() { const g = new GB(); g.cyl(0, -.62, .04, 0, .16, .24, 6, SHELL).cyl(0, -1.12, -.6, 0, .24, .13, 6, EDGE).box(0, -1.14, .1, .36, .13, .52, SHELL).box(0, -.64, .14, .17, .08, .08, HOT, 1.2); return g.geo(); }

export function createXeno(scene, world, pl, store, { hint, snd, pay, soft, changed, near3, focus }) {
  const box = document.getElementById('fight'), skin = mat({ side: THREE.DoubleSide, uniforms: { uEra: { value: 0 } } }), save = store.get('xeno', { wave: 0, wins: 0, time: 0 }), tmp = new V(), dir = new V(), wish = new V(), home = new V(NEST.x, 0, NEST.z); let rate = 1;
  const part = {}; const shapes = () => { if (!part.skitter) Object.assign(part, { skitter: skitterBody(), legA: skitterLegs(1), legB: skitterLegs(-1), warden: wardenBody(), armL: wardenArm(1), armR: wardenArm(-1), leg: wardenLeg() }); return part; };
  const all = new THREE.Group(); all.visible = false; scene.add(all);
  /* ---- the ring that starts it ---- */
  const nest = new THREE.Group(); { const g = new GB(); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, r = 1.9 + (i % 3) * .16; spike(g, turned(Math.sin(a) * r, -.1, Math.cos(a) * r, Math.cos(a) * .4, 0, -Math.sin(a) * .4), .16 + (i % 2) * .07, .7 + (i * 5 % 4) * .22); } g.lathe([[1.3, .02], [1.42, .05], [1.54, .02]], 36, HOT, 1.3); nest.add(g.mesh(skin)); const w = words('THE NEST', '#ff6a3c', 3, .5, 60, 10); w.position.y = 2.7; nest.add(w); nest.sign = w; nest.visible = false; scene.add(nest); }
  /* ---- shards, rings, rocks: small pools ---- */
  const CHIPS = 110, chips = Array.from({ length: CHIPS }, () => ({ p: new V(), v: new V(), life: 0, long: 1, size: 1 })), chipM = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(.1), new THREE.MeshBasicMaterial(), CHIPS), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new V(), C = new THREE.Color(); chipM.frustumCulled = false; for (let i = 0; i < CHIPS; i++) { chipM.setColorAt(i, C.set('#fff')); chipM.setMatrixAt(i, M4.makeScale(0, 0, 0)); } all.add(chipM); let chipN = 0;
  function burst(p, n, colour, speed = 6, up = 3, size = 1) { for (let i = 0; i < n; i++) { const k = chipN++ % CHIPS, c = chips[k], a = Math.random() * TAU, e = Math.random(); c.p.copy(p); c.v.set(Math.sin(a) * speed * e, up * (.4 + Math.random()), Math.cos(a) * speed * e); c.life = c.long = .35 + Math.random() * .4; c.size = size * (.6 + Math.random()); chipM.setColorAt(k, C.set(i % 3 ? colour : '#241a22')); } chipM.instanceColor.needsUpdate = true; }
  const ringG = new THREE.RingGeometry(.86, 1, 44).rotateX(-Math.PI / 2), discG = new THREE.CircleGeometry(1, 44).rotateX(-Math.PI / 2), rings = Array.from({ length: 10 }, () => { const k = () => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide }), a = new THREE.Mesh(ringG, k()), b = new THREE.Mesh(discG, k()), g = new THREE.Group(); g.add(a, b); g.visible = false; g.renderOrder = a.renderOrder = b.renderOrder = 4; all.add(g); return { g, a, b, life: 0, long: 1, r0: 0, r1: 1, fill: false }; }); let ringN = 0;
  function ring(p, r0, r1, long, colour, fill) { const q = rings[ringN++ % rings.length]; q.life = q.long = long; q.r0 = r0; q.r1 = r1; q.fill = fill; q.a.material.color.set(colour); q.b.material.color.set(colour); q.g.position.set(p.x, world.floor(p.x, p.z, p.y + .6) + .07 + (ringN % 5) * .008, p.z); return q; }
  const rockG = (() => { const g = new GB(); g.ball(0, 0, 0, .52, 6, [.5, .49, .46], 0, .8).box(.2, -.1, .1, .5, .44, .5, [.42, .41, .39]).box(-.25, -.3, -.12, .4, .4, .5, [.56, .55, .5]); return g.geo(); })(), shardG = (() => { const g = new GB(); g.lathe([[0, -.5], [.13, 0], [0, .5]], 5, [EMBER, HOT, SHELL], .9); return g.geo().rotateX(Math.PI / 2); })();
  const shots = Array.from({ length: 12 }, () => { const m = new THREE.Mesh(shardG, skin); m.visible = false; all.add(m); return { m, p: new V(), v: new V(), life: 0, mine: false, wait: 0, spin: 0 }; });
  const barM = c => new THREE.MeshBasicMaterial({ color: c, depthTest: false, transparent: true }), plane = new THREE.PlaneGeometry(1, 1), darkM = barM('#1a0d10'), redM = barM('#ff5a30');

  /* ---- the fight ---- */
  let mode = null, wave = 0, rest = 0, queue = [], clock = 0, earned = 0, stopT = 0, shakeT = 0, combo = 0, comboT = 0, best = 0, W = world, lead = 0, wrote = 0, warned = false;
  const foes = [], me = { hp: 100, atk: null, next: 0, chainT: 0, buf: 0, dash: 0, safe: 0, stun: 0, calm: 0, cast: 0, knock: new V(), knockT: 0, cool: { dash: 0, shock: 0, rubble: 0 }, dashTo: new V(), hold: false, up: false };
  const freeze = (s, k) => { stopT = Math.max(stopT, s); if (!soft()) shakeT = Math.max(shakeT, k); };
  // Something is about to hit you. Now and then there is a chance to slip it: then whoever threw it stands open for a moment.
  function slip(a, left) {
    if (a.asked || me.stun > 0 || me.dash > 0 || me.cast > 0 || mode !== 'fight') return; a.asked = true;
    focus.offer(left, best => { if (mode !== 'fight') return; const s = Math.random() < .5 ? -1 : 1; dir.copy(pl.p).sub(a.p).setY(0).normalize(); me.dashTo.set(dir.z * s + dir.x * .35, 0, -dir.x * s + dir.z * .35).normalize(); me.dash = .24; me.safe = 1.3; me.atk = null; me.stun = 0; me.next = best ? 3 : 0; me.chainT = 1.4; if (!live(a)) return; a.st = 'hurt'; a.t = 0; a.stay = best ? 2.1 : 1.6; a.open = a.stay; a.move = ''; a.v.multiplyScalar(.2); if (a.ring) { a.ring.life = 0; a.ring = null; } tmp.copy(a.p).y += a.h * .7; burst(tmp, 8, '#7fe8ff', 4, 4); });
  }
  function hatch(kind) {
    const d = KIND[kind], P = shapes(), big = kind !== 'skitter', g = new THREE.Group(), a = { kind, big, d, hp: d.hp, r: d.r, h: d.h, g, p: new V(), v: new V(), face: 0, st: 'drop', t: 0, cd: 1 + Math.random(), pick: Math.random() * TAU, walk: Math.random() * 9, spin: 0, tip: 0, flat: 0, pop: 0, air: false, float: 0, parts: [], move: '', hitBy: 0, thrown: false };
    g.rotation.order = 'YXZ'; const add = (geo, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, skin); m.position.set(x, y, z); g.add(m); a.parts.push(m); return m; };
    if (big) { a.body = add(P.warden); a.armL = add(P.armL, .74, 2.18, 0); a.armR = add(P.armR, -.74, 2.18, 0); a.legL = add(P.leg, .3, 1.2, 0); a.legR = add(P.leg, -.3, 1.2, 0); } else { a.body = add(P.skitter); a.legA = add(P.legA); a.legB = add(P.legB); }
    a.bar = new THREE.Group(); const back = new THREE.Mesh(plane, darkM), fill = new THREE.Mesh(plane, redM); back.scale.set(1.24, .13, 1); back.renderOrder = 8; fill.renderOrder = 9; a.fill = fill; a.bar.add(back, fill); a.bar.visible = false; all.add(g, a.bar);
    for (let k = 0; k < 40; k++) { const w = Math.random() * TAU, r = 8 + Math.random() * 9; a.p.set(NEST.x + Math.sin(w) * r, 0, NEST.z + Math.cos(w) * r); a.p.y = W.floor(a.p.x, a.p.z, 3); if (!W.solid(a.p.x, a.p.y + 1, a.p.z) && a.p.distanceTo(pl.p) > 5 && foes.every(f => f.p.distanceTo(a.p) > 2.5)) break; }
    a.land = a.p.y; g.scale.setScalar(d.size); ring(a.p, .3, d.r + 1.1, 1.05, '#ff5a30', true); foes.push(a);
  }
  function drop(a) { all.remove(a.g, a.bar); foes.splice(foes.indexOf(a), 1); }
  function clear() { while (foes.length) drop(foes[0]); for (const s of shots) { s.life = 0; s.m.visible = false; } for (const r of rings) { r.life = 0; r.g.visible = false; } for (const c of chips) c.life = 0; }
  function begin(n) { wave = n; queue = Object.entries(WAVES[n]).flatMap(([k, c]) => Array(c).fill(k)); rest = 0; lead = .2; hint(n === 4 ? 'Last wave. Something big is coming.' : `Wave ${n + 1} of 5${n === 2 ? '. Keep off the red circles.' : ''}`, 3); snd.shriek?.(); }
  function launch() {
    mode = 'fight'; clear(); all.visible = true; Object.assign(me, { hp: 100, atk: null, next: 0, chainT: 0, buf: 0, dash: 0, safe: 0, stun: 0, calm: 0, cast: 0, knockT: 0, hold: false }); for (const k in COOL) me.cool[k] = 0; me.thenT = 0; focus.reset(); focus.store = 1; clock = earned = combo = comboT = best = stopT = shakeT = 0; warned = false; box.hidden = false; write(true); changed(true); wave = -1; rest = 2.6; queue = [];
    hint(near3('Tap Punch, four times for a chain. Dash gets you out of trouble.', 'Click or E punches. Four in a row is a chain: hold Space on the last one to send them up. Q dashes, R shockwave, T throws rubble, X slows time.', 'X punches. Four in a row is a chain: hold A on the last one to send them up. B dashes, Y shockwave, right bumper throws rubble.'), 7);
  }
  function stop(why) { if (!mode) return; mode = null; clear(); all.visible = false; box.hidden = true; for (const c of chips) c.life = 0; if (earned) pay(earned); const done = wave + (why === 'won' ? 1 : 0); if (done > save.wave) save.wave = done; if (why === 'won') { save.wins++; save.time = Math.min(save.time || 1e9, clock); } store.set('xeno', save); changed(false); if (why && why !== 'won') hint(`${why}${earned ? ` ${earned} credits for the waves you cleared.` : ''}`, 6); }

  /* ---- you ---- */
  const live = a => a.st !== 'drop' && a.st !== 'dead';
  function nearest(reach) { let o = null, s = 1e9; const f = dir.set(-Math.sin(pl.yaw), 0, -Math.cos(pl.yaw)); for (const a of foes) { if (!live(a)) continue; tmp.copy(a.p).sub(pl.p); const d = tmp.length() - a.r; if (d > reach) continue; const w = d - 1.6 * tmp.normalize().dot(f); if (w < s) { s = w; o = a; } } return o; }
  const off = () => pl.p.y - W.floor(pl.p.x, pl.p.z, pl.p.y + .3); // how high you are
  function swing() {
    if (me.chainT <= 0) me.next = 0; const i = me.next, c = CHAIN[i], a = nearest(off() > 1.1 ? 7 : 5.5); let way = ''; if (i === 3) way = off() > 1.1 ? 'down' : me.up ? 'up' : 'away';
    me.atk = { i, c, a, t: 0, hit: false, way }; me.next = (i + 1) % 4; me.chainT = c.long + .5; me.buf = 0; if (!a && !wish.lengthSq()) pl.face = pl.yaw + Math.PI; snd.whoosh?.(i === 3);
  }
  function damage(a, n, from, way = '', force = 1) {
    if (!live(a)) return; if (a.open > 0) n *= 1.6; focus.fill(.025); a.hp -= n; a.pop = 1; a.bar.visible = true; combo++; comboT = 2.2; best = Math.max(best, combo); tmp.copy(a.p).y += a.h * .55; burst(tmp, n > 12 ? 14 : 7, '#ff6a2c', n > 12 ? 8 : 5, 4, a.big ? 1.3 : 1);
    dir.copy(a.p).sub(from).setY(0); if (dir.lengthSq() < .01) dir.set(Math.sin(pl.face), 0, Math.cos(pl.face)); dir.normalize(); const dead = a.hp <= 0; a.thrown = false;
    if (dead && !way && !a.air) way = 'away'; if (a.big && !dead) { if (way) { a.st = 'hurt'; a.t = 0; a.stay = .55; a.v.copy(dir).multiplyScalar(6 * force); } return; }
    if (!way) { a.st = 'hurt'; a.t = 0; a.stay = .42; a.v.x = dir.x * 2; a.v.z = dir.z * 2; if (a.air) { a.v.y = 1.2; a.float = .35; } return; }
    const k = a.big ? .55 : 1; a.st = 'fly'; a.t = 0; a.air = true; a.thrown = true; a.float = 0; if (way === 'up') { a.v.copy(dir).multiplyScalar(.8).setY(11.5 * k); a.float = .9; } else if (way === 'down') a.v.copy(dir).multiplyScalar(3).setY(-28); else a.v.copy(dir).multiplyScalar(15 * k * force).setY(5.5 * k);
  }
  function strike(k) {
    const { a, c, way } = k; k.hit = true; let got = 0; const f = new V(Math.sin(pl.face), 0, Math.cos(pl.face));
    for (const b of [...foes]) { if (!live(b)) continue; const d = b.p.clone().sub(pl.p), y = d.y; d.y = 0; const l = d.length(); if (l > 2.3 + b.r || y > 2.2 || y < -b.h - .6 || (b !== a && l > .4 && d.divideScalar(l).dot(f) < .25)) continue; damage(b, b === a ? c.hurt : c.hurt * .6, pl.p, way); got++; }
    if (got) { freeze(k.i === 3 ? .095 : .05, k.i === 3 ? .22 : .09); snd.hit?.(k.i === 3 ? 1 : .35); if (way === 'up') { pl.v.y = 10.2; pl.ground = false; me.lift = .5; } } else k.miss = true;
  }
  function hurt(n, from, push = 8) { if (me.safe > 0 || mode !== 'fight') return false; me.hp -= n; me.calm = 0; me.stun = .24; me.safe = .55; me.atk = null; me.next = 0; combo = 0; me.knock.copy(pl.p).sub(from).setY(0).normalize().multiplyScalar(push); me.knockT = .22; if (!soft()) shakeT = Math.max(shakeT, .2); snd.hit?.(.7); tmp.copy(pl.p).y += 1.1; burst(tmp, 6, '#7fe8ff', 4, 3); if (me.hp <= 0) { me.hp = 0; mode = 'down'; clock += 0; me.ko = 1.7; pl.fly = false; hint('They got you.', 2); } write(true); return true; }
  // Pressed while you reel, or a moment too early, a move waits its turn.
  const can = k => { if (mode !== 'fight') return false; if (me.cool[k] <= .25 && (me.stun > 0 || me.cool[k] > 0)) { me.then = k; me.thenT = .4; return false; } return me.cool[k] <= 0; };
  const api = {
    get active() { return !!mode; }, get waiting() { return false; }, get mode() { return mode; }, get wave() { return wave; }, get rest() { return rest; }, get combo() { return combo; }, get earned() { return earned; }, get swinging() { return !!me.atk || me.dash > 0; }, me, foes, shots, nest, save, launch, stop, damage, hurt,
    slow: () => stopT > 0 ? .04 : 1, limit: () => mode ? 19 : 1e9,
    near(p, era) { return !mode && era === 1 && Math.hypot(p.x - NEST.x, p.z - NEST.z) < 2.6 && Math.abs(p.y - nest.position.y) < 2.5; },
    punch() { if (mode === 'fight') me.buf = .28; }, press(on) { me.hold = on; if (on) api.punch(); },
    dash() { if (!can('dash')) return; me.cool.dash = COOL.dash; me.dash = .2; me.safe = Math.max(me.safe, .32); me.atk = null; me.next = 0; if (wish.lengthSq() > .02) me.dashTo.copy(wish).setY(0).normalize(); else me.dashTo.set(-Math.sin(pl.yaw), 0, -Math.cos(pl.yaw)); snd.whoosh?.(true); write(true); },
    shock() { if (!can('shock')) return; me.cool.shock = COOL.shock; me.cast = .42; me.kind = 'shock'; me.atk = null; me.safe = Math.max(me.safe, .4); ring(pl.p, .5, 5.8, .45, '#7fe8ff', false); ring(pl.p, .2, 4.6, .55, '#c8f6ff', false); burst(tmp.copy(pl.p).setY(pl.p.y + .3), 18, '#9fefff', 10, 4); let n = 0; for (const a of [...foes]) if (live(a) && a.p.distanceTo(pl.p) < 5.8 + a.r) { damage(a, 14, pl.p, 'away', 1.1); n++; } for (const s of shots) if (s.life > 0 && !s.mine && s.p.distanceTo(pl.p) < 7) s.life = 0; freeze(n ? .09 : .02, .25); snd.boom?.(.8); write(true); },
    rubble() { if (!can('rubble')) return; me.cool.rubble = COOL.rubble; me.cast = .5; me.kind = 'rubble'; me.atk = null; const s = shots.find(q => q.life <= 0) || shots[0]; s.mine = true; s.m.geometry = rockG; s.life = 2.6; s.wait = .28; s.p.copy(pl.p).add(tmp.set(-Math.cos(pl.yaw) * -.9, .1, Math.sin(pl.yaw) * -.9)); s.v.set(0, 0, 0); burst(s.p, 10, '#b8b2a2', 3, 3); snd.whoosh?.(true); write(true); },
    drive(dt, v, w) { // called from the walk: a dash, a lunge or a blow decides where you go
      wish.copy(w); if (mode === 'down') { v.x *= .8; v.z *= .8; return; } if (me.knockT > 0) { v.x = me.knock.x; v.z = me.knock.z; return; }
      if (me.dash > 0) { v.x = me.dashTo.x * 25; v.z = me.dashTo.z * 25; v.y = Math.max(v.y, 15 * dt); return; }
      const k = me.atk; if (k) { const high = off() > .7, air = high && !pl.fly; if (!k.hit && k.a && live(k.a)) { dir.copy(k.a.p).sub(pl.p); const y = dir.y; dir.y = 0; const l = dir.length(), go = clamp((l - k.a.r - 1.05) / .06, -3, 26); dir.divideScalar(l || 1); v.x = dir.x * go; v.z = dir.z * go; if (l > .3) pl.face = Math.atan2(dir.x, dir.z); if (high) v.y = clamp((y + .15) * 9, -14, 14) + (air ? 15 * dt : 0); } else { v.x *= .35; v.z *= .35; if (air && !me.lift) v.y = Math.max(v.y, 15 * dt); } }
      else if (me.cast > 0) { v.x *= .4; v.z *= .4; } else if (!pl.ground && !pl.fly && me.chainT > .15 && me.lift <= 0) v.y = Math.max(v.y, -1.5);
    },
    pose(q) { // returns a twist of the body
      if (mode === 'down') { q[0] = q[3] = -.7; q[2] = q[5] = -.3; q[6] = q[8] = -.4; q[7] = q[9] = 2.1; q[10] = -.62; q[11] = .5; return 0; } if (!mode) return 0;
      if (me.stun > 0) { q[0] = q[3] = -.5; q[1] = .8; q[4] = -.8; q[2] = q[5] = -.6; q[11] = -.3; return 0; }
      if (me.dash > 0) { q[0] = q[3] = .7; q[2] = q[5] = -.4; q[6] = -.7; q[7] = 1; q[8] = .7; q[9] = .5; q[11] = .5; return 0; }
      if (me.cast > 0) { const u = me.cast / .45; if (me.kind === 'shock') { q[0] = q[3] = lerp(-.35, -2.7, clamp(u * 1.6 - .6, 0, 1)); q[1] = .7; q[4] = -.7; q[2] = q[5] = -.2; q[6] = q[8] = -.7; q[7] = q[9] = 1.2; q[10] = -.24; q[11] = .3; } else { q[3] = u > .45 ? .7 : -1.6; q[5] = u > .45 ? -1.4 : -.1; q[0] = -1; q[2] = -.7; q[11] = .15; } return me.kind === 'rubble' ? lerp(-.5, .5, u) : 0; }
      const k = me.atk; if (!k) { if (Math.hypot(pl.v.x, pl.v.z) < 2 && !pl.fly) { q[0] = -1.05; q[1] = .2; q[2] = -1.75; q[3] = -.85; q[4] = -.2; q[5] = -1.85; q[6] = -.25; q[7] = .35; q[8] = .2; q[9] = .3; q[10] = -.05; q[11] = .1; } return 0; }
      const u = k.t / k.c.at, out = u < .55 ? 0 : u < 1.7 ? 1 : Math.max(0, 1 - (k.t - k.c.at * 1.7) / .14), R = k.i % 2 ? 0 : 3, L = 3 - R, s = R ? -1 : 1; q[L] = -1; q[L + 1] = -s * .2; q[L + 2] = -1.8; q[6] = -.35; q[7] = .5; q[8] = .35; q[9] = .25; q[10] = -.07;
      if (k.way === 'up') { q[3] = lerp(.6, -2.95, out); q[5] = lerp(-1.5, -.25, out); q[4] = -.1; q[11] = lerp(.35, -.2, out); return lerp(-.5, .4, out); }
      if (k.way === 'down') { q[0] = q[3] = lerp(-3, -.7, out); q[1] = .15; q[4] = -.15; q[2] = q[5] = -.35; q[6] = q[8] = -.5; q[7] = q[9] = 1.1; q[11] = lerp(-.25, .55, out); return 0; }
      if (k.way === 'away') { q[0] = -.4; q[1] = .9; q[3] = .3; q[4] = -.9; q[2] = q[5] = -.9; q[8] = lerp(.5, -1.65, out); q[9] = lerp(1.7, .05, out); q[6] = .05; q[7] = .2; q[11] = lerp(.1, -.35, out); return lerp(-.7, .25, out); }
      q[R] = lerp(.45, -1.6, out); q[R + 1] = s * lerp(.35, -.12, out); q[R + 2] = lerp(-2, -.04, out); q[11] = lerp(0, .2, out); return s * lerp(-.45, .55, out) * -1;
    },
    view: d => mode ? Math.max(d, 6.8) : d, lift: () => mode ? .2 : .1, // the camera stands further off
    shake(cam, t) { if (shakeT > 0 && mode) { const k = shakeT * .45; cam.position.x += Math.sin(t * 61) * k; cam.position.y += Math.sin(t * 73 + 1) * k; } },
    dots() { return mode ? foes.filter(live).map(a => ({ p: a.p, col: a.big ? '#ff2a1a' : '#ff8a3c' })) : nest.visible ? [{ p: nest.position, col: '#ff5a30' }] : []; },
    update(dt, held, theirs = dt) { // once a frame while the fight is on. theirs: how much time passes for them
      rate = dt > 0 ? theirs / dt : 1;
      me.up = held.up; if (held.punch || me.hold) me.buf = Math.max(me.buf, .1); shakeT = Math.max(0, shakeT - dt); clock += dt; wrote -= dt; if (stopT > 0) { stopT -= dt; return; }
      if (mode === 'down') { if ((me.ko -= dt) <= 0) stop(`Down in wave ${wave + 1}.`); else foesMove(theirs); return write(); }
      for (const k in me.cool) me.cool[k] = Math.max(0, me.cool[k] - dt); for (const k of ['buf', 'chainT', 'dash', 'safe', 'stun', 'cast', 'knockT', 'lift']) me[k] = Math.max(0, (me[k] || 0) - dt); if (comboT > 0 && (comboT -= dt) <= 0) combo = 0; me.calm += dt; if (me.calm > 4 && me.hp < 100) me.hp = Math.min(100, me.hp + dt * 2.5);
      if (me.thenT > 0) { me.thenT -= dt; const m = me.then; if (me.stun <= 0 && me.cool[m] <= 0) { me.thenT = 0; api[m](); } }
      const k = me.atk; if (k) { k.t += dt; if (!k.hit && k.t >= k.c.at) strike(k); if (k.t >= k.c.long) me.atk = null; } if (!me.atk && me.buf > 0 && me.stun <= 0 && me.dash <= 0 && me.cast <= .1) swing();
      if (rest > 0) { if ((rest -= dt) <= 0) begin(wave + 1); }
      else if (queue.length) { if ((lead -= dt) <= 0 && foes.length < 7) { hatch(queue.pop()); lead = .45; } }
      else if (!foes.length && wave >= 0) { earned += PAY[wave]; if (wave === WAVES.length - 1) { const s = clock, was = save.time; stop('won'); snd.cheer?.(.8); snd.chime(); hint(`The nest is quiet. ${earned} credits, longest combo ${best}, ${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}${was && s < was ? ', your fastest yet' : ''}.`, 8); return; } rest = 3.2; me.hp = Math.min(100, me.hp + 30); hint(`Wave ${wave + 1} cleared. Get your breath back.`, 2.6); snd.chime(); }
      const far = home.distanceTo(tmp.copy(pl.p).setY(pl.p.y * .8)); if (far > NEST.out) return stop('You leave them to it.'); if (far > 42 && !warned) { warned = true; hint('Any further and the fight is off.', 2.5); } else if (far < 34) warned = false;
      foesMove(theirs); if (mode) write();
    },
    draw(dt, t, cam, on) { // on: outdoors in 2602
      if (on && !nest.placed) { nest.placed = true; home.y = world.floor(NEST.x, NEST.z, 3); nest.position.copy(home); } nest.visible = on && !mode && nest.position.distanceTo(cam.position) < 400; if (nest.visible) nest.sign.quaternion.copy(cam.quaternion); if (!mode) return;
      dt *= rate; const still = stopT > 0 ? 0 : dt; for (let i = 0; i < CHIPS; i++) { const c = chips[i]; if (c.life <= 0) { if (c.gone) continue; c.gone = true; chipM.setMatrixAt(i, M4.makeScale(0, 0, 0)); continue; } c.gone = false; c.life -= still; c.v.y -= 16 * still; c.p.addScaledVector(c.v, still); const k = clamp(c.life / c.long, 0, 1) * c.size; chipM.setMatrixAt(i, M4.compose(c.p, Q.setFromEuler(E.set(c.life * 9 + i, i, c.life * 7)), S.setScalar(k * 1.7))); } chipM.instanceMatrix.needsUpdate = true;
      for (const r of rings) { r.g.visible = r.life > 0; if (r.life <= 0) continue; r.life -= still; const u = 1 - Math.max(0, r.life) / r.long, k = r.fill ? r.r1 : lerp(r.r0, r.r1, 1 - (1 - u) ** 2); r.a.scale.setScalar(k); r.a.material.opacity = r.fill ? .85 : .9 * (1 - u); r.b.visible = r.fill; r.b.scale.setScalar(Math.max(.01, k * u)); r.b.material.opacity = .32; }
      for (const s of shots) { s.m.visible = s.life > 0; if (!s.m.visible) continue; s.m.position.copy(s.p); if (s.mine) { s.spin += still * 6; s.m.rotation.set(s.spin, s.spin * .7, 0); s.m.scale.setScalar(1); } else { s.m.lookAt(tmp.copy(s.p).add(s.v)); s.m.scale.setScalar(1.5); } }
      for (const a of foes) show(a, dt, cam);
    }
  };

  /* ---- them ---- */
  const face = (a, to, k) => { const w = Math.atan2(to.x - a.p.x, to.z - a.p.z); a.face += Math.atan2(Math.sin(w - a.face), Math.cos(w - a.face)) * Math.min(1, k); };
  function foesMove(dt) {
    let busy = 0; for (const a of foes) if (!a.big && (a.st === 'wind' || a.st === 'strike')) busy++;
    for (const a of [...foes]) {
      a.t += dt; a.cd -= dt; a.pop = Math.max(0, a.pop - dt * 6); a.float = Math.max(0, a.float - dt); a.open = Math.max(0, (a.open || 0) - dt); if (a.st !== 'wind') a.asked = false; const far = Math.hypot(pl.p.x - a.p.x, pl.p.z - a.p.z), high = pl.p.y - a.p.y, L = a.d;
      if (a.st === 'drop') { const u = Math.min(1, a.t / 1.05); a.p.y = a.land + (1 - u) * 48; if (u >= 1) { a.p.y = a.land; a.st = 'chase'; a.cd = .5 + Math.random(); burst(a.p, 10, '#ff6a2c', 6, 5); ring(a.p, .4, a.r + 2, .35, '#ffb080', false); snd.boom?.(a.big ? .6 : .25); if (a.big && !soft()) shakeT = Math.max(shakeT, .15); } continue; }
      if (a.st === 'dead') { if (a.t > .4) { tmp.copy(a.p).y += a.h * .4; burst(tmp, a.big ? 26 : 14, '#ff6a2c', 7, 6, a.big ? 1.8 : 1.2); drop(a); } continue; }
      const ease = k => { a.v.x += (0 - a.v.x) * Math.min(1, dt * k); a.v.z += (0 - a.v.z) * Math.min(1, dt * k); };
      if (a.st === 'chase') {
        face(a, pl.p, dt * (a.big ? 4 : 8)); let gx = pl.p.x, gz = pl.p.z, sp = L.speed; const ready = a.cd <= 0;
        if (!a.big) { const wait = !ready || busy >= (wave > 3 ? 3 : 2); if (wait) { a.pick += dt * .5; gx += Math.sin(a.pick) * 5.2; gz += Math.cos(a.pick) * 5.2; } else if (far < 5.6) { a.st = 'wind'; a.t = 0; a.stay = .5; busy++; snd.shriek?.(); } }
        else if (ready && far < 3.6 * L.size && high < 2.4) { a.st = 'wind'; a.t = 0; a.move = 'slam'; a.stay = .95; a.spot = a.p.clone().add(dir.set(Math.sin(a.face), 0, Math.cos(a.face)).multiplyScalar(1.5)); a.ring = ring(a.spot, .2, 3.9 * L.size, .95, '#ff3a1c', true); }
        else if (ready && (far > 8 || high > 2.4)) { a.st = 'wind'; a.t = 0; a.move = 'throw'; a.stay = .75; }
        else if (far < 1.9 * L.size) sp = 0;
        const dx = gx - a.p.x, dz = gz - a.p.z, l = Math.hypot(dx, dz) || 1, k = Math.min(1, l) * sp; a.v.x += (dx / l * k - a.v.x) * Math.min(1, dt * 5); a.v.z += (dz / l * k - a.v.z) * Math.min(1, dt * 5);
      } else if (a.st === 'wind') {
        ease(9); if (a.move !== 'slam') face(a, pl.p, dt * 6);
        if (a.stay - a.t < .33 && (a.move === 'slam' ? Math.hypot(pl.p.x - a.spot.x, pl.p.z - a.spot.z) < 3.7 * L.size && high < 1.3 : far < (a.big ? 40 : 6.5))) slip(a, a.stay - a.t + (a.big ? 0 : .06)); if (a.st !== 'wind') continue;
        if (a.t >= a.stay) { a.st = 'strike'; a.t = 0; a.done = false; if (!a.big) { dir.copy(pl.p).sub(a.p).setY(0); const l = dir.length() || 1; dir.divideScalar(l); a.v.copy(dir).multiplyScalar(clamp(l / .32, 9, 17)); a.v.y = high > 1.2 ? Math.min(14, Math.sqrt(36 * Math.min(high, 5.4))) : 3.4; a.air = true; a.stay = .5; } else if (a.move === 'slam') { a.stay = .55; burst(a.spot, 20, '#ff6a2c', 11, 6, 1.4); ring(a.spot, 1, 3.9 * L.size, .35, '#ffb080', false); snd.boom?.(1); if (!soft()) shakeT = Math.max(shakeT, .3); if (Math.hypot(pl.p.x - a.spot.x, pl.p.z - a.spot.z) < 3.9 * L.size && pl.p.y - a.p.y < 1.3) hurt(a.kind === 'elder' ? 24 : 18, a.spot, 14); } else { a.stay = .4; for (const s of [-1, 0, 1]) { const q = shots.find(o => o.life <= 0); if (!q) break; q.mine = false; q.m.geometry = shardG; q.life = 3; q.wait = 0; q.p.copy(a.p).add(tmp.set(Math.sin(a.face) * .9, a.h * .8, Math.cos(a.face) * .9)); q.v.copy(pl.p).addScaledVector(pl.v, .25).setY(pl.p.y + 1 + pl.v.y * .2).sub(q.p).normalize().applyAxisAngle(UP, s * .16).multiplyScalar(18); } snd.whoosh?.(true); } }
      } else if (a.st === 'strike') {
        if (!a.big && !a.done && a.p.distanceTo(pl.p) < 1.75 && Math.abs(high) < 1.7) { a.done = true; hurt(7, a.p, 6); } if (a.big) ease(6); if (a.t > a.stay && !a.air) { a.st = 'chase'; a.move = ''; a.cd = a.big ? (a.kind === 'elder' ? 1.7 : 2.6) : 1.3 + Math.random() * 1.4; }
      } else if (a.st === 'hurt') { if (!a.air) ease(8); if (a.t > a.stay) { a.st = a.air ? 'fly' : 'chase'; a.move = ''; a.cd = Math.max(a.cd, a.big ? .5 : .3); } }
      else if (a.st === 'fly') { if (a.thrown) for (const b of foes) if (b !== a && live(b) && b.hitBy !== a && b.st !== 'fly' && b.p.distanceTo(a.p) < a.r + b.r + .4 && a.v.length() > 6) { b.hitBy = a; const from = a.p.clone(); damage(b, 9, from, b.big ? '' : 'away', .5); snd.hit?.(.5); } }
      else if (a.st === 'down') { ease(7); if (a.t > .75) { a.st = 'chase'; a.cd = .5 + Math.random(); } }
      // where that takes them
      const grav = a.float > 0 && a.v.y < 1 ? 3.5 : 24; if (a.air) a.v.y -= grav * dt; const hard = Math.hypot(a.v.x, a.v.z), n = Math.ceil(a.v.length() * dt / .4) || 1;
      for (let i = 0; i < n; i++) { a.p.addScaledVector(a.v, dt / n); const x = a.p.x, z = a.p.z; W.push(a.p, a.r, a.h); if (a.st === 'fly' && a.thrown && hard > 9 && Math.hypot(a.p.x - x, a.p.z - z) > .05) { a.thrown = false; a.v.x *= -.25; a.v.z *= -.25; a.hp -= 8; tmp.copy(a.p).y += .8; burst(tmp, 12, '#c9c2b4', 6, 4); snd.boom?.(.4); } const f = W.floor(a.p.x, a.p.z, a.p.y + .5); if (a.p.y <= f) { if (a.air) { const v = a.v.y; a.air = false; a.v.y = 0; if (a.st === 'fly') { a.st = 'down'; a.t = 0; if (v < -18) { burst(a.p, 18, '#c9c2b4', 9, 6, 1.3); ring(a.p, .4, 3.4, .4, '#ffd9a0', false); snd.boom?.(.7); freeze(.05, .22); a.hp -= 6; for (const b of [...foes]) if (b !== a && live(b) && b.p.distanceTo(a.p) < 3.4 + b.r) damage(b, 8, a.p, b.big ? '' : 'away', .5); } } a.hitBy = 0; for (const b of foes) if (b.hitBy === a) b.hitBy = 0; } a.p.y = f; } else if (a.p.y > f + .3) a.air = true; else if (!a.air) a.p.y = f; }
      if (a.hp <= 0 && (!a.air || a.hp < -34)) { a.st = 'dead'; a.t = 0; snd.shriek?.(); }
      if (Math.hypot(a.p.x - NEST.x, a.p.z - NEST.z) > 70) a.p.set(NEST.x, home.y, NEST.z);
    }
    for (let i = 0; i < foes.length; i++) for (let j = i + 1; j < foes.length; j++) { const a = foes[i], b = foes[j]; if (a.air || b.air || !live(a) || !live(b)) continue; const dx = b.p.x - a.p.x, dz = b.p.z - a.p.z, l = Math.hypot(dx, dz) || .01, over = a.r + b.r + .15 - l; if (over > 0) { const k = over / l * .5, w = a.big === b.big ? 1 : a.big ? 0 : 2; a.p.x -= dx * k * w; a.p.z -= dz * k * w; b.p.x += dx * k * (2 - w); b.p.z += dz * k * (2 - w); } }
    for (const s of shots) {
      if (s.life <= 0) continue; s.life -= dt; if (s.wait > 0) { s.wait -= dt; s.p.lerp(tmp.set(pl.p.x + Math.cos(pl.yaw) * .8, pl.p.y + 2.1, pl.p.z - Math.sin(pl.yaw) * .8), Math.min(1, dt * 10)); if (s.wait <= 0) { const a = nearest(45); if (a) { tmp.copy(a.p).addScaledVector(a.v, a.air ? .1 : .25).y += a.h * .5; pl.face = Math.atan2(a.p.x - pl.p.x, a.p.z - pl.p.z); } else tmp.copy(s.p).add(dir.set(-Math.sin(pl.yaw), Math.sin(pl.pitch) * .6, -Math.cos(pl.yaw)).multiplyScalar(30)); s.v.copy(tmp).sub(s.p).normalize().multiplyScalar(34); } continue; }
      s.p.addScaledVector(s.v, dt); let end = W.solid(s.p.x, s.p.y, s.p.z) || s.p.y < W.floor(s.p.x, s.p.z, s.p.y + .6) + .05;
      if (s.mine) { if (!end) end = foes.some(a => live(a) && Math.hypot(a.p.x - s.p.x, a.p.z - s.p.z) < a.r + .7 && s.p.y > a.p.y - .4 && s.p.y < a.p.y + a.h + .5); if (end) { for (const a of [...foes]) if (live(a) && a.p.distanceTo(s.p) < 2.7 + a.r) damage(a, 22, tmp.copy(s.p).addScaledVector(s.v, -.03).clone(), 'away', .8); burst(s.p, 20, '#b8b2a2', 8, 5, 1.6); ring(s.p, .4, 2.8, .35, '#ffe2b0', false); freeze(.07, .2); snd.boom?.(.7); } }
      else if (s.p.distanceTo(tmp.copy(pl.p).setY(pl.p.y + 1)) < .95) { if (hurt(8, tmp.copy(pl.p).addScaledVector(s.v, -.1).clone(), 5)) end = true; }
      if (end) { if (!s.mine) burst(s.p, 5, '#ff6a2c', 3, 3); s.life = 0; }
    }
  }
  function show(a, dt, cam) {
    const g = a.g, k = 1 + a.pop * .16, still = stopT > 0 ? 0 : dt, sp = Math.hypot(a.v.x, a.v.z); g.position.copy(a.p); a.walk += sp * still * (a.big ? 1.7 : 3.4);
    g.visible = Math.hypot(cam.position.x - a.p.x, cam.position.z - a.p.z) > a.r + (a.big ? .5 : .2) || cam.position.y > a.p.y + a.h + .4; // never look out from inside one
    let tip = 0, flat = 0; if (a.st === 'fly' || (a.st === 'hurt' && a.air)) { a.spin += still * (a.float > 0 ? 3 : 11); tip = -a.spin; } else { a.spin = 0; if (a.st === 'down' || a.st === 'dead') tip = a.big ? -1.35 : Math.PI; else if (a.st === 'hurt') tip = -.35; } if (a.st === 'dead') flat = clamp(a.t / .4, 0, 1);
    a.tip = a.air ? tip : lerp(a.tip % TAU, tip, 1 - Math.exp(-still * 13)); const mid = a.big ? 1.2 : .55; g.rotation.set(a.tip, a.face, 0); tmp.set(0, mid, 0).applyEuler(g.rotation); g.position.x -= tmp.x; g.position.z -= tmp.z; g.position.y += mid - tmp.y - (a.st === 'down' && !a.big ? .15 : 0); const s = a.d.size * (1 - flat * .75); g.scale.set(s * k, s * (2 - k), s * k);
    if (a.big) { const w = Math.sin(a.walk) * clamp(sp / 2, 0, 1), wind = a.st === 'wind' ? clamp(a.t / a.stay * 1.4, 0, 1) : 0, hit = a.st === 'strike' ? 1 : 0, throwing = a.move === 'throw'; a.legL.rotation.x = -w * .6; a.legR.rotation.x = w * .6; const L = throwing ? 0 : wind * -2.9 + hit * -.55, R = throwing ? wind * 1.1 + hit * -1.7 : L; for (const [m, q, z] of [[a.armL, L || w * .45, .2], [a.armR, R || -w * .45, -.2]]) { m.rotation.x += (q - m.rotation.x) * Math.min(1, still * (hit ? 28 : 9)); m.rotation.z = z; } const lean = wind * (throwing ? -.1 : -.28) + hit * .45; a.body.rotation.x += (lean - a.body.rotation.x) * Math.min(1, still * (hit ? 24 : 8)); a.body.position.y = Math.abs(w) * .06; }
    else { const w = Math.sin(a.walk * 1.6), wind = a.st === 'wind' ? clamp(a.t / a.stay, 0, 1) : 0, m = clamp(sp / 3, .12, 1); a.legA.rotation.y = w * .32 * m; a.legB.rotation.y = -w * .32 * m; a.legA.position.y = Math.max(0, Math.cos(a.walk * 1.6)) * .1 * m; a.legB.position.y = Math.max(0, -Math.cos(a.walk * 1.6)) * .1 * m; const rear = a.st === 'strike' ? .3 : -wind * .6; a.body.rotation.x += (rear - a.body.rotation.x) * Math.min(1, still * 14); a.body.position.y = wind * .22 + Math.sin(a.walk * 3.2) * .03; }
    a.bar.visible = a.hp < a.d.hp && a.hp > 0; if (a.bar.visible) { const u = clamp(a.hp / a.d.hp, 0, 1); a.bar.position.set(a.p.x, a.p.y + a.h + .55, a.p.z); a.bar.quaternion.copy(cam.quaternion); a.bar.scale.setScalar(a.big ? 1.3 : .85); a.fill.scale.set(1.18 * u, .07, 1); a.fill.position.x = -.59 * (1 - u); }
  }
  /* ---- on the screen ---- */
  const $ = s => box.querySelector(s), el = { wave: $('b'), left: $('span'), hp: $('.hp i'), combo: $('.combo'), bar: $('.hp') };
  function write(now) { if (!now && wrote > 0) return; wrote = .08; const left = queue.length + foes.filter(a => a.st !== 'dead').length; el.wave.textContent = wave < 0 ? 'Here they come' : `Wave ${wave + 1} / 5`; el.left.textContent = wave < 0 ? '' : rest > 0 ? 'cleared' : `${left} left`; el.hp.style.width = me.hp + '%'; el.bar.classList.toggle('low', me.hp < 30); el.bar.setAttribute('aria-valuenow', Math.round(me.hp)); el.combo.textContent = combo > 2 ? combo + ' hits' : ''; for (const b of box.querySelectorAll('[data-move]')) { const k = b.dataset.move, u = k === 'focus' ? focus.store : 1 - me.cool[k] / COOL[k]; if (k === 'focus') { b.classList.toggle('using', focus.mode === 'slow'); b.style.setProperty('--k', u * 100 + '%'); b.classList.toggle('ready', u >= .3); continue; } b.style.setProperty('--k', u * 100 + '%'); b.classList.toggle('ready', u >= 1); } }
  return api;
}
const UP = new V(0, 1, 0);
// Nothing grows or gets parked where the fight is.
export const nestPoints = () => { const o = []; for (let x = -18; x <= 18; x += 6) for (let z = -18; z <= 18; z += 6) if (Math.hypot(x, z) < 21) o.push([NEST.x + x, 2, NEST.z + z, 5]); return o; };
