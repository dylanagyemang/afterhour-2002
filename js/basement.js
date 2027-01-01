import { markQuad, markSheet } from './goonmark.js';
import * as THREE from 'three';
import { DECAL, paste, pieces, scraps } from './aerials.js';
import { World, P, scatter } from './city.js';
import { Beams, COMMON, G, GB, col, glows, v3, rng } from './core.js';
import { crowd } from './people.js';
import { station } from './platforms.js';
import { oldSign } from './oldline.js';
import { HINGE, runnerBody, runnerCanopy, runnerPad } from './runner.js';
import { SPAN, Trails, blurred, streak } from './trails.js';
import { OLD, oldDoor, oldTrails, oldCarriage, oldShell, oldSkin, placeOld } from './oldline.js';
import { DOORS, HALL } from './lower.js';
import { furnishPit } from './pithall.js';
import { PIPE, pipeIndoors } from './ocean.js';
import { METRO, PARTY, SPACING, drawn, metro, railLanes, shell } from './train.js';

export const B1 = -24;
// The Pit: a caged ring in what used to be a solid block, with doors to the west and the south.
export const PIT = { x: 84, z: -84, r: 15, gate: [84 - 15, -84] };
const Y = B1;
export const shafts = [[0,30,0,32],[0,-30,0,-32],[30,0,32,0],[-30,0,-32,0]];
for (const s of [-1,1]) for (const d of [-1,1])
  shafts.push([s*198,d*198,s*210,d*210]);

// Shared by walls, floor and mist. Tunnels run along x or z = 42 (mod 84), with a ceiling tube every 12 metres.
// Many tubes are dead or failing. Red beacons turn at every junction and SUMP lights up the middle.
const LIGHT = COMMON + `
uniform float time,beat,flash,soft; uniform vec3 rave,metro,old; // metro and old line: tail, nose, brightness
const vec2 PITAT=vec2(${PIT.x.toFixed(1)},${PIT.z.toFixed(1)});
float tube(vec2 id){
  float h=hash(id+.37);
  if(h<.46)return 0.;
  if(h<.66)return mix(step(.42,hash(vec2(floor(time*4.),h*91.)))*step(.3,vnoise(vec2(time*.45,h*37.)))*1.7,.8,soft);
  return .95+.9*h;
}
float beacon(vec2 id){return mix(pow(.5+.5*sin(time*4.2+hash(id)*6.28),5.),.3,soft);}
vec3 tubeTint(vec2 id){return mix(vec3(.42,.78,.62),vec3(.9,.72,.36),step(.7,hash(id+5.1)));}
vec3 row(vec2 q,float y,float side,vec3 n,vec2 ax){ // q: along the tunnel, offset from its centre
  float k=floor(q.x/12.);vec3 sum=vec3(0.);
  for(int i=-1;i<=1;i++){
    vec2 id=vec2(k+float(i),side);
    vec3 d=vec3((k+float(i))*12.+6.-q.x,8.2-y,-q.y);
    vec3 w=vec3(d.x*ax.x+d.z*ax.y,d.y,d.x*ax.y+d.z*ax.x);
    float r2=dot(d,d);
    sum+=tube(id)*tubeTint(id)*(.25+.75*max(dot(n,w)/sqrt(r2+.01),0.))/(1.+r2*.085);
  }
  return sum*(1.-smoothstep(6.,11.,abs(q.y)));
}
vec3 lightAt(vec3 p,vec3 n){ // p.y is height above the floor
  vec2 cell=floor(p.xz/84.),off=mod(p.xz,84.)-42.;
  vec3 c=row(vec2(p.x,off.y),p.y,cell.y*3.+100.,n,vec2(1.,0.))+row(vec2(p.z,off.x),p.y,cell.x*3.+200.,n,vec2(0.,1.));
  c+=vec3(1.7,.1,.03)*beacon(cell)/(1.+dot(off,off)*.022);
  if(metro.z>0.){ // carriage windows wash the walls as they pass, with a headlight ahead
    float dx=p.x-clamp(p.x,metro.x,metro.y),dz=max(abs(p.z-42.)-2.3,0.),ahead=p.x-metro.y;
    c+=vec3(1.,.9,.66)*(.8+.35*mix(sin((p.x-metro.y)*.795),0.,soft))*1.15/(1.+dx*dx*.1+dz*dz*.14+(p.y-5.)*(p.y-5.)*.03);
    c+=vec3(1.2,1.12,.9)*step(0.,ahead)*exp(-ahead*.032)*(1.-smoothstep(3.,9.,abs(p.z-42.)))*.8;
  }
  if(old.z>0.){ // the old line is dimmer, with a lamp out here and there
    float dx=p.x-clamp(p.x,old.x,old.y),dz=max(abs(p.z-127.6)-1.9,0.),ahead=p.x-old.y;
    c+=vec3(1.,.62,.26)*(.55+.45*mix(step(.35,hash(vec2(floor((p.x-old.y)/1.4),3.))),.6,soft))*.8/(1.+dx*dx*.12+dz*dz*.2+(p.y-1.9)*(p.y-1.9)*.05);
    c+=vec3(1.,.74,.42)*step(0.,ahead)*exp(-ahead*.045)*(1.-smoothstep(3.,8.,abs(p.z-127.6)))*.6;
  }
  c+=vec3(.62,.95,.12)*exp(-abs(298.-abs(p.x))*.13)*(1.-smoothstep(3.,12.,abs(p.z-42.)))*.75; // loop gates
  vec2 inPit=p.xz-PITAT;
  if(max(abs(inPit.x),abs(inPit.y))<36.){ // a rig of work lamps over the ring, lamps along the walls, and red ones over the bar
    vec2 q=inPit-clamp(inPit,-7.,7.);vec3 d=vec3(-q.x,7.7-p.y,-q.y);float r2=dot(d,d);
    c+=vec3(1.5,1.12,.66)*(.22+.78*max(dot(n,d/sqrt(r2+.01)),0.))/(1.+r2*.035);
    c+=vec3(.5,.07,.035)*exp(-length(vec2(35.-max(abs(inPit.x),abs(inPit.y)),p.y-6.))*.3);
    float out1=max(abs(inPit.x),abs(inPit.y));c+=vec3(.82,.5,.25)*smoothstep(15.,23.,out1)*(.22+.3*max(n.y,0.)+.5*exp(-abs(p.y-4.)*.35)*exp(-(35.-out1)*.22));
    vec2 bar=inPit-vec2(-29.5,clamp(inPit.y,21.,29.));c+=vec3(1.25,.72,.34)*exp(-dot(bar,bar)*.05)*(.35+.65*max(n.y,0.));
  }
  if(p.x<-190.&&p.z>110.){ // warm light spills out of the lower Warren's doorways
    float spill=0.;
    ${DOORS.map(d => `spill+=exp(-length(p.xz-vec2(${d.x.toFixed(1)},${d.z.toFixed(1)}))*.17);`).join('')}
    c+=vec3(1.,.62,.3)*min(spill,1.2)*(.8+.2*sin(p.y))*1.1;
  }
  float r=max(abs(p.x),abs(p.z));
  c+=(rave*(.55+.45*exp(-fract(beat)*4.))+vec3(1.4,1.5,1.7)*flash)*(1.-smoothstep(24.,58.,r))*(.55+.45*max(dot(n,normalize(vec3(-p.x,6.-p.y,-p.z)+.01)),0.));
  return c;
}
vec3 foggy(vec3 c,vec3 p,vec3 eye){
  float d=length(p-eye);
  float drift=.72+.56*vnoise(p.xz*.13+vec2(time*.22,-time*.13));
  float low=1.+1.1*exp(-max(p.y,0.)*.55);
  float f=1.-exp(-pow(d*.034*drift,1.25)*low);
  vec3 mid=mix(eye,p,.6);
  return mix(c,vec3(.042,.064,.06)+lightAt(mid,vec3(0.,1.,0.))*.27,f);
}
`;

function label(scene, text, x,y,z, width, color) {
  const canvas=document.createElement('canvas');
  canvas.width=512; canvas.height=96;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#031320'; ctx.fillRect(0,0,512,96);
  ctx.strokeStyle=ctx.fillStyle=color; ctx.lineWidth=5; ctx.strokeRect(3,3,506,90);
  ctx.font='bold 46px monospace'; ctx.textAlign='center';
  ctx.fillText(text,256,64,480);
  const sign=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(canvas)}));
  sign.position.set(x,y,z); sign.scale.set(width,width*96/512,1);
  scene.add(sign);
}

export function hatch(scene,x,y,z,down,text,cyan='#39ffef') {
  const disk=new THREE.Mesh(new THREE.CylinderGeometry(1.65,1.65,.05,36),new THREE.MeshBasicMaterial({color:'#081527'}));
  disk.position.set(x,y+.035,z);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(1.52,.085,8,48),new THREE.MeshBasicMaterial({color:cyan}));
  ring.rotation.x=Math.PI/2; ring.position.set(x,y+.1,z);
  scene.add(disk,ring);
  label(scene,text||(down?'B1 / UNDERGROUND':'EXIT / STREET'),x,y+3.2,z,4.5,cyan);
}

export function streetHatches(scene) {
  for(const [x,z] of shafts) hatch(scene,x,.15,z,true);
}

export function nearbyHatch(p,below) {
  return shafts.find(([x,z,u,v])=>Math.abs(p.y-(below?Y:.15))<2.5 &&
    Math.hypot(p.x-(below?u:x),p.z-(below?v:z))<3.6);
}

// Soft drifting patches that wrap around the camera, so a few hundred cover the whole level.
function fogBank(lit) {
  const n=170,r=rng(77),pos=new Float32Array(n*3),geo=new THREE.BufferGeometry();
  for(let i=0;i<n*3;i++) pos[i]=r();
  geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const m=new THREE.Points(geo,new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{...G,...lit,eye:{value:v3()},uH:glows.h},
    vertexShader:LIGHT+`uniform vec3 eye;uniform float uH;varying vec3 c;varying float a;
      void main(){
        vec3 w=position*vec3(64.,1.,64.)+vec3(time*.5,0.,time*.32);
        w.xz=mod(w.xz-eye.xz,64.)-32.+eye.xz;
        w.y=.3+position.y*position.y*6.5+.3*sin(time*.4+position.x*40.);
        c=vec3(.085,.12,.112)+lightAt(w,vec3(0.,1.,0.))*.42;
        vec4 v=viewMatrix*vec4(w+vec3(0.,${Y.toFixed(1)},0.),1.);
        float d=-v.z;
        a=smoothstep(2.,8.,d)*(1.-smoothstep(22.,31.,length(w.xz-eye.xz)))*(.35+.65*position.x)*.24;
        gl_Position=projectionMatrix*v;gl_PointSize=min((3.5+position.z*3.5)*uH/max(d,.1),uH*.9);
      }`,
    fragmentShader:`varying vec3 c;varying float a;
      void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c,a*pow(max(1.-r,0.),1.6));}`}));
  m.frustumCulled=false;m.renderOrder=4;
  return m;
}

// Spray paint between the pillars. One small canvas per tag, reused around the tunnels.
function graffiti(root) {
  const tags=[['SUMP','#ff3d8b'],['174 BPM','#b7ff3c'],['NO SIGNAL','#e8e4d8'],['AFTERHOUR','#37d6ff'],['STAY LOW','#ff8a2b'],['2002','#c98bff']],r=rng(311),o=new THREE.Object3D();
  tags.forEach(([text,color],k)=>{
    const c=document.createElement('canvas');c.width=512;c.height=192;
    const x=c.getContext('2d');x.translate(256,100);x.rotate((r()-.5)*.14);x.textAlign='center';x.textBaseline='middle';
    x.font='900 italic 96px "Dela Gothic One",Impact,sans-serif';x.lineJoin='round';
    x.shadowColor=color;x.shadowBlur=16;x.strokeStyle='#050707';x.lineWidth=16;x.strokeText(text,0,0,470);x.shadowBlur=5;x.fillStyle=color;x.fillText(text,0,0,470);
    x.fillRect(-150+r()*60,30,4,30+r()*28);x.fillRect(30+r()*110,30,5,25+r()*32); // paint runs
    x.globalCompositeOperation='destination-out';for(let i=0;i<900;i++) x.fillRect(r()*512-256,r()*192-100,1+r()*4,1+r()*3);
    const map=new THREE.CanvasTexture(c),mesh=new THREE.InstancedMesh(new THREE.PlaneGeometry(5.6,2.1),new THREE.MeshBasicMaterial({map,transparent:true,opacity:.34,depthWrite:false}),10);
    for(let i=0;i<10;i++){
      let bx,bz;do{bx=Math.floor(r()*7)-3;bz=Math.floor(r()*5)-2;}while(!bx&&!bz);
      const face=Math.floor(r()*4),along=(Math.floor(r()*5)-2)*12,out=37.14;
      o.rotation.y=face*Math.PI/2;
      o.position.set(bx*P+Math.sin(o.rotation.y)*out+Math.cos(o.rotation.y)*along,2.3+r()*.5,bz*P+Math.cos(o.rotation.y)*out-Math.sin(o.rotation.y)*along);
      o.scale.setScalar(bx===-3&&bz===2||bx*P===PIT.x&&bz*P===PIT.z?0:1); // those blocks have doorways now
      o.updateMatrix();mesh.setMatrixAt(i,o.matrix);
    }
    mesh.renderOrder=1;root.add(mesh);
  });
}

export function buildBasement(lower) {
  const scene=new THREE.Scene(), world=new World(), root=new THREE.Group(); world.indoors=true;
  scene.add(root); root.position.y=Y;
  scene.background=new THREE.Color('#0a1110');
  scene.fog=new THREE.FogExp2('#101a19',.026);
  const lit={time:{value:0},beat:{value:0},flash:{value:0},soft:{value:0},rave:{value:col('#ff2479')},metro:{value:v3()},old:{value:v3()}};
  // The lower Warren takes the south-west block and carries on beyond the outer walls there.
  const wing=(x,z)=>(x>HALL.x0&&x<HALL.x1&&z>HALL.z0&&z<HALL.z1)||(x<-300&&x>-366&&z>138&&z<282)||(z>216&&z<282&&x>-366&&x<-222);
  world.base=(x,z)=>wing(x,z)?lower.floor:Y;
  // Roof over everything else.
  const ROOF=[[-390,390,-305,HALL.z0],[HALL.x1,390,HALL.z0,305],[-301,HALL.x1,HALL.z1,217],[-301,HALL.x0,HALL.z0,HALL.z1]];
  for(const [a,b,c,d] of ROOF) world.box((a+b)/2,(c+d)/2,b-a,d-c,Y+9,Y+11);
  const layout=document.createElement('canvas');
  layout.width=layout.height=900;
  const map=layout.getContext('2d');
  map.fillStyle='#051023'; map.fillRect(0,0,900,900);
  map.translate(450,450); map.scale(900/820,900/820);
  map.fillStyle='#35788b'; map.fillRect(-299,-215,598,430);
  // kind: BODY for the walls, FIT for loose pieces with colours of their own, PAPER for what is stuck to the walls.
  // Openings in the cage, concrete or ceiling last for the knockout shot only.
  const breaches = [new THREE.Vector4(0,0,0,0), new THREE.Vector4(0,0,0,0)];
  const grime=(color,lamp,kind='BODY',map=null)=>new THREE.ShaderMaterial({
    defines:{[kind]:1}, side:kind==='BODY'?THREE.FrontSide:THREE.DoubleSide,
    uniforms:{...G,...lit,breaches:{value:breaches},tint:{value:new THREE.Color(color)},lamp:{value:lamp},map:{value:map}},
    vertexShader:`varying vec3 p,n,o,tone;varying vec2 vUv;
      #ifndef BODY
      attribute vec3 aCol;
      #endif
      #ifdef FIT
      attribute vec3 iCol;
      #endif
      #ifndef USE_INSTANCING
      #define instanceMatrix mat4(1.)
      #endif
      void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);p=w.xyz-vec3(0.,${Y.toFixed(1)},0.);n=normal;tone=vec3(1.);vUv=uv;
        #ifdef FIT
        n=mat3(instanceMatrix)*normal;tone=mix(aCol,aCol*iCol,uv.x);
        #elif defined(PAPER)
        tone=aCol;
        #endif
        o=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:LIGHT+`uniform vec4 breaches[2];uniform vec3 tint;uniform float lamp;uniform sampler2D map;uniform highp sampler2DArray uRelief;varying vec3 p,n,o,tone;varying vec2 vUv;
      void main(){
        if(breaches[0].w>0.){
          for(int i=0;i<2;i++){
            vec4 hole=breaches[i];
            if(hole.w>0. && distance(p,hole.xyz)<hole.w*(.86+.23*hash(floor(p.xz*3.)+floor(p.y*4.)))) discard;
          }
        }
        vec3 eye=cameraPosition-vec3(0.,${Y.toFixed(1)},0.),c;
        #ifndef BODY
        vec3 own=tone,N=normalize(gl_FrontFacing?n:-n);
        #ifdef PAPER
        vec4 pic=texture2D(map,vUv);if(pic.a<.5)discard;own*=pic.rgb;
        #endif
        vec2 at=vec2(p.x+p.z,p.y);
        own*=(.5+.6*vnoise(at*1.3))*(1.-.45*smoothstep(.5,.8,vnoise(vec2(at.x*5.,at.y*.4))));
        own=mix(own,vec3(.13,.055,.022),.7*smoothstep(.58,.75,vnoise(at*2.3+5.)*.6+vnoise(at*9.)*.4));
        c=own*(vec3(.17,.215,.205)+lightAt(p,N)*2.);
        gl_FragColor=vec4(foggy(c,p,eye),1.);return;
        #endif
        if(lamp>.5&&lamp<1.5){
          vec2 off=abs(mod(o.xz,84.)-42.);bool alongX=abs(off.y-3.)<.1;
          vec2 id=alongX?vec2(floor(o.x/12.),floor(o.z/84.)*3.+100.):vec2(floor(o.z/12.),floor(o.x/84.)*3.+200.);
          c=tubeTint(id)*(.03+.95*tube(id));
        }else if(lamp>1.5&&lamp<2.5)c=tint*(.08+.75*step(.55,hash(floor((o.xz+1.3)/3.))));
        else if(lamp>4.5){ // loop gate: the same drifting curtain as the bridges
          float line=.5+.5*sin(p.y*9.-time*5.),wave=vnoise(vec2(p.z*.5,p.y*.7-time*1.3));
          c=tint*(.42+.4*line*wave+.55*smoothstep(.5,.85,wave));
          gl_FragColor=vec4(mix(foggy(c,p,eye),c,.6),1.);return;
        }
        else if(lamp>3.5)c=tint*.9;
        else if(lamp>2.5)c=rave*(.35+1.1*exp(-fract(beat)*4.))+vec3(flash);
        else{
          vec2 uv=abs(n.y)>.5?p.xz:vec2(abs(n.x)>.5?p.z:p.x,p.y);
          float stain=vnoise(uv*.35)*.6+vnoise(uv*1.7)*.4;
          float drip=smoothstep(.52,.86,vnoise(vec2(uv.x*2.3,uv.y*.16+7.)))*step(abs(n.y),.5);
          float rust=smoothstep(.62,.8,vnoise(uv*vec2(.9,.4)+31.));
          float grain=hash(floor(uv*34.));
          vec2 course=vec2(uv.x/1.6+.5*floor(uv.y/.8),uv.y/.8);vec2 seam=abs(fract(course)-.5);
          float far=smoothstep(8.,34.,length(p-eye));
          float joint=smoothstep(.44,.49,max(seam.x,seam.y))*(1.-far)*step(abs(n.y),.5);
          vec3 base=mix(vec3(dot(tint,vec3(.33))),tint,.4)*vec3(1.5,1.42,1.25),N=n;float pit=.5;
          vec2 lean=vec2(0.);if(uDetail>0.&&far<1.){vec4 a=texture(uRelief,vec3(uv*.55,1.));lean=(a.xy-.50196)*1.5+smoothstep(vec2(.44),vec2(.49),seam)*sign(fract(course)-.5)*step(abs(n.y),.5)*.8;pit=grain=a.z;} // lumps, pits and the joints between blocks
          base*=(.45+.9*stain)*(.82+.36*grain*(1.-far))*(1.-.55*drip)*(1.-.5*joint);
          base=mix(base,vec3(.15,.062,.022)*(.5+stain),rust*.65);
          if(uDetail>0.){
            float side=step(abs(n.y),.5),near=1.-far;
            // Render has dropped off in sheets and left the brick, darker round the broken edge.
            float hold=vnoise(uv*.27+vec2(11.,43.))*.62+vnoise(uv*1.6)*.2+vnoise(uv*6.3)*.12+vnoise(uv*17.)*.06,gone=smoothstep(.61,.618,hold)*side,lip=smoothstep(.585,.61,hold)*(1.-gone)*side;
            vec2 bq=vec2(uv.x/.46+.5*floor(uv.y/.16),uv.y/.16),bf=abs(fract(bq)-.5);
            vec3 brick=mix(mix(vec3(.26,.15,.1),vec3(.19,.15,.12),hash(floor(bq)+3.))*(.6+.7*hash(floor(bq))),vec3(.2,.19,.16),near*.8*max(smoothstep(.39,.45,bf.y),smoothstep(.46,.485,bf.x)));
            base=mix(base,brick*(.5+.8*stain)*(1.-.5*drip),gone)*(1.+.35*lip)*1.3;
            lean=mix(lean,lean*.6+smoothstep(vec2(.44,.38),vec2(.49,.47),bf)*sign(fract(bq)-.5)*1.1,gone);
            N=normalize(n+(abs(n.y)>.5?vec3(lean.x,0.,lean.y):vec3(abs(n.z)*lean.x,lean.y,abs(n.x)*lean.x))*near);
            float lime=smoothstep(.66,.86,vnoise(vec2(uv.x*1.9+50.,uv.y*.11)))*smoothstep(.35,.6,vnoise(uv*vec2(3.,1.)+9.))*side; // white runs where water comes through
            base=mix(base,vec3(.2,.205,.18),lime*.55);
            float slime=smoothstep(3.4,0.,p.y)*smoothstep(.36,.66,vnoise(uv*.7+70.)*.7+vnoise(uv*4.1)*.3)+.6*smoothstep(.62,.8,vnoise(uv*.33+90.));
            base=mix(base,vec3(.026,.045,.016)*(.6+stain),clamp(slime,0.,1.)*.6);
            base*=1.-.45*smoothstep(4.5,9.,p.y)*(.5+.5*vnoise(uv*.6+3.)); // soot under the roof
            base*=1.-.6*near*(1.-smoothstep(0.,.007,abs(vnoise(uv*.6+20.+.5*vnoise(uv*4.)+.16*vnoise(uv*15.))-.5)))*smoothstep(.48,.58,vnoise(uv*.8+8.)); // cracks
          }
          base*=.45+.55*smoothstep(0.,1.8,p.y); // tide mark
          c=base*(vec3(.17,.215,.205)*(.7+.6*pit)+lightAt(p,N)*2.9);
          float wet=pow(max(0.,1.-abs(dot(normalize(eye-p),N))),3.)*(.3+.7*drip)*(.4+1.2*pit);
          c+=lightAt(p,vec3(0.,1.,0.))*wet*.09;
        }
        gl_FragColor=vec4(foggy(c,p,eye),1.);
      }`});
  const batches=new Map(), obj=new THREE.Object3D();
  function block(x,y,z,w,h,d,color){
    if(!batches.has(color)) batches.set(color,[]);
    obj.position.set(x,y+h/2,z); obj.scale.set(w,h,d); obj.updateMatrix();
    batches.get(color).push(obj.matrix.clone());
  }
  function wall(x,z,w,d){
    world.box(x,z,w,d,Y,Y+10);
    map.fillStyle='#071321';map.fillRect(x-w/2,z-d/2,w,d);
    block(x,0,z,w,9,d,'#132d42');
    for(const h of [.25,3.8,7.8]) block(x,h,z,w+.4,.25,d+.4,'#081728');
    block(x,.55,z,w+.1,.065,d+.1,'#1596ac');
    for(const s of [-1,1]){
      for(const height of [4.9,5.65]){
        block(x,height,z+s*d/2,w,.55,.96,'#0a1727');
        block(x,height+.38,z+s*d/2,w,.06,.98,'#38718a');
        block(x+s*w/2,height,z,.96,.55,d,'#0a1727');
        block(x+s*w/2,height+.38,z,.98,.06,d,'#38718a');
      }
    }
    for(const s of [-1,1]) for(let i=-30;i<=30;i+=12) {
      if(Math.abs(i)<w/2) block(x+i,0,z+s*d/2,.38,9,.6,'#081322');
      if(Math.abs(i)<d/2) block(x+s*w/2,0,z+i,.6,9,.38,'#081322');
    }
  }
  for(let i=-4;i<=4;i++) for(let j=-3;j<=3;j++){
    if((i||j)&&!(i<-2&&j>1)&&!(i*P===PIT.x&&j*P===PIT.z)) wall(i*P,j*P,74,74);
  }
  for(const s of [-1,1]){
    if(s>0){wall(300,0,2,430);continue;}
    // The north wall, with a round opening for the old outfall.
    for(const [a,b] of [[-299,PIPE.x-4.4],[PIPE.x+4.4,299]]) wall((a+b)/2,-216,b-a,2);
    block(PIPE.x,7.9,-216,8.8,1.1,2,'#132d42');world.box(PIPE.x,-216,8.8,2,Y+7.6,Y+10);
  }
  for(const s of [-1,1]) for(const d of [-1,1]) wall(27*s,27*d,20,20);
  { // the hall of the Pit: outer walls, a cage round the ring and steps for the crowd on three sides
    const {x,z,r}=PIT,lean='#3c4448',rail='#c9862e',board='#3a2a1c';
    wall(x+36,z,2,74);wall(x,z-36,70,2);
    for(const s of [-1,1]){wall(x-36,z+s*20.5,2,33);wall(x+s*19.5,z+36,31,2);}
    for(const [a,b,w,d] of [[x-36,z,2,8],[x,z+36,8,2]]){block(a,6,b,w,3,d,'#132d42');world.box(a,b,w,d,Y+6,Y+9);}
    for(const s of [-1,1]){block(x-36,0,z+s*3.95,2.6,6.1,.24,'#ff5a2c');block(x+s*3.95,0,z+36,.24,6.1,2.6,'#ff5a2c');}
    const side=(ew,s,a,b)=>{ // one straight length of cage
      const m=(a+b)/2,l=b-a;if(ew)world.box(x+s*(r+.75),z+m,1.5,l,Y,Y+9);else world.box(x+m,z+s*(r+.75),l,1.5,Y,Y+9);
      const put=(u,y,w,h,t,c)=>ew?block(x+s*(r+.1),y,z+u,t,h,w,c):block(x+u,y,z+s*(r+.1),w,h,t,c);
      put(m,0,l,1.05,.22,board);put(m,1.05,l,.09,.3,rail);put(m,2.35,l,.06,.08,lean);put(m,3.7,l,.12,.14,lean);
      for(let u=a;u<=b+.01;u+=1) put(u,1.1,.05,2.6,.05,lean);
    };
    side(true,1,-r,r);side(false,-1,-r,r);side(false,1,-r,r);side(true,-1,-r,-2);side(true,-1,2,r);
    for(const a of [-1,1])for(const b of [-1,1]){block(x+a*(r+.1),0,z+b*(r+.1),.5,4.3,.5,lean);block(x+a*(r+.1),4.3,z+b*(r+.1),.36,.3,.36,'#ff5a2c');}
    for(const s of [-1,1]){block(x-r-.1,0,z+s*2,.4,4.3,.4,rail);}
    for(let k=0;k<2;k++){const o=r+5+k*3.4,h=.85*(k+1); // the steps
      for(const s of [-1,1]){block(x+2,0,z+s*o,2*r+4,h,3.4,'#2b2723');world.box(x+2,z+s*o,2*r+4,3.4,Y,Y+h);block(x+2,h,z+s*(o-1.6),2*r+4,.05,.2,rail);}
      block(x+o,0,z,3.4,h,2*r,'#2b2723');world.box(x+o,z,3.4,2*r,Y,Y+h);block(x+o-1.6,h,z,.2,.05,2*r,rail);}
    for(const u of [-7,0,7]){block(x+u,7.95,z,.7,.2,16,'#ffe2b0');block(x+u,8.15,z,1.1,.3,16.6,'#1a1d20');} // the lamps
    for(const s of [-1,1])for(let k=-2;k<=2;k++)block(x+34.8,0,z+k*12+s*2.4,.5,8.6,.6,'#1a1512');
  }
  // Walls with doorways, 6 metres high.
  function gated(fixed,from,to,thick,ew){
    const gaps=DOORS.filter(d=>!!d.ew===ew&&(ew?d.x:d.z)===fixed).map(d=>[ew?d.z:d.x,d.w/2]).sort((a,b)=>a[0]-b[0]),at=fixed+(thick===1?(fixed===HALL.x0||fixed===HALL.z0?.5:-.5):0);let a=from;
    const part=(p,q)=>{if(q-p>.1) ew?wall(at,(p+q)/2,thick,q-p):wall((p+q)/2,at,q-p,thick);};
    for(const [m,w] of gaps){
      part(a,m-w);a=m+w;const box=ew?[at,m,thick,2*w]:[m,at,2*w,thick];
      block(box[0],6.15,box[1],box[2],2.9,box[3],'#132d42');world.box(...box,Y+6.15,Y+9);
      for(const e of [-1,1]) ew?block(at,0,m+e*(w-.12),thick+.5,6.2,.24,'#d98a3a'):block(m+e*(w-.12),0,at,.24,6.2,thick+.5,'#d98a3a');
    }
    part(a,to);
  }
  gated(-300,-215,215,2,true);gated(216,-299,299,2,false);
  gated(HALL.x0,HALL.z0,HALL.z1,1,true);gated(HALL.x1,HALL.z0,HALL.z1,1,true);gated(HALL.z1,HALL.x0+1,HALL.x1-1,1,false);gated(HALL.z0,HALL.x0+1,HALL.x1-1,1,false);
  // The brightest routes connect the four approaches to the dance floor.
  for(let x=-294;x<=294;x+=P) for(let z=-210;z<=210;z+=P){
    block(x,8.7,z,4,.1,4,'#29687e');
    for(let k=0;k<84;k+=12) for(const s of [-1,1]){
      if(x<294) {
        block(x+k,8.46,z+3*s,8,.09,.16,'#49cdda');
        block(x+k,7.95,z,.48,.45,10,'#112135');
        if(k) block(x+k,2.1,z+4.55*s,.2,1.4,.14,'#ff8144');
      }
      if(z<210) {
        block(x+3*s,8.48,z+k,.16,.09,8,'#49cdda');
        block(x,7.96,z+k,10,.45,.48,'#112135');
        if(k) block(x+4.55*s,2.1,z+k,.14,1.4,.2,'#ff8144');
      }
    }
  }
  const pink='#ff2479';
  for(const s of [-1,1]) for(const d of [-1,1]){
    block(s*5,0,d*28,.14,.04,28,pink);
    block(d*28,0,s*5,28,.04,.14,pink);
    block(s*5,8.4,d*28,.2,.1,28,pink);
    block(d*28,8.4,s*5,28,.1,.2,pink);
  }
  for(const [a,b,c,d] of ROOF){const x0=Math.max(a,-305),x1=Math.min(b,305),z0=Math.max(c,-220),z1=Math.min(d,220);block((x0+x1)/2,9,(z0+z1)/2,x1-x0,.2,z1-z0,'#050915');}
  block(0,0,-12,12,1,3,'#17152e');
  world.box(0,-12,12,3,Y,Y+1);
  block(0,.7,-10.47,12,.13,.1,pink);
  for(const s of [-1,1]){
    block(s*7.5,0,-12,2.4,5,2,'#050913');
    world.box(s*7.5,-12,2.4,2,Y,Y+5);
    for(let i=0;i<5;i++) block(s*7.5,.4+i,-10.95,2,.07,.1,'#bb237d');
  }
  // Rubble and litter gathers along the foot of the walls.
  const junk=rng(905), walk=(a,b)=>Math.max(Math.abs(a),Math.abs(b))>48;
  for(let i=0;i<520;i++){
    const along=(junk()-.5)*(i%2?590:425), lane=(Math.floor(junk()*(i%2?6:8))-(i%2?2.5:3.5))*P, side=(junk()<.5?-1:1)*(3.7+junk()*1.1);
    const [x,z]=i%2?[along,lane+side]:[lane+side,along], s=.08+junk()**3*.5;
    if(walk(x,z) && Math.abs(x)<297 && Math.abs(z)<213) block(x,0,z,s*(1+junk()*2),s*.7,s*(1+junk()),junk()<.25?'#3b2417':'#1c2020');
  }
  // Metro: hanging rail, a loop gate at each end of the tunnel and a platform on the far side.
  block(0,7.62,METRO.z,596,.34,.7,'#2a3338');
  for(const s of [-1,1]){
    block(s*298.4,.05,METRO.z,.3,7.4,7.8,'#c9f02e');
    for(const k of [-1,1]) block(s*298.2,0,METRO.z+k*4.2,.9,8,.6,'#10181c');
    block(s*298.2,7.45,METRO.z,.9,.6,9,'#10181c');
    label(root,s>0?'LOOP / WEST END':'LOOP / EAST END',s*292,6.9,METRO.z+2.6,3.6,'#c9f02e');
  }
  block(METRO.stop,3.05,45.9,46,.35,2.1,'#3a4448');block(METRO.stop,3.4,44.95,46,.06,.16,'#ffd23a');
  world.box(METRO.stop,45.9,46,2.1,Y+3.05,Y+3.4);
  for(let i=-2;i<=2;i++) block(METRO.stop+i*10.5,0,46.4,.4,3.1,.4,'#2a3338');
  const stations=[station(root,world,{kit:{len:46,v0:2.85,v1:4.5,roof:4.1,wall:3.6,gates:true,seed:3},x:METRO.stop,y:3.4,z:METRO.z,turn:0,inside:true,lamp:'#d8f0ff',jp:'地下一階',en:'B1 / Sump',code:'M1',colour:'#1f8f86',before:'West End',after:'East End',stay:10,every:84,wait:t=>metro(t).due},Y),
    station(root,world,{kit:{len:34,v0:2.6,v1:6.25,roof:5,wall:3.6,old:true,floor:false,step:true,doors:[oldDoor(3)],seed:14},x:0,y:0,z:OLD.lane,turn:Math.PI,inside:true,...oldSign(3)},Y)];
  // Rust Line: rails along the south tunnel, coming in through a hole at one end and leaving through the other.
  for(const k of [-1,1]) block(0,.1,OLD.lane+k*.72,598,.14,.13,'#6b5a4c');
  for(let x=-297;x<=297;x+=1.5) block(x,0,OLD.lane,.42,.11,3.3+.4*junk(),'#2b2119');
  for(const s of [-1,1]){
    block(s*298.9,0,OLD.lane,.3,5.1,4.9,'#000000');
    for(const k of [-1,1]) block(s*298.6,0,OLD.lane+k*2.6,1.2,5.6,.5,'#3a2a20');
    block(s*298.6,5.1,OLD.lane,1.2,.6,5.7,'#3a2a20');
    for(const k of [-1,1]) block(s*324,0,OLD.lane+k*2.6,46,5.2,.4,'#2a241e'); // the bores beyond
    block(s*324,5,OLD.lane,46,.4,5.6,'#1c1814');block(s*324,-.1,OLD.lane,46,.1,5.6,'#1c1814');
    for(let x=0;x<44;x+=11) block(s*(306+x),4.86,OLD.lane,1.2,.1,.2,'#d98a3a');
  }
  block(0,.01,125.1,30,.03,.16,'#d98a3a');
  label(root,'RUST LINE',0,6.2,125,5,'#ff9a3a');
  const LAMPS={'#ffe2b0':4,'#ff5a2c':4,'#49cdda':1,'#ff8144':2,'#bb237d':3,'#ffd23a':4,'#d98a3a':4,'#c9f02e':5,[pink]:3}; // tubes, wall markers, rave lights, loop gates
  const cube=new THREE.BoxGeometry();
  for(const [color,matrices] of batches){
    const mesh=new THREE.InstancedMesh(cube,grime(color,LAMPS[color]||0),matrices.length);
    matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));
    root.add(mesh);
  }
  // What people have dumped or bolted up down here: dead dishes and aerials, meters, cable, weeds, bags and paper.
  { const r=rng(5150),any=a=>a[r()*a.length|0],kit=pieces(),lists={dish:[],yagi:[],meters:[],loom:[],weeds:[],bags:[],heap:[],dangle:[]},stuck=new GB();
    const door=(x,z)=>Math.abs(x-PIT.x+37)<3&&Math.abs(z-PIT.z)<7||Math.abs(z-PIT.z-37)<3&&Math.abs(x-PIT.x)<7,free=(x,z)=>!door(x,z)&&Math.max(Math.abs(x),Math.abs(z))>44&&!(Math.abs(x-METRO.stop)<26&&Math.abs(z-45.5)<4)&&!(Math.abs(x)<21&&z>116&&z<132)&&Math.abs(x)<296&&Math.abs(z)<213&&!(z<-205&&Math.abs(x-PIPE.x)<9);
    for(let i=-4;i<=4;i++) for(let j=-3;j<=3;j++) if((i||j)&&!(i<-2&&j>1)) for(let f=0;f<4;f++) for(let s=-30;s<=30;s+=6){
      if(s%12===0&&s%24&&r()<.3) continue; const a=f*Math.PI/2,sx=Math.round(Math.sin(a)),sz=Math.round(Math.cos(a));
      if(s%12) { // on the pillars
        if(r()<.12){const x=i*P+sx*37.62+sz*s,z=j*P+sz*37.62-sx*s;if(free(x,z))lists[r()<.7?'dish':'yagi'].push([x,2.7+r()*.9,z,a,.8+r()*.5,any(['#a9a698','#8a8574','#79837f'])]);}
        continue;
      }
      const on=(o,y,e=0)=>[i*P+sx*(37+o)+sz*(s+e),y,j*P+sz*(37+o)-sx*(s+e),a],[x,,z]=on(0,0); if(!free(x,z)) continue;
      const q=r(),e=(r()-.5)*5;
      if(q<.2) lists.meters.push([...on(.02,.1,e),1.15,any(['#8f958c','#a39a82','#76827e'])]);
      else if(q<.34) lists.dish.push([...on(.02,2.9+r()*.8,e),1+r()*.7,any(['#a9a698','#8a8574','#79837f'])]);
      if(r()<.45) lists.loom.push([...on(.03,3.35+r()*.3,(r()-.5)*4),1.5,'#6b7470']);
      if(r()<.3) lists.weeds.push([...on(.02,r()<.6?.05:3.9,(r()-.5)*8),1+r()]);
      if(r()<.24) lists[r()<.55?'bags':'heap'].push([...on(.1,0,(r()-.5)*7),.85+r()*.25,any(['#8a8f86','#5d5448','#3c4042'])]);
      const paper=(kind,w,h,y,o)=>{const [X,Y2,Z,A]=on(o,y,(r()-.5)*7),v=.7+r()*.5;paste(stuck,X,Y2,Z,A,w,h,any(DECAL[kind]),[v,v,v]);};
      if(r()<.4) paper('leak',2+r()*2.4,3.4,2.95,.17); if(r()<.28) paper('poster',1.3,1.3,1.75,.19); if(r()<.25) paper('bills',1.6,1.6,1.6,.18); if(r()<.2) paper('tag',2.8,2.2,2.2,.2); if(r()<.1) paper('plate',.8,.8,2.2,.21);
    }
    for(let n=0;n<230;n++){ // loose cable under the roof, clear of the metro
      const along=(r()-.5)*590,lane=((r()*7|0)-3.5)*P,off=(r()<.5?-1:1)*(3.4+r()*1.1),ew=n%2,[x,z]=ew?[along,(((r()*5|0)-2.5)*P)+off]:[lane+off,along*.7];
      if(!free(x,z)||Math.abs(z-METRO.z)<3.3||Math.abs(z-OLD.lane)<2.6||(x<-215&&z>125)) continue; lists.dangle.push([x,8.98,z,ew?0:Math.PI/2,.8+r()*.7]);
    }
    { // and the Goons: their mark on the blocks between the tunnels, thickest near the Warren and the Pit
      const m=new GB(),q=rng(1314); for(let i=-4;i<=4;i++) for(let j=-3;j<=3;j++) if((i||j)&&!(i<-2&&j>1)) for(let f=0;f<4;f++) for(const s of [-12,0,12]){ /* between the posts */ const a=f*Math.PI/2,sx=Math.round(Math.sin(a)),sz=Math.round(Math.cos(a)),x=i*P+sx*37+sz*s,z=j*P+sz*37-sx*s,near=i<0&&j>0||Math.hypot(x-PIT.x,z-PIT.z)<90; if(q()>(near?.44:.17)||!free(x,z)) continue; const k=['logo','tag','poster','logo','masks'][q()*5|0],w={logo:3,tag:3.9,poster:1.5,masks:3.2}[k],h={logo:3,tag:1.61,poster:2,masks:1.6}[k]; markQuad(m,x+sx*.215,1.95+q()*.2,z+sz*.215,a,w,h,k,.8+q()*.3); }
      root.add(m.mesh(grime('#ffffff',0,'PAPER',markSheet()))); }
    const loose=grime('#ffffff',0,'FIT'); for(const n in lists) if(lists[n].length) for(const m of scatter(kit[n].geo(),loose,lists[n],84)){m.computeBoundingSphere();root.add(m);}
    const pasted=stuck.mesh(grime('#ffffff',0,'PAPER',scraps())); root.add(pasted);
  }
  pipeIndoors(scene,world); map.fillStyle='#35788b'; map.fillRect(PIPE.x-4,PIPE.lock,8,PIPE.inner-PIPE.lock+2); map.fillStyle='#5ff2ff'; map.fillRect(PIPE.x-5,PIPE.lock-3,10,5);
  const beat=lit.beat, clock=lit.time;
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(610,440).rotateX(-Math.PI/2),
    new THREE.ShaderMaterial({
      uniforms:{...G,...lit},
      vertexShader:`varying vec2 p;
        void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:LIGHT+`varying vec2 p;
        void main(){
          if(p.x>-289.&&p.x<-215.&&p.y>131.&&p.y<205.)discard; // the lower Warren has its own floor
          vec3 at=vec3(p.x,0.,p.y),eye=cameraPosition-vec3(0.,${Y.toFixed(1)},0.),view=normalize(eye-at);
          vec2 road=abs(mod(p,84.)-42.);
          float channel=min(road.x,road.y),d=length(eye-at),far=smoothstep(8.,40.,d);
          float stain=vnoise(p*.3)*.6+vnoise(p*1.9)*.4,grain=hash(floor(p*30.));
          float wave=sin(p.x*7.+time*2.)*sin(p.y*8.-time*3.);
          vec3 lamps=lightAt(at,vec3(0.,1.,0.));
          vec3 base=vec3(.105,.1,.085)*(.4+stain)*(.8+.4*grain*(1.-far));
          vec3 c=base*(vec3(.13,.17,.165)+lamps*2.2);
          // Murky water down the middle and puddles either side pick up whatever light is working.
          float gutter=1.-smoothstep(1.55,1.75,channel+.1*wave),water=max(gutter,smoothstep(.56,.7,vnoise(p*.42+9.)));
          float ripple=.75+.25*sin(p.x*15.+wave+time*2.)*cos(p.y*17.+wave-time*3.)*(1.-far);
          float shine=.1+.9*pow(1.-max(view.y,0.),3.);
          c=mix(c,vec3(.008,.017,.013)+lamps*shine*ripple*.85,water*.85);
          if(uDetail>0.){ // silt, oil, cracks and bits of paper trodden into the dirt
            float dry=1.-water,silt=smoothstep(.45,.75,vnoise(p*.55+60.)*.65+vnoise(p*4.3)*.35),crack=(1.-smoothstep(0.,.007,abs(vnoise(p*.65+33.+.5*vnoise(p*4.)+.16*vnoise(p*15.))-.5)))*(1.-far)*smoothstep(.48,.58,vnoise(p*.8));
            c*=1.-dry*(.4*silt+.45*crack);c+=dry*vec3(.05,.04,.022)*smoothstep(3.4,5.,channel)*vnoise(p*2.3+5.)*(.15+lamps);
            float bit=step(.972,hash(floor(p*3.1)))*step(max(abs(fract(p.x*3.1)-.5),abs(fract(p.y*3.1)-.5)),.16+.2*hash(floor(p*3.1)+4.));
            c+=dry*bit*(1.-far)*vec3(.1,.095,.075)*(.13+lamps*1.6);
          }
          vec2 ring=abs(p-PITAT);float inRing=max(ring.x,ring.y);
          if(inRing<35.){ // boards on the ring, bare concrete round it
            float in15=1.-step(15.,inRing);vec2 b=vec2(p.x/.34,p.y/3.1+floor(p.x/.34)*.37);
            float gap=smoothstep(.42,.49,abs(fract(b.x)-.5))+.7*smoothstep(.485,.497,abs(fract(b.y)-.5)),wear=vnoise(p*.8)*.6+vnoise(p*5.)*.4;
            vec3 wood=vec3(.19,.115,.062)*(.6+.6*hash(floor(b)))*(.6+.7*wear)*(1.-.6*gap*(1.-far));
            float mark=max(1.-smoothstep(.07,.12,abs(length(p-PITAT)-6.)),1.-smoothstep(.07,.12,abs(inRing-13.6)))*smoothstep(.3,.5,wear);
            wood=mix(wood,vec3(.5,.14,.06),mark*.7);wood*=1.-.55*smoothstep(.62,.75,vnoise(p*.55+40.)); // old stains
            c=mix(vec3(.12,.115,.105)*(.5+wear)*(.8+.4*grain*(1.-far)),wood,in15)*(vec3(.1,.11,.11)+lamps*1.9);
          }
          float scum=(inRing<35.?0.:1.)*smoothstep(.1,.0,abs(channel-1.72+.1*wave))*(.4+.6*stain);
          c+=vec3(.07,.08,.035)*scum*(.3+lamps);
          float guide=exp(-abs(min(abs(p.x),abs(p.y))-5.+wave*.23)*1.5);
          c+=rave*.4*guide*(1.-smoothstep(40.,46.,max(abs(p.x),abs(p.y))));
          if(max(abs(p.x),abs(p.y))<17.){
            float sweep=.5+.5*sin(length(p)*1.5-beat*1.57);
            float tile=min(abs(fract(p.x*.5)-.5),abs(fract(p.y*.5)-.5));
            c=vec3(.02,.008,.03)+rave*sweep*(.1+.7*exp(-tile*55.))+vec3(.35)*flash;
          }
          gl_FragColor=vec4(foggy(c,at,eye),1.);
        }`
    }));
  root.add(floor);
  label(root,'SUMP / B1',0,5.6,-12,10,pink);
  label(root,'THE PIT',PIT.x-37.2,6.9,PIT.z,5,'#ff7a3c');label(root,'THE PIT',PIT.x,6.9,PIT.z+37.2,5,'#ff7a3c');
  hatch(root,PIT.gate[0]-3.4,0,PIT.gate[1],false,'THE PIT / FIGHTS','#ff7a3c');
  map.fillStyle='#ff7a3c';map.fillRect(PIT.x-15,PIT.z-15,30,30);map.fillStyle='#35788b';map.fillRect(PIT.x-38,PIT.z-4,3,8);map.fillRect(PIT.x-4,PIT.z+35,8,3);
  map.fillStyle=pink;map.fillRect(-17,-17,34,34);
  for(const [,,x,z] of shafts){
    hatch(root,x,0,z,false);
    map.fillStyle='#5ffff4';map.beginPath();map.arc(x,z,6,0,Math.PI*2);map.fill();
  }
  hatch(root,METRO.px,0,METRO.pz,false,'METRO / B1','#c9f02e');
  hatch(root,0,0,122.6,false,'RUST LINE / B1','#ff9a3a');
  lower.fit(world,map);
  map.fillStyle='#ff9a3a';map.fillRect(-299,OLD.lane-1.5,598,3);map.fillRect(-7,117,14,14);
  map.fillStyle='#c9f02e';map.fillRect(-299,METRO.z-1.5,598,3);map.fillRect(METRO.px-7,METRO.pz-7,14,14);
  for(const s of [-1,1]) map.fillRect(s*296-4,METRO.z-9,8,18);
  const cars=new THREE.InstancedMesh(shell(false,true).geo(),new THREE.ShaderMaterial({
    uniforms:{...G,...lit},
    vertexShader:`attribute vec3 aCol;attribute float aGlow;varying vec3 p,n,k;varying float g;
      void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);p=w.xyz-vec3(0.,${Y.toFixed(1)},0.);n=normalize(mat3(instanceMatrix)*normal);k=aCol;g=aGlow;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:LIGHT+`varying vec3 p,n,k;varying float g;
      void main(){
        vec3 eye=cameraPosition-vec3(0.,${Y.toFixed(1)},0.);
        float dirt=.55+.45*vnoise(vec2(p.x*.9,p.y*2.3));
        vec3 c=g>.6?k*1.25:k*dirt*(vec3(.1,.13,.13)+lightAt(p,n)*.34)+k*g*.8;
        gl_FragColor=vec4(foggy(c,p,eye),1.);
      }`}),METRO.cars);
  cars.frustumCulled=false;root.add(cars);
  const oldCars=new THREE.InstancedMesh(oldShell().geo(),new THREE.ShaderMaterial({
    uniforms:{...G,...lit,map:{value:oldSkin()}},
    vertexShader:cars.material.vertexShader.replace('varying float g;','varying float g;varying vec2 q;').replace('g=aGlow;','g=aGlow;q=uv;'),
    fragmentShader:LIGHT+`uniform sampler2D map;varying vec3 p,n,k;varying float g;varying vec2 q;
      void main(){
        vec3 eye=cameraPosition-vec3(0.,${Y.toFixed(1)},0.),base=k*texture2D(map,q).rgb;
        vec3 c=base*(vec3(.09,.1,.09)+lightAt(p,n)*.4)+base*g;
        gl_FragColor=vec4(foggy(c,p,eye),1.);
      }`}),OLD.cars);
  oldCars.frustumCulled=false;root.add(oldCars);
  // The same paint for a single carriage, for the ones that partycar.js and oldcar.js draw down here.
  const skins=[cars,oldCars].map(m=>{const c=m.material.clone();c.uniforms=m.material.uniforms;c.vertexShader=c.vertexShader.replace('modelMatrix*instanceMatrix','modelMatrix').replace('mat3(instanceMatrix)','mat3(modelMatrix)');return c;});
  // The sewer runner, parked beside the south entrance with its nose towards the tunnel.
  const RUN={x:-9.5,z:24,a:.5}, craft=new THREE.Group(), glow={value:1};
  const paint=(alpha=1)=>new THREE.ShaderMaterial({
    side:THREE.DoubleSide,transparent:alpha<1,depthWrite:alpha===1,uniforms:{...G,...lit,glow,alpha:{value:alpha}},
    vertexShader:`attribute vec3 aCol;attribute float aGlow;varying vec3 p,n,k;varying float g;
      void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xyz-vec3(0.,${Y.toFixed(1)},0.);n=normalize(mat3(modelMatrix)*normal);k=aCol;g=aGlow;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:LIGHT+`uniform float glow,alpha;varying vec3 p,n,k;varying float g;
      void main(){
        vec3 eye=cameraPosition-vec3(0.,${Y.toFixed(1)},0.),V=normalize(eye-p),N=normalize(n);if(dot(N,V)<0.)N=-N;
        float rim=pow(1.-max(dot(N,V),0.),3.);
        vec3 R=reflect(-V,N),lamp=normalize(vec3(.35,.9,.25)); // a work lamp hangs over the bay
        vec3 light=vec3(.2,.24,.25)+lightAt(p,N)*.5+vec3(.62,.72,.74)*max(dot(N,lamp),0.);
        vec3 c=g>.6?k*(.45+.8*glow):k*light*(.88+.12*vnoise(p.xz*9.+p.y*7.));
        c+=(vec3(.5,.6,.62)*pow(max(dot(R,lamp),0.),18.)+lightAt(p,R)*.16+vec3(.05,.16,.17))*(.25+rim)*step(g,.6);
        gl_FragColor=vec4(foggy(c,p,eye),mix(alpha,1.,rim));
      }`});
  const canopy=new THREE.Group(),bay=runnerPad().mesh(paint());
  canopy.position.set(...HINGE);canopy.add(runnerCanopy().mesh(paint(.55)));
  craft.add(runnerBody().mesh(paint()),canopy);
  for(const o of [craft,bay]){o.position.set(RUN.x,0,RUN.z);o.rotation.y=RUN.a;root.add(o);}
  for(const [d,r] of [[-1.4,1.7],[.3,1.7],[1.9,.9]]) world.cyl(RUN.x+Math.sin(RUN.a)*d,RUN.z+Math.cos(RUN.a)*d,r,Y,Y+1.5);
  world.box(RUN.x-3.1*Math.cos(RUN.a)-2.3*Math.sin(RUN.a),RUN.z+3.1*Math.sin(RUN.a)-2.3*Math.cos(RUN.a),1.2,1.2,Y,Y+.95);
  label(root,'SEWER RUN',RUN.x,3.7,RUN.z,3.6,'#c9f02e');
  map.fillStyle='#c9f02e';map.beginPath();map.arc(RUN.x,RUN.z,4.5,0,Math.PI*2);map.fill();
  let lid=0,then=0;
  const atRunner=p=>p.y<Y+3&&Math.hypot(p.x-RUN.x,p.z-RUN.z)<4.6;
  const env={
    uCA:{value:col('#222144')},uCF:{value:col('#180829')},
    uPL:{value:[[-6,-6],[6,-6],[-7,7],[7,7]].map(([x,z])=>v3(x,Y+6,z))},
    uPC:{value:[pink,'#18caff','#7a41ff','#ef2357'].map(col)},
    uAim:{value:Array.from({length:4},()=>v3())},uBall:{value:v3()},uBallAmt:{value:0},uCP:{value:0},uBeat:beat
  };
  const people=crowd(97,{env,beat,seed:221,style:'rave'}), random=rng(568);
  for(let i=0;i<97;i++){
    obj.position.set(i?(random()-.5)*24:0,0,i?random()*20-9:-13.8);
    obj.rotation.y=i?Math.PI+(random()-.5)*1.8:0;
    obj.scale.setScalar(.93+random()*.14);obj.updateMatrix();
    people.setMatrixAt(i,obj.matrix);people.userData.iA.setY(i,1+i%3);
  }
  root.add(people);
  // The people round the Pit, on the steps and along the cage. They watch, and dance about when somebody goes down.
  const pitEnv={...env,uCA:{value:col('#4c3a28')},uCF:{value:col('#14100c')},uPL:{value:[[-7,-7],[7,-7],[-7,7],[7,7]].map(([a,b])=>v3(PIT.x+a,Y+7.6,PIT.z+b))},uPC:{value:['#ffd9a0','#ffcf8c','#ffd9a0','#ff9a5a'].map(col)}};
  const fans=crowd(64,{env:pitEnv,beat,seed:77,style:'street'}),seatsOf=rng(4711);
  for(let i=0;i<64;i++){const row=i%2,s=i%3,u=(Math.floor(i/6)+.5)/11*27-13.5+(seatsOf()-.5)*1.4,o=PIT.r+5+row*3.4+(seatsOf()-.5)*1.2,[a,b]=s===0?[u+2,-o]:s===1?[u+2,o]:[o,u];
    obj.position.set(PIT.x+a,.85*(row+1),PIT.z+b);obj.rotation.set(0,Math.atan2(-a,-b)+(seatsOf()-.5)*.3,0);obj.scale.setScalar(.93+seatsOf()*.14);obj.updateMatrix();fans.setMatrixAt(i,obj.matrix);fans.userData.iA.setY(i,i%4?4:1);}
  root.add(fans);let cheering=0;const hall=furnishPit(root,world,PIT,Y,pitEnv);
  const pit={...PIT,y:Y,env:pitEnv,
    breakAt(i,p,r){breaches[i].set(p.x,p.y-Y,p.z,r);},
    repair(){for(const hole of breaches)hole.w=0;},
    inside:p=>p.y<Y+8.9&&Math.max(Math.abs(p.x-PIT.x),Math.abs(p.z-PIT.z))<36,near:p=>p.y<Y+3&&Math.hypot(p.x-PIT.gate[0]+3.4,p.z-PIT.gate[1])<3.4,cheer(s){cheering=Math.max(cheering,s);},
    gate:{x:PIT.x-PIT.r-.75,z:PIT.z,hx:.75,hz:2,y0:Y-2,y1:Y-1},bars:new THREE.Group(),shut(on){pit.gate.y0=on?Y:Y-2;pit.gate.y1=on?Y+9:Y-1;pit.closing=on;}};
  world.add(pit.gate);{const m=grime('#c9862e');for(let u=-1.8;u<=1.81;u+=.6){const b=new THREE.Mesh(new THREE.BoxGeometry(.09,4,.09),m);b.position.set(0,2,u);pit.bars.add(b);}for(const h of [.5,2.2,3.9]){const b=new THREE.Mesh(new THREE.BoxGeometry(.12,.12,3.9),m);b.position.set(0,h,0);pit.bars.add(b);}pit.bars.position.set(PIT.x-PIT.r-.1,4.2,PIT.z);root.add(pit.bars);}
  graffiti(root);
  const mist=fogBank(lit);
  scene.add(mist);
  // 32 stage lasers, 24 that run out into the tunnels and 8 turning beacon beams near the camera.
  const tube=new Trails(scene,[railLanes(2.3,.9,2,'#ffd890')],48),streaks=oldTrails(root,true),past={};
  const lasers=new Beams(67);
  scene.add(lasers.mesh);
  const origin=v3(),dir=v3(),red=col('#ff2a12'),headlight=col('#fff0cc'),lamp=col('#ffb866'),hues=[pink,'#18caff','#7dff3a','#7a41ff','#ff5a1c'].map(col),tone=lit.rave.value;
  const line={},rear={};
  function update(t,b,calm,eye,riding=false,ridingOld=-1,city=t,mv=b){ // city: the clock the trains run on
    // It hovers, and the canopy lifts when someone walks up.
    const dt=Math.min(.05,Math.max(0,t-then));then=t;
    if(eye){
      lid+=((Math.hypot(eye.x-RUN.x,eye.z-RUN.z)<9.5&&eye.y<Y+6?1:0)-lid)*(1-Math.exp(-3.5*dt));
      canopy.rotation.x=-lid*1.05;
      craft.position.y=.1+.05*Math.sin(t*1.5);craft.rotation.z=.012*Math.sin(t*1.1);
      glow.value=calm?.85:.72+.28*Math.sin(t*2.6);
    }
    if(eye){const at=pit.inside(eye)||Math.hypot(eye.x-PIT.x,eye.z-PIT.z)<60;fans.visible=at;hall.show(at);pit.bars.position.y+=((pit.closing?.05:4.3)-pit.bars.position.y)*(1-Math.exp(-5*dt));
      if(cheering>0||pit.up){cheering-=dt;const up=cheering>0;if(up!==pit.up){pit.up=up;for(let i=0;i<64;i++)fans.userData.iA.setY(i,up?1+i%3:i%4?4:1);fans.userData.iA.needsUpdate=true;}}}
    beat.value=b;clock.value=t;lit.soft.value=calm||streak.k>.05?1:0; // passing trains would strobe at speed
    const bar=Math.floor(b/4),f=b%1;
    tone.copy(hues[bar%hues.length]).lerp(hues[(bar+1)%hues.length],Math.max(0,b/4%1*4-3));
    // White strobe on the beat for the last bar of every eight, never more than three flashes a second.
    lit.flash.value=calm||bar%8!==7?0:Math.exp(-f*9)*.9;
    const gate=calm?.38:bar%8===7?(f<.5?1:.12):.62+.38*Math.exp(-f*4);
    for(let i=0;i<4;i++){
      const a=mv*.32+i*Math.PI/2;
      env.uPL.value[i].set(8*Math.cos(a),Y+5,8*Math.sin(a));
    }
    for(let i=0;i<32;i++){
      const side=i<16?-1:1, lane=(i%16-7.5)/8;
      const fan=bar%4<2?1:.45+.55*Math.sin(mv*.785);
      origin.set(side*7.5,Y+5.1,-11);
      dir.set(-side*.36+lane*.57*fan+.18*Math.sin(mv*.29),-.1+.13*Math.sin(mv*.33+lane*(bar%8<4?2:5)+side),1).normalize();
      lasers.set(i,origin,dir,42,.045,.095,(i+bar)%2?tone:hues[(bar+(side<0?1:3))%hues.length],gate);
    }
    for(let i=0;i<24;i++){
      const sx=i&1?1:-1,sz=i&2?1:-1,k=(i>>3)-1,sweep=.035*Math.sin(mv*.39+i)+k*.045;
      origin.set(sx*42,Y+7.4,sz*42);
      if(i&4) dir.set(sx,-.045+.03*Math.sin(mv*.26+k*2),sweep); else dir.set(sweep,-.045+.03*Math.sin(mv*.26+k*2),sz);
      lasers.set(32+i,origin,dir.normalize(),110,.035,.07,hues[(bar+(i&7))%hues.length],calm?.3:.25+.6*Math.max(0,Math.cos(Math.PI*(b*.5+(i&3)/2))));
    }
    // Red beacons at the four junctions around the camera.
    const jx=Math.floor((eye?.x||0)/P-.5),jz=Math.floor((eye?.z||0)/P-.5);
    for(let i=0;i<8;i++){
      const x=(jx+(i&1))*P+P/2,z=(jz+(i>>1&1))*P+P/2,on=Math.abs(x)<298&&Math.abs(z)<214,a=t*(calm?.5:2.1)+x+z+(i>>2)*Math.PI;
      origin.set(x,Y+7.7,z);dir.set(Math.sin(a),-.16,Math.cos(a)).normalize();
      lasers.set(56+i,origin,dir,15,.12,2.3,red,on?.3:0);
    }
    metro(city,line);
    for(const s of stations) s.update(city,.017,eye);
    lit.metro.value.set(line.x-(METRO.cars-1-PARTY)*SPACING-7.5,line.x+PARTY*SPACING+7.5,line.on?1:0);
    for(let i=0;i<METRO.cars;i++){
      const x=line.x-(i-PARTY)*SPACING;
      obj.position.set(x,METRO.y,METRO.z);obj.rotation.set(0,Math.PI/2,0);
      obj.scale.setScalar(!line.on||Math.abs(x)>309||(drawn.metro&&i===PARTY)||blurred()?0:1);obj.updateMatrix();cars.setMatrixAt(i,obj.matrix);
    }
    cars.instanceMatrix.needsUpdate=true;
    for(const k of [0,1]){
      origin.set(lit.metro.value.y,Y+METRO.y+1.9,METRO.z+(k?.8:-.8));dir.set(1,-.07,0).normalize();
      lasers.set(64+k,origin,dir,34,.3,3,headlight,line.on&&Math.abs(origin.x)<297?.26*(1-streak.k):0);
    }
    placeOld(oldCars,city,true);streaks(city,ridingOld);
    if(tube.begin()){
      const nose=line.x+PARTY*SPACING+7,len=Math.max(METRO.cars*SPACING,line.x-metro(city-SPAN,past).x+METRO.cars*SPACING);
      if(!line.on||riding) tube.hide(0); else tube.put(0,(s,o)=>{o.x=s;o.y=Y+METRO.y;o.z=METRO.z;o.a=Math.PI/2;return Math.abs(s)<298;},nose,len);
      tube.done();
    }
    let on=0;
    for(let i=0;i<OLD.trains;i++){
      const tail=oldCarriage(city,i,OLD.perTrain-1,rear),x=tail.under?tail.x:-345,nose=oldCarriage(city,i,0,rear);
      if(!nose.under||(!on&&nose.x<-309)) continue;
      lit.old.value.set(x-OLD.half,nose.x+OLD.half,1);on=1;
    }
    if(!on) lit.old.value.z=0;
    origin.set(lit.old.value.y,Y+1.3,OLD.lane-1.35);dir.set(1,-.03,0).normalize();
    lasers.set(66,origin,dir,26,.25,2.4,lamp,on&&Math.abs(origin.x)<297?.22*(1-streak.k):0);
    lasers.done();
    if(eye){mist.material.uniforms.eye.value.set(eye.x,eye.y-Y,eye.z);mist.visible=!lower.inside(eye);}
  }
  return {scene,world,layout,env,update,skins,folk:people,pit,runner:RUN,atRunner,y:Y,inside:p=>Math.max(Math.abs(p.x),Math.abs(p.z))<17};
}
