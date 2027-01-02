// The Pit, a caged ring in B1, and the two ranking lists: fighters down there and dancers in the clubs. Beat whoever stands one
// place above you and their place is yours. There are also free fights for all, where the others go for each other as well, and
// tournaments of three rounds with an entry fee and a proper prize. The fighting itself is in js/xeno.js, the dancing in js/battle.js.
import { goon } from './goons.js';
import { clamp, lerp, rng } from './core.js';
import { dressed, figure } from './people.js';
import { possessed } from './possessed.js';

const PLACES = 10, ROUND = ['Quarter-final', 'Semi-final', 'Final'];
export const FIGHTERS = [['Mara Volt', 'titan'], ['Old Anvil', 'titan'], ['Sable', 'mind'], ['Twist', 'cyclone'], ['Kestrel', 'flurry'], ['Bricks', 'titan'], ['Ninefold', 'cyclone'], ['Half Past', 'street'], ['Sparrow', 'flurry'], ['Dockside', 'street']]; // first place first
const DANCERS = ['Lux', 'Nova', 'Sora', 'Zed', 'Mika', 'Juno', 'Rio', 'Pixel', 'Bex', 'Ty'], STRANGERS = ['Rook', 'Pepper', 'Moss', 'Tin Lid', 'Echo', 'Ferry', 'Quill', 'Domino', 'Marlow', 'Static', 'Fuse', 'Lantern'], GIANTS = ['The Janitor', 'Granite', 'The Night Shift', 'Avalanche'];
const FFA = { 4: 50, 5: 70, 6: 95 }, CUP = { fight: { fee: 30, prize: 200, second: 60 }, dance: { fee: 20, prize: 120, second: 35 } };
// Survival. Waves without end, 4 to 10 of the possessed in each, and now and then something bigger. BOSS: every so many waves there is one for sure, after the third
// wave there may be one anyway. Those with a coat are half machine. hp: at wave 5 on Normal, before what each wave adds.
const BOSS = 5, SOONER = .14, BOSSES = [{ kind: 'elder', name: 'Xeno elder', hp: 720 }, { kind: 'hulk', name: 'Hybrid walker', hp: 700, size: 1.15 }, { kind: 'warden', name: 'Pit warden', hp: 620, size: 1.2 }, { kind: 'blade', name: 'Hybrid blade', hp: 640, size: 1.55 }, { kind: 'colossus', name: 'Colossus', hp: 1150, from: 10 }], CLUBS = ['street', 'techno', 'house', 'trance'], MANY = 300;
export const crowdOf = n => Math.min(10, 4 + Math.floor(n * .55)); // n: the wave, from 0
export const FAME = v => v < -15 ? 'Disliked' : v < 10 ? 'Unknown' : v < 30 ? 'Known' : v < 60 ? 'Popular' : 'Famous';
// What the Pit keeps shut until people know you, and how popular you have to have been once. What is open stays open, whatever you do afterwards: `renown` in
// your save is the most popular you have ever been. Whoever fought here before there were any locks starts with enough for what they had already done.
export const OPENS = { all: [10, 'free for all'], survival: [20, 'survival'], top: [20, 'the top five of the list'], cup: [35, 'the tournament'], brutal: [50, 'Brutal'] };
export function renown(store, fame = store.get('fame', 0)) {
  const kept = store.get('renown', null), had = typeof kept === 'number' && Number.isFinite(kept), listed = store.get('pitRank', 99) <= PLACES, lasted = store.get('pitBest', 0) > 0, cup = store.get('cups', {}).fight > 0;
  const n = Math.max(had ? kept : !(listed || lasted || cup) ? 0 : store.get('pitLevel', 0) > 1 ? 50 : cup ? 35 : 20, +fame || 0); if (n !== kept) store.set('renown', n); return n;
}
// How hard they are down here: health, blows, the wait between them, the warning before them and their pace; what it pays; how much you mend
// between rounds; how long they take a beating before they break free, and how many come at you at once in a free for all.
export const LEVELS = [{ name: 'Normal', hp: 1, hit: 1, wait: 1, wind: 1, pace: 1, pays: 1, mend: 35, bear: 2.8, gang: 1, crowd: 1, heals: 28 }, { name: 'Hard', hp: 1.12, hit: 1.25, wait: .75, wind: .85, pace: 1.05, pays: 1.5, mend: 15, bear: 1.7, gang: 2, crowd: 1.35, heals: 18 }, { name: 'Brutal', hp: 1.25, hit: 1.4, wait: .55, wind: .72, pace: 1.1, pays: 2.5, mend: 15, bear: 1.05, gang: 2, crowd: 1.7, heals: 12 }];
// One against one for a place on the list is the hardest thing down here, and meant to send you to the outfitter first. What they have on top of LEVELS, for the
// last on the list and the first: health, blows, the wait between them, how well they read you, how often they block, and how long they let you beat on them.
export const LADDER = { hp: [2.5, 2.1], hit: [2.8, 2.5], wait: [.4, .35], might: [.65, 1], guard: [.25, .38], bear: [.24, .18] };
const nth = n => n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'), esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);

// world, scene, at: where the ring is, once B1 exists. out: put the player back outside the cage.
export function createPit(store, pl, { hint, snd, xeno, pay, purse, room, out, start, dance, fame, famed, wonDuel, crew = null }) {
  const box = document.getElementById('rankBody'), looks = new Map(), read = (k, d) => { const v = store.get(k, d); return Number.isInteger(v) ? clamp(v, 1, PLACES + 1) : d; }; let now = null, deal = Math.max(0, Math.round(+store.get('fixed', 0)) || 0), level = /* deal: what the Goons pay you for losing your next match, 0 if nothing is agreed */ clamp(Math.round(+store.get('pitLevel', 0)) || 0, 0, 2); const L = () => LEVELS[level], worth = n => Math.round(n * L().pays);
  const open = k => renown(store) >= OPENS[k][0], shut = k => open(k) ? '' : `Opens at popularity ${OPENS[k][0]}. Yours is ${fame()}`; if (level > 1 && !open('brutal')) level = 1;
  const rank = { fight: read('pitRank', PLACES + 1), dance: read('danceRank', PLACES + 1) }, cups = Object.assign({ fight: 0, dance: 0 }, store.get('cups', {})), keep = k => store.set(k === 'fight' ? 'pitRank' : 'danceRank', rank[k]);
  const dress = (name, extra = {}) => () => { if (!looks.has(name)) { let h = 7; for (const c of name) h = h * 31 + c.charCodeAt(0) & 0xffff; const d = dressed(h % 3 ? 'street' : 'techno', rng(h + 3)); looks.set(name, figure({ ...d, ...extra, ink: { ...d.ink, ...extra.ink }, pack: false })); } return looks.get(name); };
  // How good somebody is, by their place: 1 the best, 10 the last on the list.
  function fighter(place, name = FIGHTERS[place - 1][0], style = FIGHTERS[place - 1][1], tough = 1, z = L()) {
    const k = clamp((PLACES - place) / (PLACES - 1), 0, 1); return { name, style, hp: Math.round(lerp(240, 860, k * k * .5 + k * .5) * tough * z.hp), hit: lerp(.65, 1.05, k) * z.hit, speed: lerp(4.8, 6.6, k), pace: lerp(.8, 1.08, k) * z.pace, wait: lerp(1.2, .55, k) * z.wait, wind: lerp(.5, .34, k) * z.wind, len: Math.round(lerp(3, 9, k)), guard: lerp(.06, .3, k), might: k, size: style === 'titan' ? 1.08 : 1, hard: place < 6, big: place === 1 && tough >= 1, dress: dress(name) };
  }
  function duelist(place, tough) { const f = fighter(place, undefined, undefined, tough), k = f.might, q = n => lerp(...LADDER[n], k); return { ...f, hp: Math.round(f.hp * q('hp')), hit: f.hit * q('hit'), wait: f.wait * q('wait'), might: q('might'), guard: q('guard'), patience: q('bear') }; }
  const giant = n => ({ ...fighter(3, GIANTS[(n - 1) % GIANTS.length], 'titan'), hp: Math.round((600 + 140 * Math.min(n, 5)) * L().hp), size: 1.2, hard: true, big: true, pays: worth(60 + 20 * Math.min(n, 5)) }), some = (list, n) => [...list].sort(() => Math.random() - .5).slice(0, n);
  if (rank.fight <= 3) store.set('goonOpen', 1);
  const skill = place => place > 7 ? 0 : place > 4 ? 1 : place > 1 ? 2 : 3, rise = (k, place) => { if (place >= rank[k]) return ''; rank[k] = place; keep(k); if (k === 'fight' && place <= 3) store.set('goonOpen', 1); return place === 1 ? ' You are number one!' : ` You are now ${nth(place)}.`; };

  // Who stands where: the list leaves you out, so everybody below you is one further down than their number. fall: one of them beat you, and you are below them now.
  const stand = place => place < rank.fight ? place : place + 1, fall = (place, board = 'fight') => {
    const was = rank[board];
    if (place < was) return '';
    rank[board] = Math.min(PLACES + 1, place + 1);
    keep(board);
    return " You drop from " + nth(was) + " to " + (rank[board] > PLACES ? 'off the list' : nth(rank[board])) + ".";
  };
  // The match was for the Goons to win. lost: you did as they said. Says so.
  function settled(lost) { if (!deal) return ''; const n = deal; deal = 0; store.set('fixed', 0); if (!crew?.on()) return ''; if (!lost) { crew.crossed(); return ' The Goons had their money on the other one. They are on their way.'; } if (n < 2) return ' The Goons are satisfied. For now.'; pay(n); return ` Somebody presses ${n} credits into your hand.`; }

  // Why you cannot have this fight yet, or nothing.
  const locked = what => what === 'duel' ? rank.fight - 1 <= 5 ? shut('top') : '' : OPENS[what] ? shut(what) : '';

  /* ---- in the ring ---- */
  const wages = o => Object.assign(o, { quick: .5, wits: true, level, mend: L().mend, bear: L().bear, gang: o.all ? L().gang : undefined, arena: room().arena, world: room().world, scene: room().scene, env: room().env, at: room().at, inside: true, mute: true, cheer: s => room().cheer(s), fell() { room().cheer(2.5); snd.cheer?.(.45); if (o.all && now) { const n = xeno.foes.filter(xeno.live).length; if (n) hint(n === 1 ? 'Only one left.' : `${n} left.`, 1.6); } } });
  // One wave: how many people, what comes with them, and who leads them.
  function wave(n, all = crowdOf(n), dice = Math.random) {
    const boss = (n + 1) % BOSS === 0 || n > 2 && dice() < SOONER, w = {}; let left = all - boss; const some = (k, c) => { c = Math.min(c, left - 2); if (c > 0) { w[k] = (w[k] || 0) + c; left -= c; } };
    if (n > 1 && dice() < .6) some('skitter', 1 + (dice() * 2.4 | 0)); if (n > 4 && dice() < .5) some('stalker', 1); if (n > 6 && dice() < .45) some('spitter', 1); if (n > 7 && dice() < .5) some('blade', 1); w.man = left; return { w, boss };
  }
  // Somebody in wave n, the i-th of them. n0: so that they do not all look alike. lead: the strongest of a later wave.
  function mob(n, i, n0, lead, z) { const q = n % 4 === 2 ? goon(['bruiser', 'lookout', 'bottler', 'bruiser', 'trigger'][i % 5], n0) : possessed(CLUBS[n0 % CLUBS.length], n0); return { ...q, hp: Math.round(q.hp * 1.15 * (1 + n * .075) * z.hp), hit: q.hit * (1.3 + n * .05) * z.hit, wait: q.wait * z.wait * Math.max(.6, 1 - n * .025), wind: q.wind * z.wind, pace: Math.min(1.15, q.pace + n * .012), len: Math.min(6, 3 + (n / 4 | 0)), guard: Math.min(.2, n * .012), hard: lead }; }
  // One that is not a person. b: what leads them if this is the one, more: how much stronger for a room full of you.
  function grown(a, b, n, z0, more = 1) { if (!b) { a.d = { ...a.d, hp: a.d.hp * .55 * (1 + n * .075) * z0.hp }; a.hp = a.d.hp; return; } a.boss = true; a.name = b.name; const hp = b.hp * (.8 + n * .05) * z0.hp * more, z = b.size || 1; a.d = { ...a.d, hp, hard: true, size: a.d.size * z }; a.hp = hp; a.r *= z; a.h *= z; a.g.scale.setScalar(a.d.size); a.bar.visible = true; }
  const bosses = (n, was) => BOSSES.filter(b => (b.from || 0) <= n && b !== was);
  function arena(kind, big) { const at = room().at; let q = null, far = -1; for (let i = 0; i < 24; i++) { const w = Math.random() * 6.3, R = big ? 4 + Math.random() * 5 : 5 + Math.random() * 7, x = at.x + Math.sin(w) * R, z = at.z + Math.cos(w) * R; let l = Math.min(12, Math.hypot(x - pl.p.x, z - pl.p.z)); for (const f of xeno.foes) l = Math.min(l, 3 * Math.hypot(x - f.p.x, z - f.p.z)); if (l > far) { far = l; q = at.clone().setX(x).setZ(z); } } return q; }
  function survive() {
    const o = now = { what: 'survival', wave: 0, held: 0, led: false, L: L(), cast: [], boss: null, best: best() }, phone = Math.min(innerWidth, innerHeight) < 600; let n0 = 0; const spare = {}; for (const k of ['man', 'skitter']) spare[k] = 1;
    xeno.launch('pit', 2, Object.assign(wages({}), { champ: null, survival: true, many: true, coat: 'xeno', cast: o.cast, waves: Array.from({ length: MANY }, () => spare), wages: Array.from({ length: MANY }, (_, i) => worth(6 + 3 * i)), mend: L().heals, most: phone ? 6 : 8, lead: .35, gang: 1, label: () => `Wave ${o.wave + 1}`,
      begin(n) {
        o.wave = n; o.led = false; const { w, boss } = wave(n); o.boss = null; for (const k in spare) delete spare[k]; xeno.refill(w); o.cast.length = 0; const gang = n % 4 === 2; for (let i = 0; i < w.man; i++) o.cast.push(mob(n, i, n0++, n > 5 && i === 0 && !boss, L())); this.gang = Math.min(3, 1 + (n > 0) + (n > 7)); this.bold = Math.min(4, 2 + (n / 5 | 0));
        if (boss) { const l = bosses(n, o.was); o.boss = o.was = l[Math.random() * l.length | 0]; xeno.refill({ [o.boss.kind]: 1 }, true); hint(`Wave ${n + 1}. ${o.boss.name} is with them.`, 4); snd.warn?.(); snd.boom?.(.9); } else hint(gang ? `Wave ${n + 1}: the Goons want a turn.` : n ? `Wave ${n + 1}: ${crowdOf(n)} of them.` : 'Something has got into them. Hold out as long as you can.', 3.5); snd.shriek?.(); room().cheer(n ? 2 : 4);
      },
      hatched(a) { if (a.man) return; const b = o.boss, led = !!b && b.kind === a.kind && !o.led; if (led) o.led = true; grown(a, led ? b : null, o.wave, L()); },
      spot: arena,
      between(n) { o.held = n + 1; room().cheer(o.boss ? 6 : 3); keepBest(n + 1); hint(`Wave ${n + 1} is over.${o.boss ? ' The big one is down.' : ''} The next is on its way.`, 3); snd.cheer?.(.6); },
      fell(a) { room().cheer(a.boss ? 5 : 1); if (!a.who?.kind) xeno.burst(a.p.clone().setY(a.p.y + 1.2), 16, '#a03cff', 3, 7, 1.2); } }));
  }
  const best = () => Math.max(0, Math.round(+store.get('pitBest', 0)) || 0), keepBest = n => { if (n > best()) store.set('pitBest', n); }, waves = n => `${n} ${n === 1 ? 'wave' : 'waves'}`;
  function begin(what, n = 4) { // 'duel', 'called' (n: the place of whoever called you out), 'all', 'cup' or 'survival'
    const next = Math.max(1, rank.fight - 1); room().shut(true);
    if (what === 'survival') survive();
    else if (what === 'duel') { const defend = rank.fight === 1, who = duelist(next, defend ? 1.15 : 1); now = { what, place: next, pays: worth(20 + (PLACES + 1 - next) * 6), L: L() }; launch({ cast: [who], waves: [{ man: 1 }], wages: [now.pays], label: () => who.name, begin: () => hint(defend ? `${who.name} wants the title back.` : `${who.name}, ${nth(next)} place. Win and it is yours.`, 4) }); }
    else if (what === 'called') { const who = duelist(n, rank.fight === 1 ? 1.15 : 1); now = { what: 'duel', place: n, risk: n >= rank.fight, pays: calls(n), L: L() }; launch({ cast: [who], waves: [{ man: 1 }], wages: [now.pays], label: () => who.name, begin: () => hint(`${who.name} wants your place. Lose, and it is theirs.`, 4) }); }
    else if (what === 'all') { const mid = clamp(rank.fight, 3, 9), cast = some(STRANGERS, n).map((name, i) => { const f = fighter(clamp(mid + i % 3, 1, 10), name, ['street', 'cyclone', 'flurry', 'titan'][Math.random() * 4 | 0], .42 * L().crowd); f.hard = false; return f; }); now = { what, n, L: L() }; launch({ all: true, cast, waves: [{ man: n }], wages: [worth(FFA[n])], label: () => 'Free for all', begin: () => hint('Everyone for themselves. Last one standing wins.', 4) }); }
    else {
      const cup = CUP.fight; pay(-cup.fee); const mid = clamp(rank.fight - 1, 3, 9), who = [fighter(mid + 1, ...pair()), fighter(mid - 1), fighter(Math.max(1, mid - 2))]; who[2].hard = true; now = { what, round: 0, L: L() }; const names = who.map(w => w.name);
      launch({ cast: who, waves: [{ man: 1 }, { man: 1 }, { man: 1 }], wages: [0, 0, worth(cup.prize)], label: () => ROUND[now?.round || 0], between: r => { if (now) now.round = r + 1; room().cheer(3); hint(`You are through. ${ROUND[r + 1]}: ${names[r + 1]}.`, 3.4); }, begin: r => hint(`${ROUND[r]}: you against ${names[r]}.`, 3) });
    }
    if (deal && now?.what === 'duel') { now.fixed = true; if (crew?.on()) setTimeout(() => { if (now?.fixed) hint('Remember: the Goons want you to lose this one.', 4); }, 4500); }
    snd.cheer?.(.6); room().cheer(3);
  }
  // Somebody from the list stops you in the street (js/rivals.js): a, already standing there. Win and their place is yours, as in the ring, for half as much again.
  const calls = place => worth((20 + (PLACES + 1 - place) * 6) * 1.5);
  function meet(a, place) { const z = L(); now = { what: 'duel', place, pays: calls(place), L: z }; xeno.launch('pit', 2, { start: [a], at: pl.p.clone(), waves: [{}], wages: [now.pays], cast: [], champ: null, mute: true, quick: .5, wits: true, level, mend: z.mend, bear: z.bear, label: () => a.name, cheer() { }, fell() { snd.cheer?.(.4); } }); hint(`${a.name}, ${nth(place)} place. Right here, right now.`, 3.5); }
  const pair = () => [some(STRANGERS, 1)[0], ['street', 'cyclone', 'flurry'][Math.random() * 3 | 0]];
  function launch(o) { const mild = o.waves.length === 1; xeno.launch('pit', 2, { ...wages(o), champ: mild ? giant : null }); }
  // How it ended: 'won', 'down' or 'fled'.
  function ended(how) {
    const o = now; now = null; if (!o) return; room().shut(false); const got = xeno.earned, left = xeno.standing || 0; if (how === 'won') { snd.cheer?.(1); room().cheer(7); }
    if (o.what === 'survival') { const n = o.held, top = n > o.best; hint(`${how === 'down' ? 'They got you' : 'You walk out'} after ${waves(n)}. ${got} credits.${top ? ' Your best so far!' : o.best ? ` Your best: ${o.best}.` : ''}`, 7); }
    else if (o.what === 'duel') hint(how === 'won' ? `You win ${got} credits.${rise('fight', o.place) || (rank.fight === 1 ? ' The title stays yours.' : ' Your place stays yours.')}${famed(3)}${o.fixed ? settled(false) : ''}` : `${how === 'down' ? 'Down and out.' : 'You walk away.'}${(o.risk ? fall(o.place) : '') || ' Your place on the list stays the same.'}${!o.fixed ? '' : how === 'down' ? settled(true) : crew?.on() ? ' The Goons say that does not count. They want to see you go down.' : ''}`, o.fixed ? 8 : 6);
    else if (o.what === 'all') { const cut = how === 'down' && left === 1 ? Math.round(FFA[o.n] * o.L.pays / 3) : 0; if (cut) pay(cut); hint(how === 'won' ? `Last one standing! ${got} credits.` : how === 'down' ? cut ? `Second place. ${cut} credits.` : `You come ${nth(left + 1)} out of ${o.n + 1}.` : 'You leave them to it.', 6); }
    else if (how === 'won') { cups.fight++; store.set('cups', cups); hint(`You win the tournament and ${got} credits!`, 7); } else { const cut = how === 'down' && o.round === 2 ? Math.round(CUP.fight.second * o.L.pays) : 0; if (cut) pay(cut); hint(`Out in the ${ROUND[o.round].toLowerCase()}.${cut ? ` ${cut} credits for coming second.` : ''}`, 6); }
    if (how === 'won' && o.what === 'duel') wonDuel?.();
    if (how !== 'won') out(); brief(); if (!box.closest('.sheet').hidden) write();
  }

  /* ---- on the dance floor ---- */
  const dancePay = place => 10 + (PLACES + 1 - place) * 3;
  function danceChallenge(place) {
    // The player's row shifts everyone below it down by one on the displayed list.
    const risk = place >= rank.dance, standing = risk ? place + 1 : place;
    const prize = Math.round(dancePay(place) * 1.5);
    return {
      name: DANCERS[place - 1], rank: standing, level: skill(place), prize, risk,
      title: risk ? 'Defend your rank' : 'Rank challenge',
      done(won, score, clean) {
        if (!won) return risk ? fall(place, 'dance') : ' You keep your rank.';
        pay(prize);
        return ' ' + prize + ' credits.' + (risk ? ' You defend your place!' : rise('dance', place)) + famed(4 + skill(place) + (clean >= .9 ? 2 : 0));
      },
      forfeit() { return risk ? fall(place, 'dance') : ''; }
    };
  }
  function rival(cup) { // who you dance against, for battle.launch()
    if (!cup) { const place = Math.max(1, rank.dance - 1), pays = dancePay(place); return { name: DANCERS[place - 1], rank: place, level: skill(place), done(won, score, clean) { if (!won) return ''; pay(pays); return ` ${pays} credits.${rise('dance', place)}${famed(4 + skill(place) + (clean >= .9 ? 2 : 0))}`; } }; } // the better they are, the more people talk about it, and a clean run is worth two more
    const c = CUP.dance; pay(-c.fee); const mid = clamp(rank.dance - 1, 3, 9), list = [mid + 1, mid - 1, Math.max(1, mid - 2)]; let r = 0; const make = () => ({ name: DANCERS[list[r] - 1], rank: list[r], level: clamp(skill(list[r]) + (r > 1 ? 1 : 0), 0, 3), title: ROUND[r], done(won) { if (!won) { const cut = r === 2 ? c.second : 0; if (cut) pay(cut); return ` Out in the ${ROUND[r].toLowerCase()}.${cut ? ` ${cut} credits for coming second.` : ''}`; } if (r === 2) { pay(c.prize); cups.dance++; store.set('cups', cups); return ` You win the tournament and ${c.prize} credits!${famed(12)}`; } return ` ${ROUND[r + 1]} next.${famed(3)}`; }, next() { return ++r < 3 ? make() : null; } }); return make();
  }

  /* ---- the sheet ---- */
  const levels = () => LEVELS.map((l, i) => { const no = i > 1 && shut('brutal'); return `<button data-level="${i}" aria-pressed="${i === level}"${no ? ' disabled' : ''}><b>${l.name}</b><small>${no ? `Popularity ${OPENS.brutal[0]}` : l.pays === 1 ? 'Usual pay' : `Pays ${l.pays} ×`}</small></button>`; }).join('');
  const shortly = [...document.querySelectorAll('[data-pits]')]; // the same in the list of all fights
  function brief() {
    for (const e of shortly) e.innerHTML = levels(); const say = { duel: rank.fight === 1 ? 'Defend your title' : 'Take the next place on the list', survival: `Waves of the possessed without end, and bosses.${best() ? ` Your best: ${waves(best())}` : ''}`, cup: `Entry ${CUP.fight.fee}, first prize ${worth(CUP.fight.prize)}` }; for (const n of [4, 5, 6]) say['all' + n] = `${worth(FFA[n])} credits for the last one standing`;
    for (const k in say) for (const e of document.querySelectorAll(`[data-pit=${k}]`)) { const no = locked(k.replace(/\d/, '')); e.disabled = !!no || k === 'cup' && purse() < CUP.fight.fee; e.querySelector('small').textContent = no || say[k]; }
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-level]'); if (!b) return; const near = b.parentNode; level = +b.dataset.level; store.set('pitLevel', level); brief(); if (!box.closest('.sheet').hidden) { write(); box.querySelector(`[data-level="${level}"]`)?.focus(); } else near.children[level]?.focus(); });
  function write() {
    const credits = purse(), list = (names, mine) => { const l = [...names]; l.splice(mine - 1, 0, null); return `<ol class="ranks">${l.map((n, i) => `<li${n ? '' : ' class="you" aria-current="true"'}><b>${i + 1}</b>${n ? esc(n) : 'You'}</li>`).join('')}</ol>`; }, b = (id, big, small, off, no = locked(id.replace(/\d/, ''))) => `<button data-go="${id}"${off || no ? ' disabled' : ''}><b>${big}</b><small>${no || small}</small></button>`;
    const f = rank.fight, d = rank.dance, F = Math.max(1, f - 1), D = Math.max(1, d - 1), P = [...FIGHTERS.map(q => q[0])], fee = k => credits < CUP[k].fee; const v = fame();
    box.innerHTML = `<p class="cr"><strong>${credits} credits</strong> · Popularity: ${FAME(v)} (${v > 0 ? '+' : ''}${v}). Bounties, sieges, freed clubs, flyers you help, dance battles and fights you win one against one all raise it, and it opens more of the Pit.</p><div class="mapg"><section><h3>The Pit</h3><p>${f > PLACES ? 'Not on the list yet.' : f === 1 ? 'You hold the title.' : `You are ${nth(f)}.`}${cups.fight ? ` Tournaments won: ${cups.fight}.` : ''} They see about four in ten of your attacks coming, and counter.${deal && crew?.on() ? ' <strong>The Goons want you to lose your next fight one against one.</strong>' : ''}</p><div class="levels" role="group" aria-label="How hard">${levels()}</div><div class="shop">${b('duel', f === 1 ? 'Defend the title' : `1 v 1: ${esc(P[F - 1])}`, `${f === 1 ? 'Against ' + esc(P[0]) : nth(F) + ' place'}, ${worth(20 + (PLACES + 1 - F) * 6)} credits`)}${b('bet', 'Bet on a fight', 'Two of them fight, you watch. Put up to 100 credits on one')}${b('survival', 'Survival', `Waves of 4 to 10 without end, bosses among them. ${best() ? `Your best: ${waves(best())}` : 'Pays for every wave'}`)}${b('cup', 'Tournament', fee('fight') ? `You need ${CUP.fight.fee} credits` : `Entry ${CUP.fight.fee}, three fights, first prize ${worth(CUP.fight.prize)}`, fee('fight'))}${[4, 5, 6].map(n => b('all' + n, `Free for all, ${n} others`, `${worth(FFA[n])} credits if you are last standing`)).join('')}</div>${list(P, f)}</section><section><h3>Dance floors</h3><p>${d > PLACES ? 'Not on the list yet.' : d === 1 ? 'Nobody dances better.' : `You are ${nth(d)}.`}${cups.dance ? ` Tournaments won: ${cups.dance}.` : ''}</p><div class="shop">${b('dance', d === 1 ? 'Defend the title' : `Battle: ${DANCERS[D - 1]}`, `${nth(D)} place, ${dancePay(D)} credits`)}${b('danceCup', 'Tournament', fee('dance') ? `You need ${CUP.dance.fee} credits` : `Entry ${CUP.dance.fee}, three battles, first prize ${CUP.dance.prize}`, fee('dance'))}</div>${list(DANCERS, d)}</section></div>`;
  }
  box.addEventListener('click', e => { const g = e.target.closest('[data-go]')?.dataset.go; if (!g) return; if (g === 'dance' || g === 'danceCup') return dance(g === 'danceCup'); start(g.startsWith('all') ? 'all' : g, +g.slice(3) || 0); });
  // For the fights with friends, js/squad.js. ring: everything about the place, how hard: 0 to 2. n others, strangers every time.
  const ring = (o, hard) => { const z = LEVELS[hard]; return Object.assign(wages(o), { level: hard, mend: z.mend, bear: z.bear, gang: o.all ? z.gang : undefined, champ: null }); };
  brief(); return { ring, duelist, wave, mob, grown, bosses, arena, levels: LEVELS, room, out, worth: (n, hard) => Math.round(n * LEVELS[hard].pays), strangers: n => some(STRANGERS, n), fighter, nth, locked, calls, stand, get deal() { return deal; }, set deal(n) { deal = n; store.set('fixed', n); brief(); }, get now() { return now; }, call: place => start('called', place), meet, begin, ended, rival, danceChallenge, write, brief, get level() { return level; }, set level(v) { level = v; brief(); }, rank, cups };
}
