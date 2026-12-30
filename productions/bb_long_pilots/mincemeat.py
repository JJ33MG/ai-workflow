"""Proof 3: 'How a Dead Man Fooled Hitler' (Operation Mincemeat), 1920x1080, 30 fps. Shots follow the voice (timeline.json).
run.sh mincemeat.py stills OUT T... | sheet OUT | frames OUTDIR (2 per shot) | render PART PARTS"""
import sys, json, subprocess
from kit25 import *
import mincemeat_scenes as S
TL = json.load(open(S.D + "timeline.json")); K = {x["key"]: x for x in TL["lines"]}; TOTAL = TL["total"]
a, e = (lambda k: K[k]["start"] - .10), (lambda k: K[k]["end"])
SHOTS = [(0, S.s_under), (a("a2"), S.s_under2), (a("b2"), S.s_boat), (lerp(a("b2"), a("b3"), .46), S.s_find), (a("b3"), S.s_case), (a("b4"), S.s_open), (a("c1"), S.s_card), (a("c2"), S.s_never),
 (a("d1"), S.s_office), (a("d2"), S.s_map1), (a("d3"), S.s_map2), (a("d4"), S.s_landing), (a("e1"), S.s_uniform), (a("e2"), S.s_pocket), (a("e4"), S.s_bank), (a("e5"), S.s_stamp), (a("f1"), S.s_greece),
 (a("f2"), S.s_lash), (a("f3"), S.s_fold), (a("g1"), S.s_surface), (a("g2"), S.s_deck), (a("g3"), S.s_drift), (a("h1"), S.s_back), (a("h2"), S.s_seal), (a("h3"), S.s_gone), (a("i1"), S.s_tankmap),
 (lerp(a("i1"), a("i2"), .55), S.s_column), (a("i2"), S.s_sicily), (lerp(a("i2"), a("j2"), .55), S.s_ramp), (a("j2"), S.s_grave)]
at = lambda f: next(s[0] for s in SHOTS if s[1] is f)
S.STAMP[0] = lerp(K["e6"]["start"], K["e6"]["end"], .72) - at(S.s_stamp); S.GONE[0] = K["h3"]["end"] - .42 - at(S.s_gone)
def shot(i, t):
    """Shot i at time t with its own clean canvas."""
    t0 = SHOTS[i][0]; t1 = SHOTS[i + 1][0] if i + 1 < len(SHOTS) else TOTAL; return SHOTS[i][1], t - t0, t1 - t0
SUR = None
def frame(n):
    global SUR
    if SUR is None: SUR = skia.Surface(W, H)
    c = SUR.getCanvas(); t = n / FPS; i = max(k for k, s in enumerate(SHOTS) if s[0] <= t + 1e-6); f, q, d = shot(i, t); c.save(); c.resetMatrix(); c.clear(0xFF000000); f(c, q, d); c.restore()
    if TOTAL - t < .6: c.drawPaint(paint(al(0xFF000000, 1 - (TOTAL - t) / .6)))
    finish(c, n); return SUR
def arr(n): return np.array(frame(n).makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType))[..., :3]
if __name__ == "__main__":
    m = sys.argv[1]
    if m == "stills":
        from PIL import Image
        ts = [float(x) for x in sys.argv[3:]]; ims = [Image.fromarray(arr(round(t * FPS))) for t in ts]; k = 960; s = Image.new("RGB", (k * min(2, len(ims)), 540 * ((len(ims) + 1) // 2))); [s.paste(x.resize((k, 540), Image.LANCZOS), (i % 2 * k, i // 2 * 540)) for i, x in enumerate(ims)]; s.save(sys.argv[2], quality=88)
    if m == "times": [print(round(s[0], 2), s[1].__name__, round((SHOTS[i + 1][0] if i + 1 < len(SHOTS) else TOTAL) - s[0], 2)) for i, s in enumerate(SHOTS)]
    if m == "render":
        p, n = int(sys.argv[2]), int(sys.argv[3]); N = round(TOTAL * FPS); a0, b0 = N * p // n, N * (p + 1) // n; o = f"{S.D}part{p}.mp4"
        ff = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "veryfast", "-crf", "14", "-threads", "1", "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-vf", "scale=out_color_matrix=bt709:out_range=tv", o], stdin=subprocess.PIPE)
        for i in range(a0, b0): ff.stdin.write(arr(i).tobytes()); i % 60 or print(i - a0, "/", b0 - a0, flush=True)
        ff.stdin.close(); assert ff.wait() == 0; print("done", p)
