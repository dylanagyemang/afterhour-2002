// The shockwave out of an open hand. The city goes dark and only you stay lit while the air is drawn in to you, ring after ring. Then your palm is out,
// the light comes back, a tall lens of pressed air stands before your hand, everything behind it bends along the way the blow went, and it bursts on them.
// Nothing flashes: the dark comes and goes in a fifth of a second and only once, and with softer light shows it is a light shade and the air does not bend.
import * as THREE from 'three';
import { Beams, clamp, lerp } from './core.js';

const V = THREE.Vector3, UP = new V(0, 1, 0), BUBBLES = 4, EVERY = .15, SHRINK = .46, LINES = 18, DARK = .8;
const ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };

export function createHush({ add, soft }) {
  /* ---- the dark ---- */
  // Three sheets over the finished picture. The first leaves out a patch round you, the other two darken what is behind you and in front of you inside that patch.
  const sheetG = new THREE.PlaneGeometry(2, 2), at = { value: new THREE.Vector4(0, 0, 1, 1) }, k = { value: 0 }, sheets = [0, 1, 2].map(i => {
    const m = new THREE.Mesh(sheetG, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: i > 0, depthFunc: i === 2 ? THREE.GreaterDepth : THREE.LessEqualDepth, uniforms: { at, k, z: { value: 0 }, in_: { value: i ? 1 : 0 } },
      vertexShader: 'uniform float z;varying vec2 q;void main(){q=position.xy;gl_Position=vec4(position.xy,z,1.);}',
      fragmentShader: 'uniform vec4 at;uniform float k,in_;varying vec2 q;void main(){float m=smoothstep(.72,1.12,length((q-at.xy)/at.zw)),a=k*m;if(in_>.5)a=1.-(1.-k)/(1.-a);gl_FragColor=vec4(vec3(.012,.014,.03),a);}' })); m.frustumCulled = false; m.visible = false; m.renderOrder = 5.4 + i * .01; m.userData.wreck = true; add(m); return m; });
  /* ---- pressed air ---- */
  const ball = new THREE.SphereGeometry(1, 40, 24), air = flat => { const u = { flat_: { value: flat ? 1 : 0 }, k: { value: 0 }, fill: { value: .05 }, c: { value: new THREE.Color('#ffffff') } }, m = new THREE.Mesh(ball, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u,
    vertexShader: 'varying vec3 n,v,o;void main(){o=position;vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}',
    fragmentShader: 'uniform float k,fill,flat_;uniform vec3 c;varying vec3 n,v,o;void main(){float e=1.-abs(dot(normalize(n),normalize(v)));if(flat_>.5)e=length(o.xy)*(.93+.07*sin(o.y*9.+o.x*5.));gl_FragColor=vec4(c,clamp(k*(pow(max(0.,e),3.2)*.85+pow(max(0.,e),1.3)*.2+fill),0.,.92));}' })); m.frustumCulled = false; m.visible = false; m.renderOrder = 6.5; m.userData.wreck = true; add(m); return { m, u }; };
  const bubbles = Array.from({ length: BUBBLES }, () => air(false)), discs = [air(true), air(true)], lines = new Beams(LINES), rays = Array.from({ length: LINES }, (_, i) => ({ d: new V(Math.sin(i * 2.4) * Math.sqrt(1 - ((i + .5) / LINES * 1.5 - .5) ** 2), (i + .5) / LINES * 1.5 - .5, Math.cos(i * 2.4) * Math.sqrt(1 - ((i + .5) / LINES * 1.5 - .5) ** 2)), o: (i * 7 % LINES) / LINES })); lines.mesh.visible = false; lines.mesh.renderOrder = 6.4; add(lines.mesh);
  /* ---- where it bursts ---- */
  const starU = { u: { value: 0 }, k: { value: 0 }, w: { value: 0 }, c: { value: new THREE.Color() } }, star = new THREE.Mesh(sheetG, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: starU, vertexShader: 'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float u,k,w;uniform vec3 c;varying vec2 q;float h(float n){return fract(sin(n*91.7)*4375.5);}
     void main(){float r=length(q),a=atan(q.y,q.x)-w,on=0.,hot=0.;for(int j=0;j<2;j++){float N=j==0?13.:23.,x=a/6.2832*N,i=floor(x),n=h(mod(i,N)+float(j)*31.),t=abs(fract(x)-.5)*2.,away=pow(max(cos(a),0.),6.),long_=(.26+.3*n+.44*away*(.6+.4*n))*(.55+.45*u),s=smoothstep(long_,long_*.25,r+t*r*1.25);on=max(on,s);hot=max(hot,smoothstep(long_*.7,.04,r+t*r*1.1));}
      float core=smoothstep(.24,.08,r);on=max(on,core);hot=max(hot,core);gl_FragColor=vec4(mix(c,vec3(1.,.985,.9),hot),on*k*.95);}` })); star.visible = false; star.frustumCulled = false; star.renderOrder = 7.5; star.userData.wreck = true; add(star);

  let want = 0, dark = 0, t = 0, mid = new V(), shot = null, rush = 0, rushTo = 0; const tmp = new V(), p = new V(), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), side = new V(), OFF = new V(0, -900, 0), WHITE = new THREE.Color('#dfe8ff');
  const api = {
    get k() { return dark; }, get shot() { return shot; },
    // Said every picture while you gather: how many seconds so far, where you stand, and whether it is still dark.
    gather(sec, feet, on) { want = on ? 1 : 0; t = sec; mid.copy(feet).y += 1; },
    // It leaves your hand at from and lands at to. col: the colour of your exhaust.
    fire(from, to, col) { const d = to.clone().sub(from); shot = { t: 0, from: from.clone(), to: to.clone(), long: d.length() || 1, d: d.normalize() }; for (const [i, o] of discs.entries()) o.u.c.value.set('#fff6e4').lerp(WHITE.clone().set(col), i ? .1 : .22); starU.c.value.set('#ffe23c'); starU.w.value = 0; },
    // The picture cuts to somewhere else: nothing of it is left there.
    cut() { shot = null; },
    // Somebody is on their way through the air: strokes from the edges of the picture. Said every picture.
    lines(n) { rushTo = n; },
    draw(dt, cam) {
      const calm = soft(), r = Math.min(.05, dt), most = calm ? .32 : DARK; dark += (want - dark) * (1 - Math.exp(-r * (calm ? 5 : want ? 13 : 20))); if (!want && dark < .01) dark = 0; k.value = dark * most;
      for (const m of sheets) m.visible = dark > 0; if (dark > 0) {
        cam.updateMatrixWorld(); const far = p.copy(mid).applyMatrix4(cam.matrixWorldInverse).z, P = cam.projectionMatrix.elements, z = d => (P[10] * d + P[14]) / -d, tall = 1.35 * P[5] / -far; tmp.copy(mid).project(cam); at.value.set(tmp.x, tmp.y, tall * .86 / cam.aspect, tall); sheets[1].material.uniforms.z.value = clamp(z(far - .75), -1, 1); sheets[2].material.uniforms.z.value = clamp(z(Math.min(far + .75, -.12)), -1, 1); if (far > -.3) for (const m of sheets) m.visible = false;
      }
      // Rings that close in on you, and strokes of air that run ahead of them.
      const on = want > 0 || dark > .3; bubbles.forEach((b, i) => { const u = (t - .12 - i * EVERY) / SHRINK; b.m.visible = on && u > 0 && u < 1; if (!b.m.visible) return; b.m.position.copy(mid); b.m.scale.setScalar(lerp(3.6, .35, u ** 1.25)); b.u.k.value = Math.sin(Math.PI * Math.min(1, u * 1.05)) * (calm ? .3 : .62) * dark; b.u.fill.value = .02; });
      lines.mesh.visible = on; if (on) { rays.forEach((q, i) => { const u = (t * 2.1 + q.o) % 1, l = lerp(4.8, .5, u ** 1.4), a = Math.sin(Math.PI * u) * dark * (calm ? .25 : .7) * clamp(t * 5, 0, 1); lines.set(i, tmp.copy(mid).addScaledVector(q.d, l), q.d, .25 + (1 - u) * 1.3, .008, .03, WHITE, a); }); lines.done(); }
      // The lens before your hand, a smaller one where it lands, and the burst.
      const s = shot; if (s) s.t += r; discs.forEach((o, i) => { const q = s ? s.t - i * .05 : -1, u = q / (i ? .5 : .8); o.m.visible = u > 0 && u < 1; if (!o.m.visible) return; const w = (i ? 1.15 : 1.75) * (1 - (1 - Math.min(1, q / .16)) ** 3) * (1 + .22 * u); o.m.position.copy(i ? s.to : s.from).addScaledVector(s.d, (i ? .1 : -.1) + q * (i ? 1.6 : .7)); o.m.quaternion.setFromRotationMatrix(M.makeBasis(side.crossVectors(UP, s.d).normalize(), tmp.crossVectors(s.d, side), s.d)); /* always upright */ o.m.scale.set(w * .42, w * (i ? .95 : 1.3), w * .07); o.u.k.value = (1 - ease(u)) * (calm ? .45 : 1); o.u.fill.value = i ? .04 : .1; });
      star.visible = !!s && s.t < .62; if (star.visible) { const q = Math.min(1, s.t / .1), z = 2 * (.45 + .55 * (1 - (1 - q) ** 3)); star.position.copy(s.to); star.quaternion.copy(cam.quaternion); star.scale.setScalar(z * (1 + s.t * .35)); starU.u.value = q; starU.k.value = q * (1 - ease((s.t - .24) / .38)) * (calm ? .45 : 1); tmp.copy(s.d).applyQuaternion(Q.copy(cam.quaternion).invert()); starU.w.value = Math.atan2(tmp.y, tmp.x); }
      rush += ((calm ? rushTo * .25 : rushTo) - rush) * (1 - Math.exp(-r * 9)); if (rush < .01 && !rushTo) rush = 0; if (s && s.t > 1.2) shot = null; want = rushTo = 0;
    },
    // The last pass over the picture: how the air bends between the two of you, and the strokes. gale: from and to on the screen, blow: how strong, how long, strokes.
    post(gale, blow, cam) {
      const s = shot, b = s && !soft() ? Math.min(1, s.t / .07) * (1 - ease((s.t - .22) / .5)) : 0; blow.set(b, s ? s.t : 0, rush); if (b <= 0) return; const z = v => p.copy(v).applyMatrix4(cam.matrixWorldInverse).z; cam.updateMatrixWorld(); if (z(s.from) > -.2 || z(s.to) > -.2) return void (blow.x = 0); tmp.copy(s.from).project(cam); const x = tmp.x * .5 + .5, y = tmp.y * .5 + .5; tmp.copy(s.to).project(cam); gale.set(x, y, tmp.x * .5 + .5, tmp.y * .5 + .5);
    },
    clear() { want = dark = rush = rushTo = 0; shot = null; for (const m of [...sheets, ...bubbles.map(o => o.m), ...discs.map(o => o.m), star, lines.mesh]) m.visible = false; }
  };
  for (let i = 0; i < LINES; i++) lines.set(i, OFF, UP, 0, 0, 0, WHITE, 0); return api;
}
