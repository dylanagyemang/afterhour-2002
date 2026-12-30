// How you move through the air and come down again: jumps, falls, landings and flight. js/main.js asks for a pose each step and
// everything eases into it with a spring, so nothing starts or stops with a jerk. The joints are listed at JOINTS in js/core.js.
import { clamp, lerp } from './core.js';

const rise = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, BONE = .42; // thigh and shin
const mix = (q, k, o) => { for (const i in o) q[i] += (o[i] - q[i]) * k; };
// Hanging in the air at no speed, stretched out at full speed. Everybody who flies uses this.
export function flyPose(q, speed, t) {
  const k = rise(1, 25, speed), h = 1 - k, a = Math.sin(t * 1.25) * h, b = Math.sin(t * 1.25 - .9) * h, buzz = Math.sin(t * 11) * .014 * k, f = rise(37, 49, speed);
  q[0] = lerp(-.14, .4, k) + a * .07; q[1] = lerp(.42, .2, k) + b * .06; q[2] = lerp(-.42, -.14, k) - b * .06; q[3] = lerp(lerp(-.2, .4, k) + b * .07, -2.95, f); q[4] = lerp(lerp(-.46, -.2, k) - a * .06, .06, f); q[5] = lerp(-.5, -.12, k) - a * .06;
  q[6] = lerp(-.42, .1, k) + b * .05 + buzz; q[7] = lerp(.8, .1, k) + a * .06; q[8] = lerp(.02, .05, k) - a * .05 - buzz; q[9] = lerp(.3, .2, k) + .18 * f; q[10] = 0; q[11] = -.03 * h;
}

// A dash back or to the side with your front to them. f: forward (-1: straight back), x: to your left
export function slip(q, f, x) {
  const b = Math.max(0, -f), s = Math.abs(x); mix(q, 1, { 0: -.7, 3: -.95, 1: .3, 4: -.3, 2: -1.35, 5: -1.35, 11: -.3 * b + .16 * s, 13: -.34 * x, 16: .15 * b, 10: -.1, 20: 1, 21: 1 });
  q[6] = -.75 * b - .3 * s; q[7] = .45 * b + .7 * s; q[8] = -.25 * b - .3 * s; q[9] = .75 * b + .7 * s; q[14] = .1 - x * .42; q[15] = -.1 - x * .42; q[18] = q[19] = .4;
}

// Out of the way of a blow, from the guard and back into it. k: which way, u: how far through it is (0 to 1), s: 1 or -1, the side. q holds the guard.
// Returns how the body turns and tips. DODGES: under it and up on the other side, leaning right back, off the line with a shoulder, round on one
// foot, over backwards on to your hands and up, and a low turn to the side. The first four stay where they are, the last two cover ground.
export const DODGES = ['under', 'back', 'slip', 'whirl', 'flip', 'roll'], turned = { spin: 0, flip: 0, up: 0 };
export function evade(q, k, u, s) {
  const on = rise(0, .26, u) * (1 - rise(.68, 1, u)), t = turned, go = rise(0, .9, u); t.spin = t.flip = t.up = 0;
  if (k === 'under') { const w = Math.cos(u * Math.PI) * s; mix(q, on, { 0: -1.35, 3: -1.35, 1: -.12, 4: .12, 2: -2.15, 5: -2.15, 6: -1.3, 7: 1.95, 8: -.55, 9: 1.7, 10: -.44, 11: .5, 14: .2, 15: -.2, 16: -.35, 18: -.3, 19: .5 }); q[13] = w * .42 * on; q[12] += w * .4 * on; }
  else if (k === 'back') mix(q, on, { 0: .35, 3: -.75, 1: 1.05, 4: -.6, 2: -.5, 5: -1.5, 6: -.95, 7: 1.35, 8: -.1, 9: 1.25, 10: -.26, 11: -.92, 12: .3 * s, 13: .1 * s, 14: .16, 15: -.2, 16: .42, 18: .2, 19: .6, 20: .2, 21: .2 });
  else if (k === 'slip') { mix(q, on, { 0: -1.25, 3: -1.05, 1: .05, 4: -.05, 2: -2.05, 5: -2.1, 6: -.72, 7: 1.05, 8: -.05, 9: .85, 10: -.17, 11: .16, 12: -.75 * s, 13: -.52 * s, 14: .1 - .3 * s, 15: -.1 - .3 * s, 16: -.05, 17: .5 * s }); }
  else if (k === 'whirl') { t.spin = go * Math.PI * 2 * s; mix(q, on, { 0: -.55, 3: -.55, 1: .75, 4: -.75, 2: -1.5, 5: -1.5, 6: -.5, 7: .95, 8: .1, 9: 1.2, 10: -.2, 11: .24, 12: .35 * s, 13: -.16 * s, 16: .05, 17: .55 * s, 19: .6 }); }
  else if (k === 'flip') { t.flip = -go * Math.PI * 2; t.up = Math.sin(clamp(u / .86, 0, 1) * Math.PI) * .42; const mid = Math.sin(go * Math.PI); mix(q, on, { 0: -2.95, 3: -2.95, 1: .16, 4: -.16, 2: -.1, 5: -.1, 6: lerp(-.9, .25, mid), 7: lerp(1.5, .45, mid), 8: lerp(-.6, .05, mid), 9: lerp(1.5, .5, mid), 10: 0, 11: -.45 * mid, 12: 0, 16: -.5, 18: .8, 19: .8, 20: 0, 21: 0 }); }
  else { t.spin = -go * Math.PI * 2 * s; mix(q, on, { 0: -.4, 3: -.9, 1: .95, 4: -.5, 2: -.7, 5: -1.7, 6: -1.05, 7: 1.5, 8: .35, 9: .95, 10: -.36, 11: .42, 12: -.3 * s, 13: -.34 * s, 14: .2, 15: -.35, 16: -.3, 17: -.4 * s, 19: .7 }); }
  return t;
}

export function createMotion() {
  const V = new Float32Array(64), S = { tilt: 0, roll: 0, gain: 0, turn: 0 }; let dip = 0, dipV = 0, firm = 13, kneel = 0, soft = 0, lead = 1, was = 0, up = 0, sky = 0, fresh = true;
  const spring = (x, to, v, w, dt) => { const d = x - to, e = Math.exp(-w * dt), j = (v + w * d) * dt; return [to + (d + j) * e, (v - w * j) * e]; };
  return {
    get kneeling() { return kneel > 0; }, get dip() { return dip; },
    // hit: how fast you came down. still: nobody is pushing you on.
    land(hit, still) {
      if (hit < 2) return; const hard = rise(8, 24, hit), deep = Math.min(.42, (hit - 1) * .02); firm = lerp(14, 8.5, hard); dipV = Math.max(dipV, deep * firm / .44); soft = 1; kneel = still && hit > 21 ? .5 : 0; if (kneel) firm = 11;
    },
    // Off the ground without flying. o: vy, hs (speed over the ground), left (seconds until you touch down), walk (where the stride was)
    air(q, o, t) {
      if (was !== 1) { lead = Math.sin(o.walk) > 0 ? 1 : -1; was = 1; } const go = rise(1.5, 6, o.hs), off = rise(.5, 5, o.vy), drop = rise(1.5, 10, -o.vy), reach = o.vy < 0 ? 1 - rise(.12, .42, o.left) : 0, wave = Math.sin(t * 6.5) * .13 * drop, w2 = Math.sin(t * 6.5 - 1.3) * .13 * drop;
      sky = rise(13, 21, -o.vy) * rise(.5, 1.0, o.left); const [A, B, T, U, F, G] = lead > 0 ? [6, 7, 8, 9, 18, 19] : [8, 9, 6, 7, 19, 18], [fa, fe, ba, be] = lead > 0 ? [3, 5, 0, 2] : [0, 2, 3, 5];
      mix(q, 1, { 0: -.55, 1: .62, 2: -.6, 3: -.55, 4: -.62, 5: -.6, [A]: -.62, [B]: .95, [T]: .02, [U]: .62, 11: .06, [F]: .25, [G]: .5, 16: 0 }); // at the top
      mix(q, off * go, { [fa]: -1.35, [fe]: -.95, [ba]: .55, [be]: -.75, 1: .2, 4: -.2, [A]: -1.05, [B]: 1.2, [T]: .42, [U]: .3, 11: .12, [F]: .1, [G]: .75 }); // a stride into the air
      mix(q, off * (1 - go), { 0: -2.1, 3: -2.1, 1: .28, 4: -.28, 2: -.5, 5: -.5, 6: .06, 7: .14, 8: .1, 9: .2, 11: -.05, 18: .7, 19: .7, 16: -.15 }); // straight up, arms first
      mix(q, drop, { 0: -.5 + wave, 3: -.5 - w2, 1: 1.0 + w2, 4: -1.0 + wave, 2: -.55, 5: -.55, [A]: -.5, [B]: .62, [T]: -.06, [U]: .5, 11: .1, 16: .12, [F]: .3, [G]: .4 });
      mix(q, sky, { 0: -.35 + wave, 3: -.35 - w2, 1: 1.42 + w2 * .5, 4: -1.42 + wave * .5, 2: -.8 + w2, 5: -.8 - wave, 6: .16, 7: .62 + wave, 8: .16, 9: .62 - w2, 14: .24, 15: -.24, 16: -.55, 18: .5, 19: .5 }); // a long way down: flat on the wind
      mix(q, reach, { [A]: -.42, [B]: .5, [T]: -.2, [U]: .42, 0: -.5, 3: -.5, 1: .8, 4: -.8, 2: -.45, 5: -.45, 11: .14, 14: .06, 15: -.06, 16: .25, 18: 0, 19: 0 }); // feet first
    },
    // In flight. o: sp, hs, vy, turn (-1 to 1), go and off (speed ahead and to the left while your front stays on a target)
    fly(q, o, t) {
      if (was !== 2) { up = was === 0 ? 1 : 0; was = 2; } flyPose(q, o.sp, t); const k = rise(1, 25, o.sp), slow = 1 - rise(3, 11, o.hs), climb = rise(3, 12, o.vy) * slow, sink = rise(2, 10, -o.vy) * slow, brake = clamp(-S.gain / 26, 0, 1), turn = S.turn;
      q[16] = -.5 * clamp(S.tilt, 0, 1.2) + .05; q[17] = turn * .55 + Math.sin(t * .31) * Math.sin(t * .83) * .3 * (1 - k); q[18] = q[19] = lerp(.45, .8, k); q[13] = -turn * .16;
      mix(q, Math.max(climb, up), { 0: .22, 3: .22, 1: .22, 4: -.22, 2: -.2, 5: -.2, 6: .08, 7: .16, 8: .02, 9: .1, 16: -.3, 18: .85, 19: .85 }); // straight up like a rocket
      mix(q, sink, { 0: -.45, 3: -.45, 1: .95, 4: -.95, 2: -.6, 5: -.6, 6: -.5, 7: .8, 8: -.2, 9: .62, 16: .3, 18: .25, 19: .25 });
      mix(q, brake * .85, { 0: -.85, 3: -.85, 1: .75, 4: -.75, 2: -.5, 5: -.5, 6: -.8, 7: .62, 8: -.55, 9: .5, 18: .1, 19: .1 }); // legs swing forward to stop
      const back = rise(2, 18, -(o.go || 0)), x = clamp((o.off || 0) / 20, -1, 1); // backwards the legs trail in front, sideways they trail behind you to the other side
      mix(q, back, { 0: -.75, 3: -.95, 1: .3, 4: -.3, 2: -1.2, 5: -1.2, 6: -.75, 7: .5, 8: -.4, 9: .75, 16: .2 }); mix(q, Math.abs(x) * (1 - back), { 0: -.55, 3: -.8, 1: .34, 4: -.34, 2: -1.1, 5: -1.1 }); q[14] -= x * .34; q[15] -= x * .34; q[13] -= x * .14;
      q[1] += Math.max(0, turn) * .45 * k; q[4] -= Math.max(0, -turn) * .45 * k; q[7] += Math.max(0, turn) * .35 * k; q[9] += Math.max(0, -turn) * .35 * k;
    },
    foot() { was = 0; },
    // Knees give when you touch down and the feet stay where they are. Returns how far the body sinks. go: 1 when you run on
    crouch(q, go, dt) {
      if (kneel > 0) { kneel -= dt; [dip, dipV] = spring(dip, .43, dipV, 22, dt); if (go > .2) kneel = 0; } else for (let n = Math.ceil(dt / .008), h = dt / n; n > 0; n--) { dipV += (-firm * firm * dip - 1.55 * firm * dipV) * h; dip += dipV * h; }
      const D = clamp(dip, 0, .45) * (1 - .45 * go); if (D < .003) return 0; const a = Math.acos(1 - D / (2 * BONE)), w = clamp(D * 5, 0, 1), s = lead, deep = rise(.28, .42, D) * (1 - go);
      q[6] -= a * (1 - .25 * go); q[8] -= a * (1 - .25 * go); q[7] += a * 2 * (1 - .25 * go); q[9] += a * 2 * (1 - .25 * go); q[18] -= a * .85 * (1 - go); q[19] -= a * .85 * (1 - go); q[14] += .1 * w; q[15] -= .1 * w;
      q[11] += D * 1.7; q[16] += D * (deep > .5 ? -.2 : .5); mix(q, w * (1 - go) * .8, { 0: .15 - D, 3: .15 - D, 1: .35 + D * 1.2, 4: -.35 - D * 1.2, 2: -.7, 5: -.7 });
      if (deep > 0) mix(q, deep, s > 0 ? { 6: -1.36, 7: 1.42, 8: -.1, 9: 1.95, 18: 0, 19: .5, 14: .16, 15: -.05, 11: .72, 3: -.42, 4: -.1, 5: -.1, 0: .55, 1: .95, 2: -.35, 21: 1, 16: -.35 } : { 8: -1.36, 9: 1.42, 6: -.1, 7: 1.95, 19: 0, 18: .5, 15: -.16, 14: .05, 11: .72, 0: -.42, 1: .1, 2: -.1, 3: .55, 4: -.95, 5: -.35, 20: 1, 16: -.35 }); // from very high: one knee and a fist
      return -D;
    },
    // Eases the body into the pose.
    ease(pose, q, dt, state, now) {
      soft = Math.max(0, soft - dt * 2.6); up = Math.max(0, up - dt * 2); if (now) { for (let i = 0; i < pose.length; i++) { pose[i] += (q[i] - pose[i]) * now; V[i] = 0; } fresh = true; return; }
      if (fresh) { V.fill(0); fresh = false; } const w = state === 'fly' ? 9.5 : state === 'air' ? 15 : lerp(44, 20, soft); for (let i = 0; i < pose.length; i++) [pose[i], V[i]] = spring(pose[i], q[i], V[i], i > 19 ? 42 : i > 5 && i < 10 && soft > 0 && state === 'ground' ? Math.max(w, 34) : w, dt);
    },
    // How the whole body leans. o: fly, sp, hs, vy, turn (radians still to go), roll (from running along a wall), dance
    lean(pl, o, dt) {
      if (S.sp === undefined) S.sp = o.sp; const g = dt > 0 ? (o.sp - S.sp) / dt : 0; S.sp = o.sp; S.gain += (clamp(g, -60, 60) - S.gain) * (1 - Math.exp(-dt * 7)); S.turn += (clamp(o.turn * 1.3, -1, 1) * rise(2, 14, o.hs) - S.turn) * (1 - Math.exp(-dt * 6));
      const k = rise(1, 24, o.hs), to = o.fly ? (k * 1.25 - clamp(o.vy / 40, -1, 1) * .9 * clamp(o.hs / 10, 0, 1) + clamp(S.gain / 60, -.42, .2) * (o.still || o.go < -2 ? 0 : 1) - .38 * rise(2, 20, -(o.go || 0))) * (o.dance ? .3 : 1) : o.air ? sky * 1.22 : 0; if (!o.air) sky = 0;
      if (Math.abs(pl.tilt - S.tilt) > .01) S.tv = 0; [pl.tilt, S.tv] = spring(pl.tilt, to, S.tv || 0, o.fly ? 6.5 : o.air ? (sky < .5 ? 11 : 4.5) : 16, dt); S.tilt = pl.tilt;
      [pl.roll, S.rv] = spring(pl.roll, o.fly ? -S.turn * .78 - clamp((o.off || 0) / 22, -1, 1) * .4 : o.roll, S.rv || 0, o.fly ? 7 : 18, dt);
    }
  };
}
