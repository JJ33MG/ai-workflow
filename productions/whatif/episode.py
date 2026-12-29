"""What If, the machinery every episode in the new style shares (kit2.py + worlds.py): voice timing, the fixed number read-out,
the camera, the fixed ending, stills, render (frames piped to ffmpeg, never PNGs on disk), sound, captions and the own checks.
An episode is one file with NAME, LINES, ASSETS(), shots(at, total), FX and `if __name__ == "__main__": main(sys.modules[__name__])`.
Commands: say | plan | stills 0.5,1.2 [out.jpg] | render out.mp4 | sound out.mp4 | check out.mp4 | strip out.mp4 12.3 out.png | clean
See NIEUWE_STIJL.md."""
import json, math, os, re, subprocess, sys
from kit2 import *
from worlds import *
WORK = os.environ.get("WN", "/tmp/claude-0/wn"); VOICE = ("am_michael", 1.15); LEAD, GAP = .08, .14
A = {}; _p = {}
def folder(name): d = f"{WORK}/{name}"; os.makedirs(f"{d}/v", exist_ok=True); return d
def dur(p): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p]))
def plan(lines, D):
    """at[key] = (start of its picture, start of the voice, length of the voice), and the length of the film."""
    t = 0; at = {}
    for k, _, hold in lines: L = dur(f"{D}/v/{k}.wav"); at[k] = (t, t + LEAD, L); t += LEAD + L + GAP + hold
    return at, round(t * FPS) / FPS
def num(c, txt, sub, t, y=430, col=CREAM, size=190, x=540, fit=880, sub2=None):
    """The fixed number read-out: letters that land, one line under them, a second one only when it is needed."""
    k = spring(t, 2.6, .42) if t > 0 else 0
    if k <= .01: return
    solid_text(c, txt, x, y, size, col, fit=fit, sx=k, sy=k * (1 + .08 * jolt(t)))
    if sub: small(c, sub, x, y + 96, 66, w="ExtraBold", a=ease((t - .12) / .2), fit=fit)
    if sub2: small(c, sub2, x, y + 168, 52, a=ease((t - .2) / .2), fit=fit)
def pose(name, ks, T, start=None):
    """A Pose made once per shot."""
    if name not in _p: _p[name] = Pose(ks, T + .5, start)
    return _p[name]
def cam2(c, t, amp=0, roll=0, zoom=1.0, cx=540, cy=900, f=13, dx=0, dy=0):
    """The camera of a flat shot: shake (amp px), roll, zoom, pan. Saves the canvas: end the shot with c.restore(), text after it."""
    c.save(); x, y = amp * math.sin(t * f * 2.1 + 1) + amp * .5 * math.sin(t * 41), amp * math.sin(t * f * 2.7) + amp * .5 * math.sin(t * 37 + 2)
    c.translate(cx + x + dx, cy + y + dy); c.rotate(roll + amp * .02 * math.sin(t * 19)); k = zoom * 1.05; c.scale(k, k); c.translate(-cx, -cy)
def ending(c, t, y=330):
    """The fixed last words; the picture behind them belongs to the episode."""
    solid_text(c, "Which", 540, y, 150, CREAM, fit=900); solid_text(c, "what if next?", 540, y + 150, 160, CORAL, fit=900, sy=1 + .1 * jolt(t - .3))
    pill(c, "SUBSCRIBE for tomorrow's what if", 540, y + 275, 46, s=spring(t - 1.12, 2.4, .5) if t > 1.12 else .001)
def srt(lines, at, path):
    def ts(x): ms = int(round(x * 1000)); return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"
    out = []
    for k, text, _ in lines:
        parts = [x for x in re.split(r"(?<=[.?:])\s+", text) if x]; n = sum(map(len, parts)); c0 = at[k][1]
        for x in parts: L = at[k][2] * len(x) / n; out.append((c0, c0 + L, x)); c0 += L
    open(path, "w").write("\n".join(f"{i + 1}\n{ts(a)} --> {ts(b)}\n{x}\n" for i, (a, b, x) in enumerate(out)))
def draw(ep, surf, i, sh, total):
    t = i / FPS; j = max(k for k, x in enumerate(sh) if x[0] <= t + 1e-6); a = sh[j][0]; b = sh[j + 1][0] if j + 1 < len(sh) else total
    c = surf.getCanvas(); c.resetMatrix(); c.clear(rgb((3, 4, 14))); c.save(); sh[j][1](c, t - a, b - a); c.restore(); brand(c); finish(surf, i, bloom=getattr(ep, "BLOOM", .5), vig=getattr(ep, "VIG", .42))
def strip8(mp4, start, out): subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", str(start), "-i", mp4, "-frames:v", "1", "-vf", "scale=270:-1,tile=8x1", out], check=True)
def check(mp4, sh=()):
    """Freezes of 0.4 s or longer, then the Brain's own technical check (size, length, loudness, peak, tones)."""
    err = subprocess.run(["ffmpeg", "-hide_banner", "-i", mp4, "-vf", "freezedetect=n=0.0005:d=0.4", "-an", "-f", "null", "-"], capture_output=True, text=True).stderr
    fr = [tuple(map(float, x)) for x in re.findall(r"freeze_start: ([\d.]+)[\s\S]*?freeze_duration: ([\d.]+)", err)]; print("freezes", fr or "none")
    js = f"{WORK}/_check.mts"; root = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../.."))
    open(js, "w").write(f'import {{ technicalCheck, decodeMono, longestTone }} from "{root}/src/lib/videoCheck.js";\nconst f = process.argv[2]!;\nconsole.log(JSON.stringify(await technicalCheck(f, {{ short: true }}))); console.log("longest tone", longestTone(await decodeMono(f))); process.exit(0);\n')
    print(subprocess.run([f"{root}/node_modules/.bin/tsx", js, os.path.abspath(mp4)], cwd=root, capture_output=True, text=True).stdout); os.remove(js)
def main(ep):
    D = folder(ep.NAME); cmd = sys.argv[1]
    if cmd == "say":
        from say import say
        only = sys.argv[2].split(",") if len(sys.argv) > 2 else None
        for k, x, _ in ep.LINES:
            if not only or k in only: say(getattr(ep, "SPOKEN", {}).get(k, x), VOICE[0], f"{D}/v/{k}.mp3", speed=VOICE[1])
        return
    if cmd == "strip": return strip8(sys.argv[2], sys.argv[3], sys.argv[4])
    if cmd == "clean": return subprocess.run(["rm", "-rf", D])
    if cmd == "check": return check(sys.argv[2])
    at, total = plan(ep.LINES, D); sh = ep.shots(at, total)
    if cmd == "plan": print(getattr(ep, "N", ""), "length", total); print("\n".join(f"{a:6.2f}  {(sh[k + 1][0] if k + 1 < len(sh) else total) - a:5.2f}  {f.__name__}" for k, (a, f) in enumerate(sh))); return
    if cmd in ("stills", "render"): surf = skia.Surface(W, H); ep.ASSETS()
    if cmd == "stills":                                                    # one contact sheet, straight from memory
        ims = []
        for x in sys.argv[2].split(","): draw(ep, surf, int(round(float(x) * FPS)), sh, total); ims.append(surf.makeImageSnapshot())
        q = int(os.environ.get("COLS", min(5, len(ims)))); w = int(os.environ.get("TW", 400)); h = w * H // W; o = skia.Surface(w * q, h * ((len(ims) + q - 1) // q)); m = o.getCanvas()
        for k, im in enumerate(ims): m.drawImageRect(im, skia.Rect.MakeXYWH(k % q * w, k // q * h, w - 4, h - 4), MIP, skia.Paint())
        o.makeImageSnapshot().save(sys.argv[3] if len(sys.argv) > 3 else f"{D}/stills.jpg", skia.kJPEG, 90); return
    if cmd == "render":
        n = int(round(total * FPS)); ff = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-maxrate", "6200k", "-bufsize", "9000k", "-pix_fmt", "yuv420p", "-threads", "2", f"{D}/pic.mp4"], stdin=subprocess.PIPE)
        for i in range(n):
            draw(ep, surf, i, sh, total); ff.stdin.write(surf.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType).tobytes())
            if i % 150 == 0: print(i, n, flush=True)
        ff.stdin.close(); assert ff.wait() == 0
    from mix import mix, AAC, loudness
    out = sys.argv[2]; st = {f.__name__: a for a, f in sh}; ln = {f.__name__: (sh[k + 1][0] if k + 1 < len(sh) else total) - a for k, (a, f) in enumerate(sh)}
    fx = [(k, max(0, st[n] + (ln[n] * .52 if d == "h" else d) - (.05 if k == "wind" else 0)), g, L) for k, n, d, g, L in ep.FX]
    m = mix([(f"{D}/v/{k}.wav", at[k][1]) for k, _, _ in ep.LINES], fx, f"{WORK}/music.mp3", total, f"{D}/audio.wav", f"{D}/mixwork"); subprocess.run(["rm", "-rf", f"{D}/mixwork"])
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", f"{D}/pic.mp4", "-i", f"{D}/audio.wav", "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", *AAC, "-t", f"{total:.3f}", "-movflags", "+faststart", out], check=True)
    srt(ep.LINES, at, out[:-4] + ".srt"); print(m, "file", loudness(out), "length", total)
