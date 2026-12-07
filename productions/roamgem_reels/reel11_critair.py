"""RoamGem reel 11 (7 Dec): one question, one answer. "Do you need a Crit'Air sticker in France?"
Facts only from RoamGem itself:
- roadgem backend/src/costs/tables.ts, `warnings`: FR "France: many cities need a Crit’Air sticker.";
  DE "Germany: cities have low-emission zones; you need an Umweltplakette sticker."
- the same texts in frontend/src/i18n/en.json `costWarning.FR` / `costWarning.DE`, shown in the day's costs
  (frontend/src/components/trip/DayCosts.tsx); backend/src/costs/costs.ts adds each country's warning once, on the leg
  where the route first enters that country. No prices, fines, dates or city lists: the app has none for this.
Footage: Pixabay, Arc de Triomphe in Paris 17 (tags: paris, triumphal arch, france), a country road in France
47901 (tags: france, Nouvelle-Aquitaine; not labelled)."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image, ImageDraw
from reelkit import CREAM, INK, INTER, BEBAS, RED, WHITE, W, H, ease, font, encode_narrated, narrate_lines, render_frames, still
import reelkit

C = "/tmp/claude-0/reel/clips"
WORK = "/tmp/claude-0/reel/work_reel11"

# Spelled for the voice: "Creet-Air" (Crit'Air), "Oom-velt-plah-ketta" (Umweltplakette).
LINES = [
    ("q", "Do you need a Creet-Air sticker in France?"),
    ("a1", "In many French cities, yes."),
    ("a2", "RoamGem warns you, on the day your route enters France."),
    ("a3", "Driving on to Germany? Its cities have low-emission zones, and you need an Oom-velt-plah-ketta."),
    ("a4", "RoamGem shows these warnings for each country you drive through."),
    ("e", "RoamGem. Coming soon."),
]

# The app's own warning texts (tables.ts / en.json costWarning), word for word.
FR = ("FRANCE", "France: many cities need a Crit’Air sticker.")
DE = ("GERMANY", "Germany: cities have low-emission zones; you need an Umweltplakette sticker.")
PAPER2, MUTED = (236, 229, 214), (110, 105, 95)

def wrap(d, text, f, width):
    lines, cur = [], ""
    for w in text.split():
        nxt = (cur + " " + w).strip()
        if d.textlength(nxt, font=f) <= width: cur = nxt
        else: lines.append(cur); cur = w
    return lines + [cur]

def warning_card(rows, new, t):
    """The warnings as the app shows them under a day's costs: one paper box per country, the app's text verbatim.
    rows: (country, text); the last `new` rows slide in during the shot."""
    im = Image.new("RGB", (W, H), CREAM); d = ImageDraw.Draw(im)
    d.text((W // 2, 330), "ON YOUR ROUTE", font=font(BEBAS, 130), fill=RED, anchor="mm")
    d.text((W // 2, 430), "in each day's costs", font=font(INTER.format("Medium"), 44), fill=INK, anchor="mm")
    f = font(INTER.format("SemiBold"), 62)
    y = 640
    for i, (country, text) in enumerate(rows):
        k = 1.0 if i < len(rows) - new else ease((t - 0.25) / 0.5)
        if k <= 0: break
        lines = wrap(d, text, f, W - 280)
        h = 130 + 82 * len(lines)
        box = Image.new("RGBA", (W - 160, h), (0, 0, 0, 0)); bd = ImageDraw.Draw(box)
        bd.rounded_rectangle([0, 0, W - 161, h - 1], radius=22, fill=WHITE)
        bd.rounded_rectangle([0, 0, 14, h - 1], radius=7, fill=RED)
        bd.text((60, 34), country, font=font(BEBAS, 76), fill=RED, anchor="lt")
        for j, ln in enumerate(lines):
            bd.text((60, 124 + 82 * j), ln, font=f, fill=INK, anchor="lt")
        dy = int(60 * (1 - k))
        a = box.split()[3].point(lambda v: int(v * k))
        im.paste(box, (80, y + dy), a)
        y += h + 40
    d.text((W // 2, 1600), "RoamGem's own warning texts · check before you go", font=font(INTER.format("Medium"), 36), fill=MUTED, anchor="mm")
    return im

# render_frames knows reelkit's kinds; route our own card through its 'receipt' branch.
reelkit.receipt_card = lambda title, rows, total, note, t: warning_card(rows, total, t)

def shots(d):
    pad = 0.45
    return [
        (d["q"] + pad + 0.8, "title", {"photo": still(f"{C}/17.mp4", 1), "top": "CRIT’AIR", "bottom": "IN FRANCE?"}),
        (d["a1"] + pad + 0.6, "clip", {"src": f"{C}/17.mp4", "start": 1, "x": 0.62, "label": "Paris"}),
        (d["a2"] + pad + 0.8, "receipt", {"title": "", "rows": [FR], "total": 1, "note": ""}),
        (d["a3"] + pad + 0.8, "receipt", {"title": "", "rows": [FR, DE], "total": 1, "note": ""}),
        (d["a4"] + pad, "clip", {"src": f"{C}/47901.mp4", "start": 1, "x": 0.55}),
        (d["e"] + pad + 1.2, "end", {}),
    ]

if __name__ == "__main__":
    dur = narrate_lines(LINES, WORK)
    plan = shots(dur)
    frames, total = render_frames(plan, WORK)
    t, voice = 0.0, []
    for (k, _), (secs, _, _) in zip(LINES, plan):
        voice.append((f"{WORK}/{k}.mp3", t + 0.25)); t += secs
    dst = "/home/user/roamgem-social/roamgem_reel11_critair.mp4"
    encode_narrated(frames, total, voice, dst)
    print(f"{total:.1f} s -> {dst}")
