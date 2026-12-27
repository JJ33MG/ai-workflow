"""RoamGem STORY reel 18 (27 Dec, RoamGem 56): "Everyone goes to Lofoten for this view. Look what's on the way."
-- Svolvær -> Reine (Lofoten, Norway) by car in 2 days, told as one traveller's story (storykit.py says why). Made for the
library (autopost after the checks); never posted from here. The first RoamGem story in Norway.

WHY THIS ANGLE (numbers 27 Dec): discovery and useful-surprise hooks win on YouTube (Zagreb-Split 983 views in 17 h, Lake
Garda 276 in 9 h, Lago di Braies 147; the toll and vignette explainers 5-39). So: the famous view, and the gem that lies
on the road to it (the E10), named by RoamGem itself under "Gems on the way".

ROUTE BY FOOTAGE (27 Dec; two trips planned live, x-rg-internal: 1):
- Northern Spain (the assigned region): only photos could be found of Gaztelugatxe, Zumaia, San Sebastián, Covadonga and
  the Asturian coast, no Pexels video that names or shows one of them; so Norway, the second choice.
- Bergen -> Flåm (cmy5b9sdz00adpvohkr2gp7ml): not used, no video of its gems (Aurlandsfjellet, Gamle Aurlandsvegen).
- Svolvær -> Reine (cmy5bc2rs00ikpvohn445a4vw): USED. Its gem Ramberg Beach has checked video.

HOOKS (5; none used before; the pick is the first thing heard and read, over the view from frame 0):
  1. "Everyone goes to Lofoten for this view. Look what's on the way."   <- PICK: both halves are shown the moment they are
     said, no number that can be wrong, and "on the way" is the title RoamGem gives the gem.
  2. "This is not the Caribbean. It's the road to Reine."
  3. "Everyone climbs Reinebringen. Almost everyone drives past this beach."
  4. "One road through Lofoten. Two places we still talk about."
  5. "We came to Lofoten for one photo. Then the road went past a beach."
STORY: problem (the plan was one photo) -> turn (RoamGem: one road, the E10, and a gem on the way) -> payoff (white sand
and green water above the Arctic Circle; the climb at nine) -> soft close.

FACTS (from RoamGem; trip planned on roamgem.com on 27 Dec 2026 as any visitor, no account, page + API read 27 Dec):
- Trip https://roamgem.com/trips/cmy5bc2rs00ikpvohn445a4vw (POST /api/trips/generate {Svolvær, Norway -> Reine, Norway,
  15-17 Jun 2027, budget 1500, own car, hotel, 2 travellers}): "Svolvær to Reine", 2 days, 124 km, 2.2 h; EUR 124 whole
  trip (petrol 14, hotel 110; Norwegian road tolls not included; estimate, prices of 22 Nov 2026).
- Day 1 plan 08:00 "Depart Svolvær and drive south along the E10" (ringed).
- Day 2 "Gems on the way": Ramberg Beach, "Real place, rated 4.8 by 254 Google reviewers", Flakstadveien 371, Ramberg
  (ringed). Day 2 plan 09:00 "Hike to Reinebringen viewpoint" (ringed).
- "On the way": the gem (68.0979, 13.2436) lies between Svolvær and Reine (67.9318, 13.0860) and its pin is on the drawn
  route on the page's map. "Above the Arctic Circle": latitude 68.1 N, the circle is at 66.6 N. No distance is said.
- The story itself ("we") is the narrator's; no review, quote or person is invented as real.
FOOTAGE (Pexels License: free, commercial use, no attribution required; checked by frames):
- reine*: Clément Proust: 39928137 "Drone View of Scenic Norwegian Fjord Landscape", 39835662 "Aerial View of Reine, Lofoten
  Islands", 15613729 "Reine lofoten - Reinebringen Norvège": the view over Reine from above Reinebringen, unmistakable.
- beach*: ArtHouse Studio 8489829, 8489826, 8489825 ("Aerial Footage of a Shore / Beach / Ocean"; the pages name no
  place). Proof that it is Ramberg Beach: the same skyline (dark slope left, round hill, jagged peaks, long ridge right),
  bay and village as in the gem's own Google photo on the trip page and in Pexels 18409740 "Ramberg, Lofoten" (Julien
  Goettelmann, winter; not used).
- No car interior: no clip names a Norwegian road.
- Ambience: filtered noise made in storykit. Music: Mixkit 184 (Mixkit Stock Music Free License).

  /tmp/claude-0/tts/bin/python productions/roamgem_reels/story18_lofoten_ramberg.py [a|b]
Screens first: node productions/roamgem_reels/story_capture.cjs /tmp/claude-0/rg_story18/cap productions/roamgem_reels/specs/story18_cap.json
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from storykit import Story  # noqa: E402

PX = "https://videos.pexels.com/video-files/{}/{}.mp4"
REINE, BEACH = "REINE · LOFOTEN, NORWAY", "RAMBERG BEACH · LOFOTEN, NORWAY"
SPEC = {
    "slug": "story18_lofoten_ramberg",
    "work": "/tmp/claude-0/rg_story18",
    "trip": "https://roamgem.com/trips/cmy5bc2rs00ikpvohn445a4vw",
    "hooks": [
        "Everyone goes to Lofoten for this view. Look what's on the way.",
        "This is not the Caribbean. It's the road to Reine.",
        "Everyone climbs Reinebringen. Almost everyone drives past this beach.",
        "One road through Lofoten. Two places we still talk about.",
        "We came to Lofoten for one photo. Then the road went past a beach.",
    ],
    "hook_pick": 0,
    "clips": {
        "reineA": {"file_url": PX.format(39928137, "17036753_3840_2160_30fps")},
        "reineC": {"file_url": PX.format(39835662, "16990441_3840_2160_30fps")},
        "reineD": {"file_url": PX.format(15613729, "15613729-uhd_2560_1440_30fps")},
        "beachA": {"file_url": PX.format(8489829, "8489829-uhd_4096_2160_24fps")},
        "beachB": {"file_url": PX.format(8489826, "8489826-uhd_4096_2160_24fps")},
        "beachC": {"file_url": PX.format(8489825, "8489825-uhd_4096_2160_24fps")},
    },
    "music": {"file": "184.mp3", "url": "https://assets.mixkit.co/music/184/184.mp3", "start": 0.0},
    "phonemes": {  # LOH-foh-ten, RAY-neh, SVOLL-vair, RAHM-bairg
        "lˈɑːfoʊʔˌn": "lˈoʊfˌoʊtən", "ɹˌiːɪnˈiː": "ɹˈeɪnə", "ˈɛsvˈɑːlvɛɹ": "svˈɔːlvɛɹ", "ɹˈæmbɜːɡ": "ɹˈɑːmbɛɹɡ",
    },
    "end_line": "Plan yours free",
    "b_max_lines": 2,
    "beats": [
        {"key": "h1", "say": "Everyone goes to Lofoten | for this view.", "lead": 0.1, "pause": 0.3, "cut": True, "amb": "wind", "breath": 0.1,
         "hook": [["Everyone goes to Lofoten for this view.", "white", "serif"]], "hook_secs": 99,
         "shot": {"kind": "clip", "clip": "reineA", "start": 7.8, "x": 0.66, "push": 0.03, "tag": REINE}},
        {"key": "h2", "say": "Look what's on the way.", "lead": 0.05, "pause": 1.2, "cut": True, "amb": "wind", "breath": 0.2,
         "hook": [["Look what's on the way.", "gold", "italic"]],
         "shot": {"kind": "clip", "clip": "beachB", "start": 50.0, "x": 0.42, "push": 0.04, "tag": BEACH}},
        {"key": "s1", "say": "Our whole plan was one photo. | Drive to Reine, | climb up, | go home.", "pause": 0.45, "amb": "wind", "cut": True,
         "cap_b": "Our whole plan was one photo.",
         "shot": {"kind": "clip", "clip": "reineC", "start": 0.2, "x": 0.62, "push": 0.04, "tag": REINE}},
        {"key": "s2", "say": "RoamGem planned the road: | the E ten, | south from Svolvær.", "pause": 0.3, "amb": "town",
         "cap_a": "", "cap_b": "One road: the E10, south.",
         "shot": {"kind": "app", "page": "cap/day1_full.png", "boxes": "cap/day1_boxes.json", "bg_clip": "reineD", "bg_at": 3.0, "bg_x": 0.6,
                  "from": "depart+110", "to": "depart+150", "move": 0.5, "caption": "Day 1 of our trip: Svolvær to Reine",
                  "rings": [["depart", 0.5, {"pad": 6}]]}},
        {"key": "s3", "say": "And under gems on the way: | Ramberg Beach.", "pause": 0.6, "amb": "town", "cut": True,
         "cap_b": "Gems on the way: Ramberg Beach.",
         "shot": {"kind": "app", "page": "cap/day2_full.png", "boxes": "cap/day2_boxes.json", "bg_clip": "beachA", "bg_at": 16.0, "bg_x": 0.5,
                  "from": "gemsOnWay+60", "to": "gemCard+-60", "move": 0.4, "caption": "Gems on the way, checked on Google",
                  "rings": [["gemCard", 0.55, {"pad": 5}]]}},
        {"key": "s4", "say": "White sand. | Green water. | And we were above | the Arctic Circle.", "pause": 0.6, "amb": "wind", "cut": True,
         "cap_b": "White sand, above the Arctic Circle.",
         "shot": {"kind": "clip", "clip": "beachB", "start": 41.0, "x": 0.62, "push": 0.04, "tag": BEACH}},
        {"key": "s5", "say": "Day two, | the climb at nine.", "pause": 0.4, "amb": "town", "cut": True,
         "cap_b": "Day 2: the climb at nine.",
         "shot": {"kind": "app", "page": "cap/day2_full.png", "boxes": "cap/day2_boxes.json", "bg_clip": "reineD", "bg_at": 3.0, "bg_x": 0.6,
                  "from": "hike+110", "to": "hike+110", "caption": "Day 2, the plan: up to the view",
                  "rings": [["hike", 0.35, {"pad": 5}]]}},
        {"key": "s6", "say": "The climb gave us the photo.", "pause": 0.35, "amb": "wind", "cut": True,
         "shot": {"kind": "clip", "clip": "reineD", "start": 0.3, "x": 0.62, "push": 0.04, "tag": REINE}},
        {"key": "s7", "say": "The beach | gave us the trip.", "pause": 0.9, "amb": "wind", "cut": True,
         "shot": {"kind": "clip", "clip": "beachC", "start": 4.0, "x": 0.3, "push": 0.04}},
        {"key": "e", "say": "Plan yours free, at RoamGem dot com.", "pause": 1.2, "amb": "wind", "end": True,
         "shot": {"kind": "clip", "clip": "beachB", "start": 26.0, "x": 0.45, "push": 0.04}},
    ],
}

if __name__ == "__main__":
    what = tuple(a for a in sys.argv[1:] if a in ("a", "b")) or ("a", "b")
    Story(SPEC).run(what)
