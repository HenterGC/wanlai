import {animate,syncItem} from './scene.js';
import {layout} from './layout.js';
const items=new Map(layout.starting.map(item=>[item.id,item]));
items.forEach(syncItem);
animate(()=>({items,listener:{room:'bed',x:.85,z:2.5},time:'night',rain:true}),()=>{},()=>{});
