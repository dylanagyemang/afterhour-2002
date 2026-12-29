// The siege of the Warren, 2602. Everyone who is left lives in there, behind a shield that runs on three old generators out in the
// street. Every so often what hatched under the crust comes for them all at once. You hold the street for six waves. Two from the
// Warren always fly with you, your friends come if you call (js/crew.js), and when something big turns up so do more flyers.
import * as THREE from 'three';
import { GB, clamp, lerp, mat, rng } from './core.js';
import { dressed, figure } from './people.js';

const V = THREE.Vector3, FULL = 240, BASE = [-318, .15, 121], SPOTS = [[-337, 131], [-318, 129], [-299, 127]], BOSS = [2, 5], TIME = 100;
const WAVES = [{ skitter: 6, mite: 6 }, { spitter: 2, skitter: 6, drifter: 4 }, { skitter: 6, elder: 1 }, { ram: 2, stalker: 3, ray: 3, skitter: 4 }, { brood: 3, spitter: 3, drifter: 4, mite: 4 }, { skitter: 6, ray: 3, elder: 1, colossus: 1 }], WAGES = [20, 30, 60, 45, 50, 140];
const GUARDS = [['Sable', '#7fe8a8'], ['Moss', '#ffd36a']], MORE = [['Kestrel', '#7fe8ff'], ['Ash', '#ff8ad0'], ['Lark', '#c9f02e'], ['Rook', '#ffd21a'], ['Swift', '#7fe8ff'], ['Ember', '#ff9a5a']];

export function createSiege(scene, world, pl, store, { hint, snd, xeno, crew, ready, near3, fame, soft }) {
  const base = new V(...BASE), tmp = new V(), looks = new Map(), pillar = new THREE.Group(), plane = new THREE.PlaneGeometry(1, 1), bar = c => new THREE.MeshBasicMaterial({ color: c, depthTest: false, transparent: true }), dark = bar('#0c1a12'), green = bar('#7fe8a8'), red = bar('#ff6a3c');
  let now = null, wait = 260 + Math.random() * 160, gens = null, sewn = 0, post = null, wins = Math.max(0, +store.get('sieges', 0) || 0), here = false; // now: { stage: 'flare' or 'fight', t }
  // Solid red, not light on light: it has to show against a bright sky as well.
  for (const [r, o] of [[1.1, .8], [3.6, .28]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.5, r, 260, 14, 1, true), new THREE.MeshBasicMaterial({ color: '#ff1f14', transparent: true, opacity: o, depthWrite: false, fog: false, side: THREE.DoubleSide })); m.userData.o = o; m.position.y = 130; pillar.add(m); } pillar.position.copy(base); pillar.visible = false; scene.add(pillar);
  const dress = (name, glass, i) => { if (!looks.has(name)) { const d = dressed('street', rng(i * 53 + 9)); looks.set(name, figure({ ...d, visor: true, ink: { ...d.ink, top: ['#7a6a4a', '#55624a', '#6b4f3e'][i % 3], glass, trim: glass } })); } return looks.get(name); };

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
    if (!gens) build(); for (const g of gens) { g.hp = FULL; g.safe = g.sore = 0; } now = { stage: 'fight', t: 0, lost: false }; for (const l of [GUARDS, MORE]) l.forEach(([n, c], i) => dress(n, c, i + (l === MORE ? 2 : 0))); ready();
    xeno.launch('siege', 2, { mute: true, at: base, waves: WAVES, wages: WAGES, preys: gens, wound, most: 12, bold: 4, lead: .32, reach: 92, wide: true, rest: 6, label: () => `Siege ${clamp(xeno.wave + 1, 1, WAVES.length)} / ${WAVES.length}`,
      begin(n) {
        crew.send(flyers(GUARDS, 'guard', 0).filter(g => !crew.mates.some(m => m.on && m.name === g.name)), .4); const boss = BOSS.indexOf(n);
        if (boss >= 0) { crew.send(flyers(MORE.slice(boss * 3, boss * 3 + 3), 'more', 2 + boss * 3), .7); hint(boss ? 'The ground shakes. The biggest of them are here! Every flyer who can is coming to help.' : 'Something big is coming. Three more flyers are on their way to you!', 5); snd.warn?.(); snd.boom?.(.8); }
        else if (n) hint(['', 'Some of them spit, some of them fly. Watch the generators.', '', 'Rams and stalkers! Get between them and the generators.', 'Broods. Kill one and its young climb out.'][n], 3.5); snd.shriek?.();
      },
      hatched(a) { if (a.swat && Math.random() < .55) a.prey = any(); else if (a.prey && a.prey.hp <= 0) a.prey = any(); },
      between(n) { crew.release('more'); let fixed = 0; for (const g of gens) { if (g.hp < FULL) fixed++; g.hp = Math.min(FULL, g.hp > 0 ? g.hp + FULL * .3 : FULL * .35); } hint(`${BOSS.includes(n) ? 'The big one is down, and the extra flyers head home.' : 'They pull back.'}${fixed ? ' People run out of the Warren and patch up the generators.' : ''} Catch your breath.`, 4.5); } });
    hint(near3('They want the generators. Without them the shield over the Warren goes out. Hold the street!', 'They want the three generators. Without them the shield over the Warren goes out. Hit whatever goes for them and it turns on you.', 'They want the three generators. Without them the shield over the Warren goes out. Hit whatever goes for them and it turns on you.'), 7); snd.alarm?.();
  }
  // From the fight: how it went.
  function ended(how) {
    const o = now; if (!o) return; now = null; wait = 420 + Math.random() * 260; if (how === 'won') { store.set('sieges', ++wins); snd.cheer?.(1); snd.chime(); hint(`The Warren stands! ${xeno.earned} credits, and everyone in there knows your name.${fame(15)}${wins > 1 ? ` That is siege number ${wins}.` : ''}`, 8); }
    else hint(o.lost ? 'The generators are out. The people of the Warren get away through the tunnels, and come back when it is over.' : how === 'down' ? 'They run over you.' : 'You leave the street to them. The Warren shuts its doors and waits it out.', 6);
  }

  const api = {
    base, WAVES, get now() { return now; }, get on() { return now?.stage === 'fight'; }, get gens() { return gens; }, get wins() { return wins; }, set wait(v) { wait = v; }, get wait() { return wait; }, fight, ended,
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
        g.g.visible = show; g.b.visible = false; if (!show) continue; const u = g.hp / FULL, k = g.hp > 0 ? (.75 + .25 * Math.sin(t * 2 + g.n * 2)) * (soft() ? .8 : 1) : .06; g.glow.material.color.setRGB(lerp(1.5, .35, u) * k, lerp(.35, 1.5, u) * k, lerp(.12, .8, u) * k); g.g.position.x = g.p.x + (soft() ? 0 : Math.sin(t * 50) * .05 * g.sore);
        if (api.on) { g.b.visible = true; g.b.position.set(g.p.x, g.p.y + 3.1, g.p.z); g.b.quaternion.copy(cam.quaternion); g.fill.material = u > .4 ? green : red; g.fill.scale.set(Math.max(.001, 2 * u), .11, 1); g.fill.position.x = -(1 - u); g.fill.position.z = .01; }
      }
    }
  };
  return api;
}
