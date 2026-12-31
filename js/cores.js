// Stolen cores, 2602. The generators of the Warren run on reactor cores, and three to five runners have each made off with one. Out of its cradle a core
// comes apart, some much faster than others, and your visor reads how long each has left. So it is up to you whom to chase first. Trip them up (js/fling.js),
// catch them, beat them, and bring the core back before it goes. They throw EMP charges behind them and whistle up what lives under the crust.
// The weather gnaws at a core that somebody holds in the open: sun and acid rain unless something stands in between, the toxic fog down by the ground. So you run
// from shade to shade, or fly over the fog. In the fog some of the runners go down into B1.
// How they run through the city is borrowed from js/bounty.js; the fights are js/xeno.js.
import * as THREE from 'three';
import { GB, clamp, lerp, mat, rng } from './core.js';
import { Jet, stride } from './jets.js';
import { pose as onFoot } from './afoot.js';
import { dressed, figure } from './people.js';
import { settle, sprawl, stumble } from './fling.js';

const V = THREE.Vector3, LETTERS = 'ABCDE', FIRST = 100, EACH = 62, HANDS = 2, PAY = 70, ALL = 120, TOP = 24;
const WHO = [['Rust', '#ff9a4a', 'street'], ['Sparrow', '#7fe8ff', 'flurry'], ['Kettle', '#ffd36a', 'titan'], ['Vandal', '#ff7ac0', 'cyclone'], ['Moth', '#c9f08a', 'flurry']];
const HELP = [{ skitter: 2 }, { mite: 4 }, { skitter: 1, spitter: 1 }, { stalker: 1 }, { skitter: 2, mite: 1 }], HIGH = { drifter: 2 };
const EMP = { fly: .75, arm: .85, reach: 7.5, jam: 3, blur: 5 }, CALL = 1.5, BLAST = 13;
// How much faster a core runs down in each sky: fog, rain, sunrise, noon. IN: what the list says about it.
const WEAR = [1.4, 1, .6, 1], IN = ['In the fog', 'In the rain', 'In the sun', 'In the sun'];
const clock2 = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

// Something strapped to a back goes along when the chest turns, leans and bends: the same steps as for the body itself (js/core.js), from the waist up.
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), Q = new THREE.Quaternion(), q1 = new THREE.Quaternion(), WAIST = .92 - .95;
function worn(g, q, x, y, z) { g.quaternion.setFromAxisAngle(Z, q[13]).multiply(q1.setFromAxisAngle(X, q[11])).multiply(q1.setFromAxisAngle(Y, q[12] + clamp((q[0] - q[3]) * .14, -.24, .24))); g.position.set(x, y - WAIST, z).applyQuaternion(g.quaternion); g.position.y += WAIST + q[10]; }
export function createCores(scene, pl, store, { hint, snd, xeno, bounty, siege, city, wreck, near3, keys, use, no: refuse, pay, fame, soft, cam, hero, me, short, knock, ready, real, air, focus }) {
  const panel = document.getElementById('plea'), box = document.getElementById('chase'), list = document.getElementById('cores'), F = bounty.fling, S = bounty.slip, base = siege.base, tmp = new V(), dir = new V(), at = new V(), M = new THREE.Matrix4();
  let now = null, asking = false, wait = 150 + Math.random() * 120, W = city, pick = null, scramble = 0, wins = Math.max(0, +store.get('cores', 0) || 0), wrote = '', below = false; // now: { t, cores: [], n }
  const looks = [], look = i => looks[i] ||= (() => { const d = dressed('street', rng(i * 91 + 17)), [, c] = WHO[i]; return figure({ ...d, visor: true, pack: false, ink: { ...d.ink, top: ['#3a332c', '#26323a', '#4a3a22', '#33202e', '#2e3526'][i], bot: '#23241f', glass: c, trim: c, glow: c } }); })();

  /* ---- what a core looks like ---- */
  const shell = (() => { const g = new GB(), steel = [.38, .41, .4], dark = [.1, .11, .12]; for (const y of [0, .5]) g.cyl(0, y, y + .1, 0, .17, .17, 10, dark); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .785; g.box(Math.sin(a) * .15, .08, Math.cos(a) * .15, .045, .44, .045, steel); } g.box(0, .6, 0, .2, .04, .05, steel); return g.geo(); })();
  const skin = mat({ side: THREE.DoubleSide, uniforms: { uEra: { value: 0 } } }), rod = new THREE.CylinderGeometry(.115, .115, .42, 12).translate(0, .3, 0), ringG = new THREE.TorusGeometry(1, .025, 5, 56).rotateX(Math.PI / 2);
  function model() {
    const g = new THREE.Group(), glow = new THREE.Mesh(rod, new THREE.MeshBasicMaterial({ color: '#7fe8a8' })), foot = new THREE.Mesh(ringG, new THREE.MeshBasicMaterial({ color: '#7fe8a8', transparent: true, opacity: .8, depthWrite: false })), c = document.createElement('canvas'); c.width = 256; c.height = 72; const map = new THREE.CanvasTexture(c), tag = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false, sizeAttenuation: false })); map.minFilter = THREE.LinearFilter; map.generateMipmaps = false; tag.renderOrder = 9; tag.scale.set(.135, .038, 1); g.add(new THREE.Mesh(shell, skin), glow); for (const o of [g, foot, tag]) { o.visible = false; o.userData.wreck = true; scene.add(o); } g.traverse(o => o.frustumCulled = false); return { g, glow, foot, tag, x: c.getContext('2d'), map, said: '' };
  }
  const models = [];
  // Green while there is time, amber, then red. It never blinks: the numbers say it.
  const tone = s => s > 100 ? '#7fe8a8' : s > 45 ? '#ffcf5a' : '#ff6a4a', left = c => scramble > 0 ? '-:--' : clock2(c.left);
  function label(c) { const m = c.m, s = left(c), k = s + tone(c.left) + (c === aim()); if (m.said === k) return; m.said = k; const x = m.x; x.clearRect(0, 0, 256, 72); x.fillStyle = 'rgba(8,16,18,.82)'; x.beginPath(); x.roundRect(6, 6, 244, 60, 16); x.fill(); if (c === aim()) { x.lineWidth = 5; x.strokeStyle = tone(c.left); x.stroke(); } x.font = '700 42px Saira,sans-serif'; x.textBaseline = 'middle'; x.textAlign = 'center'; x.fillStyle = tone(c.left); x.fillText(`${c.id}  ${s}`, 128, 39); m.map.needsUpdate = true; }

  /* ---- up here or down in B1 ---- */
  const deep = c => c.st === 'you' ? below : c.n.under, near = c => deep(c) === below, walls = c => deep(c) && bounty.level() ? bounty.level().world : city, home2 = (o, p) => { if (o.parent !== p) p.add(o); };
  // Some of them go down when the fog comes: about half, and always one.
  function burrow() { const l = now.cores.filter(c => c.st === 'run' && !c.n.under).sort(() => Math.random() - .5); for (const c of l.slice(0, Math.max(1, Math.round(l.length / 2)))) { c.n.burrow = true; c.n.dive = 0; c.n.dug = 0; } }
  function dig(c, dt) { // to the nearest hatch. Out of your sight they do not need all the way there
    const n = c.n; let s = null, k = 1e9; for (const q of bounty.shafts) { const d = Math.hypot(q[0] - c.p.x, q[1] - c.p.z); if (d < k) { k = d; s = q; } } if (n.mode === 'roam') (n.home ||= new V()).set(s[0], 0, s[1]); n.dug += dt; if (n.dug > 20 && n.mode === 'roam' && !c.seen && c.p.distanceTo(pl.p) > 70) bounty.lend(c.a, n, () => bounty.run.dive([s[2], s[3]]));
  }

  /* ---- what the weather does to them ---- */
  let sniff = 0, foggy = false; const told = {};
  function weather(dt) {
    if ((sniff -= dt) > 0) return; sniff = .2; const sky = air(pl.p, true), fog = sky.i === 0; if (fog && !foggy && now.t > .5) burrow(); foggy = fog;
    for (const c of now.cores) { const e = c.st === 'you' ? sky : c.st === 'lies' && !deep(c) ? air(c.p, false) : null; c.wear = e ? e.k * WEAR[e.i] : 0; c.sky = e ? e.i : -1; if (c.st !== 'you') continue;
      if (c.wear > .1 && !told[e.i]) { told[e.i] = true; hint([`The fog eats at the core! It lies in the streets: ${near3('fly', `fly with ${keys.key('fly')}`, `fly with ${keys.btn('fly')}`)} and stay above it, or go through the tunnels.`, 'The acid rain eats at the core! It runs down twice as fast. Run from roof to roof, or go through the tunnels.', 'The sun eats at the core! It runs down faster. Run, and keep to the shade of the towers.'][Math.min(e.i, 2)], 6); snd.warn?.(); } }
  }
  // It hisses and smokes while something gets at it.
  function fume(dt) { for (const c of now.cores) { if (!(c.wear > .1)) { c.puff = 0; continue; } if ((c.puff = (c.puff || 0) - dt) > 0) continue; c.puff = (soft() ? .5 : .22) / Math.min(1.4, c.wear); const p = c.st === 'you' ? pl.p : c.p; wreck()?.smoke(tmp.set(p.x, p.y + 1.3, p.z).clone(), 1, .3, .55, .8, 1.6); if (c.st === 'you' && Math.random() < .45) c.sky > 1 ? snd.geiger?.() : snd.noise?.('highpass', 3200, 5200, .16, .03); } }

  /* ---- who has what ---- */
  // c.st: 'run' somebody runs with it, 'duel' you fight over it, 'lies' it lies there, 'you' you carry it, 'home' it is back, 'lost' it went off
  const open = c => c.st !== 'home' && c.st !== 'lost', mine = () => now.cores.filter(c => c.st === 'you'), out = () => now.cores.filter(open), HOME = { home: true };
  // What the visor points at: your own choice, or else what is most pressing.
  function aim() {
    if (!now) return null; if (pick && (pick === HOME ? !mine().length : !open(pick) || pick.st === 'you')) pick = null; if (pick) return pick; const have = mine(), rest = out().filter(c => c.st !== 'you').sort((a, b) => a.left - b.left); if (have.length && (have.length >= HANDS || !rest.length || Math.min(...have.map(c => c.left)) < 50)) return HOME; return rest[0] || null;
  }
  function choose2(c) { pick = c; snd.tick?.(true); write(true); }
  function next() { if (!now) return; const l = [...out().filter(c => c.st !== 'you').sort((a, b) => a.left - b.left), ...(mine().length ? [HOME] : [])], i = l.indexOf(aim()); if (l.length) choose2(l[(i + 1) % l.length]); }

  /* ---- beginning and ending ---- */
  function place(i, others) { for (let k = 0; k < 160; k++) { const R = 210, x = [-126, -42, 42, 126][Math.random() * 4 | 0] + [8.4, -8.4, 7.2, -7.2][Math.random() * 4 | 0], z = (Math.random() - .5) * R * 2, flip = Math.random() < .5, p = bounty.clear2(flip ? z : x, flip ? x : z); if (p && p.distanceTo(pl.p) > 60 && others.every(o => o.a.p.distanceTo(p) > (k < 90 ? 95 : 45))) return p; } return null; }
  function begin() {
    if (now) return false; ask(false); const n = wins ? 3 + (Math.random() * 3 | 0) : 3, cores = []; for (let i = 0; i < n; i++) { const p = place(i, cores); if (!p) continue; const jet = (models[i] ||= Object.assign(model(), { jet: new Jet(20 + i) })).jet; jet.wear(look(i)); jet.own = false; jet.p.copy(p); const r = { jet, p: jet.p, v: new V(), way2: 'run', stepped: i * 2, wall: null }; cores.push({ i, id: LETTERS[i], name: WHO[i][0], m: models[i], a: r, p: r.p, st: 'run', n: { who: WHO[i][0], mode: 'roam', home: p.clone(), t: 0, legs: [], vigour: 100, slow: 0, stun: 0, mach: 0, cool: 5, you: 14, dive: 1e9, hits: 0, told: true, under: false, pit: false }, emp: 6 + Math.random() * 5, call: 0, calls: 1 }); }
    if (!cores.length) return false; const slots = cores.map((_, i) => FIRST + EACH * i + Math.random() * 14).sort(() => Math.random() - .5); cores.forEach((c, i) => { c.full = c.left = slots[i]; });
    now = { t: 0, cores }; sniff = 0; for (const k in told) delete told[k]; foggy = air(pl.p, true).i === 0; if (foggy) burrow(); pick = null; scramble = 0; F.clear(); emp.st = ''; box.hidden = list.hidden = false; document.body.classList.add('bounty', 'cored'); wrote = ''; light(); snd.alarm?.(); write(true);
    hint(near3(`${n} runners have stolen the cores of the Warren's generators, and the cores are coming apart. The list shows how long each has left. Tap one to follow it.`, `${n} runners have stolen the cores of the Warren's generators, and the cores are coming apart. Your visor reads how long each has left. ${keys.key('shock')} picks another one.`, `${n} runners have stolen the cores of the Warren's generators, and the cores are coming apart. Your visor reads how long each has left. ${keys.btn('blast')} blasts, ${keys.btn('rubble')} throws rubble.`), 8); return true;
  }
  const light = () => { siege.lit = now ? Math.floor(now.cores.filter(c => c.st === 'home').length / now.cores.length * 3) : null; };
  function stow() { for (const m of models) { m.g.visible = m.foot.visible = m.tag.visible = false; m.jet.hide(); m.jet.scan(false); } boom.t = 9; emp.st = ''; bang.visible = rim.visible = ball.visible = false; }
  function end(words, secs = 5) { if (words) hint(words, secs); ask(false); if (!now) return; S.clear(); now = null; pick = null; F.clear(); stow(); box.hidden = list.hidden = true; document.body.classList.remove('bounty', 'cored'); light(); wait = 260 + Math.random() * 200; }
  function finish() {
    const n = now.cores.length, back = now.cores.filter(c => c.st === 'home').length, all = back === n; if (back) { store.set('cores', ++wins); if (all) pay(ALL); snd.cheer?.(all ? 1 : .5); snd.chime(); } now.over = 4; now.last = !back ? 'All the cores are gone. The Warren sits in the dark tonight, and starts building new ones.' : all ? `Every core is back, and the generators hum again. ${back * PAY + ALL} credits, ${ALL} of them for getting them all.${fame(4 * back)}` : `${back} of ${n} cores are back. The Warren will get by. ${back * PAY} credits.${fame(3 * back)}`;
  }
  function ask(v) { asking = v; panel.hidden = !v; if (!v) return; const [y, n] = panel.querySelectorAll('button'); panel.querySelector('b').textContent = 'Call from the Warren'; panel.querySelector('p').textContent = `Runners have stolen the cores out of our generators, and the cores are coming apart. Bring them back before they blow! ${PAY} credits each.`; y.innerHTML = `<kbd>${use()}</kbd>Go after them`; n.innerHTML = `<kbd>${refuse()}</kbd>Not now`; snd.alarm?.(); }
  function choose(yes) { if (!asking) return; ask(false); if (yes) { ready(); begin() || hint('They are gone already.', 2); } else { wait = 240 + Math.random() * 160; hint('They will have to manage.', 2); } }
  panel.addEventListener('click', e => { const b = e.target.closest('[data-plea]'); if (b && asking) choose(b.dataset.plea === 'yes'); });

  /* ---- a core goes off ---- */
  const glass = c => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { k: { value: 0 }, c: { value: new THREE.Color(c) } }, vertexShader: 'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform float k;uniform vec3 c;varying vec3 n,v;void main(){float e=1.-abs(dot(normalize(n),normalize(v)));gl_FragColor=vec4(c,clamp(k*(pow(e,2.6)*.8+pow(e,.9)*.22+.05),0.,.9));}' });
  const own = m => { m.visible = false; m.frustumCulled = false; m.renderOrder = 6; m.userData.wreck = true; scene.add(m); return m; }, sphere = new THREE.SphereGeometry(1, 40, 20), bang = own(new THREE.Mesh(sphere, glass('#ff9a4a'))), ball = own(new THREE.Mesh(sphere, glass('#6fe6ff'))), rim = own(new THREE.Mesh(ringG, new THREE.MeshBasicMaterial({ color: '#8ff0ff', transparent: true, depthWrite: false }))), puck = own(new THREE.Mesh(new THREE.OctahedronGeometry(.2, 0), new THREE.MeshBasicMaterial({ color: '#8ff0ff' })));
  const boom = { t: 9, p: new V() };
  function blow(c) {
    const was = c.st; c.left = 0; const p = (was === 'you' ? pl.p : c.p).clone(); c.st = 'lost'; if (S.holds(c.a)) S.clear(); if (pick === c) pick = null; c.a.jet.hide(); c.a.jet.scan(false); boom.t = 0; boom.p.copy(p).y += 1; const low = was === 'you' ? below : c.n.under, w = low ? null : wreck(), g = (low && bounty.level()?.world || city).floor(p.x, p.z, p.y + .5); boom.low = low; snd.boom?.(low === below ? 1 : .3); snd.noise?.('lowpass', 900, 40, 1.8, .6); if (p.y - g < 4) { w?.crater(p.clone().setY(g), 5); w?.rubble(p.clone().setY(g), 16, 3, 12, 1); } w?.smoke(p.clone(), 14, 9, 8, 3.2); w?.jolt(.7, p);
    if (was === 'duel' && xeno.active && xeno.kind === 'cores') { now.duel = null; xeno.stop(''); } const d = p.distanceTo(pl.p); if (d < BLAST) { const n = was === 'you' ? 45 : 45 * (1 - d / BLAST * .6); if (xeno.active) xeno.hurt(n, p, 16); else { xeno.me.hp = Math.max(8, xeno.me.hp - n); dir.copy(pl.p).sub(p).setY(0); if (dir.lengthSq() < .1) dir.set(Math.sin(pl.yaw), 0, Math.cos(pl.yaw)); knock(dir.normalize()); } }
    hint(was === 'you' ? `Core ${c.id} goes off in your hands!` : was === 'run' ? `Core ${c.id} has blown up, and ${c.name} only just got clear of it.` : `Core ${c.id} has blown up.`, 4);
  }

  /* ---- catching them ---- */
  function grab(c) {
    const n = c.n, down = !!n.trip || n.stun > 0; if (!(down || n.slow > 0 && n.vigour <= 72 || n.vigour <= 25)) { n.vigour -= 14; n.free = 2.4; n.slow = n.stun = 0; n.hard = 1.6; n.legs = []; n.cool = Math.min(n.cool, .2); snd.hit?.(.7); hint(`${c.name} twists out of your grip! Bring them down first: break the ground under them.`, 3); bounty.lend(c.a, n, () => bounty.run.tear(() => now && c.st === 'run' && duel(c))); return; }
    if (!near(c)) return; duel(c);
  }
  const person = c => ({ name: c.name, style: WHO[c.i][2], hp: 105 + 12 * c.i, hit: .75, speed: 7.6, pace: .95, wait: 1, wind: .48, len: 3, guard: .12, size: 1, dress: () => look(c.i) });
  function duel(c) {
    const W = walls(c); ready(); const a = xeno.actor('man', person(c)); a.p.copy(c.p); a.face = Math.atan2(pl.p.x - c.p.x, pl.p.z - c.p.z); a.name = c.name; const g = W.floor(c.p.x, c.p.z, c.p.y + .5); a.p.y = g; c.st = 'duel'; now.duel = c; pick = null; c.helped = c.calls <= 0; F.clear(); c.a.jet.hide(); c.a.jet.scan(false); dir.copy(c.p).sub(pl.p).setY(0).normalize(); c.spot = c.p.clone().setY(g); for (const [x, z] of [[-dir.z, dir.x], [dir.z, -dir.x], [dir.x, dir.z]]) if (!W.solid(c.p.x + x * 2.2, g + .6, c.p.z + z * 2.2) && Math.abs(W.floor(c.p.x + x * 2.2, c.p.z + z * 2.2, g + .6) - g) < .5) { c.spot.set(c.p.x + x * 2.2, g, c.p.z + z * 2.2); break; }
    xeno.launch('cores', 2, { mute: true, at: c.spot.clone(), start: [a], waves: [{}], wages: [0], reach: 46, ...(below ? { world: W, scene: bounty.level().scene, env: bounty.level().env, inside: true } : {}), left: `You let go of ${c.name}, who snatches up the core and runs.`, stay: 'A little further and they are off again.', label: () => c.name }); a.bar.visible = true; c.man = a; hint(`${c.name} puts the core down and turns round. Beat them, quickly: it is still coming apart!`, 4); snd.warn?.();
  }
  // From the fight: how it went.
  function ended(how) {
    if (!now) return; const c = now.duel, W = c ? walls(c) : city; now.duel = null; if (how === 'down') { xeno.me.hp = 45; hint(c ? `${c.name} knocks you down, takes the core and runs. Get up!` : 'They knock you down. Get up, the cores are still coming apart!', 4); }
    if (!c || c.st !== 'duel') { if (how === 'won') hint('That was the last of them. Back to the cores!', 2.5); return; } c.man = null;
    if (how === 'won') { c.st = 'lies'; c.a.p.copy(c.spot).add(tmp.set(1.3, 0, 0)); if (W.solid(c.a.p.x, c.spot.y + 1, c.a.p.z)) c.a.p.copy(c.spot); c.a.v.set(0, 0, 0); c.beat = 7; c.p = c.spot; c.n.trip = null; if (mine().length >= HANDS) hint(`${c.name} gives up, but you cannot carry a third core. Take two home, then come back for this one.`, 4.5); else hint(`${c.name} gives up. Take the core!`, 3); snd.chime(); }
    else { const n = c.n; c.st = 'run'; c.p.copy(c.spot); c.a.v.set(0, 0, 0); Object.assign(n, { mode: 'chase', legs: [], trip: null, stun: 0, slow: 0, hard: 0, vigour: 60, free: 3, cool: .5, stumble: 0 }); c.emp = 6; }
  }

  /* ---- what they do to you ---- */
  const emp = { st: '', t: 0, from: new V(), to: new V(), hit: false, by: null };
  function toss(c) { // an EMP charge over the shoulder, at where you are about to be
    Object.assign(emp, { st: 'fly', t: 0, hit: false, by: c }); emp.from.copy(c.p).setY(c.p.y + 1.7); emp.to.copy(pl.p).addScaledVector(pl.v, .7); if (emp.to.distanceTo(c.p) < 4) emp.to.copy(pl.p); const g = W.floor(emp.to.x, emp.to.z, emp.to.y + .5); if (emp.to.y - g < 3) emp.to.y = g + .25; c.throw = .5; snd.whoosh?.(false); if (!now.tossed) { now.tossed = true; hint('An EMP charge! Get out of the ring before it goes off.', 2.6); }
  }
  function charge(dt) {
    const e = emp; if (!e.st) return; e.t += dt; if (e.st === 'fly' && e.t >= EMP.fly) { e.st = 'arm'; e.t = 0; snd.warn?.(); snd.noise?.('bandpass', 400, 2400, EMP.arm, .18, 2); } else if (e.st === 'arm' && e.t >= EMP.arm) { e.st = 'out'; e.t = 0; snd.zap?.(); snd.noise?.('bandpass', 2600, 200, .5, .4, 1); if (!xeno.active && !below && pl.p.distanceTo(e.to) < EMP.reach) { short(); bounty.jam = EMP.jam; scramble = EMP.blur; write(true); hint(`EMP! No flying and no boost for ${EMP.jam} seconds, and your visor has lost its readings.`, 3); } } else if (e.st === 'out' && e.t > .6) e.st = '';
  }
  // A whistle, one arm up. Hit them before it is done and nobody comes.
  function whistle(c, dt) {
    if (c.call <= 0) return; if (c.n.trip || c.n.stun > 0 || c.n.stumble > 0) { c.call = 0; c.calls = 1; c.again = 14; hint('That shut them up. Nobody heard it.', 2); return; } c.call -= dt; if (c.call > 0) return; c.calls = 0; c.call = 0; if (xeno.active || below) return;
    const high = pl.p.y - W.floor(pl.p.x, pl.p.z, pl.p.y + .5) > 7, p = pl.p.clone(); if (!high) p.y = W.floor(p.x, p.z, p.y + .5); ready(); c.n.mode = 'roam'; c.n.home = c.p.clone(); xeno.launch('cores', 2, { mute: true, at: p, sky: high, waves: [high ? HIGH : HELP[c.i % HELP.length]], wages: [12], reach: 44, left: 'You shake them off.', stay: 'A little further and you are rid of them.', label: () => `Called by ${c.name}` }); hint(`They have heard ${c.name}! Beat them, or shake them off. The cores will not wait.`, 3.5); snd.shriek?.();
  }

  /* ---- every picture ---- */
  function chase(c, dt) {
    const n = c.n, a = c.a, d = c.p.distanceTo(pl.p), fight = xeno.active; if (S.holds(a)) return; n.t += dt; if (n.under && below && !n.pit && Math.hypot(c.p.x - pl.p.x, c.p.z - pl.p.z) < 22) bounty.lend(a, n, () => { n.pit = true; bounty.run.meet(0); }); n.pit = below; const same = n.under === below; for (const k of ['duck', 'sure', 'stumble', 'slow', 'hard', 'mach', 'cool', 'free']) n[k] = Math.max(0, (n[k] || 0) - dt); n.you += (Math.min(Math.hypot(pl.v.x, pl.v.z) + Math.max(0, Math.abs(pl.v.y) - 3) * .6, TOP) - n.you) * Math.min(1, dt * .7); c.throw = Math.max(0, (c.throw || 0) - dt); c.again = Math.max(0, (c.again || 0) - dt);
    bounty.lend(a, n, () => { if ((c.look = (c.look || 0) - dt) <= 0) { c.look = .2; c.seen = d < 90 && bounty.run.seen(); } if (n.mode === 'roam') { if (n.burrow) dig(c, dt); if (!fight && same && (d < 16 || d < 38 && c.seen)) { n.mode = 'chase'; n.legs = []; n.you = 20; c.emp = Math.max(c.emp, 3); if (!c.met) { c.met = true; hint(`${c.name} has seen you, and runs with core ${c.id}! ${near3('Blast and Rubble break the ground under them.', `${keys.key('blast')} blasts, ${keys.key('rubble')} throws rubble: break the ground under them.`, `${keys.btn('blast')} blasts, ${keys.btn('rubble')} throws rubble: break the ground under them.`)}`, 4.5); } } } else if (fight || !same || d > 80) { c.lost = (c.lost || 0) + dt; if (c.lost > 2.5) { c.lost = 0; n.mode = 'roam'; n.home = c.p.clone().multiplyScalar(.8); n.vigour = Math.min(100, n.vigour + 20); } } else c.lost = 0; if (!n.under || bounty.level()) bounty.run.go(dt); });
    whistle(c, dt); if (c.st !== 'run' || n.mode !== 'chase' || fight || !same) return; const calm = !below && !n.trip && n.stun <= 0 && n.stumble <= 0 && a.way2 === 'run';
    if (calm && c.seen && !emp.st && d > 6 && d < 34 && (c.emp -= dt) <= 0 && bounty.jam <= 0) { c.emp = 11 + Math.random() * 7; toss(c); } else if (calm && c.calls && !c.again && n.t > 4 && n.vigour < 88 && c.seen && c.call <= 0 && Math.random() < dt * .16) { c.call = CALL; snd.shriek?.(); hint(`${c.name} whistles for something. Hit them before they finish!`, 2.4); }
    if (n.free <= 0 && d < (n.trip ? 2.3 : 1.8) + (pl.fly ? .5 : 0)) grab(c);
  }
  function carry() {
    for (const c of now.cores) if (c.st === 'lies' && near(c) && !xeno.active && c.p.distanceTo(pl.p) < 2.4 && mine().length < HANDS) { c.st = 'you'; snd.chime(); if (pick === c) pick = null; const k = mine().length; hint(k >= HANDS || !out().some(q => q.st !== 'you') ? 'Now back to the generators in front of the Warren!' : `You have core ${c.id}. Take it back to the Warren, or go for another first: you can carry ${HANDS}.`, 4); }
    const have = mine(); if (!have.length || below || pl.p.y > base.y + 7 || Math.hypot(pl.p.x - base.x, pl.p.z - base.z - 8) > 24) return; const g = (siege.gens || []).reduce((n, q) => Math.min(n, Math.hypot(q.p.x - pl.p.x, q.p.z - pl.p.z)), 1e9); if (g > 6.5) return; for (const c of have) { c.st = 'home'; pay(PAY); } light(); snd.chime(); snd.cheer?.(.3); snd.noise?.('lowpass', 90, 420, 1.2, .4); const n = out().length; if (n) hint(`${have.length > 1 ? 'Two cores are' : `Core ${have[0].id} is`} back in the cradle. ${have.length * PAY} credits. ${n === 1 ? 'One is' : n + ' are'} still out there.`, 4);
  }
  function write(force) { // the list, and the panel at the bottom
    if (!now) return; const t = aim(), l = now.cores.slice().sort((a, b) => open(b) - open(a) || a.left - b.left), s = l.map(c => c.id + c.st + left(c) + (c === t) + (c.wear || 0).toFixed(1) + c.sky + c.n.under + below).join() + (t === HOME); if (force || s !== wrote) { wrote = s; const say = { run: '', duel: 'Fight!', lies: 'Pick it up', you: 'You have it', home: 'Back', lost: 'Gone' }, now3 = c => c.wear > .1 ? `${IN[c.sky]} \u00d7${(1 + c.wear).toFixed(1)}` : c.st === 'you' && c.sky >= 0 ? below ? 'Safe here' : c.sky || pl.p.y < 6 ? 'Under cover' : 'Above the fog' : c.st === 'run' ? c.n.under ? 'In B1' : '' : say[c.st]; list.innerHTML = l.map(c => `<button data-core="${c.i}" aria-pressed="${c === t || t === HOME && c.st === 'you'}" class="${open(c) ? c.left > 100 ? 'ok' : c.left > 45 ? 'soon' : 'now' : 'done'}${open(c) && c.wear > .1 ? ' worn' : ''}"${open(c) ? '' : ' disabled'}><b>${c.id}</b><span>${open(c) ? left(c) : say[c.st]}</span><i style="--k:${(open(c) && scramble <= 0 ? c.left / c.full * 100 : 0).toFixed(0)}%"></i><small>${open(c) ? now3(c) : ''}</small></button>`).join(''); }
    const home = t === HOME, d = home ? Math.hypot(pl.p.x - base.x, pl.p.z - base.z) : t ? t.p.distanceTo(pl.p) : 0, a = bounty.jam > 0 ? `No flying: ${Math.ceil(bounty.jam)}` : home ? `To the Warren · ${Math.round(d)} m` : t ? t.st !== 'you' && !near(t) ? `${t.name} · ${deep(t) ? 'down in B1' : 'up in the city'}` : `${t.name} · ${Math.round(d)} m` : 'Cores', b = t && !home && t.st === 'run' ? bounty.bar(t.n.vigour) : home ? `${mine().length} on your back` : ''; const x = box.querySelector('b'), y = box.querySelector('span'); if (x.textContent !== a) x.textContent = a; if (y.textContent !== b) y.textContent = b; bounty.keysFor(false, prey());
  }
  list.addEventListener('click', e => { const b = e.target.closest('[data-core]'); if (b && now) { const c = now.cores[+b.dataset.core]; choose2(c.st === 'you' ? HOME : c); } });
  box.addEventListener('click', e => { const b = e.target.closest('[data-hunt]'); if (!b || !now) return; const k = b.dataset.hunt; k === 'blast' ? api.blast() : k === 'rubble' ? api.second() : k === 'leave' && give(); });
  const give = () => { if (now) end('You leave the cores to the Warren. They will find them, or hear them.', 4); };
  const prey = () => now.cores.filter(c => c.st === 'run').map(c => c.prey ||= { c, p: c.a.p, v: c.a.v, get mach() { return c.n.mach > 0; }, get hide() { return !near(c) || c.st !== 'run'; }, get away() { return !near(c) || c.st !== 'run'; } });
  const aimed = () => ({ list: () => now ? prey() : [], w: below && bounty.level() ? bounty.level().world : city, pit: below }), armed = () => !!now && !now.over && !xeno.active && bounty.stun <= 0;
  function struck(c, how) { const n = c.n; if (n.mode === 'roam') { n.mode = 'chase'; n.legs = n.legs || []; c.met = true; } const r = bounty.lend(c.a, n, () => bounty.run.shaken(how)); if (r === 'trip' || r === 'wall') { c.call > 0 || hint(r === 'trip' ? 'The ground breaks up under them, and down they go. Get hold of them!' : 'Knocked off the wall!', 1.8); } }

  const api = {
    get now() { return now; }, get asking() { return asking; }, get armed() { return armed(); }, get hunting() { return armed(); }, get hot() { return armed(); }, get wins() { return wins; }, set wins(v) { wins = v; }, set wait(v) { wait = v; }, get wait() { return wait; }, emp, boom, begin, end, choose, give, next, aim, HOME, struck, duel, toss, blow, ended, grab, finish, get scramble() { return scramble; },
    ask: () => ask(true), blast() { if (armed() && !S.on) bounty.said('blast', F.blast(aimed())); }, second() { if (armed() && !S.on) bounty.said('rock', F.rock(aimed())); }, get scene() { return S.on; }, get film() { return S.film; }, frame: cam => S.frame(cam), vision() { },
    limit: () => !now || xeno.active ? 1e9 : now.cores.some(c => c.st === 'run' && c.n.mode === 'chase' && c.p.distanceTo(pl.p) < (c === aim() ? 46 : 22)) ? TOP : 1e9,
    dots: () => !now ? [] : [...now.cores.filter(c => open(c) && c.st !== 'you' && near(c)).map(c => ({ p: c.p, col: tone(c.left) })), ...(!below && now.cores.some(c => c.st === 'you') ? [{ p: base, col: '#c9fff0' }] : [])],
    // The generators show all the time, next to the core you go after.
    also() { if (!now || xeno.active || !now.cores.some(open) || aim() === HOME) return null; if (!below) return { p: siege.gens?.[1].p || base, name: 'GENERATORS' }; const l = bounty.ladder(true, pl.p); return near(aim()) ? { p: l.p, name: 'GENERATORS, UP' } : null; },
    goal() { const t = now && aim(); if (!t || xeno.active) return null; if (t === HOME ? below : !near(t)) return bounty.ladder(below, t === HOME ? pl.p : t.p); return t === HOME ? { p: siege.gens?.[1].p || base, name: 'GENERATORS' } : { p: t.p, name: `CORE ${t.id} ${left(t)}` }; },
    // c: W, era, below, open (out in the 2602 city, nothing going on), busy (something that ends it), on
    update(dt, c) {
      W = c.W === city ? c.W : city; below = !!c.below; if (!now) { if (c.era !== 1) { if (asking) ask(false); wait = Math.max(wait, 90); return; } if (asking) { if ((now2 += dt) > 16 || !c.open) { ask(false); wait = 120; } return; } if (c.on && c.open && (wait -= dt) <= 0) { now2 = 0; ask(true); } return; }
      if (c.era !== 1 || c.busy) return end(c.era === null ? '' : 'You leave the cores to the Warren.', 4); now.t += dt; scramble = Math.max(0, scramble - dt); if (now.over) { if ((now.over -= dt) <= 0) { const w = now.last; end(w, 7); } return; }
      F.update(focus.mode === 'slow' ? dt / Math.max(.05, focus.rate) : dt, prey(), (a, how) => { if (now && a.c.st === 'run') struck(a.c, how); }, a => a.c.st === 'run' && bounty.lend(a.c.a, a.c.n, () => bounty.run.duck(() => now && F.snap(aimed(), a)))); S.update(real()); if (!now) return; charge(dt); weather(dt); fume(dt); for (const q of now.cores) { if (open(q)) { q.left -= dt * (1 + (q.wear || 0)); if (!q.warned && q.left < 30 && q.left > 0) { q.warned = true; snd.warn?.(); hint(`Core ${q.id} has ${Math.ceil(q.left)} seconds left!${q.st === 'you' ? ' Get it to the generators!' : q.p.distanceTo(pl.p) < 40 ? '' : ' Keep away from it if you cannot make it.'}`, 3); } if (q.left <= 0) { blow(q); if (!now) return; continue; } } if (q.st === 'run') { chase(q, dt); if (!now) return; } if (q.beat > 0) q.beat -= dt; if (q.st === 'duel' && q.man && !q.helped && xeno.active && q.man.hp < q.man.d.hp * .5 && q.man.hp > 0) { q.helped = true; xeno.refill({ [q.i % 2 ? 'mite' : 'skitter']: 2 }, true); hint(`${q.name} whistles, and something answers.`, 2.5); snd.shriek?.(); } }
      carry(); if (!out().length) finish(); write();
    },
    draw(dt, t, { eyes, out: show, below: low, lighting }) {
      const L = low ? bounty.level() : null, scene2 = L ? L.scene : scene, env = L ? lighting?.env || L.env : null; if (low && !L) show = false;
      boom.t += dt; bang.visible = show && boom.t < 1.3 && !!boom.low === !!low; if (bang.visible) home2(bang, scene2); if (bang.visible) { const u = boom.t / 1.3; bang.position.copy(boom.p); bang.scale.setScalar(1.5 + BLAST * (1 - (1 - u) ** 3)); bang.material.uniforms.k.value = Math.min(1, boom.t / .12) * (1 - u) ** 1.2 * (soft() ? .45 : .9); }
      const e = emp, on = show && !low && !!e.st; puck.visible = on && e.st !== 'out'; rim.visible = on; ball.visible = on && e.st !== 'fly'; if (on) { const k = soft() ? .5 : 1; if (e.st === 'fly') { const u = e.t / EMP.fly; puck.position.lerpVectors(e.from, e.to, u); puck.position.y += Math.sin(u * Math.PI) * 2.6; } else puck.position.copy(e.to); puck.rotation.set(t * 7, t * 5, 0); const u = e.st === 'arm' ? e.t / EMP.arm : e.st === 'out' ? e.t / .6 : 0, r = EMP.reach; rim.position.copy(e.to).y += .1; rim.scale.set(r, 2, r); rim.material.opacity = (e.st === 'out' ? 1 - u : e.st === 'arm' ? .8 : .35) * k; if (e.st === 'arm') { ball.position.copy(e.to); ball.scale.setScalar(lerp(.5, 1.5, u)); ball.material.uniforms.k.value = .8 * u * k; } else if (e.st === 'out') { ball.position.copy(e.to); ball.scale.setScalar(r * (1 - (1 - Math.min(1, u * 1.6)) ** 2)); ball.material.uniforms.k.value = (1 - u) * k; } }
      if (!now) return; let slot = 0; for (const c of now.cores) {
        const m = c.m, j = c.a.jet, n = c.n, live = show && open(c) && deep(c) === !!low, runs = show && c.n.under === !!low && (c.st === 'run' || c.beat > 0); if (!runs) { j.hide(); j.scan(false); } else {
          const q = j.goal; let w = null, down = null; if (c.st !== 'run') { q.fill(0); q[6] = -.35; q[7] = 1.9; q[8] = -1.45; q[9] = 1.6; q[10] = -.46; q[11] = .45; q[0] = -.5; q[3] = -.3; q[2] = q[5] = -.7; q[16] = .5; w = Math.atan2(pl.p.x - c.a.p.x, pl.p.z - c.a.p.z); } else {
            if (n.stun > 0 && c.a.way2 === 'run') stride(q, null, t); else { w = onFoot(c.a, q, t + c.i); if (n.stumble > 0) stumble(q, Math.min(1, n.stumble * 5), t); } if (n.trip) { down = sprawl(q, n.trip.t, n.trip.side); w = null; }
            else if (c.call > 0) { q[0] = -2.9; q[1] = .15; q[2] = -.1; q[3] = -2.1; q[4] = .45; q[5] = -2.2; q[16] = -.3; q[25] = .8; } else if (c.throw > 0) { const k = c.throw / .5; q[3] = k > .5 ? -2.7 : .9; q[4] = -.4; q[5] = k > .5 ? -.9 : -.1; q[12] = k > .5 ? -.5 : .5; }
          }
          const slip = S.theirs(c.a, q, t); if (slip) w = slip.face; if (w !== null) j.face += Math.atan2(Math.sin(w - j.face), Math.cos(w - j.face)) * Math.min(1, dt * (n.mach > 0 ? 25 : 12)); if (down) j.tilt = down.tilt; else if (slip) j.tilt = slip.tilt; else j.tilt += ((n.mach > 0 ? .5 : c.a.way2 === 'run' && c.st === 'run' ? clamp(Math.hypot(c.a.v.x, c.a.v.z) * .009, 0, .24) : 0) - j.tilt) * Math.min(1, dt * 8); j.show(slip ? real() : dt, scene2, env, slip ? slip.spin : 0, slip ? 0 : bounty.run.leaning(c.a, dt)); if (down) settle(j); if (slip) { S.stands(j, slip); if (slip.tilt < -6) j.tilt = 0; } j.scan(eyes && c.st === 'run', m.glow.material.color); j.glow(eyes && c.st === 'run' && bounty.run.distant(n, c.a), m.glow.material.color);
        }
        m.g.visible = live && !(c.st === 'you' && eyes); m.foot.visible = live && (c.st === 'lies' || c.st === 'duel'); m.tag.visible = live && c.st !== 'you'; if (!live) continue; for (const o of [m.g, m.foot, m.tag]) home2(o, scene2); const u = c.left / c.full, hot = tone(c.left); m.glow.material.color.set(hot).multiplyScalar(soft() ? 1.1 : 1.35 + .15 * Math.sin(t * (2 + 4 * (1 - u)))); m.foot.material.color.set(hot);
        const back = (o, q, x, y, z, s) => { o.updateMatrixWorld(true); worn(m.g, q, x, y, z); m.g.position.applyMatrix4(o.matrixWorld); m.g.quaternion.premultiply(Q.setFromRotationMatrix(M.extractRotation(o.matrixWorld))); m.g.scale.setScalar(s); };
        if (c.st === 'run') back(j.group, j.pose, 0, -.02, -.27, 1); else if (c.st === 'you') { back(hero, me, slot ? .17 : mine().length > 1 ? -.17 : 0, 0, -.33, .9); slot++; } else { const p = c.st === 'duel' ? c.spot : c.p; m.g.position.copy(p).y += .25 + (soft() ? 0 : Math.sin(t * 1.7) * .06); m.g.rotation.set(0, t * .7, 0); m.g.scale.setScalar(1.25); m.foot.position.copy(p).y += .08; m.foot.scale.set(1.1, 1, 1.1); }
        const p = c.st === 'duel' ? c.spot : c.p; m.tag.position.copy(p).y += c.st === 'run' ? 2.55 : 1.7; label(c); m.tag.material.opacity = c === aim() ? 1 : .8;
      }
      F.draw(dt, scene2, !!low);
    }
  };
  let now2 = 0; return api;
}
