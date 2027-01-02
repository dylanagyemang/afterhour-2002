// Street encounters are available from the start. Ranked challenges open
// permanently when the player first reaches the top three in the Pit.
export const ranks = [
  { name: 'Pawn', wins: 1, packages: 1, bounties: 0, fame: 20, cost: 150 },
  { name: 'Knight', wins: 3, packages: 2, bounties: 1, fame: 30, cost: 300 },
  { name: 'Bishop', wins: 5, packages: 4, bounties: 2, fame: 45, cost: 550 },
  { name: 'Queen', wins: 8, packages: 6, bounties: 3, fame: 60, cost: 900 },
  { name: 'King', mission: true }
];

// Shared by the street actors and the player's wardrobe.
export const uniformInk = { top: '#141416', bot: '#1c1d21', shoe: '#c08a4e', trim: '#c4180f' };
export const uniforms = {
  lookout: [{ head: 'hood', top: 'hoodie', bot: 'baggy', extra: ['marks2', 'colours'] }, { head: 'hood', top: 'hoodie', bot: 'baggy', extra: ['marks1', 'chain'], ink: { top: '#7f8286', bot: '#17181b', shoe: '#f0ede4' } }, { head: 'hood', top: 'track', bot: 'track', extra: ['marks3'], ink: { top: '#1a1a1d', bot: '#1a1a1d', trim: '#e9e5da', shoe: '#f0ede4' } }],
  bruiser: [{ head: 'back', top: 'tee', bot: 'baggy', extra: ['skull', 'piping', 'chain', 'watch'] }, { head: 'braids', top: 'tee', bot: 'baggy', extra: ['skull', 'piping', 'colours'], ink: { top: '#7e130d', bot: '#17181b' } }, { head: 'bald', top: 'tee', bot: 'cargo', extra: ['marks1', 'piping', 'chain'], ink: { shoe: '#17181b' } }],
  bottler: [{ head: 'beanie', top: 'puffer', bot: 'baggy', extra: ['marks3'], ink: { top: '#8c140e', bot: '#1c1d21' } }, { head: 'bucket', top: 'puffer', bot: 'cargo', extra: ['skull', 'chain'], ink: { bot: '#5a5344' } }, { head: 'back', top: 'open', bot: 'baggy', extra: ['marks2', 'chain'], ink: { top: '#2a2b2f', bot: '#2c3f5a' } }],
  trigger: [{ head: 'hood', top: 'coat', bot: 'baggy', extra: ['marks1', 'colours'] }, { head: 'locs', top: 'coat', bot: 'baggy', extra: ['marks2'], ink: { top: '#2b2a2c' } }, { head: 'beanie', top: 'coat', bot: 'cargo', extra: ['skull', 'scarf'], ink: { top: '#3a1512' } }],
  boss: [{ head: 'bald', top: 'hoodie', bot: 'cargo', extra: ['gas', 'vest'], ink: { shoe: '#141416' } }]
};
export const rankOutfits = {};
for (const [role, tier, names] of [
  ['lookout', 1, ['Lookout black hoodie', 'Lookout grey hoodie', 'Lookout tracksuit']],
  ['bruiser', 2, ['Bruiser black jersey', 'Bruiser red jersey', 'Bruiser cargo set']],
  ['bottler', 3, ['Bottler red puffer', 'Bottler black puffer', 'Bottler open shirt']],
  ['trigger', 4, ['Trigger hooded coat', 'Trigger charcoal coat', 'Trigger burgundy coat']],
  ['boss', 4, ['The Tax Collector']]
]) {
  uniforms[role].forEach((wear, i) => {
    rankOutfits['goonz_' + role + i] = {
      ...wear, name: 'GOONZ ' + names[i], goonTier: tier,
      ink: { ...uniformInk, hair: '#15110f', skin: '#8a5a3c', ...wear.ink }
    };
  });
}

export function heistHelp(rank) {
  const tier = Math.max(0, Math.min(ranks.length, rank | 0));
  return { seconds: 9 + 3 * tier, intercept: [1 / 3, .25, .15, .05, 0, 0][tier] };
}

export function policeOdds(rank) {
  const tier = Math.max(0, Math.min(ranks.length, rank | 0));
  return { arrest: tier * 5, release: tier * 10 };
}

export function standings(store) {
  const count = key => Math.max(0, store.get(key, 0) | 0);
  const rank = Math.min(ranks.length, count('goonRank'));
  const pit = store.get('pitRank', 99);
  const open = rank > 0 || count('goonOpen') > 0 || pit >= 1 && pit <= 3;
  const stats = { wins: count('goonChallenges'), packages: count('goonPackages'),
    bounties: count('bounties'), fame: store.get('fame', 0) };
  const next = ranks[rank]?.mission ? null : ranks[rank];
  const ready = open && next && Object.keys(stats).every(k => stats[k] >= next[k]);
  return { rank, open, stats, next, ready };
}

export function merchLock(store, tier) {
  if (!tier) return '';
  const defeats = store.get('goonDefeats', 0);
  const packages = Math.max(store.get('courierDrops', 0), store.get('goonPackages', 0));
  return defeats >= tier * 3 || packages >= tier ? '' :
    `Defeat ${tier * 3} Goons (${defeats}/${tier * 3}) or deliver ${tier} packages (${packages}/${tier})`;
}

export function kingReady(store) {
  return standings(store).rank === 4 && store.get('kingCalls', 0) >= 3 && store.get('kingQuest', 0) === 1;
}

export function rankBoard(store, loot, challenge, hint, house = false, kingFight = null, era = () => null) {
  const panel = document.getElementById(house ? 'cashRanks' : 'goonRanks');
  function draw() {
    const { rank, open, stats, next, ready } = standings(store);
    panel.innerHTML = '<h3>GOONZ · ' + (ranks[rank - 1]?.name || 'Unranked') + '</h3>';
    if (!open) {
      panel.innerHTML += '<p>Reach the top 3 in Pit combat to unlock ranked Goon fights.</p>';
      return;
    }
    if (rank) {
      const odds = policeOdds(rank);
      panel.innerHTML += `<p>Police: ${odds.arrest}% chance of a chase per minute on open streets. A Mach cop who catches you has a ${odds.release}% chance to let you walk.</p>`;
    }
    const help = heistHelp(rank);
    panel.innerHTML += `<p>Heists: Goons distract pursuers for ${help.seconds}s. Ally calls have a ${Math.round(help.intercept * 100)}% chance of interception.</p>`;
    const canBuy = ready && loot.save.credits >= next.cost;
    panel.innerHTML += `<p>${ranks.map((r,i) => i < rank ? '✓ ' + r.name : r.name).join(' → ')}</p>
      <div class="shop"><button data-challenge><b>Ranked Goon fight</b><small>${stats.wins} wins · ${house ? 'Three waves at CA$H ONLY' : 'Two waves in the Warren'}</small></button></div>
      ${next ? `<h4>Earn ${next.name}</h4>
      <p>Ranked wins ${stats.wins}/${next.wins} · Goon deliveries ${stats.packages}/${next.packages} · Bounties ${stats.bounties}/${next.bounties} · Popularity ${stats.fame}/${next.fame}</p>
      <p>Use Heists and jobs for deliveries and Fights for bounties. Progress carries forward.</p>
      <button class="btn" data-promote ${canBuy ? '' : 'disabled'}>Buy ${next.name} · ${next.cost} credits (${loot.save.credits} available)</button>` : rank === 4 ? kingProgress(store, house) : '<p>You lead the Goons.</p>'}`;
  }
  function kingProgress(store, house) {
    if (!kingReady(store) && store.get('kingCalls', 0) >= 3) return '<p>Accept the King mission from Glitch. Summon him again if you missed his offer.</p>';
    if (!kingReady(store)) return `<p>King mission - Summon Glitch with the Dimension Crystal as Queen (${store.get('kingCalls', 0)}/3).</p>`;
    if (era() !== -1) return '<p>Equip the GOONZ Gun in Gear (3,000 credits). Travel to 1982 and open Fights.</p>';
    return '<p>Equip the GOONZ Gun in Gear (3,000 credits). Defeat both shielded guards.</p>' +
      (house ? '<p>Open Fights on the street for the King challenge.</p>' : '<button class="btn" data-king>King challenge (1982)</button>');
  }
  panel.onclick = e => {
    if (e.target.closest('[data-king]') && kingReady(store) && era() === -1) return kingFight?.();
    if (e.target.closest('[data-challenge]') && standings(store).open) return challenge();
    if (!e.target.closest('[data-promote]')) return;
    const { rank, next, ready } = standings(store);
    if (!ready || loot.save.credits < next.cost) return;
    loot.pay(-next.cost);
    store.set('goonRank', rank + 1);
    draw(); hint(`GOONZ rank earned · ${next.name} - New outfits in Looks`, 5);
  };
  return draw;
}
