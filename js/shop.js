// The outfitter: what credits buy for yourself. Upgrades make you hit harder, last longer and boost further, supplies are used up in
// a fight or a chase, and packs and clothes change how you fly and what you look like. Everything ends up in `gear`, which the
// fights, the chases and the flying read.
import { merchLock, ranks } from './goonz.js';
import { OUTFITS } from './people.js';
import { DYES } from './look.js';
import { btn, key } from './binds.js';
const key2 = key; /* where `key` means something else */
import { GUNS, HANDS, gunOf } from './guns.js';
import { RAIN } from './aura.js';
import { missing } from './deeds.js';
import { beside } from './menu.js';

export const gear = { hit: 1, blast: 1, psi: 1, armour: 1, coil: 1, wide: 1, toss: 1, focus: 1, tank: 1, refill: 1, foot: 1, sprint: false, stride: false, top: 62, turn: 2.3, pack: 'float', nova: false, over: false, crystal: false, warp: 0, pause: 0, grip: 0, drain: 0, gun: HANDS, styles: ['street'], quick: 1, hold: 1, climb: 1, read: 1, sense: .2, vita: 1, calm: 6, mend: .6, light: [[.05, .5, .9], [.75, 1, 1]] };
const RISING = 'I II III IV'.split(' '), KEEP = 5; // how many of one supply you can carry
const GRADE = (n, ...l) => l[n]; // what a skill is worth when you start out, and after each of its three lessons
let near3a = (a, b) => b; // the words for whatever you play with: see createShop
const UPGRADES = [
  { id: 'quick', kind: 'skill', keep: true, name: 'Bullet combos', what: n => `Quick keys light up after ${GRADE(n, 30, 50, 75, 100)}% of the combos you finish on strong ones`, cost: [70, 140, 260], set: n => gear.quick = GRADE(n, .3, .5, .75, 1) },
  { id: 'hold', kind: 'skill', keep: true, name: 'Throws', what: n => `Your grip is ${GRADE(n, 0, 30, 70, 120)}% better: big ones shake you off less, and nobody tears loose as easily. With the warp you also throw from one to the next`, cost: [50, 110, 200], set: n => { gear.hold = GRADE(n, .6, .78, 1, 1.3); gear.grip = n; } },
  { id: 'climb', kind: 'skill', keep: true, name: 'Giant combos', what: n => `${GRADE(n, 45, 65, 85, 100)}% of your combos on big ones go for the knees, the chest and the jaw`, cost: [60, 130, 240], set: n => gear.climb = GRADE(n, .45, .65, .85, 1) },
  { id: 'read', kind: 'skill', keep: true, name: 'Counters', what: n => `Strong ones who miss you lose their balance ${GRADE(n, 0, 30, 55, 90)}% more often, and you may answer more of their counters`, cost: [70, 140, 260], set: n => gear.read = GRADE(n, .65, .85, 1, 1.25) },
  { id: 'sense', kind: 'skill', keep: true, name: 'Danger sense', what: n => `You sense ${GRADE(n, 20, 45, 70, 95)}% of those who power up or charge a blast. The others you have to see or hear for yourself`, cost: [80, 160, 280], set: n => gear.sense = GRADE(n, .2, .45, .7, .95) },
  { id: 'warp', kind: 'art', keep: true, name: 'Warp', what: n => `In a fight, come out behind your target with a blow, or meet whoever you sent flying. ${GRADE(n, '', 'Again after 10 seconds', 'Again after 5 seconds', 'As often as you like. You can also warp ahead of a bounty at Mach speed. Watch for a sudden turn')}. ${near3a('Hold Punch, or tap it again while they fly', `Hold ${key('punch')}, or press it again while they fly`, `Hold ${btn('punch')}, or press it again while they fly`)}`, cost: [220, 320, 450], set: n => { gear.warp = n; gear.pause = GRADE(n, 0, 10, 5, 0); } },
  { id: 'drain', kind: 'art', keep: true, name: 'Power drain', what: n => `Drink what is left of ${GRADE(n, '', 'small ones who are nearly beaten', 'strong fighters, captains and super soldiers too', 'big ones too', 'bosses, elders and colossi too')}, and heal by it. ${near3a('Punch and Kick together', `${key('punch')} and ${key('kick')} together`, `${btn('punch')} and ${btn('kick')} together`)}, without steering`, cost: [120, 180, 280, 420], set: n => gear.drain = n },
  { id: 'hit', kind: 'fight', name: 'Power gloves', what: n => `Punches land ${n * 15}% harder`, cost: [60, 130, 240], set: n => gear.hit = 1 + n * .15 },
  { id: 'armour', kind: 'fight', name: 'Plated vest', what: n => `Blows hurt ${n * 12}% less`, cost: [60, 130, 240], set: n => gear.armour = 1 - n * .12 },
  { id: 'vita', kind: 'fight', name: 'Vitality booster shot', what: n => `Health comes back ${GRADE(n, 0, 60, 120, 200)}% faster, ${GRADE(n, 0, 1, 2, 3)} ${n === 1 ? 'second' : 'seconds'} sooner after a blow, and you recover ${GRADE(n, 0, 30, 65, 100)}% more between waves`, cost: [60, 130, 240], set: n => { gear.vita = GRADE(n, 1, 1.6, 2.2, 3); gear.calm = 6 - n; gear.mend = GRADE(n, .6, .78, 1, 1.2); } },
  { id: 'shock', kind: 'fight', name: 'Shock coil', what: n => `Shockwave ${n * 12}% wider and back ${n * 14}% sooner`, cost: [50, 110, 200], set: n => { gear.wide = 1 + n * .12; gear.coil = 1 - n * .14; } },
  { id: 'toss', kind: 'fight', name: 'Throwing arm', what: n => `Rubble hits ${n * 20}% harder`, cost: [40, 90, 170], set: n => gear.toss = 1 + n * .2 },
  { id: 'blast', kind: 'fight', name: 'Energy cell', what: n => `Blasts and beams hit ${n * 20}% harder`, cost: [50, 120, 220], set: n => gear.blast = 1 + n * .2 },
  { id: 'psi', kind: 'fight', name: 'Psi amplifier', what: n => `Power for throwing towers fills ${n * 30}% faster`, cost: [60, 140, 260], set: n => gear.psi = 1 + n * .3 },
  { id: 'focus', kind: 'fight', name: 'Focus chip', what: n => `Slow time and hiding last ${n * 25}% longer`, cost: [50, 110, 200], set: n => gear.focus = 1 + n * .25 },
  { id: 'tank', kind: 'boost', name: 'Bigger boost tank', what: n => `Boost lasts ${n * 35}% longer`, cost: [50, 120, 220], set: n => gear.tank = 1 + n * .35 },
  { id: 'refill', kind: 'boost', name: 'Fast charger', what: n => `Boost comes back ${n * 30}% faster`, cost: [40, 100, 190], set: n => gear.refill = 1 + n * .3 },
  { id: 'foot', kind: 'foot', name: 'Sprung soles', what: n => `Walk, run and climb ${n * 20}% faster, and jump higher from a run${n > 2 ? '. Sprint nearly as fast as boost. At full speed, keep sprinting forward to run up walls and across ceilings' : ''}`, cost: [50, 120, 220], set: n => { gear.foot = 1 + n * .2; gear.sprint = n > 2; } }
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
  { id: 'over', name: 'Overdrive blast', what: 'At full power, all of it in one beam: 230 damage to whoever you aim at, and it goes through everybody else in the way', cost: 300, how: near3 => near3('At full power tap Overdrive, or hold Blast and tap Punch', `At full power hold ${key('blast')} and press ${key('punch')}`, `At full power hold ${btn('blast')} and press ${btn('punch')}`) },
  { id: 'stride', name: 'Mach running', what: 'Run faster than sound: up a front, over the roof and down the other side, or straight through a tower. In the Warren along the walls and upside down', cost: 500, how: near3 => near3('On the ground tap Boost twice and hold it', `On the ground press ${key('run')} twice and hold it`, `On the ground press ${btn('run') || 'boost'} twice and hold it`) },
  { id: 'crystal', name: 'Dimension crystal', what: 'Drinks along whenever you drain somebody. Small ones fill a seventh of it, the strong a quarter, big ones a third, bosses half. Once it is full you can call Glitch from the games menu, and it starts again from empty', cost: 350 }];
export const TRAILS = [
  { id: 'ice', name: 'Ice', cost: 0, c: [[.05, .5, .9], [.75, 1, 1]] }, { id: 'ember', name: 'Ember', cost: 30, c: [[.9, .16, .02], [1, .85, .4]] }, { id: 'lime', name: 'Lime', cost: 30, c: [[.2, .75, .05], [.9, 1, .5]] },
  { id: 'rave', name: 'Pink', cost: 30, c: [[.75, .04, .55], [1, .7, .95]] }, { id: 'gold', name: 'Gold', cost: 60, c: [[.8, .45, .02], [1, .95, .65]] },
  { id: 'cobalt', name: 'Cobalt', cost: 40, c: [[.02, .1, 1], [.55, .78, 1]] }, { id: 'violet', name: 'Violet', cost: 40, c: [[.36, .07, 1], [.88, .74, 1]] }, { id: 'crimson', name: 'Crimson', cost: 50, c: [[.85, .01, .03], [1, .58, .5]] }, { id: 'jade', name: 'Jade', cost: 50, c: [[0, .62, .34], [.68, 1, .88]] },
  { id: 'sunset', name: 'Sunset', cost: 70, c: [[.95, .06, .36], [1, .82, .3]] }, { id: 'moon', name: 'Moonlight', cost: 80, c: [[.5, .58, .74], [1, 1, 1]] }, { id: 'shadow', name: 'Shadow', cost: 90, c: [[.13, 0, .24], [.62, .16, .9]] },
  { id: 'rainbow', name: 'Rainbow', cost: 150, c: RAIN.c, css: 'linear-gradient(90deg,#ff5a5a,#ffb03a,#f4ee4a,#54e070,#4ac8ff,#6a7bff,#d868ff)' }
];
// The light over the whole city. What it does is in js/main.js (dimmed) and js/core.js (uViolet).
export const GLOWS = [{ id: 'city', name: 'City light', what: 'As the sky has it', cost: 0, css: 'linear-gradient(90deg,#06163a,#135a8c,#5fb0c2)' }, { id: 'violet', name: 'Night City', what: 'It never gets light. Black streets, neon on every tower, and fog by day', cost: 180, css: 'linear-gradient(90deg,#06040c,#2b1133,#ff1230,#ff4fb0,#9e78ff)' }];
// Hats that come with no outfit. What you have to do first is in js/deeds.js.
export const LIDS_SOLD = [{ id: 'helmet', name: 'Glitch\u2019s helmet', what: 'Black glass and two long strips of light in the colour of your exhaust. Goes with everything you wear', cost: 300 }];
const PAINT = { shell: 'Body', band: 'Stripes and fins', lamp: 'Lights' }; // the parts of a jetpack you can colour, for nothing
const TITLES = { fight: ['Fighting', 'Works against monsters and SWAT.'], boost: ['Boost', 'For chases and Goon jobs. Fragile relics disable flight boost.'], foot: ['On foot', 'Roof runs stay fair: everyone runs the same there.'] };
const TABS = ['Abilities', 'Gear', 'Supplies', 'Looks'];
// The ability web: everything you learn and keep, in four fields round a medallion. Every level is a ring of its own, further out on the same path. Where they
// hang is in percent of the web, [kind, id, where its name stands, then each level]. The lines only sort them: nothing but the levels has to be learned in order.
const WEB = [
  { name: 'Styles', hue: '#1f8f6a', at: [20, 50], field: '50,50 0,3.7 0,100 3,100', nodes: [['forms', 'street', [37, 60], [37, 50]], ['forms', 'cyclone', [28, 45], [28, 35], 'street'], ['forms', 'flurry', [12, 45], [12, 35], 'cyclone'], ['forms', 'titan', [28, 76], [28, 65], 'street'], ['forms', 'mind', [12, 76], [12, 65], 'titan']] },
  { name: 'Close combat', hue: '#2a6fb0', at: [36, 7], field: '50,50 0,3.7 0,0 100,0 100,3.7', nodes: [['up', 'quick', [22, 21], [41, 30], [32, 18], [22, 10]], ['up', 'climb', [63, 8], [50, 27], [44, 15], [54, 8]], ['up', 'hold', [87, 8], [59, 30], [69, 19], [81, 9]]] },
  { name: 'Powers', hue: '#7a3fc0', at: [95, 15], field: '50,50 100,3.7 100,100 97,100', nodes: [['up', 'warp', [88, 42], [63, 42], [75, 36], [88, 31]], ['up', 'drain', [91, 70], [62, 58], [73, 69], [84, 76], [95, 81]], ['art', 'over', [71, 59], [71, 50]], ['art', 'nova', [82.5, 62], [82.5, 52], 'over'], ['art', 'stride', [94, 60], [94, 51], 'nova']] },
  { name: 'Senses', hue: '#a04a34', at: [50, 94], field: '50,50 97,100 3,100', nodes: [['up', 'sense', [15, 92], [45, 72], [36, 84], [25, 92]], ['up', 'read', [84, 92], [55, 72], [64, 84], [75, 92]]] }
], BOND = [81, 9, 88, 31]; // throws and the warp: with both you throw from one to the next
const SIGN = { quick: 'M13 3 6 13h5l-1 8 8-11h-6z', climb: 'M3 20 10 7l4 7 2-3 5 9z', hold: 'M5 18C5 10 10 7 18 7m-4-4 4 4-4 4', sense: 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5', read: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM9 12l2 2 4-4', warp: 'M9 5a7 7 0 0 0 0 14M15 5a7 7 0 0 1 0 14M12 8v8', drain: 'M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z',
  over: 'M2 12h9M11 7v10M14 9l8-4M14 12h8M14 15l8 4', nova: 'M12 2v6M12 16v6M2 12h6M16 12h6M5 5l4 4M15 15l4 4M19 5l-4 4M9 15l-4 4', stride: 'M4 6l6 6-6 6M12 6l6 6-6 6', street: 'M6 10h12v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4zM9 10V6M12 10V5M15 10V6', cyclone: 'M12 12a2 2 0 1 1 2 2 5 5 0 1 1 3-5 8 8 0 1 1-6-5', flurry: 'M4 7h11M7 12h13M4 17h11', titan: 'M12 3l8 5v8l-8 5-8-5V8zM12 8v8', mind: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6' };
const OCTA = Array.from({ length: 8 }, (_, i) => { const a = (i + .5) * Math.PI / 4; return `${(24 + 17 * Math.cos(a)).toFixed(1)},${(22 + 17 * Math.sin(a)).toFixed(1)}`; }).join(' ');
// One ring: eight-sided for the last level and for what has only one, and as many beads below as its level.
const ringed = (id, n, last) => `<svg viewBox="0 0 48 48" aria-hidden="true">${last ? `<polygon class="rim" points="${OCTA}"/>` : '<circle class="rim" cx="24" cy="22" r="16"/>'}<path class="glyph" d="${SIGN[id]}" transform="translate(13.2 11.2) scale(.9)"/>${Array.from({ length: n }, (_, i) => { const a = Math.PI / 2 + (i - (n - 1) / 2) * .46; return `<circle class="bead" cx="${(24 + 17 * Math.cos(a)).toFixed(1)}" cy="${(23 + 17 * Math.sin(a)).toFixed(1)}" r="3.1"/>`; }).join('')}</svg>`;
const MEDAL = `<svg class="medal" viewBox="-50 -50 100 100" aria-hidden="true"><circle r="48" class="plate"/><circle r="46"/><circle r="41" class="thin"/><circle r="35" stroke-dasharray="40 15"/><path d="M0-35 30.3 17.5H-30.3z"/><path d="M0-27 23.4 13.5H-23.4z" class="thin"/><circle r="15"/><circle r="11" class="thin"/>${[[0, 27], [-23.4, -13.5], [23.4, -13.5]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.5" class="dot"/>`).join('')}${Array.from({ length: 12 }, (_, i) => `<path class="thin" d="M0-41V-46" transform="rotate(${i * 30})"/>`).join('')}</svg>`;
const css = c => `rgb(${c.map(v => Math.round(Math.sqrt(v) * 255)).join()})`;

// purse and pay: your credits. worn: called when clothes, pack or trail change. picture(kind, id): a small picture or null. use(id): does
// what a supply does and says whether it could. hat(id): puts a hat on you, or says which one you wear.
export function createShop(store, { purse, pay, hint, snd, worn, picked, picture, use, near3, style, hat, crystal = () => 0 }) {
  near3a = near3; const page = document.getElementById('shopBody'), kit = document.getElementById('kit'), save = Object.assign({ up: {}, bag: {}, packs: [], clothes: [], trails: [], arts: [], guns: [], forms: [], glows: [], hats: [], glow: 'city', pack: 'float', trail: 'ice', gun: 'hands', paint: {} }, store.get('shop', {})), keep = () => store.set('shop', save);
  if (!store.get('shop', null)?.forms) { const was = store.get('style', 'street'); if (was !== 'street' && FORMS.some(q => q.id === was)) { save.forms = [was]; keep(); } } // who played before the styles were for sale keeps the one they had chosen
  let outfit = store.get('outfit', 'float'), kitWas = '';
  const queenLock = q => q.id === 'goonz' && store.get('goonRank', 0) < 4 ? 'Queen rank required - 3000 credits' : '';
  const level = id => Math.min(UPGRADES.find(u => u.id === id)?.cost.length ?? 3, save.up[id] | 0), has = (kind, q) => q.goonTier ? store.get('goonRank', 0) >= q.goonTier : !q.cost || save[kind].includes(q.id), clothes = Object.entries(OUTFITS).map(([id, o]) => ({ id, name: o.name, cost: o.cost || 0, merch: o.merch, goonTier: o.goonTier }));
  function apply() { gear.styles = FORMS.filter(q => has('forms', q)).map(q => q.id); for (const u of UPGRADES) u.set(level(u.id)); const p = PACKS.find(p => p.id === save.pack && has('packs', p)) || PACKS[0]; save.pack = p.id; Object.assign(gear, { top: p.top, turn: p.turn, pack: p.id, nova: save.arts.includes('nova'), over: save.arts.includes('over'), stride: save.arts.includes('stride'), crystal: save.arts.includes('crystal') }); if (!TRAILS.some(q => q.id === save.trail && has('trails', q))) save.trail = 'ice'; if (!GLOWS.some(q => q.id === save.glow && has('glows', q))) save.glow = 'city'; if (queenLock(gunOf(save.gun)) || !has('guns', gunOf(save.gun))) save.gun = 'hands'; gear.gun = gunOf(save.gun); gear.light = TRAILS.find(q => q.id === save.trail).c; if (!clothes.some(c => c.id === outfit && has('clothes', c))) outfit = 'float'; }
  save.paint = Object.fromEntries(Object.keys(PAINT).filter(k => Object.values(DYES).includes(save.paint?.[k])).map(k => [k, save.paint[k]]));
  const buy = cost => { if (purse() < cost) return false; pay(-cost); snd.chime(); return true; };
  function wear(id) { const c = clothes.find(c => c.id === id); if (!c || !has('clothes', c)) return; outfit = id; store.set('outfit', id); picked(); worn(); }
  /* ---- the ability web ---- */
  let tab = TABS[0], pick = 'forms:street:1', peek = false, across = null; // across: how far the web is pushed aside, on a phone
  // All there is to know about one ring of it: whether it is yours, what it costs, what is missing. key: kind, name and level.
  function about(key) {
    const [kind, id, l] = key.split(':'), price = n => `${n} credits`;
    if (kind === 'up') { const u = UPGRADES.find(u => u.id === id), n = level(id), k = +l || Math.min(n + 1, u.cost.length), full = n >= k, no = full ? '' : k > n + 1 ? `Level ${RISING[k - 2]}` : missing(store, id, k), cost = u.cost[k - 1], name = `${u.name} ${RISING[k - 1]}`; return { name, full, no, cost, what: u.what(k), act: full ? '' : `Learn it for ${price(cost)}` }; }
    const q = (kind === 'forms' ? FORMS : ARTS).find(q => q.id === id), full = has(kind === 'art' ? 'arts' : 'forms', q), no = full || kind !== 'art' ? '' : missing(store, id), on = kind === 'forms' && full && (style?.() || 'street') === id;
    return { name: q.name, full, on, no, cost: q.cost, what: q.what + (full && q.how ? `. ${q.how(near3)}` : full && kind === 'forms' ? `. ${near3('Tap Style in a fight to change', `${key2('style')} changes your style in a fight`, `${btn('style')} changes your style in a fight`)}` : ''), act: full ? kind === 'forms' && !on ? 'Use this style' : '' : `Learn it for ${price(q.cost)}` };
  }
  const data = key => { const [kind, id] = key.split(':'); return `data-${kind}="${id}"`; }, RINGS = WEB.flatMap(b => b.nodes.flatMap(([k, id, , ...l]) => l.filter(Array.isArray).map((_, i) => `${k}:${id}:${i + 1}`)));
  function told() { const a = about(pick), poor = !a.full && purse() < a.cost; return `<div><b>${a.name}</b><i>${a.on ? 'In use' : a.full ? 'Yours' : a.no ? 'Locked' : a.cost + ' credits'}</i><p>${a.what}.${a.no ? ` <b>First: ${a.no}</b>` : ''}</p></div>${a.act ? `<button class="btn" data-buy ${data(pick)} ${a.no || poor ? 'disabled' : ''}>${poor && !a.no ? `${a.cost} credits. You have ${purse()}` : a.act}</button>` : ''}`; }
  function web() {
    const line = (a, b, c = '') => `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" class="${c}"/>`, at = ([x, y]) => `style="left:${x}%;top:${y}%"`, lines = [], rings = [], where = {};
    for (const b of WEB) for (const [k, id, name, ...l] of b.nodes) {
      const spots = l.filter(Array.isArray), from = where[l.find(q => typeof q === 'string')] || [50, 50]; where[id] = spots[0];
      spots.forEach((p, i) => { const key = `${k}:${id}:${i + 1}`, a = about(key), poor = !a.full && purse() < a.cost; lines.push(line(i ? spots[i - 1] : from, p, a.full ? 'got' : '')); rings.push(`<button ${data(key)} data-node="${key}" data-label="${a.name}${spots.length > 1 ? ' ' + (i + 1) : ''}" ${at(p)} aria-label="${a.name}, ${a.on ? 'in use' : a.full ? 'yours' : a.no ? 'locked. First: ' + a.no : a.cost + ' credits'}" class="${a.full ? 'known' : a.no ? 'far' : poor ? 'poor' : 'open'}${a.on ? ' on' : ''}${pick === key ? ' pick' : ''}">${ringed(id, spots.length > 1 ? i + 1 : 0, i === spots.length - 1)}</button>`); });
      rings.push(`<span class="${about(`${k}:${id}:1`).full ? 'known' : ''}" ${at(name)}>${k === 'up' ? UPGRADES.find(u => u.id === id).name : (k === 'forms' ? FORMS : ARTS).find(q => q.id === id).name}</span>`);
    }
    return `<div class="over"><div class="web"><svg class="fields" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><defs>${WEB.map((b, i) => `<radialGradient id="field${i}" gradientUnits="userSpaceOnUse" cx="50" cy="50" r="62"><stop offset="0" stop-color="${b.hue}" stop-opacity=".62"/><stop offset=".55" stop-color="${b.hue}" stop-opacity=".26"/><stop offset="1" stop-color="${b.hue}" stop-opacity=".05"/></radialGradient>`).join('')}</defs>${WEB.map((b, i) => `<polygon points="${b.field}" fill="url(#field${i})"/>`).join('')}${[[0, 3.7], [100, 3.7], [97, 100], [3, 100]].map(p => line([50, 50], p, 'ray')).join('')}${lines.join('')}${line(BOND, BOND.slice(2), level('hold') && level('warp') ? 'got bond' : 'bond')}</svg>${MEDAL}${WEB.map(b => `<h4 ${at(b.at)}>${b.name}</h4>`).join('')}${rings.join('')}<p class="sum">Learned <b>${RINGS.filter(k => about(k).full).length}</b> of ${RINGS.length}</p></div></div><div class="told" aria-live="polite">${told()}</div>`;
  }
  function look(key) { if (!key || key === pick) return; pick = key; page.querySelector('.told').innerHTML = told(); for (const b of page.querySelectorAll('[data-node]')) b.classList.toggle('pick', b.dataset.node === key); }
  // Track the item, since maxed upgrades move to the end of their section.
  let lastGear = '';
  const gearKey = b => ['clothes', 'art', 'up', 'guns', 'packs'].map(k => b.dataset[k] && k + ':' + b.dataset[k]).find(Boolean);
  const gearCards = () => [...page.querySelectorAll('.in .shop button')];
  function focusGear(card) {
    if (!card) return;
    lastGear = gearKey(card);
    card.focus({ preventScroll: true });
    const view = page.querySelector('.in'), grid = card.closest('.shop');
    const box = view.getBoundingClientRect(), r = card.getBoundingClientRect();
    let top = r.top;
    if (card.offsetTop === grid.firstElementChild.offsetTop) {
      const heading = grid.previousElementSibling.closest('h3') || grid.previousElementSibling.previousElementSibling;
      const start = heading.getBoundingClientRect().top;
      if (r.bottom - start < view.clientHeight - 16) top = start;
    }
    if (top < box.top + 8) view.scrollTop += top - box.top - 8;
    else if (r.bottom > box.bottom - 8) view.scrollTop += r.bottom - box.bottom + 8;
  }
  function resumeGear() {
    const cards = gearCards();
    focusGear(cards.find(b => gearKey(b) === lastGear) || cards[0]);
  }
  const api = {
    get gearOpen() { return tab === 'Gear'; },
    jumpGear(dir) {
      const grids = [...page.querySelectorAll('.in .shop')].filter(g => g.querySelector('button'));
      if (!grids.length) return;
      const at = grids.indexOf(document.activeElement.closest('.shop'));
      const next = at < 0 ? (dir > 0 ? 0 : grids.length - 1) : (at + dir + grids.length) % grids.length;
      focusGear(grids[next].querySelector('button'));
    },
    moveGear(x, y, neighbour) {
      const el = document.activeElement;
      if (el.matches('[data-tab]') && y > 0) { resumeGear(); return true; }
      const cards = gearCards();
      if (!cards.includes(el)) return false;
      const next = neighbour(el, cards, x, y);
      if (next) focusGear(next);
      else if (y < 0) page.querySelector('[aria-selected=true]').focus();
      return true;
    },
    // The tabs, for the shoulder buttons.
    step(d) {
      if (tab === 'Gear' && page.contains(document.activeElement)) lastGear = gearKey(document.activeElement) || lastGear;
      tab = TABS[(TABS.indexOf(tab) + d + TABS.length) % TABS.length];
      api.write();
      api.focus();
    },
    focus() { if (tab === 'Gear') return resumeGear(); (page.querySelector('.pick') || page.querySelector('.in button:not(:disabled)') || page.querySelector('[role=tab]')).focus(); },
    // For the look page: what stands between you and a hat that is sold by itself.
    barred(id) { const q = LIDS_SOLD.find(q => q.id === id); return !q || has('hats', q) ? '' : missing(store, id) || `${q.cost} credits`; },
    save, get outfit() { return outfit; }, wear, level, get glow() { return save.glow; }, owns: id => !!OUTFITS[id] && has('clothes', { id, cost: OUTFITS[id].cost, goonTier: OUTFITS[id].goonTier }), get trail() { return TRAILS.find(q => q.id === save.trail) || TRAILS[0]; }, get wardrobe() { return clothes.filter(c => has('clothes', c)); }, count: id => save.bag[id] | 0,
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
      const cr = purse(), card = (data, name, sub, { on = false, off = false, pic = '', pips = '' } = {}) => `<button ${data} ${off ? tab === 'Gear' ? 'aria-disabled="true"' : 'disabled' : ''} ${on === null ? '' : `aria-pressed="${on}"`}>${pic}<span>${name}</span>${pips}<small>${sub}</small></button>`;
      const raise = u => { const n = level(u.id), top = u.cost.length, full = n >= top, no = full ? '' : missing(store, u.id, n + 1); return card(`data-up="${u.id}"`, `${u.name}${full ? '' : ' ' + RISING[n]}`, `${u.what(full ? top : n + 1)}. ${full ? 'All yours' : u.cost[n] + ' credits'}${no ? `. <b>${no}</b>` : ''}`, { on: full, off: !full && (!!no || cr < u.cost[n]), pips: `<em aria-label="Level ${n} of ${top}">${'\u25cf'.repeat(n)}${'\u25cb'.repeat(top - n)}</em>` }); };
      const pic = (kind, id) => { const p = picture(kind, id); return p ? `<img src="${p}" alt="" width="96" height="120">` : ''; }, choose = (kind, list, now, sub) => list.map(q => { const own = has(kind, q), on = own && now === q.id, lock = queenLock(q) || !own && (q.goonTier ? 'Unlock at ' + ranks[q.goonTier - 1].name : merchLock(store, q.merch)); return card(`data-${kind}="${q.id}"`, q.name, `${sub ? sub(q) + '. ' : ''}${lock || (on ? kind === 'clothes' ? 'Wearing it' : 'In use' : own ? 'Yours' : q.cost + ' credits')}`, { on, off: !!lock || !own && cr < q.cost, pic: kind === 'trails' || kind === 'glows' ? `<i class="stripe" style="background:${q.css || `linear-gradient(90deg,${css(q.c[1])},${css(q.c[0])})`}"></i>` : kind === 'forms' ? '' : pic(kind, q.id) }); }).join('');
      const parts = {
        Abilities: web,
        Gear: () => `<h3>GOONZ merchandise</h3><div class="shop pics">${choose('clothes', clothes.filter(c => c.merch), outfit)}</div>` + (q => { const own = has('arts', q), full = own && crystal() >= 1; return `<h3>From elsewhere</h3><div class="shop">${card('data-art="crystal"', q.name, `${q.what}. ${own ? full ? 'Yours, and full' : `Yours, ${Math.floor(crystal() * 100)}% full` : q.cost + ' credits'}${gear.drain ? '' : '. <b>You need Power drain to fill it</b>'}`, { on: own, off: !own && cr < q.cost })}</div>`; })(ARTS.find(q => q.id === 'crystal')) + ['fight', 'boost', 'foot'].map(k => `<h3>${TITLES[k][0]}</h3><p>${TITLES[k][1]}</p><div class="shop">${UPGRADES.filter(u => u.kind === k).sort((a, b) => (level(a.id) >= a.cost.length) - (level(b.id) >= b.cost.length)).map(raise).join('')}</div>`).join('') + `<h3>Guns</h3><p>For quick taps on Blast. Charged blasts still come from your bare hands. In the Pit guns do 40% less, the Rail cannon 64% less.</p><div class="shop pics">${choose('guns', GUNS, gear.gun.id, q => q.what)}</div>` + `<h3>Jetpacks</h3><p>Races and tag stay fair: everyone flies the same there.</p><div class="shop pics">${choose('packs', PACKS, save.pack, q => q.what)}</div>`,
        Supplies: () => `<p>Use them in a fight or a chase with <b>1</b>, <b>2</b> and <b>3</b>, a tap, or the D-pad. You can carry five of each.</p><div class="shop">${SUPPLIES.map(s => { const n = api.count(s.id); return card(`data-supply="${s.id}"`, s.name, `${s.what}. ${n >= KEEP ? 'Your bag is full' : s.cost + ' credits'}`, { on: null, off: n >= KEEP || cr < s.cost, pips: `<em>You have ${n}</em>` }); }).join('')}</div>`,
        Looks: () => `<h3>Clothes</h3><p>Every outfit brings its pieces along. Mix them, and choose your skin, hair and colours, in your look.</p><button class="btn" data-look>Change your look</button><div class="shop pics">${choose('clothes', clothes.filter(c => !c.goonTier), outfit)}</div><h3>GOONZ rank outfits</h3><p>Each promotion adds outfits to your wardrobe for free.</p><div class="shop pics">${choose('clothes', clothes.filter(c => c.goonTier), outfit, c => ranks[c.goonTier - 1].name)}</div><h3>Helmets</h3><div class="shop pics">${LIDS_SOLD.map(q => { const own = has('hats', q), no = own ? '' : missing(store, q.id), on = own && hat?.() === q.id; return card(`data-hats="${q.id}"`, q.name, `${q.what}. ${on ? 'Wearing it' : own ? 'Yours' : q.cost + ' credits'}${no ? `. <b>First: ${no}</b>` : ''}`, { on, off: !own && (!!no || cr < q.cost), pic: pic('hats', q.id) }); }).join('')}</div><h3>Light over the city</h3><p>Changes the sky and every light in the streets, in every year.</p><div class="shop">${choose('glows', GLOWS, save.glow, q => q.what)}</div><h3>Exhaust</h3><p>Also the colour of your aura, your blasts and your beam.</p><div class="shop">${choose('trails', TRAILS, save.trail)}</div>${save.pack === 'aura' ? '' : `<h3>Jetpack colours</h3><p>Free, and they stay when you change to another jetpack.</p>${Object.entries(PAINT).map(([k, n]) => `<div class="paint" role="group" aria-label="${n}"><h4>${n}</h4><button data-paint="${k}" data-c="" aria-pressed="${!save.paint[k]}">Original</button><div class="dots">${Object.entries(DYES).map(([c, v]) => `<button data-paint="${k}" data-c="${v}" aria-label="${c}" title="${c}" aria-pressed="${save.paint[k] === v}" style="--c:${v}"></button>`).join('')}</div></div>`).join('')}`}`
      };
      page.innerHTML = `<div class="top"><p class="cr"><b>${cr}</b> credits</p><div class="tabs" role="tablist" aria-label="Departments">${TABS.map(t => `<button role="tab" aria-selected="${t === tab}" tabindex="${t === tab ? 0 : -1}" data-tab="${t}">${t}</button>`).join('')}</div></div><div class="in${tab === 'Abilities' ? ' wide' : ''}">${parts[tab]()}</div>`; const o = page.querySelector('.over'); if (o) { o.scrollLeft = across ?? (o.scrollWidth - o.clientWidth) / 2; o.onscroll = () => { across = o.scrollLeft; }; }
    }
  };
  page.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.getAttribute('aria-disabled') === 'true') return; const d = b.dataset; let sel = '';
    if (d.look !== undefined) return; if (d.tab) { tab = d.tab; api.write(); page.querySelector('[role=tab][aria-selected=true]').focus(); return; }
    if (d.node) { const a = about(d.node), first = peek && d.node !== pick; look(d.node); if (first || a.no || !a.act) { peek = false; return; } } peek = false; // a finger reads first and buys with the second tap
    if (d.up) { const u = UPGRADES.find(u => u.id === d.up), n = level(u.id); if (n < u.cost.length && !missing(store, u.id, n + 1) && buy(u.cost[n])) save.up[u.id] = n + 1; sel = `[data-up=${d.up}]`; }
    if (d.art) { const q = ARTS.find(q => q.id === d.art); if (!has('arts', q) && !missing(store, q.id) && buy(q.cost)) save.arts.push(q.id); sel = `[data-art=${d.art}]`; }
    if (d.paint) { if (d.c) save.paint[d.paint] = d.c; else delete save.paint[d.paint]; worn(); sel = `[data-paint=${d.paint}][data-c="${d.c}"]`; }
    if (d.supply) { const s = SUPPLIES.find(s => s.id === d.supply); if (api.count(s.id) < KEEP && buy(s.cost)) save.bag[s.id] = api.count(s.id) + 1; sel = `[data-supply=${d.supply}]`; }
    if (d.forms) { const q = FORMS.find(q => q.id === d.forms); sel = `[data-forms=${q.id}]`; if (has('forms', q) || buy(q.cost) && save.forms.push(q.id)) { apply(); style?.(q.id); } }
    for (const [kind, list] of [['packs', PACKS], ['trails', TRAILS], ['glows', GLOWS], ['guns', GUNS], ['clothes', clothes]]) if (d[kind]) { const q = list.find(q => q.id === d[kind]); sel = `[data-${kind}=${q.id}]`; if (!has(kind, q)) { if (queenLock(q) || q.goonTier || merchLock(store, q.merch) || !buy(q.cost)) break; save[kind].push(q.id); } if (kind === 'clothes') { outfit = q.id; store.set('outfit', q.id); picked(); } else save[{ packs: 'pack', trails: 'trail', glows: 'glow', guns: 'gun' }[kind]] = q.id; apply(); worn(); }
    if (d.hats) { const q = LIDS_SOLD.find(q => q.id === d.hats); sel = `[data-hats=${q.id}]`; if (!has('hats', q)) { if (missing(store, q.id) || !buy(q.cost)) return; save.hats.push(q.id); } keep(); hat?.(q.id); }
    if (tab === 'Abilities') sel = `[data-node="${pick}"]`;
    const scroll = page.querySelector('.in').scrollTop;
    apply(); keep(); api.write();
    page.querySelector('.in').scrollTop = scroll;
    const target = page.querySelector(sel);
    if (tab === 'Gear' && target) focusGear(target);
    else if (target && !target.disabled) target.focus({ preventScroll: true });
    else api.focus();
  });
  page.addEventListener('pointerdown', e => { peek = e.pointerType !== 'mouse' && e.target.closest('[data-node]')?.dataset.node !== pick; });
  page.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') look(e.target.closest('[data-node]')?.dataset.node); });
  page.addEventListener('focusin', e => {
    if (tab === 'Gear' && e.target.matches('.shop button')) lastGear = gearKey(e.target);
    if (!peek) look(e.target.closest('[data-node]')?.dataset.node); });
  page.addEventListener('keydown', e => {
    const x = { ArrowLeft: -1, ArrowRight: 1 }[e.code] || 0, y = { ArrowUp: -1, ArrowDown: 1 }[e.code] || 0; if (!x && !y) return;
    if (x && e.target.closest('[role=tab]')) { e.preventDefault(); tab = TABS[(TABS.indexOf(tab) + x + TABS.length) % TABS.length]; api.write(); page.querySelector('[role=tab][aria-selected=true]').focus(); }
    else if (e.target.closest('.web')) { const to = beside(e.target, [...page.querySelectorAll('[data-node]')], x, y); if (to) { e.preventDefault(); to.focus(); } }
  });
  kit.addEventListener('pointerdown', e => { const b = e.target.closest('[data-use]'); if (b) { e.preventDefault(); e.stopPropagation(); api.take(b.dataset.use); } });
  apply(); return api;
}
