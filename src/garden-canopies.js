// Build folded leaf blades directly on forked twigs, in a single coloured mesh.
export function growCanopies({T,world,beam,random}){
 const positions=[],colors=[];
 const color=new T.Color();
 function blade(x,y,z,a,len,width,drop,tint){
  const dx=Math.cos(a),dz=Math.sin(a);
  const tip=[x+dx*len,y-drop,z+dz*len];
  const mx=x+dx*len*.43,mz=z+dz*len*.43;
  const rib=[mx,y+.035,mz];
  const left=[mx-dz*width,y-drop*.19,mz+dx*width];
  const right=[mx+dz*width,y-drop*.19,mz-dx*width];
  positions.push(x,y,z,...left,...rib,...rib,...left,...tip,x,y,z,...rib,...right,...rib,...tip,...right);
  color.setHex(tint).multiplyScalar(.82+random()*.36);
  for(let i=0;i<12;i++)colors.push(color.r,color.g,color.b);
 }
 const willow=[0x8a985c,0x99a863,0x6f8953,0x778d48];
 for(let i=0;i<96;i++){
  const a=i*2.4,r=.4+1.13*Math.sqrt(random()),h=2.45+random()*.55;
  const start=[3.36+r*.47*Math.cos(a),h-.30,4.85+r*.47*Math.sin(a)];
  const end=[3.36+r*Math.cos(a),h,4.85+r*Math.sin(a)];
  beam(world,start,end,.013,0x716542);
  let prev=end;
  const fall=.59+random()*1.03;
  for(let k=1;k<=12;k++){
   const t=k/12,bow=Math.sin(t*2.25)*.24;
   const p=[end[0]+Math.cos(a)*bow,h-fall*t,end[2]+Math.sin(a)*bow];
   blade(...prev,a,.10,.014,fall/12,willow[i%4]);
   blade(...p,a+(k%2?1:-1)*.77,.13+random()*.09,.033,.18+random()*.1,willow[(i+k)%4]);
   prev=p;
  }
 }
 const pine=[0x426454,0x52745b,0x668060,0x748761];
 const maple=[0x904f43,0xb56353,0xc8715a,0x985144];
 for(const [x,z,h,r,palette] of [[-8.45,-3.8,2.8,1.28,pine],[-2.1,-3.64,2.31,1.05,maple],[-7.91,-2.0,1.85,.82,maple],[7.75,-5.81,2.65,1.0,pine],[-7.31,5.84,2.1,1.30,pine],[5.76,6.61,1.60,.75,pine],[1.62,-4.86,2.30,.98,pine]]){
  const fork=[x+.12,h*.47,z-.07];
  beam(world,[x,0,z],fork,h*.037,0x594840);
  for(let i=0;i<14;i++){
   const a=i*2.399,spread=r*(.43+random()*.57);
   const end=[x+Math.cos(a)*spread,h*(.67+random()*.34),z+Math.sin(a)*spread];
   beam(world,fork,end,.027,0x695344);
   for(let j=0;j<8;j++){
    const b=a+j*2.39,d=r*(.18+random()*.24);
    const px=end[0]+Math.cos(b)*d,py=end[1]+random()*.20,pz=end[2]+Math.sin(b)*d;
    if(j%2===0)beam(world,end,[px,py,pz],.012,0x705949);
    for(let k=0;k<12;k++){
     const angle=k*2.399+b;
     blade(px+Math.cos(angle)*.09,py+random()*.09,pz+Math.sin(angle)*.09,angle,.12+random()*.12,.06,.045,palette[k%4]);
     if(z===5.84&&k%3===0)for(let petal=0;petal<5;petal++)
      blade(px,py+.10,pz,petal*1.257,.084,.031,-.025,0xffdbcf);
    }
   }
  }
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geometry.computeVertexNormals();
 const canopy=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.86}));
 canopy.receiveShadow=true;world.add(canopy);
}
