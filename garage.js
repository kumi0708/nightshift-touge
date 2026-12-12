// Driver, manufacturer, car, chassis, layout, texture index, paint, profile, acceleration
const roster=`藤原拓海 Toyota スプリンタートレノ・3ドア AE86 FR -1 pearl coupe 10
高橋啓介 Mazda RX-7 FD3S FR 0 yellow sport 12
高橋涼介 Mazda サバンナRX-7 FC3S FR 1 pearl coupe 11
藤原文太 Subaru インプレッサWRX・STi GC8 4WD 2 blue sedan 12
武内樹 Toyota カローラレビン・SR AE85 FR 3 pearl coupe 8
池谷浩一郎 Nissan シルビア S13 FR 4 lime coupe 9
健二 Nissan 180SX RPS13 FR 5 white coupe 9
中村賢太 Nissan シルビア S14 FR 36 orange coupe 9
史浩 Eunos ロードスター NA6CE FR 14 silver roadster 8
中里毅 Nissan スカイラインGT-R BNR32 4WD 6 black sedan 12
庄司慎吾 Honda シビック・SiR-II EG6 FF 7 red hatch 9
佐藤真子＆沙雪 Nissan シルエイティ RPS13 FR 42 blue coupe 10
須藤京一 Mitsubishi ランサーエボリューションIII CE9A 4WD 9 black sedan 12
岩城清次 Mitsubishi ランサーエボリューションIV CN9A 4WD 10 pearl sedan 11
秋山渉 Toyota カローラレビン・ターボ AE86 FR 11 pearl coupe 11
小柏カイ Toyota MR2 SW20 MR 12 blue sport 10
御木 Toyota セリカGT-FOUR ST205 4WD 13 silver coupe 10
末次トオル Eunos ロードスター NA6CE FR 14 red roadster 9
川井淳郎 Nissan スカイライン・25GTターボ ER34 FR 15 navy sedan 11
二宮大輝 Honda シビックタイプR EK9 FF 16 yellow hatch 10
酒井 Honda インテグラタイプR DC2 FF 17 pearl coupe 10
舘智幸 Honda シビックタイプR・デモカー EK9 FF 18 yellow hatch 11
岩瀬恭子 Mazda RX-7 FD3S FR 22 black sport 11
秋山延彦 Toyota アルテッツァ SXE10 FR 19 white sedan 9
坂本 Suzuki カプチーノ EA11R FR 20 red mini 8
秋山渉 Toyota カローラレビン・スーパーチャージャー AE86 FR 21 pearl coupe 10
会川 Mitsubishi ランサーエボリューションV CP9A 4WD 23 pearl sedan 11
一条 Mitsubishi ランサーエボリューションVI CP9A 4WD 24 pearl sedan 12
城島俊也 Honda S2000 AP1 FR 25 blue roadster 11
星野好造 Nissan スカイラインGT-R BNR34 4WD 26 jade sedan 13
大宮智史 Mazda ロードスターRS NB8C FR 37 orange roadster 10
小早川 Mitsubishi ランサーエボリューションVII CT9A 4WD 27 yellow sedan 12
皆川英雄 Toyota スープラRZ JZA80 FR 31 white sport 13
小柏カイ Toyota MR-S ZZW30 MR 28 silver roadster 10
池田竜次 Nissan フェアレディZ Z33 FR 29 red sport 12
奥山広也 Nissan シルビア S15 FR 30 blue coupe 11
北条豪 Honda NSX NA1 MR 32 red sport 13
北条凛 Nissan スカイラインGT-R BNR32 4WD 33 charcoal sedan 13
乾信司 Toyota スプリンタートレノ・2ドア AE86 FR 34 pearl sedan 9
松本修一 Toyota アルテッツァ SXE10 FR 19 navy sedan 9
佐竹 Mitsubishi ランサーエボリューションIV CN9A 4WD 10 silver sedan 10
野上 Mitsubishi ランサーエボリューションIII CE9A 4WD 41 pearl sedan 10
東京から来た二人 Nissan シルビア S15 FR 46 silver coupe 10
石井 Mazda RX-7 FD3S FR 44 red sport 11
中里毅 Nissan シルビア S13 FR 4 black coupe 9
星野好造 Nissan スカイラインGT-R BNR32 4WD 38 silver sedan 11
星野好造 Nissan スカイラインGT-R BCNR33 4WD 39 black sedan 12
島村栄吉 Nissan スカイラインGT-R BNR32 4WD 38 white sedan 12
藤原文太 Toyota スプリンタートレノ・3ドア AE86 FR 45 pearl coupe 10
藤原拓海 Subaru インプレッサWRX・STi GC8 4WD 2 blue sedan 12`
export const cars=roster.split('\n').map((line,id)=>{
 const [driver,brand,name,code,layout,index,paint,shape,power]=line.split(' ')
 const turn={coupe:1,sport:1.06,roadster:1.14,sedan:.95,hatch:1.09,mini:1.2}[shape]
 const slip={FR:1,FF:.72,MR:1.14,'4WD':.83}[layout]
 return {id,driver,brand,name,code,layout,index:+index,paint,shape,power:+power,turn,slip}
})
export function garage(select,start){
 const el=id=>document.getElementById(id)
 let current=cars[Number(localStorage.nightshiftCar)]||cars[0],filtered=cars
 const list=el('cars'),query=el('search')
 function show(car,move=true){
 current=car
 select(car)
 el('make').textContent=car.brand.toUpperCase()+'   /   '+car.code
 el('model').textContent=car.name
 el('driver').textContent=car.driver
 el('specs').textContent=car.layout+'　 加速 '+Math.round(car.power*100/13)+'　 旋回 '+Math.round(car.turn*100/1.2)+'　 ドリフト '+Math.round(car.slip*100/1.14)
 for(const b of list.children){
 const active=+b.value===car.id
 b.setAttribute('aria-pressed',active)
 if(active&&move)b.scrollIntoView({block:'nearest'})
 }
 }
 function populate(){
 const term=query.value.normalize('NFKC').toLowerCase().replace(/\s/g,'')
 filtered=cars.filter(c=>[c.driver,c.code,c.brand,c.name,c.layout].join('').normalize('NFKC').toLowerCase().includes(term))
 el('total').textContent=filtered.length+' / '+cars.length
 list.replaceChildren(...filtered.map(c=>{
 const btn=document.createElement('button')
 btn.value=c.id;btn.innerHTML='<i>'+String(c.id+1).padStart(2,'0')+'</i><span>'+c.driver+'<small>'+c.brand+' · '+c.name+'</small></span><strong>'+c.code+'</strong>'
 btn.onclick=()=>show(c,false)
 return btn
 }))
 el('go').disabled=!filtered.length
 if(!filtered.length){list.textContent='該当する車がありません';return}
 show(filtered.includes(current)?current:filtered[0])
 }
 function launch(){
 if(!filtered.length)return
 localStorage.nightshiftCar=current.id
 document.body.classList.remove('selecting')
 query.blur();document.activeElement.blur()
 start()
 }
 query.oninput=populate
 el('go').onclick=launch
 el('go').textContent='コースへ　 ››'
 el('choose').onclick=()=>{document.body.classList.add('selecting');query.value='';populate()}
 populate()
 return e=>{
 if(!document.body.classList.contains('selecting')){
 if(e.code==='Escape'||e.code==='KeyC'){el('choose').click();return true}
 return false
 }
 if(e.isComposing||e.target.tagName==='SELECT')return true
 const dir={ArrowDown:1,ArrowUp:-1,ArrowLeft:-1,ArrowRight:1}[e.code]
 if(e.code==='Enter'){e.preventDefault();launch()}
 else if(dir&&filtered.length&&!(e.target===query&&/Left|Right/.test(e.code))){
 e.preventDefault();show(filtered[(filtered.indexOf(current)+dir+filtered.length)%filtered.length])
 }
 return true
 }
}
