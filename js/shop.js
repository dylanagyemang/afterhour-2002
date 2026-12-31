// The outfitter: what credits buy for yourself. Upgrades make you hit harder, last longer and boost further, supplies are used up in
// a fight or a chase, and packs and clothes change how you fly and what you look like. Everything ends up in `gear`, which the
// fights, the chases and the flying read.
import { OUTFITS } from './people.js';
import { DYES } from './look.js';
import { btn, key } from './binds.js';
import { GUNS, HANDS, gunOf } from './guns.js';
import { RAIN } from './aura.js';
import { missing } from './deeds.js';

export const gear = { hit: 1, blast: 1, psi: 1, armour: 1, coil: 1, wide: 1, toss: 1, focus: 1, tank: 1, refill: 1, foot: 1, sprint: false, stride: false, top: 62, turn: 2.3, pack: 'float', nova: false, warp: 0, pause: 0, grip: 0, drain: 0, gun: HANDS, styles: ['street'], quick: 1, hold: 1, climb: 1, read: 1, sense: .2, light: [[.05, .5, .9], [.75, 1, 1]] };
const RISING = 'I II III IV'.split(' '), KEEP = 5; // how many of one supply you can carry
const GRADE = (n, ...l) => l[n]; // what a skill is worth when you start out, and after each of its three lessons
let near3a = (a, b) => b; // the words for whatever you play with: see createShop
const UPGRADES = [
  { id: 'quick', kind: 'skill', keep: true, name: 'Bullet combos', what: n => `Quick keys light up after ${GRADE(n, 30, 50, 75, 100)}% of the combos you finish on strong ones`, cost: [70, 140, 260], set: n => gear.quick = GRADE(n, .3, .5, .75, 1) },
  { id: 'hold', kind: 'skill', keep: true, name: 'Throws', what: n => `Your grip is ${GRADE(n, 0, 30, 70, 120)}% better: big ones shake you off less, and nobody tears loose as easily. With the warp you also throw from one to the next`, cost: [50, 110, 200], set: n => { gear.hold = GRADE(n, .6, .78, 1, 1.3); gear.grip = n; } },
  { id: 'climb', kind: 'skill', keep: true, name: 'Giant combos', what: n => `${GRADE(n, 45, 65, 85, 100)}% of your combos on big ones go for the knees, the chest and the jaw`, cost: [60, 130, 240], set: n => gear.climb = GRADE(n, .45, .65, .85, 1) },
  { id: 'read', kind: 'skill', keep: true, name: 'Counters', what: n => `Strong ones who miss you lose their balance ${GRADE(n, 0, 30, 55, 90)}% more often, and you may answer more of their counters`, cost: [70, 140, 260], set: n => gear.read = GRADE(n, .65, .85, 1, 1.25) },
  { id: 'sense', kind: 'skill', keep: true, name: 'Danger sense', what: n => `You sense ${GRADE(n, 20, 45, 70, 95)}% of those who power up or charge a blast. The others you have to see or hear for yourself`, cost: [80, 160, 280], set: n => gear.sense = GRADE(n, .2, .45, .7, .95) },
  { id: 'warp', kind: 'art', keep: true, name: 'Warp', what: n => `In a fight, come out behind your target with a blow, or meet whoever you sent flying. ${GRADE(n, '', 'Again after 10 seconds', 'Again after 5 seconds', 'As often as you like')}. ${near3a('Hold Punch, or tap it again while they fly', `Hold ${key('punch')}, or press it again while they fly`, `Hold ${btn('punch')}, or press it again while they fly`)}`, cost: [220, 320, 450], set: n => { gear.warp = n; gear.pause = GRADE(n, 0, 10, 5, 0); } },
  { id: 'drain', kind: 'art', keep: true, name: 'Power drain', what: n => `Drink what is left of ${GRADE(n, '', 'small ones who are nearly beaten', 'strong fighters, captains and super soldiers too', 'big ones too', 'bosses, elders and colossi too')}, and heal by it. ${near3a('Punch and Kick together', `${key('punch')} and ${key('kick')} together`, `${btn('punch')} and ${btn('kick')} together`)}, without steering`, cost: [120, 180, 280, 420], set: n => gear.drain = n },
  { id: 'hit', kind: 'fight', name: 'Power gloves', what: n => `Punches land ${n * 15}% harder`, cost: [60, 130, 240], set: n => gear.hit = 1 + n * .15 },
  { id: 'armour', kind: 'fight', name: 'Plated vest', what: n => `Blows hurt ${n * 12}% less`, cost: [60, 130, 240], set: n => gear.armour = 1 - n * .12 },
  { id: 'shock', kind: 'fight', name: 'Shock coil', what: n => `Shockwave ${n * 12}% wider and back ${n * 14}% sooner`, cost: [50, 110, 200], set: n => { gear.wide = 1 + n * .12; gear.coil = 1 - n * .14; } },
  { id: 'toss', kind: 'fight', name: 'Throwing arm', what: n => `Rubble hits ${n * 20}% harder`, cost: [40, 90, 170], set: n => gear.toss = 1 + n * .2 },
  { id: 'blast', kind: 'fight', name: 'Energy cell', what: n => `Blasts and beams hit ${n * 20}% harder`, cost: [50, 120, 220], set: n => gear.blast = 1 + n * .2 },
  { id: 'psi', kind: 'fight', name: 'Psi amplifier', what: n => `Power for throwing towers fills ${n * 30}% faster`, cost: [60, 140, 260], set: n => gear.psi = 1 + n * .3 },
  { id: 'focus', kind: 'fight', name: 'Focus chip', what: n => `Slow time and hiding last ${n * 25}% longer`, cost: [50, 110, 200], set: n => gear.focus = 1 + n * .25 },
  { id: 'tank', kind: 'boost', name: 'Bigger boost tank', what: n => `Boost lasts ${n * 35}% longer`, cost: [50, 120, 220], set: n => gear.tank = 1 + n * .35 },
  { id: 'refill', kind: 'boost', name: 'Fast charger', what: n => `Boost comes back ${n * 30}% faster`, cost: [40, 100, 190], set: n => gear.refill = 1 + n * .3 },
  { id: 'foot', kind: 'foot', name: 'Sprung soles', what: n => `Walk, run and climb ${n * 20}% faster, and jump higher from a run${n > 2 ? '. A sprint is nearly as fast as flying on boost' : ''}`, cost: [50, 120, 220], set: n => { gear.foot = 1 + n * .2; gear.sprint = n > 2; } }
];
export const SUPPLIES = [
  { id: 'gel', name: 'Medi-gel', short: 'Gel', what: 'Gives back 50 health', cost: 20 },
  { id: 'rush', name: 'Adrenaline', short: 'Rush', what: 'Fills focus and boost, and hits land 60% harder for 10 seconds', cost: 25 },
  { id: 'flare', name: 'Smoke flare', short: 'Smoke', what: 'Everyone after you is blind for 5 seconds', cost: 25 }
];
// How you can fight. What they are like is STYLES in js/xeno.js.
const FORMS = [
  { id: 'street', name: 'Street', what: 'Boxing and kickboxing, with the most combos', cost: 0 },
  { id: 'cyclone', name: 'Cyclone', what: 'Spinning blows that hit everyone around you', cost: 90 },
  { id: 'flurry', name: 'Flurry', what: 'Up to nine blows in a second and a half. Fills power fast', cost: 140 },
  { id: 'titan', name: 'Titan', what: 'Slow and crushing. Breaks shields and cracks the ground', cost: 160 },
  { id: 'mind', name: 'Mind', what: 'Strikes without touching, from up to 15 metres', cost: 260 }
];
const PACKS = [
  { id: 'float', name: 'Float pack', what: 'The one you came with. Two clean, quiet cones', cost: 0, top: 62, turn: 2.3 },
  { id: 'wings', name: 'Kestrel wings', what: 'Turns and stops much faster. Fine lines off every feather', cost: 160, top: 64, turn: 3.7 },
  { id: 'twin', name: 'Twin turbines', what: 'Top speed up by a fifth. Shock rings and a twisted wake', cost: 280, top: 75, turn: 2.3 },
  { id: 'comet', name: 'Comet', what: 'The fastest there is, up by a third. A broad tail full of sparks', cost: 520, top: 84, turn: 2.9 },
  { id: 'aura', name: 'No pack, just aura', what: 'A flame in your exhaust colour carries you, and trails behind when you charge or vanish', cost: 600, top: 80, turn: 3.3 }
];
// What you learn once and keep.
const ARTS = [{ id: 'nova', name: 'Explosion', what: 'Badly hurt, or full after powering up, let it all go at once: everyone and everything within 17 metres', cost: 450, how: near3 => near3('Tap Explode when it lights up', `${key('nova')}, or ${key('kick')} while you hold ${key('blast')}`, `${btn('kick')} while you hold ${btn('blast')}`) },
  { id: 'stride', name: 'Mach running', what: 'Run faster than sound: up a front, over the roof and down the other side, or straight through a tower. In the Warren along the walls and upside down', cost: 500, how: near3 => near3('On the ground tap Boost twice and hold it', `On the ground press ${key('run')} twice and hold it`, `On the ground press ${btn('run') || 'boost'} twice and hold it`) }];
export const TRAILS = [
  { id: 'ice', name: 'Ice', cost: 0, c: [[.05, .5, .9], [.75, 1, 1]] }, { id: 'ember', name: 'Ember', cost: 30, c: [[.9, .16, .02], [1, .85, .4]] }, { id: 'lime', name: 'Lime', cost: 30, c: [[.2, .75, .05], [.9, 1, .5]] },
  { id: 'rave', name: 'Pink', cost: 30, c: [[.75, .04, .55], [1, .7, .95]] }, { id: 'gold', name: 'Gold', cost: 60, c: [[.8, .45, .02], [1, .95, .65]] },
  { id: 'cobalt', name: 'Cobalt', cost: 40, c: [[.02, .1, 1], [.55, .78, 1]] }, { id: 'violet', name: 'Violet', cost: 40, c: [[.36, .07, 1], [.88, .74, 1]] }, { id: 'crimson', name: 'Crimson', cost: 50, c: [[.85, .01, .03], [1, .58, .5]] }, { id: 'jade', name: 'Jade', cost: 50, c: [[0, .62, .34], [.68, 1, .88]] },
  { id: 'sunset', name: 'Sunset', cost: 70, c: [[.95, .06, .36], [1, .82, .3]] }, { id: 'moon', name: 'Moonlight', cost: 80, c: [[.5, .58, .74], [1, 1, 1]] }, { id: 'shadow', name: 'Shadow', cost: 90, c: [[.13, 0, .24], [.62, .16, .9]] },
  { id: 'rainbow', name: 'Rainbow', cost: 150, c: RAIN.c, css: 'linear-gradient(90deg,#ff5a5a,#ffb03a,#f4ee4a,#54e070,#4ac8ff,#6a7bff,#d868ff)' }
];
const PAINT = { shell: 'Body', band: 'Stripes and fins', lamp: 'Lights' }; // the parts of a jetpack you can colour, for nothing
const TITLES = { skill: ['Fighting skills', 'You know the basics of all five. Each lesson makes them come off more often, and nobody can take it from you.'], fight: ['Fighting', 'Works against monsters and SWAT.'], boost: ['Boost', 'For chases, heists and courier shifts, where boost runs out.'], foot: ['On foot', 'Roof runs stay fair: everyone runs the same there.'] };
const css = c => `rgb(${c.map(v => Math.round(Math.sqrt(v) * 255)).join()})`;

// purse and pay: your credits. worn: called when clothes, pack or trail change. picture(kind, id): a small picture or null. use(id): does
// what a supply does and says whether it could.
export function createShop(store, { purse, pay, hint, snd, worn, picked, picture, use, near3, style }) {
  near3a = near3; const page = document.getElementById('shopBody'), kit = document.getElementById('kit'), save = Object.assign({ up: {}, bag: {}, packs: [], clothes: [], trails: [], arts: [], guns: [], forms: [], pack: 'float', trail: 'ice', gun: 'hands', paint: {} }, store.get('shop', {})), keep = () => store.set('shop', save);
  if (!store.get('shop', null)?.forms) { const was = store.get('style', 'street'); if (was !== 'street' && FORMS.some(q => q.id === was)) { save.forms = [was]; keep(); } } // who played before the styles were for sale keeps the one they had chosen
  let outfit = store.get('outfit', 'float'), kitWas = '';
  const level = id => Math.min(UPGRADES.find(u => u.id === id)?.cost.length ?? 3, save.up[id] | 0), has = (kind, q) => !q.cost || save[kind].includes(q.id), clothes = Object.entries(OUTFITS).map(([id, o]) => ({ id, name: o.name, cost: o.cost || 0 }));
  function apply() { gear.styles = FORMS.filter(q => has('forms', q)).map(q => q.id); for (const u of UPGRADES) u.set(level(u.id)); const p = PACKS.find(p => p.id === save.pack && has('packs', p)) || PACKS[0]; save.pack = p.id; Object.assign(gear, { top: p.top, turn: p.turn, pack: p.id, nova: save.arts.includes('nova'), stride: save.arts.includes('stride') }); if (!TRAILS.some(q => q.id === save.trail && has('trails', q))) save.trail = 'ice'; if (!has('guns', gunOf(save.gun))) save.gun = 'hands'; gear.gun = gunOf(save.gun); gear.light = TRAILS.find(q => q.id === save.trail).c; if (!clothes.some(c => c.id === outfit && has('clothes', c))) outfit = 'float'; }
  save.paint = Object.fromEntries(Object.keys(PAINT).filter(k => Object.values(DYES).includes(save.paint?.[k])).map(k => [k, save.paint[k]]));
  const buy = cost => { if (purse() < cost) return false; pay(-cost); snd.chime(); return true; };
  function wear(id) { const c = clothes.find(c => c.id === id); if (!c || !has('clothes', c)) return; outfit = id; store.set('outfit', id); picked(); worn(); }
  const api = {
    save, get outfit() { return outfit; }, wear, level, owns: id => !!OUTFITS[id] && has('clothes', { id, cost: OUTFITS[id].cost }), get trail() { return TRAILS.find(q => q.id === save.trail) || TRAILS[0]; }, get wardrobe() { return clothes.filter(c => has('clothes', c)); }, count: id => save.bag[id] | 0,
    // The police take one thing at random, because you had no credits. all: upgrades and guns too, not just supplies. Says what, or ''.
    // Jetpacks, clothes, colours and abilities stay yours.
    // look: only say whether there is anything to take.
    seize(all, look) {
      const l = SUPPLIES.filter(s => api.count(s.id)).map(s => [`one ${s.name}`, () => save.bag[s.id]--]);
      if (all) { for (const u of UPGRADES) if (!u.keep) { const n = level(u.id); if (n) l.push([`${u.name} ${RISING[n - 1]}`, () => save.up[u.id] = n - 1]); } for (const g of GUNS) if (g.cost && has('guns', g)) l.push([`your ${g.name}`, () => save.guns = save.guns.filter(id => id !== g.id)]); }
      if (look) return l.length > 0; const it = l[Math.random() * l.length | 0]; if (!it) return ''; it[1](); apply(); keep(); worn(); return it[0];
    },
    // Use one of a supply. Says no when there is none left or it would be wasted.
    take(id) { const s = SUPPLIES.find(s => s.id === id); if (!api.count(id)) { hint(`You have no ${s.name.toLowerCase()} left. The outfitter sells it.`, 2.2); return false; } if (!use(id)) return false; save.bag[id]--; keep(); api.show(true); return true; },
    // The small row of supplies beside a fight or a chase.
    show(on) { const s = on && SUPPLIES.some(s => api.count(s.id)) ? SUPPLIES.filter(s => api.count(s.id)).map(s => { const b = near3('', key(s.id), btn(s.id, true)); return `<button data-use="${s.id}">${b ? `<kbd>${b}</kbd>` : ''}${s.short}<b>${api.count(s.id)}</b></button>`; }).join('') : ''; if (s === kitWas) return; kitWas = s; kit.innerHTML = s; kit.hidden = !s; },
    write() {
      const cr = purse(), card = (data, name, sub, { on = false, off = false, pic = '', pips = '' } = {}) => `<button ${data} ${off ? 'disabled' : ''} ${on === null ? '' : `aria-pressed="${on}"`}>${pic}<span>${name}</span>${pips}<small>${sub}</small></button>`;
      const raise = u => { const n = level(u.id), top = u.cost.length, full = n >= top, no = full ? '' : missing(store, u.id, n + 1); return card(`data-up="${u.id}"`, `${u.name}${full ? '' : ' ' + RISING[n]}`, `${u.what(full ? top : n + 1)}. ${full ? 'All yours' : u.cost[n] + ' credits'}${no ? `. <b>${no}</b>` : ''}`, { on: full, off: !full && (!!no || cr < u.cost[n]), pips: `<em aria-label="Level ${n} of ${top}">${'\u25cf'.repeat(n)}${'\u25cb'.repeat(top - n)}</em>` }); };
      const pic = (kind, id) => { const p = picture(kind, id); return p ? `<img src="${p}" alt="" width="96" height="120">` : ''; }, choose = (kind, list, now, sub) => list.map(q => { const own = has(kind, q), on = own && now === q.id; return card(`data-${kind}="${q.id}"`, q.name, `${sub ? sub(q) + '. ' : ''}${on ? kind === 'clothes' ? 'Wearing it' : 'In use' : own ? 'Yours' : q.cost + ' credits'}`, { on, off: !own && cr < q.cost, pic: kind === 'trails' ? `<i class="stripe" style="background:${q.css || `linear-gradient(90deg,${css(q.c[1])},${css(q.c[0])})`}"></i>` : kind === 'forms' ? '' : pic(kind, q.id) }); }).join('');
      page.innerHTML = `<p class="cr"><b>${cr}</b> credits. Heists, courier shifts, fights and the scavengers of 2602 pay more.</p>` +
        `<h3>Fighting styles</h3><p>${near3('Tap Style in a fight to change between those you know.', `${key('style')} changes between those you know, in a fight.`, `${btn('style')} changes between those you know, in a fight.`)}</p><div class="shop">${choose('forms', FORMS, style?.() || 'street', q => q.what)}</div>` +
        ['skill', 'fight', 'boost', 'foot'].map(k => `<h3>${TITLES[k][0]}</h3><p>${TITLES[k][1]}</p><div class="shop">${UPGRADES.filter(u => u.kind === k).map(raise).join('')}</div>`).join('') +
        `<h3>Guns</h3><p>For quick taps on Blast. Charged blasts still come from your bare hands. In the Pit guns do 40% less, the Rail cannon 64% less.</p><div class="shop pics">${choose('guns', GUNS, gear.gun.id, q => q.what)}</div>` +
        `<h3>Abilities</h3><p>Yours for good once you have learned them. The best of them also take missions you have finished. The warp needs a rest until you have all three levels, and the drain takes four before it works on bosses.</p><div class="shop">${UPGRADES.filter(u => u.kind === 'art').map(raise).join('')}${ARTS.map(q => { const own = has('arts', q), no = own ? '' : missing(store, q.id); return card(`data-art="${q.id}"`, q.name, `${q.what}. ${own ? q.how(near3) : q.cost + ' credits'}${no ? `. <b>${no}</b>` : ''}`, { on: own, off: !own && (!!no || cr < q.cost) }); }).join('')}</div>` +
        `<h3>Supplies</h3><p>Use them in a fight or a chase with <b>1</b>, <b>2</b> and <b>3</b>, a tap, or the D-pad. You can carry five of each.</p><div class="shop">${SUPPLIES.map(s => { const n = api.count(s.id); return card(`data-supply="${s.id}"`, s.name, `${s.what}. ${n >= KEEP ? 'Your bag is full' : s.cost + ' credits'}`, { on: null, off: n >= KEEP || cr < s.cost, pips: `<em>You have ${n}</em>` }); }).join('')}</div>` +
        `<h3>Jetpacks</h3><p>Races and tag stay fair: everyone flies the same there.</p><div class="shop pics">${choose('packs', PACKS, save.pack, q => q.what)}</div>${save.pack === 'aura' ? '' : `<h3>Jetpack colours</h3><p>Free, and they stay when you change to another jetpack.</p>${Object.entries(PAINT).map(([k, n]) => `<div class="paint" role="group" aria-label="${n}"><h4>${n}</h4><button data-paint="${k}" data-c="" aria-pressed="${!save.paint[k]}">Original</button><div class="dots">${Object.entries(DYES).map(([c, v]) => `<button data-paint="${k}" data-c="${v}" aria-label="${c}" title="${c}" aria-pressed="${save.paint[k] === v}" style="--c:${v}"></button>`).join('')}</div></div>`).join('')}`}<h3>Exhaust</h3><p>Also the colour of your aura, your blasts and your beam.</p><div class="shop">${choose('trails', TRAILS, save.trail)}</div><h3>Clothes</h3><p>Every outfit brings its pieces along. Mix them, and choose your skin, hair and colours, in your look.</p><button class="btn" data-look>Change your look</button><div class="shop pics">${choose('clothes', clothes, outfit)}</div>`;
    }
  };
  page.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset; let sel = '';
    if (d.look !== undefined) return;
    if (d.up) { const u = UPGRADES.find(u => u.id === d.up), n = level(u.id); if (n < u.cost.length && !missing(store, u.id, n + 1) && buy(u.cost[n])) save.up[u.id] = n + 1; sel = `[data-up=${d.up}]`; }
    if (d.art) { const q = ARTS.find(q => q.id === d.art); if (!has('arts', q) && !missing(store, q.id) && buy(q.cost)) save.arts.push(q.id); sel = `[data-art=${d.art}]`; }
    if (d.paint) { if (d.c) save.paint[d.paint] = d.c; else delete save.paint[d.paint]; worn(); sel = `[data-paint=${d.paint}][data-c="${d.c}"]`; }
    if (d.supply) { const s = SUPPLIES.find(s => s.id === d.supply); if (api.count(s.id) < KEEP && buy(s.cost)) save.bag[s.id] = api.count(s.id) + 1; sel = `[data-supply=${d.supply}]`; }
    if (d.forms) { const q = FORMS.find(q => q.id === d.forms); sel = `[data-forms=${q.id}]`; if (has('forms', q) || buy(q.cost) && save.forms.push(q.id)) { apply(); style?.(q.id); } }
    for (const [kind, list] of [['packs', PACKS], ['trails', TRAILS], ['guns', GUNS], ['clothes', clothes]]) if (d[kind]) { const q = list.find(q => q.id === d[kind]); sel = `[data-${kind}=${q.id}]`; if (!has(kind, q)) { if (!buy(q.cost)) break; save[kind].push(q.id); } if (kind === 'clothes') { outfit = q.id; store.set('outfit', q.id); picked(); } else save[{ packs: 'pack', trails: 'trail', guns: 'gun' }[kind]] = q.id; apply(); worn(); }
    apply(); keep(); api.write(); page.querySelector(sel)?.focus();
  });
  kit.addEventListener('pointerdown', e => { const b = e.target.closest('[data-use]'); if (b) { e.preventDefault(); e.stopPropagation(); api.take(b.dataset.use); } });
  apply(); return api;
}
