// The fight of a friend, as you see it. Whoever fights alone sends where each of their enemies is, how it stands and how much health it has left, ten times a second.
// Monster hits go to the owner. Independent Pit fights stay isolated. Somebody who arrives in the middle of it sees them too.
import * as THREE from 'three';
import { dismissed, isBeast, summon } from './beasts.js';
import { JOINTS, clamp } from './core.js';
import { decent, figure, wornBy } from './people.js';
import { isRobot } from './robots.js';

const V = THREE.Vector3, HEAD = 5, ROW = 36, MAN = JOINTS, BEAST = 5, PACK = 560, MOST = 20, LOOKS = 24, STALE = .7, NONE = 255;
const ST = ['drop', 'chase', 'wind', 'strike', 'hurt', 'fly', 'down', 'dead'], MOVES = ['', 'beam', 'charge', 'cut', 'grab', 'hit', 'mach', 'nova', 'ram', 'rise', 'rush', 'shoot', 'slam', 'swipe', 'throw', 'toss'];
const s16 = (v, k) => clamp(Math.round(v * k) || 0, -32767, 32767), turn = a => Math.atan2(Math.sin(a), Math.cos(a)), newer = (a, b) => b < 0 || (a - b & 65535) < 32768 && a !== b;

// g: { scene, below() the scene down there, xeno(), heat(), people, say(m) to everybody else, light(p, below), colour(slot), now() }
export function createWatch(g) {
  /* ---------- what you send ---------- */
  const ids = new WeakMap(), table = new Map(), told = new Set(); let next = 0, seq = 0; // table: which number each set of clothes has. told: which of them the others know
  const idOf = a => { let i = ids.get(a); if (i === undefined) ids.set(a, i = next = next + 1 & 65535); return i; };
  function lookOf(jet) { const s = wornBy(jet.mesh.geometry); if (!s) return NONE; if (!table.has(s)) { if (table.size >= LOOKS) { table.clear(); told.clear(); } table.set(s, table.size); } const i = table.get(s); if (!told.has(i)) { told.add(i); g.say({ t: 'wear', i, look: JSON.parse(s) }); } return i; }
  function mine() {
    const l = [], X = g.xeno(), names = X ? Object.keys(X.kinds) : [], add = (kind, body, hp, h, mate, a) => { const k = names.indexOf(kind), p = body.position; if (k >= 0 && Number.isFinite(p.x + p.y + p.z + body.rotation.x + body.rotation.y + body.rotation.z)) l.push({ a, k, body, hp, h, mate }); };
    if (X?.active) { for (const a of X.foes) if (!a.far && !a.pal && (a.jet || a.beast)) add(a.kind, a.jet ? a.jet.group : a.g, a.hp / a.d.hp, a.h * a.d.size, !!a.mate, a); for (const a of X.allies) if (a.jet) add('man', a.jet.group, 1, 1.85, true, a); }
    for (const u of g.heat()?.officers || []) add('man', u.jet.group, 1, 1.85, true, u); return l.slice(0, MOST);
  }
  // Pieces small enough for one message each.
  function pack(slot) {
    const l = mine(), out = []; seq = seq + 1 & 65535; for (let n = 0; n < l.length;) {
      let size = HEAD, end = n; for (; end < l.length; end++) { const s = ROW + (l[end].a.jet ? MAN : BEAST); if (size + s > PACK) break; size += s; } const b = new DataView(new ArrayBuffer(size)); b.setUint8(0, 4); b.setUint8(1, slot); b.setUint16(2, seq); b.setUint8(4, end - n); let o = HEAD;
      for (; n < end; n++) {
        const { a, k, body, hp, h, mate } = l[n], p = body.position, r = body.rotation, v = a.v, s = body.scale; b.setUint16(o, idOf(a)); b.setUint8(o + 2, k); b.setUint8(o + 3, a.jet ? lookOf(a.jet) : NONE); b.setUint8(o + 4, (a.jet ? 1 : 0) | (mate ? 2 : 0) | (a.air ? 4 : 0) | (a.rip ? 8 : 0) | (a.big ? 16 : 0) | (g.xeno().kind === 'pit' ? 128 : 0) | ({ wild: 1, xeno: 2 }[a.beast?.coat] || 0) << 5); b.setUint8(o + 5, clamp(Math.ceil(hp * 100), 0, 100));
        b.setFloat32(o + 6, p.x); b.setFloat32(o + 10, p.y - (a.jet ? .95 : 0)); b.setFloat32(o + 14, p.z); [r.x, r.y, r.z].forEach((w, i) => b.setInt16(o + 18 + i * 2, s16(turn(w), 10000))); [v.x, v.y, v.z].forEach((w, i) => b.setInt16(o + 24 + i * 2, s16(w, 100))); b.setInt16(o + 30, s16(s.x, 1000)); b.setInt16(o + 32, s16(s.y, 1000)); b.setInt16(o + 34, s16(h, 1000)); o += ROW;
        if (a.jet) { for (let i = 0; i < MAN; i++) b.setInt8(o + i, clamp(Math.round(a.jet.pose[i] * 36) || 0, -127, 127)); o += MAN; }
        else { const st = a.st === 'dead' && a.fall?.stand ? 'hurt' : a.st; b.setUint8(o, Math.max(1, ST.indexOf(st)) * (st === 'drop' ? 0 : 1)); b.setUint8(o + 1, Math.max(0, MOVES.indexOf(a.move))); b.setUint8(o + 2, clamp(Math.round(a.t * 50) || 0, 0, 255)); b.setUint8(o + 3, clamp(Math.round(a.stay * 50) || 0, 0, 255)); b.setUint8(o + 4, clamp(Math.round((a.sag || 0) * 100) || 0, 0, 255)); o += BEAST; }
      } out.push(b.buffer);
    } return out;
  }

  /* ---------- what you get ---------- */
  const all = new Map(), worn = new Map(), plane = new THREE.PlaneGeometry(1, 1), flat = c => new THREE.MeshBasicMaterial({ color: c, depthTest: false, transparent: true }), dark = flat('#1a0d10'), inks = new Map(), tmp = new V();
  function hear(slot, m) { // clothes: number i, from whoever wears the slot
    const i = m.i | 0; if (i < 0 || i >= LOOKS) return; const key = slot * 100 + i, old = worn.get(key), text = JSON.stringify(m.look || {}); if (text.length > 4000 || old?.text === text) return; if (old) { for (const q of all.values()) if (q.slot === slot && q.look === i) bare(q); old.geo?.dispose(); } worn.set(key, { text, geo: null });
  }
  function unpack(slot, b) {
    const X = g.xeno(), kinds = X ? Object.keys(X.kinds) : [], n = b.getUint8(4), at = b.getUint16(2); let o = HEAD; for (let j = 0; j < n && j < MOST; j++) {
      if (o + ROW > b.byteLength) return; const id = b.getUint16(o), kind = kinds[b.getUint8(o + 2)], look = b.getUint8(o + 3), f = b.getUint8(o + 4), man = !!(f & 1), q0 = o; o += ROW + (man ? MAN : BEAST); if (o > b.byteLength || !kind || !man && !isBeast(kind) && !isRobot(kind)) return;
      const p = [6, 10, 14].map(k => b.getFloat32(q0 + k)); if (!p.every(v => Number.isFinite(v) && Math.abs(v) < 20000)) return; const key = slot * 65536 + id; let q = all.get(key); if (q && (q.kind !== kind || q.look !== look || q.man !== man)) { bare(q); all.delete(key); q = null; }
      if (!q) { if (all.size > 80) return; all.set(key, q = { slot, id, kind, look, man, to: new V(), v: new V(), rot: [0, 0, 0], seq: -1, shown: false, body: null, joints: new Float32Array(JOINTS), a: { kind, v: new V(), p: new V(), face: 0, st: 'chase', t: 0, stay: 1, move: '', pick: id % 60 / 10, from: 1, fired: 0, hp: 1, mark: null } }); } if (!newer(at, q.seq)) continue;
      q.seq = at; q.at = g.now(); q.to.set(...p); q.rot = [18, 20, 22].map(k => b.getInt16(q0 + k) / 10000); q.v.set(b.getInt16(q0 + 24) / 100, b.getInt16(q0 + 26) / 100, b.getInt16(q0 + 28) / 100); q.sx = clamp(b.getInt16(q0 + 30) / 1000, .02, 6); q.sy = clamp(b.getInt16(q0 + 32) / 1000, .02, 6); q.h = clamp(b.getInt16(q0 + 34) / 1000, .2, 14); q.hp = b.getUint8(q0 + 5) / 100; q.mate = !!(f & 2); q.pit = !!(f & 128); q.coat = ['law', 'wild', 'xeno'][f >> 5 & 3] || 'law';
      const d = q0 + ROW, a = q.a; if (man) for (let i = 0; i < MAN; i++) q.joints[i] = b.getInt8(d + i) / 36; else { a.st = ST[b.getUint8(d)] || 'chase'; a.move = MOVES[b.getUint8(d + 1)] || ''; a.t = b.getUint8(d + 2) / 50; a.stay = Math.max(.02, b.getUint8(d + 3) / 50); a.sag = b.getUint8(d + 4) / 100; a.air = !!(f & 4); a.rip = f & 8 ? {} : null; a.big = !!(f & 16); a.hp = q.hp; }
    }
  }
  const clothes = q => { if (q.look === NONE) return null; const w = worn.get(q.slot * 100 + q.look); if (!w) return undefined; try { return w.geo ||= figure(decent(JSON.parse(w.text))); } catch { return undefined; } };
  function make(q) { // true if it took a body
    const X = g.xeno(), ink = g.colour(q.slot); if (q.man) { const c = clothes(q); if (c === undefined) return false; const j = X.limb0(q.kind, c); j.scan(false); j.glow(false); q.body = { jet: j, g: j.group }; } else { const beast = summon(q.kind, q.coat), o = new THREE.Group(); o.rotation.order = 'YXZ'; o.add(beast.mesh); q.body = { beast, g: o }; }
    if (!inks.has(ink)) inks.set(ink, flat(ink)); const bar = q.body.bar = new THREE.Group(), back = new THREE.Mesh(plane, dark), fill = q.body.fill = new THREE.Mesh(plane, inks.get(ink)); back.scale.set(1.24, .13, 1); back.renderOrder = 8; fill.renderOrder = 9; bar.add(back, fill); q.shown = false; return true;
  }
  function bare(q) { const b = q.body; if (!b) return; q.body = null; q.shown = false; b.bar.removeFromParent(); if (b.jet) { b.jet.group.removeFromParent(); g.xeno().limbs(b.jet); } else { dismissed(b.beast); b.g.removeFromParent(); } }
  function clear(slot) { for (const [k, q] of all) if (slot === undefined || q.slot === slot) { bare(q); all.delete(k); } for (const [k, w] of worn) if (slot === undefined || (k / 100 | 0) === slot) { w.geo?.dispose(); worn.delete(k); } }
  // sees(slot): whether that friend is where you are and fights without you.
  function draw(dt, cam, sees) {
    let made = false; for (const [key, q] of all) {
      const age = g.now() - q.at, f = g.people.get(q.slot); if (!f || age > STALE) { bare(q); all.delete(key); continue; } if (!sees(f) || q.to.distanceTo(cam.position) > 320) { bare(q); continue; } if (!q.body) { if (made || !make(q)) continue; made = true; }
      const b = q.body, below = f.place === 1, home = below ? g.below() : g.scene, a = q.a, to = tmp.copy(q.to).addScaledVector(q.v, Math.min(age, .2)), k = 1 - Math.exp(-dt * 13), o = b.g; if (!home) continue;
      if (!q.shown || to.distanceTo(a.p) > 9) { a.p.copy(to); q.now = [...q.rot]; if (b.jet) b.jet.pose.set(q.joints); q.shown = true; } else { a.p.lerp(to, k); q.now = q.now.map((w, i) => w + turn(q.rot[i] - w) * k); } a.v.copy(q.v); a.face = q.now[1];
      if (b.jet) { const j = b.jet; j.p.copy(a.p); j.goal.set(q.joints); j.face = q.now[1]; j.tilt = q.now[0]; o.scale.set(q.sx, q.sy, q.sx); j.show(dt, home, g.light(a.p, below), 0, q.now[2]); g.xeno().held(j); } else { if (o.parent !== home) home.add(o); o.position.copy(a.p); o.rotation.set(...q.now); o.scale.set(q.sx, q.sy, q.sx); a.t += dt; b.beast.play(a, dt, q.sx); }
      const far = cam.position.distanceTo(a.p); o.visible = far > .6; b.bar.visible = q.hp > 0 && !q.mate && far < 60; if (b.bar.visible) { if (b.bar.parent !== home) home.add(b.bar); b.bar.position.set(a.p.x, a.p.y + q.h + .5, a.p.z); b.bar.quaternion.copy(cam.quaternion); b.bar.scale.setScalar(.85); b.fill.scale.set(1.18 * q.hp, .07, 1); b.fill.position.x = -.59 * (1 - q.hp); }
    }
  }
  const targetable = q => q.shown && !q.pit && !q.mate && !q.man && q.hp > 0 &&
    q.a.st !== 'dead' && q.a.st !== 'drop' && g.now() - q.at < STALE && g.pl.p.distanceTo(q.to) < 85;
  const nearby = () => [...all.values()].some(targetable);
  function receive(m) {
    const X = g.xeno(), f = g.people.get(m.slot);
    if (!f?.seen || X?.mode !== 'fight' || X.kind === 'pit' || !Number.isFinite(m.damage) || m.damage <= 0) return;
    const a = X.foes.find(a => !a.far && !a.mate && !a.pal && a.beast && ids.get(a) === m.id);
    if (!a || !X.live(a) || a.hp <= 0 || f.p.distanceTo(a.p) > 95) return;
    const way = ['up', 'down', 'away'].includes(m.way) ? m.way : '';
    X.taken(a, Math.min(m.damage, 600), f.p, way, 1);
  }
  function syncTargets() {
    const X = g.xeno();
    if (!X?.active) return;
    const targets = [];
    if (X.acceptsHelp) for (const q of all.values()) {
      if (!targetable(q)) continue;
      const d = X.kinds[q.kind];
      if (!q.target) {
        const assist = (a, damage, from, way, force, you) => {
          if (!you || !targetable(q)) return false;
          g.say({ t: 'assist', owner: q.slot, id: q.id, damage, way });
          return true;
        };
        q.target = { kind: q.kind, d, r: d.r, far: true, assist, g: new THREE.Group(),
          bar: new THREE.Group(), p: new V(), v: new V(), pop: 0, pick: 0, spin: 0, move: '' };
      }
      const a = q.target;
      a.p.copy(q.a.p); a.v.copy(q.a.v);
      a.hp = q.hp * d.hp; a.h = q.h; a.big = q.a.big; a.air = q.a.air;
      a.face = q.a.face; a.t = q.a.t; a.st = 'chase'; a.gone = false;
      targets.push(a);
    }
    X.syncHelp(targets);
  }
  return { pack, unpack, hear, draw, clear, receive, nearby, syncTargets, greet() { told.clear(); }, get all() { return all; }, count: slot => { let n = 0; for (const q of all.values()) if (q.slot === slot && q.hp > 0 && !q.mate) n++; return n; } };
}
