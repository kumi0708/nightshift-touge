// All effect voices run on one Web Audio clock. No audio starts before a gesture.
const clamp=x=>Math.max(0,Math.min(1,x))
const $=id=>document.getElementById(id)
const controls=['music','motor','tires']
const levels={music:.52,motor:.72,tires:.64}
const storage='nightshift.audio.'
const song=new URL('slipstream.mp3?mix=2',document.baseURI)
let download,drums,percussion
const drumSong=new URL('slipstream-drums.mp3',document.baseURI)
function fetchTrack(){
 if(!download)download=fetch(song,{priority:'low'}).then(r=>{
  if(!r.ok)throw Error('BGM '+r.status)
  return r.arrayBuffer()
 }).catch(error=>{download=null;throw error})
 return download
}
window.addEventListener('load',()=>fetchTrack().catch(()=>{}),{once:true})
let counting=false
let ctx,master,mix,active=false,muted=localStorage[storage+'mute']==='1'
let bgm,track,loading,drive,road,skid,noise,exhaust,air,whine
let spec,previousGear=0,cutUntil=0,wasHit=false,done=false
let profile,rumble,wind,skidPan,reflections,enginePan
const profiles={
 FD3S:'rotor',FC3S:'rotor',GC8:'boxer',EA11R:'triple',
 BNR32:'six',BNR34:'six',BCNR33:'six',ER34:'six',JZA80:'six',NA1:'six',Z33:'six'
}
const events={four:4,boxer:4,rotor:4,triple:3,six:6}
const banks=new Map()
const target=(param,value,t=.04)=>param.setTargetAtTime(value,ctx.currentTime,t)
function gain(out,level=0){
 const g=ctx.createGain()
 g.gain.value=level;g.connect(out);return g
}
function filter(out,type,freq,q=.7){
 const f=ctx.createBiquadFilter()
 f.type=type;f.frequency.value=freq;f.Q.value=q;f.connect(out);return f
}
function buffer(seconds,fn){
 const rate=32000,b=ctx.createBuffer(1,Math.round(seconds*rate),rate)
 const samples=b.getChannelData(0)
 for(let i=0;i<samples.length;i++)samples[i]=fn(i/rate,i)
 return b
}
function play(b,out,loop=true,when=ctx.currentTime){
 const node=ctx.createBufferSource()
 node.buffer=b;node.loop=loop;node.connect(out);node.start(when)
 return node
}
// At 3000 rpm a four-stroke crank completes 25 firing cycles per second.
// Each cylinder adds a pressure transient and a decaying exhaust resonance.
function motorBank(kind){
 if(banks.has(kind))return banks.get(kind)
 const count=events[kind],rotor=kind==='rotor'
 const offsets=kind==='boxer'?[0,.74,2,2.74]:Array.from({length:count},(_,i)=>i)
 const firing=buffer(2,t=>{
 const cycle=25*t+.005*Math.sin(82*Math.PI*t)+.003*Math.sin(14*Math.PI*t)
 const phase=cycle%1*count
 let x=0
 for(let j=0;j<count;j++){
 const delay=(phase-offsets[j]+count)%count/(25*count)
 const pressure=1+.085*Math.sin(4*j)+.035*Math.sin(35*Math.PI*t)
 x+=pressure*(Math.exp(-delay*640)-.29*Math.exp(-delay*137)+
 .34*Math.sin(delay*2010)*Math.exp(-delay*320)+
 .18*Math.sin(delay*5470)*Math.exp(-delay*370))
 }
 const a=2*Math.PI*cycle
 return Math.tanh(x*1.65+.31*Math.sin(a*count)+.14*Math.sin(2*a)+
 (rotor?.24:.07)*Math.sin(2*a*count+.45*Math.sin(a))+.07*Math.sin(a*count*3))
 })
 banks.set(kind,firing);return firing
}
function pan(out,position=0){
 const node=ctx.createStereoPanner()
 node.pan.value=position
 node.connect(out)
 return node
}
// Short, damped returns from opposite walls. Only vehicle sound reaches them.
function trackSpace(){
 const wet=gain(master)
 const input=filter(wet,'highpass',135)
 for(const [delay,position] of [[.031,-.8],[.047,.82],[.079,-.41],[.113,.56]]){
  const echo=ctx.createDelay(.15)
  echo.delayTime.value=delay
  mix.motor.connect(echo)
  mix.tires.connect(echo)
  const wall=filter(pan(input,position),'lowpass',3350)
  echo.connect(wall)
  wall.connect(gain(echo,.33))
 }
 return wet
}
// A short falling pressure pulse for weight on gear changes and guardrail hits.
function impact(out,volume,from,to,decay){
 const now=ctx.currentTime,o=ctx.createOscillator(),g=gain(out)
 o.frequency.setValueAtTime(from,now)
 o.frequency.exponentialRampToValueAtTime(to,now+decay*.52)
 g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(volume,now+.006)
 g.gain.exponentialRampToValueAtTime(.0001,now+decay)
 o.connect(g);o.start(now);o.stop(now+decay)
}
function createMixer(){
 ctx=new AudioContext()
 const limiter=ctx.createDynamicsCompressor()
 limiter.threshold.value=-8;limiter.knee.value=5;limiter.ratio.value=10
 limiter.attack.value=.003;limiter.release.value=.18;limiter.connect(ctx.destination)
 master=gain(limiter)
 mix=Object.fromEntries(controls.map(key=>[key,gain(master,levels[key])]))
 noise=buffer(3,()=>Math.random()*2-1)
 reflections=trackSpace()
 enginePan=pan(mix.motor)
 drive=gain(enginePan)
 // Crankshaft order stays locked to the motor even during shifts.
 rumble=gain(filter(mix.motor,'highpass',32))
 rumble.wave=buffer(2,t=>{
  const a=2*Math.PI*50*t+.055*Math.sin(2*Math.PI*7*t)
  return Math.tanh(1.18*Math.sin(a)+.33*Math.sin(2*a+.23)+.19*Math.sin(a*.5))
 })
 wind=gain(mix.motor)
 for(const side of [-1,1]){
  const turbulence=buffer(3,t=>(Math.random()*2-1)*(.84+.16*Math.sin(2*Math.PI*t*(side+3))))
  play(turbulence,filter(pan(wind,side*.84),'bandpass',side===1?490:615,.95))
 }
 exhaust=filter(drive,'lowpass',950,1.1)
 air=gain(mix.motor);play(noise,filter(air,'bandpass',760,1))
 road=gain(filter(mix.motor,'highpass',45));play(noise,filter(road,'lowpass',395))
 whine=gain(mix.motor)
 const tone=ctx.createOscillator();tone.connect(whine);tone.start();whine.voice=tone
 skidPan=pan(mix.tires)
 skid=gain(skidPan)
 // Broadband road scrub plus resonant rubber chatter, with independent pitch drift.
 play(noise,filter(skid,'bandpass',1900,.85))
 for(const [hz,q] of [[820,12],[1290,17],[2430,6]]){
 const band=filter(gain(skid,1.3),'bandpass',hz,q)
 play(noise,band)
 const lfo=ctx.createOscillator()
 lfo.frequency.value=hz/143;lfo.connect(gain(band.frequency,hz*.055));lfo.start()
 }
 const squeal=buffer(3,t=>{
 const a=2*Math.PI*t
 const phase=915*a+8*Math.sin(7*a)+2*Math.sin(19*a)+.6*Math.sin(39*a)
 return (.37*Math.sin(phase)+.19*Math.sin(phase*1.4)+.1*Math.sin(phase*2))*(.71+.23*Math.sin(a*11))
 })
 skid.voice=play(squeal,skid)
}
// 96 bars of 4/4. Jump on an even bar to the 16-bar closing refrain.
const barDuration=240/155, songLength=96*barDuration
const musicVoices=new Set()
function cueMusic(startBar,when){
 const source=ctx.createBufferSource()
 source.buffer=track
 // The encoder adds 1105 samples of leading delay. Some decoders trim it.
 const offset=track.duration-songLength>.02?1105/44100:0
 source.loop=true
 source.loopStart=offset+barDuration*startBar
 source.loopEnd=Math.min(offset+songLength,track.duration)
 const level=gain(mix.music)
 source.connect(level)
 level.gain.setValueAtTime(0,when)
 level.gain.linearRampToValueAtTime(1.16,when+.009)
 source.start(when,source.loopStart)
 const voice={source,level,when,startBar}
 musicVoices.add(voice)
 source.onended=()=>{musicVoices.delete(voice);level.disconnect()}
 return voice
}
// The extra four-bar part follows the same audio clock as the main track.
// It keeps its phase across the jump into the closing refrain.
function joinDrums(){
 if(!drums||!bgm||percussion||!active||done)return
 const duration=4*barDuration
 const offset=drums.duration-duration>.02?1105/44100:0
 const source=ctx.createBufferSource()
 const level=gain(mix.music)
 source.buffer=drums;source.loop=true
 source.loopStart=offset;source.loopEnd=offset+duration
 source.connect(level)
 const when=Math.max(bgm.when,ctx.currentTime+.01)
 source.start(when,offset+(when-bgm.when)%duration)
 percussion={source,level}
}
function startMusic(){
 if(counting||!track||bgm||!active||done)return
 bgm=cueMusic(0,ctx.currentTime+.025)
 joinDrums()
}
function stopMusic(){
 const now=ctx.currentTime
 if(percussion){
  target(percussion.level.gain,0,.009)
  percussion.source.stop(now+.05)
  percussion=null
 }
 for(const {source,level} of musicVoices){
  level.gain.cancelScheduledValues(now)
  level.gain.setTargetAtTime(0,now,.008)
  source.stop(now+.05)
 }
 bgm=null
}
function finalRefrain(now){
 if(!bgm||bgm.startBar!==0)return
 const elapsed=Math.max(0,now-bgm.when)
 const boundary=2*Math.ceil((elapsed+.05)/(2*barDuration))
 const at=bgm.when+boundary*barDuration
 // If the last chorus is already playing, extend it without restarting it.
 if(boundary%96>=80){
  bgm.source.loopStart=bgm.source.loopEnd-16*barDuration
  bgm.startBar=80
  return
 }
 bgm.level.gain.setValueAtTime(1.16,at-.022)
 bgm.level.gain.linearRampToValueAtTime(0,at+.009)
 bgm.source.stop(at+.012)
 bgm=cueMusic(80,at)
}
function loadMusic(){
 if(loading||track)return
 if(!drums)fetch(drumSong).then(r=>{if(!r.ok)throw Error('Drums '+r.status);return r.arrayBuffer()})
 .then(bytes=>ctx.decodeAudioData(bytes)).then(b=>{drums=b;joinDrums()})
 .catch(error=>console.warn('Drum layer unavailable',error))
 loading=fetchTrack()
 .then(bytes=>ctx.decodeAudioData(bytes)).then(b=>{track=b;download=null;startMusic()})
 .catch(error=>{console.warn(error);$('songTitle').textContent='BGM 読込失敗・再試行';loading=null})
}
function blip(freq,delay,duration,volume){
 const at=ctx.currentTime+delay,o=ctx.createOscillator(),g=gain(mix.tires)
 o.type='triangle';o.frequency.value=freq;o.connect(g)
 g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(volume,at+.009)
 g.gain.exponentialRampToValueAtTime(.0001,at+duration)
 o.start(at);o.stop(at+duration)
}
function burst(bus,hz,volume,seconds){
 const g=gain(bus,volume),src=play(noise,filter(g,'lowpass',hz),false)
 g.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+seconds)
 src.stop(ctx.currentTime+seconds)
}
function enable(){
 if(!window.AudioContext)return false
 if(!ctx)createMixer()
 if(ctx.state!=='running')ctx.resume().catch(()=>{})
 return true
}
function sync(){
 $('mute').textContent=muted?'消音中　M':'消音　M'
 $('mute').setAttribute('aria-pressed',String(muted))
 if(!ctx)return
 target(master.gain,active&&!muted&&!document.hidden?.82:0,.015)
 for(const id of controls)target(mix[id].gain,levels[id],.025)
}
function toggle(){
 muted=!muted;localStorage[storage+'mute']=muted?'1':'0'
 if(active&&!muted)enable()
 sync()
}
for(const id of controls){
 const slider=$(id)
 const update=()=>{
 levels[id]=clamp(+slider.value/100)
 $(id+'Value').value=slider.value
 localStorage[storage+id]=slider.value
 sync()
 }
 slider.value=localStorage[storage+id]??levels[id]*100
 slider.oninput=update
 update()
}
$('mute').onclick=toggle
$('songTitle').onclick=()=>{if(active&&!track){$('songTitle').textContent='SLIPSTREAM · 155 BPM';loadMusic()}}
window.addEventListener('keydown',e=>{
 if(e.code==='KeyM'&&!e.repeat&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&e.target.type!=='search')toggle()
})
$('sound').addEventListener('toggle',()=>{
 if(!$('sound').open&&$('sound').contains(document.activeElement))document.activeElement.blur()
})
document.addEventListener('pointerdown',e=>{
 if(!e.target.closest('#sound'))$('sound').open=false
 if(active&&ctx?.state!=='running')enable()
})
window.addEventListener('blur',()=>{if(ctx)ctx.suspend().catch(()=>{})})
window.addEventListener('focus',()=>{if(active&&!document.hidden)enable();sync()})
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)ctx?.suspend().catch(()=>{})
 else if(active)enable()
 sync()
})
export function startCountdown(car){
 if(!enable())return
 counting=true;spec=car;active=true;previousGear=0;cutUntil=0;wasHit=done=false
 profile=profiles[spec.code]||'four'
 drive.voice?.stop()
 rumble.voice?.stop()
 const bank=motorBank(profile),when=ctx.currentTime+.01
 drive.voice=play(bank,exhaust,true,when)
 rumble.voice=play(rumble.wave,rumble,true,when)
 drive.voice.playbackRate.value=rumble.voice.playbackRate.value=.32
 for(const layer of [rumble,road,wind,air,whine])target(layer.gain,0,.015)
 target(drive.gain,.11)
 target(skid.gain,0)
 stopMusic()
 loadMusic();sync()
}
export function signalSound(n){
 if(!active)return
 if(n===0){
   counting=false
   startMusic()
   blip(1320,0,.53,.32)
 }else blip(660,0,.22,.26)
}
export function leaveRace(){
 if(!active)return
 active=false;sync()
 stopMusic()
}
export function updateSound({speed,gear,throttle,brake,drift,slide,steer,hit,finished,snow,progress,chain=0,tunnel=false}){
 if(!active||!ctx||done)return
 const now=ctx.currentTime
 if(finished){
 done=true
 stopMusic()
 for(const layer of [drive,rumble,whine,road,wind,air,skid])target(layer.gain,0,.12)
 ;[659,830,988,1318].forEach((note,i)=>blip(note,i*.09,.56,.21))
 return
 }
 if(progress>=.8)finalRefrain(now)
 if(percussion){
  const intensity=clamp(chain/1.45+Math.abs(slide)*.34+clamp((speed-102)/68)*.28)
  const amount=Math.max(intensity,progress>=.8?.68:0)
  target(percussion.level.gain,amount*.84,chain>0?.105:.38)
 }
 if(hit&&!wasHit){
  burst(mix.tires,1250,.79,.41)
  impact(mix.tires,.51,136,40,.37)
 }
 wasHit=hit>0
 if(previousGear&&gear!==previousGear){
 cutUntil=now+.098
 impact(mix.motor,.29,118,52,.18)
 burst(mix.motor,gear>previousGear?2400:960,.32,.22)
 }
 previousGear=gear
 const cut=now<cutUntil
 const power=throttle&&!cut?1:0
 const speedRatio=clamp(speed/166)
 const revLimit=profile==='rotor'||['AE86','AP1','EK9'].includes(spec.code)?8500:7450
 const rev=clamp(speed/[0,36,72,108,144,184][gear])
 const skidAmount=clamp((Math.abs(slide)*1.32+(drift?.21:0)+
 (brake?.27:0)+Math.abs(steer)*Math.max(0,speedRatio-.55)*.65)*clamp((speed-14)/24))
 const rpm=Math.min(revLimit,Math.max(920+power*1450,revLimit*rev+power*170+skidAmount*730))
 target(drive.voice.playbackRate,rpm/3000,cut?.037:.079)
 target(rumble.voice.playbackRate,rpm/3000,cut?.037:.079)
 const torque=profile==='boxer'?1.2:profile==='rotor'?.85:1
 target(rumble.gain,torque*(cut?.026:.043+power*.112+rev*.029),.048)
 target(enginePan.pan,-slide*.13,.09)
 target(skidPan.pan,Math.max(-.6,Math.min(.6,-slide*.46-steer*.09)),.067)
 target(reflections.gain,tunnel?.185:.025,tunnel?.075:.18)
 target(wind.gain,speedRatio**1.75*(tunnel?.14:.29),.18)
 target(exhaust.frequency,480+rpm*.13+power*1450,.08)
 target(drive.gain,cut?.076:.122+.123*power+.077*rev,.035)
 target(whine.voice.frequency,rpm*(profile==='rotor'?.173:.111),.06)
 target(whine.gain,.034*rev*power)
 target(air.gain,.055*rev+.12*power*rev)
 target(road.gain,speedRatio*(snow?.2:.33))
 target(skid.voice.playbackRate,.8+.26*speedRatio+.13*Math.abs(slide)+.025*Math.sin(now*13))
 target(skid.gain,skidAmount*(snow?.18:.42),skidAmount>.1?.055:.097)
}
