import {acoustics,roomAcoustics,roomImpulse} from './acoustics.js';
import {recordings,oneShots,synthesize} from './sounds.js';
export class SoundHouse{
 constructor(changed){this.changed=changed;this.tracks=new Map();this.defaults=new Map();this.running=false;this.revisions=new Map();}
 init(items){
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)throw Error('当前浏览器无法使用网页音频。');
  this.ctx=new Audio();
  this.master=this.ctx.createGain();this.master.gain.value=0;
  this.limiter=this.ctx.createDynamicsCompressor();
  this.limiter.threshold.value=-12;this.limiter.ratio.value=3;
  this.master.connect(this.limiter).connect(this.ctx.destination);
  this.roomBus=this.ctx.createGain();
  this.spaces=new Map(Object.entries(roomAcoustics).map(([room,profile],i)=>{
   const convolver=this.ctx.createConvolver();
   convolver.buffer=roomImpulse(this.ctx,profile,802+i*119);
   const gain=this.ctx.createGain();gain.gain.value=0;
   this.roomBus.connect(convolver).connect(gain).connect(this.master);
   return [room,gain];
  }));
  this.ctx.addEventListener('statechange',()=>{
   if(this.ctx.state!=='running'&&this.running){this.running=false;this.changed(false);}
  });
  for(const item of items.values())this.add(item);
 }
 async toggle(items){
  if(!this.ctx)this.init(items);
  const ctx=this.ctx;
  if(this.running){
   this.running=false;this.changed(false);
   this.master.gain.setTargetAtTime(0,ctx.currentTime,.022);
   await new Promise(resolve=>setTimeout(resolve,95));
   if(!this.running)await ctx.suspend();
  }else{
   await ctx.resume();
   this.running=ctx.state==='running';this.changed(this.running);
   this.master.gain.setTargetAtTime(this.running?1.1:0,ctx.currentTime,.05);
   if(!this.running)throw Error('浏览器暂未启动音频，请再点一次。');
  }
 }
 add(item){
  if(!this.ctx||item.kind==='plant'||this.tracks.has(item.id))return;
  const c=this.ctx,filter=c.createBiquadFilter();
  filter.type='lowpass';filter.Q.value=.48;
  const volume=c.createGain();volume.gain.value=0;
  const ambience=c.createGain();ambience.gain.value=0;
  filter.connect(ambience).connect(this.roomBus);
  const stereo=c.createStereoPanner?.();
  if(stereo)filter.connect(stereo).connect(volume);else filter.connect(volume);
  volume.connect(this.master);
  if(!this.defaults.has(item.kind))this.defaults.set(item.kind,synthesize(c,item.kind));
  const buffer=this.defaults.get(item.kind);
  const track={kind:item.kind,filter,volume,ambience,stereo,buffer,start:0,end:buffer.duration,source:null,filename:null};
  this.tracks.set(item.id,track);
  if(!oneShots.has(item.kind))this.loop(track);
  const recording=recordings[item.kind];
  if(recording){
   const revision=this.revisions.get(item.id)||0;
   fetch(new URL('../'+recording,import.meta.url)).then(response=>{
    if(!response.ok)throw Error('录音路径无效');
    return response.arrayBuffer();
   }).then(buffer=>c.decodeAudioData(buffer)).then(decoded=>{
    if(this.tracks.get(item.id)!==track||(this.revisions.get(item.id)||0)!==revision)return;
    this.setBuffer(track,decoded,recording.split('/').pop());
    this.changed(this.running,'default-loaded');
   }).catch(()=>{
    if(this.tracks.get(item.id)===track&&(this.revisions.get(item.id)||0)===revision)
     this.changed(this.running,'default-failed');
   });
  }
 }
 loop(track){
  const c=this.ctx,now=c.currentTime;
  const was=track.source,fade=c.createGain(),source=c.createBufferSource();
  source.buffer=track.buffer;source.loop=true;source.loopStart=track.start;source.loopEnd=track.end;
  fade.gain.value=0;source.connect(fade).connect(track.filter);
  source.start(now,track.start);fade.gain.setTargetAtTime(1,now,.025);
  track.source={source,fade};
  source.onended=()=>{source.disconnect();fade.disconnect();};
  if(was){
   was.fade.gain.setTargetAtTime(0,now,.025);
   try{was.source.stop(now+.14);}catch{}
  }
 }
 remove(id){
  const track=this.tracks.get(id);if(!track)return;
  if(track.source){try{track.source.source.stop();}catch{}}
  track.volume.disconnect();track.ambience.disconnect();track.filter.disconnect();track.stereo?.disconnect();
  this.tracks.delete(id);this.revisions.delete(id);
 }
 setBuffer(track,buffer,filename){
  track.buffer=buffer;track.filename=filename;track.start=0;track.end=buffer.duration;
  if(!oneShots.has(track.kind))this.loop(track);
 }
 async replace(id,file){
  const track=this.tracks.get(id);
  if(!track)throw Error('请先开始试听。');
  const revision=(this.revisions.get(id)||0)+1;this.revisions.set(id,revision);
  let buffer;
  try{buffer=await this.ctx.decodeAudioData(await file.arrayBuffer());}
  catch{
   if(this.tracks.get(id)!==track||this.revisions.get(id)!==revision)return false;
   throw Error('无法读取这个录音。请试试 WAV、MP3 或 M4A。原声音已保留。');
  }
  if(this.tracks.get(id)!==track||this.revisions.get(id)!==revision)return false;
  this.setBuffer(track,buffer,file.name);
  return true;
 }
 segment(id,start,end){
  const t=this.tracks.get(id);
  if(!t||!(start>=0&&end-start>=.025&&end<=t.buffer.duration+.0005))
   throw Error('请填写有效的起止秒数，片段至少 0.025 秒。');
  t.start=start;t.end=Math.min(end,t.buffer.duration);
  if(!oneShots.has(t.kind)&&t.source){
   t.source.source.loopStart=t.start;t.source.source.loopEnd=t.end;
  }
 }
 hit(id,strength=1){
  const t=this.tracks.get(id);if(!this.running||!t)return;
  const c=this.ctx,s=c.createBufferSource(),g=c.createGain();
  s.buffer=t.buffer;s.playbackRate.value=.94+Math.random()*.12;
  g.gain.value=strength;s.connect(g).connect(t.filter);
  s.start(c.currentTime,t.start,t.end-t.start);
  s.onended=()=>{s.disconnect();g.disconnect();};
 }
 update(state){
  if(!this.ctx)return;
  const now=this.ctx.currentTime;
  if(this.lastRoom!==state.listener.room){
   this.lastRoom=state.listener.room;
   for(const [room,gain] of this.spaces)gain.gain.setTargetAtTime(Number(room===this.lastRoom),now,.15);
  }
  for(const [id,t] of this.tracks){
   const item=state.items.get(id);if(!item)continue;
   const {gain,cutoff,pan,indirect}=acoustics(item,state.listener,state);
   t.volume.gain.setTargetAtTime(gain,now,.14);
   t.ambience.gain.setTargetAtTime(indirect,now,.175);
   t.filter.frequency.setTargetAtTime(cutoff,now,.175);
   t.stereo?.pan.setTargetAtTime(pan,now,.13);
  }
 }
}
