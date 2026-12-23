"""RoamGem STORY reel 7 (23 Dec, RoamGem 45): "Our plan to the Verdon had one stop. It was a road."
-- Nice -> Moustiers-Sainte-Marie, the one gem on the day's drive is the Route des Crêtes above the Gorges du Verdon,
told as one traveller's story (storykit.py says why). Library only; nothing is posted from here.

HOOKS (5; never one used before; the pick is the first thing heard and read, over moving Verdon gorge footage from frame 0):
  1. "Our plan to the Verdon had one stop. It was a road."   <- PICK: a small riddle (a stop that is a road) the gem card
     answers, a person ("our plan"), a famous name in the first five words, and the gorge with a road on its slope on screen.
  2. "Everyone sees the Verdon from the lake. We saw it from the edge."
  3. "Nice to Moustiers is two hours eighteen. One road on the way made the day."
  4. "We almost drove past the edge of the Verdon gorge."
  5. "Our app's only gem between Nice and the Verdon was a road."
STORY: problem (two hours from Nice, straight to the hotel) -> turn (RoamGem's day 1 drive had one gem: the Route des
Crêtes, 4.9 from 802 Google reviewers) -> payoff (the gorge and its turquoise river from above, then the lake it runs
into) -> soft close.

FACTS (all from RoamGem; trip planned on roamgem.com on 23 Dec as any visitor, no account, page + API read 23 Dec):
- Trip https://roamgem.com/trips/cmxzlg7gy00dtlo2cu6epqizn (GET https://roamgem.com/api/trips/cmxzlg7gy00dtlo2cu6epqizn;
  POST /api/trips/generate {Nice -> Gorges du Verdon, 15-17 Jun 2027, own car, hotel, 2 travellers, budget 1500}, header
  x-rg-internal: 1): "Nice to Moustiers-Sainte-Marie", car, 2 days, 145 km; whole trip €137 (estimate), 8 checked gems.
- Day 1 "The drive 145 km · 2 h 18": Start Nice -> Gem "Route des Crêtes, Rated 4.9 on Google" -> Tonight
  Moustiers-Sainte-Marie (chip "1 gem"). Gem card: "Route des Crêtes", "Real place, rated 4.9 by 802 Google reviewers",
  "D23, La Palud-sur-Verdon" (API: category other, 43.778, 6.370).
- Day 1 plan 08:00 "Depart Nice and drive northwest through Provence via RN202 along the Var river valley", 18:00 "Arrive
  in Moustiers-Sainte-Marie". Highlights include "Lac de Sainte-Croix turquoise waters and paddle boats" and "Verdon Gorge
  scenic Route des Crêtes viewpoints" (the payoff lines: everyone else at the lake, we on the rim road).
- Not said: the day-2 plan line "Drive the Route des Crêtes and visit Lac de Sainte-Croix" (the page puts the gem on day 1;
  the video follows the day-1 timeline only), drive times on the rim road, heights, the €7 toll-free saving.
- The story itself ("we", "we drove it") is the narrator's; no review, quote or person is invented as real.
FOOTAGE (Pexels License: free, commercial use, no attribution required; checked frame by frame that each shows the place):
- gorge: Pexels 41322918 "Aerial View of Verdon Gorge in Provence" (Marcel R.; file named gorges-lac-de-sainte-croix-river-
  verdon): the turquoise Verdon between white limestone walls, a road winding along the slope; tagged "GORGES DU VERDON".
  The road in it is never named as the Route des Crêtes (not verifiable).
- lake: Pexels 41322924 "Stunning Aerial View of Lac de Sainte-Croix" (Marcel R.): the village of Sainte-Croix-du-Verdon
  on its hill over the turquoise lake.
- drive: Pexels 35585195 "Sunlit interior of a car steering wheel view" (khezez): anonymous car interior, no road or place.
- Ambience: filtered noise made in storykit (no outside source). Music: Mixkit 614 (Mixkit Stock Music Free License).

  /tmp/claude-0/tts/bin/python productions/roamgem_reels/story7_verdon_route_des_cretes.py [a|b]
Screens first: node productions/roamgem_reels/story_capture.cjs /tmp/claude-0/story/s7/cap productions/roamgem_reels/specs/story7_cap.json
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from storykit import Story  # noqa: E402

PX = "https://videos.pexels.com/video-files/{}/{}.mp4"
SPEC = {
    "slug": "story7_verdon_route_des_cretes",
    "work": "/tmp/claude-0/story/s7",
    "trip": "https://roamgem.com/trips/cmxzlg7gy00dtlo2cu6epqizn",
    "hooks": [
        "Our plan to the Verdon had one stop. It was a road.",
        "Everyone sees the Verdon from the lake. We saw it from the edge.",
        "Nice to Moustiers is two hours eighteen. One road on the way made the day.",
        "We almost drove past the edge of the Verdon gorge.",
        "Our app's only gem between Nice and the Verdon was a road.",
    ],
    "hook_pick": 0,
    "clips": {
        "gorge": {"file_url": PX.format(41322918, "17711767_3840_2160_30fps")},
        "lake": {"file_url": PX.format(41322924, "17711794_3840_2160_30fps")},
        "drive": {"file_url": PX.format(35585195, "15079198_1080_1920_30fps"), "vertical": True},
    },
    "music": {"file": "614.mp3", "url": "https://assets.mixkit.co/music/614/614.mp3", "start": 0.0},
    # Kokoro's English reading -> the French sounds
    "phonemes": {"vˈɜːdən": "vɛɹdˈɔn", "nˈaɪs": "nˈiːs", "mˈaʊstɪɹz": "muːstjˈeɪ", "ɹˈaʊt dˈɛs kɹˈɛɹts": "ɹˈuːt deɪ kɹˈɛt"},
    "end_line": "Plan yours free",
    "b_max_lines": 2,  # B captions: at most two lines (Jarne's approved story style)
    "beats": [
        {"key": "h1", "say": "Our plan to the Verdon had one stop.", "lead": 0.1, "pause": 0.3, "cut": True, "amb": "wind",
         "hook": [["Our plan to the Verdon had one stop.", "white", "serif"]], "hook_secs": 99,
         "shot": {"kind": "clip", "clip": "gorge", "start": 0.0, "x": 0.45, "push": 0.03, "tag": "GORGES DU VERDON · FRANCE"}},
        {"key": "h2", "say": "It was a road.", "lead": 0.05, "pause": 0.8, "cut": True, "amb": "wind",
         "hook": [["Our plan to the Verdon had one stop.", "white", "serif"], ["It was a road.", "gold", "italic"]],
         "shot": {"kind": "clip", "follow": True, "push": 0.03, "tag": "GORGES DU VERDON · FRANCE"}},
        {"key": "s1", "say": "We were driving from Nice to Moustiers. | Two hours, | straight to the hotel.", "pause": 0.4, "amb": "road",
         "cap_b": "Nice to Moustiers. Straight to the hotel.",
         "shot": {"kind": "clip", "clip": "drive", "start": 1.2, "push": 0.04}},
        {"key": "s2", "say": "But RoamGem's plan had one gem | on the way.", "pause": 0.4, "amb": "road",
         "cap_b": "RoamGem's plan had one gem on the way.",
         "shot": {"kind": "app", "page": "cap/day1_full.png", "boxes": "cap/day1_boxes.json", "bg_clip": "gorge", "bg_at": 6.0,
                  "from": "tlGem+-150", "to": "tlGem+-10", "move": 0.5, "caption": "Day 1 of our trip: Nice to Moustiers",
                  "rings": [["tlGem", 0.5, {"x": 22, "w": 316, "y": 2305, "h": 62, "pad": 10}]]}},
        {"key": "s3", "say": "The Route des Crêtes. | Rated four point nine, | by over eight hundred people on Google.", "pause": 0.5, "amb": "wind", "cut": True,
         "cap_b": "Rated 4.9 by 802 people on Google.",
         "shot": {"kind": "app", "page": "cap/day1_full.png", "boxes": "cap/day1_boxes.json", "bg_clip": "gorge", "bg_at": 6.0,
                  "from": "cardGem+-150", "to": "cardGem+-90", "move": 0.6, "caption": "The gem it found, checked on Google",
                  "rings": [["cardRated", 0.3, {"pad": 3}]]}},
        {"key": "s4", "say": "So we turned off, | and drove it.", "pause": 0.5, "amb": "road",
         "cap_b": "So we turned off and drove it.",
         "shot": {"kind": "clip", "clip": "drive", "start": 7.0, "push": 0.04}},
        {"key": "s5", "say": "And there it was. | The river, | far below us.", "pause": 0.9, "amb": "wind",
         "cap_b": "And there it was. The river, far below.",
         "shot": {"kind": "clip", "clip": "gorge", "start": 5.5, "x": 0.5, "push": 0.05, "tag": "GORGES DU VERDON · FRANCE"}},
        {"key": "s6", "say": "Everyone else saw it from the lake. | We saw where it comes from.", "pause": 0.8, "amb": "wind",
         "cap_b": "They had the lake. We had the river.",
         "shot": {"kind": "clip", "clip": "lake", "start": 2.0, "x": 0.55, "push": 0.05, "tag": "LAC DE SAINTE-CROIX · VERDON"}},
        {"key": "e", "say": "Plan yours free, at RoamGem dot com.", "pause": 1.4, "amb": "wind", "end": True,
         "shot": {"kind": "clip", "follow": True, "push": 0.04}},
    ],
}

if __name__ == "__main__":
    what = tuple(a for a in sys.argv[1:] if a in ("a", "b")) or ("a", "b")
    Story(SPEC).run(what)
