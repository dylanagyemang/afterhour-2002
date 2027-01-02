import * as THREE from 'three';

// Only a deciding knockout can break the arena. Survival has no final round.
export function flightPath({ pit, house, survival, dead, final, direct }) {
  if (!direct) return null;
  if (house) return dead ? 'cash' : null;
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
  // A close lateral launch, then a wide tracking shot along the actual street.
  const rays = new THREE.Group(), streaks = [];
  const light = new THREE.MeshBasicMaterial({ color: 0xfff4d9, transparent: true,
    opacity: .7, depthWrite: false, blending: THREE.AdditiveBlending });
  const ring = new THREE.Mesh(new THREE.RingGeometry(.93, 1, 48), light);
  const wake = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 4.8), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 v; void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 v;
      void main(){
        float r=length(v);
        float rim=exp(-32.*abs(r-.49));
        float glow=1.-smoothstep(.1,1.,r);
        gl_FragColor=vec4(vec3(.37,.67,1.)*(glow*.82+rim*.68),1.);
      }`
  }));
  light.side = THREE.DoubleSide;
  for (let i = 0; i < 48; i++) {
    const m = new THREE.Mesh(cube, light);
    m.scale.set(.008 + i % 4 * .005, .012, 1 + i % 7 * .58);
    rays.add(m); streaks.push(m);
  }
  function streetRoute(from, dir, range) {
    let best = -Infinity, length = range;
    const original = dir.clone();
    for (const angle of [0, .15, -.15, .31, -.31, .46, -.46]) {
      const d = original.clone().applyAxisAngle(up, angle);
      let solid = false, entries = 0, last = 0, clear = 0, first = range;
      for (let i = 1; i <= range; i++) {
        point.copy(from).addScaledVector(d, i);
        const hit = world.solid(point.x, point.y + 1 + 4 * Math.sin(Math.PI * i / range), point.z);
        if (hit && !solid) { entries++; first = Math.min(first, i); }
        if (!hit) { clear = i; if (solid) last = i; }
        solid = hit;
      }
      const score = Math.min(4, entries) * 8 + clear / range * 4 - Math.abs(angle) * 6
        - (solid ? 5 : 0) - (first < 6 ? 4 : 0);
      if (score > best) {
        best = score; dir.copy(d);
        length = last > range * .5 ? Math.min(clear, last + 5) : range;
      }
    }
    return length;
  }
  function breakAt(p, bars = false) {
    if (shot.city) {
      shot.impact = shot.time;
      ring.position.copy(p); ring.quaternion.copy(rays.quaternion); ring.visible = true;
    }
    snd.boom?.(bars ? .65 : 1);
    const count = soft() ? 10 : shot.finale ? 48 : 24;
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(cube, i % 4 === 0 ? ember : bars ? metal : stone);
      const a = i * 2.4, size = shot.city && i % 3 === 0 ? .45 + Math.random() * (shot.finale ? 1.45 : .8) : .06 + Math.random() * .22;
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
      // Sample upward rays for a building we can enter and exit on camera.
      to.y = 26;
      let best = 0;
      for (const slope of [0, .25, .5, .75]) for (let i = 0; i < (slope ? 12 : 1); i++) {
        const dx = slope * Math.sin(i * Math.PI / 6), dz = slope * Math.cos(i * Math.PI / 6);
        let depth = 0;
        for (let y = 2; y <= 64; y += 2) {
          const x = from.x + dx * (y - from.y), z = from.z + dz * (y - from.y);
          if (world.solid(x, y, z)) { depth += 2; continue; }
          if (!depth) continue;
          const score = Math.min(depth, 16) + 18 - slope * 5 - y * .16;
          if (score > best) {
            best = score;
            to.set(x + dx * 10, y + 10, z + dz * 10);
          }
          break;
        }
      }
    } else if (path === 'cash') {
      // The Warren street runs across the front of the club, beyond the brickwork.
      to.set(room.x + (from.x < room.x - 2 ? -8 : 4), room.y + .5, room.z - 18);
      room.scatter(from, to);
    } else if (path === 'wall') {
      // The east and north walls have no exits. Aim between the support columns.
      const east = dir.x > -dir.z;
      to.set(room.x + (east ? 40 : 6), room.y + 2, room.z - (east ? -6 : 40));
    } else if (film) {
      to.addScaledVector(dir, streetRoute(from, dir, a.hp <= 0 ? 96 : 52));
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
    const city = !!film;
    shot = { a, path, from, to, dir: heading, room, film, time: 0, surface: false, city,
      safe: from.clone(), long: city ? 3.25 : .85, hits: 0 };
    if (path === 'cash') shot.time = -.6;
    if (city) {
      home.add(rays, ring, wake); wake.visible = ring.visible = rays.visible = false;
      rays.quaternion.setFromUnitVectors(new V(0, 0, 1), heading);
      a.face = Math.atan2(-heading.x, -heading.z);
    }
    a.st = 'fly'; a.air = true; a.t = 0; a.spin = 0; a.v.copy(heading).multiplyScalar(32);
    a.whirl = { at: 0, e: 0, long: shot.long, from: 0, to: Math.PI * (soft() ? .55 : 2.55), twist: .6, roll: -.85 };
    a.bar.visible = false;
    home.add(debris);
    snd.whoosh?.(true);
  }
  function clear() {
    if (shot?.cam) {
      shot.cam.near = shot.near;
      shot.cam.updateProjectionMatrix();
    }
    rays.removeFromParent(); ring.removeFromParent(); wake.removeFromParent();
    shot?.room?.repair();
    debris.clear(); debris.removeFromParent();
    shot = null;
  }
  function update(dt) {
    const h = shot, { a, room, path, from, to } = h;
    h.time += dt;
    if (path === 'cash') room.evacuate(dt);
    if (h.time < 0) return;
    const u = Math.min(1, h.time / h.long);
    const t = h.city ? u < .23 ? u * .32 : 1 - .9264 * ((1 - u) / .77) ** 1.45 : u * (1.45 - .45 * u);
    a.t = h.time;
    const prev = a.p.clone();
    a.p.lerpVectors(from, to, t);
    const arc = path === 'street' ? 4 : path === 'roof' ? 0 : path === 'cash' ? 1 : 1.8;
    a.p.y += arc * Math.sin(Math.PI * t);
    point.copy(a.p); point.y += 1;
    if (path === 'cash') {
      if (!h.wall && point.z <= room.z - 11.5) {
        h.wall = true;
        room.breakAt(0, point, 2.5);
        breakAt(point);
      }
      if (!h.finale && point.z <= room.z - 16) {
        h.finale = true;
        breakAt(point);
      }
    } else if (path === 'wall') {
      const r = Math.max(Math.abs(a.p.x - room.x), Math.abs(a.p.z - room.z));
      if (!h.cage && r >= room.r - .5) {
        h.cage = true; room.breakAt(0, point, 4.2); breakAt(point, true);
      }
      if (!h.wall && r >= 34) {
        h.wall = h.finale = true; room.breakAt(1, point, 4.5); breakAt(point);
      }
    } else if (path === 'roof') {
      if (!h.roof && point.y >= room.y + 8) {
        h.roof = true; room.breakAt(0, point, 4); breakAt(point);
      }
      if (!h.surface && a.p.y >= 0) {
        h.surface = true; debris.clear(); scene.add(debris);
        if (h.city) scene.add(rays, ring, wake);
        breakAt(point.setY(.2));
      }
    }
    if (path === 'street' || h.surface) {
      // Sweep between frames so thin fronts still break at low frame rates.
      const steps = Math.ceil(prev.distanceTo(a.p) / .35);
      for (let i = 1; i <= steps; i++) {
        point.lerpVectors(prev, a.p, i / steps); point.y += 1;
        if (h.surface && point.y < 1) continue;
        const solid = world.solid(point.x, point.y, point.z);
        if (solid !== !!h.inside && h.hits < (h.city ? 10 : 4)) {
          h.hits++; normal.copy(h.dir).multiplyScalar(solid ? -1 : 1);
          if (!solid) point.addScaledVector(h.dir, -.35);
          if (h.city && !solid && point.distanceTo(to) < 10) h.finale = true;
          pierce(point.clone(), normal.clone()); breakAt(point);
          if (!solid) point.addScaledVector(h.dir, .35);
        }
        h.inside = solid;
        if (!solid) h.safe.copy(point).setY(point.y - 1);
      }
    }
    if (h.city) {
      const age = h.time - (h.impact ?? -1);
      ring.visible = age < .32; ring.scale.setScalar(1 + age * 21);
      rays.visible = !soft() && u < .93;
      rays.position.copy(a.p).y += 1;
      for (let i = 0; i < streaks.length; i++) {
        const launch = u < .23;
        streaks[i].position.set(Math.cos(i * 2.4) * (launch ? 1 : .55),
          Math.sin(i * 2.4) * (launch ? 1.4 : .55),
          (launch ? 4 : -3) - (i * 2.63 + h.time * 28) % 12);
      }
      for (let i = debris.children.length - 1; i >= 0; i--) {
        const m = debris.children[i];
        if (m.position.distanceToSquared(a.p) > 38 * 38) debris.remove(m);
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
    if (h.city) {
      if (h.time < 0) {
        // Show the escape lane opening up before cutting to the tumbling fighter.
        look.lerp(h.to, .27);
        cam.position.copy(look).addScaledVector(side, 4.6).addScaledVector(h.dir, -4);
        cam.position.y = h.room.y + 4.25;
        cam.lookAt(look);
        return;
      }
      const u = h.time / h.long, launch = u < .23;
      const width = launch ? 3.3 : 6 + 4 * Math.sin(Math.PI * u);
      const kick = soft() ? 0 : Math.max(0, 1 - (h.time - (h.impact ?? -1)) * 4);
      const lift = (launch ? .18 : 1.4) + kick * Math.sin(h.time * 70) * .48;
      // Keep the camera on one side of the action. Close up in narrow alleys,
      // then cut ahead of the exit so the last burst comes toward the lens.
      let framed = false;
      for (const factor of [1, .65, .38]) {
        cam.position.copy(look).addScaledVector(side, width * factor)
          .addScaledVector(h.dir, h.finale ? 5 : launch ? -.55 : -3 * factor);
        cam.position.y += lift;
        framed = !h.inside;
        for (let i = 1; framed && (h.surface || h.path === 'street') && i <= 14; i++) {
          point.lerpVectors(look, cam.position, i / 14);
          framed = !world.solid(point.x, point.y, point.z);
        }
        if (framed) break;
      }
      if (!framed) cam.position.copy(look).addScaledVector(side, 3).addScaledVector(h.dir, h.finale ? 2 : -2);
      // Cut away room partitions between the tracking camera and the fighter.
      // Interior walls aren't all represented in the collision grid.
      if (!h.cam) { h.cam = cam; h.near = cam.near; }
      const distance = cam.position.distanceTo(look);
      cam.near = Math.max(h.near, distance - Math.max(1.25, h.a.r * 1.6));
      cam.updateProjectionMatrix();
      wake.visible = !soft();
      wake.position.copy(look).addScaledVector(normal.subVectors(look, cam.position).normalize(), .95);
      wake.scale.setScalar(Math.max(.8, h.a.r));
      look.addScaledVector(h.dir, launch ? .25 : h.finale ? -.65 : .9);
    } else if (h.path === 'roof') {
      cam.position.copy(look).addScaledVector(side, h.surface ? 7 : 4);
      cam.position.y = h.surface ? Math.max(2, p.y - 3) : Math.min(h.room.y + 6, p.y + 1);
    } else {
      cam.position.copy(look).addScaledVector(h.dir, -6).addScaledVector(side, soft() ? 1 : 2);
      cam.position.y += 1.1;
    }
    cam.lookAt(look);
    if (h.city) wake.quaternion.copy(cam.quaternion);
  }
  return {
    start, clear, update, frame,
    get now() { return shot; },
    get surfaceActor() { return shot?.surface && shot.film ? shot.a.jet?.group || shot.a.g : null; }
  };
}
