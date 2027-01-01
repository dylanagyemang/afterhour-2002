// Somebody big is not alone. While you go for them, in a leap, a run of quick keys or a great counter, one of the smaller ones may throw themselves in
// between. The weak take the blow for them and go flying. The strong hold it: it goes nowhere, and you are the one who is pushed back.
import * as THREE from 'three';
import { clamp, lerp } from './core.js';
import { isGiant } from './giant.js';
import { nameOf } from './riposte.js';

const V = THREE.Vector3, CHANCE = .22, EACH = .07, MOST = .45, REST = 4.5, REACH = 9, HARDER = [.85, 1, 1.15];
// How strong each kind is: how likely it holds the blow, if it is fresh. Fighters by the health they start with.
const HOLDS = { mite: 0, skitter: .08, spitter: .08, brood: .3, hornet: .12, drifter: .12, outlaw: .25, rifle: .22, gunner: .4, blade: .45, stalker: .5, shield: .85, captain: .8 };
const strength = a => a.man ? clamp((a.who.hp - 80) / 700, .1, .85) : HOLDS[a.kind] ?? .2;

export function createCover({ me, pl, live, foes, world, grade, snd, burst, pop, ring, crash, damage, say, freeze, hint, cheer }) {
  let now = null, rest = 2, told = 0; const hit = new V(), dir = new V(), to = new V(), tall = a => a.h * (a.jet ? a.d.size : 1);
  const able = (b, a) => b !== a && !b.far && live(b) && b.hp > 0 && !isGiant(b) && !b.d.fixed && !b.toss && !b.grip && !b.nova && !b.rise && !b.beam && !b.splat && !b.dodge && !(b.stagger > 0) && !(b.open > .3) && ['chase', 'wind', 'strike'].includes(b.st) && tall(b) < tall(a);
  // Arms up and crossed, or flung wide.
  function pose(q) { const o = now; q.fill(0); const u = o ? o.u : 1; if (o?.block) { q[0] = q[3] = lerp(-.6, -1.75, u); q[1] = -.38; q[4] = .38; q[2] = q[5] = -2.05; q[11] = .2; q[16] = .15; } else { q[0] = q[3] = lerp(-.4, -1.3, u); q[1] = 1.15; q[4] = -1.15; q[2] = q[5] = -.3; q[11] = -.12; q[25] = .8; } q[6] = -.75; q[7] = 1.1; q[8] = .35; q[9] = .9; q[18] = q[19] = .5; q[20] = q[21] = 1; }
  function free(b, st) { b.lead = b.grip = null; b.st = st; b.t = 0; b.tip = 0; b.move = ''; b.cd = Math.max(b.cd, .7); if (b.jet) b.jet.tilt = 0; if (!b.swat) b.air = b.p.y > world().floor(b.p.x, b.p.z, b.p.y + .5) + .2; }
  function where(o) { o.spot(hit, dir); const b = o.b; to.copy(hit).addScaledVector(dir, -(b.r * .5 + .12)); to.y = Math.max(world().floor(to.x, to.z, hit.y), hit.y - Math.min(tall(b) * .7, 1.25)); return to; }
  const api = {
    get on() { return !!now; }, get now() { return now; }, set rest(v) { rest = v; },
    // You are on your way to a. u(): how far (0 to 1), spot(p, d): where it will land and which way it goes, ok(): it is still going on.
    // Returns how much further off you have to stay to leave room, or 0 if nobody comes.
    call(a, { u, spot, ok, end = false, sure = false }) {
      if (now || !sure && rest > 0 || !isGiant(a) || a.hp <= 0) return 0; const l = foes.filter(b => able(b, a) && b.p.distanceTo(a.p) < REACH + a.r); if (!l.length || !sure && Math.random() > Math.min(MOST, CHANCE + EACH * l.length)) return 0;
      const near = b => b.p.distanceTo(pl.p) + b.p.distanceTo(a.p) - strength(b) * 4; l.sort((x, y) => near(x) - near(y)); const b = l[0], k = (strength(b) * (.45 + .55 * clamp(b.hp / b.d.hp, 0, 1)) + (b.guard > 0 ? .15 : 0)) * HARDER[grade()] - (me.lit > 0 ? .3 : 0) - (me.style.id === 'titan' ? .15 : 0) - (end ? .1 : 0);
      const o = now = { a, b, u: 0, spot, ok, end, at: u, from: b.p.clone(), block: Math.random() < k }; rest = REST; if (b.ring) { b.ring.life = 0; b.ring = null; } Object.assign(b, { st: 'led', t: 0, move: '', mark: null, rip: null, grab: null, prey: null, air: true, thrown: false }); b.duck = b.fade = b.blockT = 0; b.v.set(0, 0, 0); b.grip = { tilt: 0, fast: 24, pose };
      b.lead = () => { if (now !== o) return false; if (!o.ok()) { api.clear(); return true; } const v = o.u = Math.max(o.u, clamp(o.at() * 1.12, 0, 1)), e = 1 - (1 - v) ** 1.6; where(o); const h = Math.min(1.8, o.from.distanceTo(to) * .16); b.p.lerpVectors(o.from, to, e); b.p.y += Math.sin(e * Math.PI) * h; b.v.set(0, 0, 0); b.face = Math.atan2(-dir.x, -dir.z); b.grip.tilt = b.jet ? .35 * Math.sin(e * Math.PI) : 0; return true; };
      snd.whoosh?.(true); ring(b.p, .3, b.r + 1.6, .35, o.block ? '#9fd8ff' : '#ffb03c', false); return b.r + .4;
    },
    // It lands, on them. n: what it would have done. 'held': it goes no further. 'took': they paid for it.
    meet(n) {
      const o = now; if (!o) return ''; now = null; const { a, b } = o; if (!foes.includes(b) || !live(b)) return ''; b.p.copy(where(o)); const d = dir.clone(), p = to.copy(hit).addScaledVector(d, -.3).clone();
      if (o.block) {
        free(b, 'hurt'); b.stay = .28; b.blockT = .4; b.v.copy(d).multiplyScalar(5); b.hp = Math.max(1, b.hp - n * .15); b.bar.visible = true; b.wary = 1; pop(p, 1.5, '#cfeaff', .3); burst(p, 18, '#cfeaff', 8, 4, .9); ring(p, .3, 3.2, .35, '#9fd8ff', false); crash.front(p, tmp3.copy(d).multiplyScalar(-1), 2, '#cfeaff', .35); snd.crack?.(); snd.boom?.(.5); snd.hit?.(.6); freeze(.09, .24); say(`${nameOf(b)} holds it off`); cheer?.(2);
        me.chase = null; me.str = ''; me.chainT = 0; me.knock.copy(d).setY(0).normalize().multiplyScalar(-9); me.knockT = .2; if (told++ < 2) hint(`${nameOf(b)} steps in for ${nameOf(a)}. Deal with the small ones first, or strike at full power.`, 3.4); return 'held';
      }
      free(b, 'chase'); b.cd = 1; damage(b, n, pl.p, o.end ? 'away' : 'away', o.end ? 1.4 : 1); if (live(a) && a.hp > 0) { a.hp = Math.max(1, a.hp - n * .2); a.bar.visible = true; a.pop = .4; } pop(p, 1.2, '#ffe2a0', .26); burst(p, 16, '#ffe2a0', 8, 5); crash.hit(p, d, o.end ? 2.2 : 1.3); snd.hit?.(1); if (o.end) snd.boom?.(.6); freeze(.06, .18); say(`${nameOf(b)} takes it instead`); me.landed = .9; cheer?.(1); return 'took';
    },
    tick(dt) { rest -= dt; if (now && (!now.ok() || !foes.includes(now.b))) api.clear(); },
    clear() { const o = now; now = null; if (o && foes.includes(o.b) && o.b.st === 'led') free(o.b, 'chase'); }
  }; const tmp3 = new V(); return api;
}
