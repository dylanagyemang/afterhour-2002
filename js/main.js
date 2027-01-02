import { B1, PIT, shafts, buildBasement, hatch as hatchRing, streetHatches, nearbyHatch } from './basement.js';
import { createChannel } from './underground.js';
import { sets, lineup, slot, stations, stationOf, rotation, radioMix, deal, openAt } from './radio.js';
import { buildWarren, inWarren } from './warren.js';
import { buildPapers } from './platforms.js';
import { buildMall, inMall, mallName } from './mall.js';
import { PEOPLE, MALL } from './core.js';
import { buildDen } from './den.js';
import { buildClutter } from './clutter.js';
import { dress as furnishCity } from './dressing.js';
import { BRIDGES, GATE } from './horizon.js';
import { OLD, OLD_DOORS, OLD_STAY, OLD_STOPS, callOld, hurryOld, oldCarriage, oldDoor, oldNear, oldPad, oldPlan, oldShove, oldSpeed, oldStopNear, oldTrainAt, oldWait } from './oldline.js';
import { buildOldCar } from './oldcar.js';
import { blurred, streak } from './trails.js';
import { PASS, mayBoard, slideTo } from './doors.js';
import { DOORS, METRO, PARTY, STAY, STOPS, callMetro, callTrain, drawn, metro, carriage, nearestTrain, padNear, stopNear, trackPlan, trainWait } from './train.js';
import { buildPartyCar } from './partycar.js';
import { createRace, route as skyline } from './race.js';
import { NAMES, YEARS, createEras } from './eras.js';
import { createStorm } from './storm.js';
import { RUNS, createRuns } from './runs.js';
import { createJam } from './jam.js';
import { createSquad } from './squad.js';
import { createParty } from './party.js';
import { createRoom } from './room.js';
import { codeOf } from './link.js';
import { congaPose, createConga } from './jets.js';
import { createFlyer } from './flyer.js';
import { createTag } from './tag.js';
import { createEcho } from './echo.js';
import { createAlleys } from './alleys.js';
import { createManhunt } from './manhunt.js';
import { createLook } from './look.js';
import { LANES, createBattle, pulse } from './battle.js';
import { LOFT, createLoot, lootPoints } from './loot.js';
import { cracks, createFocus } from './focus.js';
import { createGuide } from './guide.js';
import { createNearMiss } from './nearmiss.js';
import { createShade } from './shade.js';
import { createRoute } from './route.js';
import { createHeat } from './heat.js';
import { createWreck } from './wreck.js';
import { createPossession } from './possessed.js';
import { createCrew } from './crew.js';
import { createSiege } from './siege.js';
import { createRifts } from './rifts.js';
import { STYLES, createXeno, nestPoints } from './xeno.js';
import { BEASTS, dismissed, sculpt, summon } from './beasts.js';
import { ROBOTS, assemble, built } from './robots.js';
import { carve } from './relief.js';
import { strings } from './kata.js';
import { createWastes } from './wastes.js';
import { createInvasion } from './invasion.js';
import { createMach } from './mach.js';
import { SUPPLIES, createShop, gear } from './shop.js';
import { Loose } from './impact.js';
import { groundGait, strideRate, strideLift } from './gait.js';
import { createMotion } from './motion.js';
import { Flame, HUES, RAIN, Wake } from './aura.js';
import { gunGeo } from './guns.js';
import { createFreerun } from './freerun.js';
import { createStride } from './stride.js';
import { createParkour } from './parkour.js';
import { ROUTES, createRoofs, roofPoints } from './roofs.js';
import { createPit } from './pit.js';
import { createBets } from './bets.js';
import { createRivals } from './rivals.js';
import { createGlitch } from './glitch.js';
import { createHouse } from './house.js';
import { kingReady, rankBoard, standings } from './goonz.js';
import { createGoons } from './goons.js';
import { markLoaded } from './goonmark.js';
import { planCash } from './cash.js';
import { createIdeas } from './ideas.js';
import { createTrouble } from './trouble.js';
import { createBounty } from './bounty.js';
import { createCores } from './cores.js';
import { createVisor } from './visor.js';
import { createMirror, tallMap } from './mirror.js';
import { PIPE, SEA, buildOcean, buoy, inPipe, openSea, pipeOutdoors } from './ocean.js';
import { runInput } from './runInput.js';
import { createPad } from './gamepad.js';
import { btn, codeFor, key, keyOf, keys as keyWords, loadBinds, mouseFor, moveKeys, onBinds, padFor, padOf, ACTIONS } from './binds.js';
import { createControls } from './controls.js';
import { createSaves, store } from './save.js';
import { beside, createMenu, neighbour, categories, trapTab } from './menu.js';
import { createExhaust } from './exhaust.js';
import { pace as danced } from './tempo.js';
import { createTakeover } from './takeover.js';
import { dance } from './dance.js';
import * as THREE from 'three';
import { ink, inked, nightly } from './night.js';
import { G, JOINTS, life, clamp, col, lerp, mat, v3, glows } from './core.js';
import { buildCity, EDGE_X, P, PIER } from './city.js';
import { buildClubs, CLUBS } from './clubs.js';
import { OUTFITS, dealOut, dressCrowds, figure, footShadow, heroMat, rehearse, sculptAll, sew } from './people.js';
import { Sound, TRACKS } from './audio.js';
const $ = i => document.getElementById(i), wait = () => new Promise(r => setTimeout(r, 0));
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
let pic = store.get('quality', legacyPic ?? (touch ? 0 : 1)), scale = 1, rt, b1, b2, w1, w2;
if (!PICS[pic]) pic = 0;
const hdr = rd.extensions.has('EXT_color_buffer_float') && rd.extensions.has('EXT_float_blend');
const refl = new THREE.WebGLRenderTarget(512, 288); G.uRefl.value = refl.texture;
const mirror = createMirror(rd, scene, hdr);
const fsq = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), fsc = new THREE.Scene(), ocam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); fsq.frustumCulled = false; fsc.add(fsq);
const pass = (u, fs) => new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 vUv;' + fs });
const uBright = { t: { value: null } }, uBlur = { t: { value: null }, d: { value: new THREE.Vector2() } }, uFin = { vhs: { value: new THREE.Vector2() }, gale: { value: new THREE.Vector4() }, blow: { value: new THREE.Vector3() }, flash: { value: new THREE.Vector4() }, was: { value: null }, echo: { value: null }, body: { value: null }, echoes: { value: 0 }, warp: { value: new THREE.Vector2() }, warpC: { value: new THREE.Vector3() }, t: { value: null }, b: { value: null }, b2: { value: null }, drops: { value: 0 }, rush: { value: 0 }, lens: { value: 0 }, deep: { value: 0 }, clean: { value: 0 }, cracked: { value: new THREE.Vector4() }, harm: { value: new THREE.Vector4() }, glass: { value: cracks() }, res: { value: new THREE.Vector2() }, detail: G.uDetail, mode: { value: 0 }, uTime: G.uTime, fade: { value: 0 }, dim: { value: 1 } };
const mBright = pass(uBright, 'uniform sampler2D t;void main(){vec3 c=texture2D(t,vUv).rgb;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.62,1.,l),1.);}');
const mBlur = pass(uBlur, 'uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,vUv).rgb*.227;c+=(texture2D(t,vUv+d*1.38).rgb+texture2D(t,vUv-d*1.38).rgb)*.316;c+=(texture2D(t,vUv+d*3.23).rgb+texture2D(t,vUv-d*3.23).rgb)*.0703;gl_FragColor=vec4(c,1.);}');
const mFin = pass(uFin, `uniform sampler2D t,b,b2;uniform vec2 res;uniform float mode,uTime,fade,dim,detail,drops,rush,lens,deep,clean;uniform vec4 cracked,harm,flash;uniform sampler2D glass,was,echo,body;uniform float echoes;uniform vec2 warp,vhs;uniform vec3 warpC,blow;uniform vec4 gale;
 float bay(vec2 p){p=mod(floor(p),4.);float x=p.x,y=p.y;return (mod(x*2.+y*3.,4.)*4.+mod(x*3.+y,4.))/16.-.47;}
 float h1(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
 vec3 bead(vec2 d,float r){float l=length(d)/r;return vec3(d/r,1.)*(1.-smoothstep(.82,1.,l));} // xy: where in the drop, z: how much of it is there
 vec3 water(vec2 u){ // drops on the visor: small ones that dry up, big ones that run down and leave beads behind
   vec2 p=u*vec2(res.x/res.y,1.);vec3 o=vec3(0.);
   for(int k=0;k<2;k++){float s=k==0?11.:23.;vec2 g=p*s+float(k)*7.3,i=floor(g),f=fract(g)-.5;float n=h1(i),life=fract(uTime*(.03+.05*n)+n*9.),on=step(n,.3*drops+.04*float(k));
     vec2 c=(vec2(h1(i+3.),h1(i+7.))-.5)*.5;float r=(.1+.2*h1(i+11.))*smoothstep(0.,.06,life)*(1.-smoothstep(.55,1.,life));if(r>.02){vec3 q=bead((f-c)*vec2(1.,.86),r)*on;if(q.z>o.z)o=q;}}
   for(int k=0;k<2;k++){float s=k==0?5.:9.;float gx=p.x*s+float(k)*3.7,ix=floor(gx),n=h1(vec2(ix,float(k)+2.));float tt=uTime*(.09+.1*n)+n*13.,lap=floor(tt),q=fract(tt),m=h1(vec2(ix,lap));
     float slide=q+.045*sin(q*31.+n*9.)+.03*sin(q*67.),y=1.15-slide*1.35,sway=(m-.5)*.5+.13*sin(p.y*17.+m*40.)+.05*sin(p.y*43.);vec2 d=vec2(fract(gx)-.5-sway,(p.y-y)*s);float on=step(m,.45*drops);
     vec3 a=bead(d*vec2(1.,d.y>0.?.6:1.),.17)*on;if(a.z>o.z)o=a;
     float above=p.y-y;if(above>0.&&above<.5){float gy=p.y*s*4.,iy=floor(gy);float r=.075*h1(vec2(ix+lap,iy))*(1.-above*2.);if(r>.012){a=bead(vec2(fract(gx)-.5-(m-.5)*.5-.13*sin((iy+.5)/(s*4.)*17.+m*40.)-.05*sin((iy+.5)/(s*4.)*43.),(fract(gy)-.5)*.25),r)*on;if(a.z>o.z)o=a;}}}
   return o;}
 vec3 view(vec2 u){vec2 d=u-.5;float q=dot(d,d);vec3 c;if(lens>0.){vec2 e=d*q*.011*lens;c=vec3(texture2D(t,u-e).r,texture2D(t,u).g,texture2D(t,u+e).b);}else c=texture2D(t,u).rgb;
   if(rush>.004){float n=h1(gl_FragCoord.xy);vec3 s=c;for(int i=1;i<7;i++)s+=texture2D(t,u-d*q*rush*(float(i)-n)*.075).rgb;c=s/7.;}return c;}
 // You are somewhere else all at once: a hole opens in what you saw, its edge drawn out to where you go, and you come through. warp: how far (0 to 1), and 1 for a soft fade instead
 vec3 through(vec2 u,vec3 c){if(warp.x<=0.||warp.x>=1.)return c;if(warp.y>.5)return mix(texture2D(was,u).rgb,c,smoothstep(0.,1.,warp.x));
   vec2 a=vec2(res.x/res.y,1.),d=(u-.5)*a;float r=length(d),w=atan(d.y,d.x),jag=.05*sin(w*7.+uTime*3.)+.035*sin(w*17.-uTime*5.),x=warp.x,R=x*x*(1.35+.3*x)-.03+jag*x;float in_=smoothstep(R+.012,R-.012,r);
   float n=h1(vec2(floor(w*42.),3.)),pull=x*(.55+.5*n);vec2 dir=d/max(r,1e-4)/a;vec3 o=vec3(0.);float k0=h1(gl_FragCoord.xy);for(int i=0;i<6;i++){float k=(float(i)+k0)/6.;o+=texture2D(was,clamp(.5+(u-.5)*(1.-pull*k*.6)+dir*x*.02,.002,.998)).rgb;}o/=6.;o=mix(o,o*warpC*1.3+warpC*.06,x*.7);
   float streak=pow(h1(vec2(floor(w*90.),7.)),9.)*smoothstep(.0,.35,r-R)*smoothstep(0.,.25,x);o+=warpC*streak*.9*(1.-x);
   vec2 bend=(u-.5)*(1.-.35*(1.-x)*smoothstep(R*.35,R,r));vec3 n2=texture2D(t,clamp(.5+bend,.002,.998)).rgb;float rim=exp(-abs(r-R)*mix(60.,16.,x))*(1.-x*x);return mix(o,n2,in_)+(warpC*.8+.35)*rim;}
 void main(){vec2 u=vUv;if(mode>1.5){float ln=floor(u.y*res.y);u.x+=(mod(ln+floor(uTime*30.),2.)-.5)*.0009;}
 if(deep>0.)u=clamp(u+vec2(sin(u.y*13.+uTime*1.7)+sin(u.y*29.-uTime*2.3)*.4,cos(u.x*11.+uTime*1.4))*.0016*deep,.001,.999);
 if(blow.x>.002){ // the air between your hand and them bends (js/hush.js)
   vec2 as=vec2(res.x/res.y,1.),o=gale.xy*as,e=gale.zw*as-o;float L=max(length(e),.05);e/=L;vec2 n=vec2(-e.y,e.x),q=u*as-o;float s=dot(q,e),x=dot(q,n),w=.07+max(s,0.)*.5,on=smoothstep(.05,.16,s)*(1.-.75*smoothstep(.2,.05,length(u*as-gale.zw*as)))*smoothstep(1.,.3,abs(x)/w)*smoothstep(L*2.6,L*1.1,s)*blow.x;
   u=clamp(u+(e*(sin(s*30.-blow.y*20.+x*9.)*.6-.9)+n*(sin(s*19.-blow.y*13.)*.8-x*2.2))*on*.034/as,.001,.999);}
 if(vhs.x>.003&&vhs.y>.01){ // a worn video tape (js/glitch.js): every line a little off, and a fold that wanders up the picture. vhs: how bad, and how much of it may move
   float ln=floor(u.y*res.y*.5),f=fract(u.y-uTime*.11),fold=smoothstep(.0,.03,f)*smoothstep(.13,.03,f);u.x=clamp(u.x+vhs.x*vhs.y*(sin(u.y*27.+uTime*1.7)*.0022+(h1(vec2(ln,floor(uTime*7.)))-.5)*.0036+fold*(.035+.03*sin(ln*.9+uTime*3.))),.001,.999);}
 float broken=0.,shine=0.;if(dot(cracked,vec4(1.))>.002){ // the glass splits light along its cracks
   vec2 e=vec2(1.6/512.,0.);broken=dot(texture2D(glass,u),cracked);vec2 slope=vec2(dot(texture2D(glass,u+e.xy)-texture2D(glass,u-e.xy),cracked),dot(texture2D(glass,u+e.yx)-texture2D(glass,u-e.yx),cracked));shine=slope.y-slope.x*.6;u=clamp(u+slope*.016,.001,.999);}
 vec3 wet=vec3(0.);if(drops>.01){wet=water(u);u=mix(u,clamp(u-wet.xy*vec2(.075,.12),.002,.998),wet.z);}
 vec3 c=through(u,view(u)),g=texture2D(b,u).rgb;
 if(vhs.x>.003){vec2 e=vec2((.0022+.0045*vhs.y)*vhs.x,0.);c.r=mix(c.r,view(u+e*1.3).r,.9);c.b=mix(c.b,view(u-e).b,.9);}
 if(echoes>.004){vec4 e=texture2D(echo,u);if(e.a>.004){float a=smoothstep(0.,.75,e.a)*(1.-clamp(texture2D(body,u).a,0.,1.))*echoes;c=mix(c,e.rgb/e.a*vec3(1.02,1.1,1.2)+vec3(.012,.02,.03),a);}} // what they leave behind in bullet time (js/echo.js)
 if(detail>0.){
   vec2 px=1./res;
   if(wet.z<.01&&rush<.004){vec3 avg=(texture2D(t,u+vec2(px.x,0.)).rgb+texture2D(t,u-vec2(px.x,0.)).rgb+
             texture2D(t,u+vec2(0.,px.y)).rgb+texture2D(t,u-vec2(0.,px.y)).rgb)*.25;
   c=max(vec3(0.),c+clamp((c-avg)*.28,-.035,.045));}
   c+=(g*.36+texture2D(b2,u).rgb*.3)*(1.-.7*clean);c*=1.-.14*clean; // 1982 is white enough without a veil of light over it
   if(wet.z>0.){float l=length(wet.xy);c*=1.-wet.z*.42*smoothstep(.45,1.,l);c+=wet.z*(.10+g*.5)*smoothstep(.42,.12,length(wet.xy-vec2(-.35,.42)));}
   c=c*(1.+c*.18)/(1.+c*.72);
 }else{c+=g*.62*(1.-.7*clean);c*=1.-.14*clean;}c=1.-(1.-min(c,1.4)/1.4)*(1.-min(c,1.4)/1.4);c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.08);
 if(lens>0.){vec2 d=vUv-.5;c*=1.-lens*.75*dot(d,d);c+=(h1(gl_FragCoord.xy+fract(uTime)*91.)-.5)*.018*lens;}
 if(blow.z>.004){vec2 d=(vUv-.5)*vec2(res.x/res.y,1.);float r=length(d),w=atan(d.y,d.x)/6.2832*110.,i=floor(w),n=h1(vec2(i,5.)),l=smoothstep(.5,.1,abs(fract(w)-.5))*step(.45,n)*smoothstep(.2+.25*n,.75+.2*n,r)*(.55+.45*sin(r*7.-uTime*9.+n*40.));c=mix(c,vec3(.96,.98,1.),l*.6*blow.z);} // rushing after somebody
 if(harm.w>.003){float edge=smoothstep(.12,.62,length((vUv-.5)*vec2(1.,.86)))*harm.w;c=mix(c,c*harm.rgb+harm.rgb*.1,edge);} // sun or poison creeping in from the sides
 if(flash.w>.003){vec2 d=(vUv-.5)*vec2(1.,.8);float r=length(d),a=atan(d.y,d.x),e=smoothstep(.16,.62,r+.035*sin(a*9.+uTime*2.)+.02*sin(a*23.-uTime*3.));c=mix(c,c*mix(vec3(1.),flash.rgb,.45)+flash.rgb*(.03+.2*e),flash.w*(.3+.7*e));} // running flat out, you look through your aura
 if(vhs.x>.003){ // its colours run out, and what is left is fine snow: evenly spread, slow, and never brighter from one moment to the next
   float k=vhs.x,l=dot(c,vec3(.3,.59,.11)),ln=floor(vUv.y*res.y*.5),f=fract(vUv.y-uTime*.11),fold=smoothstep(.0,.03,f)*smoothstep(.13,.03,f),tick=floor(uTime*mix(2.5,11.,vhs.y));
   float n=h1(floor(gl_FragCoord.xy*vec2(.34,.5))+vec2(tick*7.1,tick*3.7)),wave=.5+.5*sin(vUv.y*9.-uTime*.8);c=mix(c,vec3(l)*vec3(1.06,.97,1.1),.55*k);
   vec3 snow=mix(vec3(.25,.28,.35),vec3(.34,.25,.35),wave)*(.45+1.1*n);c=mix(c,snow,smoothstep(.25,1.,k)*(.52+.1*wave));c+=fold*k*(.3+.7*vhs.y)*(.05+.16*step(.8,h1(vec2(floor(vUv.x*46.+ln*3.),ln+tick))));
   c*=1.-.13*k*step(.5,fract(gl_FragCoord.y*.25));vec2 d=vUv-.5;c*=1.-k*1.1*dot(d,d);}
 if(broken>0.||shine!=0.)c=mix(c,vec3(.82,.93,.96),clamp(broken,0.,1.)*.34)+clamp(shine,-.5,.7)*.3;
 if(mode>.5){c+=bay(u*res)/26.;c=floor(c*31.+.5)/31.;}if(mode>1.5)c*=.9+.1*step(.5,fract(u.y*res.y*.5));gl_FragColor=vec4(c*fade*dim,1.);}`);
// What you saw a moment before you were somewhere else. Taken from the last picture, which is still there.
let wasRt = null, warpT = 9; const copyM = pass({ t: { value: null } }, 'uniform sampler2D t;void main(){gl_FragColor=texture2D(t,vUv);}');
function warpView(l, c) { if (!first || !rt || mode !== 'play') return; wasRt ||= new THREE.WebGLRenderTarget(Math.max(4, rt.width >> 1), Math.max(4, rt.height >> 1), { type: rt.texture.type, depthBuffer: false }); const at = rd.getRenderTarget(); copyM.uniforms.t.value = rt.texture; blit(copyM, wasRt); rd.setRenderTarget(at); uFin.was.value = wasRt.texture; uFin.warp.value.set(.001, calm ? 1 : 0); const h = Math.max(c.r, c.g, c.b, .05); uFin.warpC.value.set(c.r / h, c.g / h, c.b / h); warpT = 0; if (!calm) { cam.fov = Math.min(108, cam.fov + 24); cam.updateProjectionMatrix(); } }
function size() {
  const p = PICS[pic], w = Math.max(1, innerWidth), h = Math.max(1, innerHeight);
  const ratio = Math.min(devicePixelRatio, p.ratio, p.height / h, p.height * 16 / (9 * w));
  const H = Math.max(4, Math.round(h * ratio * scale)), W = Math.max(4, Math.round(w * ratio * scale));
  rd.setPixelRatio(p.mode ? 1 : ratio);
  rd.setSize(w, h, false);
  cam.aspect = w / h;
  cam.updateProjectionMatrix();
  [rt, b1, b2, w1, w2, wasRt].forEach(r => r?.dispose()); wasRt = null; warpT = 9; echo.size();
  G.uDetail.value = pic === 1 || pic === 2 ? pic : 0; if (G.uDetail.value) carve();
  const type = hdr && G.uDetail.value ? THREE.HalfFloatType : THREE.UnsignedByteType;
  rt = new THREE.WebGLRenderTarget(W, H, { type, samples: Math.min(p.samples, rd.capabilities.maxSamples) });
  if (p.mode) rt.texture.magFilter = rt.texture.minFilter = THREE.NearestFilter;
  b1 = new THREE.WebGLRenderTarget(W >> 2, H >> 2, { type, depthBuffer: false });
  b2 = b1.clone(); w1 = new THREE.WebGLRenderTarget(Math.max(1, W >> 4), Math.max(1, H >> 4), { type, depthBuffer: false }); w2 = w1.clone(); // a second, much wider glow
  mirror.resize(pic === 2 ? 512 : pic === 1 ? 256 : 0);
  uFin.res.value.set(W, H);
  uFin.mode.value = p.mode || 0;
  glows.h.value = H * .95;
  const factor = Math.min(.75, p.reflection / Math.max(W, H));
  refl.setSize(Math.max(1, Math.round(W * factor)), Math.max(1, Math.round(H * factor)));
  $('b-pic').title = 'Picture quality: ' + p.name;
}
addEventListener('resize', size);
const echo = createEcho({ rd, pass, blit: (m, to) => blit(m, to) }); let afterimages = store.get('afterimages', true), echoDt = 0, echoK = 0;
const blit = (m, to) => { fsq.material = m; rd.setRenderTarget(to); rd.render(fsc, ocam); };
const bias = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1), look = v3(), upv = v3(), cut = new THREE.Vector4(), cutP = new THREE.Plane();
const shade = createShade(PEOPLE, touch ? { cols: 2, rows: 1, tile: 384 } : { cols: 4, rows: 2, tile: 512 }), shades = place => shade.render(rd, place, cam, W, pic > 2 ? 1 : touch ? 1 + pic : [3, 6, 8][pic]); // how many people cast one
function render() {
  cam.updateMatrixWorld(); dealOut(cam);
  if (mode === 'channel' || drifting('sewer')) {
    rd.info.reset();
    channel.draw(rd,rt);
    return finishFrame();
  }
  // Cut to street level for the roof exit without moving the player out of B1.
  const airborne = xeno?.surfaceActor;
  if (airborne) {
    const parent = airborne.parent;
    scene.add(airborne);
    try {
      rd.info.reset(); shades(scene); rd.setRenderTarget(rt); rd.clear(); rd.render(scene, cam);
    } finally { parent?.add(airborne); }
    return finishFrame();
  }
  if (inTunnels()) {
    rd.info.reset();
    hero.visible = heroVis; eyes.value = eyes.on; shades(basement.scene);
    rd.setRenderTarget(rt);
    rd.clear();
    rd.render(basement.scene,cam);
    return finishFrame();
  }
  if (sunk) { rd.info.reset(); hero.visible = heroVis; eyes.value = eyes.on; shades(ocean.scene); rd.setRenderTarget(rt); rd.clear(); rd.render(ocean.scene, cam); return finishFrame(); }
  rd.info.reset(); cam.updateMatrixWorld(); const y = cam.position.y;
  hero.visible = heroVis; shades(scene); if (W && (!club || club.roof || ride)) mirror.update(cam, [hero, rain, trail.m, flame.g, wake.m]); const live = G.uEnvOn.value;
  if (y < 170) { const RP = mall ? mall.plane(cam.position) : .08; cam.getWorldDirection(look); upv.set(0, 1, 0).applyQuaternion(cam.quaternion); mcam.position.set(cam.position.x, 2 * RP - y, cam.position.z); look.y *= -1; mcam.up.set(-upv.x, upv.y, -upv.z).normalize(); mcam.up.set(upv.x, -upv.y, upv.z).negate(); mcam.lookAt(look.add(mcam.position)); mcam.projectionMatrix.copy(cam.projectionMatrix); mcam.projectionMatrixInverse.copy(cam.projectionMatrixInverse); mcam.updateMatrixWorld(); mcam.matrixWorldInverse.copy(mcam.matrixWorld).invert();
    if (RP > .1) { // in the mall: leave out everything under the floor that does the mirroring
      cutP.set(upv.set(0, 1, 0), -RP - .02).applyMatrix4(mcam.matrixWorldInverse); cut.set(cutP.normal.x, cutP.normal.y, cutP.normal.z, cutP.constant); const e = mcam.projectionMatrix.elements, qx = (Math.sign(cut.x) + e[8]) / e[0], qy = (Math.sign(cut.y) + e[9]) / e[5], qw = (1 + e[10]) / e[14];
      cut.multiplyScalar(2 / (cut.x * qx + cut.y * qy - cut.z + cut.w * qw)); e[2] = cut.x; e[6] = cut.y; e[10] = cut.z + 1; e[14] = cut.w; }
    G.uReflMat.value.copy(bias).multiply(mcam.projectionMatrix).multiply(mcam.matrixWorldInverse); G.uRefl.value = null; hero.visible = heroVis; eyes.value = 0; G.uEnvOn.value = 0; rd.setRenderTarget(refl); rd.clear(); rd.render(scene, mcam); G.uRefl.value = refl.texture; G.uEnvOn.value = live; }
  hero.visible = heroVis; eyes.value = eyes.on; rd.setRenderTarget(rt); rd.clear(); rd.render(scene, cam);
  finishFrame();
}
let visor; const blitCopy = (from, to) => { uBlur.t.value = from.texture; uBlur.d.value.set(1 / from.width, 1 / from.height); blit(mBlur, to); };
function finishFrame() {
  uBright.t.value = rt.texture; blit(mBright, b1); for (let i = 0; i < 2; i++) { uBlur.t.value = b1.texture; uBlur.d.value.set((1 + i) / b1.width, 0); blit(mBlur, b2); uBlur.t.value = b2.texture; uBlur.d.value.set(0, (1 + i) / b1.height); blit(mBlur, b1); }
  if (G.uDetail.value) { blitCopy(b1, w1); for (let i = 0; i < 2; i++) { uBlur.t.value = w1.texture; uBlur.d.value.set((1 + i) / w1.width, 0); blit(mBlur, w2); uBlur.t.value = w2.texture; uBlur.d.value.set(0, (1 + i) / w1.height); blit(mBlur, w1); } }
  echoing();
  if (xeno?.active) xeno.hush.post(uFin.gale.value, uFin.blow.value, cam); else uFin.blow.value.set(0, 0, 0);
  uFin.b2.value = w1.texture; uFin.t.value = rt.texture; uFin.b.value = b1.texture; blit(mFin, null);
  visor?.draw(rd, uFin.fade.value); guide.draw(rd, uFin.fade.value);
}

// Who leaves an after-image while time drags: you, whoever you fight, whoever is after you, and whoever you are after.
function echoing() {
  const dt = Math.min(.1, echoDt), want = afterimages && mode === 'play' && !uFin.mode.value ? clamp((1 - pace) / .6, 0, 1) * (calm ? .4 : first ? .55 : .72) : 0; echoDt = 0; echoK += (want - echoK) * (1 - Math.exp(-dt * 9)); if (echoK < .01 && !want) echoK = 0; uFin.echoes.value = echoK; if (!echoK) return echo.rest();
  const list = heroVis && !first ? [heroMesh] : []; const add = (a, g) => { const o = a.jet?.group || g; if (o) list.push(o); }; let d = first ? 7 : cam.position.distanceTo(pl.p);
  if (xeno?.active) for (const f of xeno.foes) { add(f, f.g); if (first) d = Math.min(d, f.p.distanceTo(cam.position)); } if (tag.active) for (const a of tag.others) add(a); if (hunt?.active) for (const a of hunt.list) add(a); if (heat?.active) for (const c of heat.units) if (c.on) add(c, c.m); if (bounty?.now) add(bounty);
  echo.draw(rt, cam, dt, list, d, (a, b) => { const n = Math.ceil(a.distanceTo(b)); for (let i = 1; i < n; i++) { const k = i / n; if (W.blocks(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k, a.z + (b.z - a.z) * k)) return true; } return false; }, first && heroVis ? heroMesh : null); uFin.echo.value = echo.trail; uFin.body.value = echo.figures;
}

/* ---------- skies ---------- */
const SKY = [
  { n: 'Blue hour', top: '#06163a', mid: '#135a8c', hor: '#5fb0c2', sun: '#ff9a4a', sk: .6, sd: [-.55, .05, -.83], as: '#5c8aa6', ag: '#30485a', key: '#000000', ni: .35, lamp: 1, win: .42, fog: .0018, st: .8, cl: .55, wet: 1, rain: 0, storm: 0, mist: 0 },
  { n: 'Midnight rain', top: '#032435', mid: '#083657', hor: '#225999', sun: '#000000', sk: 0, sd: [0, .3, -1], as: '#456987', ag: '#16293f', key: '#000000', ni: 1, lamp: 1.5, win: .54, fog: .0041, st: 0, cl: .65, wet: 1.4, rain: 1, storm: 0, mist: 0 },
  { n: 'Sunrise', top: '#4f86b8', mid: '#a9cfdc', hor: '#f0b286', sun: '#ff9a50', sk: .55, sd: [.75, .14, .55], as: '#8fa3b4', ag: '#75645a', key: '#8a5a38', ni: 0, lamp: .45, win: .2, fog: .0023, st: 0, cl: .75, wet: .8, rain: 0, storm: 0, mist: 0 },
  { n: 'Clear noon', top: '#1c78d0', mid: '#5fb6ee', hor: '#b4e0ee', sun: '#fff6d8', sk: .45, sd: [.4, .72, .35], as: '#98b0bf', ag: '#7c878f', key: '#6f6a58', ni: 0, lamp: .06, win: .07, fog: .0014, st: 0, cl: 1, wet: .3, rain: 0, storm: 0, mist: 0 }];
let skyI = clamp(store.get('mergedSky', 1), 0, 3), rainV = 0, stormV = 0; const cc = new THREE.Color(), sd = v3();
const skyName = i => violet && i !== 1 ? ['Clear night', '', 'Neon fog', 'Thick neon fog'][i] : i === 1 && eras?.to ? eras.to < 0 ? 'Midnight fog' : 'Poison storm' : i === 0 && eras?.to === 1 ? 'Toxic dusk' : SKY[i].n; // it never rained in the opening year
let eras, storm, skyHome = null; // skyHome: the sky to come back to in 2002
// Night City, if you bought it (js/shop.js). What the neon does to walls, windows and streets is in js/core.js, see uViolet.
let violet = store.get('shop', {})?.glow === 'violet'; G.uViolet.value = violet ? 1 : 0; nightly(violet);
// Night City never sees the sun. By night it is clear or it rains, and what would be sunrise and noon is a fog the neon hangs in. As dark as the inside of PRISM.
const DARK = { top: '#04030b', mid: '#0d0817', hor: '#240d26', sun: '#000000', sk: 0, as: '#22202b', ag: '#17141f', key: '#000000', ni: 1, lamp: 1.55, win: .52, fog: .0021, st: .5, cl: .7, wet: 1.6, mist: 0 }, FOG = { ...DARK, top: '#0b0710', mid: '#170b1b', hor: '#30122a', st: 0, cl: 1, fog: .0044, mist: .5 };
const CITY = [DARK, { ...DARK, st: 0, cl: 1, fog: .0034 }, FOG, { ...FOG, hor: '#2b1530', mist: .8 }], hz = new THREE.Color(), hx = new THREE.Color();
function dimmed(s) { const o = { ...s }, v = G.uViolet.value, n = CITY[skyI]; for (const k in n) o[k] = typeof n[k] === 'number' ? lerp(s[k], k === 'mist' ? Math.max(s[k], n[k]) : n[k], v) : hz.set(s[k]).lerp(hx.set(n[k]), v).clone(); return o; }
function applySky(k, s = eras ? eras.sky(SKY, skyI, calm) : SKY[skyI]) { if (G.uViolet.value > .003) s = dimmed(s); const C = (u, h, m = 1) => u.value.lerp(cc.set(h).multiplyScalar(m), k), F = (u, x) => u.value = lerp(u.value, x, k); C(G.uSkyTop, s.top); C(G.uSkyMid, s.mid); C(G.uSkyHor, s.hor); C(G.uSunCol, s.sun, s.sk); C(G.uAmbSky, s.as); C(G.uAmbGnd, s.ag); C(G.uKey, s.key); G.uSunDir.value.lerp(sd.set(...s.sd).normalize(), k).normalize(); F(G.uLamp, s.lamp); F(G.uWin, s.win); F(G.uFog, s.fog); F(G.uStars, s.st); F(G.uCloud, s.cl); F(G.uWet, s.wet); F(G.uNight, s.ni); rainV = lerp(rainV, s.rain, k); F(G.uMist, s.mist); stormV = lerp(stormV, s.storm, k); }
const rain = (() => { const n = 1600, g = new THREE.BufferGeometry(), p = new Float32Array(n * 6), e = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const a = [Math.random(), Math.random(), Math.random()]; p.set([...a, ...a], i * 6); e[i * 2 + 1] = 1; } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('e', new THREE.BufferAttribute(e, 1)); const m = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: G.uTime, a: { value: 0 }, foul: { value: 0 } }, vertexShader: 'uniform float uTime;attribute float e;varying float v;void main(){vec3 s=vec3(44.,26.,44.);vec3 p=position*s;p.y-=uTime*24.;p.x+=uTime*2.;p=mod(p-cameraPosition,s)-s*.5+cameraPosition;p.y-=e*.75;p.x+=e*.06;v=1.-e;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: 'uniform float a,foul;varying float v;void main(){gl_FragColor=vec4(mix(vec3(.5,.75,.85),vec3(.62,1.,.2),foul)*v*a*.38,1.);}' })); m.frustumCulled = false; m.renderOrder = 7; return m; })();

/* ---------- avatar ---------- */
let kicking = false, blink = 0, longY = 0, longZ = -1, longR = -1; const slide = v3(); // the view follows a jump to somewhere else a moment later
 const pose = new Float32Array(JOINTS), poseT = new Float32Array(JOINTS), hero = new THREE.Group(); let heroVis = false, heroMesh, matOut, outfitId = store.get('outfit', 'float'); if (!OUTFITS[outfitId]) outfitId = 'float'; const heroShade = footShadow();
const trail = createExhaust(); // what comes out of your pack

// The flame round you and what it leaves behind: always while you fly without a pack, and for anybody who powers up.
const flame = new Flame(), wake = new Wake(), wakeP = v3(), wakeWas = v3(), wakeV = v3();

/* ---------- state ---------- */
const snd = new Sound(); let city, clubs, W, t = 0, now2002 = 0, mode = 'title', first = store.get("firstPerson", true), station = 'auto', club = null, danceOn = false, soundOK = false;
const pl = { p: v3(-34, .15, 40), v: v3(), yaw: -.62, pitch: .06, face: 2.5, fly: false, ground: true, walk: 0, lean: 0, roll: 0, jumpT: 0, tilt: 0 }; const keys = {}, stick = { x: 0, y: 0 }, camP = v3(0, 4, 70); let cd = 4.6;
const PLACES = [{ n: 'The loft', d: 'Your place. Bring the relics here', c: '#ffb060', p: [LOFT.x + 14, LOFT.y + .1, LOFT.z], y: Math.PI / 2 }, { n: 'Halo Plaza', d: 'Chrome, screens and the tower', c: '#7fe8ff', p: [-34, .15, 40], y: -.62 }, { n: 'Glass Garden', d: 'Blue pillars to hop across', c: '#3f8cff', p: [-P, .15, -50], y: 0 }, { n: 'The pier and the wheel', d: 'South shore', c: '#ffffff', p: [-168, .15, 306], y: Math.PI }, { n: 'Blue Hour Park', d: 'Trees, benches and a quiet night view', c: '#698fff', p: [-252, .15, -219], y: 0 }, { n: 'The Warren', d: 'Walled city: alleys, lifts and a railway through the flats', c: '#ff5f7a', p: [-294 - 26, .15, 132], y: Math.PI }, { n: 'Lower Warren', d: 'Food stalls and flats, eight floors down', c: '#ffb04a', p: [-252, -23.8, 171], y: 0, down: true }, { n: 'Roof of the Warren', d: '186 metres up. Take the lift back down', c: '#ff9a5a', p: [-287.5, 186.3, 181], y: .6 }, { n: 'PRISM', d: 'Mega mall: eight floors, escalators and an open atrium', c: '#ff6fd0', p: [MALL.x, .15, MALL.z + 78], y: 0 }, { n: 'Roof of PRISM', d: 'Pools and gardens, 48 metres up', c: '#c0a0ff', p: [MALL.x + 42.2, 48.2, MALL.z + 1], y: Math.PI / 2 }, { n: 'Top of the Halo', d: '158 metres up', c: '#ffd21a', p: [0, 158.3, 11], y: Math.PI }, { n: 'The Pit', d: 'Fights in a cage, under the street', c: '#ff7a3c', p: [PIT.x - 31, B1 + .05, PIT.z], y: -Math.PI / 2, down: true }];

/* ---------- input ---------- */
const sway = { k: +store.get('sway', 1) || 0 }; // how much your head moves in first person
const locked = () => document.pointerLockElement === canvas; let drag = null, sens = store.get('sens', 1), inv = store.get('inv', false);
const turn = (dx, dy) => { if ((dx || dy) && xeno?.active) xeno.aim.looked(dx, dy); pl.yaw -= dx * .0023 * sens; pl.pitch = clamp(pl.pitch - dy * .0021 * sens * (inv ? -1 : 1), -1.45, 1.4); };
canvas.addEventListener('pointerdown', e => { if (isIdle(mode)) return setMode('play'); if (mode !== 'play') return; if (gang?.film && e.pointerType === 'touch') gang.skip(); if (glitch?.film && e.pointerType === 'touch') glitch.skip(); if (runs.film && e.pointerType === 'touch') runs.skip(); if (poss?.film && e.pointerType === 'touch') poss.skip(); if ((xeno?.film || xeno?.scene) && e.pointerType === 'touch') xeno.skip(); drag = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t0: performance.now() }; canvas.focus(); if (e.pointerType === 'mouse' && !locked()) { try { canvas.requestPointerLock()?.catch?.(() => { }); } catch { } } try { canvas.setPointerCapture(e.pointerId); } catch { } });
canvas.addEventListener('pointerup', e => { if (xeno?.active && e.pointerType === 'touch' && drag?.id === e.pointerId && performance.now() - drag.t0 < 260 && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 12) xeno.aim.tap(e.clientX, e.clientY); });
let rolled = 0, rolledAt = 0; const roll = e => { const n = performance.now(); if (n - rolledAt > 400) rolled = 0; rolled += e.deltaMode ? e.deltaY * 40 : e.deltaY; if (Math.abs(rolled) < 50 || n - rolledAt < 220 && rolledAt) return; rolledAt = n; xeno.target(Math.sign(rolled)); rolled = 0; }; // the wheel changes the target in a fight
canvas.addEventListener('pointermove', e => { if (mode !== 'play') return; if (locked()) turn(clamp(e.movementX, -160, 160), clamp(e.movementY, -160, 160)); else if (drag?.id === e.pointerId) { const k = e.pointerType === 'mouse' ? 1.6 : 2.6; turn((e.clientX - drag.x) * k, (e.clientY - drag.y) * k); drag.x = e.clientX; drag.y = e.clientY; } });
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, () => { drag = null; xeno?.press(false); }); addEventListener('wheel', e => { if (mode === 'play' && xeno?.active && !openSheet()) roll(e); }, { passive: true }); canvas.addEventListener('wheel', e => { if (xeno?.active) return; cd = clamp(cd + e.deltaY * .004, 2.4, 14); }, { passive: true });
const mouseCode = b => mode === 'play' ? mouseFor(b, place()) : '';
canvas.addEventListener('contextmenu', e => { if (mouseCode(2)) e.preventDefault(); });
addEventListener('mousedown', e => { const c = e.target === canvas && !openSheet() && mouseCode(e.button); if (!c) return; if (e.button) e.preventDefault(); const src = 'Mouse' + e.button; if (focus.prompt && focus.key(mouseFor(e.button, 'fight'))) return; if (!battle.active && !heat?.deal) pressed(c, { repeat: false, target: canvas, preventDefault() { } }, src); });
addEventListener('mouseup', e => { if (e.button > 2 && held.has('Mouse' + e.button)) e.preventDefault(); releaseRunKey('Mouse' + e.button); }); // or the browser would go back a page
const grounded = () => bounty?.jam > 0 && !xeno?.active && !swimming && (hint(`Your float pack is knocked out for ${Math.ceil(bounty.jam)} s.`, 1.2), true); // see js/bounty.js
const act = { KeyB: () => timeLapse(), modes: () => { modeHold.t = 0; }, KeyK: () => toggleConga(), KeyU: startChannel, KeyJ: toggleRace, Enter: () => club && !ride ? toggleBattle() : sheet('loftS'), KeyY: () => toggleTag(), Space() { if (bounty?.stun > 0) return; if (mach?.run) return mach.leap(); if (surfaceRun) return releaseSoles(true); if (sitting) return stand(); if (pl.fly || (ride && !pl.ground)) return; if (race.waiting || moves.jump()) { if (!race.waiting && pl.v.y > 6) sprung(); pl.jumpT = t; return; } if (pl.ground) { sprung(); pl.v.y = 6.4; pl.ground = false; pl.jumpT = t; } else if (!roofs.active && !(xeno?.active && xeno.later(() => setFly(true))) && !grounded()) setFly(true); }, KeyF() { if (mach?.run) return mach.leap(true); if (roofs.active) { race.stop(); hint('You leave the run. Your float pack is back.', 2.5); } ride ? getOff() : !pl.fly && grounded() || setFly(!pl.fly); }, KeyV() { mode === 'drift' ? nextDrift() : setFirstPerson(!first); }, KeyZ() { sitting ? stand() : quickTurn() || sit(); }, spin() { quickTurn(true); }, KeyX() { if (useFocus() || heat.active) return; if (!race.active) setTiming((sitting ? { slow: 'normal', normal: 'fast', fast: 'slow' } : { normal: 'slow', slow: 'fast', fast: 'normal' })[timing]); }, KeyE() { if (!bounty?.look()) use(); }, KeyR() { tune(1); }, KeyQ() { quickTurn() || tune(-1); }, BracketLeft() { skip(-1); }, BracketRight() { skip(1); }, KeyO() { setDisplay(!display); }, KeyL() { setEndless(!endless); }, KeyM() { sheet('mapS'); }, KeyH() { sheet('menuS'); }, KeyT() { skyHeld(); }, KeyG() { nextPic(); }, KeyN() { snd.mute(!snd.muted); hint(snd.muted ? 'Sound off' : 'Sound on', 1.6); }, KeyI() { setMode(mode === 'wheel' ? 'play' : 'wheel'); }, KeyP() { mode === 'drift' ? setMode('play') : startDrift(); } };
// Every key and mouse button first becomes the code the game knows it by, see binds.js. held remembers which one it became.
const held = new Map(), place = () => xeno?.active ? 'fight' : hunted() ? 'hunt' : 'city';
const hold1 = (src, c) => { if (held.has(src) && held.get(src) !== c) letGo(src); held.set(src, c); keys[c] = true; };
const letGo = src => { const c = held.get(src); if (c === undefined) return; held.delete(src); keys[c] = [...held.values()].includes(c); };
const listed = e => e.target.closest?.('select'); // an open list gives the keys to one of its options
addEventListener('keydown', e => {
  if (mode === 'title' || e.ctrlKey || e.metaKey || e.altKey) return; const open = document.querySelector('.sheet:not([hidden])');
  if (open) {
    if (e.code === 'Tab') return trapTab(open, e);
    if (e.code === 'Escape') return backSheet();
    if (e.target.tagName === 'OPTION') return; // Esc closes the list, not the page
    if (e.target.matches?.('#playlistLink,#roomBox input') && e.code !== 'Escape') return; const c = /^(Space|Enter|NumpadEnter|Arrow)/.test(e.code) || e.target.tagName === 'SELECT' ? '' : codeFor(e.code, place());
    if ((c === 'KeyM' && open.id === 'mapS') || (c === 'KeyH' && open.id === 'menuS')) closeSheets(); return;
  }
  if (!e.repeat && focus.prompt && focus.key(codeFor(e.code, 'fight'))) return; // a dodge comes before anything else
  if (mode === 'play' && !battle.active && !heat?.deal && e.target.tagName !== 'BUTTON' && listed(e) !== $('station') && keyUsed(e.code)) e.preventDefault(); // Slash and the like would open the browser's search
  pressed(e.repeat && held.has(e.code) ? held.get(e.code) : codeFor(e.code, place()), e, e.code);
});
// c: the code the game knows. src: the key or button really pressed.
// Sky: tap for the next sky, hold to go through the centuries. tap: what a tap does if not that (a controller in a club).
const skyHold = { t: -1, tap: null };
function skyHeld(tap = nextSky) { if (mode !== 'play') return tap(); if (skyHold.t < 0) { skyHold.t = 0; skyHold.tap = tap; } }
// Sink: held with your feet on the ground and nothing going on, it opens the dance battle or the heists and deliveries.
const sinkHold = { t: 0, ok: false };
// Held on the ground: a short list of the games of the year you are in.
const modeHold = { t: -1 };
function holdModes(dt) {
  const m = modeHold; if (m.t < 0) return; if (openSheet() || xeno.active || battle.active || race.active || fadeFn) { m.t = -1; return; }
  if (!(keys.modes || padHeld('modes'))) { m.t = -1; return; } if ((m.t += dt) < .35) return; m.t = -1;
  if (!ride && !swimming && !sunk && !eras.on && !tied() && !hunted() && (pl.fly || !pl.ground)) return hint('Land first, then hold it again to see the games of this year.', 3);
  questMenu();
}
// The same list from the button at the top, also while you fly.
function questMenu() {
  if (eras.on) return hint('The years are still going by.', 2); if (tied() || hunted()) return hint(BUSY, 3); if (ride) return hint('Get off the train first.', 2.5); if (swimming || sunk) return hint('Come out of the water first.', 2.5);
  sheet('modesS');
}
// Games by tab: words, what they are, the years they are in (all if left out), what starts them, and where they cannot start. In 2602 only the places under the street and in the Warren still play music.
const GAMES = {
  'Jobs': [
    ['Bounty pursuit', 'Somebody possessed, or a Goon, runs over the roofs. Bring them in', [-1, 0], () => toggleBounty(), () => below || club || inMall(pl.p) || inWarren(pl.p)],
    ['Stolen cores', 'Chase down three to five runners before what they stole blows up', [1], () => toggleCores()],
    ['Guard the scavengers', 'Nine crates out of the old mall', [1], () => toggleFight()],
    ['Run packages', () => goons.on ? 'For the Goons. The police will want what you carry' : 'A courier shift against the clock', null, () => lootHome('shift'), () => below || club],
    ['Relics and the loft', 'Nine relics to steal, and what the credits buy', null, () => sheet('loftS')],
    ['Go to the loft', 'Your place up on the roof, and what you brought home', null, () => lootHome('go'), () => heat.busy() || Math.hypot(pl.p.x - LOFT.x, pl.p.z - LOFT.z) < 16 && pl.p.y > LOFT.y - 2]
  ],
  'Fights': [
    ['The Goons', () => standings(store).open ? 'Call the Goons in the Warren' : 'Reach the Pit top 3 to challenge the Goons', [-1, 0, 1], () => toggleGoons(), () => !standings(store).open],
    ['The house fight', 'The Goons in their own club, CA$H ONLY. From 150 credits', [-1, 0, 1], () => toggleHouse()],
    ['Invasion', 'Defend the city from what comes through', [-1, 0], () => toggleRaid(), () => below || club || inMall(pl.p) || inWarren(pl.p)],
    ['Possessed club', 'Get out, then knock it out of them', [0, 1], () => togglePossession()],
    ['Siege of the Warren', 'Hold off six waves. 345 credits', [1], () => toggleSiege()],
    ['Rift siege', 'Shut five rifts, then a boss at the Halo', [1], () => toggleRifts()],
    ['Call Glitch', () => crystal.full ? 'Your dimension crystal is full. Stand in the open and he comes' : `Your dimension crystal is ${crystal.percent}% full. Drain somebody to fill it`, null, () => crystal.call(), () => !gear.crystal],
    ['Dance battle', 'Copy the moves on the beat', null, () => toggleBattle(), () => eras.to === 1 && !club]
  ],
  'The Pit': [
    ['One on one', 'Take the next place on the list', null, () => enterPit('duel')],
    ['Survival', 'Endless waves of the possessed, and bosses', null, () => enterPit('survival')],
    ['Free for all', 'You and five others in the cage', null, () => enterPit('all', 5)],
    ['Bet on a fight', 'Two of them fight, you watch and bet', null, () => sheet('betS')]
  ],
  'Races': [
    ['Jetpack race', 'Rings all over the city', null, () => toggleRace()],
    ['Roof run', 'Over the roofs on foot', null, () => startRoof([...ROUTES].sort((a, b) => Math.hypot(a.ring[0] - pl.p.x, a.ring[1] - pl.p.z) - Math.hypot(b.ring[0] - pl.p.x, b.ring[1] - pl.p.z))[0])],
    ['Sewer run', 'Through the tunnel at full speed', null, () => startChannel()]
  ],
  'Tag': [
    ['City tag', 'Four flyers, one of them it', null, () => toggleTag()],
    ['Warren tag', 'Four of you, only in the alleys of the Warren', null, () => startAlleys(false)],
    ['Warren tag on foot', 'The same without flying: run, jump and climb', null, () => startAlleys(false, true)],
    ['Warren manhunt', 'Four to six flyers look for you. Run and hide', null, () => startAlleys(true)],
    ['Manhunt on foot', 'Nobody flies, neither they nor you', null, () => startAlleys(true, true)]
  ]
};
// One tab at a time and only names in it. What a game is stands below the list, for the one you are on. It opens on the last one you started.
const games = { tab: 'Jobs', last: {}, list: () => Object.keys(GAMES).filter(t => games.of(t).length), of: t => GAMES[t].filter(([, , when, , not]) => !(when && !when.includes(eras.to) || not?.())),
  show(tab = games.tab, tabFocus) {
    const tabs = games.list(); games.tab = tabs.includes(tab) ? tab : tabs[0]; const l = games.of(games.tab), on = Math.max(0, l.findIndex(g => g[0] === games.last[games.tab]));
    $('modesS').querySelector('h2').textContent = 'Quests in ' + YEARS[eras.to]; $('modesTabs').innerHTML = tabs.map(t => `<button role="tab" aria-controls="modesBody" aria-selected="${t === games.tab}" tabindex="${t === games.tab ? 0 : -1}" data-tab="${t}">${t}</button>`).join('');
    $('modesBody').innerHTML = l.map(g => `<button data-game="${g[0]}">${g[0]}</button>`).join(''); games.tell(l[on]); (tabFocus ? $('modesTabs').querySelector('[aria-selected=true]') : $('modesBody').children[on]).focus();
    const k = i => pad.label(i, true); $('modesKeys').textContent = document.body.classList.contains('padnav') ? `${k(0)} start  \u00b7  ${k(4)} ${k(5)} tabs  \u00b7  ${k(1)} close` : '';
  },
  tell(g) { if (g) { games.last[games.tab] = g[0]; $('modesInfo').textContent = typeof g[1] === 'function' ? g[1]() : g[1]; } },
  step(d, tabFocus) { const t = games.list(); games.show(t[(t.indexOf(games.tab) + d + t.length) % t.length], tabFocus); },
  get: e => { const b = e.target.closest?.('[data-game]'); return b && GAMES[games.tab].find(g => g[0] === b.dataset.game); } };
for (const ev of ['focusin', 'pointerover']) $('modesBody').addEventListener(ev, e => games.tell(games.get(e)));
$('modesTabs').onclick = e => { const b = e.target.closest('[data-tab]'); if (b) games.show(b.dataset.tab); };
$('modesS').addEventListener('keydown', e => {
  const x = { ArrowLeft: -1, ArrowRight: 1 }[e.code], y = { ArrowUp: -1, ArrowDown: 1 }[e.code]; if (!x && !y) return; e.preventDefault(); if (x) return games.step(x, e.target.closest('[role=tab]'));
  const l = [...$('modesBody').children], at = l.indexOf(document.activeElement); l[at < 0 ? 0 : (at + y + l.length) % l.length]?.focus();
});
function holding(dt) {
  holdModes(dt);
  const s = skyHold, d = sinkHold, open = openSheet(); if (mode !== 'play') { s.t = -1; d.ok = false; return; }
  if (s.t >= 0) { if (open || xeno.active || battle.active) s.t = -1; else if (!(keys.KeyT || padHeld('sky'))) { s.t = -1; s.tap(); } else if ((s.t += dt) >= .5) { s.t = -1; timeLapse(); } }
  const still = pl.ground && !pl.fly && !sitting && !swimming && !open && !fadeFn && !xeno.active && !battle.active && !race.active && !hunted() && !mach.on && Math.hypot(pl.v.x, pl.v.z) < 1.5;
  if (!(keys.KeyC || padHeld('down'))) { d.t = 0; d.ok = still; } else if (!still) d.ok = false; else if (d.ok && (d.t += dt) >= .6) { d.ok = false; act.Enter(); }
}
function pressed(c, e, src) {
  const once = !e.repeat;
  if (mode === 'channel') {
    if (once && ['KeyU', 'Escape'].includes(c)) setMode('play');
    else if (once && c === 'Enter') channel.reset();
    else if (once && c === 'KeyN') act.KeyN();
    else if (once && c === 'KeyL') act.KeyL();
    else hold1(src, c);
    if (/^(Arrow|Space|Enter)/.test(src)) e.preventDefault();
    return;
  }
  if (runs.film) { if (once && ['Space', 'Enter', 'Escape', 'KeyE'].includes(c)) runs.skip(); if (/^(Space|Arrow|Enter)/.test(src)) e.preventDefault(); hold1(src, c); return; }
  if (glitch?.film) { if (once && ['Space', 'Enter', 'Escape', 'KeyE'].includes(c)) glitch.skip(); if (/^(Space|Arrow|Enter)/.test(src)) e.preventDefault(); hold1(src, c); return; }
  if (gang?.film) { if (once && ['Space', 'Enter', 'Escape', 'KeyE', 'KeyF'].includes(c)) gang.skip(); if (/^(Space|Arrow|Enter)/.test(src)) e.preventDefault(); hold1(src, c); return; }
  if (poss?.film) { if (once && ['Space', 'Enter', 'Escape', 'KeyE'].includes(c)) poss.skip(); e.preventDefault(); hold1(src, c); return; }
  if (xeno?.film || xeno?.scene) { if (once && ['Space', 'Enter', 'Escape'].includes(src)) xeno.skip(); if (/^(Space|Arrow|Enter)/.test(src)) e.preventDefault(); hold1(src, c); return; }
  if (battle.active) { // the arrows are your moves now
    const lane = /^Arrow/.test(src) ? LANES[src] : LANES[c];
    if (lane !== undefined) { e.preventDefault(); if (once) battle.step(lane); }
    else if (once && ['Enter', 'Escape'].includes(c)) { e.preventDefault(); toggleBattle(); }
    else if (once && ['KeyV', 'KeyN', 'KeyM', 'KeyH', 'KeyG'].includes(c)) act[c]();
    return;
  }
  if (heat?.deal) { // someone wants an answer
    const yes = codeFor(src, 'city') === 'KeyE', no = src === 'Escape' || codeFor(src, 'city') === 'KeyQ';
    if (once && (yes || no)) { heat.answer(yes); return; }
    if (heat.frozen) return;
  }
  if (bets?.on && c !== 'Escape') { const f = codeFor(src, 'city'); if (once && ['KeyE', 'KeyQ', 'Enter', 'Space'].includes(f)) bets.choose(f !== 'KeyQ'); if (['KeyE', 'KeyQ', 'Enter', 'Space'].includes(f)) e.preventDefault(); return; }
  if (mode === 'play' && !xeno?.active && (house?.asking || glitch?.asking || rivals?.asking || goons?.asking || ideas?.on && (ideas.here || $('hatchAction').hidden))) { const o = house?.asking ? house : glitch?.asking ? glitch : rivals?.asking ? rivals : goons?.asking ? goons : ideas, f = codeFor(src, 'city'); if (f === 'KeyE' || f === 'KeyQ') { if (once) o.choose(f === 'KeyE'); return; } }
  if (trouble?.asking && !xeno.active) { const yes = codeFor(src, 'city') === 'KeyE'; if (yes || codeFor(src, 'city') === 'KeyQ') { if (once) trouble.choose(yes); return; } }
  if (quest()?.asking && !xeno.active) { const yes = codeFor(src, 'city') === 'KeyE'; if (yes || codeFor(src, 'city') === 'KeyQ') { if (once) quest().choose(yes); return; } }
  if (mode === 'play' && quest()?.armed && !xeno.active) { const o = quest(), f = codeFor(src, 'fight'); if (f === 'KeyB') { o.blast(); return; } if (f === 'KeyT' && o.hunting) { if (once) o.second(); return; } if (f === 'KeyR' && o.next) { if (once) o.next(); return; } } // the same keys as in a fight
  if (xeno?.beckon > 0 && codeFor(src, 'fight') === 'KeyU') { if (once) callOut(); return; }
  const dose = SUPPLIES.find(s => s.id === c); if (dose) { if (once && mode === 'play') shop.take(dose.id); return; }
  if (once && c === 'ShiftLeft' && mode === 'play' && !keys[c]) {
    keyRun.press(performance.now());
  }
  if (xeno?.active) { // your hands are busy
    const move = FIGHT[c]; if (/^(Space|Arrow|Enter|Numpad)/.test(src)) e.preventDefault();
    if (c === 'KeyX') { if (once) useFocus(); return; }
    if (move) { if (once) move === 'leave' ? toggleFight() : xeno[move](); }
    else if (once && (c === 'Space' ? !xeno.swinging : ['KeyF', 'KeyV', 'KeyN', 'KeyM', 'KeyH', 'KeyO'].includes(c))) act[c]();
    hold1(src, c); return;
  }
  if (listed(e) === $('station')) { if (src === 'Escape' && e.target.tagName !== 'OPTION') canvas.focus(); return; }
  const digit = /^(?:Digit|Numpad)(\d)$/.exec(c);
  if (digit) { if (once) pickStation(+digit[1]); return; }
  if (isIdle(mode) && !(mode === 'drift' && c === 'KeyV') && !['KeyI', 'KeyP', 'KeyT', 'KeyR', 'KeyQ', 'KeyN', 'KeyG', 'BracketLeft', 'BracketRight'].includes(c)) { setMode('play'); return; }
  if (e.target.tagName === 'BUTTON' && (src === 'Space' || src === 'Enter')) return; if (/^(Space|Arrow|Enter|NumpadEnter)/.test(src)) e.preventDefault();
  if (once) act[c]?.(); hold1(src, c);
}
addEventListener('keyup', e => releaseRunKey(e.code)); addEventListener('blur', () => { keyRun.reset(); padRun.reset(); touchRun.reset(); streetDash.left = 0; held.clear(); skyHold.t = modeHold.t = -1; skyHold.on = sinkHold.ok = false; for (const k in keys) keys[k] = false; xeno?.press(false); for (const k of ['blast', 'tower']) xeno?.hold(k, false); });
/* Sitting down. While seated, time can run slow, normal or fast. Moving, jumping, dancing or travelling stands you up. */
/* On your feet the same three speeds are bullet time and sloth time: only the city changes, you move and fly as always. */
const PACE = { slow: .2, normal: 1, fast: 9 }, TIMING = { slow: 'Slow time', normal: 'Normal time', fast: 'Fast time' }, ROAMING = { slow: 'Bullet time. The city all but stops around you.', normal: 'Normal time', fast: 'Sloth time. The city races past you.' };
let roam = 'normal'; // the speed chosen on foot. It comes back when you stand up
let sitting = false, timing = 'normal', pace = 1, dangle = false, perch = null, resting = null, spotAge = 0;
const streaking = () => streak.k > .1;
function setTiming(id, quiet) {
  timing = id;
  for (const b of document.querySelectorAll('[data-time]')) b.setAttribute('aria-pressed', String(b.dataset.time === id));
  if (!sitting) roam = id;
  for (const [k, sat, up] of [['slow', 'Slow', 'Bullet time'], ['fast', 'Fast', 'Sloth time']]) document.querySelector(`[data-time=${k}]`).textContent = sitting ? sat : up;
  $('standUp').hidden = !sitting; $('timePanel').hidden = !sitting && id === 'normal';
  if (!quiet) hint((sitting ? TIMING : ROAMING)[id], 2.2);
}
// A bench, chair or ledge close enough to use. Looked up a few times a second.
const seatHere = () => pl.fly || !pl.ground || sitting || race.active ? null : ride ? W.seatNear(ride.local) : W.seatNear(pl.p) || (club ? null : W.ledgeNear(pl.p));
function sit(at = seatHere()) {
  if (mode !== 'play' || race.active || fadeFn || (!pl.ground && !pl.fly)) return;
  closeSheets();
  sitting = true; danceOn = false; pl.v.set(0, 0, 0);
  // Legs hang down where the floor drops away in front: a roof edge, a platform, a bench.
  const x = pl.p.x + Math.sin(pl.face) * .75, z = pl.p.z + Math.cos(pl.face) * .75;
  dangle = !!at || pl.fly || W.floor(x, z, pl.p.y) < pl.p.y - .35;
  if (at) { // held in place on the seat until you stand up again where you came from
    perch = { at: v3(at.x, at.y - .075, at.z), from: (ride ? ride.local : pl.p).clone(), feet: !at.ledge };
    pl.face = at.a + (ride ? ride.a : 0); (ride ? ride.local : pl.p).copy(perch.at);
    if (at.ledge || at.shell) { pl.yaw = at.a + Math.PI; pl.pitch = at.ledge ? -.16 : 0; snapCam(); } // look out over the drop, or out of an egg chair
  }
  setTiming(roam, true); $('timePanel').hidden = false; $('sitButton').firstChild.textContent = 'Stand up'; $('t-sit').textContent = 'Stand';
  tip('sit', say3('Choose how fast time runs above. Move to stand up.', `${key('focus')} changes time: slow, normal or fast. Move to stand up.`, `${btn('focus')} changes time: slow, normal or fast. Move to stand up.`), 6);
}
function stand() {
  if (!sitting) return;
  sitting = false; resting = null; spotAge = 0; setTiming(roam, true);
  if (perch) { pl.p.copy(perch.from); ride?.local.copy(perch.from); perch = null; }
  $('sitButton').firstChild.textContent = 'Sit down'; $('t-sit').textContent = 'Sit';
}
$('t-sit').addEventListener('pointerdown', () => { if (xeno?.active) { kicking = true; xeno.kick(); } }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) $('t-sit').addEventListener(n, () => kicking = false); $('sitButton').onclick = $('t-sit').onclick = () => xeno?.active ? 0 : sitting ? stand() : (closeSheets(), quickTurn() || sit());
$('standUp').onclick = stand;
for (const b of document.querySelectorAll('[data-time]')) b.onclick = () => { setTiming(b.dataset.time); canvas.focus(); };
function setFly(f) {
  if (f && xeno?.active && xeno.kind === 'pit') return hint('No flying in the Pit.', 2); if (f && (tag.foot || hunt?.foot)) return hint('Nobody flies in this one. Jump, or run at a wall to climb it.', 2.5); stand(); if (!f && tag.active && !tag.foot) return hint('Stay in the air! ' + say3('End the game from the menu.', `${key('tag')} ends the game.`, btn('tag') ? `${btn('tag')} ends the game.` : 'End the game from the menu.'), 2.5); if (!f && race.active && !xeno.active && !hunt.active) race.stop(); pl.fly = f; if (f) { pl.v.y = Math.max(pl.v.y, 3.5); pl.ground = false; tip('fly', say3('Flying. Look where you want to go and push the stick.', `Flying. ${key('forward')} goes where you look, ${key('up')} rises, ${key('down')} sinks, ${key('run')} boosts, ${key('use')} dances.`, `Flying. Push forward to go where you look. ${btn('up')} rises, ${btn('down')} sinks, ${btn('run')} boosts, ${btn('use')} dances.`)); } $('t-fly').classList.toggle('on', f); }
let basement, below = false;
/* The super time lapse. B goes on to the next era, the menu picks one. Nothing is cut: you stand in it while the years go by. */
function timeLapse(way = eras.to === 0 ? 1 : eras.to === 1 ? -1 : 0) {
  if (mode !== 'play' || fadeFn || launch) return;
  if (eras.on) return hint('The years are still going by.', 2);
  if (way === eras.to) return hint(`You are in ${YEARS[way]} already.`, 2);
  if (race.active) return hint(xeno.active ? `Finish the fight first, or ${say3('tap Leave', 'press ' + key('leave'), 'press ' + btn('leave'))} to leave it.` : 'Finish the race first.', 2.5);
  if (loot.mode === 'shift') return hint('Finish the job first.', 2.5);
  if (ride) return hint('Get off the train first. Time passes out in the streets.', 3);
  if (below || pl.p.y < -3 && inWarren(pl.p)) return hint('Go up to the street first. Little changes down here.', 3);
  if (swimming || sunk) return hint('Come out of the water first. It may not be here much longer.', 3);
  if (conga.active) endConga(); flyer.gone();
  if (eras.to === 0) skyHome = skyI;
  if (!eras.go(way)) return;
  selectSky(way ? 3 : skyHome, false); store.set('mergedSky', skyHome); markEra();
  hint(calm ? 'Time passes.' : 'Days, then years. Stay and watch.', 3);
}
function markEra() { for (const b of document.querySelectorAll('[data-era]')) b.setAttribute('aria-pressed', String(+b.dataset.era === eras.to)); document.body.dataset.era = eras.to; }
let yearT = 0, worn = 0; // the era people are dressed for
function passTime(dt) {
  const here = eras.update(dt, mode === 'play' && !below && !ride && !pl.fly ? pl.p : null, cam.position), box = $('year');
  city.sky.material.uniforms.uWorld.value = now2002 + eras.drift;
  if (worn !== eras.to && eras.part > .5) dressCrowds(worn = eras.to); // unseen, as the years rush by
  if (eras.on) { yearT = 3.4; box.firstChild.textContent = eras.year; box.lastChild.textContent = NAMES[eras.to]; } else if (yearT > 0) yearT -= dt;
  box.classList.toggle('on', yearT > 0 && mode === 'play');
  if (!here) return;
  mapImg = null; G.uTall.value?.dispose(); G.uTall.value = tallMap(city.world); // reflections follow the new roofs
  hint(eras.to > 0 ? '2602. The sea has gone and so have most of us. Those who stayed live in the Warren and under it.' : eras.to < 0 ? '1982. Opening year. Everything is new and nobody has moved in.' : 'Back in 2002.', 7);
}
for (const b of document.querySelectorAll('[data-era]')) b.onclick = () => { closeSheets(); timeLapse(+b.dataset.era); canvas.focus(); };
const inTunnels = () => mode === 'play' ? below : drifting('underground');
const ahead = (root, home) => { const at = rd.getRenderTarget(); rd.setRenderTarget(rt); rehearse(); const p = rd.compileAsync(root, cam, home).catch(() => { }); rd.setRenderTarget(at); return p; };
// Everything that used to be got ready the moment you first saw it: the clubs with their crowds, you in their light, and B1.
async function warmUp() {
  const you = new THREE.Group(); for (const env of [CLUBS[0].env, basement?.env]) if (env) you.add(new THREE.Mesh(heroMesh.geometry, heroMat(env, pose, ghost)));
  openBasement(); await Promise.all([ahead(scene, scene), ahead(you, scene), basement.warm]); await wait();
  if (mode === 'title') { const at = rd.getRenderTarget(); rd.setRenderTarget(rt); rd.render(basement.scene, cam); rd.setRenderTarget(at); } // and its pictures onto the card
  await sculpt(wait); await assemble(); const den = new THREE.Group(), pack = BEASTS.map(k => summon(k)); if (built()) for (const coat of ['law', 'wild']) pack.push(...ROBOTS.map(k => summon(k, coat))); for (const b of pack) den.add(b.mesh); await ahead(den, scene); pack.forEach(dismissed);
}
function openBasement() {
  if (basement) return;
  basement = buildBasement(warren.lower); basement.world.extra = deckFloor; cash.build(basement.scene, basement.world);
  basement.warm = ahead(basement.scene, basement.scene); // get its shaders ready before you reach the bottom of the stairs
  basement.club = {id:'sump', folk:basement.folk, inside:p=>basement.inside(p), name:'SUMP / B1', env:basement.env, djSpot:v3(0,basement.y,-12)};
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
// Halfway down a stair or lift shaft in the Warren the city and B1 swap places. Nothing outside the shaft is in view there.
function cross(down, lock) {
  openBasement();
  below = down; W = down ? basement.world : city.world; club = null;
  (down ? basement.scene : scene).add(hero, trail.m);
  $('basementButton').textContent = down ? 'Return to street' : 'Explore underground';
  if (down) { cueSewer(); if (!lock) tip('lower', 'The lower Warren. The market and the tunnels of B1 are at the very bottom.', 6); }
}
function shafts2(p) {
  if (ride || fadeFn || !warren.lower.shaftAt(p)) return;
  if (!below && p.y < -3.9) cross(true); else if (below && p.y > -3.6) cross(false);
}
/* The sea. sunk: the camera is under water and sees the ocean. swimming: the player is. The two change a moment apart. */
let ocean, sunk = false, swimming = false;
const underSea = (p, y) => !city.world.dry && p.y < y && openSea(p.x, p.z);
function seaLock(p) { // the sheet of water in the outfall, where the sea and B1 meet
  if (ride || fadeFn || Math.abs(p.x - PIPE.x) > 5 || Math.abs(p.z - PIPE.lock) > 14 || p.y > PIPE.floor + 9) return;
  const down = !below && p.z > PIPE.lock + .15; if (!down && !(below && p.z < PIPE.lock - .15)) return;
  if (!down && conga.active) endConga();
  cross(down, true); snd.splash(.22); uFin.drops.value = down && first && G.uDetail.value ? 1 : 0;
  if (down) tip('lock', 'Through the lock and into B1. SUMP is straight on and to the right.', 6);
  else { pl.fly = true; pl.ground = false; $('t-fly').classList.add('on'); tip('out', 'The old outfall. It opens into the sea, north of the city.', 6); }
}
function tide(dt) {
  const play = mode === 'play' && !ride, was = swimming; swimming = play && !below && underSea(pl.p, SEA - .5);
  const dip = play && !below && underSea(cam.position, SEA - .06); if (dip && !fadeFn) tip('sea', say3('Under water. Look where you want to swim. A lime buoy and a row of lime lamps on the north wall mark a way into B1.', `Under water. ${key('forward')} swims where you look, ${key('up')} rises, ${key('down')} sinks, ${key('run')} goes faster. Lime lamps on the north wall lead to a way into B1.`, `Under water. Push forward to swim where you look, ${btn('up')} rises, ${btn('down')} sinks. Lime lamps on the north wall lead to a way into B1.`), 9);
  if (swimming !== was && play && !below && Math.abs(pl.p.z - PIPE.lock) > 3) { const hard = clamp(Math.abs(pl.v.y) / 40, .12, .4); snd.splash(hard); if (swimming) { ocean.splash(pl.p); if (tag.active) race.stop(); } }
  if (sunk && !dip && !below && first && G.uDetail.value) uFin.drops.value = 1; // water runs off the visor
  sunk = dip; snd.deep(sunk); uFin.deep.value = lerp(uFin.deep.value, sunk && !calm ? 1 : 0, 1 - Math.exp(-dt * 4)); if (!sunk) uFin.deep.value = 0;
  if (sunk && hero.parent !== ocean.scene) ocean.scene.add(hero, trail.m); else if (!sunk && hero.parent === ocean.scene) (below ? basement.scene : scene).add(hero, trail.m);
  if (!ocean.ready && play && !below && openSea(pl.p.x, pl.p.z)) { ocean.ready = true; const at = rd.getRenderTarget(); rd.setRenderTarget(rt); rd.compileAsync(ocean.scene, cam).catch(() => {}); rd.setRenderTarget(at); } // before the first dive
  if (sunk) trail.m.visible = false; // bubbles instead
  if (sunk) ocean.update(dt, pace, t, cam.position, pl.p, pl.v, swimming, calm); else { ocean.sleep(); if (below && Math.abs(pl.p.x - PIPE.x) < 12) ocean.near(pl.p); }
}
/* Lifts: walk in and press E to pick a floor. */
let lift = null, liftFor = null;
const liftHere = () => ride ? null : warren.lifts.find(l => l.holds(pl.p)) || null, liftCall = () => { if (ride) return null; for (const l of warren.lifts) { const i = l.landing(pl.p); if (i >= 0) return [l, i]; } return null; };
function showLift() {
  const box = $('liftPanel'); box.hidden = !lift; if (!lift) { liftFor = null; return; }
  if (liftFor !== lift) { liftFor = lift; box.innerHTML = lift.stops.map((s, i) => `<button data-stop="${i}">${s.name}</button>`).reverse().join(''); for (const b of box.children) b.onclick = () => { lift?.send(+b.dataset.stop); canvas.focus(); }; }
  const goal = lift.want >= 0 ? lift.want : lift.moving ? lift.to : lift.at; for (const b of box.children) b.setAttribute('aria-pressed', String(+b.dataset.stop === goal));
}
/* Train roofs. They carry anyone who stands or sits on them. */
const decks = []; let deck = null;
function readDecks() {
  let n = 0; const next = () => decks[n] || (decks[n] = {});
  for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++, n++) { const d = next(); carriage(now2002, i, k, d); d.id = 'c' + i + k; d.top = d.y + 4; d.hw = 2.3; d.hl = 7.5; d.under = false; d.edge = 99; }
  for (let i = 0; i < OLD.trains; i++) for (let k = 0; k < OLD.perTrain; k++, n++) { const d = next(); oldCarriage(now2002, i, k, d); d.id = 'r' + i + k; d.top = d.y + OLD.roof + (d.under ? B1 : 0); d.hw = OLD.wide; d.hl = OLD.half; }
}
const onDeck = (d, x, z, pad = 0) => { const dx = x - d.x, dz = z - d.z, s = Math.sin(d.a), c = Math.cos(d.a); return Math.abs(dx * s + dz * c) < d.hl + pad && Math.abs(dx * c - dz * s) < d.hw + pad; };
function deckFloor(x, z, y) { let f = !below && mall && Math.abs(x - MALL.x) < 60 && Math.abs(z - MALL.z) < 60 ? mall.step(x, z, y) : -1e9; if (!below && wreck) f = Math.max(f, wreck.ground(x, z, y)); for (const d of decks) if (d.under === below && d.top <= y + .5 && d.top > f && Math.abs(d.x - x) < 9 && onDeck(d, x, z)) f = d.top; return f; }
// Moves the player with the roof under them, then finds out which roof that is now.
function rideDeck() {
  const was = deck && { ...deck }; readDecks();
  if (!was || ride) { deck = null; return; }
  const d = decks.find(q => q.id === was.id), turnBy = d.a - was.a, s = Math.sin(turnBy), c = Math.cos(turnBy);
  for (const p of perch ? [pl.p, perch.at, perch.from, camP] : [pl.p, camP]) { const x = p.x - was.x, z = p.z - was.z; p.x = d.x + x * c + z * s; p.z = d.z - x * s + z * c; p.y += d.top - was.top; }
  pl.yaw += turnBy; pl.face += turnBy;
  if (Math.hypot(d.x - was.x, d.z - was.z) > 60) { snapCam(); uFin.fade.value = Math.min(uFin.fade.value, .1); }
  if (d.under !== below) cross(d.under);
  if (d.id[0] === 'r') uFin.fade.value = Math.min(uFin.fade.value, clamp((d.edge - 1) / 9, 0, 1));
}
function findDeck() {
  const p = pl.p, held = deck; deck = null; if (ride || (pl.fly && !perch)) return;
  for (const d of decks) if (d.under === below && Math.abs(d.x - p.x) < 9 && onDeck(d, p.x, p.z, .15) && p.y > d.top - .5 && p.y < d.top + (held?.id === d.id ? 4 : .4)) { deck = { ...d }; tip('deck', 'Riding on the roof. Sit down with Z, or on the edge.', 5); return; }
}
// Bridges and portals only just clear a train, so nothing overhead knocks you off its roof.
const inBore = () => !!deck;
function useHatch(hatch) {
  const [x,z,u,v] = hatch;
  if (below) go([x,.15,z],Math.atan2(x,z));
  else go([u,B1,v],Math.atan2(u,v),'B1',true);
}
$('basementButton').onclick = () => {
  if (heat.busy()) return closeSheets();
  if (below) return go([0,.15,30],0);
  go([0,B1,32],0,'B1',true);
};
/* The party train. While riding, movement and camera run in the carriage's own space and are then moved to where it is. */
let partyCar, oldCar, ride = null, gang = null;
const openParty = () => { if (partyCar) return; partyCar = buildPartyCar(scene); gang = createTakeover(partyCar, { snd, hint: (...a) => hint(...a), soft: () => calm }); };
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
/* Walking on and off. The nearest stop has a berth: the train that stands there or is on its way in, and how far its doors are open. */
const berth = { kind: '', stop: null, train: -1, side: 1, open: 0, pose: {}, on: false }, KINDS = {
  city: { stops: STOPS, car: 'party', doors: DOORS, stay: STAY, wait: q => trainWait(now2002, q), find: q => nearestTrain(now2002, q.x, q.z), pose: (i, o) => carriage(now2002, i, PARTY, o) },
  metro: { stops: [METRO], car: 'party', doors: DOORS, stay: METRO.stay, wait: () => metro(now2002).due, find: () => metro(now2002).on ? 0 : -1, pose: (i, o) => { o.x = metro(now2002).x; o.y = METRO.y; o.z = METRO.z; o.a = Math.PI / 2; } },
  old: { stops: OLD_STOPS, car: 'old', doors: OLD_DOORS, stay: OLD_STAY, wait: q => oldWait(now2002, q), find: q => oldTrainAt(now2002, q.x, q.z, below), pose: (i, o) => oldCarriage(now2002, i, OLD.middle, o) }
};
const kindHere = () => ride.old ? 'old' : ride.metro ? 'metro' : 'city', turned = (p, a) => { const s = Math.sin(a), c = Math.cos(a), x = p.x; p.x = x * c + p.z * s; p.z = p.z * c - x * s; };
// On the boards of a platform: its u and v there.
function onPlatform({ kind, stop }) {
  if (!stop || ride) return null;
  const s = Math.sin(stop.turn), c = Math.cos(stop.turn), dx = pl.p.x - stop.x, dz = pl.p.z - stop.z, u = dx * c - dz * s, v = dx * s + dz * c;
  return Math.abs(u) < (kind === 'metro' ? 23 : 15) && v > stop.edge - .3 && v < 8.2 && Math.abs(pl.p.y - (below ? B1 : 0) - (kind === 'metro' ? 3.4 : stop.y)) < 1.4 ? { u, v } : null;
}
function findBerth(dt) {
  const was = berth.train + berth.kind, y = pl.p.y - (below ? B1 : 0); let near = 48, kind = '', stop = null;
  for (const k in KINDS) {
    if (ride ? k !== kindHere() : k === 'metro' ? !below : k === 'city' && below) continue;
    for (const q of KINDS[k].stops) { if (k === 'old' && !!q.under !== below) continue; const d = Math.hypot(q.x - pl.p.x, q.z - pl.p.z); if (d < near && (ride || Math.abs(y - (k === 'metro' ? 3.4 : q.y) - 4) < 11)) { near = d; kind = k; stop = q; } }
  }
  const set = KINDS[kind], train = !set || race.active || (blurred() && !ride) ? -1 : ride ? ride.train : set.find(stop); berth.on = false;
  if (!set || (train < 0 && !ride)) { berth.kind = ''; berth.stop = stop; berth.train = -1; berth.open = 0; return; }
  Object.assign(berth, { kind, stop, train }); const o = berth.pose; set.pose(Math.max(0, train), o); if (below) o.y += B1;
  if (was !== train + kind) berth.open = 0;
  const away = Math.hypot(o.x - stop.x, o.z - stop.z), s = Math.sin(stop.turn), c = Math.cos(stop.turn), here = away < .3 && mayBoard(set.wait(stop), set.stay), from = berth.open;
  berth.side = Math.sign(s * Math.cos(o.a) - c * Math.sin(o.a)); berth.open = slideTo(from, here, dt * pace);
  if (ride) { berth.on = true; if (from < .02 && berth.open >= .02 && kind !== 'metro') snd.chime(); return; }
  if (away > 75) return;
  // Someone is near the platform: get the real carriage ready and let it take the place of the plain one.
  if (set.car === 'party') openParty(); else oldCar ||= buildOldCar(scene);
  const car = set.car === 'party' ? partyCar : oldCar;
  dress(car, kind); berth.on = car.prepare(kind === 'old' ? '' : trainLook(), rd, cam, below ? basement.scene : scene, dt);
  if (!berth.on) { berth.open = 0; return; }
  if (from < .02 && berth.open >= .02) { if (kind !== 'metro') snd.chime(); if (onPlatform(berth)) hint(kind === 'old' ? 'Doors open. Walk in at the back of the middle carriage.' : 'Doors open. Walk in through the lime gates.', 3.5); }
  else if (onPlatform(berth) && berth.open < .02 && away > 1) tip('wait' + stop.name, 'Your train is coming in. Its doors open when it stops.', 4);
}
const dress = (car, kind) => car.attach(below ? basement.scene : scene, below ? basement.skins[kind === 'old' ? 1 : 0] : null);
// Through an open door, on or off, without a cut.
function doorways() {
  if (!berth.on || berth.open <= PASS || fadeFn || race.active || sitting) return;
  const { kind, stop, side, pose: o, train } = berth, { doors } = KINDS[kind];
  if (ride) { if (ride.local.x * side > stop.edge + .1) stepOff(); return; }
  if (pl.fly) return;
  const at = tmp.set(pl.p.x - o.x, pl.p.y - o.y, pl.p.z - o.z); turned(at, -o.a);
  if (at.x * side < 0 || at.x * side > stop.edge - .05 || at.y < -1 || at.y > 1.2 || !doors.spots.some(z => Math.abs(at.z - z) < doors.half)) return;
  const car = kind === 'old' ? oldCar : partyCar;
  ride = { train: kind === 'metro' ? -1 : train, metro: kind === 'metro', old: kind === 'old', car, look: kind === 'old' ? undefined : trainLook() };
  aboard(v3(at.x, Math.max(.02, at.y), at.z));
  for (const p of [camP]) { p.x -= o.x; p.y -= o.y; p.z -= o.z; turned(p, -o.a); } turned(pl.v, -o.a);
  if (kind === 'old') tip('old', `Rust Line. Next stop: ${nextOld(stop)}. ${say3('Fly', key('fly'), btn('fly'))} gets you off anywhere.`, 7);
  else { seen.delete('train'); tip('train', `Change the station and the carriage changes with it. ${say3('Fly', key('fly'), btn('fly'))} gets you off anywhere.`, 7); }
}
function stepOff() {
  const { a } = ride, o = berth.pose, name = berth.stop.name; leaveTrain(); turned(pl.v, a); turned(camP, a); camP.x += o.x; camP.y += o.y; camP.z += o.z;
  trail.cut(); danceOn = false; hint(name + '.', 2.5);
}
// From the ring up to the platform. A train is called so that it pulls in a few seconds later.
function goUp(kind, stop) {
  if (race.active || fadeFn) return;
  go([0, 0, 0], stop.turn, '', below);
  const put = fadeFn;
  flash(() => {
    put();
    const s = Math.sin(stop.turn), c = Math.cos(stop.turn), u = kind === 'old' ? oldDoor(OLD_STOPS.indexOf(stop)) : kind === 'metro' ? 2.5 : -2.5, v = kind === 'metro' ? 3.75 : kind === 'old' ? 3.4 : 4.5;
    if (kind !== 'city') { pl.yaw += .9; pl.face += .9; } // narrow platforms: look along them, not from inside the wall
    pl.p.set(stop.x + u * c + v * s, (kind === 'metro' ? B1 + 3.4 : stop.y) + .05, stop.z - u * s + v * c); snapCam();
    kind === 'old' ? hurryOld(now2002, stop) : kind === 'metro' ? callMetro(now2002) : callTrain(now2002, stop);
    if (kind === 'old') { openBasement(); oldCar ||= buildOldCar(scene); }
    else { openParty(); partyCar.warm(rd, cam, scene); }
    seen.delete('wait' + stop.name);
  });
}
function board(x = pl.p.x, z = pl.p.z, under = false) {
  if (race.active || fadeFn) return;
  closeSheets();
  flash(() => {
    changeLevel(under);
    openParty();
    ride = { train: under ? -1 : nearestTrain(now2002, x, z), metro: under, car: partyCar };
    partyCar.warm(rd, cam, scene);
    settle(-3.6);
    seen.delete('train'); tip('train', `Change the station and the carriage changes with it. ${say3('Fly', key('fly'), btn('fly'))} gets you off.`, 7);
  });
}
// Make the carriage that ride points to the player's surroundings.
function aboard(local) {
  stand();
  const { car } = ride;
  dress(car, kindHere());
  placeWagon();
  if (pl.fly) setFly(false);
  ride.sky ??= streetSky();
  Object.assign(ride, { x: wagon.x, a: wagon.a, local, club: { env: car.env, djSpot: v3(0, 0, 6.3) } });
  W = car.world; danceOn = false; deck = null;
  $('trainButton').textContent = $('oldButton').textContent = 'Get off the train';
  trail.cut();
}
// Stand the player in its aisle, out of a fade.
function settle(z) {
  aboard(v3(0, .02, z)); pl.v.set(0, 0, 0); pl.pitch = -.04; pl.yaw = Math.PI + ride.a; pl.face = ride.a;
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
    tip('old', `Rust Line. Next stop: ${nextOld(stop)}. ${say3('Fly', key('fly'), btn('fly'))} gets you off.`, 7);
  });
}
const upstairs = stop => !stop.py && !stop.under; // the ring is on the street below the platform
const nextOld = stop => OLD_STOPS[(OLD_STOPS.indexOf(stop) + 1) % OLD_STOPS.length].name;
// In and out of the ground: the carriage stays the same and the world around it changes in the dark of the portal.
function throughPortal() {
  if (wagon.under) openBasement(); // not built yet if you walked aboard
  below = wagon.under;
  const to = below ? basement.scene : scene;
  to.add(hero, trail.m); dress(ride.car, 'old');
  if (below) cueSewer();
  $('basementButton').textContent = below ? 'Return to street' : 'Explore underground';
  hint(below ? 'Under the city now. Next stop: B1.' : 'Back in the open, on the east shore.', 4);
}
function leaveTrain() {
  if (!ride) return;
  gang?.stop(); ride = null; W = below ? basement.world : city.world; club = null; partyCar?.hide(); oldCar?.hide();
  $('trainButton').textContent = 'Ride the party train'; $('oldButton').textContent = 'Ride the Rust Line';
}
function getOff() {
  if (!ride || fadeFn) return;
  if (ride.old) {
    const { x, z } = pl.p, stop = oldStopNear(x, z, below, 24);
    if (stop) return below ? go([stop.px, B1, stop.pz], 0, 'B1', true) : go([stop.px, stop.py || .2, stop.pz], pl.yaw);
    if (!below && inWarren(pl.p)) return go([x + 2.9, city.world.floor(x + 2.9, z, pl.p.y + .5) + .05, z], pl.yaw); // beside the track, on whatever floor that is
    if (below) return go([clamp(x, -290, 290), B1, 123.2], pl.yaw, 'B1', true);
    const u = Math.abs(x) > 370 ? x - Math.sign(x) * 8 : x, v = Math.abs(z) > 290 ? z - Math.sign(z) * 8 : Math.abs(z - 126) < 8 && x < -290 ? 121 : z; // down on the landward side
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
const atDoor = () => ride && (ride.old ? ride.local.z < -4.6 : ride.local.z < -5 || (Math.abs(ride.local.x) > .9 && DOORS.spots.some(z => Math.abs(ride.local.z - z) < 1.2)));
// The city lineup mixes genres, so on Auto the carriage follows whichever song is on.
// Midnight Rain has a lineup of its own. A ride keeps the lineup it set off with, so a change of sky never swaps the song and the carriage.
const sunless = () => violet && skyI > 1 ? 0 : skyI; // no sun, no burns
const streetSky = () => eras?.to === -1 ? (skyI === 1 || violet ? 4 : 3) : skyI === 1 || violet ? 1 : skyI === 3 ? 2 : 0; // which lineup: see lineup() in js/radio.js
const skyList = () => ride && mode === 'play' ? ride.sky ?? streetSky() : streetSky();
const trainLook = () => !ride?.old && partyCar.look(station === 'auto' ? stationOf(activeTrack('city')) : station === 'disc' ? 'garage' : station);
// A new genre: the lights dip for a moment, the carriage changes, and they come straight back up. Nothing waits for it.
// Tuning in to the Underground yourself is another matter: then the Goons come for the carriage, see js/takeover.js.
function redecorate(dt) {
  if (gang?.on) { if (trainLook() !== 'underground') gang.stop(); else { ride.look = gang.look; ride.dim = gang.dim; return; } }
  else if (!ride.old && station === 'underground' && (ride.look ?? 'underground') !== 'underground' && life.people > .5 && !fadeFn && goons?.on !== false && !document.querySelector('.sheet:not([hidden])') && gang.may()) {
    const film = mach.films && !first; stand(); gang.begin(ride.look, film); if (film) { const s = gang.seat; ride.local.set(s.x, .02, s.z); pl.v.set(0, 0, 0); pl.face = s.face + ride.a; danceOn = false; trail.cut(); } return;
  }
  const next = trainLook(), change = (ride.look ??= next) !== next, low = calm ? .5 : .2; ride.dim = clamp((ride.dim ?? 1) + (change ? -dt * 9 : dt * (calm ? 1.5 : 4)), low, 1);
  if (change && ride.dim <= low) ride.look = next;
}
// The metro surfaces at the end of the tunnel and carries on as a city train.
function climbOut() {
  if (!ride?.metro) return;
  const from = ride.a;
  below = false; ride.metro = false; ride.train = nearestTrain(now2002, 252, 42);
  scene.add(hero, trail.m); dress(partyCar, 'city');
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
  if (mode === 'play' && !fadeFn && moves.grab(W)) return; // back onto the wall you are falling past
  if (perch) return stand();
  stand(); if (runs.astray) { race.stop(); return hint('You have left the race.', 3); }
  if (race.active || fadeFn) return;
  if (atCashRing()) { drawCashRanks(); return sheet('cashS'); }
  if (atPit()) return heat.busy() || sheet('rankS'); if (flyer.asking) { danceOn = false; return flyer.accept(W); }
  if (!ride && !below && siege.near(pl.p)) return toggleSiege(); if (!ride && !below && rifts.near(pl.p)) return toggleRifts(); if (!ride && !pl.fly && wastes.near(below)) return startMission();
  if (lift) { const s = lift.press(); return hint(s.name, 1.6); }
  if (ride) { if (atDoor()) getOff(); else if (resting) sit(resting); else danceOn = !danceOn; return; }
  if (!below && loot.near(pl.p)) return heat.busy() || loot.use(loot.near(pl.p));
  if (!below && runs.near(pl.p)) return startRun(runs.near(pl.p));
  if (!below && !pl.fly && roofs.near(pl.p)) return startRoof(roofs.near(pl.p));
  if (!below && padNear(pl.p)) return goUp('city', padNear(pl.p));
  const old = atOld(); if (old) return upstairs(old) ? goUp('old', old) : boardOld(old);
  const call = liftCall(); if (call && call[0].at !== call[1]) { call[0].send(call[1]); return hint('The lift is on its way.', 1.8); }
  if (atMetro()) return goUp('metro', METRO);
  if (atRunner()) return heat.busy() || flash(() => { launch = true; }); // fade out, then step() starts the run
  const hatch = nearbyHatch(pl.p,below);
  if (hatch) return useHatch(hatch);
  if (below) { resting ? sit(resting) : danceOn = !danceOn; return; }
  const c = CLUBS.find(c => c.lift); for (const i of [0, 1]) if (pl.p.distanceTo(c.lift[i]) < 3.2) { const to = c.lift[1 - i]; flash(() => { pl.p.copy(to); if (i) pl.p.z += 2.5; else pl.p.z -= 6; pl.v.set(0, 0, 0); pl.fly = false; pl.yaw = i ? Math.PI : 0; snapCam(); }); return; } if (resting) return sit(resting); danceOn = !danceOn; }
let fadeT = 1, fadeFn = null; const flash = f => { fadeT = 0; fadeFn = f; };
function go(p, yaw, name, down=false, arrived) { race.stop(); closeSheets(); flash(() => { changeLevel(down); $('t-fly').classList.remove('on'); pl.p.set(...p); pl.v.set(0, 0, 0); pl.fly = false; danceOn = false; pl.yaw = yaw; pl.pitch = -.02; pl.face = yaw + Math.PI; snapCam(); arrived?.(); }); }
const snapCam = () => { trail.cut(); wake.cut(); camP.copy(pl.p); camSnap = true; }; let camSnap = true;

/* ---------- interface ---------- */
let warren, mall, papers, clutter, dressing, cash, den, denFound = store.get('den', false), channel, hintT = 0; const seen = new Set(), hint = (s, d = 4) => { $('hint').textContent = s; $('hint').classList.remove('off'); hintT = d; }, tip = (k, s, d = 6) => { if (!seen.has(k)) { seen.add(k); hint(s, d); } };
let display = store.get('display', true);
function setDisplay(on) {
  display = on;
  store.set('display', on);
  $('display').checked = on;
  $('hud').classList.toggle('bare', !on);
  $('showDisplay').hidden = on || !touch;
  if (mode === 'play') hint(on ? 'Display on' : touch ? 'Display off' : `Display off. ${say3('', key('display'), btn('display')) ? `Press ${say3('', key('display'), btn('display'))}` : 'Use the menu'} to bring it back`, 2.4);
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
// For a scene that is seen through your own eyes. What you have chosen comes back after it, and is never saved.
let lent = false; function ownEyes(on) { if (on === lent || on && first) return false; lent = on; first = on; camSnap = true; syncView(); return on; }
function setFirstPerson(enabled) {
  lent = false;
  first = enabled;
  camSnap = true;
  store.set('firstPerson', first);
  syncView();
  hint(first ? 'First-person view' : 'Third-person view', 1.5);
}
syncView();
viewOption.onchange = () => setFirstPerson(viewOption.checked);
const trial = createRace(scene, pl, store, hint), runs = createRuns(scene, pl, store, hint, { snd, films: () => $('films').checked && !room?.playing, world: () => W, police: () => heat.on && eraNow() !== 1 && eraNow() !== null, goons: () => goons.on, pop: (p, n, pane) => { const d = p.distanceTo(pl.p); if (d > 150) return; wreck.pop(W, p, n, eraNow(), pane); if (pane && d < 45) snd.glass?.(); }, calm: () => calm }), conga = createConga(8), alleys = createAlleys(scene), tag = createTag(scene, pl, { hint, chime: () => snd.chime(), tight: p => tight(p), alleys, slip: p => close.slip(p), jump(p, w) { stand(); danceOn = false; moves.stop(); pl.p.copy(p); pl.v.set(0, 0, 0); pl.yaw = w + Math.PI; pl.pitch = 0; pl.face = w; snd.whoosh?.(true); snapCam(); } }); let hunt = null; // hunt: the manhunt in the Warren, made with the focus below. jump: whoever is caught goes back to the middle, looking the way of whoever got them
const battle = createBattle(scene, pl, { hint, store, snd, music: promptBeat, perfect: () => focus.fill(.04), groove: q => dancePose(q, false), words: () => say3('Watch the moves, then tap the arrows when their rings turn green.', `Watch the moves, then press ${moveKeys()} or the arrow keys when each ring turns green. ${key('jobs')} ends it.`, `Watch the moves, then press the D-pad or the four buttons when each ring turns green. ${pad.label(8)} ends it.`) });
// The ring trial and the two casual races share one set of rules for the rest of the game.
const race = {
  get active() { return trial.active || runs.active || tag.active || !!hunt?.active || battle.active || !!roofs?.active || !!xeno?.active; }, get waiting() { return trial.waiting || runs.waiting || tag.waiting || !!roofs?.waiting; },
  stop() { trial.stop(); runs.stop(); tag.stop(); hunt?.stop(); battle.stop(); roofs?.stop(); raids?.stop(); xeno?.stop(); }, launch() { trial.launch(); },
  update(dt) { if (xeno.active && !btn('shock') && padHeld('kick')) { if (longY < 9 && (longY += dt) > .35) { longY = 9; xeno.shock(); } } else longY = 0; if (longZ >= 0) { if (!xeno.active) longZ = -1; else if (!padHeld('style')) { longZ = -1; xeno.style(); } else if ((longZ += dt) > .4) { longZ = -1; xeno.taunt(); } } if (longR >= 0) { if (!xeno.active) longR = -1; else if (!padHeld('rush')) { longR = -1; shop.take('rush'); } else if ((longR += dt) > .4) { longR = -1; xeno.crew(); } } if (xeno.active) xeno.update(dt * focus.self, { punch: keys.KeyE || padHeld('punch'), kick: keys.KeyG || kicking || padHeld('kick'), up: keys.Space || padHeld('up'), target: keys.target || padHeld('target') || touchAim, back: keys.KeyS || keys.ArrowDown || pad.y > .5 || stick.y > .5, blast: keys.KeyB || padHeld('blast'), tower: keys.KeyY || padHeld('tower') }, dt * focus.rate); else if (battle.active) { const id = activeTrack(heard()); if (battle.update(dt, promptBeat() || { bps: TRACKS[id].bpm / (TRACKS[id].bpm >= 150 ? 120 : 60) }) === 'end') { pl.yaw = pl.face + Math.PI; snapCam(); } } else if (roofs.active) { if (roofs.update(dt) === 'end') snd.chime(); } else if (trial.active) trial.update(dt); else if (tag.active) tag.update(dt * focus.rate, t, W, !!club); else if (hunt.active) hunt.update(dt * focus.rate, dt, !!club || !below && loot.inside(pl.p)); else { const now = runs.update(dt, first); if (now === 'back') snapCam(); } }
};
let roofs = null; // built with the city
let room = null; // friends who play with you
/* Fighting: what came out of the planet in 2602, and the special unit of the police before that. */
// The dimension crystal from the outfitter: every power drain puts something in, and a full one calls Glitch once.
const crystal = { get fill() { return clamp(+store.get('crystal', 0) || 0, 0, 1); }, get full() { return this.fill >= .999; }, get percent() { return Math.floor(this.fill * 100 + .01); }, asked: 0, shown: '',
  drank(n) { if (!gear.crystal || this.full) return ''; const k = Math.min(1, this.fill + [0, 1 / 7, .25, 1 / 3, .5][n]); store.set('crystal', k > .995 ? 1 : k); return this.full ? ' The dimension crystal is full: call Glitch from the games menu.' : ` Dimension crystal ${this.percent}%.`; },
  call() { closeSheets(); if (!this.full) return hint(`The dimension crystal is ${this.percent}% full. Drain somebody in a fight to fill it.`, 4); if (glitch.now || glitch.job) return hint(glitch.job ? 'You are still busy with the last thing he asked of you.' : 'He is here already.', 3); this.asked = 1.2; },
  // open: nothing else is going on out here. He needs some room in front of you.
  tick(dt, open, era) { const s = gear.crystal ? this.full ? 'Ready. He comes to wherever you stand' : `Your crystal is ${this.percent}% full. Drain somebody to fill it` : ''; if (s !== this.shown) { this.shown = s; $('glitchStart').hidden = !s; $('glitchStart').querySelector('small').textContent = s; } if (this.asked <= 0) return; if (open && glitch.come(undefined, undefined, W)) { this.asked = 0; store.set('crystal', 0); return; } if ((this.asked -= dt) <= 0) hint(open ? 'There is no room for him here. Try a wider street. The crystal stays full.' : 'Stand on the ground out in the open, with nothing else going on. The crystal stays full.', 4); } };
let xeno = null, touchAim = false; const eraNow = () => eras.on ? null : eras.to, FIGHT = { KeyE: 'punch', KeyQ: 'dash', KeyR: 'shock', KeyT: 'rubble', KeyG: 'kick', KeyB: 'blast', KeyY: 'tower', KeyZ: 'style', KeyU: 'taunt', nova: 'nova', target: 'target', crew: 'crew', Leave: 'leave', Escape: 'leave' };
function helpMonsters() {
  closeSheets();
  if (!room?.watch.nearby()) return hint('Move closer to a friend fighting monsters.', 3);
  if (mode !== 'play' || race.active || fadeFn || ride || eras.on || tied() || quest().now || swimming || club) return hint(BUSY, 3);
  ready4it();
  xeno.launch('assist', 2, { waves: [{}], wages: [0], start: [], empty: 0, mute: true,
    world: W, scene: below ? basement.scene : scene, reach: 135, label: () => 'Helping a friend' });
  room.watch.syncTargets();
}
$('joinMonsters').onclick = helpMonsters;
function toggleFight() {
  closeSheets(); if (xeno.active) return xeno.stop(xeno.kind === 'swat' ? 'You break away. The rest are still after you.' : 'You leave them to it.');
  if (mode !== 'play' || fadeFn || race.active || tied()) return;
  if (eras.on) return hint('The years are still going by.', 2);
  if (room?.watch.nearby()) return helpMonsters();
  if (eras.to !== 1) { timeLapse(1); if (eras.on) hint('When you get to 2602, look for the scavengers in the Warren or down in the tunnels.', 7); return; }
  startMission();
}
function toggleSpar() { // practice, wherever you stand and in any year
  closeSheets(); if (xeno.active) return toggleFight(); if (mode !== 'play' || fadeFn || race.active || tied()) return; if (eras.on) return hint('The years are still going by.', 2); if (below || ride || club || swimming || heat.active || loot.active || inMall(pl.p) || inWarren(pl.p)) return hint('Find an open spot above ground first.', 2.5); ready4it(); xeno.launch('spar');
}
function startMission() { // off to the old mall with them
  if (mode !== 'play' || fadeFn || race.active || tied()) return; if (ride) return hint('Get off the train first.', 2.5);
  flash(() => { changeLevel(false); ready4it(); wastes.begin(); $('t-fly').classList.remove('on'); snapCam(); });
}
const ready4it = () => { stand(); endConga(); flyer.gone(); setTiming('normal', true); danceOn = false; newSong(); };
// Right after a fight: call out something stronger. Only where there is room for it.
const roomToFight = () => mode === 'play' && !rifts?.now && !fadeFn && !race.active && !eras.on && !below && !ride && !club && !swimming && !heat.active && !loot.active && !inMall(pl.p) && !inWarren(pl.p);
function callOut() { if (!roomToFight()) return hint('Go out into the open first.', 2); ready4it(); xeno.again(); }
// The Pit and the ranking lists, and flyers with somebody after them.
let pit = null, bets = null, rivals = null, glitch = null, house = null, goons = null, ideas = null, trouble = null, bounty = null, cores = null; const quest = () => cores?.now || cores?.asking ? cores : bounty, BUSY = 'Finish what you are doing first, and lose anyone who is after you.';
function enterPit(what, n) {
  const shut = pit.locked(what); if (shut) { closeSheets(); return hint(`Nobody lets you into that fight yet. ${shut}.`, 5); }
  closeSheets(); bets.leave(); if (race.active || tied()) return hint(BUSY, 3); if (mode !== 'play' || fadeFn) return; if (eras.on) return hint('The years are still going by.', 2); if (sunk) return hint('Come out of the water first.', 2);
  flash(() => { changeLevel(true); ready4it(); const c = basement.pit; pl.fly = false; $('t-fly').classList.remove('on'); pl.p.set(c.x - 9, B1, c.z); pl.v.set(0, 0, 0); pl.ground = true; pl.yaw = -Math.PI / 2; pl.pitch = -.06; pl.face = Math.PI / 2; if (what === 'bet') { outOfPit(); bets.begin(); } else { pit.begin(what, n); snapCam(); } });
}
function outOfPit() { const c = basement.pit; if (!below) return; pl.p.set(c.gate.x - 4.4, B1, c.z); pl.v.set(0, 0, 0); pl.yaw = -Math.PI / 2; pl.face = Math.PI / 2; snapCam(); }
const atCashRing = () => below && !ride && club === cash && !fadeFn && !race.active &&
  !sitting && !house.now && !goons.now && !heat.active && !loot.active && !quest().now &&
  !bets.on && !conga.active && !mach.on && !eras.on && goons.on && pl.p.distanceTo(house.ring) < 6;
const atPit = () => below && !ride && basement.pit.near(pl.p);
let poss = null, siege = null, crowd = null; // when something gets into a club; the Warren under attack; and the friends who come when you call
let rifts = null; // tears all over the map, and what comes out of them at the Halo
let siegeDue = null; // picked in another year: what begins once you are there
function toggleSiege() {
  siegeDue = null; closeSheets(); if (xeno.active) return toggleFight(); if (race.active || tied() || rifts.now || cores.now) return hint(BUSY, 3); if (mode !== 'play' || fadeFn) return; if (eras.on) return hint('The years are still going by.', 2); if (eras.to !== 1) { timeLapse(1); if (eras.on) { siegeDue = toggleSiege; hint('Off to 2602. The siege begins as soon as you get there.', 7); } return; } if (ride) return hint('Get off the train first.', 2.5);
  flash(() => { changeLevel(false); ready4it(); pl.fly = false; $('t-fly').classList.remove('on'); pl.p.set(-318, city.world.floor(-318, 112, 1.5), 112); pl.v.set(0, 0, 0); pl.yaw = Math.PI; pl.pitch = -.05; pl.face = 0; siege.fight(); snapCam(); });
}
function toggleRifts() {
  siegeDue = null; closeSheets(); if (rifts.now) return rifts.quit(); if (xeno.active) return toggleFight(); if (race.active || tied() || siege.now || cores.now) return hint(BUSY, 3); if (mode !== 'play' || fadeFn) return; if (eras.on) return hint('The years are still going by.', 2); if (eras.to !== 1) { timeLapse(1); if (eras.on) { siegeDue = toggleRifts; hint('Off to 2602. The rifts open as soon as you get there.', 7); } return; } if (ride) return hint('Get off the train first.', 2.5);
  flash(() => { changeLevel(false); ready4it(); pl.fly = false; $('t-fly').classList.remove('on'); rifts.start(); pl.p.copy(rifts.heart); pl.v.set(0, 0, 0); pl.yaw = Math.atan2(pl.p.x, pl.p.z); pl.pitch = .3; pl.face = pl.yaw + Math.PI; snapCam(); });
}
function toggleCores() {
  siegeDue = null; closeSheets(); if (cores.now) return cores.give(); if (xeno.active) return toggleFight(); if (race.active || tied() || siege.now || rifts.now) return hint(BUSY, 3); if (mode !== 'play' || fadeFn) return; if (eras.on) return hint('The years are still going by.', 2); if (eras.to !== 1) { timeLapse(1); if (eras.on) { siegeDue = toggleCores; hint('Off to 2602. The hunt begins as soon as you get there.', 7); } return; } if (ride) return hint('Get off the train first.', 2.5);
  flash(() => { changeLevel(false); ready4it(); pl.fly = false; $('t-fly').classList.remove('on'); pl.p.set(-318, city.world.floor(-318, 112, 1.5), 112); pl.v.set(0, 0, 0); pl.yaw = -Math.PI / 4; pl.pitch = -.05; pl.face = pl.yaw + Math.PI; if (!cores.begin()) hint('The runners are gone already.', 3); snapCam(); });
}
function togglePossession() {
  if (club && club === cash) return toggleHouse(); closeSheets(); if (xeno.active) return toggleFight(); if (mode !== 'play' || fadeFn || race.active || battle.active || poss.now || tied()) return; if (eras.on) return hint('The years are still going by.', 2); const later = eraNow() === 1; if (eraNow() === -1) return hint('The clubs of 1982 are too new for that. Try 2002 or 2602.', 3);
  { const c = roomNow(); if (!ride && !below && poss.fits(c)) return poss.begin(c, later ? 1 : 0); } const c = CLUBS.filter(c => !c.roof).sort((a, b) => a.spawn.distanceTo(pl.p) - b.spawn.distanceTo(pl.p))[0];
  flash(() => { changeLevel(false); ready4it(); pl.fly = false; $('t-fly').classList.remove('on'); c.W(0, .3, 2, pl.p); pl.v.set(0, 0, 0); pl.yaw = c.rot * Math.PI / 2; pl.pitch = -.04; pl.face = pl.yaw + Math.PI; if (!later) club = c; poss.wait = 300; poss.begin(c, later ? 1 : 0); snapCam(); });
}
// The club you are in, also when it has long been shut.
// Where the Goons walk about: the alleys of the Warren, the streets below it and the tunnels, but not in a club or the Pit. In every year.
const onFoot = () => { const p = pl.p; return mode === 'play' && !fadeFn && !race.active && !eras.on && !ride && !club && !swimming && !loot.active && !xeno.active && !loot.inside(p) && (below ? !basement.pit.inside(p) && !basement.inside(p) && !(channel?.active) : eraNow() !== null); }, onTurf = () => { const p = pl.p; return onFoot() && (below ? Math.max(Math.abs(p.x), Math.abs(p.z)) > 44 : inWarren(p, -2) && p.y < 9); };
let drawRanks, drawCashRanks;
function kingChallenge() {
  if (!kingReady(store)) return;
  if (eraNow() !== -1) return hint('Travel to 1982 for the King challenge.', 4);
  if (gear.gun.id !== 'goonz') return hint('Equip the GOONZ Gun in the Outfitter first.', 4);
  closeSheets();
  if (mode !== 'play' || fadeFn || race.active || xeno.active || loot.active || hunted() || tied() || quest().now || glitch.now || glitch.job || goons.now || club || ride || below || pl.fly || !pl.ground || swimming || sitting)
    return hint('Stand on an open street in 1982 with no activity running.', 5);
  if (!goons.ranked(W, true)) hint('Find a wider street for the King challenge.', 4);
}
function toggleGoons(ranked = false) { // from the menu: down to the door of their club, or right here if you are among them already
  closeSheets(); if (goons.fight) return xeno.stop('You back off.');
  if (!standings(store).open) return hint('Reach the Pit top 3 to challenge the Goons.', 3);
  if (tied() || hunted() || xeno.active || quest().now) return hint(BUSY, 3); const call = () => { if (race.active || mode !== 'play' || loot.active || heat.active) return; if (!(ranked ? goons.ranked(W) : goons.call(W))) hint('Nobody comes. Try it where there is more room.', 3); };
  if (race.active) return hint(BUSY, 3); if (onTurf()) return call(); stand(); danceOn = false; go([cash.spawn.x, cash.spawn.y, cash.spawn.z], Math.PI / 2, null, true, call);
}
function toggleHouse(ranked = false) {
  if (ranked === true && (!atCashRing() || !standings(store).open)) return hint('Return to the CA$H ONLY ring to challenge the Goons.', 3);
  // from the menu: into CA$H ONLY, and the crew steps forward
  closeSheets(); if (xeno.active) return toggleFight(); if (mode !== 'play' || fadeFn || house.now) return; if (race.active || battle.active || bets.on || tied() || hunted() || quest().now || poss.now || glitch.job) return hint(BUSY, 3); if (eras.on) return hint('The years are still going by.', 2); if (sunk) return hint('Come out of the water first.', 2); if (!goons.on) return hint('The Goons are switched off in the menu.', 3);
  if (club === cash) { ready4it(); if (pl.fly) setFly(false); return house.begin(W, ranked === true); } flash(() => { changeLevel(true); ready4it(); pl.fly = false; $('t-fly').classList.remove('on'); pl.p.copy(house.ring); pl.p.z -= 3.4; pl.v.set(0, 0, 0); pl.ground = true; pl.yaw = Math.PI; pl.pitch = -.05; pl.face = 0; W = basement.world; club = cash; house.begin(W); snapCam(); });
}
const roomNow = () => club || (eraNow() === 1 && !below && !ride ? CLUBS.find(c => c.inside(pl.p)) : null);
let wastes = null; // the dangers of 2602
let tick = 0; // seconds since the last picture, however slowly time runs
let mach = null; // faster than sound, see mach.js
let raids = null; // and what comes back from there to 1982 and 2002
// What breaks in a fight is counted: by whoever tore the sky open, or by the police when it is them you fight.
const broken = (what, small) => { raids?.broke(what); if (heat?.swat) heat.crime(small ? 'window' : what, eraNow()); };
// Whatever breaks during a fight breaks slowly.
const ruin = () => xeno?.active ? clamp(pace, wreck.job?.st === 'lean' ? .8 : .42, 1.3) : Math.min(pace, 1.3);
// Boost, pressed twice. True if you may, or why not.
function canMach() {
  if (loot?.relic) return 'The relic is too fragile for Mach boost.';
  if (bounty?.jam > 0 && !xeno.active) return 'Your boost is knocked out. A moment.';
  if (mode !== 'play' || fadeFn || openSheet() || battle.active || heat.deal || (race.active && !xeno.active) || eras.on) return '';
  if (loot.active) return 'Not with something fragile on your back.'; if (below && !ride && gear.stride && !pl.fly && (pl.ground || mach.run) && warren.lower.inside(pl.p)) return true; if (below || ride || swimming || sunk || (club && !club.roof)) return 'You need open sky for a mach boost.'; return true;
}

const afloat = f => { stand(); danceOn = false; pl.fly = f; pl.ground = !f; if (!xeno.active) $('t-fly').classList.toggle('on', f); };
// A bounty's shockwave: down, back, and nothing that carries you.
function knock(way) { mach.cancel(); if (pl.fly) setFly(false); stand(); moves.stop(); leap.long = 0; focus.shove(way.x, way.z, 15, .2); pl.v.copy(way).multiplyScalar(15).setY(3); pl.ground = false; pl.face = Math.atan2(-way.x, -way.z); }
// What it cost the city. In a fight that is settled elsewhere.
function machDone(o) {
  snapFrom(); if (o.kind === 'strike' || xeno.active) return; if (o.towers) return heat.crime('tower', eraNow(), o.towers); if (o.houses) { heat.crime('front', eraNow(), Math.max(1, o.houses - 1)); if (o.houses > 2) heat.crime('front', eraNow()); } else if (o.panes > 6) { heat.crime('window', eraNow()); heat.crime('window', eraNow()); }
}
function snapFrom() { if (mach?.eye || camera.away) snapCam(); camera.away = false; }
function toggleRaid() {
  closeSheets(); if (xeno.active) return toggleFight(); if (mode !== 'play' || fadeFn || race.active || tied()) return; if (eras.on) return hint('The years are still going by.', 2); if (room?.on && room.begin('raid')) return; if (eras.to === 1) return hint('They are everywhere in 2602 already. Go back to 1982 or 2002 first.', 3.5); if (below || ride || club || swimming || heat.active || loot.active || inMall(pl.p) || inWarren(pl.p)) return hint('Go out into the open street first.', 2.5); raids.call(); hint('The sky is tearing open!', 2.6); snd.shriek?.();
}
function toggleBounty() {
  if (bounty.now) return bounty.give(); if (tied() || hunted() || xeno.active || poss.now || trouble.now || raids.active || race.active || ride || swimming || below || club) return hint(BUSY, 3);
  if (eraNow() === 1) return hint('Nobody runs from the police in 2602. Try Stolen cores under Fights.', 4);
  if (!bounty.start('police')) return hint('Nobody is on the run near here. Try it from the middle of the city.', 3); bounty.choose(true);
}
function surviving(dt) {
  const p = pl.p, out = !below && !ride && !club && !swimming && !loot.inside(p) && !(inMall(p) && p.y < 47) && !(inWarren(p) && p.y < 180);
  focus.field = !xeno.active ? 1 : xeno.kind === 'raid' ? raids.awe ? .16 : .5 : wreck.job?.thrown && wreck.job.st === 'fall' ? .4 : 1;
  raids.update(dt, dt * focus.rate, { W, era: eraNow(), busy: !!glitch.now || !!glitch.job || heat.active || heat.deal || !!poss.now || !!siege.now || !!rifts.now || !!quest().now, open: out && !race.active && !loot.active && !fadeFn && !swimming && p.y < 60 && Math.abs(p.x) < 385 && Math.abs(p.z) < 300 });
  poss.update(dt, { club: roomNow(), era: eraNow(), open: !quest().now && (eraNow() === 0 || eraNow() === 1 && !siege.now && !rifts.now) && !below && !ride && !race.active && !battle.active && !xeno.active && !loot.active && !heat.active && !heat.deal && !fadeFn && !raids.active }); xeno.cool(dt); { const b = $('beckon'), show = xeno.beckon > 0 && roomToFight(); if (b.hidden === show) { b.hidden = !show; b.textContent = say3('', key('taunt') + ' / ', (btn('taunt') || btn('style')) + ' / ') + 'Taunt something stronger'; } }
  if (siegeDue && eras.to !== 1) siegeDue = null; if (siegeDue && eraNow() === 1 && !fadeFn && !xeno.active && !ride) siegeDue();
  rifts.update(dt * focus.rate, dt, { era: eraNow(), eyes: first && !sunk, open: !quest().now && !below && !ride && !club && !race.active && !loot.active && !fadeFn && !swimming && !poss.now && !trouble.now });
  siege.update(dt * focus.rate, { era: eraNow(), out, often: wastes.on, open: !glitch.now && !glitch.job && !quest().now && !below && !ride && !race.active && !loot.active && !fadeFn && !swimming && !poss.now && !trouble.now && !rifts.now }); crowd.update(dt, dt * focus.rate, { W, open: mode === 'play' && !below && !ride && eraNow() !== null });
  const calmOut = out && p.y < 60 && roomToFight() && !rivals.now && !goons.now && !bets.on && !quest().now && !quest().asking && !poss.now && !siege.now && !trouble.now && !raids.active && !wastes.goal() && !heat.deal && !battle.active && !conga.active && !flyer.asking && !mach.on && eraNow() !== null; crystal.tick(dt, calmOut && !glitch.now && !glitch.job && pl.ground && !pl.fly && !sitting, eraNow()); glitch.update(dt, { W, era: eraNow(), open: calmOut, still: pl.ground && !pl.fly && !sitting && !danceOn, free: calmOut, shown: !below && !ride && !club && !fadeFn && !eras.on && !xeno.active });
  const freeForRival = !glitch.now && !glitch.job && !goons.now && !xeno.active && !bets.on && !quest().now && !quest().asking && !poss.now && !siege.now && !rifts.now && !trouble.now && !raids.active && !wastes.goal() && !heat.deal && !battle.active && !conga.active && !flyer.asking && !mach.on;
  rivals.update(dt * focus.rate, {
    W, still: pl.ground && !pl.fly && !sitting,
    open: freeForRival && out && roomToFight() && eraNow() !== null,
    floor: freeForRival && club && !ride && !race.active && !fadeFn && !tied() && !house?.asking ? club : null
  });
  goons.update(dt * focus.rate, { W, out: p.y < 9 && roomToFight() && onFoot() && !glitch.now && !glitch.job && !rivals.now && !bets.on && !quest().now && !quest().asking && !poss.now && !siege.now && !rifts.now && !trouble.now && !raids.active && !wastes.goal() && !heat.deal && !battle.active && !conga.active && !flyer.asking && !danceOn && !mach.on, street: onFoot() && !heat.active && !battle.active && !poss.now && !siege.now && !rifts.now, still: pl.ground && !pl.fly && !sitting, open: onTurf() && !bets.on && !quest().now && !quest().asking && !poss.now && !siege.now && !rifts.now && !trouble.now && !raids.active && !heat.active && !heat.deal && !battle.active && !conga.active && !danceOn && !mach.on && !tied() });
  house.update(dt * focus.rate, { W, here: below && club === cash, shown: mode === 'play' && below && !ride && !fadeFn && cash.door.distanceTo(p) < 60, still: pl.ground && !pl.fly && !sitting, open: $('cashS').hidden && !ride && !fadeFn && !race.active && !xeno.active && !battle.active && !loot.active && !heat.active && !heat.deal && !eras.on && !conga.active && !bets.on && !quest().now && !mach.on && !goons.now });
  bets.update(dt, mode === 'play' && below && !ride && !fadeFn && !race.active && !battle.active && Math.hypot(p.x - PIT.x, p.z - PIT.z) < 40); ideas.update(dt, { home: !below && Math.hypot(p.x - LOFT.x, p.z - LOFT.z) < 24 && Math.abs(p.y - LOFT.y) < 5, free: mode === 'play' && !ride && !fadeFn && !xeno.active && !heat.active && !battle.active && !bets.on, off: race.active && !xeno.active && !heat.active || eras.on || loot.active });
  trouble.update(dt * focus.rate, { W, era: eraNow(), open: out && !glitch.now && !glitch.job && !rivals.now && !quest().now && !poss.now && !siege.now && !rifts.now && !below && !race.active && !loot.active && !heat.active && !heat.deal && !fadeFn && !swimming && !sitting && !conga.active && !flyer.asking && !raids.active && p.y < 90 && Math.abs(p.x) < 370 && Math.abs(p.z) < 285 });
  wastes.update(dt * focus.rate, { W, era: eraNow(), sky: sunless(), below, out: out && !siege.on && !rifts.now && !cores.now, open: out && !quest().now && !poss.now && !siege.now && !rifts.now && !race.active && !loot.active && !fadeFn && Math.abs(p.x) < 385 && Math.abs(p.z) < 300 });
  hunt.tick(dt); bounty.update(dt * focus.rate, { W, below, club, era: eraNow(), busy: !!ride || race.active || xeno.active || loot.active || heat.active || battle.active || swimming || conga.active, open: out && !glitch.now && !glitch.job && !poss.now && !siege.now && !rifts.now && !trouble.now && !race.active && !xeno.active && !loot.active && !heat.active && !heat.deal && !fadeFn && !sitting && !conga.active && !flyer.asking && !raids.active && !wastes.goal() && p.y < 90 && Math.abs(p.x) < 280 && Math.abs(p.z) < 270 });
  cores.update(dt * focus.rate, { W, below, era: eraNow(), on: bounty.on, busy: race.active && !xeno.active || loot.active || heat.active || battle.active || !!siege.on || !!rifts.now, open: out && !cores.now && !poss.now && !siege.now && !rifts.now && !race.active && !xeno.active && !loot.active && !fadeFn && !sitting && !conga.active && !flyer.asking && !wastes.goal() && p.y < 90 && Math.abs(p.x) < 385 && Math.abs(p.z) < 300 });
}
// Shown only while it charges, and for a moment when it is ready.
function machBar() {
  $('fight').classList.toggle('mach', !!mach.eye);
  const b = $('mach'), c = mach.charge; if (c < 1) machBar.t = 1.4; else if (machBar.t > 0) machBar.t -= .016; const show = machBar.t > 0 && !xeno.active && display; if (b.hidden === show) b.hidden = !show; if (show) { b.style.setProperty('--k', c * 100 + '%'); const w = c < 1 ? 'Mach' : 'Mach ready'; if (b.textContent !== w) b.textContent = w; }
}
function fightLabels(on) { document.body.classList.toggle('fighting', on); if (on) barFight(); for (const [id, a, b] of [['act', 'Punch', 'Dance'], ['fly', 'Dash', 'Fly'], ['view', 'Shock', 'View'], ['sit', 'Kick', 'Sit']]) $('t-' + id).textContent = on ? a : b; if (on) $('t-fly').classList.remove('on'); else $('t-fly').classList.toggle('on', pl.fly); }
// In the siege with friends, on the way from rift to rift: the city's display, and the view and flying on the controller and the touch buttons as on any other day.
let restful = false; const fighting = () => xeno.active && !squad?.lull;
function rests() { const on = !!xeno.active && !!squad?.lull; if (on === restful) return; restful = on; if (xeno.active) fightLabels(!on); document.body.classList.toggle('lull', on); }
function startRoof(r) {
  closeSheets(); if (fadeFn || mode !== 'play' || tied()) return; if (eras.on) return hint('The years are still going by.', 2);
  flash(() => { race.stop(); endConga(); flyer.gone(); changeLevel(false); setTiming('normal', true); danceOn = false; pl.fly = false; $('t-fly').classList.remove('on'); moves.stop(); newSong();
    roofs.launch(r, say3('Hold Boost and push forward. Up jumps, Down slides. Run at walls, boxes and edges and the rest happens by itself.', `Hold ${key('run')} and ${key('forward')}. ${key('up')} jumps, ${key('down')} slides under bars. Run at walls, boxes and edges and the rest happens by itself. ${key('fly')} gives up.`, `Hold ${btn('run')} and push forward. ${btn('up')} jumps, ${btn('down')} slides. Run at walls, boxes and edges and the rest happens by itself. ${btn('fly')} gives up.`)); });
}
function startRun(r, rival, card) { // rival: what the first of the others wears, card: a race with friends
  if (!card && room?.begin('race', r.id)) return closeSheets();
  closeSheets();
  if (fadeFn || mode !== 'play' || tied()) return;
  flash(() => { if (rival) runs.jets[0].wear(rival); race.stop(); endConga(); changeLevel(false); setFly(true); danceOn = false; newSong(); runs.launch(r, card); snapCam(); });
}
// Friends in the same city (js/room.js).
let squad = null; // a raid with friends
const jam = createJam({ snd, store, hint, playing: () => ({ id: activeTrack(heard()), station }), muted: () => !!playlist, shown(st) { $('station').value = st || station; npLast = ''; } }); // one playlist for the room
room = createRoom({ jam, cam, xeno: () => xeno, heat: () => heat, scene, hero, pl, pose, store, hint, runs, tag2: tag, look: () => ({ ...dressed(), tall: myLook.tall }), era: () => Math.round(eras?.at || 0), place: () => mode !== 'play' || ride || fadeFn && uFin.fade.value < .2 ? 2 : below ? 1 : 0, below: () => basement?.scene, light: (p, down) => (down ? cash.inside(p) ? cash : warren.lower.inside(p) || p.y > -3 ? null : basement.pit.inside(p) ? basement.pit : basement.club : eras.at < .5 && CLUBS.find(c => c.inside(p)))?.env || null,
  squad: squad = createSquad({ scene, pl, store, hint, snd, soft: () => calm, xeno: () => xeno, room: () => room, get focus() { return focus; }, colour: s => room.colour(s), pit: () => pit, rifts: () => rifts, pay: n => loot.pay(n), below: () => below ? basement?.scene : null }), raid: startCrew, fight: startCage, siege: startTown, coming: () => !!coming, ground() { if (!raidable()) return null; const p = raids.ground(W); return p && [p.x, p.y, p.z]; },
  busy: kind => (kind === 'raid' || kind === 'pit' || kind === 'siege') && (xeno?.active || heat?.active || loot?.active) || mode !== 'play' || !!fadeFn || !!ride || race.active || eras.on || tied() || !!poss.now || !!siege?.on || !!rifts?.now || !!gang?.film || !!quest().now, race: (id, card) => startRun(RUNS.find(r => r.id === id), null, card), tag: card => card.id ? startAlleys(false, card.id === 'walk', card) : startTag(null, card), stop: () => { if (runs.card || tag.card || hunt?.card) race.stop(); if (squad.on) xeno.stop('The raid is over.'); },
  // In the Warren: near the old hall, a little apart. id: 'alley' flying, 'walk' on foot.
  spot(id) { if (id) { const l = nook(false, id === 'walk'); return { mid: l[0], at: l }; } const p = openAir() ? pl.p.clone() : tmp.set(-34, 16, 40).clone(); if (p.y - W.floor(p.x, p.z, p.y) < 6) p.y += 9; return { mid: [p.x, p.y, p.z], at: tag.spots(W, p) }; },
  den: id => nook(true, id === 'walk'), hunt2: () => hunt, hunt: card => startAlleys(true, card.id === 'walk', card),
  // To a friend, also if one of you is underground: on your feet beside them, or in the air if that is where they are.
  visit(to, name, down) {
    if (race.active || tied() || eras.on || fadeFn || xeno?.active || mode !== 'play') return hint(BUSY, 3); closeSheets();
    flash(() => {
      endConga(); changeLevel(down); stand(); const p = to.clone(), high = p.y - W.floor(p.x, p.z, p.y + .6) > 2.5; let at = null;
      for (const r of [1.8, 2.8, 1.1]) for (let i = 0; i < 8 && !at; i++) { const q = i + room.me * 2, x = p.x + Math.sin(q * .785) * r, z = p.z + Math.cos(q * .785) * r, y = high ? p.y : W.floor(x, z, p.y + .7); if (Math.abs(y - p.y) < 1 && !W.solid(x, y + 1, z) && !W.solid((x + p.x) / 2, y + 1, (z + p.z) / 2)) at = v3(x, y, z); }
      pl.p.copy(at || p); setFly(high); $('t-fly').classList.toggle('on', high); pl.ground = !high; pl.v.set(0, 0, 0); danceOn = false; pl.yaw = at ? Math.atan2(at.x - p.x, at.z - p.z) : pl.yaw; pl.pitch = -.02; pl.face = pl.yaw + Math.PI; snapCam(); hint('With ' + name, 2);
    });
  } });
const party = createParty({ room, squad, hunt: () => hunt, pl, below: () => below, era: () => Math.round(eras?.at || 0) });
jam.room = room;
// Tag starts right where you are, if you are out in the open air. Otherwise it starts over Halo Plaza.
const openAir = () => !below && !swimming && !ride && !club && W.ceil(pl.p.x, pl.p.z, pl.p.y + 1) - pl.p.y > 14;
const raidable = () => !!raids && !(below || ride || club || swimming || inMall(pl.p) || inWarren(pl.p));
// A raid with friends: everybody lands in the same street. m: where, and how hard it is.
function startCrew(card, m) {
  closeSheets(); flash(() => {
    race.stop(); endConga(); changeLevel(false); stand(); setFly(false); danceOn = false; setTiming('normal', true); const w = card.me / 4 * 6.283; let p = tmp.set(...m.at); for (const r of [4.5, 3, 1.5]) { const X = m.at[0] + Math.sin(w) * r, Z = m.at[2] + Math.cos(w) * r, f = W.floor(X, Z, m.at[1] + 1.5); if (!W.solid(X, f + 1, Z) && Math.abs(f - m.at[1]) < 1.5) { p = tmp.set(X, f, Z); break; } }
    pl.p.copy(p); pl.v.set(0, 0, 0); pl.yaw = w + Math.PI; pl.pitch = 0; squad.launch(card, m); snapCam(); snd.shriek?.();
  });
}
// The Pit with friends: m says who fights whom (js/squad.js). what: 'ffa', 'coop' or 'teams'.
function startCage(card, m) { closeSheets(); bets.leave(); flash(() => { race.stop(); changeLevel(true); ready4it(); setFly(false); $('t-fly').classList.remove('on'); pl.ground = true; squad.launch(card, m); snapCam(); }); }
// The siege of 2602 with friends: everybody travels there first, and it begins for you as soon as you have arrived.
let coming = null;
function startTown(card, m) { closeSheets(); coming = { card, m, t: 0, out: below || swimming || sunk || club || inMall(pl.p) || inWarren(pl.p) }; if (eraNow() !== 1) hint('Off to 2602. The siege begins as soon as you get there.', 7); }
function arrive(dt) {
  const o = coming; if (!o) return; if ((o.t += dt) > 70 || !room.playing || mode !== 'play') { coming = null; return; } if (fadeFn || eras.on) return;
  if (o.out) { o.out = false; return flash(() => { changeLevel(false); stand(); setFly(false); pl.p.set(-34, W.floor(-34, 40, 1.5), 40); pl.v.set(0, 0, 0); snapCam(); }); } if (eraNow() !== 1) return timeLapse(1);
  flash(() => { if (coming !== o) return; coming = null; race.stop(); changeLevel(false); ready4it(); setFly(false); $('t-fly').classList.remove('on'); squad.launch(o.card, o.m); const w = o.card.me / 4 * 6.283, h = rifts.heart; pl.p.set(h.x + Math.sin(w) * 3, h.y, h.z + Math.cos(w) * 3); pl.p.y = W.floor(pl.p.x, pl.p.z, h.y + 1.5); pl.v.set(0, 0, 0); pl.yaw = w + Math.PI; pl.pitch = .2; pl.face = w; snapCam(); });
}
function together(what) { closeSheets(); if (!room.on) return hint('You need a friend for that. Open a room first: Menu, Play, With friends.', 4); if (xeno.active || tied()) return hint(BUSY, 3); what === 'siege' ? room.begin('siege') : room.begin('pit', what); }
function startTag(friend, card) { // card: a game with friends
  if (!card && room?.begin('tag')) return closeSheets();
  closeSheets();
  if (card) { if (!fadeFn) flash(() => { race.stop(); endConga(); changeLevel(false); setFly(true); pl.v.set(0, 0, 0); danceOn = false; newSong(); tag.launch(W, null, null, card); snapCam(); hint('Whoever is it must touch someone. Least time as it wins.', 4); }); return; }
  if (fadeFn || mode !== 'play' || tied()) return;
  flash(() => {
    race.stop(); endConga(); const here = !below && !swimming && !ride && !club && (friend || W.ceil(pl.p.x, pl.p.z, pl.p.y + 1) - pl.p.y > 14); changeLevel(false); if (!here) { pl.p.set(-34, 16, 40); snapCam(); } else if (pl.p.y - W.floor(pl.p.x, pl.p.z, pl.p.y) < 6) pl.p.y += 9;
    setFly(true); pl.v.set(0, 0, 0); danceOn = false; newSong(); tag.launch(W, friend); hint('Whoever is it must touch someone. Least time as it wins.', 4);
  });
}
// A dance battle needs a dance floor. From anywhere else the menu takes you to the nearest club that is open.
let loot = null; // heists and courier shifts, built with the city
let heat = null; // the police
let wreck = null, noFall = []; // broken windows and fallen towers. noFall: places that must stay as they are
function sendSwat(n, how) { stand(); endConga(); flyer.gone(); setTiming('normal', true); danceOn = false; xeno.launch('swat', n, how); }
// You flew into something. What broke decides who comes.
function landHard(k) { if (wreck.crater(pl.p, clamp(1.4 + (k - 25) * .055, 1.4, 3.8), eraNow() ?? 0)) { snd.boom?.(clamp(k / 60, .4, 1)); snd.hit?.(.6); wreck.jolt(clamp(k / 90, .2, .6), pl.p); } }
function crash(n, k) { if (runs.active) { if (runs.law.away || runs.waiting) return; const hit = wreck.ram(W, pl, n, clamp(k + 6, 0, 50), eraNow(), false, true); if (hit) runs.glass(hit); return; } const chase = heat.active && !heat.deal, broke = wreck.ram(W, pl, n, k, eraNow(), chase); if (!broke) return; if (broke === 'tower' && (eraNow() === 1 || !heat.on || loot.active)) hint('Timber! The repair robots are on their way.', 4); heat.crime(broke, eraNow()); }
/* Focus: slow time in a fight or a chase, sloth time in hiding, and quick dodges. */
// Read the audible track at input time as well as on each animation frame.
function promptBeat() {
  if (playlist || snd.muted || !snd.vol || snd.c?.state !== 'running') return null;
  const id = activeTrack(heard()), live = snd.live[id], media = live?.media;
  if (!live || id === 'disc' || media && (media.paused || media.seeking || media.readyState < 3)) return null;
  const rate = snd.rate(id);
  if (!(rate > 0)) return null;
  const { at, bps } = pulse(snd, id, TRACKS[id].bpm, rate);
  return { at, bps, id };
}
const focus = createFocus({ hint, snd, beat: promptBeat, near3: say3f, usingPad: () => pad.using, held: c => held.has(c), button: i => pad.down(i) }), ghost = { value: 0 };
// The bar in a fight. It shows the names of the moves in your first three fights, then shrinks to the keys.
let barSize = store.get('fightBar', 'small'), barSeen = store.get('barSeen', 0); const barNow = () => { document.body.dataset.bar = barSize === 'small' && barSeen < 4 ? 'names' : barSize; }; barNow(); $('fightBar').value = barSize; $('fightBar').onchange = e => { store.set('fightBar', barSize = e.target.value); barSeen = 9; store.set('barSeen', 9); barNow(); };
const barFight = () => { if (barSeen < 4) store.set('barSeen', ++barSeen); barNow(); };
document.addEventListener('pointerlockchange', () => document.body.classList.toggle('locked', locked()));
$('films').checked = store.get('films', true); $('films').onchange = e => { mach.films = e.target.checked; store.set('films', e.target.checked); };
$('solid').checked = store.get('solid', true); $('solid').onchange = e => store.set('solid', e.target.checked);
$('sway').value = String(sway.k); $('sway').onchange = e => { sway.k = +e.target.value; store.set('sway', sway.k); };
$('quick').checked = focus.prompts = store.get('quick', true); $('quick').onchange = e => { focus.prompts = e.target.checked; store.set('quick', e.target.checked); };
hunt = createManhunt(scene, pl, alleys, { tight: p => tight(p), hint, snd, focus, store, reward: n => loot.pay(n), films: () => $('films').checked, soft: () => calm });
function say3f(...a) { return say3(...a); }
// What X does right now, or nothing if it only changes the speed of the city.
const focusKind = () => mode !== 'play' || heat.deal || eras.on ? null : hunt.active ? hunt.kind : xeno.active ? xeno.mode === 'fight' && !squad.on ? 'slow' : null : heat.active ? heat.mode === 'chase' ? 'slow' : 'sloth' : loot.hot ? loot.seen ? 'slow' : 'sloth' : quest()?.scene || quest()?.hot ? 'slow' : null;
function useFocus() {
  if (squad.on) { hint('No slow motion while you fight together.', 2); return true; }
  const kind = focus.mode || focusKind(); if (!kind) return false;
  if (kind === 'sloth' && !focus.mode) { if (pl.v.length() > 1.6) { hint('Stop first. Sloth time only hides you while you keep still.', 2.4); return true; } if (heat.seen || loot.seen || hunt.seen) { hint('Not while they are looking at you.', 2); return true; } }
  focus.toggle(kind, hunt.active && (kind === 'slow' ? 'Fast motion! They can hardly follow you.' : 'Camouflage. Keep still and they look straight past you' + (hunt.card ? '.' : ', and the time runs faster.'))); return true;
}
let hurtGlass = 0; const SCORCH = [[1, .62, .2], [.5, 1, .22]];
function harming(dt) { // the picture takes on the colour of what is eating at you
  const h = uFin.harm.value, on = mode === 'play' && wastes.on && eraNow() === 1, hot = wastes.state.h?.sun, c = SCORCH[hot ? 0 : 1], low = xeno.me.hp < 40 ? (40 - xeno.me.hp) / 40 : 0, to = on ? Math.min(1, wastes.harm * (.42 + .5 * low)) * (calm ? .6 : 1) : 0; h.w += (to - h.w) * Math.min(1, dt * 2); if (h.w < .003) h.w = 0; h.x = c[0]; h.y = c[1]; h.z = c[2];
  rain.material.uniforms.foul.value = clamp(eras?.at || 0, 0, 1);
}
function focusing(dt, held) {
  const kind = focusKind(), b = $('focusButton'); if (!held) close.update(dt, mode === 'play' && !ride && !sitting ? after() : null, !!moves.state || danceOn || !!mach.on); if (!held) focus.update(dt, { kind: focus.mode === 'sloth' && kind === 'slow' ? 'sloth' : kind, still: pl.v.length() < 1.8, seen: heat.hot || heat.seen || loot.seen || hunt.seen, fight: xeno.active });
  if (kind && !sitting && timing !== 'normal') setTiming('normal', true);
  ghost.value += ((focus.cloaked ? .56 : phase.in ? .5 : 0) - ghost.value) * Math.min(1, dt * (phase.k > .3 ? 22 : 5)); if (ghost.value < .01) ghost.value = 0;
  document.body.classList.toggle('slipping', !!quest()?.scene); b.hidden = !kind || xeno.active || quest()?.scene; if (!b.hidden) { b.style.setProperty('--k', focus.store * 100 + '%'); b.classList.toggle('low', focus.store < .3 && !focus.mode); b.textContent = (touch && !pad.using ? '' : pad.using ? btn('focus') && btn('focus') + ' / ' : key('focus') + ' / ') + (focus.mode ? 'Back to normal time' : hunt.active ? kind === 'slow' ? 'Fast motion' : 'Camouflage' : kind === 'slow' ? 'Slow time' : 'Hide in sloth time'); }
  // Your visor takes the knocks: a crack for each stage of bad health, and it mends as you do.
  const hp = xeno.active || eraNow() === 1 ? xeno.me.hp : 100, c = uFin.cracked.value, eyes = first && mode === 'play' && !sunk, at = hp < 16 ? 4 : hp < 30 ? 3 : hp < 44 ? 2 : hp < 60 ? 1 : 0; if (at > hurtGlass && eyes) snd.crack(); hurtGlass = at;
  ['x', 'y', 'z', 'w'].forEach((k, i) => { const to = at > i && eyes ? 1 : 0; c[k] = eyes ? c[k] + (to - c[k]) * Math.min(1, dt * (to ? 22 : 1.4)) : 0; if (c[k] < .004) c[k] = 0; });
}
// Every game begins at home: inside the loft, looking out through the open door.
function wakeUp() { pl.p.set(LOFT.x + 17.6, LOFT.y + .1, LOFT.z - 2.8); pl.v.set(0, 0, 0); pl.fly = false; pl.ground = true; pl.yaw = -.5; pl.pitch = first ? .3 : -.05; pl.face = pl.yaw + Math.PI; snapCam(); } // on the roof just outside, looking up between the towers at the planet. From behind, that would hide you
const tied = () => loot.busy() || heat.busy() || !!glitch?.film;
const lootHome = what => { closeSheets(); if (what === 'shop') return sheet('shopS'); if (what && heat.busy()) return; if (what === 'bounty') return bounty.now ? hint('Finish your current bounty first.', 3) : toggleBounty();
  if (what === 'duel') return enterPit('duel');
  if (what === 'go') go([LOFT.x + 14, LOFT.y + .1, LOFT.z], Math.PI / 2, 'The loft'); else if (what === 'shift' && mode === 'play' && !fadeFn) { if (below || ride || club || swimming) return hint('Go out into the open first.', 2.5); if (eras.on) return hint('The years are still going by.', 2); race.stop(); stand(); endConga(); flyer.gone(); loot.courier(); } canvas.focus(); };
const chased = () => (race.active && !battle.active) || !!((loot?.hot || heat?.hot) && !(club && !club.roof) && !ride && !below);
// What the visor points at in first person, and what it warns you of.
const close = createNearMiss({ pl, focus, snd, hint }), after = () => tag.active ? tag.hunter ? [{ p: tag.hunter.p, reach: 2.6, own: !tag.card }] : [] : hunt.active ? hunt.card ? [] /* time does not wait for one of you */ : hunt.list.map(a => ({ p: a.p, reach: 3.1, own: true, off: a.out > 0 || a.mode !== 'chase' || hunt.clock < 0 })) : xeno.active ? null : heat.mode === 'chase' && !heat.deal ? [...heat.threats().map(p => ({ p, reach: 2.4 })), ...(loot.hot ? loot.drones.filter(d => d.on && d.stun <= 0).map(d => ({ p: d.p, own: true, reach: 2.6 })) : [])] : loot.active && loot.hot ? loot.drones.filter(d => d.on).map(d => ({ p: d.p, own: true, reach: 2.6, off: d.stun > 0 })) : null; // after: who is trying to catch you
const guide = createGuide(), route = createRoute(scene, pl, hint), theirs = createRoute(scene, pl, hint, '#ff8a3a'), NOWHERE = { goal: null, other: null, danger: [] }, wayOn = v3(); let guided = store.get('guide', true);
$('afterimages').checked = afterimages; $('afterimages').onchange = e => { afterimages = e.target.checked; store.set('afterimages', afterimages); };
$('guide').checked = guided; $('guide').onchange = e => { guided = e.target.checked; store.set('guide', guided); };
function guidance() {
  let goal = null, other = null; const danger = [], to = (p, name) => p && (goal = { p, name }), beware = (list, reach) => { for (const p of list) danger.push({ p, reach }); };
  if (xeno.active) { beware(xeno.foes.filter(f => f.st !== 'dead' && !f.mate && f.hp > 0).map(f => f.p), 16); const g = raids.goal() || wastes.goal() || siege.goal() || (squad.on && squad.town?.now.stage !== 'last' ? null : rifts.goal()) || trouble.goal(); if (g) to(g.p, g.name); }
  else if (roofs.active) to(roofs.goal, 'NEXT');
  else if (trial.active) to(trial.goal, 'RING');
  else if (runs.active) { if (runs.mark(wayOn)) to(wayOn, 'PATH'); }
  else if (tag.active) { if (tag.it === tag.you) { const a = tag.mark || [...tag.others].sort((a, b) => a.p.distanceTo(pl.p) - b.p.distanceTo(pl.p))[0]; to(a.p, 'CATCH ' + a.name.toUpperCase()); } else if (tag.it) beware([tag.it.p], 45); }
  else if (hunt.active) beware(hunt.list.map(a => a.p), 34);
  else if (loot.active) { if (loot.relic) { if (loot.destination) to(loot.destination, loot.drop ? 'GOON DROP' : 'LOFT'); } else if (loot.drop) to(loot.drop.at, loot.shift?.holding ? 'DROP OFF' : loot.shift?.goons ? 'PACKAGE' : 'PARCEL'); if (loot.hot) beware(loot.drones.filter(d => d.on).map(d => d.p), 45); if (loot.wanted) beware(heat.threats(), 60); }
  else if (heat.active) {
    beware(heat.threats(), heat.mode === 'chase' ? 60 : 30);
    if (!below && !ride && !club && !inWarren(pl.p) && !inMall(pl.p)) { const spots = [...shafts.map(([x, z]) => [x, .15, z]), [-320, .15, 131]].sort((a, b) => Math.hypot(a[0] - pl.p.x, a[2] - pl.p.z) - Math.hypot(b[0] - pl.p.x, b[2] - pl.p.z)); to(wayOn.set(...spots[0]), 'HIDE'); }
  }
  if (route.goal) to(route.goal.p, route.goal.name);
  if (!goal && !race.active && !xeno.active) { const g = glitch.goal(); if (g) to(g.p, g.name); }
  if (!goal && !race.active && rifts.now && !rifts.now.crew) { const g = rifts.goal(); if (g) to(g.p, g.name); }
  if (!goal && !race.active && siege.now) to(siege.goal().p, 'WARREN');
  if (!goal && !race.active && trouble.now) { const g = trouble.goal(); if (g) to(g.p, g.name); }
  if (quest().now && !race.active && !xeno.active && !heat.active) { const g = quest().goal(); if (g) to(g.p, g.name); other = quest().also?.() || null; } // whoever you hunt comes before a place you picked on the map
  if (!goal && !race.active && !xeno.active && !heat.active) { const g = ideas.goal(); if (g) to(g.p, g.name); }
  return { goal, other, danger };
}
function policing(dt) {
  const p = pl.p, cover = below ? 'under' : club && danceOn ? 'crowd' : inWarren(p) && p.y < 180 ? 'warren' : inMall(p) && p.y < 47 ? 'mall' : '';
  heat.update(dt * focus.rate, { W, below, hidden: !!ride || !!(club && !club.roof && !below) || swimming || (!loot.relic && loot.inside(p)), cover, riding: !!ride, swimming, low: !below && !swimming && p.y < 52 && Math.abs(p.x) < 385 && Math.abs(p.z) < 300, era: eraNow(), idle: !quest().now && (!race.active || (xeno.active && xeno.kind === 'swat')) && (!loot.active || loot.wanted), open: !below && !ride && !club && !swimming && !cover && !sitting, soft: calm });
}
function toggleBattle(cup, challenger) {
  if (!battle.active && (tied() || poss.now)) return closeSheets();
  closeSheets(); if (battle.active) { const result = battle.stop(true); snapCam(); return hint('You leave the floor.' + (result || ''), 3); }
  if (mode !== 'play' || fadeFn || race.active) return;
  if (ride) return hint('Get off the train first.', 2.5);
  const begin = () => { stand(); endConga(); flyer.gone(); setTiming('normal', true); danceOn = false; pl.fly = false; $('t-fly').classList.remove('on'); if (cup === true && loot.save.credits < 20) return hint('You need 20 credits to enter.', 2.5); if (!battle.room4(W, club)) return hint('There is no room to dance here. Try the middle of the floor.', 3); if (!battle.launch(W, club, below ? basement.scene : scene, calm, challenger || pit.rival(cup === true))) hint('There is no room to dance here. Try the middle of the floor.', 3); };
  if (club) return begin();
  if (eras.on || eras.at > .5) return hint(eras.on ? 'The years are still going by.' : 'The clubs have been shut for centuries. SUMP, under the street, still plays.', 4);
  const c = [...CLUBS].sort((a, b) => a.spawn.distanceTo(pl.p) - b.spawn.distanceTo(pl.p))[0], q = c.W(0, .3, 2, v3());
  flash(() => { changeLevel(false); pl.p.copy(q); pl.v.set(0, 0, 0); pl.fly = false; club = c; begin(); snapCam(); });
}
// The two games that never leave the Warren. You are taken there if you are somewhere else.
// Where that is: the nearest place of the net to the middle, or to you if you are in the Warren already.
function entry(net, hunting, foot, here) { let n = 0, s = 1e9; net.points.forEach((p, i) => { if (foot && !p.stand) return; const d = (foot && here ? p.distanceTo(pl.p) : Math.hypot(p.x + 294, p.z - 212)) + Math.abs(p.y - (hunting || foot ? .5 : 6)) * 2; if (d < s) { s = d; n = i; } }); return net.points[n]; }
function nook(hunting, foot) { alleys.ready(W); const net = foot ? alleys.foot : alleys; return tag.nooks(W, net, entry(net, hunting, foot), foot); }
function startAlleys(hunting, foot, card) { // card: a game with friends
  closeSheets(); if (!card && (hunting ? hunt.active : tag.maze)) return toggleTag(); if (!card && room?.begin(hunting ? 'hunt' : 'tag', foot ? 'walk' : 'alley')) return; if (fadeFn || mode !== 'play') return; if (!card) { if (tied() || poss.now || siege.now || rifts.now || xeno.active) return hint(BUSY, 3); if (eras.on) return hint('The years are still going by.', 2); if (ride) return hint('Get off the train first.', 2.5); }
  flash(() => {
    race.stop(); stand(); endConga(); flyer.gone(); setTiming('normal', true); danceOn = false; const here = !below && !club && !swimming && alleys.inside(pl.p); changeLevel(false); alleys.ready(W); const net = foot ? alleys.foot : alleys, P = net.points;
    if (card) pl.p.set(...card.at[card.me]); else if (!here || foot || P[net.find(pl.p)].distanceTo(pl.p) > 6) pl.p.copy(entry(net, hunting, foot, here));
    pl.v.set(0, 0, 0); if (foot) { pl.fly = false; pl.ground = true; $('t-fly').classList.remove('on'); } else { if (!hunting && !card && pl.p.y < 3) pl.p.y += 1.5; if (!hunting || pl.fly) setFly(true); } newSong(); club = null; snapCam();
    if (!hunting) { tag.launch(W, null, { pay: n => loot.pay(n), foot }, card); hint(foot ? 'Tag on foot! ' + say3('Hold Boost to run. Jump, and run at a wall to climb it.', `Hold ${key('run')} to run. ${key('up')} jumps, and running at a wall climbs it.`, `Hold ${btn('run')} to run. ${btn('up')} jumps, and running at a wall climbs it.`) : 'Tag inside the Warren. Whoever is it must touch someone. Quit from the menu.', 6); }
    else { hunt.launch(W, undefined, foot, card); hint(card ? say3('Hide! Camouflage hides you while you stand still, Fast motion helps you get away. Free whoever is caught: stand beside them.', `Hide! ${key('focus')} camouflages you while you stand still, or makes you fast when they are close. Free whoever is caught: stand beside them.`, `Hide! ${btn('focus')} camouflages you while you stand still, or makes you fast when they are close. Free whoever is caught: stand beside them.`) : say3('Hide! Tap Camouflage to vanish while you stand still, and Fast motion when they are close.', `Hide! ${key('focus')} camouflages you while you stand still, or makes you fast when they are close. ${key('view')} shows them through walls.`, `Hide! ${btn('focus')} camouflages you while you stand still, or makes you fast when they are close. First person shows them through walls.`), 8); }
  });
}
const canQuit = () => race.active || loot?.active || quest()?.now || rifts?.now || siege?.now ||
  glitch?.job || goons?.now || poss?.now || bets?.on || raids?.active || trouble?.now || gang?.on || mode === 'channel';
function quitGame() {
  closeSheets();
  if (mode === 'channel') return setMode('play');
  if (battle.active) return toggleBattle();
  if (rifts?.now) return rifts.quit();
  if (glitch?.job) return glitch.drop('You left the job.');
  if (xeno.active) return toggleFight();
  if (quest()?.now) return quest().give();
  if (siege?.now) return siege.ended('fled');
  if (loot.active) return loot.quit();
  if (bets?.on) bets.leave();
  if (gang?.on) gang.stop();
  if (trouble?.now) trouble.gone();
  if (goons?.now) goons.gone();
  if (poss?.now) poss.quit();
  race.stop(); snapCam(); hint('Activity ended.', 2);
}
$('quitGame').onclick = quitGame;
function toggleTag() { if (tag.active || hunt.active) { closeSheets(); race.stop(); return hint('Game over', 2); } startTag(); }
// Someone who comes over when you hang in the air for a while.
const flyer = createFlyer(scene, CLUBS, { hint, race: startRun, tag: startTag, dance: (q, id) => { dancePose(q, false, id); return 0; } });
/* A conga line, started on a dance floor. It follows wherever you walk or fly until you call it off. */
function toggleConga() {
  if (conga.active) return endConga(true);
  if (!club || ride || race.active || sitting) { if (!sitting) hint('Find a dance floor first, then start a conga line.', 2.5); return; }
  danceOn = true; conga.start(pl.p, pl.face, p => !W.solid(p.x, p.y + .8, p.z) && Math.abs(W.floor(p.x, p.z, p.y) - p.y) < .6);
  hint(say3('Lead the way. The line follows you on foot or in the air.', `Lead the way, on foot or in the air. ${key('conga')} ends the line.`, `Lead the way, on foot or in the air. ${btn('conga') || btn('sky')} ends the line.`), 5);
}
function endConga(say) { if (!conga.active) return; conga.stop(); danceOn = false; if (say) hint('The line breaks up.', 1.8); }
function toggleRace() {
  closeSheets();
  if (race.active) { race.stop(); hint('Race ended', 2); return; }
  if (fadeFn || mode !== 'play' || tied()) return;
  changeLevel(false);
  setFly(true);
  danceOn = false;
  newSong();
  race.launch();
  snapCam();
}
$('raceStart').onclick = toggleRace; $('goonStart').onclick = () => toggleGoons(); $('tagStart').onclick = toggleTag; $('alleyStart').onclick = () => startAlleys(false); $('huntStart').onclick = () => startAlleys(true); $('alleyFoot').onclick = () => startAlleys(false, true); $('huntFoot').onclick = () => startAlleys(true, true); for (const r of ROUTES) $('roof-' + r.id).onclick = () => { if (roofs.run === r) { race.stop(); closeSheets(); } else startRoof(r); }; $('loftStart').onclick = () => sheet('loftS'); $('sparStart').onclick = toggleSpar; $('raidStart').onclick = toggleRaid; $('possStart').onclick = togglePossession; $('glitchStart').onclick = () => crystal.call(); $('siegeStart').onclick = toggleSiege; $('riftStart').onclick = toggleRifts; $('modesBody').onclick = e => { const g = games.get(e); if (g) { games.tell(g); closeSheets(); g[3](); } }; $('b-fights').onclick = $('fightsStart').onclick = () => sheet('fightS'); $('fightS').addEventListener('click', e => { const duo = e.target.closest('[data-duo]')?.dataset.duo; if (duo) return together(duo); const g = e.target.closest('[data-pit]')?.dataset.pit; if (g) g === 'list' ? sheet('rankS') : g === 'bet' ? sheet('betS') : enterPit(g.startsWith('all') ? 'all' : g, +g.slice(3) || 0); }); $('f-crew').onclick = () => { xeno.crew(); canvas.focus(); }; $('rankStart').onclick = () => sheet('rankS'); $('beckon').onclick = () => callOut(); $('lockOn').checked = store.get('lockOn', true); $('lockOn').onchange = e => { xeno.aim.follow = e.target.checked; }; { const b = $('f-target'); b.addEventListener('pointerdown', e => { e.preventDefault(); touchAim = true; xeno.target(); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => { touchAim = false; }); b.addEventListener('click', e => { if (!e.detail) xeno.target(); }); } $('f-taunt').onclick = () => { xeno.taunt(); canvas.focus(); }; $('f-over').onclick = () => { xeno.overblast(); canvas.focus(); }; $('f-nova').onclick = () => { xeno.nova(); canvas.focus(); }; $('f-mach').onclick = () => mach.go(canMach()); $('f-rubble').onclick = () => xeno.rubble();
// The combos of every style, in the menu. P is a punch, K a kick.
$('combos').innerHTML = `<h4>Grabs, in every style: Punch and Kick together</h4><dl>${[['P + K', 'What your style does'], ['and steer to the side', 'Giant swing'], ['and steer away', 'Shoulder throw'], ['and Jump', 'Sky toss'], ['in the air', 'Meteor drop'], ['on a big one', 'Overhead throw, Powerbomb'], ['on one who reels, others near', 'Human club, with Warp and Throws'], ['on one who reels, alone', 'Rag doll'], ['Street', 'Suplex, Shoulder throw, Giant swing'], ['Cyclone', 'Whirlwind slam, Giant swing'], ['Flurry', 'Rapid fire, Shoulder throw'], ['Titan', 'Powerbomb, Overhead throw'], ['Mind', 'Hands off'], ['on one nearly beaten', 'Power drain, once you own it'], ['Hold Jump in the air', 'Meteor stomp'], ['Hold Blast at full power, then P', 'Overdrive blast']].map(([k, n]) => `<div><dt>${k}</dt><dd>${n}</dd></div>`).join('')}</dl>` + [...STYLES, { id: 'giant', name: 'Against anything bigger than you, in every style' }, { id: 'full', name: 'The same at full power: on its head' }].map(s => { const seen = new Set(); return `<h4>${s.name}</h4><dl>${strings(s.id).filter(([, n]) => !seen.has(n) && seen.add(n)).map(([k, n]) => `<div><dt>${k.length > 5 ? k[0] + ' × ' + (k.length - (k.at(-1) !== k[0])) + (k.at(-1) !== k[0] ? ' ' + k.at(-1) : '') : [...k].join(' ')}</dt><dd>${n}</dd></div>`).join('')}</dl>`; }).join(''); for (const k of ['blast', 'tower']) { const b = $('f-' + k); b.addEventListener('pointerdown', e => { e.preventDefault(); xeno?.hold(k, true); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => xeno?.hold(k, false)); } $('f-style').onclick = () => { xeno.style(); canvas.focus(); }; $('shopStart').onclick = () => sheet('shopS'); $('focusButton').onclick = $('fightFocus').onclick = () => { useFocus(); canvas.focus(); }; $('fightStart').onclick = $('fightQuit').onclick = () => { toggleFight(); canvas.focus(); }; $('battleStart').onclick = $('battleButton').onclick = $('battleQuit').onclick = () => { toggleBattle(); canvas.focus(); }; for (const r of RUNS) $('run-' + r.id).onclick = () => runs.run === r ? (race.stop(), closeSheets()) : startRun(r); $('congaButton').onclick = $('congaMenu').onclick = () => { closeSheets(); toggleConga(); canvas.focus(); };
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
    playlist ? 'Game music is off. Control playback in the other tab. Press ' + key('nextStation') + ' in the city to restore game music.' : playlistHelp;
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
  if (jam.ask('station', id)) return;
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
  const ids = ['auto', ...Object.keys(stations)].filter(id => id !== 'disc' || !jam.track), from = jam.track ? jam.song.st : station;
  setStation(ids[(ids.indexOf(from) + d + ids.length) % ids.length]);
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
function restart(track) { const m = snd.live[track]?.media; if (m && !jam.track) m.currentTime = 0; }
// Clubs, SUMP, races and the wheel keep their own lineup. The two underground rooms mix breaks with techno and house, so skipping there keeps to one side.
const mixed = id => id === 'sump' || id === 'den';
function skipLineup(id, d) {
  const before = activeTrack(id), from = shift[id] || 0, length = lineup(id, skyList()).length;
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
function warrenRadio() {
  const ear = mode === 'play' ? pl.p : cam.position;
  return !ride && !club && ear.y < 180 && inWarren(ear, 3);
}
function eventRadio() {
  return inTunnels() || warrenRadio() ? 'underground' : 'race';
}
function heard() {
  if (jam.track) return 'jam';
  if (mode === 'wheel') return 'wheel';
  if (chased()) return eventRadio();
  if (ride && mode === 'play') return station === 'auto' ? 'city' : 'station';
  if (inTunnels()) return club?.id ?? (loud === 'sump' ? 'sump' : 'underground');
  return club?.id ?? (station !== 'auto' ? 'station' : loud || 'city');
}
function skip(d) {
  if (playlist) return restoreMusic();
  if (jam.ask('skip', d)) return; // for the whole room
  if (drifting('sewer')) return; // the sewer plays its own chosen track
  if (!snd.c) return hint('Sound is off', 2);
  let id = heard();
  if (id !== 'underground' && id !== 'sump' && id !== 'station' && (!club || ride) && !race.active && mode !== 'wheel') {
    setStation(stationOf(activeTrack(id))); // stay with the genre that was playing
    id = 'station';
  }
  const moved = id === 'station' ? stepSong(d) : skipLineup(id, d), T = TRACKS[activeTrack(id)];
  hint(moved ? T.title + ' / ' + T.genre : 'No other song ready in this genre', 2.4);
}
// Move on when a song ends. Synth loops have no end, so they get two slots.
function playStation() {
  const now = snd.c.currentTime, passed = now - songClock;
  songClock = now;
  if (passed < 1) songTime += passed;
  const m = snd.live[stationTrack()]?.media;
  if (m ? m.duration - m.currentTime < 1.5 : songTime > slot * 2) stepSong(1);
}
function selectSky(i, announce=true) { skyI=i; store.set('mergedSky', i); document.body.dataset.sky=i===1||violet?'night':i===0?'blue':'day'; document.querySelectorAll('[data-sky-choice="3"]').forEach(b=>b.lastChild.textContent=b.lastChild.textContent.replace(/Day|Fog/,violet?'Fog':'Day')); document.querySelectorAll('[data-sky-choice]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.skyChoice===i)));  skies(); if(announce && mode!=='title') hint(skyName(i),2); }
const skies = () => { for (const b of document.querySelectorAll('.when [data-sky-choice]')) b.textContent = skyName(+b.dataset.skyChoice); }; // they have other names in other years and in Night City
function nextSky() { skyBefore = null; selectSky((skyI+1)%4); }
document.querySelectorAll('[data-sky-choice]').forEach(b=>b.onclick=()=>{selectSky(+b.dataset.skyChoice); if(mode==='play' && !openSheet()) canvas.focus();}); selectSky(skyI,false); function nextPic() { pic = (pic + 1) % PICS.length; scale = 1; frames = slow = fast = 0; store.set('quality', pic); size(); hint('Picture: ' + PICS[pic].name, 2); }
const saves = createSaves(), menu = createMenu();
$('worldMap').onclick = () => sheet('mapS');
const fightGroups = $('fightGroups'), [friends, pitGroup, street] = fightGroups.querySelectorAll('.mapg > section');
const fightPages = categories(fightGroups, ['Pit', 'Goonz', 'City', 'Friends'], i => {
  [pitGroup, $('goonGroup'), street, friends].forEach((group, n) => group.hidden = i !== n);
});
const lookPages = categories($('lookS').querySelector('.looks'), ['Outfits', 'Hair & skin', 'Body', 'Face', 'Clothes', 'Colours', 'Saved'], i => {
  let group = -1;
  for (const el of $('lookBody').children) {
    if (el.tagName === 'H3' && el.textContent !== 'Body') group++;
    el.hidden = group !== i;
  }
});
$('lookBody').addEventListener('lookrefresh', lookPages.refresh);
const parents = [];
for (const id of ['menuS', 'fightS', 'lookS', 'shopS', 'modesS']) {
  const help = document.createElement('small');
  help.className = 'padHelp';
  $(id).querySelector('header').after(help);
}
function backSheet() {
  const prev = parents.pop();
  if (!prev) return closeSheets();
  sheet(prev.id, true);
  for (const [el, top] of prev.scroll) el.scrollTop = top;
  if (prev.focus?.getClientRects().length) prev.focus.focus({preventScroll:true});
  else if (prev.id === 'shopS') $('shopBody').querySelector('[data-look]')?.focus();
}
function sheet(id, returning = false) {
  const before = openSheet();
  if (!returning && before && before.id !== id && ['menuS','shopS','fightS','loftS'].includes(before.id)) {
    parents.push({id: before.id, focus: document.activeElement, scroll: [...before.querySelectorAll('.card,.page,.in,#fightGroups')].map(el => [el, el.scrollTop])});
  }
  closeSheets(true);
  const header = $(id).querySelector('header');
  if (header) {
    let back = header.querySelector('[data-back]');
    if (!back) {
      back = document.createElement('button');
      back.dataset.back = '';
      back.textContent = 'Back';
      back.onclick = backSheet;
      header.querySelector('h2')?.after(back);
    }
    back.hidden = !parents.length;
  }
  saves.quiet(); document.exitPointerLock?.(); $(id).hidden = false; $(id).querySelector('[data-close]').focus(); if (id === 'mapS') { skies(); listMates(); drawMap(); } if (id === 'menuS') { room?.write(); $('quitGame').hidden = !canQuit(); } if (id === 'loftS') loot.write(); if (id === 'shopS') { shop.write(); shop.focus(); } if (id === 'lookS') myLook.write(); if (id === 'rankS') pit.write(); if (id === 'betS') bets.write(); if (id === 'modesS') games.show(); if (id === 'fightS') { $('joinMonsters').hidden = !room?.on || race.active; drawRanks?.();
    const locked = !standings(store).open && !goons.fight;
    $('goonStart').disabled = locked;
    $('goonStart').querySelector('small').textContent = locked ? 'Reach the top 3 in Pit combat' : 'Meet the Goons in the Warren';
    pit.brief(); $('siegeStart').querySelector('b').textContent = siege.on ? 'Leave the siege' : 'Siege of the Warren'; $('riftStart').querySelector('b').textContent = rifts.now ? 'Leave the rift siege' : 'Rift siege'; }
  if (pad.using && id !== 'shopS') {
    $(id).querySelector('.groupNav [aria-pressed=true], [role=tab][aria-selected=true]')?.focus();
  }
}
function closeSheets(keepHistory = false) { if (keepHistory !== true) parents.length = 0; controls.close(); document.querySelectorAll('.sheet').forEach(s => s.hidden = true); canvas.focus(); }
document.querySelectorAll('[data-close]').forEach(b => b.onclick = closeSheets); document.querySelectorAll('.sheet').forEach(s => s.addEventListener('pointerdown', e => e.target === s && closeSheets()));
$('b-map').onclick = $('mini').onclick = () => sheet('mapS'); $('keysStart').onclick = () => sheet('keysS'); $('b-menu').onclick = () => sheet('menuS'); $('b-equip').onclick = () => sheet('shopS'); $('b-quests').onclick = questMenu; $('b-pic').onclick = nextPic; $('prev').onclick = () => skip(-1); $('next').onclick = () => skip(1); $('b-wheel').onclick = () => { closeSheets(); setMode('wheel'); }; $('b-drift').onclick = () => { closeSheets(); startDrift(); };
$('vol').value = store.get('vol', 80); snd.vol = $('vol').value / 100; $('vol').oninput = e => { snd.setVol(e.target.value / 100); store.set('vol', +e.target.value); }; $('sens').value = sens * 100; $('sens').oninput = e => { sens = e.target.value / 100; store.set('sens', sens); }; $('inv').checked = inv; $('inv').onchange = e => { inv = e.target.checked; store.set('inv', inv); }; $('calm').checked = calm; $('calm').onchange = e => { calm = e.target.checked; store.set('calm', calm); };
$('disc').onchange = async e => { const f = e.target.files[0]; if (!f) return; $('discn').textContent = 'Reading ' + f.name; try { if (!snd.c) startSound(); const b = await snd.c.decodeAudioData(await f.arrayBuffer()); snd.addDisc(b, f.name.replace(/\.[^.]+$/, '')); if (playlist) restoreMusic(); stations.disc = { name: 'Your track', list: ['disc'] }; listStations(); setStation('disc'); $('discn').textContent = 'Now playing ' + f.name; } catch { $('discn').textContent = 'That file could not be read as audio. Try an MP3 or WAV.'; } };
const hold = (id, k, tap) => { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); keys[k] = true; tap?.(); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => keys[k] = false); }; hold('t-up', 'Space', () => act.Space()); hold('t-down', 'KeyC'); bindTouchRun(); $('t-fly').onclick = () => fighting() ? xeno.dash() : act.KeyF(); $('t-act').onclick = () => xeno.active || act.KeyE(); $('t-act').addEventListener('pointerdown', () => xeno.active && xeno.press(true)); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) $('t-act').addEventListener(n, () => xeno?.press(false)); $('t-view').onclick = () => fighting() ? xeno.shock() : act.KeyV();
{ const s = $('stick'), n = s.firstElementChild; let id = null; const mv = e => { if (e.pointerId !== id) return; const r = s.getBoundingClientRect(); let x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.x = x; stick.y = y; n.style.transform = `translate(${x * 40}px,${y * 40}px)`; }; s.addEventListener('pointerdown', e => { id = e.pointerId; s.setPointerCapture(id); mv(e); }); s.addEventListener('pointermove', mv); for (const k of ['pointerup', 'pointercancel']) s.addEventListener(k, () => { id = null; stick.x = stick.y = 0; n.style.transform = ''; }); }
if (touch) $('touch').hidden = false;
// The hidden club joins the map only once the player has walked in.
const venues = () => [...CLUBS, ...(cash ? [cash] : []), ...(den && denFound ? [den] : [])], said = c => c === den ? 'Dark techno and jungle, in the Warren' : c.what || TRACKS[resident(c.id)].genre;
const quarter = p => { const x = p.x, z = p.z, ax = Math.round(x / P), az = Math.round(z / P); return onBridge(p) ? (x > 0 ? 'East bridge' : 'West bridge') : Math.abs(x) > EDGE_X || Math.abs(z) > 304 ? (z > 290 && x > PIER.x0 && x < PIER.x1 && p.y > -1 ? 'The pier' : eras.level < -6 ? 'The dry sea' : 'Open water') : ax === 0 && az === 0 ? 'Halo Plaza' : ax === -1 && az === -1 ? 'Glass Garden' : ax === 2 && az === 2 ? 'Mirrorball Park' : inWarren(p, 3) ? 'The Warren' : inMall(p, 4) ? 'PRISM' : ax === -3 && az === -3 ? 'Blue Hour Park' : z > 180 ? 'Southbank' : z < -180 ? 'North Quay' : x > 180 ? 'East Dock' : x < -180 ? 'West Yards' : Math.abs(x - LOFT.x) < LOFT.w / 2 + 14 && Math.abs(z - LOFT.z) < LOFT.d / 2 + 3 && Math.abs(p.y - LOFT.y) < 5 ? 'The loft' : 'Midtown'; }; // the name of a part of the city
// Your friends on the map: where each of them is, and a way there.
function listMates() {
  const on = room.on, box = $('mates'); $('mapMates').hidden = !on; if (!on) return; const game = room.playing && room.game?.kind === 'tag';
  const rows = [...room.people.values()].sort((a, b) => a.slot - b.slot).map(a => { const p = a.to, era = a.era !== Math.round(eras.at), fresh = performance.now() / 1000 - a.at < 20, ok = fresh && !era && a.place < 2, can = ok && !game;
    const at = !fresh ? 'No signal' : era ? `In ${YEARS[a.era]}` : a.place === 2 ? 'Busy, or on a train' : game ? 'In the game' : a.place === 1 ? warren.lower.inside(p) ? 'Lower Warren' : basement.pit.inside(p) ? 'The Pit' : cash.inside(p) ? 'CA$H ONLY' : 'Underground' : CLUBS.find(c => c.inside(p))?.name || quarter(p); return { a, can, at, far: ok && !game ? `${Math.round(p.distanceTo(pl.p) / 10) * 10} m` : '' }; });
  while (box.children.length > rows.length) box.lastChild.remove(); while (box.children.length < rows.length) { const b = document.createElement('button'); b.innerHTML = '<i></i><span><b></b><small></small></span><small></small>'; b.onclick = () => room.visit(+b.dataset.slot); box.append(b); }
  rows.forEach((r, i) => { const b = box.children[i], [dot, text, far] = b.children, put = (n, s) => { if (n.textContent !== s) n.textContent = s; }; b.dataset.slot = r.a.slot; b.disabled = !r.can; b.title = r.can ? 'Go to ' + r.a.name : ''; dot.style.background = room.colour(r.a.slot); put(text.firstChild, r.a.name); put(text.lastChild, r.at); put(far, r.far); });
}
function listPlaces() { $('places').innerHTML = [...venues().map((c, i) => `<button data-c="${i}"><i style="background:${c.trim}"></i><span><b>${c.name}</b><small>${said(c)}${c.roof ? ', on a roof' : ''}</small></span><small>${c === den ? 'Found' : c.deep ? 'Below' : TRACKS[resident(c.id)].bpm + ' BPM'}</small></button>`), ...PLACES.map((p, i) => `<button data-p="${i}"><i style="background:${p.c};box-shadow:0 0 0 1px #0b2230"></i><span><b>${p.n}</b><small>${p.d}</small></span></button>`)].join(''); }
listPlaces();
$('places').onclick = e => { const b = e.target.closest('button'); if (!b || (heat.busy() && !closeSheets())) return; if (b.dataset.c) { const c = venues()[b.dataset.c]; go([c.spawn.x, c.spawn.y, c.spawn.z], c.rot * Math.PI / 2, c.name, !!c.deep); } else { const p = PLACES[b.dataset.p]; go(p.p, p.y, p.n, p.down); } };
const seaInk = () => eras.to > 0 && !eras.on ? '#8a8457' : '#0a6f9c'; // dry land on the map too
let mapImg; function baseMap() { const Z = 900, c = document.createElement('canvas'); c.width = c.height = Z; const x = c.getContext('2d'), k = Z / 820, T = v => (v + 410) * k; x.fillStyle = seaInk(); x.fillRect(0, 0, Z, Z); x.strokeStyle = 'rgba(255,255,255,.14)'; for (let i = 0; i < 18; i++) { x.beginPath(); x.arc(Z / 2, Z / 2, 410 + i * 14, 0, 7); x.stroke(); } x.fillStyle = '#29404d'; x.fillRect(T(-EDGE_X), T(-304), 2 * EDGE_X * k, 608 * k); x.fillStyle = '#c9a97e'; x.fillRect(T(PIER.x0), T(304), 56 * k, 68 * k); x.fillStyle = '#c9f02e'; x.fillRect(T(PIPE.x - 5), T(PIPE.mouth), 10 * k, 12 * k); for (let i = -4; i <= 4; i++) for (let j = -3; j <= 3; j++) { x.fillStyle = (i === 2 && j === 2) || (i === -3 && j === -3) ? '#86b95c' : i === 0 && j === 0 ? '#f4fbfd' : i === -1 && j === -1 ? '#5aa8f0' : '#b9ced7'; x.beginPath(); x.roundRect(T(i * P - 32), T(j * P - 32), 64 * k, 64 * k, 8); x.fill(); } x.fillStyle = '#4d3f74'; x.fillRect(T(MALL.x - 68), T(MALL.z - 68), 136 * k, 136 * k); x.fillStyle = '#ff9ae0'; for (const a of [-1, 1]) for (const b of [-1, 1]) x.fillRect(T(MALL.x + a * 38 - 30), T(MALL.z + b * 38 - 30), 60 * k, 60 * k); x.fillStyle = '#e9fbff'; x.beginPath(); x.arc(T(MALL.x), T(MALL.z), 20 * k, 0, 7); x.fill(); x.fillStyle = '#4a3a3c'; x.fillRect(T(-368), T(136), 148 * k, 148 * k); x.fillStyle = '#c98a7c'; for (const [a, b, w, d] of warren.layout) x.fillRect(T(a), T(b), w * k, d * k); x.strokeStyle = '#fff'; x.lineWidth = 6; x.beginPath(); for (const [a, b] of trackPlan) if (Math.abs(a) < 420) x.lineTo(T(a), T(b)); x.stroke(); x.strokeStyle = '#d98a3a'; x.setLineDash([14, 7]); x.beginPath(); for (const [a, b] of oldPlan) x.lineTo(T(a), T(b)); x.stroke(); x.setLineDash([]); for (const s of OLD_STOPS) if (!s.under) { x.fillStyle = '#ff9a3a'; x.fillRect(T(s.x) - 9, T(s.z) - 9, 18, 18); } for (const s of STOPS) { x.fillStyle = '#c9f02e'; x.fillRect(T(s.x) - 9, T(s.z) - 9, 18, 18); } x.fillStyle = '#17303e'; x.beginPath(); x.arc(T(0), T(0), 14, 0, 7); x.fill(); x.lineWidth = 5; x.strokeStyle = '#17303e'; x.beginPath(); x.arc(T(-168), T(344), 22, 0, 7); x.stroke();
  for (const [sx,sz] of shafts) {
    x.beginPath(); x.arc(T(sx),T(sz),8,0,Math.PI*2);
    x.fillStyle='#33ffeb'; x.fill(); x.lineWidth=3; x.strokeStyle='#051023'; x.stroke();
  }
  mapImg = c; return c; }
function drawMap() { const c = $('big'), x = c.getContext('2d'), k = 900 / 820, T = v => (v + 410) * k; if (below) {
    x.drawImage(inked(basement.layout),0,0);
    x.textAlign='center'; x.font='bold 21px sans-serif'; x.fillStyle='#fff';
    x.fillText('B1   /   CYAN EXITS     +     PINK RAVE',450,90);
    x.fillText('Select a surface destination to leave',450,820);
    arrow(x,T(pl.p.x),T(pl.p.z),16); party.big(x, T);
    return;
  }
  x.drawImage(inked(mapImg || baseMap()), 0, 0);
  x.font='bold 21px sans-serif'; x.fillStyle='#fff'; x.textAlign='center';
  x.fillText((violet ? 'PINK' : 'CYAN') + ' DOTS / B1 STREET HATCHES',450,65);
  x.textAlign = 'center'; for (const q of venues()) { x.fillStyle = q.trim; x.strokeStyle = '#0b2230'; x.lineWidth = 4; x.beginPath(); x.arc(T(q.x), T(q.z), 19, 0, 7); x.fill(); x.stroke(); x.font = '700 21px Saira, sans-serif'; x.lineWidth = 6; x.strokeStyle = '#eef8fb'; x.lineJoin = 'round'; x.strokeText(q.name, T(q.x), T(q.z) + 44); x.fillStyle = '#0b2230'; x.fillText(q.name, T(q.x), T(q.z) + 44); } arrow(x, T(pl.p.x), T(pl.p.z), 20); party.big(x, T); }
const arrow = (x, a, b, s) => { x.save(); x.translate(a, b); x.rotate(-pl.yaw); x.fillStyle = '#ff6410'; x.strokeStyle = '#fff'; x.lineWidth = s * .2; x.beginPath(); x.moveTo(0, -s); x.lineTo(s * .7, s * .8); x.lineTo(0, s * .4); x.lineTo(-s * .7, s * .8); x.closePath(); x.fill(); x.stroke(); x.restore(); };
$('big').onclick = e => { if (heat.busy()) return; const r = $('big').getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 820 - 410, z = (e.clientY - r.top) / r.height * 820 - 410, mate = room.on && room.dots().find(a => Math.hypot(a.p.x - x, a.p.z - z) < 16); if (mate) return room.visit(mate.slot); if (below) return;
  const shaft = shafts.find(([a,b]) => Math.hypot(a-x,b-z)<12);
  if (shaft) return go([shaft[0],.15,shaft[1]],Math.atan2(shaft[0],shaft[1]));
  const c = venues().find(c => Math.hypot(c.x - x, c.z - z) < (c.span || 30)); if (c) return go([c.spawn.x, c.spawn.y, c.spawn.z], c.rot * Math.PI / 2, c.name, !!c.deep); let y = city.world.floor(x, z, 900) + .05; go([x, y, z], pl.yaw); };
let mapT = 0, uiT = 0; const eqx = $('eq').getContext('2d'), mx = $('mini').querySelector('canvas').getContext('2d'); let npLast = '';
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
        now === 'disc' ? T.genre : T.genre + ', ' + T.bpm + ' BPM' + (source === 'jam' ? ' / Room' : '');
    }
  }
  eqx.clearRect(0, 0, 360, 20); for (let i = 0; i < 40; i++) { const v = snd.bins[1 + (i ** 1.32 / 2.6 | 0)] / 255, h = Math.round(v * 6) * 3; eqx.fillStyle = i < 30 ? ink('#6fe4ff') : '#ff8a3a'; for (let y = 0; y < h; y += 3) eqx.fillRect(4 + i * 8.9, 18 - y - 2, 7, 2); }
  const k = 900 / 820; if (!mapImg) baseMap(); mx.fillStyle = ink(seaInk()); mx.fillRect(0, 0, 272, 272); mx.save(); mx.translate(136, 136); mx.rotate(pl.yaw); mx.scale(1.15, 1.15); mx.translate(-(pl.p.x + 410) * k, -(pl.p.z + 410) * k); mx.drawImage(inked(below ? basement.layout : mapImg), 0, 0); if (!below) for (const c of venues()) { mx.fillStyle = c.trim; mx.strokeStyle = '#0b2230'; mx.lineWidth = 3; mx.beginPath(); mx.arc((c.x + 410) * k, (c.z + 410) * k, 13, 0, 7); mx.fill(); mx.stroke(); } const marks = below ? [...quest().dots(), ...goons.dots(), { p: cash, col: cash.trim }] : [flyer.dot, ...quest().dots(), ...tag.dots(), ...hunt.dots(first), ...loot.dots(), ...xeno.dots(), ...wastes.dots(), ...raids.dots(), ...heat.dots(), rivals.dot(), ...glitch.dots(), ...goons.dots(), ...trouble.dots(), ...siege.dots(), ...rifts.dots(), ...crowd.dots()]; for (const guide of marks) if (guide) { mx.fillStyle = guide.col; mx.strokeStyle = '#fff'; mx.lineWidth = 3; mx.beginPath(); mx.arc((guide.p.x + 410) * k, (guide.p.z + 410) * k, 8, 0, 7); mx.fill(); mx.stroke(); } mx.restore(); mx.save(); mx.translate(136, 136); party.small(mx, pl.yaw, 1.15 * k, 116); mx.fillStyle = '#ff6410'; mx.strokeStyle = '#fff'; mx.lineWidth = 3; mx.beginPath(); mx.moveTo(0, -16); mx.lineTo(11, 12); mx.lineTo(0, 6); mx.lineTo(-11, 12); mx.closePath(); mx.fill(); mx.stroke(); mx.restore();
  const x = pl.p.x, z = pl.p.z, ax = Math.round(x / P), az = Math.round(z / P); let nm = club ? club.name : swimming ? (inPipe(x, z) ? 'The outfall' : 'Under the sea') : below && warren.lower.inside(pl.p) ? 'Lower Warren' : below && basement.pit.inside(pl.p) ? 'The Pit' : below ? 'B1 / Storm drains' : quarter(pl.p); const sub = ride ? TRACKS[activeTrack(heard())].genre : club ? (below || club === den ? TRACKS[activeTrack(club.id)].genre : TRACKS[resident(club.id)].genre) : below ? (warren.lower.inside(pl.p) ? (pl.p.y < -22 ? 'Market / Way out to B1' : `${Math.max(1, Math.round(-pl.p.y / 3))} floors down`) : 'Cyan exits / Pink rave') : swimming ? `${Math.max(1, Math.round(SEA - pl.p.y))} m down / ${Math.max(0, Math.round(pl.p.y - W.base(x, z, pl.p.y)))} m to the bottom` : inMall(pl.p) && pl.p.y < 56 ? mallName(pl.p.y) : pl.p.y > 6 ? `${Math.round(pl.p.y)} m up` : skyName(skyI); $('place').firstChild.textContent = nm; $('place').lastChild.textContent = sub + (eras.on || eras.to ? ` / ${eras.year}` : ''); }

/* ---------- sound placement ---------- */
let loud = null; const mix = {}, rel = v3();
let raceStart = 0, wheelStart = 0, eventWas = '', eventAt = -1e9, dealt = -1e9;
function resident(id) { return id === 'dnb' ? 'nightdnb' : id; } // SUB:LEVEL has no synth score of its own
function newSong() {
  shift.race = 0; if (!snd.c) return;
  raceStart = dealt = snd.c.currentTime; const id = deal(snd.live), m = snd.live[id]?.media; if (m && !jam.track) m.currentTime = openAt[id] || 0;
}
// A race, fight, siege or rescue begins with a new song. A chase keeps the song it had if you were only out of sight for a moment.
function eventSong() {
  const now = snd.c.currentTime, what = !chased() ? '' : xeno?.active ? 'fight ' + xeno.kind : race.active ? 'race' : 'chase';
  if (what && what !== eventWas && now - dealt > 3 && (what !== 'chase' || now - eventAt > 45)) newSong();
  if (what) eventAt = now; eventWas = what;
}
function lineupTime(id) {
  return Math.max(0, (snd.c?.currentTime || 0) - (id === 'race' ? raceStart : id === 'wheel' ? wheelStart : 0) + (shift[id] || 0));
}
// What goes to the mixer. In a room everybody hears the room's song at full strength, wherever they are, and every club dances to it.
const play = m => { const id = jam.track; snd.update(id ? { [id]: [.8, 18500, 0] } : m); };
function schedule(id) {
  const shared = jam.track; if (shared) return { current: shared, next: shared, blend: 0 };
  if (id === 'station') { const song = stationTrack(); return { current: song, next: song, blend: 0 }; }
  return rotation(id, skyList(), lineupTime(id), snd.live);
}
function activeTrack(id) {
  const {current,next,blend} = schedule(id);
  return blend >= .5 ? next : current;
}
for (const [id, programs] of Object.entries(sets)) {
  const row = document.createElement('p');
  const name = CLUBS.find(c => c.id === id)?.name || (id === 'cash' ? 'CA$H ONLY' : id === 'underground' ? 'Warren / B1 / The Pit' : id === 'den' ? 'Somewhere in the Warren' : id === 'race' ? 'Races, chases and fights (shuffled)' : id === 'sump' ? 'SUMP / B1' : id === 'wheel' ? 'Ferris wheel' : id === 'mall' ? 'PRISM' : 'City radio');
  const titles = list => [...new Set(list)].map(k => TRACKS[k].title).join(' / ');
  row.textContent = name + ' / Day: ' + titles(programs[0]) + ' / Night: ' + titles(programs[1]) + (programs[2] ? ' / Clear noon: ' + titles(programs[2]) + ' / 1982 day: ' + titles(programs[3]) + ' / 1982 night: ' + titles(programs[4]) : '');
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
// In a club, bullet time takes .5 off the speed of the music and sloth time adds .5. The boombox on the Rust Line is no club.
function setTempo(dt) {
  const go = mode === 'play' && club && !ride?.old && !race.active ? 1 + (pace < 1 ? (pace - 1) / (1 - PACE.slow) : Math.min(1, (pace - 1) / (PACE.fast - 1))) * .5 : 1;
  snd.tempo += (go - snd.tempo) * (1 - Math.exp(-dt * 6)); for (const v of [.5, 1, 1.5]) if (Math.abs(snd.tempo - v) < .012) snd.tempo = v;
}
function hear() { if (!snd.c) return;
  eventSong();
  if (mode === 'wheel') {
    play(playlist ? {} : radioMix({wheel:[.68,18000,0]},schedule));
    snd.windG.gain.setTargetAtTime(.035,snd.c.currentTime,.3);
    return;
  }
  if ((!club || ride) && (!inTunnels() || ride) && !race.active && !playlist && station !== 'auto') playStation();
  metroSound();
  if (inTunnels() && chased()) { // The Pit and underground fights
    play(playlist ? {} : radioMix({ underground: [.84, 19000, 0] }, schedule)); snd.windG.gain.setTargetAtTime(.015, snd.c.currentTime, .25); return;
  }
  if (inTunnels() && !(ride && mode === 'play')) {
    const ear = mode === 'play' ? pl.p : cam.position;
    if (warren.lower.inside(ear) || basement.pit.inside(ear)) {
      const ring = cash.inside(ear), k = basement.pit.inside(ear) ? 1 : clamp(1 - ear.distanceTo(cash.door) / 46, 0, 1); // the club at the bottom is where it comes from
      loud = ring ? 'cash' : 'underground';
      play(playlist ? {} : radioMix({ [ring ? 'cash' : 'underground']: ring ? [1, 19000, 0] : [.66 + .16 * k, 7000 + 11000 * k, 0] }, schedule));
      snd.windG.gain.setTargetAtTime(.015, snd.c.currentTime, .25); return;
    }
    // SUMP fades in over the last 28 metres.
    const proximity = club ? 1 : clamp(1-(Math.max(Math.abs(ear.x),Math.abs(ear.z))-17)/28,0,1), a = proximity*Math.PI/2;
    loud = proximity > .5 ? 'sump' : 'underground';
    play(playlist ? {} : radioMix({
      underground:[.8*Math.cos(a),700+17300*(1-proximity)**2,0],
      sump:[.96*Math.sin(a),250+16750*proximity**3,0]
    },schedule));
    snd.windG.gain.setTargetAtTime(.05*(1-proximity),snd.c.currentTime,.25);
    return;
  } let best = 0, near = 0; loud = null; for (const k in mix) delete mix[k]; const cp = mode === 'play' ? pl.p : cam.position; for (const c of den ? [...CLUBS, den] : CLUBS) { rel.copy(c.door).sub(cp); const d = rel.length(), ins = c === club; let g, lp, pn = 0; if (ins) { g = 1; lp = 16000; } else if (c === den) { // only the bass gets through the walls until the door is close
      g = Math.pow(clamp(1 - d / 78, 0, 1), 1.6) * .95; lp = 95 + 1500 * Math.pow(clamp(1 - d / 13, 0, 1), 1.4); rel.copy(c.door).sub(cam.position).normalize(); pn = clamp(rel.x * Math.cos(pl.yaw) - rel.z * Math.sin(pl.yaw), -.8, .8); } else { g = Math.pow(clamp(1 - d / (c.roof ? 70 : 85), 0, 1), 1.7) * .9; const nd = c.inv ? rel.copy(cp).applyMatrix4(c.inv) : rel, front = c.roof ? .4 : clamp((nd.z - 18) / 14, 0, 1) * clamp(1 - Math.abs(nd.x) / 26, 0, 1); lp = 150 + 2600 * front * Math.pow(clamp(1 - d / 38, 0, 1), 1.5); rel.copy(c.door).sub(cam.position).normalize(); pn = clamp(rel.x * Math.cos(pl.yaw) - rel.z * Math.sin(pl.yaw), -.7, .7); } if (c !== den) g *= life.sound; mix[c.id] = [g, lp, pn]; if (ins || g > best) { best = ins ? 2 : g; if (g > .32) loud = c.id; } if (!ins) near = Math.max(near, g); }
  // Keep the outdoor selection intact while the room takes over the mixer.
  if (club || station !== 'auto') {
    for (const id in mix) delete mix[id];
    if (club) mix[ride ? heard() : club.id] = ride?.old ? [.72, 5200, 0] : [1, 16000, 0]; // a boombox, not a sound system
    else mix.station = [.9, 16000, 0];
  } else {
    // PRISM plays its own music. It takes over from the street within a few metres of the doors.
    const m = mall && life.sound > .4 && cp.y < 49 && inMall(cp, 4) ? clamp((MALL.r + 4 - Math.max(Math.abs(cp.x - MALL.x), Math.abs(cp.z - MALL.z))) / 12, 0, 1) : 0, a = m * Math.PI / 2;
    mix[warrenRadio() ? 'underground' : 'city'] = [.62 * (1 - clamp(near * 1.25, 0, .92)) * Math.cos(a) * lerp(.2, 1, life.sound), lerp(900, 16000, life.sound ** 2), 0]; // in the far future one station is left, a long way off
    if (m > 0) mix.mall = [.72 * Math.sin(a), 900 + 11000 * m * m, 0]; // muffled out on the pavement
    if (m > .5) loud = 'mall';
    else if (!loud && warrenRadio()) loud = 'underground';
  }
  if (poss?.haunt > .01) { const m = mix[poss.club?.id], h = poss.haunt; if (poss.room) { for (const id in mix) delete mix[id]; mix[poss.room.id] = [.8 * h, 260 + 260 * h, 0]; } else if (m) { m[0] *= 1 - .45 * h; m[1] = lerp(m[1], 380, h); } } // the music drowns
  if (house?.hush > .01 && mix.cash) { mix.cash[0] *= 1 - .6 * house.hush; mix.cash[1] = lerp(mix.cash[1], 320, house.hush); }
  if (chased() && snd.live[activeTrack(eventRadio())]) {
    for (const id in mix) delete mix[id];
    mix[eventRadio()] = [.84, 19000, 0];
  }
  if (playlist) for (const id in mix) delete mix[id];
  play(radioMix(mix, schedule)); const sp = pl.v.length(); snd.windG.gain.setTargetAtTime(ride ? .035 : club ? 0 : .02 + .05 * (1 - life.sound) + Math.min(.2, (pl.fly ? sp / 60 : 0) * .22 + pl.p.y * .0002), snd.c.currentTime, .3); snd.windF.frequency.setTargetAtTime(300 + sp * 22, snd.c.currentTime, .3); }
function startSound() { soundOK = true; npLast = ''; snd.start(() => { npLast = ''; }); }
document.addEventListener('visibilitychange', () => { if (snd.c) document.hidden ? snd.c.suspend() : snd.c.resume(); });

/* ---------- movement ---------- */
const fwd = v3(), rgt = v3(), want = v3(), tgt = v3(), off = v3(), tmp = v3();
const pad = createPad({
  onChange(on, name) {
    if (!on) document.body.classList.remove('padnav');
    $('padStatus').textContent = on ? name + ' connected.' : 'No controller found. Connect one, then press any button on it.';
    if (mode === 'title') $('padTitle').textContent = on ? `${name} connected. Press ${pad.face(0)} to enter.` : '';
    else hint(on ? `${name} connected. ${btn('menu')} opens the menu and controls.` : `${name} disconnected.`, 5);
    if (!on && mode === 'play' && race.active && !openSheet()) sheet('menuS'); // pauses the race
  },
  onUse(on) { document.body.classList.toggle('padnav', on); showKeys(); }
});
loadBinds(store, (i, short) => pad.label(i, short)); const padHeld = id => pad.down(padOf(id));
for (const type of ['pointerdown', 'keydown']) addEventListener(type, e => { if (e.isTrusted) pad.release(); }, true);
const controls = createControls({ store, touch, pad }), keyUsed = c => ACTIONS.some(a => keyOf(a.id) === c);
// Wherever the page names a key: data-key always the keyboard, data-k whatever is in use. A list of ids is joined up.
function showKeys() {
  const pads = pad.using;
  for (const help of document.querySelectorAll('.padHelp')) {
    const sections = help.closest('#shopS') ? `   |   ${pad.label(6,true)} / ${pad.label(7,true)}  Gear sections` : '';
    help.textContent = `${pad.label(4,true)} / ${pad.label(5,true)}  Categories${sections}   |   ${pad.face(0)}  Select   |   ${pad.face(1)}  Back`;
  }
  for (const e of document.querySelectorAll('[data-key]')) e.textContent = e.dataset.key.split(' ').map(e.dataset.mouse === '' ? keyWords : key).join(' ');
  for (const e of document.querySelectorAll('[data-btn]')) e.textContent = btn(e.dataset.btn) || 'No button';
  for (const e of document.querySelectorAll('[data-k]')) { const id = e.dataset.k, s = pads ? btn(id, true) : key(id); const own = e.parentNode.firstChild; e.textContent = id === 'mach' ? (pads ? btn('run') : key('run') === 'Shift' ? '\u21e7' : key('run')).replace(/.+/, '$& \u00d72') : e.dataset.pre && s ? e.dataset.pre + s : s; e.hidden = !s || own !== e && own.textContent.trim() === s; }
  $('view').setAttribute('aria-label', `The city. Walk with ${moveKeys()}, press ${key('fly')} to fly, drag or use the mouse to look.`);
}
onBinds(showKeys); showKeys();
const openSheet = () => document.querySelector('.sheet:not([hidden])');
const say3 = (tap, key, button) => touch && !pad.using ? tap : pad.using ? button : key;
// Runs every frame in every mode, so a controller also works on the title screen and in menus.
function padInput(now) {
  pad.poll();
  if (!pad.connected) { padRun.reset(); return; }
  if (mode !== 'play' || openSheet() || controls.waiting) padRun.reset();
  else if (pad.pressed.has(padOf('run'))) padRun.press(performance.now());
  else if (padRun.pressed && !padHeld('run')) padRun.release(performance.now());
  if (!pad.pressed.size && !openSheet()) return;
  const hit = i => pad.pressed.has(i), sheetOpen = openSheet(), on = id => hit(padOf(id));
  if (controls.waiting) { for (const i of pad.pressed) { controls.press(i); break; } return; }

  if (mode === 'title') {
    if ((hit(0) || hit(9)) && !$('enter').disabled) {
      $('enter').click();
      setTimeout(() => { if (snd.c?.state === 'suspended') hint('Your browser is holding the sound back. Click or press any key once to hear it.', 10); }, 900);
    }
  } else if (sheetOpen) { // in here A and B always choose and go back
    if (hit(1)) backSheet();
    else if (['fightS', 'lookS'].includes(sheetOpen.id) && (hit(4) || hit(5))) (sheetOpen.id === 'fightS' ? fightPages : lookPages).step(hit(5) ? 1 : -1);
    else if (hit(8) || hit(9) || on('menu') && !hit(0) || sheetOpen.id === 'modesS' && on('modes') && ![0, 4, 5].some(hit)) closeSheets();
    else if (sheetOpen.id === 'modesS' && (hit(4) || hit(5))) games.step(hit(5) ? 1 : -1);
    else if (sheetOpen.id === 'menuS' && (hit(4) || hit(5))) menu.step(hit(5) ? 1 : -1);
    else if (sheetOpen.id === 'shopS' && (hit(4) || hit(5))) shop.step(hit(5) ? 1 : -1);
    else if (sheetOpen.id === 'shopS' && shop.gearOpen && (hit(6) || hit(7))) shop.jumpGear(hit(7) ? 1 : -1);
    else padMenu(sheetOpen, now, hit(0));
  } else if (mode === 'play' && (xeno?.film || xeno?.scene)) { if (hit(0) || hit(9)) xeno.skip();
  } else if (mode === 'play' && runs.film) { if (hit(0) || hit(2) || hit(9)) runs.skip();
  } else if (mode === 'play' && glitch?.film) { if (hit(0) || hit(2) || hit(9)) glitch.skip();
  } else if (mode === 'play' && gang?.film) { if (hit(0) || hit(2) || hit(9)) gang.skip();
  } else if (mode === 'play' && poss?.film) { if (hit(0) || hit(2) || hit(9)) poss.skip();
  } else if (mode === 'play' && focus.prompt && [...pad.pressed].some(i => focus.press(i))) { // dodged
  } else if (heat?.deal && mode === 'play') { if (hit(2)) heat.answer(true); else if (hit(1)) heat.answer(false);
  } else if (mode === 'play' && bets?.on && !hit(9)) { if (hit(2) || hit(0)) bets.choose(true); else if (hit(1)) bets.choose(false);
  } else if (mode === 'play' && house?.asking && !xeno.active && (hit(2) || hit(1))) { house.choose(hit(2));
  } else if (mode === 'play' && glitch?.asking && !xeno.active && (hit(2) || hit(1))) { glitch.choose(hit(2));
  } else if (mode === 'play' && goons?.asking && !xeno.active && (hit(2) || hit(1))) { goons.choose(hit(2));
  } else if (mode === 'play' && rivals?.asking && !xeno.active && (hit(2) || hit(1))) { rivals.choose(hit(2));
  } else if (mode === 'play' && ideas?.on && !xeno.active && (ideas.here || $('hatchAction').hidden) && (hit(2) || hit(1))) { ideas.choose(hit(2));
  } else if (mode === 'play' && trouble?.asking && !xeno.active && (hit(2) || hit(1))) { trouble.choose(hit(2));
  } else if (mode === 'play' && quest()?.asking && !xeno.active && (hit(2) || hit(1))) { quest().choose(hit(2));
  } else if (mode === 'play' && xeno?.beckon > 0 && !xeno.active && (on('taunt') || on('style'))) { callOut();
  } else if (mode === 'channel') {
    if (on('menu')) setMode('play');
    else if (on('up') || on('run') || on('down')) return; // steering, see step
    else if (hit(3)) channel.reset();
    else if (hit(2)) setEndless(!endless);
    else if (hit(1)) setMode('play');
  } else if (isIdle(mode)) {
    for (const i of pad.pressed) { const id = padFor(i, 'city')?.id; if (['nextStation', 'prevStation', 'sky', 'prevSong', 'nextSong', 'mute'].includes(id)) act[padFor(i, 'city').code](); else if (id === 'fly' && mode === 'drift') act.KeyV(); else if (id !== 'fly' && (i < 2 || ['menu', 'up', 'view'].includes(id))) { setMode('play'); break; } }
  } else if (battle.active) { for (const i of pad.pressed) if (i < 4 || i > 11 && i < 16) battle.pad(i); else if (i === 9 || on('menu')) { sheet('menuS'); break; } else if (i === 8) { toggleBattle(); break; } }
  else for (const i of pad.pressed) {
    if (quest()?.armed && !xeno.active) { const o = quest(), f = padFor(i, 'fight')?.id; if (f === 'blast') { o.blast(); continue; } if (f === 'rubble' && o.hunting) { o.second(); continue; } if ((f === 'shock' || f === 'style') && o.next) { o.next(); continue; } }
    const a = padFor(i, place()); if (!a || a.id === 'run' || a.id === 'down') continue; const c = a.code;
    if (a.padIn === 'kit') { if (a.id === 'rush' && xeno.active && crowd.show && !btn('crew')) { longR = 0; continue; } if (xeno.active || shop.count(a.id)) { shop.take(a.id); continue; } const b = padFor(i, 'city'); if (b) act[b.code](); }
    else if (squad.lull && ['view', 'fly', 'map', 'prevSong', 'nextSong'].includes(padFor(i, 'city')?.id)) act[padFor(i, 'city').code]();
    else if (xeno.active) { const move = FIGHT[c]; if (move === 'style' && xeno.callable && !btn('taunt')) longZ = 0; else if (move) move === 'leave' ? toggleFight() : xeno[move](); else if (c === 'KeyX') useFocus(); else if (c !== 'Space' || !xeno.swinging) act[c](); }
    else if (a.id === 'sky') skyHeld(club || conga.active ? act.KeyK : nextSky);
    else if (a.id === 'drift' && loot.relic && hunted()) sheet('loftS');
    else act[club && !race.active && a.id === 'drift' ? 'Enter' : c]();
    if (openSheet() || mode !== 'play') break;
  }
}
function padMenu(box, now, click) {
  const [x, y] = pad.step(now);
  if (!x && !y && !click) return;
  if (box.id === 'shopS' && shop.gearOpen && (x || y) && shop.moveGear(x, y, neighbour)) return;
  const list = box.id === 'modesS';
  if (list && x) return games.step(x);
  const root = list ? $('modesBody') : box;
  const choices = () => [...root.querySelectorAll('button,summary,select,input:not([type=text]):not([type=file])')]
    .filter(e => !e.disabled && e.getClientRects().length);
  const items = choices(), at = items.indexOf(document.activeElement), el = items[at];
  if (x && el?.matches('select,input[type=range]')) {
    if (el.tagName === 'SELECT') el.selectedIndex = clamp(el.selectedIndex + x, 0, el.options.length - 1);
    else for (let i = 0; i < 5; i++) x > 0 ? el.stepUp() : el.stepDown();
    for (const type of ['input', 'change']) el.dispatchEvent(new Event(type, { bubbles: true }));
  } else if ((x || y) && el?.dataset.node && !matchMedia('(max-width:760px)').matches && beside(el, items.filter(e => e.dataset.node), x, y)) beside(el, items.filter(e => e.dataset.node), x, y).focus();
  else if (x || y) {
    const col = y && el?.dataset.col, row = col && items.filter((e, i) => e.dataset.col === col && (y > 0 ? i > at : i < at)); // in a table up and down keep to the column
    const next = row?.length ? row.at(y > 0 ? 0 : -1) : at < 0 ? items[0] : neighbour(el, items, x, y);
    if (next) { next.focus(); next.scrollIntoView({ block: 'nearest' }); } else if (y) { let c = el; while (c && c !== box && !(c.scrollHeight > c.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(c).overflowY))) c = c.parentElement; c?.scrollBy(0, y * 120); } // nothing further that way: show the text that is left
  } else if (click) {
    if (!el) return items[0]?.focus();
    el.click();
    // A purchase or promotion can replace or disable the focused button.
    if (!box.hidden && (!root.contains(document.activeElement) || document.activeElement.disabled)) {
      const next = choices();
      next[Math.min(at, next.length - 1)]?.focus();
    }
  }
}
// Fills in a dance pose on the beat. In the air the legs kick free and every fourth phrase ends in a spin.
const congaBeat = () => { const id = activeTrack(heard()); return danced(id, TRACKS[id].bpm, snd.beat(id)).at % 4096; };
function dancePose(q, air, id = heard()) {
  const track = activeTrack(id), s = danced(track, TRACKS[track].bpm, snd.beat(track)); return dance(q, s.at, s.bpm, { air, calm, t });
}
// Between the walls of the Warren there is no room for full speed.
// Above the first floors it only counts while a wall is near.
const tight = p => !ride && (below ? warren.lower.inside(p) : (p.y < 180 && inWarren(p) || p.y < 47 && inMall(p)) && ((p.y < 14 && !inMall(p)) || [[5, 0], [-5, 0], [0, 5], [0, -5]].some(([a, b]) => W.solid(p.x + a, p.y + 1, p.z + b))));
const afoot = () => tag.foot || !!hunt?.foot; // the games where nobody flies and nobody's soles count
const moves = createParkour(pl, () => afoot() ? 1 : gear.foot), free = createFreerun({ pl, moves, snd, hint, tip: wall => tip(wall ? 'turnwall' : 'turn', wall ? `You face away from the wall. ${say3('Tap Up', key('up'), btn('up'))} now jumps where you look.` : 'Quick turn: you keep most of your speed.', 4), level: () => sway.k, bumped: () => { if (dashing) dashing = 11 * gear.foot; }, said: () => ({ roll: say3('Tap Down just before you land and you roll. You keep your speed.', `Press ${key('down')} just before you land and you roll. You keep your speed.`, `Press ${btn('down')} just before you land and you roll. You keep your speed.`) }) }), motion = createMotion(), loose = new Loose();
// With the best soles a sprint builds up to nine tenths of what your pack does on boost, and it keeps to the same limits: slower between the walls of the
// Warren and in rooms, and out of breath in a chase when the boost would be. Returns 0 when you simply run.
const steady = () => roofs.active || xeno.active || race.waiting || battle.active; // where a sprint is always the same
const legs = () => mode === 'play' && !pl.fly && !ride && !club && !swimming && !sitting && !perch && !battle.active && !mach.on && !poss.now;
// A quick turn, if you are on the move. False: the key does what it always does.
function quickTurn(always) { if (!legs() || xeno.active || conga.active) return false; if (!always && !moves.state && pl.ground && Math.hypot(pl.v.x, pl.v.z) < 7) return false; return free.turn(); }
let dashing = 0; const footTop = () => gear.top * .9;
// At the very top of a sprint you vibrate, and small things in your way go right through you: cars, posts, stalls. Buildings and people do not.
const phase = { top: 0, on: false, k: 0, in: null, step(dt) {
  const hs = Math.hypot(pl.v.x, pl.v.z); this.on = dashing > 0 && !pl.fly && !race.waiting && this.top >= 29 && hs > this.top * .88; W.ghost = this.on; const c = this.on ? W.through(pl.p) : null;
  if (c && c !== this.in) { snd.whoosh?.(false); tip('phase', 'At full sprint you vibrate straight through cars, lamp posts and other small things. Walls and people still stop you.', 6); } this.in = c; this.k += ((c ? 1 : this.on ? .22 : 0) - this.k) * Math.min(1, dt * (c ? 40 : 9)); if (this.k < .01) this.k = 0;
} };
function bindTouchRun() {
  const button = $('t-run');
  button.addEventListener('pointerdown', e => { e.preventDefault(); touchRun.press(performance.now()); });
  button.addEventListener('pointerup', () => touchRun.release(performance.now()));
  for (const event of ['pointercancel', 'pointerleave']) button.addEventListener(event, () => touchRun.reset());
}
function startMach() {
  if (!runAllowed()) return;
  if (mach.go(canMach())) streetDash.left = 0;
}
const keyRun = runInput(() => tapDash(0, 0), startMach);
const padRun = runInput(() => tapDash(pad.x, pad.y), startMach);
const touchRun = runInput(() => tapDash(stick.x, stick.y), startMach);
const streetDash = { left: 0, ready: 0, dir: v3() };
function releaseRunKey(src) {
  const runKey = held.get(src) === 'ShiftLeft' && keys.ShiftLeft;
  letGo(src);
  if (!runKey || keys.ShiftLeft) return;
  keyRun.release(performance.now());
}
function runAllowed() {
  return !(mode !== 'play' || openSheet() || fadeFn || mach.on || battle.active || heat.frozen ||
      bets?.on || gang?.film || glitch?.film || runs.film || poss?.film || quest()?.scene ||
      bounty?.stun > 0 || xeno.film || xeno.scene);
}
function tapDash(x, y) {
  if (!runAllowed()) return;
  const now = performance.now();
  if (xeno.active) return xeno.dash();
  if (now < streetDash.ready || sitting || swimming || race.waiting || (pl.fly && (loot.relic || bounty?.jam > 0))) return;
  const analog = Math.hypot(x, y) > .1;
  const side = analog ? x : +(!!(keys.KeyD || keys.ArrowRight)) - +(!!(keys.KeyA || keys.ArrowLeft));
  const forward = analog ? -y : +(!!(keys.KeyW || keys.ArrowUp)) - +(!!(keys.KeyS || keys.ArrowDown)) || (side ? 0 : 1);
  const s = Math.sin(pl.yaw), c = Math.cos(pl.yaw);
  streetDash.dir.set(c * side - s * forward, 0, -s * side - c * forward).normalize();
  streetDash.left = .16;
  streetDash.ready = now + 650;
  danceOn = false;
  snd.whoosh?.(true);
}
const soles = createStride(() => W, pl, () => below);
let surfaceRun = null;
function releaseSoles(jump) {
  const o = surfaceRun;
  surfaceRun = null;
  soles.end(o);
  if (jump) pl.v.addScaledVector(o.n, 9);
  else pl.v.y = Math.min(0, pl.v.y);
}
function runSurface(dt, sprint, steer, rush) {
  if (surfaceRun && (rush || !legs() || !pl.ground || surfaceRun.position.distanceToSquared(pl.p) > 4)) surfaceRun = null;
  if (!sprint || !gear.sprint || race.active || xeno.active || rush || !legs()) {
    if (surfaceRun) releaseSoles(false);
    return false;
  }
  if (!surfaceRun) {
    if (!pl.ground || moves.state || !dashing || dashing < phase.top) return false;
    surfaceRun = soles.wallStart(dt, phase.top);
    if (!surfaceRun) return false;
    moves.stop();
    leap.long = 0;
    surfaceRun.position = pl.p.clone();
    dt = Math.max(0, dt - surfaceRun.delay);
  }
  const o = surfaceRun;
  soles.step(o, dt, steer, false, 1, () => {});
  o.position.copy(pl.p);
  if (o.air || (!o.arc && o.n.y > .5)) {
    if (!o.air) pl.p.copy(o.c);
    surfaceRun = null;
  }
  return true;
}
function pacing(dt, run, moving) {
  const base = 11 * gear.foot, fair = race.active && !xeno.active; if (!gear.sprint || fair || !run || !moving || club || ride || swimming || moves.state === 'slide') { dashing = 0; return 0; }
  const top = Math.max(base, Math.min(loot.limit(true, dt), xeno.limit(true), heat.limit(true, dt), quest().limit(), tight(pl.p) ? 23 : below ? 30 : footTop())), hs = Math.hypot(pl.v.x, pl.v.z); phase.top = top;
  if (dashing > base + 6 && hs < dashing * .4) dashing = base; // ran into something
  dashing = Math.min(top, Math.max(base, dashing) + dt * (pl.ground ? 42 : 12)); return dashing;
}
// Hold jump and you go on rising: the faster you ran, the longer it lifts you. A tap stays a small hop.
const leap = { t: 0, long: 0, top: 0, big: false }, crouched = v3();
function sprung() { const s = Math.min(Math.hypot(pl.v.x, pl.v.z), 17.6), k = clamp((s - 2) / 9, 0, 2.2); Object.assign(leap, { t: 0, big: false, long: race.active || battle.active || xeno.active && xeno.kind === 'pit' ? 0 : .14 + .4 * Math.min(k, 1.5), top: 7.6 + 9 * k }); crouched.copy(pl.p); }
function lifting(dt, held) {
  if (!leap.long || pl.fly || pl.ground && leap.t > .05 || leap.t >= leap.long || pl.v.y < 0 || !held) { leap.long = 0; return false; } leap.t += dt; const u = clamp((leap.t - .07) / Math.max(.05, leap.long - .07), 0, 1); pl.v.y = Math.max(pl.v.y, lerp(6.4, leap.top, u));
  if (!leap.big && leap.t > .2 && leap.top > 11) { leap.big = true; snd.whoosh?.(true); snd.hit?.(.35); mach.puff(crouched, leap.top / 5); } return true;
}
// While a target is locked you keep your front to it whichever way you go. Only a sprint turns you round: away from it, or anywhere while it is far off.
let fled = false, hipT = 0;
function facing(v, hs, run, rush) {
  { const p = xeno.active && !rush && !battle.active && hs > .3 ? xeno.aims() : null; if (p) { fled = false; return { p }; } } // shooting on the move: your front goes where you aim
  const a = xeno.active && !rush && !battle.active && xeno.mode === 'fight' && xeno.aim.sure ? xeno.aim.at : null, me = xeno.me; if (!a || me.atk || me.lunge || me.tower || me.charge) { if (!a) fled = false; return null; }
  const x = a.p.x - pl.p.x, z = a.p.z - pl.p.z, l = Math.hypot(x, z); if (l < .3) return null; if (!run || me.dash > 0 || me.duck > 0 || me.knockT > 0) fled = false; else if (hs > 2) fled = l > (fled ? 20 : 24) || (v.x * x + v.z * z) / (hs * l) < (fled ? -.1 : -.35); return fled ? null : a;
}
// Steps in any direction with your front to them, guard up. f: how much of it goes forward (-1: straight back), x: how much goes to the left.
// Each leg swings along the way you go, and its knee bends as it swings. Returns how far the hips turn into the step.
function sidestep(q, w, hs, f, x) {
  const fast = clamp((hs - 5) / 4, 0, 1), a = lerp(.5, f > 0 ? .85 : .66, fast), s = Math.sin(w), c = Math.cos(w), wide = Math.abs(x), k = Math.max(0, f);
  q[6] = -s * a * f - .1; q[8] = s * a * f - .1; q[7] = Math.max(0, c) * a * 1.3 + .16; q[9] = Math.max(0, -c) * a * 1.3 + .16; q[14] = .05 + wide * .15 + s * a * .36 * x; q[15] = -.05 - wide * .15 - s * a * .36 * x;
  q[0] = lerp(-.75, s * a * .8, k * .6); q[3] = lerp(-.95, -s * a * .8, k * .6); q[2] = q[5] = -1.55; q[1] = .16; q[4] = -.16; q[10] = Math.abs(c) * .04 - .06; q[11] = f > 0 ? .06 + .14 * f * fast : .04 + .1 * f * fast; q[13] = -x * (.05 + .1 * fast); q[16] = -.05; q[18] = Math.max(0, -s) * .4; q[19] = Math.max(0, s) * .4; q[20] = q[21] = .9;
  return clamp(x * (f < -.3 ? -.5 : .5), -.5, .5);
}
function move(dt) {
  const dazed = bets?.on || gang?.film || glitch?.film || runs.film || bounty?.stun > 0 || quest()?.scene, open = dazed || battle.active || heat.frozen || !!document.querySelector('.sheet:not([hidden])'), g = open || !pad.connected ? null : { x: pad.x, y: pad.y, up: padHeld('up'), dn: padHeld('down') || !xeno.active && !padFor(4, 'city') && pad.down(4), run: padHeld('run') }, K = c => !open && keys[c];
  if (g && !(xeno.active && xeno.aim.flick(pad.lookX, dt))) turn(pad.lookX * 1020 * dt, pad.lookY * 780 * dt);
  const runNow = performance.now();
  const keyboardSprint = K('ShiftLeft') && keyRun.sprint(runNow);
  const controllerSprint = g?.run && padRun.sprint(runNow);
  const touchSprint = !open && touchRun.sprint(runNow);
  let ix = (K('KeyD') || K('ArrowRight') ? 1 : 0) - (K('KeyA') || K('ArrowLeft') ? 1 : 0) + (dazed ? 0 : stick.x) + (g?.x || 0), iz = (K('KeyS') || K('ArrowDown') ? 1 : 0) - (K('KeyW') || K('ArrowUp') ? 1 : 0) + (dazed ? 0 : stick.y) + (g?.y || 0); const l = Math.hypot(ix, iz); if (l > 1) { ix /= l; iz /= l; } const run = !(pl.fly && loot.relic) && (keyboardSprint || controllerSprint || touchSprint), moving = l > .1; if (moving && !pl.fly && !conga.active) danceOn = false; if (conga.active && !danceOn && !sitting) danceOn = true; if (sitting && (moving || K('Space') || K('KeyC') || g?.up || g?.dn)) stand();
  const sy = Math.sin(pl.yaw), cy = Math.cos(pl.yaw); rgt.set(cy, 0, -sy); const p = pl.p, v = pl.v, jumpHeld = !dazed && !!(K('Space') || g?.up), rush = runs.drive(dt) || poss.drive(dt) || mach.step(dt, !!run, ix, jumpHeld);
  if (pl.fly && !rush) { const cp = Math.cos(pl.pitch); fwd.set(-sy * cp, Math.sin(pl.pitch), -cy * cp); const s = Math.min(loot.limit(run && moving, dt), xeno.limit(run && moving), heat.limit(run && moving, dt), quest().limit(), runs.active ? runs.speed(run) : tag.active ? tag.speed(run && moving, dt, tag.maze || tight(p)) : hunt.active ? hunt.speed(run && moving, dt) : tight(p) ? (run ? 23 : 10) : swimming ? (run ? 30 : 11) : run ? race.active ? 62 : gear.top : club ? 7 : 21); want.set(0, 0, 0).addScaledVector(fwd, -iz * s).addScaledVector(rgt, ix * s * .7); if (K('Space') || g?.up) want.y += s * .55; if (K('KeyC') || K('ControlLeft') || g?.dn) want.y -= s * .55; v.lerp(want, 1 - Math.exp(-dt * (moving ? runs.active ? runs.grip(true) : race.active && !xeno.active ? 2.3 : gear.turn : runs.active ? runs.grip(false) : race.active && !xeno.active ? 1.5 : gear.turn * .65))); }
  phase.step(dt); const fall = !pl.fly && !pl.ground && v.y <= 0 ? Math.min(1, pace) : 1; // bullet time slows a fall too, but not the jump before it
  if (!pl.fly && !surfaceRun) { fwd.set(-sy, 0, -cy); const s = pacing(dt, run, moving) || (run ? 11 : 4.6) * (race.active && !xeno.active ? hunt.foot ? hunt.speed(run, dt) / 11 : 1 : run ? gear.foot : 1 + (gear.foot - 1) * .5) * (run && moving && legs() ? free.pace(steady(), afoot()) : 1) * (heat ? heat.slow : 1) * (loot ? loot.slow : 1), vy = v.y; want.set(0, 0, 0).addScaledVector(fwd, -iz * s).addScaledVector(rgt, ix * s); v.lerp(want, 1 - Math.exp(-dt * (pl.ground ? 12 : 3))); v.y = vy; }
  if (streetDash.left > 0) {
    if (rush || open || xeno.active || sitting || swimming || race.waiting || (pl.fly && loot.relic)) streetDash.left = 0;
    else {
      const speed = pl.fly ? 34 : 25 * loot.slow * heat.slow;
      v.x = streetDash.dir.x * speed;
      v.z = streetDash.dir.z * speed;
      streetDash.left -= dt;
    }
  }
  if (!rush) focus.drive(dt, v);
  if (xeno.active && !rush) xeno.drive(dt, v, tmp.copy(fwd).multiplyScalar(-iz).addScaledVector(rgt, ix));
  const attached = runSurface(dt, run && iz < -.1 && !K('KeyC') && !K('ControlLeft') && !g?.dn, ix, rush);
  const push = Math.min(1, l), doing = attached ? 'hold' : moves.step(dt, W, tmp.copy(fwd).multiplyScalar(-iz).addScaledVector(rgt, ix).setY(0).normalize(), push, run, K('KeyC') || K('ControlLeft') || g?.dn, !rush && !pl.fly && !ride && !club && !swimming && !sitting && !perch && !battle.active, roofs.active, fwd), held = doing === 'hold';
  if (!pl.fly && !rush && !held && doing !== 'free' && !lifting(dt, jumpHeld)) { v.y -= 15 * dt * fall; if (v.y < -34) v.y = -34; }
  const n = held ? 0 : Math.ceil(v.length() * dt / .3) || 1, h = dt / n; const w0 = W.base(p.x, p.z);
  for (let i = rush ? n : 0; i < n; i++) { const fl0 = W.floor(p.x, p.z, p.y); p.addScaledVector(v, h); p.y -= v.y * h * (1 - fall); const bore = inBore() || !below && !ride && wreck.tunnels.length > 0 && wreck.tunnel(p), px = p.x, pz = p.z; if (!bore) W.push(p, .36, moves.height); if (pl.fly && !below && !ride && (!race.active || runs.active) && (p.x !== px || p.z !== pz)) { tmp.set(p.x - px, 0, p.z - pz).normalize(); const k = -(v.x * tmp.x + v.z * tmp.z); if (k > (runs.active ? 14 : 20)) crash(tmp.clone(), k); } const fl = race.active && !tag.active && !below && !city.world.dry && p.y < .5 && openSea(p.x, p.z) ? -1.25 : W.floor(p.x, p.z, p.y + .05), ce = bore || doing === 'slide' ? 1e9 : W.ceil(p.x, p.z, p.y + .9); if (p.y + 1.85 > ce) { p.y = Math.min(p.y, Math.max(fl, ce - 1.85)); if (v.y > 0) v.y = 0; } if (p.y <= fl) { p.y = fl; if (v.y < -25 && !below && !ride && !club && !swimming && !race.active) landHard(-v.y); if (!pl.ground && (!pl.fly || K('KeyC') || g?.dn)) { motion.land(-v.y, l < .1); if (!pl.fly && !rush && legs()) free.landed(-v.y, l > .3, !!(K('KeyC') || K('ControlLeft') || g?.dn), steady()); } v.y = Math.max(0, v.y); if (!pl.fly) pl.ground = true; else if (K('KeyC') && (!race.active || xeno.active) && (below || fl > -1)) { setFly(false); pl.ground = true; } } else if (!pl.fly) { if (pl.ground && v.y <= 0 && p.y - fl < .5) p.y = Math.max(fl, p.y - 5 * h); else pl.ground = p.y - fl < .02; } }
  if (!below && !pl.fly && !city.world.dry && p.y < -.6 && !warren.lower.shaftAt(p)) { setFly(true); if (p.y > -2) p.y = -1.1; } if (!below) edge(p); else if (!ride) tunnelLoop(p); if (p.y > 330) { p.y = 330; v.y = Math.min(0, v.y); }
  if (perch) { p.copy(perch.at); v.set(0, 0, 0); pl.ground = true; }
  if (tag.maze || hunt.active) { alleys.keep(p, v); if (p.y < .1) { p.y = .15; v.y = Math.max(0, v.y); if (!pl.fly) pl.ground = true; } } // these two stay inside the Warren and above the street
  W.ghost = false; free.step(dt, { run: !!run, moving, on: legs() && !rush, fixed: steady(), first, ground: below || tight(p) ? 'hall' : p.y > 3 ? 'roof' : rainV > .3 ? 'wet' : 'street' }); // pose
  const hs = surfaceRun ? surfaceRun.sp : Math.hypot(v.x, v.z), sp = v.length(); let dF = pl.face; const foe = facing(v, hs, !!run && moving, !!rush); if (foe) dF = Math.atan2(foe.p.x - p.x, foe.p.z - p.z); else if (moves.facing) dF = Math.atan2(-moves.facing.nx, -moves.facing.nz); else if (hs > .6) dF = Math.atan2(v.x, v.z); else if (danceOn && club?.djSpot) dF = Math.atan2(club.djSpot.x - p.x, club.djSpot.z - p.z); let da = ((dF - pl.face + Math.PI) % 6.28318 + 6.28318) % 6.28318 - Math.PI; pl.face += da * Math.min(1, dt * (foe ? 15 : 9)); const go = foe ? v.x * Math.sin(pl.face) + v.z * Math.cos(pl.face) : hs, off = foe ? v.x * Math.cos(pl.face) - v.z * Math.sin(pl.face) : 0, ahead = foe ? Math.max(0, go) : hs, sf = foe ? Math.hypot(ahead, v.y) : sp; pl.go = go; pl.off = off; pl.walk += dt * strideRate(hs); const q = poseT; let striding = false, spin = 0, lift = 0, hips = 0; q.fill(0); q[1] = .12; q[4] = -.12; const wv = pl.walk;
  if (battle.active) { const o = battle.pose(q); spin = o.spin; lift = o.lift; }
  else if (sitting) { q[0] = q[3] = dangle ? -.35 : .55; q[1] = .28; q[4] = -.28; q[2] = q[5] = dangle ? -.35 : -.05; const swing = dangle && !perch?.feet ? Math.sin(t * 1.4) * .12 : 0; q[6] = q[8] = dangle ? -1.5 : -2; q[7] = (dangle ? 1.45 : 1.3) + swing; q[9] = (dangle ? 1.45 : 1.45) - swing; q[10] = pl.fly ? -.3 : -.74; q[11] = dangle ? .02 : -.14; }
  else if (conga.active) congaPose(q, congaBeat(), pl.fly, true);
  else if (pl.fly && danceOn) spin = dancePose(q, true);
  else if (swimming && pl.fly) { const k = clamp(sp / 10, 0, 1), f = Math.sin(t * (3 + 5 * k)) * (.18 + .24 * k), a = Math.sin(t * 1.9); q[0] = lerp(-.4 + a * .25, -2.75, k); q[3] = lerp(-.4 - a * .25, -2.75, k); q[1] = lerp(.8, .16, k); q[4] = -q[1]; q[2] = q[5] = lerp(-.4, -.08, k); q[6] = f; q[8] = -f; q[7] = .12 + Math.max(0, -f) * .9; q[9] = .12 + Math.max(0, f) * .9; }
  else if (pl.fly) motion.fly(q, { sp: sf, hs: ahead, vy: v.y, go, off }, t);
  else if (moves.pose(q, wv)) { }
  else if (!pl.ground) { const deep = p.y - W.floor(p.x, p.z, p.y); motion.air(q, { vy: v.y, hs: ahead, left: v.y < -.5 ? deep / -v.y : 9, walk: wv }, t); }
  else if (foe && hs > .5) hips = sidestep(q, wv, hs, go / hs, off / hs);
  else if (hs > .5) { striding = true; groundGait(q, wv, hs); }
  else if (danceOn) spin = dancePose(q, false);
  else { q[0] = Math.sin(t * 1.3) * .04 - .05; q[3] = -q[0] - .1; q[2] = q[5] = -.2; q[7] = q[9] = .04; q[20] = q[21] = .1; q[13] = Math.sin(t * .45) * .025; q[17] = Math.sin(t * .31) * Math.sin(t * .83) * .5; q[14] = .05; q[15] = -.05; }
  if (inBody() && !xeno.active) free.arms(q, hs, wv);
  if (loot.holding && !sitting && !moves.state && !battle.active) loot.pose(q); if (!xeno.active) bounty.pose(q); if (hunt?.held) hunt.pose(q); if (close.now) spin += close.pose(q);
  if (runs.film) runs.look(q); if (xeno.active) { spin += xeno.pose(q); lift += xeno.rise; } hipT += (hips - hipT) * Math.min(1, dt * 11); if (Math.abs(hipT) > .003 && !xeno.swinging) { spin += hipT; q[12] -= hipT * .8; q[17] -= hipT * .9; } const ram = mach.pose(q); if (ram !== null) spin = lift = 0;
if (pl.ground) motion.foot(); if (hunt?.held) lift += hunt.sink(pose); else if (!battle.active && !sitting && !pl.fly && ram === null && !(xeno.active && xeno.swinging)) lift += motion.crouch(q, clamp((hs - 1) / 4, 0, 1), dt);
  if (pl.fly || hs > 7) q[20] = q[21] = Math.max(q[20], .75); q[26] = clamp(sp / 26, 0, 1.2); blink = t > blink + .13 ? t + 1.6 + Math.random() * 3.4 : blink; q[27] = t > blink ? 1 : 0; motion.ease(pose, q, dt, pl.fly && !danceOn ? 'fly' : pl.ground || pl.fly ? 'ground' : 'air', xeno.active ? 1 - Math.exp(-dt * (xeno.stiff ? 1e5 : 34)) : bounty.throwing || hunt?.held ? 1 - Math.exp(-dt * 30) : close.now ? 1 - Math.exp(-dt * 40) : 0); loose.move(pose, dt, p, pl.face + spin + pose[12]);
  motion.lean(pl, { fly: pl.fly, air: !pl.ground && !pl.fly && !moves.state, sp: sf, hs: ahead, vy: v.y, turn: da, roll: moves.roll, dance: danceOn, still: !!rush, go, off }, dt);
  { const k = xeno.active ? xeno.thin : 1; heroMesh.scale.set(k, 1 + (1 - k) * .3, k); } hero.position.copy(p); hero.position.y += lift;
  if (striding && !xeno.active && !rush && !hunt?.held && !close.now) hero.position.y += strideLift(pose, hs);
  if (pl.fly) hero.position.y += Math.sin(t * 1.7) * .06; heroMesh.position.y = -.95; hero.position.y += .95; hero.rotation.set(0, 0, 0); hero.rotation.order = 'YXZ'; hero.rotation.y = pl.face + spin; if (moves.rolling) { hero.position.y -= Math.sin(moves.rolling * Math.PI) ** .6 * .48; } if (ram !== null) { pl.tilt = ram; pl.face = Math.atan2(v.x, v.z); hero.rotation.y = pl.face; if (mach.shot) pose.set(q); } hero.rotation.x = pl.tilt + (moves.rolling ? moves.rolling * Math.PI * 2 : 0) + (xeno.active && ram === null ? xeno.flip : 0); hero.rotation.z = pl.roll + close.roll; if (mach.run) { pl.roll = 0; mach.place(hero, ram); } else if (surfaceRun) soles.place(surfaceRun, hero, 0); if (!sitting && !pl.fly && hero.scale.y !== 1) hero.position.addScaledVector(tmp.set(0, 1, 0).applyQuaternion(hero.quaternion), .95 * (hero.scale.y - 1)); // feet on the ground, however tall you are
  { const fl = pl.ground ? p.y : W.floor(p.x, p.z, p.y), up = p.y - fl, k = 1 + up * .3; heroShade.visible = !surfaceRun && (!first || inBody()) && !sunk && !swimming && !perch && up < 5; if (heroShade.visible) { if (heroShade.parent !== hero.parent) hero.parent.add(heroShade); heroShade.position.set(p.x, fl, p.z); heroShade.scale.set(k, 1, k); } }
  if (phase.k && !calm) { const a = .008 + .05 * phase.k * phase.k, u = Math.sin(t * 171) * a, w = Math.sin(t * 233 + 1) * a * .5; hero.position.x += Math.cos(pl.face) * u; hero.position.z -= Math.sin(pl.face) * u; hero.position.y += w; }
  hero.updateMatrixWorld(); trail.show(dt, hero, { pack: gear.pack, on: (pl.fly || !!mach.run) && !sunk && !swimming, gas: mach.run || mach.on ? 1 : clamp(sp / gear.top * .85 + (rush ? .3 : 0) + clamp(v.y / 30, 0, .3), 0, 1), vel: v, cam, seen: heroVis, soft: calm, high: rt?.height || 900 });
}
// Your own flame. Gone without a pack, it burns whenever you fly or fight; otherwise only when you gather power, and faintly at a full sprint.
const flashC = new THREE.Color();
function burning(real) {
  if (gear.light.rain) RAIN.turn(real * (calm ? .05 : .14));
  const here = mode === 'play' && !sunk && !swimming && !sitting && !battle.active, own = here && gear.pack === 'aura', sp = pl.v.length(), me = xeno.me, fight = xeno.active, rush = fight && (me.dash > 0 || !!me.lunge || me.warpT > 1.2) || mach.on, sprint = dashing && !pl.fly ? clamp((Math.hypot(pl.v.x, pl.v.z) / footTop() - .8) / .16, 0, 1) * .55 : 0, k = here ? Math.max(sprint, xeno.surge.glow * (fight ? 1 : 0), xeno.hush.k * 1.15, own ? rush ? 1 : pl.fly ? .5 + clamp(sp / 60, 0, 1) * .45 : fight ? .3 : 0 : 0) : 0;
  { const f = uFin.flash.value, to = first && here && !below ? Math.max(sprint / .55, mach.run ? 1 : 0) * (calm ? .5 : 1) : first && here ? sprint / .55 * .7 : 0; f.w += (to - f.w) * Math.min(1, real * 5); if (f.w < .003) f.w = 0; if (gear.light.rain) flashC.setHSL(t * .05 % 1, .9, .6); else flashC.setRGB(...gear.light[0]); const hi = Math.max(flashC.r, flashC.g, flashC.b, .05); f.x = flashC.r / hi; f.y = flashC.g / hi; f.z = flashC.b / hi; } // through your own aura
  for (const m of [flame.g, wake.m]) if (m.parent !== hero.parent) { hero.parent.add(m); wake.cut(); } flame.show(real, pl.p, 1.8, .5, heroVis ? k : 0, mach.on?.d ? wakeV.copy(mach.on.d).multiplyScalar(80) : pl.v, cam, calm, tmp.set(0, 1, 0).applyQuaternion(hero.quaternion)); if (!heroVis) flame.g.visible = false;
  wakeP.copy(pl.p); wakeP.y += .95; const leap = wakeP.distanceTo(wakeWas); wakeWas.copy(wakeP); if (sp > 8) wakeP.addScaledVector(flame.wind, .4); if (!own) wake.cut(); else wake.show(real, wakeP, rush || pl.fly && sp > 14 || fight && leap > 2.2 && leap < 90, pl.fly ? .85 : .65, cam, calm);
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
// In first person you have a body: not while something else has hold of the view, or at speeds where it would only be in the way.
const eyes = { value: 0, on: 0 }, inBody = () => first && mode === 'play' && !battle.active && !mach.on && !poss.film && !ride && !close.now;
// A blocked chase camera can end up inside the fighter. Look over a
// shoulder or down from above while keeping the fighter in the frame.
const combatEye = v3(), combatAim = v3();
function combatView(dt, hx, hz) {
  const cramped = camera.d < 1.45;
  camera.clearance = cramped ? 1 : Math.max(0, (camera.clearance || 0) - dt * 6);
  if (!camera.clearance) return;
  const sideX = Math.cos(pl.yaw), sideZ = -Math.sin(pl.yaw);
  let best = 0;
  for (const side of [0, 1, -1]) {
    const x = sideX * side * .85 - hx * .08, z = sideZ * side * .85 - hz * .08;
    const y = side ? .48 : 1;
    let d = .2;
    for (; d < 2.65; d += .15) {
      if (W.blocks(tgt.x + x*d, tgt.y + y*d, tgt.z + z*d)) break;
    }
    d -= .22;
    if (d <= best) continue;
    best = d;
    combatEye.set(tgt.x + x*d, tgt.y + y*d, tgt.z + z*d);
  }
  if (best < .5) return;
  cam.position.lerp(combatEye, camera.clearance);
  combatAim.set(tgt.x + hx * .65, tgt.y - .48, tgt.z + hz * .65);
  tmp.lerp(combatAim, camera.clearance);
}
function camera(dt) {
  eyes.on = 0;
  if (bets?.on) { camera.film = true; heroVis = true; bets.frame(cam, dt); return xeno.shake(cam, now2002); }
  if (battle.active) { heroVis = !first; return battle.view(cam, dt, first); }
  if (poss.film) { camera.film = true; heroVis = true; return poss.frame(cam); }
  if (gang?.film) { camera.film = true; heroVis = true; return gang.frame(cam); }
  if (hunt?.film) { camera.film = true; heroVis = true; return hunt.frame(cam); }
  if (runs.film) { camera.film = true; heroVis = true; return runs.frame(cam); }
  if (xeno.film) { camera.film = true; heroVis = true; return xeno.frame(cam); }
  if (xeno.duel) { camera.film = true; heroVis = true; return xeno.duelFrame(cam); }
  if (quest()?.film) { camera.film = true; heroVis = true; return quest().frame(cam); }
  if (mach.shot) { camera.film = true; heroVis = true; mach.frame(cam); return wreck.jar(cam, now2002); } if (camera.film) { camera.film = camera.away = false; snapCam(); }
  if (mach.eye) { // a mach strike is watched from across the street
    const f = mach.focus, new_ = !camera.away; camera.away = true; heroVis = true; if (new_) { cam.position.copy(mach.eye); camera.at = f.clone(); } camera.at.lerp(tmp.copy(f).setY(f.y + 5), 1 - Math.exp(-dt * 17)); cam.up.set(0, 1, 0); cam.lookAt(camera.at); if (Math.abs(cam.fov - 66) > .1) { cam.fov = 66; cam.updateProjectionMatrix(); } wreck.jar(cam, now2002); return;
  }
  const p = pl.p, sp = pl.v.length(), cp = Math.cos(pl.pitch), hx = -Math.sin(pl.yaw) * cp, hy = Math.sin(pl.pitch), hz = -Math.cos(pl.yaw) * cp; const fov = 62 + (pl.fly ? clamp(sp / 62, 0, 1) * (calm ? 6 : 22) : 0) + (mach.on && !calm ? 12 : 0) + (!pl.fly && legs() && !roofs.active ? clamp((Math.hypot(pl.v.x, pl.v.z) - 8) / 6, 0, 1) * (first ? 8 : 3) * (calm || !sway.k ? .3 : 1) : 0) + (cam.aspect < .8 ? 10 : 0) + (first && xeno.active && !restful ? 7 : 0); if (Math.abs(cam.fov - fov) > .05) { cam.fov += (fov - cam.fov) * Math.min(1, dt * 4); cam.updateProjectionMatrix(); }
  camera.h = lerp(camera.h ?? 1.6, sitting ? (pl.fly ? 1.25 : .95) : pl.fly ? 1.25 : 1.6 * hero.scale.y, sitting || camera.low ? Math.min(1, dt * 5) : 1); camera.low = sitting || (camera.low && Math.abs(camera.h - (pl.fly ? 1.25 : 1.6 * hero.scale.y)) > .02); camera.duck = lerp(camera.duck ?? 0, moves.down, Math.min(1, dt * 12)); tgt.set(p.x, p.y + camera.h - camera.duck, p.z); const feet = mach.run || surfaceRun; if (feet) mach.eyes(feet, tgt); if (slide.lengthSq() > 1e-4) { slide.multiplyScalar(Math.exp(-dt * 11)); if (!first) tgt.add(slide); } heroVis = !first; if (first) { cam.position.copy(tgt); if (danceOn) cam.position.y += pose[10]; } else { const D = Math.min(xeno.view(cd), (club && !club.roof) || tight(p) ? 4.2 : 99) + (pl.fly ? clamp(sp / 62, 0, 1) * 3.5 : 0); off.set(-hx, -hy + xeno.lift(), -hz); if (feet) off.addScaledVector(feet.up, feet.up.y > .9 ? .08 : .5); off.normalize(); const sx = Math.cos(pl.yaw) * .5, sz = -Math.sin(pl.yaw) * .5; const least = xeno.active ? .05 : .6; let d = xeno.active ? .1 : .5; for (; d < D; d += .18) { const x = tgt.x + off.x * d + sx * d / D, y = tgt.y + off.y * d, z = tgt.z + off.z * d + sz * d / D; if ((feet?.alley || !mach.on) && !wreck.breaches.last && W.blocks(x, y, z) || y < W.base(x, z, y) + .22) break; } d = Math.max(least, d - .25); camera.d = camSnap || d < camera.d ? d : lerp(camera.d, d, Math.min(1, dt * 4)); d = camera.d; tmp.set(tgt.x + off.x * d + sx * d / D, tgt.y + off.y * d, tgt.z + off.z * d + sz * d / D); if (camSnap) camP.copy(tmp); else camP.lerp(tmp, 1 - Math.exp(-dt * (mach.on ? 75 : 26))); cam.position.copy(camP); if (d < 1.1 && !xeno.active) heroVis = false; } camSnap = false;
  const combat = xeno.active && !first;
  tmp.set(cam.position.x + hx, cam.position.y + hy + xeno.tilt(), cam.position.z + hz);
  if (combat) {
    combatView(dt, hx, hz);
    xeno.past(cam.position);
    if (!camera.clearance) tmp.set(cam.position.x + hx, cam.position.y + hy + xeno.tilt(), cam.position.z + hz);
  } else camera.clearance = 0;
  cam.up.set(0, 1, 0); if (first && feet && !calm) cam.up.copy(feet.up); cam.lookAt(tmp); if (!calm) cam.rotateZ(-pl.roll * (moves.state === 'wall' && first && sway.k ? .3 : .16)); if (first && !feet && !close.now) free.view(cam); if (inBody()) { heroVis = true; eyes.on = xeno.active || pl.fly || moves.rolling ? 2 : 1; eyes.on += 10 * Math.round(16 * Math.max(xeno.loom.away, free.wear(hero, cam, pose, { dt, fixed: xeno.active || sitting, dance: danceOn, hs: Math.hypot(pl.v.x, pl.v.z) }))); if (xeno.active) xeno.eyes(cam, dt); } xeno.loom.pan(cam); G.uSolid.value = first && $('solid').checked ? 1 : 0; G.uClose.value = inBody() && xeno.active ? 3.4 : 0; if (close.now) { const away = close.frame(cam, W, first, calm); heroVis = !first || away > .9; if (first) G.uClose.value = 0; } xeno.shake(cam, now2002); wreck.jar(cam, now2002);
}
camera.d = 4; let driftT = .055; const path = [[-42, 34, 140, 0, 60, 0], [-42, 10, 62, -4, 20, -10], [-14, 7, 42, 4, 24, -10], [38, 8, 34, 10, 30, -60], [42, 9, -30, 0, 20, -150], [38, 24, -108, 0, 16, -168], [-20, 27, -126, -10, 16, -168], [-42, 22, -112, -70, 10, -84], [-42, 9, -50, -84, 12, -84], [-42, 8, 26, -66, 8, 84], [-42, 30, 100, -90, 40, 84], [-42, 112, 190, -168, 60, 344], [-110, 130, 262, -100, 50, 200], [0, 150, 275, 0, 70, 0], [-30, 100, 210, 0, 70, 0]];
const cPos = new THREE.CatmullRomCurve3(path.map(a => v3(a[0], a[1], a[2])), true, 'centripetal'), cLook = new THREE.CatmullRomCurve3(path.map(a => v3(a[3], a[4], a[5])), true, 'centripetal');
// Drift camera: hands-free tours of the city, the B1 tunnels and the sewer.
const DRIFTS = { city: ['city'], day: ['city', 3], night: ['city', 1], underground: ['underground'], sewer: ['sewer'] };
let driftId = store.get('drift', 'city'), skyBefore = null;
if (!DRIFTS[driftId]) driftId = 'city';
$('driftView').value = driftId;
// What you wear. The browser remembers it.
const dressed = () => ({ ...myLook.fit(), pack: gear.pack, paint: shop.save.paint });
/* The outfitter, and what its supplies do. */
let myLook = null, posing = null; // posing: your body on the turntable of the look page
const shop = createShop(store, { crystal: () => crystal.fill, purse: () => loot?.save.credits || 0, pay: n => loot?.pay(n), hint, snd, near3: (...a) => say3(...a), picture: portrait, worn: dressUp, picked: () => myLook?.preset(), use: supply, style: id => (id ? xeno?.style(id) : xeno?.style0)?.id, hat: id => id ? myLook.hat(id) : myLook.fit(null).head });
myLook = createLook(store, { sold: id => shop.barred(id), owned: id => shop.owns(id), outfit: () => shop.outfit, wardrobe: () => shop.wardrobe, choose: id => shop.wear(id), changed: dressUp, paint: turntable, snap: hairdo, soft: () => calm, lamp: () => { const c = shop.trail.c; if (c.rain) return 'rain'; const q = c[0].map((v, i) => v * .88 + c[1][i] * .12), k = .95 / Math.max(...q); return q.map(v => v * k); } });
outfitId = shop.outfit; dressUp();
function dressUp() { const s = shop; outfitId = s.outfit; const [a, b] = s.trail.c; trail.tint(a, b, s.trail.c.rain); { const c = q => new THREE.Color(...q); const r = !!s.trail.c.rain; flame.tint(c(a), c(b), r); wake.tint(c(a), c(b), r); } $('outfit').innerHTML = s.wardrobe.map(o => `<option value="${o.id}">${o.name}</option>`).join(''); $('outfit').value = outfitId; if (heroMesh) { heroMesh.geometry.dispose(); heroMesh.geometry = figure(dressed()); } hero.scale.setScalar(myLook.tall); if (posing) { posing.geometry.dispose(); posing.geometry = figure({ ...myLook.posed(), pack: false }); } }
for (const b of document.querySelectorAll('[data-look]')) b.onclick = () => sheet('lookS'); $('shopBody').addEventListener('click', e => { if (e.target.closest('[data-look]')) sheet('lookS'); });
$('outfit').onchange = e => shop.wear(e.target.value);
const hunted = () => heat?.active || loot?.hot;
function supply(id) {
  if (id === 'gel') { if (xeno.active && xeno.kind === 'pit' && pit.level > 0) { hint('No medi-gel in the cage on Hard or Brutal.', 2.2); return false; } if (!xeno.active && eraNow() !== 1) { hint('You are not hurt.', 2); return false; } if (!xeno.heal(50)) { hint('You are not hurt.', 2); return false; } snd.chime(); return true; }
  if (id === 'rush') { focus.store = 1; heat.fill(); loot.fill(); xeno.rush(10); snd.cheer?.(.3); hint('Your heart races. Focus and boost are full.', 2.4); return true; }
  const n = xeno.blind(5) + heat.blind(5) + loot.blind(5); if (!n) { hint('There is nobody close enough to blind.', 2); return false; }
  if (!below) wreck.smoke(tmp.copy(pl.p).setY(pl.p.y + .2).clone(), 14, 13, 2.4, 3.5, .3); snd.noise?.('lowpass', 1800, 200, .9, .4); hint('They cannot see a thing. Hit them or go!', 2.6); return true;
}
// Small pictures of clothes and packs for the shop, taken once each with the game's own light.
// Pictures of clothes are taken in daylight whatever the time is, so that colours look like themselves.
function byDay(f) {
  const was = {}, r = rainV, s = stormV; for (const k in G) { const v = G[k].value; if (typeof v === 'number') was[k] = v; else if (v?.isColor || v?.isVector3) was[k] = v.clone(); } G.uViolet.value = 0; applySky(1, SKY[3]); G.uEra.value = G.uFlash.value = G.uEnvOn.value = 0;
  try { f(); } finally { for (const k in was) if (was[k].clone) G[k].value.copy(was[k]); else G[k].value = was[k]; rainV = r; stormV = s; }
}
// You, turned to an angle, for the look page. The exposure is set once, by the float suit, so that dark clothes stay dark.
let table = null; const developed = {}, tone = pass({ t: { value: null }, k: { value: 1 } }, 'uniform sampler2D t;uniform float k;void main(){vec4 c=texture2D(t,vec2(vUv.x,1.-vUv.y));gl_FragColor=vec4(sqrt(clamp(c.rgb/max(c.a,.02)*k,0.,1.)),c.a);}');
function develop(kind, mesh, cam, w, h, canvas) { // takes the picture, finishes it on the graphics card and puts it on the canvas
  let T = developed[kind]; if (!T || T.w !== w || T.h !== h) { T?.rt.dispose(); T?.out.dispose(); T = developed[kind] = { w, h, rt: new THREE.WebGLRenderTarget(w, h, { type: hdr ? THREE.HalfFloatType : THREE.UnsignedByteType, samples: 4 }), out: new THREE.WebGLRenderTarget(w, h, { depthBuffer: false }), im: new ImageData(w, h) }; T.px = new Uint8Array(T.im.data.buffer); }
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } cam.aspect = w / h; cam.updateProjectionMatrix(); mesh.position.set(-34, 60, 40); mesh.frustumCulled = false; studio.scene.add(mesh);
  const was = rd.getRenderTarget(), col = rd.getClearColor(new THREE.Color()), al = rd.getClearAlpha(); rd.setRenderTarget(T.rt); rd.setClearColor(0, 0); rd.clear(); byDay(() => rd.render(studio.scene, cam)); studio.scene.remove(mesh);
  tone.uniforms.t.value = T.rt.texture; fsq.material = tone; rd.setRenderTarget(T.out); rd.render(fsc, ocam); rd.readRenderTargetPixels(T.out, 0, 0, w, h, T.px); rd.setRenderTarget(was); rd.setClearColor(col, al); canvas.getContext('2d').putImageData(T.im, 0, 0);
}
function studied() { // the room, the camera and the exposure
  if (!matOut || !W) return false; portrait('clothes', shop.outfit); if (!studio) return false; if (table) return true; const w = 132, h = 200, rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.FloatType }), px = new Float32Array(w * h * 4), cam = new THREE.PerspectiveCamera(22.5, w / h, .1, 20), m = new THREE.Mesh(figure({ ...OUTFITS.float, pack: false }), studio.m), lum = [];
  m.position.set(-34, 60, 40); m.rotation.y = .42; m.frustumCulled = false; studio.scene.add(m); cam.position.set(-34, 61.1, 45.25); cam.lookAt(-34, 60.99, 40); const was = rd.getRenderTarget(), col = rd.getClearColor(new THREE.Color()), al = rd.getClearAlpha(); rd.setRenderTarget(rt); rd.setClearColor(0, 0); rd.clear(); byDay(() => rd.render(studio.scene, cam)); rd.readRenderTargetPixels(rt, 0, 0, w, h, px); rd.setRenderTarget(was); rd.setClearColor(col, al); studio.scene.remove(m); m.geometry.dispose(); rt.dispose();
  for (let i = 0; i < px.length; i += 16) if (px[i + 3] > .5) lum.push(Math.max(px[i], px[i + 1], px[i + 2])); lum.sort((p, q) => p - q); tone.uniforms.k.value = .8 / Math.max(.02, lum[lum.length * .93 | 0] || 1); table = { cam, one: new THREE.PerspectiveCamera(22.5, 1, .1, 20) }; return true;
}
function turntable(angle, canvas, near = 0) { // near: 1 is close to the face
  if (!studied()) return; const w = clamp(Math.round((canvas.clientWidth || 264) * Math.min(2, devicePixelRatio) / 8) * 8, 176, 640), h = Math.round(w * 400 / 264), cam = table.cam;
  posing ||= new THREE.Mesh(figure({ ...myLook.posed(), pack: false }), studio.m); posing.scale.setScalar(myLook.tall); posing.rotation.y = angle; const tall = myLook.tall; cam.position.set(-34, lerp(61.1, 60 + 1.66 * tall, near), lerp(45.25, 41.4, near)); cam.lookAt(-34, lerp(60.99, 60 + 1.655 * tall, near), 40); develop('you', posing, cam, w, h, canvas);
}
// Your head with one hairstyle, for its button. False while the pieces are still being made.
function hairdo(look, canvas) {
  if (!studied()) return false; const mesh = new THREE.Mesh(figure({ ...look, pack: false }), studio.m), z = Math.min(2, devicePixelRatio) > 1 ? 168 : 96; if (!mesh.geometry.userData.whole) { mesh.geometry.dispose(); return false; } mesh.rotation.y = .5; const cam = table.one; cam.position.set(-34, 61.72, 41.62); cam.lookAt(-34, 61.67, 40); develop('hair', mesh, cam, z, z, canvas); mesh.geometry.dispose(); return true;
}
const portraits = {}, css2 = c => `rgb(${c.map(v => Math.round(Math.sqrt(v) * 255)).join()})`; let studio = null;
function portrait(kind, id) {
  const lid = kind === 'hats', you = kind === 'clothes' ? myLook.fit(id) : lid ? { ...myLook.fit(null, true, true), head: id, visor: true, extra: [] } : null, key = kind + id + (id === 'aura' ? shop.trail.id : kind === 'packs' ? JSON.stringify(shop.save.paint) : '') + (you ? JSON.stringify(you) : ''); if (portraits[key]) return portraits[key]; if (!matOut || !W) return null;
  const w = 192, h = 240; studio ||= { scene: new THREE.Scene(), cam: new THREE.PerspectiveCamera(24, w / h, .1, 20), rt: new THREE.WebGLRenderTarget(w, h, { type: THREE.FloatType, samples: 4 }), px: new Float32Array(w * h * 4), canvas: Object.assign(document.createElement('canvas'), { width: w, height: h }), m: heroMat(null, Object.assign(new Float32Array(JOINTS), [.1, .24, -.25, -.1, -.24, -.25, -.06, .08, .08, .06, 0, 0])) };
  const gun = kind === 'guns', rival = kind === 'fighter'; if (gun && id === 'hands') return null; const s = studio, back = kind === 'packs', g = gun ? gunGeo(id)[0] : rival ? pit.fighter(id).dress() : figure(back ? { ...OUTFITS.float, pack: id, paint: shop.save.paint } : { ...you, pack: false }), mesh = new THREE.Mesh(g, gun ? s.gunM ||= mat() : s.m), a = back ? 3.5 : .5; if (gun) { mesh.add(new THREE.Mesh(gunGeo(id)[1], new THREE.MeshBasicMaterial({ color: '#8fe0ff' }))); mesh.rotation.y = -Math.PI / 2 + .35; } mesh.position.set(-34, 60, 40); mesh.frustumCulled = false; s.scene.add(mesh); s.cam.position.set(-34 + Math.sin(a) * (back ? 3.7 : 4.7), back ? 61.45 : 61.2, 40 + Math.cos(a) * (back ? 3.7 : 4.7)); s.cam.lookAt(-34, back ? 61.18 : 60.92, 40); if (lid) { s.cam.position.set(-34 + .62, 61.72, 41.15); s.cam.lookAt(-34, 61.655, 40); } if (gun) { const l = id === 'spark' || id === 'twins' ? 1.2 : 2.4; s.cam.position.set(-34, 60.12, 40 + l); s.cam.lookAt(-34 - (l > 2 ? .06 : .05), 59.985, 40); }
  const was = rd.getRenderTarget(), col = rd.getClearColor(new THREE.Color()), al = rd.getClearAlpha(); rd.setRenderTarget(s.rt); rd.setClearColor(0, 0); rd.clear(); byDay(() => rd.render(s.scene, s.cam)); rd.readRenderTargetPixels(s.rt, 0, 0, w, h, s.px); rd.setRenderTarget(was); rd.setClearColor(col, al); s.scene.remove(mesh); if (!gun && !rival) g.dispose();
  const lum = []; for (let i = 0; i < s.px.length; i += 16) if (s.px[i + 3] > .5) lum.push(Math.max(s.px[i], s.px[i + 1], s.px[i + 2])); lum.sort((p, q) => p - q); const k = .8 / Math.max(.02, lum[lum.length * .93 | 0] || 1), x = s.canvas.getContext('2d'), im = x.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) { const q = (y * w + i) * 4, o = ((h - 1 - y) * w + i) * 4; for (let c = 0; c < 3; c++) im.data[o + c] = 255 * Math.min(1, Math.sqrt(Math.max(0, s.px[q + c] * k))); im.data[o + 3] = 255 * Math.min(1, s.px[q + 3]); } x.putImageData(im, 0, 0); if (id === 'aura') { const c = shop.trail.c.map(css2); x.globalCompositeOperation = 'destination-over'; x.filter = 'blur(5px)'; for (const [k, o, a] of [[1, c[0], .55], [.8, c[1], .5]]) { x.globalAlpha = a; x.fillStyle = o; x.beginPath(); x.moveTo(w * .5, h * (.5 - .5 * k)); for (const [px, py, qx, qy] of [[.6, .2, .72, .08], [.74, .3, .88, .34], [.86, .62, .74, .92], [.5, 1.02, .26, .92], [.14, .62, .12, .34], [.26, .3, .28, .08], [.4, .2, .5, 0]]) x.quadraticCurveTo(w * (.5 + (px - .5) * k), h * (.5 + (py - .5) * k), w * (.5 + (qx - .5) * k), h * (.5 + (qy - .5) * k)); x.fill(); } x.globalAlpha = 1; x.filter = 'none'; x.globalCompositeOperation = 'source-over'; } return portraits[key] = s.canvas.toDataURL('image/webp', .9);
}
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
/* Slow and fast time reach into the clubs too, in beats added to the music's own clock, which itself runs at half or one and a half speed there. Slow time holds back dancers and lights
   together. Fast time hurries dancers and moving beams, but never the pulses and strobes, which would flash too quickly.
   With softer light shows only the dancers change. */
const warp = { lights: 0, move: 0, last: 0 };
function warpBeats() {
  const now = snd.beat(activeTrack(heard())), d = now - warp.last, rate = snd.rate(activeTrack(heard())); warp.last = now;
  const k = Math.min(pace, 4) - 1;
  if (Math.abs(k) < .04) for (const id of ['lights', 'move']) warp[id] += (Math.round(warp[id]) - warp[id]) * .06; // fall back in step
  else if (d > 0 && d < 1) {
    const real = d / rate; // beats at the song's normal speed
    if (k < 0) warp[calm ? 'move' : 'lights'] += real * (1 + k) - d;
    else { warp.lights += real - d; warp.move += real * k; } // the pulses never speed up with the music
  }
  G.uCrowd.value = warp.move;
}
// Never below zero: after slow motion a new song starts at beat 0 while the lights still lag behind it.
const lightBeat = song => ((snd.beat(song) + warp.lights) % 4096 + 4096) % 4096, clubBeat = id => lightBeat(activeTrack(id)), clubMove = id => clubBeat(id) + (calm ? 0 : warp.move);
const pace8 = {}, onTheFloor = (id, move, tempo) => { danced(id, TRACKS[id].bpm, lightBeat(id), pace8); move.value = pace8.at % 4096; tempo.value = pace8.bpm; }; // what the crowd in a room dances to
function drift(dt) { driftT = (driftT + dt / 150) % 1; cPos.getPoint(driftT, cam.position); cLook.getPoint(driftT, tmp); if (Math.abs(cam.fov - 58) > .01) { cam.fov = 58; cam.updateProjectionMatrix(); } cam.up.set(0, 1, 0); cam.lookAt(tmp); heroVis = false; for (let i = 0; i < 20 && city.world.solid(cam.position.x, cam.position.y, cam.position.z); i++) cam.position.y += 2; pl.yaw = Math.atan2(cam.position.x - tmp.x, cam.position.z - tmp.z); }
const channelTrack = $('channelTrack');
channelTrack.value = store.get('channelTrack','liquid');
if (!channelTrack.value) channelTrack.value = 'liquid';
channelTrack.onchange = () => store.set('channelTrack',channelTrack.value);
function cueSewer() { // By Your Side opens quietly, so start where the drums come in
  if (!playlist && !jam.track && channelTrack.value === 'liquid' && snd.live.liquid) snd.live.liquid.media.currentTime = TRACKS.liquid.cue;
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
  if (m !== 'play') { focus.reset(); $('focusButton').hidden = true; uFin.cracked.value.set(0, 0, 0, 0); ghost.value = 0; race.stop(); stand(); glitch?.gone(); house?.gone(); loot?.stop(true); heat?.stop(); }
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
    else channel.update(dt,steer,lift,keys.ShiftLeft || keys.ShiftRight || padHeld('up') || padHeld('run'),keys.Space || padHeld('down'),calm);
    uFin.fade.value = 1; uFin.drops.value = uFin.rush.value = uFin.lens.value = uFin.deep.value = 0; snd.deep(false);
    if (snd.c) {
      snd.tempo = 1;
      const source = playlist || jam.track ? null : snd.channelMusic(channelTrack.value);
      play(source ? radioMix({[source]:[.82,18000,0]},schedule) : {});
      channel.pulse(snd.beat(jam.track || source || channelTrack.value), calm);
      snd.windG.gain.setTargetAtTime(.06,snd.c.currentTime,.3);
    }
    return;
  }
  const real = tick = dt, sheeted = !!openSheet(); if (mode === 'play' && mach && !sheeted) { dt = mach.film(real); mach.spread(real); if (xeno?.active) dt *= xeno.pace; } $('hud').classList.toggle('film', (bounty?.slip.now?.kind === 'nab' && bounty.film || !!mach?.shot || !!poss?.film || !!xeno?.film || !!xeno?.overdrive.film || !!glitch?.film || runs.film) && !sheeted); $('hud').classList.toggle('caught', !!hunt?.held && !hunt.held.waits); $('hud').classList.toggle('near', (!!close?.now || !!xeno?.entrance.seen) && !sheeted); $('hud').classList.toggle('cine', !!gang?.film && !sheeted); holding(real);
  passTime(dt);
  // Slow time slows everything you see. Fast time only speeds up the city, never the lights that flicker or turn.
  if (sitting && (mode !== 'play' || race.active)) stand();
  echoDt += dt; pace += (PACE[focus.pace ? focus.pace : race.active ? 'normal' : eras.on && eras.part < .86 ? 'fast' : timing] - pace) * (1 - Math.exp(-dt * (focus.pace === 'slow' ? 9 : 2.6)));
  streak.k += (clamp((pace - 1.6) / (PACE.fast * .75), 0, 1) - streak.k) * (1 - Math.exp(-dt * 6)); if (streak.k < .004) streak.k = 0; streak.soft = calm ? 1 : 0;
  now2002 += dt * pace; G.uWorld.value = now2002;
  t += dt * Math.min(1, pace); G.uTime.value = t; G.uPour.value = rainV; applySky(eras.on ? 1 - Math.exp(-dt * 5) : Math.min(1, dt * 1.4)); rain.material.uniforms.a.value = rainV; storm.update(dt * Math.min(1, pace), eras.on || mode === 'title' ? 0 : stormV, cam.position, calm); if (mode === 'play') {
    const held = race.active && !room?.playing && !!document.querySelector('.sheet:not([hidden])'); // menu or map pauses the race
    findBerth(dt); doorways(); rideDeck(); if (!ride && !below && !pl.fly && pl.ground && !sitting && inMall(pl.p)) mall.carry(pl.p, dt * pace); lift = liftHere(); for (const l of warren.lifts) if (l.update(dt, pl.p) && l === lift) { snd.chime(); hint(l.stop.name, 2); }
    if (ride) intoCarriage();
    focusing(dt, held || !!document.querySelector('.sheet:not([hidden])')); if (!race.waiting && !held) move((xeno.active ? dt * xeno.slow() : dt) * focus.self);
    findDeck(); shafts2(pl.p); seaLock(pl.p); if (!basement && swimming && Math.hypot(pl.p.x - PIPE.x, pl.p.z - PIPE.mouth) < 45) openBasement(); if (!basement && !ride && inWarren(pl.p) && warren.lower.shaftAt(pl.p)) openBasement();
    if (!ride) { const y = below ? B1 : 0; pl.p.y -= y; if (!streaking() && !deck && oldShove(now2002, pl.p, below, berth.on && berth.kind === 'old' && berth.open > PASS ? berth : null)) { W.ghost = phase.on; W.push(pl.p, .36, 1.75); W.ghost = false; } pl.p.y += y; }
    if (canMach() !== true && mach.on && !document.querySelector('.sheet:not([hidden])')) mach.cancel(); if (!held) mach.update(dt); machBar();
    if (race.active && !held) race.update(dt);
    if (!document.querySelector('.sheet:not([hidden])')) loot.update(dt, t, { W, hidden: below || !!ride || !!(club && !club.roof) || swimming || (!loot.relic && loot.inside(pl.p)) }), policing(dt), surviving(dt), shop.show(mode === 'play' && (xeno.active || hunted())), wreck.update(dt * ruin(), pl, cam, glows.h.value);
    camera(dt); if (ride) { outOfCarriage(); redecorate(dt); ride.club.name = ride.car.name(ride.look); }
    club = ride ? ride.club : below ? (cash.inside(pl.p) ? cash : basement.inside(pl.p) ? basement.club : null) : (mach.on || surfaceRun ? null : eras.at < .5 && CLUBS.find(c => c.inside(pl.p))) || (den?.inside(pl.p) ? den : null);
    if (club && club === den && !denFound) { denFound = true; store.set('den', true); seen.add('inden'); listPlaces(); hint('You found NINE DRAGONS. It is on your map now.', 6); }
    const hatch = nearbyHatch(pl.p,below);
    const stop = !ride && !below && padNear(pl.p), door = atDoor(), tubeStop = atMetro(), old = atOld(), press = pad.using ? btn('use', true) || pad.face(2) : key('use');
    if ((spotAge -= dt) <= 0) { spotAge = .12; resting = seatHere(); }
    showLift(); const call = !lift && liftCall(), calling = call && call[0].at !== call[1];
    const seat = resting && !sitting && !lift && !(club?.lift && club.lift.some(q => pl.p.distanceTo(q) < 3.2));
    const prize = !ride && !below && loot.near(pl.p), contest = !ride && !below && (runs.near(pl.p) || (!pl.fly && roofs.near(pl.p))), nest = !ride && !pl.fly && wastes.near(below), siren = !ride && !below && siege.near(pl.p), beacon = !ride && !below && rifts.near(pl.p);
    $('congaButton').hidden = !(conga.active || (danceOn && club && !ride)) || race.active; $('congaButton').textContent = (pad.using ? btn('conga', true) || btn('sky', true) : key('conga')) + (conga.active ? ' / End the line' : ' / Conga line');
    $('hatchAction').hidden = !(flyer.asking || (ride ? door || seat : siren || beacon || prize || nest || contest || lift || calling || seat || hatch || atCashRing() || atPit() || stop || old || tubeStop || atRunner())) || race.active; const grip = moves.near(W); if (grip) $('hatchAction').hidden = false;
    if (runs.astray) { $('hatchAction').hidden = false; $('hatchAction').textContent = press + ' / Quit the race'; }
    else if (grip) { $('hatchAction').textContent = press + ' / Grab the wall'; tip('grab', say3('Tap the button to grab a wall while you fall. The stick climbs it, Up jumps off.', `Press ${key('use')} to grab a wall while you fall. Push towards it to climb. ${key('up')} jumps off.`, `Press ${btn('use')} to grab a wall while you fall. Push towards it to climb. ${btn('up')} jumps off.`), 5); }
    else if (flyer.asking) $('hatchAction').textContent = press + (flyer.trip.kind === 'tag' ? ' / Play tag' : flyer.trip.kind === 'race' ? ' / Race the ' + flyer.trip.c.name : ' / Follow to ' + flyer.trip.name);
    else if (siren) $('hatchAction').textContent = press + ' / Start the siege'; else if (beacon) $('hatchAction').textContent = press + ' / Seal the rifts';
    else if (atCashRing()) $('hatchAction').textContent = press + ' / Fight the Goons at CA$H ONLY';
    else if (atPit()) $('hatchAction').textContent = press + ' / Fight in the Pit';
    else if (lift) { const i = lift.want; $('hatchAction').textContent = lift.moving ? 'Going to: ' + lift.stops[lift.to].name : press + (i >= 0 ? ' / ' + lift.stops[i].name : ' / Pick a floor'); tip('car', say3('Tap a floor to go there.', `Press ${key('use')} until the floor you want lights up, or click it.`, `Press ${btn('use')} until the floor you want lights up.`), 6); }
    else if (prize) $('hatchAction').textContent = press + ' / ' + prize.label;
    else if (nest) $('hatchAction').textContent = press + ' / Guard the scavengers';
    else if (contest) $('hatchAction').textContent = press + (contest.along ? ' / Roof run: ' : ' / Race the ') + contest.name;
    else if (door) $('hatchAction').textContent = press + ' / Get off'; else if (old) $('hatchAction').textContent = press + (upstairs(old) ? ' / Up to the platform' : ' / Ride the Rust Line'); else if (tubeStop || stop) $('hatchAction').textContent = press + ' / Up to the platform';
    else if (atRunner()) { $('hatchAction').textContent = press + (endless ? ' / Endless sewer run' : ' / Sewer run'); tip('runner', say3('Tap the button to get in and start the sewer run. Endless is in the menu.', `Press ${key('use')} to get in and start the sewer run. ${key('endless')} switches endless on or off.`, `Press ${btn('use')} to get in and start the sewer run. Endless is in the menu.`)); }
    else if (calling) $('hatchAction').textContent = call[0].moving ? 'The lift is coming' : press + ' / Call the lift';
    else if (hatch) $('hatchAction').textContent = press + (below ? ' / Street' : ' / Underground');
    else if (seat) $('hatchAction').textContent = press + ' / Sit';
    $('battleButton').hidden = !club || !!poss.now || !!house.now || !!ride || race.active || sitting || conga.active; if (!$('battleButton').hidden) $('battleButton').textContent = (pad.using ? btn('jobs', true) || btn('drift', true) : touch ? '' : key('jobs')) + (touch && !pad.using ? 'Dance battle' : ' / Dance battle');
    const l = CLUBS.find(c => c.lift).lift; if (l.some(q => pl.p.distanceTo(q) < 3.2)) tip('lift' + (t / 12 | 0), say3('Tap Dance to ride the lift', `Press ${key('use')} to ride the lift`, `Press ${btn('use')} to ride the lift`), 2.5); if (club && !ride) tip('in' + club.id, `${club.name}. ${say3('Tap Dance', 'Press ' + key('use'), 'Press ' + btn('use'))} to dance.`, 4); } else { if (mode === 'wheel') wheelView(); else if (inTunnels()) driftTunnels(dt); else drift(dt); club = null; }
  if (mode !== 'play') berth.on = false;
  warpBeats();
  const riding = ride && mode === 'play';
  if (mode !== 'play') { for (const l of warren.lifts) l.update(dt); lift = null; deck = null; $('liftPanel').hidden = true; }
  { const on = riding || berth.on, kind = !on ? '' : riding ? kindHere() : berth.kind, i = riding ? ride.train : berth.train; drawn.city = kind === 'city' ? i : -1; drawn.old = kind === 'old' ? i : -1; drawn.metro = kind === 'metro'; }
  warren.lower.update(dt * pace, cam.position, inTunnels() ? basement.scene : scene, inTunnels());
  if (inTunnels()) {
    basement.update(t,clubBeat('sump'),calm,cam.position,riding&&ride.metro,riding&&ride.old?ride.train:-1,now2002,clubMove('sump')); cash.update(t, clubBeat('cash'), snd.section(activeTrack('cash')), calm, cam.position);
    if (!riding && !calm && !streaking() && metro(now2002, tube).on) { // the tunnel shakes as it passes
      const shake = .035 * tube.speed / 18 * Math.exp(-(Math.max(0, Math.abs(tube.x - 8 - cam.position.x) - 31) ** 2 + (cam.position.z - METRO.z) ** 2) / 500);
      cam.position.y += Math.sin(t * 47) * shake; cam.position.x += Math.sin(t * 39) * shake * .6;
    }
  }
  rain.visible = rainV > .02 && !loot.inside(cam.position) && !(club && !club.roof) && !(inMall(cam.position) && cam.position.y < 48) && !(inWarren(cam.position) && city.world.ceil(cam.position.x, cam.position.z, cam.position.y) < 1e8); const lighting = below && mode === 'play' && !ride ? (cash.inside(pl.p) ? cash : warren.lower.inside(pl.p) || pl.p.y > -3 ? null : basement.pit.inside(pl.p) ? basement.pit : basement.club) : club || (poss?.room?.inside(pl.p) && poss.room) || (mode === 'play' && !ride && eras.at < .5 && inMall(pl.p) && pl.p.y < 47.5 ? mall.room : !below && mode === 'play' && !ride && loot.inside(pl.p) ? loot.room : null);
  // First person looks through a visor: rain on it, blur at speed, a hint of lens.
  if (warpT < 9) { warpT += tick; const u = warpT / (calm ? .4 : .38); if (u >= 1 || !first) { warpT = 9; uFin.warp.value.x = 0; } else uFin.warp.value.x = Math.max(.001, u); }
  { const eyes = first && mode === 'play' && G.uDetail.value > 0, K = k => 1 - Math.exp(-dt * k), sp = ride ? 0 : pl.v.length(), wet = eyes && rain.visible && !inTunnels() && !ride && !sunk ? rainV : 0; uFin.lens.value = eyes ? 1 : 0; uFin.clean.value = below || club && !club.roof ? 0 : Math.max(0, -eras.at); if (violet !== (shop.glow === 'violet')) { violet = !violet; nightly(violet); selectSky(skyI, false); } G.uViolet.value = Math.abs(G.uViolet.value - +violet) < .004 ? +violet : lerp(G.uViolet.value, +violet, K(3)); { const to = first && mode === 'play' && !club && !ride && (skyI === 1 || violet) ? Math.max(0, G.uEra.value) : 0; G.uBio.value = mode === 'play' && first ? G.uBio.value + (to - G.uBio.value) * K(2.6) : 0; if (G.uBio.value < .004 && !to) G.uBio.value = 0; } uFin.drops.value += (wet - uFin.drops.value) * K(wet ? 1.2 : .7); if (!eyes || sunk) uFin.drops.value = 0; uFin.rush.value = eyes && !calm ? lerp(uFin.rush.value, clamp((sp - 12) / 45, 0, 1), K(4)) : 0; if (poss?.blur > .01) uFin.rush.value = poss.blur; if (close.now && !calm) uFin.rush.value = Math.max(uFin.rush.value, close.k * .28); }
  { const on = first && mode === 'play' && display && !eras.to && !eras.on && !ride && !below && !sunk && !club && inMall(cam.position) && cam.position.y < 47.5 && !document.querySelector('.sheet:not([hidden])'); if (on) visor ||= createVisor(mall.adverts, mall.fronts); visor?.update(dt, on, cam, pl, calm); }
  { const on = (first || rifts?.now && !rifts.now.crew) && mode === 'play' && (display || quest().now || ideas?.way || loot.drop) /* whoever you hunt, and the way you asked for, stay marked with the display off */ && (guided || rifts?.now || glitch?.job || ideas?.way || loot.drop) && !sunk && !eras.on && !close.now && !hunt?.held && !document.querySelector('.sheet:not([hidden])'), { goal, other, danger } = on && !xeno?.duel ? guidance() : NOWHERE; guide.update(dt, on, cam, pl, goal, !display || !first ? NOWHERE.danger : xeno.active ? danger.filter(d => { tmp.copy(d.p).sub(cam.position).setY(0).normalize(); return -tmp.x * Math.sin(pl.yaw) - tmp.z * Math.cos(pl.yaw) < .8; }) : danger, calm, other); /* whoever you fight and can see needs no warning on their face */ }
  tide(dt);
  const crew = mode === 'play' ? hero.parent : inTunnels() ? basement.scene : scene;
  if (conga.active && (mode !== 'play' || ride)) endConga();
  conga.update(dt, pl.p, pl.face, pl.fly, conga.active ? congaBeat() : 0, crew, lighting?.env || null);
  arrive(real); room.update(real); room.draw(real); squad.update(real); squad.draw(real, cam); rests(); party.update(real, mode === 'play' && !ride && !eras.on && !fadeFn && !document.querySelector('.sheet:not([hidden])'), cam); if (room.on && !$('mapS').hidden && (mapT += real) > .3) { mapT = 0; listMates(); drawMap(); } runs.others(dt, t, cam.position, scene, !inTunnels() && life.air > .5);
  if ((tag.active || hunt.active) && (mode !== 'play' || below || ride)) race.stop(); { const eyes = first && mode === 'play' && !below && !close.now; /* no visor view while you see yourself from outside */ tag.draw(dt * focus.rate, t, CLUBS, eyes); hunt.draw(dt * focus.rate, t, eyes, calm); route.update(dt, t, mode === 'play' && !below ? guided && (tag.help() || hunt.help() || bounty?.help()) || first && !race.active && !xeno.active && ideas.help() || null : null, eyes, calm); theirs.update(dt, t, guided && mode === 'play' && !below ? tag.trail() || hunt.trail() : null, eyes, calm); } battle.show(dt, club?.env || null); roofs.draw(dt, t); heat.draw(dt, t, cam, crew, lighting?.env || null, !inTunnels() && !sunk); if (wreck.busy && (eras.on || (race.active && !xeno.active && wreck.job))) wreck.reset(); wreck.draw(dt * ruin(), t, !inTunnels() && !sunk); raids.draw(dt, t, cam, !inTunnels() && !sunk); glitch.draw(dt, t, cam, mode === 'play'); uFin.vhs.value.set(mode === 'play' ? glitch.vhs : 0, calm ? 0 : 1); mach.draw(dt, t, cam); bounty.draw(dt, t, { eyes: first && mode === 'play', lighting, below: inTunnels(), city: mode === 'play' && !ride && !sunk }); cores.draw(dt, t, { eyes: first && mode === 'play', lighting, below: inTunnels(), out: mode === 'play' && !ride && !sunk }); loot.draw(dt, t, cam, !inTunnels() && !sunk, first && !sunk); burning(real); if (xeno.active && (mode !== 'play' || below !== xeno.deep || ride)) xeno.stop(); xeno.draw(dt, t, cam); xeno.aim.draw(cam, xeno.active && mode === 'play' && !mach.shot && !mach.eye && !xeno.film && !xeno.duel); xeno.signs.draw(cam, xeno.active && mode === 'play' && !mach.shot && !mach.eye && !xeno.film && !xeno.duel, real, xeno.aim.at); poss.draw(dt, t, cam); trouble.draw(dt * focus.rate, t, cam); rivals.draw(dt * focus.rate, t, cam); house.draw(dt * focus.rate, t, cam); goons.draw(dt * focus.rate, t, cam); siege.draw(dt, t, cam); rifts.draw(dt, t, cam, first && mode === 'play'); crowd.draw(dt * focus.rate, t, cam); wastes.draw(dt * focus.rate, t, cam, crew, lighting?.env || null, below); harming(dt);
  { const here = mode === 'play' && !eras.to && !eras.on && !below && !ride && !race.active && !loot.active && !heat.active && !fadeFn, open = here && !!document.querySelector('.sheet:not([hidden])'); if (!open) flyer.update(dt, t, W, pl, club, here && pl.fly && !club && !conga.active && !swimming, here || (mode === 'play' && !!fadeFn)); }
  heroMesh.material = battle.active && lighting?.env ? (lighting.stageM ||= heroMat(battle.light(lighting.env), pose, ghost, eyes)) : lighting ? (lighting.heroM ||= heroMat(lighting.env, pose, ghost, eyes)) : matOut;
  if (fadeFn) { fadeT -= 0; uFin.fade.value = Math.max(0, uFin.fade.value - dt * 6); if (uFin.fade.value <= 0) { fadeFn(); fadeFn = null; } } else uFin.fade.value = Math.min(1, uFin.fade.value + dt * 1.8);
  uFin.dim.value = ride && mode === 'play' ? ride.dim ?? 1 : 1;
  onTheFloor(activeTrack(heard()), G.uMove, G.uTempo); for (const c of CLUBS) if (c.beat) onTheFloor(activeTrack(c.id), c.beat.move, c.beat.tempo); const bt = snd.beat(activeTrack('city')); G.uBeat.value = bt % 4096;
  if (!inTunnels()) {
    city.update(now2002, dt * pace, mode === 'play' ? pl.p : cam.position, cam.position, riding && ride && !ride.old ? ride.train : -1, riding && ride?.old ? ride.train : -1);
    warren.update(dt * pace, cam.position); mall.update(dt * pace, now2002, cam.position);
    clutter.update(cam.position); dressing.update(cam.position); papers(pl.p, W.floor(pl.p.x, pl.p.z, pl.p.y), mode === 'play' && !ride && !club && !inMall(pl.p) && !inWarren(pl.p) && !loot.inside(pl.p) && !eras.to && G.uDetail.value > 0);
    den?.update(t, clubBeat('den'), snd.section(activeTrack('den')), calm, cam.position, clubMove('den'));
    clubs.update(t, cam.position, {beat:clubBeat,move:clubMove,section:id=>snd.section(activeTrack(id))}, calm);
  }
  const inside = riding && ride; // a fade may just have taken you off
  if (inside || berth.on) { // the carriage you are in, or the one at the platform you are near
    const now = activeTrack(inside ? heard() : 'city'), old = inside ? ride.old : berth.kind === 'old', car = old ? oldCar : partyCar, at = inside ? wagon : berth.pose; (old ? partyCar : oldCar)?.hide();
    if (!old) { gang.ready(); gang.update(dt * Math.min(1, pace), t, inside ? ride.look ??= trainLook() : trainLook(), G.uMove.value, life.people > .05); }
    old ? oldCar.show(at, lightBeat(now), snd.section(now), calm, t) : partyCar.show(inside ? ride.look ??= trainLook() : trainLook(), at, lightBeat(now), snd.section(now), calm, calm ? 0 : warp.move);
    car.doors(berth.side, berth.on ? berth.open : 0); if (!old && gang.door > (berth.on ? berth.open : 0)) partyCar.part(gang.side, gang.door);
  } else { partyCar?.hide(); oldCar?.hide(); }
  setTempo(dt); hear(); if (mode === 'play') ui(dt);
}
/* How often a picture is drawn. Without a limit a fast screen keeps the graphics card flat out until it gets hot and slows down.
   Every picture stays up for the same number of refreshes, or it would judder: a limit of 60 is 55 on a 165 Hz screen. */
const beat = { limit: +store.get('fps', 60) || 0, seen: 0, idle: false, gaps: [], refresh: 0 };
$('fps').value = String(beat.limit); if ($('fps').selectedIndex < 0) { beat.limit = 60; $('fps').value = '60'; } $('fps').onchange = e => { beat.limit = +e.target.value; store.set('fps', beat.limit); };
const calmly = () => mode === 'title' || !!openSheet(); // nothing much moves: half the work will do
// Milliseconds a picture stays up, 0 for as short as the screen allows.
function hold4() { const l = calmly() ? Math.min(beat.limit || 30, 30) : beat.limit, r = beat.refresh; return l ? r ? Math.max(1, Math.round(1000 / l / r)) * r : 1000 / l : 0; }
function early(now) { // is it too soon for the next one?
  const b = beat, gap = now - b.seen; b.seen = now; if (b.idle && gap > 2 && gap < 40) { b.gaps.push(gap); if (b.gaps.length > 30) { b.refresh = b.gaps.sort((p, q) => p - q)[4]; b.gaps.length = 0; } } // after a skipped one the gap is the screen's own
  const h = hold4(); return b.idle = h > 0 && now - last < h - (b.refresh || 8) * .5;
}
// One part that fails must not stop the picture and the controls. Each fault is reported once.
const tripped = new Set(); function trip(e) { const k = String(e?.stack || e); if (tripped.has(k) || tripped.size > 20) return; tripped.add(k); console.error('A part of this frame failed', e); }
function loop(now) { requestAnimationFrame(loop); if (stop || document.hidden) { last = now; return; } padInput(now); if (early(now)) return; const dt = Math.min(.05, (now - last) / 1000 || .016), raw = now - last; last = now; myLook.tick(dt); try { step(dt); } catch (e) { trip(e); } render(); if (raw >= 400 || PICS[pic].mode || calmly()) return; const due = hold4();
  slow += raw;
  if (++frames < 90) return;
  const ms = slow / frames;
  frames = slow = 0;
  fast = ms < Math.max(19, due * 1.12) ? fast + 1 : 0;
  const next = ms > Math.max(29, due * 1.3) ? Math.max(.55, scale * .85) : fast >= 3 ? Math.min(1, scale + .1) : scale;
  if (next !== scale) { scale = next; fast = 0; size(); }
}

/* ---------- boot ---------- */
(async () => {
  window.__up = 1; const say = s => { $('load').textContent = s; }; size(); say('Loading lettering'); try { await Promise.race([Promise.all(['Michroma', 'Audiowide', 'Dela Gothic One', '700 20px Saira'].map(f => document.fonts.load(/px/.test(f) ? f : `20px "${f}"`, 'AZaz09')).concat(document.fonts.load('20px "Dela Gothic One"', 'レコードカラオケラーメンゲームクラブ音楽ホテル未来'))), new Promise(r => setTimeout(r, 3500))]); } catch { }
  await markLoaded; say('Raising towers'); await wait(); await wait(); applySky(1); city = buildCity(scene); W = city.world; warren = buildWarren(scene, city); mall = buildMall(scene, city); warren.lifts.push(...mall.lifts); G.uTall.value = tallMap(city.world); ocean = buildOcean(city.world, BRIDGES); pipeOutdoors(ocean.scene); const float = buoy(scene); city.world.extra = deckFloor; den = warren.den && buildDen(scene, city, warren.den); cash = planCash(warren.lower.club); listPlaces(); clutter = buildClutter(scene, city, [...lootPoints().filter(p => p[1] > 40 && p[1] < 47).map(p => [p[0], p[2]]), ...shafts, ...STOPS.map(s => [s.px, s.pz]), ...OLD_STOPS.filter(s => !s.under && !s.py).map(s => [s.px, s.pz])], warren.wallMat); papers = buildPapers(scene); streetHatches(scene); roofs = createRoofs(scene, city.world, pl, store, { hint, snap: () => { moves.stop(); snapCam(); }, chime: () => snd.chime() }); for (const r of ROUTES) for (const q of [r.at.ring, r.at.street]) hatchRing(scene, q.x, q.y, q.z, true, 'ROOF RUN / ' + r.name.toUpperCase(), r.near); for (const r of RUNS) hatchRing(scene, r.pad.x, r.pad.y, r.pad.z, true, 'RACE / ' + r.name.toUpperCase(), r.near); for (const s of STOPS) hatchRing(scene, s.px, .15, s.pz, true, 'TRAIN / ' + s.name.replace(' station', '').toUpperCase(), '#c9f02e'); for (const s of OLD_STOPS) if (!s.under) hatchRing(scene, s.px, s.py || .15, s.pz, true, 'RUST LINE / ' + s.name.replace('The ', '').toUpperCase(), '#ff9a3a'); $('hatchAction').onclick = use; 
  { const open = [], along = (x, y, z, u, v, w, r) => { const n = Math.ceil(Math.hypot(u - x, v - y, w - z) / 6); for (let i = 0; i <= n; i++) open.push([lerp(x, u, i / n), lerp(y, v, i / n), lerp(z, w, i / n), r]); };
    skyline.forEach((p, i) => { const q = skyline[(i + 1) % skyline.length]; along(p.x, p.y, p.z, q.x, q.y, q.z, 11); });
    for (const { side, z } of BRIDGES) along(side * 330, 6, z, side * GATE, 16, z, 9);
    for (const s of STOPS) { const ew = Math.abs(s.pz - s.z) > Math.abs(s.px - s.x), k = ew ? Math.sign(s.pz - s.z) : Math.sign(s.px - s.x); for (const e of [-16, -8, 0, 8, 16]) open.push(ew ? [s.x + e, 17, s.z + k * 5, 7] : [s.x + k * 5, 17, s.z + e, 7]); open.push([s.px, 2, s.pz, 7]); }
    for (const s of OLD_STOPS) if (!s.under && !s.py) { for (const e of [-14, -7, 0, 7, 14]) open.push(Math.abs(s.z) > 299 ? [s.x + e, 8, s.z, 7] : [s.x, 8, s.z + e, 7]); open.push([s.px, 2, s.pz, 6]); }
    open.push(...roofPoints(), ...lootPoints(), ...nestPoints()); for (const [x, z] of shafts) open.push([x, 2, z, 4]); for (const p of PLACES) if (!p.down) open.push([p.p[0], p.p[1] + 2, p.p[2], 4]);
    noFall = open; dressing = furnishCity(scene, city, { open, home: [LOFT.x, LOFT.z] }); eras = createEras(scene, city, { clear: open, sinks: [float], prepare(root) { const at = rd.getRenderTarget(); rd.setRenderTarget(rt); const p = rd.compileAsync(root, cam, scene); rd.setRenderTarget(at); return p; } }); markEra(); }
  loot = createLoot(scene, city.world, pl, hero, store, { hint, snd, eras, open: () => sheet('loftS'), home: lootHome, near3: say3, helpButton: () => btn('jobs', true) || btn('drift', true), focus, police: () => heat, crew: { fame: () => trouble?.fame ?? 0, on: () => !!goons?.on || standings(store).open, done: (n, runs) => { goons.worked(n); return runs ? trouble.famed(runs) : ''; }, lost: () => { goons.owed(); return ` The Goons will want a word.${trouble.famed(-2)}`; } } });
  heat = createHeat(scene, pl, store, { halt() { mach.cancel(); moves.stop(); leap.long = 0; }, hint, snd, purse: () => loot.save.credits, pay: n => loot.pay(n), seize: (all, look) => shop.seize(all, look), near3: say3, focus, heist: loot.heist, special: sendSwat, puff: (p, r) => mach.puff(p, r), fair: () => trouble ? trouble.fair() : 1, go: s => { const h = PLACES[1]; go(h.p, h.y, h.n); hint(s, 7); } });
  $('police').checked = heat.on; $('police').onchange = e => { heat.on = e.target.checked; };
  mach = createMach(scene, city.world, pl, { hint, snd, soft: () => calm, xeno: () => xeno, wreck: () => wreck, near3: say3, era: eraNow, broke: () => { if (xeno.active) broken('front'); }, done: machDone, gear, fly: afloat, place: () => W, deep: () => below, off: () => setFly(true), cars: () => city.cars }); mach.films = $('films').checked;
  xeno = createXeno(scene, city.world, pl, { drained: n => crystal.drank(n), body: () => ({ pose, hero, mesh: heroMesh, first }), moved: from => slide.add(from.sub(pl.p)).clampLength(0, 9), lockShown: () => { $('lockOn').checked = xeno.aim.follow; }, era: () => eras.to, mach: () => mach.charge, rally: () => crowd.call(), crowdOf: () => crowd?.show ? crowd.power : null, hint, snd, pay: n => loot.pay(n), soft: () => calm, changed: fightLabels, near3: say3, focus, store, tower: { grab: (p, f) => !below && eraNow() !== null && wreck.grab(p, f, eraNow()), carry: (p, f, dt) => wreck.carry(p, f, dt * Math.max(0, 1 - ruin())), hurl: to => { broken('tower'); return wreck.hurl(to); }, get grip() { return wreck.grip; }, get aloft() { return wreck.aloft; } }, films: () => $('films').checked, power: { real: () => tick, warp: (l, c) => warpView(l, c), running: () => !!mach.on, halt: () => mach.cancel(), cars: () => city.cars, open: () => !below && !ride && eraNow() !== null, fill: n => { mach.charge = Math.min(1, mach.charge + n); }, shoot: (...q) => mach.shoot(...q), burst: (...q) => mach.burst(...q), pierce: (p, n) => wreck.pierce(p, n, 3.2, eraNow()), fell: (p, v) => { if (!wreck.fell(p, v, eraNow())) return false; broken('tower'); return true; }, puff: p => wreck.smoke(p, 2, 6, 5, 2.2) }, over: (how, kind) => kind === 'spar' || kind === 'assist' ? 0 : squad.holds(kind) ? squad.ended(how) : kind === 'glitch' ? (glitch.ended(how), eraNow() === 1 && how === 'down' && wastes.ended(how, kind)) : kind === 'pit' ? pit.ended(how) : kind === 'aid' || kind === 'catch' ? (trouble.ended(how, kind), eraNow() === 1 && how === 'down' && wastes.ended(how, kind)) : kind === 'call' && eraNow() !== 1 ? how === 'down' && hint('It loses interest once you stop moving.', 4) : kind === 'raid' ? raids.ended(how) : kind === 'horde' ? (poss.ended(how), eraNow() === 1 && how === 'down' && wastes.ended(how, kind)) : kind === 'cores' ? cores.ended(how) : kind === 'goons' ? goons.ended(how) : kind === 'house' ? house.ended(how) : kind === 'siege' ? (siege.ended(how), eraNow() === 1 && wastes.ended(how, kind)) : kind === 'rift' || kind === 'maw' ? (rifts.ended(how, kind), eraNow() === 1 && how === 'down' && wastes.ended(how, kind)) : kind === 'swat' ? heat.swatOver(how) : wastes.ended(how, kind), bang: (p, n, R = 1.3) => { broken('front', R < 2); if (!below) wreck.blast(p, n, R, eraNow() ?? 0) || wreck.smash(p, n, 0, 0); }, dent: (p, r) => { if (!below) wreck.crater(p, r, eraNow() ?? 0); } });
  poss = createPossession(scene, city.world, pl, store, { clubs: CLUBS, hint, snd, xeno, ready: ready4it, soft: () => calm, fame: n => trouble.famed(n), snap: snapCam }); $('possessed').checked = poss.on; $('possessed').onchange = e => { poss.on = e.target.checked; };
  wastes = createWastes(scene, city.world, pl, store, { hint, snd, xeno, pay: n => loot.pay(n), purse: () => loot.save.credits, near3: say3, ready: ready4it, collapse: s => { const h = PLACES.find(p => p.n === 'The Warren'); go(h.p, h.y, h.n); hint(s, 7); } }); $('fightLevel').value = xeno.level; $('fightLevel').onchange = e => { xeno.level = +e.target.value; }; $('hazards').checked = wastes.on; $('hazards').onchange = e => { wastes.on = e.target.checked; };
  raids = createInvasion(scene, city.world, pl, store, { hint, snd, xeno, focus, heat: () => heat, wreck: () => wreck, pay: n => loot.pay(n), near3: say3, ready: ready4it, soft: () => calm }); $('raids').checked = raids.on; $('raids').onchange = e => { raids.on = e.target.checked; };
  pit = createPit(store, pl, { wonDuel: () => loot.complete('duel'), hint, snd, xeno, pay: n => loot.pay(n), purse: () => loot.save.credits, fame: () => trouble?.fame ?? store.get('fame', 0), famed: n => trouble.famed(n), room: () => { const c = basement.pit; return { world: basement.world, scene: basement.scene, env: c.env, arena: c, at: v3(c.x, B1, c.z), shut: c.shut, cheer: c.cheer }; }, crew: { on: () => !!goons?.on, crossed: () => goons.owed('crossed') }, out: outOfPit, start: (g, n) => g === 'bet' ? sheet('betS') : enterPit(g, n), dance: cup => toggleBattle(cup) });
  const answers = () => [say3('', key('use'), pad.label(2)), say3('', key('prevStation'), pad.label(1))];
  bets = createBets(pl, { hint, snd, xeno, pit, pay: n => loot.pay(n), purse: () => loot.save.credits, room: () => { const c = basement.pit; return { world: basement.world, scene: basement.scene, at: v3(c.x, B1, c.z), shut: c.shut, cheer: c.cheer }; }, go: () => enterPit('bet'), sheet: () => sheet('betS'), keys: answers, store, soft: () => calm, sense: () => shop.level('sense'), picture: place => portrait('fighter', place), noticed: () => { if (!goons?.on) return false; goons.owed('cut'); return true; } });
  rivals = createRivals(pl, store, { hint, snd, xeno, pit, dance: (rival, floor) => { if (club === floor && !battle.active) toggleBattle(false, rival); }, ready: ready4it, keys: answers, famed: n => trouble.famed(n) }); $('rivals').checked = rivals.on; $('rivals').onchange = e => { rivals.on = e.target.checked; };
  glitch = createGlitch(scene, pl, store, { hint, snd, xeno, ready: ready4it, pay: n => loot.pay(n), keys: answers, soft: () => calm, eyes: ownEyes, travel: way => { timeLapse(way); return eras.to === way; } }); $('visits').checked = glitch.on; $('visits').onchange = e => { glitch.on = e.target.checked; };
  house = createHouse(cash, pl, store, { hint, snd, xeno, ready: ready4it, keys: answers, famed: n => trouble.famed(n), place: () => ({ world: basement.world, scene: basement.scene, inside: true }), on: () => goons.on });
  $('cashHouse').onclick = () => toggleHouse();
  drawCashRanks = rankBoard(store, loot, () => toggleHouse(true), hint, true, null, eraNow);
  drawRanks = rankBoard(store, loot, () => toggleGoons(true), hint, false, kingChallenge, eraNow);
  goons = createGoons(pl, store, { hasPack: () => gear.pack !== 'aura', era: eraNow, hint, snd, xeno, ready: ready4it, keys: answers, famed: n => trouble.famed(n), pay: n => loot.pay(n), purse: () => loot.save.credits, fame: () => trouble?.fame ?? 0, ring: { ok: () => pit.rank.fight <= 10 && !pit.deal, worth: () => Math.round(pit.calls(Math.max(1, pit.rank.fight - 1)) * 1.2), take: n => pit.deal = n, cut: () => { const n = Math.max(20, Math.round(bets.hot / 2)); bets.hot = 0; return n; } }, hire: { ok: () => !below && !loot.active && !heat.active, take: () => lootHome('shift') }, below: () => below ? { world: basement.world, scene: basement.scene, env: null, inside: true } : null }); $('goons').checked = goons.on; $('goons').onchange = e => { goons.on = e.target.checked; };
  ideas = createIdeas({ snd, near3: say3, keys: answers, hint, eyes: () => first, look: () => { setFirstPerson(true); canvas.focus(); }, view: () => say3('', key('view'), btn('view')), far: p => p.distanceTo(pl.p), list: () => {
    const gateIn = v3(-320, 1, 131), at = (x, y, z) => v3(x, y, z), close2 = (p, r, h = 9) => Math.hypot(p.x - pl.p.x, p.z - pl.p.z) < r && Math.abs(p.y - pl.p.y) < h, nearest = (l, f = q => q) => l.map(f).sort((a, b) => a.distanceToSquared(pl.p) - b.distanceToSquared(pl.p))[0];
    // Down there you first have to find a way up, and up here a way down. The hatches are the same ones, 24 metres apart.
    const up = () => ({ p: nearest(shafts, ([, , x, z]) => at(x, B1 + 1, z)), name: 'EXIT' }), hatches = () => ({ p: nearest(shafts, ([x, z]) => at(x, 1, z)), name: 'HATCH DOWN' });
    const street = (p, name) => () => below ? up() : { p, name }, alley = p => () => !below && inWarren(pl.p, -2) && pl.p.y < 180 && alleys.soon(W) ? { net: pl.fly ? alleys : alleys.foot, key: 'idea', live: true, now: true, name: 'THIS WAY', pick: () => (pl.fly ? alleys : alleys.foot).find(p()) } : null;
    const mouths = [at(-278, 1, 146), at(-358, 1, 194), at(-310, 1, 274), at(-230, 1, 226)], inside = (p, name) => () => below ? up() : inWarren(pl.p, -2) ? { p: p(), name } : { p: nearest(mouths), name: 'THE WARREN' }, stairs = () => nearest(warren.lower.mouths, q => at(q[0], q[1] + 1, q[2]));
    // Through the tunnels to the cage: into the one at x 42, along it, and in by the west door.
    const cage = at(PIT.gate[0] - 3.4, B1 + 1, PIT.z), tunnel = v => 42 + 84 * Math.round((v - 42) / 84), toPit = () => { if (!below) return hatches(); const { x, z } = pl.p, name = 'THE PIT'; if (Math.abs(z - PIT.z) < 5 && x > 36 && x < 100) return { p: cage, name }; if (Math.abs(x - 42) < 6) return { p: at(42, B1 + 1, PIT.z), name }; return { p: at(42, B1 + 1, Math.abs(x) < 36 && Math.abs(z) < 36 ? 0 : tunnel(z)), name }; };
    const pitAt = (t, s, start) => ({ t, s, name: 'the Pit', step: toPit, there: m => below && close2(cage, 4 + m), start });
    const clubs = [...venues()].sort(() => Math.random() - .5).slice(0, 3).map(c => ({ t: `A night at ${c.name}`, s: `${c === den ? 'Dark techno and jungle, deep in the Warren' : c.what ? c.what : `${TRACKS[resident(c.id)].genre}, ${TRACKS[resident(c.id)].bpm} BPM`}. See what the floor does to it.`, name: c.name, step: c.deep ? () => below ? { p: c.spawn, name: 'CA$H ONLY' } : inside(stairs, 'STAIRS DOWN')() : c === den ? inside(() => c.spawn, c.name) : street(c.spawn, c.name), net: c.deep ? alley(stairs) : c === den ? alley(() => c.spawn) : null, there: () => club === c || below === !!c.deep && close2(c.spawn, 7) }));
    const market = at(...PLACES.find(q => q.n === 'Lower Warren').p), r = pit.rank.fight, home = street(at(-34, 1.2, 40), 'HALO PLAZA'), ring = skyline[0].clone(), games = m => !below && close2(gateIn, 12 + m, 40);
    return [...clubs, { t: 'Down into the Underground', s: 'Food stalls and flats, eight floors under the Warren.', name: 'the lower Warren', step: () => below ? { p: market, name: 'MARKET' } : inside(stairs, 'STAIRS DOWN')(), net: alley(stairs), there: () => below && close2(market, 14, 6) },
      ...(pit.locked('duel') ? [] : [pitAt(r === 1 ? 'Defend your title in the Pit' : 'Climb the list in the Pit', r > 10 ? 'Nobody down there knows your name yet.' : r === 1 ? 'Somebody wants it back.' : `You are ${pit.nth(r)}. The one above you is waiting.`, () => enterPit('duel'))]), pitAt('Bet on a cage fight', 'Two fighters, one cage, and your credits on one of them.', () => sheet('betS')), ...(pit.locked('survival') ? [] : [pitAt('Survival in the Pit', 'Waves of the possessed. How long do you last?', () => enterPit('survival'))]),
      { t: 'A game of tag', s: 'Four flyers over Halo Plaza, one of them it.', name: 'Halo Plaza', step: home, there: m => !below && close2(at(-34, 1.2, 40), 14 + m, 60), start: () => toggleTag() },
      { t: 'Tag in the Warren', s: 'Four of you, and only the alleys.', name: 'the Warren', step: street(gateIn, 'THE WARREN'), there: games, start: () => startAlleys(false) }, { t: 'Manhunt in the Warren', s: 'They look for you. Run and hide.', name: 'the Warren', step: street(gateIn, 'THE WARREN'), there: games, start: () => startAlleys(true) },
      { t: 'Race the rings', s: 'Jetpacks, all over the city.', name: 'the start', step: street(ring, 'START'), there: m => !below && close2(ring, 14 + m, 40), start: () => toggleRace() },
      { t: 'Run the sewers', s: 'Through the tunnel at full speed.', name: 'the sewer runner', step: () => below ? { p: at(-9.5, B1 + 1.5, 24), name: 'SEWER RUN' } : hatches(), there: m => below && close2(at(-9.5, B1, 24), 4.6 + m), start: () => flash(() => { launch = true; }) }];
  } });
  bounty = createBounty(scene, pl, store, {
    canWarp: () => gear.warp === 3 && !fadeFn && !ride && !club && !sitting && !mach.on && !surfaceRun,
    intercept(dest, yaw) {
      moves.stop();
      streetDash.left = leap.long = dashing = 0;
      pl.p.copy(dest);
      pl.v.set(0, 0, 0);
      pl.ground = !pl.fly;
      pl.yaw = yaw;
      pl.pitch = 0;
      pl.face = yaw + Math.PI;
      snapCam();
    },
    caughtTarget: () => loot.complete('bounty'), goons: () => goons.on, crew: n => { if (onFoot()) goons.avenge(W, n); }, hint, snd, xeno, wreck: () => wreck, knock, pay: n => loot.pay(n), fame: n => trouble.famed(n), near3: say3, keys: { key, btn }, clubs: CLUBS, plots: () => city.plots, city: city.world, basement: () => basement, alleys, shafts, floorOf: () => B1, use: () => say3('', key('use'), pad.label(2)), no: () => say3('', key('prevStation'), pad.label(1)), police: () => heat.on, soft: () => calm, films: () => $('films').checked, focus, first: () => first, real: () => tick, cam, bounce: (q, yaw, then) => flash(() => { stand(); danceOn = false; pl.p.copy(q); pl.v.set(0, 0, 0); pl.yaw = yaw; pl.pitch = 0; pl.face = yaw + Math.PI; snapCam(); then(); }), inWarren, inMall: p => inMall(p) || Math.hypot(p.x - LOFT.x, p.z - LOFT.z) < 24 }); $('bounty').checked = bounty.on; $('bounty').onchange = e => { bounty.on = e.target.checked; };
  trouble = createTrouble(scene, pl, store, { hint, snd, xeno, pay: n => loot.pay(n), near3: say3, ready: ready4it, use: () => say3('', key('use'), pad.label(2)), no: () => say3('', key('prevStation'), pad.label(1)), police: () => heat.on, befriend: (name, n) => crowd.befriend(name, n) }); crowd = createCrew(scene, pl, store, { hint, snd, xeno, fame: () => trouble.fame, look: trouble.look, near3: say3, how: () => say3('', key('crew'), btn('crew') ? 'Press ' + btn('crew') : 'Hold ' + btn('rush')) }); siege = createSiege(scene, city.world, pl, store, { hint, snd, xeno, crew: crowd, ready: ready4it, near3: say3, fame: n => trouble.famed(n), soft: () => calm }); rifts = createRifts(scene, city.world, pl, store, { hint, snd, xeno, crew: crowd, ready: ready4it, near3: say3, fame: n => trouble.famed(n), look: trouble.look, soft: () => calm, jolt: (k, p) => wreck.jolt(k, p), view: p => p ? btn('view') || 'the view button' : key('view') }); cores = createCores(scene, pl, store, { focus, hint, snd, xeno, bounty, siege, city: city.world, wreck: () => wreck, near3: say3, keys: { key, btn }, use: () => say3('', key('use'), pad.label(2)), no: () => say3('', key('prevStation'), pad.label(1)), pay: n => loot.pay(n), fame: n => trouble.famed(n), soft: () => calm, cam, me: pose, hero, short: () => { mach.cancel(); if (pl.fly) setFly(false); }, knock, ready: ready4it, real: () => tick,
    // What the sky does to a core at q, 0 to 1, and which sky it is. you: it is on your back.
    air: (q, you) => { const i = wastes.on && eraNow() === 1 ? sunless() : -1, in2 = i < 0 || inMall(q) && q.y < 47 || inWarren(q) && q.y < 180 || you && (below || ride || club || swimming || loot.inside(q)); return { i, k: in2 ? 0 : wastes.air(city.world, q, i)?.k || 0 }; } }); $('trouble').checked = trouble.on; $('trouble').onchange = e => { trouble.on = e.target.checked; };
  wreck = createWreck(scene, city, { snd, soft: () => calm, open: noFall, crush: (p, r) => heat.crush(p, r), slam: (p, r, flying) => xeno.flatten(p, r, flying), shove: from => { if (xeno.active) xeno.hurt(22, from, 16); hint('Mind your head!', 2); } });
  { const at = rd.getRenderTarget(); rd.setRenderTarget(rt); rd.compileAsync(wreck.root, cam, scene).then(() => { const now = rd.getRenderTarget(); rd.setRenderTarget(rt); const p = rd.compileAsync(scene, cam); rd.setRenderTarget(now); return p; }).catch(() => { }); /* and the clubs and far districts: at mach speed they come up all at once */ rd.setRenderTarget(at); }
  storm = createStorm(scene, city.world, (late, loud) => { if (!inTunnels() && !below) snd.thunder(late, loud * (sunk ? .3 : club || ride ? .25 : 1)); });
  say('Getting everybody dressed'); await wait(); sew(); say('Opening the clubs'); await wait(); clubs = buildClubs(scene, city); city.buildLight(); city.finishGlow(); scene.add(rain, trail.m); matOut = heroMat(null, pose, ghost, eyes); heroMesh = new THREE.Mesh(figure(dressed()), matOut); sculptAll(); scene.add(heroShade); heroMesh.frustumCulled = false; hero.add(heroMesh); scene.add(hero);
  baseMap(); const enter = snds => { if (snds) startSound(); $('title').classList.add('gone'); setTimeout(() => $('title').hidden = true, 800); uFin.fade.value = 0; wakeUp(); setMode('play'); canvas.focus(); { const c = codeOf(location.search); if (c) { history.replaceState(null, '', location.pathname); room.join(c); } } ideas.show(); hint(say3('Your roof, with the loft behind you. Tap Fly to take off.', `Your roof, with the loft behind you. ${moveKeys()} to move, mouse to look, ${key('fly')} to fly, ${key('view')} for ${first ? 'third' : 'first'} person.`, `Your roof, with the loft behind you. Left stick to move, right stick to look, ${btn('fly')} to fly.`), 8); };
  step(.016); say('Switching on the lights'); await wait(); render(); say(''); $('enter').textContent = 'Enter the city'; $('enter').disabled = false; $('silent').hidden = false; $('enter').onclick = () => enter(true); $('silent').onclick = () => enter(false); warmUp();
  window.__city = { jam, get room() { return room; }, get squad() { return squad; }, get bets() { return bets; }, get gang() { return gang; }, get partyCar() { return partyCar; }, get rivals() { return rivals; }, get glitch() { return glitch; }, get house() { return house; }, get goons() { return goons; }, toggleGoons, toggleHouse, get cash() { return cash; }, get ideas() { return ideas; }, exhaust: trail, hero, free, eyes, sway, phase, close, after, route, theirs, shade, get look() { return myLook; }, get dressing() { return dressing; }, get bounty() { return bounty; }, toggleBounty, get cores() { return cores; }, toggleCores, turntable, pose, flame, hunt, alleys, startAlleys, G, life, get wreck() { return wreck; }, shop, gear, portrait, get raids() { return raids; }, get poss() { return poss; }, togglePossession, get siege() { return siege; }, toggleSiege, get rifts() { return rifts; }, toggleRifts, get crowd() { return crowd; }, get mach() { return mach; }, get pace() { return pace; }, get wastes() { return wastes; }, get storm() { return storm; }, get eras() { return eras; }, timeLapse, get city() { return city; }, get warren() { return warren; }, get den() { return den; }, get mall() { return mall; }, get visor() { return visor; }, get clutter() { return clutter; }, get runner() { return basement?.runner; }, get channel() { return channel; }, get club() { return club; }, get mix() { return mix; }, heard, skip, activeTrack, battle, toggleBattle, pl, cam, scene, rd, step, render, snd, go, setMode, setFly, size, CLUBS, get W() { return W; }, get below() { return below; }, get ride() { return ride; }, get lift() { return lift; }, get deck() { return deck; }, get timing() { return timing; }, moves, keys, get loot() { return loot; }, get xeno() { return xeno; }, get heat() { return heat; }, get pit() { return pit; }, get trouble() { return trouble; }, enterPit, guide, guidance, focus, useFocus, toggleFight, sheet, closeSheets, get roofs() { return roofs; }, startRoof, ROUTES, cross, ocean, get sunk() { return sunk; }, get swimming() { return swimming; }, uFin, flyer, tag, toggleTag, startTag, runs, RUNS, startRun, conga, toggleConga, warp, liftCall, readDecks, decks, get t() { return now2002; }, set t(v) { now2002 = v; }, sit, setTiming, streak, get pace() { return pace; }, get sitting() { return sitting; }, boardOld, berth, OLD_STOPS, get fade() { return uFin.fade.value; }, get basement() { return basement; }, use, board, getOff, setStation, set stop(v) { stop = v; }, set sky(i) { selectSky(i,false); applySky(1); }, set pic(i) { pic = i; scale = 1; size(); }, get first() { return first; }, set first(v) { setFirstPerson(v); }, enter, set yaw(v) { pl.yaw = v; camSnap = true; } };
  requestAnimationFrame(loop);
})().catch(e => { console.error(e); $('load').textContent = 'Something failed while building the city: ' + e.message; });
