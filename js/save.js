// The save: everything the game remembers, kept in this browser under names that start with ps2city-. Here it is read and written, put in a
// file, taken back from one, and cleared to start over.
const PRE = 'ps2city-', KIND = 'afterhour-2002-save', BIG = 2000000; /* a slow roof run can store a long trail */
let shut = false; // set just before the page reloads, so the running game cannot write its old progress back
export const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(PRE + k)) ?? d; } catch { return d; } },
  set(k, v) { if (shut) return; try { localStorage.setItem(PRE + k, JSON.stringify(v)); } catch { } }
};
// Choices about how the game looks, sounds and plays. Starting over keeps them. Anything not listed here counts as progress and is cleared.
const DEVICE = ['quality', 'pic', 'fps', 'lefty'], // these suit one computer or phone, so they stay out of the file as well
  SETTINGS = new Set([...DEVICE, 'afterimages', 'barSeen', 'binds', 'bounty', 'calm', 'channelEndless', 'channelTrack', 'display', 'drift', 'fightBar', 'fightLevel', 'films', 'firstPerson', 'goons', 'guide', 'hazards', 'inv', 'jam', 'jamLock', 'lockOn', 'mergedSky', 'name', 'pitLevel', 'police', 'possessed', 'quick', 'raids', 'rivals', 'sens', 'solid', 'sway', 'trouble', 'visits', 'vol']);

/* ---------- is a file safe to load? ---------- */
// Names go straight onto the page and a wrong kind of value could stop the game from starting, so a file is checked before any of it is used.
const isO = v => !!v && typeof v === 'object' && !Array.isArray(v), num = v => typeof v === 'number' && Number.isFinite(v), count = v => Number.isInteger(v) && v >= 0, words = v => Array.isArray(v) && v.every(s => typeof s === 'string'), counts = v => isO(v) && Object.values(v).every(count), bool = v => typeof v === 'boolean', word = v => typeof v === 'string';
const has = (all, some = {}) => v => isO(v) && Object.keys(all).every(k => all[k](v[k])) && Object.keys(some).every(k => !(k in v) || some[k](v[k]));
const SHAPE = {
  loft: has({ credits: num, got: words, own: words, hide: words, best: num, heists: count }, { deal: has({ id: word, done: words }) }), shop: has({}, { up: counts, bag: counts, packs: words, clothes: words, trails: words, arts: words, guns: words, forms: words, glows: words, hats: words, glow: word, pack: word, trail: word, gun: word, paint: v => isO(v) && Object.values(v).every(word) }),
  look: isO, binds: isO, battles: counts, cups: counts, invasions: has({ won: count, clean: count }), scavengers: has({ runs: count, crates: count }),
  friends: v => Array.isArray(v) && v.every(isO), mergedSky: count, outfit: word, name: word, style: word, drift: word, channelTrack: word, fightBar: word
};
for (const k of ['fame', 'renown', 'bounties', 'cores', 'goonWins', 'goonRank', 'kingCalls', 'kingQuest', 'goonDefeats', 'courierDrops', 'goonPackages', 'goonChallenges', 'goonOpen', 'houseWins', 'sieges', 'riftsieges', 'manhunt', 'pitBest', 'pitRank', 'fixed', 'betHot', 'glitch', 'crystal', 'crewRaids', 'crewWaves', 'danceRank', 'pitLevel', 'battleBest', 'skylineBest', 'channelBest3D', 'channelStreak', 'barSeen', 'fightLevel', 'sens', 'sway', 'vol']) SHAPE[k] = num;
for (const k of ['afterimages', 'bounty', 'calm', 'channelEndless', 'crewTip', 'den', 'display', 'films', 'firstPerson', 'goons', 'guide', 'hazards', 'inv', 'jam', 'jamLock', 'lockOn', 'police', 'possessed', 'quick', 'raids', 'rivals', 'solid', 'trouble', 'visits']) SHAPE[k] = bool;
const shape = k => Object.hasOwn(SHAPE, k) ? SHAPE[k] : k.startsWith('run-') ? num : k.startsWith('roof-') ? has({ t: num, log: Array.isArray }) : () => true;
const name = k => /^[\w -]{1,60}$/.test(k) && k !== '__proto__', plain = (v, deep = 0) => v === null || bool(v) || num(v) || (word(v) ? v.length <= 80 && !/[<>"`&]/.test(v) : deep < 6 && (Array.isArray(v) ? v.every(q => plain(q, deep + 1)) : isO(v) && Object.keys(v).every(k => name(k) && plain(v[k], deep + 1))));
// The save inside a file's text, or null if it is not one of ours or is damaged.
export function unpack(text) {
  let f; try { f = JSON.parse(text); } catch { return null; }
  if (!isO(f) || f.kind !== KIND || !isO(f.data)) return null; const out = {};
  for (const [k, v] of Object.entries(f.data)) { if (!name(k) || !plain(v) || !shape(k)(v)) return null; if (!DEVICE.includes(k)) out[k] = v; }
  return Object.keys(out).length ? { made: word(f.made) && !isNaN(Date.parse(f.made)) ? new Date(f.made) : null, data: out } : null;
}

/* ---------- the whole save at once ---------- */
const names = () => Object.keys(localStorage).filter(k => k.startsWith(PRE)).map(k => k.slice(PRE.length));
export const pack = () => { const data = {}; for (const k of names()) { const v = store.get(k, null); if (v !== null && !DEVICE.includes(k)) data[k] = v; } return JSON.stringify({ kind: KIND, made: new Date().toISOString(), data }); };
// Clears what goes and writes what comes instead. If the browser refuses halfway, everything is put back.
function swap(goes, data = {}) {
  const was = names().map(k => [k, localStorage.getItem(PRE + k)]); shut = true;
  try { for (const [k] of was) if (goes(k)) localStorage.removeItem(PRE + k); for (const k in data) localStorage.setItem(PRE + k, JSON.stringify(data[k])); }
  catch (e) { for (const k of names()) localStorage.removeItem(PRE + k); for (const [k, v] of was) localStorage.setItem(PRE + k, v); shut = false; throw e; }
  location.reload();
}

/* ---------- the buttons in the menu ---------- */
export function createSaves() {
  const $ = i => document.getElementById(i), ask = $('saveAsk'), line = $('saveLine'), yes = $('saveYes'), note = $('saveNote'), file = $('saveFile'); let act = null, from = null, turn = 0;
  const say = s => { note.textContent = s; }, quiet = () => { act = from = null; turn++; ask.hidden = true; say(''); };
  const put = (words, button, does, by) => { quiet(); line.textContent = words; yes.textContent = button; act = does; from = by; ask.hidden = false; $('saveNo').focus(); ask.scrollIntoView({ block: 'nearest' }); };
  const purse = d => { const n = Math.round(d?.credits || 0); return `${n.toLocaleString('en')} credit${n === 1 ? '' : 's'}`; };
  $('saveOut').onclick = () => {
    quiet(); try {
      const a = document.createElement('a'), now = new Date(), url = URL.createObjectURL(new Blob([pack()], { type: 'application/json' })), two = n => String(n).padStart(2, '0');
      a.href = url; a.download = `afterhour-2002-save-${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 30000); say(`Saved as ${a.download}, where your browser keeps downloads.`);
    } catch { say('This browser does not let the game read its save, so there is nothing to export.'); }
  };
  $('saveIn').onclick = () => { quiet(); file.value = ''; file.click(); };
  file.onchange = async () => {
    const f = file.files[0], mine = ++turn; if (!f) return; let got = null; try { got = f.size <= BIG ? unpack(await f.text()) : null; } catch { }
    if (mine !== turn) return; if (!got) return say('That file is not an AFTERHOUR save, or it is damaged. Nothing has changed.');
    put(`Load this save${got.made ? ' from ' + got.made.toLocaleDateString('en', { day: 'numeric', month: 'long', year: 'numeric' }) : ''}, with ${purse(got.data.loft)}? It replaces the progress you have now, with ${purse(store.get('loft', null))}. This cannot be undone.`, 'Load it', () => swap(k => !DEVICE.includes(k), got.data), $('saveIn'));
  };
  $('saveNew').onclick = () => put('Start over? Your credits, relics, purchases, look, rankings, friends and best times are erased. Your settings and controls stay. This cannot be undone, so export your save first if you may want it back.', 'Erase and start over', () => swap(k => !SETTINGS.has(k)), $('saveNew'));
  $('saveNo').onclick = () => { const b = from; quiet(); b?.focus(); };
  yes.onclick = () => { try { act?.(); } catch { quiet(); say('The browser would not change the save. Nothing has changed.'); } };
  return { quiet };
}
