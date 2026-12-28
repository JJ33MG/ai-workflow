"""RoamGem AD pilot 2 (28 Dec 2026): one road trip, everything sorted: plan, gem, costs, beds, navigation.
A pilot for Jarne to judge: not posted, not in the library, not in the ad account. Captions + music, no voice.

WHY (Jarne, 28 Dec, on ad 1): the ads must show ALL reasons to use RoamGem, not only the tolls.

HOOKS (5):
  1. "3 days, 401 km, 2 nights. One tap plans it."   <- PICK: the whole trip in real numbers, then the surprise.
  2. "Zagreb to Split: every stop, bed and euro in one plan."
  3. "One tap. Three days of Croatia, sorted."
  4. "Your next road trip, planned down to the bed."
  5. "Where to stop, sleep and spend on the way to Split."

FACTS (page and API read live on 28 Dec 2026):
- hero: the landing https://roamgem.com/trips/cmxxgbyzl0004jjh8e0vmgscx?from_ad=story-split (394 km, €282, 12 gems).
- result: https://roamgem.com/trips/cmy7jis3r000513egncwwhnzq, a real tap on that landing after the fix of 17:16 UTC (API
  https://roamgem.com/api/trips/<id>): 8-10 June 2027, 138 + 187 + 76 = 401 km; nights in Plitvice Lakes and Šibenik.
- Day 2: petrol €18, tolls €11, hotel €110, day total €139 (the page says "Estimate").
- Free gems: 3, one on each day; the other 12 need the Trip pass or Plus (said on screen). Day 2's: St. Anthony's Canal
  Hiking Trail, "Real place, rated 4.9 by 716 Google reviewers". "2 km off the road" is OUR reading: straight line from the
  gem to planner.route = 2.0 km. Not said: "hidden" or "most people drive past" (nothing proves it).
- Beds: hotels per stop with their Google rating; prices are on the booking site.
- "Start this day" is a free link to Google Maps directions for the day, with the gem as waypoint (href read 28 Dec).
- The wait: one tap on 28 Dec took 34 s (ad 1). A tap on the Hallstatt landing gave no trip within 150 s, so the video
  says "about a minute" and never "instantly".
FOOTAGE (Pexels License, frames checked): canal 6993478 "Drone Shot of the St. Anthony's Canal Hiking Trail" (ŠIBaj TV): the
  gem itself; split 37964350 (Roger Holzberg); plitvice 32321347 (Dejana Popovici). Music: Mixkit 184 (the bed of
  the best ad, story 4; Mixkit Stock Music Free License). Ambience: filtered noise made in storykit.
LAYOUT: the page fills the full width from y 480 down; what must be read stays between y 270 and 1250 (Reels' own buttons).

  node productions/roamgem_reels/ad2_split_capture.cjs <work>/cap
  /tmp/claude-0/tts/bin/python productions/roamgem_reels/ad2_split_all_sorted.py <work> <out_dir> [preview]
"""
import os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image, ImageDraw  # noqa: E402
from storykit import W, H, GOLD, ease  # noqa: E402
from ad1_split_one_tap import Ad, SPLIT, FALLS, PX  # noqa: E402

CANAL = PX.format(6993478, "6993478-uhd_2560_1440_30fps")
CUTS = {"split": (SPLIT, 0, 5, "eq=gamma=1.45:contrast=1.06:saturation=1.2"), "boats": (SPLIT, 8, 6, "eq=gamma=1.35:contrast=1.05:saturation=1.15"),
        "falls": (FALLS, 1, 5, "eq=contrast=1.06:saturation=1.12"),
        "canal": (CANAL, 25, 8, "eq=gamma=1.4:contrast=1.1:saturation=1.4")}
TOP = 480  # the page starts here
STRIP = {"split": 260, "boats": 620, "falls": 420, "canal": 300}


def app(page, y0, y1, clip, x=0.5, at=0, **kw): return {"kind": "app", "page": page, "y0": y0, "y1": y1, "clip": clip, "x": x, "start": at, **kw}


DAYS = {"cap": "Every day planned.", "sub": "What this tap gave us, 8 to 10 June"}
BEATS = [
    {"key": "h", "secs": 2.4, "cut": True, "amb": "town", "hook": [["3 days, 401 km,", "white", "serif"], ["2 nights.", "white", "serif"], ["One tap plans it.", "gold", "italic"]],
     "shot": {"kind": "clip", "clip": "split", "x": 0.32, "push": 0.05, "tag": "ZAGREB TO SPLIT, CROATIA"}},
    {"key": "tap", "secs": 2.7, "cut": True, "amb": "town", "cap": "Type your start. Tap.", "sub": "Then give it about a minute to plan",
     "shot": app("hero", 215, 275, "boats", 0.6, ring=[16, 388, 328, 48], at_ring=0.6, tap=[180, 471], tap_at=1.8)},
    {"key": "d1", "secs": 1.3, "cut": True, "amb": "falls", **DAYS, "shot": app("day1", 1814, 1814, "falls", 0.2)},
    {"key": "d2", "secs": 1.1, "cut": True, "amb": "falls", **DAYS, "steady": True, "shot": app("day2", 1814, 1814, "falls", 0.2, 1.3)},
    {"key": "d3", "secs": 1.1, "cut": True, "amb": "falls", **DAYS, "steady": True, "shot": app("day3", 1814, 1814, "falls", 0.2, 2.4)},
    {"key": "g1", "secs": 2.2, "cut": True, "amb": "wind", "hook": [["A gem 2 km", "white", "serif"], ["off the road.", "gold", "italic"]],
     "shot": {"kind": "clip", "clip": "canal", "x": 0.5, "push": 0.06, "tag": "ST. ANTHONY'S CANAL, ŠIBENIK"}},
    {"key": "g2", "secs": 2.5, "cut": True, "amb": "wind", "cap": "One gem a day, free.", "sub": "12 more on this route with the Trip pass",
     "shot": app("day2", 3262, 3335, "canal", 0.5, 2.2, ring=[50, 3526, 262, 52], at_ring=1.3)},
    {"key": "cost", "secs": 2.7, "cut": True, "amb": "road", "cap": "Every day's cost, added up.", "sub": "Petrol, tolls and the night, as an estimate",
     "shot": app("day2", 2600, 2612, "split", 0.32, ring=[26, 2828, 308, 33], at_ring=1.0)},
    {"key": "bed", "secs": 2.6, "cut": True, "amb": "town", "cap": "Places to sleep at each stop.", "sub": "With their rating. You book on the booking site",
     "shot": app("day2", 5145, 5222, "canal", 0.5)},
    {"key": "nav", "secs": 2.3, "cut": True, "amb": "road", "cap": "One tap opens it in Google Maps.", "sub": "The day's road, with the gem on it",
     "shot": app("day2", 2770, 2778, "canal", 0.5, 4.7, tap=[110, 2952], tap_at=1.0)},
    {"key": "e", "secs": 3.0, "cut": True, "amb": "town", "end": True, "shot": {"kind": "clip", "clip": "boats", "x": 0.6, "push": 0.05}},
]


class Ad2(Ad):
    PX0, PY0, PW, PH = 0, TOP, W, H - TOP

    def shot(self, b, t, version):
        s, t = b["shot"], max(0.0, t)  # the first frame of a beat can come out a hair below 0
        if s["kind"] == "clip": return super().shot(b, t, version)
        fr = self.frames(s["clip"], s["start"], b["secs"], s["x"])
        im = Image.open(fr[min(int(t * 30), len(fr) - 1)]).convert("RGB")
        dy = STRIP[s["clip"]]  # the strip above the page shows the part of the shot that says where we are
        im.paste(im.crop((0, dy, W, dy + TOP + 80)), (0, 0))
        im = Image.blend(im, Image.new("RGB", (W, H), (8, 12, 14)), 0.45)
        page = self.page(os.path.join(self.work, "cap", s["page"] + ".png"))
        y0 = int((s["y0"] + (s["y1"] - s["y0"]) * ease(t / (0.45 * b["secs"]))) * 3)
        m = Image.new("L", (W, H - TOP + 80), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, W, H - TOP + 80], radius=56, fill=255)
        im.paste(page.crop((0, y0, W, y0 + H - TOP)), (0, TOP), m.crop((0, 0, W, H - TOP)))
        view = (0, y0, W, H - TOP)
        if s.get("ring"):
            x, y, w, h = s["ring"]; im = self.ring(im, view, {"x": x, "y": y, "w": w, "h": h}, t, s["at_ring"], pad=2)
        if s.get("tap"): im = self.finger(im, *self.to_screen(view, s["tap"][0] * 3, s["tap"][1] * 3), t - s["tap_at"])
        a = 1.0 if b.get("steady") else ease((t + 0.1) / 0.2)
        size = next(z for z in range(88, 60, -2) if len(self.wrap(b["cap"], self.font("italic", z), 960)) == 1)
        im = self.text(im, (W // 2, 335), b["cap"], self.font("italic", size), alpha=a, shadow=0.95, blur=10)
        return self.text(im, (W // 2, 420), b["sub"], self.inter("SemiBold", 40), fill=(240, 240, 240), alpha=a, shadow=0.95, blur=6)

    def finger(self, im, cx, cy, k):
        """A fingertip dot that comes up to the button and presses it at k = 0."""
        if k < -0.45: return im
        im = im.convert("RGBA"); lay = Image.new("RGBA", im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
        if k < 0: cy += 190 * (1 - ease((k + 0.45) / 0.4))
        r = 50 if k < 0 else 40 + 10 * ease(k / 0.2)
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(255, 206, 112, 205), outline=(255, 255, 255, 255), width=6)
        if 0 <= k < 0.6:
            q = 50 + 170 * ease(k / 0.6); d.ellipse([cx - q, cy - q, cx + q, cy + q], outline=(255, 206, 112, int(255 * (1 - k / 0.6))), width=12)
        return Image.alpha_composite(im, lay).convert("RGB")


def main(work, out, preview=False):
    os.makedirs(os.path.join(work, "clips"), exist_ok=True)
    for name, (url, at, secs, look) in CUTS.items():
        dst = os.path.join(work, "clips", name + ".mp4")
        if os.path.exists(dst): continue
        raw = os.path.join(work, os.path.basename(url))
        if not os.path.exists(raw): subprocess.run(["curl", "-sfL", "-m", "300", "-o", raw, url], check=True)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(at), "-t", str(secs), "-i", raw, "-an", "-crf", "15", "-vf", look, dst], check=True)
    ad = Ad2({"slug": "roamgem_ad2_split_all_sorted", "work": work, "out": out, "beats": BEATS, "clips": {k: {"file_url": v[0]} for k, v in CUTS.items()},
              "hooks": ["3 days, 401 km, 2 nights. One tap plans it.", "Zagreb to Split: every stop, bed and euro in one plan.", "One tap. Three days of Croatia, sorted.",
                        "Your next road trip, planned down to the bed.", "Where to stop, sleep and spend on the way to Split."],
              "music": {"file": "184.mp3", "url": "https://assets.mixkit.co/music/184/184.mp3", "start": 0.0}})
    if not preview: return ad.run(("b",))
    sheet = Image.new("RGB", (6 * 456, 2 * 806))
    for i, b in enumerate(BEATS):
        sheet.paste(ad.shot(b, b["shot"].get("tap_at", b["secs"] - 0.25) + 0.15, "b").resize((450, 800)), (i % 6 * 456, i // 6 * 806))
    sheet.save(os.path.join(work, "preview.jpg"))


if __name__ == "__main__":
    main(os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2]), "preview" in sys.argv[3:])
