// What comes out of your jetpack. Every pack burns in its own way, in the colour of the exhaust you picked: the float pack hums on two small
// clean cones, the Kestrel wings draw fine lines off their feathers, the turbines roar with shock rings and a twisted wake, and the Comet
// drags a broad ragged tail full of sparks. Everything swells and settles. Nothing flashes.
import * as THREE from 'three';
import { HUES, MIX, NOISE, RAIN } from './aura.js';
import { clamp, lerp } from './core.js';

const V = THREE.Vector3, both = f => [-1, 1].flatMap(f);
// Places are metres from the soles of the shoes, as the packs are built in js/people.js. jets: where fire comes out, x y z and how wide. long: how
// far it reaches hovering, flying and flat out. kind: how it burns, see the shader. lines: what stays behind in the air, from where and how wide.
// twist: how far a line winds round its path. life: seconds until a line has faded.
const STYLES = {
  float: { kind: 0, jets: both(s => [[s * .142, .985, -.205, .038]]), long: [.34, .75, 1.35], lines: both(s => [[s * .142, .95, -.205]]), wide: .06, life: .5, glow: 1.1 },
  wings: { kind: 1, jets: both(s => [[s * .142, .985, -.205, .03], [s * .36, 1.12, -.29, .022], [s * .52, 1.3, -.29, .018]]), long: [.22, .55, 1.1], lines: both(s => [[s * .66, 1.8, -.42], [s * .7, 1.5, -.34], [s * .54, 1.08, -.27]]), wide: .028, life: .85, glow: 1.05 },
  twin: { kind: 2, jets: both(s => [[s * .245, .885, -.3, .066]]), long: [.4, 1.3, 2.7], lines: both(s => [[s * .245, .8, -.3, 0], [s * .245, .8, -.3, Math.PI]]), wide: .05, twist: .15, life: .55, glow: 1.25 },
  comet: { kind: 3, jets: [[0, .825, -.36, .1]], long: [.55, 1.8, 3.8], lines: [[0, .7, -.36]], wide: .4, life: .75, glow: 1.6, sparks: 1 }
};
const JETS = 6, LINES = 6, N = 44, SPARKS = 110;

export function createExhaust() {
  const m = new THREE.Group(), hue = { rain: { value: 0 }, rt: RAIN.t, c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() } }, buf = (n, k) => { const b = new THREE.BufferAttribute(new Float32Array(n * k), k); b.usage = THREE.DynamicDrawUsage; return b; };
  /* fire: a square for each nozzle that faces the camera. On it w is where the jet ends, so from straight behind it is a round glow */
  const fg = new THREE.BufferGeometry(), fp = buf(JETS * 4, 3), fq = buf(JETS * 4, 2), fw = buf(JETS * 4, 4), fi = []; for (let i = 0; i < JETS; i++) { const b = i * 4; fi.push(b, b + 1, b + 2, b, b + 2, b + 3); } fg.setAttribute('position', fp); fg.setAttribute('q0', fq); fg.setAttribute('w0', fw); fg.setIndex(fi);
  const fire = new THREE.Mesh(fg, new THREE.ShaderMaterial({ ...MIX, uniforms: { ...hue, k: { value: 0 }, t: { value: 0 }, kind: { value: 0 }, push: { value: 0 } },
    vertexShader: 'attribute vec2 q0;attribute vec4 w0;varying vec2 q;varying vec4 w;void main(){q=q0;w=w0;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', // w: end of the jet, its width at the nozzle, its real length
    fragmentShader: NOISE + HUES + `uniform float k,t,kind,push;uniform vec3 c0,c1;varying vec2 q;varying vec4 w;
      void main(){float r=w.z,L=w.w,l=dot(w.xy,w.xy),s=clamp(dot(q,w.xy)/(l+r*r),0.,1.),d=length(q-w.xy*s),m=s*L; // s: how far down the jet, 0 to 1. m: the same in metres
        float side=dot(q,vec2(w.y,-w.x))/sqrt(l+1e-5),n=ns(vec2(side/r*1.1+3.,m*5.-t*9.)),n2=ns(vec2(side/r*2.3,m*11.-t*15.)),R,hot,o;
        if(kind<.5){R=r*mix(1.15,.3,s);hot=1.-s*1.25;o=(1.-s)*(.72+.28*sin(m*26.-t*7.));}                                      // clean cones with soft bands running down
        else if(kind<1.5){R=r*mix(1.,.12,s);hot=.9-s*.7;o=pow(1.-s,1.4)*.95;}                                              // needles
        else if(kind<2.5){float c=.5+.5*cos(m/(r*4.6)*6.2832);R=r*(mix(1.05,.5,s)+.16*c*(1.-s))*(.86+.3*n);hot=(1.-s)*(.4+.75*c*c*c*(.35+push));o=pow(1.-s,.8)*(.62+.5*c*c*(.3+push));} // shock rings that stand still in the jet
        else {R=r*(1.05+2.3*s)*(.62+.75*n);hot=1.05-s*2.1;o=pow(1.-s,1.5)*(.5+.75*n2);}                                     // widens and frays
        float f=d/R,core=exp(-f*f*2.2),halo=exp(-d/(r*2.6))*.2*(1.-s);
        float a=clamp(core*o+halo,0.,1.)*k;if(a<.004)discard;
        vec3 lo=c0,hi=mix(c1,vec3(1.),.35);if(rain>.5){lo=hue(m*.5-rt*2.);hi=mix(lo,vec3(1.),.6);}
        gl_FragColor=vec4(mix(lo,hi,clamp(hot*core*1.3,0.,1.))*a*1.7,a*.45);}` }));
  /* lines in the air */
  const lg = new THREE.BufferGeometry(), lp = buf(LINES * N * 2, 3), la = buf(LINES * N * 2, 3), li = []; for (let j = 0; j < LINES; j++) for (let i = 0; i < N - 1; i++) { const b = (j * N + i) * 2; li.push(b, b + 1, b + 3, b, b + 3, b + 2); } lg.setAttribute('position', lp); lg.setAttribute('l', la); lg.setIndex(li);
  const air = new THREE.Mesh(lg, new THREE.ShaderMaterial({ ...MIX, uniforms: { ...hue, k: { value: 0 }, kind: fire.material.uniforms.kind, t: fire.material.uniforms.t }, vertexShader: 'attribute vec3 l;varying vec3 q;varying float n;void main(){q=l;vec4 p=viewMatrix*vec4(position,1.);n=smoothstep(.8,3.2,-p.z);gl_Position=projectionMatrix*p;}', // l: across, how fresh, metres
    fragmentShader: NOISE + HUES + 'uniform float k,kind,t;uniform vec3 c0,c1;varying vec3 q;varying float n;void main(){float x=abs(q.x),w=smoothstep(1.,.05,x),a=q.y*q.y*n*k*w;if(kind>2.5){float s=ns(vec2(q.x*2.6,q.z*.55)),f=ns(vec2(q.x*7.,q.z*1.6-t*2.));a*=smoothstep(.1,.6,s+q.y*.45)*(.7+.9*f);}if(a<.003)discard;vec3 lo=c0,hi=c1;if(rain>.5){lo=hue(q.z*.03-rt);hi=mix(lo,vec3(1.),.45);}gl_FragColor=vec4(mix(lo,hi,w*w*q.y)*a*1.5,a*.4);}' }));
  /* sparks */
  const sg = new THREE.BufferGeometry(), sp = buf(SPARKS, 3), sa = buf(SPARKS, 2), bits = Array.from({ length: SPARKS }, () => ({ p: new V(), v: new V(), a: 0, long: 1 })); sg.setAttribute('position', sp); sg.setAttribute('l', sa);
  const dust = new THREE.Points(sg, new THREE.ShaderMaterial({ ...MIX, uniforms: { ...hue, k: { value: 1 }, px: { value: 600 } }, vertexShader: 'attribute vec2 l;uniform float px;varying vec2 q;void main(){q=l;vec4 p=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=l.x>0.?clamp(px*(.03+.05*l.y)*(.4+.6*l.x)/max(.5,-p.z),1.5,26.):0.;}',
    fragmentShader: HUES + 'uniform float k;uniform vec3 c0,c1;varying vec2 q;void main(){float d=length(gl_PointCoord-.5)*2.,a=exp(-d*d*4.)*q.x*k;if(a<.01)discard;vec3 lo=c0,hi=c1;if(rain>.5){lo=hue(q.y-rt);hi=mix(lo,vec3(1.),.5);}gl_FragColor=vec4(mix(lo,hi,q.x)*a*1.6,a*.4);}' }));
  for (const [o, i] of [[fire, 7], [air, 6], [dust, 6]]) { o.frustumCulled = false; o.renderOrder = i; m.add(o); }

  let style = null, id = '', burn = 0, push = 0, lit = 0, owed = 0, at = 0, coil = 0; const trails = Array.from({ length: LINES }, () => []), D = new V(), want = new V(), P = new V(), tmp = new V(), look = new V(), side = new V(), up = new V(), X = new V(), Y = new V(), mid = new V();
  const cut = () => { for (const l of trails) l.length = 0; for (const b of bits) b.a = 0; owed = 0; };
  function flames(hero, cam, now) {
    const len = push < .5 ? lerp(style.long[0], style.long[1], push * 2) : lerp(style.long[1], style.long[2], push * 2 - 1); let n = 0;
    for (const [x, y, z, r0] of now ? style.jets : []) {
      P.set(x, y - .95, z).applyMatrix4(hero.matrixWorld); const r = r0 * (1 + .25 * push), l = len * Math.min(1, burn * 1.1); look.copy(cam.position).sub(P).normalize(); side.set(1, 0, 0).applyQuaternion(cam.quaternion); up.crossVectors(look, side).normalize(); side.crossVectors(up, look).normalize();
      const wx = D.dot(side) * l, wy = D.dot(up) * l, pad = r * (style.kind === 3 ? 7 : 5), x0 = Math.min(0, wx) - pad, x1 = Math.max(0, wx) + pad, y0 = Math.min(0, wy) - pad, y1 = Math.max(0, wy) + pad;
      [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].forEach(([a, b], i) => { const j = n * 4 + i; tmp.copy(P).addScaledVector(side, a).addScaledVector(up, b); fp.setXYZ(j, tmp.x, tmp.y, tmp.z); fq.setXY(j, a, b); fw.setXYZW(j, wx, wy, r, l); }); n++;
    }
    fg.setDrawRange(0, n * 6); fp.needsUpdate = fq.needsUpdate = fw.needsUpdate = true; fire.visible = n > 0;
  }
  function lines(dt, hero, cam, on, speed) {
    let some = false; const gap = Math.max(.3, speed * style.life / (N - 6)); X.set(1, 0, 0).transformDirection(hero.matrixWorld); Y.set(0, 0, 1).transformDirection(hero.matrixWorld);
    for (let j = 0; j < LINES; j++) {
      const l = trails[j], o = style.lines[j]; for (const q of l) q.a -= dt / style.life; while (l.length && l.at(-1).a <= 0) l.pop();
      if (o && on) {
        P.set(o[0], o[1] - .95, o[2]).applyMatrix4(hero.matrixWorld); const far = l[0]?.p.distanceTo(P) ?? 1e9; if (l.length && far > 14 + speed * .2) l.length = 0;
        if (!l.length || far > gap) { if (!j) { const d = Math.min(far, 9); at += d; coil += Math.min(.5, d * 1.1); } const c = (o[3] || 0) + coil; /* never so far round that the line gets corners */ l.unshift({ p: P.clone(), off: style.twist ? new V().addScaledVector(X, Math.cos(c)).addScaledVector(Y, Math.sin(c)) : null, a: 1, u: at }); if (l.length > N - 1) l.length = N - 1; }
      }
      const live = o && l.length > 1, spot = (i, to) => { const q = l[i]; to.copy(q.p); if (q.off) to.addScaledVector(q.off, style.twist * Math.min(1, (1 - q.a) * 3 + .15)); return to; };
      some ||= live;
      for (let i = 0; i < N; i++) {
        const b = (j * N + i) * 2; if (!live) { lp.setXYZ(b, 0, -9999, 0); lp.setXYZ(b + 1, 0, -9999, 0); la.setXYZ(b, 0, 0, 0); la.setXYZ(b + 1, 0, 0, 0); continue; }
        const last = l.length - 1, h = Math.min(i, last), q = l[h]; spot(h, mid); if (!i && on) mid.copy(P); spot(Math.min(h + 1, last), tmp); if (h === last) tmp.copy(mid).add(mid).sub(spot(h - 1, want)); side.copy(tmp).sub(mid); look.copy(cam.position).sub(mid); side.cross(look); if (side.lengthSq() < 1e-8) side.set(0, 1, 0);
        const w = style.wide * (style.kind === 3 ? .35 + .9 * (1 - q.a) : .45 + .55 * q.a); side.normalize().multiplyScalar(w); lp.setXYZ(b, mid.x - side.x, mid.y - side.y, mid.z - side.z); lp.setXYZ(b + 1, mid.x + side.x, mid.y + side.y, mid.z + side.z); const f = i < last ? q.a : 0; la.setXYZ(b, -1, f, q.u); la.setXYZ(b + 1, 1, f, q.u);
      }
    }
    lp.needsUpdate = la.needsUpdate = true; air.visible = some && lit > .01;
  }
  function sparks(dt, hero, vel, on, high) {
    let some = false; owed = on && style.sparks ? Math.min(6, owed + dt * (12 + 95 * push)) : 0;
    for (let i = 0; i < SPARKS; i++) {
      const b = bits[i]; if (b.a > 0) { b.a -= dt / b.long; b.p.addScaledVector(b.v, dt); b.v.multiplyScalar(Math.exp(-dt * 1.8)); b.v.y -= dt * 2.2; }
      else if (owed >= 1) { owed--; const [x, y, z] = style.jets[0]; b.a = 1; b.long = .5 + Math.random() * .7; b.p.set(x, y - .95, z).applyMatrix4(hero.matrixWorld).addScaledVector(D, Math.random() * .8); b.v.copy(D).multiplyScalar(5 + Math.random() * 6).addScaledVector(vel, .25).add(tmp.set(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(3.4)); }
      some ||= b.a > 0; sp.setXYZ(i, b.p.x, b.p.y, b.p.z); sa.setXY(i, Math.max(0, b.a), (i * .618) % 1);
    }
    dust.visible = some; if (some) { sp.needsUpdate = sa.needsUpdate = true; dust.material.uniforms.px.value = high; }
  }
  return {
    m, cut, get style() { return id; }, get push() { return push; }, get burn() { return burn; },
    tint(a, b, rain) { hue.c0.value.setRGB(...a); hue.c1.value.setRGB(...b); hue.rain.value = rain ? 1 : 0; },
    // hero: the group with the body in it. pack: which one is worn. on: is it running. gas: 0 hovering to 1 flat out. seen: false if your own body is not drawn. high: height of the picture in dots.
    show(dt, hero, { pack, on, gas, vel, cam, seen, soft, high }) {
      if (pack !== id) { id = pack; style = STYLES[pack] || null; burn = 0; cut(); }
      if (!style) { m.visible = false; return; }
      const ease = r => 1 - Math.exp(-dt * r); burn += ((on ? 1 : 0) - burn) * ease(on ? 5 : 7); push += ((on ? gas : 0) - push) * ease(gas > push ? 4 : 2.5); const speed = vel.length(); lit += ((on ? clamp((speed - 5) / 26, 0, 1) : 0) - lit) * ease(3);
      m.visible = burn > .01 || trails.some(l => l.length) || bits.some(b => b.a > 0); if (!m.visible) { D.set(0, 0, 0); return; }
      want.set(0, -1, 0).transformDirection(hero.matrixWorld); if (speed > 3) want.addScaledVector(vel, -clamp((speed - 3) / 45, 0, 1) * .9 / speed); want.normalize(); if (!D.lengthSq()) D.copy(want); D.lerp(want, ease(11)); if (D.lengthSq() < .01) D.copy(want); D.normalize();
      const u = fire.material.uniforms, dim = soft ? .6 : 1; u.t.value = (u.t.value + dt * (.7 + push) * (soft ? .5 : 1)) % 256; u.kind.value = style.kind; u.push.value = push; u.k.value = burn * style.glow * (.75 + .35 * push) * dim; air.material.uniforms.k.value = lit * .95 * dim; dust.material.uniforms.k.value = dim;
      flames(hero, cam, seen && burn > .01); lines(dt, hero, cam, on && speed > 4, speed); sparks(dt, hero, vel, on && speed > 2, high);
    }
  };
}
