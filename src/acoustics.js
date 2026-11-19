import {connections} from './layout.js';
import {weatherProfiles} from './weather.js';
const materials={
 brick:{gain:.81,cutoff:.73},wood:{gain:1.59,cutoff:2.18},glass:{gain:1.19,cutoff:3.64},
};
const directionality={tv:.36,radio:.23,fan:.16,speaker:.32};
const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
export const roomAcoustics={
 bed:{tail:.19,decay:5.8,absorption:1200,reflections:[.013,.028,.046],level:.34},
 living:{tail:.37,decay:4.8,absorption:2200,reflections:[.021,.040,.066],level:.54},
 kitchen:{tail:.43,decay:4.1,absorption:4300,reflections:[.012,.025,.051],level:.73},
 yard:{tail:.16,decay:6.5,absorption:2500,reflections:[.044,.083],level:.16},
};
export function acoustics(item,listener,{opened,wallMaterials,rain,time,weather}){
 const sameRoom=item.room===listener.room;
 let transmission=1,barrierCutoff=18000;
 if(!sameRoom){
  const edge=connections.find(([a,b])=>(a===item.room&&b===listener.room)||(b===item.room&&a===listener.room));
  if(edge){
   const [,,wall,loss,hz]=edge;
   const material=materials[wallMaterials.get(wall)]??{gain:1,cutoff:1};
   transmission=loss*material.gain;
   barrierCutoff=hz*material.cutoff;
   if(wall==='bed-out'&&opened){
    const windowDistance=Math.hypot(listener.x-4.35,listener.z-1.85);
    transmission=.91/(1+.055*windowDistance);
    barrierCutoff=10900/(1+.073*windowDistance);
   }
  }
 }
 const position=item.motionPosition??item;
 const dx=position.x-listener.x,dz=position.z-listener.z;
 const planarDistance=Math.hypot(dx,dz);
 const distance=Math.hypot(planarDistance,((item.y??0)-((listener.y??0)+.82))*.55);
 const distanceFalloff=1/(1+.16*distance+.115*distance**2);
 const distanceCutoff=16000/(1+.09*distance+.035*distance**2);
 const angle=item.angle??0;
 const facing=planarDistance>.01?(-dx*Math.sin(angle)-dz*Math.cos(angle))/planarDistance:1;
 const offAxis=(directionality[item.kind]??0)*(1-facing)/2;
 const cutoff=Math.min(barrierCutoff,distanceCutoff)*(1-offAxis*.6);
 const screenX=.835*dx-.55*dz;
 const pan=clamp(screenX/(1.25+planarDistance*.58)*.9,-.83,.83)*(sameRoom?1:.75);
 let environment=1;
 const outdoor=weatherProfiles[weather];
 if(item.kind==='rain')environment=rain?Math.sqrt((outdoor?.rain??.84)/.84):0;
 if(item.kind==='windowRain')environment=rain?(!item.glassWall&&opened?.15:1)*(outdoor?.rain??.84):0;
 if(item.kind==='thunder')environment=weather==='storm'?1:0;
 if(item.kind==='person'&&weather==='snow')environment=.66;
 if(item.kind==='bird'&&weather==='storm')environment=.32;
 if(item.kind==='air')environment={night:.32,dusk:.68,morning:1,day:.80}[time]*(rain?.44:1)*(weather==='windy'?2.9:1);
 const level=item.muted?0:item.volume*transmission*environment*(1-offAxis*.55);
 const direct=level*distanceFalloff;
 const room=roomAcoustics[listener.room];
 const indirect=level*room.level*(sameRoom?1:.44)*(.10+.29*distance/(distance+2))/(1+.11*distance);
 return {gain:direct,cutoff,pan,indirect};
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
