import * as THREE from 'three';
import { World, P } from './city.js';
import { Beams, col, v3, rng } from './core.js';
import { crowd } from './people.js';

export const B1 = -24;
const Y = B1;
export const shafts = [[0,30,0,32],[0,-30,0,-32],[30,0,32,0],[-30,0,-32,0]];
for (const s of [-1,1]) for (const d of [-1,1])
  shafts.push([s*198,d*198,s*210,d*210]);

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

function hatch(scene,x,y,z,down) {
  const cyan='#39ffef';
  const disk=new THREE.Mesh(new THREE.CylinderGeometry(1.65,1.65,.05,36),new THREE.MeshBasicMaterial({color:'#081527'}));
  disk.position.set(x,y+.035,z);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(1.52,.085,8,48),new THREE.MeshBasicMaterial({color:cyan}));
  ring.rotation.x=Math.PI/2; ring.position.set(x,y+.1,z);
  scene.add(disk,ring);
  label(scene,down?'B1 / UNDERGROUND':'EXIT / STREET',x,y+3.2,z,4.5,cyan);
}

export function streetHatches(scene) {
  for(const [x,z] of shafts) hatch(scene,x,.15,z,true);
}

export function nearbyHatch(p,below) {
  return shafts.find(([x,z,u,v])=>Math.abs(p.y-(below?Y:.15))<2.5 &&
    Math.hypot(p.x-(below?u:x),p.z-(below?v:z))<3.6);
}

export function buildBasement() {
  const scene=new THREE.Scene(), world=new World(), root=new THREE.Group();
  scene.add(root); root.position.y=Y;
  scene.background=new THREE.Color('#031023');
  scene.fog=new THREE.FogExp2('#04182b',.023);
  world.base=()=>Y;
  world.box(0,0,780,610,Y+9,Y+11);
  const layout=document.createElement('canvas');
  layout.width=layout.height=900;
  const map=layout.getContext('2d');
  map.fillStyle='#051023'; map.fillRect(0,0,900,900);
  map.translate(450,450); map.scale(900/820,900/820);
  map.fillStyle='#35788b'; map.fillRect(-299,-215,598,430);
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
    if(i||j) wall(i*P,j*P,74,74);
  }
  for(const s of [-1,1]){
    wall(s*300,0,2,430);wall(0,s*216,598,2);
    for(const d of [-1,1]) wall(27*s,27*d,20,20);
  }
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
  block(0,9,0,610,.2,440,'#050915');
  block(0,0,-12,12,1,3,'#17152e');
  world.box(0,-12,12,3,Y,Y+1);
  block(0,.7,-10.47,12,.13,.1,pink);
  for(const s of [-1,1]){
    block(s*7.5,0,-12,2.4,5,2,'#050913');
    world.box(s*7.5,-12,2.4,2,Y,Y+5);
    for(let i=0;i<5;i++) block(s*7.5,.4+i,-10.95,2,.07,.1,'#bb237d');
  }
  const cube=new THREE.BoxGeometry();
  for(const [color,matrices] of batches){
    const mesh=new THREE.InstancedMesh(cube,new THREE.MeshBasicMaterial({color}),matrices.length);
    matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));
    root.add(mesh);
  }
  const beat={value:0}, clock={value:0};
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(610,440).rotateX(-Math.PI/2),
    new THREE.ShaderMaterial({
      uniforms:{beat,clock},
      vertexShader:`varying vec2 p;
        void main(){p=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`uniform float beat,clock;varying vec2 p;
        void main(){
          vec2 road=abs(mod(p,84.)-42.);
          float channel=min(road.x,road.y);
          float wave=sin(p.x*7.+clock*2.)*sin(p.y*8.-clock*3.);
          float dist=length(cameraPosition.xz-p);
          float glow=exp(-abs(channel-3.+wave*.16)*2.8);
          float grit=fract(sin(dot(floor(p*30.),vec2(22.7,73.4)))*4375.);
          vec3 c=vec3(.023,.061,.097)*(.65+.45*grit)+vec3(.03,.32,.42)*glow;
          float flow=sin(p.x*15.+wave+clock*2.)+cos(p.y*17.+wave-clock*3.);
          c+=vec3(.03,.105,.16)*(.64+.25*flow)*(1.-smoothstep(1.6,1.68,channel));
          float guide=exp(-abs(min(abs(p.x),abs(p.y))-5.+wave*.23)*1.5);
          c+=vec3(.45,.02,.14)*guide*(1.-smoothstep(40.,46.,max(abs(p.x),abs(p.y))));
          if(max(abs(p.x),abs(p.y))<17.){
            float sweep=.5+.5*sin(length(p)*1.5-beat*1.57);
            float tile=min(abs(fract(p.x*.5)-.5),abs(fract(p.y*.5)-.5));
            c=vec3(.045,.012,.08)+vec3(.48,.04,.32)*sweep*(.17+.7*exp(-tile*55.));
          }
          gl_FragColor=vec4(mix(c,vec3(.016,.094,.17),smoothstep(12.,72.,dist)),1.);
        }`
    }));
  root.add(floor);
  label(root,'SUMP / B1',0,5.6,-12,10,pink);
  map.fillStyle=pink;map.fillRect(-17,-17,34,34);
  for(const [,,x,z] of shafts){
    hatch(root,x,0,z,false);
    map.fillStyle='#5ffff4';map.beginPath();map.arc(x,z,6,0,Math.PI*2);map.fill();
  }
  const env={
    uCA:{value:col('#222144')},uCF:{value:col('#180829')},
    uPL:{value:[[-6,-6],[6,-6],[-7,7],[7,7]].map(([x,z])=>v3(x,Y+6,z))},
    uPC:{value:[pink,'#18caff','#7a41ff','#ef2357'].map(col)},
    uAim:{value:Array.from({length:4},()=>v3())},uBall:{value:v3()},uBallAmt:{value:0},uCP:{value:0},uBeat:beat
  };
  const people=crowd(97,{env,beat,seed:221}), random=rng(568);
  for(let i=0;i<97;i++){
    obj.position.set(i?(random()-.5)*24:0,0,i?random()*20-9:-13.8);
    obj.rotation.y=i?Math.PI+(random()-.5)*1.8:0;
    obj.scale.setScalar(.93+random()*.14);obj.updateMatrix();
    people.setMatrixAt(i,obj.matrix);people.userData.iA.setY(i,1+i%3);
  }
  root.add(people);
  const lasers=new Beams(32);
  scene.add(lasers.mesh);
  const origin=v3(),dir=v3();
  function update(t,b,calm){
    beat.value=b;clock.value=t;
    for(let i=0;i<4;i++){
      const a=b*.32+i*Math.PI/2;
      env.uPL.value[i].set(8*Math.cos(a),Y+5,8*Math.sin(a));
    }
    for(let i=0;i<32;i++){
      const side=i<16?-1:1, lane=(i%16-7.5)/8;
      origin.set(side*7.5,Y+5.1,-11);
      dir.set(-side*.36+lane*.57+.18*Math.sin(b*.29),-.1+.075*Math.sin(b*.33+lane*2+side),1).normalize();
      lasers.set(i,origin,dir,30,.045,.095,env.uPC.value[side<0?0:1],calm?.38:.84);
    }
    lasers.done();
  }
  return {scene,world,layout,env,update,y:Y,inside:p=>Math.max(Math.abs(p.x),Math.abs(p.z))<17};
}
