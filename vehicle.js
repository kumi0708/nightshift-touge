import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

// Horizontal body sections: side elevation y, nose, tail, half width,
// rear elevation y and texture half width.
const sections=[
 [16,1060,1510,.56,12,446],[22,1010,1590,.604,18,470],
 [38,969,1650,.63,36,490],[65,928,1710,.654,70,510],
 [180,758,1960,.735,252,638],[204,719,2020,.762,289,661],
 [210,704,2120,.77,301,662],[218,690,2124,.79,321,679],
 [237,597,2108,.804,360,696],[256,444,2106,.82,386,704],
 [281,279,2120,.837,417,718],[312,120,2130,.85,465,723],
 [338,74,2135,.857,502,727],[369,62,2140,.86,548,731],
 [407,52,2137,.858,605,731],[435,45,2134,.85,648,729],
 [444,24,2152,.857,662,736],[454,9,2164,.874,679,741],
 [478,12,2162,.874,713,739],[522,16,2153,.863,778,720],
 [579,54,2120,.831,835,687],[602,52,2114,.819,853,680],
 [617,58,2103,.804,866,670]]
const Y=y=>(724-y)*.00191,Z=z=>(z-1086)*.00194
const axles=[425,1710]
const colors={pearl:0xe1e2e8,white:0xffffff,silver:0xb2b8bf,red:0xea1722,blue:0x1559d5,navy:0x173265,lime:0x95b997,orange:0xf77a18,yellow:0xffc409,jade:0xa4b2a4,black:0x181821,charcoal:0x53585c}
const bounds=new Map()
function rearUV(map,index){
 if(!bounds.has(index)){
 const canvas=document.createElement('canvas');canvas.width=384;canvas.height=256
 const ctx=canvas.getContext('2d')
 ctx.drawImage(map.image,index%4*384,(index>>2)%4*256,384,256,0,0,384,256)
 const data=ctx.getImageData(0,0,384,256).data
 const widths=[]
 for(let y=0;y<256;y++){
 let x=0
 for(;x<190;x++){
 const p=(384*y+192+x)*4
 if(data[p]>150&&data[p+2]>140&&data[p+1]<85)break
 }
 widths.push(x)
 }
 const top=widths.findIndex(w=>w>65)+3
 bounds.set(index,{top,widths})
 }
 const {top,widths}=bounds.get(index)
 return (v,t)=>{
 const y=top+(v-12)/854*(215-top)
 const w=Math.min(...widths.slice(Math.floor(y)-1,Math.ceil(y)+2))-6
 return [(index%4+(192+t*w)/384)/4,((index>>2)%4+y/256)/4]
 }
}
export function buildVehicle(car,texture,spec){
 const {index,shape}=spec
 const atlas=index<0?null:texture('grid'+(index>>4)+'.png')
 const uvRear=atlas&&rearUV(atlas,index)
 const [width,height,length,deck]={coupe:[1,1,1,0],sport:[1.055,.91,1.03,105],sedan:[1.035,1.05,1.065,195],hatch:[.98,1.06,.94,-54],roadster:[.97,.91,.92,235],mini:[.86,.9,.82,220]}[shape]
 car.scale.set(width,height,length)
 const color=colors[spec.paint]
 const profile=sections.map(([y,f,r,...rest])=>[y,f,r-deck*Math.max(0,Math.min(1,(y-15)/95,(240-y)/55)),...rest])

 const rear=atlas||texture('rear.png'),side=texture('side.png')
 const paint=new T.MeshPhysicalMaterial({color,roughness:.245,metalness:.17,clearcoat:1,side:T.DoubleSide})
 const trim=new T.MeshStandardMaterial({color:0x090b10,roughness:.56,side:T.DoubleSide})
 const glass=new T.MeshPhysicalMaterial({color:0x08121d,metalness:.52,roughness:.09,clearcoat:1,side:T.DoubleSide})
 function surface(map,intensity,roughness){
 return new T.MeshPhysicalMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:intensity,side:T.DoubleSide,roughness,clearcoat:.55,clearcoatRoughness:.19,envMapIntensity:.42})
 }
 const flank=surface(side,.13,.43),hatch=surface(rear,.16,.29),lens=surface(rear,.7,.42),bumper=surface(rear,.08,.72)
 if(atlas){
 const tint=(mat,part)=>{
 mat.customProgramCacheKey=()=>part
 mat.onBeforeCompile=shader=>{
 shader.uniforms.coat={value:new T.Color(color)}
 const plates=[189,193,196,192,193,196,188,194,193,195,186,143,187,131,191,190,
 131,194,131,172,192,142,180,175,182,201,152,183,192,181,179,195,
 174,187,147,187,187,187,172,191,170,167,192,185,191,149,186,168]
 shader.uniforms.plateY={value:1-plates[index]/256}
 shader.fragmentShader='uniform vec3 coat; uniform float plateY;\n'+shader.fragmentShader.replace('#include <map_fragment>', `
 #include <map_fragment>
 vec3 src=diffuseColor.rgb;
 float lum=dot(src,vec3(.299,.587,.114));
 vec2 tile=fract(vMapUv*4.);
 float paintMask=smoothstep(.013,.16,lum);
 ${part==='side'?`
 paintMask*=1.-smoothstep(.62,.66,vMapUv.y);
 paintMask=max(paintMask,.83*(1.-smoothstep(.61,.63,vMapUv.y))*smoothstep(.155,.20,vMapUv.y));
 `:`
 float plate=(1.-smoothstep(.09,.134,abs(tile.x-.5)))*(1.-smoothstep(.07,.093,abs(tile.y-plateY)));
 float bulbs=smoothstep(.16,.33,abs(tile.x-.5))*smoothstep(.18,.39,src.r-src.g)*step(.34,tile.y)*step(tile.y,.675);
 paintMask*=1.-max(plate,bulbs);
 `}
 vec3 lacquer=coat*(.28+.94*lum)+vec3(.26*pow(lum,6.));
 diffuseColor.rgb=mix(src,lacquer,paintMask);
 `).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance*=diffuseColor.rgb;')
 }
 }
 tint(flank,'side')
 for(const m of [hatch,bumper,lens])tint(m,'rear')
 }
 const groups=new Map()
 function quad(mat,a,b,c,d){
 if(!groups.has(mat))groups.set(mat,{xyz:[],uv:[]})
 const {xyz,uv}=groups.get(mat)
 for(const [x,y,z,u=0,v=0] of [a,b,c,a,c,d]){xyz.push(x,y,z);uv.push(u,1-v)}
 }
 function arch(y){
 return y<380?0:Math.sqrt(1-Math.max(0,(554-y)/174)**2)*183+Math.max(0,y-554)*.17
 }
 function spans(y,f,r){
 if(y<=380)return [[f,f+(r-f)/3],[f+(r-f)/3,f+2*(r-f)/3],[f+2*(r-f)/3,r]]
 const [a,b]=axles,h=arch(y)
 return [[f,a-h],[a+h,b-h],[b+h,r]]
 }
 function sidePoint([y,f,r,w],d,j,t){
 const [l,h]=spans(y,f,r)[j],z=l+(h-l)*t
 const flare=Math.max(...axles.map(a=>Math.max(0,1-Math.abs(Math.hypot(z-a,y-555)-191)/48)))*.034
 return [d*(w+flare),Y(y),Z(z),z/2172,y/724]
 }
 function endPoint([y,f,r,w,v,u],t,back){
 const curve=1-t*t
 const uv=back&&uvRear?uvRear(v,t):[(768+t*u)/1536,v/1024]
 return [t*w,Y(y),Z(back?r:f)+(back?1:-1)*(.036*curve+.025*(1-t**10)),...uv]
 }
 for(let i=1;i<profile.length;i++){
 const a=profile[i-1],b=profile[i]
 const n=Math.ceil((b[0]-a[0])/5)
 const row=k=>a.map((v,j)=>v+(b[j]-v)*k/n)
 for(let k=0;k<n;k++){
 const lo=row(k),hi=row(k+1)
 for(const d of [-1,1])for(let j=0;j<3;j++){
 const p=(r,t)=>sidePoint(r,d,j,t/28)
 for(let t=0;t<28;t++)quad(flank,p(lo,t),p(lo,t+1),p(hi,t+1),p(hi,t))
 }
 for(const back of [true,false]){
 const material=back?(a[0]>=435?bumper:a[0]>=281?lens:hatch):(a[0]<218?glass:a[0]<435?paint:trim)
 const p=(r,t)=>endPoint(r,t/20,back)
 for(let t=-20;t<20;t++)quad(material,p(lo,t),p(lo,t+1),p(hi,t+1),p(hi,t))
 }
 }
 }
 const roof=(t,b)=>{const p=endPoint(profile[0],t/20,b);p[1]+=.025*(1-(t/20)**2);return p}
 for(let t=-20;t<20;t++){
 quad(paint,roof(t,0),roof(t+1,0),roof(t+1,1),roof(t,1))
 for(const b of [0,1])quad(paint,roof(t,b),roof(t+1,b),endPoint(profile[0],(t+1)/20,b),endPoint(profile[0],t/20,b))
 }
 for(const [mat,{xyz,uv}] of groups){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals()
 car.add(new T.Mesh(g,mat))
 }
 function add(g,m,x,y,z){
 const o=new T.Mesh(g,m);o.position.set(x,y,z);car.add(o);return o
 }
 add(new RoundedBoxGeometry(1.27,.47,3.92,3,.08),trim,0,.43,0)
 const chrome=new T.MeshStandardMaterial({color:0xddddde,metalness:.92,roughness:.18})
 if([0,2,6,9,10,12,13,17,23,24,26,27,31,33,38,39,41].includes(index)){
 const high=[0,2,9,23,24,26,27,33].includes(index)
 const height=high?1.19:1.085
 const blade=[26,33].includes(index)?trim:paint
 add(new RoundedBoxGeometry(1.57,.043,.174,3,.02),blade,0,height,1.924)
 for(const d of [-1,1]){
 add(new RoundedBoxGeometry(.045,height-.959,.135,3,.02),blade,d*.633,(height+.959)/2,1.918).rotation.x=.19
 }
 }
 const wheels=[]
 for(const d of [-1,1]){
 add(new RoundedBoxGeometry(.165,.109,.135,4,.035),trim,d*.889,.985,-.52)
 add(new RoundedBoxGeometry(.145,.083,.012,3,.006),chrome,d*.889,.986,-.451)
 add(new RoundedBoxGeometry(.16,.042,.066,3,.015),trim,d*.817,.946,-.52)
 for(const axle of axles){
 const z=Z(axle)
 const wheel=add(new T.CylinderGeometry(.321,.321,.224,64),trim,d*.742,.32,z)
 wheel.rotation.z=Math.PI/2
 const geo=new T.CircleGeometry(.316,72),uv=geo.attributes.uv
 for(let i=0;i<uv.count;i++)uv.setXY(i,(axle+(uv.getX(i)-.5)*329)/2172,1-(555-(uv.getY(i)-.5)*329)/724)
 const disc=add(geo,surface(side,.16,.46),d*.856,.32,z)
 disc.rotation.y=d*Math.PI/2
 wheels.push(disc)
 const rim=add(new T.TorusGeometry(.224,.007,8,64),chrome,d*.858,.32,z);rim.rotation.y=Math.PI/2
 const well=add(new T.CylinderGeometry(.356,.356,.105,64),trim,d*.57,.32,z);well.rotation.z=Math.PI/2
 }
 }
 if(!atlas){
 const pipe=add(new T.CylinderGeometry(.059,.059,.255,48,1,true),chrome,-.52,.174,2.02);pipe.rotation.x=Math.PI/2
 add(new T.TorusGeometry(.056,.004,10,48),chrome,-.52,.174,2.15)
 add(new T.CircleGeometry(.055,48),new T.MeshBasicMaterial({color:0x030304}),-.52,.174,2.144)
 }
 return (distance,braking)=>{
 lens.emissiveIntensity=braking?.96:.54
 for(const disc of wheels)disc.rotation.z=-Math.sign(disc.position.x)*distance/.321
 }
}
