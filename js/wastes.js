// Staying alive in 2602. The sun burns by day, and at night there is poison in the rain and the fog, so you go from shade to shade
// and roof to roof. What hatched under the crust finds you sooner or later wherever you are above ground, in the air too.
// Down in the Warren and the tunnels the people who are left will ask you along: they empty the old mall, and you keep them alive.
import { gear } from './shop.js';
import * as THREE from 'three';
import { G, GB, MALL, clamp, mat } from './core.js';
import { Jet, stride } from './jets.js';
import { dressed, figure } from './people.js';
import { sees, words } from './loot.js';

const V = THREE.Vector3, TAU = Math.PI * 2, CRATES = 9, LOOT = 9, HANDS = 3, TOUGH = 60;
// How fast each sky eats at you: health a second in the open. Shade stops the sun, a roof stops the rest.
// The fog is heavy and lies in the streets: it is at its worst at your knees and gone above the lamps, so you can also climb or fly out of it.
const FOG = [5, 17], HARM = [{ name: 'Toxic fog', rate: .8, away: 'Get up out of it', low: true }, { name: 'Poison rain', rate: .85, away: 'Get under a roof' }, { name: 'Sun radiation', rate: .55, away: 'Find shade', sun: true }, { name: 'Sun radiation', rate: .85, away: 'Find shade', sun: true }];
// Attacks grow with every one you beat, up to the last and then round again from the middle.
const GROUND = [[{ skitter: 2 }], [{ skitter: 2, mite: 2 }], [{ blade: 2 }], [{ skitter: 2, spitter: 1 }], [{ skitter: 3, drifter: 1 }], [{ gunner: 1, blade: 2 }], [{ brood: 1, skitter: 1 }], [{ skitter: 2, warden: 1 }], [{ ram: 1, skitter: 2 }], [{ turret: 2, gunner: 1 }], [{ stalker: 2 }], [{ skitter: 3 }, { spitter: 2, drifter: 1 }], [{ warden: 1, brood: 1, skitter: 1 }], [{ hulk: 1, blade: 2, hornet: 1 }], [{ stalker: 1, ram: 2 }], [{ skitter: 3 }, { elder: 1, skitter: 2 }], [{ brood: 2 }, { colossus: 1, mite: 3 }]];
const AIR = [[{ drifter: 2 }], [{ hornet: 2 }], [{ drifter: 3 }], [{ drifter: 2, ray: 1 }], [{ drifter: 2 }, { ray: 2 }], [{ ray: 3 }], [{ hornet: 3 }, { hornet: 2, ray: 1 }], [{ drifter: 3 }, { drifter: 2, ray: 2 }]];
const RAIDS = [{ skitter: 2 }, { skitter: 3 }, { skitter: 2, spitter: 1 }, { blade: 2, skitter: 1 }, { skitter: 2, brood: 1 }, { stalker: 1, skitter: 2 }, { ram: 1, skitter: 3 }, { skitter: 3, warden: 1 }], WORTH = { blade: 7, gunner: 8, hulk: 14, hornet: 6, turret: 6, cannon: 8, mite: 1, skitter: 4, drifter: 5, spitter: 6, ray: 7, stalker: 8, brood: 9, warden: 10, ram: 12, elder: 25, colossus: 45 };
const worth = w => Object.entries(w).reduce((n, [k, c]) => n + WORTH[k] * c, 0), TALK = ['There\u2019s still food in the mall. We\u2019ll haul it. You cover us?', 'Nine crates and we eat for a month. Will you watch our backs?', 'We go in, we load up, we get out. Keep those things off us.'];

export function createWastes(scene, world, pl, store, { hint, snd, xeno, pay, purse, near3, collapse, ready }) {
  const box = document.getElementById('vital'), bar = box.querySelector('i'), text = box.querySelector('span'), me = xeno.me, tmp = new V(), sun = new V(), skin = mat({ side: THREE.DoubleSide, uniforms: { uEra: { value: 0 } } }), save = store.get('scavengers', { runs: 0, crates: 0 });
  let on = store.get('hazards', true), wait = 30, omen = 0, plan = null, beaten = 0, look = 0, state = { out: false, safe: true, h: null }, harm = 0, told = {}, here = false, wrote = 0, tickT = 0, quiet = 0;
  const once = (k, s, d) => { if (told[k]) return; told[k] = true; hint(s, d); };

  /* ---- the weather ---- */
  // Is there anything between you and it? The sun is blocked by whatever stands that way, the rest by a roof.
  function cover(W, p, h) { if (W.ceil(p.x, p.z, p.y + 1.6) < p.y + 60) return true; if (!h.sun) return false; sun.copy(G.uSunDir.value); if (sun.y < .02) return true; for (let d = 1.5; d < 110; d += d < 20 ? 1.2 : 2.4) if (W.solid(p.x + sun.x * d, p.y + 1.4 + sun.y * d, p.z + sun.z * d)) return true; return false; }
  // How much of it reaches a place, 0 to 1.
  function reach(W, p, h) { const k = h.low ? 1 - clamp((p.y - FOG[0]) / (FOG[1] - FOG[0]), 0, 1) : 1; return k <= 0 || cover(W, p, h) ? 0 : k; }
  function weather(dt, c) {
    if ((look -= dt) <= 0) { look = .2; const h = HARM[c.sky]; const k = c.out ? reach(c.W, pl.p, h) : 0; state = { out: c.out, h, k, safe: k < .05 }; }
    const burn = state.out && !state.safe, fight = xeno.active; harm += ((burn ? state.k : 0) - harm) * Math.min(1, dt * 1.6);
    if (burn) { me.hp = Math.max(fight ? 1 : 0, me.hp - state.h.rate * state.k * dt * (fight ? .5 : 1)); if (state.h.sun && (tickT -= dt) <= 0) { tickT = .25 + Math.random() * 1.1; snd.geiger?.(); } once('out' + state.h.name, state.h.low ? 'Toxic fog lies in the streets. It is thick by the ground and gone higher up: climb or fly out of it, or get under a roof.' : state.h.sun ? 'The sun burns through what is left of the sky. Stay in the shade of the towers.' : 'There is poison in the air tonight. A roof over your head keeps it off.', 6); if (me.hp < 30) once('low', `${state.h.away}, quickly! The Warren, the mall and the tunnels are safe.`, 5); if (me.hp > 45) told.low = false; }
    else if (!fight && me.hp < 100) me.hp = Math.min(100, me.hp + dt * gear.vita * (state.out ? .8 : 2));
    if (me.hp <= 0) { me.hp = 45; fell(); }
  }
  function fell() { const fee = Math.min(purse(), 15); if (fee) pay(-fee); wait = 40; quiet = 9; collapse(`You passed out. Scavengers carried you into the Warren${fee ? ` and kept ${fee} credits for the trouble` : ''}.`); me.hp = 55; }

  /* ---- they come for you ---- */
  function flat(W, p, f) { let n = 0; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, x = p.x + Math.sin(a) * 9, z = p.z + Math.cos(a) * 9; if (Math.abs(W.floor(x, z, f + 1.5) - f) < 1.5 && !W.solid(x, f + 1.2, z)) n++; } return n > 3; }
  function prowl(dt, c) {
    if (!c.open) { omen = 0; return; }
    if (omen > 0) { if ((omen -= dt) <= 0) { const f = c.W.floor(pl.p.x, pl.p.z, pl.p.y + .5), low = pl.p.y - f < 6 && flat(c.W, pl.p, f), list = low ? GROUND : AIR, n = beaten < list.length ? beaten : list.length - 3 + beaten % 3, waves = list[n]; ready(); xeno.launch('ambush', 2, { waves, wages: waves.map(worth) }); } return; }
    if ((wait -= dt) <= 0) { omen = 1.6; hint(pl.fly ? 'Something is following you.' : 'Something is moving close by.', 2.2); snd.shriek?.(); }
  }

  /* ---- the people who ask you along ---- */
  const askers = [{ below: false, at: [-318, .15, 136], jet: null, p: null }, { below: true, at: [4, -23.8, 27], jet: null, p: null }];
  const sign = words('SCAVENGERS', '#9dffb8', 2.6, .42, 58, 10); sign.visible = false;
  function room(W, x, y, z) { for (let d = 0; d < 9; d += .8) for (let k = 0; k < (d ? 10 : 1); k++) { const a = k / 10 * TAU, X = x + Math.sin(a) * d, Z = z + Math.cos(a) * d, f = W.floor(X, Z, y + .6); if (Math.abs(f - y) < .5 && [[0, 0], [.7, 0], [-.7, 0], [0, .7], [0, -.7]].every(([u, v]) => !W.solid(X + u, f + .9, Z + v))) return new V(X, f, Z); } return new V(x, y, z); }
  const clothes = r => { const w = dressed('street', r); return figure({ ...w, pack: true, ink: { ...w.ink, top: ['#7a6a4a', '#55624a', '#6b4f3e'][Math.random() * 3 | 0], bot: '#3a3a34', trim: '#d9a13a' } }); };

  /* ---- the mission ---- */
  const crew = [], crates = [], kit = (() => { const g = new GB(), w = [.42, .5, .33], d = [.16, .19, .15]; g.box(0, 0, 0, 1.25, .62, .8, w).box(0, .2, 0, 1.29, .07, .84, d); for (const s of [-1, 1]) g.box(s * .5, 0, 0, .07, .66, .84, d).box(s * .66, .32, 0, .05, .06, .3, d); const l = new GB(); l.box(0, 0, 0, 1.3, .12, .86, w).box(0, .12, 0, .5, .015, .3, [.95, .93, .86], .3); const f = new GB(); for (let i = 0; i < 7; i++) f.cyl(-.42 + (i % 4) * .28, .3, .66, i > 3 ? .18 : -.16, .11, .11, 10, [[.8, .2, .12], [.9, .72, .2], [.3, .55, .7]][i % 3]); return { base: g.geo(), lid: l.geo(), food: f.geo() }; })();
  const flatBar = c => new THREE.MeshBasicMaterial({ color: c, depthTest: false, transparent: true }), plane = new THREE.PlaneGeometry(1, 1), dark = flatBar('#0c1a12'), green = flatBar('#7fe8a8'), gold = flatBar('#ffd36a');
  const meter = m => { const g = new THREE.Group(), a = new THREE.Mesh(plane, dark), b = new THREE.Mesh(plane, m); a.scale.set(1.06, .15, 1); a.renderOrder = 8; b.renderOrder = 9; g.add(a, b); g.fill = b; g.visible = false; scene.add(g); return g; }, setBar = (g, u, x, y, z, cam) => { g.visible = true; g.position.set(x, y, z); g.quaternion.copy(cam.quaternion); g.fill.scale.set(Math.max(.001, u), .085, 1); g.fill.position.x = -.5 * (1 - u); };
  let hub = null, done = 0, over = 0;
  function layout() { // the best place to stand in the atrium, and crates you can walk to from there in a straight line
    let best = null; for (const [u, v] of [[0, 0], [6, 0], [-6, 0], [0, 6], [0, -6], [10, 6], [-10, -6], [9, -9], [-9, 9], [12, 12], [-12, 12], [14, 0], [0, 14]]) { const x = MALL.x + u, z = MALL.z + v; if (world.solid(x, 1, z) || Math.abs(world.floor(x, z, .8) - .15) > .3) continue; const far = [], h = new V(x, .15, z); for (let i = 0; i < 48; i++) { const a = i / 48 * TAU, s = Math.sin(a), c = Math.cos(a); let d = 0; while (d < 27) { const X = x + s * (d + 1), Z = z + c * (d + 1); if ([-.45, 0, .45].some(k => world.solid(X + c * k, .8, Z - s * k) || world.solid(X + c * k, 1.5, Z - s * k)) || Math.abs(world.floor(X, Z, .9) - .15) > .3) break; d++; } if (d > 9) far.push(h.clone().add(tmp.set(s * (d - 1.2 - Math.random() * Math.min(4, d - 9)), 0, c * (d - 1.2)))); } if (!best || far.length > best.far.length) best = { h, far }; } if (!best) return false;
    hub = best.h; const spots = []; for (let gap = 7; spots.length < CRATES && gap > .8; gap *= .8) for (const p of best.far) if (spots.length < CRATES && spots.every(q => q.distanceTo(p) > gap)) spots.push(p); if (spots.length < CRATES) return false;
    spots.forEach((p, i) => { const c = crates[i] ||= (() => { const g = new THREE.Group(); g.add(new THREE.Mesh(kit.base, skin), new THREE.Mesh(kit.lid, skin), new THREE.Mesh(kit.food, skin)); g.children[1].position.y = .62; scene.add(g); return { g, p: new V(), bar: meter(gold) }; })(); c.p.copy(p); c.k = 0; c.by = null; c.empty = false; c.lid = 0; c.g.visible = true; c.g.position.copy(p); c.g.rotation.y = Math.atan2(hub.x - p.x, hub.z - p.z); }); return true;
  }
  function begin() {
    if (!layout()) return hint('There is no way into the mall just now.', 3); done = over = 0;
    for (let i = 0; i < HANDS; i++) { const h = crew[i] ||= { jet: new Jet(60 + i), v: new V(), bar: meter(green) }; h.jet.wear(clothes()); h.p = h.jet.p; h.p.copy(hub).add(tmp.set(Math.sin(i * 2.1) * 1.5, 0, Math.cos(i * 2.1) * 1.5)); h.hp = TOUGH; h.crate = null; h.back = false; h.walk = i; h.down = 0; h.sore = 0; h.busy = false; h.jet.face = i * 2.1; }
    pl.p.copy(hub).add(tmp.set(0, 0, 3)); if (world.solid(pl.p.x, 1, pl.p.z)) pl.p.copy(hub); pl.v.set(0, 0, 0); pl.fly = false; plan = { waves: Array.from({ length: 40 }, (_, i) => RAIDS[i < 6 ? i : 3 + i % 3]), wages: Array(40).fill(0), at: hub, inside: true, preys: crew.slice(0, HANDS), wound, label: () => `Crates ${done} / ${CRATES}` }; me.hp = Math.max(me.hp, 70); ready(); xeno.launch('guard', 2, plan);
    hint(near3('Keep them alive while they empty the crates. Stand by anyone who goes down.', 'Keep them alive while they empty nine crates. Hit whatever goes for them and it turns on you. Stand by anyone who goes down.', 'Keep them alive while they empty nine crates. Hit whatever goes for them and it turns on you. Stand by anyone who goes down.'), 8);
  }
  function wound(h, n) { if (h.hp <= 0 || h.safe > 0) return; h.hp -= n; h.sore = .35; h.safe = .5; if (h.hp <= 0) { h.hp = 0; h.down = 0; if (h.crate) h.crate.by = null; h.crate = null; h.busy = false; snd.alarm?.(); hint('One of them is down! Stand close to help them up.', 3.5); } }
  function step(h, to, sp, dt) { tmp.copy(to).sub(h.p).setY(0); const l = tmp.length(); if (l > .05) { tmp.divideScalar(l); h.p.addScaledVector(tmp, Math.min(l, sp * dt)); const w = Math.atan2(tmp.x, tmp.z); h.jet.face += Math.atan2(Math.sin(w - h.jet.face), Math.cos(w - h.jet.face)) * Math.min(1, dt * 9); h.walk += sp * dt * (sp > 4 ? 1.9 : 2.9); } h.p.y = hub.y; return l; }
  function mission(dt) {
    let up = 0; for (const h of plan.preys) {
      h.sore = Math.max(0, h.sore - dt); h.safe = Math.max(0, (h.safe || 0) - dt); h.moving = false; if (h.hp <= 0) { if (pl.p.distanceTo(h.p) < 2.2) h.down += dt; else h.down = Math.max(0, h.down - dt * .5); if (h.down > 2.4) { h.hp = TOUGH * .6; h.safe = 1.5; h.back = true; snd.chime(); } continue; } up++;
      if (!h.crate && !h.back && done < CRATES) { let near = 1e9; for (const c of crates) if (!c.empty && !c.by && c.p.distanceTo(h.p) < near) { near = c.p.distanceTo(h.p); h.crate = c; } if (h.crate) h.crate.by = h; }
      h.busy = false; const c = h.crate; if (h.back || !c) { if (step(h, hub, 3.9, dt) > .9) h.moving = true; else h.back = false; continue; }
      if (h.p.distanceTo(c.p) > 1.35) { step(h, c.p, 3.9, dt); h.moving = true; } else { h.busy = true; c.k += dt / LOOT; if (c.k >= 1) { c.empty = true; c.by = null; h.crate = null; h.back = true; done++; snd.chime(); if (done === CRATES - 2) hint('Two more crates.', 2); } }
    }
    if (!up) return xeno.stop('They are all down. The mission is lost.'); if (done >= CRATES) { if (!over) hint('That is the lot. Finish off what is left!', 3); over += dt; for (const f of xeno.foes) if (over > 9) f.hp = 0; if (over > 1.5 && !xeno.foes.length || over > 12) { const alive = plan.preys.filter(h => h.hp > 0).length, sum = CRATES * 8 + alive * 25; save.runs++; save.crates += CRATES; store.set('scavengers', save); xeno.stop('won'); pay(sum); me.hp = 100; snd.cheer?.(.7); hint(`${CRATES} crates out, ${alive} of ${HANDS} on their feet. ${sum} credits, and they patched you up. ${save.crates} crates saved so far.`, 8); } }
  }
  function pack() { plan = null; for (const h of crew) { h.jet.hide(); h.bar.visible = false; } for (const c of crates) { c.g.visible = false; c.bar.visible = false; } }

  const api = {
    // For what you carry (js/cores.js): what is in the air at a place, and how much of it gets there.
    air: (W, p, sky) => on ? { h: HARM[sky], k: reach(W, p, HARM[sky]) } : null,
    get on() { return on; }, set on(v) { on = v; store.set('hazards', v); if (!v) { me.hp = 100; harm = 0; box.hidden = true; if (xeno.active && xeno.kind === 'ambush') xeno.stop(''); } }, get harm() { return harm; }, get state() { return state; }, get mission() { return plan; }, get done() { return done; }, get crates() { return crates; }, get crew() { return crew; }, askers, begin, get hub() { return hub; }, set wait(v) { wait = v; }, get wait() { return wait; }, get beaten() { return beaten; }, set beaten(v) { beaten = v; },
    // Someone who wants your help, if you are next to them.
    near(below) { if (!here) return null; const a = askers.find(a => a.below === !!below && a.p && a.p.distanceTo(pl.p) < 2.8); return a || null; },
    // A fight in 2602 has ended.
    ended(how, kind) { if (kind === 'ambush') { wait = how === 'won' ? 32 + Math.random() * 40 : 22 + Math.random() * 20; if (how === 'won') beaten++; } if (kind === 'siege') wait = Math.max(wait, 60); if (kind === 'guard') { pack(); wait = Math.max(wait, 35); } if (how === 'down') fell(); },
    dots() { return plan ? plan.preys.map(h => ({ p: h.p, col: h.hp > 0 ? '#7fe8a8' : '#ffd36a' })) : here ? askers.filter(a => !a.below && a.p).map(a => ({ p: a.p, col: '#7fe8a8' })) : []; },
    goal() { const h = plan?.preys.filter(h => h.hp < TOUGH * .7).sort((a, b) => a.hp - b.hp)[0]; return h ? { p: h.p, name: h.hp > 0 ? 'DEFEND' : 'HELP UP' } : null; },
    update(dt, c) { // c: W, era, sky, out (under the open sky), open (they can get at you), below
      quiet -= dt; const was = here; here = c.era === 1; if (!here) { if (was) { me.hp = 100; harm = 0; wait = 30; beaten = 0; box.hidden = true; if (plan) xeno.stop(''); } return; } if (!was) { wait = 24 + Math.random() * 14; me.hp = 100; told = {}; }
      for (const a of askers) if (a.below === !!c.below && !a.p) { a.p = room(c.W, ...a.at); a.jet = new Jet(70 + (a.below ? 1 : 0)); a.jet.wear(clothes()); a.jet.p.copy(a.p); }
      if (plan && xeno.active) mission(dt); if (!on) { if (!xeno.active) me.hp = 100; return; } weather(dt, c); if (!xeno.active) prowl(dt, c);
      if ((wrote -= dt) <= 0) { wrote = .15; const burn = state.out && !state.safe; box.hidden = xeno.active || (!burn && me.hp > 99.5 && !state.out); box.classList.toggle('burn', burn); box.classList.toggle('low', me.hp < 35); bar.style.width = me.hp + '%'; const s = burn ? `${state.h.name}  \u00b7  ${state.h.away}` : state.out ? state.h.sun ? 'In the shade' : state.h.low && pl.p.y > FOG[0] ? 'Above the fog' : 'Under cover' : 'Safe in here'; if (text.textContent !== s) text.textContent = s; box.setAttribute('aria-valuenow', Math.round(me.hp)); }
    },
    draw(dt, t, cam, parent, env, below) {
      sign.visible = false; for (const a of askers) { if (!a.jet) continue; if (!here || a.below !== !!below || plan || xeno.active && xeno.kind === 'siege') { a.jet.hide(); continue; } stride(a.jet.goal, null, t); const d = a.p.distanceTo(pl.p); if (d < 9) { const w = Math.atan2(pl.p.x - a.p.x, pl.p.z - a.p.z); a.jet.face += Math.atan2(Math.sin(w - a.jet.face), Math.cos(w - a.jet.face)) * Math.min(1, dt * 4); if (d < 7) { a.jet.goal[3] = -2.6 + Math.sin(t * 6) * .25; a.jet.goal[4] = -.3; if (!a.said && quiet < 0) { a.said = true; hint('\u201c' + TALK[Math.random() * TALK.length | 0] + '\u201d', 5); } } } if (d > 40) a.said = false; a.jet.show(dt, parent, env); if (sign.parent !== parent) parent.add(sign); sign.visible = d < 60; sign.position.set(a.p.x, a.p.y + 2.45, a.p.z); sign.quaternion.copy(cam.quaternion); }
      if (!plan) return;
      for (const h of plan.preys) { const q = h.jet.goal; stride(q, h.moving ? h.walk : null, t); if (h.moving) { q[2] = q[5] = -1.2; q[11] = .12; } if (h.busy) { q[0] = -1 + Math.sin(t * 5 + h.walk) * .3; q[3] = -1 - Math.sin(t * 5 + h.walk) * .3; q[2] = q[5] = -.5; q[6] = -1.5; q[7] = 1.6; q[8] = .2; q[9] = 1.75; q[10] = -.42; q[11] = .45; } if (h.hp <= 0) { q[0] = q[3] = -.9; q[2] = q[5] = -.9; q[6] = q[8] = -1.9; q[7] = q[9] = 2.2; q[10] = -.7; q[11] = .6; } else if (h.sore > 0) { q[1] = .9; q[4] = -.9; q[11] = -.3; }
        h.jet.show(dt, scene, null); if (h.hp <= 0) setBar(h.bar, clamp(h.down / 2.4, 0, 1), h.p.x, h.p.y + 1.6, h.p.z, cam); else if (h.hp < TOUGH) setBar(h.bar, h.hp / TOUGH, h.p.x, h.p.y + 2.2, h.p.z, cam); else h.bar.visible = false; h.bar.fill.material = h.hp > 0 ? green : gold; }
      for (const c of crates) { c.lid += ((c.k > 0 ? 1 : 0) - c.lid) * Math.min(1, dt * 6); const l = c.g.children[1]; l.position.set(0, .62 - c.lid * .3, -c.lid * .56); l.rotation.x = -c.lid * 1.25; c.g.children[2].visible = c.k < .97; c.g.children[2].scale.y = Math.max(.05, 1 - c.k * .8); if (c.by && c.k > 0 && !c.empty) setBar(c.bar, c.k, c.p.x, c.p.y + 1.25, c.p.z, cam); else c.bar.visible = false; }
    }
  };
  return api;
}
