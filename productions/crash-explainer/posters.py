"""Poster images for the Crash Explainer demo films (Jarne, 16 Dec: "nu is het gewoon zo'n zwart scherm").

Each poster is a crisp top-view frame drawn straight by crashkit (not grabbed from the h264 file) just before contact,
with a subtle title band at the bottom. They are served with the site assets (site-v2/media/demo-<key>.webp) and used
as poster= on every demo <video> (lib/crashExplainer.ts demoFigures); demo-poster.webp is the fallback for a demo
without its own poster.

  python3 productions/crash-explainer/posters.py      # writes site-v2/media/demo-*.webp
"""
import os, subprocess, sys
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import crashkit as k  # noqa: E402
import demos  # noqa: E402

OUT = os.path.join(HERE, "site-v2", "media")
PW, PH = 1280, 720
# key, scenario, moment shown (seconds from contact), the film's title on the page
POSTERS = [
    ("left-turn", "left_turn", -0.6, "Demo 1 · Left-turn failure to yield"),
    ("rear-end", "rear_end", -0.5, "Demo 2 · Rear-end at a red light"),
    ("sideswipe", "sideswipe", -0.3, "Demo 3 · Highway lane-change sideswipe"),
    ("stop-sign", "stop_sign", -0.3, "Demo 4 · Rolling through a stop sign"),
    ("truck-turn", "truck_turn", 0.0, "Demo 5 · Truck right turn, car alongside"),
    ("motorcycle", "motorcycle", -1.3, "Demo 6 · Left turn across a motorcycle"),
]


def duration(name):
    f = os.path.join(HERE, "demos", f"crash_explainer_demo_{name}.mp4")
    if not os.path.exists(f): return ""
    s = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f], capture_output=True, text=True).stdout or 0)
    return f"{int(s // 60)}:{int(round(s % 60)):02d}"


def poster(name, t, title):
    sc = demos.SCENARIOS[name]()
    c = sc["center"](t) if callable(sc["center"]) else sc["center"]
    im = k.frame_top(sc, t, "TOP VIEW · REAL TIME", k.TopView(sc["scale"], *c)).resize((PW, PH), Image.LANCZOS).convert("RGBA")
    # a soft dark band at the bottom (over the timeline), with the title and a small line under it
    band = Image.new("RGBA", (PW, PH), (0, 0, 0, 0)); d = ImageDraw.Draw(band)
    top = PH - 140
    for i in range(140):
        a = int(244 * min(1.0, i / 44))
        d.line([(0, top + i), (PW, top + i)], fill=(10, 13, 18, a))
    im = Image.alpha_composite(im, band)
    d = ImageDraw.Draw(im)
    f1, f2 = k.ImageFont.truetype(k.FONT.format("Bold"), 34), k.ImageFont.truetype(k.FONT.format("Medium"), 20)
    d.rectangle([(40, PH - 90), (45, PH - 36)], fill=(240, 200, 80, 255))
    d.text((62, PH - 94), title, font=f1, fill=(244, 246, 248, 255))
    dur = duration(name)
    d.text((63, PH - 50), "Illustrative animation · generic scenario, not a real case" + (f" · {dur}" if dur else ""), font=f2, fill=(186, 194, 206, 255))
    return im.convert("RGB")


def main():
    os.makedirs(OUT, exist_ok=True)
    for key, name, t, title in POSTERS:
        p = os.path.join(OUT, f"demo-{key}.webp")
        poster(name, t, title).save(p, "WEBP", quality=84, method=6)
        print(p, os.path.getsize(p))
    # the fallback for a demo without its own poster: demo 1 with a neutral title
    p = os.path.join(OUT, "demo-poster.webp")
    poster("left_turn", -0.6, "Crash Explainer demo").save(p, "WEBP", quality=84, method=6)
    print(p, os.path.getsize(p))


if __name__ == "__main__":
    main()
