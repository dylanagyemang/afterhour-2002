// Where your friends are: a name with the distance over whoever is far off, an arrow at the edge of the picture for whoever is out of view, and a line above the small map for
// whoever is in another year. In the siege the open rifts are marked in the same way. In a fight together it also shows who is down, how long you still have to stand beside them, and, if it is you, who is coming.
import * as THREE from 'three';
import { clamp } from './core.js';

const V = THREE.Vector3, CLOSE = 18, ERAS = ['1982', '2002', '2602'];

// g: { room, squad, hunt(), pl, below(), era() }
export function createParty(g) {
  const { room, squad, pl } = g, box = document.getElementById('party'), list = document.getElementById('partyAway'), self = document.getElementById('partySelf'), rows = new Map(), at = new V(), view = new V(), el = (c, p) => { const d = document.createElement('div'); d.className = c; p.append(d); return d; }; let tick = 0, wrote = ''; const spots = new Map();
  const say = (n, s) => { if (n.textContent !== s) n.textContent = s; };
  // Puts one of them where it belongs: over p (up metres higher) if that is in view, otherwise at the edge on that side, with the arrow turned. near(inside) says whether it is wanted at all.
  let placed = [];
  function put(r, p, up, cam, near) {
    const W = innerWidth, H = innerHeight, L = 78, R = W - 78, T = 96, B = H - (H < 560 ? 110 : 236); view.copy(p).setY(p.y + up).applyMatrix4(cam.matrixWorldInverse); const front = view.z < -.3; if (front) at.copy(view).applyMatrix4(cam.projectionMatrix); else at.set(0, 0, 0);
    let x = (at.x + 1) / 2 * W, y = (1 - at.y) / 2 * H; const inside = front && x > 30 && x < W - 30 && y > 40 && y < H - 40, show = near(inside); if (r.d.hidden === show) r.d.hidden = !show; if (!show) return inside;
    if (!inside) { let X = front ? at.x * W : view.x, Y = front ? -at.y * H : -view.y + Math.abs(view.z) * .7; if (Math.abs(X) + Math.abs(Y) < 1e-4) Y = 1; const k = Math.min((R - L) / 2 / Math.max(1e-6, Math.abs(X)), (B - T) / 2 / Math.max(1e-6, Math.abs(Y))); x = (L + R) / 2 + X * k; y = (T + B) / 2 + Y * k; r.arrow.style.transform = `rotate(${Math.atan2(X, -Y).toFixed(3)}rad)`; } else { x = clamp(x, L, R); y = clamp(y, T, B); }
    for (const q of placed) if (Math.abs(q.y - y) < 60 && Math.abs(q.x - x) < 120) y = q.y + (y >= q.y && q.y + 62 < B ? 62 : -62); placed.push({ x, y }); r.d.classList.toggle('edge', !inside); r.d.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`; return inside;
  }
  const parts = (c, ink) => { const d = el('mate ' + c, box), arrow = el('arrow', d), b = el('name', d), s = el('far', d), ring = el('ring', d); d.style.setProperty('--c', ink); d.hidden = true; return { d, arrow, b, s, ring, p: new V(), on: false }; };
  function row(a) { let r = rows.get(a.slot); if (!r) rows.set(a.slot, r = parts('', room.colour(a.slot))); return r; }
  function update(dt, on, cam) {
    const now = (tick -= dt) <= 0, marks = on ? squad.marks() : []; if (now) tick = .12; if (!on || !room.on && !marks.length) { if (!box.hidden) { box.hidden = true; for (const a of room.people?.values() || []) a.marked = false; } return; } box.hidden = false; const away = [], fight = squad.on, tag = room.playing && room.game?.kind === 'tag'; placed = []; cam.updateMatrixWorld();
    for (const [s, r] of rows) if (!room.people.has(s)) { r.d.remove(); rows.delete(s); } for (const [s, r] of spots) if (!marks.some(m => m.id === s)) { r.d.remove(); spots.delete(s); }
    for (const a of room.people.values()) {
      const r = row(a), fresh = performance.now() / 1000 - a.at < 20, same = a.place < 2 && a.era === g.era(), here = a.place === (g.below() ? 1 : 0), help = fight ? squad.down(a.slot) : g.hunt()?.down(a.slot) || null, foe = fight && squad.foe(a.slot); if (now && !(fresh && same)) away.push([a, !fresh ? 'no signal' : a.era !== g.era() ? 'in ' + ERAS[a.era + 1] : 'busy']);
      if (!fresh || !same || tag || foe) { if (!r.d.hidden) r.d.hidden = true; r.on = a.marked = false; continue; }
      const p = a.seen ? a.p : a.to; if (!r.on || a.seen || r.p.distanceTo(p) > 20) r.p.copy(p); else r.p.lerp(p, 1 - Math.exp(-dt * 8)); r.on = true; const far = r.p.distanceTo(pl.p);
      const inside = put(r, r.p, help ? 1.1 : 2.3, cam, inside => !!help || !inside || far > CLOSE || !here); a.marked = !r.d.hidden && (inside || !!help); if (r.d.hidden) continue; r.d.classList.toggle('down', !!help); if (help) r.ring.style.setProperty('--k', help.k.toFixed(3));
      if (now) { const up = r.p.y - pl.p.y; say(r.b, help ? a.name + (fight ? ' is down' : ' is caught') : a.name); say(r.s, help ? help.near ? fight ? 'Helping them up. Stay close' : 'Freeing them. Stay close' : `Stand beside them  ${Math.round(far)} m` : `${Math.round(far)} m${!here ? a.place === 1 ? ' \u00b7 underground' : ' \u00b7 on the surface' : Math.abs(up) > 12 && far < 400 ? up > 0 ? ' \u00b7 above' : ' \u00b7 below' : ''}`); }
    }
    // Out of view only the nearest one that nobody is at has an arrow.
    for (const m of marks) { let r = spots.get(m.id); if (!r) spots.set(m.id, r = parts('spot', '#d3a2ff')); const far = m.p.distanceTo(pl.p); put(r, m.p, m.up, cam, inside => far > 12 && (inside || m.main)); if (now && !r.d.hidden) { say(r.b, m.name); say(r.s, `${Math.round(far)} m${m.who ? ' \u00b7 ' + m.who : ''}`); } }
    if (now) { const key = away.map(([a, s]) => a.slot + a.name + s).join('|'); if (key !== wrote) { wrote = key; list.textContent = ''; for (const [a, s] of away) { const d = el('', list), b = document.createElement('b'); b.textContent = a.name; d.style.setProperty('--c', room.colour(a.slot)); d.append(b, ' ' + s); } list.hidden = !away.length; } }
    const me = fight ? squad.fallen() : g.hunt()?.fallen() || null, how = fight ? 'You are down' : 'You are caught'; if (self.hidden === !!me) self.hidden = !me; if (me) { const n = me.by === null ? null : room.people.get(me.by); say(self.children[0], n ? me.near ? `${n.name} is ${fight ? 'helping you up' : 'freeing you'}` : `${how}. ${n.name} is ${Math.round(me.far)} m away` : how); self.children[1].hidden = !n; self.style.setProperty('--k', me.k.toFixed(3)); if (n) self.style.setProperty('--c', room.colour(me.by)); }
  }
  // On the small map: always there, at the edge if they are further away. x has its middle where you are; s: pixels to a metre, R: how far out the edge is.
  function small(x, yaw, s, R) {
    if (!room.on) return; const c = Math.cos(yaw), n = Math.sin(yaw); for (const a of room.dots()) {
      const X = (a.p.x - pl.p.x) * s, Z = (a.p.z - pl.p.z) * s; let u = X * c - Z * n, v = X * n + Z * c; const l = Math.hypot(u, v), out = l > R; if (out) { u *= R / l; v *= R / l; } x.save(); x.translate(u, v); x.fillStyle = a.col; x.strokeStyle = '#06141c'; x.lineWidth = 4; x.beginPath();
      if (out) { x.rotate(Math.atan2(v, u)); x.moveTo(17, 0); x.lineTo(-9, 13); x.lineTo(-9, -13); x.closePath(); } else x.arc(0, 0, 12, 0, 7); x.stroke(); if (a.here) x.fill(); else { x.strokeStyle = a.col; x.lineWidth = 5; x.fillStyle = '#06141c'; x.fill(); x.stroke(); } x.restore();
    }
  }
  // On the big one, with names. T: from metres to where it is on the picture.
  function big(x, T) { if (!room.on) return; for (const a of room.dots()) { const X = T(a.p.x), Z = T(a.p.z); x.lineWidth = 5; x.fillStyle = '#06141c'; x.strokeStyle = '#06141c'; x.beginPath(); x.arc(X, Z, 23, 0, 7); x.fill();
      if (a.here) { x.save(); x.translate(X, Z); x.rotate(-a.face); x.beginPath(); x.moveTo(0, 38); x.lineTo(-13, 19); x.lineTo(13, 19); x.closePath(); x.fillStyle = a.col; x.stroke(); x.fill(); x.restore(); } /* the way they face */ x.fillStyle = a.here ? a.col : '#06141c'; x.strokeStyle = a.here ? '#fff' : a.col; x.beginPath(); x.arc(X, Z, 18, 0, 7); x.fill(); x.stroke(); x.textAlign = 'center'; x.font = '800 22px Saira, sans-serif'; x.fillStyle = a.here ? '#06141c' : a.col; x.fillText(a.name[0].toUpperCase(), X, Z + 8); x.textAlign = 'center'; x.font = '700 25px Saira, sans-serif'; x.lineWidth = 7; x.lineJoin = 'round'; x.strokeStyle = '#06141c'; const s = a.name + (a.here ? '' : a.place === 1 ? ' (underground)' : ' (on the surface)'); x.strokeText(s, X, Z - 44); x.fillStyle = a.col; x.fillText(s, X, Z - 44); } }
  return { update, small, big };
}
