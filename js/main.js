import { B1, shafts, buildBasement, hatch as hatchRing, streetHatches, nearbyHatch } from './basement.js';
import { createChannel } from './underground.js';
import { sets, slot, stations, stationOf, rotation, radioMix } from './radio.js';
import { buildWarren, inWarren } from './warren.js';
import { buildDen } from './den.js';
import { buildClutter } from './clutter.js';
import { BRIDGES, GATE } from './horizon.js';
import { OLD, OLD_STOPS, callOld, oldCarriage, oldNear, oldPad, oldPlan, oldShove, oldSpeed, oldStopNear } from './oldline.js';
import { buildOldCar } from './oldcar.js';
import { streak } from './trails.js';
import { METRO, PARTY, STOPS, callMetro, metro, metroHere, carriage, nearestTrain, padNear, stopNear, trackPlan } from './train.js';
import { buildPartyCar } from './partycar.js';
import { createRace } from './race.js';
import { createPad } from './gamepad.js';
import * as THREE from 'three';
import { G, clamp, col, lerp, v3, glows } from './core.js';
import { buildCity, EDGE_X, P, PIER } from './city.js';
import { buildClubs, CLUBS } from './clubs.js';
import { bodyGeo, heroMat } from './people.js';
import { Sound, TRACKS } from './audio.js';
const $ = i => document.getElementById(i), wait = () => new Promise(r => setTimeout(r, 0)), store = { get(k, d) { try { return JSON.parse(localStorage.getItem('ps2city-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('ps2city-' + k, JSON.stringify(v)); } catch { } } };
const touch = matchMedia('(hover:none)').matches; let calm = store.get('calm', matchMedia('(prefers-reduced-motion:reduce)').matches);

/* ---------- renderer and picture modes ---------- */
const canvas = $('view'); let rd;
try { rd = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); } catch (e) { $('enter').hidden = true; $('load').textContent = 'This needs WebGL 2. Turn on graphics acceleration in your browser, then reload.'; throw e; }
rd.outputColorSpace = THREE.LinearSRGBColorSpace; rd.toneMapping = THREE.NoToneMapping; rd.autoClear = false; rd.info.autoReset = false;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, 1, .12, 2600), mcam = new THREE.PerspectiveCamera(); cam.layers.enable(1);
const PICS = [
  { name: 'Balanced', height: 1080, ratio: 1.5, samples: 2, reflection: 768 },
  { name: 'High', height: 1440, ratio: 2, samples: 4, reflection: 1280 },
  { name: 'Ultra', height: 2160, ratio: 2, samples: 2, reflection: 1920 },
  { name: 'Retro', height: 480, ratio: 1, samples: 0, reflection: 480, mode: 1 },
  { name: 'Interlaced', height: 448, ratio: 1, samples: 0, reflection: 448, mode: 2 }
];
const legacyPic = [0, 3, 4][store.get('pic', -1)];
let pic = store.get('quality', legacyPic ?? (touch ? 0 : 1)), scale = 1, rt, b1, b2;
if (!PICS[pic]) pic = 0;
const hdr = rd.extensions.has('EXT_color_buffer_float') && rd.extensions.has('EXT_float_blend');
const refl = new THREE.WebGLRenderTarget(512, 288); G.uRefl.value = refl.texture;
const fsq = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), fsc = new THREE.Scene(), ocam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); fsq.frustumCulled = false; fsc.add(fsq);
const pass = (u, fs) => new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 vUv;' + fs });
const uBright = { t: { value: null } }, uBlur = { t: { value: null }, d: { value: new THREE.Vector2() } }, uFin = { t: { value: null }, b: { value: null }, res: { value: new THREE.Vector2() }, detail: G.uDetail, mode: { value: 0 }, uTime: G.uTime, fade: { value: 0 } };
const mBright = pass(uBright, 'uniform sampler2D t;void main(){vec3 c=texture2D(t,vUv).rgb;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.62,1.,l),1.);}');
const mBlur = pass(uBlur, 'uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,vUv).rgb*.227;c+=(texture2D(t,vUv+d*1.38).rgb+texture2D(t,vUv-d*1.38).rgb)*.316;c+=(texture2D(t,vUv+d*3.23).rgb+texture2D(t,vUv-d*3.23).rgb)*.0703;gl_FragColor=vec4(c,1.);}');
const mFin = pass(uFin, `uniform sampler2D t,b;uniform vec2 res;uniform float mode,uTime,fade,detail;
 float bay(vec2 p){p=mod(floor(p),4.);float x=p.x,y=p.y;return (mod(x*2.+y*3.,4.)*4.+mod(x*3.+y,4.))/16.-.47;}
 void main(){vec2 u=vUv;if(mode>1.5){float ln=floor(u.y*res.y);u.x+=(mod(ln+floor(uTime*30.),2.)-.5)*.0009;}vec3 c=texture2D(t,u).rgb;vec3 g=texture2D(b,u).rgb;if(detail>0.){
   vec2 px=1./res;
   vec3 avg=(texture2D(t,u+vec2(px.x,0.)).rgb+texture2D(t,u-vec2(px.x,0.)).rgb+
             texture2D(t,u+vec2(0.,px.y)).rgb+texture2D(t,u-vec2(0.,px.y)).rgb)*.25;
   c=max(vec3(0.),c+clamp((c-avg)*.28,-.035,.045));
   c+=g*.36;
   c=c*(1.+c*.18)/(1.+c*.72);
 }else c+=g*.62;c=1.-(1.-min(c,1.4)/1.4)*(1.-min(c,1.4)/1.4);c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.08);
 if(mode>.5){c+=bay(u*res)/26.;c=floor(c*31.+.5)/31.;}if(mode>1.5)c*=.9+.1*step(.5,fract(u.y*res.y*.5));gl_FragColor=vec4(c*fade,1.);}`);
function size() {
  const p = PICS[pic], w = Math.max(1, innerWidth), h = Math.max(1, innerHeight);
  const ratio = Math.min(devicePixelRatio, p.ratio, p.height / h, p.height * 16 / (9 * w));
  const H = Math.max(4, Math.round(h * ratio * scale)), W = Math.max(4, Math.round(w * ratio * scale));
  rd.setPixelRatio(p.mode ? 1 : ratio);
  rd.setSize(w, h, false);
  cam.aspect = w / h;
  cam.updateProjectionMatrix();
  [rt, b1, b2].forEach(r => r?.dispose());
  G.uDetail.value = pic === 1 || pic === 2 ? pic : 0;
  const type = hdr && G.uDetail.value ? THREE.HalfFloatType : THREE.UnsignedByteType;
  rt = new THREE.WebGLRenderTarget(W, H, { type, samples: Math.min(p.samples, rd.capabilities.maxSamples) });
  if (p.mode) rt.texture.magFilter = rt.texture.minFilter = THREE.NearestFilter;
  b1 = new THREE.WebGLRenderTarget(W >> 2, H >> 2, { type, depthBuffer: false });
  b2 = b1.clone();
  uFin.res.value.set(W, H);
  uFin.mode.value = p.mode || 0;
  glows.h.value = H * .95;
  const factor = Math.min(.75, p.reflection / Math.max(W, H));
  refl.setSize(Math.max(1, Math.round(W * factor)), Math.max(1, Math.round(H * factor)));
  $('b-pic').title = 'Picture quality: ' + p.name;
}
addEventListener('resize', size);
const blit = (m, to) => { fsq.material = m; rd.setRenderTarget(to); rd.render(fsc, ocam); };
const bias = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1), look = v3(), upv = v3(), RP = .08;
function render() {
  if (mode === 'channel' || drifting('sewer')) {
    rd.info.reset();
    channel.draw(rd,rt);
    return finishFrame();
  }
  if (inTunnels()) {
    rd.info.reset();
    hero.visible = heroVis;
    rd.setRenderTarget(rt);
    rd.clear();
    rd.render(basement.scene,cam);
    return finishFrame();
  }
  rd.info.reset(); cam.updateMatrixWorld(); const y = cam.position.y;
  if (y < 170) { cam.getWorldDirection(look); upv.set(0, 1, 0).applyQuaternion(cam.quaternion); mcam.position.set(cam.position.x, 2 * RP - y, cam.position.z); look.y *= -1; mcam.up.set(-upv.x, upv.y, -upv.z).normalize(); mcam.up.set(upv.x, -upv.y, upv.z).negate(); mcam.lookAt(look.add(mcam.position)); mcam.projectionMatrix.copy(cam.projectionMatrix); mcam.projectionMatrixInverse.copy(cam.projectionMatrixInverse); mcam.updateMatrixWorld(); mcam.matrixWorldInverse.copy(mcam.matrixWorld).invert();
    G.uReflMat.value.copy(bias).multiply(mcam.projectionMatrix).multiply(mcam.matrixWorldInverse); G.uRefl.value = null; hero.visible = heroVis; rd.setRenderTarget(refl); rd.clear(); rd.render(scene, mcam); G.uRefl.value = refl.texture; }
  hero.visible = heroVis; rd.setRenderTarget(rt); rd.clear(); rd.render(scene, cam);
  finishFrame();
}
function finishFrame() {
  uBright.t.value = rt.texture; blit(mBright, b1); for (let i = 0; i < 2; i++) { uBlur.t.value = b1.texture; uBlur.d.value.set((1 + i) / b1.width, 0); blit(mBlur, b2); uBlur.t.value = b2.texture; uBlur.d.value.set(0, (1 + i) / b1.height); blit(mBlur, b1); }
  uFin.t.value = rt.texture; uFin.b.value = b1.texture; blit(mFin, null);
}

/* ---------- skies ---------- */
const SKY = [
  { n: 'Blue hour', top: '#06163a', mid: '#135a8c', hor: '#5fb0c2', sun: '#ff9a4a', sk: .6, sd: [-.55, .05, -.83], as: '#5c8aa6', ag: '#30485a', key: '#000000', lamp: 1, win: .42, fog: .0018, st: .8, cl: .55, wet: 1, rain: 0 },
  { n: 'Midnight rain', top: '#032435', mid: '#083657', hor: '#225999', sun: '#000000', sk: 0, sd: [0, .3, -1], as: '#456987', ag: '#16293f', key: '#000000', lamp: 1.5, win: .54, fog: .0041, st: 0, cl: .65, wet: 1.4, rain: 1 },
  { n: 'Sunrise', top: '#4f86b8', mid: '#a9cfdc', hor: '#f0b286', sun: '#ff9a50', sk: .55, sd: [.75, .14, .55], as: '#8fa3b4', ag: '#75645a', key: '#8a5a38', lamp: .45, win: .2, fog: .0023, st: 0, cl: .75, wet: .8, rain: 0 },
  { n: 'Clear noon', top: '#1c78d0', mid: '#5fb6ee', hor: '#b4e0ee', sun: '#fff6d8', sk: .45, sd: [.4, .72, .35], as: '#98b0bf', ag: '#7c878f', key: '#6f6a58', lamp: .06, win: .07, fog: .0014, st: 0, cl: 1, wet: .3, rain: 0 }];
let skyI = clamp(store.get('mergedSky', 1), 0, 3), rainV = 0; const cc = new THREE.Color(), sd = v3();
function applySky(k) { const s = SKY[skyI], C = (u, h, m = 1) => u.value.lerp(cc.set(h).multiplyScalar(m), k), F = (u, x) => u.value = lerp(u.value, x, k); C(G.uSkyTop, s.top); C(G.uSkyMid, s.mid); C(G.uSkyHor, s.hor); C(G.uSunCol, s.sun, s.sk); C(G.uAmbSky, s.as); C(G.uAmbGnd, s.ag); C(G.uKey, s.key); G.uSunDir.value.lerp(sd.set(...s.sd).normalize(), k).normalize(); F(G.uLamp, s.lamp); F(G.uWin, s.win); F(G.uFog, s.fog); F(G.uStars, s.st); F(G.uCloud, s.cl); F(G.uWet, s.wet); F(G.uNight, skyI===1?1:skyI===0?.35:0); rainV = lerp(rainV, s.rain, k); }
const rain = (() => { const n = 1600, g = new THREE.BufferGeometry(), p = new Float32Array(n * 6), e = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const a = [Math.random(), Math.random(), Math.random()]; p.set([...a, ...a], i * 6); e[i * 2 + 1] = 1; } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('e', new THREE.BufferAttribute(e, 1)); const m = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: G.uTime, a: { value: 0 } }, vertexShader: 'uniform float uTime;attribute float e;varying float v;void main(){vec3 s=vec3(44.,26.,44.);vec3 p=position*s;p.y-=uTime*24.;p.x+=uTime*2.;p=mod(p-cameraPosition,s)-s*.5+cameraPosition;p.y-=e*.75;p.x+=e*.06;v=1.-e;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: 'uniform float a;varying float v;void main(){gl_FragColor=vec4(vec3(.5,.75,.85)*v*a*.38,1.);}' })); m.frustumCulled = false; m.renderOrder = 7; return m; })();

/* ---------- avatar ---------- */
const pose = new Float32Array(12), poseT = new Float32Array(12), hero = new THREE.Group(); let heroVis = false, heroMesh, matOut; const trailN = 46;
const trail = (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(trailN * 12), 3)); const a = new Float32Array(trailN * 4), ix = []; for (let i = 0; i < trailN; i++) for (let s = 0; s < 2; s++) { a[(i * 2 + s * trailN * 2)] = a[i * 2 + 1 + s * trailN * 2] = 1 - i / trailN; if (i < trailN - 1) { const b = i * 2 + s * trailN * 2; ix.push(b, b + 1, b + 3, b, b + 3, b + 2); } } g.setAttribute('a', new THREE.BufferAttribute(a, 1)); g.setIndex(ix); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { k: { value: 0 } }, vertexShader: 'attribute float a;varying float v;void main(){v=a;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float k;varying float v;void main(){gl_FragColor=vec4(mix(vec3(.05,.5,.9),vec3(.75,1.,1.),v)*v*v*k,1.);}' })); m.frustumCulled = false; m.renderOrder = 6; return { m, pts: [[], []] }; })();

/* ---------- state ---------- */
const snd = new Sound(); let city, clubs, W, t = 0, now2002 = 0, mode = 'title', first = store.get("firstPerson", false), station = 'auto', club = null, danceOn = false, soundOK = false;
const pl = { p: v3(-34, .15, 40), v: v3(), yaw: -.62, pitch: .06, face: 2.5, fly: false, ground: true, walk: 0, lean: 0, roll: 0, jumpT: 0, tilt: 0 }; const keys = {}, stick = { x: 0, y: 0 }, camP = v3(0, 4, 70); let cd = 4.6, bump = 0;
const PLACES = [{ n: 'Halo Plaza', d: 'Chrome, screens and the tower', c: '#7fe8ff', p: [-34, .15, 40], y: -.62 }, { n: 'Glass Garden', d: 'Blue pillars to hop across', c: '#3f8cff', p: [-P, .15, -50], y: 0 }, { n: 'The pier and the wheel', d: 'South shore', c: '#ffffff', p: [-168, .15, 306], y: Math.PI }, { n: 'Blue Hour Park', d: 'Trees, benches and a quiet night view', c: '#698fff', p: [-252, .15, -219], y: 0 }, { n: 'The Warren', d: 'Walled city: alleys, stairs and roofs. No cars', c: '#ff5f7a', p: [-294 - 26, .15, 132], y: Math.PI }, { n: 'Top of the Halo', d: '158 metres up', c: '#ffd21a', p: [0, 158.3, 11], y: Math.PI }];

/* ---------- input ---------- */
const locked = () => document.pointerLockElement === canvas; let drag = null, sens = store.get('sens', 1), inv = store.get('inv', false);
const turn = (dx, dy) => { pl.yaw -= dx * .0023 * sens; pl.pitch = clamp(pl.pitch - dy * .0021 * sens * (inv ? -1 : 1), -1.45, 1.4); };
canvas.addEventListener('pointerdown', e => { if (isIdle(mode)) return setMode('play'); if (mode !== 'play') return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; canvas.focus(); if (e.pointerType === 'mouse' && !locked()) { try { canvas.requestPointerLock()?.catch?.(() => { }); } catch { } } try { canvas.setPointerCapture(e.pointerId); } catch { } });
canvas.addEventListener('pointermove', e => { if (mode !== 'play') return; if (locked()) turn(clamp(e.movementX, -160, 160), clamp(e.movementY, -160, 160)); else if (drag?.id === e.pointerId) { const k = e.pointerType === 'mouse' ? 1.6 : 2.6; turn((e.clientX - drag.x) * k, (e.clientY - drag.y) * k); drag.x = e.clientX; drag.y = e.clientY; } });
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => drag = null); canvas.addEventListener('wheel', e => { cd = clamp(cd + e.deltaY * .004, 2.4, 14); }, { passive: true });
const act = { KeyU: startChannel, KeyJ: toggleRace, Space() { if (sitting) return stand(); if (pl.fly || (ride && !pl.ground)) return; if (pl.ground) { pl.v.y = 6.4; pl.ground = false; pl.jumpT = t; } else setFly(true); }, KeyF() { ride ? getOff() : setFly(!pl.fly); }, KeyV() { mode === 'drift' ? nextDrift() : setFirstPerson(!first); }, KeyZ() { sitting ? stand() : sit(); }, KeyX() { if (sitting) setTiming({ slow: 'normal', normal: 'fast', fast: 'slow' }[timing]); else hint(say3('Sit down first, then choose how fast time runs.', 'Sit down with Z first, then X changes how fast time runs.', 'Sit down first by pressing the right stick.'), 3); }, KeyE() { use(); }, KeyR() { tune(1); }, KeyQ() { tune(-1); }, BracketLeft() { skip(-1); }, BracketRight() { skip(1); }, Comma() { skip(-1); }, Period() { skip(1); }, KeyO() { setDisplay(!display); }, KeyL() { setEndless(!endless); }, KeyM() { sheet('mapS'); }, KeyH() { sheet('menuS'); }, KeyT() { nextSky(); }, KeyG() { nextPic(); }, KeyN() { snd.mute(!snd.muted); hint(snd.muted ? 'Sound off' : 'Sound on', 1.6); }, KeyI() { setMode(mode === 'wheel' ? 'play' : 'wheel'); }, KeyP() { mode === 'drift' ? setMode('play') : startDrift(); } };
addEventListener('keydown', e => { if (mode === 'title' || e.ctrlKey || e.metaKey || e.altKey) return; const open = document.querySelector('.sheet:not([hidden])'); if (open) { if (e.target === $('playlistLink') && e.code !== 'Escape') return; if (e.code === 'Escape' || (e.code === 'KeyM' && open.id === 'mapS') || (e.code === 'KeyH' && open.id === 'menuS')) { closeSheets(); } return; } if (mode === 'channel') {
    if (!e.repeat && ['KeyU','Escape'].includes(e.code)) setMode('play');
    else if (!e.repeat && e.code === 'Enter') channel.reset();
    else if (!e.repeat && e.code === 'KeyN') act.KeyN();
    else if (!e.repeat && e.code === 'KeyL') act.KeyL();
    else keys[e.code] = true;
    if (/^(Arrow|Space|Enter)/.test(e.code)) e.preventDefault();
    return;
  }
  if (e.target === $('station')) { if (e.code === 'Escape') canvas.focus(); return; }
  const digit = /^(?:Digit|Numpad)(\d)$/.exec(e.code);
  if (digit) { if (!e.repeat) pickStation(+digit[1]); return; }
  if (isIdle(mode) && !(mode === 'drift' && e.code === 'KeyV') && !['KeyI','KeyP','KeyT','KeyR','KeyQ','KeyN','KeyG','BracketLeft','BracketRight','Comma','Period'].includes(e.code)) { setMode('play'); return; } if (e.target.tagName === 'BUTTON' && (e.code === 'Space' || e.code === 'Enter')) return; if (/^(Space|Arrow)/.test(e.code)) e.preventDefault(); if (!e.repeat) act[e.code]?.(); keys[e.code] = true; });
addEventListener('keyup', e => keys[e.code] = false); addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
/* Sitting down. While seated, time can run slow, normal or fast. Moving, jumping, dancing or travelling stands you up. */
const PACE = { slow: .2, normal: 1, fast: 9 }, TIMING = { slow: 'Slow time', normal: 'Normal time', fast: 'Fast time' };
let sitting = false, timing = 'normal', pace = 1, dangle = false;
const streaking = () => streak.k > .1;
function setTiming(id) {
  timing = id;
  for (const b of document.querySelectorAll('[data-time]')) b.setAttribute('aria-pressed', String(b.dataset.time === id));
  hint(TIMING[id], 1.8);
}
function sit() {
  if (mode !== 'play' || race.active || fadeFn || (!pl.ground && !pl.fly)) return;
  closeSheets();
  sitting = true; danceOn = false; pl.v.set(0, 0, 0);
  // Legs hang down where the floor drops away in front: a roof edge, a platform, a bench.
  const x = pl.p.x + Math.sin(pl.face) * .75, z = pl.p.z + Math.cos(pl.face) * .75;
  dangle = pl.fly || W.floor(x, z, pl.p.y) < pl.p.y - .35;
  setTiming('normal'); $('timePanel').hidden = false; $('sitButton').textContent = 'Stand up'; $('t-sit').textContent = 'Stand';
  hint(say3('Choose how fast time runs above. Move to stand up.', 'X changes time: slow, normal or fast. Move to stand up.', 'Press the left stick to change time: slow, normal or fast. Move to stand up.'), 6);
}
function stand() {
  if (!sitting) return;
  sitting = false; timing = 'normal'; $('timePanel').hidden = true; $('sitButton').textContent = 'Sit down / Z'; $('t-sit').textContent = 'Sit';
}
$('sitButton').onclick = $('t-sit').onclick = () => sitting ? stand() : (closeSheets(), sit());
$('standUp').onclick = stand;
for (const b of document.querySelectorAll('[data-time]')) b.onclick = () => { setTiming(b.dataset.time); canvas.focus(); };
function setFly(f) {
  stand(); if (!f && race.active) race.stop(); pl.fly = f; if (f) { pl.v.y = Math.max(pl.v.y, 3.5); pl.ground = false; tip('fly', say3('Flying. Look where you want to go and push the stick.', 'Flying. W goes where you look, Space rises, C sinks, Shift boosts, E dances.', `Flying. Push forward to go where you look. ${pad.face(0)} rises, left trigger sinks, right trigger boosts, ${pad.face(2)} dances.`)); } $('t-fly').classList.toggle('on', f); }
let basement, below = false;
const inTunnels = () => mode === 'play' ? below : drifting('underground');
function openBasement() {
  if (basement) return;
  basement = buildBasement();
  basement.club = {id:'sump', name:'SUMP / B1', env:basement.env, djSpot:v3(0,basement.y,-12)};
}
function changeLevel(down) {
  stand();
  leaveTrain();
  if (down === below) return;
  if (down) openBasement();
  below = down;
  if (down) cueSewer();
  W = down ? basement.world : city.world;
  (down ? basement.scene : scene).add(hero,trail.m);
  club = null;
  $('basementButton').textContent = down ? 'Return to street' : 'Explore underground';
}
function useHatch(hatch) {
  const [x,z,u,v] = hatch;
  if (below) go([x,.15,z],Math.atan2(x,z));
  else go([u,B1,v],Math.atan2(u,v),'B1',true);
}
$('basementButton').onclick = () => {
  if (below) return go([0,.15,30],0);
  go([0,B1,32],0,'B1',true);
};
/* The party train. While riding, movement and camera run in the carriage's own space and are then moved to where it is. */
let partyCar, oldCar, ride = null;
const wagon = {}, turnBy = new THREE.Quaternion(), UP = v3(0, 1, 0);
const tube = {}; // the B1 metro this frame
// Pose of the carriage being ridden, on the city line or in the tunnel.
function placeWagon() {
  if (ride.old) { oldCarriage(now2002, ride.train, OLD.middle, wagon); if (wagon.under) wagon.y += B1; return; }
  if (!ride.metro) return carriage(now2002, ride.train, PARTY, wagon);
  wagon.x = metro(now2002, tube).x; wagon.y = B1 + METRO.y; wagon.z = METRO.z; wagon.a = Math.PI / 2;
}
const atOld = () => { const p = pl.p; return ride ? null : oldPad(tmp.set(p.x, below ? p.y - B1 : p.y, p.z), below); };
const atRunner = () => below && !ride && basement.atRunner(pl.p);
let launch = false, endless = store.get('channelEndless', false);
const atMetro = () => below && !ride && pl.p.y < B1 + 2.5 && Math.hypot(pl.p.x - METRO.px, pl.p.z - METRO.pz) < 3.2;
function useMetro() {
  if (metroHere(now2002)) return board(0, 0, true);
  callMetro(now2002);
  hint(`Next metro in ${Math.ceil(metro(now2002).wait)} seconds.`, 3);
}
function board(x = pl.p.x, z = pl.p.z, under = false) {
  if (race.active || fadeFn) return;
  closeSheets();
  flash(() => {
    changeLevel(under);
    partyCar ||= buildPartyCar(scene);
    ride = { train: under ? -1 : nearestTrain(now2002, x, z), metro: under, car: partyCar };
    settle(-3.6);
    seen.delete('train'); tip('train', `Change the station and the carriage changes with it. ${say3('Fly', 'F', pad.face(3))} gets you off.`, 7);
  });
}
// Stand the player in the carriage that ride points to.
function settle(z) {
  stand();
  const { car } = ride;
  car.attach(below ? basement.scene : scene);
  placeWagon();
  if (pl.fly) setFly(false);
  Object.assign(ride, { x: wagon.x, a: wagon.a, local: v3(0, .02, z), club: { env: car.env, djSpot: v3(0, 0, 6.3) } });
  W = car.world;
  danceOn = false; pl.v.set(0, 0, 0); pl.pitch = -.04; pl.yaw = Math.PI + ride.a; pl.face = ride.a;
  $('trainButton').textContent = $('oldButton').textContent = 'Get off the train';
  snapCam(); camP.copy(ride.local);
}
// The Rust Line shares one timetable above and below. A train is always waiting by the time the screen clears.
function boardOld(stop = oldStopNear(pl.p.x, pl.p.z, below, 1e9)) {
  if (race.active || fadeFn) return;
  closeSheets();
  flash(() => {
    changeLevel(below); // leaves any other train
    openBasement();
    oldCar ||= buildOldCar(scene);
    ride = { train: callOld(now2002, stop), metro: false, old: true, car: oldCar };
    settle(-2.4);
    tip('old', `Rust Line. Next stop: ${nextOld(stop)}. ${say3('Fly', 'F', pad.face(3))} gets you off.`, 7);
  });
}
const nextOld = stop => OLD_STOPS[(OLD_STOPS.indexOf(stop) + 1) % OLD_STOPS.length].name;
// In and out of the ground: the carriage stays the same and the world around it changes in the dark of the portal.
function throughPortal() {
  below = wagon.under;
  const to = below ? basement.scene : scene;
  to.add(hero, trail.m); ride.car.attach(to);
  if (below) cueSewer();
  $('basementButton').textContent = below ? 'Return to street' : 'Explore underground';
  hint(below ? 'Under the city now. Next stop: B1.' : 'Back in the open, on the east shore.', 4);
}
function leaveTrain() {
  if (!ride) return;
  ride = null; W = below ? basement.world : city.world; club = null; partyCar?.hide(); oldCar?.hide();
  $('trainButton').textContent = 'Ride the party train'; $('oldButton').textContent = 'Ride the Rust Line';
}
function getOff() {
  if (!ride || fadeFn) return;
  if (ride.old) {
    const { x, z } = pl.p, stop = oldStopNear(x, z, below, 24);
    if (stop) return below ? go([stop.px, B1, stop.pz], 0, 'B1', true) : go([stop.px, .2, stop.pz], pl.yaw);
    if (below) return go([clamp(x, -290, 290), B1, 123.2], pl.yaw, 'B1', true);
    const u = Math.abs(x) > 370 ? x - Math.sign(x) * 8 : x, v = z < -290 ? z + 8 : z; // down on the landward side
    return go([u, city.world.floor(u, v, 5) + .05, v], pl.yaw);
  }
  if (ride.metro) return Math.abs(pl.p.x - METRO.stop) < 20 ? go([METRO.px, B1, METRO.pz], 0, 'B1', true) : go([clamp(pl.p.x, -290, 290), B1, METRO.z], pl.yaw, 'B1', true);
  const { x, z } = pl.p, stop = stopNear(x, z, 40), road = BRIDGES.find(b => b.side * x > 392);
  if (stop) return go([stop.px, .2, stop.pz], pl.yaw);
  if (road) return go([road.side * Math.min(Math.abs(x), GATE - 12), 12.1, road.z + 1], pl.yaw);
  go([x, city.world.floor(x, z, 5) + .05, z], pl.yaw);
}
$('trainButton').onclick = () => { closeSheets(); ride ? getOff() : board(); };
$('oldButton').onclick = () => { closeSheets(); ride ? getOff() : boardOld(); };
const atDoor = () => ride && ride.local.z < (ride.old ? -4.6 : -5);
// The city lineup mixes genres, so on Auto the carriage follows whichever song is on.
const trainLook = () => !ride?.old && partyCar.look(station === 'auto' ? stationOf(activeTrack('city')) : station === 'disc' ? 'garage' : station);
// The metro surfaces at the end of the tunnel and carries on as a city train.
function climbOut() {
  if (!ride?.metro) return;
  const from = ride.a;
  below = false; ride.metro = false; ride.train = nearestTrain(now2002, 252, 42);
  scene.add(hero, trail.m); partyCar.attach(scene);
  $('basementButton').textContent = 'Explore underground';
  placeWagon();
  pl.yaw += wagon.a - from; pl.face += wagon.a - from; ride.a = wagon.a; ride.x = wagon.x;
  hint('Up out of the tunnel and onto the city line.', 4);
}
function intoCarriage() { pl.p.copy(ride.local); pl.yaw -= ride.a; pl.face -= ride.a; }
function outOfCarriage() {
  ride.local.copy(pl.p);
  if (ride.metro && tube.x > METRO.exit && !fadeFn) flash(climbOut);
  placeWagon();
  if (ride.old) { if (!!wagon.under !== below) throughPortal(); uFin.fade.value = Math.min(uFin.fade.value, clamp((wagon.edge - 1) / 9, 0, 1)); }
  else if (Math.abs(wagon.x - ride.x) > 300) { uFin.fade.value = Math.min(uFin.fade.value, .15); tip('loop', 'Through the gate and in along the other bridge.', 4); }
  ride.x = wagon.x; ride.a = wagon.a; turnBy.setFromAxisAngle(UP, ride.a);
  for (const p of [pl.p, cam.position, hero.position]) { p.applyQuaternion(turnBy); p.x += wagon.x; p.y += wagon.y; p.z += wagon.z; }
  cam.quaternion.premultiply(turnBy); hero.rotation.y += ride.a; pl.yaw += ride.a; pl.face += ride.a;
}
function use() {
  stand();
  if (race.active || fadeFn) return;
  if (ride) { if (atDoor()) getOff(); else danceOn = !danceOn; return; }
  if (!below && padNear(pl.p)) return board();
  const old = atOld(); if (old) return boardOld(old);
  if (atMetro()) return useMetro();
  if (atRunner()) return flash(() => { launch = true; }); // fade out, then step() starts the run
  const hatch = nearbyHatch(pl.p,below);
  if (hatch) return useHatch(hatch);
  if (below) { danceOn = !danceOn; return; }
  const c = CLUBS.find(c => c.lift); for (const i of [0, 1]) if (pl.p.distanceTo(c.lift[i]) < 3.2) { const to = c.lift[1 - i]; flash(() => { pl.p.copy(to); if (i) pl.p.z += 2.5; else pl.p.z -= 6; pl.v.set(0, 0, 0); pl.fly = false; pl.yaw = i ? Math.PI : 0; snapCam(); }); return; } danceOn = !danceOn; }
let fadeT = 1, fadeFn = null; const flash = f => { fadeT = 0; fadeFn = f; };
function go(p, yaw, name, down=false) { race.stop(); closeSheets(); flash(() => { changeLevel(down); $('t-fly').classList.remove('on'); pl.p.set(...p); pl.v.set(0, 0, 0); pl.fly = false; danceOn = false; pl.yaw = yaw; pl.pitch = -.02; pl.face = yaw + Math.PI; snapCam(); }); }
const snapCam = () => { trail.pts[0].length = trail.pts[1].length = 0; camP.copy(pl.p); camSnap = true; }; let camSnap = true;

/* ---------- interface ---------- */
let warren, clutter, den, denFound = store.get('den', false), channel, hintT = 0; const seen = new Set(), hint = (s, d = 4) => { $('hint').textContent = s; $('hint').classList.remove('off'); hintT = d; }, tip = (k, s, d = 6) => { if (!seen.has(k)) { seen.add(k); hint(s, d); } };
let display = store.get('display', true);
function setDisplay(on) {
  display = on;
  store.set('display', on);
  $('display').checked = on;
  $('hud').classList.toggle('bare', !on);
  $('showDisplay').hidden = on || !touch;
  if (mode === 'play') hint(on ? 'Display on' : touch ? 'Display off' : 'Display off. Press O to bring it back', 2.4);
}
$('display').onchange = e => setDisplay(e.target.checked);
$('showDisplay').onclick = () => setDisplay(true);
setDisplay(display);
const viewOption = $('firstPerson');
function syncView() {
  viewOption.checked = first;
  $('t-view').setAttribute('aria-pressed', String(first));
  $('t-view').setAttribute('aria-label', 'First-person view');
}
function setFirstPerson(enabled) {
  first = enabled;
  camSnap = true;
  store.set('firstPerson', first);
  syncView();
  hint(first ? 'First-person view' : 'Third-person view', 1.5);
}
syncView();
viewOption.onchange = () => setFirstPerson(viewOption.checked);
const race = createRace(scene, pl, store, hint);
function toggleRace() {
  closeSheets();
  if (race.active) { race.stop(); hint('Race ended', 2); return; }
  if (fadeFn || mode !== 'play') return;
  changeLevel(false);
  setFly(true);
  danceOn = false;
  raceStart = snd.c?.currentTime || 0;
  shift.race = 0;
  race.launch();
  snapCam();
}
$('raceStart').onclick = toggleRace;
let playlist = '';
function playlistTarget(raw) {
  let url;
  try { url = new URL(raw.trim()); } catch { return null; }
  if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;
  const host = url.hostname;
  if (host === 'open.spotify.com') {
    const id = url.pathname.match(/^\/(?:intl-[a-z]+\/)?(?:embed\/)?playlist\/([a-zA-Z0-9]{22})\/?$/)?.[1];
    if (id) return { service: 'Spotify', href: 'https://open.spotify.com/playlist/' + id };
  }
  if (['youtube.com','www.youtube.com','m.youtube.com','music.youtube.com','youtu.be'].includes(host)) {
    const id = url.searchParams.get('list');
    if (id && /^[a-zA-Z0-9_-]{2,128}$/.test(id)) {
      const base = host === 'music.youtube.com' ? 'music.youtube.com' : 'www.youtube.com';
      return { service: 'YouTube', href: 'https://' + base + '/playlist?list=' + id };
    }
  }
  return null;
}
const playlistHelp = $('playlistNote').textContent;
function refreshPlaylist() {
  const raw = $('playlistLink').value.trim(), target = playlistTarget(raw);
  $('playlistOpen').disabled = !target;
  $('playlistOpen').textContent = target ? 'Open in ' + target.service : 'Open playlist';
  $('playlistBack').hidden = !playlist;
  $('playlistNote').textContent = raw && !target ? 'Use a Spotify playlist URL or a YouTube link containing list=.' :
    playlist ? 'Game music is off. Control playback in the other tab. Press R in the city to restore game music.' : playlistHelp;
}
$('playlistLink').oninput = refreshPlaylist;
$('playlistForm').onsubmit = e => {
  e.preventDefault();
  const target = playlistTarget($('playlistLink').value);
  if (!target) return;
  const tab = window.open('about:blank', '_blank');
  if (!tab) { $('playlistNote').textContent = 'Allow pop-ups for this site and try again.'; return; }
  tab.opener = null;
  tab.location.replace(target.href);
  playlist = target.service;
  refreshPlaylist();
};
function restoreMusic() {
  playlist = '';
  npLast = '';
  refreshPlaylist();
  hint('Game music restored. Pause the playlist in its tab.', 4);
}
$('playlistBack').onclick = restoreMusic;
// Stations play whole songs of one genre. 'auto' is city radio plus whatever leaks out of the clubs.
const spot = {}, shift = {}; // song index per station, seconds skipped per timed lineup
let songTime = 0, songClock = 0;
function listStations() {
  $('station').replaceChildren(new Option('0  Auto / Nearby', 'auto'), ...Object.entries(stations).map(([id, s], i) => new Option(`${i + 1}  ${s.name}`, id)));
  $('station').value = station;
}
listStations();
$('station').onchange = e => { const id = e.target.value; if (playlist) restoreMusic(); setStation(id); canvas.focus(); };
function setStation(id) {
  const now = activeTrack(heard());
  station = id;
  $('station').value = id;
  songTime = 0;
  const at = stations[id]?.list.indexOf(now);
  if (at >= 0) spot[id] = at; // already hearing one of its songs: carry on
  hint((ride ? ride.car.name(trainLook()) + ': ' : inTunnels() ? 'Back on the street: ' : club ? 'Outside the club: ' : 'Station: ') + (id === 'auto' ? 'whatever is playing nearby' : stations[id].name), 2.4);
}
// Number keys: 0 is Auto, then the stations in the order of the list.
function pickStation(n) {
  const id = ['auto', ...Object.keys(stations)][n];
  if (!id) return hint('No station on ' + n, 1.6);
  if (playlist) restoreMusic();
  setStation(id);
}
function tune(d) {
  if (playlist) return restoreMusic();
  const ids = ['auto', ...Object.keys(stations)];
  setStation(ids[(ids.indexOf(station) + d + ids.length) % ids.length]);
}
// Next loaded song in the list, or the same one if nothing else is ready.
function nextSong(list, i, d) {
  for (let n = 1; n < list.length; n++) { const k = (i + d * n + list.length * n) % list.length; if (snd.live[list[k]]) return k; }
  return i;
}
function stationTrack() {
  const { list } = stations[station], i = spot[station] || 0;
  return list[snd.live[list[i]] ? i : nextSong(list, i, 1)];
}
function stepSong(d) {
  const { list } = stations[station], i = list.indexOf(stationTrack()), k = nextSong(list, i, d);
  spot[station] = k;
  songTime = 0;
  if (k !== i) restart(list[k]);
  return k !== i;
}
function restart(track) { const m = snd.live[track]?.media; if (m) m.currentTime = 0; }
// Clubs, SUMP, races and the wheel keep their own lineup. The two underground rooms mix breaks with techno and house, so skipping there keeps to one side.
const mixed = id => id === 'sump' || id === 'den';
function skipLineup(id, d) {
  const before = activeTrack(id), from = shift[id] || 0, length = sets[id][Number(skyI === 1)].length;
  for (let n = 1; n < length; n++) {
    const at = lineupTime(id);
    shift[id] = (shift[id] || 0) + (Math.floor(at / slot) + d + (d < 0 ? length : 0)) * slot + .01 - at;
    const now = activeTrack(id);
    if (now !== before && (!mixed(id) || (stationOf(now) === 'jungle') === (stationOf(before) === 'jungle'))) { restart(now); return true; }
  }
  shift[id] = from;
  return false;
}
// What the player is listening to right now.
function heard() {
  if (mode === 'wheel') return 'wheel';
  if (race.active) return 'race';
  if (ride && mode === 'play') return station === 'auto' ? 'city' : 'station';
  if (inTunnels()) return club?.id ?? (loud === 'sump' ? 'sump' : 'tunnel');
  return club?.id ?? (station !== 'auto' ? 'station' : loud || 'city');
}
function skip(d) {
  if (playlist) return restoreMusic();
  if (drifting('sewer')) return; // the sewer plays its own chosen track
  if (!snd.c) return hint('Sound is off', 2);
  let id = heard();
  if (id === 'tunnel') return skipTunnel(d);
  if (id !== 'sump' && id !== 'station' && (!club || ride) && !race.active && mode !== 'wheel') {
    setStation(stationOf(activeTrack(id))); // stay with the genre that was playing
    id = 'station';
  }
  const moved = id === 'station' ? stepSong(d) : skipLineup(id, d), T = TRACKS[activeTrack(id)];
  hint(moved ? T.title + ' / ' + T.genre : 'No other song ready in this genre', 2.4);
}
// The tunnels share the sewer run's music. Skipping keeps to drum & bass or to techno and house.
function tunnelTrack() { return snd.c ? snd.channelMusic(channelTrack.value) : channelTrack.value; }
function skipTunnel(d) {
  const fast = k => TRACKS[k].bpm > 150, all = [...channelTrack.options].map(o => o.value).filter(k => fast(k) === fast(channelTrack.value) && (k === 'channel' || snd.live[k]));
  const next = all[(all.indexOf(channelTrack.value) + d + all.length) % all.length];
  if (!next || next === channelTrack.value) return hint('No other song ready in this genre', 2.4);
  channelTrack.value = next;
  channelTrack.onchange();
  restart(next);
  cueSewer();
  hint(TRACKS[next].title + ' / ' + TRACKS[next].genre, 2.4);
}
// Move on when a song ends. Synth loops have no end, so they get two slots.
function playStation() {
  const now = snd.c.currentTime, passed = now - songClock;
  songClock = now;
  if (passed < 1) songTime += passed;
  const m = snd.live[stationTrack()]?.media;
  if (m ? m.duration - m.currentTime < 1.5 : songTime > slot * 2) stepSong(1);
}
function selectSky(i, announce=true) { skyI=i; store.set('mergedSky', i); document.body.dataset.sky=i===1?'night':i===0?'blue':'day'; document.querySelectorAll('[data-sky-choice]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.skyChoice===i))); $('b-sky').title=SKY[i].n+' · T to cycle skies'; if(announce && mode!=='title') hint(SKY[i].n,2); }
function nextSky() { skyBefore = null; selectSky((skyI+1)%4); }
document.querySelectorAll('[data-sky-choice]').forEach(b=>b.onclick=()=>{selectSky(+b.dataset.skyChoice); if(mode==='play') canvas.focus();}); selectSky(skyI,false); function nextPic() { pic = (pic + 1) % PICS.length; scale = 1; frames = slow = fast = 0; store.set('quality', pic); size(); hint('Picture: ' + PICS[pic].name, 2); }
function sheet(id) { closeSheets(); document.exitPointerLock?.(); $(id).hidden = false; $(id).querySelector('[data-close]').focus(); if (id === 'mapS') drawMap(); } function closeSheets() { document.querySelectorAll('.sheet').forEach(s => s.hidden = true); canvas.focus(); }
document.querySelectorAll('[data-close]').forEach(b => b.onclick = closeSheets); document.querySelectorAll('.sheet').forEach(s => s.addEventListener('pointerdown', e => e.target === s && closeSheets()));
$('b-map').onclick = $('mini').onclick = () => sheet('mapS'); $('b-menu').onclick = () => sheet('menuS'); $('b-sky').onclick = nextSky; $('b-pic').onclick = nextPic; $('prev').onclick = () => skip(-1); $('next').onclick = () => skip(1); $('b-wheel').onclick = () => { closeSheets(); setMode('wheel'); }; $('b-drift').onclick = () => { closeSheets(); startDrift(); };
$('vol').value = store.get('vol', 80); snd.vol = $('vol').value / 100; $('vol').oninput = e => { snd.setVol(e.target.value / 100); store.set('vol', +e.target.value); }; $('sens').value = sens * 100; $('sens').oninput = e => { sens = e.target.value / 100; store.set('sens', sens); }; $('inv').checked = inv; $('inv').onchange = e => { inv = e.target.checked; store.set('inv', inv); }; $('calm').checked = calm; $('calm').onchange = e => { calm = e.target.checked; store.set('calm', calm); };
$('disc').onchange = async e => { const f = e.target.files[0]; if (!f) return; $('discn').textContent = 'Reading ' + f.name; try { if (!snd.c) startSound(); const b = await snd.c.decodeAudioData(await f.arrayBuffer()); snd.addDisc(b, f.name.replace(/\.[^.]+$/, '')); if (playlist) restoreMusic(); stations.disc = { name: 'Your track', list: ['disc'] }; listStations(); setStation('disc'); $('discn').textContent = 'Now playing ' + f.name; } catch { $('discn').textContent = 'That file could not be read as audio. Try an MP3 or WAV.'; } };
const hold = (id, k, tap) => { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); keys[k] = true; tap?.(); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => keys[k] = false); }; hold('t-up', 'Space', () => act.Space()); hold('t-down', 'KeyC'); hold('t-run', 'ShiftLeft'); $('t-fly').onclick = act.KeyF; $('t-act').onclick = act.KeyE; $('t-view').onclick = act.KeyV;
{ const s = $('stick'), n = s.firstElementChild; let id = null; const mv = e => { if (e.pointerId !== id) return; const r = s.getBoundingClientRect(); let x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.x = x; stick.y = y; n.style.transform = `translate(${x * 40}px,${y * 40}px)`; }; s.addEventListener('pointerdown', e => { id = e.pointerId; s.setPointerCapture(id); mv(e); }); s.addEventListener('pointermove', mv); for (const k of ['pointerup', 'pointercancel']) s.addEventListener(k, () => { id = null; stick.x = stick.y = 0; n.style.transform = ''; }); }
if (touch) $('touch').hidden = false;
// The hidden club joins the map only once the player has walked in.
const venues = () => den && denFound ? [...CLUBS, den] : CLUBS;
function listPlaces() { $('places').innerHTML = [...venues().map((c, i) => `<button data-c="${i}"><i style="background:${c.trim}"></i><span><b>${c.name}</b><small>${c === den ? 'Dark techno and jungle, in the Warren' : TRACKS[c.id].genre}${c.roof ? ', on a roof' : ''}</small></span><small>${c === den ? 'Found' : TRACKS[c.id].bpm + ' BPM'}</small></button>`), ...PLACES.map((p, i) => `<button data-p="${i}"><i style="background:${p.c};box-shadow:0 0 0 1px #0b2230"></i><span><b>${p.n}</b><small>${p.d}</small></span></button>`)].join(''); }
listPlaces();
$('places').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.c) { const c = venues()[b.dataset.c]; go([c.spawn.x, c.spawn.y, c.spawn.z], c.rot * Math.PI / 2, c.name); } else { const p = PLACES[b.dataset.p]; go(p.p, p.y); } };
let mapImg; function baseMap() { const Z = 900, c = document.createElement('canvas'); c.width = c.height = Z; const x = c.getContext('2d'), k = Z / 820, T = v => (v + 410) * k; x.fillStyle = '#0a6f9c'; x.fillRect(0, 0, Z, Z); x.strokeStyle = 'rgba(255,255,255,.14)'; for (let i = 0; i < 18; i++) { x.beginPath(); x.arc(Z / 2, Z / 2, 410 + i * 14, 0, 7); x.stroke(); } x.fillStyle = '#29404d'; x.fillRect(T(-EDGE_X), T(-304), 2 * EDGE_X * k, 608 * k); x.fillStyle = '#c9a97e'; x.fillRect(T(PIER.x0), T(304), 56 * k, 68 * k); for (let i = -4; i <= 4; i++) for (let j = -3; j <= 3; j++) { x.fillStyle = (i === 2 && j === 2) || (i === -3 && j === -3) ? '#86b95c' : i === 0 && j === 0 ? '#f4fbfd' : i === -1 && j === -1 ? '#5aa8f0' : '#b9ced7'; x.beginPath(); x.roundRect(T(i * P - 32), T(j * P - 32), 64 * k, 64 * k, 8); x.fill(); } x.fillStyle = '#4a3a3c'; x.fillRect(T(-368), T(136), 148 * k, 148 * k); x.fillStyle = '#c98a7c'; for (const [a, b, w, d] of warren.layout) x.fillRect(T(a), T(b), w * k, d * k); x.strokeStyle = '#fff'; x.lineWidth = 6; x.beginPath(); for (const [a, b] of trackPlan) if (Math.abs(a) < 420) x.lineTo(T(a), T(b)); x.stroke(); x.strokeStyle = '#d98a3a'; x.setLineDash([14, 7]); x.beginPath(); for (const [a, b] of oldPlan) x.lineTo(T(a), T(b)); x.stroke(); x.setLineDash([]); for (const s of OLD_STOPS) if (!s.under) { x.fillStyle = '#ff9a3a'; x.fillRect(T(s.x) - 9, T(s.z) - 9, 18, 18); } for (const s of STOPS) { x.fillStyle = '#c9f02e'; x.fillRect(T(s.x) - 9, T(s.z) - 9, 18, 18); } x.fillStyle = '#17303e'; x.beginPath(); x.arc(T(0), T(0), 14, 0, 7); x.fill(); x.lineWidth = 5; x.strokeStyle = '#17303e'; x.beginPath(); x.arc(T(-168), T(344), 22, 0, 7); x.stroke();
  for (const [sx,sz] of shafts) {
    x.beginPath(); x.arc(T(sx),T(sz),8,0,Math.PI*2);
    x.fillStyle='#33ffeb'; x.fill(); x.lineWidth=3; x.strokeStyle='#051023'; x.stroke();
  }
  mapImg = c; return c; }
function drawMap() { const c = $('big'), x = c.getContext('2d'), k = 900 / 820, T = v => (v + 410) * k; if (below) {
    x.drawImage(basement.layout,0,0);
    x.textAlign='center'; x.font='bold 21px sans-serif'; x.fillStyle='#fff';
    x.fillText('B1   /   CYAN EXITS     +     PINK RAVE',450,90);
    x.fillText('Select a surface destination to leave',450,820);
    arrow(x,T(pl.p.x),T(pl.p.z),16);
    return;
  }
  x.drawImage(mapImg || baseMap(), 0, 0);
  x.font='bold 21px sans-serif'; x.fillStyle='#fff'; x.textAlign='center';
  x.fillText('CYAN DOTS / B1 STREET HATCHES',450,65);
  x.textAlign = 'center'; for (const q of venues()) { x.fillStyle = q.trim; x.strokeStyle = '#0b2230'; x.lineWidth = 4; x.beginPath(); x.arc(T(q.x), T(q.z), 19, 0, 7); x.fill(); x.stroke(); x.font = '700 21px Saira, sans-serif'; x.lineWidth = 6; x.strokeStyle = '#eef8fb'; x.lineJoin = 'round'; x.strokeText(q.name, T(q.x), T(q.z) + 44); x.fillStyle = '#0b2230'; x.fillText(q.name, T(q.x), T(q.z) + 44); } arrow(x, T(pl.p.x), T(pl.p.z), 20); }
const arrow = (x, a, b, s) => { x.save(); x.translate(a, b); x.rotate(-pl.yaw); x.fillStyle = '#ff6410'; x.strokeStyle = '#fff'; x.lineWidth = s * .2; x.beginPath(); x.moveTo(0, -s); x.lineTo(s * .7, s * .8); x.lineTo(0, s * .4); x.lineTo(-s * .7, s * .8); x.closePath(); x.fill(); x.stroke(); x.restore(); };
$('big').onclick = e => { if (below) return; const r = $('big').getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 820 - 410, z = (e.clientY - r.top) / r.height * 820 - 410;
  const shaft = shafts.find(([a,b]) => Math.hypot(a-x,b-z)<12);
  if (shaft) return go([shaft[0],.15,shaft[1]],Math.atan2(shaft[0],shaft[1]));
  const c = venues().find(c => Math.hypot(c.x - x, c.z - z) < (c.span || 30)); if (c) return go([c.spawn.x, c.spawn.y, c.spawn.z], c.rot * Math.PI / 2); let y = city.world.floor(x, z, 900) + .05; go([x, y, z], pl.yaw); };
let uiT = 0; const eqx = $('eq').getContext('2d'), mx = $('mini').querySelector('canvas').getContext('2d'); let npLast = '';
function ui(dt) { if (hintT > 0 && (hintT -= dt) <= 0) $('hint').classList.add('off'); if ((uiT += dt) < .05) return; uiT = 0; if (playlist) {
    if (npLast !== playlist) {
      npLast = playlist;
      $('np').textContent = playlist + ' playlist';
      $('ng').textContent = 'External player / R to restore radio';
    }
  } else {
    const source = heard();
    const now = activeTrack(source), T = TRACKS[now];
    const status = now + source + !!snd.live[now];
    if (status !== npLast) {
      npLast = status;
      $('np').textContent = T.artist ? T.title + ' / ' + T.artist : T.title;
      $('ng').textContent = !soundOK ? 'Sound is off' : !snd.live[now] ? 'Pressing the record' :
        now === 'disc' ? T.genre : T.genre + ', ' + T.bpm + ' BPM';
    }
  }
  eqx.clearRect(0, 0, 360, 20); for (let i = 0; i < 40; i++) { const v = snd.bins[1 + (i ** 1.32 / 2.6 | 0)] / 255, h = Math.round(v * 6) * 3; eqx.fillStyle = i < 30 ? '#6fe4ff' : '#ff8a3a'; for (let y = 0; y < h; y += 3) eqx.fillRect(4 + i * 8.9, 18 - y - 2, 7, 2); }
  const k = 900 / 820; if (!mapImg) baseMap(); mx.fillStyle = '#0a6f9c'; mx.fillRect(0, 0, 272, 272); mx.save(); mx.translate(136, 136); mx.rotate(pl.yaw); mx.scale(1.15, 1.15); mx.translate(-(pl.p.x + 410) * k, -(pl.p.z + 410) * k); mx.drawImage(below ? basement.layout : mapImg, 0, 0); if (!below) for (const c of venues()) { mx.fillStyle = c.trim; mx.strokeStyle = '#0b2230'; mx.lineWidth = 3; mx.beginPath(); mx.arc((c.x + 410) * k, (c.z + 410) * k, 13, 0, 7); mx.fill(); mx.stroke(); } mx.restore(); mx.save(); mx.translate(136, 136); mx.fillStyle = '#ff6410'; mx.strokeStyle = '#fff'; mx.lineWidth = 3; mx.beginPath(); mx.moveTo(0, -16); mx.lineTo(11, 12); mx.lineTo(0, 6); mx.lineTo(-11, 12); mx.closePath(); mx.fill(); mx.stroke(); mx.restore();
  const x = pl.p.x, z = pl.p.z, ax = Math.round(x / P), az = Math.round(z / P); let nm = club ? club.name : below ? 'B1 / Storm drains' : onBridge(pl.p) ? (x > 0 ? 'East bridge' : 'West bridge') : Math.abs(x) > EDGE_X || Math.abs(z) > 304 ? (z > 290 && x > PIER.x0 && x < PIER.x1 ? 'The pier' : 'Open water') : ax === 0 && az === 0 ? 'Halo Plaza' : ax === -1 && az === -1 ? 'Glass Garden' : ax === 2 && az === 2 ? 'Mirrorball Park' : inWarren(pl.p, 3) ? 'The Warren' : ax === -3 && az === -3 ? 'Blue Hour Park' : z > 180 ? 'Southbank' : z < -180 ? 'North Quay' : x > 180 ? 'East Dock' : x < -180 ? 'West Yards' : 'Midtown'; const sub = ride ? TRACKS[activeTrack(heard())].genre : club ? (below || club === den ? TRACKS[activeTrack(club.id)].genre : TRACKS[club.id].genre) : below ? 'Cyan exits / Pink rave' : pl.p.y > 6 ? `${Math.round(pl.p.y)} m up` : SKY[skyI].n; $('place').firstChild.textContent = nm; $('place').lastChild.textContent = sub; }

/* ---------- sound placement ---------- */
let loud = null; const mix = {}, rel = v3();
let raceStart = 0, wheelStart = 0;
function lineupTime(id) {
  return Math.max(0, (snd.c?.currentTime || 0) - (id === 'race' ? raceStart : id === 'wheel' ? wheelStart : 0) + (shift[id] || 0));
}
function schedule(id) {
  if (id === 'station' || id === 'tunnel') { const song = id === 'tunnel' ? tunnelTrack() : stationTrack(); return { current: song, next: song, blend: 0 }; }
  return rotation(id, skyI === 1, lineupTime(id), snd.live);
}
function activeTrack(id) {
  const {current,next,blend} = schedule(id);
  return blend >= .5 ? next : current;
}
for (const [id, programs] of Object.entries(sets)) {
  const row = document.createElement('p');
  const name = CLUBS.find(c => c.id === id)?.name || (id === 'den' ? 'Somewhere in the Warren' : id === 'race' ? 'Skyline' : id === 'sump' ? 'SUMP / B1' : id === 'wheel' ? 'Ferris wheel' : 'City radio');
  const titles = list => list.map(k => TRACKS[k].title).join(' / ');
  row.textContent = name + ' / Day: ' + titles(programs[0]) + ' / Night: ' + titles(programs[1]);
  $('radioCredits').append(row);
}
for (const { name, list } of Object.values(stations)) {
  const row = document.createElement('p');
  row.textContent = name + ' station: ' + list.map(k => TRACKS[k].title).join(' / ');
  $('radioCredits').append(row);
}
// The metro is heard down the tunnels well before it is seen.
let metroStopped = true;
const rust = {};
function oldSound() { // the Rust Line clatters above and below. Returns how loud it is here
  if (ride && mode === 'play') return 0;
  const ear = mode === 'play' ? pl.p : cam.position; oldNear(now2002, inTunnels(), ear.x, inTunnels() ? ear.y - B1 : ear.y, ear.z, rust);
  return rust.train < 0 ? 0 : .5 / (1 + (Math.max(0, rust.d - 5) / 20) ** 2);
}
function metroSound() {
  const near = oldSound(), loudOld = () => { const v = oldSpeed(now2002, rust.train); snd.rail(near, v / 20, v > 1 && v < 12, clamp((rust.dx * Math.cos(pl.yaw) - rust.dz * Math.sin(pl.yaw)) / 30, -.8, .8)); };
  if (ride?.old && mode === 'play') return snd.rail(.2, oldSpeed(now2002, ride.train) / 20);
  if (!inTunnels()) return near > .01 ? loudOld() : snd.rail(0);
  metro(now2002, tube);
  if (ride && mode === 'play') snd.rail(.1, tube.speed / 18);
  else {
    const ear = mode === 'play' ? pl.p : cam.position, dx = tube.x - 8 - ear.x, off = Math.hypot(Math.max(0, Math.abs(dx) - 31), ear.z - METRO.z);
    tube.near = tube.on ? 1 / (1 + (off / 26) ** 2) : 0;
    if (near > tube.near * .62) loudOld(); else snd.rail(tube.near * .62, tube.speed / 18, tube.x < METRO.stop && tube.speed < 14, clamp((dx * Math.cos(pl.yaw) - (METRO.z - ear.z) * Math.sin(pl.yaw)) / 40, -.8, .8));
  }
  if (tube.stopped && !metroStopped && (ride || tube.near > .25)) snd.chime();
  metroStopped = tube.stopped;
}
function hear() { if (!snd.c) return;
  if (mode === 'wheel') {
    snd.update(playlist ? {} : radioMix({wheel:[.68,18000,0]},schedule));
    snd.windG.gain.setTargetAtTime(.035,snd.c.currentTime,.3);
    return;
  }
  if ((!club || ride) && (!inTunnels() || ride) && !race.active && !playlist && station !== 'auto') playStation();
  metroSound();
  if (inTunnels() && !(ride && mode === 'play')) {
    const ear = mode === 'play' ? pl.p : cam.position;
    // Sewer music out in the tunnels. SUMP bleeds in, muffled at first, over the last 28 metres.
    const proximity = club ? 1 : clamp(1-(Math.max(Math.abs(ear.x),Math.abs(ear.z))-17)/28,0,1), a = proximity*Math.PI/2;
    loud = proximity > .5 ? 'sump' : 'tunnel';
    snd.update(playlist ? {} : radioMix({
      tunnel:[.8*Math.cos(a),700+17300*(1-proximity)**2,0],
      sump:[.96*Math.sin(a),250+16750*proximity**3,0]
    },schedule));
    snd.windG.gain.setTargetAtTime(.05*(1-proximity),snd.c.currentTime,.25);
    return;
  } let best = 0, near = 0; loud = null; for (const k in mix) delete mix[k]; const cp = mode === 'play' ? pl.p : cam.position; for (const c of den ? [...CLUBS, den] : CLUBS) { rel.copy(c.door).sub(cp); const d = rel.length(), ins = c === club; let g, lp, pn = 0; if (ins) { g = 1; lp = 16000; } else if (c === den) { // only the bass gets through the walls until the door is close
      g = Math.pow(clamp(1 - d / 78, 0, 1), 1.6) * .95; lp = 95 + 1500 * Math.pow(clamp(1 - d / 13, 0, 1), 1.4); rel.copy(c.door).sub(cam.position).normalize(); pn = clamp(rel.x * Math.cos(pl.yaw) - rel.z * Math.sin(pl.yaw), -.8, .8); } else { g = Math.pow(clamp(1 - d / (c.roof ? 70 : 85), 0, 1), 1.7) * .9; const nd = c.inv ? rel.copy(cp).applyMatrix4(c.inv) : rel, front = c.roof ? .4 : clamp((nd.z - 18) / 14, 0, 1) * clamp(1 - Math.abs(nd.x) / 26, 0, 1); lp = 150 + 2600 * front * Math.pow(clamp(1 - d / 38, 0, 1), 1.5); rel.copy(c.door).sub(cam.position).normalize(); pn = clamp(rel.x * Math.cos(pl.yaw) - rel.z * Math.sin(pl.yaw), -.7, .7); } mix[c.id] = [g, lp, pn]; if (ins || g > best) { best = ins ? 2 : g; if (g > .32) loud = c.id; } if (!ins) near = Math.max(near, g); }
  // Keep the outdoor selection intact while the room takes over the mixer.
  if (club || station !== 'auto') {
    for (const id in mix) delete mix[id];
    if (club) mix[ride ? heard() : club.id] = ride?.old ? [.72, 5200, 0] : [1, 16000, 0]; // a boombox, not a sound system
    else mix.station = [.9, 16000, 0];
  } else {
    mix.city = [.62 * (1 - clamp(near * 1.25, 0, .92)), 16000, 0];
  }
  if (race.active && snd.live[activeTrack('race')]) {
    for (const id in mix) delete mix[id];
    mix.race = [.84, 19000, 0];
  }
  if (playlist) for (const id in mix) delete mix[id];
  snd.update(radioMix(mix, schedule)); const sp = pl.v.length(); snd.windG.gain.setTargetAtTime(ride ? .035 : club ? 0 : .02 + Math.min(.2, (pl.fly ? sp / 60 : 0) * .22 + pl.p.y * .0002), snd.c.currentTime, .3); snd.windF.frequency.setTargetAtTime(300 + sp * 22, snd.c.currentTime, .3); }
function startSound() { soundOK = true; npLast = ''; snd.start(() => { npLast = ''; }); }
document.addEventListener('visibilitychange', () => { if (snd.c) document.hidden ? snd.c.suspend() : snd.c.resume(); });

/* ---------- movement ---------- */
const fwd = v3(), rgt = v3(), want = v3(), tgt = v3(), off = v3(), tmp = v3();
const pad = createPad({
  onChange(on, name) {
    $('padStatus').textContent = on ? name + ' connected.' : 'No controller found. Connect one, then press any button on it.';
    if (mode === 'title') $('padTitle').textContent = on ? `${name} connected. Press ${pad.face(0)} to enter.` : '';
    else hint(on ? `${name} connected. ${pad.face(4)} opens the menu and controls.` : `${name} disconnected.`, 5);
    if (!on && mode === 'play' && race.active && !openSheet()) sheet('menuS'); // pauses the race
  },
  onUse(on) { document.body.classList.toggle('padnav', on); }
});
for (const type of ['pointerdown', 'keydown']) addEventListener(type, e => { if (e.isTrusted) pad.release(); }, true);
const openSheet = () => document.querySelector('.sheet:not([hidden])');
const say3 = (tap, key, button) => touch && !pad.using ? tap : pad.using ? button : key;
const padPlay = { 0: 'Space', 1: 'KeyV', 2: 'KeyE', 3: 'KeyF', 5: 'KeyR', 8: 'KeyM', 9: 'KeyH', 10: 'KeyX', 11: 'KeyZ', 12: 'KeyT', 13: 'KeyP', 14: 'BracketLeft', 15: 'BracketRight' };
const padIdle = { 3: 'KeyV', 5: 'KeyR', 12: 'KeyT', 14: 'BracketLeft', 15: 'BracketRight' };
// Runs every frame in every mode, so a controller also works on the title screen and in menus.
function padInput(now) {
  pad.poll();
  if (!pad.connected) return;
  const hit = i => pad.pressed.has(i), sheetOpen = openSheet();
  if (mode === 'title') {
    if ((hit(0) || hit(9)) && !$('enter').disabled) {
      $('enter').click();
      setTimeout(() => { if (snd.c?.state === 'suspended') hint('Your browser is holding the sound back. Click or press any key once to hear it.', 10); }, 900);
    }
  } else if (sheetOpen) {
    if (hit(1) || hit(8) || hit(9)) closeSheets();
    else padMenu(sheetOpen, now, hit(0));
  } else if (mode === 'channel') {
    if (hit(3)) channel.reset();
    else if (hit(2)) setEndless(!endless);
    else if (hit(1) || hit(9)) setMode('play');
  } else if (isIdle(mode)) {
    if (hit(0) || hit(1) || hit(9)) setMode('play');
    else for (const i of pad.pressed) if (padIdle[i] && (i !== 3 || mode === 'drift')) act[padIdle[i]]();
  } else for (const i of pad.pressed) if (padPlay[i]) { act[padPlay[i]](); if (openSheet() || mode !== 'play') break; }
}
function padMenu(box, now, click) {
  const items = [...box.querySelectorAll('button,summary,select,input:not([type=text]):not([type=file])')].filter(e => !e.disabled && e.getClientRects().length);
  const at = items.indexOf(document.activeElement), el = items[at];
  const [x, y] = pad.step(now);
  if (x && el?.matches('select,input[type=range]')) {
    if (el.tagName === 'SELECT') el.selectedIndex = clamp(el.selectedIndex + x, 0, el.options.length - 1);
    else for (let i = 0; i < 5; i++) x > 0 ? el.stepUp() : el.stepDown();
    for (const type of ['input', 'change']) el.dispatchEvent(new Event(type, { bubbles: true }));
  } else if (x || y) {
    const next = items[at < 0 ? 0 : (at + (y || x) + items.length) % items.length];
    next?.focus(); next?.scrollIntoView({ block: 'nearest' });
  } else if (click) el?.click();
}
// Fills in a dance pose on the beat. In the air the legs kick free and every fourth phrase ends in a spin.
function dancePose(q, air) {
  const id = heard(), b = snd.beat(activeTrack(id)) * (TRACKS[activeTrack(id)].bpm >= 150 ? .5 : 1), s1 = Math.sin(Math.PI * b), pu = Math.abs(Math.cos(Math.PI * b)) ** 3, up = Math.floor(b / 8) % 3; if (up === 2) { q[0] = -2.6 + s1 * .3; q[3] = -2.6 - s1 * .3; q[1] = .3; q[4] = -.3; q[2] = q[5] = -.4 - pu * .4; } else { q[0] = -.55 + s1 * .7; q[3] = -.55 - s1 * .7; q[1] = .3; q[4] = -.3; q[2] = q[5] = -1.5; } q[6] = -.12 - pu * .16 + s1 * (up ? .4 : .16); q[8] = -.12 - pu * .16 - s1 * (up ? .4 : .16); q[7] = .2 + pu * .4 + Math.max(0, s1) * .5 * up; q[9] = .2 + pu * .4 + Math.max(0, -s1) * .5 * up; q[10] = -pu * .07; q[11] = .06;
  if (!air) return 0;
  const kick = up === 1 ? .95 : .55, float = Math.sin(t * 1.6) * .08;
  q[6] = -.3 + s1 * kick + float; q[8] = -.3 - s1 * kick - float;
  q[7] = .35 + pu * .5 + Math.max(0, -s1) * .7; q[9] = .35 + pu * .5 + Math.max(0, s1) * .7;
  q[1] += .35; q[4] -= .35; q[10] = -pu * .16; q[11] = .06 + s1 * .06;
  const turn = (b % 32 - 28) / 4;
  return calm || turn < 0 ? 0 : THREE.MathUtils.smootherstep(turn, 0, 1) * Math.PI * 2;
}
// Between the walls of the Warren there is no room for full speed.
const tight = p => !below && !ride && p.y < 42 && inWarren(p);
function move(dt) {
  const open = !!document.querySelector('.sheet:not([hidden])'), g = open || !pad.connected ? null : { x: pad.x, y: pad.y, up: pad.down(0), dn: pad.down(4) || pad.down(6), run: pad.down(7) }, K = c => !open && keys[c];
  if (g) turn(pad.lookX * 1020 * dt, pad.lookY * 780 * dt);
  let ix = (K('KeyD') || K('ArrowRight') ? 1 : 0) - (K('KeyA') || K('ArrowLeft') ? 1 : 0) + stick.x + (g?.x || 0), iz = (K('KeyS') || K('ArrowDown') ? 1 : 0) - (K('KeyW') || K('ArrowUp') ? 1 : 0) + stick.y + (g?.y || 0); const l = Math.hypot(ix, iz); if (l > 1) { ix /= l; iz /= l; } const run = K('ShiftLeft') || K('ShiftRight') || g?.run, moving = l > .1; if (moving && !pl.fly) danceOn = false; if (sitting && (moving || K('Space') || K('KeyC') || g?.up || g?.dn)) stand();
  const sy = Math.sin(pl.yaw), cy = Math.cos(pl.yaw); rgt.set(cy, 0, -sy); const p = pl.p, v = pl.v;
  if (pl.fly) { const cp = Math.cos(pl.pitch); fwd.set(-sy * cp, Math.sin(pl.pitch), -cy * cp); const s = tight(p) ? (run ? 23 : 10) : run ? 62 : club ? 7 : 21; want.set(0, 0, 0).addScaledVector(fwd, -iz * s).addScaledVector(rgt, ix * s * .7); if (K('Space') || g?.up) want.y += s * .55; if (K('KeyC') || K('ControlLeft') || g?.dn) want.y -= s * .55; v.lerp(want, 1 - Math.exp(-dt * (moving ? 2.3 : 1.5))); }
  else { fwd.set(-sy, 0, -cy); const s = run ? 11 : 4.6, vy = v.y; want.set(0, 0, 0).addScaledVector(fwd, -iz * s).addScaledVector(rgt, ix * s); v.lerp(want, 1 - Math.exp(-dt * (pl.ground ? 12 : 3))); v.y = vy - 15 * dt; if (v.y < -34) v.y = -34; }
  const n = Math.ceil(v.length() * dt / .3) || 1, h = dt / n; const w0 = W.base(p.x, p.z);
  for (let i = 0; i < n; i++) { const fl0 = W.floor(p.x, p.z, p.y); p.addScaledVector(v, h); W.push(p, .36, 1.75); const fl = W.floor(p.x, p.z, p.y + .05), ce = W.ceil(p.x, p.z, p.y + .9); if (p.y + 1.85 > ce) { p.y = Math.min(p.y, Math.max(fl, ce - 1.85)); if (v.y > 0) v.y = 0; } if (p.y <= fl) { p.y = fl; if (v.y < -9) bump = Math.min(.5, -v.y * .02); v.y = Math.max(0, v.y); if (!pl.fly) pl.ground = true; else if (K('KeyC') && !race.active && (below || fl > -1)) { setFly(false); pl.ground = true; } } else if (!pl.fly) { if (pl.ground && v.y <= 0 && p.y - fl < .5) p.y = Math.max(fl, p.y - 5 * h); else pl.ground = p.y - fl < .02; } }
  if (!below && !pl.fly && p.y < -.6) { setFly(true); p.y = -1.1; } if (!below) edge(p); else if (!ride) tunnelLoop(p); if (p.y > 330) { p.y = 330; v.y = Math.min(0, v.y); }
  // pose
  const hs = Math.hypot(v.x, v.z), sp = v.length(); let dF = pl.face; if (hs > .6) dF = Math.atan2(v.x, v.z); else if (danceOn && club?.djSpot) dF = Math.atan2(club.djSpot.x - p.x, club.djSpot.z - p.z); let da = ((dF - pl.face + Math.PI) % 6.28318 + 6.28318) % 6.28318 - Math.PI; pl.face += da * Math.min(1, dt * 9); pl.walk += hs * dt * (hs > 7 ? 1.75 : 2.9); const q = poseT; let spin = 0; q.fill(0); q[1] = .12; q[4] = -.12; const wv = pl.walk;
  if (sitting) { q[0] = q[3] = dangle ? -.35 : .55; q[1] = .28; q[4] = -.28; q[2] = q[5] = dangle ? -.35 : -.05; const swing = dangle ? Math.sin(t * 1.4) * .12 : 0; q[6] = q[8] = dangle ? -1.5 : -2; q[7] = (dangle ? 1.45 : 1.3) + swing; q[9] = (dangle ? 1.45 : 1.45) - swing; q[10] = pl.fly ? -.3 : -.74; q[11] = dangle ? .02 : -.14; }
  else if (pl.fly && danceOn) spin = dancePose(q, true);
  else if (pl.fly) { const k = clamp(sp / 24, 0, 1), fl = Math.sin(t * 1.6) * .1; q[0] = lerp(-.25 + fl, .32, k); q[1] = lerp(.7, .26, k) + fl; q[2] = -.2; q[3] = lerp(-.25 - fl, sp > 40 ? -2.95 : .32, k); q[4] = lerp(-.7, -.26, k) - fl; q[5] = -.2; q[6] = lerp(-.35 + fl, .06, k); q[7] = lerp(.7, .12, k); q[8] = lerp(-.05 - fl, .1, k); q[9] = lerp(.35, .3, k); }
  else if (!pl.ground) { q[0] = -.8; q[1] = .7; q[3] = -.8; q[4] = -.7; q[2] = q[5] = -.5; q[6] = -.6; q[7] = 1; q[8] = .15; q[9] = .5; }
  else if (hs > .5) { const a = hs > 7 ? .95 : .58, s = Math.sin(wv), c = Math.cos(wv); /* positive hip angles swing back; each knee bends as its leg comes forward */ q[6] = -s * a; q[8] = s * a; q[7] = Math.max(0, c) * a * 1.5 + .05; q[9] = Math.max(0, -c) * a * 1.5 + .05; q[0] = s * a * .9; q[3] = -s * a * .9; q[2] = q[5] = hs > 7 ? -1.5 : -.35; q[10] = Math.abs(c) * .05 - .03; q[11] = hs > 7 ? .22 : .05; }
  else if (danceOn) dancePose(q, false);
  else { q[0] = Math.sin(t * 1.3) * .04 - .05; q[3] = -q[0] - .1; q[2] = q[5] = -.2; q[7] = q[9] = .04; }
  if (bump > 0) { q[10] -= bump; q[6] -= bump * 1.6; q[8] -= bump * 1.6; q[7] += bump * 3; q[9] += bump * 3; bump = Math.max(0, bump - dt * 1.6); } const kk = 1 - Math.exp(-dt * (danceOn || pl.ground ? 22 : 8)); for (let i = 0; i < 12; i++) pose[i] += (q[i] - pose[i]) * kk;
  const tl = pl.fly ? clamp(hs / 24, 0, 1) * 1.25 - clamp(v.y / 40, -1, 1) * .9 * clamp(hs / 10, 0, 1) : 0; pl.tilt += (tl * (danceOn ? .3 : 1) - pl.tilt) * Math.min(1, dt * 4); pl.roll += ((pl.fly ? clamp(-da * 1.6, -.8, .8) : 0) - pl.roll) * Math.min(1, dt * 4);
  hero.position.copy(p); if (pl.fly) hero.position.y += Math.sin(t * 1.7) * .06; heroMesh.position.y = -.95; hero.position.y += .95; hero.rotation.set(0, 0, 0); hero.rotation.order = 'YXZ'; hero.rotation.y = pl.face + spin; hero.rotation.x = pl.tilt; hero.rotation.z = pl.roll;
  // light trails from the float pack
  hero.updateMatrixWorld(); const pa = trail.m.geometry.attributes.position, tk = trail.m.material.uniforms.k; tk.value = lerp(tk.value, pl.fly ? clamp((sp - 5) / 30, 0, 1) * .9 : 0, Math.min(1, dt * 3)); for (let s = 0; s < 2; s++) { tmp.set(s ? .1 : -.1, .05, -.2).applyMatrix4(hero.matrixWorld); const a = trail.pts[s]; if (!a.length || a[0].distanceTo(tmp) > .5) { a.unshift(tmp.clone()); if (a.length > trailN) a.pop(); } for (let i = 0; i < trailN; i++) { const q2 = i ? a[Math.min(i, a.length - 1)] : tmp, w = .055 * (1 - i / trailN), b = (i * 2 + s * trailN * 2); pa.setXYZ(b, q2.x, q2.y + w, q2.z); pa.setXYZ(b + 1, q2.x, q2.y - w, q2.z); } } pa.needsUpdate = true; trail.m.visible = tk.value > .01;
}
// The world loops: the far gate of one bridge leads to the other, and flying off any edge brings you in from the opposite one.
const onBridge = p => BRIDGES.find(b => b.side * p.x > 390 && Math.abs(p.z - b.z) < 9 && p.y > 9 && p.y < 19);
function edge(p) {
  const r = Math.hypot(p.x, p.z), limit = race.active ? 760 : 900, bridge = onBridge(p);
  if ((bridge ? bridge.side * p.x > GATE : r > 760) && !race.active && !fadeFn) {
    flash(() => {
      const from = onBridge(p);
      if (from) {
        const to = BRIDGES.find(b => b !== from);
        p.x = to.side * (GATE - 12); p.z += to.z - from.z;
      } else { const k = -752 / Math.hypot(p.x, p.z); p.x *= k; p.z *= k; }
      snapCam();
      tip('loop', from ? 'Through the gate and onto the other bridge.' : 'Over the edge and back in from the other side.', 4);
    });
  }
  if (r > limit) { p.x *= limit / r; p.z *= limit / r; }
}
// The lime metro tunnel loops too: the gate at each end opens onto the other one.
const atGate = p => Math.abs(p.x) > 296.6 && Math.abs(p.z - METRO.z) < 4.6;
function tunnelLoop(p) {
  if (!atGate(p) || fadeFn) return;
  flash(() => {
    if (!below || ride || !atGate(p)) return;
    p.x = -Math.sign(p.x) * 292;
    snapCam();
    tip('tunnelLoop', 'Through the gate and in at the other end of the tunnel.', 4);
  });
}
function camera(dt) {
  const p = pl.p, sp = pl.v.length(), cp = Math.cos(pl.pitch), hx = -Math.sin(pl.yaw) * cp, hy = Math.sin(pl.pitch), hz = -Math.cos(pl.yaw) * cp; const fov = 62 + (pl.fly ? clamp(sp / 62, 0, 1) * (calm ? 6 : 22) : 0) + (cam.aspect < .8 ? 10 : 0); if (Math.abs(cam.fov - fov) > .05) { cam.fov += (fov - cam.fov) * Math.min(1, dt * 4); cam.updateProjectionMatrix(); }
  camera.h = lerp(camera.h ?? 1.6, sitting ? (pl.fly ? 1.25 : .95) : pl.fly ? 1.25 : 1.6, sitting || camera.low ? Math.min(1, dt * 5) : 1); camera.low = sitting || (camera.low && Math.abs(camera.h - (pl.fly ? 1.25 : 1.6)) > .02); tgt.set(p.x, p.y + camera.h, p.z); heroVis = !first; if (first) { cam.position.copy(tgt); if (danceOn) cam.position.y += pose[10]; } else { const D = Math.min(cd, (club && !club.roof) || tight(p) ? 4.2 : 99) + (pl.fly ? clamp(sp / 62, 0, 1) * 3.5 : 0); off.set(-hx, -hy + .1, -hz).normalize(); const sx = Math.cos(pl.yaw) * .5, sz = -Math.sin(pl.yaw) * .5; let d = .5; for (; d < D; d += .18) { const x = tgt.x + off.x * d + sx * d / D, y = tgt.y + off.y * d, z = tgt.z + off.z * d + sz * d / D; if (W.solid(x, y, z) || y < W.base(x, z) + .22) break; } d = Math.max(.6, d - .25); camera.d = camSnap || d < camera.d ? d : lerp(camera.d, d, Math.min(1, dt * 4)); d = camera.d; tmp.set(tgt.x + off.x * d + sx * d / D, tgt.y + off.y * d, tgt.z + off.z * d + sz * d / D); if (camSnap) camP.copy(tmp); else camP.lerp(tmp, 1 - Math.exp(-dt * 26)); cam.position.copy(camP); if (d < 1.1) heroVis = false; } camSnap = false;
  tmp.set(cam.position.x + hx, cam.position.y + hy, cam.position.z + hz); cam.up.set(0, 1, 0); cam.lookAt(tmp); if (!calm) cam.rotateZ(-pl.roll * .16);
}
camera.d = 4; let driftT = .055; const path = [[-42, 34, 140, 0, 60, 0], [-42, 10, 62, -4, 20, -10], [-14, 7, 42, 4, 24, -10], [38, 8, 34, 10, 30, -60], [42, 9, -30, 0, 20, -150], [38, 24, -108, 0, 16, -168], [-20, 27, -126, -10, 16, -168], [-42, 22, -112, -70, 10, -84], [-42, 9, -50, -84, 12, -84], [-42, 8, 26, -66, 8, 84], [-42, 30, 100, -90, 40, 84], [-42, 112, 190, -168, 60, 344], [-110, 130, 262, -100, 50, 200], [0, 150, 275, 0, 70, 0], [-30, 100, 210, 0, 70, 0]];
const cPos = new THREE.CatmullRomCurve3(path.map(a => v3(a[0], a[1], a[2])), true, 'centripetal'), cLook = new THREE.CatmullRomCurve3(path.map(a => v3(a[3], a[4], a[5])), true, 'centripetal');
// Drift camera: hands-free tours of the city, the B1 tunnels and the sewer.
const DRIFTS = { city: ['city'], day: ['city', 3], night: ['city', 1], underground: ['underground'], sewer: ['sewer'] };
let driftId = store.get('drift', 'city'), skyBefore = null;
if (!DRIFTS[driftId]) driftId = 'city';
$('driftView').value = driftId;
$('driftView').onchange = e => { driftId = e.target.value; store.set('drift', driftId); };
function drifting(place) { return mode === 'drift' && DRIFTS[driftId][0] === place; }
function restoreSky() { if (skyBefore !== null) selectSky(skyBefore, false); skyBefore = null; }
function startDrift(id = driftId) {
  if (fadeFn) return;
  restoreSky();
  driftId = id;
  $('driftView').value = id;
  store.set('drift', id);
  const [place, sky] = DRIFTS[id];
  if (place === 'underground') openBasement();
  if (place === 'sewer') { channel ??= createChannel(store); channel.reset(); }
  if (mode !== 'drift') setMode('drift');
  if (sky !== undefined && sky !== skyI) {
    const mine = skyI;
    selectSky(sky, false);
    store.set('mergedSky', mine); // only borrowed for the tour
    skyBefore = mine;
  }
}
function nextDrift() { const ids = Object.keys(DRIFTS); startDrift(ids[(ids.indexOf(driftId) + 1) % ids.length]); }
// A loop through the tunnels that passes the dance floor once. Corner points sit 7 m either side of each turn.
const tunnelStops = [[42,42],[4,42],[4,4],[-42,4],[-42,-42],[-126,-42],[-126,-126],[-42,-126],[42,-126],[126,-126],[126,-42],[126,42]];
const tunnelPath = new THREE.CatmullRomCurve3(tunnelStops.flatMap(([x, z], i) => {
  const n = tunnelStops.length;
  return [tunnelStops[(i + n - 1) % n], tunnelStops[(i + 1) % n]].map(([a, b]) => {
    const d = Math.hypot(a - x, b - z);
    return v3(x + (a - x) / d * 7, B1 + (z === 42 ? 2.5 : 4.2), // duck under the metro
      z + (b - z) / d * 7);
  });
}), true, 'centripetal');
tunnelPath.arcLengthDivisions = 600;
const tunnelLength = tunnelPath.getLength(), stage = v3(0, B1 + 2.6, -12);
let tunnelT = .93;
function driftTunnels(dt) {
  tunnelT = (tunnelT + dt * 6 / tunnelLength) % 1;
  tunnelPath.getPointAt(tunnelT, cam.position);
  tunnelPath.getPointAt((tunnelT + 9 / tunnelLength) % 1, tmp);
  const d = Math.hypot(cam.position.x, cam.position.z);
  tmp.lerp(stage, THREE.MathUtils.smoothstep(34 - d, 0, 18)); // turn towards the DJ in SUMP
  if (cam.fov !== 70) { cam.fov = 70; cam.updateProjectionMatrix(); }
  cam.up.set(0, 1, 0);
  cam.lookAt(tmp);
  heroVis = false;
}
function drift(dt) { driftT = (driftT + dt / 150) % 1; cPos.getPoint(driftT, cam.position); cLook.getPoint(driftT, tmp); if (Math.abs(cam.fov - 58) > .01) { cam.fov = 58; cam.updateProjectionMatrix(); } cam.up.set(0, 1, 0); cam.lookAt(tmp); heroVis = false; for (let i = 0; i < 20 && city.world.solid(cam.position.x, cam.position.y, cam.position.z); i++) cam.position.y += 2; pl.yaw = Math.atan2(cam.position.x - tmp.x, cam.position.z - tmp.z); }
const channelTrack = $('channelTrack');
channelTrack.value = store.get('channelTrack','liquid');
if (!channelTrack.value) channelTrack.value = 'liquid';
channelTrack.onchange = () => store.set('channelTrack',channelTrack.value);
function cueSewer() { // By Your Side opens quietly, so start where the drums come in
  if (!playlist && channelTrack.value === 'liquid' && snd.live.liquid) snd.live.liquid.media.currentTime = TRACKS.liquid.cue;
}
function startChannel() {
  if (mode !== 'play' || fadeFn) return;
  closeSheets();
  document.exitPointerLock?.();
  drag = null;
  channel ??= createChannel(store);
  channel.reset(endless);
  cueSewer();
  setMode('channel');
}
$('channelStart').onclick = startChannel;
// Endless or the 20-barrier run. Changing it during a run starts a fresh one.
function setEndless(on) {
  endless = on;
  store.set('channelEndless', on);
  $('endless').checked = on;
  $('channelEndless').textContent = on ? 'Endless: on' : 'Endless: off';
  $('channelEndless').setAttribute('aria-pressed', on);
  if (mode === 'channel') { channel.reset(on); canvas.focus(); }
  else if (mode === 'play') hint(on ? 'Sewer run: endless' : 'Sewer run: 20 barriers', 2);
}
$('endless').onchange = e => setEndless(e.target.checked);
$('channelEndless').onclick = () => setEndless(!endless);
setEndless(endless);
$('channelExit').onclick = () => setMode('play');
$('channelRetry').onclick = () => { channel.reset(); canvas.focus(); };
for (const button of document.querySelectorAll('[data-steer]')) {
  const key = button.dataset.steer;
  button.onpointerdown = e => {
    button.setPointerCapture(e.pointerId);
    keys[key] = true;
  };
  button.onlostpointercapture = () => keys[key] = false;
}
let cabin = 0;
function wheelView() {
  city.wheelRide.position(now2002, cabin, cam.position);
  cam.position.z -= 2.05; // Just outside the city-facing glass.
  cam.position.y += .35;
  if (cam.fov !== 65) { cam.fov = 65; cam.updateProjectionMatrix(); }
  cam.up.set(0, 1, 0);
  cam.lookAt(-55, 52, 60);
  heroVis = false;
}
function isIdle(m) { return m === 'drift' || m === 'wheel'; }
function setMode(m) {
  if (m !== 'play') { race.stop(); stand(); }
  const was = mode;
  if (was === 'drift' && m !== 'drift') restoreSky();
  $('channelHud').hidden = m !== 'channel';
  if (m === 'channel' || was === 'channel') {
    for (const k in keys) keys[k] = false;
    canvas.focus();
  }
  mode = m;
  $('hud').classList.toggle('on', m === 'play');
  $('hud').setAttribute('aria-hidden', m !== 'play');
  if (isIdle(m)) {
    document.exitPointerLock?.();
    drag = null;
    if (!isIdle(was)) pl.keep = pl.yaw;
    pl.v.set(0, 0, 0);
    if (m === 'wheel') {
      cabin = city.wheelRide.board(now2002);
      wheelStart = snd.c?.currentTime || 0;
      shift.wheel = 0;
    }
  } else if (m === 'play') {
    if (isIdle(was)) pl.yaw = pl.keep;
    camSnap = true;
  }
}

/* ---------- loop ---------- */
let last = 0, slow = 0, frames = 0, fast = 0, stop = false;
function step(dt) {
  if (launch) { launch = false; fadeFn = null; startChannel(); }
  if (mode === 'channel' || drifting('sewer')) {
    const steer = clamp(Number(!!(keys.KeyD || keys.ArrowRight || pad.down(15)))-Number(!!(keys.KeyA || keys.ArrowLeft || pad.down(14))) + pad.x, -1, 1);
    const lift = clamp(Number(!!(keys.KeyW || keys.ArrowUp || pad.down(12))) - Number(!!(keys.KeyS || keys.ArrowDown || pad.down(13))) - pad.y, -1, 1);
    if (mode === 'drift') channel.cruise(dt,calm);
    else channel.update(dt,steer,lift,keys.ShiftLeft || keys.ShiftRight || pad.down(0) || pad.down(7),keys.Space || pad.down(6),calm);
    uFin.fade.value = 1;
    if (snd.c) {
      const source = playlist ? null : snd.channelMusic(channelTrack.value);
      snd.update(source ? radioMix({[source]:[.82,18000,0]},schedule) : {});
      channel.pulse(snd.beat(source || channelTrack.value), calm);
      snd.windG.gain.setTargetAtTime(.06,snd.c.currentTime,.3);
    }
    return;
  }
  // Slow time slows everything you see. Fast time only speeds up the city, never the lights that flicker or turn.
  if (sitting && (mode !== 'play' || race.active)) stand();
  pace += (PACE[sitting ? timing : 'normal'] - pace) * (1 - Math.exp(-dt * 2.6));
  streak.k += (clamp((pace - 1.6) / (PACE.fast * .75), 0, 1) - streak.k) * (1 - Math.exp(-dt * 6)); if (streak.k < .004) streak.k = 0; streak.soft = calm ? 1 : 0;
  now2002 += dt * pace; G.uWorld.value = now2002;
  t += dt * Math.min(1, pace); G.uTime.value = t; applySky(Math.min(1, dt * 1.4)); rain.material.uniforms.a.value = rainV; if (mode === 'play') {
    const held = race.active && !!document.querySelector('.sheet:not([hidden])'); // menu or map pauses the race
    if (ride) intoCarriage();
    if (!race.waiting && !held) move(dt);
    if (!ride) { const y = below ? B1 : 0; pl.p.y -= y; if (!streaking() && oldShove(now2002, pl.p, below)) W.push(pl.p, .36, 1.75); pl.p.y += y; }
    if (race.active && !held) race.update(dt);
    camera(dt); if (ride) { outOfCarriage(); ride.club.name = ride.car.name(trainLook()); }
    club = ride ? ride.club : below ? (basement.inside(pl.p) ? basement.club : null) : CLUBS.find(c => c.inside(pl.p)) || (den?.inside(pl.p) ? den : null);
    if (club && club === den && !denFound) { denFound = true; store.set('den', true); seen.add('inden'); listPlaces(); hint('You found NINE DRAGONS. It is on your map now.', 6); }
    const hatch = nearbyHatch(pl.p,below);
    const stop = !ride && !below && padNear(pl.p), door = atDoor(), tubeStop = atMetro(), old = atOld(), press = pad.using ? pad.face(2) : 'E';
    $('hatchAction').hidden = !(ride ? door : hatch || stop || old || tubeStop || atRunner()) || race.active;
    if (door) $('hatchAction').textContent = press + ' / Get off'; else if (old) $('hatchAction').textContent = press + ' / Ride the Rust Line'; else if (tubeStop) $('hatchAction').textContent = press + (metroHere(now2002) ? ' / Ride the metro' : ` / Metro in ${Math.ceil(metro(now2002).wait)} s`); else if (stop) $('hatchAction').textContent = press + ' / Ride the train';
    else if (atRunner()) { $('hatchAction').textContent = press + (endless ? ' / Endless sewer run' : ' / Sewer run'); tip('runner', say3('Tap the button to get in and start the sewer run. Endless is in the menu.', 'Press E to get in and start the sewer run. L switches endless on or off.', `Press ${pad.face(2)} to get in and start the sewer run. Endless is in the menu.`)); }
    else if (hatch) $('hatchAction').textContent = (pad.using ? pad.face(2) : 'E') + (below ? ' / Street' : ' / Underground');
    const l = CLUBS.find(c => c.lift).lift; if (l.some(q => pl.p.distanceTo(q) < 3.2)) tip('lift' + (t / 12 | 0), say3('Tap Dance to ride the lift', 'Press E to ride the lift', `Press ${pad.face(2)} to ride the lift`), 2.5); if (club && !ride) tip('in' + club.id, `${club.name}. ${say3('Tap Dance', 'Press E', 'Press ' + pad.face(2))} to dance.`, 4); } else { if (mode === 'wheel') wheelView(); else if (inTunnels()) driftTunnels(dt); else drift(dt); club = null; }
  const riding = ride && mode === 'play';
  if (inTunnels()) {
    basement.update(t,snd.beat(activeTrack('sump')),calm,cam.position,riding&&ride.metro,riding&&ride.old?ride.train:-1,now2002);
    if (!riding && !calm && !streaking() && metro(now2002, tube).on) { // the tunnel shakes as it passes
      const shake = .035 * tube.speed / 18 * Math.exp(-(Math.max(0, Math.abs(tube.x - 8 - cam.position.x) - 31) ** 2 + (cam.position.z - METRO.z) ** 2) / 500);
      cam.position.y += Math.sin(t * 47) * shake; cam.position.x += Math.sin(t * 39) * shake * .6;
    }
  }
  rain.visible = rainV > .02 && !(club && !club.roof) && !(inWarren(cam.position) && city.world.ceil(cam.position.x, cam.position.z, cam.position.y) < 1e8); const lighting = below && mode === 'play' && !ride ? basement.club : club;
  heroMesh.material = lighting ? (lighting.heroM ||= heroMat(lighting.env, pose)) : matOut;
  if (fadeFn) { fadeT -= 0; uFin.fade.value = Math.max(0, uFin.fade.value - dt * 6); if (uFin.fade.value <= 0) { fadeFn(); fadeFn = null; } } else uFin.fade.value = Math.min(1, uFin.fade.value + dt * 1.8);
  const bt = snd.beat(activeTrack('city')); G.uBeat.value = bt % 4096;
  if (!inTunnels()) {
    city.update(now2002, dt * pace, mode === 'play' ? pl.p : cam.position, cam.position, riding && ride && !ride.old ? ride.train : -1, riding && ride?.old ? ride.train : -1);
    warren.update(dt, cam.position);
    clutter.update(cam.position);
    den?.update(t, snd.beat(activeTrack('den')), snd.section(activeTrack('den')), calm, cam.position);
    clubs.update(t, cam.position, {beat:id=>snd.beat(activeTrack(id)),section:id=>snd.section(activeTrack(id))}, calm);
  }
  if (riding && ride) { const now = activeTrack(heard()); ride.old ? oldCar.show(wagon, snd.beat(now), snd.section(now), calm, t) : partyCar.show(trainLook(), wagon, snd.beat(now), snd.section(now), calm); } else { partyCar?.hide(); oldCar?.hide(); }
  hear(); if (mode === 'play') ui(dt);
}
function loop(now) { requestAnimationFrame(loop); if (stop || document.hidden) { last = now; return; } const dt = Math.min(.05, (now - last) / 1000 || .016), raw = now - last; last = now; padInput(now); step(dt); render(); if (raw >= 400 || PICS[pic].mode) return;
  slow += raw;
  if (++frames < 90) return;
  const ms = slow / frames;
  frames = slow = 0;
  fast = ms < 19 ? fast + 1 : 0;
  const next = ms > 29 ? Math.max(.55, scale * .85) : fast >= 3 ? Math.min(1, scale + .1) : scale;
  if (next !== scale) { scale = next; fast = 0; size(); }
}

/* ---------- boot ---------- */
(async () => {
  window.__up = 1; const say = s => { $('load').textContent = s; }; size(); say('Loading lettering'); try { await Promise.race([Promise.all(['Michroma', 'Audiowide', 'Dela Gothic One', '700 20px Saira'].map(f => document.fonts.load(/px/.test(f) ? f : `20px "${f}"`, 'AZaz09')).concat(document.fonts.load('20px "Dela Gothic One"', 'レコードカラオケラーメンゲームクラブ音楽ホテル未来'))), new Promise(r => setTimeout(r, 3500))]); } catch { }
  say('Raising towers'); await wait(); await wait(); applySky(1); city = buildCity(scene); W = city.world; warren = buildWarren(scene, city); den = warren.den && buildDen(scene, city, warren.den); listPlaces(); clutter = buildClutter(scene, city, [...shafts, ...STOPS.map(s => [s.px, s.pz]), ...OLD_STOPS.filter(s => !s.under).map(s => [s.px, s.pz])], warren.wallMat); streetHatches(scene); for (const s of STOPS) hatchRing(scene, s.px, .15, s.pz, true, 'TRAIN / ' + s.name.replace(' station', '').toUpperCase(), '#c9f02e'); for (const s of OLD_STOPS) if (!s.under) hatchRing(scene, s.px, .15, s.pz, true, 'RUST LINE / ' + s.name.replace('The ', '').toUpperCase(), '#ff9a3a'); $('hatchAction').onclick = use; say('Opening the clubs'); await wait(); clubs = buildClubs(scene, city); city.buildLight(); city.finishGlow(); scene.add(rain, trail.m); matOut = heroMat(null, pose); heroMesh = new THREE.Mesh(bodyGeo(true), matOut); heroMesh.frustumCulled = false; hero.add(heroMesh); scene.add(hero);
  baseMap(); const enter = snds => { if (snds) startSound(); $('title').classList.add('gone'); setTimeout(() => $('title').hidden = true, 800); uFin.fade.value = 0; setMode('play'); canvas.focus(); hint(say3('Stick to move, drag to look, Fly to take off.', 'W A S D to move, mouse to look, F to fly. Switch Day / Night any time. Follow the music to MOTION.', `Left stick to move, right stick to look, ${pad.face(3)} to fly. ${pad.face(4)} opens the menu and controls.`), 8); };
  step(.016); say('Switching on the lights'); await wait(); render(); say(''); $('enter').textContent = 'Enter the city'; $('enter').disabled = false; $('silent').hidden = false; $('enter').onclick = () => enter(true); $('silent').onclick = () => enter(false);
  window.__city = { get warren() { return warren; }, get den() { return den; }, get clutter() { return clutter; }, get runner() { return basement?.runner; }, get channel() { return channel; }, get club() { return club; }, get mix() { return mix; }, heard, skip, activeTrack, pl, cam, scene, rd, step, render, snd, go, setMode, setFly, size, CLUBS, get W() { return W; }, get below() { return below; }, get ride() { return ride; }, get t() { return now2002; }, set t(v) { now2002 = v; }, sit, setTiming, streak, get pace() { return pace; }, get sitting() { return sitting; }, boardOld, OLD_STOPS, get fade() { return uFin.fade.value; }, get basement() { return basement; }, use, board, getOff, setStation, set stop(v) { stop = v; }, set sky(i) { selectSky(i,false); applySky(1); }, set pic(i) { pic = i; scale = 1; size(); }, get first() { return first; }, set first(v) { setFirstPerson(v); }, enter, set yaw(v) { pl.yaw = v; camSnap = true; } };
  requestAnimationFrame(loop);
})().catch(e => { console.error(e); $('load').textContent = 'Something failed while building the city: ' + e.message; });
