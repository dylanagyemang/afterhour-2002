import * as THREE from 'three';
import { DECAL, paste, pieces, scraps } from './aerials.js';
import { G, GB, rgb, rng } from './core.js';

// The tunnel is built straight and bent in the vertex shader. track() gives the sideways and vertical
// offset at s metres. The camera rides the tangent, so steering stays relative to the tunnel.
// Keep the GLSL and JS versions identical.
const BEND = {
  amount:{value:1}, here:{value:0}, base:{value:new THREE.Vector4()}, flip:{value:1}
};
const BEND_GLSL = `uniform float amount,here,flip; uniform vec4 base;
  vec2 track(float s){
    return smoothstep(30.,130.,s)*amount*vec2(9.*sin(s*.027)+3.2*sin(s*.058+.8),2.2*sin(s*.041+1.7));
  }
  vec3 bend(vec3 w){
    vec2 o=track(-w.z)-base.xy-base.zw*(-w.z-here);
    return w+vec3(o.x,o.y*flip,0.);
  }
`;
const bendUniforms = { amount:BEND.amount, here:BEND.here, base:BEND.base, flip:BEND.flip };
function track(s) {
  const k = THREE.MathUtils.smoothstep(s,30,130)*BEND.amount.value;
  return [k*(9*Math.sin(s*.027)+3.2*Math.sin(s*.058+.8)), k*2.2*Math.sin(s*.041+1.7)];
}
function slope(s) {
  const a = track(s-.5), b = track(s+.5);
  return [b[0]-a[0], b[1]-a[1]];
}

// Each section of four barriers is washed in one colour. power scales the strip lights.
const ZONES = [
  { wash:[.84,.52,.72], lamp:[1,.72,1],    haze:[.30,.13,.36], thick:.00034, ambient:.08, power:1 },
  { wash:[.74,.66,.30], lamp:[1,.92,.45],  haze:[.52,.45,.12], thick:.00140, ambient:.06, power:.9 },
  { wash:[.36,.34,.72], lamp:[.70,.66,1],  haze:[.05,.045,.19],thick:.00050, ambient:.035, power:.22 },
  { wash:[.88,.42,.40], lamp:[1,.76,.72],  haze:[.24,.075,.08],thick:.00038, ambient:.08, power:1 },
  { wash:[.38,.66,.72], lamp:[.62,1,.97],  haze:[.04,.20,.27], thick:.00040, ambient:.08, power:1 }
];
const SECTION = 256;
const look = {
  wash:{value:new THREE.Vector3()}, lamp:{value:new THREE.Vector3()}, haze:{value:new THREE.Vector3()},
  thick:{value:0}, ambient:{value:0}, power:{value:1}, pulse:{value:1}, clock:{value:0},
  glow:{value:[new THREE.Vector3(0,2,1e4), new THREE.Vector3(0,2,1e4)]} // the next two barriers
};
const lookUniforms = { ...bendUniforms, ...look, grimy:G.uDetail };

const VERTEX = BEND_GLSL + `varying vec3 p,q,n;`;
const LIGHT = `uniform vec3 wash,lamp,haze,glow[2]; uniform float thick,ambient,power,pulse,clock,grimy;
  varying vec3 p,q,n;
  float hash(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}
  float noise(vec2 v){vec2 i=floor(v),f=fract(v);f*=f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
  // Soot, runs, rust and slime, as in the Warren and B1. u: along the tunnel and up the surface. level: 1 for the deck.
  vec3 dirty(vec3 c,vec2 u,float high,float dist,float level){
    if(grimy<.5||dist>70.)return c;
    float near=1.-smoothstep(28.,70.,dist),hang=1.-level;
    float soot=smoothstep(.42,.82,noise(vec2(u.x*2.4,u.y*.28)))*.5*hang+smoothstep(.45,.78,noise(u*.33+9.))*.4;
    float rot=smoothstep(.55,.63,noise(u*.5+31.)*.6+noise(u*2.6)*.24+noise(u*8.7)*.16);
    float drip=hang*smoothstep(.6,.8,noise(vec2(u.x*5.1,floor(u.y/1.3)*3.7)))*smoothstep(0.,.6,fract(u.y/1.3))*(1.-smoothstep(.75,1.,fract(u.y/1.3)));
    float slime=smoothstep(2.4,.1,high)*smoothstep(.4,.62,noise(u*.8+70.)*.7+noise(u*4.1)*.3);
    vec3 hue=wash*lamp;hue/=max(hue.r,max(hue.g,hue.b)); // rust stays brown under magenta and red lamps
    vec3 rust=vec3(.36,.2,.1)/mix(vec3(1.),max(hue,.25),.8)*(.4+.8*noise(u*11.));
    c=mix(c,rust*(.4+c),rot*(.75-.3*level)*near);
    c=mix(c,c*vec3(.5,.36,.24),drip*.85*near);
    c=mix(c,vec3(.1,.15,.045)*(.5+noise(u*7.)),slime*.7*near);
    return c*(1.-near*clamp(soot,0.,.85))*(1.+.22*near);
  }
  float bayOf(float z){return floor((z+8.)/16.);}
  float alive(float bay){return hash(vec2(bay,3.))>.16?1.:.08;} // a few strips have failed
  vec3 lit(vec3 at,vec3 N,vec3 E,float gloss,float reach){
    float d2=dot(at,at),d=sqrt(d2);vec3 L=at/d;
    float spec=pow(max(0.,dot(N,normalize(L+E))),28.)*gloss;
    return lamp*(max(0.,dot(N,L)*.85+.15)+spec)/(1.+d2*reach);
  }
  vec3 surface(vec3 albedo,vec3 N,float gloss){
    vec3 E=normalize(cameraPosition-q);
    float bay=bayOf(p.z),z=p.z-bay*16.,on=alive(bay)*power;
    float side=p.x<0.?-1.:1.;
    vec3 sum=vec3(ambient);
    float run=clamp(z,-5.,5.);
    sum+=1.5*on*pulse*(lit(vec3(1.7,5.3,run)-vec3(p.xy,z),N,E,gloss,.10)+lit(vec3(-1.7,5.3,run)-vec3(p.xy,z),N,E,gloss,.10));
    sum+=1.5*pulse*max(power,.5)*lit(vec3(side*5.3,clamp(p.y,1.5,3.5),-6.9)-vec3(p.xy,z),N,E,gloss,.8);
    sum+=1.2*pulse*max(power,.6)*lit(vec3(side*4.8,4.3,2.5)-vec3(p.xy,z),N,E,gloss,1.1);
    for(int i=0;i<2;i++) sum+=1.3*pulse*lit(glow[i]-q,N,E,gloss,.05);
    vec3 c=albedo*wash*sum;
    return c*1.15+albedo*max(sum-.75,0.)*.4; // bright metal bleaches towards white
  }
  vec3 air(vec3 c){
    vec3 v=q-cameraPosition;float d2=dot(v,v),bright=0.;
    for(int i=0;i<2;i++){vec3 g=glow[i]-cameraPosition;
      bright+=pow(max(0.,dot(normalize(v),normalize(g))),60.)*exp(-length(g)*.012)*smoothstep(0.,14.,length(g));}
    return mix(c,haze*(.62+.9*bright*pulse),1.-exp(-thick*d2));
  }`;

// Instanced fittings. pick keeps a fitting only in bays whose random number falls inside the range,
// so crates and cables vary along the whole run while the geometry repeats every 16 metres.
const METAL=0, HAZARD=1, LAMP=2;
function fitting(kind, shade, pick) {
  return new THREE.ShaderMaterial({
    side:THREE.DoubleSide,
    uniforms:{...lookUniforms, shade:{value:shade}, kind:{value:kind}, pick:{value:new THREE.Vector2(...pick)}},
    vertexShader:VERTEX+`uniform vec2 pick; varying vec3 l;
      void main(){
        mat4 m=modelMatrix*instanceMatrix;
        vec4 w=m*vec4(position,1.);
        float bay=floor((m[3].z+8.)/16.),r=fract(sin(bay*91.7+4.)*4375.5);
        p=w.xyz; q=bend(p); l=position;
        n=normalize(mat3(m)*(normal/vec3(dot(m[0].xyz,m[0].xyz),dot(m[1].xyz,m[1].xyz),dot(m[2].xyz,m[2].xyz))));
        gl_Position=r>=pick.x&&r<pick.y?projectionMatrix*viewMatrix*vec4(q,1.):vec4(2.,2.,2.,1.);
      }`,
    fragmentShader:LIGHT+`uniform float shade; uniform int kind; varying vec3 l;
      void main(){
        vec3 N=normalize(n);
        if(kind==2){
          bool strip=p.y>5.;
          float on=strip?alive(bayOf(p.z))*max(power,.45):1.;
          gl_FragColor=vec4(air(mix(lamp,vec3(1.),.6)*1.7*on*pulse),1.);
          return;
        }
        float grime=.62+.38*noise(p.zy*3.+p.x*2.)+.16*(noise(p.zy*19.+p.x*23.)-.5)*(1.-smoothstep(4.,14.,distance(cameraPosition,q)));
        vec3 c=dirty(vec3(shade)*grime,vec2(p.z+p.x*.7,p.y),p.y,distance(cameraPosition,q),0.);
        if(kind==1){
          float stripe=smoothstep(-.12,.12,sin((p.x+p.y+p.z)*13.));
          c=mix(c,mix(vec3(.10),vec3(1.05,.55,.22),stripe)*grime,step(abs(l.y-.3),.09));
          vec3 e=smoothstep(vec3(.40),vec3(.46),abs(l));
          c*=.72+.6*max(e.x*e.y,max(e.y*e.z,e.x*e.z));
        }
        gl_FragColor=vec4(air(surface(c,N,.9)),1.);
      }`
  });
}

// Loose pieces and paper. odds: the stretch of chance in which a bay shows the piece, and a salt so that pieces differ.
function junk(map) {
  return new THREE.ShaderMaterial({
    side:THREE.DoubleSide, defines:map?{PAPER:1}:{},
    uniforms:{...lookUniforms, ...(map?{sheet:{value:scraps()}}:{})},
    vertexShader:VERTEX+`attribute vec3 aCol,iCol,odds; varying vec3 tone; varying vec2 vUv;
      void main(){
        mat4 m=modelMatrix*instanceMatrix;vec4 w=m*vec4(position,1.);
        float bay=floor((m[3].z+8.)/16.),r=fract(sin(bay*91.7+4.+odds.z*3.7)*4375.5);
        p=w.xyz;q=bend(p);n=mat3(m)*normal;tone=mix(aCol,aCol*iCol,uv.x);vUv=uv;
        #ifdef PAPER
        tone=aCol;
        #endif
        gl_Position=r>=odds.x&&r<odds.y?projectionMatrix*viewMatrix*vec4(q,1.):vec4(2.,2.,2.,1.);
      }`,
    fragmentShader:LIGHT+`varying vec3 tone; varying vec2 vUv;
      #ifdef PAPER
      uniform sampler2D sheet;
      #endif
      void main(){
        vec3 c=tone,N=normalize(gl_FrontFacing?n:-n);
        #ifdef PAPER
        vec4 t=texture2D(sheet,vUv);if(t.a<.5)discard;c=t.rgb;
        #endif
        c=dirty(c+.02,vec2(p.z+p.x*.7,p.y),p.y+1.,distance(cameraPosition,q),0.);
        gl_FragColor=vec4(air(surface(c,N,.25)),1.);
      }`
  });
}

// Walls and ceiling: one octagonal shell. The plating is drawn in the shader.
const PROFILE = [[5.2,0],[6.2,1],[6.2,3.6],[4.2,5.8],[-4.2,5.8],[-6.2,3.6],[-6.2,1],[-5.2,0]];
function shell(length) {
  const at=[], normal=[], uv=[], index=[], steps=length/2;
  for(let f=0;f<PROFILE.length-1;f++){
    const [ax,ay]=PROFILE[f], [bx,by]=PROFILE[f+1], w=Math.hypot(bx-ax,by-ay), start=at.length/3;
    for(let i=0;i<=steps;i++) for(const k of [0,1]){
      at.push(k?bx:ax,k?by:ay,24-i*2);
      normal.push(-(by-ay)/w,(bx-ax)/w,0);
      uv.push(k*w,f);
    }
    for(let i=0;i<steps;i++){const v=start+i*2;index.push(v,v+1,v+2,v+1,v+3,v+2);}
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(at,3));
  g.setAttribute('normal',new THREE.Float32BufferAttribute(normal,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(index);
  return new THREE.Mesh(g,new THREE.ShaderMaterial({
    side:THREE.DoubleSide, uniforms:lookUniforms,
    vertexShader:VERTEX+`varying vec2 s;
      void main(){p=(modelMatrix*vec4(position,1.)).xyz;q=bend(p);n=normal;s=uv;
        gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}`,
    fragmentShader:LIGHT+`varying vec2 s;
      float cell; vec2 id;
      // Height of the plating: random splits, grooves and ribbed plates.
      float plate(vec2 u,float blur){
        vec2 size=vec2(2.,1.3),g=u/size; id=floor(g); vec2 f=fract(g); cell=hash(id+floor(s.y+.5)*17.);
        if(cell<.3){f.x=fract(f.x*2.);size.x*=.5;}
        else if(cell<.5){f.y=fract(f.y*2.);size.y*=.5;}
        else if(cell<.62){f=fract(f*2.);size*=.5;}
        vec2 e=min(f,1.-f)*size; float d=min(e.x,e.y);
        float h=smoothstep(.012,.05+blur,d)*.05+smoothstep(.13,.16+blur,d)*.018;
        if(cell>.74) h+=.014*sin(u.y*44.)*step(.16,d)*(1.-smoothstep(.02,.05,blur));
        return h;
      }
      void main(){
        vec2 u=vec2(p.z,s.x);
        float dist=distance(cameraPosition,q),blur=dist*.0022,face=floor(s.y+.5),e=.012+blur*.5;
        vec3 N=normalize(n),along=vec3(0.,0.,1.),up=normalize(cross(N,along));
        float hx=plate(u+vec2(e,0.),blur),hy=plate(u+vec2(0.,e),blur),h=plate(u,blur);
        // The face runs up the right wall and down the left one, so take up from the shell's own direction.
        up*=sign(dot(up,face<3.5?(face<.5?vec3(1.,1.,0.):vec3(-.1,1.,0.)):vec3(.1,-1.,0.))+.0001);
        if(face==3.) up=vec3(-1.,0.,0.);
        N=normalize(N-(along*(hx-h)+up*(hy-h))/e*.8);
        float grime=.5+.5*noise(u*vec2(1.1,2.3)+face*9.),grit=mix(noise(u*31.),.5,smoothstep(3.,12.,dist));
        vec3 c=vec3(.26+.26*cell)*(.3+.7*smoothstep(.0,.05,h))*grime*(.88+.24*grit);
        float bay=bayOf(p.z),z=p.z-bay*16.,r=hash(vec2(bay,p.x<0.?7.:11.));
        bool wall=face==1.||face==5.;
        c=dirty(c,face==3.?vec2(p.z,p.x):vec2(p.z+face*7.,p.y),p.y,dist,0.);
        // Some plates have come off. Behind them is the old brick sewer, wet and dark round the edge.
        if(grimy>.5&&face!=3.&&hash(id*1.3+face*11.+2.)<.13){
          vec2 size=vec2(2.,1.3),f=fract(u/size),e=min(f,1.-f)*size;
          float torn=min(e.x,e.y)+.1*noise(u*6.)+.05*noise(u*19.);
          float gone=smoothstep(.17,.185,torn);
          vec2 bq=vec2(p.z/.44+.5*floor(p.y/.15),p.y/.15),bf=abs(fract(bq)-.5);
          vec3 brick=mix(vec3(.46,.25,.16),vec3(.33,.26,.21),hash(floor(bq)+3.))*(.5+.7*hash(floor(bq)));
          brick=mix(brick,vec3(.36,.34,.29),(1.-smoothstep(8.,24.,dist))*max(smoothstep(.39,.45,bf.y),smoothstep(.46,.485,bf.x)));
          brick*=(.55+.45*smoothstep(.18,.42,torn))*(.65+.5*noise(u*2.1));
          c=mix(c*(1.-.45*smoothstep(.1,.17,torn)),brick,gone);
          vec2 lean=smoothstep(vec2(.43,.36),vec2(.49,.47),bf)*sign(fract(bq)-.5)*(1.-smoothstep(8.,24.,dist))+(vec2(noise(u*23.),noise(u*23.+40.))-.5)*.5;
          N=normalize(mix(N,normalize(n)+along*lean.x+up*lean.y,gone));
        }
        vec3 extra=vec3(0.);
        if(wall){
          // Hazard plates under the lamps.
          float band=step(abs(p.y-1.5),.24)*step(.35,hash(vec2(id.x,face)))*step(.07,fract(p.z*.5))*step(fract(p.z*.5),.93);
          float stripe=smoothstep(-.2,.2,sin((p.z+p.y)*15.));
          c=mix(c,mix(vec3(.12,.07,.06),vec3(1.05,.42,.2),stripe)*(.45+.55*grime),band*.85);
          // Extractor fan.
          if(r<.6){
            vec2 v=vec2(z-(r<.3?4.6:-2.6),p.y-2.75);float R=length(v);
            if(R<.98){
              float blade=smoothstep(-.25,.25,sin(atan(v.y,v.x)*7.+R*2.5+clock*2.2));
              c=mix(vec3(.05),vec3(.42)*grime,blade*step(R,.84)*step(.2,R));
              if(R>.84||R<.2) c=vec3(.62)*grime;
              if(abs(fract(R*4.5)-.5)<.05) c=vec3(.5);
              N=normalize(n);
            }
          }
        }
        // Small status lights scattered over the plating.
        float w=hash(id*1.7+face*5.);
        if(w>.84){
          vec2 f=fract(u/vec2(2.,1.3))-vec2(.5,.5+.3*(hash(id+4.)-.5));
          float bar=step(abs(f.x),.13)*step(abs(f.y),.012+blur*.35);
          extra=mix(lamp,vec3(1.),.5)*bar*(.65+.35*pulse)*.95;
        }
        gl_FragColor=vec4(air(surface(c,N,.55)+extra),1.);
      }`
  }));
}

// Bulkhead: the notched inner profile is mirrored from its right half.
function bulkhead(inner,depth,bevel) {
  const outline=[[5.3,-.5],[6.6,.9],[6.6,3.8],[4.4,6.2]], both=h=>[...h,...h.slice().reverse().map(([x,y])=>[-x,y])];
  const shape=new THREE.Shape(both(outline).map(v=>new THREE.Vector2(...v)));
  shape.holes.push(new THREE.Path(both(inner).map(v=>new THREE.Vector2(...v))));
  const g=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:1,curveSegments:1});
  return g.translate(0,0,-depth/2);
}

// Scanline barrier across the whole tunnel, with a gap at the lane.
const GAP = 1.4, EYE = 2.25;
// Below zero inside the six-sided gap. The shader draws the same shape.
const gapEdge = (dx,dy) => Math.max(Math.abs(dy)-1.15, .931*(Math.abs(dx)-GAP)+.364*Math.abs(dy));
function barrier(lane,height) {
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(12.4,5.8).translate(0,.65,0),new THREE.ShaderMaterial({
    transparent:true, depthWrite:false, side:THREE.DoubleSide, blending:THREE.AdditiveBlending,
    uniforms:{lamp:look.lamp, pulse:look.pulse, thick:look.thick, clock:look.clock, lane:{value:new THREE.Vector2(lane,height-EYE)}, near:{value:1}},
    vertexShader:`varying vec2 v; varying float d;
      void main(){v=position.xy;vec4 e=modelViewMatrix*vec4(position,1.);d=length(e.xyz);gl_Position=projectionMatrix*e;}`,
    fragmentShader:`uniform vec3 lamp; uniform float pulse,thick,clock,near; uniform vec2 lane; varying vec2 v; varying float d;
      float seg(vec2 p,vec2 a,vec2 b){p-=a;b-=a;return length(p-b*clamp(dot(p,b)/dot(b,b),0.,1.));}
      void main(){
        vec2 c=v-lane,a=abs(c);
        // Six-sided gap: points left and right, ${GAP} m from its middle.
        float gap=max(a.y-1.15,.931*(a.x-${GAP.toFixed(1)})+.364*a.y);
        if(gap<0.) discard;
        float px=d*.0018,line=1.-smoothstep(.04+px,.07+px*2.5,gap);
        float scan=mix(.5+.5*sin((v.y+clock*.12)*62.),.5,smoothstep(.012,.04,px));
        vec2 s=sign(c);
        float ray=seg(v,lane+s*vec2(.95,1.15),vec2(s.x*(s.y>0.?4.2:5.2),s.y>0.?3.55:-2.25));
        ray=1.-smoothstep(.012,.035+px,ray);
        float edge=exp(-1.6*min(min(6.2-abs(v.x),3.55-v.y),v.y+2.25)); // glow where it meets the hull
        float light=line*1.7+ray*.8+(.10+.75*exp(-gap*1.5)+.22*edge)*(.2+.8*scan);
        light*=near*exp(-thick*d*d*.55)*(.35+.65*smoothstep(0.,5.,d));
        gl_FragColor=vec4(mix(lamp,vec3(1.),line*.55)*light*pulse,1.);
      }`
  }));
  mesh.frustumCulled=false;
  return mesh;
}

// Armoured service tunnel: the architecture repeats every 16 metres.
export function createChannel(store) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(78, 1, .08, 155);
  const mirror = camera.clone(), reflection = new THREE.WebGLRenderTarget(512, 256);
  const back = scene.background = new THREE.Color();
  const structure = new THREE.Group();
  scene.add(structure);
  const batches = new Map(), dummy = new THREE.Object3D(), ALL=[0,2];
  // Long pieces need extra segments to follow the bends.
  const cube = new THREE.BoxGeometry(), longCube = new THREE.BoxGeometry(1,1,1,1,1,8);
  const drum = new THREE.CylinderGeometry(.5,.5,1,18), longPipe = new THREE.CylinderGeometry(.5,.5,1,10,8);
  const cable = new THREE.TorusGeometry(1,.022,5,18,Math.PI), eyelet = new THREE.TorusGeometry(.17,.035,6,20,Math.PI*1.6);
  const portal = bulkhead([[4.6,-.4],[4.6,.5],[5.1,1.1],[5.1,1.9],[4.75,2.3],[4.75,3.4],[5.15,3.8],[5.15,4],[3.6,5.2],[1.5,5.2],[1.2,4.95]],.9,.1);
  const rib = bulkhead([[4.95,-.4],[5.85,.9],[5.85,3.5],[4,5.5],[2.4,5.5],[2.2,5.35]],.3,.05);
  function part(geometry, kind, shade, x,y,z, w=1,h=1,d=1, rz=0, rx=0, pick=ALL) {
    const key = [geometry.id,kind,shade,pick].join();
    if (!batches.has(key)) batches.set(key, {geometry,kind,shade,pick,matrices:[]});
    dummy.position.set(x,y,z);
    dummy.scale.set(w,h,d);
    dummy.rotation.set(rx,0,rz);
    dummy.updateMatrix();
    batches.get(key).matrices.push(dummy.matrix.clone());
  }
  for (let bay=-1; bay<10; bay++) {
    const z=-16*bay;
    part(portal,METAL,.34,0,0,z-7.99);
    part(rib,METAL,.3,0,0,z);
    // Ceiling: service duct between twin strip lights, cross beams and slack cables.
    part(longCube,METAL,.3,0,5.62,z,1.7,.42,15);
    for(const dz of [-5.4,-1.8,1.8,5.4]) part(cube,METAL,.42,0,5.4,z+dz,2.1,.14,.5);
    part(cable,METAL,.12,1.1,5.6,z+3,1.5,1,1,Math.PI,0,[0,.45]);
    part(cable,METAL,.12,-2.4,5.7,z-3.5,.9,1.1,1,Math.PI,0,[.3,.8]);
    for(const s of [-1,1]){
      part(longCube,METAL,.12,s*1.7,5.66,z,.46,.2,10.8);
      for(const dz of [-2.65,2.65]) part(longCube,LAMP,1,s*1.7,5.54,z+dz,.2,.08,4.7);
      // Slanted lamp clusters where the wall meets the ceiling.
      const tilt=s*Math.atan2(2,2.2);
      part(cube,METAL,.16,s*5.08,4.62,z+2.5,.24,1.3,1.7,tilt);
      for(const [dy,dz] of [[-.3,-.3],[.28,.3]])
        part(cube,LAMP,1,s*4.92-s*dy*.65,4.5+dy*.7,z+2.5+dz,.08,.13,.95,tilt);
      // Tubes and eyelets on the face of each bulkhead.
      part(cube,METAL,.1,s*5.55,2.5,z-7.4,.3,2.5,.12);
      part(cube,LAMP,1,s*5.55,2.5,z-7.3,.11,2.1,.1);
      part(eyelet,LAMP,1,s*5.55,4.12,z-7.4,1,1,1,s*.6);
      // Low pipe run and kerb.
      part(longPipe,METAL,.5,s*5.95,1.02,z,.2,16,.2,0,Math.PI/2);
      part(longPipe,METAL,.36,s*5.72,.72,z,.3,16,.3,0,Math.PI/2);
      for(const dz of [-4,4]) part(cube,METAL,.24,s*5.78,.84,z+dz,.62,.62,.3);
    }
    // Freight, clear of the flying line.
    part(cube,HAZARD,.36,5.05,.65,z-3.6,1.3,1.3,1.3,0,0,[0,.42]);
    part(cube,HAZARD,.3,5.1,1.8,z-3.7,1,1,1,0,0,[0,.2]);
    part(cube,HAZARD,.34,4.98,.5,z-5.1,1,1,1.1,0,0,[.1,.42]);
    part(drum,HAZARD,.4,-4.95,.62,z+4.2,.86,1.24,.86,0,0,[.25,.7]);
    part(drum,HAZARD,.4,-5.05,.62,z+5.3,.86,1.24,.86,0,0,[.4,.7]);
    part(cube,HAZARD,.34,-5.05,.6,z-4.5,1.2,1.2,1.5,0,0,[.7,1]);
    part(drum,HAZARD,.4,4.95,.62,z+5,.86,1.24,.86,0,0,[.62,1]);
  }
  for(const {geometry,kind,shade,pick,matrices} of batches.values()){
    const mesh=new THREE.InstancedMesh(geometry,fitting(kind,shade,pick),matrices.length);
    matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));
    mesh.frustumCulled=false;
    structure.add(mesh);
  }
  // Rubbish, wiring, dead dishes and torn paper. Every piece stands in the same place in each bay, and chance decides which bays show it.
  { const r=rng(2202), kit=pieces(), any=a=>a[r()*a.length|0], paper=new GB(), tint=['#a9a698','#8a8574','#79837f','#9a8a70'];
    const loose=(geometry,places,map)=>{ // places: x, y, z in the bay, turn, scale, colour, first and last chance, salt
      const n=11*places.length, mesh=new THREE.InstancedMesh(geometry,junk(map),n), colour=new Float32Array(n*3), odds=new Float32Array(n*3);let i=0;
      for(let bay=-1;bay<10;bay++) for(const [x,y,z,turn,s,c,a,b,salt] of places){
        dummy.position.set(x,y,z-16*bay);dummy.rotation.set(0,turn,0);dummy.scale.setScalar(s);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
        colour.set(rgb(c),i*3);odds.set([a,b,salt],i*3);i++;
      }
      geometry.setAttribute('iCol',new THREE.InstancedBufferAttribute(colour,3));geometry.setAttribute('odds',new THREE.InstancedBufferAttribute(odds,3));
      mesh.frustumCulled=false;structure.add(mesh);
    };
    const wall=(s,y,z,scale,chance,out=.03,tone=any(tint))=>[s*(6.2-out),y,z,-s*Math.PI/2,scale,tone,0,chance,r()*50];
    const both=f=>[-1,1].flatMap(f);
    loose(kit.dish.geo(),both(s=>[wall(s,2.7,-2.2,1.25,.42,.03,'#e4dfd0'),wall(s,2.8,5.2,1.05,.34,.03,'#cfc8b4')]));
    loose(kit.yagi.geo(),both(s=>[wall(s,2.1,4.4,1,.3,.03,'#d2d0c8')]));
    loose(kit.loom.geo(),both(s=>[wall(s,3.25,-4,.85,.5),wall(s,3.2,4,.85,.45)]));
    loose(kit.meters.geo(),both(s=>[wall(s,1.15,1.9,.85,.28)]));
    loose(kit.weeds.geo(),both(s=>[wall(s,1.25,-5.6,1,.4),wall(s,3.5,.9,.9,.4),wall(s,1.3,6.4,1.2,.35)]));
    loose(kit.bags.geo(),both(s=>[[s*5.35,0,1.7,-s*Math.PI/2,.72,'#8a8f86',0,.3,r()*50]]));
    loose(kit.heap.geo(),both(s=>[[s*5.35,0,1.5,-s*Math.PI/2,.62,any(['#8a8f86','#5d5448','#3c4042']),.3,.52,0]]).map(q=>[...q.slice(0,8),r()*50]));
    loose(kit.dangle.geo(),[[-3.1,5.75,-1.5,0,.55,'#ffffff',0,.5,3],[3.1,5.75,4.5,0,.6,'#ffffff',0,.5,9],[2.9,5.75,-5,Math.PI/2,.5,'#ffffff',0,.35,17]]);
    for(const [kind,w,h,y,z,chance,times] of [['poster',1.15,1.15,2.3,-.9,.4,4],['tag',2.3,1.9,2.35,-4.6,.5,3],['bills',1.4,1.4,2.2,3.1,.45,2],['leak',2.1,2.3,2.4,5.9,.55,2],['plate',.7,.7,2.75,1.1,.3,2]])
      for(let n=0;n<times;n++){ const g=new GB(); paste(g,0,0,0,0,w,h,DECAL[kind][n%DECAL[kind].length]);
        loose(g.geo(),both(s=>[[s*(6.13-n*.012),y,z+(r()-.5)*1.2,-s*Math.PI/2,.85+r()*.3,'#ffffff',n/times*chance,(n+1)/times*chance,s*7+z]]),true); }
  }
  const walls=shell(176);
  walls.frustumCulled=false;
  structure.add(walls);
  // Deck plates with dashed guide lights. Standing water reflects the tunnel.
  const deck=new THREE.Mesh(new THREE.PlaneGeometry(10.4,176,1,88).rotateX(-Math.PI/2).translate(0,0,-64),
    new THREE.ShaderMaterial({
      uniforms:{...lookUniforms, reflection:{value:reflection.texture}},
      vertexShader:VERTEX+`varying vec4 clip;
        void main(){p=(modelMatrix*vec4(position,1.)).xyz;q=bend(p);n=vec3(0.,1.,0.);
        clip=projectionMatrix*viewMatrix*vec4(q,1.);gl_Position=clip;}`,
      fragmentShader:LIGHT+`uniform sampler2D reflection; varying vec4 clip;
        float deckEdge(vec2 u,float blur){
          vec2 size=vec2(2.7,4.),g=u/size+vec2(.5,0.),f=fract(g);
          vec2 e=min(f,1.-f)*size;
          float corner=(e.x+e.y-.42)*.707; // plates have cut corners
          return smoothstep(.03,.075+blur,min(min(e.x,e.y),corner));
        }
        void main(){
          float dist=distance(cameraPosition,q),blur=dist*.004;
          vec2 u=p.xz;
          float edge=deckEdge(u,blur),e=.03+blur;
          vec3 N=normalize(vec3(-(deckEdge(u+vec2(e,0.),blur)-edge),e*14.,-(deckEdge(u+vec2(0.,e),blur)-edge)));
          float cell=hash(floor(u/vec2(2.7,4.)+vec2(.5,0.))),stain=noise(u*vec2(1.3,.6)),grit=mix(noise(u*27.),.5,smoothstep(4.,14.,dist));
          vec3 c=vec3(.30+.14*cell)*(.3+.7*edge)*(.55+.6*stain)*(.8+.4*grit);
          c=dirty(c,u*1.3,3.*smoothstep(5.2,3.2,abs(u.x)),dist,1.);
          { float bit=step(.955,hash(floor(u*2.7)))*step(max(abs(fract(u.x*2.7)-.5),abs(fract(u.y*2.7)-.5)),.14+.2*hash(floor(u*2.7)+4.))*step(.5,grimy)*(1.-smoothstep(16.,36.,dist)); // paper trodden into the deck
            c=mix(c,vec3(.5,.47,.38)*(.5+.6*hash(floor(u*2.7)+9.)),bit*.8); }
          c=surface(c,N,.5);
          float pool=smoothstep(.52,.68,noise(u*vec2(.55,.22)+7.)*.75+stain*.25+.22*(1.-edge));
          float ripple=(noise(u*5.+clock*.7)-.5)*.02*(1.-smoothstep(10.,60.,dist));
          vec2 uv=clip.xy/clip.w*.5+.5;
          uv+=vec2(ripple+(grit-.5)*.012*(1.-pool),ripple*1.6);
          vec3 image=texture2D(reflection,vec2(uv.x,1.-uv.y)).rgb;
          float facing=1.-abs(normalize(cameraPosition-q).y);
          c=mix(c*(1.-.45*pool),image,mix(.10,.72,pool)*(.35+.65*facing*facing));
          // Guide lights: fine dots on the inner lines, slanted dashes on the outer pair.
          float a=abs(u.x),inner=step(abs(a-1.35),.035+blur*.25)*step(fract(u.y*2.2),.5);
          float outer=step(abs(a-4.05),.085+blur*.2)*step(fract(u.y*1.5+a*1.4),.6)*step(fract(u.y/16.),.72);
          float far=1.-smoothstep(45.,90.,dist);
          c+=mix(lamp,vec3(1.),.45)*(inner*.6+outer*.95)*far*(.55+.45*pulse);
          gl_FragColor=vec4(air(c),1.);
        }`
    }));
  deck.frustumCulled=false;
  structure.add(deck);

  const lanes=[0,-2.8,0,2.8,2.8,0,-2.8,-2.8,0,2.8,0,-2.8,0,2.8,0,0,-2.8,0,2.8,0];
  const heights=[2.25,2.25,3.7,1.45,3.7,3.7,1.45,2.6,1.45,3.7,2.6,1.45,3.7,1.45,3.7,1.45,3.7,2.6,1.45,2.6];
  // Three barriers are ever in sight, so three meshes take turns. An endless run makes up its course as it goes.
  const pool=[0,1,2].map(()=>{const gate=barrier(0,EYE);scene.add(gate);return gate;});
  let endless=false, idle=false, course=[], pace=23, bestStreak=0;
  const total=()=>idle?0:endless?Infinity:lanes.length;
  function opening(i){
    if(!endless) return [lanes[i],heights[i]];
    while(course.length<=i){
      const last=course[course.length-1]; let next;
      do next=[(Math.floor(Math.random()*3)-1)*2.8,[1.45,2.25,2.6,3.7][Math.floor(Math.random()*4)]];
      while(last&&next[0]===last[0]&&Math.abs(next[1]-last[1])<1);
      course.push(next);
    }
    return course[i];
  }
  const gateAt=i=>i<total()?pool[i%3]:null;
  const hud=document.getElementById('channelScore');
  const panel=hud.parentElement;
  let index, score, distance, x, y, velocity, climb, feedback, roll=0, kick=0;
  // Blend to the section's colour over the first 14 metres.
  function paint(){
    const i=Math.floor(distance/SECTION), now=ZONES[i%ZONES.length], was=ZONES[Math.max(0,i-1)%ZONES.length];
    const k=THREE.MathUtils.smoothstep(distance-i*SECTION,0,14);
    for(const c of ['wash','lamp','haze']) look[c].value.fromArray(was[c].map((v,j)=>v+(now[c][j]-v)*k));
    for(const c of ['thick','ambient','power']) look[c].value=was[c]+(now[c]-was[c])*k;
    back.setRGB(...look.haze.value.toArray().map(v=>v*.62),THREE.LinearSRGBColorSpace);
    panel.style.setProperty('--tint',`rgb(${look.lamp.value.toArray().map(v=>Math.round(v*255))})`);
  }
  // Lights and barriers swell softly on the beat.
  function pulse(beat,calm){
    look.pulse.value=calm||!Number.isFinite(beat)?1:.86+.34*Math.exp(-3.2*(beat-Math.floor(beat)));
  }
  // Line the camera up with the tunnel at the current distance.
  function follow(dt,calm){
    BEND.amount.value=calm?.5:1;
    BEND.here.value=distance;
    const [bx,by]=track(distance), [sx,sy]=slope(distance);
    BEND.base.value.set(bx,by,sx,sy);
    roll+=((calm?0:-turn()*11)-roll)*(1-Math.exp(-4*dt));
    structure.position.z=-Math.floor(distance/16)*16;
    camera.position.set(x,y,-distance);
    mirror.position.set(x,-y,-distance);
    camera.rotation.x=calm?0:climb*.009;
    mirror.rotation.x=-camera.rotation.x;
    paint();
    camera.rotation.z=roll+kick*Math.sin(kick*22);
    mirror.rotation.z=-camera.rotation.z;
  }
  // Sideways curvature: positive turns right.
  const turn=()=>slope(distance+4)[0]/8-slope(distance-4)[0]/8;
  function placeGate(gate,flip){
    const s=-gate.position.z, {x:bx,y:by,z:sx,w:sy}=BEND.base.value, [tx,ty]=track(s), d=s-distance;
    gate.position.x=tx-bx-sx*d;
    gate.position.y=EYE+(ty-by-sy*d)*flip;
    gate.rotation.y=-Math.atan(slope(s)[0]-sx);
  }
  // The next barrier is brightest. The two behind it show the way.
  function showGates(){
    pool.forEach(g=>g.visible=false);
    for(let i=index;i<Math.min(index+3,total());i++){
      const g=gateAt(i), [lane,height]=opening(i);
      g.visible=true;
      g.position.set(0,EYE,-(i+1)*64);
      g.material.uniforms.lane.value.set(lane,height-EYE);
      g.material.uniforms.near.value=i===index?1:.55;
    }
  }
  function readout(big,small){ hud.innerHTML=`<b>${big}</b><span>${small}</span>`; }
  function reset(forever=endless){
    endless=forever; idle=false; course=[]; pace=23; bestStreak=store.get('channelStreak',0);
    index=score=distance=x=velocity=climb=roll=kick=0;
    y=EYE;
    feedback='';
    showGates();
    BEND.base.value.set(0,0,0,0);
    follow(0,false);
    readout(0,endless?`ENDLESS / BEST STREAK ${bestStreak}`:'CHANNEL 02');
  }
  // Hands-free ride for the drift camera: no barriers, no score, no end.
  function cruise(dt,calm){
    idle=true;
    showGates();
    look.clock.value+=dt;
    distance+=dt*13;
    x=1.6*Math.sin(distance*.021);
    y=2.5+.8*Math.sin(distance*.013);
    follow(dt,calm);
  }
  function update(dt, steer, lift, boost, brake, calm){
    if(index>=total()) return;
    look.clock.value+=dt;
    velocity+=(steer*10-velocity)*(1-Math.exp(-12*dt));
    climb+=(lift*8-climb)*(1-Math.exp(-12*dt));
    y=THREE.MathUtils.clamp(y+climb*dt,.9,4.3);
    const speed=brake?7:boost?pace+19:pace;
    // Bends push you to the outside, harder at speed.
    x=THREE.MathUtils.clamp(x+(velocity-turn()*speed*8)*dt,-3.85,3.85);
    distance+=dt*speed;
    follow(dt,calm);
    kick*=Math.exp(-5*dt);
    if(distance>=(index+1)*64){
      const [lane,height]=opening(index), hit=gapEdge(x-lane,y-height)<0;
      if(endless){ // the score is the streak, and a longer streak is a faster one
        score=hit?score+1:0;
        pace=hit?Math.min(34,pace+.25):Math.max(23,pace-4);
        if(score>bestStreak) store.set('channelStreak',bestStreak=score);
      }else if(hit) score++;
      feedback=hit?'+1':'MISS';
      if(!hit&&!calm) kick=.09;
      index++;
      showGates();
    }
    if(index>=total()){
      const best=Math.max(score,store.get('channelBest3D',0));
      store.set('channelBest3D',best);
      readout(score,`FINISH / BEST ${best} OF 20`);
    }else{
      readout(score,distance%64<16&&feedback?feedback:endless?`${Math.floor(distance)} M / BEST STREAK ${bestStreak}`:Math.floor(distance)+' M');
    }
  }
  function draw(rd,target){
    const ratio=target.width/target.height;
    if(camera.aspect!==ratio){
      camera.aspect=mirror.aspect=ratio;
      camera.updateProjectionMatrix();
      mirror.updateProjectionMatrix();
    }
    const scale=Math.min(.66,1024/Math.max(target.width,target.height));
    reflection.setSize(Math.max(1,Math.round(target.width*scale)),Math.max(1,Math.round(target.height*scale)));
    const place=flip=>{
      for(let i=index;i<Math.min(index+3,total());i++) placeGate(gateAt(i),flip);
      look.glow.value.forEach((g,i)=>gateAt(index+i)?g.copy(gateAt(index+i).position):g.set(0,2,1e4));
    };
    // Dips are mirrored in the reflection pass so the deck stays level with the walls.
    BEND.flip.value=-1;
    place(-1);
    deck.visible=false;
    rd.setRenderTarget(reflection);
    rd.clear();
    rd.render(scene,mirror);
    deck.visible=true;
    BEND.flip.value=1;
    place(1);
    rd.setRenderTarget(target);
    rd.clear();
    rd.render(scene,camera);
  }
  return {reset,update,cruise,draw,pulse,position:()=>[x,y,distance], next:()=>[...opening(index),(index+1)*64,pace]};
}
