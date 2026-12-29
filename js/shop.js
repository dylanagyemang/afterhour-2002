// The outfitter: what credits buy for yourself. Upgrades make you hit harder, last longer and boost further, supplies are used up in
// a fight or a chase, and packs and clothes change how you fly and what you look like. Everything ends up in `gear`, which the
// fights, the chases and the flying read.
import { OUTFITS } from './people.js';

export const gear = { hit: 1, blast: 1, psi: 1, armour: 1, coil: 1, wide: 1, toss: 1, focus: 1, tank: 1, refill: 1, top: 62, turn: 2.3, pack: 'float' };
const RISING = 'I II III'.split(' '), KEEP = 5; // how many of one supply you can carry
const UPGRADES = [
  { id: 'hit', kind: 'fight', name: 'Power gloves', what: n => `Punches land ${n * 15}% harder`, cost: [60, 130, 240], set: n => gear.hit = 1 + n * .15 },
  { id: 'armour', kind: 'fight', name: 'Plated vest', what: n => `Blows hurt ${n * 12}% less`, cost: [60, 130, 240], set: n => gear.armour = 1 - n * .12 },
  { id: 'shock', kind: 'fight', name: 'Shock coil', what: n => `Shockwave ${n * 12}% wider and back ${n * 14}% sooner`, cost: [50, 110, 200], set: n => { gear.wide = 1 + n * .12; gear.coil = 1 - n * .14; } },
  { id: 'toss', kind: 'fight', name: 'Throwing arm', what: n => `Rubble hits ${n * 20}% harder`, cost: [40, 90, 170], set: n => gear.toss = 1 + n * .2 },
  { id: 'blast', kind: 'fight', name: 'Energy cell', what: n => `Blasts and beams hit ${n * 20}% harder`, cost: [50, 120, 220], set: n => gear.blast = 1 + n * .2 },
  { id: 'psi', kind: 'fight', name: 'Psi amplifier', what: n => `Power for throwing towers fills ${n * 30}% faster`, cost: [60, 140, 260], set: n => gear.psi = 1 + n * .3 },
  { id: 'focus', kind: 'fight', name: 'Focus chip', what: n => `Slow time and hiding last ${n * 25}% longer`, cost: [50, 110, 200], set: n => gear.focus = 1 + n * .25 },
  { id: 'tank', kind: 'boost', name: 'Bigger boost tank', what: n => `Boost lasts ${n * 35}% longer`, cost: [50, 120, 220], set: n => gear.tank = 1 + n * .35 },
  { id: 'refill', kind: 'boost', name: 'Fast charger', what: n => `Boost comes back ${n * 30}% faster`, cost: [40, 100, 190], set: n => gear.refill = 1 + n * .3 }
];
export const SUPPLIES = [
  { id: 'gel', key: '1', name: 'Medi-gel', short: 'Gel', what: 'Gives back 50 health', cost: 20 },
  { id: 'rush', key: '2', name: 'Adrenaline', short: 'Rush', what: 'Fills focus and boost, and hits land 60% harder for 10 seconds', cost: 25 },
  { id: 'flare', key: '3', name: 'Smoke flare', short: 'Smoke', what: 'Everyone after you is blind for 5 seconds', cost: 25 }
];
const PACKS = [
  { id: 'float', name: 'Float pack', what: 'The one you came with', cost: 0, top: 62, turn: 2.3 },
  { id: 'wings', name: 'Kestrel wings', what: 'Turns and stops much faster', cost: 160, top: 64, turn: 3.7 },
  { id: 'twin', name: 'Twin turbines', what: 'Top speed up by a fifth', cost: 280, top: 75, turn: 2.3 },
  { id: 'comet', name: 'Comet', what: 'The fastest there is, up by a third', cost: 520, top: 84, turn: 2.9 }
];
export const TRAILS = [
  { id: 'ice', name: 'Ice', cost: 0, c: [[.05, .5, .9], [.75, 1, 1]] }, { id: 'ember', name: 'Ember', cost: 30, c: [[.9, .16, .02], [1, .85, .4]] }, { id: 'lime', name: 'Lime', cost: 30, c: [[.2, .75, .05], [.9, 1, .5]] },
  { id: 'rave', name: 'Pink', cost: 30, c: [[.75, .04, .55], [1, .7, .95]] }, { id: 'gold', name: 'Gold', cost: 60, c: [[.8, .45, .02], [1, .95, .65]] }
];
const TITLES = { fight: ['Fighting', 'Works against monsters and SWAT.'], boost: ['Boost', 'For chases, heists and courier shifts, where boost runs out.'] };
const css = c => `rgb(${c.map(v => Math.round(Math.sqrt(v) * 255)).join()})`;

// purse and pay: your credits. worn: called when clothes, pack or trail change. picture(kind, id): a small picture or null. use(id): does
// what a supply does and says whether it could.
export function createShop(store, { purse, pay, hint, snd, worn, picture, use, near3 }) {
  const page = document.getElementById('shopBody'), kit = document.getElementById('kit'), save = Object.assign({ up: {}, bag: {}, packs: [], clothes: [], trails: [], pack: 'float', trail: 'ice' }, store.get('shop', {})), keep = () => store.set('shop', save);
  let outfit = store.get('outfit', 'float'), kitWas = '';
  const level = id => Math.min(3, save.up[id] | 0), has = (kind, q) => !q.cost || save[kind].includes(q.id), clothes = Object.entries(OUTFITS).map(([id, o]) => ({ id, name: o.name, cost: o.cost || 0 }));
  function apply() { for (const u of UPGRADES) u.set(level(u.id)); const p = PACKS.find(p => p.id === save.pack && has('packs', p)) || PACKS[0]; save.pack = p.id; Object.assign(gear, { top: p.top, turn: p.turn, pack: p.id }); if (!TRAILS.some(q => q.id === save.trail && has('trails', q))) save.trail = 'ice'; if (!clothes.some(c => c.id === outfit && has('clothes', c))) outfit = 'float'; }
  const buy = cost => { if (purse() < cost) return false; pay(-cost); snd.chime(); return true; };
  function wear(id) { const c = clothes.find(c => c.id === id); if (!c || !has('clothes', c)) return; outfit = id; store.set('outfit', id); worn(); }
  const api = {
    save, get outfit() { return outfit; }, wear, level, get trail() { return TRAILS.find(q => q.id === save.trail) || TRAILS[0]; }, get wardrobe() { return clothes.filter(c => has('clothes', c)); }, count: id => save.bag[id] | 0,
    // Use one of a supply. Says no when there is none left or it would be wasted.
    take(id) { const s = SUPPLIES.find(s => s.id === id); if (!api.count(id)) { hint(`You have no ${s.name.toLowerCase()} left. The outfitter sells it.`, 2.2); return false; } if (!use(id)) return false; save.bag[id]--; keep(); api.show(true); return true; },
    // The small row of supplies beside a fight or a chase.
    show(on) { const s = on && SUPPLIES.some(s => api.count(s.id)) ? SUPPLIES.filter(s => api.count(s.id)).map(s => { const b = near3('', s.key, { gel: '\u2190', rush: '\u2191', flare: '\u2192' }[s.id]); return `<button data-use="${s.id}">${b ? `<kbd>${b}</kbd>` : ''}${s.short}<b>${api.count(s.id)}</b></button>`; }).join('') : ''; if (s === kitWas) return; kitWas = s; kit.innerHTML = s; kit.hidden = !s; },
    write() {
      const cr = purse(), card = (data, name, sub, { on = false, off = false, pic = '', pips = '' } = {}) => `<button ${data} ${off ? 'disabled' : ''} ${on === null ? '' : `aria-pressed="${on}"`}>${pic}<span>${name}</span>${pips}<small>${sub}</small></button>`;
      const pic = (kind, id) => { const p = picture(kind, id); return p ? `<img src="${p}" alt="" width="96" height="120">` : ''; }, choose = (kind, list, now, sub) => list.map(q => { const own = has(kind, q), on = own && now === q.id; return card(`data-${kind}="${q.id}"`, q.name, `${sub ? sub(q) + '. ' : ''}${on ? kind === 'clothes' ? 'Wearing it' : 'In use' : own ? 'Yours' : q.cost + ' credits'}`, { on, off: !own && cr < q.cost, pic: kind === 'trails' ? `<i class="stripe" style="background:linear-gradient(90deg,${css(q.c[1])},${css(q.c[0])})"></i>` : pic(kind, q.id) }); }).join('');
      page.innerHTML = `<p class="cr"><b>${cr}</b> credits. Heists, courier shifts, fights and the scavengers of 2602 pay more.</p>` +
        ['fight', 'boost'].map(k => `<h3>${TITLES[k][0]}</h3><p>${TITLES[k][1]}</p><div class="shop">${UPGRADES.filter(u => u.kind === k).map(u => { const n = level(u.id), full = n > 2; return card(`data-up="${u.id}"`, `${u.name}${full ? '' : ' ' + RISING[n]}`, `${u.what(full ? 3 : n + 1)}. ${full ? 'All yours' : u.cost[n] + ' credits'}`, { on: full, off: !full && cr < u.cost[n], pips: `<em aria-label="Level ${n} of 3">${'\u25cf'.repeat(n)}${'\u25cb'.repeat(3 - n)}</em>` }); }).join('')}</div>`).join('') +
        `<h3>Supplies</h3><p>Use them in a fight or a chase with <b>1</b>, <b>2</b> and <b>3</b>, a tap, or the D-pad. You can carry five of each.</p><div class="shop">${SUPPLIES.map(s => { const n = api.count(s.id); return card(`data-supply="${s.id}"`, s.name, `${s.what}. ${n >= KEEP ? 'Your bag is full' : s.cost + ' credits'}`, { on: null, off: n >= KEEP || cr < s.cost, pips: `<em>You have ${n}</em>` }); }).join('')}</div>` +
        `<h3>Jetpacks</h3><p>Races and tag stay fair: everyone flies the same there.</p><div class="shop pics">${choose('packs', PACKS, save.pack, q => q.what)}</div><h3>Exhaust</h3><div class="shop">${choose('trails', TRAILS, save.trail)}</div><h3>Clothes</h3><div class="shop pics">${choose('clothes', clothes, outfit)}</div>`;
    }
  };
  page.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset; let sel = '';
    if (d.up) { const u = UPGRADES.find(u => u.id === d.up), n = level(u.id); if (n < 3 && buy(u.cost[n])) save.up[u.id] = n + 1; sel = `[data-up=${d.up}]`; }
    if (d.supply) { const s = SUPPLIES.find(s => s.id === d.supply); if (api.count(s.id) < KEEP && buy(s.cost)) save.bag[s.id] = api.count(s.id) + 1; sel = `[data-supply=${d.supply}]`; }
    for (const [kind, list] of [['packs', PACKS], ['trails', TRAILS], ['clothes', clothes]]) if (d[kind]) { const q = list.find(q => q.id === d[kind]); sel = `[data-${kind}=${q.id}]`; if (!has(kind, q)) { if (!buy(q.cost)) break; save[kind].push(q.id); } if (kind === 'clothes') { outfit = q.id; store.set('outfit', q.id); } else save[kind === 'packs' ? 'pack' : 'trail'] = q.id; apply(); worn(); }
    apply(); keep(); api.write(); page.querySelector(sel)?.focus();
  });
  kit.addEventListener('pointerdown', e => { const b = e.target.closest('[data-use]'); if (b) { e.preventDefault(); e.stopPropagation(); api.take(b.dataset.use); } });
  apply(); return api;
}
