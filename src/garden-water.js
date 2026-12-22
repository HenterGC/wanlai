// Directional water highlights follow the gaze angle and the lamp switches.
export function configureGardenWater(T,material,reflection){
 const time={value:0},rain={value:0};
 const lights=[
  [-4.6,-2.69,'hall-main','living'],[-6.7,-2.62,'hall-west-path','living'],
  [5.6,.77,'pavilion','pavilion'],[-6.86,1.65,'arch-south','yard'],[1.9,-3.77,'gallery-1','gallery'],
  [4.62,-3.46,'gallery-2','gallery'],[-.55,4.95,'willow','yard'],
 ];
 const spots={value:lights.map(([x,z])=>new T.Vector3(x,z,0))};
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{mirrorMap:{value:reflection.texture},mirrorTransform:{value:reflection.transform},gardenTime:time,gardenRain:rain,gardenSpots:spots});
  shader.vertexShader='uniform mat4 mirrorTransform; varying vec4 mirrorPoint; varying vec2 gardenPosition;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n mirrorPoint=mirrorTransform*modelMatrix*vec4(position,1.0); gardenPosition=(modelMatrix * vec4(position,1.0)).xz;');
  shader.fragmentShader=`uniform sampler2D mirrorMap; varying vec4 mirrorPoint; varying vec2 gardenPosition;
uniform float gardenTime;
uniform float gardenRain;
uniform vec3 gardenSpots[${lights.length}];
float waterNoise(vec2 p){
 return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);
}
`+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 p=gardenPosition;
   vec2 wave=vec2(sin(p.y*8.1+p.x*2.6-gardenTime*1.53),sin(p.x*11.0-p.y*13.1+gardenTime*3.3));
   vec2 reflectedUV=mirrorPoint.xy/mirrorPoint.w*.5+.5;
   reflectedUV+=vec2(wave.x*.0018+wave.y*.001,wave.y*.0025);
   vec3 reflectionColor=texture2D(mirrorMap,clamp(reflectedUV,.001,.999)).rgb;
   outgoingLight=outgoingLight*.66+reflectionColor*vec3(.46,.54,.59);
   float blueGrain=.005+.012*(.5+.5*sin(p.x*1.2+p.y*3.5+wave.x*.8));
   float blueGlints=pow(max(0.,sin(p.y*29.+wave.x*.9)*sin(p.x*5.2+wave.y*.18)),8.)*.023;
   outgoingLight+=vec3(.24,.44,.44)*(blueGrain+blueGlints*(.60+gardenRain*.40));
   float lightTrail=0.;
   for(int i=0;i<${lights.length};i++){
    vec2 q=p-gardenSpots[i].xy;
    float reach=smoothstep(-.31,.15,q.y)*exp(-abs(q.y)*1.05);
    float spread=.16+clamp(q.y,0.,3.)*.18;
    float distance=(q.x+q.y*.17+wave.x*.075)/spread;
    float across=exp(-distance*distance);
    float grain=waterNoise(vec2(floor(p.x*12.+wave.y*.18),floor(p.y*25.)));
    float line=pow(max(0.,sin(q.y*39.+wave.x*2.0)),6.);
    lightTrail+=gardenSpots[i].z*reach*across*(.17+line*1.05+grain*.14);
   }
   outgoingLight+=vec3(1.,.47,.16)*lightTrail;
   #include <opaque_fragment>`);
 };
 return (clock,rainAmount,isLit,warmth)=>{
  time.value=clock;rain.value=rainAmount;
  lights.forEach(([, ,id,room],i)=>{spots.value[i].z=isLit(id,room)?(.28+.66*warmth):0;});
 };
}
