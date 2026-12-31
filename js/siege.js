// The siege of the Warren, 2602. Everyone who is left lives in there, behind a shield that runs on three old generators out in the
// street. Every so often what hatched under the crust comes for them all at once. You hold the street for six waves. Two from the
// Warren always fly with you, your friends come if you call (js/crew.js), and when something big turns up so do more flyers.
import * as THREE from 'three';
import { GB, clamp, lerp, mat, rng } from './core.js';
import { dressed, figure } from './people.js';
import { opened } from './deeds.js';

const V = THREE.Vector3, FULL = 240, BASE = [-318, .15, 121], SPOTS = [[-337, 131], [-318, 129], [-299, 127]], BOSS = [2, 5], TIME = 100;
const WAVES = [{ skitter: 6, mite: 6 }, { spitter: 2, skitter: 6, drifter: 4 }, { skitter: 6, elder: 1 }, { ram: 2, stalker: 3, ray: 3, skitter: 4 }, { brood: 3, spitter: 3, drifter: 4, mite: 4 }, { skitter: 6, ray: 3, elder: 1, colossus: 1 }], WAGES = [20, 30, 60, 45, 50, 140];
const GUARDS = [['Sable', '#7fe8a8'], ['Moss', '#ffd36a']], MORE = [['Kestrel', '#7fe8ff'], ['Ash', '#ff8ad0'], ['Lark', '#c9f02e'], ['Rook', '#ffd21a'], ['Swift', '#7fe8ff'], ['Ember', '#ff9a5a']];

export function createSiege(scene, world, pl, store, { hint, snd, xeno, crew, ready, near3, fame, soft }) {
  const base = new V(...BASE), tmp = new V(), looks = new Map(), pillar = new THREE.Group(), plane = new THREE.PlaneGeometry(1, 1), bar = c => new THREE.MeshBasicMaterial({ color: c, depthTest: false, transparent: true }), dark = bar('#0c1a12'), green = bar('#7fe8a8'), red = bar('#ff6a3c');
  let now = null, wait = 260 + Math.random() * 160, gens = null, sewn = 0, post = null, wins = Math.max(0, +store.get('sieges', 0) || 0), here = false, lit = null; // lit: how many still run while their cores are gone (js/cores.js), or null. now: { stage: 'flare' or 'fight', t }
  // Solid red, not light on light: it has to show against a bright sky as well.
  for (const [r, o] of [[1.1, .8], [3.6, .28]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.5, r, 260, 14, 1, true), new THREE.MeshBasicMaterial({ color: '#ff1f14', transparent: true, opacity: o, depthWrite: false, fog: false, side: THREE.DoubleSide })); m.userData.o = o; m.position.y = 130; pillar.add(m); } pillar.position.copy(base); pillar.visible = false; scene.add(pillar);
  const dress = (name, glass, i) => { if (!looks.has(name)) { const d = dressed('street', rng(i * 53 + 9)); looks.set(name, figure({ ...d, visor: true, ink: { ...d.ink, top: ['#7a6a4a', '#55624a', '#6b4f3e'][i % 3], glass, trim: glass } })); } return looks.get(name); };

  /* ---- where they come from ---- */
  // Open street all round the Warren and the square in the middle of it, never a room or a covered alley. Every free square of ground knows how
  // far it is to the generators, so whatever lands behind the walls finds its way round them, or out through the alleys.
  const LOW = [-386, 92], CELL = 1.5, NX = 124, NZ = 136, far = new Float32Array(NX * NZ), ZONES = [['street', 34], ['west', 16], ['east', 16], ['square', 26], ['back', 8]], spots = {};
  const cellOf = (x, z) => { const i = Math.floor((x - LOW[0]) / CELL), k = Math.floor((z - LOW[1]) / CELL); return i < 0 || k < 0 || i >= NX || k >= NZ ? -1 : k * NX + i; }, mid = (n, o) => o.set(LOW[0] + (n % NX + .5) * CELL, .15, LOW[1] + ((n / NX | 0) + .5) * CELL);
  function survey() {
    const free = new Uint8Array(NX * NZ), p = new V(), line = []; for (let n = 0; n < free.length; n++) { mid(n, p); free[n] = Math.abs(world.floor(p.x, p.z, 1.2) - .15) < .5 && [[.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]].every(([a, b]) => !world.solid(p.x + a, 1.1, p.z + b)) ? 1 : 0; } far.fill(1e9);
    for (const g of gens) for (let a = 0; a < 8; a++) { const n = cellOf(g.p.x + Math.sin(a * .785) * 2.6, g.p.z + Math.cos(a * .785) * 2.6); if (n >= 0 && free[n] && far[n] > 1) { far[n] = 0; line.push(n); } }
    for (let q = 0; q < line.length; q++) { const n = line[q], i = n % NX; for (const m of [i ? n - 1 : -1, i < NX - 1 ? n + 1 : -1, n - NX, n + NX]) if (m >= 0 && m < free.length && free[m] && far[m] > 1e8) { far[m] = far[n] + 1; line.push(m); } }
    for (const [z] of ZONES) spots[z] = []; for (const n of line) { mid(n, p); if (world.ceil(p.x, p.z, 1.6) < 1e8 || gens.some(g => g.p.distanceTo(p) < 9)) continue; const { x, z } = p, zone = z < 137 ? x > -366 && x < -222 ? 'street' : x < -300 ? 'west' : 'east' : z > 282 ? 'back' : x < -365 ? 'west' : x > -223 && x < -204 ? 'east' : x > -308 && x < -280 && z > 194 && z < 231 ? 'square' : ''; if (zone) spots[zone].push(n); }
  }
  // Big ones need the width of the street, and flyers would only get stuck behind the towers.
  function spot(kind, big, fly) {
    const l = big ? [ZONES[0]] : fly ? ZONES.slice(0, 3) : ZONES; let r = Math.random() * l.reduce((n, z) => n + z[1], 0), i = 0; while (i < l.length - 1 && (r -= l[i][1]) > 0) i++; const from = spots[l[i][0]]?.length ? spots[l[i][0]] : spots.street; if (!from?.length) return null; const p = new V();
    for (let k = 0; k < 40; k++) { mid(from[Math.random() * from.length | 0], p); if (fly && p.z > 170) continue; if (p.distanceTo(pl.p) > 8 && xeno.foes.every(f => f.p.distanceTo(p) > 3) && (!big || [[2, 0], [-2, 0], [0, 2], [0, -2]].every(([x, z]) => !world.solid(p.x + x, 1.5, p.z + z)))) return p; } return p;
  }
  // The next bit of ground on the way there, or nothing once it is close enough to see for itself.
  const step = new V(); function trek(a, T, dt) {
    let n = cellOf(a.p.x, a.p.z); if (n >= 0 && far[n] > 1e8) for (const d of [1, -1, NX, -NX, NX + 1, NX - 1, 1 - NX, -1 - NX]) if (far[n + d] < 1e8) { n += d; break; } if (n < 0 || !(far[n] < 1e8) || far[n] < 9 || a.hp < a.d.hp || a.p.distanceTo(pl.p) < 11) { a.trek = false; return null; }
    a.lag = (a.lag || 0) + dt; if (far[n] < (a.best ?? 1e9)) { a.best = far[n]; a.lag = 0; } let m = n; for (let i = 0; i < (a.lag > 2 ? 7 : 3); i++) { const x = m % NX; let b = m; for (const q of [x ? m - 1 : m, x < NX - 1 ? m + 1 : m, m - NX, m + NX]) if (far[q] < far[b]) b = q; m = b; } mid(m, step); step.y = a.p.y; if (a.lag > 3.5) { a.p.set(step.x, .15, step.z); a.lag = 0; } return step; // caught on something: over it
  }

  /* ---- the generators ---- */
  // The nearest free bit of street.
  function open(x, z) { const p = new V(x, .15, z); for (let k = 0; k < 40; k++) { const w = k * 2.4, R = k * .16; p.set(x + Math.sin(w) * R, .15, z + Math.cos(w) * R); if (Math.abs(world.floor(p.x, p.z, 1.2) - .15) < .25 && [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => !world.solid(p.x + a, 1.2, p.z + b))) break; } p.y = world.floor(p.x, p.z, 1.2); return p; }
  function build() {
    raise();
    const g = new GB(), steel = [.34, .37, .36], rust = [.45, .26, .15], black = [.09, .1, .11]; g.box(0, 0, 0, 2, .32, 1.7, black).box(0, .32, 0, 1.7, .14, 1.4, rust).box(0, 1.98, 0, 1.5, .16, 1.2, rust).box(0, 2.12, 0, .9, .14, .7, steel); for (const x of [-1, 1]) for (const z of [-1, 1]) g.box(x * .66, 1.18, z * .5, .1, 1.54, .1, steel); for (const s of [-1, 1]) g.box(s * .84, .46, 0, .12, .7, .8, steel).box(s * .2, 2.26, 0, .06, .5, .06, steel); g.box(0, .5, .66, .7, .45, .1, black).box(-.14, .66, .72, .2, .12, .02, [.5, 1, .6], 1.4);
    const shell = g.geo(), core = new THREE.CylinderGeometry(.36, .36, 1.36, 12), skin = mat({ side: THREE.DoubleSide, uniforms: { uEra: { value: 0 } } });
    gens = SPOTS.map(([x, z], i) => { const p = open(x, z);
      const o = new THREE.Group(), glow = new THREE.Mesh(core, new THREE.MeshBasicMaterial({ color: '#7fe8a8' })), b = new THREE.Group(), back = new THREE.Mesh(plane, dark), fill = new THREE.Mesh(plane, green); glow.position.y = 1.18; o.add(new THREE.Mesh(shell, skin), glow); o.position.copy(p); o.rotation.y = i * .3 - .3; back.scale.set(2.08, .2, 1); back.renderOrder = 8; fill.renderOrder = 9; b.add(back, fill); b.visible = false; scene.add(o, b); return { n: i, p, v: new V(), face: 0, h: 2.2, hp: FULL, g: o, glow, b, fill, safe: 0, sore: 0 }; });
  }
  // The siren post in the street: press use there and it begins.
  function raise() {
    const g = new GB(), steel = [.34, .37, .36], red = [.75, .16, .1]; g.box(0, 0, 0, .8, .2, .8, [.09, .1, .11]).box(0, .2, 0, .16, 3, .16, steel).box(0, 1, .14, .44, .56, .16, red).box(0, 1.2, .24, .2, .2, .06, [1, .85, .3], 1.4); for (const s of [-1, 1]) g.box(s * .36, 2.8, 0, .5, .4, .4, red);
    const p = open(-309, 121), o = new THREE.Group(), c = document.createElement('canvas'); c.width = 512; c.height = 96; const x = c.getContext('2d'); x.fillStyle = '#1c0806'; x.fillRect(0, 0, 512, 96); x.strokeStyle = x.fillStyle = '#ff8a5a'; x.lineWidth = 5; x.strokeRect(3, 3, 506, 90); x.font = 'bold 46px monospace'; x.textAlign = 'center'; x.fillText('START THE SIEGE', 256, 64, 480);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c) })); s.position.y = 4; s.scale.set(4, .75, 1); o.add(new THREE.Mesh(g.geo(), mat({ side: THREE.DoubleSide, uniforms: { uEra: { value: 0 } } })), s); o.position.copy(p); o.rotation.y = Math.PI; scene.add(o); post = { p, g: o, s };
  }
  const up = () => gens.filter(g => g.hp > 0);
  function wound(g, n) {
    if (g.hp <= 0 || g.safe > 0) return; const was = g.hp; g.hp = Math.max(0, g.hp - n); g.safe = .25; g.sore = 1; xeno.burst(tmp.copy(g.p).setY(g.p.y + 1.2), 5, '#ffe28a', 5, 4); if (g.hp > 0) { if (was > FULL * .4 && g.hp <= FULL * .4) { snd.warn?.(); hint('A generator is about to go. Get them off it!', 2.5); } return; }
    xeno.burst(tmp.copy(g.p).setY(g.p.y + 1.2), 26, '#ff8a3c', 9, 7, 1.5); snd.boom?.(.9); snd.alarm?.(); const n2 = up().length; if (!n2) { now.lost = true; return xeno.stop('The last generator goes out, and the shield with it.'); } hint(n2 > 1 ? 'A generator is out. Two are left!' : 'One generator left! Hold it!', 3);
    for (const f of xeno.foes) if (f.prey === g) f.prey = Math.random() < .6 ? any() : null;
  }
  const any = () => { const l = up(); return l[Math.random() * l.length | 0] || null; };

  /* ---- the fight ---- */
  const flyers = (l, role, k) => l.map(([name, glass], i) => ({ name, dress: dress(name, glass, i + k), role }));
  function fight() {
    if (!gens) build(); survey(); for (const g of gens) { g.hp = FULL; g.safe = g.sore = 0; } now = { stage: 'fight', t: 0, lost: false }; for (const l of [GUARDS, MORE]) l.forEach(([n, c], i) => dress(n, c, i + (l === MORE ? 2 : 0))); ready();
    xeno.launch('siege', 2, { mute: true, at: base, waves: WAVES, wages: WAGES, preys: gens, wound, most: 12, bold: 4, lead: .32, reach: 135, leash: 175, spot, trek, wide: true, rest: 6, label: () => `Siege ${clamp(xeno.wave + 1, 1, WAVES.length)} / ${WAVES.length}`,
      begin(n) {
        crew.send(flyers(GUARDS, 'guard', 0).filter(g => !crew.mates.some(m => m.on && m.name === g.name)), .4); const boss = BOSS.indexOf(n);
        if (boss >= 0) { crew.send(flyers(MORE.slice(boss * 3, boss * 3 + 3), 'more', 2 + boss * 3), .7); hint(boss ? 'The ground shakes. The biggest of them are here! Every flyer who can is coming to help.' : 'Something big is coming. Three more flyers are on their way to you!', 5); snd.warn?.(); snd.boom?.(.8); }
        else if (n) hint(['', 'Some of them spit, some of them fly. Watch the generators.', '', 'Rams and stalkers! Get between them and the generators.', 'Broods. Kill one and its young climb out.'][n], 3.5); snd.shriek?.();
      },
      hatched(a) { if (!a.swat) a.trek = true; if (a.swat && Math.random() < .55) a.prey = any(); else if (a.prey && a.prey.hp <= 0) a.prey = any(); },
      between(n) { crew.release('more'); let fixed = 0; for (const g of gens) { if (g.hp < FULL) fixed++; g.hp = Math.min(FULL, g.hp > 0 ? g.hp + FULL * .3 : FULL * .35); } hint(`${BOSS.includes(n) ? 'The big one is down, and the extra flyers head home.' : 'They pull back.'}${fixed ? ' People run out of the Warren and patch up the generators.' : ''} Catch your breath.`, 4.5); } });
    hint(near3('They want the generators. Without them the shield over the Warren goes out. Hold the street!', 'They want the three generators, and they come from all sides: the street, round the walls and out of the square in the Warren. Hit whatever goes for the generators and it turns on you.', 'They want the three generators, and they come from all sides: the street, round the walls and out of the square in the Warren. Hit whatever goes for them and it turns on you.'), 7); snd.alarm?.();
  }
  // From the fight: how it went.
  function ended(how) {
    const o = now; if (!o) return; now = null; wait = 420 + Math.random() * 260; if (how === 'won') { store.set('sieges', ++wins); snd.cheer?.(1); snd.chime(); hint(`The Warren stands! ${xeno.earned} credits, and everyone in there knows your name.${fame(15)}${wins > 1 ? ` That is siege number ${wins}.` : ''}${opened(store, 'sieges')}`, 8); }
    else hint(o.lost ? 'The generators are out. The people of the Warren get away through the tunnels, and come back when it is over.' : how === 'down' ? 'They run over you.' : 'You leave the street to them. The Warren shuts its doors and waits it out.', 6);
  }

  const api = {
    base, WAVES, set lit(v) { lit = v; }, get now() { return now; }, get on() { return now?.stage === 'fight'; }, get gens() { return gens; }, get spots() { return spots; }, spot, survey, far: p => far[cellOf(p.x, p.z)], get wins() { return wins; }, set wait(v) { wait = v; }, get wait() { return wait; }, fight, ended,
    flare() { if (now) return; now = { stage: 'flare', t: 0 }; hint('A red flare over the Warren! They are coming for everyone in there. Get to the street in front of it.', 7); snd.alarm?.(); },
    near: p => here && !now && !!post && p.y < post.p.y + 3 && Math.hypot(p.x - post.p.x, p.z - post.p.z) < 2.8,
    get post() { return post; },
    dots: () => !now ? here && post ? [{ p: post.p, col: '#ff8a5a' }] : [] : now.stage === 'flare' ? [{ p: base, col: '#ff2a1a' }] : gens.map(g => ({ p: g.p, col: g.hp > 0 ? '#c9fff0' : '#6a5a52' })),
    goal() { if (!now) return null; if (now.stage === 'flare') return { p: base, name: 'WARREN' }; const g = up().filter(g => g.hp < FULL * .7).sort((a, b) => a.hp - b.hp)[0]; return g ? { p: g.p, name: 'DEFEND' } : null; },
    // c: era; out: under the open sky; open: nothing else going on; often: whether it may begin by itself.
    update(dt, c) {
      here = c.era === 1; if (!here) { if (now) { if (now.stage === 'fight') xeno.stop(''); now = null; } wait = Math.max(wait, 120); return; } if (!gens) build();
      for (const g of gens) { g.safe -= dt; g.sore = Math.max(0, g.sore - dt * 3); const dx = pl.p.x - g.p.x, dz = pl.p.z - g.p.z, l = Math.hypot(dx, dz); if (l < 1.25 && l > .01 && pl.p.y < g.p.y + 1.9 && pl.p.y > g.p.y - 1) { pl.p.x = g.p.x + dx / l * 1.25; pl.p.z = g.p.z + dz / l * 1.25; } }
      if (!now) { if (c.often && c.open && (wait -= dt) <= 0) api.flare(); return; } now.t += dt; if (now.stage !== 'flare') return; if (now.t > 1 + sewn * .4 && sewn < 8) { const i = sewn++; i < 2 ? dress(...GUARDS[i], i) : dress(...MORE[i - 2], i); } // their clothes are made while you are on your way
      if (c.out && c.open && Math.hypot(pl.p.x - base.x, pl.p.z - base.z) < 50 && pl.p.y < 45) return fight(); if (now.t > TIME) { now = null; wait = 300 + Math.random() * 200; hint('The flare goes out. They held the Warren without you, just.', 5); }
    },
    draw(dt, t, cam) {
      const flare = now?.stage === 'flare'; pillar.visible = flare; if (flare) for (const m of pillar.children) m.material.opacity = m.userData.o * (soft() ? .8 : .88 + .12 * Math.sin(t * 1.6)); if (!gens) return;
      const show = here && Math.hypot(cam.position.x - base.x, cam.position.z - base.z) < 190; post.g.visible = show; post.s.visible = !now; for (const g of gens) {
        g.g.visible = show; g.b.visible = false; if (!show) continue; const u = g.hp / FULL, k = g.hp > 0 && (lit === null || g.n < lit) ? (.75 + .25 * Math.sin(t * 2 + g.n * 2)) * (soft() ? .8 : 1) : .06; g.glow.material.color.setRGB(lerp(1.5, .35, u) * k, lerp(.35, 1.5, u) * k, lerp(.12, .8, u) * k); g.g.position.x = g.p.x + (soft() ? 0 : Math.sin(t * 50) * .05 * g.sore);
        if (api.on) { g.b.visible = true; g.b.position.set(g.p.x, g.p.y + 3.1, g.p.z); g.b.quaternion.copy(cam.quaternion); g.fill.material = u > .4 ? green : red; g.fill.scale.set(Math.max(.001, 2 * u), .11, 1); g.fill.position.x = -(1 - u); g.fill.position.z = .01; }
      }
    }
  };
  return api;
}
