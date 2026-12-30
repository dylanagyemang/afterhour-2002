// Something gets into a club. The music drowns, everybody stops dancing and stares at you. Then you are gone: a short film of you
// running out of there faster than anyone can see, with some of them right behind. Outside you fight them until it lets go of them,
// and then whatever was in them. In 2602 the clubs have been dark for centuries, but in one of them people are standing, waiting for
// somebody to come in. Nobody is hurt for good: beaten, they are themselves again. The fight itself is in js/xeno.js.
import * as THREE from 'three';
import { Beams, clamp, lerp, rng } from './core.js';
import { dressed, figure } from './people.js';

const V = THREE.Vector3, UP = new V(0, 1, 0), TAU = Math.PI * 2, STARE = 4.2, TURN = .95, RUN = 1.25, OUT = 1.9, FILM = TURN + RUN + OUT, LOOKS = 6, WAGES = [15, 25, 70], LATER = [20, 35, 95], WAKE = .6;
const ease = u => u * u * (3 - 2 * u), looks = new Map();
// Clothes of the club, a grey face, and eyes that glow.
function body(id, n) { const k = id + n; if (!looks.has(k)) { const d = dressed(id, rng(n * 131 + id.length * 17 + 5)); looks.set(k, figure({ ...d, extra: d.extra.filter(e => !['shades', 'mask', 'glasses'].includes(e)), visor: true, pack: false, ink: { ...d.ink, skin: '#8b8f9c', glass: '#ff2a44', glow: '#ff2a44' } })); } return looks.get(k); }
// Somebody who is not alone in there. Also in the Pit, js/pit.js.
export const possessed = (id, i) => ({ name: 'Possessed', style: ['street', 'cyclone', 'street', 'flurry'][i % 4], hp: 88, hit: .5, speed: 7.4 + (i % 3) * .5, pace: .9, wait: 1.1, wind: .5, len: 3, guard: 0, size: 1, wild: true, dress: () => body(id, i % LOOKS) });

export function createPossession(scene, world, pl, store, { clubs, hint, snd, xeno, ready, soft, fame, snap }) {
  const tmp = new V(), at = new V(), look = new V(), eye = new V(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new V(), E = new THREE.Euler(), ICE = new THREE.Color('#9fd8ff');
  let on = store.get('possessed', true), wait = 70 + Math.random() * 60, now = null, was = null, haunt = 0, blur = 0, lair = null, last = null, dark = 0, inside = 0, said = false; // lair: the club where they stand in 2602. now: { c, era, stage: 'stare', 'film' or 'fight', t, ... }
  const lines = new Beams(24), dash = Array.from({ length: 24 }, () => ({ a: Math.random() * TAU, r: 1.2 + Math.random() * 2.6, z: Math.random() * 30 - 15 })); lines.mesh.visible = false; lines.mesh.frustumCulled = false; scene.add(lines.mesh);
  const eyes = new THREE.InstancedMesh(new THREE.BoxGeometry(.042, .024, .024), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, .7, .6) }), 180); eyes.visible = false; eyes.frustumCulled = false; eyes.count = 0;

  const person = (c, i) => possessed(c.id, i);

  /* ---- the ones on the floor ---- */
  function freeze(c) { // remembers how everybody stood
    const f = c.folk; if (c.wake) f.count = Math.max(f.count, Math.ceil(c.count * c.wake)); const A = f.userData.iA, m = f.instanceMatrix.array; now.floor = { m: m.slice(), a: A.array.slice(), folk: Array.from({ length: f.count }, (_, i) => { M.fromArray(m, i * 16).decompose(tmp, Q, S); E.setFromQuaternion(Q, 'YXZ'); return { x: tmp.x, y: tmp.y, z: tmp.z, w: E.y, s: S.y, at: .3 + Math.random() * 1.6, on: false }; }) }; c.inner.add(eyes);
  }
  // In 2602: a crowd in the dark, all of it facing the stage, not moving.
  function lay(c) { const f = c.folk, m = f.instanceMatrix, A = f.userData.iA; lair = c; said = false; inside = 0; c.wake = WAKE; c.old = { m: m.array.slice(), a: A.array.slice() }; for (let i = 0; i < c.count; i++) { M.fromArray(m.array, i * 16).decompose(tmp, Q, S); const s = S.y; M.makeRotationY(Math.PI + Math.sin(i * 7.3) * .12).scale(S.setScalar(s)).setPosition(tmp).toArray(m.array, i * 16); A.setY(i, -1); } m.needsUpdate = A.needsUpdate = true; }
  function raise() { const c = lair; if (!c) return; const f = c.folk; f.instanceMatrix.array.set(c.old.m); f.userData.iA.array.set(c.old.a); f.instanceMatrix.needsUpdate = f.userData.iA.needsUpdate = true; c.old = null; c.wake = 0; last = c; lair = null; dark = 150 + Math.random() * 120; }
  function wander(dt, club, open) { // which club it is, and whether you walk into it
    if (!lair) { if (!on || (dark -= dt) > 0) return; const l = clubs.filter(c => api.fits(c) && c !== last && c.door.distanceTo(pl.p) > 60); if (l.length) lay(l[Math.random() * l.length | 0]); return; } if (!on) return raise();
    const d = pl.p.distanceTo(lair.door); if (!said && open && d < 17) { said = true; hint(`Somebody is standing in ${lair.name}. In the dark. A lot of them.`, 5); snd.notes?.([[70, 52, 0, 2.6]], 'sawtooth', .04); } else if (said && d > 90) said = false;
    inside = club === lair && open ? inside + dt : 0; if (inside > 2.5) api.begin(lair, 1);
  }
  function stare(dt) {
    const o = now, f = o.c.folk, A = f.userData.iA, m = f.instanceMatrix.array, me = tmp.copy(pl.p).applyMatrix4(o.c.inv).clone(); let n = 0;
    o.floor.folk.forEach((q, i) => {
      if (o.t < q.at) return; if (!q.on) { q.on = true; A.setY(i, -1); } const w = Math.atan2(me.x - q.x, me.z - q.z); q.w += Math.atan2(Math.sin(w - q.w), Math.cos(w - q.w)) * (1 - Math.exp(-dt * 5)); M.makeRotationY(q.w).scale(S.setScalar(q.s)).setPosition(q.x, q.y, q.z).toArray(m, i * 16);
      if (n < 180 && o.t > q.at + .5) for (const s of [-1, 1]) if (n < 180) { const X = s * .034 * q.s, Z = .118 * q.s; eyes.setMatrixAt(n++, M.makeRotationY(q.w).setPosition(q.x + Math.cos(q.w) * X + Math.sin(q.w) * Z, q.y + 1.655 * q.s, q.z - Math.sin(q.w) * X + Math.cos(q.w) * Z)); }
    }); eyes.count = n; eyes.visible = n > 0; eyes.instanceMatrix.needsUpdate = true;
  }
  function thaw() { const o = now; if (!o?.floor) return; const f = o.c.folk; f.instanceMatrix.array.set(o.floor.m); f.userData.iA.array.set(o.floor.a); o.floor = null; o.c.gone = 0; eyes.visible = false; eyes.removeFromParent(); }

  /* ---- the way out ---- */
  const free = (a, b) => { for (let i = 1; i <= 12; i++) { tmp.lerpVectors(a, b, i / 12); if (world.solid(tmp.x, tmp.y, tmp.z)) return false; } return true; };
  function route(c) {
    const p = tmp.copy(pl.p).applyMatrix4(c.inv).clone(), s = p.x < 0 ? -1 : 1, l = [[p.x, p.y, p.z]]; if (p.z < 8.5) l.push([lerp(p.x, s * 8.6, .7), .2, lerp(p.z, 10.4, .6)]); if (p.z < 11) l.push([s * 8.6, .2, 11.2]); if (p.z < 15.5) l.push([s * 7.4, .2, 15.6]); if (p.z < 19) l.push([s * 1.4, .2, 19.6]); l.push([0, .2, 23.4], [0, .2, 28]);
    let z = 30; while (z < 34.5 && !world.solid(...c.W(0, 1, z + 1.2, at).toArray())) z += 1; l.push([0, .2, z]); return { curve: new THREE.CatmullRomCurve3(l.map(q => c.W(...q, new V())), false, 'centripetal'), end: c.W(0, .2, z, new V()), z };
  }
  // How far along the whole way you are at time t of the film.
  function along(o, t) { const u = t - TURN; return u <= 0 ? 0 : u < RUN ? o.gate * (u / RUN) ** 1.5 : u < RUN + .55 ? o.gate + (1 - o.gate) * (1 - (1 - (u - RUN) / .55) ** 3) : 1; }
  function film() {
    const o = now, c = o.c; ready(); o.stage = 'film'; o.t = 0; pl.fly = false; pl.v.set(0, 0, 0); o.from = pl.p.clone(); Object.assign(o, route(c)); let best = 1e9; for (let u = 0; u <= 1; u += .01) { o.curve.getPointAt(u, tmp); const d = tmp.distanceTo(c.door); if (d < best) { best = d; o.gate = u; } }
    const w0 = pl.face; o.gang = Array.from({ length: 5 }, (_, i) => { const a = xeno.actor('man', person(c, i)); a.env = c.env; for (let k = 0; k < 16; k++) { const w = w0 + (i - 2) * 1.15 + (Math.random() - .5) * .8, R = 3 + Math.random() * 2; a.p.set(pl.p.x + Math.sin(w) * R, pl.p.y, pl.p.z + Math.cos(w) * R); a.p.y = world.floor(a.p.x, a.p.z, pl.p.y + .7); if (!world.solid(a.p.x, a.p.y + 1, a.p.z) && Math.abs(a.p.y - pl.p.y) < 1) break; } a.lag = .06 + i * .035; a.side = (i - 2) * .75; a.p0 = a.p.clone(); return a; });
    // Somewhere to see you from: low, a little to the side.
    look.copy(pl.p).setY(pl.p.y + 1.25); let far = -1; o.eye = null; for (let k = 0; k < 14; k++) for (const R of [3.4, 2.4]) { const w = w0 + (k % 2 ? 1 : -1) * (.35 + k * .2); eye.set(pl.p.x + Math.sin(w) * R, pl.p.y + .75, pl.p.z + Math.cos(w) * R); if (free(look, eye)) { const v = R - k * .12; if (v > far) { far = v; o.eye = eye.clone(); } } } o.eye ||= pl.p.clone().add(new V(0, 2.4, 0));
    o.cry = o.gust = o.stop = false; snd.shriek?.(); snd.noise?.('lowpass', 300, 50, 1.2, .4);
  }
  function fight() {
    const o = now, c = o.c, gang = o.gang || []; o.stage = 'fight'; o.t = 0; blur = 0; lines.mesh.visible = false; c.gone = .45; eyes.visible = false; o.gang = null; pl.v.set(0, 0, 0); const door = c.W(0, .2, 24.5, new V()), base = c.W(0, .2, 32, new V());
    if (!gang.length) for (let i = 0; i < 5; i++) { const a = xeno.actor('man', person(c, i)); a.p.copy(c.W((i - 2) * .9, .2, 23.5 + i % 2, tmp)); gang.push(a); } for (const a of gang) a.env = null;
    const late = o.era === 1; let freed = 0; xeno.launch('horde', 2, { mute: true, start: gang, door, at: base, cast: Array.from({ length: late ? 7 : 5 }, (_, i) => person(c, i + 5)), waves: late ? [{}, { man: 7 }, { skitter: 2, stalker: 1 }] : [{}, { man: 5 }, { stalker: 1 }], wages: late ? LATER : WAGES, label: () => o.last ? 'What was in them' : 'Possessed',
      begin(n) { if (n === 1) { hint('More of them come out of the door.', 3); snd.shriek?.(); } else { o.last = true; hint('It has let go of them. There it is!', 4); snd.warn?.(); snd.boom?.(.8); } },
      hatched(a) { if (a.kind !== 'stalker') return; a.name = 'The Passenger'; a.d = { ...a.d, hp: a.d.hp * 2.3, hard: true, size: 1.25 }; a.hp = a.d.hp; a.g.scale.setScalar(1.25); a.bar.visible = true; },
      fell(a) { if (!a.man) return; xeno.burst(tmp.copy(a.p).setY(a.p.y + 1.2), 16, '#a03cff', 3, 7, 1.2); if (!freed++) hint('Something leaves them, and they come to. Get it out of the others too.', 3.5); } });
    hint('They are right behind you! Knock it out of them, or get away.', 4.5);
  }
  // From the fight: how it went.
  function ended(how) {
    const o = now; if (!o) return; const pays = xeno.earned; thaw(); if (o.era === 1) raise(); now = null; was = o.c; wait = 230 + Math.random() * 170;
    if (how === 'won') { snd.cheer?.(.8); snd.chime(); hint(o.era === 1 ? `They come to, six hundred years late. The scavengers will take them in. ${pays} credits.${fame(8)}` : `Everyone is themselves again. The music comes back on in ${o.c.name}. ${pays} credits.${fame(8)}`, 7); } else hint(how === 'down' ? 'They stand over you. Then it leaves them, and nobody knows why they are outside.' : o.era === 1 ? 'You get away. They go back in and stand there, somewhere in the dark.' : `You get away. In a while ${o.c.name} will be itself again.`, 6);
  }
  function quit() { if (!now) return; for (const a of now.gang || []) xeno.dismiss(a); thaw(); was = now.c; now = null; blur = 0; lines.mesh.visible = false; wait = 120 + Math.random() * 90; }
  const back = () => { const o = now; pl.p.copy(o.end); pl.p.y = world.floor(o.end.x, o.end.z, o.end.y + 1); pl.ground = true; tmp.copy(o.c.door).sub(pl.p); pl.yaw = Math.atan2(-tmp.x, -tmp.z); pl.pitch = -.06; pl.face = pl.yaw + Math.PI; snap(); };

  const api = {
    get on() { return on; }, set on(v) { on = v; store.set('possessed', v); if (!v && now && now.stage === 'stare') quit(); }, get now() { return now; }, get club() { return now?.c || was; }, get haunt() { return haunt; }, get blur() { return blur; }, get film() { return now?.stage === 'film'; }, get lair() { return lair; }, lay(c) { raise(); lay(c); }, set dark(v) { dark = v; }, // the room whose light falls on you, before you are out
    get room() { return now && now.era === 1 && now.stage !== 'fight' ? now.c : null; }, set wait(v) { wait = v; }, ended, quit,
    fits: c => !!c?.folk && !c.roof && !!c.spawn && !!c.W,
    begin(c, era = 0) { if (now || !api.fits(c)) return false; if (era === 1 && lair !== c) { raise(); lay(c); } if (was && was !== c) was.haunt = 0; inside = 0; now = { c, era, stage: 'stare', t: 0, beat: .4 }; was = c; freeze(c); hint(era === 1 ? 'The lights come on by themselves. Music, from centuries ago. They all turn round.' : 'The music drowns. Everybody stops and looks at you.', 4); snd.notes?.([[62, 49, 0, 4.4], [93, 71, .3, 4]], 'sawtooth', .06); return true; },
    skip() { if (now?.stage === 'film' && now.t > .3) { now.t = FILM; blur = 0; } },
    // c: club, the one you are in; open: nothing else going on. Real time.
    update(dt, { club, open, era = 0 }) {
      if (lair && era !== 1 && era !== null && !now) { raise(); dark = 0; }
      haunt += ((now ? now.stage === 'fight' ? .75 : 1 : 0) - haunt) * (1 - Math.exp(-dt * (now ? 1.6 : 1.1))); if (was) was.haunt = haunt < .01 ? 0 : haunt;
      const o = now; if (!o && era === 1) return wander(dt, club, open); if (!o) { if (on && open && era === 0 && api.fits(club) && (wait -= dt) <= 0) api.begin(club); return; } o.t += dt;
      if (o.stage === 'fight') for (const a of xeno.foes) if (a.man && xeno.live(a) && Math.random() < dt * 5) xeno.burst(tmp.copy(a.p).setY(a.p.y + 1.5), 1, '#a03cff', .8, 3, .8); // what is in them smokes
      if (o.stage === 'stare') {
        if (!open || !club && pl.p.distanceTo(o.c.door) > 45) return quit(); stare(dt); if (o.t > .4 + (o.sewn || 0) * .5 && (o.sewn || 0) < LOOKS) { body(o.c.id, o.sewn || 0); o.sewn = (o.sewn || 0) + 1; } if ((o.beat -= dt) <= 0) { o.beat = .95; snd.boom?.(.22 + o.t * .06); }
        if (club !== o.c) return fight(); if (o.t > STARE) film(); // out of the door on your own two feet: they come after you
      } else if (o.stage === 'film') {
        const run = o.t > TURN && o.t < TURN + RUN; blur = soft() ? 0 : lerp(blur, run ? .8 : o.t < TURN + RUN + .5 && o.t > TURN ? .3 : 0, 1 - Math.exp(-dt * 12)); if (!o.gust && o.t > TURN) { o.gust = true; snd.whoosh?.(true); snd.boom?.(.7); snd.noise?.('bandpass', 300, 2600, RUN, .4, .8); xeno.burst(tmp.copy(pl.p).setY(pl.p.y + .4), 20, '#dffaff', 8, 4); } if (!o.stop && o.t > TURN + RUN + .35) { o.stop = true; snd.noise?.('bandpass', 1800, 300, .4, .25, 1.2); snd.shriek?.(); }
        if (o.floor) stare(dt); if (o.t >= FILM) { back(); fight(); }
      }
    },
    // Instead of walking. True while the film moves you.
    drive(dt) {
      const o = now; if (o?.stage !== 'film') return false; const u = along(o, o.t); o.curve.getPointAt(clamp(u, 0, 1), at); at.y = Math.max(at.y, world.floor(at.x, at.z, at.y + .7)); if (o.t < TURN) { pl.v.set(0, 0, 0); pl.p.copy(o.from); } else { o.curve.getTangentAt(clamp(u, 0, 1), tmp); const s = u >= 1 ? 0 : o.t > TURN + RUN + .3 ? 5 : 26; pl.v.set(tmp.x * s, 0, tmp.z * s); if (u >= 1) { tmp.copy(o.c.door).sub(at); const w = Math.atan2(tmp.x, tmp.z); pl.face += Math.atan2(Math.sin(w - pl.face), Math.cos(w - pl.face)) * (1 - Math.exp(-dt * 9)); } pl.p.copy(at); } pl.ground = true; return true;
    },
    frame(cam) {
      const o = now, t = o.t, tall = cam.aspect < .8; let fov = 58;
      if (t < TURN) { const k = ease(t / TURN); cam.position.copy(o.eye).lerp(look.copy(pl.p).setY(pl.p.y + 1.3), .16 * k); fov = 54 - 6 * k; cam.up.set(0, 1, 0); cam.lookAt(look); }
      else if (t < TURN + RUN) { // right behind you
        const u = along(o, t), len = o.curve.getLength(), a = Math.max(0, u - 4.6 / len); o.curve.getPointAt(a, cam.position); cam.position.y = Math.max(cam.position.y, pl.p.y) + 1.75; o.curve.getPointAt(Math.min(1, u + 5 / len), look); look.y += 1.15; if (a < .001) cam.position.lerp(o.eye, .5 * (1 - (t - TURN) / RUN)); cam.up.set(0, 1, 0); cam.lookAt(look); fov = soft() ? 66 : 84;
      } else { // from the street, and you come out of the door
        const k = ease((t - TURN - RUN) / OUT); o.c.W(tall ? 1.7 : 6.2 - k * 1.2, tall ? 2 : 1.5, o.z + (tall ? 4 : 1.9), cam.position); if (world.solid(cam.position.x, cam.position.y, cam.position.z)) o.c.W(2.6, 1.7, o.z + 1.9, cam.position); o.c.W(-.3, 1.4, lerp(26, o.z - 3, k * .5), look); cam.up.set(0, 1, 0); cam.lookAt(look); fov = 62;
      }
      fov += tall ? 14 : 0; if (Math.abs(cam.fov - fov) > .05) { cam.fov = fov; cam.updateProjectionMatrix(); }
    },
    draw(dt, t, cam) {
      const o = now, film = o?.stage === 'film'; if (film && o.gang) o.gang.forEach((a, i) => { // they come after you
        const T = o.t - a.lag * 3; if (o.t < TURN) { tmp.copy(pl.p).sub(a.p).setY(0); const d = tmp.length() || 1, s = d > 1.5 ? 2.4 * ease(clamp(o.t / TURN, 0, 1)) : 0; a.v.copy(tmp).multiplyScalar(s / d); }
        else if (o.t < TURN + RUN) { const u = clamp(along(o, T) * .8, 0, 1); o.curve.getPointAt(u, at); o.curve.getTangentAt(u, tmp); at.addScaledVector(tmp.cross(UP), a.side); at.lerp(a.p0, 1 - clamp((o.t - TURN) / .35, 0, 1)); a.v.copy(at).sub(a.p).divideScalar(Math.max(dt, .001)).clampLength(0, 12); a.p.copy(at); }
        else { const s = clamp((o.t - TURN - RUN - .3 - i * .16) / 1.3, 0, 1), z = lerp(21.5, o.z - 4.6 - (i % 2) * 1.5, s); a.env = z < 22.5 ? o.c.env : null; o.c.W(a.side * lerp(.7, 1.7, s), .2, z, at); a.v.copy(at).sub(a.p).divideScalar(Math.max(dt, .001)).clampLength(0, 8); a.p.copy(at); }
        if (o.t < TURN) a.p.addScaledVector(a.v, dt); a.p.y = world.floor(a.p.x, a.p.z, a.p.y + .7); const w = a.v.lengthSq() > 1 ? Math.atan2(a.v.x, a.v.z) : Math.atan2(pl.p.x - a.p.x, pl.p.z - a.p.z); a.face = o.t < .1 ? w : a.face + Math.atan2(Math.sin(w - a.face), Math.cos(w - a.face)) * Math.min(1, dt * 10); xeno.play(a, dt, t, cam); });
      const fast = film && o.t > TURN && o.t < TURN + RUN + .3 && !soft(); if (fast) { o.curve.getTangentAt(clamp(along(o, o.t), 0, 1), look); const side = tmp.crossVectors(look, UP).normalize(); dash.forEach((q, i) => { q.z -= dt * 70; if (q.z < -15) { q.z += 30; q.a = Math.random() * TAU; } at.copy(pl.p).setY(pl.p.y + 1.3 + Math.sin(q.a) * q.r * .5).addScaledVector(side, Math.cos(q.a) * q.r).addScaledVector(look, q.z); lines.set(i, at, look, 5, .02, .012, ICE, .7); }); lines.done(); } lines.mesh.visible = fast;
    }
  };
  return api;
}
