"""L'éveil du soleil — original score in D, 24 bars, 12/8 at 120 dotted quarters / minute.

A chamber arrangement and a chase stem share the same timeline. Tails wrap to the
beginning before mastering, so the pair can keep playing as the game state changes.
"""
from functools import lru_cache
import subprocess
import numpy as np
from scipy import signal
from sources import CACHE, OUT

RATE = 32000
TICK = 1 / 6
LENGTH = 24 * 12 * TICK
RNG = np.random.default_rng(4137)
ROOTS = {
    'strings': 50, 'bass': 40, 'high': 62, 'spic1': 40, 'spic2': 40, 'spic3': 50,
    'spic4': 50, 'flute': 69, 'pipe': 76, 'horn': 53, 'brass': 60, 'harp': 61.9, 'marimba': 65,
}


def frames(time):
    return int(round(time * RATE))


def normalize(x):
    return x / max(float(abs(x).max()), 1e-8)


def filter_at(a, freq, kind='highpass', order=2):
    return signal.sosfilt(signal.butter(order, freq, btype=kind, fs=RATE, output='sos'), a, axis=0)


def load(filename, channels=1, start=0, duration=20):
    raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-ss', str(start), '-i', str(CACHE/filename),
                                   '-t', str(duration), '-ac', str(channels), '-ar', str(RATE),
                                   '-f', 'f32le', '-'])
    return np.frombuffer(raw, '<f4').reshape(-1,channels).squeeze().astype(float)


def save(name, y, bitrate='128k'):
    channels = y.shape[1] if y.ndim > 1 else 1
    OUT.mkdir(exist_ok=True, parents=True)
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(RATE), '-ac', str(channels),
                    '-i', 'pipe:0', '-codec:a', 'libmp3lame', '-b:a', bitrate,
                    '-write_xing', '1', str(OUT/(name+'.mp3'))], input=y.astype('<f4').tobytes(), check=True)
    print(f"{name:<12} {len(y)/RATE:.2f} s, peak {np.max(abs(y)):.3f}, rms {np.sqrt(np.mean(y**2)):.3f}")


@lru_cache(None)
def sample(inst):
    x = normalize(filter_at(load(inst+'.wav', duration=7), 27))
    onset = max(0, np.argmax(abs(x)>.02) - frames(.018))
    x = x[onset:]
    x[:64] *= np.linspace(0,1,64)
    return x


def pitch(x, speed, duration):
    n = min(frames(duration), int(len(x)/speed))
    return np.interp(np.arange(n)*speed, np.arange(len(x)), x)


def fade(x, attack, release):
    a, r = min(len(x), frames(attack)), min(len(x), frames(release))
    if a:
        x[:a] *= np.sin(np.linspace(0,np.pi/2,a)) ** 2
    if r:
        x[-r:] *= np.cos(np.linspace(0,np.pi/2,r)) ** 2
    return x


def add(bus, x, at):
    start = frames(at) % len(bus)
    first = min(len(bus)-start,len(x))
    bus[start:start+first] += x[:first]
    bus[:len(x)-first] += x[first:]


def room(x, rt, delay, wet):
    """Short early reflections followed by a band-limited diffuse stereo tail."""
    t = np.arange(frames(rt)) / RATE
    ir = filter_at(filter_at(RNG.normal(size=len(t)),200),4200,'lowpass')
    ir *= np.exp(-6.9*t/rt) * (1-np.exp(-58*t))
    ir /= np.linalg.norm(ir)
    ir = np.pad(ir,(frames(delay),0))
    y = signal.oaconvolve(x,ir)
    out = x.copy()
    add(out, y, 0)
    return x + wet * (out-x)


class Stem:
    def __init__(self):
        self.mix = np.zeros((frames(LENGTH),2))

    def put(self, inst, tick, amp, pan=0, note=None, dur=7, rate=1, attack=0, tail=.18):
        t = tick*TICK + RNG.normal(0,.006)
        if note is not None:
            rate *= 2 ** ((note-ROOTS[inst])/12)
        rate *= 1 + RNG.normal(0,.002)
        x = pitch(sample(inst),rate,dur*TICK+tail)
        fade(x, attack, tail)
        angle = np.pi/4 * (1+pan)
        level = amp * RNG.uniform(.92,1.08)
        add(self.mix, x[:,None] * [np.cos(angle)*level, np.sin(angle)*level], t)

    def finish(self, name, rt, wet, rms):
        x = filter_at(self.mix, 33, order=3)
        for channel in [0,1]:
            x[:,channel] = room(x[:,channel],rt,.023+channel*.007,wet)
        drive = rms / np.sqrt(np.mean(x*x))
        save(name, .89*np.tanh(x*drive), '144k')


# Root, upper voice and fifth or colour tone. The middle section opens into F major.
HARMONY = [
    (38,53,57),(38,52,57),(34,53,62),(36,55,60),
    (38,53,57),(41,57,60),(36,55,64),(31,50,58),
    (41,57,60),(41,55,60),(36,52,55),(36,50,55),
    (34,53,62),(38,53,57),(31,50,58),(33,52,57),
    (38,53,57),(38,52,57),(34,53,62),(36,55,60),
    (31,50,58),(34,53,62),(36,55,64),(33,52,57)
]
# Start, pitch, length in eighth notes. The flute calls and a muted section answers.
MOTIF = [
    (0,69,4.4),(5,72,.72),(6,74,7.3),(16,69,1.7),(18,67,2.1),(21,65,2.2),
    (24,62,7.3),(33,65,1.8),(35,67,.7),(36,72,5.6),(42,67,2.5),
    (48,69,4.6),(53,72,.7),(54,74,6),(61,77,2.5),(64,76,1.6),(66,72,3.8),
    (72,67,1.3),(74,69,.9),(75,72,4.4),(80,67,1.8),(84,62,7.5)
]
BRIDGE = [
    (96,57,6.6),(104,55,.8),(105,60,8.3),(114,57,2.8),(117,55,2.5),
    (120,52,12.4),(134,55,.7),(135,60,4),(140,64,1.9),(142,60,1.9),
    (144,62,8.5),(153,60,2.5),(156,57,8.2),(168,55,5.2),(174,58,4.8),
    (180,57,9.3)
]


def score():
    air, pulse = Stem(), Stem()
    for i,(root,mid,top) in enumerate(HARMONY):
        t = i*12
        air.put('bass', t-.32, .25, -.07, root, 11.6, attack=.18,tail=.33)
        air.put('strings', t-.65, .135, -.29, mid, 12, attack=.37,tail=.56)
        air.put('high', t-.75, .102, .33, top, 11.75, attack=.51,tail=.48)
        # Sparse plucked notes hint at the 3+3+2+2+2 accent grouping.
        voiced = (root+12,mid,top,root+24,top+12)
        for j,k in enumerate([0,2,3,7,9] if i%2==0 else [0,4,6,9,10]):
            air.put('harp',t+k,.118 if j==0 else .077, -.42+j*.18,voiced[j], 9-j)
        if i%8 in (0,3,5):
            air.put('bell', t+.15, .043, .43, rate=.78)
        if i%8==0:
            air.put('gong',t,.079,-.4,rate=.8,dur=20,tail=1.5)
        # Chase ostinato.
        pattern = [0,2,3,5,6,8,9,11] if i%2==0 else [0,3,4,6,8,10,11]
        for j,k in enumerate(pattern):
            p = (root,root+7,root,root+12,root+12,root+7,root,mid)[j]
            inst = 'spic'+str(1+((i+j)%2)+(2 if p>=46 else 0))
            pulse.put(inst,t+k-.32,.228 if k%3==0 else .147, -.21,p,1.43,tail=.19)
        for k,pos in zip([2,5,8,10] if i%4!=3 else [1,3,7,8,11],[1,2,3,4,2]):
            pulse.put('marimba',t+k,.096,.32,voiced[pos],4)
        pulse.put('boom',t,.46,dur=9)
        for j,k in enumerate([0,3,5,8,10] if i%2==0 else [0,2,6,8,9,11]):
            pulse.put(['drum1','drum2'][j%2],t+k,.42 if k%3==0 else .22, (-1)**j*.18,rate=.82)
        for k in [2,6,7,9,11] if i%2==0 else [3,5,6,10]:
            pulse.put('congo1' if k%2 else 'congo2',t+k,.136, .4 if k%2 else -.4, rate=.94)
        for k in (3,9):
            pulse.put('rim',t+k,.062,.27,rate=.79)
        for k in range(12):
            pulse.put('shake'+str(1+k%2),t+k,.051 if k%3==0 else .024, -.5,rate=.9)
        if i%4==3:
            for j,k in enumerate([9,9.67,10,10.5,11,11.67]):
                pulse.put('wood',t+k,.055+.016*j, -.42+j*.12,rate=.94)
        if i%8==7:
            for j in range(7):
                pulse.put('drum2',t+8+.5*j,.09+.045*j,rate=.71+j*.085)
            pulse.put('boom',t+9,.41,.13,rate=.87)
    for t,p,d in MOTIF:
        air.put('flute' if p<73 else 'pipe',t-.19,.143,-.17,p,d,attack=.038,tail=.14)
        # End phrase in the lower register; double the main call in horns.
        q = p-12
        air.put('brass' if q>=58 else 'horn',t+191.68,.176,.05,q,d,attack=.064,tail=.24)
        if t<72:
            air.put('pipe' if p>72 else 'flute',t+191.88,.085,-.33,p,d,attack=.11,tail=.2)
    for t,p,d in BRIDGE:
        air.put('horn' if p<58 else 'brass',t-.27,.18,.13,p,d,attack=.07,tail=.19)
    for t,p,d in [(133,72,2),(135,76,6),(151,77,3),(154,76,2),(156,74,8),(183,76,2),(186,72,3)]:
        air.put('pipe',t,.112,-.23,p,d)
    air.finish('aurore',2.93,.61,.145)
    pulse.finish('fuite',1.72,.35,.152)


if __name__ == '__main__':
    score()
