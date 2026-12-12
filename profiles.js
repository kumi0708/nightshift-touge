// Side atlas registration: front and rear wheel centers, axle height in pixels,
// tire radius, roof, windshield base, rear glass base, deck height and wing.
const views = [
[158,537,178,52,36,251,585,94,1],[863,1224,176,49,33,950,1280,88,0],
[165,542,422,51,254,216,578,317,2],[849,1226,418,49,272,927,1262,330,0],
[166,518,638,47,497,245,595,545,0],[858,1226,636,48,492,928,1268,546,0],
[165,529,862,50,711,248,531,770,0],[842,1224,856,50,704,910,1256,761,1],
[154,562,1092,47,927,220,635,994,0],[848,1226,1088,49,934,918,1290,990,0],
[156,525,184,48,17,214,577,84,2],[854,1227,185,48,16,903,1275,78,2],
[159,533,413,50,262,224,557,317,1],[859,1243,413,50,257,912,1270,311,2],
[157,535,647,50,491,231,568,546,1],[852,1247,648,48,487,909,1307,547,0],
[163,544,874,48,724,221,584,774,2],[845,1225,870,51,723,942,1282,782,1],
[153,539,1094,51,939,226,600,997,0],[865,1217,1095,50,937,951,1226,994,0],
[157,531,185,51,15,219,575,80,2],[855,1228,184,51,15,905,1267,78,2],
[163,531,424,50,264,269,528,324,0],[849,1221,423,50,261,909,1263,320,2],
[166,533,658,51,496,256,539,559,0],[847,1221,658,51,490,907,1263,553,2],
[179,551,866,54,709,241,574,776,2],[867,1257,870,52,723,924,1247,779,0],
[157,552,1093,51,936,244,561,992,0],[849,1223,1090,50,938,916,1260,994,0],
[155,540,177,49,40,204,544,89,1],[839,1207,182,47,20,913,1244,82,0],
[158,550,412,51,258,229,581,311,1],[839,1206,416,47,256,910,1294,316,0],
[161,536,646,49,488,257,538,551,0],[841,1213,637,49,488,911,1248,549,0],
[145,528,869,51,712,224,589,768,0],[841,1222,866,48,717,910,1257,773,1],
[154,535,1083,50,943,246,578,1000,1],[840,1220,1083,50,937,913,1250,994,0],
[425,1710,555,168,10,690,2010,212,0]
]
// Nominal game dimensions in mm: length, width, height, wheelbase, tire radius.
const sizes={
 AE86:[4180,1625,1335,2400,293],AE85:[4180,1625,1335,2400,288],
 FD3S:[4285,1760,1230,2425,316],FC3S:[4335,1690,1270,2430,309],
 GC8:[4350,1690,1405,2520,315],S13:[4470,1690,1290,2475,306],
 RPS13:[4520,1690,1290,2475,306],S14:[4500,1730,1295,2525,313],
 NA6CE:[3970,1675,1235,2265,291],BNR32:[4545,1755,1340,2615,316],
 EG6:[4070,1695,1350,2570,293],CE9A:[4310,1695,1420,2510,305],
 CN9A:[4330,1690,1415,2510,312],SW20:[4170,1695,1235,2400,301],
 ST205:[4420,1750,1305,2535,313],ER34:[4580,1725,1340,2665,317],
 EK9:[4180,1695,1360,2620,298],DC2:[4380,1695,1320,2570,300],
 SXE10:[4400,1720,1410,2670,316],EA11R:[3295,1395,1185,2060,268],
 CP9A:[4350,1770,1415,2510,317],AP1:[4135,1750,1285,2400,316],
 BNR34:[4600,1785,1360,2665,327],NB8C:[3955,1680,1235,2265,294],
 CT9A:[4455,1770,1450,2625,320],JZA80:[4520,1810,1275,2550,326],
 ZZW30:[3885,1695,1235,2450,303],Z33:[4310,1815,1315,2650,334],
 S15:[4445,1695,1285,2525,316],NA1:[4430,1810,1170,2530,308],
 BCNR33:[4675,1780,1360,2720,323]
}
const slots=[40,0,1,2,33,3,4,5,6,7,8,9,10,11,33,12,13,34,14,15,16,15,17,18,19,33,20,21,22,23,24,25,26,27,28,29,30,7,31,36,11,10,39,38,35,37,32,37,40,2]
const cache=new Map()
export function dimensions(spec){
 const mm=sizes[spec.code].slice()
 if(spec.index===42)mm[0]=4470
 if(spec.index===24)mm[0]=4350
 return mm.map(v=>v/1000)
}
export function shapeFor(spec,texture){
 const slot=slots[spec.id],original=slot===40
 const side=texture(original?'side.png':'side'+Math.floor(slot/10)+'.png')
 if(cache.has(slot))return {...cache.get(slot),side}
 const [f,r,cy,rad,top,cowl,deck,base,wing]=views[slot]
 const [L,W,H,wb,R]=dimensions(spec)
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 const w=canvas.width=side.image.width,h=canvas.height=side.image.height
 ctx.drawImage(side.image,0,0)
 const data=ctx.getImageData(0,0,w,h).data
 const inside=(x,y)=>{
 if(x<0||x>=w||y>=h)return false
 const i=(y*w+x)*4
 return original||!(data[i]>140&&data[i+2]>130&&data[i+1]<105)
 }
 const mid=Math.floor((f+r)*.5),rows=[]
 // Trace the contiguous body only. Detached wings and tires get separate geometry.
 for(let y=top+5;y<cy+Math.round(rad*.42);y++){
 let l=mid,u=mid
 while(l>0&&inside(l-1,y))l--
 while(u<w-1&&inside(u+1,y))u++
 if(original){
 const anchors=[[14,1050,1510],[38,976,1630],[210,709,2004],[237,602,2106],[281,292,2116],[340,78,2124],[420,55,2130],[456,11,2160],[520,22,2151],[610,63,2099],[650,63,2099]]
 const j=anchors.findIndex(a=>a[0]>=y),a=anchors[j-1],b=anchors[j]
 const t=(y-a[0])/(b[0]-a[0]);l=a[1]*(1-t)+b[1]*t;u=a[2]*(1-t)+b[2]*t
 }else if(u-l<100)continue
 if(y<base&&wing)u=Math.min(u,deck-Math.max(0,base-y-2)*1.38)
 if(slot===0&&y<base)u=Math.min(u,deck-(base-y)*2.05)
 if(y<base&&slot===18&&y<948)u=Math.min(u,484)
 if(y>cy-rad*.33){l=Math.min(l,rows.at(-1).l+1);u=Math.max(u,rows.at(-1).u-1)}
 rows.push({y,l:l+3,u:u-3})
 }
 // Keep side paint registered to the photo, but soften stair steps in depth.
 for(const [i,row] of rows.entries()){
 const n=original?9:3,near=rows.slice(Math.max(0,i-n),i+n+1)
 for(const key of ['l','u'])row[key+'Smooth']=near.reduce((v,a)=>v+a[key],0)/near.length
 }
 const nose=Math.min(...rows.map(a=>a.l)),tail=Math.max(...rows.map(a=>a.u))
 const front=-L/2+(L-wb)*(f-nose)/(f-nose+tail-r)
 const Z=x=>x<f?front+(x-f)*(front+L/2-.043)/(f-nose):x>r?front+wb+(x-r)*(L/2-.043-front-wb)/(tail-r):front+(x-f)*wb/(r-f)
 const Y=y=>R+(cy-y)*(H-R-.015)/(cy-rows[0].y)
 const cabin=spec.shape==='hatch'?.82:spec.shape==='sedan'?.77:spec.shape==='roadster'?.705:.728
 for(const [i,p] of rows.entries()){
 const t=Math.min(1,i/(base-rows[0].y))
 p.h=Y(p.y)
 p.width=W/2*(cabin+(1-cabin)*(.3*Math.sqrt(t)+.7*t)*.87-.04*Math.max(0,(R+.1-p.h)/.25))
 }
 const result={rows,Z,Y,w,h,f,r,cy,rad,cowl,deck,base,wing,slot,L,W,H,R,wb}
 cache.set(slot,result)
 return {...result,side}
}
