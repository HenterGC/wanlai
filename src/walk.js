import {housePond} from './pond-house.js';
import {weatherProfiles} from './weather.js';
import {apartmentFurniture} from './apartment-layout.js';
import {gardenObstacles,inPond,crossingAt,crossingHeight,insideGarden} from './garden-layout.js';
import {bedroomBed,isApartment,isGarden,isPondHouse,layout,passages} from './layout.js';

const spacing=.20, body=.145;
const roomAt=(x,z)=>layout.rooms.find(r=>Math.abs(x-r.x)<=r.w/2&&Math.abs(z-r.z)<=r.d/2)?.id;
const inside=(x,z,r)=>Math.abs(x-r.x)<r.w/2&&Math.abs(z-r.z)<r.d/2;
const furniture=[...layout.tables,...(isGarden?gardenObstacles:isApartment?apartmentFurniture:isPondHouse?[{x:1.47,z:-3.85,w:2.34,d:.69},{x:.99,z:-2.83,w:1.15,d:.63},{x:5.54,z:-3.81,w:1.27,d:.58},{x:-3.17,z:-3.38,w:1.60,d:1.55},{x:3.28,z:-3.71,w:1.34,d:.54},{x:-3.78,z:.44,w:.64,d:1.79}]:[
 {x:-2.77,z:-1.47,w:2.40,d:.91},
 {x:-4.28,z:-3.78,w:.48,d:.51},
 {x:-.78,z:-4.40,w:.77,d:.38},
 {x:4.04,z:-3.38,w:.86,d:.91},
 {x:3.37,z:.49,w:1.14,d:.57},
 {x:-4.36,z:1.14,w:.89,d:1.20},
 bedroomBed,
 {x:-3.02,z:4.91,w:.50,d:.52,angle:Math.PI*.15},
])];
function blocks(x,z,r){
 const angle=r.angle??0,dx=x-r.x,dz=z-r.z;
 return Math.abs(dx*Math.cos(angle)-dz*Math.sin(angle))<r.w/2+body&&
  Math.abs(dx*Math.sin(angle)+dz*Math.cos(angle))<r.d/2+body;
}
function boundary(x,z,r){
 const left=r.x-r.w/2,right=r.x+r.w/2,top=r.z-r.d/2,bottom=r.z+r.d/2;
 return x>left-.18&&x<right+.18&&z>top-.18&&z<bottom+.18&&
  Math.min(Math.abs(x-left),Math.abs(x-right),Math.abs(z-top),Math.abs(z-bottom))<.18;
}
export function walkable(x,z,items=[]){
 if(isPondHouse&&((x-housePond.x)/(housePond.w/2+body))**2+((z-housePond.z)/(housePond.d/2+body))**2<1)return false;
 if(Math.abs(x)>20||Math.abs(z)>20)return false;
 if(isGarden){
  const street=z>=8.87&&z<=10.17&&Math.abs(x)<11.5;
  if((!insideGarden(x,z)&&!street)||inPond(x,z))return false;
  if(!roomAt(x,z)&&[[-.09,0],[.09,0],[0,-.09],[0,.09]].some(([dx,dz])=>inPond(x+dx,z+dz)))return false;
 }
 if(!isGarden&&layout.rooms.some(room=>boundary(x,z,room))){
  const gap=passages.some(p=>p.axis==='z'?Math.abs(z-p.z)<.25&&Math.abs(x-p.x)<p.width/2-body:
   Math.abs(x-p.x)<.25&&Math.abs(z-p.z)<p.width/2-body);
  const gate=!isApartment&&!isPondHouse&&Math.abs(x+2.02)<.43&&Math.abs(z-4.10)<.29;
  if(!gap&&!gate)return false;
 }
 if(isApartment){
  const stairs=layout.stairs,distance=Math.abs(z-stairs.z);
  if(x>stairs.left+.15&&x<stairs.right-.04&&Math.abs(distance-stairs.width/2)<.18)return false;
 }
 if(furniture.some(r=>blocks(x,z,r)))return false;
 return !items.some(item=>{
  const size={bench:[1.22,.43],bicycle:[.42,1.25],bucket:[.50,.50],fan:[.36,.36],plant:[.35,.35],speaker:[.32,.32],fridge:[.57,.60],fountain:[.46,.46],tilePot:[.34,.34],rainJar:[.56,.56],stoneLantern:[.46,.46]}[item.kind];
  return size&&blocks(x,z,{...item,w:size[0],d:size[1]});
 });
}
export function groundAt(x,z){
 const room=roomAt(x,z);
 if(isGarden){
  const crossing=crossingAt(x,z);
  if(crossing)return {x,z,y:crossingHeight(crossing,x,z),room:'yard',area:crossing.id,placeName:crossing.name,surface:'stone',sheltered:false};
  const def=layout.rooms.find(r=>r.id===room);
  const area=layout.outdoorAreas.find(r=>inside(x,z,r));
  return {x,z,y:0,room:room??'yard',placeName:room?null:area?.name,
   surface:def?.surface??'stone',sheltered:['gallery','pavilion','living'].includes(room)};
 }
 if(isApartment){
  const stairs=layout.stairs;
  if(x>=stairs.left&&x<stairs.right&&Math.abs(z-stairs.z)<stairs.width/2)
   return {x,z,y:stairs.bottom*(stairs.right-x)/(stairs.right-stairs.left),room:'yard',placeName:'楼梯入口',surface:'stone',sheltered:true};
  if(room){
   const rug=(room==='bed'&&Math.abs(x+5.65)<.52&&Math.abs(z+2.04)<.69)||
    (room==='living'&&Math.abs(x+.96)<1.04&&Math.abs(z+1.59)<1.17);
   return {x,z,y:0,room,placeName:null,surface:rug?'carpet':layout.rooms.find(def=>def.id===room).surface};
  }
 }
 if(room){
  const onRug=(room==='bed'&&Math.abs(x-1.26)<1.045&&Math.abs(z-2.35)<1.205)||
   (room==='living'&&Math.abs(x+2.64)<1.465&&Math.abs(z+1.99)<1.175);
  return {x,z,y:layout.rooms.find(r=>r.id===room)?.y??0,room,placeName:null,surface:onRug?'carpet':room==='living'?'wood':room==='kitchen'?'tile':'stone'};
 }
 const area=layout.outdoorAreas.find(r=>inside(x,z,r));
 const onStreet=z>6.45&&z<10.75;
 const asphalt=z>7.25&&z<10.08;
 const onPaver=area?.id==='path'?Math.abs(x+2.2)<.52:
  area?.id==='garden'?Math.abs(x-5.25)<.42:area?.id==='grove'&&Math.abs(x+5.91)<.40;
 let y=area?.y??layout.outdoorGround.y;
 if(!isApartment&&Math.abs(x+2.02)<.48&&z>=3.96&&z<4.38)y=-(z-3.96)*.93;
 return {x,z,y,room:'yard',placeName:area?.name??(onStreet?'街边':'屋外空地'),surface:onStreet?(asphalt?'asphalt':'stone'):area?.surface??(onPaver?'stone':'grass'),snowFactor:onStreet?.28:onPaver?.48:1};
}
function visible(a,b,items){
 const count=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/(isGarden?.008:.071));
 for(let i=1;i<=count;i++){
  const p=i/count;
  if(!walkable(a.x+(b.x-a.x)*p,a.z+(b.z-a.z)*p,items))return false;
 }
 return true;
}
const toGrid=p=>({x:Math.round(p.x/spacing),z:Math.round(p.z/spacing)});
const toWorld=p=>({x:p.x*spacing,z:p.z*spacing});
function nearest(point,items,requiredRoom){
 const origin=toGrid(point);
 let found=null,min=Infinity;
 for(let x=-13;x<=13;x++)for(let z=-13;z<=13;z++){
  const cell={x:origin.x+x,z:origin.z+z};
  const p=toWorld(cell),d=Math.hypot(point.x-p.x,point.z-p.z);
  if(d>=min||!walkable(p.x,p.z,items)||(requiredRoom&&groundAt(p.x,p.z).room!==requiredRoom))continue;
  found=cell;min=d;
 }
 return found;
}
export function findWalk(start,goal,items=[]){
 const from=nearest(start,items);
 const to=nearest(goal,items,goal.room)??nearest(goal,items);
 if(!from||!to)return [];
 const target=walkable(goal.x,goal.z,items)?{x:goal.x,z:goal.z}:toWorld(to);
 if(visible(start,target,items))return [target];
 const key=p=>p.x+','+p.z;
 const nodes=new Map(),front=[];
 const maxX=Math.max(from.x,to.x,31)+12,minX=Math.min(from.x,to.x,isApartment?Math.floor(layout.stairs.left/spacing):-34)-12;
 const maxZ=Math.max(from.z,to.z,37)+12,minZ=Math.min(from.z,to.z,-25)-12;
 const cached=new Map();
 function valid(cell){
  const id=key(cell);
  if(!cached.has(id)){const p=toWorld(cell);cached.set(id,walkable(p.x,p.z,items));}
  return cached.get(id);
 }
 const origin={...from,cost:0,score:0,from:null};nodes.set(key(origin),origin);front.push(origin);
 let destination=null;
 while(front.length){
  let best=0;
  for(let i=1;i<front.length;i++)if(front[i].score<front[best].score)best=i;
  const current=front.splice(best,1)[0];
  if(nodes.get(key(current))!==current)continue;
  if(current.x===to.x&&current.z===to.z){destination=current;break;}
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
   const next={x:current.x+dx,z:current.z+dz};
   if(next.x<minX||next.x>maxX||next.z<minZ||next.z>maxZ||!valid(next))continue;
   if(dx&&dz&&(!valid({x:next.x,z:current.z})||!valid({x:current.x,z:next.z})))continue;
   if(!visible(toWorld(current),toWorld(next),items))continue;
   const cost=current.cost+(dx&&dz?Math.SQRT2:1),id=key(next);
   if(cost>=(nodes.get(id)?.cost??Infinity))continue;
   const entry={...next,cost,score:cost+Math.hypot(next.x-to.x,next.z-to.z),from:current};
   nodes.set(id,entry);front.push(entry);
  }
 }
 if(!destination)return [];
 const route=[];
 for(let n=destination;n;n=n.from)route.push(toWorld(n));
 route.reverse();
 if(visible(route.at(-1),target,items))route.push(target);
 const reduced=[];
 let anchor=start,index=0;
 while(index<route.length){
  let last=index;
  while(last+1<route.length&&visible(anchor,route[last+1],items))last++;
  anchor=route[last];reduced.push(anchor);index=last+1;
 }
 return reduced;
}

export function createWalker(start){
 const strideLength=.53, stridePhase=Math.PI/strideLength;
 let position=groundAt(start.x,start.z),route=[],stride=0,alternate=1;
 const controller={
  pose:{...position,angle:Math.PI*.19,moving:false,phase:-Math.PI/2,target:null},
  go(destination,items){
   route=findWalk(position,destination,items);
   controller.pose.target=route.at(-1)??null;
   return route.length>0;
  },
  tick(dt,onStep){
   if(!route.length){controller.pose.moving=false;return false;}
   let remaining=dt*(position.room==='yard'?1.68:1.43);
   while(route.length&&remaining>0){
    const next=route[0],dx=next.x-position.x,dz=next.z-position.z,length=Math.hypot(dx,dz);
    const travel=Math.min(length,remaining);
    if(length>1e-5){
     const angle=Math.atan2(dx,dz);
     position=groundAt(position.x+dx*travel/length,position.z+dz*travel/length);
     Object.assign(controller.pose,position,{angle});
     stride+=travel;remaining-=travel;
     controller.pose.phase+=travel*stridePhase;
     while(stride>=strideLength){
      stride-=strideLength;alternate*=-1;
      onStep(groundAt(position.x-Math.sin(angle)*stride,position.z-Math.cos(angle)*stride),angle,alternate);
     }
    }
    if(travel>=length-1e-6)route.shift();
   }
   controller.pose.moving=route.length>0;
   if(!route.length){
    controller.pose.target=null;controller.pose.phase=-Math.PI/2;stride=0;alternate=1;
   }
   return true;
  },
 };
 return controller;
}

// One unhurried pass at a time, with long quiet intervals.
export function createStreetLife(random=Math.random){
 const travel=layout.street?.passerDistance??23;
 let time=0,next=12+random()*10,pass=null;
 return (dt,onStep,onDog)=>{
  time+=dt;
  if(!pass&&time>=next){
   const direction=random()<.5?1:-1;
   pass={at:time,direction,stride:0,reacted:false,variant:Math.floor(random()*3),speed:.89+random()*.45};
  }
  if(!pass)return null;
  const age=time-pass.at,distance=age*pass.speed;
  if(distance>=travel){pass=null;next=time+19+random()*44;return null;}
  const x=-pass.direction*(travel/2-distance),z=7.02+pass.variant*.036;
  const pose={...groundAt(x,z),angle:pass.direction*Math.PI/2,moving:true,phase:distance*10.6,variant:pass.variant,
   presence:Math.min(1,distance/3,(travel-distance)/3)};
  if(distance-pass.stride>.37+pass.variant*.026){pass.stride=distance;onStep(pose);}
  if(!pass.reacted&&distance>travel/2-.5){
   pass.reacted=true;
   if(random()<.43)onDog();
  }
  return pose;
 };
}
export function createSkyLife(random=Math.random){
 let time=0,next=21+random()*13,flight=null,last='plane';
 return (dt,state,onSound)=>{
  time+=dt;
  if(!flight&&time>=next){
   const kind=state.weather==='storm'||last==='bird'||random()<.39?'plane':'bird';
   last=kind;
   flight={kind,start:time,direction:random()<.5?-1:1,duration:kind==='plane'?13:8.3,nextSound:time+.65};
  }
  if(!flight)return null;
  const age=time-flight.start,t=age/flight.duration;
  if(t>=1){flight=null;next=time+22+random()*47;return null;}
  const plane=flight.kind==='plane';
  const pose={kind:flight.kind,x:flight.direction*(plane?30:23)*(t-.5),y:(plane?6.4:3.25)+.32*Math.sin(t*3),
   z:(plane?-7:-.65)+.86*Math.sin(t*Math.PI),angle:flight.direction*Math.PI/2,phase:age*13,
   presence:Math.min(1,t*5,(1-t)*5)};
  if(time>=flight.nextSound){
   flight.nextSound=time+(plane?20:1.38+random()*1.65);
   onSound(pose,plane?flight.duration-1:1.7);
  }
  return pose;
 };
}

const neighborhoodProfiles={
 carPass:{speed:3.65,z:8.01,y:-.455,halfLength:.94,halfWidth:.47},
 bikePass:{speed:2.56,z:7.61,y:-.455,halfLength:.68,halfWidth:.23},
 scooterPass:{speed:3.02,z:7.76,y:-.455,halfLength:.62,halfWidth:.26},
 vanPass:{speed:3.03,z:8.22,y:-.455,halfLength:1.10,halfWidth:.48},
 cat:{speed:2.19,z:6.92,y:-.437,callAt:.45},
 dog:{speed:2.65,z:6.83,y:-.437,callAt:.40},
};
function advanceVehicle(active,dt,lane,y,travel,obstacles){
 const {direction,profile,cruise}=active;
 const x=direction*(active.distance-travel/2);
 const gap=profile.halfLength+.46;
 let limit=Infinity;
 for(const person of obstacles){
  if(Math.abs(person.y-y)>.54||Math.abs(person.z-lane)>profile.halfWidth+.26)continue;
  const ahead=(person.x-x)*direction;
  if(ahead<-.21)continue;
  limit=Math.min(limit,Math.max(0,ahead-gap));
 }
 const deceleration=3.2,acceleration=1.95;
 const desired=Math.min(cruise,Math.sqrt(2*deceleration*limit)*.84);
 const previous=active.speed;
 active.speed=Math.min(previous+acceleration*dt,Math.max(previous-deceleration*dt,desired));
 const step=Math.min(limit,(previous+active.speed)*.5*dt);
 active.distance+=step;
 if(step>=limit-1e-6)active.speed=0;
 return {braking:previous-active.speed>.001||(Number.isFinite(limit)&&active.speed<.08),
  yielding:Number.isFinite(limit)&&active.speed<.08};
}
export function createNeighborhoodLife(random=Math.random){
 const travel=layout.street?.trafficDistance??22;
 let clock=0,next=8+random()*8,active=null,previous;
 return (dt,weather,emit,obstacles=[])=>{
  clock+=dt;
  if(!active&&clock>=next){
   const conditions=weatherProfiles[weather];
   const severe=weather==='storm'||conditions.snow>.8||conditions.fog>=1;
   const choices=Object.keys(neighborhoodProfiles).filter(kind=>kind!==previous&&
    (!severe||kind==='carPass'||kind==='vanPass'));
   const kind=choices[Math.floor(random()*choices.length)];
   const profile=neighborhoodProfiles[kind];
   const cruise=profile.speed*((conditions.rain||conditions.snow||conditions.fog>.5)?.86:1);
   active={kind,profile,cruise,speed:cruise,distance:0,from:clock,direction:random()<.5?-1:1,called:false};
   previous=kind;
  }
  if(!active)return null;
  const {kind,profile,from,direction,cruise}=active;
  const animal=profile.halfLength===undefined;
  const age=clock-from;
  const z=profile.z+(animal?Math.sin(age*2.5)*.065:direction*.20);
  const y=profile.y+layout.outdoorGround.y+.474;
  const motion=animal?null:advanceVehicle(active,dt,z,y,travel,obstacles);
  if(animal)active.distance=age*cruise;
  const progress=active.distance/travel;
  if(progress>=1){active=null;next=clock+16+random()*23;return null;}
  const pose={kind,age,at:from,distance:active.distance,speed:active.speed,speedRatio:active.speed/profile.speed,
   ...motion,x:direction*(active.distance-travel/2),z,y,angle:direction*Math.PI/2,
   presence:Math.min(1,progress*6,(1-progress)*6)};
  if(animal&&!active.called&&progress>=profile.callAt){
   active.called=true;emit(pose,1.7);
  }
  return pose;
 };
}
