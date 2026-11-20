import {apartmentBed} from './apartment-layout.js';

export function furnishApartment({layout,world,group,box,cylinder,gem,beam,plant,rug,cloth,fixture,glow,lightTarget,targets,lantern,lowTree,gardenPlant,random}){
 const oak=0x81513b, edge=0x483b3b, brass=0xb9915c, cream=0xe2ba8f, dark=0x32373d, rail=0x3a4954;
 const {stairs,drip}=layout;
 function railLine(x1,z1,x2,z2,y=0){
  const height=.76,length=Math.hypot(x2-x1,z2-z1);
  beam(world,[x1,y+height,z1],[x2,y+height,z2],.044,rail);
  beam(world,[x1,y+.14,z1],[x2,y+.14,z2],.022,rail);
  const count=Math.ceil(length/.235);
  for(let i=0;i<=count;i++){
   const t=i/count,x=x1+(x2-x1)*t,z=z1+(z2-z1)*t;
   box(world,x,y+.41,z,i%5===0?.064:.024,.73,i%5===0?.064:.026,rail);
  }
 }
 function lamp(x,y,z,id,zone){
  const root=group(world,x,y,z);lightTarget(root,id,zone);
  cylinder(root,0,.025,0,.12,.14,.05,oak,9);
  cylinder(root,0,.155,0,.022,.030,.24,brass,8);
  cylinder(root,0,.36,0,.119,.216,.21,fixture(0xffc383,.96,zone,id),12);
  glow(root,0,.33,.08,0xffad62,6.1,3.2,.12,zone,id);
 }
 for(const t of layout.tables){
  const top=group(world,t.x,t.ground,t.z),h=t.y-t.ground;
  const counter=t.placeName==='厨房台面';
  const cabinet=counter||['电视柜','走廊边柜','走廊玄关柜','床头柜'].includes(t.placeName);
  box(top,0,h-.042,0,t.w,.084,t.d,counter?0xcfac8a:0xb47d4b);
  if(cabinet){
   box(top,0,h*.47,0,t.w-.040,h*.87,t.d-.049,counter?0x65705d:oak);
   const count=Math.max(1,Math.round(t.w/.44)),w=t.w/count;
   for(let i=0;i<count;i++){
    const dx=(i+.5)*w-t.w/2;
    box(top,dx,h*.48,t.d*.49,w-.047,h*.74,.027,counter?0x737a61:0x996847);
    box(top,dx,h*.70,t.d*.52,Math.min(.16,w*.55),.022,.025,brass);
   }
  }else for(const sx of [-1,1])for(const sz of [-1,1]){
   box(top,sx*(t.w/2-.054),h*.47,sz*(t.d/2-.052),.065,h*.94,.065,oak);
  }
 }
 const bed=group(world,apartmentBed.x,0,apartmentBed.z);
 bed.userData={rest:'bed'};targets.push(bed);
 box(bed,0,.19,0,1.50,.26,2.34,oak);box(bed,0,.37,0,1.47,.24,2.26,cloth(0xe0c5a8));
 box(bed,0,.43,-1.14,1.54,.85,.12,0xa97b55);
 box(bed,0,.53,.24,1.51,.15,1.55,cloth(0xa46954));
 const pillows=[-.34,.34];
 for(const x of pillows){const pillow=gem(bed,x,.57,-.73,.50,0xe5ccaa,1);pillow.scale.set(.62,.22,.49);}
 for(let i=0;i<8;i++){
  box(bed,0,.608,.01+i*.14,1.48,.004,.014,0xc09371,false);
  if(i<6)box(bed,-.61+i*.24,.607,.30,.012,.003,1.34,0xb48367,false);
 }
 box(bed,0,.545,.91,1.53,.19,.18,0x8f594b);
 rug(-5.65,-2.04,1.04,1.38,0xa27b65);
 lamp(-6.55,.54,-3.44,'apartment-bedside','bed');
 plant(world,-7.65,0,-4.69,.82);
 box(world,-5.64,.027,-4.50,1.38,.049,.64,0xb07a64,false);
 rug(-.96,-1.59,2.08,2.34,0x875d50);
 const sofa=group(world,-2.54,0,-1.65);sofa.rotation.y=Math.PI/2;
 sofa.userData={rest:'sofa'};targets.push(sofa);
 box(sofa,0,.21,0,2.21,.36,.87,cloth(0x738071));
 box(sofa,0,.61,-.34,2.25,.61,.20,cloth(0x778575));
 for(const x of [-.73,0,.73])box(sofa,x,.445,.066,.686,.15,.66,cloth(0x91a08c));
 for(const x of [-1.07,1.07])box(sofa,x,.47,0,.16,.34,.83,cloth(0x778575));
 for(const [x,color] of [[-.67,0xc08b63],[.56,0xceb096]])gem(sofa,x,.66,-.19,.24,color,1).scale.set(1,.79,.56);
 lamp(-1.93,.49,-3.55,'apartment-living','living');
 const console=group(world,-2.03,0,-4.65);
 box(console,0,.36,0,1.16,.66,.44,oak);
 box(console,0,.705,0,1.24,.073,.51,0xb47f56);
 for(const x of [-.28,.28])box(console,x,.40,.235,.16,.027,.031,brass);
 plant(world,-.95,0,-4.62,.79);
 const bookcase=group(world,-.08,0,-4.72);
 box(bookcase,0,.97,-.17,1.03,1.94,.07,edge);
 for(const x of [-.52,.52])box(bookcase,x,1,0,.073,2,.43,oak);
 for(let i=0;i<5;i++){
  const y=.23+i*.405;box(bookcase,0,y,0,1.04,.054,.43,0xb38761);
  if(i===4)continue;
  for(let book=0;book<6;book++){
   const h=.14+random()*.17,color=[0xb39170,0x8e7666,0x68796a,0xa66f5a][(i+book)%4];
   box(bookcase,-.40+book*.135,y+.027+h/2,.036,.09,h,.19,color);
  }
 }
 for(const [z,h] of [[-2.36,1.46],[-2.36,1.69],[-1.53,1.47]]){
  box(world,1.80,h,z,.06,.30,.31,oak);
  box(world,1.766,h,z,.017,.24,.24,cream);
 }
 // Sink, stove and upper cabinets leave the center of the kitchen open.
 box(world,3.54,.936,-3.52,.84,.027,.47,0x859598);
 box(world,3.54,.952,-3.52,.69,.02,.33,dark);
 beam(world,[3.54,.94,-3.77],[3.54,1.26,-3.77],.023,0xa5aaaa);
 beam(world,[3.54,1.26,-3.77],[3.54,1.26,-3.62],.023,0xa5aaaa);
 box(world,5.87,.954,-3.52,.80,.041,.60,dark);
 box(world,5.88,1.92,-3.66,.95,.14,.62,0x827876);
 box(world,5.89,2.13,-3.83,.42,.38,.22,0x746e6f);
 for(let i=0;i<4;i++){
  box(world,3.25+i*.53,1.83,-3.89,.49,.63,.29,0xa47753);
  box(world,3.25+i*.53,1.70,-3.73,.14,.023,.019,brass);
 }
 box(world,6.67,.89,-2.24,.75,1.78,.80,0x7d8871);
 box(world,6.65,1.04,-1.83,.71,.014,.027,0x5a685f);
 for(const yy of [.82,1.23])box(world,6.41,yy,-1.81,.034,.21,.035,0xc1ae87);
 const hood=group(world,5.87,1.86,-3.52);
 lightTarget(hood,'apartment-hood','kitchen');
 box(hood,0,.018,0,.63,.045,.125,fixture(0xffb47b,.74,'kitchen','apartment-hood'));
 glow(hood,0,-.15,.07,0xff963f,9.7,3.8,.18,'kitchen','apartment-hood');
 for(const x of [-6.86,-3.23,2.18,5.39,6.56]){
  lantern(x,1.47,.54,'hall');
  glow(world,x,1.13,1.60,0xff9e4b,8.9,3.5,.09,'hall','lantern-'+x+'/0.54');
  box(world,x,2.16,1.22,.13,.14,1.74,0xa58c75);
  box(world,x,.031,2.21,.58,.009,.31,0xaa8b6b,false);
  box(world,x+.16,.83,.505,.019,1.12,.026,0x9a8272);
  box(world,x+.16,.96,.523,.10,.11,.037,0xd1b09a);
 }
 for(const x of [-2.75,3.16]){
  for(let i=0;i<8;i++)cylinder(world,x+i*.11,.36,.57,.036,.036,.46,0xa8a18d,7);
  for(const y of [.21,.53])box(world,x+.37,y,.58,.94,.044,.074,0xaaa493);
 }
 plant(world,6.71,.03,.74,.54);
 box(world,5.35,1.25,.52,.74,.075,.24,oak);
 // Low front edge leaves the corridor visible; water reaches the exterior deck.
 box(world,-.40,.56,4.045,15.20,.09,.17,0x5f5c63);
 for(const x of [-6.55,-1.78,2.9,6.02]){
  for(const dx of [-.49,.49])box(world,x+dx,.78,4.045,.075,.43,.13,0xad8b72);
  box(world,x,.969,4.045,1.03,.076,.13,0xae8c74);
  box(world,x,.763,4.047,.87,.327,.016,0x765e50,false);
  box(world,x,.78,3.986,.028,.39,.029,0xaa8b70,false);
 }
 // End piers and glowing interior floor tile distinguish the enclosed passage.
 for(const x of [-7.93,7.12])box(world,x,.90,4.031,.15,1.79,.18,0xad8e79);
 for(const z of [1.02,3.40])box(world,-.40,.012,z,15.10,.012,.053,0x9c6351,false);
 const balcony=layout.rooms.find(room=>room.id==='balcony');
 const right=balcony.x+balcony.w/2-.03,near=balcony.z+balcony.d/2-.04,far=balcony.z-balcony.d/2+.04;
 railLine(7.23,near,right,near);railLine(right,near,right,far);railLine(right,far,7.23,far);
 plant(world,11.37,0,far+.36,.80);
 box(world,drip.x,2.20,drip.z-.07,.60,.11,.30,0x54627a);
 lantern(7.31,1.54,2.92,'balcony');
 glow(world,7.14,1.42,1.94,0xffa64e,3.8,2.85,.10,'hall','lantern-6.56/0.52');
 // Exterior stair flight, with a lower landing beside the paved forecourt.
 const depth=stairs.right-stairs.left, count=9,sz=depth/count;
 for(let i=0;i<count;i++){
  const top=stairs.bottom+(i+1)/count*-stairs.bottom;
  box(world,stairs.left+(i+.5)*sz,(top+stairs.bottom)/2-.04,stairs.z,sz+.015,top-stairs.bottom+.08,stairs.width,i%2?0x79736a:0x85776d);
  box(world,stairs.left+i*sz+.026,top-.005,stairs.z,.045,.026,stairs.width,0x9b8977);
 }
 for(const side of [-1,1]){
  const z=stairs.z+side*(stairs.width/2+.035);
  beam(world,[stairs.left,stairs.bottom+.78,z],[stairs.right,.78,z],.057,rail);
  for(let i=0;i<8;i++){
   const x=stairs.left+(i+.23)*depth/8,y=stairs.bottom+(x-stairs.left)/depth*-stairs.bottom;
   box(world,x,y+.36,z,.049,.72,.054,rail);
  }
 }
 for(const x of [-10.4,-5.58,1.58,7.8]){
  const post=group(world,x,layout.outdoorGround.y,5.86),id='court-light-'+x;
  lightTarget(post,id,'yard');
  cylinder(post,0,.55,0,.035,.063,1.10,rail,8);
  box(post,0,1.14,0,.19,.20,.17,fixture(0xffc988,1.0,'yard',id));
  box(post,0,1.26,0,.25,.045,.23,rail);
  glow(post,0,.96,0,0xffb26c,4.2,2.75,.07,'yard',id);
 }
 const ground=layout.outdoorGround.y;
 for(const [x,z,size] of [[-12.14,2.36,1.08],[-9.92,3.21,.67],[7.56,4.23,.82],[11.25,5.13,1.12],[13.28,1.51,1.4],[-10.9,-3.7,1.22]]){
  lowTree(x,ground,z,size,[0x33594f,0x476a55,0x687d53]);
 }
 for(const [x,z,size] of [[-8.35,5.65,.47],[-7.65,6.19,.55],[7.01,6.15,.41],[10.95,4.88,.32],[11.7,6.3,.52],[-12.36,4.4,.44]]){
  gardenPlant(world,x,ground+.04,z,size,true);
 }
}
