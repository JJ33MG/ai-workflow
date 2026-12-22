"""RoamGem STORY reel 4 (22 Dec, for the paid Meta test): "We skipped the vignette to the Dolomites. It cost us forty minutes."
-- an Alpine road day with the vignette/toll choice, told as one traveller's story (storykit.py says why).
Not uploaded, not in the library: for Jarne's yes before the campaign (CLAUDE.md "Ad videos first").

HOOKS (5; never one used before; the pick is the first thing heard and read, over moving Seceda footage from frame 0):
  1. "We skipped the vignette to the Dolomites. It cost us forty minutes."   <- PICK: a person, a choice every Alpine
     driver knows (the vignette), a concrete number from the app, and an open question (was it worth it?) that the
     Seceda payoff answers.
  2. "Munich to the Dolomites with no vignette and no tolls."
  3. "Our app found the road to the Dolomites that the motorway skips."
  4. "Forty minutes slower, about €9 cheaper, and the drive we still talk about."
  5. "The Austrian vignette is €13. Our road to the Dolomites didn't need one."
STORY: problem (the fast way: Austrian vignette and motorway tolls) -> turn (RoamGem shows a toll-free road, about €9
less, about 40 min longer; day 3 of the plan: 09:00 Seceda) -> payoff (the Seceda ridge) -> soft close.

FACTS (all from RoamGem; trip planned on roamgem.com on 22 Dec as any visitor, no account, page + API read 22 Dec):
- Trip https://roamgem.com/trips/cmxz1n6hf00wyb39s6rgpbxe9 (GET https://roamgem.com/api/trips/cmxz1n6hf00wyb39s6rgpbxe9;
  POST /api/trips/generate {Munich -> Ortisei, 15-18 Jun 2027, car, hotel, 2 travellers}): "Munich to Ortisei", car,
  3 days, 277 km; stops Munich, Innsbruck, Ortisei.
- The page's toll chip (any visitor): "Skip the toll roads and save about €9 / About 40 min longer." (costs.cheaper:
  tollFree true, saves 9, extraHours 0.7, extraKm -13). Day 1 costs: "Austrian 10-day vignette €13" (12.80); day 2
  costs: tolls €6.60 (API costs.legs[1].tolls).
- The toll-free road (planner.alt.route, decoded, checked against the towns' coordinates): day 1 Munich - Garmisch -
  Mittenwald (0.8 km) - Seefeld (0.7 km) - Zirl - Innsbruck; day 2 over the Brenner pass itself (0.2 km) on the old road.
  The fast road (planner.route) goes by Kufstein and the motorway. Switching the trip to it is Plus/Trip pass; the video
  says RoamGem "showed us" the other way (the chip) and "we took" it (the narrator's story).
- Day 3, "The day", 09:00 "Hike to Seceda Ridge / Take the Seceda gondola up to dramatic Dolomite ridgelines with
  sweeping valley views."
- The story itself ("we", "we'd take that road again") is the narrator's; no review, quote or person is invented as real.
FOOTAGE (Pexels License: free, commercial use, no attribution required; checked frame by frame):
- seceda_a: Pexels 32070064, seceda_b: Pexels 32070087, seceda_c: Pexels 32070073 (all Rui Veiga), location Seceda,
  Dolomites: the Fermeda/Odle towers and the tilted Seceda meadow, unmistakable. Hikers far away and unrecognisable.
- drive: Pexels 5520046 "Hands Of A Man On The Steering Wheel" (Pavel Danilyuk); drive2: Pexels 27374367 (Furkan
  Elveren), zoomed so the badge stays out: anonymous car interiors, no road or place passed off as a named one.
- Ambience: filtered noise made in storykit (no outside source). Music: Mixkit 184 (Mixkit Stock Music Free License).

  /tmp/claude-0/tts/bin/python productions/roamgem_reels/story4_dolomites_no_vignette.py [a|b]
Screens first: node productions/roamgem_reels/story_capture.cjs /tmp/claude-0/story/s4/cap productions/roamgem_reels/specs/story4_cap.json
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from storykit import Story  # noqa: E402

PX = "https://videos.pexels.com/video-files/{}/{}.mp4"
SPEC = {
    "slug": "story4_dolomites_no_vignette",
    "work": "/tmp/claude-0/story/s4",
    "trip": "https://roamgem.com/trips/cmxz1n6hf00wyb39s6rgpbxe9",
    "hooks": [
        "We skipped the vignette to the Dolomites. It cost us forty minutes.",
        "Munich to the Dolomites with no vignette and no tolls.",
        "Our app found the road to the Dolomites that the motorway skips.",
        "Forty minutes slower, about €9 cheaper, and the drive we still talk about.",
        "The Austrian vignette is €13. Our road to the Dolomites didn't need one.",
    ],
    "hook_pick": 0,
    "clips": {
        "seceda_a": {"file_url": PX.format(32070064, "13670372_2560_1440_25fps")},
        "seceda_b": {"file_url": PX.format(32070087, "13670680_2560_1440_25fps")},
        "seceda_c": {"file_url": PX.format(32070073, "13670384_2560_1440_25fps")},
        "drive": {"file_url": PX.format(5520046, "5520046-hd_1080_1920_30fps"), "vertical": True},
        "drive2": {"file_url": PX.format(27374367, "12127399_1440_2560_30fps"), "vertical": True},
    },
    "music": {"file": "184.mp3", "url": "https://assets.mixkit.co/music/184/184.mp3", "start": 0.0},
    # Kokoro's English reading -> the German / Ladin-Italian sounds
    "phonemes": {"mˈɪtɛnwəld": "mˈɪtənvɑːlt", "sˈiːfɛld": "zˈeɪfɛlt", "ˈɔːɹɾaɪsˌaɪ": "ɔːɹtiːzˈeɪ", "sˈɛsɛdə": "sɛtʃˈeɪdə"},
    "end_line": "Plan yours free",
    "b_max_lines": 2,  # B captions: at most two lines (Jarne's approved story style)
    "beats": [
        {"key": "h1", "say": "We skipped the vignette to the Dolomites.", "lead": 0.1, "pause": 0.3, "cut": True, "amb": "wind",
         "hook": [["We skipped the vignette to the Dolomites.", "white", "serif"]], "hook_secs": 99,
         "shot": {"kind": "clip", "clip": "seceda_a", "start": 0.0, "x": 0.3, "push": 0.03, "tag": "SECEDA · DOLOMITES"}},
        {"key": "h2", "say": "It cost us forty minutes.", "lead": 0.05, "pause": 0.7, "cut": True, "amb": "wind",
         "hook": [["We skipped the vignette to the Dolomites.", "white", "serif"], ["It cost us 40 minutes.", "gold", "italic"]],
         "shot": {"kind": "clip", "follow": True, "push": 0.03, "tag": "SECEDA · DOLOMITES"}},
        {"key": "s1", "say": "Munich to Ortisei. | The fast way needs an Austrian vignette, | and motorway tolls.", "pause": 0.4, "amb": "road",
         "cap_b": "The fast way: a vignette and motorway tolls.",
         "shot": {"kind": "clip", "clip": "drive", "start": 0.3, "push": 0.04}},
        {"key": "s2", "say": "RoamGem showed us the other way. | No tolls, | about forty minutes longer.", "pause": 0.4, "amb": "road",
         "cap_b": "The other way: no tolls, 40 min longer.",
         "shot": {"kind": "app", "page": "cap/day1_full.png", "boxes": "cap/day1_boxes.json", "bg_clip": "drive", "bg_at": 2.0,
                  "from": "chip+40", "to": "chip+70", "move": 0.5, "caption": "Our trip page: the road without tolls",
                  "rings": [["chip", 0.15, {"x": 18, "w": 324, "y": 396, "h": 152, "pad": 4, "color": [175, 80, 255]}]]}},
        {"key": "s3", "say": "So we took it. | Through Mittenwald and Seefeld, | and the old road over the Brenner.", "pause": 0.4, "amb": "road",
         "cap_b": "Mittenwald, Seefeld, the old Brenner road.",
         "shot": {"kind": "clip", "clip": "drive2", "start": 0.5, "zoom0": 1.75, "cy": 0.22, "push": 0.04}},
        {"key": "s4", "say": "And for day three, | the plan said: | nine o'clock, Seceda.", "pause": 0.4, "amb": "road",
         "cap_b": "Day 3 of the plan: 09:00, Seceda.",
         "shot": {"kind": "app", "page": "cap/day3_full.png", "boxes": "cap/day3_boxes.json", "bg_clip": "drive2", "bg_at": 3.0,
                  "from": "seceda+90", "to": "seceda+120", "move": 0.5, "caption": "Day 3 of our trip, in Ortisei",
                  "rings": [["seceda", 0.3, {"x": 30, "w": 300, "y": 3940, "h": 138}]]}},
        {"key": "s5", "say": "And this | was waiting at the top.", "pause": 1.0, "amb": "wind",
         "cap_b": "And this was waiting at the top.",
         "shot": {"kind": "clip", "clip": "seceda_b", "start": 7.0, "x": 0.45, "push": 0.05, "tag": "SECEDA · DOLOMITES"}},
        {"key": "s6", "say": "Forty minutes slower. | We'd take that road again.", "pause": 0.8, "amb": "wind",
         "cap_b": "40 min slower. We'd do it again.",
         "shot": {"kind": "clip", "clip": "seceda_c", "start": 0.0, "x": 0.25, "push": 0.05}},
        {"key": "e", "say": "Plan yours free, at RoamGem dot com.", "pause": 1.4, "amb": "wind", "end": True,
         "shot": {"kind": "clip", "clip": "seceda_b", "start": 12.0, "x": 0.4, "push": 0.04}},
    ],
}

if __name__ == "__main__":
    what = tuple(a for a in sys.argv[1:] if a in ("a", "b")) or ("a", "b")
    Story(SPEC).run(what)
