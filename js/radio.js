// Day and night rotations stay within each venue genre, apart from guests in WERK 9 and the two underground rooms, SUMP and NINE DRAGONS (den).
const fights = ['jargon','activez','midnight','sunset','liquid','feelings','ai','gravity','orbit'];
export const sets = {
  city:   [['never','falling','ether','city','neon','sunset','celestia','jargon'], ['tides','nightcity','midnight','sunset']],
  wheel:  [['ether','celestia','neon'], ['ether','celestia','neon']],
  ukg:    [['ukg','nightukg'], ['nightukg','ukg']],
  dnb:    [['jargon','activez','sunset'], ['nightdnb','activez','midnight']],
  trance: [['lift','trance','nighttrance'], ['lift','nighttrance','trance']],
  techno: [['techno','feelings','ai'], ['techno','feelings','ai']],
  house:  [['pool','emptyroom','house','deepmidnight'], ['pool','deepmidnight','house','emptyroom']],
  chill:  [['chill','stride','synth421'], ['chill','synth421','stride']],
  mall:   [['neon','ether','synth421','celestia','stride'], ['neon','nightcity','synth421','ether','stride']],
  sump:   [['tides','orbit','quiet','gravity','fragments','ai','activez','sunset'], ['quiet','gravity','tides','orbit','fragments','ai','midnight','jargon','nightdnb']],
  den:    [['gravity','activez','quiet','midnight','orbit','ai'], ['quiet','nightdnb','gravity','midnight','tides','jargon']],
  race:   [fights, fights]
};

// Every race, chase and fight gets a new running order. The last few openers wait their turn.
const lately = [];
export function deal(live) {
  for (let i = fights.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [fights[i], fights[j]] = [fights[j], fights[i]]; }
  const ready = fights.filter(id => live[id]), first = ready.find(id => !lately.includes(id)) || ready[0];
  if (!first) return null;
  fights.unshift(...fights.splice(fights.indexOf(first), 1));
  lately.push(first); if (lately.length > 5) lately.shift();
  return first;
}
// Songs with a slow start come in where they pick up, in seconds.
export const openAt = { midnight: 24, liquid: 62, gravity: 40, orbit: 40 };

// Stations the player can pick outdoors. Every song belongs to exactly one, so skipping never changes genre.
export const stations = {
  liquid:    { name:'Liquid DnB',   list:['never','falling','liquid'] },
  jungle:    { name:'Jungle / DnB', list:['jargon','sunset','midnight','activez','city','nightdnb'] },
  synthwave: { name:'Synthwave',    list:['ether','celestia','neon'] },
  techno:    { name:'Techno',       list:['tides','orbit','quiet','gravity','fragments','feelings','techno'] },
  house:     { name:'House',        list:['pool','emptyroom','deepmidnight','ai','house'] },
  trance:    { name:'Trance',       list:['lift','trance','nighttrance'] },
  garage:    { name:'UK garage',    list:['ukg','nightukg'] },
  chill:     { name:'Chill-out',    list:['chill','stride','synth421','nightcity'] }
};
export const stationOf = track => Object.keys(stations).find(id => stations[id].list.includes(track));

export const slot = 96;
const fade = 4;
export function rotation(id, night, elapsed, live) {
  if (!sets[id]) return { current:id, next:id, blend:0 };
  const list = sets[id][Number(night)];
  const index = Math.floor(elapsed / slot) % list.length;
  const current = list[index], next = list[(index+1)%list.length];
  const fallback = live[id] ? id : list.find(key => live[key]) || (id === 'wheel' || id === 'mall' ? 'chill' : id === 'race' || id === 'sump' || id === 'den' || id === 'dnb' ? 'nightdnb' : id);
  const blend = Math.max(0, (elapsed % slot - slot + fade) / fade);
  return { current:live[current] ? current : fallback, next:live[next] ? next : fallback, blend };
}

export function radioMix(mix, schedule) {
  const result = {};
  // Two nearby venues may be playing the same recording. Keep the stronger signal.
  function send(key, source, volume) {
    if (volume > (result[key]?.[0] || 0)) result[key] = [volume, source[1], source[2]];
  }
  for (const [id, source] of Object.entries(mix)) {
    if (source[0] <= 0) continue;
    const {current, next, blend} = schedule(id);
    if (current === next) send(current, source, source[0]);
    else {
      send(current, source, source[0] * Math.cos(blend*Math.PI/2));
      send(next, source, source[0] * Math.sin(blend*Math.PI/2));
    }
  }
  return result;
}
