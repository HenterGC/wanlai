import {connections} from './layout.js';
const materials={
 brick:{gain:1,cutoff:1},wood:{gain:1.40,cutoff:1.73},glass:{gain:1.10,cutoff:1.31},
};
const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
export function acoustics(item,listener,{opened,wallMaterials,rain,time}){
 let transmission=1,cutoff=14000;
 if(item.room!==listener.room){
  const edge=connections.find(([a,b])=>(a===item.room&&b===listener.room)||(b===item.room&&a===listener.room));
  if(edge){
   const [,,wall,loss,hz]=edge;
   const m=materials[wallMaterials.get(wall)??'brick'];
   transmission=loss*m.gain;
   cutoff=hz*m.cutoff;
   if(wall==='bed-out'&&opened){transmission=.89;cutoff=10300;}
  }
 }
 const dx=item.x-listener.x,dz=item.z-listener.z;
 const distance=Math.hypot(dx,dz,(item.y??0)*.34);
 const proximity=1/(1+.23*distance+.046*distance**2);
 const screenX=.835*dx-.55*dz;
 let environment=1;
 if(item.kind==='rain'&&!rain)environment=0;
 if(item.kind==='air')environment={night:.32,dusk:.68,morning:1}[time]*(rain?.44:1);
 return {
  gain:item.muted?0:item.volume*proximity*transmission*environment,
  cutoff,
  pan:clamp(screenX*.23,-.83,.83),
 };
}
