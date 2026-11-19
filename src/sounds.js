// 原创临时合成试听音。项目录音可放到 audio/，见 README。
export const recordings={
 tv:null,pan:null,chime:null,rain:null,radio:null,fan:null,clock:null,bucket:null,air:null,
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
function rain(ctx){
 return render(ctx,17,771,(out,sr,random)=>{
  let low=0,mid=0,top=0;
  const a=coefficient(155,sr),b=coefficient(1540,sr),c=coefficient(6500,sr);
  for(let i=0;i<out.length;i++){
   const n=random()*2-1;
   low+=a*(n-low);mid+=b*(n-mid);top+=c*(n-top);
   const spread=.94+.12*sine(.12,i/sr)+.045*sine(.31,i/sr);
   out[i]=spread*(low*.74+(mid-low)*.36+(top-mid)*.23);
  }
  for(let at=.02;at<17;at+=.009+.049*random()){
   const weight=.013+.095*random()**2, pitch=770+random()*2750,stiff=37+random()*74;
   let drop=0;
   addEvent(out,sr,at,.083,t=>{
    drop+=.38*((2*random()-1)-drop);
    return weight*Math.min(1,t*2400)*Math.exp(-t*stiff)*(.66*drop+.34*Math.sin(TAU*(pitch*t-pitch*t*t*2.8)));
   });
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
function television(ctx){
 return render(ctx,19,3467,(out,sr,random)=>{
  // These formant syllables suggest a TV conversation without using recorded speech.
  const vowels=[[730,1240,2540],[480,1770,2530],[310,2100,2950],[380,940,2310],[520,1330,2670],[290,870,2170]];
  const phrases=[
   [.22,141,7],[2.16,179,6],[3.82,132,9],[6.33,155,5],[7.79,186,8],
   [10.04,131,6],[11.81,177,9],[14.16,136,5],[15.56,154,9],[17.62,185,4],
  ];
  for(const [entry,base,count] of phrases){
   let at=entry;
   for(let k=0;k<count;k++){
    const duration=.114+random()*.108, pitch=base*(1.12-k*.018+random()*.23);
    const vowel=vowels[Math.floor(random()*vowels.length)];
    const f0=pitch*(.93+.14*random()),amplitude=.10+random()*.109;
    const rasp=random()*.13+.03, onset=.019+.038*random();
    const harmonics=Array.from({length:Math.min(24,Math.floor(3750/f0))},(_,i)=>{
     const h=i+1,f=f0*h;
     const response=.10+vowel.reduce((sum,target,formant)=>{
      const width=[165,310,490][formant];
      return sum+[1,.69,.35][formant]*Math.exp(-(((f-target)/width)**2));
     },0);
     return response/h**.74;
    });
    let mouth=0;
    addEvent(out,sr,at,duration,t=>{
     const envelope=Math.min(1,t/onset)*Math.min(1,(duration-t)/.038);
     const p=t/duration,phase=TAU*f0*(t+.074*(t-t*p/2))+.14*sine(4.3,t);
     const raw=2*random()-1;
     mouth+=.35*(raw-mouth);
     let voiced=0,last=0,present=Math.sin(phase);
     const cosine=2*Math.cos(phase);
     for(const level of harmonics){
      voiced+=level*present;
      const next=cosine*present-last;
      last=present;present=next;
     }
     return amplitude*envelope*(voiced+(raw-mouth)*(p<.28?.48:rasp));
    });
    at+=duration*(.77+random()*.35)+.016;
   }
  }
  let bed=0;
  for(let i=0;i<out.length;i++){
   bed+=.09*(2*random()-1-bed);
   const t=i/sr;
   out[i]+=.017*bed+.012*sine(146.8,t)*(.46+.54*sine(.24,t));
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
export const oneShots=new Set(['bucket','chime']);
export function synthesize(ctx,kind){
 if(kind==='rain')return rain(ctx);
 if(kind==='pan')return skillet(ctx);
 if(kind==='tv')return television(ctx);
 if(kind==='radio')return radio(ctx);
 if(kind==='clock')return clock(ctx);
 if(oneShots.has(kind))return strike(ctx,kind==='bucket');
 return ambient(ctx,kind==='fan');
}
