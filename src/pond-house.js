import {addKoi} from './garden-koi.js';

export const housePond={x:7.48,z:.70,w:2.48,d:2.78};

export function furnishHousePond({world,group,cylinder,gem,mesh,T}){
 const {x,z,w,d}=housePond;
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
