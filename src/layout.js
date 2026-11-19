export const roomNames={bed:'卧室',living:'客厅',kitchen:'厨房',yard:'庭院'};
export const catalog=Object.fromEntries([
 ['tv','电视','table'],['pan','炒锅','table'],['chime','风铃','hang'],['radio','收音机','table'],
 ['fan','风扇','floor'],['clock','挂钟','hang'],['bucket','铁桶','floor'],['plant','盆栽','floor'],
 ['rain','庭院雨声','floor'],['air','环境底声','floor'],
].map(([id,name,surface])=>[id,{name,surface,sound:id!=='plant'}]));
export const layout={
 name:'雨庭小屋',
 rooms:[
 ['living',-2.5,-2.3,5,4.6,0xa87556],['kitchen',2.25,-2.3,4.5,4.6,0x96786c],
 ['bed',1.85,2.03,5.3,4.06,0x8c8d74],['yard',-3.08,2.05,4.09,4.10,0x455969],
 ].map(([id,x,z,w,d,color])=>({id,x,z,w,d,color})),
 walls:[
 ['living-back','客厅后墙',-2.5,-4.6,5,'x',2.65,0x90808b],
 ['kitchen-back','厨房后墙',2.25,-4.6,4.5,'x',2.65,0x9b7266],
 ['divider','客厅与厨房隔墙',0,-3.34,2.52,'z',1.9,0x817382],
 ['living-out','客厅庭院侧墙',-4.23,0,1.54,'x',1.8,0x777b8e],
 ['bed-inner','卧室内墙',1.85,0,5.3,'x',1.93,0x929374],
 ['bed-out','卧室外窗墙',4.5,2.03,4.06,'z',1.97,0x838f8a],
 ['bed-front','卧室矮墙',1.85,4.06,5.3,'x',.34,0x637489],
 ['living-side','客厅外墙',-5,-2.3,4.6,'z',1.64,0x77839a],
 ['kitchen-side','厨房外墙',4.5,-2.3,4.6,'z',.59,0x776779],
 ].map(([id,name,x,z,length,axis,h,color])=>({id,name,x,z,length,axis,h,color})),
 starting:[
 ['tv','living',-2.65,.61,-3.89,.72],['pan','kitchen',1.38,1,-4.02,.82],
 ['chime','yard',-2.08,2.04,.59,.83],['rain','yard',-2.04,0,1.9,.78],['air','yard',-3,0,2.7,.24],
 ].map(([kind,room,x,y,z,volume])=>({id:kind,kind,room,x,y,z,volume,angle:0,muted:false})),
 tables:[
 ['living',-2.85,-2.65,1.4,.66,.46],['living',-2.6,-3.95,2.4,.61,.61],
 ['kitchen',2.73,-1.36,1.48,1.06,.75],['kitchen',1.91,-4.03,3.48,.82,1],
 ['yard',-3.77,2.7,1.27,.82,.71],['bed',3.66,3.64,.65,.65,.51],
 ].map(([room,x,z,w,d,y])=>({room,x,z,w,d,y})),
 hooks:[
 ['yard',-2.08,2.04,.59],['yard',-1.35,2.04,.59],['bed',4.35,1.93,1.64,Math.PI/2],
 ['living',-4.15,2.22,-4.49],['kitchen',3.04,2.28,-4.49],
 ].map(([room,x,y,z,angle=0])=>({room,x,y,z,angle})),
 drip:{x:-1.18,z:1.16,room:'yard'},
};
export const connections=[
 ['bed','yard','bed-out',.20,510],['bed','living','bed-inner',.48,1590],
 ['living','kitchen','divider',.57,1900],['living','yard','living-out',.40,1040],
 ['bed','kitchen','bed-inner',.39,1270],['kitchen','yard','kitchen-side',.32,920],
];
