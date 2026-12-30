"""Shared second half: score (SEC, hush, DRUMS), room, voice, mix to -14.2 LUFS with the peak under -1.5 dBTP."""
for a_, b_, (BA, TU, bt) in SEC:
    t = a_ + .02; i = 0
    while t < b_ - .1:
        if not any(p <= t < q for p, q in hush):
            m, l = BA[i % len(BA)], TU[i % len(TU)]
            if m: put(pluck(hz(m), .55, .35, .985), t, .62, -.12, MU)
            if l and (BA is not SNEAK[0] or i % 64 < 48): put(pluck(hz(l), .8, .7), t + .004 * R.random(), .34, .25, MU)
            if i % (4 if bt > .22 else 8) == 0: drum(t, .5 if i % 8 == 0 else .3)
            if i % 2 and bt <= .25: put(noise(.05, 3000, 9000) * env(int(.05 * SR), .001, .012), t, .10, .3, MU)
        t += bt; i += 1
for k in DRUMS: drum(S[k] + .01, 1., 46)
[put(pluck(hz(m), .9, .7), TOT - .62 + .09 * i, .4, 0, MU) for i, m in enumerate((69, 72, 76))]; drum(TOT - .35, .9)
ir = noise(1.1, 250, 4200) * env(int(1.1 * SR), .003, .22); ir[0] = 0
def room(x, w): n = len(x) + len(ir); X = np.stack([np.fft.irfft(np.fft.rfft(x[:, c], n) * np.fft.rfft(np.roll(ir, 211 * c), n), n)[:len(x)] for c in (0, 1)], 1); return x + X * w / (np.sqrt((ir ** 2).sum()) + 1e-9)
FX = room(FX, .16); MU = room(MU, .30); T_ = Q.O_ + "tmp_"
sf.write(T_ + "fx.wav", np.clip(FX * .4, -1, 1), SR); sf.write(T_ + "mu.wav", np.clip(MU * .4, -1, 1), SR)
vs = {}; vo = np.zeros(N)
for c in sorted({p[0][0] for p in PL}): v, sr = sf.read(Q.O_ + f"vo/vo_{c}.wav"); assert sr == SR; vs[c] = v if v.ndim == 1 else v.mean(1)
seg_ = []
for k, t, d, _, s0, *_ in PL:
    if seg_ and seg_[-1][3] == k[0] and abs(seg_[-1][2] - s0) < .002: seg_[-1][2] = s0 + d
    else: seg_.append([t, s0, s0 + d, k[0]])
for t, s0, s1, c in seg_:
    v = vs[c]; x = v[max(0, int(s0 * SR)):int(s1 * SR)].copy(); f = int(.02 * SR); x[:f] *= np.linspace(0, 1, f); x[-f:] *= np.linspace(1, 0, f); i = int(t * SR); x = x[:N - i]; vo[i:i + len(x)] += x
ev = np.sqrt(np.convolve(vo ** 2, np.ones(4800) / 4800, "same")); k = np.hanning(9600); duck = np.convolve(1 - np.clip(ev / .04, 0, 1), k / k.sum(), "same")[:, None]
db = lambda f, g: 10 ** ((g - M.loudness(f)[0]) / 20); gf, gm = db(T_ + "fx.wav", -23.5), db(T_ + "mu.wav", -26)
mx = vo[:, None] * np.ones((1, 2)) + FX * .4 * gf * (.42 + .58 * duck) + MU * .4 * gm * (.55 + .45 * duck); fo = int(.35 * SR); mx[-fo:] *= np.linspace(1, 0, fo)[:, None] ** .7
sf.write(T_ + "pre.wav", mx, SR, subtype="FLOAT"); g = -14.2 - M.loudness(T_ + "pre.wav")[0]
for _ in range(3):
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", T_ + "pre.wav", "-af", f"volume={g:.2f}dB,aresample=192000,alimiter=limit={10 ** (-2 / 20):.4f}:attack=2:release=70:level=0,aresample=48000", OUT], check=True); l = M.loudness(OUT); g += -14.2 - l[0]
[os.remove(T_ + x) for x in ("fx.wav", "mu.wav", "pre.wav")]; print("mix", l, round(TOT, 2), "s", seg_)
