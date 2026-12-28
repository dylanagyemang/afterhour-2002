// Day and night rotations stay within each venue genre.
export const sets = {
  city:   [['never','falling','ether','city','sunset','celestia','jargon'], ['tides','nightcity','midnight','sunset']],
  wheel:  [['ether','celestia'], ['ether','celestia']],
  ukg:    [['ukg','nightukg'], ['nightukg','ukg']],
  dnb:    [['jargon','dnb','activez'], ['nightdnb','activez','midnight']],
  trance: [['lift','trance','nighttrance'], ['lift','nighttrance','trance']],
  techno: [['techno'], ['techno']],
  house:  [['pool','house'], ['pool','house']],
  chill:  [['chill'], ['chill']],
  sump:   [['tides','orbit','quiet','gravity','activez','circuit','dnb'], ['quiet','gravity','tides','orbit','midnight','jargon','nightdnb']],
  race:   [['circuit','dnb','activez'], ['jargon','circuit','nightdnb']]
};

const slot = 96, fade = 4;
export function rotation(id, night, elapsed, live) {
  if (!sets[id]) return { current:id, next:id, blend:0 };
  const list = sets[id][Number(night)];
  const index = Math.floor(elapsed / slot) % list.length;
  const current = list[index], next = list[(index+1)%list.length];
  const fallback = live[id] ? id : list.find(key => live[key]) || (id === 'wheel' ? 'chill' : id === 'race' || id === 'sump' ? 'dnb' : id);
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
