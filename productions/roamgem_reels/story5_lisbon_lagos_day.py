"""RoamGem STORY reel 5 (22 Dec, for the paid Meta test): "Lisbon to Lagos is three hours of motorway. We made it a whole day."
-- a coastal route with a "where we stopped" story, told as one traveller's story (storykit.py says why).
Not uploaded, not in the library: for Jarne's yes before the campaign (CLAUDE.md "Ad videos first").

HOOKS (5; never one used before; the pick is the first thing heard and read, over moving Lagos cliff footage from frame 0):
  1. "Lisbon to Lagos is three hours of motorway. We made it a whole day."   <- PICK: a route people actually drive, a
     concrete number from the app (3 h 00), a person, and a promise (what filled the day?) the stops answer.
  2. "The best part of Lisbon to Lagos wasn't Lagos."
  3. "We almost drove Lisbon to Lagos without stopping once."
  4. "Three hundred kilometres, one road, no stops. That was our plan for the Algarve."
  5. "Our app turned a three-hour drive into the best day of the trip."
STORY: problem (303 km of motorway, straight down) -> turn (RoamGem's day 1: 13:00 three road stops, the last Silves'
red sandstone castle; one gem at the end: the Ponta da Piedade boardwalk, 4.9 from 138 Google reviewers) -> payoff (the
cliffs and sea stacks of Lagos in the evening light) -> soft close.

FACTS (all from RoamGem; trip planned on roamgem.com on 22 Dec as any visitor, no account, page + API read 22 Dec):
- Trip https://roamgem.com/trips/cmxz19fiz0072b39sa82qn7yb (GET https://roamgem.com/api/trips/cmxz19fiz0072b39sa82qn7yb;
  POST /api/trips/generate {Lisbon -> Lagos, 15-17 Jun 2027, car, hotel, 2 travellers}): "Lisbon to Lagos", car, 2 days;
  day 1 "Lisbon to Lagos", drive 303 km, 3 h 00; 08:00 "Depart Lisbon and drive south on A2 motorway towards the Algarve".
- Day 1, 13:00 "Road gem stops: Alcácer do Sal viewpoint, Grândola cork oak forests, Silves medieval castle detour /
  ... then detour briefly to Silves' striking red sandstone castle." 18:00 "... enjoy sunset views over the Atlantic".
  Trip highlight: "Ponta da Piedade sea-stack cliffs at golden hour".
- Day 1 gem: "Ponta de Piedade Boardwalk Endpoint", Hike · Rated 4.9 on Google; card "Real place, rated 4.9 by 138
  Google reviewers" (the app's own spelling "de"; the video says the place's name, Ponta da Piedade). The card's photo
  is credited on the page itself ("Photo: Arne Müseler, CC BY-SA 3.0 de, Wikimedia Commons").
- "Then the sun went down over the Atlantic": the plan's 18:00 line "enjoy sunset views over the Atlantic".
- The page also shows "Skip the toll roads and save about €21 / About 50 min longer, 6 km more." (not used in this video).
- The story itself ("we", "the best day of the trip") is the narrator's; no review, quote or person is invented as real.
FOOTAGE (Pexels License: free, commercial use, no attribution required; checked frame by frame):
- lagos_a: Pexels 27535923 "Lagos Portugal" (A.S. Kacar), location Lagos, Portugal: the cliffs and sea stacks of the
  Lagos coast, later the sun over the bay; tagged only "LAGOS · PORTUGAL".
- motorway: Pexels 32853897 "Road Trip View Through a Car Window" (Shuttercraftsman): an anonymous motorway and plain,
  no sign or landmark, never tagged or named as the A2.
- silves: Pexels 30518131 "Scenic Aerial View of Silves Castle, Portugal" (mirthe diender): the red walls of the castle
  and the cathedral of Silves; a 9:16 crop cut the castle off, so it runs whole at 72% height (storykit clip "fit").
- piedade_a: Pexels 41326220 "Stunning Aerial View of Ponta da Piedade Cliffs" (Marcel R.), location Ponta da Piedade:
  the arches and turquoise coves from above.
- Ambience: filtered noise made in storykit (no outside source). Music: Mixkit 871 (Mixkit Stock Music Free License).

  /tmp/claude-0/tts/bin/python productions/roamgem_reels/story5_lisbon_lagos_day.py [a|b]
Screens first: node productions/roamgem_reels/story_capture.cjs /tmp/claude-0/story/s5/cap productions/roamgem_reels/specs/story5_cap.json
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from storykit import Story  # noqa: E402

PX = "https://videos.pexels.com/video-files/{}/{}.mp4"
SPEC = {
    "slug": "story5_lisbon_lagos_day",
    "work": "/tmp/claude-0/story/s5",
    "trip": "https://roamgem.com/trips/cmxz19fiz0072b39sa82qn7yb",
    "hooks": [
        "Lisbon to Lagos is three hours of motorway. We made it a whole day.",
        "The best part of Lisbon to Lagos wasn't Lagos.",
        "We almost drove Lisbon to Lagos without stopping once.",
        "Three hundred kilometres, one road, no stops. That was our plan for the Algarve.",
        "Our app turned a three-hour drive into the best day of the trip.",
    ],
    "hook_pick": 0,
    "clips": {
        "lagos_a": {"file_url": PX.format(27535923, "12162196_2560_1440_30fps")},
        "motorway": {"file_url": PX.format(32853897, "14002789_1440_2560_30fps"), "vertical": True},
        "silves": {"file_url": PX.format(30518131, "13075690_1920_1080_30fps"), "fit": 0.72},  # whole castle in frame
        "piedade_a": {"file_url": PX.format(41326220, "17713520_2560_1440_30fps")},
    },
    "music": {"file": "871.mp3", "url": "https://assets.mixkit.co/music/871/871.mp3", "start": 0.0},
    # Kokoro's English reading -> the Portuguese sounds
    "phonemes": {"lˈeɪɡɑːs": "lˈɑːɡuʃ", "sˈɪlvz": "sˈiːlvəʃ", "pˈɔntə dˈɑː pˈiːdeɪd": "pˈoʊntə də pjɛdˈɑːdə"},
    "end_line": "Plan yours free",
    "b_max_lines": 2,  # B captions: at most two lines (Jarne's approved story style)
    "beats": [
        {"key": "h1", "say": "Lisbon to Lagos is three hours of motorway.", "lead": 0.1, "pause": 0.3, "cut": True, "amb": "wind",
         "hook": [["Lisbon to Lagos is 3 hours of motorway.", "white", "serif"]], "hook_secs": 99,
         "shot": {"kind": "clip", "clip": "lagos_a", "start": 22.0, "x": 0.45, "push": 0.03, "tag": "LAGOS · PORTUGAL"}},
        {"key": "h2", "say": "We made it a whole day.", "lead": 0.05, "pause": 0.7, "cut": True, "amb": "wind",
         "hook": [["Lisbon to Lagos is 3 hours of motorway.", "white", "serif"], ["We made it a whole day.", "gold", "italic"]],
         "shot": {"kind": "clip", "follow": True, "push": 0.03, "tag": "LAGOS · PORTUGAL"}},
        {"key": "s1", "say": "We were going to drive it straight. | Three hundred kilometres, | one road.", "pause": 0.4, "amb": "road",
         "cap_b": "We were going to drive it straight.",
         "shot": {"kind": "clip", "clip": "motorway", "start": 0.5, "push": 0.04}},
        {"key": "s2", "say": "Then we saw RoamGem's plan. | At one o'clock, | three stops on the way.", "pause": 0.4, "amb": "road",
         "cap_b": "RoamGem's plan: at 13:00, three stops.",
         "shot": {"kind": "app", "page": "cap/day1_full.png", "boxes": "cap/day1_boxes.json", "bg_clip": "motorway", "bg_at": 3.0,
                  "from": "stops+-60", "to": "stops+30", "move": 0.5, "caption": "Day 1 of our trip: Lisbon to Lagos",
                  "rings": [["stops", 0.35, {"x": 28, "w": 300, "y": 4436, "h": 140}]]}},
        {"key": "s3", "say": "The last one, | a red sandstone castle, | in Silves.", "pause": 0.6, "amb": "town",
         "cap_b": "A red sandstone castle in Silves.",
         "shot": {"kind": "clip", "clip": "silves", "start": 8.0, "x": 0.3, "push": 0.04, "tag": "SILVES · PORTUGAL"}},
        {"key": "s4", "say": "And one gem at the end of the road. | Ponta da Piedade, | rated four point nine.", "pause": 0.4, "amb": "town",
         "cap_b": "One gem at the end: Ponta da Piedade, 4.9.",
         "shot": {"kind": "app", "page": "cap/day1_full.png", "boxes": "cap/day1_boxes.json", "bg_clip": "silves", "bg_at": 3.0,
                  "from": "cardGem+-150", "to": "cardGem+-40", "move": 0.6, "caption": "The gem it found, checked on Google",
                  "rings": [["cardRated", 0.3, {"pad": 3}]]}},
        {"key": "s5", "say": "We walked the boardwalk | right to the end.", "pause": 0.9, "amb": "wind",
         "cap_b": "We walked the boardwalk to the end.",
         "shot": {"kind": "clip", "clip": "piedade_a", "start": 0.0, "x": 0.4, "push": 0.05, "tag": "PONTA DA PIEDADE · LAGOS"}},
        {"key": "s6", "say": "Then the sun went down | over the Atlantic.", "pause": 0.8, "amb": "wind",
         "cap_b": "Then the sun went down on the Atlantic.",
         "shot": {"kind": "clip", "clip": "lagos_a", "start": 50.0, "x": 0.5, "push": 0.05}},
        {"key": "e", "say": "Plan yours free, at RoamGem dot com.", "pause": 1.4, "amb": "wind", "end": True,
         "shot": {"kind": "clip", "follow": True, "push": 0.04}},
    ],
}

if __name__ == "__main__":
    what = tuple(a for a in sys.argv[1:] if a in ("a", "b")) or ("a", "b")
    Story(SPEC).run(what)
