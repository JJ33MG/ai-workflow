"""RoamGem STORY reel 6 (23 Dec, library RoamGem 44): "Ronda's bridge hangs over a 120-metre gorge. We saved it for last."
-- Seville -> Ronda through the white villages of the Sierra de Grazalema, told as one traveller's story (storykit.py says
why). The first RoamGem video in the south of Spain.

HOOKS (5; never one used before; the pick is the first thing heard and read, over moving Puente Nuevo footage from frame 0):
  1. "Ronda's bridge hangs over a 120-metre gorge. We saved it for last."   <- PICK: the famous bridge on screen from
     frame 0, a concrete number from the app (the plan's "120-metre gorge"), a person ("we") and an open question (why
     last? what came first?) that the plan answers.
  2. "Seville to Ronda is under two hours. Our plan left at eight and got there at five."
  3. "We almost drove straight from Seville to Ronda's bridge."
  4. "On the way to Ronda, our app sent us 1,357 metres up."
  5. "Everyone comes to Ronda for one bridge. Our day had two white villages first."
STORY: problem (the drive is under two hours, straight to the bridge) -> turn (RoamGem's day 1: 08:00 Zahara de la Sierra,
a white village above a turquoise reservoir; one gem on the way, the Puerto de las Palomas pass, 4.8 from 1,811 Google
reviewers; 13:00 lunch in Grazalema) -> payoff (17:00 Ronda: onto the Puente Nuevo, down into the gorge, the whole
bridge) -> soft close.

FACTS (all from RoamGem; trip planned on roamgem.com on 23 Dec as any visitor, no account, marked internal; page + API
read 23 Dec):
- Trip https://roamgem.com/trips/cmxzlg2gf004olo2c2m7l05tv (GET https://roamgem.com/api/trips/cmxzlg2gf004olo2c2m7l05tv;
  POST /api/trips/generate {Seville -> Ronda, 15-17 Jun 2027, budget 1000, 2 travellers, defaults}): "Seville to Ronda",
  car, 2 days; day 1 "Seville to Ronda", drive 128 km, 1 h 48 ("under two hours"); whole trip €50 (estimate).
- Day 1, 08:00 "Depart Seville and drive towards Ronda via A-375, stopping at Zahara de la Sierra viewpoint for sweeping
  reservoir and mountain views. / A stunning white hilltop village perched above a turquoise reservoir in the Sierra de
  Grazalema natural park." 13:00 "Stop at Grazalema village for lunch ...". 17:00 "Arrive in Ronda, park near the Alameda
  del Tajo and explore the Puente Nuevo bridge and old town at sunset. / Ronda's iconic 18th-century bridge spans a
  dramatic 120-metre gorge ...".
- Day 1 gem: "Puerto de Las Palomas (1357m)", Viewpoint · Rated 4.8 on Google; card "Real place, rated 4.8 by 1,811
  Google reviewers", CA-9104, Grazalema (a mountain pass on the road between Zahara and Grazalema).
- Not said: sunset (the Ronda footage is daylight), road numbers (the plan says A-375, the tips A-376), the detour km
  (the 128 km / 1 h 48 is the direct drive; the decoded route passes 3.4 km from Zahara, 5 km from the pass and 7.4 km
  from Grazalema, so the village stops are short detours the drive figure does not count).
- The story itself ("we", "we saved it for last") is the narrator's; no review, quote or person is invented as real.
FOOTAGE (Pexels License: free, commercial use, no attribution required; checked frame by frame that each shows the place):
- bridge_front: Pexels 17579228 "Puente Nuevo, Ronda, Spain Drone": the arches of the Puente Nuevo from the front.
- bridge_top: Pexels 17579231 (same series): straight down onto the deck of the Puente Nuevo over the gorge, people tiny.
- gorge: Pexels 17579229 (same series): down into El Tajo under the bridge, the waterfall and the path.
- bridge_side: Pexels 17579232 (same series): the whole bridge from the side with the town on top; a 9:16 crop cut the
  span in half, so it runs whole at 72% height (storykit clip "fit").
- motorway: Pexels 32853897 "Road Trip View Through a Car Window" (Shuttercraftsman), drive: Pexels 35585195 "Sunlit
  interior of a car steering wheel view" (khezez): anonymous road and car interior, never named or tagged as a place.
- Ambience: filtered noise made in storykit (no outside source). Music: Mixkit 963 (Mixkit Stock Music Free License).

  /tmp/claude-0/tts/bin/python productions/roamgem_reels/story6_seville_ronda.py [a|b]
Screens first: node productions/roamgem_reels/story_capture.cjs /tmp/claude-0/story/s6/cap productions/roamgem_reels/specs/story6_cap.json
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from storykit import Story  # noqa: E402

PX = "https://videos.pexels.com/video-files/{}/{}.mp4"
SPEC = {
    "slug": "story6_seville_ronda",
    "work": "/tmp/claude-0/story/s6",
    "trip": "https://roamgem.com/trips/cmxzlg2gf004olo2c2m7l05tv",
    "hooks": [
        "Ronda's bridge hangs over a 120-metre gorge. We saved it for last.",
        "Seville to Ronda is under two hours. Our plan left at eight and got there at five.",
        "We almost drove straight from Seville to Ronda's bridge.",
        "On the way to Ronda, our app sent us 1,357 metres up.",
        "Everyone comes to Ronda for one bridge. Our day had two white villages first.",
    ],
    "hook_pick": 0,
    "clips": {
        "bridge_front": {"file_url": PX.format(17579228, "17579228-hd_1920_1080_25fps")},
        "bridge_top": {"file_url": PX.format(17579231, "17579231-hd_1920_1080_25fps")},
        "gorge": {"file_url": PX.format(17579229, "17579229-hd_1920_1080_25fps")},
        "bridge_side": {"file_url": PX.format(17579232, "17579232-hd_1920_1080_25fps"), "fit": 0.72},  # whole span in frame
        "motorway": {"file_url": PX.format(32853897, "14002789_1440_2560_30fps"), "vertical": True},
        "drive": {"file_url": PX.format(35585195, "15079198_1080_1920_30fps"), "vertical": True},
    },
    "music": {"file": "963.mp3", "url": "https://assets.mixkit.co/music/963/963.mp3", "start": 0.0},
    # Kokoro's English reading -> the Spanish sound
    "phonemes": {"ɡɹˈæzeɪlmə": "ɡɹɑːθəlˈeɪmə"},
    "end_line": "Plan yours free",
    "b_max_lines": 2,  # B captions: at most two lines (Jarne's approved story style)
    "beats": [
        {"key": "h1", "say": "Ronda's bridge hangs over a hundred and twenty metre gorge.", "lead": 0.1, "pause": 0.3, "cut": True, "amb": "wind",
         "hook": [["Ronda's bridge hangs over a 120-metre gorge.", "white", "serif"]], "hook_secs": 99,
         "shot": {"kind": "clip", "clip": "bridge_front", "start": 0.0, "x": 0.5, "push": 0.03, "tag": "PUENTE NUEVO · RONDA"}},
        {"key": "h2", "say": "We saved it for last.", "lead": 0.05, "pause": 0.7, "cut": True, "amb": "wind",
         "hook": [["Ronda's bridge hangs over a 120-metre gorge.", "white", "serif"], ["We saved it for last.", "gold", "italic"]],
         "shot": {"kind": "clip", "follow": True, "push": 0.03, "tag": "PUENTE NUEVO · RONDA"}},
        {"key": "s1", "say": "From Seville, | it's under two hours.", "pause": 0.4, "amb": "road",
         "cap_b": "From Seville, it's under two hours.",
         "shot": {"kind": "clip", "clip": "motorway", "start": 0.5, "push": 0.04}},
        {"key": "s2", "say": "RoamGem's plan left at eight, | for a white village | above a turquoise lake.", "pause": 0.4, "amb": "road",
         "cap_b": "RoamGem's plan: at 8:00, a white village above a lake.",
         "shot": {"kind": "app", "page": "cap/day1_full.png", "boxes": "cap/day1_boxes.json", "bg_clip": "motorway", "bg_at": 3.0,
                  "from": "zahara+110", "to": "zahara+160", "move": 0.5, "caption": "Day 1 of our trip: Seville to Ronda",
                  "rings": [["zahara", 0.35, {"x": 30, "w": 300, "y": 4036, "h": 312}]]}},
        {"key": "s3", "say": "And one gem on the way. | A mountain pass, | rated four point eight on Google.", "pause": 0.5, "amb": "wind", "cut": True,
         "cap_b": "One gem: a mountain pass, 4.8 from 1,811 reviews.",
         "shot": {"kind": "app", "page": "cap/day1_full.png", "boxes": "cap/day1_boxes.json", "bg_clip": "motorway", "bg_at": 3.0,
                  "from": "cardGem+-150", "to": "cardGem+-60", "move": 0.6, "caption": "The gem it found, checked on Google",
                  "rings": [["cardRated", 0.3, {"pad": 3}]]}},
        {"key": "s4", "say": "At one, | lunch in Grazalema. | Then on to Ronda.", "pause": 0.5, "amb": "road",
         "cap_b": "Lunch in Grazalema, then on to Ronda.",
         "shot": {"kind": "clip", "clip": "drive", "start": 1.2, "push": 0.04}},
        {"key": "s5", "say": "At five, | we walked out onto the bridge.", "pause": 0.5, "amb": "town",
         "cap_b": "At five, we walked out onto the bridge.",
         "shot": {"kind": "clip", "clip": "bridge_top", "start": 0.5, "x": 0.5, "push": 0.04, "tag": "RONDA · SPAIN"}},
        {"key": "s6", "say": "And looked down, | a hundred and twenty metres, | into the gorge.", "pause": 0.6, "amb": "falls",
         "cap_b": "And looked 120 metres down, into the gorge.",
         "shot": {"kind": "clip", "clip": "gorge", "start": 0.0, "x": 0.3, "push": 0.05}},
        {"key": "s7", "say": "A white village, | a mountain pass, | and then this.", "pause": 0.9, "amb": "wind",
         "cap_b": "A village, a pass, and then this.",
         "shot": {"kind": "clip", "clip": "bridge_side", "start": 0.0, "x": 0.5, "push": 0.04, "tag": "PUENTE NUEVO · RONDA"}},
        {"key": "e", "say": "Plan yours free, at RoamGem dot com.", "pause": 1.4, "amb": "wind", "end": True,
         "shot": {"kind": "clip", "follow": True, "push": 0.04}},
    ],
}

if __name__ == "__main__":
    what = tuple(a for a in sys.argv[1:] if a in ("a", "b")) or ("a", "b")
    Story(SPEC).run(what)
