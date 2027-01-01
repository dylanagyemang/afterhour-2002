// The far shore: a skyline across the water, two bridges and ferries. Everything is one unit box, instanced,
// so it costs two draw calls and no assets. It has its own haze because street fog would hide it at night.
import * as THREE from 'three';
import { SPAN, Trails, blurred } from './trails.js';
import { parts as geometry, roadway, standing } from './piers.js';
import { MODELS, paintOf } from './vehicles.js';
import { Beams, COMMON, G, LM_SIZE, WARREN, life, rgb, rng, v3 } from './core.js';

// Each bridge ends in a gate that leads to the other bridge, so the city loops round.
export const BRIDGES = [{ side: 1, z: 42 }, { side: -1, z: -126 }], GATE = 752;
const TOWER = 0, PLAIN = 1, LIGHT = 2, FIELD = 3; // js/oldline.js adds 4, rust
const material = era => new THREE.ShaderMaterial({
  uniforms: { ...G, uEra: era },
  vertexShader: `attribute vec3 iCol;attribute vec2 iInfo;varying vec3 vP,vN,vC;varying vec2 vI;
    void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(instanceMatrix)*normal);vC=iCol;vI=iInfo;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader: COMMON + `varying vec3 vP,vN,vC;varying vec2 vI;uniform sampler2D uLM;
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
      }else if(vI.x>3.5){ // old iron: scabs of rust, soot running down, lit by the street lamps below
        vec2 q=abs(n.y)>.5?vP.xz:vec2(vP.x+vP.z,vP.y);
        float scab=vnoise(q*.7)*.6+vnoise(q*2.9)*.4,near=1.-smoothstep(40.,150.,dist);
        c*=.55+.75*mix(.5,scab,near);
        c=mix(c,dot(c,vec3(.4))*vec3(1.45,.66,.32),smoothstep(.5,.72,scab)*mix(.12,.7,step(vC.b*1.3,vC.r))*near); // concrete only stains
        c*=1.-.45*smoothstep(.5,.85,vnoise(vec2(q.x*3.3,q.y*.25+3.)))*near;
        c+=vC*(1.-exp(-texture2D(uLM,vP.xz/${LM_SIZE.toFixed(1)}+.5).rgb*1.5))*uLamp*exp(-max(vP.y,0.)*.09);
      }else if(vI.x>2.5){
        float line=.5+.5*sin(vP.y*9.-uTime*5.),wave=vnoise(vec2(vP.z*.5,vP.y*.7-uTime*1.3));
        c=vC*.1;glow=vC*(.16+.2*line*wave+.45*smoothstep(.62,.8,wave));
      }else if(vI.x>1.5)glow=vC*max(uLamp,.12);
      float e=abs(uEra)>0.?eraAt(vP):0.;vec2 kq=abs(vP.xz-vec2(${WARREN.x.toFixed(1)},${WARREN.z.toFixed(1)}));if(max(kq.x,kq.y)<74.)e=0.;
      if(e>0.){ // concrete, rust and creepers. Nothing is lit any more
        vec3 l=uAmbSky*(.75+.35*n.y)+uAmbGnd*.35+uKey*max(dot(n,uSunDir),0.);vec4 v=wilds(vP,n,dist);vec3 g=beton(vP,n,dist);
        if(vI.x<.5&&abs(n.y)<.5){vec2 cell=vec2(abs(n.x)>abs(n.z)?vP.z:vP.x,vP.y)/vec2(9.,7.),f=abs(fract(cell)-.5);g*=1.-.8*mix(smoothstep(.42,.38,f.x)*smoothstep(.36,.3,f.y),.45,smoothstep(.35,1.,max(fwidth(cell.x),fwidth(cell.y))));}
        if(vI.x>3.5)g=mix(g*.7,vec3(.33,.17,.09),.6);
        c=mix(c,mix(g,v.rgb,v.a)*l,e);c+=bio(face2(vP,n),dist)*v.a*e;glow*=1.-e;
      }else if(e<0.){vec3 l=uAmbSky*(.75+.35*n.y)+uAmbGnd*.35+uKey*max(dot(n,uSunDir),0.);
        vec3 w=vec3(.95,.97,1.);if(vI.x<.5&&abs(n.y)<.5){vec2 cell=vec2(abs(n.x)>abs(n.z)?vP.z:vP.x,vP.y)/vec2(6.,7.),f=abs(fract(cell)-.5);w=mix(w,uSkyMid*.75,.75*mix(smoothstep(.42,.38,f.x)*smoothstep(.4,.34,f.y),.5,smoothstep(.35,1.,max(fwidth(cell.x),fwidth(cell.y)))));if(vI.y>.9)w*=accent(fract(vI.y*50.));}else w*=mix(vec3(.88),vec3(1.),smoothstep(.1,.6,dot(vC,vec3(.33))));
        if(vI.x<2.5||vI.x>3.5)c=mix(c,w*l,-e);glow*=mix(1.,.5,-e);}
      float haze=min(.78+.19*uMist,1.-exp(-dist*uFog*(.55+.6*uMist)));
      c=mix(c,skyCol(normalize(vec3(toEye.x,max(toEye.y,0.)*.6,toEye.z))),haze)+glow*(1.-haze*.65);
      gl_FragColor=vec4(grape(c),1.);
    }`
});

export function boxes(list, era = { value: 0 }) { // era: G.uEra for what ages with the city
  const geo = new THREE.BoxGeometry(), n = list.length, m = new THREE.InstancedMesh(geo, material(era), n);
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

export function buildHorizon(scene, world, glow, autos) { // autos: how js/city.js draws cars, in full close by and roughly from afar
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
  const gate = (side, x, z, foot) => { // open frame filled with light, which also hides cars coming and going
    for (const s of [-1, 1]) { list.push({ p: [side * x, 7, z + s * 9.4], s: [5, 26, 2.4], c: dark }); world.box(side * x, z + s * 9.4, 5, 2.4, foot, 20); }
    list.push({ p: [side * x, 19.5, z], s: [5, 3, 21.2], c: dark }, { p: [side * x, 15, z], s: [.2, 6, 16.4], c: cyan, kind: FIELD });
    world.box(side * x, z, 5, 21.2, 18, 21);
    for (const e of [-1, 1]) list.push({ p: [side * x + e * 2.6, 18.4, z], s: [.2, .3, 16.4], c: amber, kind: LIGHT });
  };
  const road = geometry(); for (const { side, z } of BRIDGES) {
    const x0 = 396, x1 = 850, mid = side * (x0 + x1) / 2, y = 12;
    list.push({ p: [mid, y - 1, z], s: [x1 - x0, 2, 17], c: steel });
    world.box(mid, z, x1 - x0, 17, y - 2, y);
    gate(side, 401, z, -6); gate(side, GATE, z, -6);
    // Ramp up from the street, as fine steps under a smooth slab.
    const foot = 334, run = x0 - foot, tilt = Math.atan2(y, run), n = 104;
    list.push({ p: [side * (foot + run / 2 + Math.sin(tilt) * .4), y / 2 - Math.cos(tilt) * .4, z], s: [Math.hypot(run, y), .8, 11], r: [0, 0, side * tilt], c: rgb('#59646b') });
    for (const s of [-1, 1]) list.push({ p: [side * (foot + run / 2), y / 2 + .45, z + s * 5.3], s: [Math.hypot(run, y), .2, .2], r: [0, 0, side * tilt], c: cyan, kind: LIGHT });
    for (const px of [352, 370, 391.5]) { // the last pier stands in the water, so the old line can pass inside it
      const top = (px - foot) / run * y - .9, low = px > 388 ? -6 : -.1;
      list.push({ p: [side * px, (top + low) / 2, z], s: [1.6, top - low, 7], c: dark });
    }
    for (let i = 0; i < n; i++) { const h = (i + .5) / n * y; world.box(side * (foot + (i + .5) / n * run), z, run / n, 11, h < 2.6 ? 0 : h - .8, h); }
    roadway(road, side, x0, x1, y, z, glow);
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
  scene.add(boxes(list, G.uEra), standing(road));

  /* ---- ferries circling the island, cars on the bridges ---- */
  const hull = rgb('#e9f0f3'), parts = [[0, .4, 0, 7, 3.4, 26, hull, PLAIN], [0, 3.4, -1, 5.6, 2.8, 17, hull, PLAIN], [0, 3.5, -1, 5.8, .9, 15.5, rgb('#ffe2a8'), LIGHT], [0, 6, 2, 3.6, 2.2, 5, rgb('#ff6410'), PLAIN]];
  // Two lanes each way: vans, lorries and buses keep to the outer one, cars overtake on the inner one. The same models drive through the city.
  const paint = ['#e9f0f3', '#ff6410', '#2b7fd0', '#c42b2b', '#59707f', '#f2c21c', '#1c2226', '#8fa9a0', '#6a2f5c'], pick = rng(451), cars = Array.from({ length: 72 }, (_, i) => {
    const fast = i >> 2 & 1, n = i >> 3, chance = pick(), kind = fast || chance < .4 ? 0 : chance < .78 ? 1 : 2, model = pick() * MODELS[kind].length | 0, c = paintOf(kind, model, kind === 2 ? '#ffffff' : paint[pick() * paint.length | 0]);
    return { side: i % 2 ? 1 : -1, lane: i % 4 < 2 ? 1 : -1, out: fast ? 1.85 : 5, v: fast ? 21 : 14.5, s: n * 50 + pick() * 22, kind, model, rgb: rgb(c), far: c };
  });
  const boats = Array.from({ length: 9 }, (_, i) => ({ r: [560, 610, 655][i % 3], a: i / 9 * TAU + R(), v: (i % 2 ? 1 : -1) * (7 + R() * 5) }));
  const spec = (list, tint) => list.map(([x, y, z, w, h, d, c, kind]) => ({ p: [x, y, z], s: [w, h, d], c: c || tint, kind }));
  const fleet = boxes(boats.flatMap(() => spec(parts)), G.uEra), rough = [0, 1, 2].map(k => autos.rough(k, cars.filter(c => c.kind === k))), heads = new Beams(cars.length), lamp = new THREE.Color('#fff2d0'), nose = v3(), where = v3(); scene.add(...rough, heads.mesh);
  [0, 1, 2].forEach(k => cars.filter(c => c.kind === k).forEach((c, i) => c.i = i));
  scene.add(fleet);
  const boat = new THREE.Matrix4(), part = new THREE.Matrix4(), turn = new THREE.Quaternion(), up = v3(0, 1, 0), at = v3(), one = v3(1, 1, 1);
  const shape = list => list.map(([x, y, z, w, h, d]) => new THREE.Matrix4().makeScale(w, h, d).setPosition(x, y, z)), local = shape(parts);
  const trails = new Trails(scene, cars.map(({ kind }) => { const w = [.62, .7, .95][kind]; return [[-w, .8, .13], [w, .8, .13]]; }), 24);
  return (t, cam) => {
    fleet.visible = life.air > 0;
    boats.forEach(({ r, a, v }, i) => {
      const q = a + t * v / r;
      at.set(Math.sin(q) * r, -.9 + Math.sin(t * .7 + i) * .15, Math.cos(q) * r);
      boat.compose(at, turn.setFromAxisAngle(up, q + (v > 0 ? 1 : -1) * Math.PI / 2), one);
      if (i >= boats.length * life.air) boat.makeScale(0, 0, 0);
      local.forEach((m, k) => fleet.setMatrixAt(i * parts.length + k, part.multiplyMatrices(boat, m)));
    });
    const near = Math.abs(cam.x) > 260;
    cars.forEach(({ side, lane, s, v, out, kind, model, i: n, rgb }, i) => {
      const run = (s + t * v) % 451, x = side * (lane > 0 ? 400 + run : 851 - run), east = side * lane, gone = blurred() || i >= cars.length * life.cars;
      at.set(x, 12.06, (side > 0 ? 42 : -126) + east * out); // keep right
      boat.compose(at, turn.setFromAxisAngle(up, east * Math.PI / 2), one); nose.set(east, -.05, 0);
      heads.set(i, where.copy(at).addScaledVector(nose, 2.1).setY(12.7), nose, 13, .25, 1.7, lamp, gone ? 0 : .16 * G.uLamp.value);
      if (gone || near && at.distanceToSquared(cam) < 8100 && autos.fine.put(kind, model, boat, rgb)) boat.makeScale(0, 0, 0);
      rough[kind].setMatrixAt(n, boat);
    });
    fleet.instanceMatrix.needsUpdate = true; for (const m of rough) m.instanceMatrix.needsUpdate = true; heads.done();
    if (!trails.begin()) return;
    cars.forEach(({ side, lane, s, v, out }, i) => {
      if (i >= cars.length * life.cars) return trails.hide(i);
      const run = (s + t * v) % 451, east = side * lane;
      trails.put(i, (q, o) => { if (q < 0) return false; o.x = side * (lane > 0 ? 400 + q : 851 - q); o.y = 12.06; o.z = (side > 0 ? 42 : -126) + east * out; o.a = east * Math.PI / 2; }, run, v * SPAN);
    });
    trails.done();
  };
}
