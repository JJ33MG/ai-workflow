"""RoamGem STORY reel 12 (24 Dec, RoamGem 50): "Lyon to Gordes: €18 in tolls, or 90 minutes longer?"
-- Lyon -> Gordes (Provence) by car in 3 days, told as one traveller's story (storykit.py says why). Made for the
library (autopost after the checks); never posted from here.

WHY THIS ANGLE (LEARNINGS 24 Dec): the only story ad that converted (story4, "pay the vignette or not") opens on a
concrete money/time trade-off from the trip page. Here the page itself offers one: the yellow toll chip "Skip the toll
roads and save about €18 / About 1 h 30 min longer, 1 km more." (costs.cheaper: tollFree, saves 18, extraHours 1.5), and
the bill shows the A7 autoroute's tolls (day 1 €10, day 2 €8). Same shape as story4: the page "showed us" the toll-free
way and the narrator "took it" (switching the trip to it is Plus/Trip pass; the video never says the app switched it).

ROUTE (24 Dec, two trips planned live on roamgem.com as a visitor, x-rg-internal: 1, 15-18 Jun 2027, car, hotel, 2):
- Lyon -> Gordes (cmy1kdhe10092hjndghlzryqx): 259 km, 3 days, nights Montélimar, Gordes, Gordes; day 1 plan 08:00 "Depart
  Lyon heading south on A7 motorway"; day 3 09:00 Village des Bories, 14:00 "Visit Abbaye de Sénanque and lavender
  fields". USED.
- Lyon -> Roussillon (cmy1kdhe40094hjndlo2wavpl): same chip shape (save about €19, 1.5 h longer), but day 2's plan sends
  you "through Luberon with stops at Gordes and Les Baux-de-Provence" (Les Baux is ~50 km off that road, a plan-text
  problem) and day 3 repeats the Sentier des Ocres of day 2's evening. Not used.

HOOKS (5; none used before; the pick is the first thing heard and read, over the Sénanque abbey from frame 0):
  1. "Lyon to Gordes: €18 in tolls, or 90 minutes longer?"   <- PICK: the exact choice from the trip page as an open
     question, two concrete numbers, a road every Provence driver knows; the answer (we took the 90 minutes) comes
     only at the end.
  2. "France's autoroute to Provence cost €18. We drove the free road."
  3. "We skipped the tolls to Gordes, and kept €18."
  4. "Our app found the road to Provence without a single toll."
  5. "Ninety minutes slower, €18 cheaper: our road to Provence."
STORY: problem (the fast way is the A7, tolls €10 + €8 on the bill) -> turn (the trip page: skip the toll roads, save
about €18, about 1 h 30 longer) -> we took it, 2 easy days with a night in Montélimar -> payoff (day 3 of the plan:
Abbaye de Sénanque) -> answer + soft close.

FACTS (all from RoamGem; page + API read 24 Dec):
- Trip https://roamgem.com/trips/cmy1kdhe10092hjndghlzryqx (GET https://roamgem.com/api/trips/cmy1kdhe10092hjndghlzryqx;
  POST /api/trips/generate {Lyon, France -> Gordes, France, 15-18 Jun 2027, budget 1500, vehicle car, own_car, hotel,
  2 travellers}): "Lyon to Gordes", car, 3 days, 259 km, whole trip €268, 13 checked gems.
- Toll chip (any visitor): "Skip the toll roads and save about €18 / About 1 h 30 min longer, 1 km more." (API
  costs.cheaper {tollFree: true, saves 18, extraHours 1.5, extraKm 1}; planner.alt legs 162 km 2.8 h + 98 km 1.9 h
  against 149 km 1.8 h + 110 km 1.4 h).
- Day 1 "Lyon to Montélimar", 149 km, 1 h 48; costs: Petrol €17, Tolls €10 (ringed), Hotel tonight €110, Day total €138
  (API tolls 10.43). Day 2 "Montélimar to Gordes", 110 km, 1 h 24; Tolls €8 (7.70). Overnights Montélimar, Gordes.
- Day 1 plan 08:00 "Depart Lyon heading south on A7 motorway / Start the drive south along the Rhône Valley on the
  autoroute toward Montélimar." -> "the A7 autoroute, straight down the Rhône".
- Day 3 plan 14:00 "Visit Abbaye de Sénanque and lavender fields / ... 12th-century Cistercian abbey ...". The plan says
  "in full bloom"; the footage shows green lavender rows (not in bloom), so the video only says "among the lavender"
  and says the trip is in June (15-18 June).
- The story itself ("we", "we took it", "we'd drive them again") is the narrator's; no review, quote or person is
  invented as real.
FOOTAGE (Pexels License: free, commercial use, no attribution required; checked frame by frame):
- sen: Pexels 39200555 "Serene Abbey in Lavender Fields in Provence" (Martin Alargent), vertical: the Sénanque abbey
  church (bell tower, stone apse, lauze roofs) behind lavender rows, then the rows and the wooded valley. Unmistakable.
- motorway: Pexels 27374367 (Furkan Elveren, as story 4): anonymous car interior on a motorway, zoomed so the badge
  stays out; no road named over it as shown.
- lane: Pexels 30886176 "Scenic Countryside at Sunset in Rural Provence" (Chloé Gé): a tree-lined country lane (0-4 s)
  and a sunset aerial over Provence countryside (14-22 s); no place named over it.
- drive: Pexels 5520046 "Hands Of A Man On The Steering Wheel" (Pavel Danilyuk, as story 4): anonymous car interior.
- No Pexels video of Gordes village itself or of Roussillon was found (searched "gordes", "gordes france", "luberon",
  "roussillon ochre"; the "gordes" results are Haut-de-Cagnes (Mikhail Nilov 8435576-609), Minerve (38868572) and
  others), so the village is never shown, only named. Ambience: filtered noise made in storykit. Music: Mixkit 184
  (Mixkit Stock Music Free License; the bed of the best-converting ad, story 4).

  /tmp/claude-0/tts/bin/python productions/roamgem_reels/story12_provence_gordes.py [a|b]
Screens first: node productions/roamgem_reels/story_capture.cjs /tmp/claude-0/story/s12/cap productions/roamgem_reels/specs/story12_cap.json
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from storykit import Story  # noqa: E402

PX = "https://videos.pexels.com/video-files/{}/{}.mp4"
SPEC = {
    "slug": "story12_provence_gordes",
    "work": "/tmp/claude-0/story/s12",
    "trip": "https://roamgem.com/trips/cmy1kdhe10092hjndghlzryqx",
    "hooks": [
        "Lyon to Gordes: €18 in tolls, or 90 minutes longer?",
        "France's autoroute to Provence cost €18. We drove the free road.",
        "We skipped the tolls to Gordes, and kept €18.",
        "Our app found the road to Provence without a single toll.",
        "Ninety minutes slower, €18 cheaper: our road to Provence.",
    ],
    "hook_pick": 0,
    "clips": {
        "sen": {"file_url": PX.format(39200555, "16680072_1080_1920_60fps"), "vertical": True},
        "motorway": {"file_url": PX.format(27374367, "12127399_1440_2560_30fps"), "vertical": True},
        "lane": {"file_url": PX.format(30886176, "13206318_2560_1440_25fps")},
        "drive": {"file_url": PX.format(5520046, "5520046-hd_1080_1920_30fps"), "vertical": True},
    },
    "music": {"file": "184.mp3", "url": "https://assets.mixkit.co/music/184/184.mp3", "start": 0.0},
    # Kokoro's English reading -> the French sounds (Lyon, Gordes, Sénanque, Montélimar, autoroute)
    "phonemes": {"lˈaɪɑːn": "liˈoʊn", "ɡˈɔːɹdz": "ɡˈɔːɹd", "ˈæbeɪ də sˈeɪnæŋk": "ɐbˈeɪ də seɪnˈɑːŋk",
                 "mˈɔnteɪlˌɪmɚ": "mˌɔnteɪliːmˈɑːɹ", "ˌɔːɾoʊɹˈaʊt": "ˌoʊtoʊɹˈuːt"},
    "end_line": "Plan yours free",
    "b_max_lines": 2,  # B captions: at most two lines (Jarne's approved story style)
    "beats": [
        {"key": "h1", "say": "Lyon to Gordes. | Eighteen euros in tolls,", "lead": 0.1, "pause": 0.2, "cut": True, "amb": "wind", "breath": 0.22,
         "hook": [["Lyon to Gordes: €18 in tolls,", "white", "serif"]], "hook_secs": 99,
         "shot": {"kind": "clip", "clip": "sen", "start": 0.0, "push": 0.03, "tag": "ABBAYE DE SÉNANQUE · GORDES"}},
        {"key": "h2", "say": "or ninety minutes longer?", "lead": 0.05, "pause": 0.7, "cut": True, "amb": "wind",
         "hook": [["Lyon to Gordes: €18 in tolls,", "white", "serif"], ["or 90 minutes longer?", "gold", "italic"]],
         "shot": {"kind": "clip", "follow": True, "push": 0.03, "tag": "ABBAYE DE SÉNANQUE · GORDES"}},
        {"key": "s1", "say": "The fast way is the A7 autoroute, | straight down the Rhône.", "pause": 0.4, "amb": "road",
         "cap_b": "The fast way: the A7 autoroute.",
         "shot": {"kind": "clip", "clip": "motorway", "start": 0.5, "zoom0": 1.75, "cy": 0.22, "push": 0.04}},
        {"key": "s2", "say": "Ten euros of tolls on day one, | eight more on day two.", "pause": 0.4, "amb": "road",
         "cap_b": "Tolls: €10 on day 1, €8 on day 2.",
         "shot": {"kind": "app", "page": "cap/day1_full.png", "boxes": "cap/day1_boxes.json", "bg_clip": "motorway", "bg_at": 2.0,
                  "from": "tolls+-40", "to": "tolls+20", "move": 0.5, "caption": "Day 1 of our trip: the costs",
                  "rings": [["tolls", 0.3, {"w": 294, "pad": 6}]]}},
        {"key": "s3", "say": "Then RoamGem showed us the other way. | Skip the toll roads, | save about eighteen euros.", "pause": 0.4, "amb": "road",
         "cap_b": "Skip the toll roads: save about €18.",
         "shot": {"kind": "app", "page": "cap/day1_full.png", "boxes": "cap/day1_boxes.json", "bg_clip": "motorway", "bg_at": 2.0,
                  "from": "chip+40", "to": "chip+70", "move": 0.5, "caption": "Our trip page: the road without tolls",
                  "rings": [["chip", 0.15, {"x": 16, "w": 328, "y": 394, "h": 178, "pad": 4, "color": [175, 80, 255]}]]}},
        {"key": "s4", "say": "About an hour and a half longer. | We took it.", "pause": 0.4, "amb": "wind",
         "cap_b": "90 minutes longer. We took it.",
         "shot": {"kind": "clip", "clip": "lane", "start": 0.0, "x": 0.4, "push": 0.05}},
        {"key": "s5", "say": "Two easy days, | a night in Montélimar, | then Gordes.", "pause": 0.3, "amb": "road",
         "cap_b": "A night in Montélimar, then Gordes.",
         "shot": {"kind": "clip", "clip": "drive", "start": 0.3, "push": 0.04}},
        {"key": "s6", "say": "Day three, in June: | the Abbaye de Sénanque, | among the lavender.", "pause": 0.5, "amb": "wind", "cut": True,
         "cap_b": "Day 3, in June: the Abbaye de Sénanque.",
         "shot": {"kind": "clip", "clip": "sen", "start": 5.0, "push": 0.04, "tag": "ABBAYE DE SÉNANQUE · GORDES"}},
        {"key": "s7", "say": "Eighteen euros kept. | Ninety minutes | we'd drive again.", "pause": 0.8, "amb": "wind",
         "cap_b": "€18 kept. 90 minutes we'd drive again.",
         "shot": {"kind": "clip", "clip": "lane", "start": 12.0, "x": 0.5, "push": 0.04}},
        {"key": "e", "say": "Plan yours free, at RoamGem dot com.", "pause": 1.4, "amb": "wind", "end": True,
         "shot": {"kind": "clip", "follow": True, "push": 0.04}},
    ],
}

if __name__ == "__main__":
    what = tuple(a for a in sys.argv[1:] if a in ("a", "b")) or ("a", "b")
    Story(SPEC).run(what)
