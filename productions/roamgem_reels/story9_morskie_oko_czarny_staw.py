"""RoamGem STORY reel 9 (23 Dec, RoamGem 47): "Morskie Oko was the plan. A five-star lake was the surprise."
-- Kraków -> Zakopane, day 2's hike to Morskie Oko and the gem RoamGem put on the same day, Czarny Staw under Rysy, told
as one traveller's story (storykit.py says why). Made for the library (autopost after the checks); never posted from here.

ROUTE PICKED BY THE FOOTAGE (23 Dec, three trips planned live on roamgem.com as a visitor, x-rg-internal: 1):
- Dublin -> Cliffs of Moher (cmxzmabrb00qnlo2cyaw59l6l): its two gems are "Longhill Dog Kennels & Cattery" (as nature,
  5.0 from 214) and "Lough Avalla Farm" (a farm): both should have been dropped by the gem filter (RoamGem bug). Not used.
- Copenhagen -> Møns Klint (cmxzmaahm00kelo2cr4fpfu3z): gems Fanefjord Church and Hundevængsfald, no Pexels video of
  either. Not used.
- Kraków -> Zakopane (cmxzmabgx00pulo2civ9eg24u): Pexels has Morskie Oko from the shore, from the trail above it and from
  a drone over Czarny Staw looking down on Morskie Oko (unmistakable: the two lakes, the hut at the far end); the plan's
  day 2 names the hike and the gem. USED.

HOOKS (5; none used before; the pick is the first thing heard and read, over the Morskie Oko shore from frame 0):
  1. "Morskie Oko was the plan. A five-star lake was the surprise."   <- PICK: the famous name in the first two words, a
     number from the app (5.0) held back as a question (which lake?), and a promise the payoff answers.
  2. "We hiked nine kilometres for Morskie Oko. Our app said: one more lake."
  3. "Kraków to the Tatras in under two hours. Then the best lake wasn't the famous one."
  4. "A lake rated 5.0 by over two thousand people, and we almost turned back before it."
  5. "Everyone photographs Morskie Oko. We photographed it from the next lake."
STORY: problem (the famous lake, 9 km on foot, the end of everyone's walk) -> turn (RoamGem's day 2: 09:00 the hike to
Morskie Oko, and one gem the same day: Czarny Staw under Rysy, 5.0 from 2,368 Google reviewers) -> payoff (the second
lake, with Morskie Oko below) -> soft close.

FACTS (all from RoamGem; trip planned on roamgem.com on 23 Dec 2026 as any visitor, no account, page + API read 23 Dec):
- Trip https://roamgem.com/trips/cmxzmabgx00pulo2civ9eg24u (GET https://roamgem.com/api/trips/cmxzmabgx00pulo2civ9eg24u;
  POST /api/trips/generate {Kraków, Poland -> Zakopane, Poland, 15-17 Jun 2027, own car, hotel, 2 travellers}):
  "Kraków to Zakopane", car, 2 days, 110 km; whole trip €121 (estimate: petrol €10, tolls €1, hotel night €110).
- Day 1 "Kraków to Zakopane": Drive 110 km, Time 1 h 48 (the page's stat boxes) -> spoken "an hour and forty-eight".
- Day 2 "A day in Zakopane": gem "Czarny Staw under Rysy", "Rated 5.0 on Google"; card "Real place, rated 5.0 by 2,368
  Google reviewers" -> spoken "rated five point zero" (the 2,368 shows in the ringed line). 09:00 "Hike to Morskie Oko Lake / Scenic 9 km trail through
  Tatra forest leads to stunning glacial lake surrounded by peaks."
- "With Morskie Oko below" is what the drone footage shows (Czarny Staw in front, Morskie Oko under it); the app itself
  says nothing about the trail between the lakes, so no distance or time for it is said.
- Not used: day 1 gem Hala Gąsienicowa (4.9 from 521), day 1 Kalwaria Zebrzydowska stop, day 2 Kościelisko Valley.
- The story itself ("we", "we kept climbing") is the narrator's; no review, quote or person is invented as real.
FOOTAGE (Pexels License: free, commercial use, no attribution required; checked frame by frame that each shows the place):
- shore: Pexels 37395438 "Serene Mountain Lake in Tatra Mountains" (file tags morskie-oko): Morskie Oko from its shore
  under the Mięguszowieckie walls.
- drive: Pexels 35585195 "Sunlit interior of a car steering wheel view" (khezez): anonymous car interior, no road or place.
- trail: Pexels 35576260 "Majestic mountain landscape overlooking a lake": Morskie Oko from the slope above, the hut at
  its far end (the view from the way up).
- above: Pexels 34072180 "Aerial View of Morskie Oko Lake in Poland" (Oleksandr Petroniuk): the drone starts over Czarny
  Staw (turquoise, in front) and looks down on Morskie Oko; shown whole at 74% height (storykit clip "fit").
- aerial: Pexels 39271041 "Breathtaking aerial view of mountain lake": Morskie Oko from above, clouds mirrored, the hut.
- Hikers in the shots are tiny and never shown as "us". Ambience: filtered noise made in storykit. Music: Mixkit 839
  (Mixkit Stock Music Free License).

  /tmp/claude-0/tts/bin/python productions/roamgem_reels/story9_morskie_oko_czarny_staw.py [a|b]
Screens first: node productions/roamgem_reels/story_capture.cjs /tmp/claude-0/story/s9/cap productions/roamgem_reels/specs/story9_cap.json
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from storykit import Story  # noqa: E402

PX = "https://videos.pexels.com/video-files/{}/{}.mp4"
SPEC = {
    "slug": "story9_morskie_oko_czarny_staw",
    "work": "/tmp/claude-0/story/s9",
    "trip": "https://roamgem.com/trips/cmxzmabgx00pulo2civ9eg24u",
    "hooks": [
        "Morskie Oko was the plan. A five-star lake was the surprise.",
        "We hiked nine kilometres for Morskie Oko. Our app said: one more lake.",
        "Kraków to the Tatras in under two hours. Then the best lake wasn't the famous one.",
        "A lake rated 5.0 by over two thousand people, and we almost turned back before it.",
        "Everyone photographs Morskie Oko. We photographed it from the next lake.",
    ],
    "hook_pick": 0,
    "clips": {
        "shore": {"file_url": PX.format(37395438, "15838028_2560_1440_60fps")},
        "drive": {"file_url": PX.format(35585195, "15079198_1080_1920_30fps"), "vertical": True},
        "trail": {"file_url": PX.format(35576260, "15075187_1080_1920_30fps"), "vertical": True},
        # both lakes are wider than a 9:16 crop: shown whole at 74% of the frame height (storykit "fit")
        "above": {"file_url": PX.format(34072180, "14451261_1920_1080_60fps"), "fit": 0.74},
        "aerial": {"file_url": PX.format(39271041, "16710119_1920_1080_60fps")},
    },
    "music": {"file": "839.mp3", "url": "https://assets.mixkit.co/music/839/839.mp3", "start": 0.0},
    # Kokoro's English reading -> the Polish sounds
    "phonemes": {"mˈɔːɹski ˈoʊkoʊ": "mˈɔɹskjɛ ˈɔkɔ", "zˈɑːɹni stˈɔː": "tʃˈɑːɹni stˈɑːf", "ɹˈaɪsi": "ɹˈɪsɪ",
                 "kɹˈækaʊ": "kɹˈɑːkuf", "zˈækəpˌeɪn": "zˌɑːkɔpˈɑːnɛ"},
    "end_line": "Plan yours free",
    "b_max_lines": 2,  # B captions: at most two lines (Jarne's approved story style)
    "beats": [
        {"key": "h1", "say": "Morskie Oko was the plan.", "lead": 0.1, "pause": 0.3, "cut": True, "amb": "wind",
         "hook": [["Morskie Oko was the plan.", "white", "serif"]], "hook_secs": 99,
         "shot": {"kind": "clip", "clip": "shore", "start": 6.0, "x": 0.5, "push": 0.03, "tag": "MORSKIE OKO · POLAND"}},
        {"key": "h2", "say": "A five-star lake was the surprise.", "lead": 0.05, "pause": 0.7, "cut": True, "amb": "wind",
         "hook": [["Morskie Oko was the plan.", "white", "serif"], ["A five-star lake was the surprise.", "gold", "italic"]],
         "shot": {"kind": "clip", "follow": True, "push": 0.03, "tag": "MORSKIE OKO · POLAND"}},
        {"key": "s1", "say": "We drove down from Kraków. | An hour and forty-eight minutes, | to the Tatras.", "pause": 0.4, "amb": "road",
         "cap_b": "Kraków to Zakopane: 1 h 48 by car.",
         "shot": {"kind": "clip", "clip": "drive", "start": 1.2, "push": 0.04}},
        {"key": "s2", "say": "Day two, in RoamGem's plan: | the nine-kilometre hike | to Morskie Oko.", "pause": 0.3, "amb": "wind",
         "cap_b": "Day 2: a 9 km hike to Morskie Oko.",
         "shot": {"kind": "app", "page": "cap/day2_full.png", "boxes": "cap/day2_boxes.json", "bg_clip": "shore", "bg_at": 6.0,
                  "from": "hike+-20", "to": "hike+60", "move": 0.5, "caption": "Day 2 of our trip: a day in Zakopane",
                  "rings": [["hike", 0.4, {"x": 22, "w": 316, "y": 3700, "h": 200}]]}},
        {"key": "s3", "say": "And one gem, that same day. | Czarny Staw, | rated five point zero.", "pause": 0.4, "amb": "wind", "cut": True,
         "cap_b": "One gem that day: Czarny Staw, rated 5.0.",
         "shot": {"kind": "app", "page": "cap/day2_full.png", "boxes": "cap/day2_boxes.json", "bg_clip": "shore", "bg_at": 6.0,
                  "from": "cardGem+-170", "to": "cardGem+-100", "move": 0.6, "caption": "The gem it found, checked on Google",
                  "rings": [["cardRated", 0.35, {"pad": 3}]]}},
        {"key": "s4", "say": "So at Morskie Oko, | we kept climbing.", "pause": 0.5, "amb": "wind",
         "cap_b": "So at Morskie Oko, we kept climbing.",
         "shot": {"kind": "clip", "clip": "trail", "start": 2.0, "push": 0.04}},
        {"key": "s5", "say": "And there it was. | Czarny Staw, | with Morskie Oko below.", "pause": 0.7, "amb": "wind",
         "cap_b": "Czarny Staw, with Morskie Oko below.",
         "shot": {"kind": "clip", "clip": "above", "start": 0.0, "x": 0.5, "push": 0.03, "tag": "CZARNY STAW · TATRAS"}},
        {"key": "s6", "say": "Everyone comes for the first lake. | We'll remember the second.", "pause": 0.8, "amb": "wind",
         "cap_b": "We'll remember the second lake.",
         "shot": {"kind": "clip", "clip": "aerial", "start": 0.0, "x": 0.55, "push": 0.04}},
        {"key": "e", "say": "Plan yours free, at RoamGem dot com.", "pause": 1.4, "amb": "wind", "end": True,
         "shot": {"kind": "clip", "follow": True, "push": 0.04}},
    ],
}

if __name__ == "__main__":
    what = tuple(a for a in sys.argv[1:] if a in ("a", "b")) or ("a", "b")
    Story(SPEC).run(what)
