"""RoamGem YouTube PILOT B (23 Dec, for Jarne to judge; not uploaded, not in the library): "Search answer", a 16:9 video
(1920x1080) that answers one question people type into YouTube/Google, with clear chapters on screen and the REAL
roamgem.com trip page next to clean number and map graphics, calm voice. This 70-80 s proof stands for a 6-8 min video
(the full one would add per chapter: the stops on the way, parking, pass opening times, the toll-free road driven).

SEARCH PHRASING: Google/YouTube autocomplete (suggestqueries.google.com, also Bing and DuckDuckGo) is blocked from this
sandbox's network, so the phrasing is an ASSUMPTION, not measured: "munich to dolomites drive / by car", "do you need a
vignette munich to dolomites", "munich to dolomites tolls". The Brain's own demand research (runs on Railway, where the
autocomplete hosts are reachable) can confirm it before a real upload.

HOOK (5 candidates; the pick is the YouTube title, the first big text and, in spoken form, the first line):
  1. "Munich to the Dolomites by car: vignette, tolls and real costs"   <- PICK: starts with the words people search
     (route + "by car"), names the two questions every first-timer has (vignette? tolls?) and promises a number.
  2. "Do you need a vignette to drive from Munich to the Dolomites?"   (strong yes/no, but narrower than the video)
  3. "Munich to Cortina d'Ampezzo: what the drive really costs"         (Cortina is searched less than "Dolomites")
  4. "Munich → Dolomites: €13 vignette, €10 tolls, and the road that skips them"   (gives the answers away in the title)
  5. "Driving to the Dolomites from Munich? Watch this before you go"   (clickbait, no keyword weight)

EVERY NUMBER comes from one real RoamGem trip, planned on 23 Dec as any visitor (POST https://roamgem.com/api/trips/generate
with x-rg-internal: 1; body: Munich, Germany -> Cortina d'Ampezzo, Italy, 14-16 Jun 2027, own car, hotel, 2 travellers,
300 km a day, 2 gems a day): https://roamgem.com/trips/cmy0b3xdq001c2mexiajkh4ma (API read into out/data/tripB.json,
page captured with captureB.cjs). What it shows: 326 km, 4 h 42 (planner.legs 162 km / 2.0 h + 164 km / 2.7 h; countries
DE 62, AT 105, IT 159 km; via Innsbruck and the Brenner, as the page's day plan and map show); costs: Austrian 10-day
vignette €12.80 (the only vignette), tolls €9.54, petrol €36.83, hotel tonight €110 (RoamGem's flat estimate), day and
whole trip €169 (estimate, prices of 22 Nov 2026); toll chip "Skip the toll roads and save about €13 / About 40 min
longer" (costs.cheaper saves 13, extraHours 0.6); gem "Tofana di Rozes (3225 mt)", "Real place, rated 5.0 by 339 Google
reviewers". Not said: anything the trip does not show (parking prices, pass opening times, toll booth places).
Map: Natural Earth (public domain) and the trip's own planner.route (geo_prep.py). Music: stock API "calm" (Mixkit Stock
Music Free License), low; mix by productions/whatif/mix.py.

  python3 geo_prep.py B; node captureB.cjs cmy0b3xdq001c2mexiajkh4ma out/capB
  /tmp/claude-0/tts/bin/python pilotB_munich_dolomites.py [--plan | --frames 3,20]
"""
import json, math, os, subprocess, sys, urllib.request
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageFont, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, "/tmp/claude-0/tts"); sys.path.insert(0, HERE); sys.path.insert(0, f"{HERE}/../whatif")
from say import say
from mix import render
import mapkit as mk

D = f"{HERE}/out/workB"; OUT = f"{HERE}/out/pilotB_munich_dolomites.mp4"; CAP = f"{HERE}/out/capB"
W, H, FPS = 1920, 1080, 30
VOICE = ("af_heart", 0.95)
TRIP_ID = "cmy0b3xdq001c2mexiajkh4ma"; TRIP_URL = f"https://roamgem.com/trips/{TRIP_ID}"
F = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
_fc = {}
def font(w, s):
    if (w, s) not in _fc: _fc[(w, s)] = ImageFont.truetype(F.format(w), s)
    return _fc[(w, s)]
def fit(d, txt, wt, size, maxw):
    while d.textlength(txt, font=font(wt, size)) > maxw and size > 18: size -= 2
    return font(wt, size)

# ---------- the trip (read, never typed in) ----------
T = json.load(open(f"{HERE}/out/data/tripB.json"))
legs, C = T["planner"]["legs"], T["costs"]
KM = T["totalDistance"]; HOURS = sum(l["hours"] for l in legs)
VIG = [v for c in C["legs"] for v in c["vignettes"]]; VIGN = sum(v["price"] for v in VIG)
TOLLS = sum(c["tolls"] for c in C["legs"]); FUEL = sum(c["fuel"] for c in C["legs"]); NIGHT = C["overnight"]
TOTAL = VIGN + TOLLS + FUEL + NIGHT
KM_IN = {}
for l in legs:
    for c in l["countries"]: KM_IN[c["code"]] = KM_IN.get(c["code"], 0) + c["km"]
GEM = T["hiddenGems"][0]
STOPS = {s["location"].split(",")[0]: (s["longitude"], s["latitude"]) for s in T["stops"]}
assert KM == 326 and len(VIG) == 1 and VIG[0]["country"] == "AT" and VIGN == 12.8 and round(TOLLS, 2) == 9.54
assert round(FUEL) == 37 and NIGHT == 110 and round(TOTAL) == T["totalCost"] == 169 and C["cheaper"]["saves"] == 13
assert list(KM_IN) == ["DE", "AT", "IT"] and GEM["name"].startswith("Tofana di Rozes") and GEM["rating"] == 5 and GEM["reviews"] == 339
def eur(x): return f"€{x:,.2f}"

# ---------- the page capture ----------
BOX = json.load(open(f"{CAP}/boxes.json")); PAGE = None; PS = 1.5      # capture scale (CSS px -> png px)
def page():
    global PAGE
    if PAGE is None: PAGE = Image.open(f"{CAP}/full.png").convert("RGB")
    return PAGE
def row(k, x1=1204):                                  # a whole cost row, from its label to the amount
    b = BOX[k]; return (b["x"] - 10, b["y"] - 9, x1 - b["x"] + 20, b["h"] + 18)
RINGS = {"map": (BOX["map"]["x"], BOX["map"]["y"], BOX["map"]["w"], BOX["map"]["h"]),
         "toll": (16, 608, 608, 96), "vignette": row("vignette"), "tolls": row("tolls"), "petrol": row("petrol"),
         "hotel": row("hotel"), "daytotal": row("daytotal"), "gem": (711, 2340, 244, 370), "whole": (691, 284, 173, 108)}
CAMS = {"top": (640, 560, 0.78), "map": (330, 360, 1.45), "costs": (960, 1700, 1.55), "toll": (330, 640, 1.5),
        "gem": (870, 2510, 1.25), "whole": (900, 360, 1.25)}

# ---------- the script ----------
CHAPTERS = ["Route", "Vignette?", "Tolls", "Fuel", "Where to sleep", "Total"]
HOOK = "Driving from Munich to the Dolomites? Here's what it really costs: the route, the vignette, tolls, fuel and a bed, from a real trip plan."
# key, chapter index, title, big number, sub line, narration, page keyframes [(t, cam, ring)], bill line or None
STAGES = [
    ("route", 0, "The route", f"{KM} km", f"about 4 h 40 of driving · Germany {KM_IN['DE']} km, Austria {KM_IN['AT']} km, Italy {KM_IN['IT']} km",
     "I planned Munich to Cortina d'Ampezzo on RoamGem. It's three hundred and twenty-six kilometres, about four hours forty of driving, through Germany, Austria and Italy, over the Brenner.",
     [(0, "map", "map")], None),
    ("vignette", 1, "Vignette or not?", eur(VIGN), "only Austria asks for one on this road: the 10-day vignette",
     "Do you need a vignette? On this road, yes, but only for Austria. RoamGem adds the ten-day vignette: twelve euros eighty.",
     [(0, "costs", "vignette")], ("Austrian vignette", VIGN)),
    ("tolls", 2, "Tolls", eur(TOLLS), "toll-free road: about €13 cheaper, about 40 min longer",
     "Tolls come on top: about nine euros fifty. Want to skip them? The page shows a toll-free road: about thirteen euros cheaper, and about forty minutes longer.",
     [(0, "costs", "tolls"), (4.6, "toll", "toll")], ("Tolls", TOLLS)),
    ("fuel", 3, "Fuel", eur(FUEL), "petrol for the whole drive",
     "Petrol for the drive: about thirty-seven euros.",
     [(0, "costs", "petrol")], ("Petrol", FUEL)),
    ("sleep", 4, "Where to sleep", f"€{NIGHT}", "one hotel night in Cortina (RoamGem's estimate)",
     "One hotel night in Cortina, counted at about a hundred and ten euros. And on the way, a checked gem: Tofana di Rozes, rated five point oh by three hundred and thirty-nine Google reviewers.",
     [(0, "costs", "hotel"), (4.4, "gem", "gem")], ("Hotel, 1 night", NIGHT)),
    ("total", 5, "Total", f"€{TOTAL:.0f}", "for two people, all in · estimate, prices of 22 Nov 2026",
     "All in: about a hundred and sixty-nine euros, for two people. Plan your own route for free on roamgem dot com.",
     [(0, "costs", "daytotal"), (3.0, "whole", "whole")], None),
]

# ---------- drawing ----------
CREAM, INK, GREY, GREEN, GREEN_D, YELLOW, PURPLE, ORANGE = (245, 240, 232), (22, 28, 32), (105, 110, 112), (16, 104, 82), (11, 61, 51), (246, 182, 46), (127, 86, 217), (226, 96, 52)
WIN = (60, 120, 1060, 1030)          # browser window on the left
CHROME = 52
def smooth(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)

def cam_at(kind, k, el):
    """Camera on the page: the previous chapter's last view glides to this chapter's keyframes."""
    if kind == "hook": return CAMS["top"], None, 0
    keys = STAGES[k][6] if kind == "stage" else STAGES[-1][6]
    prev = CAMS["top"] if (kind == "stage" and k == 0) else CAMS[(STAGES[k - 1][6] if kind == "stage" else STAGES[-1][6])[-1][1]]
    if kind == "outro": return CAMS[keys[-1][1]], keys[-1][2], 9
    cam = prev; ring = None; since = 0
    for t0, c, r in keys:
        if el >= t0:
            u = smooth((el - t0) / 0.9); a = cam; b = CAMS[c]
            cam = tuple(a[j] + (b[j] - a[j]) * u for j in range(3)); ring = r; since = el - t0
    return cam, ring, since

def draw_page(im, cam, ring, since):
    x0, y0, x1, y1 = WIN; iw, ih = x1 - x0, y1 - y0 - CHROME
    cx, cy, z = cam; wc, hc = iw / z, ih / z
    cx = min(max(cx, wc / 2), 1280 - wc / 2) if wc < 1280 else 640
    cy = max(cy, hc / 2)
    l, t = cx - wc / 2, cy - hc / 2
    crop = page().crop((int(l * PS), int(t * PS), int((l + wc) * PS), int((t + hc) * PS))).resize((iw, ih), Image.LANCZOS)
    # window: shadow, chrome, page
    sh = Image.new("L", (W, H), 0); ImageDraw.Draw(sh).rounded_rectangle([x0 + 6, y0 + 14, x1 + 6, y1 + 14], radius=22, fill=90)
    im.paste((0, 0, 0), (0, 0), sh.filter(ImageFilter.GaussianBlur(18)))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([x0, y0, x1, y1], radius=22, fill=(236, 233, 228))
    for j, col in enumerate(((236, 106, 94), (245, 191, 79), (98, 197, 84))): d.ellipse([x0 + 22 + j * 26, y0 + 19, x0 + 36 + j * 26, y0 + 33], fill=col)
    d.rounded_rectangle([x0 + 120, y0 + 11, x1 - 40, y0 + 41], radius=15, fill=(255, 255, 255))
    d.text((x0 + 140, y0 + 26), f"roamgem.com/trips/{TRIP_ID}", font=font("Medium", 20), fill=GREY, anchor="lm")
    mask = Image.new("L", (iw, ih), 0); ImageDraw.Draw(mask).rounded_rectangle([0, -30, iw - 1, ih - 1], radius=22, fill=255)
    im.paste(crop, (x0, y0 + CHROME), mask)
    if ring and since > 0.7:
        rx, ry, rw, rh = RINGS[ring]; a = smooth((since - 0.7) / 0.4)
        X0 = x0 + (rx - l) * z; Y0 = y0 + CHROME + (ry - t) * z; X1 = X0 + rw * z; Y1 = Y0 + rh * z
        pad = 6 + 10 * (1 - a)
        X0, Y0, X1, Y1 = max(x0 + 6, X0 - pad), max(y0 + CHROME + 6, Y0 - pad), min(x1 - 6, X1 + pad), min(y1 - 6, Y1 + pad)
        ov = Image.new("RGBA", (W, H), (0, 0, 0, 0)); od = ImageDraw.Draw(ov)
        od.rounded_rectangle([X0, Y0, X1, Y1], radius=16, outline=PURPLE + (int(255 * a),), width=6)
        im.paste(ov, (0, 0), ov)

def chapter_bar(d, cur):
    f = font("Bold", 26); x = 60; y = 62
    d.text((x, y), "CHAPTERS", font=font("ExtraBold", 22), fill=GREY, anchor="lm"); x += 140
    for j, name in enumerate(CHAPTERS):
        tw = d.textlength(name, font=f); w = tw + 44
        if j == cur: d.rounded_rectangle([x, y - 24, x + w, y + 24], radius=24, fill=GREEN_D); col = (255, 255, 255)
        elif cur is not None and j < cur: d.rounded_rectangle([x, y - 24, x + w, y + 24], radius=24, fill=(214, 236, 222)); col = GREEN_D
        else: d.rounded_rectangle([x, y - 24, x + w, y + 24], radius=24, outline=(205, 198, 186), width=2); col = GREY
        d.text((x + w / 2, y), name, font=f, fill=col, anchor="mm"); x += w + 14

def wrap(d, txt, f, maxw):
    words, lines, cur = txt.split(), [], ""
    for w_ in words:
        t = (cur + " " + w_).strip()
        if d.textlength(t, font=f) <= maxw: cur = t
        else: lines.append(cur); cur = w_
    return lines + [cur]

RX, RW = 1120, 740
def right_text(d, k, el):
    key, ci, title, big, sub = STAGES[k][:5]
    d.text((RX, 168), f"CHAPTER {ci + 1} OF {len(CHAPTERS)}", font=font("ExtraBold", 26), fill=GREEN, anchor="lm")
    d.text((RX, 232), title, font=fit(d, title, "ExtraBold", 76, RW), fill=INK, anchor="lm")
    # euro amounts never count up from €0 (a "Vignette or not? €0.00" would say the opposite): they fade in whole
    a = smooth((el - 0.3) / 0.35)
    if a > 0:
        col = ORANGE if key == "total" else GREEN_D; col = tuple(int(CREAM[j] + (col[j] - CREAM[j]) * a) for j in range(3))
        d.text((RX, 350 + 20 * (1 - a)), big, font=font("ExtraBold", 130), fill=col, anchor="lm")
    if el > 0.8:
        for j, ln in enumerate(wrap(d, sub, font("SemiBold", 34), RW)):
            d.text((RX, 452 + j * 46), ln, font=font("SemiBold", 34), fill=GREY, anchor="lm")

def bill(d, upto, el, total_on):
    """The running bill: one line per chapter that cost something."""
    x0, y0, x1 = RX, 580, RX + RW
    items = [(STAGES[j][7], j) for j in range(len(STAGES)) if STAGES[j][7] and j <= upto]
    d.rounded_rectangle([x0, y0, x1, 1030], radius=26, fill=(255, 255, 255))
    d.text((x0 + 36, y0 + 46), "YOUR BILL", font=font("ExtraBold", 26), fill=GREY, anchor="lm")
    d.text((x1 - 36, y0 + 46), "estimate", font=font("SemiBold", 24), fill=GREY, anchor="rm")
    for n, ((label, val), j) in enumerate(items):
        a = 1 if j < upto else smooth((el - 1.0) / 0.4)
        if a <= 0: continue
        y = y0 + 110 + n * 62; col = tuple(int(255 - (255 - c) * a) for c in INK)
        d.text((x0 + 36, y), label, font=font("SemiBold", 34), fill=col, anchor="lm")
        d.text((x1 - 36, y), eur(val), font=font("Bold", 34), fill=col, anchor="rm")
    if total_on > 0:
        y = y0 + 110 + 4 * 62 + 10; a = smooth(total_on / 0.5)
        d.line([(x0 + 36, y - 34), (x1 - 36, y - 34)], fill=(220, 214, 204), width=2)
        d.text((x0 + 36, y + 6), "Total", font=font("ExtraBold", 40), fill=INK, anchor="lm")
        d.text((x1 - 36, y + 6), eur(TOTAL * a) if a < 1 else f"{eur(TOTAL)} ≈ €{TOTAL:.0f}", font=font("ExtraBold", 40), fill=ORANGE, anchor="rm")

GEO = None
def route_map(el, full=False):
    global GEO
    if GEO is None: GEO = mk.Geo("B")
    km = GEO.km[-1] * (1 if full else smooth((el - 0.6) / 4.0))
    LAB = {"Germany": (10.6, 48.05), "Austria": (13.2, 47.55), "Italy": (10.9, 46.45)}
    def layer(d, P, ss):
        mk.polyline(d, [P(p) for p in GEO.upto(km)], mk.GREEN, 7, ss)
        for name, (lo, la) in LAB.items():
            x, y = P((lo, mk.merc(la)))
            d.text((x, y), name, font=font("ExtraBold", 26 * ss), fill=(150, 145, 135), anchor="mm")
        for nm, side in (("Munich", "r"), ("Innsbruck", "l"), ("Cortina d'Ampezzo", "r")):
            lo, la = STOPS[nm]; x, y = P((lo, mk.merc(la)))
            if nm != "Munich" and km < (0.45 if nm == "Innsbruck" else 0.99) * GEO.km[-1]: continue
            mk.dot(d, x, y, 9 * ss, INK, ring=(255, 255, 255), rw=4 * ss)
            f = font("Bold", 26 * ss); tw = d.textlength(nm, font=f); tx = x + 20 * ss if side == "r" else x - 20 * ss - tw
            d.rounded_rectangle([tx - 8 * ss, y - 20 * ss, tx + tw + 8 * ss, y + 20 * ss], radius=10 * ss, fill=(255, 255, 255))
            d.text((tx, y), nm, font=f, fill=INK, anchor="lm")
        if km < GEO.km[-1] - 0.5:
            x, y = P(GEO.at(km)); mk.dot(d, x, y, 13 * ss, mk.ORANGE, ring=(255, 255, 255), rw=6 * ss)
    lit = {"DE"} | ({"AT"} if km > KM_IN["DE"] else set()) | ({"IT"} if km > KM_IN["DE"] + KM_IN["AT"] else set())
    return mk.render_map(GEO, RW, 450, (11.75, 47.32, 150.0), lit=lit, layers=[layer])

def paste_round(im, tile, x, y, r=26):
    m = Image.new("L", tile.size, 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, tile.size[0] - 1, tile.size[1] - 1], radius=r, fill=255)
    im.paste(tile, (x, y), m)

def frame(args):
    i, plan = args; t = i / FPS
    seg = next(p for p in plan if p[0] <= t < p[1]) if t < plan[-1][1] else plan[-1]
    kind, k = seg[2], seg[3]; el = t - seg[0]
    im = Image.new("RGB", (W, H), CREAM)
    cam, ring, since = cam_at(kind, k, el)
    draw_page(im, cam, ring, since)
    d = ImageDraw.Draw(im)
    if kind == "hook":
        chapter_bar(d, None)
        d.text((RX, 180), "MUNICH → DOLOMITES BY CAR", font=fit(d, "MUNICH → DOLOMITES BY CAR", "ExtraBold", 34, RW), fill=GREEN, anchor="lm")
        for j, part in enumerate(["Vignette, tolls", "and real costs"]):
            d.text((RX, 262 + j * 92), part, font=fit(d, "and real costs", "ExtraBold", 84, RW), fill=INK if j == 0 else ORANGE, anchor="lm")
        d.text((RX, 470), "from a real RoamGem trip plan", font=font("SemiBold", 34), fill=GREY, anchor="lm")
        paste_round(im, route_map(el), RX, 580)
    elif kind == "stage":
        chapter_bar(d, STAGES[k][1]); right_text(d, k, el)
        if STAGES[k][0] == "route": paste_round(im, route_map(el, full=True), RX, 580)
        else: bill(d, k, el, el - 1.2 if STAGES[k][0] == "total" else 0)
    else:
        chapter_bar(d, len(CHAPTERS))
        d.text((RX, 190), "Plan your own route", font=font("ExtraBold", 66), fill=INK, anchor="lm")
        d.text((RX, 270), "free, with real costs per day", font=font("SemiBold", 38), fill=GREY, anchor="lm")
        d.rounded_rectangle([RX, 340, RX + 520, 440], radius=50, fill=GREEN_D)
        d.text((RX + 260, 390), "roamgem.com", font=font("ExtraBold", 50), fill=YELLOW, anchor="mm")
        bill(d, len(STAGES), 9, 9)
    im.save(f"{D}/f/{i:05d}.jpg", quality=92)

def dur(p): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p]))

def music(path, tag="calm"):
    if os.path.exists(path): return
    req = urllib.request.Request("https://ai-workflow-production-4c95.up.railway.app/api/stock/music",
                                 data=json.dumps({"tag": tag, "count": 3}).encode(), headers={"Content-Type": "application/json"})
    m = json.load(urllib.request.urlopen(req, timeout=60))[0]
    urllib.request.urlretrieve(m["url"], path); print("music", m["id"], m["license"])

if __name__ == "__main__":
    os.makedirs(f"{D}/f", exist_ok=True)
    lines = [("hook", HOOK)] + [(f"s{i}", st[5]) for i, st in enumerate(STAGES)]
    t = 0.0; plan = []; voice = []
    for key, text in lines:
        p = f"{D}/{key}.mp3"
        if not os.path.exists(p): say(text, VOICE[0], p, speed=VOICE[1])
        L = dur(p); start = t; lead = 0.15 if key == "hook" else 0.5
        voice.append((p, t + lead)); t += L + lead + (0.6 if key != "s5" else 0.2)
        plan.append((start, t, "hook" if key == "hook" else "stage", 0 if key == "hook" else int(key[1:])))
    plan.append((t, t + 3.0, "outro", 0)); total = t + 3.0
    if "--plan" in sys.argv: print([(round(a, 2), round(b, 2), c, k) for a, b, c, k in plan], round(total, 1)); sys.exit()
    if "--frames" in sys.argv:
        for x in map(float, sys.argv[sys.argv.index("--frames") + 1].split(",")): frame((int(x * FPS), plan))
        sys.exit()
    for f in os.listdir(f"{D}/f"): os.remove(f"{D}/f/{f}")
    with Pool(4) as pool_: list(pool_.imap_unordered(frame, [(i, plan) for i in range(int(total * FPS))], chunksize=6))
    fxs = [("wind", s_ + 0.1, 0.18, 0.9) for (s_, e, kind, k) in plan if kind == "stage"]
    music(f"{D}/music.mp3")
    render(D, voice, fxs, f"{D}/music.mp3", total, OUT, FPS)
    print("total", round(total, 1), "trip", TRIP_URL)
