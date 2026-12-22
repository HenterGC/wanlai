import {pondReflection} from './garden-reflection.js';
import {growCanopies} from './garden-canopies.js';
import {addGardenPlanting,addGardenBamboo} from './garden-foliage.js';
import {configureGardenWater} from './garden-water.js';
import {addKoi} from './garden-koi.js';
import {pond,inPond,gardenCrossings,crossingHeight,gardenRest,gardenOutline,insideGarden} from './garden-layout.js';

export function furnishGarden({T,renderer,camera,layout,world,group,box,cylinder,beam,gem,mesh,material,targets,lantern,lowTree,gardenPlant,fixture,glow,lightTarget,random}){
 const wood=0x584036,roof=0x414f67;
 const outline=new T.Shape(pond.map(([x,z])=>new T.Vector2(x,-z)));
 const waterSurface=new T.MeshStandardMaterial({
  color:0x456d70,roughness:.31,metalness:.04,transparent:true,opacity:.65,depthWrite:false,
 });

 const water=mesh(world,new T.ShapeGeometry(outline),waterSurface,0,-.09,0,false);
 const reflection=pondReflection(T,renderer,world,camera,water);
 const updateWater=configureGardenWater(T,waterSurface,reflection);
 water.renderOrder=1;
 const poolBed=mesh(world,new T.ShapeGeometry(outline),material(0x254650),0,-.257,0,false);
 poolBed.rotation.x=-Math.PI/2;
 const swimKoi=addKoi({T,world,group,mesh});
 water.rotation.x=-Math.PI/2;
 water.receiveShadow=true;
 const bank=new T.Shape(gardenOutline.map(([x,z])=>new T.Vector2(x,-z)));
 bank.holes.push(new T.Path(pond.map(([x,z])=>new T.Vector2(x,-z))));
 const terrain=mesh(world,new T.ShapeGeometry(bank),material(0x37584e,0,.90),0,-.028,0,false);
 terrain.rotation.x=-Math.PI/2;
 terrain.receiveShadow=true;

 const roofs=[];
 addGardenPlanting({T,world,pond,inPond,layout,gardenCrossings,insideGarden,random});
 function canopy(x,z,w,d,height,zone,key,angleY=0,hipped=false){
  const frame=group(world,x,0,z);
  frame.rotation.y=angleY;
  const postXs=w>3.5?[-w/2+.13,-w/6,w/6,w/2-.13]:[-w/2+.13,w/2-.13];
  for(const dx of postXs)for(const dz of [-d/2+.13,d/2-.13]){
   box(frame,dx,height*.5,dz,.122,height,.122,wood);
   box(frame,dx,.074,dz,.20,.148,.20,0x8b837a,false);
   box(frame,dx,height-.19,dz,.21,.12,.17,0x795847,false);
  }
  for(const dz of [-d/2+.11,d/2-.11]){
   box(frame,0,height-.135,dz,w,.15,.144,0x52392e,false);
   box(frame,0,height-.067,dz,w+.074,.054,.164,0x80614f,false);
  }
  const tiles=group(frame);
  roofs.push({tiles,zone});
  const halfWidth=w/2+.19,halfDepth=d/2+.21;
  const rise=hipped?1.02:Math.min(1.18,d*.41);
  const ridge=hipped?.075:(zone==='living'?halfWidth*.72:halfWidth);
  const profile=[0,.28,.55,.79,1];
  function point(side,t,u){
   const along=(ridge+(halfWidth-ridge)*t)*u;
   const lift=(hipped?.43:.26)*t**4*Math.abs(u)**5;
   const y=height+rise*(1-t)**1.55+lift;
   if(side<2)return [along,y,(side===0?1:-1)*t*halfDepth];
   return [(side===2?1:-1)*(ridge+(halfWidth-ridge)*t),y,u*t*halfDepth];
  }
  for(let side=0;side<(ridge<halfWidth?4:2);side++){
   const strips=Math.ceil((side<2?w:d)/.21);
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
     beam(tiles,[a[0],a[1]+.018,a[2]],[b[0],b[1]+.018,b[2]],.023,j%4===0?0x485770:0x3f4c64);
    }
   }
   beam(tiles,point(side,1,-1),point(side,1,1),.043,0x465063);
  }
  beam(tiles,[-ridge,height+rise+.025,0],[ridge,height+rise+.025,0],.069,0x465063);
  const dx=w/2-.23,dz=d/2-.19;
  lantern(x+dx*Math.cos(angleY)+dz*Math.sin(angleY),height-.31,z+dz*Math.cos(angleY)-dx*Math.sin(angleY),zone,key);
 }
 const hall=layout.rooms.find(room=>room.id==='living');
 const pavilion=layout.rooms.find(room=>room.id==='pavilion');
 canopy(hall.x,hall.z,6.05,3.10,2.65,'living','hall-main');
 canopy(pavilion.x,pavilion.z,2.42,2.35,2.27,'pavilion','pavilion',0,true);
 const fold=[
  [.10,-4.87,3.24,-.20],[2.96,-4.85,2.99,.19],[5.49,-5.00,2.51,-.09],
  [7.39,-4.38,2.22,-.57],[8.23,-2.81,2.34,Math.PI/2-.16],
  [8.73,2.16,2.56,Math.PI/2+.21],[8.14,4.56,2.95,Math.PI/2+.26],
 ];
 fold.forEach(([x,z,w,angle],i)=>canopy(x,z,w,1.16,1.94,i<5?'gallery':'yard','gallery-'+i,angle));
 const entryPortal={x:9.25,z:6.49};
 canopy(entryPortal.x,entryPortal.z,1.20,.93,2.18,'yard','entrance-wall',-.11);
 canopy(-5.52,-6.70,2.0,1.07,1.92,'yard','back-yard',-.12);
 canopy(6.94,-6.55,1.5,1.05,1.91,'bamboo','bamboo-door',-.27);

 function lattice(x,y,z,w,h,angle=0){
  const panel=group(world,x,y,z);panel.rotation.y=angle;
  for(const side of [-1,1]){
   box(panel,side*w/2,0,0,.066,h,.069,wood,false);
   box(panel,0,side*h/2,0,w,.067,.069,wood,false);
  }
  for(const u of [-.33,-.17,0,.17,.33])box(panel,w*u,0,0,.026,h,.041,wood,false);
  for(const v of [-.28,-.075,.19])box(panel,0,h*v,0,w,.025,.047,wood,false);
 }
 function windowLantern(x,y,z,w,h,angle,room,key){
  const id='garden-light-'+key;
  const panel=group(world,x,y,z);panel.rotation.y=angle;lightTarget(panel,id,room);
  box(panel,0,0,0,w,h,.036,fixture(0xffb36a,1.42,room,id),false);
  lattice(x+Math.sin(angle)*.032,y,z+Math.cos(angle)*.032,w,h,angle);
  glow(panel,0,0,.22,0xffb77b,1.98,2.28,.08,room,id);
 }
 for(const [index,x] of [-6.63,-5.91,-3.54,-2.82].entries()){
  windowLantern(x,1.13,-4.15,.62,1.53,0,'living','hall-window-'+index);
 }
 for(const x of [-7.03,-2.26]){
  box(world,x,1.04,-4.77,.12,2.08,2.04,0x786757);
 }
 box(world,hall.x,.085,-3.04,5.80,.17,1.84,0x8d8280,false).receiveShadow=true;
 for(let i=0;i<4;i++)box(world,-4.60,-.066+i*.058,-1.64-i*.15,2.14,.10,.24,0x989199,false);
 for(let row=0;row<4;row++)for(let col=0;col<10;col++){
  box(world,-7.27+col*.58,.177,-3.72+row*.45,.566,.022,.437,[0x9b8e86,0xa39790,0x968b89][(row*3+col*7)%3],false);
 }
 for(const x of [-7.40,-6.52,-5.69,-3.48,-2.67,-1.89]){
  box(world,x,.36,-2.17,.10,.39,.10,0xb3a59c,false);
  box(world,x,.58,-2.17,.135,.07,.135,0xc5b7aa,false);
 }
 for(const x of [-6.55,-2.68])box(world,x,.42,-2.17,1.64,.085,.085,0xb3a59c,false);
 box(world,-4.60,1.24,-5.53,1.56,.70,.051,0xd2b283,false);
 box(world,-4.34,1.24,-5.495,.94,.082,.035,0x8d765e,false);
 for(const x of [-6.70,-5.89,-3.57,-2.77]){
  box(world,x,.24,-4.12,.69,.40,.055,0x684c3d,false);
  box(world,x,.447,-4.105,.69,.056,.068,0x836049,false);
 }
 for(const x of [-6.96,-5.23,-4.08,-2.33]){
  box(world,x,.121,-3.03,.11,.27,.12,0xa49c91,false);
  if(x<-5||x>-4.1)box(world,x+.12,.26,-3.04,.23,.058,.084,0xa49c91,false);
 }
 windowLantern(7.47,1.08,6.57,.53,.53,0,'yard','entry-window');
 for(const [x,z] of [[.61,-5.35],[1.93,-5.36],[3.05,-5.31],[4.78,-5.46],[5.92,-5.50]]){
  const screen=group(world,x,0,z);
  for(const side of [-1,1]){
   box(screen,side*.43,.83,0,.10,1.28,.11,wood,false);
   box(screen,side*.31,1.05,0,.11,.82,.05,0x8e7767,false);
  }
  const frame=mesh(screen,new T.RingGeometry(.29,.365,14),material(0x9b8c77),0,1.035,.007,false);
  frame.material=frame.material.clone();frame.material.side=T.DoubleSide;
  box(screen,0,.33,0,.79,.34,.087,0x765646,false);
 }
 for(const [x,z,w,d] of [[5.41,.30,.07,1.88],[6.43,-.64,1.93,.07],[6.43,1.30,1.98,.07]]){
  for(const y of [.16,.50])box(world,x,y,z,w,.059,d,wood,false);
  for(const off of [-.74,-.36,0,.36,.74]){
   box(world,x+(w>d?off:0),.30,z+(d>w?off:0),.047,.40,.047,wood,false);
  }
 }
 for(const t of layout.tables){
  if(t.room==='pavilion'){
   cylinder(world,t.x,t.y-.035,t.z,.29,.29,.075,0xa98359,12);
   cylinder(world,t.x,t.y*.49,t.z,.075,.12,t.y*.87,wood,8);
   continue;
  }
  box(world,t.x,t.y-.035,t.z,t.w,.07,t.d,0x876346);
  for(const dx of [-1,1])for(const dz of [-1,1])
   box(world,t.x+dx*(t.w/2-.07),t.y/2,t.z+dz*(t.d/2-.07),.07,t.y,.07,wood);
 }
 const rest=gardenRest.pavilionSeat;
 const seat=group(world,rest.x,0,rest.z);seat.userData={rest:'pavilionSeat'};targets.push(seat);
 box(seat,0,.26,0,1.04,.08,.31,0xa48762);
 box(seat,0,.45,.12,1.04,.22,.068,wood);
 for(const x of [-.42,.42])box(seat,x,.12,0,.083,.24,.25,wood);
 for(const [x,z,room,key] of [
  [-7.05,-3.11,'living','hall-west-path'],[-2.43,-3.02,'living','hall-path'],
  [-7.66,2.32,'yard','arch-north'],[-4.50,2.78,'yard','arch-south'],
  [-6.42,6.45,'yard','rock-court'],[.90,5.17,'yard','willow'],[7.04,7.08,'yard','entry-floor'],
  [8.37,.98,'yard','east-path'],[3.14,-6.15,'bamboo','bamboo-floor'],
 ]){
  box(world,x,.048,z,.23,.10,.23,0x64636d,false);
  lantern(x,.26,z,room,key);
 }
 for(const [x,z,w] of [[entryPortal.x,entryPortal.z,.99],[7.11,-6.66,.86]]){
  for(const side of [-1,1])box(world,x+side*w*.50,1.02,z,.15,2.04,.21,wood);
  box(world,x,2.05,z,w+.23,.14,.25,wood);
 }

 // Stoneware planter and a small shaped tree frame the open entrance court.
 const bonsai=group(world,6.84,0,7.28);
 box(bonsai,0,.045,0,.48,.09,.36,0x716861,false);
 box(bonsai,0,.143,0,.39,.14,.28,0x6d5a49,false);
 beam(bonsai,[0,.18,0],[-.078,.62,.058],.043,0x674937);
 for(const [x,y,z,scale] of [[-.20,.68,.02,.20],[.11,.82,-.04,.19],[-.08,.97,.03,.15]]){
  beam(bonsai,[-.06,.47,.02],[x,y,z],.019,0x6d4f39);
  const leaves=gem(bonsai,x,y,z,scale,0x5b7151,1);
  leaves.scale.set(1.26,.50,.78);
 }
 function rockyPlant(x,z,size,i){
  const stone=gem(world,x,.035,z,size*.64,[0x5e6574,0x777887,0x525c68][i%3],0);
  stone.rotation.y=i*1.91;stone.scale.set(1.40,.79,.93);
  if(i%3!==2)gardenPlant(world,x+.21,.014,z-.12,size*.73,i%4===0);
 }
 for(let i=0;i<pond.length;i++){
  if(i%2)continue;
  const [x,z]=pond[i];
  if(gardenCrossings.some(c=>Math.abs(x-c.x)<c.w/2+.58&&Math.abs(z-c.z)<c.d/2+.46))continue;
  if(layout.rooms.some(r=>Math.abs(x-r.x)<r.w/2+.16&&Math.abs(z-r.z)<r.d/2+.16))continue;
  if(z<-2.64&&x>-6.3&&x<-2.4&&i%4===0)continue;
  rockyPlant(x,z,.35+random()*.31,i);
 }
 for(const [i,x,z] of [[0,-6.05,6.10],[1,-8.49,-.43],[2,2.80,4.83],[3,8.77,.63]]){
  for(let j=0;j<6;j++){
   const a=j*2.4,r=.18+random()*.32;
   const stone=gem(world,x+Math.cos(a)*r,.15+j*.12,z+Math.sin(a)*r,.28+random()*.27,0x73757e,0);
   stone.scale.set(1.05,.79,.72);stone.rotation.y=i+j;
  }
 }
 for(const [x,z,size] of [[-8.01,-4.44,.98],[-2.40,-4.39,.84],[-7.95,4.74,.84],
  [9.27,-4.7,.91],[9.05,5.5,.72],[7.31,7.08,.69],[-6.7,-6.84,.81]]){
  lowTree(x,.01,z,size,z<-3?[0x465548,0x677052,0x775350]:[0x3e5a53,0x556a53,0x737653]);
 }
 function blossomTree(x,z){
  const trunk=group(world,x,0,z);beam(trunk,[0,0,0],[.18,1.58,0],.075,0x59473f);
  for(let i=0;i<8;i++){
   const a=i*2.399,r=.40+(i%3)*.27;
   const end=[Math.cos(a)*r+.16,1.31+(i%5)*.18,Math.sin(a)*r];
   beam(trunk,[.09,.89,0],end,.027,0x695245);
   const crown=gem(trunk,...end,.29,0x4d6c51,0);crown.scale.y=.52;
   for(let j=0;j<5;j++){
    const angle=j*2.4+i;
    const bloom=gem(trunk,end[0]+Math.cos(angle)*.27,end[1]+.10,end[2]+Math.sin(angle)*.23,
     .088+random()*.05,j%2?0xe1bdb2:0xead9c6,0);
    bloom.scale.y=.54;
   }
  }
 }
 blossomTree(-7.31,5.84);
 blossomTree(-5.36,-6.23);
 for(const [x,z,size] of [[-2.44,-3.52,.75],[-7.85,-2.95,.78],[1.32,-6.89,1.04],[7.26,-4.43,.75],[9.48,5.16,.80]]){
  const tree=group(world,x,0,z);
  beam(tree,[0,0,0],[-.12,1.43*size,.06],.08*size,0x584639);
  for(let i=0;i<9;i++){
   const a=i*2.399,k=.24+(i%4)*.21;
   const tip=[Math.cos(a)*k*size,(1.2+(i%5)*.17)*size,Math.sin(a)*k*size];
   beam(tree,[-.09,.68*size,.04],tip,.025*size,0x60483e);
   const crown=gem(tree,...tip,(.31+random()*.13)*size,z>-4&&x<0?[0x8c554b,0x9c6256,0x724839][i%3]:[0x4a6a55,0x5b755c,0x3e5e51][i%3],1);
   crown.scale.set(1.37,.63,1.04);
  }
 }
 const willow=group(world,3.36,0,4.85);
 beam(willow,[0,0,0],[-.22,2.13,.10],.10,0x5f4e3f);
 for(let i=0;i<16;i++){
  const a=i*2.399,x=Math.cos(a)*(.49+i%4*.23),z=Math.sin(a)*(.32+i%3*.32),y=1.95+random()*.67;
  beam(willow,[-.21,1.60,.05],[x,y,z],.027,0x6a5945);
  for(let j=0;j<3;j++){
   const end=[x+j*.045,y-.47-random()*.58,z-j*.052];
   beam(willow,[x*.93,y,z],end,.011,0x66734c);
   const leaf=gem(willow,end[0],end[1]+.21,end[2],.26,[0x5e7148,0x667e54,0x769052][(i+j)%3],0);
   leaf.scale.set(.28,2.02,.38);leaf.rotation.z=x*.15;
  }
 }
 growCanopies({T,world,beam,random});
 addGardenBamboo({T,world,beam,random});
 for(const [x,z,size] of [[-10.48,-5.0,1.17],[-7.29,-8.71,1.31],[-.53,-8.71,1.21],
  [8.89,-7.90,1.18],[11.22,-2.46,.91],[10.82,5.69,.78],[-10.21,6.85,.75]]){
  lowTree(x,-.25,z,size,[0x304f4d,0x3a5b54,0x475f52]);
 }
 for(let i=0;i<24;i++){
  const x=-8.84+i*.75,z=8.76+Math.sin(i*.61)*.30;
  if(x>6.50)continue;
  gardenPlant(world,x,-.18,z,.28+random()*.19,i%6===0);
 }
 const cascade=group(world,-7.43,0,.12);
 cascade.rotation.y=-.61;
 for(const [x,y,z,w,h,d] of [[0,.25,-.23,1.10,.51,.51],[.03,.13,.15,.90,.28,.47],[-.17,.06,.53,.73,.12,.51]]){
  box(cascade,x,y,z,w,h,d,0x606976,false);
 }
 const runnel=material(0x638e99,.18,.34);
 for(const [y,z,w,h,d] of [[.512,-.14,.47,.026,.47],[.40,.123,.40,.24,.033],[.287,.26,.41,.026,.37],[.21,.463,.31,.15,.039],[.117,.57,.37,.04,.35]]){
  box(cascade,0,y,z,w,h,d,runnel,false);
 }
 const foamMaterial=new T.MeshBasicMaterial({color:0xa9d2da,transparent:true,opacity:.17,depthWrite:false});
 const foam=[];
 for(let i=0;i<9;i++){
  const dot=mesh(cascade,new T.CircleGeometry(.036+i%3*.013,9),foamMaterial,(i%5-2)*.084,-.081,.76,false);
  dot.rotation.x=-Math.PI/2;dot.renderOrder=2;foam.push(dot);
 }
 for(const [x,z,size] of [[-7.58,6.37,.48],[-5.20,6.63,.42],[-4.84,4.60,.31],[-2.95,6.75,.33],
  [.26,6.31,.39],[2.14,5.97,.46],[5.08,5.19,.47],[7.40,1.87,.39],[7.42,-1.50,.38],[5.28,-3.64,.31],
  [-2.0,-3.34,.38],[-6.71,-2.73,.31]]){
  gardenPlant(world,x,.015,z,size,true);
  gardenPlant(world,x+.22,.014,z+.19,size*.68);
 }
 const pads=material(0x496f58);
 for(let i=0;i<18;i++){
  const a=i*2.399,r=.18+Math.sqrt(i)*.19;
  const x=-5.27+Math.cos(a)*r,z=.87+Math.sin(a)*r;
  if(!inPond(x,z))continue;
  const leaf=cylinder(world,x,-.079,z,.101+random()*.071,.10,.013,pads,7);
  leaf.scale.z=.83;
  if(i%5===0)gem(world,x,-.055,z,.067,0xb18596,0).scale.y=.51;
 }

 function buildCrossing(c){
  const arch=c.id==='bridge';
  const along=c.axis==='x'?c.w:c.d,wide=c.axis==='x'?c.d:c.w;
  const deck=group(world,c.x,0,c.z);deck.rotation.y=c.axis==='x'?Math.PI/2:0;
  deck.userData={surface:'floor',room:'yard',area:c.id,baseY:0,placeName:c.name};
  targets.push(deck);
  const segments=arch?16:8,step=along/segments;
  const height=offset=>c.axis==='x'?crossingHeight(c,c.x+offset,c.z):crossingHeight(c,c.x,c.z+offset);
  for(let i=0;i<segments;i++){
   const z=-along/2+(i+.5)*step,y=height(z);
   const slab=box(deck,0,y-.083,z,wide*(arch?1:1+(i%3)*.037),.159,
    step+(arch?.018:-.036),[0x929296,0x9c9994,0x81838b][i%3],false);
   slab.receiveShadow=true;
   if(!arch){slab.rotation.y=(i%3-1)*.049;continue;}
   const slope=(height(z+step/2)-height(z-step/2))/step;slab.rotation.x=-Math.atan(slope);
   for(const side of [-1,1]){
    const curb=box(deck,side*wide*.46,y+.039,z,.089,.085,step+.018,0xb1a79a,false);
    curb.rotation.x=slab.rotation.x;
   }
  }
  if(!arch)return;
  const archWall=new T.Shape();
  archWall.moveTo(-along/2,-.103);
  for(let i=0;i<=20;i++){
   const z=(i/20-.5)*along;
   archWall.lineTo(z,height(z)-.092);
  }
  archWall.lineTo(along/2,-.103);
  for(let i=20;i>=0;i--){
   const z=(i/20-.5)*along;
   archWall.lineTo(z,-.103+.58*Math.sqrt(Math.max(0,1-(z/(along*.425))**2)));
  }
  archWall.closePath();
  const archProfile=new T.ExtrudeGeometry(archWall,{depth:.11,bevelEnabled:false});
  for(const side of [-1,1]){
   const spandrel=mesh(deck,archProfile,material(0x85828a),side*wide*.45+.055,0,0,false);
   spandrel.rotation.y=-Math.PI/2;
  }
  for(const side of [-1,1]){
   const rail=[];
   for(let i=0;i<5;i++){
    const z=(i/4-.5)*(along-.17),y=height(z),x=side*wide*.46;
    box(deck,x,y+.118,z,.084,.245,.084,0xb4a795,false);
    rail.push([x,y+.190,z]);
   }
   for(let i=1;i<rail.length;i++)beam(deck,rail[i-1],rail[i],.027,0xa79b8c);
   for(const z of [-along/2+.16,along/2-.16])box(deck,0,-.053,z,wide+.08,.265,.32,0x66636b);
  }
 }
 gardenCrossings.forEach(buildCrossing);
 const glints=[];
 for(const [x,z,id,room] of [[-4.47,-2.58,'hall-main','living'],[5.60,1.07,'pavilion','pavilion'],[1.98,-3.83,'gallery-1','gallery'],[-6.95,.94,'arch-south','yard']]){
  for(let i=0;i<17;i++){
   const pz=z+i*.11,px=x+Math.sin(i*2.7)*.12;
   if(!inPond(px,pz))continue;
   const mat=new T.MeshBasicMaterial({color:0xffb16e,transparent:true,opacity:0,depthWrite:false});
   const mark=mesh(world,new T.PlaneGeometry(.13+i*.025,.025),mat,px,-.087,pz,false);
   mark.rotation.x=-Math.PI/2;mark.renderOrder=2;
   glints.push({mark,id,room});
  }
 }
 const rippleSites=[[-4.5,-1.8],[-2.1,-2.3],[.4,-2.67],[3.2,-2.9],[4.6,-1.2],[-1.35,.79],[.31,.66],[1.61,1.59],[-3.41,2.17],[.44,2.43],[3.64,2.62],[-2.93,5.91]];
 const rings=rippleSites.filter(([x,z])=>inPond(x,z)).map(([x,z])=>{
  const mat=new T.MeshBasicMaterial({color:0x9dc5d7,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide});
  const ring=mesh(world,new T.RingGeometry(.94,1,26),mat,x,-.085,z,false);
  ring.rotation.x=-Math.PI/2;ring.renderOrder=2;
  return ring;
 });
 return (clock,rainAmount,isLit,warmth,listener)=>{
  reflection.refresh(clock);
  swimKoi(clock);
  updateWater(clock,rainAmount,isLit,warmth);
  foam.forEach((dot,i)=>{dot.position.z=.70+((clock*.39+i*.127)%1)*.41;});
  for(const {tiles,zone} of roofs)tiles.visible=zone==='yard'||listener.room!==zone;

  glints.forEach(({mark,id,room},i)=>{
   const wave=Math.sin(clock*2.6+i*1.9);
   mark.scale.x=1+wave*.29;
   mark.material.opacity=isLit(id,room)?(.21+wave*.09)*(1-(i%17)*.041)*(.45+.55*warmth):0;
  });
  rings.forEach((ring,i)=>{
   const phase=(clock*.81+i*.381)%1;
   ring.visible=rainAmount>.02;
   ring.scale.setScalar(.043+phase*.36);
   ring.material.opacity=rainAmount*.55*(1-phase);
  });
 };
}
