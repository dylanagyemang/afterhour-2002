// What running feels like on foot: speed that builds up while you keep moving well, stumbles, the quick turn, footsteps and breath, and in
// first person a head that moves with the body and a body you can see when you look down. js/parkour.js does the moves, js/main.js calls this.
import * as THREE from 'three';
import { clamp, lerp } from './core.js';

const V = THREE.Vector3, PI = Math.PI, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
export const FLOW = { low: .87, high: 1.24, build: .3, air: .08, fade: 1.5, vault: .14, wall: .12, slide: .06, roll: .1, hit: .25 }; // a sprint starts at the low share of its speed and reaches the high one: how fast that builds and fades in a second, what a clean move adds, and what is left after you run into something
export const FALL = { roll: 9, hard: 16.5, slow: .6 }; // metres a second: from here a roll is worth it, from here a landing without one makes you stumble, and for how many seconds
const TURN = .24; // seconds a quick turn takes

export function createFreerun({ pl, moves, snd, hint, tip, level, said, bumped }) { // level: how much your head moves, 0 to 2. said: what the roll and the turn are called. bumped: you ran into something
  const eye = new V(), at = new V(), was = new V(), E = new THREE.Euler(0, 0, 0, 'YXZ'), Q = new THREE.Quaternion();
  let flow = 0, slow = 0, stuck = 0, last = null, foot = 0, breath = 0, spent = 0, dip = 0, dipV = 0, tilt = 0, nod = 0, bob = 0, hand = 0, twist = null, body = null, moved = 0, told = 0;
  // Your way of running into something, or of landing badly.
  function stumble(k, loud) { flow *= FLOW.hit * k; slow = FALL.slow; dipV += 3.4; snd.hit?.(loud); snd.noise?.('lowpass', 700, 120, .16, .16); bumped(); }
  // One foot on the ground. on: what it is made of
  function tread(on, k, near) {
    const l = near ? 1 : .4; if (on === 'wall') { snd.noise?.('bandpass', 1300, 420, .06, .1 * k * l, 1); return; } const hard = on === 'roof', wet = on === 'wet';
    snd.noise?.('lowpass', hard ? 1500 : 950, 160, .07, .15 * k * l); snd.notes?.([[hard ? 118 : 84, 46, 0, .055]], 'sine', .055 * k * l); if (wet) snd.noise?.('bandpass', 4200, 1500, .12, .045 * k * l, .7); if (on === 'hall') snd.noise?.('bandpass', 900, 500, .22, .022 * k * l, 2);
  }
  const api = {
    get flow() { return flow; }, set flow(v) { flow = clamp(v, 0, 1); }, get slow() { return slow; }, get turning() { return !!twist; }, get dip() { return dip; },
    // How much of a sprint you get right now. fixed: somewhere a sprint is always the same. game: others run after you, and they do not get faster
    pace(fixed, game) { return (fixed ? 1 : lerp(game ? .92 : FLOW.low, game ? 1.12 : FLOW.high, flow)) * (slow > 0 ? lerp(1, .45, Math.min(1, slow / .25)) : 1); },
    // o: run, moving, on (you are on foot and in charge of your legs), fixed, ground: what is under you, first
    step(dt, o) {
      const p = pl.p, hs = Math.hypot(pl.v.x, pl.v.z), real = dt > 0 ? Math.hypot(p.x - was.x, p.z - was.z) / dt : 0, jump = p.distanceToSquared(was) > 25; was.copy(p); slow = Math.max(0, slow - dt); const s = moves.state;
      if (!o.on) { flow = Math.max(0, flow - dt * FLOW.fade); stuck = spent = 0; last = null; } else {
        const going = o.run && o.moving; if (going) flow += dt * (s === 'wall' ? FLOW.build * 1.3 : s === 'up' ? 0 : pl.ground ? FLOW.build * clamp(Math.min(hs, real) / 8, 0, 1) : FLOW.air); else if (pl.ground) flow -= dt * FLOW.fade * (o.moving ? .5 : 1);
        if (s !== last) { if (s === 'climb') flow += moves.quick ? FLOW.vault : FLOW.vault * .4; else if (s === 'wall' || s === 'up') flow += FLOW.wall; else if (s === 'slide') flow += FLOW.slide; else if (s === 'roll') flow += FLOW.roll; if (s === 'climb' || s === 'wall' || s === 'up') tread('wall', 1.4, o.first); last = s; } flow = clamp(flow, 0, 1);
        // at full tilt into something that does not give
        if (going && pl.ground && !s && !jump && !o.fixed && hs > 8.5 && real < hs * .3) { stuck += dt; if (stuck > .1 && slow <= 0 && flow > .45) stumble(1, .3); } else stuck = 0;
        const w = Math.floor((pl.walk - PI / 2) / PI); if (w !== foot) { foot = w; if (s === 'wall') tread('wall', 1, o.first); else if (pl.ground && !s && hs > 1.5) tread(o.ground, hs > 7 ? 1 : .45, o.first); }
        const h = s === 'up' ? Math.floor(p.y * 2.3 / PI) : 0; if (h !== hand) { hand = h; if (s === 'up') tread('wall', .8, o.first); }
        spent = clamp(spent + dt * (going && hs > 8 ? .16 : s === 'up' ? .1 : -.3), 0, 1); const puff = Math.max(spent > .75 ? spent : 0, s === 'up' ? 1 - moves.grip : 0); if (o.first && puff > .45 && (breath -= dt) < 0) { const out = breath > -9 && (told ^= 1); breath = lerp(.62, .4, puff); snd.noise?.('bandpass', out ? 1500 : 2300, out ? 700 : 1500, out ? .3 : .22, .034 * puff, .9); }
      }
      // what the head does
      if (twist) { const u0 = ease(twist.t / TURN); twist.t += dt; const d = ease(twist.t / TURN) - u0; pl.yaw += twist.way * d; pl.pitch += (clamp(pl.pitch, -.2, .3) - pl.pitch) * d; if (twist.t >= TURN) twist = null; }
      for (let n = Math.ceil(dt / .008), h = dt / n; n > 0; n--) { dipV += (-150 * dip - 19 * dipV) * h; dip += dipV * h; } const run = o.on && pl.ground && !s ? clamp((hs - 1) / 9, 0, 1) : s === 'wall' ? .8 : 0; moved += (run - moved) * (1 - Math.exp(-dt * 9)); const w = pl.walk; bob = -Math.abs(Math.sin(w)) * .055 * moved + .02 * moved; tilt = Math.cos(w) * .0085 * moved; nod = Math.abs(Math.sin(w)) * .007 * moved;
    },
    // You touch the ground on foot. hit: how fast you came down, going: you are pushing on
    landed(hit, going, crouch, fixed) {
      if (hit > 3) dipV += Math.min(7.5, hit * .34); if (hit > 5) tread('street', Math.min(2, hit / 9), true); if (fixed) return; const did = moves.landed(hit, going, crouch); if (did === 'roll') { slow = 0; snd.noise?.('lowpass', 900, 200, .4, .22); return; }
      if (hit > FALL.hard && did !== 'slide') { stumble(going ? .8 : .2, .45); if (told < 9 && going) { told = 10; hint(said().roll, 4); } }
    },
    // Right round, or away from the wall you are on. False: nothing to turn from, or you are still turning
    turn() {
      if (twist) return true; const away = moves.turn(); twist = { t: 0, way: away ? wrap(Math.atan2(-away.x, -away.z) - pl.yaw) : PI }; if (!away && pl.ground) { pl.v.x *= -.6; pl.v.z *= -.6; flow *= .75; } snd.noise?.('bandpass', 700, 300, .14, .09, .8); tip?.(!!away); return true;
    },
    stop() { twist = null; slow = 0; },
    /* ---- first person ---- */
    // Arms where you can see them: up and pumping on a run, on the wall, on the edge you climb.
    arms(q, hs, walk) {
      const s = moves.state, up = ease((hs - 6) / 4); if (s === 'wall') { const i = moves.hand > 0 ? 3 : 0, j = 3 - i, k = i ? -1 : 1; q[i] = -1.72 + Math.sin(walk) * .1; q[i + 1] = .1 * k; q[i + 2] = -.12; q[i ? 23 : 22] = .1 * k; q[i ? 21 : 20] = 0; q[j] = -.8 + Math.sin(walk) * .45; q[j + 2] = -1.6; }
      else if (s === 'climb') { if (moves.quick) { q[0] = -1.42; q[1] = .05; q[2] = -.12; q[3] = -1.3; q[4] = -.12; q[5] = -.55; q[11] = .1; q[20] = q[21] = .15; } else { q[0] = Math.max(q[0], -2.15); q[3] = Math.max(q[3], -2.15); q[2] -= .15; q[5] -= .15; q[20] = q[21] = .3; } }
      else if (s === 'up') { q[0] = Math.max(-2.3, q[0] + .45); q[3] = Math.max(-2.3, q[3] + .45); }
      else if (s === 'slide') { q[0] = -.9; q[1] = .5; q[2] = -.5; }
      else if (!s && pl.ground && up > 0) { const a = Math.sin(walk); for (const [i, k] of [[0, a], [3, -a]]) { q[i] = lerp(q[i], -.72 + k * .52, up); q[i + 2] = lerp(q[i + 2], -1.72 - k * .12, up); q[i + 1] = lerp(q[i + 1], (i ? -1 : 1) * .02, up); } }
      else if (!s && !pl.ground && !pl.fly) { q[0] = Math.min(q[0], -.85); q[3] = Math.min(q[3], -.85); q[1] *= .75; q[4] *= .75; }
    },
    // After the camera has been set: the step, the landing, the roll.
    view(cam) {
      const k = level(), r = moves.rolling, up = moves.state === 'climb' ? Math.sin(moves.part * PI) : 0; cam.position.y -= dip * (k ? 1 : .35) * .62; if (r) cam.position.y -= Math.sin(r * PI) * (k ? .82 : .5); if (!k) return;
      cam.position.y += bob; cam.rotateZ(tilt + up * (moves.quick ? .07 : .025) - (moves.state === 'slide' ? .05 : 0)); cam.rotateX(-nod - clamp(dip, 0, .5) * .35 - up * (moves.quick ? .1 : 0)); if (r) cam.rotateX(k > 1 ? -ease(r) * PI * 2 : -Math.sin(r * PI) * .55);
    },
    // Puts the body under the eyes: shoulders below them, feet on the ground.
    wear(hero, cam, q, o) { // o: dt, fixed (somebody else turns the body), hs, dance. Gives back how far the body has faded, 0 to 1: nobody can look down their own back
      const spin = o.dance ? wrap(hero.rotation.y - pl.face) : 0; // the turns that belong to the dance
      if (!o.fixed) { const to = pl.yaw + PI, d0 = wrap(hero.rotation.y - to), d = Math.abs(d0) > 1.9 ? wrap(d0 - PI) : d0; if (body === null) body = to; const aim = to + (!o.dance && (o.hs > .6 || moves.state) ? clamp(d, -.8, .8) : clamp(wrap(body - to), -.35, .35)); body += wrap(aim - body) * (1 - Math.exp(-o.dt * 16)); if (Math.abs(wrap(body - to)) > .95) body = to + Math.sign(wrap(body - to)) * .95; hero.rotation.y = body + spin; } else body = hero.rotation.y;
      const y0 = hero.position.y, a = q[11], c = Math.cos(a), s = Math.sin(a), u = .66, z = .09 + .23 * ease((-pl.pitch - .35) / .9), w = wrap(pl.yaw + PI - hero.rotation.y), zf = z * Math.cos(w); eye.set(z * Math.sin(w), .92 + u * c - zf * s + q[10], u * s + zf * c); { const b = q[13], x = -(eye.y - .92) * Math.sin(b); eye.x += x; } eye.multiplyScalar(1.042); eye.y -= .95; eye.multiplyScalar(hero.scale.y); E.copy(hero.rotation); Q.setFromEuler(E); eye.applyQuaternion(Q);
      at.copy(cam.position).sub(eye); const free = pl.ground && !moves.rolling && Math.abs(hero.rotation.x) < .3 ? 0 : 1; hero.position.set(at.x, lerp(y0, at.y, free), at.z); hero.updateMatrixWorld(); return ease((Math.abs(w) - .95) / .35);
    }
  };
  return api;
}
