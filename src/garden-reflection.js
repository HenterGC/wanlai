// Capture above-water geometry from the reflected orthographic viewpoint.
export function pondReflection(T,renderer,scene,camera,water){
 const target=new T.WebGLRenderTarget(512,384);
 const view=camera.clone(),direction=new T.Vector3(),aim=new T.Vector3();
 const transform=new T.Matrix4();
 const plane=[new T.Plane(new T.Vector3(0,1,0),-water.position.y-.006)];
 let last=-Infinity;
 function refresh(clock){
  if(clock-last<.65)return;
  last=clock;
  const aspect=(camera.right-camera.left)/(camera.top-camera.bottom);
  target.setSize(640,Math.max(160,Math.min(768,Math.round(640/aspect))));
  view.copy(camera);
  view.position.y=2*water.position.y-camera.position.y;
  camera.getWorldDirection(direction);direction.y*=-1;
  view.up.copy(camera.up);view.up.y*=-1;
  view.lookAt(aim.copy(view.position).add(direction));
  view.updateMatrixWorld();
  transform.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse);
  const previous=renderer.getRenderTarget(),clipping=renderer.clippingPlanes;
  water.visible=false;
  try{
   renderer.clippingPlanes=plane;
   renderer.setRenderTarget(target);
   renderer.render(scene,view);
  }finally{
   renderer.setRenderTarget(previous);renderer.clippingPlanes=clipping;water.visible=true;
  }
 }
 return {texture:target.texture,transform,refresh};
}
