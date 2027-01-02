// The Goons in their own club. The other clubs get possessed (js/possessed.js); nothing would dare to in CA$H ONLY. Here the music sinks, everybody steps back from the ring
// on the floor and looks at you, and a few of the crew come out of the crowd. Fight them for the whole house to see: two lots of them, then the Collector. Or say
// no, and hear what the room thinks of that. Who they are is in js/goons.js, the room in js/cash.js.
import * as THREE from 'three';
import { KINDS, goon } from './goons.js';

const V = THREE.Vector3, HUSH = 2.6, STAY = 26, REST = [230, 170], WAGES = [30, 45, 75], PRIZE = WAGES.reduce((a, b) => a + b), ROWS = [6.5, 7.25, 8]; // HUSH: until they come forward. STAY: how long they wait for an answer. ROWS: how far from the middle the crowd stands then
const FIRST = ['bruiser', 'lookout', 'lookout'], MORE = [['bottler', 'bruiser', 'lookout'], ['trigger', 'bruiser', 'lookout'], ['trigger', 'bottler', 'bruiser', 'lookout']];
const SAYS = [
  'This our floor. Nobody stands here fo\u2019 free.',
  'Everybody in here paid or bled. Run them pockets or you gon\u2019 do both.',
  'You think you own the floor? Me and my piece gon\u2019 make you dance\u2026Pause.',
  'The ring is empty. Get in.'
], AGAIN = [
  'You put us down in front of our own people. Now we put you down\u2026Pause.',
  'They stay talkin\u2019 \u2018bout last time. Run it back.',
  'The Tax Collector kept your place in the ring warm.'
];
const some = l => l[Math.random() * l.length | 0];

// room: the club, see planCash. place: what a fight down there needs, see launch in js/xeno.js.
export function createHouse(room, pl, store, { hint, snd, xeno, ready, keys, famed, place, on }) {
  const panel = document.getElementById('callout'), q = new V(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new V(), E = new THREE.Euler(), ring = new V(room.x, room.door.y - 1.6, room.z - .6);
  let now = null, asking = false, wait = 50 + Math.random() * 40, inside = false, wins = Math.max(0, Math.round(+store.get('houseWins', 0)) || 0), hush = 0, serial = 40, W = null, back = null;
  // back: the crowd on its way home after everything is over

  /* ---- the crowd ---- */
  // Everybody near the ring gets a place further out, in the direction they already stand in. Not inside a pillar, and not on the decks.
  function part() {
    const f = room.folk, A = f.userData.iA, m = f.instanceMatrix.array, taken = [], folk = []; for (let i = 0; i < f.instanceMatrix.count; i++) { M.fromArray(m, i * 16).decompose(q, Q, S); E.setFromQuaternion(Q, 'YXZ'); folk.push({ i, x: q.x, y: q.y, z: q.z, w: E.y, s: S.y, hx: q.x, hz: q.z, hw: E.y, walk: A.getX(i), st: A.getY(i), lag: .25 + Math.random() * .7, far: Math.hypot(q.x, q.z + .6) }); }
    const fits = (x, z) => Math.abs(x) < 7 && z < 7.9 && z > -9.5 && Math.hypot(Math.abs(x) - 6.6, z + 5.6) > .9 && Math.hypot(Math.abs(x) - 6.6, z - 4.4) > .9 && taken.every(t => Math.hypot(t[0] - x, t[1] - z) > .62);
    for (const p of folk) if (p.y < .2 && p.far > 8.4) taken.push([p.x, p.z]); for (const p of folk.filter(p => p.y < .2 && p.far <= 8.4).sort((a, b) => b.far - a.far)) { const a = Math.atan2(p.x, p.z + .6); search: for (const r of ROWS) for (let k = 0; k < 41; k++) { const w = a + Math.ceil(k / 2) * (k % 2 ? 1 : -1) * .09, x = Math.sin(w) * r, z = -.6 + Math.cos(w) * r; if (fits(x, z)) { taken.push([x, z]); p.to = [x, z]; break search; } } p.to ||= [p.x / (p.far || 1) * 7.6, -.6 + (p.z + .6) / (p.far || 1) * 7.6]; }
    return folk;
  }
  // mood: 'look' at you and stand still, 'cheer' at you, or 'home' to where they were. True when everybody has arrived.
  function herd(folk, t, dt, mood) {
    const f = room.folk, A = f.userData.iA, m = f.instanceMatrix.array, cx = pl.p.x - room.x, cz = pl.p.z - room.z; let there = true;
    for (const p of folk) {
      const home = mood === 'home', [tx, tz] = home ? [p.hx, p.hz] : p.to || [p.hx, p.hz], dx = tx - p.x, dz = tz - p.z, l = Math.hypot(dx, dz), go = t > p.lag && l > .03, look = p.flee && go ? Math.atan2(dx, dz) : home ? l > .3 ? Math.atan2(dx, dz) : p.hw : Math.atan2(cx - p.x, cz - p.z); if (l > .03) there = false;
      if (go) { const s = Math.min(l, dt * (p.flee && !home ? 8 : Math.min(2.6, l * 3 + .5))), ahead = (dx * Math.sin(p.w) + dz * Math.cos(p.w)) / l; p.x += dx / l * s; p.z += dz / l * s; p.walk += s * 2.7 * (ahead < 0 ? -1 : 1); }
      if (p.y < .2 && t > p.lag * .6) { const k = look - p.w; p.w += Math.atan2(Math.sin(k), Math.cos(k)) * (1 - Math.exp(-dt * 5)); }
      A.setX(p.i, p.walk); A.setY(p.i, go && l > .08 ? 0 : home || p.y > .2 && mood !== 'look' ? p.st : mood === 'cheer' ? p.i % 3 ? 1 : 4 : -1); M.makeRotationY(p.w).scale(S.setScalar(p.s)).setPosition(p.x, p.y, p.z).toArray(m, p.i * 16);
    } f.instanceMatrix.needsUpdate = A.needsUpdate = true; return there;
  }
  function settle(folk) { for (const p of folk) { p.x = p.hx; p.z = p.hz; p.w = p.hw; } herd(folk, 9, 0, 'home'); back = null; }

  /* ---- them ---- */
  const tough = () => 1 + Math.min(.7, wins * .1);
  function gather() { // out of the crowd, from the far side of the ring
    const away = Math.atan2(ring.x - pl.p.x, ring.z - pl.p.z), base = Math.hypot(ring.x - pl.p.x, ring.z - pl.p.z) < .6 ? pl.face : away; now.gang = FIRST.map((k, i) => { const a = xeno.actor('man', goon(k, serial++, tough()), place().scene), w = base + (i - 1) * .42; a.p.set(ring.x + Math.sin(w) * 6.2, ring.y, ring.z + Math.cos(w) * 6.2); a.p.y = W.floor(a.p.x, a.p.z, ring.y + .6); a.name = KINDS[k].name; a.face = w + Math.PI; a.env = room.env; a.off = i - 1; return a; });
  }
  function walk(a, dt) { // they stop in front of you, in a row
    const dx = pl.p.x - a.p.x, dz = pl.p.z - a.p.z, l = Math.hypot(dx, dz) || 1, gap = 2.7 + Math.abs(a.off) * .5, s = l > gap ? 2.9 : 0, sx = a.off * .8; a.v.x += (dx / l * s - dz / l * sx * (s ? .5 : 0) - a.v.x) * Math.min(1, dt * 6); a.v.z += (dz / l * s + dx / l * sx * (s ? .5 : 0) - a.v.z) * Math.min(1, dt * 6);
    for (const b of now.gang) if (b !== a) { const x = a.p.x - b.p.x, z = a.p.z - b.p.z, d = Math.hypot(x, z) || .1; if (d < 1.05) { a.p.x += x / d * (1.05 - d) * .5; a.p.z += z / d * (1.05 - d) * .5; } } a.p.x += a.v.x * dt; a.p.z += a.v.z * dt; W.push(a.p, a.r, a.h); a.p.y = W.floor(a.p.x, a.p.z, a.p.y + .6); const w = Math.atan2(dx, dz) - a.face; a.face += Math.atan2(Math.sin(w), Math.cos(w)) * Math.min(1, dt * 7); return l;
  }
  function ask(v) {
    asking = v; panel.hidden = !v; if (!v) return; const [a, b] = panel.querySelectorAll('button'), [y, n] = keys(), k = s => s ? `<kbd>${s}</kbd>` : ''; panel.querySelector('b').textContent = 'The Goons, in their own house'; panel.querySelector('p').textContent = `\u201c${now.says}\u201d`; a.innerHTML = `${k(y)}Fight, from ${PRIZE} credits`; b.innerHTML = `${k(n)}Not tonight`; snd.warn?.();
  }
  function over(rest = 1) { const o = now; if (!o) return; ask(false); for (const a of o.gang || []) xeno.dismiss(a); if (o.folk) { back = o.folk; back.t = 0; } now = null; wait = (REST[0] + Math.random() * REST[1]) * rest; }
  function choose(yes) { if (!asking || !now) return; if (yes) return fight(); over(); snd.cheer?.(.3); hint(`The whole room laughs, and the music comes back up.${famed(-2)}`, 4.5); }
  panel.addEventListener('click', e => { const k = e.target.closest('[data-plea]')?.dataset.plea; if (k) choose(k === 'yes'); });
  const arena = {
    x: room.x, y: ring.y, z: room.z,
    scatter(from, to) {
      const dx = to.x - from.x, dz = to.z - from.z, len = Math.hypot(dx, dz);
      for (const p of now.folk) {
        const x = p.x + room.x - from.x, z = p.z + room.z - from.z;
        const along = (x * dx + z * dz) / len, side = (z * dx - x * dz) / len;
        if (p.y > .2 || along < -1 || Math.abs(side) > 2.75) continue;
        const shift = (side < 0 ? -1 : 1) * (3 + .28 * (p.i % 4)) - side;
        p.to = [Math.max(-9, Math.min(9, p.x - dz / len * shift)),
          Math.max(-10, Math.min(8, p.z + dx / len * shift))];
        p.flee = true;
      }
    },
    evacuate(dt) { if (now) herd(now.folk, 9, dt, 'look'); },
    breakAt(i, p, r) { room.breach(p, r); },
    repair() { room.breach(null, 0); }
  };
  function fight() {
    const o = now, gang = o.gang, more = MORE[wins < 1 ? 0 : wins < 3 ? 1 : 2]; ask(false); ready(); o.stage = 'fight'; o.t = 0; o.gang = null; for (const a of gang) a.show = null; snd.cheer?.(.8); const door = room.door.clone().setY(ring.y); door.z = room.z - 10.2;
    xeno.launch('house', 2, { arena, mute: true, at: ring.clone(), start: gang, door, cast: [...more, 'boss'].map(k => goon(k, serial++, tough())), waves: [{}, { man: more.length }, { man: 1 }], wages: WAGES, reach: 18, warn: 2, leash: 10, lead: .7, rest: 2.4, ...place(), env: room.env, cheer: n => snd.cheer?.(Math.min(1, n * .3)), label: () => xeno.wave > 1 ? 'The Tax Collector' : 'The house', stay: 'Out of the door, and you have lost.', left: '\u201cThat\u2019s what I thought. Keep walkin\u2019.\u201d',
      begin(n) { o.cheer = 3; if (!n) return; hint(n === 1 ? 'The crowd opens at the door. More of them.' : 'It goes quiet at the door. The Tax Collector has heard the noise.', 3.5); snd.warn?.(); if (n > 1) snd.boom?.(.8); },
      hatched(a) { if (!a.man) return; a.name = a.who.name; a.env = room.env; if (a.who.big) a.bar.visible = true; }, fell() { store.set('goonDefeats', store.get('goonDefeats', 0) + 1); o.cheer = 2.2; snd.cheer?.(.35); } });
    hint('The crowd closes round you. Put them down.', 3.5);
  }
  // From the fight: how it went.
  function ended(how) {
    if (!now) return; const won = how === 'won', pays = xeno.earned;
    if (won && now.ranked) store.set('goonChallenges', store.get('goonChallenges', 0) + 1);
    over(); if (won) { store.set('houseWins', ++wins); snd.cheer?.(1); snd.chime(); hint(`The Goons' own club is shouting for you. ${pays} credits.${famed(9)}`, 7); }
    else if (how === 'down') hint(`They carry you to the edge of the floor and go on dancing.${famed(-1)}`, 5);
  }

  const api = {
    get now() { return now; }, get asking() { return asking; }, get wins() { return wins; }, get hush() { return hush; }, get crowd() { return now?.folk || back; }, set wait(v) { wait = v; }, ring, choose, ended,
    gone() { if (now) over(.4); if (back) settle(back); },
    begin(world, ranked = false) { if (now || !room.folk) return false; W = world || W; if (back) settle(back); now = { ranked, stage: 'hush', t: 0, folk: part(), says: some(wins && Math.random() < .6 ? AGAIN : SAYS), cheer: 0 }; snd.notes?.([[74, 55, 0, 2.6]], 'sawtooth', .05); return true; },
    // here: you are in there. open: with nothing else going on. still: on the ground. shown: you can see the room at all.
    update(dt, { W: w, here, open, still, shown }) {
      W = w; const o = now, want = o && o.stage !== 'fight' ? 1 : 0; hush += (want - hush) * (1 - Math.exp(-dt * (want ? 1.8 : 1.2))); if (hush < .004 && !want) hush = 0; if (back) { back.t += dt; if (!shown || herd(back, back.t, dt, 'home') || back.t > 12) settle(back); } if (here !== inside) { inside = here; if (here) wait = Math.max(wait, 25); }
      if (!o) { if (on() && here && open && still && (wait -= dt) <= 0) { wait = 15; api.begin(W); } return; } o.t += dt; if (!shown) return api.gone(); o.cheer = Math.max(0, o.cheer - dt); if (!o.folk.some(p => p.flee) || !xeno.scene) herd(o.folk, o.stage === 'hush' ? o.t : 9, dt, o.stage === 'fight' && o.cheer > 0 ? 'cheer' : 'look'); if (o.stage === 'fight') { if (!xeno.active) over(); return; }
      if (!on()) return over(); if (!here) { over(); return hint('The music comes back on behind you. You can hear them laugh.', 4); } o.shut = open ? 0 : (o.shut || 0) + dt; if (o.shut > 1) return over(.3);
      if (o.stage === 'hush') { if (!o.told && o.t > .5) { o.told = true; hint('The music sinks. Everybody steps back and looks at you.', 4); } if (o.t > HUSH) { o.stage = 'come'; o.t = 0; gather(); } return; } let near = 1e9; for (const a of o.gang) near = Math.min(near, walk(a, dt));
      if (o.stage === 'come') { if (near < 3.4 || o.t > 9) { o.stage = 'ask'; o.t = 0; o.gang[1].show = 'call'; ask(true); } } else if (o.t > STAY) { over(); hint(`They get tired of waiting, and somebody turns the music up.${famed(-1)}`, 4); }
    },
    draw(dt, t, cam) { for (const a of now?.gang || []) { a.st = 'chase'; xeno.play(a, dt, t, cam); } }
  };
  return api;
}
