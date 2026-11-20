const room=(id,x,z,w,d,color,surface)=>({id,x,z,w,d,color,surface});
const wall=(id,name,x,z,length,axis,h,color,door)=>({id,name,x,z,length,axis,h,color,door});
const courtY=-1.15;
const stairs={left:-10.72,right:-8.0,z:2.04,width:1.75,bottom:courtY};
const balcony={id:'balcony',x:9.70,z:2.13,w:5.00,d:4.22,color:0x926353,surface:'tile'};
const balconyDoor={rooms:['hall','balcony'],x:7.20,z:2.16,axis:'x',width:1.57};
export const apartment={
 name:'长廊公寓',
 street:{length:53.2,passerDistance:50,trafficDistance:50},
 outdoorGround:{id:'surroundings',name:'屋外空地',room:'yard',x:0,z:0,w:54,d:54,y:courtY},
 outdoorAreas:[
  {id:'court',name:'楼前广场',room:'yard',x:-.85,z:5.42,w:14.1,d:2.58,y:courtY+.035,surface:'stone'},
  {id:'sidepark',name:'林边小园',room:'yard',x:8.98,z:5.55,w:4.55,d:2.04,y:courtY+.026,surface:'grass'},
  {id:'entry',name:'楼梯入口',room:'yard',x:-10.78,z:4.51,w:4.45,d:3.95,y:courtY+.028,surface:'stone'},
 ],
 rooms:[
  room('bed',-5.60,-2.31,4.8,5.42,0xa97d60,'wood'),
  room('living',-.65,-2.31,5.10,5.42,0xad7a57,'wood'),
  room('kitchen',4.55,-2.31,5.30,5.42,0xba9177,'tile'),
  room('hall',-.40,2.22,15.20,3.64,0xac9b7b,'stone'),
  balcony,
 ],
 walls:[
  wall('bed-out','卧室外墙',-5.60,-5.02,4.8,'x',2.45,0xc39b83),
  wall('living-back','客厅后墙',-.65,-5.02,5.10,'x',2.45,0xc39b83),
  wall('kitchen-back','厨房后墙',4.55,-5.02,5.30,'x',2.45,0xc9a68b),
  wall('bed-side','卧室侧墙',-8,-2.31,5.42,'z',1.92,0xb89079),
  wall('bed-divider','卧室与客厅隔墙',-3.20,-2.31,5.42,'z',1.82,0xb7927f),
  wall('kitchen-divider','客厅与厨房隔墙',1.90,-2.31,5.42,'z',1.87,0xb7927f),
  wall('kitchen-side','厨房外墙',7.20,-2.31,5.42,'z',1.95,0xb7957e),
  wall('bed-hall','卧室廊墙',-5.60,.40,4.8,'x',1.73,0xbb9980,{at:1.24,width:1.10}),
  wall('living-hall','客厅廊墙',-.65,.40,5.10,'x',1.73,0xbb9980,{at:.54,width:1.24}),
  wall('kitchen-hall','厨房廊墙',4.55,.40,5.30,'x',1.73,0xbb9980,{at:-.29,width:1.13}),
  wall('balcony-door','阳台门墙',7.20,2.22,3.64,'z',1.90,0xbb9980,{at:-.06,width:1.57,leaf:true}),
  wall('hall-front','走廊临街矮墙',-.40,4.04,15.20,'x',.52,0xa69077),
 ],
 tables:[
  ['bed',-6.58,-3.44,.66,.50,.54,'床头柜'],['bed',-4.07,-2.88,1.30,.60,.70,'卧室书桌'],
  ['living',1.37,-2.14,1.62,.56,.55,'电视柜'],['living',-.98,-1.65,1.10,.65,.43,'茶几'],
  ['kitchen',4.55,-3.52,4.23,.72,.93,'厨房台面'],['kitchen',5.54,-1.25,1.27,.69,.72,'餐桌'],
  ['hall',-6.68,.74,1.28,.47,.68,'走廊玄关柜'],['hall',5.76,.76,1.18,.43,.66,'走廊边柜'],
  ['balcony',9.77,.27,1.34,.54,.70,'阳台花架'],
  ['yard',10.03,5.95,1.10,.64,courtY+.68,'林边矮桌',courtY+.026],
  ['yard',-4.2,5.97,1.28,.58,courtY+.72,'广场长台',courtY+.035],
 ].map(([room,x,z,w,d,y,placeName,ground=0])=>({room,x,z,w,d,y,ground,placeName})),
 displaySurfaces:[{room:'living',x:-2.03,z:-4.65,w:1.24,d:.51,y:.742,placeName:'窗边长柜'}],
 hooks:[
  ['hall',-7.13,1.58,.53,0],['hall',2.29,1.52,.53,0],['bed',-4,1.75,-3.92,0],
  ['living',-2.42,1.77,-3.93,0],['kitchen',5.7,1.78,-3.89,0],
  ['balcony',7.37,1.91,2.56,Math.PI/2],['balcony',7.37,1.89,1.07,Math.PI/2],
 ].map(([room,x,y,z,angle])=>({room,x,y,z,angle})),
 starting:[
  ['tv','living',1.37,.55,-2.17,.77,-Math.PI/2],
  ['pan','kitchen',5.93,.95,-3.52,.87],
  ['chime','balcony',7.37,1.91,2.56,.41,Math.PI/2],
  ['rain','balcony',9.97,.08,2.08,.77],['windowRain','hall',7.18,1.10,2.16,.41],
  ['air','yard',1.7,courtY,5.4,.25],['thunder','yard',8.6,.3,7.4,.90],
  ['bench','yard',9.80,courtY+.027,4.45,.71],
 ].map(([kind,room,x,y,z,volume,angle=0])=>({id:kind,kind,room,x,y,z,volume,angle,muted:false,
  placeName:kind==='bench'?'林边小园':null,area:kind==='bench'?'sidepark':null})),
 drip:{room:'balcony',x:7.72,z:.59,y:0,top:2.20},
 door:balconyDoor,
 stairs,
 spawn:'hall',
};
export const apartmentPassages=[
 {rooms:['hall','bed'],x:-4.36,z:.40,axis:'z',width:1.10},
 {rooms:['hall','living'],x:-.11,z:.40,axis:'z',width:1.24},
 {rooms:['hall','kitchen'],x:4.26,z:.40,axis:'z',width:1.13},
 {rooms:['yard','hall'],x:stairs.right,z:stairs.z,axis:'x',width:stairs.width},
 balconyDoor,
];
export const apartmentConnections=[
 ['hall','bed','bed-hall',.29,950],['hall','living','living-hall',.35,1320],
 ['hall','kitchen','kitchen-hall',.31,1180],['hall','balcony','balcony-door',.14,700],
 ['yard','hall','hall-front',.18,605],['yard','bed','bed-out',.15,630],['yard','living','living-back',.14,610],
 ['yard','kitchen','kitchen-side',.19,780],['bed','living','bed-divider',.24,830],
 ['living','kitchen','kitchen-divider',.21,880],
];
export const apartmentWalkTargets={
 bed:{x:-4.51,z:-.55},living:{x:.15,z:-.78},kitchen:{x:3.04,z:-1.70},
 hall:{x:-3.94,z:2.37},balcony:{x:9.91,z:2.66},yard:{x:-3.12,z:5.08},
};
export const apartmentBed={x:-7.02,z:-2.34,w:1.50,d:2.36,angle:0};
export const apartmentRest={
 bed:{label:'躺床上',result:'躺着',approach:{x:-5.95,z:-1.40,room:'bed'},x:-7.02,z:-2.15,y:.81,angle:0,posture:'lie'},
 sofa:{label:'坐沙发',result:'坐着',approach:{x:-1.58,z:-.62,room:'living'},x:-2.42,z:-1.47,y:.13,angle:Math.PI/2,posture:'sit'},
};
export const apartmentFurniture=[
 apartmentBed,{x:-2.54,z:-1.65,w:.92,d:2.25},{x:-1.89,z:-3.55,w:.85,d:.77},
 {x:6.67,z:-2.24,w:.75,d:.79},{x:-7.40,z:-3.64,w:.69,d:.41},
 {x:-.08,z:-4.72,w:1.08,d:.46},{x:-2.03,z:-4.65,w:1.24,d:.51},
];
