// The plaza orbs: each is thousands of steel beads. They rain out of a shower head, stream over an invisible globe in slanting
// bands, drip off the bottom and start again. Walk or fly up to one and the beads swing out of your way.
import * as THREE from 'three';
import { COMMON, G, GB, clamp, glows, rgb, v3 } from './core.js';

const HEAD = 2.6, FOOT = .54; // height of the shower above the globe, top of the pedestal
const FLOW = `uniform vec4 uOrb,uPush;
float slant(vec3 d,float t){return atan(d.x,d.z)*4.+d.y*10.+vnoise(d.xz*1.9+d.y+vec2(t*.13,uOrb.w))*4.-t*.5;}
float swell(vec3 d,float t){return vnoise(d.xy*1.6+vec2(t*.21,uOrb.x))+vnoise(d.zy*2.1-vec2(t*.17,uOrb.z))-1.;}
vec3 surface(vec3 d,float t,float k){ // where the skin of the globe is in this direction, and how it gives way
  vec3 p=uOrb.xyz+d*uOrb.w*k*(1.+.04*sin(slant(d,t))+.12*swell(d,t));vec3 a=p-uPush.xyz;a.y*=.6;float l=length(a),r=1.9;
  if(l<r)p+=normalize(vec3(a.x,a.y*.6,a.z)+d*.35)*(r-l)*uPush.w*(1.+.25*sin(l*9.-uTime*7.));return p;}
`;
const LIGHT = `vec3 steel(vec3 n,vec3 d,vec3 v,float b){float day=1.-min(uLamp,1.),top=smoothstep(-.75,.95,d.y);vec3 r=reflect(-v,n);
  vec3 c=vec3(.74,.86,1.)*(.30+.22*n.y+1.7*top*top*(.45+.55*n.y))*mix(1.,.8,day)+uAmbSky*(.3+.3*n.y)+uKey*max(dot(n,uSunDir),0.)*.6;
  c+=mix(vec3(.25,.45,.7),skyCol(vec3(r.x,abs(r.y),r.z)),.5)*pow(1.-max(dot(n,v),0.),2.)*.9;return c*(.30+.95*b*b)*mix(1.4,1.05,day);}
vec3 hazed(vec3 c,vec3 p){vec3 v=p-cameraPosition;return mix(c,skyCol(normalize(vec3(v.x,max(v.y,0.)*.6,v.z))),min(.78+.19*uMist,1.-exp(-length(v)*uFog*(.55+.6*uMist))));}
`;

export function buildOrbs(scene, list) { // list: x, z, radius
  const quad = new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), plate = new GB(), mist = [], push = v3(0, -50, 0), step = v3(); let near = 0;
  const uPush = { value: new THREE.Vector4(0, -50, 0, 0) };
  const orbs = list.map(([x, z, R], n) => {
    const y = FOOT + 1.15 + R * 1.12, uOrb = { value: new THREE.Vector4(x, y, z, R) }, full = Math.round(5200 * R * R), g = new THREE.InstancedBufferGeometry(), a = new Float32Array(full * 4); let s = 71 + n * 13; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < a.length; i++) a[i] = rnd();
    g.setAttribute('position', new THREE.BufferAttribute(quad, 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('iA', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = full; g.boundingSphere = new THREE.Sphere(v3(x, y, z), R + HEAD + 2);
    const uniforms = { ...G, uOrb, uPush, uBig: { value: 1 } };
    const beads = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms, vertexShader: COMMON + FLOW + `attribute vec4 iA;uniform float uBig;varying vec2 q;varying vec3 p,d;varying float w,b;
      void main(){float t=uWorld,R=uOrb.w,f=fract(iA.y+t*(.026+.014*iA.z)),a=iA.x*6.28318;vec3 c;
        float s0=.62*sqrt(iA.w),c0=sqrt(1.-s0*s0);b=1.;
        if(f<.05){float k=f/.05;d=vec3(sin(a)*s0,c0,cos(a)*s0);vec3 e=surface(d,t,1.);c=mix(vec3(uOrb.x+sin(a)*s0*R*.8,uOrb.y+R+${HEAD.toFixed(1)},uOrb.z+cos(a)*s0*R*.8),e,vec3(k,k*k,k));b=.8;}
        else{float k=min(1.,(f-.05)/.87),cy=mix(c0,-.995,k);a+=k*1.5;d=vec3(sin(a)*sqrt(1.-cy*cy),cy,cos(a)*sqrt(1.-cy*cy));
          for(int i=0;i<2;i++){a+=.085*cos(slant(d,t));d=vec3(sin(a)*sqrt(1.-cy*cy),cy,cos(a)*sqrt(1.-cy*cy));} // gather into bands
          b=.5+.5*sin(slant(d,t));c=surface(d,t,1.+(iA.z-.5)*.05);
          if(f>.92){float g=(f-.92)/.08;c.y=mix(c.y,${FOOT.toFixed(2)},g*g);c.xz+=(iA.zw-.5)*g*R*.5;b=.5;}}
        vec3 to=cameraPosition-c;float l=length(to);to/=l;vec3 rt=normalize(cross(vec3(0.,1.,0.),to)),up=cross(to,rt);float r=max((.0145+.0095*iA.w)*uBig,l*.0007)*step(l,170.);
        p=c+(rt*position.x+up*position.y)*r;q=position.xy;w=iA.w;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: COMMON + LIGHT + `varying vec2 q;varying vec3 p,d;varying float w,b;void main(){float l=dot(q,q);if(l>1.)discard;vec3 v=normalize(cameraPosition-p),rt=normalize(cross(vec3(0.,1.,0.),v)),up=cross(v,rt),n=normalize(rt*q.x+up*q.y+v*sqrt(1.-l));
        vec3 c=steel(n,d,v,b);float z=step(.93,fract(w*37.));c+=mix(vec3(.9,.96,1.),vec3(1.,.82,.55),step(.5,fract(w*91.)))*z*pow(max(0.,sin(uTime*1.3+w*400.)),6.)*(.5+.5*b)*1.3;gl_FragColor=vec4(hazed(c,p),1.);}` }));
    const core = new THREE.Mesh(new THREE.SphereGeometry(1, 56, 40), new THREE.ShaderMaterial({ uniforms, vertexShader: COMMON + FLOW + `varying vec3 p,d;varying float b;void main(){d=normalize(position);p=surface(d,uWorld,.93);b=.5+.5*sin(slant(d,uWorld));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: COMMON + LIGHT + `varying vec3 p,d;varying float b;void main(){vec3 v=normalize(cameraPosition-p),n=normalize(cross(dFdx(p),dFdy(p)));if(dot(n,v)<0.)n=-n;float far=smoothstep(25.,120.,distance(p,cameraPosition)),g=hash(floor(vec2(atan(d.x,d.z)*40.,d.y*50.)));vec3 c=steel(n,d,v,b*b)*mix(.22+.45*g*b,.95,far);gl_FragColor=vec4(hazed(c,p),1.);}` }));
    core.geometry.boundingSphere = new THREE.Sphere(v3(x, y, z), R + 2); core.frustumCulled = true;
    // the shower head: a slab with a grid of lights underneath
    const top = y + R + HEAD, h = R * .72; plate.at(x, 0, z, n * .5).box(0, top, 0, h * 2, .34, h * 2, rgb('#8d949b'), 0, { skip: 'B' }).box(0, top + .1, 0, h * 2.04, .04, h * 2.04, [.75, .9, 1], 1.1);
    const m = Math.round(h * 5); for (let i = 0; i <= m; i++) for (let j = 0; j <= m; j++) { const u = (i / m - .5) * h * 1.8, w = (j / m - .5) * h * 1.8; plate.box(u, top - .015, w, .05, .02, .05, [.85, .94, 1], 1.6 - Math.hypot(u, w) / h * .7, { skip: 'B' }); } plate.home();
    mist.push([x, FOOT + .3, z, '#6fb4e8', R * 3.4], [x, top - .5, z, '#b9defc', R * 2.6]); scene.add(core, beads);
    return { x, y, z, R, g, full, uniforms, beads, core };
  });
  scene.add(glows(mist, G.uEra));
  return { plate, orbs, update(p, cam, dt) { // p: whoever is in the way
    let best = 1e9; for (const o of orbs) { const d = Math.hypot(p.x - o.x, p.y - o.y, p.z - o.z) - o.R; best = Math.min(best, d); const l = Math.hypot(cam.x - o.x, cam.z - o.z), k = (G.uDetail.value ? 1 : .5) * clamp(1.2 - l / 60, .16, 1); o.g.instanceCount = Math.round(o.full * k); o.uniforms.uBig.value = Math.min(2.6, 1 / Math.sqrt(k)); o.beads.visible = l < 170; }
    step.copy(p); step.y += .4; const jump = push.distanceTo(step) > 12, k = jump ? 1 : 1 - Math.exp(-dt * 5); push.lerp(step, k); near += (clamp(1 - (best - .4) / 1.6, 0, 1) - near) * (1 - Math.exp(-dt * 3.5)); uPush.value.set(push.x, push.y, push.z, near);
  } };
}
