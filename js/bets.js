// Bets on the Pit. Two fighters off the ranking list go at each other in the cage while you stand outside it, with some of your credits on one of
// them or just to watch. The fighting itself is observe() in js/xeno.js. The house sets its odds by the list. It does not know who slept badly: every fighter has better and
// worse days, and their aura shows it. How well you read an aura depends on your Danger sense, so a trained eye finds the bets that pay. Win too many and the Goons want a share.
import * as THREE from 'three';
import { clamp, lerp } from './core.js';
import { FIGHTERS, LEVELS } from './pit.js';

// By place on the list. FORM: how good they are here, measured over thousands of bouts: the chance of one against another is 1 / (1 + e^(theirs - yours)).
// EDGE: how often they are the one who goes in, which makes up for some styles being quicker than others. Change a style and both need measuring again.
const FORM = [1.5, 1.03, .9, .41, -.07, -.17, -.42, -.78, -1.14, -1.26], EDGE = [1.467, 1.16, 1.257, 1.053, 1.05, .947, .839, .774, .804, .666];
const DAY = [.9, 1.7], SEE = [0, .3, .65, 1], BLUR = [0, 1.8, 1.5, 0], LUCKY = 3, RICH = 150; // DAY: how far a good or bad day moves somebody along FORM, at least and at most. One of the two always has the good one, so the day says more than the list. SEE, BLUR: how much of it you feel with each level of Danger sense, and how far off you are: the bigger aura wins about 5, 6, 7 and 9 times in 10. LUCKY, RICH: wins in a row, or credits won, until the Goons notice
const HUES = { street: '#ffc46a', cyclone: '#5fd8ff', flurry: '#f2e45a', titan: '#ff6a3a', mind: '#b27bff' }, HOUSE = .92, STAKES = [0, 10, 25, 50, 100], LONGEST = 100, STAY = 14; // what the house leaves you, seconds until it goes to whoever is fresher, and until the result goes away by itself
export const chance = (a, b, more = 0) => 1 / (1 + Math.exp(FORM[b - 1] - FORM[a - 1] - more)); // more: how much better the first one's day is
// What the house goes by: the same two over all the days they could have.
const known = new Map(), listed = (a, b) => { const k = a * 11 + b; if (!known.has(k)) { let s = 0, n = 0; for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) { const d = lerp(DAY[0], DAY[1], (i + .5) / 9) * (1.6 + .4 * (j + .5) / 5); s += chance(a, b, d) + chance(a, b, -d); n += 2; } known.set(k, s / n); } return known.get(k); };
export const odds = p => Math.max(1.05, Math.floor(HOUSE / p * 100) / 100);
const SWAY = .335, HP = 350; // what a day does to how often they go in, measured so that it moves the chance as much as the same step along FORM
const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]), STYLE = { street: 'Street', cyclone: 'Cyclone', flurry: 'Flurry', titan: 'Titan', mind: 'Mind' };

// go: takes you down to the cage and calls begin(). sheet: shows the page with the bets.
export function createBets(pl, { hint, snd, xeno, pit, pay, purse, room, go, sheet, keys, store = null, sense = () => 3, picture = () => '', noticed = null, soft = () => false }) {
  const page = document.getElementById('betBody'), bar = document.getElementById('boutBar'), q = s => bar.querySelector(s); let two = null, side = 0, stake = 25, now = null, day = [0, 0], blur = [0, 0], run = 0, hot = Math.max(0, Math.round(+store?.get('betHot', 0)) || 0); /* hot: what you have won off them lately */ const at = new THREE.Vector3(), eye = new THREE.Vector3(), mid = new THREE.Vector3();
  const name = i => FIGHTERS[two[i] - 1][0], P = i => listed(two[i], two[1 - i]), real = i => chance(two[i], two[1 - i], day[i] - day[1 - i]), wins = i => Math.round(stake * odds(P(i))), feels = i => (FORM[two[i] - 1] + day[i]) * SEE[sense()] + blur[i] * BLUR[sense()];
  // Two who are not too far apart, and not the same two again.
  function draw() { const was = two?.join(); for (let k = 0; k < 60; k++) { const a = 1 + Math.floor(Math.random() * 10), b = 1 + Math.floor(Math.random() * 10); if (a === b) continue; const p = chance(a, b); two = [a, b]; if (p > .32 && p < .68 && two.join() !== was && [b, a].join() !== was) break; } side = 0; const r = () => Math.random() * 2 - 1; const g = lerp(DAY[0], DAY[1], Math.random()) * (Math.random() < .5 ? -1 : 1); day = [g, -g * (.6 + .4 * Math.random())]; blur = [r(), r()]; }
  // What you can say about them from outside the cage.
  function read() { const n = sense(), p = 1 / (1 + Math.exp(feels(1) - feels(0))), i = p >= .5 ? 0 : 1, q = Math.max(p, 1 - p), who = esc(name(i)); return n < 1 ? 'One of them has a much better night than the other, but you cannot feel which. Danger sense, at the outfitter, teaches you to.' : n < 2 ? q < .57 ? 'They feel much the same to you.' : `${who} feels ${q > .72 ? 'a good deal ' : ''}stronger tonight. You are not sure.` : n < 3 ? q < .55 ? 'They feel even tonight.' : `${who} feels stronger tonight: about ${Math.min(9, Math.round(q * 10))} wins in 10.` : `You read them clearly: ${who} wins ${Math.round(q * 100)} times in 100 tonight.`; }
  // What they are like for a bout: closer together than when they fight you, so that anybody can win.
  function fighter(place, form = 0) { const k = (10 - place) / 9, f = pit.fighter(place, undefined, undefined, 1, LEVELS[0]); return { ...f, hp: HP, edge: EDGE[place - 1] * Math.exp(form * SWAY), hit: lerp(.85, 1, k), wait: lerp(.95, .7, k), wind: lerp(.46, .36, k), pace: lerp(.9, 1.05, k), len: f.style === 'mind' ? 3 : Math.round(lerp(4, 7, k)), guard: lerp(.14, .24, k), hard: false, big: false }; }
  function write() {
    if (!two) draw(); const cr = purse(); if (stake > cr) stake = STAKES.filter(s => s <= cr).pop();
    page.innerHTML = `<p class="cr"><b>${cr}</b> credits. You watch from outside the cage.</p><div class="versus" role="group" aria-label="Who wins">${[0, 1].map(i => `<button data-side="${i}" aria-pressed="${side === i}"><b>${esc(name(i))}</b><span class="feel s${sense()}${soft() ? ' still' : ''}" style="--c:${HUES[FIGHTERS[two[i] - 1][1]]};--k:${clamp(1 + feels(i) * .18, .45, 1.55).toFixed(2)}"><i></i><i></i>${(p => p ? `<img src="${p}" alt="" width="192" height="240">` : '')(picture(two[i]))}</span><small>${pit.nth(pit.stand(two[i]))} place, ${STYLE[FIGHTERS[two[i] - 1][1]]}</small><em>${odds(P(i)).toFixed(2)} ×</em></button>`).join('')}</div><p class="reads">${sense() ? 'The bigger the aura, the stronger they are tonight. ' : ''}The odds only go by the list. <strong>${read()}</strong></p>` +
      `<h3>Your bet</h3><div class="stakes" role="group" aria-label="Your bet">${STAKES.map(s => `<button data-stake="${s}" aria-pressed="${stake === s}"${s > cr ? ' disabled' : ''}>${s || 'Just watch'}</button>`).join('')}</div><p>${stake ? `${stake} credits on ${esc(name(side))}. If they win you get ${wins(side)} back.` : 'No credits on it.'}</p><div class="two"><button class="btn" data-bet="go">Start the fight</button><button class="btn quiet" data-bet="other">Another pair</button></div>`;
  }
  page.addEventListener('click', e => {
    const d = e.target.closest('button')?.dataset; if (!d) return; let sel = ''; if (d.side) { side = +d.side; sel = `[data-side="${side}"]`; } else if (d.stake) { stake = +d.stake; sel = `[data-stake="${stake}"]`; } else if (d.bet === 'other') { draw(); sel = '[data-bet=other]'; } else if (d.bet === 'go') return go(); else return; write(); page.querySelector(sel)?.focus();
  });
  function begin() { // you stand at the cage now
    if (now || xeno.active) return; if (!two) draw(); const r = room(); stake = Math.min(stake, purse()); if (!STAKES.includes(stake)) stake = 0; at.copy(r.at); const bout = xeno.observe({ world: r.world, scene: r.scene, at, a: fighter(two[0], day[0]), b: fighter(two[1], day[1]), cheer: r.cheer, off: leave }); if (!bout) return;
    if (stake) pay(-stake); now = { bout, two: [...two], side, stake, gets: stake ? wins(side) : 0, p: real(0), over: 0, w: 0, yaw: pl.yaw, r: 7, first: true }; r.shut(true); r.cheer(3); snd.cheer?.(.6);
    q('[data-n="0"]').textContent = name(0); q('[data-n="1"]').textContent = name(1); q('[data-n="0"]').classList.toggle('mine', !!stake && !side); q('[data-n="1"]').classList.toggle('mine', !!stake && !!side); q('p').textContent = stake ? `${stake} on ${name(side)}, pays ${now.gets}` : `${name(0)} against ${name(1)}`; labels(); show(); bar.hidden = false;
  }
  function labels() { const [a, b] = keys(), k = s => s ? `<kbd>${s}</kbd>` : ''; q('[data-bout=yes]').innerHTML = k(a) + (now.over ? 'Another fight' : 'Skip to the end'); q('[data-bout=no]').innerHTML = k(b) + 'Leave'; q('[data-bout=no]').hidden = !now.over; }
  function show() { const b = now.bout, m = now.over ? '' : b.said; if (m !== now.move) q('.move').textContent = now.move = m; [b.a, b.b].forEach((f, i) => q(`[data-h="${i}"]`).style.setProperty('--k', clamp(f.hp / HP, 0, 1))); }
  // Pays out, once. quiet: you are already gone.
  function settle(quiet) {
    const o = now, b = o.bout; if (o.over) return; const i = b.won === b.a ? 0 : 1, who = FIGHTERS[o.two[i] - 1][0], mine = o.stake && i === o.side; o.over = STAY; if (mine) pay(o.gets); if (o.stake) { run = mine ? run + 1 : 0; hot = Math.max(0, hot + (mine ? o.gets : 0) - o.stake); store?.set('betHot', hot); } const seen = mine && hot >= 20 && (run >= LUCKY || hot >= RICH) && noticed?.() ? ' Somebody in red by the cage is counting along.' : '', s = !o.stake ? `${who} wins.` : mine ? `${who} wins, and so do you: ${o.gets} credits.${seen}` : `${who} wins. Your ${o.stake} credits are gone.`;
    if (quiet) return hint(s, 5); q('p').textContent = s; labels(); show(); if (mine) snd.chime(); snd.cheer?.(1); room().cheer(6);
  }
  // Straight to the end: whoever is ahead by then is likelier to win it, as they would have been.
  function decide() { const b = now.bout; if (b.won) return; const a = now.p * Math.max(1, b.a.hp), z = (1 - now.p) * Math.max(1, b.b.hp); b.finish(Math.random() * (a + z) < a ? b.a : b.b); }
  function leave() { const o = now; if (!o) return; decide(); settle(true); if (now !== o) return; now = null; bar.hidden = true; o.bout.end(); room().shut(false); }
  function done() { const o = now; now = null; bar.hidden = true; o.bout.end(); room().shut(false); }
  function choose(yes) { if (!now) return; if (!now.over) { if (yes) { decide(); settle(); } return; } done(); if (yes) { draw(); sheet(); } }
  bar.addEventListener('click', e => { const k = e.target.closest('[data-bout]')?.dataset.bout; if (k) choose(k === 'yes'); });
  return {
    get hot() { return hot; }, set hot(v) { hot = Math.max(0, v); run = 0; store?.set('betHot', hot); }, get day() { return day; }, set day(v) { day = v; }, feels, real,
    get on() { return !!now; }, get now() { return now; }, write, begin, choose, leave, draw, set pair(v) { two = v; }, set stake(v) { stake = v; }, fighter,
    update(dt, here) { // here: you are still down there with nothing else going on
      if (!now) return; if (!here) return leave(); const b = now.bout; b.tick(dt); if (!b.won && b.t > LONGEST) b.finish(b.a.hp > b.b.hp ? b.a : b.b); if (b.won && !now.over) settle(); else if (now.over && (now.over -= dt) <= 0) done(); else show();
    },
    // Seen from the side, inside the cage, and round them as you look round.
    frame(cam, dt) {
      const o = now, A = o.bout.a.p, B = o.bout.b.p, won = o.bout.won; mid.addVectors(A, B).multiplyScalar(.5); if (won) mid.copy(won.p); mid.y += 1.05; const gap = won ? 2 : Math.hypot(A.x - B.x, A.z - B.z, (A.y - B.y) * 1.5), side_ = Math.atan2(B.x - A.x, B.z - A.z) + Math.PI / 2, turn = pl.yaw - o.yaw; o.yaw = pl.yaw; o.w += turn; if (won) o.w += dt * .12; else if (gap > .6) { let d = side_ - o.w; d = Math.atan2(Math.sin(d), Math.cos(d)); if (Math.abs(d) > Math.PI / 2) d -= Math.sign(d) * Math.PI; o.w += d * (o.first ? 1 : 1 - Math.exp(-dt * (gap > 4.5 && !soft() ? 2.8 : .8))); }
      const k = o.first ? 1 : 1 - Math.exp(-dt * 4.5), R = clamp(4.2 + gap * .9, 4.8, 12); if (o.first) o.look = mid.clone(); o.look.lerp(mid, o.first ? 1 : 1 - Math.exp(-dt * (soft() ? 4.5 : lerp(4.5, 11, clamp((o.look.distanceTo(mid) - 1) / 3, 0, 1))))); o.r = lerp(o.r, R, k); o.first = false; eye.set(o.look.x + Math.sin(o.w) * o.r, at.y + 1.9 + clamp(-pl.pitch, -.2, .9) * 2.4, o.look.z + Math.cos(o.w) * o.r); const x = eye.x - at.x, z = eye.z - at.z, m = Math.max(Math.abs(x), Math.abs(z)) / 13.6; if (m > 1) { eye.x = at.x + x / m; eye.z = at.z + z / m; }
      cam.position.copy(eye); cam.up.set(0, 1, 0); cam.lookAt(o.look.x, o.look.y + .5, o.look.z); if (Math.abs(cam.fov - 52) > .1) { cam.fov = 52; cam.updateProjectionMatrix(); }
    }
  };
}
