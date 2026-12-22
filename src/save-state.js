import {catalog,isApartment,isGarden,itemCategories,layout,roomNames} from './layout.js';
import {weatherProfiles} from './weather.js';
import {speeds} from './time.js';

const key=isGarden?'wanlai:suzhou-garden:scene:v2':isApartment?'wanlai:hall-apartment:scene:v1':'wanlai:rain-cottage:scene:v1';
const initialItems=new Map(layout.starting.map(item=>[item.id,item]));
const addable=new Set(itemCategories.flatMap(category=>category.items));
const roomIds=Object.keys(roomNames);
const wallIds=new Set(layout.walls.map(wall=>wall.id));
const materialNames=new Set(['brick','wood','glass']);
const essential=['rain','air','thunder','windowRain'].filter(id=>initialItems.has(id));
const numberIn=(value,min,max)=>typeof value==='number'&&value>=min&&value<=max;
const shortText=value=>typeof value==='string'&&value.length<=40?value:null;

function itemState(item){
 const {id,kind,room,x,y,z,angle,volume,muted,powered,area,placeName}=item;
 return {id,kind,room,x,y,z,angle,volume,muted,powered:typeof powered==='boolean'?powered:undefined,area:area??null,placeName:placeName??null};
}

export function encodeScene(state){
 const {weather,minute,timeRunning,timeSpeed,opened,lights,lightOverrides,wallMaterials,items}=state;
 return JSON.stringify({schema:1,weather,minute,timeRunning,timeSpeed,opened,lights,
  lightOverrides:[...lightOverrides],wallMaterials:[...wallMaterials],
  items:[...items.values()].filter(item=>!item.ambient&&!item.glassWall).map(itemState)});
}

export function decodeScene(text){
 if(!text)return null;
 const save=JSON.parse(text);
 if(save?.schema!==1||!Array.isArray(save.items))throw new Error('无法读取这份本地布置。');
 const items=new Map();
 for(const item of save.items){
  if(!item||typeof item.id!=='string'||typeof item.kind!=='string'||!Object.hasOwn(catalog,item.kind))continue;
  const initial=initialItems.get(item.id);
  if(initial?initial.kind!==item.kind:!/^item-[1-9]\d{0,8}$/.test(item.id)||!addable.has(item.kind))continue;
  if(!roomIds.includes(item.room)||!numberIn(item.x,-28,28)||!numberIn(item.z,-28,28)||
     !numberIn(item.y,-2,7)||!Number.isFinite(item.angle))continue;
  const restored=itemState(item);
  restored.volume=numberIn(item.volume,0,1)?item.volume:initial?.volume??.78;
  restored.muted=item.muted===true;
  restored.angle=item.angle%(2*Math.PI);
  restored.placeName=shortText(item.placeName);
  restored.area=shortText(item.area);
  items.set(restored.id,restored);
 }
 for(const id of essential)if(!items.has(id))items.set(id,{...initialItems.get(id)});
 const map=(entries,valid)=>new Map(Array.isArray(entries)?entries.filter(entry=>
  Array.isArray(entry)&&entry.length===2&&valid(...entry)):[]);
 return {
  items,
  weather:Object.hasOwn(weatherProfiles,save.weather)?save.weather:'rain',
  minute:numberIn(save.minute,0,1440)?save.minute:22*60+30,
  timeRunning:save.timeRunning===true,
  timeSpeed:speeds.includes(save.timeSpeed)?save.timeSpeed:120,
  opened:save.opened===true,
  lights:Object.fromEntries(roomIds.map(id=>[id,save.lights?.[id]!==false])),
  wallMaterials:map(save.wallMaterials,(id,name)=>wallIds.has(id)&&materialNames.has(name)),
  lightOverrides:map(save.lightOverrides,(id,on)=>shortText(id)!==null&&typeof on==='boolean'),
 };
}

export function loadScene(){
 return decodeScene(window.localStorage.getItem(key));
}

export function storeScene(state){
 window.localStorage.setItem(key,encodeScene(state));
}
