"""RoamGem STORY reel 17 (26 Dec, RoamGem 55): "Everyone goes to the Cliffs of Moher. Just up the coast is this."
-- Galway -> Doolin (County Clare) by car in 2 days, told as one traveller's story (storykit.py says why). Made for the
library (autopost after the checks); never posted from here. The first RoamGem story in Ireland.

WHY THIS ANGLE (LEARNINGS 26 Dec): discovery hooks win on YouTube ("Everyone goes to Lago di Braies. 11 km away is
this." 107 views in 9 h; the toll and vignette shorts 5-39). So no petrol, toll or sticker here: a famous place, and
the thing you did not expect close by.
CORRECTED 26 Dec: the first version put a distance in the hook that belonged to Doolin village while the picture showed
Doonagore Castle, and did not say that the trip never named the tower. Rule: a number in a hook must be true of what is
ON SCREEN at that moment, and what RoamGem did not name is said to be our own find.

ROUTE (26 Dec; two trips planned live, x-rg-internal: 1):
- Galway -> Cliffs of Moher (cmy3w1mc6004ws3ym006ow9c3): 76 km; sleeps at the cliffs, Doolin only as a dinner. Not used
  (its stop coordinate is used for the map check below).
- Galway -> Doolin (cmy3w3ed7007gs3ymk31bwrvt): USED. Night in Doolin, the cliffs at 09:00 on day 2.

HOOKS (5; none used before; the pick is the first thing heard and read, over the cliffs from frame 0):
  1. "Everyone goes to the Cliffs of Moher. Just up the coast is this."   <- PICK: the winning family, true for the tower
     on screen, and the cut to the tower answers "this" with a picture nobody expects.
  2. "The Cliffs of Moher were the plan. This tower was the surprise."
  3. "Everyone photographs the Cliffs of Moher. Nobody told us about the next village."
  4. "Just past the Cliffs of Moher, Ireland gets quiet."
  5. "We didn't sleep at the Cliffs of Moher. Best decision of the trip."
STORY: problem (one photo at the cliffs and drive back, like everyone) -> turn (RoamGem put the night in Doolin) ->
payoff (a tower above the village that was not in the plan; cliffs at nine, music at seven) -> soft close.

FACTS (from RoamGem; trip planned on roamgem.com on 26 Dec 2026 as any visitor, no account, page + API read 26 Dec):
- Trip https://roamgem.com/trips/cmy3w3ed7007gs3ymk31bwrvt (POST /api/trips/generate {Galway, Ireland -> Doolin, Ireland,
  15-17 Jun 2027, budget 1500, own car, hotel, 2 travellers}): "Galway to Doolin", 2 days, 72 km, 1 h 30.
- "Just up the coast", map check: Doonagore Castle 53.0033, -9.3871 (Wikipedia, latitude.to) lies about 4.6 km
  north-east of the Cliffs of Moher stop (52.9715, -9.4309, RoamGem) along the same coast, and about 2 km south of
  RoamGem's Doolin stop (53.0197, -9.3764), on the hill. No distance is said or shown in the video.
- Day 1 plan 17:00 "Arrive and settle in Doolin / Arrive in Doolin, check in, then enjoy traditional Irish music at one
  of the village pubs." (ringed)
- Day 2 plan 09:00 "Visit the Cliffs of Moher" (ringed), 19:00 "Traditional Irish music session and dinner in Doolin"
  (ringed) -> "The cliffs at nine. Music at seven."
- NOT from the trip page: the tower. RoamGem named the village, not the castle, and the story says so ("The tower wasn't in
  the plan. It just stood there, above the village."); the label on the footage names it. Doonagore Castle stands about 2 km south of Doolin (Lonely Planet) and is
  a private home, not open to visitors: the description says so.
- The story itself ("we") is the narrator's; no review, quote or person is invented as real.
FOOTAGE (Pexels License: free, commercial use, no attribution required; both by Andrew Mulleady; checked frame by frame):
- moher: Pexels 15735845 "Drone Footage of the Cliffs of Moher on the Coast of Doolin, Ireland": the cliffs from the
  Doolin side with the lone sea stack below them and Hag's Head behind. A dark, grey day: lifted before the common grade (LIFT below; done once on the downloaded clip).
- tower: Pexels 12905844 "Medieval Tower on Green Field" (page text: "Doolin Castle overlooking green fields and
  ocean"): Doonagore Castle, the round tower with its cone roof and walled yard, Doolin's houses and the Atlantic behind.
- No car interior: the stock driving clips have the wheel on the left, wrong for an Irish road.
- Ambience: filtered noise made in storykit. Music: Mixkit 184 (Mixkit Stock Music Free License).

  /tmp/claude-0/tts/bin/python productions/roamgem_reels/story17_moher_doolin.py [a|b]
Screens first: node productions/roamgem_reels/story_capture.cjs /tmp/claude-0/rg_story17/cap productions/roamgem_reels/specs/story17_cap.json
"""
import os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from storykit import Story  # noqa: E402

# ffmpeg -ss 38 -i <Pexels 15735845> -t 25 -vf LIFT <work>/clips/moher.mp4 (so the starts below count from second 38)
LIFT = "eq=gamma=1.28:saturation=1.22:contrast=1.03"
PX = "https://videos.pexels.com/video-files/{}/{}.mp4"
TOWER = "DOONAGORE CASTLE · NEAR DOOLIN, IRELAND"
HOOK1 = ["Everyone goes to the Cliffs of Moher.", "white", "serif"]
SPEC = {
    "slug": "story17_moher_doolin",
    "work": "/tmp/claude-0/rg_story17",
    "trip": "https://roamgem.com/trips/cmy3w3ed7007gs3ymk31bwrvt",
    "hooks": [
        "Everyone goes to the Cliffs of Moher. Just up the coast is this.",
        "The Cliffs of Moher were the plan. This tower was the surprise.",
        "Everyone photographs the Cliffs of Moher. Nobody told us about the next village.",
        "Just past the Cliffs of Moher, Ireland gets quiet.",
        "We didn't sleep at the Cliffs of Moher. Best decision of the trip.",
    ],
    "hook_pick": 0,
    "clips": {
        "moher": {"file_url": PX.format(15735845, "15735845-uhd_2560_1440_30fps")},
        "tower": {"file_url": PX.format(12905844, "12905844-uhd_2560_1440_60fps")},
    },
    "music": {"file": "184.mp3", "url": "https://assets.mixkit.co/music/184/184.mp3", "start": 0.0},
    "phonemes": {},
    "end_line": "Plan yours free",
    "b_max_lines": 2,
    "beats": [
        {"key": "h1", "say": "Everyone goes | to the Cliffs of Moher.", "lead": 0.1, "pause": 0.3, "cut": True, "amb": "wind", "breath": 0.12,
         "hook": [HOOK1], "hook_secs": 99,
         "shot": {"kind": "clip", "clip": "moher", "start": 2.0, "x": 0.5, "push": 0.03, "tag": "CLIFFS OF MOHER · IRELAND"}},
        {"key": "h2", "say": "Just up the coast | is this.", "lead": 0.05, "pause": 1.1, "cut": True, "amb": "wind", "breath": 0.2,
         "hook": [["Just up the coast is this.", "gold", "italic"]],
         "shot": {"kind": "clip", "clip": "tower", "start": 7.5, "x": 0.43, "push": 0.04, "tag": TOWER}},
        {"key": "s1", "say": "We nearly did it like everyone. | One photo at the cliffs, | and back in the car.", "pause": 0.45, "amb": "wind", "cut": True,
         "cap_b": "Our plan: one photo, and back in the car.",
         "shot": {"kind": "clip", "clip": "moher", "start": 9.0, "x": 0.52, "push": 0.04, "tag": "CLIFFS OF MOHER · IRELAND"}},
        {"key": "s2", "say": "Then RoamGem planned it. | It put our night | in a small village: | Doolin.", "pause": 0.15, "amb": "town",
         "cap_b": "RoamGem put our night in Doolin.",
         "shot": {"kind": "app", "page": "cap/day1_full.png", "boxes": "cap/day1_boxes.json", "bg_clip": "moher", "bg_at": 12.0, "bg_x": 0.5,
                  "from": "arrive+10", "to": "arrive+70", "move": 0.5, "caption": "Day 1 of our trip: Galway to Doolin",
                  "rings": [["arrive", 0.5, {"pad": 6, "h": 162}]]}},
        {"key": "s3", "say": "The tower wasn't in the plan. | It just stood there, | above the village.", "pause": 0.6, "amb": "wind", "cut": True,
         "cap_b": "The tower wasn't in the plan.",
         "shot": {"kind": "clip", "clip": "tower", "start": 16.0, "x": 0.6, "push": 0.04, "tag": "A PRIVATE HOME, SEEN FROM OUTSIDE"}},
        {"key": "s4", "say": "Day two. | The cliffs at nine.", "pause": 0.3, "amb": "town", "cut": True,
         "cap_b": "Day 2: the cliffs at nine.",
         "shot": {"kind": "app", "page": "cap/day2_full.png", "boxes": "cap/day2_boxes.json", "bg_clip": "tower", "bg_at": 20.0, "bg_x": 0.55,
                  "from": "cliffs+110", "to": "cliffs+110", "caption": "Day 2, the plan: cliffs first, then Doolin",
                  "rings": [["cliffs", 0.4, {"pad": 5}]]}},
        {"key": "s4b", "say": "Irish music | at seven.", "lead": 0.35, "pause": 0.3, "amb": "town", "cut": True, "breath": 0.15,
         "cap_b": "Irish music at seven.",
         "shot": {"kind": "app", "page": "cap/day2_full.png", "boxes": "cap/day2_boxes.json", "bg_clip": "tower", "bg_at": 20.0, "bg_x": 0.55,
                  "from": "cliffs+110", "to": "music+20", "move": 0.4, "caption": "Day 2, the plan: cliffs first, then Doolin",
                  "rings": [["music", 0.5, {"pad": 5}]]}},
        {"key": "s5", "say": "The cliffs were as big as they say.", "pause": 0.35, "amb": "wind", "cut": True,
         "cap_b": "The cliffs? As big as they say.",
         "shot": {"kind": "clip", "clip": "moher", "start": 18.0, "x": 0.57, "push": 0.04}},
        {"key": "s6", "say": "But the evening we talk about | was in Doolin.", "pause": 0.7, "amb": "wind", "cut": True,
         "cap_b": "The evening we talk about? Doolin.",
         "shot": {"kind": "clip", "clip": "tower", "start": 31.0, "x": 0.49, "push": 0.04}},
        {"key": "e", "say": "Plan yours free, at RoamGem dot com.", "pause": 1.2, "amb": "wind", "end": True,
         "shot": {"kind": "clip", "clip": "tower", "start": 42.0, "x": 0.44, "push": 0.04}},
    ],
}

if __name__ == "__main__":
    raw, clip = "/tmp/claude-0/rg_story17/moher_raw.mp4", "/tmp/claude-0/rg_story17/clips/moher.mp4"
    if not os.path.exists(clip):
        os.makedirs(os.path.dirname(clip), exist_ok=True)
        subprocess.run(["curl", "-sL", "-m", "300", "-o", raw, SPEC["clips"]["moher"]["file_url"]], check=True)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", "38", "-i", raw, "-t", "25", "-vf", LIFT, "-an", "-crf", "17", clip], check=True)
        os.remove(raw)
    what = tuple(a for a in sys.argv[1:] if a in ("a", "b")) or ("a", "b")
    Story(SPEC).run(what)
