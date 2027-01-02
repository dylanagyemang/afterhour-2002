// Eight poses per stride, starting at heel strike. Angles in radians:
// thigh, knee, shoe pitch in world space, shoulder, elbow.
// Long heel lead, compressed weight transfer and a loose trailing hand.
const walk = [
  [-.63, .18, -.23, .31, -.36],
  [-.48, .47, 0, .29, -.29],
  [-.13, .26, 0, .10, -.32],
  [ .14, .19, .05, -.15, -.40],
  [ .39, .24, .49, -.42, -.54],
  [ .12, .98, .92, -.36, -.61],
  [-.52, 1.12, .42, -.09, -.55],
  [-.79, .61, -.12, .19, -.43]
];
// Drive off the ball of the foot, fold the heel up, then punch the knee forward.
const run = [
  [-.84, .55, -.02, .87, -.84],
  [-.58, 1.10, .08, .69, -.71],
  [ .16, .66, .56, -.04, -.96],
  [ .72, .40, 1.06, -.91, -1.33],
  [ .45, 1.55, 1.43, -1.30, -1.58],
  [-.57, 2.24, 1.12, -1.04, -1.66],
  [-1.47, 1.99, .50, -.41, -1.58],
  [-1.38, 1.03, -.02, .46, -1.18]
];
const smooth = x => (x = Math.max(0, Math.min(1, x)), x * x * (3 - 2 * x));
const mix = (a, b, t) => a + (b - a) * t;

// Mirror the shader's ankle, knee and hip pivots after pose smoothing.
function sole(q, side) {
  const hip = q[6 + side * 2], shin = hip + q[7 + side * 2];
  const shoe = shin * (shin < 0 ? .25 : .88) + q[18 + side];
  return .92 - .42 * Math.cos(hip) - .4 * Math.cos(shin)
    - .1 * Math.cos(shoe) - (shoe > 0 ? .23 : -.09) * Math.sin(shoe);
}

export function strideLift(q, speed) {
  // Leave room for a short airborne interval on the sprint's push-off.
  const limit = mix(.16, .115, smooth((speed - 4.6) / 5));
  return -Math.min(limit, Math.min(sole(q, 0), sole(q, 1))) * smooth(speed / 2.7);
}

// Periodic cubic interpolation keeps joint velocities continuous at wrap.
function sample(keys, i, t, j) {
  const a = keys[(i + 7) & 7][j], b = keys[i & 7][j];
  const c = keys[(i + 1) & 7][j], d = keys[(i + 2) & 7][j];
  return b + .5 * t * (c - a + t * (2*a - 5*b + 4*c - d + t * (3*(b-c) + d-a)));
}

export function strideRate(speed) {
  // Extend the stride before increasing cadence at superhuman speeds.
  return Math.min(speed * 3.45, 7.5 + speed * .78, 18.4);
}

export function groundGait(q, phase, speed) {
  const blend = smooth((speed - 4.6) / 5), power = smooth((speed - 10) / 20);
  const weight = smooth(speed / 2.7), frame = phase * 4 / Math.PI;
  const index = Math.floor(frame), t = frame - index;
  for (let side = 0; side < 2; side++) {
    const i = index + side * 4, leg = 6 + side * 2, arm = side * 3;
    const angle = j => mix(sample(walk, i, t, j), sample(run, i, t, j), blend);
    q[leg] = angle(0) * weight;
    q[leg + 1] = mix(.04, angle(1), weight);
    // core.js already levels the shoe for part of the shin rotation.
    const shin = q[leg] + q[leg + 1];
    q[18 + side] = angle(2) * weight - shin * (shin < 0 ? .25 : .88);
    q[arm] = (angle(3) * (1 + .12 * power) + .08 * side * (1 - blend)) * weight;
    q[arm + 1] = (side ? -1 : 1) * (.21 + .08 * blend + .06 * power);
    q[arm + 2] = mix(-.2, angle(4), weight);
    q[20 + side] = .38 + .52 * blend;
  }
  const twist = Math.cos(phase - .18) * weight;
  q[10] = -(.028 + blend * .038) * (1 + Math.cos(2 * phase - 1.35)) * weight;
  q[11] = (.13 + .32 * blend + .13 * power) * weight;
  q[12] = -twist * (.19 + .14 * blend);
  q[13] = Math.sin(phase - .25) * weight * (.069 - .026 * blend);
  q[14] = .065 - .04 * blend; q[15] = -q[14];
  q[16] = -q[11] * .74 + .045 * weight;
  q[17] = -q[12] * .68;
}
