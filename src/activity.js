// Times are sampled independently for each item. Pausing freezes the event clock.
export const activityProfiles={
 speaker:{first:[1.6,4.6],gap:[5,12],duration:[7,13],strength:[.76,.97],randomStart:true,rateSpread:0},
 windowRain:{first:[.25,1.6],gap:[1.1,4.5],duration:[2.8,5.2],strength:[.63,.98],randomStart:true},
 cat:{first:[3.1,7],gap:[12,23],duration:[.75,1.18],strength:[.56,.78]},
 tv:{first:[1.8,3.8],gap:[5,13],duration:[5,10],strength:[.72,.94],randomStart:true,rateSpread:0},
 pan:{first:[.4,2.0],gap:[3,8],duration:[3.2,6.5],strength:[.73,1.02],randomStart:true},
 radio:{first:[2.0,5.1],gap:[5.5,13],duration:[5,9.5],strength:[.72,.95],randomStart:true,rateSpread:.007},
 person:{first:[1.0,3.7],gap:[5.5,14],duration:[1.75,2.45],strength:[.71,1.04]},
 dog:{first:[1.7,4.5],gap:[9,23],duration:[2.0,3.4],strength:[.56,.85],randomStart:true},
 bird:{first:[2.2,5.7],gap:[8,18],duration:[1.0,1.65],strength:[.45,.85]},
 thunder:{first:[2.9,7.3],gap:[12,28],duration:[3.7,4.5],strength:[.65,.95],delay:[.65,2.5]},
};
export function createActivity(random=Math.random){
 const slots=new Map();
 let time=0;
 const between=([a,b])=>a+(b-a)*random();
 return (dt,state,emit)=>{
  time+=dt;
  for(const item of state.items.values()){
   const profile=activityProfiles[item.kind];
   if(!profile)continue;
   if((item.kind==='thunder'&&state.weather!=='storm')||(item.kind==='windowRain'&&!state.rain)){slots.delete(item.id);continue;}
   let at=slots.get(item.id);
   if(at===undefined){at=time+between(profile.first);slots.set(item.id,at);}
   if(time<at)continue;
   const duration=between(profile.duration);
   slots.set(item.id,time+duration+between(profile.gap));
   emit(item,between(profile.strength),{
    duration,randomStart:profile.randomStart,delay:profile.delay?between(profile.delay):0,rateSpread:profile.rateSpread,
   });
  }
  for(const id of slots.keys())if(!state.items.has(id))slots.delete(id);
 };
}
