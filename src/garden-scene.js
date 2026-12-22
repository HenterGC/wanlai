import {addKoi} from './garden-koi.js';
import {pond,inPond,gardenBridge,gardenBridgeHeight,gardenOutline,gardenGate} from './garden-layout.js';

export function furnishGarden({T,layout,world,group,box,cylinder,beam,gem,mesh,material,targets,lantern,lowTree,gardenPlant,fixture,glow,lightTarget,random}){
 const wood=0x49372e,roof=0x343e53;
 const outline=new T.Shape(pond.map(([x,z])=>new T.Vector2(x,-z)));
 const waterSurface=new T.MeshStandardMaterial({
  color:0x2b5963,roughness:.29,metalness:.08,transparent:true,opacity:.61,depthWrite:false,
 });
 const water=mesh(world,new T.ShapeGeometry(outline),waterSurface,0,-.09,0,false);
 water.renderOrder=1;
 const poolBed=mesh(world,new T.ShapeGeometry(outline),material(0x1b3d43),0,-.257,0,false);
 poolBed.rotation.x=-Math.PI/2;
 const swimKoi=addKoi({T,world,group,mesh});
 water.rotation.x=-Math.PI/2;
 water.receiveShadow=true;
 const bank=new T.Shape(gardenOutline.map(([x,z])=>new T.Vector2(x,-z)));
 bank.holes.push(new T.Path(pond.map(([x,z])=>new T.Vector2(x,-z))));
 const terrain=mesh(world,new T.ShapeGeometry(bank),material(0x41564e,0,.94),0,-.028,0,false);
 terrain.rotation.x=-Math.PI/2;
 terrain.receiveShadow=true;

 const roofs=[];
 function canopy(x,z,w,d,height,zone,key,angleY=0,hipped=false){
  const frame=group(world,x,0,z);
  frame.rotation.y=angleY;
  const postXs=w>3.5?[-w/2+.13,-w/6,w/6,w/2-.13]:[-w/2+.13,w/2-.13];
  for(const dx of postXs)for(const dz of [-d/2+.13,d/2-.13])
   box(frame,dx,height*.5,dz,.115,height,.115,wood);
  const tiles=group(frame);
  roofs.push({tiles,zone});
  const halfWidth=w/2+.19,halfDepth=d/2+.21;
  const rise=hipped?.72:Math.min(.55,d*.33);
  const ridge=hipped?.20:halfWidth;
  const profile=[0,.30,.62,1];
  function point(side,t,u){
   const along=(ridge+(halfWidth-ridge)*t)*u;
   const lift=.14*t**4*Math.abs(u)**5;
   const y=height+rise*(1-t)**1.55+lift;
   if(side<2)return [along,y,(side===0?1:-1)*t*halfDepth];
   return [(side===2?1:-1)*(ridge+(halfWidth-ridge)*t),y,u*t*halfDepth];
  }
  for(let side=0;side<(hipped?4:2);side++){
   const strips=Math.ceil((side<2?w:d)/.15);
   const vertices=[];
   for(let i=0;i<profile.length-1;i++)for(let j=0;j<strips;j++){
    const u=-1+2*j/strips,v=-1+2*(j+1)/strips;
    const a=point(side,profile[i],u),b=point(side,profile[i],v);
    const c=point(side,profile[i+1],u),e=point(side,profile[i+1],v);
    vertices.push(...a,...b,...c,...b,...e,...c);
   }
   const geometry=new T.BufferGeometry();
   geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
   geometry.computeVertexNormals();
   const surface=material(roof).clone();
   surface.side=T.DoubleSide;
   mesh(tiles,geometry,surface,0,0,0);
   for(let j=0;j<=strips;j++){
    const u=-1+2*j/strips;
    for(let i=1;i<profile.length;i++){
     const a=point(side,profile[i-1],u),b=point(side,profile[i],u);
     beam(tiles,[a[0],a[1]+.018,a[2]],[b[0],b[1]+.018,b[2]],.023,j%4===0?0x49566b:0x3a455b);
    }
   }
   beam(tiles,point(side,1,-1),point(side,1,1),.043,0x465063);
  }
  beam(tiles,[-ridge,height+rise+.025,0],[ridge,height+rise+.025,0],.069,0x465063);
  const dx=w/2-.23,dz=d/2-.19;
  lantern(x+dx*Math.cos(angleY)+dz*Math.sin(angleY),height-.31,z+dz*Math.cos(angleY)-dx*Math.sin(angleY),zone,key);
 }
 canopy(-4.92,-.05,4.03,1.23,2.00,'gallery','gallery-middle',Math.PI/2-.15);
 canopy(-5.04,2.55,2.48,1.18,1.77,'gallery','gallery-front',Math.PI/2+.20);
 canopy(-3.33,-.65,1.85,2.40,2.10,'pavilion','pavilion',0,true);
 canopy(-.14,-4.75,4.73,1.72,2.22,'living','hall-main');
 canopy(gardenGate.x,gardenGate.z,1.0,.89,1.98,'yard','entrance-wall');
 // Rail the pavilion on the waterside, leaving the west approach open.
 for(const [x,z,w,d] of [[-2.59,-.67,.055,1.94],[-3.31,-1.63,1.43,.055]]){
  for(const y of [.18,.53])box(world,x,y,z,w,.065,d,wood);
  for(const offset of [-.65,-.33,0,.33,.65])
   box(world,x+(w>d?offset:0),.34,z+(d>w?offset:0),.05,.35,.05,wood);
 }
 function lattice(x,y,z,w,h,angle=0){
  const panel=group(world,x,y,z);
  panel.rotation.y=angle;
  for(const side of [-1,1]){
   box(panel,side*w/2,0,0,.073,h,.061,wood);
   box(panel,0,side*h/2,0,w,.071,.061,wood);
  }
  for(const u of [-.33,-.17,0,.17,.33])box(panel,w*u,0,0,.031,h,.036,wood);
  for(const v of [-.28,-.075,.19])box(panel,0,h*v,0,w,.027,.034,wood);
 }
 // Lattice screens have real emissive panes and independent switches.
 function windowLantern(x,y,z,w,h,angle,room,key){
  const id='garden-light-'+key;
  const panel=group(world,x,y,z);panel.rotation.y=angle;
  lightTarget(panel,id,room);
  box(panel,0,0,0,w,h,.045,fixture(0xffb36a,1.37,room,id),false);
  lattice(x+Math.sin(angle)*.033,y,z+Math.cos(angle)*.033,w,h,angle);
  glow(panel,0,0,.18,0xffb77b,2.8,2.38,.08,room,id);
 }
 windowLantern(-1.54,1.11,-4.14,.72,1.16,0,'living','hall-west-window');
 windowLantern(1.19,1.11,-4.14,.72,1.16,0,'living','hall-east-window');
 windowLantern(6.80,1.10,-.71,.54,.59,-1.30,'yard','north-window');
 windowLantern(7.11,1.10,2.87,.59,.65,-1.73,'yard','east-window');
 // Raised plinth and broad shallow stair at the water hall.
 for(let i=0;i<3;i++)box(world,.28,.026+i*.023,-3.51-i*.128,2.55-i*.13,.05+i*.046,.19,0x92929a,false);
 for(const x of [-2.16,2.03])box(world,x,.77,-4.88,.10,1.54,1.38,0x685345);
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
 // Break up the shore with varied, low rock clusters and planted pockets.
 pond.forEach(([x,z],i)=>{
  const [nextX,nextZ]=pond[(i+1)%pond.length];
  for(let j=0;j<(i%3===0?2:1);j++){
   const t=(j+.38)/2;
   const px=x+(nextX-x)*t,pz=z+(nextZ-z)*t;
   const inWalkway=layout.outdoorAreas.some(a=>Math.abs(px-a.x)<a.w/2&&Math.abs(pz-a.z)<a.d/2);
   if(inWalkway||(px< -2.6&&pz> -1.85&&pz<.62)||Math.abs(px-gardenBridge.x)<.70&&Math.abs(pz-gardenBridge.z)<1.34)continue;
   const size=.14+((i*11+j*7)%13)*.025;
   const rock=gem(world,px,.035,pz,size,[0x657075,0x737a83,0x586369][j],0);
   rock.scale.set(1.28,.68,.95);
   rock.rotation.y=(i+j)*1.17;
   if(j===0&&i%3===1)gardenPlant(world,px,.07,pz,.21,i%4===0);
  }
 });
 const scholarRock=group(world,3.35,0,1.35);
 for(const [x,y,z,size,sx,sy] of [[-.21,.26,0,.29,.82,1.22],[.19,.35,.05,.30,.65,1.29],[-.08,.66,-.07,.32,1.05,.62]]){
  const rock=gem(scholarRock,x,y,z,size,0x788286,1);
  rock.scale.set(sx,sy,.74);
 }
 for(let i=0;i<22;i++){
  const x=3.23+((i*7)%17)*.087,z=-5.43+((i*5)%13)*.096;
  const h=1.15+(i%7)*.17;
  cylinder(world,x,h/2,z,.023,.036,h,0x627449,6);
  for(const side of [-1,1]){
   beam(world,[x,h*.63,z],[x+side*.25,h*.83,z+.16],.014,0x56774b);
   const leaf=gem(world,x+side*.20,h*.82,z+.19,.24,0x56734a,0);
   leaf.scale.set(1.34,.19,.46);
  }
 }
 lowTree(-3.70,0,-4.65,.84,[0x466450,0x597962,0x738770]);
 lowTree(2.72,0,-3.82,.57,[0x83494a,0x9c6454,0xa96557]);
 lowTree(2.22,0,3.43,.55,[0x537052,0x718663]);
 gardenPlant(world,-2.35,0,3.33,.31,true);
 gardenPlant(world,3.61,0,1.54,.24);
 for(const [x,z,room,id] of [
  [4.85,-4.80,'bamboo','bamboo-floor'],[5.19,-3.07,'bamboo','bamboo-doorway'],
  [5.82,-6.13,'bamboo','rear-door'],[3.66,1.87,'yard','east-path'],
  [-2.71,-3.55,'living','hall-west-path'],[2.47,-3.50,'living','hall-east-path'],
  [5.17,5.62,'yard','entrance-floor'],[1.94,3.38,'yard','willow'],

 ]){
  box(world,x,.045,z,.23,.09,.23,0x555762);
  lantern(x,.25,z,room,id);
 }
 // Entrance tree, flowering bank and a willow with hanging boughs.
 lowTree(5.19,.01,5.26,.79,[0x3b5845,0x527053,0x7b805c]);
 const blossom=group(world,-3.96,.01,-3.75);
 beam(blossom,[0,0,0],[.18,1.68,.00],.068,0x51453e);
 for(let i=0;i<9;i++){
  const angle=i*2.399,r=.37+(i%4)*.19;
  const end=[.14+Math.cos(angle)*r,1.47+(i%5)*.19,Math.sin(angle)*r];
  beam(blossom,[.06,.85+(i%3)*.23,0],end,.024,0x685348);
  const canopy=gem(blossom,...end,.26,0x526e56,0);
  canopy.scale.set(1.45,.48,1.05);
  for(let j=0;j<5;j++){
   const a=j*2.399+i;
   const flower=gem(blossom,end[0]+Math.cos(a)*.22,end[1]+.06+random()*.10,end[2]+Math.sin(a)*.19,.065+random()*.045,j%2?0xd9c0bf:0xebdbc9,0);
   flower.scale.set(1.13,.62,.95);
  }
 }

 const willow=group(world,2.01,.01,3.07);
 beam(willow,[0,0,0],[-.24,1.97,.04],.085,0x5b493e);
 for(let i=0;i<13;i++){
  const angle=i*2.399,x=Math.cos(angle)*(.49+i%4*.18),z=Math.sin(angle)*(.38+i%3*.19),y=1.79+random()*.56;
  beam(willow,[-.19,1.63,.02],[x,y,z],.027,0x68543e);
  for(let j=0;j<3;j++){
   const tip=[x+j*.038,y-.48-random()*.46,z-j*.045];
   beam(willow,[x*.88,y,z*.94],tip,.013,0x667345);
   const leaves=gem(willow,tip[0],tip[1]+.23,tip[2],.25,[0x637548,0x526d4d,0x779056][(i+j)%3],0);
   leaves.scale.set(.30,1.94,.47);leaves.rotation.z=x*.19;
  }
 }
 // The setting continues the garden's white plaster, dark stone, bamboo and broadleaf canopy.
 for(const [x,z,size] of [[-8.2,-2.7,.92],[-7.10,-6.23,1.20],[-2.44,-7.34,1.15],
  [1.31,-7.97,1.25],[7.88,-7.66,.99],[8.74,3.97,.80],[-7.35,4.6,.64]]){
  lowTree(x,-.26,z,size,[0x304a47,0x3a5550,0x435c50]);
 }
 for(const [cx,cz] of [[-7.05,-.80],[-5.0,-6.84],[3.04,-8.12],[7.97,-3.8],[8.59,1.18]]){
  for(let i=0;i<8;i++){
   const x=cx+(random()-.5)*.83,z=cz+(random()-.5)*.67,h=1.3+random()*1.35;
   const top=[x+(i%3-.8)*.13,h-.22,z+.12];
   beam(world,[x,-.25,z],top,.017,0x5d7650);
   for(const side of [-1,1]){
    const leaf=gem(world,top[0]+side*.20,top[1]-.18,z+.12,.22,0x465e49,0);
    leaf.scale.set(1.22,.19,.44);leaf.rotation.z=side*.21;
   }
  }
 }
 for(const [x,z,w] of [[-6.40,-8.52,4.17],[1.43,-9.09,3.86]]){
  box(world,x,.29,z,w,1.08,.19,0x747775,false);
  box(world,x,.86,z,w+.18,.09,.32,0x303a4c,false);
 }
 // Irregular blue-gray flagstones lead along the front wall and connect to the gate apron.
 const stone=[0x5f6772,0x646c75,0x595f69,0x696e75].map(color=>material(color,.10,.48));
 for(let row=0;row<3;row++){
  let edge=-25.5-(row%2)*.34;
  while(edge<25.5){
   const i=Math.floor(edge*2)+56;
   const length=.61+random()*.24,z=8.29+row*.48+.055*Math.sin(i*.47);
   const slab=box(world,edge+length/2,-.062-row*.029,z,length-.022,.10,.455,stone[(i+row*2)%4],false);
   slab.receiveShadow=true;slab.rotation.y=(random()-.5)*.038;
   edge+=length;
  }
 }
 for(const [x,z,size] of [[-6.3,5.23,.44],[-5.0,6.12,.37],[-3.9,6.34,.50],[-2.5,6.03,.34],
  [-.1,6.38,.36],[1.1,6.38,.41],[2.62,6.39,.37],[4.14,6.29,.34],[7.55,5.7,.45],[7.82,3.94,.38]]){
  gardenPlant(world,x,-.17,z,size);
  const rock=gem(world,x+.25,-.14,z+.09,size*.52,0x565d66,0);
  rock.scale.set(1.2,.55,.84);
 }
 for(const [x,z,size] of [[5.86,-5.67,1.08],[6.18,-4.24,.82],[6.44,-1.03,.59],[6.61,.76,.49],[6.18,3.19,.68],[6.42,4.30,.55]]){
  gardenPlant(world,x,0,z,size);
  const rock=gem(world,x-.20,.14,z+.31,size*.47,0x6b7078,0);
  rock.scale.set(1.11,.67,.83);
 }
 for(let i=0;i<14;i++){
  const x=4.54+(i%7)*.13,z=-6.14+(i%4)*.17,h=1.55+random()*.95;
  cylinder(world,x,h*.5,z,.016,.025,h,0x5f754b,6);
  for(const side of [-1,1]){
   beam(world,[x,h*.68,z],[x+side*.29,h*.81,z+.14],.012,0x526e44);
   const leaves=gem(world,x+side*.25,h*.81,z+.14,.18,0x576e46,0);
   leaves.scale.set(1.38,.14,.5);
  }
 }
 // A recessed timber doorway reads against the pale wall of the bamboo annex.
 const rearDoor=group(world,5.28,0,-6.96);
 rearDoor.rotation.y=.13;
 box(rearDoor,0,.75,0,.52,1.47,.05,0x3d302b);
 box(rearDoor,0,.67,.033,.31,1.25,.021,0x272426);
 for(const side of [-1,1])box(rearDoor,side*.29,.76,.06,.082,1.51,.095,0x6d4e39);
 box(rearDoor,0,1.52,.06,.66,.10,.11,0x6d4e39);
 box(rearDoor,0,.035,.18,.66,.07,.31,0x8b8278);
 // Gate posts and a narrow door to the rear bamboo court.
 for(const [x,z,w] of [[gardenGate.x,gardenGate.z,1.04],[4.77,-3.04,1.38]]){
  for(const side of [-1,1])box(world,x+side*w*.50,1.02,z,.13,2.04,.18,0x5e4135);
  box(world,x,2.04,z,w+.17,.16,.23,0x4e3932);
 }

 // Low cambered bridge, crossing the inlet parallel to the outer stone path.
 const bridge=gardenBridge,deck=group(world,bridge.x,0,bridge.z);
 deck.userData={surface:'floor',room:'yard',area:bridge.id,baseY:0,placeName:bridge.name};
 targets.push(deck);
 const segments=12,step=bridge.d/segments;
 for(let i=0;i<segments;i++){
  const z=-bridge.d/2+(i+.5)*step;
  const y=gardenBridgeHeight(z+bridge.z);
  const slope=(gardenBridgeHeight(z+bridge.z+step/2)-gardenBridgeHeight(z+bridge.z-step/2))/step;
  const slab=box(deck,0,y-.087,z,bridge.w,.168,step+.011,[0x929091,0x9c9894,0x8d8a89][i%3],false);
  slab.rotation.x=-Math.atan(slope);slab.receiveShadow=true;
  for(const side of [-1,1]){
   const curb=box(deck,bridge.w*.475*side,y+.036,z,.075,.075,step+.021,0xa19c95,false);
   curb.rotation.x=slab.rotation.x;
  }
 }
 for(const z of [-1.04,1.04])box(deck,0,-.054,z,bridge.w+.10,.25,.25,0x64636b);
 for(const side of [-1,1]){
  const g=group(world,bridge.x+side*.40,0,bridge.z);
  for(const z of [-.95,0,.95])box(g,0,gardenBridgeHeight(bridge.z+z)+.087,z,.093,.175,.093,0xa7a096);
 }
 // Low plants and stones break up the straight foreground edge.
 for(let i=0;i<18;i++){
  const x=-4.35+i*.47,z=4.78+Math.sin(i*1.8)*.23;
  gardenPlant(world,x,.015,z,.22+random()*.17,i%4===1);
  if(i%3!==1){
   const stone=gem(world,x+.15,.06,z+.08,.16+random()*.11,0x626773,0);
   stone.scale.set(1.23,.65,.83);
  }
 }
 for(const [x,z,size] of [[-3.7,3.25,.44],[-3.0,3.78,.37],[-1.7,4.56,.35],[2.45,2.88,.35],[4.94,1.35,.50],[5.12,-.83,.39],[2.63,-3.32,.42]]){
  gardenPlant(world,x,.02,z,size,true);
  gardenPlant(world,x+.26,.01,z+.17,size*.74);
 }
 const glints=[];
 for(const [x,z,id,room] of [[.98,-2.90,'hall-main','living'],[-3.18,-.33,'pavilion','pavilion'],[2.50,-2.16,'hall-east-path','living']]){
  for(let i=0;i<17;i++){
   const pz=z+i*.11,px=x+Math.sin(i*2.7)*.12;
   if(!inPond(px,pz))continue;
   const mat=new T.MeshBasicMaterial({color:0xffb16e,transparent:true,opacity:0,depthWrite:false});
   const mark=mesh(world,new T.PlaneGeometry(.13+i*.025,.025),mat,px,-.087,pz,false);
   mark.rotation.x=-Math.PI/2;mark.renderOrder=2;
   glints.push({mark,id,room});
  }
 }
 const rippleSites=[[-1.9,-1.3],[-.3,-1.8],[1.37,-1.20],[-1.35,.79],[.31,.66],[1.61,1.59],[-2.19,1.88],[.44,2.43]];
 const rings=rippleSites.filter(([x,z])=>inPond(x,z)).map(([x,z])=>{
  const mat=new T.MeshBasicMaterial({color:0x9dc5d7,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide});
  const ring=mesh(world,new T.RingGeometry(.94,1,26),mat,x,-.085,z,false);
  ring.rotation.x=-Math.PI/2;ring.renderOrder=2;
  return ring;
 });
 return (clock,rainAmount,isLit,warmth,listener)=>{
  swimKoi(clock);
  for(const {tiles,zone} of roofs)tiles.visible=zone==='yard'||listener.room!==zone;

  glints.forEach(({mark,id,room},i)=>{
   const wave=Math.sin(clock*2.6+i*1.9);
   mark.scale.x=1+wave*.29;
   mark.material.opacity=isLit(id,room)?(.34+wave*.11)*(1-(i%17)*.041)*(.45+.55*warmth):0;
  });
  rings.forEach((ring,i)=>{
   const phase=(clock*.81+i*.381)%1;
   ring.visible=rainAmount>.02;
   ring.scale.setScalar(.043+phase*.36);
   ring.material.opacity=rainAmount*.55*(1-phase);
  });
 };
}
