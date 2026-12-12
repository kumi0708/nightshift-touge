import {skidmarks} from './skidmarks.js'
import {skyShader,updateDawn} from './dawn.js'
import {startCountdown,signalSound,leaveRace,updateSound} from './sound.js'
import {courses,trace} from './courses.js'
import {garage} from './garage.js'
import './garage.css'
import {buildVehicle} from './vehicle.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const $=id=>document.getElementById(id), {sin,cos,PI,abs,min,max}=Math
let seed=74
const rand=()=> (seed=seed*16807%2147483647)/2147483647
const scene=new T.Scene(),camera=new T.PerspectiveCamera(61,1,.1,1400),renderer=new T.WebGLRenderer({antialias:true})
document.body.append(renderer.domElement)
onresize=()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setPixelRatio(min(devicePixelRatio,1.6));renderer.setSize(innerWidth,innerHeight)}
onresize()
scene.fog=new T.FogExp2(0x314563,.009)
const ambient=new T.HemisphereLight(0x98bafa,0x394064,.85)
scene.add(ambient)
const treesTint=new T.Color(),beams=[]
let bulb
const sun=new T.DirectionalLight(0xffd7ae,.65);sun.position.set(4,3,-6);scene.add(sun)
const loader=new T.TextureLoader()
const maps=new Map()
function texture(name,srgb=true){
 const t=maps.get(name)||loader.load(import.meta.env.BASE_URL+name);maps.set(name,t)
 if(srgb)t.colorSpace=T.SRGBColorSpace
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t
}
const valley=texture('valley.png')
valley.mapping=T.EquirectangularReflectionMapping
scene.environment=valley;scene.environmentIntensity=.68
const sky=new T.Mesh(new T.SphereGeometry(950,96,64),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{solar:{value:new T.Vector3()},progress:{value:-1},blue:{value:0},gold:{value:0},day:{value:0},pano:{value:valley},tone:{value:new T.Color()}},
 vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:skyShader}))
sky.renderOrder=-10;scene.add(sky)
const rock=texture('wall.jpg')
const asphalt=texture('diff.jpg'),normal=texture('nor_gl.jpg',false),rough=texture('rough.jpg',false)
const forest=new T.MeshBasicMaterial({map:texture('cedars.png'),color:0x354968,side:T.DoubleSide,alphaTest:.44,alphaToCoverage:true})
const trees=[]
const V=T.Vector3,world=new T.Group();scene.add(world)
let route,road,bends,L,reverse,limit,view=.78
const course=$('course'),direction=$('direction')
for(const c of courses)course.add(new Option(c.region+'　'+c.name,c.id))
course.value=courses[Number(localStorage.routeId)]?.id??0
direction.value=localStorage.reverse==='1'?'1':'0'
function setRoute(){
 route=courses[+course.value];reverse=direction.value==='1';L=route.L
 direction.options[0].text=route.grade?'下り':'順走'
 direction.options[1].text=route.grade?'上り':'逆走'
 localStorage.routeId=route.id;localStorage.reverse=direction.value
 limit=route.width/2-1.35
 ;({road,bends}=trace(route,reverse))
 const desc=direction.selectedOptions[0].text
 $('track').textContent=route.name+' / '+desc
 $('routeInfo').textContent=(L/1000).toFixed(2)+' km　'+bends.length+'カーブ　'+route.note
 const map=$('routeMap'),ctx=map.getContext('2d')
 ctx.clearRect(0,0,map.width,map.height)
 const sample=road.slice(0,L+1),xs=sample.map(p=>p.x),zs=sample.map(p=>p.z)
 const left=min(...xs),bottom=min(...zs),dx=max(...xs)-left,dz=max(...zs)-bottom
 const scale=min(580/dz,96/dx)
 ctx.beginPath()
 for(let i=0;i<=L;i++){
 const {x,z}=road[i],u=300+(bottom+dz/2-z)*scale,v=60+(x-left-dx/2)*scale
 ctx.lineTo(u,v)
 if(i===0||i===L){ctx.fillStyle=i?'#ff4563':'white';ctx.fillRect(u-6,v-6,12,12)}
 }
 ctx.lineJoin='round';ctx.lineWidth=4;ctx.strokeStyle='#ff8093';ctx.stroke()
 world.traverse(o=>{if(o.isMesh){o.geometry.dispose();if(o.material!==forest)o.material.dispose()}})
 world.clear()
 seed=74+route.id
 buildRoad()
 scene.fog.color.set(route.snow?0x9eabc1:0x314563)
 scene.fog.density=route.snow?.015:.008
 treesTint.set(route.snow?0xb3c3df:route.id===6?0xac6941:route.id===17?0x517167:0x354968)
 sky.material.uniforms.tone.value.set(route.snow?0x98b4ce:route.id===6?0xffddba:route.id===11?0x72718a:route.id===12?0xa3bdf0:0xffffff)
}
course.onchange=direction.onchange=setRoute
for(const b of document.querySelectorAll('[data-view]'))b.onclick=()=>{
 view=Number(b.dataset.view)
 for(const c of document.querySelectorAll('[data-view]'))c.setAttribute('aria-pressed',String(b===c))
}
function point(s,w=0,h=0){
 const i=Math.floor(s),p=road[i],t=s-i
 return new V(p.x+sin(p.a)*t+w*cos(p.a),p.y+h+p.slope*t,p.z-cos(p.a)*t+w*sin(p.a))
}
function tunnelStart(){
 return reverse?L-1600:1400
}
function buildRoad(){
 const lateral=route.width/11.2
 const localPoint=(s,w,h)=>point(s,w*lateral,h)
 const batches=new Map()
function mesh(g,c,parent=scene){
 const flat=typeof c==='string'&&c.startsWith('!')
 const m=new T.Mesh(g,flat?new T.MeshBasicMaterial({color:c.slice(1)}):new T.MeshLambertMaterial({color:c}))
 if(parent===scene){if(!batches.has(c))batches.set(c,[]);batches.get(c).push(m)}else parent.add(m)
 return m
}
function box(parent,c,w,h,d,pos,angle=0){
 const m=mesh(new T.BoxGeometry(w,h,d),c,parent);m.position.copy(pos);m.rotation.y=-angle;return m
}
function ribbon(l,r,h,j,c,start=-18,end=L+150,step=2){
 const vs=[],uv=[]
 for(let i=start;i<end;i+=step){
 const u=localPoint(i,l,h),v=localPoint(i,r,j),w=localPoint(i+step,l,h),q=localPoint(i+step,r,j)
 for(const p of [u,v,w,v,q,w]){
 vs.push(...p.toArray());uv.push((p===u||p===w?l:r)/4,(p===u||p===v?i:i+step)/4)
 }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vs,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals()
 const pavement=c===0x393949,paint=h>0&&h<.1
 const mat=new T.MeshStandardMaterial({color:pavement?(route.snow?0xe6eeff:0xb1bac5):c,side:T.DoubleSide,
 map:pavement?(route.snow?null:asphalt):h>=10?rock:null,normalMap:pavement||paint||h>=10?normal:null,
 normalScale:new T.Vector2(.48,.48),roughnessMap:rough,roughness:pavement?(route.snow?.9:.42):.64,metalness:h>.4&&h<1?.68:.05})
 world.add(new T.Mesh(g,mat))
}
ribbon(-5.6,5.6,0,0,0x393949)
if(route.width>7.5)ribbon(-.065,.065,.012,.012,0xffa12c)
for(const d of [-1,1]){
 ribbon(d*5-.08,d*5+.08,.015,.015,0xeeeaf7)
 ribbon(d*5.7-.08,d*5.7+.08,.72,.72,0xabaec0)
 ribbon(d*5.7-.08,d*5.7+.08,.44,.44,0x65677d)
 for(let j=0;j<6;j++){
 const shift=i=>d*(5.7-.065*Math.sin(i*1.57))
 ribbon(shift(j),shift(j+1),.44+j*.047,.44+(j+1)*.047,0xa6adbc)
 }
}
if(route.id===19){
 ribbon(5.6,70,-1,-1,0x395575)
 ribbon(-19,-5.5,1,-.03,0x1d313e)
}else ribbon(-22,-5.5,10,-.03,route.snow?0xdfe6f2:0x91999f)
if(route.tunnel){
 const from=tunnelStart()
 ribbon(-6.4,6.4,6.4,6.4,0x444052,from,from+200)
 for(const d of [-1,1])ribbon(d*6.4,d*6.4,-.3,6.4,0x797583,from,from+200)
}
for(let i=0;i<16;i++)ribbon(-5+i*.625,-5+(i+1)*.625,.02,.02,i%2?0x141522:0xeeeeee,L-1,L,1)
ribbon(5.5,19,-.03,-15,0x22263a)
for(let i=-15;i<L+110;i+=5){
 const {a,k}=road[i]
 for(const d of [-1,1]){
 const b=(w,h,l,y,c)=>box(scene,c,w,h,l,localPoint(i,d*y[0],y[1]),a)
 b(.13,.83,.13,[5.78,.39],0x87899b)
 b(.13,.13,.14,[5.72,.79],'!#ffb645')
 if(k*d<0&&i%15===0){
 b(.94,.85,.1,[5.83,1.39],0xffaa18)
 for(const t of [-1,1])b(.53,.14,.13,[5.83,1.39+t*.16],0x181626).rotateZ(d*t*.72)
 }
 }
 for(let n=0;n<3;n++){
 const off=n===2?10+rand()*6:-10.6-rand()*8
 if(off>0&&(i>L-200||route.id===19||i<110||Math.sin(i/115+route.id)>.2))continue
 const size=10+rand()*10
 const base=point(i+rand()*4,off,off>0?-10:-2)
 for(const angle of [.55,-.88]){
 const m=new T.Mesh(new T.PlaneGeometry(size*.82,size),forest)
 m.position.copy(base);m.position.y+=size*.5;m.rotation.y=-a+angle;m.updateMatrix()
 trees.push(m.geometry.applyMatrix4(m.matrix))
 }
 }
 if(i%40===0){
 box(scene,0x343347,.13,6,.13,localPoint(i,-6,3),a)
 box(scene,0x343347,2.6,.1,.12,localPoint(i,-4.75,6),a)
 box(scene,'!#fff1bf',1,.12,.4,localPoint(i,-3.9,5.9),a)
 }
}
for(const [c,ms] of batches){
 const gs=ms.map(m=>{m.updateMatrix();return m.geometry.applyMatrix4(m.matrix)})
 const m=new T.Mesh(mergeGeometries(gs),ms[0].material);m.material.side=T.DoubleSide;world.add(m)
 if(c==="!#fff1bf")bulb=m.material
}
batches.clear()
while(trees.length)world.add(new T.Mesh(mergeGeometries(trees.splice(0,80)),forest))
}
setRoute()
const car=new T.Group();scene.add(car)
let updateVehicle,spec,selecting=true
const body=new T.Group();car.add(body)
function select(next){
 selecting=true;keys={};reset()
 leaveRace()
 if(spec===next)return
 spec=next
 body.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.dispose()}})
 body.clear()
 updateVehicle=buildVehicle(body,texture,spec)
 for(const l of lights){
 l.position.z=body.userData.L/2+.025
 l.position.y=body.userData.tailY
 }
}
const tex=document.createElement('canvas');tex.width=tex.height=128
const ctx=tex.getContext('2d'),grad=ctx.createRadialGradient(64,64,0,64,64,64)
grad.addColorStop(0,'white');grad.addColorStop(1,'transparent');ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
const glow=new T.CanvasTexture(tex),lights=[]
for(const d of [-1,1]){
 for(const x of [.51,.617]){
 const halo=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xff2409,blending:T.AdditiveBlending,depthWrite:false}))
 halo.position.set(d*x,.755,2.14);halo.scale.set(.59,.37,1);car.add(halo);lights.push(halo)
 }
}
const shadow=new T.Mesh(new T.PlaneGeometry(5.2,8.5),new T.MeshBasicMaterial({map:glow,transparent:true,color:0x000000,depthWrite:false}));shadow.rotation.x=-PI/2;shadow.position.y=.055;car.add(shadow)
for(const d of [-1,1]){
 const beam=new T.SpotLight(0xffefd8,850,55,.46,.72,1.68)
 beams.push(beam)
 beam.position.set(d*.7,.78,-2.15);beam.target.position.set(d*2,-.74,-16);car.add(beam,beam.target)
 const red=new T.PointLight(0xff0710,.78,5);red.position.set(d*.66,.41,2.44);car.add(red)
}
const lamps=Array.from({length:5},()=>{
 const light=new T.PointLight(0xffb366,86,23)
 const halo=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xffb15a,blending:T.AdditiveBlending,depthWrite:false}))
 halo.scale.set(4,4,1);scene.add(light,halo);return {light,halo}
})

const flakes=new T.BufferGeometry()
const snowPos=Float32Array.from({length:1800},()=>Math.random()*32-16)
flakes.setAttribute('position',new T.BufferAttribute(snowPos,3))
const snowfall=new T.Points(flakes,new T.PointsMaterial({size:.048,color:0xe2eeff,transparent:true,opacity:.76,map:glow,depthWrite:false}))
scene.add(snowfall)
const smoke=Array.from({length:36},()=>{const m=new T.Sprite(new T.SpriteMaterial({map:glow,transparent:true,depthWrite:false}));scene.add(m);m.life=0;return m})
let keys={},s,v,u,w,steer,elapsed,score,chain,slide,hit,finished,camA,count=0
const tracks=skidmarks(scene,max(...courses.map(c=>c.L)))
let phase='ready',deadline=0
const launch=$('launch'),signal=$('signal')
function showSignal(n){
 signal.textContent=n||'GO!'
 signal.classList.toggle('green',n===0)
 signal.animate([{transform:'scale(1.35)',opacity:.3},{transform:'scale(1)',opacity:1}],{duration:180})
 signalSound(n)
}
launch.onclick=()=>{
 if(selecting||phase!=='ready')return
 launch.hidden=true
 phase='countdown'
 startCountdown(spec)
 deadline=performance.now()+3000
 showSignal(3)
}
function updateStart(now){
 if(phase==='countdown'){
   const n=max(0,min(3,Math.ceil((deadline-now)/1000)))
   if(n===0)phase='racing'
   if(String(n)!==signal.textContent)showSignal(n)
 }else if(phase==='racing'&&signal.textContent&&now>deadline+850)signal.textContent=''
}
function reset(){
 tracks.clear()
 phase='ready'
 signal.textContent=''
 launch.hidden=false
 s=v=u=steer=elapsed=score=chain=slide=hit=camA=0;w=-min(1.8,limit*.6);finished=false
 for(const m of smoke)m.life=0
}
reset()
function press(k){
 keys[k]=true
 if(k==='KeyR'){leaveRace();reset()}
}
let menuKey
onkeydown=e=>{
 if(e.target.closest?.('#sound')&&($('sound').open||e.code==='Enter')&&['Enter','Space','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Escape'].includes(e.code)){
 if(e.code==='Escape')$('sound').open=false
 return
 }
 if(menuKey?.(e)||selecting)return
 if(e.code==='Enter'&&phase==='ready'&&!e.target.closest?.('button')){
   e.preventDefault()
   if(!e.repeat)launch.click()
   return
 }
 if(!e.repeat)press(e.code)
}
onkeyup=e=>keys[e.code]=false
onblur=()=>{keys={}}
for(const b of document.querySelectorAll('[data-k]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);press(b.dataset.k)}
 b.onlostpointercapture=()=>keys[b.dataset.k]=false
}
const ease=(a,b,r,dt)=>a+(b-a)*(1-Math.exp(-r*dt))
const bestKey=()=>route.id===20&&!reverse?'best':'best-'+route.id+'-'+direction.value
function drive(dt){
 if(finished||selecting||phase!=='racing')return
 const k=road[Math.floor(s)].k,gas=keys.ArrowUp||keys.KeyW,brake=keys.ArrowDown||keys.KeyS
 const dir=Number(!!(keys.ArrowRight||keys.KeyD))-Number(!!(keys.ArrowLeft||keys.KeyA))
 steer=ease(steer,dir,9,dt)
 const drift=keys.Space&&v>8
 v=max(0,min(39+spec.power,v+dt*((gas?spec.power:0)-(brake?19:0)-1.3-v*v*.003-(drift?6:0))))
 slide=ease(slide,drift?steer*spec.slip:0,drift?4:3,dt)
 const grip=(drift?2.1:4.8)*(route.snow?.57:1)
 u=ease(u,min(v*.52,drift?9:8)*steer*spec.turn-k*v*v/(drift?3.2:3.4),grip,dt)
 w+=u*dt;hit=max(0,hit-dt)
 if(abs(w)>limit){
 w=Math.sign(w)*limit;u*=-.18
 if(!hit){v*=.61;hit=.55;chain=0}
 }
 elapsed+=dt
 s=min(L,s+v*dt)
 if(abs(slide)>.24&&v>8&&!hit&&k*slide>0){
 chain+=dt;score+=dt*abs(slide)*v*10*min(4,1+chain*.5)
 }else chain=0
 if(s>=L){finished=true;localStorage[bestKey()]=Math.max(score,Number(localStorage[bestKey()])||0)}
}
function draw(){
 const p=road[Math.floor(s)],yaw=p.a+u*.022+slide*.51
 car.position.copy(point(s,w,.02));car.rotation.set(p.slope*cos(yaw-p.a),-yaw,-p.slope*sin(yaw-p.a)-steer*.012,'YXZ')
 if(!selecting&&!finished&&phase==='racing'){
   const strength=v>7&&!hit?.86*T.MathUtils.smoothstep(abs(slide),.14,.73):0
   tracks.append(s,w,yaw,body.userData,road,route.width,strength)
 }
 updateVehicle(s,keys.ArrowDown||keys.Space||keys.KeyS)
 const back=5.97+v*.021
 camera.position.copy(point(s-back,w*.84,1.5))
 camera.lookAt(car.position.clone().add(new V(sin(camA)*7,.81+(p.slope+.055)*7,-cos(camA)*7)))
 if(selecting){
 const narrow=innerWidth<=760&&!(innerHeight<=510&&innerWidth>innerHeight),aspect=camera.aspect
 const span=body.userData.L*sin(view)+body.userData.W*cos(view)
 const available=narrow?aspect:(innerWidth-min(390,innerWidth*.33))/innerHeight
 const distance=max(narrow?6.6:4.9,span/(available*.91)+cos(view)*1.75)
 const sideSign=distance*sin(view)<route.width*.48?-1:1
 car.position.copy(point(3,0,.018))
 car.rotation.x=road[3].slope
 camera.position.copy(car.position).add(new V(sideSign*sin(view)*distance,1.24+cos(view)*(1.05-road[3].slope*distance),cos(view)*distance))
 camera.lookAt(car.position.clone().add(new V(0,.69,0)))
 camera.setViewOffset(innerWidth,innerHeight,narrow?0:Math.min(390,innerWidth*.33)/2,narrow?innerHeight*.205:-innerHeight*.028,innerWidth,innerHeight)
 }
 updateDawn({uniforms:sky.material.uniforms,progress:selecting?-1:s/L,heading:road[L].a+.28,
   scene,sun,ambient,forest,trees:treesTint,lamps,beams,bulb,snow:route.snow,
   tunnel:route.tunnel&&s>=tunnelStart()&&s<tunnelStart()+200})
 sky.position.copy(camera.position);lamps.forEach(({light,halo},i)=>{
 const pos=(Math.floor(s/40)+i-1)*40
 light.visible=halo.visible=pos>=0&&pos<L+110
 if(light.visible){light.position.copy(point(pos,-3.9*route.width/11.2,5.58));halo.position.copy(point(pos,-3.9*route.width/11.2,5.84))}
 })
 for(const l of lights)l.material.opacity=keys.ArrowDown||keys.Space?1:.27
 if(abs(slide)>.2&&!finished&&v>7){
 const m=smoke[count++%smoke.length];m.position.copy(car.localToWorld(new V(rand()>.5?.88:-.88,.22,1.6)));m.life=1
 }
 renderer.render(scene,camera)
}
const dial=$('dial').getContext('2d'),map=$('map').getContext('2d')
const pad=n=>String(Math.floor(n)).padStart(2,'0')
function ui(){
 const km=Math.round(v*3.6),gear=min(5,1+Math.floor(km/36))
 $('speed').textContent=km;$('gear').textContent=km?gear:'N'
 $('score').textContent=String(Math.floor(score)).padStart(6,'0')
 $('combo').textContent=chain?'DRIFT × '+min(4,1+chain*.5).toFixed(1):''
 $('time').textContent=pad(elapsed/60)+':'+pad(elapsed%60)+'.'+pad(elapsed*100%100)
 $('dist').textContent=((L-s)/1000).toFixed(2)+' KM'
 $('progress').style.width=s/L*100+'%'
 $('msg').textContent=finished?'FINISH　BEST '+Math.floor(localStorage[bestKey()])+'　↻ R':hit?'GUARD RAIL':''
 const next=bends.find(b=>b[1]>s)
 $('turn').textContent=next?(next[2]>0?'↱ RIGHT':'↰ LEFT')+'　'+(next[0]>s?Math.ceil(next[0]-s)+' m':'NOW'):'FINISH'
 dial.clearRect(0,0,500,500)
 for(let i=0;i<=60;i++){
 const a=PI*(.76+i*1.48/60)
 dial.beginPath();dial.arc(250,250,211,a,a+.052)
 dial.strokeStyle=i<=km/3?(i>48?'#ff3454':'white'):i>48?'#b43354':'#ffffff48';dial.lineWidth=i%5?14:27;dial.stroke()
 }
 map.clearRect(0,0,180,156);map.save();map.translate(90,128);map.rotate(-road[Math.floor(s)].a)
 map.lineCap='round';map.lineJoin='round';map.beginPath()
 for(let i=-15;i<=145;i+=2){
 const q=point(s+i).sub(point(s));map.lineTo(q.x*.88,q.z*.88)
 }
 for(const [width,color] of [[10,'#101328aa'],[5,'#fff']]){map.strokeStyle=color;map.lineWidth=width;map.stroke()}
 map.restore();map.beginPath();map.moveTo(90,116);map.lineTo(99,137);map.lineTo(90,133);map.lineTo(81,137);map.closePath();map.fillStyle='#ff3456';map.fill()
 updateSound({progress:s/L,chain,speed:km,gear,slide,steer,hit,finished,snow:route.snow,
  tunnel:route.tunnel&&s>=tunnelStart()&&s<tunnelStart()+200,
  throttle:keys.ArrowUp||keys.KeyW,brake:keys.ArrowDown||keys.KeyS,drift:keys.Space&&v>8})
}
let last=performance.now()
function frame(now){
 const dt=max(0,min(.06,(now-last)/1000));last=now
 if(!selecting)updateStart(now)
 for(let i=0;i<4;i++)drive(dt/4)
 camA=ease(camA,road[Math.floor(s+4)].a+steer*.05,8,dt)
 for(const m of smoke){m.life=max(0,m.life-dt*1.6);m.visible=m.life>0;m.position.y+=dt;m.material.opacity=m.life*.45;m.scale.setScalar(3.4-2.8*m.life)}
 snowfall.visible=route.snow
 if(route.snow){
 snowfall.position.copy(car.position)
 for(let i=1;i<snowPos.length;i+=3){
 snowPos[i]-=dt*2.8
 if(snowPos[i]<-4)snowPos[i]+=18
 }
 flakes.attributes.position.needsUpdate=true
 }
 draw();if(!selecting)ui();requestAnimationFrame(frame)
}
Promise.all(['side','side0','side1','side2','side3','grid0','grid1','grid2'].map(async n=>{
 const path=n+'.png'
 const map=await loader.loadAsync(import.meta.env.BASE_URL+path)
 maps.set(path,map)
})).then(()=>{
 menuKey=garage(select,()=>{keys={};reset();camera.clearViewOffset();selecting=false})
 requestAnimationFrame(frame)
}).catch(e=>{$('cars').textContent='読み込みに失敗しました。再読み込みしてください。';console.error(e)})
