export const pondRooms=[
 {id:'bed',x:-2.65,z:-2.70,w:3.10,d:3.20,color:0x9b8e74},
 {id:'living',x:1.45,z:-2.70,w:5.10,d:3.20,color:0xa87556},
 {id:'kitchen',x:-2.65,z:.60,w:3.10,d:3.40,color:0x96786c},
 {id:'yard',x:1.45,z:-.31,w:5.10,d:1.58,color:0x886d55},
];
export const pondPassages=[
 {rooms:['kitchen','bed'],x:-3.18,z:-1.1,axis:'z',width:1.32},
 {rooms:['bed','living'],x:-1.1,z:-2.52,axis:'x',width:1.35},
 {rooms:['living','yard'],x:1.12,z:-1.1,axis:'z',width:2.20},
 {rooms:['kitchen','yard'],x:-1.1,z:.02,axis:'x',width:1.35},
 {rooms:['kitchen','yard'],x:-3.18,z:2.30,axis:'z',width:1.3},
 {rooms:['yard','yard'],x:2.92,z:.48,axis:'z',width:1.35},
];
const wall=(id,x,z,length,axis,h=2.15)=>({id,name:id,x,z,length,axis,h,color:0xa59a8c});
export const pondWalls=[
 wall('后墙',-.1,-4.3,8.2,'x'),wall('西墙',-4.2,-1,6.6,'z'),
 wall('东侧矮墙',4,-2.7,3.2,'z',.52),
 wall('卧室临水窗',-1.86,-1.1,1.5,'x',1.22),
 wall('卧室隔断',-1.1,-3.86,.88,'z'),
 wall('茶室门左',-.55,-1.1,1.1,'x',1.76),wall('茶室门右',3.12,-1.1,1.76,'x',1.76),
 wall('玄关矮墙',-2.05,2.3,1.9,'x',.65),
];
export const pondTargets={bed:{x:-2.0,z:-2.48},living:{x:1.14,z:-1.72},kitchen:{x:-3.15,z:1.57},yard:{x:1.4,z:.15}};
export const pondRest={
 chair:{label:'坐木廊听水',result:'坐在木廊听水',approach:{x:2.02,z:.17,room:'yard'},x:2.10,z:-.49,y:.32,angle:0,posture:'sit'},
};
