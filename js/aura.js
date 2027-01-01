// Power you can see: the flame round somebody who gathers strength or flies without a pack, the streak it leaves behind, and the ball of
// fire when it all goes off at once. Everything here swells and fades slowly. Nothing flashes.
import * as THREE from 'three';
import { clamp, lerp } from './core.js';

const V = THREE.Vector3, UP = new V(0, 1, 0), COL = c => c instanceof THREE.Color ? c : new THREE.Color(c);
export const NOISE = 'float h1(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}';
export const MIX = { transparent: true, depthWrite: false, side: THREE.DoubleSide, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }; // half added and half laid over, so that it shows by day as well

/* ---------- the rainbow ---------- */
// One exhaust has every colour. h: how far round, 1 is a whole turn. Shaders with `rain` at 1 run the colours along what they draw; anything
// that can only have one colour takes `c`, which drifts slowly through them all.
export const RAIN = { t: { value: 0 }, c: Object.assign([[1, 0, 0], [1, .6, .6]], { rain: true }), turn(dt) { this.t.value = (this.t.value + dt) % 64; const h = this.t.value; for (let i = 0; i < 3; i++) { const f = o => (.5 + .5 * Math.cos(6.2832 * (h + o + [0, .67, .33][i]))) ** 2; this.c[0][i] = .03 + .92 * f(0); this.c[1][i] = .45 + .55 * f(.08); } } };
export const HUES = 'uniform float rain,rt;vec3 hue(float h){vec3 c=.5+.5*cos(6.2832*(h+vec3(0.,.67,.33)));return .03+.92*c*c;}';
const RB = () => ({ rain: { value: 0 }, rt: RAIN.t }), dye = (u, c0, c1, rain) => { u.c0.value.copy(COL(c0)); u.c1.value.copy(COL(c1)); u.rain.value = rain ? 1 : 0; };

/* ---------- the flame ---------- */
// A square that faces the camera. On it the body is a line from the feet to the head, and the flame is everything that line sweeps over when it is
// blown along `wind`: round and close where the air comes from, running out into tongues where it goes. Wind is straight up for somebody who
// stands, and back along the way you came for somebody who flies, so there is never a wrong end, only a flame that swings round.
const flameG = new THREE.PlaneGeometry(2, 2);
export class Flame {
  constructor() {
    this.k = 0; this.axis = UP.clone(); this.wind = new V(0, 1, 0); this.run = 0; this.t = Math.random() * 50; this.g = new THREE.Mesh(flameG, new THREE.ShaderMaterial({ ...MIX, uniforms: { ...RB(), k: { value: 0 }, run: { value: 0 }, r: { value: .5 }, t: { value: 0 }, a: { value: new THREE.Vector2() }, w: { value: new THREE.Vector2() }, n: { value: new THREE.Vector2(0, 1) }, o: { value: new THREE.Vector3() }, c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() } },
      vertexShader: 'uniform vec3 o;varying vec2 q,e;void main(){e=position.xy;q=position.xy*o.z+o.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', // q: metres from the middle of the body
      fragmentShader: NOISE + HUES + `uniform float k,run,r,t;uniform vec2 a,w,n;uniform vec3 c0,c1;varying vec2 q,e;
        float body(vec2 p){float l=dot(a,a);return length(p-a*(l>1e-5?clamp(dot(p,a)/l,-1.,1.):0.));}
        float at(vec2 v,float s){return body(q-v*s)/(r*(.16+.84*pow(max(0.,1.-s),.8)));}
        void main(){float side=dot(q,vec2(n.y,-n.x)),L=length(w),g=mix(length(q),dot(q,n),smoothstep(.15,.8,L)); // side: across the wind, g: along it
          vec2 v=w*(.5+.42*ns(vec2(side*2.6+7.,t*.9))+.3*ns(vec2(side*6.5,t*1.6))); // every tongue has a length of its own
          float f=1e3,S=0.;for(int i=0;i<9;i++){float s=float(i)/8.,d=at(v,s);if(d<f){f=d;S=s;}}
          float h=.0625;for(int i=0;i<4;i++){float s0=max(0.,S-h),s1=min(1.,S+h),d0=at(v,s0),d1=at(v,s1);if(d0<f){f=d0;S=s0;}if(d1<f){f=d1;S=s1;}h*=.5;}
          if(f>4.)discard;
          float lick=ns(vec2(side*3.2,g*1.15-run))*.6+ns(vec2(side*7.+4.,g*2.1-run*1.7))*.4;f+=(lick-.5)*(.34+.8*S);
          float in_=smoothstep(1.08,.62,f),rim=in_*smoothstep(.3,.92,f),far=smoothstep(.9,2.4,body(q)/r),fade=1.-smoothstep(.35,1.,S)*.8;
          float streak=smoothstep(.42,.72,lick),halo=exp(-max(0.,f-.75)*2.1)*(1.-in_)*.2*(1.-.6*S);
          float o=clamp((in_*(.13+far*(.26+.5*streak))+rim*(.34+.4*lick))*fade+halo,0.,.9)*k*(1.-smoothstep(.82,1.,max(abs(e.x),abs(e.y))));
          float hot=clamp(rim*lick*1.25+far*streak*(1.-S*.6)*.8,0.,1.);
          vec3 lo=c0,hi=c1;if(rain>.5){lo=hue(g*.24+.08*side-rt);hi=mix(lo,vec3(1.),.45);}gl_FragColor=vec4(mix(lo,hi,hot)*o*1.4,o*.5);}` })); this.g.frustumCulled = false; this.g.renderOrder = 6; this.g.matrixAutoUpdate = false; this.g.visible = false;
  }
  tint(c0, c1, rain = false) { dye(this.g.material.uniforms, c0, c1, rain); }
  // p: the feet, h and r: how tall and wide the body is, k: how strong, v: how it moves. axis: from the feet to the head, if that is not straight up.
  show(dt, p, h, r, k, v, cam, soft = false, axis = UP) {
    this.k += (k - this.k) * (1 - Math.exp(-dt * (k > this.k ? 7 : 4))); this.axis.lerp(axis, 1 - Math.exp(-dt * 16)); if (this.axis.lengthSq() < .01) this.axis.copy(axis); this.axis.normalize();
    const s = v ? v.length() : 0, on = clamp((s - 3) / 13, 0, 1), go = on * on * (3 - 2 * on), fast = clamp((s - 20) / 60, 0, 1), big = .85 + .25 * Math.min(1.6, this.k);
    wish.copy(UP).multiplyScalar(h * .75 * big * (1 - go)); if (s > .1) wish.addScaledVector(v, -go * h * lerp(1.15, 2.3, fast) / s); this.wind.lerp(wish, 1 - Math.exp(-dt * 7));
    this.g.visible = this.k > .015; if (!this.g.visible) return; const pace = (soft ? .55 : 1.1) * (1 + this.k * .4); this.t = (this.t + dt * pace) % 512; this.run = (this.run + dt * pace * (1.9 + 3 * fast) + 512) % 512;
    mid.copy(p); mid.y += h * .5; look.copy(cam.position).sub(mid).normalize(); side.set(1, 0, 0).applyQuaternion(cam.quaternion); up.crossVectors(look, side).normalize(); side.crossVectors(up, look).normalize();
    const u = this.g.material.uniforms, R = Math.max(r * 1.05, h * .27) * big, w = u.w.value.set(this.wind.dot(side), this.wind.dot(up)), l = w.length(); u.a.value.set(this.axis.dot(side), this.axis.dot(up)).multiplyScalar(h * .4); if (l > .12) u.n.value.copy(w).divideScalar(l);
    const half = h * .4 + R * 2.1 + l * .62; u.o.value.set(w.x * .55, w.y * .55, half); u.r.value = R; u.k.value = Math.min(1.25, this.k) * (soft ? .6 : 1); u.t.value = this.t; u.run.value = this.run;
    mid.addScaledVector(side, w.x * .55).addScaledVector(up, w.y * .55); this.g.matrix.makeBasis(tmpA.copy(side).multiplyScalar(half), tmpB.copy(up).multiplyScalar(half), look).setPosition(mid); this.g.matrixWorldNeedsUpdate = true;
  }
  hide() { this.k = 0; this.g.visible = false; }
}
const wish = new V(), side = new V(), look = new V(), up = new V(), mid = new V(), tmpA = new V(), tmpB = new V();

/* ---------- the streak ---------- */
const N = 60, LIFE = .6; // points, and seconds until one has faded
export class Wake {
  constructor() {
    const g = new THREE.BufferGeometry(), at = [], ix = []; this.pos = new THREE.BufferAttribute(new Float32Array(N * 6), 3); this.lit = new THREE.BufferAttribute(new Float32Array(N * 4), 2); this.pos.usage = this.lit.usage = THREE.DynamicDrawUsage; for (let i = 0; i < N - 1; i++) { const b = i * 2; ix.push(b, b + 1, b + 3, b, b + 3, b + 2); } for (let i = 0; i < N; i++) at.push(-1, 1); g.setAttribute('position', this.pos); g.setAttribute('l', this.lit); g.setAttribute('s', new THREE.Float32BufferAttribute(at, 1)); g.setIndex(ix);
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...MIX, uniforms: { ...RB(), k: { value: 1 }, t: { value: 0 }, c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() } }, vertexShader: 'attribute vec2 l;attribute float s;varying vec3 q;varying float n;void main(){q=vec3(s,l);vec4 m=viewMatrix*vec4(position,1.);n=smoothstep(1.6,6.,-m.z);gl_Position=projectionMatrix*m;}',
      fragmentShader: NOISE + HUES + 'uniform float k,t;uniform vec3 c0,c1;varying vec3 q;varying float n;void main(){float s=ns(vec2(q.x*3.5+9.,q.z*.32)),f=ns(vec2(q.x*8.,q.z*.8-t*3.)),x=abs(q.x)/(.5+.6*s),w=smoothstep(1.,.1,x),a=q.y*n*k*w*(.5+.6*f)*.85;vec3 lo=c0,hi=c1;if(rain>.5){lo=hue(q.z*.03+q.x*.16-rt);hi=mix(lo,vec3(1.),.45);}gl_FragColor=vec4(mix(lo,hi,w*w*f*q.y*1.2)*a*1.4,a*.45);}' })); this.m.frustumCulled = false; this.m.renderOrder = 5; this.m.visible = false; this.list = []; this.run = 0;
  }
  tint(c0, c1, rain = false) { dye(this.m.material.uniforms, c0, c1, rain); }
  cut() { this.list.length = 0; this.m.visible = false; }
  // on: whether it is still being drawn. A jump of many metres becomes one straight streak.
  show(dt, p, on, wide, cam, soft) {
    const l = this.list; for (const q of l) q.a -= dt / LIFE; while (l.length && l.at(-1).a <= 0) l.pop();
    if (on) { const head = l[0], d = head ? head.p.distanceTo(p) : 0, gap = !head ? 0 : d > 4 ? 1.4 : Math.max(.35, d / Math.max(dt, .004) * LIFE / (N - 6)); if (!head || !this.was) { if (head && head.p.distanceTo(this.last) > 1) l.length = 0; l.unshift({ p: (this.last || p).clone(), a: 1, u: this.run }); this.was = on; if (l[0].p.distanceTo(p) > .3) this.show(0, p, on, wide, cam, soft); } else if (d >= gap) { const n = Math.min(N - 8, Math.ceil(d / Math.max(gap, d / (N - 8)))), from = head.p.clone(); for (let i = 1; i <= n; i++) l.unshift({ p: from.clone().lerp(p, i / n), a: 1, u: this.run += d / n }); } if (l.length > N - 1) l.length = N - 1; } this.was = on; (this.last ||= new V()).copy(p);
    this.m.visible = l.length > 1; if (!this.m.visible) return; this.m.material.uniforms.t.value += dt; this.m.material.uniforms.k.value = soft ? .55 : 1;
    for (let i = 0; i < N; i++) { const q = l[Math.min(i, l.length - 1)], a = l[Math.max(0, Math.min(i, l.length - 1) - 1)].p, b = l[Math.min(i + 1, l.length - 1)].p; side.copy(b).sub(a); look.copy(cam.position).sub(q.p); side.cross(look); if (side.lengthSq() < 1e-6) side.set(0, 1, 0); side.normalize().multiplyScalar(wide * (.25 + .75 * Math.sqrt(q.a)) * Math.min(1, .5 + i * .12)); this.pos.setXYZ(i * 2, q.p.x - side.x, q.p.y - side.y, q.p.z - side.z); this.pos.setXYZ(i * 2 + 1, q.p.x + side.x, q.p.y + side.y, q.p.z + side.z); const f = i < l.length - 1 ? q.a ** 1.4 : 0; this.lit.setXY(i * 2, f, q.u); this.lit.setXY(i * 2 + 1, f, q.u); } this.pos.needsUpdate = this.lit.needsUpdate = true;
  }
}

/* ---------- the ball of fire ---------- */
const ballG = new THREE.IcosahedronGeometry(1, 22);
export class Fire {
  constructor() {
    this.t = this.long = 0; this.m = new THREE.Mesh(ballG, new THREE.ShaderMaterial({ ...MIX, uniforms: { ...RB(), u: { value: 0 }, k: { value: 1 }, c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() } },
      vertexShader: 'uniform float u;varying vec3 q,n,e;float w(vec3 p){return sin(p.x*3.1+p.y*2.3)*sin(p.y*3.7-p.z*2.9)*sin(p.z*3.3+p.x*1.7);}void main(){q=position;vec3 p=position*(1.+.12*w(position*1.7+u*2.)+.07*w(position*4.-u*3.));vec4 m=modelViewMatrix*vec4(p,1.);n=normalMatrix*normal;e=-m.xyz;gl_Position=projectionMatrix*m;}',
      fragmentShader: NOISE + HUES + `uniform float u,k;uniform vec3 c0,c1;varying vec3 q,n,e;float n3(vec3 p){vec3 a=abs(normalize(q));a/=a.x+a.y+a.z;return ns(p.yz)*a.x+ns(p.xz+5.)*a.y+ns(p.xy+11.)*a.z;}
        void main(){vec3 p=q*4.-vec3(0.,u*2.4,0.);float f=n3(p)*.55+n3(p*2.3+3.)*.3+n3(p*5.3+u*3.)*.15,h=smoothstep(u*.72,u*.72+.2,f+.14),rim=pow(max(0.,1.-abs(dot(normalize(n),normalize(e)))),1.2),a=h*(.2+.75*rim)*pow(max(0.,1.-u),.7)*k;
          vec3 lo=c0,hi=c1;if(rain>.5){lo=hue(q.y*.45+f*.35-rt);hi=mix(lo,vec3(1.),.5);}vec3 c=mix(lo*.6,lo*1.1,smoothstep(.3,.5,f));c=mix(c,hi,smoothstep(.5,.72,f-u*.18));gl_FragColor=vec4(c*a*1.7,a*.75);}` })); this.m.frustumCulled = false; this.m.visible = false; this.m.renderOrder = 7;
  }
  go(p, R, long, c0, c1, rain = false) { this.t = 0; this.long = long; this.R = R; this.m.position.copy(p); this.m.rotation.y = Math.random() * 6; dye(this.m.material.uniforms, c0, c1, rain); }
  show(dt, soft) { this.m.visible = this.long > 0; if (!this.m.visible) return; this.t += dt; const u = this.t / this.long; if (u >= 1) { this.long = 0; this.m.visible = false; return; } this.m.scale.setScalar(this.R * (.08 + .92 * (1 - (1 - u) ** 3))); const q = this.m.material.uniforms; q.u.value = u; q.k.value = (soft ? .45 : .95) * Math.min(1, u * 12); }
}

/* ---------- the storm round somebody who gathers strength ---------- */
// Ribbons of light that wind up round the body and draw in, and a glow on the ground that runs towards the feet. k: how strong, in: 0 wide, 1 close.
const coilG = new THREE.CylinderGeometry(1, 1, 1, 64, 24, true).translate(0, .5, 0), poolG = new THREE.CircleGeometry(1, 64).rotateX(-Math.PI / 2);
export class Storm {
  constructor() {
    const u = this.u = { ...RB(), k: { value: 0 }, t: { value: 0 }, c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() } }, make = (g, vertexShader, main) => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...MIX, uniforms: u, vertexShader, fragmentShader: NOISE + HUES + 'uniform float k,t;uniform vec3 c0,c1;varying vec2 q;varying vec3 n,e;void main(){vec3 lo=c0,hi=c1;float a=0.,w=0.;' + main + 'if(rain>.5){lo=hue(q.x+q.y*.3-rt);hi=mix(lo,vec3(1.),.45);}a=clamp(a,0.,.95);gl_FragColor=vec4(mix(lo,hi,w)*a*1.6,a*.55);}' })); m.renderOrder = 6; m.frustumCulled = false; return m; };
    this.coil = make(coilG, 'uniform float t;varying vec2 q;varying vec3 n,e;void main(){q=uv;vec3 p=position;float r=.62+.5*pow(max(0.,1.-uv.y),2.)+.3*uv.y*uv.y+.05*sin(uv.y*9.-t*2.+uv.x*12.566);p.xz*=r;vec4 m=modelViewMatrix*vec4(p,1.);n=normalMatrix*normal;e=-m.xyz;gl_Position=projectionMatrix*m;}',
      'float s=q.x*3.+q.y*1.35-t*.55,b=abs(fract(s)-.5)*2.,h=ns(vec2(q.x*24.,q.y*5.-t*1.6)),th=.16+.16*h;w=smoothstep(th*.5,0.,1.-b);a=(smoothstep(th*2.,0.,1.-b)*.75+smoothstep(.62,.9,ns(vec2(q.x*40.,q.y*2.2-t*2.4)))*.28)*smoothstep(0.,.1,q.y)*pow(max(0.,1.-q.y),.9)*k;');
    this.pool = make(poolG, 'varying vec2 q;varying vec3 n,e;void main(){q=position.xz;n=e=vec3(0.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      'float r=length(q),g=atan(q.y,q.x),f=ns(vec2(g*4.5+20.,r*3.+t*1.7))*.6+ns(vec2(g*13.+60.,r*5.+t*2.6))*.4,j=smoothstep(3.1,2.7,abs(g));w=smoothstep(.45,.8,f)*(1.-r);a=(pow(max(0.,1.-r),1.6)*.5+smoothstep(.42,.75,f)*(1.-r)*mix(.4,.7,j))*k;'); this.g = new THREE.Group(); this.g.add(this.coil, this.pool); this.g.visible = false; this.k = 0; this.near = 0;
  }
  tint(c0, c1, rain = false) { dye(this.u, c0, c1, rain); }
  // floor: how far below the feet the ground is
  show(dt, p, k, near, floor, soft) {
    this.k += (k - this.k) * (1 - Math.exp(-dt * (k > this.k ? 5 : 3))); this.g.visible = this.k > .015; if (!this.g.visible) return; this.near += (near - this.near) * (1 - Math.exp(-dt * 4)); this.u.t.value = (this.u.t.value + dt * (soft ? .6 : 1.2) * (1 + this.k)) % 400; this.u.k.value = this.k * (soft ? .55 : 1);
    const r = lerp(2.5, 1.15, this.near), h = 2.2 + 2.3 * this.k; this.g.position.copy(p); this.coil.scale.set(r, h, r); this.pool.visible = floor < 2.5; this.pool.position.y = .06 - floor; this.pool.scale.setScalar(2.2 + 2.6 * this.k);
  }
  hide() { this.k = 0; this.g.visible = false; }
}

/* ---------- a shockwave that is held ---------- */
// A bubble of force round somebody, cut off flat where it presses against another one. n, at: the plane between them. side: 1 before it, -1 behind it.
const shellG = new THREE.SphereGeometry(1, 48, 32);
export class Dome {
  constructor() {
    this.k = 0; const u = this.u = { ...RB(), k: { value: 0 }, t: { value: 0 }, R: { value: 1 }, n: { value: new THREE.Vector3() }, at: { value: new THREE.Vector3() }, c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() } };
    this.g = new THREE.Mesh(shellG, new THREE.ShaderMaterial({ ...MIX, uniforms: u, vertexShader: 'varying vec3 q,w,m,e;void main(){q=position;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;m=normalize(mat3(modelMatrix)*normal);e=cameraPosition-p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: NOISE + HUES + `uniform float k,t,R;uniform vec3 n,at,c0,c1;varying vec3 q,w,m,e;void main(){float s=dot(at-w,n);if(s<0.)discard;
        vec3 a3=abs(q);vec2 c=vec2(q.x+q.z*.7,q.y);float f=ns(c*4.5+vec2(t*.5,-t*1.3))*.6+ns(c*11.+vec2(-t*.8,-t*2.1))*.4,rim=pow(max(0.,1.-abs(dot(normalize(m),normalize(e)))),2.2),edge=exp(-s*3.4/max(.5,R*.5)),line=smoothstep(.46,.5,f)*smoothstep(.58,.52,f);
        float a=clamp(.05+rim*(.42+.5*f)+edge*(.35+.75*f)+line*(.16+.4*edge),0.,.92)*k;vec3 lo=c0,hi=c1;if(rain>.5){lo=hue(q.y*.4+f*.25-rt);hi=mix(lo,vec3(1.),.5);}
        gl_FragColor=vec4(mix(lo,hi,clamp(edge*.75+line*.6+rim*f*.4,0.,1.))*a*1.35,a*.42);}` })); this.g.frustumCulled = false; this.g.renderOrder = 7; this.g.visible = false;
  }
  tint(c0, c1, rain = false) { dye(this.u, c0, c1, rain); }
  show(dt, p, R, side, n, at, k, soft) { const u = this.u; this.k = k; this.g.visible = k > .01; this.g.position.copy(p); this.g.scale.setScalar(R); u.R.value = R; u.n.value.copy(n).multiplyScalar(side); u.at.value.copy(at); u.k.value = k * (soft ? .5 : .95); u.t.value = (u.t.value + dt * (soft ? .5 : 1)) % 400; }
  // Let go: it widens and thins out.
  fade(dt) { if (!this.g.visible) return; this.k -= dt * 3.2; if (this.k <= 0) return this.hide(); this.g.scale.multiplyScalar(1 + dt * 5); this.u.k.value = Math.min(this.u.k.value, this.k); }
  hide() { this.k = 0; this.g.visible = false; }
}

/* ---------- how a body holds itself ---------- */
// Fists at the hips, knees bent, everything shaking a little. tight: arms crossed and curled up, just before it goes off.
export function gather(q, u, t, tight = 0) {
  const s = Math.sin(t * 37) * .02 * u, k = tight; q.fill(0); q[0] = lerp(.32, -1.15, k) * u + s; q[3] = lerp(.32, -1.15, k) * u - s; q[1] = lerp(.62, -.42, k) * u; q[4] = -q[1]; q[2] = q[5] = lerp(-1.65, -2.1, k) * u; q[6] = lerp(-.62, -1, k) * u; q[8] = lerp(-.3, -.8, k) * u; q[7] = lerp(1.05, 1.6, k) * u; q[9] = lerp(.95, 1.5, k) * u; q[10] = lerp(-.2, -.36, k) * u; q[11] = lerp(.16, .55, k) * u; q[14] = .24 * u; q[15] = -.24 * u; q[16] = lerp(-.28, .35, k) * u; q[20] = q[21] = 1; q[24] = 1; q[25] = .35 * u + .3 * k;
}
// And everything flung wide as it does.
export function fling(q, u, t) { const s = Math.sin(t * 31) * .02; q.fill(0); q[0] = q[3] = -.3 * u + s; q[1] = 1.3 * u; q[4] = -1.3 * u; q[2] = q[5] = -.18; q[6] = -.22 * u; q[7] = .35 * u; q[8] = .12 * u; q[9] = .3 * u; q[11] = -.32 * u; q[14] = .3 * u; q[15] = -.3 * u; q[16] = -.45 * u; q[20] = 0; q[21] = 0; q[24] = 1; q[25] = u; }
