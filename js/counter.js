// Weave under a blow and whoever threw it may lose their balance. The weak do it at once. The strong mostly keep coming, but every miss makes it
// likelier. So do a quick dodge, several blows in a row and the shockwave. Punch somebody who staggers and they stay open for a whole combo. Kick them, or end
// the combo, and you get one great blow: time nearly stops, you see it from the side, and they fly as far as they are light.
import * as THREE from 'three';
import { clamp, lerp } from './core.js';
import { BLOWS, VANISH } from './kata.js';
import { girth } from './impact.js';
import { reach } from './signs.js';
import { gear } from './shop.js';
import { might } from './mettle.js';

const V = THREE.Vector3, UP = new V(0, 1, 0);
export const STAGGER = 1.35, MORE = .3, REST = 5; // how long they reel, how much likelier each miss in a row makes it, seconds between two short films
// How likely the first miss is to stagger each kind, and how hard the great blow throws them (1: about fifteen metres a second).
const FOOT = { hulk: .15, gunner: .8, blade: .8, turret: 0, cannon: 0, colossus: .05, warden: .15, ram: .15, elder: .25, brood: .6, stalker: .7, shield: .65, captain: .35, soldier: .2 }, THROW = { shield: 1.5, stalker: 1.7, captain: 1.15, soldier: .7 };
const steady = a => a.man ? a.big ? .2 : clamp(lerp(1, .3, (a.who.hp - 130) / 650), .3, 1) : FOOT[a.kind] ?? 1;
const POISE = 3, FIRM = 6, LONGER = .3, MOST = 1.8; // seconds without a blow until they have their feet back, and until enough blows can do it again; how much longer each blow of a combo keeps them open, and at most
export const odds = a => Math.min(.95 + (steady(a) >= 1 ? 1 : 0), steady(a) + MORE * (a.slips || 0));
const thrown = a => a.man ? a.big ? 1.1 : lerp(2, 1, clamp((a.who.hp - 100) / 700, 0, 1)) : THROW[a.kind] ?? 2.2;
const HANG = .42, BACK = .85, QUICK = .16; // seconds: how long the last blow hangs there, back to full speed, and how long it takes without the film

/* ---------- every style has its own ---------- */
// beats: the blows, one after the other, and the last one is the great one. d: seconds until it lands. at: where in the blow that is. w: how far round
// them you have got by then (3.14 is behind them). lift: metres they are off the ground by then. far: how far away you stand, if you touch nobody.
// cam: how it is seen, see frame(). way and force: where the last one sends them. slow: how much of its speed the world keeps until then.
const b = (blow, d, o = {}) => { const [n, l] = blow.split(' '); return { blow: n, left: l === '<', d, w: 0, lift: 0, ...o }; };
export const STYLE = {
  street: { cam: 'side', slow: .06, col: '#ffe2a0', P: { name: 'Cross Counter', beats: [b('body <', .44), b('straight', .4)] }, K: { name: 'Turning Point', beats: [b('knee', .46), b('heel <', .46)] } },
  cyclone: { cam: 'orbit', slow: .08, col: '#9fe8ff', P: { name: 'Eye Wall', beats: [b('backfist', .46, { w: 1.1 }), b('elbow <', .24, { w: 2.1 }), b('backfist', .4, { w: 3.14 })] }, K: { name: 'Whiplash', beats: [b('low', .46, { w: .9, lift: .55, tip: 1 }), b('round <', .3, { w: 2, lift: .75, tip: 1 }), b('heel', .42, { w: 3.14, lift: .7, tip: 1 })] } },
  flurry: { cam: 'slide', slow: .1, col: '#fff0b0', P: { name: 'Between Seconds', beats: [b('jab <', .32), b('cross', .11), b('body <', .11), b('chop', .11), b('ridge <', .11), b('spear', .11), b('elbow <', .11), b('straight', .38)] }, K: { name: 'Seven Answers', beats: [b('calf', .34), b('round <', .14), b('knee', .13), b('crescent <', .14), b('front', .13), b('round <', .14), b('jack', .42)] } },
  titan: { cam: 'low', slow: .05, col: '#ff9a5a', heavy: true, P: { name: 'Avalanche', way: 'down', beats: [b('body <', .6, { lift: .25 }), b('hammer', .72)] }, K: { name: 'Falling Tower', way: 'down', beats: [b('knee', .58, { lift: .3 }), b('axe', .72)] } },
  mind: { cam: 'over', slow: .07, col: '#c39aff', far: 3.3, P: { name: 'Still Point', force: 1.35, beats: [b('lift', .55, { lift: 1.1, hold: 'lift' }), b('crush', .5, { lift: 1.2, hold: 'crush' }), b('nova', .42, { lift: 1.2, hold: 'crush' })] }, K: { name: 'Second Gravity', way: 'down', beats: [b('raise', .55, { lift: 2, hold: 'lift' }), b('twist', .4, { lift: 2.3, hold: 'twist' }), b('slam', .55, { lift: 2.3, hold: 'twist' })] } }
};

// With the shockwave it is the same for every style, and you never touch them: the city goes dark, the air is drawn in to you, and it all goes out
// through your open palm. How it looks is js/hush.js.
const HAND = { cam: 'side', slow: .05, far: 3.9, hand: true, S: { name: 'Open Hand', force: 1.5, beats: [b('gather', .78, { lift: 1, hold: 'lift' }), b('openhand', .42, { lift: 1.1, hold: 'lift' })] } }, HURT = { P: 38, K: 44, S: 42 };

// real: seconds since the last picture, however slow the world is.
export function createCounter({ me, pl, live, foes, world, films, real, snd, soft, burst, pop, ring, damage, say, freeze, aura, hush, jolt, sparks, dent, stand, crash, cover }) {
  let now = null, rest = 0; const look = new V(), tmp = new V(), side = new V();
  const mine = () => '#' + aura.getHexString();
  const chest = a => tmp.copy(a.p).setY(a.p.y + Math.min(1.35, a.h * .62));
  const skinOf = (a, d) => a.beast ? girth(a, Math.atan2(-d.x, -d.z), .8, 1.6) : a.r * .7; // from the middle of them to where a blow going d meets them
  // They have missed. Off balance, or on with it?
  function missed(a) {
    a.missT = 0; if (!live(a) || a.beam || a.nova || a.rise || !['wind', 'strike', 'chase'].includes(a.st)) return; if (Math.random() < odds(a) * gear.read) return reel(a); a.slips = (a.slips || 0) + 1; a.slipT = 4; if (a.rip) return;
    if (a.man) { a.miss = 0; a.tough = Math.max(a.tough || 0, .3); if (a.st === 'strike' && a.i + 1 >= a.seq.length) a.seq = [...a.seq, a.seq[0]]; } else { a.st = 'wind'; a.t = 0; a.stay = .34; a.done = false; a.mark = null; a.fired = 0; a.asked = true; if (a.swat) a.move = 'charge'; }
  }
  function reel(a) {
    const m = might(a); a.reels = Math.min(4, (a.reels || 0) + 1); /* again and again they are back on their feet sooner, the strong soonest */ a.st = 'hurt'; a.t = 0; a.stay = a.open = a.stagger = STAGGER * Math.max(.5, 1 - Math.max(0, a.reels - 1) * (.08 + .2 * m)); a.move = ''; a.rip = a.mark = null; a.miss = a.slips = a.tough = a.poise = a.reeled = 0; a.dodged = false; a.firm = FIRM * (1 + .8 * m); a.prey = null; a.wary = 0; a.v.multiplyScalar(.15); if (a.ring) { a.ring.life = 0; a.ring = null; } burst(chest(a), 10, '#ffe27a', 4, 4, .9); ring(a.p, .3, a.r + 1.3, .4, '#ffe27a', false); snd.tick?.(true);
  }
  const can = a => live(a) && !a.beam && !a.nova && !a.rise && !(a.stagger > 0) && (!a.air || a.swat) && ['chase', 'wind', 'strike', 'hurt'].includes(a.st);
  // One of your blows has landed close up. Enough of them and they may lose their footing: four or so for the weak, eight for the strongest.
  function struck(a) {
    if (a.stagger > 0) { if ((a.reeled = (a.reeled || 0) + LONGER) <= MOST * (1 - .5 * might(a))) a.stagger += LONGER; a.st = 'hurt'; a.t = 0; a.stay = a.stagger; a.open = Math.max(a.open || 0, a.stagger); return; }
    a.poise = (a.poise || 0) + 1; a.poiseT = POISE; const s = clamp(steady(a), 0, 1); if (a.firm > 0 || a.poise < lerp(8, 4, s) || !can(a) || Math.random() > lerp(.18, .4, s)) return; reel(a);
  }
  // The shockwave: does this one stagger where it stands instead of being thrown?
  const shaken = a => can(a) && Math.random() < lerp(.2, .6, clamp(steady(a), 0, 1)) * gear.read;
  // Whoever is near enough for the great blow.
  function near() { let a = null, s = 99; for (const b of foes) { const l = b.p.distanceTo(pl.p) - b.r; if (b.stagger > 0 && live(b) && b.hp > 0 && b.st !== 'fly' && l < reach(b) && l < s) { s = l; a = b; } } return a; }
  // Somewhere at the side with a clear view of both.
  function seat(mid, d) {
    const W = world(), free = (e, q) => { for (let i = 0; i <= 10; i++) { tmp.lerpVectors(e, q, i / 10); if (W.solid(tmp.x, tmp.y, tmp.z)) return false; } return true; }; side.crossVectors(d, UP).normalize(); const first = Math.random() < .5 ? 1 : -1;
    for (const R of [4.4, 3.3]) for (const w of [1.35, 1.7, 1, 2.1, .7]) for (const m of [first, -first]) { const e = mid.clone().addScaledVector(d, -Math.cos(w) * R).addScaledVector(side, Math.sin(w) * R * m); e.y = Math.max(mid.y + .25, W.floor(e.x, e.z, mid.y + .5) + .7); if (free(e, mid) && free(e, tmp.copy(mid).addScaledVector(d, 2.5).clone())) return e; } return null;
  }
  const blocked = (e, q) => { const W = world(); for (let i = 0; i <= 8; i++) { look.lerpVectors(e, q, i / 8); if (W.solid(look.x, look.y, look.z)) return true; } return false; };
  // The great blow. True if somebody close by was reeling.
  function go(key) {
    const a = near(); if (!a) return false;
    const d = a.p.clone().sub(pl.p).setY(0); if (d.lengthSq() < .01) d.set(Math.sin(pl.face), 0, Math.cos(pl.face)); d.normalize(); const W = world(), kit = key === 'S' ? { ...HAND, col: mine() } : me.style.id === 'mind' ? { ...STYLE.mind, col: mine() } : STYLE[me.style.id] || STYLE.street, plan = kit[key];
    const mid = a.p.clone().addScaledVector(d, -a.r * .8); mid.y += 1.2; const eye = films() && rest <= 0 ? seat(mid, d) : null, beats = (eye ? plan.beats : [{ ...plan.beats.at(-1), d: QUICK, w: 0, lift: 0, hold: '' }]).map(q => { const B = BLOWS[q.blow]; return { ...q, w: eye ? q.w : 0, c: { ...VANISH.P, blow: q.blow, left: q.left, long: Math.max(B.long, B.at + .4), at: B.at, hurt: 0, hits: B.beat ? B.hits : 1, end: true, name: plan.name, far: kit.far, psi: kit.far ? B.psi : undefined } }; }); let t = 0; for (const q of beats) q.end = t += q.d;
    // Round them only where there is room for it.
    if (eye && beats.at(-1).w) for (const s of [1, -1, 0]) { if (beats.every(q => { const p = spot(q.w * s); return !W.solid(p.x, p.y + .9, p.z) && !W.solid(p.x, p.y + .3, p.z); }) || !s) { for (const q of beats) q.w *= s; break; } }
    if (kit.far) mid.addScaledVector(d, -1.35); now = { a, d, key, kit, plan, beats, i: -1, t: 0, meet: t, long: t + HANG + BACK, eye, mid, hit: false, g: a.p.y, from: pl.p.clone(), was: 0, w: 0, y0: pl.p.y }; if (eye) rest = REST;
    me.duck = me.buf = me.dash = me.charge = me.cast = 0; me.chase = null; me.str = ''; me.safe = Math.max(me.safe, .5); pl.v.set(0, 0, 0); begin(0); say(plan.name); snd.whoosh?.(true); if (eye) snd.noise?.('lowpass', 260, 40, 1, .4); return true;
    // Where you stand when you have come so far round them.
    function spot(w) { return new V(a.p.x - Math.cos(w) * d.x * 1.4 + Math.sin(w) * d.z * 1.4, a.p.y, a.p.z - Math.cos(w) * d.z * 1.4 - Math.sin(w) * d.x * 1.4); }
  }
  // The next blow. It starts out of whatever the last one left you in.
  function begin(i) {
    const n = now, q = n.beats[i], a = n.a; n.i = i; n.start = i ? n.beats[i - 1].end : 0; n.w0 = i ? n.beats[i - 1].w : 0; n.lift0 = i ? n.beats[i - 1].lift : 0; n.far0 = Math.hypot(pl.p.x - a.p.x, pl.p.z - a.p.z); const k = me.atk, from = k ? Object.assign(Float32Array.from(n.pose || []), n.root) : null; n.reach = n.kit.far && n.eye ? n.kit.far : n.kit.far ? Math.max(a.r + .8, Math.min(n.far0, n.kit.far)) : stand(q.c, a, null, Math.atan2(-n.d.x, -n.d.z), a.p.y);
    if (i === n.beats.length - 1 && n.eye && !n.kit.hand) { const shy = cover.call(a, { u: () => (n.t - n.start) / q.d, end: true, ok: () => now === n && !n.hit, spot(p, d) { d.copy(n.dir || n.d); p.copy(a.p).addScaledVector(d, -skinOf(a, d)); p.y += Math.min(1.35, a.h * .62); } }); if (shy && !n.kit.far) n.reach += shy; }
    if (n.kit.far && world().solid(a.p.x - n.d.x * n.reach, a.p.y + .9, a.p.z - n.d.z * n.reach)) n.reach = Math.min(n.reach, a.r + 1); me.atk = { c: q.c, a, t: 0, hit: true, n: 9, way: '', quiet: !!n.kit.hand, from: from?.length ? from : undefined }; if (i) snd.whoosh?.(!!(i === n.beats.length - 1));
  }
  // One of the blows before the last: it is felt, but the bill comes at the end.
  function touch(q) {
    const n = now, a = n.a, big = n.kit.heavy ? 1.3 : n.beats.length > 4 ? .55 : .9, p = chest(a).addScaledVector(n.dir, -skinOf(a, n.dir)).clone(); jolt(a, pl.p, q.blow, big, q.left); if (!n.kit.far) crash.hit(p, n.dir, .8 * big, { col: n.kit.col, ground: false }); if (n.kit.hand) return snd.noise?.('bandpass', 260, 1300, .3, .25, 1.6); if (n.kit.far) { a.psiK = 1; if (q.blow === 'crush') ring(a.p, .4, 3, .6, n.kit.col, false); return snd.noise?.('bandpass', 500 + n.i * 160, 200, .4, .2, 2); }
    if (BLOWS[q.blow].spot === 'head') p.y += .35; if (BLOWS[q.blow].spot === 'leg') p.y = a.p.y + .4; pop(p, n.beats.length > 4 ? .5 : .8, n.kit.col, .3); sparks(p, n.dir, n.beats.length > 4 ? 5 : 8, !!n.kit.heavy); snd.hit?.(n.kit.heavy ? .9 : .5); if (n.kit.cam === 'orbit') ring(a.p, .5, 2.6, .5, n.kit.col, false); if (n.kit.heavy) snd.boom?.(.4);
  }
  function land() {
    const { a, key, eye, kit, plan, dir } = now, k = thrown(a) * (plan.force || 1), p = chest(a).addScaledVector(dir, -skinOf(a, dir)).clone(), way = eye && plan.way || 'away'; now.hit = true; a.hang = null; if (!live(a)) return; if (cover.on) { a.stagger = 0; a.open = 0; a.psi = null; a.st = 'hurt'; a.t = 0; a.stay = .5; cover.meet(HURT[key]); me.knockT = 0; return; } a.stagger = 0; a.open = Math.max(a.open || 0, .4); a.asked = true; if (kit.far) { a.psi = null; a.psiK = kit.hand ? 0 : 1; }
    if (kit.hand) { blast(p, dir, a, eye); crash.punch(dir, .16); } else crash.hit(p, dir, eye ? 2.6 : 1.8, { col: kit.col }); if (way === 'down') crash.land(a.p, 1.6); if (!kit.hand) { pop(p, 1.5, kit.col, eye ? .6 : .3); pop(p, .8, '#ffffff', eye ? .4 : .2); } burst(p, kit.heavy ? 34 : 26, kit.col, 10, 5, 1.2); ring(a.p, .4, kit.cam === 'orbit' ? 7 : 5, .5, kit.col, false); if (kit.cam === 'orbit') ring(a.p, .3, 4.4, .7, kit.col, false); snd.hit?.(1); snd.boom?.(kit.heavy ? 1.1 : .9); if (kit.heavy && eye && !pl.fly) { dent(a.p.clone(), 3.4); burst(a.p, 24, '#c9c2b4', 9, 7, 1.7); ring(a.p, .5, 6.5, .6, '#c9c2b4', false); }
    a.p.y = Math.max(a.p.y, now.g); damage(a, HURT[key], pl.p, way, way === 'away' ? k : 1); if (a.st === 'fly' && eye && plan.beats.at(-1).tip) a.spin = 1.35; if (way === 'down' && live(a) && a.st === 'fly') { a.v.set(dir.x * 5 * k, -26, dir.z * 5 * k); a.open = Math.max(a.open, 1.4); } if (!eye) freeze(.13, .3); say(way === 'down' ? 'Into the ground!' : k > 1.6 && a.st === 'fly' ? 'Sent flying!' : 'Great counter'); if (live(a) && way !== 'down') me.chase = { a, n: 0, t: 1 }; if (a.big && live(a)) { a.stay = 1.1; a.open = 1.1; }
  }
  // Out of the open hand: fronts that grow on their way to them, air that is dragged along, and anybody else who stands in it goes too.
  function blast(p, dir, a, film) {
    const o = pl.p.clone().addScaledVector(dir, .95); o.y += 1.28; const d = p.clone().sub(o), l = d.length() || 1; d.divideScalar(l); hush.fire(o, p, now.kit.col); crash.front(p, d, 3.2, '#fff0c8', .5, 1, .03);
    if (world().floor(pl.p.x, pl.p.z, pl.p.y + .5) > pl.p.y - .6) crash.dust(pl.p, 6, { speed: 2.4, size: .8 }); snd.noise?.('lowpass', 1500, 60, film ? .8 : .4, .5); snd.noise?.('bandpass', 300, 1800, .3, .2, 1.4);
    for (const b of [...foes]) if (b !== a && live(b)) { tmp.copy(b.p).sub(pl.p).setY(0); const r = tmp.length(); if (r < 8 && tmp.dot(dir) > r * .75) damage(b, 14, pl.p, 'away', 1.3); }
  }
  return {
    missed, reel, go, near, struck, shaken, get on() { return now; }, get film() { return !!now?.eye; },
    // How much of its speed the world keeps.
    get pace() { if (!now?.eye) return 1; const t = now.t - now.meet - HANG; return t < 0 ? now.hit ? .035 : now.kit.slow : now.chase ? lerp(.5, 1, clamp(t / BACK, 0, 1)) : lerp(.05, 1, clamp(t / BACK, 0, 1) ** 2); },
    // dt: the fight's own time, for those who reel
    tick(dt) { rest -= dt; for (const a of foes) { if (a.missT > 0 && (a.missT -= dt) <= 0) missed(a); if (a.firm > 0) a.firm -= dt; if (a.poiseT > 0 && (a.poiseT -= dt) <= 0) a.poise = 0; if (a.slipT > 0 && (a.slipT -= dt) <= 0) a.slips = 0; } },
    update() {
      const n = now; if (!n) return; if (!live(n.a) && !n.hit) { n.a.hang = null; now = null; me.atk = null; return; } n.t += Math.min(.05, real()); if (n.kit.hand && n.eye && !n.hit) hush.gather(n.t, pl.p, n.t < n.meet - .03); me.safe = Math.max(me.safe, .35); me.buf = 0; const a = n.a, last = n.beats.length - 1;
      while (!n.hit && n.t >= n.beats[n.i].end) { const q = n.beats[n.i]; place(1); if (me.atk) me.atk.t = q.c.at; if (n.i === last) { land(); if (!now) return; } else { touch(q); begin(n.i + 1); } } const q = n.beats[n.i], k = me.atk;
      if (!n.hit) { const u = clamp((n.t - n.start) / q.d, 0, 1); a.t = 0; place(u); if (k) k.t = q.c.at * (n.kit.hand && n.i === last ? Math.min(1, (u / .5) ** 1.5) : n.eye && q.d > .2 ? u < .7 ? .6 * Math.sqrt(u / .7) : lerp(.6, 1, (u - .7) / .3) : u); }
      else if (k) k.t = q.c.at + (n.eye ? Math.min(.03, (n.t - n.meet) * .1) + Math.max(0, n.t - n.meet - HANG) * .5 : n.t - n.meet);
      if (n.t > (n.eye ? n.long : n.meet + .2)) { now = null; me.atk = null; me.buf = 0; me.chainT = .4; if (n.eye) { pl.yaw = pl.face + Math.PI; pl.pitch = -.05; } }
      // You at your place and them at theirs, so far (0 to 1) into this blow.
      function place(u) {
        const e = u * u * (3 - 2 * u), w = lerp(n.w0, q0().w, e), r = lerp(n.far0, n.reach, clamp(u * 1.6, 0, 1) ** .7), c = Math.cos(w), s = Math.sin(w), d = n.d; (n.dir ||= new V()).set(d.x * c - d.z * s, 0, d.z * c + d.x * s); const R = a.beast && !n.kit.far ? Math.max(r, girth(a, Math.atan2(-n.dir.x, -n.dir.z), .05, 1.7) + .22) : r, x = a.p.x - n.dir.x * R, z = a.p.z - n.dir.z * R, W = world(); if (!W.solid(x, a.p.y + .9, z)) { pl.p.x = x; pl.p.z = z; }
        pl.p.y = pl.fly ? lerp(n.y0, n.g, clamp(n.t / .3, 0, 1)) : Math.max(n.g, W.floor(pl.p.x, pl.p.z, n.g + .6)); pl.face = Math.atan2(n.dir.x, n.dir.z); if (a.big || a.d?.fixed || !n.eye) return; const o = q0(); a.p.y = n.g + lerp(n.lift0, o.lift, e); if (o.hold || o.tip) a.hang = { kind: o.hold || 'tip', turn: o.left ? 1 : -1, t: n.t - n.start, long: o.d, u: o.tip && !n.i ? e : 1 }; if (o.hold) a.psiK = n.kit.hand ? 0 : 1;
      }
      function q0() { return n.beats[n.i]; }
    },
    // The pose you were in when the last blow ended, for the next one to start from.
    posed(q, r) { if (now) { now.pose = Float32Array.from(q); now.root = { spin: Math.atan2(Math.sin(r.spin), Math.cos(r.spin)), flip: 0, up: r.up }; } },
    skip() { if (now?.eye) { if (!now.hit) { now.dir ||= now.d.clone(); land(); } if (now) now.a.hang = null; now = null; me.atk = null; } }, clear() { if (now) now.a.hang = null; now = null; rest = 0; },
    // In towards the two of you until it lands, then after whoever goes flying. Every style is seen in its own way.
    frame(cam) {
      const n = now, W = world(), after = clamp((n.t - n.meet) / (HANG + BACK), 0, 1), u = clamp(n.t / n.meet, 0, 1), s = u * u * (3 - 2 * u), kind = n.kit.cam; let R = lerp(1, kind === 'low' ? .8 : .72, s) + .24 * after, turn = 0, up = 0, fov = lerp(56, 46, u) + after * 12;
      if (kind === 'orbit') turn = (n.beats.at(-1).w > 0 ? -1 : 1) * lerp(.55, -.75, s); else if (n.kit.hand) { turn = lerp(.12, -.3, s); R = lerp(1.3, 1.08, s) + .3 * after; if (cam.aspect < .8) R *= 1.85; } else if (kind === 'slide') { turn = lerp(-.38, .38, u); R *= .92; } else if (kind === 'low') { up = lerp(-.55, -.85, s); R *= .74; fov += 4; } else if (kind === 'over') { up = lerp(.1, .75, s); R = lerp(1.25, 1.42, s) + .16 * after; if (cam.aspect < .8) R *= 1.45; }
      const at = r => { tmp.copy(n.eye).sub(n.mid); const c = Math.cos(turn), k = Math.sin(turn), x = tmp.x * c - tmp.z * k, z = tmp.z * c + tmp.x * k; return cam.position.set(n.mid.x + x * r, Math.max(n.mid.y + tmp.y * r + up, W.floor(n.mid.x + x * r, n.mid.z + z * r, n.mid.y) + .28), n.mid.z + z * r); }; at(R); for (let i = 0; i < 6 && blocked(cam.position, n.mid); i++) { if (i === 2) turn = 0; at(R *= .88); }
      // Then you are right behind whoever flies.
      if (n.kit.hand && n.hit && n.t > n.meet + HANG && n.a.st === 'fly' && n.chase !== 0) {
        if (!n.chase) { const e = tmp.copy(n.a.p).addScaledVector(n.dir, -4.6).clone(); e.y += 1.9; n.chase = blocked(e, side.copy(n.a.p).setY(n.a.p.y + 1).clone()) ? 0 : { e, look: n.a.p.clone().setY(n.a.p.y + .9) }; if (n.chase) hush.cut(); }
        if (n.chase) { const c = n.chase, v = clamp((n.t - n.meet - HANG) / BACK, 0, 1), e = tmp.copy(n.a.p).addScaledVector(n.dir, -4.6 - v * 2.4).clone(); e.y = Math.max(e.y + 1.7, W.floor(e.x, e.z, e.y + 1.5) + .5); if (!blocked(e, side.copy(n.a.p).setY(n.a.p.y + 1).clone())) c.e.lerp(e, .5); c.look.copy(n.a.p).y += .9; hush.lines(1 - v * v); cam.position.copy(c.e); cam.up.set(0, 1, 0); cam.lookAt(c.look); const f = (soft() ? 58 : 72 - 8 * v) + (cam.aspect < .8 ? 14 : 0); if (Math.abs(cam.fov - f) > .05) { cam.fov = f; cam.updateProjectionMatrix(); } return; }
      }
      look.copy(n.a.p).setY(n.a.p.y + 1).sub(n.mid).clampLength(0, 9).multiplyScalar(after * .8).add(n.mid); if (n.a.hang || n.kit.far) look.y += (n.a.p.y - n.g) * .45 * (1 - after); cam.up.set(0, 1, 0); cam.lookAt(look); fov = (soft() ? 52 : fov) + (cam.aspect < .8 ? 16 : 0); if (Math.abs(cam.fov - fov) > .05) { cam.fov = fov; cam.updateProjectionMatrix(); }
    }
  };
}
