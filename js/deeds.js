// What you have to have done before the outfitter teaches you the best of the abilities. Every mission here keeps its own count in your save; this only reads them.
// What you already own stays yours, whatever is asked for here.
const whole = v => Math.max(0, Math.round(+v || 0));
const DEEDS = {
  bounties: ['Bounties caught', store => store.get('bounties', 0)],
  sieges: ['Sieges of the Warren won', store => store.get('sieges', 0)],
  rifts: ['Rift sieges won', store => store.get('riftsieges', 0)],
  invasions: ['Invasions beaten', store => store.get('invasions', {}).won],
  heists: ['Heists done', store => store.get('loft', {}).heists]
};
// By ability: which level (from 1), its name in the messages, what it takes and how often.
const LOCKS = [
  { id: 'warp', level: 3, name: 'Warp III', deed: 'bounties', n: 3 },
  { id: 'drain', level: 3, name: 'Power drain III', deed: 'sieges', n: 1 },
  { id: 'drain', level: 4, name: 'Power drain IV', deed: 'rifts', n: 1 },
  { id: 'nova', level: 1, name: 'Explosion', deed: 'invasions', n: 2 },
  { id: 'stride', level: 1, name: 'Mach running', deed: 'heists', n: 3 }
];
// What is still missing for this level, for its card in the shop, or nothing.
export function missing(store, id, level = 1) {
  const l = LOCKS.find(q => q.id === id && q.level === level); if (!l) return ''; const [name, count] = DEEDS[l.deed], n = whole(count(store)); return n >= l.n ? '' : `${name}: ${n} of ${l.n}`;
}
// Right after a mission has counted itself: what that has opened, to put behind its message.
export function opened(store, deed) { const n = whole(DEEDS[deed][1](store)), l = LOCKS.filter(q => q.deed === deed && q.n === n).map(q => q.name); return l.length ? ` ${l.join(' and ')} can be learned at the outfitter now.` : ''; }
