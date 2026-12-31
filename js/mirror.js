// What the glass, cars and chrome reflect. The city round the camera is drawn into a small cube map, one side a frame. Two of
// them take turns and fade into each other. A height map of the city tells each window how far away the thing it faces is.
import * as THREE from 'three';
import { G, TALL, facing, glows } from './core.js';

export function tallMap(world) { // top of whatever stands at each spot, as long as it stands on something
  const N = 1024, S = TALL.size, top = new Float32Array(N * N), list = new Set(); for (const a of world.g.values()) for (const c of a) list.add(c);
  const k = N / S, at = v => (v / S + .5) * N;
  for (const c of [...list].sort((a, b) => a.y0 - b.y0)) {
    if (c.y1 < 2.5 || c.y1 > 400) continue; const hx = c.r || c.hx, hz = c.r || c.hz; if (Math.min(hx, hz) < .5) continue;
    for (let j = Math.max(0, Math.round(at(c.z - hz))); j < Math.min(N, Math.round(at(c.z + hz))); j++) for (let i = Math.max(0, Math.round(at(c.x - hx))); i < Math.min(N, Math.round(at(c.x + hx))); i++) {
      if (c.r && Math.hypot((i + .5 - at(c.x)) / k, (j + .5 - at(c.z)) / k) > c.r || c.sides && facing(c, ((i + .5) / N - .5) * S, ((j + .5) / N - .5) * S).d > 0) continue; const o = j * N + i; if (c.y0 <= Math.max(top[o], .2) + 1.5 && c.y1 > top[o]) top[o] = c.y1;
    }
  }
  const d = new Uint8Array(N * N); for (let i = 0; i < d.length; i++) d[i] = Math.min(255, top[i] / TALL.high * 255);
  const t = new THREE.DataTexture(d, N, N, THREE.RedFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
export function createMirror(rd, scene, hdr) {
  let size = 0, sets = null, side = 0, back = 1, mix = 1, seen = false, A = null, B = null; const last = new THREE.Vector3(1e6, 0, 0), from = new THREE.Vector3(1e6, 0, 0);
  function resize(n) {
    if (n === size) return; size = n; sets?.forEach(s => s.rt.dispose()); sets = A = B = G.uEnvA.value = G.uEnvB.value = null; G.uEnvOn.value = 0; seen = false; if (!n) return;
    sets = [0, 1].map(() => { const rt = new THREE.WebGLCubeRenderTarget(n, { type: hdr ? THREE.HalfFloatType : THREE.UnsignedByteType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cube = new THREE.CubeCamera(.4, 700, rt); cube.coordinateSystem = rd.coordinateSystem; cube.updateCoordinateSystem(); return { rt, cube }; }); // looks at layer 0 only
    side = 0; mix = 1; back = 1;
  }
  function draw(cam) {
    const s = sets[back]; if (side === 0) { from.copy(cam.position); from.y = Math.max(1.6, from.y); s.cube.position.copy(from); s.cube.updateMatrixWorld(true); }
    s.rt.texture.generateMipmaps = side === 5; rd.setRenderTarget(s.rt, side); rd.clear(); rd.render(scene, s.cube.children[side]);
    if (++side < 6) return; side = 0; // finished: fade over to it
    A = B || s.rt.texture; G.uEnvPA.value.copy(G.uEnvPB.value); B = s.rt.texture; G.uEnvPB.value.copy(from); if (!seen) { A = s.rt.texture; G.uEnvPA.value.copy(from); seen = true; } mix = 0; back = 1 - back;
  }
  return {
    resize, get size() { return size; },
    update(cam, hide) { // hide: things that should not be in the reflections
      if (!size) return; const h = glows.h.value, detail = G.uDetail.value, was = hide.map(o => o.visible); hide.forEach(o => o.visible = false); G.uEnvOn.value = 0; G.uEnvA.value = G.uEnvB.value = null; /* a map cannot be read while it is drawn */ G.uDetail.value = 0; G.uRefl.value = null; glows.h.value = size * .5;
      const far = !seen || last.distanceTo(cam.position) > 60; last.copy(cam.position); if (far) /* somewhere else altogether. However fast you fly, it is one side a frame */ { side = 0; for (let i = 0; i < 6; i++) draw(cam); A = B; G.uEnvPA.value.copy(G.uEnvPB.value); mix = 1; }
      else if (mix >= 1) draw(cam); // the old one is only drawn over once nothing shows it
      mix = Math.min(1, mix + .2); G.uEnvMix.value = mix; hide.forEach((o, i) => o.visible = was[i]); glows.h.value = h; G.uDetail.value = detail; G.uEnvA.value = A; G.uEnvB.value = B; G.uEnvOn.value = 1; rd.setRenderTarget(null);
    }
  };
}
