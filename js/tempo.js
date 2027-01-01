// The tempo sheet: how fast every recording really is, where in it the beat falls and which parts of it are quiet. All of it measured from the files.
// Lights keep the steady beat of the song. Dancers follow its mood: half as fast with slow moves through an intro or a breakdown, then the beat
// comes in and so do they. They change over on a beat, so nobody ever loses their step.
// Song: [beats a minute, how far into a beat the first one falls, [from, to, from, to ...] the quiet parts, counted in eights, 2 if it is danced twice as fast as it counts]
export const SONGS = {
  activez: [160, 0.02, [0, 7]], altar: [170, 0.04, [9, 17, 45, 47, 73, 999]], bassline: [137, 0, [0, 4]], basswave: [140, 0.05, [0, 6]],
  benediction: [174.78, 0.04, [0, 4, 60, 999]], beyond: [124, 0.02, [0, 3, 32, 36]], liquid: [174, 0, [0, 11, 13, 15, 17, 19, 21, 23, 47, 55, 79, 999]],
  celestia: [92, 0], collapsing: [125.26, 0.24, [32, 40, 79, 999]], consecrated: [156, 0, [20, 25, 69, 999]], convicted: [137, 0.19, [0, 2, 6, 8, 30, 999]],
  d3m0n3y3zd: [124, 0.05, [0, 4, 25, 999]], ai: [127, 0, [17, 20, 28, 32, 48, 50, 74, 999]], discipline: [140, 0.1],
  divergent: [122, 0.04, [0, 4, 6, 8, 24, 28, 30, 32, 49, 51, 54, 56, 79, 999]], nightdnb: [174, -0.07], emptyroom: [120, 0, [24, 36, 52, 999]],
  credits: [174, 0, [67, 999]], ether: [90, 0], orbit: [123, 0, [0, 8, 41, 45, 48, 52, 80, 999]], falling: [174, -0.1, [0, 8, 16, 24, 48, 64, 88, 999]],
  fragments: [123.25, 0.08, [28, 32, 51, 999]], nightukg: [132, -0.04], gentle: [95, 0.02], hammurabi: [89, -0.01], jargon: [168, 0],
  knaliZero: [132, 0.16, [0, 8, 24, 27, 44, 999]], knaliBloom: [102, 0.08], knaliRooftop: [140, 0.11, [0, 12, 16, 20, 28, 32, 40, 999]],
  knaliClean: [150, 0.13, [0, 8, 53, 999]], knaliLevel: [150, 0.13, [0, 5, 44, 999]], knaliStory: [150, 0.14, [0, 8, 56, 999]],
  knaliMovement: [153, 0.13, [0, 4, 16, 20, 28, 32, 40, 999]], knaliSolid: [155, 0.08, [16, 20, 47, 999]], knaliSuddenly: [130, 0.1, [0, 8, 16, 24, 40, 999]],
  knaliBaptism: [140, 0.16, [5, 8, 16, 19, 28, 31, 48, 999]], knaliRebirth: [135, 0.25, [0, 8, 28, 32, 46, 999]],
  knaliSin: [114, 0.32, [0, 7, 16, 19, 28, 31, 40, 999]], pool: [129, 0.11, [0, 4]], lostPlot: [80, 0.135], manifesto: [89, 0.1], midnight: [160, 0, [0, 8]],
  deepmidnight: [124, 0.02, [0, 8, 30, 32, 48, 999]], muted: [100, 0.02], mysterioh: [119.9, -0.09, [0, 4, 6, 8, 30, 999]], neon: [88, 0],
  never: [174, -0.1, [0, 7, 15, 24, 55, 64, 95, 999]], offDome: [139, 0.11], quiet: [125, 0, [0, 5, 8, 12]], rinse: [137, -0.01, [0, 7, 20, 23]],
  sacred: [160, 0.02, [57, 999]], gravity: [123, 0, [0, 8, 40, 44, 87, 999]], stride: [110, 0.02, [0, 4, 12, 16, 27, 999]], nightcity: [100, -0.03],
  sunset: [155, 0, [0, 8, 20, 24, 36, 40, 52, 56, 68, 999]], feelings: [110, 0], blessing: [95, 0.07, [40, 999], 2], lift: [133, 0.04, [48, 59, 128, 999]],
  tides: [125, 0.04, [0, 8, 22, 24, 64, 68, 82, 84, 88, 999]], touch: [150, -0.03, [1, 8, 36, 999]], nighttrance: [138, -0.04], uap: [137, 0.04, [0, 1, 32, 999]],
  waves: [126, 0.02, [0, 4, 28, 30, 33, 36, 52, 999]]
};
const EIGHT = 8, none = [];
// b: the beat of the song. Gives back the beat to dance to and the speed that picks the moves. Fast songs, from 150 on, are danced at half their beat.
export function pace(id, bpm, b, o = {}) {
  const [, , parts = none, twice = 1] = SONGS[id] || none, full = bpm >= 150 ? .5 : 1; let at = b * full, slow = false;
  if (full === 1) for (let i = 0; i < parts.length; i += 2) { const from = parts[i] * EIGHT, to = parts[i + 1] * EIGHT; if (b > from) at -= (Math.min(b, to) - from) * .5; }
  for (let i = 0; i < parts.length && !slow; i += 2) slow = b >= parts[i] * EIGHT && b < parts[i + 1] * EIGHT;
  o.at = at; o.slow = slow; o.bpm = bpm * twice * (slow ? .5 : 1); return o;
}
