// 原创临时合成试听音。项目录音可放到 audio/，见 README。
export const recordings={
 tv:'audio/tv-culture.mp3',pan:null,chime:null,rain:null,radio:null,fan:null,clock:null,bucket:null,air:null,
 person:null,dog:'audio/dog-bark.mp3',bird:null,cat:null,speaker:null,thunder:null,windowRain:null,
};
const TAU=2*Math.PI;
const sine=(f,t)=>Math.sin(TAU*f*t);
const midi=n=>440*2**((n-69)/12);
const noiseSeed=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const coefficient=(hz,sr)=>1-Math.exp(-TAU*hz/sr);

function render(ctx,seconds,seed,draw,{loop=false}={}){
 const sr=Math.min(ctx.sampleRate,32000);
 const length=Math.round(seconds*sr);
 const overlap=loop?Math.round(.042*sr):0;
 const work=new Float32Array(length+overlap);
 draw(work,sr,noiseSeed(seed));
 const buffer=ctx.createBuffer(1,length,sr);
 const out=buffer.getChannelData(0);
 for(let i=0;i<length;i++){
  const mix=i<overlap?i/overlap:1;
  out[i]=Math.max(-.96,Math.min(.96,work[i]*mix+(mix<1?work[length+i]*(1-mix):0)));
 }
 return buffer;
}
function addEvent(data,sr,at,duration,sample){
 const start=Math.floor(at*sr),end=Math.min(data.length,start+Math.round(duration*sr));
 for(let i=start;i<end;i++)data[i]+=sample((i-start)/sr);
}
export const rainTextures={
 drizzle:{
  seed:1511,band:[110,720,3200],wash:[.32,.17,.041],gap:[.056,.19],
  pitch:[1720,3960],drop:[.051,.135],decay:[98,180],splash:0,
 },
 rain:{
  seed:771,band:[155,1540,6500],wash:[.67,.31,.20],gap:[.014,.072],
  pitch:[750,3150],drop:[.044,.15],decay:[34,109],splash:.12,
 },
 storm:{
  seed:9923,band:[112,960,5900],wash:[1.14,.40,.19],gap:[.007,.029],
  pitch:[460,1860],drop:[.075,.21],decay:[21,69],splash:.68,
 },
};
function rain(ctx,weather){
 const style=rainTextures[weather];
 return render(ctx,17,style.seed,(out,sr,random)=>{
  let low=0,mid=0,top=0,slow=0;
  const [a,b,c]=style.band.map(hz=>coefficient(hz,sr));
  const [bass,body,air]=style.wash;
  for(let i=0;i<out.length;i++){
   const n=random()*2-1,t=i/sr;
   low+=a*(n-low);mid+=b*(n-mid);top+=c*(n-top);slow+=.0018*(n-slow);
   const gust=weather==='storm'?.77+.29*sine(.19,t)+.11*sine(.47,t):.96+.052*sine(.13,t);
   out[i]=gust*(low*bass+(mid-low)*body+(top-mid)*air+(weather==='storm'?.46*slow:0));
  }
  const between=([low,high])=>low+(high-low)*random();
  for(let at=.012;at<17;at+=between(style.gap)){
   const strength=between(style.drop),pitch=between(style.pitch),decay=between(style.decay);
   let grain=0;
   addEvent(out,sr,at,.13,t=>{
    grain+=.41*(2*random()-1-grain);
    const tick=Math.sin(TAU*(pitch*t-pitch*t*t*2.25));
    return strength*Math.min(1,t*2800)*Math.exp(-t*decay)*(.63*tick+.57*grain);
   });
   if(random()<style.splash){
    let splash=0,airy=0;
    const splashTime=at+.027+random()*.014;
    addEvent(out,sr,splashTime,.21,t=>{
     const n=2*random()-1;
     splash+=.05*(n-splash);airy+=.35*(n-airy);
     const ripple=.55+.38*sine(28,t);
     return strength*Math.min(1,t*165)*Math.exp(-t*22)*ripple*(.48*(airy-splash)+.95*splash);
    });
   }
  }
 },{loop:true});
}
function skillet(ctx){
 return render(ctx,15,1579,(out,sr,random)=>{
  let mid=0,low=0,top=0;
  const a=coefficient(380,sr),b=coefficient(1700,sr),c=coefficient(7100,sr);
  const stirs=[2.4,5.9,9.6,11.8,13.3];
  for(let i=0;i<out.length;i++){
   const n=2*random()-1,t=i/sr;
   low+=a*(n-low);mid+=b*(n-mid);top+=c*(n-top);
   const boil=.83+.13*sine(.31,t)+.10*sine(.72,t);
   out[i]=boil*(.083*low+.12*(mid-low)+.13*(top-mid));
  }
  for(let at=.015;at<15;at+=.008+.059*random()**1.4){
   const level=.015+random()**1.65*.21, pitch=450+random()*1300;
   const decay=50+random()*150;
   const edge=coefficient(2000+random()*5800,sr);
   let grain=0;
   addEvent(out,sr,at,.07,t=>{
    grain+=edge*(2*random()-1-grain);
    return level*Math.min(1,2200*t)*Math.exp(-decay*t)*(.86*grain+.28*sine(pitch,t));
   });
  }
  for(const at of stirs){
   let scrape=0;
   addEvent(out,sr,at,.36,t=>{
    scrape+=.47*(2*random()-1-scrape);
    const edge=Math.sin(Math.PI*t/.36)**1.8;
    return edge*(.075*scrape+.019*sine(1550+270*t,t))*(.73+.22*sine(19,t));
   });
   addEvent(out,sr,at+.29,.10,t=>Math.sin(TAU*1210*t)*Math.exp(-t*50)*Math.min(1,t*1900)*.025);
  }
 },{loop:true});
}
function radio(ctx){
 const beat=.43;
 const melody=[57,60,64,67,64,62,60,55,57,60,64,69,67,64,62,55];
 return render(ctx,beat*32,605,(out,sr,random)=>{
  let staticNoise=0;
  for(let i=0;i<out.length;i++){
   const t=i/sr,step=Math.floor(t/beat),p=t%beat,lead=midi(melody[step%16]);
   const low=midi([45,48,41,43][Math.floor(step/8)%4]);
   const hit=Math.min(1,p*100)*Math.exp(-p*7.2);
   staticNoise+=.22*(random()*2-1-staticNoise);
   out[i]=hit*(.086*sine(lead,p)+.031*sine(2*lead,p)+.018*sine(3*lead,p))+.022*sine(low,t)+.03*staticNoise;
  }
 },{loop:true});
}
function ambient(ctx,fan){
 return render(ctx,fan?9:16,1501,(out,sr,random)=>{
  let slow=0,low=0,mid=0;
  const a=coefficient(74,sr),b=coefficient(380,sr),c=coefficient(1800,sr);
  for(let i=0;i<out.length;i++){
   const t=i/sr,n=2*random()-1;
   slow+=a*(n-slow);low+=b*(n-low);mid+=c*(n-mid);
   if(fan){
    const rotation=TAU*16*t+.31*sine(.57,t);
    out[i]=(.21*low+.094*(mid-low))*(.86+.16*Math.sin(rotation))+.024*Math.sin(rotation*3)+.012*Math.sin(rotation*6);
   }else out[i]=(.25*slow+.10*(low-slow))*(.68+.30*sine(.24,t));
  }
  if(!fan)for(const [at,pitch] of [[1.7,1830],[1.96,2020],[7.3,2170],[7.53,2080],[11.9,1670]]){
   addEvent(out,sr,at,.21,t=>.063*Math.sin(Math.PI*t/.21)**1.5*Math.sin(TAU*(pitch*t+850*t**2-8100*t**3)));
  }
 },{loop:true});
}
function clock(ctx){
 return render(ctx,2,427,(out,sr,random)=>{
  for(const [at,pitch,level] of [[.05,690,.20],[1.05,477,.17]]){
   addEvent(out,sr,at,.097,t=>level*Math.min(1,t*3200)*(Math.exp(-t*91)*(.63*sine(pitch,t)+.25*sine(pitch*1.47,t))+(random()*2-1)*.34*Math.exp(-t*165)));
   addEvent(out,sr,at+.013,.045,t=>.037*sine(1600,t)*Math.exp(-t*145)*Math.min(1,t*3100));
  }
 });
}
function strike(ctx,bucket){
 const modes=bucket?[[286,.20,8],[475,.155,12],[693,.125,15],[1058,.10,22],[1567,.065,26],[2460,.024,30]]:[[963,.24,3.1],[1631,.104,5.7],[2227,.074,8.4],[3391,.033,12]];
 return render(ctx,bucket?.74:.97,bucket?643:893,(out,sr,random)=>{
  for(let i=0;i<out.length;i++){
   const t=i/sr;
   const resonance=modes.reduce((sum,[f,level,damp])=>sum+sine(f,t)*level*Math.exp(-t*damp),0);
   const contact=(random()*2-1)*(bucket?.108:.085)*Math.exp(-t*(bucket?187:75));
   const water=bucket?.071*Math.sin(TAU*(1070*t-1830*t*t))*Math.exp(-t*73):0;
   out[i]=Math.min(1,t*2850)*(resonance+contact+water);
  }
 });
}
function speakerMusic(ctx){
 const beat=.49;
 const keys=[57,60,64,69,55,60,64,67,53,57,60,64,55,59,62,67];
 return render(ctx,beat*48,612,(out,sr,random)=>{
  for(let i=0;i<out.length;i++){
   const t=i/sr,step=Math.floor(t/beat),p=t%beat;
   const chord=Math.floor(step/4)%4;
   const bass=midi([45,43,41,43][chord]);
   const note=midi(keys[(chord*4+step%4+Math.floor(step/16))%16]);
   const phrase=Math.min(p*80,1)*Math.exp(-p*5.9);
   const kick=step%4===0?.106*Math.exp(-p*21)*Math.sin(TAU*(89*p-80*p*p)):0;
   const brush=(random()*2-1)*(step%2===0?.014:.027)*Math.exp(-(p%(beat/2))*30);
   const lead=.09*sine(note,p)+.026*sine(note*2.003,p)+.011*sine(note*3.014,p);
   out[i]=phrase*(lead+.095*sine(bass,p)+.022*sine(bass*2,p))+kick+brush;
  }
 },{loop:true});
}
function catCall(ctx){
 return render(ctx,1.25,173,(out,sr,random)=>{
  addEvent(out,sr,.075,.68,t=>{
   const pitch=TAU*(440*t+280*t*t-390*t*t*t);
   const shape=Math.sin(Math.PI*t/.68)**1.3;
   return shape*(.13*Math.sin(pitch)+.076*Math.sin(2*pitch)+.034*Math.sin(3*pitch)+.013*(2*random()-1));
  });
 });
}
function footsteps(ctx){
 return render(ctx,2.75,392,(out,sr,random)=>{
  for(const [at,level] of [[.09,.17],[.61,.138],[1.16,.16],[1.74,.13],[2.29,.128]]){
   let dull=0,grit=0;
   addEvent(out,sr,at,.25,t=>{
    const n=2*random()-1;dull+=.025*(n-dull);grit+=.35*(n-grit);
    const envelope=Math.min(t*160,1)*Math.exp(-t*22);
    return envelope*(level*(.86*sine(91-65*t,t)+dull*.75)+(grit-dull)*.095*Math.exp(-t*12));
   });
  }
 });
}
const steps={
 snow:[.31,240,740,49,24,.22,.32,.16,.07,85],
 carpet:[.18,186,570,95,39,.34,.21,.064,.04,109],
 grass:[.27,375,1740,67,26,.58,.21,.24,.16,83],
 wood:[.25,640,1930,121,27,1.20,.23,.075,.03,158],
 asphalt:[.24,790,3500,159,32,.83,.20,.16,.16,94],
 stone:[.23,1010,4900,253,39,1.03,.15,.14,.14,121],
 wet:[.31,665,4650,141,26,.81,.16,.26,.23,106],
};
export function walkingStep(ctx,surface,variation){
 const [duration,bass,texture,attack,decay,knock,body,edge,toeLevel,pitch]=steps[surface]??steps.stone;
 return render(ctx,duration,447+variation*61,(out,sr,random)=>{
  const smooth=coefficient(bass,sr),grit=coefficient(texture,sr);
  let low=0,grain=0;
  for(let i=0;i<out.length;i++){
   const t=i/sr,n=random()*2-1;
   low+=smooth*(n-low);grain+=grit*(n-grain);
   const heel=Math.min(1,t*attack)*Math.exp(-t*decay);
   const scrape=Math.max(0,t-(surface==='wet'?.023:.043));
   const toe=Math.min(1,scrape*44)*Math.exp(-scrape*(surface==='wet'?17:26));
   const thud=sine(pitch+variation*6,t)*.145*knock*heel*Math.exp(-t*15);
   const tick=(n-grain)*heel*.065*edge*Math.exp(-t*69);
   const tread=heel*(low*body+(grain-low)*edge);
   const spatter=surface==='wet'?toe*.036*sine(941-2800*scrape,scrape)*Math.exp(-scrape*15):0;
   out[i]=thud+tread+tick+toe*(grain-low)*toeLevel+spatter;
  }
 });
}
function birdCall(ctx){
 return render(ctx,1.72,936,(out,sr)=>{
  for(const [at,pitch] of [[.09,1720],[.38,2190],[.76,1990],[1.09,1830]]){
   addEvent(out,sr,at,.15,t=>.125*Math.sin(Math.PI*t/.15)**2*Math.sin(TAU*(pitch*t+2050*t*t-16750*t**3)));
  }
 });
}
function glassRain(ctx,weather){
 const style=rainTextures[weather];
 const separation={drizzle:[.21,.73],rain:[.083,.36],storm:[.021,.14]}[weather];
 return render(ctx,12,1889+style.seed,(out,sr,random)=>{
  for(let at=.025;at<12;at+=separation[0]+random()**1.48*separation[1]){
   const pitch=style.pitch[0]+random()*(style.pitch[1]-style.pitch[0]);
   const second=310+random()*690,level=(weather==='storm'?.065:.025)+style.drop[1]*1.75*random()**1.6;
   const snap=style.decay[0]+random()*style.decay[1];
   let glass=0;
   addEvent(out,sr,at,.105,t=>{
    const noise=2*random()-1;
    glass+=.42*(noise-glass);
    const attack=Math.min(1,t*2100);
    const tap=.50*Math.sin(TAU*(pitch*t-pitch*t*t*2.3))*Math.exp(-t*snap);
    const pane=.34*sine(second,t)*Math.exp(-t*(.57*snap));
    return attack*level*(tap+pane+.65*(noise-glass)*Math.exp(-t*200));
   });
   if(random()<.10+style.splash*.56)addEvent(out,sr,at+.051,.053,t=>.021*sine(pitch*.84,t)*Math.min(1,t*2200)*Math.exp(-t*128));
  }
 },{loop:true});
}
function thunder(ctx){
 return render(ctx,4.6,7609,(out,sr,random)=>{
  let low=0,rumble=0,middle=0;
  const slow=coefficient(48,sr),deep=coefficient(137,sr),texture=coefficient(460,sr);
  for(let i=0;i<out.length;i++){
   const t=i/sr,n=2*random()-1;
   low+=slow*(n-low);rumble+=deep*(n-rumble);middle+=texture*(n-middle);
   const attack=Math.min(t*5,1),roll=.57+.23*sine(.83,t)+.14*sine(1.79,t);
   out[i]=attack*Math.exp(-t*.73)*roll*(2.4*low+1.25*(rumble-low)+.74*(middle-rumble)+.10*sine(87,t));
  }
 });
}
function airplane(ctx){
 return render(ctx,13,703,(out,sr,random)=>{
  let slow=0,body=0,hiss=0;
  const a=coefficient(55,sr),b=coefficient(255,sr),c=coefficient(1150,sr);
  for(let i=0;i<out.length;i++){
   const t=i/sr,n=2*random()-1;
   slow+=a*(n-slow);body+=b*(n-body);hiss+=c*(n-hiss);
   const fade=Math.min(t*.35,1,(13-t)*.48);
   const turbine=sine(96,t)*.042+sine(194,t)*.022+sine(314,t)*.010;
   out[i]=fade*(turbine+.66*slow+.56*(body-slow)+.25*(hiss-body))*(.96+.055*sine(2.79,t));
  }
 });
}
function barkFallback(ctx){
 return render(ctx,3.4,530,(out,sr,random)=>{
  for(const [at,pitch] of [[.27,205],[1.03,183],[1.47,195]]){
   let grain=0;
   addEvent(out,sr,at,.29,t=>{
    const rise=Math.min(1,t*40),tail=Math.exp(-t*12),phase=TAU*(pitch*t-139*t*t);
    grain+=.26*(2*random()-1-grain);
    return rise*tail*(.24*Math.sin(phase)+.11*Math.sin(phase*4)+.13*Math.sin(phase*6)+.17*grain);
   });
  }
 });
}
export const oneShots=new Set(['bucket','chime','passer','pan','plane']);
export function synthesize(ctx,kind,weather='rain'){
 if(kind==='rain')return rain(ctx,weather);
 if(kind==='pan')return skillet(ctx);
 if(kind==='tv')return radio(ctx);
 if(kind==='radio')return radio(ctx);
 if(kind==='speaker')return speakerMusic(ctx);
 if(kind==='cat')return catCall(ctx);
 if(kind==='clock')return clock(ctx);
 if(kind==='person'||kind==='passer')return footsteps(ctx);
 if(kind==='bird')return birdCall(ctx);
 if(kind==='dog')return barkFallback(ctx);
 if(kind==='thunder')return thunder(ctx);
 if(kind==='plane')return airplane(ctx);
 if(kind==='windowRain')return glassRain(ctx,weather);
 if(oneShots.has(kind))return strike(ctx,kind==='bucket');
 return ambient(ctx,kind==='fan');
}
