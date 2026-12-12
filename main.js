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
scene.add(new T.HemisphereLight(0x98bafa,0x394064,.85))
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
 side:T.BackSide,depthWrite:false,uniforms:{pano:{value:valley}},
 vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform sampler2D pano;varying vec3 v;void main(){
 vec3 d=normalize(v);
 float u=atan(d.x,-d.z)/3.141593+.39;
 vec2 uv=vec2(1.-abs(mod(u,2.)-1.),clamp(asin(d.y)*1.08+.29,.01,.995));
 gl_FragColor=texture2D(pano,uv);
 #include <colorspace_fragment>
 }`}))
sky.renderOrder=-10;scene.add(sky)
const rock=texture('wall.jpg')
const asphalt=texture('diff.jpg'),normal=texture('nor_gl.jpg',false),rough=texture('rough.jpg',false)
const forest=new T.MeshBasicMaterial({map:texture('cedars.png'),color:0x354968,side:T.DoubleSide,alphaTest:.44,alphaToCoverage:true})
const trees=[]
const V=T.Vector3, road=[],L=2400
let x=0,z=0,a=0
const bends=[[30,104,-.016],[145,238,.024],[280,390,-.022],[440,530,.021],[570,620,-.015],[674,750,-.018],[793,900,.022],[950,1036,-.026],[1080,1160,.022],[1200,1290,-.013],[1350,1420,.021],[1460,1550,-.027],[1600,1700,.023],[1750,1840,-.02],[1890,1970,.023],[2010,2100,-.025],[2150,2250,.021],[2270,2340,-.016]]
for(let i=-20;i<=L+160;i++){
 const k=bends.find(([s,e])=>i>=s&&i<e)?.[2]||0
 road[i]={x,z,a,k};a+=k;x+=sin(a);z-=cos(a)
}
function point(s,w=0,h=0){
 const i=Math.floor(s),p=road[i],t=s-i
 return new V(p.x+sin(p.a)*t+w*cos(p.a),h-.055*s,p.z-cos(p.a)*t+w*sin(p.a))
}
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
 const u=point(i,l,h),v=point(i,r,j),w=point(i+step,l,h),q=point(i+step,r,j)
 for(const p of [u,v,w,v,q,w]){
 vs.push(...p.toArray());uv.push((p===u||p===w?l:r)/4,(p===u||p===v?i:i+step)/4)
 }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vs,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals()
 const pavement=c===0x393949,paint=h>0&&h<.1
 const mat=new T.MeshStandardMaterial({color:pavement?0xb1bac5:c,side:T.DoubleSide,
 map:pavement?asphalt:h>=10?rock:null,normalMap:pavement||paint||h>=10?normal:null,
 normalScale:new T.Vector2(.48,.48),roughnessMap:rough,roughness:pavement?.42:.64,metalness:h>.4&&h<1?.68:.05})
 scene.add(new T.Mesh(g,mat))
}
ribbon(-5.6,5.6,0,0,0x393949)
ribbon(-.065,.065,.012,.012,0xffa12c)
for(const d of [-1,1]){
 ribbon(d*5-.08,d*5+.08,.015,.015,0xeeeaf7)
 ribbon(d*5.7-.08,d*5.7+.08,.72,.72,0xabaec0)
 ribbon(d*5.7-.08,d*5.7+.08,.44,.44,0x65677d)
 for(let j=0;j<6;j++){
 const shift=i=>d*(5.7-.065*Math.sin(i*1.57))
 ribbon(shift(j),shift(j+1),.44+j*.047,.44+(j+1)*.047,0xa6adbc)
 }
}
ribbon(-22,-5.5,10,-.03,0x91999f)
ribbon(5.5,19,-.03,-15,0x22263a)
for(let i=-15;i<L+110;i+=5){
 const {a,k}=road[i]
 for(const d of [-1,1]){
 const b=(w,h,l,y,c)=>box(scene,c,w,h,l,point(i,d*y[0],y[1]),a)
 b(.13,.83,.13,[5.78,.39],0x87899b)
 b(.13,.13,.14,[5.72,.79],'!#ffb645')
 if(k*d<0&&i%15===0){
 b(.94,.85,.1,[5.83,1.39],0xffaa18)
 for(const t of [-1,1])b(.53,.14,.13,[5.83,1.39+t*.16],0x181626).rotateZ(d*t*.72)
 }
 }
 for(let n=0;n<3;n++){
 const off=n===2?10+rand()*6:-10.6-rand()*8
 if(off>0&&i<110)continue
 const size=10+rand()*10
 const base=point(i+rand()*4,off,off>0?-10:-2)
 for(const angle of [.55,-.88]){
 const m=new T.Mesh(new T.PlaneGeometry(size*.82,size),forest)
 m.position.copy(base);m.position.y+=size*.5;m.rotation.y=-a+angle;m.updateMatrix()
 trees.push(m.geometry.applyMatrix4(m.matrix))
 }
 }
 if(i%40===0){
 box(scene,0x343347,.13,6,.13,point(i,-6,3),a)
 box(scene,0x343347,2.6,.1,.12,point(i,-4.75,6),a)
 box(scene,'!#fff1bf',1,.12,.4,point(i,-3.9,5.9),a)
 }
}
for(const [c,ms] of batches){
 const gs=ms.map(m=>{m.updateMatrix();return m.geometry.applyMatrix4(m.matrix)})
 const m=new T.Mesh(mergeGeometries(gs),ms[0].material);m.material.side=T.DoubleSide;scene.add(m)
}
batches.clear()
while(trees.length)scene.add(new T.Mesh(mergeGeometries(trees.splice(0,80)),forest))
const car=new T.Group();scene.add(car)
let updateVehicle,spec,selecting=true
const body=new T.Group();car.add(body)
function select(next){
 selecting=true;keys={};reset()
 if(gain)gain.gain.value=0
 if(spec===next)return
 spec=next
 body.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.dispose()}})
 body.clear()
 updateVehicle=buildVehicle(body,texture,spec)
 for(const l of lights){
 l.position.z=2.14*body.scale.z
 l.position.y=.755*body.scale.y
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
 beam.position.set(d*.7,.78,-2.15);beam.target.position.set(d*2,-.74,-16);car.add(beam,beam.target)
 const red=new T.PointLight(0xff0710,.78,5);red.position.set(d*.66,.41,2.44);car.add(red)
}
const lamps=Array.from({length:5},()=>{
 const light=new T.PointLight(0xffb366,86,23)
 const halo=new T.Sprite(new T.SpriteMaterial({map:glow,color:0xffb15a,blending:T.AdditiveBlending,depthWrite:false}))
 halo.scale.set(4,4,1);scene.add(light,halo);return {light,halo}
})

const smoke=Array.from({length:36},()=>{const m=new T.Sprite(new T.SpriteMaterial({map:glow,transparent:true,depthWrite:false}));scene.add(m);m.life=0;return m})
let keys={},s,v,u,w,steer,elapsed,score,chain,slide,hit,finished,camA,count=0
function reset(){
 s=v=u=steer=elapsed=score=chain=slide=hit=camA=0;w=-1.8;finished=false
 for(const m of smoke)m.life=0
}
reset()
let audio,osc,gain
function press(k){
 if(!audio){audio=new AudioContext();osc=audio.createOscillator();gain=audio.createGain();gain.gain.value=0;osc.type='triangle';osc.connect(gain).connect(audio.destination);osc.start()}
 keys[k]=true;if(k==='KeyR')reset()
}
let menuKey
onkeydown=e=>{if(menuKey?.(e)||selecting)return;if(!e.repeat)press(e.code)}
onkeyup=e=>keys[e.code]=false
onblur=()=>{keys={};if(gain)gain.gain.value=0}
for(const b of document.querySelectorAll('[data-k]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);press(b.dataset.k)}
 b.onlostpointercapture=()=>keys[b.dataset.k]=false
}
const ease=(a,b,r,dt)=>a+(b-a)*(1-Math.exp(-r*dt))
function drive(dt){
 if(finished||selecting)return
 const k=road[Math.floor(s)].k,gas=keys.ArrowUp||keys.KeyW,brake=keys.ArrowDown||keys.KeyS
 const dir=Number(!!(keys.ArrowRight||keys.KeyD))-Number(!!(keys.ArrowLeft||keys.KeyA))
 steer=ease(steer,dir,9,dt)
 const drift=keys.Space&&v>8
 v=max(0,min(39+spec.power,v+dt*((gas?spec.power:0)-(brake?19:0)-1.3-v*v*.003-(drift?6:0))))
 slide=ease(slide,drift?steer*spec.slip:0,drift?4:3,dt)
 const grip=drift?2.1:4.8
 u=ease(u,min(v*.52,drift?9:8)*steer*spec.turn-k*v*v/(drift?3.2:3.4),grip,dt)
 w+=u*dt;hit=max(0,hit-dt)
 if(abs(w)>4.25){
 w=Math.sign(w)*4.25;u*=-.18
 if(!hit){v*=.61;hit=.55;chain=0}
 }
 if(v>0||elapsed)elapsed+=dt
 s=min(L,s+v*dt)
 if(abs(slide)>.24&&v>8&&!hit&&k*slide>0){
 chain+=dt;score+=dt*abs(slide)*v*10*min(4,1+chain*.5)
 }else chain=0
 if(s>=L){finished=true;localStorage.best=Math.max(score,Number(localStorage.best)||0)}
}
function draw(){
 const p=road[Math.floor(s)],yaw=p.a+u*.022+slide*.51
 car.position.copy(point(s,w,.02));car.rotation.set(-.055,-yaw,-steer*.028,'YXZ')
 updateVehicle(s,keys.ArrowDown||keys.Space||keys.KeyS)
 const back=5.97+v*.021
 camera.position.copy(car.position).add(new V(-sin(camA)*back,1.83,cos(camA)*back))
 camera.lookAt(car.position.clone().add(new V(sin(camA)*7,.81,-cos(camA)*7)))
 if(selecting){
 const narrow=innerWidth<=760&&!(innerHeight<=510&&innerWidth>innerHeight),aspect=camera.aspect
 const distance=narrow?Math.max(5.3,2.48+2.32/aspect):Math.max(5.25,2.55+3.22/aspect)
 camera.position.copy(car.position).add(new V(0,1.41,distance))
 camera.lookAt(car.position.clone().add(new V(0,.69,0)))
 camera.setViewOffset(innerWidth,innerHeight,narrow?0:Math.min(390,innerWidth*.33)/2,narrow?innerHeight*.205:-innerHeight*.028,innerWidth,innerHeight)
 }
 sky.position.copy(camera.position);lamps.forEach(({light,halo},i)=>{
 const pos=(Math.floor(s/40)+i-1)*40
 light.visible=halo.visible=pos>=0&&pos<L+110
 if(light.visible){light.position.copy(point(pos,-3.9,5.58));halo.position.copy(point(pos,-3.9,5.84))}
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
 $('msg').textContent=finished?'FINISH　BEST '+Math.floor(localStorage.best)+'　↻ R':hit?'GUARD RAIL':''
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
 if(audio){gain.gain.value=v&&!finished&&document.hasFocus()?.055:0;osc.frequency.setTargetAtTime(50+v*2+(km%36)*2.7,audio.currentTime,.06)}
}
let last=performance.now()
function frame(now){
 const dt=max(0,min(.06,(now-last)/1000));last=now
 for(let i=0;i<4;i++)drive(dt/4)
 camA=ease(camA,road[Math.floor(s+4)].a+steer*.05,8,dt)
 for(const m of smoke){m.life=max(0,m.life-dt*1.6);m.visible=m.life>0;m.position.y+=dt;m.material.opacity=m.life*.45;m.scale.setScalar(3.4-2.8*m.life)}
 draw();if(!selecting)ui();requestAnimationFrame(frame)
}
Promise.all([0,1,2].map(async n=>{
 const path='grid'+n+'.png'
 const map=await loader.loadAsync(import.meta.env.BASE_URL+path)
 maps.set(path,map)
})).then(()=>{
 menuKey=garage(select,()=>{keys={};reset();camera.clearViewOffset();selecting=false})
 requestAnimationFrame(frame)
}).catch(e=>{$('cars').textContent='読み込みに失敗しました。再読み込みしてください。';console.error(e)})
