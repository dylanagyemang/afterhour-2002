// A raid that everybody in the room fights together (js/room.js). Each enemy is after one player and thinks on that player's computer, so a blow you have to
// dodge is never late. The others see a copy of it. Hit a copy and it turns on you, and from then on it is yours. While its owner is busy with it your blows
// are sent to them instead. Whoever has no health left lies there until a friend stands beside them, and the raid is lost once everybody is down.
// The Pit works the same way: everybody against everybody, all of you against as many fighters, or two against two. A friend on the other side is somebody you can
// aim at and hit; the blow goes to their computer, which decides whether it lands. A fighter who fills up a team is run by somebody they are against.
// Survival down there: both sides of the net work out the same wave from one number (lot), and each of you gets a share of it. The siege of the city in 2602: rifts all
// over the map, each woken by whoever gets there first, whose computer then sends out its guards, and at the end everybody at the Halo (js/rifts.js).
import * as THREE from 'three';
import { clamp, rng } from './core.js';
import { Flame } from './aura.js';
import { KATA } from './kata.js';
import { crowdOf } from './pit.js';

const V = THREE.Vector3, WAVES = [
  [{ skitter: 3 }, { skitter: 3, spitter: 1 }, { ram: 1, skitter: 2 }],
  [{ skitter: 2, brood: 1 }, { ram: 1, skitter: 2 }, { warden: 1, skitter: 2 }],
  [{ stalker: 2, skitter: 1 }, { spitter: 2, ram: 1 }, { warden: 1, stalker: 2 }],
  [{ ray: 2, skitter: 3 }, { brood: 2, spitter: 1 }, { warden: 1, stalker: 2, ray: 1 }],
  [{ skitter: 4, spitter: 1 }, { ram: 2, ray: 1, skitter: 1 }, { colossus: 1, skitter: 3 }]
], WORTH = { skitter: 5, spitter: 8, brood: 9, ram: 12, stalker: 10, ray: 8, warden: 12, colossus: 45, drifter: 6, elder: 25, blade: 9, hulk: 14 }, KINDS = [...Object.keys(WORTH), 'mite'];
const ST = ['drop', 'chase', 'wind', 'strike', 'hurt', 'fly', 'down', 'dead'], MOVES = ['', 'beam', 'charge', 'cut', 'grab', 'hit', 'nova', 'ram', 'rise', 'shoot', 'slam', 'throw', 'toss'], WAYS = ['', 'up', 'down', 'away'];
const HEAD = 36, ROW = 34, MOST = 12, HELP = 2.5, REACH = 2.8, BACK = 45, WARM = 2.5; // bytes, seconds beside somebody to help them up, metres, the health they get back, and for how long an enemy you hit stays yours
const TAU = Math.PI * 2, s16 = (v, k) => clamp(Math.round(v * k), -32767, 32767), sane = v => Number.isFinite(v) && Math.abs(v) < 20000;

const LONG = 250, LOT = 18, ALONE = 12; // waves of a survival at most, how many there can be in one, and seconds until you get up by yourself in the siege
const ROUNDS = ['Quarter-final', 'Semi-final', 'Final'], CAGE = 6, BEST = 2, PRIZE = { coop: 150, ffa: 60, teams: 50, second: 15 }, LIMIT = 45; // fighters in a free for all, rounds to win, credits, and the most one blow between friends takes
const packed = (c = '') => [...c.slice(0, 12)].reduce((n, k) => n << 1 | (k === 'K' ? 1 : 0), 1), unpacked = n => n < 1 ? '' : n.toString(2).slice(1).replace(/0/g, 'P').replace(/1/g, 'K'), string = (style, c) => Array.from(c, (_, i) => KATA[style]?.[c.slice(0, i + 1)]);
const plainly = v => String(v ?? '').replace(/[^\p{L}\p{N} _.'-]/gu, '').slice(0, 20), whole = (v, a, b) => clamp(Math.round(+v) || 0, a, b);

// The share of one of n players: everything in the wave, and more of it the more you are, dealt out in turn.
export function deal(wave, n, i) {
  const l = Object.entries(wave).flatMap(([k, c]) => Array(c).fill(k)).sort((a, b) => WORTH[b] - WORTH[a]), more = l.filter(k => k !== 'colossus' && k !== 'elder'), size = Math.round(l.length * (1 + .6 * (n - 1))), out = {};
  for (let k = 0; l.length < size; k++) l.push(more[more.length - 1 - k % more.length]); l.forEach((k, j) => { if (j % n === i) out[k] = (out[k] || 0) + 1; }); return out;
}

// g: { scene, pl, store, hint, snd, soft(), xeno(), room(), focus, pit(), below() the scene down there if you are in it, pay(n), colour(slot) }
export function createSquad(g) {
  const { pl, hint, snd, store } = g, tmp = new V(), dir = new V(), ids = new Map(), dead = new Set(), pals = new Map(); let card = null, x = null, mine = -1, count = 0, cleared = -1, hold = 0, lost = 0, seq = 0, giveT = 0, spot = null, shocks = 0, orbs = 0, shockWas = 0, prompts = true, told = false, size = 1, len = 0, t = 0;
  let cage = null, round = 0, wins = [0, 0], result = null, flushT = 0, town = null, askT = 0, downT = 0, helped = 0, calmT = 0; /* town: the siege of the city, or nothing */ const owed = new Map(); // cage: the fight in the Pit, or nothing in a raid. owed: blows on friends that have not been sent yet
  const orbWas = new Set(), orbDir = new V(0, 0, 1), now = () => performance.now() / 1000, avatar = s => g.room().people.get(s), playing = s => s.slot >= 0 && !s.out && !s.end, seat = slot => card?.seats.find(s => s.slot === slot), holds = k => !!card && k === (cage ? 'pit' : 'crew'), on = () => !!card && !!x?.active && holds(x.kind), fresh = s => { const p = pals.get(s); return p && now() - p.at < 1.5 ? p : null; };
  const first = () => card.seats.find(playing)?.slot === mine, others = () => card.seats.filter(s => playing(s) && s.slot !== mine), name = s => seat(s)?.name || 'A friend';

  const versus = () => !!cage && cage.what !== 'coop' && cage.what !== 'survival', sideOf = slot => cage ? cage.sides[card.seats.findIndex(s => s.slot === slot)] : 0, along = slot => sideOf(slot) === sideOf(mine);

  /* ---------- the Pit ---------- */
  // The host: who is on which side, and who else fights. Each of the others: [name, style, place on the list, how much health, side, seat of whoever runs them, round].
  function match(what, seats) {
    const level = g.pit().level, here = seats.map((s, i) => s.slot >= 0 ? i : -1).filter(i => i >= 0), n = here.length, sides = [0, 1, 2, 3], cast = [], STYLE = ['street', 'cyclone', 'flurry', 'titan'], names = g.pit().strangers(12), add = (place, hp, side, seat, r = 0) => cast.push([names[cast.length % names.length], STYLE[Math.random() * 4 | 0], place, hp, side, seat, r]);
    if (what === 'survival') return { level, sides: [0, 0, 0, 0], cast, seed: Math.random() * 1e9 | 0 }; if (what === 'coop') { sides.fill(0); for (let r = 0; r < 3; r++) for (const i of here) add([8, 5, 3][r], .8, 1, i, r); }
    else if (what === 'ffa') for (let i = 0; i < CAGE - n; i++) add(4 + i % 4, .42, 10 + i, here[i % n]);
    else { const l = [...here].sort(() => Math.random() - .5); l.forEach((i, k) => { sides[i] = k % 2; }); for (const side of [0, 1]) { const own = here.filter(i => sides[i] === side), others = here.filter(i => sides[i] !== side); for (let k = own.length; k < 2; k++) add(6, .6, side, others[k % others.length]); } }
    return { level, sides, cast };
  }
  // Everything from the network is checked here before anything is made of it.
  function enterCage(c, m) {
    if (m.id === 'survival') return holdOut(c, m);
    const pit = g.pit(), L = whole(m.level, 0, 2), what = m.id, sides = [0, 1, 2, 3].map(i => whole(m.sides?.[i], 0, 3)), cast = (Array.isArray(m.cast) ? m.cast : []).slice(0, 12).map((q, n) => { const [name, style, place, hp, side, seat, r] = Array.isArray(q) ? q : [], who = pit.fighter(whole(place, 1, 10), plainly(name) || 'Rook', KATA[style] && style !== 'mind' ? style : 'street', clamp(+hp || .5, .2, 1.2), pit.levels[L]); return { ...who, n, side: whole(side, 0, 20), seat: whole(seat, 0, 3), r: whole(r, 0, 2), hard: what === 'coop' && r > 1, big: false }; });
    begin(c); cage = { what, L, sides, cast, mine: [] }; len = 3; round = 0; wins = [0, 0]; result = null; owed.clear(); const own = r => cast.filter(w => w.seat === c.me && w.r === r), coop = what === 'coop'; if (coop) cage.mine.push(...cast.filter(w => w.seat === c.me)); else cage.mine.push(...own(0));
    pit.room().shut(true); const count = own(0).length, prize = pit.worth(PRIZE.coop, L); corner();
    const how = pit.ring({ all: what === 'ffa' }, L); x.launch('pit', 2, Object.assign(how, { cast: cage.mine, waves: coop ? [0, 1, 2].map(r => ({ man: own(r).length })) : [count ? { man: count } : {}], wages: coop ? [0, 0, prize] : [0], most: 12, warn: 3, share, hatched: a => { dress(a); tougher(a); }, label: () => coop ? ROUNDS[clamp(x.wave, 0, 2)] : what === 'ffa' ? 'Free for all' : `Round ${round + 1}  \u00b7  ${wins[sideOf(mine)]} : ${wins[1 - sideOf(mine)]}`,
      begin: r => { if (coop) hint(`${ROUNDS[r]}: ${own(r).map(w => w.name)[0] || 'the next one'} goes for you.`, 3); }, between: r => { pit.room().cheer(4); hint(`You are through. ${ROUNDS[r + 1]} next.`, 3); } })); x.me.hp = 100; x.me.safe = 2.5;
    for (const s of c.seats) if (s.slot >= 0) s.name = s.name || 'A friend'; bars(); snd.cheer?.(.6); pit.room().cheer(3); announce();
  }
  // Wave w, the same for everybody: { men, beasts, boss, all }. Each of the men has his number, which the others know him by.
  function lot(w) {
    const l = cage.lots.get(w); if (l) return l; const pit = g.pit(), dice = rng(cage.seed + w * 977), z = pit.levels[cage.L], q = pit.wave(w, Math.min(LOT, Math.round(crowdOf(w) * (1 + .5 * (size - 1)))), dice), from = w ? w * 7 : 0, men = Array.from({ length: q.w.man || 0 }, (_, i) => ({ ...pit.mob(w, i, from + i, w > 5 && i === 0 && !q.boss, z), n: w % 8 * LOT + i })), beasts = Object.entries(q.w).flatMap(([k, c]) => k === 'man' ? [] : Array(c).fill(k)), list = pit.bosses(w).filter(b => !beasts.includes(b.kind)), boss = q.boss ? list[dice() * list.length | 0] : null, o = { men, beasts, boss }; cage.lots.set(w, o); cage.lots.delete(w - 3); return o;
  }
  const swell = a => { if (a.man) return; const l = lot(Math.max(0, x.wave)); g.pit().grown(a, l.boss?.kind === a.kind ? l.boss : null, Math.max(0, x.wave), g.pit().levels[cage.L], 1 + .5 * (size - 1)); };
  // Survival with friends.
  function holdOut(c, m) {
    const pit = g.pit(), L = whole(m.level, 0, 2); begin(c); cage = { what: 'survival', L, sides: [0, 0, 0, 0], cast: [], mine: [], lots: new Map(), seed: whole(m.seed, 0, 1e9), held: 0, best: store.get('crewWaves', 0) || 0 }; len = LONG; round = 0; result = null; owed.clear(); pit.room().shut(true); corner(); const spare = { man: 1 };
    x.launch('pit', 2, Object.assign(pit.ring({}, L), { cast: cage.mine, many: true, coat: 'xeno', waves: Array.from({ length: LONG }, () => spare), wages: Array.from({ length: LONG }, (_, i) => pit.worth(6 + 3 * i, L)), mend: pit.levels[L].heals, most: 8 + 2 * size, lead: .35, warn: 3, share, hatched: swell, spot: (k, big) => spot || pit.arena(k, big), label: () => `Wave ${Math.max(0, x.wave) + 1}`,
      begin(w) {
        const l = lot(w), here = card.seats.filter(playing).map(s => s.slot).sort(), i = here.indexOf(mine), all = [...(l.boss ? [l.boss.kind] : []), ...l.men, ...l.beasts], own = all.filter((_, k) => (k + w) % here.length === i), men = own.filter(q => q.who === undefined && typeof q === 'object'), w2 = {}; for (const k of own) if (typeof k === 'string') w2[k] = (w2[k] || 0) + 1; if (men.length) w2.man = men.length; cage.mine.length = 0; cage.mine.push(...men); for (const k in spare) delete spare[k]; Object.assign(spare, w2); x.refill(w2); this.gang = Math.min(3, 1 + (w > 0) + (w > 7)); this.bold = Math.min(4, 2 + (w / 5 | 0));
        hint(l.boss ? `Wave ${w + 1}. ${l.boss.name} is with them.` : w % 4 === 2 ? `Wave ${w + 1}: the Goons want a turn.` : w ? `Wave ${w + 1}: ${all.length} of them.` : 'Something has got into them. Hold out together as long as you can.', 3.5); if (l.boss) { snd.warn?.(); snd.boom?.(.9); } snd.shriek?.(); pit.room().cheer(w ? 2 : 4);
      },
      between(w) { cage.held = w + 1; if (w + 1 > (store.get('crewWaves', 0) || 0)) store.set('crewWaves', w + 1); pit.room().cheer(lot(w).boss ? 6 : 3); hint(`Wave ${w + 1} is over. The next is on its way.`, 3); snd.cheer?.(.6); }, fell(a) { pit.room().cheer(a.boss ? 5 : 1); } })); x.me.hp = 100; x.me.safe = 2.5; bars(); snd.cheer?.(.6); pit.room().cheer(3);
  }

  /* ---------- the siege of the city ---------- */
  // m: { sites, tier } from the host.
  function besiege(c, m) {
    const R = g.rifts().crewed, sites = [...new Set((Array.isArray(m.sites) ? m.sites : []).map(i => whole(i, 0, R.most - 1)))].slice(0, 8); begin(c); const at = R.begin(sites), all = c.seats.filter(s => s.slot >= 0).map(s => s.slot).sort(), n = all.length; town = { R, now: at, n, src: null, wait: 0, t: 0, halo: 0 }; len = R.FINAL.length + 1; askT = downT = 0;
    x.launch('crew', 2, { mute: true, at: R.heart(), waves: [{}, ...R.FINAL.map(w => deal(w, n, all.indexOf(mine)))], wages: [0, ...R.PAY], reach: 9000, leash: 9000, warn: 1, bold: 3, lead: .3, get most() { return at.stage === 'hunt' ? 40 : 6 + 2 * n; }, left: 'You leave the siege.', share, roam: () => !x.foes.some(a => !a.assist && x.live(a) && a.p.distanceTo(pl.p) < 45),
      spot: (k, big) => spot || (town.src ? R.spot(town.src.p, 5, 13) : R.spot(R.heart(), 6, 19))(k, big), label: () => at.stage === 'hunt' ? `Rifts shut ${at.list.filter(r => r.shut).length} / ${at.list.length}  \u00b7  ${R.clock(at.left)}` : at.stage === 'halo' ? 'Everybody to the Halo' : x.wave === len - 1 ? R.TYRANT : `Halo ${clamp(x.wave, 1, len - 1)} / ${len - 1}`,
      begin(w) { if (!w) return; if (w === 1) R.last(); snd.shriek?.(); hint(w === len - 1 ? `${R.TYRANT} steps through. This is the one that made the rifts. Bring it down together!` : w === 1 ? 'It is trying to come through. Hold the Halo!' : w === 2 ? 'The tear gets wider. More of them!' : 'An elder! It is clearing the way for something.', 4); },
      hatched(a) { const r = town.src; if (r) { known(a); r.ids.add(a.id); } else tougher(a); if (a.land !== undefined) R.leap(a, r ? R.middle(r) : R.heart().clone().setY(R.heart().y + 11)); } }); x.tier = m.tier; bars();
    hint(`${at.list.length} rifts are open all over the city. They are on your map: split up or stay together, and shut them before the time is up!`, 8);
  }
  const rift = (i, s) => card.send({ t: 'rift', i, s });
  // One of the rifts, or all of them: s 0 left alone again, 1 somebody is there, 2 shut, 3 over to the Halo.
  function torn(m) {
    if (!town || town.now.stage !== 'hunt') return; const o = town.now; if (m.s === 3) { if (!m.i) { /* all shut */ } else { town.src = null; x.queue.length = 0; for (const a of [...x.foes]) if (!a.far) { if (a.id !== undefined) { dead.add(a.id); ids.delete(a.id); } x.remove(a); } } town.src = null; town.halo = 0; return town.R.gather(m.i); }
    const r = o.list[m.i]; if (!r || r.shut) return; if (m.s === 1) { if (r.by >= 0) return; r.by = m.from; r.lot = 0; r.ids.clear(); if (m.from === mine) { town.src = o.cur = r; town.wait = 0; spill(r); hint(`The rift at ${r.name} has felt you. Beat what comes out and it shuts.`, 3.5); } else hint(`${name(m.from)} is at the rift at ${r.name}.`, 2.5); return; }
    if (r.by !== m.from) return; if (town.src === r) town.src = o.cur = null; r.by = -1; if (!m.s) { r.rest = 6; r.ids.clear(); return; } town.R.close(r); const n = o.list.filter(r => !r.shut).length, pay = 15; g.pay(pay); hint(`The rift at ${r.name} shuts. ${pay} credits.${n ? ` ${n} ${n > 1 ? 'are' : 'is'} left.` : ''}`, 4);
  }
  function spill(r) { const o = town.now, n = Math.min(town.R.GUARD.length - 1, o.list.filter(q => q.shut || q !== r && q.by >= 0).length); x.refill(town.R.GUARD[n][r.lot], true); snd.shriek?.(); }
  function hunting(dt) {
    const o = town.now, { R } = town; o.left -= dt; if (o.stage === 'halo') town.halo += dt; if (o.stage !== 'hunt') return; for (const r of o.list) { r.rest = Math.max(0, r.rest - dt); if (r.by >= 0 && !playing(seat(r.by) || { slot: -1 })) { r.by = -1; r.ids.clear(); } } // whoever was there has left the game
    if (first() && (o.list.every(r => r.shut) || o.left <= 0) && (askT -= dt) <= 0) { askT = 2; return card.send({ t: 'rift', i: o.list.filter(r => !r.shut).length, s: 3 }); }
    if (x.mode !== 'fight') return; const r = town.src, i = o.list.indexOf(r); if ((askT -= dt) > 0) return;
    // Left behind: to a friend who is near, or back into the rift.
    for (const a of [...x.foes]) if (!a.far && a.st !== 'dead' && a.st !== 'led' && a.p.distanceTo(pl.p) > 75) { const s = others().find(s => { const q = avatar(s.slot), p = fresh(s.slot); return q && p && !p.down && q.p.distanceTo(a.p) < 60; }); if (s) card.send({ t: 'give', to: s.slot, ids: [known(a)] }); else { dead.add(known(a)); ids.delete(a.id); x.remove(a); if (r?.ids.has(a.id)) town.fled = true; } askT = .5; }
    if (r) {
      if (town.fled || Math.hypot(r.p.x - pl.p.x, r.p.z - pl.p.z) > 90 && ![...r.ids].some(id => ids.get(id)?.far)) { town.fled = false; x.queue.length = 0; for (const a of [...x.foes]) if (!a.far && r.ids.has(a.id)) { dead.add(a.id); ids.delete(a.id); x.remove(a); } askT = 1; hint('You leave the rift behind. It is still open.', 3); return rift(i, 0); }
      if (x.queue.length || !r.ids.size || [...r.ids].some(id => { const a = ids.get(id); return a && a.st !== 'dead'; })) { town.wait = 0; return; } if ((town.wait += dt) < 1.6) return; town.wait = 0; if (++r.lot < 2) { r.ids.clear(); spill(r); return hint('It is getting weaker. One more lot!', 3); } askT = 1; return rift(i, 2);
    }
    const next = o.list.findIndex(r => !r.shut && r.by < 0 && !(r.rest > 0) && Math.hypot(r.p.x - pl.p.x, r.p.z - pl.p.z) < R.WAKE && Math.abs(r.p.y - pl.p.y) < 30); if (next >= 0) { askT = .8; rift(next, 1); }
  }
  // Is everybody who can stand at the Halo? After a while it begins without them.
  const gathered = () => !town || town.now.stage === 'halo' && (town.halo > 45 || [pl.p, ...others().filter(s => !fresh(s.slot)?.down).map(s => avatar(s.slot)?.p)].every(p => p && Math.hypot(p.x - town.R.heart().x, p.z - town.R.heart().z) < 60));

  function announce() { if (!versus()) return hint('All of you against all of them. Stand beside a friend who is down to help them up.', 4.5); if (cage.what === 'ffa') return hint('Everyone for themselves. Last one standing wins.', 4); const list = k => [...card.seats.filter((s, i) => s.slot >= 0 && s.slot !== mine && (cage.sides[i] === sideOf(mine)) === k).map(s => s.name), ...cage.cast.filter(w => (w.side === sideOf(mine)) === k).map(w => w.name)].join(' and '); hint(`You and ${list(true)} against ${list(false)}. First to ${BEST} rounds.`, 5); }
  const dress = a => { const w = a.who; if (cage && !cage.lots && w) { a.side = w.side; if (versus() && w.side === sideOf(mine)) x.friendly(a); } };
  // Where you begin: round the ring, or your side of it.
  function corner() {
    const at = g.pit().room().at, i = card.me, side = cage.sides[i], same = cage.sides.slice(0, i).filter((s, k) => s === side && card.seats[k].slot >= 0).length, dx = cage.what === 'ffa' ? Math.sin(i * TAU / 4) * 8 : side ? 8 : -8, dz = cage.what === 'ffa' ? Math.cos(i * TAU / 4) * 8 : [-2, 2, -5, 5][same % 4];
    pl.p.set(at.x + dx, at.y, at.z + dz); pl.v.set(0, 0, 0); pl.yaw = Math.atan2(dx, dz); pl.pitch = -.04; pl.face = pl.yaw + Math.PI;
  }
  // The end of a round between friends. won: the side that did it, or -1.
  function bell(won) {
    const me = sideOf(mine), final = cage.what === 'ffa' || won >= 0 && ++wins[won] >= BEST, pit = g.pit(); pit.room().cheer(5); snd.chime?.();
    if (final) { const n = pit.worth(won === me ? PRIZE[cage.what] : PRIZE.second, cage.L), s = card.seats.filter((s, i) => s.slot >= 0 && s.slot !== mine && cage.sides[i] === won)[0]; g.pay(n); result = { how: won === me ? 'won' : 'down', say: cage.what === 'ffa' ? won === me ? `Last one standing! ${n} credits.` : `${s ? s.name + ' is the last one standing.' : 'Nobody is left standing.'} ${n} credits for you.` : `${won === me ? 'Your team wins' : 'The other team wins'}, ${Math.max(...wins)} to ${Math.min(...wins)}. ${n} credits.` }; return x.stop(won === me ? 'won' : ''); }
    round++; for (const a of [...x.foes]) if (!a.pal) { if (a.id !== undefined) { dead.add(a.id); ids.delete(a.id); } x.remove(a); } x.queue.length = 0; owed.clear(); for (const s of x.shots) s.life = 0;
    if (x.mode === 'down') x.revive(100); x.me.hp = 100; x.me.safe = 2.5; x.me.atk = x.me.chase = null; told = false; const l = cage.cast.filter(w => w.seat === card.me); cage.mine.length = 0; cage.mine.push(...l); if (l.length) x.refill({ man: l.length }); corner(); hint(`${won < 0 ? 'Nobody wins that round' : won === me ? 'Your round' : 'Their round'}. ${wins[me]} to ${wins[1 - me]}.`, 3);
  }
  // Whoever is against you stands in the ring as somebody to aim at.
  function rivals() {
    for (const s of others()) { const a = avatar(s.slot); if (along(s.slot) || !a?.seen || x.foes.some(f => f.pal && f.slot === s.slot)) continue; const f = x.pal(s.name, a.jet); f.slot = s.slot; f.far = s.slot + 1; f.gen = 0; f.p.copy(a.p); }
    for (const f of [...x.foes]) if (f.pal && !others().some(s => s.slot === f.slot)) x.remove(f);
  }
  const rival = slot => x.foes.find(f => f.pal && f.slot === slot) || null;

  /* ---------- the raid ---------- */
  function begin(c) { card = c; cage = town = null; x = g.xeno(); mine = c.seats[c.me].slot; size = c.seats.filter(s => s.slot >= 0).length; ids.clear(); dead.clear(); for (const p of pals.values()) hide(p); pals.clear(); count = 0; cleared = -1; hold = lost = giveT = 0; told = false; orbWas.clear(); shockWas = 0; prompts = g.focus.prompts; g.focus.prompts = false; x.me.hp = 100; }
  // m: { at, level, tier } from the host
  function launch(c, m) {
    if (m.kind === 'pit') return enterCage(c, m); if (m.kind === 'siege') return besiege(c, m); begin(c); const all = c.seats.filter(s => s.slot >= 0).map(s => s.slot).sort(), n = all.length, list = WAVES[clamp(m.level | 0, 0, WAVES.length - 1)]; len = list.length; const at = new V(...m.at);
    x.launch('crew', 2, { waves: list.map(w => deal(w, n, all.indexOf(mine))), wages: list.map(w => Math.round(Object.entries(w).reduce((s, [k, c]) => s + WORTH[k] * c, 0) * 1.25)), at, reach: 150, warn: 30, mute: true, most: 5 + 2 * n, left: 'You leave the raid.', share, spot: () => spot, hatched: tougher, label: () => `Raid ${clamp(x.wave + 1, 1, len)} / ${len}` }); x.tier = m.tier; bars();
    hint('Fight them together. Stand beside a friend who is down to help them up.', 5);
  }
  const tougher = a => { if (cage?.what === 'survival') return swell(a); if (a.kind === 'colossus' && town) return town.R.tyrant(a, 1 + .5 * (size - 1)); if (a.kind === 'colossus') { const k = 1 + .5 * (size - 1); a.d = { ...a.d, hp: a.d.hp * k }; a.hp *= k; } };
  function ended(how) {
    if (!card) return; const c = card, k = cage, r = result, siege = town; if (r) how = r.how; card = cage = result = town = null; owed.clear(); g.focus.prompts = prompts; for (const p of pals.values()) hide(p); pals.clear(); ids.clear(); bars(); if (k) { const pit = g.pit(); pit.room().shut(false); if (how === 'won') { snd.cheer?.(1); pit.room().cheer(7); } else pit.out(); if (r) hint(r.say, 7); else if (k.what === 'survival') hint(`${how === 'down' ? 'They got all of you' : 'You walk out'} after ${k.held} ${k.held === 1 ? 'wave' : 'waves'}. ${x.earned} credits.${k.held > k.best ? ' Your best together!' : k.best ? ` Your best together: ${k.best}.` : ''}`, 7); else if (k.what === 'coop') hint(how === 'won' ? `You win the tournament together! ${x.earned} credits each.` : how === 'down' ? 'They got all of you.' : 'You leave them to it.', 6); } else if (siege) siege.R.ended(how); else if (how === 'won') { store.set('crewRaids', (store.get('crewRaids', 0) || 0) + 1); snd.cheer?.(.6); } if (how !== 'fled') c.done(t); /* the room notices by itself that you have gone */
  }

  /* ---------- whose enemy it is ---------- */
  const beats = (gen, slot, a) => gen > a.gen || gen === a.gen && slot < (a.far ? a.far - 1 : mine);
  const busy = a => a.warm > 0 || x.engaged(a);
  function known(a) { if (a.id === undefined) { a.id = mine << 12 | ++count & 4095; a.gen = 0; a.far = 0; ids.set(a.id, a); } return a.id; }
  function plain(a) { if (a.ring) { a.ring.life = 0; a.ring = null; } a.nova = a.rise = a.beam = a.grab = a.grip = a.rip = a.splat = a.dodge = a.toss = a.psi = a.hang = a.lead = a.mark = a.prey = null; a.stagger = a.open = a.duck = 0; }
  // It turns on you. True if it is yours from now on.
  function take(a) {
    if (a.gone) { a.hp = 0; a.gone = false; } // beaten already: let them drop
    if (!a.far) return true; if (x.mode !== 'fight' || a.st === 'dead') return false; const o = a.net; plain(a); a.gen = Math.min(255, a.gen + 1); a.far = 0; if (!['hurt', 'fly', 'down'].includes(a.st)) a.st = a.st === 'drop' && a.swat ? 'chase' : a.st === 'drop' ? 'chase' : a.st === 'strike' || a.st === 'wind' ? 'chase' : a.st;
    a.t = 0; a.stay = .35; a.move = ''; a.cd = .7 + Math.random() * .5; if (o) { a.v.copy(o.v); a.air = o.air; } a.warm = WARM; a.net = null; return true;
  }
  function yieldTo(a, slot, gen) { plain(a); a.far = slot + 1; a.gen = gen; a.warm = 0; }
  // What js/xeno.js asks.
  const share = {
    seize(a) { if (!a.far) return true; if (a.pal || a.mate) return false; if (a.net?.busy && fresh(a.far - 1) && playing(seat(a.far - 1) || { slot: -1 })) return false; return take(a); },
    // Your blow on an enemy that somebody else is busy with.
    pass(a, n, from, way, force, you) {
      if (!on() || !(n > 0)) return; if (a.pal) { if (a.hp <= 0) return false; const o = owed.get(a.slot) || { d: 0, w: 0, f: 1, p: null }; o.d += you ? n * .6 : n / 1.5; const w = Math.max(0, WAYS.indexOf(way || '')); if (w) { o.w = w; o.f = force; } o.p = [from.x, from.y, from.z]; owed.set(a.slot, o); return; }
      card.send({ t: 'hit', id: a.id, d: Math.round(n * 10) / 10, w: Math.max(0, WAYS.indexOf(way || '')), f: Math.round(force * 100) / 100, p: [from.x, from.y, from.z].map(v => Math.round(v * 100) / 100) }); },
    carry(a, dt) {
      if (a.pal) { const q = avatar(a.slot), p = pals.get(a.slot); if (!q) return; plain(a); a.p.copy(q.p); a.v.copy(q.v); a.face = q.face; a.hp = !p ? 100 : p.down ? 0 : Math.max(1, p.hp); a.st = p?.down ? 'down' : 'chase'; a.t = .5; a.cd = 9; return; }
      const o = a.net; if (!o) return; plain(a); if (a.seq && a.st === 'strike') a.ct += dt * (a.who?.pace || 1); a.victim = rival(a.far - 1); const age = Math.min(.25, now() - o.at); tmp.copy(o.p).addScaledVector(o.v, age); if (tmp.distanceTo(a.p) > 9) a.p.copy(tmp); else a.p.addScaledVector(o.v, age < .25 ? dt : 0).lerp(tmp, 1 - Math.exp(-dt * 12)); a.v.copy(o.v); a.face += Math.atan2(Math.sin(o.face - a.face), Math.cos(o.face - a.face)) * (1 - Math.exp(-dt * 14)); a.air = o.air;
    },
    // You are down: is there anybody who could still help you up?
    get hard() { return versus(); }, // nobody gets better by running away from a friend
    wait: () => !!card && others().length > 0, clear: w => !card || cleared >= w
  };
  // Who stands nearest to you and is still fighting.
  function helper() { let o = null, l = 1e9; for (const s of others()) { if (cage?.what === 'teams' && !along(s.slot)) continue; const p = fresh(s.slot), a = avatar(s.slot); if (!p || p.down || !a) continue; const d = a.p.distanceTo(pl.p); if (d < l) { l = d; o = s.slot; } } return o; }

  /* ---------- what goes out ---------- */
  function pack() {
    if (!on()) return null; const { me, ray, foes } = x, own = foes.filter(a => !a.far && !a.copied && !a.pal); for (const a of own) known(a); const l = own.slice(0, MOST), left = x.queue.length + own.filter(a => a.st !== 'dead').length, [lo, hi] = x.tint, b = new DataView(new ArrayBuffer(HEAD + l.length * ROW)), beam = ray.t > 0; seq = seq + 1 & 65535;
    b.setUint8(0, 3); b.setUint8(1, mine); b.setUint8(2, card.n & 255); b.setUint16(3, seq); b.setUint8(5, versus() ? round : x.wave < 0 ? 255 : x.wave); b.setUint8(6, x.rest > 0 ? 255 : Math.min(254, left)); b.setUint8(7, Math.round(clamp(me.hp, 0, 100))); b.setUint8(8, (x.mode === 'down' ? 1 : 0) | (beam ? 2 : 0) | (me.lit > 0 ? 4 : 0) | (x.surge.up ? 8 : 0));
    b.setUint8(9, Math.round(clamp(me.charge || 0, 0, 1) * 200)); [ray.d.x, ray.d.y, ray.d.z].forEach((v, i) => b.setInt16(10 + i * 2, beam ? s16(v, 30000) : 0)); b.setUint8(16, clamp(Math.round(ray.len || 0), 0, 255)); b.setUint8(17, clamp(Math.round((ray.w || 0) * 50), 0, 255)); b.setUint8(18, shocks & 255); b.setUint8(19, orbs & 255); [orbDir.x, orbDir.y, orbDir.z].forEach((v, i) => b.setInt16(20 + i * 2, s16(v, 30000)));
    [lo.r, lo.g, lo.b, hi.r, hi.g, hi.b].forEach((v, i) => b.setUint8(26 + i, Math.round(clamp(v, 0, 1) * 255))); b.setUint8(32, l.length);
    l.forEach((a, i) => { const o = HEAD + i * ROW, st = ST.indexOf(a.st); b.setUint16(o, a.id); b.setUint8(o + 2, a.gen); b.setUint8(o + 3, a.who ? 100 + a.who.n : Math.max(0, KINDS.indexOf(a.kind))); if (a.seq && a.chain && (a.st === 'wind' || a.st === 'strike')) { b.setUint16(o + 30, packed(a.chain)); b.setUint8(o + 32, a.i || 0); b.setUint8(o + 33, clamp(Math.round((a.ct || 0) * 60), 0, 255)); } b.setUint8(o + 4, st < 0 ? 1 : a.splat && st !== 7 ? 6 : st); b.setUint8(o + 5, (a.air ? 1 : 0) | (busy(a) ? 2 : 0) | (a.lit > 0 ? 4 : 0)); b.setFloat32(o + 6, a.p.x); b.setFloat32(o + 10, a.p.y); b.setFloat32(o + 14, a.p.z); [a.v.x, a.v.y, a.v.z].forEach((v, k) => b.setInt16(o + 18 + k * 2, s16(v, 100))); b.setInt16(o + 24, s16(Math.atan2(Math.sin(a.face), Math.cos(a.face)), 10000)); b.setUint8(o + 26, a.hp <= 0 ? 0 : clamp(Math.ceil(a.hp / a.d.hp * 255), 1, 255)); b.setUint8(o + 27, clamp(Math.round(a.t * 40), 0, 255)); b.setUint8(o + 28, clamp(Math.round((a.stay || 0) * 40), 0, 255)); b.setUint8(o + 29, Math.max(0, MOVES.indexOf(a.move || ''))); }); return b.buffer;
  }

  /* ---------- what comes in ---------- */
  function unpack(slot, b) {
    if (!on() || b.byteLength < HEAD || b.getUint8(2) !== (card.n & 255) || !playing(seat(slot) || { slot: -1 }) || slot === mine) return; const n = b.getUint8(32); if (n > MOST || b.byteLength !== HEAD + n * ROW) return; const s = b.getUint16(3); let p = pals.get(slot);
    if (!p) pals.set(slot, p = { slot, seq: -1, shocks: b.getUint8(18), orbs: b.getUint8(19), ray: new V(), od: new V(), lo: new THREE.Color(), hi: new THREE.Color(), k: 0, charge: 0 }); if (p.seq >= 0 && (s === p.seq || (s - p.seq & 65535) > 32767)) return;
    const f = b.getUint8(8), v3 = o => [0, 2, 4].map(k => b.getInt16(o + k) / 30000); Object.assign(p, { seq: s, at: now(), wave: b.getUint8(5), left: b.getUint8(6), hp: Math.min(100, b.getUint8(7)), down: !!(f & 1), beam: !!(f & 2), lit: !!(f & 4), up: !!(f & 8), charge: Math.min(1, b.getUint8(9) / 200), len: b.getUint8(16), w: Math.min(3, b.getUint8(17) / 50) }); p.ray.set(...v3(10)); p.od.set(...v3(20)); p.lo.setRGB(...[26, 27, 28].map(o => b.getUint8(o) / 255)); p.hi.setRGB(...[29, 30, 31].map(o => b.getUint8(o) / 255));
    const body = avatar(slot), k = b.getUint8(18), q = b.getUint8(19); if (k !== p.shocks) { p.shocks = k; if (body) { x.ring(body.p, .5, 6, .45, '#' + p.lo.getHexString(), false); x.burst(tmp.copy(body.p).setY(body.p.y + .6), 14, '#' + p.hi.getHexString(), 9, 4, 1.1); } } if (q !== p.orbs) { const m = Math.min(3, q - p.orbs & 255); p.orbs = q; if (body) for (let i = 0; i < m; i++) shoot(tmp.copy(body.p).setY(body.p.y + 1.2).addScaledVector(p.od, .8 + i * .9), p.od, 42, p.hi); }
    if (versus() && p.wave !== round) return; // from the round before
    for (let i = 0; i < n; i++) {
      const o = HEAD + i * ROW, id = b.getUint16(o), gen = b.getUint8(o + 2), num = b.getUint8(o + 3), who = num > 99 ? cage?.lots ? p.wave < LONG && p.wave === x.wave ? lot(p.wave).men.find(q => q.n === num - 100) : null : cage?.cast[num - 100] : null, kind = num > 99 ? who && 'man' : (!cage || cage.lots && p.wave === x.wave) && KINDS[num], st = ST[b.getUint8(o + 4)], fl = b.getUint8(o + 5), q = [6, 10, 14].map(k => b.getFloat32(o + k)); if (!kind || !st || !q.every(sane) || dead.has(id)) continue; let a = ids.get(id);
      if (!a) { if (st === 'dead' || x.mode === null || x.foes.length > 40 || town && Math.hypot(q[0] - pl.p.x, q[2] - pl.p.z) > 160) continue; spot = new V(...q); if (who) cage.mine.unshift(who); a = x.copy(kind); spot = null; if (!a) continue; if (who) dress(a); a.id = id; a.gen = gen; a.far = slot + 1; tougher(a); ids.set(id, a); a.p.set(...q); a.face = b.getInt16(o + 24) / 10000; }
      if (a.st === 'dead') continue; if (!a.far) { if (!beats(gen, slot, a)) continue; if (x.engaged(a)) { a.gen = Math.min(255, gen + 1); continue; } yieldTo(a, slot, gen); } else if (a.far - 1 !== slot) { if (!beats(gen, slot, a)) continue; a.far = slot + 1; a.gen = gen; } else if (gen < a.gen) continue; else a.gen = gen;
      const w = a.net ||= { p: new V(), v: new V() }; w.at = now(); w.p.set(...q); w.v.set(...[18, 20, 22].map(k => b.getInt16(o + k) / 100)); w.face = b.getInt16(o + 24) / 10000; w.air = !!(fl & 1); w.busy = !!(fl & 2); a.lit = fl & 4 ? 1 : 0; a.hp = b.getUint8(o + 26) / 255 * a.d.hp; a.gone = a.hp <= 0; /* beaten and still falling: nobody may bring them back with another blow */ if (a.gone) a.hp = .01; a.stay = b.getUint8(o + 28) / 40; a.move = MOVES[b.getUint8(o + 29)] || ''; const at = b.getUint8(o + 27) / 40; if (who) { const c = st === 'wind' || st === 'strike' ? unpacked(b.getUint16(o + 30)) : ''; if (!c) a.seq = a.chain = null; else if (c !== a.chain) { const l = string(who.style, c); a.chain = c; a.seq = l.every(Boolean) ? l : null; } if (a.seq) { const k = b.getUint8(o + 32), u = b.getUint8(o + 33) / 60; if (k !== a.i || Math.abs(u - a.ct) > .12) a.ct = u; a.i = k; } }
      if (st === 'dead') { buried(a); continue; } if (a.st !== st) { a.st = st; a.t = at; if (st === 'strike' && kind === 'spitter' && body) { dir.copy(body.p).sub(a.p); const l = dir.length() || 1; shoot(tmp.copy(a.p).setY(a.p.y + 1.3), dir.divideScalar(l), 15, LIME, l / 15); } } else if (Math.abs(a.t - at) > .2 && at < 6) a.t = at;
    }
  }
  function buried(a) { dead.add(a.id); ids.delete(a.id); a.far = 0; a.copied = true; plain(a); a.hp = 0; if (a.net) a.v.copy(a.net.v); x.fell(a); }
  const LIME = new THREE.Color('#9dff3a');

  // Only what makes sense gets through. from: the slot it comes from, game: the one in js/room.js, since a host who has left the raid still passes things on.
  function clean(m, from, game) {
    const o = { t: m.t, n: game.n, from }; if (m.t === 'hit') { if (!Array.isArray(m.p) || m.p.length !== 3 || !m.p.every(sane) || !sane(m.d) || !sane(m.f)) return null; return { ...o, id: m.id & 65535, d: clamp(m.d, 0, 400), w: clamp(m.w | 0, 0, 3), f: clamp(m.f, 0, 3), p: m.p }; }
    if (m.t === 'give') return Array.isArray(m.ids) ? { ...o, to: m.to | 0, ids: m.ids.slice(0, 40).map(i => i & 65535) } : null; if (m.t === 'more') return Array.isArray(m.k) ? { ...o, to: m.to | 0, k: m.k.slice(0, 20).map(k => clamp(k | 0, 0, KINDS.length - 1)) } : null; if (m.t === 'up') return { ...o, to: m.to | 0 };
    if (m.t === 'blow') return Array.isArray(m.p) && m.p.length === 3 && m.p.every(sane) && sane(m.d) && sane(m.f) ? { ...o, to: m.to | 0, d: clamp(m.d, 0, LIMIT), w: whole(m.w, 0, 3), f: clamp(m.f, 0, 2), p: m.p } : null;
    if (m.t === 'bell') return game.seats.find(playing)?.slot === from ? { ...o, r: whole(m.r, 0, 99), w: whole(m.w, -1, 3) } : null;
    if (m.t === 'rift') { const i = whole(m.i, 0, 9), s = whole(m.s, 0, 3); return s < 3 || game.seats.find(playing)?.slot === from ? { ...o, i, s } : null; }
    if (m.t === 'wave') return game.seats.find(playing)?.slot === from ? { ...o, w: clamp(m.w | 0, 0, LONG) } : null; return m.t === 'lost' && game.seats.find(playing)?.slot === from ? o : null;
  }
  function hear(m) {
    if (!on()) return; if (m.t === 'blow') { if (m.to === mine && versus() && !along(m.from)) x.blow(m.d, new V(...m.p), WAYS[m.w], m.f); } else if (m.t === 'bell') { if (versus() && m.r === round) bell(m.w); } else if (m.t === 'hit') { const a = ids.get(m.id); if (a && !a.far && a.st !== 'dead' && a.hp > 0) x.taken(a, m.d, new V(...m.p), WAYS[m.w], m.f); }
    else if (m.t === 'give') { if (m.to === mine) for (const i of m.ids) { const a = ids.get(i); if (a && a.far === m.from + 1) { take(a); a.warm = 0; } } }
    else if (m.t === 'more') { if (m.to === mine) { const w = {}; for (const k of m.k) w[KINDS[k]] = (w[KINDS[k]] || 0) + 1; x.refill(w, true); } }
    else if (m.t === 'up') { if (m.to === mine && x.mode === 'down') rise(name(m.from)); } else if (versus()) return; else if (m.t === 'rift') torn(m); else if (m.t === 'wave') { cleared = Math.max(cleared, m.w); hold = 0; if (x.mode === 'down') rise(); } else if (m.t === 'lost') x.stop('Down! They got all of you.');
  }
  function rise(who) { x.revive(BACK); told = false; snd.chime?.(); hint(who ? `${who} helps you up.` : 'You are back on your feet.', 2.5); }

  /* ---------- once a frame ---------- */
  function update(dt) {
    t += dt; if (!on()) { if (card && x && !x.active) ended('fled'); return; } const { me } = x; if (me.pvp > 0) me.pvp -= dt; if (versus()) rivals(); if (town) { hunting(dt); if (!card) return; } if ((flushT -= dt) <= 0) { flushT = .09; for (const [to, o] of owed) card.send({ t: 'blow', to, d: Math.round(Math.min(LIMIT, o.d) * 10) / 10, w: o.w, f: Math.round(o.f * 100) / 100, p: o.p.map(v => Math.round(v * 100) / 100) }); owed.clear(); }
    if (me.cool.shock > shockWas + 1) shocks++; shockWas = me.cool.shock; for (const o of x.orbs) { if (o.life > 0) { if (!orbWas.has(o)) { orbWas.add(o); orbs++; orbDir.copy(o.v).normalize(); } } else orbWas.delete(o); }
    for (const a of [...x.foes]) { if (a.warm > 0) a.warm -= dt; if (!a.far || a.assist || a.pal || a.st === 'dead') continue; const s = a.far - 1, there = seat(s); if (!there || !playing(there)) { if (card.seats.filter(q => playing(q) && (cage?.what !== 'teams' || a.side !== sideOf(q.slot)))[0]?.slot === mine) { take(a); a.warm = 0; } continue; } if (a.net && fresh(s) && pals.get(s).at - a.net.at > .8) buried(a); /* they go on talking, but not about this one */ } for (const [id, a] of ids) if (!x.foes.includes(a)) { ids.delete(id); dead.add(id); }
    for (const [s, p] of pals) if (!seat(s) || !playing(seat(s))) { hide(p); pals.delete(s); }
    if (x.mode === 'down') { // yours go to whoever still stands
      if (!told && me.ko < .6) { told = true; if (versus() && !others().some(s => along(s.slot))) hint('You are down. Watch how it ends.', 4); else if (others().length) hint(town ? 'Hold on. A friend can help you up, or you get up by yourself in a while.' : 'Hold on. A friend can help you up.', 4); } if (town && me.ko <= 0 && others().some(s => fresh(s.slot)?.down === false) && (downT += dt) > ALONE) { downT = 0; rise(); } if ((giveT -= dt) <= 0) { giveT = .7; const to = helper(), l = to === null ? [] : x.foes.filter(a => !a.far && a.st !== 'dead'); if (l.length) card.send({ t: 'give', to, ids: l.map(known) }); if (!cage && town?.now.stage !== 'hunt' && to !== null && x.queue.length) card.send({ t: 'more', to, k: x.queue.splice(0).map(k => Math.max(0, KINDS.indexOf(k))) }); }
    } else giveT = downT = 0;
    for (const p of pals.values()) { const a = avatar(p.slot), near = x.mode === 'fight' && p.down && along(p.slot) && a && now() - p.at < 1.5 && a.p.distanceTo(pl.p) < REACH; p.k = p.down && !(p.wait > 0) ? clamp(p.k + (near ? dt : -dt * .6), 0, HELP) : 0; p.wait = Math.max(0, (p.wait || 0) - dt); if (p.down && !p.asked) { p.asked = true; hint(!along(p.slot) ? `${name(p.slot)} is down!` : `${name(p.slot)} is down. Stand beside them to help them up.`, 3.5); } if (!p.down) p.asked = false; if (p.k >= HELP) { p.k = 0; p.wait = 1.5; card.send({ t: 'up', to: p.slot }); hint(`${name(p.slot)} is back on their feet.`, 2); } }
    calmT = town && x.mode === 'fight' && !town.src && (town.now.stage === 'hunt' || town.now.stage === 'halo') && !x.queue.length && !x.foes.some(a => !a.assist && x.live(a) && a.p.distanceTo(pl.p) < 50) ? calmT + dt : 0;
    { const o = x.mode === 'down' && others().some(s => along(s.slot) && fresh(s.slot)?.down === false && avatar(s.slot)?.p.distanceTo(pl.p) < REACH); helped = x.mode === 'down' ? clamp(helped + (o ? dt : -dt * .6), 0, HELP) : 0; }
    if (first() && versus()) { // who is still standing?
      const l = card.seats.filter(playing).map(s => s.slot === mine ? { side: sideOf(mine), up: x.mode === 'fight', left: x.queue.length + x.foes.filter(a => !a.far && !a.copied && a.st !== 'dead').length } : (p => p && p.wave === round ? { side: sideOf(s.slot), up: !p.down, left: p.left === 255 ? 9 : p.left } : null)(fresh(s.slot))), up = l.every(Boolean) && x.wave >= 0 ? new Set(l.filter(q => q.up).map(q => q.side)) : null;
      if (up && up.size < 2 && (cage.what === 'teams' || !up.size || !l.some(q => q.left))) { if ((lost += dt) > .8) { lost = 0; card.send({ t: 'bell', r: round, w: up.size ? [...up][0] : -1 }); } } else lost = 0;
    } else if (first()) { // the first of those who play says when it goes on, and when it is over
      const w = cleared + 1, l = others().map(s => fresh(s.slot)), my = x.wave === w && !(x.rest > 0) && !x.queue.length && !x.foes.some(a => !a.assist && a.st !== 'dead'); if (w < len && my && (w || gathered()) && l.every(p => p && p.wave === w && p.left === 0)) { if ((hold += dt) > .5) { hold = 0; card.send({ t: 'wave', w }); } } else hold = 0;
      if (card && x.mode === 'down' && me.ko <= 0 && l.every(p => p?.down)) { if ((lost += dt) > .8) { lost = 0; card.send({ t: 'lost' }); } } else lost = 0;
    }
    if (card) bars();
  }

  /* ---------- what you see of them ---------- */
  const glow = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false }), ballG = new THREE.IcosahedronGeometry(1, 2), tubeG = new THREE.CylinderGeometry(1, 1, 1, 14, 1, true).rotateX(Math.PI / 2).translate(0, 0, .5), bolts = [];
  // On the ground round a friend who is down: how close you have to be, and it fills up while you stand there.
  const floorG = new THREE.RingGeometry(REACH - .09, REACH, 64).rotateX(-Math.PI / 2), discG = new THREE.CircleGeometry(REACH - .09, 48).rotateX(-Math.PI / 2), rugs = new Map();
  function rug(slot, d, home) { let r = rugs.get(slot); if (!d) { if (r) r.visible = false; return; } if (!r) { r = new THREE.Group(); for (const [geo, o] of [[floorG, .9], [discG, .28]]) { const m = new THREE.Mesh(geo, glow('#7fe8a8', o)); m.renderOrder = 4; r.add(m); } rugs.set(slot, r); } if (r.parent !== home) home.add(r); r.visible = true; r.position.copy(avatar(slot).p); r.position.y += .07; r.children[1].scale.setScalar(Math.max(.001, d.k)); }
  function kit(p) { if (p.kit) return p.kit; const f = new Flame(), ball = new THREE.Mesh(ballG, glow('#fff', .8)), core = new THREE.Mesh(tubeG, glow('#fff', .8)), halo = new THREE.Mesh(tubeG, glow('#fff', .32)), end = new THREE.Mesh(ballG, glow('#fff', .6)); for (const m of [ball, core, halo, end]) { m.visible = false; m.frustumCulled = false; } g.scene.add(f.g, ball, core, halo, end); return p.kit = { f, ball, core, halo, end, k: 0 }; }
  function hide(p) { const k = p.kit; if (!k) return; for (const m of [k.ball, k.core, k.halo, k.end]) { m.removeFromParent(); m.material.dispose(); } k.f.g.removeFromParent(); k.f.g.material.dispose(); p.kit = null; }
  function shoot(from, d, speed, col, life = 1.1) { let b = bolts.find(b => b.life <= 0); if (!b) { if (bolts.length > 23) return; b = { m: new THREE.Mesh(ballG, glow('#fff', .85)), v: new V(), life: 0 }; g.scene.add(b.m); bolts.push(b); } b.life = life; b.m.position.copy(from); b.v.copy(d).multiplyScalar(speed); b.m.material.color.copy(col); b.m.scale.setScalar(.24); b.m.visible = true; }
  function draw(dt, cam) {
    for (let i = 0; i < 4; i++) rug(i, card ? api.down(i) : null, g.below() || g.scene);
    const home = g.below() || g.scene, here = o => { if (o.parent !== home) home.add(o); }; for (const b of bolts) here(b.m); for (const p of pals.values()) if (p.kit) for (const o of [p.kit.f.g, p.kit.ball, p.kit.core, p.kit.halo, p.kit.end]) here(o);
    for (const b of bolts) if (b.life > 0) { b.life -= dt; b.m.position.addScaledVector(b.v, dt); if (b.life <= 0) b.m.visible = false; }
    for (const p of pals.values()) {
      const a = avatar(p.slot), k = kit(p), here = a?.seen && now() - p.at < 1.5; k.f.tint(p.lo.toArray(), p.hi.toArray()); k.f.show(dt, a ? a.p : tmp.set(0, -900, 0), 1.85, .42, !here ? 0 : p.lit ? .8 : p.up ? .9 : p.charge > .3 ? .35 : 0, a?.v, cam, g.soft()); const c = here && !p.beam ? p.charge : 0; k.ball.visible = c > .05 || here && p.beam;
      if (k.ball.visible) { const s = Math.sin(a.face), C = Math.cos(a.face); k.ball.position.set(a.p.x + s * .55 - C * (p.beam ? 0 : .3), a.p.y + (p.beam ? 1.2 : 1), a.p.z + C * .55 + s * (p.beam ? 0 : .3)); k.ball.material.color.copy(p.hi); k.ball.scale.setScalar(p.beam ? p.w * .4 : .06 + .15 * c); }
      k.k += ((here && p.beam ? 1 : 0) - k.k) * (1 - Math.exp(-dt * 12)); const beam = k.k > .03 && a && p.ray.lengthSq() > .2; for (const m of [k.core, k.halo, k.end]) m.visible = beam; if (!beam) continue; k.core.position.copy(k.ball.visible ? k.ball.position : tmp.copy(a.p).setY(a.p.y + 1.2)); k.end.position.copy(k.core.position).addScaledVector(p.ray, p.len); k.halo.position.copy(k.core.position); for (const [m, w] of [[k.core, .55], [k.halo, 1.15]]) { m.lookAt(k.end.position); m.scale.set(p.w * w * k.k, p.w * w * k.k, Math.max(.1, p.len)); } k.end.scale.setScalar(p.w * 1.4 * k.k); k.core.material.color.copy(p.hi); k.halo.material.color.copy(p.lo); k.end.material.color.copy(p.lo);
    }
  }
  // The health of the others, under your own.
  const box = document.getElementById('pals'), rows = new Map();
  function bars() {
    const l = card ? others() : []; box.parentElement.classList.toggle('crew', !!card); if (box.hidden !== !l.length) box.hidden = !l.length; for (const [s, r] of rows) if (!l.some(q => q.slot === s)) { r.d.remove(); rows.delete(s); }
    for (const s of l) { let r = rows.get(s.slot); if (!r) { const d = document.createElement('div'), b = document.createElement('b'), i = document.createElement('i'), u = document.createElement('span'); b.textContent = s.name; u.append(i); d.append(b, u); box.append(d); rows.set(s.slot, r = { d, i, w: '' }); d.style.setProperty('--c', g.colour(s.slot)); } const p = pals.get(s.slot), w = Math.round(!p ? 100 : p.down ? p.k / HELP * 100 : p.hp) + '%'; if (r.w !== w) r.i.style.width = r.w = w; r.d.classList.toggle('down', !!p?.down); r.d.classList.toggle('foe', !along(s.slot)); r.d.setAttribute('aria-label', `${s.name}: ${p?.down ? 'down' : w}`); }
  }
  const api = {
    match, holds, launch, ended, get cage() { return cage; }, get wins() { return wins; }, get round() { return round; }, pack, unpack, clean, hear, update, draw, share, get on() { return on(); }, get n() { return card?.n; }, get pals() { return pals; }, get cleared() { return cleared; }, get ids() { return ids; },
    // The rifts of a siege: three, and one more for each of you. The host draws them.
    sites: n => g.rifts().crewed.pick(3 + n), get town() { return town; },
    // How hard the next one is. The host decides.
    plan() { const won = store.get('crewRaids', 0) || 0, lv = g.xeno().level; return { level: won < WAVES.length ? won : 2 + (won - 2) % 3, tier: lv >= 0 ? lv : won < 1 ? 0 : won < 3 ? 1 : 1 + (Math.random() * 2 | 0) }; },
    // The siege, on the way from one rift to the next or to the Halo: nobody is near, so it is no fight (main.js gives you the city's controls back).
    get lull() { return on() && calmT > .9; },
    // What is to be marked in the picture: every rift that is still open and who is there, and then the Halo.
    marks() { if (!town || !on()) return []; const o = town.now, h = town.R.heart(); if (o.stage === 'halo') return [{ id: 'halo', p: h, up: 9, name: 'The Halo', who: 'everybody meets here', main: true }]; if (o.stage !== 'hunt') return []; const flat = r => Math.hypot(r.p.x - pl.p.x, r.p.z - pl.p.z), l = o.list.filter(r => !r.shut), next = town.src ? null : l.filter(r => r.by < 0).sort((a, b) => flat(a) - flat(b))[0]; return l.filter(r => r !== town.src).map(r => ({ id: r.name, p: r.p, up: 3.4, name: 'Rift', who: r.by >= 0 ? name(r.by) + ' is there' : '', main: r === next })); },
    foe: slot => on() && !along(slot),
    // A friend who is down and can be helped up, and how far that has got. Nobody can be while you lie there yourself.
    down(slot) { const p = pals.get(slot), a = avatar(slot); return on() && p?.down && a && along(slot) && fresh(slot) ? { k: p.k / HELP, near: x.mode === 'fight' && a.p.distanceTo(pl.p) < REACH } : null; },
    // The same for you, as far as it can be told from here: who is nearest, how far off, and how long they have stood there.
    fallen() { if (!on() || x.mode !== 'down') return null; let by = null, far = 1e9; for (const s of others()) { const a = avatar(s.slot), p = fresh(s.slot); if (!a || !p || p.down || !along(s.slot)) continue; const d = a.p.distanceTo(pl.p); if (d < far) { far = d; by = s.slot; } } return { by, far, near: far < REACH, k: helped / HELP }; },
  }; return api;
}
