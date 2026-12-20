"""Build the two crossfaded soundscapes and a sample-accurate mono effects reel.
Run after sources.py in the same working directory. Cue points match src/audio.ts.
"""
import numpy as np
from scipy.io.wavfile import write
from score import OUT, RATE, RNG, frames, normalize, pitch, fade, filter_at, load, sample, save


def atmosphere(path, name, start, duration, mix):
    n = frames(duration)
    cross = frames(1.7)
    a = filter_at(load(path+'.mp3',2,start,duration+2),78)
    cut = a[:n].copy()
    blend = np.linspace(0,np.pi/2,cross)[:,None]
    cut[:cross] = a[:cross]*np.sin(blend) + a[n:n+cross]*np.cos(blend)
    # Low, undulating wind under the natural birds and insects.
    wobble = .46 + .25*np.sin(2*np.pi*np.arange(n)/n*3) + .21*np.sin(2*np.pi*np.arange(n)/n*5)
    breeze = filter_at(filter_at(RNG.normal(size=(n,2)),94),470,'lowpass')
    cut = cut / np.std(cut) + breeze / np.std(breeze) * mix * wobble[:,None]
    save(name,.84*np.tanh(cut*.15))


reel = np.zeros(frames(18.2))
out = np.zeros(0)


def cue(offset, duration, render):
    global out
    out = np.zeros(frames(duration))
    render()
    out = fade(.88 * np.tanh(normalize(filter_at(out,32))*1.34),.003,min(.097,duration*.3))
    i = frames(offset)
    assert not reel[i:i+len(out)].any(), f'Collision at {offset}'
    reel[i:i+len(out)] = out
    print(f'{offset:5.2f}s  peak {np.max(abs(out)):.3f}  rms {np.std(out):.3f}')


def put(a, at=0, amp=1, rate=1, rise=.002, tail=.07):
    i = frames(at)
    x = normalize(pitch(a,rate,(len(out)-i)/RATE))
    out[i:i+len(x)] += amp*fade(x,rise,tail)


def struck(inst,at,amp,rate=1):
    put(sample(inst),at,amp,rate)


def chime(note, at, amp):
    theta = np.arange(len(out)-frames(at)) / RATE
    f = 440 * 2 ** ((note-69)/12)
    ring = sum(a * np.sin(2*np.pi*f*h*theta)*np.exp(-d*theta)
               for a,h,d in ((1,1,7.7),(.56,2,9),(.25,2.78,19),(.17,4.04,25)))
    put(ring,at,amp)


def gust(low, high, amp=1, at=0, length=1):
    t = np.linspace(0,1,min(len(out)-frames(at),frames(length)))
    wind = filter_at(RNG.normal(size=len(t)), (low,high), 'bandpass')
    put(wind * np.sin(np.pi*t)**2,at,amp)


def click():
    struck('wood',0,.6,1.58)
    struck('bell',.014,.14,.53)


def coin():
    struck('bell',0,.35,.81)
    chime(74,0,.51)
    chime(86,.055,.32)


def shield():
    struck('gong',0,.24,1.45)
    gust(240,2600,.24,length=.5)
    for i,p in enumerate((62,69,74,81)):
        chime(p,.039*i,.34)


def bonus():
    struck('bell',0,.3,.65)
    struck('gong',0,.22,.93)
    gust(410,3400,.23,length=.46)
    for i,p in enumerate((62,65,69,74,81,86)):
        chime(p,.077*i,.36)
        chime(p,.165+.077*i,.12)


def enter():
    struck('boom',0,.8)
    struck('drum1',.02,.58,.72)
    struck('gong',.03,.39,.9)
    struck('bell',.14,.28,.8)
    chime(62,.12,.33)
    chime(69,.19,.3)
    gust(115,1700,.21,length=.94)


def death():
    struck('boom',0,1,.95)
    struck('gong',.02,.45,.69)
    for i,p in enumerate((57,53,50,45)):
        struck('harp',i*.187,.5,2**((p-62)/12))


def roar():
    creature = load('creature.mp3')
    put(creature,0,.62,.795)
    put(filter_at(creature,2200,'lowpass'),.11,.65,.51)
    put(creature,.19,.16,1.17)
    struck('gong',.02,.29,.45)


def jump():
    put(gravel[0],amp=.82)
    gust(150,830,.97,length=.47)
    gust(720,3500,.33,length=.37)


def slide():
    gust(240,4500,.6,length=.64)
    put(load('dirt.mp3',start=19.29,duration=.84),0,.87,.82,tail=.21)
    put(gravel[2],.54,.5)


def turn():
    gust(140,920)
    gust(430,3800,.29,.03,.45)
    struck('wood',.025,.51,.61)


def landing():
    put(gravel[1],0,.49,.79)
    put(gravel[2],.051,.85,1.04)
    put(leaf[2],.055,.27)
    struck('drum2',0,.61,.66)


def crash():
    struck('boom',.03,.93,1.4)
    struck('wood',0,.7,.46)
    struck('rim',0,.7,.49)
    for i in range(13):
        put(gravel[i%3],.005+.008*i*i,.76/(1+.3*i),RNG.uniform(.4,1.27))
    gust(90,1420,.31,length=.64)


def lane():
    gust(250,980,length=.23)
    gust(700,3600,.32,length=.13)


def steps(kind, markers):
    raw = load(kind+'.mp3',duration=max(markers)+1)
    return [raw[frames(t-.043):frames(t+.233)] for t in markers]


if __name__ == '__main__':
    atmosphere('canopy','canopee',.5,28,.42)
    atmosphere('whitewater','chutes',32,9,.13)
    gravel = steps('stone',[1.05,2.21,3.46])
    timber = steps('bridge',[24.09,24.43,26.74])
    leaf = steps('dirt',[14.16,19.5,20.08])
    for i,step in enumerate(gravel + timber + leaf):
        cue(i*.3,.28,lambda: put(step))
    cue(3,.26,click)
    cue(3.3,.55,coin)
    cue(3.9,.92,shield)
    cue(4.9,1.48,bonus)
    cue(6.5,1.74,enter)
    cue(8.3,2.26,death)
    cue(10.6,2.88,roar)
    cue(13.6,.55,jump)
    cue(14.2,.75,slide)
    cue(15,.66,turn)
    cue(15.7,.53,landing)
    cue(16.3,1.45,crash)
    cue(17.8,.26,lane)
    write(OUT/'echos.wav',RATE,(reel*32767).astype('<i2'))
