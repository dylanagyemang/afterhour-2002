// Friends in the air. Once people like you, some of them come when you call in a fight: one, then two, then three, and when you are
// famous they come on their own as soon as you are in trouble. They circle whoever is after you and dive at them; now and then
// one of those goes for them instead. The ones you got out of trouble yourself come first. js/siege.js sends its own flyers through here.
import * as THREE from 'three';
import { clamp } from './core.js';

const V = THREE.Vector3, TAU = Math.PI * 2, STAY = [0, 28, 34, 42], COOL = 75, MOST = 8, SPARE = [['Wren', 0], ['Comet', 1], ['Jinx', 2], ['Halcyon', 3], ['Pip', 0]], NOT = { pit: 'Nobody can fly in here.', spar: 'Not while you train.', catch: 'Not against one of their own.' };
export const TEAM = f => f < 10 ? 0 : f < 30 ? 1 : f < 60 ? 2 : 3;
const names = l => l.length < 2 ? l[0] : l.slice(0, -1).join(', ') + ' and ' + l.at(-1);

export function createCrew(scene, pl, store, { hint, snd, xeno, fame, look, near3, how }) {
  const mates = [], due = [], green = new THREE.MeshBasicMaterial({ color: '#7fe8a8', depthTest: false, transparent: true }), tmp = new V(), to = new V(), goal = new V(); let W = null, cool = 0, fought = 0, saved = false, was = false;
  let friends = store.get('friends', []); if (!Array.isArray(friends)) friends = []; friends = friends.filter(f => f && typeof f.name === 'string' && Number.isInteger(f.look)).slice(0, 6);
  const why = () => xeno.mode !== 'fight' ? 'x' : NOT[xeno.kind] || (xeno.indoors ? 'Nobody can fly in here.' : ''), here = role => mates.filter(m => m.on && (!role || m.role === role)).length + due.filter(d => !role || d.role === role).length;

  /* ---- coming and going ---- */
  function arrive(o) { // out of the open sky, some way off
    const a = xeno.actor('outlaw', o.dress || look(o.look || 0)); Object.assign(a, { on: true, role: o.role, name: o.name, left: o.stay, mode: 'come', wt: .5 + Math.random(), w: Math.random() * TAU, turn: Math.random() < .5 ? -1 : 1, foe: null, hits: 0, safe: 0, late: 0, stuck: 0, think: 0 }); a.d = { ...a.d, hp: o.hp || 100 }; a.hp = a.d.hp; a.fill.material = green; scene.add(a.bar);
    for (let i = 0; i < 30; i++) { const w = Math.random() * TAU, R = 22 + Math.random() * 12; a.p.set(pl.p.x + Math.sin(w) * R, pl.p.y + 9 + Math.random() * 9, pl.p.z + Math.cos(w) * R); if (!W.solid(a.p.x, a.p.y, a.p.z) && W.ceil(a.p.x, a.p.z, a.p.y) > 1e8) break; if (i === 29) a.p.copy(pl.p).setY(pl.p.y + 14); }
    a.sting = n => { if (!a.on || a.safe > 0) return; a.hp -= n; a.pop = 1; a.safe = .45; a.st = 'hurt'; a.late = .35; if (a.hp > 0) return; a.hp = 0; leave(a); xeno.burst(tmp.copy(a.p).setY(a.p.y + 1), 14, '#7fe8a8', 5, 5); hint(`${a.name} has to pull out.`, 2.2); snd.whoosh?.(true); };
    mates.push(a); xeno.allies.push(a); snd.whoosh?.(true); return a;
  }
  function leave(a) { if (!a.on) return; a.held = false; a.on = false; a.mode = 'bye'; a.late = 0; a.wt = 3.2; a.st = 'chase'; a.move = ''; a.foe = null; const i = xeno.allies.indexOf(a); if (i >= 0) xeno.allies.splice(i, 1); for (const f of xeno.foes) if (f.prey === a) f.prey = null; }
  function drop(a) { leave(a); scene.remove(a.bar); xeno.dismiss(a); mates.splice(mates.indexOf(a), 1); }
  function send(list, gap = .5) { let n = 0; for (const o of list) if (here() < MOST) due.push({ stay: 1e9, role: 'crew', ...o, t: .3 + n++ * gap }); return n; }
  function gather(n) { const l = friends.map(f => ({ name: f.name, look: f.look })); for (const [name, k] of SPARE) if (!l.some(f => f.name === name)) l.push({ name, look: k }); return l.filter(f => !mates.some(m => m.on && m.name === f.name)).slice(0, n); }
  function come(own) { const f = fame(), n = Math.min(TEAM(f), MOST - here()), l = gather(n).map(o => ({ ...o, stay: STAY[TEAM(f)] })); if (!l.length) return false; cool = COOL; send(l); const s = names(l.map(o => o.name)); hint(own ? `${s} ${l.length > 1 ? 'have' : 'has'} seen you are in trouble!` : `${s} ${l.length > 1 ? 'are' : 'is'} on the way!`, 3); snd.notes?.([[1250, 2100, 0, .16], [1500, 2500, .22, .24]], 'sine', .1); return true; }

  /* ---- in the air ---- */
  function steer(a, at, top, dt, k = 3) {
    to.copy(at).sub(a.p); const l = to.length() || 1; to.multiplyScalar(Math.min(top, l * 2.6) / l); if (a.stuck > 0) { a.stuck -= dt; to.y = 13; to.x *= .3; to.z *= .3; } a.v.lerp(to, 1 - Math.exp(-dt * k)); const n = Math.ceil(a.v.length() * dt / .45) || 1; for (let i = 0; i < n; i++) { a.p.addScaledVector(a.v, dt / n); const x = a.p.x, z = a.p.z; W.push(a.p, a.r, a.h); if (Math.hypot(a.p.x - x, a.p.z - z) > .05) a.stuck = .5; }
    const f = W.floor(a.p.x, a.p.z, a.p.y + .5) + .35; if (a.p.y < f) { a.p.y = f; a.v.y = Math.max(0, a.v.y); }
  }
  const turn = (a, p, k) => { const w = Math.atan2(p.x - a.p.x, p.z - a.p.z); a.face += Math.atan2(Math.sin(w - a.face), Math.cos(w - a.face)) * Math.min(1, k); };
  function choose(a) { let o = null, s = 1e9; for (const f of xeno.foes) { if (!xeno.live(f) || f.hp <= 0) continue; let d = f.p.distanceTo(a.p) * .6 + f.p.distanceTo(pl.p) * .4 + Math.random() * 5; for (const b of mates) if (b !== a && b.on && b.foe === f) d += f.big ? 3 : 9; if (d < s) { s = d; o = f; } } return o; }
  function fly(a, dt) {
    if (a.held) { a.pop = Math.max(0, a.pop - dt * 6); return; } // js/aid.js has them
    a.pop = Math.max(0, a.pop - dt * 6); a.safe -= dt; if (a.st === 'hurt' && (a.late -= dt) <= 0) a.st = 'chase';
    if (a.mode === 'bye') { a.wt -= dt; steer(a, tmp.copy(a.p).add(goal.set(Math.sin(a.w) * 24, 15, Math.cos(a.w) * 24)), 21, dt, 1.6); turn(a, tmp, dt * 5); return; }
    if ((a.left -= dt) <= 0) return leave(a); if (a.p.distanceTo(pl.p) > 75) { a.p.copy(pl.p).add(tmp.set(Math.sin(a.w) * 7, 11, Math.cos(a.w) * 7)); a.v.set(0, 0, 0); a.mode = 'come'; }
    if ((a.think -= dt) <= 0 || a.foe && (!xeno.foes.includes(a.foe) || !xeno.live(a.foe))) { a.think = 2.5 + Math.random() * 2; if (a.mode !== 'dive') a.foe = choose(a); }
    a.w += dt * a.turn * 1.5; const f = a.foe; if (!f || a.mode === 'come' && a.p.distanceTo(pl.p) > 17) { a.move = ''; if (a.st === 'strike') a.st = 'chase'; if (a.mode === 'dive') a.mode = 'fight'; steer(a, goal.set(pl.p.x + Math.sin(a.w) * 5, pl.p.y + 3.2, pl.p.z + Math.cos(a.w) * 5), a.mode === 'come' ? 24 : 12, dt); return turn(a, a.mode === 'come' ? pl.p : tmp.copy(a.p).add(a.v), dt * 6); }
    if (a.mode === 'come') a.mode = 'fight';
    if (a.mode === 'dive') {
      a.late2 -= dt; tmp.copy(f.p).setY(f.p.y + Math.min(f.h * .4, 1.4)); steer(a, tmp, 1e9, dt, 9); a.v.clampLength(0, 21); turn(a, f.p, dt * 12); const d = Math.hypot(f.p.x - a.p.x, f.p.z - a.p.z);
      if (d < f.r + 1.3 && a.p.y - f.p.y < f.h + 1 && a.p.y - f.p.y > -1.6) { a.hits++; const strong = f.big || f.d.hard, n = (20 + Math.random() * 10) * (strong ? 1.5 : 1), end = a.hits % 3 === 0 && !f.big; tmp.lerpVectors(a.p, f.p, .6).setY(a.p.y + 1); xeno.burst(tmp, end ? 12 : 6, '#ffe9a0', end ? 8 : 5, 4); xeno.jab(f, n, a.p.clone(), end ? 'away' : ''); snd.hit?.(end ? .5 : .22); if (!f.prey && Math.random() < .45) { f.prey = a; f.lure = 3.5; } back(a); } else if (a.late2 <= 0) back(a);
    } else {
      if (a.st === 'hurt') { a.v.multiplyScalar(1 - Math.min(1, dt * 3)); steer(a, tmp.copy(a.p).setY(a.p.y + 1), 4, dt, 1); return; } const R = f.r + 5.5; steer(a, goal.set(f.p.x + Math.sin(a.w) * R, Math.max(f.p.y + 1.6 + Math.sin(a.w * 1.7) * 1.1, W.floor(f.p.x, f.p.z, f.p.y + 1) + 1.2), f.p.z + Math.cos(a.w) * R), 15, dt); turn(a, f.p, dt * 8);
      if ((a.wt -= dt) <= 0 && a.p.distanceTo(f.p) < 15) { a.mode = 'dive'; a.st = 'strike'; a.move = 'charge'; a.late2 = 1.2; }
    }
  }
  function back(a) { a.mode = 'fight'; a.st = 'chase'; a.move = ''; a.wt = .5 + Math.random() * .8; a.v.multiplyScalar(-.35).setY(6); if (Math.random() < .3) a.turn = -a.turn; }

  const api = {
    mates, send, get cool() { return cool; }, set cool(v) { cool = v; }, get friends() { return friends; }, here,
    get show() { return !why() && TEAM(fame()) > 0; }, get power() { return clamp(1 - cool / COOL, 0, 1); },
    // Somebody you helped will remember it.
    befriend(name, n) { friends = [{ name, look: n }, ...friends.filter(f => f.name !== name)].slice(0, 6); store.set('friends', friends); },
    call() {
      const no = why(); if (no) return no !== 'x' && hint(no, 2); if (!TEAM(fame())) return hint(`Nobody knows you well enough yet. Help flyers in trouble: at popularity 10 the first will come when you call. Yours is ${fame()}.`, 5);
      if (here('crew')) return hint('They are here already.', 1.8); if (cool > 0) return hint(`Your friends need ${Math.ceil(cool)} more seconds.`, 2); if (!come(false)) hint('The sky is full already.', 1.8);
    },
    release(role) { for (let i = due.length; i--;) if (!role || due[i].role === role) due.splice(i, 1); for (const m of [...mates]) if (!role || m.role === role) leave(m); },
    clear() { due.length = 0; while (mates.length) drop(mates[0]); },
    dots: () => mates.filter(m => m.on).map(m => ({ p: m.p, col: '#7fe8a8' })),
    // real: seconds for you, dt: for everybody else.
    update(real, dt, c) { // c: W, open: false when they cannot be where you are
      W = c.W; cool = Math.max(0, cool - real); const on = xeno.active; if (!c.open) { if (mates.length || due.length) api.clear(); return; }
      if (on && !was) { fought = 0; saved = false; } was = on; if (!on) { due.length = 0; for (const m of [...mates]) leave(m); }
      else {
        fought += real; for (let i = due.length; i--;) if ((due[i].t -= real) <= 0) arrive(due.splice(i, 1)[0]);
        for (const f of xeno.foes) if (f.lure > 0 && (f.lure -= dt) <= 0 && xeno.allies.includes(f.prey)) f.prey = null; // they never forget you for long
        if (!saved && !why() && fame() >= 60 && cool <= 0 && xeno.me.hp < 35 && !here('crew')) saved = come(true); if (fought > 10 && fought < 90 && api.show && cool <= 0 && !here('crew') && !store.get('crewTip', false)) { store.set('crewTip', true); hint(near3('You have friends now. Tap Crew and they come to help.', `You have friends now. Press ${how()} and they come to help.`, `You have friends now. ${how()} and they come to help.`), 5); }
      }
      for (const m of [...mates]) { fly(m, dt); if (!m.on && m.wt <= 0) drop(m); }
    },
    draw(dt, t, cam) { for (const a of mates) { xeno.play(a, dt, t, cam); a.bar.visible = a.on && a.hp > 0 && a.hp < a.d.hp; } }
  };
  return api;
}
