// Bets on the Pit. Two fighters off the ranking list go at each other in the cage while you stand outside it, with some of your credits on one of
// them or just to watch. The fighting itself is observe() in js/xeno.js: nothing is fixed, the odds only say how often each of them wins.
import * as THREE from 'three';
import { clamp, lerp } from './core.js';
import { FIGHTERS, LEVELS } from './pit.js';

// By place on the list. FORM: how good they are here, measured over 6400 bouts: the chance of one against another is 1 / (1 + e^(theirs - yours)).
// EDGE: how often they are the one who goes in, which makes up for some styles being quicker than others. Change a style and both need measuring again.
const FORM = [1.5, 1.03, .9, .41, -.07, -.17, -.42, -.78, -1.14, -1.26], EDGE = [.698, 1.141, 2.097, 1.117, 1.496, .765, .849, .695, 1.364, .581];
const HOUSE = .92, STAKES = [0, 10, 25, 50, 100], LONGEST = 100, STAY = 14; // what the house leaves you, seconds until it goes to whoever is fresher, and until the result goes away by itself
export const chance = (a, b) => 1 / (1 + Math.exp(FORM[b - 1] - FORM[a - 1]));
export const odds = p => Math.max(1.05, Math.floor(HOUSE / p * 100) / 100);
const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]), STYLE = { street: 'Street', cyclone: 'Cyclone', flurry: 'Flurry', titan: 'Titan', mind: 'Mind' };

// go: takes you down to the cage and calls begin(). sheet: shows the page with the bets.
export function createBets(pl, { hint, snd, xeno, pit, pay, purse, room, go, sheet, keys }) {
  const page = document.getElementById('betBody'), bar = document.getElementById('boutBar'), q = s => bar.querySelector(s); let two = null, side = 0, stake = 25, now = null; const at = new THREE.Vector3(), eye = new THREE.Vector3(), mid = new THREE.Vector3();
  const name = i => FIGHTERS[two[i] - 1][0], P = i => chance(two[i], two[1 - i]), wins = i => Math.round(stake * odds(P(i)));
  // Two who are not too far apart, and not the same two again.
  function draw() { const was = two?.join(); for (let k = 0; k < 60; k++) { const a = 1 + Math.floor(Math.random() * 10), b = 1 + Math.floor(Math.random() * 10); if (a === b) continue; const p = chance(a, b); two = [a, b]; if (p > .22 && p < .78 && two.join() !== was && [b, a].join() !== was) break; } side = 0; }
  // What they are like for a bout: closer together than when they fight you, so that anybody can win.
  function fighter(place) { const k = (10 - place) / 9, f = pit.fighter(place, undefined, undefined, 1, LEVELS[0]); return { ...f, hp: 400, edge: EDGE[place - 1], hit: lerp(.85, 1, k), wait: lerp(.95, .7, k), wind: lerp(.46, .36, k), pace: lerp(.9, 1.05, k), len: f.style === 'mind' ? 3 : Math.round(lerp(4, 7, k)), guard: lerp(.14, .24, k), hard: false, big: false }; }
  function write() {
    if (!two) draw(); const cr = purse(); if (stake > cr) stake = STAKES.filter(s => s <= cr).pop();
    page.innerHTML = `<p class="cr"><b>${cr}</b> credits. You watch from outside the cage.</p><div class="versus" role="group" aria-label="Who wins">${[0, 1].map(i => `<button data-side="${i}" aria-pressed="${side === i}"><b>${esc(name(i))}</b><small>${pit.nth(two[i])} place, ${STYLE[FIGHTERS[two[i] - 1][1]]}</small><em>${odds(P(i)).toFixed(2)} ×</em><small>Wins about ${Math.round(P(i) * 100)} in 100</small></button>`).join('')}</div>` +
      `<h3>Your bet</h3><div class="stakes" role="group" aria-label="Your bet">${STAKES.map(s => `<button data-stake="${s}" aria-pressed="${stake === s}"${s > cr ? ' disabled' : ''}>${s || 'Just watch'}</button>`).join('')}</div><p>${stake ? `${stake} credits on ${esc(name(side))}. If they win you get ${wins(side)} back.` : 'No credits on it.'}</p><div class="two"><button class="btn" data-bet="go">Start the fight</button><button class="btn quiet" data-bet="other">Another pair</button></div>`;
  }
  page.addEventListener('click', e => {
    const d = e.target.closest('button')?.dataset; if (!d) return; let sel = ''; if (d.side) { side = +d.side; sel = `[data-side="${side}"]`; } else if (d.stake) { stake = +d.stake; sel = `[data-stake="${stake}"]`; } else if (d.bet === 'other') { draw(); sel = '[data-bet=other]'; } else if (d.bet === 'go') return go(); else return; write(); page.querySelector(sel)?.focus();
  });
  function begin() { // you stand at the cage now
    if (now || xeno.active) return; if (!two) draw(); const r = room(); stake = Math.min(stake, purse()); if (!STAKES.includes(stake)) stake = 0; at.copy(r.at); const bout = xeno.observe({ world: r.world, scene: r.scene, at, a: fighter(two[0]), b: fighter(two[1]), cheer: r.cheer, off: leave }); if (!bout) return;
    if (stake) pay(-stake); now = { bout, two: [...two], side, stake, gets: stake ? wins(side) : 0, p: P(0), over: 0, w: 0, yaw: pl.yaw, r: 7, first: true }; r.shut(true); r.cheer(3); snd.cheer?.(.6);
    q('[data-n="0"]').textContent = name(0); q('[data-n="1"]').textContent = name(1); q('[data-n="0"]').classList.toggle('mine', !!stake && !side); q('[data-n="1"]').classList.toggle('mine', !!stake && !!side); q('p').textContent = stake ? `${stake} on ${name(side)}, pays ${now.gets}` : `${name(0)} against ${name(1)}`; labels(); show(); bar.hidden = false;
  }
  function labels() { const [a, b] = keys(), k = s => s ? `<kbd>${s}</kbd>` : ''; q('[data-bout=yes]').innerHTML = k(a) + (now.over ? 'Another fight' : 'Skip to the end'); q('[data-bout=no]').innerHTML = k(b) + 'Leave'; q('[data-bout=no]').hidden = !now.over; }
  function show() { const b = now.bout; [b.a, b.b].forEach((f, i) => q(`[data-h="${i}"]`).style.setProperty('--k', clamp(f.hp / 400, 0, 1))); }
  // Pays out, once. quiet: you are already gone.
  function settle(quiet) {
    const o = now, b = o.bout; if (o.over) return; const i = b.won === b.a ? 0 : 1, who = FIGHTERS[o.two[i] - 1][0], mine = o.stake && i === o.side; o.over = STAY; if (mine) pay(o.gets); const s = !o.stake ? `${who} wins.` : mine ? `${who} wins, and so do you: ${o.gets} credits.` : `${who} wins. Your ${o.stake} credits are gone.`;
    if (quiet) return hint(s, 5); q('p').textContent = s; labels(); show(); if (mine) snd.chime(); snd.cheer?.(1); room().cheer(6);
  }
  // Straight to the end: whoever is ahead by then is likelier to win it, as they would have been.
  function decide() { const b = now.bout; if (b.won) return; const a = now.p * Math.max(1, b.a.hp), z = (1 - now.p) * Math.max(1, b.b.hp); b.finish(Math.random() * (a + z) < a ? b.a : b.b); }
  function leave() { const o = now; if (!o) return; decide(); settle(true); if (now !== o) return; now = null; bar.hidden = true; o.bout.end(); room().shut(false); }
  function done() { const o = now; now = null; bar.hidden = true; o.bout.end(); room().shut(false); }
  function choose(yes) { if (!now) return; if (!now.over) { if (yes) { decide(); settle(); } return; } done(); if (yes) { draw(); sheet(); } }
  bar.addEventListener('click', e => { const k = e.target.closest('[data-bout]')?.dataset.bout; if (k) choose(k === 'yes'); });
  return {
    get on() { return !!now; }, get now() { return now; }, write, begin, choose, leave, draw, set pair(v) { two = v; }, set stake(v) { stake = v; }, fighter,
    update(dt, here) { // here: you are still down there with nothing else going on
      if (!now) return; if (!here) return leave(); const b = now.bout; b.tick(dt); if (!b.won && b.t > LONGEST) b.finish(b.a.hp > b.b.hp ? b.a : b.b); if (b.won && !now.over) settle(); else if (now.over && (now.over -= dt) <= 0) done(); else show();
    },
    // Seen from the side, inside the cage, and round them as you look round.
    frame(cam, dt) {
      const o = now, A = o.bout.a.p, B = o.bout.b.p, won = o.bout.won; mid.addVectors(A, B).multiplyScalar(.5); if (won) mid.copy(won.p); mid.y += 1.05; const gap = won ? 2 : Math.hypot(A.x - B.x, A.z - B.z), side_ = Math.atan2(B.x - A.x, B.z - A.z) + Math.PI / 2, turn = pl.yaw - o.yaw; o.yaw = pl.yaw; o.w += turn; if (won) o.w += dt * .12; else if (gap > .6) { let d = side_ - o.w; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) > Math.PI / 2) d -= Math.sign(d) * Math.PI; o.w += d * (o.first ? 1 : 1 - Math.exp(-dt * .7)); }
      const k = o.first ? 1 : 1 - Math.exp(-dt * 4.5), R = clamp(4.2 + gap * .9, 4.8, 12); if (o.first) o.look = mid.clone(); o.look.lerp(mid, k); o.r = lerp(o.r, R, k); o.first = false; eye.set(o.look.x + Math.sin(o.w) * o.r, at.y + 1.9 + clamp(-pl.pitch, -.2, .9) * 2.4, o.look.z + Math.cos(o.w) * o.r); const x = eye.x - at.x, z = eye.z - at.z, m = Math.max(Math.abs(x), Math.abs(z)) / 13.6; if (m > 1) { eye.x = at.x + x / m; eye.z = at.z + z / m; }
      cam.position.copy(eye); cam.up.set(0, 1, 0); cam.lookAt(o.look.x, o.look.y + .5, o.look.z); if (Math.abs(cam.fov - 52) > .1) { cam.fov = 52; cam.updateProjectionMatrix(); }
    }
  };
}
