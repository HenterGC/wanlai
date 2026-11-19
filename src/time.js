export const periods={morning:'清晨',day:'白天',dusk:'黄昏',night:'夜晚'};
export const presets={morning:7*60,day:12*60,dusk:18*60+20,night:22*60+30};
export const speeds=[1,30,120,360,900];
export const minutesPerDay=24*60;
export const wrapMinutes=minute=>((minute%minutesPerDay)+minutesPerDay)%minutesPerDay;
export function periodAt(minute){
 if(minute>=300&&minute<580)return 'morning';
 if(minute>=580&&minute<1010)return 'day';
 if(minute>=1010&&minute<1190)return 'dusk';
 return 'night';
}
export function formatTime(minute){
 const t=Math.floor(wrapMinutes(minute));
 const two=x=>String(x).padStart(2,'0');
 return two(Math.floor(t/60))+':'+two(t%60);
}
export const lightingKeyframes=[
 [0,'night'],[270,'night'],[330,'morning'],[440,'morning'],
 [610,'day'],[920,'day'],[1100,'dusk'],[1230,'night'],[1440,'night'],
];
export function lightingAt(minute){
 const t=wrapMinutes(minute);
 const i=lightingKeyframes.findIndex(([when])=>when>t);
 const [before,a]=lightingKeyframes[i-1],[after,b]=lightingKeyframes[i];
 const mix=(t-before)/(after-before);
 return {a,b,mix:mix*mix*(3-2*mix)};
}
