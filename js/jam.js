// One playlist for everybody in a room (js/room.js). Nothing of the music itself is sent: all of you have the same songs. Whoever opened the room keeps the clock, says
// which song is on and how far in it is, and decides who was first when two skip at once. Everybody, the host too, follows that clock with their own recording.
import { TRACKS } from './audio.js';
import { sets, stations, stationOf } from './radio.js';

// Only whole recordings can be kept in step. The tracks made in the browser and somebody's own file stay out of it.
const whole = id => !!TRACKS[id]?.stream, LISTS = { auto: [...new Set([...sets.city[0], ...sets.city[1]])].filter(whole) }; for (const id in stations) { const l = stations[id].list.filter(whole); if (l.length) LISTS[id] = l; }
const nameOf = st => st === 'auto' ? 'City radio' : stations[st]?.name, num = v => typeof v === 'number' && Number.isFinite(v), now = () => performance.now() / 1000, END = 1.2; // END: how long before the end the next song begins
// playing(): { id, station } what you hear now, muted(): something else is playing instead, shown(station): what the list of stations says, '' for your own.
export function createJam({ snd, store, hint, playing, muted, shown }) {
  let room = null, song = null, serial = 0, lock = false, listen = store.get('jam', true), only = store.get('jamLock', false), best = 0, last = 0, quiet = 0, beat = 0, gone = 0; // song: { id, st, n, t0 }
  const on = () => !!room?.on && !!song, title = id => TRACKS[id].title + (TRACKS[id].artist ? ' / ' + TRACKS[id].artist : ''), at = () => now() - song.t0, some = l => l[Math.random() * l.length | 0];
  const state = more => ({ t: 'song', id: song.id, st: song.st, n: song.n, at: at(), lock: only, ...more });
  function tell(by, why) { if (!num(by) || !listen) return; const who = by === room.me ? 'You' : room.people.get(by)?.name || 'A friend'; hint(why === 'station' ? `${who} changed the station to ${nameOf(song.st)}.` : `${who} ${why === 'skip' ? 'skipped to' : 'put on'} ${title(song.id)}.`, 3); }
  // The host: another song for everybody.
  function put(id, st, from = 0, by, why) { song = { id, st, n: ++serial, t0: now() - from }; gone = 0; room.sing(state({ by, why })); tell(by, why); follow(); paint(); }
  function step(d) { const l = LISTS[song.st], i = Math.max(0, l.indexOf(song.id)); for (let k = 1; k < l.length; k++) { const id = l[((i + d * k) % l.length + l.length) % l.length]; if (snd.live[id]) return id; } return null; }
  function asked(m, from) { // somebody wants something else, maybe yourself
    if (!room.hosting || !song) return; if (m.what === 'beat') return num(m.c) && room.answer(from, state({ c: m.c }));
    if (only && from !== room.me) return room.answer(from, { t: 'no', why: 'Only the host changes the music in this room.' }); if (m.what === 'skip' && m.n !== song.n || now() - last < .35) return; last = now(); /* two who skip at once mean the same song */
    if (m.what === 'skip') { const id = step(m.v < 0 ? -1 : 1); if (id) put(id, song.st, 0, from, 'skip'); else { const why = 'There is no other song on this station.'; from === room.me ? hint(why, 3) : room.answer(from, { t: 'no', why }); } }
    else if (m.what === 'station' && Object.hasOwn(LISTS, m.v)) { const l = LISTS[m.v]; l.includes(song.id) ? put(song.id, m.v, at(), from, 'station') : put(some(l), m.v, 0, from, 'station'); } /* already one of its songs: carry on */
    else if (m.what === 'song' && typeof m.v === 'string' && Object.hasOwn(TRACKS, m.v) && whole(m.v)) put(m.v, stationOf(m.v) || 'auto', 0, from, 'song');
  }
  // A guest: what the host says. c comes back from a question of yours, so you know how long the way took.
  function hear(m) {
    if (room.hosting || !num(m.at) || !num(m.n) || typeof m.id !== 'string' || !Object.hasOwn(TRACKS, m.id) || !whole(m.id) || !Object.hasOwn(LISTS, m.st)) return; const fresh = song?.n !== m.n, old = song; if (song && m.n < song.n) return; let t0 = now() - m.at - best / 2;
    if (num(m.c)) { const way = now() - m.c; if (way < 0) return; if (!fresh && best && way > best * 1.4 + .02) t0 = song.t0; else { best = way; t0 = now() - m.at - way / 2; } } song = { id: m.id, st: m.st, n: m.n, t0 }; const was = lock; lock = !!m.lock;
    if (fresh) { if (old) tell(m.by, m.why); ping(); } if (fresh || was !== lock) paint(); follow();
  }
  const ping = () => { beat = 0; room.sing({ t: 'mus', what: 'beat', c: now() }); };
  const track = () => listen && on() && snd.c && !muted() && snd.live[song.id]?.media ? song.id : null;
  function follow() { const id = track(); snd.follow(id, id ? at() : 0); }
  function tick() {
    if (!room?.on) { if (song) { song = null; lock = false; best = 0; snd.follow(null); paint(); } return; }
    if (room.hosting) {
      if (!song) { const p = playing(), m = snd.live[p.id]?.media, st = Object.hasOwn(LISTS, p.station) ? p.station : 'auto'; if (whole(p.id) && m) put(p.id, LISTS[st].includes(p.id) ? st : stationOf(p.id) || st, m.currentTime); else put(some(LISTS[st]), st); return; }
      const m = snd.live[song.id]?.media; gone = m ? 0 : gone + .5; if (m && !(m.duration > 0) && m.preload === 'none' && m.paused) { m.preload = 'metadata'; m.load(); } /* not listening yourself: still know how long it is */
      if (m?.duration > 0 ? at() > m.duration - END : gone > 8 || at() > 900) put(step(1) || song.id, song.st);
    } else if (!song || ++beat > 7) ping();
    follow();
  }
  setInterval(tick, 500);

  /* ---------- in the menu, under the people in the room ---------- */
  const el = (tag, text, more = {}) => Object.assign(document.createElement(tag), { textContent: text, ...more }), box = el('div', '', { id: 'jamBox' });
  const line = (text, input) => { const l = el('label', '', { className: 'pick' }); l.append(el('span', text), input); return l; };
  const hearIt = el('input', '', { id: 'jamListen', type: 'checkbox', onchange() { api.listen = hearIt.checked; } }), mine = el('input', '', { id: 'jamLock', type: 'checkbox', onchange() { only = mine.checked; store.set('jamLock', only); if (song && room.hosting) room.sing(state()); } });
  const list = el('select', '', { id: 'jamSong', onchange() { const v = list.value; if (v.startsWith('st:')) ask('station', v.slice(3)); else ask('song', v); paint(); } });
  for (const st in LISTS) { const g = el('optgroup', '', { label: nameOf(st) }); g.append(el('option', 'Play ' + nameOf(st), { value: 'st:' + st })); if (st !== 'auto') for (const id of LISTS[st]) g.append(el('option', title(id), { value: id })); list.append(g); }
  const note = el('small', ''), lineSong = line('Now playing', list), lineOnly = line('Only I change the music', mine); box.append(line('Listen together', hearIt), lineSong, lineOnly, note);
  function paint() {
    const live = on(); box.hidden = !live; if (!live) return shown(''); hearIt.checked = listen; mine.checked = only; const me = room.hosting; lineOnly.hidden = !me; lineSong.hidden = !listen; list.value = song.id; if (!list.value) list.value = 'st:' + song.st; list.disabled = lock && !me; shown(listen ? song.st : '');
    note.textContent = !listen ? 'You hear your own music. The others still listen together.' : lock && !me ? 'Only the host changes the music in this room.' : 'You all hear the same song, wherever you are. Skip it or pick another one here or on the player.';
  }
  // what: 'skip' (v: 1 or -1), 'station' or 'song'. True if the room takes care of it.
  function ask(what, v) {
    if (!on() || !listen) return false; if (v === 'disc') { api.listen = false; hint('Your own file is only on your computer, so you are not listening together now.', 5); return false; }
    if (room.hosting) asked({ what, v, n: song.n }, room.me); else if (lock) hint('Only the host changes the music in this room.', 3); else room.sing({ t: 'mus', what, v, n: song.n }); paint(); return true;
  }
  const api = {
    box, ask, asked, hear, tick, paint, get track() { return track(); }, get on() { return on(); }, get song() { return song; }, get at() { return song ? at() : 0; }, set room(r) { room = r; },
    get listen() { return listen; }, set listen(v) { listen = !!v; store.set('jam', listen); follow(); paint(); },
    hello: () => room.hosting && song ? state() : null // for somebody who has just come in
  };
  return api;
}
