import {pondRooms,pondWalls,pondTargets,pondPassages,pondRest} from './pond-plan.js';
import {apartment,apartmentPassages,apartmentConnections,apartmentWalkTargets,apartmentRest} from './apartment-layout.js';
import {garden,gardenWalkTargets,gardenPassages,gardenRest} from './garden-layout.js';
const requestedScene=new URLSearchParams(globalThis.location?.search).get('scene')??globalThis.document?.documentElement?.dataset.defaultScene;
export const isPondHouse=requestedScene==='pond-house';
export const isApartment=requestedScene==='apartment';
export const isGarden=requestedScene==='garden';
export const sceneId=isGarden?'garden':isApartment?'apartment':isPondHouse?'pond-house':'cottage';
export const isCottage=!isApartment&&!isGarden&&!isPondHouse;
export const outdoorRoom=room=>room==='yard'||(isApartment&&room==='balcony')||(isGarden&&['gallery','pavilion','bamboo'].includes(room));
export const roomNames=isGarden?{yard:'园径',gallery:'临水廊',pavilion:'听雨亭',living:'水厅',bamboo:'竹庭'}:{bed:'卧室',living:'客厅',kitchen:'厨房',yard:isApartment?'楼下':'庭院',...(isApartment?{hall:'长走廊',balcony:'阳台'}:isPondHouse?{study:'临水书房',listening:'听水间'}:{})};
export const catalog=Object.fromEntries([
 ['tv','电视','table'],['pan','炒锅','table'],['chime','风铃','hang'],['radio','收音机','table'],
 ['fan','风扇','floor'],['clock','挂钟','hang'],['bucket','铁桶','floor'],['plant','盆栽','floorOrTable'],
 ['passer','路过脚步','floor'],['carPass','经过的汽车','floor'],['bikePass','经过的自行车','floor'],['scooterPass','经过的电动车','floor'],['vanPass','经过的面包车','floor'],['plane','远处飞机','floor'],['rain',isApartment?'户外雨声':'庭院雨声','floor'],['air','环境底声','floor'],['thunder','远雷','floor'],['windowRain','雨打玻璃','floor'],
 ['person','散步的人','outdoor'],['dog','小狗','outdoor'],['bird','小鸟','outdoor'],['cat','小猫','outdoor'],
 ['turntable','唱片机','table'],['kettle','烧水壶','table'],['fountain','小水景','floorOrTable'],
 ['fridge','冰箱','floor'],['doorbell','门铃','hang'],['keyboard','键盘','table'],
 ['teaTray','陶壶茶盘','table'],['books','叠放的书','table'],['tilePot','陶盆蕨','floorOrTable'],
 ['rainJar','蓄雨陶缸','outdoor'],['stoneLantern','石灯笼','outdoor'],['flowerVase','插花瓶','table'],
 ['speaker','音响','floorOrTable'],['bench','户外长椅','outdoor'],['bicycle','自行车','outdoor'],['lamp','台灯','table'],
].map(([id,name,surface])=>[id,{name,surface,sound:!['plant','bench','bicycle','lamp','teaTray','books','tilePot','rainJar','stoneLantern','flowerVase'].includes(id)}]));
const powerDefaults={tv:true,pan:false,turntable:false,kettle:false,fountain:false,fridge:true};
export const hasPower=kind=>Object.hasOwn(powerDefaults,kind);
export const isPowered=item=>!hasPower(item.kind)||(item.powered??powerDefaults[item.kind]);
export const exteriorGlassWalls=isGarden||isPondHouse?{}:isApartment?
 {'bed-out':'bed','living-back':'living','kitchen-back':'kitchen','kitchen-side':'kitchen','balcony-door':'hall'}:{
 'living-back':'living','living-side':'living','living-out':'living',
 'kitchen-back':'kitchen','kitchen-side':'kitchen','bed-front':'bed','bed-out':'bed',
};
export const itemCategories=[
 {id:'appliances',name:'家电',items:['tv','speaker','radio','pan','fan','lamp']},
 {id:'daily',name:'日常声',items:['turntable','kettle','fountain','fridge','doorbell','keyboard']},
 {id:'hanging',name:'悬挂',items:['chime','clock']},
 {id:'courtyard',name:'庭院',items:['bucket','plant','bench','bicycle']},
 {id:'scenery',name:'应景物件',items:isPondHouse?['teaTray','stoneLantern','rainJar','flowerVase','tilePot','books','fountain']:isApartment?['books','flowerVase','tilePot','teaTray','lamp','chime','turntable']:['rainJar','tilePot','flowerVase','teaTray','books','stoneLantern','bucket','chime']},
 {id:'living',name:'人物动物',items:['person','dog','cat','bird']},
];
export const bedroomBed={x:2.50,z:2.18,w:1.58,d:2.38,angle:-Math.PI/2};
const cottage={
 name:'雨庭小屋',spawn:'bed',
 outdoorGround:{id:'surroundings',name:'屋外空地',room:'yard',x:0,z:0,w:54,d:54,y:-.474},
 outdoorAreas:[
  {id:'path',name:'门前小径',room:'yard',x:-2.47,z:5.42,w:4.64,d:2.65,y:-.39},
  {id:'garden',name:'窗外花园',room:'yard',x:5.57,z:2.16,w:2.09,d:5.36,y:-.36},
  {id:'grove',name:'树篱休息区',room:'yard',x:-6.05,z:2.15,w:2.06,d:4.45,y:-.40},
  {id:'verge',name:'街角草坪',room:'yard',x:2.33,z:5.46,w:3.26,d:1.87,y:-.439},
  {id:'sideyard',name:'林边空地',room:'yard',x:7.77,z:3.75,w:1.96,d:2.30,y:-.433},
 ],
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
 ['chime','yard',-2.08,2.04,.59,.42],['rain','yard',-2.04,0,1.9,.78],['air','yard',-3,0,2.7,.24],
 ['thunder','yard',-3.6,1.3,4.2,.92],
 ['windowRain','bed',4.42,1.19,1.85,.44],
 ['bench','yard',-3.56,-.40,5.69,.72],
 ].map(([kind,room,x,y,z,volume])=>({id:kind,kind,room,x,y,z,volume,angle:kind==='bench'?.42:0,muted:false,placeName:kind==='bench'?'门前小径':null})),
 tables:[
 ['living',-2.85,-2.65,1.4,.66,.46],['living',-2.6,-3.95,2.4,.61,.61],
 ['kitchen',2.73,-1.36,1.48,1.06,.75],['kitchen',1.91,-4.03,3.48,.82,1],
 ['yard',-3.77,2.7,1.27,.82,.71],['bed',3.66,3.64,.65,.65,.51],
 ['yard',-1.47,5.48,.65,.62,.10,-.39,'门前小径'],
 ['yard',5.58,3.77,.76,.65,.18,-.36,'窗外花园'],
 ].map(([room,x,z,w,d,y,ground=0,placeName])=>({room,x,z,w,d,y,ground,placeName})),
 // Tops of existing furniture, kept separate from the tables drawn by the scene.
 displaySurfaces:[
  {room:'bed',x:3.365,z:.49,w:1.12,d:.56,y:.653,placeName:'卧室斗柜'},
  {room:'living',x:-.76,z:-4.42,w:.78,d:.38,y:2.15,placeName:'客厅置物架'},
  {room:'yard',x:-5.72,z:3.04,w:.35,d:.35,y:-.072,placeName:'树篱边树墩'},
 ],
 hooks:[
 ['yard',-2.08,2.04,.59],['yard',-1.35,2.04,.59],['bed',4.35,1.93,1.64,Math.PI/2],
 ['living',-4.15,2.22,-4.49],['kitchen',3.04,2.28,-4.49],
 ].map(([room,x,y,z,angle=0,placeName])=>({room,x,y,z,angle,placeName})),
 drip:{x:-1.18,z:1.16,room:'yard'},
};
export const layout=isGarden?garden:isApartment?apartment:isPondHouse?{
 ...cottage,name:'池畔小屋',spawn:'living',
 rooms:pondRooms,walls:pondWalls,tables:[],hooks:[],displaySurfaces:[{room:'living',x:.99,z:-2.83,w:1.15,d:.63,y:.391},{room:'study',x:5.54,z:-3.81,w:1.27,d:.58,y:.743}],
 drip:{x:3.34,z:.38,room:'yard'},
 outdoorAreas:[
  {id:'pond-path',name:'池边石径',room:'yard',x:3.48,z:1.75,w:1.0,d:2.61,y:-.36,surface:'stone'},
  {id:'south-path',name:'南侧回游石径',room:'yard',x:2.05,z:3.98,w:7.65,d:1.03,y:-.36,surface:'stone'},
  {id:'east-path',name:'东翼台阶',room:'yard',x:5.34,z:2.97,w:1.3,d:1.51,y:-.36,surface:'stone'},
  {id:'entry-path',name:'入户小径',room:'yard',x:-3.16,z:3.94,w:1.28,d:3.26,y:-.36,surface:'stone'},
 ],
 starting:[
  {id:'rain',kind:'rain',room:'yard',x:0,y:0,z:3,angle:0,muted:false,volume:.48},
  {id:'pond-trickle',kind:'fountain',name:'石槽落水',room:'yard',x:2.88,y:-.12,z:1.65,angle:Math.PI/2,powered:true,muted:false,volume:.39},
 ],
}:cottage;
export const connections=isGarden?[['yard','living','hall-back',.48,1640]]:isApartment?apartmentConnections:isPondHouse?[['yard','living','茶室门右',.43,1450],['living','bed','卧室隔断',.30,820],['yard','kitchen','玄关矮墙',.25,1100],['yard','listening','听水间低窗',.76,4200],['study','listening','书房隔墙',.44,1800]]:[
 ['bed','yard','bed-out',.20,510],['bed','living','bed-inner',.48,1590],
 ['living','kitchen','divider',.57,1900],['living','yard','living-out',.40,1040],
 ['bed','kitchen','bed-inner',.39,1270],['kitchen','yard','kitchen-side',.32,920],
];

// Real gaps in the existing geometry. The bedroom window carries sound but people use the door.
export const passages=isGarden?gardenPassages:isApartment?apartmentPassages:isPondHouse?pondPassages:[
 {rooms:['yard','living'],x:-2.66,z:0,axis:'z',width:3.08},
 {rooms:['living','kitchen'],x:0,z:-1.08,axis:'x',width:1.84},
 {rooms:['kitchen','bed'],x:.81,z:0,axis:'z',width:.84},
];
export const walkTargets=isGarden?gardenWalkTargets:isApartment?apartmentWalkTargets:isPondHouse?pondTargets:{
 bed:{x:.65,z:2.55},living:{x:-1.21,z:-.76},kitchen:{x:1.27,z:-1.05},yard:{x:-2.12,z:2.63},
};

export const streetPoint={id:'street',name:'街边',room:'yard',x:-.88,z:7.1,y:layout.outdoorGround.y};
export const restingSpots=isGarden?gardenRest:isApartment?apartmentRest:isPondHouse?pondRest:{
 chair:{label:'坐门口椅子',result:'坐着',approach:{x:-2.60,z:4.90,room:'yard'},x:-3.02,z:4.91,y:.015,angle:Math.PI*.15,posture:'sit'},
 sofa:{label:'坐沙发',result:'坐着',approach:{x:-1.23,z:-1.38,room:'living'},x:-2.07,z:-1.54,y:.10,angle:Math.PI,posture:'sit'},
 bed:{label:'躺床上',result:'躺着',approach:{x:.91,z:bedroomBed.z,room:'bed'},
  x:bedroomBed.x+Math.sin(bedroomBed.angle)*.30,z:bedroomBed.z+Math.cos(bedroomBed.angle)*.30,
  y:.83,angle:bedroomBed.angle,posture:'lie'},
};
