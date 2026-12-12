import {strict as assert} from 'node:assert'
import {courses,trace} from './courses.js'
import {dimensions} from './profiles.js'
import {cars} from './garage.js'
for(const c of cars){
 const [l,w,h,b,r]=dimensions(c)
 assert(l>b+2*r && w>1.3 && h>2*r)
}
assert.equal(courses.length,21)
for(const c of courses){
 const f=trace(c,false),r=trace(c,true)
 for(const {road,bends} of [f,r]){
 assert(bends.every(([a,b,k],i)=>a>=0&&a<b&&b<c.L&&Math.abs(k)<.04&&(!i||bends[i-1][1]<=a)))
 for(let i=-20;i<=c.L+160;i++){
 const q=road[i],next=road[i+1]
 assert(Object.values(q).every(Number.isFinite))
 assert(Math.abs(Math.hypot(q.x-next.x,q.z-next.z)-1)<1e-8)
 }
 }
 for(let i=0;i<c.L;i++)assert(Math.abs(f.road[i].k+r.road[c.L-1-i].k)<1e-8)
}
console.log('50 car dimensions and 42 route traces passed')
