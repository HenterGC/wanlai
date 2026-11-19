import {animate,canvas,changeWall,pick,previewItem,removeItem,syncItem} from './scene.js';
import {catalog,layout,roomNames} from './layout.js';
import {SoundHouse} from './audio.js';
const $=(selector)=>document.querySelector(selector);
const put=(tag,text)=>{const node=document.createElement(tag);if(text)node.textContent=text;return node;};
const option=(value,name)=>new Option(name,value);
const button=(text,handler)=>{const el=put('button',text);el.type='button';el.addEventListener('click',handler);return el;};
const press=(el,on)=>el.setAttribute('aria-pressed',String(on));
const items=new Map(layout.starting.map(item=>[item.id,{...item}]));
const state={
 items,wallMaterials:new Map(),listener:{room:'bed',x:.66,z:2.58},
 opened:false,time:'night',rain:true,selected:null,placing:null,bucket:null,
};
let nextId=0,wall='bed-out',candidate=null,noticeTimer;
const note=(text='')=>{$('#status').textContent=text;};
const showPlay=(playing,event)=>{
 const el=$('#play');el.textContent=playing?'Ⅱ　暂停试听':audio.ctx?'▶　继续试听':'▶　开始试听';
 press(el,playing);
 if(event==='default-failed')note('默认录音无法加载，已保留合成声音。');
 if(event==='default-loaded')renderEditor();
};
const audio=new SoundHouse(showPlay);
const materials={brick:'砖',wood:'木',glass:'玻璃'};
const names={morning:'清晨',dusk:'黄昏',night:'夜晚'};
const surfaceText={floor:'点击空地摆放',table:'点击任一桌面或台面摆放',hang:'点击屋檐、窗框或墙上的金色挂钩'};
const sounds=['tv','pan','chime','rain','air'];
const roomSelect=$('#room'),wallSelect=$('#wall');
for(const [id,name] of Object.entries(roomNames))roomSelect.add(option(id,name));
for(const item of layout.walls)wallSelect.add(option(item.id,item.name));
wallSelect.value=wall;
for(const [id,name] of Object.entries(materials)){
 const el=button(name,()=>{
  state.wallMaterials.set(wall,id);changeWall(wall,id);renderWalls();updateSound();
  note(layout.walls.find(w=>w.id===wall).name+'已换为'+name+'。');
 });
 el.dataset.material=id;$('#materials').append(el);
}
function renderWalls(){
 wallSelect.value=wall;
 for(const el of $('#materials').children)press(el,state.wallMaterials.get(wall)===el.dataset.material);
}
wallSelect.onchange=()=>{wall=wallSelect.value;renderWalls();};
renderWalls();
function updateSound(){
 state.bucket=Array.from(items.values()).find(item=>item.kind==='bucket'&&item.room==='yard'&&Math.hypot(item.x-layout.drip.x,item.z-layout.drip.z)<.23);
 audio.update(state);
}
function setListener(room,x,z){
 const center=layout.rooms.find(entry=>entry.id===room);
 state.listener={room,x:x??center.x,z:z??center.z};
 renderListener();updateSound();
}
function renderListener(){
 const name=roomNames[state.listener.room];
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
 const caption=state.time==='night'?(state.rain?'雨夜':'晴夜'):(names[state.time]+' · '+(state.rain?'雨天':'晴天'));
 $('#weather').textContent=caption;$('.stage').dataset.time=state.time;
 for(const el of document.querySelectorAll('[data-time]:is(button)'))press(el,el.dataset.time===state.time);
 for(const el of document.querySelectorAll('[data-weather]'))press(el,(el.dataset.weather==='rain')===state.rain);
 updateSound();
}
for(const el of document.querySelectorAll('button[data-time]'))el.onclick=()=>{state.time=el.dataset.time;updateWeather();};
for(const el of document.querySelectorAll('[data-weather]'))el.onclick=()=>{state.rain=el.dataset.weather==='rain';updateWeather();};
const edit=$('#edit');
function selectItem(id){
 state.selected=id;edit.open=true;renderSources();renderEditor();note();
}
function itemName(item){
 const siblings=Array.from(items.values()).filter(o=>o.kind===item.kind);
 return catalog[item.kind].name+(siblings.length>1?' '+(siblings.indexOf(item)+1):'');
}
function toggleMute(item){
 item.muted=!item.muted;updateSound();renderSources();renderEditor();
}
function renderSources(){
 const root=$('#sources');root.replaceChildren();
 const sorted=Array.from(items.values()).sort((a,b)=>(sounds.indexOf(a.kind)+sounds.length)%sounds.length-(sounds.indexOf(b.kind)+sounds.length)%sounds.length);
 for(const item of sorted){
  const row=put('div');row.className='source';
  const pickButton=button(itemName(item),()=>selectItem(item.id));
  pickButton.dataset.itemId=item.id;
  press(pickButton,state.selected===item.id);
  const track=audio.tracks.get(item.id);
  const info=roomNames[item.room]+(track?.filename?' · 本地/项目录音':'');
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
 const virtual=['air','rain'].includes(item.kind);
 if(catalog[item.kind].sound){
  const track=audio.tracks.get(item.id);
  const caption=put('label','音量');const input=put('input');
  Object.assign(input,{type:'range',min:'0',max:'1',step:'.01',value:item.volume});
  input.oninput=()=>{item.volume=Number(input.value);updateSound();};
  caption.append(input);root.append(caption);
  const file=put('input');file.type='file';file.accept='audio/*,.wav,.mp3,.m4a,.ogg';
  const label=put('label','替换录音');
  label.append(file);root.append(label);
  const asset=put('p',track?.filename||'原创合成试听音');asset.title=asset.textContent;asset.style.overflowWrap='anywhere';root.append(asset);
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
   const eventSound=['bucket','chime'].includes(item.kind);
   const from=timeField('起点（秒）',track.start),to=timeField('终点（秒）',track.end);
   root.append(range,button(eventSound?'应用敲击片段':'应用循环片段',()=>{
    try{
     if(!from.value||!to.value)throw Error('请填写音频的起点和终点。');
     audio.segment(item.id,Number(from.value),Number(to.value));note(eventSound?'下次碰撞会播放这个片段。':'循环片段已更新。');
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
  if(showLabel)$('#placement-text').textContent=catalog[placing.kind].name+' · '+roomNames[candidate.room]+'，点击放好';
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
 selectItem(entry.id);
 const message=itemName(entry)+(state.bucket?.id===entry.id?'放在滴水点。等待下一滴雨。':'已放好。');
 note(message);
 if(matchMedia('(max-width: 820px)').matches){
  const notice=$('#scene-notice');
  clearTimeout(noticeTimer);
  notice.textContent=message;notice.hidden=false;
  noticeTimer=setTimeout(()=>{notice.hidden=true;},2400);
 }
}
for(const kind of ['radio','fan','clock','chime','bucket','plant']){
 const el=button(catalog[kind].name,()=>startPlacement(kind));
 el.title=surfaceText[catalog[kind].surface];$('#items').append(el);
}
canvas.addEventListener('listen-room',event=>{
 if(!state.placing)setListener(event.detail);
});
canvas.addEventListener('place-drip',()=>{
 if(state.placing?.kind==='bucket')place(null,{...layout.drip,y:0,angle:items.get(state.placing.id)?.angle??0});
});
canvas.addEventListener('pointermove',event=>{if(state.placing)updatePreview(event);});
canvas.addEventListener('pointerdown',event=>{if(state.placing)updatePreview(event);});
canvas.addEventListener('pointerleave',()=>{if(state.placing)previewItem('',null);});
canvas.addEventListener('click',event=>{
 if(state.placing){place(event);return;}
 const hit=pick(event);
 if(!hit)return;
 if(hit.window){toggleWindow();return;}
 if(hit.item){selectItem(hit.item);return;}
 if(hit.wall){
  wall=hit.wall;$('#walls').open=true;renderWalls();
  note('已选中'+layout.walls.find(w=>w.id===wall).name+'。');return;
 }
 if(hit.room)setListener(hit.room,hit.x,hit.z);
});
document.addEventListener('keydown',event=>{if(event.key==='Escape')stopPlacement();});
$('#collapse').onclick=()=>{
 const root=$('#controls');root.hidden=!root.hidden;
 const control=$('#collapse');control.textContent=root.hidden?'展开面板':'收起面板';
 control.setAttribute('aria-expanded',String(!root.hidden));
};
for(const item of items.values())syncItem(item);
renderSources();updateWeather();renderEditor();
animate(()=>state,id=>audio.hit(id,.88),strength=>{
 for(const item of items.values())if(item.kind==='chime')audio.hit(item.id,strength);
});
