// Weight. What the air, the dust and the camera do when something heavy lands: a front that runs out square to the blow, strokes that go on the way
// it was going, dust that rolls away and hangs, and a camera that is pushed and swings back. It grows and fades and never flashes; with softer
// light shows it is paler and the camera stays where it is.
import * as THREE from 'three';
import { clamp } from './core.js';

const V = THREE.Vector3, FRONTS = 14, PUFFS = 90, Z = new V(0, 0, 1);
const VERT = 'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
// kind 0: the front, seen square to the blow. kind 1: strokes along the blow, from the left edge to the right.
const FRAG = `uniform float u,kind,pale,seed;uniform vec3 col;varying vec2 q;float h(float n){return fract(sin(n*78.23+seed)*4375.5);}
 void main(){float a=0.,grow=1.-pow(max(0.,1.-u),3.),in_=smoothstep(0.,.1,u),go=pow(max(0.,1.-u),1.5);
  if(kind<.5){float r=length(q),w=atan(q.y,q.x)/6.2832+.5,j=floor(w*26.),k=h(j),R=grow*.9,edge=mix(.05,.16,u);a=smoothstep(edge,0.,abs(r-R))*(.55+.45*h(floor(w*60.)))*.7;a+=smoothstep(R,R*.3,r)*.1;float l=abs(fract(w*26.)-.5);a+=smoothstep(.32,0.,l)*step(.45,k)*smoothstep(R*(.35+.3*k),R*.75,r)*smoothstep(R*(1.02+.1*k),R*.8,r)*.8;}
  else{float x=q.x+.5,y=q.y*2.,n=floor((y*.5+.5)*15.),k=h(n),l=abs(fract((y*.5+.5)*15.)-.5),spread=mix(.25,1.,x),head=grow*(.45+.55*k),tail=max(0.,u*1.35-.3)*(.5+.5*k);a=smoothstep(.45,.08,l)*step(.3,k)*smoothstep(head,head-.16,x)*smoothstep(tail-.05,tail+.12,x)*smoothstep(spread,spread*.6,abs(y))*.9;}
  a*=in_*go*pale;if(a<.004)discard;gl_FragColor=vec4(col*a,1.);}`;

export function createCrash({ add, soft, floor }) {
  const plane = new THREE.PlaneGeometry(2, 2), strip = new THREE.PlaneGeometry(1, 1), tmp = new V(), side = new V(), M = new THREE.Matrix4(), X = new V(), Y = new V();
  const fronts = Array.from({ length: FRONTS }, () => { const u = { u: { value: 0 }, kind: { value: 0 }, pale: { value: 1 }, seed: { value: 0 }, col: { value: new THREE.Color() } }, m = new THREE.Mesh(plane, new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); m.visible = false; m.frustumCulled = false; m.renderOrder = 6; add(m); return { m, u, t: 0, long: 0, wait: 0, size: 1, d: new V(0, 0, 1), kind: 0 }; }); let fn = 0;
  const state = new THREE.InstancedBufferAttribute(new Float32Array(PUFFS * 4), 4), tone = new THREE.InstancedBufferAttribute(new Float32Array(PUFFS * 4), 4), puffG = new THREE.InstancedBufferGeometry(); puffG.index = plane.index; puffG.setAttribute('position', plane.attributes.position); puffG.setAttribute('at', state); puffG.setAttribute('tone', tone); puffG.instanceCount = PUFFS;
  const puffM = new THREE.Mesh(puffG, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'attribute vec4 at,tone;varying vec2 q;varying vec4 c;void main(){q=position.xy;c=tone;vec4 p=viewMatrix*vec4(at.xyz,1.);p.xy+=position.xy*at.w;c.a*=smoothstep(.7,2.2,-p.z);gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec2 q;varying vec4 c;void main(){float r=length(q+.12*sin(q.yx*7.+c.r*40.));float a=smoothstep(1.,.15,r)*c.a;if(a<.004)discard;gl_FragColor=vec4(c.rgb*(.8+.3*q.y),a);}' })); puffM.frustumCulled = false; puffM.visible = false; puffM.renderOrder = 5; add(puffM);
  const puffs = Array.from({ length: PUFFS }, () => ({ p: new V(), v: new V(), t: 0, long: 1, size: 1, k: 1, g: .3 })); let pn = 0; const kick = new V(), kv = new V();

  function front(p, d, size, col, long, kind = 0, wait = 0) { const f = fronts[fn++ % FRONTS]; f.t = 0; f.long = long; f.wait = wait; f.size = size; f.kind = kind; f.d.copy(d).normalize(); f.m.position.copy(p); f.m.geometry = kind ? strip : plane; f.u.kind.value = kind; f.u.seed.value = Math.random() * 9; f.u.pale.value = soft() ? .4 : 1; f.u.col.value.set(col); }
  // n puffs that roll out from p along the ground, or with d.
  function dust(p, n, { speed = 3, size = 1, d = null, up = .8, long = 1, dark = .3 } = {}) { for (let i = 0; i < n; i++) { const o = puffs[pn++ % PUFFS], w = Math.random() * 6.283, e = .4 + Math.random() * .8; o.p.copy(p); o.p.x += Math.sin(w) * .25; o.p.z += Math.cos(w) * .25; o.p.y += .15; o.v.set(Math.sin(w) * speed * e, up * Math.random(), Math.cos(w) * speed * e); if (d) o.v.addScaledVector(d, speed * (.4 + Math.random())); o.t = o.long = long * (.6 + Math.random() * .7); o.size = size * (.35 + Math.random() * .4); o.k = .34 * (.6 + Math.random() * .5); o.g = dark * (.85 + Math.random() * .3); } }
  return {
    front, dust,
    // A blow lands at p, going d. k: how heavy (1 is a good punch, 3 the end of a film). ground: the height of the floor under it, for the dust.
    hit(p, d, k = 1, { col = '#ffd9a0', ground = true } = {}) {
      front(p, d, .35 + .6 * k, col, .2 + .09 * k); if (k > .7) front(p, d, .9 + 1.15 * k, col, .2 + .07 * k, 1); if (k > 1.7) front(tmp.copy(p).addScaledVector(d, .35 * k), d, .9 * k, '#fff3e0', .5, 0, .06);
      if (ground && k > 1.1) { const f = floor(p); if (p.y - f < 3.5) dust(tmp.copy(p).setY(f), Math.round(4 * k), { speed: 1.6 + 1.5 * k, size: .6 + .4 * k, d: side.copy(d).setY(0) }); } this.punch(d, .05 * k);
    },
    // Something heavy meets the ground.
    land(p, k = 1) { const f = tmp.copy(p); f.y = floor(p) + .06; dust(f, Math.round(7 * k), { speed: 2.6 + 2 * k, size: .7 + .5 * k, long: 1.2 }); front(f, side.set(0, 1, 0), 1 + 1.7 * k, '#d8c8ac', .35 + .12 * k); this.punch(side.set(0, -1, 0), .06 * k); },
    // A body leaves with this speed: one front behind it, and a second one a moment later further on.
    launch(p, v, k = 1) { const l = v.length(); if (l < 4) return; side.copy(v).divideScalar(l); front(p, side, .8 + .7 * k, '#ffe9cc', .34); front(p, side, 1.3 + 1.5 * k, '#ffd9a0', .3, 1); front(tmp.copy(p).addScaledVector(v, .07), side, .55 + .5 * k, '#ffe9cc', .36, 0, .07); this.punch(side, .05 * k); },
    // Feet that dig in while a body is pushed back. dt: the time that has passed.
    skid(p, v, dt, k = 1) { if (Math.random() < dt * 34) dust(tmp.set(p.x, floor(p), p.z), 1, { speed: .8, size: .55 + .45 * k, d: side.copy(v).multiplyScalar(-.05), up: .7 }); },
    // Where a beam meets a body: strokes past it and light that is thrown back.
    splash(p, d, w, col) { front(p, d, .9 + w * 1.1, col, .24); front(p, d, 1.4 + w * 2, col, .24, 1); if (Math.random() < .5) front(p, side.copy(d).multiplyScalar(-1).add(tmp.set(Math.random() - .5, Math.random() * .8, Math.random() - .5)), .8 + w, col, .26, 1); },
    // The camera goes along with the blow and swings back.
    punch(d, k) { if (!soft()) { kv.addScaledVector(d, Math.min(.22, k) * 24); kv.clampLength(0, 5); } },
    camera(cam) { cam.position.add(kick); },
    draw(dt, r, cam) {
      const h = Math.min(.03, r); kv.addScaledVector(kick, -420 * h).multiplyScalar(Math.exp(-h * 26)); kick.addScaledVector(kv, h).clampLength(0, .16);
      for (const f of fronts) { f.m.visible = f.t < f.long && f.wait <= 0; if (f.wait > 0) { f.wait -= dt; continue; } if (f.t >= f.long) continue; f.t += dt; f.u.u.value = clamp(f.t / f.long, 0, 1); if (f.kind) { X.copy(f.d); tmp.copy(cam.position).sub(f.m.position); Y.crossVectors(tmp, X); if (Y.lengthSq() < 1e-4) Y.set(0, 1, 0); Y.normalize(); side.crossVectors(X, Y); M.makeBasis(X, Y, side); f.m.quaternion.setFromRotationMatrix(M); f.m.scale.set(f.size, f.size * .62, 1); f.at ||= new V(); if (!(f.t > dt * 1.5)) f.at.copy(f.m.position); f.m.position.copy(f.at).addScaledVector(X, f.size * .5); } else { f.m.quaternion.setFromUnitVectors(Z, f.d); f.m.scale.setScalar(f.size); } }
      let any = false; puffs.forEach((o, i) => { if (o.t <= 0) return state.setXYZW(i, 0, -900, 0, 0); any = true; o.t -= dt; const e = Math.exp(-dt * 3.2); o.v.x *= e; o.v.z *= e; o.v.y *= Math.exp(-dt * 1.4); o.p.addScaledVector(o.v, dt); const u = 1 - clamp(o.t / o.long, 0, 1); state.setXYZW(i, o.p.x, o.p.y + o.size * .4, o.p.z, o.size * (.6 + 1.9 * (1 - (1 - u) ** 2))); tone.setXYZW(i, o.g, o.g * .95, o.g * .88, o.k * Math.min(1, u * 9) * (1 - u) ** 1.3); }); if (any || puffM.visible) state.needsUpdate = tone.needsUpdate = true; puffM.visible = any;
    },
    clear() { for (const f of fronts) { f.t = f.long = f.wait = 0; f.m.visible = false; } for (const o of puffs) o.t = 0; puffM.visible = false; kick.set(0, 0, 0); kv.set(0, 0, 0); }
  };
}
