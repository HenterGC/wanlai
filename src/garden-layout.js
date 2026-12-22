const area=(id,name,x,z,w,d,surface='stone')=>({id,name,room:'yard',x,z,w,d,y:0,surface});
const wall=(id,name,x,z,length,axis,h)=>({id,name,x,z,length,axis,h,color:0xd2c8bd});
// Perimeter control points run clockwise from the back-left corner.
export const gardenOutline=[
 [-6.05,-5.54],[1.86,-5.60],[2.87,-6.75],[5.82,-7.14],[5.88,-6.61],
 [6.97,-6.48],[6.27,-3.04],[7.49,1.40],[6.90,5.12],[6.46,6.93],
 [5.95,7.10],[4.72,7.10],[4.55,5.86],[-4.32,5.42],[-4.39,4.86],[-6.03,4.55],
];
const edgeNames=[
 '后园横墙','竹庭斜肩','竹庭后墙','竹庭墙阶','竹庭短墙','竹庭东侧斜墙',
 '东岸花窗墙','东南斜墙','小院外墙','入口短垣',null,'入口回墙',
 '临街长墙','西南墙阶','廊口短墙','西侧园墙',
];
const heights=[1.92,1.81,2.02,1.69,1.72,1.72,1.73,1.58,1.39,1.28,0,1.1,1.08,1.35,1.39,1.94];
function wallBetween(id,name,a,b,h){
 const dx=b[0]-a[0],dz=b[1]-a[1];
 return {...wall(id,name,(a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot(dx,dz),'x',h),angle:Math.atan2(-dz,dx)};
}
const perimeter=gardenOutline.flatMap((a,i)=>edgeNames[i]?
 [wallBetween('perimeter-'+i,edgeNames[i],a,gardenOutline[(i+1)%gardenOutline.length],heights[i])]:[]);
export const gardenGate={x:5.34,z:6.81};
export function insideGarden(x,z){
 let inside=false;
 for(let i=0,j=gardenOutline.length-1;i<gardenOutline.length;j=i++){
  const [ax,az]=gardenOutline[i],[bx,bz]=gardenOutline[j];
  if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)inside=!inside;
 }
 return inside;
}
const shore=[
 [-3.75,-2.93],[-2.65,-3.43],[.55,-3.30],[2.34,-2.75],[3.15,-1.75],
 [4.18,-1.32],[4.61,-.97],[4.45,-.56],[3.23,-.32],[3.04,.80],[2.85,1.98],[1.52,3.22],
 [-.55,3.73],[-1.84,3.58],[-2.64,3.32],[-3.54,2.91],[-3.92,2.15],[-4.20,.76],[-4.10,-.26],
];
export const pond=shore.flatMap(([x,z],i)=>{
 const [nx,nz]=shore[(i+1)%shore.length];
 return [[x*.82+nx*.18,z*.82+nz*.18],[x*.18+nx*.82,z*.18+nz*.82]];
});
export const gardenBridge=area('bridge','东湾石桥',3.60,-.84,.85,2.46);
export const onGardenBridge=(x,z)=>Math.abs(x-gardenBridge.x)<=gardenBridge.w/2&&Math.abs(z-gardenBridge.z)<=gardenBridge.d/2;
export function gardenBridgeHeight(z){
 const progress=Math.max(0,1-Math.abs(z-gardenBridge.z)/(gardenBridge.d/2));
 return .28*progress*(2-progress);
}
export const garden={
 name:'苏州园林',spawn:'yard',
 outdoorGround:{...area('surroundings','园外',0,0,54,54,'grass'),y:-.28},
 outdoorAreas:[
  area('lane','园外石巷',.20,7.68,15.8,1.01),
  area('entry','入口小院',5.71,5.50,1.85,2.72),
  area('gate-apron','门前石阶',5.36,7.10,1.08,1.11),
  area('bamboo-back','竹庭石径',5.29,-5.72,1.67,1.45),
  area('east-grove','东岸外弯',5.53,.49,.76,4.60),
  area('south','南岸石径',-.37,4.11,7.83,.83),
  area('east','叠石小径',4.55,.57,1.90,5.22),
  gardenBridge,
  area('bridge-north','桥北石径',4.10,-2.06,1.90,.62),
  area('bridge-south','桥南石径',4.11,.43,1.89,.73),
  area('north','后廊',-.12,-3.49,8.22,.91),
  area('southwest','廊口',-4.51,4.05,1.24,1.29),
  area('entry-turn','入园转角',3.10,3.46,.90,1.07),
  area('east-turn','东岸转角',3.97,3.03,2.06,.84),
  area('northeast','竹庭门前',4.65,-2.67,1.72,1.58),
 ],
 rooms:[
  {id:'gallery',x:-4.87,z:-.34,w:1.42,d:8.23,color:0x8b735b,surface:'wood'},
  {id:'pavilion',x:-3.35,z:-.65,w:1.63,d:2.26,color:0x9d7b54,surface:'wood'},
  {id:'living',x:-.14,z:-4.60,w:4.33,d:2.09,color:0xa2896e,surface:'wood'},
  {id:'bamboo',x:4.37,z:-4.32,w:2.85,d:2.65,color:0x4e6350,surface:'stone'},
 ],
 walls:[
  ...perimeter,
  wallBetween('entry-return','小院迎景折墙',[3.10,3.41],[3.66,4.17],1.68),
  wallBetween('entry-screen','小院斜屏墙',[3.66,4.17],[5.02,4.34],1.84),
  wallBetween('entry-inner','小院短屏墙',[5.02,4.34],[5.65,4.86],1.53),
  wallBetween('bamboo-front','竹庭南墙',[3.06,-3.05],[4.05,-3.04],1.65),
  wallBetween('bamboo-east-return','竹庭门侧白墙',[5.48,-3.04],[6.27,-3.04],1.61),
  wall('bamboo-west','竹庭西墙',2.945,-4.89,1.52,'z',1.55),
  wall('hall-back','水厅后墙',-.14,-5.53,4.33,'x',1.85),
  wall('hall-west','水厅西墙',-2.30,-4.64,1.78,'z',1.63),
 ],
 tables:[
  {room:'pavilion',x:-3.02,z:-.89,w:.50,d:.50,y:.59,ground:0,placeName:'水亭茶桌'},
  {room:'living',x:-.49,z:-4.99,w:1.45,d:.56,y:.58,ground:0,placeName:'水厅案几'},
 ],
 displaySurfaces:[],
 hooks:[{room:'gallery',x:-4.43,z:1.1,y:1.87,angle:0}],
 starting:[
  {id:'rain',kind:'rain',room:'yard',x:.8,y:0,z:.22,volume:.78},
  {id:'air',kind:'air',room:'bamboo',x:4.25,y:0,z:-4.65,volume:.34},
  {id:'thunder',kind:'thunder',room:'yard',x:-5,y:1.3,z:6.2,volume:.77},
  {id:'chime',kind:'chime',room:'gallery',x:-4.43,y:1.87,z:1.1,volume:.38},
 ].map(item=>({angle:0,muted:false,...item})),
 drip:{room:'gallery',x:-4.44,z:2.81,top:1.98},
};
export const gardenWalkTargets={
 yard:{x:5.68,z:6.09},gallery:{x:-4.86,z:1.51},pavilion:{x:-3.87,z:-.52},
 living:{x:.73,z:-4.25},bamboo:{x:4.85,z:-4.15},
};
export const gardenPassages=[
 {rooms:['yard','gallery'],x:-4.83,z:3.76,axis:'z',width:1.25},
 {rooms:['gallery','pavilion'],x:-4.16,z:-.60,axis:'x',width:1.65},
 {rooms:['yard','pavilion'],x:-3.36,z:-1.77,axis:'z',width:1.2},
 {rooms:['yard','living'],x:.70,z:-3.55,axis:'z',width:2.08},
 {rooms:['yard','bamboo'],x:4.75,z:-2.99,axis:'z',width:1.55},
];
export const gardenRest={
 pavilionSeat:{label:'坐下听雨',result:'坐在水亭',approach:{x:-3.85,z:-.15,room:'pavilion'},x:-3.22,y:.23,z:.21,angle:Math.PI,posture:'sit'},
};
export const gardenObstacles=[
 ...garden.walls.map(({x,z,length,axis,angle})=>({x,z,w:axis==='x'?length:.17,d:axis==='z'?length:.17,angle})),
 {x:-3.22,z:.20,w:1.01,d:.31}, {x:3.35,z:1.35,w:.66,d:.67},
 {x:3.64,z:-4.98,w:1.05,d:.68},
];
export function inPond(x,z){
 // The roofed gallery and waterside platform project out above the shoreline.
 if(onGardenBridge(x,z)||garden.rooms.some(r=>Math.abs(x-r.x)<=r.w/2&&Math.abs(z-r.z)<=r.d/2))return false;
 let inside=false;
 for(let i=0,j=pond.length-1;i<pond.length;j=i++){
  const [ax,az]=pond[i], [bx,bz]=pond[j];
  if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)inside=!inside;
 }
 return inside;
}
