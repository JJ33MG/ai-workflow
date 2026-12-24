"""RoamGem STORY reel 10 (24 Dec, RoamGem 48): "Our petrol to Lake Bohinj: eight euros. The vignette: sixteen."
-- Ljubljana -> Bohinj by car, past Lake Bled, told as one traveller's story (storykit.py says why). Made for the
library (autopost after the checks); never posted from here.

WHY THIS ANGLE (LEARNINGS 24 Dec): the only story ad that converted (story4, "pay the vignette or not") opens on a
concrete money trade-off from the trip page. Here the page's own bill gives one: on an 81 km day the Slovenian 7-day
vignette (€16) costs twice the petrol (€8). The trip page shows no cheaper toll-free alternative for this trip
(costs.cheaper is null), so the video never claims one: the vignette is the surprise RoamGem put on the bill up front.

ROUTE (24 Dec, two trips planned live on roamgem.com as a visitor, x-rg-internal: 1, same route and costs):
- Ljubljana -> Lake Bohinj (cmy1gg7bg004q13pxhrt134gf): its plan says "via Škofja Loka", but the routed road passes
  11 km from Škofja Loka (it goes by Kranj and Bled): plan text vs. route mismatch (RoamGem issue). Not used.
- Ljubljana -> Bohinj (cmy1gg794004b13pxick6drsm): plan = A2 motorway, 11:00 Vintgar Gorge near Bled, 17:00 Bohinj;
  the decoded route passes Bled town (0.0 km) and the lake shore (0.4 km from the lake's centre). USED.

HOOKS (5; none used before; the pick is the first thing heard and read, over the Bohinj panorama from frame 0):
  1. "Our petrol to Lake Bohinj: eight euros. The vignette: sixteen."   <- PICK: two concrete amounts from the app,
     the second one twice the first (a small shock), a choice every Slovenia driver meets, and an open question (was
     the road worth it?) the Bohinj payoff answers.
  2. "Everyone stops at Lake Bled. Our plan put the night one lake further."
  3. "An 81 km drive in Slovenia, and the biggest bill wasn't the petrol."
  4. "Lake Bled was the postcard. Lake Bohinj was the night."
  5. "Slovenia's vignette cost us twice our petrol. Here's what it got us."
STORY: problem (the vignette costs twice the petrol on a short drive) -> turn (RoamGem had it on day 1's bill before
we left; the road runs past Lake Bled, but the plan puts the night at Bohinj, 17:00 "the peaceful lakeside path") ->
payoff (Lake Bohinj) -> soft close.

FACTS (all from RoamGem; trip planned on roamgem.com on 24 Dec 2026 as any visitor, no account, page + API read 24 Dec):
- Trip https://roamgem.com/trips/cmy1gg794004b13pxick6drsm (GET https://roamgem.com/api/trips/cmy1gg794004b13pxick6drsm;
  POST /api/trips/generate {Ljubljana, Slovenia -> Bohinj, Slovenia, 15-17 Jun 2027, own car, hotel, 2 travellers}):
  "Ljubljana to Bohinj", car, 2 days, 81 km, whole trip €134, 9 checked gems.
- Day 1 stat boxes "Drive 81 km, Time 1 h 18" -> spoken "an hour and eighteen minutes".
- Day 1 "Costs today": Petrol €8, Slovenian 7-day vignette €16 (ringed), Hotel tonight €110, Day total €134
  ("Estimate, prices of 22 Nov 2026"; API costs.legs[0]: fuel 7.9, tolls 0, vignette SI 16, cheaper null).
- Day 1 plan: 08:00 A2 motorway toward the Julian Alps; 11:00 "Stop at Vintgar Gorge near Bled"; 17:00 "Arrive and
  settle in Bohinj, evening stroll along Lake Bohinj / Check into your hotel then walk the peaceful lakeside path
  surrounded by Alpine peaks and forest." (the whole 17:00 block ringed) -> "the peaceful lakeside path".
- "Our road ran past Lake Bled": the routed road (planner.route, decoded) passes Bled town and the lake shore.
- Not used: gems St. Primus and Felician's church (4.9 from 624, Jamnik, 5 km off the road) and Natural Preserve of
  Small Soča Gorge (4.9 from 516; in the Soča valley, far from Bohinj by road: a gem the filter should drop for a
  "day in Bohinj"), Vintgar Gorge (no verifiable Pexels video), day 2 Savica waterfall.
- The story itself ("we", "we kept going") is the narrator's; no review, quote or person is invented as real.
FOOTAGE (Pexels License: free, commercial use, no attribution required; checked frame by frame that each shows the place):
- pan: Pexels 35327841 "Scenic Aerial View of Lake Bohinj in Summer" (Rui Veiga): St John's bell tower, then the whole
  lake towards the Komna walls, unmistakable.
- drive: Pexels 35585195 (khezez): anonymous car interior, no road or place (same clip as story 9).
- bled: Pexels 27357197 "Bled Lake, Slovenia ... church of the Assumption on a small island" (Attila Pergel): Bled
  island with its church, unmistakable.
- church: Pexels 35329617 "Aerial View of Lake Bohinj and Church in Slovenia" (Rui Veiga): the Ribčev Laz shore, the
  stone bridge and St John's church.
- aerial: Pexels 27396792 "Bohinj Lake near Lake Bled ... captured from above" (Attila Pergel): the lake between
  forest and mountains.
- People in the shots are tiny and never shown as "us". Ambience: filtered noise made in storykit. Music: Mixkit 184
  (Mixkit Stock Music Free License; the bed of the best-converting ad, story 4).

  /tmp/claude-0/tts/bin/python productions/roamgem_reels/story10_bled_bohinj.py [a|b]
Screens first: node productions/roamgem_reels/story_capture.cjs /tmp/claude-0/story/s10/cap productions/roamgem_reels/specs/story10_cap.json
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from storykit import Story  # noqa: E402

PX = "https://videos.pexels.com/video-files/{}/{}.mp4"
SPEC = {
    "slug": "story10_bled_bohinj",
    "work": "/tmp/claude-0/story/s10",
    "trip": "https://roamgem.com/trips/cmy1gg794004b13pxick6drsm",
    "hooks": [
        "Our petrol to Lake Bohinj: eight euros. The vignette: sixteen.",
        "Everyone stops at Lake Bled. Our plan put the night one lake further.",
        "An 81 km drive in Slovenia, and the biggest bill wasn't the petrol.",
        "Lake Bled was the postcard. Lake Bohinj was the night.",
        "Slovenia's vignette cost us twice our petrol. Here's what it got us.",
    ],
    "hook_pick": 0,
    "clips": {
        "pan": {"file_url": PX.format(35327841, "14969387_2560_1440_30fps")},
        "drive": {"file_url": PX.format(35585195, "15079198_1080_1920_30fps"), "vertical": True},
        "bled": {"file_url": PX.format(27357197, "12123209_2560_1440_30fps")},
        "church": {"file_url": PX.format(35329617, "14969375_2560_1440_30fps")},
        "aerial": {"file_url": PX.format(27396792, "12133919_2560_1440_30fps")},
    },
    "music": {"file": "184.mp3", "url": "https://assets.mixkit.co/music/184/184.mp3", "start": 0.0},
    # Kokoro's English reading -> the Slovene sounds (Bohínj, Ljubljána)
    "phonemes": {"bˈoʊhɪndʒ": "bɔhˈiːn", "ljuːbljˈɑːnə": "ljuːblˈjɑːnə"},
    "end_line": "Plan yours free",
    "b_max_lines": 2,  # B captions: at most two lines (Jarne's approved story style)
    "beats": [
        {"key": "h1", "say": "Our petrol to Lake Bohinj: | eight euros.", "lead": 0.1, "pause": 0.3, "cut": True, "amb": "wind", "breath": 0.22,
         "hook": [["Our petrol to Lake Bohinj: €8.", "white", "serif"]], "hook_secs": 99,
         "shot": {"kind": "clip", "clip": "pan", "start": 14.0, "x": 0.5, "push": 0.03, "tag": "LAKE BOHINJ · SLOVENIA"}},
        {"key": "h2", "say": "The vignette: sixteen.", "lead": 0.05, "pause": 0.7, "cut": True, "amb": "wind",
         "hook": [["Our petrol to Lake Bohinj: €8.", "white", "serif"], ["The vignette: €16.", "gold", "italic"]],
         "shot": {"kind": "clip", "follow": True, "push": 0.03, "tag": "LAKE BOHINJ · SLOVENIA"}},
        {"key": "s1", "say": "Ljubljana to Bohinj. | Eighty-one kilometres, | an hour and eighteen minutes.", "pause": 0.4, "amb": "road",
         "cap_b": "Ljubljana to Bohinj: 81 km, 1 h 18.",
         "shot": {"kind": "clip", "clip": "drive", "start": 1.2, "push": 0.04}},
        {"key": "s2", "say": "RoamGem had the vignette | on day one's bill, | before we even left.", "pause": 0.3, "amb": "road",
         "cap_b": "The €16 vignette was on day 1's bill.",
         "shot": {"kind": "app", "page": "cap/day1_full.png", "boxes": "cap/day1_boxes.json", "bg_clip": "pan", "bg_at": 14.0,
                  "from": "vign+-40", "to": "vign+20", "move": 0.5, "caption": "Day 1 of our trip: the costs",
                  "rings": [["vign", 0.35, {"w": 294, "pad": 6}]]}},
        {"key": "s3", "say": "Our road ran past Lake Bled. | Everyone stops for this island.", "pause": 0.4, "amb": "wind", "cut": True,
         "cap_b": "Our road ran past Lake Bled.",
         "shot": {"kind": "clip", "clip": "bled", "start": 1.0, "x": 0.5, "push": 0.04, "tag": "LAKE BLED · SLOVENIA"}},
        {"key": "s4", "say": "But our plan | put the night one lake further, | at Bohinj.", "pause": 0.3, "amb": "wind", "cut": True,
         "cap_b": "But our plan put the night at Bohinj.",
         "shot": {"kind": "app", "page": "cap/day1_full.png", "boxes": "cap/day1_boxes.json", "bg_clip": "pan", "bg_at": 14.0,
                  "from": "vintgar+60", "to": "arrive+100", "move": 0.5, "caption": "Day 1, the plan: the night at Bohinj",
                  "rings": [["arrive", 0.4, {"x": 22, "w": 316, "y": 4563, "h": 224}]]}},
        {"key": "s5", "say": "At five, | the peaceful lakeside path, | just like it said.", "pause": 0.5, "amb": "wind",
         "cap_b": "At 17:00: the peaceful lakeside path.",
         "shot": {"kind": "clip", "clip": "church", "start": 9.0, "x": 0.5, "push": 0.04, "tag": "LAKE BOHINJ · SLOVENIA"}},
        {"key": "s6", "say": "Sixteen euros for the road. | Bled was the postcard. | Bohinj was the night.", "pause": 0.8, "amb": "wind",
         "cap_b": "Bled was the postcard. Bohinj was the night.",
         "shot": {"kind": "clip", "clip": "aerial", "start": 0.0, "x": 0.55, "push": 0.04}},
        {"key": "e", "say": "Plan yours free, at RoamGem dot com.", "pause": 1.4, "amb": "wind", "end": True,
         "shot": {"kind": "clip", "follow": True, "push": 0.04}},
    ],
}

if __name__ == "__main__":
    what = tuple(a for a in sys.argv[1:] if a in ("a", "b")) or ("a", "b")
    Story(SPEC).run(what)
