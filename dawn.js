import {Color,MathUtils} from 'three'

export const skyShader=`
uniform sampler2D pano;
uniform vec3 tone,solar;
uniform float progress,blue,gold,day;
varying vec3 v;
void main(){
 vec3 d=normalize(v);
 float u=atan(d.x,-d.z)/3.141593+.39;
 vec2 uv=vec2(1.-abs(mod(u,2.)-1.),clamp(asin(d.y)*1.08+.29,.01,.995));
 vec3 photo=texture2D(pano,uv).rgb;
 vec3 col=photo*tone;
 if(progress>=0.){
   float lum=dot(photo,vec3(.21,.72,.07));
   float air=smoothstep(.41,.55,uv.y);
   float h=smoothstep(.12,.78,d.y);
   float dist=length(d-solar);
   float glow=exp(-dist*3.);
   vec3 night=vec3(.015,.037,.093)*(1.-.84*h);
   vec2 grid=vec2(u*185.,asin(d.y)*59.);
   float seed=fract(sin(dot(floor(grid),vec2(73.4,113.7)))*4375.1);
   float star=length(fract(grid)-vec2(.25+.5*fract(seed*47.),.25+.5*fract(seed*13.)));
   night+=step(.94,seed)*(1.-smoothstep(.01,.097,star))*.42*(1.-blue)*h;
   vec3 dawn=mix(vec3(.19,.31,.58),vec3(.026,.084,.26),h);
   vec3 sky=mix(night,dawn,blue);
   sky=mix(sky,mix(vec3(.92,.37,.23),vec3(.17,.21,.47),h),gold);
   sky=mix(sky,mix(vec3(.88,.59,.34),vec3(.15,.46,.87),h),day);
   sky*=.81+min(.51,lum*2.);
   sky+=vec3(1.,.42,.15)*gold*(glow*.44+exp(-dist*23.)*.68);
   float disk=1.-smoothstep(.023,.026,dist);
   sky=mix(sky,vec3(1.,.99,.87),disk*smoothstep(.71,.83,progress));
   vec3 land=photo*mix(vec3(.19,.31,.55),vec3(1.35,1.12,.89),day);
   float ridge=smoothstep(.39,.47,uv.y);
   land=mix(land,vec3(.23,.46,.85)*lum,ridge*(1.-blue));
   land+=photo*smoothstep(.08,.44,lum)*(1.-day)*(1.-ridge);
   land=mix(land,min(land,vec3(.14,.145,.17)),day*(1.-ridge));
   land+=vec3(.047,.085,.16)*blue+vec3(.21,.135,.072)*gold*(.45+glow);
   col=mix(land,sky,air)*mix(tone,vec3(1.),.72);
 }
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
}`

const color=new Color()
export function updateDawn({uniforms,progress,heading,scene,sun,ambient,forest,trees,lamps,beams,bulb,snow,tunnel}){
 const menu=progress<0
 const fade=(a,b)=>MathUtils.smoothstep(progress,a,b)
 const blue=fade(.12,.62),gold=fade(.51,.8),day=fade(.76,1)
 const light=.32*blue+.25*gold+.43*day
 uniforms.progress.value=progress
 uniforms.blue.value=blue
 uniforms.gold.value=gold
 uniforms.day.value=day
 const dir=uniforms.solar.value.set(Math.sin(heading),.065+.167*fade(.61,1),-Math.cos(heading)).normalize()
 sun.position.copy(dir)
 if(menu)sun.position.set(4,3,-6)
 sun.intensity=menu?.65:.28+.36*blue+1.05*gold+.38*day
 sun.color.set(menu?0xffd7ae:0x8cafff).lerp(color.set(0xff9959),gold).lerp(color.set(0xffdfab),day)
 ambient.intensity=menu?.85:.62+1.76*light
 ambient.color.set(menu?0x98bafa:0x749aff).lerp(color.set(0xd6eaff),light)
 ambient.groundColor.set(0x394064).lerp(color.set(0x95877d),light)
 scene.environmentIntensity=menu?.68:.39+light*.91
 scene.fog.color.set(menu?(snow?0x9eabc1:0x314563):0x112343)
   .lerp(color.set(0x5677a2),blue).lerp(color.set(0xc08477),gold).lerp(color.set(snow?0xffeee3:0xe6ccab),day)
 scene.fog.density=(snow?.015:.008)*(1+.29*gold-.36*day)
 forest.color.copy(trees)
 if(!menu)forest.color.multiplyScalar(.47).lerp(trees,blue).lerp(color.set(snow?0xfff6ef:0xf3d8aa),light*.84)
 const power=1-fade(.58,.94)
 for(const {light,halo} of lamps){
   light.intensity=86*power
   halo.material.opacity=power
 }
 if(bulb)bulb.color.set(0xfff1bf).lerp(color.set(0x989496),1-power)
 for(const beam of beams)beam.intensity=850*(tunnel?1:.14+.86*power)
}
