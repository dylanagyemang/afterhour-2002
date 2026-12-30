// Power you can see: the flame round somebody who gathers strength or flies without a pack, the streak it leaves behind, and the ball of
// fire when it all goes off at once. Everything here swells and fades slowly. Nothing flashes.
import * as THREE from 'three';
import { clamp, lerp } from './core.js';

const V = THREE.Vector3, UP = new V(0, 1, 0), COL = c => c instanceof THREE.Color ? c : new THREE.Color(c);
const NOISE = 'float h1(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}';
const MIX = { transparent: true, depthWrite: false, side: THREE.DoubleSide, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }; // half added and half laid over, so that it shows by day as well

/* ---------- the rainbow ---------- */
// One exhaust has every colour. h: how far round, 1 is a whole turn. Shaders with `rain` at 1 run the colours along what they draw; anything
// that can only have one colour takes `c`, which drifts slowly through them all.
export const RAIN = { t: { value: 0 }, c: Object.assign([[1, 0, 0], [1, .6, .6]], { rain: true }), turn(dt) { this.t.value = (this.t.value + dt) % 64; const h = this.t.value; for (let i = 0; i < 3; i++) { const f = o => (.5 + .5 * Math.cos(6.2832 * (h + o + [0, .67, .33][i]))) ** 2; this.c[0][i] = .03 + .92 * f(0); this.c[1][i] = .45 + .55 * f(.08); } } };
export const HUES = 'uniform float rain,rt;vec3 hue(float h){vec3 c=.5+.5*cos(6.2832*(h+vec3(0.,.67,.33)));return .03+.92*c*c;}';
const RB = () => ({ rain: { value: 0 }, rt: RAIN.t }), dye = (u, c0, c1, rain) => { u.c0.value.copy(COL(c0)); u.c1.value.copy(COL(c1)); u.rain.value = rain ? 1 : 0; };

/* ---------- the flame ---------- */
// A sheet that always turns to the camera and lies along the body, whichever way that points. Bright along its ragged edge and clear in the
// middle, where the body is. One end is round. The other runs out into tongues: over the head of somebody who stands, past the feet of somebody who flies.
const REACH = 3.6, flameG = new THREE.PlaneGeometry(2, 2); // half the sheet, in halves of the body
export class Flame {
  constructor() {
    this.k = 0; this.axis = UP.clone(); this.flow = 1; this.bend = this.run = 0; this.t = Math.random() * 50; this.g = new THREE.Mesh(flameG, new THREE.ShaderMaterial({ ...MIX, uniforms: { ...RB(), k: { value: 0 }, t: { value: 0 }, run: { value: 0 }, flow: { value: 1 }, bend: { value: 0 }, tail: { value: 2.3 }, c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() } }, vertexShader: 'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: NOISE + HUES + `uniform float k,t,run,flow,bend,tail;uniform vec3 c0,c1;varying vec2 q;
        void main(){float y=q.y*${REACH.toFixed(1)},end=y>0.?1.:-1.,far=abs(y),a=max(0.,flow*end),T=mix(1.12,tail,a),v=far/T,g=y*.8-run; // a: how much of a tail this end is
          float x=q.x*2.-bend*far*far/(1.+far)*a+(ns(vec2(g*1.6,3.))-.5)*.5*v*v*a,s=x<0.?7.:0.;
          float lick=ns(vec2(abs(x)*2.6+s,g*1.7))*.62+ns(vec2(abs(x)*5.5+s,g*3.4))*.38,rag=.88+(.34+.4*a*smoothstep(0.,.5,v))*(lick-.42);
          float cone=pow(max(0.,1.-v),.62)*(1.+.25*v),d=mix(length(vec2(x,v))/rag,abs(x)/max(cone*rag,.03),smoothstep(0.,1.,a));
          float tip=1.-a*(.42*ns(vec2(x*3.+20.,run*.9))+.16*ns(vec2(x*8.,run*1.6))),top=mix(1.,smoothstep(tip+.03,tip-.25,v),step(.001,a));
          float in_=smoothstep(1.1,mix(.72,.88,a),d)*top,soft=smoothstep(.2,1.,d),edge=in_*(mix(soft*soft*(.55+.7*lick),smoothstep(.5,1.,d),a)+.6*a*smoothstep(tip-.5,tip-.08,v)),vein=in_*smoothstep(.55,.85,lick)*.34*a*smoothstep(.15,.6,v);
          float halo=exp(-max(0.,d-.9)*3.6)*(1.-smoothstep(tip-.1,tip+.25,v)*a)*(1.-smoothstep(.75,1.,abs(q.x)))*(1.-smoothstep(.85,1.,abs(q.y)))*.2;
          float o=clamp((edge*.8*(1.-.35*v*a)+vein+.05*in_+halo*(1.-in_))*k,0.,.92),hot=clamp(edge*1.05*lick*1.5+vein*.6,0.,1.);
          vec3 lo=c0,hi=c1;if(rain>.5){lo=hue(y*.28+.1*x-rt);hi=mix(lo,vec3(1.),.45);}gl_FragColor=vec4(mix(lo,hi,hot*hot)*o*1.5,o*.55);}` })); this.g.frustumCulled = false; this.g.renderOrder = 6; this.g.matrixAutoUpdate = false; this.g.visible = false;
  }
  tint(c0, c1, rain = false) { dye(this.g.material.uniforms, c0, c1, rain); }
  // p: the feet, h and r: how tall and wide the body is, k: how strong, v: how it moves. axis: from the feet to the head, if that is not straight up.
  show(dt, p, h, r, k, v, cam, soft = false, axis = UP) {
    this.k += (k - this.k) * (1 - Math.exp(-dt * (k > this.k ? 7 : 4))); this.axis.lerp(axis, 1 - Math.exp(-dt * 16)); if (this.axis.lengthSq() < .01) this.axis.copy(axis); this.axis.normalize();
    const s = v ? v.length() : 0, on = v ? v.dot(this.axis) : 0, u01 = clamp((on - 3) / 13, 0, 1), fast = clamp((s - 20) / 60, 0, 1); this.flow += (1 - 2 * u01 * u01 * (3 - 2 * u01) - this.flow) * (1 - Math.exp(-dt * 8)); // moving head first, the tail is at the feet
    this.g.visible = this.k > .015; if (!this.g.visible) return; const pace = (soft ? .55 : 1.1) * (1 + this.k * .4); this.t += dt * pace; this.run = (this.run + dt * pace * this.flow * (2 + 2.4 * fast) + 512) % 512;
    const big = .9 + .2 * Math.min(1.6, this.k), H = h * .57 * big; let W = Math.max(r * 1.45, h * .4) * big * (1 - .16 * Math.max(0, -this.flow)); mid.copy(p); mid.y += h * .5; look.copy(cam.position).sub(mid).normalize(); const along = Math.abs(this.axis.dot(look)); wish.crossVectors(this.axis, look); if (wish.lengthSq() > .004) side.copy(wish).normalize(); else side.set(1, 0, 0).applyQuaternion(cam.quaternion); up.crossVectors(look, side).normalize(); side.crossVectors(up, look).normalize();
    const short = Math.sqrt(Math.max(0, 1 - along * along) + (W / H * along) ** 2), bend = v ? clamp(-v.dot(side) / (18 + Math.abs(on)), -.7, .7) * H / W : 0; this.bend += (bend - this.bend) * (1 - Math.exp(-dt * 8)); // the tail trails off to where you come from. // seen end on, all of it closes up into a round glow
    this.g.matrix.makeBasis(tmpA.copy(side).multiplyScalar(W * 2), tmpB.copy(up).multiplyScalar(H * REACH * short), look).setPosition(mid); this.g.matrixWorldNeedsUpdate = true; const u = this.g.material.uniforms; u.k.value = Math.min(1.25, this.k) * (soft ? .6 : 1); u.t.value = this.t; u.run.value = this.run; u.flow.value = this.flow; u.bend.value = this.bend; u.tail.value = lerp(2.3, 3.1, fast) * lerp(1, .55, along * along);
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
        void main(){vec3 p=q*4.-vec3(0.,u*2.4,0.);float f=n3(p)*.55+n3(p*2.3+3.)*.3+n3(p*5.3+u*3.)*.15,h=smoothstep(u*.72,u*.72+.2,f+.14),rim=pow(1.-abs(dot(normalize(n),normalize(e))),1.2),a=h*(.2+.75*rim)*pow(1.-u,.7)*k;
          vec3 lo=c0,hi=c1;if(rain>.5){lo=hue(q.y*.45+f*.35-rt);hi=mix(lo,vec3(1.),.5);}vec3 c=mix(lo*.6,lo*1.1,smoothstep(.3,.5,f));c=mix(c,hi,smoothstep(.5,.72,f-u*.18));gl_FragColor=vec4(c*a*1.7,a*.75);}` })); this.m.frustumCulled = false; this.m.visible = false; this.m.renderOrder = 7;
  }
  go(p, R, long, c0, c1, rain = false) { this.t = 0; this.long = long; this.R = R; this.m.position.copy(p); this.m.rotation.y = Math.random() * 6; dye(this.m.material.uniforms, c0, c1, rain); }
  show(dt, soft) { this.m.visible = this.long > 0; if (!this.m.visible) return; this.t += dt; const u = this.t / this.long; if (u >= 1) { this.long = 0; this.m.visible = false; return; } this.m.scale.setScalar(this.R * (.08 + .92 * (1 - (1 - u) ** 3))); const q = this.m.material.uniforms; q.u.value = u; q.k.value = (soft ? .45 : .95) * Math.min(1, u * 12); }
}

/* ---------- how a body holds itself ---------- */
// Fists at the hips, knees bent, everything shaking a little. tight: arms crossed and curled up, just before it goes off.
export function gather(q, u, t, tight = 0) {
  const s = Math.sin(t * 37) * .02 * u, k = tight; q.fill(0); q[0] = lerp(.32, -1.15, k) * u + s; q[3] = lerp(.32, -1.15, k) * u - s; q[1] = lerp(.62, -.42, k) * u; q[4] = -q[1]; q[2] = q[5] = lerp(-1.65, -2.1, k) * u; q[6] = lerp(-.62, -1, k) * u; q[8] = lerp(-.3, -.8, k) * u; q[7] = lerp(1.05, 1.6, k) * u; q[9] = lerp(.95, 1.5, k) * u; q[10] = lerp(-.2, -.36, k) * u; q[11] = lerp(.16, .55, k) * u; q[14] = .24 * u; q[15] = -.24 * u; q[16] = lerp(-.28, .35, k) * u; q[20] = q[21] = 1; q[24] = 1; q[25] = .35 * u + .3 * k;
}
// And everything flung wide as it does.
export function fling(q, u, t) { const s = Math.sin(t * 31) * .02; q.fill(0); q[0] = q[3] = -.3 * u + s; q[1] = 1.3 * u; q[4] = -1.3 * u; q[2] = q[5] = -.18; q[6] = -.22 * u; q[7] = .35 * u; q[8] = .12 * u; q[9] = .3 * u; q[11] = -.32 * u; q[14] = .3 * u; q[15] = -.3 * u; q[16] = -.45 * u; q[20] = 0; q[21] = 0; q[24] = 1; q[25] = u; }
