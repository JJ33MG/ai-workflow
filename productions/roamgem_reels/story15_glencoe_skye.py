"""RoamGem STORY reel 15 (25 Dec, RoamGem 53): "The road to the Isle of Skye cost us €40 of petrol. Tolls: zero."
-- Glasgow -> Glencoe -> Portree (Isle of Skye) by car, told as one traveller's story (storykit.py says why). Made for
the library (autopost after the checks); never posted from here.

WHY THIS ANGLE (LEARNINGS 24-25 Dec): the two cost stories take 84% of the ad spend (story4 "pay the vignette or not",
story11 "a sticker cost us more than our petrol"), so this one opens on two costs from the trip page too, turned
around: after the Swiss sticker, a whole road with nothing on the bill but petrol. The page's day bills have two
lines only (Petrol, Hotel tonight; API tolls 0, no vignette, costs.cheaper null) and day 2's plan itself says "Cross
the toll-free Skye Bridge". The payoff is what the €40 buys: Glen Coe and the Old Man of Storr.

ROUTE (25 Dec, five trips planned live on roamgem.com as a visitor, x-rg-internal: 1; by footage first):
- Edinburgh -> Glencoe (cmy2gbsi700kp11ah9k7663pa) and Edinburgh -> Glenfinnan (cmy2gbsnl00m711ahx2gvbii5): day 1
  Edinburgh -> Pitlochry carries "This day takes a ferry" (costs.legs[0].ferries 1) although no ferry lies on that road
  (RoamGem issue). Not used.
- Glasgow -> Portree, 4 days (cmy2gbsvh00nh11ahko9lwz64): days 3 and 4 are the same plan (Old Man of Storr Hike, Kilt
  Rock, dinner in Portree twice: repeated plan items, RoamGem issue). Not used.
- Glasgow -> Glenfinnan, kmPerDay 120 (cmy2gcq4c010p11ahx5c6x807): night 1 in "Ardvorlich" on Loch Earn, off the A82
  the plan text follows; only a timelapse of the Glenfinnan hills on Pexels. Not used.
- Glasgow -> Portree, 3 days (cmy2gcoln00zq11ahwgfncsc0): stops Glasgow, Glencoe, Portree. USED: Pexels has
  unmistakable video of Glen Coe (the A82 in the glen) and of the Old Man of Storr (day 3 of the plan).

HOOKS (5; none used before; the pick is the first thing heard and read, over the Old Man of Storr from frame 0):
  1. "The road to the Isle of Skye cost us €40 of petrol. Tolls: zero."   <- PICK: two costs in one breath, both on
     the page (€16 + €24 petrol; no toll line), a famous destination in the first five words, and the reverse of the
     Swiss sticker story that clicks best.
  2. "Glasgow to the Isle of Skye: €40 of petrol, €0 in tolls."
  3. "347 km through the Highlands, and the only bill was petrol."
  4. "In Scotland, even the bridge to Skye was free."
  5. "The whole road to Skye cost us less than half a night's bed."
STORY: problem/surprise (a 347 km road, €40 of petrol, no toll) -> turn (RoamGem's day bill had two lines; day 2's plan
crosses the toll-free Skye Bridge) -> payoff (a night in Glencoe under the mountains, day 3 at the Old Man of Storr)
-> soft close ("we'd drive it again", the narrator's verdict).

FACTS (all from RoamGem; trip planned on roamgem.com on 25 Dec 2026 as any visitor, no account, page + API read 25 Dec):
- Trip https://roamgem.com/trips/cmy2gcoln00zq11ahwgfncsc0 (GET https://roamgem.com/api/trips/cmy2gcoln00zq11ahwgfncsc0;
  POST /api/trips/generate {Glasgow, United Kingdom -> Portree, Isle of Skye, United Kingdom, 15-18 Jun 2027, budget
  1500, own car, hotel, 2 travellers}): "Glasgow to Portree", car, 3 days, Drive 347 km, Whole trip €260, 14 checked
  gems; stops Glasgow, Glencoe, Portree. The page shows euros.
- Day 1 (Glasgow -> Glencoe, 140 km, 2.1 h; "Tonight: Glencoe"): "Costs today": Petrol €16, Hotel tonight €110, Day
  total €126 (API costs.legs[0]: fuel 16.29, tolls 0, vignettes []). Two lines and a total: no toll line.
- Day 2 (Glencoe -> Portree, 207 km, 3.2 h): Petrol €24, Hotel tonight €110, Day total €134 (fuel 24.08, tolls 0).
  Petrol of both driving days: €40 on the page (€16 + €24; API 40.37). Day 3 has no drive leg.
- Day 1 plan: 08:00 "Depart Glasgow and drive north via A82 along Loch Lomond"; 17:00 "Arrive and settle in Glencoe
  village".
- Day 2 plan: 13:00 "Cross Skye Bridge and explore Sligachan with views of the Cuillin Mountains / Cross the toll-free
  Skye Bridge, stop at Sligachan Bridge for a walk and dramatic Cuillin mountain views." (ringed).
- Day 3 plan: 09:00 "Old Man of Storr Hike / Hike the iconic trail to the dramatic basalt pinnacles with sweeping views
  over the Sound of Raasay."
- "Not one toll" = the page's bills (no toll line on either driving day, API tolls 0) and the plan's own "toll-free
  Skye Bridge"; no toll claim beyond this trip is made.
- Not used: day 2's 08:00 text "drive north via A82 past Loch Ness with a stop at Eilean Donan Castle" (the road from
  Glencoe to Skye does not pass Loch Ness, as far as we know: plan text to check in RoamGem; Eilean Donan had its own
  reel, RoamGem 26); day 1's note "Total drive roughly 170 km" (the page says 140 km for that day); the page's "About
  120 km a day"; the gems Ben Nevis, Storr Lookout Point and Trotternish Ridge.
- The story itself ("we", "we'd drive it again") is the narrator's; no review, quote or person is invented as real.
FOOTAGE (Pexels License: free, commercial use, no attribution required; checked frame by frame that each shows the place):
- storr1: Pexels 19325698, storr2: Pexels 19325692, storr3: Pexels 19325699, all "Isle of Skye - île de Sky en Écosse -
  Old Man of Storr" (one uploader, one flight): the Old Man of Storr pinnacle and the Storr cliffs from the air, Loch
  Leathan and the Sound of Raasay behind. Unmistakable.
- glen: Pexels 19558614 "Glen Coe" (Ben Blight): the A82 winding through the Pass of Glencoe between the Three Sisters
  and the Aonach Eagach side, low sun through the cloud. Cars on the road are tiny.
- drive: Pexels 35585195 (khezez): anonymous car interior, no road or place (same clip as stories 9-11).
- No Pexels video of Portree harbour, the Skye Bridge or Sligachan was found by web search (pexels.com itself could not
  be searched from this machine on 25 Dec), so they are named or shown on the trip page only, never as footage.
- Ambience: filtered noise made in storykit. Music: Mixkit 184 (Mixkit Stock Music Free License; the bed of the
  best-converting ad, story 4).

  /tmp/claude-0/tts/bin/python productions/roamgem_reels/story15_glencoe_skye.py [a|b]
Screens first: node productions/roamgem_reels/story_capture.cjs /tmp/claude-0/rg_story15/cap productions/roamgem_reels/specs/story15_cap.json
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from storykit import Story  # noqa: E402

PX = "https://videos.pexels.com/video-files/{}/{}.mp4"
SPEC = {
    "slug": "story15_glencoe_skye",
    "work": "/tmp/claude-0/rg_story15",
    "trip": "https://roamgem.com/trips/cmy2gcoln00zq11ahwgfncsc0",
    "hooks": [
        "The road to the Isle of Skye cost us €40 of petrol. Tolls: zero.",
        "Glasgow to the Isle of Skye: €40 of petrol, €0 in tolls.",
        "347 km through the Highlands, and the only bill was petrol.",
        "In Scotland, even the bridge to Skye was free.",
        "The whole road to Skye cost us less than half a night's bed.",
    ],
    "hook_pick": 0,
    "clips": {
        "storr1": {"file_url": PX.format(19325698, "19325698-uhd_2560_1440_30fps")},
        "storr2": {"file_url": PX.format(19325692, "19325692-uhd_2560_1440_30fps")},
        "storr3": {"file_url": PX.format(19325699, "19325699-uhd_2560_1440_30fps")},
        "glen": {"file_url": PX.format(19558614, "19558614-uhd_2560_1440_30fps")},
        "drive": {"file_url": PX.format(35585195, "15079198_1080_1920_30fps"), "vertical": True},
    },
    "music": {"file": "184.mp3", "url": "https://assets.mixkit.co/music/184/184.mp3", "start": 0.0},
    # Kokoro's English reading -> the Scottish stress (Glen-COE)
    "phonemes": {"ɡlˈɛŋkoʊ": "ɡlɛnkˈoʊ"},
    "end_line": "Plan yours free",
    "b_max_lines": 2,  # B captions: at most two lines (Jarne's approved story style)
    "beats": [
        {"key": "h1", "say": "The road to the Isle of Skye | cost us forty euros of petrol.", "lead": 0.1, "pause": 0.25, "cut": True, "amb": "wind", "breath": 0.2,
         "hook": [["The road to Skye cost us €40 of petrol.", "white", "serif"]], "hook_secs": 99,
         "shot": {"kind": "clip", "clip": "storr1", "start": 0.0, "x": 0.82, "push": 0.03, "tag": "ISLE OF SKYE · SCOTLAND"}},
        {"key": "h2", "say": "And not one toll.", "lead": 0.05, "pause": 0.7, "cut": True, "amb": "wind",
         "hook": [["The road to Skye cost us €40 of petrol.", "white", "serif"], ["Tolls: €0.", "gold", "italic"]],
         "shot": {"kind": "clip", "clip": "storr2", "start": 2.2, "x": 0.9, "push": 0.03, "tag": "ISLE OF SKYE · SCOTLAND"}},
        {"key": "s1", "say": "Glasgow to Skye, | three hundred and forty-seven kilometres, | with a night in Glencoe.", "pause": 0.4, "amb": "road",
         "cap_b": "347 km to Skye, with a night in Glencoe.",
         "shot": {"kind": "clip", "clip": "drive", "start": 1.2, "push": 0.04}},
        {"key": "s2", "say": "On RoamGem, | day one's bill had just two lines. | Petrol, sixteen euros, | and our bed.", "pause": 0.3, "amb": "road",
         "cap_b": "Day 1's bill, two lines: petrol €16, our bed.",
         "shot": {"kind": "app", "page": "cap/day1_full.png", "boxes": "cap/day1_boxes.json", "bg_clip": "glen", "bg_at": 3.0,
                  "from": "petrol+-30", "to": "petrol+40", "move": 0.5, "caption": "Day 1 of our trip: the costs",
                  "rings": [["petrol", 0.45, {"w": 294, "pad": 6}], ["hotel", 0.78, {"w": 294, "pad": 6}]]}},
        {"key": "s3", "say": "That night, Glencoe, | the road winding under the mountains.", "pause": 0.5, "amb": "wind", "cut": True,
         "cap_b": "That night: Glencoe, under the mountains.",
         "shot": {"kind": "clip", "clip": "glen", "start": 8.0, "x": 0.38, "push": 0.04, "tag": "GLEN COE · SCOTLAND"}},
        {"key": "s4", "say": "Day two, | the plan crossed the Skye Bridge. | Toll-free, it said.", "pause": 0.3, "amb": "road", "cut": True,
         "cap_b": "Day 2, the plan: the toll-free Skye Bridge.",
         "shot": {"kind": "app", "page": "cap/day2_full.png", "boxes": "cap/day2_boxes.json", "bg_clip": "storr3", "bg_at": 3.0,
                  "from": "bridge+130", "to": "bridge+204", "move": 0.5, "caption": "Day 2, the plan: over to Skye",
                  "rings": [["bridge", 0.35, {"x": 22, "w": 316, "y": 4380, "h": 232}]]}},
        {"key": "s5", "say": "And on day three, | the Old Man of Storr.", "pause": 0.6, "amb": "wind",
         "cap_b": "Day three: the Old Man of Storr.",
         "shot": {"kind": "clip", "clip": "storr3", "start": 2.5, "x": 0.97, "push": 0.04, "tag": "OLD MAN OF STORR · ISLE OF SKYE"}},
        {"key": "s6", "say": "Forty euros of petrol, | for all of this. | We'd drive it again.", "pause": 0.7, "amb": "wind", "cut": True,
         "cap_b": "€16 + €24 of petrol, for all of this.",
         "shot": {"kind": "clip", "clip": "glen", "start": 0.3, "x": 0.38, "push": 0.04}},
        {"key": "e", "say": "Plan yours free, at RoamGem dot com.", "pause": 1.2, "amb": "wind", "end": True,
         "shot": {"kind": "clip", "clip": "storr1", "start": 0.3, "x": 0.82, "push": 0.04}},
    ],
}

if __name__ == "__main__":
    what = tuple(a for a in sys.argv[1:] if a in ("a", "b")) or ("a", "b")
    Story(SPEC).run(what)
