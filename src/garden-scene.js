import {pond,inPond} from './garden-layout.js';

export function furnishGarden({T,layout,world,group,box,cylinder,beam,gem,mesh,material,targets,lantern,lowTree,gardenPlant}){
 const wood=0x49372e,roof=0x343e53;
 const outline=new T.Shape(pond.map(([x,z])=>new T.Vector2(x,-z)));
 const water=mesh(world,new T.ShapeGeometry(outline),material(0x214953,.23,.27),0,-.09,0,false);
 water.rotation.x=-Math.PI/2;
 water.receiveShadow=true;
 const bank=new T.Shape([
  new T.Vector2(-5.85,5.65),new T.Vector2(5.85,5.65),
  new T.Vector2(5.85,-5.65),new T.Vector2(-5.85,-5.65),
 ]);
 bank.holes.push(new T.Path(pond.map(([x,z])=>new T.Vector2(x,-z))));
 const terrain=mesh(world,new T.ShapeGeometry(bank),material(0x41564e,0,.94),0,-.028,0,false);
 terrain.rotation.x=-Math.PI/2;
 terrain.receiveShadow=true;

 function canopy(x,z,w,d,height,zone,angleY=0){
  const frame=group(world,x,0,z);
  frame.rotation.y=angleY;
  for(const dx of [-w/2+.13,w/2-.13])for(const dz of [-d/2+.13,d/2-.13])
   box(frame,dx,height*.5,dz,.115,height,.115,wood);
  const run=d/2+.18,rise=Math.min(.55,d*.27),angle=Math.atan2(rise,run);
  for(const sign of [-1,1]){
   const tile=box(frame,0,height+rise/2,sign*run/2,w+.28,.075,Math.hypot(run,rise),roof);
   tile.rotation.x=sign*angle;
  }
  box(frame,0,height+rise,0,w+.36,.105,.125,0x465063);
  const dx=w/2-.23,dz=d/2-.19;
  lantern(x+dx*Math.cos(angleY)+dz*Math.sin(angleY),height-.31,z+dz*Math.cos(angleY)-dx*Math.sin(angleY),zone);
 }
 canopy(-4.92,-.30,7.98,1.18,2.03,'gallery',Math.PI/2);
 canopy(-3.33,-.65,1.85,2.40,2.10,'pavilion');
 canopy(-.14,-4.89,4.34,1.44,2.21,'living');
 canopy(5.48,5.39,.85,.82,2.05,'yard');
 for(const t of layout.tables){
  box(world,t.x,t.y-.035,t.z,t.w,.07,t.d,0x876346);
  for(const dx of [-1,1])for(const dz of [-1,1])
   box(world,t.x+dx*(t.w/2-.07),t.y/2,t.z+dz*(t.d/2-.07),.07,t.y,.07,wood);
 }
 const seat=group(world,-3.22,0,.20);
 seat.userData={rest:'pavilionSeat'};targets.push(seat);
 box(seat,0,.36,0,1.01,.09,.31,0x9b7450);
 box(seat,0,.57,.12,1.01,.13,.06,wood);
 for(const x of [-.41,.41])box(seat,x,.17,0,.09,.34,.27,wood);
 for(const [x,z,w,d] of [[-1.50,-4.94,.52,.47],[.50,-4.94,.51,.47]]){
  box(world,x,.29,z,w,.1,d,0x85664b);
  box(world,x,.48,z-.19,w,.36,.07,wood);
  for(const dx of [-.17,.17])for(const dz of [-.15,.15])box(world,x+dx,.14,z+dz,.06,.28,.06,wood);
 }
 // Open lattice in a low screen lets visitors see water before they reach the pond.
 const latticeX=4.58,latticeZ=3.66;
 for(const dx of [-.41,-.23,-.05,.13,.31])
  box(world,latticeX+dx,1.12,latticeZ,.038,.62,.08,wood);
 for(const y of [.80,1.02,1.23,1.44])
  box(world,latticeX,y,latticeZ,.96,.048,.08,wood);
 for(const z of [-2.38,1.18,2.86]){
  const rock=gem(world,z<0?2.52:z<2?3.38:-2.02,.14,z,.30,0x657175,1);
  rock.scale.set(1.30,.61,1.08);
 }
 const scholarRock=gem(world,3.35,.36,1.35,.45,0x6c7476,1);
 scholarRock.scale.set(.68,1.27,.66);
 for(const [x,z] of [[3.68,-4.98],[3.40,-4.60],[3.89,-5.13],[3.83,-4.73]]){
  const h=1.55+Math.abs(z%1)*.62;
  cylinder(world,x,h/2,z,.029,.041,h,0x526a43,6);
  for(const side of [-1,1]){
   beam(world,[x,h*.63,z],[x+side*.24,h*.78,z+.18],.016,0x56774b);
   const leaf=gem(world,x+side*.20,h*.80,z+.19,.27,0x506b48,0);
   leaf.scale.set(1.24,.25,.56);
  }
 }
 lowTree(-3.68,0,-4.65,.65,[0x3b6655,0x537658]);
 gardenPlant(world,-2.35,0,3.33,.31);
 gardenPlant(world,3.61,0,1.54,.24);
 lantern(4.84,.81,-4.92,'bamboo');
 lantern(3.65,.67,2.17,'yard');

 const rippleSites=[[-1.9,-1.3],[-.3,-1.8],[1.37,-1.20],[-1.35,.79],[.31,.66],[1.61,1.59],[-2.19,1.88],[.44,2.43]];
 const rings=rippleSites.filter(([x,z])=>inPond(x,z)).map(([x,z])=>{
  const mat=new T.MeshBasicMaterial({color:0x9dc5d7,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide});
  const ring=mesh(world,new T.RingGeometry(.94,1,26),mat,x,-.085,z,false);
  ring.rotation.x=-Math.PI/2;
  return ring;
 });
 return (clock,rainAmount)=>{
  rings.forEach((ring,i)=>{
   const phase=(clock*.81+i*.381)%1;
   ring.visible=rainAmount>.02;
   ring.scale.setScalar(.043+phase*.36);
   ring.material.opacity=rainAmount*.55*(1-phase);
  });
 };
}
