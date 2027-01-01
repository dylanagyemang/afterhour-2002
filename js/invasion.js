// Now and then what hatched in 2602 finds a way back: a tear opens over the city of 1982 or 2002 and they drop out of it.
// The whole battle runs in bullet time. You are quicker than everything else, but they go for people and buildings too: a creature
// leaps at someone, or spits fire at a front, and a key in the middle of the screen gets you there first. What breaks, breaks
// slowly, and it is on you: when it is over the police want a word about the damage.
import * as THREE from 'three';
import { clamp, lerp } from './core.js';
import { Jet, stride } from './jets.js';
import { opened } from './deeds.js';
import { dressed, figure } from './people.js';

const V = THREE.Vector3, TAU = Math.PI * 2, FOLK = 4, HEALTH = 40, HIGH = 74;
// Each is worse than the last. After the end it goes on from the third.
const WAVES = [
  [{ skitter: 3 }, { skitter: 3, spitter: 1 }],
  [{ skitter: 2, brood: 1 }, { ram: 1, skitter: 2 }],
  [{ stalker: 2, skitter: 1 }, { spitter: 2, ram: 1 }],
  [{ ray: 2, skitter: 3 }, { brood: 2 }, { warden: 1, stalker: 2 }],
  [{ skitter: 4, spitter: 1 }, { ram: 2, ray: 1 }, { colossus: 1, skitter: 2 }]
], WORTH = { skitter: 5, spitter: 8, brood: 9, ram: 12, stalker: 10, ray: 8, warden: 12, colossus: 45 };

export function createInvasion(scene, world, pl, store, { hint, snd, xeno, focus, heat, wreck, pay, near3, ready, soft }) {
  const tmp = new V(), dir = new V(), at = new V(), save = store.get('invasions', { won: 0, clean: 0 });
  let on = store.get('raids', true), wait = 110 + Math.random() * 70, omen = 0, plan = null, bill = null, due = 0, era = 0, eventT = 0, last = '', meteor = false, clock = 0, zip = null, tear = 0, waves = 0, folk = [];

  /* ---- the tear in the sky, balls of fire, and the mark on what they are after ---- */
  const lit = (c, o, b = THREE.AdditiveBlending) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: b, depthWrite: false, side: THREE.DoubleSide });
  const rift = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, k: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float t,k;varying vec2 u;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*4375.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}void main(){float j=(n(vec2(u.x*5.,t*.25))-.5)*.34+(n(vec2(u.x*17.,t*.4))-.5)*.12,w=k*.3*pow(max(0.,1.-u.x*u.x),.8)*(.7+.5*n(vec2(u.x*7.+3.,t*.2))),d=abs(u.y-j)-w;float e=smoothstep(.34,0.,d)*step(.001,w),in_=smoothstep(.015,-.03,d);vec3 c=mix(vec3(1.,.24,.05)*(e*e*1.3),vec3(.03,.01,.03)+vec3(.8,.1,.02)*pow(n(u*vec2(3.,9.)+vec2(0.,t*.5)),4.),in_);float fade=1.-smoothstep(.8,1.,abs(u.x));gl_FragColor=vec4(c,max(in_,e*e*.9)*fade*step(.001,k));}' }));
  rift.scale.set(34, 34, 1); rift.rotation.order = 'YXZ'; rift.visible = false; rift.frustumCulled = false; scene.add(rift);
  const ballG = new THREE.IcosahedronGeometry(1, 2), hot = lit('#ffb45a', 1), halo = lit('#ff4a12', .4), rim = new THREE.RingGeometry(.86, 1, 4, 1), balls = Array.from({ length: 3 }, () => { const g = new THREE.Group(), a = new THREE.Mesh(ballG, halo), b = new THREE.Mesh(ballG, hot), mark = new THREE.Mesh(rim, lit('#ff3a1c', .95, THREE.NormalBlending)); b.scale.setScalar(.6); g.add(a, b); g.visible = mark.visible = false; mark.renderOrder = 7; mark.material.depthTest = false; scene.add(g, mark); return { g, mark, on: false, from: new V(), to: new V(), p: new V(), t: 0, long: 1, size: 1, asked: false }; });
  function throwBall(o) { const b = balls.find(b => !b.on); if (!b) return null; Object.assign(b, { on: true, t: 0, asked: false, n: null, plot: null, prey: null, steps: 1, high: 0 }, o); b.p.copy(b.from); return b; }

  /* ---- where ---- */
  // Open ground under you with sky above it, for the fight to happen on.
  function ground(W) {
    for (let k = 0; k < 46; k++) { const a = k * 2.4, r = k * .8, x = pl.p.x + Math.sin(a) * r, z = pl.p.z + Math.cos(a) * r, f = W.floor(x, z, Math.min(pl.p.y + .5, 3)); if (Math.abs(f) > 1 || W.solid(x, f + 1, z) || W.ceil(x, z, f + 2) < 70) continue; let free = 0; for (let i = 0; i < 12; i++) { const w = i / 12 * TAU, X = x + Math.sin(w) * 9, Z = z + Math.cos(w) * 9; if (!W.solid(X, f + 1.2, Z) && Math.abs(W.floor(X, Z, f + 1.5) - f) < 1.2) free++; } if (free > 7) return new V(x, f, z); } return null;
  }
  // A wall that they can see from the middle of it all: [point, way out of the wall, the tower it belongs to or nothing].
  function front() {
    const o = []; for (let k = 0; k < 24; k++) { const a = Math.random() * TAU, y = 7 + Math.random() * 13; dir.set(Math.sin(a), 0, Math.cos(a)); for (let d = 8; d < 62; d += .5) { const x = plan.at.x + dir.x * d, z = plan.at.z + dir.z * d; if (!world.solid(x, y, z)) continue; const n = (Math.abs(dir.x) > Math.abs(dir.z) ? [[-Math.sign(dir.x), 0], [0, -Math.sign(dir.z)]] : [[0, -Math.sign(dir.z)], [-Math.sign(dir.x), 0]]).find(([u, v]) => !world.solid(x + u * 1.4, y, z + v * 1.4)); if (n && world.solid(x - n[0] * .6, y + 2, z - n[1] * .6) && world.solid(x - n[0] * .6, y - 2, z - n[1] * .6)) o.push({ p: new V(x, y, z), n: new V(n[0], 0, n[1]), d }); break; } }
    const f = pl.yaw; o.sort((a, b) => score(a) - score(b)); return o[0] || null; function score(q) { tmp.copy(q.p).sub(pl.p).setY(0).normalize(); return q.d * .4 - 26 * (tmp.x * -Math.sin(f) + tmp.z * -Math.cos(f)) + Math.random() * 8; } // rather one that you can see
  }
  const tower = () => wreck().plots.filter(q => q.h > 30 && q.h < 120 && !wreck().job && Math.hypot(q.x - plan.at.x, q.z - plan.at.z) < 125 && Math.max(q.wd, q.d) < 32).sort((a, b) => sight(a) - sight(b))[0] || null;
  // Best is one a street away that nothing hides, near the middle of what you see.
  function sight(q) { tmp.set(q.x - pl.p.x, 0, q.z - pl.p.z); const l = tmp.length(), w = Math.max(q.wd, q.d) / 2 + 3; let hid = 0; for (const e of [.55, .85]) for (let d = 3; d < l - w; d += 2) if (world.solid(pl.p.x + tmp.x / l * d, pl.p.y + 2 + (q.h * e - pl.p.y) * d / l, pl.p.z + tmp.z / l * d)) { hid++; break; } return Math.abs(l - 75) * .8 + hid * 60 - 30 * (tmp.x * -Math.sin(pl.yaw) + tmp.z * -Math.cos(pl.yaw)) / l + (q.h < 45 ? 15 : 0); }

  /* ---- the people in the middle of it ---- */
  function cast(W) {
    folk = Array.from({ length: FOLK }, (_, i) => { const h = folk[i] || { jet: new Jet(80 + i), v: new V() }; const w = dressed(era < 0 ? 'past' : 'street'); h.jet.wear(figure({ ...w, pack: false })); h.p = h.jet.p; for (let k = 0; k < 30; k++) { const a = i / FOLK * TAU + k * .7, d = 7 + Math.random() * 6; h.p.set(plan.at.x + Math.sin(a) * d, plan.at.y, plan.at.z + Math.cos(a) * d); if (!W.solid(h.p.x, h.p.y + 1, h.p.z) && Math.abs(W.floor(h.p.x, h.p.z, h.p.y + 1) - h.p.y) < .8) break; } h.p.y = W.floor(h.p.x, h.p.z, h.p.y + 1); Object.assign(h, { hp: HEALTH, sore: 0, safe: 0, down: 0, walk: i * 2, run: 0, face: 0 }); return h; });
  }
  function wound(h, n) { if (h.hp <= 0 || h.safe > 0) return; h.hp -= n; h.sore = .4; h.safe = .6; if (h.hp <= 0) { h.hp = 0; h.down = 0; snd.alarm?.(); hint('Somebody is down! Stand close to help them up.', 3); } }
  function people(dt) {
    for (const h of folk) {
      h.sore = Math.max(0, h.sore - dt); h.safe = Math.max(0, h.safe - dt); h.run = 0; if (h.held) continue;
      if (h.hp <= 0) { h.down = pl.p.distanceTo(h.p) < 2.4 ? h.down + dt * 2 : Math.max(0, h.down - dt * .5); if (h.down > 2.4) { h.hp = HEALTH * .6; h.safe = 2; snd.chime(); hint('Back on their feet.', 1.8); } continue; }
      let a = null, s = 7.5; for (const f of xeno.foes) { const d = f.p.distanceTo(h.p); if (xeno.live(f) && d < s) { s = d; a = f; } } dir.set(0, 0, 0); if (a) dir.copy(h.p).sub(a.p).setY(0).normalize(); tmp.copy(plan.at).sub(h.p).setY(0); const far = tmp.length(); if (far > 13) dir.addScaledVector(tmp.divideScalar(far), a ? 1.2 : .6); const l = dir.length(); if (l < .3) continue;
      h.run = a ? 5 : 2.4; const x = h.p.x, z = h.p.z; h.p.addScaledVector(dir, h.run * dt / l); world.push(h.p, .4, 1.7); const f = world.floor(h.p.x, h.p.z, h.p.y + .5); if (Math.abs(f - h.p.y) > .6) h.p.set(x, h.p.y, z); else h.p.y = f; const w = Math.atan2(dir.x, dir.z); h.jet.face += Math.atan2(Math.sin(w - h.jet.face), Math.cos(w - h.jet.face)) * Math.min(1, dt * 9); h.walk += h.run * dt * 2;
    }
  }

  /* ---- what they do to the city, and how you stop it ---- */
  const attacker = kinds => { const l = xeno.foes.filter(a => (a.st === 'chase' || a.st === 'wind') && !a.air && kinds.includes(a.kind)); return l[Math.random() * l.length | 0] || null; };
  const near = q => { const l = folk.filter(h => h.hp > 0 && !h.held).sort((a, b) => a.p.distanceTo(q) - b.p.distanceTo(q)); return l[0] || null; };
  function rescue(to, then) { zip = { from: pl.p.clone(), to, t: 0, then }; xeno.me.safe = Math.max(xeno.me.safe, 1.4); snd.whoosh?.(true); }
  // One of them jumps at somebody.
  function pounce() {
    const a = attacker(['skitter', 'brood', 'stalker', 'mite']), h = a && near(a.p); if (!h || a.p.distanceTo(h.p) > 24) return false; const from = a.p.clone(); a.st = 'led'; a.v.set(0, 0, 0); let t = 0, asked = false, saved = false; const T = .55 + from.distanceTo(h.p) / 26; snd.shriek?.(); xeno.ring(h.p, .4, 1.8, 1.6, '#ff3a1c', true); last = 'pounce'; plan.threat = { p: h.p, name: 'SAVE THEM' };
    a.lead = (a, dt) => {
      t += dt; a.face = Math.atan2(h.p.x - a.p.x, h.p.z - a.p.z); if (saved) return; if (h.hp <= 0) { plan.threat = null; return false; } if (t < .4) return; const u = Math.min(1, (t - .4) / T); a.p.lerpVectors(from, h.p, u); a.p.y += Math.sin(Math.PI * u) * 3.4; h.held = u > .3;
      if (!asked && u > .3 && pl.p.distanceTo(a.p) < 60) asked = focus.offer(1, () => { saved = true; dir.copy(a.p).sub(h.p).setY(0).normalize(); const to = h.p.clone().addScaledVector(dir, .9); world.push(to, .4, 1.8); rescue(to, () => { h.held = false; plan.threat = null; if (a.st === 'led') { a.st = 'chase'; a.lead = null; xeno.damage(a, 34, pl.p, 'away', .9); a.thrown = false; } pl.face = Math.atan2(dir.x, dir.z); snd.hit?.(1); xeno.jolt(.12, .25); xeno.ring(pl.p, .4, 3, .4, '#7fe8ff', false); plan.saved++; hint('Got them!', 1.6); }); }, { save: 'Save them!', real: 1.35 });
      if (u >= 1) { h.held = false; plan.threat = null; wound(h, 26); snd.hit?.(.8); xeno.burst(tmp.copy(h.p).setY(h.p.y + 1), 10, '#ff6a2c', 6, 4); return false; }
    }; a.undo = () => { h.held = false; plan && (plan.threat = null); }; return true;
  }
  // One of them rears up and spits fire at a house, or at somebody.
  function spit(who) {
    const a = attacker(['spitter', 'warden', 'colossus', 'ram', 'brood', 'skitter']); if (!a) return false; const h = who ? near(a.p) : null, f = who ? null : front(); if (!h && !f) return false; a.st = 'led'; a.v.set(0, 0, 0); let t = 0; const goal = h ? h.p : f.p; last = who ? 'who' : 'spit'; plan.threat = { p: goal, name: h ? 'SAVE THEM' : 'SHIELD IT' }; snd.shriek?.();
    a.lead = (a, dt) => { t += dt; a.face = Math.atan2(goal.x - a.p.x, goal.z - a.p.z); if (Math.random() < dt * 20) xeno.burst(tmp.copy(a.p).setY(a.p.y + a.h * .9), 2, '#ffb45a', 2, 3); if (t < .9) return; const from = a.p.clone(); from.y += a.h * .95; const b = throwBall({ from, to: h ? h.p.clone().setY(h.p.y + 1) : f.p.clone(), n: f?.n, prey: h, size: a.big ? 1.3 : .9, long: clamp(from.distanceTo(goal) / 24, .7, 1.7), high: h ? 4 : 5 }); if (!b) plan.threat = null; a.undo = null; snd.noise?.('lowpass', 900, 240, .4, .45); return false; };
    a.undo = () => { plan && (plan.threat = null); }; return true;
  }
  // And once, near the end, a rock the size of a house out of the tear.
  function fall() {
    const q = tower(); if (!q) return false; meteor = true; last = 'fall'; const to = new V(q.x, q.h - 14, q.z); dir.copy(plan.at).sub(to).setY(0); const face = Math.abs(dir.x) > Math.abs(dir.z) ? [Math.sign(dir.x), 0] : [0, Math.sign(dir.z)]; to.x += face[0] * q.wd / 2; to.z += face[1] * q.d / 2; const b = throwBall({ from: rift.position.clone(), to, n: new V(face[0], 0, face[1]), plot: q, size: 4.2, long: 3, steps: 3 }); if (!b) return false; plan.threat = { p: b.p, name: 'STOP IT' }; hint('Something huge is coming through. It is falling towards that tower!', 3); snd.siren?.(); snd.boom?.(1); return true;
  }
  function burstBall(b, by) { b.on = false; plan && (plan.threat = null); const big = b.size > 3; xeno.burst(b.p, big ? 60 : 24, '#ffb45a', big ? 22 : 10, big ? 10 : 7, big ? 3 : 1.5); xeno.ring(b.p, .5, big ? 16 : 5, .6, '#ffd9a0', false); wreck().smoke(b.p.clone(), big ? 18 : 6, big ? 18 : 5, big ? 12 : 4, 2.6, .6); if (big) wreck().rubble(b.p.clone(), 18, 5, 14, 1.6); snd.boom?.(big ? 1 : .6); xeno.jolt(big ? .16 : .08, big ? .4 : .2); if (by && plan) { plan.saved++; hint(b.prey ? 'Got it! They are safe.' : big ? 'You blew it out of the sky!' : 'Shielded!', 2); } }
  function land(b) {
    b.on = false; if (plan) plan.threat = null; const W = wreck(); if (b.prey) { xeno.burst(b.to, 22, '#ff8a2c', 8, 6, 1.4); xeno.ring(b.to, .4, 3.4, .4, '#ffb080', false); W.crater(b.to.clone().setY(world.floor(b.to.x, b.to.z, b.to.y)), 2, era); snd.boom?.(.6); for (const h of folk) if (h.p.distanceTo(b.to) < 3) wound(h, 30); if (pl.p.distanceTo(b.to) < 3) xeno.hurt(10, b.to, 10); return; }
    if (b.plot) { tmp.set(b.n.z, 0, b.n.x).multiplyScalar(40); if (tmp.x * (pl.p.x - b.plot.x) + tmp.z * (pl.p.z - b.plot.z) > 0) tmp.negate(); /* sideways, where you can see it, and not onto you */ if (W.topple(b.plot, b.to, tmp.clone(), era)) { W.job.t = .7; api.broke('tower'); watch = { p: b.to.clone(), sink: b.to.y * .09, t: 7, tower: true }; hint('The tower is going. Get out from under it!', 3.5); return; } }
    watch = { p: b.to.clone(), t: 1.3 }; if (W.blast(b.to, b.n, b.plot ? 3.4 : 2.6, era)) W.jolt(.5, b.to); else W.smash(b.to, b.n, 1, 1); snd.boom?.(1); snd.glass?.(); xeno.burst(b.to, 26, '#ff8a2c', 10, 7, 1.6); api.broke('front');
  }
  function flying(dt, real) {
    for (const b of balls) {
      if (!b.on) continue; b.t += dt; const u = Math.min(1, b.t / b.long); if (b.prey && u < .6) b.to.set(b.prey.p.x, b.prey.p.y + 1, b.prey.p.z); b.p.lerpVectors(b.from, b.to, b.plot ? u * u * .5 + u * .5 : u); b.p.y += Math.sin(Math.PI * u) * b.high; if (Math.random() < real * 22) xeno.burst(b.p, 1, '#ff8a2c', b.size * 1.5, 1.5, b.size);
      if (!b.asked && u > .38) b.asked = focus.offer(1, () => { if (!b.on || !plan) return; xeno.lance(b.p); snd.noise?.('bandpass', 1900, 400, .25, .35, 1.2); burstBall(b, true); }, { save: b.prey ? 'Save them!' : b.plot ? 'Save the tower!' : 'Shield it!', real: b.plot ? 1.25 : 1.35, steps: b.steps, step: () => { xeno.lance(b.p); xeno.burst(b.p, 16, '#ffb45a', 12, 8, 2); snd.boom?.(.5); xeno.jolt(.04, .2); } });
      // Your own bolts and beam do it as well.
      const r = xeno.ray; if (xeno.orbs.some(q => q.life > 0 && q.p.distanceTo(b.p) < b.size + .8 && (q.life = 0, true) && (b.plot ? (b.hit = (b.hit || 0) + 1) > 5 : true)) || r.t > 0 && (tmp.copy(b.p).sub(r.o), tmp.addScaledVector(r.d, -clamp(tmp.dot(r.d), 0, r.len)).length() < b.size + r.w)) { burstBall(b, true); focus.drop(); continue; }
      if (u >= 1) land(b);
    }
  }
  function events(real) {
    if (!xeno.foes.some(xeno.live) || plan.threat || focus.prompt || (eventT -= real) > 0) return; const end = xeno.wave === waves - 1; let ok = false; if (end && !meteor && plan.count > 2) ok = fall(); if (!ok) for (const k of [...['pounce', 'spit', 'who'].filter(k => k !== last).sort(() => Math.random() - .5), 'spit', 'pounce']) if (ok = k === 'pounce' ? pounce() : spit(k === 'who')) break; if (ok) plan.count++; eventT = ok ? 3.4 + Math.random() * 2.2 : .8;
  }

  /* ---- your eyes ---- */
  // The view drifts to what is about to happen, a little beside it so that the ring does not cover it. Look round yourself and it lets go.
  const panel = document.getElementById('fight'); let hands = 0, yaw = 0, pitch = 0, watch = null;
  function eyes(real) {
    const by = xeno.aim.turned; if (Math.abs(pl.yaw - by.yaw - yaw) + Math.abs(pl.pitch - by.pitch - pitch) > .006) hands = 1; hands = Math.max(0, hands - real); if (watch?.sink) watch.p.y -= watch.sink * real; panel.classList.toggle('awe', !!watch?.tower); if (watch && (watch.t -= real) <= 0) watch = null;
    const p = soft() ? null : focus.prompt?.save ? plan?.threat?.p : watch?.p; if (p && hands <= 0 && !zip) { xeno.aim.wait(.4); tmp.copy(p).sub(pl.p); tmp.y -= 1.6; const far = Math.hypot(tmp.x, tmp.z), k = 1 - Math.exp(-real * 5), w = Math.atan2(-tmp.x, -tmp.z) + (watch ? 0 : .22) - pl.yaw; if (far > 3) { pl.yaw += Math.atan2(Math.sin(w), Math.cos(w)) * k; pl.pitch += (clamp(Math.atan2(tmp.y, far), -.3, .75) - pl.pitch) * k; } }
    else if (p === null || !p) { if (level > 0 && hands <= 0) { level -= real; pl.pitch += (0 - pl.pitch) * (1 - Math.exp(-real * 4)); } } if (p) level = .8; yaw = pl.yaw - by.yaw; pitch = pl.pitch - by.pitch;
  }
  let level = 0;

  /* ---- the bill ---- */
  function settle(how) { const b = bills(how); if (how === 'won') b.say += opened(store, 'invasions'); return b; }
  function bills(how) {
    const p = plan, down = folk.filter(h => h.hp <= 0).length; plan = null; focus.drop(); for (const b of balls) b.on = false; zip = null; for (const h of folk) h.held = false; tear = 0; for (const h of folk) h.leave = 5; xeno.me.hp = 100; const { fronts, towers } = p.broke, some = fronts + towers + down; wait = (how === 'won' ? 200 : 150) + Math.random() * 130;
    if (how === 'won') { save.won++; if (!some) save.clean++; store.set('invasions', save); } const parts = [towers && (towers > 1 ? `${towers} towers down` : 'a tower down'), fronts && (fronts > 1 ? `${fronts} buildings hit` : 'a building hit'), down && (down > 1 ? `${down} people hurt` : 'somebody hurt')].filter(Boolean).join(', ');
    if (!some && how === 'won') { const bonus = 40 + p.saved * 8; pay(bonus); snd.cheer?.(.8); return bill = { t: 1, say: `Not a scratch on the city. People cheer, the police look the other way, and there are ${bonus} extra credits.`, stars: 0 }; }
    if (how === 'won' && p.saved) pay(p.saved * 5); const stars = !some ? 0 : towers || some > 4 ? 3 : some > 1 ? 2 : 1; bill = { t: how === 'down' ? 3.5 : 2.2, stars, harm: { front: fronts, tower: towers }, say: stars ? `${how === 'won' ? 'They are gone, but look at this:' : 'The tear closes behind them, but look at this:'} ${parts}.${heat().on ? ' The police think it was you!' : ''}` : how === 'down' ? 'You come round. The tear has closed by itself, and they are gone.' : 'The tear closes behind them.' };
  }
  function begin(W, e) {
    const p = ground(W); if (!p) return false; era = e; const l = WAVES[save.won < WAVES.length ? save.won : 2 + (save.won - 2) % 3]; waves = l.length; plan = { at: p, waves: l, wages: l.map(w => Object.entries(w).reduce((n, [k, c]) => n + WORTH[k] * c, 0)), preys: folk, wound, threat: null, broke: { fronts: 0, towers: 0 }, saved: 0, count: 0 };
    const mine = plan; plan.fire = () => { const b = balls.find(b => b.on); return b && at.copy(b.p).addScaledVector(dir.copy(b.to).sub(b.from).divideScalar(b.long), .5 * pl.p.distanceTo(b.p) / 46); }; plan.label = () => `People ${folk.filter(h => h.hp > 0).length}/${FOLK}  \u00b7  Damage ${mine.broke.fronts + mine.broke.towers}`; ready(); xeno.me.hp = 100; cast(W); plan.preys = folk; meteor = false; eventT = 4.5; last = ''; bill = null; tear = Math.max(tear, .01); if (Math.hypot(rift.position.x - p.x, rift.position.z - p.z) > 60) { rift.position.copy(p).setY(p.y + HIGH); rift.rotation.set(1.05, pl.yaw, .2); } xeno.launch('raid', 2, plan);
    hint(near3('They came through the tear! Time drags for them, not for you. Save people and buildings: tap the ring when it lights up.', 'They came through the tear! Time drags for them, not for you. When a key lights up, press it to save people and buildings.', 'They came through the tear! Time drags for them, not for you. When a button lights up, press it to save people and buildings.'), 5); return true;
  }

  const downed = () => plan && folk.filter(h => h.hp <= 0).sort((a, b) => a.p.distanceTo(pl.p) - b.p.distanceTo(pl.p))[0];
  const api = {
    get on() { return on; }, set on(v) { on = v; store.set('raids', v); omen = 0; }, get active() { return !!plan; }, get plan() { return plan; }, get awe() { return !!watch?.tower; }, get folk() { return folk; }, balls, get bill() { return bill; }, get save() { return save; }, set wait(v) { wait = v; }, get wait() { return wait; }, get omen() { return omen; }, pounce, spit, fall, set eventT(v) { eventT = v; },
    // From the menu: it starts at once. Says no if there is nowhere to fight.
    call() { omen = 2.4; tear = .01; rift.position.set(pl.p.x - Math.sin(pl.yaw) * 44, HIGH, pl.p.z - Math.cos(pl.yaw) * 44); rift.rotation.set(.75, pl.yaw, .2); hands = 0; yaw = pl.yaw - xeno.aim.turned.yaw; pitch = pl.pitch - xeno.aim.turned.pitch; watch = { p: rift.position.clone(), t: 2.6 }; },
    // Something broke while they were here, whoever did it.
    broke(what) { if (!plan) return; what === 'tower' ? plan.broke.towers++ : plan.broke.fronts++; },
    ended(how) { if (plan) settle(how); },
    ground, goal() { return plan?.threat ? { p: plan.threat.p, name: plan.threat.name } : downed() ? { p: downed().p, name: 'HELP UP' } : null; },
    dots() { return !plan ? [] : [...folk.map(h => ({ p: h.p, col: h.hp > 0 ? '#7fe8a8' : '#ffd36a' })), ...(plan.threat ? [{ p: plan.threat.p, col: '#ff2a1a' }] : [])]; },
    // real: your time. dt: theirs. c: W, era, open (out under the sky with nothing else on)
    update(real, dt, c) {
      clock += real; eyes(real); if (tear > 0) tear = Math.min(1, tear + real * .5);
      if (bill && (bill.t -= real) <= 0) { const b = bill; bill = null; hint(b.say, 6); if (b.stars && c.era !== 1 && c.era !== null && heat().on) { due = 1.6; api.stars = b.stars; api.harm = b.harm; } } if (due > 0 && (due -= real) <= 0 && c.era !== 1 && c.era !== null) heat().wanted(api.stars, '', api.harm);
      if (!plan) { for (const h of folk) if (h.leave > 0) h.leave -= real; if (c.era === 1 || c.era === null) { omen = 0; return; } if (omen > 0) { if (!c.open) { omen = 0; tear = 0; wait = Math.max(wait, 25); return; } if ((omen -= real) <= 0 && !begin(c.W, c.era)) { tear = 0; wait = 20; hint('The tear closes again. They need open ground to land on: get closer to the street.', 4); } return; } if (!on || !c.open || c.busy) return; if ((wait -= real) <= 0) { api.call(); hint('The sky is tearing open!', 2.6); snd.shriek?.(); snd.boom?.(.7); } return; }
      if (!xeno.active) return settle('fled'); for (const a of xeno.foes) if (a.undo && a.st !== 'led') { a.undo(); a.undo = null; }
      if (zip) { zip.t += real; const u = Math.min(1, zip.t / .16); pl.p.lerpVectors(zip.from, zip.to, u); pl.v.set(0, 0, 0); if (u >= 1) { const z = zip; zip = null; z.then(); } } people(dt); flying(dt, real); if (xeno.mode === 'fight') events(real);
    },
    draw(dt, t, cam, out) {
      const u = rift.material.uniforms; u.t.value = t; const to = plan || omen > 0 ? tear : 0; u.k.value += (to - u.k.value) * Math.min(1, dt * 2); rift.visible = out && u.k.value > .01;
      for (const b of balls) { b.g.visible = b.on && out; b.mark.visible = b.on && out; if (!b.on) continue; b.g.position.copy(b.p); b.g.scale.setScalar(b.size * (soft() ? 1 : 1 + Math.sin(t * 11) * .04)); b.mark.position.copy(b.to); const s = (b.plot ? 6 : b.prey ? 1.3 : 2.6) * (1 + .6 * (1 - Math.min(1, b.t / b.long))); b.mark.scale.setScalar(s); if (b.n) { b.mark.position.addScaledVector(b.n, .3); b.mark.lookAt(tmp.copy(b.mark.position).add(b.n)); } else b.mark.quaternion.copy(cam.quaternion); b.mark.rotateZ(t * .8); }
      for (const h of folk) { if (!plan && !(h.leave > 0) || !out) { h.jet?.hide(); continue; } const q = h.jet.goal; stride(q, h.run ? h.walk : null, t); if (h.hp <= 0) { q[0] = q[3] = -.9; q[2] = q[5] = -.9; q[6] = q[8] = -1.9; q[7] = q[9] = 2.2; q[10] = -.7; q[11] = .6; } else if (h.run > 3) { q[0] = q[3] = -2.5; q[1] = .5; q[4] = -.5; q[2] = q[5] = -.7; q[11] = .12; } else if (plan) { q[0] = q[3] = -2.3; q[1] = -.2; q[4] = .2; q[2] = q[5] = -1.9; q[6] = q[8] = -.8; q[7] = q[9] = 1.4; q[10] = -.2; q[11] = .5; } else { q[3] = -2.7 + Math.sin(t * 7) * .3; q[4] = -.3; } h.jet.show(dt, scene, null); }
    },
    stop() { if (plan) { plan = null; for (const b of balls) b.on = false; } omen = tear = due = 0; bill = watch = null; for (const h of folk) { h.leave = 0; h.jet.hide(); } }
  };
  return api;
}
