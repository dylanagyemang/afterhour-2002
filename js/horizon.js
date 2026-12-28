// The far shore: a skyline across the water, two bridges and ferries. Everything is one unit box, instanced,
// so it costs two draw calls and no assets. It has its own haze because street fog would hide it at night.
import * as THREE from 'three';
import { COMMON, G, rgb, rng, v3 } from './core.js';

const TOWER = 0, PLAIN = 1, LIGHT = 2;
const material = () => new THREE.ShaderMaterial({
  uniforms: { ...G },
  vertexShader: `attribute vec3 iCol;attribute vec2 iInfo;varying vec3 vP,vN,vC;varying vec2 vI;
    void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(instanceMatrix)*normal);vC=iCol;vI=iInfo;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: COMMON + `varying vec3 vP,vN,vC;varying vec2 vI;
    void main(){
      vec3 n=normalize(vN),toEye=vP-cameraPosition,glow=vec3(0.);
      float dist=length(toEye);
      vec3 c=vC*(uAmbSky*(.75+.35*n.y)+uAmbGnd*.35+uKey*max(dot(n,uSunDir),0.));
      if(vI.x<.5&&abs(n.y)<.5){
        vec2 cell=vec2(abs(n.x)>abs(n.z)?vP.z:vP.x,vP.y)/vec2(6.,7.),f=abs(fract(cell)-.5);
        float pane=smoothstep(.42,.3,f.x)*smoothstep(.4,.26,f.y),id=floor(vI.y*97.+.5),h=hash(floor(cell)+id),fine=smoothstep(.35,1.,max(fwidth(cell.x),fwidth(cell.y)));
        c*=1.-.3*pane;
        glow=pane*step(1.-uWin*.8,h)*mix(vec3(1.,.78,.45),vec3(.45,.85,1.),step(.45,fract(h*37.)))*min(uLamp,1.)*.85;
        glow=mix(glow,vec3(.75,.8,.7)*uWin*min(uLamp,1.)*.22,fine); // too small to resolve: use the average instead of shimmering
      }else if(vI.x>1.5)glow=vC*max(uLamp,.12);
      float haze=min(.78,1.-exp(-dist*uFog*.55));
      c=mix(c,skyCol(normalize(vec3(toEye.x,max(toEye.y,0.)*.6,toEye.z))),haze)+glow*(1.-haze*.65);
      gl_FragColor=vec4(c,1.);
    }`
});

function boxes(list) {
  const geo = new THREE.BoxGeometry(), n = list.length, m = new THREE.InstancedMesh(geo, material(), n);
  const color = new Float32Array(n * 3), info = new Float32Array(n * 2), o = new THREE.Object3D();
  list.forEach(({ p, s, r = [0, 0, 0], c, kind = PLAIN, seed = 0 }, i) => {
    o.position.set(...p); o.scale.set(...s); o.rotation.set(...r); o.updateMatrix();
    m.setMatrixAt(i, o.matrix); color.set(c, i * 3); info.set([kind, seed], i * 2);
  });
  geo.setAttribute('iCol', new THREE.InstancedBufferAttribute(color, 3));
  geo.setAttribute('iInfo', new THREE.InstancedBufferAttribute(info, 2));
  m.frustumCulled = false;
  return m;
}

export function buildHorizon(scene, world, glow) {
  const R = rng(7741), list = [], steel = rgb('#aebcc4'), dark = rgb('#2b3a44'), cyan = rgb('#6fe4ff'), amber = rgb('#ffb060');
  const walls = ['#8fa0ab', '#6f8391', '#a7a39a', '#59707f', '#8c6f62', '#b6c1c7'].map(rgb);

  /* ---- districts across the water ---- */
  const TAU = Math.PI * 2, downtowns = [.35, 1.75, 3.05, 4.4, 5.5];
  for (let i = 0; i < 48; i++) { // shoreline and quay lights
    const a = (i + .5) / 48 * TAU, x = Math.sin(a), z = Math.cos(a);
    list.push({ p: [x * 1210, -.6, z * 1210], s: [175, 3, 760], r: [0, a, 0], c: dark });
    list.push({ p: [x * 829, 1.6, z * 829], s: [108, .9, .8], r: [0, a, 0], c: i % 3 ? amber : cyan, kind: LIGHT });
  }
  for (let i = 0; i < 640; i++) {
    const a = R() * TAU, near = R(), r = 865 + near * near * 640, x = Math.sin(a) * r, z = Math.cos(a) * r;
    if (Math.abs(x) < 960 && (Math.abs(z - 42) < 45 || Math.abs(z + 126) < 45)) continue; // bridge landings
    let peak = 0;
    for (const d of downtowns) { const q = Math.atan2(Math.sin(a - d), Math.cos(a - d)) / .24; peak = Math.max(peak, Math.exp(-q * q)); }
    const h = 28 + R() ** 2 * 75 + peak * (50 + R() * 230), w = 20 + R() * 28, d = 20 + R() * 28, c = walls[R() * walls.length | 0], seed = R();
    list.push({ p: [x, h / 2, z], s: [w, h, d], c, kind: TOWER, seed });
    if (R() < .4) list.push({ p: [x, h * 1.1, z], s: [w * .6, h * .24, d * .6], c, kind: TOWER, seed });
    if (h > 235) glow.push([x, h * 1.23 + 4, z, '#ff3020', 34, 1 + seed]);
  }

  /* ---- bridges: east on the 42 street, west on the -126 street ---- */
  for (const [side, z] of [[1, 42], [-1, -126]]) {
    const x0 = 396, x1 = 850, mid = side * (x0 + x1) / 2, y = 12;
    list.push({ p: [mid, y - 1, z], s: [x1 - x0, 2, 17], c: steel });
    world.box(mid, z, x1 - x0, 17, y - 2, y);
    list.push({ p: [side * (x0 + 4), 7, z], s: [12, 24, 21], c: dark }, { p: [side * (x0 + 10.1), 17.4, z], s: [.3, .4, 18], c: amber, kind: LIGHT }); // gatehouse the cars drive into
    world.box(side * (x0 + 4), z, 12, 21, 0, 19);
    list.push({ p: [mid, y + .03, z], s: [x1 - x0, .06, 13.6], c: rgb('#1d262c') }, { p: [mid, y + .07, z], s: [x1 - x0, .06, .3], c: amber });
    for (const s of [-1, 1]) {
      list.push({ p: [mid, y + .9, z + s * 8.3], s: [x1 - x0, .25, .25], c: cyan, kind: LIGHT });
    }
    for (const px of [505, 735]) {
      for (const s of [-1, 1]) {
        list.push({ p: [side * px, 34, z + s * 9.6], s: [4, 84, 2.6], c: steel });
        world.box(side * px, z + s * 9.6, 4, 2.6, -8, 76);
        glow.push([side * px, 78, z + s * 9.6, '#ff3020', 9, 1]);
        for (let k = 1; k <= 7; k++) for (const e of [-1, 1]) { // cable stays
          const run = k * 14.5, rise = 62 - y - (7 - k) * 3.4;
          list.push({ p: [side * px + e * run / 2, y + rise / 2, z + s * 8.6], s: [Math.hypot(run, rise), .22, .22], r: [0, 0, -e * Math.atan2(rise, run)], c: k % 2 ? steel : cyan, kind: k % 2 ? PLAIN : LIGHT });
        }
      }
      list.push({ p: [side * px, 66, z], s: [3, 3, 19], c: steel });
    }
  }
  scene.add(boxes(list));

  /* ---- ferries circling the island, cars on the bridges ---- */
  const hull = rgb('#e9f0f3'), parts = [[0, .4, 0, 7, 3.4, 26, hull, PLAIN], [0, 3.4, -1, 5.6, 2.8, 17, hull, PLAIN], [0, 3.5, -1, 5.8, .9, 15.5, rgb('#ffe2a8'), LIGHT], [0, 6, 2, 3.6, 2.2, 5, rgb('#ff6410'), PLAIN]];
  const carParts = [[0, .75, 0, 1.9, .8, 4.4, null, PLAIN], [0, 1.4, -.2, 1.6, .6, 2.2, dark, PLAIN], [0, .8, 2.2, 1.6, .22, .08, rgb('#fff0cf'), LIGHT], [0, .85, -2.2, 1.6, .2, .08, rgb('#ff3020'), LIGHT]];
  const paint = ['#e9f0f3', '#ff6410', '#2b7fd0', '#c42b2b', '#59707f', '#f2c21c'].map(rgb), cars = Array.from({ length: 44 }, (_, i) => ({ side: i % 2 ? 1 : -1, lane: i % 4 < 2 ? 1 : -1, s: (i >> 2) * 41 + R() * 16 }));
  const boats = Array.from({ length: 9 }, (_, i) => ({ r: [560, 610, 655][i % 3], a: i / 9 * TAU + R(), v: (i % 2 ? 1 : -1) * (7 + R() * 5) }));
  const spec = (list, tint) => list.map(([x, y, z, w, h, d, c, kind]) => ({ p: [x, y, z], s: [w, h, d], c: c || tint, kind }));
  const fleet = boxes([...boats.flatMap(() => spec(parts)), ...cars.flatMap((_, i) => spec(carParts, paint[i % paint.length]))]);
  scene.add(fleet);
  const boat = new THREE.Matrix4(), part = new THREE.Matrix4(), turn = new THREE.Quaternion(), up = v3(0, 1, 0), at = v3(), one = v3(1, 1, 1);
  const shape = list => list.map(([x, y, z, w, h, d]) => new THREE.Matrix4().makeScale(w, h, d).setPosition(x, y, z)), local = shape(parts), carLocal = shape(carParts);
  return t => {
    boats.forEach(({ r, a, v }, i) => {
      const q = a + t * v / r;
      at.set(Math.sin(q) * r, -.9 + Math.sin(t * .7 + i) * .15, Math.cos(q) * r);
      boat.compose(at, turn.setFromAxisAngle(up, q + (v > 0 ? 1 : -1) * Math.PI / 2), one);
      local.forEach((m, k) => fleet.setMatrixAt(i * parts.length + k, part.multiplyMatrices(boat, m)));
    });
    const first = boats.length * parts.length;
    cars.forEach(({ side, lane, s }, i) => {
      const run = (s + t * 15) % 451, x = side * (lane > 0 ? 400 + run : 851 - run), east = side * lane;
      at.set(x, 12.06, (side > 0 ? 42 : -126) + east * 3.6); // keep right
      boat.compose(at, turn.setFromAxisAngle(up, east * Math.PI / 2), one);
      carLocal.forEach((m, k) => fleet.setMatrixAt(first + i * carParts.length + k, part.multiplyMatrices(boat, m)));
    });
    fleet.instanceMatrix.needsUpdate = true;
  };
}
