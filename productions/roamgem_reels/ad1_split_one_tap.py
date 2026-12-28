"""RoamGem AD pilot 1 (28 Dec 2026): "Zagreb to Split without tolls: about €27 less." -> one tap on "Plan my trip to Split".
A pilot for Jarne to judge: not posted, not in the library, not in the ad account. One version (B style: captions, music, no voice).

WHY: ~750 ad clicks planned 0 trips. The landing /trips/<id>?from_ad=story-split now opens with one form: "Starting from" +
"Plan my trip to Split". So this video shows that screen, that tap, and the plan that same tap really gave.

HOOKS (5):
  1. "Zagreb to Split without tolls: about €27 less."   <- PICK: the route first, then the saving the page itself names; the
     €27 is the same on the landing trip AND on the plan the tap gave.
  2. "Zagreb to Split: the toll-free road is 35 km shorter."  (best Short so far, but the tap's plan says 21 km)
  3. "Two roads to Split. One has no tolls."
  4. "Driving to Split? You can skip every toll."
  5. "Zagreb to Split: 3 days, planned in one tap."

FACTS (page and API read live on 28 Dec 2026):
- Landing trip https://roamgem.com/trips/cmxxgbyzl0004jjh8e0vmgscx (API https://roamgem.com/api/trips/cmxxgbyzl0004jjh8e0vmgscx):
  Zagreb - Plitvice Lakes - Split, 3 days, 394 km, €282. Gold chip: "Skip the toll roads and save about €27 / About 50 min
  longer." "35 km shorter" is in the API, not in the page's text: costs.cheaper.extraKm -35 (planner.alt 135 + 224 = 359 km).
- Switching the trip to that road is paid (the chip: Plus; the page: Trip pass): said on screen in the same shot.
- The road: day 2 on the page, "Drive south from Plitvice Lakes via D1 toward Knin". The toll-free line (planner.alt.route)
  passes within 1 km of Gračac and Knin; the motorway line stays 34 km from Knin (pilot2_skip_tolls.py read the road numbers).
- The tap: made once on the real landing, 28 Dec, ?rg_internal=1, nothing changed in the form -> after 34 s
  https://roamgem.com/trips/cmy7iux3s004hy5u7jz9ww0wt: Zagreb - Šibenik (341 km, 3 h 18), Šibenik - Split (76 km, 1 h 18), a
  day in Split; chip: about €27, about 2 h longer; API extraKm -21. Every tap makes a new plan, so a visitor's stops can differ.
FOOTAGE (Pexels License, checked frame by frame for story 2): split 37964350 (Roger Holzberg, Split's seafront);
  plitvice 32321347 (Dejana Popovici, Plitvice Lakes). Music: Mixkit 676 (Mixkit Stock Music Free License).
  Ambience: filtered noise made in storykit.
LAYOUT: everything that must be read stays between y 270 and 1250, clear of what Reels draws over an ad.

  node productions/roamgem_reels/ad1_split_capture.cjs <work>/cap
  /tmp/claude-0/tts/bin/python productions/roamgem_reels/ad1_split_one_tap.py <work> <out_dir>
"""
import os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image, ImageDraw  # noqa: E402
from storykit import Story, W, H, GOLD, WHITE, ease  # noqa: E402

PX = "https://videos.pexels.com/video-files/{}/{}.mp4"
SPLIT, FALLS = PX.format(37964350, "16109318_2560_1440_30fps"), PX.format(32321347, "13786532_2560_1440_30fps")
# name: (source, start, seconds, colour): the Split clip is a dusk shot, lifted so it reads on a phone in daylight
CUTS = {"split": (SPLIT, 0, 4, "eq=gamma=1.45:contrast=1.06:saturation=1.2"), "boats": (SPLIT, 8, 6, "eq=gamma=1.35:contrast=1.05:saturation=1.15"),
        "falls": (FALLS, 1, 4, "eq=contrast=1.06:saturation=1.12")}


def app(page, y0, y1, **kw): return {"kind": "app", "page": page, "y0": y0, "y1": y1, **kw}


BEATS = [
    {"key": "h1", "secs": 2.2, "cut": True, "amb": "town", "hook": [["Zagreb to Split without tolls:", "white", "serif"], ["about €27 less.", "gold", "italic"]],
     "shot": {"kind": "clip", "clip": "split", "x": 0.32, "push": 0.05}},
    {"key": "h2", "secs": 1.8, "cut": True, "amb": "falls", "hook": [["And the road", "white", "serif"], ["is shorter, too.", "gold", "italic"]],
     "shot": {"kind": "clip", "clip": "falls", "x": 0.2, "push": 0.05, "tag": "PLITVICE LAKES, ON THE WAY"}},
    {"key": "chip", "secs": 3.5, "cut": True, "amb": "road", "cap": "35 km shorter, about 50 min longer.",
     "sub": "The plan shows it. Switching to it: Trip pass or Plus.",
     "shot": app("chip", 340, 358, ring=[28, 479, 304, 71], at=0.7, dark=True)},
    {"key": "road", "secs": 2.8, "cut": True, "amb": "road", "cap": "How: from Plitvice, stay on the D1 to Knin.", "sub": "Day 2 of this trip on roamgem.com",
     "shot": app("road", 4165, 4180, ring=[118, 4297, 218, 83], at=0.5)},
    {"key": "tap", "secs": 3.0, "cut": True, "amb": "town", "cap": "Your turn: type where you start. Tap.", "sub": "The page behind this ad",
     "shot": app("hero", 130, 212, ring=[16, 388, 328, 48], at=0.9, tap=[180, 471], tap_at=2.0)},
    {"key": "day1", "secs": 1.3, "cut": True, "amb": "town", "cap": "Your trip, day by day.", "sub": "The real result of this tap, 34 seconds later", "shot": app("day1", 1822, 1822)},
    {"key": "day2", "secs": 1.1, "cut": True, "amb": "town", "cap": "Your trip, day by day.", "sub": "The real result of this tap, 34 seconds later", "steady": True, "shot": app("day2", 1822, 1822)},
    {"key": "day3", "secs": 1.1, "cut": True, "amb": "town", "cap": "Your trip, day by day.", "sub": "The real result of this tap, 34 seconds later", "steady": True, "shot": app("day3", 1822, 1822)},
    {"key": "e", "secs": 3.0, "cut": True, "amb": "town", "end": True, "shot": {"kind": "clip", "clip": "boats", "x": 0.6, "push": 0.05}},
]


class Ad(Story):
    PX0, PY0, PW, PH = 100, 500, 880, 1130

    def speak(self): return {}

    def rows(self, im, txt, font, y, step, fill=WHITE, alpha=1.0, max_w=940):
        for ln in self.wrap(txt, font, max_w):
            im = self.text(im, (W // 2, y), ln, font, fill=fill, alpha=alpha, shadow=0.95, blur=12); y += step
        return im, y

    def shot(self, b, t, version):
        s = b["shot"]
        if s["kind"] == "clip":
            fr = self.frames(s["clip"], 0, b["secs"] + (0 if b.get("end") else 0.1), s["x"])
            im = Image.open(fr[min(int(t * 30), len(fr) - 1)]).convert("RGB")
            z = 1 + s["push"] * t / b["secs"]; w, h = W / z, H / z
            im = im.resize((W, H), Image.BICUBIC, box=((W - w) / 2, (H - h) / 2, (W + w) / 2, (H + h) / 2))
            if b.get("end"): return self.end_text(im, t)
            y = 420
            for j, (txt, col, kind) in enumerate(b["hook"]):  # both rows stand from the first frame: the hook is the saving
                im, y = self.rows(im, txt, self.font(kind, 116 if j == 0 else 124), y, 132, GOLD if col == "gold" else WHITE)
            if s.get("tag"): im = self.text(im, (W // 2, y + 10), s["tag"], self.inter("SemiBold", 36), shadow=0.95, blur=6)
            return im
        bg = self.bg_from("boats", 0.5, 0.5)
        page = self.page(os.path.join(self.work, "cap", s["page"] + ".png"))
        sh = 1080 * self.PH / self.PW
        y0 = (s["y0"] + (s["y1"] - s["y0"]) * ease(t / (0.45 * b["secs"]))) * 3
        im, view = self.phone(bg, page, y0 + sh / 2, z=1.0)
        if s.get("ring"):
            x, y, w, h = s["ring"]; im = self.ring(im, view, {"x": x, "y": y, "w": w, "h": h}, t, s["at"], pad=3,
                           color=(6, 31, 29) if s.get("dark") else GOLD)  # gold on the page's gold toll box would vanish
        if s.get("tap") and t > s["tap_at"] - 0.45:
            cx, cy = self.to_screen(view, s["tap"][0] * 3, s["tap"][1] * 3)
            k = t - s["tap_at"]; im = im.convert("RGBA"); lay = Image.new("RGBA", im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(lay)
            if k < 0: cy += 170 * (1 - ease((k + 0.45) / 0.4))  # the finger comes up to the button
            r = 46 if k < 0 else 38 + 8 * ease(k / 0.2)
            d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(255, 206, 112, 215), outline=(255, 255, 255, 255), width=5)
            if 0 <= k < 0.6:
                q = 46 + 150 * ease(k / 0.6); d.ellipse([cx - q, cy - q, cx + q, cy + q], outline=(255, 206, 112, int(255 * (1 - k / 0.6))), width=10)
            im = Image.alpha_composite(im, lay).convert("RGB")
        a = 1.0 if b.get("steady") else ease((t + 0.08) / 0.2)
        f = self.font("italic", 72); n = len(self.wrap(b["cap"], f, 940))
        im, y = self.rows(im, b["cap"], f, 335 if n == 1 else 290, 84, alpha=a)
        return self.text(im, (W // 2, y + 2), b["sub"], self.inter("SemiBold", 35), fill=(240, 240, 240), alpha=a, shadow=0.9, blur=6)

    def end_text(self, im, t):
        im = Image.blend(im, Image.new("RGB", (W, H), (0, 0, 0)), 0.42)
        im = self.text(im, (W // 2, 620), "Type where you start.", self.font("serif", 88), alpha=ease((t + 0.1) / 0.25))
        im = self.text(im, (W // 2, 750), "Your trip in one tap.", self.font("italic", 92), fill=GOLD, alpha=ease((t - 0.45) / 0.3))
        return self.text(im, (W // 2, 910), "Free · roamgem.com", self.inter("Bold", 70), alpha=ease((t - 0.9) / 0.3))


def main(work, out):
    os.makedirs(os.path.join(work, "clips"), exist_ok=True)
    for name, (url, at, secs, look) in CUTS.items():
        dst = os.path.join(work, "clips", name + ".mp4")
        if os.path.exists(dst): continue
        raw = os.path.join(work, os.path.basename(url))
        if not os.path.exists(raw): subprocess.run(["curl", "-sfL", "-m", "300", "-o", raw, url], check=True)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(at), "-t", str(secs), "-i", raw, "-an", "-crf", "15", "-vf", look, dst], check=True)
    Ad({"slug": "roamgem_ad1_split_one_tap", "work": work, "out": out, "beats": BEATS, "clips": {k: {"file_url": v[0]} for k, v in CUTS.items()},
        "hooks": ["Zagreb to Split without tolls: about €27 less.", "Zagreb to Split: the toll-free road is 35 km shorter.", "Two roads to Split. One has no tolls.",
                  "Driving to Split? You can skip every toll.", "Zagreb to Split: 3 days, planned in one tap."],
        "music": {"file": "676.mp3", "url": "https://assets.mixkit.co/music/676/676.mp3", "start": 0.0}}).run(("b",))


if __name__ == "__main__":
    main(os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2]))
