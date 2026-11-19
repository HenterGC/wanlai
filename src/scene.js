import * as T from '../vendor/three.module.min.js';
import {layout,catalog,roomNames} from './layout.js';
const world=new T.Scene();
const camera=new T.OrthographicCamera();
camera.position.set(10,11,15);
camera.lookAt(-.27,.65,-.26);
const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
const host=document.querySelector('#scene');
host.append(renderer.domElement);
renderer.domElement.setAttribute('aria-label','可点选的雨庭小屋');
renderer.setPixelRatio(Math.min(2,devicePixelRatio));
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=T.PCFShadowMap;
renderer.toneMapping=T.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.20;
const ambient=new T.HemisphereLight(0x94bfff,0x55506a,1.31);
world.add(ambient);
const moon=new T.DirectionalLight(0x90b4ff,1.75);
moon.position.set(4,9,5);
moon.castShadow=true;
Object.assign(moon.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:.1,far:26});
moon.shadow.mapSize.set(2048,2048);
moon.shadow.normalBias=.028;
world.add(moon);
const matCache=new Map();
function material(color,metalness=0,roughness=.75){
 const key=[color,metalness,roughness].join(':');
 if(!matCache.has(key))matCache.set(key,new T.MeshStandardMaterial({color,metalness,roughness,flatShading:true}));
 return matCache.get(key);
}
function luminous(color,intensity=1){
 return new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:intensity,flatShading:true});
}
function group(parent,x=0,y=0,z=0){
 const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
}
function mesh(p,geometry,m,x,y,z,shadow=true){
 const o=new T.Mesh(geometry,typeof m==='number'?material(m):m);
 o.position.set(x,y,z);p.add(o);o.castShadow=shadow;o.receiveShadow=shadow;return o;
}
const box=(p,x,y,z,w,h,d,m,shadow=true)=>mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z,shadow);
const cylinder=(p,x,y,z,rt,rb,h,m,n=10,open=false)=>mesh(p,new T.CylinderGeometry(rt,rb,h,n,1,open),m,x,y,z);
const gem=(p,x,y,z,r,m,n=0)=>mesh(p,new T.IcosahedronGeometry(r,n),m,x,y,z);
function beam(p,a,b,r,m){
 const v=new T.Vector3(...a),w=new T.Vector3(...b),mid=v.clone().add(w).multiplyScalar(.5);
 const o=cylinder(p,mid.x,mid.y,mid.z,r,r,v.distanceTo(w),m,7);
 o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),w.sub(v).normalize());return o;
}
let seed=1083;
function random(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
const warm=[], yardTiles=[];
function glow(p,x,y,z,color,power,range,dayFactor=.25){
 const l=new T.PointLight(color,power,range,1.75);l.position.set(x,y,z);p.add(l);warm.push([l,power,dayFactor]);return l;
}
const targets=[], walls=new Map(), models=new Map(), hinges=[];
const ink=0x242b35, brass=0xc18e53, oak=0x815036, honey=0xb98250, linen=0xcbbfa9, teal=0x477775;
const glass=new T.MeshStandardMaterial({color:0x70b2c9,transparent:true,opacity:.35,depthWrite:false,metalness:.25,roughness:.12,side:T.DoubleSide});
function groundTexture(){
 const image=document.createElement('canvas');image.width=image.height=512;
 const ctx=image.getContext('2d'),fade=ctx.createRadialGradient(238,258,46,248,258,360);
 fade.addColorStop(0,'#fff');fade.addColorStop(.38,'#e4e8eb');fade.addColorStop(1,'#8493a2');
 ctx.fillStyle=fade;ctx.fillRect(0,0,512,512);
 let grain=47;
 for(let i=0;i<4200;i++){
  grain=(1664525*grain+1013904223)>>>0;
  const x=grain%512;grain=(1664525*grain+1013904223)>>>0;
  const z=(grain>>>10)%512;
  ctx.fillStyle=i%3?'#263c4b0c':'#ffffff18';
  ctx.fillRect(x,z,i%5===0?2:1,1);
 }
 const texture=new T.CanvasTexture(image);texture.colorSpace=T.SRGBColorSpace;
 return texture;
}
const groundMaterial=new T.MeshStandardMaterial({color:0x17283a,roughness:1,map:groundTexture()});
const largeGround=box(world,0,-.58,0,34,.21,34,groundMaterial,false);
largeGround.receiveShadow=true;
for(const room of layout.rooms){
 const {id,x,z,w,d,color}=room;
 const floor=group(world,x,0,z);floor.userData={room:id,surface:'floor'};targets.push(floor);
 box(floor,0,-.22,0,w,.42,d,id==='yard'?0x283a41:0x364157);
 const gridX=id==='yard'?8:id==='living'?13:9, gridZ=id==='living'?6:8;
 for(let i=0;i<gridX;i++)for(let j=0;j<gridZ;j++){
  const tile=new T.Color(color).multiplyScalar(.81+random()*.27);
  const m=new T.MeshStandardMaterial({color:tile,roughness:id==='yard'?.41:.78,metalness:id==='yard'?.09:0});
  if(id==='yard')yardTiles.push([m,tile.clone()]);
  box(floor,(i+.5)*w/gridX-w/2,-.027,(j+.5)*d/gridZ-d/2,w/gridX-.016,.054,d/gridZ-.016,m,false).receiveShadow=true;
 }
}
const wallTextures={};
function wallTexture(kind){
 if(wallTextures[kind])return wallTextures[kind];
 const c=document.createElement('canvas');c.width=c.height=128;
 const p=c.getContext('2d');
 p.fillStyle=kind==='brick'?'#965947':'#ab7954';p.fillRect(0,0,128,128);
 if(kind==='brick'){
  for(let y=0;y<4;y++)for(let x=-1;x<2;x++){
   p.fillStyle=['#a46954','#ac7057','#935744'][(x+y+4)%3];p.fillRect(x*64+(y%2)*32+2,y*32+2,61,28);
  }
 }else{
  for(let x=0;x<128;x+=16){p.fillStyle=x%32?'#946442':'#ae7b55';p.fillRect(x,0,15,128);}
  for(let i=0;i<70;i++){p.fillStyle=i%2?'#ffffff18':'#482a1a24';p.fillRect(random()*128,random()*90,1,13+random()*50);}
 }
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;
 return wallTextures[kind]=tex;
}
for(const def of layout.walls){
 const {id,x,z,length,axis,h,color}=def;
 const root=group(world,x,0,z);root.rotation.y=axis==='x'?0:-Math.PI/2;
 root.userData={wall:id};targets.push(root);const panels=[];
 function panel(x,y,w,h){
  panels.push({o:box(root,x,y,0,w,h,.17,color),w,h});
 }
 if(id==='bed-out'){
  const w=1.90,center=-.18,half=length/2,edgeA=center-w/2,edgeB=center+w/2;
  panel(0,.28,length,.56);panel(center,1.79,w+.16,.15);
  for(const [from,to,shoulder] of [[-half,edgeA,1.33],[edgeB,half,1.16]]){
   panel((from+to)/2,(.56+shoulder)/2,to-from,shoulder-.56);
   box(root,(from+to)/2,shoulder+.03,0,to-from,.06,.19,0x596b7d);
  }
  for(const x of [edgeA-.05,edgeB+.05])box(root,x,1.17,0,.14,1.20,.25,oak);
  box(root,center,.59,0,w+.28,.11,.35,honey);
  box(root,center,1.76,0,w+.28,.12,.25,0xbe8c5a);
  const windowGlass=new T.MeshStandardMaterial({color:0x80bfda,emissive:0x38698d,emissiveIntensity:.24,transparent:true,opacity:.41,depthWrite:false,roughness:.16,side:T.DoubleSide});
  const edgeGlint=luminous(0x92c7d6,.25);
  for(const side of [-1,1]){
   const pivot=group(root,center+side*w/2,.66,-.045);
   const leaf=group(pivot,-side*w/4,.51,0);pivot.userData={window:true};targets.push(pivot);
   hinges.push([pivot,side]);
   box(leaf,0,0,0,w/2-.08,1.02,.034,windowGlass,false);
   for(const sign of [-1,1]){
    box(leaf,0,sign*.52,0,w/2,.064,.08,0xbe8c5a);
    box(leaf,sign*(w/4-.02),0,0,.065,1.05,.078,honey);
   }
   box(leaf,0,-.002,0,w/2,.038,.067,oak);
   box(leaf,-side*.30,-.10,.064,.058,.15,.055,brass);
   box(leaf,side*.29,0,-.023,.022,.78,.009,edgeGlint,false);
  }
 }else if(id==='bed-inner'){
  panel(-1.87,h/2,.82,h);panel(.93,h/2,3.44,h);panel(-1.05,h-.13,.84,.26);
  for(const at of [-1.46,-.64])box(root,at,.85,.03,.07,1.72,.21,oak);
  box(root,-1.05,1.72,0,.89,.08,.22,honey);
 }else{
  const spans=Math.ceil(length/1.52);
  for(let i=0;i<spans;i++)panel(-length/2+(i+.5)*length/spans,h/2,length/spans,h);
 }
 if(id!=='bed-out')box(root,0,h+.026,0,length,.055,.196,0x4e617e);
 walls.set(id,{panels,base:color});
}
export function changeWall(id,kind){
 const entry=walls.get(id);
 for(const {o,w,h} of entry.panels){
  if(o.material.userData.wallOverride){o.material.map?.dispose();o.material.dispose();}
  if(kind==='glass'){o.material=glass;continue;}
  const tex=wallTexture(kind).clone();tex.repeat.set(w/1.1,h/.75);
  o.material=new T.MeshStandardMaterial({map:tex,roughness:.82});
  o.material.userData.wallOverride=true;
 }
}
function plant(p,x,y,z,s=1){
 const g=group(p,x,y,z);g.scale.setScalar(s);
 cylinder(g,0,.12,0,.16,.123,.23,0x926347,9);
 cylinder(g,0,.238,0,.139,.139,.022,0x443524,9);
 for(let i=0;i<8;i++){
  const a=i*2.399,dx=Math.sin(a),dz=Math.cos(a),h=.41+random()*.26;
  const leaf=gem(g,dx*.13,h,dz*.13,.16,[0x74905a,0x476236,0x355642,0x8e9655][i%4]);
  leaf.scale.set(.48,1.32,.52);leaf.rotation.set(dz*.69,0,-dx*.69);
 }
}
function rug(x,z,w,d,color){
 box(world,x,.013,z,w,.031,d,color,false).receiveShadow=true;
 for(const side of [-1,1]){
  box(world,x+side*(w/2-.08),.031,z,.025,.005,d-.06,0xaaa389,false);
  box(world,x,.031,z+side*(d/2-.065),w-.16,.005,.023,0xaaa389,false);
 }
 for(let i=1;i<11;i++)box(world,x,.03,z-d/2+i*d/12,w-.22,.003,.014,color===teal?0x628980:0xad8a72,false);
}
function furniture(){
 rug(-2.64,-1.99,2.93,2.35,0x8a6f63);
 rug(1.26,2.35,2.09,2.41,teal);
 for(const t of layout.tables){
  const g=group(world,t.x,0,t.z);g.userData={surface:'table',...t};targets.push(g);
  box(g,0,t.y-.055,0,t.w,.11,t.d,t.room==='kitchen'?0xc6ae94:honey);
  if(t.z<-3){
   box(g,0,.29,0,t.w-.04,.58,t.d-.065,oak);
   for(let i=0;i<Math.floor(t.w/.48);i++){
    const n=Math.floor(t.w/.48);
    const x=(i-(n-1)/2)*t.w/n;
    box(g,x,.32,t.d/2-.022,t.w/n-.042,.41,.045,0x9f6645);
    box(g,x,.42,t.d/2+.017,.13,.025,.026,brass);
   }
  }else for(const x of [-1,1])for(const z of [-1,1])box(g,x*(t.w/2-.08),t.y/2,z*(t.d/2-.08),.064,t.y,.064,oak);
 }
 const sofa=group(world,-2.77,0,-1.47);
 box(sofa,0,.22,0,2.32,.39,.84,0x8b6654);
 box(sofa,0,.61,.36,2.36,.57,.23,0xc59b82).rotation.x=.09;
 for(const x of [-.71,0,.71])box(sofa,x,.47,-.045,.68,.16,.64,0xd1aa8d);
 for(const x of [-1.12,1.12])box(sofa,x,.53,-.02,.19,.40,.9,0xb68973);
 for(const x of [-.69,.45]){const c=gem(sofa,x,.67,.25,.25,x<0?0xbd895c:0x8e9a83,1);c.scale.set(1,.88,.45);c.rotation.z=x*.6;}
 const lamp=group(world,-4.27,0,-3.79);
 for(let i=0;i<3;i++){const a=i*2.1;beam(lamp,[Math.sin(a)*.29,0,Math.cos(a)*.29],[0,1.44,0],.035,oak);}
 cylinder(lamp,0,1.52,0,.21,.34,.39,luminous(0xffae64,.56),10);
 glow(lamp,0,1.23,.12,0xff963e,8.4,2.9);
 plant(world,-3.58,.62,-3.9,.67);
 plant(world,-.52,.03,3.56,1.03);
 const shelves=group(world,-.76,0,-4.42);
 for(const x of [-.36,.36])box(shelves,x,1.08,0,.062,2.12,.29,ink);
 for(let l=0;l<4;l++){
  box(shelves,0,.46+l*.49,0,.75,.06,.32,oak);
  for(let i=0;i<5;i++){
   const h=.19+random()*.15;
   box(shelves,-.28+i*.115,.50+l*.49+h/2,.018,.093,h,.19,[0xa26d5b,0x638389,0xb59c79,0x6e6279][(i+l)%4]);
  }
 }
 const bed=group(world,2.53,0,2.41);bed.rotation.y=-Math.PI*.39;
 box(bed,0,.18,0,1.53,.29,2.29,oak);box(bed,0,.38,0,1.51,.23,2.2,linen);
 box(bed,0,.48,-1.13,1.58,.89,.12,honey);
 box(bed,0,.55,.27,1.56,.18,1.43,0x788e81);
 for(const [width,x] of [[.34,-.52],[.37,-.12],[.50,.38]])box(bed,x,.643,.31,width,.008,1.29,0x809687);
 for(let i=0;i<4;i++)box(bed,0,.653,.48+i*.10,1.50,.008,.016,0x9aab99);
 box(bed,0,.40,.93,1.58,.37,.11,0x65796d);
 box(bed,0,.652,-.32,1.57,.038,.22,0xadb09a);
 for(const x of [-.37,.37]){
  const pillow=gem(bed,x,.57,-.74,.46,0xd9c8ac,1);pillow.scale.set(.82,.27,.62);
 }
 const night=group(world,3.67,.51,3.64);
 cylinder(night,0,.055,0,.13,.15,.07,oak);
 cylinder(night,0,.16,0,.13,.19,.18,luminous(0xffb974,1.25),8);
 glow(night,-.13,.22,-.09,0xffa349,3.9,2.22);
 const frame=group(world,1.42,1.31,.12);
 box(frame,0,0,0,.85,.61,.07,oak);box(frame,0,0,.043,.76,.52,.018,0xc3bb9b);
 const peak=gem(frame,-.03,-.04,.06,.32,0x697f75);peak.scale.set(1,.53,.055);
 const fridge=group(world,4.04,0,-3.38);
 box(fridge,0,1.0,0,.77,1.98,.78,material(0x82919d,.29,.43));
 for(const [y,h] of [[.62,1.15],[1.62,.67]]){
  box(fridge,0,y,.404,.74,h,.102,material(0xa2a8ab,.33,.39));
  box(fridge,-.25,y+.16,.478,.046,.27,.051,ink);
 }
 box(world,1.38,1.012,-4.04,.84,.04,.67,ink);
 box(world,1.42,2.28,-4.37,.54,.59,.25,0x77818c);
 cylinder(world,1.42,1.98,-4.17,.35,.59,.22,material(0x85848b,.28,.58),4).rotation.y=Math.PI/4;
 box(world,1.47,1.89,-4.16,.69,.018,.43,luminous(0xffb571,.95));
 glow(world,1.5,1.49,-3.98,0xffa057,8.6,2.65);
 glow(world,2.83,1.39,-4.03,0xffad72,3.8,1.95);
 box(world,3.1,1.012,-4.08,.78,.023,.54,0x8f999e);
 box(world,3.1,1.029,-4.08,.67,.02,.42,ink);
 beam(world,[3.1,1.01,-4.37],[3.1,1.30,-4.37],.025,brass);
 beam(world,[3.1,1.30,-4.37],[3.1,1.30,-4.22],.025,brass);
 for(const at of [[2.73,-.48],[2.73,-2.17],[-3.69,3.44]]){
  const chair=group(world,at[0],0,at[1]);if(at[1]>-1)chair.rotation.y=Math.PI;
  box(chair,0,.44,0,.56,.09,.49,honey);
  for(const x of [-.22,.22])for(const z of [-.18,.18])box(chair,x,.21,z,.052,.42,.052,oak);
  for(const x of [-.22,.22])box(chair,x,.68,-.2,.054,.46,.056,oak);
  box(chair,0,.85,-.205,.52,.14,.06,honey);
 }
 cylinder(world,2.75,.79,-1.35,.22,.14,.1,0x9c674f,10);
 for(let i=0;i<5;i++)gem(world,2.75+Math.cos(i*1.3)*.123,.88,-1.35+Math.sin(i*1.3)*.12,.086,i===2?0xf0bd63:0xe29440,1);
}
furniture();
for(const [x,z,w,d] of [[-5.12,2.05,.37,4.48],[-3.25,4.10,3.85,.38],[2.03,4.24,5.19,.29],[4.60,2.18,.22,4.37]]){
 box(world,x,-.37,z,w,.16,d,0x41564a,false).receiveShadow=true;
 for(let i=0;i<Math.round((w+d)*6);i++){
  const blade=gem(world,x+(random()-.5)*w,-.254,z+(random()-.5)*d,.052,random()>.5?0x526b49:0x344e4b);
  blade.scale.set(.67,.8+random()*1.15,.59);blade.rotation.z=(random()-.5)*.8;blade.castShadow=false;
 }
}
function lantern(x,y,z){
 box(world,x,y,z,.15,.31,.13,ink);
 box(world,x,y,z+.073,.086,.21,.028,luminous(0xffb16a,1.55));
 glow(world,x,y-.10,z+.19,0xffa750,3.3,2.28,.06);
}
lantern(-4.46,1.13,.152);
lantern(.16,1.39,.14);
box(world,-4.995,.26,2.16,.17,.58,4.04,0x496074);
box(world,-3.89,.12,4.04,2.11,.25,.14,0x50657a);
for(const x of [-4.89,-4.3,-3.30]){
 box(world,x,.38,4.012,.14,.76,.18,0x455766);
 if(x!==-4.3)lantern(x,.51,4.092);
}
const crowns=[];
const tree=group(world,-4.36,0,1.14);
box(tree,0,.043,0,1.12,.14,1.43,0x546148);
beam(tree,[0,0,0],[.14,2.46,-.13],.11,0x534035);
for(let i=0;i<9;i++){
 const a=i*2.4,r=.35+random()*.61,h=1.65+random()*1.75;
 const end=[Math.cos(a)*r,h,Math.sin(a)*r*.66];
 beam(tree,[.08,1.04+i*.09,0],end,.04,0x5b4840);
 const crown=gem(tree,...end,.44+random()*.38,[0x2c635d,0x43766a,0x5e8259,0x274b46][i%4],1);
 crown.rotation.y=random()*6;crowns.push(crown);
}
for(const [x,z,s] of [[-4.65,3.57,.75],[-1.37,3.50,.88],[-4.66,.49,.65],[3.48,.43,.73],[-1.58,.46,.53]]){
 plant(world,x,0,z,s);
}
box(world,-1.78,2.18,.54,1.55,.14,1.3,0x465c75);
box(world,-1.78,2.25,1.15,1.62,.12,.09,0x698096);
for(let x=-2.45;x<=-1.08;x+=.19)box(world,x,2.278,.51,.017,.024,1.23,0x7790a5);
box(world,-1.18,2.17,1.16,.12,.06,.18,0x425764);
const steppingStone=material(0x5e6f70,.06,.88);
for(let i=0;i<4;i++){
 const step=box(world,-2.09-i*.14,-.44,4.39+i*.56,.83,.074,.42,steppingStone,false);
 step.rotation.y=(i%2-.5)*.15;step.receiveShadow=true;
}
for(const [x,z,size] of [[-5.74,3.55,.78],[-.84,5.22,.62],[4.87,3.57,.68],[5.18,-1.05,.63]]){
 for(let i=0;i<5;i++){
  const bush=gem(world,x+(random()-.5)*size,-.37+random()*size*.28,z+(random()-.5)*size,.18+random()*size*.24,[0x32554d,0x466548,0x526b55][i%3],1);
  bush.scale.y=.67;
 }
}
for(const hook of layout.hooks){
 const m=mesh(world,new T.TorusGeometry(.05,.014,5,9),brass,hook.x,hook.y+.03,hook.z,false);
 m.userData={surface:'hang',...hook};targets.push(m);
}
const dripMark=mesh(world,new T.RingGeometry(.25,.278,34),new T.MeshBasicMaterial({color:0x80d5d6,transparent:true,opacity:.62,side:T.DoubleSide}),layout.drip.x,.016,layout.drip.z,false);dripMark.rotation.x=-Math.PI/2;
const spot=group(world);
const spotMat=luminous(0x72efdb,.6);
const ring=mesh(spot,new T.TorusGeometry(.26,.025,6,38),spotMat,0,.036,0,false);ring.rotation.x=-Math.PI/2;
const stem=cylinder(spot,0,.145,0,0,.115,.20,spotMat,12);stem.rotation.z=Math.PI;
const dot=gem(spot,0,.285,0,.12,spotMat,1);dot.castShadow=false;
const guide=group(world);guide.visible=false;
const guideRing=mesh(guide,new T.RingGeometry(.30,.33,32),new T.MeshBasicMaterial({color:0xffd284,side:T.DoubleSide}),0,.013,0,false);guideRing.rotation.x=-Math.PI/2;
function createItem(item){
 const {kind}=item;
 const g=group(world);g.userData={item:item.id};
 if(kind==='tv'){
  box(g,0,.061,0,.72,.11,.30,ink);
  box(g,0,.53,0,1.60,.91,.13,ink);
  box(g,0,.55,.072,1.49,.79,.024,luminous(0x2a72ef,.9));
  const polygons=[[[-.72,.19],[-.31,.57],[.18,.25]],[[-.18,.21],[.43,.89],[.71,.32]],[[.13,.16],[.71,.32],[.71,.65]]];
  polygons.forEach((pts,i)=>{
   const geo=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pts.flatMap(([x,y])=>[x,y,.092]),3));
   mesh(g,geo,new T.MeshBasicMaterial({color:[0x409cff,0x5cccf7,0x4455c7][i],side:T.DoubleSide}),0,0,0,false);
  });
  const tvLight=glow(g,0,.31,.47,0x267dff,5.2,2.42,.59);g.userData.tvLight=tvLight;
 }else if(kind==='pan'){
  cylinder(g,0,.11,0,.30,.245,.10,ink,14,true);
  cylinder(g,0,.068,0,.25,.25,.055,0x69442e,14);
  for(let i=0;i<13;i++){
   const r=random()*.211,a=random()*6.28;
   gem(g,r*Math.cos(a),.102,r*Math.sin(a),.025+random()*.021,[0xe3a548,0x914835,0xb9aa5b][i%3]);
  }
  beam(g,[.27,.115,0],[.64,.145,.06],.042,ink);
  g.userData.steam=Array.from({length:7},()=>{
   const m=new T.MeshBasicMaterial({color:0xe4e0dd,transparent:true,opacity:.18,depthWrite:false});
   return gem(g,0,0,0,.06,m,1);
  });
 }else if(kind==='chime'){
  const swing=group(g);g.userData.swing=swing;
  cylinder(swing,0,-.065,0,.22,.22,.061,oak,9);
  for(let i=0;i<5;i++){
   const a=i*2*Math.PI/5,x=Math.sin(a)*.16,z=Math.cos(a)*.16;
   beam(swing,[x,-.07,z],[x,-.23,z],.008,brass);
   cylinder(swing,x,-.37-i*.018,z,.034,.034,.29+i*.027,material(0xd5b27c,.58,.32),9,true);
  }
  beam(swing,[0,-.04,0],[0,-.75,0],.009,oak);
  gem(swing,0,-.39,0,.067,honey);
  box(swing,0,-.75,0,.15,.14,.048,0x95aeb0).rotation.z=.3;
 }else if(kind==='bucket'){
  const steel=material(0x7796a2,.58,.42);
  const inner=new T.MeshStandardMaterial({color:0x587585,metalness:.48,roughness:.42,side:T.DoubleSide});
  cylinder(g,0,.22,0,.28,.21,.42,inner,14,true);
  cylinder(g,0,.036,0,.22,.21,.06,steel,14);
  const lip=mesh(g,new T.TorusGeometry(.277,.022,6,18),steel,0,.43,0);lip.rotation.x=-Math.PI/2;
  mesh(g,new T.TorusGeometry(.27,.018,6,16,Math.PI),steel,0,.26,0);
 }else if(kind==='plant')plant(g,0,0,0,.87);
 else if(kind==='radio'){
  box(g,0,.22,0,.58,.38,.24,0x674032);
  box(g,0,.22,.13,.5,.30,.021,0xd0ae75);
  cylinder(g,-.125,.21,.157,.095,.095,.025,ink).rotation.x=Math.PI/2;
  box(g,.12,.27,.15,.115,.046,.023,luminous(0xffac55,.55));
  beam(g,[.2,.40,-.06],[.36,.74,-.06],.016,brass);
 }else if(kind==='clock'){
  cylinder(g,0,-.24,0,.247,.247,.065,oak,14).rotation.x=Math.PI/2;
  cylinder(g,0,-.24,.044,.208,.208,.023,linen,14).rotation.x=Math.PI/2;
  beam(g,[0,-.24,.067],[.108,-.30,.067],.014,ink);
  beam(g,[0,-.24,.067],[0,-.085,.067],.011,ink);
 }else if(kind==='fan'){
  cylinder(g,0,.036,0,.22,.24,.06,teal);
  cylinder(g,0,.43,0,.035,.043,.79,teal);
  mesh(g,new T.TorusGeometry(.24,.028,6,16),teal,0,.88,0);
  const blades=group(g,0,.88,.02);g.userData.blades=blades;
  for(let i=0;i<3;i++){const arm=group(blades);arm.rotation.z=i*2*Math.PI/3;box(arm,0,.086,0,.077,.17,.043,linen);}
  cylinder(g,0,.88,.044,.06,.06,.052,teal).rotation.x=Math.PI/2;
 }
 if(!['rain','air'].includes(kind))targets.push(g);
 return g;
}
export function syncItem(item){
 let g=models.get(item.id);if(!g){g=createItem(item);models.set(item.id,g);}
 g.position.set(item.x,item.y,item.z);g.rotation.y=item.angle;
}
export function removeItem(id){
 const o=models.get(id);if(!o)return;
 world.remove(o);const i=targets.indexOf(o);if(i>=0)targets.splice(i,1);
 o.traverse(node=>{node.geometry?.dispose();if(node.isLight){
  const index=warm.findIndex(([light])=>light===node);if(index>=0)warm.splice(index,1);
 }});
 models.delete(id);
}
// Reflections are split across paving joints. Their opacity follows the wetness of the courtyard.
const puddleSites=[
 [-4.22,.71,.62,.28,0xe6ac79],[-3.85,1.42,.77,.35,0x9dbbe1],
 [-2.68,1.66,.59,.29,0x93bbdf],[-2.24,2.91,.83,.43,0x8fafd1],
 [-3.18,3.60,.69,.32,0xf2a968],[-4.44,3.39,.46,.34,0xffb678],
 [-1.47,1.11,.44,.27,0xaac6dc],[-1.79,4.37,.52,.21,0x719bb2],
];
function puddleTexture(){
 const c=document.createElement('canvas');c.width=128;c.height=128;
 const ctx=c.getContext('2d');
 ctx.translate(64,64);ctx.scale(1,.72);
 const gradient=ctx.createRadialGradient(0,0,0,0,0,64);
 gradient.addColorStop(0,'#fff');gradient.addColorStop(.47,'#fff9');gradient.addColorStop(1,'#fff0');
 ctx.fillStyle=gradient;ctx.fillRect(-64,-88,128,176);
 ctx.globalCompositeOperation='destination-out';
 for(const y of [-25,4,29])ctx.fillRect(-64,y,128,2);
 return new T.CanvasTexture(c);
}
const reflectionMap=puddleTexture();
const puddles=puddleSites.map(([x,z,w,d,color])=>{
 const reflected=new T.MeshBasicMaterial({color,map:reflectionMap,transparent:true,depthWrite:false,opacity:0});
 const o=mesh(world,new T.PlaneGeometry(w,d*1.58),reflected,x,z>4.07?-.398:.008,z,false);
 o.rotation.x=-Math.PI/2;return reflected;
});
const ripples=puddleSites.slice(0,-1).flatMap(([x,z],i)=>[0,.48].map(delay=>{
 const m=new T.MeshBasicMaterial({color:0xa8c9e7,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide});
 const o=mesh(world,new T.RingGeometry(.89,1,24),m,x+.05,.014,z,false);
 o.rotation.x=-Math.PI/2;return {o,delay,period:1.03+i*.15};
}));
const drop=gem(world,layout.drip.x,1,layout.drip.z,.033,luminous(0xa5d9ff,.24));drop.scale.y=2.45;
const splash=mesh(world,new T.TorusGeometry(.12,.014,5,14),new T.MeshBasicMaterial({color:0xb5e2ea,transparent:true,opacity:0,depthWrite:false}),layout.drip.x,.02,layout.drip.z,false);splash.rotation.x=-Math.PI/2;
const splashBeads=Array.from({length:5},()=>gem(world,0,0,0,.017,luminous(0x9ad8ec,.3)));
function rainfall(count,site,opacity){
 const points=new Float32Array(count*6),geometry=new T.BufferGeometry();
 const attr=new T.BufferAttribute(points,3).setUsage(T.DynamicDrawUsage);
 geometry.setAttribute('position',attr);
 const particles=Array.from({length:count},()=>({
  ...site(),phase:random(),speed:.65+random()*.56,length:.14+random()*.23,
 }));
 const lines=new T.LineSegments(geometry,new T.LineBasicMaterial({color:0xa2bedb,transparent:true,opacity,depthWrite:false}));
 lines.frustumCulled=false;world.add(lines);
 return (time,amount)=>{
  lines.visible=amount>.015;lines.material.opacity=amount*opacity;
  if(!lines.visible)return;
  particles.forEach(({x,z,y,phase,speed,length},i)=>{
   const fade=(phase+time*speed)%1,height=(1-fade)*5.6;
   const dx=(1-fade)*.25,segment=Math.min(length,height);
   points.set([x+dx,y+height,z,x+dx-.046,y+height-segment,z+.017],i*6);
  });
  attr.needsUpdate=true;
 };
}
const yardRain=rainfall(116,()=>({x:-4.95+random()*3.84,z:.12+random()*3.88,y:.014}),.39);
const outsideRain=rainfall(320,()=>{
 const side=random();
 if(side<.35)return {x:-9.9+random()*4.7,z:-6.6+random()*15,y:-.466};
 if(side<.61)return {x:4.59+random()*4.4,z:-5.3+random()*12,y:-.466};
 if(side<.81)return {x:-5.1+random()*9.5,z:4.2+random()*4.3,y:-.466};
 return {x:-6+random()*11,z:-8+random()*3.32,y:-.466};
},.17);
function resize(){
 const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;
 const aspect=w/h;
 const viewHeight=Math.max(10.45,14.25/aspect);
 camera.left=-viewHeight*aspect/2;camera.right=-camera.left;
 camera.top=viewHeight/2;camera.bottom=-camera.top;camera.near=.1;camera.far=60;
 camera.updateProjectionMatrix();renderer.setSize(w,h);
}
new ResizeObserver(resize).observe(host);
resize();
const caster=new T.Raycaster();
function screenPoint(event){
 const r=renderer.domElement.getBoundingClientRect();
 return new T.Vector2((event.clientX-r.left)/r.width*2-1,-(event.clientY-r.top)/r.height*2+1);
}
export function pick(event,placement,kind){
 if(placement&&catalog[kind].surface==='hang'){
  const rect=canvas.getBoundingClientRect();
  let nearest=null, distance=17;
  for(const hook of layout.hooks){
   const p=new T.Vector3(hook.x,hook.y+.03,hook.z).project(camera);
   const d=Math.hypot(event.clientX-rect.left-(p.x/2+.5)*rect.width,event.clientY-rect.top-(.5-p.y/2)*rect.height);
   if(d<distance){nearest=hook;distance=d;}
  }
  if(nearest)return nearest;
 }
 caster.setFromCamera(screenPoint(event),camera);
 const hits=caster.intersectObjects(targets,true);
 for(const hit of hits){
  let root=hit.object;
  while(root&&!targets.includes(root))root=root.parent;
  const d=root?.userData;if(!d)continue;
  if(!placement)return {...d,x:hit.point.x,y:hit.point.y,z:hit.point.z};
  const surface=catalog[kind].surface;
  if(surface==='floor'&&d.surface==='floor'){
   const def=layout.rooms.find(r=>r.id===d.room);
   const x=T.MathUtils.clamp(hit.point.x,def.x-def.w/2+.16,def.x+def.w/2-.16);
   const z=T.MathUtils.clamp(hit.point.z,def.z-def.d/2+.16,def.z+def.d/2-.16);
   if(kind==='bucket'&&d.room==='yard'&&Math.hypot(x-layout.drip.x,z-layout.drip.z)<.58)
    return {...layout.drip,y:0};
   return {room:d.room,x,y:0,z};
  }
  if(surface==='table'&&d.surface==='table'){
   return {room:d.room,x:T.MathUtils.clamp(hit.point.x,d.x-d.w*.35,d.x+d.w*.35),z:T.MathUtils.clamp(hit.point.z,d.z-d.d*.25,d.z+d.d*.25),y:d.y};
  }
  if(surface==='hang'&&d.surface==='hang')return d;
 }
 return null;
}
let ghost;
export function previewItem(kind,point){
 if(!point){guide.visible=false;if(ghost)ghost.visible=false;return;}
 if(!ghost||ghost.userData.kind!==kind){
  if(ghost){world.remove(ghost);ghost.traverse(o=>{o.geometry?.dispose();if(o.material?.userData.preview)o.material.dispose();});}
  ghost=createItem({id:'preview',kind});
  targets.splice(targets.indexOf(ghost),1);
  ghost.userData.kind=kind;
  ghost.traverse(o=>{
   if(o.isMesh){o.material=new T.MeshBasicMaterial({color:0xffd78a,transparent:true,opacity:.47,depthWrite:false});o.material.userData.preview=true;o.castShadow=false;}
   if(o.isLight){const idx=warm.findIndex(([l])=>l===o);if(idx>=0)warm.splice(idx,1);o.visible=false;}
  });
 }
 guide.visible=true;guide.position.set(point.x,point.y,point.z);
 ghost.visible=true;ghost.position.copy(guide.position);ghost.rotation.y=point.angle??0;
}
const labels=new Map();
function badge(text,className,action){
 const div=document.createElement(action?'button':'span');
 if(action){div.type='button';div.addEventListener('click',action);}div.textContent=text;div.className='map-label '+className;host.append(div);return div;
}
for(const room of layout.rooms){
 const label=badge(roomNames[room.id],'room-tag',()=>canvas.dispatchEvent(new CustomEvent('listen-room',{detail:room.id})));
 label.dataset.room=room.id;labels.set(room.id,label);
}
const hitLabel=badge('屋檐滴水','drip-tag',()=>canvas.dispatchEvent(new CustomEvent('place-drip')));
const placedLabel=badge('','item-tag');placedLabel.hidden=true;
const scratch=new T.Vector3();
function positionBadge(el,x,y,z){
 scratch.set(x,y,z).project(camera);
 el.style.left=((scratch.x/2+.5)*100)+'%';
 el.style.top=((.5-scratch.y/2)*100)+'%';
}
const skies={
 night:{sky:0x87adff,key:1.15,ambient:1.20,ground:0x192b46,position:[4,8,2],warm:1},
 dusk:{sky:0xffb685,key:2.66,ambient:1.59,ground:0x4f4660,position:[-7,4,-5],warm:.68},
 morning:{sky:0xffe5bf,key:3.25,ambient:2.25,ground:0x5c7382,position:[-6,8,5],warm:0},
};
const sky=new T.Color(),lightPosition=new T.Vector3();
let rainAmount=1,wetness=1,clock=0,lastFrame=0,lastDrip=0,lastChime=-1,flashAt=-3;
export const canvas=renderer.domElement;
export function animate(getState,onHit,onChime){
 function frame(ms){
  requestAnimationFrame(frame);
  const dt=Math.min(.05,(ms-lastFrame)/1000||.016);lastFrame=ms;clock+=dt;
  const state=getState(),{listener,opened,time,rain,selected,bucket,placing}=state;
  const mix=1-Math.exp(-dt*6);
  rainAmount=T.MathUtils.lerp(rainAmount,Number(rain),mix);
  wetness=T.MathUtils.lerp(wetness,Number(rain),1-Math.exp(-dt*1.44));
  const light=skies[time];
  moon.color.lerp(sky.set(light.sky),mix*.37);
  moon.position.lerp(lightPosition.set(...light.position),mix*.27);
  moon.intensity=T.MathUtils.lerp(moon.intensity,light.key*(1-rainAmount*.29),mix*.38);
  ambient.intensity=T.MathUtils.lerp(ambient.intensity,light.ambient,mix*.38);
  groundMaterial.color.lerp(sky.set(light.ground).multiplyScalar(1-rainAmount*.28),mix*.35);
  for(const [l,power,dayFactor] of warm)l.intensity=T.MathUtils.lerp(l.intensity,power*T.MathUtils.lerp(dayFactor,1,light.warm),mix);
  for(const [m,base] of yardTiles){
   m.roughness=.85-.44*wetness;m.metalness=.09*wetness;
   m.color.copy(base).multiplyScalar(1-.22*wetness);
  }
  puddles.forEach((m,i)=>{m.opacity=wetness*((i===0||i===4||i===5)?.58*T.MathUtils.lerp(.24,1,light.warm):.35);});
  crowns.forEach((m,i)=>{m.rotation.z=Math.sin(clock*1.35+i*.52)*(.015+rainAmount*.038);});
  yardRain(clock,rainAmount);outsideRain(clock,rainAmount);
  for(const [o,side] of hinges)o.rotation.y=T.MathUtils.lerp(o.rotation.y,opened?-side*1.19:0,mix);
  const chimePhase=Math.sin(clock*2.18)*.77+Math.sin(clock*3.3)*.24;
  const chimePeriod=Math.floor((clock*2.18+Math.PI/2)/Math.PI);
  if(chimePeriod!==lastChime){if(lastChime>=0)onChime(.63+Math.abs(chimePhase)*.30);lastChime=chimePeriod;}
  for(const [id,g] of models){
   if(g.userData.swing)g.userData.swing.rotation.set(chimePhase*(.11+rainAmount*.11),0,chimePhase*.13);
   if(g.userData.blades&&!state.items.get(id)?.muted)g.userData.blades.rotation.z+=dt*10;
   if(g.userData.steam)g.userData.steam.forEach((o,i)=>{
    const t=(clock*.72+i/7)%1;
    o.position.set(Math.sin(t*9+i)*t*.12,.17+t*.78,Math.cos(t*7+i)*t*.075);
    o.scale.setScalar(.6+t*1.4);o.material.opacity=.29*Math.sin(t*Math.PI);
   });
   if(state.items.get(id)?.kind==='bucket')g.scale.setScalar(bucket?.id===id?1+Math.max(0,1-(clock-flashAt)*8)*.053:1);
  }
  const dripPeriod=1.72,cycle=Math.floor(clock/dripPeriod),phase=(clock%dripPeriod)/dripPeriod;
  if(cycle!==lastDrip){lastDrip=cycle;if(rain){flashAt=clock; if(bucket)onHit(bucket.id);}}
  const floor=bucket?.y+.42||.027;
  drop.visible=rainAmount>.03;drop.position.y=floor+(2.17-floor)*(1-phase**2);
  const age=clock-flashAt;
  splash.visible=rainAmount>.1&&age<.35;
  splash.position.y=floor+.025;splash.scale.setScalar(.23+age*3.2);
  splash.material.opacity=Math.max(0,1-age/.35)*.68;
  splashBeads.forEach((o,i)=>{
   const angle=i*2.399,r=.018+age*.54;
   o.visible=splash.visible&&age<.21;
   o.position.set(layout.drip.x+Math.cos(angle)*r,floor+.025+Math.max(0,age*(1.40-age*6.7)),layout.drip.z+Math.sin(angle)*r);
  });
  dripMark.visible=rain||placing?.kind==='bucket';dripMark.material.opacity=placing?.kind==='bucket'?.90:.40;
  hitLabel.hidden=!dripMark.visible;if(hitLabel.disabled===(placing?.kind==='bucket'))hitLabel.disabled=placing?.kind!=='bucket';positionBadge(hitLabel,layout.drip.x,0,layout.drip.z);
  spot.position.x=T.MathUtils.lerp(spot.position.x,listener.x,mix);
  spot.position.z=T.MathUtils.lerp(spot.position.z,listener.z,mix);
  ring.scale.setScalar(1+Math.sin(clock*3)*.075);
  for(const def of layout.rooms){
   const label=labels.get(def.id);
   label.classList.toggle('current',listener.room===def.id);
   const offset={bed:[-.54,.85],living:[-.66,-.21],kitchen:[.48,-.19],yard:[-.83,.77]}[def.id];
   positionBadge(label,def.x+offset[0],.05,def.z+offset[1]);
  }
  const item=state.items.get(selected);
  placedLabel.hidden=!item||['rain','air'].includes(item.kind);
  if(!placedLabel.hidden){
   placedLabel.textContent=catalog[item.kind].name;
   positionBadge(placedLabel,item.x,item.y+({tv:1.14,pan:.44,chime:.13,fan:1.17,clock:.16,bucket:.66,plant:.84,radio:.61}[item.kind]||.60),item.z);
  }
  for(const {o,delay,period} of ripples){
   const p=(clock/period+delay)%1;
   o.scale.setScalar(.025+p*.22);o.material.opacity=rainAmount*(1-p)*.34;
  }
  renderer.render(world,camera);
 }
 const l=getState().listener;spot.position.set(l.x,0,l.z);
 requestAnimationFrame(frame);
}
