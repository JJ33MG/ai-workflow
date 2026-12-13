"""Clipping kit (6 Dec): a 9:16 clip from 16:9 gameplay or podcast footage, in the campaign's layout: the footage as a
strip in the middle on a blurred, darker copy of itself, the on-screen text in white with a thin black outline just
above it (like the campaign's example videos), the original sound kept. Run with /tmp/claude-0/tts/bin/python (PIL)."""
import os, subprocess, sys, tempfile
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
from master import master  # noqa: E402  (13 Dec: final loudness master for the video check)
from PIL import Image, ImageDraw, ImageFont

W, H = 1080, 1920
FONT = "/usr/share/fonts/opentype/inter/Inter-SemiBold.otf"  # closest free face to TikTok's Classic

def text_png(lines, path, size=62, bottom=640):
    """Transparent 1080x1920 layer with the text lines centred, the last line ending at `bottom`."""
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    f = ImageFont.truetype(FONT, size)
    wrapped = []
    for line in lines:  # wrap to 900 px
        words, cur = line.split(), ""
        for w in words:
            t = f"{cur} {w}".strip()
            if d.textlength(t, font=f) > 900 and cur: wrapped.append(cur); cur = w
            else: cur = t
        if cur: wrapped.append(cur)
    lh = int(size * 1.18)
    y = bottom - lh * len(wrapped)
    for i, line in enumerate(wrapped):
        d.text((W // 2, y + i * lh), line, font=f, fill="white", anchor="mt", stroke_width=4, stroke_fill="black")
    im.save(path)

def render(src, parts, lines, out, crf=21, speed=1.0):
    """parts: [(start, end), ...] cut from src and joined; lines: on-screen text (first line 'POV' like the examples)."""
    tmp = tempfile.mkdtemp()
    segs = []
    for i, (a, b) in enumerate(parts):
        seg = f"{tmp}/s{i}.mp4"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(a), "-t", str(b - a), "-i", src,
                        "-vf", "scale=1920:1080,fps=30", "-c:v", "libx264", "-crf", "16", "-preset", "veryfast", "-c:a", "aac", "-ar", "48000", "-ac", "2", seg], check=True)
        segs.append(seg)
    lst = f"{tmp}/l.txt"; open(lst, "w").write("".join(f"file '{s}'\n" for s in segs))
    joined = f"{tmp}/j.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", joined], check=True)
    txt = f"{tmp}/t.png"; text_png(lines, txt)
    slow = f"setpts={speed}*PTS," if speed != 1.0 else ""
    fc = (f"[0:v]{slow}split[a][b];[a]scale=-2:1920,crop=1080:1920,boxblur=28:2,eq=brightness=-0.12:saturation=0.9[bg];"
          "[b]scale=1080:-2[fg];[bg][fg]overlay=0:(H-h)/2[v1];[v1][1:v]overlay=0:0,format=yuv420p[v]")
    af = (f"atempo={1 / speed:.4f}," if speed != 1.0 else "") + "loudnorm=I=-14:TP=-1.5"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", joined, "-i", txt, "-filter_complex", fc, "-map", "[v]", "-map", "0:a",
                    "-c:v", "libx264", "-crf", str(crf), "-preset", "medium", "-c:a", "aac", "-b:a", "160k", "-af", af, out], check=True)
    # 13 Dec: one-pass loudnorm left some clips at -1.0 to -1.1 dBTP, right at the video check's limit; master to be sure.
    master(out)
    return out
