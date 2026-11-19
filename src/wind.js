// Only a distinct gust can make the chime strike. Ordinary sway stays quiet.
export function createChimeWind(random=Math.random){
 let next=3.3+random()*1.8;
 let gustAt=-10;
 let echo=null;
 return (time,rain,onStrike)=>{
  if(time>=next){
   gustAt=time;
   onStrike(.52+random()*.24);
   echo=random()<.23?time+.32+random()*.18:null;
   next=time+(rain?6.4:9.0)+random()*(rain?5.7:6.5);
  }
  if(echo!==null&&time>=echo){
   onStrike(.30+random()*.13);
   echo=null;
  }
  const age=time-gustAt;
  return Math.sin(time*1.8)*.024+Math.cos(age*8.8)*Math.exp(-age*2.2)*.175;
 };
}
