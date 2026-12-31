// Going somewhere without the way in between. The body is pulled into thin slices that run together to a line of light, threads of light shoot across, and
// at the other end the line opens and the slices fall into place again. Through your own eyes a hole opens in the picture instead, and you come out on the
// other side of it (js/main.js). calm: no slices jumping about, only a soft fade.
import * as THREE from 'three';
import { Beams, clamp } from './core.js';

const V = THREE.Vector3, LONG = [.44, .42], ACROSS = .3, MOST = 12, STRANDS = 7; // seconds: going, coming and the threads between
const quad = new THREE.PlaneGeometry(1, 1).translate(0, .5, 0);
const FRAG = `uniform float u,come,man,calm,seed;uniform vec3 c0,c1;varying vec2 q;
 float h(float n){return fract(sin(n*91.7+seed)*4375.5);} float cap(vec2 p,vec2 a,vec2 b,float r){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.))-r;}
 float body(vec2 p){if(man<.5)return length(p*vec2(1.,.9)-vec2(0.,.45))-.4;p.x=abs(p.x);float d=length(p-vec2(0.,.9))-.068;d=min(d,cap(p,vec2(.0,.5),vec2(.03,.76),.085));d=min(d,cap(p,vec2(.1,.77),vec2(.2,.5),.034));d=min(d,cap(p,vec2(.05,.48),vec2(.1,.04),.047));return d;}
 void main(){float t=come>.5?1.-u:u,s=floor(q.y*34.),r=h(s),late=clamp((t-r*.35)/.65,0.,1.),e=late*late*(3.-2.*late);vec2 p=vec2(q.x*2.2,q.y*1.12-.04);
  p.x-=(r-.5)*sin(t*3.14)*.75*(1.-calm);p.x/=mix(1.,.05,e*(1.-calm));float d=body(p),in_=smoothstep(.02,-.02,d),rim=exp(-abs(d)*24.),gap=mix(1.,.62+.38*step(.22,fract(q.y*34.)),1.-calm);
  float line=exp(-abs(q.x)*mix(16.,70.,t))*smoothstep(0.,.35,t)*(1.-smoothstep(.82,1.,t))*smoothstep(0.,.12,q.y)*smoothstep(1.,.86,q.y);
  float a=(in_*.55+rim*.6)*gap*(1.-smoothstep(.72,1.,t))*(come>.5?smoothstep(0.,.3,t):1.)+line*1.7;gl_FragColor=vec4(mix(c0,c1,clamp(in_*.5+line,0.,1.))*a*1.7,1.);}`;

export function createWarps({ add, soft, burst, ring }) {
  const rifts = Array.from({ length: MOST }, () => { const u = { u: { value: 0 }, come: { value: 0 }, man: { value: 1 }, calm: { value: 0 }, seed: { value: 0 }, c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() } }, m = new THREE.Mesh(quad, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 q;void main(){q=vec2(position.x,position.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: FRAG })); m.visible = false; m.frustumCulled = false; m.renderOrder = 7; add(m); return { m, u, t: 9, long: 1 }; });
  const beams = new Beams(STRANDS * 3), runs = [0, 1, 2].map(() => ({ t: 9, a: new V(), b: new V(), s: Array.from({ length: STRANDS }, () => new V()), c: new THREE.Color() })), d = new V(), o = new V(), OFF = new V(0, -900, 0), UP = new V(0, 1, 0), hue = new THREE.Color(); beams.mesh.visible = false; beams.mesh.frustumCulled = false; add(beams.mesh); let n = 0, k = 0;
  function rift(p, tall, man, come, c) { const r = rifts[n++ % MOST]; r.t = 0; r.long = LONG[come]; r.m.position.copy(p); r.m.scale.set(tall * 1.15, tall * 1.08, 1); r.u.come.value = come; r.u.man.value = man ? 1 : 0; r.u.calm.value = soft() ? 1 : 0; r.u.seed.value = Math.random() * 9; r.u.c0.value.set(c[0]); r.u.c1.value.set(c[1]); }
  return {
    // eyes: it is you, seen through your own eyes: the picture itself does it then, and a light this close would fill it. tall: how big they are, man: whether they have arms and legs, c: two colours.
    go(from, to, { tall = 1.85, man = true, c = ['#4ab8ff', '#e8fbff'], eyes = false } = {}) {
      if (eyes) return; rift(from, tall, man, 0, c); rift(to, tall, man, 1, c); const r = runs[k++ % 3]; r.t = 0; r.a.copy(from).y += tall * .52; r.b.copy(to).y += tall * .52; r.c.set(c[0]).lerp(hue.set(c[1]), .35); r.s.forEach((s, i) => { const w = i * 2.4 + Math.random(), l = tall * (.08 + .3 * Math.random()); s.set(Math.sin(w) * l, Math.cos(w) * l * 1.2, Math.cos(w * 1.7) * l); });
      burst(o.copy(r.a), 6, c[1], 3, 2, .6); burst(o.copy(r.b), 10, c[1], 5, 3, .7); ring(to, .2, tall * .9, .3, c[0], false);
    },
    // How much narrower than usual somebody is who has just come out. t: seconds since.
    thin: t => soft() || t > .17 ? 1 : .12 + .88 * (1 - (1 - clamp(t / .17, 0, 1)) ** 3), long: ACROSS,
    draw(dt, cam) {
      for (const r of rifts) { r.t += dt; r.m.visible = r.t < r.long; if (!r.m.visible) continue; r.u.u.value = r.t / r.long; r.m.rotation.y = Math.atan2(cam.position.x - r.m.position.x, cam.position.z - r.m.position.z); }
      let any = false; runs.forEach((r, j) => { r.t += dt; const u = r.t / ACROSS, on = u < 1; any ||= on; r.s.forEach((s, i) => { const x = j * STRANDS + i; if (!on) return beams.set(x, OFF, UP, 0, 0, 0, r.c, 0); const head = clamp(u * 2.6 - i * .05, 0, 1), tail = clamp((u - .32) * 1.7, 0, 1); d.copy(r.b).sub(r.a); const l = d.length() || 1; d.divideScalar(l); o.copy(r.a).add(s).addScaledVector(d, l * tail); beams.set(x, o, d, Math.max(.01, l * (head - tail) * 1.35), .035, .02, r.c, 1.5 * (1 - u)); }); }); beams.mesh.visible = any; if (any) beams.done();
    },
    clear() { for (const r of rifts) { r.t = 9; r.m.visible = false; } for (const r of runs) r.t = 9; beams.mesh.visible = false; }
  };
}
