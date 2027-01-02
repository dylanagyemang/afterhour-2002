// The higher you stand on the list of the Pit, the more fighters want you off it. While you walk about the city one of them may come up to you, say what
// they think of you and wait. Those above you fight there and then, for more than the Pit pays and for their place. Those below you want yours, and they want it in
// the ring where everybody can see it: lose, and you are below them. Or let them talk.
import * as THREE from 'three';
import { clamp, lerp } from './core.js';

const V = THREE.Vector3, EVERY = 80, MORE = 40, STAY = 18, LAST = 10; // seconds from one chance to the next, and how long they wait for an answer. LAST: the last place on the list
export const likely = rank => rank > LAST ? .1 : lerp(.15, .55, (LAST - rank) / (LAST - 1)); // how often somebody comes, by your place
const SAYS = {
  below: ['I\u2019m climbing the ranks. You\u2019re in my way.', 'I\u2019ve been looking up at your name long enough. Meet me in the Pit.', 'You got lucky. I got better. Come down and show me.', 'You gonna defend that spot or just sit on it?', 'They say you have gone soft up there.'],
  low: ['Never heard of you. Let me see why.', 'They say you want in. Get past me first.', 'You look lost. The Pit is downstairs.'],
  mid: ['I\u2019ve seen you fight. That\u2019s why I picked you.', 'That\u2019s my spot on the board.', 'All that climbing, and nobody good has hit you yet.', 'Your luck ends right here.'],
  top: ['You are sitting in my chair.', 'Number one? Not on my street.', 'Everybody down there bets against you. So do I.', 'Enjoy the view from the top. It ends today.']
};

export function createRivals(pl, store, { hint, snd, xeno, pit, ready, keys, famed, dance }) {
  const panel = document.getElementById('callout'), to = new V(), q = new V(); let now = null, asking = false, wait = 60 + Math.random() * 40, on = store.get('rivals', true), W = null;
  // Who comes: one to three places above you, or one of the two right below you, the likelier the higher you stand. With the title everybody is below you.
  let danceWait = 60 + Math.random() * 40;
  function who(r = pit.rank.fight) { return r === 1 ? 1 + Math.floor(Math.random() * 3) : r < LAST && Math.random() < lerp(.7, .4, r / LAST) ? r + (Math.random() < .35 ? 1 : 0) : Math.max(1, r - 1 - Math.floor(Math.random() * 3)); }
  function spot() { for (let i = 0; i < 40; i++) { const w = Math.random() * 6.283, d = 13 + Math.random() * 9, x = pl.p.x + Math.sin(w) * d, z = pl.p.z + Math.cos(w) * d, y = W.floor(x, z, pl.p.y + 1); if (Math.abs(y - pl.p.y) > .8 || W.solid(x, y + .9, z)) continue; let ok = true; for (let u = .1; u < 1 && ok; u += .1) { const X = lerp(x, pl.p.x, u), Z = lerp(z, pl.p.z, u); if (W.solid(X, pl.p.y + .9, Z) || Math.abs(W.floor(X, Z, pl.p.y + 1) - pl.p.y) > .9) ok = false; } if (ok) return new V(x, y, z); } return null; }
  function come(place = who()) {
    const at = spot(); if (!at) return false; const f = pit.duelist(place, pit.rank.fight === 1 ? 1.15 : 1), a = xeno.actor('man', f); a.p.copy(at); a.face = Math.atan2(pl.p.x - at.x, pl.p.z - at.z); a.name = f.name; const r = pit.rank.fight, l = SAYS[r > 1 && place >= r ? 'below' : r > 7 ? 'low' : r > 1 ? 'mid' : 'top'];
    now = { a, place, st: 'come', t: 0, says: l[Math.floor(Math.random() * l.length)] }; return true;
  }
  function invite(floor) {
    const rival = pit.danceChallenge(who(pit.rank.dance));
    now = { floor, rival, t: 0 };
    asking = true;
    panel.hidden = false;
    const [yes, no] = panel.querySelectorAll('button'), [y, n] = keys();
    const label = k => k ? '<kbd>' + k + '</kbd>' : '';
    panel.querySelector('b').textContent = rival.name + ', #' + rival.rank + ' on the dance floor';
    panel.querySelector('p').textContent = rival.risk
      ? 'Defend your spot. Lose or quit and you drop to #' + rival.rank + '.'
      : 'Win to take #' + rival.rank + '. Lose and you keep your place.';
    yes.innerHTML = label(y) + 'Dance, ' + rival.prize + ' credits';
    no.innerHTML = label(n) + 'Walk away';
    snd.warn?.();
  }
  function ask(v) {
    asking = v; panel.hidden = !v; if (!v) return; const [a, b] = panel.querySelectorAll('button'), [y, n] = keys(), k = s => s ? `<kbd>${s}</kbd>` : '', r = pit.rank.fight; panel.querySelector('b').textContent = `${now.a.name}, ${pit.nth(pit.stand(now.place))} in the Pit`; panel.querySelector('p').textContent = `\u201c${now.says}\u201d`;
    a.innerHTML = `${k(y)}Fight, ${pit.calls(now.place)} credits`; b.innerHTML = `${k(n)}Walk away`; if (r <= now.place) a.innerHTML = `${k(y)}Fight in the Pit, ${pit.calls(now.place)} credits`; snd.warn?.();
  }
  function choose(yes) {
    if (!asking || !now) return; const o = now; ask(false);
    if (o.floor) {
      now = null;
      if (yes) { danceWait = EVERY * 1.6; return dance(o.rival, o.floor); }
      return hint(o.rival.name + ' leaves the floor.' + famed(-2), 4);
    }
    if (yes && o.place >= pit.rank.fight) { meetsYou(o); wait = EVERY * 1.6; return pit.call(o.place); } if (yes) { now = null; o.a.show = null; ready(); pit.meet(o.a, o.place); wait = EVERY * 1.6; return; }
    o.st = 'go'; o.t = 0; o.a.show = null; hint(`${o.a.name} laughs and walks off.${famed(-2)}`, 4);
  }
  function meetsYou(o) { xeno.dismiss(o.a); now = null; } // they are down there already
  function gone() { if (!now) return; ask(false); if (now.a) xeno.dismiss(now.a); now = null; }
  function walk(a, goal, top, dt) { to.copy(goal).sub(a.p).setY(0); const l = to.length() || 1; to.multiplyScalar(top / l); a.v.x += (to.x - a.v.x) * Math.min(1, dt * 6); a.v.z += (to.z - a.v.z) * Math.min(1, dt * 6); a.p.x += a.v.x * dt; a.p.z += a.v.z * dt; W.push(a.p, a.r, a.h); const f = W.floor(a.p.x, a.p.z, a.p.y + .6); a.p.y = a.p.y > f ? Math.max(f, a.p.y - dt * 8) : f; if (top) turn(a, a.v, dt); }
  function turn(a, d, dt) { const w = Math.atan2(d.x, d.z) - a.face; a.face += Math.atan2(Math.sin(w), Math.cos(w)) * Math.min(1, dt * 7); }
  panel.addEventListener('click', e => { const k = e.target.closest('[data-plea]')?.dataset.plea; if (k) choose(k === 'yes'); });
  return {
    get now() { return now; }, get asking() { return asking; }, get on() { return on; }, set on(v) { on = v; store.set('rivals', v); if (!v) gone(); }, set wait(v) { wait = danceWait = v; }, choose, gone, come(place, world) { W = world; return come(place); },
    dot: () => now?.a && now.st !== 'go' ? { p: now.a.p, col: '#ff7a3c' } : null,
    update(dt, { W: w, open, still, floor }) { // open: out in the city with nothing else going on. still: on the ground
      W = w;
      if (now?.floor) {
        if (now.floor !== floor || (now.t += dt) > STAY) gone();
        return;
      }
      if (!now && floor && on && still && (danceWait -= dt) <= 0) {
        danceWait = EVERY + Math.random() * MORE;
        if (Math.random() < likely(pit.rank.dance)) invite(floor);
        return;
      }
      if (!now) { if (on && open && still && (wait -= dt) <= 0) { wait = EVERY + Math.random() * MORE; if (Math.random() < likely(pit.rank.fight) && !come()) wait = 8; } return; }
      const o = now, a = o.a, d = Math.hypot(a.p.x - pl.p.x, a.p.z - pl.p.z), high = Math.abs(a.p.y - pl.p.y); o.t += dt; if (!open) { o.shut = (o.shut || 0) + dt; if (o.shut > .6) return gone(); } else o.shut = 0; if (d > 60 || high > 30) return gone();
      if (o.st === 'come') { walk(a, pl.p, d > 9 ? 5.2 : 3, dt); if (d < 3.6 && high < 1.5) { o.st = 'ask'; o.t = 0; a.show = 'call'; ask(true); } else if (o.t > 14) { o.st = 'go'; o.t = 0; } }
      else if (o.st === 'ask') { walk(a, pl.p, d > 5 ? 3 : 0, dt); a.v.multiplyScalar(d > 5 ? 1 : Math.exp(-dt * 8)); turn(a, q.copy(pl.p).sub(a.p), dt); if (d > 16 || high > 6 || o.t > STAY) { ask(false); o.st = 'go'; o.t = 0; a.show = null; hint(`\u201cThought so.\u201d ${a.name} turns away.`, 3); } }
      else { q.copy(a.p).sub(pl.p).setY(0); if (q.lengthSq() < .1) q.set(1, 0, 0); q.normalize().multiplyScalar(20).add(a.p); walk(a, q, 3.4, dt); if (o.t > 7 && d > 18 || o.t > 14) gone(); }
    },
    draw(dt, t, cam) { if (now?.a) { now.a.st = 'chase'; xeno.play(now.a, dt, t, cam); } }
  };
}
