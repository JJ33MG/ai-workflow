"""RoamGem STORY reel 14 (25 Dec, RoamGem 52): "In Romania, one hotel night cost three times all our petrol."
-- Bucharest -> Sinaia -> Sibiu by car in 3 days, told as one traveller's story (storykit.py says why). Made for the
library (autopost after the checks); never posted from here.

WHY THIS ANGLE (numbers of 25 Dec: the two cost-comparison stories take 84% of the ad spend; "In Switzerland, a sticker
cost us more than our petrol." has 11.5% CTR): open on a surprising comparison of two costs the trip page really shows.
RoamGem shows NO vignette and no toll for Romania (costs.legs[].vignettes [], tolls 0, costs.cheaper null), so there is
no rovinieta-against-fuel contrast on the page, and the video says nothing about tolls or the vignette (in reality a
rovinieta is needed on national roads: a RoamGem data gap, reported, never claimed as "no tolls"). What the page does
show: Petrol €16 (day 1) + €21 (day 2) = €37 for all 325 km, against "Hotel tonight €110".

ROUTE BY FOOTAGE (25 Dec, four trips planned live on roamgem.com as a visitor, x-rg-internal: 1; a fifth was refused by
the 6-trips-an-hour limit of the shared address):
- Sibiu -> Curtea de Argeș, 13-16 Jul 2027 (cmy2gcixv00wc11ahkz47tdwt), the assigned Transfăgărășan route: the plan text
  speaks of the Transfăgărășan, Bâlea Lac and Vidraru, but the routed road (137 km, 2.5 h) goes down the Olt valley
  (0.2 km from Cozia, 1 km from Râmnicu Vâlcea; 27 km from Bâlea Lac), days 2 and 3 repeat each other, and no vignette
  is shown. The page contradicts itself: NOT used, and the Transfăgărășan is not in this video.
- Bucharest -> Brașov, 15-18 Jun 2027 (cmy2gchw600tw11ah3vxx0kyl): days 2 and 3 are the same (Bran, Râșnov, old town).
  Not used.
- Brașov -> Sighișoara -> Sibiu (cmy2ge6jg013211ahjlzxw32x): a clean plan (Viscri, Sighișoara, Biertan), 211 km, petrol
  €13 + €11, but Pexels has no video of Sighișoara, Viscri, Biertan or Sibiu (the searches return Brașov). Not used.
- Bucharest -> Sibiu, 13-16 Jul 2027 (cmy2gckwa00yy11ahec2gqqhf): stops Bucharest, Sinaia, Sibiu; a clean plan whose
  places all have Pexels video (Peleș, Bran, Râșnov, Brașov). USED. A year-round road (DN1), nothing about a pass.

HOOKS (5; none used before; the pick is the first thing heard and read, over Bran Castle from frame 0):
  1. "In Romania, one hotel night cost three times all our petrol."   <- PICK: two costs from the page's own bill
     (€110 against €16 + €21 = €37), one short sentence, the same shape as the best ad; it leaves open what €37 of
     petrol bought, which the castles answer.
  2. "Bucharest to Sibiu: €37 of petrol, €220 of hotels."
  3. "Five hours of driving across Romania cost us €37."
  4. "Two castles, a fortress, 325 km: €37 of petrol."
  5. "We budgeted for the road in Romania. The road was the cheap part."
STORY: problem (325 km through the Carpathians: we expected the driving to cost) -> turn (RoamGem's bill on the trip
page: petrol €16 and €21, the hotel €110) -> so the road went to castles (day 1 Peleș in Sinaia; day 2 Bran, Râșnov,
lunch in Brașov, Sibiu by six) -> answer (€37, the cheapest part of the trip) + soft close.

FACTS (all from RoamGem; page + API read 25 Dec):
- Trip https://roamgem.com/trips/cmy2gckwa00yy11ahec2gqqhf (GET https://roamgem.com/api/trips/cmy2gckwa00yy11ahec2gqqhf;
  POST /api/trips/generate {Bucharest, Romania -> Sibiu, Romania, 13-16 Jul 2027, budget 1500, own car, hotel, 2
  travellers}): "Bucharest to Sibiu", car, 3 days, 325 km, whole trip €257, 14 checked gems, nights Sinaia, Sibiu, Sibiu.
- Day 1 "Bucharest to Sinaia": Drive 139 km, Time 1 h 54; Costs today: Petrol €16 (ringed), Hotel tonight €110 (ringed),
  Day total €126 (API fuel 15.81, tolls 0, vignettes []).
- Day 2 "Sinaia to Sibiu": Drive 186 km, Time 3 h 06; Petrol €21 (ringed), Hotel tonight €110, Day total €131 (fuel 21.16).
  Day 3 has no drive leg. Petrol in all: €37 (€16 + €21; API 36.97); €110 / €37 = 2.97 -> "three times".
  Whole trip €257 = petrol €37 + 2 nights at €110, so petrol is the smallest part of the bill.
- Day 1 plan 08:00 "Depart Bucharest and drive north on DN1 toward Sinaia / ... through the Prahova Valley toward the
  Carpathians."; 13:00 "Explore Sinaia town centre and Peles Castle grounds".
- Day 2 plan 08:00 "Depart Sinaia and drive through the Prahova Valley with stops at Bran Castle and Râșnov Fortress /
  ... hilltop Râșnov Fortress ..."; 13:00 "Lunch in Brașov old town then drive via Făgăraș Mountains viewpoint to Sibiu";
  18:00 "Arrive Sibiu, park and explore Piața Mare" -> "Sibiu by six".
- Not used: the tips line "Carry cash for toll roads" (the bill shows no toll); the highlight "Transfăgărășan road
  viewpoints near Curtea de Argeș" (not on this route: a plan-text slip); "Dracula" (not on this trip page).
- The story itself ("we", "the road went to castles") is the narrator's; no review, quote or person is invented.
FOOTAGE (Pexels License: free, commercial use, no attribution required; checked frame by frame that each shows the place):
- bran: Pexels 17387928 "Dracula's Castle in Transylvania": Bran Castle from the air on its rock (the tall
  square keep, the round red-capped tower, the inner court), unmistakable; shown whole over a blurred copy ("fit").
- pelesv: Pexels 15833606 "People Visiting Peleș Castle in Sinaia, Romania", vertical: the main tower with its clock,
  the half-timbered wings and the terrace; cropped to the upper part so the visitors on the lawn stay out.
- rasnov: Pexels 15020719 "Drone Video of Râșnov Fortress in Romania": the fortress on its hill above the white RASNOV
  letters and the town.
- brasov: Pexels 14665250 "Drone Footage of the Black Church of Brașov, Romania": the Black Church and the old town roofs.
- drive: Pexels 35585195 (khezez, as stories 9-11): anonymous car interior, zoomed so the badge on the wheel stays out; no road or place named over it.
- No Pexels video of Sibiu was found (the "sibiu" search returns Brașov, Timișoara, Ljubljana), so Sibiu is named,
  never shown. Ambience: filtered noise made in storykit. Music: Mixkit 184 (Mixkit Stock Music Free License).

  /tmp/claude-0/tts/bin/python productions/roamgem_reels/story14_romania_castles_petrol.py [a|b]
Screens first: node productions/roamgem_reels/story_capture.cjs /tmp/claude-0/rg_story14/cap productions/roamgem_reels/specs/story14_cap.json
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from storykit import Story  # noqa: E402

PX = "https://videos.pexels.com/video-files/{}/{}.mp4"
SPEC = {
    "slug": "story14_romania_castles_petrol",
    "work": "/tmp/claude-0/rg_story14",
    "trip": "https://roamgem.com/trips/cmy2gckwa00yy11ahec2gqqhf",
    "hooks": [
        "In Romania, one hotel night cost three times all our petrol.",
        "Bucharest to Sibiu: €37 of petrol, €220 of hotels.",
        "Five hours of driving across Romania cost us €37.",
        "Two castles, a fortress, 325 km: €37 of petrol.",
        "We budgeted for the road in Romania. The road was the cheap part.",
    ],
    "hook_pick": 0,
    "clips": {
        "bran": {"file_url": PX.format(17387928, "17387928-uhd_2560_1440_60fps"), "fit": 0.75},
        "pelesv": {"file_url": PX.format(15833606, "15833606-uhd_1440_2560_30fps"), "vertical": True},
        "rasnov": {"file_url": PX.format(15020719, "15020719-hd_1920_1080_30fps")},
        "brasov": {"file_url": PX.format(14665250, "14665250-hd_1920_1080_30fps")},
        "drive": {"file_url": PX.format(35585195, "15079198_1080_1920_30fps"), "vertical": True},
    },
    "music": {"file": "184.mp3", "url": "https://assets.mixkit.co/music/184/184.mp3", "start": 0.0},
    # Kokoro's English reading -> the Romanian sounds (Sibiu, Peleș, Sinaia, Bran, Râșnov, Brașov) and English Bucharest, Carpathians
    "phonemes": {"sˈɪbɪˌuː": "siːbˈiːuː", "pˈiːlz": "pˈɛlɛʃ", "sˈɪneɪə": "sɪnˈaɪə", "bɹˈæn": "bɹˈɑːn", "ɹˈæsnɑːv": "ɹˈɪʃnɔːv",
                 "bɹˈæsɑːvz": "bɹɑːʃˈɔːvz", "bˌuːkɚɹˈɛst": "bˈuːkɚɹˌɛst", "kɑːɹpˈæθiənz": "kɑːɹpˈeɪθiənz"},
    "end_line": "Plan yours free",
    "b_max_lines": 2,  # B captions: at most two lines (Jarne's approved story style)
    "beats": [
        {"key": "h1", "say": "In Romania, | one hotel night", "lead": 0.1, "pause": 0.15, "cut": True, "amb": "wind", "breath": 0.2,
         "hook": [["In Romania, one hotel night", "white", "serif"]], "hook_secs": 99,
         "shot": {"kind": "clip", "clip": "bran", "start": 17.5, "x": 0.72, "push": 0.03, "tag": "BRAN CASTLE · ROMANIA"}},
        {"key": "h2", "say": "cost three times all our petrol.", "lead": 0.05, "pause": 0.7, "cut": True, "amb": "wind",
         "hook": [["In Romania, one hotel night", "white", "serif"], ["cost 3× all our petrol.", "gold", "italic"]],
         "shot": {"kind": "clip", "follow": True, "push": 0.03, "tag": "BRAN CASTLE · ROMANIA"}},
        {"key": "s1", "say": "Bucharest to Sibiu, | three hundred and twenty-five kilometres.", "pause": 0.4, "amb": "road",
         "cap_b": "Bucharest to Sibiu: 325 km.",
         "shot": {"kind": "clip", "clip": "drive", "start": 0.3, "zoom0": 1.5, "cy": 0.3, "push": 0.04}},
        {"key": "s2", "say": "RoamGem had the bill. | Day one: petrol, sixteen euros. | The hotel, a hundred and ten.", "pause": 0.4, "amb": "road",
         "cap_b": "Day 1: petrol €16. The hotel: €110.",
         "shot": {"kind": "app", "page": "cap/day1_full.png", "boxes": "cap/day1_boxes.json", "bg_clip": "drive", "bg_at": 2.0,
                  "from": "petrol+-60", "to": "petrol+10", "move": 0.4, "caption": "Day 1 of our trip: the costs",
                  "rings": [["petrol", 0.42, {"w": 294, "pad": 6}], ["hotel", 0.72, {"w": 294, "pad": 6}]]}},
        {"key": "s3", "say": "Day two: | twenty-one euros of petrol.", "pause": 0.4, "amb": "road",
         "cap_b": "Day 2, 186 km to Sibiu: petrol €21.",
         "shot": {"kind": "app", "page": "cap/day2_full.png", "boxes": "cap/day2_boxes.json", "bg_clip": "drive", "bg_at": 2.0,
                  "from": "petrol+-60", "to": "petrol+10", "move": 0.4, "caption": "Day 2 of our trip: the costs",
                  "rings": [["petrol", 0.5, {"w": 294, "pad": 6}]]}},
        {"key": "s4", "say": "So the road went to castles. | Day one: Peleș, in Sinaia.", "pause": 0.45, "amb": "wind",
         "cap_b": "Day 1: Peleș Castle, in Sinaia.",
         "shot": {"kind": "clip", "clip": "pelesv", "start": 2.4, "zoom0": 1.45, "cy": 0.2, "push": 0.04, "tag": "PELEȘ CASTLE · SINAIA"}},
        {"key": "s5", "say": "Day two: Bran Castle,", "pause": 0.3, "amb": "wind",
         "cap_b": "Day 2: Bran Castle,",
         "shot": {"kind": "clip", "clip": "bran", "start": 8.0, "x": 0.33, "push": 0.03, "tag": "BRAN CASTLE"}},
        {"key": "s6", "say": "the fortress above Râșnov,", "pause": 0.3, "amb": "wind",
         "cap_b": "the fortress above Râșnov,",
         "shot": {"kind": "clip", "clip": "rasnov", "start": 0.5, "x": 0.56, "zoom0": 1.15, "cy": 0.9, "push": 0.04, "tag": "RÂȘNOV FORTRESS"}},
        {"key": "s7", "say": "lunch in Brașov's old town, | and Sibiu by six.", "pause": 0.5, "amb": "town",
         "cap_b": "lunch in Brașov, and Sibiu by six.",
         "shot": {"kind": "clip", "clip": "brasov", "start": 0.5, "x": 0.5, "push": 0.05, "tag": "BRAȘOV OLD TOWN"}},
        {"key": "s8", "say": "Thirty-seven euros of petrol. | The cheapest part of the whole trip.", "pause": 0.8, "amb": "wind",
         "cap_b": "Petrol: €37. The cheapest part.",
         "shot": {"kind": "clip", "clip": "bran", "start": 19.8, "x": 0.78, "push": 0.04, "tag": "BRAN CASTLE · ROMANIA"}},
        {"key": "e", "say": "Plan yours free, at RoamGem dot com.", "pause": 1.2, "amb": "wind", "end": True,
         "shot": {"kind": "clip", "follow": True, "push": 0.04}},
    ],
}

if __name__ == "__main__":
    what = tuple(a for a in sys.argv[1:] if a in ("a", "b")) or ("a", "b")
    Story(SPEC).run(what)
