// Tag in the air. You and three others: whoever is it has to touch someone else. After two minutes the one who was it for
// the shortest time wins. The others find their own way round the buildings.
import * as THREE from 'three';
import { Beams, clamp } from './core.js';
import { Jet, flyPose } from './jets.js';
import { open, outfit, STYLES } from './flyer.js';
import { aim, guess, pose as onFoot, step } from './afoot.js';
import { along, drop, replan, stood } from './route.js';
import { linger, moved, stays } from './camp.js';
// Over the city whoever is it flies a tenth faster (CHASER), or nobody would ever be caught.
// With `card` friends play (js/room.js), over the city and in the Warren.
// With `maze` it is played inside the Warren: nobody can leave, and they find their way by the net of js/alleys.js. With `foot` nobody
// flies there either: they run, climb and jump like you do (js/afoot.js).

const V = THREE.Vector3, TIME = 120, WIDE = 115, REACH = 2.6, CHASER = 1.1, NAMES = ['Juno', 'Pixel', 'Dex', 'Mika', 'Zed', 'Nova', 'Rio', 'Kit', 'Sora', 'Bex', 'Ty', 'Lux'];
const COLOURS = ['#22d8ff', '#ff4fd0', '#c9f02e'], IT = '#ff8a1a';
export function label(name, colour) { // name over the head, seen through walls
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 256; c.height = 96;
  x.font = '700 40px Saira, sans-serif'; x.textAlign = 'center'; x.lineWidth = 9; x.strokeStyle = '#04141fdd'; x.lineJoin = 'round'; x.strokeText(name, 128, 42, 240); x.fillStyle = colour; x.fillText(name, 128, 42, 240);
  x.beginPath(); x.moveTo(112, 60); x.lineTo(144, 60); x.lineTo(128, 82); x.closePath(); x.lineWidth = 6; x.stroke(); x.fill();
  const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; return m;
}
export function createTag(scene, pl, { hint, chime, tight, alleys, slip, jump }) {
  const hud = document.getElementById('race'), glow = new Beams(24), tmp = new V(), dir = new V(), hot = new THREE.Color(IT); scene.add(glow.mesh); glow.mesh.visible = false;
  const others = [0, 1, 2].map(n => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: false, transparent: true, sizeAttenuation: false })); s.scale.set(.18, .0675, 1); s.renderOrder = 9; s.layers.set(1); s.visible = false; scene.add(s); const jet = new Jet(n); return { n, jet, own: jet, seat: -1, live: false, p: null, v: new V(), want: new V(), goal: new V(), speed: 0, sign: s, it: 0, trail: [] }; });
  for (const a of others) a.p = a.jet.p;
  const you = { you: true, p: pl.p, v: pl.v, it: 0, trail: [], name: 'You' }, all = [you, ...others]; let maze = false, foot = false, net = null, field = null, fieldAt = -1, aid = null, safe = 0, trip = 0, prize = null; let on = false, clock = 0, it = you, last = null, since = 0, out = 0, fuel = 1, dry = false, bye = 0, mid = new V(), tail = [];
  let card = null, asked = 0, world = null; // card: a game with friends (js/room.js). live: one of the others is a friend, who moves their own body
  const at = i => i === card.me ? you : others.find(a => a.seat === i), no = a => a === you ? card.me : a.seat, sums = () => card.seats.map((_, i) => at(i).it);
  // A friend has gone: a computer player flies on from there.
  function manned(a) { const s = card?.seats[a.seat], on = !!s && s.slot >= 0 && !s.out; if (on === a.live) return; const p = a.p; a.live = on; a.jet.scan(false); a.jet = on ? card.who(a.seat).jet : a.own; a.p = a.jet.p; a.prey = null; if (!on && p) { a.p.copy(p); a.was ||= new V(); a.was.set(0, -99, 0); a.goal.copy(p); a.speed = 0; a.way2 = 'run'; drop(a); } }
  function rest() { card = null; for (const a of others) if (a.jet !== a.own) { a.jet.scan(false); a.jet = a.own; a.p = a.jet.p; a.live = false; } }
  let mark = null, told = 0, spoke = 0; // mark: who your arrows lead to while you are it
  // Too long in one small spot: whoever is it goes for you first, then for anybody else who does the same. In a narrow place it takes less.
  const settled = a => { if (a !== it && stays(a, tight(a.p) ? 6 : 9)) a.hot = clock + 3; return maze && a.hot > clock; };
  const quarry = a => { const s = b => b.p.distanceTo(a.p) - (settled(b) ? b === you ? 2e4 : 1e4 : 0); return all.filter(b => b !== a && !(b === last && since < (settled(b) ? 5 : 14))).sort((b, c) => s(b) - s(c))[0]; };
  // Yours: somebody standing still before anybody on the move, and not another one every moment.
  const idle = b => { if (stays(b, 3)) b.idle = clock + 2; return b.idle > clock; }; // for a moment longer, so that one small step does not turn the arrows round
  function aimed() { const s = b => b.p.distanceTo(pl.p) - (idle(b) ? 1e4 : 0) - (b === mark ? 25 : 0); return mark = others.filter(b => b !== last || since > 5).sort((b, c) => s(b) - s(c))[0]; }
  const free = (W, p) => !W.solid(p.x, p.y + .3, p.z) && !W.solid(p.x, p.y + 1, p.z) && !W.solid(p.x, p.y + 1.7, p.z);
  const hide = () => { for (const a of others) { a.own.hide(); a.sign.visible = false; } glow.mesh.visible = false; };
  function sign(a) { const c = a === it ? IT : COLOURS[a.n], key = a.name + c; if (a.key === key) return; a.key = key; a.sign.material.map?.dispose(); a.sign.material.map = label(a.name, c); a.sign.material.needsUpdate = true; }
  // Whoever is caught starts again in the middle of the playing area, so that two people cannot tag each other back and forth on one spot.
  // Not right on top of somebody: the nearest place to the middle with room round it.
  function centre(W, a) {
    const alone = (p, r) => all.every(b => b === a || b.p.distanceTo(p) > r); let best = null, s = 1e9;
    if (maze) { const P = net.points; if (heart.net !== net) { const box = new THREE.Box3(); for (const p of P) box.expandByPoint(p); box.getCenter(heart.p); heart.p.y = box.min.y + (foot ? 0 : 7); heart.net = net; } for (const p of P) { const d = p.distanceToSquared(heart.p); if (d < s && (!foot || p.stand) && free(W, p) && alone(p, 13)) { s = d; best = p; } } return best && best.clone(); }
    for (let k = 0; k < 90; k++) { const r = k ? 2 + k * .4 : 0, w = k * 2.4, q = new V(mid.x + Math.sin(w) * r, mid.y + (k % 3) * 2, mid.z + Math.cos(w) * r); if (free(W, q) && alone(q, 16) && W.ceil(q.x, q.z, q.y + 1) - q.y > 4) return q; } return null;
  }
  const heart = { net: null, p: new V() };
  function send(W, a, by, q = centre(W, a)) {
    if (!q) return; const w = Math.atan2(by.p.x - q.x, by.p.z - q.z); a.trail.length = 0; moved(a);
    if (a === you) return jump(q, w); if (a.live) return; a.p.copy(q); a.v.set(0, 0, 0); a.want.set(0, 0, 0); a.speed = 0; a.jet.face = w; a.held = 0; a.over = 0; drop(a); if (a.was) a.was.set(0, -99, 0); if (maze) { a.goal.copy(q); a.way2 = 'run'; }
  }
  // With friends the host decides, tells everybody and says where the one who was caught goes on.
  function deal(to, by, W) { const q = W && by ? centre(W, to) : null; card.send({ t: 'pass', to: no(to), by: no(by), at: q && [q.x, q.y, q.z], sum: sums(), clock }); }
  function pass(to, by, W, spot) {
    if (card && by && spot === undefined && card.host) return deal(to, by, W);
    if (by && W && spot !== false) send(W, to, by, spot); last = by; it = to; since = 0; mark = null; tail.length = 0; for (const a of all) { moved(a); a.hot = a.idle = 0; } for (const a of others) { sign(a); a.think = 0; } chime();
    hint(!by ? to === you ? 'You are it! Touch someone.' : `${to.name} is it. Get away!` : to === you ? W ? `${by.name} got you. You are it, back in the middle!` : `${by.name} got you. You are it!` : by === you ? `You got ${to.name}. Now get away!` : `${by.name} got ${to.name}.`, by && to !== you && by !== you ? 1.8 : 3);
  }
  // Tries a handful of directions and takes the best one with room to fly.
  function steer(W, a, score, far = 13) {
    let best = -1e9; const q = new V(), d = new V(), old = a.v.clone().normalize(); a.want.set(0, 0, 0);
    for (let i = 0; i < 16; i++) {
      if (i === 0 && a.aim) d.copy(a.aim).sub(a.p).normalize(); else if (i === 1) d.copy(old); else if (i === 2) d.set(0, 1, 0); else if (i === 3) d.set(0, -1, 0); else { const w = Math.random() * 6.283, e = (Math.random() - .5) * 1.1; d.set(Math.sin(w) * Math.cos(e), Math.sin(e), Math.cos(w) * Math.cos(e)); }
      if (d.lengthSq() < .5) continue; let l = far; q.copy(a.p).addScaledVector(d, l); if (!open(W, a.p, q)) { l = 5; q.copy(a.p).addScaledVector(d, l); if (!open(W, a.p, q)) continue; }
      if (q.y < W.floor(q.x, q.z, q.y + 1) + 1.2 || q.y < 1.5) continue;
      const k = score(q, d) + d.dot(old) * 3 - (l < far ? 6 : 0); if (k > best) { best = k; a.want.copy(d); }
    }
  }
  // The lowest climb with a clear line down to the other, straight above one of the two.
  function overTop(W, a, b) {
    for (let y = Math.max(a.y, b.y) + 6; y < 200; y += 14) for (const c of [new V(a.x, y, a.z), new V(b.x, y, b.z)]) if (c.distanceToSquared(a) > 4 && open(W, a, c) && open(W, c, b)) return c;
    return null;
  }
  // In the alleys: the way to the nearest of them, or to wherever whoever is it takes longest to get to.
  function lost(W, a, t) {
    const stuck = stood(a, t, since < 2.2);
    const snap = () => { const n = net.points[net.find(a.p)]; a.p.copy(foot && a !== it && a.goal.distanceTo(a.p) < 9 ? a.goal : !foot && open(W, a.p, n) ? a.p.clone().lerp(n, .5) : n); };
    const burst = (t + a.n * 2.3) % 7 < 2.2; let speed, sure = false;
    if (a === it) { const prey = a.prey = quarry(a), rush = burst || settled(prey); if (prey === you && settled(you) && since > 2 && clock > told) { told = clock + 12; hint(`Too long in one spot. ${a.name} is coming straight for you!`, 2.5); } speed = since < 2 ? 0 : foot ? rush ? 11.8 : 9.6 : rush ? 18 : 13.4; a.way = net.sweep(net.find(prey.p), a.way || undefined); sure = net.can(a.p, prey.p); if (sure) { tmp.copy(prey.p).addScaledVector(prey.v, foot ? 0 : .15); if (!stuck && a.route) drop(a); } else net.next(a.p, a.way, tmp); if (stuck && !replan(a, net, net.find(prey.p), t)) snap(); else if (a.route && a.way[a.routeEnd] > 5) drop(a); }
    else { const n = net.find(it.p); if (n !== fieldAt || !field) { field = net.sweep(n, field || undefined); fieldAt = n; } const d = field[net.find(a.p)]; speed = foot ? d > 14 ? 4 : burst && d < 7 ? 11 : 9 : d > 14 ? 6 : burst && d < 7 ? 16.5 : 12.4; net.escape(a.p, field, tmp); if (foot) sure = d > 2 && field[net.find(a.goal)] < 3; if (stuck && !replan(a, net, wayOut(a), t)) snap(); else if (a.route && field[a.routeEnd] < 3) drop(a); }
    const to = a.route && along(a, net, t, foot); if (to) { tmp.copy(to); sure = true; } // stood still too long: they keep to the best way now
    if (foot) { aim(a, tmp, t, sure || !a.speed); a.speed = speed; a.wall = net.points[net.find(a.p)].n; return; }
    a.want.subVectors(tmp, a.p); const l = a.want.length() || 1; a.want.multiplyScalar(Math.min(speed, l * 6) / l);
  }
  // Where to run to for somebody who has stood still too long. If the best place is right here, or they are cornered: a place to stand not far off, without running into whoever is it.
  function wayOut(a) {
    const s = net.find(a.p), n = net.escape(a.p, field, dir, 10), no = new Set([fieldAt]); if (n !== s && net.way(a.p, n)?.length > 3) return n; let best = n, far = 1e9;
    for (let k = 0; k < 60; k++) { const m = net.any(), d = net.points[m].distanceTo(a.p); if (field[m] > 5 && d > 9 && d < far && (!foot || net.points[m].stand) && net.way(a.p, m, no)) { far = d; best = m; } } (a.shun ||= new Set()).add(fieldAt); return best;
  }
  function think(W, a, t) {
    if (maze) return lost(W, a, t);
    // Hung up on a corner: a short hop in any open direction.
    if (a.p.distanceToSquared(a.was) > 2) { a.was.copy(a.p); a.held = t; }
    if (t - a.held > .9 && since > 2) { a.held = t; for (let k = 0; k < 30; k++) { dir.set(Math.random() - .5, Math.random() - .3, Math.random() - .5).normalize(); tmp.copy(a.p).addScaledVector(dir, 3); if (free(W, tmp) && free(W, tmp.addScaledVector(dir, -1.5))) { a.want.copy(dir).multiplyScalar(14); a.v.copy(a.want); a.think = .55; return; } } }
    // It wanders up and down on one spot because a building is in the way: out by the longest open line, best of all upwards, and on from there.
    if (t < (a.outT || 0)) { a.want.copy(a.outD).multiplyScalar(since < 1.5 ? 0 : 24); if (open(W, a.p, tmp.copy(a.p).addScaledVector(a.outD, 3))) return; a.outT = 0; }
    if (!a.post) { a.post = a.p.clone(); a.postT = t; } if (a.p.distanceToSquared(a.post) > 80) { a.post.copy(a.p); a.postT = t; }
    if (a === it && since > 3 && t - a.postT > 2.2) {
      a.post.copy(a.p); a.postT = t; let best = 0; for (let k = 0; k < 26; k++) { if (k < 5) dir.set(k % 2 * .3, 1, k > 2 ? .3 : 0); else dir.set(Math.sin(k * 2.4), k % 3 * .45, Math.cos(k * 2.4)); dir.normalize(); let l = 0; while (l < 45 && open(W, a.p, tmp.copy(a.p).addScaledVector(dir, l + 5))) l += 5; const v = l * (1 + .9 * dir.y); if (v > best) { best = v; (a.outD ||= new V()).copy(dir); a.outL = l; } }
      if (best > 8) { a.outT = t + Math.min(1.7, a.outL / 24); a.want.copy(a.outD).multiplyScalar(24); return; }
    }
    const slow = tight(a.p) ? .55 : 1, burst = (t + a.n * 2.3) % 7 < 3; let speed; a.aim = null;
    if (a === it) {
      const first = Math.min(...all.map(b => b.it)), worth = b => b.p.distanceTo(a.p) + Math.min(40, (b.it - first) * 1.2) - (b === you ? 22 : 0); // rather somebody who is winning, and you before the others
      const [prey] = all.filter(b => b !== a && b !== (since < 9 ? last : null)).sort((b, c) => worth(b) - worth(c)), d = prey.p.distanceTo(a.p);
      const ahead = prey.p.clone().addScaledVector(prey.v, Math.min(.8, d / 36)); speed = (burst ? 34 : 26) * (1 + clamp((since - 12) / 30, 0, .4)); // the longer nobody is caught, the faster
      a.aim = open(W, a.p, ahead) ? ahead : open(W, a.p, prey.p) ? prey.p.clone() : null;
      if (a.aim) { a.over = 0; a.want.subVectors(a.aim, a.p).normalize(); } // straight at them
      else {
        a.aim = prey.trail.find(q => q.distanceToSquared(a.p) > 4 && open(W, a.p, q)) || null; // the way they went
        if (!a.aim) a.aim = overTop(W, a.p, prey.p); // or up and over whatever is between them
        if (a.aim) a.want.subVectors(a.aim, a.p).normalize(); else { a.over = Math.min(6, a.over + .15); const top = Math.max(mid.y, prey.p.y) + 40; steer(W, a, (q, dd) => -q.distanceTo(prey.p) + (q.y < top ? dd.y * a.over * 8 : 0)); }
      }
      if (since < 1.5) speed = 0; // counts first
    } else {
      const d = a.p.distanceTo(it.p); speed = d > 75 ? 12 : burst && d < 40 ? 31 : 22.5;
      steer(W, a, (q, dd) => Math.min(q.distanceTo(it.p), 80) * .8 + Math.random() * 5 - Math.max(0, q.distanceTo(mid) - WIDE * .75) * 1.6 - Math.max(0, q.y - mid.y - 45) * .8 - Math.max(0, 8 - q.y) * .8);
    }
    a.want.multiplyScalar(speed * slow * (a === it ? CHASER : 1));
  }
  function fly(W, a, dt) {
    if (maze) alleys.keep(a.p, a.v); if (foot) return step(a, W, dt, q => free(W, q));
    a.v.lerp(a.want, 1 - Math.exp(-dt * 3.2)); tmp.copy(a.p).addScaledVector(a.v, dt);
    if (free(W, tmp)) a.p.copy(tmp);
    else { let moved = false; for (const k of ['x', 'y', 'z']) { tmp.copy(a.p); tmp[k] += a.v[k] * dt; if (free(W, tmp)) { a.p[k] = tmp[k]; moved = true; } else a.v[k] = 0; } a.think = moved ? Math.min(a.think, .05) : 0; }
    const low = W.floor(a.p.x, a.p.z, a.p.y + .4) + .3; if (a.p.y < low) { a.p.y = low; if (a.v.y < 0) a.v.y = 0; }
  }
  // Who is winning just now: whoever has been it for the shortest time comes first. One row under the clock.
  const board = document.getElementById('standing'); let boardT = 0, shown = '';
  function standing(dt) {
    if ((boardT -= dt) > 0) return; boardT = .25; const l = [...all].sort((a, b) => a.it - b.it), key = l.map(a => a.name + Math.floor(a.it) + (a === it)).join(); board.hidden = false; if (key === shown) return; shown = key;
    board.replaceChildren(...l.map((a, i) => { const d = document.createElement('li'), n = document.createElement('b'), w = document.createElement('span'), s = document.createElement('i'); n.textContent = ordinal(l.findIndex(b => Math.floor(b.it) === Math.floor(a.it)) + 1); w.textContent = a.name; s.textContent = a === it ? `IT ${Math.floor(a.it)} s` : `${Math.floor(a.it)} s`; d.style.setProperty('--c', a === you ? '#ffffff' : COLOURS[a.n]); if (a === it) d.className = 'it'; if (a === you) d.setAttribute('aria-current', 'true'); d.append(n, w, s); return d; }));
  }
  const unboard = () => { board.hidden = true; shown = ''; boardT = 0; };
  const secs = v => `${Math.floor(v / 60)}:${String(Math.floor(v % 60)).padStart(2, '0')}`, ordinal = n => ['1st', '2nd', '3rd', '4th'][n - 1];
  return {
    get active() { return on; }, get maze() { return on && maze; }, get foot() { return on && foot; }, get waiting() { return on && clock < 0; }, get it() { return it; }, get hunter() { return on && clock > 0 && it !== you && since > 2 && !(last === you && since < 5) ? it : null; }, get card() { return on ? card : null; }, get fuel() { return fuel; }, get clock() { return clock; }, others, you, mid,
    // Your best way if you stand still too long (js/route.js).
    help() {
      if (!on || !maze || clock < 0) return null; if (it === you) { const b = aimed(), rests = idle(b); return { net, key: rests ? 'idle' : 'catch', live: true, now: rests, name: 'THIS WAY', say: rests ? clock < spoke ? '' : (spoke = clock + 20, `${b.name} is standing still. Follow the arrows.`) : `The arrows show the best way to ${b.name}.`, pick: () => net.find(b.p) }; }
      const away = () => aid = net.sweep(net.find(it.p), aid || undefined); return { net, key: 'flee', name: 'GET AWAY', say: 'The arrows show the best way out of here.', pick: () => { const n = net.escape(pl.p, away(), dir, 12); return n === net.find(pl.p) ? -1 : n; }, ok: n => away()[n] > 4, shun: { has: n => aid[n] < 4 } };
    },
    get mark() { return on && maze && it === you ? aimed() : null; },
    // The way they take to you while you stay in one spot too long.
    trail() { return on && maze && clock > 0 && it !== you && since > 2 && it.prey === you && settled(you) ? { net, key: 'trail', live: true, now: true, from: it.p, pick: () => net.find(pl.p) } : null; },
    dots: () => on ? others.map(a => ({ p: a.p, col: a === it ? IT : COLOURS[a.n] })) : [],
    stop() { if (!on) return; on = false; hud.hidden = true; unboard(); bye = 0; hide(); rest(); if (maze) alleys.show(false); },
    // Shift gives a burst that runs dry, so nobody can simply outrun the rest.
    speed(run, dt, slow) { if (foot) return 11; const go = run && !dry; fuel = clamp(fuel + (go ? -dt / (maze ? 3.2 : 2.9) : dt / (maze ? 5 : 5.6)), 0, 1); if (fuel <= 0) dry = true; else if (fuel > .35) dry = false; return (go ? 36 : 23) * (slow ? .55 : 1) * (it === you && !maze ? CHASER : 1); },
    // friend: whoever asked you, already here.
    // Word from the host about a game with friends, and a friend who says they touched somebody.
    hear(m) {
      if (!on || !card) return; const nums = v => Array.isArray(v) && v.length === 4 && v.every(Number.isFinite); if (nums(m.sum)) m.sum.forEach((v, i) => { at(i).it = v; }); if (Number.isFinite(m.clock) && Math.abs(m.clock - clock) > .4) clock = m.clock;
      if (m.t === 'pass') { const to = at(m.to), by = at(m.by); if (to && by) pass(to, by, world, Array.isArray(m.at) && m.at.length === 3 && m.at.every(Number.isFinite) ? new V(...m.at) : false); } else if (m.t === 'sum' && at(m.it) && at(m.it) !== it && since > 2) { it = at(m.it); since = 0; for (const a of others) sign(a); } else if (m.t === 'time') clock = 1e6;
    },
    claim(from, to) { if (!on || !card?.host || clock < 0 || !at(from) || !at(to) || since < 1.5) return; if (from === to) { if (at(from) !== it) deal(at(from), it, world); } else if (at(from) === it && (at(to) !== last || since > 4.5) && at(to).p.distanceTo(it.p) < 14) deal(at(to), it, world); },
    sum() { if (on && card?.host) card.send({ t: 'sum', sum: sums(), clock, it: no(it) }); },
    // Where everybody begins when friends play: round p, each with a clear line to it.
    spots(W, p) { return [0, 1, 2, 3].map(i => { if (!i) return [p.x, p.y, p.z]; for (const d of [15, 10, 6, 3]) for (let k = 0; k < 12; k++) { const w = i * 2.1 + k * 2.4, q = new V(p.x + Math.sin(w) * d, p.y + (i - 2) * 1.5, p.z + Math.cos(w) * d); if (q.y > 1 && free(W, q) && open(W, p, q)) return [q.x, q.y, q.z]; } return [p.x, p.y, p.z]; }); },
    // The same in the Warren: p, and three places a little way off in the net n.
    nooks(W, n, p, walk) { const d = n.sweep(n.find(p)), out = [p.clone()]; for (const gap of [5, 3, 0]) for (let k = 0; k < 500 && out.length < 4; k++) { const m = n.any(), q = n.points[m]; if (d[m] > 2 && d[m] < 8 && (!walk || q.stand) && free(W, q) && out.every(o => o.distanceTo(q) >= gap)) out.push(q.clone()); } while (out.length < 4) out.push(p.clone()); return out.map(q => [q.x, q.y, q.z]); },
    launch(W, friend, inside, friends) { // inside: { pay, foot } for the game in the Warren
      rest(); card = friends || null; world = W; asked = 0; if (card) pl.p.set(...card.at[card.me]); maze = !!inside; foot = !!inside?.foot; prize = inside?.pay; field = aid = null; fieldAt = -1; if (maze) { alleys.ready(W); net = foot ? alleys.foot : alleys; } on = true; clock = -3; mark = null; told = spoke = 0; for (const a of all) { moved(a); a.hot = a.idle = 0; a.prey = null; } bye = safe = trip = 0; out = 0; fuel = 1; dry = false; last = null; tail.length = 0; card ? mid.set(...card.mid) : mid.copy(pl.p); hud.hidden = false; const names = [...NAMES].sort(() => Math.random() - .5), kinds = Object.keys(STYLES).sort(() => Math.random() - .5);
      you.it = 0; you.trail.length = 0;
      others.forEach((a, i) => {
        a.name = names[i]; a.it = 0; a.jet.scan(false); if (card) { a.seat = [0, 1, 2, 3].filter(k => k !== card.me)[i]; a.name = card.seats[a.seat].name; manned(a); } a.trail.length = 0; a.v.set(0, 0, 0); a.want.set(0, 0, 0); a.think = i * .05; a.over = 0; a.post = null; a.postT = a.outT = 0; a.held = 0; drop(a); a.was = new V(0, -99, 0);
        if (card) { if (!a.live) { a.jet.wear(outfit(kinds[i])); a.p.set(...card.at[a.seat]); } } else if (i === 0 && friend) { a.jet.wear(friend.look); a.p.copy(friend.p); } else {
          a.jet.wear(outfit(kinds[i])); a.p.copy(pl.p); let found = false;
          for (const d of [17, 11, 6, 3]) for (let k = 0; k < 12 && !found; k++) { const w = pl.yaw + Math.PI + (i - 1) * .7 + k * 2.4, q = tmp.set(pl.p.x + Math.sin(w) * d, pl.p.y + (Math.random() - .3) * d * .3, pl.p.z + Math.cos(w) * d); if (q.y > 1 && open(W, pl.p, q)) { a.p.copy(q); found = true; } }
        }
        if (maze && card) { a.was.copy(a.p); a.goal.copy(a.p); a.speed = 0; a.way2 = 'run'; } // the host has chosen the places
        else if (maze) { const d = net.sweep(net.find(pl.p)), P = net.points; let n = net.any(); for (let k = 0; k < 400; k++) { const m = net.any(); if (d[m] > 3 && d[m] < 9 && (!foot || P[m].stand) && all.every(b => b === a || b.p.distanceTo(P[m]) > 3)) { n = m; break; } } a.p.copy(P[n]); a.was.copy(a.p); a.goal.copy(a.p); a.speed = 0; a.way2 = 'run'; }
        a.jet.face = Math.atan2(pl.p.x - a.p.x, pl.p.z - a.p.z);
      });
      it = card ? at(card.it) : all[Math.random() * 4 | 0]; for (const a of others) sign(a);
    },
    // Returns 'end' when the time is up. indoors: hiding in a club does not count.
    update(dt, t, W, indoors) {
      const start = clock < 0; clock += dt; if (clock < 0) { hud.textContent = `TAG  /  ${Math.ceil(-clock)}`; return; } if (start) pass(it, null);
      standing(dt); since += dt; it.it += dt; if (maze) for (const a of all) linger(a, dt);
      for (const a of all) if (!a.trail.length || a.trail[0].distanceToSquared(a.p) > 9) { a.trail.unshift(a.p.clone()); if (a.trail.length > 24) a.trail.pop(); }
      if (card) for (const a of others) manned(a); asked -= dt;
      for (const a of others) { if (a.live) { a.v.copy(card.who(a.seat).v); continue; } if (card && !card.host) { const c = card.cpu[a.seat]; if (c) { const k = Math.min(.3, performance.now() / 1000 - c.at); a.v.set(...c.v); tmp.set(...c.q).addScaledVector(a.v, k); if (tmp.distanceTo(a.p) > 14) a.p.copy(tmp); else a.p.addScaledVector(a.v, dt).lerp(tmp, 1 - Math.exp(-dt * 10)); if (foot) guess(a, W, dt, net.points[net.find(a.p)].n); } continue; } if ((a.think -= dt) <= 0) { a.think = (maze ? .14 : .1) + Math.random() * .05; think(W, a, t); } if (a === it && trip > 0) { trip -= dt; a.speed = 0; a.want.set(0, 0, 0); } fly(W, a, dt); }
      safe -= dt; if (since > 2) for (const a of all) if (a !== it && !(a === last && since < 5) && a.p.distanceTo(it.p) < (it === you ? REACH + .6 : REACH)) { if (card) { if (it === you && !card.host) { if (asked <= 0) { asked = .5; card.send({ t: 'tag', to: a.seat }); } } else if (card.host && !it.live) { deal(a, it, W); break; } continue; } if (a === you && (safe > 0 || slip?.(it.p))) { if (safe <= 0) { safe = 1.6; trip = 1.1; } continue; } pass(a, it, W); break; }
      const away = indoors || !maze && pl.p.distanceTo(mid) > WIDE + 35; out = away ? out + dt : 0;
      if (away && it !== you) { if (out - dt === 0) hint(indoors ? 'No hiding indoors! Come back out.' : 'Too far out! Come back or you are it.', 3); if (out > 6) { if (card) { out = 0; return card.host ? deal(you, it, W) : card.send({ t: 'tag', to: card.me }); } pass(you, it, indoors ? null : W); hint('You left the game area. You are it!', 3); out = 0; } }
      if (card && clock >= TIME && clock < 1e5) { if (card.host) return card.send({ t: 'time', sum: sums() }); if (clock < TIME + 3) return; }
      if (clock >= TIME) {
        const rank = [...all].sort((a, b) => a.it - b.it), n = rank.indexOf(you) + 1, won = maze ? [50, 25, 10, 0][n - 1] : 0; if (won) prize?.(won); if (maze) alleys.show(false); hint(n === 1 ? `Time! You win. It for only ${Math.round(you.it)} s.${won ? ` +${won} credits.` : ''}` : `Time! You came ${ordinal(n)}. ${rank[0].name} wins with ${Math.round(rank[0].it)} s, you had ${Math.round(you.it)} s.${won ? ` +${won} credits.` : ''}`, 7);
        on = false; hud.hidden = true; unboard(); bye = card ? 0 : 4; if (card) { hide(); rest(); } return 'end';
      }
      const bar = Math.round(fuel * 5); hud.textContent = `${it === you ? 'YOU ARE IT' : it.name + ' is it'}  \u00b7  ${secs(Math.max(0, TIME - clock))}${foot ? '  \u00b7  on foot' : `  \u00b7  boost ${'\u25ae'.repeat(bar)}${'\u25af'.repeat(5 - bar)}`}`;
    },
    // Bodies, names and the glow round whoever is it. Also waves them off afterwards.
    draw(dt, t, clubs, eyes) { // eyes: you look through the visor, which sees them through walls
      if (!on && bye <= 0) return; if (!on && (bye -= dt) <= 0) return hide(); if (maze && on) alleys.show(true, pl.p);
      for (const a of others) {
        const { jet } = a; if (a.live) { const s = card.who(a.seat)?.seen; jet.scan(eyes && s, a === it ? hot : (a.tint ||= new THREE.Color(COLOURS[a.n]))); a.sign.visible = !!s; a.sign.position.set(a.p.x, a.p.y + 2.5, a.p.z); continue; } if (!on) { a.v.set(0, bye < 2.4 ? 16 : 0, 0); a.p.addScaledVector(a.v, dt); }
        const sp = a.v.length(), flat = Math.hypot(a.v.x, a.v.z), runs = foot && on, way = runs ? onFoot(a, jet.goal, t + a.n) : null, look = way !== null ? way : flat > 2 ? Math.atan2(a.v.x, a.v.z) : Math.atan2(pl.p.x - a.p.x, pl.p.z - a.p.z), turn = Math.atan2(Math.sin(look - jet.face), Math.cos(look - jet.face)); jet.face += turn * Math.min(1, dt * 7);
        jet.tilt += ((runs ? 0 : clamp(flat / 24, 0, 1) * 1.2) - jet.tilt) * Math.min(1, dt * 4); if (!runs) flyPose(jet.goal, sp, t + a.n); if (runs && (a.way2 !== 'run' || clock >= 0 && a !== it)) { /* hands full */ } else if (a === it && sp > 6 && on) { jet.goal[0] = -2.9; jet.goal[3] = -2.9; } else if (!on || clock < 0) { jet.goal[3] = -2.75; jet.goal[4] = -.35 + Math.sin(t * 8 + a.n) * .3; }
        jet.show(dt, scene, clubs.find(c => c.inside(a.p))?.env || null, 0, clamp(-turn, -.6, .6)); jet.scan(eyes && on, a === it ? hot : (a.tint ||= new THREE.Color(COLOURS[a.n]))); a.sign.visible = on; a.sign.position.set(a.p.x, a.p.y + 2.5, a.p.z);
      }
      glow.mesh.visible = on && clock >= 0; if (!glow.mesh.visible) return;
      const p = it.p, N = 10; if (!tail.length || tail[0].distanceTo(p) > 1.2) { tail.unshift(p.clone()); if (tail.length > 24 - N) tail.pop(); }
      for (let i = 0; i < N; i++) { const a = i / N * 6.283 + t * 1.6; tmp.set(p.x + Math.sin(a) * .8, p.y + .15, p.z + Math.cos(a) * .8); glow.set(i, tmp, dir.set(Math.cos(a), 0, -Math.sin(a)), .72, .06, .06, hot, 1); }
      for (let i = N; i < 24; i++) { const a = tail[i - N], b = tail[i - N + 1]; if (!a || !b) { glow.set(i, p, dir.set(0, 1, 0), 0, 0, 0, hot, 0); continue; } dir.subVectors(b, a); const l = dir.length() || 1; dir.divideScalar(l); tmp.copy(a).y += 1; const k = 1 - (i - N) / (24 - N); glow.set(i, tmp, dir, l * 1.45, .4 * k, .4 * k, hot, .9 * k); }
      glow.done();
    }
  };
}
