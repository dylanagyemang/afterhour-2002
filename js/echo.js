// After-images in bullet time. Everybody who moves leaves a soft trail of themselves hanging in the air that blurs and fades, while the city stays
// sharp. The figures close by are drawn once more, small and on their own, on top of what is left of the pictures before. Those stay where they
// were in the world when the view turns or moves on, at about the distance of the one you look at.
import * as THREE from 'three';
import { clamp } from './core.js';

const LAST = .3, MOST = 7, FAR = 42; // how slowly they fade (seconds), how many figures leave one, and up to how far away

export function createEcho({ rd, pass, blit }) {
  const u = { f: { value: null }, h: { value: null }, m: { value: new THREE.Matrix4() }, lens: { value: new THREE.Vector3() }, px: { value: new THREE.Vector2() }, keep: { value: 0 } }, now = new THREE.Matrix4(), was = new THREE.Matrix4(), eye = new THREE.Vector3(), at = new THREE.Vector3(), to = new THREE.Vector3(), ahead = new THREE.Vector3(), clear = new THREE.Color(); let fig = null, a = null, b = null, live = false;
  const mix = pass(u, `uniform sampler2D f,h;uniform mat4 m;uniform vec3 lens;uniform vec2 px;uniform float keep;void main(){vec4 n=texture2D(f,vUv),o=vec4(0.);
    if(keep>0.){vec4 p=m*vec4((vUv*2.-1.)*lens.xy*lens.z,-lens.z,1.);vec2 q=p.xy/p.w*.5+.5;if(p.w>0.&&q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){vec2 d=px*.9;o=(texture2D(h,q)*2.+texture2D(h,q+d)+texture2D(h,q-d)+texture2D(h,q+vec2(d.x,-d.y))+texture2D(h,q+vec2(-d.x,d.y)))/6.*keep;}}
    n.a=clamp(n.a,0.,1.);gl_FragColor=vec4(min(n.rgb,vec3(3.))*n.a+o.rgb*(1.-n.a),n.a+o.a*(1.-n.a));}`);
  const drop = () => { for (const t of [fig, a, b]) t?.dispose(); fig = a = b = null; live = false; };
  return {
    size: drop, get trail() { return live ? a.texture : null; }, get figures() { return fig?.texture || null; },
    // rt: the finished picture, for its size. list: whatever may leave a trail. dist: how far away the one that matters is. blocked(from, to): something is in between. own: leaves nothing
    // behind, but the trails of the others stay behind it. Your arms in first person, which would smear all over the view.
    draw(rt, cam, dt, list, dist, blocked, own) {
      if (!fig) { const w = Math.max(4, rt.width >> 1), h = Math.max(4, rt.height >> 1), o = { type: rt.texture.type, depthBuffer: false }; fig = new THREE.WebGLRenderTarget(w, h, { type: rt.texture.type }); a = new THREE.WebGLRenderTarget(w, h, o); b = a.clone(); u.px.value.set(1 / w, 1 / h); live = false; }
      at.setFromMatrixPosition(cam.matrixWorld); cam.getWorldDirection(ahead); const jump = at.distanceTo(eye) > 5; eye.copy(at);
      const near = []; for (const o of list) { if (!o?.visible || !o.parent) continue; to.setFromMatrixPosition(o.matrixWorld); const d = to.distanceTo(eye); if (d > FAR || d > 4 && (to.dot(ahead) - eye.dot(ahead) < 0 || blocked(eye, to))) continue; near.push([d, o]); } near.sort((p, q) => p[0] - q[0]);
      const back = rd.getRenderTarget(), alpha = rd.getClearAlpha(), layers = cam.layers.mask; rd.getClearColor(clear); rd.setRenderTarget(fig); rd.setClearColor(0, 0); rd.clear(); cam.layers.set(0); for (const [, o] of near.slice(0, MOST)) rd.render(o, cam); cam.layers.mask = layers;
      now.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); u.m.value.multiplyMatrices(was, cam.matrixWorld); was.copy(now); const e = cam.projectionMatrix.elements; u.lens.value.set(1 / e[0], 1 / e[5], clamp(dist, 1.5, 30));
      u.f.value = fig.texture; u.h.value = a.texture; u.keep.value = live && !jump ? Math.exp(-dt / LAST) : 0; blit(mix, b); [a, b] = [b, a]; live = true;
      if (own) { rd.setRenderTarget(fig); cam.layers.set(0); rd.render(own, cam); cam.layers.mask = layers; } rd.setClearColor(clear, alpha); rd.setRenderTarget(back);
    },
    rest() { live = false; }
  };
}
