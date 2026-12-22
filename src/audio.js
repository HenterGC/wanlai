import {programForWeather,tvPrograms} from './program.js';
import {acoustics,listenerSpaces,roomAcoustics,roomImpulse} from './acoustics.js';
import {recordings,oneShots,rainTextures,synthesize,vehicleIdle,walkingStep} from './sounds.js';
import {activityProfiles} from './activity.js';
import {catalog} from './layout.js';
const respondsToRain=kind=>kind==='rain'||kind==='windowRain';
const broadcastTrack=track=>track.kind==='tv'&&recordings.tv===tvPrograms.general.path&&!track.customSegment&&
 (!track.filename||track.defaultRecording===tvPrograms.general.path);
const playsByEvent=kind=>oneShots.has(kind)||Boolean(activityProfiles[kind]);
export class SoundHouse{
 constructor(changed){this.changed=changed;this.tracks=new Map();this.defaults=new Map();this.recordedBuffers=new Map();this.readyPrograms=new Map();this.programMixes=new Map();this.running=false;this.weather='rain';this.revisions=new Map();}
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
 add(item,clip){
  if(!this.ctx||!catalog[item.kind].sound||this.tracks.has(item.id))return;
  const c=this.ctx,filter=c.createBiquadFilter();
  filter.type='lowpass';filter.Q.value=.48;
  const volume=c.createGain();volume.gain.value=0;
  const ambience=c.createGain();ambience.gain.value=0;
  filter.connect(ambience).connect(this.roomBus);
  const stereo=c.createStereoPanner?.();
  if(stereo)filter.connect(stereo).connect(volume);else filter.connect(volume);
  volume.connect(this.master);
  const preset=respondsToRain(item.kind)?this.weather:null;
  const buffer=clip?.buffer??this.defaultBuffer(item.kind,preset);
  const track={kind:item.kind,filter,volume,ambience,stereo,buffer,start:0,end:buffer.duration,source:null,filename:null,preset,...clip};
  this.tracks.set(item.id,track);
  if(broadcastTrack(track)){this.prepareBroadcast();return;}
  if(!playsByEvent(item.kind))this.loop(track);
  const recording=recordings[item.kind];
  if(recording&&!clip){
   const revision=this.revisions.get(item.id)||0;
   this.recording(recording).then(decoded=>{
    if(this.tracks.get(item.id)!==track||(this.revisions.get(item.id)||0)!==revision)return;
    this.setBuffer(track,decoded,recording.split('/').pop(),recording);
    this.changed(this.running,'default-loaded');
   }).catch(()=>{
    if(this.tracks.get(item.id)===track&&(this.revisions.get(item.id)||0)===revision)
     this.changed(this.running,'default-failed');
   });
  }
 }
 prepareBroadcast(){
  if(this.broadcastLoading){this.refreshBroadcasts();return;}
  const programs=Object.values(tvPrograms);
  this.broadcastLoading=Promise.allSettled(programs.map(program=>this.recording(program.path).then(buffer=>{
   this.readyPrograms.set(program.path,buffer);
   this.programMixes.clear();
   this.refreshBroadcasts();
  }))).then(results=>{
   if(results.every(result=>result.status==='rejected'))this.changed(this.running,'broadcast-failed');
  });
 }
 refreshBroadcasts(){
  if(!this.readyPrograms.size)return;
  const preferred=programForWeather(this.sceneWeather,0);
  const options=[...new Set([preferred,tvPrograms.general])].filter(p=>this.readyPrograms.has(p.path));
  if(!options.length)options.push(Object.values(tvPrograms).find(p=>this.readyPrograms.has(p.path)));
  const key=options.map(p=>p.path).join('+');
  let buffer=this.programMixes.get(key);
  const sr=this.ctx.sampleRate;
  if(!buffer){
   const clips=options.flatMap(program=>{
    const source=this.readyPrograms.get(program.path);
    return program.segments.map(([start,seconds])=>{
     const first=Math.min(source.length,Math.round(start*sr));
     const end=Math.min(source.length,Math.round((start+seconds)*sr));
     return {source,first,length:end-first};
    }).filter(clip=>clip.length>0);
   });
   buffer=this.ctx.createBuffer(1,clips.reduce((sum,clip)=>sum+clip.length,0),sr);
   const out=buffer.getChannelData(0);
   let offset=0;
   for(const {source,first,length} of clips){
    const left=source.getChannelData(0),right=source.numberOfChannels>1?source.getChannelData(1):left;
    const edge=Math.max(1,Math.min(Math.round(sr*.012),Math.floor(length/2)));
    const samples=out.subarray(offset,offset+length);
    let power=0,peak=0;
    for(let i=0;i<length;i++){
     const envelope=Math.min(1,i/edge,(length-1-i)/edge);
     const sample=(left[first+i]+right[first+i])*.5*envelope;
     samples[i]=sample;
     power+=sample*sample;
     peak=Math.max(peak,Math.abs(sample));
    }
    // Match clip levels without over-amplifying quiet news recordings.
    const gain=Math.min(.94/Math.max(peak,1e-6),1.35,Math.max(.55,.105/Math.sqrt(power/length)));
    for(let i=0;i<length;i++)samples[i]*=gain;
    offset+=length;
   }
   this.programMixes.set(key,buffer);
  }
  let changed=false;
  for(const track of this.tracks.values()){
   if(!broadcastTrack(track)||track.programKey===key)continue;
   Object.assign(track,{buffer,start:0,end:buffer.duration,filename:tvPrograms.general.path.split('/').pop(),
    defaultRecording:tvPrograms.general.path,programKey:key});
   this.loop(track,.13);
   changed=true;
  }
  if(changed)this.changed(this.running,'default-loaded');
 }
 defaultBuffer(kind,weather){
  const key=weather?kind+':'+weather:kind;
  if(!this.defaults.has(key))this.defaults.set(key,synthesize(this.ctx,kind,weather??'rain'));
  return this.defaults.get(key);
 }
 setRainTexture(weather){
  if(!Object.hasOwn(rainTextures,weather)||this.weather===weather)return;
  this.weather=weather;
  for(const track of this.tracks.values()){
   if(!respondsToRain(track.kind)||track.filename||track.preset===weather)continue;
   track.buffer=this.defaultBuffer(track.kind,weather);
   track.preset=weather;
   if(!track.customSegment)track.end=track.buffer.duration;
   this.loop(track,.26);
  }
 }
 recording(path){
  if(!this.recordedBuffers.has(path)){
   let embedded={};
   const manifest=document.querySelector('#offline-audio');
   if(manifest)embedded=JSON.parse(manifest.textContent);
   const url=embedded[path]??new URL('../'+path,import.meta.url);
   const pending=fetch(url).then(response=>{
    if(!response.ok)throw Error('录音路径无效');
    return response.arrayBuffer();
   }).then(buffer=>this.ctx.decodeAudioData(buffer));
   this.recordedBuffers.set(path,pending);
   pending.catch(()=>this.recordedBuffers.delete(path));
  }
  return this.recordedBuffers.get(path);
 }
 loop(track,fadeTime=.025){
  const c=this.ctx,now=c.currentTime;
  const was=track.source,fade=c.createGain(),source=c.createBufferSource();
  source.buffer=track.buffer;source.loop=true;source.loopStart=track.start;source.loopEnd=track.end;
  fade.gain.value=0;source.connect(fade).connect(track.filter);
  const start=respondsToRain(track.kind)&&!track.filename&&!track.customSegment
   ?track.start+Math.random()*(track.end-track.start):track.start;
  source.start(now,start);fade.gain.setTargetAtTime(1,now,fadeTime);
  track.source={source,fade};
  source.onended=()=>{source.disconnect();fade.disconnect();};
  if(was){
   was.fade.gain.setTargetAtTime(0,now,fadeTime);
   try{was.source.stop(now+fadeTime*5.6);}catch{}
  }
 }
 captureClip(id){
  const track=this.tracks.get(id);
  if(!track||(!track.filename&&!track.customSegment))return;
  const {buffer,start,end,filename,defaultRecording,customSegment,preset}=track;
  return {buffer,start,end,filename,defaultRecording,customSegment,preset};
 }
 remove(id){
  const track=this.tracks.get(id);if(!track)return;
  if(track.source){try{track.source.source.stop();}catch{}}
  track.volume.disconnect();track.ambience.disconnect();track.filter.disconnect();track.stereo?.disconnect();
  this.tracks.delete(id);this.revisions.delete(id);
 }
 setBuffer(track,buffer,filename,defaultRecording=null){
  track.buffer=buffer;track.filename=filename;track.start=0;track.end=buffer.duration;track.defaultRecording=defaultRecording;
  track.customSegment=false;
  if(!playsByEvent(track.kind))this.loop(track);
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
  t.customSegment=true;
  if(!playsByEvent(t.kind)&&t.source){
   t.source.source.loopStart=t.start;t.source.source.loopEnd=t.end;
  }
 }
 hit(id,strength=1,{duration,randomStart=false,delay=0,rateSpread=.06}={}){
  const track=this.tracks.get(id);if(!this.running||!track)return;
  const c=this.ctx,s=c.createBufferSource(),g=c.createGain();
  const rate=1+(Math.random()*2-1)*rateSpread;
  const startTime=c.currentTime+delay;
  const length=Math.min(track.end-track.start,duration?duration*rate:Infinity);
  const offset=track.start+(randomStart&&!track.customSegment?Math.random()*(track.end-track.start-length):0);
  const buffer=track.buffer;
  const endTime=startTime+length/rate;
  s.buffer=buffer;s.playbackRate.value=rate;
  if(duration){
   const attack=Math.min(.11,length/rate*.14),release=Math.min(.19,length/rate*.16);
   g.gain.setValueAtTime(0,startTime);
   g.gain.linearRampToValueAtTime(strength,startTime+attack);
   g.gain.setValueAtTime(strength,endTime-release);
   g.gain.linearRampToValueAtTime(0,endTime);
  }else g.gain.value=strength;
  s.connect(g).connect(track.filter);
  s.start(startTime,offset,length);
  s.onended=()=>{s.disconnect();g.disconnect();};
  return length/rate;
 }
 syncVehicle(pose){
  const ctx=this.ctx;
  if(!ctx)return;
  const now=ctx.currentTime;
  if(this.vehicle&&(!this.running||this.vehicle.at!==pose?.at)){
   for(const {source,level} of this.vehicle.layers){
    level.gain.setTargetAtTime(0,now,.030);
    source.stop(now+.16);
   }
   this.vehicle=null;
  }
  if(!this.running||!pose)return;
  if(!this.vehicle){
   const track=this.tracks.get('street-'+pose.kind);
   if(!track)return;
   const layer=(buffer)=>{
    const source=ctx.createBufferSource(),level=ctx.createGain();
    source.buffer=buffer;source.loop=true;level.gain.value=0;
    source.connect(level).connect(track.filter);
    source.onended=()=>{source.disconnect();level.disconnect();};
    source.start(now,pose.distance%buffer.duration);
    return {source,level};
   };
   const layers=[layer(track.buffer)];
   if(pose.kind!=='bikePass'){
    const key='idle:'+pose.kind;
    if(!this.defaults.has(key))this.defaults.set(key,vehicleIdle(ctx,pose.kind));
    layers.push(layer(this.defaults.get(key)));
   }
   this.vehicle={at:pose.at,layers};
  }
  const [rolling,idle]=this.vehicle.layers;
  const speed=pose.speedRatio;
  rolling.level.gain.setTargetAtTime(1.14*Math.min(1,speed*1.30),now,.105);
  rolling.source.playbackRate.setTargetAtTime(.70+.36*speed,now,.14);
  idle?.level.gain.setTargetAtTime(.59*Math.max(.07,1-speed*1.30),now,.14);
 }
 footstep(surface,passer=false,side=0,threshold=surface){
  if(!this.running)return;
  const ctx=this.ctx,track=passer?this.tracks.get('street-passer'):null;
  if(passer&&!track)return;
  const variant=Math.floor(Math.random()*4),level=ctx.createGain();
  const stereo=!passer&&ctx.createStereoPanner?.();
  if(stereo){stereo.pan.value=side*.08;level.connect(stereo).connect(this.master);}
  else level.connect(track?.filter??this.master);
  const variants=threshold===surface?[[surface,1]]:[[surface,.72],[threshold,.28]];
  const now=ctx.currentTime,variation=.91+Math.random()*.17;
  let playing=variants.length;
  for(const [material,weight] of variants){
   const key='step:'+material+':'+variant;
   if(!this.defaults.has(key))this.defaults.set(key,walkingStep(ctx,material,variant));
   const voice=ctx.createBufferSource(),mix=ctx.createGain();
   voice.buffer=this.defaults.get(key);
   const indoor=['carpet','wood','tile'].includes(material);
   mix.gain.value=weight*variation*(passer?.73:indoor?.42:.23)*(material==='snow'?.72:1);
   voice.connect(mix).connect(level);
   const reflection=indoor&&!passer?ctx.createGain():null;
   if(reflection){reflection.gain.value=.13;mix.connect(reflection).connect(this.roomBus);}
   voice.onended=()=>{
    voice.disconnect();mix.disconnect();reflection?.disconnect();
    if(--playing===0){level.disconnect();stereo?.disconnect?.();}
   };
   voice.start(now);
  }
 }
 update(state){
  if(this.sceneWeather!==state.weather){
   this.sceneWeather=state.weather;
   this.refreshBroadcasts();
  }
  this.setRainTexture(state.weather);
  if(!this.ctx)return;
  const now=this.ctx.currentTime;
  const spaces=listenerSpaces(state.listener,state.opened);
  for(const [room,gain] of this.spaces){
   const weight=spaces.find(([id])=>id===room)?.[1]??0;
   gain.gain.setTargetAtTime(weight,now,.15);
  }
  for(const [id,t] of this.tracks){
   const item=state.items.get(id);if(!item)continue;
   const {gain,cutoff,pan,indirect}=acoustics(item,state.listener,state,spaces);
   t.volume.gain.setTargetAtTime(gain,now,.14);
   t.ambience.gain.setTargetAtTime(indirect,now,.175);
   t.filter.frequency.setTargetAtTime(cutoff,now,.175);
   t.stereo?.pan.setTargetAtTime(pan,now,.13);
  }
 }
}
