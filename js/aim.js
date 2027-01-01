// Who you are fighting: one of them is always the target. Brackets mark it, the camera turns to it, and what you throw goes there.
// The target changes when it falls, when you hit somebody else, or when you ask for it. Look well away by hand and the camera lets go until
// you strike again, so running is still possible.
import * as THREE from 'three';
import { clamp } from './core.js';

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), TAU = Math.PI * 2, v = new THREE.Vector3();
export const NAMES = { rifle: 'SWAT rifle', shield: 'SWAT shield', captain: 'SWAT captain', soldier: 'Super soldier', outlaw: 'Raider', ray: 'Sky ray' };

export function createAim(pl, foes, { live, sees, soft, store, aloft, snd }) {
  const el = document.getElementById('aim'), word = el.querySelector('b'), far = el.querySelector('span'), turned = { yaw: 0, pitch: 0 };
  let at = null, picked = false, loose = false, follow = store.get('lockOn', true), rest = 0, push = 0, pause = 0, age = 9, think = 0, blind = 0, armed = true, eat = 0, said = '', seen = null, wide = 0, tall = 0, kept = null, was = null, chosen = 0; // chosen: for how long a pick with the wheel or a key cannot be undone by a small move of the mouse. kept: they charge a blast, so the target stays on them. was: who it was before
  const reach = () => aloft() ? 75 : 42, dist = a => a.p.distanceTo(pl.p) - a.r, bearing = a => Math.atan2(pl.p.x - a.p.x, pl.p.z - a.p.z), off = a => Math.abs(wrap(bearing(a) - pl.yaw));
  const fine = a => foes.includes(a) && live(a) && dist(a) < reach();
  function best() { let o = null, s = 1e9; for (const a of foes) { if (!fine(a)) continue; const w = dist(a) + off(a) * (follow ? 1.6 : 6) + (sees(a) ? 0 : 14); if (w < s) { s = w; o = a; } } return o; }
  function set(a, by) { if (kept && a !== kept) kept = was = null; if (by) { picked = true; loose = false; rest = 0; } else if (a !== at) picked = false; if (a === at && !by) return; if (a !== at || by) age = 0; at = a; blind = 0; if (a && by) snd.tick?.(true); }
  const api = {
    get at() { return at; }, get picked() { return picked; }, get loose() { return loose; }, turned,
    get follow() { return follow; }, set follow(on) { follow = on; store.set('lockOn', on); loose = false; rest = 0; },
    // Whether what you do goes to the target no matter where the view points.
    get sure() { return !!at && (at === kept || follow && !loose); },
    // Whoever charges a blast is the target until it is over, also with following switched off, and the view turns to them at once.
    keep(a) { const o = at && at !== a && fine(at) ? [at, picked] : null; set(a, true); kept = a; was = o; loose = false; rest = pause = push = 0; }, get kept() { return kept; },
    // It is over. back: you had no part in it, so on with whoever it was before.
    free(back) { const a = kept, o = was; kept = was = null; if (back && a && at === a && o && fine(o[0])) set(...o); },
    clear() { at = kept = was = null; picked = loose = false; rest = push = pause = blind = think = 0; age = 9; el.hidden = true; },
    set, wait(s) { pause = Math.max(pause, s); }, tight() { loose = false; rest = 0; }, let() { if (at !== kept) loose = true; }, // let: the view stays where it is until you strike, or turn to them yourself
    hit(a) { if (!picked && fine(a)) set(a); },
    // The next one: 1 to the right of the target, -1 to the left. near: only if it is on that side, not all the way round.
    next(way = 1, near = false) {
      const from = at ? bearing(at) : pl.yaw; let o = null, s = near ? 1.9 : 9;
      for (const a of foes) { if (a === at || !fine(a)) continue; const w = ((from - bearing(a)) * way % TAU + TAU) % TAU; if (w < s) { s = w; o = a; } }
      if (o) set(o, true); else if (at && !near) set(at, true); if (o) { chosen = .8; rest = pause = push = 0; } return !!o;
    },
    // Turned by hand: a nudge is nothing, a real turn leaves the view to you for a moment. Turn to somebody else and they become the target.
    looked(dx, dy) {
      push += Math.abs(dx) + Math.abs(dy); if (push < 40 || !at) return; if (at === kept || chosen > 0) { if (age > .6) rest = .4; return; } rest = .7; const o = off(at); if (o > .9) loose = true;
      if (o > .4) for (const a of foes) if (a !== at && fine(a) && off(a) < .16 && sees(a)) { set(a, true); rest = .4; break; }
    },
    // A quick flick of the right stick changes the target. True while the stick should not turn the view as well.
    flick(x, dt) { if (Math.abs(x) < .3) { armed = true; eat = 0; return false; } eat -= dt; if (armed && Math.abs(x) > .8) { armed = false; if (follow && !loose && api.next(Math.sign(x), true)) eat = .3; } return eat > 0; },
    // A tap on one of them on a touch screen.
    tap(x, y) { if (!seen) return false; let o = null, s = 80; for (const a of foes) { if (!fine(a)) continue; v.copy(a.p).y += a.h * .5; v.project(seen); if (v.z > 1) continue; const d = Math.hypot((v.x + 1) / 2 * innerWidth - x, (1 - v.y) / 2 * innerHeight - y); if (d < s) { s = d; o = a; } } if (o) set(o, true); return !!o; },
    update(dt, first) { // first: through your own eyes, where you see nothing of whoever is beside you. So it turns quicker, and looks at the chest and the head
      age += dt; chosen = Math.max(0, chosen - dt); push *= Math.exp(-dt * 4); rest = Math.max(0, rest - dt); pause = Math.max(0, pause - dt);
      if (kept && (!kept.beam || at !== kept)) kept = was = null; if (at && !fine(at)) { at = null; picked = false; think = 0; }
      if ((think -= dt) <= 0) { think = .2; if (at) blind = sees(at) ? 0 : blind + .2; if (!at) { const b = best(); if (b) set(b); } else if (!picked) { const b = best(); if (b && b !== at && (!follow || dist(at) > 9 && dist(b) < 4.5 || blind > 1.4 && sees(b))) set(b); } }
      if (!at || !follow && !(at === kept && age < .6)) return; const e = wrap(bearing(at) - pl.yaw); if (loose && Math.abs(e) < .6 && rest <= 0) loose = false; if (loose || rest > 0 || pause > 0) return;
      const l = Math.hypot(at.p.x - pl.p.x, at.p.z - pl.p.z), up = at.p.y + at.h * (first ? .68 : .5) - pl.p.y - (first ? 1.5 : 1.25), quick = (first || at === kept) && !soft(), k = (1 - Math.exp(-dt * (quick ? 13 : soft() ? 3.2 : 6.5))) * clamp(l / (first ? .8 : 1.3), 0, 1), most = dt * (quick ? 12 : soft() ? 2.6 : 7);
      const y = clamp((e - clamp(e, -.05, .05)) * k, -most, most), p = clamp((clamp(Math.atan2(up, Math.max(l, first ? 1.6 : 3)) - (pl.fly || first ? 0 : .07), -.95, .8) - pl.pitch) * k, -most, most); pl.yaw += y; pl.pitch += p; turned.yaw += y; turned.pitch += p;
    },
    // The brackets, or an arrow at the edge if the target is out of sight.
    draw(cam, show) {
      seen = cam; if (!show || !at || !live(at)) { if (!el.hidden) el.hidden = true; return; } cam.updateMatrixWorld(); el.hidden = false;
      v.copy(at.p).y += at.h * .52; const d = v.distanceTo(cam.position); v.project(cam); const W = innerWidth, H = innerHeight, back = v.z > 1, x = back ? -v.x : v.x, y = back ? -v.y : v.y, out = back || Math.abs(x) > .97 || Math.abs(y) > .97; el.classList.toggle('out', out); el.classList.toggle('beam', at === kept);
      if (out) { const a = Math.atan2(y * H, x * W), r = Math.min(W, H) * .36, Y = Math.max(H / 2 - Math.sin(a) * r, 240); el.style.transform = `translate(${(W / 2 + Math.cos(a) * r).toFixed(1)}px,${Y.toFixed(1)}px) rotate(${(-a).toFixed(3)}rad)`; }
      else { const f = H / 2 / Math.tan(cam.fov * Math.PI / 360) / Math.max(d, 1), w = Math.round(clamp((at.r * 2 + .7) * f, 40, W * .7)), h = Math.round(clamp((at.h + .5) * f, 44, H * .75)); if (Math.abs(w - wide) > 1 || Math.abs(h - tall) > 1) { wide = w; tall = h; el.style.setProperty('--w', w + 'px'); el.style.setProperty('--h', h + 'px'); } const u = clamp(1 - age / .22, 0, 1); el.style.transform = `translate(${((x + 1) / 2 * W).toFixed(1)}px,${((1 - y) / 2 * H).toFixed(1)}px) scale(${(1 + u * u * .8).toFixed(3)})`; }
      const name = at.name || at.who?.name || NAMES[at.kind] || at.kind[0].toUpperCase() + at.kind.slice(1), m = at === kept ? 'Charging a blast' : out || d > 12 ? Math.round(dist(at)) + ' m' : '', s = name + m; if (s !== said) { said = s; word.textContent = name; far.textContent = m; }
    }
  };
  return api;
}
