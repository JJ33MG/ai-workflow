"""RoamGem YouTube PILOT A (23 Dec, for Jarne to judge; not uploaded, not in the library): "Road trip in numbers", a What
If-style Short (1080x1920) for road trips: one question about a drive everyone can picture, answered step by step on an
animated map with one new big number every few seconds, a twist at the end, and a soft "Plan yours free · roamgem.com".
Why: What If gets ~1,000-1,380 views per Short with that formula (docs/youtube-waarom-whatif-dec-2026.md); RoamGem's own
reels that started fastest were short questions with a concrete number (productions/LEARNINGS.md "## RoamGem").

HOOK (5 candidates; the pick is the first spoken line, the big text in frame 0 and the YouTube title):
  1. "What does it really cost to drive from Amsterdam to Barcelona?"   <- PICK: a drive millions picture, money (everyone
     has a guess), and the answer only lands at the end; the twist (the toll-free road) re-opens it.
  2. "Amsterdam to Barcelona by car: how many countries do you cross?"
  3. "Drive Amsterdam to Barcelona. Guess the bill."
  4. "Amsterdam to Barcelona without one toll: worth it?"   (gives the twist away)
  5. "How much is a 1,571 km road trip to Barcelona?"        (a number nobody can picture yet)

EVERY NUMBER comes from one real RoamGem trip, planned on 23 Dec as any visitor (POST https://roamgem.com/api/trips/generate
with x-rg-internal: 1; body: Amsterdam, Netherlands -> Barcelona, Spain, 14-16 Jun 2027, own car, hotel, 2 travellers,
600 km a day, 2 gems a day): https://roamgem.com/trips/cmy0b2jj700102mex99nn90vy (read with GET /api/trips/<id> into
out/data/tripA.json; the script reads that file and asserts the numbers it says). What it shows: totalDistance 1,571 km;
planner.legs 932 km / 9.7 h and 639 km / 6.5 h (16.2 h), countries NL 140, BE 214, LU 64, FR 514+200, ES 439 km;
planner.longDays: day 1 flagged long; costs.legs fuel 108.26 + 67.63, tolls 35.98 + 22.78, vignettes none; overnight
€110 (one night, Lyon); trip total €345 (estimate, prices of 22 Nov 2026); costs.cheaper: toll-free road saves €44,
+4.6 h, +91 km. Derived here: fuel per 100 km, per person (2 travellers). Not said: where on the road the tolls are.
Map: Natural Earth (public domain) and the trip's own routes (planner.route and planner.alt.route, geo_prep.py).
Music: stock API "upbeat" (Mixkit Stock Music Free License), ducked low; mix by productions/whatif/mix.py.

  python3 geo_prep.py A   (once, system python with shapely)
  /tmp/claude-0/tts/bin/python pilotA_amsterdam_barcelona.py [--plan | --frames 1.0,12.5]
"""
import json, math, os, re, subprocess, sys, urllib.request
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, "/tmp/claude-0/tts"); sys.path.insert(0, HERE); sys.path.insert(0, f"{HERE}/../whatif")
from say import say
from mix import render, loudness
import mapkit as mk

D = f"{HERE}/out/workA"; OUT = f"{HERE}/out/pilotA_amsterdam_barcelona.mp4"
W, H, FPS = 1080, 1920, 30
VOICE = ("am_michael", 1.15)
TRIP_URL = "https://roamgem.com/trips/cmy0b2jj700102mex99nn90vy"
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
def fit(d, txt, wt, size, maxw):
    while d.textlength(txt, font=font(wt, size)) > maxw and size > 20: size -= 2
    return font(wt, size)

# ---------- the trip (read, never typed in) ----------
T = json.load(open(f"{HERE}/out/data/tripA.json"))
legs, costs = T["planner"]["legs"], T["costs"]
KM = T["totalDistance"]; HOURS = sum(l["hours"] for l in legs)
FUEL = sum(c["fuel"] for c in costs["legs"]); TOLLS = sum(c["tolls"] for c in costs["legs"])
VIGN = sum(v["price"] for c in costs["legs"] for v in c["vignettes"]); NIGHT = costs["overnight"]
NIGHTS = len(legs) - 1; TOTAL = FUEL + TOLLS + VIGN + NIGHT * NIGHTS
CH = costs["cheaper"]; SAVES, EXTRA_H, EXTRA_KM = CH["saves"], CH["extraHours"], CH["extraKm"]
order = []                                   # country, km where the car enters it
acc = 0
for l in legs:
    for c in l["countries"]:
        if not order or order[-1][0] != c["code"]: order.append([c["code"], acc])
        acc += c["km"]
KM_IN = {}
acc = 0
for l in legs:
    for c in l["countries"]: KM_IN[c["code"]] = KM_IN.get(c["code"], 0) + c["km"]
STOPS = {s["location"].split(",")[0]: (s["longitude"], s["latitude"]) for s in T["stops"]}
def hm(h): return f"{int(h)} h {round((h - int(h)) * 60):02d}"
# what the voice says must be what the trip says
assert KM == 1571 and len(legs) == 2 and round(HOURS, 1) == 16.2 and [c for c, _ in order] == ["NL", "BE", "LU", "FR", "ES"]
assert KM_IN["LU"] == 64 and round(FUEL) == 176 and round(FUEL / KM * 100) == 11 and round(TOLLS) == 59 and VIGN == 0
assert NIGHT == 110 and NIGHTS == 1 and T["planner"]["overnights"][0].startswith("Lyon") and round(TOTAL) == T["totalCost"] == 345
assert round(TOTAL / 2) == 172 and SAVES == 44 and EXTRA_H == 4.6 and T["planner"]["longDays"][0]["day"] == 1
NAMES = {"NL": "Netherlands", "BE": "Belgium", "LU": "Luxembourg", "FR": "France", "ES": "Spain"}

HOOK = "What does it really cost to drive from Amsterdam to Barcelona?"
# key, big number, label, narration, card ((value, label), (value, label)), comparison, chip
STAGES = [
    ("km", f"{KM:,} km", "Amsterdam → Barcelona",
     "RoamGem planned it as a real trip: one thousand five hundred and seventy-one kilometres, in two days.",
     ((f"{legs[0]['km']} km", "day 1"), (f"{legs[1]['km']} km", "day 2")), "one night on the way: Lyon", f"{KM:,} km"),
    ("hours", hm(HOURS), "at the wheel",
     "Sixteen hours at the wheel. Day one alone: nine hours forty-two.",
     ((hm(legs[0]["hours"]), "day 1"), (hm(legs[1]["hours"]), "day 2")), "≈ two full 8-hour working days", f"{hm(HOURS)}"),
    ("borders", f"{len(order)} countries", "one road, four borders",
     "Five countries: the Netherlands, Belgium, Luxembourg, France and Spain. Luxembourg takes just sixty-four kilometres.",
     ((f"{KM_IN['FR']} km", "in France"), (f"{KM_IN['LU']} km", "in Luxembourg")), f"France is {KM_IN['FR'] / KM:.0%} of the drive", f"{len(order)} countries"),
    ("fuel", f"€{FUEL:.0f}", "fuel (petrol car)",
     "Fuel: a hundred and seventy-six euros. About eleven euros for every hundred kilometres.",
     ((f"€{costs['legs'][0]['fuel']:.0f}", "day 1"), (f"€{costs['legs'][1]['fuel']:.0f}", "day 2")), f"€{FUEL / KM * 100:.2f} per 100 km", f"fuel €{FUEL:.0f}"),
    ("tolls", f"€{TOLLS:.0f}", "tolls",
     "Tolls: fifty-nine euros. Vignettes: zero. No country on this road asks for one.",
     ((f"€{TOLLS:.2f}", "tolls"), ("€0", "vignettes")), "no vignette needed on this route", f"tolls €{TOLLS:.0f}"),
    ("total", f"€{TOTAL:.0f}", "the whole trip",
     "Plus one hotel night in Lyon, about a hundred and ten. Total: three hundred and forty-five euros.",
     ((f"€{NIGHT}", "hotel in Lyon"), (f"€{TOTAL / 2:.0f}", "per person")), f"fuel €{FUEL:.0f} + tolls €{TOLLS:.0f} + night €{NIGHT}", None),
    ("twist", f"−€{SAVES}", "skip every toll road",
     "But skip every toll road, and you save forty-four euros. The price: four and a half hours more driving.",
     ((f"−€{SAVES}", "cheaper"), (f"+{hm(EXTRA_H)}", "longer")), f"+{EXTRA_KM} km · under €10 per extra hour", None),
]
OUTRO = "Forty-four euros, or four and a half hours: which would you pick? Plan yours free on roamgem dot com."
FOOT = "real RoamGem trip · 2 travellers, petrol car · estimates, prices of 22 Nov 2026"

# ---------- map views (lon, lat, px per degree) ----------
FULL = (3.7, 46.9, 56.0); BENELUX = (5.0, 50.9, 135.0); LYON = (4.6, 45.6, 120.0); WIDE = (3.5, 46.9, 52.0)
HOOK_V = (4.6, 51.3, 120.0)
MAP_CY = 1010 / H                     # the map's centre sits between the title panel and the card
GEO = None
def geo():
    global GEO
    if GEO is None: GEO = mk.Geo("A")
    return GEO

def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)

def car_km(kind, k, el, dur):
    """How far the car has driven at this moment."""
    if kind == "hook": return 40 * smooth(el / 3)
    key = STAGES[k][0] if kind == "stage" else "out"
    if key == "km": return 40 + (KM - 40) * smooth((el - 0.3) / max(1, dur - 1.0))
    return KM

def lit_at(km): return {c for c, at in order if at <= km + 1}

def pin(d, P, ss, lonlat, name, side="r", col=mk.INK, big=False):
    x, y = P((lonlat[0], mk.merc(lonlat[1])))
    mk.dot(d, x, y, (11 if big else 8) * ss, col, ring=(255, 255, 255), rw=4 * ss)
    f = font("Bold", (34 if big else 28) * ss); tw = d.textlength(name, font=f)
    tx = x + 22 * ss if side == "r" else x - 22 * ss - tw
    d.rounded_rectangle([tx - 10 * ss, y - 24 * ss, tx + tw + 10 * ss, y + 24 * ss], radius=12 * ss, fill=(255, 255, 255))
    d.text((tx, y), name, font=f, fill=col, anchor="lm")

def country_label(d, P, ss, lonlat, txt, col=mk.GREEN_D, size=30):
    x, y = P((lonlat[0], mk.merc(lonlat[1])))
    if y < 540 * ss or y > 1500 * ss: return                  # never half under the title panel or the card
    d.text((x, y), txt, font=font("ExtraBold", size * ss), fill=col, anchor="mm", stroke_width=5 * ss, stroke_fill=(255, 255, 255))

LABEL_AT = {"NL": (5.9, 52.75), "BE": (4.0, 50.75), "LU": (6.1, 49.62), "FR": (3.6, 48.7), "ES": (-0.6, 41.9)}

def map_layer(kind, k, el, dur):
    km = car_km(kind, k, el, dur); key = STAGES[k][0] if kind == "stage" else kind
    G = geo()
    def layer(d, P, ss):
        if key == "hours":                                 # day 1 green, day 2 yellow
            split = legs[0]["km"]
            mk.polyline(d, [P(p) for p in G.upto(split)], mk.GREEN, 9, ss)
            d2 = [p for p, c in zip(G.route, G.km) if c >= split]
            mk.polyline(d, [P(p) for p in d2], mk.YELLOW, 9, ss)
        else:
            mk.polyline(d, [P(p) for p in G.upto(km)], mk.GREEN, 9, ss)
        if key == "borders":
            for code, at in order:
                if el > 0.3 + 0.5 * [c for c, _ in order].index(code):
                    country_label(d, P, ss, LABEL_AT[code], NAMES[code], size=30 if code != "LU" else 26)
        pin(d, P, ss, STOPS["Amsterdam"], "Amsterdam", "r", big=True)
        if km >= KM - 1 or key in ("hours",): pin(d, P, ss, STOPS["Barcelona"], "Barcelona", "r", big=True)
        if key in ("hours", "total", "fuel", "tolls", "twist") or (key == "km" and km > legs[0]["km"]) or kind == "outro":
            pin(d, P, ss, STOPS["Lyon"], "Lyon · night" if key == "total" else "Lyon", "l")
        if key == "twist" or kind == "outro":              # the toll-free road on top, so it shows all the way
            u = 1.0 if kind == "outro" else smooth((el - 0.6) / 2.6)
            alt = G.upto(G.alt_km[-1] * u, alt=True)
            mk.dashed(d, [P(p) for p in alt], mk.ORANGE, 7, ss)
        if km < KM - 1 and kind != "outro":                # the car
            x, y = P(G.at(km))
            r = (16 + 3 * math.sin(el * 6)) * ss
            d.ellipse([x - r - 8 * ss, y - r - 8 * ss, x + r + 8 * ss, y + r + 8 * ss], fill=(255, 255, 255))
            d.ellipse([x - r, y - r, x + r, y + r], fill=mk.ORANGE)
        if key == "twist" and el > 2.6:
            x, y = P(far_point()); x += 30 * ss
            d.text((x, y), "toll-free road", font=font("ExtraBold", 30 * ss), fill=mk.ORANGE, anchor="lm", stroke_width=5 * ss, stroke_fill=(255, 255, 255))
    return layer, lit_at(km)

_far = None
def far_point():
    """Where the toll-free road runs farthest from the fast one (for its label)."""
    global _far
    if _far is None:
        G = geo(); main = G.route[::20]
        _far = max(G.alt[::20], key=lambda a: min((a[0] - m[0]) ** 2 + (a[1] - m[1]) ** 2 for m in main))
    return _far

def view_at(kind, k, el, dur):
    if kind == "hook": return mk.lerp_view(HOOK_V, FULL, smooth((el - 2.2) / 1.6))
    if kind == "outro": return WIDE
    key = STAGES[k][0]
    if key == "km": return mk.lerp_view((4.8, 50.0, 85.0), FULL, smooth((el - 0.2) / 2.5))
    if key == "borders":
        if el < 2.6: return mk.lerp_view(FULL, BENELUX, smooth((el - 0.2) / 1.6))
        return mk.lerp_view(BENELUX, FULL, smooth((el - 3.8) / 1.6))
    if key == "total": return mk.lerp_view(FULL, LYON, smooth((el - 0.2) / 1.4)) if el < 3.2 else mk.lerp_view(LYON, FULL, smooth((el - 3.6) / 1.4))
    if key == "twist": return mk.lerp_view(FULL, WIDE, smooth(el / 1.0))
    return FULL

# ---------- overlays ----------
WHITE = (255, 255, 255)
def panel(d, y0, y1): d.rounded_rectangle([40, y0, W - 40, y1], radius=44, fill=WHITE)

def chips(d, k):
    items = [STAGES[j][6] for j in range(k) if STAGES[j][6]][-4:]
    if items:
        s = "  ·  ".join(items); d.text((W / 2, 455), s, font=fit(d, s, "SemiBold", 32, W - 140), fill=(100, 106, 112), anchor="mm")

def card(d, k, el):
    (a, la), (b, lb) = STAGES[k][4]
    u = smooth((el - 1.0) / 0.35); y0 = 1530 + (1 - u) * 60
    if u <= 0: return
    d.rounded_rectangle([60, y0, W - 60, y0 + 250], radius=40, fill=WHITE)
    cols = (mk.GREEN, (196, 132, 10)) if STAGES[k][0] == "hours" else (mk.INK, mk.GREEN)   # day colours of the map
    for x, val, lab, col in ((W / 2 - 230, a, la, cols[0]), (W / 2 + 230, b, lb, cols[1])):
        d.text((x, y0 + 66), val, font=fit(d, val, "ExtraBold", 70, 420), fill=col, anchor="mm")
        d.text((x, y0 + 124), lab, font=fit(d, lab, "SemiBold", 32, 420), fill=(110, 115, 120), anchor="mm")
    d.text((W / 2, y0 + 196), STAGES[k][5], font=fit(d, STAGES[k][5], "Bold", 40, W - 200), fill=mk.INK, anchor="mm")

def counter_text(key, el, final):
    """The big number counts up while it is said."""
    u = 0.35 + 0.65 * smooth((el - 0.25) / 1.4)   # never a "€0 tolls" frame: it starts a third of the way up
    if key == "km": return f"{int(KM * u):,} km" if u < 1 else final
    if key == "fuel": return f"€{FUEL * u:.0f}"
    if key == "tolls": return f"€{TOLLS * u:.0f}"
    if key == "total": return f"€{NIGHT + (TOTAL - NIGHT) * smooth((el - 3.4) / 1.4):.0f}"   # the night, then the bill on top
    if key == "hours": h = HOURS * u; return hm(h)
    if key == "borders": return f"{min(len(order), 1 + int(el / 0.5))} countries"
    if key == "twist": return f"−€{SAVES * u:.0f}"
    return final

def frame(args):
    i, plan = args; t = i / FPS
    seg = next(p for p in plan if p[0] <= t < p[1]) if t < plan[-1][1] else plan[-1]
    kind, k = seg[2], seg[3]; el = t - seg[0]; dur = seg[1] - seg[0]
    layer, lit = map_layer(kind, k, el, dur)
    im = mk.render_map(geo(), W, H, view_at(kind, k, el, dur), lit=lit, cy_frac=MAP_CY, layers=[layer])
    d = ImageDraw.Draw(im)
    d.text((W / 2, H - 52), FOOT, font=fit(d, FOOT, "SemiBold", 28, W - 80), fill=mk.INK, anchor="mm", stroke_width=4, stroke_fill=(255, 255, 255))
    if kind == "hook":
        panel(d, 70, 560)
        d.text((W / 2, 150), "AMSTERDAM → BARCELONA", font=font("ExtraBold", 50), fill=mk.GREEN, anchor="mm")
        for j, part in enumerate(["what does it", "REALLY cost?"]):
            d.text((W / 2, 258 + j * 124), part, font=fit(d, part, "ExtraBold", 124, W - 140), fill=mk.ORANGE if j else mk.INK, anchor="mm")
        q = "€ ? ? ?"                                     # the bill, still unknown
        d.text((W / 2, 492), q, font=font("ExtraBold", 64), fill=(150, 156, 162) if (i // 8) % 2 else (200, 205, 210), anchor="mm")
    elif kind == "stage":
        key = STAGES[k][0]; panel(d, 70, 500)
        d.text((W / 2, 128), "ROAD TRIP IN NUMBERS", font=font("ExtraBold", 40), fill=mk.GREEN, anchor="mm")
        big = counter_text(key, el, STAGES[k][1]) if el > 0.25 else ""
        d.text((W / 2, 250), big, font=fit(d, STAGES[k][1] + "0", "ExtraBold", 150, W - 160), fill=mk.ORANGE if key == "twist" else mk.INK, anchor="mm")
        lab = STAGES[k][2]
        d.text((W / 2, 362), lab, font=fit(d, lab, "Bold", 52, W - 160), fill=mk.GREEN, anchor="mm")
        chips(d, k)
        card(d, k, el)
    else:
        panel(d, 70, 640)
        for j, (part, col) in enumerate(((f"−€{SAVES}", mk.ORANGE), ("or", (120, 125, 130)), (f"+{hm(EXTRA_H)}?", mk.INK))):
            d.text((W / 2, 175 + j * 120), part, font=fit(d, part, "ExtraBold", 120 if j != 1 else 60, W - 160), fill=col, anchor="mm")
        d.text((W / 2, 545), "Which would you pick?", font=font("ExtraBold", 58), fill=mk.GREEN, anchor="mm")
        if el > 2.0:
            u = smooth((el - 2.0) / 0.4); y0 = 1530 + (1 - u) * 50
            d.rounded_rectangle([90, y0, W - 90, y0 + 190], radius=95, fill=mk.GREEN_D)
            d.text((W / 2, y0 + 70), "Plan yours free", font=font("ExtraBold", 66), fill=WHITE, anchor="mm")
            d.text((W / 2, y0 + 140), "roamgem.com", font=font("Bold", 46), fill=mk.YELLOW, anchor="mm")
    im.save(f"{D}/f/{i:05d}.jpg", quality=90)

def dur(p): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p]))

def music(path, tag="upbeat"):
    if os.path.exists(path): return
    req = urllib.request.Request("https://ai-workflow-production-4c95.up.railway.app/api/stock/music",
                                 data=json.dumps({"tag": tag, "count": 3}).encode(), headers={"Content-Type": "application/json"})
    m = json.load(urllib.request.urlopen(req, timeout=60))[0]
    urllib.request.urlretrieve(m["url"], path); print("music", m["id"], m["license"])

if __name__ == "__main__":
    os.makedirs(f"{D}/f", exist_ok=True)
    lines = [("hook", HOOK)] + [(f"s{i}", st[3]) for i, st in enumerate(STAGES)] + [("outro", OUTRO)]
    t = 0.0; plan = []; voice = []; subs = []
    for key, text in lines:
        p = f"{D}/{key}.mp3"
        if not os.path.exists(p): say(text, VOICE[0], p, speed=VOICE[1])
        L = dur(p); start = t; lead = 0.1 if key == "hook" else 0.3
        voice.append((p, t + lead))
        extra = {"hook": 0.4, "s0": 0.5, "s5": 0.5, "s6": 0.7, "outro": 1.4}.get(key, 0.3)
        t += L + lead + extra
        kind = "hook" if key == "hook" else "outro" if key == "outro" else "stage"
        plan.append((start, t, kind, int(key[1:]) if kind == "stage" else 0))
    total = t
    if "--plan" in sys.argv: print([(round(a, 2), round(b, 2), c, k) for a, b, c, k in plan], round(total, 1)); sys.exit()
    if "--frames" in sys.argv:
        for x in map(float, sys.argv[sys.argv.index("--frames") + 1].split(",")): frame((int(x * FPS), plan))
        sys.exit()
    for f in os.listdir(f"{D}/f"): os.remove(f"{D}/f/{f}")
    with Pool(4) as pool_: list(pool_.imap_unordered(frame, [(i, plan) for i in range(int(total * FPS))], chunksize=6))
    fxs = [("wind", s_ + 0.15, 0.3, 1.0) for (s_, e, kind, k) in plan if kind == "stage" and STAGES[k][0] not in ("twist",)]
    fxs += [("hit", s_ + 0.2, 0.4, 1.0) for (s_, e, kind, k) in plan if kind == "stage" and STAGES[k][0] == "twist"]
    music(f"{D}/music.mp3")
    render(D, voice, fxs, f"{D}/music.mp3", total, OUT, FPS)
    print("total", round(total, 1), "trip", TRIP_URL)
