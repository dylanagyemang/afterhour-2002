// Flyers in trouble. Now and then somebody comes past with the police or a few monsters after them. You can fight whoever is
// chasing them, or, if it is the police, help to bring them down for credits. Or let them all fly by. What you do is remembered
// as your popularity, which other parts of the game can read (fame).
import * as THREE from 'three';
import { Beams, clamp, rng } from './core.js';
import { dressed, figure } from './people.js';
import { FAME, OPENS, renown } from './pit.js';

const V = THREE.Vector3, NAMES = ['Wren', 'Comet', 'Jinx', 'Halcyon', 'Pip', 'Vesper', 'Dash', 'Oriole'], THANKS = ['I owe you one!', 'You came out of nowhere. Thank you!', 'Drinks are on me at SUMP!', 'Wait till I tell everybody who saved me!'];

export function createTrouble(scene, pl, store, { hint, snd, xeno, pay, near3, ready, use, no, police, befriend = () => { } }) {
  const panel = document.getElementById('plea'), beam = new Beams(1), amber = new THREE.Color('#ffc24a'), UP = new V(0, 1, 0), tmp = new V(), to = new V(), looks = []; let now = null, wait = 75 + Math.random() * 60, asking = false, W = null, fame = clamp(Math.round(+store.get('fame', 0)) || 0, -50, 100), on = store.get('trouble', true), lost = 0;
  beam.mesh.visible = false; scene.add(beam.mesh);
  const look = n => looks[n] ||= (() => { const d = dressed('street', rng(n * 91 + 17)); return figure({ ...d, visor: true, ink: { ...d.ink, glass: ['#ffd21a', '#7fe8ff', '#ff8ad0', '#c9f02e'][n % 4] } }); })();
  function famed(n) { const was = FAME(fame), top = renown(store, fame); fame = clamp(fame + n, -50, 100); store.set('fame', fame); const is = FAME(fame), now = renown(store, fame), got = Object.values(OPENS).filter(q => q[0] > top && q[0] <= now).map(q => q[1]); return ` Popularity ${n > 0 ? '+' : ''}${n}${is !== was ? `: you are ${is.toLowerCase()} now` : ''}.${got.length ? ` New in the Pit: ${got.join(' and ')}.` : ''}`; }
  // Open air some way off, with room to go round in circles.
  function spot() {
    for (let i = 0; i < 40; i++) { const a = Math.random() * 6.283, d = 36 + Math.random() * 26, x = clamp(pl.p.x + Math.sin(a) * d, -370, 370), z = clamp(pl.p.z + Math.cos(a) * d, -285, 285), f = W.floor(x, z, pl.p.y + 3), y = Math.max(f + 8, pl.p.y + 2 + Math.random() * 7); if (W.ceil(x, z, y) < 1e8) continue; let ok = true; for (let k = 0; k < 8 && ok; k++) for (const r of [5, 10]) if (W.solid(x + Math.sin(k * .785) * r, y, z + Math.cos(k * .785) * r)) ok = false; if (ok) return new V(x, y, z); }
    return null;
  }
  function begin(what, era) { // 'police' or 'monsters'
    const at = spot(); if (!at) return false; const n = Math.random() * 4 | 0, f = xeno.actor('outlaw', look(n)), kinds = what === 'police' ? ['rifle', 'shield', ...(fame > 25 ? ['rifle'] : [])] : era === 1 || fame > 25 ? ['ray', 'drifter', 'drifter'] : ['drifter', 'ray'];
    now = { n, what, f, at, w: Math.random() * 6, t: 0, name: NAMES[Math.random() * NAMES.length | 0], mode: 'chase', asked: false, jab: 1.5, bye: 0, climb: 0 }; f.hp = 100; f.p.copy(at).setX(at.x + 10); now.gang = kinds.map((k, i) => { const a = xeno.actor(k); a.p.copy(f.p).add(tmp.set(-4 - i * 2.4, 1 + i, i * 2 - 2)); return a; });
    hint(what === 'police' ? `${now.name} flies past with the police close behind.` : `Somebody is shouting. ${now.name} has monsters on their tail.`, 5); what === 'police' ? snd.siren?.() : snd.shriek?.(); return true;
  }
  function gone() { if (!now) return; for (const a of [now.f, ...now.gang]) if (a) xeno.dismiss(a); now = null; ask(false); beam.mesh.visible = false; wait = 110 + Math.random() * 110; }
  function ask(v) {
    asking = v; panel.hidden = !v; if (!v) return; now.asked = true; const cop = now.what === 'police', [a, b] = panel.querySelectorAll('button'); panel.querySelector('b').textContent = cop ? `The police are after ${now.name}` : `${now.name} needs help`; panel.querySelector('p').textContent = cop ? 'Whose side are you on?' : `${now.gang.length} monsters are on their tail.`;
    a.innerHTML = `<kbd>${use()}</kbd>Help ${now.name}`; b.innerHTML = `<kbd>${no()}</kbd>${cop ? 'Help the police, 60 credits' : 'Stay out of it'}`; snd.chime();
  }
  function choose(yes) {
    if (!asking || !now) return; const o = now; ask(false); if (!yes && o.what !== 'police') { o.mode = 'chase'; o.t = Math.max(o.t, 32); return hint('You let them sort it out.', 2); } ready();
    if (yes) {
      o.mode = 'aid'; o.f.hp = 100; o.gang.forEach((a, i) => { a.prey = i || Math.random() < .5 ? o.f : null; }); const more = fame > 40 ? o.what === 'police' ? [{ rifle: 1, shield: 1 }] : [{ drifter: 2 }] : [];
      xeno.launch('aid', 2, { sky: true, mute: true, blue: o.what === 'police', start: o.gang, waves: [{}, ...more], wages: [20, 20], preys: [o.f], label: () => `${o.name} ${Math.max(0, Math.round(o.f.hp))}%`, wound(q, n) { if (q.hp <= 0) return; q.hp -= n * .55; q.pop = 1; if (q.hp <= 0) xeno.stop(o.what === 'police' ? `They have got ${o.name}.` : `${o.name} goes down.`); } });
      hint(`Keep them off ${o.name}. Hit one and it comes for you instead.`, 4.5);
    } else {
      o.mode = 'catch'; o.f.d = { ...o.f.d, hp: 260 }; o.f.hp = 260; xeno.launch('catch', 2, { sky: true, mute: true, blue: true, start: [o.f], waves: [{}], wages: [60], label: () => `Catch ${o.name}` }); hint(`Bring ${o.name} down. The officers are with you.`, 4.5);
    }
  }
  // From the fight: how it went.
  function ended(how, kind) {
    const o = now; if (!o) return; if (kind === 'aid') o.gang = []; if (how === 'won') { if (kind === 'aid') { const pays = xeno.earned; befriend(o.name, o.n); hint(`\u201c${THANKS[Math.random() * THANKS.length | 0]}\u201d ${pays} credits.${famed(o.what === 'police' ? 10 : 8)}`, 6); snd.cheer?.(.4); } else hint(`${o.name} is led away. 60 credits.${famed(-12)}`, 6); }
    else if (kind === 'aid' && o.f.hp <= 0) hint(`${o.what === 'police' ? `They have got ${o.name}` : `${o.name} goes down`}. At least you tried.${famed(1)}`, 5); else if (how === 'down') hint(kind === 'aid' ? 'They were too much for you.' : `${o.name} knocks you down and gets away.`, 4);
    o.mode = 'bye'; o.bye = 4; if (kind === 'catch') { xeno.dismiss(o.f); o.f = null; } if (o.f && o.f.hp <= 0) { xeno.dismiss(o.f); o.f = null; } if (!o.f && !o.gang.length) { o.gang = []; done(); } wait = 120 + Math.random() * 120;
  }
  function done() { const w = wait; const o = now; now = null; for (const a of [o.f, ...o.gang]) if (a) xeno.dismiss(a); beam.mesh.visible = false; wait = Math.max(w, 100); }
  function steer(a, goal, top, dt, k = 2.6) { to.copy(goal).sub(a.p); const l = to.length() || 1; to.multiplyScalar(Math.min(top, l * 2.2) / l); a.v.lerp(to, 1 - Math.exp(-dt * k)); a.p.addScaledVector(a.v, dt); W.push(a.p, a.r, a.h); const f = W.floor(a.p.x, a.p.z, a.p.y + .5) + .4; if (a.p.y < f) a.p.y = f; if (Math.hypot(a.v.x, a.v.z) > .6) { const w = Math.atan2(a.v.x, a.v.z); a.face += Math.atan2(Math.sin(w - a.face), Math.cos(w - a.face)) * Math.min(1, dt * 6); } }
  const circle = (o, dt, R = 12, speed = 13) => { o.w += dt * speed / R; return tmp.set(o.at.x + Math.sin(o.w) * R, o.at.y + Math.sin(o.w * 1.7) * 2.5, o.at.z + Math.cos(o.w) * R); };
  const api = {
    look, get now() { return now; }, get asking() { return asking; }, get fame() { return fame; }, set fame(v) { fame = v; renown(store, v); }, get on() { return on; }, set on(v) { on = v; store.set('trouble', v); if (!v && now && !xeno.active) gone(); }, begin(w, era, world) { W = world; return begin(w, era); }, choose, ended, famed, gone, set wait(v) { wait = v; },
    // People you hide from ask for less if they like you, and for more if they do not.
    fair: () => 1 - fame / 200,
    dots: () => !now?.f || now.mode === 'bye' ? [] : [{ p: now.f.p, col: '#ffc24a' }, ...(xeno.active ? [] : now.gang.map(a => ({ p: a.p, col: now.what === 'police' ? '#2a6aff' : '#ff8a3c' })))],
    goal: () => now?.f && now.mode !== 'bye' ? { p: now.f.p, name: now.mode === 'catch' ? 'CATCH' : 'HELP' } : null,
    update(dt, c) { // c: W, era, open (out in the city with nothing else going on)
      W = c.W; const fight = xeno.active; if (!now) { if (on && c.open && !fight && (wait -= dt) <= 0) { if (!begin(c.era === 1 || !police() || Math.random() < .3 ? 'monsters' : 'police', c.era)) wait = 8; } return; }
      const o = now; if (c.era === null || o.mode !== 'aid' && o.mode !== 'catch' && !c.open && (lost += dt) > 4) { lost = 0; return gone(); } if (c.open) lost = 0; o.t += dt;
      if (o.mode === 'chase') {
        const d = o.f.p.distanceTo(pl.p); tmp.copy(pl.p).sub(o.at); const l = Math.hypot(tmp.x, tmp.z); if (l > 24 && o.t < 32) { to.copy(o.at); o.at.x += tmp.x / l * 5 * dt; o.at.z += tmp.z / l * 5 * dt; if ((o.climb -= dt) <= 0) o.at.y += clamp(pl.p.y + 4 - o.at.y, -3, 3) * dt; if (W.solid(o.at.x, o.at.y, o.at.z)) { o.at.copy(to); o.at.y += 9 * dt; o.climb = 2; } }
        steer(o.f, o.t > 34 ? tmp.copy(o.f.p).add(to.set(Math.sin(o.w) * 20, 14, Math.cos(o.w) * 20)) : circle(o, dt), 15, dt); o.gang.forEach((a, i) => { tmp.copy(o.f.p).addScaledVector(o.f.v, -.3 - i * .18).add(to.set(Math.sin(o.t * 1.3 + i * 2) * 2, .8 + i * .7, Math.cos(o.t * 1.1 + i * 2) * 2)); steer(a, tmp, 16, dt, 2.2); });
        if (!o.asked && d < 40 && o.t < 32) ask(true); else if (asking && d > 62) { ask(false); o.asked = false; } if (o.t > 33 && asking) ask(false); if (o.t > 40) return gone();
      } else if (o.mode === 'aid') { // stays close to you while you fight
        o.at.lerp(tmp.copy(pl.p).setY(Math.max(pl.p.y + 2, W.floor(pl.p.x, pl.p.z, pl.p.y + 1) + 4)), 1 - Math.exp(-dt * .5)); steer(o.f, circle(o, dt, 9, 9), 13, dt); xeno.base.copy(o.f.p); o.f.pop = Math.max(0, o.f.pop - dt * 6);
      } else if (o.mode === 'catch') {
        if (xeno.foes.includes(o.f)) xeno.base.copy(o.f.p); o.gang.forEach((a, i) => { tmp.set(o.f.p.x + Math.sin(o.t * .8 + i * 3) * 8, o.f.p.y + 2 + i, o.f.p.z + Math.cos(o.t * .8 + i * 3) * 8); steer(a, tmp, 16, dt); a.face = Math.atan2(o.f.p.x - a.p.x, o.f.p.z - a.p.z); }); if ((o.jab -= dt) <= 0 && o.gang.length) { o.jab = 2.6; const a = o.gang[Math.random() * o.gang.length | 0]; if (a.p.distanceTo(o.f.p) < 16 && o.f.hp > 30) { xeno.jab(o.f, 7, a.p.clone()); snd.noise?.('bandpass', 2600, 500, .09, .14, 2); } }
      } else { if ((o.bye -= dt) <= 0) return done(); for (const a of [o.f, ...o.gang]) if (a) steer(a, tmp.copy(a.p).add(to.set(Math.sin(o.w) * 30, 16, Math.cos(o.w) * 30)), 22, dt, 1.4); }
    },
    draw(dt, t, cam) {
      if (!now) return; const o = now; for (const a of o.mode === 'aid' ? [o.f] : [o.f, ...o.gang]) if (a && !xeno.foes.includes(a)) { a.st = 'chase'; xeno.play(a, dt, t, cam); }
      const f = o.f, show = f && o.mode !== 'bye'; beam.mesh.visible = !!show; if (show) { beam.set(0, tmp.copy(f.p).setY(f.p.y + 2.6), UP, 40, .3, 1.1, amber, 1.1); beam.done(); }
    }
  };
  panel.addEventListener('click', e => { const k = e.target.closest('[data-plea]')?.dataset.plea; if (k) choose(k === 'yes'); });
  return api;
}
