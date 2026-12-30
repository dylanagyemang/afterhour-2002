// Breaking glass. A pane first cracks from where it was hit, then falls out and leaves a jagged frame. Its pieces tumble, mirror the sky, flash
// when they catch a light, bounce off the ground and lie there for a while. Used by js/wreck.js, which decides what breaks.
import * as THREE from 'three';
import { COMMON, G, LM_SIZE, clamp } from './core.js';

const V = THREE.Vector3, TAU = Math.PI * 2, SHAPES = 4, EACH = 320, REST = 7, BIN = 14;
// Where the glass sits in one square of each kind of front (left, right, bottom, top, round corners), as drawn by facade() in textures.js.
const SASH = [[.04, .96, .165, .96, 0], [0, .95, .345, .795, 0], [.18, .82, .21, .79, .9], [.29, .71, .25, .78, 0], [.095, .905, .39, .655, .12]];
const seeded = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

// Four ways a window can break, side by side. Red: cracks and bright edges, green: where the glass is gone, blue: pieces that still hang in the frame.
function patterns() {
  const c = document.createElement('canvas'), x = c.getContext('2d'), S = 512; c.width = c.height = S * 2; x.fillStyle = '#000'; x.fillRect(0, 0, S * 2, S * 2);
  [[13, .62, 1, 1], [11, .66, .78, 1.1], [17, .64, 1.1, .86], [12, .52, 1, 1]].forEach(([n, far, sx, sy], v) => {
    const r = seeded(77 + v * 31), R = S / 2; x.save(); x.beginPath(); x.rect(v % 2 * S, (v >> 1) * S, S, S); x.clip(); x.translate((v % 2 + .5) * S, ((v >> 1) + .5) * S); x.lineCap = 'round';
    const pts = Array.from({ length: n }, (_, i) => { const a = (i + r() * .85) / n * TAU, d = far * (r() < .3 ? .42 + r() * .25 : .78 + r() * .34) * R; return [Math.cos(a) * d * sx, Math.sin(a) * d * sy, a]; });
    x.globalCompositeOperation = 'lighter'; const line = (P, w, k) => { x.strokeStyle = `rgba(255,0,0,${k})`; x.lineWidth = w; x.beginPath(); P.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.stroke(); };
    for (const [a, b, t] of pts) { let p = [a, b], w = 2.6, dir = t; for (let k = 0; k < 7; k++) { dir += (r() - .5) * .35; const l = R * (.06 + r() * .07), q = [p[0] + Math.cos(dir) * l, p[1] + Math.sin(dir) * l]; line([p, q], w, .85 - k * .1); if (r() < .3) { const e = dir + (r() < .5 ? -.7 : .7); line([q, [q[0] + Math.cos(e) * l * 1.3, q[1] + Math.sin(e) * l * 1.3]], w * .6, .5 - k * .06); } p = q; w *= .8; if (Math.hypot(...p) > R * .95) break; } }
    for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) if (r() < .62 - k * .14) { const [a, b] = pts[i], [e, f] = pts[(i + 1) % n], m = 1.12 + k * .17 + r() * .06; line([[a * m, b * m], [(a + e) / 2 * m * .97, (b + f) / 2 * m * .97], [e * m, f * m]], 1.5, .5 - k * .1); }
    x.globalCompositeOperation = 'source-over'; x.fillStyle = '#00ff00'; x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.fill();
    for (let i = 0; i < n; i++) if (r() < .55) { const [a, b] = pts[i], [e, f] = pts[(i + 1) % n], k = .35 + r() * .4, t = .3 + r() * .4; x.fillStyle = `rgb(0,0,${70 + r() * 185 | 0})`; x.beginPath(); x.moveTo(a, b); x.lineTo(e, f); x.lineTo((a + (e - a) * t) * k, (b + (f - b) * t) * k); x.closePath(); x.fill(); x.globalCompositeOperation = 'lighter'; x.strokeStyle = 'rgba(255,0,0,.8)'; x.lineWidth = 2; x.stroke(); x.globalCompositeOperation = 'source-over'; }
    x.globalCompositeOperation = 'lighter'; line([...pts, pts[0]].map(p => p.slice(0, 2)), 3, .95); x.restore();
  });
  return Object.assign(new THREE.CanvasTexture(c), { colorSpace: THREE.NoColorSpace, anisotropy: 4 });
}
const LIT = `uniform sampler2D uLM;
vec3 lampsAt(vec3 p){return (1.-exp(-texture2D(uLM,p.xz/${LM_SIZE.toFixed(1)}+.5).rgb*1.5))*uLamp*exp(-max(p.y,0.)*.07);}
vec3 mirrored(vec3 n,vec3 v,vec3 p){vec3 r=reflect(-v,n);float s=max(dot(r,uSunDir),0.),up=max(dot(normalize(v+vec3(0.,.8,0.)),n),0.);return skyCol(r)*.8+uSunCol*(pow(s,260.)*14.+pow(s,30.)*.5)+lampsAt(p)*(.25+pow(up,24.)*2.6)+uFlash*.5;}`;

// Every window of the city: which one is behind this point of a wall?
function windows(scene) {
  const bins = new Map(), v = () => new V(); scene.traverse(o => {
    if (o.userData.front === undefined) return; const s = SASH[o.userData.front], P = o.geometry.attributes.position.array, U = o.geometry.attributes.uv.array, ix = o.geometry.index.array;
    for (let t = 0; t < ix.length; t += 3) {
      const [a, b, c] = [ix[t], ix[t + 1], ix[t + 2]], e = v().set(P[b * 3] - P[a * 3], P[b * 3 + 1] - P[a * 3 + 1], P[b * 3 + 2] - P[a * 3 + 2]), f = v().set(P[c * 3] - P[a * 3], P[c * 3 + 1] - P[a * 3 + 1], P[c * 3 + 2] - P[a * 3 + 2]), n = v().crossVectors(e, f); if (n.lengthSq() < 1e-4) continue; n.normalize(); if (Math.abs(n.y) > .2) continue;
      const w = { p: v().fromArray(P, a * 3), e, f, n, u: [U[a * 2], U[a * 2 + 1], U[b * 2] - U[a * 2], U[b * 2 + 1] - U[a * 2 + 1], U[c * 2] - U[a * 2], U[c * 2 + 1] - U[a * 2 + 1]], s }, det = w.u[2] * w.u[5] - w.u[3] * w.u[4]; if (Math.abs(det) < 1e-9) continue; w.det = det;
      const xs = [a, b, c].map(i => P[i * 3]), zs = [a, b, c].map(i => P[i * 3 + 2]); for (let x = Math.floor((Math.min(...xs) - 2) / BIN); x <= Math.floor((Math.max(...xs) + 2) / BIN); x++) for (let z = Math.floor((Math.min(...zs) - 2) / BIN); z <= Math.floor((Math.max(...zs) + 2) / BIN); z++) { const k = x * 4096 + z; bins.get(k)?.push(w) || bins.set(k, [w]); }
    }
  });
  const d = v(), g = v(), spot = (w, u, y, out) => { const x = u - w.u[0], z = y - w.u[1]; return out.copy(w.p).addScaledVector(w.e, (x * w.u[5] - z * w.u[4]) / w.det).addScaledVector(w.f, (z * w.u[2] - x * w.u[3]) / w.det); };
  return (p, n) => {
    let best = null, near = 2.6; for (const w of bins.get(Math.floor(p.x / BIN) * 4096 + Math.floor(p.z / BIN)) || []) {
      if (w.n.dot(n) < .9) continue; d.copy(p).sub(w.p); const off = Math.abs(d.dot(w.n)); if (off >= near) continue; d.addScaledVector(w.n, -d.dot(w.n));
      const ee = w.e.dot(w.e), ff = w.f.dot(w.f), ef = w.e.dot(w.f), de = d.dot(w.e), df = d.dot(w.f), D = ee * ff - ef * ef, i = (de * ff - df * ef) / D, j = (df * ee - de * ef) / D; if (i < 0 || j < 0 || i + j > 1) continue; near = off; best = [w, w.u[0] + i * w.u[2] + j * w.u[4], w.u[1] + i * w.u[3] + j * w.u[5]];
    }
    if (!best) return null; const [w, u, y] = best, cu = Math.floor(u), cv = Math.floor(y), s = w.s, at = spot(w, cu + (s[0] + s[1]) / 2, cv + (s[2] + s[3]) / 2, v()); // its middle, then how wide and high
    return { p: at, n: w.n, half: [spot(w, cu + s[1], cv + (s[2] + s[3]) / 2, d).distanceTo(at), spot(w, cu + (s[0] + s[1]) / 2, cv + s[3], g).distanceTo(at)], round: s[4], x: clamp((u - cu - s[0]) / (s[1] - s[0]) * 2 - 1, -.35, .35), y: clamp((y - cv - s[2]) / (s[3] - s[2]) * 2 - 1, -.35, .35) };
  };
}

export function createShatter(own, holes, scene) {
  const find = windows(scene);
  /* ---- what is left in the wall ---- */
  const N = holes.length, pane = new THREE.PlaneGeometry(2, 2), sash = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), state = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3); pane.setAttribute('iS', state); pane.setAttribute('iW', sash); // which pattern, how far it has gone, a number of its own
  const holeM = own(new THREE.InstancedMesh(pane, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { ...G, map: { value: patterns() } },
    vertexShader: 'attribute vec3 iS;attribute vec4 iW;varying vec3 s,p,n,t;varying vec2 q,l;varying float k;void main(){s=iS;k=iW.z;l=position.xy;q=k<0.?uv:(position.xy-iW.xy)*.31+.5;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);p=w.xyz;n=normalize(mat3(instanceMatrix)*vec3(0.,0.,1.));t=normalize(mat3(instanceMatrix)*vec3(1.,0.,0.));gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: COMMON + LIT + `uniform sampler2D map;varying vec3 s,p,n,t;varying vec2 q,l;varying float k;void main(){
      if(k>0.){vec2 e=max(abs(l)-(1.-k),0.);if(length(e)>k)discard;} // a window with round corners
      vec2 c=q-.5;float r=length(c)*2.,id=floor(s.x+.5);vec4 m=texture2D(map,(clamp(q,.004,.996)+vec2(mod(id,2.),1.-floor(id*.5)))*.5);vec3 v=normalize(cameraPosition-p),b=cross(n,t);
      float web=m.r*step(r,s.y*3.2)*(1.-smoothstep(.75,1.,r)),out1=smoothstep(.42,.62,s.y),gone=m.g*out1,hang=step(.1,m.b)*out1;
      float h=floor(m.b*24.+.5),a=h*2.4+s.z*6.;vec3 N=normalize(n+(t*cos(a)+b*sin(a))*(.10+.25*fract(h*.37)));
      vec3 deep=vec3(.012,.016,.022)+uAmbSky*.05*smoothstep(.0,.9,.5-c.y)+vec3(.9,.62,.3)*uWin*.10*step(.55,s.z)*(1.-r);
      float f=.10+.8*pow(1.-max(dot(N,v),0.),3.);vec3 glass=mirrored(N,v,p)*f*1.6+deep*.6;
      vec3 edge=vec3(.62,.80,.80)*(uAmbSky*.75+uKey*.35+lampsAt(p)*1.3+.05);edge+=uSunCol*step(.985,hash(floor(q*70.)+floor(v.xz*40.)))*2.;
      float lit=max(web,0.);vec3 col=mix(mix(deep,glass,hang),edge,lit*.9);float al=max(max(gone*.97,hang*.9),lit*.8);
      if(al<.01)discard;gl_FragColor=vec4(col,al);}` }), N));

  /* ---- what flies ---- */
  const look = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...G },
    vertexShader: 'attribute float aE;attribute float iK;varying vec3 p,n;varying float e,k;void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);p=w.xyz;n=normalize(mat3(instanceMatrix)*normal);e=aE;k=iK;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: COMMON + LIT + `varying vec3 p,n;varying float e,k;void main(){vec3 v=normalize(cameraPosition-p),N=normalize(n);if(dot(N,v)<0.)N=-N;
      float f=.24+.75*pow(1.-dot(N,v),3.),rim=smoothstep(.80,.97,e);vec3 c=mirrored(N,v,p);float hot=max(c.r,max(c.g,c.b));
      vec3 edge=vec3(.45,.86,.78)*(uAmbSky*.8+uKey*.4+lampsAt(p)*1.4+.06);
      gl_FragColor=vec4(mix(c*1.1+vec3(.0,.012,.012),edge,rim*.75),clamp(f+rim*.5+smoothstep(.9,2.2,hot)*.7,0.,1.)*k*(1.-smoothstep(120.,260.,distance(cameraPosition,p))));}` });
  const sets = Array.from({ length: SHAPES }, (_, v) => { // thin pieces with straight broken sides
    const r = seeded(500 + v * 97), n = [3, 4, 5, 3][v], P = Array.from({ length: n }, (_, i) => { const a = (i + r() * .55) / n * TAU, d = .35 + r() * .25; return [Math.cos(a) * d * (v === 3 ? .42 : 1), Math.sin(a) * d * (v === 3 ? 1.35 : 1)]; }), pos = [], nor = [], e = [];
    for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; pos.push(0, 0, 0, a[0], a[1], 0, b[0], b[1], 0); for (let k = 0; k < 3; k++) nor.push(0, 0, 1); e.push(0, 1, 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aE', new THREE.Float32BufferAttribute(e, 1)); const k = new THREE.InstancedBufferAttribute(new Float32Array(EACH), 1); g.setAttribute('iK', k);
    return { m: own(new THREE.InstancedMesh(g, look, EACH)), k, next: 0, list: Array.from({ length: EACH }, () => ({ p: new V(), v: new V(), q: new THREE.Quaternion(), axis: new V(1, 0, 0), spin: 0, size: 0, life: 0, floor: -1e9, hits: 0 })) };
  });
  const turn = new THREE.Quaternion(), flat = new THREE.Quaternion(), M = new THREE.Matrix4(), S = new V(), X = new V(1, 0, 0), UP = new V(0, 1, 0), any = (a, b) => a + Math.random() * (b - a); let count = 0;
  function piece(p, v, size, floor, spin) { const s = sets[count++ % SHAPES], b = s.list[s.next = (s.next + 1) % EACH]; b.p.copy(p); b.v.copy(v); b.size = size; b.floor = floor; b.hits = 0; b.spin = spin; b.axis.set(any(-1, 1), any(-1, 1), any(-1, 1)).normalize(); b.q.setFromAxisAngle(b.axis, any(0, TAU)); b.life = REST * any(.7, 1.2); s.m.visible = true; }
  const at = new V(), way = new V(), under = (W, p, n) => W?.floor ? W.floor(p.x + n.x * 2.5, p.z + n.z * 2.5, p.y + 1) : 0;
  return {
    holeM, sets,
    // The window that was hit, or one beside it when that is broken already. Elsewhere, on a shop front say, a hole of its own shape.
    place(h, p, n, size) {
      h.round = undefined; h.x = h.y = 0; h.half = [size * 1.8, size * 1.8]; for (let k = 0; k < 4; k++) {
        const w = find(k ? at.copy(p).add(way.set(-n.z * any(-3, 3), any(-3, 3), n.x * any(-3, 3))) : p, n); if (!w) { if (k) continue; return true; } if (holes.some(o => o !== h && o.size > 0 && o.p.distanceToSquared(w.p) < .2)) continue;
        h.p.copy(w.p); h.n.copy(w.n); h.half = w.half; h.round = w.round; h.x = w.x; h.y = w.y; return true;
      } return false;
    },
    // A hit: large plates, splinters and a spray of crumbs, thrown out along n.
    burst(p, n, num, force, far, W) {
      const floor = under(W, p, n); for (let i = 0; i < num * 2.2; i++) { const u = Math.random(), size = u < .1 ? any(.55, 1.1) : u < .42 ? any(.22, .5) : any(.05, .18), k = 1.15 - size * .5; at.copy(p).add(way.set(any(-far, far), any(-far, far), any(-far, far))); way.copy(n).multiplyScalar(2 + Math.random() * force).multiplyScalar(k); way.x += any(-.5, .5) * force; way.y += any(-.1, .7) * force; way.z += any(-.5, .5) * force; piece(at, way, size, floor, any(3, 15) * (1.2 - size * .6)); }
    },
    // What was still in the frame lets go a moment later and drops straight down.
    drop(h, W) { const floor = under(W, h.p, h.n), n = 2 + Math.random() * 3 | 0; for (let i = 0; i < n; i++) { const s = any(-1, 1) * h.half[0] * .8; at.copy(h.p).addScaledVector(h.n, .15); at.x += h.n.z * s; at.z -= h.n.x * s; at.y += any(-.5, .9) * h.half[1]; way.copy(h.n).multiplyScalar(any(.3, 1.6)); way.y = any(-.6, .4); piece(at, way, any(.3, .8) * Math.min(1.2, h.half[0]), floor, any(.6, 3)); } },
    windows(dt, W) { // opens, and closes again when somebody has mended it
      let any1 = false, fell = 0; holes.forEach((h, i) => { if (!h.size && !h.now) { if (h.off) return; h.off = true; } else h.off = false; if (h.wait > 0) h.wait -= dt; const open = h.size > 0 && h.wait <= 0; if (open && !h.fell && h.now > .5) { h.fell = true; if (fell++ < 24) this.drop(h, W); }
        if (open) { h.now = Math.min(1, h.now + dt * 5); h.was = h.size; } else if (!h.size) h.now = Math.max(0, h.now - dt * 2.2); any1 ||= h.now > 0 || h.size > 0; state.setXYZ(i, i * 7 % 4, h.now, i * .618 % 1);
        sash.setXYZW(i, h.x || 0, h.y || 0, h.round ?? -1, 0); turn.setFromAxisAngle(UP, Math.atan2(h.n.x, h.n.z)); if (h.round === undefined) turn.multiply(flat.setFromAxisAngle(at.set(0, 0, 1), h.turn)); holeM.setMatrixAt(i, M.compose(way.copy(h.p).addScaledVector(h.n, .05), turn, h.now > 0 && h.half ? S.set(h.half[0], h.half[1], 1) : S.setScalar(0))); });
      holeM.instanceMatrix.needsUpdate = state.needsUpdate = sash.needsUpdate = true; holeM.visible = any1;
    },
    update(dt) {
      for (const s of sets) { if (!s.m.visible) continue; let on = false; s.list.forEach((b, i) => {
        if (b.life > 0) { b.life -= dt; on = true; if (b.hits < 3) { b.v.y -= 13 * dt; b.v.multiplyScalar(1 - Math.min(.5, dt * (.25 + .35 / (b.size + .3)))); b.p.addScaledVector(b.v, dt); b.q.premultiply(turn.setFromAxisAngle(b.axis, b.spin * dt)); if (b.p.y < b.floor + .03 && b.v.y < 0) { b.p.y = b.floor + .03; b.hits++; b.v.y *= -any(.12, .34); b.v.x *= .55; b.v.z *= .55; b.spin *= .5; if (b.size > .4 && b.hits === 1) { for (let k = 0; k < 3; k++) piece(b.p, way.set(any(-3, 3), any(1, 3), any(-3, 3)), any(.08, .2), b.floor, any(4, 12)); b.size *= .6; } if (b.hits > 2) { b.q.setFromAxisAngle(X, -Math.PI / 2).premultiply(turn.setFromAxisAngle(UP, any(0, TAU))); b.life = Math.min(b.life, REST * .8); } } } }
        s.k.setX(i, clamp(b.life * 1.2, 0, 1)); s.m.setMatrixAt(i, M.compose(b.p, b.q, S.setScalar(b.life > 0 ? b.size : 0))); });
        s.m.instanceMatrix.needsUpdate = s.k.needsUpdate = true; s.m.visible = on; }
    },
    reset() { for (const s of sets) for (const b of s.list) b.life = 0; }
  };
}
