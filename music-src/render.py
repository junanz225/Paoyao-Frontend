"""Renders the background music (original compositions) to public/music/*.mp3.
Usage: python music-src/render.py   (needs numpy, scipy, ffmpeg)

Each file is [last PAD s of the loop] + loop + [first PAD s], so the player can loop
between PAD/2 and PAD/2 + length without a gap, whatever delay the mp3 encoder adds.
"""
import os, subprocess, sys
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, fftconvolve, lfilter, sosfilt

SR, PAD, TAIL = 44100, 0.5, 6.0
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), "..", "public", "music")
rng = np.random.default_rng(4)
STEP = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)

def hz(n): return 440 * 2 ** ((STEP[n[0]] + 12 * (int(n[1:]) + 1) - 69) / 12)
def lowpass(x, f, order=2): return sosfilt(butter(order, f, fs=SR, output="sos"), x)

def pluck(f, dur, bright=3500, t60=2.2):
    """Karplus-Strong string, a bit like a guzheng."""
    n = int(SR * dur)
    period = SR / f
    N = int(period) - 1
    frac = period - 1 - N
    exc = np.zeros(n)
    burst = lowpass(rng.uniform(-1, 1, int(period) + 400), bright)[400:]
    m = min(n, len(burst)); exc[:m] = burst[:m] - burst[:m].mean()
    p = int(period * 0.21) + 1               # plucking position
    exc[p:] -= 0.8 * exc[:-p].copy()
    fb = 10 ** (-3 / (f * t60)) * np.convolve([0.08, 0.84, 0.08], [1 - frac, frac])
    y = lfilter([1], np.concatenate([[1], np.zeros(N - 1), -fb]), exc)
    y *= np.minimum(1, np.arange(n) / 60) * np.minimum(1, (n - np.arange(n)) / 2500)
    return y / (np.abs(y).max() + 1e-9)

def flute(f, dur):
    """Soft bamboo flute: few harmonics, late vibrato, a little breath."""
    n = int(SR * (dur + 0.12)); t = np.arange(n) / SR
    vib = 0.0045 * np.sin(2 * np.pi * 5.1 * t) * np.clip((t - 0.25) / 0.4, 0, 1)
    ph = 2 * np.pi * np.cumsum(f * (1 + vib - 0.012 * np.exp(-t / 0.03))) / SR
    y = np.sin(ph) + 0.22 * np.sin(2 * ph) + 0.09 * np.sin(3 * ph) + 0.03 * np.sin(4 * ph)
    y += 0.05 * lowpass(rng.normal(size=n), min(6000, f * 3))
    env = np.minimum(1, t / 0.06) * np.clip((dur + 0.12 - t) / 0.16, 0, 1) * (0.82 + 0.18 * np.exp(-t / 0.5))
    return y * env / 1.3

def bass(f, dur):
    t = np.arange(int(SR * dur)) / SR
    y = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t) + 0.08 * np.sin(6 * np.pi * f * t)
    return y * np.minimum(1, t / 0.012) * np.exp(-t / 0.55) * np.clip((dur - t) / 0.05, 0, 1)

def wood(f):
    t = np.arange(int(SR * 0.16)) / SR
    return (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 2.42 * t)) * np.exp(-t / 0.028) * np.minimum(1, t / 0.001)

CHORDS = dict(C=("C2", ["C3", "G3", "C4", "E4"]), Am=("A2", ["A3", "C4", "E4", "A4"]), F=("F2", ["F3", "A3", "C4", "F4"]),
              G=("G2", ["G3", "B3", "D4", "G4"]), Dm=("D2", ["D3", "A3", "D4", "F4"]), Em=("E2", ["E3", "B3", "E4", "G4"]))

class Track:
    def __init__(self, name, bpm, bars):
        self.name, self.beat, self.len = name, 60 / bpm, bars * 4 * 60 / bpm
        self.dry = np.zeros((int(SR * (self.len + TAIL)), 2)); self.wet = self.dry.copy()
    def add(self, y, beat, vol, pan=0.0, send=0.25):
        i = int(SR * max(0, beat * self.beat + rng.normal(0, 0.004)))   # human timing
        y = y[: len(self.dry) - i] * vol * rng.uniform(0.92, 1.05)
        st = np.stack([y * np.sqrt((1 - pan) / 2), y * np.sqrt((1 + pan) / 2)], 1) * 1.414
        self.dry[i:i + len(y)] += st; self.wet[i:i + len(y)] += st * send
    def melody(self, text, start, inst, vol, octave=0, pan=0.0):
        b = start
        for bar in text.strip().split("|"):
            total = 0
            for tok in bar.split():
                n, d = tok.split(":"); d = float(d)
                if n != "R":
                    f = hz(n) * 2 ** octave
                    if inst == "flute": self.add(flute(f, d * self.beat * 0.94), b, vol, pan, 0.42)
                    else: self.add(pluck(f, 2.4, 4200, 1.7), b, vol, pan, 0.3)
                b += d; total += d
            assert abs(total - 4) < 1e-6, (self.name, bar)
    def finish(self):
        n = int(SR * 1.9); t = np.arange(n) / SR
        ir = np.stack([lowpass(rng.normal(size=n), 3200) * np.exp(-t / 0.38) for _ in range(2)], 1)
        ir[:int(SR * 0.012)] = 0; ir /= np.sqrt((ir ** 2).sum(0))
        mix = self.dry + np.stack([fftconvolve(self.wet[:, c], ir[:, c])[:len(self.wet)] for c in (0, 1)], 1)
        L = int(SR * self.len)
        loop = mix[:L].copy(); loop[:len(mix) - L] += mix[L:]             # ringing notes wrap round
        loop = np.tanh(loop / np.percentile(np.abs(loop), 99.9) * 0.75) * 0.8
        p = int(SR * PAD)
        full = np.concatenate([loop[-p:], loop, loop[:p]])
        os.makedirs(OUT, exist_ok=True)
        wav = f"/tmp/{self.name}.wav"; wavfile.write(wav, SR, (full * 32767).astype(np.int16))
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-b:a", "128k", f"{OUT}/{self.name}.mp3"], check=True)
        print(self.name, "loop seconds:", round(L / SR, 4))

def teahouse():
    """Slow and airy: flute over rolling guzheng."""
    A = """E5:1.5 D5:.5 C5:1 D5:1 | E5:1 G5:1 A5:2 | A5:1.5 G5:.5 E5:1 C5:1 | D5:3 R:1 |
           E5:1.5 D5:.5 C5:1 D5:1 | E5:1 D5:.5 C5:.5 A4:2 | A4:1 C5:1 D5:1 E5:.5 D5:.5 | C5:3 R:1"""
    B = """A5:1.5 C6:.5 A5:1 G5:1 | E5:1 G5:1 E5:2 | D5:1.5 E5:.5 G5:1 A5:1 | G5:3 R:1 |
           A5:1 G5:.5 A5:.5 C6:1 A5:1 | G5:1.5 E5:.5 D5:1 E5:1 | D5:1 C5:1 A4:1 C5:1 | D5:3 R:1"""
    ca, cb = "C Am F G C Am Dm C".split(), "F C Dm G F Em Dm G".split()
    tr = Track("teahouse", 88, 24)
    tr.melody(A, 0, "flute", .17, pan=.1); tr.melody(B, 32, "pluck", .50, pan=.15); tr.melody(A, 64, "flute", .155, pan=.1)
    tr.melody(A, 64, "pluck", .20, pan=-.2)
    for i, ch in enumerate(ca + cb + ca):
        b, (root, notes) = i * 4, CHORDS[ch]
        tr.add(bass(hz(root), 1.5), b, .30, send=.05); tr.add(bass(hz(root), 1.2), b + 2, .20, send=.05)
        for k, j in enumerate([0, 1, 2, 3, 2, 1, 2, 1]):
            tr.add(pluck(hz(notes[j]), 2.6, 2200), b + k / 2, .21 if k % 4 == 0 else .15, -.3 + .12 * j)
        if i >= 8:
            tr.add(wood(620), b + 1, .045, .35); tr.add(wood(620), b + 3, .045, .35); tr.add(wood(830), b + 3.5, .03, .35)
    tr.finish()

def lucky_hand():
    """Bouncy and playful: plucked tune, flute in the middle."""
    A = """G5:.5 G5:.5 E5:.5 G5:.5 A5:1 G5:1 | E5:.5 D5:.5 E5:.5 G5:.5 D5:1.5 R:.5 | E5:.5 E5:.5 D5:.5 E5:.5 G5:1 E5:1 | D5:.5 C5:.5 A4:.5 C5:.5 D5:1.5 R:.5 |
           G5:.5 G5:.5 E5:.5 G5:.5 A5:1 G5:1 | C6:.5 A5:.5 G5:.5 A5:.5 C6:1 A5:1 | G5:.5 E5:.5 D5:.5 E5:.5 G5:.5 E5:.5 D5:1 | C5:1 E5:.5 D5:.5 C5:1.5 R:.5"""
    B = """A5:2 C6:1 A5:1 | G5:2 E5:2 | A5:1 G5:1 E5:1 D5:1 | G5:3 R:1 |
           A5:2 C6:1 D6:1 | C6:1 A5:1 G5:2 | E5:1 G5:1 D5:1 E5:1 | C5:3 R:1"""
    ca, cb = "C G Am G C F G C".split(), "F C Dm G F Am G C".split()
    tr = Track("lucky-hand", 112, 32)
    for s in (0, 32, 96): tr.melody(A, s, "pluck", .40, pan=.12)
    tr.melody(A, 96, "flute", .09, pan=-.15); tr.melody(B, 64, "flute", .155, pan=-.1)
    for i, ch in enumerate(ca + ca + cb + ca):
        b, (root, notes) = i * 4, CHORDS[ch]
        tr.add(bass(hz(root), .8), b, .32, send=.04); tr.add(bass(hz(root) * 1.5, .8), b + 2, .24, send=.04)
        for off in (1, 3):
            for j in (1, 2, 3): tr.add(pluck(hz(notes[j]), 1.0, 2400, .9), b + off + .012 * j, .12, -.35 + .1 * j)
        if i >= 8:
            for k, v in ((0, .05), (1.5, .03), (2, .045), (3, .035), (3.5, .03)): tr.add(wood(760 if k in (0, 2) else 980), b + k, v, .4)
    tr.finish()

teahouse(); lucky_hand()
