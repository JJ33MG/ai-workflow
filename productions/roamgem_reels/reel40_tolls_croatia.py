"""RoamGem reel 40 = "RoamGem 38" (21 Dec): the FIRST v3 reel (pilot). "Do you pay tolls in Croatia?"
Why v3 (LEARNINGS.md "## RoamGem", 21 Dec analysis): every earlier reel opened on the same still red card, answered its
question by second 4 and then showed an unrelated trip, a feature card, a polaroid and a 2-3 s green end card. People
watched 8-25 s whatever the length (median 30%; What If 57%, lately 74-113% because it loops and keeps escalating). v3:
- frame 0 moves (a van on Croatia's coast road) with the question huge over it; the first word at 0.05 s;
- the answer in one line, then ONE growing number: the real trip's bill, counting up while the red route draws itself
  over footage (fuel + tolls per day, + a hotel night), so there is always something still to come;
- one real place (the day-2 gem) without a polaroid frame, the bill staying on screen;
- the hook (5 candidates below, the strongest picked) is a concrete number and a choice, the title is the same line;
- it ends on a choice (toll-free: cheaper but longer, from the trip's own data) and a 1.6 s end card, no dead air.

Facts, only from RoamGem's own data (read 21 Dec 2026):
- https://roamgem.com/api/road-costs/country/croatia: "vignette": null, "tollPerKm": 0.06, tollFactor campervan/caravan
  1.5; per100 car: fuel 9.75 + tolls 6 = 15.75 (campervan tolls 9); updated 2026-11-22. Text: "Motorway tolls: about
  €6.00 per 100 km by car". No vignette in Croatia in the tables.
- Real RoamGem trip planned 21 Dec with POST roamgem.com/api/trips/generate (body:
  Zagreb, Croatia to Split, Croatia, 3 days 8-10 Jun 2027, own car, hotels, 2 travellers, 200 km a day, 3 gems a day),
  trip cmxxgbyzl0004jjh8e0vmgscx. Stops Zagreb (45.815, 15.9819), Plitvice Lakes (44.8654, 15.582), Split (43.5081,
  16.4402); totalDistance 394 km. costs.legs: day 1 Zagreb-Plitvice fuel €12.87 + tolls €7.92 = €20.79; day 2
  Plitvice-Split fuel €25.55 + tolls €15.72 = €41.27; costs.overnight €110 (2 nights: Plitvice, Split) -> whole trip
  €282.06 (fuel €38.42, tolls €23.64, nights €220; the trip's totalCost 282). costs.cheaper: tollFree true, saves 27,
  extraHours 0.9 ("about an hour longer").
- Gem (day 2) as the app shows it: Tulove Grede, Jasenice, viewpoint, ★ 4.9, 1,040 Google reviews (placeId
  ChIJS16k2ee-YUcRMi-GBtF16og). The trip's own photo (Wikimedia Commons) was "Photo not available", so the photo is
  Google Maps via RoamGem /api/photos?query=Tulove Grede Jasenice (photo 1, maxwidth 1600), credited "Photo: Google Maps".
  Not shown: Church of the Most Holy Trinity, Krašić (day 1, 4.9 / 647) and Starry village Mosor (day 3, 4.8 / 877).
Footage: Pixabay (Pixabay Content License): 171009 coastal road, Croatia, a van driving (tags coastal road, Adriatic Sea,
Croatia; no place label), 172592 Croatia coastline with a winding road (tags Croatia), 178862 Split from the air (tags
Split, Croatia; label "Split")."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
from reelkit import (BEBAS, INTER, RED, GREEN, WHITE, END_LIVE, W, bill_panel, count_to, ease, encode_narrated, font,
                     hook_text, label, money, narrate_lines, pop_tag, project_box, render_frames, route_on, shadow_text,
                     speak_fixed, write_srt, SPEED_V3)

C = "/tmp/claude-0/reel/clips40"
G = "/tmp/claude-0/reel/gems40"
WORK = "/tmp/claude-0/reel/work_reel40"

# Hook first (Jarne, 21 Dec, CLAUDE.md): 5 candidate hooks, the strongest one opens the reel and is the title.
# 1. "Do you pay tolls in Croatia?" (the old v2 question: searchable, but it is answered in 2 s and then nothing is open)
# 2. "Croatia charges €6 every 100 km. Here's the real bill." (a fact, but no question left once the bill is "real")
# 3. "Zagreb to Split costs €282. The tolls are the smallest part." (gives the payoff away in second 1)
# 4. "Skip Croatia's tolls and save €27. What's the catch?" (good, but "catch" promises more drama than an hour)
# 5. "Pay Croatia's tolls, or save €27?"  <- PICKED: a concrete number from the trip, a choice everyone has an
#    opinion on, and the reel only answers it in its last line (the €27 toll-free option, about an hour longer), which
#    sends the viewer back to the first frame (loop).
HOOK = "Pay Croatia's tolls, or save €27?"
LINES = [
    ("h", "Pay Croatia's tolls, or save twenty-seven euros?"),
    ("a", "Motorways: about six euros per hundred kilometres."),
    ("d1", "Zagreb to Plitvice: twenty-one euros."),
    ("n1", "Plus a hotel night."),
    ("d2", "On to Split: forty-one euros."),
    ("n2", "One more night."),
    ("g", "Day two's gem: Tulove Grede, four point nine."),
    ("r", "Two hundred and eighty-two euros, nights included."),
    ("x", "Without tolls: twenty-seven euros less, but about an hour longer. Which would you take?"),
    ("e", "RoamGem. Plan yours free."),
]
FIXES = {"plˈɪtvɪs": "plˈɪtviːtsɛ", "tʃəlˈʌv ɡɹˈiːd": "tˈuːlɔvɛ ɡɹˈɛdɛ"}

PLACES = [("Zagreb", 45.815, 15.9819, "right"), ("Plitvice", 44.8654, 15.582, "left"), ("Split", 43.5081, 16.4402, "right")]
BOX = (300, 640, 800, 1440)
_p = project_box(PLACES, BOX)
_s1 = ((_p[1][0] - _p[0][0]) ** 2 + (_p[1][1] - _p[0][1]) ** 2) ** 0.5
_s2 = ((_p[2][0] - _p[1][0]) ** 2 + (_p[2][1] - _p[1][1]) ** 2) ** 0.5
AT_PLITVICE = _s1 / (_s1 + _s2)  # share of the drawn line at the Plitvice stop

DAY1, NIGHT, DAY2 = 20.79, 110.0, 41.27
TOTAL = DAY1 + NIGHT + DAY2 + NIGHT  # 282.06
EST = "Estimates · 22 Nov 2026"
GAP = 0.12  # silence between lines (v3: no pads of half a second)


def shots(d):
    """Shot list from the narration lengths. Returns (plan, starts): starts = when each line begins (s from 0)."""
    starts, t = {}, 0.05
    for k, _ in LINES:
        starts[k] = t; t += d[k] + GAP
    end_total = t + 0.25

    def hook(im, tt):
        return hook_text(im, ["PAY CROATIA'S", "TOLLS, OR", "SAVE €27?"], tt, 700)

    def answer(im, tt):
        im = shadow_text(im, (W // 2, 760), "€6", font(BEBAS, 520))
        im = shadow_text(im, (W // 2, 1060), "PER 100 KM BY CAR", font(BEBAS, 120))
        im = shadow_text(im, (W // 2, 1180), "Croatia · motorway tolls · no vignette", font(INTER.format("SemiBold"), 44))
        return shadow_text(im, (W // 2, 1780), EST + " · RoamGem's cost table", font(INTER.format("Medium"), 30))

    t_bill = starts["d1"]  # the bill shot runs from line d1 to the end of line n2

    def bill(im, tt):
        T = t_bill + tt
        # the route: nothing during m, to Plitvice during d1, on to Split during d2
        if T < starts["d2"]: frac = AT_PLITVICE * ease((T - starts["d1"]) / max(0.8, d["d1"] * 0.7))
        else: frac = AT_PLITVICE + (1 - AT_PLITVICE) * ease((T - starts["d2"]) / max(0.8, d["d2"] * 0.7))
        im = route_on(im, PLACES, BOX, frac)
        hit1 = starts["d1"] + d["d1"] * 0.62  # "twenty-one euros"
        hit2 = starts["d2"] + d["d2"] * 0.55  # "forty-one euros"
        v = count_to(T, hit1, 0, DAY1)
        v = count_to(T, starts["n1"], v, DAY1 + NIGHT)
        v = count_to(T, hit2, v, DAY1 + NIGHT + DAY2)
        v = count_to(T, starts["n2"], v, TOTAL)
        pulse = max([1 - min(1, abs(T - x) / 0.25) for x in (hit1 + 0.6, starts["n1"] + 0.6, hit2 + 0.6, starts["n2"] + 0.6)])
        im = bill_panel(im, "ZAGREB TO SPLIT · THE WHOLE TRIP", money(v), pulse=pulse)
        im = pop_tag(im, f"+ {money(DAY1)} fuel + tolls", T, hit1, 1580, hold=starts["n1"] - hit1 - 0.05)
        im = pop_tag(im, "+ €110 hotel night", T, starts["n1"], 1580, fill=GREEN, hold=starts["d2"] - starts["n1"] - 0.05)
        im = pop_tag(im, f"+ {money(DAY2)} fuel + tolls", T, hit2, 1580, hold=starts["n2"] - hit2 - 0.05)
        im = pop_tag(im, "+ €110 hotel night", T, starts["n2"], 1580, fill=GREEN)
        return shadow_text(im, (W // 2, 1780), EST + " · hotel €110 a night (app average)", font(INTER.format("Medium"), 30))

    def gem(im, tt):
        im = bill_panel(im, "ZAGREB TO SPLIT · THE WHOLE TRIP", money(TOTAL))
        im = shadow_text(im, (W // 2, 1330), "GEM · DAY 2", font(BEBAS, 110))
        im = shadow_text(im, (W // 2, 1450), "Tulove Grede", font(INTER.format("ExtraBold"), 96))
        im = shadow_text(im, (W // 2, 1560), "★ 4.9 · 1,040 Google reviews", font(INTER.format("Bold"), 56), fill=(255, 214, 120))
        return shadow_text(im, (W // 2, 1780), "Photo: Google Maps · a real place on this RoamGem trip", font(INTER.format("Medium"), 30))

    t_end = starts["r"]

    def total(im, tt):
        T = t_end + tt
        im = label(im, "Split")
        im = bill_panel(im, "3 DAYS · NIGHTS INCLUDED", money(TOTAL), y=700,
                        pulse=1 - min(1, tt / 0.3))
        im = shadow_text(im, (W // 2, 980), "Fuel €38.42 · tolls €23.64 · 2 nights €220", font(INTER.format("Bold"), 46))
        if T >= starts["x"]:
            im = pop_tag(im, "NO TOLLS: −€27 · ~1 H LONGER", T, starts["x"], 1250, fill=GREEN, size=54)
        if T >= starts["x"] + d["x"] * 0.62:
            im = pop_tag(im, "WHICH WOULD YOU TAKE?", T, starts["x"] + d["x"] * 0.62, 1420, size=72)
        return shadow_text(im, (W // 2, 1780), EST + " · hotel €110 a night (app average)", font(INTER.format("Medium"), 30))

    s_hook = starts["a"]
    s_ans = starts["d1"] - starts["a"]
    s_bill = starts["g"] - starts["d1"]
    s_gem = starts["r"] - starts["g"]
    s_tot = starts["e"] - starts["r"]
    s_end = end_total - starts["e"]
    photo = Image.open(f"{G}/tg1.jpg").convert("RGB")
    plan = [
        (s_hook, "layer", {"clips": [(f"{C}/171009.mp4", 9.4, s_hook)], "draw": hook}),
        (s_ans, "layer", {"clips": [(f"{C}/172592.mp4", 2.0, s_ans)], "dim": 0.3, "draw": answer}),
        (s_bill, "layer", {"clips": [(f"{C}/171009.mp4", 0.5, s_bill / 2), (f"{C}/172592.mp4", 6.0, s_bill / 2)], "dim": 0.35, "draw": bill}),
        (s_gem, "layer", {"photo": photo, "secs": s_gem, "zoom": 0.14, "dim": 0.12, "draw": gem}),
        (s_tot, "layer", {"clips": [(f"{C}/178862.mp4", 4.0, s_tot)], "dim": 0.25, "draw": total}),
        (s_end, "end", {"tagline": END_LIVE}),
    ]
    return plan, starts


if __name__ == "__main__":
    speak_fixed(LINES, FIXES, WORK, SPEED_V3)
    dur = narrate_lines(LINES, WORK, SPEED_V3)
    plan, starts = shots(dur)
    frames, total = render_frames(plan, WORK)
    voice = [(f"{WORK}/{k}.mp3", starts[k]) for k, _ in LINES]
    dst = "/home/user/roamgem-social/roamgem_reel40_tolls_croatia.mp4"
    encode_narrated(frames, total, voice, dst)  # productions/master.py: -14 LUFS, <= -1.5 dBTP
    write_srt(LINES, [starts[k] for k, _ in LINES], dur, dst[:-4] + ".srt")
    print(f"{total:.1f} s -> {dst}")
