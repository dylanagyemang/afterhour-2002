// Signs in a fight, where you are looking anyway: beside you when a blow has missed you, and over whoever is off balance, with a bar that runs
// out as they recover. Green: close enough to punch for a combo or kick for the great blow (js/counter.js). Amber: staggered, so step in or keep hitting.
import * as THREE from 'three';
import { clamp } from './core.js';

// Metres to somebody who staggers from which you can counter. A quick dodge takes you further off, so there it reaches further.
export const reach = a => a.dodged ? 10 : 4.6;
const MANY = 4, LEAST = .8, STAY = .95, v = new THREE.Vector3(); // signs at once, the shortest opening worth one (seconds), how long "Dodged" stays

export function createSigns({ pl, foes, live, soft, busy, near3, key, btn, phone }) {
  const box = document.getElementById('signs'), was = new WeakMap(), aim = document.getElementById('aim');
  const make = cls => { const el = document.createElement('div'), b = document.createElement('b'), s = document.createElement('span'), i = document.createElement('i'); el.className = cls; el.hidden = true; el.append(b, s, i); box.append(el); return { el, b, s, i, text: '', on: false }; };
  const over = Array.from({ length: MANY }, () => make('sign')), mine = make('sign dodge'); let wait = 0, note = '', t = 0, quiet = 0;
  const hide = o => { if (o.on) { o.on = false; o.el.hidden = true; } };
  function write(o, a, b, cls = '') { const s = a + '|' + b + '|' + cls; if (s !== o.text) { o.text = s; o.b.textContent = a; o.s.textContent = b; if (cls) o.el.className = 'sign ' + cls; } if (!o.on) { o.on = true; o.el.hidden = false; } }
  // Puts one at a point in the world. False if that is out of sight.
  function put(o, p, cam, dx, top) { v.copy(p).project(cam); if (v.z > 1 || Math.abs(v.x) > 1.02 || Math.abs(v.y) > 1.3) { hide(o); return false; } const W = innerWidth, H = innerHeight, half = 84; o.el.style.transform = `translate(${clamp((v.x + 1) / 2 * W + dx, half, W - half).toFixed(1)}px,${clamp((1 - v.y) / 2 * H, top, H - 120).toFixed(1)}px)`; return true; }
  return {
    get list() { return over.filter(o => o.on).map(o => o.text); }, get dodge() { return mine.on ? mine.text : ''; },
    // A blow will miss you in s seconds. text: what is left of your weaves.
    expect(s, text = '') { wait = Math.max(.01, s); note = text; },
    // It has missed. Said once, however many blows you dash through.
    dodged(text = '') { if (wait > 0 || quiet > 0) return; note = text; t = STAY; quiet = .5; },
    hit() { wait = t = 0; },
    clear() { wait = t = quiet = 0; for (const o of over) hide(o); hide(mine); aim.classList.remove('now'); },
    tick(dt) { quiet = Math.max(0, quiet - dt); if (wait > 0 && (wait -= dt) <= 0) { wait = 0; t = STAY; quiet = .4; } },
    // real: seconds since the last picture, however slow the world is
    draw(cam, show, real, at) {
      if (!show) { for (const o of over) hide(o); hide(mine); return; } cam.updateMatrixWorld(); const top = phone() ? 268 : 150;
      if ((t -= real) > 0) { v.copy(pl.p).y += 1; const d = v.distanceTo(cam.position), first = d < 1; if (first) v.set(0, -.25, -1).applyMatrix4(cam.matrixWorld); write(mine, 'Dodged', note); if (put(mine, v.clone(), cam, first ? 0 : -Math.min(170, 64 + innerHeight * .6 / d), top)) mine.el.style.opacity = Math.min(1, t * 4).toFixed(2); } else hide(mine);
      let now = false; const open = []; if (!busy()) for (const a of foes) { const s = live(a) && a.st !== 'fly' && a.st !== 'down' ? Math.max(a.stagger || 0, a.open || 0) : 0; if (!s) { was.delete(a); continue; } const o = was.get(a); if (!o || s > o.last + .05) was.set(a, { long: Math.max(s, o?.long || 0), last: s }); else o.last = s; if (was.get(a).long >= LEAST) open.push(a); }
      open.sort((a, b) => a.p.distanceTo(pl.p) - b.p.distanceTo(pl.p));
      over.forEach((o, n) => { const a = open[n]; if (!a) return hide(o); const great = a.stagger > 0 && a.st === 'hurt', near = a.p.distanceTo(pl.p) - a.r < reach(a), go = great && near, few = n ? ' few' : ''; // only the nearest gets words, or they would cover each other
        if (go && a === at) now = true;
        write(o, go ? 'Counter!' : 'Staggered', go ? near3('Punch: combo / Kick: big hit / Shock: blast', `${key('punch')} combo / ${key('kick')} big hit / ${key('shock')} blast`, `${btn('punch')} combo / ${btn('kick')} big hit${btn('shock') ? ` / ${btn('shock')} blast` : ''}`) : great ? 'Get close to counter' : near ? 'Hits hurt more' : 'Go for them', (go ? 'go' : 'open') + few + (soft() ? ' calm' : ''));
        o.i.style.transform = `scaleX(${clamp((great ? a.stagger : a.open) / was.get(a).long, 0, 1).toFixed(3)})`; v.copy(a.p).y += a.h * Math.max(1, a.d.size || 1) + .95; put(o, v.clone(), cam, 0, top); });
      aim.classList.toggle('now', now);
    }
  };
}
