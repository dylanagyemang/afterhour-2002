// Day and night rotations stay within each venue genre, apart from guests in WERK 9 and the two underground rooms, SUMP and NINE DRAGONS (den).
// Fights, chases, races and the other games only get fast songs, and hard techno opens most of them.
const hard = ['altar','benediction','consecrated','sacred','blessing'], HARD = .65;
const fights = [...hard,'credits','jargon','activez','midnight','sunset','liquid','never','falling','knaliLevel','knaliMovement'];
const underground = ['manifesto','lostPlot','mysterioh','offDome','discipline','convicted','uap','d3m0n3y3zd','hammurabi'];
const past = ['gentle','ether','muted','celestia','neon','falling'];
export const sets = {
  // The street has more than day and night: clear noon, then 1982 by day and by night. See lineup().
  city:   [['muted','ether','knaliBloom','knaliSuddenly','city','never','falling','knaliClean','knaliRooftop','gentle','celestia','neon'], ['knaliSolid','midnight','knaliStory','nightcity','knaliSin','tides','beyond','waves','knaliBaptism','sunset'],
           ['muted','gentle','ether','knaliBloom','stride','celestia'], past, ['knaliSolid', ...past]],
  wheel:  [['ether','celestia','neon'], ['ether','celestia','neon']],
  ukg:    [['ukg','knaliSuddenly','nightukg','bassline','basswave','touch','knaliMovement','rinse'], ['nightukg','rinse','knaliRebirth','touch','knaliMovement','ukg','basswave','knaliSuddenly','bassline']],
  dnb:    [['jargon','activez','credits','knaliLevel','sunset'], ['nightdnb','knaliSolid','activez','midnight','credits','knaliLevel']],
  trance: [['lift','trance','nighttrance'], ['lift','nighttrance','trance']],
  techno: [['techno','feelings','ai','consecrated','sacred','altar','benediction','blessing'], ['consecrated','sacred','altar','benediction','blessing','techno','feelings','ai']],
  house:  [['pool','emptyroom','knaliBloom','knaliSin','deepmidnight','house','knaliZero'], ['pool','knaliZero','house','deepmidnight','knaliSin','emptyroom']],
  chill:  [['chill','muted','knaliRooftop','stride','knaliClean','gentle','synth421'], ['chill','synth421','knaliRooftop','gentle','stride','knaliClean','muted']],
  mall:   [['neon','ether','synth421','celestia','stride'], ['neon','nightcity','synth421','ether','stride']],
  sump:   [['tides','beyond','knaliZero','orbit','collapsing','quiet','gravity','divergent','fragments','waves','knaliStory','ai','activez','sunset'], ['quiet','collapsing','knaliZero','gravity','waves','tides','divergent','orbit','beyond','fragments','knaliStory','ai','midnight','jargon','nightdnb']],
  den:    [['gravity','activez','knaliRebirth','consecrated','midnight','collapsing','orbit','ai'], ['quiet','nightdnb','sacred','midnight','knaliSolid','divergent','knaliBaptism','jargon']],
  cash:   [['offDome','uap','discipline','lostPlot','convicted','manifesto','d3m0n3y3zd','hammurabi','mysterioh'],
           ['discipline','offDome','convicted','mysterioh','uap','hammurabi','lostPlot','d3m0n3y3zd','manifesto']],
  race:   [fights, fights]
};

// The Warren, B1 and the Pit share a mix. Keep the station and club lists independent.
sets.underground = [0, 1].map(sky => {
  const clubs = [sets.sump[sky], sets.techno[sky], sets.den[sky]];
  const guests = new Set();
  for (let i = 0; i < Math.max(...clubs.map(list => list.length)); i++) {
    for (const list of clubs) if (list[i]) guests.add(list[i]);
  }
  // Space the nine Underground tracks evenly through the unique club selections.
  const tracks = [...guests].filter(id => !underground.includes(id));
  const step = tracks.length / underground.length;
  return underground.flatMap((id, i) => [
    id, ...tracks.slice(Math.floor(i * step), Math.floor((i + 1) * step))
  ]);
});

// Every race, chase and fight gets a new running order. The last few openers wait their turn.
const lately = [];
export function deal(live) {
  for (let i = fights.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [fights[i], fights[j]] = [fights[j], fights[i]]; }
  const heavy = Math.random() < HARD, ready = fights.filter(id => live[id]), fresh = ready.filter(id => !lately.includes(id)), first = fresh.find(id => hard.includes(id) === heavy) || fresh[0] || ready[0];
  if (!first) return null;
  fights.unshift(...fights.splice(fights.indexOf(first), 1));
  lately.push(first); if (lately.length > 4) lately.shift();
  return first;
}
// Songs with a slow start come in where they pick up, in seconds.
export const openAt = { knaliLevel: 25, knaliMovement: 24, midnight: 24, liquid: 62, altar: 20, benediction: 10, sacred: 25, blessing: 10 };

// Stations the player can pick outdoors. Every song belongs to exactly one, so skipping never changes genre.
export const stations = {
  liquid:    { name:'Liquid DnB',   list:['never','falling','liquid'] },
  jungle:    { name:'Jungle / DnB', list:['jargon','sunset','credits','midnight','activez','knaliLevel','city','nightdnb','knaliSolid'] },
  synthwave: { name:'Synthwave',    list:['ether','celestia','neon'] },
  techno:    { name:'Techno',       list:['tides','orbit','waves','quiet','collapsing','gravity','beyond','fragments','divergent','feelings','techno','knaliStory'] },
  house:     { name:'House',        list:['pool','knaliZero','house','ai','deepmidnight','emptyroom','knaliSin','knaliBloom'] },
  trance:    { name:'Trance',       list:['lift','trance','nighttrance'] },
  garage:    { name:'UK garage',    list:['ukg','knaliSuddenly','nightukg','knaliRebirth','bassline','basswave','touch','knaliMovement','rinse'] },
  chill:     { name:'Chill-out',    list:['chill','muted','stride','nightcity','synth421','knaliRooftop','gentle','knaliBaptism','knaliClean'] },
  hard:      { name:'Hard techno',  list:hard.slice() },
  underground: { name:'Underground', list:underground }
};
export const stationOf = track => Object.keys(stations).find(id => stations[id].list.includes(track));

export const slot = 96;
const fade = 4;
// sky: 0 day, 1 night, 2 noon, 3 and 4 day and night in 1982. Only the street tells them all apart.
export const lineup = (id, sky) => sets[id][sky] || sets[id][sky === 1 || sky === 4 ? 1 : 0];
export function rotation(id, sky, elapsed, live) {
  if (!sets[id]) return { current:id, next:id, blend:0 };
  const list = lineup(id, sky);
  const index = Math.floor(elapsed / slot) % list.length;
  const current = list[index], next = list[(index+1)%list.length];
  const fallback = id === 'underground' || id === 'cash' ? list.find(key => live[key]) || 'city' : live[id] ? id : list.find(key => live[key]) || (id === 'wheel' || id === 'mall' ? 'chill' : id === 'race' || id === 'sump' || id === 'den' || id === 'dnb' ? 'nightdnb' : id);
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
