import {animate,canvas,changeWall,pick,previewItem,removeItem,syncItem} from './scene.js';
import {catalog,connections,exteriorGlassWalls,itemCategories,layout,roomNames} from './layout.js';
import {SoundHouse} from './audio.js';
import {weatherProfiles} from './weather.js';
import {createActivity,activityProfiles} from './activity.js';
import {periods,presets,speeds,periodAt,formatTime,wrapMinutes} from './time.js';
const $=(selector)=>document.querySelector(selector);
const put=(tag,text)=>{const node=document.createElement(tag);if(text)node.textContent=text;return node;};
const option=(value,name)=>new Option(name,value);
const button=(text,handler)=>{const el=put('button',text);el.type='button';el.addEventListener('click',handler);return el;};
const press=(el,on)=>el.setAttribute('aria-pressed',String(on));
const items=new Map(layout.starting.map(item=>[item.id,{...item}]));
const state={
 items,wallMaterials:new Map(),listener:{room:'bed',x:.66,z:2.58},
 opened:false,lights:{bed:true,living:true,kitchen:true,yard:true},time:'night',minute:presets.night,timeRunning:false,timeSpeed:120,weather:'rain',rain:true,audioPlaying:false,selected:null,placing:null,bucket:null,
};
let nextId=0,wall='bed-out',wallScope='all',candidate=null,noticeTimer;
const note=(text='')=>{$('#status').textContent=text;};
const activities=createActivity();
const showPlay=(playing,event)=>{
 state.audioPlaying=playing;
 const el=$('#play');el.textContent=playing?'Ⅱ　暂停试听':audio.ctx?'▶　继续试听':'▶　开始试听';
 press(el,playing);
 if(event==='default-failed')note('默认录音无法加载，已保留合成声音。');
 if(event==='default-loaded')renderEditor();
};
const audio=new SoundHouse(showPlay);
const materials={brick:['砖','厚重偏闷'],wood:['木','更通透'],glass:['玻璃','偏亮清脆']};

const surfaceText={floorOrTable:'点击空地或桌面摆放',outdoor:'点击任一室外空地摆放',floor:'点击空地摆放',table:'点击任一桌面或台面摆放',hang:'点击屋檐、窗框或墙上的金色挂钩'};
const sounds=['tv','pan','chime','rain','windowRain','air'];
const roomSelect=$('#room'),wallSelect=$('#wall'),scopeSelect=$('#wall-scope'),weatherSelect=$('#weather-select');
const weatherGroups=new Map();
for(const [id,profile] of Object.entries(weatherProfiles)){
 if(!weatherGroups.has(profile.group)){
  const group=put('optgroup');group.label=profile.group;weatherGroups.set(profile.group,group);weatherSelect.append(group);
 }
 weatherGroups.get(profile.group).append(option(id,profile.name));
}
weatherSelect.onchange=()=>{state.weather=weatherSelect.value;updateWeather();};
for(const [id,name] of Object.entries(roomNames))roomSelect.add(option(id,name));
for(const item of layout.walls)wallSelect.add(option(item.id,item.name));
function targetedWalls(){
 if(wallScope==='single')return [wall];
 if(wallScope==='all')return layout.walls.map(({id})=>id);
 const room=state.listener.room;
 const prefix={bed:'bed-',living:'living-',kitchen:'kitchen-',yard:'yard-'}[room];
 return Array.from(new Set([
  ...layout.walls.filter(({id})=>id.startsWith(prefix)).map(({id})=>id),
  ...connections.filter(([a,b])=>a===room||b===room).map(([,,id])=>id),
 ]));
}
for(const [id,[name,description]] of Object.entries(materials)){
 const el=button(name,()=>{
  for(const target of targetedWalls()){
   if(state.wallMaterials.get(target)===id)continue;
   state.wallMaterials.set(target,id);changeWall(target,id);
  }
  syncGlassRain();renderWalls();updateSound();
  note('已应用'+name+'墙。');
 });
 el.dataset.material=id;el.append(put('small',description));$('#materials').append(el);
}
function renderWalls(){
 scopeSelect.value=wallScope;
 wallSelect.hidden=wallScope!=='single';
 wallSelect.value=wall;
 const wallIds=targetedWalls();
 $('#wall-target').textContent=wallScope==='room'?roomNames[state.listener.room]+'相关墙面 · '+wallIds.length+' 面':
  wallScope==='all'?'整屋 · '+wallIds.length+' 面':'';
 for(const el of $('#materials').children)press(el,wallIds.every(id=>state.wallMaterials.get(id)===el.dataset.material));
}
wallSelect.onchange=()=>{wall=wallSelect.value;renderWalls();};
scopeSelect.onchange=()=>{wallScope=scopeSelect.value;renderWalls();};
renderWalls();
function syncGlassRain(){
 const windowTrack=items.get('windowRain');
 const wallCount=Object.keys(exteriorGlassWalls).filter(id=>state.wallMaterials.get(id)==='glass').length;
 for(const wall of layout.walls){
  const room=exteriorGlassWalls[wall.id];
  if(!room)continue;
  const id='glass-rain-'+wall.id;
  if(state.wallMaterials.get(wall.id)!=='glass'){
   if(items.delete(id))audio.remove(id);
   continue;
  }
  const item=items.get(id)??{id,kind:'windowRain',glassWall:wall.id,room,x:wall.x,z:wall.z,y:Math.max(.24,wall.h*.63)};
  item.volume=windowTrack.volume*.78/Math.max(1,wallCount**.28);item.muted=windowTrack.muted;
  items.set(id,item);audio.add(item);
 }
}
function updateSound(){
 state.bucket=Array.from(items.values()).find(item=>item.kind==='bucket'&&item.room==='yard'&&Math.hypot(item.x-layout.drip.x,item.z-layout.drip.z)<.23);
 audio.update(state);
}
function setListener(room,x,z,y=0,placeName=null){
 const center=layout.rooms.find(entry=>entry.id===room);
 state.listener={room,x:x??center.x,z:z??center.z,y,placeName};
 renderListener();renderWalls();updateSound();
}
function renderListener(){
 const name=state.listener.placeName??roomNames[state.listener.room];
 roomSelect.value=state.listener.room;$('#position').textContent='◉ 听音点 · '+name;
}
roomSelect.onchange=()=>setListener(roomSelect.value);
renderListener();
const play=$('#play');
play.onclick=async()=>{
 play.disabled=true;
 try{await audio.toggle(items);updateSound();renderSources();renderEditor();}
 catch(error){note(error.message||'试听启动失败，请重试。');}
 finally{play.disabled=false;}
};
function toggleWindow(){
 if(state.placing)return;
 state.opened=!state.opened;press($('#window'),state.opened);
 $('#window b').textContent=state.opened?'已打开':'关闭';
 updateSound();
}
$('#window').onclick=toggleWindow;
function updateWeather(){
 const profile=weatherProfiles[state.weather];
 state.rain=Boolean(profile.rain);
 const caption=state.time==='night'&&state.weather==='rain'?'雨夜':periods[state.time]+' · '+profile.name;
 $('#weather').textContent=caption;$('.stage').dataset.time=state.time;
 for(const el of document.querySelectorAll('[data-time]:is(button)'))press(el,el.dataset.time===state.time);
 weatherSelect.value=state.weather;
 if((state.selected==='thunder'&&state.weather!=='storm')||(state.selected==='windowRain'&&!state.rain)){state.selected=null;renderEditor();}
 renderSources();
 updateSound();
}
const clockReadout=$('#clock-readout'),clockInput=$('#clock-time'),speedSelect=$('#speed'),flowButton=$('#flow');
let previousClockText='22:30';
for(const speed of speeds)speedSelect.add(option(String(speed),speed+'×'));
speedSelect.value=String(state.timeSpeed);
speedSelect.onchange=()=>{state.timeSpeed=Number(speedSelect.value);};
flowButton.onclick=()=>{
 state.timeRunning=!state.timeRunning;
 press(flowButton,state.timeRunning);
 flowButton.textContent=state.timeRunning?'暂停时间流逝':'开始时间流逝';
};
function setClock(minute){
 state.minute=wrapMinutes(minute);
 const period=periodAt(state.minute);
 if(period!==state.time){
  state.time=period;updateWeather();
 }
 const text=formatTime(state.minute);
 if(text!==previousClockText){
  previousClockText=text;clockReadout.textContent=text;
  if(document.activeElement!==clockInput)clockInput.value=text;
 }
}
clockInput.onchange=()=>{
 if(!clockInput.value)return;
 const [hour,minute]=clockInput.value.split(':').map(Number);
 setClock(hour*60+minute);
};
for(const el of document.querySelectorAll('button[data-time]'))el.onclick=()=>setClock(presets[el.dataset.time]);
const edit=$('#edit');
const tabs=Array.from($('#panel-tabs').children);
function showPanel(name,focus=false){
 for(const tab of tabs){
  const active=tab.id==='tab-'+name;
  tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;
  document.getElementById(tab.getAttribute('aria-controls')).hidden=!active;
  if(active&&focus)tab.focus();
 }
}
tabs.forEach((tab,index)=>{
 tab.onclick=()=>showPanel(tab.id.slice(4));
 tab.onkeydown=event=>{
  const nav={ArrowLeft:(index+tabs.length-1)%tabs.length,ArrowRight:(index+1)%tabs.length,Home:0,End:tabs.length-1};
  if(!Object.hasOwn(nav,event.key))return;
  event.preventDefault();showPanel(tabs[nav[event.key]].id.slice(4),true);
 };
});
showPanel('sound');
function selectItem(id,panel='sound'){
 if($('#controls').hidden)toggleControls();
 state.selected=id;
 $('#'+(panel==='sound'?'sound':'object')+'-editor').append(edit);
 showPanel(panel);edit.open=true;renderSources();renderEditor();note();
}
function itemName(item){
 const siblings=Array.from(items.values()).filter(o=>o.kind===item.kind);
 return catalog[item.kind].name+(siblings.length>1?' '+(siblings.indexOf(item)+1):'');
}
function toggleMute(item){
 item.muted=!item.muted;if(item.id==='windowRain')syncGlassRain();updateSound();renderSources();renderEditor();
}
function renderSources(){
 const root=$('#sources');root.replaceChildren();
 const sorted=Array.from(items.values()).sort((a,b)=>(sounds.indexOf(a.kind)+sounds.length)%sounds.length-(sounds.indexOf(b.kind)+sounds.length)%sounds.length);
 for(const item of sorted){
  if(item.glassWall||!catalog[item.kind].sound)continue;
  if((item.kind==='thunder'&&state.weather!=='storm')||(item.kind==='windowRain'&&!state.rain))continue;
  const row=put('div');row.className='source';
  const pickButton=button(itemName(item),()=>selectItem(item.id));
  pickButton.dataset.itemId=item.id;
  press(pickButton,state.selected===item.id);
  const track=audio.tracks.get(item.id);
  const info=(item.placeName??roomNames[item.room])+(track?.filename?' · 本地/项目录音':'');
  pickButton.append(put('small',info));
  row.append(pickButton);
  if(catalog[item.kind].sound){
   const mute=button(item.muted?'取消静音':'静音',()=>toggleMute(item));
   press(mute,item.muted);mute.setAttribute('aria-label',itemName(item)+(item.muted?'取消静音':'静音'));
   row.append(mute);
  }
  root.append(row);
 }
}
function renderEditor(){
 const item=items.get(state.selected);
 const root=$('#editor');root.replaceChildren();edit.hidden=!item;
 if(!item)return;
 $('#edit-title').textContent=itemName(item)+' · 编辑';
 const virtual=['air','rain','thunder','windowRain'].includes(item.kind);
 if(catalog[item.kind].sound){
  const track=audio.tracks.get(item.id);
  const caption=put('label','音量');const input=put('input');
  Object.assign(input,{type:'range',min:'0',max:'1',step:'.01',value:item.volume});
  input.oninput=()=>{item.volume=Number(input.value);if(item.id==='windowRain')syncGlassRain();updateSound();};
  caption.append(input);root.append(caption);
  const file=put('input');file.type='file';file.accept='audio/*,.wav,.mp3,.m4a,.ogg';
  const label=put('label','替换录音');
  label.append(file);root.append(label);
  const recordedLabel={'tv-bulletin.mp3':'本地新闻简报 · 普通话合成播报','dog-bark.mp3':'真实狗叫录音'};
  const asset=put('p',recordedLabel[track?.filename]||track?.filename||'原创合成试听音');asset.title=asset.textContent;asset.style.overflowWrap='anywhere';root.append(asset);
  file.onchange=async()=>{
   const chosen=file.files?.[0];if(!chosen)return;
   try{
    if(!audio.ctx)audio.init(items);
    updateSound();
    note('正在读取录音…');
    if(await audio.replace(item.id,chosen)){
     note(itemName(item)+'的录音已替换。');renderEditor();renderSources();
    }
   }catch(error){note(error.message||'无法读取这个录音。');}
   file.value='';
  };
  if(track){
   const range=put('div');range.className='loop';
   function timeField(title,value){
    const label=put('label',title),field=put('input');
    Object.assign(field,{type:'number',min:'0',max:String(track.buffer.duration),step:'.001',value:String(Number(value.toFixed(6)))});
    label.append(field);range.append(label);return field;
   }
   const eventSound=Boolean(activityProfiles[item.kind])||['bucket','chime'].includes(item.kind);
   const from=timeField('起点（秒）',track.start),to=timeField('终点（秒）',track.end);
   root.append(range,button(eventSound?'应用触发片段':'应用循环片段',()=>{
    try{
     if(!from.value||!to.value)throw Error('请填写音频的起点和终点。');
     audio.segment(item.id,Number(from.value),Number(to.value));note(eventSound?'下次声音事件会使用这个片段。':'循环片段已更新。');
    }catch(error){note(error.message);}
   }));
  }else root.append(put('p','开始试听或载入录音后可调整播放片段。'));
 }
 if(!virtual){
  const row=put('div');row.className='actions';
  row.append(button('移动',()=>startPlacement(item.kind,item.id)),
   button('旋转',()=>{item.angle+=Math.PI/4;syncItem(item);updateSound();}),
   button('移除',()=>{
    stopPlacement();items.delete(item.id);removeItem(item.id);audio.remove(item.id);
    state.selected=null;renderSources();renderEditor();updateSound();note('物品已移除。');
   }));
  root.append(row);
 }
}
function updatePreview(event,showLabel=true){
 const placing=state.placing;if(!placing)return;
 candidate=pick(event,true,placing.kind);
 if(candidate){
  candidate={...candidate,angle:candidate.angle??items.get(placing.id)?.angle??0};
  previewItem(placing.kind,candidate);
  if(showLabel)$('#placement-text').textContent=catalog[placing.kind].name+' · '+(candidate.placeName??roomNames[candidate.room])+'，点击放好';
 }else{
  previewItem(placing.kind,null);
  if(showLabel)$('#placement-text').textContent=surfaceText[catalog[placing.kind].surface];
 }
}
function startPlacement(kind,id){
 $('#scene-notice').hidden=true;
 state.placing={kind,id};candidate=null;$('.stage').classList.add('placing');
 const box=$('#placement');box.hidden=false;box.replaceChildren();
 const text=put('span',surfaceText[catalog[kind].surface]);text.id='placement-text';
 box.append(text,button('取消',stopPlacement));
 previewItem(kind,id?items.get(id):null);
 if(matchMedia('(max-width: 820px)').matches)$('.stage').scrollIntoView({behavior:'smooth'});
 note();
}
function stopPlacement(){
 if(!state.placing)return;
 state.placing=null;candidate=null;$('.stage').classList.remove('placing');previewItem('',null);$('#placement').hidden=true;
}
function place(event,point){
 const placing=state.placing;
 if(point)candidate=point;else updatePreview(event,false);
 if(!candidate){note('这个位置无法放置。'+surfaceText[catalog[placing.kind].surface]+'。');return;}
 const old=items.get(placing.id);
 const entry=old??{id:'item-'+(++nextId),kind:placing.kind,muted:false,volume:placing.kind==='chime'?.42:.78,angle:0};
 Object.assign(entry,candidate);items.set(entry.id,entry);
 syncItem(entry);audio.add(entry);stopPlacement();updateSound();
 selectItem(entry.id,'objects');
 const message=itemName(entry)+(state.bucket?.id===entry.id?'放在滴水点。等待下一滴雨。':'已放好。');
 note(message);
 if(matchMedia('(max-width: 820px)').matches){
  const notice=$('#scene-notice');
  clearTimeout(noticeTimer);
  notice.textContent=message;notice.hidden=false;
  noticeTimer=setTimeout(()=>{notice.hidden=true;},2400);
 }
}
const lightButtons=$('#light-buttons');
const allLights=button('',()=>{
 const on=Object.values(state.lights).some(value=>!value);
 for(const room of Object.keys(state.lights))state.lights[room]=on;
 renderLights();
});
lightButtons.append(allLights);
for(const room of ['living','kitchen','bed','yard']){
 const el=button(room==='yard'?'室外':roomNames[room],()=>{
  state.lights[room]=!state.lights[room];renderLights();
 });
 el.dataset.light=room;lightButtons.append(el);
}
function renderLights(){
 const allOn=Object.values(state.lights).every(Boolean);
 allLights.textContent=allOn?'关闭全部灯光':'打开全部灯光';
 for(const el of lightButtons.querySelectorAll('[data-light]'))press(el,state.lights[el.dataset.light]);
}
renderLights();
let category=itemCategories[0];
const categoryTabs=$('#category-tabs');
function renderLibrary(){
 for(const tab of categoryTabs.children)press(tab,tab.dataset.category===category.id);
 const grid=$('#items');grid.replaceChildren();
 for(const kind of category.items){
  const el=button(catalog[kind].name,()=>startPlacement(kind));
  el.title=surfaceText[catalog[kind].surface];grid.append(el);
 }
}
for(const choice of itemCategories){
 const tab=button(choice.name,()=>{category=choice;renderLibrary();});tab.dataset.category=choice.id;categoryTabs.append(tab);
}
renderLibrary();
canvas.addEventListener('listen-room',event=>{
 if(state.placing)return;
 const area=layout.outdoorAreas.find(o=>o.id===event.detail);
 if(area)setListener(area.room,area.x,area.z,area.y,area.name);
 else setListener(event.detail);
});
canvas.addEventListener('place-drip',()=>{
 if(state.placing?.kind==='bucket')place(null,{...layout.drip,y:0,area:null,placeName:null,angle:items.get(state.placing.id)?.angle??0});
});
canvas.addEventListener('pointermove',event=>{if(state.placing)updatePreview(event);});
canvas.addEventListener('pointerdown',event=>{if(state.placing)updatePreview(event);});
canvas.addEventListener('pointerleave',()=>{if(state.placing)previewItem('',null);});
canvas.addEventListener('click',event=>{
 if(state.placing){place(event);return;}
 const hit=pick(event);
 if(!hit)return;
 if(hit.window){toggleWindow();return;}
 if(hit.item){selectItem(hit.item,'objects');return;}
 if(hit.light){
  state.lights[hit.light]=!state.lights[hit.light];renderLights();return;
 }
 if(hit.wall){
  wall=hit.wall;wallScope='single';if($('#controls').hidden)toggleControls();showPanel('environment');$('#walls').open=true;renderWalls();
  note('已选中'+layout.walls.find(w=>w.id===wall).name+'。');return;
 }
 if(hit.room)setListener(hit.room,hit.x,hit.z,hit.baseY??hit.ground??0,hit.placeName);
});
document.addEventListener('keydown',event=>{if(event.key==='Escape')stopPlacement();});
function toggleControls(){
 const root=$('#controls');root.hidden=!root.hidden;
 const control=$('#collapse');control.textContent=root.hidden?'展开面板':'收起面板';
 control.setAttribute('aria-expanded',String(!root.hidden));
}
$('#collapse').onclick=toggleControls;
for(const item of items.values())syncItem(item);
renderSources();updateWeather();renderEditor();
animate(()=>state,id=>audio.hit(id,.88),strength=>{
 for(const item of items.values())if(item.kind==='chime')audio.hit(item.id,strength);
},(dt,now)=>{
 if(state.timeRunning)setClock(state.minute+dt*state.timeSpeed/60);
 if(!audio.running)return;
 activities(dt,state,(item,strength,options)=>{
  if(item.kind==='thunder')state.lightning=now;
  item.activity={at:now,duration:options.duration};
  audio.hit(item.id,strength,options);
 });
},()=>audio.update(state));
