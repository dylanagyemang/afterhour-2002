// Charged light: the ball that gathers in a hand and the beam that comes out of it, yours and theirs. The beam has a white core in a skin that boils and
// streams away from you, threads that wind round it, rings that run along it and light on the ground below. While a ball grows, light is drawn into it.
// When a beam is over it thins to a line and falls to slices, the way people do when they warp (js/warp.js). calm: it all moves slower and nothing breaks up.
import * as THREE from 'three';

const V = THREE.Vector3, GONE = .3, THIN = .08; // seconds a beam takes to go, and how thin it is when it only shows where one will go
const NOISE = `float h1(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y);}`;
const HEAD = `uniform float uT,uGone,uCalm,uFloor;uniform vec3 c0,c1;`;
// The beam runs from the middle of its group along +z, scale z is how long it is and x how thick.
const LINE = `vec3 o=(modelMatrix*vec4(0.,0.,0.,1.)).xyz,e=(modelMatrix*vec4(0.,0.,1.,1.)).xyz;float l=max(.001,distance(o,e)),w=length(modelMatrix[0].xyz);vec3 d=(e-o)/l;`;
const BEAM_V = `varying float vX,vS,vL,vW,vY;void main(){${LINE}float s=mix(-w*1.4,l+w*1.2,position.y*position.y*.75+position.y*.25);vec3 c=o+d*s,side=normalize(cross(d,cameraPosition-c)+1e-5);vX=position.x*3.4;vS=s;vL=l;vW=w;c+=side*vX*w;vY=c.y;gl_Position=projectionMatrix*viewMatrix*vec4(c,1.);}`;
const BEAM_F = `${HEAD}${NOISE}varying float vX,vS,vL,vW,vY;void main(){
  float x=vX,S=vS/vW,run=mix(1.,.35,uCalm),T=uT*run;
  if(vW<${THIN}){float a=exp(-x*x*1.3)*(.6+.4*sin(vS*2.4-uT*6.))*step(0.,vS)*step(vS,vL);gl_FragColor=vec4(mix(c0,c1,.35)*a*1.2,a*.4);return;}
  float n1=noise(vec2(S*.5-T*13.,x*1.3)),n2=noise(vec2(S*1.4-T*24.,x*3.1+7.)),n=n1*.62+n2*.38,gone=uGone;
  float open=smoothstep(-1.3,2.2,S),tip=smoothstep(-1.1,.5,(vL-vS)/vW),wide=mix(.3,1.,open)*(1.+.09*sin(S*.7-T*10.))*mix(1.,.1,gone*gone);
  float r=abs(x+(n1-.5)*.55*open)/wide,core=smoothstep(.54,.12,r),body=exp(-r*r*1.25)*(.12+1.1*n),fil=pow(max(0.,1.-abs(2.*n2-1.)),6.)*exp(-r*r*.8),halo=exp(-r*1.45)*.3;
  float wind=0.;for(int i=0;i<3;i++){float k=float(i),p=S*(.62+.13*k)-T*(8.+1.7*k)+k*2.1,y=sin(p)*(1.1+.27*k)*open;wind+=exp(-abs(x-y)/wide*(9.+S*.0))*(.3+.7*smoothstep(-.6,1.,cos(p)))*(1.-.18*k);}
  float cut=1.;if(uCalm<.5&&gone>0.){float h=h1(vec2(floor(vS*2.6),3.));cut=smoothstep(0.,.18,h+.12-gone*1.1);}
  float k=tip*smoothstep(-1.4,-.4,S)*cut*(1.-gone*gone)*(vY<uFloor-1.?1.:smoothstep(.02,.6,vY-uFloor)); /* it fades where it meets the street */ vec3 mid=mix(c0,c1,.55),hot=mix(c1,vec3(1.),.7);
  vec3 c=c0*(body*1.15+halo)+mid*(wind*1.05+fil*.95)+hot*core*(.85+.4*n);
  gl_FragColor=vec4(c*k,clamp(core*.9+body*.4+wind*.15,0.,.94)*k);}`;
const RING_V = `attribute float k;varying vec2 q;varying float vA;uniform float uT,uCalm,uGone;void main(){${LINE}float u=fract(k+uT*mix(.75,.25,uCalm)),far=min(l,26.);vec3 a=normalize(cross(d,vec3(.13,1.,.07))),b=cross(d,a);q=position.xy;vA=smoothstep(0.,.12,u)*(1.-u)*step(${THIN},w)*(1.-uGone);float R=w*(1.25+1.5*u);vec3 c=o+d*(u*far+w*.8);gl_Position=projectionMatrix*viewMatrix*vec4(c+(a*q.x+b*q.y)*R,1.);}`;
const RING_F = `${HEAD}varying vec2 q;varying float vA;void main(){float r=length(q),a=(exp(-abs(r-.88)*30.)+.12*smoothstep(.45,.88,r)*step(r,.88))*vA*step(r,1.);gl_FragColor=vec4(mix(c0,c1,.5)*a*.9,a*.2);}`;
const FLOOR_V = `varying float vX,vS,vL,vH,vOn;uniform float uFloor;void main(){${LINE}float s=mix(-w*2.,min(l,45.),position.y);vec3 c=o+d*s,f=vec3(d.x,0.,d.z);float g=length(f);f/=max(g,.01);float W=1.6+w*3.;vX=position.x;vS=s;vL=l;vH=c.y-uFloor;vOn=step(${THIN},w)*step(.35,g);c.y=uFloor+.05;c+=vec3(f.z,0.,-f.x)*position.x*W;gl_Position=projectionMatrix*viewMatrix*vec4(c,1.);}`;
const FLOOR_F = `${HEAD}varying float vX,vS,vL,vH,vOn;void main(){float a=exp(-vX*vX*4.5)*(1.-vX*vX)*smoothstep(-1.,1.5,vS)*smoothstep(0.,4.,min(vL,45.)-vS+1.)*exp(-max(0.,vH)*.55)*step(-.2,vH)*vOn*(1.-uGone)*(.9+.1*sin(vS*1.1-uT*7.));gl_FragColor=vec4(c0*a*.6,0.);}`;
const BALL_V = `uniform float uIn;varying vec2 q;void main(){vec3 o=(modelMatrix*vec4(0.,0.,0.,1.)).xyz;float w=length(modelMatrix[0].xyz);q=position.xy*mix(3.6,6.,uIn);vec4 p=viewMatrix*vec4(o,1.);p.xy+=q*w;gl_Position=projectionMatrix*p;}`;
const BALL_F = `${HEAD}${NOISE}uniform float uIn;varying vec2 q;void main(){
  float r=length(q),run=mix(1.,.35,uCalm),T=uT*run,edge=mix(3.6,6.,uIn),t=T*1.6+r*1.1,c=cos(t),s=sin(t);vec2 p=mat2(c,-s,s,c)*q,dir=q/max(r,.001);
  float n=noise(p*1.7+3.)*.6+noise(p*4.1-T*2.)*.4,core=smoothstep(1.,.25,r*(1.+.5*(n-.5))),skin=exp(-abs(r-1.02)*6.)*(.3+1.1*n),halo=exp(-r*1.35)*.55;
  float rays=pow(noise(dir*3.2+vec2(T*.7,-T*.5)),3.)*exp(-r*.75)*1.8*smoothstep(.5,1.2,r)*(1.-uIn);
  float a=(atan(q.y,q.x)/6.2832+.5)*14.+0.,cell=floor(mod(a+r*.55,14.)),f=fract(a+r*.55)-.5,h=h1(vec2(cell,5.)),ph=fract(r*.28+T*(.9+.5*h)+h),pull=uIn*exp(-abs(f)*r*5.)*pow(ph,4.)*smoothstep(6.,3.2,r)*smoothstep(.8,1.3,r);
  vec3 mid=mix(c0,c1,.5),hot=mix(c1,vec3(1.),.7);float k=smoothstep(edge,edge*.7,r);
  gl_FragColor=vec4((c0*(skin+halo)+mid*(rays+pull*1.7+skin*.5)+hot*core*1.25)*k,clamp(core*.9+skin*.3,0.,.94)*k);}`;

function strip(n) { const p = [], i = []; for (let j = 0; j <= n; j++) { p.push(-1, j / n, 0, 1, j / n, 0); if (j < n) { const a = j * 2; i.push(a, a + 1, a + 3, a, a + 3, a + 2); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(i); return g; }
function hoops(n) { const p = [], k = [], i = []; for (let j = 0; j < n; j++) { for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(x, y, 0); k.push(j / n); } const a = j * 4; i.push(a, a + 1, a + 2, a, a + 2, a + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(k, 1)); g.setIndex(i); return g; }

// floor: how high the ground is below a point.
export function createBlaze({ add, soft, floor }) {
  const uT = { value: 0 }, uCalm = { value: 0 }, lines = strip(28), rings = hoops(4), sheet = strip(10), quad = new THREE.PlaneGeometry(2, 2), all = [], M = new THREE.Matrix4(), at = new V(), S = new V(), Q = new THREE.Quaternion();
  const mat = (u, v, f) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: v, fragmentShader: f, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
  // long: a beam, or else a ball. c0 and c1 are two colours that may change while it burns. Move, turn and scale what you get back and set visible: the rest follows.
  function lamp(long, c0, c1) {
    const g = new THREE.Group(), u = { uT, uCalm, uGone: { value: 0 }, uIn: { value: 0 }, uFloor: { value: 0 }, c0: { value: c0 }, c1: { value: c1 } }, make = (geo, v, f, order) => { const m = new THREE.Mesh(geo, mat(u, v, f)); m.frustumCulled = m.matrixAutoUpdate = m.visible = false; m.renderOrder = order; add(m); return m; };
    g.visible = false; const o = { g, u, long, t: 9, was: false, list: long ? [make(sheet, FLOOR_V, FLOOR_F, 4), make(lines, BEAM_V, BEAM_F, 6), make(rings, RING_V, RING_F, 7)] : [make(quad, BALL_V, BALL_F, 6)] }; g.gather = 0; all.push(o); return g;
  }
  return {
    lamp, all,
    // Once every picture, after everything has its place.
    tick(dt) {
      uT.value = (uT.value + dt) % 500; uCalm.value = soft() ? 1 : 0;
      for (const o of all) {
        const { g, u } = o, on = g.visible;
        if (on) { g.updateMatrix(); M.copy(g.matrix); o.t = 0; o.was = o.long && g.scale.x > THIN; u.uGone.value = 0; u.uIn.value = g.gather; if (o.long) { M.decompose(at, Q, S); u.uFloor.value = floor(at); } for (const m of o.list) { m.matrix.copy(M); m.visible = true; } continue; }
        if (o.t < GONE && o.was) { o.t += dt; u.uGone.value = Math.min(1, o.t / GONE); if (o.t < GONE) continue; } for (const m of o.list) m.visible = false; o.was = false;
      }
    },
    clear() { for (const o of all) { o.t = 9; o.was = false; o.g.visible = false; for (const m of o.list) m.visible = false; } }
  };
}
