// Gathering power and letting it go. When most of what you can do is used up, right after a full blast or after a beam struggle, press Blast twice and
// hold it: you stand and draw everything back in, and once you are full it breaks out of you as a shock wave that takes the windows with it.
// The outfitter also sells the explosion: badly hurt, or full after powering up, you curl up and let all of it go at once, on them and on the houses.
// The big ones among them can do that too. A circle shows how far it will reach. Get out of it, get behind a wall, or hit them hard enough to stop it.
import * as THREE from 'three';
import { clamp, lerp } from './core.js';
import { key, btn } from './binds.js';
import { gear } from './shop.js';
import { nameOf } from './riposte.js';
import { Fire, Flame, Storm, fling, gather } from './aura.js';

const V = THREE.Vector3, UP = new V(0, 1, 0), TAU = Math.PI * 2;
const TWICE = .42, LONG = 2.1, REST = 7, FRESH = 9, FULL = 14; // seconds: between the two presses, to fill up, until the next time, how long after a blast you may, and how long you stay full
const AT = 1.35, WIDE = 17, AGAIN = 25, LOW = 35; // the explosion: seconds until it goes off, metres, seconds to the next, and the health below which you may
// Who else can do it. R: how far it reaches, hit: what it takes from you, need: how much you have to do to them to stop it.
const WHO = { warden: { R: 8.5, hit: 22, need: 60 }, elder: { R: 11, hit: 26, need: 85 }, colossus: { R: 14, hit: 30, need: 115 }, captain: { R: 8.5, hit: 21, need: 50 }, soldier: { R: 10.5, hit: 26, need: 75 }, man: { R: 6, hit: 19, need: 45 } };
const WARN = [2.7, 2.35, 2.05], HURT = .42, CALM = 15, GAP = 13; // seconds of warning on Normal, Hard and Brutal; the health at which they do it; or this long without being hit; and between two of them
const HOT = ['#ff3a0c', '#ffd9a0'], BLUE = ['#2f6bff', '#e4f2ff'];

// at(): the wider world, or null under a roof of its own. real(): seconds on the player's watch since the last picture. fell(p, v): brings a tower down.
export function createSurge({ me, pl, foes, live, hard, all, world, base, plan, open, grade, focus, snd, soft, near3, hint, say, freeze, burst, pop, ring, damage, hurt, bang, dent, fell, clearShot, minded, wound, busy, mach, real, shots, tier, tint, puff, hue = () => HOT, over = () => false }) {
  let up = null, nova = null, tap = -9, clock = 0, rest = 0, wait = 0, gap = 6, told = 0, nags = 0, taught = 0, heads = 0, warned = 0, film = 0, was = false, tipT = 0, flung = 0; const tmp = new V(), o = new V(), walls = [];
  const flames = Array.from({ length: 3 }, () => { const f = new Flame(); all.add(f.g); return f; }), fires = Array.from({ length: 3 }, () => { const f = new Fire(); all.add(f.m); return f; }), storm = new Storm(), outer = new Flame(); all.add(storm.g, outer.g); let fireN = 0;
  const off = () => pl.p.y - world().floor(pl.p.x, pl.p.z, pl.p.y + .3), W2 = a => a.man && !a.d.hard ? null : WHO[a.kind];
  // How much there is to win back: at least two things on their way, or a big blast or a struggle just behind you.
  const spent = () => (me.cool.shock > .8) + (me.cool.rubble > .8) + (me.cool.blast > .8) + (mach.charge() < .9) + (focus.store < .3);
  const free = () => !up && !nova && !busy() && !focus.prompt && me.stun <= 0 && !me.tower && !me.lunge, may = () => rest <= 0 && (me.spent > 0 || spent() > 1);
  const chest = () => o.copy(pl.p).setY(pl.p.y + 1);

  /* ---- yours ---- */
  // With a gun, quick taps shoot or reload. Only holding the second press powers up.
  let later = 0; function press(gun) { const twice = clock - tap < TWICE; tap = twice ? -9 : clock; if (twice && free() && may()) gun ? later = .24 : begin(); }
  function begin() {
    up = { k: 0, t: 0, beat: 0, cool: { ...me.cool }, mach: 1 - mach.charge(), focus: 1 - focus.store, power: 1 - me.power }; me.charge = 0; me.want.blast = false; me.atk = me.chase = null; me.str = ''; me.buf = 0; me.safe = Math.max(me.safe, .45); say('Powering up');
    ring(pl.p, .4, 3.6, .5, tint()[0], false); for (const a of foes) if (live(a) && !a.big && !a.nova && !a.rise && !a.beam && a.st !== 'fly' && a.p.distanceTo(pl.p) < 3.4 + a.r) { a.st = 'hurt'; a.t = 0; a.stay = .6; a.move = ''; tmp.copy(a.p).sub(pl.p).setY(0).normalize(); a.v.x = tmp.x * 9; a.v.z = tmp.z * 9; }
    snd.boom?.(.4); snd.notes?.([[70, 300, 0, LONG]], 'sawtooth', .05); snd.noise?.('bandpass', 260, 1300, LONG, .22, .8); if (told++ < 2) hint(near3('Keep holding Blast until you are full. A hard blow stops you.', `Keep holding ${key('blast')} until you are full. A hard blow stops you.`, `Keep holding ${btn('blast')} until you are full. A hard blow stops you.`), 3);
  }
  function drink(dt, held) {
    const d = dt / LONG, u = up; if (!held) { up = null; rest = 2; return say('Part of the way'); } u.t += dt; u.k = Math.min(1, u.k + d); for (const c in u.cool) me.cool[c] = Math.max(0, me.cool[c] - d * u.cool[c]); mach.fill(d * u.mach); focus.fill(d * u.focus); me.power = Math.min(1, me.power + d * u.power * .5); me.atk = me.chase = null; me.buf = 0;
    if ((u.beat -= dt) <= 0) { u.beat = .42; ring(pl.p, 3.4 + u.k * 1.6, .5, .4, tint()[0], false); if (!soft()) freeze(0, .05 + .07 * u.k); } lifts(dt, pl.p, 3.4, 46 * u.k + 10); if (u.k >= 1) filled();
  }
  // Grit that leaves the ground around somebody.
  function lifts(dt, p, R, n) { if (Math.random() > dt * n * (soft() ? .5 : 1)) return; const a = Math.random() * TAU, l = .7 + Math.random() * R; burst(tmp.set(p.x + Math.sin(a) * l, world().floor(p.x, p.z, p.y + .4) + .1, p.z + Math.cos(a) * l), 1, '#c9c2b4', .4, 9, 1.1); }
  function filled() {
    up = null; rest = REST; me.spent = me.warpC = 0; me.lit = FULL; for (const c in me.cool) me.cool[c] = 0; mach.fill(1); focus.fill(1); if (heads++ < 3 && !(gear.nova && taught < 2)) hint(!gear.over ? `Full power for ${FULL} seconds. Blast as often as you like. The outfitter teaches the Overdrive blast, under Equip.` : near3(`Full power for ${FULL} seconds. Hold Blast and tap Punch to let it all go in one beam.`, `Full power for ${FULL} seconds. Hold ${key('blast')} and press ${key('punch')} to let it all go in one beam.`, `Full power for ${FULL} seconds. Hold ${btn('blast')} and press ${btn('punch')} to let it all go in one beam.`), 4.5); me.safe = Math.max(me.safe, 1); flung = .75; const p = chest().clone(), d = new V(Math.sin(pl.face), 0, Math.cos(pl.face)); say('Full power');
    if (open()) { mach.shoot('surge', p, d, 1.5, 5.8, [[.45, .35, 2], [.8, .8, 1.8], [1.3, .5, 1.1], [2.3, 1.4, .4]], .15); mach.burst(p, d, { far: 32, rays: 48, col: tint()[1] }); } else ring(pl.p, .5, 11, .6, tint()[1], false);
    ring(pl.p, .5, 8, .5, tint()[0], false); burst(p, 24, tint()[1], 10, 6, 1.2); if (off() < 1.2) walls.push({ t: .35, dent: 2.6 }); snd.boom?.(1); snd.noise?.('lowpass', 1600, 60, .9, .45); freeze(.02, .3); for (const a of [...foes]) if (live(a) && a.p.distanceTo(pl.p) < 7.5 + a.r) damage(a, 14, p, 'away', 1.3);
    if (gear.nova && taught++ < 2) hint(near3('You are full. Tap Explode to let all of it go.', `You are full. ${key('nova')} lets all of it go, or hold ${key('blast')} and press ${key('kick')}.`, `You are full. Hold ${btn('blast')} and press ${btn('kick')} to let all of it go.`), 4);
  }
  const ready = () => gear.nova && wait <= 0 && (me.hp < LOW || me.lit > 0);
  // quiet: another move was meant if this one is not to be had.
  function go(quiet) {
    if (!ready() || !up && !free()) { if (!quiet && !nova) hint(!gear.nova ? 'The outfitter sells the explosion.' : wait > 0 ? `You need ${Math.ceil(wait)} more seconds for that.` : me.hp >= LOW && !(me.lit > 0) ? 'That takes full power, or your last strength. Power up first.' : 'Not now.', 2.2); return false; }
    up = null; me.charge = 0; me.want.blast = false; me.atk = me.chase = null; me.str = ''; me.buf = 0; nova = { t: 0, off: false, film: false }; me.safe = Math.max(me.safe, 3); const c = chest().clone(); if (open()) nova.film = mach.shoot('nova', c, new V(Math.sin(pl.face), 0, Math.cos(pl.face)), 3, 11, [[.3, .8, 2], [.75, 1.6, 1.9], [1.25, 2.4, 1.3], [2.3, 3.4, .6]], .12, AT); say('Explosion'); snd.warn?.(); snd.notes?.([[48, 420, 0, AT]], 'sawtooth', .08); snd.noise?.('bandpass', 180, 2200, AT, .35, .9); return true;
  }
  function run(dt, r) {
    const n = nova; n.t += r; me.safe = Math.max(me.safe, .6); me.atk = me.chase = null; me.buf = 0; if (!n.off) { lifts(r, pl.p, 5, 34); if ((n.beat = (n.beat || 0) - r) <= 0) { n.beat = .36; ring(pl.p, 7, .6, n.film ? .06 : .38, tint()[0], false); } if (n.t >= AT) { n.off = true; loose(); } } else if (n.t > AT + .95) nova = null;
  }
  function loose() {
    const p = chest().clone(), k = gear.blast, c = tint(); wait = AGAIN; me.lit = me.power = me.spent = 0; me.safe = Math.max(me.safe, 1.2); flung = 1; blow(p, WIDE, c, 48, 64); for (const s of shots) if (s.life > 0 && !s.mine) s.life = 0;
    let n = 0; for (const a of [...foes]) { const d = a.p.distanceTo(pl.p) - a.r; if (!live(a) || d > WIDE) continue; if (a.guard > 0) a.guard = Math.min(a.guard, 3); stopIt(a, true); damage(a, lerp(180, 95, clamp(d / WIDE, 0, 1)) * k, p, 'away', 2.1); if (a.big && live(a)) a.open = Math.max(a.open || 0, 1.4); n++; } if (n) say(n > 1 ? `Explosion, ${n} hit` : 'Explosion'); tear(p, WIDE, 7, true); if (off() < 3) walls.push({ t: .5, dent: 5 });
  }

  /* ---- what it does to the place ---- */
  function blow(p, R, c, far, rays) { const f = fires[fireN++ % fires.length]; f.go(p, R * .92, 1.25, c[0], c[1], c.rain); ring(p, .8, R, .7, c[1], false); ring(p, .4, R * .7, .5, c[0], false); burst(p, 46, c[0], 17, 11, 1.9); burst(p, 20, c[1], 12, 14, 1.4); pop(p, 5, c[1], .5); snd.boom?.(1); snd.noise?.('lowpass', 2200, 45, 1.7, .6); snd.noise?.('bandpass', 700, 120, 1.1, .3, .7); if (open()) { mach.burst(p, new V(0, 0, 1), { far, rays, k: 1, col: c[1] }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; puff(new V(p.x + Math.sin(a) * R * .4, p.y, p.z + Math.cos(a) * R * .4)); } } freeze(.05, .5); }
  // The shockwave: the same thing small. A ball of your own fire and a front that runs out from you. It leaves the windows alone.
  function pulse(R, p = chest().clone(), c = tint(), feet = pl.p) { const f = fires[fireN++ % fires.length]; f.go(p, R * .68, .7, c[0], c[1], c.rain); ring(feet, .5, R, .45, c[0], false); ring(feet, .2, R * .75, .55, c[1], false); burst(p, 20, c[0], 11, 6, 1.2); burst(tmp.copy(feet).setY(feet.y + .3), 14, feet !== pl.p || off() < 1.2 ? '#c9c2b4' : c[1], 9, 4); pop(p, 2.4, c[1], .3); snd.noise?.('lowpass', 1500, 60, .6, .35); if (open()) mach.burst(p, new V(0, 0, 1), { far: R * 1.45, rays: 0, k: .8, col: c[1] }); }
  // The fronts it reaches, nearest first, and for the biggest one also a tower.
  function tear(p, R, most, tower) {
    if (!open()) return; const W = world(), l = []; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + Math.random() * .2, x = Math.sin(a), z = Math.cos(a), y = p.y + (i & 1 ? 5.5 : 1.2); for (let s = 1; s < R; s += .5) { if (!W.solid(p.x + x * s, y, p.z + z * s)) continue; const e = new V(p.x + x * s, y, p.z + z * s), n = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([u, v]) => new V(u, 0, v)).filter(n => n.x * x + n.z * z < -.2 && !W.solid(e.x + n.x * 1.4, y, e.z + n.z * 1.4)).sort((q, w) => q.x * x + q.z * z - w.x * x - w.z * z)[0]; if (n && l.every(q => q.e.distanceTo(e) > 4)) l.push({ e, n, s }); break; } }
    l.sort((a, b) => a.s - b.s); l.slice(0, most).forEach((q, i) => walls.push({ ...q, t: .05 + q.s / 60 + i * .03 })); if (tower && l[0]) walls.push({ ...l[0], t: .55, fall: l });
  }
  function crumble(dt) { for (let i = walls.length - 1; i >= 0; i--) { const w = walls[i]; if ((w.t -= dt) > 0) continue; walls.splice(i, 1); if (w.dent) dent(w.at || pl.p, w.dent); else if (w.fall) w.fall.some(q => fell(q.e.clone().addScaledVector(q.n, -1.6), q.n.clone().multiplyScalar(-60))); else bang(w.e, w.n, 1.5 + Math.random() * .7); break; } }

  /* ---- theirs ---- */
  function starts(a, far) {
    const w = W2(a); if (!w || a.st !== 'chase' || gap > 0 || a.beam || a.open > 0 || a.t < .25 || a.air && !a.swat || a.hp <= 0 || nova || up?.k > .8 || busy() || focus.prompt || far > w.R + 3 || foes.some(b => b.nova || b.rise) || plan().quiet) return false;
    const low = !a.blown && a.hp < a.d.hp * HURT, calm = grade() > 0 && a.calm > CALM; if (!low && !calm) return false; if (low) a.blown = true; a.calm = 0; if (Math.random() > (low ? .75 + .12 * grade() : .5)) return false; return start(a);
  }
  function start(a) {
    const w = W2(a) || WHO.warden, g = grade(); a.st = 'wind'; a.t = 0; a.move = 'nova'; a.mark = null; a.v.multiplyScalar(.2); a.stay = WARN[g] + (a.big ? .3 : 0); a.asked = true; a.nova = { took: 0, w, beat: 0, need: w.need * (tier()?.hp || 1) }; a.ring = ring(a.p, .2, w.R, a.stay, '#ff3a1c', true); const name = nameOf(a); say('Get clear!'); snd.warn?.(); snd.notes?.([[55, 380, 0, a.stay]], 'sawtooth', .07); snd.noise?.('bandpass', 200, 1500, a.stay, .25, .9);
    if (warned++ < 3) hint(`${name} is gathering everything it has! Get out of the circle or behind a wall, or hit it hard enough to stop it.`, 4); return true;
  }
  // Not this time. blown: because something else blew it away.
  function stopIt(a, blown) { if (!a.nova) return; a.nova = null; if (a.ring) { a.ring.life = 0; a.ring = null; } gap = GAP * .6; if (blown) return; tmp.copy(a.p).setY(a.p.y + a.h * .6); burst(tmp, 24, HOT[1], 8, 6, 1.2); pop(tmp, 2.2, HOT[1], .35); snd.crack?.(); focus.fill(.15); say('Explosion stopped'); }
  // A blow while they gather. True: they do not even flinch.
  function took(a, n) { const w = a.nova; if (!w) return false; w.took += n; if (w.took < w.need) return true; stopIt(a); a.st = 'hurt'; a.t = 0; a.stay = a.open = 1.5; a.move = ''; return false; }
  function theirs(a, dt) {
    const n = a.nova; if (!n) return false; if (a.st !== 'wind' || a.move !== 'nova' || a.hp <= 0) { stopIt(a, a.hp <= 0); return false; } a.v.multiplyScalar(1 - Math.min(1, dt * 7)); lifts(dt, a.p, n.w.R * .5, 26); if (a.t < a.stay) return true;
    const p = a.p.clone().setY(a.p.y + a.h * .5), R = n.w.R, d = p.distanceTo(chest()), hit = d < R + .4 && clearShot(a); a.nova = null; a.ring = null; gap = GAP; a.calm = 0; a.st = 'hurt'; a.t = 0; a.stay = a.open = 1.8; a.move = ''; a.wary = 1.8;
    if (open() && film <= 0 && d < R * 2.4 && mach.shoot('surge', p, chest().clone().sub(p).setY(0).normalize(), 1.15, R * .55 + 5 + a.h, [[1.2, 1.5, 2], [.8, 2.5, 1.7], [2, 2, 1.5], [2.7, 4, .8]], .16)) film = 20; blow(p, R, HOT, R * 2, 26); dent(a.p, 2.4 + R * .14); tear(p, R, a.big ? 4 : 2, false); for (const q of minded()) if (q.hp > 0 && q.p.distanceTo(p) < R) wound(q, 20); if (hit) hurt(n.w.hit * lerp(1, .65, clamp(d / R, 0, 1)), a.p, 22); return true;
  }

  return {
    full: FULL, tear, pulse,
    // Somebody is about to fill up, so you may as well, for so many seconds.
    free(s) { rest = 0; me.spent = Math.max(me.spent || 0, s); was = true; tipT = s; },
    // Two full powers have met and one of them burst: the widest explosion there is, the fronts all round, and holes in the street. inn: under a roof, where it stays small.
    ruin(p, R, most, tower, c = tint()) { const k = open() ? 1 : .5; blow(p, R * k, c, R * 2.4, 70); fires[fireN++ % fires.length].go(p, R * k * .55, 1.7, c[0], c[1], c.rain); tear(p, R, most, tower); const f = world().floor(p.x, p.z, p.y + .5); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + Math.random(), l = i ? R * (.2 + Math.random() * .25) : 0; walls.push({ t: .08 + i * .13, dent: i ? 2.6 + Math.random() * 1.4 : 6, at: new V(p.x + Math.sin(a) * l, f, p.z + Math.cos(a) * l) }); } if (open()) for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; puff(new V(p.x + Math.sin(a) * R * .6, f + 1, p.z + Math.cos(a) * R * .6)); } snd.noise?.('lowpass', 900, 30, 2.8, .6); freeze(.06, .6); },
    get can() { return free() && may(); }, get tapOpen() { return clock - tap < TWICE; }, press, go, pulse, starts, theirs, took, stopIt, start, get up() { return up; }, get nova() { return nova; }, shots, get holds() { return !!up || !!nova || over(); }, get ready() { return ready() && !nova; }, get wait() { return wait; }, set wait(v) { wait = v; }, set gap(v) { gap = v; }, set film(v) { film = v; }, get tip() { return tipT > 0 && free() && may(); },
    // How bright your own flame is.
    get glow() { return nova ? nova.off ? lerp(1.5, .2, clamp((nova.t - AT) / .9, 0, 1)) : .6 + nova.t / AT * .95 : up ? .8 + up.k * .8 : flung > 0 ? 1.2 : me.lit > 0 ? .5 * clamp(me.lit / 3, .3, 1) : 0; },
    // A blow lands on you while you gather. True: you stand firm.
    shrug(n) { if (nova || over()) return true; if (!up) return false; if (n < 12) { up.k = Math.max(0, up.k - .1); return true; } up = null; rest = 1.5; say('Broken off'); return false; },
    // held: Blast is down
    update(dt, held) {
      const r = real(); clock += dt; rest -= dt; wait -= r; gap -= dt; film -= r; tipT -= dt; me.spent = Math.max(0, (me.spent || 0) - dt); me.lit = Math.max(0, (me.lit || 0) - dt); flung = Math.max(0, flung - r); for (const a of foes) if (live(a)) a.calm = a.pop > .9 ? 0 : (a.calm || 0) + dt; crumble(dt);
      const m = may() && !up && !nova; if (m && !was) { tipT = 5; if (told < 2 && !(me.lit > 0) && nags++ < 4 && !focus.prompt) hint(near3('Spent? Tap Blast twice and hold it to power up again.', `Spent? Press ${key('blast')} twice and hold it to power up again.`, `Spent? Press ${btn('blast')} twice and hold it to power up again.`), 4); } was = m; if (later > 0) { if (!held) later = 0; else if ((later -= r) <= 0 && free() && may()) begin(); } if (nova) run(dt, r); else if (up) drink(dt, held);
    },
    // True while you stand still for it.
    drive(dt, v) { if (!up && !nova) return false; const k = 1 - Math.min(1, dt * 9); v.x *= k; v.z *= k; if (pl.fly) v.y *= k; else if (!pl.ground) v.y = Math.max(v.y, -1); return true; },
    pose(q) { if (nova && !nova.off) { gather(q, Math.min(1, nova.t * 5), clock + nova.t, clamp((nova.t - .55) / .5, 0, 1)); return true; } if (nova || flung > 0 && !me.atk && me.dash <= 0) { fling(q, 1, clock); return true; } if (up) { const w = up.k * up.k; gather(q, Math.min(1, up.t * 6), clock); q[11] -= .4 * w; q[16] -= .35 * w; q[1] += .3 * w; q[4] -= .3 * w; q[2] = q[5] = lerp(q[2], -1.2, w); q[25] = Math.max(q[25], w); me.rise = off() < 1 ? .3 * w * (.85 + .15 * Math.sin(clock * 3)) : 0; if (me.rise > .05) { q[10] *= 1 - w; q[18] = q[19] = .6 * w; } return true; } /* the chest opens, the head goes back and the feet leave the ground */ return false; },
    draw(dt, r, cam) {
      { const c = tint(), k = nova ? nova.off ? 0 : 1 : up ? .45 + .55 * up.k : flung > 0 ? .9 : me.lit > 0 ? .3 * clamp(me.lit / 3, .3, 1) : 0, d = Math.max(0, off()); storm.tint(...c, c.rain); outer.tint(...c, c.rain); storm.show(r, pl.p, k, up ? up.k : 1, d, soft()); outer.show(r, pl.p, 2.3, .95, up ? .25 + .55 * up.k : flung > 0 ? .8 : 0, pl.v, cam, soft()); }
      const s = soft(), rank = a => a.nova || a.rise ? 2 : a.lit > 0 ? 1 : 0, l = foes.filter(a => live(a) && (a.nova || a.rise || a.lit > 0 || a.second)).sort((a, b) => rank(b) - rank(a)); flames.forEach((f, i) => { const a = l[i]; if (!a) return f.hide(); const power = a.rise || a.lit > 0; if (f.a_ !== a || f.pow !== power) { if (f.a_ !== a) f.hide(); f.a_ = a; f.pow = power; const [x, y] = power ? hue(a) : a.kind === 'stalker' ? ['#4a4cff', '#dfe4ff'] : HOT; f.tint(x, y); } f.show(a.rise ? Math.max(dt, r * .7) : dt, a.p, a.h * (a.man || a.jet ? a.d.size : 1), a.r * (a.big ? .8 : 1), a.nova || a.rise ? .45 + .85 * clamp(a.t / a.stay + (a.rise?.real || 0) * .15, 0, 1) : a.lit > 0 ? .62 * clamp(a.lit / 3, .35, 1) : .28, a.v, cam, s); }); for (const f of fires) f.show(Math.max(dt, r * .8), s);
    },
    clear() { up = nova = null; later = 0; walls.length = 0; tap = -9; flung = 0; gap = 6; tipT = 0; was = true; me.lit = me.spent = 0; for (const a of foes) a.nova = null; for (const f of flames) f.hide(); storm.hide(); outer.hide(); for (const f of fires) { f.long = 0; f.m.visible = false; } }
  };
}
