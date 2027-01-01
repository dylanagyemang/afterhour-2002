// The rift siege, 2602. Something large is working its way through over the Halo. It feeds on five rifts that tear open all over the map:
// in the parks and streets, out on the dry bed of the sea, and always one at the mouth of the old sewer outfall. From further off only the
// visor can feel them, so you look for them in first person. Whatever guards a rift comes out as you get close; beat it and the rift shuts.
// Then, or when the time is up, the sky over the Halo opens and it ends there: three waves, and the one that made the rifts.
import * as THREE from 'three';
import { GB, clamp, lerp, mat } from './core.js';
import { opened } from './deeds.js';

const V = THREE.Vector3, TAU = Math.PI * 2, RIFTS = 5, TIME = 420, LAST = 180, SEEN = 130, WAKE = 34, HALO = [-32, 32];
const SITES = [
  { name: 'the old sewer outfall', at: [126, -334], sea: true, must: true }, { name: 'the dry sea past the pier', at: [-168, 398], sea: true }, { name: 'the dry sea in the east', at: [420, 60], sea: true }, { name: 'the dry sea in the west', at: [-420, -60], sea: true }, { name: 'the dry sea in the south', at: [120, 345], sea: true },
  { name: 'Blue Hour Park', at: [-252, -219] }, { name: 'Mirrorball Park', at: [168, 200] }, { name: 'North Quay', at: [42, -265] }, { name: 'Midtown', at: [84, -42] }, { name: 'the West Yards', at: [-250, -40] }
];
// By how many you have shut before this one.
const GUARD = [[{ skitter: 5 }, { skitter: 4, spitter: 1 }], [{ mite: 6, brood: 1 }, { stalker: 2, skitter: 3 }], [{ ram: 2, skitter: 3 }, { warden: 1, spitter: 2, mite: 3 }], [{ drifter: 3, skitter: 3 }, { stalker: 2, ray: 2, spitter: 1 }], [{ brood: 2, ram: 1 }, { warden: 2, skitter: 4 }]], WORTH = [[8, 12], [10, 14], [12, 18], [14, 20], [16, 24]];
const FINAL = [{ skitter: 6, mite: 5, drifter: 2 }, { ram: 2, stalker: 2, ray: 2, skitter: 3 }, { elder: 1, warden: 1, spitter: 2, skitter: 3 }, { colossus: 1, skitter: 3 }], PAY = [25, 35, 50, 200], BOSS = 3, TYRANT = 'The Rift Tyrant';
const NOISE = 'float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}';
const clock = s => `${Math.max(0, s) / 60 | 0}:${String(Math.max(0, Math.ceil(s)) % 60).padStart(2, '0')}`;

export function createRifts(scene, world, pl, store, { hint, snd, xeno, crew, ready, near3, fame, look, soft, jolt, view }) {
  const tmp = new V(), dir = new V(), hud = document.getElementById('rifts'), heart = new V(HALO[0], 0, HALO[1]);
  let now = null, here = false, post = null, boss = null, steps = 0, ping = 0, wrote = 0, wins = Math.max(0, +store.get('riftsieges', 0) || 0);
  // now: { stage: 'hunt', 'halo' (it is open and waits for you) or 'last', left: seconds, list, cur: the rift you are fighting at }

  /* ---- what one looks like ---- */
  // A slit that turns to you, with a hem of light and something moving behind it. echo: the same slit as the visor feels it, through walls.
  const slit = echo => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: !echo, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, k: { value: 0 }, a: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float t,k,a;varying vec2 u;${NOISE}void main(){float j=(n(vec2(u.y*4.,t*.22))-.5)*.36+(n(vec2(u.y*15.,t*.4))-.5)*.1,w=k*.25*pow(max(0.,1.-u.y*u.y),.75)*(.65+.6*n(vec2(u.y*6.+3.,t*.2))),d=abs(u.x-j)-w;float fade=1.-smoothstep(.78,1.,abs(u.y));${echo ? 'float l=smoothstep(.09,.0,abs(d))*step(.001,w),b=smoothstep(.5,0.,d);gl_FragColor=vec4(mix(vec3(.35,.8,1.),vec3(.85,1.,1.),l),(l*.75+b*b*.4)*fade*a);' : 'float e=smoothstep(.42,0.,d)*step(.001,w),in_=smoothstep(.012,-.03,d);vec3 c=mix(mix(vec3(.5,.08,.95),vec3(1.,.72,1.),e*e*e)*(.5+e),vec3(.02,.0,.05)+vec3(.75,.15,1.)*pow(n(vec2(u.x*11.,u.y*5.-t*.6)),3.),in_);gl_FragColor=vec4(c,max(in_*.96,e*e*.85)*fade*a);'}}` });
  const plane = new THREE.PlaneGeometry(2, 2), pool = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), stone = new THREE.IcosahedronGeometry(1, 0), stoneM = new THREE.MeshBasicMaterial({ color: '#4a3a66' });
  function tear(w, h, rocks) {
    const g = new THREE.Group(), face = new THREE.Mesh(plane, slit(false)), echo = new THREE.Mesh(plane, slit(true)), glow = new THREE.Mesh(pool, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { a: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float a;varying vec2 u;void main(){float r=length(u);gl_FragColor=vec4(.62,.25,1.,a*pow(max(0.,1.-r),1.6)*.75);}' })), bits = Array.from({ length: rocks }, (_, i) => { const m = new THREE.Mesh(stone, stoneM); m.userData = { w: i * 2.4, r: w * (.55 + Math.random() * .6), y: (Math.random() - .5) * h * 1.3, v: .2 + Math.random() * .4 }; m.scale.set(.12 + Math.random() * .22, .1 + Math.random() * .16, .12 + Math.random() * .2).multiplyScalar(h / 5); g.add(m); return m; });
    for (const m of [face, echo]) { m.scale.set(w, h, 1); m.frustumCulled = false; } face.renderOrder = 5; echo.renderOrder = 9; glow.position.y = .06 - h * 1.02; glow.scale.setScalar(w * 1.7); g.add(face, echo, glow); g.visible = false; scene.add(g); return { g, face, echo, glow, bits, h, k: 0 };
  }
  let great = null; const tears = []; // the great one over the Halo, and one for each site

  /* ---- where ---- */
  const ground = (x, z) => world.floor(x, z, world.base(x, z, -20) + 1);
  function room(x, z, f) { let n = 0; for (let i = 0; i < 12; i++) for (const R of [5, 11]) { const X = x + Math.sin(i / 12 * TAU) * R, Z = z + Math.cos(i / 12 * TAU) * R, g = world.floor(X, Z, f + 2.5); if (Math.abs(g - f) < 2.4 && !world.solid(X, g + 1.2, Z)) n++; } return n; }
  // The most open place near here, with nothing overhead.
  function clearing(x, z) { let best = null, s = -1; for (let k = 0; k < 40; k++) { const a = k * 2.4, r = k * .9, X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r, f = ground(X, Z); if (world.solid(X, f + 1, Z) || world.ceil(X, Z, f + 2) < 60) continue; const n = room(X, Z, f) - r * .1; if (n > s) { s = n; best = new V(X, f, Z); } if (n > 23) break; } return best || new V(x, ground(x, z), z); }
  const mix = l => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function raise() {
    const g = new GB(), steel = [.34, .37, .36], lit = [.75, .45, 1]; g.box(0, 0, 0, 1, .18, 1, [.09, .1, .11]).box(0, .18, 0, .3, 1, .3, steel).box(0, 1.1, .04, .9, .5, .3, [.14, .15, .2]).box(0, 1.2, .2, .7, .3, .03, lit, 1.4); for (const s of [-1, 1]) g.box(s * .36, 1.6, 0, .06, 1.1, .06, steel).box(s * .36, 2.7, 0, .16, .16, .16, lit, 1.6);
    const p = clearing(HALO[0] - 12, HALO[1] + 10), o = new THREE.Group(), c = document.createElement('canvas'); c.width = 512; c.height = 96; const x = c.getContext('2d'); x.fillStyle = '#12061f'; x.fillRect(0, 0, 512, 96); x.strokeStyle = x.fillStyle = '#c99aff'; x.lineWidth = 5; x.strokeRect(3, 3, 506, 90); x.font = 'bold 46px monospace'; x.textAlign = 'center'; x.fillText('SEAL THE RIFTS', 256, 64, 480);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c) })); s.position.y = 3.7; s.scale.set(4, .75, 1); o.add(new THREE.Mesh(g.geo(), mat({ side: THREE.DoubleSide, uniforms: { uEra: { value: 0 } } })), s); o.position.copy(p); o.rotation.y = Math.atan2(-p.x, -p.z); scene.add(o); post = { p, g: o, s };
  }

  /* ---- the hunt ---- */
  const open = () => now ? now.list.filter(r => !r.shut) : [], shut = () => now.list.filter(r => r.shut).length, flat = p => Math.hypot(p.x - pl.p.x, p.z - pl.p.z);
  function start() {
    if (now) return; great ||= tear(25, 38, 16); const [must, sea, town] = [SITES.filter(s => s.must), mix(SITES.filter(s => s.sea && !s.must)).slice(0, 1), mix(SITES.filter(s => !s.sea)).slice(0, RIFTS - 2)];
    now = { stage: 'hunt', left: TIME, cur: null, told: 9, list: mix([...must, ...sea, ...town]).map((s, i) => { const p = clearing(...s.at), t = tears[i] ||= tear(3.4, 5, 7); t.k = 0; return { p, name: s.name, t, shut: false, known: false, rest: 0 }; }) };
    { const f = clearing(...HALO); heart.copy(f); } boss = null; ping = 1; ready(); snd.alarm?.(); snd.boom?.(.9); snd.shriek?.();
    hint(near3('Five rifts feed the one over the Halo. Only your visor can feel them: turn on First-person view in the menu and follow it.', `Five rifts feed the one over the Halo. Only your visor can feel them: press ${view(0)} for first person and follow it.`, `Five rifts feed the one over the Halo. Only your visor can feel them: press ${view(1)} for first person and follow it.`), 9);
  }
  // They leap out of the rift and land round it. from: where it is.
  function leap(a, from) {
    if (!a) return; const to = a.p.clone(); to.y = a.land ?? to.y; const o = tmp.copy(from).clone(); let t = -Math.random() * .25; a.st = 'led'; a.from = 0; a.t = 0; a.p.copy(o); a.v.set(0, 0, 0); a.fade = 1; const long = .55 + o.distanceTo(to) / 34;
    a.lead = (a, dt) => { t += dt; const u = clamp(t / long, 0, 1); a.fade = 1 - Math.min(1, u * 2.5); a.p.lerpVectors(o, to, u); a.p.y += Math.sin(Math.PI * u) * 2.6; a.face = Math.atan2(to.x - o.x, to.z - o.z); if (u < 1) return; a.fade = 0; xeno.ring(to, .4, a.r + 2, .35, '#c99aff', false); xeno.burst(tmp.copy(to).setY(to.y + .3), 8, '#b06bff', 5, 4); return false; };
  }
  // A place for one of them on open ground round p, not on top of you.
  function spot(p, r0, r1) { return (kind, big) => { const q = new V(); for (let i = 0; i < 40; i++) { const w = Math.random() * TAU, r = lerp(r0, r1, Math.random()); q.set(p.x + Math.sin(w) * r, 0, p.z + Math.cos(w) * r); q.y = world.floor(q.x, q.z, p.y + 3); if (Math.abs(q.y - p.y) < 3 && !world.solid(q.x, q.y + 1, q.z) && (!big || [[2, 0], [-2, 0], [0, 2], [0, -2]].every(([x, z]) => !world.solid(q.x + x, q.y + 1.5, q.z + z))) && q.distanceTo(pl.p) > 5 && xeno.foes.every(f => f.p.distanceTo(q) > 2)) return q; } return q.copy(p); }; }
  const middle = r => tmp.copy(r.p).setY(r.p.y + 3.4).clone();
  function guard(r) {
    const n = shut(), from = middle(r); now.cur = r; r.known = true; ready();
    xeno.launch('rift', 2, { mute: true, at: r.p, waves: GUARD[n], wages: WORTH[n], most: 9, bold: 3, lead: .3, reach: 80, rest: 2.6, spot: spot(r.p, 5, 13), left: 'You leave the rift behind. It is still open.', stay: 'A little further and you leave the rift open.', label: () => `Rift ${n + 1} / ${RIFTS}  \u00b7  ${clamp(xeno.wave + 1, 1, GUARD[n].length)} / ${GUARD[n].length}`,
      begin(i) { snd.shriek?.(); hint(i ? 'It is getting weaker. One more lot!' : `The rift at ${r.name} has felt you. Beat what comes out and it shuts.`, 3.5); }, hatched: a => leap(a, from), between() {} });
  }
  function close(r) { r.shut = true; const p = middle(r); xeno.ring(r.p, 1, 26, .9, '#d9b0ff', false); xeno.burst(p, 40, '#c99aff', 14, 8, 1.6); jolt(.4, r.p); snd.boom?.(1); snd.chime(); }

  /* ---- the Halo ---- */
  function gather(late) { now.stage = 'halo'; now.left = LAST; now.miss = open().length; for (const r of now.list) if (!r.shut) r.gone = true; snd.boom?.(1); snd.alarm?.(); jolt(.5, pl.p); hint(late ? `Time is up. The sky over the Halo tears open, and ${now.miss} ${now.miss > 1 ? 'rifts are' : 'rift is'} still feeding it!` : 'That was the last of them. What is behind them comes through at the Halo, now. Get there!', 7); }
  function last() {
    now.stage = 'last'; now.cur = null; boss = null; steps = 0; const more = now.miss, waves = FINAL.map((w, i) => ({ ...w, skitter: (w.skitter || 0) + (i === BOSS ? 0 : Math.min(4, more)) })), from = new V(heart.x * .5, heart.y + 11, heart.z * .5); ready();
    xeno.launch('maw', 2, { mute: true, at: heart, waves, wages: PAY, most: 11, bold: 4, lead: .3, reach: 105, leash: 90, rest: 5, spot: spot(heart, 6, 19), left: 'You leave the Halo to it.', stay: 'Do not leave the Halo now!', label: () => boss ? TYRANT : `Halo ${clamp(xeno.wave + 1, 1, waves.length)} / ${waves.length}`,
      begin(n) {
        snd.shriek?.(); if (!n) { hint('It is trying to come through. Hold the Halo!', 4); friends([['Sable', 0], ['Moss', 1]], 'guard'); } else if (n < BOSS) hint(n === 1 ? 'The tear gets wider. More of them!' : 'An elder! It is clearing the way for something.', 3.5);
        else { hint(`${TYRANT} steps through. This is the one that made the rifts. Bring it down!`, 6); snd.warn?.(); snd.boom?.(1); jolt(.6, heart); friends([['Kestrel', 2], ['Ash', 3], ['Lark', 0]], 'more'); }
      },
      hatched(a) { if (a.kind === 'colossus' && xeno.wave === BOSS && !boss) { boss = a; steps = 0; const hp = a.d.hp * (1.6 + .12 * more); a.name = TYRANT; a.d = { ...a.d, hp, size: a.d.size * 1.22, hard: true }; a.hp = hp; a.r *= 1.2; a.h *= 1.2; } leap(a, from); },
      between(n) { crew.release('more'); hint(n === BOSS - 1 ? 'It goes quiet. Catch your breath: something enormous is moving behind the tear.' : 'They pull back. Catch your breath.', 4); } });
  }
  const friends = (l, role) => crew.send(l.filter(([name]) => !crew.mates.some(m => m.on && m.name === name)).map(([name, k]) => ({ name, look: k, role })), .5);
  // Twice in the fight it steps out through a rift of its own and in again behind you, and does not come alone.
  function tyrant() {
    const a = boss; if (!a) return; if (!xeno.foes.includes(a)) { boss = null; return; } if (a.far) { steps = Math.max(steps, [.68, .36].filter(k => a.hp < a.d.hp * k).length); return; } /* it is after a friend just now */ if (a.st !== 'led') a.fade = Math.max(0, (a.fade || 0) - .08);
    if (steps > 1 || a.hp <= 0 || a.st !== 'chase' || a.air || a.hp > a.d.hp * [.68, .36][steps]) return; steps++; let t = 0, moved = false; a.st = 'led'; a.v.set(0, 0, 0); a.move = ''; snd.warn?.(); snd.boom?.(.8); xeno.ring(a.p, 6, .5, .8, '#c99aff', false); hint('It steps through a rift. Watch your back!', 3);
    a.lead = (a, dt) => {
      t += dt; if (t < .8) { a.fade = t / .8; return; } if (!moved) { moved = true; let q = null; for (let i = 0; i < 24 && !q; i++) { const w = pl.yaw + (Math.random() - .5) * (1 + i * .25), r = 9 + Math.random() * 4; tmp.set(pl.p.x + Math.sin(w) * r, 0, pl.p.z + Math.cos(w) * r); tmp.y = world.floor(tmp.x, tmp.z, heart.y + 2.5); if (Math.abs(tmp.y - heart.y) < 1.6 && Math.hypot(tmp.x - heart.x, tmp.z - heart.z) < 40 && [[0, 0], [2.4, 0], [-2.4, 0], [0, 2.4], [0, -2.4]].every(([x, z]) => !world.solid(tmp.x + x, tmp.y + 1.5, tmp.z + z))) q = tmp.clone(); } a.p.copy(q || heart); xeno.ring(a.p, .3, 5.5, 1, '#ff3a1c', true); }
      a.face = Math.atan2(pl.p.x - a.p.x, pl.p.z - a.p.z); a.fade = clamp(1 - (t - 1.1) / .7, 0, 1); if (t < 1.8) return; a.fade = 0; snd.boom?.(1); jolt(.5, a.p); xeno.ring(a.p, 1, 9, .5, '#ffb080', false); if (Math.hypot(pl.p.x - a.p.x, pl.p.z - a.p.z) < 5.5 && pl.p.y - a.p.y < 3) xeno.hurt(16, a.p, 15);
      for (let i = 0; i < 2 + steps; i++) leap(xeno.spawn(i ? 'skitter' : steps > 1 ? 'stalker' : 'spitter'), tmp.copy(a.p).setY(a.p.y + 3).clone()); return false;
    };
  }
  function over() { now = null; boss = null; for (const t of [...tears, great]) if (t) t.k = Math.min(t.k, 1); }
  // From the fight: how it went.
  function ended(how, kind) {
    if (!now) return; const r = now.cur; now.cur = null;
    if (kind === 'rift') { if (!r) return; if (how === 'won') { close(r); if (!open().length) return gather(false); const n = open().length; return hint(`The rift at ${r.name} shuts. ${n} ${n > 1 ? 'are' : 'is'} left, and ${clock(now.left)} on the clock.`, 5); } r.rest = how === 'down' ? 0 : 5; if (how === 'down') now.left = Math.max(20, now.left - 30); return; }
    const more = now.miss; over(); boss = null; if (how === 'won') { store.set('riftsieges', ++wins); xeno.ring(heart, 2, 60, 1.6, '#e8d0ff', false); jolt(.7, heart); snd.boom?.(1); snd.cheer?.(1); snd.chime(); hint(`${TYRANT} is gone, and the sky over the Halo knits shut. ${xeno.earned} credits.${fame(more ? 15 : 25)}${wins > 1 ? ` That is rift siege number ${wins}.` : ''}${opened(store, 'rifts')}`, 9); }
    else hint(how === 'down' ? 'It walks over you. The people in the Warren drive it back in the end, at a price.' : 'You leave the Halo to it. It takes the rest of them all night to drive it back.', 6);
  }

  /* ---- with friends ---- */
  // js/squad.js runs the fight. Here are the places, what you see of them, and the one at the end. Every rift is on the map from the start.
  const crewed = {
    pick(n) { const i = k => SITES.indexOf(k), sea = mix(SITES.filter(s => s.sea && !s.must)), town = mix(SITES.filter(s => !s.sea)); return mix([...SITES.filter(s => s.must), ...sea.slice(0, Math.max(1, n - 1 - town.length)), ...town].slice(0, n)).map(i); }, most: SITES.length, TIME, FINAL, PAY, GUARD, TYRANT, BOSS, WAKE, clock, leap, middle, spot, heart: () => heart,
    begin(sites) { great ||= tear(25, 38, 16); now = { stage: 'hunt', crew: true, left: TIME, cur: null, miss: 0, list: sites.map((n, i) => { const s = SITES[n], t = tears[i] ||= tear(3.4, 5, 7); t.k = 0; return { p: clearing(...s.at), name: s.name, t, shut: false, known: true, rest: 0, by: -1, lot: 0, ids: new Set() }; }) }; heart.copy(clearing(...HALO)); boss = null; steps = 0; snd.alarm?.(); snd.boom?.(.9); snd.shriek?.(); return now; },
    close(r) { close(r); }, gather(miss) { now.stage = 'halo'; now.cur = null; now.miss = miss; for (const r of now.list) if (!r.shut) r.gone = true; snd.boom?.(1); snd.alarm?.(); jolt(.5, pl.p); hint(miss ? `Time is up. The sky over the Halo tears open, and ${miss} ${miss > 1 ? 'rifts are' : 'rift is'} still feeding it. Everybody to the Halo!` : 'All rifts are shut. What is behind them comes through at the Halo, now. Everybody, get there!', 7); },
    last() { now.stage = 'last'; }, tyrant(a, more) { if (boss && xeno.foes.includes(boss)) return; boss = a; steps = 0; const hp = a.d.hp * (1.6 + .12 * now.miss) * more; a.name = TYRANT; a.d = { ...a.d, hp, size: a.d.size * 1.22, hard: true }; a.hp = hp; a.r *= 1.2; a.h *= 1.2; a.g.scale.setScalar(a.d.size); snd.warn?.(); snd.boom?.(1); jolt(.6, heart); },
    ended(how) { if (!now) return; const more = now.miss, last = now.stage === 'last'; over(); if (how === 'won') { store.set('riftsieges', ++wins); xeno.ring(heart, 2, 60, 1.6, '#e8d0ff', false); jolt(.7, heart); snd.boom?.(1); snd.cheer?.(1); snd.chime(); hint(`${TYRANT} is gone. You saved the city together! ${xeno.earned} credits each.${fame(more ? 15 : 25)}${opened(store, 'rifts')}`, 9); } else hint(how === 'down' ? last ? 'It walks over all of you. The people in the Warren drive it back in the end, at a price.' : 'They got all of you. The rifts stay open tonight.' : 'You leave the city to the others.', 6); }
  };
  const api = {
    crewed, get now() { return now; }, get on() { return now?.stage === 'last'; }, get wins() { return wins; }, get boss() { return boss; }, get post() { return post; }, get heart() { return heart; }, start, ended, SITES, FINAL, GUARD, gather, get tears() { return tears; }, get great() { return great; },
    quit() { if (!now) return; if (xeno.active) xeno.stop(''); if (now) { over(); hint('You let the rifts be. They fade, for now.', 4); } },
    near: p => here && !now && !!post && p.y < post.p.y + 3 && Math.hypot(p.x - post.p.x, p.z - post.p.z) < 2.8,
    dots: () => !now ? here && post ? [{ p: post.p, col: '#c99aff' }] : [] : now.stage === 'hunt' ? open().filter(r => r.known).map(r => ({ p: r.p, col: '#b06bff' })) : [{ p: heart, col: '#b06bff' }],
    // What the visor points at.
    goal() { if (!now) return null; if (now.stage === 'halo') return { p: heart, name: 'HALO' }; if (now.stage === 'last') return boss && xeno.live(boss) ? { p: boss.p, name: 'TYRANT' } : null; if (now.cur) return null; const r = open().filter(r => !(r.by >= 0)).sort((a, b) => flat(a.p) - flat(b.p))[0] || open()[0]; return r ? { p: middle(r), name: 'RIFT' } : null; },
    // c: era; open: under the open sky with nothing else going on; eyes: looking through the visor.
    update(dt, real, c) {
      here = c.era === 1; if (!here) { if (now) { if (xeno.active && (xeno.kind === 'rift' || xeno.kind === 'maw' || now.crew)) xeno.stop(''); over(); } hud.hidden = true; return; } if (!post) raise(); if (!now) { hud.hidden = true; return; } if (now.crew) { hud.hidden = true; if (now.stage === 'last') tyrant(); return; }
      if (now.stage === 'last') { hud.hidden = true; return tyrant(); } hud.hidden = xeno.active; if (xeno.active || !c.open) return; now.left -= dt;
      if ((wrote -= real) <= 0) { wrote = .2; hud.textContent = now.stage === 'hunt' ? `Rifts shut ${shut()} / ${RIFTS}  \u00b7  Halo opens in ${clock(now.left)}` : `Get to the Halo  \u00b7  ${clock(now.left)}`; }
      if (now.stage === 'halo') { if (now.left <= 0) { over(); return hint('Nobody was there to meet it. The Halo belongs to the rifts tonight.', 6); } if (Math.hypot(pl.p.x - heart.x, pl.p.z - heart.z) < 46 && pl.p.y - heart.y < 40) last(); return; }
      for (const at of [120, 30]) if (now.told > at / 30 && now.left < at) { now.told = at / 30; hint(at > 60 ? 'Two minutes until the sky over the Halo opens.' : 'Half a minute! Whatever is still open will feed what comes through.', 4); snd.warn?.(); }
      if (now.left <= 0) return gather(true); let next = null, far = 1e9;
      for (const r of open()) { const d = r.p.distanceTo(pl.p); if (d < far) { far = d; next = r; } if (d < SEEN && !r.known) { r.known = true; snd.notes?.([[520, 780, 0, .22], [780, 1170, .2, .3]], 'sine', .1); hint(`There it is: a rift at ${r.name}. It is on your map now. Go closer.`, 4); } if (r.rest > 0 && flat(r.p) > WAKE + 8) r.rest = 0; }
      if (c.eyes && next && (ping -= real) <= 0) { const u = clamp(far / 420, 0, 1); ping = lerp(.55, 2.8, u); snd.notes?.([[lerp(880, 420, u), lerp(840, 400, u), 0, .12]], 'sine', lerp(.07, .03, u)); } // the closer, the quicker
      if (next && flat(next.p) < WAKE && Math.abs(pl.p.y - next.p.y) < 30 && !(next.rest > 0)) guard(next);
    },
    draw(dt, t, cam, eyes) {
      const live = here && !!now, one = (r, p, on, reach, big) => {
        r.k += clamp((on ? 1 : 0) - r.k, -dt * 1.8, dt * (big ? .25 : .8)); if (r.k < .005) { r.g.visible = false; return; } const d = cam.position.distanceTo(p), a = big ? 1 : clamp((reach - d) / 30, 0, 1), feel = eyes && !big && on && !now?.cur ? clamp((d - 26) / 40, 0, 1) : 0; r.g.visible = a > 0 || feel > 0; if (!r.g.visible) return;
        r.g.position.copy(p); r.g.rotation.y = Math.atan2(cam.position.x - p.x, cam.position.z - p.z); const s = soft() ? .4 : 1, u = r.face.material.uniforms; u.t.value = t * s; u.k.value = r.k * r.want * (1 + .06 * s * Math.sin(t * 1.7 + p.x)); u.a.value = a; r.face.visible = a > 0; r.echo.visible = feel > 0; if (feel) { const e = r.echo.material.uniforms, z = Math.max(1, d / 36); e.t.value = t * s; e.k.value = r.k * 1.3; e.a.value = feel * (.75 + .25 * s * Math.sin(t * 2.2)); r.echo.scale.set(3.4 * z, 5 * z, 1); }
        r.glow.visible = a > 0 && !big; r.glow.material.uniforms.a.value = a * r.k; for (const m of r.bits) { const q = m.userData; m.visible = a > .5 && r.k > .3; q.w += dt * q.v * s; m.position.set(Math.sin(q.w) * q.r, q.y + Math.sin(q.w * 1.7) * .3, Math.cos(q.w) * q.r); m.rotation.set(q.w, q.w * .7, 0); }
      };
      tears.forEach((r, i) => { const o = now?.list[i]; if (o) r.at = middle(o).setY(o.p.y + 5.1); r.want = 1; if (r.at) one(r, r.at, live && !!o && !o.shut && !o.gone, SEEN + 30, false); });
      if (great) { great.want = !now || now.stage !== 'hunt' ? 1 : lerp(.16, .6, 1 - now.left / TIME); one(great, tmp.set(0, 62, 0).clone(), live, 0, true); }
      if (post) { post.g.visible = here && cam.position.distanceTo(post.p) < 190; post.s.visible = !now; }
    }
  };
  return api;
}
