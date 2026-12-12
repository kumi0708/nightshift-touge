import * as T from 'three'
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

import {shapeFor} from './profiles.js'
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
 const {index}=spec
 const atlas=index<0?null:texture('grid'+(index>>4)+'.png')
 const uvRear=atlas&&rearUV(atlas,index)
 const {rows,Z,Y,w,h,f,r,cy,rad,cowl,deck,base,wing,slot,L,W,H,R,wb,side}=shapeFor(spec,texture)
 const color=colors[spec.paint],rear=atlas||texture('rear.png')
 car.userData={L,W,H,rearX:W*.497-.111,rearZ:Z(r),tailY:Y(base)*.78}
 const paint=new T.MeshPhysicalMaterial({color,roughness:.245,metalness:.17,clearcoat:1,side:T.DoubleSide})
 const trim=new T.MeshStandardMaterial({color:0x090b10,roughness:.56,side:T.DoubleSide})
 const glass=new T.MeshPhysicalMaterial({color:0x08121d,metalness:.52,roughness:.09,clearcoat:1,side:T.DoubleSide})
 function surface(map,intensity,roughness){
 const mat=new T.MeshPhysicalMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:intensity,side:T.DoubleSide,roughness,clearcoat:.55,clearcoatRoughness:.19,envMapIntensity:.42})
 if(map===side){
 mat.onBeforeCompile=shader=>{
 shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
 #include <map_fragment>
 vec3 texel=diffuseColor.rgb;
 if(min(texel.r,texel.b)>texel.g*1.5+.045)diffuseColor.rgb=vec3(.012);
 `).replace('#include <emissivemap_fragment>','totalEmissiveRadiance*=diffuseColor.rgb;')
 }
 }
 return mat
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
 float plate=(1.-smoothstep(.09,.134,abs(tile.x-.5)))*(1.-smoothstep(.07,.093,abs(tile.y-plateY)));
 float bulbs=smoothstep(.16,.33,abs(tile.x-.5))*smoothstep(.18,.39,src.r-src.g)*step(.34,tile.y)*step(tile.y,.675);
 paintMask*=1.-max(plate,bulbs);
 vec3 lacquer=coat*(.28+.94*lum)+vec3(.26*pow(lum,6.));
 diffuseColor.rgb=mix(src,lacquer,paintMask);
 `).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance*=diffuseColor.rgb;')
 }
 }

 for(const m of [hatch,bumper,lens])tint(m,'rear')
 }
 const groups=new Map()
 function quad(mat,a,b,c,d){
 if(!groups.has(mat))groups.set(mat,{xyz:[],uv:[]})
 const {xyz,uv}=groups.get(mat)
 for(const [x,y,z,u=0,v=0] of [a,b,c,a,c,d]){xyz.push(x,y,z);uv.push(u,1-v)}
 }
 const axles=[Z(f),Z(r)]
 const cut=R+.022
 const belt=Y(base)
 function point(row,d,z,px){
 const dist=Math.min(...axles.map(a=>Math.hypot(z-a,row.h-R)))
 const swell=Math.max(0,1-Math.abs(dist-cut-.035)/.115)
 const width=row.width+.027*swell+.019*Math.max(0,1-Math.abs(row.h-belt+.13)/.22)
 return [d*width,row.h,z,px/w,row.y/h]
 }
 function strip(row,d,j,t){
 const dy=Math.max(0,row.h-R),gap=Math.sqrt(Math.max(0,cut*cut-dy*dy))
 const srcGap=gap/cut*(rad+1)
 const [a,b]=axles
 const ends=[[Z(row.lSmooth),a-gap,row.l,f-srcGap],[a+gap,b-gap,f+srcGap,r-srcGap],[b+gap,Z(row.uSmooth),r+srcGap,row.u]]
 const [l,u,x,y]=ends[j]
 return point(row,d,l+(u-l)*t,x+(y-x)*t)
 }
 function cap(row,t,back){
 const p=point(row,1,Z(back?row.uSmooth:row.lSmooth),0)
 const lift=row.h>belt?.013:0
 const curve=1-t*t
 const v=row.h>belt?12+290*(H-row.h)/(H-belt):302+561*(belt-row.h)/(belt-rows.at(-1).h)
 if(back&&wing&&row.u<deck-4&&row.h>belt)return [p[0]*t,p[1]+lift*curve,p[2]+.022*curve,0,0]
 const uv=back&&uvRear?uvRear(v,t):[(768+t*(v<302?438+v*.74:710))/1536,v/1024]
 return [p[0]*t,p[1]+lift*curve,p[2]+(back?1:-1)*(.015*curve+.028*(1-t**10)),...uv]
 }
 const soft=[6,19,22,24,27,30,34].includes(slot)
 const roofMat=soft?trim:paint
 for(let i=1;i<rows.length;i++){
 const a=rows[i-1],b=rows[i]
 for(const d of [-1,1]){
 const split=a.h<=R+cut||b.h<=R+cut
 if(split){
 for(let j=0;j<3;j++){
 const n=j===1?22:10
 for(let k=0;k<n;k++)quad(flank,strip(a,d,j,k/n),strip(a,d,j,(k+1)/n),strip(b,d,j,(k+1)/n),strip(b,d,j,k/n))
 }
 }else{
 const pt=(row,t)=>{const x=row.l+(row.u-row.l)*t;return point(row,d,Z(row.lSmooth+(row.uSmooth-row.lSmooth)*t),x)}
 for(let k=0;k<34;k++)quad(flank,pt(a,k/34),pt(a,(k+1)/34),pt(b,(k+1)/34),pt(b,k/34))
 }
 }
 for(const back of [true,false]){
 const mat=back?(a.h>belt?(wing?(a.u<deck-4?glass:paint):hatch):a.h>belt*.52?lens:bumper):(a.l>cowl?glass:a.h>.34?paint:trim)
 for(let k=-16;k<16;k++)quad(mat,cap(a,k/16,back),cap(a,(k+1)/16,back),cap(b,(k+1)/16,back),cap(b,k/16,back))
 }
 }
 const roof=(t,b)=>cap(rows[0],t/16,b)
 for(let t=-16;t<16;t++)quad(roofMat,roof(t,0),roof(t+1,0),roof(t+1,1),roof(t,1))
 for(const [mat,{xyz,uv}] of groups){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));const smooth=mergeVertices(g,.00001);smooth.computeVertexNormals()
 car.add(new T.Mesh(smooth,mat))
 }
 function add(g,m,x,y,z){
 const o=new T.Mesh(g,m);o.position.set(x,y,z);car.add(o);return o
 }
 add(new RoundedBoxGeometry(W*.72,.35,L-.48,3,.06),trim,0,.365,0)
 const chrome=new T.MeshStandardMaterial({color:0xddddde,metalness:.92,roughness:.18})
 if(wing){
 const rise=wing===2?.235:slot===30?.072:.143
 const blade=[23,32].includes(slot)?trim:paint
 const tail=L/2-.198
 add(new RoundedBoxGeometry(W*.88,.045,.155,3,.021),blade,0,belt+rise,tail)
 for(const d of [-1,1]){
 add(new RoundedBoxGeometry(.048,rise+.068,.137,3,.021),blade,d*W*.365,belt+rise/2-.034,tail-.018).rotation.x=.18
 }
 }
 const wheels=[]
 for(const d of [-1,1]){
 const mirror=Z(cowl)+.22
 add(new RoundedBoxGeometry(.175,.094,.126,4,.045),trim,d*W*.524,belt+.042,mirror)
 add(new RoundedBoxGeometry(.138,.071,.012,3,.006),chrome,d*W*.524,belt+.042,mirror+.061)
 add(new RoundedBoxGeometry(.16,.04,.07,3,.014),trim,d*W*.464,belt,mirror)
 for(const axle of [f,r]){
 const z=Z(axle),x=W*.497
 const wheel=add(new T.CylinderGeometry(R,R,.221,64),trim,d*(x-.111),R,z)
 wheel.rotation.z=Math.PI/2
 const geo=new T.CircleGeometry(R*.995,72),uv=geo.attributes.uv
 for(let i=0;i<uv.count;i++)uv.setXY(i,(axle+(uv.getX(i)-.5)*(rad-2)*2)/w,1-(cy-(uv.getY(i)-.5)*(rad-2)*2)/h)
 const disc=add(geo,surface(side,.14,.46),d*x,R,z)
 disc.rotation.y=d*Math.PI/2
 wheels.push(disc)
 const well=add(new T.CylinderGeometry(R,R,.17,48),trim,d*(x-.24),R,z);well.rotation.z=Math.PI/2
 }
 }
 if(!atlas){
 const pipe=add(new T.CylinderGeometry(.052,.052,.38,48,1,true),chrome,-.49,.178,L/2-.15);pipe.rotation.x=Math.PI/2
 add(new T.TorusGeometry(.056,.004,10,48),chrome,-.49,.174,L/2+.06)
 add(new T.CircleGeometry(.055,48),new T.MeshBasicMaterial({color:0x030304}),-.49,.174,L/2+.055)
 }
 return (distance,braking)=>{
 lens.emissiveIntensity=braking?.96:.54
 for(const disc of wheels)disc.rotation.z=-Math.sign(disc.position.x)*distance/R
 }
}
