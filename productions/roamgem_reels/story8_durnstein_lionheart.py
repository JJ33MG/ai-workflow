"""RoamGem STORY reel 8 (23 Dec, RoamGem 46): "An hour from Vienna, a castle once held a king. Our plan said: climb it."
-- Vienna -> Dürnstein in the Wachau, the ruined castle on day 2 of the plan, told as one traveller's story (storykit.py
says why). Made for the library (autopost after the checks); never posted from here.

ROUTE PICKED BY THE FOOTAGE (23 Dec, three trips planned live on roamgem.com as a visitor, x-rg-internal: 1):
- Prague -> Český Krumlov (cmxzlg6e8008ilo2cnj7jqk9u): gems Muzeum iluzí Tábor and Kraví hora; Pexels has no clip that is
  unmistakably Krumlov (search returns Vranov, Třebíč, Mikulov). Not used.
- Koblenz -> Cochem (cmxzlg548007elo2cy5at1odq): good Reichsburg aerials, but the gems (Ruppertsklamm, Calmont
  Klettersteig) have no Pexels video. Kept as a back-up.
- Vienna -> Dürnstein (cmxzlg75900cglo2cqof1q0ql): Pexels has a whole series of Dürnstein (ruin, blue abbey tower, the
  Danube at sunset), unmistakable; the plan's day 2 names the ruin. USED.

HOOKS (5; none used before; the pick is the first thing heard and read, over the ruin in golden light from frame 0):
  1. "An hour from Vienna, a castle once held a king. Our plan said: climb it."   <- PICK: a number from the app (1 h 06),
     a famous city, a story fact from the plan (Richard the Lionheart) held back as a question (which king?), and a
     person ("our plan") with a promise the climb pays off.
  2. "Vienna to Dürnstein: 86 km, one hour, and a king's prison at the end."
  3. "We almost spent our whole trip in Vienna."
  4. "The best morning of our Austria trip started at a king's prison."
  5. "Everyone sees Dürnstein's blue tower from the boat. We climbed above it."
STORY: problem (two days, away from the city) -> turn (RoamGem: Vienna to Dürnstein, 86 km, 1 h 06; day 2 at 09:00 the
ruined castle where Richard the Lionheart was imprisoned) -> payoff (the ruin, the blue tower and the Danube below, the
sun going down over the river) -> soft close.

FACTS (all from RoamGem; trip planned on roamgem.com on 23 Dec 2026 as any visitor, no account, page + API read 23 Dec):
- Trip https://roamgem.com/trips/cmxzlg75900cglo2cqof1q0ql (GET https://roamgem.com/api/trips/cmxzlg75900cglo2cqof1q0ql;
  POST /api/trips/generate {Vienna, Austria -> Dürnstein, Austria, 15-17 Jun 2027, own car, hotel, 2 travellers}):
  "Vienna to Dürnstein", car, 2 days, 86 km; whole trip €132 (estimate: petrol €9, Austrian 10-day vignette €13, hotel
  night €110).
- Day 1 "Vienna to Dürnstein": Drive 86 km, Time 1 h 06 (the page's stat boxes). Gem ÖTK - Donauwarte, Viewpoint, "Real
  place, rated 4.9 by 200 Google reviewers" (not used: no footage).
- Day 2 "A day in Dürnstein", 09:00 "Explore Dürnstein Village & Castle Ruins / Hike up to the iconic blue-towered abbey
  and ruined castle where Richard the Lionheart was imprisoned." 18:30 "... as the sun sets over the Danube" (the
  payoff line "We stayed until the sun went down" leans on that line).
- Not said: years, opening times or the length of the climb (the app shows none).
- The story itself ("we", "two days away from the city") is the narrator's; no review, quote or person is invented as real.
- Plan text, not repeated in the video: "Hike up to the iconic blue-towered abbey" (the abbey is down in the village, by
  the river) and day 1 13:00 "Klosterneuburg Monastery ... then continue through Krems" after a 08:00 start on a 1 h 06
  drive (Klosterneuburg is on the other bank, next to Vienna): plan wording to tidy, the route itself is right.
FOOTAGE (Pexels License: free, commercial use, no attribution required; checked frame by frame that each shows the place):
- ruin_gold: Pexels 38234546 "Aerial view of Dürnstein Castle, Austria": the ruin on its rock ridge in evening light
  (checked; not used in the cut: under the hook text the ruin sat at the top of the frame, hidden by the words).
- ruin_top: Pexels 38234559 "Dürnstein castle aerial view in Austria": the ruin's walls close, then the hill and village.
- from_ruin: Pexels 30578052 "Aerial view of Dürnstein castle and Danube river": the ruin mid-frame with the Danube behind
  (hook, from 0 s), then over the hill the village with the blue abbey tower and the Danube below (s5, from 14 s).
- river: Pexels 38234169 "Aerial view of Dürnstein and Danube river": the village and blue tower from the river (only as
  the blurred phone background).
- sunset: Pexels 38234421 "Scenic drone view of Dürnstein along Danube river at sunset": the abbey by the river, then the
  sun low over the Danube.
- drive: Pexels 35585195 "Sunlit interior of a car steering wheel view" (khezez): anonymous car interior, no road or place.
- No person appears (the ruin clip with two tiny hikers, Pexels 27574446, was left out).
- Ambience: filtered noise made in storykit (no outside source). Music: Mixkit 288 (Mixkit Stock Music Free License).

  /tmp/claude-0/tts/bin/python productions/roamgem_reels/story8_durnstein_lionheart.py [a|b]
Screens first: node productions/roamgem_reels/story_capture.cjs /tmp/claude-0/story/s8/cap productions/roamgem_reels/specs/story8_cap.json
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from storykit import Story  # noqa: E402

PX = "https://videos.pexels.com/video-files/{}/{}.mp4"
SPEC = {
    "slug": "story8_durnstein_lionheart",
    "work": "/tmp/claude-0/story/s8",
    "trip": "https://roamgem.com/trips/cmxzlg75900cglo2cqof1q0ql",
    "hooks": [
        "An hour from Vienna, a castle once held a king. Our plan said: climb it.",
        "Vienna to Dürnstein: 86 km, one hour, and a king's prison at the end.",
        "We almost spent our whole trip in Vienna.",
        "The best morning of our Austria trip started at a king's prison.",
        "Everyone sees Dürnstein's blue tower from the boat. We climbed above it.",
    ],
    "hook_pick": 0,
    "clips": {
        "ruin_gold": {"file_url": PX.format(38234546, "16235418_3840_2160_30fps")},
        "ruin_top": {"file_url": PX.format(38234559, "16235392_3840_2160_30fps")},
        "from_ruin": {"file_url": PX.format(30578052, "13095987_3840_2160_60fps")},
        "river": {"file_url": PX.format(38234169, "16235298_3840_2160_30fps")},
        "sunset": {"file_url": PX.format(38234421, "16235472_3840_2160_30fps")},
        "drive": {"file_url": PX.format(35585195, "15079198_1080_1920_30fps"), "vertical": True},
    },
    "music": {"file": "288.mp3", "url": "https://assets.mixkit.co/music/288/288.mp3", "start": 0.0},
    # Kokoro's English reading -> the German sound of Dürnstein
    "phonemes": {"dˈuːənstˌaɪn": "dˈʊɹnʃtaɪn", "dˈænuːb": "dˈænjuːb"},
    "end_line": "Plan yours free",
    "b_max_lines": 2,  # B captions: at most two lines (Jarne's approved story style)
    "beats": [
        {"key": "h1", "say": "An hour from Vienna, | a castle once held a king.", "lead": 0.1, "pause": 0.3, "cut": True, "amb": "wind",
         "hook": [["An hour from Vienna, a castle once held a king.", "white", "serif"]], "hook_secs": 99,
         "shot": {"kind": "clip", "clip": "from_ruin", "start": 0.0, "x": 0.55, "push": 0.03, "tag": "DÜRNSTEIN · AUSTRIA"}},
        {"key": "h2", "say": "Our plan said: climb it.", "lead": 0.05, "pause": 0.7, "cut": True, "amb": "wind",
         "hook": [["An hour from Vienna, a castle once held a king.", "white", "serif"], ["Our plan said: climb it.", "gold", "italic"]],
         "shot": {"kind": "clip", "follow": True, "push": 0.03, "tag": "DÜRNSTEIN · AUSTRIA"}},
        {"key": "s1", "say": "We wanted two days | away from the city.", "pause": 0.4, "amb": "road",
         "cap_b": "We wanted two days away from the city.",
         "shot": {"kind": "clip", "clip": "drive", "start": 1.2, "push": 0.04}},
        {"key": "s2", "say": "RoamGem planned it. | Vienna to Dürnstein, | one hour of driving.", "pause": 0.3, "amb": "road",
         "cap_b": "Vienna to Dürnstein: 86 km, 1 h 06.",
         "shot": {"kind": "app", "page": "cap/day1_full.png", "boxes": "cap/day1_boxes.json", "bg_clip": "river", "bg_at": 10.0,
                  "from": "daytitle+20", "to": "daytitle+110", "move": 0.5, "caption": "Day 1 of our trip: Vienna to Dürnstein",
                  "rings": [["drive", 0.45, {"x": 33, "y": 1626, "w": 294, "h": 76, "pad": 4}]]}},
        {"key": "s3", "say": "Next morning, at nine: | the ruined castle | where Richard the Lionheart was held.", "pause": 0.5, "amb": "town", "cut": True,
         "cap_b": "Day 2, 09:00: the castle that held Richard the Lionheart.",
         "shot": {"kind": "app", "page": "cap/day2_full.png", "boxes": "cap/day2_boxes.json", "bg_clip": "river", "bg_at": 10.0,
                  "from": "act+130", "to": "act+150", "move": 0.5, "caption": "Day 2, as the plan wrote it",
                  "rings": [["nine", 0.3, {"x": 29, "w": 302, "pad": 6}]]}},
        {"key": "s4", "say": "So we climbed up, | all the way to the walls.", "pause": 0.6, "amb": "wind",
         "cap_b": "So we climbed up, all the way to the walls.",
         "shot": {"kind": "clip", "clip": "ruin_top", "start": 0.5, "x": 0.45, "push": 0.04, "tag": "DÜRNSTEIN CASTLE RUIN"}},
        {"key": "s5", "say": "Below us, | the blue tower, | and the Danube.", "pause": 0.8, "amb": "wind",
         "cap_b": "Below us, the blue tower and the Danube.",
         "shot": {"kind": "clip", "clip": "from_ruin", "start": 14.0, "x": 0.3, "push": 0.04}},
        {"key": "s6", "say": "We stayed | until the sun went down.", "pause": 0.8, "amb": "wind",
         "cap_b": "We stayed until the sun went down.",
         "shot": {"kind": "clip", "clip": "sunset", "start": 11.0, "x": 0.3, "push": 0.05}},
        {"key": "e", "say": "Plan yours free, at RoamGem dot com.", "pause": 1.4, "amb": "wind", "end": True,
         "shot": {"kind": "clip", "follow": True, "push": 0.04}},
    ],
}

if __name__ == "__main__":
    what = tuple(a for a in sys.argv[1:] if a in ("a", "b")) or ("a", "b")
    Story(SPEC).run(what)
