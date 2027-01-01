// Beat on somebody for long enough and they may let their power go all at once: a shockwave that throws you off them. The stronger they are, the likelier.
// You see it coming. Get away, or answer with your own shockwave: the two meet, stand against each other like two bubbles, and it is settled by keys.
import * as THREE from 'three';
import { clamp, lerp } from './core.js';
import { key, btn } from './binds.js';
import { pose } from './kata.js';
import { Dome } from './aura.js';
import { armsOf, bendArm } from './grapple.js';
import { nameOf } from './riposte.js';

const V = THREE.Vector3, PI = Math.PI, flat = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
// odds: how likely each blow of a combo sets it off, from the third on. R: how far it reaches, hit: what it takes from you. People go by their health, see `who`.
const WHO = { blade: { odds: .06, R: 4, hit: 9 }, stalker: { odds: .07, R: 4.2, hit: 10 }, shield: { odds: .06, R: 4, hit: 9 }, rifle: { odds: .03, R: 3.8, hit: 8 }, outlaw: { odds: .03, R: 3.8, hit: 8 }, brood: { odds: .04, R: 4, hit: 9 }, ram: { odds: .1, R: 5, hit: 12 }, hulk: { odds: .14, R: 5.5, hit: 13 }, warden: { odds: .14, R: 5.5, hit: 13 }, captain: { odds: .18, R: 5.5, hit: 13 }, elder: { odds: .2, R: 6.5, hit: 15 }, soldier: { odds: .23, R: 6, hit: 15 }, colossus: { odds: .26, R: 8, hit: 18 } };
const FROM = 3, MORE = .15, MOST = .45, PAUSE = 4; // the first blow that may do it, how much likelier each one after it makes it, the most it can be, and seconds without a blow until they start again
const WARN = [.62, .54, .46], GAP = [7, 5.5, 4], OWN = 9, ASK = [1.15, 1, .85]; // on Normal, Hard and Brutal: from the sign to the wave, between two of them, seconds to answer. OWN: until the same one can again
const DUEL = .3, REST = 22; // how likely such a wave can become a struggle of shockwaves at all, and seconds between two struggles. The rest you dash away from, or your own wave cancels it
const TAIL = 1.15, BRACE = pose({ aL: -1.42, sL: .52, eL: -.32, aR: -1.42, sR: -.52, eR: -.32, tL: -.86, kL: .95, tR: .66, kR: .12, oL: .16, oR: -.16, bob: -.2, lean: .3, turn: 0, side: 0, nod: -.16, look: 0, fR: .55, gL: 0, gR: 0, shout: .6 });

export function createBacklash({ me, pl, live, foes, world, plan, grade, hard, focus, surge, snd, soft, films, near3, hint, say, freeze, burst, pop, ring, dent, damage, hurt, body, front, inside, busy, add, clearShot, tint, hue, cheer, spend }) {
  const domes = [new Dome(), new Dome()]; for (const d of domes) add(d.g); const F = new V(), S = new V(), M = new V(), tmp = new V(), look = new V(), at = new V(), lens = new V();
  let now = null, rest = 0, gap = 3, told = 0, taught = 0, tail = null, wins = 0; const tall = a => a.h * (a.jet ? a.d.size : 1), turn = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
  function who(a) { if (!a.man) return WHO[a.kind]; const k = clamp((a.d.hp - 90) / 650, 0, 1); return { odds: lerp(.05, .2, k), R: a.big ? 5.5 : 4.4, hit: lerp(8, 14, k) }; }
  const odds = a => { const w = who(a); return w ? Math.min(MOST, w.odds * [.85, 1, 1.2][grade()] * (a.lit > 0 ? 1.5 : 1) * (a.boss ? 1.3 : 1) * (a.hp < a.d.hp * .4 ? 1.25 : 1) * (a.stagger > 0 ? .5 : 1) * (1 + MORE * Math.max(0, (a.beat || 0) - FROM))) : 0; };

  /* ---- they have had enough ---- */
  // One of your blows has landed. may: it is one they can answer, not one that sends them flying. True: it was one too many.
  function fed(a, may) {
    a.beat = (a.beat || 0) + 1; a.beatT = PAUSE; if (!may || a.beat < FROM || gap > 0 || a.backT > 0 || a.beam || a.grab || a.d.fixed || a.st === 'fly' || a.st === 'down' || a.st === 'led' || busy() || focus.prompt || plan().quiet || foes.some(b => b.nova || b.rise) || Math.random() > odds(a)) return false; return start(a);
  }
  // It counts as an explosion about to happen, so everything that leaves those alone leaves this alone too.
  function start(a) {
    const w = who(a) || WHO.warden, g = grade(); a.st = 'wind'; a.t = 0; a.move = 'nova'; a.mark = a.rip = null; a.v.multiplyScalar(.2); a.asked = true; a.stagger = a.open = a.held = a.beat = 0; a.prey = null; a.stay = WARN[g] + (a.big ? .1 : 0); a.nova = { wave: true, w, took: 0, need: 1e9, tries: 0, asked: false, duel: rest <= 0 && Math.random() < DUEL }; a.ring = ring(a.p, .3, w.R, a.stay, hue(a)[0], true); a.backT = OWN; gap = GAP[g];
    say('Pushing back!'); snd.warn?.(); snd.notes?.([[70, 260, 0, a.stay]], 'sawtooth', .06); burst(tmp.copy(a.p).setY(a.p.y + a.h * .5), 12, hue(a)[1], 5, 5); return true;
  }
  const open = () => foes.find(a => a.nova?.wave && live(a) && a.p.distanceTo(pl.p) < a.nova.w.R + 1.5) || null;
  // One of them, from the sign to the wave. False: something else happened to them.
  function run(a, dt) {
    const n = a.nova; if (!n?.wave) return false; if (a.st !== 'wind' || a.move !== 'nova' || a.hp <= 0) { off(a); return false; } a.v.multiplyScalar(1 - Math.min(1, dt * 7)); a.face = turn(a.p, pl.p); const d = a.p.distanceTo(pl.p);
    if (!n.duel && !n.told && told < 3) { n.told = true; told++; hint(near3(`${nameOf(a)} lets go of a shockwave to throw you off! Dash away.`, `${nameOf(a)} lets go of a shockwave to throw you off! ${key('dash')} gets you away, and ${key('shock')} at the right moment cancels it.`, `${nameOf(a)} lets go of a shockwave to throw you off! ${btn('dash')} gets you away.`), 3.5); }
    if (n.duel && !n.asked && n.tries++ < 20 && d < n.w.R + .5 && me.stun <= 0 && !busy()) { n.asked = focus.offer(1, () => { if (a.nova === n) meet(a); }, { save: 'Push back!', done: 'Shock on shock!', badge: 'Shock', real: ASK[grade()], skip: ['dash', 'fly', 'style', 'rubble'] }); if (n.asked && told++ < 3) hint(near3(`${nameOf(a)} lets go of a shockwave! Tap the ring to meet it with yours, or dash away.`, `${nameOf(a)} lets go of a shockwave! ${key('shock')} meets it with yours, ${key('dash')} gets you away.`, `${nameOf(a)} lets go of a shockwave! Meet it with yours, or dash away.`), 3.5); }
    if (me.dashed > 0 && !n.fled && d < n.w.R + 1.5) { n.fled = true; if (n.asked && focus.prompt?.save) focus.drop(); n.asked = true; a.stay = Math.min(a.stay, a.t + .16); me.safe = Math.max(me.safe, .5); } if (n.asked && focus.prompt?.save && d > n.w.R + 1.5) focus.drop(); if (a.t < a.stay) return true;
    if (n.asked && focus.prompt?.save) focus.drop(); off(a); a.st = 'chase'; a.t = 0; a.cd = .6; a.wary = 1; a.tough = .8; wave(a, n.w.R); if (d < n.w.R + .4 && clearShot(a) && !hurt(n.w.hit, a.p, 17) && n.fled) say('Got clear'); return true;
  }
  function off(a) { a.nova = null; if (a.ring) { a.ring.life = 0; a.ring = null; } }
  function wave(a, R) { const p = a.p.clone().setY(a.p.y + Math.min(a.h * .5, 2)); surge.pulse(R, p, hue(a), a.p); snd.boom?.(.8); if (a.p.y - world().floor(a.p.x, a.p.z, a.p.y + .4) < 1) dent(a.p, 2 + a.r * .5); freeze(.03, .22); }

  // Your wave and theirs, and no struggle: both are gone, and so is a step of ground between you.
  function cancel(a) {
    off(a); spend(); a.st = 'hurt'; a.t = 0; a.stay = .5; a.move = ''; a.wary = 1; tmp.copy(a.p).sub(pl.p).setY(0).normalize(); a.v.copy(tmp).multiplyScalar(a.big ? 2 : 6); me.knock.copy(tmp).multiplyScalar(-5); me.knockT = .12; me.safe = Math.max(me.safe, .4); M.copy(pl.p).lerp(a.p, .5).setY(pl.p.y + 1.1); surge.pulse(3.4); pop(M, 1.7, '#ffffff', .25); burst(M, 16, tint()[1], 8, 5); snd.boom?.(.7); freeze(.04, .16); say('Waves cancel out'); return true;
  }

  /* ---- wave against wave ---- */
  function meet(a) {
    if (!a || now) return false; off(a); focus.drop(); spend(); rest = REST; const h = tall(a), Ry = 2, Rh = clamp(h * .8, 2, 5.2), f = turn(pl.p, a.p), W = world(), c = tint(), both = me.lit > 0 && a.lit > 0; me.atk = me.chase = me.lunge = null; me.str = ''; me.buf = me.dash = me.duck = me.charge = me.holdP = me.stun = me.knockT = me.reelT = me.cast = 0; me.want.blast = false; pl.v.set(0, 0, 0); tail = null;
    let D = Math.max(.82 * (Ry + Rh), a.r + 2.2); const best = D, floor = W.floor(a.p.x, a.p.z, a.p.y + .6), base = a.p.y - floor < .7 ? floor : a.p.y; F.set(Math.sin(f), 0, Math.cos(f)); const far = Math.max(1.2, a.p.distanceTo(pl.p)); for (let l = far; l <= best; l += .2) { const x = a.p.x - F.x * l, z = a.p.z - F.z * l; if (W.solid(x, base + 1, z) || base === floor && Math.abs(W.floor(x, z, base + .6) - base) > .5) { D = Math.max(far, l - .4); break; } } // as far apart as there is room for
    now = { a, t: 0, u: 0, want: 0, step: 'meet', next: 1.05, done: 0, miss: 0, tries: 0, f, D, Ry, Rh, base, floor, up: clamp(h * .5 - .95, 0, 2), at: pl.p.clone(), both, all: clamp((a.kind === 'colossus' || a.kind === 'soldier' || a.boss ? 5 : hard(a) ? 4 : 3) + (a.lit > 0) - (me.lit > 0), 3, 6), from: Float32Array.from(body().pose), arms: armsOf(a), view: 0, viewT: 0, eyes: null, push: 0, c: [c[0], c[1]] };
    a.lead = () => now?.a === a; a.st = 'led'; a.t = 0; a.move = ''; a.mark = a.rip = a.grab = a.beam = null; a.dodge = null; a.duck = a.blockT = a.open = a.stagger = 0; a.air = true; a.thrown = false; a.v.set(0, 0, 0); a.grip = { tilt: 0, fast: 20, pose: q => stands(q, true), arms: now.arms?.bones ? reaches : null }; if (a.jet?.gun) { const j = a.jet; now.kit = [j.gun.visible, j.wall.visible, j.plate.visible]; j.gun.visible = j.wall.visible = j.plate.visible = false; }
    domes[0].tint(c[0], c[1], c.rain); domes[1].tint(...hue(a)); set(0); now.eyes = films() && !body().first ? seats() : null; if (now.eyes && !now.eyes.length) now.eyes = null; for (const b of foes) if (b !== a && !b.far && live(b) && !b.big && !b.d.fixed && b.p.distanceTo(M) < D * .5 + 3) { (now.crowd ||= []).push(b); if (['chase', 'wind', 'strike'].includes(b.st) && !b.beam) { b.st = 'hurt'; b.t = 0; b.stay = .8; b.move = ''; } }
    freeze(.05, .24); pop(M, 2.2, '#ffffff', .3); burst(M, 26, c[1], 9, 6, 1.1); surge.pulse(4.6); snd.boom?.(1); snd.noise?.('bandpass', 260, 1200, 2.4, .32, .7); snd.notes?.([[58, 88, 0, 3]], 'sawtooth', .05); say('Shock against shock'); cheer?.(3); hint(taught++ < 3 ? 'The two waves stand against each other. Hit the keys as they light up and push!' : 'Push!', taught < 4 ? 3.5 : 1.5); return true;
  }
  // Where both stand, and where the waves touch: closer to whoever is losing.
  function set(k) {
    const h = now, a = h.a, u = h.u, W = world(), go = flat(k), s = soft() ? .3 : 1; F.set(Math.sin(h.f), 0, Math.cos(h.f)); S.set(F.z, 0, -F.x); const slide = u * .45, x = a.p.x, z = a.p.z; h.hx ??= x; h.hz ??= z; const px = h.hx + F.x * Math.max(0, slide), pz = h.hz + F.z * Math.max(0, slide); if (!W.solid(px, h.base + 1, pz)) { a.p.x = px; a.p.z = pz; } a.p.y = h.base; a.v.set(0, 0, 0); a.face = h.f + PI;
    const yx = h.hx - F.x * (h.D - Math.min(0, slide)), yz = h.hz - F.z * (h.D - Math.min(0, slide)), ok = !W.solid(yx, h.base + 1, yz); if (ok || k < 1) { pl.p.x = lerp(h.at.x, yx, go); pl.p.z = lerp(h.at.z, yz, go); } pl.p.y = lerp(h.at.y, h.base === h.floor ? W.floor(pl.p.x, pl.p.z, h.base + .7) : h.base, go); pl.v.set(0, 0, 0); if (h.base > h.floor) pl.ground = false; pl.face = h.f;
    const D = h.D, half = D * h.Ry / (h.Ry + h.Rh), q = Math.sin(h.t * 31) * .012 * s, seam = clamp(half + u * (u > 0 ? (D - half) * .55 : half * .5) + q, .55, D - .4); h.seam = seam; M.copy(pl.p).addScaledVector(F, seam).setY(h.base + 1.25 + h.up * .6);
  }
  function stands(q, theirs) { const h = now; if (!h) return; const u = theirs ? -h.u : h.u, s = (soft() ? .3 : 1) * .016, b = Math.sin(h.t * 39 + (theirs ? 2 : 0)) * s; for (let i = 0; i < 26; i++) q[i] = BRACE[i]; if (h.base > h.floor + .5) { q[6] = -.5; q[7] = 1; q[8] = .22; q[9] = .95; q[10] = 0; q[18] = q[19] = .6; } else if (u < 0) { q[7] += .4 * -u; q[9] += .5 * -u; q[10] -= .1 * -u; } q[11] += u * .22 + b; q[0] += b; q[3] -= b; q[2] -= .5 * Math.max(0, -u); q[5] -= .5 * Math.max(0, -u); q[13] = Math.sin(h.t * 1.7 + (theirs ? 1 : 0)) * .05; q[24] = 1; q[25] = clamp(.5 + .3 * Math.sin(h.t * 2.6 + (theirs ? 2 : 0)) - u * .3, .1, 1); }
  function reaches(a) { const h = now; if (!h?.arms?.bones) return; const l = h.arms.len * .86; for (const n of [0, 1]) bendArm(a, h.arms, n, F, tmp.copy(a.p).addScaledVector(F, -l).addScaledVector(S, (n ? 1 : -1) * h.arms.len * .4).setY(a.p.y + h.arms.sh + .05 * l)); }
  function stance(q) { const h = now; if (!h) return false; me.flip = me.rise = 0; stands(q, false); const v = h.t / .16; if (v < 1) for (let i = 0; i < 26; i++) q[i] = lerp(h.from[i], q[i], v); return true; }
  function ask() {
    const h = now, left = Math.max(2, h.all - h.done); if (focus.offer(1, () => { if (now === h) { h.done++; settle('won'); } }, { combo: left, steps: left, real: [1.25, 1.05, .9][grade()], title: 'Push', badge: 'Push', skip: ['rubble'], done: 'Broken through!', fail: 'You give way', step() { if (now !== h) return focus.drop(); h.done++; h.want = .1 + .55 * h.done / h.all - h.miss * .15; h.push = 1; snd.hit?.(.4); pop(M, 1.5, h.c[1], .28); burst(M, 8, h.c[1], 7, 4, .8); next(); }, lose() { if (now === h) slips(); } })) { h.step = 'ask'; return; }
    if (focus.prompts && h.tries++ < 6) { h.next = .25; return; } h.step = 'auto'; h.next = 1.6; h.want = me.lit > 0 || me.hp > 55 && !(h.a.lit > 0) ? .5 : -.4; // no quick keys: the fresher one wins
  }
  // A wrong key, or something that throws you off. The second time it is lost.
  function slips() { const h = now; h.miss++; h.want -= .55; h.push = 1; snd.hit?.(.6); pop(M, 1.5, hue(h.a)[1], .28); if (h.miss > 1) settle('lost'); else { h.step = 'wait'; h.next = .8; h.tries = 0; next(); } }
  const open2 = () => now && ['wait', 'ask', 'auto'].includes(now.step);
  // Somebody helps you (js/aid.js): an ordinary one breaks, a strong one gives ground and you are forgiven a wrong key.
  function aided() { if (!open2()) return; const h = now; focus.drop(); h.push = 1; if (!hard(h.a) && !(h.a.lit > 0) || h.done >= h.all - 1) return settle('won'); h.done++; h.miss = Math.max(0, h.miss - 1); h.want = .1 + .55 * h.done / h.all - h.miss * .15; h.step = 'wait'; h.next = .4; h.tries = 0; }
  function shoved() { if (!open2()) return; focus.drop(); slips(); }
  const settle = how => { const h = now; h.step = how; h.next = .55; h.want = how === 'won' ? 1 : -1; h.view = 0; h.viewT = 0; }, next = () => { const h = now; if (!h.eyes || h.viewT < .7) return; h.view = (h.view + 1) % h.eyes.length; h.viewT = 0; };
  function play(real) {
    const h = now, a = h.a; if (!foes.includes(a) || a.hp <= 0 || a.st !== 'led') { drop(); return; } h.t += real; h.viewT += real; h.push = Math.max(0, h.push - real * 1.6); h.u += (h.want + Math.sin(h.t * 4.7) * .05 - h.u) * (1 - Math.exp(-real * (h.step === 'won' || h.step === 'lost' ? 8 : 4))); set(h.t / .22); me.safe = 1; me.buf = 0;
    if (h.crowd && h.t < .5) for (const b of h.crowd) { tmp.copy(b.p).sub(M).setY(0); const l = tmp.length() || 1; if (l > h.D * .5 + 3.2) continue; tmp.multiplyScalar(real * 9 / l).add(b.p); if (!world().solid(tmp.x, tmp.y + .8, tmp.z)) b.p.copy(tmp); }
    if (Math.random() < real * (soft() ? 5 : 20)) { const w = Math.random() * 6.3, r = Math.sqrt(Math.random()) * h.Ry; burst(tmp.copy(M).addScaledVector(S, Math.sin(w) * r).setY(Math.max(h.base + .1, M.y + Math.cos(w) * r)), 1, Math.random() < .5 ? h.c[1] : hue(a)[1], 3, 4, .5); }
    if (h.base - h.floor < 1 && Math.random() < real * (soft() ? 6 : 26)) { const w = Math.random() * 6.3, r = 1 + Math.random() * h.D * .7; burst(tmp.set(M.x + Math.sin(w) * r, h.floor + .1, M.z + Math.cos(w) * r), 1, '#b8b2a2', .8, 8, 1.3); }
    if (!h.broke && h.t > .24) { h.broke = true; if (h.base - h.floor < 1) dent(tmp.copy(M).setY(h.floor).clone(), h.both ? 1.9 : 1.4); ring(tmp.copy(M).setY(h.floor + .06), .5, 9, .7, h.c[1], false); front(M.clone(), h.both ? 30 : 18, h.c[1]); snd.boom?.(.8); } if ((h.beat = (h.beat ?? .7) - real) <= 0) { h.beat = .62; ring(tmp.copy(M).setY(h.floor + .06), 1, 6 + h.t, .7, h.u > 0 ? h.c[0] : hue(a)[0], false); }
    if (h.both && !h.tore && h.t > 1.5) { h.tore = true; surge.tear(M.clone(), 14, 5, false); }
    if (h.step === 'ask') { if (h.viewT > 2.2) next(); if (!focus.prompt) { h.step = 'auto'; h.next = .5; } return; } h.next -= real; if (h.next > 0) return;
    if (h.step === 'meet' || h.step === 'wait') ask(); else if (h.step === 'auto') settle(h.want > 0 ? 'won' : 'lost'); else end(h.step === 'won');
  }
  // They are free again, with their gun and shield back.
  function free(a, st = 'chase', stay = .3) { const k = now?.kit; if (k && a.jet) [a.jet.gun.visible, a.jet.wall.visible, a.jet.plate.visible] = k; a.lead = a.grip = null; a.st = st; a.t = 0; a.stay = stay; a.air = false; a.tip = 0; if (a.jet) a.jet.tilt = 0; a.cd = Math.max(a.cd, .8); a.wary = 1.2; }
  function drop() { const h = now; if (!h) return; if (foes.includes(h.a) && h.a.grip) free(h.a); now = null; focus.drop(); }
  function end(won) {
    const h = now, a = h.a, p = M.clone(), R = (won ? 7 : who(a)?.R || 6) * (h.both ? 1.4 : 1); if (h.eyes) tail = { a: won ? a : null, t: 0, to: a.p.clone() }; free(a, 'hurt', .5); now = null; me.spent = 9; me.safe = 0; me.stun = 0; gap = GAP[grade()] * 1.5; pl.yaw = h.f + PI; pl.pitch = -.05; freeze(.08, .4); snd.boom?.(1); snd.noise?.('lowpass', 1600, 45, 1.2, .5);
    if (h.base - h.floor < 1) dent(tmp.copy(won ? a.p : pl.p).setY(h.floor).clone(), h.both ? 4.6 : 3); if (!inside()) surge.tear(p, h.both ? 18 : 11, h.both ? 7 : 3, false); front(p, R * 4, won ? h.c[1] : hue(a)[1]);
    if (!won) { surge.pulse(R, a.p.clone().setY(a.p.y + 1.2), hue(a), a.p); a.st = 'chase'; a.cd = 1; say('Blown away'); hurt((who(a)?.hit || 12) * 1.5, a.p, 24); return; }
    surge.pulse(R); wins++; focus.fill(.25); me.safe = 1.2; say('Broken through'); cheer?.(4); a.open = .1; damage(a, h.both ? 78 : 50, pl.p, 'away', 1.9); if (live(a) && a.big) { a.st = 'hurt'; a.t = 0; a.stay = a.open = 2; } for (const b of [...foes]) if (b !== a && live(b) && b.p.distanceTo(p) < R + b.r) damage(b, 16, pl.p, 'away', 1.3);
  }

  /* ---- how it is seen ---- */
  // The places it can be seen from: low at the side, over your shoulder, over theirs, and from high up. Only those with a clear view of both.
  function seats() {
    const h = now, W = world(), tallest = Math.max(h.Ry, h.Rh), slim = innerWidth < innerHeight ? 1.5 : 1, l = [], mid = pl.p.clone().addScaledVector(F, h.D * .5).setY(h.base + 1.2 + h.up); const clear = e => [mid, pl.p.clone().setY(pl.p.y + 1.2), h.a.p.clone().setY(h.base + Math.min(tall(h.a) * .6, 3))].every(q => { for (let i = 0; i < 16; i++) { tmp.lerpVectors(e, q, i / 16); if (W.solid(tmp.x, tmp.y, tmp.z)) return false; } return true; });
    const side = Math.random() < .5 ? 1 : -1; for (const [w, r, y, fov] of [[1.5, 1.05 * h.D + tallest * .9 + 1.4, -.35, 50], [PI - .5, h.D * .5 + h.Ry + 2.6, .7, 48], [.55, h.D * .5 + h.Rh + 3, .4, 48], [2.1, 1.1 * h.D + tallest + 2, 3.4, 52]]) for (const m of [side, -side]) { let got = null; for (const k of [1, .82]) { const R = r * slim * k, a = h.f + w * m, e = new V(mid.x + Math.sin(a) * R, 0, mid.z + Math.cos(a) * R); e.y = Math.max(mid.y + y, W.floor(e.x, e.z, mid.y + y + .4) + .35); if (clear(e)) { got = { a, R, y: e.y, m, fov }; break; } } if (got) { l.push(got); break; } }
    return l;
  }
  function frame(cam) {
    cam.up.set(0, 1, 0); let fov = cam.fov; if (now) { const h = now, e = h.eyes[h.view], w = e.a + e.m * Math.min(h.viewT, 4) * .035, R = e.R * (1 - .1 * flat(h.viewT / 2.5)), j = soft() ? 0 : .006 + .02 * h.push; at.copy(pl.p).addScaledVector(F, h.D * .5 + h.u * .3).setY(h.base + 1.15 + h.up * .8); cam.position.set(at.x + Math.sin(w) * R + Math.sin(h.t * 51) * j, e.y + Math.sin(h.t * 63) * j, at.z + Math.cos(w) * R); lens.copy(cam.position); look.copy(at); cam.lookAt(at); fov = e.fov + (cam.aspect < .8 ? 12 : 0); }
    else if (tail) { const s = tail; if (!s.a) s.to.copy(pl.p).setY(pl.p.y + .9); else if (foes.includes(s.a)) s.to.copy(s.a.p).setY(s.a.p.y + .9); tmp.copy(s.to).sub(at).clampLength(0, 7).multiplyScalar(.6 * flat(s.t / .7)).add(at); cam.position.copy(lens); cam.lookAt(tmp); }
    if (Math.abs(cam.fov - fov) > .05) { cam.fov = fov; cam.updateProjectionMatrix(); }
  }
  return {
    fed, start, run, meet, open, aided, shoved, odds, stance, frame, get on() { return !!now; }, get now() { return now; }, get seen() { return !!now?.eyes || !!tail; }, set gap(v) { gap = v; }, set rest(v) { rest = v; }, get gap() { return gap; }, get wins() { return wins; },
    // Which way a dash goes if you do not steer: away from it.
    flee(o) { const a = open(); if (!a) return false; o.copy(pl.p).sub(a.p).setY(0); if (o.lengthSq() < .01) return false; o.normalize(); return true; },
    // Your own shockwave, just as theirs is about to go off. True: they meet.
    answer() { const a = !now && me.stun <= 0 && !me.tower && open(); return !!a && a.t > .04 && (a.nova.duel ? meet(a) : cancel(a)); },
    // True while nothing else in the fight should move. real: seconds on your own clock.
    update(dt, real) { gap -= dt; rest -= dt; if (tail && (tail.t += real) > TAIL) tail = null; for (const a of foes) { if (a.backT > 0) a.backT -= dt; if (a.beatT > 0 && (a.beatT -= dt) <= 0) a.beat = 0; } if (!now) return false; play(real); return !!now; },
    draw(dt) {
      const h = now, s = soft(), on = h ? flat(h.t / .45) : 0; for (let i = 0; i < 2; i++) { const d = domes[i]; if (!h) { d.fade(dt); continue; } const p = i ? h.a.p : pl.p, reach = i ? h.D - h.seam : h.seam, R = Math.max((i ? h.Rh : h.Ry) * (1 + (i ? -.22 : .22) * h.u), reach * 1.22) * lerp(.55, 1, on); d.show(dt, tmp.copy(p).setY(p.y + (i ? 1.1 + h.up * .5 : 1.1)), R, i ? -1 : 1, F, M, on * (.8 + .35 * h.push + .25 * (i ? -h.u : h.u)), s); }
    },
    clear() { if (now?.a.grip) free(now.a); now = tail = null; gap = 3; rest = 0; for (const a of foes) { if (a.nova?.wave) a.nova = null; a.beat = a.backT = 0; } for (const d of domes) d.hide(); }
  };
}
