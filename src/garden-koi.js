// The loop keeps the entire school in the open pool, away from the stone ledge and deck.
export function addKoi({T,world,group,mesh}){
 const bodyGeometry=new T.SphereGeometry(1,10,7);
 const paint=color=>new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.17,roughness:.72});
 const cream=paint(0xffe3c0),orange=paint(0xf37a42),vermillion=paint(0xd95034),gold=paint(0xf6b04f),ink=paint(0x382e32);
 const finGeometry=new T.BufferGeometry();
 finGeometry.setAttribute('position',new T.Float32BufferAttribute([
  0,0,0, -.124,0,-.182, 0,0,-.126,
  0,0,0, 0,0,-.126, .124,0,-.182,
 ],3));
 finGeometry.computeVertexNormals();
 const fins=paint(0xebaa87);fins.side=T.DoubleSide;

 const school=[[cream,vermillion],[gold,orange],[cream,orange],[orange,cream],[cream,ink],[gold,cream]].map(([base,spot],index)=>{
  const fish=group(world);
  fish.scale.setScalar([1,.81,.93,.73,.84,.68][index]);
  const oval=(parent,x,y,z,sx,sy,sz,material)=>{
   const part=mesh(parent,bodyGeometry,material,x,y,z,false);part.scale.set(sx,sy,sz);return part;
  };
  oval(fish,0,0,.02,.080,.043,.222,base);
  oval(fish,index%2?.027:-.022,.033,.10,.043,.012,.065,spot);
  oval(fish,.016,.039,-.041,.052,.010,.049,spot);
  oval(fish,-.025,.024,-.116,.031,.012,.037,spot);
  for(const side of [-1,1]){
   oval(fish,side*.055,.019,.146,.011,.011,.011,ink);
   const fin=oval(fish,side*.078,-.007,.014,.049,.009,.074,fins);
   fin.rotation.y=side*.53;
  }
  const tail=group(fish,0,.005,-.158);
  mesh(tail,finGeometry,fins,0,0,0,false);
  return {fish,tail};
 });
 return clock=>{
  school.forEach(({fish,tail},i)=>{
   const angle=clock*(.23+i*.016)+i*2.399;
   const direction=i%2?-1:1;
   const a=angle*direction;
   const xRadius=2.14+(i%3)*.43,zRadius=1.28+(i%4)*.38;
   fish.position.set(xRadius*Math.cos(a)-.12,-.159+Math.sin(clock*1.3+i)*.018,zRadius*Math.sin(a)+.30);
   fish.rotation.y=Math.atan2(-xRadius*Math.sin(a)*direction,zRadius*Math.cos(a)*direction)+.055*Math.sin(clock*6+i);
   tail.rotation.y=Math.sin(clock*(6.1+i*.3)+i)*.58;
  });
 };
}
