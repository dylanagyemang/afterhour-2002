// The Goons hold the Warren, from the alleys down to the tunnels of B1. A few of them come round a corner and want money for letting you walk there.
// Pay, or fight them, or turn your back on them, which some of them take badly. Now and then they do not ask at all. Five kinds: Lookouts are quick,
// Bruisers hit hard, Bottlers throw from the back, Triggers draw a revolver, and the Boss comes himself every third time. The fight is in js/xeno.js.
import * as THREE from 'three';
import { clamp, lerp, rng } from './core.js';
import { kingReady, standings, ranks, uniforms, uniformInk } from './goonz.js';
import { figure } from './people.js';

const V = THREE.Vector3, C = 4, X0 = -364, Z0 = 140, REACH = 9, WIDE = REACH * 2 + 1, DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0]], STAY = 22;
const SKINS = ['#6b432c', '#8a5a3c', '#c58f6b', '#4c2f20', '#a9714b', '#3a2318'];
// Hoodies, jerseys, puffers and baggy trousers in black, grey and red. Three sets for each kind.
export const KINDS = {
  lookout: { name: 'Lookout', style: 'flurry', hp: 74, hit: .5, speed: 7.4, pace: 1.02, wait: 1, wind: .46, len: 3, guard: .08, size: .98,
    wear: uniforms.lookout },
  bruiser: { name: 'Bruiser', style: 'street', hp: 128, hit: .72, speed: 5.9, pace: .95, wait: 1.1, wind: .5, len: 4, guard: .14, size: 1.06, form: { build: .5, muscle: .7, shoulders: .5 },
    wear: uniforms.bruiser },
  bottler: { name: 'Bottler', style: 'street', hp: 82, hit: .5, speed: 6.2, pace: .95, wait: 1.2, wind: .5, len: 3, guard: .06, size: 1, arms: 'bottle',
    wear: uniforms.bottler },
  trigger: { name: 'Trigger', style: 'flurry', hp: 92, hit: .5, speed: 5.8, pace: .95, wait: 1.2, wind: .5, len: 3, guard: .1, size: 1.02, arms: 'gun',
    wear: uniforms.trigger },
  boss: { name: 'The Tax Collector', style: 'titan', hp: 400, hit: .95, speed: 4.6, pace: .88, wait: 1, wind: .6, len: 4, guard: .2, size: 1.22, big: true, hard: true, form: { build: .9, muscle: .9, shoulders: .8 },
    wear: uniforms.boss }
};
const looks = new Map();
function body(kind, n, also = '') { const k = KINDS[kind], i = n % 6, key = kind + i + also; if (!looks.has(key)) { const w = k.wear[i % k.wear.length]; looks.set(key, figure({ head: w.head, top: w.top, bot: w.bot, extra: also ? [...w.extra, also] : w.extra, face: i % 2 ? 'orin' : 'vale', pack: false, form: k.form || null, tall: 1, ink: { ...uniformInk, hair: '#15110f', skin: SKINS[(i * 5 + kind.length) % 6], ...w.ink } })); } return looks.get(key); }
// One of them, for js/xeno.js. tough: how much harder than the first time.
export const goon = (kind, n = 0, tough = 1) => { const { wear, form, ...k } = KINDS[kind]; return { ...k, kind, hp: Math.round(k.hp * tough), hit: k.hit * (1 + (tough - 1) * .6), wait: k.wait / (1 + (tough - 1) * .7), dress: () => body(kind, n) }; };
function guard(i) {
  const coat = { top: '#09090c', bot: '#08080a', shoe: '#101014', trim: '#fafafa', skin: '#271916', hair: '#050508', glow: '#ed1326' };
  return { ...goon('boss'), name: i ? 'Rook' : 'Castle', crown: true, size: 1.06,
    hp: 540, speed: 6, wait: .85, guard: .08,
    dress: () => figure({ head: i ? 'back' : 'beanie', top: 'tee', bot: 'baggy',
      extra: ['piping', 'colours', i ? 'chain' : 'marks2'], pack: false, tall: 1,
      form: { build: .9, muscle: 1, shoulders: 1 }, ink: coat }) };
}
export const GOONS = Object.keys(KINDS);
// One with somebody's money over the shoulder, for js/bounty.js.
// One who only has to look the part, for js/takeover.js.
export const crewman = (kind, n, also = '') => body(kind, n, also);
export const robber = (kind, n) => body(kind, n, 'bag');
const SAYS = [
  'You on our turf, you know the deal. Pay the tax.',
  'See that paint? Your taxes paid for it. Don\u2019t pay up, your next bill\u2019s from the hospital.',
  'Nice jetpack. Shame about the toll.',
  'Slow down! You tryna catch a tax evasion charge?',
  'You\u2019re out after hours? Ya moms taught you better than that. What you holdin\u2019?'
], AGAIN = [
  'Look who\u2019s back. Tax went up.',
  'We remember you. Now let\u2019s make you a memory.',
  'The Tax Collector sent us.'
];
// What they say to somebody the city talks about, to somebody who lost their package, and to somebody they have work for.
const DARES = [
  'So you\u2019re the one they all talkin about. Prove it.',
  'You look smaller than on the flyers. Let\u2019s see it\u2026Pause.',
  'Everybody knows your name. After tonight they\u2019ll know ours.',
  'The whole city cheers for you. Let\u2019s put an end to dat.'
], OWED = [
  'That package was ours. Now you are going to pay for it.',
  'The police have our package. You have a problem.'
], FIX = [
  'Your next fight in the Pit. You lose it. We have money on the other one.',
  'Everybody bets on you now. That\u2019s why you\u2019re gonna take a fall.',
  'You fight well. Next time you don\u2019t.'
], CUT = [
  'Nobody\u2019s that lucky at the cage. Half of it is ours.',
  'We the only ones riggin\u2019 fights around here. How you keep winning?',
  'You have a good eye. We\u2019re gonna take it.'
], CROSSED = [
  'You were supposed to lose. Now you gon\u2019 lose an arm and a leg',
  'We had money on that fight. Now you have money on your head.'
], WORK = [
  'You\u2019re quick. How fast can you get a package across town?',
  'Put that fancy pack to work. We got deliveries.',
  'The police know all our faces. Stay low.'
];
export const KNOWN = 10, STAR = 30, often = fame => lerp(95, 34, clamp(fame / 100, 0, 1)), town = fame => fame < KNOWN ? 0 : lerp(.16, .55, clamp(fame / 100, 0, 1)); // often: seconds between visits on their own ground. town: how fast that clock runs in the rest of the city
const r0 = rng(77), some = l => l[Math.random() * l.length | 0]; r0();

export function createGoons(pl, store, { hint, snd, xeno, ready, keys, famed, pay, purse, below, hasPack = () => true, era = () => null, fame = () => 0, hire = null, ring = null }) {
  const panel = document.getElementById('callout'), tmp = new V(), to = new V(); let on = store.get('goons', true), wins = Math.max(0, Math.round(+store.get('goonWins', 0)) || 0), wait = 35 + Math.random() * 30, now = null, asking = false, W = null, serial = 0, fight = null, due = ''; // due: why they want to see you next: owed (you lost a package of theirs), crossed (you won a match you should have lost) or cut (you win too many bets)

  /* ---- how to get from corner to corner: how many cells it is to you from every cell nearby ---- */
  const far = new Int16Array(WIDE * WIDE), line = new Int32Array(WIDE * WIDE), field = { i: 1e9, k: 0, y: 0, age: 9, W: null }, mid = (i, k, o) => o.set(X0 + (i + .5) * C, field.y, Z0 + (k + .5) * C), cell = p => [Math.floor((p.x - X0) / C), Math.floor((p.z - Z0) / C)];
  const clear = (ax, az, bx, bz, y) => { const l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(l / .8)), sx = (bz - az) / (l || 1) * .42, sz = (ax - bx) / (l || 1) * .42; for (let q = 0; q <= n; q++) { const u = q / n, x = ax + (bx - ax) * u, z = az + (bz - az) * u; if (W.solid(x + sx, y + .9, z + sz) || W.solid(x - sx, y + .9, z - sz) || Math.abs(W.floor(x, z, y + .9) - y) > .75) return false; } return true; };
  function survey(dt = 0) {
    const [i, k] = cell(pl.p), y = W.floor(pl.p.x, pl.p.z, pl.p.y + .6); field.age += dt; if (pl.p.y - y > 1.5 && field.W === W && field.i < 1e8) return; if (i === field.i && k === field.k && Math.abs(y - field.y) < .8 && field.W === W && field.age < 4) return;
    Object.assign(field, { i, k, y, W, age: 0 }); far.fill(-1); const at = (a, b) => (b - k + REACH) * WIDE + a - i + REACH; far[at(i, k)] = 0; line[0] = at(i, k); const from = new V();
    for (let h = 0, e = 1; h < e; h++) { const n = line[h], a = n % WIDE - REACH + i, b = (n / WIDE | 0) - REACH + k; mid(a, b, from); if (!h) from.copy(pl.p); for (const [dx, dz] of DIRS) { const p = a + dx, q = b + dz; if (Math.abs(p - i) > REACH || Math.abs(q - k) > REACH) continue; const m = at(p, q); if (far[m] >= 0) continue; mid(p, q, tmp); if (!clear(from.x, from.z, tmp.x, tmp.z, y)) continue; far[m] = far[n] + 1; line[e++] = m; } }
  }
  const steps = (i, k) => Math.abs(i - field.i) > REACH || Math.abs(k - field.k) > REACH ? -1 : far[(k - field.k + REACH) * WIDE + i - field.i + REACH];
  // The next corner on the way to you, or nothing if the way is clear or there is none.
  function trek(a, T) { survey(); if (T && T !== pl || Math.abs(a.p.y - field.y) > 1.5) return null; if (clear(a.p.x, a.p.z, pl.p.x, pl.p.z, field.y)) return null; const [i, k] = cell(a.p), n = steps(i, k); if (n < 1) return null; for (const [dx, dz] of DIRS) if (steps(i + dx, k + dz) === n - 1) { mid(i + dx, k + dz, to); if (clear(a.p.x, a.p.z, to.x, to.z, field.y)) return to; } return mid(i, k, to); }
  // Somewhere round a corner, so many cells away.
  function corner(lo, hi) { survey(); let best = null, s = -1; for (let n = 0; n < far.length; n++) { if (far[n] < lo || far[n] > hi) continue; const p = mid(n % WIDE - REACH + field.i, (n / WIDE | 0) - REACH + field.k, new V()), hid = !clear(p.x, p.z, pl.p.x, pl.p.z, field.y), v = (hid ? 2 : 0) + Math.random(); if (v > s) { s = v; best = p; } } return best; }

  /* ---- who comes ---- */
  function party() { const n = clamp(3 + (Math.random() * (1.5 + wins * .2 + clamp(fame() / 100, 0, 1)) | 0), 3, 5), l = ['bruiser', 'lookout']; while (l.length < n) l.push(some(['lookout', 'bruiser', 'bottler', 'bottler', 'trigger'])); return l; }
  const big = () => clamp(fame() / 100, 0, 1), tough = () => 1 + Math.min(.8, wins * .06) + big() * .2, toll = n => 8 + 4 * n + Math.min(20, wins * 2);
  function come(sneak = false, lo = 3, hi = 7, kind = 'toll') { // kind: toll, dare (they want to fight the famous one), work, fix (lose your next match), or what is due
    const at = corner(lo, hi); if (!at) return false; const level = kind === 'ranked' ? standings(store).rank : 0;
    const l = kind === 'ranked' ? ['bruiser', 'lookout', ...(level >= 1 ? ['trigger'] : []), ...(level >= 2 ? ['bottler'] : [])] : party(), gang = l.map((k, i) => { const a = xeno.actor('man', goon(k, serial++, tough() + level * .16)); a.p.copy(at).add(tmp.set((i % 2 - .5) * 1.3 * Math.min(1, i), 0, (i >> 1) * .9 - .6)); if (W.solid(a.p.x, a.p.y + .9, a.p.z)) a.p.copy(at); a.name = KINDS[k].name; a.face = Math.atan2(pl.p.x - at.x, pl.p.z - at.z); a.env = null; return a; });
    const work = kind === 'work' && !hasPack() ? [WORK[0], 'Put those legs to work. We got deliveries.', WORK[2]] : WORK;
    now = { gang, kind, st: 'come', t: 0, sneak, cost: kind === 'fix' ? ring.worth() : kind === 'cut' ? ring.cut() : toll(l.length) * (kind === 'owed' ? 2 : kind === 'crossed' ? 3 : 1), says: some({ dare: DARES, owed: OWED, work, fix: FIX, cut: CUT, crossed: CROSSED }[kind] || (wins > 2 && Math.random() < .5 ? AGAIN : SAYS)) }; return true;
  }
  // Who it is this time. The better the city knows you, the more often they want you and not your money, and the less often they ask.
  function visit() {
    const k = big(), kind = due || (ring?.ok() && Math.random() < .22 ? 'fix' : hire?.ok() && Math.random() < .2 ? 'work' : fame() >= STAR && Math.random() < lerp(.15, .6, k) ? 'dare' : 'toll');
    if (!come(!/work|fix|cut/.test(kind) && Math.random() < (due ? .5 : lerp(.2, .5, k)), 3, 7, kind)) return false; due = ''; return true;
  }
  function ask(v) {
    asking = v; panel.hidden = !v; if (!v) return; const [a, b] = panel.querySelectorAll('button'), [y, n] = keys(), k = s => s ? `<kbd>${s}</kbd>` : '', poor = purse() < now.cost; panel.querySelector('b').textContent = now.kind === 'work' ? 'The Goons have a job' : now.kind === 'fix' ? 'The Goons have a bet on' : `Goons, ${now.gang.length} of them`; panel.querySelector('p').textContent = `\u201c${now.says}\u201d`;
    a.innerHTML = `${k(y)}${now.kind === 'work' ? 'Take the job' : now.kind === 'fix' ? 'Refuse, and fight them' : 'Fight them'}`; b.innerHTML = `${k(n)}${now.kind === 'work' ? 'Not today' : now.kind === 'dare' ? 'Walk on by' : now.kind === 'fix' ? `Lose it for ${now.cost} credits` : poor ? 'Turn out your pockets' : `Pay ${now.cost} credits`}`; snd.warn?.();
  }
  function choose(yes) {
    if (!asking || !now) return; ask(false); const leave = () => { now.st = 'go'; now.t = 0; now.gang[0].show = null; };
    if (now.kind === 'work') { leave(); wait = often(fame()) * 1.5; if (yes) hire.take(); else hint('\u201cYour loss.\u201d They walk on.', 3); return; }
    if (now.kind === 'fix' && !yes) { leave(); wait = often(fame()) * 2; ring.take(now.cost); hint(`\u201cThat\u2019s what I thought.\u201d Lose your next fight one against one in the Pit and ${now.cost} credits are yours. Win it, and they come for you.`, 7); return; }
    if (yes) return begin(); if (now.kind === 'dare') { if (Math.random() < .4) return begin(true); leave(); wait = often(fame()); hint(`They laugh, loud enough for the whole street.${famed(-2)}`, 4); return; }
    const poor = purse() < now.cost, got = poor ? Math.floor(purse()) : now.cost; if (got > 0) pay(-got); now.st = 'go'; now.t = 0; now.paid = true; wait = often(fame()) * 2.4; hint(poor ? `They take the ${got} credits you have and shake their heads.${famed(-1)}` : `They count it, twice, and let you through. For now.${famed(-1)}`, 4.5); snd.chime?.();
  }
  function gone() { if (!now) return; ask(false); for (const a of now.gang) xeno.dismiss(a); now = null; }

  /* ---- and the fight ---- */
  const tier = (n, boss) => 14 + n * 4 + (boss ? 34 : 0);
  function begin(sneak, king = false) {
    const o = now; if (!o) return false; now = null; ask(false); ready(); const ranked = o.kind === 'ranked', level = ranked ? standings(store).rank : 0;
    const boss = ranked || wins % 3 === 2, more = ranked ? ['boss', 'bruiser', ...(level >= 3 ? ['trigger'] : [])] : boss ? ['boss', some(['lookout', 'bottler'])] : [some(['lookout', 'bruiser']), some(['trigger', 'bottler']), ...(wins > 3 ? ['lookout'] : [])], room = below(); for (const a of o.gang) { a.show = null; a.trek = true; } fight = { boss, ranked, king, dare: o.kind === 'dare', fix: o.kind === 'fix', t: 0, stuck: new Map() };
    const cast = more.map(k => goon(k, serial++, tough() + level * .16));
    const waves = [{}, { man: more.length }];
    const wages = [tier(o.gang.length), tier(more.length, boss)];
    if (king) {
      cast.push(guard(0), guard(1));
      waves.push({ man: 2 });
      wages.push(500);
    }
    xeno.launch('goons', 2, { mute: true, at: pl.p.clone(), start: o.gang, cast, waves, wages: wages.map(n => Math.round(n * (o.kind === 'dare' ? 1.5 : 1))), gang: wins > 5 ? 1 : 0, reach: 54, lead: .7, trek, door: null, ...(room || {}), label: () => king ? 'KING 1982 - Wave ' + (xeno.wave + 1) + '/3' : ranked ? 'GOONZ - ' + ranks[Math.min(level, ranks.length - 1)].name : xeno.wave > 0 && boss ? 'The Tax Collector' : 'The Goons', stay: 'A little further and they let you go.', left: 'You lose them in the alleys. They will know you next time.',
      begin(n) { if (king && n === 2) {
        this.door = corner(4, 8) || pl.p.clone();
        hint('Three GOONZ shots break each shield. You have six seconds before it returns.', 6);
        snd.warn?.(); return;
      }
      if (n !== 1) return; this.door = corner(3, 6) || pl.p.clone(); hint(boss ? 'The street shakes. The Tax Collector just showed up.' : 'A whistle. More of them come round the corner.', 3.5); snd.warn?.(); if (boss) snd.boom?.(.8); },
      fell(a) { if (KINDS[a.who?.kind]) store.set('goonDefeats', store.get('goonDefeats', 0) + 1); },
      hatched(a) { if (!a.man) return; a.trek = true; a.name = a.who.name; if (a.who.big) a.bar.visible = true; } });
    hint(sneak ? 'Goons! They are not asking this time.' : 'They spread out. Watch for the bottles and the red line.', 3.5); return true;
  }
  function ended(how) {
    const { boss, dare, fix, ranked, king } = fight || {};
    if (king && how === 'won') store.set('goonRank', 5);
    if (ranked && how === 'won') store.set('goonChallenges', store.get('goonChallenges', 0) + 1); fight = null; wait = often(fame()) + Math.random() * 50; if (how === 'won') { wins++; store.set('goonWins', wins); snd.cheer?.(.6); snd.chime(); hint(king ? `Glitch: You took the crown in 1982. GOONZ King! ${xeno.earned} credits.${famed(15)}` : `${boss ? 'The Tax Collector goes down, and the alley is very quiet.' : 'They pick each other up and limp away.'} ${xeno.earned} credits.${famed((boss ? 10 : 5) + (dare ? 3 : 0))}`, 6); }
    else if (how === 'down') { const got = Math.min(Math.floor(purse()), 15); if (got) pay(-got); hint(got ? `They go through your pockets: ${got} credits. Then they walk off laughing.${dare ? famed(-2) : ''}` : `They go through your pockets, find nothing, and walk off.${dare ? famed(-2) : ''}`, 5); if (fix) { ring.take(1); hint('\u201cThat was the friendly way of asking. You lose your next fight in the Pit.\u201d', 7); } }
  }
  // Nobody stays behind a wall: whoever cannot get to you comes round the nearest corner instead.
  function chase(dt) { fight.t += dt; survey(dt); for (const a of xeno.foes) { if (!a.man || !xeno.live(a) || a.st !== 'chase') { fight.stuck.delete(a); continue; } const d = a.p.distanceTo(pl.p), [i, k] = cell(a.p), lost = d > 5 && steps(i, k) < 0 && !clear(a.p.x, a.p.z, pl.p.x, pl.p.z, field.y); const s = lost ? (fight.stuck.get(a) || 0) + dt : 0; fight.stuck.set(a, s); if (s < 4 || pl.p.y - field.y > 2.5) continue; const q = corner(3, 6); if (q) { a.p.copy(q); a.v.set(0, 0, 0); } fight.stuck.set(a, 0); } }

  /* ---- walking about ---- */
  function turn(a, x, z, dt) { const w = Math.atan2(x, z) - a.face; a.face += Math.atan2(Math.sin(w), Math.cos(w)) * Math.min(1, dt * 7); }
  function walk(a, goal, top, dt, gap = 0) { const dx = goal.x - a.p.x, dz = goal.z - a.p.z, l = Math.hypot(dx, dz) || 1, s = l > gap ? top : 0; a.v.x += (dx / l * s - a.v.x) * Math.min(1, dt * 6); a.v.z += (dz / l * s - a.v.z) * Math.min(1, dt * 6); for (const b of now.gang) if (b !== a) { const x = a.p.x - b.p.x, z = a.p.z - b.p.z, d = Math.hypot(x, z) || .1; if (d < .95) { a.p.x += x / d * (.95 - d) * .5; a.p.z += z / d * (.95 - d) * .5; } } a.p.x += a.v.x * dt; a.p.z += a.v.z * dt; W.push(a.p, a.r, a.h); const f = W.floor(a.p.x, a.p.z, a.p.y + .6); a.p.y = a.p.y > f ? Math.max(f, a.p.y - dt * 8) : f; if (Math.hypot(a.v.x, a.v.z) > .7) turn(a, a.v.x, a.v.z, dt); else turn(a, pl.p.x - a.p.x, pl.p.z - a.p.z, dt); }
  return {
    get now() { return now; }, get asking() { return asking; }, get wins() { return wins; }, set wins(v) { wins = v; }, get fight() { return fight; }, get on() { return on; }, set on(v) { on = v; store.set('goons', v); if (!v) gone(); }, set wait(v) { wait = v; }, choose, gone, ended, trek, visit, get due() { return due; },
    // How a job for them went. Good work buys you some peace, a lost package does not.
    worked(n) { due = ''; wait = Math.max(wait, 60 + Math.min(6, n) * 20); }, owed(why = 'owed') { due = why; wait = 15 + Math.random() * 20; },
    // From the menu, once you are somewhere they could be.
    ranked(world, king = false) {
      if (king && (era() !== -1 || !kingReady(store))) return false;
      if (!standings(store).open || xeno.active) return false;
      W = world; gone(); field.i = 1e9;
      return (come(true, 2, 6, 'ranked') || come(true, 1, 8, 'ranked')) && begin(false, king);
    },
    call(world) { W = world; gone(); field.i = 1e9; if (!come(false, 2, 6) && !come(false, 1, 8)) return false; return true; },
    // For one of their own, wherever you caught them. False if there is nowhere to come from.
    avenge(world, name) { if (!on || now || xeno.active) return false; W = world; field.i = 1e9; if (!come(true, 3, 7) && !come(true, 2, 8)) return false; now.loose = true; hint(`\u201cLet go of ${name}!\u201d The crew has come for them.`, 4); snd.warn?.(); return true; },
    dots: () => now && now.st !== 'go' ? [{ p: now.gang[0].p, col: '#ff2a1a' }] : [],
    // open: in the Warren or below it with nothing else going on. still: on the ground.
    update(dt, { W: w, open, still, street, out }) { // street: anywhere on foot with nothing else going on. out: in the streets outside the Warren, where they only look for somebody the city knows
      W = w; if (xeno.active && xeno.kind === 'goons' && fight) return chase(dt); if (fight && !xeno.active) fight = null;
      if (!now) { const k = open ? 1 : out ? due ? 1 : town(fame()) : 0; if (on && k && still && (wait -= dt * k) <= 0) { wait = often(fame()) + Math.random() * 40; if (!visit()) wait = 7 * k; else now.loose = !open; } return; }
      const o = now, a = o.gang[0], d = Math.hypot(a.p.x - pl.p.x, a.p.z - pl.p.z), high = Math.abs(a.p.y - pl.p.y); o.t += dt; survey(dt); if (!(o.loose ? street : open)) { o.shut = (o.shut || 0) + dt; if (o.shut > .6) return gone(); } else o.shut = 0; if (d > 52 || high > 14) return gone();
      if (o.st === 'go') { let near = 1e9; o.gang.forEach(b => { const [i, k] = cell(b.p), n = steps(i, k); let g = null; if (n >= 0) for (const [dx, dz] of DIRS) if (steps(i + dx, k + dz) > n) { g = mid(i + dx, k + dz, to); break; } walk(b, g || tmp.copy(b.p).sub(pl.p).setY(0).normalize().multiplyScalar(9).add(b.p), 3, dt); near = Math.min(near, b.p.distanceTo(pl.p)); }); if (near > 20 || o.t > 12 || o.t > 5 && !clear(a.p.x, a.p.z, pl.p.x, pl.p.z, field.y)) gone(); return; }
      o.gang.forEach((b, i) => { const g = trek(b) || pl.p, l = b.p.distanceTo(pl.p); walk(b, g, o.sneak ? 6.4 : l > 9 ? 4.6 : 2.8, dt, g === pl.p ? 2.5 + (i ? .6 + i * .35 : 0) : 0); });
      if (o.st === 'come') { if (d < (o.sneak ? 6 : 3.6) && high < 1.5 && still && trek(a) === null) { if (o.sneak) return begin(true); o.st = 'ask'; o.t = 0; a.show = 'call'; ask(true); } else if (o.t > 26) { o.st = 'go'; o.t = 0; } }
      else if (d > 9 || high > 4 || o.t > STAY) { ask(false); a.show = null; if (o.kind === 'work') { o.st = 'go'; o.t = 0; } else if (Math.random() < .55 || o.t > STAY) begin(true); else { o.st = 'go'; o.t = 0; hint('\u201cKeep runnin\u2019 punk.\u201d They let you go. This time.', 3); } }
    },
    draw(dt, t, cam) { if (now) for (const a of now.gang) { a.st = 'chase'; xeno.play(a, dt, t, cam); } }
  };
}
