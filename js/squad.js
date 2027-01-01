// A raid that everybody in the room fights together (js/room.js). Each enemy is after one player and thinks on that player's computer, so a blow you have to
// dodge is never late. The others see a copy of it. Hit a copy and it turns on you, and from then on it is yours. While its owner is busy with it your blows
// are sent to them instead. Whoever has no health left lies there until a friend stands beside them, and the raid is lost once everybody is down.
import * as THREE from 'three';
import { clamp } from './core.js';
import { Flame } from './aura.js';

const V = THREE.Vector3, WAVES = [
  [{ skitter: 3 }, { skitter: 3, spitter: 1 }, { ram: 1, skitter: 2 }],
  [{ skitter: 2, brood: 1 }, { ram: 1, skitter: 2 }, { warden: 1, skitter: 2 }],
  [{ stalker: 2, skitter: 1 }, { spitter: 2, ram: 1 }, { warden: 1, stalker: 2 }],
  [{ ray: 2, skitter: 3 }, { brood: 2, spitter: 1 }, { warden: 1, stalker: 2, ray: 1 }],
  [{ skitter: 4, spitter: 1 }, { ram: 2, ray: 1, skitter: 1 }, { colossus: 1, skitter: 3 }]
], WORTH = { skitter: 5, spitter: 8, brood: 9, ram: 12, stalker: 10, ray: 8, warden: 12, colossus: 45 }, KINDS = [...Object.keys(WORTH), 'mite'];
const ST = ['drop', 'chase', 'wind', 'strike', 'hurt', 'fly', 'down', 'dead'], MOVES = ['', 'beam', 'charge', 'cut', 'grab', 'hit', 'nova', 'ram', 'rise', 'shoot', 'slam', 'throw', 'toss'], WAYS = ['', 'up', 'down', 'away'];
const HEAD = 36, ROW = 30, MOST = 12, HELP = 2.5, REACH = 2.8, BACK = 45, WARM = 2.5; // bytes, seconds beside somebody to help them up, metres, the health they get back, and for how long an enemy you hit stays yours
const TAU = Math.PI * 2, s16 = (v, k) => clamp(Math.round(v * k), -32767, 32767), sane = v => Number.isFinite(v) && Math.abs(v) < 20000;

// The share of one of n players: everything in the wave, and more of it the more you are, dealt out in turn.
export function deal(wave, n, i) {
  const l = Object.entries(wave).flatMap(([k, c]) => Array(c).fill(k)).sort((a, b) => WORTH[b] - WORTH[a]), more = l.filter(k => k !== 'colossus'), size = Math.round(l.length * (1 + .6 * (n - 1))), out = {};
  for (let k = 0; l.length < size; k++) l.push(more[more.length - 1 - k % more.length]); l.forEach((k, j) => { if (j % n === i) out[k] = (out[k] || 0) + 1; }); return out;
}

// g: { scene, pl, store, hint, snd, soft(), xeno(), room(), focus, ended(how) }
export function createSquad(g) {
  const { pl, hint, snd, store } = g, tmp = new V(), dir = new V(), ids = new Map(), dead = new Set(), pals = new Map(); let card = null, x = null, mine = -1, count = 0, cleared = -1, hold = 0, lost = 0, seq = 0, giveT = 0, spot = null, shocks = 0, orbs = 0, shockWas = 0, prompts = true, told = false, size = 1, len = 0, t = 0;
  const orbWas = new Set(), orbDir = new V(0, 0, 1), now = () => performance.now() / 1000, avatar = s => g.room().people.get(s), playing = s => s.slot >= 0 && !s.out && !s.end, seat = slot => card?.seats.find(s => s.slot === slot), on = () => !!card && !!x?.active && x.kind === 'crew', fresh = s => { const p = pals.get(s); return p && now() - p.at < 1.5 ? p : null; };
  const first = () => card.seats.find(playing)?.slot === mine, others = () => card.seats.filter(s => playing(s) && s.slot !== mine), name = s => seat(s)?.name || 'A friend';

  /* ---------- the raid ---------- */
  // m: { at, level, tier } from the host
  function launch(c, m) {
    card = c; x = g.xeno(); mine = c.seats[c.me].slot; const all = c.seats.filter(s => s.slot >= 0).map(s => s.slot).sort(), n = size = all.length, list = WAVES[clamp(m.level | 0, 0, WAVES.length - 1)]; len = list.length; ids.clear(); dead.clear(); for (const p of pals.values()) hide(p); pals.clear(); count = 0; cleared = -1; hold = lost = giveT = 0; told = false; orbWas.clear(); shockWas = 0;
    prompts = g.focus.prompts; g.focus.prompts = false; x.me.hp = 100; const at = new V(...m.at);
    x.launch('crew', 2, { waves: list.map(w => deal(w, n, all.indexOf(mine))), wages: list.map(w => Math.round(Object.entries(w).reduce((s, [k, c]) => s + WORTH[k] * c, 0) * 1.25)), at, reach: 150, warn: 30, mute: true, most: 5 + 2 * n, left: 'You leave the raid.', share, spot: () => spot, hatched: tougher, label: () => `Raid ${clamp(x.wave + 1, 1, len)} / ${len}` }); x.tier = m.tier; bars();
    hint('Fight them together. Stand beside a friend who is down to help them up.', 5);
  }
  const tougher = a => { if (a.kind === 'colossus') { const k = 1 + .5 * (size - 1); a.d = { ...a.d, hp: a.d.hp * k }; a.hp *= k; } };
  function ended(how) {
    if (!card) return; const c = card; card = null; g.focus.prompts = prompts; for (const p of pals.values()) hide(p); pals.clear(); ids.clear(); bars(); if (how === 'won') { store.set('crewRaids', (store.get('crewRaids', 0) || 0) + 1); snd.cheer?.(.6); } if (how !== 'fled') c.done(t); /* the room notices by itself that you have gone */
  }

  /* ---------- whose enemy it is ---------- */
  const beats = (gen, slot, a) => gen > a.gen || gen === a.gen && slot < (a.far ? a.far - 1 : mine);
  const busy = a => a.warm > 0 || x.engaged(a);
  function known(a) { if (a.id === undefined) { a.id = mine << 12 | ++count & 4095; a.gen = 0; a.far = 0; ids.set(a.id, a); } return a.id; }
  function plain(a) { if (a.ring) { a.ring.life = 0; a.ring = null; } a.nova = a.rise = a.beam = a.grab = a.grip = a.rip = a.splat = a.dodge = a.toss = a.psi = a.hang = a.lead = a.mark = a.prey = null; a.stagger = a.open = a.duck = 0; }
  // It turns on you. True if it is yours from now on.
  function take(a) {
    if (!a.far) return true; if (x.mode !== 'fight' || a.st === 'dead') return false; const o = a.net; plain(a); a.gen = Math.min(255, a.gen + 1); a.far = 0; if (!['hurt', 'fly', 'down'].includes(a.st)) a.st = a.st === 'drop' && a.swat ? 'chase' : a.st === 'drop' ? 'chase' : a.st === 'strike' || a.st === 'wind' ? 'chase' : a.st;
    a.t = 0; a.stay = .35; a.move = ''; a.cd = .7 + Math.random() * .5; if (o) { a.v.copy(o.v); a.air = o.air; } a.warm = WARM; a.net = null; return true;
  }
  function yieldTo(a, slot, gen) { plain(a); a.far = slot + 1; a.gen = gen; a.warm = 0; }
  // What js/xeno.js asks.
  const share = {
    seize(a) { if (!a.far) return true; if (a.net?.busy && fresh(a.far - 1) && playing(seat(a.far - 1) || { slot: -1 })) return false; return take(a); },
    // Your blow on an enemy that somebody else is busy with.
    pass(a, n, from, way, force) { if (!on() || !(n > 0)) return; card.send({ t: 'hit', id: a.id, d: Math.round(n * 10) / 10, w: Math.max(0, WAYS.indexOf(way || '')), f: Math.round(force * 100) / 100, p: [from.x, from.y, from.z].map(v => Math.round(v * 100) / 100) }); },
    carry(a, dt) {
      const o = a.net; if (!o) return; plain(a); const age = Math.min(.25, now() - o.at); tmp.copy(o.p).addScaledVector(o.v, age); if (tmp.distanceTo(a.p) > 9) a.p.copy(tmp); else a.p.addScaledVector(o.v, age < .25 ? dt : 0).lerp(tmp, 1 - Math.exp(-dt * 12)); a.v.copy(o.v); a.face += Math.atan2(Math.sin(o.face - a.face), Math.cos(o.face - a.face)) * (1 - Math.exp(-dt * 14)); a.air = o.air;
    },
    // You are down: is there anybody who could still help you up?
    wait: () => !!card && others().length > 0, clear: w => !card || cleared >= w
  };
  // Who stands nearest to you and is still fighting.
  function helper() { let o = null, l = 1e9; for (const s of others()) { const p = fresh(s.slot), a = avatar(s.slot); if (!p || p.down || !a) continue; const d = a.p.distanceTo(pl.p); if (d < l) { l = d; o = s.slot; } } return o; }

  /* ---------- what goes out ---------- */
  function pack() {
    if (!on()) return null; const { me, ray, foes } = x, own = foes.filter(a => !a.far && !a.copied); for (const a of own) known(a); const l = own.slice(0, MOST), left = x.queue.length + own.filter(a => a.st !== 'dead').length, [lo, hi] = x.tint, b = new DataView(new ArrayBuffer(HEAD + l.length * ROW)), beam = ray.t > 0; seq = seq + 1 & 65535;
    b.setUint8(0, 3); b.setUint8(1, mine); b.setUint8(2, card.n & 255); b.setUint16(3, seq); b.setUint8(5, x.wave < 0 ? 255 : x.wave); b.setUint8(6, x.rest > 0 ? 255 : Math.min(254, left)); b.setUint8(7, Math.round(clamp(me.hp, 0, 100))); b.setUint8(8, (x.mode === 'down' ? 1 : 0) | (beam ? 2 : 0) | (me.lit > 0 ? 4 : 0) | (x.surge.up ? 8 : 0));
    b.setUint8(9, Math.round(clamp(me.charge || 0, 0, 1) * 200)); [ray.d.x, ray.d.y, ray.d.z].forEach((v, i) => b.setInt16(10 + i * 2, beam ? s16(v, 30000) : 0)); b.setUint8(16, clamp(Math.round(ray.len || 0), 0, 255)); b.setUint8(17, clamp(Math.round((ray.w || 0) * 50), 0, 255)); b.setUint8(18, shocks & 255); b.setUint8(19, orbs & 255); [orbDir.x, orbDir.y, orbDir.z].forEach((v, i) => b.setInt16(20 + i * 2, s16(v, 30000)));
    [lo.r, lo.g, lo.b, hi.r, hi.g, hi.b].forEach((v, i) => b.setUint8(26 + i, Math.round(clamp(v, 0, 1) * 255))); b.setUint8(32, l.length);
    l.forEach((a, i) => { const o = HEAD + i * ROW, st = ST.indexOf(a.st); b.setUint16(o, a.id); b.setUint8(o + 2, a.gen); b.setUint8(o + 3, Math.max(0, KINDS.indexOf(a.kind))); b.setUint8(o + 4, st < 0 ? 1 : a.splat && st !== 7 ? 6 : st); b.setUint8(o + 5, (a.air ? 1 : 0) | (busy(a) ? 2 : 0) | (a.lit > 0 ? 4 : 0)); b.setFloat32(o + 6, a.p.x); b.setFloat32(o + 10, a.p.y); b.setFloat32(o + 14, a.p.z); [a.v.x, a.v.y, a.v.z].forEach((v, k) => b.setInt16(o + 18 + k * 2, s16(v, 100))); b.setInt16(o + 24, s16(Math.atan2(Math.sin(a.face), Math.cos(a.face)), 10000)); b.setUint8(o + 26, a.hp <= 0 ? 0 : clamp(Math.ceil(a.hp / a.d.hp * 255), 1, 255)); b.setUint8(o + 27, clamp(Math.round(a.t * 40), 0, 255)); b.setUint8(o + 28, clamp(Math.round((a.stay || 0) * 40), 0, 255)); b.setUint8(o + 29, Math.max(0, MOVES.indexOf(a.move || ''))); }); return b.buffer;
  }

  /* ---------- what comes in ---------- */
  function unpack(slot, b) {
    if (!on() || b.byteLength < HEAD || b.getUint8(2) !== (card.n & 255) || !playing(seat(slot) || { slot: -1 }) || slot === mine) return; const n = b.getUint8(32); if (n > MOST || b.byteLength !== HEAD + n * ROW) return; const s = b.getUint16(3); let p = pals.get(slot);
    if (!p) pals.set(slot, p = { slot, seq: -1, shocks: b.getUint8(18), orbs: b.getUint8(19), ray: new V(), od: new V(), lo: new THREE.Color(), hi: new THREE.Color(), k: 0, charge: 0 }); if (p.seq >= 0 && (s === p.seq || (s - p.seq & 65535) > 32767)) return;
    const f = b.getUint8(8), v3 = o => [0, 2, 4].map(k => b.getInt16(o + k) / 30000); Object.assign(p, { seq: s, at: now(), wave: b.getUint8(5), left: b.getUint8(6), hp: Math.min(100, b.getUint8(7)), down: !!(f & 1), beam: !!(f & 2), lit: !!(f & 4), up: !!(f & 8), charge: Math.min(1, b.getUint8(9) / 200), len: b.getUint8(16), w: Math.min(3, b.getUint8(17) / 50) }); p.ray.set(...v3(10)); p.od.set(...v3(20)); p.lo.setRGB(...[26, 27, 28].map(o => b.getUint8(o) / 255)); p.hi.setRGB(...[29, 30, 31].map(o => b.getUint8(o) / 255));
    const body = avatar(slot), k = b.getUint8(18), q = b.getUint8(19); if (k !== p.shocks) { p.shocks = k; if (body) { x.ring(body.p, .5, 6, .45, '#' + p.lo.getHexString(), false); x.burst(tmp.copy(body.p).setY(body.p.y + .6), 14, '#' + p.hi.getHexString(), 9, 4, 1.1); } } if (q !== p.orbs) { const m = Math.min(3, q - p.orbs & 255); p.orbs = q; if (body) for (let i = 0; i < m; i++) shoot(tmp.copy(body.p).setY(body.p.y + 1.2).addScaledVector(p.od, .8 + i * .9), p.od, 42, p.hi); }
    for (let i = 0; i < n; i++) {
      const o = HEAD + i * ROW, id = b.getUint16(o), gen = b.getUint8(o + 2), kind = KINDS[b.getUint8(o + 3)], st = ST[b.getUint8(o + 4)], fl = b.getUint8(o + 5), q = [6, 10, 14].map(k => b.getFloat32(o + k)); if (!kind || !st || !q.every(sane) || dead.has(id)) continue; let a = ids.get(id);
      if (!a) { if (st === 'dead' || x.mode === null || x.foes.length > 40) continue; spot = new V(...q); a = x.copy(kind); spot = null; if (!a) continue; a.id = id; a.gen = gen; a.far = slot + 1; tougher(a); ids.set(id, a); a.p.set(...q); a.face = b.getInt16(o + 24) / 10000; }
      if (a.st === 'dead') continue; if (!a.far) { if (!beats(gen, slot, a)) continue; if (x.engaged(a)) { a.gen = Math.min(255, gen + 1); continue; } yieldTo(a, slot, gen); } else if (a.far - 1 !== slot) { if (!beats(gen, slot, a)) continue; a.far = slot + 1; a.gen = gen; } else if (gen < a.gen) continue; else a.gen = gen;
      const w = a.net ||= { p: new V(), v: new V() }; w.at = now(); w.p.set(...q); w.v.set(...[18, 20, 22].map(k => b.getInt16(o + k) / 100)); w.face = b.getInt16(o + 24) / 10000; w.air = !!(fl & 1); w.busy = !!(fl & 2); a.lit = fl & 4 ? 1 : 0; a.hp = b.getUint8(o + 26) / 255 * a.d.hp; if (a.hp <= 0) a.hp = .01; a.stay = b.getUint8(o + 28) / 40; a.move = MOVES[b.getUint8(o + 29)] || ''; const at = b.getUint8(o + 27) / 40;
      if (st === 'dead') { buried(a); continue; } if (a.st !== st) { a.st = st; a.t = at; if (st === 'strike' && kind === 'spitter' && body) { dir.copy(body.p).sub(a.p); const l = dir.length() || 1; shoot(tmp.copy(a.p).setY(a.p.y + 1.3), dir.divideScalar(l), 15, LIME, l / 15); } } else if (Math.abs(a.t - at) > .2 && at < 6) a.t = at;
    }
  }
  function buried(a) { dead.add(a.id); ids.delete(a.id); a.far = 0; a.copied = true; plain(a); a.hp = 0; if (a.net) a.v.copy(a.net.v); x.fell(a); }
  const LIME = new THREE.Color('#9dff3a');

  // Only what makes sense gets through. from: the slot it comes from, game: the one in js/room.js, since a host who has left the raid still passes things on.
  function clean(m, from, game) {
    const o = { t: m.t, n: game.n, from }; if (m.t === 'hit') { if (!Array.isArray(m.p) || m.p.length !== 3 || !m.p.every(sane) || !sane(m.d) || !sane(m.f)) return null; return { ...o, id: m.id & 65535, d: clamp(m.d, 0, 400), w: clamp(m.w | 0, 0, 3), f: clamp(m.f, 0, 3), p: m.p }; }
    if (m.t === 'give') return Array.isArray(m.ids) ? { ...o, to: m.to | 0, ids: m.ids.slice(0, 40).map(i => i & 65535) } : null; if (m.t === 'more') return Array.isArray(m.k) ? { ...o, to: m.to | 0, k: m.k.slice(0, 20).map(k => clamp(k | 0, 0, KINDS.length - 1)) } : null; if (m.t === 'up') return { ...o, to: m.to | 0 };
    if (m.t === 'wave') return game.seats.find(playing)?.slot === from ? { ...o, w: clamp(m.w | 0, 0, 20) } : null; return m.t === 'lost' && game.seats.find(playing)?.slot === from ? o : null;
  }
  function hear(m) {
    if (!on()) return; if (m.t === 'hit') { const a = ids.get(m.id); if (a && !a.far && a.st !== 'dead') x.taken(a, m.d, new V(...m.p), WAYS[m.w], m.f); }
    else if (m.t === 'give') { if (m.to === mine) for (const i of m.ids) { const a = ids.get(i); if (a && a.far === m.from + 1) { take(a); a.warm = 0; } } }
    else if (m.t === 'more') { if (m.to === mine) { const w = {}; for (const k of m.k) w[KINDS[k]] = (w[KINDS[k]] || 0) + 1; x.refill(w, true); } }
    else if (m.t === 'up') { if (m.to === mine && x.mode === 'down') rise(name(m.from)); } else if (m.t === 'wave') { cleared = Math.max(cleared, m.w); hold = 0; if (x.mode === 'down') rise(); } else if (m.t === 'lost') x.stop('Down! They got all of you.');
  }
  function rise(who) { x.revive(BACK); told = false; snd.chime?.(); hint(who ? `${who} helps you up.` : 'You are back on your feet.', 2.5); }

  /* ---------- once a frame ---------- */
  function update(dt) {
    t += dt; if (!on()) { if (card && x && !x.active) ended('fled'); return; } const { me } = x;
    if (me.cool.shock > shockWas + 1) shocks++; shockWas = me.cool.shock; for (const o of x.orbs) { if (o.life > 0) { if (!orbWas.has(o)) { orbWas.add(o); orbs++; orbDir.copy(o.v).normalize(); } } else orbWas.delete(o); }
    for (const a of [...x.foes]) { if (a.warm > 0) a.warm -= dt; if (!a.far || a.st === 'dead') continue; const s = a.far - 1, there = seat(s); if (!there || !playing(there)) { if (first()) { take(a); a.warm = 0; } continue; } if (a.net && fresh(s) && pals.get(s).at - a.net.at > .8) buried(a); /* they go on talking, but not about this one */ } for (const [id, a] of ids) if (!x.foes.includes(a)) { ids.delete(id); dead.add(id); }
    for (const [s, p] of pals) if (!seat(s) || !playing(seat(s))) { hide(p); pals.delete(s); }
    if (x.mode === 'down') { // yours go to whoever still stands
      if (!told && me.ko < .6) { told = true; if (others().length) hint('Hold on. A friend can help you up.', 4); } if ((giveT -= dt) <= 0) { giveT = .7; const to = helper(), l = to === null ? [] : x.foes.filter(a => !a.far && a.st !== 'dead'); if (l.length) card.send({ t: 'give', to, ids: l.map(known) }); if (to !== null && x.queue.length) card.send({ t: 'more', to, k: x.queue.splice(0).map(k => Math.max(0, KINDS.indexOf(k))) }); }
    } else giveT = 0;
    for (const p of pals.values()) { const a = avatar(p.slot), near = x.mode === 'fight' && p.down && a && now() - p.at < 1.5 && a.p.distanceTo(pl.p) < REACH; p.k = p.down && !(p.wait > 0) ? clamp(p.k + (near ? dt : -dt * .6), 0, HELP) : 0; p.wait = Math.max(0, (p.wait || 0) - dt); if (p.down && !p.asked) { p.asked = true; hint(`${name(p.slot)} is down. Stand beside them to help them up.`, 3.5); } if (!p.down) p.asked = false; if (p.k >= HELP) { p.k = 0; p.wait = 1.5; card.send({ t: 'up', to: p.slot }); hint(`${name(p.slot)} is back on their feet.`, 2); } }
    if (first()) { // the first of those who play says when it goes on, and when it is over
      const w = cleared + 1, l = others().map(s => fresh(s.slot)), my = x.wave === w && !(x.rest > 0) && !x.queue.length && !x.foes.some(a => a.st !== 'dead'); if (w < len && my && l.every(p => p && p.wave === w && p.left === 0)) { if ((hold += dt) > .5) { hold = 0; card.send({ t: 'wave', w }); } } else hold = 0;
      if (card && x.mode === 'down' && me.ko <= 0 && l.every(p => p?.down)) { if ((lost += dt) > .8) { lost = 0; card.send({ t: 'lost' }); } } else lost = 0;
    }
    if (card) bars();
  }

  /* ---------- what you see of them ---------- */
  const glow = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false }), ballG = new THREE.IcosahedronGeometry(1, 2), tubeG = new THREE.CylinderGeometry(1, 1, 1, 14, 1, true).rotateX(Math.PI / 2).translate(0, 0, .5), bolts = [];
  function kit(p) { if (p.kit) return p.kit; const f = new Flame(), ball = new THREE.Mesh(ballG, glow('#fff', .8)), core = new THREE.Mesh(tubeG, glow('#fff', .8)), halo = new THREE.Mesh(tubeG, glow('#fff', .32)), end = new THREE.Mesh(ballG, glow('#fff', .6)); for (const m of [ball, core, halo, end]) { m.visible = false; m.frustumCulled = false; } g.scene.add(f.g, ball, core, halo, end); return p.kit = { f, ball, core, halo, end, k: 0 }; }
  function hide(p) { const k = p.kit; if (!k) return; for (const m of [k.ball, k.core, k.halo, k.end]) { m.removeFromParent(); m.material.dispose(); } k.f.g.removeFromParent(); k.f.g.material.dispose(); p.kit = null; }
  function shoot(from, d, speed, col, life = 1.1) { let b = bolts.find(b => b.life <= 0); if (!b) { if (bolts.length > 23) return; b = { m: new THREE.Mesh(ballG, glow('#fff', .85)), v: new V(), life: 0 }; g.scene.add(b.m); bolts.push(b); } b.life = life; b.m.position.copy(from); b.v.copy(d).multiplyScalar(speed); b.m.material.color.copy(col); b.m.scale.setScalar(.24); b.m.visible = true; }
  function draw(dt, cam) {
    for (const b of bolts) if (b.life > 0) { b.life -= dt; b.m.position.addScaledVector(b.v, dt); if (b.life <= 0) b.m.visible = false; }
    for (const p of pals.values()) {
      const a = avatar(p.slot), k = kit(p), here = a?.seen && now() - p.at < 1.5; k.f.tint(p.lo.toArray(), p.hi.toArray()); k.f.show(dt, a ? a.p : tmp.set(0, -900, 0), 1.85, .42, !here ? 0 : p.lit ? .8 : p.up ? .9 : p.charge > .3 ? .35 : 0, a?.v, cam, g.soft()); const c = here && !p.beam ? p.charge : 0; k.ball.visible = c > .05 || here && p.beam;
      if (k.ball.visible) { const s = Math.sin(a.face), C = Math.cos(a.face); k.ball.position.set(a.p.x + s * .55 - C * (p.beam ? 0 : .3), a.p.y + (p.beam ? 1.2 : 1), a.p.z + C * .55 + s * (p.beam ? 0 : .3)); k.ball.material.color.copy(p.hi); k.ball.scale.setScalar(p.beam ? p.w * .4 : .06 + .15 * c); }
      k.k += ((here && p.beam ? 1 : 0) - k.k) * (1 - Math.exp(-dt * 12)); const beam = k.k > .03 && a && p.ray.lengthSq() > .2; for (const m of [k.core, k.halo, k.end]) m.visible = beam; if (!beam) continue; k.core.position.copy(k.ball.visible ? k.ball.position : tmp.copy(a.p).setY(a.p.y + 1.2)); k.end.position.copy(k.core.position).addScaledVector(p.ray, p.len); k.halo.position.copy(k.core.position); for (const [m, w] of [[k.core, .55], [k.halo, 1.15]]) { m.lookAt(k.end.position); m.scale.set(p.w * w * k.k, p.w * w * k.k, Math.max(.1, p.len)); } k.end.scale.setScalar(p.w * 1.4 * k.k); k.core.material.color.copy(p.hi); k.halo.material.color.copy(p.lo); k.end.material.color.copy(p.lo);
    }
  }
  // The health of the others, under your own.
  const box = document.getElementById('pals'), rows = new Map();
  function bars() {
    const l = card ? others() : []; box.parentElement.classList.toggle('crew', !!card); if (box.hidden !== !l.length) box.hidden = !l.length; for (const [s, r] of rows) if (!l.some(q => q.slot === s)) { r.d.remove(); rows.delete(s); }
    for (const s of l) { let r = rows.get(s.slot); if (!r) { const d = document.createElement('div'), b = document.createElement('b'), i = document.createElement('i'), u = document.createElement('span'); b.textContent = s.name; u.append(i); d.append(b, u); box.append(d); rows.set(s.slot, r = { d, i, w: '' }); d.style.setProperty('--c', g.colour(s.slot)); } const p = pals.get(s.slot), w = Math.round(!p ? 100 : p.down ? p.k / HELP * 100 : p.hp) + '%'; if (r.w !== w) r.i.style.width = r.w = w; r.d.classList.toggle('down', !!p?.down); r.d.setAttribute('aria-label', `${s.name}: ${p?.down ? 'down' : w}`); }
  }
  return {
    launch, ended, pack, unpack, clean, hear, update, draw, share, get on() { return on(); }, get n() { return card?.n; }, get pals() { return pals; }, get cleared() { return cleared; }, get ids() { return ids; },
    // How hard the next one is. The host decides.
    plan() { const won = store.get('crewRaids', 0) || 0, lv = g.xeno().level; return { level: won < WAVES.length ? won : 2 + (won - 2) % 3, tier: lv >= 0 ? lv : won < 1 ? 0 : won < 3 ? 1 : 1 + (Math.random() * 2 | 0) }; },
    goal() { if (!on() || x.mode !== 'fight') return null; for (const p of pals.values()) if (p.down && avatar(p.slot)) return { p: avatar(p.slot).p, name: 'HELP UP' }; return null; }
  };
}
