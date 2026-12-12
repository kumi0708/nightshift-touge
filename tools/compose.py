"""Render the original eurobeat instrumental Over the Redline. Python + numpy, scipy, lameenc."""
from pathlib import Path
import numpy as np
from scipy import signal
import lameenc
from functools import lru_cache

rate = 44100
tick = 60/160/4
bars = 80
length = round(rate*tick*16*bars)
mix = np.zeros((length,2),np.float32)
echo = np.zeros_like(mix)
rng = np.random.default_rng(86)
pi = np.pi

def filt(x,hz,mode='lowpass'):
    return signal.sosfilt(signal.butter(2,hz,mode,fs=rate,output='sos'),x)

def time(d):
    return np.arange(round(d*rate))/rate

def put(bus,pos,x,vol,pan=0):
    start=round(pos*tick*rate)
    part=bus[start:start+len(x)]
    part += (x[:len(part)]*vol)[:,None]*np.sqrt([1-pan,1+pan])

def drum(kind):
    t=time(1.4 if kind=='crash' else .42)
    n=rng.normal(size=len(t))
    if kind=='kick':
        x=np.sin(2*pi*(48*t+2.7*(1-np.exp(-t*79))+.62*(1-np.exp(-t*570))))
        return np.tanh(2.3*x*np.exp(-10*t)+.6*n*np.exp(-650*t))*np.exp(-3*t)
    if kind=='snare':
        x=.7*np.sin(2*pi*(179*t+.92*(1-np.exp(-100*t))))*np.exp(-26*t)
        return np.tanh(1.7*(x+filt(n,[970,11200],'bandpass')*np.exp(-16*t)))
    if kind=='clap':
        env=sum(np.where(t>i,np.exp(-(t-i)*k),0) for i,k in [(0,260),(.011,260),(.022,260),(.033,22)])
        return filt(n,[750,4900],'bandpass')*env
    return filt(n,7100,'highpass')*np.exp(-t*{'hat':83,'open':19,'crash':3.9}[kind])

samples={k:drum(k) for k in ['kick','snare','clap','hat','open','crash']}
def hit(k,p,v,pan=0):
    put(mix,p,samples[k],v,pan)

@lru_cache(None)
def voice(kind,n,d,side):
    dur=d*tick
    t=time(dur+.095)
    f=440*2**((n-69)/12)
    attack,release=.003,.023
    if kind=='bass':
        phase=t*f
        x=np.sin(2*pi*phase)+.58*np.sin(4*pi*phase)+.25*np.sin(6*pi*phase)
        x=np.tanh(x*1.7+.33*signal.sawtooth(2*pi*phase))*np.exp(-2.8*t)
        x=filt(x,1080)
        release=.008
    elif kind=='plink':
        x=np.sin(2*pi*t*f+2.8*np.exp(-t*31)*np.sin(4*pi*f*t))*np.exp(-11*t)
    else:
        lead=kind=='lead'
        attack=.007 if lead else .013
        pulse=t+.00027*np.sin(t*36)*np.minimum(t*4,1) if lead else t
        x=np.zeros_like(t)
        for detune in [-.014,-.006,0,.004,.011]:
            phase=pulse*f*(1+detune+side*(.0016+detune*.15))
            if lead: phase+=f*.00071*np.exp(-t*51)
            x+=signal.sawtooth(2*pi*(phase+detune*21))*.32
        if lead:
            x+=.28*np.sin(pi*f*t)+.37*signal.square(2*pi*pulse*f,.38+.09*np.sin(15*t))
        x=filt(np.tanh(1.28*x),6500 if lead else 3350)
        x=filt(x,205 if lead else 290,'highpass')
        x*=.64+.36*np.exp(-8*t)
    return x*np.minimum(1,t/attack)*np.exp(-np.maximum(t-dur,0)/release)*np.minimum(1,(t[-1]-t)*200)

def note(k,n,p,d,v):
    if k=='bass':
        put(mix,p,voice(k,n,d,0),v)
    else:
        for side in (-1,1):
            x=voice(k,n,d,side)
            put(echo,p,x,v*.68,side*.86)

# E minor. Melody entries are lengths in sixteenths and MIDI pitches.
hook=[
[(3,76),(1,74),(2,76),(2,79),(3,83),(1,81),(2,79),(2,76)],
[(2,79),(1,76),(1,79),(4,84),(2,83),(2,81),(3,79),(1,76)],
[(3,74),(1,76),(2,79),(2,81),(2,83),(2,79),(2,86),(2,83)],
[(3,81),(1,79),(2,78),(2,76),(3,74),(1,76),(2,78),(2,74)],
[(2,76),(1,71),(1,74),(2,76),(2,79),(4,83),(2,86),(2,83)],
[(3,84),(1,83),(2,81),(2,79),(2,76),(2,79),(2,81),(2,84)],
[(3,86),(1,84),(2,83),(2,79),(3,81),(1,79),(2,78),(2,74)],
[(2,75),(2,78),(4,83),(2,81),(2,78),(2,75),(2,71)]]
verse=[[(2,0),(2,71),(2,74),(3,76),(1,74),(4,71),(2,67)],
       [(4,69),(2,67),(2,64),(4,67),(4,0)],
       [(2,0),(1,71),(1,71),(2,74),(2,71),(4,79),(4,76)],
       [(4,78),(2,76),(2,74),(4,69),(2,71),(2,74)]]
lift=[[(4,76),(2,79),(2,76),(4,72),(4,76)],[(4,78),(2,81),(2,78),(4,74),(4,78)],
      [(4,79),(2,83),(2,79),(4,76),(4,79)],[(4,83),(2,81),(2,78),(2,75),(2,78),(4,83)]]
chords={'e':(40,[59,64,67]),'C':(36,[60,64,67]),'G':(31,[59,62,67]),
        'D':(38,[57,62,66]),'a':(33,[57,60,64]),'B':(35,[59,63,66])}
for bar in range(bars):
    sec=bar//8
    i=bar%8
    p=bar*16
    sparse=sec==6 and i<4
    build=sec in (2,7) or (sec==6 and i>=4)
    motif=lift[i%4] if build else verse[i%4] if sec in (1,4,6) else hook[i]
    seq='CDeBCDeB' if build else 'eCGDeCDB'
    root,triad=chords[seq[i]]
    if not i: hit('crash',p,.132)
    for beat in range(4):
        a=p+beat*4
        if not sparse and not (i==7 and beat==3):
            hit('kick',a,.74)
            hit('open',a+2,.159,.25)
            hit('hat',a+1,.08,-.33)
            hit('hat',a+3,.092,-.22)
        if beat%2 and not sparse:
            hit('snare',a,.36)
            hit('clap',a+.055,.39,.17)
        if not sparse:
            for off,pitch in [(1,root),(2,root+12),(3,root+7 if beat==3 else root)]:
                note('bass',pitch,a+off,.83,.37 if off!=2 else .26)
        for key in triad:
            note('pad',key,a+(0 if sparse else 2),3.8 if sparse else 1.48,.117)
        if sec in (2,3,5,6,7,8,9):
            for j,key in enumerate([triad[0],triad[2],triad[1],triad[2]]):
                note('plink',key+12,a+j,.81,.097)
        if i==7 and beat>=2:
            for j in range(4 if beat==3 else 2):
                hit('snare',a+(1 if beat==3 else 2)*j,.13+.045*j)
    at=p
    for d,n in motif:
        if n:
            note('plink' if sparse else 'lead',n,at,d*.89,.35 if sparse else .32)
            if sec in (3,5,8,9):note('lead',n-12,at,d*.87,.147)
        at+=d
    if i==7:
        t=time(16*tick)
        put(mix,p,filt(rng.normal(size=len(t)),3600,'highpass')*(t/t[-1])**3,.12)
        put(mix,p,np.sin(2*pi*(128*t+165*t*t))*t,.049)
for delay,amp in [(0,1),(3,.19),(6,.089),(9,.047)]:
    mix+=np.roll(echo[:,::-1] if delay%2 else echo,round(delay*tick*rate),axis=0)*amp
t=np.arange(length)/rate
mix*= (.77+.23*(1-np.exp(-np.mod(t,4*tick)*19)))[:,None]
mix[:500]*=np.linspace(0,1,500)[:,None]
mix[-1700:]*=np.linspace(1,0,1700)[:,None]
out=(np.tanh(mix*1.45)*29000).astype('<i2')
encoder=lameenc.Encoder()
encoder.set_bit_rate(192)
encoder.set_in_sample_rate(rate)
encoder.set_channels(2)
encoder.set_quality(2)
(Path(__file__).resolve().parents[1]/'public'/'over-the-redline.mp3').write_bytes(encoder.encode(out.tobytes())+encoder.flush())
print('duration',len(out)/rate,'rms',np.std(out)/32768)
