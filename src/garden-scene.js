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

 function canopy(x,z,w,d,height,zone,angleY=0,hipped=false){
  const frame=group(world,x,0,z);
  frame.rotation.y=angleY;
  const postXs=w>3.5?[-w/2+.13,-w/6,w/6,w/2-.13]:[-w/2+.13,w/2-.13];
  for(const dx of postXs)for(const dz of [-d/2+.13,d/2-.13])
   box(frame,dx,height*.5,dz,.115,height,.115,wood);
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
   mesh(frame,geometry,surface,0,0,0);
   for(let j=0;j<=strips;j++){
    const u=-1+2*j/strips;
    for(let i=1;i<profile.length;i++){
     const a=point(side,profile[i-1],u),b=point(side,profile[i],u);
     beam(frame,[a[0],a[1]+.018,a[2]],[b[0],b[1]+.018,b[2]],.023,j%4===0?0x49566b:0x3a455b);
    }
   }
   beam(frame,point(side,1,-1),point(side,1,1),.043,0x465063);
  }
  beam(frame,[-ridge,height+rise+.025,0],[ridge,height+rise+.025,0],.069,0x465063);
  const dx=w/2-.23,dz=d/2-.19;
  lantern(x+dx*Math.cos(angleY)+dz*Math.sin(angleY),height-.31,z+dz*Math.cos(angleY)-dx*Math.sin(angleY),zone);
 }
 canopy(-4.92,-.30,7.98,1.18,2.03,'gallery',Math.PI/2);
 canopy(-3.33,-.65,1.85,2.40,2.10,'pavilion',0,true);
 canopy(-.14,-4.89,4.34,1.44,2.21,'living');
 canopy(5.48,5.39,.85,.82,2.05,'yard');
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
 for(const x of [-1.54,1.19]){
  box(world,x,1.17,-4.14,.70,1.11,.035,0x9d7044);
  lattice(x,1.17,-4.10,.70,1.11);
 }
 for(const z of [-.22,1.34])lattice(5.70,1.04,z,.57,.62,Math.PI/2);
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
  for(let j=0;j<3;j++){
   const t=(j+.18)/3;
   const px=x+(nextX-x)*t,pz=z+(nextZ-z)*t;
   const inWalkway=layout.outdoorAreas.some(a=>Math.abs(px-a.x)<a.w/2&&Math.abs(pz-a.z)<a.d/2);
   if(inWalkway||(px< -2.6&&pz> -1.85&&pz<.62))continue;
   const size=.15+((i*11+j*7)%13)*.016;
   const rock=gem(world,px,.035,pz,size,[0x657075,0x737a83,0x586369][j],0);
   rock.scale.set(1.28,.68,.95);
   rock.rotation.y=(i+j)*1.17;
   if(j===1&&i%2===0)gardenPlant(world,px,.07,pz,.21,i%4===0);
  }
 });
 const scholarRock=group(world,3.35,0,1.35);
 for(const [x,y,z,size,sx,sy] of [[-.21,.26,0,.29,.82,1.22],[.19,.35,.05,.30,.65,1.29],[-.08,.66,-.07,.32,1.05,.62]]){
  const rock=gem(scholarRock,x,y,z,size,0x788286,1);
  rock.scale.set(sx,sy,.74);
 }
 for(let i=0;i<13;i++){
  const x=3.26+((i*7)%11)*.081,z=-5.21+((i*5)%13)*.067;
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
 lantern(4.84,.81,-4.92,'bamboo');
 lantern(3.65,.67,2.17,'yard');
 lantern(-.92,.54,-3.35,'living');
 // A short stone viewing ledge projects into the inlet from the east bank.
 box(world,3.72,-.025,-.83,.89,.09,.36,0x8a8b83);

 const glints=[];
 for(const [x,z] of [[-.91,-3.02],[-3.18,-.33],[2.50,-2.16]]){
  for(let i=0;i<10;i++){
   const pz=z+i*.11,px=x+Math.sin(i*2.7)*.12;
   if(!inPond(px,pz))continue;
   const mat=new T.MeshBasicMaterial({color:0xffb16e,transparent:true,opacity:0,depthWrite:false});
   const mark=mesh(world,new T.PlaneGeometry(.13+i*.025,.025),mat,px,-.087,pz,false);
   mark.rotation.x=-Math.PI/2;
   glints.push(mark);
  }
 }
 const rippleSites=[[-1.9,-1.3],[-.3,-1.8],[1.37,-1.20],[-1.35,.79],[.31,.66],[1.61,1.59],[-2.19,1.88],[.44,2.43]];
 const rings=rippleSites.filter(([x,z])=>inPond(x,z)).map(([x,z])=>{
  const mat=new T.MeshBasicMaterial({color:0x9dc5d7,transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide});
  const ring=mesh(world,new T.RingGeometry(.94,1,26),mat,x,-.085,z,false);
  ring.rotation.x=-Math.PI/2;
  return ring;
 });
 return (clock,rainAmount,isLit)=>{
  glints.forEach((glint,i)=>{
   const wave=Math.sin(clock*2.6+i*1.9);
   glint.scale.x=1+wave*.29;
   glint.material.opacity=isLit?(.08+wave*.04)*(1-(i%10)*.05):0;
  });
  rings.forEach((ring,i)=>{
   const phase=(clock*.81+i*.381)%1;
   ring.visible=rainAmount>.02;
   ring.scale.setScalar(.043+phase*.36);
   ring.material.opacity=rainAmount*.55*(1-phase);
  });
 };
}
