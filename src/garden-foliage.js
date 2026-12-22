// Shared instanced foliage gives individual silhouettes without a draw call per leaf cluster.
export function addGardenPlanting({T,world,pond,inPond,layout,gardenCrossings,insideGarden,random}){
 const batches={shrub:[],stone:[],bloom:[],reed:[]};
 const matrix=new T.Object3D();
 function collect(batch,x,y,z,a,b,c,color,angle=0,lean=0){
  matrix.position.set(x,y,z);
  matrix.scale.set(a,b,c);
  matrix.rotation.set(lean,angle,lean*.43);
  matrix.updateMatrix();
  batches[batch].push({matrix:matrix.matrix.clone(),color});
 }
 function bush(x,z,size,flower=false,base=0){
  const green=[0x3c6251,0x4b6d55,0x58785b,0x647a59,0x384e42];
  for(let i=0;i<7;i++){
   const a=i*2.399,r=(i?size*.48:0),length=size*(.39+random()*.18);
   const px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r,y=base+size*(.26+(i%3)*.10);
   collect('shrub',px,y,pz,length,length*.72,length*.89,green[i%5],a);
   if(flower&&i%2===0)for(let j=0;j<4;j++){
    const az=j*2.39+i;
    collect('bloom',px+Math.cos(az)*length*.52,y+length*.66,pz+Math.sin(az)*length*.51,
     .046,.034,.048,[0xceb6bd,0xdcc5bc,0xb18da5][(j+i)%3],az);
   }
  }
 }
 const inBuilding=(x,z)=>layout.rooms.some(r=>Math.abs(x-r.x)<r.w/2+.20&&Math.abs(z-r.z)<r.d/2+.20);
 const onPath=(x,z)=>layout.outdoorAreas.some(r=>Math.abs(x-r.x)<r.w/2+.14&&Math.abs(z-r.z)<r.d/2+.14);
 function canPlant(x,z){
  return insideGarden(x,z)&&!inPond(x,z)&&!inBuilding(x,z)&&!onPath(x,z)&&
   !gardenCrossings.some(c=>Math.abs(x-c.x)<c.w/2+.36&&Math.abs(z-c.z)<c.d/2+.37);
 }
 for(let i=0;i<pond.length;i++){
  const [ax,az]=pond[i],[bx,bz]=pond[(i+1)%pond.length];
  const dx=bx-ax,dz=bz-az,n=Math.hypot(dx,dz);
  if(n<.06)continue;
  const count=Math.max(1,Math.ceil(n/.38));
  for(let j=0;j<count;j++){
   const offset=(j+.28)/count;
   const x=ax+dx*offset,z=az+dz*offset;
   const rx=-dz/n,rz=dx/n;
   const side=inPond(x+rx*.17,z+rz*.17)?-1:1;
   const px=x+rx*side*.31,pz=z+rz*side*.31;
   if(inBuilding(px,pz)||gardenCrossings.some(c=>Math.abs(x-c.x)<c.w/2+.12&&Math.abs(z-c.z)<c.d/2+.12))continue;
   if(canPlant(px+rx*side*.56,pz+rz*side*.56))bush(px+rx*side*.56,pz+rz*side*.56,.40+random()*.31,(i+j)%4===0);
   const size=.18+random()*.33;
   collect('stone',px,.045,pz,size*1.06,size*.48,size*.82,[0x747a82,0x5b6671,0x626c76][(i+j)%3],random()*6);
   if((i+j)%3!==0)bush(px+rx*side*.25,pz+rz*side*.25,size*.74,(i+j)%5===0);
   if((i+j)%4===0)for(let k=0;k<4;k++){
    const h=.14+random()*.28;
    collect('reed',px+(random()-.5)*.16,h*.46,pz+(random()-.5)*.14,.019,h*.52,.014,0x788951,k*1.5,(k-1)*.22);
   }
  }
 }
 for(const [x,z,size] of [[-8.67,4.43,.72],[-8.52,5.83,.66],[-7.46,6.92,.49],[-6.39,7.07,.59],
  [-4.88,6.85,.63],[-3.93,7.06,.50],[-.57,6.73,.58],[.32,6.57,.51],[1.05,6.44,.58],
  [4.31,6.52,.51],[4.87,6.18,.57],[5.37,6.77,.55],[6.47,7.33,.39],[9.02,7.91,.44],
  [9.19,5.82,.53],[8.92,3.03,.59],[9.30,-.32,.62],[8.79,-4.42,.52],[7.77,-5.81,.69],
  [5.28,-7.59,.72],[2.93,-7.77,.72],[-6.3,-7.43,.61],[-7.9,-5.65,.56],[-8.34,-2.85,.63]]){
  bush(x,z,size,random()<.40);
 }
 const geometries={
  shrub:new T.IcosahedronGeometry(1,1),stone:new T.IcosahedronGeometry(1,0),
  bloom:new T.IcosahedronGeometry(1,0),reed:new T.ConeGeometry(1,2,4),
 };
 for(const [name,instances] of Object.entries(batches)){
  if(!instances.length)continue;
  const material=new T.MeshStandardMaterial({color:0xffffff,flatShading:true,roughness:.85});
  const mesh=new T.InstancedMesh(geometries[name],material,instances.length);
  const color=new T.Color();
  instances.forEach((instance,i)=>{
   mesh.setMatrixAt(i,instance.matrix);
   mesh.setColorAt(i,color.set(instance.color));
  });
  mesh.receiveShadow=true;
  mesh.computeBoundingSphere();
  world.add(mesh);
 }
}

export function addGardenBamboo({T,world,beam,random}){
 const entries=[];
 const orient=new T.Object3D();
 // An asymmetric lance-shaped leaf casts a slender silhouette at this fixed camera angle.
 const leaf=new T.BufferGeometry();
 leaf.setAttribute('position',new T.Float32BufferAttribute([
  0,0,0, -.10,.034,.33, .018,.02,.82,
  0,0,0, .018,.02,.82, .11,-.01,.32,
 ],3));
 leaf.computeVertexNormals();
 function fan(x,y,z,heading,length,color){
  orient.position.set(x,y,z);
  orient.rotation.set(-.36+random()*.73,heading,(random()-.5)*.38);
  orient.scale.set(length,length*.6,length);
  orient.updateMatrix();
  entries.push([orient.matrix.clone(),color]);
 }
 const colors=[0x4f754d,0x587c50,0x6c8855,0x3f6349,0x80905c];
 for(const [cx,cz,count] of [[.87,-6.29,13],[2.92,-7.48,17],[5.13,-7.12,17],[7.0,-6.18,10],[9.62,-5.22,9]]){
  for(let i=0;i<count;i++){
   const x=cx+(random()-.5)*1.13,z=cz+(random()-.5)*.96;
   const h=2.38+random()*2.16,a=random()*6.283,lean=.14+random()*.43;
   const tip=[x+Math.cos(a)*lean,h,z+Math.sin(a)*lean];
   beam(world,[x,-.015,z],tip,.012+random()*.009,i%3?0x677e50:0x7f8e56);
   for(let tier=0;tier<3;tier++){
    const y=h*(.54+tier*.164),az=a+tier*2.38,r=.17+random()*.27;
    const rx=x+Math.cos(a)*lean*y/h,rz=z+Math.sin(a)*lean*y/h;
    const bx=rx+Math.sin(az)*r,bz=rz+Math.cos(az)*r;
    beam(world,[rx,y,rz],[bx,y+.10,bz],.006,0x64774e);
    for(let k=0;k<5;k++)fan(bx,y+.09+(k%2)*.04,bz,az+(k-2)*.43,.23+random()*.26,colors[(i+k+tier)%colors.length]);
   }
  }
 }
 const material=new T.MeshStandardMaterial({color:0xffffff,flatShading:true,side:T.DoubleSide,roughness:.83});
 const bamboo=new T.InstancedMesh(leaf,material,entries.length),color=new T.Color();
 entries.forEach(([matrix,value],i)=>{bamboo.setMatrixAt(i,matrix);bamboo.setColorAt(i,color.set(value));});
 bamboo.receiveShadow=true;bamboo.computeBoundingSphere();world.add(bamboo);
}
