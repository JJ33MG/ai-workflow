"""RoamGem STORY pilot 2 (22 Dec): "Skipping the tolls to Split saved us about €27. That wasn't the best part." -- skip the
tolls / where to stop, told as one traveller's story (storykit.py says why). Not uploaded, not in the library: a pilot.

HOOKS (5; the pick is the first thing heard and read, over moving footage of Split's seafront from frame 0):
  1. "Skipping the tolls to Split saved us about €27. That wasn't the best part."   <- PICK: a person, a concrete number
     from the app, and an open promise (what was better?) that keeps people watching to the Plitvice payoff.
  2. "Zagreb to Split: the road without tolls was 35 km shorter."  (strong, but it was RoamGem 41's hook yesterday)
  3. "The motorway to Split is faster. We're glad we didn't take it."
  4. "We let an app choose our road to Split. It picked the old one."
  5. "Halfway to Split, our app said: sleep at Plitvice."
STORY: problem (the toll motorway to Split) -> turn (RoamGem shows a second road, no tolls, and puts the first night at
Plitvice with a note: walk the upper lakes at dusk) -> payoff (the falls, just us and the water) -> soft close.

FACTS (all from RoamGem; trip planned on roamgem.com on 21 Dec as a visitor, page and API read live 22 Dec):
- Trip https://roamgem.com/trips/cmxxgbyzl0004jjh8e0vmgscx (GET https://roamgem.com/api/trips/cmxxgbyzl0004jjh8e0vmgscx):
  "Zagreb to Split", car, 3 days, 394 km; stops Zagreb, Plitvice Lakes, Split.
- The page's toll chip (shown to any visitor): "Skip the toll roads and save about €27 / About 50 min longer."
  (costs.cheaper: tollFree true, saves 27, extraHours 0.9, extraKm -35). "35 km shorter": planner.alt legs 135 + 224 =
  359 km against planner.legs 132 + 262 = 394 km. Spoken "about twenty-seven euros", "about fifty minutes".
- Day 1 "Zagreb to Plitvice Lakes", Tonight: Plitvice Lakes; The day, 16:00 "Arrive and explore Plitvice Lakes upper lakes
  trail: Walk the quieter upper lakes loop at dusk when day-trippers have left for stunning light on the waterfalls."
- Switching the trip itself to the toll-free road is a Plus/Trip pass feature (the chip says so); the video only says
  RoamGem "showed us" the road, which the free page does.
- The story itself ("we did", "just us and the water") is the narrator's; no review, quote or person is invented as real.
FOOTAGE (Pexels License: free, commercial use, no attribution required; checked frame by frame):
- split: Pexels 37964350 "Aerial view of Split's scenic seafront at sunset" (Roger Holzberg), location Split, Croatia.
- drive: Pexels 27374367 "A person driving a car with their hands on the steering wheel" (Furkan Elveren): anonymous
  hands and dashboard, zoomed in so the badge on the wheel stays out of frame; no road or place recognisable.
- plitvice_a: Pexels 32322139 "Stunning turquoise waterfall at Plitvice Lakes"; plitvice_b: Pexels 32321347 "Breathtaking
  waterfall at Plitvice Lakes National Park" (both Dejana Popovici), location Plitvice Lakes, Croatia.
- Ambience: filtered noise made in storykit (no outside source). Music: Mixkit 676 (Mixkit Stock Music Free License).

  /tmp/claude-0/tts/bin/python productions/roamgem_reels/story2_split_old_road.py [a|b]
Screens first: node productions/roamgem_reels/story_capture.cjs /tmp/claude-0/story/s2/cap productions/roamgem_reels/specs/story2_cap.json
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from storykit import Story  # noqa: E402

PX = "https://videos.pexels.com/video-files/{}/{}.mp4"
SPEC = {
    "slug": "story2_split_old_road",
    "work": "/tmp/claude-0/story/s2",
    "trip": "https://roamgem.com/trips/cmxxgbyzl0004jjh8e0vmgscx",
    "hooks": [
        "Skipping the tolls to Split saved us about €27. That wasn't the best part.",
        "Zagreb to Split: the road without tolls was 35 km shorter.",
        "The motorway to Split is faster. We're glad we didn't take it.",
        "We let an app choose our road to Split. It picked the old one.",
        "Halfway to Split, our app said: sleep at Plitvice.",
    ],
    "hook_pick": 0,
    "clips": {
        "split": {"file_url": PX.format(37964350, "16109318_2560_1440_30fps")},
        "drive": {"file_url": PX.format(27374367, "12127399_1440_2560_30fps"), "vertical": True},
        "plitvice_a": {"file_url": PX.format(32322139, "13786933_2560_1440_30fps")},
        "plitvice_b": {"file_url": PX.format(32321347, "13786532_2560_1440_30fps")},
    },
    "music": {"file": "676.mp3", "url": "https://assets.mixkit.co/music/676/676.mp3", "start": 0.0},
    # Kokoro's English reading -> the Croatian sounds (as in pilot2_voice.py)
    "phonemes": {"plˈɪtvɪs": "plˈɪtviːtsɛ"},
    "end_line": "Plan yours free",
    "beats": [
        {"key": "h1", "say": "Skipping the tolls to Split saved us about twenty-seven euros.", "lead": 0.1, "pause": 0.35, "cut": True, "amb": "town",
         "hook": [["Skipping the tolls to Split saved us about €27.", "white", "serif"]], "hook_secs": 99,
         "shot": {"kind": "clip", "clip": "split", "start": 0.0, "x": 0.45, "push": 0.03, "tag": "SPLIT · CROATIA"}},
        {"key": "h2", "say": "That wasn't the best part.", "lead": 0.05, "pause": 0.7, "cut": True, "amb": "town",
         "hook": [["Skipping the tolls to Split saved us about €27.", "white", "serif"], ["That wasn't the best part.", "gold", "italic"]],
         "shot": {"kind": "clip", "follow": True, "push": 0.03, "tag": "SPLIT · CROATIA"}},
        {"key": "s1", "say": "We were planning Zagreb to Split, | and RoamGem showed us a second road.", "pause": 0.5, "cap_b": "Planning Zagreb to Split, RoamGem showed us a second road.", "amb": "road",
         "shot": {"kind": "clip", "clip": "drive", "start": 0.5, "zoom0": 1.75, "cy": 0.22, "push": 0.04}},
        {"key": "s2", "say": "No tolls. | About fifty minutes slower. | And thirty-five kilometres shorter.", "pause": 0.5, "amb": "road",
         "cap_b": "No tolls. About 50 minutes slower. And 35 km shorter.",
         "shot": {"kind": "app", "page": "cap/day1_full.png", "boxes": "cap/day1_boxes.json", "bg_clip": "drive", "bg_at": 3.0,
                  "from": "chip+40", "to": "chip+70", "move": 0.5, "caption": "Our trip page: the toll-free road",
                  "rings": [["chip", 0.15, {"x": 20, "w": 320, "y": 397, "h": 168, "pad": 4, "color": [255, 255, 255]}]]}},
        {"key": "s3", "say": "It put our first night at Plitvice.", "pause": 0.4, "amb": "road",
         "shot": {"kind": "app", "page": "cap/day1_full.png", "boxes": "cap/day1_boxes.json", "bg_clip": "drive", "bg_at": 3.0,
                  "from": "daytitle+150", "to": "tonight+-120", "move": 0.5, "caption": "Day 1: Zagreb to Plitvice Lakes",
                  "rings": [["tonight", 0.55, {"w": 300, "y": 2388, "h": 32}]]}},
        {"key": "s4", "say": "With one note: | walk the upper lakes at dusk, | when the day-trippers have left.", "pause": 0.6, "amb": "road",
         "cap_b": "Its note: the upper lakes at dusk, when day-trippers have left.",
         "shot": {"kind": "app", "page": "cap/day1_full.png", "boxes": "cap/day1_boxes.json", "bg_clip": "drive", "bg_at": 3.0,
                  "from": "arrive+-60", "to": "arrive+20", "move": 0.5, "caption": "Day 1, 16:00, in our plan",
                  "rings": [["dusk", 0.3, {"x": 122, "w": 210}]]}},
        {"key": "s5", "say": "So we did.", "pause": 1.2, "amb": "falls",
         "shot": {"kind": "clip", "clip": "plitvice_a", "start": 0.5, "x": 0.5, "push": 0.05, "tag": "PLITVICE LAKES · CROATIA"}},
        {"key": "s6", "say": "And for a while, | it was just us, | and the water.", "pause": 1.0, "amb": "falls",
         "shot": {"kind": "clip", "clip": "plitvice_b", "start": 1.0, "x": 0.2, "push": 0.05}},
        {"key": "s7", "say": "Split could wait one more day.", "pause": 0.6, "amb": "town",
         "shot": {"kind": "clip", "clip": "split", "start": 8.0, "x": 0.55, "push": 0.04}},
        {"key": "e", "say": "Plan yours free, at RoamGem dot com.", "pause": 1.4, "amb": "town", "end": True,
         "shot": {"kind": "clip", "follow": True, "push": 0.04}},
    ],
}

if __name__ == "__main__":
    what = tuple(a for a in sys.argv[1:] if a in ("a", "b")) or ("a", "b")
    Story(SPEC).run(what)
