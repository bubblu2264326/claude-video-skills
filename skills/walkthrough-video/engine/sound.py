"""Makes the engine's sound effects and a soft background music bed, from code (no licences, no downloads).

Usage: python -I sound.py <out_dir>            -> sfx/*.wav + music/*.wav (skips files that exist)
Pure standard library, so it runs on any Python 3. Takes ~1 min the first time.

Sounds:  tick (click), type (key), pop (note appears), whoosh (zoom), swish (label slides in),
         scribble (pen drawing), ding (whiteboard node), riser (intro)
Music:   calm (soft pad, Cmaj7 Am7 Fmaj7 G6, 64 s loop), focus (darker pulse pad, 64 s loop)
"""
import math, os, random, struct, sys, wave

SR = 44100
OUT = sys.argv[1] if len(sys.argv) > 1 else "."


def write(path, left, right=None):
    right = right or left
    peak = max(1e-9, max(max(abs(x) for x in left), max(abs(x) for x in right)))
    g = 0.89 / peak if peak > 0.89 else 1.0
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with wave.open(path, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(b"".join(struct.pack("<hh", int(a * g * 32767), int(b * g * 32767)) for a, b in zip(left, right)))


def env(n, a, r, sustain=1.0):
    """attack a, release r (samples); linear in, exponential-ish out"""
    out = []
    for i in range(n):
        if i < a: v = i / max(1, a)
        elif i > n - r: v = sustain * ((n - i) / max(1, r)) ** 2
        else: v = sustain
        out.append(v)
    return out


def lowpass(x, cutoff):
    a = 1 - math.exp(-2 * math.pi * cutoff / SR)
    y, s = [], 0.0
    for v in x:
        s += a * (v - s); y.append(s)
    return y


def highpass(x, cutoff):
    lp = lowpass(x, cutoff)
    return [a - b for a, b in zip(x, lp)]


def noise(n, seed):
    rnd = random.Random(seed)
    return [rnd.uniform(-1, 1) for _ in range(n)]


def sfx():
    d = os.path.join(OUT, "sfx")
    jobs = {}

    def tick():
        n = int(0.04 * SR)
        e = env(n, 20, n - 20)
        return [0.5 * e[i] * math.sin(2 * math.pi * 2300 * i / SR) + 0.25 * e[i] * math.sin(2 * math.pi * 4100 * i / SR) for i in range(n)]
    jobs["tick"] = tick

    def typ():
        n = int(0.025 * SR)
        x = highpass(noise(n, 3), 2500)
        e = env(n, 10, n - 10)
        return [0.6 * a * b for a, b in zip(x, e)]
    jobs["type"] = typ

    def pop():
        n = int(0.16 * SR)
        out = []
        for i in range(n):
            t = i / SR
            f = 520 + 380 * math.exp(-t * 40)
            out.append(0.55 * math.exp(-t * 22) * math.sin(2 * math.pi * f * t))
        return out
    jobs["pop"] = pop

    def whoosh():
        n = int(0.55 * SR)
        x = noise(n, 5)
        out, s = [], 0.0
        for i, v in enumerate(x):  # sweeping lowpass
            c = 300 + 2600 * math.sin(math.pi * i / n) ** 2
            a = 1 - math.exp(-2 * math.pi * c / SR)
            s += a * (v - s)
            out.append(s * math.sin(math.pi * i / n) ** 1.5 * 0.9)
        return out
    jobs["whoosh"] = whoosh

    def swish():
        n = int(0.3 * SR)
        x = highpass(noise(n, 9), 1800)
        return [0.45 * v * math.sin(math.pi * i / n) ** 2 for i, v in enumerate(x)]
    jobs["swish"] = swish

    def scribble():  # marker on a whiteboard: band-passed noise with stroke rhythm
        n = int(0.9 * SR)
        x = lowpass(highpass(noise(n, 11), 900), 5000)
        rnd = random.Random(4)
        strokes = [rnd.uniform(7, 11) for _ in range(4)]
        out = []
        for i, v in enumerate(x):
            t = i / SR
            m = 0.55 + 0.45 * math.sin(2 * math.pi * strokes[int(t * 4) % 4] * t)
            fade = min(1, t / 0.04, (n / SR - t) / 0.12)
            out.append(0.5 * v * m * fade)
        return out
    jobs["scribble"] = scribble

    def ding():
        n = int(0.9 * SR)
        out = []
        for i in range(n):
            t = i / SR
            e = math.exp(-t * 5)
            out.append(0.4 * e * (math.sin(2 * math.pi * 1318.5 * t) + 0.5 * math.sin(2 * math.pi * 2637 * t) * math.exp(-t * 8)))
        return out
    jobs["ding"] = ding

    def riser():
        n = int(1.6 * SR)
        x = highpass(noise(n, 13), 1200)
        return [0.35 * v * (i / n) ** 2 * (1 if i < n * 0.94 else (n - i) / (n * 0.06)) for i, v in enumerate(x)]
    jobs["riser"] = riser

    for name, fn in jobs.items():
        p = os.path.join(d, name + ".wav")
        if not os.path.exists(p):
            write(p, fn())
    print("sfx:", ", ".join(jobs))


def note(name):
    names = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}
    return 440 * 2 ** ((names[name[0]] + (1 if "#" in name else 0) + 12 * (int(name[-1]) - 4) - 9) / 12)


def pad(chords, seconds_per, bright, seed, pulse=False):
    total = int(len(chords) * seconds_per * SR)
    L = [0.0] * total; R = [0.0] * total
    rnd = random.Random(seed)
    for ci, ch in enumerate(chords):
        start = int(ci * seconds_per * SR)
        n = int((seconds_per + 2.5) * SR)  # overlap into the next chord
        e = env(n, int(1.8 * SR), int(2.6 * SR))
        for nm in ch:
            f = note(nm)
            for det, pan in ((-0.12, 0.25), (0.11, 0.75)):
                ph = rnd.random() * 6.28
                ff = f * 2 ** (det / 12 / 8)
                for i in range(n):
                    k = start + i
                    if k >= total: k -= total  # wrap so the loop is seamless
                    t = i / SR
                    v = math.sin(2 * math.pi * ff * t + ph) + 0.18 * math.sin(4 * math.pi * ff * t + ph)
                    v *= e[i] * 0.06
                    if pulse:
                        v *= 0.75 + 0.25 * math.sin(2 * math.pi * 1.5 * t)
                    L[k] += v * (1 - pan); R[k] += v * pan
    L = lowpass(L, bright); R = lowpass(R, bright)
    # gentle slow swell
    for i in range(total):
        s = 0.85 + 0.15 * math.sin(2 * math.pi * i / (16 * SR))
        L[i] *= s; R[i] *= s
    return L, R


def music():
    d = os.path.join(OUT, "music")
    beds = {
        "calm": dict(chords=[["C3", "E4", "G4", "B4"], ["A2", "E4", "G4", "C5"], ["F2", "A4", "C5", "E5"], ["G2", "B4", "D5", "E5"]] * 2, seconds_per=8, bright=1800, seed=1),
        "focus": dict(chords=[["D3", "F4", "A4", "C5"], ["A#2", "D4", "F4", "A4"], ["F2", "A4", "C5", "E5"], ["C3", "E4", "G4", "D5"]] * 2, seconds_per=8, bright=1300, seed=2, pulse=True),
    }
    for name, kw in beds.items():
        p = os.path.join(d, name + ".wav")
        if not os.path.exists(p):
            write(p, *pad(**kw))
    print("music:", ", ".join(beds))


sfx()
music()
print("SOUND DONE ->", OUT)
