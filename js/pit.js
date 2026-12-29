// The Pit, a caged ring in B1, and the two ranking lists: fighters down there and dancers in the clubs. Beat whoever stands one
// place above you and their place is yours. There are also free fights for all, where the others go for each other as well, and
// tournaments of three rounds with an entry fee and a proper prize. The fighting itself is in js/xeno.js, the dancing in js/battle.js.
import { clamp, lerp, rng } from './core.js';
import { dressed, figure } from './people.js';

const PLACES = 10, ROUND = ['Quarter-final', 'Semi-final', 'Final'];
const FIGHTERS = [['Mara Volt', 'titan'], ['Old Anvil', 'titan'], ['Sable', 'mind'], ['Twist', 'cyclone'], ['Kestrel', 'flurry'], ['Bricks', 'titan'], ['Ninefold', 'cyclone'], ['Half Past', 'street'], ['Sparrow', 'flurry'], ['Dockside', 'street']]; // first place first
const DANCERS = ['Lux', 'Nova', 'Sora', 'Zed', 'Mika', 'Juno', 'Rio', 'Pixel', 'Bex', 'Ty'], STRANGERS = ['Rook', 'Pepper', 'Moss', 'Tin Lid', 'Echo', 'Ferry', 'Quill', 'Domino', 'Marlow', 'Static', 'Fuse', 'Lantern'], GIANTS = ['The Janitor', 'Granite', 'The Night Shift', 'Avalanche'];
const FFA = { 4: 50, 5: 70, 6: 95 }, CUP = { fight: { fee: 30, prize: 200, second: 60 }, dance: { fee: 20, prize: 120, second: 35 } };
export const FAME = v => v < -15 ? 'Disliked' : v < 10 ? 'Unknown' : v < 30 ? 'Known' : v < 60 ? 'Popular' : 'Famous';
const nth = n => n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'), esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);

// world, scene, at: where the ring is, once B1 exists. out: put the player back outside the cage.
export function createPit(store, pl, { hint, snd, xeno, pay, purse, room, out, start, dance, fame }) {
  const box = document.getElementById('rankBody'), looks = new Map(), read = (k, d) => { const v = store.get(k, d); return Number.isInteger(v) ? clamp(v, 1, PLACES + 1) : d; }; let now = null;
  const rank = { fight: read('pitRank', PLACES + 1), dance: read('danceRank', PLACES + 1) }, cups = Object.assign({ fight: 0, dance: 0 }, store.get('cups', {})), keep = k => store.set(k === 'fight' ? 'pitRank' : 'danceRank', rank[k]);
  const dress = (name, extra = {}) => () => { if (!looks.has(name)) { let h = 7; for (const c of name) h = h * 31 + c.charCodeAt(0) & 0xffff; const d = dressed(h % 3 ? 'street' : 'techno', rng(h + 3)); looks.set(name, figure({ ...d, ...extra, ink: { ...d.ink, ...extra.ink }, pack: false })); } return looks.get(name); };
  // How good somebody is, by their place: 1 the best, 10 the last on the list.
  function fighter(place, name = FIGHTERS[place - 1][0], style = FIGHTERS[place - 1][1], tough = 1) {
    const k = clamp((PLACES - place) / (PLACES - 1), 0, 1); return { name, style, hp: Math.round(lerp(240, 860, k * k * .5 + k * .5) * tough), hit: lerp(.65, 1.05, k), speed: lerp(4.8, 6.6, k), pace: lerp(.8, 1.08, k), wait: lerp(1.2, .55, k), wind: lerp(.5, .34, k), len: Math.round(lerp(3, 9, k)), guard: lerp(.06, .3, k), size: style === 'titan' ? 1.08 : 1, hard: place < 6, big: place === 1 && tough >= 1, dress: dress(name) };
  }
  const giant = n => ({ ...fighter(3, GIANTS[(n - 1) % GIANTS.length], 'titan'), hp: 600 + 140 * Math.min(n, 5), size: 1.2, hard: true, big: true, pays: 60 + 20 * Math.min(n, 5) }), some = (list, n) => [...list].sort(() => Math.random() - .5).slice(0, n);
  const level = place => place > 7 ? 0 : place > 4 ? 1 : place > 1 ? 2 : 3, rise = (k, place) => { if (place >= rank[k]) return ''; rank[k] = place; keep(k); return place === 1 ? ' You are number one!' : ` You are now ${nth(place)}.`; };

  /* ---- in the ring ---- */
  const wages = o => Object.assign(o, { quick: .5, world: room().world, scene: room().scene, env: room().env, at: room().at, inside: true, mute: true, cheer: s => room().cheer(s), fell() { room().cheer(2.5); snd.cheer?.(.45); if (o.all && now) { const n = xeno.foes.filter(xeno.live).length; if (n) hint(n === 1 ? 'Only one left.' : `${n} left.`, 1.6); } } });
  function begin(what, n = 4) { // 'duel', 'all' or 'cup'
    const next = Math.max(1, rank.fight - 1); room().shut(true);
    if (what === 'duel') { const defend = rank.fight === 1, who = fighter(next, undefined, undefined, defend ? 1.15 : 1); now = { what, place: next, pays: 20 + (PLACES + 1 - next) * 6 }; launch({ cast: [who], waves: [{ man: 1 }], wages: [now.pays], label: () => who.name, begin: () => hint(defend ? `${who.name} wants the title back.` : `${who.name}, ${nth(next)} place. Win and it is yours.`, 4) }); }
    else if (what === 'all') { const mid = clamp(rank.fight, 3, 9), cast = some(STRANGERS, n).map((name, i) => { const f = fighter(clamp(mid + i % 3, 1, 10), name, ['street', 'cyclone', 'flurry', 'titan'][Math.random() * 4 | 0], .42); f.hard = false; return f; }); now = { what, n }; launch({ all: true, cast, waves: [{ man: n }], wages: [FFA[n]], label: () => 'Free for all', begin: () => hint('Everyone for themselves. Last one standing wins.', 4) }); }
    else {
      const cup = CUP.fight; pay(-cup.fee); const mid = clamp(rank.fight - 1, 3, 9), who = [fighter(mid + 1, ...pair()), fighter(mid - 1), fighter(Math.max(1, mid - 2))]; who[2].hard = true; now = { what, round: 0 }; const names = who.map(w => w.name);
      launch({ cast: who, waves: [{ man: 1 }, { man: 1 }, { man: 1 }], wages: [0, 0, cup.prize], label: () => ROUND[now?.round || 0], between: r => { if (now) now.round = r + 1; room().cheer(3); hint(`You are through. ${ROUND[r + 1]}: ${names[r + 1]}.`, 3.4); }, begin: r => hint(`${ROUND[r]}: you against ${names[r]}.`, 3) });
    }
    snd.cheer?.(.6); room().cheer(3);
  }
  const pair = () => [some(STRANGERS, 1)[0], ['street', 'cyclone', 'flurry'][Math.random() * 3 | 0]];
  function launch(o) { const mild = o.waves.length === 1; xeno.launch('pit', 2, { ...wages(o), champ: mild ? giant : null }); }
  // How it ended: 'won', 'down' or 'fled'.
  function ended(how) {
    const o = now; now = null; if (!o) return; room().shut(false); const got = xeno.earned, left = xeno.standing || 0; if (how === 'won') { snd.cheer?.(1); room().cheer(7); }
    if (o.what === 'duel') hint(how === 'won' ? `You win ${got} credits.${rise('fight', o.place) || ' The title stays yours.'}` : how === 'down' ? 'Down and out. Your place on the list stays the same.' : 'You walk away. Your place stays the same.', 6);
    else if (o.what === 'all') { const cut = how === 'down' && left === 1 ? Math.round(FFA[o.n] / 3) : 0; if (cut) pay(cut); hint(how === 'won' ? `Last one standing! ${got} credits.` : how === 'down' ? cut ? `Second place. ${cut} credits.` : `You come ${nth(left + 1)} out of ${o.n + 1}.` : 'You leave them to it.', 6); }
    else if (how === 'won') { cups.fight++; store.set('cups', cups); hint(`You win the tournament and ${got} credits!`, 7); } else { const cut = how === 'down' && o.round === 2 ? CUP.fight.second : 0; if (cut) pay(cut); hint(`Out in the ${ROUND[o.round].toLowerCase()}.${cut ? ` ${cut} credits for coming second.` : ''}`, 6); }
    if (how !== 'won') out(); if (!box.closest('.sheet').hidden) write();
  }

  /* ---- on the dance floor ---- */
  function rival(cup) { // who you dance against, for battle.launch()
    if (!cup) { const place = Math.max(1, rank.dance - 1), pays = 10 + (PLACES + 1 - place) * 3; return { name: DANCERS[place - 1], level: level(place), done(won) { if (!won) return ''; pay(pays); return ` ${pays} credits.${rise('dance', place)}`; } }; }
    const c = CUP.dance; pay(-c.fee); const mid = clamp(rank.dance - 1, 3, 9), list = [mid + 1, mid - 1, Math.max(1, mid - 2)]; let r = 0; const make = () => ({ name: DANCERS[clamp(list[r], 1, 10) - 1], level: clamp(level(list[r]) + (r > 1 ? 1 : 0), 0, 3), title: ROUND[r], done(won) { if (!won) { const cut = r === 2 ? c.second : 0; if (cut) pay(cut); return ` Out in the ${ROUND[r].toLowerCase()}.${cut ? ` ${cut} credits for coming second.` : ''}`; } if (r === 2) { pay(c.prize); cups.dance++; store.set('cups', cups); return ` You win the tournament and ${c.prize} credits!`; } return ` ${ROUND[r + 1]} next.`; }, next() { return ++r < 3 ? make() : null; } }); return make();
  }

  /* ---- the sheet ---- */
  function write() {
    const credits = purse(), list = (names, mine) => { const l = [...names]; l.splice(mine - 1, 0, null); return `<ol class="ranks">${l.map((n, i) => `<li${n ? '' : ' class="you" aria-current="true"'}><b>${i + 1}</b>${n ? esc(n) : 'You'}</li>`).join('')}</ol>`; }, b = (id, big, small, off) => `<button data-go="${id}"${off ? ' disabled' : ''}><b>${big}</b><small>${small}</small></button>`;
    const f = rank.fight, d = rank.dance, F = Math.max(1, f - 1), D = Math.max(1, d - 1), P = [...FIGHTERS.map(q => q[0])], fee = k => credits < CUP[k].fee; const v = fame();
    box.innerHTML = `<p class="cr"><strong>${credits} credits</strong> · Popularity: ${FAME(v)} (${v > 0 ? '+' : ''}${v})</p><div class="mapg"><section><h3>The Pit</h3><p>${f > PLACES ? 'Not on the list yet.' : f === 1 ? 'You hold the title.' : `You are ${nth(f)}.`}${cups.fight ? ` Tournaments won: ${cups.fight}.` : ''} Quick dodges come up about half as often in here.</p><div class="shop">${b('duel', f === 1 ? 'Defend the title' : `1 v 1: ${esc(P[F - 1])}`, `${f === 1 ? 'Against ' + esc(P[0]) : nth(F) + ' place'}, ${20 + (PLACES + 1 - F) * 6} credits`)}${b('cup', 'Tournament', fee('fight') ? `You need ${CUP.fight.fee} credits` : `Entry ${CUP.fight.fee}, three fights, first prize ${CUP.fight.prize}`, fee('fight'))}${[4, 5, 6].map(n => b('all' + n, `Free for all, ${n} others`, `${FFA[n]} credits if you are last standing`)).join('')}</div>${list(P, f)}</section><section><h3>Dance floors</h3><p>${d > PLACES ? 'Not on the list yet.' : d === 1 ? 'Nobody dances better.' : `You are ${nth(d)}.`}${cups.dance ? ` Tournaments won: ${cups.dance}.` : ''}</p><div class="shop">${b('dance', d === 1 ? 'Defend the title' : `Battle: ${DANCERS[D - 1]}`, `${nth(D)} place, ${10 + (PLACES + 1 - D) * 3} credits`)}${b('danceCup', 'Tournament', fee('dance') ? `You need ${CUP.dance.fee} credits` : `Entry ${CUP.dance.fee}, three battles, first prize ${CUP.dance.prize}`, fee('dance'))}</div>${list(DANCERS, d)}</section></div>`;
  }
  box.addEventListener('click', e => { const g = e.target.closest('[data-go]')?.dataset.go; if (!g) return; if (g === 'dance' || g === 'danceCup') return dance(g === 'danceCup'); start(g.startsWith('all') ? 'all' : g, +g.slice(3) || 0); });
  return { begin, ended, rival, write, rank, cups, get now() { return now; } };
}
