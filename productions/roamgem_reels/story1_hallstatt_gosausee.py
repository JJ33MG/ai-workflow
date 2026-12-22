"""RoamGem STORY pilot 1 (22 Dec): "We came for Hallstatt. We stayed for a lake 11 km away." -- famous place -> nearby gem,
told as one traveller's story (storykit.py says why). Not uploaded, not in the library: a pilot for Jarne.

HOOKS (5; the pick is the first thing heard and read, over moving Hallstatt footage from frame 0):
  1. "We came for Hallstatt. We stayed for a lake eleven kilometres away."   <- PICK: a person ("we"), the famous name in
     the first two words, a concrete number, and an open question (which lake?) only the second half answers.
  2. "Everyone takes this photo in Hallstatt. We almost did too."
  3. "Hallstatt was the plan. Eleven kilometres away was the moment."
  4. "The quietest morning of our trip was eleven kilometres from Hallstatt."
  5. "We drove to Hallstatt for the postcard. RoamGem had other plans."
STORY: problem (Hallstatt is the photo everyone already has) -> turn (RoamGem's day 2 had a gem: Vorderer Gosausee,
4.9 from 2,220 Google reviews) -> payoff (the lake, quiet, the Dachstein upside down in the water) -> soft close.

FACTS (all from RoamGem; trip planned on roamgem.com on 11 Dec as a visitor, read live 22 Dec):
- Trip https://roamgem.com/trips/cmxig7imo002sa4agvsmeqnlz (GET https://roamgem.com/api/trips/cmxig7imo002sa4agvsmeqnlz):
  "Munich to Hallstatt", car, 3 days; day 2 "Salzburg to Hallstatt" (73 km, 1 h 18) with "Gem: Vorderer Gosausee,
  Viewpoint, Rated 4.9 on Google"; gem card "Real place, rated 4.9 by 2,220 Google reviewers" (spoken "over two thousand
  people on Google"); 3 checked gems open to a visitor.
- "Eleven kilometres from Hallstatt, as the crow flies": straight line from the trip's Hallstatt stop (47.5622, 13.6493)
  to the gem (47.5283, 13.5071) = 11.3 km. The gem lies 10.9 km off the trip's routed road, so the video never says "on our way".
- The Dachstein is the mountain mirrored in the Vorderer Gosausee (the clips show it); no crowd numbers are claimed.
- The story itself ("we came", "it was quiet") is the narrator's; no review, quote or person is invented as real.
FOOTAGE (Pexels License: free, commercial use, no attribution required; checked frame by frame that each shows the place):
- hall_postcard: Pexels 35028820 "Scenic view of Hallstatt in autumn" (Jose Luis Araya Picado), location Hallstatt, Austria.
- hall_path: Pexels 35675119 "Mountain village path with scenic lake view" (LM 17 Met): page gives no location; the
  frames show Hallstatt (the lakeside path above the roofs, the Hallstatt church spire, the Hallstätter See), so it is
  used only while the voice talks about Hallstatt and carries no place tag.
- drive: Pexels 35585195 "Sunlit interior of a car steering wheel view" (khezez): an anonymous car interior, no road or
  place visible, used for "eleven kilometres ... as the crow flies".
- gosau_dawn: Pexels 29461626 "Serene alpine lake reflection in the mountains" (Ádám Kamocsár); gosau_walk: Pexels
  41264127 "Man walking by tranquil mountain lake at dawn" (Kostiantyn Zavhorodnii), cropped to the right third so the
  walker is never in frame (Pexels: identifiable people never shown as endorsing). Neither page names the lake; both show
  the Vorderer Gosausee: the Dachstein glacier at the end of the valley and the Gosaukamm wall on the right, exactly as in
  the Google Maps photo of the gem.
- gem_photo: the app's own photo of the gem (Google Maps place photo via roamgem.com/api/photos/image/...), credited.
- Ambience: filtered noise made in storykit (no outside source). Music: Mixkit 188 (Mixkit Stock Music Free License).

  /tmp/claude-0/tts/bin/python productions/roamgem_reels/story1_hallstatt_gosausee.py [a|b]
Screens first: node productions/roamgem_reels/story_capture.cjs /tmp/claude-0/story/s1/cap productions/roamgem_reels/specs/story1_cap.json
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from storykit import Story  # noqa: E402

PX = "https://videos.pexels.com/video-files/{}/{}.mp4"
SPEC = {
    "slug": "story1_hallstatt_gosausee",
    "work": "/tmp/claude-0/story/s1",
    "trip": "https://roamgem.com/trips/cmxig7imo002sa4agvsmeqnlz",
    "hooks": [
        "We came for Hallstatt. We stayed for a lake eleven kilometres away.",
        "Everyone takes this photo in Hallstatt. We almost did too.",
        "Hallstatt was the plan. Eleven kilometres away was the moment.",
        "The quietest morning of our trip was eleven kilometres from Hallstatt.",
        "We drove to Hallstatt for the postcard. RoamGem had other plans.",
    ],
    "hook_pick": 0,
    "clips": {
        "hall_postcard": {"file_url": PX.format(35028820, "14839078_1440_2560_24fps"), "vertical": True},
        "hall_path": {"file_url": PX.format(35675119, "15117991_1440_2560_30fps"), "vertical": True},
        "drive": {"file_url": PX.format(35585195, "15079198_1080_1920_30fps"), "vertical": True},
        "gosau_dawn": {"file_url": PX.format(29461626, "12682670_1440_2560_30fps"), "vertical": True},
        "gosau_walk": {"file_url": PX.format(41264127, "17680294_1920_1080_30fps")},
    },
    "music": {"file": "188.mp3", "url": "https://assets.mixkit.co/music/188/188.mp3", "start": 0.0},
    # Kokoro's English reading -> the German sounds
    "phonemes": {"hˈɔːlstæt": "hˈɑːlʃtɑːt", "ɡˈɑːsəsˌiː": "ɡˈoʊzaʊzˌeɪ", "vˈɔːɹdɚɹɚ": "fˈɔːɹdəɹɚ", "dˈætʃstaɪn": "dˈɑːkʃtaɪn"},
    "end_line": "Plan yours free",
    "beats": [
        {"key": "h1", "say": "We came for Hallstatt.", "lead": 0.1, "pause": 0.3, "cut": True, "amb": "town",
         "hook": [["We came for Hallstatt.", "white", "serif"]], "hook_secs": 99,
         "shot": {"kind": "clip", "clip": "hall_postcard", "start": 0.0, "push": 0.03, "tag": "HALLSTATT · AUSTRIA"}},
        {"key": "h2", "say": "We stayed for a lake, eleven kilometres away.", "lead": 0.05, "pause": 0.7, "cut": True, "amb": "town",
         "hook": [["We came for Hallstatt.", "white", "serif"], ["We stayed for a lake 11 km away.", "gold", "italic"]],
         "shot": {"kind": "clip", "follow": True, "push": 0.03, "tag": "HALLSTATT · AUSTRIA"}},
        {"key": "s1", "say": "Hallstatt is beautiful. | But it's the photo everyone already has.", "pause": 0.6, "amb": "town",
         "cap_b": "Hallstatt is beautiful. But everyone already has that photo.",
         "shot": {"kind": "clip", "clip": "hall_path", "start": 1.5, "push": 0.04}},
        {"key": "s2", "say": "So I looked at what RoamGem | had found for day two.", "pause": 0.5, "amb": "town",
         "cap_b": "So I looked at what RoamGem found for day 2.",
         "shot": {"kind": "app", "page": "cap/day2_full.png", "boxes": "cap/day2_boxes.json", "bg_clip": "hall_path", "bg_at": 6.0,
                  "from": "daytitle+170", "to": "tlGem+20", "move": 0.5, "caption": "Day 2 of our trip: Salzburg to Hallstatt",
                  "rings": [["tlGem", 0.55, {"x": 22, "w": 316, "y": 2076, "h": 92}]]}},
        {"key": "s3", "say": "Vorderer Gosausee. | Rated four point nine, | by over two thousand people on Google.", "pause": 0.6, "amb": "town",
         "cap_b": "Vorderer Gosausee: 4.9 stars from 2,220 Google reviews.",
         "shot": {"kind": "app", "page": "cap/day2_full.png", "boxes": "cap/day2_boxes.json", "bg_clip": "hall_path", "bg_at": 6.0,
                  "from": "cardGem+-90", "to": "cardGem+-30", "move": 0.6, "caption": "The gem it found, checked on Google",
                  "rings": [["cardRated", 0.3]]}},
        {"key": "s4", "say": "Eleven kilometres from Hallstatt, as the crow flies.", "pause": 0.6, "amb": "road",
         "cap_b": "11 km from Hallstatt, as the crow flies.",
         "shot": {"kind": "clip", "clip": "drive", "start": 1.2, "push": 0.04}},
        {"key": "s5", "say": "And when we got there, | it was quiet.", "pause": 0.9, "amb": "wind",
         "shot": {"kind": "clip", "clip": "gosau_dawn", "start": 0.0, "push": 0.05, "tag": "VORDERER GOSAUSEE · AUSTRIA"}},
        {"key": "s6", "say": "Just the Dachstein, upside down in the water.", "pause": 0.9, "amb": "wind",
         "shot": {"kind": "clip", "clip": "gosau_walk", "start": 0.0, "x": 0.7, "push": 0.05}},
        {"key": "s7", "say": "The best stop of our trip | was the one we didn't know to look for.", "pause": 0.7, "amb": "wind",
         "cap_b": "The best stop of our trip was the one we didn't know to look for.",
         "shot": {"kind": "photo", "file": "gem/gosau1600.jpg", "x": 0.47, "push": 0.07, "credit": "Photo: Google Maps, via RoamGem"}},
        {"key": "e", "say": "Plan yours free, at RoamGem dot com.", "pause": 1.4, "amb": "wind", "end": True,
         "shot": {"kind": "clip", "clip": "gosau_walk", "start": 5.0, "x": 0.7, "push": 0.04}},
    ],
}

if __name__ == "__main__":
    what = tuple(a for a in sys.argv[1:] if a in ("a", "b")) or ("a", "b")
    Story(SPEC).run(what)
