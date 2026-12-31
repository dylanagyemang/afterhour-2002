// The way there, on the inside of the visor. In first person a pair of brackets sits on the goal while it is in view. When it
// is not, an arrow on a ring round your view shows which way to turn: top is ahead, bottom is behind you. Danger that comes
// close shows on the same ring in red. There is room for a second goal in yellow, such as where to take what you go after.
import * as THREE from 'three';
import { clamp } from './core.js';
import { cv, fit } from './textures.js';

const MAX = 5, V = THREE.Vector3;
const FRAG = `uniform vec4 goals[2];uniform vec3 danger[${MAX}];uniform vec2 lag;uniform float aspect,fade,show,time,calm;uniform vec3 tints[2];varying vec2 q;
  float seg(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));}
  // An arrowhead that points outwards, x away from the middle of the view.
  float head(vec2 p,float s){p/=s;float d=max(abs(p.y)*.95+p.x*.62-.5,-p.x-.42);return (1.-smoothstep(-.03,.05,d))*(.45+.55*smoothstep(-.42,.3,p.x));}
  void main(){
    vec2 p=(q-lag)*vec2(aspect,1.),ring=vec2(min(aspect*.68,1.1),.47);float px=fwidth(q.y);vec3 c=vec3(0.);float a=0.;
    float rr=length(p/ring),an=atan(p.x/ring.x,p.y/ring.y);
    for(int i=0;i<2;i++){vec4 goal=goals[i];vec3 tint=tints[i];if(goal.w<.01)continue;
      if(goal.z>.5){ // in view: brackets
        vec2 d=p-goal.xy*vec2(aspect,1.);float s=.085,b=max(abs(d.x),abs(d.y)),e=smoothstep(px*2.4,px*1.1,abs(b-s))*step(s*.45,min(abs(d.x),abs(d.y)));float dotp=smoothstep(.012,.007,length(d));float k=max(e,dotp)*goal.w;c+=tint*k;a=max(a,k*.8);
      }else{
        vec2 u=vec2(sin(goal.x),cos(goal.x)),o=u*ring,d=p-o;float t=atan(o.y,o.x);d=mat2(cos(t),-sin(t),sin(t),cos(t))*d;float k=head(d,.085)*goal.w;c+=tint*k;a=max(a,k*.85);
      }
    }
    for(int i=0;i<${MAX};i++){float s=danger[i].y;if(s<.01)continue;float w=abs(atan(sin(an-danger[i].x),cos(an-danger[i].x))),wide=.12+.16*s,band=.030+.035*s;
      float arc=smoothstep(wide,wide*.72,w)*smoothstep(band,band*.6,abs(rr-1.13-.05*(1.-w/wide)));arc*=.55+.45*step(.35,fract((rr-1.)*17.+w*2.));
      float k=arc*(.35+.65*s)*(1.-(1.-calm)*.18*(.5+.5*sin(time*3.)));c+=vec3(1.,.20,.12)*k;a=max(a,k*.7);}
    float k=fade*show;gl_FragColor=vec4(c*k,a*k);}`;

export function createGuide() {
  const scene = new THREE.Scene(), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), lag = new THREE.Vector2(), over = { transparent: true, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
  const u = { goals: { value: [new THREE.Vector4(), new THREE.Vector4()] }, danger: { value: Array.from({ length: MAX }, () => new V()) }, lag: { value: lag }, aspect: { value: 1 }, fade: { value: 1 }, show: { value: 0 }, time: { value: 0 }, calm: { value: 0 }, tints: { value: [new THREE.Color('#8ff2ff'), new THREE.Color('#ffd36b')] } };
  const all = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ ...over, uniforms: u, vertexShader: 'varying vec2 q;void main(){q=position.xy;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: FRAG })); all.frustumCulled = false; scene.add(all);
  const label = colour => {
    const [c, x] = cv(384, 56), map = new THREE.CanvasTexture(c); map.minFilter = THREE.LinearFilter; map.generateMipmaps = false; const k = { map: { value: map }, box: { value: new THREE.Vector4() }, tint: { value: new THREE.Color(colour) }, on: { value: 0 }, fade: u.fade };
    const m = new THREE.Mesh(all.geometry, new THREE.ShaderMaterial({ ...over, uniforms: k, vertexShader: 'uniform vec4 box;varying vec2 q;void main(){q=position.xy*.5+.5;gl_Position=vec4(box.xy+position.xy*box.zw,0.,1.);}', fragmentShader: 'uniform sampler2D map;uniform vec3 tint;uniform float on,fade;varying vec2 q;void main(){vec2 t=texture2D(map,q).rg;float k=on*fade;gl_FragColor=vec4(tint*t.r*k,max(t.r,t.g*.55)*k);}' })); m.frustumCulled = false; m.renderOrder = 1; scene.add(m);
    let said = ''; return { k, m, say(s) { if (s === said) return; said = s; x.fillStyle = '#000'; x.fillRect(0, 0, 384, 56); x.textAlign = 'center'; x.textBaseline = 'middle'; fit(x, s, 340, 32, 'Saira,sans-serif', '700'); const w = Math.min(376, x.measureText(s).width + 30); x.fillStyle = '#0f0'; x.fillRect(192 - w / 2, 4, w, 48); x.globalCompositeOperation = 'lighter'; x.fillStyle = '#f00'; x.fillText(s, 192, 30); x.globalCompositeOperation = 'source-over'; map.needsUpdate = true; } };
  };
  const where = label('#a8f6ff'), whither = label('#ffe09a'), alarm = label('#ff8a72'), at = new V(), view = new V(), seen = u.danger.value, spots = [where, whither].map((l, i) => ({ l, G: u.goals.value[i], o: l.k.box.value, swing: 0 })); let was = null, tick = 0, held = 0, close = 0;
  const bearing = (p, cam) => { view.copy(p).applyMatrix4(cam.matrixWorldInverse); return Math.atan2(view.x, -view.z); };
  const ringAt = (a, k, o) => { const rx = Math.min(u.aspect.value * .68, 1.1) / u.aspect.value; o.x = Math.sin(a) * rx * k + lag.x; o.y = Math.cos(a) * .47 * k + lag.y; };
  // Brackets or an arrow for one goal, and what it says under it.
  function point(s, goal, dt, cam, pl, now, h, w) {
    const { G, o, l } = s; if (!goal) { G.w = Math.max(0, G.w - dt * 6); l.k.on.value = G.w * u.show.value; return; }
    const far = pl.p.distanceTo(goal.p), a = bearing(at.copy(goal.p).setY(goal.p.y + .9), cam), front = view.z < -.2; if (front) at.project(cam); const inside = front && Math.abs(at.x) < .84 && Math.abs(at.y) < .74; G.w += (1 - G.w) * Math.min(1, dt * 8);
    if (inside) { G.x = at.x; G.y = at.y; G.z = 1; s.swing = a; o.x = clamp(at.x, -.98 + w, .98 - w) + lag.x; o.y = at.y - .085 - h * 1.3 + lag.y; if (o.y < -.8) o.y = at.y + .085 + h * 1.3; } else { if (G.z > .5) s.swing = a; s.swing += Math.atan2(Math.sin(a - s.swing), Math.cos(a - s.swing)) * Math.min(1, dt * 12); G.x = s.swing; G.z = 0; ringAt(s.swing, .76, o); o.x = clamp(o.x, -.98 + w, .98 - w); }
    if (now) { const up = goal.p.y - pl.p.y; l.say(`${goal.name}  ${Math.round(far)} M${Math.abs(up) > 12 && !inside ? up > 0 ? '  UP' : '  DOWN' : ''}`); } l.k.on.value = G.w * u.show.value;
  }
  // Words that would lie on top of others move out of the way.
  const apart = (b, o, on, h, w) => { if (on && Math.abs(b.y - o.y) < h * 2.2 && Math.abs(b.x - o.x) < w * 1.9) b.y = o.y + (b.y >= o.y ? 1 : -1) * h * 2.2; };
  return {
    u, where, whither, alarm, get on() { return u.show.value > .01; },
    // goal and other: { p, name } or nothing. danger: [{ p, reach }], reach is how far off it starts to matter.
    update(dt, on, cam, pl, goal, danger, calm, other = null) {
      const busy = on && (goal || other || danger.length); u.show.value += ((busy ? 1 : 0) - u.show.value) * Math.min(1, dt * 7); if (u.show.value < .01) { was = null; for (const q of spots) q.G.w = 0; for (const d of seen) d.y = 0; return; }
      u.time.value = (u.time.value + dt) % 600; u.calm.value = calm ? 1 : 0; u.aspect.value = cam.aspect; if (was && !calm) { lag.x += Math.atan2(Math.sin(pl.yaw - was[0]), Math.cos(pl.yaw - was[0])) * .1; lag.y -= (pl.pitch - was[1]) * .1; } was = [pl.yaw, pl.pitch]; lag.multiplyScalar(Math.exp(-dt * 9)); lag.x = clamp(lag.x, -.05, .05); lag.y = clamp(lag.y, -.05, .05);
      cam.updateMatrixWorld(); const now = (tick -= dt) <= 0; if (now) tick = .15; const h = Math.min(.05, .06 * cam.aspect), w = h * (384 / 56) / cam.aspect; for (const l of [where, whither, alarm]) l.k.box.value.z = w, l.k.box.value.w = h; const o = where.k.box.value, o2 = whither.k.box.value;
      point(spots[0], on && goal, dt, cam, pl, now, h, w); point(spots[1], on && other, dt, cam, pl, now, h, w); apart(o2, o, spots[0].G.w > .1, h, w);
      const list = on ? danger.map(d => ({ d, far: d.p.distanceTo(pl.p) })).filter(q => q.far < q.d.reach).sort((a, b) => a.far - b.far).slice(0, MAX) : []; let first = null;
      for (let i = 0; i < MAX; i++) { const q = list[i], s = seen[i]; if (q) { s.x = bearing(q.d.p, cam); s.y += (clamp(1.15 - q.far / q.d.reach, .12, 1) - s.y) * Math.min(1, dt * 8); if (!i) first = q; } else s.y = Math.max(0, s.y - dt * 4); }
      if (first) { held = .4; close = first.far; } else held -= dt; alarm.k.on.value += ((held > 0 ? 1 : 0) - alarm.k.on.value) * Math.min(1, dt * 8); if (first) { ringAt(seen[0].x, .9, alarm.k.box.value); const b = alarm.k.box.value; b.x = clamp(b.x, -.98 + w, .98 - w); apart(b, o, spots[0].G.w > .1, h, w * .74); apart(b, o2, spots[1].G.w > .1, h, w * .74); if (now) alarm.say(`DANGER  ${Math.round(close)} M`); }
    },
    draw(rd, fade) { if (u.show.value < .01) return; u.fade.value = fade; rd.setRenderTarget(null); rd.render(scene, camera); }
  };
}
