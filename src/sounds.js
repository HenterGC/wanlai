// 原创临时合成试听声音。此清单也可指向 public/audio 中的录音，见 README。
export const recordings={
 tv:null,pan:null,chime:null,rain:null,radio:null,fan:null,clock:null,bucket:null,air:null,
};
const TAU=2*Math.PI;
const note=(n)=>440*2**((n-69)/12);
const osc=(freq,t)=>Math.sin(TAU*freq*t);
function makeBuffer(ctx,seconds,sample){
 const sr=ctx.sampleRate;
 const b=ctx.createBuffer(1,Math.round(sr*seconds),sr),out=b.getChannelData(0);
 let seed=11734;
 for(let n=0;n<out.length;n++){
  seed=(seed*1664525+1013904223)>>>0;
  out[n]=sample(n/sr,seed/2147483648-1);
 }
 return b;
}
function bedNoise(ctx,seconds,kind){
 let low=0,previous=0,slow=0;
 return makeBuffer(ctx,seconds,(t,n)=>{
  low+=.052*(n-low);slow+=.0055*(n-slow);
  const edge=n-previous;previous=n;
  const seam=Math.min(1,t*60,(seconds-t)*60);
  if(kind==='rain'){
   const wash=.155*n+.48*low+.25*slow;
   const droplets=(.43+.28*osc(.43,t)+.15*osc(.91,t))*(.088*edge);
   return seam*(wash+droplets);
  }
  if(kind==='pan'){
   const sputter=Math.pow((1+osc(8.5,t)*osc(13.13,t))/2,4);
   const pop=sputter*(.27*edge+.14*osc(870+500*osc(6.7,t),t));
   return seam*(.135*edge+.37*low+pop)*(.74+.24*osc(.72,t));
  }
  if(kind==='fan')return seam*(.33*low+.05*osc(53,t)+.021*osc(106,t))*(.8+.2*osc(13,t));
  const birdTime=t%3.5,chirpEnvelope=birdTime>.95&&birdTime<1.67?Math.pow(Math.sin((birdTime-.95)/.72*Math.PI),3):0;
  const bird=chirpEnvelope*Math.max(0,osc(9,t))*.107*Math.sin(TAU*(1600*birdTime+315*birdTime**2));
  return seam*(.21*slow+.08*low+bird);
 });
}
function music(ctx,radio){
 const beat=radio?.40:.46,seconds=beat*32;
 const melody=radio?[57,60,64,67,64,62,60,55,57,60,64,69,67,64,62,55]:[62,65,69,72,69,65,67,60,62,65,69,72,74,69,65,60];
 const bass=radio?[45,48,41,43]:[50,46,53,48];
 return makeBuffer(ctx,seconds,(t,n)=>{
  const step=Math.floor(t/beat),p=t%beat,tone=note(melody[step%16]);
  const low=note(bass[Math.floor(step/8)]);
  const env=Math.min(1,p*80)*Math.exp(-p*5);
  const edge=Math.min(1,t*30,(seconds-t)*30);
  const lead=osc(tone,p)*.13+osc(tone*2,p)*.052+osc(tone*3,p)*.021;
  return edge*(lead*env+osc(low,t)*.059+osc(low*1.5,t)*.022+.021*n+(step%4===0?.062*osc(83,p)*Math.exp(-p*22):0));
 });
}
export const oneShots=new Set(['bucket','chime']);
export function synthesize(ctx,kind){
 if(kind==='tv'||kind==='radio')return music(ctx,kind==='radio');
 if(kind==='clock')return makeBuffer(ctx,2,(t,n)=>{
  const p=t%1;
  return Math.min(1,p*2300)*Math.exp(-p*66)*(.22*n+.20*osc(t<1?790:580,p));
 });
 if(kind==='bucket'||kind==='chime'){
  const bucket=kind==='bucket';
  const partials=bucket?[[391,.23,7],[661,.23,12],[1061,.25,12],[1696,.15,17],[2653,.13,22]]:[[963,.24,3.1],[1631,.104,5.7],[2227,.074,8.4],[3391,.033,12]];
  return makeBuffer(ctx,bucket?.75:.97,(t,n)=>Math.min(1,t*1800)*(partials.reduce((v,[f,a,d])=>v+a*osc(f,t)*Math.exp(-t*d),0)+(bucket?.22:.085)*n*Math.exp(-t*75)));
 }
 return bedNoise(ctx,kind==='air'?14:6,kind);
}
