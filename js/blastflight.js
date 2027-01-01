import * as THREE from 'three';

// Only a deciding knockout can break the arena. Survival has no final round.
export function flightPath({ pit, survival, dead, final, direct, powered }) {
  if (!direct && !(powered && dead)) return null;
  if (!pit) return 'street';
  if (!dead) return null;
  return survival ? 'roof' : final ? 'wall' : null;
}

const V = THREE.Vector3;
export function createBlastFlight({ scene, world, snd, soft, pierce, finish }) {
  let shot;
  const look = new V(), side = new V(), normal = new V(), point = new V(), up = new V(0, 1, 0);
  const cube = new THREE.BoxGeometry(), metal = new THREE.MeshBasicMaterial({color:0xd59752});
  const stone = new THREE.MeshBasicMaterial({color:0x81796f});
  const ember = new THREE.MeshBasicMaterial({color:0xffda82});
  const debris = new THREE.Group();
  function breakAt(p, bars = false) {
    snd.boom?.(bars ? .65 : 1);
    const count = soft() ? 10 : 24;
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(cube, i % 4 === 0 ? ember : bars ? metal : stone);
      const a = i * 2.4, size = .06 + Math.random() * .22;
      const bar = bars && i % 3 === 1;
      m.scale.set(bar ? .07 : size, bar ? 1.6 : size * .8, bar ? .07 : size * .55);
      // Throw fragments out from the rim, keeping the fighter visible in the middle.
      const radial = new V().crossVectors(side, shot.dir).multiplyScalar(Math.sin(a)).addScaledVector(side, Math.cos(a));
      m.position.copy(p).addScaledVector(radial, 1.65);
      m.userData.v = radial.multiplyScalar(5 + Math.random() * 5)
        .addScaledVector(shot.dir, Math.random() * 12).addScaledVector(up, 4);
      debris.add(m);
    }
  }
  function start(a, path, dir, room, home, film) {
    const from = a.p.clone(), to = from.clone(), roof = path === 'roof';
    if (roof) {
      // Pick a clear street opening above the ring, even under a city block.
      let found = false;
      for (let r = 0; r <= 42 && !found; r += 3) for (let i = 0; i < 16; i++) {
        const x = from.x + r * Math.sin(i * Math.PI / 8), z = from.z + r * Math.cos(i * Math.PI / 8);
        if (world.solid(x, 2, z) || world.solid(x, 12, z)) continue;
        to.set(x, 16, z); found = true; break;
      }
      if (!found) to.set(room.x + 42, 16, room.z);
    } else if (path === 'wall') {
      // The east and north walls have no exits. Aim between the support columns.
      const east = dir.x > -dir.z;
      to.set(room.x + (east ? 40 : 6), room.y + 2, room.z - (east ? -6 : 40));
    } else {
      // Prefer a facade close to the line of impact. Never turn the launch back toward the player.
      search: for (const angle of [0, .18, -.18, .35, -.35]) {
        const candidate = dir.clone().applyAxisAngle(up, angle);
        for (let d = 4; d < 45; d += 2) {
          point.copy(from).addScaledVector(candidate, d);
          if (world.solid(point.x, point.y + 1 + 16 * d / 48 * (1 - d / 48), point.z)) {
            dir.copy(candidate); break search;
          }
        }
      }
      to.addScaledVector(dir, 48);
    }
    const heading = to.clone().sub(from).normalize();
    side.set(heading.z, 0, -heading.x);
    if (side.lengthSq() < .01) side.set(1, 0, 0);
    side.normalize();
    shot = { a, path, from, to, dir: heading, room, film, time: 0, surface: false,
      safe: from.clone(), long: film ? 1.65 : .85, hits: 0 };
    a.st = 'fly'; a.air = true; a.t = 0; a.spin = 0; a.v.copy(heading).multiplyScalar(32);
    a.whirl = { at: 0, e: 0, long: shot.long, from: 0, to: Math.PI * (soft() ? .55 : 2.55), twist: .6, roll: -.85 };
    a.bar.visible = false;
    home.add(debris);
    snd.whoosh?.(true);
  }
  function clear() {
    shot?.room?.repair();
    debris.clear(); debris.removeFromParent();
    shot = null;
  }
  function update(dt) {
    const h = shot, { a, room, path, from, to } = h;
    h.time += dt;
    const u = Math.min(1, h.time / h.long), t = u * (1.45 - .45 * u);
    a.t = h.time;
    const prev = a.p.clone();
    a.p.lerpVectors(from, to, t);
    a.p.y += (path === 'street' ? 16 : path === 'roof' ? 12 : 5) * t * (1 - t);
    point.copy(a.p); point.y += 1;
    if (path === 'wall') {
      const r = Math.max(Math.abs(a.p.x - room.x), Math.abs(a.p.z - room.z));
      if (!h.cage && r >= room.r - .5) {
        h.cage = true; room.breakAt(0, point, 4.2); breakAt(point, true);
      }
      if (!h.wall && r >= 34) {
        h.wall = true; room.breakAt(1, point, 4.5); breakAt(point);
      }
    } else if (path === 'roof') {
      if (!h.roof && point.y >= room.y + 8) {
        h.roof = true; room.breakAt(0, point, 4); breakAt(point);
      }
      if (!h.surface && a.p.y >= 0) {
        h.surface = true; debris.clear(); scene.add(debris);
        breakAt(point.setY(.2));
      }
    } else {
      // Sweep between frames so thin fronts still break at low frame rates.
      const steps = Math.ceil(prev.distanceTo(a.p) / .35);
      for (let i = 1; i <= steps; i++) {
        point.lerpVectors(prev, a.p, i / steps); point.y += 1;
        const solid = world.solid(point.x, point.y, point.z);
        if (solid !== !!h.inside && h.hits < 4) {
          h.hits++; normal.copy(h.dir).multiplyScalar(solid ? -1 : 1);
          if (!solid) point.addScaledVector(h.dir, -.35);
          pierce(point.clone(), normal.clone()); breakAt(point);
          if (!solid) point.addScaledVector(h.dir, .35);
        }
        h.inside = solid;
        if (!solid) h.safe.copy(point).setY(point.y - 1);
      }
    }
    for (const m of debris.children) {
      const v = m.userData.v;
      v.y -= 26 * dt; m.position.addScaledVector(v, dt);
      m.rotation.x += dt * v.x; m.rotation.z += dt * v.z;
    }
    if (u === 1) {
      clear();
      finish(a, h.safe);
    }
  }
  function frame(cam) {
    const h = shot, p = h.a.p;
    look.copy(p); look.y += 1;
    if (h.path === 'roof') {
      cam.position.copy(look).addScaledVector(side, h.surface ? 7 : 4);
      cam.position.y = h.surface ? Math.max(2, p.y - 3) : Math.min(h.room.y + 6, p.y + 1);
    } else {
      cam.position.copy(look).addScaledVector(h.dir, -6).addScaledVector(side, soft() ? 1 : 2);
      cam.position.y += 1.1;
    }
    cam.lookAt(look);
  }
  return {
    start, clear, update, frame,
    get now() { return shot; },
    get surfaceActor() { return shot?.surface && shot.film ? shot.a.jet?.group || shot.a.g : null; }
  };
}
