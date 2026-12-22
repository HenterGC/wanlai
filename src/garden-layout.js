const area=(id,name,x,z,w,d,surface='stone')=>({id,name,room:'yard',x,z,w,d,y:0,surface});
const wall=(id,name,x,z,length,axis,h)=>({id,name,x,z,length,axis,h,color:0xd2c8bd});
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
  area('lane','园外石巷',0,6.42,13,1.5),
  area('entry','入口小院',4.70,4.69,2.54,1.62),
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
  wall('garden-west','西侧园墙',-5.85,0,11.3,'z',1.82),
  wall('garden-north','北侧园墙',0,-5.65,11.7,'x',1.91),
  wall('garden-east','东侧园墙',5.85,0,11.3,'z',1.50),
  wall('garden-front','临巷白墙',.81,5.65,7.63,'x',1.05),
  wall('front-west','西南白墙',-4.45,5.13,2.8,'x',1.28),
  wall('front-step','南墙转角',-3.05,5.39,.52,'z',1.18),
  wall('entry-screen','入口漏窗墙',4.56,3.66,2.58,'x',1.70),
  wall('entry-return','小院折墙',3.29,3.15,1.05,'z',1.34),
  wall('entry-inner','小院侧墙',2.95,2.64,.68,'x',1.34),
  wall('bamboo-front','竹庭南墙',3.46,-2.99,1.04,'x',1.52),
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
 yard:{x:5.25,z:5.14},gallery:{x:-4.86,z:1.51},pavilion:{x:-3.87,z:-.52},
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
 ...garden.walls.map(({x,z,length,axis})=>({x,z,w:axis==='x'?length:.17,d:axis==='z'?length:.17})),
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
