// A room for you and up to three friends: you see each other in the city and can race, play tag, hide from the same hunters and fight off raids together. Whoever opened it is the host. Their game
// keeps the list of who is here, flies the computer players who fill the empty places and has the last word in tag. Everybody moves their own character.
import * as THREE from 'three';
import { JOINTS, clamp, v3 } from './core.js';
import { Jet } from './jets.js';
import { codeOf, createLink } from './link.js';
import { decent, figure } from './people.js';
import { label } from './tag.js';
import { createWatch } from './watch.js';

const SIZE = 33 + JOINTS, RATE = 1 / 20, VERSION = 7, COLOURS = ['#c9f02e', '#22d8ff', '#ff4fd0', '#ffb13a'], BOTS = ['Juno', 'Pixel', 'Dex', 'Mika'], ERAS = ['1982', '2002', '2602'];
const plain = s => String(s ?? '').replace(/[^\p{L}\p{N} _.'-]/gu, '').trim().slice(0, 14), num = v => typeof v === 'number' && Number.isFinite(v), turn = a => Math.atan2(Math.sin(a), Math.cos(a)), time = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
// g: { jam: js/jam.js, scene, hero, pl, pose, store, hint, look(), place() 0 the city 1 below it 2 out of sight, era(), below() the scene down there, light(p, below), busy(kind), squad: js/squad.js, raid(card, m), fight(card, m) in the Pit, siege(card, m) in 2602, coming() on the way there, ground() where a raid begins, race(id, card), tag(card), hunt(card), spot(id) where tag begins, den(id) where a manhunt begins, stop(), runs, tag2, hunt2() js/manhunt.js, visit(p, name, below), xeno(), heat(), cam }
export function createRoom(g) {
  const { pl, hero, hint, store } = g, people = new Map(), box = document.getElementById('roomBox'); let me = -1, name = plain(store.get('name', '')), wore = '', lookT = 0, sendT = 0, seq = 0, state = 'out', note = '', game = null, games = 0, sumT = 0;
  const buf = new ArrayBuffer(SIZE), out = new DataView(buf), now = () => performance.now() / 1000, title = () => name || 'Player ' + (Math.max(0, me) + 1), host = () => link.host;
  const link = createLink({
    open() { state = 'in'; me = 0; note = ''; people.clear(); hint('Your room is open. Send your friends the link.', 5); write(); },
    came(p) { if (!host()) link.text(p, { t: 'hi', v: VERSION, name, look: g.look() }); },
    left(p) { const a = [...people.values()].find(a => a.peer === p); if (a) gone(a.slot); },
    text: hear, bytes,
    fail(why) { leave(true); note = why; write(); hint(why, 5); },
    lost() { leave(true); note = 'The room has closed.'; write(); hint(note, 4); }
  });
  const all = (m, but) => { const s = JSON.stringify(m); for (const p of link.peers) if (p !== but && (!host() || p.slot)) link.text(p, s); }, toHost = m => link.text(link.peers[0] || {}, m);
  // Something that everybody must hear. The host says it to all, the others to the host, who passes it on.
  const say = m => host() ? (all(m), told(m)) : toHost(m);

  // The enemies of whoever fights without you (js/watch.js).
  const watch = createWatch({ pl: g.pl, scene: g.scene, below: () => g.below(), xeno: () => g.xeno(), heat: () => g.heat(), people, light: (p, d) => g.light(p, d), colour: s => COLOURS[s], now, say: m => { const w = { ...m, slot: me }; host() ? all(w) : toHost(w); } });
  const inGame = slot => { const s = squad(game?.kind) && game.seats[seat(slot)]; return !!s && !s.out && !s.end; }, apart = slot => !(inGame(slot) && inGame(me));

  /* ---------- who is here ---------- */
  function add(slot, n, look, peer) {
    let a = people.get(slot); if (!a) { const jet = new Jet(60 + slot), s = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false, transparent: true, sizeAttenuation: false })); s.scale.set(.16, .06, 1); s.renderOrder = 9; s.layers.set(1); s.visible = false; g.scene.add(s); a = { slot, jet, p: jet.p, v: v3(), to: v3(), face: 0, tilt: 0, roll: 0, done: 0, seq: -1, at: -1e9, era: 0, place: 2, sign: s, seen: false }; people.set(slot, a); }
    if (!a.met) { a.met = true; watch.greet(); } a.peer = peer; const was = a.name; a.name = plain(n) || 'Player ' + (slot + 1); if (was !== a.name) { a.sign.material.map?.dispose(); a.sign.material.map = label(a.name, COLOURS[slot]); a.sign.material.needsUpdate = true; }
    const key = JSON.stringify(look || {}); if (key !== a.look) { a.look = key; try { a.jet.wear(figure(decent(look))); } catch (e) { console.warn('That look does not fit', e); } } write(); return a;
  }
  function gone(slot) { const a = people.get(slot); if (!a) return; if (host()) all({ t: 'left', slot }); off(slot); if (game) for (const s of game.seats) if (s.slot === slot) s.slot = -1; a.jet.hide(); a.jet.group.removeFromParent(); a.jet.mesh.geometry.dispose(); a.sign.removeFromParent(); a.sign.material.map?.dispose(); people.delete(slot); watch.clear(slot); hint(`${a.name} has left.`, 3); write(); }
  function leave(quiet) { if (state === 'out') return; const playing = game && !mine()?.out; state = 'out'; game = null; if (playing) g.stop(); for (const a of people.values()) { a.jet.hide(); a.jet.group.removeFromParent(); a.jet.mesh.geometry.dispose(); a.sign.removeFromParent(); a.sign.material.map?.dispose(); } people.clear(); watch.clear(); watch.syncTargets(); watch.greet(); me = -1; link.shut(); note = ''; if (!quiet) hint('You have left the room.', 2.5); write(); }
  function open() { leave(true); state = 'wait'; note = 'Opening a room...'; write(); link.open(); }
  function join(text) { const c = codeOf(text); if (!c) { note = 'A code has six letters and digits.'; return write(); } leave(true); state = 'wait'; note = 'Connecting...'; write(); link.join(c); }

  /* ---------- what is said ---------- */
  function hear(p, m) {
    if (!host()) return told(m); // everything a guest hears comes from the host
    if (m.t === 'hi') {
      if (p.slot) return; if (m.v !== VERSION) return link.text(p, { t: 'old' }); const slot = [1, 2, 3].find(i => !people.has(i)); if (!slot) return link.drop(p); p.slot = slot; const a = add(slot, m.name, m.look, p);
      link.text(p, { t: 'room', slot, list: [{ slot: 0, name: title(), look: g.look() }, ...[...people.values()].filter(b => b !== a).map(b => ({ slot: b.slot, name: b.name, look: JSON.parse(b.look) }))] }); all({ t: 'who', slot, name: a.name, look: JSON.parse(a.look) }, p); const song = g.jam.hello(); if (song) link.text(p, song); return hint(`${a.name} is here.`, 3);
    }
    const from = p.slot; if (!from) return;
    if (m.t === 'assist') {
      if (!Number.isInteger(m.owner) || m.owner === from || !Number.isInteger(m.id) ||
          !Number.isFinite(m.damage) || m.damage <= 0 || typeof m.way !== 'string') return;
      const hit = { t: 'assist', slot: from, owner: m.owner, id: m.id, damage: m.damage, way: m.way.slice(0, 4) };
      if (m.owner === me) told(hit);
      else if (people.get(m.owner)?.peer) link.text(people.get(m.owner).peer, hit);
      return;
    }
    if (m.t === 'who') { const a = add(from, m.name, m.look, p); all({ t: 'who', slot: from, name: a.name, look: JSON.parse(a.look) }, p); }
    else if (m.t === 'wear') { const w = { t: 'wear', slot: from, i: m.i | 0, look: m.look }; all(w, p); told(w); } else if (m.t === 'mus') g.jam.asked(m, from); else if (m.t === 'ask') begin(m.kind, m.id, from); else if (!game || m.n !== game.n) return;
    else if (m.t === 'out' || m.t === 'done') { const w = { t: m.t, n: game.n, slot: from, time: num(m.time) ? m.time : 0 }; all(w, p); told(w); }
    else if (m.t === 'tag') g.tag2.claim(seat(from), m.to | 0); else if (game.kind === 'hunt') g.hunt2().claim(seat(from), m); else if (RAID.includes(m.t) && squad(game.kind)) { const w = g.squad.clean(m, from, game); if (w) { all(w, ['wave', 'lost', 'bell', 'rift'].includes(w.t) ? null : p); g.squad.hear(w); } } /* whoever decides that it goes on hears it back, like everybody else */
  }
  const RAID = ['hit', 'give', 'more', 'up', 'wave', 'lost', 'blow', 'bell', 'rift'], squad = k => k === 'raid' || k === 'pit' || k === 'siege';
  // m has been checked by the host, or comes from it.
  function told(m) {
    if (m.t === 'assist') {
      if (m.owner === me && apart(m.slot)) watch.receive(m);
      return;
    }
    if (m.t === 'old') { leave(true); note = 'One of you has an older version of the game. Reload the page.'; write(); return hint(note, 5); }
    if (m.t === 'room') { if (!Array.isArray(m.list)) return; state = 'in'; me = clamp(m.slot | 0, 1, 3); note = ''; wore = JSON.stringify([title(), g.look()]); for (const a of m.list.slice(0, 3)) add(clamp(a.slot | 0, 0, 3), a.name, a.look); hint(`You are in the room of ${people.get(0)?.name || 'a friend'}.`, 4); return write(); }
    if (m.t === 'who') { const s = clamp(m.slot | 0, 0, 3), fresh = !people.has(s); if (s !== me) { const a = add(s, m.name, m.look); if (fresh) hint(`${a.name} is here.`, 3); } return; }
    if (m.t === 'left') return gone(m.slot | 0); if (m.t === 'no') return hint(String(m.why).slice(0, 90), 3); if (m.t === 'song') return g.jam.hear(m); if (m.t === 'wear') { const s = clamp(m.slot | 0, 0, 3); return s === me ? undefined : watch.hear(s, m); }
    if (m.t === 'go') return go(m); if (!game || m.n !== game.n) return;
    if (m.t === 'out') off(m.slot); else if (m.t === 'done') { const s = game.seats[seat(m.slot)]; if (s && !s.end) { s.end = Math.max(.1, +m.time || .1); if (m.slot !== me && game.kind === 'race') hint(`${s.name}: ${time(s.end)}`, 3); results(); } }
    else if (m.t === 'over') { const on = !mine()?.out; game = null; if (on) { g.stop(); hint('The host has ended the game.', 3); } }
    else if (RAID.includes(m.t)) { const w = g.squad.clean(m, num(m.from) ? m.from : host() ? me : 0, game); if (w) g.squad.hear(w); }
    else if (game.kind === 'hunt' && ['nab', 'free', 'time'].includes(m.t)) { g.hunt2().hear(m); if (m.t === 'time') game = null; }
    else if (m.t === 'pass' || m.t === 'sum' || m.t === 'time') { g.tag2.hear(m); if (m.t === 'time') game = null; }
  }

  /* ---------- games ---------- */
  const seat = slot => game ? game.seats.findIndex(s => s.slot === slot) : -1, mine = () => game?.seats[seat(me)], racing = s => s.slot >= 0 && !s.out && !s.end;
  // The one who moves the computer players: the first who is still playing.
  const lead = () => game?.seats.find(racing)?.slot === me;
  function off(slot) { const s = game?.seats[seat(slot)]; if (!s || s.out) return; s.out = true; if (slot !== me && !s.end) hint(`${s.name} is not playing.${game.kind === 'race' ? ' A computer player takes over.' : ''}`, 3); if ((game.kind === 'tag' || game.kind === 'hunt') && slot === 0) { const on = !mine()?.out; game = null; if (on) { g.stop(); hint('The host has ended the game.', 3); } } else results(); }
  function results() { if (squad(game?.kind) && !game.seats.some(racing)) { game = null; return; } if (game?.kind !== 'race' || game.seats.some(racing)) return; const l = game.seats.filter(s => s.end && s.slot >= 0).sort((a, b) => a.end - b.end); game = null; if (l.length > 1) hint(l.map((s, i) => `${i + 1}. ${s.slot === me ? 'You' : s.name} ${time(s.end)}`).join('   '), 9); }
  function begin(kind, id, by) { // the host starts it
    const no = why => by === me ? hint(why, 3) : link.text(people.get(by)?.peer || {}, { t: 'no', why }); if (game && (game.kind === 'tag' || game.seats.some(racing))) return no('There is a game going on already.'); if (!['race', 'tag', 'hunt', 'raid', 'pit', 'siege'].includes(kind) || kind === 'pit' && !['ffa', 'coop', 'teams', 'survival'].includes(id) || kind === 'race' && !['city', 'warren'].includes(id)) return;
    const seats = [{ slot: 0, name: title() }, ...[...people.values()].sort((a, b) => a.slot - b.slot).map(a => ({ slot: a.slot, name: a.name }))]; while (seats.length < 4) seats.push({ slot: -1, name: BOTS[seats.length] });
    const m = { t: 'go', n: games + 1, kind, id, by, seats }; if (kind === 'tag') { if (g.busy()) return no('The host is busy just now.'); Object.assign(m, g.spot(id), { it: Math.random() * 4 | 0 }); }
    if (kind === 'hunt') { if (g.busy()) return no('The host is busy just now.'); m.at = g.den(id); }
    if (kind === 'raid') { if (g.busy('raid')) return no('The host is busy just now.'); const at = g.ground(); if (!at) return no(by === me ? 'Go out into the open street first.' : 'The host has to be out in the open street.'); Object.assign(m, g.squad.plan(), { at }); }
    if (kind === 'siege') { if (g.busy('siege')) return no('The host is busy just now.'); Object.assign(m, g.squad.plan(), { sites: g.squad.sites(seats.filter(s => s.slot >= 0).length) }); }
    if (kind === 'pit') { if (g.busy('pit')) return no('The host is busy just now.'); Object.assign(m, g.squad.match(id, seats)); } say(m);
  }
  function go(m) {
    if (!Array.isArray(m.seats) || m.seats.length !== 4 || m.kind === 'raid' && !(Array.isArray(m.at) && m.at.length === 3 && m.at.every(num))) return; games = m.n | 0; game = { n: games, kind: m.kind, seats: m.seats.map(s => ({ slot: clamp(s.slot | 0, -1, 3), name: plain(s.name), out: false, end: 0 })), cpu: [], began: false, t: 0 }; sumT = 0;
    const by = m.by === me ? '' : people.get(m.by)?.name; if (g.busy(m.kind)) { hint(`${by || 'The room'} started a game without you, because you are busy.`, 4); return drop(); }
    const card = { me: seat(me), seats: game.seats, host: host(), lead, n: games, who: i => people.get(card.seats[i].slot), cpu: game.cpu, send: q => { if (game?.n === card.n) say({ ...q, n: card.n }); }, done: t => { if (game?.n === card.n && !card.seats[card.me].out) mark('done', t); } };
    if (m.kind === 'race') g.race(m.id, card); else if (m.kind === 'pit') g.fight(card, m); else if (m.kind === 'siege') g.siege(card, { kind: 'siege', sites: m.sites, tier: clamp(m.tier | 0, 0, 2) }); else if (m.kind === 'raid') g.raid(card, { at: m.at, level: clamp(m.level | 0, 0, 9), tier: clamp(m.tier | 0, 0, 2) }); else if (m.kind === 'hunt') g.hunt({ ...card, at: m.at, id: m.id }); else g.tag({ ...card, mid: m.mid, at: m.at, it: clamp(m.it | 0, 0, 3), id: m.id }); if (by) setTimeout(() => hint(m.kind === 'race' ? `${by} starts a race!` : m.kind === 'raid' ? `${by} calls a raid!` : m.kind === 'pit' ? `${by} wants you in the Pit!` : m.kind === 'siege' ? `${by} calls everybody to 2602. The city is under siege!` : m.kind === 'hunt' ? `${by} starts a manhunt in the Warren!` : `${by} starts a game of tag${m.id ? ' in the Warren' : ''}!`, 3), 900);
  }
  function mark(t, time = 0) { const m = { t, n: game.n, slot: me, time }; say(m); if (!host()) told(m); } // about yourself: you know it at once
  const drop = () => { if (game) mark('out'); };

  /* ---------- where everybody is ---------- */
  const s16 = (v, k) => clamp(Math.round(v * k), -32767, 32767);
  function post() {
    const p = hero.position, r = hero.rotation, place = g.place(); seq = seq + 1 & 65535; out.setUint8(0, 1); out.setUint8(1, me); out.setUint8(2, g.era() + 1 | place << 2); out.setUint16(3, seq); out.setFloat32(5, p.x); out.setFloat32(9, p.y - .95); out.setFloat32(13, p.z);
    out.setInt16(17, s16(pl.v.x, 100)); out.setInt16(19, s16(pl.v.y, 100)); out.setInt16(21, s16(pl.v.z, 100)); out.setInt16(23, s16(turn(r.y), 10000)); out.setInt16(25, s16(turn(r.x), 10000)); out.setInt16(27, s16(turn(r.z), 10000)); out.setFloat32(29, g.runs.active ? g.runs.done : 0); for (let i = 0; i < JOINTS; i++) out.setInt8(33 + i, clamp(Math.round(g.pose[i] * 36), -127, 127));
    for (const q of link.peers) if (!host() || q.slot) link.bytes(q, buf);
    if (seq % 2 && [...people.keys()].some(apart)) for (const b of watch.pack(me)) for (const q of link.peers) if (!host() || q.slot) link.bytes(q, b);
    if (squad(game?.kind)) { const b = g.squad.n === game.n && g.squad.pack(); if (b) for (const q of link.peers) if (!host() || q.slot) link.bytes(q, b); return; }
    if (game?.kind === 'hunt') { const b = host() && game.began && g.hunt2().pack(game.n, seq); if (b) for (const q of link.peers) if (q.slot) link.bytes(q, b); return; }
    if (!game || !game.began || !lead()) return; // the computer players
    const from = game.kind === 'race' ? g.runs.field.filter(f => bot(f.seat)).map(f => [f.seat, f.d, f.o + (f.oops ? f.oops.way * f.oops.x : 0), f.end ? 1 : 0, f.v, f.oops?.hit && !f.oops.wide ? 1 : 0, 0]) : host() ? g.tag2.others.filter(a => bot(a.seat)).map(a => [a.seat, a.p.x, a.p.y, a.p.z, a.v.x, a.v.y, a.v.z]) : []; if (!from.length) return;
    const b = new DataView(new ArrayBuffer(6 + from.length * 19)); b.setUint8(0, 2); b.setUint8(1, me); b.setUint8(2, game.n & 255); b.setUint16(3, seq); b.setUint8(5, from.length); from.forEach((f, i) => { const o = 6 + i * 19; b.setUint8(o, f[0]); for (let k = 0; k < 3; k++) { b.setFloat32(o + 1 + k * 4, f[1 + k]); b.setInt16(o + 13 + k * 2, s16(f[4 + k], 100)); } }); for (const q of link.peers) if (!host() || q.slot) link.bytes(q, b.buffer);
  }
  const bot = i => { const s = game?.seats[i]; return !!s && (s.slot < 0 || s.out && !s.end); }, newer = (a, b) => b < 0 || (a - b & 65535) < 32768 && a !== b;
  function bytes(p, b) {
    const kind = b.byteLength > 5 && b.getUint8(0); if (host()) { if (!p.slot) return; b.setUint8(1, p.slot); } const slot = b.getUint8(1), a = people.get(slot); if (!a) return;
    if (kind === 1 && b.byteLength === SIZE) {
      const n = b.getUint16(3); if (!newer(n, a.seq)) return; const x = b.getFloat32(5), y = b.getFloat32(9), z = b.getFloat32(13), done = b.getFloat32(29); if (![x, y, z, done].every(v => Number.isFinite(v) && Math.abs(v) < 20000)) return; a.seq = n; a.to.set(x, y, z); a.v.set(b.getInt16(17) / 100, b.getInt16(19) / 100, b.getInt16(21) / 100); a.face = b.getInt16(23) / 10000; a.tilt = b.getInt16(25) / 10000; a.roll = b.getInt16(27) / 10000; a.done = done;
      const f = b.getUint8(2), fresh = a.era !== (f & 3) - 1 || a.place !== (f >> 2 & 3); a.era = clamp((f & 3) - 1, -1, 1); a.place = f >> 2 & 3; for (let i = 0; i < JOINTS; i++) a.jet.goal[i] = b.getInt8(33 + i) / 36; a.at = now(); if (fresh && box.offsetParent && document.activeElement?.tagName !== 'SELECT') write(); /* not while a list is open */
    } else if (kind === 2 && game && b.getUint8(2) === (game.n & 255) && game.seats.find(racing)?.slot === slot) {
      const n = b.getUint8(5); if (n > 3 || b.byteLength !== 6 + n * 19) return; const at = b.getUint16(3); for (let i = 0; i < n; i++) { const o = 6 + i * 19, s = b.getUint8(o), c = game.cpu[s]; if (s > 3 || c && c.by === slot && !newer(at, c.seq)) continue; const q = [0, 1, 2].map(k => b.getFloat32(o + 1 + k * 4)); if (q.every(v => Number.isFinite(v) && Math.abs(v) < 20000)) game.cpu[s] = { by: slot, seq: at, at: now(), q, v: [0, 1, 2].map(k => b.getInt16(o + 13 + k * 2) / 100) }; }
    } else if (kind === 3 && squad(game?.kind)) g.squad.unpack(slot, b); else if (kind === 4) watch.unpack(slot, b); else if (kind === 5 && game?.kind === 'hunt' && !host() && slot === 0 && b.getUint8(2) === (game.n & 255)) return g.hunt2().unpack(b); else return;
    if (host()) for (const q of link.peers) if (q !== p && q.slot) link.bytes(q, b.buffer);
  }
  function update(dt) {
    if (state !== 'in') return; if ((sendT += dt) >= RATE) { sendT %= RATE; post(); }
    if ((lookT += dt) > 2) { lookT = 0; const l = g.look(), k = JSON.stringify([title(), l]); if (k !== wore) { wore = k; const m = { t: 'who', slot: me, name: title(), look: l }; host() ? all(m) : toHost(m); } }
    if (game && !mine()?.out && !mine()?.end) { const on = squad(game.kind) ? g.squad.on && g.squad.n === game.n : game.kind === 'race' ? g.runs.card?.n === game.n : game.kind === 'hunt' ? g.hunt2().card?.n === game.n : g.tag2.card?.n === game.n; game.t += dt; if (on) game.began = true; else if (game.began || game.t > 4 && !g.coming()) drop(); if (on && host() && game?.kind === 'tag' && (sumT += dt) > 1.5) { sumT = 0; g.tag2.sum(); } }
  }
  function draw(dt) {
    for (const a of people.values()) {
      const s = game?.seats[seat(a.slot)], along = s && !s.out && !s.end && !mine()?.out && !mine()?.end, age = now() - a.at, here = state === 'in' && age < 20 && a.place < 2 && a.place === g.place() && (along || a.place === 1 || a.era === g.era()); a.seen = here; if (!here) { a.jet.hide(); a.sign.visible = false; a.shown = false; continue; }
      const to = tmp.copy(a.to).addScaledVector(a.v, Math.min(age, .25)); if (!a.shown || to.distanceTo(a.p) > 14) { a.p.copy(to); a.jet.face = a.face; a.shown = true; } else a.p.addScaledVector(a.v, age < .4 ? dt : 0).lerp(to, 1 - Math.exp(-dt * 11));
      const below = a.place === 1, parent = below ? g.below() : g.scene, k = 1 - Math.exp(-dt * 16); if (!parent) continue; a.jet.face += turn(a.face - a.jet.face) * k; a.jet.tilt += turn(a.tilt - a.jet.tilt) * k; a.jet.show(dt, parent, g.light(a.p, below), 0, a.roll);
      if (a.sign.parent !== parent) parent.add(a.sign); a.sign.visible = !a.marked && !(along && game.kind === 'tag'); a.sign.position.set(a.p.x, a.p.y + 2.35, a.p.z);
    }
    watch.draw(dt, g.cam, a => state === 'in' && a.seen && apart(a.slot));
    watch.syncTargets();
  }
  const tmp = v3();

  /* ---------- in the menu ---------- */
  const el = (tag, text, more = {}) => Object.assign(document.createElement(tag), { textContent: text, ...more }), address = () => location.origin + location.pathname + '?room=' + link.code;
  const row = (...kids) => { const d = el('div', '', { className: 'pick' }); d.append(...kids); return d; };
  function write() {
    const at = box.contains(document.activeElement) ? document.activeElement.id : ''; if (at === 'roomName' || at === 'roomCode') { const t = box.querySelector('#roomNote'); if (t && state === 'out') { t.textContent = note; return; } } box.textContent = '';
    const who = el('input', '', { id: 'roomName', type: 'text', maxLength: 14, value: name, placeholder: 'Player', autocomplete: 'off', spellcheck: false, onchange() { name = plain(who.value); who.value = name; store.set('name', name); } }), lab = el('label', '', { className: 'pick' }); lab.append(el('span', 'Your name'), who); box.append(lab);
    if (state === 'in') {
      const copy = el('button', 'Copy link', { id: 'roomCopy', onclick() { const ok = () => { copy.textContent = 'Copied'; setTimeout(() => copy.textContent = 'Copy link', 1500); }, no = () => { note = address(); write(); }; navigator.clipboard?.writeText ? navigator.clipboard.writeText(address()).then(ok, no) : no(); } }), bye = el('button', 'Leave', { id: 'roomLeave', onclick() { leave(); } }), d = el('div', ''); d.append(copy, bye); box.append(row(el('span', 'Room ' + link.code), d));
      for (const a of [...people.values()].sort((a, b) => a.slot - b.slot)) { const t = el('span', a.name), b = el('div', ''), same = a.place < 2 && a.era === g.era(), down = el('small', 'Underground '); t.style.borderLeft = `10px solid ${COLOURS[a.slot]}`; t.style.paddingLeft = '8px'; if (same && a.place === 1) b.append(down); if (same) b.append(el('button', 'Go there', { onclick() { visit(a); } })); else b.append(el('small', a.era !== g.era() ? 'In ' + ERAS[a.era + 1] : 'Busy')); box.append(row(t, b)); }
      box.append(el('small', people.size ? 'Tag, the Warren manhunt, the casual races and the Invasion fight now start for everybody in the room. Fights → With friends has the Pit and the siege of the city for all of you.' : 'Nobody else is here yet. Send a friend the link or the code.'), g.jam.box);
    } else {
      const code = el('input', '', { id: 'roomCode', type: 'text', placeholder: 'Code or link', autocomplete: 'off', spellcheck: false, onkeydown(e) { if (e.key === 'Enter') { e.preventDefault(); join(code.value); } } }), b = el('button', 'Join', { id: 'roomJoin', onclick() { join(code.value); } }), d = el('div', ''), make = el('button', 'Open a room', { id: 'roomOpen', onclick: open }); d.append(code, b); code.setAttribute('aria-label', 'Code or link of a room'); make.disabled = b.disabled = state === 'wait'; box.append(row(el('span', 'Up to four'), make), row(el('span', 'Join'), d));
    }
    box.append(el('small', note, { id: 'roomNote' })); if (!note && state === 'out') box.lastChild.textContent = 'You are connected straight to each other, so friends in a room can see your internet address.'; if (at) document.getElementById(at)?.focus();
  }
  function visit(a) { if (a.place < 2 && a.era === g.era()) g.visit(a.to, a.name, a.place === 1); }
  write();
  return {
    sing: m => host() ? all(m) : toHost(m), answer: (slot, m) => link.text(people.get(slot)?.peer || {}, m), get hosting() { return host(); },
    update, draw, open, join, leave, begin: (kind, id) => { if (state !== 'in') return false; host() ? begin(kind, id, me) : toHost({ t: 'ask', kind, id }); return true; }, get on() { return state === 'in' && people.size > 0; }, get state() { return state; }, get code() { return link.code; }, get me() { return me; }, get people() { return people; }, get game() { return game; }, get playing() { return !!game && !mine()?.out && !mine()?.end; }, get note() { return note; }, write, link,
    colour: s => COLOURS[s] || '#fff',
    watch, visit: slot => { const a = people.get(slot); if (a) visit(a); },
    // Where they are on the map, also on the other side of the street. here: on the same side as you.
    dots: () => game?.kind === 'tag' && !mine()?.out ? [] : [...people.values()].filter(a => a.place < 2 && a.era === g.era() && now() - a.at < 20).map(a => ({ slot: a.slot, name: a.name, place: a.place, here: a.place === g.place(), p: a.seen ? a.p : a.to, face: a.face, col: COLOURS[a.slot] }))
  };
}
