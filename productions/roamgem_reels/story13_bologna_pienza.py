"""RoamGem STORY reel 13 (25 Dec, RoamGem 51): "Italy's motorway sold us 90 minutes for €12."
-- Bologna -> Pienza (Val d'Orcia, Tuscany) by car in 3 days, told as one traveller's story (storykit.py says why).

STATUS 25 Dec: NOT RENDERED, NOT IN THE LIBRARY. The trip, facts, hooks, beats and app screens are ready and checked;
the two PLACE clips ("monte", "valley") are only candidates and were never looked at: in the helper's session every
read of pexels.com and every download from videos.pexels.com was refused by the permission system, so no frame could be
checked. Before rendering: look at frames of both, confirm they show Montepulciano / the Val d'Orcia (or replace them
with clips that do), fix the tags, then set FOOTAGE_VERIFIED = True. The two car clips are the checked ones of story 4/12.

WHY THIS ANGLE (LEARNINGS 25 Dec): the cost trade-off hook wins the click (vignette stories take 84% of the spend). The
trip page shows one here: the bill has Petrol €27 and Tolls €14, the yellow chip says "Skip the toll roads and save
about €12 / About 1 h 30 min longer, 14 km more." New twist against stories 2, 4 and 12 (which all skip the toll): this
time the narrator PAYS, because the plan has a better use for the 90 minutes (12:30 Montepulciano). The page shows both
ways; the choice is the traveller's.

ROUTE (25 Dec, four trips planned live on roamgem.com as a visitor, x-rg-internal: 1, 15-18 Jun 2027, car, hotel, 2):
- Bologna -> Pienza (cmy2gbvjn00nq11ahhw7v1e9m): 228 km, 2 h 54, 3 days; plan and route agree (A1, Montepulciano, Pienza).
  USED.
- Florence -> Pienza (cmy2gbnhs00ew11ah50itgyz3): 116 km, tolls €7, chip "save about €6", 0.3 h longer; but the plan
  text says "via SR222" through Chianti and lunch in Montalcino while the route and bill are the A1 with tolls (day-1
  gem at Monte San Savino): plan text contradicts the route. Not used.
- Florence -> San Quirico d'Orcia (cmy2gbv8i00nn11ahlvtkz4qs): bill shows tolls €4.68 on Florence -> Siena, a road that
  is toll-free in reality (Raccordo Firenze-Siena), and day 2 is missing from the itinerary. Not used (RoamGem bugs).
- Florence -> Montepulciano (cmy2gbu9e00nk11ahhu0jiyaw): no toll-free alternative offered (costs.cheaper null) and the
  plan (San Gimignano, Siena, Crete Senesi) is not the 109 km route. Not used.

HOOKS (5; none used before):
  1. "Italy's motorway sold us 90 minutes for €12."   <- PICK: cost against time in one short sentence, both numbers
     from the chip, and it leaves the question open (did we buy them, was it worth it?).
  2. "Our petrol to Tuscany: €27. Italy's motorway wanted €14 more."
  3. "The free road to Val d'Orcia saves €12. It takes 90 minutes longer."
  4. "We paid Italy's tolls on purpose. It bought us Montepulciano."
  5. "For every two euros of petrol to Tuscany, Italy's motorway took one more."
STORY: problem (the A1: tolls €14 next to petrol €27) -> turn (the trip page: skip the toll roads, save about €12, about
1 h 30 longer) -> this time we paid, the plan had a better use for the time -> payoff (12:30 Montepulciano and Vino
Nobile, 17:00 Pienza) -> answer + soft close.

FACTS (all from RoamGem; page + API read 25 Dec):
- Trip https://roamgem.com/trips/cmy2gbvjn00nq11ahhw7v1e9m (GET https://roamgem.com/api/trips/cmy2gbvjn00nq11ahhw7v1e9m;
  POST /api/trips/generate {Bologna, Italy -> Pienza, Italy, 15-18 Jun 2027, budget 1500, vehicle car, own_car, hotel,
  2 travellers}): "Bologna to Pienza", car, 3 days, 228 km, whole trip €260, 12 checked gems.
- Toll chip (any visitor): "Skip the toll roads and save about €12 / About 1 h 30 min longer, 14 km more." (API
  costs.cheaper {tollFree: true, saves 12, extraHours 1.5, extraKm 14}; alt leg 242 km 4.4 h against 228 km 2.9 h).
- Day 1 "Bologna to Pienza", 228 km, 2 h 54; Costs today: Petrol €27, Tolls €14, Hotel tonight €110, Day total €150
  (API fuel 26.68, tolls 13.68; estimate, prices of 22 Nov 2026).
- Day 1 plan: 08:00 "Depart Bologna and drive south via A1 motorway toward Tuscany"; 12:30 "Explore Montepulciano old
  town and enjoy a wine tasting stop / ... admire Piazza Grande, and sample local Vino Nobile ..."; 17:00 "Arrive in
  Pienza and settle into your hotel". Days 2-3: Pienza, Val d'Orcia scenic drive, Monticchiello.
- "we paid", "ninety minutes of Tuscany" are the narrator's story; no review, quote or person is invented as real.
FOOTAGE (Pexels License):
- motorway: Pexels 27374367 (Furkan Elveren), drive: Pexels 5520046 (Pavel Danilyuk): anonymous car interiors, checked
  in stories 4 and 12; no road named over them.
- monte: CANDIDATE, NOT CHECKED: Pexels 27402068 "A charming hilltop village in Tuscany, Italy ..." (a result of the
  Pexels search "montepulciano"; the title names no town).
- valley: CANDIDATE, NOT CHECKED: Pexels 40407104 "Scenic aerial view of Italian countryside" (same search).
  Other results of that search, by title: 16448347 "An aerial view of a town in Italy", 13125038/39/46/47 "Town on hill",
  13157697 "Forest around town", 13057897 "Medieval castle on hill"; clearly other places: San Gimignano 34360292,
  Monteriggioni 17302641, Perugia, Civita di Bagnoregio, Monferrato, San Luca (Bologna).
Music: Mixkit 184 (Mixkit Stock Music Free License; the bed of the best-converting ad, story 4).

  /tmp/claude-0/tts/bin/python productions/roamgem_reels/story13_bologna_pienza.py [a|b]
Screens first: node productions/roamgem_reels/story_capture.cjs /tmp/claude-0/rg_story13/cap productions/roamgem_reels/specs/story13_cap.json
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from storykit import Story  # noqa: E402

FOOTAGE_VERIFIED = False  # set True only after looking at frames of "monte" and "valley" (see STATUS above)

PX = "https://videos.pexels.com/video-files/{}/{}.mp4"
MONTE_TAG = "MONTEPULCIANO · TUSCANY"
SPEC = {
    "slug": "story13_bologna_pienza",
    "work": "/tmp/claude-0/rg_story13",
    "trip": "https://roamgem.com/trips/cmy2gbvjn00nq11ahhw7v1e9m",
    "hooks": [
        "Italy's motorway sold us 90 minutes for €12.",
        "Our petrol to Tuscany: €27. Italy's motorway wanted €14 more.",
        "The free road to Val d'Orcia saves €12. It takes 90 minutes longer.",
        "We paid Italy's tolls on purpose. It bought us Montepulciano.",
        "For every two euros of petrol to Tuscany, Italy's motorway took one more.",
    ],
    "hook_pick": 0,
    "clips": {
        "monte": {"file_url": PX.format(27402068, "12135166_2560_1440_30fps")},   # CANDIDATE, not checked
        "valley": {"file_url": PX.format(40407104, "17264934_2560_1440_25fps")},  # CANDIDATE, not checked
        "motorway": {"file_url": PX.format(27374367, "12127399_1440_2560_30fps"), "vertical": True},
        "drive": {"file_url": PX.format(5520046, "5520046-hd_1080_1920_30fps"), "vertical": True},
    },
    "music": {"file": "184.mp3", "url": "https://assets.mixkit.co/music/184/184.mp3", "start": 0.0},
    # Kokoro's English reading -> the Italian sounds: add fixed phonemes for Pienza, Montepulciano, Vino Nobile and
    # Bologna after hearing the first render (keys are Kokoro's own phonemes for the words, as in story 12).
    "phonemes": {},
    "end_line": "Plan yours free",
    "b_max_lines": 2,
    "beats": [
        {"key": "h1", "say": "Italy's motorway | sold us ninety minutes,", "lead": 0.1, "pause": 0.2, "cut": True, "amb": "wind", "breath": 0.22,
         "hook": [["Italy's motorway sold us", "white", "serif"]], "hook_secs": 99,
         "shot": {"kind": "clip", "clip": "monte", "start": 0.0, "push": 0.03}},
        {"key": "h2", "say": "for twelve euros.", "lead": 0.05, "pause": 0.7, "cut": True, "amb": "wind",
         "hook": [["Italy's motorway sold us", "white", "serif"], ["90 minutes for €12.", "gold", "italic"]],
         "shot": {"kind": "clip", "follow": True, "push": 0.03}},
        {"key": "s1", "say": "Bologna to Pienza, in Tuscany. | The fast way is the A1.", "pause": 0.4, "amb": "road",
         "cap_b": "Bologna to Pienza: the fast way is the A1.",
         "shot": {"kind": "clip", "clip": "motorway", "start": 0.5, "zoom0": 1.75, "cy": 0.22, "push": 0.04}},
        {"key": "s2", "say": "On our bill: | petrol, twenty-seven euros. | Tolls, fourteen.", "pause": 0.4, "amb": "road",
         "cap_b": "Our bill: petrol €27, tolls €14.",
         "shot": {"kind": "app", "page": "cap/day1_full.png", "boxes": "cap/day1_boxes.json", "bg_clip": "motorway", "bg_at": 2.0,
                  "from": "tolls+-40", "to": "tolls+20", "move": 0.5, "caption": "Day 1 of our trip: the costs",
                  "rings": [["tolls", 0.3, {"w": 294, "pad": 6}]]}},
        {"key": "s3", "say": "Then RoamGem showed us the road without tolls. | About twelve euros cheaper, | an hour and a half longer.", "pause": 0.4, "amb": "road",
         "cap_b": "No tolls: about €12 cheaper, 1 h 30 longer.",
         "shot": {"kind": "app", "page": "cap/day1_full.png", "boxes": "cap/day1_boxes.json", "bg_clip": "motorway", "bg_at": 2.0,
                  "from": "chip+40", "to": "chip+70", "move": 0.5, "caption": "Our trip page: the road without tolls",
                  "rings": [["chip", 0.15, {"x": 16, "w": 328, "y": 394, "h": 178, "pad": 4, "color": [175, 80, 255]}]]}},
        {"key": "s4", "say": "This time, we paid. | Our plan had a better use | for ninety minutes.", "pause": 0.4, "amb": "road",
         "cap_b": "This time, we paid for the 90 minutes.",
         "shot": {"kind": "clip", "clip": "drive", "start": 0.3, "push": 0.04}},
        {"key": "s5", "say": "Half past twelve: | Montepulciano, | and a glass of Vino Nobile.", "pause": 0.5, "amb": "wind", "cut": True,
         "cap_b": "12:30: Montepulciano and Vino Nobile.",
         "shot": {"kind": "clip", "clip": "monte", "start": 5.0, "push": 0.04, "tag": MONTE_TAG}},
        {"key": "s6", "say": "By five, Pienza, | above the Val d'Orcia.", "pause": 0.4, "amb": "wind",
         "cap_b": "By five: Pienza, above the Val d'Orcia.",
         "shot": {"kind": "clip", "clip": "valley", "start": 0.0, "push": 0.04}},
        {"key": "s7", "say": "Twelve euros. | Ninety minutes of Tuscany.", "pause": 0.8, "amb": "wind",
         "cap_b": "€12. Ninety minutes of Tuscany.",
         "shot": {"kind": "clip", "clip": "valley", "start": 8.0, "push": 0.04}},
        {"key": "e", "say": "Plan yours free, at RoamGem dot com.", "pause": 1.4, "amb": "wind", "end": True,
         "shot": {"kind": "clip", "follow": True, "push": 0.04}},
    ],
}

if __name__ == "__main__":
    if not FOOTAGE_VERIFIED:
        raise SystemExit("story13: the place clips are unchecked candidates; read STATUS in the docstring first")
    what = tuple(a for a in sys.argv[1:] if a in ("a", "b")) or ("a", "b")
    Story(SPEC).run(what)
