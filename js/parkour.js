// Moving on foot without the float pack: vaults, ledge grabs, wall runs, climbing, wall jumps and slides. It starts by itself when you
// run at something: along a wall you run on it, straight at it you go up, hand over hand once the swing is gone, until your arms give out. It only reads the colliders, so it works on whatever stands there in each era.
import { clamp, facing, lerp, v3 } from './core.js';

const R = .36, smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
// The side of a collider you are standing at: how far, and which way it faces.
function side(c, p) {
  if (c.r) { const dx = p.x - c.x, dz = p.z - c.z, l = Math.hypot(dx, dz) || 1; return { d: l - c.r, nx: dx / l, nz: dz / l, c }; }
  if (c.sides) return { ...facing(c, p.x, p.z), c };
  const dx = p.x - c.x, dz = p.z - c.z, ex = Math.abs(dx) - c.hx, ez = Math.abs(dz) - c.hz; if (ex > .12 && ez > .12) return null;
  const o = ex > ez ? { d: ex, nx: Math.sign(dx) || 1, nz: 0, c } : { d: ez, nx: 0, nz: Math.sign(dz) || 1, c }, b = c.buried; if (b && (o.nx > 0 && b.e || o.nx < 0 && b.w || o.nz > 0 && b.s || o.nz < 0 && b.n)) return null;
  return o;
}
const GRIP = 9.5, SWING = .7, CATCH = .1, ALONG = 3.4, GAP = .28, ROLL = .56, SOON = .5, FAR = .52; // seconds your arms last, and how much of that is still running. What a catch costs, how long you run along a wall and over how long a gap in it, how long a roll takes and how early you may press for it, and how far off a wall you still reach it
export function createParkour(pl, foot = () => 1) {
  let state = null, T = 0, long = 1, n = null, along = v3(), from = v3(), to = v3(), hump = 0, keep = v3(), cool = 0, lastN = null, used = false, air = 0, soon = 0, roll = 0, hand = 1, hang = 0, dropped = 0, grip = 1, press = 0, reach = 0, free = true, sag = 0, latch = false, able = false, caught = false; // caught: you fell into this wall and run on it for as long as you sprint, pushing or not. latch: you took hold yourself and hang on without pushing. free: not in a roof run, where everything stays as it was
  let held = false, since = 9, rolled = 0, brisk = false, aimed = 0, lost = 0; const view = v3(); // since: seconds since you pressed the key for a roll. aimed: you turned away from the wall and are about to jump
  const p = pl.p, v = pl.v;
  // Walls beside you, tall enough to run along. peak: how high it goes on, for a tower that is a stack of slabs
  const crest = c => c.peak || c.y1;
  function wall(W, reach, facing) {
    let best = null; for (const c of W.near(p.x, p.z)) { if (crest(c) < p.y + 1.5 || c.y0 > p.y + .5 || c.y1 < p.y + .4) continue; const s = side(c, p); if (!s || s.d > R + reach || s.d < -.1 || (facing && s.nx * facing.x + s.nz * facing.z < .85)) continue; if (!best || s.d < best.d) best = s; }
    return best;
  }
  const room = (W, x, y, z) => !W.solid(x, y + .3, z) && !W.solid(x, y + 1, z) && !W.solid(x, y + 1.65, z);
  // Something in the way whose top is within reach, with room to stand on it.
  function ledge(W, w, low, high, reach) {
    let best = null; for (const c of W.near(p.x, p.z)) {
      const up = c.y1 - p.y; if (up < low || up > high || c.y0 > p.y + 1.7) continue; const s = side(c, p); if (!s || s.d > R + reach || s.d < -.2 || s.nx * w.x + s.nz * w.z > -.55) continue;
      const x = p.x - s.nx * (s.d + .5), z = p.z - s.nz * (s.d + .5); if (!room(W, x, c.y1, z) || W.floor(x, z, c.y1 + .1) < c.y1 - .1 || W.solid(p.x, c.y1 + .4, p.z)) continue; if (!best || up > best.up) best = { ...s, up, x, y: c.y1, z };
    }
    return best;
  }
  function start(name, t) { state = name; caught = false; T = 0; long = t; latch = false; }
  const inReach = W => able && free && !pl.ground && !pl.fly && !state ? wall(W, 1.15) : null;
  function over(W, l, w, speed) { // up on top, or across if it is thin
    from.copy(p); to.set(l.x, l.y, l.z); keep.set(w.x, 0, w.z).multiplyScalar(Math.max(speed, 4)); hump = l.y; hang = 0; const quick = brisk = l.up < 1.4;
    if (quick && speed > 6) for (let d = l.d + .9; d < l.d + 2.6; d += .2) { const x = p.x - l.nx * d, z = p.z - l.nz * d, f = W.floor(x, z, p.y + .4); if (Math.abs(f - p.y) < .45 && room(W, x, f, z)) { to.set(x, f, z); hump = l.y + .05; break; } if (f > p.y + .45 && d > l.d + 1.6) break; }
    n = l; start('climb', quick ? .3 : .3 + (l.up - 1.4) * .17); hang = quick ? 0 : .28;
  }
  function jump() { // Space. False: nothing to push off from
    if (state === 'wall' || (!pl.ground && !state && cool <= 0 && n && T < .001 && dropped > 0)) { const go = free ? Math.max(9, Math.hypot(v.x, v.z) * .92) : 9, out = view.x * n.nx + view.z * n.nz; if (aimed > 0 && out > .3) { v.x = view.x * Math.max(go, 11); v.z = view.z * Math.max(go, 11); v.y = 6.9; } else { v.x = along.x * go + n.nx * 6.4; v.z = along.z * go + n.nz * 6.4; v.y = 6.3; } aimed = 0; lastN = { x: n.nx, z: n.nz }; state = null; dropped = 0; cool = .2; return true; }
    if (state === 'climb') return true;
    if (state === 'up' && free && n) { if (aimed > 0 && view.x * n.nx + view.z * n.nz > .3) { v.x = view.x * 11; v.z = view.z * 11; } else { v.x = n.nx * 7.5; v.z = n.nz * 7.5; } aimed = 0; v.y = 6.8; lastN = { x: n.nx, z: n.nz }; state = null; cool = .22; return true; }
    if (state === 'slide' && !low) { state = null; v.y = 6.4; pl.ground = false; return true; }
    if (!pl.ground && air < .13 && v.y <= 0) { v.y = 6.4; air = 1; return true; } // just off the edge
    soon = .16; return false;
  }
  let low = false;
  return {
    get state() { return state; }, get roll() { return roll; }, get rolling() { return state === 'roll' ? clamp(T / ROLL, .001, .999) : 0; }, get quick() { return brisk; }, get part() { return clamp(T / long, 0, 1); }, get hand() { return hand; }, get grip() { return grip; }, get facing() { return state === 'up' && free && n ? n : null; }, get height() { return state === 'slide' || state === 'roll' ? .9 : 1.75; }, get down() { return state === 'slide' ? .62 : 0; }, jump,
    // You come down on your feet. A roll keeps your speed, if you asked for it just before.
    landed(hit, going, crouch) {
      if (state || !free || !able) return ''; const speed = Math.hypot(v.x, v.z); if (hit > 9 && since < SOON) { const k = speed > 1 ? 1 / speed : 0; keep.set(k ? v.x * k : view.x, 0, k ? v.z * k : view.z); rolled = Math.max(speed, going ? 9.5 : 6); start('roll', ROLL); since = 9; return 'roll'; } return crouch && speed > 6 ? 'slide' : '';
    },
    // Turn away from the wall you are on, and hold on for a moment so that you can jump that way. Null if you are on none.
    turn() { if (!free || !n || state !== 'wall' && state !== 'up') return null; aimed = .95; caught = true; if (state === 'up') latch = true; long = Math.max(long, T + .95); return { x: n.nx, z: n.nz }; },
    // The use key in the air: take hold of a wall beside you. On the wall it keeps you there, gives you new strength when your arms are done, or lets go.
    near: W => state === 'up' && free && grip <= 0 ? n : inReach(W),
    grab(W) {
      if (state === 'up' && free) { if (grip <= 0) { grip = .5; latch = true; } else if (latch) { lastN = { x: n.nx, z: n.nz }; state = null; latch = false; cool = .35; } else latch = true; return true; }
      const s = inReach(W); if (!s) return false; n = s; start('up', .5); T = SWING; grip = Math.max(grip, .5); used = latch = true; return true;
    },
    stop() { state = null; aimed = 0; latch = able = false; roll = 0; },
    // w: where you push, as a flat direction. Returns 'hold' when it moves you itself, 'free' when gravity is its business.
    step(dt, W, w, push, run, crouch, on, hopping, look = w) { // look: which way you face
      cool -= dt; soon -= dt; dropped -= dt; air = pl.ground ? 0 : air + dt; if (pl.ground && state !== 'wall') { lastN = null; used = false; } if (pl.ground) grip = Math.min(1, grip + dt * 2.5); else if (state === 'wall') grip = Math.min(1, grip + dt * .12); free = !hopping; able = on; since += dt; aimed -= dt; if (crouch && !held) since = 0; held = crouch; view.copy(look); const quick = free ? foot() : 1;
      const speed = Math.hypot(v.x, v.z); let lean = 0;
      if (!on) { state = null; roll += (0 - roll) * Math.min(1, dt * 9); return ''; }
      if (hopping && soon > 0 && pl.ground && !state) { v.y = 6.4; pl.ground = false; soon = 0; } // pressed a moment before landing
      if (state === 'up' && push > .3) { const l = ledge(W, w, .3, 2.3, .4); if (l) over(W, l, w, speed); }
      // Falling past or into a wall with sprint held: your feet catch it, however fast you fall. Straight at it you run up, otherwise along it.
      if (!state && free && run && !crouch && !pl.ground && cool <= 0 && v.y < -4.5 && grip > .12 && p.y - W.floor(p.x, p.z, p.y) > .9) {
        const d = push > .3 ? w : look, s = wall(W, .95), into = s ? s.nx * d.x + s.nz * d.z : 0, again = s && lastN && lastN.x * s.nx + lastN.z * s.nz > .9;
        if (s && !(again && v.y > -8)) {
          grip -= CATCH; n = s; used = true; if (into < -.78) { start('up', .5); if (again) T = SWING; v.y *= .35; if (push <= .3) latch = true; }
          else { along.set(-s.nz, 0, s.nx); let k = along.x * d.x + along.z * d.z; if (Math.abs(k) < .3) k = along.x * v.x + along.z * v.z || 1; if (k < 0) along.negate(); hand = Math.sign(s.nx * along.z - s.nz * along.x) || 1; start('wall', ALONG + quick * .5); caught = true; v.y = Math.max(v.y * .35, -9); }
        }
      }
      if (!state && cool <= 0 && push > .3) {
        if (pl.ground) {
          if (run) { const l = ledge(W, w, .5, 2.35, speed > 6 ? .3 + speed * .03 : .12); if (l) over(W, l, w, speed); }
          press = free && run && !crouch && !state && reach > 0 ? press : 0; { const s = free && run && !crouch && !state ? wall(W, .16) : null; if (s && s.nx * w.x + s.nz * w.z < -.8 && crest(s.c) > p.y + 2.4) { if ((press += dt) > .1 && grip > .25 && W.ceil(p.x, p.z, p.y + 1) > p.y + 3.4) { v.y = 6.8; pl.ground = false; used = true; start('up', .5); n = s; press = 0; } } else press = 0; reach = s ? 1 : 0; }
          if (!state && crouch && speed > 6) { start('slide', .75); keep.set(v.x / speed, 0, v.z / speed); }
        } else {
          const l = v.y < 4.5 && ledge(W, w, .3, free ? 2.45 : 2.3, free ? .62 : .4); if (l) over(W, l, w, speed);
          else if (run) {
            const s = wall(W, free ? FAR : .32), into = s ? s.nx * w.x + s.nz * w.z : 0; if (s) {
              if (into < -.78) { if (free ? grip > .06 && v.y > -14 : !used && v.y > -3) { v.y = Math.max(v.y, used ? Math.min(3, v.y + 6) : 6.5); used = true; start('up', .5); if (lastN && free) T = SWING; n = s; } }
              else if (into < .25 && speed > (free ? 3.6 : 5) && v.y < (free ? 7.5 : 5) && v.y > (free ? -12 : -9) && p.y - W.floor(p.x, p.z, p.y) > .35 && !(lastN && lastN.x * s.nx + lastN.z * s.nz > .9 && (!free || air < .75 || grip < .15))) {
                along.set(-s.nz, 0, s.nx); if (along.x * v.x + along.z * v.z < 0) along.negate(); if (along.x * v.x + along.z * v.z > (free ? 3 : 4.2)) { if (free && lastN && lastN.x * s.nx + lastN.z * s.nz > .9) grip -= CATCH; air = .14; n = s; hand = Math.sign(s.nx * along.z - s.nz * along.x) || 1; start('wall', free ? ALONG + quick * .5 : 1.35); v.y = clamp(v.y * .4 + 2.4, 2.2, 4); }
              }
            }
          }
        }
      }
      T += state ? dt : 0;
      if (state === 'climb') {
        const k = clamp(T / long, 0, 1), h = hang ? smooth((k - .12) / .88) : k; if (hang) { const a = clamp(h * 1.5, 0, 1), b = clamp((h - .55) / .45, 0, 1); p.y = lerp(from.y, to.y, smooth(a)); p.x = lerp(from.x, to.x, smooth(b)); p.z = lerp(from.z, to.z, smooth(b)); }
        else { p.x = lerp(from.x, to.x, k); p.z = lerp(from.z, to.z, k); const base = lerp(from.y, to.y, smooth(k)); p.y = to.y > from.y + .45 ? lerp(from.y, to.y, smooth(k * 1.9)) : base + Math.sin(k * Math.PI) ** .7 * (hump - Math.min(from.y, to.y)); }
        v.set(0, 0, 0); if (k >= 1) { v.copy(keep).multiplyScalar(hang ? .55 : 1); state = null; pl.ground = true; cool = .05; lastN = null; used = false; } roll *= .8; return 'hold';
      }
      if (state === 'wall') {
        let s = wall(W, .55, { x: n.nx, z: n.nz }); if (free && !s && lost < GAP) { lost += dt; s = n; } else lost = 0; // a door or a window: on across it
        const front = free && push > .3 && aimed <= 0 ? wall(W, .3) : null; if (front && front.nx * along.x + front.nz * along.z < -.85 && grip > .1) { n = front; start('up', .5); v.y = Math.max(v.y, 5); lean = 0; } // into a corner: up it
        else if (!s || T > long || !run || !(caught && push < .2) && (push < .2 || w.x * along.x + w.z * along.z < -.2) || pl.ground && T > .1) { lastN = { x: n.nx, z: n.nz }; state = null; dropped = .16; T = 0; }
        else { if (free && s !== n) { const k = Math.sign(along.x * -s.nz + along.z * s.nx) || 1; along.set(-s.nz * k, 0, s.nx * k); } n = s; const pull = lost > 0 ? 0 : n.d > R + .04 ? 2.5 : .3, go = lerp(speed, free ? Math.max(12.1 * quick, Math.min(speed, 34)) : 10.8, Math.min(1, dt * 5)); v.x = along.x * go - n.nx * pull; v.z = along.z * go - n.nz * pull; if (caught && T < .55) v.y += (2 - v.y) * Math.min(1, dt * 8); else v.y -= (free ? T < 1.6 ? 2.4 : 3.4 : 4.6) * dt; lean = -hand * .42; }
      } else if (state === 'up' && free) { // up it, first on what is left of the run-up, then by hand. Sideways you shift along
        const s = wall(W, latch ? .8 : .5, { x: n.nx, z: n.nz }); if (!s || (latch ? crouch : !run || push < .2 || s.nx * w.x + s.nz * w.z > .3)) { state = null; cool = .12; lastN = { x: n.nx, z: n.nz }; }
        else { n = s; const by = w.x * -s.nz + w.z * s.nx, tired = grip <= 0, into = -(w.x * s.nx + w.z * s.nz), still = latch && (push < .2 || Math.abs(into) < .3 || aimed > 0), to = tired ? -3.4 : still ? 0 : latch && into < 0 ? -5 : (T < SWING ? 9.5 : 5.6) * quick; grip -= dt / GRIP * (still ? .25 : 1); sag = tired ? 1 : 0; v.y += (to - v.y) * Math.min(1, dt * (T < SWING ? 5 : v.y < -6 ? 14 : 9)); v.x = -s.nz * by * push * 4.8 * quick - s.nx * (s.d > R + .04 ? 2.5 : .3); v.z = s.nx * by * push * 4.8 * quick - s.nz * (s.d > R + .04 ? 2.5 : .3); if (W.ceil(p.x, p.z, p.y + 1) < p.y + 2.05 && v.y > 0) v.y = 0; if (pl.ground && T > .3) state = null; }
      } else if (state === 'roll') { v.x = keep.x * rolled; v.z = keep.z * rolled; if (T > long) { state = null; if (W.ceil(p.x, p.z, p.y + .5) < p.y + 1.85) { keep.set(v.x / rolled, 0, v.z / rolled); start('slide', .5); } }
      } else if (state === 'up') { v.x *= .6; v.z *= .6; if (T > long || v.y < .5) state = null; }
      else if (state === 'slide') {
        low = W.ceil(p.x, p.z, p.y + .5) < p.y + 1.85 || W.ceil(p.x + keep.x * .5, p.z + keep.z * .5, p.y + .5) < p.y + 1.85; if (!pl.ground && air > .1 || T > long && !low) { state = null; low = false; }
        else { if (low && T > 1 && Math.hypot(p.x - from.x, p.z - from.z) < .02) keep.negate(); from.copy(p); const go = low ? Math.max(6, 12.5 - T * 6) : 12.5 - T * 6; v.x = keep.x * go; v.z = keep.z * go; }
      }
      roll += (lean - roll) * Math.min(1, dt * 10); return state === 'wall' || state === 'up' && free ? 'free' : state === 'slide' ? 'slide' : '';
    },
    // The body: hands on the edge, one hand to the wall, or low along the ground.
    pose(q, walk) {
      if (state === 'climb') { const k = clamp(T / long, 0, 1); if (hang) { const a = smooth((k - .15) / .7); q[0] = q[3] = lerp(-3, .35, a); q[1] = .25; q[4] = -.25; q[2] = q[5] = lerp(-.1, -.5, a); q[6] = lerp(.1, -1.5, smooth(k * 2.5 - 1.2)); q[7] = lerp(.3, 1.9, smooth(k * 2 - .5)); q[8] = .15; q[9] = .5; q[11] = .3 * a; } else { q[0] = -.9; q[1] = .25; q[2] = -.2; q[3] = .5; q[4] = -.7; q[6] = -1.5; q[7] = 1.5; q[8] = -1.1; q[9] = 1.7; q[11] = .35; } return true; }
      if (state === 'up' && free && T > SWING) { // hand over hand: the arm on one side and the leg on the other
        const s = sag ? 0 : Math.sin(p.y * 2.3), l = sag ? .35 : 1; q[0] = -2.45 - s * .5 * l; q[3] = -2.45 + s * .5 * l; q[1] = .24; q[4] = -.24; q[2] = -.75 + s * .55; q[5] = -.75 - s * .55; q[6] = -.95 + s * .55; q[8] = -.95 - s * .55; q[7] = 1.55 - s * .5; q[9] = 1.55 + s * .5; q[14] = .22; q[15] = -.22; q[13] = s * .1; q[11] = .06; q[16] = -.35; q[20] = q[21] = .65; return true; }
      if (state === 'up') { const s = Math.sin(T * 22); q[0] = -2.6 + s * .4; q[3] = -2.6 - s * .4; q[1] = .2; q[4] = -.2; q[2] = q[5] = -.4; q[6] = -.7 - s * .5; q[8] = -.7 + s * .5; q[7] = q[9] = 1.2; return true; }
      if (state === 'wall') { const s = Math.sin(walk), c = Math.cos(walk), i = hand > 0 ? 3 : 0; q[6] = -s * .95; q[8] = s * .95; q[7] = Math.max(0, c) * 1.4 + .1; q[9] = Math.max(0, -c) * 1.4 + .1; q[0] = s * .6; q[3] = -s * .6; q[2] = q[5] = -1.1; q[i] = -.7; q[i + 1] = i ? -1.25 : 1.25; q[i + 2] = -.15; q[11] = .16; return true; }
      if (state === 'roll') { const k = Math.sin(clamp(T / long, 0, 1) * Math.PI) ** .5; q[0] = q[3] = -1.5 * k; q[1] = -.12 * k; q[4] = .12 * k; q[2] = q[5] = -1.3 * k; q[6] = q[8] = -1.75 * k; q[7] = q[9] = 2.1 * k; q[11] = .85 * k; q[16] = .75 * k; return true; }
      if (state === 'slide') { q[6] = -1.45; q[7] = .12; q[8] = -1.15; q[9] = 1.75; q[10] = -.66; q[11] = -.62; q[0] = .7; q[1] = .6; q[2] = -.25; q[3] = -.9; q[4] = -.5; q[5] = -.5; return true; }
      return false;
    }
  };
}
