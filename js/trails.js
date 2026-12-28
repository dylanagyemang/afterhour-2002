// Long-exposure light trails. When time runs fast, traffic and trains turn into streaks along their own routes:
// white where they come towards you, red where they go away.
import * as THREE from 'three';
import { clamp, rgb } from './core.js';

export const streak = { k: 0, soft: 0 }; // k: 0 normal vehicles, 1 only trails. soft: Softer light shows
export const blurred = () => streak.k > .55; // the vehicles themselves disappear about halfway
export const SPAN = 9; // seconds of city time that one trail covers
const WHITE = [1, .93, .8];

// lanes: per vehicle, a list of [offset to the side, height, half width, colour]. No colour means white and red.
export class Trails {
  constructor(scene, lanes, seg = 24) {
    const all = lanes.flat(), n = all.length, V = (seg + 1) * 2; let at = 0;
    this.first = lanes.map(l => { const f = at; at += l.length; return f; }); this.lanes = lanes; this.seg = seg; this.pts = new Float32Array((seg + 1) * 6);
    const pos = this.pos = new Float32Array(n * V * 3), dir = this.dir = new Float32Array(n * V * 3), kind = new Float32Array(n * V * 4), tint = new Float32Array(n * V * 4), ix = [];
    all.forEach(([side, up, w, c], i) => {
      for (let j = 0; j <= seg; j++) for (const e of [0, 1]) { const v = i * V + j * 2 + e; kind.set([e * 2 - 1, side, up, w], v * 4); tint.set([...(c ? rgb(c) : WHITE), c ? 1 : 0], v * 4); }
      for (let j = 0; j < seg; j++) { const a = i * V + j * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    });
    const g = new THREE.BufferGeometry(); g.setIndex(ix);
    for (const [k, a, s] of [['position', pos, 3], ['aDir', dir, 3], ['aKind', kind, 4], ['aTint', tint, 4]]) g.setAttribute(k, new THREE.BufferAttribute(a, s));
    g.attributes.position.setUsage(THREE.DynamicDrawUsage); g.attributes.aDir.setUsage(THREE.DynamicDrawUsage);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { gain: this.gain = { value: 0 } },
      vertexShader: `attribute vec3 aDir;attribute vec4 aKind,aTint;varying vec3 vC;varying float vX,vT;
        void main(){ // aDir: heading x and z, then how far back along the trail
          vec3 h=vec3(aDir.x,0.,aDir.y),w=(modelMatrix*vec4(position,1.)).xyz,p=w+vec3(h.z,0.,-h.x)*aKind.y+vec3(0.,aKind.z,0.),to=cameraPosition-p;
          float d=length(to);
          p+=normalize(cross(h,to)+1e-5)*aKind.x*(aKind.w*1.7+d*.0021); // a soft halo, and never too thin to see
          float facing=smoothstep(-.12,.12,dot(h,to)/max(d,.1));
          vC=mix(mix(vec3(1.,.09,.035),aTint.rgb,facing),aTint.rgb,aTint.a)*exp(-d*.0008)*smoothstep(1.5,7.,d);
          vX=aKind.x;vT=aDir.z;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `uniform float gain;varying vec3 vC;varying float vX,vT;
        void main(){float x=1.-abs(vX);gl_FragColor=vec4(vC*gain*(x*x*.6+smoothstep(.4,.85,x)*.85)*smoothstep(0.,.04,vT)*(1.-smoothstep(.55,1.,vT)),1.);}`
    }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; this.mesh.visible = false; scene.add(this.mesh);
  }
  // Call once a frame. False means there is nothing to draw.
  begin() { this.gain.value = streak.k * (streak.soft ? .55 : 1); return this.mesh.visible = streak.k > .01; }
  // path(s, o) fills o with x, y, z and a (heading) at distance s, or returns false where the route is out of sight.
  // way is 1 or -1, the direction of travel. Points sit at fixed places on the route, so the streak does not swim.
  put(id, path, s, len, way = 1) {
    const { seg, pts, pos, dir } = this, u = s * way, step = len / (seg - 1), base = Math.floor(u / step), span = Math.max(.01, len * streak.k), end = u - span;
    let good = -1, n = 0;
    for (let j = 0; j <= seg; j++) {
      const q = Math.max(end, j ? (base - j + 1) * step : u), i = j * 6; let ok = path(q * way, O) !== false;
      if (ok && good >= 0 && Math.hypot(O.x - pts[good * 6], O.z - pts[good * 6 + 2]) > (j - good) * step * 1.5 + 2) ok = false; // jumped through a loop gate
      if (ok) {
        const a = O.a + (way < 0 ? Math.PI : 0); pts[i] = O.x; pts[i + 1] = O.y; pts[i + 2] = O.z; pts[i + 3] = Math.sin(a); pts[i + 4] = Math.cos(a); pts[i + 5] = clamp((u - q) / span, 0, 1);
        if (good < 0) for (let b = 0; b < j; b++) pts.copyWithin(b * 6, i, i + 6);
        good = j; n++;
      } else if (good >= 0) pts.copyWithin(i, good * 6, good * 6 + 6);
    }
    const V = (seg + 1) * 2;
    for (let l = 0, f = this.first[id]; l < this.lanes[id].length; l++) {
      let v = (f + l) * V * 3;
      for (let j = 0; j <= seg; j++) for (let e = 0; e < 2; e++, v += 3) {
        const i = n ? j * 6 : 0; pos[v] = n ? pts[i] : 0; pos[v + 1] = n ? pts[i + 1] : -99; pos[v + 2] = n ? pts[i + 2] : 0; dir[v] = pts[i + 3]; dir[v + 1] = pts[i + 4]; dir[v + 2] = pts[i + 5];
      }
    }
  }
  hide(id) { this.put(id, () => false, 0, 1); }
  done() { this.mesh.geometry.attributes.position.needsUpdate = this.mesh.geometry.attributes.aDir.needsUpdate = true; }
}
const O = {};
