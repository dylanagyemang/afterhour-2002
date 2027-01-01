// The police in the city race. They come once at the most. Break glass three times and two officers hang on your heels and slow you down, while the others get away. On the next
// open stretch you share a look with two of them, peel off on your own and lose the police. Then you rejoin the race where you can.
import * as THREE from 'three';
import { clamp } from './core.js';
import { Jet, flyPose } from './jets.js';
import { officer } from './heat.js';
import { sees } from './loot.js';

const V = THREE.Vector3, UP = new V(0, 1, 0), FILM = 4.2, LOOK = 1.55, PEEL = 2.75, GLIDE = 17, RED = new THREE.Color('#ff4a52'), BLUE = new THREE.Color('#4f8bff');
// The film: three abreast seen from the front, then the look between you and one of them, then you break away with the police behind you.
export function createRaceLaw(scene, pl, { hint, snd, films, world, police, calm }) {
  let st = '', t = 0, hits = 0, heard = 0, had = false, cops = null, unseen = 0, think = 0, hold = 0, rest = 0, horn = 0, mate = 1, way = 1; // mate: the side of the one you look at, way: the side you break away to
  const T = new V(), S = new V(), P = new V(), a = new V(), b = new V();
  function call() {
    if (cops) return; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 1, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); const map = new THREE.CanvasTexture(c);
    cops = [0, 1].map(n => { const j = new Jet(40 + n); j.wear(officer()); j.lend(); const lamp = new THREE.Sprite(new THREE.SpriteMaterial({ map, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })); lamp.scale.setScalar(1.5); lamp.visible = false; lamp.layers.set(1); scene.add(lamp); return { n, j, lamp, p: new V(), v: new V(), d: 0, see: false, off: false }; });
  }
  const put = () => { for (const c of cops || []) { c.j.hide(); c.lamp.visible = false; } };
  const next = s => { st = s; t = 0; };
  function clear() { next(''); hits = heard = 0; had = false; put(); }
  const open = (r, s) => { for (let d = -8; d < 76; d += 4) if (r.at(r.w, s + d) < 3.6) return false; return true; };
  function shake(run) { next('shake'); unseen = hold = 0; think = 0; rest = 2.5; run.mesh.visible = false; for (const c of cops) { c.off = false; c.see = true; } hint('Shake them off. Boost round a few corners and keep out of sight.', 5); }
  return {
    get st() { return st; }, get t() { return t; }, get film() { return st === 'film'; }, get cops() { return cops; }, get mate() { return mate; }, get had() { return had; }, clear, // had: you have been held up, so the others take it easier
    get away() { return st === 'film' || st === 'shake' || st === 'back'; }, // off the path
    get slow() { return st === 'harass' ? .6 : st === 'shake' && hold > 0 ? .2 : 1; },
    glass(kind, run, s) { // what you flew into: 'window' or 'front'
      if (st) return; if (!police()) return hint('Glass costs you speed. Let go of Boost before the bends.', 3); if (had) return hint('Glass costs you speed. Let go of Boost before the bends.', 3); /* they come once in a race */ if (heard > 0) return; heard = 3; hits++;
      if (hits < 3) return hint(hits < 2 ? 'Glass costs you speed, and somebody heard that.' : 'Somebody has called the police. Break one more and they come.', 3.5);
      call(); next('harass'); horn = 0; for (const c of cops) { c.d = s - 20 - c.n * 4; c.off = false; c.v.set(0, 0, 0); } hint('Police! They are on your heels and slow you down.', 4);
    },
    skip() { if (st === 'film' && t > .25) t = Math.max(t, FILM); },
    // Once for every picture. r: { run, s, done, field, point, heading, move }. Gives back 'snap' when the picture jumps.
    step(dt, r) {
      heard -= dt; if (!st) return; t += dt; const { run } = r; hold -= dt; rest -= dt; if (st !== 'back' && (horn -= dt) <= 0) { horn = 3.6; snd.siren?.(); }
      if (st === 'harass') {
        if (t > 3.6 && (open(run, r.s) || t > 15)) { const near = r.field.filter(f => !f.end).sort((x, y) => Math.abs(x.d - r.done) - Math.abs(y.d - r.done)).slice(0, 2); if (films() && near.length && open(run, r.s)) { next('film'); run.mesh.visible = false; mate = 1; way = -1; near.forEach((f, i) => { f.mate = i ? -1 : 1; }); } else shake(run); }
      } else if (st === 'film') {
        if (t >= FILM) { for (const f of r.field) f.mate = 0; r.heading(run, r.s, T); pl.v.copy(T).multiplyScalar(24).addScaledVector(UP, 12); pl.yaw = Math.atan2(-T.x, -T.z); pl.pitch = .3; shake(run); return 'snap'; }
      } else if (st === 'shake') {
        let near = 1e9, seen = false; for (const c of cops) { near = Math.min(near, c.p.distanceTo(pl.p)); seen ||= c.see; } unseen = seen && near < 75 ? 0 : unseen + dt;
        if (near < 2.1 && rest <= 0) { hold = 1.1; rest = 4.5; pl.v.multiplyScalar(.15); snd.hit?.(.4); hint('They have hold of you. Pull away!', 2); }
        if (t > 3 && unseen > 1.8 || t > 24) { hint(t > 24 ? 'They have given up. Get back to the path.' : 'You have lost them. Get back to the path.', 4); next('back'); run.mesh.visible = true; for (const c of cops) c.off = true; }
      } else if (st === 'back') { if (r.rejoin()) { hint('Back in the race!', 2); clear(); had = true; return; } }
    },
    // Where you fly in the film. Gives back true while it steers.
    drive(dt, r) {
      if (st !== 'film' || t >= FILM) return false; r.move(GLIDE * dt); r.point(r.run, r.s, P); r.heading(r.run, r.s, T); S.set(T.z, 0, -T.x).normalize(); const u = Math.max(0, t - PEEL), k = u * u; pl.p.copy(P).addScaledVector(S, way * k * 1.6).addScaledVector(UP, k * 4.2 - .9).addScaledVector(T, k * 3);
      pl.v.copy(T).multiplyScalar(GLIDE).addScaledVector(UP, u * 8.4).addScaledVector(S, way * u * 3.2); pl.yaw = Math.atan2(-T.x, -T.z); pl.pitch = .1; return true;
    },
    // The heads: you look back at the lights, then to the one beside you, who nods. q: a pose, who: 0 for you, otherwise the side they are on.
    look(q, who) {
      if (st !== 'film') return; const k = (x, y) => clamp((t - x) / y, 0, 1), on = k(.1, .35) * (1 - k(1.05, .3)), side = k(1.15, .35) * (1 - k(PEEL + .15, .4)), nod = at => Math.sin(clamp((t - at) / .55, 0, 1) * Math.PI) * .42;
      if (!who) { q[17] = on * -1.05 + side * mate * 1.15; q[16] = -.3 * (1 - side) + nod(2.25); } else { const me = who === mate; q[17] = -who * (me ? side : Math.max(side, on * .7)) * 1.15; q[16] = -.3 * (1 - side) + (me ? nod(1.75) : nod(2.05) * .6); if (me && t > PEEL) { const w = k(PEEL, .3) * (1 - k(FILM - .5, .4)); q[0] = THREE.MathUtils.lerp(q[0], -2.3, w); q[1] = .5 * w + q[1] * (1 - w); } }
    },
    turned: who => st === 'film' && who === mate ? -who * .55 * clamp((t - 1.15) / .4, 0, 1) * (1 - clamp((t - PEEL - .15) / .4, 0, 1)) : 0, // how far the one beside you turns to you
    frame(cam, r) {
      r.point(r.run, r.s, P); r.heading(r.run, r.s, T); S.set(T.z, 0, -T.x).normalize(); P.y += .35;
      if (t < LOOK) { a.copy(P).addScaledVector(T, 4.3 - t * .4).addScaledVector(S, -1.1 + t * .45).addScaledVector(UP, .3 + t * .1); b.copy(P).addScaledVector(T, -1).addScaledVector(UP, .1); }
      else if (t < PEEL) { const u = t - LOOK; a.copy(P).addScaledVector(T, 2.3 - u * .12).addScaledVector(S, -mate * (.85 - u * .1)).addScaledVector(UP, .5); b.copy(P).addScaledVector(T, .55).addScaledVector(S, mate * .95).addScaledVector(UP, .25); }
      else { const u = t - PEEL; a.copy(P).addScaledVector(T, -6.5).addScaledVector(S, mate * 1.3).addScaledVector(UP, 1.1 + u * .5); b.copy(pl.p).lerp(P, .35).addScaledVector(UP, 1).addScaledVector(T, 3); }
      cam.position.copy(a); cam.up.copy(UP); cam.lookAt(b); return true;
    },
    draw(dt, time, parent, r) {
      if (!st || !cops) return; const W = world(); think -= dt; const look = think <= 0; if (look) think = .2;
      for (const c of cops) {
        const side = c.n ? 1 : -1;
        if (st === 'harass' || st === 'film') { // right behind you along the path
          const back = st === 'film' ? 4.6 + c.n * 1.3 - Math.max(0, t - PEEL) * 3.4 : 3.6 + c.n * 1.5 + Math.sin(time * 1.3 + c.n * 2) * .5, d = r.s - back; if (Math.abs(c.d - r.s) > 90) c.d = d; c.d += (d - c.d) * (1 - Math.exp(-dt * 3.2)); r.point(r.run, c.d, a); r.heading(r.run, c.d, T); const w = Math.min(2, r.run.at(r.run.w, c.d) * .45); a.x += T.z * side * w; a.z -= T.x * side * w; a.y -= .5; if (st === 'film' && t > PEEL) a.addScaledVector(UP, (t - PEEL) ** 2 * 3); c.v.subVectors(a, c.p).divideScalar(Math.max(dt, .004)).clampLength(0, 60); if (dt > 0) c.p.copy(a); c.j.face = Math.atan2(T.x, T.z);
        } else {
          const far = c.p.distanceTo(pl.p); if (c.off) b.set(c.v.x * .6, 26, c.v.z * .6); else { b.copy(pl.p).addScaledVector(pl.v, .12).sub(c.p); b.x += side * Math.min(2, far * .1); b.normalize().multiplyScalar(33 + clamp((far - 10) * .5, 0, 15)); if (look) c.see = far < 75 && sees(W, a.copy(c.p).setY(c.p.y + 1), P.copy(pl.p).setY(pl.p.y + 1)); a.copy(c.v).setLength(5).add(c.p); if (W.solid(a.x, a.y + 1, a.z)) b.y = 24; }
          c.v.lerp(b, 1 - Math.exp(-dt * 2.6)); c.p.addScaledVector(c.v, dt); W.push(c.p, .36); c.p.y = Math.max(c.p.y, W.floor(c.p.x, c.p.z, c.p.y + .5) + .3); const f = Math.atan2(c.v.x, c.v.z) - c.j.face; c.j.face += Math.atan2(Math.sin(f), Math.cos(f)) * Math.min(1, dt * 7); if (c.off && t > 4) { c.j.hide(); c.lamp.visible = false; continue; }
        }
        const sp = c.v.length(); c.j.p.copy(c.p); flyPose(c.j.goal, sp, time + c.n); c.j.tilt += (clamp(sp / 24, 0, 1) * 1.1 - c.j.tilt) * Math.min(1, dt * 5); c.j.show(dt, parent, null);
        c.lamp.visible = true; c.lamp.position.copy(c.p); c.lamp.position.y += 1.55; c.lamp.material.color.copy(RED).lerp(BLUE, calm() ? c.n : .5 + .5 * Math.sin(time * 2.4 + c.n * Math.PI));
      }
    }
  };
}
