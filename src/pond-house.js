import {addKoi} from './garden-koi.js';

export const housePond={x:1.05,z:2.15,w:2.72,d:2.55};

export function furnishHousePond({world,group,cylinder,gem,mesh,T,box,lantern}){
 const {x,z,w,d}=housePond;
 const timber=0x83634e;
 box(world,5.52,.35,-3.81,1.17,.68,.55,timber);
 for(let i=0;i<8;i++)box(world,5.12+i*.109,.83,-3.94,.08,.27,.19,[0x8e5542,0x517161,0x99825d][i%3]);
 box(world,4.56,-.09,1.53,.43,.31,1.13,timber);
 box(world,5.34,-.34,2.53,1.24,.12,.32,0x888682);
 box(world,5.34,-.39,2.80,1.32,.11,.29,0x888682);
 box(world,-3.76,.87,1.58,.76,1.74,.095,0x80604a);
 lantern(5.83,1.27,-3.72,'study');
 lantern(4.04,.88,1.76,'listening');
 box(world,-3.17,.20,-3.38,1.65,.37,1.60,timber);
 box(world,-3.17,.43,-3.38,1.54,.18,1.47,0xafb19b);
 box(world,-3.17,.56,-3.94,1.38,.14,.32,0xd0c5ae);
 box(world,-3.78,.46,.44,.65,.90,1.80,0x66746a);
 box(world,-3.78,.93,.44,.73,.09,1.86,0x9b8e7f);
 box(world,3.28,.34,-3.71,1.34,.68,.54,timber);
 box(world,.99,.18,-2.83,1.10,.34,.58,0x9a754e);
 box(world,2.10,.20,-.48,1.13,.39,.38,timber);
 for(const x of [-1.03,3.92]){
  box(world,x,1.03,.43,.12,2.06,.12,0x604b3e);
  lantern(x,1.53,.37,'yard');
 }
 box(world,1.44,2.05,.43,5.10,.13,.17,0x604b3e);
 box(world,-3.16,-.18,2.48,1.35,.30,.48,0x888682);
 box(world,2.87,-.18,.67,1.18,.34,.39,0x888682);
 box(world,2.88,-.20,1.65,.52,.49,.37,0x737d76);
 box(world,2.56,.045,1.65,.92,.12,.25,0x929b91);
 box(world,2.18,-.055,1.65,.035,.18,.13,0x79babe,false);
 // Keep furniture against walls and the center of each room open.
 const walnut=0x694e40,linen=0xb5a184;
 box(world,1.47,.24,-3.85,2.34,.45,.69,walnut);
 box(world,1.47,.54,-4.12,2.34,.45,.18,0x7c8677);
 for(const px of [.72,1.47,2.22])box(world,px,.48,-3.77,.69,.13,.53,0x84917e);
 box(world,1.24,.021,-3.28,2.58,.023,1.38,0x9e7563,false);
 for(const px of [.17,2.31])box(world,px,.034,-3.28,.055,.011,1.34,0xc2a48b,false);
 box(world,.99,.363,-2.83,1.15,.055,.63,walnut);
 cylinder(world,.76,.413,-2.85,.112,.10,.045,0x767d65,12);
 for(const px of [.73,.93,1.12])cylinder(world,px,.43,-2.69,.031,.025,.047,0xd3b88b,8);
 box(world,-3.17,.53,-3.08,1.52,.075,.86,0x859a90);
 for(const px of [-3.51,-2.82])box(world,px,.57,-3.83,.55,.13,.30,linen);
 box(world,-2.08,.34,-3.96,.39,.67,.42,walnut);
 box(world,-3.80,1.44,-.02,.39,.31,.87,walnut);
 for(const pz of [.09,.44,.77])box(world,-3.435,.48,pz,.038,.27,.27,0x76837a);
 box(world,-3.77,.986,.81,.36,.019,.37,0x485754);
 cylinder(world,-3.76,1.06,.81,.12,.095,.15,0x87705a,10);
 box(world,5.54,.71,-3.81,1.27,.066,.58,walnut);
 box(world,5.35,.762,-3.71,.34,.022,.24,linen);
 box(world,5.52,1.14,-4.02,1.21,.058,.29,walnut);
 box(world,4.56,.07,1.53,.38,.08,1.05,0x9a876d);
 for(const pz of [1.10,1.54,1.98])box(world,4.02,.39,pz,.089,.47,.045,walnut);
 for(const [px,py,pz,room,key] of [
  [-2.08,.93,-3.96,'bed','bedside'],[-3.55,1.60,-4.10,'bed','bed-wall'],
  [.10,1.71,-4.07,'living','sofa-west'],[2.91,1.71,-4.07,'living','sofa-east'],
  [3.62,1.02,-3.69,'living','tea-cabinet'],[-3.55,1.63,.42,'kitchen','counter'],
  [-2.75,1.65,1.75,'kitchen','entry'],[5.72,1.01,-3.71,'study','desk'],
  [5.89,1.08,1.53,'listening','east-wall'],[4.21,.24,2.18,'listening','step'],
 ])lantern(px,py,pz,room,'pond-'+key);
 for(const [px,pz] of [[-.72,1.04],[-.86,3.11],[2.80,3.38],[3.18,1.21]]){
  cylinder(world,px,-.40,pz,.17,.13,.20,0x767364,10);
  for(let i=0;i<5;i++){
   const a=i*2.4;
   const leaf=gem(world,px+Math.cos(a)*.12,-.24+i*.023,pz+Math.sin(a)*.12,.14,i%2?0x637957:0x7c895a);
   leaf.scale.set(1.25,.50,.78);leaf.rotation.y=a;
  }
 }
 const pool=group(world,x,-.473,z);
 const basin=cylinder(pool,0,.10,0,1,1,.20,0x707c79,28);
 basin.scale.set(w/2,1,d/2);
 const water=cylinder(pool,0,.205,0,1,1,.022,new T.MeshBasicMaterial({color:0x35666a}),28);
 water.scale.set(w*.46,1,d*.46);
 for(let i=0;i<23;i++){
  const a=i*2*Math.PI/23;
  const stone=gem(pool,Math.cos(a)*w*.474,.20,Math.sin(a)*d*.474,.18, i%3?0x858780:0x6f7774);
  stone.scale.set(1.15,.65,1);
  stone.rotation.y=a;
 }
 const fishSpace=group(pool,0,.286,0);
 fishSpace.scale.set(.30,.30,.38);
 return addKoi({T,world:fishSpace,group,mesh});
}
