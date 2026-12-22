const area=(id,name,x,z,w,d,surface='stone')=>({id,name,room:'yard',x,z,w,d,y:0,surface});
function wall(id,name,a,b,h=1.75){
 const dx=b[0]-a[0],dz=b[1]-a[1];
 return {id,name,x:(a[0]+b[0])/2,z:(a[1]+b[1])/2,length:Math.hypot(dx,dz),
  axis:'x',angle:Math.atan2(-dz,dx),h,color:0xd2c8bd};
}

export const gardenOutline=[
 [-9.4,-5.45],[-8.4,-7.08],[-6.70,-7.21],[-6.4,-8.12],[-3.92,-8.02],[-3.18,-7.10],
 [.75,-7.44],[3.04,-8.48],[6.22,-8.08],[6.92,-7.16],[8.52,-6.86],[9.08,-5.02],
 [10.04,-3.85],[9.61,-1.34],[10.55,1.32],[9.91,3.8],[9.86,7.83],[8.65,8.92],
 [6.89,8.92],[6.22,7.95],[3.65,7.70],[2.82,7.10],[.64,7.16],[-.44,7.88],
 [-3.54,7.91],[-4.24,8.30],[-7.40,7.72],[-8.27,6.57],[-9.46,5.40],[-9.08,2.24],[-9.77,-.22],
];
const gateEdge=17;
const perimeter=gardenOutline.flatMap((a,i)=>i===gateEdge?[]:[
 wall('perimeter-'+i,'园墙 '+(i+1),a,gardenOutline[(i+1)%gardenOutline.length],
  i>=16&&i<29?1.04+(i%3)*.17:1.64+(i%4)*.12),
]);
export const gardenGate={x:7.77,z:8.74};
function insidePolygon(x,z,points){
 let inside=false;
 for(let i=0,j=points.length-1;i<points.length;j=i++){
  const [ax,az]=points[i],[bx,bz]=points[j];
  if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)inside=!inside;
 }
 return inside;
}
export const insideGarden=(x,z)=>insidePolygon(x,z,gardenOutline);
const shore=[
 [-7.45,-2.16],[-5.74,-2.11],[-5.67,-1.58],[-3.53,-1.58],[-3.49,-2.11],[-1.81,-2.14],[-1.14,-3.59],[.44,-4.25],[2.52,-4.03],
 [4.13,-3.76],[5.62,-2.94],[6.28,-1.31],[6.0,.15],[6.56,1.91],[6.16,3.22],
 [4.44,4.29],[2.61,4.56],[1.03,4.14],[.24,4.52],[-.16,5.38],[-.78,6.29],
 [-2.37,6.64],[-3.94,6.13],[-4.12,4.95],[-3.87,4.20],[-4.88,3.68],
 [-4.63,3.11],[-4.47,2.44],[-4.66,2.13],[-4.99,1.86],[-5.04,2.60],[-5.19,3.41],[-5.67,3.82],[-6.40,3.88],[-7.16,3.53],[-7.53,2.92],[-7.59,2.09],[-7.72,1.73],[-7.97,1.28],[-7.72,.14],[-7.21,-.49],[-6.31,-.65],
];
export const pond=shore.flatMap(([x,z],i)=>{
 const [nx,nz]=shore[(i+1)%shore.length];
 return [[x*.82+nx*.18,z*.82+nz*.18],[x*.18+nx*.82,z*.18+nz*.82]];
});

export const gardenBridge={...area('bridge','西湾石拱桥',-6.32,2.62,3.12,.92),axis:'x',rise:.73};
export const gardenStepping={...area('stepping','曲汀步石',-2.08,4.97,4.88,.93),axis:'x',rise:.06};
export const gardenCrossings=[gardenBridge,gardenStepping];
export const crossingAt=(x,z)=>gardenCrossings.find(c=>Math.abs(x-c.x)<=c.w/2&&Math.abs(z-c.z)<=c.d/2);
export function crossingHeight(c,x,z){
 const axis=c.axis,half=(axis==='x'?c.w:c.d)/2;
 const progress=Math.max(0,1-Math.abs((axis==='x'?x:z)-c[axis])/half);
 return c.rise*progress*(2-progress);
}

export const garden={
 name:'苏州园林',spawn:'yard',
 outdoorGround:{...area('surroundings','园外',0,0,54,54,'grass'),y:-.28},
 outdoorAreas:[
  area('lane','园外石巷',0,9.60,50,1.2),area('entry','入口小院',8.01,7.04,2.72,3.34),
  area('gate-apron','门前石阶',7.77,8.98,1.52,1.06),
  area('east','临水石径',8.43,1.84,1.58,7.58),
  area('east-turn','廊前转角',8.72,-3.1,2.0,2.45),
  area('north','水厅前岸',-3.20,-3.55,5.60,1.19),
  area('bamboo-back','后园竹径',3.03,-6.69,5.00,1.22),
  area('west-bank','叠水小径',-7.95,-1.64,1.62,3.02),
  area('bridge-east','拱桥东岸',-4.72,2.62,.40,1.07),
  area('bridge-west','拱桥西岸',-8.14,2.62,.60,1.15),
  area('rock-court','花石小院',-6.81,5.52,2.85,2.75),
  area('stepping-west','西汀桥头',-4.80,4.96,.86,.91),
  area('stepping-east','东汀桥头',.47,5.03,.67,.92),
  area('rock-turn','小院曲径',-5.49,3.67,1.36,1.71),
  area('south','柳岸石径',2.89,5.36,4.91,1.23),
  area('south-east','入园转角',6.37,5.61,2.52,1.35),
  ...gardenCrossings,
 ],
 rooms:[
  {id:'gallery',x:3.46,z:-4.89,w:8.00,d:1.14,color:0x8b735b,surface:'wood'},
  {id:'pavilion',x:6.43,z:.34,w:2.23,d:2.16,color:0x9d7b54,surface:'wood'},
  {id:'living',x:-4.66,z:-4.69,w:5.28,d:2.13,color:0xa2896e,surface:'wood'},
  {id:'bamboo',x:3.62,z:-6.56,w:5.99,d:1.49,color:0x4e6350,surface:'stone'},
 ],
 walls:[
  ...perimeter,
  wall('entry-return','进园迎景屏',[5.55,5.66],[6.27,6.45],1.64),
  wall('entry-screen','入口花窗墙',[6.27,6.45],[8.86,6.52],1.82),
  wall('bamboo-screen','竹庭前墙',[1.33,-5.96],[3.34,-5.97],1.34),
  wall('hall-back','水厅后墙',[-7.24,-5.69],[-2.01,-5.69],1.77),
  wall('hall-west','水厅西墙',[-7.24,-5.69],[-7.24,-3.69],1.61),
 ],
 tables:[
  {room:'pavilion',x:6.40,z:.20,w:.55,d:.57,y:.59,ground:0,placeName:'听雨亭圆桌'},
  {room:'living',x:-4.48,z:-5.03,w:1.54,d:.62,y:.59,ground:0,placeName:'水厅案几'},
 ],
 displaySurfaces:[],
 hooks:[{room:'gallery',x:3.54,z:-4.66,y:1.88,angle:0}],
 starting:[
  {id:'rain',kind:'rain',room:'yard',x:.8,y:0,z:.22,volume:.78},
  {id:'air',kind:'air',room:'bamboo',x:4.23,y:0,z:-6.44,volume:.34},
  {id:'thunder',kind:'thunder',room:'yard',x:-8.3,y:1.3,z:6.2,volume:.77},
  {id:'chime',kind:'chime',room:'gallery',x:3.54,y:1.88,z:-4.66,volume:.38},
 ].map(item=>({angle:0,muted:false,...item})),
 drip:{room:'gallery',x:6.30,z:-4.53,top:1.96},
};
export const gardenWalkTargets={
 yard:{x:7.86,z:7.83},gallery:{x:2.42,z:-4.73},pavilion:{x:7.15,z:.02},
 living:{x:-4.45,z:-4.10},bamboo:{x:4.49,z:-6.67},
};
export const gardenPassages=[
 {rooms:['yard','gallery'],x:3.24,z:-4.34,axis:'z',width:1.10},
 {rooms:['yard','pavilion'],x:7.48,z:.12,axis:'x',width:1.32},
 {rooms:['yard','living'],x:-4.62,z:-3.61,axis:'z',width:2.65},
 {rooms:['gallery','bamboo'],x:4.61,z:-5.72,axis:'z',width:1.55},
 {rooms:['yard','bamboo'],x:6.75,z:-6.20,axis:'x',width:1.10},
];
export const gardenRest={
 pavilionSeat:{label:'坐下听雨',result:'坐在听雨亭',approach:{x:7.12,z:.64,room:'pavilion'},x:6.49,y:.23,z:1.00,angle:Math.PI,posture:'sit'},
};
export const gardenObstacles=[
 ...garden.walls.map(({x,z,length,angle})=>({x,z,w:length,d:.17,angle})),
 {x:6.49,z:1.00,w:1.04,d:.33},{x:-6.06,z:6.05,w:1.06,d:.90},
 {x:-8.45,z:-.39,w:.78,d:.80},{x:2.75,z:4.83,w:.47,d:.50},
 {x:6.84,z:7.28,w:.48,d:.36},{x:9.745,z:6.49,w:.15,d:.21},
];
export function inPond(x,z){
 if(crossingAt(x,z)||garden.rooms.some(r=>Math.abs(x-r.x)<=r.w/2&&Math.abs(z-r.z)<=r.d/2))return false;
 return insidePolygon(x,z,pond);
}
