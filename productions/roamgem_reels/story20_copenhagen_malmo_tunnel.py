"""RoamGem STORY reel 20 (28 Dec, RoamGem 58): "Copenhagen to Malmö: first under the sea, then over it." -- a useful, true
surprise about a named route, told as one traveller's story (storykit.py says why). Made for the library; never posted from
here. The first RoamGem story in Denmark and Sweden.

WHY THIS ANGLE (numbers 28 Dec): "Zagreb to Split: the toll-free road is 35 km shorter." is the best RoamGem Short (1,000
views): the named route first, then one true thing nobody expects, then HOW. "Part of the road is water" was used for
Dubrovnik to Budva (57), so this one says what the road does: under, then over. The toll is the honest catch, not the hook.

HOOKS (5; none used before; the pick is the first thing heard and read):
  1. "Copenhagen to Malmö: first under the sea, then over it."   <- PICK: route first, short, true, and the pictures under
     it are Copenhagen, the strait itself and the bridge itself.
  2. "Copenhagen to Malmö: the famous bridge is only half of it."
  3. "Copenhagen to Malmö starts with a tunnel under the sea."
  4. "The Copenhagen to Malmö bridge stops in the middle of the sea."
  5. "Copenhagen to Malmö is 40 km. Look what the road does."
STORY: problem (we thought it was one long bridge) -> turn (RoamGem's map draws the road straight into the sea) -> how (tunnel,
island, bridge) -> the honest catch (a toll, not in the total) -> calm reward (the bridge, the next afternoon in Malmö).

FACTS (trip planned on roamgem.com on 28 Dec 2026 as any visitor, no account; page + API read 28 Dec):
- Trip https://roamgem.com/trips/cmy6qon630051hhpooum7g9zs (POST /api/trips/generate {Copenhagen, Denmark -> Malmö, Sweden,
  15-17 Jun 2027, budget 1500, own car, hotel, 2 travellers}, x-rg-internal: 1): "Copenhagen to Malmö", 2 days, 40 km.
- Day 1: "Drive 40 km", "Time 48 min" (ringed). planner.legs[0]: km 40, hours 0.8, roads E20, DK 22 km + SE 18 km.
- The map on top of the page: the green route line leaves the coast by Kastrup and crosses open water (ringed).
- Day 1, "Costs today": "Tolls: not included in Denmark" and "Denmark: the Great Belt and Øresund bridges are tolled; if your
  route uses one, that toll is not included in this estimate." (ringed) -> "The bridge has a toll, and it's not in our total."
  RoamGem gives no figure for it, so the video gives none.
- Day 2, 13:00 "Stroll the Western Harbour and Turning Torso" -> "The next afternoon: the Turning Torso."
- OUR OWN FIND, not named by RoamGem ("So we looked it up"): the operator, Øresundsbron (oresundsbron.com, Facts about
  Øresundsbron, pages The Øresund Tunnel and Peberholm): tunnel 4,050 m in all (3,510 m immersed + two portals of 270 m) in
  a trench under the Drogden shipping channel; Peberholm, an artificial island, 4,055 m long; bridge 7,845 m. Read on 28 Dec
  through a web search limited to oresundsbron.com (the site itself cannot be opened from this machine).
- Not used: the page's gem Little Tilde (Vallensbæk is west of Copenhagen, the other way); the tip on petrol prices.
- The story itself ("we") is the narrator's; no review, quote or person is invented as real.
FOOTAGE (Pexels License: free, commercial use, no attribution required; checked frame by frame):
- nyhavn: Pexels 30379625 "Colorful Nyhavn Canal in Copenhagen, Denmark" (Efrem Efre).
- sea: Pexels 30058301 "Iconic Turning Torso in Malmö City Skyline" (Efrem Efre), its last seconds: the Øresund itself with
  Malmö's Western Harbour low on the horizon.
- bridge: Pexels 16016738 "Crossing the Öresund Bridge on a Cloudy Day" (Szőcs Tamás): the four pylons, from a car.
- torso, dusk: Pexels 30057283 and 30248667, the Turning Torso from the shore (Efrem Efre; page text: Malmö, Sweden).
- No tunnel clip: none on Pexels names this tunnel, so the crossing is our own drawing (crossing() below), lengths to scale,
  heights not; it says so on screen.
- Ambience: filtered noise made in storykit. Music: Mixkit 184 (Mixkit Stock Music Free License).

  /tmp/claude-0/tts/bin/python productions/roamgem_reels/story20_copenhagen_malmo_tunnel.py [a|b]
Screens first: node productions/roamgem_reels/story_capture.cjs /tmp/claude-0/rg_story20/cap productions/roamgem_reels/specs/story20_cap.json
"""
import math, os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image, ImageDraw  # noqa: E402
from storykit import Story  # noqa: E402

WORK = "/tmp/claude-0/rg_story20"
PX = "https://videos.pexels.com/video-files/{}/{}.mp4"
HOOK1 = ["Copenhagen to Malmö:", "white", "serif"]
BRIDGE = "ØRESUND BRIDGE · DENMARK TO SWEDEN"
APP = {"kind": "app", "page": "cap/day1_full.png", "boxes": "cap/day1_boxes.json", "bg_clip": "bridge", "bg_at": 2.0, "bg_x": 0.55}
SPEC = {
    "slug": "story20_copenhagen_malmo_tunnel",
    "work": WORK,
    "trip": "https://roamgem.com/trips/cmy6qon630051hhpooum7g9zs",
    "hooks": [
        "Copenhagen to Malmö: first under the sea, then over it.",
        "Copenhagen to Malmö: the famous bridge is only half of it.",
        "Copenhagen to Malmö starts with a tunnel under the sea.",
        "The Copenhagen to Malmö bridge stops in the middle of the sea.",
        "Copenhagen to Malmö is 40 km. Look what the road does.",
    ],
    "hook_pick": 0,
    "clips": {
        "nyhavn": {"file_url": PX.format(30379625, "13019663_1440_2560_30fps"), "vertical": True},
        "sea": {"file_url": PX.format(30058301, "12893019_1080_1920_30fps"), "vertical": True},
        "bridge": {"file_url": PX.format(16016738, "16016738-uhd_3840_2160_25fps")},
        "torso": {"file_url": PX.format(30057283, "12892471_1440_2560_25fps"), "vertical": True},
        "dusk": {"file_url": PX.format(30248667, "12967427_1080_1920_30fps"), "vertical": True},
        "cross": {"file_url": "", "vertical": True},  # drawn by crossing()
    },
    "music": {"file": "184.mp3", "url": "https://assets.mixkit.co/music/184/184.mp3", "start": 0.0},
    "phonemes": {},
    "end_line": "Plan yours free",
    "b_max_lines": 2,
    "beats": [
        {"key": "h1", "say": "Copenhagen to Malmö.", "lead": 0.1, "pause": 0.15, "cut": True, "amb": "town",
         "hook": [HOOK1], "hook_secs": 99,
         "shot": {"kind": "clip", "clip": "nyhavn", "start": 7.5, "push": 0.03, "tag": "NYHAVN · COPENHAGEN"}},
        {"key": "h2", "say": "First under the sea,", "lead": 0.05, "pause": 0.2, "cut": True, "amb": "wind",
         "hook": [HOOK1, ["first under the sea,", "gold", "italic"]], "hook_secs": 99, "hook_t0": 0.25,
         "shot": {"kind": "clip", "clip": "sea", "start": 8.6, "push": 0.05}},
        {"key": "h3", "say": "then over it.", "lead": 0.05, "pause": 0.7, "cut": True, "amb": "road",
         "hook": [HOOK1, ["first under the sea,", "gold", "italic"], ["then over it.", "gold", "italic"]], "hook_secs": 99, "hook_t0": 0.5,
         "shot": {"kind": "clip", "clip": "bridge", "start": 9.0, "x": 0.56, "push": 0.03, "tag": BRIDGE}},
        {"key": "s1", "say": "We always thought | it was one long bridge.", "pause": 0.35, "amb": "road", "breath": 0.15,
         "cap_b": "We thought it was one long bridge.",
         "shot": {"kind": "clip", "follow": True, "push": 0.03}},
        {"key": "s2", "say": "Then RoamGem planned it: | forty kilometres, | forty-eight minutes.", "pause": 0.3, "amb": "town", "cut": True, "breath": 0.2,
         "cap_b": "Our plan: 40 km, 48 minutes.",
         "shot": {**APP, "from": "day+120", "to": "day+150", "move": 0.4, "caption": "Day 1 of our trip: Copenhagen to Malmö",
                  "rings": [["day", 0.42, {"x": 33, "y": 1825, "w": 294, "h": 78, "pad": 4}]]}},
        {"key": "s3", "say": "And on its map, | the road runs into the sea.", "pause": 0.5, "amb": "town", "cut": True, "breath": 0.15,
         "cap_b": "On its map, the road runs into the sea.",
         "shot": {**APP, "from": 720, "to": 760, "move": 0.4, "caption": "The map on top of our trip page",
                  "rings": [["day", 0.4, {"x": 146, "y": 217, "w": 92, "h": 58, "pad": 4, "color": (175, 80, 255)}]]}},
        {"key": "s4", "say": "So we looked it up. | First, a tunnel: | four kilometres, | under the ships.", "pause": 0.2, "amb": "wind", "cut": True, "breath": 0.2,
         "cap_b": "We looked it up. First, a tunnel.",
         "shot": {"kind": "clip", "clip": "cross", "start": 0.0, "push": 0.0}},
        {"key": "s5", "say": "Then an island, | made for this crossing.", "pause": 0.35, "amb": "wind", "breath": 0.15, "cut": True,
         "cap_b": "Then an island, made for this crossing.",
         "shot": {"kind": "clip", "follow": True, "push": 0.0}},
        {"key": "s6", "say": "And only then, | the bridge: | almost eight kilometres.", "pause": 0.5, "amb": "wind", "breath": 0.15, "cut": True,
         "cap_b": "Only then, the bridge: almost 8 km.",
         "shot": {"kind": "clip", "follow": True, "push": 0.0}},
        {"key": "s7", "say": "The catch? | The bridge has a toll, | and it's not in our total.", "pause": 0.35, "amb": "town", "cut": True, "breath": 0.2,
         "cap_b": "The catch? The toll is not in our total.",
         "shot": {**APP, "from": "tolls+20", "to": "toll+-20", "move": 0.4, "caption": "Day 1, under “Costs today”",
                  "rings": [["toll", 0.35, {"pad": 4}]]}},
        {"key": "s8", "say": "But what a way | to drive into Sweden.", "pause": 0.45, "amb": "road", "cut": True, "breath": 0.12,
         "cap_b": "But what a way to drive into Sweden.",
         "shot": {"kind": "clip", "clip": "bridge", "start": 23.5, "x": 0.55, "push": 0.03, "tag": BRIDGE}},
        {"key": "s9", "say": "The next afternoon: | the Turning Torso.", "pause": 0.45, "amb": "town", "cut": True, "breath": 0.2,
         "cap_b": "The next afternoon: the Turning Torso.",
         "shot": {"kind": "clip", "clip": "torso", "start": 0.5, "push": 0.04, "tag": "MALMÖ, SWEDEN"}},
        {"key": "e", "say": "Plan yours free, at RoamGem dot com.", "pause": 1.0, "amb": "town", "end": True,
         "shot": {"kind": "clip", "clip": "dusk", "start": 2.0, "zoom0": 1.15, "cy": 0.0, "push": 0.04}},
    ],
}

# ---------- the crossing, drawn: lengths to scale (operator's figures), heights not ----------
S = 2                      # supersampling
KM = 190                   # px per km (screen)
X0, X1 = -4.0, 21.0        # the drawn world in km; 0 = the tunnel's Danish portal
TUN, ISL, BRI = 4.05, 4.05 + 4.055, 4.05 + 4.055 + 7.845
SEA, BED, LAND = 800, 985, 772


def shade():
    """The lower half of the torso clip a little darker, so the big words of version B read over the pier's railing."""
    p = os.path.join(WORK, "clips", "torso.mp4"); src = os.path.join(WORK, "torso_src.mp4"); g = os.path.join(WORK, "shade.png")
    if os.path.exists(p): return
    if not os.path.exists(src): subprocess.run(["curl", "-sL", "-m", "300", "-o", src, SPEC["clips"]["torso"]["file_url"]], check=True)
    im = Image.new("RGBA", (1080, 1920))
    d = ImageDraw.Draw(im)
    for y in range(1920): d.line([0, y, 1080, y], fill=(8, 14, 18, int(135 * smooth(1000, 1180, y) * (1 - 0.6 * smooth(1300, 1560, y)))))
    im.save(g)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-i", g, "-filter_complex", "[0:v]scale=1080:1920:flags=lanczos[v];[v][1:v]overlay", "-an", "-crf", "15", p], check=True)


def smooth(a, b, x):
    k = max(0.0, min(1.0, (x - a) / (b - a)))
    return k * k * (3 - 2 * k)


def road(x):
    """Screen y of the road at km x: down into the tunnel, up onto the island, over the bridge's hump."""
    y = LAND + (1062 - LAND) * (smooth(-0.5, 0.8, x) - smooth(TUN - 0.8, TUN + 0.5, x))
    return y - 95 * (smooth(ISL, ISL + 3.0, x) - smooth(BRI - 3.0, BRI, x))


def world():
    w, h = int((X1 - X0) * KM * S), 1920 * S
    px = lambda km: (km - X0) * KM * S  # noqa: E731
    im = Image.new("RGB", (w, h))
    d = ImageDraw.Draw(im)
    def grad(y0, y1, a, b):
        for y in range(int(y0 * S), int(y1 * S)):
            k = (y / S - y0) / (y1 - y0)
            d.line([0, y, w, y], fill=tuple(int(a[i] + (b[i] - a[i]) * k) for i in range(3)))
    grad(0, SEA, (52, 78, 104), (222, 178, 132))
    grad(SEA, BED + 60, (44, 104, 122), (18, 58, 78))
    ground = [(0, h)]
    shore = [(-4, LAND), (-0.2, LAND), (0.25, SEA + 25), (0.7, BED - 10), (2, BED + 14), (3.4, BED - 6), (TUN - 0.3, SEA + 40), (TUN + 0.1, LAND + 4),
             (TUN + 0.5, LAND), (ISL - 0.4, LAND), (ISL, SEA + 20), (ISL + 0.6, BED - 45), (10, BED - 20), (12, BED), (14.4, BED - 25), (BRI - 0.3, SEA + 30), (BRI, LAND), (21, LAND)]
    n = 1500
    for i in range(n + 1):  # a soft line through the points
        x = X0 + (X1 - X0) * i / n
        for (a, ya), (b, yb) in zip(shore, shore[1:]):
            if a <= x <= b:
                ground.append((px(x), (ya + (yb - ya) * smooth(a, b, x)) * S)); break
    ground.append((w, h))
    d.polygon(ground, fill=(70, 58, 50))
    d.line(ground[1:-1], fill=(150, 128, 92), width=9 * S)
    for yy, c in ((1130, (62, 51, 45)), (1330, (53, 44, 40)), (1560, (45, 38, 36))):
        d.polygon([(0, h)] + [(X, (yy + 14 * math.sin(X / S / 210 + yy)) * S) for X in range(0, w + 1, 40)] + [(w, h)], fill=c)
    # Copenhagen's side: low houses; Malmö's side: houses and the Turning Torso
    roof = [(176, 92, 66), (206, 156, 84), (120, 128, 128), (188, 176, 150)]
    for i, x in enumerate([-3.7, -3.42, -3.1, -2.82, -2.5, -2.2, -1.9, -1.62] + [16.7, 16.95, 17.6, 17.9, 18.2, 18.5, 18.8]):
        hh = (62, 84, 54, 96, 70, 58, 80, 66)[i % 8]
        d.rectangle([px(x), (LAND - hh) * S, px(x) + 48 * S, (LAND + 3) * S], fill=roof[i % 4])
        d.polygon([(px(x) - 4 * S, (LAND - hh) * S), (px(x) + 24 * S, (LAND - hh - 24) * S), (px(x) + 52 * S, (LAND - hh) * S)], fill=(84, 58, 50))
    for j in range(9):
        y = LAND - 30 - j * 30; o = j * 2.2
        d.polygon([(px(17.25) + (o - 2) * S, (y + 27) * S), (px(17.25) + (46 + o) * S, (y + 27) * S), (px(17.25) + (48 + o) * S, y * S), (px(17.25) + o * S, y * S)], fill=(228, 224, 214))
    for i in range(9):  # the island is left to nature: bushes
        x = TUN + 0.9 + i * 0.32
        d.ellipse([px(x), (LAND - 16 - i % 3 * 6) * S, px(x) + 44 * S, (LAND + 12) * S], fill=(92, 112, 74))
    # the tunnel tube, cut open
    pts = [(-0.5 + (TUN + 1.0) * i / 300) for i in range(301)]
    for wd, c in ((84, (196, 188, 174)), (62, (58, 56, 60))):
        for x in pts:
            y = road(x) - 14
            if y > LAND + 18: d.ellipse([px(x) - wd / 2 * S, (y - wd / 2) * S, px(x) + wd / 2 * S, (y + wd / 2) * S], fill=c)
    x = 0.5
    while x < TUN - 0.4:
        d.rounded_rectangle([px(x), (road(x) - 41) * S, px(x) + 26 * S, (road(x) - 36) * S], radius=2 * S, fill=(255, 226, 160)); x += 0.34
    # the bridge: piers, two pairs of pylons (seen from the side: two), stays, deck
    x = ISL + 0.35
    mid = (ISL + BRI) / 2
    while x < BRI - 0.1:
        if abs(x - mid) > 0.75: d.rectangle([px(x) - 7 * S, road(x) * S, px(x) + 7 * S, (BED + 6) * S], fill=(150, 146, 138))
        x += 0.55
    for p in (mid - 0.75, mid + 0.75):
        top = road(p) - 205
        for k in range(1, 9):
            for sgn in (-1, 1): d.line([px(p), (top + 12 + k * 11) * S, px(p + sgn * k * 0.09), road(p + sgn * k * 0.09) * S], fill=(236, 230, 218), width=2 * S)
        d.polygon([(px(p) - 13 * S, (BED + 6) * S), (px(p) + 13 * S, (BED + 6) * S), (px(p) + 7 * S, top * S), (px(p) - 7 * S, top * S)], fill=(206, 200, 188))
    for wd, c, off in ((22, (120, 118, 114), 14), (8, (232, 226, 212), 2)):
        d.line([(px(ISL - 0.1 + (BRI - ISL + 0.2) * i / 400), (road(ISL - 0.1 + (BRI - ISL + 0.2) * i / 400) + off) * S) for i in range(401)], fill=c, width=wd * S)
    for a, b in ((X0, -0.35), (TUN + 0.35, ISL), (BRI, X1)):  # the road on land
        d.line([(px(a + (b - a) * i / 60), (road(a + (b - a) * i / 60) + 2) * S) for i in range(61)], fill=(232, 226, 212), width=8 * S)
    return im.resize((w // S, h // S), Image.LANCZOS)


def sprite(kind):
    k = 6
    if kind == "car":
        im = Image.new("RGBA", (96 * k, 46 * k), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
        d.polygon([(a * k, b * k) for a, b in ((22, 18), (32, 3), (62, 3), (74, 18))], fill=(200, 52, 44))
        d.polygon([(a * k, b * k) for a, b in ((28, 17), (35, 7), (46, 7), (46, 17))], fill=(196, 222, 230))
        d.polygon([(a * k, b * k) for a, b in ((49, 17), (49, 7), (60, 7), (68, 17))], fill=(196, 222, 230))
        d.rounded_rectangle([4 * k, 17 * k, 92 * k, 36 * k], radius=8 * k, fill=(214, 60, 50))
        d.ellipse([85 * k, 21 * k, 92 * k, 28 * k], fill=(255, 236, 170))
        for x in (24, 72):
            d.ellipse([(x - 10) * k, 25 * k, (x + 10) * k, 45 * k], fill=(28, 28, 32)); d.ellipse([(x - 4) * k, 31 * k, (x + 4) * k, 39 * k], fill=(190, 190, 190))
        return im.resize((96, 46), Image.LANCZOS)
    im = Image.new("RGBA", (330 * k, 130 * k), (0, 0, 0, 0)); d = ImageDraw.Draw(im)  # a cargo ship
    cols = [(196, 92, 62), (60, 110, 140), (214, 168, 84), (120, 132, 120)]
    for r in range(3):
        for c in range(7 - r): d.rectangle([(86 + c * 30) * k, (62 - r * 18) * k, (114 + c * 30) * k, (78 - r * 18) * k], fill=cols[(r * 2 + c) % 4])
    d.rectangle([34 * k, 20 * k, 74 * k, 80 * k], fill=(236, 232, 222)); d.rectangle([38 * k, 28 * k, 70 * k, 36 * k], fill=(70, 90, 104)); d.rectangle([46 * k, 4 * k, 58 * k, 20 * k], fill=(180, 72, 54))
    d.polygon([(a * k, b * k) for a, b in ((14, 78), (322, 78), (296, 126), (30, 126))], fill=(38, 52, 68))
    d.polygon([(a * k, b * k) for a, b in ((23, 108), (307, 108), (296, 126), (30, 126))], fill=(150, 58, 48))
    return im.resize((330, 130), Image.LANCZOS)


LABELS = {"s4": (0.9, "Tunnel", "4 km, under a shipping lane"), "s5": (0, "Island", "Peberholm, 4 km, man-made"), "s6": (0, "Bridge", "almost 8 km, over the sea")}


class Crossing(Story):
    """The story engine plus the names on the drawing, set after the film grade so they stay bright."""

    def shot(self, b, t, version):
        im = super().shot(b, t, version)
        if b["key"] in LABELS:
            at, big, small = LABELS[b["key"]]
            k = min(1, max(0, (t - at) / 0.3))
            im = self.text(im, (540, 300), big, self.font("serif", 112), alpha=k, shadow=0.55, blur=10)
            im = self.text(im, (540, 398), small, self.inter("SemiBold", 46), fill=(255, 226, 160), alpha=k, shadow=0.7, blur=7)
            im = self.text(im, (540, 1770), "Our drawing. Lengths to scale (Øresundsbron), heights not.", self.inter("Medium", 28), fill=(225, 220, 210), alpha=0.95, shadow=0.5, blur=4)
        return im


def crossing(story, plan):
    """The drawn clip for s4-s6: the camera follows the car; the car is where the voice is."""
    by = {b["key"]: b for b in plan}
    t4 = by["s4"]["start"]
    e4, e5, e6 = (by[k]["start"] + by[k]["secs"] - t4 for k in ("s4", "s5", "s6"))
    # (second, km): on the shore while "we looked it up", in the tunnel for its words, then the island, then the bridge
    keys = [(0, -1.5), (1.3, -0.75), (e4, TUN + 0.15), (e5, ISL + 0.1), (e6 + 0.6, BRI - 1.6)]

    def car_x(t):
        for (a, xa), (b, xb) in zip(keys, keys[1:]):
            if t <= b: return xa + (xb - xa) * (t - a) / (b - a)
        return keys[-1][1]

    def soft_x(t, r=0.45):  # averaged over +-r s, so the car never jerks from one speed to the next
        return sum(car_x(max(0, t + r * (j / 8 - 1))) for j in range(17)) / 17

    wim, car, ship = world(), sprite("car"), sprite("ship")
    dst = os.path.join(WORK, "clips", "cross.mp4")
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    ff = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "1080x1920", "-r", "30", "-i", "-",
                           "-c:v", "libx264", "-crf", "12", "-pix_fmt", "yuv420p", dst], stdin=subprocess.PIPE)
    for n in range(int((e6 + 1.0) * 30)):
        t = n / 30
        x = soft_x(t)
        cam = (x - X0) * KM - 460
        im = wim.transform((1080, 1920), Image.AFFINE, (1, 0, cam, 0, 1, 0), Image.BICUBIC).convert("RGBA")
        sx = (1.55 + 0.05 * t - X0) * KM - cam
        if -330 < sx < 1080:
            lay = Image.new("RGBA", im.size, (0, 0, 0, 0)); lay.paste(ship, (int(round(sx)), int(SEA - 104 + 3 * math.sin(t * 1.6))))
            im = Image.alpha_composite(im, lay)
        # the water in front of the hull, with a slow glint
        d = ImageDraw.Draw(im, "RGBA")
        for i in range(-1, 8):
            gx = (i * 190 - cam * 1.0 - t * 16) % 1520 - 190
            km = X0 + (cam + gx + 45) / KM
            if (0.35 < km - 0.25 and km + 0.25 < TUN - 0.15) or (ISL + 0.4 < km and km < BRI - 0.4):
                d.rounded_rectangle([gx, SEA + 26 + i % 3 * 22, gx + 90, SEA + 30 + i % 3 * 22], radius=2, fill=(150, 200, 208, 90))
        slope = math.degrees(math.atan2(road(x + 0.12) - road(x - 0.12), 0.24 * KM))
        c = car.rotate(-slope, expand=True, resample=Image.BICUBIC)
        lay = Image.new("RGBA", im.size, (0, 0, 0, 0)); lay.paste(c, (int(460 - c.width / 2), int(road(x) - 20 - c.height / 2)))
        im = Image.alpha_composite(im, lay).convert("RGB")
        ff.stdin.write(im.tobytes())
    ff.stdin.close(); assert ff.wait() == 0


if __name__ == "__main__":
    what = tuple(a for a in sys.argv[1:] if a in ("a", "b")) or ("a", "b")
    os.makedirs(os.path.join(WORK, "clips"), exist_ok=True)
    shade()
    st = Crossing(SPEC)
    plan, _ = st.timeline()
    crossing(st, plan)
    st.run(what)
