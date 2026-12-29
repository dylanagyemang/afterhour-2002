// The sea around the city: seabed, light, animals, and the old outfall that leads back under the streets into B1.
// It is a scene of its own. The city is drawn while the camera is above the waves, this one while it is below.
import * as THREE from 'three';
import { COMMON, G, GB, clamp, glows, lerp, rgb, rng, v3 } from './core.js';

export const SEA = -1.3, X = 388, Z = 304; // the surface, and the sides of the island
export const PIPE = { x: 126, floor: -24, mid: 3.6, r: 4.4, half: 3.3, lock: -262, mouth: -316, inner: -216 };
const TAU = Math.PI * 2, L = v => `(${v.toFixed(2)})`; // L: a number for a shader

// The same hills in JavaScript, for collisions, and in the shaders.
const shore = (x, z) => Math.max(Math.abs(x) - X, Math.abs(z) - Z);
export const seabed = (x, z) => -39 + 4.5 * Math.sin(x * .013 + 1.3 * Math.sin(z * .009)) * Math.cos(z * .0167) + 2.2 * Math.sin(x * .041 + z * .023) + .9 * Math.sin(z * .083 - x * .037) + 3 * Math.exp(-Math.max(shore(x, z), 0) * .05);
export const inPipe = (x, z) => Math.abs(x - PIPE.x) < PIPE.half + 1 && z > -Z && z < -250;
export const openSea = (x, z) => shore(x, z) > 0 || inPipe(x, z);
/* The floor under water. Everything off the island is deep. */
export const seaFloor = (x, z) => inPipe(x, z) ? PIPE.floor : seabed(x, z);

const u3 = () => ({ value: v3() });
const W = { ...G, uMe: u3(), uUp: u3(), uDeep: u3(), uMid: u3(), uDay: { value: 0 }, uCalm: { value: 0 }, uPing: { value: 0 }, uH: glows.h };
const HILLS = `float shore(vec2 p){return max(abs(p.x)-${X}.,abs(p.y)-${Z}.);}
float seabed(vec2 p){return -39.+4.5*sin(p.x*.013+1.3*sin(p.y*.009))*cos(p.y*.0167)+2.2*sin(p.x*.041+p.y*.023)+.9*sin(p.y*.083-p.x*.037)+3.*exp(-max(shore(p),0.)*.05);}
`;
const PRE = COMMON + HILLS + `uniform vec3 uMe,uUp,uDeep,uMid;uniform float uDay,uCalm,uPing;
`, WATER = PRE + `
float net(vec2 p){ // the bright net that waves throw on the bottom
  float t=uTime*.55;vec2 w=vec2(vnoise(p*.21+t*.3),vnoise(p*.21+7.-t*.26))*3.2;
  float a=1.-abs(2.*vnoise(p*.42+w+t*.4)-1.),b=1.-abs(2.*vnoise(p*.37-w.yx*.8-t*.33+4.)-1.);
  return pow(a*b,4.)*1.9;}
vec3 water(vec3 d){ // the colour of open water in a direction
  vec3 c=mix(uDeep,uMid,smoothstep(-.75,.12,d.y));return mix(c,uUp,smoothstep(-.05,.95,d.y)*smoothstep(-.05,.95,d.y));}
vec3 lean(){return normalize(vec3(uSunDir.x*.45,1.,uSunDir.z*.45));}
float shafts(vec3 e,vec3 d,float far){ // light falling through the waves, summed along the view
  vec3 l=lean();float s=0.,len=min(far,62.),j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
  for(int i=0;i<11;i++){float r=(float(i)+j)/11.;r*=r;vec3 p=e+d*len*r;float up=${L(SEA)}-p.y;if(up<0.)continue;
    vec2 q=p.xz+l.xz/l.y*up;float v=smoothstep(.5,.86,vnoise(q*.15+uTime*.07)*.72+vnoise(q*.36-uTime*.09)*.28);
    s+=v*exp(-up*.045)*(.25+r)*exp(-len*r*.02);}
  return s*len/62./4.15;}
vec3 haze(vec3 c,vec3 p,float beams){ // what the water does to a surface on the way to the eye
  vec3 v=p-cameraPosition;float d=length(v);v/=max(d,.001);
  c*=exp(-d*vec3(.034,.011,.008));
  vec3 w=water(v)*mix(1.,.55,smoothstep(-6.,-44.,cameraPosition.y));
  c=mix(c,w,1.-exp(-pow(d*mix(.0165,.0125,uDay),1.3)));
  if(beams>0.)c+=uUp*shafts(cameraPosition,v,d)*beams*mix(.85,1.1,uDay);
  return c;}
float lampOn(vec3 p,vec3 n){ // a lamp on your shoulder
  vec3 v=p-cameraPosition,f=-vec3(viewMatrix[0][2],viewMatrix[1][2],viewMatrix[2][2]);float d=length(v);v/=max(d,.001);
  return smoothstep(.72,.97,dot(v,f))*(.35+.65*abs(dot(n,v)))/(1.+d*d*.012)*mix(1.,.45,uDay);}
vec3 lit(vec3 p,vec3 n){ // light on a surface
  float up=${L(SEA)}-p.y,k=exp(-max(up,0.)*.032);
  vec3 c=uUp*(.42+.5*n.y)*mix(.8,1.25,uDay)*mix(.5,1.,k);
  c+=uUp*net(p.xz+p.y*lean().xz)*max(n.y*.8+.3,0.)*k*mix(1.5,2.6,uDay);
  c+=vec3(.86,.95,1.)*lampOn(p,n)*.95;
  float d=length(p-vec3(${PIPE.x}.,${L(PIPE.floor + PIPE.mid)},${L(PIPE.mouth)}));c+=vec3(.55,.8,.1)*(1.6/(1.+d*d*.02));
  return c;}
`;
const shader = (vertexShader, fragmentShader, o = {}) => { const { uniforms, ...rest } = o; return new THREE.ShaderMaterial({ uniforms: { ...W, ...uniforms }, vertexShader: PRE + vertexShader, fragmentShader: WATER + fragmentShader, ...rest }); };
const glowing = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
const over = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
const free = m => { m.frustumCulled = false; return m; };

/* ---------- the pipe: drawn in both worlds, wet on one side of the lock and dry on the other ---------- */
const inside = `float cy=${L(PIPE.floor + PIPE.mid)};float a=atan(p.y-cy,p.x-${PIPE.x}.);
  float seam=smoothstep(.06,.0,abs(fract(p.z/3.)-.5)*3.),grime=vnoise(vec2(a*5.,p.z*.6))*.6+vnoise(vec2(a*17.,p.z*2.3))*.4;
  vec3 alb=mix(vec3(.30,.34,.33),vec3(.24,.14,.07),smoothstep(.5,.75,grime))*(.55+.6*grime)*(1.-.55*seam);
  float low=1.-smoothstep(.2,1.5,p.y-${L(PIPE.floor)});alb=mix(alb,vec3(.05,.09,.06),low*.75);`;
const PIPE_VERT = `varying vec3 p,n;varying vec2 q;void main(){p=(modelMatrix*vec4(position,1.)).xyz;n=normal;q=uv;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
// The lamps in the pipe are rings every 9 metres.
const RINGS = `float rings(vec3 p){float d=mod(p.z,9.)-4.5;return exp(-d*d*.16);}float ringLine(vec3 p){return smoothstep(.16,.08,abs(mod(p.z,9.)-4.5));}`;
function buildPipe(root, wet, z0, z1) {
  const { x, floor, mid, r } = PIPE, len = z1 - z0, g = new THREE.CylinderGeometry(r, r, len, 40, 1, true).rotateX(Math.PI / 2).translate(x, floor + mid, (z0 + z1) / 2);
  const flat = Math.sqrt(r * r - mid * mid), deck = new THREE.PlaneGeometry(flat * 2, len).rotateX(-Math.PI / 2).translate(x, floor + .02, (z0 + z1) / 2);
  const m = shader(PIPE_VERT, RINGS + `varying vec3 p,n;varying vec2 q;void main(){${inside}
    vec3 lime=vec3(.78,.94,.18),toEye=normalize(cameraPosition-p),nn=p.y<${floor}.+.05?vec3(0.,1.,0.):normalize(vec3(${x}.-p.x,cy-p.y,0.));
    float ring=rings(p),k=.8+.2*sin(uTime*.9+floor(p.z/9.)*2.1),gate=exp(-abs(p.z-${L(PIPE.lock)})*.16);
    vec3 l=lime*ring*k*.95+vec3(.1,.62,.7)*gate*1.5+.1;float gloss=pow(max(0.,1.-abs(dot(nn,toEye))),4.);
    vec3 c=alb*l*1.35+lime*ringLine(p)*k*1.25*step(${floor}.+.3,p.y)+lime*gloss*ring*.35;
    ${wet ? 'c+=alb*lit(p,nn)*.8;c=haze(c,p,0.);' : `float d=length(p-cameraPosition);c+=(ring*lime+vec3(.1,.5,.55)*gate)*low*.22*(.6+.8*vnoise(vec2(p.x*3.,p.z*1.4+uTime*1.8)));
      c=mix(c,vec3(.05,.075,.06)+lime*.05,1.-exp(-d*.021));`}
    gl_FragColor=vec4(c,1.);}`, { side: THREE.DoubleSide });
  root.add(new THREE.Mesh(g, m), new THREE.Mesh(deck, m));
  // A plate with a round hole where the pipe meets a wall, and the sheet of water held in the lock.
  const lock = new THREE.Mesh(new THREE.CircleGeometry(r, 48), shader(PIPE_VERT, `varying vec3 p,n;varying vec2 q;void main(){
    vec2 d=(q-.5)*2.;float l=length(d),t=uTime;vec2 w=vec2(vnoise(p.xy*1.3+t*.6),vnoise(p.xy*1.3+9.-t*.5))*2.;
    float a=pow(1.-abs(2.*vnoise(p.xy*.9+w)-1.),3.),near=exp(-distance(p,uMe)*.35),ring=.5+.5*sin(length(p-uMe)*9.-t*9.);
    vec3 c=mix(vec3(.02,.2,.27),vec3(.1,.62,.72),a)+vec3(.55,1.,.95)*(pow(l,7.)*.7+near*ring*.35);
    gl_FragColor=vec4(c,.93);}`, { transparent: true }));
  lock.position.set(x, floor + mid, PIPE.lock); if (wet) lock.rotation.y = Math.PI; root.add(lock);
  return lock;
}
const plate = (z, out, wet) => {
  const { x, floor, mid, r } = PIPE, h = r + (wet ? 1.1 : .45), s = new THREE.Shape([[-h, -h], [h, -h], [h, h], [-h, h]].map(a => new THREE.Vector2(...a))); s.holes.push(new THREE.Path().absarc(0, 0, r, 0, TAU, true));
  const g = new THREE.ExtrudeGeometry(s, { depth: .5, bevelEnabled: false, curveSegments: 32 }).translate(x, floor + mid, z - (out < 0 ? .5 : 0));
  return new THREE.Mesh(g, shader(PIPE_VERT, `varying vec3 p,n;varying vec2 q;void main(){vec2 d=p.xy-vec2(${x}.,${L(floor + mid)});float l=length(d),a=atan(d.y,d.x);
    float bolt=smoothstep(.2,.14,length(vec2(fract(a*16./6.2832)-.5,(l-${(r + .32).toFixed(2)})*1.)*vec2(1.9,1.)));float rim=smoothstep(.1,.03,abs(l-${(r + .06).toFixed(2)}));
    vec3 alb=mix(vec3(.36,.4,.4),vec3(.33,.17,.07),smoothstep(.35,.75,vnoise(p.xy*.9)*.5+vnoise(p.xy*3.7)*.3+vnoise(p.xy*11.)*.2))*(.6+.5*vnoise(p.xy*7.))*(1.+bolt*.6);
    vec3 c=${wet ? 'alb*lit(p,n)' : 'alb*(.25+.5*vec3(.7,.9,.3)*exp(-abs(l-4.4)*.5))'}+vec3(.78,.94,.18)*rim*1.3;${wet ? 'c=haze(c,p,0.);' : ''}gl_FragColor=vec4(c,1.);}`));
};
function sign(root, text, x, y, z, width, color) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 96; const k = c.getContext('2d'); k.fillStyle = '#04161c'; k.fillRect(0, 0, 512, 96); k.strokeStyle = k.fillStyle = color; k.lineWidth = 5; k.strokeRect(3, 3, 506, 90); k.font = 'bold 44px monospace'; k.textAlign = 'center'; k.fillText(text, 256, 63, 480);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c) })); s.position.set(x, y, z); s.scale.set(width, width * 96 / 512, 1); root.add(s);
}
const corridor = (world, z0, z1) => { // both worlds get the same walls, so nobody notices the change at the lock
  const { x, floor, half } = PIPE, z = (z0 + z1) / 2, d = z1 - z0;
  for (const s of [-1, 1]) world.box(x + s * (half + 1), z, 2, d, floor - 1, floor + 8.2);
  world.box(x, z, half * 2 + 4, d, floor + 7.5, floor + 10);
};

/* The dry end, inside B1. */
export function pipeIndoors(scene, world) {
  buildPipe(scene, false, PIPE.lock - 15, PIPE.inner); scene.add(plate(PIPE.inner + 1.2, 1, false));
  corridor(world, PIPE.lock - 15, PIPE.inner - .5);
  sign(scene, 'SEA LOCK', PIPE.x, PIPE.floor + 7, PIPE.inner + 2.2, 3.4, '#5ff2ff');
}

/* ---------- animals ---------- */
// A jellyfish is one mesh: the bell, four frilled arms and a ring of tentacles. The shader does all of the moving.
function jellyGeo() {
  const at = [], ix = []; // around, along, across, kind
  const sheet = (A, B, f) => { const o = at.length / 4; for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) at.push(...f(i / A, j / B)); for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const a = o + j * (A + 1) + i, b = a + A + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); } };
  sheet(44, 15, (a, b) => [a, b, 0, 0]);
  for (let k = 0; k < 5; k++) sheet(4, 30, (a, b) => [k / 5, b, a * 2 - 1, 1]);
  for (let k = 0; k < 22; k++) sheet(1, 26, (a, b) => [(k + .5) / 22, b, a * 2 - 1, 2]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(at.length / 4 * 3), 3)); g.setAttribute('aJ', new THREE.Float32BufferAttribute(at, 4)); g.setIndex(ix); return g;
}
const jellyMat = () => shader(`attribute vec4 aJ;attribute vec3 iTint;attribute vec2 iSeed;varying vec3 p,n,tint;varying vec4 j;varying float glow,beat;
  float squeeze(float t){t=fract(t);return smoothstep(0.,.28,t)*(1.-smoothstep(.28,1.,t));} // quick stroke, slow recovery
  vec3 bell(float a,float u,float t){float s=squeeze(t-u*.12),w=u*2.05,r=sin(min(w,1.75))*(1.-.16*max(0.,w-1.57));
    r*=1.-s*.34*u*u;float y=cos(w)*.78+s*.22*(1.-u);r*=1.+.03*sin(a*16.)*u+.05*sin(a*8.)*smoothstep(.8,1.,u);return vec3(cos(a)*r,y,sin(a)*r);}
  void main(){float a=aJ.x*6.28318,u=aJ.y,t=uWorld*(.26+.12*iSeed.x)+iSeed.y;vec3 q,m;beat=squeeze(t);
    if(aJ.w<.5){q=bell(a,u,t);vec3 e=bell(a+.05,u,t)-q,f=bell(a,u+.03,t)-q;m=u<.02?vec3(0.,1.,0.):normalize(cross(f,e));}
    else if(aJ.w<1.5){float v=u*3.1,g=t*6.283-u*5.;float r=.16+.1*u;q=vec3(cos(a)*r,.35-v,sin(a)*r);float wide=(.26*sin(min(u*5.,1.57)))*(1.-u*.85);
      float fr=sin(u*46.+a*9.+aJ.z*2.)*.12*abs(aJ.z)*(1.-u*.6);vec2 side=vec2(-sin(a),cos(a));q.xz+=side*aJ.z*wide+vec2(cos(a),sin(a))*fr+vec2(sin(g+a),cos(g*.8+a*2.))*.32*u;m=normalize(vec3(cos(a)+fr*3.,.2,sin(a)));}
    else{float s=squeeze(t-.12),v=u*(4.2+2.4*fract(aJ.x*7.3)),g=t*6.283-u*6.5;vec3 o=bell(a,1.,t);q=vec3(o.x,o.y-v,o.z);q.xz*=1.-.35*u;q.xz+=vec2(sin(g+a*3.),cos(g*.9+a*5.))*.42*u*(1.-.3*s);q.xz+=vec2(-sin(a),cos(a))*aJ.z*.012*(1.4-u);m=normalize(vec3(cos(a),0.,sin(a)));}
    vec4 at=instanceMatrix*vec4(q,1.);glow=exp(-length(instanceMatrix[3].xyz-uMe)*.16);
    p=at.xyz;n=normalize(mat3(instanceMatrix)*m);j=aJ;tint=iTint;gl_Position=projectionMatrix*viewMatrix*at;}`,
  `varying vec3 p,n,tint;varying vec4 j;varying float glow,beat;void main(){vec3 v=normalize(cameraPosition-p);float f=clamp(1.-abs(dot(n/max(length(n),.001),v)),0.,1.),u=clamp(j.y,0.,1.),al,d=length(cameraPosition-p);vec3 c;
    vec3 hot=mix(tint,vec3(1.,.93,.82),.45);float life=1.+.5*beat+1.3*glow;
    if(j.w<.5){float a=j.x*6.28318,rib=pow(max(0.,.5+.5*cos(a*16.)),12.)*smoothstep(.1,.35,u),fine=pow(max(0.,.5+.5*cos(a*64.)),4.)*smoothstep(.5,1.,u),rim=smoothstep(.93,1.,u);
      float spots=smoothstep(.72,.9,vnoise(vec2(a*7.,u*11.)))*(1.-rim);
      c=tint*(.16+.75*pow(f,1.7))+hot*(rib*.42+fine*.2+rim*.7+spots*.22)+hot*exp(-u*u*14.)*.5;al=.24+.5*pow(f,2.)+rib*.25+rim*.3;}
    else if(j.w<1.5){float e=pow(min(abs(j.z),1.),3.);c=mix(tint*.45,hot*1.05,e)*(1.-u*.55)*(.75+.25*sin(u*60.));al=(.4+.45*e)*(1.-u*u);}
    else{float s=pow(max(0.,.5+.5*sin(u*70.-uWorld*3.+j.x*50.)),10.);c=tint*(.35+.2*sin(u*30.))+hot*s*1.3;al=(.5+.5*s)*(1.-u*.8);c*=1.-u*.6;}
    c*=life*mix(1.05,.8,uDay);c+=uUp*.25*al;float fade=exp(-pow(d*.0155,1.5))*smoothstep(.5,3.,d);al*=fade;c*=fade;gl_FragColor=vec4(c*(.35+.65*al),al*.62);}`, { ...over, side: THREE.DoubleSide });
export const TINTS = ['#ff9a3c', '#ff7a4a', '#ffb45a', '#ff5f9e', '#5fd6ff', '#b58cff'].map(rgb);

const shoalMat = () => shader(`attribute vec4 iFish;uniform vec3 uShoal[4];uniform float uSwim[4];varying vec3 p,n;varying float flash,k;
  void main(){int s=int(iFish.x+.5);vec3 o=uShoal[0];float w=uSwim[0];if(s==1){o=uShoal[1];w=uSwim[1];}if(s==2){o=uShoal[2];w=uSwim[2];}if(s==3){o=uShoal[3];w=uSwim[3];}
    float r=2.6+iFish.z*6.5,a=iFish.y*6.28318+w*(1.7-iFish.z*.7),h=(iFish.w-.5)*7.;
    r*=1.+.22*sin(w*.7+iFish.y*12.);vec3 c=o+vec3(cos(a)*r,h*(1.-.35*iFish.z)+sin(w+iFish.y*40.)*.5,sin(a)*r);
    vec3 d=c-uMe;float l=length(d),f=6.5*exp(-l*l*.03);c+=d/max(l,.2)*f;c.y=min(c.y,-2.4);
    vec3 z=normalize(vec3(-sin(a),.18*cos(w+iFish.y*40.),cos(a))+d*f*.05),x=normalize(cross(vec3(0.,1.,0.),z)),y=cross(z,x);
    vec3 q=position*(.95+.8*fract(iFish.y*31.7));q.x+=sin(uWorld*13.+iFish.y*70.-q.z*5.)*.07*smoothstep(.25,-.5,q.z);
    p=c+x*q.x+y*q.y+z*q.z;n=x*normal.x+y*normal.y+z*normal.z;k=iFish.w;flash=pow(max(0.,sin(a*3.+uWorld*1.1+iFish.y*3.)),24.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  `varying vec3 p,n;varying float flash,k;void main(){vec3 m=normalize(n);vec3 c=mix(vec3(.16,.3,.36),vec3(.62,.8,.86),smoothstep(.35,-.5,m.y))*(lit(p,vec3(m.x,abs(m.y),m.z))+.12);
    c+=uUp*flash*1.1+mix(vec3(.1,.8,.95),vec3(.95,.6,.25),step(.8,k))*.16;gl_FragColor=vec4(haze(c,p,0.),1.);}`, { uniforms: { uShoal: { value: [0, 1, 2, 3].map(() => v3(0, -20, 0)) }, uSwim: { value: [0, 0, 0, 0] } } });

// Dolphins and rays are drawn as light: a mesh of lines over a dark body.
function loft(rows, seg, g = { p: [], u: [], i: [], b: [] }, bend = 0) { // rows: z, half width, half height, height of the middle
  const o = g.p.length / 3; rows.forEach(([z, w, h, y = 0], j) => { for (let i = 0; i <= seg; i++) { const a = i / seg * TAU; g.p.push(Math.cos(a) * w, y + Math.sin(a) * h, z); g.u.push(i, j); g.b.push(bend); } });
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < seg; i++) { const a = o + j * (seg + 1) + i, b = a + seg + 1; g.i.push(a, a + 1, b, a + 1, b + 1, b); } return g;
}
const fin = (g, pts) => { // pts: rows of [front, back] points that make a thin blade
  const o = g.p.length / 3; pts.forEach(([a, b], j) => { for (let i = 0; i <= 4; i++) { const k = i / 4; g.p.push(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)); g.u.push(i, j); g.b.push(0); } });
  for (let j = 0; j < pts.length - 1; j++) for (let i = 0; i < 4; i++) { const a = o + j * 5 + i, b = a + 5; g.i.push(a, a + 1, b, a + 1, b + 1, b); }
};
const pack = g => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(g.u, 2)); q.setIndex(g.i); q.computeVertexNormals(); return q; };
function dolphinGeo() {
  const keys = [[1.6, .05, .04, -.08], [1.54, .1, .07, -.08], [1.25, .13, .1, -.06], [1.08, .2, .2, .0], [.88, .27, .28, .03], [.5, .35, .37, .03], [0, .38, .41, .02], [-.5, .32, .35, .02], [-1, .2, .24, .02], [-1.45, .09, .14, .02], [-1.75, .05, .08, .02]];
  const curve = new THREE.CatmullRomCurve3(keys.map(k => v3(k[1], k[2], k[0]))), mid = new THREE.CatmullRomCurve3(keys.map(k => v3(k[3], 0, k[0]))), rows = [];
  for (let i = 0; i <= 34; i++) { const a = curve.getPoint(i / 34), b = mid.getPoint(i / 34); rows.push([a.z, Math.max(.01, a.x), Math.max(.01, a.y), b.x]); }
  const g = loft(rows, 18), S = [];
  for (let i = 0; i <= 6; i++) { const k = i / 6, w = 1 - k; S.push([[0, .36 + k * .42, .12 - k * .46], [0, .34 + k * .43, -.38 - k * .16 - w * .02]]); } fin(g, S);
  for (const s of [-1, 1]) {
    fin(g, Array.from({ length: 6 }, (_, i) => { const k = i / 5; return [[s * (.28 + k * .5), -.18 - k * .26, .62 - k * .42], [s * (.27 + k * .5), -.2 - k * .26, .3 - k * .16]]; }));
    fin(g, Array.from({ length: 7 }, (_, i) => { const k = i / 6; return [[s * k * .52, .02, -1.66 - k * .34], [s * k * .54, .02, -1.98 - k * .04 + .1 * (1 - k)]]; }));
  }
  return pack(g);
}
function rayGeo() {
  const g = { p: [], u: [], i: [], b: [] }, A = 28, B = 12; for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) { const s = i / A * 2 - 1, k = j / B, w = Math.abs(s), front = 1.05 - w * w * 1.1 - w * .25, back = -1 + w * .72 - .35 * Math.exp(-w * w * 60); g.p.push(s * 2.7, .2 * (1 - w) ** 1.5 * Math.sin(k * Math.PI), lerp(front, back, k)); g.u.push(i, j); }
  for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const a = i * (B + 1) + j, b = a + B + 1; g.i.push(a, a + 1, b, a + 1, b + 1, b); }
  fin(g, Array.from({ length: 9 }, (_, i) => [[.02, .02, -1 - i * .24], [-.02, .0, -1 - i * .24]])); return pack(g);
}
const lineMat = (move, tint) => shader(`uniform float uKick,uGo;varying vec3 p,n;varying vec2 q;varying float tail;void main(){vec3 s=position;${move}tail=position.z;vec4 w=modelMatrix*vec4(s,1.);p=w.xyz;n=normalize(mat3(modelMatrix)*normal);q=uv;gl_Position=projectionMatrix*viewMatrix*w;}`,
  `uniform float uKick,uGo;varying vec3 p,n;varying vec2 q;varying float tail;void main(){vec3 v=normalize(cameraPosition-p);float f=pow(clamp(1.-abs(dot(n/max(length(n),.001),v)),0.,1.),2.),d=length(cameraPosition-p);
    vec2 g=abs(fract(q)-.5),w=max(fwidth(q),.001);vec2 l=smoothstep(w*1.5+.02,w*.4,.5-g)*smoothstep(.75,.2,w);float dot2=smoothstep(.2,.06,length(.5-g))*smoothstep(.5,.15,max(w.x,w.y));
    float run=pow(max(0.,.5+.5*sin(tail*3.2+uTime*4.)),6.);vec3 t=${tint};vec3 c=t*(max(l.x,l.y)*.62+f*.5+run*.16+.07)+vec3(.8,1.,1.)*dot2*.9;
    c+=vec3(.01,.05,.08);float fade=exp(-pow(d*.012,1.4));vec3 w2=water(-v);gl_FragColor=vec4(mix(w2,c*mix(1.,.9,uDay)+w2*.25,fade),1.);}`, { side: THREE.DoubleSide, uniforms: { uKick: { value: 0 }, uGo: { value: 0 } } });

// Sparks and bubbles that are left behind and fade.
function trailOf(n, o) {
  const g = new THREE.BufferGeometry(), P = new Float32Array(n * 3), D = new Float32Array(n * 4).fill(-99); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('aD', new THREE.BufferAttribute(D, 4)); let i = 0;
  const m = free(new THREE.Points(g, shader(`uniform float uH;attribute vec4 aD;varying float a;varying float r;void main(){float t=uTime-aD.x,k=clamp(t/${o.life.toFixed(1)},0.,1.);vec3 q=position;r=aD.z;
      ${o.rise ? `q.y+=t*(1.1+aD.z);q.x+=sin(t*5.+aD.z*40.)*.09;q.z+=cos(t*4.3+aD.z*40.)*.09;if(q.y>${L(SEA)})k=1.;` : 'q+=(vec3(vnoise(position.xz*.9+t*.3),vnoise(position.xy*.9+t*.24+3.),vnoise(position.yz*.9-t*.3+8.))-.5)*t*.75;'}
      a=k<=0.||k>=1.?0.:(1.-k)*aD.w;vec4 v=viewMatrix*vec4(q,1.);gl_Position=projectionMatrix*v;gl_PointSize=a<=0.?0.:clamp(aD.y*uH/max(-v.z,.2)*${o.rise ? '(1.+k)' : '(1.-k*.6)'},1.,${o.rise ? 40 : 22}.);a*=exp(v.z*.02)*smoothstep(.2,1.,-v.z);}`,
    o.rise ? `varying float a,r;void main(){vec2 q=gl_PointCoord-.5;float l=length(q)*2.;if(l>1.)discard;float e=smoothstep(.55,.95,l)*(1.-smoothstep(.95,1.,l)),s=smoothstep(.3,.1,length(q-vec2(-.14,-.16))*2.);gl_FragColor=vec4((uUp+.25)*(e*.8+s+.06)*min(1.,a*2.),1.);}`
      : `varying float a,r;void main(){float l=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(mix(vec3(.1,.75,1.),vec3(.75,1.,1.),step(.7,r))*pow(max(1.-l,0.),1.7)*a*1.6,1.);}`, glowing)));
  return { m, put(x, y, z, size, power = 1) { P.set([x, y, z], i * 3); D.set([W.uTime.value, size, Math.random(), power], i * 4); i = (i + 1) % n; g.attributes.position.needsUpdate = g.attributes.aD.needsUpdate = true; } };
}

/* ---------- the whole sea ---------- */
export function buildOcean(world, bridges) {
  const scene = new THREE.Scene(), R = rng(4412), HB = new GB();

  // Colliders: the island's wall with a gap for the outfall, what stands on the bottom, and the pier overhead.
  const deep = -60, top = -.5;
  for (const s of [-1, 1]) world.box(s * (X - 3), 0, 6, Z * 2, deep, top);
  world.box(0, Z - 3, X * 2, 6, deep, top);
  const gap = PIPE.half + 1, cut = [[-X, PIPE.x - gap], [PIPE.x + gap, X]]; for (const [a, b] of cut) world.box((a + b) / 2, -Z + 3, b - a, 6, deep, top);
  world.box(PIPE.x, -Z + 3, gap * 2, 6, deep, PIPE.floor); world.box(PIPE.x, -Z + 3, gap * 2, 6, PIPE.floor + 7.5, top);
  corridor(world, PIPE.mouth, PIPE.lock + 15); world.box(PIPE.x, (PIPE.mouth - Z) / 2, gap * 2 + 1, -PIPE.mouth - Z, PIPE.floor - 1, PIPE.floor);
  world.box(-168, 338, 56, 68, -1.2, .1);

  /* walls and everything built */
  const conc = rgb('#7d8c8e'), rust = rgb('#6b4028'), iron = rgb('#4b5a60'), wallAt = (a, b, c, d, y0, y1, n) => HB.quad(v3(a, y0, b), v3(c, y0, d), v3(c, y1, d), v3(a, y1, b), n, undefined, conc);
  const low = -52, hi = 0, h = PIPE.r + 1, cy = PIPE.floor + PIPE.mid;
  for (const s of [-1, 1]) wallAt(s * X, -Z, s * X, Z, low, hi, v3(s, 0, 0)); wallAt(-X, Z, X, Z, low, hi, v3(0, 0, 1));
  for (const [a, b, c, d] of [[-X, PIPE.x - h, low, hi], [PIPE.x + h, X, low, hi], [PIPE.x - h, PIPE.x + h, low, cy - h], [PIPE.x - h, PIPE.x + h, cy + h, hi]]) wallAt(a, -Z, b, -Z, c, d, v3(0, 0, -1));
  // Buttresses give the long walls some shape.
  for (let t = -372; t <= 372; t += 31) { if (Math.abs(t - PIPE.x) > 14) HB.box(t, low, -Z - 1, 3.2, low * -1 - 3.5, 3, conc); HB.box(t, low, Z + 1, 3.2, -low - 3.5, 3, conc); if (Math.abs(t) < 296) for (const s of [-1, 1]) HB.box(s * (X + 1), low, t, 3, -low - 3.5, 3.2, conc); }
  for (let i = -2; i <= 2; i++) for (let j = 0; j < 5; j++) { const x = -168 + i * 12, z = 304 + j * 16; if (!j) continue; HB.box(x, low, z, 1.3, -low - 1.2, 1.3, conc); world.cyl(x, z, .8, deep, top); } HB.box(-168, -1.6, 338, 56, .5, 68, rust, 0, { skip: 't' });
  for (const { side, z } of bridges) for (let x = 440; x < 800; x += 62) for (const s of [-1, 1]) { HB.box(side * x, low, z + s * 5, 4, -low, 3.4, conc); HB.box(side * x, low, z + s * 5, 7, 16, 6, conc); world.box(side * x, z + s * 5, 4, 3.4, deep, top); }
  // The outfall: a ribbed pipe on two saddles, with what is left of its grating.
  HB.mtx(new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(PIPE.x, cy, -Z)); const run = -PIPE.mouth - Z; for (let i = 0; i < 4; i++) HB.lathe([[PIPE.r + .3, i * run / 4], [PIPE.r + .3, i * run / 4 + run / 4 - .5], [PIPE.r + .65, i * run / 4 + run / 4 - .5], [PIPE.r + .65, (i + 1) * run / 4]], 36, i % 2 ? rust : iron); HB.home();
  for (const z of [-307, -313]) HB.box(PIPE.x, low, z, 7, cy - PIPE.r - low + .8, 1.6, conc);
  for (const [dx, y0, y1] of [[-3.6, -2.4, 2.4], [-2.7, -3.4, -.4], [-2.7, 1.9, 3.4], [2.8, 1.3, 3.3], [3.6, -2.4, 2.4]]) HB.box(PIPE.x + dx, cy + y0, PIPE.mouth + .2, .16, y1 - y0, .16, rust);
  // Lime lamps along the foot of the north wall lead to it.
  const lamps = [], lime = rgb('#c9f02e'); for (let k = 1; k <= 13; k++) for (const s of [-1, 1]) { const x = PIPE.x + s * k * 24; if (Math.abs(x) > 380) continue; const y = lerp(cy - 3, -27, k / 13); HB.box(x, y - .3, -Z - 2.7, .9, .6, .7, lime, 1); lamps.push([x, y, -Z - 3.2, '#c9f02e', 5, .8 * k]); }
  // Lost things: a Rust Line carriage, containers, cars and a fallen sign.
  const put = (x, z, a, tilt, f, w, d) => { const y = seabed(x, z); HB.mtx(new THREE.Matrix4().compose(v3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, a, tilt * .7)), v3(1, 1, 1))); f(); HB.home(); if (w) { const r = Math.max(w, d) / 2; for (let k = -1; k <= 1; k++) { const o = k * (d / 2 - w / 2); world.cyl(x + Math.sin(a) * o, z + Math.cos(a) * o, w / 2 + .3, deep, y + (w > 5 ? 4 : 2.6)); if (r <= w / 2) break; } } };
  const wagon = () => { HB.box(0, -.4, 0, 3.4, .9, 13, iron); HB.box(0, 3.1, 0, 3.5, .35, 13, rust); for (const s of [-1, 1]) { HB.box(s * 1.65, .5, 0, .12, 1, 13, rust); for (let k = -4; k <= 4; k++) HB.box(s * 1.65, 1.5, k * 1.55, .14, 1.6, .45, rust); HB.box(0, .5, s * 6.45, 3.4, 2.6, .12, rust); } HB.box(0, 2.95, 0, .3, .08, 9, rgb('#ffb060'), .55); };
  const car = c => () => { HB.box(0, .1, 0, 1.8, .65, 4.2, c); HB.box(0, .75, -.2, 1.55, .55, 2.1, iron); for (const s of [-1, 1]) HB.box(s * .6, .4, 2.1, .3, .16, .05, rgb('#ffd9a0'), .7); };
  const crate = c => () => { HB.box(0, -.6, 0, 2.5, 2.7, 6.2, c); for (let k = -9; k <= 9; k++) for (const s of [-1, 1]) HB.box(s * 1.27, -.5, k * .32, .08, 2.5, .13, c); };
  put(98, -352, .7, .1, wagon, 4, 13); put(-60, -346, 2.2, -.08, wagon, 4, 13); put(150, -348, 1.1, .2, car(rgb('#7a2f2a')), 2, 4); put(172, -336, 2.6, -.24, car(rgb('#2f6a7a')), 2, 4);
  for (const [x, z, a, c] of [[440, -90, .4, '#8a3b28'], [446, -86, 1.7, '#2b6e78'], [-430, 40, .9, '#8a7a28'], [-436, 47, 2.4, '#8a3b28'], [40, 350, .3, '#2b6e78'], [210, -360, 2, '#8a7a28']]) put(x, z, a, .12, crate(rgb(c)), 3, 6);
  for (let i = 0; i < 90; i++) { const s = i % 4, along = (R() - .5) * (s < 2 ? 720 : 560), out = 6 + R() * 90, x = s < 2 ? along : (s === 2 ? 1 : -1) * (X + out), z = s < 2 ? (s ? 1 : -1) * (Z + out) : along, r = .6 + R() ** 3 * 4; if (Math.abs(x - PIPE.x) < 9 && z < 0 && z > -345) continue; put(x, z, R() * 6, R() * .5, () => { HB.lathe([[0, r * .75], [r * .5, r * .62], [r * .9, r * .15], [r * .95, -r * .6]], 7, rgb('#4a5a58')); }); if (r > 2) world.cyl(x, z, r * .85, deep, seabed(x, z) + r * .6); }
  const built = new THREE.Mesh(HB.geo(), shader(`attribute vec3 aCol;attribute float aGlow;varying vec3 p,n,k;varying float g;void main(){p=position;n=normal;k=aCol;g=aGlow;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    `varying vec3 p,n,k;varying float g;void main(){vec3 m=normalize(n);vec2 q=abs(m.x)>.7?p.zy:abs(m.y)>.7?p.xz:p.xy;float d=length(p-cameraPosition),near=1.-smoothstep(35.,95.,d);
      vec2 cell=q/vec2(7.75,5.);vec2 e=abs(fract(cell)-.5)*vec2(7.75,5.);float joint=max(smoothstep(3.78,3.86,e.x),smoothstep(2.42,2.49,e.y))*step(.35,k.g);
      float stain=vnoise(q*vec2(.9,.16)+3.)*.6+vnoise(q*2.7)*.4,weed=smoothstep(.45,.75,vnoise(q*vec2(.5,.35)+9.)*.7+vnoise(q*vec2(3.,1.2))*.4)*(1.-smoothstep(-4.,-46.,p.y)*.6);
      vec3 alb=k*(.45+.75*stain)*(1.-.6*joint);alb=mix(alb,vec3(.05,.2,.13)*(.6+.8*vnoise(q*9.)),weed*.7);
      float barn=smoothstep(.74,.86,vnoise(q*6.))*near;alb+=barn*.16;
      vec3 c=alb*lit(p,m);
      float dots=smoothstep(.86,.97,vnoise(q*3.1+20.))*smoothstep(.5,.72,vnoise(q*.13+uTime*.05));c+=vec3(.05,.75,.95)*dots*near*mix(1.,.25,uDay);
      float ping=exp(-pow((d-uPing*46.)*.35,2.))*(1.-uPing);c+=vec3(.1,.7,.9)*ping*(.1+joint*.5)*(1.-uCalm*.6);
      c+=k*g*1.35;gl_FragColor=vec4(haze(c,p,1.),1.);}`)); built.frustumCulled = false; scene.add(built, glows(lamps));

  /* open water, the surface from below, and the bottom */
  const dome = free(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 24), shader(`varying vec3 d;void main(){d=position;vec4 q=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=q.xyww;}`,
    `varying vec3 d;void main(){vec3 v=normalize(d);float k=mix(1.,.55,smoothstep(-6.,-44.,cameraPosition.y));vec3 c=water(v)*k;c+=uUp*shafts(cameraPosition,v,62.)*mix(.85,1.1,uDay);gl_FragColor=vec4(c,1.);}`, { side: THREE.BackSide, depthTest: false, depthWrite: false }))); dome.renderOrder = -10;
  const skin = free(new THREE.Mesh(new THREE.CircleGeometry(420, 64).rotateX(Math.PI / 2), shader(`varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    `varying vec3 p;float wave(vec2 q){return vnoise(q*.35+uTime*.32)*1.+vnoise(q*.9-uTime*.45)*.42+vnoise(q*2.4+uTime*.7)*.13;}
     void main(){vec3 v=p-cameraPosition;float d=length(v);v/=d;float e=.12+d*.004;vec2 q=p.xz;float a=wave(q);vec2 g=vec2(wave(q+vec2(e,0.))-a,wave(q+vec2(0.,e))-a)/e*.34*exp(-d*.012);
       vec3 n=normalize(vec3(g.x,1.,g.y));float c=dot(v,n),s2=1.77*(1.-c*c);float open=smoothstep(1.02,.8,s2); // the round window straight up
       vec3 out1=vec3(v.x*1.33,sqrt(max(.02,1.-min(s2,1.))),v.z*1.33);vec3 sky=skyCol(normalize(out1+vec3(-g.x,0.,-g.y)))*1.25+uUp*.55;
       vec3 back=water(reflect(v,-n))*1.05+uUp*.16;float line=pow(1.-abs(2.*fract(a*1.6)-1.),6.)*exp(-d*.02);
       vec3 col=mix(back,sky,open)+uUp*(line*.45+net(q*1.1)*.5*exp(-d*.02));col+=uSunCol*pow(max(0.,dot(normalize(out1+vec3(-g.x*2.,0.,-g.y*2.)),uSunDir)),60.)*open*1.5;gl_FragColor=vec4(haze(col,p,.7),1.);}`, { side: THREE.DoubleSide }))); skin.position.y = SEA;
  const STEP = 2.5, bed = free(new THREE.Mesh(new THREE.PlaneGeometry(400, 400, 160, 160).rotateX(-Math.PI / 2), shader(`varying vec3 p,n;void main(){p=(modelMatrix*vec4(position,1.)).xyz;p.y=seabed(p.xz);float e=.8;n=normalize(vec3(p.y-seabed(p.xz+vec2(e,0.)),e,p.y-seabed(p.xz+vec2(0.,e))));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    `varying vec3 p,n;void main(){if(shore(p.xz)<-3.)discard;float d=length(p-cameraPosition),near=1.-smoothstep(18.,60.,d);
      float rip=sin(p.x*2.1+p.z*3.4+vnoise(p.xz*.4)*7.)*.5+.5,gr=vnoise(p.xz*5.)*.5+vnoise(p.xz*13.)*.5,patch1=vnoise(p.xz*.05+3.)*.65+vnoise(p.xz*.23)*.35;
      vec3 m=normalize(n+vec3(rip-.5,0.,gr-.5)*.28*near);vec3 alb=mix(vec3(.34,.38,.36),vec3(.14,.2,.2),smoothstep(.35,.7,patch1))*(.78+.25*rip*near+.2*gr);
      vec3 c=alb*lit(p,m);
      // depth lines and a field of points, as if the bottom were being scanned
      float hh=p.y*1.15+vnoise(p.xz*.08)*1.1,w=max(fwidth(hh),.0005),l=smoothstep(w*1.6,w*.3,abs(fract(hh)-.5))*smoothstep(.55,.12,w);
      float flow=smoothstep(.38,.78,vnoise(p.xz*.035+vec2(uTime*.05,-uTime*.035))),ping=exp(-pow((d-uPing*78.)*.16,2.))*(1.-uPing)*step(.001,uPing)*(1.-uCalm*.7);
      vec2 cell=p.xz/.62,f=fract(cell)-.5;float id=hash(floor(cell)),fw=max(fwidth(cell.x),fwidth(cell.y)),pt=smoothstep(.26,.06,length(f))*step(.45,id)*smoothstep(.7,.15,fw)*(.5+.5*sin(uTime*(.6+id)+id*40.));
      float power=mix(1.,.34,uDay);vec3 cy=mix(vec3(.02,.62,.86),vec3(.3,1.,.94),flow);
      c+=cy*(l*(.16+.85*flow+1.1*ping)+pt*(.1+.75*flow+1.2*ping))*power+cy*ping*.07;
      gl_FragColor=vec4(haze(c,p,1.),1.);}`))); scene.add(dome, bed, skin);

  /* weed and grass that follow you about, always growing from the same places */
  const leaf = (n, area, tall, w, seg, body) => { const g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(1, 1, 1, seg).translate(0, .5, 0); g.index = b.index; g.setAttribute('position', b.attributes.position); const at = new Float32Array(n * 4); for (let i = 0; i < at.length; i++) at[i] = R(); g.setAttribute('iAt', new THREE.InstancedBufferAttribute(at, 4)); g.instanceCount = n;
    return free(new THREE.Mesh(g, shader(`attribute vec4 iAt;varying vec3 p;varying float u,s;void main(){u=position.y;s=iAt.z;vec2 o=mod(iAt.xy*${area}.-cameraPosition.xz,${area}.)-${area / 2}.+cameraPosition.xz,cell=floor(o/${area}.+.5);
        float grow=smoothstep(${body.patch},vnoise(o*.045+5.));if(shore(o)<1.5||distance(o,vec2(${PIPE.x}.,-316.))<9.)grow=0.;float h=${tall}*(.35+.65*iAt.z)*grow;h=min(h,-3.-seabed(o));float a=iAt.w*6.283+u*${body.twist}+uWorld*.12;
        vec2 bend=vec2(sin(uWorld*.7+o.x*.13+u*2.6),cos(uWorld*.55+o.y*.11+u*2.2))*u*u*h*.13;vec2 away=o-uMe.xz;float l=length(away);bend+=away/max(l,.1)*exp(-l*.8)*u*1.4*step(abs(uMe.y-(seabed(o)+u*h)),4.);
        float wide=${w}*(1.-u*u)*(.6+.6*iAt.z)*step(.01,grow)*(1.+.5*sin(u*${body.frill}));p=vec3(o.x+cos(a)*position.x*wide+bend.x,seabed(o)-.1+u*h,o.y+sin(a)*position.x*wide+bend.y);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      `varying vec3 p;varying float u,s;void main(){${body.frag}gl_FragColor=vec4(haze(c,p,0.),1.);}`, { side: THREE.DoubleSide }))); };
  const kelp = leaf(420, 150, '19.', '.5', 26, { patch: '.52,.7', twist: '9.', frill: '80.', frag: 'vec3 c=mix(vec3(.04,.12,.08),vec3(.22,.34,.12),u)*(lit(p,vec3(0.,.6,.8))+.1);c+=mix(vec3(.05,.55,.6),vec3(.8,.9,.25),step(.8,s))*pow(u,5.)*.4;' });
  const grass = leaf(2600, 56, '1.15', '.07', 4, { patch: '.36,.6', twist: '1.', frill: '0.', frag: 'vec3 c=mix(vec3(.03,.1,.09),vec3(.12,.32,.26),u)*(lit(p,vec3(0.,1.,0.))+.1);c+=mix(vec3(.02,.75,.85),mix(vec3(1.,.45,.2),vec3(.8,.3,1.),step(.93,s)),step(.86,s))*pow(u,3.)*(.35+.65*smoothstep(.8,.86,s))*mix(1.,.5,uDay);' });
  scene.add(kelp, grass);

  /* drifting specks */
  const speck = (() => { const n = 1500, q = new Float32Array(n * 3); for (let i = 0; i < q.length; i++) q[i] = R(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(q, 3));
    return free(new THREE.Points(g, shader(`uniform float uH;varying float a,b;void main(){vec3 o=position*46.+vec3(uWorld*.22,-uWorld*.1,uWorld*.15)+vec3(sin(uWorld*.4+position.y*30.),cos(uWorld*.3+position.x*30.),0.)*.4;o=mod(o-cameraPosition,46.)-23.+cameraPosition;
      b=step(.965,fract(position.x*91.7));vec4 v=viewMatrix*vec4(o,1.);float d=-v.z;a=smoothstep(.4,2.,d)*(1.-smoothstep(13.,22.,length(o-cameraPosition)))*step(o.y,${L(SEA - .3)})*(.3+.7*position.z)*(shore(o.xz)<0.?.25:1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp((.035+.05*fract(position.y*17.)+b*.34)*uH/max(d,.2),1.,b>.5?70.:9.);}`,
      `varying float a,b;void main(){float l=length(gl_PointCoord-.5)*2.;float s=b>.5?(1.-smoothstep(.8,1.,l))*(.07+.08*smoothstep(.5,.9,l)):pow(max(1.-l,0.),1.6)*.6;gl_FragColor=vec4((uUp*.8+vec3(.1,.3,.35))*s*a,1.);}`, glowing))); })(); speck.renderOrder = 8; scene.add(speck);

  /* jellyfish */
  const NJ = 30, jelly = free(new THREE.InstancedMesh(jellyGeo(), jellyMat(), NJ)), J = [], O = new THREE.Object3D(), AREA = 170; { const tint = new Float32Array(NJ * 3), seed = new Float32Array(NJ * 2);
    for (let i = 0; i < NJ; i++) { const home = i < 9; J.push({ home, x: home ? PIPE.x + (R() - .5) * 78 : R() * AREA, z: home ? -332 - R() * 46 : R() * AREA, y: home ? -10 - R() * 17 : -8 - R() * 23, s: i % 7 === 3 ? 2.6 + R() : .7 + R() * 1.1, a: R() * TAU, k: R() }); tint.set(TINTS[R() < .7 ? i % 3 : 3 + i % 3], i * 3); seed.set([R(), R()], i * 2); }
    jelly.geometry.setAttribute('iTint', new THREE.InstancedBufferAttribute(tint, 3)); jelly.geometry.setAttribute('iSeed', new THREE.InstancedBufferAttribute(seed, 2)); jelly.renderOrder = 5; scene.add(jelly); }

  /* shoals */
  const NF = 460, shoalM = shoalMat(), fishG = new THREE.SphereGeometry(.5, 6, 6).scale(.16, .34, .9); { const tail = fishG.attributes.position; for (let i = 0; i < tail.count; i++) if (tail.getZ(i) < -.36) { tail.setY(i, tail.getY(i) + (i % 2 ? .16 : -.16)); tail.setX(i, tail.getX(i) * .2); } }
  const fish = new THREE.InstancedBufferGeometry(); fish.index = fishG.index; for (const k of ['position', 'normal']) fish.setAttribute(k, fishG.attributes[k]); { const at = new Float32Array(NF * 4); for (let i = 0; i < NF; i++) at.set([i % 4, R(), R(), R()], i * 4); fish.setAttribute('iFish', new THREE.InstancedBufferAttribute(at, 4)); fish.instanceCount = NF; } scene.add(free(new THREE.Mesh(fish, shoalM)));
  const shoals = [0, 1, 2, 3].map(i => ({ p: shoalM.uniforms.uShoal.value[i], a: i * 1.7, r: 30 + i * 17, h: .3 + i * .16, t: i * 9 })); shoals.forEach(s => s.p.set(1e5, 0, 1e5));

  /* dolphins and a ray */
  const dg = dolphinGeo(), swimmers = [], spark = trailOf(720, { life: 3.2 }), bubbles = trailOf(150, { life: 7, rise: true }); scene.add(spark.m, bubbles.m); spark.m.renderOrder = bubbles.m.renderOrder = 7;
  const KICK = 's.y+=sin(uKick-position.z*1.5)*.16*smoothstep(1.2,-1.8,position.z)*uGo;s.y+=sin(uKick-1.2)*.12*smoothstep(-1.2,-1.9,position.z)*uGo;';
  const add = (geo, move, tint, o) => { const m = new THREE.Mesh(geo, lineMat(move, tint)); m.rotation.order = 'YXZ'; m.frustumCulled = false; m.scale.setScalar(o.size); scene.add(m); swimmers.push({ m, v: v3(0, 0, 1), roll: 0, ...o }); };
  for (let i = 0; i < 3; i++) add(dg, KICK, i === 2 ? 'vec3(.25,.9,.85)' : 'vec3(.05,.72,1.)', { size: 1.25 - i * .18, pod: i, top: 38, a: i * 2.1 });
  for (let i = 0; i < 2; i++) add(rayGeo(), 'float wing=abs(position.x);s.y+=sin(uKick*.42-wing*.9)*wing*wing*.13;', 'vec3(.42,.5,1.)', { size: 1.5 - i * .5, ray: true, top: 6, a: i * 3 });

  const goal = v3(), dir = v3(), old = v3(); let breath = 0, pingT = 0, awake = false;
  const colours = { up: [rgb('#1d86a8'), rgb('#7fe0f2')], mid: [rgb('#06324c'), rgb('#1c86b4')], deep: [rgb('#010812'), rgb('#063a62')] }, mixIn = (u, [a, b], k) => u.value.set(lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k));
  const clear = p => { const s = shore(p.x, p.z); if (s < 7) { if (Math.abs(p.x) - X > Math.abs(p.z) - Z) p.x = Math.sign(p.x || 1) * (X + 7); else p.z = Math.sign(p.z || 1) * (Z + 7); } p.y = clamp(p.y, seabed(p.x, p.z) + 2, SEA - 2); return p; };

  return {
    scene, clear, jelly, swimmers, shoals,
    light() { const d = clamp(1 - G.uLamp.value, 0, 1) ** 1.3; W.uDay.value = d; mixIn(W.uUp, colours.up, d); mixIn(W.uMid, colours.mid, d); mixIn(W.uDeep, colours.deep, d); },
    near(p) { W.uMe.value.set(p.x, p.y + 1, p.z); },
    /* seen: is the camera under water. swim: is the player. */
    update(dt, pace, t, eye, p, v, swim, calm) {
      this.light(); W.uMe.value.set(p.x, p.y + 1, p.z); W.uCalm.value = calm ? 1 : 0; const fresh = !awake || old.distanceToSquared(p) > 900; awake = true; old.copy(p);
      dt = Math.min(dt, .05); const d = dt * pace, w = G.uWorld.value; pingT += dt; W.uPing.value = swim ? Math.min(1, (pingT % 9) / 3.2) % 1 : 0;
      bed.position.set(Math.round(eye.x / STEP) * STEP, 0, Math.round(eye.z / STEP) * STEP); skin.position.x = eye.x; skin.position.z = eye.z;
      J.forEach((j, i) => { let x = j.x + Math.sin(w * .05 + j.a) * 3, z = j.z + Math.cos(w * .043 + j.a) * 3, y = j.y + Math.sin(w * .16 + j.a * 3) * 1.6; if (!j.home) { x = ((x - eye.x) % AREA + AREA * 1.5) % AREA - AREA / 2 + eye.x; z = ((z - eye.z) % AREA + AREA * 1.5) % AREA - AREA / 2 + eye.z; }
        const room = shore(x, z) - j.s * 1.4; O.position.set(x, Math.max(y, seabed(x, z) + 3 + j.s * 2), z); const e = Math.hypot(x - eye.x, z - eye.z), k = room < 0 || O.position.y > SEA - j.s ? 0 : j.home ? 1 : clamp((AREA / 2 - 1 - Math.max(Math.abs(x - eye.x), Math.abs(z - eye.z))) / 8, 0, 1); // grows in at the edge of sight
        const close = Math.hypot(e, y - p.y); O.rotation.set(Math.sin(w * .11 + j.a) * .28, j.a, Math.cos(w * .13 + j.a) * .28); O.scale.setScalar(j.s * k * (1 - .08 * Math.exp(-close))); O.updateMatrix(); jelly.setMatrixAt(i, O.matrix); }); jelly.instanceMatrix.needsUpdate = true;
      shoals.forEach((s, i) => { s.t += d; shoalM.uniforms.uSwim.value[i] = s.t * .55; s.a += d * .035; goal.set(p.x + Math.cos(s.a) * s.r, lerp(-7, seabed(p.x, p.z) + 6, s.h), p.z + Math.sin(s.a) * s.r); clear(goal); const far = s.p.distanceToSquared(goal) > 150 ** 2; if (far || fresh) s.p.copy(goal); else s.p.lerp(goal, 1 - Math.exp(-d * .12)); clear(s.p); });
      const speed = swim ? v.length() : 0, hx = speed > 2 ? v.x / speed : Math.sin(t * .1), hz = speed > 2 ? v.z / speed : Math.cos(t * .1);
      swimmers.forEach((s, i) => { const q = s.m.position; s.a += d * (s.ray ? .07 : .55); const r = s.ray ? 26 + i * 6 : speed > 6 ? 5 + s.pod * 1.8 : 9 + s.pod * 3;
        goal.set(p.x + Math.cos(s.a) * r + hx * speed * .55, (s.ray ? Math.max(p.y - 5, seabed(p.x, p.z) + 6) + Math.sin(s.a * 2) * 3 : p.y + 1 + Math.sin(s.a * 1.7 + i) * 3), p.z + Math.sin(s.a) * r + hz * speed * .55); clear(goal);
        if (fresh || q.distanceToSquared(p) > (s.ray ? 140 : 110) ** 2) { q.copy(goal).addScaledVector(dir.set(Math.cos(s.a), 0, Math.sin(s.a)), 45); clear(q); s.v.set(0, 0, 0); }
        dir.subVectors(goal, q); const far = dir.length(), pacev = Math.min(s.top, s.ray ? 1.5 + far * .22 : 4 + far * 1.1 + speed * .5); dir.multiplyScalar(pacev / Math.max(far, .1)); const mine = p.distanceTo(q); if (mine < 3.2) dir.addScaledVector(goal.subVectors(q, p).normalize(), 5); // no bumping into you
        const yaw0 = Math.atan2(s.v.x, s.v.z); s.v.lerp(dir, 1 - Math.exp(-d * (s.ray ? .6 : 1.9))); q.addScaledVector(s.v, d); clear(q); const vv = s.v.length();
        if (vv > .3) { const yaw = Math.atan2(s.v.x, s.v.z), turn = Math.atan2(Math.sin(yaw - yaw0), Math.cos(yaw - yaw0)) / Math.max(d, .001); s.roll += (clamp(-turn * .5, -.9, .9) - s.roll) * Math.min(1, d * 3); s.m.rotation.set(-Math.asin(clamp(s.v.y / vv, -.9, .9)), yaw, s.roll); }
        const un = s.m.material.uniforms; un.uKick.value += d * (3 + vv * .55); un.uGo.value = .7 + Math.min(1, vv / 14) * .5;
        if (!s.ray && d > 0) { s.m.updateMatrixWorld(); for (let k = 0; k < (vv > 6 ? 2 : Math.random() < .5 ? 1 : 0); k++) { dir.set((Math.random() - .5) * .5, (Math.random() - .5) * .4, -1.2 - Math.random() * .8).applyMatrix4(s.m.matrixWorld); spark.put(dir.x, dir.y, dir.z, .05 + Math.random() * .09, Math.min(1, .35 + vv * .05)); } } });
      if (swim && (breath += dt) > (speed > 14 ? .1 : breath % 4 < 1 ? .12 : 4)) { breath = speed > 14 ? 0 : breath > 4 ? 0 : breath; if (Math.random() < .6) bubbles.put(p.x + (Math.random() - .5) * .5, p.y + 1.5, p.z + (Math.random() - .5) * .5, .035 + Math.random() * .06); }
    },
    splash(p) { for (let i = 0; i < 60; i++) { const a = Math.random() * TAU, r = Math.random() * 1.6; bubbles.put(p.x + Math.cos(a) * r, SEA - .4 - Math.random() * 3.4, p.z + Math.sin(a) * r, .04 + Math.random() * .12); } },
    sleep() { awake = false; },
  };
}
// Pipe and lock are separate so the sea can be drawn before anyone has been in B1.
export function pipeOutdoors(scene) { const lock = buildPipe(scene, true, PIPE.mouth, PIPE.lock + 15); scene.add(plate(PIPE.mouth, -1, true)); sign(scene, 'OUTFALL / B1', PIPE.x, PIPE.floor + PIPE.mid + 6.6, PIPE.mouth, 5, '#c9f02e'); return lock; }
/* In the city: a blinking buoy over the outfall. */
export function buoy(scene) {
  const root = scene; scene = new THREE.Group(); scene.userData = { x: PIPE.x, z: PIPE.mouth - 8 }; root.add(scene);
  const g = new GB(), y = SEA; g.at(PIPE.x, y, PIPE.mouth - 8); g.lathe([[0, -.6], [1.1, -.5], [1.25, .2], [1, .6], [.35, .9], [.28, 2.6], [0, 2.7]], 14, rgb('#c9f02e')); g.home();
  const m = new THREE.Mesh(g.geo(), new THREE.ShaderMaterial({ uniforms: { ...G }, vertexShader: 'varying vec3 n,p;void main(){n=normal;p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: COMMON + 'varying vec3 n,p;void main(){vec3 c=mix(vec3(.75,.9,.15),vec3(.9),step(.5,fract(p.y*.8)))*(uAmbSky*(.8+.4*n.y)+uKey*max(dot(normalize(n),uSunDir),0.)+.08);gl_FragColor=vec4(c,1.);}' }));
  scene.add(m, glows([[PIPE.x, y + 3, PIPE.mouth - 8, '#c9f02e', 7, 1.3]])); sign(scene, 'DIVE / B1 OUTFALL', PIPE.x, y + 5.4, PIPE.mouth - 8, 5, '#c9f02e');
  return scene;
}
