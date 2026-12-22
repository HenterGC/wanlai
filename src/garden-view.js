import {garden, gardenObstacles, inPond} from './garden-layout.js';

const width=1527,height=1030;

// World coordinates drive footsteps, spatial audio and saved placements.
// The last two coordinates place the same landmarks on the supplied artwork.
export const gardenImagePoints=[
 ['entry',5.25,5.14,1179,870],
 ['door',5.28,5.65,1205,919],
 ['lane',5.28,6.45,1194,969],
 ['lane-west',-5.16,6.45,78,739],
 ['lane-east',6.13,6.45,1265,991],
 ['entry-turn',3.10,4.23,1063,776],
 ['east-turn',3.97,3.03,1138,644],
 ['east',4.55,.57,1120,561],
 ['east-bridge',4.50,-.85,1091,502],
 ['north-east',4.55,-1.65,1081,467],
 ['bamboo-door',4.75,-2.90,1106,417],
 ['bamboo-step',4.76,-3.55,1154,324],
 ['bamboo',4.85,-4.15,1249,247],
 ['bamboo-end',5.40,-5.12,1316,219],
 ['hall-east',2.56,-3.66,964,390],
 ['hall-steps',.73,-3.49,778,386],
 ['living',.73,-4.25,790,339],
 ['hall-west',-2.21,-3.46,617,342],
 ['north-west',-4.73,-3.61,495,311],
 ['gallery-north',-4.87,-1.67,321,396],
 ['gallery',-4.86,1.51,192,488],
 ['west-turn',-4.51,4.05,142,557],
 ['west-bank',-3.58,4.11,240,585],
 ['south',-.37,4.11,593,719],
 ['south-east',2.85,4.11,966,774],
 ['pavilion-door',-4.13,-.52,340,461],
 ['pavilion',-3.87,-.52,387,469],
 ['seat-approach',-3.85,-.15,413,477],
 ['seat',-3.22,.21,453,482],
];
const byId=new Map(gardenImagePoints.map(point=>[point[0],point]));
const lanePaths=[
 ['lane-west','lane','lane-east'],['lane','door','entry','entry-turn','south-east'],
 ['south-east','south','west-bank','west-turn','gallery','gallery-north','north-west'],
 ['south-east','east-turn','east','east-bridge','north-east','bamboo-door','bamboo-step','bamboo','bamboo-end'],
 ['north-east','hall-east','hall-steps','hall-west','north-west'],['hall-steps','living'],
 ['gallery-north','pavilion-door','pavilion','seat-approach'],
];
const paths=lanePaths.flatMap(path=>path.slice(1).map((id,index)=>[byId.get(path[index]),byId.get(id)]));
const tablePixels=[[435,455],[799,316]];
const hookPixels=[[188,429]];
const dripPixel=[161,528];

// Each switch controls the light source and its nearby reflected light.
export const gardenLights=[
 ['entrance-wall','yard','入口壁灯',1214,731,[[1208,749,53,69],[1195,800,115,73]]],
 ['entrance-floor','yard','小院地灯',966,800,[[969,800,132,82]]],
 ['willow','yard','柳岸地灯',821,729,[[821,729,80,66]]],
 ['east-path','yard','叠石地灯',1191,545,[[1190,544,105,90]]],
 ['east-window','yard','东墙花窗灯',1369,530,[[1369,530,77,73]]],
 ['north-window','yard','北侧花窗灯',1286,459,[[1287,461,54,61]]],
 ['bamboo-doorway','bamboo','竹庭门灯',1112,374,[[1114,377,44,62]]],
 ['bamboo-floor','bamboo','竹庭地灯',1164,270,[[1147,250,101,91]]],
 ['rear-door','bamboo','后门灯',1328,198,[[1325,207,65,65]]],
 ['hall-main','living','水厅主灯',778,295,[[800,307,95,64],[780,454,53,117]]],
 ['hall-west-window','living','水厅西窗灯',679,273,[[680,281,53,52]]],
 ['hall-east-window','living','水厅东窗灯',924,318,[[927,319,61,55]]],
 ['hall-west-path','living','水厅西侧地灯',613,320,[[613,324,67,61],[618,415,40,88]]],
 ['hall-east-path','living','水厅东侧地灯',980,413,[[981,414,81,68]]],
 ['pavilion','pavilion','听雨亭灯',438,412,[[442,443,85,82],[444,575,40,102]]],
 ['gallery-middle','gallery','临水廊灯',225,418,[[222,443,65,78]]],
 ['gallery-front','gallery','廊口灯',138,521,[[139,532,70,62]]],
];

function project(x,z){
 const base=(x,z)=>[699+87*x-25*z,509+27*x+42*z];
 // Follow the same on-image paths used for point picking at the center of each corridor.
 let nearest=.51,center=null;
 for(const [a,b] of paths){
  const dx=b[1]-a[1],dz=b[2]-a[2];
  const t=Math.max(0,Math.min(1,((x-a[1])*dx+(z-a[2])*dz)/(dx*dx+dz*dz)));
  const lateralX=x-a[1]-dx*t,lateralZ=z-a[2]-dz*t;
  const distance=Math.hypot(lateralX,lateralZ);
  if(distance>=nearest)continue;
  nearest=distance;
  center=[a[3]+(b[3]-a[3])*t+43*lateralX-10*lateralZ,a[4]+(b[4]-a[4])*t+11*lateralX+27*lateralZ];
 }
 const [u,v]=base(x,z);
 let du=0,dv=0,total=0;
 for(const [,wx,wz,px,py] of gardenImagePoints){
  const distance=Math.hypot(x-wx,z-wz);
  if(distance<.001)return [px,py];
  const [bx,by]=base(wx,wz),weight=1/distance**4;
  du+=(px-bx)*weight;dv+=(py-by)*weight;total+=weight;
 }
 const blended=[u+du/total,v+dv/total];
 if(!center)return blended;
 const weight=Math.min(1,(.51-nearest)/.23);
 return blended.map((value,i)=>value+(center[i]-value)*weight);
}
function distanceToSegment(u,v,a,b){
 const dx=b[3]-a[3],dy=b[4]-a[4];
 const t=Math.max(0,Math.min(1,((u-a[3])*dx+(v-a[4])*dy)/(dx*dx+dy*dy)));
 return {t,distance:Math.hypot(u-a[3]-dx*t,v-a[4]-dy*t)};
}
function alongPath(u,v,radius){
 let result=null,best=radius;
 for(const [a,b] of paths){
  const {t,distance}=distanceToSegment(u,v,a,b);
  if(distance>=best)continue;
  best=distance;
  const x=a[1]+(b[1]-a[1])*t,z=a[2]+(b[2]-a[2])*t;
  result={x,z};
 }
 return result;
}
const within=(point,x,y,radius)=>Math.hypot(point[0]-x,point[1]-y)<=radius;

export function createGardenView(host,input){
 const artwork=document.createElement('div');
 artwork.className='garden-artwork';
 const picture=document.createElement('img');
 picture.src=document.querySelector('#garden-image').content;
 picture.alt='苏州园林雨夜。白墙围着池塘，左侧是临水廊和听雨亭，后方是水厅和竹庭。';
 picture.draggable=false;
 const weather=document.createElement('canvas');
 weather.className='garden-weather';
 weather.width=960;weather.height=Math.round(960*height/width);
 const effects=weather.getContext('2d');
 const sprites=document.createElement('canvas');
 sprites.className='garden-sprites';
 const spriteContext=sprites.getContext('2d');
 artwork.append(picture,weather,sprites);
 host.prepend(artwork);

 const switchControls=gardenLights.map(([key,zone,name,x,y,glows])=>{
  const id='garden-light-'+key;
  const shades=glows.map(([cx,cy,rx,ry])=>{
   const shade=document.createElement('div');
   shade.className='garden-lamp-shade';
   Object.assign(shade.style,{left:cx/width*100+'%',top:cy/height*100+'%',width:2*rx/width*100+'%',height:2*ry/height*100+'%'});
   picture.after(shade);
   return shade;
  });
  const button=document.createElement('button');
  button.type='button';
  button.className='garden-switch';
  button.dataset.fixture=id;
  button.setAttribute('aria-label',name);
  button.title='开关'+name;
  Object.assign(button.style,{left:x/width*100+'%',top:y/height*100+'%'});
  button.addEventListener('click',()=>input.dispatchEvent(new CustomEvent('switch-fixture',{detail:id})));
  artwork.append(button);
  return {id,zone,button,shades};
 });
 const sit=document.createElement('button');
 sit.type='button';sit.className='garden-sit';sit.textContent='坐下听雨';
 sit.style.left='32.4%';sit.style.top='46.3%';
 sit.addEventListener('click',()=>input.dispatchEvent(new CustomEvent('garden-rest')));
 artwork.append(sit);

 let frame={x:0,y:0,w:0,h:0};
 function resize(){
  const w=Math.min(host.clientWidth,host.clientHeight*width/height),h=w*height/width;
  frame={w,h,x:(host.clientWidth-w)/2,y:(host.clientHeight-h)/2};
  Object.assign(artwork.style,{width:w+'px',height:h+'px',left:frame.x+'px',top:frame.y+'px'});
  const ratio=Math.min(devicePixelRatio,2);
  sprites.width=Math.max(1,Math.round(w*ratio));
  sprites.height=Math.max(1,Math.round(h*ratio));
 }
 new ResizeObserver(resize).observe(host);
 resize();
 function screen(u,v){return [frame.x+frame.w*u/width,frame.y+frame.h*v/height];}
 function position(point){
  if(Math.hypot(point.x-garden.drip.x,point.z-garden.drip.z)<.025)return dripPixel;
  const hookIndex=garden.hooks.findIndex(hook=>Math.hypot(point.x-hook.x,point.z-hook.z)<.025&&point.y===hook.y);
  if(hookIndex!==-1)return hookPixels[hookIndex];
  const tableIndex=garden.tables.findIndex(t=>Math.hypot(point.x-t.x,point.z-t.z)<.32&&Math.abs(point.y-t.y)<.015);
  if(tableIndex!==-1)return tablePixels[tableIndex];
  return project(point.x,point.z);
 }
 function pointer(event){
  const bounds=artwork.getBoundingClientRect();
  return [(event.clientX-bounds.left)/bounds.width*width,(event.clientY-bounds.top)/bounds.height*height];
 }
 function pick(event,surface,kind,items,tableFits){
  const [u,v]=pointer(event);
  if(u<0||v<0||u>width||v>height)return null;
  const scale=width/Math.max(1,frame.w),touch=event.pointerType==='touch';
  if(surface==='hang')return garden.hooks.find((hook,i)=>within(hookPixels[i],u,v,Math.min(62,scale*(touch?19:14))))??null;
  if(surface==='table'||surface==='floorOrTable'){
   const table=garden.tables.find((t,i)=>within(tablePixels[i],u,v,Math.min(51,scale*(touch?19:14))));
   if(table)return tableFits(table)?{...table,area:null}:{invalid:'这张台面太窄，试试另一张亮起的台面。'};
   if(surface==='table')return null;
  }
  if(kind==='bucket'&&within(dripPixel,u,v,Math.min(48,scale*15)))return {...garden.drip,y:0,area:null,placeName:null};
  if(!surface){
   for(const item of items){
    const [x,y]=position(item.motionPosition??item);
    if(within([x,y-11],u,v,Math.min(40,scale*(touch?14:11))))return {item:item.id,kind:item.kind};
   }
  }
  if(!surface&&within([453,482],u,v,Math.min(30,scale*(touch?14:12))))return {rest:'pavilionSeat'};
  const point=alongPath(u,v,Math.min(34,scale*(touch?15:12)));
  if(surface&&!point)return {invalid:'请沿石径、廊道或小院选落点。'};
  if(surface&&(inPond(point.x,point.z)||gardenObstacles.some(o=>Math.abs(o.x-point.x)<o.w/2+.06&&Math.abs(o.z-point.z)<o.d/2+.06))){
   return {invalid:'这里摆不下，试试旁边的空地。'};
  }
  return point;
 }
 const guides=[...tablePixels,...hookPixels].map(([x,y])=>{
  const el=document.createElement('span');
  el.className='garden-placement-guide';el.hidden=true;
  el.style.left=x/width*100+'%';el.style.top=y/height*100+'%';artwork.append(el);
  return el;
 });
 function showGuides(surface,tableFits){
  garden.tables.forEach((table,i)=>{guides[i].hidden=!['table','floorOrTable'].includes(surface)||!tableFits(table);});
  garden.hooks.forEach((_,i)=>{guides[tablePixels.length+i].hidden=surface!=='hang';});
 }
 function applyLights(state){
  for(const {id,zone,button,shades} of switchControls){
   const on=state.lightOverrides.get(id)??state.lights[zone];
   const value=String(Boolean(on));
   if(button.getAttribute('aria-pressed')===value)continue;
   button.setAttribute('aria-pressed',value);
   for(const shade of shades)shade.classList.toggle('unlit',!on);
  }
 }
 const particles=Array.from({length:136},(_,i)=>({
  x:(i*.6180339887)%1,y:(i*.4142135624)%1,speed:.58+(i%15)*.057,
 }));
 const water=[[440,548],[517,518],[582,465],[644,533],[730,495],[663,579],[779,565],[802,469],[542,623],[626,661],[709,617],[856,521]];
 function drawWeather(clock,{rain,snow,fog,wind,brightness,lightning}){
  const w=weather.width,h=weather.height;
  effects.clearRect(0,0,w,h);
  if(fog>.17){
   const mist=effects.createLinearGradient(0,0,0,h);
   mist.addColorStop(0,'rgba(158,182,197,'+Math.min(.54,fog*.35)+')');
   mist.addColorStop(1,'rgba(146,167,177,'+Math.min(.3,fog*.16)+')');
   effects.fillStyle=mist;effects.fillRect(0,0,w,h);
  }
  if(rain>.02){
   effects.beginPath();
   effects.strokeStyle='rgba(170,204,228,'+Math.min(.33,rain*.24)+')';
   effects.lineWidth=.75;
   for(const {x,y,speed} of particles.slice(0,Math.ceil(rain*80))){
    const py=((y+clock*.43*speed)%1)*h,px=((x+2-clock*(.025+wind*.016)%1)%1)*w;
    const length=9+speed*7+rain*7;
    effects.moveTo(px,py);effects.lineTo(px-length*(.13+wind*.09),py+length);
   }
   effects.stroke();
   water.forEach(([x,y],i)=>{
    const phase=(clock*.69+i*.381)%1;
    if(phase>.8)return;
    effects.beginPath();
    effects.strokeStyle='rgba(168,218,236,'+rain*(1-phase)*.22+')';
    effects.ellipse(x/width*w,y/height*h,1+11*phase,.4+4*phase,0,0,Math.PI*2);effects.stroke();
   });
  }
  if(snow>.02){
   effects.fillStyle='rgba(224,239,248,.72)';
   for(const {x,y,speed} of particles.slice(0,Math.ceil(snow*115))){
    const py=((y+clock*.098*speed)%1)*h,px=((x+1+Math.sin(clock*.67+y*9)*.054)%1)*w;
    effects.beginPath();effects.arc(px,py,.65+speed*.65,0,Math.PI*2);effects.fill();
   }
  }
  if(lightning>.01){effects.fillStyle='rgba(191,218,255,'+Math.min(.39,lightning*.12)+')';effects.fillRect(0,0,w,h);}
  artwork.style.setProperty('--garden-brightness',brightness.toFixed(2));
 }
 function drawSprites(entries){
  spriteContext.clearRect(0,0,sprites.width,sprites.height);
  entries.sort((a,b)=>a.y-b.y);
  const scale=sprites.width/width;
  for(const {image,x,y,size,opacity=1} of entries){
   spriteContext.globalAlpha=opacity;
   spriteContext.drawImage(image,(x-size/2)*scale,(y-size*.743)*scale,size*scale,size*scale);
  }
  spriteContext.globalAlpha=1;
 }
 return {screen,position,pick,showGuides,applyLights,drawWeather,drawSprites};
}
