import {connections,isApartment,isGarden,isPowered,layout,outdoorRoom,passages} from './layout.js';
const materials={
 brick:{gain:.81,cutoff:.73},wood:{gain:1.59,cutoff:2.18},glass:{gain:1.19,cutoff:3.64},
};
const directionality={tv:.36,radio:.23,fan:.16,speaker:.32};
const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
export const roomAcoustics={
 bed:{tail:.19,decay:5.8,absorption:1200,reflections:[.013,.028,.046],level:.34},
 living:{tail:.37,decay:4.8,absorption:2200,reflections:[.021,.040,.066],level:.54},
 kitchen:{tail:.43,decay:4.1,absorption:4300,reflections:[.012,.025,.051],level:.73},
 ...(isApartment?{hall:{tail:.54,decay:3.9,absorption:2400,reflections:[.017,.041,.085],level:.76},
  balcony:{tail:.19,decay:5.5,absorption:3800,reflections:[.026,.054],level:.26}}:{}),
 ...(isGarden?{gallery:{tail:.24,decay:5.1,absorption:2800,reflections:[.022,.051],level:.36},
  pavilion:{tail:.21,decay:5.4,absorption:3100,reflections:[.024,.048],level:.30},
  bamboo:{tail:.11,decay:7,absorption:1750,reflections:[.035,.058],level:.17}}:{}),
 yard:{tail:.16,decay:6.5,absorption:2500,reflections:[.044,.083],level:.16},
};
const lerp=(a,b,w)=>a+(b-a)*w;
const windowPoint={x:4.5,z:1.85};
const doorwayRoutes=new Map();
for(const origin of Object.keys(roomAcoustics)){
 const pending=[[origin,[]]],visited=new Set([origin]);
 while(pending.length){
  const [room,route]=pending.shift();
  doorwayRoutes.set(origin+':'+room,route);
  for(const door of passages.filter(p=>p.rooms.includes(room))){
   const next=door.rooms.find(name=>name!==room);
   if(visited.has(next))continue;
   visited.add(next);pending.push([next,[...route,door]]);
  }
 }
}
function transmissionFor(source,from,to,listener,opened,wallMaterials){
 if(from===to||((isApartment||isGarden)&&outdoorRoom(from)&&outdoorRoom(to)))return {transmission:1,cutoff:18000,x:source.x,z:source.z,routeExtra:0};
 const route=doorwayRoutes.get(to+':'+from)??[];
 const edge=connections.find(([a,b])=>(a===from&&b===to)||(a===to&&b===from));
 const [,,wall,loss=.22,hz=850]=edge??[];
 const material=materials[wallMaterials.get(wall)]??{gain:1,cutoff:1};
 const door=route[0];
 const doorDistance=door?Math.hypot(listener.x-door.x,listener.z-door.z):0;
 // The path through one opening stays stronger than the leak through a solid wall.
 // Additional turns lose both level and high-frequency detail.
 const ratio=door?clamp((.96/(1+doorDistance*.34))*Math.pow(.64,route.length-1),.11,.92):0;
 let result={
  transmission:lerp(loss*material.gain,.95,ratio),
  cutoff:Math.min(17000,hz*material.cutoff+7800*ratio**1.26),
  x:lerp(source.x,door?.x??source.x,.81),z:lerp(source.z,door?.z??source.z,.81),
  routeExtra:route.length>1?.62*(route.length-1):0,
 };
 if(isApartment&&!opened&&route.includes(layout.door)){
  result.transmission*=.36;result.cutoff=Math.min(result.cutoff,1250);
 }
 if(!isApartment&&wall==='bed-out'&&opened){
  const d=Math.hypot(listener.x-windowPoint.x,listener.z-windowPoint.z);
  result={transmission:.89/(1+.067*d),cutoff:9800/(1+.081*d),x:lerp(source.x,windowPoint.x,.71),z:lerp(source.z,windowPoint.z,.71),routeExtra:.24};
 }
 return result;
}
export function listenerSpaces(listener,opened=true){
 const {room,x,z}=listener;
 let neighbor,weight=0;
 for(const door of passages){
  if(!door.rooms.includes(room)||(isApartment&&door===layout.door&&!opened))continue;
  const cross=Math.abs(door.axis==='z'?x-door.x:z-door.z);
  const distance=Math.abs(door.axis==='z'?z-door.z:x-door.x);
  const depth=.84,half=door.width/2;
  if(distance>=depth||cross>=half+.17)continue;
  const smooth=t=>t*t*(3-2*t);
  const along=1-distance/depth;
  const side=clamp((half+.17-cross)/.25,0,1);
  const mix=.5*smooth(along)*smooth(side);
  if(mix>weight){weight=mix;neighbor=door.rooms.find(name=>name!==room);}
 }
 return neighbor?[[room,1-weight],[neighbor,weight]]:[[room,1]];
}
function soundPath(source,from,listener,opened,materials,spaces){
 const [first,second]=spaces;
 const path=transmissionFor(source,from,first[0],listener,opened,materials);
 if(!second)return path;
 const other=transmissionFor(source,from,second[0],listener,opened,materials);
 return Object.fromEntries(Object.keys(path).map(key=>[key,lerp(path[key],other[key],second[1])]));
}
export function acoustics(item,listener,{opened,wallMaterials,rain,time,weather,snowCover=0},spaces=listenerSpaces(listener,opened)){
 const position=item.motionPosition??item;
 if(item.kind==='rain'){
  const levels={gain:0,pan:0,cutoff:0,indirect:0};
  for(const [room,weight] of spaces){
   const path=transmissionFor(position,item.room,room,listener,opened,wallMaterials);
   const values=outdoorRain(item,{...listener,room},opened,wallMaterials,rain,path);
   for(const name of Object.keys(levels))levels[name]+=values[name]*weight;
  }
  return levels;
 }
 const path=soundPath(position,item.room,listener,opened,wallMaterials,spaces);
 const dx=position.x-listener.x,dz=position.z-listener.z;
 const planarDistance=Math.hypot(dx,dz);
 const distance=Math.hypot(planarDistance,((item.y??0)-((listener.y??0)+(listener.earHeight??.82)))*.55)+path.routeExtra;
 const traffic=item.kind.endsWith('Pass');
 const distanceFalloff=1/(1+.16*distance+(traffic?.071:.115)*distance**2);
 const distanceCutoff=16000/(1+.09*distance+.035*distance**2);
 const angle=item.angle??0;
 const facing=planarDistance>.01?(-dx*Math.sin(angle)-dz*Math.cos(angle))/planarDistance:1;
 const offAxis=(directionality[item.kind]??0)*(1-facing)/2;
 const outsideShare=outdoorRoom(item.room)?1:spaces.find(([room])=>outdoorRoom(room))?.[1]??0;
 const muffling=outsideShare*snowCover*(.15+.48*clamp(planarDistance/8,0,1));
 const cutoff=Math.min(path.cutoff,distanceCutoff)*(1-offAxis*.6)*(1-muffling);
 const earX=path.x-listener.x,earZ=path.z-listener.z;
 const screenX=isApartment?.93*earX+.37*earZ:.835*earX-.55*earZ;
 const pan=clamp(screenX/(1.25+Math.hypot(earX,earZ)*.58)*.9,-.83,.83);
 let environment=item.presence??1;
 if(item.kind==='windowRain')environment=rain?.60*(!item.glassWall&&opened?.24:1):0;
 if(item.kind==='thunder')environment=weather==='storm'?1:0;
 if(outdoorRoom(item.room))environment*=1-muffling*.73;
 if(item.kind==='bird'&&weather==='storm')environment=.32;
 if(item.kind==='air')environment={night:.32,dusk:.68,morning:1,day:.80}[time]*(rain?.44:1)*(weather==='windy'?2.9:1);
 const level=item.muted||!isPowered(item)?0:item.volume*path.transmission*environment*(1-offAxis*.55);
 const direct=level*distanceFalloff;
 const roomMix=spaces.reduce((sum,[room,weight])=>sum+weight*roomAcoustics[room].level*
  (outdoorRoom(room)?1-.86*snowCover:1)*(item.room===room?1:.44),0);
 const indirect=level*roomMix*(.10+.29*distance/(distance+2))/(1+.11*distance);
 return {gain:direct,cutoff,pan,indirect};
}

function outdoorRain(item,listener,opened,wallMaterials,rain,path){
 // The rain falls across the whole yard. Indoors its clearest entrance is a nearby opening.
 const distance=Math.hypot(listener.x-windowPoint.x,listener.z-windowPoint.z);
 let exposure=1,cutoff=14500,pan=0;
 if(isGarden){
  if(listener.room==='gallery'||listener.room==='pavilion'){
   exposure=listener.room==='gallery'?.66:.78;
   cutoff=8200;
  }else if(listener.room==='living'){
   exposure=.40;cutoff=3900;
  }else if(listener.room==='bamboo'){
   exposure=.55;cutoff=6800;
  }
 }else if(isApartment){
  if(!outdoorRoom(listener.room)){
   exposure=clamp(path.transmission*.62,.040,.66);
   cutoff=clamp(path.cutoff*.83,680,7800);
   if(listener.room==='hall'){
    const dx=layout.door.x-listener.x,dz=layout.door.z-listener.z;
    const d=Math.hypot(dx,dz);
    exposure=opened?.60/(1+.20*d):.14/(1+.13*d);
    cutoff=opened?9600/(1+.11*d):1200;
    pan=clamp((dx*.93+dz*.37)*.09,-.35,.35);
   }
  }
 }else if(listener.room==='bed'){
  const glass=wallMaterials.get('bed-out')==='glass';
  exposure=opened?.60/(1+.15*distance):glass?.20:.13;
  cutoff=opened?8600/(1+.12*distance):glass?2200:1050;
  pan=clamp((.835*(windowPoint.x-listener.x)-.55*(windowPoint.z-listener.z))*.10,-.27,.27);
 }else if(listener.room!=='yard'){
  exposure=clamp(path.transmission*.61,.12,.43);
  cutoff=clamp(path.cutoff*.82,850,6500);
 }
 const gain=rain&&!item.muted?item.volume*exposure*(outdoorRoom(listener.room)?.61:.53):0;
 return {gain,cutoff,pan,indirect:outdoorRoom(listener.room)?0:gain*.055};
}

export function roomImpulse(ctx,profile,seed){
 const sr=ctx.sampleRate,length=Math.ceil(profile.tail*sr);
 const buffer=ctx.createBuffer(2,length,sr);
 const filter=1-Math.exp(-2*Math.PI*profile.absorption/sr);
 const noise=()=>{
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return seed/2147483648-1;
 };
 for(let channel=0;channel<2;channel++){
  const out=buffer.getChannelData(channel);
  let low=0;
  const lead=Math.round(sr*.009);
  for(let i=lead;i<length;i++){
   low+=filter*(noise()-low);
   const age=(i-lead)/(length-lead);
   out[i]=low*Math.exp(-profile.decay*age)*Math.min(1,age*34)*.37;
  }
  profile.reflections.forEach((delay,index)=>{
   const start=Math.round(sr*(delay+channel*.0027));
   for(let j=0;j<72&&start+j<length;j++)out[start+j]+=(j%2?-.6:1)*Math.exp(-j/11)*(.46/(1+index));
  });
 }
 return buffer;
}
