// Shadows of the people close to you: on their own bodies (chin on neck, arms on chest) and on the ground. Each of them is drawn once more as
// seen from the light, into one part of a shared depth picture. By day the light is the sun. At night and indoors it is taken to hang overhead.
import * as THREE from 'three';
import { G, clamp } from './core.js';

const V = THREE.Vector3, R = 1.28, BLANK = new THREE.Matrix4(), byPose = new Map(), here = new Map();
const map = { value: null }, bias = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
// The uniforms of one body. All its materials share them, whatever place it is in.
export const uFist = { value: new THREE.DataTexture(new Float32Array(16), 1, 4, THREE.RGBAFormat, THREE.FloatType) }; uFist.value.needsUpdate = true; // where every point of a hand is when it is half closed and when it is a fist
export const uFace = { value: new THREE.DataTexture(new Float32Array(8), 2, 1, THREE.RGBAFormat, THREE.FloatType) }; uFace.value.needsUpdate = true; // for a head with a picture of its skin: how every point moves to shut the eyes and to open the mouth, and its place in the picture
export function shadeOf(pose) { let s = byPose.get(pose); if (!s) byPose.set(pose, s = { pose, uniforms: { uShMap: map, uShM: { value: new THREE.Matrix4() }, uShK: { value: new THREE.Vector4(0, 0, 0, 0) }, uShD: { value: new V(0, 1, 0) } }, seen: -1 }); return s; }

// A body tells when it is drawn. Whoever was in the last picture gets a shadow in the next one.
export const drawn = (pose, mesh) => here.set(pose, mesh);

export function createShade(vertex, { cols, rows, tile }) {
  const MANY = cols * rows, rt = new THREE.WebGLRenderTarget(cols * tile, rows * tile, { format: THREE.RedFormat, depthTexture: new THREE.DepthTexture(cols * tile, rows * tile, THREE.UnsignedIntType) }), D = rt.depthTexture; D.compareFunction = THREE.LessEqualCompare; D.minFilter = D.magFilter = THREE.LinearFilter; map.value = D;
  const cam = new THREE.OrthographicCamera(-R, R, R, -R, .1, 6), stage = new THREE.Scene(), old = new THREE.Color(), dir = new V(), c = new V(), up = new V(), eye = new V(), look = new V(), m4 = new THREE.Matrix4(); stage.matrixWorldAutoUpdate = false;
  const pit = { uP: { value: null }, uTime: G.uTime, uReflMat: { value: BLANK }, uFist, uFace }, body = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: 'void main(){gl_FragColor=vec4(1.);}', uniforms: pit, defines: { PERSON: 1, AVATAR: 1 }, side: THREE.DoubleSide, colorWrite: false })); body.frustumCulled = false; body.matrixAutoUpdate = body.matrixWorldAutoUpdate = false; stage.add(body);
  // What falls on the ground: a flat piece of it that looks itself up in the same picture.
  const flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), floors = Array.from({ length: MANY }, () => { const m = new THREE.Mesh(flat, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms: { uShMap: map, uShM: { value: new THREE.Matrix4() }, box: { value: new THREE.Vector4() }, k: { value: 0 }, mid: { value: new V() } },
    vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `precision highp sampler2DShadow;uniform sampler2DShadow uShMap;uniform mat4 uShM;uniform vec4 box;uniform float k;uniform vec3 mid;varying vec3 w;void main(){vec3 q=(uShM*vec4(w,1.)).xyz;if(any(lessThan(q.xy,box.xy))||any(greaterThan(q.xy,box.zw)))discard;q.z=min(q.z,.9995);float far=length(w.xz-mid.xz),r=(1.2+far*2.2)/${(tile * cols).toFixed(1)},s=0.;vec2 e=vec2(1.,${(cols / rows).toFixed(4)})*r;for(int i=0;i<9;i++){vec2 o=vec2(float(i%3)-1.,float(i/3)-1.);s+=texture(uShMap,vec3(clamp(q.xy+o*e,box.xy,box.zw),q.z));}s=1.-s/9.;gl_FragColor=vec4(0.,.004,.012,s*k*smoothstep(3.6,1.2,far));}` })); m.renderOrder = 1; m.frustumCulled = false; m.visible = false; m.layers.set(1); return m; });
  let turn = 0;
  return {
    rt, floors,
    // place: the scene about to be drawn. W: to find the ground. most: how many get a shadow, the nearest first.
    render(rd, place, view, W, most) {
      turn++; for (const f of floors) f.visible = false; view.getWorldDirection(look); view.getWorldPosition(eye); const list = [];
      for (const [pose, mesh] of here) { let o = mesh, ok = true, top = null; while (o) { if (!o.visible) { ok = false; break; } top = o; o = o.parent; } if (!ok || top !== place || mesh.material.uniforms.uGhost?.value > .3) continue; const q = { pose, mesh }; q.mesh.updateWorldMatrix(true, false); q.at = new V(0, .95, 0).applyMatrix4(q.mesh.matrixWorld); const l = q.at.distanceTo(eye); if (l > 15 || l > 2.5 && c.copy(q.at).sub(eye).dot(look) < -.3) continue; q.l = l; list.push(q); }
      list.sort((a, b) => a.l - b.l); list.length = Math.min(list.length, most, MANY); const was = rd.getRenderTarget(), auto = rd.autoClear, a0 = rd.getClearAlpha(); rd.getClearColor(old); if (list.length) { rd.setRenderTarget(rt); rt.scissorTest = false; rt.viewport.set(0, 0, rt.width, rt.height); rd.clear(true, true, false); rd.autoClear = false; }
      list.forEach((q, i) => {
        const s = shadeOf(q.pose), inside = !!q.mesh.material.defines.INTERIOR, K = G.uKey.value, sunny = inside || q.at.y < -.2 ? 0 : clamp((Math.max(K.r, K.g, K.b) - .02) * 12, 0, 1) * clamp(G.uSunDir.value.y * 12, 0, 1), sun = sunny > .5; if (sun) { dir.copy(G.uSunDir.value); if (dir.y < .34) { dir.y = .34; dir.normalize(); } } else dir.set(.3, 1, .2).normalize();
        up.set(0, 1, 0); if (Math.abs(dir.y) > .95) up.set(0, 0, 1); cam.position.copy(q.at).addScaledVector(dir, 2.6); cam.up.copy(up); cam.lookAt(q.at); cam.updateMatrixWorld();
        const x = i % cols, y = i / cols | 0; rt.viewport.set(x * tile, y * tile, tile, tile); rd.setRenderTarget(rt); body.geometry = q.mesh.geometry; body.matrixWorld.copy(q.mesh.matrixWorld); pit.uP.value = q.pose; body.material.uniformsNeedUpdate = true; rd.render(stage, cam);
        const u = s.uniforms; m4.makeScale(1 / cols, 1 / rows, 1).setPosition(x / cols, y / rows, 0); u.uShM.value.copy(m4).multiply(bias).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse); const fade = clamp((15 - q.l) / 4, 0, 1); u.uShK.value.set(sun ? .92 * fade : 0, (sun ? .3 : inside ? .38 : .4) * fade, 1 / (tile * cols), 1 / (tile * rows)); u.uShD.value.copy(dir); s.seen = turn;
        if (W) { const p = q.at, y0 = q.mesh.getWorldPosition(c).y, fl = W.floor(p.x, p.z, y0 + .6), high = y0 - fl; if (high > -.4 && high < 3) {
          const f = floors[i], sx = -dir.x / dir.y, sz = -dir.z / dir.y, tall = 1.75 + high; let far = 1; for (const k of [.35, .7, 1]) { const X = p.x + sx * tall * k, Z = p.z + sz * tall * k; if (Math.abs(W.floor(X, Z, fl + .5) - fl) > .04 || W.solid(X, fl + .3, Z)) { far = Math.max(.2, k - .35); break; } }
          const cx = p.x + sx * tall * far / 2, cz = p.z + sz * tall * far / 2, wx = Math.abs(sx * tall * far) + 1.5, wz = Math.abs(sz * tall * far) + 1.5; if (f.parent !== place) place.add(f); f.position.set(cx, fl + .02, cz); f.scale.set(wx, 1, wz); f.updateMatrixWorld(); const g = f.material.uniforms; g.uShM.value.copy(u.uShM.value); g.box.value.set((x + .004) / cols, (y + .004) / rows, (x + .996) / cols, (y + .996) / rows); g.mid.value.set(p.x, fl, p.z); g.k.value = (sun ? .5 : inside ? .3 : .34) * fade * clamp(1 - high / 3, 0, 1); f.visible = true; } }
      });
      for (const s of byPose.values()) if (s.seen !== turn && s.uniforms.uShK.value.y) s.uniforms.uShK.value.set(0, 0, 0, 0); here.clear(); rd.setRenderTarget(was); rd.autoClear = auto; rd.setClearColor(old, a0);
    }
  };
}
