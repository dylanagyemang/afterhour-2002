// Shared uniforms, the one "console" surface shader, and a small geometry builder.
// Everything is lit in display space (no colour management), the way a 2001 console did it.
import * as THREE from 'three';
THREE.ColorManagement.enabled = false;

export const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const col = h => new THREE.Color(h);
export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const WARREN = { x: -294, z: 210, r: 70 }; // the walled city on the south-west corner: centre and half width
export const MALL = { x: 294, z: -210, r: 68, floors: 8 }; // the mega mall on the north-east corner
export const LM_SIZE = 800; // metres covered by the street light map
export const UNDER = { x: -366, z: 126, size: 160, deck: 6, top: .15 }; // light map of the streets under the Warren: one tile for each of four decks

export const TALL = { size: 860, high: 200 }; // height map of the city for reflections
const U = v => ({ value: v });
export const G = {
  uClubBreach: { value: new THREE.Vector4(0, 0, 0, 0) },
  uDetail: U(0), uTime: U(0), uWorld: U(0), uSkyTop: U(col('#04122e')), uSkyMid: U(col('#0d4a78')), uSkyHor: U(col('#5fb4c4')),
  uSunDir: U(v3(-.5, .12, -.85).normalize()), uSunCol: U(col('#ff9a4a')), uAmbSky: U(col('#456')), uAmbGnd: U(col('#234')),
  uKey: U(col('#000')), uNight: U(0), uLamp: U(1), uWin: U(.4), uFog: U(.0023), uStars: U(1), uCloud: U(.5), uWet: U(1),
  uLM: U(null), uUnder: U(null), uHoles: U(Array.from({ length: 6 }, () => new THREE.Vector4(1e6, 1e6, 1e6, 1e6))), uRefl: U(null), uReflMat: U(new THREE.Matrix4()), uBeat: U(0), uMove: U(0), uTempo: U(125), uCrowd: U(0), uPulse: U(0),
  uTall: U(null), uEnvA: U(null), uEnvB: U(null), uEnvPA: U(v3()), uEnvPB: U(v3()), uEnvMix: U(1), uEnvOn: U(0),
  uRelief: U(null), uReal: U(0), uPour: U(0), // surfaces with depth and rain on them, see js/relief.js. uPour: how hard it rains
  uMist: U(0), uFlash: U(0), uBolt: U(v3(0, .3, 1)), // the storm of 1982: fog in the streets, the light of a strike and where it came from
  uEra: U(0), uOld: U(0), uBio: U(0), uClose: U(0), uSolid: U(0), uViolet: U(0), /* Night City: blue turns violet (grape), neon runs along the walls and the streets shine like the floor of PRISM */ // the super time lapse: -1 the clean past, 0 now, 1 the far future. uOld is the same for rooms, which only change if they ask to. uBio: how much the visor shows of the light in the overgrowth
};

// Who is about in the streets, from 0 to 1. The time lapse changes these, and the city reads them every frame.
export const life = { people: 1, cars: 1, air: 1, show: 1, sound: 1 }; // air: flying traffic, ferries and couriers. show, sound: club lights and music

const GRAPE = /* glsl */`uniform float uViolet;vec3 grape(vec3 c){if(uViolet<.003)return c;float m=max(max(c.r,c.g),c.b)+1e-4,k=smoothstep(.1,.55,(c.b-c.r)/m)*smoothstep(-.3,-.05,(c.b-c.g)/m);return mix(c,dot(c,vec3(.3,.59,.11))*vec3(1.02,.7,2.55),k*uViolet);}
vec3 tubeCol(float h){return h<.46?vec3(1.,.07,.17):h<.68?vec3(1.,.24,.66):h<.86?vec3(.62,.44,1.):vec3(.86,.9,1.);}
`; // Night City: what is blue or cyan turns violet and stays as bright. Warm colours, greens and greys are left alone
export const COMMON = /* glsl */`
uniform float uDetail,uTime,uWorld,uLamp,uWin,uFog,uWet,uStars,uCloud,uBeat,uPulse,uNight,uEra,uMist,uFlash,uBio,uClose,uSolid; uniform vec3 uBolt;
uniform vec3 uSkyTop,uSkyMid,uSkyHor,uSunDir,uSunCol,uAmbSky,uAmbGnd,uKey;
float hash(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float vnoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
${GRAPE}vec3 skyCol(vec3 d){float h=max(d.y,0.);
 vec3 c=mix(uSkyHor,uSkyMid,smoothstep(0.,.24,h));c=mix(c,uSkyTop,smoothstep(.12,.8,h));
 float s=max(dot(d,uSunDir),0.);c+=uFlash*vec3(.42,.54,.8)*(.16+.75*pow(max(dot(d,uBolt),0.),7.));return c+uSunCol*(pow(s,5.)*.35+pow(s,40.)*.35);}
vec3 chromeCol(vec3 r){
 vec3 up=skyCol(normalize(vec3(r.x,abs(r.y),r.z)))*1.15+vec3(.75,.9,1.)*exp(-abs(r.y-.16)*9.)*.75+smoothstep(.55,1.,r.y)*.35;
 vec3 dn=mix(vec3(.03,.06,.12),vec3(1.,.62,.3)*uLamp*.5+uSkyHor*.35,exp(r.y*5.));
 return mix(dn,up,smoothstep(-.03,.03,r.y));}
// The era at a place. It takes hold in patches that spread and join up.
float eraAt(vec3 p){float k=abs(uEra);if(k<=0.||k>=1.)return sign(uEra)*step(.5,k);
 float n=vnoise(p.xz*.045+p.y*.03)*.7+vnoise(p.xz*.4+p.y*.5)*.3;return sign(uEra)*smoothstep(n*.7,n*.7+.3,k);}
vec2 face2(vec3 p,vec3 n){return abs(n.y)>.6?p.xz:vec2(abs(n.x)>abs(n.z)?p.z:p.x,p.y);}
vec3 beton(vec3 p,vec3 n,float d){ // shuttered concrete: pours, board marks, tie holes and centuries of rain
 vec2 w=face2(p,n);float side=step(abs(n.y),.6),near=1.-smoothstep(25.,110.,d);
 float a=(.52+.2*vnoise(w*.09+3.)+.1*(vnoise(w*.9)-.5))*(.93+.14*hash(floor(w/vec2(6.4,3.4))+2.));
 a*=1.-side*(.34*smoothstep(.45,.9,vnoise(vec2(w.x*1.1,w.y*.045+7.)))+.2*smoothstep(.5,.9,vnoise(vec2(w.x*4.3,w.y*.12))));
 if(near>0.){
  float b=w.y/.28,row=floor(b);vec2 j=abs(fract(w/vec2(6.4,3.4))-.5),t=(fract(w/vec2(1.6,1.7))-.5)*vec2(1.6,1.7);
  a*=1.+near*(.13*(hash(vec2(row,floor(w.x/3.2+row*.5)))-.5)-.15*side*smoothstep(.4,.5,abs(fract(b)-.5)));
  a*=1.-near*(.36*smoothstep(.486,.496,max(j.x,j.y))+.4*side*smoothstep(.05,.035,length(t)))+near*.14*(vnoise(w*17.)-.5);
 }
 return vec3(1.,.985,.94)*a;}
vec4 wilds(vec3 p,vec3 n,float d){ // moss on what lies flat, curtains of creeper on what stands. a: how much is covered
 vec2 w=face2(p,n);float up=smoothstep(.45,.8,n.y),near=1.-smoothstep(30.,140.,d);
 float hang=vnoise(vec2(w.x*.23,w.y*.035+11.))*.65+vnoise(vec2(w.x*.9,w.y*.16))*.35,lie=vnoise(w*.16+4.)*.6+vnoise(w*.83)*.4;
 float leaf=vnoise(w*5.)*.55+vnoise(w*13.+3.)*.45,f=mix(hang-.02,lie+.1,up)+.15*exp(-max(p.y,0.)*.16)+(leaf-.5)*.24*near;
 vec3 c=mix(vec3(.075,.15,.05),vec3(.32,.45,.15),mix(.45,smoothstep(.25,.75,leaf),near))*(.65+.7*vnoise(w*.35+19.));
 return vec4(c,smoothstep(.56,.6+.05*(1.-near),f));}
// The light that lives in moss, creepers and algae after dark. w: the place on the surface. It comes in patches with bright veins and
// specks, and swells and fades slowly like breath.
vec3 bio(vec2 w,float d){if(uBio<=.003)return vec3(0.);
 float near=1.-smoothstep(10.,70.,d),n=vnoise(w*.13+31.),bed=smoothstep(.34,.72,n*.6+vnoise(w*.47+7.)*.4),vein=1.-smoothstep(.015,.10,abs(vnoise(w*1.5+3.*vnoise(w*.6))-.5)),speck=smoothstep(.70,.88,vnoise(w*12.+5.));
 vec3 c=mix(vec3(.02,.92,.80),vec3(.16,1.,.36),smoothstep(.6,.8,vnoise(w*.071+3.)));c=mix(c,vec3(.10,.42,1.2),smoothstep(.48,.7,vnoise(w*.093+61.)));
 return c*((.06+.94*bed)*(.17+near*(.72*vein*vein+1.25*speck)+.2*(1.-near))+.04)*(.74+.26*sin(uTime*.55+n*14.))*uBio;}
vec3 accent(float h){return h<.4?vec3(.93,.10,.05):h<.62?vec3(1.,.42,.02):h<.82?vec3(1.,.78,.04):vec3(.04,.38,.86);}
vec3 fresh(vec3 b){float hi=max(b.r,max(b.g,b.b)),s=(hi-min(b.r,min(b.g,b.b)))/max(hi,.02); // new paint: white, or one strong colour
 return mix(vec3(mix(.8,.97,smoothstep(.05,.6,hi))),b/max(hi,.05)*.95,smoothstep(.55,.8,s)*step(b.g,max(b.r,b.b)*.98));}
`;

// The joints of a body with a pose of its own. For left and right: arm swing 0 3, spread 1 4, elbow 2 5, thigh 6 8, knee 7 9. Then 10 bob, 11 lean,
// 12 turn of the chest, 13 bend to the side, 14 15 legs apart, 16 nod, 17 look, 18 19 toes, 20 21 fists, 22 23 arms round, 24 frown, 25 shout,
// 26 wind in hair and coat tails, 27 eyes shut, 28 29 how far hems and hair swing to the left and forwards (js/impact.js).
export const JOINTS = 30;
const VERT = /* glsl */`
attribute vec3 aCol; attribute float aGlow;
varying vec3 vW,vN,vC; varying vec2 vUv; varying float vG;
uniform mat4 uReflMat; varying vec4 vR;
#if defined(HIDE)||defined(ROBOT)||defined(TINT)
varying vec3 vB; // the place on the resting body
#endif
#ifdef USE_SKINNING
#include <skinning_pars_vertex>
#endif
#ifdef GROWN
uniform float uGrow;
#endif
#ifdef TINT
attribute vec3 iCol;
#endif
#ifdef PERSON
attribute float aPart,aWear; varying vec3 vRaw; varying vec2 vSew; varying vec4 vP; varying vec4 vT; // vP: place on the resting body and what it is made of. vT: second colour and the print
#ifdef AVATAR
uniform float uP[${JOINTS}]; attribute float aBind; uniform float uEyes; uniform sampler2D uFist,uFace; // uEyes: seen by the one who is in it, so without a head.  how much a point goes along with its limb, for bodies from js/sculptor.js. 2: all the way, the old way
#else
attribute vec4 iA,iPal,iPal2; uniform float uCB,uCrowd,uTempo;
vec3 dye(float f){vec3 c=vec3(mod(f,256.),mod(floor(f/256.),256.),floor(f/65536.))/255.;return c*c;}
#endif
vec3 ry(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x*c+p.z*s,p.y,p.z*c-p.x*s);}
vec3 rx(vec3 p,float a,float py){float c=cos(a),s=sin(a);p.y-=py;return vec3(p.x,p.y*c-p.z*s+py,p.y*s+p.z*c);}
vec3 rz(vec3 p,float a,float px,float py){float c=cos(a),s=sin(a);p.xy-=vec2(px,py);return vec3(p.x*c-p.y*s+px,p.x*s+p.y*c+py,p.z);}
#endif
void main(){
 vec3 p=position,n=normal; vC=aCol; vG=aGlow; vUv=uv;
#if defined(HIDE)||defined(ROBOT)||defined(TINT)
 vB=position;
#endif
#ifdef USE_SKINNING
 mat4 bones=skinWeight.x*getBoneMatrix(skinIndex.x)+skinWeight.y*getBoneMatrix(skinIndex.y)+skinWeight.z*getBoneMatrix(skinIndex.z)+skinWeight.w*getBoneMatrix(skinIndex.w); bones=bindMatrixInverse*bones*bindMatrix;
 p=(bones*vec4(p,1.)).xyz; n=mat3(bones)*n;
#endif
#ifdef PERSON
 float aL=0.,sL=.1,eL=-.15,aR=0.,sR=-.1,eR=-.15,tL=0.,kL=.05,tR=0.,kR=.05,bob=0.,lean=0.,nod=0.,sway=0.,oL=0.,oR=0.,look=0.,hip=0.,turn=0.,side=0.,fL=0.,fR=0.,gL=0.,gR=0.,yL=0.,yR=0.,mood=0.,shout=0.,wind=0.,shut=0.;vec2 loose=vec2(0.);
 float Y=p.y; vP=vec4(p,uv.y); vT=vec4(0.);
 float bw=1.;
 #ifdef AVATAR
 bool sculpt=aBind<1.5; bw=min(aBind,1.);
 #endif
 vRaw=p;vSew=vec2(aWear,aPart>9.5?2.:0.); // where it is with the arms held out, which is one piece, and what is sewn there. See js/stitch.js
 #ifdef AVATAR
 if(aBind>2.01)vSew.y=aBind-2.; // a lock of hair
 #endif
 if(aPart>1.5&&aPart<5.5){
  vRaw=rz(p,aPart<3.5?.85:-.85,aPart<3.5?.2:-.2,1.42);vSew.y=bw;
  #ifdef AVATAR
  if(sculpt)vP.xyz=rz(p,(aPart<3.5?.85:-.85)*(1.-bw),aPart<3.5?.2:-.2,1.42);
  #endif
  vP.x-=(aPart<3.5?.236:-.236)*bw;vT.w=-1.;}else if(aPart>5.5&&aPart<9.5){
  vRaw=rz(p,aPart<7.5?.16:-.16,aPart<7.5?.1:-.1,.92);vSew.y=bw;
  #ifdef AVATAR
  if(sculpt)vP.xyz=rz(p,(aPart<7.5?.16:-.16)*(1.-bw),aPart<7.5?.1:-.1,.92);
  #endif
  vP.x-=(aPart<7.5?.1:-.1)*bw;vT.w=-2.;}
 #ifdef AVATAR
  aL=uP[0];sL=uP[1];eL=uP[2];aR=uP[3];sR=uP[4];eR=uP[5];tL=uP[6];kL=uP[7];tR=uP[8];kR=uP[9];bob=uP[10];lean=uP[11];
  turn=uP[12];side=uP[13];oL=uP[14];oR=uP[15];nod=uP[16];look=uP[17];fL=uP[18];fR=uP[19];gL=uP[20];gR=uP[21];yL=uP[22];yR=uP[23];mood=uP[24];shout=uP[25];wind=uP[26];shut=uP[27];loose=vec2(uP[28],uP[29]);
 #else
  float st=iA.y,sd=iA.w,quick=step(149.5,uTempo),b=uCB+uCrowd+sd*.12,s1=sin(3.14159*b),pu=pow(.5+.5*cos(6.28318*b),1.5); // uCB: the beat to dance to, see js/tempo.js
  // Every dance has two moves. People change over on their own phrase.
  float ph=b/16.+sd*7.,mv=mix(step(.5,hash(vec2(floor(ph),sd))),step(.5,hash(vec2(floor(ph)+1.,sd))),smoothstep(.94,1.,fract(ph)));
  float gz=sd*50.+uTime*.35; look=(vnoise(vec2(gz,sd*9.))-.5)*1.5;
  if(st<-.5){aL=aR=.05;eL=eR=-.25;lean=.03+.02*sin(uTime*1.3+sd*6.);sway=(sd-.5)*.05;}
  else if(st<.5){float w=iA.x,s=sin(w),c=cos(w);tL=-s*.52-.04;tR=s*.52-.04;kL=max(0.,c)*.85+.07+.1*max(0.,s);kR=max(0.,-c)*.85+.07+.1*max(0.,-s);aL=s*.5;aR=-s*.5;eL=-.3-max(0.,-s)*.35;eR=-.3-max(0.,s)*.35;bob=abs(c)*.045-.03;lean=.045;sway=c*.016;hip=c*.02;look*=.8;}
  else if(st<1.5){
    bob=-pu*.07;kL=kR=.15+pu*.35;tL=-.1-pu*.17+s1*.12;tR=-.1-pu*.17-s1*.12;sway=s1*.1;nod=pu*.25;hip=-s1*.045;oL=.08;oR=-.08;look*=.5;
    aL=mix(-.5+s1*.5,-2.35+pu*.35,mv);aR=mix(-.5-s1*.5,-.35-s1*.2,mv);eL=mix(-1.5,-.5-pu*.7,mv);eR=mix(-1.5,-1.25,mv);sL=.25;sR=-.25;}
  else if(st<2.5){
    bob=mix(pu*.09,-pu*.06,mv);kL=kR=.1+pu*mix(.2,.4,mv);tL=tR=-.05-pu*mix(.1,.2,mv);sL=.3;sR=-.3;nod=pu*.2;look*=.4;sway=s1*.05*mv;hip=s1*.05*mv;oL=.07;oR=-.07;
    aL=mix(-2.7+s1*.25,-2.1,mv);aR=mix((sd>.5?-2.7:-.7)-s1*.25,-2.1,mv);eL=eR=mix(-.35-pu*.3,-.95,mv);float clap=mix(.34,.02,pu);sL=mix(sL,-clap*.6+.1,mv);sR=-sL;}
  else if(st<3.5){
    float q=sin(3.14159*b*.5+.8),u=max(0.,q),v=max(0.,-q);
    tL=mix(-u,-.12-u*.25,mv);kL=mix(u*1.4+.1,.2+u*.45,mv);tR=mix(-v,-.12-v*.25,mv);kR=mix(v*1.4+.1,.2+v*.45,mv);oL=mix(.05,.05+u*.38,mv);oR=mix(-.05,-.05-v*.38,mv);
    aL=q*1.1-.4;aR=-q*1.1-.4;eL=eR=-1.3;sL=mix(.1,.3+v*.5,mv);sR=mix(-.1,-.3-u*.5,mv);bob=-pu*.05;sway=q*mix(.09,.13,mv);hip=q*.05*mv;lean=.1;look*=.4;}
  else if(st<4.5){float w=uTime*.8+sd*40.,f=sd*6.;sway=.03*sin(w*.6)+(fract(f)-.5)*.06;hip=-sway*.8;oL=.05;oR=-.05;nod=sin(w*.7)*.07;kL=.05+.12*step(.5,fract(f));tL=-kL*.5; // everybody stands in their own way
    if(f<2.){aL=-.12+sin(w)*.04;aR=-.62;eR=-1.45+.12*sin(w*.9);nod+=.22;look*=.4;}else if(f<3.5){aL=aR=.22;eL=eR=-.85;sL=.42;sR=-.42;}else if(f<4.6){aL=-.5;aR=-.42;eL=-1.55;eR=-1.62;sL=-.28;sR=.3;}else{aL=-.1+sin(w)*.05;aR=-.05-sin(w*.8)*.05;}}
  else{aL=-.75+s1*.12;aR=-.75-sin(uTime*1.7)*.15;eL=-.7;eR=-.6;sL=.15;sR=-.15;nod=pu*.3;bob=-pu*.03;kL=kR=.08;hip=s1*.02;}
  if(st>.5&&st<3.5){ // Now and then everybody does something that fits the speed of the song: sway to a slow one, step and point to house, skank to a fast one.
    float pf=b/24.+sd*5.,pn=floor(pf),fr=pf-pn,g=step(.42,hash(vec2(pn,sd*3.+1.)))*smoothstep(0.,.05,fr)*(1.-smoothstep(.95,1.,fr));
    if(g>.001){float h=sin(1.5708*b),h2=sin(1.5708*(b-.4)),l=sin(3.14159*(b-.18)),u=pow(max(0.,s1),1.25),v=pow(max(0.,-s1),1.25),z=step(.5,hash(vec2(pn+3.,sd))),a1,a2,e1,e2,o1,o2,t1,t2,k1,k2,w1=.06,w2=.06,sw,le=.04,tn;
      if(uTempo<113.){t1=-.12-max(0.,-h)*.18;t2=-.12-max(0.,h)*.18;k1=-2.*t1;k2=-2.*t2;sw=h*.09;tn=-h*.16;o1=o2=.28;a1=mix(-.4+h2*.3,-2.6,z);a2=mix(-.4-h2*.3,-2.6,z);e1=mix(-.95,-.45,z);e2=e1;o1+=h2*.38*z;o2-=h2*.38*z;}
      else if(quick<.5){t1=t2=-.1-pu*.12;k1=k2=.2+pu*.24;w1+=max(0.,h)*.32;w2+=max(0.,-h)*.32;sw=-h*.08;tn=h*.14;o1=o2=.3;a1=mix(-.95-max(0.,h2)*.5,.1,z);a2=mix(-.95-max(0.,-h2)*.5,-1.6-h2*1.1,z);e1=-1.3;e2=mix(-1.3,-.25,z);o1+=.35*z;}
      else{t1=-.18-u*.7;t2=-.18-v*.7;k1=.28+u*1.05;k2=.28+v*1.05;sw=-s1*.05;tn=l*.28;le=.14;o1=o2=.24;a1=mix(-1.2+l*.5,-.75,z);a2=mix(-1.2-l*.5,-2.35+pu*.2,z);e1=-1.55;e2=mix(-1.55,-.6-pu*.4,z);}
      aL=mix(aL,a1,g);aR=mix(aR,a2,g);eL=mix(eL,e1,g);eR=mix(eR,e2,g);sL=mix(sL,o1,g);sR=mix(sR,-o2,g);tL=mix(tL,t1,g);tR=mix(tR,t2,g);kL=mix(kL,k1,g);kR=mix(kR,k2,g);oL=mix(oL,w1,g);oR=mix(oR,-w2,g);sway=mix(sway,sw,g);lean=mix(lean,le,g);turn=mix(turn,tn,g);hip=mix(hip,0.,g);
      bob=mix(bob,max((.42*cos(t1)+.4*cos(t1+k1))*cos(w1),(.42*cos(t2)+.4*cos(t2+k2))*cos(w2))-.82,g);} }
  float u=uv.x; if(u>5.5)vC*=dye(iPal2.y);else if(u>4.5)vC*=dye(iPal2.x);else if(u>3.5)vC*=dye(iPal.w);else if(u>2.5)vC*=dye(iPal.z);else if(u>1.5)vC*=dye(iPal.y);else if(u>.5){vC*=dye(iPal.x);if(uv.y>9.5){vP.w-=10.;vT=vec4(dye(iPal2.y),1.+floor(fract(sd*17.)*7.));}}
  // builds: broader or slighter, wider at the shoulder or the hip
  float bd=iPal2.z,sh=fract(sd*13.)*2.-1.,body=1.-smoothstep(1.46,1.52,Y)*.7;p.x*=1.+body*(bd*.11+sh*mix(-.08,.08,smoothstep(.9,1.35,Y)));p.z*=1.+body*bd*.15;
  float bl=iPal2.w,mid=smoothstep(.8,1.02,Y)*(1.-smoothstep(1.1,1.34,Y)),tk=step(aPart,1.5)+step(9.5,aPart);p.x*=1.+tk*mid*max(bl,-.4)*.13;p.z*=1.+tk*mid*max(bl,-.3)*(p.z>0.?.3:.1);
  if(aPart>.5&&aPart<1.6){ // faces: a wide or a narrow head, a heavy or a pointed jaw, a long or a short chin, a larger nose
   float h1=fract(sd*31.)*2.-1.,h2=fract(sd*57.)*2.-1.,h3=fract(sd*83.)*2.-1.,low=(1.-smoothstep(1.53,1.63,Y))*smoothstep(1.49,1.52,Y)*smoothstep(-.03,.03,p.z);p.x*=1.+h1*.055+h2*.15*low+max(bl,0.)*.07*low;p.z*=1.-h1*.03;p.y-=h3*.011*low;
   p.z+=(fract(sd*41.)-.35)*.013*exp(-pow((Y-1.622)/.02,2.)-pow(p.x/.02,2.))*step(.05,p.z);}
 #endif
 // Slender limbs, thinned round their own middle.
 if(aPart>1.5&&aPart<9.5){bool arm=aPart<5.5;float x=(arm?.236:.098)*((arm?aPart<3.5:aPart<7.5)?1.:-1.),k=1.-(arm?.09*smoothstep(1.42,1.28,Y):.09*smoothstep(.95,.8,Y)*smoothstep(.02,.14,Y))*bw;p.x=x+(p.x-x)*k;p.z*=k;}
 // Joints turn a little at a time over the length of a sleeve or a knee, so nothing comes apart.
 float q=aPart,tw=clamp((aL-aR)*.14,-.24,.24)+turn;
 if(q>9.5){float s=smoothstep(-.12,.12,p.x),fr=smoothstep(-.12,.1,p.z),k=smoothstep(1.02,.7,Y),t=mix(tR,tL,s),far=mix(max(tL,tR),min(tL,tR),fr);t=mix(t,far,.6)*k+wind*k*(.35+.12*sin(uTime*9.+p.x*7.));p=rx(p,t,.92);n=rx(n,t,0.);t=mix(oR,oL,s)*k*.8;p=rz(p,t,0.,.92);n=rz(n,t,0.,0.);}
 else if(q>5.5){
  bool l=q<7.5;float t=l?tL:tR,k=l?kL:kR,o=l?oL:oR,x=l?.1:-.1,hw=smoothstep(1.03,.84,Y),hs=0.,kw=smoothstep(.6,.4,Y),f=t+k,a=(-(f<0.?f*.75:f*.12)*(1.-min(abs(o),1.))+(l?fL:fR))*smoothstep(.15,.07,Y);
  #ifdef AVATAR
  if(sculpt){hw=bw;hs=(l?.16:-.16)*(1.-bw);} // the skin between hip and thigh turns part of the way
  #endif
  vT.z=clamp(k*.5,0.,1.);
  #ifdef AVATAR
  if(sculpt){kw=smoothstep(.57,.43,Y);p.z+=exp(-pow((Y-.5)/.05,2.))*vT.z*.034*smoothstep(-.01,.05,p.z);} // the kneecap
  #endif
  p=rx(p,a,.1);n=rx(n,a,0.);p=rx(p,k*kw,.5);n=rx(n,k*kw,0.);p=rx(p,t*hw,.92);n=rx(n,t*hw,0.);p=rz(p,o*hw+hs,x,.92);n=rz(n,o*hw+hs,0.,0.);
 }
 else if(q>1.5){
  bool l=q<3.5;float a=l?aL:aR,s=l?sL:sR,e0=l?eL:eR,e=e0*smoothstep(1.22,1.06,Y),x=l?.2:-.2,g=l?gL:gR,w=l?yL:yR;
  #ifdef AVATAR
  if(uv.x<-.5){if(g>.01){int id=int(-uv.x-.5);float sg=l?1.:-1.,h=min(1.,g),out1=(-uv.x-1.-float(id))*.25; // a hand from a model: loose, half closed and a fist, and everything between them. out1: how much further out the arm of this body hangs, see js/shape.js
   vec3 half3=texelFetch(uFist,ivec2(id,0),0).xyz,hn=texelFetch(uFist,ivec2(id,1),0).xyz,fist=texelFetch(uFist,ivec2(id,2),0).xyz,fn=texelFetch(uFist,ivec2(id,3),0).xyz,o=vec3(p.x*sg-out1,p.yz),m=vec3(n.x*sg,n.yz);
   o=o*(1.-h)*(1.-2.*h)+half3*4.*h*(1.-h)+fist*h*(2.*h-1.);m=h<.5?mix(m,hn,h*2.):mix(hn,fn,h*2.-1.);p=vec3((o.x+out1)*sg,o.yz);n=normalize(vec3(m.x*sg,m.yz));}}
  else
  #endif
  if(g>.01&&Y<.86){float sg=l?1.:-1.; // the hand closes: two joints for the fingers, and the thumb folds over them
   if(position.z<.046){float i=-sg*g*1.75*smoothstep(.773,.757,Y),j=-sg*g*1.5*smoothstep(.808,.79,Y);p=rz(p,i,sg*.232,.765);n=rz(n,i,0.,0.);p=rz(p,j,sg*.232,.798);n=rz(n,j,0.,0.);}
   else{float u=g*smoothstep(.865,.815,Y),i=-sg*.95*u,j=1.05*u;p.z-=.034;p=rx(p,j,.85);n=rx(n,j,0.);p.z+=.034;p=rz(p,i,sg*.236,.85);n=rz(n,i,0.,0.);}}
  float tk=1.;vT.z=clamp(-e0*.45,0.,1.);
  #ifdef AVATAR
  if(sculpt&&aPart<5.5){float u=exp(-pow((Y-1.135)/.042,2.))*vT.z;p.z-=u*.036*smoothstep(.01,-.045,p.z);p.x=mix(p.x,l?.236:-.236,u*.16);e=e0*smoothstep(1.2,1.08,Y);} // the point of the elbow
  #endif
  #ifdef AVATAR
  if(sculpt&&bw<1.){float r=l?.85:-.85,y=rz(p,r*(1.-bw),x,1.42).y;tk=mix(smoothstep(.95,1.28,y),1.,bw);e*=bw;a*=bw;s=s*bw+r*(1.-bw);w*=bw;} // and the skin round the shoulder
  #endif
  p=rx(p,e,1.14);n=rx(n,e,0.);p=rx(p,a,1.42);n=rx(n,a,0.);p=rz(p,s,x,1.42);n=rz(n,s,0.,0.);if(w!=0.){p.x-=x;p=ry(p,w);p.x+=x;n=ry(n,w);}p=ry(p,tw*tk);n=ry(n,tw*tk);
 }
 else{
  float hd=q>.5?smoothstep(1.46,1.56,Y):0.,tt=q>.5?tw*(1.-hd)+look*hd:tw*smoothstep(.95,1.28,Y);
  #ifdef AVATAR // a face: brows, lids and mouth, and whatever hangs loose from the head
  if(q>.5&&q<1.1&&uv.x>1.5){ // a head with its own blink, its own open mouth and a picture of its skin
   int id=int(uv.x-1.5);ivec2 at=ivec2(id%512*2,id/512);vec4 lids=texelFetch(uFace,at,0),jaw=texelFetch(uFace,at+ivec2(1,0),0);p+=lids.xyz*min(1.,shut+.15*mood)+jaw.xyz*shout*.7;vRaw=vec3(lids.w,jaw.w,0.);vSew=vec2(-1.,0.);
  }else if(q>.5&&q<1.1&&uv.x>.5)p.y-=shout*.011*smoothstep(1.572,1.558,Y)*smoothstep(1.47,1.515,Y)*smoothstep(0.,.06,p.z); // the jaw of a head from a model
  if(q>.5&&q<1.1&&aBind<1.){float k=(1.-aBind)*min(1.,shut+.22*mood);p.y=mix(p.y,1.6402,k);p.z+=.0035*sin(k*3.1416)+.001*k;} // lids that are part of the skin
  if(q>1.1){
   if(q<1.2){float k=smoothstep(1.74,1.42,Y);p.z-=wind*k*.2;p.y+=wind*k*.07;p.xz+=loose*k*.8;p.xz+=vec2(sin(uTime*11.+Y*17.),cos(uTime*9.+Y*13.))*.012*k*(.25+wind);}
   else if(q<1.3)p.y+=mood*(abs(p.x)*.26-.0185);
   else if(q<1.4){float k=min(.96,shut+.22*mood);p.y=mix(p.y,uv.x>.5?1.6408:1.6435,k);if(uv.x>1.5)p.z+=.0042*k;}
   else{p.y=1.5715+(p.y-1.5715)*(q>1.48?.12+shout*2.5:1.)+(q<1.44?-.013*shout:q<1.48?.006*shout:-.005*shout);p.z+=min(1.,shout*4.)*(abs(fract(q*100.)-.5)<.25?.0165:.0085);} // a closed mouth is part of the face, an open one comes out over it
  }
  #endif
  #ifdef AVATAR
  if(q<.5&&uv.y>.5&&uv.y<3.5||q<.5&&uv.y>4.5&&uv.y<6.5)p.xz+=loose*.3*smoothstep(1.12,.93,Y); // the hem
  #endif
  p=rx(p,nod*hd,1.5);n=rx(n,nod*hd,0.);p=ry(p,tt);n=ry(n,tt);
 }
 // Everybody has the build of a figure drawn for the stage: a small head, a narrow waist, a short trunk on long legs. It is done here, after the
 // joints have turned, so clothes, hats and packs go along and no pose needs to know. The last line of it makes up for the height that was lost.
 if(q>.5&&q<1.5){float t=smoothstep(1.46,1.54,Y),k=1.-.1*t;p=vec3(p.x*k,1.5+(p.y-1.5)*k+.02*t,(p.z+.012)*k-.012);}
 else if(q<.5||q>9.5){float k=smoothstep(-.19,-.14,position.z);p.x*=1.-(.06*smoothstep(1.12,.97,Y)+.15*smoothstep(.97,1.12,Y)*smoothstep(1.36,1.14,Y)+.08*smoothstep(1.2,1.42,Y)*1.25)*k;p.z*=1.-.06*smoothstep(.97,1.12,Y)*smoothstep(1.32,1.16,Y)*k;}
 else if(q<5.5)p.x-=q<3.5?.02:-.02;
 if(q<5.5)p.y-=.04*(q>1.5?1.:smoothstep(.98,1.24,Y));
 if(q<5.5){float lw=q>1.5?1.:smoothstep(.86,1.08,Y);p=rx(p,lean*lw,.92);n=rx(n,lean*lw,0.);p=rz(p,side*lw,0.,.92);n=rz(n,side*lw,0.,0.);p.x+=sway*max(0.,p.y-.9)*1.25;}
#ifdef AVATAR
 if(sculpt&&q>5.5&&q<9.5&&bw<1.){float lw=smoothstep(.86,1.08,p.y)*(1.-bw);p=rx(p,lean*lw,.92);n=rx(n,lean*lw,0.);p=rz(p,side*lw,0.,.92);n=rz(n,side*lw,0.,0.);p.x+=sway*max(0.,p.y-.9)*1.25*(1.-bw);}
 #endif
 if(q>5.5&&q<9.5)p.x*=1.-.06*smoothstep(.3,.9,Y);
 p.x+=hip*smoothstep(.1,.9,p.y);
 p.y+=bob*(q>5.5&&q<9.5?mix(smoothstep(.04,.5,Y),1.,smoothstep(.8,1.3,q<7.5?-tL:-tR)):1.); // feet stay put when the body dips, but go along with a raised thigh: sitting, kneeling
 p*=1.042;
 #ifndef AVATAR
 p*=.93+.13*fract(sd*29.);
 #endif
#endif
#ifdef TINT
 vC=mix(aCol,aCol*iCol,uv.x);
#endif
 #ifdef GROWN
 p*=uGrow; // plants that come up with their era
#endif
 vec4 w=vec4(p,1.);
#ifdef USE_INSTANCING
 w=instanceMatrix*w; n=mat3(instanceMatrix)*n;
#endif
 w=modelMatrix*w; n=mat3(modelMatrix)*n;
#ifdef SWAYTREE
 w.xz+=sin(uTime*1.1+w.xz*.3)*.05*max(0.,p.y-2.);
#endif
#ifdef LEAF
 w.xz+=sin(uTime*1.2+w.xz*.4+w.y*.3)*.035*min(length(p),4.);
#endif
 vW=w.xyz; vN=n; vR=uReflMat*w; gl_Position=projectionMatrix*viewMatrix*w;
#ifdef AVATAR
 if(uEyes>.5&&q>.5&&q<1.5)gl_Position=vec4(2.,2.,2.,1.);
#endif
}`;

const FRAG = /* glsl */`
varying vec3 vW,vN,vC; varying vec2 vUv; varying float vG; varying vec4 vR;
uniform sampler2D uLM; uniform sampler2D uRefl;
#ifdef PERSON
varying vec4 vP; varying vec4 vT; varying vec3 vRaw; varying vec2 vSew; uniform sampler2DArray uWear;
#ifdef AVATAR
uniform sampler2D uSkin,uBumps; // a head from models/cass.bin
#endif
// Reads the tailoring of js/stitch.js. P: a point of the trunk or a limb, A and B: how it changes from pixel to pixel, k: how much flatter than
// round it is, at: which heights are where in the picture. dh: how the cloth rises, ta: light and dye
void sewn(vec3 P,vec3 A,vec3 B,float k,float R,vec4 at,float layer,float w,inout vec2 dh,inout vec2 ta){
  vec2 c=vec2(P.x,P.z*k);float l=max(dot(c,c),1e-5),ax=(c.y*A.x-c.x*A.z*k)/l,bx=(c.y*B.x-c.x*B.z*k)/l,sv=(at.w-at.z)/(at.y-at.x);
  vec4 t=textureGrad(uWear,vec3(atan(c.x,c.y)/6.28318+.5,clamp(at.z+(P.y-at.x)*sv,at.z+.004,at.w-.004),layer),vec2(ax/6.28318,A.y*sv),vec2(bx/6.28318,B.y*sv));
  vec2 s=(t.rg-.50196)*2.51;dh+=w*vec2(s.x*R*ax+s.y*A.y,s.x*R*bx+s.y*B.y);ta+=w*t.ba;}
#endif
uniform sampler2DArray uRelief; uniform float uReal,uPour; float pour=0.; // pour: how much rain reaches this spot
float realAt(float d){return uDetail<=0.?0.:uReal*(1.-smoothstep(45.,90.,d));}
vec3 bent(vec3 N,vec3 p,float h){vec3 dx=dFdx(p),dy=dFdy(p),a=cross(dy,N),b=cross(N,dx);float t=dot(dx,a);return normalize(N-sign(t)*(dFdx(h)*a+dFdy(h)*b)/max(abs(t),1e-9));} // a surface that rises by h
vec4 rise(vec2 p,float layer){vec4 t=texture(uRelief,vec3(p,layer));t.xy=(t.xy-.50196)*2.;return t;}
#ifndef INTERIOR
// Rain on something. p: the place on it in metres, up: 1 lying flat, 0 upright. x: how far the water stands out, y: how much of it is there.
vec2 rainOn(vec2 p,float up){
 float h=0.,m=0.;
 for(int k=0;k<2;k++){float s=k==0?26.:58.;vec2 g=p*s,i=floor(g),f=fract(g)-.5;float n=hash(i+float(k)*7.),life=fract(uTime*(.02+.05*n)+n*9.),r=(.10+.34*pow(hash(i+11.),2.))*smoothstep(0.,.08,life)*(1.-smoothstep(.75,1.,life))*step(n,k==0?.34:.42);
  float d=length((f-(vec2(hash(i+3.),hash(i+5.))-.5)*.4)*vec2(1.,mix(.8,1.,up)))/max(r,.01),a=sqrt(max(0.,1.-d*d));h=max(h,a*r/s*.8);m=max(m,smoothstep(0.,.35,a));}
 if(up<.9){float gx=p.x*11.,ix=floor(gx),n=hash(vec2(ix,2.)),q=fract(p.y*.42+uTime*(.10+.22*n)+n*7.),sway=(n-.5)*.4+.14*sin(p.y*9.+n*40.)+.05*sin(p.y*31.),x=(fract(gx)-.5-sway)*(1.-up);
  float w=.13*smoothstep(0.,.03,q)*(1.-smoothstep(.03,.55,q))+.02,a=sqrt(max(0.,1.-x*x/(w*w)))*step(n,.42)*step(q,.6);h=max(h,a*w/11.*.7);m=max(m,smoothstep(0.,.4,a)*(1.-q*1.3));}
 return vec2(h,m*pour);}
uniform sampler2D uUnder; uniform vec4 uHoles[6];
vec3 deckLight(vec2 uv,float d){d=clamp(d,0.,3.);return texture2D(uUnder,(uv+vec2(mod(d,2.),floor(d*.5)))*.5).rgb;}
vec3 underLight(vec3 p,vec3 n){ // four decks below the Warren, blended where they meet
  vec3 q=p+n*.7;float t=(${UNDER.top.toFixed(2)}-q.y)/${UNDER.deck.toFixed(1)},d=floor(t),f=t-d;
  vec2 uv=clamp((q.xz-vec2(${UNDER.x.toFixed(1)},${UNDER.z.toFixed(1)}))/${UNDER.size.toFixed(1)},.002,.998);
  float k=f>.5?smoothstep(.7,1.,f)*.5:.5-.5*smoothstep(0.,.3,f);
  vec3 l=mix(deckLight(uv,d),deckLight(uv,d+(f>.5?1.:-1.)),k);
  return vec3(.075,.085,.078)+(1.-exp(-l*2.5))*1.15*(.8+.2*n.y);
}
#endif
#ifndef INTERIOR
uniform samplerCube uEnvA,uEnvB; uniform vec3 uEnvPA,uEnvPB; uniform float uEnvMix,uEnvOn; uniform sampler2D uTall;
float tall(vec2 p){return texture2D(uTall,p/${TALL.size.toFixed(1)}+.5).r*${TALL.high.toFixed(1)};}
// The surroundings as seen towards a point in the world.
vec3 envAt(vec3 q,float lod){return mix(textureLod(uEnvA,q-uEnvPA,lod).rgb,textureLod(uEnvB,q-uEnvPB,lod).rgb,uEnvMix);}
float openSky; // 1 when the last reflected ray got away
vec3 cityRefl(vec3 p,vec3 r,float lod){
  float far=r.y<-.002?min(400.,p.y/-r.y):400.,t=2.2,last=0.;openSky=step(399.,far);
  for(int i=0;i<16;i++){
    if(t>far)break; vec3 q=p+r*t; if(q.y>${TALL.high.toFixed(1)})break;
    if(q.y<tall(q.xz)){for(int k=0;k<3;k++){float m=(t+last)*.5;vec3 w=p+r*m;if(w.y<tall(w.xz))t=m;else last=m;} far=t;openSky=0.;break;}
    last=t;t*=1.36;
  }
  return envAt(p+r*far,lod);
}
#endif
#if defined(MAP)||defined(FACADE)||defined(FLATS)||defined(LEAF)
uniform sampler2D map;
#endif
#ifdef INTERIOR
uniform vec3 uCA,uCF,uPL[4],uAim[4],uPC[4],uBall; uniform float uBallAmt,uCP;
#endif
#ifdef GROUND
uniform vec4 uTraffic[6];
#endif
#ifdef ALPHA
uniform float uAlpha;
#endif
#ifdef RISING
uniform float uRise;
#endif
#ifdef INTERIOR
uniform float uOld;
#endif
#ifdef AVATAR
uniform float uGhost,uEyes;
uniform highp sampler2DShadow uShMap; uniform mat4 uShM; uniform vec4 uShK; uniform vec3 uShD; // js/shade.js. uShK: how strong in the sun, how strong otherwise, one pixel
float lightAt(vec3 p,vec3 n){if(uShK.y<=0.)return 1.;vec3 q=(uShM*vec4(p+n*.016+uShD*.01,1.)).xyz;q.z=min(q.z,.9995);float s=texture(uShMap,q)*2.;
 for(int i=0;i<8;i++){float a=float(i)*.7854+.3;s+=texture(uShMap,vec3(q.xy+vec2(cos(a),sin(a))*uShK.zw*((i&1)==1?2.6:1.5),q.z));}return s*.1;}
#endif
#if defined(TINT)&&!defined(ROBOT)&&!defined(HIDE)
varying vec3 vB;
#endif
#ifdef ROBOT
varying vec3 vB; uniform float uWorn; // the place on the resting body, and how many years it has been out in the rain
#endif
#ifdef HIDE // the skin of a xenoform. vUv.x: how much of the fire inside shows through, vUv.y: how wet it is
varying vec3 vB; uniform vec3 uHot; uniform float uFire;
vec3 hash3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
vec2 scales(vec3 p){vec3 i=floor(p-.5),f=p-i;float a=9.,b=9.;for(int k=0;k<8;k++){vec3 o=vec3(k&1,(k>>1)&1,(k>>2)&1),q=o+.15+.7*hash3(i+o)-f;float d=dot(q,q);if(d<a){b=a;a=d;}else b=min(b,d);}return sqrt(vec2(a,b));}
#endif
#ifdef CLUB_WALL
uniform vec4 uClubBreach;
#endif
void main(){
 #ifdef CLUB_WALL
 if(uClubBreach.w>0.){
   vec3 gap=vW-uClubBreach.xyz;
   if(abs(gap.z)<3.4 && length(gap.xy)<uClubBreach.w+.13*sin(gap.x*19.+gap.y*12.)) discard;
 }
 #endif
 #ifdef AVATAR // see-through the old way: every other dot is missing
 float gone=floor(uEyes/10.),seen=uEyes-gone*10.;gone=max(gone/16.,uGhost);if(seen>1.5&&vT.w<-.5&&vT.w>-1.5){float near=distance(cameraPosition,vW);gone=max(gone,1.-smoothstep(.13,.24,near));if(vP.y>1.24)gone=max(gone,(1.-smoothstep(.62,.8,near))*smoothstep(1.24,1.28,vP.y));} // an arm right in front of your eyes: rather gone than cut open. The shoulders go sooner uEyes: 1 or 2, and 10 for every 16th that the body has faded while you look over your shoulder
 if(seen>.5&&vT.w>-.5&&(seen>1.5||vP.y>1.38||!gl_FrontFacing))discard;
 if(gone>.01){vec2 g=mod(floor(gl_FragCoord.xy*.5),4.);if((mod(g.x*2.+g.y*3.,4.)*4.+mod(g.x*3.+g.y,4.)+.5)/16.<gone)discard;}
 #endif
 vec3 N=normalize(vN); vec3 V=cameraPosition-vW; float dist=length(V); V/=dist;
 #ifdef TWOSIDE
 if(!gl_FrontFacing)N=-N;
 #endif
 #ifdef SCRAP // rubble in your face while you fight through your own eyes. uClose: from how near
 if(dist<uClose&&hash(floor(gl_FragCoord.xy))>smoothstep(uClose*.7,uClose,dist))discard;
 #endif
 #if defined(PERSON)&&!defined(AVATAR)
 if(dist<2.4&&hash(floor(gl_FragCoord.xy))>(uSolid>.5?smoothstep(.28,.5,dist):smoothstep(1.1,2.4,dist)))discard; // so a crowd does not block the view. uSolid: only whoever you stand in
 #endif
 #ifdef PERSON
 // Folds gather at the elbows, knees, waist and hems. Denim, knits and quilting each catch the light in their own way.
 int mt=int(vP.w+.5); float close=1.-smoothstep(4.,13.,dist); vec3 cloth=vec3(1.); float shade=1.,wet=0.,occ=1.,strand=.5; if(mt==11)mt=5; vec3 N0=N; // wet: how much the skin shines, occ: hollows that get less light
 {
  vec3 q=vP.xyz; float j=vT.w<-1.5?exp(-pow(abs(q.y-.5)/.09,2.))+exp(-pow(abs(q.y-.14)/.08,2.))*1.2:exp(-pow(abs(q.y-1.14)/.09,2.))*(vT.w<-.5?1.:.55);if(vT.w<-.5)j*=.55+1.9*vT.z;
  float a=atan(q.x,q.z),u=q.x*17.+q.z*11.,fine=1.-smoothstep(2.2,6.5,dist),wob=dist<13.||mt==5?vnoise(vec2(u,q.y*9.)):.5,h=0.;
  #ifdef AVATAR
  float sewK=close;
  #else
  float sewK=1.-smoothstep(3.5,6.5,dist); // in a crowd only the nearest
  #endif
  bool shoe=vSew.x>50.&&sewK>0.,made=vSew.x>.5&&vSew.x<50.&&sewK>0.;vec2 dh=vec2(0.),ta=vec2(0.);
  if(made){
   vec3 A=dFdx(vRaw),B=dFdy(vRaw),R=vRaw;float w=vSew.y,l=floor(vSew.x-.5),o=R.x<0.?-1.:1.;
   if(w>1.5)sewn(R,A,B,1.25,.2,vec4(0.,.95,.3,1.),l,1.,dh,ta);
   else if(vT.w>-1.5){if(w<.5)sewn(R,A,B,1.4,.16,vec4(.88,1.52,0.,.5),l,1.,dh,ta);else{R.x*=o;A.x*=o;B.x*=o;R.xy-=vec2(.2,1.42);const mat2 q=mat2(.65998,-.75128,.75128,.65998);R.xy=q*R.xy+vec2(-.036,1.42);A.xy=q*A.xy;B.xy=q*B.xy;sewn(R,A,B,1.,.055,vec4(.88,1.5,.5,1.),l,1.,dh,ta);}
    #ifdef AVATAR
    if(l<13.&&w<1.){float d=(w-.5)*.075;h-=.0016*exp(-d*d/4e-6)-.0009*exp(-pow((d-.006)/.006,2.))*(.6+.8*vnoise(vec2(q.y*90.+q.z*70.,3.)));ta.x*=1.-.3*exp(-d*d/5e-6);} // the sleeve is set in here
    #endif
   }else{float up=1.-w;if(up>.02)sewn(R,A,B,1.4,.16,vec4(.8,1.06,0.,.3),l,min(1.,up/.98),dh,ta);if(up<.98){R.x*=o;A.x*=o;B.x*=o;R.xy-=vec2(.1,.92);const mat2 q=mat2(.98723,-.15932,.15932,.98723);R.xy=q*R.xy+vec2(.002,.92);A.xy=q*A.xy;B.xy=q*B.xy;sewn(R,A,B,1.,.085,vec4(0.,.95,.3,1.),l,up>.02?1.-up/.98:1.,dh,ta);}}
   dh*=(.9+.6*min(j,1.))*sewK/close;
  }
  float cut=9.,trim=0.;
  if(shoe&&close>0.){ // a trainer: toe cap, eyelets, side panel and heel, each with a row of stitching
   vec3 s=q;s.x=abs(s.x);float eye=max(s.x-.0215-.1*max(0.,.1-s.y),max(s.z-.125,.028-s.z)),toe=.128-.35*(s.y-.05)-1.1*s.x*s.x/.05-s.z,heel=s.z+.03+.45*(s.y-.06),side=abs(s.z-.028-.75*(s.y-.062))-.0085+.12*(s.y-.05),low=s.y-.047;
   cut=min(min(abs(eye),abs(toe)),min(abs(heel),s.y<.1&&eye>.004?abs(side):9.));float on=max(max(step(toe,0.),step(heel,0.)),step(max(eye,-s.z+.03),0.));trim=max(on*.55,s.y<.1&&eye>.004?step(side,0.):0.);
   h+=(on*.0012+trim*.0004)-.0011*exp(-cut*cut/2.2e-6);float run=fract((s.z*1.3+s.y+s.x)/.0052);h-=.0006*exp(-pow((cut-.0036)/.0011,2.))*step(.3,run)*fine;
   if(s.y>.108&&s.z<.03)h+=.0007*sin(s.y*900.)*fine; // the padded collar
  }
  if(close<=0.)h=0.; else if(shoe)h+=vnoise(vec2(q.z*420.,q.y*420.+q.x*300.))*.00012*fine; else if(made&&mt<4){h+=mt==3?(vnoise(vec2(u*2.,q.y*30.+wob*3.))-.5)*.0011:(vnoise(vec2(u*1.2,q.y*13.+wob*2.))-.5)*.0018;if(fine>0.&&mt<3)h+=(vnoise(vec2(a*70.,q.y*430.))+vnoise(vec2(a*210.,q.y*90.))-1.)*.00013*fine;}
  else if(mt==1||mt==2){h=(vnoise(vec2(u*1.2,q.y*13.+wob*2.))-.5)*.0068+(1.-abs(2.*vnoise(vec2(u*.9+q.y*7.,q.y*21.-u*.7))-1.))*.0026+j*sin(q.y*74.+wob*9.+u*1.7)*.0015*(.4+wob);if(fine>0.)h+=(vnoise(vec2(a*70.,q.y*430.))+vnoise(vec2(a*210.,q.y*90.))-1.)*.00013*fine;}
  else if(mt==3)h=(vnoise(vec2(u*2.,q.y*30.+wob*3.))-.5)*.0045+j*sin(q.y*120.+wob*9.)*.0013;
  else if(mt==4)h=fine*((vnoise(vec2(a*34.,q.y*310.))-.5)*.00016+(vnoise(vec2(a*9.,q.y*70.))-.5)*.0004);
  else if(mt==5)h=(vnoise(vec2(a*70.,q.y*6.+wob))-.5)*.0003*fine+sin(a*46.+wob*9.)*.0004*(1.-smoothstep(.4,1.4,fwidth(a*46.)));
  else if(mt==6){float rb=a*(vT.w<-.5?15.:34.),kn=q.y*150.+abs(fract(rb/3.14159)-.5)*1.6;h=(abs(sin(rb))*.0021+abs(sin(kn*3.14159))*.0006*fine)*(1.-smoothstep(.5,1.5,fwidth(rb)))*(1.-smoothstep(3.,8.,dist));shade=.8+h*95.;} // ribs, knitted
  #ifndef AVATAR
  if(vSew.x>.5&&!made&&mt<4)h*=smoothstep(6.,10.,dist);
  #endif
  vec3 dx=dFdx(vW),dy=dFdy(vW),r1=cross(dy,N),r2=cross(N,dx); float dt=dot(dx,r1);
  vec3 g=sign(dt)*((dFdx(h)+dh.x)*r1+(dFdy(h)+dh.y)*r2); N=normalize(N-g/max(abs(dt),1e-9)*close+V*1e-4);
  #ifdef AVATAR
  bool real=mt==4&&vSew.x<-.5;vec3 pores=vec3(.5,.5,.37);
  if(real){pores=texture2D(uBumps,vRaw.xy).xyz;vec2 da=dFdx(vRaw.xy),db=dFdy(vRaw.xy),s=pores.xy*2.-1.;vec3 T=r1*da.x+r2*db.x,B=r1*da.y+r2*db.y;float k=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-20))*sign(dt);N=normalize(N*sqrt(max(.05,1.-dot(s,s)))+(T*s.x-B*s.y)*k*close);}
  #else
  const bool real=false;
  #endif
  if(mt==1||mt==2||mt==3)shade=1.+clamp(h*62.,-.28,.17)*close;
  if(shoe&&close>0.){float g=dot(vC,vec3(.33));cloth*=mix(1.,g>.45?.8:1.5,trim*.7*close)*(1.-.45*exp(-cut*cut/2.6e-6)*close);cloth*=1.-.25*smoothstep(.06,.035,q.y);shade=1.;}
  if(made){float o=ta.x/.784,sewed=smoothstep(.82,.9,ta.y);shade*=mix(1.,o,sewK);occ*=mix(1.,min(1.,o),.5*sewK);cloth=mix(vec3(1.),vec3(min(ta.y,.784)/.392),sewK);cloth=mix(cloth,mt==2?vec3(.52,.3,.11)/max(vC,vec3(.03)):cloth*1.35+.1/max(vC,vec3(.06))*.35,sewed*sewK*.9);}
  if(mt==2&&!made){float worn=smoothstep(.0,.09,q.z)*(exp(-pow(abs(q.y-.56)/.16,2.))*.5+.1);cloth=mix(vec3(1.),vec3(1.5,1.45,1.35),worn)*(.94+.12*mix(.5,hash(floor(vec2(a*60.,q.y*420.))),close));}
  if(mt==1||mt==2||mt==6)cloth*=1.+(vnoise(vec2(a*9.,q.y*11.))-.5)*.09*close+(hash(floor(vec2(a*150.,q.y*560.)))-.5)*.09*fine; // wear, and the yarn
  if(mt==5)cloth=.8*vec3(.62+.36*vnoise(vec2(a*14.,q.y*3.))+(.3*vnoise(vec2(a*95.,q.y*5.+wob))+.34*vnoise(vec2(a*230.+q.x*40.,q.y*4.+wob))*fine)*close);
  if(mt==5)cloth*=mix(vec3(1.),vC/max(max(vC.r,max(vC.g,vC.b)),.02),.35); // light passes through a strand and takes on more of its colour
  strand=.5;
  #ifdef AVATAR
  if(mt==5&&vSew.x<.5&&vSew.y>.01){ // a lock: strands along it, that end one by one
   float id=floor(vSew.y*.5),t=vSew.y-2.*id,u=vG*(1.+.25*t)+id*7.3,s1=vnoise(vec2(u*5.,t*1.3+id)),s2=vnoise(vec2(u*17.,t*2.+id));strand=s1*.55+s2*.45;
   if(fine>.0&&t>.35&&max(smoothstep(.5,1.,t)*.95,smoothstep(.55,1.,abs(vG))*smoothstep(.3,.7,t)*.8)>.25+.95*vnoise(vec2(u*8.,id+t*.4)))discard;
   cloth*=(.3+.88*strand)*(.92+.16*fract(id*.37))/.72;}
  #endif
  if(mt==4&&!real)cloth=mix(vec3(1.),vec3(1.12,.86,.82),smoothstep(.036,.0,length((q-vec3(sign(q.x)*.054,1.612,.075))*vec3(.6,1.,.6)))*step(1.5,q.y)*.5); // colour in the cheeks
  if(mt==4){
   cloth*=mix(vec3(1.),mix(vec3(1.05,.96,.93),vec3(.95,.99,1.),vnoise(vec2(a*5.,q.y*29.))),close*(vT.w>-.5&&q.y>1.5?.25:.6)); wet=.6;
   if(vT.w>-.5&&q.y>1.44){ // a face is never one colour: shadow under the chin and in the sockets, a red nose and ears, creases, nostrils and lips
    float s=abs(q.x),f=smoothstep(.02,.07,q.z),e=length(vec2((s-.041)/.03,(q.y-1.652)/.02));
    occ*=1.-.5*smoothstep(1.54,1.512,q.y)*smoothstep(1.43,1.49,q.y)*smoothstep(-.05,.02,q.z)*smoothstep(.066,.05,q.z);if(vUv.x<.5){occ*=1.-.2*exp(-e*e)*f;occ*=1.-.2*exp(-pow(length(vec2(s/.015,(q.y-1.5995)/.006)),2.))*f;occ*=1.-.2*exp(-pow(length(vec2(s/.02,(q.y-1.551)/.006)),2.))*f;
    occ*=1.-.55*exp(-pow(length(vec2((s-.0058)/.0032,(q.y-1.6042)/.0019)),2.))*step(.09,q.z);
    cloth=mix(cloth,cloth*vec3(1.1,.87,.84),.4*max(smoothstep(.09,.096,s)*step(1.6,q.y),exp(-pow(length(vec3(s,q.y-1.614,q.z-.118)*vec3(1.,1.,.7))/.019,2.))));
    float m=sqrt(max(0.,1.-pow(s/.0232,2.))),lip=smoothstep(.0018,-.0012,q.y-(1.5722+m*(.0076-.0018*exp(-pow(s/.004,2.)))))*smoothstep(-.0018,.0012,q.y-(1.5712-m*.0106))*step(.07,q.z)*step(.001,m);occ*=1.-.5*exp(-pow((q.y-1.5712-2.6*s*s)/.0011,2.))*smoothstep(.0232,.018,s)*step(.07,q.z);cloth=mix(cloth,cloth*vec3(.97,.74,.73),lip);wet+=lip*1.3+.35*exp(-pow(s/.03,2.))*f;}else wet+=.3*exp(-pow(s/.03,2.))*f+.7*exp(-pow(length(vec2(s/.024,(q.y-1.57)/.01)),4.))*f; // a head from a model has all that painted on
    #ifdef AVATAR
    if(real){vec3 c=texture2D(uSkin,vRaw.xy).rgb;cloth=mix(c*c*2.2,vec3(1.),smoothstep(1.55,1.475,q.y));wet+=(.4-pores.z)*1.6;}
    #endif
   }
  }
  if(mt==8){ // the eye: a wet ball with a painted iris
   vec2 e=vec2(abs(q.x)-.0398,q.y-1.6478+.0022*step(.5,vUv.x));float r=length(e),t=atan(e.y,e.x);cloth=mix(vec3(.7,.66,.64),vec3(.74,.52,.48),smoothstep(.009,.021,abs(e.x))*.7);cloth*=1.-.12*step(.62,vnoise(vec2(e.x*900.,e.y*2600.)));
   float ir=smoothstep(.0091,.0085,r);vec3 col=(vC*1.25+.012)*(.6+.8*vnoise(vec2(t*9.,r*260.)))*(.7+smoothstep(.0074,.004,r)*.9)*smoothstep(.0094,.0072,r)*(1.+1.1*smoothstep(.002,-.0065,e.y));cloth=mix(cloth,col,ir);cloth*=1.-smoothstep(.0038,.0032,r)*.97;
   vec2 g=vec2(q.x-sign(q.x)*.0398,e.y);cloth+=1.5*smoothstep(.0019,.0012,length(g-vec2(.0031,.0034)))+.5*smoothstep(.0012,.0006,length(g-vec2(-.0034,-.0034))); // light caught in it, on the same side in both
   cloth/=max(vC,vec3(.004));occ*=(1.-.45*smoothstep(1.6505,1.6575,q.y))*(1.-.4*smoothstep(.0145,.0205,abs(e.x)));}
  #ifdef AVATAR
  if(mt==9){ // brows: short hairs that thin out at the edges
   vec2 e=vec2(abs(q.x),q.y-1.6765+.007*step(.5,vUv.x));float k=(e.x-.0185)/.0455,c=clamp(k,0.,1.),mid=-.0022+.0098*c-.0092*c*c*c,w=.0028*smoothstep(-.03,.12,k)*(1.-.82*smoothstep(.4,1.02,k))*step(k,1.03),n=vnoise(vec2(e.x*900.-e.y*700.,e.y*160.));if(abs(e.y-mid)>w*(.86+.28*n))discard;cloth=(vC*(.6+.4*n)+vec3(.075,.048,.035))/max(vC,vec3(.004));}
  if(int(vP.w+.5)==11&&q.y>1.6){ // the hairline
   float ln=mix(1.57,1.725-4.*q.x*q.x,smoothstep(.046,.07,q.z));if(q.y-ln<.009*vnoise(vec2(q.x*520.,3.)))discard;}
  #endif
  if(vT.w>.5&&q.z>.03&&mt==1){ // prints on the chest
   vec2 m=vec2(q.x,q.y-1.27);float k=vT.w,w=fwidth(q.y)*1.2+.0008,d=1.;
   if(k<1.5)d=abs(m.y)-.03; else if(k<2.5)d=abs(length(m)-.05)-.011; else if(k<3.5)d=max(abs(fract(q.y*13.)-.5)/13.-.018,-m.y-.16);
   else if(k<4.5)d=min(max(abs(m.x)-.075,abs(m.y-.02)-.009),max(abs(m.x)-.05,abs(m.y+.012)-.009)); else if(k<5.5)d=max(abs(m.x)+abs(m.y)-.062,-(abs(m.x)+abs(m.y)-.034));
   cloth=mix(cloth,vT.rgb/max(vC,vec3(.02)),1.-smoothstep(-w,w,d));
  }
 }
 #endif
 #ifdef RISING
 if(vW.y>uRise+vnoise(vW.xz*.35)*5.-2.5)discard; // buildings that go up while you watch
 #endif
 vec3 base=vC; float glow=vG;
 #ifdef PERSON
 if(mt==13){vec3 q=.5+.5*cos(6.2832*(vP.y*2.2-uTime*.05+vec3(0.,.67,.33)));base=.03+.92*q*q;} /* a lamp in every colour */
 #endif
 #ifdef PERSON
 if(mt==5)glow=0.; // there it says how far across a lock it is
 #endif
  float alpha=1.;
 #ifdef ROBOT
 if(glow<.5){ // paint worn down to the metal, rust and oil in the hollows, plates with a gap between them
  float nr=1.-smoothstep(12.,34.,dist),big=vnoise(vB.xy*3.1+vB.z*2.3),chip=vnoise(vB.xy*17.+vB.z*21.)*.62+vnoise(vB.zy*43.+vB.x*37.)*.38,bare=smoothstep(.83-.12*uWorn,.88-.12*uWorn,chip+.1*big)*nr*(.3+.5*uWorn);
  vec3 qp=vB*vec3(3.3,3.1,3.7)+.31,cl=floor(qp-.5);float tone=fract(sin(dot(cl,vec3(12.99,78.23,37.72)))*4375.8);
  if(vUv.x>2.5){base*=.8+.36*tone;if(mod(cl.y,4.)==1.)base=mix(base,mix(vec3(.03,.2,.62),vec3(.42,.3,.07),step(.5,uWorn)),.85);}
  else if(vUv.x>.5&&vUv.x<1.5)base=mix(base,vec3(.03),smoothstep(.46,.54,abs(fract((vB.x+vB.y+vB.z)*4.5)*2.-1.))*.92); // warning stripes
  vec3 b=abs(fract(qp)-.5);float gap=1.-smoothstep(.004,.014,min(b.y,b.x+.012)),rust=uWorn*smoothstep(.42,.72,big*.6+chip*.5);
  base=mix(base,vec3(.42,.43,.45),bare*(1.-rust));base=mix(base,mix(vec3(.24,.09,.035),vec3(.4,.19,.07),chip),rust*.8);base*=(1.-.5*gap*nr)*(.8+.35*big)*(1.-.35*uWorn*smoothstep(.5,.0,vB.y));
  float edge=smoothstep(.012,.02,b.y)*(1.-smoothstep(.022,.034,b.y));base*=1.+.35*edge*nr; // light along the lip of a plate
  if(vUv.x>2.5&&mod(cl.y,3.)==0.&&b.y<.011){base=mix(vec3(.3,.75,1.),vec3(1.,.3,.08),step(.5,uWorn));glow=mix(1.2,.8,step(.5,uWorn))*nr;} // a line of light in some of the gaps
 }else if(vUv.x>1.5&&vUv.x<2.5){float f=clamp(dot(N,V),0.,1.),r=acos(f)*5.2;base=mix(base,vec3(.9,.97,1.)*max(base.r,max(base.g,base.b)),smoothstep(.95,.99,f)*.7);base*=.35+.65*smoothstep(.12,.3,abs(fract(r)-.5))*(.4+.6*f);} // rings of a lens
 #endif
 #ifdef HIDE
 {
  float nr=1.-smoothstep(9.,26.,dist),h=0.;vec2 big=scales(vB*vec3(7.,5.5,7.)+vnoise(vB.xy*5.)*.5);float rift=big.y-big.x,soot=vnoise(vB.xy*3.1+vB.z*2.3);
  if(nr>0.){vec2 s=scales(vB*vec3(24.,19.,24.));float seam=smoothstep(.0,.3,s.y-s.x),fold=vnoise(vB.xy*vec2(21.,9.)+vB.z*13.);h=seam*.0017+fold*.0045+vnoise(vB.xy*70.+vB.z*51.)*.0008+smoothstep(0.,.2,rift)*.0035*vUv.x;base*=mix(1.,.8+.24*seam,nr);}
  base*=.85+.65*soot;
  vec3 dx=dFdx(vW),dy=dFdy(vW),r1=cross(dy,N),r2=cross(N,dx);float dt=dot(dx,r1);vec3 g=sign(dt)*(dFdx(h)*r1+dFdy(h)*r2);N=normalize(N-g/max(abs(dt),1e-9)*nr*(1.-min(glow,1.))+V*1e-4);
  float fire=(1.-smoothstep(.015,.075,rift))*vUv.x*smoothstep(.42,.7,soot)*(.8+.2*sin(uTime*1.7+vB.y*3.))*uFire*(1.-.5*smoothstep(12.,40.,dist)); // it breathes, slowly
  base=mix(base,uHot,clamp(fire,0.,1.));glow=max(glow,min(fire,1.)*1.25);
 }
 #endif
 #ifdef PERSON
 base*=cloth*shade;
 #endif
 #ifndef INTERIOR
 vec2 uq=abs(vW.xz-vec2(-288.,206.));
 float under=step(max(uq.x-78.,uq.y-76.),0.)*smoothstep(-.1,-1.6,vW.y); // below the streets of the Warren
 #if defined(GROUND)||defined(SEA)
 for(int i=0;i<6;i++){vec4 h=uHoles[i];if(vW.x>h.x&&vW.z>h.y&&vW.x<h.z&&vW.z<h.w)discard;} // stairs and lifts go down here
 #endif
 #endif
 float sunSh=1.,lampSh=1.;
 #ifdef AVATAR
 {float s=lightAt(vW,N0);if(mt==5)s=1.;else if((mt==4||mt==9)&&vT.w>-.5&&vP.y>1.5)s=mix(s,1.,.75);sunSh=1.-uShK.x*(1.-s)*smoothstep(.0,.3,dot(N0,uShD));lampSh=1.-uShK.y*(1.-s)*smoothstep(.12,.6,dot(N0,uShD));} // the shadow you cast on yourself
 #endif
 vec3 L,alive=vec3(0.); // alive: what the overgrowth gives off
 #ifdef INTERIOR
  #ifdef PERSON
  float er=0.;
  #else
  float er=uOld;
  #endif
  float fut=max(er,0.),past=max(-er,0.);
  float real=realAt(dist);
  #if defined(GROUND)||(defined(MAP)&&!defined(CUT))||defined(GRIT)
  if(real>0.){vec4 a=rise(face2(vW,N)*.7,1.);N=normalize(N+(abs(N.y)>.6?vec3(a.x,0.,a.y):vec3(abs(N.z)*a.x,a.y,abs(N.x)*a.x))*.5*real*(1.-smoothstep(12.,34.,dist)));}
  #endif
  L=uCA*(.65+.35*N.y);
  for(int i=0;i<4;i++){
    vec3 d=uPL[i]-vW;
    float r2=max(.01,dot(d,d));
    vec3 lightDir=d*inversesqrt(r2);
    float cone=smoothstep(.974,.996,dot(-lightDir,uAim[i]));
    float wash=dot(uAim[i],uAim[i])<.5 ? 1. : .29+2.8*cone;
    L+=uPC[i]*wash*(max(dot(N,lightDir),0.)*.8+.2)*(42./(42.+r2));
  }
  if(uBallAmt>.01){vec3 d=normalize(vW-uBall);float a=atan(d.x,d.z)/6.28318+uTime*.015,e=asin(clamp(d.y,-1.,1.))/3.14159;
   vec2 g=vec2(a*34.,e*17.);vec2 c=fract(g)-.5;float k=hash(floor(vec2(mod(g.x,34.),g.y)));
   L+=uBallAmt*smoothstep(.22,.1,length(c+(k-.5)*.4))*step(.45,k)*vec3(1.6,1.6,1.7)*max(dot(N,-d),0.);}
 #else
  // Little daylight reaches the bottom of the walled city, and its lamps burn all day.
  vec2 kq=abs(vW.xz+N.xz*1.5-vec2(${WARREN.x.toFixed(1)},${WARREN.z.toFixed(1)}));
  float kd=max(kq.x,kq.y),kin=1.-smoothstep(69.,71.5,kd);
  #if defined(WILD)
  float er=1.,fut=1.,past=0.;
  #elif defined(PURE)
  float er=-1.,fut=0.,past=1.;
  #elif defined(PERSON)
  float er=0.,fut=max(eraAt(vW),0.)*(1.-kin),past=0.;
  #else
  float er=eraAt(vW)*(1.-under),fut=max(er,0.)*(1.-kin),past=max(-er,0.);
  #endif
  float deep=kin*(1.-smoothstep(16.,150.,vW.y))*(.6+.4*smoothstep(9.,17.,kd));
  L=(mix(uAmbGnd,uAmbSky,N.y*.5+.5)+uKey*max(dot(N,uSunDir),0.)*sunSh+uFlash*vec3(.5,.62,.88)*(.2+.8*max(dot(N,uBolt),0.)))*(1.-.78*deep);
  vec3 lm=texture2D(uLM,vW.xz/${LM_SIZE.toFixed(1)}+.5).rgb;
  lm=mix(lm,vec3(lm.r*.24+lm.g*.08,lm.g*.7+lm.r*.32,max(lm.b,lm.r*.85)),uNight*(1.-kin)); // the city turns blue at night, the walled city keeps its own lamps
  lm=mix(lm,mix(lm,vec3(dot(lm,vec3(.33)))*vec3(1.05,.78,1.02),.72)*.4,uViolet*(1.-kin));lm*=1.-fut; lm=mix(lm,vec3(dot(lm,vec3(.33)))*vec3(.92,1.,1.08),past);
  L+=(1.-exp(-lm*1.5))*mix(uLamp,max(uLamp,.95),kin)*exp(-max(vW.y-.2,0.)*mix(.13,.055,kin))*1.05;
  if(under>0.)L=mix(L,underLight(vW,N),under);
  float real=realAt(dist);vec2 toLight=vec2(0.); // toLight: which way the lamps, the shop windows or the sun are
  vec2 roofed=abs(vW.xz-vec2(${MALL.x.toFixed(1)},${MALL.z.toFixed(1)}));pour=uPour*(1.-under)*(1.-kin*(1.-smoothstep(150.,180.,vW.y)))*(1.-step(max(roofed.x,roofed.y),67.)*step(vW.y,48.)*(1.-fut));
  if(real>0.&&under>.5){vec3 w=vec3(.34);float l0=dot(underLight(vW,N),w);toLight=vec2(dot(underLight(vW+vec3(1.5,0.,0.),N),w)-l0,dot(underLight(vW+vec3(0.,0.,1.5),N),w)-l0)*1.6;toLight/=max(1.,length(toLight)*3.);}
  else if(real>0.){vec3 w=vec3(.34);float l0=dot(lm,w);toLight=vec2(dot(texture2D(uLM,(vW.xz+vec2(1.7,0.))/${LM_SIZE.toFixed(1)}+.5).rgb,w)-l0,dot(texture2D(uLM,(vW.xz+vec2(0.,1.7))/${LM_SIZE.toFixed(1)}+.5).rgb,w)-l0);toLight*=min(1.,3.2/(l0+.12))/max(1.,length(toLight)*3.)*(1.-fut)*mix(min(uLamp,1.),1.,kin);toLight+=uSunDir.xz*min(dot(uKey,w),1.)*sunSh*.3*(1.-.8*deep);}
 #endif
 #if defined(PERSON)&&!defined(INTERIOR)
  if(uEnvOn>.5&&dist<16.&&under<.5){vec3 e=envAt(vW+N*24.,5.);L=mix(L,L*(.66+.3*dot(min(e,vec3(1.4)),vec3(.33)))+min(e,vec3(1.4))*.1,1.-smoothstep(9.,16.,dist));} // the street around you lights you from every side
 #endif
 #ifdef PERSON
  L*=occ*lampSh;
  #ifdef AVATAR
  if(mt==4&&vT.w>-.5&&vP.y>1.5)L=mix(L,vec3(dot(L,vec3(.33)))*vec3(1.06,1.,.95),.18)*1.06; // soft light on a face
  #endif
  #if defined(AVATAR)&&!defined(INTERIOR)
  L+=vec3(.15,.17,.2)*uNight*(.35+.65*max(dot(N,V),0.))*(1.-smoothstep(5.,14.,dist))*occ; // a little fill, or faces drown in the dark
  #endif
 #endif
 #ifdef FACADE
  vec2 cell=floor(vUv),f=fract(vUv);vec4 t=texture2D(map,vUv*.25);float m=t.a;
  vec3 pane=N;float sheen=0.;vec2 wetOn=vec2(0.); // pane: the glass with rain on it, sheen: wet wall that catches the light
  if(real>0.&&dist<70.&&abs(N.y)<.5){
    vec2 at=vec2(abs(N.x)>abs(N.z)?vW.z:vW.x,vW.y);float nr=(1.-smoothstep(22.,70.,dist))*real,close=1.-smoothstep(5.,17.,dist);vec4 a=rise(at*.55,1.);vec3 side=vec3(abs(N.z),0.,abs(N.x));vec2 lean=a.xy*mix(.55,.2,past);float gap=0.;
    #ifdef BRICKS
    float row=vUv.y*16.,odd=step(.5,fract(floor(row)*.5));vec2 bf=fract(vec2(vUv.x*8.+.5*odd,row))-.5,e=smoothstep(vec2(.42,.34),vec2(.5,.47),abs(bf));vec2 bid=floor(vec2(vUv.x*8.+.5*odd,row));gap=max(e.x,e.y);lean+=(e*sign(bf)*1.1+(vec2(hash(bid),hash(bid+5.))-.5)*.22)*(1.-max(fut,past));
    t.rgb*=mix(1.,(1.-.55*gap)*(.78+.44*hash(bid+2.)),nr*(1.-m)*(1.-max(fut,past)));gap*=1.-max(fut,past);
    #endif
    vec3 b=normalize(N+(side*lean.x+vec3(0.,1.,0.)*lean.y)*nr);float low=exp(-max(vW.y-5.,0.)*.09); // the light comes from the street below
    L*=1.+nr*(1.-m)*clamp(dot(b.xz-N.xz,toLight)*5.-(b.y-N.y)*mix(-.9,(vW.y>5.?1.5:-1.)*low,min(uLamp,1.))-.3*gap,-.6,1.2);
    float run=smoothstep(.35,.75,vnoise(vec2(at.x*2.3,at.y*.1+3.))*.7+vnoise(vec2(at.x*9.,at.y*.25-uTime*.12))*.4);t.rgb*=1.-.3*run*nr*pour*(1.-m);
    sheen=nr*pour*(1.-m)*(1.-gap)*(.25+.75*run)*(.35+.65*a.z);pane=mix(N,b,.65);
    if(close>0.&&m>.01){wetOn=rainOn(at,0.)*close*real;}
  }
  float h=hash(cell*1.37+7.1),h2=hash(cell+3.3),fw=max(fwidth(vUv.x),fwidth(vUv.y));
  float on=h<uWin*(hash(vec2(cell.y,floor(cell.x/64.)))*.9+.5)?1.:0.; on=mix(on,uWin*.8,smoothstep(.35,1.1,fw));
  // Adjacent offices share lighting, with occasional dark bays.
  float suite=hash(vec2(floor(cell.x/4.),cell.y));
  float occupied=step(suite,uWin)*step(.16,h);
  on=mix(on,occupied,uNight*.82*(1.-smoothstep(.25,.95,fw)));
  vec3 lc=h2<.45?vec3(1.,.74,.42):h2<.78?vec3(.86,.95,1.):h2<.93?vec3(.35,.85,1.):vec3(.75,1.,.45);
  lc=mix(lc,mix(vec3(.025,.42,.94),vec3(.40,1.12,1.32),smoothstep(.15,.94,h2)),uNight);
  float tower=hash(floor(vUv/64.)+11.); // one number for each building
  if(uViolet>0.)lc=mix(lc,mix(tubeCol(fract(tower*5.+step(.7,h2)*.37)),vec3(.95,.88,1.),step(.5,fract(h2*13.))*.75)*1.05,uViolet);
  on*=1.-fut;
  vec3 room=lc*(.35+.65*f.y)*(.55+.6*h2)*(1.+uNight*.48); room*=1.-.55*step(.5,fract(h*31.))*step(f.x,.5)*step(fw,.3);
  // Offset the back wall behind the glass as the viewer moves.
  if(uDetail>0. && fw<.16){
    vec2 ray=vec2(dot(V,vec3(N.z,0.,-N.x)),V.y)/max(.32,dot(N,V));
    vec2 back=f-ray*.19;
    vec2 edge=min(back,1.-back);
    float wall=smoothstep(-.02,.025,min(edge.x,edge.y));
    float strip=(1.-smoothstep(.014,.027+fw,abs(back.y-.74)))*step(.16,back.x)*step(back.x,.84);
    float divider=1.-smoothstep(.01,.025+fw,abs(back.x-.28-.4*h));
    float frame=1.-smoothstep(.009,.018+fw,abs(f.x-.5));
    float detail=1.-smoothstep(.025,.16,fw);
    room=mix(room,room*(.35+.65*wall)*(1.-.54*divider)+lc*strip*.7,detail);
    m*=1.-frame*detail*.92;
  }
  float fr=.22+.6*pow(1.-max(dot(N,V),0.),3.);
  vec3 gl=skyCol(reflect(-V,N))*fr*mix(1.,.56,uNight)+t.rgb*L*.35;
  if(uEnvOn>.5&&dist<420.&&m>.01){ // real reflections. No pane hangs quite straight, so each one bends the picture a little
    float near=1.-smoothstep(.3,1.2,fw);
    vec3 side=vec3(N.z,0.,-N.x);vec2 bow=(vec2(h,h2)-.5)*.034+(f-.5)*.02*(hash(cell+5.)-.3);
    vec3 glassN=normalize(N+(side*bow.x+vec3(0.,1.,0.)*bow.y)*near);if(wetOn.y>.001)glassN=bent(glassN,vW,wetOn.x*2.);
    vec3 r=reflect(-V,glassN);
    float g=mix(.46,.22,uNight)+mix(.5,.74,uNight)*pow(1.-max(dot(N,V),0.),3.2); // coated office glass
    vec3 env=cityRefl(vW+N*1.4,r,.4+1.6*(1.-near));
    float s=max(dot(r,uSunDir),0.);env+=uSunCol*openSky*(pow(s,700.)*20.+pow(s,40.)*1.5); // the sun flares in the glass
    vec3 real=env*g*mix(vec3(1.02,1.1,1.16),vec3(1.5,1.6,1.7),uNight)+t.rgb*L*.12;
    gl=mix(real,gl,smoothstep(300.,420.,dist));
    room*=1.-.55*g*(1.-uNight*.4);
  }
  vec3 c=mix(base*t.rgb*L,gl+room*on*(1.-.35*wetOn.y),m);
  if(sheen>.002&&uEnvOn>.5)c+=min(envAt(vW+reflect(-V,pane)*30.,2.5),vec3(1.5))*sheen*(.05+.55*pow(1.-max(dot(pane,V),0.),3.));
  if(uDetail>0.){
    // Up close the glass sits back in the wall: a shadow under each head, a bright sill, slab lines and rain streaks.
    float nd=1.-smoothstep(.05,.24,fw),up=texture2D(map,(vUv+vec2(0.,.05))*.25).a;
    if(nd>0.){
      float wall=1.-t.a;
      vec2 wp=vec2(abs(N.x)>abs(N.z)?vW.z:vW.x,vW.y);
      float streak=smoothstep(.5,.9,vnoise(vec2(wp.x*2.7,wp.y*.16)));
      float dirt=(.8+.34*vnoise(wp*.45))*(1.-.24*streak)*(1.-.34*(1.-smoothstep(.0,.05,f.y)))*(.95+.1*hash(floor(wp*26.)));
      c*=mix(1.,dirt,nd*wall);
      c*=1.-.55*nd*t.a*(1.-up);
      c+=L*base*.13*nd*wall*up;
    }
  }
  if(uViolet>0.&&abs(N.y)<.5&&tower<.8){ // neon tubes along the floors, and their light on the wall
    float n=3.+floor(tower*8.),y=vUv.y-n*floor(vUv.y/n+.5),w=max(fwidth(vUv.y),.004);vec3 tube=tubeCol(fract(tower*17.+step(.72,hash(vec2(floor(vUv.y/n+.5),tower)))*.3));
    float lit=step(.22,hash(vec2(floor(vUv.y/n+.5)+4.,tower*9.)))*step(.5,abs(vUv.y));
    c+=tube*lit*(smoothstep(.05+w*1.1,.0,abs(y))*min(1.7,.10/w+.4)+exp(-abs(y)*2.6)*.15*(1.-smoothstep(.1,.8,w)))*uViolet*(1.-fut);
  }
  if(fut>0.){ // the glass is long gone: deep empty openings in raw concrete, and creepers over all of it
    float bid=hash(floor(vUv/64.)+.7);vec2 cs=bid<.34?vec2(2.,1.):bid<.62?vec2(1.,3.):bid<.8?vec2(4.,1.):vec2(1.,1.),z=fract(vUv/cs)*cs,rim=bid<.34||bid>.8?vec2(.2,.24):vec2(.17,.3);
    vec3 g=beton(vW,N,dist);vec4 v=wilds(vW,N,dist);
    vec2 ray=vec2(dot(V,vec3(N.z,0.,-N.x)),V.y)/max(.3,dot(N,V)),q=z-ray*.24,e=min(z,cs-z),b=min(q,cs-q),aa=vec2(fw*1.2+.01);
    vec2 o=smoothstep(rim-aa,rim+aa,e),i=smoothstep(rim-aa,rim+aa,b);float open=mix(o.x*o.y,.55,smoothstep(.5,1.3,fw)),inner=mix(i.x*i.y,.8,smoothstep(.3,.9,fw));
    vec3 w=mix(g*L,mix(g*L*.42,vec3(.025,.03,.03)+g*L*.07,inner),open);
    c=mix(c,mix(w,v.rgb*L*1.15,v.a*(1.-.6*open)),fut);alive=bio(face2(vW,N),dist)*v.a*(1.-.6*open)*fut;
  }
  if(past>0.){ // the day it opened: white panels, one strong colour here and there, glass full of sky
    float bid=hash(floor(vUv/64.)+.3),band=N.y>.6?0.:bid>.9?1.:bid>.62?step(mod(cell.x,9.),1.5):0.;vec2 s=abs(f-.5);
    vec3 w=mix(vec3(.77,.80,.85),accent(hash(floor(vUv/64.)+4.)),band)*(1.-.12*smoothstep(.47,.49,max(s.x,s.y))*(1.-smoothstep(.1,.4,fw)));
    c=mix(c,mix(w*L*1.04,gl*vec3(.82,1.02,1.22)+vec3(.0,.02,.05)+room*on*.5,m),past);
  }
 #elif defined(FLATS)
  // Crowded flats: glass takes the colour of its own room. vG is brightness and picks the lamp.
  vec4 t=texture2D(map,vUv);
  float pickLamp=fract(vG*37.),flick=fract(vG*131.)>.95?.6+.4*step(.3,vnoise(vec2(uTime*7.,vG*90.))):1.;
  vec3 room=pickLamp<.5?vec3(1.,.72,.38):pickLamp<.78?vec3(.72,1.,.8):pickLamp<.93?vec3(.62,.86,1.):vec3(1.,.42,.6);
  vec2 wp=vec2(vW.x+vW.z,vW.y);
  base*=(.72+.4*vnoise(wp*.7)+.16*vnoise(wp*5.))*mix(1.,.8+.4*vnoise(wp*38.),1.-smoothstep(3.,16.,dist));
  float filth=0.,damp=0.; // damp: wet that catches the light
  if(uDetail>0.&&dist<110.){ // forty years of soot, leaks and mould, with brick where the plaster has dropped off
    float nr=1.-smoothstep(30.,110.,dist),close=1.-smoothstep(9.,34.,dist),fl=fract((vW.y-.15)/3.),low=exp(-abs(vW.y-.15)*.35);
    float soot=smoothstep(.46,.86,vnoise(vec2(wp.x*2.9,wp.y*.19)))*.55+smoothstep(.5,.8,vnoise(wp*.21+9.))*.4;
    float drip=smoothstep(.56,.8,vnoise(vec2(wp.x*6.3,floor((vW.y-.15)/3.)*7.3)))*smoothstep(0.,.36,fl)*step(fl,.44);
    float mould=smoothstep(.52,.7,vnoise(wp*.8+7.)*.62+vnoise(wp*4.6)*.38+.1*low+.12*under);
    float hold=vnoise(wp*.47+vec2(61.,17.))*.62+vnoise(wp*2.3)*.2+(close>0.?vnoise(wp*7.7)*.12+vnoise(wp*19.)*.06:.09),gone=smoothstep(.655,.664,hold),lip=smoothstep(.632,.655,hold)*(1.-gone);
    vec2 bq=vec2(wp.x/.44+.5*floor(wp.y/.15),wp.y/.15),bf=abs(fract(bq)-.5);
    vec3 brick=mix(mix(vec3(.4,.25,.18),vec3(.3,.25,.21),hash(floor(bq)+3.))*(.6+.6*hash(floor(bq))),vec3(.4,.38,.33),close*.8*max(smoothstep(.4,.46,bf.y),smoothstep(.465,.485,bf.x)));
    base=mix(base,brick/max(t.rgb,vec3(.3)),gone*nr*(1.-t.a))*(1.+.18*nr)*(1.+.3*lip*close);
    base*=1.-nr*.56*clamp(soot,0.,1.);
    base=mix(base,base*vec3(.62,.34,.17),drip*nr*.85);
    base=mix(base,base*vec3(.4,.47,.28),mould*nr*.75);
    base*=1.-nr*.5*(1.-smoothstep(0.,.07,fl))-nr*.3*smoothstep(.95,1.,fl);
    if(close>0.)base*=1.-close*.5*(1.-smoothstep(.0,.007,abs(vnoise(wp*.8+30.+.5*vnoise(wp*5.)+.16*vnoise(wp*17.))-.5)))*smoothstep(.5,.6,vnoise(wp*.9+3.)); // cracks
    filth=nr*(.25+.4*soot);
    if(real>0.&&dist<48.&&abs(N.y)<.5){ // the plaster is lumpy, the bricks stand out of it, and water never stops running down
      float r2=(1.-smoothstep(18.,48.,dist))*real*(1.-t.a);vec4 a=rise(wp*.6,1.);vec2 bg=fract(bq)-.5,be=smoothstep(vec2(.44,.38),vec2(.49,.47),bf)*gone,lean=a.xy*mix(.65,.45,gone)*(1.-.6*past)+be*sign(bg)*.9;
      vec3 b=N+vec3(abs(N.z)*lean.x,lean.y,abs(N.x)*lean.x);if(close>0.)b=mix(b,bent(b,vW,-.014*gone*close),.8);b=normalize(b);
      L*=1.+r2*clamp(dot(b.xz-N.xz,toLight)*5.-(b.y-N.y)*(vW.y-.15>3.?.7:-.7)-.25*max(be.x,be.y),-.6,1.);
      float run=smoothstep(.5,.85,vnoise(vec2(wp.x*4.1,wp.y*.15-uTime*.05))*.65+vnoise(vec2(wp.x*15.,wp.y*.4-uTime*.16))*.4)*(.35+.65*soot+.5*pour);
      damp=r2*run*(1.-past)*(1.-er*step(0.,er))*(.3+.7*a.z)*(.06+.7*pow(1.-max(dot(b,V),0.),3.));base*=1.-.25*run*r2;
    }
  }
  vec3 c=base*t.rgb*L;
  c=mix(c,(1.-filth*.7)*(t.rgb*L*.32)+(1.-filth*.45)*t.rgb*room*vG*flick*1.45*mix(clamp(uLamp+.25,0.,1.),1.,max(kin,under)),t.a);c+=damp*L*vec3(.9,1.,.96);
  if(er>0.){vec4 v=wilds(vW,N,dist);c=mix(c,v.rgb*(L+.05)*1.1,v.a*er*.8);alive=bio(face2(vW,N),dist)*v.a*er*.8;}
  if(past>0.)c=mix(c,mix(vec3(.78,.81,.85)*(.55+.45*dot(t.rgb,vec3(.33)))*L*1.02,c,t.a*.7),past*.85);
 #elif defined(CHROME)
  vec3 cr=chromeCol(reflect(-V,N));
  #ifndef INTERIOR
  if(uEnvOn>.5)cr=mix(cr*.35,envAt(vW+reflect(-V,N)*30.,0.)*1.15,.85);
  #endif
  vec3 c=cr*base+L*base*.12+glow*base*(1.-fut);
  if(fut>0.){vec4 v=wilds(vW,N,dist);c=mix(c,mix(mix(beton(vW,N,dist)*L*.8,c,.2),v.rgb*L,v.a),fut);alive=bio(face2(vW,N),dist)*v.a*fut;}
  #ifdef INTERIOR
  c=mix(c*uCA*2.,c*(L*.6),.6)+pow(max(dot(reflect(-V,N),normalize(uPL[0]-vW)),0.),12.)*uPC[0]*.5;
  #endif
 #elif defined(GROUND)
  float kind=vUv.x; vec2 g=vW.xz; float n=vnoise(g*.55)*.5+vnoise(g*3.1)*.3+hash(floor(g*14.))*.2; float pud=smoothstep(.38,.72,vnoise(g*.11+3.)*.65+vnoise(g*.4)*.35);
  float aa=clamp(dist*.012,.0,1.);
  if(kind<.5){base*=.72+.5*n;}
  else if(kind<1.5){vec2 q=abs(fract(g/1.4)-.5);base*=mix(1.-.35*smoothstep(.46,.485,max(q.x,q.y)),.93,aa)*(.82+.3*n)*(.9+.2*hash(floor(g/1.4)));}
  else if(kind<2.5){float r=length(g);float ring=smoothstep(.44,.47,abs(fract(r/4.)-.5));base*=(.85+.25*n)*mix(1.-.45*ring,.9,aa*.5);}
  else {base*=.6+.7*n;pud*=.1;}
  #ifndef INTERIOR
  if(uDetail>0.&&kin>0.&&dist<90.){ // the alleys of the Warren are never swept
    float nr=kin*(1.-smoothstep(25.,90.,dist)),muck=smoothstep(.36,.7,vnoise(g*.7+40.)*.65+vnoise(g*3.3)*.35),crack=(1.-smoothstep(0.,.007,abs(vnoise(g*.7+13.+.5*vnoise(g*5.)+.16*vnoise(g*17.))-.5)))*smoothstep(.5,.6,vnoise(g*.9));
    base*=1.-nr*(.45*muck+.5*crack*(1.-smoothstep(5.,20.,dist)));base=mix(base,base*vec3(.6,.68,.42),nr*smoothstep(.5,.75,vnoise(g*.33+80.)));pud=max(pud,nr*.8*smoothstep(.55,.72,vnoise(g*.45+21.)));
  }
  if(uDetail>0.&&dist<70.){
    float nr=1.-smoothstep(18.,70.,dist);
    if(kind<.5){ // road: repairs, cracks and manholes
      vec2 pc=floor(g/vec2(11.,8.)),pf=(fract(g/vec2(11.,8.))-.5)*vec2(11.,8.);float ph=hash(pc+4.);
      vec2 pe=vec2(1.1+2.4*ph,.8+1.6*fract(ph*17.))-abs(pf-vec2(fract(ph*31.)-.5,fract(ph*53.)-.5)*3.);float pin=min(pe.x,pe.y);
      if(ph>.62)base*=1.-nr*(.17*smoothstep(0.,.04,pin)+.3*(1.-smoothstep(.02,.09,abs(pin))));
      float ridge=abs(vnoise(g*.36+vec2(vnoise(g*1.3),vnoise(g*1.3+40.))*.55)-.5);
      base*=1.-nr*.5*(1.-smoothstep(.003,.012+dist*.0004,ridge))*smoothstep(.42,.6,vnoise(g*.07+9.));
      vec2 rq=abs(mod(g,84.)-42.);
      vec2 mh=rq.x<rq.y?vec2(rq.x-3.1,mod(g.y,28.)-9.):vec2(rq.y-3.1,mod(g.x,28.)-9.);float mr=length(mh);
      if(mr<.62&&min(rq.x,rq.y)<8.){float lid=1.-smoothstep(.43,.45,mr);
        base=mix(base*mix(1.,.6,1.-smoothstep(.5,.62,mr)),vec3(.2,.21,.21)*(.7+.6*step(.5,fract(mh.x*9.))*step(.5,fract(mh.y*9.)))*(1.-.6*smoothstep(.36,.38,mr)*lid),lid*nr);}
    }else if(kind<1.5){ // paving: odd slabs, gum and chipped corners
      vec2 id=floor(g/1.4),q=fract(g/1.4);float sh=hash(id+8.);
      base*=1.-nr*(.2*step(.93,sh)+.42*step(.86,fract(sh*9.))*(1.-smoothstep(.1,.13,length(q-step(.5,fract(sh*57.)))+.05*vnoise(g*9.))));
      vec2 gc=floor(g*1.7);float gh=hash(gc+1.);
      base*=1.-nr*.3*step(.72,gh)*(1.-smoothstep(.05,.075,length(fract(g*1.7)-.25-.5*vec2(gh,fract(gh*43.)))));
    }else if(kind>2.5){ // grass: blades, and daisies here and there
      base*=1.+nr*.42*(vnoise(g*vec2(17.,23.)+vnoise(g*3.)*4.)-.5)*(1.-smoothstep(4.,22.,dist));
      vec2 fc=floor(g*2.3);float fh=hash(fc);base=mix(base,vec3(.95,.93,.8),nr*step(.94,fh)*(1.-smoothstep(.06,.09,length(fract(g*2.3)-.5))));
    }
  }
  #endif
  #ifndef INTERIOR
  vec2 tilt=vec2(0.);float dry=0.,stone=.5; // tilt: how the ground leans at this spot, dry: how far it stands out of the water
  if(real>0.&&kind<2.5){
    float road=step(kind,.5),near=1.-smoothstep(16.,48.,dist);vec4 a=rise(g*mix(.62,.33,road),1.-road),b=rise(g*.043+.31,2.);stone=a.z;
    tilt=a.xy*mix(.45,1.,road);float lie=b.z*.75+a.z*.17;
    if(road<.5&&kind<1.5){ // every slab lies a little differently, with a rounded edge down to the joint
      float wide=past>.5?4.2:1.4;vec2 id=floor(g/wide),q=fract(g/wide)-.5,e=smoothstep(.5-.0532/wide,.5-.0112/wide,abs(q))*(1.-fut);float o=hash(id+2.);tilt+=(vec2(o,fract(o*37.))-.5)*.12+e*sign(q)*.75*near;lie+=(o-.5)*.13-.34*max(e.x,e.y);base*=1.-.35*max(e.x,e.y)*near;}
    else if(road>.5){vec2 rq=abs(mod(g,84.)-42.);float c=min(rq.x,rq.y);lie-=.09*exp(-pow((abs(c-3.4)-.8)/.5,2.))+.12*smoothstep(5.5,8.,c);} // two worn tracks, and the gutter
    float full=mix(.29,.405,min(pour+.35*step(.5,uWet),1.)),wetness=smoothstep(full+.05,full-.03,lie),rim=smoothstep(full+.10,full,lie)*(1.-wetness);
    dry=(1.-wetness)*real;pud=mix(pud,wetness*min(1.,uWet),real);tilt*=dry;
    base*=mix(1.,mix(.62,1.3,a.z)*(1.-.3*rim)*(1.-.22*wetness),real*mix(.5,1.,near));
  }
  #else
  vec2 tilt=vec2(0.);float dry=0.,stone=.5;if(real>0.&&kind<2.5){vec4 a=rise(g*.7,1.);stone=mix(.5,a.z,real);tilt=a.xy*.3*real*(1.-.7*pud);dry=.5*real;}
  #endif
  if(fut>0.){ // what the roads came to: broken slabs, moss in the joints, then meadow
    float m1=vnoise(g*.09+17.)*.55+vnoise(g*.47)*.3+vnoise(g*2.1)*.15,fine=1.-smoothstep(6.,45.,dist),lf=vnoise(g*vec2(9.,13.))*.5+vnoise(g*vec2(31.,23.))*.5;
    vec2 q=abs(fract(g/2.8+.12*vnoise(g*.3))-.5);float joint=smoothstep(.43,.5,max(q.x,q.y)+(lf-.5)*.12),crack=1.-smoothstep(.0,.035,abs(vnoise(g*.31+.6*vnoise(g*1.4))-.5));
    vec3 slab=beton(vW,N,dist)*mix(.62,.95,step(.5,kind))*(1.-.35*crack),grass=mix(vec3(.11,.21,.06),vec3(.42,.48,.19),mix(.45,lf,fine))*(.7+.6*vnoise(g*.21+5.));
    float over=kind>2.5?1.:smoothstep(.50,.56,m1+.10*(lf-.5)*fine+.34*max(joint,crack*.8));
    base=mix(base,mix(slab,grass,over),fut);pud=mix(pud,mix(smoothstep(.62,.72,vnoise(g*.07+3.)),pud,real)*(1.-over),fut);tilt*=1.-.8*over*fut;glow*=1.-fut;alive=bio(g,dist)*over*fut*.8;
  }
  if(past>0.){vec2 q=abs(fract(g/4.2)-.5);float line=step(kind,.5)*step(.7,max(vC.r,max(vC.g,vC.b))),s=1.-.1*smoothstep(.488,.496,max(q.x,q.y))*(1.-aa);
    vec3 b=kind<.5?vec3(.60,.64,.68):kind<1.5?vec3(.70,.73,.77)*s:kind<2.5?vec3(.76)*s:vec3(.68,.78,.62);base=mix(base,mix(b,fresh(vC),line),past);pud*=1.-.75*past;tilt*=1.-.65*past;}
  #ifndef INTERIOR
  if(real>0.)L*=1.+real*clamp(dot(tilt,toLight)*5.,-.55,1.1);
  #endif
  vec3 c=base*L+glow*base;
  float fr=clamp(mix(.1,.8,pow(1.-max(V.y,0.),4.))*mix(.3,1.,pud)*uWet*(kind>2.5?.15:1.),0.,.94);
  vec2 r=vR.xy/vR.w; float j=(n-.5)*.02*(1.-pud*.8); vec3 rf=vec3(0.); float sp=mix(.02,.006,pud);
  #ifndef INTERIOR
  if(kind<2.5){c*=1.-.35*uViolet;if(uViolet>0.&&kind>.5){vec2 e=abs(fract(g/8.+.5)-.5)*8.;float w=fwidth(g.x)+fwidth(g.y)+.004,d=min(e.x,e.y),id=hash(floor(g/40.)+3.);c+=tubeCol(id)*(smoothstep(.035+w,.0,d)*min(1.,.07/w)+exp(-d*5.)*.07*(1.-smoothstep(.2,1.2,w)))*.85*uViolet*(1.-max(fut,0.));}fr=mix(fr,max(fr,.30+.6*pow(1.-max(V.y,0.),3.)),uViolet*(1.-max(fut,0.)));} // Night City: streets as polished as a mall floor
  #endif
  if(real>0.&&kind<2.5){ // puddles are mirrors with sharp edges, the stones between them only glint
    fr*=mix(1.,mix(1.,.72+.7*stone*stone,dry),real);fr=min(.95,fr+pud*real*(.16+.1*uNight));sp*=1.-.8*pud*real;
    vec2 view=vec2(dot(tilt,normalize(vec2(-V.z,V.x))),dot(tilt,normalize(V.xz)));r+=view*vec2(.05,.085)*real*(1.-smoothstep(20.,60.,dist));
    float calm=1.-smoothstep(7.,30.,dist);
    if(pour>.02&&calm>0.)for(int k=0;k<3;k++){ // rings where the drops land, in the puddles only
      vec2 t=g*(k==0?2.3:k==1?3.7:5.9)+float(k)*5.3,id=floor(t);float beat=uTime*(1.1+.5*hash(id+float(k)))+hash(id+9.)*7.,lap=floor(beat),age=beat-lap;vec2 d=fract(t)-.5-(vec2(hash(id+lap),hash(id+lap+3.))-.5)*.5;
      float l=length(d),wave=sin((l-age*.46)*52.)*smoothstep(.10,.0,abs(l-age*.42))*(1.-age)*step(hash(id+lap+5.),pour);r+=d/max(l,.02)*wave*.017*pud*calm*real;c+=vec3(.16,.24,.3)*max(wave,0.)*pud*calm*real*(.25+uLamp*.3)*.4;
      float hit=(1.-smoothstep(.0,.05,l))*(1.-smoothstep(0.,.16,age))*dry*step(hash(id+lap+5.),pour);c+=(L*.22+.03)*hit*calm;} // and a splash on the stones
  }
  if(uDetail>0. && kind<2.5){
    float nearWet=(1.-smoothstep(8.,42.,dist))*pud*(1.-real);
    sp*=1.-.78*nearWet;
    fr=min(.95,fr+nearWet*.14*uNight);
    vec2 tile=g*1.65;
    float seed=hash(floor(tile));
    float age=fract(uTime*1.8+seed*17.);
    vec2 drop=fract(tile)-.35-.3*vec2(seed,fract(seed*23.));
    float radius=length(drop);
    float ring=(1.-smoothstep(.006,.03,abs(radius-age*.32)))*(1.-age);
    r+=drop*ring*.045*nearWet*uNight;
    c+=vec3(.14,.35,.55)*ring*nearWet*uNight*.24;
    if(uDetail>1. && kind<.5){
      float grit=hash(floor(g*94.))-.5;
      c*=1.+grit*.26*(1.-smoothstep(2.,13.,dist));
    }
  }
  if(uDetail>0.&&kind<2.5){ // rough wet ground pulls every light into a long streak, broken up by the grain
    float grain=vnoise(g*31.)*.6+vnoise(g*74.)*.4,fine=1.-smoothstep(5.,30.,dist),dither=hash(gl_FragCoord.xy+fract(uTime)*7.)-.5;
    float rough=mix(1.,.16,pud),reach=.075*rough*mix(1.,.45,smoothstep(20.,140.,dist));
    grain=mix(grain,.2+.6*stone,real);r+=vec2(grain-.5,(grain-.5)*1.6)*.011*rough*fine*(1.-.6*real); vec3 sum=vec3(0.);float w=0.;
    for(int i=0;i<9;i++){float a=(float(i)-4.+dither)/4.,k=exp(-a*a*1.6);vec3 q=texture2D(uRefl,r+vec2(a*(fract(float(i)*.618)-.5)*.02*rough,a*abs(a)*reach)).rgb;sum+=q*(1.+max(max(q.r,q.g),q.b)*.6)*k;w+=k;}
    rf=sum/w; c*=1.-.3*min(uWet,1.)*(kind<.5?1.:.5); c=mix(c,rf*(.9+base*.4),fr*(.82+.36*(grain-.5)*fine));
    vec3 h=normalize(V+uSunDir);c+=uSunCol*pow(max(dot(normalize(vec3((grain-.5)*.16*rough*fine,1.,(vnoise(g*31.+9.)-.5)*.16*rough*fine)),h),0.),mix(90.,700.,pud))*min(uWet,1.)*2.2*step(.02,uSunDir.y);
  } else {
  for(int i=0;i<5;i++)rf+=texture2D(uRefl,r+vec2(j,(float(i)-2.)*sp+j)).rgb; c=mix(c,rf*.2*(.75+base*.6),fr); }
  #ifndef INTERIOR
  if(uDetail>0. && dist<55.){ // cars only shade the street, never a club floor
    for(int i=0;i<6;i++){
      vec4 car=uTraffic[i];
      vec2 delta=g-car.xy;
      float along=dot(delta,car.zw);
      float side=abs(dot(delta,vec2(car.w,-car.z)));
      float shadow=length(vec2(along*.43,side*.88));
      c*=.45+.55*smoothstep(.65,1.2,shadow);
      float beam=smoothstep(1.7,2.7,along)*(1.-smoothstep(3.,13.,along));
      beam*=1.-smoothstep(.3,1.+max(0.,along)*.22,abs(side-.68));
      c+=vec3(.32,.54,.78)*beam*uLamp*(.23+pud*.35);
    }
  }
  #endif
 #elif defined(SEA)
  if(uEra>0.&&abs(vW.x)<386.&&abs(vW.z)<302.)discard; // it falls below the cellars of the island
  vec2 q=vW.xz;float t1=uTime*.6;
  vec2 dn=vec2(sin(q.x*.35+t1+sin(q.y*.2+t1)*1.3)+sin(q.x*.9-q.y*.7+t1*1.7)*.6,cos(q.y*.42-t1*.9+sin(q.x*.15)*2.)+cos(q.y*1.1+q.x*.5+t1*1.4)*.6)*.035/(1.+dist*.01);
  vec3 nn=normalize(vec3(dn.x,1.,dn.y)); float fr=.12+.88*pow(1.-max(dot(nn,V),0.),4.);
  vec2 r=vR.xy/vR.w+dn*.5; vec3 rf=vec3(0.);for(int i=0;i<4;i++)rf+=texture2D(uRefl,r+vec2(0.,(float(i)-1.5)*.012)).rgb;
  vec3 c=mix(mix(vec3(.01,.07,.12),uSkyMid,.45),rf*.25,clamp(fr+.12,0.,1.)); c+=smoothstep(.055,.075,length(dn))*uSkyHor*.12;
  c=mix(c,c*vec3(.72,.86,.66)+vec3(.015,.03,.012),fut);if(uEra>0.&&uBio>0.)alive=(bio(q*.35+dn*9.,dist)*.5+vec3(.04,.5,.85)*uBio*smoothstep(.035,.07,length(dn))*smoothstep(.35,.65,vnoise(q*.05+uTime*.02))*.45)*uEra; // algae light up where the water stirsc=mix(c,c*.72+uSkyMid*vec3(.05,.3,.32),past);
 #else
  #ifdef MAP
  vec4 t=texture2D(map,vUv); base*=t.rgb;
   #ifdef CUT
   if(t.a<.5)discard;
   #endif
  #endif
  #ifndef INTERIOR
  float gleam=0.;
  #if !defined(PERSON)&&!defined(HIDE)&&!defined(ROBOT)&&!defined(LEAF)&&!defined(SWAYTREE)&&!defined(BED)
  if(real>0.&&dist<40.){
    float close=(1.-smoothstep(4.,13.,dist))*real,up=smoothstep(.5,.85,N.y);
    #ifdef TINT
    vec3 ln=abs(cross(dFdx(vB),dFdy(vB)));vec2 at=ln.y>max(ln.x,ln.z)?vB.xz:ln.x>ln.z?vB.zy:vB.xy; // on a car the drops go along with it
    #else
    vec2 at=face2(vW,N);
    #endif
    #ifdef PANE
    if(close>0.&&pour>.02){vec2 w=rainOn(at,0.);if(w.y>.001){vec3 b=bent(N,vW,w.x*2.);vec3 s=vec3(abs(N.z),0.,abs(N.x));vec2 k=vec2(dot(b,s),b.y);vec3 seen=texture2D(map,vUv+k*vec2(.012,-.02)).rgb*vC;
      base=mix(base,seen*(.62+.75*smoothstep(-.2,.6,k.y))+.22*smoothstep(.35,.7,k.y-k.x*.5),w.y*close);}}
    #elif defined(GLOSS)||defined(GRIT)||defined(TINT)||defined(WILD)
    #if defined(GRIT)||defined(WILD)
    vec4 a=rise(at*.9,1.);N=normalize(N+(up>.5?vec3(a.x,0.,a.y):vec3(abs(N.z)*a.x,a.y,abs(N.x)*a.x))*mix(.35,.12,past)*real*(1.-smoothstep(10.,30.,dist)));L*=1.+real*clamp(dot(N.xz,toLight)*1.6,-.45,.8);
    #endif
    if(close>0.&&pour>.02){vec2 w=rainOn(at,up);N=bent(N,vW,w.x*1.7*close);gleam+=w.y*close*.2;}
    gleam+=pour*real*.3*(1.-smoothstep(20.,40.,dist));
    #endif
  }
  #endif
  #endif
  #ifdef GRIT
  if(uDetail>0.&&dist<80.){ // stains, rain runs, grain and dirt along the foot of walls
    float nr=1.-smoothstep(16.,80.,dist),side=step(abs(N.y),.6);
    vec2 gp=side<.5?vW.xz:vec2(abs(N.x)>abs(N.z)?vW.z:vW.x,vW.y);
    float k=(.8+.24*vnoise(gp*.55)+.16*vnoise(gp*2.6))*(1.-.24*side*smoothstep(.55,.9,vnoise(vec2(gp.x*3.1,gp.y*.22+5.))));
    k*=1.+.16*(hash(floor(gp*55.))-.5)*(1.-smoothstep(3.,11.,dist));
    k*=1.-.26*side*exp(-max(vW.y-.15,0.)*1.7);
    base*=mix(1.,k,nr*(1.-min(glow*2.,1.)));
   #ifdef FOUL
    float near=1.-smoothstep(12.,60.,dist),paint=near*(1.-min(glow*2.,1.));
    float rot=smoothstep(.56,.72,vnoise(gp*1.7+vW.y*.6)*.6+vnoise(gp*7.3)*.4);
    base=mix(base,vec3(.2,.085,.035)*(.6+.8*vnoise(gp*13.)),rot*side*.75*paint); // rust and rot
    if(side<.5){ // underfoot: grease, trodden dirt, old gum and cracks
      float muck=smoothstep(.4,.72,vnoise(gp*.8+40.)*.65+vnoise(gp*3.7)*.35),gum=step(.965,hash(floor(gp*5.)))*smoothstep(.5,.3,length(fract(gp*5.)-.5)*1.6);
      float crack=(1.-smoothstep(0.,.007,abs(vnoise(gp*.7+13.+.5*vnoise(gp*5.)+.16*vnoise(gp*17.))-.5)))*smoothstep(.5,.6,vnoise(gp*.9));
      base*=1.-paint*(.45*muck+.3*gum+.5*crack*(1.-smoothstep(5.,20.,dist)));
    }
   #endif
  }
  #endif
  #ifdef SWAYTREE
  if(uDetail>0.&&vC.g>vC.r&&dist<90.){ // leaves: mottled, with a ragged outline
    float leaf=vnoise(vN.xy*9.+vN.z*5.)*.6+vnoise(vN.zy*21.+vN.x*9.)*.4;
    if(dist<60.&&dot(N,V)<.42&&leaf<.5)discard;
    base*=mix(1.,.5+leaf,1.-smoothstep(40.,90.,dist));
  }
  #endif
  #if defined(LEAF)||defined(WILD)
  { vec2 mq=abs(vW.xz-vec2(${MALL.x.toFixed(1)},${MALL.z.toFixed(1)}));if(max(mq.x,mq.y)<67.5&&vW.y<48.)L=uAmbSky*(.3+.55*(1.-smoothstep(12.,52.,length(mq)))+.14*N.y)+.04; } // under the roof of the mall
  #endif
  #ifdef LEAF
  if(dist<2.4&&hash(floor(gl_FragCoord.xy))>smoothstep(.9,2.4,dist))discard; // never a wall of leaf in your face
  if(vG<-.5){glow=0.;float a=vnoise(vec2((vW.x+vW.z)*9.,vW.y*1.7)),b=vnoise(vec2((vW.x-vW.z)*26.,vW.y*5.));base*=.3+.9*smoothstep(.2,.75,a*.65+b*.35);base=mix(base,vec3(.15,.24,.08),smoothstep(.5,.75,vnoise(vW.xz*3.+vW.y*.9)+.25*N.y)*.7);}
  else{ vec4 t=texture2D(map,vUv);if(t.g<mix(.5,.26,smoothstep(8.,60.,dist)))discard;base*=.24+1.5*t.r;base=mix(base,mix(vec3(.95,.72,.15),vec3(.93,.93,.86),smoothstep(.55,.9,t.b))*(.35+.75*t.r),smoothstep(.2,.5,t.b));alive=bio(vec2(vW.x+vW.y*.6,vW.z-vW.y*.5),dist)*(.3+1.1*t.r)*.8; }
  #elif defined(BED)
  { // the sea floor, dry for so long that the top of it is meadow
    vec2 g=vW.xz;float y=vW.y,fine=1.-smoothstep(8.,60.,dist),lf=vnoise(g*vec2(9.,13.))*.5+vnoise(g*vec2(31.,23.))*.5,n=vnoise(g*.05)*.6+vnoise(g*.31)*.4;
    vec2 cq=g*.55+.7*vec2(vnoise(g*.4),vnoise(g*.4+9.));float crack=smoothstep(.40,.5,max(abs(fract(cq.x)-.5),abs(fract(cq.y+.5*floor(cq.x))-.5)))*(1.-smoothstep(20.,80.,dist));
    vec3 mud=mix(vec3(.40,.36,.29),vec3(.56,.52,.43),n)*(1.-.5*crack)*(.85+.3*lf*fine),grass=mix(vec3(.13,.22,.07),vec3(.45,.48,.21),mix(.45,lf,fine))*(.7+.6*vnoise(g*.13+5.));
    base=mix(mud,grass,smoothstep(-.8,.8,y+12.6+(n-.5)*9.));base=mix(base,vec3(.13,.19,.09)*(.7+.6*lf),smoothstep(-14.4,-15.3,y+(n-.5)*1.2)*.85);
    base=mix(base,beton(vW,N,dist)*.8,smoothstep(.75,.5,N.y));vec4 v=wilds(vW,N,dist);base=mix(base,v.rgb,v.a*smoothstep(.75,.5,N.y));
    float slime=smoothstep(-14.0,-15.3,y+(n-.5)*1.2);alive=bio(face2(vW,N),dist)*max(max(smoothstep(-.8,.8,y+12.6+(n-.5)*9.)*.7,slime*1.25),v.a*smoothstep(.75,.5,N.y));
  }
  #elif !defined(PERSON)&&!defined(ROBOT)
  if(fut>0.){
    vec4 v=wilds(vW,N,dist);vec2 w=face2(vW,N);
   #ifdef SWAYTREE
    vec3 r=vC.g>vC.r?mix(vec3(.10,.17,.05),vec3(.30,.40,.13),vnoise(vN.xy*9.+vN.z*5.)*.6+vnoise(vN.zy*21.)*.4)*1.1:base;v.a=0.;if(vC.g>vC.r)alive=bio(vec2(vW.x+vW.y*.6,vW.z-vW.y*.5),dist)*.7*fut;
   #elif defined(TINT)||defined(GLOSS)
    vec3 r=mix(mix(vec3(.30,.29,.27),base*.45,.35),vec3(.37,.19,.10),smoothstep(.4,.62,vnoise(w*1.3)*.6+vnoise(w*4.7)*.4))*(.6+.7*vnoise(w*6.1));
   #else
    vec3 r=mix(base*.4+.05,beton(vW,N,dist),.72);
   #endif
    base=mix(base,mix(r,v.rgb,v.a),fut);glow*=1.-fut;if(v.a>0.)alive=bio(w,dist)*v.a*fut;
  }
  if(past>0.){
   #ifdef SWAYTREE
    base=mix(base,mix(vec3(dot(base,vec3(.4))+.3),vec3(.70,.79,.68),.55),past);
   #else
    #ifdef RAW
    base=mix(base,vC*1.15,past); // broken concrete is grey in any year
    #else
    base=mix(base,fresh(vC),past);
    #endif
    #ifdef MAP
    base=mix(base,mix(vec3(.78),t.rgb*.96,.5),past);glow=mix(glow,glow*.35,past);
    #endif
   #endif
  }
  #endif
  vec3 c=base*L+base*max(glow,0.);
  float rim=pow(1.-clamp(dot(N,V),0.,1.),3.);
  #ifndef INTERIOR
  if(gleam>.002&&uEnvOn>.5)c+=min(envAt(vW+reflect(-V,N)*24.,1.5),vec3(1.6))*gleam*(.12+.9*pow(1.-clamp(dot(N,V),0.,1.),3.))*(1.-clamp(glow,0.,1.));
  #endif
  #ifdef HIDE
  {float bright=min(dot(L,vec3(.33)),1.5),up=max(dot(normalize(V+vec3(0.,1.,0.)),N),0.),sun=max(dot(reflect(-V,N),uSunDir),0.);float edge=pow(1.-min(abs(dot(normalize(vN),V)),1.),3.);vec3 r=chromeCol(reflect(-V,normalize(N+vN)));
   c+=(edge*(uSkyHor*.5+.04)+(pow(up,16.)*.12+pow(up,70.)*.3)*vUv.y*bright+r*(.02+.22*edge)*vUv.y+uSunCol*pow(sun,30.)*.12*vUv.y)*(1.-clamp(glow,0.,1.));
   c+=uHot*edge*.12*uFire*vUv.x;}
  #endif
  #ifdef PERSON
   #ifdef INTERIOR
   if(mt==4)c+=dot(base,vec3(.33))*L*.3; // coloured club light still shows on dark skin
   c+=rim*(uPC[0]+uPC[1])*(mt==4?.34:.26)+uCF*.14*min(vec3(1.),base*2.5+.25);
   #else
   c+=rim*uSkyHor*(mt==9||mt==8?0.:mt==4?.16:mt==5?.03+.09*strand:.2);
   #endif
   if(mt==4)c+=base*vec3(.16,.05,.02)*min(dot(L,vec3(.4)),1.); // light under the skin
   if(mt==1||mt==2||mt==6)c+=pow(1.-clamp(dot(N,V),0.,1.),2.5)*base*L*.3; // the nap of the cloth
   #ifndef INTERIOR
   {float nl=dot(N,uSunDir),nh=max(dot(N,normalize(V+uSunDir)),0.),lit=smoothstep(-.02,.2,nl)*sunSh;
    if(mt==4){c+=base*uKey*vec3(.5,.12,.05)*smoothstep(-.4,.06,nl)*smoothstep(.5,.06,nl)*.55;c+=uKey*lit*(pow(nh,18.)*.075+pow(nh,70.)*.13)*wet*occ;}
    if(mt==3)c+=uKey*lit*pow(nh,34.)*.16; if(mt==5)c+=uKey*lit*pow(max(1.-abs(dot(N,normalize(V+uSunDir))-.93)*7.,0.),2.)*(.1+.75*strand*strand)*(.1+base*2.9);
    if(uEnvOn>.5&&dist<12.&&(mt==4||mt==8||mt==3)){vec3 r=envAt(vW+reflect(-V,N)*24.,mt==8?1.:4.);c+=min(r,vec3(1.6))*(mt==8?.1+.1*rim:(mt==4?.03*wet:.05)+rim*.13)*occ*(1.-smoothstep(8.,12.,dist));}}
   #endif
   if(mt==8){float g=max(dot(normalize(V+vec3(.25,.9,.2)),N),0.);c+=pow(g,240.)*1.1;}
   float bright=min(dot(L,vec3(.33)),1.6),up=max(dot(normalize(V+vec3(0.,1.,0.)),N),0.);
   #ifndef INTERIOR
   if(real>0.&&pour>.02&&dist<14.&&mt!=8&&mt!=9){ // soaked at the shoulders, with drops that catch the light
    float k=real*pour*(1.-smoothstep(6.,14.,dist)),top=smoothstep(-.1,.7,N.y);vec2 w=rainOn(vec2(atan(vP.x,vP.z)*.16,vP.y),.5);vec3 b=bent(N,vW,w.x*1.2);
    if(mt!=4)c*=1.-k*(.12+.22*top);c+=min(envAt(vW+reflect(-V,b)*20.,1.5),vec3(1.2))*k*(w.y*.13+(mt==3||mt==7?.12:.05)*(.4+top)+rim*.12);
   }
   #endif
   if(mt==3)c+=(pow(up,22.)*.22+rim*.12)*bright*(.35+base);
   if(mt==5)c+=(pow(up,14.)*.2+pow(max(1.-abs(up-.86)*8.,0.),2.)*.16)*(.35+1.3*strand)*bright*(.08+base*2.1)*(.5+vnoise(vec2(atan(vP.x,vP.z)*80.,vP.y*4.)));
   if(mt==4)c+=(pow(up,16.)*.05+pow(up,60.)*.1)*bright*wet*occ;
   if(mt==10||mt==12){ // lacquer and glass: what is round you lies on it, clearest at the edges, with a few fine scratches
    vec3 r=reflect(-V,N),e=chromeCol(r);
    #ifndef INTERIOR
    if(uEnvOn>.5)e=mix(e,min(envAt(vW+r*24.,.8),vec3(2.2))*1.15,1.-smoothstep(30.,50.,dist));
    #endif
    e*=mix(.28,1.,smoothstep(-.3,.05,r.y)); // the pale road stays out of it, so black looks black
    float f=pow(1.-clamp(dot(N,V),0.,1.),2.2),sc=close*smoothstep(.985,1.,vnoise(vec2(vP.y*26.+vP.x*60.,vP.y*700.-vP.x*420.+vP.z*300.)));
    if(mt==12){vec2 k=vec2(atan(vP.x,vP.z+.01)*.15,vP.y)*360.;c*=mix(1.,.62+.8*step(.5,fract((floor(k.x)+floor(k.y))*.25)),close*(1.-smoothstep(.03,.2,dot(base,vec3(.333)))));e*=.75;} // woven carbon under the lacquer
    c=c*(1.-.45*f)+(e*(.16+.72*f)+pow(up,90.)*.9*bright+pow(up,14.)*.07*bright+sc*.09*bright)*(1.-clamp(glow,0.,1.));}
   if(mt==7)c+=chromeCol(reflect(-V,N))*(.07+.5*rim)*(1.-clamp(glow,0.,1.))+pow(up,60.)*.5*bright;
  #endif
  #ifdef GLOSS
   vec3 shine=chromeCol(reflect(-V,N))*(.1+.55*rim)*(1.-.9*fut);
   #if !defined(INTERIOR)&&!defined(AVATAR)
   if(uEnvOn>.5&&dist<160.){ // lacquer: a clear mirror over the paint, strongest at a glance
     vec3 r=reflect(-V,N);float s=max(dot(r,uSunDir),0.);
     shine=mix((envAt(vW+r*24.,.6)+uSunCol*(pow(s,500.)*9.+pow(s,40.)*.5))*(.09+.8*pow(1.-max(dot(N,V),0.),4.)+.12*max(N.y,0.)),shine,smoothstep(110.,160.,dist));
   }
   #endif
   c+=shine*(1.-clamp(glow,0.,1.))*(1.-.9*fut);
  #endif
 #endif
 #if !defined(PERSON)&&!defined(HIDE)&&!defined(ROBOT)
 c*=1.-.34*uBio*fut; // the visor turns the rest down a little
 #endif
 c+=alive;
 #ifdef ALPHA
  alpha=uAlpha+(1.-uAlpha)*pow(1.-max(dot(N,V),0.),2.); 
 #endif
 #ifdef INTERIOR
  float fg=1.-exp(-dist*.011); c=mix(c,uCF,fg);
 #else
  vec3 fd=-V; fd.y=max(fd.y,.0)*.6; float fg=1.-exp(-pow(dist*uFog,1.35)*mix(1.,.55,smoothstep(0.,140.,vW.y))); vec3 haze=skyCol(normalize(fd));
  if(uDetail>0.){
    float layer=exp(-abs(vW.y-14.)*.033);
    haze+=mix(vec3(.015,.067,.17),vec3(.045,.012,.04),uViolet)*layer*uNight;
    fg=clamp(fg*(1.+layer*.24*uNight),0.,1.);
  }
  if(uMist>.01){ // fog that lies in the streets, thinner higher up, and drifts
    float y0=max(cameraPosition.y,0.),y1=max(vW.y,0.),dy=y1-y0,lie=abs(dy)<.5?exp(-(y0+y1)/36.):18.*(exp(-y0/18.)-exp(-y1/18.))/dy;
    float bank=.55+.9*vnoise(mix(cameraPosition.xz,vW.xz,min(1.,60./dist))*.035+vec2(uTime*.07,uTime*.03));
    fg=1.-(1.-fg)*exp(-uMist*(1.-kin)*lie*bank*min(dist,320.)*.0125);
  }
  vec2 ke=abs(cameraPosition.xz-vec2(${WARREN.x.toFixed(1)},${WARREN.z.toFixed(1)}));
  float inside=(1.-smoothstep(66.,72.,max(ke.x,ke.y)))*(1.-smoothstep(70.,150.,cameraPosition.y))*kin;
  inside=max(inside,under); fg*=1.-under;
#ifndef PERSON
  if(kin<.99)c=mix(grape(c),c,kin); // people keep the colours they wear, and the walled city its own lamps
#endif
  c=mix(c,haze,fg);
  c=mix(c,vec3(.045,.062,.05)+uSkyHor*.05,inside*(1.-exp(-dist*.017))); // cooking smoke and damp
 #endif
 gl_FragColor=vec4(c,alpha);
}`;

export const PEOPLE = COMMON + VERT; // where the points of a posed body go
export function mat({ defs = [], map, env, side = THREE.FrontSide, transparent = false, alpha, uniforms = {}, depthWrite } = {}) {
  const u = { ...G, ...(env || {}), ...uniforms }; const defines = {};
  for (const d of defs) defines[d] = 1;
  if (env) defines.INTERIOR = 1;
  if (map) u.map = { value: map };
  if (alpha != null) { defines.ALPHA = 1; u.uAlpha = { value: alpha }; transparent = true; }
  if (side === THREE.DoubleSide) defines.TWOSIDE = 1;
  return new THREE.ShaderMaterial({ vertexShader: COMMON + VERT, fragmentShader: COMMON + FRAG, uniforms: u, defines, side, transparent, depthWrite: depthWrite ?? !transparent });
}

const W = [1, 1, 1];
export class GB { // geometry builder: position, normal, uv, colour, glow
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.g = []; this.i = []; this.x = []; this.M = null; this.part = 0; this.va = 0; }
  at(x, y, z, ry = 0, s = 1) { this.M = new THREE.Matrix4().compose(v3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), v3(s, s, s)); return this; }
  mtx(m) { this.M = m; return this; } home() { this.M = null; return this; }
  vert(p, n, uv, c, g) {
    if (this.M) { p = p.clone().applyMatrix4(this.M); n = n.clone().transformDirection(this.M); }
    this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.u.push(uv[0], uv[1]); this.c.push(c[0], c[1], c[2]); this.g.push(g); this.x.push(this.part, this.va); return this.p.length / 3 - 1;
  }
  tri(a, b, c, n) { // wind to match the wanted normal
    const P = this.p, e = (i, j) => P[i * 3 + j], ux = e(b, 0) - e(a, 0), uy = e(b, 1) - e(a, 1), uz = e(b, 2) - e(a, 2), wx = e(c, 0) - e(a, 0), wy = e(c, 1) - e(a, 1), wz = e(c, 2) - e(a, 2);
    const N = this.n, d = (uy * wz - uz * wy) * N[a * 3] + (uz * wx - ux * wz) * N[a * 3 + 1] + (ux * wy - uy * wx) * N[a * 3 + 2];
    d >= 0 ? this.i.push(a, b, c) : this.i.push(a, c, b);
  }
  quad(a, b, c, d, n, uv = [[0, 0], [1, 0], [1, 1], [0, 1]], co = W, g = 0) {
    const ns = Array.isArray(n) ? n : [n, n, n, n], k = [a, b, c, d].map((q, i) => this.vert(q, ns[i], uv[i], co, g)); this.tri(k[0], k[1], k[2]); this.tri(k[0], k[2], k[3]); return this;
  }
  box(x, y, z, sx, sy, sz, co = W, g = 0, { skip = '', uv } = {}) { // y is the bottom
    const a = x - sx / 2, b = x + sx / 2, c = y, d = y + sy, e = z - sz / 2, f = z + sz / 2, U4 = uv ? [[uv, 0], [uv, 0], [uv, 0], [uv, 0]] : undefined, m = this.metres, q = (p0, p1, p2, p3, n) => { let u = U4; if (m) { const l = p0.distanceTo(p1) / m, h = p1.distanceTo(p2) / m; u = [[0, 0], [l, 0], [l, h], [0, h]]; } this.quad(p0, p1, p2, p3, n, u, co, g); };
    if (!skip.includes('f')) q(v3(a, c, f), v3(b, c, f), v3(b, d, f), v3(a, d, f), v3(0, 0, 1));
    if (!skip.includes('k')) q(v3(b, c, e), v3(a, c, e), v3(a, d, e), v3(b, d, e), v3(0, 0, -1));
    if (!skip.includes('r')) q(v3(b, c, f), v3(b, c, e), v3(b, d, e), v3(b, d, f), v3(1, 0, 0));
    if (!skip.includes('l')) q(v3(a, c, e), v3(a, c, f), v3(a, d, f), v3(a, d, e), v3(-1, 0, 0));
    if (!skip.includes('t')) q(v3(a, d, f), v3(b, d, f), v3(b, d, e), v3(a, d, e), v3(0, 1, 0));
    if (skip.includes('B')) q(v3(a, c, e), v3(b, c, e), v3(b, c, f), v3(a, c, f), v3(0, -1, 0));
    return this;
  }
  flat(x, y, z, sx, sz, co = W, g = 0, uvx = 0) { const a = x - sx / 2, b = x + sx / 2, e = z - sz / 2, f = z + sz / 2, k = [uvx, 0]; return this.quad(v3(a, y, f), v3(b, y, f), v3(b, y, e), v3(a, y, e), v3(0, 1, 0), [k, k, k, k], co, g); }
  // walls from an outline [[x,z]..]; uv counts window bays and floors
  walls(pts, y0, y1, { co = W, g = 0, bay = 3.2, fl = 3.4, off = [0, 0], top = null, smooth = false, unit = false, cap = null, uvx } = {}) {
    const n = pts.length; top = top || pts; let cx = 0, cz = 0, area = 0; pts.forEach((p, i) => { cx += p[0] / n; cz += p[1] / n; const q = pts[(i + 1) % n]; area += p[0] * q[1] - q[0] * p[1]; });
    const sg = area > 0 ? 1 : -1; let u = off[0]; const fls = Math.max(1, Math.round((y1 - y0) / fl)); let run = 0; const per = pts.reduce((s, p, i) => s + Math.hypot(pts[(i + 1) % n][0] - p[0], pts[(i + 1) % n][1] - p[1]), 0), tot = Math.round(per / bay);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a = pts[i], b = pts[j], c = top[j], d = top[i], len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < .01) continue;
      const nn = v3((b[1] - a[1]) * sg, 0, -(b[0] - a[0]) * sg).normalize(); let u0, u1;
      if (unit) { u0 = 0; u1 = 1; } else if (smooth) { u0 = off[0] + run / per * tot; run += len; u1 = off[0] + run / per * tot; } else { u0 = u; u1 = u += Math.max(1, Math.round(len / bay)); }
      const sn = p => v3(p[0] - cx, 0, p[1] - cz).normalize(), ns = smooth ? [sn(a), sn(b), sn(b), sn(a)] : nn, v0 = unit ? 0 : off[1], v1 = unit ? 1 : off[1] + fls;
      this.quad(v3(a[0], y0, a[1]), v3(b[0], y0, b[1]), v3(c[0], y1, c[1]), v3(d[0], y1, d[1]), ns, uvx != null ? [[uvx, 0], [uvx, 0], [uvx, 0], [uvx, 0]] : [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], co, g);
    }
    if (cap) { const up = v3(0, 1, 0), k = top.map(p => this.vert(v3(p[0], y1, p[1]), up, [uvx || 0, 0], cap, 0)); for (let i = 1; i < n - 1; i++) this.tri(k[0], k[i], k[i + 1]); }
    return this;
  }
  lathe(prof, seg, co = W, g = 0, { a0 = 0, a1 = Math.PI * 2, uvx = 0 } = {}) { // prof [[r,y]..]
    const base = this.p.length / 3, m = prof.length; for (let i = 0; i <= seg; i++) { const a = a0 + (a1 - a0) * i / seg, s = Math.sin(a), c = Math.cos(a);
      for (let j = 0; j < m; j++) { const q = prof[Math.max(0, j - 1)], r = prof[Math.min(m - 1, j + 1)], dr = r[0] - q[0], dy = r[1] - q[1], l = Math.hypot(dr, dy) || 1; this.vert(v3(prof[j][0] * s, prof[j][1], prof[j][0] * c), v3(dy / l * s, -dr / l, dy / l * c), [uvx, j / (m - 1)], Array.isArray(co[0]) ? co[j] : co, g); } }
    for (let i = 0; i < seg; i++) for (let j = 0; j < m - 1; j++) { const a = base + i * m + j; this.tri(a, a + m, a + m + 1); this.tri(a, a + m + 1, a + 1); } return this;
  }
  cyl(x, y0, y1, z, r0, r1 = r0, seg = 8, co = W, g = 0, o = {}) { const M = this.M, m = new THREE.Matrix4().makeTranslation(x, 0, z); this.M = M ? M.clone().multiply(m) : m; const p = [[r0, y0], [r1, y1]]; this.lathe(p, seg, co, g, o); if (r1 > .02) this.lathe([[r1, y1], [0, y1]], seg, co, g, o); this.M = M; return this; }
  ball(x, y, z, r, seg = 10, co = W, g = 0, sy = 1, o = {}) { const M = this.M, m = new THREE.Matrix4().makeTranslation(x, y, z); this.M = M ? M.clone().multiply(m) : m; const k = Math.max(5, seg / 2 | 0), p = []; for (let i = 0; i <= k; i++) { const a = -Math.PI / 2 + Math.PI * i / k; p.push([Math.cos(a) * r, Math.sin(a) * r * sy]); } this.lathe(p, seg, co, g, o); this.M = M; return this; }
  geo(person) {
    const o = new THREE.BufferGeometry(), f = (n, a, k) => o.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); f('position', this.p, 3); f('normal', this.n, 3); f('uv', this.u, 2); f('aCol', this.c, 3); f('aGlow', this.g, 1);
    if (person) { f('aPart', this.x.filter((_, i) => i % 2 == 0), 1); f('aVar', this.x.filter((_, i) => i % 2), 1); }
    o.setIndex(this.i); o.computeBoundingSphere(); return o;
  }
  mesh(m) { return new THREE.Mesh(this.geo(), m); }
}
export const rgb = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
// The side of a many-cornered collider (js/city.js, World.poly) nearest to a spot: how far off it, below nought inside, and which way it faces.
export function facing(c, x, z) { let b = c.sides[0], d = -1e9; for (const e of c.sides) { const k = (x - c.x) * e[0] + (z - c.z) * e[1] - e[2]; if (k > d) { d = k; b = e; } } return { d, nx: b[0], nz: b[1] }; }
export const rectPts = (x, z, w, d) => [[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]];
export const roundPts = (x, z, w, d, r, s = 5) => { const o = []; r = Math.min(r, w / 2 - .01, d / 2 - .01); [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].forEach(([sx, sz, q]) => { for (let i = 0; i <= s; i++) { const a = (q + i / s) * Math.PI / 2; o.push([x + sx * (w / 2 - r) + Math.cos(a) * r, z + sz * (d / 2 - r) + Math.sin(a) * r]); } }); return o; };
export const circPts = (x, z, r, s = 24) => Array.from({ length: s }, (_, i) => [x + Math.cos(i / s * 6.28318) * r, z + Math.sin(i / s * 6.28318) * r]);

// Camera-facing light shafts and lasers, positions written from script each frame.
export class Beams {
  constructor(n) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    this.a = {}; for (const [k, s] of [['iO', 3], ['iD', 3], ['iP', 3], ['iC', 3]]) { const b = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); this.a[k] = b; }
    g.instanceCount = n; this.n = n;
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uTime: G.uTime },
      vertexShader: `attribute vec3 iO,iD,iP,iC;varying vec2 vU;varying vec3 vC,vW;varying float vL;void main(){vec3 c=iO+iD*iP.x*position.y;vec3 s=normalize(cross(iD,cameraPosition-iO)+1e-5);c+=s*position.x*mix(iP.y,iP.z,position.y);vU=position.xy;vC=iC;vL=iP.z;vW=c;gl_Position=projectionMatrix*viewMatrix*vec4(c,1.);}`,
      fragmentShader: `uniform float uTime;varying vec2 vU;varying vec3 vC,vW;varying float vL;void main(){
        float x=clamp(abs(vU.x),0.,1.);
        float y=clamp(vU.y,0.,1.);
        float profile=vL<.1 ? .30*(1.-x)+.70*(1.-smoothstep(.0,.68,x)) : (1.-x)*(1.-x);
        float fade=(1.-smoothstep(.68,1.,y))*mix(1.,.54,y);
        float haze=.85+.15*sin(vW.x*1.3+uTime)*sin(vW.y*1.7-uTime*.7+vW.z);
        float nearFade=smoothstep(.7,3.,distance(cameraPosition,vW));
        gl_FragColor=vec4(clamp(vC,0.,1.)*profile*fade*haze*nearFade,1.);}` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
  }
  set(i, o, d, len, w0, w1, c, k = 1) { const { iO, iD, iP, iC } = this.a; iO.setXYZ(i, o.x, o.y, o.z); iD.setXYZ(i, d.x, d.y, d.z); iP.setXYZ(i, len, w0, w1); iC.setXYZ(i, c.r * k, c.g * k, c.b * k); }
  done() { for (const k in this.a) this.a[k].needsUpdate = true; }
}

// Soft glow points for lamps and beacons.
export function glows(list, era = { value: 0 }) { // era: G.uEra for lights that go out with the city. The Warren keeps its own
  const g = new THREE.BufferGeometry(), p = [], c = [], s = []; for (const [x, y, z, h, r, b = 0] of list) { p.push(x, y, z); c.push(...rgb(h)); s.push(r, b); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(s, 2));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...G, uH: glows.h, uEra: era },
    vertexShader: `uniform float uTime,uH,uLamp,uEra;attribute vec3 aCol;attribute vec2 aS;varying vec3 vC;void main(){vec4 v=modelViewMatrix*vec4(position,1.);float d=-v.z;float b=aS.y>0.?smoothstep(.3,.8,sin(uTime*2.2+aS.y*6.)):1.;vC=aCol*b*(abs(position.x-(${WARREN.x.toFixed(1)}))<76.&&abs(position.z-${WARREN.z.toFixed(1)})<76.?1.:1.-max(uEra,0.))*exp(-d*.0022)*max(uLamp,.25)*smoothstep(.5,4.,d);gl_Position=projectionMatrix*v;gl_PointSize=min(aS.x*uH/max(d,.1),180.);}`,
    fragmentShader: `${GRAPE}varying vec3 vC;void main(){float r=length(gl_PointCoord-.5)*2.;float a=pow(max(1.-r,0.),2.6);gl_FragColor=vec4(grape(vC)*(a*.75+smoothstep(.2,.0,r)*.5),1.);}` }));
  m.frustumCulled = false; m.renderOrder = 6; return m;
}
glows.h = { value: 500 };

// Split a merged mesh into culled tiles that share one vertex buffer.
export function chunked(geo, m, cell = 170) {
  const ix = geo.index.array, p = geo.attributes.position.array, b = new Map(); for (let i = 0; i < ix.length; i += 3) { const k = Math.floor(p[ix[i] * 3] / cell) + ',' + Math.floor(p[ix[i] * 3 + 2] / cell); let a = b.get(k); a || b.set(k, a = []); a.push(ix[i], ix[i + 1], ix[i + 2]); }
  return [...b.values()].map(a => { const g = new THREE.BufferGeometry(); for (const k in geo.attributes) g.setAttribute(k, geo.attributes[k]); g.setIndex(a); const B = new THREE.Box3(), v = v3(); for (const i of a) B.expandByPoint(v.fromArray(p, i * 3)); g.boundingBox = B; g.boundingSphere = B.getBoundingSphere(new THREE.Sphere()); return new THREE.Mesh(g, m); });
}
