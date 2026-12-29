// The other seven xenoforms: colossus, ram, brood, spitter, mite, sky ray and drifter. The clay they are made of is js/clay.js, what brings them to life js/beasts.js.
import { clamp, lerp } from './core.js';
import { BONE, CHITIN, Clay, EMBER, FLESH, HIDE, HOT, LIME, MOSS, NIGHT, PALE, PLATE, PLUM, ROSE, RUST, TIP, both } from './clay.js';

const xyz = v => [v.x, v.y, v.z], mid = (a, b, t, y = 0) => [lerp(a.x, b.x, t), lerp(a.y, b.y, t) + y, lerp(a.z, b.z, t)];
// Six legs. rows: for each pair where it starts (z), its knee (x, z) and its foot (x, z). Bones first, flesh later.
const joints6 = (c, rows, x, y, ky) => both((s, n) => rows.forEach(([z, kx, kz, fx, fz], i) => c.bone(`h${i}${n}`, s * x, y, z, 'body').bone(`k${i}${n}`, s * kx, ky, kz, `h${i}${n}`).bone(`f${i}${n}`, s * fx, .02, fz, `k${i}${n}`)));
function legs6(c, o, { t = 1, col = CHITIN, shell = RUST, tip = HOT, barbs = 2 }) {
  both((s, n) => { for (let i = 0; i < 3; i++) { const h = c.at(`h${i}${n}`), k = c.at(`k${i}${n}`), f = c.at(`f${i}${n}`), H = `h${i}${n}`, K = `k${i}${n}`;
    c.limb([s * Math.abs(h.x) * .5, h.y, h.z], xyz(h), .09 * t, .08 * t, o('body', .05, col)).limb(xyz(h), xyz(k), .072 * t, .05 * t, o(H, .03, col)).limb(mid(h, k, .2), mid(h, k, .66), .066 * t, .074 * t, o(H, .02, shell, { crack: .5 })).egg(xyz(k), [.06 * t, .06 * t, .06 * t], o(K, .015, shell)).limb(xyz(k), mid(k, f, .5), .046 * t, .046 * t, o(K, .02, col)).limb(mid(k, f, .5), mid(k, f, .84), .043 * t, .025 * t, o(K, .02, col));
    const q = f.clone().sub(k).multiplyScalar(.02).add(f); c.horn(K, [mid(k, f, .78), mid(k, f, .92, .01), xyz(q)], .029 * t, .004, col, BONE, { n: 5 }); for (let b = 0; b < barbs; b++) { const a = mid(k, f, .22 + b * .24), r = (.11 - b * .03) * t; c.horn(K, [a, [a[0] + s * r, a[1] + r * .9, a[2]]], .019 * t, .002, col, tip, { glow: .5, n: 3, seg: 5 }); } } });
}

function colossus() { // a walking furnace: four arms, two of them folded over the fire
  const c = new Clay(); c.bone('hips', 0, 1.22, -.05).bone('spine', 0, 1.55, -.04, 'hips').bone('chest', 0, 2.0, -.02, 'spine').bone('neck', 0, 2.42, .3, 'chest').bone('head', 0, 2.46, .5, 'neck').bone('jaw', 0, 2.42, .54, 'head');
  both((s, n) => c.bone('sh' + n, s * .9, 2.36, -.06, 'chest').bone('el' + n, s * 1.28, 1.72, -.14, 'sh' + n).bone('wr' + n, s * 1.4, 1.04, .1, 'el' + n).bone('fi' + n, s * 1.42, .82, .22, 'wr' + n).bone('s2' + n, s * .6, 1.72, .3, 'chest').bone('e2' + n, s * .86, 1.32, .62, 's2' + n).bone('w2' + n, s * .46, 1.42, .96, 'e2' + n).bone('th' + n, s * .36, 1.14, -.03, 'hips').bone('kn' + n, s * .54, .7, .2, 'th' + n).bone('an' + n, s * .54, .26, -.06, 'kn' + n));
  const o = (bone, k = .1, col = HIDE, more) => ({ bone, k, c: col, crack: .5, ...more });
  c.limb([0, 1.16, -.06], [0, 1.55, -.04], .4, .42, o('hips')).egg([0, 1.62, .02], [.5, .4, .42], o('spine', .12, FLESH, { crack: 1 })).egg([0, 2.1, -.04], [.82, .52, .56], o('chest', .14)).egg([0, 2.42, -.32], [.74, .38, .42], o('chest', .1, PLATE, { crack: .9 })).egg([0, 1.2, .24], [.26, .24, .14], o('hips', .05, PLATE, { crack: .9 }));
  c.limb([0, 2.34, .12], [0, 2.42, .44], .32, .22, o('neck', .1)).egg([0, 2.48, .52], [.2, .16, .2], o('head', .05)).limb([0, 2.46, .62], [0, 2.42, .74], .13, .1, o('head', .05)).limb([0, 2.36, .56], [0, 2.32, .74], .14, .1, o('jaw', .03)); for (let i = 0; i < 5; i++) c.egg([0, 1.35 + i * .27, -.42 - Math.sin(i / 4 * Math.PI) * .26], [.13, .13, .12], o(i < 1 ? 'hips' : i < 2 ? 'spine' : 'chest', .04, PLATE, { crack: .9 }));
  both((s, n) => {
    c.egg([s * .5, 2.3, .33], [.34, .2, .17], o('chest', .035, PLATE, { turn: [-.35, s * .35, s * .12], crack: 1 })).egg([s * .6, 2.06, .28], [.2, .24, .17], o('chest', .035, PLATE, { turn: [0, s * .5, 0], crack: 1 })).limb([s * .14, 2.52, -.04], [s * .84, 2.52, -.1], .22, .28, o('chest', .09)).limb([s * .6, 2.1, -.24], [s * .32, 1.42, -.18], .28, .17, o('spine', .09)); for (let i = 0; i < 3; i++) c.egg([s * .16, 1.62 - i * .16, .39 - i * .02], [.15, .08, .08], o('spine', .025, PLATE, { crack: 1 }));
    c.limb([s * .02, 2.6, .7], [s * .2, 2.6, .52], .06, .06, o('head', .03, PLATE)).limb([s * .12, 2.36, .5], [s * .1, 2.32, .7], .06, .055, o('jaw', .03));
    c.egg([s * 1.02, 2.4, -.06], [.34, .36, .37], o('sh' + n, .1)).egg([s * 1.08, 2.58, -.08], [.4, .2, .42], o('sh' + n, .02, PLATE, { turn: [0, 0, -s * .42], crack: .9 })).egg([s * 1.22, 2.36, -.08], [.24, .17, .36], o('sh' + n, .02, PLATE, { turn: [0, 0, -s * .95], crack: .9 })).limb([s * .96, 2.3, -.06], [s * 1.28, 1.74, -.14], .25, .2, o('sh' + n, .08)).limb([s * 1.1, 2.16, .08], [s * 1.26, 1.86, -.02], .14, .14, o('sh' + n, .04));
    c.limb([s * 1.28, 1.72, -.14], [s * 1.4, 1.08, .08], .2, .24, o('el' + n, .07, HIDE, { crack: 1 })).egg([s * 1.36, 1.38, -.02], [.27, .34, .29], o('el' + n, .05, HIDE, { crack: 1 })).egg([s * 1.46, 1.3, -.1], [.18, .4, .24], o('el' + n, .02, PLATE, { turn: [-.3, 0, s * .16], crack: .9 })).egg([s * 1.29, 1.73, -.3], [.13, .15, .12], o('el' + n, .03, PLATE));
    c.egg([s * 1.41, .96, .13], [.24, .23, .26], o('wr' + n, .06, HIDE, { crack: 1 })); for (let i = -1; i < 2; i++) c.limb([s * (1.44 + i * .03), .88, .14 + i * .15], [s * (1.46 + i * .02), .62, .22 + i * .16], .1, .075, o('fi' + n, .025)).egg([s * 1.54, .88, .14 + i * .15], [.08, .08, .07], o('wr' + n, .02, PLATE)); c.limb([s * 1.28, .96, .24], [s * 1.2, .74, .36], .085, .065, o('wr' + n, .03));
    c.limb([s * .56, 1.76, .24], [s * .86, 1.34, .6], .13, .1, o('s2' + n, .06)).egg([s * .72, 1.58, .42], [.13, .19, .14], o('s2' + n, .04, HIDE, { turn: [-.7, 0, s * .5] })).egg([s * .88, 1.3, .62], [.1, .1, .1], o('e2' + n, .03, PLATE)).limb([s * .86, 1.32, .62], [s * .48, 1.42, .95], .095, .075, o('e2' + n, .04, HIDE, { crack: 1 })).egg([s * .44, 1.43, .97], [.1, .1, .09], o('w2' + n, .03)); for (let i = -1; i < 2; i++) c.limb([s * .4, 1.45 + i * .07, .99], [s * .27, 1.47 + i * .1, .99], .042, .032, o('w2' + n, .015));
    c.egg([s * .3, 1.14, -.2], [.29, .27, .26], o('hips', .07)).limb([s * .37, 1.14, -.03], [s * .53, .72, .17], .32, .23, o('th' + n, .08)).egg([s * .54, .73, .34], [.17, .19, .1], o('kn' + n, .025, PLATE, { crack: .8 })).limb([s * .54, .7, .17], [s * .54, .28, -.04], .21, .18, o('kn' + n, .06, HIDE, { crack: 1 })).egg([s * .56, .5, .12], [.18, .24, .13], o('kn' + n, .025, PLATE, { crack: .8 }));
    c.limb([s * .54, .24, -.06], [s * .55, .15, .22], .2, .17, o('an' + n, .06)).egg([s * .54, .13, -.18], [.15, .13, .14], o('an' + n, .04)); for (let i = -1; i < 2; i++) c.limb([s * .55 + i * .13, .14, .22], [s * .55 + i * .17, .09, .42 - Math.abs(i) * .05], .115, .09, o('an' + n, .025));
  });
  c.egg([0, 2.0, .52], [.3, .36, .24], { bone: 'chest', k: .05, cut: true, c: EMBER, glow: 1.5 }).egg([0, 2.385, .74], [.15, .026, .16], { bone: 'head', k: .012, cut: true, c: HOT, glow: 1.1 }); both(s => c.egg([s * .095, 2.53, .7], [.055, .03, .06], { bone: 'head', k: .012, cut: true, c: PLATE }).bead('head', s * .095, 2.528, .675, .034, HOT, 2.2, .8));
  both((s, n) => {
    for (let i = 0; i < 5; i++) c.horn('chest', [[s * .38, 1.76 + i * .125, .4], [s * .24, 1.75 + i * .125, .585], [s * .02, 1.735 + i * .125, .62]], .045, .024, PLATE, TIP, { n: 6 }); // the grate
    c.horn('head', [[s * .15, 2.58, .5], [s * .38, 2.66, .5], [s * .5, 2.84, .66], [s * .42, 3.0, .9]], .095, .008, TIP, BONE, { bump: .1, n: 12, seg: 8 }).horn('jaw', [[s * .1, 2.36, .7], [s * .15, 2.43, .8], [s * .13, 2.56, .82]], .04, .006, BONE, BONE).horn('jaw', [[s * .04, 2.35, .76], [s * .05, 2.4, .84], [s * .045, 2.47, .85]], .026, .004, BONE, BONE, { n: 4 });
    c.horn('chest', [[s * .3, 2.64, -.42], [s * .36, 2.96, -.56], [s * .37, 3.26, -.6]], .17, .11, PLATE, HOT, { glow: 1.1, bump: .1, n: 9, seg: 9 }).bead('chest', s * .37, 3.25, -.6, .1, EMBER, 1.6, .35); // chimneys
    for (let i = 0; i < 4; i++) { const x = .62 + i * .2, z = -.4 + i * .06; c.horn(i > 1 ? 'sh' + n : 'chest', [[s * x, 2.62 - i * .03, z], [s * (x + .14), 2.94 - i * .1, z - .16], [s * (x + .2), 3.26 - i * .2, z - .42]], .13 - i * .012, .008, PLATE, HOT, { glow: .7, bump: .07, n: 10 }); }
    for (let i = -1; i < 2; i++) { c.horn('fi' + n, [[s * (1.46 + i * .02), .64, .22 + i * .16], [s * 1.46, .48, .3 + i * .17], [s * 1.38, .34, .3 + i * .17]], .075, .005, TIP, BONE); c.horn('an' + n, [[s * .55 + i * .17, .1, .44 - Math.abs(i) * .05], [s * .55 + i * .19, .1, .56 - Math.abs(i) * .05], [s * .55 + i * .195, .015, .64 - Math.abs(i) * .05]], .075, .005, TIP, BONE, { n: 4 }); c.horn('w2' + n, [[s * .27, 1.47 + i * .1, .99], [s * .17, 1.48 + i * .12, 1.03], [s * .1, 1.46 + i * .12, .98]], .03, .003, TIP, BONE, { n: 4 }); }
    c.horn('el' + n, [[s * 1.3, 1.72, -.38], [s * 1.38, 1.8, -.6], [s * 1.4, 2.0, -.78]], .085, .006, PLATE, HOT, { glow: .6 }); for (let i = 0; i < 3; i++) c.horn('el' + n, [[s * 1.56, 1.5 - i * .15, -.12], [s * 1.72, 1.57 - i * .15, -.22]], .055, .005, PLATE, BONE, { n: 4 });
  });
  return c.done(.047, .055);
}

function ram() { // all forehead
  const c = new Clay(); c.bone('body', 0, .84, -.08).bone('rump', 0, .86, -.46, 'body').bone('neck', 0, .92, .34, 'body').bone('head', 0, .84, .62, 'neck').bone('jaw', 0, .66, .66, 'head').bone('tail', 0, .98, -.86, 'rump');
  both((s, n) => c.bone('hF' + n, s * .36, .78, .24, 'body').bone('kF' + n, s * .46, .46, .08, 'hF' + n).bone('fF' + n, s * .46, .14, .24, 'kF' + n).bone('hB' + n, s * .3, .82, -.56, 'rump').bone('kB' + n, s * .42, .52, -.38, 'hB' + n).bone('fB' + n, s * .42, .16, -.66, 'kB' + n));
  const o = (bone, k = .08, col = HIDE, more) => ({ bone, k, c: col, crack: .4, ...more });
  c.egg([0, .88, .08], [.48, .42, .5], o('body', .12)).egg([0, .88, -.5], [.37, .35, .42], o('rump', .12)).egg([0, .66, -.18], [.3, .22, .5], o('body', .08, FLESH)).egg([0, 1.12, .1], [.4, .27, .4], o('body', .08, PLATE, { crack: 1 })).limb([0, .94, .3], [0, .88, .64], .34, .27, o('neck', .09)).egg([0, .8, .74], [.24, .24, .26], o('head', .05)).limb([0, .7, .84], [0, .6, 1.0], .15, .11, o('head', .05)).limb([0, .6, .72], [0, .53, .92], .12, .085, o('jaw', .03));
  c.egg([0, 1.0, .88], [.36, .26, .13], o('head', .03, PLATE, { turn: [-.3, 0, 0], crack: .7 })).egg([0, 1.12, .8], [.3, .16, .13], o('head', .02, PLATE, { turn: [-.6, 0, 0], crack: .7 })); [[.42, 1.27, .2], [.16, 1.36, .24], [-.12, 1.31, .24], [-.38, 1.23, .22], [-.62, 1.13, .18], [-.8, 1.02, .13]].forEach(([z, y, r], i) => c.egg([0, y, z], [r, .085, .17], o(i < 3 ? 'body' : 'rump', .015, PLATE, { turn: [.28 - i * .12, 0, 0], crack: 1 })));
  both((s, n) => {
    c.egg([s * .34, .86, .24], [.22, .3, .27], o('body', .07)).limb([s * .36, .8, .24], [s * .46, .48, .1], .19, .125, o('hF' + n, .06)).egg([s * .46, .47, .05], [.1, .11, .09], o('kF' + n, .025, PLATE)).limb([s * .46, .46, .09], [s * .46, .18, .22], .115, .1, o('kF' + n, .05, HIDE, { crack: .9 })).egg([s * .46, .1, .27], [.135, .1, .165], o('fF' + n, .03, PLATE, { crack: .2 })).egg([s * .47, .17, .22], [.12, .08, .13], o('fF' + n, .03));
    c.egg([s * .27, .84, -.52], [.21, .28, .28], o('rump', .07)).limb([s * .3, .82, -.56], [s * .42, .54, -.4], .2, .125, o('hB' + n, .06)).limb([s * .42, .52, -.4], [s * .42, .2, -.64], .115, .085, o('kB' + n, .05, HIDE, { crack: .9 })).egg([s * .42, .1, -.61], [.115, .1, .15], o('fB' + n, .03, PLATE, { crack: .2 }));
    for (let i = 0; i < 4; i++) c.limb([s * .4, .98 - i * .02, .02 - i * .13], [s * .3, .66, -.03 - i * .13], .045, .035, o(i < 2 ? 'body' : 'rump', .035, HIDE, { crack: .9 })); c.egg([s * .19, .88, .9], [.09, .055, .08], o('head', .03, PLATE));
  });
  c.egg([0, .99, 1.0], [.022, .19, .06], { bone: 'head', k: .012, cut: true, c: HOT, glow: 1.4, turn: [-.3, 0, 0] }).egg([0, .585, 1.0], [.1, .018, .12], { bone: 'head', k: .012, cut: true, c: HOT, glow: .8 });
  both((s, n) => {
    c.egg([s * .17, .8, .955], [.05, .026, .05], { bone: 'head', k: .012, cut: true, c: PLATE }).bead('head', s * .17, .8, .93, .03, HOT, 2.2, .8).bead('head', s * .05, .665, 1.1, .018, EMBER, 1.2);
    c.horn('head', [[s * .25, 1.1, .8], [s * .52, 1.24, .6], [s * .74, 1.04, .46], [s * .74, .76, .62], [s * .6, .7, .92], [s * .5, .8, 1.16]], .14, .008, TIP, BONE, { bump: .05, n: 40, seg: 14 }).horn('head', [[s * .13, 1.14, .92], [s * .16, 1.22, 1.08], [s * .16, 1.2, 1.26]], .065, .005, PLATE, HOT, { glow: .8, n: 6 });
    for (let i = 0; i < 4; i++) c.horn(i < 2 ? 'body' : 'rump', [[s * (.24 - i * .02), 1.28 - i * .06, .22 - i * .28], [s * (.33 - i * .02), 1.44 - i * .07, .12 - i * .29], [s * (.36 - i * .02), 1.54 - i * .08, -.04 - i * .3]], .058, .004, PLATE, HOT, { glow: .7, n: 6 }); c.horn('jaw', [[s * .07, .55, .9], [s * .11, .6, 1.0], [s * .1, .7, 1.03]], .028, .003, BONE, BONE, { n: 4 });
    for (const x of [-.05, .05]) c.horn('fF' + n, [[s * .46 + x, .11, .38], [s * .46 + x * 1.2, .09, .48], [s * .46 + x * 1.2, .015, .53]], .05, .006, TIP, BONE, { n: 4 });
  }); c.horn('tail', [[0, .98, -.84], [0, 1.02, -1.04], [0, .9, -1.22], [0, .66, -1.28]], .07, .006, HIDE, HOT, { glow: .6, bump: .1, n: 10 });
  return c.done(.034, .035);
}

const SACS = [[0, 1.05, -.36, .4], [.35, .84, -.12, .26], [-.36, .86, -.2, .28], [.25, .84, -.72, .28], [-.23, .8, -.76, .25], [0, 1.1, .1, .22]];
function brood() { // carries its young on its back
  const c = new Clay(), rows = [[.24, .66, .62, .84, .98], [0, .8, .02, 1.12, .04], [-.24, .7, -.6, .94, -1.0]]; c.bone('body', 0, .5, .06).bone('abd', 0, .56, -.2, 'body').bone('sac', 0, .76, -.3, 'abd').bone('head', 0, .5, .4, 'body'); both((s, n) => c.bone('jaw' + n, s * .11, .43, .64, 'head')); joints6(c, rows, .26, .5, .9);
  const o = (bone, k = .06, col = PLUM, more) => ({ bone, k, c: col, wet: .9, ...more });
  c.egg([0, .52, .1], [.32, .21, .36], o('body', .07)).egg([0, .64, .2], [.27, .11, .2], o('body', .015, CHITIN, { crack: .7 })).egg([0, .52, -.4], [.4, .24, .5], o('abd', .1)).egg([0, .42, -.36], [.32, .15, .44], o('abd', .04, FLESH)).egg([0, .5, .52], [.2, .15, .2], o('head', .04)).egg([0, .6, .5], [.17, .08, .18], o('head', .012, CHITIN, { crack: .7 })).egg([0, .4, .62], [.1, .07, .09], o('head', .03, FLESH));
  for (const [x, y, z, r] of SACS) c.egg([x, y, z], [r, r * .97, r], o('sac', .045, [.5, .085, .22], { glow: .1, crack: 1, wet: 1.5 })).egg([x * .86, y - r * .55, z], [r * .92, r * .6, r * .92], o(y > 1 ? 'sac' : 'abd', .05, PLUM, { crack: .9 }));
  for (const [x, y, z, r] of SACS) { const n = r > .3 ? 7 : 5; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + x * 9, p = (e, k) => [x + Math.cos(a + k) * r * 1.0 * Math.cos(e), y + Math.sin(e) * r * .98, z + Math.sin(a + k) * r * 1.0 * Math.cos(e)]; c.horn('sac', [p(-.5, 0), p(.1, .14), p(.65, -.06), p(1.2, .1)], .042, .008, PLUM, CHITIN, { n: 12, seg: 7 }); } } // fingers that hold them
  legs6(c, o, { t: 1.25, col: PLUM, shell: CHITIN, tip: ROSE });
  both((s, n) => {
    c.horn('jaw' + n, [[s * .1, .44, .64], [s * .25, .41, .76], [s * .22, .39, .92], [s * .05, .39, 1.0]], .055, .004, CHITIN, BONE, { flat: .7, n: 10 }); for (const [x, y, z, r] of [[.06, .575, .695, .03], [.13, .565, .65, .024], [.17, .52, .6, .016], [.1, .62, .63, .014]]) c.bead('head', s * x, y, z, r, ROSE, 2.2);
    for (let i = 0; i < 2; i++) c.horn('body', [[s * .17, .68, .3 - i * .16], [s * .27, .84, .28 - i * .18], [s * .33, .95, .16 - i * .2]], .04, .004, CHITIN, ROSE, { glow: .6, n: 5, seg: 6 }); for (let i = 0; i < 3; i++) c.horn('abd', [[s * (.24 - i * .08), .5, -.78 - i * .05], [s * (.3 - i * .1), .5, -.98 - i * .05], [s * (.28 - i * .1), .6, -1.12 - i * .04]], .036, .003, CHITIN, ROSE, { glow: .6, n: 5, seg: 6 });
  });
  return c.done(.034, .03);
}

function spitter() { // a sack with a nozzle, reared up
  const c = new Clay(), rows = [[.16, .5, .5, .68, .78], [0, .6, 0, .9, .02], [-.16, .54, -.46, .76, -.82]]; c.bone('body', 0, .48, .02).bone('sac', 0, .62, -.16, 'body').bone('neck', 0, .62, .12, 'body').bone('head', 0, .98, .24, 'neck'); joints6(c, rows, .19, .46, .8);
  const o = (bone, k = .05, col = MOSS, more) => ({ bone, k, c: col, wet: 1, ...more });
  c.egg([0, .48, .02], [.23, .17, .28], o('body', .07)).egg([0, .4, .0], [.17, .11, .24], o('body', .03, FLESH)).egg([0, .74, -.32], [.35, .36, .4], o('sac', .05, LIME, { glow: .28, crack: 1, wet: 1.5 })).egg([0, .56, -.24], [.29, .24, .32], o('sac', .05, MOSS, { crack: .6 })).limb([0, .56, .1], [0, .8, .22], .15, .105, o('neck', .07)).limb([0, .78, .21], [0, .98, .24], .1, .1, o('neck', .04)); for (let i = 0; i < 4; i++) c.egg([0, .64 + i * .1, .115 + i * .035], [.13 - i * .008, .045, .11], o('neck', .012, CHITIN, { turn: [-.4, 0, 0], crack: .6 }));
  c.egg([0, 1.02, .28], [.15, .14, .18], o('head', .04)).egg([0, 1.11, .23], [.13, .07, .17], o('head', .012, CHITIN, { turn: [-.3, 0, 0] })).limb([0, 1.03, .34], [0, 1.09, .54], .11, .095, o('head', .035)).egg([0, 1.095, .56], [.115, .115, .045], o('head', .015, RUST, { turn: [-.3, 0, 0] })).egg([0, .92, .36], [.09, .1, .1], o('head', .03, LIME, { glow: .35 }));
  for (let i = -1; i < 3; i++) { const z = -.3 - i * .13, r = Math.sqrt(Math.max(.05, 1 - ((z + .32) / .4) ** 2)); both(s => c.horn('sac', [[0, .74 + .375 * r, z], [s * .25 * r, .74 + .29 * r, z], [s * .365 * r, .72, z + .02], [s * .27 * r, .5, z + .04]], .034, .016, CHITIN, MOSS, { n: 9, seg: 6 })); } // straps round the sack
  legs6(c, o, { t: .95, col: MOSS, shell: CHITIN, tip: LIME });
  c.egg([0, 1.115, .62], [.062, .062, .16], { bone: 'head', k: .015, cut: true, c: LIME, glow: 1.5, turn: [-.3, 0, 0] });
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + .5, x = Math.cos(a), y = Math.sin(a); c.horn('head', [[x * .095, 1.1 + y * .092, .555 - y * .03], [x * .15, 1.12 + y * .15, .65], [x * .1, 1.14 + y * .1, .74]], .03, .003, RUST, BONE, { n: 6, seg: 6 }); }
  both((s, n) => { for (const [x, y, z, r] of [[.115, 1.075, .375, .03], [.135, 1.03, .32, .021], [.13, 1.09, .3, .016]]) c.bead('head', s * x, y, z, r, LIME, 2.2); for (let i = 0; i < 3; i++) c.horn('sac', [[s * (.16 + i * .05), 1.03 - i * .11, -.42 - i * .08], [s * (.23 + i * .07), 1.17 - i * .12, -.54 - i * .09], [s * (.25 + i * .08), 1.26 - i * .13, -.68 - i * .09]], .034, .003, CHITIN, LIME, { glow: .8, n: 6, seg: 6 }); });
  return c.done(.029, .025);
}

function mite() { // a mouth on legs
  const c = new Clay(), rows = [[.16, .54, .5, .72, .8], [0, .64, 0, .94, .02], [-.16, .54, -.5, .76, -.84]]; c.bone('body', 0, .46, 0).bone('head', 0, .46, .24, 'body').bone('abd', 0, .5, -.16, 'body'); both((s, n) => c.bone('jaw' + n, s * .13, .42, .4, 'head')); joints6(c, rows, .2, .46, .82);
  const o = (bone, k = .05, col = CHITIN, more) => ({ bone, k, c: col, wet: 1.1, ...more });
  c.egg([0, .47, .02], [.27, .2, .28], o('body', .06)).egg([0, .56, -.24], [.33, .28, .33], o('abd', .05, RUST, { crack: 1 })).egg([0, .46, .3], [.22, .17, .18], o('head', .04)).egg([0, .56, .27], [.2, .1, .19], o('head', .012, RUST, { crack: .6 })).egg([0, .4, .4], [.15, .08, .1], o('head', .02, FLESH));
  c.egg([0, .41, .5], [.12, .045, .14], { bone: 'head', k: .015, cut: true, c: HOT, glow: 1.2 }).bead('head', 0, .54, .42, .068, HOT, 1.8).bead('head', 0, .545, .475, .024, TIP, 0, 1.5); legs6(c, o, { t: 1.15, tip: HOT, barbs: 1 });
  both((s, n) => { c.horn('jaw' + n, [[s * .13, .42, .4], [s * .28, .4, .52], [s * .25, .38, .7], [s * .06, .37, .8]], .06, .005, RUST, BONE, { flat: .7, n: 8 }).bead('head', s * .13, .53, .39, .026, HOT, 2); for (let i = 0; i < 3; i++) c.horn('abd', [[s * (.1 + i * .06), .82 - i * .06, -.2 - i * .07], [s * (.15 + i * .1), .98 - i * .1, -.32 - i * .08]], .045, .004, CHITIN, HOT, { glow: .8, n: 4, seg: 5 }); for (const x of [.03, .075]) c.horn('head', [[s * x, .45, .47], [s * x, .37, .5]], .016, .002, BONE, BONE, { n: 2, seg: 4 }); });
  return c.done(.034, .025);
}

// A wing as a row of thin slices from the leading edge to the trailing one. edge(t): [x, y, front, back] from the shoulder to the tip.
function wing(c, o, s, n, edge, { thick, steps, split, hand, col, rib }) {
  for (let i = 0; i <= steps; i++) { const t = i / steps, [x, y, a, b] = edge(t), w = edge(1)[0] / steps; c.egg([s * x, y, (a + b) / 2], [w * 1.15, lerp(thick, thick * .4, t ** .7), Math.max(.05, (a - b) / 2 + .03)], o(t < split ? 'w1' + n : 'w2' + n, .05, col, { crack: .9 })); }
  for (let i = 0; i < 12; i++) { const p = edge(i / 12), q = edge((i + 1) / 12); c.limb([s * p[0], p[1] + .005, p[2]], [s * q[0], q[1] + .005, q[2]], lerp(thick * .8, .022, i / 12), lerp(thick * .8, .022, (i + 1) / 12), o(i / 12 < split ? 'w1' + n : 'w2' + n, .03, rib)); }
  const h = edge(hand); for (const t of [hand + .02, (hand + 1) / 2, .97]) { const e = edge(t); c.limb([s * h[0], h[1] + thick * .3, h[2] - .04], [s * e[0], e[1] + .01, lerp(e[3], e[2], .06)], .032, .014, o('w2' + n, .02, rib)); }
}

function ray() { // a manta with a sting
  const c = new Clay(); c.bone('body', 0, .5, 0).bone('head', 0, .5, .4, 'body').bone('t0', 0, .52, -.55, 'body').bone('t1', 0, .54, -.95, 't0').bone('t2', 0, .57, -1.35, 't1').bone('t3', 0, .62, -1.72, 't2'); both((s, n) => c.bone('w1' + n, s * .26, .52, 0, 'body').bone('w2' + n, s * 1.05, .56, -.08, 'w1' + n));
  const o = (bone, k = .07, col = NIGHT, more) => ({ bone, k, c: col, wet: 1.2, ...more }), edge = t => [.2 + 1.95 * t, .52 + Math.sin(t * 2.6) * .07 - t * t * .06, .42 + .1 * t - .85 * t * t, -.6 + .42 * t - .22 * Math.abs(Math.sin(t * 9.4)) * -.35 - .14 * t * t];
  c.egg([0, .5, .06], [.32, .17, .56], o('body', .1)).egg([0, .62, -.02], [.19, .09, .5], o('body', .02, CHITIN, { crack: .8 })).egg([0, .52, .46], [.26, .12, .2], o('head', .06)).egg([0, .59, .46], [.2, .06, .17], o('head', .015, CHITIN)); for (let i = 0; i < 4; i++) c.egg([0, .69 - i * .015, .22 - i * .2], [.09, .05, .1], o('body', .015, PLATE, { crack: 1 }));
  [[.12, .085], [.085, .06], [.06, .045], [.045, .028]].forEach(([a, b], i) => { const p = c.at('t' + i), q = i < 3 ? c.at('t' + (i + 1)) : { x: 0, y: .7, z: -2.05 }; c.limb([0, p.y, p.z + (i ? 0 : .15)], xyz(q), a, b, o('t' + i, .04, i % 2 ? NIGHT : CHITIN, { crack: 1 })); });
  both((s, n) => {
    wing(c, o, s, n, edge, { thick: .115, steps: 13, split: .45, hand: .43, col: NIGHT, rib: CHITIN });
    c.limb([s * .2, .5, .54], [s * .25, .46, .76], .075, .05, o('head', .04)).horn('head', [[s * .24, .465, .72], [s * .25, .43, .9], [s * .16, .4, 1.02]], .055, .008, CHITIN, HOT, { flat: .55, glow: .7, n: 7 }); for (let i = 0; i < 4; i++) c.egg([s * .19, .375, .3 - i * .13], [.075, .035, .024], { bone: 'body', k: .012, cut: true, c: HOT, glow: 1.4, turn: [0, s * .3, 0] });
    c.egg([s * .235, .56, .53], [.04, .03, .055], { bone: 'head', k: .012, cut: true, c: PLATE }).bead('head', s * .232, .558, .53, .032, HOT, 2.2, .8); for (let i = 0; i < 3; i++) c.horn('body', [[s * .12, .68 - i * .015, .1 - i * .22], [s * .17, .8 - i * .02, -.02 - i * .23], [s * .18, .86 - i * .02, -.18 - i * .24]], .034, .003, CHITIN, HOT, { glow: .8, n: 5, seg: 6 }); c.horn('w1' + n, [[s * .98, .6, .2], [s * 1.02, .68, .36], [s * 1.0, .68, .5]], .04, .003, CHITIN, BONE, { n: 5 });
  }); c.egg([0, .465, .68], [.15, .03, .12], { bone: 'head', k: .012, cut: true, c: HOT, glow: 1 }); c.horn('t3', [[0, .7, -2.0], [0, .74, -2.2], [0, .68, -2.44]], .055, .004, PLATE, HOT, { glow: 1.6, flat: .5, n: 8 }); both(s => c.horn('t3', [[s * .02, .69, -1.96], [s * .13, .72, -2.08], [s * .16, .7, -2.24]], .03, .003, PLATE, HOT, { glow: 1, n: 5 }));
  return c.done(.031, .045);
}

const ARMS = [[0, -.12, -.1], [.15, -.02, -.06], [-.15, -.02, -.06], [.1, .1, 0], [-.1, .1, 0]];
function drifter() { // a hood with a lantern under it, and what hangs from it
  const c = new Clay(); c.bone('body', 0, .72, 0).bone('head', 0, .84, .14, 'body'); ARMS.forEach(([x, z, dz], i) => c.bone('a' + i, x, .54, z, 'body').bone('b' + i, x * 1.25, .26, z + dz, 'a' + i).bone('c' + i, x * 1.35, -.02, z + dz * 2.2, 'b' + i)); both((s, n) => c.bone('w1' + n, s * .2, .92, -.08, 'body').bone('w2' + n, s * .8, 1.02, -.12, 'w1' + n));
  const o = (bone, k = .05, col = HIDE, more) => ({ bone, k, c: col, wet: .9, crack: .3, ...more }), edge = t => [.14 + 1.45 * t, .92 + Math.sin(t * 2.4) * .13 - t * t * .16, .04 - .05 * t - .4 * t * t, -.42 - .3 * Math.sin(t * 3) + .16 * Math.abs(Math.sin(t * 6.6)) - .06 * t];
  c.egg([0, .86, -.04], [.27, .25, .29], o('body', .07)).limb([0, .98, .0], [0, 1.06, -.42], .2, .05, o('head', .06, PLATE, { crack: .9 })).egg([0, .84, .2], [.17, .2, .13], o('head', .035, PALE, { crack: 0 })).limb([0, .74, .24], [0, .64, .25], .1, .055, o('head', .03, PALE, { crack: 0 })).limb([0, .98, .26], [0, .96, .06], .1, .15, o('head', .04, PLATE, { crack: .8 })).limb([0, .72, -.06], [0, .44, -.1], .12, .06, o('body', .05, FLESH)).egg([0, .56, .03], [.105, .13, .1], o('body', .03, EMBER, { glow: 1.1, crack: 0 }));
  ARMS.forEach((_, i) => { const a = c.at('a' + i), b = c.at('b' + i), d = c.at('c' + i); c.limb(xyz(a), xyz(b), .06, .042, o('a' + i, .03, HIDE, { crack: .8 })).limb(xyz(b), xyz(d), .042, .028, o('b' + i, .02, PLATE, { crack: .8 })); c.horn('c' + i, [xyz(d), [d.x * 1.03, d.y - .1, d.z - .03], [d.x * 1.0, d.y - .2, d.z + .03]], .028, .003, PLATE, HOT, { glow: 1.2, n: 5, seg: 6 }); });
  both((s, n) => {
    wing(c, o, s, n, edge, { thick: .07, steps: 13, split: .42, hand: .4, col: HIDE, rib: PLATE });
    c.egg([s * .072, .87, .32], [.05, .034, .06], { bone: 'head', k: .012, cut: true, c: HOT, glow: 2, turn: [0, 0, s * .35] }).limb([s * .02, .935, .33], [s * .14, .925, .26], .035, .03, o('head', .02, PALE, { crack: 0 })); for (let i = 0; i < 3; i++) c.horn('body', [[s * .05, .66 - i * .07, -.13], [s * .16, .64 - i * .07, -.02], [s * .14, .61 - i * .07, .12], [s * .03, .59 - i * .07, .16]], .02, .007, BONE, BONE, { n: 8, seg: 5 }).horn('head', [[s * (.012 + i * .022), .655 + i * .012, .295 - i * .012], [s * (.012 + i * .022), .59 + i * .012, .3 - i * .012]], .01, .002, BONE, BONE, { n: 2, seg: 4 });
    c.horn('head', [[s * .12, 1.03, .06], [s * .22, 1.18, -.04], [s * .24, 1.3, -.24]], .045, .004, PLATE, HOT, { glow: .8, n: 7 }).horn('head', [[s * .05, 1.1, -.1], [s * .08, 1.24, -.24], [s * .07, 1.32, -.42]], .038, .004, PLATE, HOT, { glow: .8, n: 6 }).horn('w2' + n, [[s * .76, 1.05, -.04], [s * .8, 1.13, .1], [s * .78, 1.1, .22]], .03, .003, PLATE, BONE, { n: 5 });
  });
  return c.done(.027, .03);
}

/* ---------- how they move, where it is not like one of the others ---------- */
const feet6 = [['h0L', 'k0L', 'f0L', 0], ['h1L', 'k1L', 'f1L', .5], ['h2L', 'k2L', 'f2L', .06], ['h0R', 'k0R', 'f0R', .5], ['h1R', 'k1R', 'f1R', 0], ['h2R', 'k2R', 'f2R', .56]];
const beat = a => a.beat ?? 0, tailing = (c, a, n, k, name = 't') => { for (let i = 0; i < n; i++) c.live(name + i, .07 * Math.sin(c.time * 1.9 - i * .8) - .04 * c.m, k * Math.sin(c.time * 2.2 - i * .9 + a.pick) + c.lag * .25, 0); };
// Wings: up and down, the outer half a little later. Spread in the wind up, folded in the dive, limp when beaten.
function flap(c, a, wide) { const w = c.st === 'wind' ? c.u : 0, dive = c.st === 'strike' && a.move === 'charge', f = Math.sin(beat(a)), g = Math.sin(beat(a) - 1); both((s, n) => { const v = c.loose ? .7 + .2 * Math.sin(c.time * 9 + s) : dive ? -.35 : f * wide + .08 + w * .4, e = c.loose ? .6 : dive ? -.5 : g * wide * .9 + w * .3; c.live('w1' + n, dive ? .15 : -g * .12, s * (dive ? .55 : 0), s * v); c.live('w2' + n, 0, s * (dive ? .4 : 0), s * e); }); }

export const SWARM = {
  colossus: { like: 'warden', make: colossus, hot: HOT, fire: 1.15, step: 1.3, duty: .62, high: .24, more(j, a, c) {
    const { u, st } = c, b = Math.sin(c.time * 1.3 + a.pick), beam = a.move === 'beam' && (st === 'wind' || st === 'strike'), open = beam ? 1 : st === 'wind' ? u : st === 'strike' || c.loose ? 1 : st === 'hurt' ? .7 : 0;
    both((s, n) => { j('s2' + n, -.05 + b * .03 - open * .25, s * open * (beam ? .9 : .6), 0); j('e2' + n, 0, s * (b * .06 + open * (beam ? 1.3 : .9)), 0); j('w2' + n, 0, s * (.12 * Math.sin(c.time * 3 + s) - open * .3), 0); }); j('head', .06, 0, 0);
  } },
  ram: { make: ram, hot: HOT, root: 'body', step: 1.25, duty: .55, high: .2, legs: [['hFL', 'kFL', 'fFL', 0], ['hFR', 'kFR', 'fFR', .5], ['hBL', 'kBL', 'fBL', .56], ['hBR', 'kBR', 'fBR', .06]], move(j, a, c) {
    const { u, t, m, side: k } = c, b = Math.sin(c.time * 1.7 + a.pick), run = c.st === 'strike', S = Math.sin(c.phase * 12.566); j('body', b * .01, 0, 0); j('neck', .04 + b * .03, Math.sin(c.time * .7 + a.pick) * .14 * (1 - m), 0); j('jaw', .06 + b * .04, 0, 0); c.live('tail', .1 * b, Math.sin(c.time * 2.1 + a.pick) * .4 + c.lag * .3, 0);
    c.live('body', S * (run ? .09 : .03) * m, c.sway * .04 * m, c.sway * .04 * m); c.live('rump', -S * (run ? .12 : .03) * m, -c.sway * .06 * m, 0); c.live('neck', -S * (run ? .05 : .05) * m, 0, 0); c.down = .03 * m;
    if (c.st === 'wind') { j('body', .1 * u, 0, 0); j('neck', .42 * u, 0, 0); j('head', .28 * u, 0, 0); j('jaw', .3 * u, 0, 0); c.down = .12 * u; if (t > .25) { const p = Math.max(0, Math.sin((t - .25) * 13)); c.foot(1, 0, .16 * p, -.3 * (1 - p) + .12 * p); } } // paws the ground
    else if (run) { j('neck', .5, 0, 0); j('head', .34, 0, 0); j('jaw', .2, 0, 0); c.down = .08; }
    else if (c.st === 'hurt') { const dizzy = a.open > .3 ? 1 : 0; j('body', dizzy ? .06 : -.12, k * .1, k * .08); j('neck', dizzy ? .25 : -.4, k * .2 + dizzy * Math.sin(c.time * 7) * .4, dizzy * Math.cos(c.time * 7) * .2); j('jaw', .45, 0, 0); c.down = .1 * dizzy; } else if (c.loose) { j('neck', -.35, k * .3, 0); j('jaw', .5, 0, 0); }
  } },
  brood: { like: 'skitter', make: brood, hot: ROSE, fire: 1.1, step: .7, high: .2, legs: feet6, more(j, a, c) { const p = Math.sin(c.time * 2.4 + a.pick); c.live('sac', .035 * p + Math.sin(c.phase * 12.566) * .05 * c.m, .03 * Math.sin(c.time * 1.7), .03 * Math.cos(c.time * 2.1) + c.sway * .05 * c.m); if (c.st === 'wind') { j('body', .2 * c.u, 0, 0); j('sac', -.12 * c.u, 0, 0); } } },
  spitter: { like: 'skitter', make: spitter, hot: LIME, fire: 1.2, step: .62, high: .18, legs: feet6, move: null, more(j, a, c) {
    const { u, st } = c, p = Math.sin(c.time * 2.1 + a.pick); c.live('sac', .05 * p, .03 * Math.sin(c.time * 1.4), c.sway * .05 * c.m); j('neck', .05 + p * .05, Math.sin(c.time * .8 + a.pick) * .25 * (1 - c.m), 0); j('head', -.04 - p * .05, 0, 0);
    if (st === 'wind') { j('body', .28 * u, 0, 0); j('neck', -.6 * u, 0, 0); j('head', -.25 * u, 0, 0); c.live('sac', .12 * u * Math.sin(c.time * 22), 0, 0); } else if (st === 'strike') { const f = clamp(c.t / .12, 0, 1) * clamp(1 - (c.t - .2) / .25, 0, 1); j('neck', .55 * f, 0, 0); j('head', .1 * f, 0, 0); j('sac', -.3 * f, 0, 0); c.down = .06 * f; } else if (st === 'hurt') { j('neck', -.5, c.side * .4, 0); j('head', -.3, 0, 0); } else if (c.loose) j('neck', -.5, c.side * .3, 0);
  } },
  mite: { like: 'skitter', make: mite, hot: HOT, fire: 1.2, step: .8, high: .22, legs: feet6 },
  ray: { make: ray, hot: HOT, root: 'body', step: 1, duty: .5, high: 0, legs: [], move(j, a, c) { flap(c, a, .38); tailing(c, a, 4, .12); const dive = c.st === 'strike', w = c.st === 'wind' ? c.u : 0; j('head', -.2 * w + (dive ? .1 : 0), 0, 0); if (dive || w) j('t0', dive ? -.1 : .5 * w, 0, 0); if (w) { j('t1', .45 * w, 0, 0); j('t2', .4 * w, 0, 0); } if (c.st === 'hurt' || c.loose) { j('head', -.35, c.side * .3, 0); j('t0', -.5, 0, 0); } } },
  drifter: { make: drifter, hot: HOT, root: 'body', step: 1, duty: .5, high: 0, legs: [], move(j, a, c) {
    flap(c, a, .5); const w = c.st === 'wind' ? c.u : 0, charge = c.st === 'strike' && a.move === 'charge', shoot = c.st === 'strike' && !charge, f = clamp(c.m, 0, 1); j('head', -.05 + .05 * Math.sin(c.time * 1.3 + a.pick) + (charge ? -.4 : shoot ? .25 : -.25 * w), Math.sin(c.time * .7 + a.pick) * .2 * (1 - w), 0);
    ARMS.forEach(([x, z], i) => { const q = Math.sin(c.time * 2.3 - i * 1.3 + a.pick), out = c.loose ? .6 * Math.sin(c.time * 8 + i) : 0, reach = z > 0 ? (charge ? -1.3 : -.7 * w) : charge ? .7 : .3 * w; c.live('a' + i, .32 * f + q * .1 + reach + out, c.lag * .3, x * (.5 + q * .3) + out * .5); c.live('b' + i, .28 * f + Math.sin(c.time * 2.3 - i * 1.3 + a.pick - .8) * .2 + (z > 0 ? -.5 * w - (charge ? .4 : 0) : .2), 0, x * .4); c.live('c' + i, .2 * f + Math.sin(c.time * 2.3 - i * 1.3 + a.pick - 1.6) * .28, 0, 0); }); if (c.st === 'hurt' || c.loose) j('head', -.4, c.side * .35, 0);
  } }
};
