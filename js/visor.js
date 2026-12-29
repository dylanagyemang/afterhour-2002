// Adverts beamed onto the inside of the visor. In first person, the mall picks shops near you and projects their
// adverts at the edges of your view. They follow the curve of the visor and lag a little behind a quick turn.
import * as THREE from 'three';
import { clamp } from './core.js';
import { cv, fit } from './textures.js';

// Shop name to its place in the atlas: [tall, cell]. Wide adverts take the top half, tall ones the bottom half.
const WIDE = { '未来 MIRAI TOYS': 0, 'OPTIC 9': 1, 'ZERO-G SHOES': 2, 'MOON MILK': 4, 'ロボ ROBO REPAIR': 5, 'SYNTH LAB': 6, 'BIO BLOOM': 7, 'HOLO PETS': 8, 'SILVER SCREEN': 9, 'HYPER HATS': 10, 'JUMPGATE TRAVEL': 11, 'VAPOR TEA': 12, 'LASER HALL': 13, 'PULSE AUDIO': 14, 'CLOUD BEDS': 15 };
const TALL = { 'NEON KIMONO': 0, 'ZERO-G SHOES': 3, 'DATA DENIM': 4, 'SOLAR SKIN': 11, 'SUSHI ORBITAL': 12, 'KAIJU GYM': 13, 'AEROGEL': 14 };
const HOUSE = [[1, 'PRISM CARD'], [2, 'NOODLE DECK 2F'], [5, 'ARCADE 5F'], [6, 'RECORDS 3F'], [8, 'AQUARIUM 3F'], [10, 'HOLO FLOOR 6F'], [15, 'SKY GARDEN 8F']]; // tall ones for the mall itself
const PITCH = ['FOR YOU', '-40% NOW', 'JUST IN', '2 FOR 1', 'LAST DAY', 'YOUR SIZE'];
const cell = (tall, i) => tall ? [(i % 8) / 8, .5 - ((i >> 3) + 1) * .25, .125, .25] : [(i % 4) / 4, 1 - ((i >> 2) + 1) * .125, .25, .125];

// Position on the visor: x is an angle round it, y is in half screens.
const VERT = `uniform vec4 box;uniform vec2 lag;uniform float aspect,wideness;uniform float beam;varying vec2 q;
  void main(){q=uv;float a=box.x+(uv.x-.5)*box.z,y=box.y+(uv.y-.5)*box.w;
    if(beam>.5){float top=box.y+box.w*.5;a=mix(a,box.x*.5+(uv.x-.5)*.012,uv.y);y=mix(top,1.12,uv.y);}
    a+=lag.x;y+=lag.y;gl_Position=vec4(tan(a)/(wideness*aspect),y/cos(a),0.,1.);}`;
const FRAG = `uniform sampler2D map,words;uniform vec4 part;uniform float show,left,time,calm,seed,wide,beam,fade;varying vec2 q;
  float h1(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
  vec3 pic(vec2 u){u=clamp(u,.008,.992);return texture2D(map,part.xy+u*part.zw).rgb;}
  void main(){
    float busy=smoothstep(0.,.35,show)*(1.-smoothstep(.7,1.,show));vec3 ice=vec3(.62,.93,1.);
    if(beam>.5){float ray=.45+.55*h1(vec2(floor(q.x*26.),floor(time*mix(12.,0.,calm))+seed));float k=(.035*show+.30*busy)*ray*(1.-q.y*.35)*smoothstep(0.,.08,q.x)*smoothstep(1.,.92,q.x);gl_FragColor=vec4(ice*k*fade,0.);return;}
    float open=smoothstep(.0,.55,show),edge=abs(q.y-.5)*2.;if(edge>open+.01)discard;
    float cap=wide>.5?.22:.11,foot=wide>.5?.045:.018;vec2 px=vec2(fwidth(q.x),fwidth(q.y));vec3 c=vec3(0.);float a=.5;
    if(q.y>1.-cap){float w=texture2D(words,vec2(q.x,(q.y-1.+cap)/cap)).r;c=ice*w*1.05;a=.72;}
    else if(q.y<foot){c=ice*step(q.x,left)*step(px.y*1.5,q.y)*.85;a=.7;}
    else{vec2 u=vec2(q.x,(q.y-foot)/(1.-cap-foot));float row=floor(u.y*40.),slip=(h1(vec2(row,floor(time*22.)+seed))-.5)*busy*.22*(1.-calm),s=.004+abs(slip)*.2;u.x=fract(u.x+slip);
      c=vec3(pic(u+vec2(s,0.)).r,pic(u).g,pic(u-vec2(s,0.)).b);float ln=u.y*(wide>.5?64.:128.);c*=1.-.22*step(.5,fract(ln))*smoothstep(.7,.3,fwidth(ln));c*=.92+ice*.12;c+=ice*.10*smoothstep(.05,0.,abs(fract(u.y+time*.16+seed)-.5))*(1.-calm);a=.58+.3*max(c.r,max(c.g,c.b));}
    vec2 e=min(q,1.-q)/px;float line=step(min(e.x,e.y),1.6),corner=step(min(q.x,1.-q.x),.09)*step(min(q.y,1.-q.y),wide>.5?.16:.05);c+=ice*line*mix(.16,1.,corner);
    c+=ice*1.4*smoothstep(.06,.0,abs(edge-open))*(1.-smoothstep(.5,.62,show));
    float k=.86*min(1.,show*2.5)*fade;gl_FragColor=vec4(c*k,a*k);}`;

export function createVisor(map, fronts) {
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), geo = new THREE.PlaneGeometry(1, 1, 14, 6);
  const lag = new THREE.Vector2(), shared = { map: { value: map }, lag: { value: lag }, aspect: { value: 1 }, wideness: { value: .6 }, time: { value: 0 }, calm: { value: 0 }, fade: { value: 1 } };
  const panel = (side, wide, y, size, wait) => {
    const [c, x] = cv(256, wide ? 72 : 64), words = new THREE.CanvasTexture(c); words.minFilter = THREE.LinearMipmapLinearFilter; words.anisotropy = 4;
    const u = { ...shared, words: { value: words }, box: { value: new THREE.Vector4() }, part: { value: new THREE.Vector4() }, show: { value: 0 }, left: { value: 1 }, seed: { value: Math.random() * 50 }, wide: { value: wide ? 1 : 0 } };
    for (const beam of [1, 0]) { const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { ...u, beam: { value: beam } }, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlpha })); m.frustumCulled = false; m.renderOrder = 1 - beam; scene.add(m); }
    return { side, wide, y, size, u, c, x, words, wait, first: wait, age: 0, life: 0, ad: null, said: '' };
  };
  const panels = [panel(-1, true, .24, 1, .5), panel(1, false, .16, 1, 1.4), panel(-1, true, -.2, .66, 4)];
  const recent = []; let was = null, live = false, small = false, clock = 0;

  // The nearest shop with an advert of the right shape that has not just been shown.
  function choose(p, at) {
    const list = p.wide ? WIDE : TALL; let best = null, near = 1e9;
    for (const f of fronts) { const i = list[f.name]; if (i === undefined || recent.includes(f.name) || Math.abs(f.y - at.y) > 3) continue; const d = Math.hypot(f.x - at.x, f.z - at.z); if (d < near) { near = d; best = f; } }
    if (best && near < 45 && (p.wide || Math.random() < .7)) return { name: best.name, i: list[best.name], shop: best };
    if (p.wide) { const all = Object.entries(WIDE).filter(([n]) => !recent.includes(n)), [name, i] = all[Math.random() * all.length | 0]; return { name, i }; }
    const free = HOUSE.filter(h => !recent.includes(h[1])), [i, name] = free[Math.random() * free.length | 0]; return { name, i };
  }
  function write(p, at, yaw) {
    let s = p.pitch;
    if (p.ad.shop) { const dx = p.ad.shop.x - at.x, dz = p.ad.shop.z - at.z, to = Math.atan2(-dx, -dz) - yaw, turn = Math.atan2(Math.sin(to), Math.cos(to)), a = Math.abs(turn); s = `${a < .6 ? '↑' : a > 2.4 ? '↓' : turn > 0 ? '←' : '→'} ${Math.max(1, Math.round(Math.hypot(dx, dz)))} M`; }
    if (s === p.said) return; p.said = s; const { x, c } = p, h = c.height; // the way to the shop, or a line of patter
    x.fillStyle = '#000'; x.fillRect(0, 0, 256, h); x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.textAlign = 'left'; fit(x, s, p.wide ? 170 : 226, p.wide ? 46 : 50, 'Saira,"Yu Gothic",sans-serif', '700'); x.fillText(s, 14, h / 2 + 3);
    if (p.wide) { x.strokeStyle = '#fff'; x.lineWidth = 3; x.strokeRect(202, h / 2 - 17, 42, 34); x.textAlign = 'center'; x.font = '700 24px Saira,sans-serif'; x.fillText('AD', 223, h / 2 + 2); }
    p.words.needsUpdate = true;
  }
  return {
    panels,
    update(dt, on, cam, pl, calm) {
      if (on && !live) for (const p of panels) if (!p.ad) p.wait = p.first; live = on;
      if (!on && panels.every(p => !p.ad)) { was = null; return; }
      const yaw = pl.yaw, pitch = pl.pitch;
      if (was) { const d = Math.atan2(Math.sin(yaw - was[0]), Math.cos(yaw - was[0])); if (!calm) { lag.x += d * .10; lag.y -= (pitch - was[1]) * .10; } } was = [yaw, pitch];
      lag.multiplyScalar(Math.exp(-dt * 9)); lag.x = clamp(lag.x, -.05, .05); lag.y = clamp(lag.y, -.05, .05);
      shared.time.value = (shared.time.value + dt) % 600; shared.calm.value = calm ? 1 : 0; shared.aspect.value = cam.aspect; small = cam.aspect < 1.2 || innerHeight < 480;
      const TAN = shared.wideness.value = Math.tan(cam.fov * Math.PI / 360), rim = Math.atan(TAN * cam.aspect), tick = (clock += dt) > .4; if (tick) clock = 0;
      for (const p of panels) {
        const w = Math.min(p.wide ? .21 : .11, rim * (p.wide ? .36 : .2)) * p.size, u = p.u;
        u.box.value.set(p.side * (rim * .965 - w / 2), p.y, w, w / TAN * (p.wide ? .5 / .735 : 2 / .872));
        if (!p.ad) { p.wait -= dt; if (!on || p.wait > 0 || (small && p.size < 1)) continue; p.ad = choose(p, pl.p); recent.push(p.ad.name); if (recent.length > 5) recent.shift(); p.age = 0; p.life = 7 + Math.random() * 5; p.said = ''; p.pitch = PITCH[Math.random() * PITCH.length | 0]; u.part.value.set(...cell(!p.wide, p.ad.i)); write(p, pl.p, yaw); }
        if (!on) p.life = Math.min(p.life, p.age); // leaving the mall cuts the beam
        p.age += dt; const out = p.age - p.life; u.left.value = clamp(1 - p.age / p.life, 0, 1);
        u.show.value = out > 0 ? Math.max(0, Math.min(1, u.show.value) - dt * 3.5) : Math.min(1, u.show.value + dt * 1.7);
        if (out > 0 && u.show.value <= 0) { p.ad = null; p.wait = 2.5 + Math.random() * 5; } else if (tick) write(p, pl.p, yaw);
      }
    },
    draw(rd, fade) { if (panels.every(p => p.u.show.value <= 0)) return; shared.fade.value = fade; rd.setRenderTarget(null); rd.render(scene, camera); }
  };
}
