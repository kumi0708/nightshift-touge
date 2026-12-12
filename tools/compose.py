import numpy as np, soundfile as sf, lameenc
from scipy import signal as sig
from functools import lru_cache
from pathlib import Path
from pedalboard import Pedalboard, Reverb, Compressor, Limiter
import json, urllib.request
from tempfile import gettempdir

# See README for FreePats sample credits.
here=Path(__file__).resolve().parent
samples=Path(gettempdir())/'nightshift-apex-samples'
samples.mkdir(exist_ok=True)
for name,source in json.loads((here/'sources.json').read_text()).items():
 target=samples/(name+'.flac')
 if not target.is_file():
  data=urllib.request.urlopen('https://raw.githubusercontent.com/freepats/'+source,timeout=60).read()
  if data[:4]!=b'fLaC':raise ValueError(source)
  target.write_bytes(data)
rng=np.random.default_rng(731)
sr=44100
tick=15/156
bar=16*tick
N=round(96*bar*sr)
def bus():return np.zeros((N,2),dtype=np.float32)
dr,bass,band,mel,space,fx=[bus() for i in range(6)]
pi=np.pi
def time(d):return np.arange(round(d*sr))/sr
def filt(x,cut,typ='lowpass'):
 return sig.sosfilt(sig.butter(2,cut,typ,fs=sr,output='sos'),x,axis=0)
def norm(x,peak=.34):
 return x*(peak/(np.std(x[:4700])+.00001))
def env(t,d,a=.002,r=.03):
 return np.minimum(t/a,1)*np.clip((d-t)/r,0,1)
def add(dest,p,x,vol,side=0):
 i=round(p*tick*sr)
 if i>=N:return
 if i<0:x=x[-i:];i=0
 if x.ndim==1:x=x[:,None]
 y=dest[i:i+len(x)]
 y+=x[:len(y)]*(vol*np.sqrt([1-side,1+side])).astype('f')
@lru_cache(None)
def sample(name):
 return sf.read(samples/(name+'.flac'),dtype='float32',frames=sr*5,always_2d=True)[0]
def drum(n,p,v,pan=0):
 x=sample(n)
 add(dr,p,x,v,pan)
t=time(.37)
sub=np.tanh(2.2*np.sin(2*pi*(48*t+1.76*(1-np.exp(-92*t))+.32*(1-np.exp(-950*t))))*np.exp(-13*t))
clap=filt(rng.normal(size=len(t)),[950,9300],'bandpass')*sum(np.where(t>i,np.exp(-(t-i)*a),0) for i,a in [(0,260),(.009,240),(.02,205),(.029,18)])
shell=np.sin(2*pi*(192*t+.83*(1-np.exp(-88*t))))*np.exp(-24*t)
def kick(p,v):
 add(dr,p,sub,.86*v);drum('KdrumL'+str(int(p)%2),p,1.32*v)
def snare(p,v):
 drum('Snare'+str(int(p/4)%2),p,1.52*v)
 add(dr,p+.055,clap,v*.38,.13)
 add(dr,p,shell,.51*v)
 add(space,p,clap,.35*v)
strings={40:'E2',45:'A2',48:'C3',52:'E3',55:'G3',59:'B3',64:'E4',67:'G4',71:'B4',74:'D5',77:'F5'}
@lru_cache(None)
def gtr(n,d,hand,muted,solo,bend):
 k=min(strings,key=lambda k:abs(n-k))
 x=sample(strings[k]+'-'+str(hand)).mean(axis=1)
 t=time(tick*d)
 # Slightly different pick attack, tuning and pitch glide on double tracks.
 det=.055*(hand-1.5)+.115*np.exp(-t*48)
 if solo:det+=.18*np.sin(2*pi*5.8*t)*np.minimum(t*4,1)-bend*np.exp(-t*23)
 idx=np.cumsum(48000/sr*2**((n-k+det)/12))
 y=np.interp(idx,np.arange(len(x)),x)
 y=norm(filt(y,[110 if not solo else 195,2550 if muted else 6800],'bandpass'))
 if muted:y*=np.exp(-13*t)
 return (y*env(t,t[-1],.0006,min(.038,d*tick*.34))).astype('f')
def chord(n,p,d,v,mute=False):
 for j in (1,2):
  start=p+.045*(j-1)+rng.uniform(-.015,.015)
  for shift,offset,g in [(0,0,1),(7,.032,.73),(12,.061,.53)]:
   add(band,start+offset,gtr(n+shift,d,j,mute,False,0),v*g,(-1)**j*.88)
@lru_cache(None)
def synth(k,n,d,side):
 t=time(d*tick)
 f=440*2**((n-69)/12)
 x=2*pi*f*t
 if k=='bass':
  phase=x+1.05*(1-np.exp(-105*t))
  y=np.sin(phase)+.47*np.sin(phase*2)+.32*sig.sawtooth(phase*2,.73)
  y=np.tanh(y*1.55)+.4*filt(sig.sawtooth(x+.8),1200)*np.exp(-18*t)
  return (y*env(t,t[-1],.001,.014)).astype('f')
 if k=='arp':
  y=np.sin(x+2.5*np.exp(-t*29)*np.sin(x*2))+.48*np.sin(x*2)+.24*np.sin(x*3)
  return (y*np.exp(-13*t)*env(t,t[-1],.001,.025)).astype('f')
 if k=='air':
  y=sum(np.sin(x*j+.1*np.sin(26*t))*np.exp(-t*rate)*w for j,rate,w in [(1,.65,1),(2,3,.49),(3,6,.32),(4,8,.14),(7,15,.12)])
  return (y*env(t,t[-1],.012,.18)).astype('f')
 phase=x+.11*np.sin(34*t)*np.clip(t*4,0,1)
 if k=='lead':phase+=2*pi*f*.0013*np.exp(-t*60)
 y=0
 for j in np.arange(-3,4):
  y+=sig.sawtooth(phase*(1+.0033*j+side*(.001+j*.0004))+j*1.28+.1*np.sin(t*(11+side*j)))*.33
 y+=.42*np.sin(phase)+.35*sig.square(phase,.38+.09*np.sin(24*t))
 y=filt(np.tanh(y),[195,7200 if k=='lead' else 2850],'bandpass')
 return (y*env(t,t[-1],.006 if k=='lead' else .037,.035 if k=='lead' else .092)).astype('f')
def play(k,n,p,d,v):
 if k=='bass':add(bass,p,synth(k,n,d,0),v);return
 if k in ['arp','air']:
  y=synth(k,n,d,0)
  add(mel,p,y,v,.46*np.sin(p))
  add(space,p,y,v*.75)
  return
 for side in [-1,1]:
  y=synth(k,n,d,side)
  add(mel if k=='lead' else band,p,y,v*.63,.72*side)
  add(space,p,y,v*.32,.72*side)
# F sharp minor, three distinct 8-bar phrases. Positions in sixteenths.
ch={'f':(30,[57,61,66]),'D':(38,[57,62,66]),'E':(40,[59,64,68]),'A':(33,[57,61,64]),'b':(35,[59,62,66]),'C':(37,[56,61,65]),'c':(37,[56,61,64])}
theme=[
[(0,73,2.7),(3,71,.8),(4,69,5.8),(10,66,1.8),(12,69,1.8),(14,73,1.8)],
[(0,76,5.6),(6,75,1.7),(8,76,2.7),(11,78,.9),(12,76,1.7),(14,71,1.7)],
[(0,68,2.8),(3,69,.9),(4,71,3.7),(8,73,5.4),(14,76,1.8)],
[(0,78,7.4),(8,76,1.8),(10,73,2.8),(13,71,.8),(14,69,1.7)],
[(0,71,3.6),(4,69,1.7),(6,71,1.7),(8,74,5.6),(14,73,1.8)],
[(0,71,2.8),(3,73,.8),(4,76,5.8),(10,78,1.8),(12,80,3.7)],
[(0,81,5.8),(6,80,1.8),(8,78,2.8),(11,76,.8),(12,73,3.8)],
[(0,77,3.8),(4,73,1.8),(6,68,1.8),(8,71,1.8),(10,73,1.8),(12,77,3.3)]]
riff=[
[(0,66,1.6),(3,66,.8),(4,69,1.7),(6,73,3.5),(10,71,1.6),(12,69,1.8),(14,68,1.8)],
[(0,66,3.6),(5,61,.9),(6,66,1.7),(8,69,1.7),(10,73,1.7),(12,74,1.7),(14,73,1.8)],
[(0,71,2.6),(3,68,.8),(4,64,3.6),(8,68,1.7),(10,71,1.7),(12,76,3.6)],
[(0,73,3.3),(4,68,1.7),(6,65,5.6),(12,68,1.7),(14,73,1.8)]]
lift=[
[(0,62,3.6),(4,66,2),(6,69,5.3),(12,71,2),(14,73,2)],
[(0,76,6),(6,74,2),(8,71,3.7),(12,68,3.5)],
[(0,69,2),(2,71,2),(4,73,6),(10,76,2),(12,78,3.6)],
[(0,77,5.7),(6,73,1.7),(8,68,1.8),(10,73,1.8),(12,77,3.6)]]
order=['riff','verse','rise','hook','riff','breaks','solo','hook','bridge','rise','final','final']
for m in range(96):
 sec=order[m//8];i=m%8;p=m*16
 hook=sec in ['hook','final']
 half=sec=='bridge' and i<4
 broken=sec in ['breaks','verse']
 seq='DEcfbEAC' if hook else 'DEfCDEfC' if sec in ('rise','bridge') else 'fDECfDEC'
 root,triad=ch[seq[i]]
 tonic=root+12 if root<40 else root
 stop=i==7 and sec in ['rise','bridge','breaks','riff','final']
 if i==0 or (i==4 and hook):
  drum('CrashL0' if m%16==0 else 'CrashR0',p,.83)
  t=time(1.3)
  add(fx,p,np.sin(2*pi*(39*t+3.4*(1-np.exp(-42*t))))*np.exp(-3*t),.45)
 if not half:
  for j in range(4):
   a=p+j*4
   if stop and j==3:continue
   if not broken or j in (0,2):kick(a,.94)
   if broken and j in [1,2]:kick(a+2 if j==1 else a+3,.79)
   if j%2:snare(a,1.05)
   elif j==2 and i%2:snare(a+1,.19)
   if hook or sec=='solo':drum('RideL0',a,.36,-.4)
   for k in range(4):
    if k==2:drum('HihatOpen0',a+k,.69,.34)
    elif k!=1 or i%2:drum('HihatClosed'+str(k%2),a+k+rng.uniform(-.025,.025),rng.uniform(.46,.85),-.29)
   for k in ([0,2,3] if broken else [1,2,3]):
    play('bass',root+(12 if k==3 and j%2==0 else 0),a+k,1.65 if broken and k==0 else .87,.54 if k==2 else .425)
   if hook or sec in ('rise','solo'):
    for k in ([0,1,2,3] if i>3 else [0,2]):
     play('arp',triad[[0,1,2,1][k]]+12,a+k,1.36,.114)
  if i%4==3:
   for j in range(4):drum('Tom'+str(j+1)+'0',p+8+j*(.93 if stop else 1.85),.97,(j-1.5)*.32)
   if not stop:kick(p+14,.91)
  if i==7:
   t=time(bar)
   add(fx,p,filt(rng.normal(size=len(t)),[1450,12500],'bandpass')*(t/bar)**2,.21)
   for k in range(8):snare(p+4+k,.17+k*.066)
   drum('China0',p+11.8,.51)
 else:
  kick(p,.9);snare(p+8,.82);kick(p+11,.83)
  play('bass',root,p,10,.38)
 for key in triad:
  play('pad',key,p,11.6 if stop else 15.8,.146 if not half else .205)
  if sec in ['bridge','rise'] or hook:play('air',key+12,p,7.6,.078)
 if not half:
  if hook or sec=='solo':
   actions=[(0,5.7),(6,1.45),(8,3.4),(12,1.7),(14,1.7)]
  elif sec=='rise':actions=[(0,3.3),(4,1.7),(6,1.7),(8,3.6),(12,3.6)]
  else:actions=[(0,2.6),(3,.87),(4,.81),(6,1.5),(8,1.4),(10,.9),(11,.9),(12,2.7),(15,.8)]
  for k,d in actions:
   if stop and k>=12:continue
   chord(tonic+(7 if k==6 and broken else 0),p+k,d,.275 if d>=2 else .247,d<2)
 if broken:
  for j in [0,3,6,10,11,14]:
   if stop and j>=12:continue
   play('arp',triad[(i+j)%3]+12,p+j,1.8,.23)
  if i%2==0:continue
 phrase=theme[i] if hook or sec=='solo' else lift[i%4] if sec in ('rise','bridge') else riff[i%4]
 for j,(at,n,d) in enumerate(phrase):
  if stop and at>=12:continue
  if not broken and sec!='solo':
   play('air' if half else 'lead',n,p+at,d,.29 if sec!='rise' else .23)
   if hook:play('lead',n-12,p+at,d,.126)
  if sec in ['solo','riff','final','verse','breaks'] or m>=28 and hook:
   high=sec=='solo' or broken or sec=='riff'
   y=gtr(n if high else n-12,d,1+j%2,False,True,2 if j==0 or d>4 else .23)
   y=filt(y,3150)
   add(mel,p+at,y,.57 if high else .37,-.12)
   add(space,p+at,y,.47,.26)
 if sec=='final' and i>=4:
  for j in range(4):drum('CrashR0',p+j*4,.28,.6)
print('arrangement done',flush=True)
# Duck the bass and sustain under the kick. Reverb and dotted-eighth taps on a separate return.
for i in range(0,N,sr*8):
 end=min(i+sr*8,N)
 a=(np.arange(i,end)/sr)%(4*tick)
 bass[i:end]*=(1-.78*np.exp(-a*24))[:,None]
 band[i:end]*=(1-.28*np.exp(-a*20))[:,None]
verb=Reverb(room_size=.43,damping=.52,wet_level=.29,dry_level=0,width=1)
fx+=verb(space.T.copy(),sr).T
for delay,v in [(3,.26),(6,.115),(9,.062)]:
 s=round(tick*sr*delay)
 fx[s:]+=space[:-s,::-1]*v
compress=Compressor(threshold_db=-12,ratio=3,attack_ms=19,release_ms=88)
master=Pedalboard([Compressor(threshold_db=-10,ratio=2,attack_ms=21,release_ms=104),Limiter(threshold_db=-1.2,release_ms=74)])
dr=compress(dr.T.copy(),sr).T
mix=dr*.92+band*.99+mel*1.14+fx*.79+bass*.88
mix=filt(mix,31,'highpass').astype('f')
mix+=.145*filt(mix,7400,'highpass').astype('f')
# Leave space for road and engine transients in the game mixer.
mix-=.20*filt(mix,[1450,3650],'bandpass').astype('f')
mix=master((mix.T*.87).copy(),sr).T*.87
q=np.arange(N)/sr/bar
mix*=(1-.20*np.clip(np.minimum((q-64)*2,(68-q)*2),0,1))[:,None]
mix[:400]*=np.linspace(0,1,400)[:,None];mix[-720:]*=np.linspace(1,0,720)[:,None]
print('peak, rms',abs(mix).max(),np.std(mix),[round(float(np.std(a)),3) for a in np.array_split(mix,12)])

enc=lameenc.Encoder()
enc.set_bit_rate(224);enc.set_in_sample_rate(sr);enc.set_channels(2);enc.set_quality(2)
(here.parent/'public'/'apex-ignition.mp3').write_bytes(enc.encode((32760*np.clip(mix,-1,1)).astype('<i2').tobytes())+enc.flush())
