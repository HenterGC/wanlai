import * as T from '../vendor/three.module.min.js';
import {layout,catalog,roomNames,streetPoint,restingSpots,bedroomBed,isApartment,isGarden,isPondHouse,isCottage,outdoorRoom,hasPower,isPowered} from './layout.js';
import {weatherProfiles} from './weather.js';
import {lightingAt} from './time.js';
import {groundAt,walkable} from './walk.js';
import {furnishHousePond} from './pond-house.js';
import {furnishGarden} from './garden-scene.js';
import {gardenCrossings,gardenRest,inPond} from './garden-layout.js';
import {furnishApartment} from './apartment-scene.js';
const world=new T.Scene();
world.fog=new T.FogExp2(0x526775,0);
const camera=new T.OrthographicCamera();
camera.position.set(...(isGarden?[-5.4,22.5,30]:isApartment?[-7.5,14,22]:[10,11,15]));
camera.lookAt(...(isGarden?[.42,.36,.63]:isApartment?[.45,.64,2.25]:[-.27,.65,-.26]));
const renderer=new T.WebGLRenderer({alpha:true,antialias:true});
const host=document.querySelector('#scene');
host.append(renderer.domElement);
renderer.domElement.setAttribute('aria-label','可点选的'+layout.name);
renderer.setPixelRatio(Math.min(2,devicePixelRatio));
renderer.shadowMap.enabled=true;
renderer.shadowMap.autoUpdate=!isGarden;
renderer.shadowMap.type=T.PCFShadowMap;
renderer.toneMapping=T.ACESFilmicToneMapping;
renderer.toneMappingExposure=isGarden?1.32:1.20;
const ambient=new T.HemisphereLight(0x94bfff,0x55506a,1.31);
world.add(ambient);
const moon=new T.DirectionalLight(0x90b4ff,1.75);
moon.position.set(4,9,5);
moon.castShadow=true;
const shadowReach=isApartment?13:8;
Object.assign(moon.shadow.camera,{left:-shadowReach,right:shadowReach,top:shadowReach,bottom:-shadowReach,near:.1,far:30});
moon.shadow.mapSize.setScalar(isGarden?1024:2048);
moon.shadow.normalBias=.028;
world.add(moon);
function surfacePattern(kind){
 const c=document.createElement('canvas');c.width=128;c.height=128;
 const ctx=c.getContext('2d');ctx.fillStyle=kind==='wood'?'#e9d9c5':'#dfddd8';ctx.fillRect(0,0,128,128);
 let seed=kind==='wood'?746:814;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 if(kind==='wood'){
  for(let j=0;j<53;j++){
   const z=rand()*128,weight=rand(),sweep=rand()*2.1;
   ctx.strokeStyle=weight>.6?'#fff7e746':'#7e573b35';ctx.lineWidth=weight*.8+.45;ctx.beginPath();
   for(let x=0;x<=128;x+=4){
    const y=z+Math.sin(x*.037+j)*sweep+Math.sin(x*.084+j*1.7)*.8;
    if(x===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
   }
   ctx.stroke();
  }
  for(const [x,y] of [[29,47],[96,91]]){
   ctx.strokeStyle='#79553b29';ctx.lineWidth=1;
   for(let k=0;k<3;k++){ctx.beginPath();ctx.ellipse(x,y,6+k*5,2+k*.9,.13,0,Math.PI*2);ctx.stroke();}
  }
 }else{
  for(let y=0;y<128;y+=4)for(let x=0;x<128;x+=4){
   ctx.fillStyle=(x+y)%8?'#443b3314':'#ffffff38';ctx.fillRect(x,y,2,3);
   ctx.fillStyle='#b7aa9a56';ctx.fillRect(x+2,y+1,2,1);
  }
 }
 const out=new T.CanvasTexture(c);out.colorSpace=T.SRGBColorSpace;out.anisotropy=4;return out;
}
const woodPattern=surfacePattern('wood'),fabricPattern=surfacePattern('fabric');
const texturedWood=new Set([0x815036,0xb98250,0xbe8c5a,0x9f6645,0x7a5942,0x886448]);
const matCache=new Map();
function material(color,metalness=0,roughness=.75){
 const key=[color,metalness,roughness].join(':');
 if(!matCache.has(key))matCache.set(key,new T.MeshStandardMaterial({color,metalness,roughness,flatShading:true,map:texturedWood.has(color)?woodPattern:null}));
 return matCache.get(key);
}
const cloth=color=>new T.MeshStandardMaterial({color,map:fabricPattern,roughness:.94,flatShading:true});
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
const warm=[], fixtureMaterials=[], yardTiles=[], outsideTiles=[], paneRain=[];
export const lightFixtures=new Map();
const tutorialLights=new Map();
function lightTarget(root,id,zone){
 tutorialLights.set(id,{root,zone});
 root.userData={...root.userData,light:id,zone};targets.push(root);
 if(typeof zone!=='function')lightFixtures.set(id,zone);
}
function lightOn(state,zone,id){
 return state.lightOverrides.get(id)??state.lights[zone];
}
function fixture(color,intensity,zone,id){
 const lighting=luminous(color,intensity);
 fixtureMaterials.push({lighting,intensity,zone,id});return lighting;
}
function glow(p,x,y,z,color,power,range,dayFactor=.25,zone=null,id=null){
 const l=new T.PointLight(color,power,range,1.75);l.position.set(x,y,z);p.add(l);warm.push([l,power,dayFactor,zone,id]);return l;
}
const targets=[], tabletopTargets=[], streetTargets=[], walls=new Map(), models=new Map(), hinges=[];
const ink=0x242b35, brass=0xc18e53, oak=0x815036, honey=0xb98250, linen=0xcbbfa9, teal=0x477775;
function glazing(){
 const c=document.createElement('canvas');c.width=c.height=128;
 const ctx=c.getContext('2d');
 ctx.fillStyle='#7aa9ba';ctx.fillRect(0,0,128,128);
 ctx.strokeStyle='#d5edf4a0';ctx.lineWidth=6;ctx.strokeRect(4,4,120,120);
 ctx.save();ctx.rotate(-.57);
 ctx.fillStyle='#e3f6fb60';ctx.fillRect(23,-24,9,184);ctx.fillRect(39,-24,14,184);
 ctx.restore();
 const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
 return new T.MeshStandardMaterial({map:texture,color:0xc8edf4,emissive:0x365d6e,emissiveIntensity:.32,transparent:true,opacity:.55,depthWrite:false,metalness:.22,roughness:.15,side:T.DoubleSide});
}
const glass=glazing();
function groundTexture(){
 const image=document.createElement('canvas');image.width=image.height=1024;
 const ctx=image.getContext('2d');
 const px=meters=>512+meters*1024/54;
 const size=meters=>meters*1024/54;
 const base=ctx.createRadialGradient(px(-1.6),px(2.4),size(2),px(0),px(0),size(36));
 base.addColorStop(0,'#a8be89');base.addColorStop(.45,'#769770');base.addColorStop(1,'#395f58');
 ctx.fillStyle=base;ctx.fillRect(0,0,1024,1024);
 const meadow=[
  [-7,1,6.2,6.7,.42,'#91ad7c'],[7,1,5.1,5.8,-.42,'#aab883'],
  [-.8,11.7,11.1,3.7,-.15,'#739673'],[0,-10.7,16.2,3.9,.03,'#567a62'],
  [9.2,4.9,5.2,5.2,.07,'#91ad79'],[-10,-4,5.5,4.2,.2,'#6b9074'],
 ];
 for(const [x,z,r,squash,rotation,color] of meadow){
  ctx.save();ctx.translate(px(x),px(z));ctx.rotate(rotation);ctx.scale(1,squash/r);
  const g=ctx.createRadialGradient(0,0,0,0,0,size(r));
  g.addColorStop(0,color+'da');g.addColorStop(.53,color+'88');g.addColorStop(1,color+'00');
  ctx.fillStyle=g;ctx.fillRect(-size(r),-size(r),2*size(r),2*size(r));ctx.restore();
 }
 let grain=47;
 const chance=()=>((grain=(Math.imul(1664525,grain)+1013904223)>>>0)/4294967296);
 const grass=['#314e3326','#d4d38e31','#7a9f6834','#456e4f40','#bac9933a','#476f5847'];
 for(let i=0;i<2700;i++){
  const x=px(chance()*36-18),z=px(chance()*33-16),s=1+chance()**2*12;
  ctx.fillStyle=grass[i%grass.length];ctx.beginPath();ctx.moveTo(x-s*.65,z);
  ctx.lineTo(x+s*.1,z-s*.45);ctx.lineTo(x+s*.83,z+s*.04);ctx.lineTo(x+s*.40,z+s*.37);ctx.fill();
 }
 for(const side of [-1,1]){
  ctx.strokeStyle='#a89b6a55';ctx.lineWidth=size(.27);
  ctx.beginPath();ctx.moveTo(px(-15),px(side<0?6.43:10.85));ctx.lineTo(px(15),px(side<0?6.67:10.79));ctx.stroke();
 }
 const texture=new T.CanvasTexture(image);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
 return texture;
}
const groundMaterial=new T.MeshStandardMaterial({color:0x5b7468,roughness:.96,map:groundTexture()});
const openGround=layout.outdoorGround;
const largeGround=box(world,openGround.x,openGround.y-.104,openGround.z,openGround.w,.208,openGround.d,groundMaterial,false);
largeGround.receiveShadow=true;
largeGround.userData={surface:'floor',room:openGround.room,area:openGround.id,baseY:openGround.y,placeName:openGround.name};
if(!isGarden)targets.push(largeGround);
function terrazzoTexture(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
 const ctx=canvas.getContext('2d');ctx.fillStyle='#c1bc9f';ctx.fillRect(0,0,128,128);
 let seed=972;
 const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 for(let i=0;i<510;i++){
  const x=rnd()*128,y=rnd()*128,r=.5+rnd()*2.2;
  ctx.fillStyle=['#64665c88','#e3d6b0bb','#a16f56ae','#d4d1ba'][i%4];
  ctx.beginPath();ctx.moveTo(x-r,y);ctx.lineTo(x,y-r);ctx.lineTo(x+r,y+.42*r);ctx.lineTo(x-.2*r,y+r);ctx.fill();
 }
 const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
 return texture;
}
const terrazzo=isApartment?terrazzoTexture():null;
for(const room of layout.rooms){
 const {id,x,z,w,d,color}=room;
 const floor=group(world,x,room.y??0,z);floor.userData={room:id,baseY:room.y??0,surface:'floor'};targets.push(floor);
 box(floor,0,-.22,0,w,.42,d,outdoorRoom(id)?0x283a41:isApartment?0x555561:0x364157);
 if(isApartment&&id!=='balcony')box(floor,0,-.62,0,w,.82,d,0x4c4d53);
 if(isApartment&&id==='hall'){
  for(const side of [-1,1])box(floor,0,.005,side*(d/2-.21),w,.010,.074,0x925e50,false);
 }
 const gridX=id==='hall'?29:id==='yard'?8:id==='living'||(isApartment&&id==='bed')?16:9, gridZ=id==='hall'?6:id==='living'?4:8;
 for(let i=0;i<gridX;i++)for(let j=0;j<gridZ;j++){
  const tile=new T.Color(color).multiplyScalar(.81+random()*.27);
  const m=new T.MeshStandardMaterial({color:tile,map:id==='hall'?terrazzo:id==='living'||(isApartment&&id==='bed')?woodPattern:null,
   roughness:outdoorRoom(id)?.41:id==='hall'?.47:.78,metalness:outdoorRoom(id)?.09:id==='hall'?.12:0});
  if(outdoorRoom(id))yardTiles.push([m,tile.clone()]);
  const x=(i+.5)*w/gridX-w/2;
  const z1=id==='living'?Math.max(-d/2,-d/2+(j-(i%2)*.48)*d/gridZ):-d/2+j*d/gridZ;
  const z2=id==='living'&&j===gridZ-1?d/2:-d/2+(j+1-(id==='living'?(i%2)*.48:0))*d/gridZ;
  box(floor,x,-.027,(z1+z2)/2,w/gridX-.014,.054,z2-z1-.016,m,false).receiveShadow=true;
 }
}
const floorOutlines=new Map();
for(const room of layout.rooms){
 const {x,z,w,d}=room;
 const geometry=new T.BufferGeometry().setFromPoints([
  [x-w/2+.14,z-d/2+.14],[x+w/2-.14,z-d/2+.14],
  [x+w/2-.14,z+d/2-.14],[x-w/2+.14,z+d/2-.14],
 ].map(([x,z])=>new T.Vector3(x,.026,z)));
 const material=new T.LineBasicMaterial({color:0x8ae8d7,transparent:true,opacity:0,depthWrite:false});
 const line=new T.LineLoop(geometry,material);floorOutlines.set(room.id,line);world.add(line);
}
const wallTextures={};
function wallTexture(kind){
 if(wallTextures[kind])return wallTextures[kind];
 const c=document.createElement('canvas');c.width=c.height=128;
 const p=c.getContext('2d');
 p.fillStyle=kind==='brick'?'#9e8173':'#c08248';p.fillRect(0,0,128,128);
 if(kind==='brick'){
  for(let y=0;y<4;y++)for(let x=-1;x<2;x++){
   p.fillStyle=['#8c4d3c','#a85f46','#99543e'][(x+y+4)%3];p.fillRect(x*64+(y%2)*32+2,y*32+2,61,28);
  }
 }else{
  for(let x=0;x<128;x+=16){p.fillStyle=x%32?'#a56739':'#ca925d';p.fillRect(x,0,14,128);}
  for(let i=0;i<70;i++){p.fillStyle=i%2?'#ffffff18':'#482a1a24';p.fillRect(random()*128,random()*90,1,13+random()*50);}
 }
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;
 return wallTextures[kind]=tex;
}
for(const def of layout.walls){
 const {id,x,z,length,axis,h,color}=def;
 const root=group(world,x,0,z);root.rotation.y=def.angle??(axis==='x'?0:-Math.PI/2);
 root.userData={wall:id};targets.push(root);const panels=[];
 function panel(x,y,w,h){
  panels.push({o:box(root,x,y,0,w,h,.17,color),w,h});
 }
 if(isGarden){
  panel(0,h/2,length,h);
  box(root,0,h+.035,0,length+.08,.075,.32,0x30394e);
  box(root,0,h+.09,0,length+.13,.058,.20,0x414a61);
  box(root,0,.09,0,length,.18,.215,0x666a78,false);
  for(let x=-length/2+.10;x<length/2;x+=.17){
   const tile=cylinder(root,x,h+.097,0,.035,.035,.35,0x2d354a,6);
   tile.rotation.x=Math.PI/2;tile.castShadow=false;
  }
 }else if(isApartment&&def.door){
  const {at,width,leaf}=def.door,low=at-width/2,high=at+width/2;
  for(const [a,b] of [[-length/2,low],[high,length/2]]){
   panel((a+b)/2,h/2,b-a,h);
   box(root,(a+b)/2,.34,.094,b-a,.66,.017,0x747265,false);
   box(root,(a+b)/2,.687,.106,b-a,.024,.022,0xa18970,false);
  }
  for(const x of [low-.04,high+.04])box(root,x,.81,.01,.092,1.62,.245,oak);
  box(root,at,1.62,.01,width+.16,.10,.245,honey);
  box(root,at,.011,0,width,.022,.22,0xa78056);
  if(leaf){
   const pivot=group(root,low+.021,.0,.028);
   pivot.userData={window:true};targets.push(pivot);hinges.push([pivot,1]);
   const door=group(pivot,width/2,.805,0);
   box(door,0,0,0,width-.10,1.54,.042,glass,false);
   for(const side of [-1,1]){
    box(door,side*(width/2-.037),0,0,.058,1.57,.087,honey);
    box(door,0,side*.763,0,width,.056,.084,honey);
   }
   box(door,0,-.21,0,width,.052,.087,honey);
   box(door,width*.34,-.09,.073,.047,.091,.082,brass);
  }
 }else if(isApartment&&['bed-out','living-back','kitchen-back'].includes(id)){
  const at=id==='bed-out'?.27:id==='living-back'?-.64:-.72,width=id==='living-back'?1.64:1.32;
  panel(0,.49,length,.98);panel(0,2.215,length,.47);
  for(const [a,b] of [[-length/2,at-width/2],[at+width/2,length/2]])panel((a+b)/2,1.48,b-a,1.0);
  const pane=new T.MeshStandardMaterial({color:0x4e87bd,emissive:0x326fba,emissiveIntensity:.59,transparent:true,opacity:.76,roughness:.18,side:T.DoubleSide});
  box(root,at,1.48,0,width,.99,.026,pane,false);
  for(const side of [-1,1]){
   box(root,at+side*width/2,1.48,.02,.070,1.10,.125,oak);
   box(root,at,1.48+side*.51,.026,width,.062,.12,honey);
  }
  box(root,at,1.48,.047,.061,.99,.072,oak);
  box(root,at,1.36,.048,width,.044,.054,oak);
  box(root,at,.972,.070,width+.23,.056,.23,honey);
  for(let i=0;i<13;i++){
   const x=at+(random()-.5)*(width-.08),y=1.02+random()*.90;
   const tint=new T.MeshBasicMaterial({color:0xaacdec,transparent:true,opacity:0,depthWrite:false});
   const mark=box(root,x,y,.022,.009,.05,.003,tint,false);paneRain.push({mark,y,phase:random()});
  }
  if(id!=='kitchen-back'){
   for(const side of [-1,1])for(let n=0;n<4;n++){
    const x=at+side*(width*.48+n*.062);
    box(root,x,1.46,.16+(n%2)*.031,.073,1.29,.056,cloth(n%2?0xa88e76:0xbda084));
   }
   box(root,at,2.08,.17,width+.49,.047,.065,oak);
  }
 }else if(id==='bed-out'){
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
   for(let i=0;i<8;i++){
    const x=(random()-.5)*.75,y=(random()-.5)*.83;
    const tint=new T.MeshBasicMaterial({color:0xb6dfec,transparent:true,opacity:0,depthWrite:false});
    const mark=box(leaf,x,y,-.028,.011,.025+i%3*.010,.005,tint,false);
    paneRain.push({mark,y,phase:random()});
   }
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
 const surfaces=root.children.filter(child=>child.isMesh);
 for(const surface of surfaces)surface.material=surface.material.clone();
 walls.set(id,{root,panels,surfaces,fade:1,color});
}
export function changeWall(id,kind){
 const entry=walls.get(id);
 for(const {o,w,h} of entry.panels){
  if(o.material.userData.wallOverride)o.material.map?.dispose();
  o.material.dispose();
  if(!kind){o.material=material(entry.color).clone();continue;}
  if(kind==='glass'){o.material=glass.clone();o.material.userData.opacity=glass.opacity;continue;}
  const tex=wallTexture(kind).clone();tex.repeat.set(w/1.1,h/.75);
  o.material=new T.MeshStandardMaterial({map:tex,roughness:.82});
  o.material.userData.wallOverride=true;o.material.userData.opacity=1;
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
 box(world,x,.013,z,w,.031,d,cloth(color),false).receiveShadow=true;
 for(const side of [-1,1]){
  box(world,x+side*(w/2-.08),.031,z,.025,.005,d-.06,0xaaa389,false);
  box(world,x,.031,z+side*(d/2-.065),w-.16,.005,.023,0xaaa389,false);
 }
 for(let i=1;i<13;i++)box(world,x,.030,z-d/2+i*d/14,w-.22,.004,.011,color===teal?0x698c79:0xb18f78,false);
 for(let i=0;i<17;i++)for(const side of [-1,1]){
  box(world,x-w*.42+(i+.5)*w*.84/17,.019,z+side*(d/2+.035),.017,.011,.071+(i%3)*.008,0xb8a893,false);
 }
}
function furniture(){
 rug(-2.64,-1.99,2.93,2.35,0x8a6f63);
 rug(1.26,2.35,2.09,2.41,teal);
 for(const t of layout.tables){
  const g=group(world,t.x,t.ground,t.z);g.userData={surface:'table',...t};targets.push(g);
  const height=t.y-t.ground;
  box(g,0,height-.055,0,t.w,.11,t.d,t.room==='kitchen'?0xc6ae94:honey);
  if(t.z<-3){
   box(g,0,.29,0,t.w-.04,.58,t.d-.065,oak);
   for(let i=0;i<Math.floor(t.w/.48);i++){
    const n=Math.floor(t.w/.48);
    const x=(i-(n-1)/2)*t.w/n;
    box(g,x,.32,t.d/2-.022,t.w/n-.042,.41,.045,0x9f6645);
    box(g,x,.42,t.d/2+.017,.13,.025,.026,brass);
   }
  }else for(const x of [-1,1])for(const z of [-1,1])box(g,x*(t.w/2-.08),height/2,z*(t.d/2-.08),.064,height,.064,oak);
 }
 const sofa=group(world,-2.77,0,-1.47);sofa.userData={rest:'sofa'};targets.push(sofa);
 box(sofa,0,.22,0,2.32,.39,.84,cloth(0x9f7763));
 for(const x of [-.92,.92])for(const z of [-.27,.27])box(sofa,x,.088,z,.102,.173,.101,oak);
 box(sofa,0,.61,.36,2.36,.57,.23,cloth(0xccab8d)).rotation.x=.09;
 for(const x of [-.71,0,.71])box(sofa,x,.47,-.045,.68,.16,.64,cloth(0xd6b79b));
 for(const x of [-1.12,1.12])box(sofa,x,.53,-.02,.19,.40,.9,cloth(0xbc947e));
 for(const x of [-.71,0,.71]){
  box(sofa,x,.54,-.365,.63,.018,.026,0x947364,false);
  box(sofa,x,.84,.481,.65,.015,.017,0xb88e73,false);
 }
 const throwBlanket=box(sofa,-.98,.838,.037,.34,.033,.52,cloth(0x758b7f));
 throwBlanket.rotation.z=-.085;
 box(sofa,-1.137,.64,.035,.027,.41,.477,cloth(0x819a89));
 for(const x of [-.69,.45]){const c=gem(sofa,x,.67,.25,.25,x<0?0xbd895c:0x8e9a83,1);c.scale.set(1,.88,.45);c.rotation.z=x*.6;}
 const curtains=group(world,-4.935,0,-2.86);
 box(curtains,.041,2.14,0,.103,.064,1.66,brass);
 for(const side of [-1,1]){
  for(let j=0;j<5;j++){
   const tone=j%2?0xb3a298:0xd2bdb1;
   const fold=box(curtains,.077+(j%2)*.023,1.27,side*(.49+j*.105),.052,1.68,.114,cloth(tone));
   fold.rotation.x=(j-2)*.012;
  }
  box(curtains,.105,1.13,side*.69,.075,.057,.50,brass);
 }
 const book=box(world,-2.97,.482,-2.68,.32,.045,.21,0x496879);book.rotation.y=.22;
 box(world,-2.97,.508,-2.68,.29,.009,.19,0xd7c3a2).rotation.y=.22;
 cylinder(world,-2.46,.491,-2.58,.075,.074,.075,0x9c9b82,9);
 const handle=mesh(world,new T.TorusGeometry(.043,.009,5,12),0xaab0a2,-2.371,.504,-2.58);handle.rotation.y=.15;
 const lamp=group(world,-4.27,0,-3.79);lightTarget(lamp,'living-floor','living');
 for(let i=0;i<3;i++){const a=i*2.1;beam(lamp,[Math.sin(a)*.29,0,Math.cos(a)*.29],[0,1.44,0],.035,oak);}
 cylinder(lamp,0,1.52,0,.21,.34,.39,fixture(0xffae64,.56,'living','living-floor'),10);
 glow(lamp,0,1.23,.12,0xffa34f,11.2,3.15,.25,'living','living-floor');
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
 box(shelves,0,2.12,0,.78,.06,.38,oak);
 const bed=group(world,bedroomBed.x,0,bedroomBed.z);bed.userData={rest:'bed'};targets.push(bed);bed.rotation.y=bedroomBed.angle;
 box(bed,0,.18,0,1.53,.29,2.29,oak);box(bed,0,.38,0,1.51,.23,2.2,cloth(linen));
 box(bed,0,.48,-1.13,1.58,.89,.12,honey);
 box(bed,0,.55,.27,1.56,.18,1.43,cloth(0x6c897a));
 for(const [i,x] of [-.78,.78].entries()){
  const hanging=box(bed,x,.46,.28,.075,.24,1.34,cloth(i===0?0x799585:0x718878));
  hanging.rotation.z=i===0?.12:-.082;
 }
 for(let i=0;i<5;i++)box(bed,-.52+i*.26,.651,.29,.012,.006,1.28,0x8ba290,false);
 for(const [width,x] of [[.34,-.52],[.37,-.12],[.50,.38]])box(bed,x,.643,.31,width,.008,1.29,cloth(0x81998a));
 for(let i=0;i<4;i++)box(bed,0,.653,.48+i*.10,1.50,.008,.016,0x9aab99);
 box(bed,0,.40,.93,1.58,.37,.11,0x65796d);
 box(bed,0,.652,-.32,1.57,.038,.22,0xadb09a);
 const pillow=gem(bed,0,.58,-.76,.46,0xd9c8ac,1);
 pillow.scale.set(1.25,.25,.65);
 const dresser=group(world,3.365,0,.49);
 box(dresser,0,.305,0,1.04,.56,.49,0x815036);
 box(dresser,0,.622,0,1.12,.061,.56,0xb98250);
 for(const x of [-.435,.435])for(const z of [-.177,.177])box(dresser,x,.043,z,.061,.12,.062,oak);
 for(const y of [.18,.34,.493]){
  box(dresser,0,y,.25,.96,.141,.039,0x9f6645);
  for(const x of [-.20,.20])box(dresser,x,y,.283,.100,.018,.031,brass);
 }
 plant(dresser,.29,.653,.055,.62);
 const journal=box(dresser,-.28,.681,.07,.24,.036,.18,0x5b695e);journal.rotation.y=.23;
 const night=group(world,3.67,.51,3.64);lightTarget(night,'bedside','bed');
 cylinder(night,0,.055,0,.13,.15,.07,oak);
 cylinder(night,0,.16,0,.13,.19,.18,fixture(0xffb974,1.25,'bed','bedside'),8);
 glow(night,-.13,.22,-.09,0xffa754,5.5,2.59,.25,'bed','bedside');
 const frame=group(world,1.42,1.31,.12);
 box(frame,0,0,0,.85,.61,.07,oak);box(frame,0,0,.043,.76,.52,.018,0xc3bb9b);
 const peak=gem(frame,-.03,-.04,.06,.32,0x697f75);peak.scale.set(1,.53,.055);
 // Tile joints and counter accessories put the stove and sink in context.
 for(let row=0;row<3;row++)for(let col=0;col<12;col++){
  const tone=[0xad8571,0xa87f6b,0xba8f78,0xa9816c][(row*5+col)%4];
  box(world,.32+col*.282,1.10+row*.18,-4.492+row*.002,.274,.172,.049,tone,false).receiveShadow=true;
 }
 const cupboard=group(world,2.91,0,-4.42);
 box(cupboard,0,1.94,0,1.20,.59,.31,0x886448);
 for(const x of [-.301,.301]){
  box(cupboard,x,1.94,.167,.57,.52,.05,0x7a5942);
  box(cupboard,x+.164,1.805,.201,.045,.136,.030,brass);
 }
 lightTarget(box(cupboard,0,1.647,.042,1.09,.035,.180,fixture(0xffb37d,.41,'kitchen','kitchen-counter'),false),'kitchen-counter','kitchen');
 const utensilPot=group(world,2.12,1.02,-4.31);
 cylinder(utensilPot,0,.11,0,.113,.085,.22,0x946b53,10);
 beam(utensilPot,[-.045,.06,.019],[-.084,.343,.014],.016,oak);
 beam(utensilPot,[.02,.06,-.012],[.067,.314,.040],.014,brass);
 beam(utensilPot,[.004,.08,-.035],[.015,.372,-.075],.012,oak);
 box(world,.43,1.04,-3.87,.32,.052,.40,0xb98250).rotation.y=.12;
 box(world,.428,1.075,-3.87,.198,.024,.129,0x668368).rotation.y=.12;
 const fridge=group(world,4.04,0,-3.38);
 box(fridge,0,1.0,0,.77,1.98,.78,material(0x82919d,.29,.43));
 for(const [y,h] of [[.62,1.15],[1.62,.67]]){
  box(fridge,0,y,.404,.74,h,.102,material(0xa2a8ab,.33,.39));
  box(fridge,-.25,y+.16,.478,.046,.27,.051,ink);
 }
 box(world,1.38,1.012,-4.04,.84,.04,.67,ink);
 box(world,1.42,2.28,-4.37,.54,.59,.25,0x77818c);
 cylinder(world,1.42,1.98,-4.17,.35,.59,.22,material(0x85848b,.28,.58),4).rotation.y=Math.PI/4;
 lightTarget(box(world,1.47,1.89,-4.16,.69,.036,.43,fixture(0xffb571,.95,'kitchen','kitchen-stove')),'kitchen-stove','kitchen');
 glow(world,1.5,1.49,-3.98,0xffa86a,11.8,2.95,.28,'kitchen','kitchen-stove');
 glow(world,2.83,1.39,-4.03,0xffb67e,5.1,2.27,.28,'kitchen','kitchen-counter');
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
if(isCottage){
furniture();
glow(world,-2.82,1.37,-1.88,0xffaa68,2.95,2.57,.085,'living','living-floor');
glow(world,1.97,1.46,2.50,0xffb579,3.8,2.81,.095,'bed','bedside');
glow(world,2.51,1.68,-1.44,0xffb477,2.63,2.38,.08,'kitchen','kitchen-stove');
for(const [x,z,w,d] of [[-5.12,2.05,.37,4.48],[-3.25,4.10,3.85,.38],[2.03,4.24,5.19,.29],[4.60,2.18,.22,4.37]]){
 box(world,x,-.37,z,w,.16,d,0x41564a,false).receiveShadow=true;
 for(let i=0;i<Math.round((w+d)*6);i++){
  const blade=gem(world,x+(random()-.5)*w,-.254,z+(random()-.5)*d,.052,random()>.5?0x526b49:0x344e4b);
  blade.scale.set(.67,.8+random()*1.15,.59);blade.rotation.z=(random()-.5)*.8;blade.castShadow=false;
 }
}
}
function lantern(x,y,z,zone='yard',key){
 const root=group(world,x,y,z),id=key?'garden-light-'+key:'lantern-'+x+'/'+z;lightTarget(root,id,zone);
 box(root,0,0,0,.15,.31,.13,ink);
 box(root,0,0,.073,.086,.21,.028,fixture(0xffb16a,1.55,zone,id));
 if(key){
  for(const side of [-1,1])box(root,side*.077,0,0,.018,.21,.072,fixture(0xffbd78,1.18,zone,id),false);
  box(root,0,.175,0,.20,.05,.18,0x262331);
 }
 glow(root,0,-.10,.19,0xffa750,key?5.1:3.3,key?3.10:2.28,.06,zone,id);
}

const crowns=[];
if(isCottage){
lantern(-4.46,1.13,.152);
lantern(.16,1.39,.14,'bed');
box(world,-4.995,.26,2.16,.17,.58,4.04,0x496074);
box(world,-3.89,.12,4.04,2.11,.25,.14,0x50657a);
for(const x of [-4.89,-4.3,-3.30]){
 box(world,x,.38,4.012,.14,.76,.18,0x455766);
 if(x!==-4.3)lantern(x,.51,4.092);
}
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
}
function lawnTexture(){
 const c=document.createElement('canvas');c.width=c.height=128;
 const ctx=c.getContext('2d');
 ctx.fillStyle='#c9c4ac';ctx.fillRect(0,0,128,128);
 let seed=652;
 for(let i=0;i<840;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;const x=seed%128;
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;const z=(seed>>>7)%128;
  ctx.fillStyle=['#f4ebbf54','#6d765441','#4a59402a','#bfc7a68f'][i%4];
  ctx.fillRect(x,z,1+i%2,1+(i%3===0?2:0));
 }
 const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
 return texture;
}
const lawnMap=lawnTexture();
const steppingStone=material(0x647578,.06,.87);
function paver(parent,x,y,z,w,d,i){
 const step=box(parent,x,y,z,w,.045,d,i%3===0?0x788583:steppingStone,false);
 step.rotation.y=(i%3-1)*.041;step.receiveShadow=true;
}
function gardenPlant(parent,x,y,z,size,flower=false){
 const colors=[0x435a40,0x56734e,0x677d51,0x3c6558];
 for(let i=0;i<5;i++){
  const a=i*2.399;
  const leaf=gem(parent,x+Math.sin(a)*size*.45,y+size*.23,z+Math.cos(a)*size*.45,size*.55,colors[i%4],1);
  leaf.scale.set(.63,.72+(i%3)*.22,.70);
  if(flower&&i%2===0)gem(parent,leaf.position.x,y+size*.63,leaf.position.z,size*.16,i%3===0?0xb38b81:0xa7a379);
 }
}
function gardenBed(parent,x,z,wide,deep,floralColor){
 const bed=group(parent,x,0,z);
 const shell=cylinder(bed,0,.077,0,1,.96,.15,0x80918a,13);
 shell.scale.set(wide*.5,1,deep*.5);
 const soil=cylinder(bed,0,.162,0,1,1,.035,0x53473a,13);
 soil.scale.set(wide*.445,1,deep*.448);
 for(let i=0;i<5;i++){
  const px=(i-2)*wide*.145,pz=Math.sin(i*1.7)*deep*.21,size=.16+(i%3)*.032;
  gardenPlant(bed,px,.17,pz,size);
  for(let j=0;j<3;j++){
   const v=(j-1)*.043,tall=.34+(i%3)*.055+j*.031;
   beam(bed,[px,.19,pz],[px+v,tall,pz-v],.012,0x657954);
   const petals=gem(bed,px+v,tall,pz-v,.046,floralColor+(j%2)*0x090606,1);
   petals.scale.set(1.1,.66,.91);
   gem(bed,px+v,tall+.025,pz-v,.018,0xd5ae65);
  }
 }
}
function terracotta(parent,x,z,scale){
 const planter=group(parent,x,.008,z);planter.scale.setScalar(scale);
 cylinder(planter,0,.15,0,.185,.12,.279,0xa76546,9);
 cylinder(planter,0,.288,0,.195,.183,.048,0xc18a60,9);
 cylinder(planter,0,.306,0,.164,.164,.012,0x554638,9);
 gardenPlant(planter,0,.29,0,.25,true);
}
function trellis(parent,x,z){
 const g=group(parent,x,.008,z);
 for(const q of [-.62,.62]){
  box(g,0,.50,q,.069,1,.070,0x71604c);
  box(g,0,1.01,q,.101,.066,.099,0x98785b);
 }
 for(const y of [.27,.56,.86,.95])box(g,0,y,0,.040,.040,1.22,0x987654);
 for(let i=0;i<7;i++){
  const z=-.56+i*.183;
  box(g,0,.59,z,.030,.776,.035,0x99795a).rotation.x=(i%2?.18:-.17);
  for(let j=0;j<4;j++){
   if((i+j)%4===0)continue;
   const y=.21+j*.21;
   const leaf=gem(g,.027,y,z+Math.cos(i+j)*.087,.103,[0x64875b,0x426d55,0x82945b][(i+j)%3],1);
   leaf.scale.set(.41,.72,1.2);leaf.rotation.x=i*1.31+j*.38;
   if((i+2*j)%5===0)gem(g,.081,y+.035,z,.047,0xcfa084,1);
  }
 }
}
function loungeDeck(parent){
 const g=group(parent,.02,.022,.55);
 box(g,0,.014,0,1.41,.068,1.43,0x5f5146,false).receiveShadow=true;
 for(let i=0;i<9;i++){
  const slat=box(g,(i-4)*.146,.055,0,.139,.019,1.43,i%3===0?0x9a8067:0x7c6957,false);
  slat.receiveShadow=true;
 }
 for(const z of [-.62,.62]){
  box(g,-.59,.267,z,.080,.44,.09,0x74664f);
  box(g,-.59,.49,z,.111,.051,.113,0x927e60);
 }
 box(g,-.59,.38,0,.066,.079,1.27,0x917c60);
 box(g,-.59,.23,0,.055,.052,1.22,0x705f4d);
}
function lowTree(x,y,z,size,palette){
 const g=group(world,x,y,z);g.scale.setScalar(size);
 beam(g,[0,0,0],[.03,1.53,.08],.105,0x604638);
 for(let i=0;i<6;i++){
  const a=i*2.41,r=i===0?.08:.48;
  const crown=[Math.sin(a)*r,1.19+random()*.94,Math.cos(a)*r];
  beam(g,[0,.67+i*.075,0],crown,.036,0x654b3a);
  const o=gem(g,...crown,.43+random()*.27,palette[i%palette.length],1);
  o.scale.y=1.03;
 }
}
function lowLamp(x,y,z){
 cylinder(world,x,y+.19,z,.026,.034,.37,ink,8);
 lantern(x,y+.51,z);
 cylinder(world,x,y+.68,z,.12,.095,.04,ink,8);
}
for(const land of layout.outdoorAreas){
 if(isGarden&&gardenCrossings.includes(land))continue;
 const {id,name,room,x,z,w,d,y}=land;
 const root=group(world,x,y,z);root.userData={surface:'floor',room,area:id,baseY:y,placeName:name};targets.push(root);
 const edgeColor={path:0x415748,garden:0x384f43,grove:0x344c43}[id]??0x3d5748;
 const floorColor=isGarden?0x75767a:{path:0x4d6252,garden:0x526550,grove:0x3b554b,court:0x77736b,entry:0x706f67,sidepark:0x53684f}[id]??(id==='verge'?0x54704e:0x43604c);
 if(!isGarden)box(root,0,-.07,0,w,.13,d,edgeColor,false).receiveShadow=true;
 const rows=Math.ceil(d/.47),cols=Math.ceil(w/.55);
 if(isGarden&&id==='east'){
  // A curved run of pavers marks the route; the shared floor remains its pick surface.
  const tileBase=box(root,0,-.014,0,w,.012,d,new T.MeshBasicMaterial({visible:false}),false);
  tileBase.castShadow=false;
  for(let i=0;i<19;i++){
   const z=-d/2+(i+.5)*d/19;
   const curve=.36*Math.sin(z*1.14);
   for(const side of [-1,1]){
    if(!walkable(x+curve+side*.245,z+land.z))continue;
    const paver=box(root,curve+side*.245,-.005,z,.474,.018,d/19-.019,
     material([0x767a80,0x85838a,0x777985][(i+(side>0?1:0))%3]),false);
    paver.rotation.y=Math.atan(.41*Math.cos(z*1.14));paver.receiveShadow=true;
   }
  }
  continue;
 }
 if(isGarden){
  const tiles=[];
  const palette=id==='entry'?[0x8a8281,0x918984,0x857e80,0x978d86]:[0x74757c,0x777981,0x6e717a,0x7c7c82];
  for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
   random(); // Keep the seeded planting layout stable.
   const tx=(j+.5)/cols*w-w*.5,tz=(i+.5)/rows*d-d*.5;
   if(!inPond(x+tx,z+tz))tiles.push([tx,tz,palette[(i*5+j*7)%4]]);
  }
  if(tiles.length){
   const batch=new T.InstancedMesh(new T.BoxGeometry(w/cols-.017,.015,d/rows-.017),material(0xffffff,0,.75),tiles.length);
   const matrix=new T.Matrix4(),color=new T.Color();
   tiles.forEach(([tx,tz,tint],index)=>{
    batch.setMatrixAt(index,matrix.makeTranslation(tx,-.008,tz));
    batch.setColorAt(index,color.setHex(tint));
   });
   batch.receiveShadow=true;root.add(batch);
  }
  continue;
 }
 for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
  const c=new T.Color(floorColor).multiplyScalar(.83+random()*.27);
  const tile=new T.MeshStandardMaterial({color:c,map:land.surface==='stone'?null:lawnMap,roughness:.94});
  outsideTiles.push([tile,c]);
  box(root,(j+.5)/cols*w-w*.5,-.008,(i+.5)/rows*d-d*.5,w/cols-.017,.015,d/rows-.017,tile,false).receiveShadow=true;
 }
 if(!isCottage)continue;
 if(id==='path'){
  for(let i=0;i<5;i++){
   const px=.51-i*.12,pz=-1.15+i*.52;
   paver(root,px,.021,pz,.97,.43,i);
   for(let side of [-1,1])for(let j=0;j<3;j++){
    const edge=gem(root,px+side*(.57+random()*.05),.010,pz+(j-1)*.156,.059+random()*.015,0x7b7c6b);
    edge.scale.y=.39;
   }
  }
  gardenBed(root,-1.38,-.70,1.10,.58,0xb88474);
  terracotta(root,.98,.84,.74);
  for(const [px,pz,sz] of [[-1.73,-.82,.37],[-1.63,1.07,.42],[1.61,.78,.34],[1.69,-.57,.38]])gardenPlant(root,px,.01,pz,sz,true);
  lowLamp(x+.82,y,z+.8);
  box(world,-2.02,-.29,4.17,.86,.16,.25,0x626d69).receiveShadow=true;
  box(world,-2.02,-.15,4.01,.86,.12,.22,0x667773).receiveShadow=true;
 }else if(id==='garden'){
  for(let i=0;i<8;i++)paver(root,-.40+Math.sin(i*.7)*.23,.017,-2.36+i*.60,.59,.46,i);
  gardenBed(root,.45,-1.60,.71,1.15,0xc78785);
  gardenBed(root,.53,.71,.74,1.12,0xcca273);
  trellis(root,.76,-.34);
  terracotta(root,-.54,1.04,.71);
  terracotta(root,.44,2.36,.93);
  const bath=group(root,.23,.012,-.20);
  cylinder(bath,0,.11,0,.079,.139,.22,0x888c80,10);
  const bowl=cylinder(bath,0,.265,0,.23,.135,.11,0xa0a799,12);
  bowl.scale.z=.83;
  const water=cylinder(bath,0,.325,0,.191,.191,.009,material(0x7195a0,.29,.21),13);
  water.scale.z=.83;
  lowLamp(x+.52,y,z+1.85);
 }else if(id==='grove'){
  for(let i=0;i<5;i++)paver(root,.12+Math.sin(i*.73)*.16,.018,-1.56+i*.69,.67,.5,i);
  for(let i=0;i<6;i++)gardenPlant(root,-.75,.012,-1.78+i*.66,.37+(i%3)*.07,false);
  loungeDeck(root);
  terracotta(root,-.47,1.49,.90);
  const stump=group(root,.33,.012,.89);
  cylinder(stump,0,.146,0,.157,.193,.29,0x6d5746,9);
  cylinder(stump,0,.3,0,.181,.195,.033,honey,10);
  lowLamp(x+.22,y,z+1.74);
 }else{
  for(const side of [-1,1]){
   gardenPlant(root,side*(w/2-.17),.004,-d/2+.19,.28,true);
   paver(root,side*(w/2-.30),.008,d*.27,.36,.34,side+1);
  }
 }
}
if(isCottage){
const entryChair=group(world,restingSpots.chair.x,-.39,restingSpots.chair.z);
entryChair.rotation.y=restingSpots.chair.angle;
entryChair.userData={rest:'chair'};targets.push(entryChair);
for(const x of [-.205,.205])for(const z of [-.17,.18])box(entryChair,x,.20,z,.048,.40,.054,oak);
for(let i=0;i<5;i++)box(entryChair,0,.407,-.19+i*.091,.508,.052,.085,honey);
for(const x of [-.218,.218])box(entryChair,x,.657,-.184,.054,.55,.063,oak).rotation.x=.10;
for(const y of [.66,.785])box(entryChair,0,y,-.213,.498,.075,.058,honey);
lowTree(-6.76,-.45,.18,.76,[0x305b53,0x496d56,0x446456]);
lowTree(-5.87,-.47,-2.70,.95,[0x33584d,0x557453]);
lowTree(5.73,-.46,-3.39,.77,[0x375a52,0x506957,0x6c7952]);
lowTree(6.49,-.46,.08,.72,[0x3e6151,0x586f50,0x4c6756]);
for(let i=0;i<17;i++){
 const x=-5.88+i*.74,z=-5.48+Math.sin(i*.39)*.26;
 gardenPlant(world,x,-.45,z,.47+(i%4)*.05);
}
for(const [x,z,size] of [[-6.5,5.30,.49],[-5.07,5.31,.48],[-.61,6.61,.44],[4.09,5.14,.55],[6.91,3.1,.49],[6.69,4.89,.61]]){
 gardenPlant(world,x,-.455,z,size,true);
}
}
if(isApartment){
 furnishApartment({layout,world,group,box,cylinder,gem,beam,plant,rug,cloth,fixture,glow,lightTarget,targets,lantern,lowTree,gardenPlant,random});
 const stairs=layout.stairs;
 const slope=box(world,(stairs.left+stairs.right)/2,stairs.bottom/2,stairs.z,stairs.right-stairs.left,.02,stairs.width,new T.MeshBasicMaterial({visible:false}),false);
 slope.rotation.z=Math.atan2(-stairs.bottom,stairs.right-stairs.left);slope.userData={room:'yard'};targets.push(slope);
}
const updateHousePond=isPondHouse?furnishHousePond({T,world,group,cylinder,gem,mesh,box,lantern}):null;
const updateGarden=isGarden?furnishGarden({
 T,layout,world,group,box,cylinder,beam,gem,mesh,material,targets,lantern,lowTree,gardenPlant,fixture,glow,lightTarget,random,
}):null;
// The street and neighboring roofs establish context without obstructing the cutaway.
const streetColor=new T.Color(0x344153);
const asphalt=new T.MeshStandardMaterial({color:streetColor,roughness:.94});
const kerb=material(0x66727b,0,.88),streetReflections=[];
const streetGlowMap=puddleTexture();
const streetY=openGround.y,streetLength=layout.street?.length??24;
if(!isGarden){
const road=box(world,0,streetY+.007,8.65,streetLength,.022,2.9,asphalt,false);
road.receiveShadow=true;streetTargets.push(road);
for(const edge of [7.19,10.11]){
 box(world,0,streetY+.026,edge,streetLength,.052,.109,kerb,false).receiveShadow=true;
 const tileLimit=Math.floor(streetLength/1.56);
 for(let i=-tileLimit;i<=tileLimit;i++){
  const shade=i%3===0?0x6c7a7c:0x5a686f;
  const tile=box(world,i*.78,streetY+.017,edge+(edge<8?-.34:.34),.757,.039,.64,shade,false);
  tile.receiveShadow=true;streetTargets.push(tile);
 }
}
const dashLimit=Math.floor(streetLength/2.12);
for(let i=-dashLimit;i<=dashLimit;i++)box(world,i*1.06,streetY+.02,8.68,.51,.004,.025,0x8d9382,false);
for(const x of [-6.1,3.4,8.8]){
 const lamp=group(world,x,streetY,6.99),id='street-light-'+x;lightTarget(lamp,id,'yard');
 const post=cylinder(lamp,0,.86,0,.03,.047,1.72,0x43525c,8);post.castShadow=false;
 box(lamp,0,1.73,.14,.085,.084,.34,0x556871,false);
 box(lamp,0,1.68,.275,.060,.023,.091,fixture(0xffc78a,.78,'yard',id),false);
 // A small pool of baked light keeps the distant fixtures inexpensive.
 const lightMat=new T.MeshBasicMaterial({color:0xffb174,map:streetGlowMap,transparent:true,opacity:.17,depthWrite:false});
 const lightDisc=mesh(world,new T.CircleGeometry(.54,24),lightMat,x,streetY+.030,7.27,false);
 lightDisc.rotation.x=-Math.PI/2;lightDisc.scale.set(1.6,.74,1);
 fixtureMaterials.push({lighting:lightMat,intensity:.31,zone:'yard',id,property:'opacity'});
 const reflector=new T.MeshBasicMaterial({color:0xffbc7f,map:streetGlowMap,transparent:true,opacity:0,depthWrite:false});
 const trail=mesh(world,new T.PlaneGeometry(.61,1.76),reflector,x-.095,streetY+.024,8.13,false);
 trail.rotation.x=-Math.PI/2;trail.rotation.z=.16;streetReflections.push({material:reflector,lamp:id});
}
for(const [x,z] of [[-8.0,6.7],[-6.7,6.65],[.6,6.77],[2.4,6.66],[5.22,6.68],[7.2,6.75]]){
 gardenPlant(world,x,streetY,z,.31,true);
}
for(const [x,z,w,d] of [[-8.5,8.2,.82,.30],[-4.8,9.45,1.18,.34],[-1.14,8.35,1.2,.29],[1.5,7.91,.94,.25],[5.44,9.1,.92,.41],[8.6,8.96,.67,.25]]){
 const material=new T.MeshBasicMaterial({color:0x7898b4,map:streetGlowMap,transparent:true,opacity:0,depthWrite:false});
 const puddle=mesh(world,new T.PlaneGeometry(w,d),material,x,streetY+.025,z,false);
 puddle.rotation.x=-Math.PI/2;puddle.rotation.z=.14;
 streetReflections.push({material,lamp:false});
}
}
function distantHouse(x,z,w,d,h,roofColor,wallColor){
 const base=group(world,x,layout.outdoorGround.y+.034,z);
 const half=w/2,rise=.72;
 box(base,0,h*.5,0,w,h,d,wallColor,false);
 const geometry=new T.BufferGeometry();
 const vertices=[
  -half-.14,h,-d/2-.14, half+.14,h,-d/2-.14, 0,h+rise,-d/2-.14,
  -half-.14,h,d/2+.14, half+.14,h,d/2+.14, 0,h+rise,d/2+.14,
 ];
 geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 geometry.setIndex([0,2,1,3,4,5,0,3,5,0,5,2,2,5,4,2,4,1]);
 geometry.computeVertexNormals();
 const roof=new T.MeshStandardMaterial({color:roofColor,roughness:.88,flatShading:true,side:T.DoubleSide});
 mesh(base,geometry,roof,0,0,0,false);
 box(base,w*.24,h+.34,-d*.18,.24,.70,.28,0x50545d,false);
 box(base,w*.24,h+.699,-d*.18,.29,.056,.32,0x665b56,false);
 box(base,0,h-.055,d*.5+.087,w+.23,.125,.12,0x606676,false);
 box(base,0,.071,d*.5+.041,w-.09,.128,.105,0x636d70,false);
 for(const x of [-w*.45,w*.45])box(base,x,h*.49,d/2+.032,.061,h*.91,.059,0x6a6765,false);
 box(base,-w*.21,.42,d/2+.016,.34,.84,.039,0x424d58,false);
 for(const [dx,y] of [[w*.24,.66],[-w*.26,h*.72],[w*.25,h*.72]]){
  box(base,dx,y,d/2+.023,.42,.36,.044,0x354955,false);
  box(base,dx,y,d/2+.050,.30,.245,.011,luminous(0xad8054,.30),false);
  box(base,dx,y,d/2+.061,.019,.245,.012,0x7e7468,false);
  box(base,dx,y+.014,d/2+.063,.30,.019,.011,0x80776c,false);
  box(base,dx,y-.166,d/2+.067,.43,.042,.11,0x82786b,false);
 }
}
if(isApartment){
 distantHouse(-11.67,-5.2,2.95,2.55,2.22,0x45566c,0x737a83);
 distantHouse(-5.87,-7.4,3.1,2.6,1.87,0x455267,0x72787a);
 distantHouse(3.88,-7.8,3.14,2.45,2.38,0x515467,0x7d7776);
 distantHouse(10.17,-4.99,3.22,2.27,2.33,0x49596b,0x7b7c7e);
}else if(isCottage){
 distantHouse(-6.63,-7.85,2.45,1.95,1.95,0x3e4c62,0x6f737a);
distantHouse(-2.08,-9.22,2.60,1.81,1.71,0x5c4d5a,0x777476);
distantHouse(3.78,-8.48,2.80,2.15,1.90,0x424f62,0x727c78);
distantHouse(7.41,-5.81,2.55,2.01,1.67,0x655967,0x807c79);
}
for(let i=0;i<(isGarden?0:29);i++){
 const x=-12+i*.86,z=-11.4+Math.sin(i*.91)*1.5,h=1.2+random()*1.7;
 const dark=[0x2c4649,0x344e50,0x405653][i%3];
 cylinder(world,x,openGround.y+h*.48,z,.045,.073,h*.95,0x465048,6).castShadow=false;
 const crown=cylinder(world,x,openGround.y+h*.86,z,0,.39+random()*.34,h, dark,6);
 crown.castShadow=false;
 cylinder(world,x,openGround.y+h*1.02,z,0,.32+random()*.24,h*.76,dark,6).castShadow=false;
}
function scatterGrass(){
 const positions=[];
 const rand=()=>((grassSeed=(Math.imul(1664525,grassSeed)+1013904223)>>>0)/4294967296);
 let grassSeed=2183;
 for(let i=0;i<510;i++){
  const x=-11.2+rand()*22.4,z=-12.4+rand()*25;
  if(z>6.49&&z<10.74||!isOpenSpace(x,z,.12))continue;
  positions.push({x,z,scale:.11+rand()*.24,angle:rand()*Math.PI*2});
 }
 const geo=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([
  -.20,0,0, -.18,.78,.06, -.035,0,0,
  -.05,0,.03,.09,1.04,-.11,.088,0,.03,
  .087,0,.10,.31,.66,.23,.20,0,.10,
 ],3));
 geo.computeVertexNormals();
 const material=new T.MeshStandardMaterial({color:0xffffff,roughness:1,side:T.DoubleSide});
 const batch=new T.InstancedMesh(geo,material,positions.length);
 const o=new T.Object3D(),colors=[0x476e4c,0x6e9656,0x849b5b,0x3f6754,0x5b834e];
 positions.forEach(({x,z,scale,angle},i)=>{
  o.position.set(x,openGround.y+.006,z);o.scale.setScalar(scale);o.rotation.y=angle;
  o.updateMatrix();batch.setMatrixAt(i,o.matrix);batch.setColorAt(i,new T.Color(colors[i%colors.length]));
 });
 world.add(batch);
}
scatterGrass();
const dripMark=mesh(world,new T.RingGeometry(.25,.278,34),new T.MeshBasicMaterial({color:0x80d5d6,transparent:true,opacity:.62,side:T.DoubleSide}),layout.drip.x,.016,layout.drip.z,false);dripMark.rotation.x=-Math.PI/2;
const spot=group(world);
const spotMat=luminous(0x72efdb,.6);
const ring=mesh(spot,new T.TorusGeometry(.26,.025,6,38),spotMat,0,.036,0,false);ring.rotation.x=-Math.PI/2;

const guide=group(world);guide.visible=false;
const guideRing=mesh(guide,new T.RingGeometry(.30,.33,32),new T.MeshBasicMaterial({color:0xffd284,side:T.DoubleSide}),0,.013,0,false);guideRing.rotation.x=-Math.PI/2;
function presenterScreen(){
 const c=document.createElement('canvas');c.width=192;c.height=104;
 const d=c.getContext('2d');
 const backdrop=d.createLinearGradient(0,0,192,93);
 backdrop.addColorStop(0,'#153b8b');backdrop.addColorStop(1,'#5bbde4');
 d.fillStyle=backdrop;d.fillRect(0,0,192,104);
 d.fillStyle='#c9eff970';
 for(let x=9;x<192;x+=19)d.fillRect(x,0,2,77);
 d.fillStyle='#13304d';d.beginPath();
 d.moveTo(55,86);d.lineTo(67,59);d.lineTo(87,49);d.lineTo(106,51);d.lineTo(126,61);d.lineTo(135,86);d.fill();
 d.fillStyle='#b98468';d.beginPath();d.ellipse(96,36,13,18,0,0,Math.PI*2);d.fill();
 d.fillStyle='#24334c';d.beginPath();d.ellipse(96,26,14,9,-.15,Math.PI,Math.PI*2+.27);d.fill();
 d.fillStyle='#d0dddf';d.beginPath();d.moveTo(86,55);d.lineTo(107,55);d.lineTo(96,76);d.fill();
 d.fillStyle='#62b8def0';d.fillRect(0,77,192,22);
 d.fillStyle='#183d73';d.fillRect(4,80,63,15);d.fillRect(0,98,192,6);
 d.fillStyle='#fff';d.font='bold 12px sans-serif';d.fillText('新闻节目',8,92);d.fillRect(75,85,98,1);d.fillRect(75,90,77,1);
 const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
 return new T.MeshBasicMaterial({map:texture});
}
const tvPicture=presenterScreen();
const actors=new Set(['person','dog','cat','bird']);
const detached=new Set(['rain','air','thunder','windowRain']);
const yard=layout.rooms.find(room=>room.id==='yard')??openGround;
function createPerson(g,variant=0){
 const legs=[],arms=[];
 const skin=[0xb98b6a,0xdcac83,0xa77a5d][variant],coat=[0xb5764e,0x627a9a,0x996e83][variant];
 const hat=[teal,0x9a664e,0x687658][variant];
 box(g,0,.83,0,.34,.47,.26,coat);
 box(g,0,1.027,.14,.30,.079,.035,0x475a65);
 box(g,.031,.80,.141,.022,.30,.02,0xcdac88);
 for(const side of [-1,1]){
  const leg=group(g,side*.092,.62,0);
  box(leg,0,-.27,0,.141,.54,.16,0x394758);
  box(leg,0,-.54,.053,.16,.11,.28,0x443c3b);legs.push(leg);
  const arm=group(g,side*.23,.98,0);
  box(arm,0,-.15,0,.106,.33,.135,coat).rotation.z=side*.13;
  gem(arm,side*.025,-.31,.016,.073,skin);arms.push(arm);
 }
 const head=group(g,0,1.19,.009);
 const face=gem(head,0,0,0,.19,skin,1);face.scale.set(.84,1,.92);
 cylinder(head,0,.116,0,.135,.162,.111,hat,9);
 box(head,0,.079,.11,.251,.027,.226,hat);
 for(const x of [-.067,.067])box(head,x,-.016,.135,.025,.034,.016,ink);
 g.userData.actor={head,legs,arms};
}
function makeTraveler(){
 const root=group(world);
 const mint=0x4b9b8e,scarf=0xe8b975,face=0xefc39c,boots=0x384950;
 const torso=gem(root,0,.545,0,.247,mint,1);torso.scale.set(.86,1.02,.72);
 const hood=group(root,0,.874,.035);
 const back=gem(hood,0,.09,-.042,.272,0x65a99b,1);back.scale.set(1,1.06,.86);
 const faceMesh=gem(hood,0,.067,.129,.183,face,1);faceMesh.scale.set(.95,.96,.54);
 for(const side of [-1,1]){
  const eye=gem(hood,side*.063,.086,.217,.025,0x302a2d,1);eye.scale.set(.82,1.12,.56);
  const cheek=gem(hood,side*.092,.039,.209,.032,0xdc9b80,1);cheek.scale.set(1,.6,.39);
 }
 gem(hood,0,.048,.228,.024,0xdca17e,1);
 box(hood,0,.004,.194,.056,.017,.023,0xb67c63);
 cylinder(root,0,.702,0,.152,.153,.072,scarf,12);
 box(root,-.049,.583,.159,.109,.200,.034,scarf).rotation.z=-.135;
 box(root,.013,.637,-.153,.238,.265,.145,0xa8794b);
 box(root,.013,.71,-.224,.269,.104,.03,0xbe925a);
 const arms=[],legs=[];
 for(const side of [-1,1]){
  const arm=group(root,side*.199,.616,-.002);
  const sleeve=gem(arm,side*.018,-.085,0,.110,mint,1);sleeve.scale.set(.69,1.35,.70);
  gem(arm,side*.015,-.180,.011,.066,0xf0bb78,1);arms.push(arm);
  const leg=group(root,side*.087,.354,0);
  box(leg,0,-.103,0,.117,.218,.124,0x596771);
  const shoe=gem(leg,0,-.270,.046,.103,boots,1);shoe.scale.set(.78,.63,1.23);legs.push(leg);
 }
 root.userData.actor={head:hood,arms,legs};return root;
}
const traveler=makeTraveler();
// Turn around the vertical axis before reclining along the bed's length.
traveler.rotation.order='YXZ';
const passerModels=Array.from({length:3},(_,index)=>{
 const root=group(world);createPerson(root,index);root.scale.setScalar([.87,.78,.93][index]);root.visible=false;
 if(index!==1){
  const umbrella=group(root,0,0,.06);
  beam(umbrella,[.22,.61,.26],[.22,1.45,.26],.018,ink);
  const top=gem(umbrella,.22,1.56,.26,.55,index===0?0x7d5449:0x596d7e,1);
  top.scale.set(1,.26,1);root.userData.umbrella=umbrella;
 }
 return root;
});
const flightBird=group(world);createBird(flightBird);flightBird.scale.setScalar(1.34);flightBird.visible=false;
const airplaneModel=group(world);airplaneModel.visible=false;airplaneModel.scale.setScalar(.69);
const fuselage=gem(airplaneModel,0,0,0,.27,0xc3d0d3,1);fuselage.scale.set(.60,.48,3.60);
const nose=gem(airplaneModel,0,.015,.85,.13,0x9daeb4,1);nose.scale.set(.88,.71,1.69);
box(airplaneModel,0,-.027,-.05,1.54,.063,.20,0x9daeb9);
box(airplaneModel,0,.022,-.63,.69,.039,.13,0xb0bdc2);
box(airplaneModel,0,.173,-.66,.071,.26,.21,0xc6cbc0).rotation.x=.33;
for(const side of [-1,1])gem(airplaneModel,side*.75,-.024,-.045,.042,luminous(side===1?0x63d29a:0xe59687,.72));
function syncFlight(pose){
 flightBird.visible=pose?.kind==='bird';airplaneModel.visible=pose?.kind==='plane';
 if(!pose)return;
 const model=flightBird.visible?flightBird:airplaneModel;
 model.position.set(pose.x,pose.y,pose.z);model.rotation.y=pose.angle;
 if(flightBird.visible)flightBird.userData.actor.wings.forEach((wing,i)=>{wing.rotation.z=Math.sin(pose.phase)*(i?1:-1)*.97;});
}

const pointerTarget=group(world);
const pointerGround=mesh(pointerTarget,new T.RingGeometry(.13,.161,28),new T.MeshBasicMaterial({color:0x8fe5d0,side:T.DoubleSide,transparent:true,opacity:.77}),0,.02,0,false);
pointerGround.rotation.x=-Math.PI/2;pointerTarget.visible=false;
const footprints=Array.from({length:68},()=>{
 const m=new T.MeshBasicMaterial({color:0x395a6d,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide});
 const shoe=mesh(world,new T.CircleGeometry(.078,9),m,0,-1,0,false);
 shoe.rotation.x=-Math.PI/2;shoe.scale.set(.51,1.38,1);shoe.visible=false;return {shoe,at:-1e4};
});
let footprintIndex=0;
export function addFootprint(position,angle,side,now){
 const trace=footprints[footprintIndex++%footprints.length];
 trace.at=now;trace.shoe.visible=true;
 trace.shoe.position.set(position.x+Math.cos(angle)*side*.097,position.y+.019,position.z-Math.sin(angle)*side*.097);
 trace.shoe.rotation.z=-angle;
}
function syncWalker(model,pose,dt,speed){
 model.visible=Boolean(pose);if(!pose)return;
 const {head,arms,legs}=model.userData.actor;
 const swing=pose.moving?Math.sin(pose.phase):0;
 const poseMix=pose.postureProgress??0,seatBend=pose.posture==='sit'?-1.47*poseMix:0;
 model.rotation.x=T.MathUtils.lerp(model.rotation.x,pose.posture==='lie'?-Math.PI/2*poseMix:0,1-Math.exp(-dt*16));
 const ease=1-Math.exp(-dt*14);
 for(const [index,limb] of legs.entries())limb.rotation.x=T.MathUtils.lerp(limb.rotation.x,seatBend+swing*(index?1:-1)*speed,ease);
 for(const [index,limb] of arms.entries())limb.rotation.x=T.MathUtils.lerp(limb.rotation.x,swing*(index?-1:1)*speed*.69,ease);
 if(head)head.rotation.z=T.MathUtils.lerp(head.rotation.z,swing*.07,ease);
 model.position.x=pose.x;model.position.z=pose.z;
 model.position.y=T.MathUtils.lerp(model.position.y,pose.y+Math.abs(swing)*.032,ease);
 const angle=model.rotation.y;
 model.rotation.y+=Math.atan2(Math.sin(pose.angle-angle),Math.cos(pose.angle-angle))*ease;
}
function createPet(g,cat){
 const fur=cat?0x9ca49f:0xb97c45,lightFur=cat?0xd9d6cb:0xe3bd8a;
 const size=cat?.83:1;
 g.scale.setScalar(size);
 const body=gem(g,0,.31,-.051,.30,fur,1);body.scale.set(.68,.64,1.26);
 const chest=gem(g,0,.32,.184,.22,lightFur,1);chest.scale.set(.77,.80,1);
 const head=group(g,0,.516,.269);
 const skull=gem(head,0,0,0,.191,fur,1);skull.scale.z=.88;
 const muzzle=gem(head,0,-.05,.133,.125,lightFur,1);muzzle.scale.set(.8,.59,1);
 gem(head,0,-.018,.218,.053,ink,1);
 for(const side of [-1,1]){
  gem(head,side*.084,.032,.128,.024,ink,1);
  if(cat){
   const ear=cylinder(head,side*.117,.149,-.011,0,.083,.19,fur,3);ear.rotation.z=-side*.22;
  }else{
   const ear=gem(head,side*.145,.019,-.031,.113,0x79513a,1);
   ear.scale.set(.58,1.18,.70);ear.rotation.z=side*.20;
  }
 }
 if(!cat)box(head,0,-.114,-.035,.25,.028,.156,0x757e6a);
 const legs=[];
 for(const x of [-.122,.122])for(const z of [-.246,.175]){
  const part=group(g,x,.265,z);
  cylinder(part,0,-.10,0,.053,.045,.24,fur,7);
  box(part,0,-.221,.027,.111,.077,.152,lightFur);
  legs.push(part);
 }
 const tail=group(g,0,.35,-.32);
 beam(tail,[0,0,0],[0,.13,-.17],.037,fur);
 beam(tail,[0,.13,-.17],[0,cat?.35:.16,-.26],.026,fur);
 g.userData.actor={head,legs,tail,scale:size};
}
function createBird(g){
 const body=gem(g,0,.18,0,.17,0x637b85,1);body.scale.set(.71,.77,1.20);
 const head=group(g,0,.285,.13);
 gem(head,0,0,0,.105,0x52656b,1);
 const beak=cylinder(head,0,-.013,.1,0,.036,.09,0xcba16a,4);beak.rotation.x=Math.PI/2;
 box(g,0,.17,-.18,.088,.043,.23,0x45636d).rotation.x=.31;
 const wings=[];
 for(const side of [-1,1]){
  const wing=group(g,side*.092,.181,-.031);
  const feathers=gem(wing,side*.037,0,0,.133,0x4c6573,1);
  feathers.scale.set(.44,.48,1.14);wings.push(wing);
  beam(g,[side*.042,.115,0],[side*.045,0,.023],.009,brass);
  gem(head,side*.059,.018,.077,.019,ink,1);
 }
 g.userData.actor={head,wings};
}
function createBicycle(g){
 const blue=0x547f80;
 const wheels=[];
 for(const z of [-.36,.37]){
  const hub=group(g,0,.284,z);
  const wheel=mesh(hub,new T.TorusGeometry(.272,.028,6,20),ink,0,0,0);wheel.rotation.y=Math.PI/2;
  for(let i=0;i<8;i++){
   const rad=i*Math.PI/4;
   beam(hub,[0,0,0],[0,Math.sin(rad)*.243,Math.cos(rad)*.243],.007,0xa39b8a);
  }
  wheels.push(hub);
 }
 g.userData.bikeWheels=wheels;
 for(const [a,b] of [
  [[0,.29,-.36],[0,.58,-.13]],[[0,.29,-.36],[0,.35,.08]],
  [[0,.58,-.13],[0,.35,.08]],[[0,.58,-.13],[0,.62,.26]],
  [[0,.35,.08],[0,.62,.26]],[[0,.284,.37],[0,.746,.24]],
 ])beam(g,a,b,.023,blue);
 box(g,0,.64,-.153,.18,.055,.245,oak);
 box(g,0,.766,.245,.43,.038,.044,ink);
 cylinder(g,0,.344,.084,.09,.09,.049,ink).rotation.z=Math.PI/2;
}
const streetModels=new Map();
for(const kind of ['cat','dog','bikePass','carPass','scooterPass','vanPass']){
 const model=group(world);
 model.visible=false;
 streetModels.set(kind,model);
 if(kind==='cat'||kind==='dog'){createPet(model,kind==='cat');continue;}
 if(kind==='bikePass'||kind==='scooterPass'){
  const scooter=kind==='scooterPass';
  if(scooter){
   for(const z of [-.39,.39]){
    const wheel=mesh(model,new T.TorusGeometry(.158,.04,7,16),ink,0,.198,z);
    wheel.rotation.y=Math.PI/2;
   }
   box(model,0,.29,.03,.25,.12,.84,0x7c8f84);
   box(model,0,.43,-.28,.27,.27,.43,0x7c8f84);
   box(model,0,.58,-.22,.24,.093,.36,ink);
   beam(model,[0,.26,.37],[0,.81,.31],.055,0x819891);
   box(model,0,.79,.32,.43,.065,.08,ink);
   box(model,0,.68,.36,.15,.09,.035,luminous(0xffe1af,1.35),false);
  }else createBicycle(model);
  const rider=group(model,0,scooter?.36:.46,-.045);
  createPerson(rider,1);
  rider.scale.setScalar(.67);
  rider.rotation.x=.14;
  model.userData.rider=rider;
  model.userData.pedals=!scooter;
  continue;
 }
 const van=kind==='vanPass',body=van?0x9d8570:0x496c74,depth=van?2.12:1.84;
 box(model,0,.255,0,.89,.31,depth,body);
 if(van){
  box(model,0,.58,-.32,.83,.49,1.37,body);
  box(model,0,.54,.55,.75,.31,.43,0x354659);
  box(model,0,.71,.50,.79,.068,.48,body);
 }else{
  box(model,0,.48,-.08,.73,.27,.88,0x354659);
  box(model,0,.63,-.094,.73,.07,.72,body);
 }
 for(const x of [-.451,.451])for(const z of [-.57,.57]){
  const wheel=cylinder(model,x,.155,z,.156,.156,.078,ink,12);
  wheel.rotation.z=Math.PI/2;
 }
 model.userData.brakeLights=[];
 for(const x of [-.28,.28]){
  const light=luminous(0xffe3af,1.42);
  box(model,x,.26,depth/2+.02,.16,.076,.025,light,false);
  const brake=luminous(0xf57765,.80);
  box(model,x,.26,-depth/2-.02,.14,.057,.025,brake,false);
  model.userData.brakeLights.push(brake);
 }
}
function syncNeighborhood(pose){
 for(const [kind,model] of streetModels)model.visible=pose?.kind===kind;
 if(!pose)return;
 const model=streetModels.get(pose.kind),actor=model.userData.actor;
 const trot=Math.sin(pose.age*14);
 model.position.set(pose.x,pose.y+(actor?Math.abs(trot)*.044:0),pose.z);
 model.rotation.y=pose.angle;
 if(actor){
  actor.legs.forEach((leg,i)=>{leg.rotation.x=trot*(i%2===0?1:-1)*.62;});
  if(actor.tail)actor.tail.rotation.y=trot*.24;
 }
 const rider=model.userData.rider?.userData.actor;
 if(rider)rider.legs.forEach((leg,i)=>{
  leg.rotation.x=model.userData.pedals?.10+Math.sin(pose.distance*3.8+i*Math.PI)*.67:-.44;
 });
 for(const wheel of model.userData.bikeWheels??[])wheel.rotation.x=pose.distance/.272;
 for(const light of model.userData.brakeLights??[])light.emissiveIntensity=pose.braking?2.5:.80;
}
function isOpenSpace(x,z,padding=.20){
 if(Math.abs(x-openGround.x)>openGround.w/2-.16||Math.abs(z-openGround.z)>openGround.d/2-.16)return false;
 return ![...layout.rooms,...layout.outdoorAreas].some(area=>
  Math.abs(x-area.x)<area.w/2+padding&&Math.abs(z-area.z)<area.d/2+padding);
}
function walkOpenGround(g,item,progress){
 const event=item.activity;
 const active=progress>0&&progress<1;
 if(!event||item.walkFinished===event.at)return false;
 if(!item.walk||item.walk.at!==event.at){
  const distance=1.38;
  item.walk={at:event.at,x:item.x,z:item.z,angle:item.angle,distance:0};
  for(const angle of [item.angle,item.angle+Math.PI,item.angle+Math.PI/2,item.angle-Math.PI/2]){
   const dx=Math.sin(angle)*distance,dz=Math.cos(angle)*distance;
   const clear=[.35,.7,1].every(step=>isOpenSpace(item.x+dx*step,item.z+dz*step));
   if(clear){item.walk={at:event.at,x:item.x,z:item.z,angle,distance};break;}
  }
 }
 const route=item.walk,pace=progress*progress*(3-2*progress);
 const x=route.x+Math.sin(route.angle)*route.distance*pace;
 const z=route.z+Math.cos(route.angle)*route.distance*pace;
 g.position.set(x,item.y,z);g.rotation.y=route.angle;
 if(active)item.motionPosition={x,z};
 if(progress>=1){
  item.x=x;item.z=z;item.angle=route.angle;
  item.motionPosition=null;item.walkFinished=event.at;
 }
 return active||progress>=1;
}
function followActor(g,item,now){
 const actor=g.userData.actor;
 const age=now-(item.activity?.at??-10);
 const duration=item.activity?.duration??1;
 const progress=Math.min(1,Math.max(0,age/duration));
 const active=progress>0&&progress<1;
 const movement=active?Math.sin(Math.PI*progress):0;
 const step=active?Math.sin(age*12):0;
 if(actor.head)actor.head.rotation.y=Math.sin(now*1.6)*.14+step*.085;
 if(actor.legs)actor.legs.forEach((leg,i)=>{leg.rotation.x=step*.43*(i%2===0?1:-1);});
 if(actor.arms)actor.arms.forEach((arm,i)=>{arm.rotation.x=step*.29*(i%2===0?-1:1);});
 if(actor.tail)actor.tail.rotation.y=.37*Math.sin(now*(active?7.2:3.4));
 if(actor.wings)actor.wings.forEach((wing,i)=>{wing.rotation.z=(i===0?1:-1)*(.09+movement*Math.sin(17*age)*.62);});
 const area=item.area===openGround.id?openGround:layout.outdoorAreas.find(({id})=>id===item.area)||layout.rooms.find(room=>room.id===item.room)||yard;
 if(item.kind==='person'&&area===openGround)return walkOpenGround(g,item,progress);
 const walk={person:.55,dog:.22,cat:.17,bird:.18}[item.kind]*movement;
 const x=T.MathUtils.clamp(item.x+Math.sin(item.angle)*walk,area.x-area.w/2+.22,area.x+area.w/2-.22);
 const z=T.MathUtils.clamp(item.z+Math.cos(item.angle)*walk,area.z-area.d/2+.22,area.z+area.d/2-.22);
 g.position.set(x,item.y+(item.kind==='bird'?movement*.12:0),z);
 const moved=active||Boolean(item.motionPosition);
 item.motionPosition=active?{x,z}:null;
 return moved;
}
function createItem(item){
 const {kind}=item;
 const g=group(world);g.userData={item:item.id,kind};
 if(kind==='person')createPerson(g);
 else if(kind==='dog'||kind==='cat')createPet(g,kind==='cat');
 else if(kind==='bird')createBird(g);
 else if(kind==='bicycle')createBicycle(g);
 else if(kind==='teaTray'){
  box(g,0,.028,0,.43,.052,.32,0x795342);
  cylinder(g,-.08,.121,-.04,.080,.094,.15,0x8f684e,12);
  cylinder(g,-.08,.213,-.04,.038,.048,.034,0xb58b60,10);
  for(const x of [.048,.139])cylinder(g,x,.091,.066,.034,.028,.064,0xe1cdb0,10);
 }else if(kind==='books'){
  for(let i=0;i<3;i++){
   const book=box(g,0,.023+i*.046,0,.27,.043,.19,[0x8f614e,0x647e72,0xa28556][i]);
   book.rotation.y=(i-1)*.17;
   box(g,0,.023+i*.046,.090,.22,.023,.016,0xcebd9d,false).rotation.y=book.rotation.y;
  }
 }else if(kind==='flowerVase'||kind==='tilePot'){
  const tall=kind==='flowerVase',base=tall?.20:.16;
  cylinder(g,0,base*.48,0,tall?.073:.15,tall?.051:.112,base*.96,tall?0xac8f71:0x657c6d,12);
  for(let i=0;i<7;i++){
   const a=i*2.4,x=Math.cos(a)*.10,z=Math.sin(a)*.10,y=base+.05+(i%3)*.045;
   if(tall)beam(g,[0,base-.035,0],[x,y,z],.008,0x59715a);
   const tip=gem(g,x,y,z,tall?.036:.105,tall?0xbe8581:i%2?0x7f965e:0x59816c);
   if(!tall)tip.scale.set(1.35,.30,.62);
  }
 }else if(kind==='rainJar'){
  cylinder(g,0,.20,0,.237,.18,.40,0x7e6050,14);
  cylinder(g,0,.412,0,.252,.252,.045,0x9d7962,14);
  cylinder(g,0,.437,0,.204,.204,.012,0x3b6569,14);
 }else if(kind==='stoneLantern'){
  box(g,0,.048,0,.43,.095,.43,0x858779);
  cylinder(g,0,.244,0,.079,.103,.30,0x979789,8);
  box(g,0,.456,0,.26,.167,.26,0xaf9668);
  cylinder(g,0,.598,0,0,.24,.16,0x74786d,4);
 }else if(kind==='bench'){
  for(const x of [-.49,.49])for(const z of [-.145,.145])box(g,x,.20,z,.078,.40,.070,0x4d5a5f);
  for(const z of [-.166,-.055,.055,.166])box(g,0,.414,z,1.19,.065,.095,honey);
  for(const x of [-.49,.49])box(g,x,.58,-.194,.069,.47,.073,0x54636b);
  for(const y of [.61,.751])box(g,0,y,-.203,1.19,.101,.061,honey);
 }else if(kind==='lamp'){
  cylinder(g,0,.041,0,.139,.17,.08,oak);
  cylinder(g,0,.24,0,.023,.027,.36,brass);
  const shade=cylinder(g,0,.45,0,.125,.222,.205,luminous(0xffb365,.62),10);
  g.userData.shade=shade.material;
  const id='item-light-'+item.id,zone=()=>g.userData.lightRoom;
  lightTarget(shade,id,zone);
  glow(g,0,.40,0,0xffa34f,2.9,2.12,.25,zone,id);
 }else if(kind==='speaker'){
  box(g,0,.29,0,.38,.57,.30,0x39353a);
  box(g,0,.29,.154,.324,.51,.025,0x565052);
  for(const [y,r] of [[.19,.115],[.41,.066]]){
   cylinder(g,0,y,.172,r,r,.029,ink,14).rotation.x=Math.PI/2;
   cylinder(g,0,y,.19,r*.49,r*.49,.013,0x757d85,12).rotation.x=Math.PI/2;
  }
  box(g,.118,.049,.168,.041,.012,.013,luminous(0x92e5bd,.62));
 }else if(kind==='tv'){
  box(g,0,.061,0,.72,.11,.30,ink);
  box(g,0,.53,0,1.60,.91,.13,ink);
  g.userData.tvScreen=mesh(g,new T.PlaneGeometry(1.49,.79),tvPicture,0,.55,.074,false);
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
 }else if(kind==='turntable'){
  box(g,0,.063,0,.55,.12,.43,oak);
  box(g,0,.132,0,.52,.025,.40,0x41434a);
  const record=group(g,-.066,.152,0);
  cylinder(record,0,0,0,.156,.156,.016,ink,20);
  cylinder(record,0,.009,0,.059,.059,.004,0xb16552,16);
  box(record,.096,.011,.039,.048,.004,.013,0x60626b,false);
  g.userData.record=record;
  beam(g,[.197,.15,-.12],[.172,.19,.094],.015,0xb7a988);
  box(g,.161,.186,.102,.031,.015,.026,honey);
 }else if(kind==='kettle'){
  cylinder(g,0,.024,0,.144,.163,.047,ink,12);
  cylinder(g,0,.173,0,.103,.163,.26,0xc1a48d,12);
  cylinder(g,0,.312,0,.111,.107,.030,0x8c776a,12);
  beam(g,[.09,.20,.05],[.22,.25,.05],.027,ink);
  beam(g,[.22,.25,.05],[.15,.37,.05],.027,ink);
  beam(g,[.15,.37,.05],[.07,.31,.05],.027,ink);
  const spout=group(g,-.111,.217,0);spout.rotation.z=.97;
  cylinder(spout,0,.07,0,.035,.058,.15,0xbca793,10);
  g.userData.steam=Array.from({length:5},()=>gem(g,0,0,0,.043,new T.MeshBasicMaterial({
   color:0xe4e0dd,transparent:true,opacity:0,depthWrite:false,
  }),1));
 }else if(kind==='fountain'&&item.id!=='pond-trickle'){
  cylinder(g,0,.105,0,.245,.213,.20,0x788783,13);
  cylinder(g,0,.207,0,.219,.219,.033,0x578e9d,14);
  for(let i=0;i<5;i++)gem(g,Math.sin(i*2.4)*.145,.22,Math.cos(i*2.4)*.143,.067,0x8e8272,1);
  const ripple=mesh(g,new T.TorusGeometry(.16,.006,5,22),
   new T.MeshBasicMaterial({color:0xb7deeb,transparent:true,opacity:0,depthWrite:false}),0,.228,0,false);
  ripple.rotation.x=-Math.PI/2;g.userData.waterRipple=ripple;
  gem(g,-.02,.295,-.034,.084,0x798983,1);
 }else if(kind==='fridge'){
  box(g,0,.57,0,.55,1.12,.54,0x8c9c83);
  box(g,0,.76,.274,.51,.68,.038,0x9eaa90);
  box(g,0,.211,.274,.51,.38,.038,0x8c9b83);
  for(const y of [.30,.82])box(g,-.187,y,.31,.034,.22,.032,0xc9ba9d);
  box(g,.09,.94,.300,.084,.069,.009,0xd7bb83,false);
 }else if(kind==='doorbell'){
  box(g,0,-.07,.02,.12,.21,.064,0x9c7a56);
  const key=cylinder(g,0,-.077,.063,.032,.032,.024,0xdbc391,14);
  key.rotation.x=Math.PI/2;
 }else if(kind==='keyboard'){
  box(g,0,.029,0,.49,.056,.19,0x4c5057);
  for(let row=0;row<4;row++)for(let col=0;col<11;col++){
   const color=(row===0||col===0)?0x947968:0xb2ada6;
   box(g,-.213+col*.041,.063,-.071+row*.043,.034,.016,.033,color,false);
  }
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
 if(!detached.has(kind))targets.push(g);
 return g;
}
export function syncItem(item){
 let g=models.get(item.id);if(!g){g=createItem(item);models.set(item.id,g);}
 g.userData.lightRoom=item.room;if(item.kind==='lamp')lightFixtures.set('item-light-'+item.id,item.room);item.motionPosition=null;item.walk=null;if(item.activity)item.walkFinished=item.activity.at;g.position.set(item.x,item.y,item.z);g.rotation.y=item.angle;
}
export function removeItem(id){
 const o=models.get(id);if(!o)return;
 world.remove(o);const i=targets.indexOf(o);if(i>=0)targets.splice(i,1);
 o.traverse(node=>{const target=targets.indexOf(node);if(target>=0)targets.splice(target,1);node.geometry?.dispose();if(node.isLight){
  const index=warm.findIndex(([light])=>light===node);if(index>=0)warm.splice(index,1);
 }});
 models.delete(id);lightFixtures.delete('item-light-'+id);
}
// Reflections are split across paving joints. Their opacity follows the wetness of the courtyard.
const puddleSites=isGarden?[]:isApartment?[
 [8.29,1.4,.75,.32,0xd2a479],[10.78,2.96,1.15,.42,0x8da9c9],[10.83,1.24,.68,.34,0x859ebc],
 [-6.32,4.51,.77,.29,0xacaa94],[-3.8,4.04,1.29,.34,0xc6ac8b],[.75,4.31,1.24,.37,0xc6aa82],
 [5.18,4.36,.91,.41,0x8fabc2],[1.88,6.12,1.06,.31,0xb29d88],
 ]:[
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
 const o=mesh(world,new T.PlaneGeometry(w,d*1.58),reflected,x,isApartment?groundAt(x,z).y+.010:z>4.07?-.398:.008,z,false);
 o.rotation.x=-Math.PI/2;return reflected;
});
const ripples=puddleSites.slice(0,-1).flatMap(([x,z],i)=>[0,.48].map(delay=>{
 const m=new T.MeshBasicMaterial({color:0xa8c9e7,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide});
 const o=mesh(world,new T.RingGeometry(.89,1,24),m,x+.05,isApartment?groundAt(x,z).y+.019:.014,z,false);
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
  lines.visible=amount>.015;lines.material.opacity=Math.min(.74,amount*opacity);
  if(!lines.visible)return;
  particles.forEach(({x,z,y,phase,speed,length},i)=>{
   const fade=(phase+time*speed)%1,height=(1-fade)*5.6;
   const dx=(1-fade)*(.22+amount*.39),segment=Math.min(length,height);
   points.set([x+dx,y+height,z,x+dx-.046,y+height-segment,z+.017],i*6);
  });
  attr.needsUpdate=true;
 };
}
const yardRain=rainfall(116,()=>isGarden?
 ({x:-5.10+random()*10.1,z:-3.25+random()*7.1,y:-.08}):isApartment?
 ({x:7.25+random()*4.84,z:.08+random()*4.09,y:.019}):
 ({x:-4.95+random()*3.84,z:.12+random()*3.88,y:.014}),.39);
const outsideRain=rainfall(320,()=>{
 const side=random();
 if(isGarden){
  const x=side<.55?5.8+random()*3.7:-9.2+random()*18.4;
  const z=side<.55?-6+random()*13.6:4.15+random()*4.90;
  return {x,z,y:.02};
 }
 if(isApartment){
  const x=side<.70?-13+random()*25:side<.84?-13+random()*4.6:8+random()*5;
  const z=side<.70?4.28+random()*5.72:-7+random()*10.7;
  return {x,z,y:openGround.y+.049};
 }
 if(side<.35)return {x:-9.9+random()*4.7,z:-6.6+random()*15,y:-.466};
 if(side<.61)return {x:4.59+random()*4.4,z:-5.3+random()*12,y:-.466};
 if(side<.81)return {x:-5.1+random()*9.5,z:4.2+random()*4.3,y:-.466};
 return {x:-6+random()*11,z:-8+random()*3.32,y:-.466};
},.17);
const flakeCount=245, flakePositions=new Float32Array(flakeCount*3);
const flakeGeometry=new T.BufferGeometry();
const flakeAttribute=new T.BufferAttribute(flakePositions,3).setUsage(T.DynamicDrawUsage);
flakeGeometry.setAttribute('position',flakeAttribute);
const flakeMaterial=new T.PointsMaterial({color:0xe2eff8,size:2.05,sizeAttenuation:false,transparent:true,opacity:0,depthWrite:false});
const flakes=new T.Points(flakeGeometry,flakeMaterial);flakes.frustumCulled=false;world.add(flakes);
const flakeSeeds=Array.from({length:flakeCount},()=>{
 const band=random();
 if(isGarden){
  const x=-5.75+random()*11.5,z=-5.55+random()*12.6;
  return {x,z,y:inPond(x,z)?-.09:0,phase:random(),speed:.13+random()*.23,drift:random()*6.28};
 }
 if(isApartment){
  const onBalcony=band<.29,x=onBalcony?7.26+random()*4.53:-12.8+random()*25.1;
  const z=onBalcony?.10+random()*3.97:4.32+random()*6.1;
  return {x,z,y:onBalcony?0:groundAt(x,z).y,phase:random(),speed:.13+random()*.23,drift:random()*6.28};
 }
 const x=band<.55?-5.35+random()*4.24:(band<.8?4.64+random()*4:-5.42+random()*9.8);
 const z=band<.55?random()*4.43:(band<.8?-5.0+random()*10.2:4.37+random()*4.3);
 return {x,z,phase:random(),speed:.13+random()*.23,drift:random()*6.28};
});
function snowfall(time,amount,wind){
 flakes.visible=amount>.02;
 if(!flakes.visible)return;
 flakeMaterial.opacity=amount*.76;
 flakeSeeds.forEach(({x,z,y=-.15,phase,speed,drift},i)=>{
  const height=(1-(phase+time*speed)%1)*6;
  flakePositions[i*3]=x+Math.sin(time*.75+drift)*(.18+wind*.35);
  flakePositions[i*3+1]=height+y;
  flakePositions[i*3+2]=z+Math.cos(time*.6+drift)*.22;
 });
 flakeAttribute.needsUpdate=true;
}
const snowCover=puddleSites.map(([x,z,w,d])=>{
 const material=new T.MeshBasicMaterial({color:0xd7e9f5,map:reflectionMap,transparent:true,opacity:0,depthWrite:false});
 const patch=mesh(world,new T.PlaneGeometry(w*1.3,d*2.22),material,x,isApartment?groundAt(x,z).y+.011:z>4.07?-.397:.009,z,false);
 patch.rotation.x=-Math.PI/2;
 return patch;
});
function softSurface(){
 const image=document.createElement('canvas');image.width=image.height=64;
 const ctx=image.getContext('2d'),fade=ctx.createRadialGradient(32,32,6,32,32,32);
 fade.addColorStop(0,'#fff');fade.addColorStop(.53,'#ffffff8e');fade.addColorStop(1,'#fff0');
 ctx.fillStyle=fade;ctx.fillRect(0,0,64,64);return new T.CanvasTexture(image);
}
const softMap=softSurface();flakeMaterial.map=softMap;
for(const [x,z,w,d,turn,alpha] of (!isCottage?[]:[
 [2.53,2.41,2.24,2.66,Math.PI*.39,.57],[-2.76,-1.48,2.69,1.25,0,.50],
 [1.95,-4.05,3.87,1.18,0,.45],[3.37,.49,1.47,.81,0,.43],
])){
 const shadow=mesh(world,new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({
  color:0x201c25,map:softMap,transparent:true,opacity:alpha,depthWrite:false,
 }),x,.012,z,false);
 shadow.rotation.x=-Math.PI/2;shadow.rotation.z=turn;
}
const snowBorders=!isCottage?[]:[
 [-3.88,3.91,.93,.28,.016],[-2.62,4.37,.62,.39,-.371],[-1.54,4.51,.62,.57,-.372],
 [-4.10,5.27,1.33,.67,-.366],[-3.93,6.39,1.32,.41,-.366],
 [-6.69,1.97,.52,2.55,-.382],[6.10,2.23,.55,2.91,-.342],
 [5.82,4.45,1.21,.64,-.339],[5.10,.62,.68,.89,-.343],
 [6.78,4.04,1.58,2.82,-.450],[-7.1,3.19,1.32,2.38,-.450],[1.02,6.08,2.19,1.11,-.452],
 [-6.1,6.70,1.26,.44,-.450],[3.4,6.71,1.1,.47,-.450],[7.20,6.76,1.24,.48,-.450],
];
const snowBanks=snowBorders.map(([x,z,w,d,y])=>{
 const sheet=new T.MeshStandardMaterial({
  color:0xe3ecf5,emissive:0x506e91,emissiveIntensity:.18,map:softMap,transparent:true,opacity:0,roughness:.97,depthWrite:false,
 });
 const patch=mesh(world,new T.PlaneGeometry(w,d),sheet,x,y,z,false);
 patch.rotation.x=-Math.PI/2;patch.receiveShadow=true;return patch;
});
const freshSnowMaterial=new T.MeshStandardMaterial({
 color:0xd6e6ee,emissive:0x536f86,emissiveIntensity:.13,roughness:.98,
 transparent:true,opacity:0,depthWrite:false,
});
const freshSnow=new T.Group();world.add(freshSnow);
for(const [x,y,z,w,d,turn] of (!isCottage?[]:[
 [-4.19,-.376,5.21,1.16,.48,.12],[-4.55,-.377,6.00,1.08,.38,.33],
 [-.57,-.370,5.98,.65,.51,-.12],[.68,-.454,6.24,1.42,.48,.07],
 [1.58,-.451,5.85,1.11,.56,.57],[3.52,-.452,6.50,1.26,.33,.12],
 [6.53,-.35,3.99,.32,1.32,-.18],[7.01,-.458,4.13,1.19,1.39,.24],
 [6.29,-.351,.86,.36,1.24,-.08],[-6.77,-.383,2.48,.38,2.07,.08],
 [-7.06,-.443,3.61,.82,1.36,.34],[-1.53,.026,3.40,.45,.26,-.28],
 [-4.73,.027,3.48,.38,.58,-.07],[-4.07,.027,.41,.57,.24,.18],
])){
 const outline=new T.Shape();
 for(let i=0;i<11;i++){
  const angle=i*2*Math.PI/11,r=.86+random()*.26;
  const px=Math.cos(angle)*w*.50*r,pz=Math.sin(angle)*d*.50*r;
  if(i===0)outline.moveTo(px,pz);else outline.lineTo(px,pz);
 }
 outline.closePath();
 const patch=mesh(freshSnow,new T.ShapeGeometry(outline),freshSnowMaterial,x,y,z,false);
 patch.rotation.x=-Math.PI/2;patch.rotation.z=turn;patch.receiveShadow=true;
}
function resize(){
 const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;
 const aspect=w/h;
 const viewHeight=isGarden?Math.max(15.65,22.15/aspect):isApartment?Math.max(15.0,25.5/aspect):Math.max(12.1,17.0/aspect);
 camera.left=-viewHeight*aspect/2;camera.right=-camera.left;
 camera.top=viewHeight/2;camera.bottom=-camera.top;camera.near=.1;camera.far=60;
 camera.updateProjectionMatrix();renderer.setSize(w,h);
}
new ResizeObserver(resize).observe(host);
resize();
const caster=new T.Raycaster();
const hoverBox=new T.BoxHelper(undefined,0x90d0c3);hoverBox.visible=false;
hoverBox.material.transparent=true;hoverBox.material.opacity=.54;world.add(hoverBox);
const viewOcclusion=new T.Raycaster();
viewOcclusion.far=14;
const wallFadeMeshes=Array.from(walls.values()).flatMap(w=>w.surfaces);
const wallsInWay=new Set(),directionToCamera=new T.Vector3(),viewOrigin=new T.Vector3();
let nextWallCheck=0;
function fadeWalls(pose,dt,clock){
 if(clock>=nextWallCheck){
  nextWallCheck=clock+.085;
  wallsInWay.clear();
  camera.getWorldDirection(directionToCamera).negate();
  for(const [dx,dy] of [[-.095,.75],[.095,.75],[0,.31],[0,1.13]]){
   viewOcclusion.set(viewOrigin.set(pose.x+dx,pose.y+dy,pose.z),directionToCamera);
   const hits=viewOcclusion.intersectObjects(wallFadeMeshes,false);
   for(const hit of hits)wallsInWay.add(hit.object.parent);
  }
 }
 const ease=1-Math.exp(-dt*9.6);
 for(const wall of walls.values()){
  const target=wallsInWay.has(wall.root)?.20:1;
  if(Math.abs(target-wall.fade)>.004)wall.fade+=(target-wall.fade)*ease;
  else wall.fade=target;
  wall.root.userData.faded=wall.fade<.52;
  for(const mesh of wall.surfaces){
   const mat=mesh.material,base=mat.userData.opacity??1;
   mat.transparent=wall.fade<.99||base<1;
   mat.depthWrite=!mat.transparent;
   mat.opacity=base*wall.fade;
  }
 }
}
let hovered=null;
export function highlightInteraction(event){
 const hit=event?.pointerType==='mouse'?pick(event):null;
 hovered=hit&&(hit.window||hit.light||hit.rest||hasPower(hit.kind)||['doorbell','keyboard'].includes(hit.kind))?hit.object:null;
 hoverBox.visible=Boolean(hovered);
 canvas.style.cursor=hit&&(hit.room||hit.window||hit.light||hit.item||hit.rest)?'pointer':'';
 canvas.title=hit?.rest?restingSpots[hit.rest].label:hit?.light?'开关这盏灯':hit?.window?(isApartment?'开关阳台门':'开关卧室外窗'):hasPower(hit?.kind)?'开关'+catalog[hit.kind].name:hit?.kind==='doorbell'?'按门铃':hit?.kind==='keyboard'?'敲键盘':'';

 if(hovered)hoverBox.setFromObject(hovered);
}

function screenPoint(event){
 const r=renderer.domElement.getBoundingClientRect();
 return new T.Vector2((event.clientX-r.left)/r.width*2-1,-(event.clientY-r.top)/r.height*2+1);
}
// These planes only receive placement rays. Decorations and table legs never select a tabletop.
const supportMaterial=new T.MeshBasicMaterial({visible:false});
const supportGuideMaterial=new T.LineBasicMaterial({color:0x89d9c3,transparent:true,opacity:.68});
const supportGuides=[];
for(const surface of [...layout.tables,...layout.displaySurfaces]){
 const target=mesh(world,new T.PlaneGeometry(surface.w,surface.d),supportMaterial,surface.x,surface.y+.002,surface.z,false);
 target.rotation.x=-Math.PI/2;
 target.userData.support=surface;
 tabletopTargets.push(target);
 const dx=surface.w/2-.02,dz=surface.d/2-.02;
 const corners=[[-dx,-dz],[dx,-dz],[dx,dz],[-dx,dz]]
  .map(([x,z])=>new T.Vector3(surface.x+x,surface.y+.025,surface.z+z));
 const guide=new T.LineLoop(new T.BufferGeometry().setFromPoints(corners),supportGuideMaterial);
 guide.visible=false;world.add(guide);
 supportGuides.push({surface,guide});
}
const hookGeometry=new T.TorusGeometry(.087,.017,6,14);
const hookMaterial=new T.MeshBasicMaterial({color:0xf2ca76,depthTest:false});
const hookHints=layout.hooks.map(hook=>{
 const mark=mesh(world,hookGeometry,hookMaterial,hook.x,hook.y+.08,hook.z,false);
 mark.visible=false;mark.renderOrder=6;
 return {hook,mark};
});
const tableMargins={teaTray:[.22,.17],books:[.16,.13],tilePot:[.19,.19],flowerVase:[.13,.13],turntable:[.24,.19],kettle:[.14,.13],fountain:[.20,.20],keyboard:[.23,.09],tv:[.37,.13],pan:[.21,.17],lamp:[.105,.105],radio:[.12,.10],speaker:[.13,.12],plant:[.12,.12]};
function tableFootprint(kind,angle){
 const [width,depth]=tableMargins[kind];
 const cos=Math.abs(Math.cos(angle)),sin=Math.abs(Math.sin(angle));
 return [width*cos+depth*sin,width*sin+depth*cos];
}
export function canRotateOnTable(item,angle){
 if(!Object.hasOwn(tableMargins,item.kind))return true;
 const support=tabletopTargets.map(target=>target.userData.support).find(surface=>
  surface.room===item.room&&Math.abs(surface.y-item.y)<.015&&
  Math.abs(item.x-surface.x)<=surface.w/2&&Math.abs(item.z-surface.z)<=surface.d/2);
 if(!support)return true;
 const [edgeX,edgeZ]=tableFootprint(item.kind,angle);
 return Math.abs(item.x-support.x)+edgeX<=support.w/2+1e-6&&
  Math.abs(item.z-support.z)+edgeZ<=support.d/2+1e-6;
}
export function pick(event,placement,kind,angle=0){
 const surface=placement?catalog[kind].surface:null;
 if(surface==='hang'){
  const rect=canvas.getBoundingClientRect();
  let nearest=null,distance=event.pointerType==='touch'?29:22;
  for(const {hook,mark} of hookHints){
   const p=mark.position.clone().project(camera);
   const d=Math.hypot(event.clientX-rect.left-(p.x/2+.5)*rect.width,event.clientY-rect.top-(.5-p.y/2)*rect.height);
   if(d<distance){nearest=hook;distance=d;}
  }
  return nearest;
 }
 caster.setFromCamera(screenPoint(event),camera);
 if(surface==='table'||surface==='floorOrTable'){
  const [edgeX,edgeZ]=tableFootprint(kind,angle);
  const fits=d=>d.w>=edgeX*2&&d.d>=edgeZ*2;
  const tableHits=caster.intersectObjects(tabletopTargets,false);
  const direct=tableHits.find(({object})=>fits(object.userData.support));
  let support=direct?.object.userData.support,point=direct?.point;
  if(!support&&surface==='table'){
   const pointer=screenPoint(event),rect=canvas.getBoundingClientRect();
   let nearest=event.pointerType==='touch'?20:13;
   for(const target of tabletopTargets){
    const d=target.userData.support;
    if(!fits(d))continue;
    const p=target.position.clone().project(camera);
    const distance=Math.hypot((p.x-pointer.x)*rect.width/2,(p.y-pointer.y)*rect.height/2);
    if(distance<nearest){support=d;point=d;nearest=distance;}
   }
  }
  if(support){
   const {x,z,w,d,y,room,placeName=null}=support;
   return {room,x:T.MathUtils.clamp(point.x,x-w/2+edgeX,x+w/2-edgeX),
    z:T.MathUtils.clamp(point.z,z-d/2+edgeZ,z+d/2-edgeZ),y,placeName,area:null};
  }
  if(surface==='table')return tableHits.length?{invalid:'这张台面太窄，试试亮起的台面。'}:null;
 }
 if(placement){
  const street=caster.intersectObjects(streetTargets,false).find(hit=>hit.face.normal.y>.99);
  if(street&&isOpenSpace(street.point.x,street.point.z,0)){
   return {room:'yard',...street.point,area:openGround.id,placeName:'街边'};
  }
 }
 const hits=caster.intersectObjects(targets,true);
 for(const hit of hits){
  let root=hit.object;
  while(root&&!targets.includes(root))root=root.parent;
  const d=root?.userData;if(!d||d.faded&&!placement)continue;
  if(!placement){
   if(isGarden&&d.surface==='floor'&&!walkable(hit.point.x,hit.point.z))continue;
   return {...d,object:root,x:hit.point.x,y:hit.point.y,z:hit.point.z};
  }
  if(d.surface!=='floor')continue;
  if(isGarden&&gardenCrossings.some(c=>c.id===d.area))return {invalid:'请把物品放在桥外，留出通行空间。'};
  if(surface==='outdoor'&&!outdoorRoom(d.room))return {invalid:'这个物品要放在屋外，可以点草坪或街边。'};
  const def=d.area===openGround.id?openGround:d.area?layout.outdoorAreas.find(r=>r.id===d.area):layout.rooms.find(r=>r.id===d.room);
  const x=T.MathUtils.clamp(hit.point.x,def.x-def.w/2+.12,def.x+def.w/2-.12);
  const z=T.MathUtils.clamp(hit.point.z,def.z-def.d/2+.12,def.z+def.d/2-.12);
  if(isGarden&&inPond(x,z))return {invalid:'水面上不能摆放物品。'};
  if(isGarden&&!walkable(x,z))return {invalid:'这里有障碍物，请换个位置。'};
  if(kind==='bucket'&&d.room===layout.drip.room&&!d.area&&Math.hypot(x-layout.drip.x,z-layout.drip.z)<.58)
   return {...layout.drip,y:0,area:null,placeName:null};
  if(d.area===openGround.id&&!isOpenSpace(x,z,0))continue;
  return {room:d.room,x,y:d.baseY??0,z,area:d.area??null,placeName:d.placeName??null};
 }
 return null;
}
let ghost;
export function previewItem(kind,point){
 const mode=kind?catalog[kind].surface:null;
 const onTables=mode==='table'||mode==='floorOrTable';
 for(const {surface,guide} of supportGuides){
  guide.visible=onTables&&surface.w>=tableMargins[kind][0]*2&&surface.d>=tableMargins[kind][1]*2;
 }
 const hanging=mode==='hang';
 for(const {mark} of hookHints){
  mark.visible=Boolean(hanging);
  if(hanging)mark.quaternion.copy(camera.quaternion);
 }
 if(!point){guide.visible=false;if(ghost)ghost.visible=false;return;}
 if(!ghost||ghost.userData.kind!==kind){
  if(ghost){world.remove(ghost);ghost.traverse(o=>{o.geometry?.dispose();if(o.material?.userData.preview)o.material.dispose();});}
  ghost=createItem({id:'preview',kind});
  const targetIndex=targets.indexOf(ghost);if(targetIndex>=0)targets.splice(targetIndex,1);
  ghost.userData.kind=kind;
  ghost.traverse(o=>{
   const target=targets.indexOf(o);if(target>=0)targets.splice(target,1);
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
const outsideLabels=(isGarden?layout.outdoorAreas.filter(area=>['entry','lane','bridge','stepping','rock-court'].includes(area.id)):[...layout.outdoorAreas,streetPoint]).map(area=>({
 area,el:badge(area.name,'room-tag outdoor-tag',()=>canvas.dispatchEvent(new CustomEvent('listen-room',{detail:area.id}))),
}));
const seatLabel=isGarden?badge('坐下听雨','room-tag pavilion-seat-tag',()=>canvas.dispatchEvent(new CustomEvent('garden-rest'))):null;
const hitLabel=badge('屋檐滴水','drip-tag',()=>canvas.dispatchEvent(new CustomEvent('place-drip')));
const placedLabel=badge('','item-tag');placedLabel.hidden=true;
const scratch=new T.Vector3();
export function markTutorialSpot(el,target){
 if(!target){el.hidden=true;return;}
 if(target.light){
  const lamp=tutorialLights.get(target.light);
  if(!lamp){el.hidden=true;return;}
  const point=lamp.root.getWorldPosition(new T.Vector3());
  positionBadge(el,point.x,point.y,point.z);
 }else positionBadge(el,target.x,target.y??.08,target.z);
 el.hidden=false;
}
function positionBadge(el,x,y,z){
 scratch.set(x,y,z).project(camera);
 el.style.left=((scratch.x/2+.5)*100)+'%';
 el.style.top=((.5-scratch.y/2)*100)+'%';
}
const skies={
 day:{sky:0xffedd3,key:3.83,ambient:2.29,ground:0xd9ddc5,position:[1,10,1],warm:0},
 night:{sky:0x91b5ef,key:1.15,ambient:1.20,ground:0x759082,position:[4,8,2],warm:1},
 dusk:{sky:0xffb685,key:2.66,ambient:1.59,ground:0xac9d96,position:[-7,4,-5],warm:.68},
 morning:{sky:0xffe5bf,key:3.25,ambient:2.25,ground:0xc4cebf,position:[-6,8,5],warm:0},
};
const sky=new T.Color(),lightTint=new T.Color(),groundTint=new T.Color();
for(const profile of Object.values(skies)){
 profile.sky=new T.Color(profile.sky);profile.ground=new T.Color(profile.ground);
 profile.position=new T.Vector3(...profile.position);
}
const lightPosition=new T.Vector3();
let rainAmount=.84,wetness=1,snowAmount=0,snowDepth=0,clock=0,lastFrame=0,lastDrip=0,flashAt=-3;

export const canvas=renderer.domElement;
export function animate(getState,onHit,onActivity,onMove){
 const shadowLightPosition=new T.Vector3(Infinity,Infinity,Infinity);
 let nextShadow=0,motionUpdated=0,actorWasMoving=false,previewFlashAt=-10,nextPreviewFlash=null;
 let sampleStart=0,sampleFrames=0;
 const frost=new T.Color(0xbecdd8);
 function frame(ms){
  requestAnimationFrame(frame);
  // Use sustained visible frame intervals, excluding a return from a hidden tab.
  if(isGarden){
   if(!sampleStart||document.hidden||ms-lastFrame>4000){sampleStart=ms;sampleFrames=0;}
   else if(++sampleFrames>=6&&ms-sampleStart>1500){
    const frameMs=(ms-sampleStart)/sampleFrames;
    const ratio=renderer.getPixelRatio(),max=Math.min(2,devicePixelRatio);
    const next=frameMs>45?Math.max(1,ratio-.18):frameMs<19?Math.min(max,ratio+.08):ratio;
    if(next!==ratio)renderer.setPixelRatio(next);
    sampleStart=ms;sampleFrames=0;
   }
  }
  const dt=Math.min(isGarden?.16:.05,(ms-lastFrame)/1000||.016);lastFrame=ms;clock+=dt;
  onActivity(dt,clock);
  const state=getState(),{listener,opened,time,rain,weather,lights,selected,bucket,placing}=state;
  const profile=weatherProfiles[weather];
  const mix=1-Math.exp(-dt*6);
  for(const [room,line] of floorOutlines){
   line.material.opacity=T.MathUtils.lerp(line.material.opacity,listener.room===room&&!listener.placeName? .40:0,mix);
  }
  rainAmount=T.MathUtils.lerp(rainAmount,profile.rain,mix);
  snowAmount=T.MathUtils.lerp(snowAmount,profile.snow,mix*.49);
  snowDepth=state.snowCover;
  world.fog.density=T.MathUtils.lerp(world.fog.density,profile.fog*.033,mix*.40);
  world.fog.color.lerp(sky.set(time==='night'?0x253c50:time==='dusk'?0x8b7b89:0xabc2ca),mix*.45);
  snowfall(clock,snowAmount,profile.wind);
  snowCover.forEach(patch=>{patch.visible=snowDepth>.014;patch.material.opacity=.50*snowDepth;});
  snowBanks.forEach(patch=>{patch.visible=snowDepth>.014;patch.material.opacity=.92*snowDepth;});
  freshSnow.visible=snowDepth>.025;freshSnowMaterial.opacity=snowDepth*.83;
  wetness=T.MathUtils.lerp(wetness,Number(rain),1-Math.exp(-dt*1.44));
  const period=lightingAt(state.minute);
  const a=skies[period.a],b=skies[period.b],progress=period.mix;
  const strength=T.MathUtils.lerp(a.key,b.key,progress);
  const warmth=T.MathUtils.lerp(a.warm,b.warm,progress);
  const lightFill=T.MathUtils.lerp(a.ambient,b.ambient,progress);
  moon.color.lerp(sky.copy(a.sky).lerp(b.sky,progress).multiply(lightTint.set(profile.tint)),mix*.37);
  moon.position.lerp(lightPosition.copy(a.position).lerp(b.position,progress),mix*.27);
  if(weather==='storm'&&!state.audioPlaying){
   if(nextPreviewFlash===null)nextPreviewFlash=clock+2+Math.random()*3.2;
   if(clock>=nextPreviewFlash){previewFlashAt=clock;nextPreviewFlash=clock+11+Math.random()*13;}
  }else nextPreviewFlash=null;
  const visibleFlash=state.audioPlaying?state.lightning:previewFlashAt;
  const flashAge=weather==='storm'?clock-(visibleFlash??-10):10;
  const lightning=flashAge<.42?(.76*Math.exp(-flashAge*22)+.53*Math.exp(-Math.abs(flashAge-.17)*39))*2.7:0;
  moon.intensity=T.MathUtils.lerp(moon.intensity,strength*profile.shade,mix*.38)+lightning*mix*.7;
  ambient.intensity=T.MathUtils.lerp(ambient.intensity,isGarden?lightFill*1.14:lightFill,mix*.38);
  groundMaterial.color.lerp(groundTint.copy(a.ground).lerp(b.ground,progress).lerp(frost,snowDepth*.28).multiplyScalar(1-Math.min(1,rainAmount)*.24),mix*.35);
  for(const [l,power,dayFactor,zone,id] of warm){
   const key=typeof zone==='function'?zone():zone;
   const on=key?Number(lightOn(state,key,id)):1;
   l.intensity=T.MathUtils.lerp(l.intensity,power*on*T.MathUtils.lerp(dayFactor,1,warmth),mix);
  }
  for(const {lighting,intensity,zone,id,property='emissiveIntensity'} of fixtureMaterials){
   lighting[property]=T.MathUtils.lerp(lighting[property],lightOn(state,zone,id)?intensity*(.16+.84*warmth):.002,mix);
  }
  asphalt.roughness=.94-wetness*.39;
  asphalt.color.copy(streetColor).multiplyScalar(1-wetness*.15).lerp(frost,snowDepth*.25);
  for(const {material,lamp} of streetReflections)material.opacity=wetness*(lamp?(lightOn(state,'yard',lamp)?(.08+.25*warmth):.018):.23);
  for(const [m,base] of yardTiles){
   m.roughness=.85-.44*wetness;m.metalness=.09*wetness;
   m.color.copy(base).multiplyScalar(1-.22*wetness);
  }
  for(const [tile,base] of outsideTiles){
   tile.roughness=.92-wetness*.24;tile.color.copy(base).multiplyScalar(1-wetness*.11).lerp(frost,snowDepth*.42);
  }
  puddles.forEach((m,i)=>{m.opacity=wetness*((i===0||i===4||i===5)?.58*T.MathUtils.lerp(.24,1,warmth):.35);});
  crowns.forEach((m,i)=>{m.rotation.z=Math.sin(clock*1.35+i*.52)*(.012+profile.wind*.051);});
  yardRain(clock,rainAmount);outsideRain(clock,rainAmount);updateGarden?.(clock,listener);updateHousePond?.(clock);
  for(const [o,side] of hinges)o.rotation.y=T.MathUtils.lerp(o.rotation.y,opened?-side*1.19:0,mix);
  const taps=state.items.get('windowRain')?.activity;
  const glassBurst=taps&&clock-taps.at<taps.duration;
  for(const {mark,y,phase} of paneRain){
   const cycle=(clock*.85+phase)%1;
   mark.visible=rainAmount>.08;
   mark.position.y=y-cycle*.093;
   mark.material.opacity=Math.min(.73,rainAmount*.65)*(opened?.37:1)*(glassBurst?.83:.44)*(1-cycle);
  }

  let actorMoved=false;
  for(const [id,g] of models){
   const item=state.items.get(id);
   if(g.userData.actor&&item&&actors.has(item.kind))actorMoved=followActor(g,item,clock)||actorMoved;
   if(g.userData.shade&&item)g.userData.shade.emissiveIntensity=T.MathUtils.lerp(g.userData.shade.emissiveIntensity,lightOn(state,item.room,'item-light-'+id)?.62:.009,mix);
   const powered=item&&isPowered(item);
   if(g.userData.tvLight){
    g.userData.tvScreen.visible=Boolean(powered);
    if(powered)g.userData.tvLight.intensity*=1+.028*Math.sin(21*clock);
    else g.userData.tvLight.intensity=0;
   }
   if(g.userData.record&&powered)g.userData.record.rotation.y-=dt*3.46;
   if(g.userData.waterRipple){
    const phase=(clock*.84)%1;
    g.userData.waterRipple.scale.setScalar(.33+.92*phase);
    g.userData.waterRipple.material.opacity=powered?(1-phase)*.63:0;
   }
   if(g.userData.swing){
    const age=clock-(item?.activity?.at??-10);
    const tap=age<1.13?Math.sin(age*15)*Math.exp(-age*2.9)*.20:0;
    const sway=Math.sin(clock*1.8)*(.01+profile.wind*.016);
    g.userData.swing.rotation.set(sway+tap,0,(sway+tap)*.65);
   }
   if(g.userData.blades&&!state.items.get(id)?.muted)g.userData.blades.rotation.z+=dt*10;
   if(g.userData.steam)g.userData.steam.forEach((o,i)=>{
    const t=(clock*.72+i/7)%1;
    o.position.set(Math.sin(t*9+i)*t*.12,.17+t*.78,Math.cos(t*7+i)*t*.075);
    const cooking=Boolean(powered);
    o.scale.setScalar(.6+t*1.4);o.material.opacity=(cooking?.36:.045)*Math.sin(t*Math.PI);
   });
   if(state.items.get(id)?.kind==='bucket')g.scale.setScalar(bucket?.id===id?1+Math.max(0,1-(clock-flashAt)*8)*.053:1);
  }
  if(actorMoved||actorWasMoving){if(clock-motionUpdated>.11||!actorMoved){motionUpdated=clock;onMove();}}
  actorWasMoving=actorMoved;
  const dripPeriod=1.72,cycle=Math.floor(clock/dripPeriod),phase=(clock%dripPeriod)/dripPeriod;
  if(cycle!==lastDrip){lastDrip=cycle;if(rain){flashAt=clock; if(bucket)onHit(bucket.id);}}
  const floor=bucket?.y+.42||.027;
  drop.visible=rainAmount>.03;drop.position.y=floor+((layout.drip.top??2.17)-floor)*(1-phase**2);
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
  syncWalker(traveler,listener,dt,.62);
  fadeWalls(listener,dt,clock);
  passerModels.forEach((model,index)=>{
   const pose=state.passer?.variant===index?state.passer:null;
   syncWalker(model,pose,dt,.39);
   if(model.userData.umbrella)model.userData.umbrella.visible=rain;
  });
  syncFlight(state.flight);
  syncNeighborhood(state.traffic);
  pointerTarget.visible=Boolean(listener.target);
  if(listener.target){
   const {x,z}=listener.target;
   pointerTarget.position.set(x,groundAt(x,z).y,z);
   pointerGround.material.opacity=.5+.13*Math.sin(clock*5);
  }
  for(const {shoe,at} of footprints){
   const visible=snowDepth>.045&&clock-at<32;
   shoe.visible=visible;
   if(visible)shoe.material.opacity=.43*snowDepth*Math.min(1,(32-(clock-at))*.16);
  }
  if(hovered)hoverBox.setFromObject(hovered);
  spot.position.y=T.MathUtils.lerp(spot.position.y,listener.y??0,mix);
  spot.position.x=listener.x;spot.position.z=listener.z;
  ring.scale.setScalar(1+Math.sin(clock*3)*.075);
  for(const def of layout.rooms){
   const label=labels.get(def.id);
   label.classList.toggle('current',listener.room===def.id&&!listener.placeName);
   const offset=(isGarden||isPondHouse)?[0,0]:isApartment?{bed:[.95,-.83],living:[.32,-.86],kitchen:[-.73,-.86],hall:[-3,.73],balcony:[.98,.55]}[def.id]:
    {bed:[-.54,.85],living:[.96,-.93],kitchen:[.48,-.19],yard:[-.83,.77]}[def.id];
   positionBadge(label,def.x+offset[0],.05,def.z+offset[1]);
  }
  for(const {area,el} of outsideLabels){
   el.classList.toggle('current',listener.placeName===area.name);
   positionBadge(el,area.x,area.y+.035,area.z+((isApartment||isGarden)?0:area.id==='grove'?.61:area.id==='garden'?-.63:area.id==='street'?-.23:area.id==='verge'||area.id==='sideyard'?0:.75));
  }
  if(seatLabel)positionBadge(seatLabel,gardenRest.pavilionSeat.x,.48,gardenRest.pavilionSeat.z+.16);
  const item=state.items.get(selected);
  placedLabel.hidden=!item||detached.has(item.kind);
  if(!placedLabel.hidden){
   placedLabel.textContent=catalog[item.kind].name;
   positionBadge(placedLabel,item.motionPosition?.x??item.x,item.y+({tv:1.14,pan:.44,chime:.13,fan:1.17,clock:.16,bucket:.66,plant:.84,radio:.61,person:1.49,dog:.91,cat:.75,bird:.53,speaker:.72,bicycle:.97}[item.kind]||.66),item.motionPosition?.z??item.z);
  }
  for(const {o,delay,period} of ripples){
   const p=(clock/period+delay)%1;
   o.scale.setScalar(.025+p*.22);o.material.opacity=rainAmount*(1-p)*.34;
  }
  if(isGarden&&clock>=nextShadow){
   if(actorMoved||moon.position.distanceToSquared(shadowLightPosition)>.018){
    renderer.shadowMap.needsUpdate=true;
    shadowLightPosition.copy(moon.position);
   }
   nextShadow=clock+.32;
  }
  renderer.render(world,camera);
 }
 const l=getState().listener;spot.position.set(l.x,l.y,l.z);traveler.position.copy(spot.position);
 requestAnimationFrame(frame);
}
