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
