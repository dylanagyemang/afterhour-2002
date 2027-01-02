// The loft, and the two ways to fill it. Heists: nine relics, three in each era, each on a plinth somewhere in the city. Take
// one and the police come after you (js/heat.js), or armed robots in 2602, until you lose them before returning home; from another era that means through the years as well.
// Goon jobs: packages against the clock, in any era. The first is a quiet ride. From the second on somebody has talked, and the police come for what you
// carry (robots in 2602). With the Goons switched off it is an ordinary courier shift, and thieves come instead. All of it pays credits, and credits furnish the loft.
import * as THREE from 'three';
import { heistHelp, standings } from './goonz.js';
import { gear } from './shop.js';
import { opened } from './deeds.js';
import { btn, key } from './binds.js';
import { Beams, GB, clamp, glows, lerp, mat } from './core.js';
import { GOODS, buildLoft } from './loft.js';
import { drone, turnRotors } from './vehicles.js';
import { summon } from './beasts.js';
import { built } from './robots.js';
import { markMat, markQuad } from './goonmark.js';

const V = THREE.Vector3, UP = new V(0, 1, 0), YEAR = { '-1': 1982, 0: 2002, 1: 2602 }, DOTS = { '-1': '#7fd0ff', 0: '#ffd21a', 1: '#a8e85a' };
export const LOFT = { x: 70, z: -154, y: 43.55, w: 16, d: 14, h: 4.2 }; // open towards +x
const GOLD = [1, .72, .16], RED = [.9, .1, .06], WHITE = [.94, .95, .96], DARK = [.07, .08, .1], STEEL = [.55, .6, .64], WOOD = [.42, .27, .16];
/* Each about a metre tall, standing on 0. */
const RELICS = [
  { id: 'key', era: -1, name: 'Key to the city', near: [-6, 158.2, 5], where: 'top of the Halo', make(g) { g.mtx(new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0, .78, 0)); ring(g, .2, .055, GOLD); g.home(); g.box(0, .04, 0, .09, .56, .09, GOLD, .15).box(.13, .08, 0, .2, .08, .07, GOLD, .15).box(.11, .24, 0, .16, .08, .07, GOLD, .15); } },
  { id: 'tape', era: -1, name: 'First mixtape', near: [-90, .15, -50], where: 'Glass Garden', make(g) { g.box(0, .16, 0, .84, .54, .12, WHITE).box(0, .36, .062, .72, .24, .012, RED, .1).box(0, .24, .064, .5, .1, .014, DARK); for (const s of [-1, 1]) { g.mtx(new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(s * .17, .29, .07)); g.cyl(0, 0, .02, 0, .05, .05, 12, GOLD, .3); g.home(); } g.box(0, .06, 0, .5, .1, .1, STEEL); } },
  { id: 'scissors', era: -1, name: 'Opening-day scissors', near: [-168, .15, 313], where: 'the pier', make(g) { for (const s of [-1, 1]) { g.mtx(new THREE.Matrix4().makeRotationZ(s * .26).setPosition(0, .42, s * .02)); g.box(0, 0, 0, .09, .62, .03, STEEL, .1); g.box(0, -.16, 0, .05, .18, .04, RED); g.home(); g.mtx(new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(s * .13, .16, 0)); ring(g, .1, .03, RED); g.home(); } } },
  { id: 'disc', era: 0, name: 'Gold record', near: [80, 88.3, -68], where: 'SOFT RESET, on the roof', make(g) { g.mtx(new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0, .52, 0)); g.cyl(0, -.015, .015, 0, .46, .46, 40, GOLD, .25).cyl(0, -.02, .02, 0, .15, .15, 24, RED, .2).cyl(0, -.024, .024, 0, .02, .02, 10, DARK); g.home(); g.box(0, 0, 0, .4, .07, .16, DARK); } },
  { id: 'planet', era: 0, name: 'Pocket Saturn', near: [330, 48.2, -205], where: 'roof of PRISM', make(g) { g.ball(0, .55, 0, .27, 22, [.86, .8, .7], .25); g.mtx(new THREE.Matrix4().makeRotationZ(.42).setPosition(0, .55, 0)); g.lathe([[.36, 0], [.54, .004], [.54, -.004], [.36, 0]], 40, [.7, .86, 1], .5); g.home(); g.cyl(0, 0, .3, 0, .13, .03, 12, STEEL); } },
  { id: 'cat', era: 0, name: 'Lucky cat', near: [-290, 186.3, 190], where: 'roof of the Warren', make(g) { g.ball(0, .28, 0, .26, 16, WHITE, .1, 1.05).ball(0, .68, .02, .23, 16, WHITE, .1, .9); for (const s of [-1, 1]) { g.cyl(s * .13, .82, .98, 0, .075, .005, 4, RED).ball(s * .085, .71, .22, .028, 8, DARK).ball(s * .13, .06, .18, .08, 8, WHITE, .1); } g.box(0, .5, .02, .4, .05, .38, RED).ball(0, .48, .22, .05, 8, GOLD, .5).cyl(.26, .4, .86, .06, .06, .07, 8, WHITE, .1).ball(.26, .88, .06, .085, 8, WHITE, .1).box(-.02, .16, .25, .2, .26, .03, GOLD, .4); } },
  { id: 'seed', era: 1, name: 'Last cherry tree', near: [334, 48.2, -215], where: 'roof garden of PRISM', make(g) { g.cyl(0, 0, .16, 0, .24, .28, 20, STEEL).cyl(0, .16, .2, 0, .25, .25, 20, [.2, .13, .08]).cyl(0, .2, .56, 0, .03, .018, 6, WOOD); for (let i = 0; i < 9; i++) { const a = i * 2.4; g.ball(Math.sin(a) * .13, .62 + (i % 3) * .08, Math.cos(a) * .13, .085, 7, i % 3 ? [1, .62, .76] : [1, .8, .88], .3); } } },
  { id: 'core', era: 1, name: 'Shard of the planet', near: [6, 158.2, 5], where: 'top of the Halo, where it fell', make(g) { for (const [x, z, h, r, t] of [[0, 0, .98, .15, 0], [.16, .05, .6, .1, -.3], [-.15, .06, .66, .1, .28], [.02, -.16, .5, .09, .1]]) { g.mtx(new THREE.Matrix4().makeRotationZ(t).setPosition(x, 0, z)); g.lathe([[r * .7, 0], [r, h * .62], [0, h]], 5, [[.12, .03, .03], [1, .2, .06], [1, .5, .2]], .9); g.home(); } } },
  { id: 'head', era: 1, name: 'Sleeping android', near: [-160, .15, 316], where: 'the pier, over the dry sea', make(g) { g.cyl(0, 0, .22, 0, .1, .12, 12, DARK).box(0, 0, 0, .44, .08, .34, STEEL).ball(0, .56, 0, .3, 20, [.82, .86, .86], .06, 1.18); for (const s of [-1, 1]) { g.box(s * .11, .56, .265, .13, .035, .05, [.2, 1, .8], 1.4).ball(s * .3, .54, 0, .075, 10, DARK); } g.box(0, .4, .26, .1, .02, .05, DARK).box(0, .86, 0, .05, .1, .3, RED, .3); } }
];
function ring(g, R, r, c) { const p = []; for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI * 2; p.push([R + Math.cos(a) * r, -Math.sin(a) * r]); } g.lathe(p, 24, c, .15); }
const STOPS = [[-34, 40, .15, 'Halo Plaza'], [-168, 306, .15, 'the pier'], [-252, -219, .15, 'Blue Hour Park'], [-90, -50, .15, 'Glass Garden'], [-6, 6, 158.2, 'top of the Halo'], [80, -68, 88.3, 'SOFT RESET'], [-290, 188, 186.3, 'roof of the Warren'], [330, -206, 48.2, 'roof of PRISM'], [294, -131, .15, 'PRISM'], [-320, 131, .15, 'the Warren'], [24, -26, .15, 'the race pad'], [-103, 262, 20.7, 'South roofs'], [-350, -272, 20.1, 'West side'], [168, 136, .15, 'the south gardens'], [84, -148, 43.9, 'the loft terrace']];

export function words(text, colour, w, h, px, glow = 0) { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 512; c.height = Math.round(512 * h / w); x.font = `400 ${px}px Michroma,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; if (glow) { x.shadowColor = colour; x.shadowBlur = glow; } x.fillStyle = colour; for (let i = 0; i < (glow ? 3 : 1); i++) x.fillText(text, 256, c.height / 2, 480); const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: m, transparent: true, depthWrite: false, side: THREE.DoubleSide })); }
export const sees = (W, a, b) => { const d = a.distanceTo(b), n = Math.ceil(d / 1.4); for (let i = 1; i < n; i++) { const k = i / n; if (W.solid(lerp(a.x, b.x, k), lerp(a.y, b.y, k), lerp(a.z, b.z, k))) return false; } return true; };

export function createLoot(scene, world, pl, hero, store, { hint, snd, eras, tight, open, home, near3, focus, police, helpButton, crew = null }) {
  const hud = document.getElementById('race'), page = document.getElementById('loftBody'), save = store.get('loft', { credits: 0, got: [], own: [], hide: [], best: 0, heists: 0 }), keep = () => store.set('loft', save), tmp = new V(), dir = new V(), base = new THREE.Group(), stuff = new THREE.Group(), fresh = mat({ side: THREE.DoubleSide, uniforms: { uEra: { value: 0 } } }), { x: LX, z: LZ, w: LW, d: LD, h: LH } = LOFT, LY = world.floor(LX + 14, LZ, LOFT.y + 1), back = LX - LW / 2;
  base.position.set(back, LY, LZ); base.add(stuff); scene.add(base);
  const place = buildLoft(base, world, { back, LY, LZ, LW, LD, LH, dots: DOTS }); // js/loft.js
  for (const e of [-1, 0, 1]) { world.box(back + 1, LZ + e * 4.1, 1.1, 3.5, LY, LY + .95); const w = words(String(YEAR[e]), DOTS[e], 1.9, .48, 96, 14); w.position.set(.36, 3.25, e * 4.1); w.rotation.y = Math.PI / 2; base.add(w); }
  { const c = (x, z, w, d, y0, y1) => world.box(back + x, LZ + z, w, d, LY + y0, LY + y1), X = LW / 2; c(.15, 0, .3, LD, 0, LH); for (const s of [-1, 1]) { c(X, s * (LD / 2 - .15), LW, .3, 0, LH); c(LW - .15, s * (LD / 2 - 1.75), .3, 3.5, 0, LH); } c(X, 0, LW + .8, LD + .8, LH, LH + .42); c(13.6, -5.9, 2.1, .9, 0, 1); }
  const goods = GOODS.map(q => { let m; if (q.sign) { m = words(q.sign, '#ff5fae', 9, 2, 78, 26); m.position.set(LW + .1, LH + 1.35, 0); m.rotation.y = Math.PI / 2; } else { const k = place.kit(); q.make(k); m = place.pack(k); if (q.bulbs) m.add(glows(q.bulbs.map(([x, y, z]) => [x, y, z, '#ffb870', 1.3]))); } m.visible = false; stuff.add(m); const cols = (q.solid || []).map(([x, z, w, d, h]) => world.add({ x: back + x, z: LZ + z, hx: w / 2, hz: d / 2, y0: -99, y1: -98, h })); return { ...q, m, cols }; });
  function furnish() { for (const q of goods) { q.m.visible = save.own.includes(q.id) && !save.hide.includes(q.id); for (const c of q.cols) { c.y0 = q.m.visible ? LY : -99; c.y1 = q.m.visible ? LY + c.h : -98; } } }
  furnish();

  /* ---- relics on their plinths ---- */
  const relics = RELICS.map((r, i) => { const g = new GB(); r.make(g); const m = g.mesh(fresh), stand = new THREE.Group(), p = new GB(); p.box(0, 0, 0, .95, .14, .95, DARK).box(0, .14, 0, .72, .78, .72, WHITE).box(0, .92, 0, .8, .05, .8, DARK).box(0, .84, 0, .74, .03, .74, new THREE.Color(DOTS[r.era]).toArray(), 1.5); const sign = words(r.name, DOTS[r.era], 2.6, .36, 44, 2); sign.position.y = 2.35; stand.add(p.mesh(fresh), sign); stand.visible = false; scene.add(stand, m); return { ...r, i, m, stand, sign, at: null }; });
  function settle(r) { // a level place with room round it, as near as can be to where it should be
    const [x, y, z] = r.near; for (let d = 0; d < 12; d += .7) for (let k = 0; k < (d ? 12 : 1); k++) { const a = k / 12 * Math.PI * 2 + d, X = x + Math.sin(a) * d, Z = z + Math.cos(a) * d, f = world.floor(X, Z, y + .8); let ok = Math.abs(f - y) < 1.2; for (let j = 0; ok && j < 8; j++) { const b = j / 8 * Math.PI * 2, u = X + Math.sin(b) * 1.1, v = Z + Math.cos(b) * 1.1; ok = Math.abs(world.floor(u, v, f + .3) - f) < .12 && !world.solid(u, f + .8, v) && !world.solid(u, f + 1.8, v); } if (ok) return r.at = new V(X, f, Z); } return r.at = new V(x, y, z);
  }
  /* ---- drones ---- */
  const drones = [0, 1, 2, 3].map(n => { const m = drone('hunter', fresh); m.visible = false; scene.add(m); return { n, m, p: new V(), v: new V(), want: new V(), on: false, stun: 0, think: 0, sees: false, face: 0, up: 0 }; }), beams = new Beams(12), hotC = new THREE.Color('#ff3a1c'), dimC = new THREE.Color('#ffb060'), mark = new THREE.Color('#4fe0ff'); beams.mesh.visible = false; scene.add(beams.mesh);
  const parcel = (() => { const g = new GB(); g.box(0, 0, 0, .56, .42, .44, [.76, .54, .32]).box(0, .425, 0, .57, .005, .1, [.95, .9, .8], .1).box(0, .1, .222, .22, .16, .004, WHITE, .2); const m = g.mesh(fresh), q = new GB(); for (const z of [1, -1]) markQuad(q, 0, .22, z * .226, z > 0 ? 0 : Math.PI, .46, .19, 'tag'); m.add(m.userData.mark = q.mesh(markMat())); m.visible = false; scene.add(m); return m; })();
  // What the visor makes of the next stop: the frame of a crate, seen through every wall. Full while the package waits there, empty where it has to go.
  const scan = (() => { const g = new THREE.Group(), lit = (o, c = '#8ff2ff') => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending }), bars = new GB(), w = .5, r = .022; for (const a of [-w, w]) for (const b of [-w, w]) bars.box(a, -w, b, r, 1, r, WHITE).box(0, a - r / 2, b, 1, r, r, WHITE).box(a, b - r / 2, 0, r, r, 1, WHITE); const plain = m => { m.frustumCulled = false; m.renderOrder = 9; return m; }; g.add(plain(new THREE.Mesh(bars.mesh(fresh).geometry, lit(.85))), plain(new THREE.Mesh(new THREE.BoxGeometry(.56, .42, .44), lit(.3, '#ffd36b')))); g.visible = false; scene.add(g); return g; })();
  // Flying robots with a gun: the unit's in 2002, and in 2602 whatever is still switched on. They keep their distance, take aim and fire.
  const boltC = new THREE.Color('#ff6a2a'), bolts = Array.from({ length: 6 }, () => ({ p: new V(), v: new V(), left: 0 })), AIM = .6, BOLT = 44;
  const body = (d, robot) => { d.m.visible = false; if (robot && built()) { if (!d.bot) { d.bot = summon('hornet', 'law'); d.shell = new THREE.Group(); d.shell.add(d.bot.mesh); scene.add(d.shell); } d.bot.wear(eras.to === 1 ? 'wild' : 'law'); d.bot.reset(); d.m = d.shell; d.robot = true; } else { d.m = d.drone ||= d.m; d.robot = false; } d.robotic = robot; d.aim = 0; d.wait = 2 + d.n * .8; };
  for (const d of drones) d.drone = d.m;
  let law = false; // the police are after the relic: js/heat.js does the chasing
  let mode = null, shock = 0, relic = null, grip = 3, hot = false, calmT = 0, wave = 0, soon = 0, crossed = false, hitT = 0, fuel = 1, dry = false, was = new V(), trail = [], ctx = {}, drop = null, shift = null, spin = 0, away = 0;
  const free = (W, p) => !W.solid(p.x, p.y, p.z) && !W.solid(p.x + .4, p.y, p.z) && !W.solid(p.x - .4, p.y, p.z) && !W.solid(p.x, p.y, p.z + .4) && !W.solid(p.x, p.y, p.z - .4) && p.y > W.floor(p.x, p.z, p.y) + .3;
  const inside = p => p.y > LY - .5 && p.y < LY + LH && Math.abs(p.x - LX) < LW / 2 && Math.abs(p.z - LZ) < LD / 2;
  const arrived = p => p.y > LY - .5 && p.y < LY + 8 && p.x > back - 1 && p.x < back + LW + 6 && Math.abs(p.z - LZ) < LD / 2 + 1; // the roof and the terrace count as home
  // Whoever answers the alarm: the police of 1982 and 2002, with robots along if you have made a name for yourself, and the robots alone in 2602.
  function alarm(far) {
    const e = eras.to, known = save.heists > 3, late = wave > 0; if (e < 1 && police()?.alarm(known && late ? 3 : 2)) { law = true; if (e === 0 && (known || late)) send(known && late ? 3 : 2, far, true); return true; }
    send(e === 1 ? (known || late ? 4 : 3) : 4, far, true); return false;
  }
  function send(n, far, robot = false) { // out of the sky, all round you
    for (const b of bolts) b.left = 0; for (const d of drones) body(d, robot);
    hot = true; calmT = 0; trail.length = 0; let made = 0; for (const d of drones) { d.on = made < n; if (!d.on) { d.m.visible = false; continue; } made++; const a = Math.random() * 6.28; let ok = false; for (let k = 0; k < 24 && !ok; k++) { d.p.set(pl.p.x + Math.sin(a + k * 2.4) * far, pl.p.y + 9 + k * 1.5, pl.p.z + Math.cos(a + k * 2.4) * far); ok = free(world, d.p); } d.v.set(0, 0, 0); d.stun = .9 + d.n * .35; d.sees = false; d.think = d.n * .05; d.up = 0; }
  }
  const recall = () => { hot = false; away = 3; for (const d of drones) d.sees = false; for (const b of bolts) b.left = 0; }, clear = () => { recall(); if (law) { law = false; police().stop(); } };
  function put() { if (relic) { relic.held = false; relic.m.scale.setScalar(1); scene.add(relic.m); } relic = null; }
  function stop(quiet) { if (!mode) return; put(); mode = null; shift = null; drop = null; clear(); hud.hidden = true; parcel.visible = false; scene.add(parcel); beams.mesh.visible = false; if (!quiet) hint('You let it go. It is back on its plinth.', 2.5); }
  const jobs = { bounty: 'Catch a bounty', duel: 'Win a Pit 1v1', courier: 'Deliver a Goon package' };
  const heldRelic = () => relics.find(r => r.id === save.deal?.id);
  if (save.deal && (!heldRelic() || save.got.includes(save.deal.id) || !Array.isArray(save.deal.done))) delete save.deal;
  const owes = job => !!heldRelic() && !save.deal.done.includes(job);
  let called = false, diversion = 0;
  const chased = () => law || hot || police()?.active;
  const canCall = () => (crew?.fame?.() ?? 0) >= 10;
  const goalText = () => at() !== 0 ? 'Return to 2002' : drop ? 'Goon drop at ' + drop.name + ' ' + meters(drop.at) : 'Loft ' + meters(door);
  const helpText = () => diversion > 0 ? 'Diversion ' + Math.ceil(diversion) + 's' : called ? 'Help used' : canCall() ? near3('Jobs for help', key('jobs') + ' for help', (helpButton?.() || 'Jobs') + ' for help') : 'Help at 10 popularity';
  // A successful dodge costs grip even during the cooldown for enemy hits.
  function dodged() {
    if (!relic || mode !== 'carry') return;
    grip--;
    if (grip > 0) {
      hint('Dodge cost 1 grip. ' + grip + ' left.', 2);
      return;
    }
    const name = relic.name;
    stop(true);
    hint('You lost your grip. The ' + name + ' is back on its plinth.', 5);
  }
  function callHelp(side) {
    if (!relic || !chased() || called || !canCall()) return;
    called = true;
    const help = heistHelp(standings(store).rank);
    diversion = side === 'allies' ? 12 : help.seconds;
    if (side === 'allies' && Math.random() < help.intercept) {
      const [x, z, y, name] = STOPS[Math.hypot(pl.p.x + 34, pl.p.z - 40) < 85 ? 2 : 0];
      drop = { name, at: settle({ near: [x, y, z] }).clone() };
      hint(`The Goons intercepted your call! Lose the pursuit and leave the relic at ${name} in 2002. They want three jobs for its return.`, 8);
    } else hint(`${side === 'allies' ? 'Your allies' : 'The Goons'} drew them away for ${diversion} seconds. Run and hide!`, 5);
    snd.chime();
  }
  function handoff() {
    save.deal = { id: relic.id, done: [] };
    keep(); stop(true); snd.chime();
    hint('The Goons have the relic. Catch a bounty, win a Pit 1v1 and deliver a package. Open Heists and jobs to track them.', 9);
  }
  function complete(job) {
    if (!owes(job) || !Object.hasOwn(jobs, job)) return;
    const r = heldRelic();
    save.deal.done.push(job);
    if (Object.keys(jobs).every(k => !owes(k))) {
      delete save.deal;
      reward(r);
    } else {
      keep();
      hint(`Goons - ${save.deal.done.length}/3 done. Still owed: ${Object.keys(jobs).filter(owes).map(k => jobs[k]).join(', ')}.`, 6);
    }
  }
  function take(r) {
    if (mode || save.got.includes(r.id)) return;
    if (heldRelic()) return hint('Finish the three Goon jobs first. See Heists and jobs.', 4);
    called = false; diversion = 0; drop = null;
    mode = 'carry'; relic = r; r.held = true; grip = 3; fuel = 1; dry = false; wave = 0; soon = 0; crossed = false; hitT = shock = 0; was.copy(pl.p); hud.hidden = false; hero.add(r.m); r.m.position.set(0, .02, .46); r.m.rotation.set(0, 0, 0); r.m.scale.setScalar(.62); snd.alarm?.(); const cops = alarm(34), them = cops ? 'the police' : 'the robots';
    hint(`${r.name} is fragile. No flight boost. Run and lose them first. ${helpText()}. You set off the alarm${cops ? ', and every patrol nearby heard it' : ''}. ${r.era ? near3(`Lose ${them}, then tap Era until you are back in 2002.`, `Lose ${them}, then press ${key('era')} until you are back in 2002.`, `Lose ${them}, then ${btn('era') || btn('sky') ? `${btn('era') ? 'press ' + btn('era') : 'hold ' + btn('sky')} until you are back in 2002` : 'use Era in the menu to get back to 2002'}.`) : 'Get it home to the loft.'} ${cops ? 'They cannot follow you into clubs or trains.' : 'They cannot follow you into clubs, tunnels or trains.'}`, 7);
  }
  function deliver() {
    const r = relic; put(); mode = null; clear(); hud.hidden = true; reward(r);
  }
  function reward(r) {
    const pay = r.era ? 250 : 150; save.got.push(r.id); save.credits += pay; save.heists++; keep(); snd.chime(); snd.cheer?.(.4);
    hint(save.got.length === relics.length ? `${r.name} is home. That is all nine. The loft is complete.` : `${r.name} is home. ${pay} credits. ${relics.length - save.got.length} relics to go.${opened(store, 'heists')}`, 7);
  }
  /* ---- courier shifts ---- */
  function nextStop(from) { const list = STOPS.filter(s => { const d = Math.hypot(s[0] - from.x, s[1] - from.z); return d > 80 && d < 330; }), s = list[Math.random() * list.length | 0], q = settle({ near: [s[0], s[2], s[1]] }).clone(); return { at: q, name: s[3], far: q.distanceTo(from) }; }
  function courier() {
    stop(true); mode = 'shift'; grip = 3; fuel = 1; dry = false; was.copy(pl.p); hitT = shock = 0; soon = 0; hud.hidden = false; drop = nextStop(pl.p); shift = { time: 22 + drop.far / 15, holding: false, n: 0, pay: 0, goons: owes('courier') || !!crew?.on(), told: false, runs: 0 }; parcel.userData.mark.visible = shift.goons;
    hint(shift.goons ? 'The Goons: \u201cPick up at the blue light. Drop it at the next one. No questions.\u201d Every drop adds time, a little less each round.' : 'Courier shift. Pick up at the blue light, drop off at the next. Every delivery adds time, a little less each round.', 6);
  }
  const pace = () => 21.5 + Math.min(14, shift.n * 1.2); // metres a second you have to keep up: more with every parcel
  // Somebody has talked. How many come depends on how many packages you have run: one star, then two, then three with robots along.
  function tipped() {
    const e = eras.to, n = shift.n; grip = 3; shift.told = true; if (e < 1 && police()?.alarm(n < 2 ? 1 : n < 4 ? 2 : 3)) { law = true; shift.time += 5; if (e === 0 && n > 3) send(Math.min(3, n - 3), 34, true); return true; }
    send(Math.min(4, n + (e === 1 ? 1 : 0)), 34, true); return false;
  }
  function arrive() {
    if (!shift.holding) { shift.holding = true; hero.add(parcel); parcel.position.set(0, -.12, .5); parcel.visible = true; drop = nextStop(pl.p); shift.time += drop.far / pace(); snd.chime(); if (shift.goons) { const cops = shift.n > 0 && tipped(); if (shift.told) snd.alarm?.(); hint(!shift.n ? `Package for ${drop.name}. Nobody is looking for this one.` : cops ? `Package for ${drop.name}. Somebody talked: the police want it! Three pulls and they have it.` : `Package for ${drop.name}. Somebody talked: armed robots are after it!`, shift.n ? 4.5 : 3); return; }
      hint(`Parcel for ${drop.name}.${shift.n === 1 ? ' Watch out, thieves about.' : ''}`, 3); if (shift.n >= 1) send(Math.min(4, shift.n), 34); return; }
    const cops = law, chased = law || shift.told && hot, extra = chased ? 12 + Math.min(4, shift.n) * 4 : 0; shift.n++;
    store.set('courierDrops', store.get('courierDrops', 0) + 1);
    if (shift.goons) store.set('goonPackages', store.get('goonPackages', 0) + 1);
    const pay = Math.round((14 + drop.far / 12 + shift.n * 5) * (shift.goons ? 1.25 : 1)) + extra; shift.pay += pay; if (shift.told) shift.runs++; shift.told = false; shift.holding = false; parcel.visible = false; clear();
    if (shift.goons && owes('courier')) { endShift('Goon delivery complete'); complete('courier'); return; }
    drop = nextStop(pl.p); shift.time += 4 + drop.far / pace(); snd.chime(); hint(shift.goons ? `${chased ? `They take it, and it was never here. The ${cops ? 'police have' : 'robots have'} nothing on you.` : 'The Goons take it without a word.'} ${pay} credits. Next package: ${drop.name}.` : `Delivered. ${pay} credits. Next parcel is at ${drop.name}.`, 4);
  }
  function endShift(why = 'Time is up', lost = false) { const { n, pay, goons, runs } = shift, word = !goons ? '' : lost ? crew.lost() : n ? crew.done(n, Math.min(6, runs)) : '', thing = goons ? 'package' : 'parcel', best = n > save.best; save.credits += pay; if (best) save.best = n; keep(); stop(true); hint(`${why}. ${n} ${thing}${n === 1 ? '' : 's'}, ${pay} credits.${best && n ? ' Your longest run yet!' : ''}${word}`, 7); }

  // One of them has you. True if that was the end of it.
  function struck(d) {
    hitT = 2.4; dir.copy(pl.p).sub(d.p).setY(0).normalize(); pl.v.addScaledVector(dir, 7); if (pl.fly) pl.v.y -= 4; for (const e of drones) { e.stun = 2.3; e.v.copy(e.p).sub(pl.p).setLength(9); e.want.copy(e.v).multiplyScalar(.4); } snd.zap?.();
        if (mode === 'carry') { grip--; if (grip <= 0) { const r = relic; stop(true); hint(`The ${d.robotic ? 'robots' : 'drones'} have the ${r.name.toLowerCase()}. It is back on its plinth${eras.to === r.era ? '' : ' in ' + YEAR[r.era]}.`, 6); return true; } hint(grip === 2 ? 'Hit! Two more and they have it.' : 'Hit again! Hold on tight.', 2.5); } else { shift.time -= 6; hint(shift.goons ? 'They tear at the package! That cost you six seconds.' : 'Thieves! That cost you six seconds.', 2); }
  }
  // Too late with the key: it shoots, and running does not help. Only a wall between you does.
  function missed(d, W) { if (!hot || !mode || hitT > 0 || !d.on || ctx?.hidden || d.p.distanceTo(pl.p) > 22 || !sees(W, d.p, tmp.copy(pl.p).setY(pl.p.y + 1.1))) return; shock = 1.6; fuel = 0; dry = true; pl.v.multiplyScalar(.3); struck(d); }
  // It hangs back a moment and a red line shows where it aims. The bolt goes where you were heading, so change direction.
  function shoot(d, dt, far, hidden) {
    if (d.stun > 0 || !d.sees || hidden || far < 7 || far > 46) { d.aim = 0; d.wait = Math.max(d.wait, .5); return; } if (d.aim > 0) { d.v.multiplyScalar(Math.exp(-dt * 2)); if ((d.aim -= dt) > 0) return; d.aim = 0; d.wait = 2.4 + Math.random() * 1.8; const b = bolts.find(b => b.left <= 0); if (!b) return; b.p.copy(d.p); tmp.copy(pl.p).setY(pl.p.y + 1).addScaledVector(pl.v, Math.min(1, far / BOLT) * .85); b.v.copy(tmp).sub(d.p).setLength(BOLT); b.left = 1.5; d.shots = (d.shots || 0) + 1; snd.zap?.(); return; }
    if ((d.wait -= dt) <= 0 && !drones.some(e => e !== d && e.on && e.aim > 0)) d.aim = AIM;
  }
  function fire(dt, W, hidden) {
    for (const b of bolts) { if (b.left <= 0) continue; b.left -= dt; const n = Math.ceil(BOLT * dt / .7); for (let i = 0; i < n && b.left > 0; i++) { b.p.addScaledVector(b.v, dt / n); if (W.solid(b.p.x, b.p.y, b.p.z)) b.left = 0; else if (!hidden && hitT <= 0 && b.p.distanceTo(tmp.copy(pl.p).setY(pl.p.y + 1)) < 1.1) { b.left = 0; hitT = 1; shock = Math.max(shock, .8); fuel = Math.max(0, fuel - .4); pl.v.multiplyScalar(.55); snd.hit?.(.5); hint('Shot! That costs you speed and boost.', 1.8); } } }
  }
  function hunt(dt, t, W, hidden) { // the drones
    if (focus.cloaked) hidden = true; dt *= focus.rate;
    if (!trail.length || trail[0].distanceToSquared(pl.p) > 9) { trail.unshift(pl.p.clone().setY(pl.p.y + 1)); if (trail.length > 40) trail.pop(); }
    const foot = !pl.fly; let any = false, close = 1e9; hitT -= dt;
    for (const d of drones) {
      if (!d.on) continue; const far = d.p.distanceTo(pl.p); close = Math.min(close, far); tmp.copy(pl.p).setY(pl.p.y + 1.1);
      if ((d.think -= dt) <= 0) {
        d.think = .13 + Math.random() * .05; d.sees = d.stun <= 0 && !hidden && far < 130 && sees(W, d.p, tmp); let to = null, ring = Math.min(far * .25, 5);
        if (d.sees) to = tmp.clone().addScaledVector(pl.v, Math.min(.45, far / 60)).add(dir.set(Math.sin(d.n * 2.1 + t) * ring, ring * .3, Math.cos(d.n * 2.1 + t) * ring));
        else if (!hidden) { to = trail.find(q => q.distanceToSquared(d.p) > 4 && sees(W, d.p, q)); if (!to && far > 12) to = new V(d.p.x, Math.max(d.p.y, pl.p.y) + 14, d.p.z); }
        const sp = d.stun > 0 ? 0 : foot ? 8.9 + clamp(far * .13, 0, 10) : d.robot ? 21.5 + clamp((far - 16) * .3, 0, 17) : 21 + clamp((far - 18) * .28, 0, 16); if (to) d.want.copy(to).sub(d.p).normalize().multiplyScalar(d.sees ? sp : sp * .8); else d.want.multiplyScalar(.6);
      }
      if (d.robotic) shoot(d, dt, far, hidden); if (d.stun > 0) d.stun -= dt; any = any || d.sees; d.v.lerp(d.want, 1 - Math.exp(-dt * 2.6)); let hit = false; for (const k of ['x', 'y', 'z']) { tmp.copy(d.p); tmp[k] += d.v[k] * dt; if (free(W, tmp)) d.p[k] = tmp[k]; else { d.v[k] = 0; hit = true; } } if (hit) { d.v.y += 14 * dt; tmp.copy(d.p); tmp.y += d.v.y * dt; if (free(W, tmp)) d.p.y = tmp.y; }
      if (d.sees && far < 4.4 && hitT <= 0 && d.stun <= 0 && !d.asked) { d.asked = true; focus.offer(.33, best => { if (!hot) return; const s = Math.random() < .5 ? -1 : 1; dir.copy(pl.p).sub(d.p).setY(0).normalize(); focus.shove(dir.x * .7 + dir.z * s, dir.z * .7 - dir.x * s, pl.fly ? 34 : 14, .34); hitT = Math.max(hitT, 1); for (const e of drones) { e.stun = best ? 3.2 : 2.3; e.v.multiplyScalar(-.4); e.want.copy(e.v); } dodged(); }, { calm: .2, lose: () => missed(d, W) }); } else if (far > 9) d.asked = false;
      if (!hidden && !focus.prompt && hitT <= 0 && d.stun <= 0 && d.p.distanceTo(tmp.copy(pl.p).setY(pl.p.y + 1)) < 1.5) {
        if (struck(d)) return;
      }
    }
    fire(dt, W, hidden);
    calmT = any || close < 14 && !hidden ? 0 : calmT + dt; if (calmT > (hidden ? 3.5 : 5.5) && mode === 'carry') { recall(); if (law) return; soon = wave < 1 ? 16 : 0; wave++; hint(relic.era && eras.to ? `You lost them. Now back to 2002.` : 'You lost them. ' + goalText(), 4); }
  }
  // The robot's own way of moving, told what the fights tell it (js/robots.js).
  function moves(d, dt) { const a = d.act ||= { kind: 'hornet', swat: true, p: d.p, v: d.v, stay: AIM, mark: new V() }; a.face = d.face; a.st = d.stun > 0 && hot ? 'hurt' : d.aim > 0 ? 'wind' : 'chase'; a.t = d.aim > 0 ? AIM - d.aim : 0; a.mark.copy(pl.p); d.bot.play(a, dt, 1); }
  const at = () => eras.on ? null : eras.to, meters = p => Math.round(pl.p.distanceTo(p)) + ' m', door = new V(back + LW + 1, LY, LZ), desk = new V(back + 13.6, LY, LZ - 4.9), bar = (v, n) => '\u25ae'.repeat(Math.round(v * n)) + '\u25af'.repeat(n - Math.round(v * n));
  const clock = () => `${Math.floor(shift.time / 60)}:${String(Math.floor(shift.time % 60)).padStart(2, '0')}`, job = () => `${shift.holding ? 'To' : shift.goons ? 'Package at' : 'Parcel at'} ${drop.name}  \u00b7  ${meters(drop.at)}  \u00b7  ${clock()}${law ? `  \u00b7  grip ${bar(grip / 3, 3)}` : ''}  \u00b7  ${shift.n} done, ${shift.pay} cr`;
  const api = {
    complete, quit() { mode === 'shift' ? endShift('You call it a day') : stop(); },
    get destination() { return relic && !chased() && at() === 0 ? drop?.at || door : null; },
    get active() { return !!mode; }, get mode() { return mode; }, get hot() { return hot; }, get wanted() { return law; }, bolts,
    // What the police do with it: one pull costs a grip. True if it is gone.
    heist: { dodged, pulled() { if (hitT > 0) return false; grip--; hitT = 2.4; snd.zap?.(); if (grip > 0) { hint(grip === 2 ? 'They pull at it! Two more and they have it.' : 'Again! Hold on tight.', 2.5); return false; } law = false; if (mode === 'shift') { endShift('The police have the package', true); return true; } const r = relic; stop(true); hint(`The police have the ${r.name.toLowerCase()}. It is back on its plinth${eras.to === r.era ? '' : ' in ' + YEAR[r.era]}.`, 6); return true; }, line: () => mode === 'shift' ? job() : !relic ? '' : `${relic.name}  \u00b7  Escape - ${helpText()}  \u00b7  grip ${bar(grip / 3, 3)}` }, get seen() { return hot && drones.some(d => d.on && d.sees); }, get relic() { return relic; }, get holding() { return !!relic || !!shift?.holding; }, get grip() { return grip; }, get shift() { return shift; }, get drop() { return drop; }, relics, drones, save, goods, door, inside, room: place.room, stop, take, courier, arrive, settle, base,
    // Nothing else can start while your hands are full.
    busy() { if (!mode) return false; hint(mode === 'shift' ? 'Finish the job first, or end it from the loft page in the menu.' : drop ? 'The Goons want the relic. Lose pursuit and reach the drop in 2002.' : 'Your hands are full. Take it home first, or let go of it from the loft page in the menu.', 3.5); return true; },
    limit(run, dt, low) { if (!mode) return 1e9; if (relic && pl.fly) return shock > 0 ? 12 : 21; if (law && !shock) return run ? 54 : 1e9; const go = run && !dry; fuel = clamp(fuel + (go ? -dt / (3.4 * gear.tank) : dt / 4.5 * gear.refill), 0, 1); if (fuel <= 0) dry = true; else if (fuel > .35) dry = false; return shock > 0 ? 12 : go ? 38 : 23; }, get slow() { return mode && shock > 0 ? .5 : 1; },
    fill() { fuel = 1; dry = false; }, blind(s) { let n = 0; if (hot) for (const d of drones) if (d.on) { d.stun = Math.max(d.stun, s); d.sees = false; n++; } return n; },
    near(p) { if (mode || eras.on) return null; if (p.distanceTo(desk) < 2 && at() === 0) return { desk: true, label: 'Heists and jobs' }; for (const r of relics) if (r.stand.visible && r.at && p.distanceTo(r.at) < 2.3) return { relic: r, label: 'Take the ' + r.name.toLowerCase() }; return null; },
    use(q) { q.desk ? open() : take(q.relic); },
    pay(n) { save.credits = Math.max(0, save.credits + n); keep(); }, // money from other places, or gone to them
    dots() { const o = []; if (api.destination) o.push({ p: api.destination, col: '#ffd21a' }); if (shift && drop) o.push({ p: drop.at, col: '#4fe0ff' }); if (hot) for (const d of drones) if (d.on) o.push({ p: d.p, col: '#ff3a1c' }); if (!mode && !eras.on) for (const r of relics) if (r.stand.visible && r.at) o.push({ p: r.at, col: DOTS[r.era] }); return o; },
    update(dt, t, c) { // c: W, hidden (indoors, below or on a train), playing
      ctx = c; if (shock > 0) shock -= dt; if (!hot && hitT > 0) hitT -= dt; if (!mode) return; const p = pl.p; if (Math.hypot(p.x - was.x, p.z - was.z) > 45 && Math.hypot(p.x, p.z) < 700 && Math.hypot(was.x, was.z) < 700) { was.copy(p); if (mode === 'shift') return endShift(shift.goons ? 'No short cuts on a job' : 'No short cuts on a shift'); const r = relic; stop(true); return hint(`The ${r.name.toLowerCase()} stays behind when you travel by map. It is back on its plinth.`, 5); } was.copy(p);
      if (eras.on) { law = false; if (hot) recall(); crossed = true; soon = 0; } else if (crossed && mode === 'carry') { crossed = false; if (eras.to !== relic.era) { soon = 3.2; wave = 0; } }
      if (law && !police().active && mode === 'shift') { law = false; if (hot) recall(); hint(`You lost them. Now get it to ${drop.name}.`, 3.5); }
      if (law && !police().active) { law = false; if (hot) recall(); soon = wave < 1 ? 16 : 0; wave++; hint(relic.era && eras.to ? 'You lost them. Now back to 2002.' : 'You lost them. ' + goalText(), 4); }
      if (soon > 0 && !hot && !law && !c.hidden && !eras.on && (soon -= dt) <= 0) { soon = 0; { const cops = alarm(42); snd.alarm?.(); hint(eras.to === relic?.era ? 'They found you again.' : cops ? 'The police of this year know about it too!' : 'They came through the years after you!', 3.5); } }
      if (relic && diversion > 0) {
        diversion = Math.max(0, diversion - dt);
        if (law) police().blind(.4);
        api.blind(.4);
      }
      if (hot) hunt(dt, t, c.W, c.hidden); if (!mode) return;
      if (mode === 'carry') {
        if (api.destination && !c.hidden && drop && p.distanceTo(drop.at) < 3) return handoff();
        if (api.destination && !drop && arrived(p)) return deliver();
        hud.hidden = false;
        hud.textContent = `${relic.name}  \u00b7  ${chased() ? 'Escape - ' + helpText() : goalText()}  \u00b7  grip ${bar(grip / 3, 3)}  \u00b7  fragile ? no flight boost${hot ? c.hidden ? '  \u00b7  hiding' : focus.cloaked ? '  \u00b7  unseen' : '  \u00b7  chased' : ''}`;
      } else {
        shift.time -= dt; if (shift.time <= 0) return endShift(); if (Math.hypot(p.x - drop.at.x, p.z - drop.at.z) < 3 && Math.abs(p.y - drop.at.y) < 3 && !c.hidden) arrive();
        if (!shift) return;
        hud.textContent = `${job()}  \u00b7  boost ${bar(fuel, 5)}`;
      }
    },
    draw(dt, t, cam, surface, eyes) { // eyes: you look through the visor
      scan.visible = !!(eyes && surface && drop && mode === 'shift'); if (scan.visible) { const far = drop.at.distanceTo(cam.position), k = clamp(far / 16, 1.15, 9); scan.position.copy(drop.at); scan.position.y += .2 + k * .5; scan.scale.setScalar(k); scan.rotation.y = t * .5; scan.children[1].visible = !shift.holding; }
      spin += dt; const now = at(), here = surface && Math.abs(eras.at) < .5; stuff.visible = Math.abs(eras.at) < .5; base.visible = surface; if (surface) place.light(cam, stuff.visible && goods[5].m.visible ? 1 : 0); if (goods[5].m.visible) { goods[5].m.position.set(8, 0, 0); goods[5].m.rotation.y = spin * .4; }
      for (const r of relics) {
        const got = save.got.includes(r.id), out = !got && !r.held && r !== heldRelic() && now === r.era && surface; if (out && !r.at) settle(r); r.stand.visible = out && r.at.distanceTo(cam.position) < 420; if (r.held) { r.m.visible = true; continue; }
        r.m.visible = r.stand.visible || (got && here); if (r.m.material !== (got && here ? place.M.p : fresh)) r.m.material = got && here ? place.M.p : fresh; if (got) r.m.position.set(back + 1, LY + 1, LZ + r.era * 4.1 + (relics.filter(q => q.era === r.era).indexOf(r) - 1) * 1.15), r.m.rotation.y = Math.PI / 2; else if (out) { r.stand.position.copy(r.at); r.sign.quaternion.copy(cam.quaternion); r.m.position.set(r.at.x, r.at.y + 1.05 + Math.sin(t * 1.3 + r.i) * .05, r.at.z); r.m.rotation.y = t * .5 + r.i; }
      }
      if (away > 0 && !hot) { away -= dt; for (const d of drones) if (d.on) { d.p.y += dt * 16; d.p.x += Math.sin(d.n * 2) * dt * 6; if (away <= 0) d.on = false; } }
      let b = 0; for (const d of drones) { d.m.visible = d.on && surface; if (!d.m.visible) continue; dir.copy(hot ? pl.p : d.p).sub(d.p); const w = hot ? Math.atan2(dir.x, dir.z) : d.face; d.face += Math.atan2(Math.sin(w - d.face), Math.cos(w - d.face)) * Math.min(1, dt * 6); if (d.robot) moves(d, dt); else turnRotors(d.m, dt); d.m.position.copy(d.p); d.m.position.y += Math.sin(t * 5 + d.n) * .06; d.m.rotation.set(clamp(Math.hypot(d.v.x, d.v.z) * .016, 0, .5), d.face, Math.sin(t * 2.3 + d.n) * .08, 'YXZ'); if (hot && b < 4) { tmp.copy(pl.p).setY(pl.p.y + .9).sub(d.p); const l = tmp.length(); beams.set(b++, d.m.position, tmp.divideScalar(l || 1), d.sees ? Math.min(l, 26) : 9, .05, d.aim > 0 ? .1 : d.sees ? 1.1 : 1.6, d.sees ? hotC : dimC, d.aim > 0 ? .95 : d.sees ? .5 : .28); } }
      for (; b < 4; b++) beams.set(b, tmp.set(0, -900, 0), UP, 0, 0, 0, hotC, 0);
      const goal = mode === 'shift' ? drop.at : api.destination; if (goal) { tmp.copy(goal).y -= .1; beams.set(4, tmp, UP, 60, 1.5, .9, mark, .3); beams.set(5, tmp, UP, 34, .16, .12, mark, .9); } else for (const k of [4, 5]) beams.set(k, tmp.set(0, -900, 0), UP, 0, 0, 0, mark, 0);
      bolts.forEach((b, i) => { if (b.left > 0) beams.set(6 + i, b.p, dir.copy(b.v).multiplyScalar(-1 / BOLT), 2.6, .22, .08, boltC, 1); else beams.set(6 + i, tmp.set(0, -900, 0), UP, 0, 0, 0, mark, 0); }); beams.mesh.visible = surface && (hot || !!goal); if (beams.mesh.visible) beams.done();
      if (mode === 'shift' && !shift.holding) { if (parcel.parent !== scene) scene.add(parcel); parcel.visible = surface; parcel.position.set(drop.at.x, drop.at.y + .7 + Math.sin(t * 2) * .08, drop.at.z); parcel.rotation.set(0, t * .8, 0); } else if (mode === 'shift') parcel.rotation.set(0, 0, 0);
    },
    pose(q) { q[0] = q[3] = -.95; q[1] = .12; q[4] = -.12; q[2] = q[5] = -.72; }, // both arms round it
    write() { // the page at the desk
      const got = id => save.got.includes(id);
      const deal = heldRelic();
      const tasks = deal ? `<h3>Goons holding ${deal.name} - ${save.deal.done.length}/3</h3><p>Finish all three in any order. They will return it to the loft.</p><div class="row">${Object.entries(jobs).map(([k, label]) => owes(k) ? `<button class="btn" data-loft="${k === 'courier' ? 'shift' : k}" ${mode ? 'disabled' : ''}>${label}</button>` : `<span>Done: ${label}</span>`).join('')}</div>` : '';
      const help = relic ? `<p>${drop && chased() ? goalText() + '. ' : ''}${chased() ? 'Lose the pursuit first.' : goalText()}${called ? ' Help already called.' : ''}</p>` : '';
      const perks = heistHelp(standings(store).rank);
      const risk = perks.intercept ? `Goons have a ${Math.round(perks.intercept * 100)}% chance to intercept an ally call and demand three jobs.` : 'Goons will never intercept your ally calls.';
      const calls = relic && chased() && !called ? !canCall() ? '<p>Reach 10 popularity to call for help.</p>' : `<p>One call per heist. ${risk}</p><div class="row"><button class="btn" data-help="allies">Call allies (12s)</button><button class="btn" data-help="goons">Call Goons (${perks.seconds}s)</button></div>` : '';
      page.innerHTML = `<p class="cr"><b>${save.credits}</b> credits${save.best ? ` · longest run ${save.best} ${save.best === 1 ? 'package' : 'packages'}` : ''}</p>${tasks}${help}${calls}<div class="row">${mode ? `<button class="btn" data-loft="stop">${mode === 'shift' ? 'End the job' : 'Let go of the ' + relic.name.toLowerCase()}</button>` : `<button class="btn" data-loft="shift">${owes('courier') || crew?.on() ? 'Run packages for the Goons' : 'Start a courier shift'}</button>${owes('bounty') ? '' : '<button class="btn" data-loft="bounty">Bounty pursuit</button>'}<button class="btn" data-loft="go">Go to the loft</button>`}<button class="btn" data-loft="shop">Outfitter: upgrades, jetpacks, clothes</button></div><h3>Relics</h3>${[-1, 0, 1].map(e => `<div class="era"><b>${YEAR[e]}</b><ul>${relics.filter(r => r.era === e).map(r => `<li class="${got(r.id) ? 'got' : ''}"><span>${r.name}</span><small>${got(r.id) ? 'On the shelf' : r === deal ? 'Held by the Goons' : r.where[0].toUpperCase() + r.where.slice(1)}</small></li>`).join('')}</ul></div>`).join('')}<h3>For the loft</h3><div class="shop">${goods.map(q => { const own = save.own.includes(q.id), hid = save.hide.includes(q.id); return `<button data-good="${q.id}" ${!own && save.credits < q.cost ? 'disabled' : ''} aria-pressed="${own && !hid}"><span>${q.name}</span><small>${own ? hid ? 'Put away' : 'On show' : q.cost + ' credits'}</small></button>`; }).join('')}</div>`;
    }
  };
  page.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const id = b.dataset.good; if (id) { const q = goods.find(g => g.id === id); if (save.own.includes(id)) save.hide = save.hide.includes(id) ? save.hide.filter(h => h !== id) : [...save.hide, id]; else if (save.credits >= q.cost) { save.credits -= q.cost; save.own.push(id); snd.chime(); } keep(); furnish(); api.write(); page.querySelector(`[data-good=${id}]`)?.focus(); return; }
    if (b.dataset.help) { home(null); callHelp(b.dataset.help); return; }
    if (b.dataset.loft === 'stop') { api.quit(); home(null); } else home(b.dataset.loft);
  });
  return api;
}
export const lootPoints = () => { const o = [...RELICS.map(r => [r.near[0], r.near[1] + 1.5, r.near[2], 4]), ...STOPS.map(s => [s[0], s[2] + 1.5, s[1], 4])]; for (let x = -10; x <= 16; x += 4) for (let z = -8; z <= 8; z += 4) o.push([LOFT.x + x, LOFT.y + 2, LOFT.z + z, 4]); return o; };
