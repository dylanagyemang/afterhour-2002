import * as THREE from 'three';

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

// Strip lights, damp panel seams and highlights on the curved pipe runs.
function lining(color) {
  const tint = new THREE.Color(color);
  return new THREE.ShaderMaterial({
    uniforms:{...bendUniforms, tint:{value:tint}, lamp:{value:Math.max(tint.r,tint.g,tint.b)>.85}},
    vertexShader:BEND_GLSL+`varying vec3 p,n;
      void main(){
        vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);
        p=w.xyz;
        n=normalize(mat3(modelMatrix*instanceMatrix)*normal);
        gl_Position=projectionMatrix*viewMatrix*vec4(bend(p),1.);
      }`,
    fragmentShader:`uniform vec3 tint; uniform bool lamp;
      varying vec3 p,n;
      void main(){
        vec3 eye=cameraPosition-p;
        float dist=length(eye);
        float bay=mod(p.z+8.,16.)-8.;
        vec3 c=tint*1.55;
        if(!lamp){
          float side=p.x<0.?-1.:1.;
          vec3 l=vec3(side*4.5,5.6,-bay)-vec3(p.xy,0.);
          vec3 L=normalize(l),N=normalize(n);
          float spec=pow(max(0.,dot(N,normalize(L+normalize(eye)))),24.);
          float seam=abs(mod(p.z,4.)-2.);
          float grit=fract(sin(dot(floor(p*44.),vec3(13.37,58.7,41.3)))*4375.);
          float variation=1.+(.18*grit-.09)*(1.-smoothstep(3.,18.,dist));
          float rim=exp(-abs(abs(bay)-7.7)*1.8);
          c=tint*(.28+1.2*max(0.,dot(N,L)))*variation;
          c*=.55+.45*smoothstep(0.,.055,seam);
          c+=vec3(.03,.49,.64)*(spec*.74+rim*.24+1.4/(1.+dot(l,l)));
          vec3 warm=vec3(abs(p.x)-4.85,p.y-2.5,bay+4.);
          c+=vec3(.55,.145,.026)/(1.+dot(warm,warm)*2.);
        }
        float fog=1.-exp(-.00042*dist*dist);
        gl_FragColor=vec4(mix(c,vec3(.018,.14,.22),fog),1.);
      }`
  });
}

// Flood control channel: the architecture repeats every 16 metres.
export function createChannel(store) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(78, 1, .08, 155);
  const mirror = camera.clone(), reflection = new THREE.WebGLRenderTarget(512, 256);
  scene.background = new THREE.Color(0x031527);
  scene.fog = new THREE.FogExp2(0x06334a, .019);
  const structure = new THREE.Group();
  scene.add(structure);
  const batches = new Map(), dummy = new THREE.Object3D();
  const cube = new THREE.BoxGeometry(), pipe = new THREE.CylinderGeometry(1,1,1,20);
  // Long pieces need extra segments to follow the bends.
  const longCube = new THREE.BoxGeometry(1,1,1,1,1,8), longPipe = new THREE.CylinderGeometry(1,1,1,20,8);
  function part(geometry, color, x,y,z, w,h,d, rz=0, rx=0) {
    if (geometry === cube && d > 4) geometry = longCube;
    if (geometry === pipe && h > 4) geometry = longPipe;
    const key = geometry.id + color;
    if (!batches.has(key)) batches.set(key, {geometry,color,matrices:[]});
    dummy.position.set(x,y,z);
    dummy.scale.set(w,h,d);
    dummy.rotation.set(rx,0,rz);
    dummy.updateMatrix();
    batches.get(key).matrices.push(dummy.matrix.clone());
  }
  // Polygonal concrete lining, steel ribs and recessed light strips.
  for (let bay=-1; bay<10; bay++) {
    const z=-16*bay, cyan='#39ffeb', amber='#ff8637';
    for(let i=-6;i<=6;i++){
      const a=i*Math.PI/12, x=Math.sin(a), y=Math.cos(a);
      const panel=(r,w,h,d,dz,color)=>part(cube,color,x*r,1+y*r,z+dz,w,h,d,-a);
      panel(7.15,1.91,.3,16,0,i%2?'#102839':'#143346');
      for(const dz of [-8,0]){
        panel(6.9,1.84,.32,.55,dz,'#07131f');
        panel(6.72,1.8,.08,.09,dz,'#28526a');
      }
      if(Math.abs(i)===3 || !i) {
        panel(6.96,.48,.18,11,0,'#09121c');
        panel(6.84,.17,.07,10,0, i ? cyan : '#98cfff');
      }
      if(Math.abs(i)<5) panel(6.69,1.79,.06,.12,-8,cyan);
    }
    for(const s of [-1,1]){
      part(cube,'#163245',s*7,0,z,.3,2,16);
      part(cube,'#122b37',s*5.8,.08,z,2.1,.48,16);
      part(cube,'#417389',s*4.76,.31,z,.09,.08,16);
      for(const height of [1.3,2.35,3.4]){
        const x=s*(height>3?5.85:6.08);
        part(pipe,'#254456',x,height,z,.41,16,.41,0,Math.PI/2);
        part(cube,'#538799',x-s*.36,height+.2,z,.045,.044,16);
        for(const dz of [-6,2]){
          part(pipe,'#08141e',x,height,z+dz,.49,.44,.49,0,Math.PI/2);
          part(pipe,'#467082',x,height,z+dz,.5,.12,.5,0,Math.PI/2);
        }
      }
      for(let k=0;k<8;k++){
        part(cube,'#0a1924',s*5.75,.34,z-7+k*2,1.8,.05,.08);
        part(cube,k%2?amber:'#563225',s*4.93,.65,z-7+k*2,.12,.16,1.6);
      }
      part(cube,'#061723',s*5.1,2.45,z-4,.48,4.4,.62);
      part(cube,amber,s*4.84,2.5,z-4,.09,2.2,.27);
      part(cube,cyan,s*4.7,.16,z,.06,.09,12);
    }
  }
  for(const {geometry,color,matrices} of batches.values()){
    const mesh=new THREE.InstancedMesh(geometry,lining(color),matrices.length);
    matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));
    structure.add(mesh);
  }
  const clock={value:0};
  const water=new THREE.Mesh(new THREE.PlaneGeometry(14,200,1,100).rotateX(-Math.PI/2),
    new THREE.ShaderMaterial({
      uniforms:{...bendUniforms, clock, reflection:{value:reflection.texture}},
      vertexShader:BEND_GLSL+`varying vec4 clip; varying vec3 world;
        void main(){world=(modelMatrix*vec4(position,1.)).xyz;
        clip=projectionMatrix*viewMatrix*vec4(bend(world),1.);gl_Position=clip;}`,
      fragmentShader:`uniform float clock; uniform sampler2D reflection;
        varying vec4 clip; varying vec3 world;
        void main(){
          vec2 uv=clip.xy/clip.w*.5+.5;
          vec2 p=world.xz;
          float wave=sin(p.y*11.+clock*3.+sin(p.x*3.))+.5*sin(p.y*29.-clock*5.+p.x*5.);
          float fade=1.-smoothstep(12.,70.,distance(world,cameraPosition));
          uv+=vec2(.005,.009)*wave*fade;
          vec3 c=texture2D(reflection,vec2(uv.x,1.-uv.y)).rgb;
          gl_FragColor=vec4(c*vec3(.33,.58,.65)+vec3(.003,.035,.056),1.);
        }`
    }));
  scene.add(water);

  const lanes=[0,-2.8,0,2.8,2.8,0,-2.8,-2.8,0,2.8,0,-2.8,0,2.8,0,0,-2.8,0,2.8,0];
  const rim=new THREE.TorusGeometry(1.36,.12,8,48);
  const accent=new THREE.RingGeometry(1.57,1.78,16,1,0,Math.PI*.35);
  const gates=lanes.map((x,i)=>{
    const gate=new THREE.Mesh(rim,new THREE.MeshBasicMaterial({color:0x54ffea,fog:false}));
    for(let j=0;j<4;j++){
      const arc=new THREE.Mesh(accent,gate.material);
      arc.rotation.z=j*Math.PI/2;
      gate.add(arc);
    }
    gate.position.set(x,2.25,-(i+1)*64);
    scene.add(gate);
    return gate;
  });
  const hud=document.getElementById('channelScore');
  let index, score, distance, x, velocity, feedback, roll=0;
  // Line the camera up with the tunnel at the current distance.
  function follow(dt,calm){
    BEND.amount.value=calm?.5:1;
    BEND.here.value=distance;
    const [bx,by]=track(distance), [sx,sy]=slope(distance);
    BEND.base.value.set(bx,by,sx,sy);
    roll+=((calm?0:-turn()*11)-roll)*(1-Math.exp(-4*dt));
    structure.position.z=-Math.floor(distance/16)*16;
    water.position.z=-distance-65;
    camera.position.set(x,2.25,-distance);
    mirror.position.set(x,-2.25,-distance);
    camera.rotation.z=roll;
    mirror.rotation.z=-roll;
  }
  // Sideways curvature: positive turns right.
  const turn=()=>slope(distance+4)[0]/8-slope(distance-4)[0]/8;
  function placeGate(gate,lane,flip){
    const s=-gate.position.z, {x:bx,y:by,z:sx,w:sy}=BEND.base.value, [tx,ty]=track(s), d=s-distance;
    gate.position.x=lane+tx-bx-sx*d;
    gate.position.y=2.25+(ty-by-sy*d)*flip;
    gate.rotation.y=-Math.atan(slope(s)[0]-sx);
  }
  function reset(){
    index=score=distance=x=velocity=roll=0;
    feedback='';
    gates.forEach((g,i)=>g.visible=i===0);
    hud.textContent='CHANNEL 02';
  }
  // Hands-free ride for the drift camera: no rings, no score, no end.
  function cruise(dt,calm){
    index=gates.length;
    gates.forEach(g=>g.visible=false);
    clock.value+=dt;
    distance+=dt*13;
    x=1.6*Math.sin(distance*.021);
    follow(dt,calm);
  }
  function update(dt, steer, boost, brake, calm){
    if(index===gates.length) return;
    clock.value+=dt;
    velocity+=(steer*10-velocity)*(1-Math.exp(-12*dt));
    const speed=brake?7:boost?42:23;
    // Bends push you to the outside, harder at speed.
    x=THREE.MathUtils.clamp(x+(velocity-turn()*speed*8)*dt,-3.85,3.85);
    distance+=dt*speed;
    follow(dt,calm);
    gates[index].rotation.z=clock.value*.6;
    if(distance>=-gates[index].position.z){
      gates[index].visible=false;
      const hit=Math.abs(x-lanes[index])<1.3;
      if(hit) score++;
      feedback=hit?' +1':' MISS';
      index++;
      if(gates[index]) gates[index].visible=true;
    }
    if(index===gates.length){
      const best=Math.max(score,store.get('channelBest',0));
      store.set('channelBest',best);
      hud.textContent='FINISH   '+score+'/20   BEST '+best;
    }else{
      hud.textContent='CHANNEL 02   '+Math.floor(distance)+' m   '+score+'/20'+(distance%64<16?feedback:'');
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
    const gate=gates[index];
    // Dips are mirrored in the reflection pass so the water stays level with the walls.
    BEND.flip.value=-1;
    if(gate) placeGate(gate,lanes[index],-1);
    water.visible=false;
    rd.setRenderTarget(reflection);
    rd.clear();
    rd.render(scene,mirror);
    water.visible=true;
    BEND.flip.value=1;
    if(gate) placeGate(gate,lanes[index],1);
    rd.setRenderTarget(target);
    rd.clear();
    rd.render(scene,camera);
  }
  return {reset,update,cruise,draw,position:()=>x};
}
