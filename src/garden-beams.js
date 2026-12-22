// Keep each roof's instances with its parent so entering the room can hide the roof.
export function gardenBeams(T){
 const sets=new Map(),up=new T.Vector3(0,1,0);
 const start=new T.Vector3(),end=new T.Vector3(),pose=new T.Object3D();
 function beam(parent,a,b,r,color){
  start.fromArray(a);end.fromArray(b);
  pose.position.addVectors(start,end).multiplyScalar(.5);
  end.sub(start);
  pose.scale.set(r,end.length(),r);
  pose.quaternion.setFromUnitVectors(up,end.normalize());
  pose.updateMatrix();
  if(!sets.has(parent))sets.set(parent,[]);
  sets.get(parent).push([pose.matrix.clone(),color]);
 }
 function finish(){
  const shape=new T.CylinderGeometry(1,1,1,7);
  const wood=new T.MeshLambertMaterial({});
  const tint=new T.Color();
  for(const [parent,parts] of sets){
   const mesh=new T.InstancedMesh(shape,wood,parts.length);
   parts.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,tint.setHex(color));});
   mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);
  }
  sets.clear();
 }
 return {beam,finish};
}
