import * as T from 'three'

// Each row spans both contact patches. Only connect rows within the same slide.
export function skidmarks(scene,length){
 const spacing=.35,rows=Math.ceil(length/spacing)+2
 const geometry=new T.BufferGeometry()
 const attribute=(size)=>new T.BufferAttribute(new Float32Array(rows*4*size),size).setUsage(T.DynamicDrawUsage)
 const positions=attribute(3),uv=attribute(2),colors=attribute(4)
 const indices=new T.BufferAttribute(new Uint16Array(rows*12),1).setUsage(T.DynamicDrawUsage)
 geometry.setAttribute('position',positions)
 geometry.setAttribute('uv',uv)
 geometry.setAttribute('color',colors)
 geometry.setIndex(indices)
 const canvas=document.createElement('canvas')
 canvas.width=64;canvas.height=128
 const ctx=canvas.getContext('2d')
 for(let x=0;x<64;x++){
   const edge=Math.min(1,x/6,(63-x)/6)
   const tread=[14,30,47].includes(x)?.38:.8+.2*Math.random()
   for(let y=0;y<128;y++){
     ctx.globalAlpha=edge*tread*(.68+.32*Math.random())
     ctx.fillRect(x,y,1,1)
   }
 }
 const map=new T.CanvasTexture(canvas)
 map.wrapT=T.RepeatWrapping
 const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({
   map,vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,
   polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
 }))
 mesh.frustumCulled=false
 mesh.renderOrder=-1
 scene.add(mesh)
 let row,count,last,linked
 function clear(){
   row=count=0;last=-Infinity;linked=false
   geometry.setDrawRange(0,0)
 }
 clear()
 function append(s,w,angle,vehicle,road,width,strength){
   if(!strength&&!linked)return
   if(s-last<spacing)return
   const origin=road[Math.floor(s)],turn=angle-origin.a
   for(let i=0;i<4;i++){
     const x=(i<2?-1:1)*vehicle.rearX+(i%2?1:-1)*.111
     const z=vehicle.rearZ
     const distance=s-x*Math.sin(turn)-z*Math.cos(turn)
     const offset=T.MathUtils.clamp(w+x*Math.cos(turn)-z*Math.sin(turn),-width/2,width/2)
     const j=Math.floor(distance),p=road[j],t=distance-j
     positions.setXYZ(row*4+i,p.x+Math.sin(p.a)*t+offset*Math.cos(p.a),
       p.y+p.slope*t+.021,p.z-Math.cos(p.a)*t+offset*Math.sin(p.a))
     uv.setXY(row*4+i,i%2,s/.6)
     colors.setXYZW(row*4+i,1,1,1,linked?strength:0)
   }
   for(const a of [positions,uv,colors]){
     a.addUpdateRange(row*4*a.itemSize,4*a.itemSize)
     a.needsUpdate=true
   }
   if(linked){
     const a=(row-1)*4
     indices.array.set([a,a+1,a+4,a+1,a+5,a+4,a+2,a+3,a+6,a+3,a+7,a+6],count)
     indices.addUpdateRange(count,12)
     indices.needsUpdate=true
     count+=12
     geometry.setDrawRange(0,count)
   }
   row++;last=s;linked=strength>0
 }
 return {clear,append}
}
