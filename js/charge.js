const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x*x*(3-2*x);

// Wind up through the rib cage while the feet hold a split stance.
export function windup(q, progress, time, air, over, soft) {
  const k = ease(progress), draw = k * (over ? 1 : .68);
  const breath = soft ? 0 : .018 * Math.sin(time * 5);
  q[0] = -.5 + .36 * draw + breath;
  q[3] = -.26 + .48 * draw - breath;
  q[1] = .08; q[4] = -.13;
  q[2] = -1.65 - .24 * draw; q[5] = -1.38 - .38 * draw;
  q[22] = -.31; q[23] = .25;
  q[6] = -.62 - .23 * draw; q[7] = .8 + .24 * draw;
  q[8] = air ? .22 : -.08; q[9] = air ? .73 : .51 + .2 * draw;
  q[10] = air ? 0 : -.08 - .07 * draw;
  q[11] = .13 - .11 * draw + breath;
  q[12] = -.12 - .18 * draw;
  q[13] = -.05 * draw; q[14] = .16; q[15] = -.19;
  q[16] = -q[11] + .07; q[17] = .2 + .32 * draw;
  q[18] = -.14; q[19] = air ? .28 : -.28;
  q[20] = q[21] = .22; q[24] = .7; q[25] = .12 + .4 * k;
  return -.11 - .21 * draw;
}

export function chargePoint(out, pl, progress, over) {
  const draw = ease(progress) * (over ? 1 : .68);
  const side = -.09 - .19 * draw, forward = .5 - .24 * draw;
  const s = Math.sin(pl.face), c = Math.cos(pl.face);
  return out.set(pl.p.x + side*c + forward*s, pl.p.y + 1.19 - .13 * draw,
    pl.p.z - side*s + forward*c);
}

// Compress first, then straighten into the lift without snapping the neck back.
export function powerUp(q, t, progress, clock) {
  const brace = ease(t / .32), rise = ease((progress - .35) / .65);
  const load = brace * (1 - rise);
  q.fill(0);
  q[0] = q[3] = -.1 + .38 * brace + .018 * Math.sin(clock * 5);
  q[1] = .16 + .27 * brace + .28 * rise; q[4] = -q[1];
  q[2] = q[5] = -.3 - 1.32 * brace + .7 * rise;
  q[6] = -.65 * load - .3 * rise; q[7] = 1.06 * load + .49 * rise;
  q[8] = -.32 * load; q[9] = .9 * load + .34 * rise;
  q[10] = -.15 * load; q[11] = .21 * load - .15 * rise;
  q[14] = .21 * brace; q[15] = -q[14];
  q[16] = .12 * load - .24 * rise;
  q[18] = q[19] = -.31 * load + .46 * rise;
  q[20] = q[21] = brace; q[24] = brace; q[25] = .24 * brace + .63 * rise;
  return .29 * rise;
}
