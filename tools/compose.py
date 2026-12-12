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
tick=15/155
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
sub=np.tanh(2.2*np.sin(2*pi*(53*t+2.33*(1-np.exp(-70*t))+.32*(1-np.exp(-950*t))))*np.exp(-11*t))
clap=filt(rng.normal(size=len(t)),[950,9300],'bandpass')*sum(np.where(t>i,np.exp(-(t-i)*a),0) for i,a in [(0,260),(.009,240),(.02,205),(.029,18)])
shell=np.sin(2*pi*(192*t+.83*(1-np.exp(-88*t))))*np.exp(-24*t)
def kick(p,v):
 add(dr,p,sub,1.21*v);drum('KdrumL'+str(int(p)%2),p,1.32*v)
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
  y=np.sin(phase)+.72*np.sin(phase*2)+.32*sig.sawtooth(phase*2,.73)
  y=np.tanh(y*1.55)+.18*np.sin(phase)+.4*filt(sig.sawtooth(x+.8),1200)*np.exp(-18*t)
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
# Slipstream — D minor. The score is in sixteenths, with a separate four-bar
# percussion stem for the live race mix. No audio from the reference is used.
ch={'d':(38,[57,62,65]),'g':(31,[58,62,67]),'B':(34,[58,62,65]),'C':(36,[60,64,67]),
    'a':(33,[57,60,64]),'A':(33,[57,61,64]),'F':(41,[57,60,65])}
# Short brass calls with a descending answer from the other side.
call=[
'74 0 69 72 74 - 77 - 76 74 0 69 72 - 69 0',
'70 - 74 0 77 - 81 0 82 - 81 77 74 - 70 0',
'72 0 67 70 72 - 76 - 79 76 0 72 76 - 79 0',
'81 - - 79 77 - 76 74 72 0 69 72 77 - 76 0',
'74 0 69 72 74 - 77 - 81 79 0 77 74 - 77 0',
'82 - 81 0 77 - 74 0 70 0 74 77 82 - 81 0',
'79 - 76 0 72 74 76 79 84 - 82 0 79 - 76 0',
'76 0 73 0 69 - 73 - 76 79 81 - 85 - - 0']
anthem=[
'81 - - - - 79 77 - 74 - - 76 77 - 81 -',
'79 - - 77 76 - - - 72 - 74 - 76 - - 0',
'77 - - - 79 0 81 - 84 - - - 81 - 77 -',
'76 - - 74 72 - - 0 69 - - 72 76 - 79 -',
'82 - - - - - 81 79 77 - 74 - 77 - - 0',
'79 - - 77 76 - 72 - 76 - - 79 84 - 82 -',
'81 - - - 74 0 77 - 81 - - 84 86 - - -',
'85 - - 81 79 - 76 - 73 - 76 - 81 - - 0']
verse=[
'0 0 69 - 69 0 65 - 62 - 65 0 69 - - 0',
'0 0 65 67 70 - - 69 65 - 62 - - 0 0 0',
'0 67 67 0 72 - 70 - 67 0 64 - 67 - - 0',
'69 - 73 - 76 - - - 73 - 69 - 64 0 0 0']
lift=[
'67 - 70 - 74 - - - 72 - 70 - 67 - 70 -',
'72 - - 74 76 - - - 79 - 76 - 72 - - 0',
'69 - 72 - 74 - - - 77 - - 76 74 - 72 -',
'73 - - - 76 - - - 79 - 81 - 85 - - 0']
def phrase(line):
 seq=line.split()
 assert len(seq)==16
 for j,key in enumerate(seq):
  if key in ('0','-'):continue
  d=1
  while j+d<16 and seq[j+d]=='-':d+=1
  yield j,int(key),d
@lru_cache(None)
def brass(n,d,side):
 t=time(d*tick)
 f=440*2**((n-69)/12)
 phase=2*pi*f*(t-.0014*(1-np.exp(-t*105))+.000072*np.sin(t*35)*np.minimum(t*6,1))
 # A bright octave stack through a fast filter envelope.
 waves=sum(sig.sawtooth(phase*ratio*(1+side*.0019)+q) for q,ratio in
            [(0,1),(.71,.992),(1.8,1.008),(.13,2.006),(.49,.501)])
 y=np.tanh(.49*waves+.6*sig.square(phase,.27+.08*np.sin(t*23)))
 y=filt(y,[280,9200],'bandpass')
 y=y*.67+filt(y,2100)*.34+y*.3*np.exp(-t*26)
 return y*env(t,t[-1],.003,.016)
def horn(n,p,d,v):
 for side in [-1,1]:
  y=brass(n,d,side)
  add(mel,p,y,v*.68,side*.69)
  add(space,p,y,v*.35,side*.65)
def sweep(p,d,vol):
 t=time(d*tick)
 z=rng.normal(size=len(t))
 add(fx,p,filt(z,[2250,13100],'bandpass')*(t/t[-1])**2.5,vol)
 add(fx,p,np.sin(2*pi*(100*t+155*t*t))*np.sin(pi*t/t[-1])**2,.095)
order=['launch','verse','rise','hook','sprint','verse','rise','hook','break','sprint','final','finish']
for m in range(96):
 sec=order[m//8];i=m%8;p=m*16
 hook=sec in ('hook','final')
 riff=sec in ('launch','finish','sprint')
 light=sec=='break' and i<4
 seq='BCFaBCdA' if hook else 'gCdAgCdA' if sec in ('rise','break') else 'dBCFdBCA' if riff else 'dBCAdBCA'
 root,triad=ch[seq[i]]
 cut=i==7 and sec in ['rise','verse','sprint','break','finish']
 if i==0 or (i==4 and (hook or riff)):
  drum('CrashL0' if m%16==0 else 'CrashR0',p,.78)
  t=time(1.05)
  add(fx,p,np.sin(2*pi*(42*t+2.9*(1-np.exp(-46*t))))*np.exp(-3.4*t),.32)
 if not light:
  for j in range(4):
   a=p+j*4
   if cut and j==3:continue
   kick(a,1.09)
   if j%2:snare(a,.99)
   if j==2 and i%2:snare(a+1,.14)
   for k in range(4):
    if k==2:drum('HihatOpen0',a+k,.85,.27)
    else:drum('HihatClosed'+str(k%2),a+k+rng.uniform(-.02,.02),rng.uniform(.53,.87),-.38)
   for k,n,vol in [(1,root,.37),(2,root,.62),(3,root+12,.46)]:
    if k==3 and j==3 and i%2==1:n=root+7
    play('bass',n,a+k,.91,vol)
   for key in triad:
    play('pad',key,a+1.94,1.63,.157)
    if j%2==0 and hook:play('air',key+12,a,5.6,.076)
   if not riff:
    for k in ([0,1,2,3] if sec=='rise' else [0,2]):
     play('arp',triad[[0,2,1,2][k]]+12,a+k,1.26,.125)
   if riff or hook:
    chord(root if root>=40 else root+12,a,1.42 if j%2 else 2.9,.158,j%2==1)
   if j==3 and i in (1,5):kick(a+3,.47)
  if i%4==3:
   for j in range(4):drum('Tom'+str(j+1)+'0',p+8+j*(.96 if cut else 1.74),.78,(j-1.5)*.34)
  if i==7:
   sweep(p-16,28 if cut else 32,.19)
   for k in range(8):snare(p+4+k,.12+k*.065)
   drum('China0',p+11.8,.5)
 else:
  for key in triad:play('air',key+12,p,15.9,.29)
  play('bass',root,p,7.5,.34)
  kick(p,.79);snare(p+8,.76)
  if i==3:sweep(p,16,.17)
 notes=call[i] if riff else anthem[i] if hook else verse[i%4] if sec=='verse' else lift[i%4]
 for j,n,d in phrase(notes):
  if cut and j>=12:continue
  duration=d-.105
  if riff:
   horn(n,p+j,duration,.365 if d>1 else .31)
   if j%4==0:play('lead',n-12,p+j,duration,.156)
   if sec=='finish' and d>1:play('air',n+3 if n%12 in [1,2,4,7,9] else n+4,p+j,duration,.089)
  else:
   play('air' if light else 'lead',n,p+j,duration,.33 if hook else .25)
   if hook or sec=='rise':
    horn(n-12,p+j,duration,.187)
   if sec in ['verse','final'] or hook and i>=4:
    y=filt(gtr(n,duration,1+j%2,False,True,1.65 if d>=3 else .1),3400)
    add(mel,p+j,y,.37 if hook else .49,-.18);add(space,p+j,y,.31,.24)
 if hook and i%2:
  for k,n in enumerate([triad[0],triad[1],triad[2]]):horn(n+12,p+13+k,.73,.18)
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
compress=Compressor(threshold_db=-12,ratio=2.6,attack_ms=28,release_ms=88)
master=Pedalboard([Compressor(threshold_db=-10,ratio=2,attack_ms=21,release_ms=104),Limiter(threshold_db=-1.2,release_ms=74)])
dr=compress(dr.T.copy(),sr).T
mix=dr*1.04+band*.95+mel*1.08+fx*.88+bass*1.18
mix=filt(mix,31,'highpass').astype('f')
mix+=.35*filt(mix,4700,'highpass').astype('f')
mix-=.36*filt(mix,[205,930],'bandpass').astype('f')
# Leave space for road and engine transients in the game mixer.
mix+=.48*filt(mix,[1550,5700],'bandpass').astype('f')
# Center sub-bass and widen the guitar and synth image above it.
side=(mix[:,0]-mix[:,1])*.5
width=.56*side-1.56*sig.sosfiltfilt(sig.butter(2,145,fs=sr,output='sos'),side)
mix[:,0]+=width
mix[:,1]-=width
mix=master((mix.T*.60).copy(),sr).T*.875
q=np.arange(N)/sr/bar
mix*=(1-.20*np.clip(np.minimum((q-64)*2,(68-q)*2),0,1))[:,None]
mix[:400]*=np.linspace(0,1,400)[:,None];mix[-720:]*=np.linspace(1,0,720)[:,None]
print('peak, rms',abs(mix).max(),np.std(mix),[round(float(np.std(a)),3) for a in np.array_split(mix,12)])

enc=lameenc.Encoder()
enc.set_bit_rate(224);enc.set_in_sample_rate(sr);enc.set_channels(2);enc.set_quality(2)
(here.parent/'public'/'slipstream.mp3').write_bytes(enc.encode((32760*np.clip(mix,-1,1)).astype('<i2').tobytes())+enc.flush())

# Drum break that can be faded in over any four bars, independent of key.
boost=np.zeros((round(4*bar*sr),2),dtype='f')
for j in range(16):
 p=j*4
 add(boost,p,sample('RideL0'),.75,-.53)
 add(boost,p+2,sample('HihatOpen0'),.82,.42)
 for k in [1,3]:
  add(boost,p+k,sample('HihatClosed'+str(j%2)),1.06,(-1)**j*.56)
 if j%2:add(boost,p+.08,clap,.48,.2)
 if j%4==3:
  for k in range(3):add(boost,p+1+k,sample('Tom'+str(k+1)+'0'),.84,k*.54-.54)
boost=filt(boost,170,'highpass').astype('f')
boost=.8*np.tanh(boost*1.78)
boost[-1100:]*=np.linspace(1,0,1100)[:,None]
enc=lameenc.Encoder()
enc.set_bit_rate(192);enc.set_in_sample_rate(sr);enc.set_channels(2);enc.set_quality(2)
(here.parent/'public'/'slipstream-drums.mp3').write_bytes(enc.encode((32760*boost).astype('<i2').tobytes())+enc.flush())
