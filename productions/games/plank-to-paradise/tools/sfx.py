"""Synthesizes the game's sound effects (our own, no outside samples) into assets/sfx/*.mp3, and prepares the
Mixkit music (assets/music/). Soft envelopes, low-passed, plucked or noise based: no beeps or held pure tones.
Usage: python3 tools/sfx.py /path/to/mixkit-443.mp3 /path/to/mixkit-871.mp3"""
import pathlib, subprocess, sys, wave
import numpy as np

SR = 44100
HERE = pathlib.Path(__file__).resolve().parent.parent
OUT = HERE / "assets/sfx"
rng = np.random.default_rng(5)


def t(d): return np.arange(int(SR * d)) / SR
def noise(d): return rng.standard_normal(int(SR * d))


def lowpass(x, fc):
    a = np.exp(-2 * np.pi * fc / SR); y = np.zeros_like(x); s = 0.0
    for i, v in enumerate(x): s = (1 - a) * v + a * s; y[i] = s
    return y


def lp(x, fc, order=2):
    for _ in range(order): x = lowpass(x, fc)
    return x


def hp(x, fc): return x - lp(x, fc, 1)
def env(d, a, r): tt = t(d); return np.minimum(1, tt / max(a, 1e-4)) * np.exp(-tt / r)


def pluck(freq, d, bright=0.5):
    n = int(SR / freq); buf = rng.uniform(-1, 1, n); out = np.zeros(int(SR * d))
    for i in range(len(out)):
        out[i] = buf[i % n]; buf[i % n] = 0.5 * (buf[i % n] + buf[(i + 1) % n]) * (0.994 + 0.004 * bright)
    return out * env(d, 0.003, d / 3)


def mallet(freq, d):
    tt = t(d)
    return (np.sin(2 * np.pi * freq * tt) + 0.25 * np.sin(2 * np.pi * freq * 3.9 * tt) * np.exp(-tt / 0.05)) * env(d, 0.004, d / 4)


def glide(f0, f1, d):
    tt = t(d); f = np.geomspace(f0, f1, len(tt)); ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * env(d, 0.01, d / 2.5)


def at(total, *parts):
    out = np.zeros(int(SR * total))
    for start, x in parts:
        i = int(SR * start); n = min(len(x), len(out) - i); out[i:i + n] += x[:n]
    return out


def sounds():
    s = {}
    w = noise(0.45); s["throw"] = hp(lp(w, 1800), 300) * np.sin(np.linspace(0, np.pi, len(w))) ** 2
    s["splash"] = lp(noise(0.5), 1400) * env(0.5, 0.005, 0.12) + 0.4 * at(0.5, (0.05, glide(420, 200, 0.12)), (0.14, glide(360, 180, 0.1)))
    s["splashBig"] = lp(noise(1.2), 900) * env(1.2, 0.01, 0.35) + 0.3 * lp(noise(1.2), 300) * env(1.2, 0.05, 0.5)
    ticks = [(i / 16, lp(hp(noise(0.03), 900), 2500) * env(0.03, 0.001, 0.006)) for i in range(8)]
    s["reel"] = at(0.5, *ticks)
    s["pickup"] = at(0.45, (0, pluck(659, 0.3)), (0.07, pluck(880, 0.35)))
    s["craft"] = at(0.8, (0, lp(noise(0.1), 900) * env(0.1, 0.001, 0.02) + mallet(180, 0.1)), (0.12, lp(noise(0.1), 900) * env(0.1, 0.001, 0.02) + mallet(200, 0.1)),
                    (0.28, pluck(523, 0.45)), (0.33, pluck(659, 0.45)), (0.38, pluck(784, 0.45)))
    s["place"] = lp(noise(0.25), 500) * env(0.25, 0.002, 0.05) + 0.8 * mallet(110, 0.25)
    s["eat"] = at(0.45, *[(i * 0.12, lp(hp(noise(0.07), 1500), 4000) * env(0.07, 0.002, 0.02)) for i in range(3)])
    s["drink"] = at(0.5, (0, glide(340, 220, 0.14)), (0.18, glide(320, 200, 0.14))) * 0.8
    s["bite"] = lp(noise(0.4), 700) * env(0.4, 0.003, 0.08) + mallet(70, 0.4) + at(0.4, (0.08, lp(hp(noise(0.1), 1200), 3000) * env(0.1, 0.002, 0.03)))
    s["hit"] = lp(noise(0.22), 900) * env(0.22, 0.002, 0.04) + mallet(130, 0.22)
    s["fishbite"] = glide(620, 260, 0.16)
    s["catch"] = at(0.7, (0, pluck(523, 0.45)), (0.08, pluck(659, 0.45)), (0.16, pluck(784, 0.5)), (0.24, pluck(1047, 0.45)))
    s["fail"] = at(0.5, (0, pluck(392, 0.3, 0)), (0.12, pluck(294, 0.35, 0)))
    s["goal"] = at(1.3, (0, mallet(523, 0.7)), (0.1, mallet(659, 0.7)), (0.2, mallet(784, 0.8)), (0.3, mallet(1047, 1.0)))
    s["thunder"] = lp(noise(2.6), 160, 3) * (env(2.6, 0.15, 0.9) + 0.6 * at(2.6, (0.4, env(1.5, 0.05, 0.5))))
    s["wave"] = lp(noise(1.4), 700) * np.sin(np.linspace(0, np.pi, int(SR * 1.4))) ** 1.5
    s["warn"] = at(1.4, (0, lp(glide(220, 196, 0.55) + 0.3 * glide(440, 392, 0.55), 900)), (0.6, lp(glide(196, 165, 0.6) + 0.3 * glide(392, 330, 0.6), 900)))
    s["death"] = at(1.4, (0, pluck(392, 0.5, 0)), (0.2, pluck(330, 0.5, 0)), (0.4, pluck(262, 0.8, 0)))
    s["sleep"] = at(1.6, (0, mallet(784, 1.0)), (0.25, mallet(659, 1.0)), (0.5, mallet(523, 1.1)))
    s["click"] = lp(noise(0.05), 2500) * env(0.05, 0.001, 0.008) + 0.5 * mallet(600, 0.05)
    s["nope"] = at(0.3, (0, mallet(220, 0.1)), (0.12, mallet(196, 0.12)))
    s["recover"] = at(1.0, (0, pluck(392, 0.5)), (0.1, pluck(523, 0.5)), (0.2, pluck(659, 0.5)), (0.3, pluck(784, 0.6)))
    # loops (seamless: crossfade the tail into the head)
    def loop(x, fade=1.0):
        n = int(SR * fade); head, tail = x[:n], x[-n:]; r = np.linspace(0, 1, n)
        return np.concatenate([tail * (1 - r) + head * r, x[n:-n]])
    base = lp(noise(9), 420, 3); mod = 0.65 + 0.35 * np.sin(2 * np.pi * t(9) / 4.5)
    s["ocean"] = loop(base * mod)
    s["rain"] = loop(hp(lp(noise(5), 5000), 900) + 0.5 * lp(noise(5), 400))
    return s


def write(name, x, peak_db):
    x = x / (np.max(np.abs(x)) + 1e-9) * 10 ** (peak_db / 20)
    wav = OUT / f"{name}.wav"
    with wave.open(str(wav), "wb") as f:
        f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes((x * 32767).astype(np.int16).tobytes())
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(wav), "-codec:a", "libmp3lame", "-b:a", "64k", str(OUT / f"{name}.mp3")], check=True)
    wav.unlink()


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    quiet = {"reel": -12, "click": -14, "ocean": -10, "rain": -12, "thunder": -4, "throw": -8}
    for name, x in sounds().items(): write(name, x, quiet.get(name, -4))
    music = HERE / "assets/music"; music.mkdir(parents=True, exist_ok=True)
    for src, name in zip(sys.argv[1:3], ["ocean", "storm"]):
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-ac", "1", "-af", "loudnorm=I=-20:TP=-3:LRA=11", "-ar", "44100",
                        "-codec:a", "libmp3lame", "-b:a", "80k", str(music / f"{name}.mp3")], check=True)
    print("ok")
