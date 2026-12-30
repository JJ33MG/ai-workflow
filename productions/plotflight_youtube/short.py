"""A 9:16 Short/Reel: a clean flight (render.cjs &clean=1&still=1, so no black first frame), our voice, big captions, end card.
python3 short.py <workdir> <out.mp4>     workdir has flight.mp4, vo.wav and lines.json [{text, start, end}] (voicekit.narrate)"""
import json, re, subprocess, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
from branding import GOLD, NIGHT, SAND, sans
W, H, Y = 1080, 1920, 1215      # captions sit under the land and above the buttons of Shorts and Reels
NOTE = "Real land, an example. Not for sale."

def balanced(d, text, f):
    """As few lines as fit, then as narrow as they stay that few: no single word alone on the last line."""
    n = len(wrap(d, text, f)); w = 900
    while w > 300 and len(wrap(d, text, f, w - 20)) == n: w -= 20
    return wrap(d, text, f, w)

def wrap(d, text, f, w=900):
    out, cur = [], ""
    for word in text.split():
        t = f"{cur} {word}".strip()
        if d.textlength(t, font=f) > w and cur: out.append(cur); cur = word
        else: cur = t
    return out + [cur]

def card(text, first=False, last=False):
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(img); f = sans(104 if first else 84, 800); step = 116 if first else 98
    parts = re.split(r"(?<=[.])\s", text) if first else [text]        # the hook: the question gets its own lines, in gold
    lines = [l for p in parts for l in balanced(d, p, f)]; gold = len(balanced(d, parts[-1], f)) if first else 0; y = Y - (60 if first else 0)
    wash = Image.new("L", (W, H), 0); ImageDraw.Draw(wash).rectangle((40, y - 20, W - 40, y + step * len(lines) + 90), fill=150)
    img.paste(Image.new("RGBA", (W, H), (*NIGHT[:3], 255) if isinstance(NIGHT, tuple) else NIGHT), (0, 0), wash.filter(ImageFilter.GaussianBlur(60)))
    d = ImageDraw.Draw(img)
    for i, l in enumerate(lines):
        d.text(((W - d.textlength(l, font=f)) / 2, y + i * step), l, font=f, fill=GOLD if (first and i >= len(lines) - gold) or (last and "plotflight" in l) else SAND)
    if first or last:
        n = sans(34, 600); d.text(((W - d.textlength(NOTE, font=n)) / 2, y + step * len(lines) + 24), NOTE, font=n, fill=SAND)
    return img

if __name__ == "__main__":
    work, out = Path(sys.argv[1]), sys.argv[2]; lines = json.loads((work / "lines.json").read_text())
    args, flt, prev = [], [], "0:v"
    for i, l in enumerate(lines):
        p = work / f"cap{i}.png"; card(l["text"], i == 0, i == len(lines) - 1).save(p); args += ["-i", str(p)]
        a = 0 if i == 0 else l["start"] - .08; b = lines[i + 1]["start"] - .08 if i + 1 < len(lines) else 999
        flt.append(f"[{prev}][{i + 3}:v]overlay=enable='gte(t,{a:.2f})*lt(t,{b:.2f})'[v{i}]"); prev = f"v{i}"
    dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(work / "flight.mp4")]))
    flt.append(f"[1:a]apad[vo];[2:a]volume=0.16,afade=t=in:d=0.6,afade=t=out:st={dur - 1.2:.2f}:d=1.2[mu];[vo][mu]amix=inputs=2:duration=longest:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=9,aresample=48000[a]")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(work / "flight.mp4"), "-i", str(work / "vo.wav"), "-i", "/tmp/pf_cache/music_184.mp3", *args,
                    "-filter_complex", ";".join(flt), "-map", f"[{prev}]", "-map", "[a]", "-t", f"{dur:.2f}", "-c:v", "libx264", "-preset", "medium", "-crf", "19",
                    "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", out], check=True)
