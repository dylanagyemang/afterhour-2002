import * as THREE from './assets/three.module.min.js';
const $=id=>document.getElementById(id);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
let seed=200207;function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}const rand=(a,b)=>a+(b-a)*rnd(),pick=a=>a[Math.floor(rnd()*a.length)];
const clubData=[
 {id:'garage',name:'MOTION',genre:'UK garage',bpm:132,track:'Late Connection',color:0x56f2d2,css:'#56f2d2',x:-22,z:-22,face:1,exitX:-22,exitZ:-3,desc:'2-step / deep garage'},
 {id:'dnb',name:'SUB:LEVEL',genre:'Drum & bass',bpm:174,track:'Underground Current',color:0xfc507d,css:'#fc507d',x:22,z:-22,face:1,exitX:22,exitZ:-3,desc:'Liquid / breakbeats'},
 {id:'trance',name:'ORBITAL',genre:'Trance / techno',bpm:138,track:'Phase Shift',color:0xae81ff,css:'#ae81ff',x:22,z:22,face:-1,exitX:22,exitZ:3,desc:'Progressive / four on the floor'}
];
let renderer;try{renderer=new THREE.WebGLRenderer({antialias:false,powerPreference:'high-performance',alpha:false});}
catch(e){$('error').classList.remove('hidden');$('error').textContent='This city requires WebGL. Enable hardware acceleration or try a different browser.';throw e;}
renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(.82);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.setClearColor(0x111423);$('view').appendChild(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x102d48);scene.fog=new THREE.FogExp2(0x16436f,.0046);
const camera=new THREE.PerspectiveCamera(72,innerWidth/innerHeight,.13,900);camera.rotation.order='YXZ';
const city=new THREE.Group();scene.add(city);const interiors={};let active=city;let current=null;let running=false,flight=false,high=false,soundOn=false,busy=false,near=null,yaw=0,pitch=.12;
const pos=new THREE.Vector3(0,2.05,14),vel=new THREE.Vector3(),keys={};
let cityReturn=null,drag=null,last=performance.now(),toastTimer=0;
const amb=new THREE.HemisphereLight(0x82b4e4,0x273c58,1.35);scene.add(amb);
const moonlight=new THREE.DirectionalLight(0x62a0dc,.55);moonlight.position.set(-35,80,40);scene.add(moonlight);
const mat=(c,options={})=>new THREE.MeshLambertMaterial({color:c,...options});
const flat=(c,options={})=>new THREE.MeshBasicMaterial({color:c,...options});
const M={asphalt:mat(0x161a2d),concrete:mat(0x33334a),curb:mat(0x505267),dark:mat(0x141a28),black:mat(0x080910),metal:mat(0x283144),brick:mat(0x302333),roof:mat(0x212538),glass:mat(0x153949),amber:flat(0xffb56a),white:flat(0xbbc8ce),cyan:flat(0x5cdff0),pink:flat(0xff437c),violet:flat(0xb68afa),green:flat(0x84e9b1),blue:flat(0x4a8cff),road:flat(0x7e7774),stripe:flat(0x5b697c),rail:mat(0x605b70),orange:flat(0xf99a5d)};
const geom=new THREE.BoxGeometry(1,1,1);const batchMap=new Map();const colliders=[];const animated=[];const venueGlows=[];
function box(g,x,y,z,w,h,d,m,ry=0,unique=false){
 if(unique||Array.isArray(m)){const o=new THREE.Mesh(geom,m);o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.y=ry;g.add(o);return o;}
 let bm=batchMap.get(g);if(!bm){bm=new Map();batchMap.set(g,bm)}let arr=bm.get(m);if(!arr){arr=[];bm.set(m,arr)}arr.push([x,y,z,w,h,d,ry]);return null;
}
function flush(){const dummy=new THREE.Object3D();for(const [g,bm] of batchMap)for(const [m,arr] of bm){const o=new THREE.InstancedMesh(geom,m,arr.length);arr.forEach((a,i)=>{dummy.position.set(a[0],a[1],a[2]);dummy.scale.set(a[3],a[4],a[5]);dummy.rotation.set(0,a[6],0);dummy.updateMatrix();o.setMatrixAt(i,dummy.matrix)});o.instanceMatrix.needsUpdate=true;g.add(o)}batchMap.clear()}
function canvasTex(w,h,paint,repeat=false){const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');paint(ctx,w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.magFilter=THREE.NearestFilter;t.minFilter=THREE.LinearMipmapLinearFilter;if(repeat){t.wrapS=t.wrapT=THREE.RepeatWrapping}return t}
const pavement=canvasTex(128,128,(c,w,h)=>{c.fillStyle='#363b4d';c.fillRect(0,0,w,h);for(let y=0;y<h;y+=32)for(let x=0;x<w;x+=32){c.fillStyle=pick(['#404453','#3a4051','#4a4b55','#373b4a']);c.fillRect(x+1,y+1,30,30)}for(let i=0;i<800;i++){c.fillStyle=rnd()<.5?'#101c2540':'#94a4b21c';c.fillRect(rand(0,w),rand(0,h),1,1)}},true);
const streetTex=canvasTex(128,128,(c,w,h)=>{c.fillStyle='#152636';c.fillRect(0,0,w,h);for(let i=0;i<3500;i++){c.fillStyle=pick(['#32435855','#0c102188','#34435533','#59636b22']);c.fillRect(rand(0,w),rand(0,h),rand(.5,2.5),rand(.5,1.8))}},true);streetTex.repeat.set(62,62);
function plane(g,x,y,z,w,h,m,rx=-Math.PI/2,ry=0){const o=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m);o.position.set(x,y,z);o.rotation.set(rx,ry,0);g.add(o);return o}
plane(city,0,-.03,0,740,740,flat(0x9bb8d3,{map:streetTex}));
const texSidewalk=pavement.clone();texSidewalk.repeat.set(7,7);const walkMat=flat(0x8eb0ce,{map:texSidewalk});
const glowTex=canvasTex(64,64,(c,w,h)=>{const gr=c.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,255,255,.9)');gr.addColorStop(.09,'rgba(255,255,255,.55)');gr.addColorStop(.3,'rgba(255,255,255,.16)');gr.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=gr;c.fillRect(0,0,w,h)});
function glow(g,x,y,z,color,s,opacity=.65){const o=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color,transparent:true,opacity,depthWrite:false,blending:THREE.AdditiveBlending}));o.position.set(x,y,z);o.scale.set(s,s,1);g.add(o);return o}
const reflectTex=canvasTex(64,128,(c,w,h)=>{let grad=c.createLinearGradient(0,0,0,h);grad.addColorStop(0,'#ffffff00');grad.addColorStop(.34,'#ffffff44');grad.addColorStop(.5,'#ffffffb0');grad.addColorStop(.65,'#ffffff44');grad.addColorStop(1,'#ffffff00');for(let i=0;i<50;i++){c.fillStyle=grad;let x=rand(10,50);c.fillRect(x,rand(0,18),rand(1,4),rand(50,125))}});
function reflection(g,x,z,c,w=6,l=13,rot=0){const o=plane(g,x,.022,z,w,l,flat(c,{map:reflectTex,transparent:true,opacity:.6,depthWrite:false,blending:THREE.AdditiveBlending}));o.rotation.z=rot;return o}
const signs=[];
function sign(g,x,y,z,w,h,label,sub,col=0x88f6ff,face=1,bg='#090d19',font='bold'){
 const color='#'+col.toString(16).padStart(6,'0');const tx=canvasTex(512,128,(c,W,H)=>{c.fillStyle=bg;c.fillRect(0,0,W,H);c.strokeStyle=color;c.lineWidth=3;c.strokeRect(3,3,W-6,H-6);c.shadowColor=color;c.shadowBlur=11;c.fillStyle=color;c.textAlign='center';const size=Math.min(sub?59:77,Math.floor(455/(label.length*.58)));c.font=font+' '+size+'px Arial';c.fillText(label,W/2,sub?64:87);c.shadowBlur=0;if(sub){c.font='21px monospace';c.fillStyle='#b2bbcf';c.fillText(sub,W/2,104)}},false);const m=flat(0xffffff,{map:tx,side:THREE.DoubleSide});const o=plane(g,x,y,z,w,h,m,0);o.rotation.y=face===1?0:Math.PI;signs.push(o);return o
}
function verticalSign(g,x,y,z,w,h,label,col,ry=0){const color='#'+col.toString(16).padStart(6,'0');const t=canvasTex(64,256,(c,W,H)=>{c.fillStyle='#101029';c.fillRect(0,0,W,H);c.strokeStyle=color;c.lineWidth=2;c.strokeRect(2,2,W-4,H-4);c.fillStyle=color;c.font='bold 31px monospace';c.textAlign='center';c.shadowColor=color;c.shadowBlur=5;const aa=label.split('');aa.forEach((a,i)=>c.fillText(a,W/2,((i+1)*H/(aa.length+1))+11))});let o=plane(g,x,y,z,w,h,flat(0xffffff,{map:t,side:THREE.DoubleSide}),0);o.rotation.y=ry;return o}
const facadeCache=new Map();
function facade(rows,cols,kind=0,variant=0){
 rows=Math.max(2,rows>18?Math.round(rows/5)*5:Math.round(rows));cols=Math.max(2,Math.round(cols/2)*2);const key=[rows,cols,kind,variant].join(':');if(facadeCache.has(key))return facadeCache.get(key);
 const w=128,h=rows>24?512:rows>12?256:128;
 const t=canvasTex(w,h,(c,W,H)=>{
 const bases=['#142c3e','#182c3f','#122235','#253745','#203741','#192d37'];const base=bases[kind%bases.length];c.fillStyle=base;c.fillRect(0,0,W,H);
 const cw=W/cols,ch=H/rows;
 // alternating concrete/steel spandrels, narrow window dividers, office blinds.
 for(let y=0;y<rows;y++){let Y=y*ch;c.fillStyle=y%7===0?'#2b4658':'#0b1c2a';c.fillRect(0,Y+ch*.86,W,Math.max(1,ch*.12));for(let x=0;x<cols;x++){
  const X=x*cw;const a=(variant*.193+y*.381+x*.627)%1;const inset=kind===2?.09:kind===1?.19:.13;
  c.fillStyle='#0a1e2d';c.fillRect(X+cw*inset,Y+ch*.16,cw*(1-2*inset),ch*.66);
  if(rnd()<(kind===0?.62:kind===3?.44:.46)){
   const bright=rand(.55,1.0),tint=pick(['#a2efff','#64cde9','#57a9db','#bfdaf2','#9beaf0','#388bb7','#7abfdc','#d4edee']);
   c.globalAlpha=bright;c.fillStyle=tint;c.fillRect(X+cw*(inset+.035),Y+ch*.20,cw*(1-2*inset-.07),ch*.55);c.globalAlpha=1;
   c.fillStyle='#153247b0';c.fillRect(X+cw*.50,Y+ch*.19,Math.max(.7,cw*.035),ch*.59);if(rnd()<.35){c.fillStyle='#365467a0';c.fillRect(X+cw*(inset+.02),Y+ch*.23,cw*(1-2*inset-.04),ch*.13);}
  } else if(rnd()<.50){c.fillStyle='#1b3749';c.fillRect(X+cw*inset,Y+ch*.18,cw*(1-2*inset),ch*.62);}
  c.fillStyle='#34506675';c.fillRect(X+cw*.04,Y,Math.max(1,cw*.045),ch*.97);
  c.fillStyle='#182f4190';c.fillRect(X+cw*inset,Y+ch*.78,cw*(1-2*inset),Math.max(1,ch*.055));
 }
 }
 for(let i=0;i<Math.min(3500,rows*cols*3);i++){c.fillStyle=pick(['#071c2b22','#53738515','#7abacf13']);c.fillRect(rand(0,W),rand(0,H),rand(1,3),rand(1,5))}
 });t.magFilter=THREE.LinearFilter;t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());const m=flat(0xd7f6ff,{map:t});facadeCache.set(key,m);return m;
}
function facadeSides(w,d,h,kind=0){const floors=Math.round(h/3.1),v=Math.floor(rnd()*3);const mx=facade(floors,Math.round(d/2.6),kind,v),mz=facade(floors,Math.round(w/2.6),kind,(v+1)%3);return [mx,mx,M.roof,M.dark,mz,mz]}
const towerMats=Array.from({length:12},(_,i)=>facade(35+i*2,8+i%5,i%6,i%3));
const blockCenters=[-110,-66,-22,22,66,110];const shops=['24H MART','NET CAFE','RECORDS','KARAOKE','VIDEO','ARCADE','VINYL','RAMEN','COMPACT DISC','HOTEL','TELECOM','CINEMA','PHOTOS','MINIDISC','NOODLES','ELECTRONICS','INTERNET','TAXI','LAUNDRETTE'];
const signCols=[0x30b5ff,0x5ae5fc,0x72b2ff,0x8b93ff,0x8ad0de,0xe071b9];
const beaconMaterial=flat(0xfa547d),antennaMaterial=mat(0x304554);
function rooftop(g,x,z,w,d,h){
 const base=h+.7;box(g,x,base+1.1,z,w*.45,2.2,d*.43,M.dark);box(g,x,base+2.3,z,w*.47,.2,d*.46,M.metal);
 for(let i=0;i<3;i++){const xx=x+(i-1)*w*.21,zz=z-d*.26;box(g,xx,base+.65,zz,2.15,1.3,2.2,M.metal);box(g,xx,base+1.4,zz,2.25,.12,2.25,M.roof);for(let a=0;a<4;a++)box(g,xx-.76+a*.5,base+.68,zz+1.12,.12,.94,.08,M.dark)}
 for(const dx of [-1,1])for(const dz of [-1,1]){box(g,x+dx*w*.44,base+.3,z+dz*d*.44,.18,.6,.18,M.metal);box(g,x+dx*w*.44,base+.67,z+dz*d*.44,.23,.13,.23,beaconMaterial)}
 const mh=rand(3,12);box(g,x,base+2.4+mh/2,z,.14,mh,.14,antennaMaterial);box(g,x,base+2.4+mh,z,.25,.15,.25,beaconMaterial);glow(g,x,base+2.4+mh,z,0xf15485,1.9,.35);
}
function addBuilding(x,z,w,d,h,detail=true){
 const col=pick(signCols),facemats=facadeSides(w,d,h,Math.floor(rand(0,6)));box(city,x,h/2+.25,z,w,h,d,facemats);colliders.push({x,z,w,d,h:h+.25});
 box(city,x,h+.4,z,w+.35,.5,d+.35,M.dark);
 if(h>37){for(const yy of [h*.33,h*.66]){box(city,x,yy,z,w+.12,.45,d+.12,M.metal);}for(const dx of [-1,1])for(const dz of [-1,1])box(city,x+dx*(w/2-.13),h/2,z+dz*(d/2-.13),.28,h,.28,M.metal);}
 if(detail){
  const side=pick([-1,1]); const a=x+side*(w/2+.13),cc=pick(signCols);
  const sideLogo=sign(city,a,3.8,z,Math.min(10,d*.8),1.48,pick(shops),'',cc,1);sideLogo.rotation.y=side*Math.PI/2;
  for(let q=0;q<3;q++)box(city,a+side*.03,1.5,z+(q-1)*d/3,.18,2.3,d/3*.83,M.glass);
  box(city,x,h+.84,z,w*.8,.19,d*.8,pick([M.metal,M.rail,M.roof]));
 }if(detail){box(city,x,h+.8,z,w*.65,1,d*.6,M.roof);if(rnd()<.4){box(city,x,h+3,z,.13,4.4,.13,M.metal);box(city,x,h+5.2,z,.28,.2,.28,M.pink);}}
 if(h>14&&h<44){for(let k=1;k<Math.min(7,h/4);k++){const y=k*3.65+.55;box(city,x,y,z+d/2+.13,w+.15,.16,1.05,M.metal);for(let j=0;j<Math.floor(w/4.5);j++){let X=x-w/2+2.3+j*4.5;box(city,X,y+.55,z+d/2+.53,2.55,.09,.09,M.rail);box(city,X-1.2,y+.32,z+d/2+.53,.06,.7,.06,M.metal);box(city,X+1.2,y+.32,z+d/2+.53,.06,.7,.06,M.metal)}}}
 const n=Math.floor(rand(2,5));for(let i=0;i<n;i++){let X=x-w/2+w*(i+.5)/n;box(city,X,1.55,z+d/2+.07,w/n*.82,2.4,.15,M.glass);if(rnd()<.5)box(city,X,.9,z+d/2+.16,w/n*.65,.08,.1,pick([M.amber,M.cyan,M.violet]))}
 if(detail&&rnd()<.8){const word=pick(shops);sign(city,x,3.7,z+d/2+.21,Math.min(w*.9,12),1.65,word,rnd()<.45?'OPEN ALL NIGHT':'',col);glow(city,x,3.7,z+d/2+.4,col,5,.24);reflection(city,x,z+d/2+4,col,4,7)}
 if(detail&&rnd()<.33){verticalSign(city,x+w/2+.25,rand(5,h*.63+5),z+d/2+.28,1.25,5.6,pick(['HOTEL','VIDEO','NET','NIGHT','CAFE']),col);glow(city,x+w/2,6,z+d/2+1,col,4,.25)}
}
function clubExterior(cl){
 const {x,z,face,color,name,genre}=cl,d=29,w=29,h=10.3;const wall=mat(cl.id==='dnb'?0x202b3c:0x223243),edge=flat(new THREE.Color(color).multiplyScalar(.58));
 box(city,x,h/2+.16,z,w,h,d,wall);colliders.push({x,z,w,d,h:h+.3});
 const front=z+face*d/2;
 // Ribbed façade, side marquees and poster frames.
 for(const side of [-1,1]){
  const sx=x+side*(w/2+.11);for(let i=0;i<8;i++){let zz=z-d/2+1.8+i*3.6;
   box(city,sx,5.2,zz,.16,9.4,.26,M.metal);box(city,sx+side*.06,3,zz,.12,2.65,2.7,M.glass);
  }
  box(city,sx+side*.08,5.7,z,.19,.18,d,edge);box(city,sx+side*.08,1,z,.19,.1,d,edge);
  const sideSign=sign(city,sx+side*.23,7.3,z,15,3.05,name,genre.toUpperCase(),color,1);sideSign.rotation.y=side*Math.PI/2;
  const ad=sign(city,sx+side*.24,2.7,z-6,4.5,2.1,'TONIGHT',cl.id==='garage'?'2-STEP SESSIONS':cl.id==='dnb'?'BASS SESSIONS':'LATE TRANSMISSION',color,1);ad.rotation.y=side*Math.PI/2;
  glow(city,sx+side*.72,6.8,z,color,10,.24);reflection(city,sx+side*5.5,z,color,7,17,Math.PI/2);
 }
 const stripY=10.5;box(city,x,stripY,front+face*.12,w+.2,.12,.28,edge);
 reflection(city,x,front+face*8,color,13,13);const l=new THREE.PointLight(color,17,23,1.2);l.position.set(x,5,front+face*3);city.add(l);
 box(city,x,h+.4,z,w+.65,.65,d+.65,M.dark);box(city,x,5.7,front+face*.25,w+.5,.28,.8,edge);box(city,x,2.3,front+face*.19,6.8,4.3,.38,M.black);
 box(city,x-3.6,2.25,front+face*.55,.18,4.5,.33,edge);box(city,x+3.6,2.25,front+face*.55,.18,4.5,.33,edge);box(city,x,4.43,front+face*.55,7.4,.18,.33,edge);
 box(city,x,2.1,front+face*.43,3.45,3.8,.18,mat(0x111725));box(city,x,2,front+face*.55,.075,3.8,.11,edge);box(city,x-1.4,1.4,front+face*.58,.15,.7,.15,M.white);box(city,x+1.4,1.4,front+face*.58,.15,.7,.15,M.white);
 sign(city,x,7.5,front+face*.44,21,4.4,name,genre.toUpperCase()+'  /  02:00 — DAWN',color,face,'#090c18','italic bold');
 sign(city,x,3.75,front+face*.6,6.2,1,'ENTRANCE','',color,face);
 let glowO=glow(city,x,7.5,front+face*.8,color,14,.36);venueGlows.push(glowO);glow(city,x,2.5,front+face*1,color,8,.32);reflection(city,x,front+face*4,color,10,13);
 for(const s of [-1,1]){box(city,x+s*10.2,2.35,front+face*.29,5.1,3.8,.3,M.black);sign(city,x+s*10.2,2.55,front+face*.51,4.5,2.65,cl.id==='garage'?'2 STEP':cl.id==='dnb'?'BASSLINE':'PROGRESSIVE',s===1?'EVERY NIGHT':'NO COVER',color,face);box(city,x+s*14.1,6.1,front+face*.37,.2,8.6,.4,edge);}
 // industrial canopy and roof plant
 box(city,x,4.95,front+face*1.5,8.5,.22,2.8,M.metal);for(let i=0;i<3;i++)box(city,x+(i-1)*2.5,4.8,front+face*2.3,1.4,.09,.12,edge);
 for(let i=0;i<3;i++){box(city,x+(i-1)*6,11.2,z,3.8,1.6,4,M.metal);box(city,x+(i-1)*6,12.1,z,3.6,.09,3.5,M.roof)}
 const height=cl.id==='garage'?98:cl.id==='dnb'?127:66,tx=x+(cl.id==='garage'?-2:2),tz=z-face*3,tw=cl.id==='dnb'?22:21,td=19;
 box(city,tx,12+height/2,tz,tw,height,td,facadeSides(tw,td,height,cl.id==='dnb'?1:0));colliders.push({x:tx,z:tz,w:tw,d:td,h:height+12.5});
 box(city,tx,12+height+.45,tz,tw+.35,.7,td+.35,M.metal);
 for(let y=34;y<12+height-6;y+=23)box(city,tx,y,tz,tw+.3,.4,td+.3,M.metal);
 rooftop(city,tx,tz,tw,td,height+12);
 
}
const parkTrees=new THREE.Group();city.add(parkTrees);
const bark=mat(0x263b45),leavesMat=mat(0xb2c7ec),leafGeo=new THREE.IcosahedronGeometry(1,1),leafInstances=[],branchData=[];const branchGeo=new THREE.CylinderGeometry(.62,1,1,7);
function branch(from,to,rad){const d=to.clone().sub(from),center=from.clone().add(to).multiplyScalar(.5);branchData.push({p:center,q:new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize()),s:new THREE.Vector3(rad,d.length(),rad)})}
function tree(x,z,size=1){const origin=new THREE.Vector3(x,.28,z),top=new THREE.Vector3(x+rand(-.4,.4)*size,7.2*size,z+rand(-.4,.4)*size);branch(origin,top,.34*size);
 for(let i=0;i<7;i++){const a=i*Math.PI*2/7+rand(-.4,.4),h=rand(3.1,5.9)*size,r=rand(2.1,3.9)*size,p0=new THREE.Vector3(x,h,z),p1=new THREE.Vector3(x+Math.cos(a)*r,h+rand(1.4,2.8)*size,z+Math.sin(a)*r);branch(p0,p1,.12*size);
 for(let j=0;j<3;j++){let p2=p1.clone().add(new THREE.Vector3(rand(-1.8,1.8)*size,rand(-.2,1.6)*size,rand(-1.9,1.9)*size));branch(p1,p2,.055*size);for(let k=0;k<4;k++){let p=p2.clone().add(new THREE.Vector3(rand(-.8,.8)*size,rand(-.5,.9)*size,rand(-.8,.8)*size));leafInstances.push({p,s:new THREE.Vector3(rand(.75,1.5)*size,rand(.37,.86)*size,rand(.65,1.5)*size),c:pick([0x356c96,0x254c7d,0x4677a7,0x275a83,0x526aa6])})}}}
}
const benchWood=mat(0x32404a);
function bench(x,z,ry=0){const g=new THREE.Group();g.position.set(x,.25,z);g.rotation.y=ry;city.add(g);for(let i=0;i<4;i++){box(g,0,.57,-.37+i*.24,2.05,.09,.18,benchWood);box(g,0,.86+i*.15,-.55,2.05,.10,.10,benchWood);}
 for(const x of [-.81,.81]){box(g,x,.27,0,.1,.55,.76,M.metal);box(g,x,.88,-.46,.1,.78,.1,M.metal);box(g,x,.85,0,.12,.09,1.0,M.metal);}
}
function parkLight(x,z){box(city,x,2.0,z,.11,4,.11,M.metal);const l=new THREE.Mesh(new THREE.SphereGeometry(.28,9,6),flat(0x92e8ff));l.position.set(x,4.05,z);city.add(l);glow(city,x,4.05,z,0x219fff,7.8,.85);reflection(city,x,z,0x198bff,5,8)}
function buildPark(x,z){
 const lawn=mat(0x163831);box(city,x,.27,z,31,.20,31,lawn);
 box(city,x,.39,z,7.2,.18,30.5,walkMat);box(city,x,.39,z,30.5,.18,6.5,walkMat);
 const path=walkMat;
 for(const dx of [-1,1])for(const dz of [-1,1]){
  const X=x+dx*10.5,Z=z+dz*10.5;box(city,X,.37,Z,9.2,.20,9.2,lawn);box(city,x+dx*5.4,.46,Z,.16,.12,9.5,M.curb);box(city,X,.46,z+dz*5.2,9.5,.12,.15,M.curb);
  tree(X+dx*1.5,Z+dz*.7,.86);tree(X-dx*3,Z-dz*2,.67);bench(x+dx*5.0,Z-dz*.7,dx*Math.PI/2);bench(X,z+dz*5.0,dz===1?Math.PI:0);parkLight(x+dx*3.8,z+dz*9);
 }
 const fountainBase=mat(0x274659);const stone=new THREE.Mesh(new THREE.CylinderGeometry(3.1,3.5,.58,16),fountainBase);stone.position.set(x,.63,z);city.add(stone);const water=new THREE.Mesh(new THREE.CylinderGeometry(2.82,2.82,.06,24),flat(0x19577c));water.position.set(x,.97,z);city.add(water);const stem=new THREE.Mesh(new THREE.CylinderGeometry(.22,.58,1.9,8),fountainBase);stem.position.set(x,1.84,z);city.add(stem);
 const jet=new THREE.Mesh(new THREE.ConeGeometry(.74,2.7,10,1,true),flat(0x8adcff,{transparent:true,opacity:.28,side:THREE.DoubleSide,depthWrite:false}));jet.position.set(x,2.1,z);city.add(jet);glow(city,x,1.8,z,0x338dff,9,.52);
 sign(city,x,2.7,z-15.5,7,1.3,'BLUE HOUR PARK','PUBLIC GARDEN',0x8cd4ff,1);
 // Small leaf litter and blue ground pools
 for(let i=0;i<75;i++){const xx=x+rand(-14,14),zz=z+rand(-14,14);box(city,xx,.50,zz,rand(.07,.21),.025,rand(.09,.28),pick([M.glass,M.metal,M.road]),rand(0,6.28))}
}
for(const x of blockCenters)for(const z of blockCenters){
 box(city,x,.1,z,34,.22,34,walkMat);box(city,x,.19,z+17,34,.18,.25,M.curb);box(city,x,.19,z-17,34,.18,.25,M.curb);box(city,x+17,.19,z,.25,.18,34,M.curb);box(city,x-17,.19,z,.25,.18,34,M.curb);
 const cl=clubData.find(a=>a.x===x&&a.z===z);if(cl){clubExterior(cl);continue}
 if(x===-22&&z===22){ buildPark(x,z);continue }
 if(x===-22&&z===66){addBuilding(x,z,28,27,124,true);continue}
 if(Math.abs(x)>85||Math.abs(z)>85){const h=rand(49,172);addBuilding(x,z,rand(23,30),rand(23,30),h,true);continue}
 // middle blocks mix of smaller shops and towers
 if(rnd()<.65){const h=rand(48,138);addBuilding(x,z,rand(24,31),rand(24,31),h);}
 else{for(const dx of [-8,8])for(const dz of [-8,8])addBuilding(x+dx,z+dz,rand(12,15),rand(12,15),rand(11,58),true)}
}
const branchMesh=new THREE.InstancedMesh(branchGeo,bark,branchData.length);const objTmp=new THREE.Object3D();
 branchData.forEach((b,i)=>{objTmp.position.copy(b.p);objTmp.quaternion.copy(b.q);objTmp.scale.copy(b.s);objTmp.updateMatrix();branchMesh.setMatrixAt(i,objTmp.matrix)});parkTrees.add(branchMesh);
 const leafMesh=new THREE.InstancedMesh(leafGeo,leavesMat,leafInstances.length);leafInstances.forEach((b,i)=>{objTmp.position.copy(b.p);objTmp.rotation.set(rand(-1,1),rand(0,6.28),rand(-1,1));objTmp.scale.copy(b.s);objTmp.updateMatrix();leafMesh.setMatrixAt(i,objTmp.matrix);leafMesh.setColorAt(i,new THREE.Color(b.c))});parkTrees.add(leafMesh);
const intersections=[-132,-88,-44,0,44,88,132];
for(const r of intersections){
 for(let a=-147;a<147;a+=8){if(intersections.some(c=>Math.abs(a-c)<8))continue;box(city,r,.015,a,.14,.025,3,M.road);box(city,a,.015,r,3,.025,.14,M.road);}
 for(const b of intersections)if(Math.abs(r)<140&&Math.abs(b)<140){for(let j=-3;j<=3;j++){
 box(city,r+j*1.04,.025,b+6.5,.62,.028,2.5,M.stripe);box(city,r+6.5,.025,b+j*1.04,2.5,.028,.62,M.stripe);
 }}
}
function lamp(x,z,rx=1){box(city,x,3.1,z,.17,6.2,.17,M.metal);box(city,x+rx*.9,6.15,z,1.9,.16,.18,M.metal);box(city,x+rx*1.7,6.02,z,.72,.16,.45,M.white);glow(city,x+rx*1.7,6,z,0x2f9cff,10,.62);glow(city,x+rx*1.7,6,z,0x9deaff,2.8,.68);reflection(city,x+rx*1.7,z,0x439bef,5.2,13)}
for(const r of [-88,-44,0,44,88])for(let a=-124;a<=124;a+=23){lamp(r+5.5,a,-1);if(r!==0)lamp(a,r-5.5,1)}
for(const [x,z] of [[-5,9],[5,-12],[-7,-35],[6,34],[-22,23],[-42,-3],[43,-3]]){const l=new THREE.PointLight(0x368bff,19,20,1.25);l.position.set(x,5.5,z);city.add(l)}
// Wider damp-pavement pools soften the street from a distance.
const poolTex=canvasTex(64,64,(c,W,H)=>{const gr=c.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(200,235,255,.43)');gr.addColorStop(.26,'rgba(150,210,255,.17)');gr.addColorStop(1,'rgba(100,170,255,0)');c.fillStyle=gr;c.fillRect(0,0,W,H);for(let i=0;i<80;i++){c.fillStyle='rgba(100,140,175,.06)';c.fillRect(rand(0,64),rand(0,64),rand(1,4),1)}});
const poolMat=flat(0x529dff,{map:poolTex,transparent:true,opacity:.58,depthWrite:false,blending:THREE.AdditiveBlending});for(const x of [-88,-44,0,44,88])for(let z=-125;z<130;z+=19)plane(city,x+rand(-3,3),.028,z,8.4,14,poolMat);
// shopfront props and sidewalk furniture
function vending(x,z,ry=0){box(city,x,1.35,z,1.35,2.5,.85,M.metal,ry);box(city,x,1.7,z+.45,1.11,1.35,.09,M.cyan,ry);for(let r=0;r<3;r++)for(let c=0;c<4;c++)box(city,x-.42+c*.28,1.15+r*.42,z+.52,.19,.3,.07,pick([M.pink,M.amber,M.violet,M.green]));box(city,x,.42,z+.5,.86,.22,.1,M.black);glow(city,x,1.6,z+.5,0x64d8f4,2,.3)}
for(const x of blockCenters)for(const z of blockCenters)if(rnd()<.75){vending(x+rand(-12,12),z+16);box(city,x+13,.75,z+15,1.1,1.1,.7,M.metal);box(city,x+13,1.35,z+15,1.18,.18,.8,M.dark);}
function car(x,z,col,ry=0){const g=new THREE.Group();g.position.set(x,.0,z);g.rotation.y=ry;city.add(g);box(g,0,.7,0,2.05,.7,4.4,mat(col));box(g,0,1.25,-.1,1.58,.65,2.5,M.glass);box(g,0,1.6,-.1,1.45,.08,2.4,mat(col));for(let a of [-1,1])for(let b of [-1,1]){box(g,a*1.03,.45,b*1.4,.35,.64,.79,M.black);box(g,a*.65,.75,2.21,.42,.18,.06,M.white);box(g,a*.65,.74,-2.21,.48,.19,.06,M.pink);};glow(g,-.66,.77,2.4,0xeaf5ff,2,.35);glow(g,.66,.77,2.4,0xeaf5ff,2,.35);if(rnd()<.5){box(g,0,1.72,0,.65,.18,.45,M.amber)}}
for(let i=0;i<22;i++){let r=pick([-88,-44,0,44,88]);let a=rand(-124,124);if(Math.abs(a)<35&&r===0)continue;car(r+pick([-3.3,3.3]),a,pick([0x8e435a,0xbbb8b2,0x343d55,0x73786e,0x9a8056]),rnd()<.5?0:Math.PI)}
// Meandering elevated metro line on the north side.
for(let x=-152;x<=152;x+=12){box(city,x,6.8,-44,1.1,13.4,1.1,M.metal);box(city,x,12.5,-44,3.8,.6,5.9,M.metal);box(city,x,13.45,-44,12.05,.8,6.1,M.dark);box(city,x,14.03,-46.45,12,.22,.18,M.rail);box(city,x,14.03,-41.55,12,.22,.18,M.rail);for(let j=0;j<4;j++)box(city,x-4.5+j*3,13.9,-44,.25,.17,5.5,M.rail);}
const train=new THREE.Group();city.add(train);for(let n=0;n<4;n++){const x=n*12;box(train,x,15.7,-44,11.65,3.05,4.1,M.metal);box(train,x,15.35,-41.91,11.2,.22,.09,M.cyan);box(train,x,15.35,-46.09,11.2,.22,.09,M.cyan);for(let j=0;j<6;j++){for(const s of [-1,1])box(train,x-4.7+j*1.86,16.1,-44+s*2.07,1.55,.95,.12,flat(0xa3bac3))}box(train,x,17.3,-44,10.6,.2,3.5,M.dark);}
animated.push(t=>{train.position.x=((t*9+115)%330)-180});
// A layered skyline of further towers. All are original fictional architecture.
const skylineBillboards=[
 {x:-22,z:-22,y:65,tw:21,td:19,face:1,label:'MOTION FM',sub:'NIGHT FREQUENCIES',color:0x51caff},
 {x:24,z:-25,y:94,tw:22,td:19,face:1,label:'VIRTUAL / 02',sub:'DIGITAL LIFE',color:0x78a6ff},
 {x:66,z:-110,y:68,tw:22,td:21,face:1,label:'AIRWAVE',sub:'CONNECTED AFTER DARK',color:0x5ea8ff}
];
function adPanel(g,x,y,z,w,h,label,sub,col,angle=0,kind=0){
 const hex='#'+col.toString(16).padStart(6,'0');
 const t=canvasTex(512,256,(c,W,H)=>{
  const gradient=c.createLinearGradient(0,H,W,0);gradient.addColorStop(0,'#06182f');gradient.addColorStop(.58,hex);gradient.addColorStop(1,'#c1eaff');c.fillStyle=gradient;c.fillRect(0,0,W,H);
  c.fillStyle='#ffffff55';for(let j=0;j<11;j++){c.beginPath();c.moveTo(0,j*29);c.lineTo(W,j*29-200);c.lineTo(W,j*29-190);c.lineTo(0,j*29+10);c.fill()}
  if(kind%2===0){c.save();c.translate(W*.76,H*.49);c.rotate(-.23);c.fillStyle='#101a33';c.fillRect(-42,-72,84,144);c.fillStyle='#b5eafa';c.fillRect(-32,-58,64,66);c.fillStyle='#417991';for(let j=0;j<4;j++)for(let k=0;k<3;k++)c.fillRect(-26+k*22,20+j*13,12,7);c.restore()}
  else{c.strokeStyle='#e0f8ffb0';c.lineWidth=7;for(let j=0;j<6;j++){c.beginPath();c.ellipse(W*.77,H*.5,37+j*16,17+j*9,-.22,0,6.28);c.stroke()}}
  c.fillStyle='#091c36a8';c.fillRect(0,0,W*.57,H);c.font='italic bold 52px Arial';c.fillStyle='#e5f7ff';c.textAlign='left';c.fillText(label,23,105,W*.54);c.font='bold 22px monospace';c.fillText(sub,24,147,W*.54);c.font='17px monospace';c.fillText('AFTERHOUR NETWORK',24,215,W*.54);c.strokeStyle='#b1e4ff';c.lineWidth=3;c.strokeRect(3,3,W-6,H-6);
 });const m=flat(0xe5f7ff,{map:t,side:THREE.DoubleSide});const o=plane(g,x,y,z,w,h,m,0);o.rotation.y=angle;glow(g,x,y,z+.35,col,Math.max(w,h)*1.5,.18);return o;
}
for(const b of skylineBillboards){adPanel(city,b.x,b.y,b.z+b.td/2+1.0,b.tw*.84,b.tw*.42,b.label,b.sub,b.color,0,b.y%2)}
// Central high-rise street-scale and elevated illuminated advertising.
adPanel(city,-37.0,24,-68,10.6,6.3,'NET/2002','24 HOUR ACCESS',0x70baff,Math.PI/2,1);
adPanel(city,38.5,31,-73.4,12.5,7,'SONIC','MINIDISC SYSTEM',0x5294ff,-Math.PI/2,0);
adPanel(city,-64,47,-49,16,8,'FUTURE FM','ALL NIGHT RADIO',0x5ba7ff,0,1);
for(let i=0;i<56;i++){const a=i/56*Math.PI*2,r=rand(178,222),x=Math.sin(a)*r,z=Math.cos(a)*r,h=rand(68,213),w=rand(14,31),d=rand(15,31);box(city,x,h/2,z,w,h,d,facadeSides(w,d,h,i%6));box(city,x,h+.5,z,w+.3,1,d+.3,M.metal);if(i%3===0)rooftop(city,x,z,w,d,h);else{box(city,x,h+2,z,w*.63,4,d*.6,M.roof);box(city,x,h+4.3,z,.16,.6,.16,beaconMaterial)}}
for(let i=0;i<64;i++){const a=i/64*Math.PI*2,r=rand(270,340),x=Math.sin(a)*r,z=Math.cos(a)*r,h=rand(70,247),w=rand(15,37),d=rand(15,31);box(city,x,h/2,z,w,h,d,facadeSides(w,d,h,i%6));if(i%4===0)box(city,x,h+2,z,.25,4,.25,M.pink)}
// One stepped, antenna-topped tower marks the central skyline.
const lx=-55,lz=-156;let base=0;for(const [w,d,h] of [[38,35,126],[31,28,36],[22,20,26],[13,11,14]]){box(city,lx,base+h/2,lz,w,h,d,facadeSides(w,d,h,2));base+=h;box(city,lx,base+.22,lz,w+.4,.44,d+.4,M.metal)}box(city,lx,base+11,lz,1.1,22,1.1,M.metal);box(city,lx,base+22.2,lz,.42,.4,.42,beaconMaterial);glow(city,lx,base+22.2,lz,0xee5d87,5,.45);
// Rooftop observation terrace: floating can bring the visitor here instantly.
const deckX=-22,deckZ=62,deckH=126.3;box(city,deckX,deckH-.4,deckZ,15,.8,9,M.roof);
for(const dx of [-1,1]){box(city,deckX+dx*7.4,deckH+.62,deckZ,.13,1.24,9,M.rail);box(city,deckX+dx*6.75,deckH+.65,deckZ+2.5,1.1,1.3,1.5,M.dark)}
box(city,deckX,deckH+.6,deckZ-4.45,15,1.2,.12,M.rail);box(city,deckX,deckH+.6,deckZ+4.45,15,1.2,.12,M.rail);
for(let i=0;i<3;i++){box(city,deckX-4+i*4,deckH+.45,deckZ+3,1.8,.9,1.5,M.metal);for(let j=0;j<5;j++)box(city,deckX-4+i*4-.7+j*.35,deckH+.43,deckZ+2.23,.09,.67,.07,M.dark)}
// Low cloud and diffuse blue scatter hang between street corridors.
const hazeTex=canvasTex(128,64,(c,W,H)=>{const grad=c.createRadialGradient(W/2,H/2,0,W/2,H/2,W/2);grad.addColorStop(0,'rgba(60,135,220,.25)');grad.addColorStop(.4,'rgba(40,98,180,.10)');grad.addColorStop(1,'rgba(40,90,170,0)');c.scale(1,.5);const g=c.createRadialGradient(64,64,0,64,64,63);g.addColorStop(0,'rgba(100,160,255,.32)');g.addColorStop(.4,'rgba(100,160,255,.12)');g.addColorStop(1,'rgba(100,160,255,0)');c.fillStyle=g;c.fillRect(0,0,128,128)});
const haze=[];for(let i=0;i<33;i++){const X=pick([-132,-88,-44,0,44,88,132]),Z=rand(-145,145);const a=new THREE.Sprite(new THREE.SpriteMaterial({map:hazeTex,color:0x357bbd,transparent:true,opacity:rand(.33,.65),depthWrite:false,blending:THREE.AdditiveBlending}));a.position.set(X,rand(3,14),Z);a.scale.set(rand(32,78),rand(9,25),1);city.add(a);haze.push({a,x:X,z:Z,phase:rnd()*6})}
const sky=new THREE.Mesh(new THREE.SphereGeometry(650,28,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{top:{value:new THREE.Color(0x041c2d)},bottom:{value:new THREE.Color(0x225182)}},vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;uniform vec3 top;uniform vec3 bottom;void main(){float t=smoothstep(-0.15,0.78,normalize(p).y);gl_FragColor=vec4(mix(bottom,top,t),1.);}'}));sky.renderOrder=-10;city.add(sky);
// Nearby rain follows the viewer in vertical space; long silver-blue streaks.
const rainN=2700,rainArray=new Float32Array(rainN*6);const rainGeo=new THREE.BufferGeometry();for(let i=0;i<rainN;i++){let x=rand(-75,75),y=rand(0,90),z=rand(-75,75),len=rand(.65,1.6);rainArray.set([x,y,z,x+.16,y+len,z+.07],i*6)}rainGeo.setAttribute('position',new THREE.BufferAttribute(rainArray,3));const rain=new THREE.LineSegments(rainGeo,new THREE.LineBasicMaterial({color:0x77caff,transparent:true,opacity:.26,depthWrite:false}));rain.frustumCulled=false;city.add(rain);
// Hanging cables and poles in the lower city.
const cableMat=new THREE.LineBasicMaterial({color:0x0b1b2e,transparent:true,opacity:.95});
for(const z of [-72,-26,18,62,106]){for(let i=0;i<3;i++){const yy=8+i*.3;const pts=[];for(let k=0;k<=16;k++){let t=k/16;pts.push(new THREE.Vector3(-6.3+t*12.6,yy-Math.sin(t*Math.PI)*1.35,z+i*.23))}const g=new THREE.BufferGeometry().setFromPoints(pts);city.add(new THREE.Line(g,cableMat));}for(const x of [-6.3,6.3]){box(city,x,4.35,z,.14,8.7,.14,M.metal);box(city,x,8.15,z,1.26,.12,.13,M.metal)}}
// More handcrafted street props concentrated around the nightlife crossroads.
function poster(x,z,ry,col,label){box(city,x,1.6,z,1.7,3.1,.35,M.metal,ry);const o=sign(city,x,1.7,z+.2,1.45,2.75,label,'LIVE / 2002',col,1);o.rotation.y=ry;glow(city,x,1.65,z+.38,col,2.7,.25)}
for(const side of [-1,1]){
 for(const z of [-36,-12,9,35]){const x=side*5.65;
  box(city,x,2.05,z,.15,4.1,.15,M.metal);box(city,x,3.45,z,.56,1.35,.47,M.black);for(let q=0;q<3;q++)box(city,x,3+q*.45,z+.26,.25,.25,.07,q===0?M.pink:q===1?M.orange:M.green);glow(city,x,3.9,z+.38,0xff6470,1.5,.35);
 }
 for(const z of [-26,-10,13,30]){box(city,side*6.7,.46,z,.13,.9,.13,M.metal);box(city,side*6.7,.92,z,.17,.08,.17,M.white)}
}
poster(-8.2,9,Math.PI/2,0x6df4e8,'MOTION');poster(8.2,11,-Math.PI/2,0xaa84ff,'ORBITAL');poster(10,-10,0,0xff6a98,'SUB');poster(-11,-10,0,0x88d8ee,'GARAGE');
// Telephone kiosk, ticket machine, newspaper racks and bus stop.
for(const x of [-8.3,8.4]){
 const z=x<0?17:-15;box(city,x,1.65,z,1.6,3.3,1.5,M.metal);box(city,x,1.65,z+0.78,1.37,2.6,.08,M.glass);box(city,x,3.35,z,1.7,.15,1.62,M.cyan);sign(city,x,2.95,z+.86,1.5,.45,'PHONE','',0xe1eef4);box(city,x,1.55,z+.86,.55,.85,.14,M.black);
}
box(city,-5.7,.5,-18,1.2,1,.7,M.metal);sign(city,-5.7,1.06,-17.6,1.25,.46,'NEWS','',0xf5a55e);
box(city,-8.7,2.7,-36,5.4,.24,2.6,M.metal);for(let x of [-11.1,-6.3]){box(city,x,1.4,-37,.16,2.8,.16,M.rail);box(city,x,1.4,-35,.16,2.8,.16,M.rail)}box(city,-8.7,1.15,-36.95,4.7,2.1,.08,mat(0x2e5063));box(city,-8.7,.62,-36,4,.16,.64,M.rail);sign(city,-8.7,3,-34.7,4.8,1,'NIGHT BUS','N02 / CENTRAL',0x89dcee);
for(let i=0;i<18;i++){const x=rand(-31,31),z=rand(-32,32);if(!colliders.some(b=>Math.abs(x-b.x)<b.w/2+.4&&Math.abs(z-b.z)<b.d/2+.4)){reflection(city,x,z,pick([0x62b5de,0xaa70d8,0x4edcd4,0xff7b8b]),rand(1.5,4),rand(3,9));}}
// Landmark spanning the avenue, reminiscent of metropolitan overhead wayfinding.
box(city,-5.7,6,-30,.2,12,.2,M.metal);box(city,5.7,6,-30,.2,12,.2,M.metal);box(city,0,11.6,-30,11.7,.26,.3,M.metal);
sign(city,0,10.7,-29.8,10.7,2.25,'NEON QUARTER','NIGHT SERVICE / CENTRAL STATION',0x7ee8fa,1,'#132533');glow(city,0,10.8,-28.8,0x72dfff,7,.22);
// A few stylized walking silhouettes and moving night traffic.
const lowPerson=new THREE.CylinderGeometry(.23,.31,.62,6),lowHead=new THREE.SphereGeometry(.18,7,5);const streetPeople=[];
for(let i=0;i<14;i++){
 const g=new THREE.Group();city.add(g);const c=mat(pick([0x546079,0x7f536e,0x568c95,0xa0a0b7,0x392f60]));const body=new THREE.Mesh(lowPerson,c);body.position.y=1.3;g.add(body);const head=new THREE.Mesh(lowHead,mat(pick([0xc79d84,0x9e7157,0x78533c])));head.position.y=1.81;g.add(head);for(let x of [-.13,.13])box(g,x,.49,0,.2,.85,.23,M.dark);for(let x of [-.31,.31])box(g,x,1.23,0,.16,.63,.19,c);const side=i%2?1:-1,z0=rand(-120,120);g.position.set(side*5.8,0,z0);animated.push(t=>{g.position.z=((z0+t*(i%2?.5:-.65)+150)%300+300)%300-150;g.rotation.y=i%2?0:Math.PI;g.position.y=.045*Math.sin(t*4+i)});
}
const cab=new THREE.Group();city.add(cab);box(cab,0,.68,0,2.05,.72,4.6,mat(0xbd9c43));box(cab,0,1.24,0,1.65,.65,2.5,M.glass);box(cab,0,1.59,0,1.6,.1,2.45,mat(0xbd9c43));box(cab,0,1.75,0,.7,.23,.35,M.amber);for(let s of [-1,1]){box(cab,s*.67,.7,-2.3,.45,.26,.1,M.white);glow(cab,s*.67,.7,-2.5,0xffefcf,2.5,.55);box(cab,s*.7,.72,2.3,.45,.18,.1,M.pink);for(let z of [-1.3,1.3])box(cab,s*1.0,.4,z,.35,.64,.72,M.black)}
animated.push(t=>cab.position.set(-3,0,145-(t*6%290)));
// Each venue is a separate explorable room with its own architectural language.
const clubBounds={};
function makeClub(cl){
 const g=new THREE.Group();g.visible=false;scene.add(g);interiors[cl.id]=g;
 const edge=flat(cl.color),dim=mat(0x1b1c2c),body=mat(cl.id==='garage'?0x153c42:cl.id==='dnb'?0x3c2630:0x282546),wall=mat(cl.id==='garage'?0x253a3a:cl.id==='dnb'?0x33303e:0x252840),floor=mat(0x27293b);
 const W=cl.id==='dnb'?36:30,D=cl.id==='trance'?43:36,H=cl.id==='dnb'?12:10;
 const roomLight=new THREE.PointLight(cl.color,22,24,1.25);roomLight.position.set(0,H-2,-6);g.add(roomLight);const fill=new THREE.PointLight(0x6588eb,13,22,1.1);fill.position.set(0,5,8);g.add(fill);clubBounds[cl.id]={w:W,d:D,h:H};let zback=-D/2,zfront=D/2;
 box(g,0,-.12,0,W,.25,D,floor);box(g,0,H,0,W,.4,D,dim);box(g,-W/2,H/2,0,.35,H,D,wall);box(g,W/2,H/2,0,.35,H,D,wall);box(g,0,H/2,zback,W,H,.36,wall);box(g,0,H/2,zfront,W,H,.36,wall);
 for(const s of [-1,1]){
  for(let z=zback+2;z<zfront;z+=4){box(g,s*(W/2-.23),H/2,z,.37,H,.4,dim);box(g,s*(W/2-.48),H-1.25,z,.22,.14,3.4,edge);box(g,s*(W/2-.38),.6,z,.14,.15,2.8,edge);}
  for(let z=zback+3;z<zfront-4;z+=6){box(g,s*(W/2-1.9),.75,z,2.65,.7,4,body);box(g,s*(W/2-.95),1.55,z,.55,1.3,4,body);box(g,s*(W/2-3.4),.68,z,1.25,1.25,1.6,dim);box(g,s*(W/2-3.4),1.31,z,.65,.065,.65,edge);}
 }
 // Raised DJ platform and system stacks
 const stageZ=zback+3.5;box(g,0,.7,stageZ,W*.7,1.4,6,dim);box(g,0,1.43,stageZ+3.08,W*.7,.08,.1,edge);
 box(g,0,2,stageZ-1.3,7,2,2.3,body);box(g,0,3.04,stageZ-1.3,7.15,.15,2.5,edge);
 for(const x of [-2.3,2.3]){box(g,x,3.22,stageZ-1.3,1.4,.16,1,M.black);const record=new THREE.Mesh(new THREE.CylinderGeometry(.42,.42,.03,16),M.metal);record.position.set(x,3.32,stageZ-1.3);g.add(record);box(g,x,3.35,stageZ-1.3,.12,.03,.12,edge)}
 box(g,0,3.22,stageZ-1.3,1.5,.14,1,M.black);for(let i=0;i<5;i++)box(g,-.55+i*.27,3.32,stageZ-1.25,.08,.04,.48,edge);
 for(const s of [-1,1]){for(let h=0;h<3;h++){box(g,s*W*.36,1.45+h*1.75,stageZ+.15,3.1,1.67,2.4,M.black);const sp=new THREE.Mesh(new THREE.CylinderGeometry(.62,.78,.08,12),M.metal);sp.rotation.x=Math.PI/2;sp.position.set(s*W*.36,1.45+h*1.75,stageZ+1.41);g.add(sp);const inner=new THREE.Mesh(new THREE.CylinderGeometry(.46,.46,.12,12),M.black);inner.rotation.x=Math.PI/2;inner.position.copy(sp.position);inner.position.z+=.08;g.add(inner)}}
 sign(g,0,H*.7,zback+.23,W*.62,3.65,cl.name,cl.genre.toUpperCase()+' · LIVE TONIGHT',cl.color,1,'#090b18','italic bold');glow(g,0,H*.7,zback+.5,cl.color,15,.25);
 for(let i=0;i<5;i++){box(g,0,H-1.1,zback+4+i*7,W-.6,.3,.35,M.metal);for(const s of [-1,1]){box(g,s*W*.35,H-1.34,zback+4+i*7,.66,.36,.66,M.dark);glow(g,s*W*.35,H-1.6,zback+4+i*7,cl.color,3.5,.32)}}
 // Genre-specific architectural treatments.
 if(cl.id==='garage'){ // chrome, teal panels and tiled floor
  for(let z=zback+6;z<zfront-5;z+=2.3)for(let x=-7;x<=7;x+=2.3){box(g,x,.03,z,2.18,.05,2.18,(Math.floor((x+8)/2.3)+Math.floor((z-zback)/2.3))%2?mat(0x193f40):mat(0x20283d));}
  for(const s of [-1,1]){for(let i=0;i<5;i++){box(g,s*(W/2-.8),5,zback+3+i*7,.42,5.5,2.9,mat(0x397071));box(g,s*(W/2-.54),5,zback+3+i*7,.06,4.9,2.5,flat(0x1a545c))}}
 }else if(cl.id==='dnb'){ // industrial cage / red-black warehouse
  for(let z=zback+5;z<zfront;z+=6)for(const s of [-1,1]){box(g,s*(W/2-5),H/2,z,.48,H,.48,M.metal);box(g,s*(W/2-5),H-1.8,z,5.3,.2,.3,M.rail,.0);for(let y=2;y<H-2;y+=2.35)box(g,s*(W/2-.6),y,z,.15,.13,4.8,edge)}
  for(let i=0;i<5;i++){box(g,-W/2+1,.1,zback+3+i*7,3.3,.1,.32,M.road);box(g,W/2-1,.1,zback+3+i*7,3.3,.1,.32,M.road)}
 }else{ // violet orbital truss, circular overhead rings
  for(let k=0;k<5;k++){let r=2.2+k*1.4;const o=new THREE.Mesh(new THREE.TorusGeometry(r,.065,5,40),flat(k%2?0x745fff:0x91deff));o.rotation.x=Math.PI/2;o.position.set(0,H-1.3-k*.2,-4);g.add(o);animated.push(t=>{if(g.visible){o.rotation.z=t*.1*(k%2?1:-1);o.position.y=H-1.4-k*.2+Math.sin(t*.6+k)*.12}})}
  for(let i=0;i<10;i++){const a=i*Math.PI/5;const r=10;box(g,Math.sin(a)*r,.05,-4+Math.cos(a)*r,1.8,.07,.22,edge,a);}
 }
 // animated dance floor lights / columns and beams
 const danceTiles=[];const floorBase=cl.id==='dnb'?0x342139:0x272f43;
 for(let i=0;i<7;i++)for(let j=0;j<9;j++){let x=(i-3)*1.9,z=(j-4)*1.9-1;const m=flat(floorBase);const o=box(g,x,.065,z,1.78,.045,1.78,m,0,true);danceTiles.push({m,i,j});}
 const lights=[cl.color,cl.id==='dnb'?0x8c3267:0x6278ff,cl.id==='garage'?0x72dfb5:0xc294ff];
 const beamMat=new THREE.MeshBasicMaterial({color:cl.color,transparent:true,opacity:.10,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending});
 const beams=[];for(let i=0;i<8;i++){const b=new THREE.Mesh(new THREE.ConeGeometry(.8,14,5,1,true),beamMat.clone());g.add(b);beams.push(b);}
 const rayAxis=new THREE.Vector3(0,1,0),start=new THREE.Vector3(),end=new THREE.Vector3(),diff=new THREE.Vector3();
 animated.push(t=>{if(!g.visible)return;const beat=t*cl.bpm/60;for(const a of danceTiles){let pulse=Math.pow(Math.max(0,Math.sin(beat*Math.PI*.5+a.i*.8+a.j*.55)),5);a.m.color.setHex(floorBase).lerp(new THREE.Color(lights[(a.i+a.j)%3]),.12+pulse*.79)}
 for(let i=0;i<beams.length;i++){let b=beams[i],s=i%2?1:-1;start.set(s*(W/2-1.6),H-1.9,zback+4+Math.floor(i/2)*7.8);end.set(Math.sin(t*.7+i*1.8)*9,.1,Math.cos(t*.38+i*1.7)*13);diff.subVectors(end,start);b.scale.set(.6,diff.length()/14,.6);b.position.copy(start).addScaledVector(diff,.5);b.quaternion.setFromUnitVectors(rayAxis,diff.clone().normalize().negate());b.material.opacity=.045+.085*(.5+.5*Math.sin(t*3+i));}});
 // Small angular club-goers, independently bobbing.
 const headGeo=new THREE.SphereGeometry(.175,8,6),torsoGeo=new THREE.CylinderGeometry(.23,.31,.69,6);const skinMats=[mat(0xb47e66),mat(0x915e48),mat(0x6a4036),mat(0xd2a78a),mat(0xdeb193)],clothMats=[mat(0x39465b),mat(0x9d7c83),mat(0x53636e),mat(0x232535),mat(0x80a6ac),mat(0x534976)];
 function dancer(x,z,dj=false){const p=new THREE.Group();p.position.set(x,dj?1.4:0,z);p.rotation.y=rand(-Math.PI,Math.PI);g.add(p);let skin=pick(skinMats),cloth=pick(clothMats),scale=rand(.85,1.12);
 const torso=new THREE.Mesh(torsoGeo,cloth);torso.position.y=1.28;torso.scale.z=.66;p.add(torso);const head=new THREE.Mesh(headGeo,skin);head.position.y=1.79;p.add(head);const hair=new THREE.Mesh(new THREE.SphereGeometry(.181,7,4,0,Math.PI*2,0,Math.PI*.51),M.dark);hair.position.y=1.81;p.add(hair);for(let s of [-1,1]){box(p,s*.12,.49,0,.19,.85,.22,M.dark);box(p,s*.14,.07,.07,.23,.15,.37,M.black);box(p,s*.33,1.14,0,.16,.56,.19,cloth,0);box(p,s*.33,.82,.07,.15,.15,.16,skin);}
 p.scale.setScalar(scale);const base=p.position.y,phase=rand(0,7),angle=p.rotation.y;animated.push(t=>{if(g.visible){p.position.y=base+.035+.055*Math.sin(t*cl.bpm/30+phase);p.rotation.z=.042*Math.sin(t*cl.bpm/60+phase);p.rotation.y=angle+.12*Math.sin(t*.8+phase)}})}
 dancer(0,stageZ-2.65,true);for(let i=0;i<(cl.id==='dnb'?17:13);i++){let x=rand(-7,7),z=rand(-9,8);dancer(x,z)}
 // entry / exit, bar, drink display
 box(g,0,2,zfront-.42,6,4,.5,M.black);box(g,0,4.1,zfront-.67,6.2,.18,.3,edge);sign(g,0,3.2,zfront-.78,5.4,1.1,'EXIT TO CITY','',cl.color,-1);glow(g,0,3,zfront-.9,cl.color,4,.5);
 const barX=-W/2+3.5,barZ=zfront-4.2;box(g,barX,1.15,barZ,5.4,2.25,1.3,M.black);box(g,barX,2.29,barZ,5.5,.14,1.5,edge);for(let i=0;i<8;i++){box(g,barX-2.25+i*.63,2.5,barZ,.23,.43,.23,pick([M.green,M.amber,M.violet,M.cyan]));}sign(g,barX,4.3,zfront-.23,6.2,1.8,'BAR','WATER / SOFT DRINKS',cl.color,-1);
 return g
}
clubData.forEach(makeClub);
flush();
// Interface and music
const tracks={street:{name:'Night Signal',genre:'Ambient breaks · 100 BPM'},...Object.fromEntries(clubData.map(a=>[a.id,{name:a.track,genre:a.genre+' · '+a.bpm+' BPM'}]))};
let audioNodes={},audioVol={},requestedTrack='street';for(const n in tracks){const a=new Audio('audio/'+n+'.mp3');a.loop=true;a.preload='auto';a.volume=0;audioNodes[n]=a;audioVol[n]=0}
function setTrack(id){requestedTrack=id;$('trackName').textContent=tracks[id].name;$('trackGenre').textContent=tracks[id].genre;if(soundOn){const a=audioNodes[id];a.play().catch(()=>notify('Audio could not start. Tap SOUND to retry.'))}}
function setSound(on){soundOn=on;$('sound').innerHTML=on?'♪ <span>SOUND ON</span>':'♪ <span>SOUND OFF</span>';$('stage').classList.toggle('playing',on);if(on){audioNodes[requestedTrack].play().catch(()=>{setSound(false);notify('Audio playback is blocked. Tap SOUND again.');});}}
function updateAudio(dt){for(const n in audioNodes){const a=audioNodes[n],target=soundOn&&n===requestedTrack?(n==='street'?.45:.66):0;audioVol[n]+=(target-audioVol[n])*Math.min(1,dt*3.3);a.volume=clamp(audioVol[n],0,1);if(target===0&&audioVol[n]<.004&&!a.paused){a.pause();a.volume=0}}}
const mapCanvas=$('map'),mapCtx=mapCanvas.getContext('2d');
function drawMap(){const c=mapCtx,W=mapCanvas.width,H=mapCanvas.height;c.clearRect(0,0,W,H);c.fillStyle='#0b1224';c.fillRect(0,0,W,H);const cx=W/2,cy=H/2;
 if(current){const b=clubBounds[current.id],s=Math.min((W-28)/b.w,(H-28)/b.d);c.strokeStyle=current.css;c.strokeRect(cx-b.w*s/2,cy-b.d*s/2,b.w*s,b.d*s);c.fillStyle='#23314a';c.fillRect(cx-b.w*s*.35,cy-b.d*s/2,b.w*s*.7,7*s);c.fillStyle=current.css;c.fillRect(cx-15,cy+b.d*s/2-4,30,4);c.fillStyle='#19324b';c.fillRect(cx-7*s,cy-9*s,14*s,17*s);drawPlayer(cx+pos.x*s,cy+pos.z*s);return}
 const s=.61;for(const x of blockCenters)for(const z of blockCenters){const col=clubData.find(a=>a.x===x&&a.z===z);c.fillStyle=col?col.css:x===-22&&z===22?'#377473':'#273449';c.globalAlpha=col?.5:.8;c.fillRect(cx+(x-17)*s,cy+(z-17)*s,34*s,34*s);c.globalAlpha=1;}c.strokeStyle='#475573';c.lineWidth=1;c.beginPath();c.moveTo(0,cy-44*s);c.lineTo(W,cy-44*s);c.stroke();for(const a of clubData){c.fillStyle=a.css;c.fillRect(cx+a.exitX*s-3,cy+a.exitZ*s-3,6,6);}drawPlayer(cx+pos.x*s,cy+pos.z*s)
 function drawPlayer(x,y){c.save();c.translate(clamp(x,6,W-6),clamp(y,6,H-6));c.rotate(-yaw);c.fillStyle='#f2ffff';c.shadowColor='#6ff5ff';c.shadowBlur=12;c.beginPath();c.moveTo(0,-7);c.lineTo(4,5);c.lineTo(0,2);c.lineTo(-4,5);c.closePath();c.fill();c.restore();}
}
$('venues').innerHTML=clubData.map(c=>'<button class="venue" data-venue="'+c.id+'" style="--club:'+c.css+'" title="Travel to '+c.name+'"><i></i><div><strong>'+c.name+'</strong><small>'+c.genre+'</small></div><b>GO</b></button>').join('');
$('venues').querySelectorAll('button').forEach(b=>b.onclick=()=>travel(clubData.find(c=>c.id===b.dataset.venue)));
const parkButton=document.createElement('button');parkButton.className='venue';parkButton.style.setProperty('--club','#6cb3df');parkButton.title='Travel to Blue Hour Park';parkButton.innerHTML='<i></i><div><strong>BLUE HOUR</strong><small>Public garden</small></div><b>GO</b>';$('venues').append(parkButton);parkButton.onclick=()=>{if(!running)start(false);transition(()=>{showCity();flight=false;pos.set(-22,2.05,35);yaw=0;pitch=.14;vel.set(0,0,0);$('float').classList.remove('active');$('float').innerHTML='FLOAT <span>F</span>';$('mode').textContent='WALK';notify('Blue Hour Park')})};

$('mapToggle').onclick=()=>{const hidden=$('venues').classList.toggle('hidden');$('mapToggle').setAttribute('aria-expanded',!hidden);$('mapToggle').querySelector('span').textContent=hidden?'+':'−'};
function notify(s){clearTimeout(toastTimer);$('toast').textContent=s;$('toast').classList.remove('hidden');toastTimer=setTimeout(()=>$('toast').classList.add('hidden'),2500)}
function setFlight(f){if(current&&f){notify('Float is available outside the clubs.');return}flight=f;$('mode').textContent=flight?'FLOAT':'WALK';$('float').classList.toggle('active',flight);$('float').innerHTML=flight?'LAND <span>F</span>':'FLOAT <span>F</span>';if(f){pos.y=Math.max(pos.y,6.2);notify('Floating • Space to rise, Ctrl to descend')}else {notify('Walking mode');if(collides(pos.x,pos.z,2.05)){const free=findFree(pos.x,pos.z);pos.x=free.x;pos.z=free.z}pos.y=2.05}}
function findFree(x,z){for(let r=0;r<40;r+=1.5)for(let i=0;i<12;i++){const a=i*Math.PI/6,X=x+Math.cos(a)*r,Z=z+Math.sin(a)*r;if(!collides(X,Z,2.05))return {x:X,z:Z}}return {x:0,z:28}}
function collides(x,z,y){if(current){const b=clubBounds[current.id];return Math.abs(x)>b.w/2-.75||Math.abs(z)>b.d/2-.75}if(Math.abs(x)>149||Math.abs(z)>149)return true;return colliders.some(b=>y<b.h+1.1&&Math.abs(x-b.x)<b.w/2+.5&&Math.abs(z-b.z)<b.d/2+.5)}
function zone(){if(current){$('zoneType').textContent='INTERIOR / UNDERGROUND';$('zoneName').textContent=current.name;$('weather').textContent=current.genre.toUpperCase()+' • '+current.bpm+' BPM';$('mode').textContent='WALK'}else{$('zoneType').textContent=flight?'DISTRICT 01 / ABOVE THE CITY':'DISTRICT 01 / STREET LEVEL';$('zoneName').textContent=flight?'Night Skyline':'Neon Quarter';$('weather').textContent='LIGHT RAIN • 12°C'}}
function transition(fn){if(busy)return;busy=true;$('transition').classList.add('fade');setTimeout(()=>{fn();$('transition').classList.remove('fade');setTimeout(()=>busy=false,240)},230)}
function showCity(){city.visible=true;for(const k in interiors)interiors[k].visible=false;active=city;current=null;scene.background.setHex(0x102d48);scene.fog.color.setHex(0x16436f);scene.fog.density=.0046;setTrack('street');zone()}
function enter(cl){transition(()=>{cityReturn={x:cl.exitX,z:cl.exitZ,yaw:cl.face===1?Math.PI:0};city.visible=false;current=cl;flight=false;$('float').classList.remove('active');$('float').innerHTML='FLOAT <span>F</span>';active=interiors[cl.id];active.visible=true;scene.background.setHex(0x080a13);scene.fog.color.setHex(0x0e1020);scene.fog.density=.0175;pos.set(0,2.05,clubBounds[cl.id].d/2-3.2);yaw=0;pitch=0;vel.set(0,0,0);setTrack(cl.id);zone();notify('Welcome to '+cl.name)})}
function leave(){transition(()=>{const ret=cityReturn;showCity();pos.set(ret?.x??0,2.05,ret?.z??28);yaw=ret?.yaw??0;pitch=0;vel.set(0,0,0);notify('Back on the street')})}
function travel(cl){if(!running){start(false)}transition(()=>{if(current)showCity();flight=false;$('float').classList.remove('active');$('float').innerHTML='FLOAT <span>F</span>';$('mode').textContent='WALK';pos.set(cl.exitX,2.05,cl.exitZ-cl.face*.8);yaw=cl.face===1?0:Math.PI;pitch=0;vel.set(0,0,0);zone();notify(cl.name+' • Approach the entrance and press E')})}
function reset(){if(!running)return;transition(()=>{showCity();flight=false;$('float').classList.remove('active');$('float').innerHTML='FLOAT <span>F</span>';$('mode').textContent='WALK';pos.set(0,2.05,14);yaw=0;pitch=.12;vel.set(0,0,0);zone();notify('Returned to Neon Quarter')})}
function updatePrompt(){near=null;if(current){if(pos.z>clubBounds[current.id].d/2-5&&Math.abs(pos.x)<5){near='exit';$('promptName').textContent='Back to Neon Quarter';$('actionText').textContent='LEAVE CLUB'}}else if(pos.y<5){let distance=5;for(const cl of clubData){const d=Math.hypot(pos.x-cl.exitX,pos.z-cl.exitZ);if(d<distance){distance=d;near=cl}}if(near){$('promptName').textContent=near.name+' / '+near.genre;$('actionText').textContent='ENTER CLUB'}}$('prompt').classList.toggle('hidden',!running||!near)}
function interact(){if(!running||busy)return;updatePrompt();if(near==='exit')leave();else if(near)enter(near);else notify('Approach a neon club entrance to enter.')}
function start(on){if(running)return;running=true;$('intro').classList.add('hidden');setSound(on);zone();notify('Click the city to look freely • E to enter clubs')}
$('start').onclick=()=>start(true);$('silent').onclick=()=>start(false);$('sound').onclick=()=>setSound(!soundOn);$('float').onclick=()=>{setFlight(!flight);zone()};$('reset').onclick=reset;$('interact').onclick=interact;
 function skyline(){if(!running)start(false);transition(()=>{showCity();flight=true;pos.set(-16,129,57);yaw=-.23;pitch=-.30;vel.set(0,0,0);$('mode').textContent='FLOAT';$('float').classList.add('active');$('float').innerHTML='LAND <span>F</span>';zone();notify('Rooftop overlook • float freely above the city')})}
 function cinema(){if(!running)return;$('stage').classList.toggle('cinema');$('cinema').textContent=$('stage').classList.contains('cinema')?'SHOW HUD':'CINEMA';}
 $('skyline').onclick=skyline;$('cinema').onclick=cinema;

$('quality').onclick=()=>{high=!high;renderer.setPixelRatio(high?Math.min(devicePixelRatio,1.7):.82);renderer.setSize(innerWidth,innerHeight);resizePost();$('quality').textContent=high?'HD':'PS2';$('crt').style.opacity=high?'.015':'.08';notify(high?'High resolution':'PS2-style resolution')};
function showHelp(on){$('helpOverlay').classList.toggle('hidden',!on);if(on){if(document.pointerLockElement)document.exitPointerLock();for(const key in keys)delete keys[key]}}$('help').onclick=()=>showHelp(true);$('closeHelp').onclick=()=>showHelp(false);
const view=renderer.domElement;view.addEventListener('click',()=>{if(running&&$('helpOverlay').classList.contains('hidden')&&matchMedia('(pointer:fine)').matches&&!document.pointerLockElement){const p=view.requestPointerLock?.();p?.catch?.(()=>{})}});
document.addEventListener('mousemove',e=>{if(document.pointerLockElement===view&&running){yaw-=e.movementX*.0023;pitch=clamp(pitch-e.movementY*.0022,-1.42,1.42)}});
view.addEventListener('pointerdown',e=>{if(document.pointerLockElement!==view&&running){drag={x:e.clientX,y:e.clientY};view.setPointerCapture(e.pointerId)}});
view.addEventListener('pointermove',e=>{if(drag&&document.pointerLockElement!==view){yaw-=(e.clientX-drag.x)*.005;pitch=clamp(pitch-(e.clientY-drag.y)*.004,-1.42,1.42);drag={x:e.clientX,y:e.clientY}}});
view.addEventListener('pointerup',()=>drag=null);view.addEventListener('pointercancel',()=>drag=null);
const consumed=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','ControlLeft','ControlRight','KeyW','KeyA','KeyS','KeyD','KeyF','KeyE','KeyR','KeyM','KeyH','KeyV','KeyT'];
window.addEventListener('keydown',e=>{if(!running){if(e.code==='Enter')start(true);return}if(consumed.includes(e.code))e.preventDefault();keys[e.code]=true;if(e.repeat)return;if(e.code==='KeyF'){setFlight(!flight);zone()}if(e.code==='KeyE')interact();if(e.code==='KeyM')setSound(!soundOn);if(e.code==='KeyR')reset();if(e.code==='KeyV')cinema();if(e.code==='KeyT')skyline();if(e.code==='KeyH')showHelp($('helpOverlay').classList.contains('hidden'))});
window.addEventListener('keyup',e=>{keys[e.code]=false});window.addEventListener('blur',()=>{for(const k in keys)delete keys[k]});
document.querySelectorAll('[data-key]').forEach(b=>{const k=b.dataset.key;b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys[k]=true};b.onpointerup=b.onpointercancel=()=>keys[k]=false});
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);resizePost()});
function movement(dt){if(!running||busy||!$('helpOverlay').classList.contains('hidden'))return;let f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0),s=(keys.KeyD?1:0)-(keys.KeyA?1:0);
 if(keys.ArrowLeft)yaw+=dt*1.7;if(keys.ArrowRight)yaw-=dt*1.7;
 const l=Math.hypot(s,f)||1,spd=(flight?22:7)*(keys.ShiftLeft||keys.ShiftRight?1.8:1),fx=-Math.sin(yaw),fz=-Math.cos(yaw),rx=Math.cos(yaw),rz=-Math.sin(yaw);
 let targetX=(fx*f+rx*s)*spd/l,targetZ=(fz*f+rz*s)*spd/l;
 vel.x+=(targetX-vel.x)*Math.min(1,dt*(flight?2.4:9));vel.z+=(targetZ-vel.z)*Math.min(1,dt*(flight?2.4:9));
 let nx=pos.x+vel.x*dt,nz=pos.z+vel.z*dt;if(!collides(nx,pos.z,pos.y))pos.x=nx;if(!collides(pos.x,nz,pos.y))pos.z=nz;
 if(flight){let vy=(keys.Space?1:0)-(keys.ControlLeft||keys.ControlRight||keys.KeyC?1:0);let ny=clamp(pos.y+vy*dt*(keys.ShiftLeft?35:18),2.05,240);if(!collides(pos.x,pos.z,ny))pos.y=ny;}else pos.y=2.05;
}
// Lightweight, native Three.js multi-pass bloom. No external postprocessing dependency.
const postScene=new THREE.Scene(),postCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),postQuad=new THREE.Mesh(new THREE.PlaneGeometry(2,2));postQuad.frustumCulled=false;postScene.add(postQuad);
const rtOpts={depthBuffer:false,stencilBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter};
const mainRT=new THREE.WebGLRenderTarget(1,1,{...rtOpts,depthBuffer:true}),glowA=new THREE.WebGLRenderTarget(1,1,rtOpts),glowB=new THREE.WebGLRenderTarget(1,1,rtOpts);
const fullVertex='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const bloomBlur=new THREE.ShaderMaterial({depthWrite:false,depthTest:false,uniforms:{image:{value:null},stepSize:{value:new THREE.Vector2()},extract:{value:1}},vertexShader:fullVertex,fragmentShader:`
varying vec2 vUv; uniform sampler2D image; uniform vec2 stepSize; uniform int extract;
vec3 sampleLight(vec2 uv){vec3 c=texture2D(image,uv).rgb;if(extract==1){float peak=max(c.r,max(c.g,c.b));return c*smoothstep(.28,.78,peak);}return c;}
void main(){vec3 c=sampleLight(vUv)*.204164;c+=(sampleLight(vUv+stepSize)+sampleLight(vUv-stepSize))*.180174;c+=(sampleLight(vUv+stepSize*2.)+sampleLight(vUv-stepSize*2.))*.123832;c+=(sampleLight(vUv+stepSize*3.)+sampleLight(vUv-stepSize*3.))*.066282;c+=(sampleLight(vUv+stepSize*4.)+sampleLight(vUv-stepSize*4.))*.027631;gl_FragColor=vec4(c,1.);}
`});
const composite=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{baseMap:{value:mainRT.texture},bloomMap:{value:glowB.texture},strength:{value:1.35},exterior:{value:1}},vertexShader:fullVertex,fragmentShader:`
varying vec2 vUv;uniform sampler2D baseMap;uniform sampler2D bloomMap;uniform float strength;uniform int exterior;
void main(){vec3 base=texture2D(baseMap,vUv).rgb;vec3 halo=texture2D(bloomMap,vUv).rgb;vec3 c=base+halo*strength;if(exterior==1){c*=vec3(.91,1.03,1.09);c+=vec3(.002,.004,.008);}gl_FragColor=vec4(clamp(c,0.,1.),1.);
#include <colorspace_fragment>
}
`});
let postSize=new THREE.Vector2();
function resizePost(){renderer.getDrawingBufferSize(postSize);mainRT.setSize(postSize.x,postSize.y);const w=Math.max(1,Math.floor(postSize.x/3)),h=Math.max(1,Math.floor(postSize.y/3));glowA.setSize(w,h);glowB.setSize(w,h)}
resizePost();
function drawScene(){renderer.setRenderTarget(mainRT);renderer.render(scene,camera);postQuad.material=bloomBlur;bloomBlur.uniforms.image.value=mainRT.texture;bloomBlur.uniforms.extract.value=1;bloomBlur.uniforms.stepSize.value.set(1.0/glowA.width,0);renderer.setRenderTarget(glowA);renderer.render(postScene,postCam);bloomBlur.uniforms.image.value=glowA.texture;bloomBlur.uniforms.extract.value=0;bloomBlur.uniforms.stepSize.value.set(0,1.0/glowB.height);renderer.setRenderTarget(glowB);renderer.render(postScene,postCam);postQuad.material=composite;composite.uniforms.exterior.value=city.visible?1:0;composite.uniforms.strength.value=city.visible?1.08:.65;renderer.setRenderTarget(null);renderer.render(postScene,postCam)}
let elapsed=0,uiTick=0;
function loop(now){const dt=Math.min(.12,(now-last)/1000);last=now;elapsed+=dt;movement(dt);camera.position.copy(pos);const walkBob=!flight&&running?(Math.min(1,Math.hypot(vel.x,vel.z)/7)*Math.sin(elapsed*9)*.035):0;camera.position.y+=walkBob;if(!running){camera.position.set(-16+Math.sin(elapsed*.11)*1.6,129,57);camera.rotation.set(-.27,-.23+Math.sin(elapsed*.08)*.065,0)}else{camera.rotation.set(pitch,yaw,0,'YXZ')}
 if(city.visible){for(let i=0;i<rainN;i++){let j=i*6;rainArray[j+1]-=dt*19;rainArray[j+4]-=dt*19;if(rainArray[j+1]<0){rainArray[j+1]+=90;rainArray[j+4]+=90}}rainGeo.attributes.position.needsUpdate=true;rain.position.set(camera.position.x,Math.max(-35,camera.position.y-40),camera.position.z);sky.position.copy(camera.position);for(const h of haze){h.a.position.x=h.x+Math.sin(elapsed*.08+h.phase)*4;h.a.position.z=h.z+Math.cos(elapsed*.09+h.phase)*3}for(const g of venueGlows)g.material.opacity=.33+.06*Math.sin(elapsed*2.2)}
 for(const fn of animated)fn(elapsed);updateAudio(dt);if(elapsed-uiTick>.09){uiTick=elapsed;drawMap();updatePrompt();if(flight)$('weather').textContent='ALT '+pos.y.toFixed(0)+' M • LIGHT RAIN';else if(!current)$('zoneName').textContent=Math.abs(pos.x+22)<17&&Math.abs(pos.z-22)<17?'Blue Hour Park':'Neon Quarter'}drawScene();requestAnimationFrame(loop)}
requestAnimationFrame(loop);
