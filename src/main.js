import {animate,canvas,changeWall,pick,canRotateOnTable,previewItem,removeItem,syncItem,highlightInteraction,lightFixtures,addFootprint,markTutorialSpot} from './scene.js';
import {catalog,connections,exteriorGlassWalls,itemCategories,layout,roomNames,walkTargets,streetPoint,restingSpots,isApartment,isGarden,isCottage,sceneId,outdoorRoom,hasPower,isPowered} from './layout.js';
import {SoundHouse} from './audio.js';
import {weatherProfiles} from './weather.js';
import {createActivity,activityProfiles} from './activity.js';
import {periods,presets,speeds,periodAt,formatTime,wrapMinutes} from './time.js';
import {createWalker,createStreetLife,createSkyLife,createNeighborhoodLife,groundAt} from './walk.js';
import {loadScene,storeScene} from './save-state.js';
const $=(selector)=>document.querySelector(selector);
const put=(tag,text)=>{const node=document.createElement(tag);if(text)node.textContent=text;return node;};
const option=(value,name)=>new Option(name,value);
const button=(text,handler)=>{const el=put('button',text);el.type='button';el.addEventListener('click',handler);return el;};
const press=(el,on)=>el.setAttribute('aria-pressed',String(on));
const saveWarning=$('#save-warning');
function warnSave(message){
 saveWarning.textContent=message;saveWarning.hidden=false;
}
let saved=null;
try{saved=loadScene();}
catch{warnSave('无法读取本地布置，已载入默认小屋。');}
const items=saved?.items??new Map(layout.starting.map(item=>[item.id,{...item}]));
const sceneSelect=$('#scene-select');
sceneSelect.value=sceneId;
document.title='万籁 · '+layout.name;
if(isGarden)$('#listen-tip').textContent='点石径行走，点灯开关。戴耳机可听出方向。';
$('.stage').dataset.scene=sceneSelect.value;
$('.stage').setAttribute('aria-label',layout.name+'场景');
sceneSelect.onchange=()=>{
 if(saveTimer||hasSave&&state.timeRunning)saveNow();
 const url=new URL(location.href);
 url.searchParams.set('scene',sceneSelect.value);
 location.assign(url);
};
const walker=createWalker(walkTargets[layout.spawn]),street=createStreetLife(),skyLife=createSkyLife(),neighborhood=createNeighborhoodLife();
const streetWalker={id:'street-passer',kind:'passer',room:'yard',x:0,z:7.02,y:-.45,volume:.80,ambient:true};
const streetTraffic=Object.fromEntries(Object.entries({cat:.80,dog:.75,carPass:2.15,bikePass:1.65,scooterPass:1.58,vanPass:2.04}).map(([kind,volume])=>
 [kind,{id:'street-'+kind,kind,room:'yard',x:0,y:0,z:8,volume,presence:0,ambient:true}]));
const skyBird={id:'sky-bird',kind:'bird',room:'yard',x:0,y:4,z:-2,volume:.72,presence:0,ambient:true};
const skyPlane={id:'sky-plane',kind:'plane',room:'yard',x:0,y:7,z:-7,volume:1.4,presence:0,ambient:true};
if(!isGarden)for(const item of [streetWalker,skyBird,skyPlane,...Object.values(streetTraffic)])items.set(item.id,item);
let seatIntent=null,rest=null;
const state={
 wallMaterials:new Map(),listener:walker.pose,passer:null,traffic:null,flight:null,snowCover:0,lightOverrides:new Map(),
 opened:isApartment,lights:Object.fromEntries(Object.keys(roomNames).map(room=>[room,true])),time:'night',minute:presets.night,timeRunning:false,timeSpeed:120,weather:'rain',rain:true,audioPlaying:false,selected:null,placing:null,bucket:null,
 ...saved,items,
};
let nextId=[...items.keys()].reduce((max,id)=>id.startsWith('item-')?Math.max(max,Number(id.slice(5))):max,0),wall='bed-out',wallScope='all',candidate=null,noticeTimer;
const note=(text='')=>{$('#status').textContent=text;};
const undoButton=$('#undo-layout');
let undoAction=null,saveTimer=0,hasSave=Boolean(saved);
function saveNow(){
 clearTimeout(saveTimer);saveTimer=0;
 try{storeScene(state);saveWarning.hidden=true;hasSave=true;}
 catch{warnSave('浏览器暂时无法保存。刷新前请保留这个页面。');}
}
function saveSoon(){
 clearTimeout(saveTimer);saveTimer=setTimeout(saveNow,180);
}
function saveOnExit(){
 if(saveTimer||(hasSave&&state.timeRunning))saveNow();
}
window.addEventListener('pagehide',saveOnExit);
document.addEventListener('visibilitychange',()=>{if(document.hidden)saveOnExit();});
function recordEdit(label,restore){
 undoAction=restore;
 undoButton.hidden=false;
 undoButton.setAttribute('aria-label','撤销'+label);
 saveNow();
}
undoButton.onclick=()=>{
 if(!undoAction)return;
 const restore=undoAction;
 undoAction=null;undoButton.hidden=true;
 stopPlacement();restore();
 renderSources();renderEditor();renderLights();renderWalls();updateSound();replanWalk();
 saveNow();note('已撤销上一步布置。');
};
const activities=createActivity();
const showPlay=(playing,event)=>{
 state.audioPlaying=playing;
 const el=$('#play');el.textContent=playing?'Ⅱ　暂停试听':audio.ctx?'▶　继续试听':'▶　开始试听';
 press(el,playing);
 if(event==='default-failed')note('默认录音无法加载，已保留合成声音。');
 if(event==='broadcast-failed')note('电视节目加载失败，可在电视编辑中替换录音。');
 if(event==='default-loaded'){renderEditor();renderSources();}
};
const audio=new SoundHouse(showPlay);
const materials={brick:['砖','厚重偏闷'],wood:['木','更通透'],glass:['玻璃','偏亮清脆']};

const surfaceText={floorOrTable:'点地面、桌面或架面摆放',outdoor:'点庭院、草地、小径或街边摆放',floor:'点击空地摆放',table:'点桌面、台面或置物架摆放',hang:'点场景里的金色挂点'};
const sounds=['tv','pan','chime','rain','windowRain','air'];
const wallSelect=$('#wall'),scopeSelect=$('#wall-scope'),weatherSelect=$('#weather-select');
const weatherGroups=new Map();
for(const [id,profile] of Object.entries(weatherProfiles)){
 if(!weatherGroups.has(profile.group)){
  const group=put('optgroup');group.label=profile.group;weatherGroups.set(profile.group,group);weatherSelect.append(group);
 }
 weatherGroups.get(profile.group).append(option(id,profile.name));
}
weatherSelect.onchange=()=>{state.weather=weatherSelect.value;updateWeather();saveNow();};
for(const item of layout.walls)wallSelect.add(option(item.id,item.name));
function targetedWalls(){
 if(wallScope==='single')return [wall];
 if(wallScope==='all')return layout.walls.map(({id})=>id);
 const room=state.listener.room;
 const prefix=room+'-';
 return Array.from(new Set([
  ...layout.walls.filter(({id})=>id.startsWith(prefix)).map(({id})=>id),
  ...connections.filter(([a,b])=>a===room||b===room).map(([,,id])=>id),
 ]));
}
for(const [id,[name,description]] of Object.entries(materials)){
 const el=button(name,()=>{
  const previous=targetedWalls().filter(target=>state.wallMaterials.get(target)!==id)
   .map(target=>[target,state.wallMaterials.get(target)]);
  if(!previous.length)return;
  for(const [target] of previous){
   state.wallMaterials.set(target,id);changeWall(target,id);
  }
  syncGlassRain();renderWalls();updateSound();
  recordEdit('换墙材质',()=>{
   for(const [target,material] of previous){
    if(material)state.wallMaterials.set(target,material);else state.wallMaterials.delete(target);
    changeWall(target,material);
   }
   syncGlassRain();
  });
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
 if(!windowTrack)return;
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
  item.volume=windowTrack.volume*.66/Math.max(1,Math.sqrt(wallCount));item.muted=windowTrack.muted;
  items.set(id,item);audio.add(item);
 }
}
function updateSound(){
 state.bucket=Array.from(items.values()).find(item=>item.kind==='bucket'&&item.room===layout.drip.room&&Math.hypot(item.x-layout.drip.x,item.z-layout.drip.z)<.23);
 audio.update(state);
}
function walkTo(target){
 if(!walker.go(target,Array.from(items.values()))){note('这里走不过去，试试附近的空地。');return false;}
 return true;
}
function setListener(room,x,z){
 const target=x===undefined?walkTargets[room]:{x,z};
 if(!target)return;
 seatIntent=null;
 if(rest){rest.leaving=true;rest.next={...target,room};return;}
 walkTo({...target,room});
}
function restAt(id){
 if(rest){
  rest.leaving=true;
  rest.next=null;
  seatIntent=rest.id===id?null:id;
  return;
 }
 seatIntent=walkTo(restingSpots[id].approach)?id:null;
}
$('#stand').onclick=()=>{if(rest){seatIntent=null;rest.next=null;rest.leaving=true;}};
function updateRest(dt){
 if(!rest&&seatIntent&&!walker.pose.moving&&!walker.pose.target){
  const target=restingSpots[seatIntent];
  rest={id:seatIntent,target,from:{...walker.pose},amount:0,leaving:false,next:null};
  seatIntent=null;
 }
 if(!rest)return false;
 rest.amount=Math.max(0,Math.min(1,rest.amount+dt*(rest.leaving?-2.64:2.14)));
 if(rest.leaving&&rest.amount===0){
  const next=rest.next;rest=null;state.listener=walker.pose;$('#stand').hidden=true;
  if(seatIntent)restAt(seatIntent);else if(next)walkTo(next);
  return true;
 }
 const {from,target,amount}=rest,w=amount*amount*(3-2*amount);
 const blend=(a,b)=>a+(b-a)*w;
 state.listener={...from,x:blend(from.x,target.x),y:blend(from.y,target.y),z:blend(from.z,target.z),
  angle:from.angle+Math.atan2(Math.sin(target.angle-from.angle),Math.cos(target.angle-from.angle))*w,
  moving:false,posture:target.posture,postureProgress:w,earHeight:blend(.82,target.posture==='lie'?.17:.62),restLabel:target.result};
 $('#stand').hidden=false;
 return true;
}
function replanWalk(){
 const target=walker.pose.target;
 if(target)walker.go(groundAt(target.x,target.z),Array.from(items.values()));
}
function renderListener(){
 const name=state.listener.placeName??roomNames[state.listener.room];
 $('#position').textContent='◉ '+name+(state.listener.restLabel?' · '+state.listener.restLabel:'');
}
renderListener();
const play=$('#play');
play.onclick=async()=>{
 play.disabled=true;
 try{await audio.toggle(items);updateSound();renderSources();renderEditor();}
 catch(error){note(error.message||'试听启动失败，请重试。');}
 finally{play.disabled=false;}
};
const tours={
 cottage:{title:'雨庭小屋 · 窗内窗外的雨声',steps:[
  ['先在卧室听。雨打玻璃的声音近，院中的雨声隔着墙。','bed'],
  ['走到庭院，再听雨声的音量和方向。','yard'],
 ]},
 apartment:{title:'长廊公寓 · 从走廊听向阳台',steps:[
  ['站在走廊，听隔着阳台门传来的雨声。','hall'],
  ['走到阳台，比较雨声和风铃的方位。','balcony'],
 ]},
 'pond-house':{title:'池畔小屋 · 沿着石槽落水声走',steps:[
  ['先在客厅听石槽落水声从哪里传来。','living'],
  ['坐进东翼听水间，听靠近石槽时的细碎水声。','listeningSeat'],
 ]},
};
const tour=tours[sceneId];
if(tour){
 const details=$('#sound-tour'),title=$('#tour-title'),step=$('#tour-step');
 const action=$('#tour-action'),next=$('#tour-next');
 const lamp=[...lightFixtures].find(([,room])=>room==='living')??[...lightFixtures][0];
 const marker=$('#tour-marker');
 const steps=[...tour.steps,...(lamp?[['点地图里标出的灯，看看它怎样开关。','light']]:[]),['打开布置，选一个物件，再点地图上的合适位置放下。','objects']];
 let index=0;
 const render=()=>{
  title.textContent=tour.title;
  step.textContent=(index+1)+' / '+steps.length+'　'+steps[index][0];
  const target=steps[index][1];
  action.textContent=target==='objects'?'打开布置':target==='light'?'试一下开关':'前往并试听';
  markTutorialSpot(marker,details.open?(target==='light'?{light:lamp[0]}:restingSpots[target]?.approach??walkTargets[target]):null);
  next.textContent=index===steps.length-1?'完成':'下一步';
 };
 next.onclick=()=>{
  if(index<steps.length-1){index++;render();return;}
  try{localStorage.setItem('wanlai-tour:'+sceneId,'done');}catch{}
  details.open=false;index=0;render();
 };
 action.onclick=async()=>{
  const target=steps[index][1];
  if(target==='light'){toggleFixture(...lamp);return;}
  if(target==='objects'){showPanel('objects');return;}
  try{
   if(!state.audioPlaying&&!play.disabled)await play.onclick();
   if(state.weather!=='rain'){state.weather='rain';updateWeather();updateSound();}
   if(restingSpots[target])restAt(target);
   else setListener(target);
  }catch(error){note(error.message);}
 };
 try{details.open=!localStorage.getItem('wanlai-tour:'+sceneId);}catch{details.open=true;}
 render();
 details.addEventListener('toggle',render);
 window.addEventListener('resize',render);
}else $('#sound-tour').hidden=true;
function toggleWindow(){
 if(state.placing)return;
 state.opened=!state.opened;
 updateSound();saveNow();
}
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
const clockReadout=$('#clock-readout'),clockValue=$('#clock-value'),clockDialog=$('#clock-dialog');
const clockInput=$('#clock-time'),speedSelect=$('#speed'),flowButton=$('#flow');
let previousClockText='';
for(const speed of speeds)speedSelect.add(option(String(speed),speed+'×'));
speedSelect.value=String(state.timeSpeed);
speedSelect.onchange=()=>{state.timeSpeed=Number(speedSelect.value);saveNow();};
function renderTimeFlow(){
 press(flowButton,state.timeRunning);
 flowButton.textContent=state.timeRunning?'暂停时间流逝':'开始时间流逝';
}
flowButton.onclick=()=>{state.timeRunning=!state.timeRunning;renderTimeFlow();saveNow();};
function setClock(minute){
 state.minute=wrapMinutes(minute);
 const period=periodAt(state.minute);
 if(period!==state.time){
  state.time=period;updateWeather();
 }
 const text=formatTime(state.minute);
 if(text!==previousClockText){
  previousClockText=text;clockValue.textContent=text;
  if(document.activeElement!==clockInput)clockInput.value=text;
 }
}
clockInput.onchange=()=>{
 if(!clockInput.value)return;
 const [hour,minute]=clockInput.value.split(':').map(Number);
 setClock(hour*60+minute);saveNow();
};
for(const el of document.querySelectorAll('button[data-time]'))el.onclick=()=>{setClock(presets[el.dataset.time]);saveNow();};
clockReadout.onclick=()=>{
 clockInput.value=formatTime(state.minute);
 clockDialog.showModal();
};
clockDialog.onclick=event=>{
 // Clicks inside the form are handled by its own controls.
 if(event.target===clockDialog)clockDialog.close();
};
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
 return (item.name??catalog[item.kind].name)+(siblings.length>1?' '+(siblings.indexOf(item)+1):'');
}
function toggleMute(item){
 item.muted=!item.muted;if(item.id==='windowRain')syncGlassRain();updateSound();renderSources();renderEditor();saveNow();
}
function renderSources(){
 const root=$('#sources');root.replaceChildren();
 const sorted=Array.from(items.values()).sort((a,b)=>(sounds.indexOf(a.kind)+sounds.length)%sounds.length-(sounds.indexOf(b.kind)+sounds.length)%sounds.length);
 for(const item of sorted){
  if(item.glassWall||item.ambient||!catalog[item.kind].sound)continue;
  if((item.kind==='thunder'&&state.weather!=='storm')||(item.kind==='windowRain'&&!state.rain))continue;
  const row=put('div');row.className='source';
  const pickButton=button(itemName(item),()=>selectItem(item.id));
  pickButton.dataset.itemId=item.id;
  press(pickButton,state.selected===item.id);
  const track=audio.tracks.get(item.id);
  const info=(item.placeName??roomNames[item.room])+(hasPower(item.kind)?(isPowered(item)?' · 开启':' · 关闭'):'')+(track?.filename?' · 本地/项目录音':'');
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
 if(hasPower(item.kind)){
  const power=button(isPowered(item)?'关闭'+catalog[item.kind].name:'开启'+catalog[item.kind].name,()=>togglePower(item));
  press(power,isPowered(item));root.append(power);
 }else if(['doorbell','keyboard'].includes(item.kind)){
  root.append(button(item.kind==='doorbell'?'按门铃':'敲键盘',()=>triggerProp(item)));
 }
 if(catalog[item.kind].sound){
  const track=audio.tracks.get(item.id);
  const caption=put('label','音量');const input=put('input');
  Object.assign(input,{type:'range',min:'0',max:'1',step:'.01',value:item.volume});
  input.oninput=()=>{item.volume=Number(input.value);if(item.id==='windowRain')syncGlassRain();updateSound();saveSoon();};
  input.onchange=saveNow;
  caption.append(input);root.append(caption);
  const file=put('input');file.type='file';file.accept='audio/*,.wav,.mp3,.m4a,.ogg';
  const label=put('label','替换录音');
  label.append(file);root.append(label);
  const recordedLabel={'tv-culture.mp3':'中国新闻网 · 真人新闻轮播','dog-bark.mp3':'真实狗叫录音'};
  const asset=put('p',recordedLabel[track?.filename]||track?.filename||(item.kind==='tv'?'项目内置真人新闻录音':'原创合成试听音'));asset.title=asset.textContent;asset.style.overflowWrap='anywhere';root.append(asset);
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
   const eventSound=Boolean(activityProfiles[item.kind])||['bucket','chime','doorbell','keyboard'].includes(item.kind);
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
   button('旋转',()=>{
    const angle=item.angle;
    const nextAngle=angle+Math.PI/4;
    if(!canRotateOnTable(item,nextAngle)){
     note('旋转后会超出台面，先往里移一点。');
     return;
    }
    item.angle=nextAngle;syncItem(item);updateSound();replanWalk();
    recordEdit('旋转物品',()=>{item.angle=angle;syncItem(item);});
   }),
   button('移除',()=>{
    stopPlacement();
    const clip=audio.captureClip(item.id),lightId='item-light-'+item.id;
    const wasLit=state.lightOverrides.get(lightId);
    discardItem(item.id);
    renderSources();renderEditor();updateSound();renderLights();replanWalk();
    recordEdit('移除物品',()=>{
     items.set(item.id,item);syncItem(item);audio.add(item,clip);
     if(wasLit!==undefined)state.lightOverrides.set(lightId,wasLit);
     state.selected=item.id;
    });
    note('物品已移除。');
   }));
  root.append(row);
 }
}
const placementSize={teaTray:.22,books:.15,tilePot:.18,rainJar:.28,stoneLantern:.24,flowerVase:.12,tv:.42,pan:.24,radio:.15,lamp:.13,plant:.17,speaker:.17,fan:.21,bench:.37,bicycle:.27,turntable:.19,kettle:.13,fountain:.23,fridge:.28,doorbell:.09,keyboard:.16,bucket:.24,person:.18,dog:.17,cat:.15,bird:.10,clock:.12,chime:.10};
const placementHint=()=>$('#placement-text');
let placementError='';
function blockedPlacement(point,placing){
 const {x,y,z,room}=point;
 const hanging=catalog[placing.kind].surface==='hang';
 if(!hanging&&y<=groundAt(x,z).y+.12&&Math.hypot(x-state.listener.x,z-state.listener.z)<.34)
  return '这儿有人站着，换个落点。';
 const radius=placementSize[placing.kind];
 for(const item of items.values()){
  if(item.ambient||item.id===placing.id||item.room!==room||!placementSize[item.kind]||Math.abs(item.y-y)>.22)continue;
  if(Math.hypot(item.x-x,item.z-z)<radius+placementSize[item.kind])
   return '这里已经有物品，往旁边挪一点。';
 }
 return '';
}
function stagePlacement(point){
 const placing=state.placing;
 candidate=null;
 placementError=point?.invalid??(point?blockedPlacement(point,placing):'');
 if(point&&!placementError)candidate={...point,angle:point.angle??items.get(placing.id)?.angle??0};
 previewItem(placing.kind,candidate);
 const hint=placementHint();
 hint.textContent=placementError||(candidate?catalog[placing.kind].name+' · '+(candidate.placeName??roomNames[candidate.room])+(placing.touch?'，确认后放下':'，点击放好'):surfaceText[catalog[placing.kind].surface]);
 $('#placement').classList.toggle('invalid',Boolean(placementError));
 const confirm=$('#confirm-placement');
 confirm.hidden=!placing.touch;
 confirm.disabled=!candidate;
}
function updatePreview(event){
 const placing=state.placing;
 if(placing)stagePlacement(pick(event,true,placing.kind,items.get(placing.id)?.angle??0));
}
function startPlacement(kind,id){
 $('#scene-notice').hidden=true;
 state.placing={kind,id,touch:matchMedia('(pointer: coarse), (max-width: 600px)').matches};
 candidate=null;placementError='';$('.stage').classList.add('placing');
 const box=$('#placement');
 box.hidden=false;box.replaceChildren();box.classList.remove('invalid');
 const text=put('span',surfaceText[catalog[kind].surface]);text.id='placement-text';text.setAttribute('aria-live','polite');
 const confirm=button('放这里',()=>place());confirm.id='confirm-placement';confirm.disabled=true;confirm.hidden=!state.placing.touch;
 box.append(text,confirm,button('取消',stopPlacement));
 previewItem(kind,null);
 if(matchMedia('(max-width: 820px)').matches)$('.stage').scrollIntoView({behavior:'instant'});
 note();
}
function stopPlacement(){
 if(!state.placing)return;
 state.placing=null;candidate=null;placementError='';$('.stage').classList.remove('placing');previewItem('',null);$('#placement').hidden=true;
}
function discardItem(id){
 items.delete(id);removeItem(id);audio.remove(id);
 state.lightOverrides.delete('item-light-'+id);
 if(state.selected===id)state.selected=null;
}
function place(event,point){
 const placing=state.placing;
 if(point)stagePlacement(point);else if(event)updatePreview(event);
 if(!candidate){
  const message=placementError||surfaceText[catalog[placing.kind].surface];
  placementHint().textContent=message;
  $('#placement').classList.add('invalid');
  return;
 }
 const old=items.get(placing.id);
 const previous=old&&{x:old.x,y:old.y,z:old.z,room:old.room,area:old.area,placeName:old.placeName,angle:old.angle};
 const entry=old??{id:'item-'+(++nextId),kind:placing.kind,muted:false,volume:placing.kind==='fountain'?.32:placing.kind==='chime'?.42:.78,angle:0};
 Object.assign(entry,candidate);items.set(entry.id,entry);
 syncItem(entry);audio.add(entry);stopPlacement();updateSound();renderLights();replanWalk();
 selectItem(entry.id,'objects');
 recordEdit(old?'移动物品':'放置物品',()=>{
  if(previous){Object.assign(entry,previous);syncItem(entry);}
  else discardItem(entry.id);
 });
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
const groupLights=(room)=>Array.from(lightFixtures.entries()).filter(([,zone])=>zone===room);
const isLightOn=(id,zone)=>state.lightOverrides.get(id)??state.lights[zone];
function groupOn(room,all=true){
 const entries=groupLights(room);
 return entries.length?(all?entries.every(([id])=>isLightOn(id,room)):entries.some(([id])=>isLightOn(id,room))):state.lights[room];
}
function switchGroup(room,on){
 state.lights[room]=on;
 for(const [id] of groupLights(room))state.lightOverrides.delete(id);
}
const allLights=button('',()=>{
 const on=Object.keys(state.lights).some(room=>!groupOn(room));
 for(const room of Object.keys(state.lights))switchGroup(room,on);
 renderLights();saveNow();
});
lightButtons.append(allLights);
for(const room of Object.keys(roomNames)){
 const el=button(room==='yard'&&isCottage?'室外':roomNames[room],()=>{
  switchGroup(room,!groupOn(room));renderLights();saveNow();
 });
 el.dataset.light=room;lightButtons.append(el);
}
function renderLights(){
 const allOn=Object.keys(state.lights).every(room=>groupOn(room));
 allLights.textContent=allOn?'关闭全部灯光':'打开全部灯光';
 for(const el of lightButtons.querySelectorAll('[data-light]')){
  const room=el.dataset.light;
  el.setAttribute('aria-pressed',groupOn(room)?'true':groupOn(room,false)?'mixed':'false');
 }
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
 const area=event.detail===streetPoint.id?streetPoint:layout.outdoorAreas.find(o=>o.id===event.detail);
 if(area)setListener(area.room,area.x,area.z);
 else setListener(event.detail);
});
canvas.addEventListener('place-drip',()=>{
 if(state.placing?.kind!=='bucket')return;
 const point={x:layout.drip.x,z:layout.drip.z,room:layout.drip.room,y:0,area:null,placeName:null};
 if(state.placing.touch)stagePlacement(point);else place(null,point);
});
canvas.addEventListener('pointermove',event=>{
 if(state.placing){highlightInteraction(null);updatePreview(event);}
 else highlightInteraction(event);
});
canvas.addEventListener('pointerdown',event=>{
 if(!state.placing)return;
 if(event.pointerType==='touch')state.placing.touch=true;
 updatePreview(event);
});
canvas.addEventListener('pointerleave',()=>{
 highlightInteraction(null);
 if(state.placing&&!state.placing.touch)stagePlacement(null);
});
function propNotice(message){
 note(message);
 const notice=$('#scene-notice');
 clearTimeout(noticeTimer);notice.textContent=message;notice.hidden=false;
 noticeTimer=setTimeout(()=>{notice.hidden=true;},2100);
}
async function togglePower(item){
 item.powered=!isPowered(item);
 const on=item.powered;
 updateSound();renderSources();renderEditor();saveNow();
 propNotice(catalog[item.kind].name+(on?'已开启':'已关闭'));
 if(on&&!audio.running&&!play.disabled)await play.onclick();
}
async function triggerProp(item){
 if(!audio.running&&!play.disabled)await play.onclick();
 if(item.activity&&sceneClock<item.activity.at+item.activity.duration)return;
 const duration=audio.hit(item.id,.94,{duration:item.kind==='doorbell'?1.65:2.45,rateSpread:.016});
 if(duration)item.activity={at:sceneClock,duration};
}
function toggleFixture(id,zone){
 if(!zone)return;
 state.lightOverrides.set(id,!isLightOn(id,zone));
 renderLights();saveNow();
}
canvas.addEventListener('garden-rest',()=>{if(!state.placing)restAt('pavilionSeat');});
canvas.addEventListener('click',event=>{
 if(state.placing){if(!state.placing.touch)place(event);return;}
 const hit=pick(event);
 if(!hit)return;
 if(hit.window){toggleWindow();return;}
 if(hit.rest){restAt(hit.rest);return;}
 if(hit.light){
  const zone=typeof hit.zone==='function'?hit.zone():hit.zone;
  toggleFixture(hit.light,zone);
  return;
 }
 if(hit.item){
  const item=items.get(hit.item);
  if(item&&!event.shiftKey){
   if(isGarden&&item.kind==='lamp'){toggleFixture('item-light-'+item.id,item.room);return;}
   if(hasPower(item.kind)){togglePower(item);return;}
   if(['doorbell','keyboard'].includes(item.kind)){triggerProp(item);return;}
  }
  selectItem(hit.item,'objects');return;
 }
 if(hit.wall){
  wall=hit.wall;wallScope='single';if($('#controls').hidden)toggleControls();showPanel('environment');$('#walls').open=true;renderWalls();
  note('已选中'+layout.walls.find(w=>w.id===wall).name+'。');return;
 }
 if(hit.room)setListener(hit.room,hit.x,hit.z);
});
document.addEventListener('keydown',event=>{if(event.key==='Escape')stopPlacement();});
function toggleControls(){
 const root=$('#controls');root.hidden=!root.hidden;
 const control=$('#collapse');control.textContent=root.hidden?'展开面板':'收起面板';
 control.setAttribute('aria-expanded',String(!root.hidden));
}
$('#collapse').onclick=toggleControls;
for(const item of items.values())if(!item.ambient)syncItem(item);
for(const [id,material] of state.wallMaterials)changeWall(id,material);
syncGlassRain();setClock(state.minute);renderTimeFlow();renderLights();updateWeather();renderEditor();
let lastSound=0,lastLabel='',foot=1,wasMoving=false,sceneClock=0;
const chimesNear=new Set();
function footSurface(point){
 if(outdoorRoom(point.room)&&!point.sheltered&&state.snowCover*(point.snowFactor??1)>.34)return 'snow';
 if(outdoorRoom(point.room)&&!point.sheltered&&state.rain&&point.surface!=='grass')return 'wet';
 return point.surface;
}
animate(()=>state,id=>audio.hit(id,.88),(dt,now)=>{
 sceneClock=now;
 if(state.timeRunning)setClock(state.minute+dt*state.timeSpeed/60);
 const nextSnow=weatherProfiles[state.weather].snow;
 state.snowCover+=(nextSnow-state.snowCover)*(1-Math.exp(-dt*.64));
 const walked=walker.tick(dt,(point,angle,side)=>{
  const surface=footSurface(point);
  const behind=groundAt(point.x-Math.sin(angle)*.13,point.z-Math.cos(angle)*.13);
  audio.footstep(surface,false,side,footSurface(behind));
  if(surface==='snow')addFootprint(point,angle,side,now);
 });
 if(isApartment&&walked&&!state.opened&&walker.pose.target){
  const {x,z,target,angle}=walker.pose,door=layout.door;
  if(Math.abs(z-door.z)<door.width/2&&Math.abs(x-door.x)<.48&&
   (target.x-door.x)*Math.sin(angle)>0)toggleWindow();
 }
 const moved=updateRest(dt)||walked;
 const label=(state.listener.placeName??state.listener.room)+(state.listener.restLabel??'');
 if(walked)for(const item of items.values())if(item.kind==='chime'){
  const distance=Math.hypot(item.x-state.listener.x,item.z-state.listener.z);
  if(distance>1.05||item.room!==state.listener.room){chimesNear.delete(item.id);continue;}
  if(distance<.75&&!chimesNear.has(item.id)){
   chimesNear.add(item.id);item.activity={at:now,duration:1.10};
   audio.update(state);audio.hit(item.id,.58);
  }
 }
 if(label!==lastLabel){lastLabel=label;renderListener();renderWalls();}
 $('#position').classList.toggle('walking',walker.pose.moving);
 const previousTraffic=state.traffic;
 if(!isGarden){
  const dogEnabled=state.weather!=='storm';
  state.passer=street(dt,point=>{
   Object.assign(streetWalker,point);audio.update(state);
   const surface=footSurface(point);audio.footstep(surface,true);
   if(surface==='snow'){foot*=-1;addFootprint(point,point.angle,foot,now);}
  },()=>{
   if(!dogEnabled)return;
   const dog=Array.from(items.values()).find(item=>item.kind==='dog'&&!item.muted&&!item.ambient&&Math.hypot(item.x-streetWalker.x,item.z-streetWalker.z)<4);
   if(dog)audio.hit(dog.id,.74,{duration:2.2,randomStart:true});
  });
  if(state.passer)Object.assign(streetWalker,state.passer);
  else streetWalker.presence=0;
  const roadUsers=[walker.pose];
  for(const item of items.values()){
   if(item.kind==='person'&&!item.ambient)roadUsers.push(item.motionPosition?{...item,...item.motionPosition}:item);
  }
  state.traffic=neighborhood(dt,state.weather,(pose,duration)=>{
   const track=streetTraffic[pose.kind];
   Object.assign(track,pose);audio.update(state);
   audio.hit(track.id,.92,{duration,rateSpread:0,randomStart:pose.kind==='dog'});
  },roadUsers);
  if(state.traffic)Object.assign(streetTraffic[state.traffic.kind],state.traffic);
  if(previousTraffic&&!state.traffic)streetTraffic[previousTraffic.kind].presence=0;
  audio.syncVehicle(state.traffic?.kind.endsWith('Pass')?state.traffic:null);
  state.flight=skyLife(dt,state,(pose,duration)=>{
   const source=pose.kind==='bird'?skyBird:skyPlane;
   Object.assign(source,pose);audio.update(state);
   audio.hit(source.id,.78,{duration,rateSpread:.018});
  });
  if(state.flight)Object.assign(state.flight.kind==='bird'?skyBird:skyPlane,state.flight);
  else {skyBird.presence=0;skyPlane.presence=0;}
 }
 if(((moved||state.passer||state.flight||state.traffic||Math.abs(nextSnow-state.snowCover)>.005)&&now-lastSound>.064)||(wasMoving&&!moved)||(previousTraffic&&!state.traffic)){
  lastSound=now;audio.update(state);
 }
 wasMoving=moved;
 if(!audio.running)return;
 activities(dt,state,(item,strength,options)=>{
  if(item.kind==='thunder')state.lightning=now;
  item.activity={at:now,duration:options.duration};
  audio.hit(item.id,strength,options);
 });
},()=>audio.update(state));
