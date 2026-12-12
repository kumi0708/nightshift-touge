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
export function buildVehicle(car,texture){
 const rear=texture('rear.png'),side=texture('side.png')
 const paint=new T.MeshPhysicalMaterial({color:0xe1e2e8,roughness:.245,metalness:.17,clearcoat:1,side:T.DoubleSide})
 const trim=new T.MeshStandardMaterial({color:0x090b10,roughness:.56,side:T.DoubleSide})
 const glass=new T.MeshPhysicalMaterial({color:0x08121d,metalness:.52,roughness:.09,clearcoat:1,side:T.DoubleSide})
 function surface(map,intensity,roughness){
 return new T.MeshPhysicalMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:intensity,side:T.DoubleSide,roughness,clearcoat:.55,clearcoatRoughness:.19,envMapIntensity:.42})
 }
 const flank=surface(side,.13,.43),hatch=surface(rear,.16,.29),lens=surface(rear,.7,.42),bumper=surface(rear,.08,.72)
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
 return [t*w,Y(y),Z(back?r:f)+(back?1:-1)*(.036*curve+.025*(1-t**10)),(768+t*u)/1536,v/1024]
 }
 for(let i=1;i<sections.length;i++){
 const a=sections[i-1],b=sections[i]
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
 const roof=(t,b)=>{const p=endPoint(sections[0],t/20,b);p[1]+=.025*(1-(t/20)**2);return p}
 for(let t=-20;t<20;t++){
 quad(paint,roof(t,0),roof(t+1,0),roof(t+1,1),roof(t,1))
 for(const b of [0,1])quad(paint,roof(t,b),roof(t+1,b),endPoint(sections[0],(t+1)/20,b),endPoint(sections[0],t/20,b))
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
 const pipe=add(new T.CylinderGeometry(.059,.059,.255,48,1,true),chrome,-.52,.174,2.02);pipe.rotation.x=Math.PI/2
 add(new T.TorusGeometry(.056,.004,10,48),chrome,-.52,.174,2.15)
 add(new T.CircleGeometry(.055,48),new T.MeshBasicMaterial({color:0x030304}),-.52,.174,2.144)
 return (distance,braking)=>{
 lens.emissiveIntensity=braking?.96:.54
 for(const disc of wheels)disc.rotation.z=-Math.sign(disc.position.x)*distance/.321
 }
}
