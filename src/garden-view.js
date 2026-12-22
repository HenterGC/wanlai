// Control points map the existing walkable garden to the approved 1527 × 1030 artwork.
export const gardenImagePoints=[
 ['entry',5.25,5.14,1187,845],
 ['lane',5.28,6.45,1194,960],
 ['entry-turn',3.00,3.80,1073,742],
 ['east-turn',3.40,2.60,1124,651],
 ['east',4.40,.60,1122,557],
 ['north-east',4.40,-1.65,1100,446],
 ['bamboo',4.85,-4.15,1264,237],
 ['living',.73,-4.25,833,346],
 ['north-west',-4.66,-3.61,311,378],
 ['gallery',-4.86,1.51,159,526],
 ['pavilion',-3.87,-.52,351,460],
 ['west-turn',-4.50,3.82,209,602],
 ['south',-.38,4.11,592,735],
];
const width=1527,height=1030;

export function createGardenView(host){
 const artwork=document.createElement('div');
 artwork.className='garden-artwork';
 const picture=document.createElement('img');
 picture.src=document.querySelector('#garden-image').content;
 picture.alt='苏州园林，白墙环池，左侧临水亭，后方水厅和竹庭';
 picture.draggable=false;
 const marker=document.createElement('span');
 marker.className='garden-listener';
 marker.setAttribute('aria-hidden','true');
 artwork.append(picture,marker);
 host.prepend(artwork);

 function frame(){
  const w=Math.min(host.clientWidth,host.clientHeight*width/height);
  const h=w*height/width;
  return {w,h,x:(host.clientWidth-w)/2,y:(host.clientHeight-h)/2};
 }
 function resize(){
  const {w,h,x,y}=frame();
  Object.assign(artwork.style,{width:w+'px',height:h+'px',left:x+'px',top:y+'px'});
 }
 function screen(px,py){
  const {w,h,x,y}=frame();
  return [x+w*px/width,y+h*py/height];
 }
 function showPosition({x,z}){
  let sx=0,sy=0,total=0;
  // Blend corrections over the walk map, with exact alignment at the control points.
  const project=(x,z)=>[698+86*x-29*z,508+26*x+42*z];
  const [px,py]=project(x,z);
  for(const [,gx,gz,u,v] of gardenImagePoints){
   const [baseX,baseY]=project(gx,gz);
   const distance=Math.hypot(x-gx,z-gz);
   const weight=1/Math.max(.00001,distance**3);
   sx+=(u-baseX)*weight;sy+=(v-baseY)*weight;total+=weight;
  }
  marker.style.left=(px+sx/total)/width*100+'%';
  marker.style.top=(py+sy/total)/height*100+'%';
 }
 function hit(event){
  const bounds=host.getBoundingClientRect();
  let best=null,distance=38;
  for(const [id,x,z,u,v] of gardenImagePoints){
   const [sx,sy]=screen(u,v);
   const d=Math.hypot(event.clientX-bounds.left-sx,event.clientY-bounds.top-sy);
   if(d<distance){best={id,x,z};distance=d;}
  }
  return best;
 }
 new ResizeObserver(resize).observe(host);
 resize();
 return {screen,showPosition,hit};
}
