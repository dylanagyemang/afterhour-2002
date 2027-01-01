// Dance battle. Someone in the club calls you out: they show four short rounds of moves, you answer each on the beat. The
// crowd walks over and makes a ring. Whoever has the room behind them at the end wins.
import * as THREE from 'three';
import { ink } from './night.js';
import { Beams, clamp, lerp } from './core.js';
import { Jet } from './jets.js';
import { dressed, figure } from './people.js';
import { SONGS } from './tempo.js';

const V = THREE.Vector3, TAU = Math.PI * 2, SIDE = 1.2, WALK = 1.7, ROUNDS = 5, BAR = 8; // BAR: beats in one turn
const NAMES = ['Juno', 'Pixel', 'Dex', 'Mika', 'Zed', 'Nova', 'Rio', 'Kit', 'Sora', 'Bex', 'Ty', 'Lux'];
export const LANES = { ArrowLeft: 0, KeyA: 0, ArrowDown: 1, KeyS: 1, ArrowUp: 2, KeyW: 2, ArrowRight: 3, KeyD: 3 };
const PADS = { 14: 0, 2: 0, 13: 1, 0: 1, 12: 2, 3: 2, 15: 3, 1: 3 }, COLOURS = ['#ff5fc0', '#22d8ff', '#c9f02e', '#ff9a3a'];
// Two bars of eighth notes. Later rounds and better rivals use the busier ones.
const STEPS = ['x.x.x...x.x.x...', 'x.x.x.x.x.x.x...', 'x.x.xxx.x.x.xxx.', 'x..x..x.x..x..x.', 'x.xxx.x.x.xxx.x.', 'xxx.x.x.xxx.xxx.', 'xx.xx.x.xx.xxxx.'];
const PLAN = [[0, 1, 1, 3, 2], [1, 2, 3, 2, 4], [1, 3, 2, 4, 5], [2, 3, 4, 5, 6]];

// Patterns use four tiers. Timing and rival accuracy scale at every ladder place.
function difficulty(rank, level) {
  const strength = rank == null ? level / 3 : clamp((10 - rank) / 9, 0, 1);
  return {
    accuracy: .61 + .33 * strength,
    perfect: .105 - .05 * strength,
    hit: .19 - .065 * strength
  };
}
export function pulse(snd, id, bpm, rate = 1) { // beats as they reach the ear, halved for the fast genres
  const real = SONGS[id]?.[0] || bpm, late = clamp(snd.c?.outputLatency || 0, 0, .35), half = bpm >= 150 ? .5 : 1;
  return { at: (snd.beat(id) - late * real * rate / 60) * half, bps: real * rate / 60 * half };
}
const smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// Eight moves, two for each direction. k is how much of the move is showing, b the beat.
function moves(q, lane, other, k, age, out) {
  const m = new Array(12).fill(0), l = lane === 3 ? 3 : 0, r = lane === 3 ? 0 : 3, s = lane === 3 ? -1 : 1, ll = lane === 3 ? 8 : 6, rl = lane === 3 ? 6 : 8;
  if (lane === 0 || lane === 3) {
    if (!other) { m[l + 1] = 1.55 * s; m[r] = -1.25; m[r + 1] = -.1 * s; m[r + 2] = -1.9; m[rl] = -.75; m[rl + 1] = 1.35; m[ll + 1] = .1; } // point it out
    else { m[ll] = -1.35; m[ll + 1] = .12; m[rl] = .12; m[rl + 1] = .35; m[r] = -1.3; m[r + 2] = -.3; m[l] = .8; m[l + 1] = .5 * s; m[11] = -.18; } // kick
    out.spin += .45 * s * k;
  } else if (lane === 2) {
    m[0] = m[3] = -2.95; m[1] = .4; m[4] = -.4; m[2] = m[5] = -.1; m[6] = -.7; m[7] = 1.25; m[8] = .1; m[9] = .8; out.lift += Math.max(0, Math.sin(Math.min(1, age / .75) * Math.PI)) * .42; // up
    if (other) { m[0] = m[3] = -.9; m[2] = m[5] = -2; out.spin += smooth(age / .8) * TAU; } // and round
  } else if (!other) { m[6] = m[8] = -1.5; m[7] = m[9] = 2.25; m[10] = -.4; m[0] = m[3] = -1.45; m[1] = .5; m[4] = -.5; m[11] = .22; } // drop
  else { m[6] = -.5; m[7] = 1.5; m[8] = -.35; m[9] = 1.3; m[10] = -.14; m[11] = -.55; m[0] = m[3] = -2.2; m[1] = .8; m[4] = -.8; m[2] = m[5] = -.5; } // lean back
  for (let i = 0; i < 12; i++) q[i] = lerp(q[i], m[i], k);
}

export function createBattle(scene, pl, { hint, store, snd, groove, words, music = () => null, perfect }) {
  const box = document.getElementById('battle'), cv = box.querySelector('canvas'), x = cv.getContext('2d'), rival = new Jet(2), spots = new Beams(2), warm = new THREE.Color('#ffe9c8'), at = new V(), dir = new V(), eye = new V(), look = new V(), tmp = new V();
  const wins = store.get('battles', {}); let on = false, W = null, club = null, beat = 0, start = 0, notes = [], name = '', level = 0, me, them, view = 0, room = null, home = null, bye = 0, end = 0, won = false, said = '', saidT = 0, best = 0, turn = -1, soft = false, flash = [0, 0, 0, 0], dim = 1, first = false, parent = null, sway = 0;
  const total = () => Object.values(wins).reduce((a, b) => a + b, 0), fresh = () => ({ score: 0, streak: 0, top: 0, hit: 0, lane: -1, n: 0, age: 9, slip: 9 });

  // The two of you stand out from the room: more light on both, most on whoever is up, and a soft beam from above.
  spots.mesh.visible = false; const lit = [0, 1].map(() => ({ amb: new THREE.Color(), k: 1, of: new Map() }));
  function envOf(env, i) { // the light of the room, but brighter, one copy for each of the two
    if (!env) return null; const l = lit[i]; let e = l.of.get(env); if (!e) l.of.set(env, e = { ...env, uCA: { value: new THREE.Color() } }); return e;
  }
  function light(dt, env) {
    lit.forEach((l, i) => { const up = end ? won === !i : turn === (i ? 0 : 1); l.k += ((up ? 1 : .35) - l.k) * Math.min(1, dt * 4); const e = envOf(env, i); if (e) e.uCA.value.copy(env.uCA.value).lerp(warm, .16 + .3 * l.k); const p = i ? rival.p : pl.p; tmp.set(p.x, at.y + 5.2, p.z); spots.set(i, tmp, dir.set(0, -1, 0), 5.2, .16, .85, warm, .34 * l.k); });
    if (spots.mesh.parent !== parent) parent.add(spots.mesh); spots.mesh.visible = on; spots.done();
  }

  /* ---- the ring ---- */
  // Everyone near by walks to a place in the ring, with a gap where the camera stands, and home again afterwards.
  function gather() {
    const m = club.folk; room = null; if (!m?.count) return; m.updateWorldMatrix(true, false);
    const u = m.userData, M = m.instanceMatrix.array, inv = m.matrixWorld.clone().invert(), c = at.clone().applyMatrix4(inv), y = at.y - m.matrixWorld.elements[13], turnBy = Math.atan2(m.matrixWorld.elements[8], m.matrixWorld.elements[10]), near = [];
    for (let i = 0; i < m.count; i++) { const s = u.iA.getY(i), b = i * 16; if (s < 0 || s === 5 || Math.abs(M[b + 13] - y) > .4) continue; const d = Math.hypot(M[b + 12] - c.x, M[b + 14] - c.z); if (d < 17) near.push([d, i]); }
    const seats = []; for (const [r, n] of [[3.3, 15], [4.25, 19]]) for (let k = 0; k < n; k++) { const a = view + .95 + (TAU - 1.9) * (k + .5 + (r > 4 ? .3 : 0)) / n, px = at.x + Math.sin(a) * r, pz = at.z + Math.cos(a) * r; if (Math.abs(W.floor(px, pz, at.y + .3) - at.y) < .2 && !W.solid(px, at.y + 1, pz)) seats.push([px, pz, a]); }
    near.sort((a, b) => a[0] - b[0]); room = { m, k: 0, list: [] };
    for (const [, i] of near) { // each takes the nearest free place, so few cross the floor
      if (!seats.length) break; const b = i * 16; tmp.set(M[b + 12], M[b + 13], M[b + 14]).applyMatrix4(m.matrixWorld); let j = 0, d = 1e9; seats.forEach((s, n) => { const l = Math.hypot(s[0] - tmp.x, s[1] - tmp.z); if (l < d) { d = l; j = n; } });
      const [s] = seats.splice(j, 1), to = tmp.set(s[0], at.y, s[1]).applyMatrix4(inv).clone(), size = Math.hypot(M[b], M[b + 1], M[b + 2]);
      room.list.push({ i, size, was: M.slice(b, b + 16), iA: [0, 1, 2, 3].map(n => u.iA.array[i * 4 + n]), x0: M[b + 12], z0: M[b + 14], a0: Math.atan2(M[b + 8], M[b + 10]), x1: to.x, z1: to.z, a1: s[2] + Math.PI - turnBy, gap: Math.hypot(to.x - M[b + 12], to.z - M[b + 14]) });
    }
  }
  function ring(k, mood) { // k: 0 home, 1 in the ring
    if (!room) return; const M = room.m.instanceMatrix.array, A = room.m.userData.iA.array;
    room.list.forEach((p, n) => {
      const e = smooth(k * 1.25 - (n % 5) * .05), b = p.i * 16, moving = e > 0 && e < 1; if (e <= 0) { M.set(p.was, b); A.set(p.iA, p.i * 4); return; }
      const go = Math.atan2(p.x1 - p.x0, p.z1 - p.z0) + (home ? Math.PI : 0), a = moving && p.gap > .5 ? lerp(go, go + wrap((home ? p.a0 : p.a1) - go), smooth((home ? 1 - e : e) * 4 - 3)) : p.a0 + wrap(p.a1 - p.a0) * e, c = Math.cos(a) * p.size, s = Math.sin(a) * p.size;
      M[b] = c; M[b + 2] = -s; M[b + 8] = s; M[b + 10] = c; M[b + 12] = lerp(p.x0, p.x1, e); M[b + 14] = lerp(p.z0, p.z1, e);
      A[p.i * 4] = p.iA[0] + p.gap * e * 2.9; A[p.i * 4 + 1] = moving && p.gap > .5 ? 0 : mood ? 1 + (n + mood) % 3 : n % 3 ? 1 : 4;
    });
  }
  // A clear, level circle to dance in, as near as it can be found.
  const clear = (px, py, pz) => { if (W.solid(px, py + 1, pz)) return false; for (const r of [1.3, 2.5]) for (let k = 0; k < 10; k++) { const a = k / 10 * TAU, X = px + Math.sin(a) * r, Z = pz + Math.cos(a) * r; if (Math.abs(W.floor(X, Z, py + .3) - py) > .12 || W.solid(X, py + .7, Z) || W.solid(X, py + 1.5, Z)) return false; } return true; };
  function find(p) {
    const y0 = W.floor(p.x, p.z, p.y + .3); for (let r = 0; r < 13; r += .8) for (let k = 0; k < (r ? 14 : 1); k++) { const a = k / 14 * TAU + r, q = tmp.set(p.x + Math.sin(a) * r, p.y + .3, p.z + Math.cos(a) * r); if (!club.inside(q)) continue; const y = W.floor(q.x, q.z, y0 + .6); if (Math.abs(y - y0) < 1.2 && clear(q.x, y, q.z)) return at.set(q.x, y, q.z); }
    return null;
  }

  let who = null; const clothe = () => { let look; try { look = dressed(club.id === 'sump' ? 'rave' : club.id, Math.random); } catch { look = dressed('street', Math.random); } rival.wear(figure({ ...look, ink: { ...look.ink, glow: look.ink.trim } })); };

  /* ---- the steps ---- */
  let timing, sample;
  function write() {
    timing = difficulty(who?.rank, level);
    saidT = 0; flash.fill(0);
    const r = Math.random; notes = [];
    for (let e = 0; e < ROUNDS; e++) {
      const line = STEPS[PLAN[level][e]]; let was = -1, twice = 0;
      for (let i = 0; i < 16; i++) { if (line[i] !== 'x') continue; let lane; do lane = r() * 4 | 0; while ((lane === was && (twice || i % 2)) || (i % 2 && lane + was === 3 && level < 2)); twice = lane === was ? 1 : 0; was = lane; const b = e * BAR * 2 + i / 2; notes.push({ b, lane, who: 0, done: 0, good: r() < timing.accuracy }, { b: b + BAR, lane, who: 1, done: 0 }); }
    }
    notes.sort((a, b) => a.b - b.b);
  }
  function dance(d, lane, points) { d.lane = lane; d.n++; d.age = 0; d.streak++; d.top = Math.max(d.top, d.streak); d.hit++; d.score += points + Math.min(50, d.streak * 5); }
  const slip = d => { d.streak = 0; d.slip = 0; }, say = s => { said = s; saidT = .7; };
  function step(lane) {
    if (!on || end || first) return;
    flash[lane] = 1;
    // Include the audio elapsed since the last frame, excluding seeks and track changes.
    const now = music(), delta = now && now.id === sample?.id ? now.at - sample.at : 0;
    const b = beat - start + (delta >= 0 && delta <= .12 * club.bps ? delta : 0); let hit = null, near = 1e9;
    for (const n of notes) if (n.who && !n.done && n.lane === lane && Math.abs(n.b - b) < near) { near = Math.abs(n.b - b); hit = n; }
    const late = near / club.bps; if (!hit || late > timing.hit || near > .42) { if (turn === 1 && notes.some(n => n.who && Math.abs(n.b - b) < 1)) { me.streak = 0; say('Off beat'); } return; }
    hit.done = 1; const fine = late <= timing.perfect; if (fine) perfect?.(); dance(me, lane, fine ? 100 : 60); say(fine ? 'Perfect' : hit.b > b ? 'Early' : 'Late');
  }
  function groovy(q, d, mine) { // the pose of one of the two, returns turn and height
    const out = { spin: 0, lift: 0 }; groove(q); const rest = turn === (mine ? 1 : 0) || end ? 1 : .55; for (let i = 0; i < 20; i++) q[i] *= rest; q[1] = Math.max(q[1], .16); q[4] = Math.min(q[4], -.16);
    if (end) { if (won === mine) { q[0] = q[3] = -2.9; q[1] = .5; q[4] = -.5; q[2] = q[5] = -.15; } else { q[0] = q[3] = -.95; q[1] = .1; q[4] = -.1; q[2] = q[5] = -1.35 + Math.sin(beat * TAU) * .12; } return out; }
    if (d.lane >= 0 && d.age < 1.15) moves(q, d.lane, (d.n >> 1) % 2, smooth(d.age * 9) * (1 - smooth((d.age - .7) / .45)), d.age, out);
    if (d.slip < .7) { const k = Math.sin(d.slip / .7 * Math.PI); q[11] += .5 * k; q[1] += .6 * k; q[4] -= .6 * k; q[6] -= .4 * k; q[7] += .5 * k; }
    return out;
  }

  /* ---- the display ---- */
  function draw() {
    const w = cv.clientWidth, h = cv.clientHeight, r = Math.min(2, devicePixelRatio || 1); if (!w) return; if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) { cv.width = Math.round(w * r); cv.height = Math.round(h * r); }
    x.setTransform(r, 0, 0, r, 0, 0); x.clearRect(0, 0, w, h); const b = beat - start, L = Math.min(76, (w - 24) / 4), X0 = w / 2 - L * 2, hitY = h - 46, top = 66, mine = turn === 1, all = me.score + them.score + 400, share = (me.score + 200) / all, plate = (X, Y, a, c, rr) => { x.fillStyle = c; x.beginPath(); x.roundRect(X, Y, a[0], a[1], rr); x.fill(); };
    const T = (s, X, Y, size, c, al = 'center', font = 'Saira', wt = 700) => { x.font = `${wt} ${size}px ${font},sans-serif`; x.textAlign = al; x.lineWidth = 4; x.strokeStyle = '#03101ccc'; x.lineJoin = 'round'; x.strokeText(s, X, Y); x.fillStyle = c; x.fillText(s, X, Y); };
    // whose room it is
    const bw = L * 4, bx = X0; T('You ' + me.score, bx, 14, 15, '#c9f02e', 'left'); T(them.score + ' ' + name + (who?.rank ? ' #' + who.rank : ''), bx + bw, 14, 15, '#ff8ad0', 'right'); plate(bx, 22, [bw, 9], '#ff5fc0cc', 5); plate(bx, 22, [bw * share, 9], '#c9f02e', 5); plate(bx + bw / 2 - 1, 19, [2, 15], '#ffffff', 1);
    const wait = -b, head = end ? (won ? 'You win' : name + ' wins') : b < 0 ? (wait > 4 ? who?.title || 'Dance battle' : ['Go', '1', '2', '3', '4'][Math.ceil(wait)]) : mine ? 'Your turn' : name + ' shows you'; T(head, w / 2, 55, 18, mine || b < 0 || (end && won) ? '#ffffff' : '#ffb4e2', 'center', 'Michroma', 400);
    if (end) return;
    x.save(); x.beginPath(); x.rect(X0 - 4, top, L * 4 + 8, h - top); x.clip();
    for (let i = 0; i < 4; i++) { x.globalAlpha = 1; const g = x.createLinearGradient(0, top, 0, h); g.addColorStop(0, '#04121f00'); g.addColorStop(.35, '#04121fa8'); g.addColorStop(1, '#04121fd8'); plate(X0 + i * L + 2, top, [L - 4, h - top], g, 10); if (flash[i] > 0) { x.globalAlpha = flash[i] * .3; plate(X0 + i * L + 2, hitY - 60, [L - 4, 106], COLOURS[i], 10); } }
    const arrow = (i, Y, s, fill, line, al) => { x.save(); x.globalAlpha = al; x.translate(X0 + (i + .5) * L, Y); x.rotate([-Math.PI / 2, Math.PI, 0, Math.PI / 2][i]); x.beginPath(); x.moveTo(0, -s); x.lineTo(s * .95, 0); x.lineTo(s * .42, 0); x.lineTo(s * .42, s * .85); x.lineTo(-s * .42, s * .85); x.lineTo(-s * .42, 0); x.lineTo(-s * .95, 0); x.closePath(); x.lineJoin = 'round'; if (fill) { x.fillStyle = ink(fill); x.fill(); } x.lineWidth = 2.5; x.strokeStyle = line; x.stroke(); x.restore(); };
    const S = L * .29, near = 1 - ((b % 1) + 1) % 1; for (let i = 0; i < 4; i++) arrow(i, hitY, S * (1.06 + .1 * near ** 4 * (soft ? .3 : 1) + flash[i] * .12), null, turn === 0 ? '#ffb4e299' : '#ffffffd0', 1);
    // Each target follows its own note, including the half-beat steps.
    for (const n of notes) {
      const d = n.b - b;
      if (!n.who || n.done || d > .75 || d < -timing.hit * club.bps) continue;
      const ready = Math.abs(d) <= timing.perfect * club.bps;
      const radius = S * (1.3 + (soft ? 0 : Math.max(0, d) * .45));
      x.save();
      x.globalAlpha = ready ? 1 : .55;
      x.strokeStyle = ready ? '#c9f02e' : '#ffffff';
      x.lineWidth = ready ? 4 : 2;
      x.beginPath(); x.arc(X0 + (n.lane + .5) * L, hitY, radius, 0, TAU); x.stroke();
      x.restore();
    }
    const ahead = 4.2; for (const n of notes) { const d = n.b - b; if (d > ahead || d < -.6 || n.done === 1) continue; const Y = hitY - d / ahead * (hitY - top + 10); arrow(n.lane, Y, S, n.who ? COLOURS[n.lane] : '#c98ab2', n.who ? '#ffffff' : '#ffd9ef', (d < 0 ? 1 + d * 1.6 : clamp((ahead - d) * 2, 0, 1)) * (n.who ? 1 : .75)); }
    x.restore(); if (saidT > 0) T(said, w / 2, hitY - 52, 22, said === 'Perfect' ? '#c9f02e' : said === 'Miss' || said === 'Off beat' ? '#ff8ad0' : '#ffffff'); if (me.streak > 3 && turn === 1) T(me.streak + ' in a row', w / 2, hitY - 78, 14, '#c9f02e');
  }
  function finish() {
    end = 1e-6; won = me.score > them.score; if (won) { wins[club.id] = (wins[club.id] || 0) + 1; store.set('battles', wins); } best = store.get('battleBest', 0); if (me.score > best) store.set('battleBest', me.score); snd.cheer?.(won ? 1 : .55); const mineAll = notes.filter(n => n.who).length, more = who?.done?.(won, me.score, me.hit / Math.max(1, mineAll)) || '';
    hint(`${won ? 'The room is yours' : name + ' takes this one'}. You hit ${me.hit} of ${mineAll}, ${me.top} in a row.${me.score > best && best ? ' Your best score yet!' : ''}${more}`, 7);
  }
  function stop(slow) { if (!on) return; const result = slow && !end ? who?.forfeit?.() : ''; on = false; box.hidden = true; document.body.classList.remove('battling'); if (slow) { home = true; bye = WALK; spots.mesh.visible = false; } else { ring(0); room = null; home = null; spots.mesh.visible = false; rival.hide(); } return result; }
  box.addEventListener('pointerdown', e => { if (!on) return; e.preventDefault(); if (e.target.tagName === 'BUTTON') return; const w = cv.getBoundingClientRect(), L = Math.min(76, (w.width - 24) / 4); step(clamp(Math.floor((e.clientX - (w.left + w.width / 2 - L * 2)) / L), 0, 3)); });
  return {
    get active() { return on; }, get turn() { return turn; }, get notes() { return notes; }, get clock() { return beat - start; }, get me() { return me; }, get them() { return them; }, get level() { return level; }, get room() { return room; }, get ending() { return end; }, at, rival, wins, step, stop,
    pad: i => { if (PADS[i] !== undefined) step(PADS[i]); },
    room4(world, here) { if (room) { ring(0); room = null; } W = world; club = { ...here, bps: 2 }; return !!find(pl.p); },
    // against: who you meet and what comes of it, { name, rank, level, title, done(won), next() }. next() keeps a tournament going.
    launch(world, here, group, calm, against) { // false if there is nowhere to dance
      if (room) { ring(0); room = null; } home = null; bye = 0; W = world; club = { ...here, bps: 2 }; if (!find(pl.p)) return false; parent = group; soft = calm;
      // The camera looks from the most open side, towards the DJ if there is a choice.
      let far = -1; for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; let d = .5; for (; d < 6; d += .3) if (W.solid(at.x + Math.sin(a) * d, at.y + 1.7, at.z + Math.cos(a) * d)) break; const dj = club.djSpot ? -Math.cos(a - Math.atan2(club.djSpot.x - at.x, club.djSpot.z - at.z)) : 0, s = Math.min(d, 5) + dj * .8; if (s > far) { far = s; view = a; } }
      who = against || null; level = who ? who.level : Math.min(3, total()); on = true; end = 0; turn = -1; start = 1e9; beat = 0; me = fresh(); them = fresh(); name = who?.name || NAMES[Math.random() * NAMES.length | 0]; said = ''; first = true; write(); gather();
      clothe(); const s = Math.cos(view), c = Math.sin(view); rival.p.set(at.x + s * SIDE, at.y, at.z - c * SIDE); rival.face = view; rival.pose.fill(0);
      pl.p.set(at.x - s * SIDE, at.y, at.z + c * SIDE); pl.v.set(0, 0, 0); pl.face = view; pl.yaw = view + Math.PI / 2 + Math.PI; pl.pitch = -.05; dim = 1; sway = 0; box.hidden = false; document.body.classList.add('battling'); hint(words(), 6); return true;
    },
    update(dt, now, raw) { // now: from pulse()
      club.bps = now.bps;
      const delta = now.id && now.id === sample?.id ? now.at - sample.at : NaN;
      const offset = beat - sample?.at;
      sample = now;
      if (delta > 0 && delta < .5 && Math.abs(offset - Math.round(offset)) < .001) beat += delta;
      else {
        beat += dt * now.bps;
        if (Number.isFinite(now.at)) {
          const off = now.at - beat;
          // Ease into the new phase across a crossfade without skipping a target.
          const error = off - Math.round(off);
          if (delta !== 0) beat += clamp(error, -dt * now.bps * .4, dt * now.bps * .4);
        }
      }
      if (first) { first = false; beat = Number.isFinite(now.at) ? now.at % 4 : 0; start = 12; } const b = beat - start; saidT -= dt; for (let i = 0; i < 4; i++) flash[i] = Math.max(0, flash[i] - dt * 5); for (const d of [me, them]) { d.age += dt * now.bps; d.slip += dt; }
      turn = b < -.5 ? -1 : Math.floor((b + .5) / BAR) % 2; const late = timing.hit * now.bps;
      for (const n of notes) { if (n.done || n.b > b) continue; if (!n.who) { n.done = 1; if (n.good) dance(them, n.lane, Math.random() < timing.accuracy ? 100 : 60); else { n.done = 2; slip(them); } } else if (b - n.b > Math.min(late, .42)) { n.done = 2; slip(me); say('Miss'); } }
      if (!end && b > ROUNDS * BAR * 2 - .4) finish(); if (end && (end += dt) > 5.5) { const go = won && who?.next?.(); if (go) { who = go; level = go.level; name = go.name; end = 0; turn = -1; me = fresh(); them = fresh(); start = Math.ceil(beat / 4) * 4 + 8; write(); clothe(); hint(`${go.title}: ${name}.`, 4); return; } stop(true); return 'end'; }
    },
    // Your own pose while it runs. Both face each other, and turn to the camera for their own turn.
    pose(q) { const o = groovy(q, me, true); pl.face += wrap(view + (turn === 1 || end ? .25 : 1.15) - pl.face) * .1; return o; },
    show(dt, env) { // the rival and the ring, also while they walk home
      if (on) { const o = groovy(rival.goal, them, false); rival.face += wrap(view - (turn === 0 || end ? .25 : 1.15) - rival.face) * .1; rival.p.y = at.y + o.lift; light(dt, env); rival.show(dt, parent, envOf(env, 1), o.spin); if (room) { room.k = Math.min(1, room.k + dt / WALK); ring(room.k, end ? 1 + Math.floor(beat / 4) : 0); } draw(); return; }
      if (bye > 0) { bye -= dt; if (bye <= 0) { ring(0); room = null; home = null; rival.hide(); return; } ring(bye / WALK); rival.goal.fill(0); rival.goal[0] = -2.7; rival.goal[1] = .3; rival.goal[2] = -.3 + Math.sin(bye * 14) * .25; rival.p.y = at.y; rival.show(dt, parent, env); }
    },
    view(cam, dt, eyes) {
      sway += dt; const a = view + (soft ? 0 : Math.sin(sway * .23) * .22), tall = cam.aspect < .8, D = tall ? 5.2 : 3.7; if (eyes) { eye.set(pl.p.x, pl.p.y + 1.6, pl.p.z); look.set(rival.p.x, at.y + 1.05, rival.p.z).lerp(tmp.set(at.x + Math.sin(view), at.y + 1.2, at.z + Math.cos(view)), .12); }
      else { let d = .6; for (; d < D; d += .2) if (W.solid(at.x + Math.sin(a) * d, at.y + 1.75, at.z + Math.cos(a) * d)) break; d = Math.max(2.4, d - .25); eye.set(at.x + Math.sin(a) * d, at.y + 1.75, at.z + Math.cos(a) * d); look.set(at.x, at.y + (end ? .95 : tall ? .1 : .35), at.z); }
      const k = 1 - Math.exp(-dt * 3.5); if (sway < dt * 1.5) { cam.position.copy(eye); cam.lookAt(look); } dir.copy(eye).sub(cam.position); cam.position.addScaledVector(dir, eyes ? 1 : k); cam.up.set(0, 1, 0); cam.lookAt(look);
    },
    light: env => envOf(env, 0), // what you are lit by
    text: () => { const n = total(); return n ? `${n} won in ${Object.keys(wins).length} ${Object.keys(wins).length === 1 ? 'club' : 'clubs'}. Best score ${store.get('battleBest', 0)}.` : 'None won yet.'; }
  };
}
