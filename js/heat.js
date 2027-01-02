// The police of 1982 and 2002. Fly flat out between the buildings for too long, or break them (js/wreck.js), and drones
// and officers with float packs come after you. Get out of their sight and stay out: the Warren and the tunnels are best.
// Go on running and they call for more: motorcycles, flying patrol cars and cyber cops (js/pursuit.js).
// They walk the way you went, then look round. An officer can be bought. So can the people who saw where you hid.
// Now and then the special unit takes over, and that is a fight: js/xeno.js.
// What you broke goes on a bill until they lose you or book you. A fine is a share of your credits, and the bill makes it bigger.
import * as THREE from 'three';
import { policeOdds } from './goonz.js';
import { gear } from './shop.js';
import { Beams, GB, MALL, clamp, mat } from './core.js';
import { Jet, flyPose, stride } from './jets.js';
import { dressed, figure } from './people.js';
import { sees, words } from './loot.js';
import { btnAt, key } from './binds.js';
import { drone, turnRotors } from './vehicles.js';
import { Rig, Straight } from './pursuit.js';

const V = THREE.Vector3, UP = new V(0, 1, 0), FAST = 47, LOW = 52;
const FORCE = [null, { drone: 2, cop: 1, bike: 1, car: 0, cyber: 0 }, { drone: 3, cop: 2, bike: 2, car: 1, cyber: 1 }, { drone: 4, cop: 3, bike: 2, car: 2, cyber: 2 }];
const RUSH = [2.5, 7]; // the same after an alarm: they are already on their way
const REACH = 18, LEAP = .95, ESCAPE = [1.2, 1.05, .9]; // a dodge that failed: how far they still get you from, how long they try, and the seconds you have to break free, by stars
const RADIO = [6, 11]; // seconds until the motorcycles and cars, and then the cyber cops, are called
const HARM = { window: 1, front: 4, tower: 12 }, NAMES = { window: ['a window', 'windows'], front: ['a shop front', 'shop fronts'], tower: ['a tower', 'towers'] }, BROKE = 10; // with less than this they take something you bought
const ASKS = ['I saw you on the news. %n credits and I never did.', 'They are looking for someone just like you. %n credits, and I say nothing.', 'You hide badly. %n credits and I hide it better.', 'My memory gets poor at about %n credits.', 'Nice pack. Shame if I shouted. %n credits?'], KIND = ['They went the other way. Good luck.', 'I saw nothing. I never do.', 'Keep your head down. They hate stairs.'];

export const officer = () => officer.made ||= figure({ head: 'modular', top: 'suit', bot: 'cargo', visor: true, ink: { top: '#16264e', bot: '#0d1424', shoe: '#0a0c12', trim: '#dfe9f2', glass: '#58c8ff', skin: '#8a5a3c', hair: '#15110f' } }); // what an officer looks like, also in the city race
export function createHeat(scene, pl, store, { hint, snd, purse, pay, seize, go, near3, focus, special, puff = () => { }, halt = () => { }, fair = () => 1, heist = null }) {
  const hud = document.getElementById('race'), panel = document.getElementById('deal'), tmp = new V(), dir = new V(), eye = new V(), chest = new V(), skin = mat({ side: THREE.DoubleSide });
  // Keep the first dodge at its usual duration. Each success trims 15% of
  // the remaining margin above 420 ms, even if they lose sight of you.
  let patrolTime = 0;
  const goonOdds = () => policeOdds(store.get('goonRank', 0));
  let dodges = 0;
  const dodgeWindow = () => .42 + (1.012 - .42) * .85 ** dodges;
  let on = store.get('police', true), mode = null, stars = 0, fast = 0, warned = 0, smashed = 0, swat = false, swatT = 1e9, unseen = 0, cold = 0, grab = 0, long = 0, fuel = 1, dry = false, slowed = 0, sirenT = 0, level = false, arrive = 0, deal = null, nosy = null, nosyT = 0, W = null, place = scene, env = null, hidden = false, soft = false, spin = 0, clock = 0, told = '', nearT = 0, found = 0, grace = 0, playing = false, under = false, cover = '', raid = null, snag = null, stolen = false; // stolen: you have a relic on your back, and they want that and not you (js/loot.js). snag: the one who has hold of you after a dodge that failed. raid: somebody gave you away and the special unit is coming: { t, p, told }

  /* ---- what you broke, and what that costs ---- */
  let bill = { window: 0, front: 0, tower: 0 }; const none = () => { bill = { window: 0, front: 0, tower: 0 }; }, add = (what, n = 1) => { bill[what] += n; }, harm = () => Object.keys(HARM).reduce((n, k) => n + HARM[k] * bill[k], 0);
  const share = (booked, less = 1) => booked ? Math.min(.9, share() * 1.5) : Math.min(.6, .08 + harm() * .02) * less, price = k => Math.max(5, Math.round(purse() * k)), percent = k => Math.round(k * 100) + '%';
  const list = () => { const l = ['tower', 'front', 'window'].filter(k => bill[k]).map(k => bill[k] > 1 ? `${bill[k]} ${NAMES[k][1]}` : NAMES[k][0]); return l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l.at(-1) : l[0] || ''; };
  // They write it up: a share of your credits. With nothing to take, one thing you bought goes instead: a supply for little harm, anything for more.
  function book() { const had = purse(); if (had >= BROKE) { const k = share(true), fine = price(k); pay(-fine); return `. Fined ${fine} credits, ${percent(k)} of what you had`; } if (had) pay(-had); const lost = seize(harm() >= HARM.front); return lost ? `. You could not pay, so they kept ${lost}` : had ? `. They took your last ${had} credits` : ' with a warning'; }

  /* ---- the way you went. Officers only know it up to a few seconds after they lost you ---- */
  let trail = [], id = 0, known = 0;
  const step = (p, force) => { if (force || !trail.length || trail.at(-1).p.distanceToSquared(p) > 4) { trail.push({ p: p.clone(), id: ++id }); if (trail.length > 90) trail.shift(); } };

  /* ---- who comes ---- */
  const glow = (() => { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 64; const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(.25, '#888'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const lamp = () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); s.scale.setScalar(1.3); s.visible = false; return s; };
  const units = []; const unit = (kind, n) => ({ kind, n, on: false, p: new V(), v: new V(), want: new V(), face: 0, see: false, think: 0, i: 0, stun: 0, walk: 0, node: null, been: [], left: 0, fly: true, lamp: lamp(), gone: 0 });
  for (let n = 0; n < 4; n++) { const u = unit('drone', n); u.m = drone('police', skin); u.m.visible = false; scene.add(u.m); units.push(u); }
  for (let n = 0; n < 3; n++) units.push(unit('cop', n)); // their clothes are made the first time you are wanted
  for (const kind of ['bike', 'car', 'cyber']) for (let n = 0; n < 2; n++) { const u = unit(kind, n); u.rig = new Rig(u); units.push(u); } // and so are these
  const line = new Straight(); let ready = 0, radio = [0, 0], held = 0, saidBeam = false, saidMach = false; // ready: 1 when motorcycles and cars are on their way, 2 with cyber cops
  const quit = u => { u.on = false; if (u.m) u.m.visible = false; u.jet?.hide(); u.lamp.visible = false; u.rig?.hide(); }, wants = kind => kind === 'drone' ? level ? 0 : FORCE[stars].drone : kind === 'cop' ? FORCE[stars].cop : level || ready < (kind === 'cyber' ? 2 : 1) ? 0 : FORCE[stars][kind], out = () => units.some(u => u.on && u.rig && !u.gone);
  let suit = null, black = null, squad = false; const wear = u => { if (squad) black ||= figure({ head: 'bandit', top: 'suit', bot: 'cargo', visor: true, ink: { top: '#15181d', bot: '#0c0e12', shoe: '#08090b', trim: '#ff5a3a', glass: '#ff8a5a', skin: '#8a5a3c', hair: '#15110f' } }); u.jet.wear(squad ? black : suit); }, cop = u => { if (u.jet) return u.jet; suit ||= officer(); u.jet = new Jet(20 + u.n); u.jet.wear(suit); u.jet.lend(); return u.jet; };
  const beams = new Beams(14), white = new THREE.Color('#cfe6ff'), hot = new THREE.Color('#ff5a4a'), amber = new THREE.Color('#ffc070'), red = new THREE.Color('#ff2a3a'), blue = new THREE.Color('#2a6aff'); beams.mesh.visible = false;
  const cops = () => units.filter(u => u.on && u.kind === 'cop');

  const free = (p, r = .45) => !W.solid(p.x, p.y + .9, p.z) && !W.solid(p.x + r, p.y + .9, p.z) && !W.solid(p.x - r, p.y + .9, p.z) && !W.solid(p.x, p.y + .9, p.z + r) && !W.solid(p.x, p.y + .9, p.z - r) && !W.solid(p.x, p.y + .2, p.z);
  const up = (p, o) => o.set(p.x, p.y + 1.1, p.z);
  function send() { // out of the sky, or up the street
    for (const u of units) { if (u.n >= wants(u.kind) || u.on) continue; if (u.rig) { join(u); continue; } const a = Math.random() * 6.28, R = u.kind === 'drone' ? 34 : 42; let ok = false; for (let k = 0; k < 26 && !ok; k++) { u.p.set(pl.p.x + Math.sin(a + k * 2.4) * R, Math.max(pl.p.y, W.floor(pl.p.x, pl.p.z, pl.p.y)) + 7 + k * 1.4, pl.p.z + Math.cos(a + k * 2.4) * R); ok = free(u.p, 1); } if (!ok || level) continue; reset(u); }
  }
  // From behind you, and at your speed: a motorcycle along the street, a car over the roofs.
  function join(u) {
    const r = u.rig, back = Math.hypot(pl.v.x, pl.v.z) > 3 ? Math.atan2(-pl.v.x, -pl.v.z) : pl.face + Math.PI, street = u.kind === 'bike' && pl.p.y < 30; for (let k = 0; k < 40; k++) { const a = back + (k + u.n) % 2 * 2 * k * .09 - k * .09 + (u.n ? .12 : -.12), R = 62 - k * .4; u.p.set(pl.p.x + Math.sin(a) * R, 0, pl.p.z + Math.cos(a) * R); if (Math.abs(u.p.x) > 400 || Math.abs(u.p.z) > 330) continue; const y = W.floor(u.p.x, u.p.z, street ? 2 : pl.p.y + 40); if (street && y > 2) continue; u.p.y = street ? y + .05 : Math.max(y + 2, pl.p.y + 8); if (r.open(W, u.p)) { r.make(scene); r.start(); reset(u); u.stun = .3; u.fly = !street; u.i = Math.max(0, known - 6); u.face = Math.atan2(pl.p.x - u.p.x, pl.p.z - u.p.z); u.v.set(Math.sin(u.face), 0, Math.cos(u.face)).multiplyScalar(18); return; } }
  }
  // You have not moved from where you came in: they come from somewhere along the passage.
  function around() { up(pl.p, chest); for (let k = 0; k < 60; k++) { const a = Math.random() * 6.28, d = 13 + Math.random() * 13, q = new V(pl.p.x + Math.sin(a) * d, 0, pl.p.z + Math.cos(a) * d); q.y = W.floor(q.x, q.z, pl.p.y + .6); if (Math.abs(q.y - pl.p.y) < .7 && free(q) && sees(W, up(q, eye), chest)) return q; } return null; }
  // How close to you a straight walk from a to b would come.
  function passes(a, b) { const x = b.x - a.x, z = b.z - a.z, k = clamp(((pl.p.x - a.x) * x + (pl.p.z - a.z) * z) / (x * x + z * z || 1), 0, 1); return Math.hypot(a.x + x * k - pl.p.x, a.z + z * k - pl.p.z); }
  function reset(u) { u.on = true; u.v.set(0, 0, 0); u.want.set(0, 0, 0); u.stun = level ? .4 : 1.7 + u.n * .3; u.see = false; u.think = u.n * .07; u.node = null; u.been = []; u.i = 0; u.fly = true; u.gone = u.lunge = 0; if (u.kind === 'cop') { cop(u); wear(u); } }
  function wanted(n, why, broke) {
    for (const k in broke) add(k, broke[k]);
    const fresh = !mode || mode === 'seek'; stars = clamp(Math.max(stars, n), 1, 3); mode = 'chase'; unseen = cold = grab = 0; if (fresh) { long = 0; sirenT = 0; } if (stars > 1 && swatT > 1e8) swatT = 26 + Math.random() * 18; level = under; if (fresh && !ready) radio = [...RADIO]; known = id; hud.hidden = false; fast = 0; send();
    if (why) hint(why, 6); if (nosy) nosy.leave = true;
  }
  function off(quiet) { patrolTime = 0; dodges = 0; mode = null; stolen = false; snag = null; swat = squad = false; raid = null; swatT = 1e9; stars = 0; fast = grab = cold = unseen = 0; deal = null; panel.hidden = true; ready = 0; held = 0; line.clear(); for (const u of units) { u.see = false; if (u.on) level ? quit(u) : u.gone = .01; } if (quiet) clear(); hud.hidden = true; if (nosy) nosy.leave = true; grace = 12; told = ''; none(); }
  function clear() { for (const u of units) quit(u); if (nosy) { nosy.jet.hide(); nosy = null; } beams.mesh.visible = false; }

  /* ---- being caught, and being asked for money ---- */
  function ask(o) { deal = o; o.left = 14; grab = 0; const can = purse() >= o.cost, some = !can && purse() > 0; o.gives = can ? o.cost : purse(); panel.querySelector('b').textContent = o.who; panel.querySelector('p').textContent = o.text; const [a, b] = panel.querySelectorAll('button'); a.disabled = !purse(); a.innerHTML = `<kbd>${near3('', key('use'), btnAt(2))}</kbd>${can ? `Pay ${o.cost}` : some ? `Offer all ${purse()}` : 'No credits'}`; b.innerHTML = `<kbd>${near3('', key('prevStation'), btnAt(1))}</kbd>${o.no}`; panel.querySelector('small').textContent = `You have ${purse()} credits${o.note ? '. ' + o.note : ''}`; panel.hidden = false; document.exitPointerLock?.(); snd.chime(); }
  function answer(yes) {
    const o = deal; if (!o) return; if (yes && !purse()) return; deal = null; panel.hidden = true; const enough = o.gives >= o.cost || Math.random() < o.gives / o.cost; if (yes) pay(-o.gives); o.done(yes, enough);
  }
  // On a heist they pull at what you carry instead of booking you. Tear loose and they need a moment.
  function wrench() {
    grab = 0; snag = null; focus.drop?.(); const u = units.filter(u => u.on).sort((a, b) => a.p.distanceTo(pl.p) - b.p.distanceTo(pl.p))[0]; if (heist.pulled()) return off(); // that was the last of it
    dir.copy(pl.p).sub(u ? u.p : pl.p).setY(0); if (dir.lengthSq() < .01) dir.set(Math.sin(pl.face), 0, Math.cos(pl.face)); dir.normalize(); focus.shove(dir.x, dir.z, pl.fly ? 34 : 14, .34); fuel = Math.min(1, fuel + .4); dry = false; slowed = 0; for (const e of units) if (e.on && e.p.distanceTo(pl.p) < 14) { e.stun = 2.6; e.lunge = 0; }
  }
  function caught(officer) {
    if (mode === 'chase' && officer?.kind === 'cyber' && Math.random() * 100 < goonOdds().release) {
      off(true);
      focus.drop?.();
      slowed = 0;
      snd.chime();
      return hint("That Mach cop is on the Goonz payroll. You're free to go.", 5);
    }
    if (stolen) return wrench();
    const poor = purse() < BROKE, cost = poor ? BROKE : price(share()), what = list(); for (const u of units) { u.v.set(0, 0, 0); u.want.set(0, 0, 0); } pl.v.set(0, 0, 0);
    ask({ who: 'Got you', text: ['That was quite a show. We can do this at the station, or right here.', 'Do you know how much paperwork you are?', 'Half the city is on the phone about you.'][stars - 1] + (what ? ` You broke ${what}.` : ''), cost, note: poor ? seize(harm() >= HARM.front, true) ? 'If you go with them they will take something you bought' : '' : `Going with them costs ${price(share(true))}, that is ${percent(share(true))}`, hold: true, no: 'Go with them', done(yes, enough) { if (yes && enough) { off(); return hint('They never saw you. Neither did their camera.', 5); } const end = book(); off(true); go(`${yes ? 'It was not enough. ' : ''}Booked, photographed and let go${end}.`); } });
  }
  function bent(u) { // this one would rather have the money
    const cost = Math.max(10, price(share(false, .5))); ask({ who: 'A quiet word', text: `I could call this in. Or, for ${cost} credits, this corridor was empty.`, cost, no: 'Run for it', done(yes, enough) { if (yes && enough) { cold += 14; u.on = false; u.jet.hide(); arrive = 16; return hint('The officer walks off, whistling.', 4); } u.stun = 1.2; wanted(stars, yes ? 'It was not enough. Run!' : 'Run!'); } });
  }
  // They have shouted. The special unit comes to exactly where you were, wherever that is.
  function shout(line) { hint(`${line} SWAT is on the way.`, 5); snd.alarm?.(); step(pl.p, true); known = id; cold = Math.max(0, cold - 8); stars = Math.max(stars, 2); raid = { t: 4.5, p: pl.p.clone(), told: false }; nosyT = 25; if (!level) for (const u of units) u.node = null; }
  function storm(dt, c) {
    if ((raid.t -= dt) > 0) return; const r = raid, far = pl.p.distanceTo(r.p);
    if (hidden) { if (!r.told) { r.told = true; hint('SWAT is waiting outside.', 4); } r.p.copy(pl.p); r.t = .5; cold = Math.min(cold, api.need * .6); return; } // a train, a club, the sea: they do not go in
    if (level) { // too narrow for a fight: they come up the tunnel and take you
      raid = null; for (const u of units) quit(u); wanted(3, 'SWAT is here! Do not let them get hold of you.'); swatT = Math.min(swatT, 5); squad = true; let n = 0; for (const u of units) if (u.kind === 'cop' && n < 3) { const p = around() || trail.find(q => q.p.distanceTo(pl.p) > 11)?.p; if (!p) continue; u.p.copy(p); reset(u); u.stun = .2 + n * .5; u.i = id - 1; u.fly = false; u.face = Math.atan2(pl.p.x - p.x, pl.p.z - p.z); n++; } arrive = n ? 14 : 2; return;
    }
    raid = null; if (far > 45) { cold = Math.max(0, cold - 6); return hint('SWAT storms the place you have just left.', 4); } mode = 'chase'; unseen = 0; takeOver(!c.open);
  }
  // The ordinary police clear the air for them. near: they come in close by, for alleys and halls.
  function takeOver(near) { swat = true; grab = 0; snag = null; focus.reset(); for (const u of units) quit(u); held = 0; if (nosy) { nosy.jet.hide(); nosy = null; } beams.mesh.visible = false; special(stars, near ? { near } : undefined); }

  function somebody() { // walks up to where you are hiding
    if (nosy) return; let at = null; for (let k = 0; k < 40 && !at; k++) { const a = Math.random() * 6.28, d = 6 + Math.random() * 7; tmp.set(pl.p.x + Math.sin(a) * d, pl.p.y, pl.p.z + Math.cos(a) * d); tmp.y = W.floor(tmp.x, tmp.z, pl.p.y + .5); if (Math.abs(tmp.y - pl.p.y) < .5 && free(tmp) && sees(W, up(tmp, eye), up(pl.p, chest))) at = tmp.clone(); } if (!at) return nosyT = 3;
    const w = dressed('street'), jet = nosy0 ||= new Jet(30); jet.wear(figure({ ...w, pack: false })); jet.p.copy(at); jet.face = Math.atan2(pl.p.x - at.x, pl.p.z - at.z); const nice = Math.random() < .25; nosy = { jet, nice, asked: false, leave: false, walk: 0, out: 0, wait: 0, line: ASKS[Math.random() * ASKS.length | 0], cost: Math.max(5, Math.round((12 + stars * 8 + Math.random() * 14) * fair() / 5) * 5) };
  } let nosy0 = null;
  function neighbour(dt) {
    const n = nosy, j = n.jet, d = j.p.distanceTo(pl.p); let sp = 0; dir.copy(pl.p).sub(j.p).setY(0).normalize();
    if (n.leave) { n.out += dt; dir.negate(); sp = 1.9; if (n.out > 6 || d > 24) { j.hide(); nosy = null; return; } }
    else if (!n.asked) { if (d > 1.9) sp = 2.1; else { n.asked = true; if (n.nice) { hint('\u201c' + KIND[Math.random() * KIND.length | 0] + '\u201d', 4); cold += 7; n.leave = true; } else if (mode === 'seek' && !deal) ask({ who: 'Someone saw you', text: n.line.replace('%n', n.cost), cost: n.cost, no: 'Not a chance', done(yes, enough) { n.leave = true; if (yes && enough) { cold += 6; return hint('\u201cPleasure. Never met you.\u201d', 3); } if (yes ? Math.random() < .5 : Math.random() < .7) shout(yes ? '\u201cIs that all? OVER HERE!\u201d' : '\u201cOVER HERE! They are over here!\u201d'); else hint('They shrug and walk off.', 3); } }); } n.wait += dt; if (d > 20 || n.wait > 14) n.leave = true; }
    if (sp) { tmp.copy(j.p); j.p.addScaledVector(dir, sp * dt); W.push(j.p, .34, 1.7); const f = W.floor(j.p.x, j.p.z, j.p.y + .5); if (Math.abs(f - j.p.y) > .55) j.p.copy(tmp); else j.p.y = f; } const w = Math.atan2(dir.x, dir.z); j.face += Math.atan2(Math.sin(w - j.face), Math.cos(w - j.face)) * Math.min(1, dt * 7); n.walk += sp * dt * 2.9; stride(j.goal, sp ? n.walk : null, clock);
  }

  /* ---- how each of them moves ---- */
  function hunt(u, dt) {
    if (snag?.u === u) { const gap = u.kind === 'bike' ? 1.45 : .85, s = snag.side; /* beside you, so that you still see yourself */ for (const k of [s, -s]) { tmp.set(pl.p.x + Math.cos(pl.yaw) * gap * k, pl.p.y, pl.p.z - Math.sin(pl.yaw) * gap * k); if (free(tmp, .3)) { snag.side = k; break; } } u.p.lerp(tmp, 1 - Math.exp(-dt * 30)); u.face = u.kind === 'bike' ? pl.face : Math.atan2(pl.p.x - u.p.x, pl.p.z - u.p.z); u.fly = pl.fly; return gap; } if (u.lunge > 0 && dive(u, dt)) return u.p.distanceTo(pl.p);
    const far = u.p.distanceTo(pl.p), chase = mode === 'chase', foot = !pl.fly || level, drone = u.kind === 'drone', rig = u.rig; if (u.stun > 0) u.stun -= dt;
    if ((u.think -= dt) <= 0) {
      u.think = .17 + Math.random() * .06; up(u.p, eye); up(pl.p, chest); const cloak = focus.cloaked, facing = Math.cos(Math.atan2(pl.p.x - u.p.x, pl.p.z - u.p.z) - u.face), crowd = cover === 'crowd', reach = hidden ? 0 : cloak ? 1.7 : chase ? (level ? 34 : rig ? 175 : 120) : crowd ? 4 : level ? 15 : drone || rig ? 34 : 26, cone = chase || far < 3 || (drone || rig ? far < reach : facing > .5); u.see = u.stun <= 0 && cone && far < reach && sees(W, eye, chest);
      let to = null, sp = 0; const quick = rig ? rig.quick(far, pl.v.length(), !!cover) : level || foot ? 7.4 + clamp((far - 14) * .1, 0, 5) : (drone ? 25 : 24) + clamp((far - 24) * .3, 0, 15);
      if (u.see) { found = Math.max(found, .01); u.node = null; const r = drone ? Math.min(far * .3, 4) : 0; to = tmp.copy(pl.p).addScaledVector(pl.v, Math.min(.5, far / 50)).add(dir.set(Math.sin(u.n * 1.7 + clock) * r, drone ? 2.4 : 0, Math.cos(u.n * 1.7 + clock) * r)).clone(); sp = !drone && far < 1.45 ? 0 : chase ? quick : 3; if (rig) { to = rig.aim(tmp, pl, far, clock).clone(); sp = chase ? quick : 6; } }
      else { // the newest part of your trail that they know of and can see
        let best = null; for (let k = trail.length - 1, n = 0; k >= 0 && n < 26; k--, n++) { const q = trail[k]; if (q.id > known) continue; if (q.id <= u.i) break; if (q.p.distanceTo(u.p) < (rig ? 120 : 60) && sees(W, eye, up(q.p, chest))) { best = q; break; } }
        if (rig && chase && !best) for (let k = trail.length - 1; k >= 0; k--) if (trail[k].id <= known) { if (trail[k].id > u.i && trail[k].p.distanceTo(u.p) > 8) best = trail[k]; break; } // told over the radio where you were last seen
        if (cloak && u.goal && u.goal.id > u.i && u.goal.p.distanceTo(pl.p) < 4 && far < 6) { u.i = u.goal.id; u.goal = null; best = null; } // nobody there, as far as they can tell
        if (cloak && u.node && far < 3.4 && u.node.distanceTo(pl.p) < far) u.node = null;
        if (best) { u.goal = best; u.node = null; } if (u.goal && u.goal.id > u.i) { to = u.goal.p; sp = chase ? quick : level ? 4.6 : foot && !rig ? 5 : 14; if (u.p.distanceTo(to) < (rig ? 5 : 2.2)) { u.i = u.goal.id; to = null; } }
        if (!to) { // lost it: try corners nearby
          if (u.node && (u.p.distanceTo(u.node) < 1.6 || (u.nodeT -= .2) < 0)) u.node = null; if (!u.node) { let w = -1e9; for (let k = 0; k < 14; k++) { const a = Math.random() * 6.28, d = level || !u.fly ? 5 + Math.random() * 7 : 12 + Math.random() * 18, q = new V(u.p.x + Math.sin(a) * d, u.p.y, u.p.z + Math.cos(a) * d); const f = W.floor(q.x, q.z, u.p.y + .6); if (level || !u.fly) { if (Math.abs(f - u.p.y) > .7) continue; q.y = f; } else q.y = Math.max(f + 2, u.p.y + (Math.random() - .5) * 8); if (!free(q) || !sees(W, eye, up(q, chest))) continue; const s = u.been.reduce((m, b) => m - Math.max(0, 9 - b.distanceTo(q)), 0) - q.distanceTo(pl.p) * (cloak ? -.5 : .22) - (cloak && passes(u.p, q) < 2.6 ? 60 : 0) + Math.random() * 9; if (s > w) { w = s; u.node = q; u.nodeT = 5; } } if (u.node) { u.been.push(u.node); if (u.been.length > 9) u.been.shift(); } }
          if (u.node) { to = u.node; sp = rig ? chase ? 20 : 11 : level || !u.fly ? 2.9 : 9; } else if (!level && far > 12) { to = tmp.copy(u.p).setY(u.p.y + 12).clone(); sp = 9; u.fly = true; }
        }
      }
      if (rig && cover && u.kind !== 'cyber' && !u.see) to = null; u.want.set(0, 0, 0); if (to && u.stun <= 0) { u.want.copy(to).sub(u.p); if (!u.fly && !rig) u.want.y = 0; const l = u.want.length(); u.want.multiplyScalar(l > .2 ? Math.min(sp, l * 3) / l : 0); } if (rig) rig.steer(W, to, pl.p.y - W.floor(pl.p.x, pl.p.z, pl.p.y + .4) < 3); else if (!drone) { const gap = (to ? to.y : pl.p.y) - u.p.y, floor = u.p.y - W.floor(u.p.x, u.p.z, u.p.y + .4); u.fly = level ? gap > 2.2 || (u.fly && floor > .3 && gap > -.5) : pl.fly && chase || Math.abs(gap) > 1.6 || floor > 2.5 || far > 30 && chase; }
    }
    if (chase && u.see && u.stun <= 0 && !deal && !snag && !u.asked && (drone ? far < 4.6 && slowed <= 0 : u.kind !== 'car' && far < 4.4)) { u.asked = true; focus.offer(.33, best => { // slip out of their hands
      if (mode !== 'chase') return;
      dodges++;
      const s = Math.random() < .5 ? -1 : 1; dir.copy(pl.p).sub(u.p).setY(0).normalize(); focus.shove(dir.x * .7 + dir.z * s, dir.z * .7 - dir.x * s, pl.fly ? 36 : 14, .34); grab = 0; slowed = 0; fuel = Math.min(1, fuel + .4); dry = false; for (const e of units) if (e.on && (e === u || e.p.distanceTo(pl.p) < 12)) e.stun = best ? 3.4 : 2.5;
      heist.dodged(); }, { real: dodgeWindow(), calm: .2, lose: () => missed(u, drone) }); } else if (far > 9) u.asked = false;
    if (slowed <= 0 && !focus.prompt && drone && chase && far < 2.6 && u.see && !deal) { slowed = 1.1; u.stun = 2.4; pl.v.multiplyScalar(.35); snd.zap?.(); }
    if (rig) { if (u.kind === 'car' && chase && u.see && u.stun <= 0 && far < 14 && !deal) { held = .3; if (!saidBeam) { saidBeam = true; hint('A patrol car has you in its beam, and that slows you down. Put a wall between you.', 4); } } rig.move(W, pl, dt, boom); rig.part(W, units, dt); if (u.kind === 'car' || far > 1.6) return away(u, far); } else {
    u.v.lerp(u.stun > 0 ? tmp.set(0, 0, 0) : u.want, 1 - Math.exp(-dt * 3.4)); const y0 = u.p.y;
    if (drone || u.fly) { let hit = false; for (const k of ['x', 'y', 'z']) { tmp.copy(u.p); tmp[k] += u.v[k] * dt; if (free(tmp, drone ? .5 : .35) && (k !== 'y' || tmp.y > W.floor(tmp.x, tmp.z, u.p.y + .4))) u.p[k] = tmp[k]; else { u.v[k] *= .2; hit ||= k !== 'y'; } } if (hit) { u.v.y += 13 * dt; tmp.copy(u.p); tmp.y += Math.max(0, u.v.y) * dt; if (free(tmp, .3)) u.p.y = tmp.y; } }
    else { u.p.x += u.v.x * dt; u.p.z += u.v.z * dt; W.push(u.p, .36, 1.75); const f = W.floor(u.p.x, u.p.z, u.p.y + .55); u.p.y = u.p.y - f > .5 ? Math.max(f, u.p.y - 9 * dt) : f; }
    if (Math.hypot(u.v.x, u.v.z) > .5) { const w = u.see ? Math.atan2(pl.p.x - u.p.x, pl.p.z - u.p.z) : Math.atan2(u.v.x, u.v.z) + (mode === 'seek' ? Math.sin(clock * 1.3 + u.n) * .5 : 0); u.face += Math.atan2(Math.sin(w - u.face), Math.cos(w - u.face)) * Math.min(1, dt * 5); } }
    if (!drone && far < 1.6) { tmp.copy(u.p).sub(pl.p).setY(0); const l = tmp.length(); if (l < 1.25) { tmp.multiplyScalar(l > .05 ? 1.25 / l : 0); if (l <= .05) tmp.set(Math.sin(pl.face) * 1.25, 0, Math.cos(pl.face) * 1.25); tmp.add(pl.p).setY(u.p.y); if (free(tmp, .3)) u.p.copy(tmp); } } // at arm's length
    return away(u, far);
  }
  const away = (u, far) => { if (far > (u.rig ? 200 : 230)) quit(u); return far; }, boom = (p, r) => { puff(p, r); snd.boom?.(r > 6 ? .7 : .3); };
  const bar = (v, n) => '\u25ae'.repeat(Math.round(v * n)) + '\u25af'.repeat(n - Math.round(v * n));
  const api = {
    get active() { return !!mode; }, get mode() { return mode; }, get stars() { return stars; }, get deal() { return deal; }, get cold() { return cold; }, get need() { return 20 + stars * 8; }, get hot() { return mode === 'chase'; }, get grab() { return grab; }, get seen() { return units.some(u => u.on && u.see); }, get frozen() { return !!deal?.hold; }, get fast() { return fast; }, get nosy() { return nosy; }, get level() { return level; }, units, answer, wanted, somebody, get trail() { return trail; }, get known() { return known; }, get on() { return on; }, set on(v) { on = v; store.set('police', v); if (!v) off(true); }, clear,
    stop() { if (mode || nosy) off(true); },
    // The alarm of a relic. They have been waiting for that call.
    alarm(n) { if (!on) return false; if (swat) return true; stolen = true; wanted(n); radio = [...RUSH]; swatT = 1e9; return true; }, get stolen() { return !!mode && stolen; },
    busy() { if (!mode) return false; hint('Not while the police are after you. Lose them first.', 3); return true; },
    limit(run, dt) { if (deal) return 0; if (!mode) return 1e9; const go = run && !dry; fuel = clamp(fuel + (go ? -dt / ((out() ? 6.5 : 4) * gear.tank) : dt / 4.5 * gear.refill), 0, 1); if (fuel <= 0) dry = true; else if (fuel > .3) dry = false; const fast = out(); return snag ? 1 : slowed > 0 ? 11 : go ? held > 0 ? 34 : fast ? 1e9 : 42 : fast ? 30 : 24; },
    // You broke something: 'window', 'front' (a dozen at once) or 'tower'.
    crime(what, era, n = 1) {
      if (!on || era === 1 || era === null || stolen) return; if (swat) return add(what, n); if (!playing) return; add(what, n); const fine = () => ` The fine is up to ${percent(share(true))} of your credits.`; smashed += what === 'window' ? 1 : 2; if (what === 'tower') { swatT = Math.min(swatT, 9 + Math.random() * 6); return wanted(mode ? 3 : 2, `You brought down a tower! Every flyer in the city is on the way. ${mode ? fine().trim() : tipOff()}`); }
      if (mode) { if (stars < 3) wanted(stars + 1, (what === 'front' ? 'Half the front is gone. They are sending more.' : 'Another window. They are sending more.') + fine()); else hint(`That goes on the bill too.${fine()}`, 3.5); } else if (smashed > 1 && (warned > 0 || what === 'front')) { smashed = 0; wanted(1, `You are wanted for broken windows. ${tipOff()}`); } else { warned = 45; hint('That was somebody\u2019s window. Break another and the police will come.', 4.5); }
    },
    // Something heavy came down here. Whoever was under it needs a moment.
    fill() { fuel = 1; dry = false; }, blind(s) { let n = 0; if (mode) for (const u of units) if (u.on) { u.stun = Math.max(u.stun, s); u.see = false; n++; } grab = 0; slowed = 0; return n; },
    crush(p, r) { for (const u of units) if (u.on && u.p.distanceTo(p) < r) { u.stun = 3.6; u.see = false; } },
    get bill() { return bill; }, get share() { return share(true); }, get raid() { return raid; }, get squad() { return squad; }, get swat() { return swat; }, set swatIn(v) { swatT = v; },
    // The special unit is done with you, one way or another.
    swatOver(how) { if (!swat) return; swat = false; swatT = 80 + Math.random() * 40; if (!mode) return; grab = 0; if (how === 'down') return caught(); if (how === 'won') { stars = 1; mode = 'chase'; lose(); cold = api.need * .45; return; } unseen = 0; send(); },
    get officers() { return mode ? units.filter(u => u.on && !u.gone && u.jet?.group.visible) : []; }, // on foot or with a jetpack
    dots() { if (!mode) return []; return units.filter(u => u.on && !u.gone).map(u => ({ p: u.p, col: u.kind === 'cyber' ? '#ff5a6a' : u.kind === 'cop' || u.kind === 'bike' ? '#2a6aff' : '#8fb8ff' })); },
    threats() { return mode && !snag ? units.filter(u => u.on && !u.gone && !(u.lunge > 0) && snag?.u !== u).map(u => u.p) : []; }, get snag() { return snag; }, get slow() { return snag ? .1 : slowed > 0 && mode === 'chase' ? .45 : 1; },
    update(dt, c) { // c: W, below, hidden (somewhere they do not go), cover (Warren, underground, crowd), low, parent, env, era, idle (no other game on)
      W = c.W; under = c.below; clock += dt; playing = c.idle; cover = c.cover; hidden = c.hidden; soft = c.soft; if (slowed > 0) slowed -= dt; if (held > 0) held -= dt; if (warned > 0 && (warned -= dt) <= 0) { smashed = 0; if (!mode) none(); } if (grace > 0) grace -= dt;
      if (swat) { hud.hidden = true; return; }
      if (mode && (!c.idle || c.era === null || c.era === 1)) { if (c.era === null) hint('The years close behind you. The police stay where they were.', 5); return off(true); }
      if (!mode) { // too fast, too low, for too long
        for (const u of units) if (u.gone) { u.gone += dt; u.p.y += dt * 9; if (u.rig) u.fly = true; if (u.gone > 4) { u.gone = 0; quit(u); } } if (nosy) neighbour(dt);
        if (!on || !c.idle || c.era === 1 || c.era === null) return fast = 0;
        if (c.open && c.low && !hidden && grace <= 0 && (patrolTime += dt) >= 60) {
          patrolTime -= 60;
          const odds = goonOdds();
          if (odds.arrest && Math.random() * 100 < odds.arrest)
            return wanted(1, 'Police recognize you from the Goonz. They are coming to arrest you!');
        }
        const quick = pl.fly && pl.v.length() > FAST && c.low; fast = clamp(fast + (quick && grace <= 0 ? dt : -dt * .8), 0, 11); if (fast > 5 && told !== 'fast') { told = 'fast'; hint('You are over the limit down here. Slow down or go higher.', 3.5); } if (fast < 2 && told === 'fast') told = ''; if (fast > 9.5) { wanted(1, `You are wanted for speeding. ${tipOff()}`); } return;
      }
      if (raid && !deal) { storm(dt, c); if (swat || !mode) return; }
      if (deal) { if ((deal.left -= dt) <= 0) answer(false); if (nosy) neighbour(dt); return; }
      if (c.below !== level) { level = c.below; squad = false; trail = []; step(pl.p, true); known = id; for (const u of units) quit(u); arrive = 7; if (nosy) { nosy.jet.hide(); nosy = null; } if (mode === 'chase') lose(); }
      const see0 = cops().some(u => u.see) || units.some(u => u.on && u.see); step(pl.p); if (mode === 'chase' ? unseen < 2.6 : see0) known = id; if (focus.cloaked) { nosyT = Math.max(nosyT, 6); if (nosy && !nosy.asked) nosy.leave = true; }
      if (snag) cling(dt); if (deal || !mode) return; let near = 1e9, closest = null;
      for (const u of units) {
        if (!u.on) continue;
        hunt(u, dt);
        if ((u.kind === 'cop' || u.kind === 'cyber' || u.kind === 'bike') && u.stun <= 0 && !u.rig?.wild) {
          const gap = u.p.distanceTo(pl.p) - (u.kind === 'bike' ? .5 : 0);
          if (gap < near) { near = gap; closest = u; }
        }
      }
      const seen = units.some(u => u.on && u.see);
      if ((arrive -= dt) <= 0 && !hidden) { arrive = level ? 14 : ready ? 6 : 9; if (level) { const f = squad ? 3 : Math.min(FORCE[stars].cop, 2), u = units.find(u => u.kind === 'cop' && !u.on); if (u && cops().length < f) { const q = trail.find(q => q.p.distanceTo(pl.p) > 13), p = q?.p || around(); if (p) { u.p.copy(p); reset(u); u.i = q ? q.id - 1 : 0; u.fly = false; u.face = Math.atan2(pl.p.x - p.x, pl.p.z - p.z); } else arrive = 2; } } else if (mode === 'chase') send(); }
      if (mode === 'chase') {
        if (!level && !hidden) { // over the radio
          if (ready < 1 && (radio[0] -= dt) <= 0) { ready = 1; send(); snd.siren(); hint(stars > 1 ? 'Dispatch: motorcycles and a flying patrol car are on the way. They are as fast as your best sprint.' : 'Dispatch: a motorcycle is on the way. It is as fast as your best sprint.', 5); }
          else if (ready === 1 && stars > 1 && (radio[1] -= dt) <= 0) { ready = 2; send(); snd.alarm?.(); hint('Dispatch has called a cyber cop. They run and fly almost as fast as you can. Do not flee in a straight line.', 6); }
          if (line.add(pl.p, dt) && ready > 1) for (const u of units) if (u.on && u.kind === 'cyber' && u.rig.chance(u.p.distanceTo(pl.p))) { snd.whoosh?.(true); hint(saidMach ? 'Cyber cop going mach!' : 'That cyber cop is going mach. Turn a corner!', 2.5); saidMach = true; break; }
        }
        long += dt; if ((sirenT -= dt) <= 0) { sirenT = 4.2; snd.siren(); } unseen = seen ? 0 : unseen + dt; if (long > 45 && stars < 3) { long = 0; wanted(stars + 1, 'They have called for more.'); }
        if (snag) grab = 1; else grab = clamp(grab + (near < 2.1 && !hidden ? dt : -dt * 1.4), 0, 1.3); if (grab >= 1.25) return caught(closest); if (hidden || unseen > 4.5) return lose();
        if (!stolen && stars > 1 && !level && !hidden && seen && c.open && (swatT -= dt) <= 0) { // the ordinary police clear the air for them
          if (Math.random() < (stars > 2 ? .8 : .55)) return takeOver(); swatT = 16 + Math.random() * 14; }
      } else {
        const k = hidden ? 1.15 : cover === 'crowd' ? 1.1 : cover ? 1 : .6; cold += dt * k; found = seen ? found + dt : Math.max(0, found - dt * .7); if (found > .85) { found = 0; const u = units.find(u => u.on && u.see); if (!stolen && u?.kind === 'cop' && level && u.p.distanceTo(pl.p) < 14 && Math.random() < .5) { u.v.set(0, 0, 0); return bent(u); } return wanted(stars, 'They have seen you!'); }
        if (cold > api.need && !raid) { off(); snd.chime(); return hint('They have given up. You are clear.', 5); }
        if (!stolen && (nosyT -= dt) <= 0) { nosyT = 13 + Math.random() * 12; if (!c.riding && pl.ground && !swims(c) && Math.hypot(pl.v.x, pl.v.z) < 5.5) somebody(); else nosyT = 4; }
      }
      if (nosy) neighbour(dt);
      hud.hidden = false; const st = '\u2605'.repeat(stars) + '\u2606'.repeat(3 - stars); nearT = near; hud.textContent = (stolen ? heist.line() + '  \u00b7  ' : '') + (mode === 'chase' ? grab > .1 ? `${st}  \u00b7  THEY HAVE HOLD OF YOU  ${bar(grab / 1.25, 5)}` : `${st}  \u00b7  ${seen ? 'they can see you' : 'out of sight'}  \u00b7  boost ${bar(fuel, 5)}` : `${st}  \u00b7  ${focus.cloaked ? 'they look straight past you' : found > .1 ? 'someone is looking this way ' + bar(found / .85, 3) : hidden ? 'well hidden' : cover ? 'hiding' : 'hiding in the open'}  \u00b7  search ends ${bar(1 - clamp(cold / api.need, 0, 1), 8)}`);
    },
    draw(dt, t, cam, parent, envNow, outside) { // each frame
      place = parent; env = envNow;
      const any = units.some(u => u.on); if (!any) beams.mesh.visible = false; if (any && beams.mesh.parent !== parent) parent.add(beams.mesh); let b = 0;
      for (const u of units) {
        if (!u.on) { u.lamp.visible = false; continue; } if (u.lamp.parent !== parent) parent.add(u.lamp); const sp = u.v.length(), high = u.kind === 'drone' ? .28 : 1.95;
        if (u.kind === 'drone') { u.m.visible = outside; u.m.position.copy(u.p); u.m.position.y += .9 + Math.sin(t * 4 + u.n) * .06; u.m.rotation.set(clamp(sp * .016, 0, .5), u.face, Math.sin(t * 2.1 + u.n) * .08, 'YXZ'); u.lamp.position.copy(u.m.position); u.lamp.position.y += high; turnRotors(u.m, dt); }
        else if (u.rig) u.rig.draw(dt, t, cam, parent, env, outside, soft); else { const j = cop(u); j.p.copy(u.p); j.face = u.face; if (u.fly) flyPose(j.goal, sp, t + u.n); else { u.walk += Math.hypot(u.v.x, u.v.z) * dt * (sp > 6 ? 1.75 : 2.9); stride(j.goal, sp > .4 ? u.walk : null, t); } if (!u.fly || sp < 12) { j.goal[3] = -1.25; j.goal[4] = -.05; j.goal[5] = -.25; } j.tilt += ((u.fly ? clamp(sp / 24, 0, 1) * 1.1 : 0) - j.tilt) * Math.min(1, dt * 5); j.show(dt, parent, env); u.lamp.position.copy(u.p); u.lamp.position.y += j.tilt > .5 ? 1.5 : 1.98; }
        u.lamp.visible = true; const k = soft ? .5 : .5 + .5 * Math.sin(t * 2.6 + u.n * 1.3); u.lamp.material.color.copy(red).lerp(blue, k); u.lamp.scale.setScalar(u.kind === 'car' ? 2.6 : u.kind === 'drone' ? 1.5 : u.kind === 'bike' ? 1.2 : .9); if (u.rig) { const gap = Math.hypot(u.p.x - cam.position.x, u.p.y + 1 - cam.position.y, u.p.z - cam.position.z); u.lamp.material.opacity = clamp((gap - 2) / 7, 0, 1); if (gap < (u.kind === 'cyber' ? 1.8 : 2.6)) { if (u.m) u.m.visible = false; u.jet?.hide(); } } // nobody rides through the camera // a slow swell from red to blue, never a flash
        if (b < 13 && !u.gone && mode) { const from = eye.copy(u.p); from.y += u.kind === 'drone' ? .85 : u.kind === 'car' ? .4 : 1.25; if (u.see) dir.copy(pl.p).setY(pl.p.y + 1).sub(from); else dir.set(Math.sin(u.face), level || !u.fly ? -.14 : -.42, Math.cos(u.face)); const l = dir.length() || 1, x = from.x - cam.position.x, y = from.y - cam.position.y, z = from.z - cam.position.z, e = cam.matrixWorld.elements, ahead = -(x * e[8] + y * e[9] + z * e[10]), soften = .16 + .84 * clamp(ahead / 9, 0, 1); /* a beam from behind the camera must not tint all you see */ beams.set(b++, from, dir.divideScalar(l), u.see ? Math.min(l, 26) : level ? 11 : 17, .05, u.see ? 1.1 : level ? 1.6 : 2.6, u.see ? hot : mode === 'seek' ? amber : white, (u.see ? .42 : .34) * soften); }
      }
      if (any) { for (; b < 14; b++) beams.set(b, tmp.set(0, -900, 0), UP, 0, 0, 0, white, 0); beams.done(); beams.mesh.visible = !!mode; } if (nosy) nosy.jet.show(dt, parent, env);
    }
  };
  // Too late with the key. A drone shocks you from where it is. Anybody else dives after you, however fast you run, unless a wall or a corner is in the way.
  function missed(u, drone) {
    if (mode !== 'chase' || deal || hidden || snag || !u.on || u.gone) return; const far = u.p.distanceTo(pl.p); if (far > REACH || !sees(W, up(u.p, eye), up(pl.p, chest))) return;
    if (drone) { slowed = 2.6; u.stun = 2.4; fuel = 0; dry = true; halt(); pl.v.multiplyScalar(.25); snd.zap?.(); return hint('The drone shocks you! No boost for a moment.', 2.5); }
    u.stun = 0; u.lunge = LEAP; snd.whoosh?.(true);
  }
  // On the way through the air. True while it lasts.
  function dive(u, dt) {
    if (mode !== 'chase' || deal || hidden || snag || u.stun > 0) { u.lunge = 0; return false; } u.lunge -= dt; tmp.copy(pl.p).sub(u.p); const far = tmp.length(); if (far < 1.5) { u.lunge = 0; hold(u); return true; }
    if (u.lunge <= 0) { u.stun = .9; return false; } u.fly = pl.fly || Math.abs(tmp.y) > 1; u.v.copy(tmp).multiplyScalar(Math.min(80, pl.v.length() + 24) / far); u.face = Math.atan2(tmp.x, tmp.z); const n = Math.ceil(Math.min(u.v.length() * dt, far) / .4) || 1, l = Math.min(1, far / (u.v.length() * dt || 1)) * dt / n;
    for (let i = 0; i < n; i++) for (const k of ['x', 'y', 'z']) { tmp.copy(u.p); tmp[k] += u.v[k] * l; if (free(tmp, .3)) u.p[k] = tmp[k]; } u.p.y = Math.max(u.p.y, W.floor(u.p.x, u.p.z, u.p.y + .6)); return true;
  }
  // They have you by the pack. One more key to tear yourself loose, and if that fails too it is over.
  function hold(u) { u.lunge = 0; snag = { u, t: 0, asked: false, side: (u.p.x - pl.p.x) * Math.cos(pl.yaw) - (u.p.z - pl.p.z) * Math.sin(pl.yaw) < 0 ? -1 : 1 }; halt(); pl.v.multiplyScalar(.15); grab = 0; snd.hit?.(.6); if (!focus.prompts) { snag.asked = true; hint('They have hold of you!', 1.5); } }
  function cling(dt) {
    const s = snag, u = s.u; if (mode !== 'chase' || deal || hidden || !u.on || u.gone || u.stun > 0) { snag = null; return focus.drop(); } s.t += dt; pl.v.multiplyScalar(Math.exp(-dt * 14)); u.v.set(0, 0, 0);
    if (!s.asked) s.asked = focus.offer(1, () => {
      if (snag !== s) return; snag = null; dir.copy(pl.p).sub(u.p).setY(0); if (dir.lengthSq() < .01) dir.set(Math.sin(pl.face), 0, Math.cos(pl.face)); dir.normalize(); focus.shove(dir.x, dir.z, pl.fly ? 34 : 14, .34); grab = 0; fuel = Math.min(1, fuel + .35); dry = false; for (const e of units) if (e.on && (e === u || e.p.distanceTo(pl.p) < 12)) { e.stun = 2.4; e.lunge = 0; }
    }, { save: 'Break free!', done: 'Torn loose!', fail: 'Caught', badge: 'Break', real: ESCAPE[stars - 1], calm: .25, lose() { if (snag === s) { snag = null; caught(u); } } });
    if (s.t > 1.6 && !focus.prompt && snag === s) { snag = null; caught(u); }
  }
  const swims = c => c.swimming, tipOff = () => 'Get out of sight. The Warren and the tunnels are the best places to hide.';
  function lose() { mode = 'seek'; cold = 0; found = 0; grab = 0; nosyT = 7 + Math.random() * 7; if (level) arrive = Math.min(arrive, 7); hint(level || cover ? 'You lost them. Stay hidden until they give up.' : 'You lost them for now. Better find somewhere to hide.', 4); }
  panel.addEventListener('click', e => { const b = e.target.closest('button'); if (b) answer(b.dataset.deal === 'yes'); });
  return api;
}
