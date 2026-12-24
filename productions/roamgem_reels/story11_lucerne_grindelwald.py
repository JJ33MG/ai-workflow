"""RoamGem STORY reel 11 (24 Dec, RoamGem 49): "In Switzerland, a sticker cost us more than our petrol."
-- Zurich -> Lucerne -> Grindelwald by car, told as one traveller's story (storykit.py says why). Made for the library
(autopost after the checks); never posted from here.

WHY THIS ANGLE (LEARNINGS 24 Dec): the only story ad that converted (story4, "pay the vignette or not") opens on a
concrete money trade-off from the trip page. Here the page's own bill gives one: the Swiss yearly vignette (€43, day 1)
costs more than all the petrol of both driving days (€6 + €10 = €16). The trip page shows no cheaper road without the
vignette (costs.cheaper is null), so the video never claims one: the sticker is the surprise RoamGem put on the bill up
front, and the payoff is the road it buys (the A8 along the Brienzersee).

ROUTE (24 Dec, two trips planned live on roamgem.com as a visitor, x-rg-internal: 1):
- Zurich -> Grindelwald, default pace (cmy1kadsa007ahjndtwnqe6vg): no stop in Lucerne, and days 2 and 3 both open with
  the same "Hike to Bachalpsee Lake" (repeated plan item: RoamGem issue). Not used.
- Zurich -> Grindelwald, kmPerDay 100 (cmy1kahzb007ihjnd6259k4ei): stops Zurich, Lucerne, Grindelwald. USED. The decoded
  route passes the Chapel Bridge (0.14 km), the Brünig pass (0.03 km), Iseltwald on the Brienzersee (0.29 km) and ends
  in Grindelwald.

HOOKS (5; none used before; the pick is the first thing heard and read, over Iseltwald on the Brienzersee from frame 0):
  1. "In Switzerland, a sticker cost us more than our petrol."   <- PICK: a small absurdity every Swiss driver meets,
     two concrete amounts on screen right after it (€43 vs. €16), and an open question (was it worth it?) that the
     Brienzersee / Grindelwald payoff answers.
  2. "Zurich to the Alps: €16 of petrol, €43 for a sticker."
  3. "Our Swiss road trip's biggest bill wasn't petrol. It was a sticker."
  4. "The petrol to Lucerne: six euros. The sticker: forty-three."
  5. "Seven times the petrol, for one little sticker. Here's what it got us."
STORY: problem (the vignette costs more than the petrol) -> turn (RoamGem had it on day 1's bill; night 1 in Lucerne;
day 2's plan takes the A8 along the Brienzersee) -> payoff (Iseltwald's turquoise water, Grindelwald by 16:00) -> soft
close ("€43 once, good for the year: we'd pay it again", the narrator's verdict).

FACTS (all from RoamGem; trip planned on roamgem.com on 24 Dec 2026 as any visitor, no account, page + API read 24 Dec):
- Trip https://roamgem.com/trips/cmy1kahzb007ihjnd6259k4ei (GET https://roamgem.com/api/trips/cmy1kahzb007ihjnd6259k4ei;
  POST /api/trips/generate {Zurich, Switzerland -> Grindelwald, Switzerland, 15-18 Jun 2027, own car, hotel, 2
  travellers, kmPerDay 100}): "Zurich to Grindelwald", car, 3 days, 139 km, whole trip €280, 14 checked gems.
- Day 1 "Zurich to Lucerne": Drive 52 km, Time 42 min; "Costs today": Petrol €6, Swiss yearly vignette €43 (ringed),
  Hotel tonight €110, Day total €159 (API costs.legs[0]: fuel 6.25, vignette CH "Swiss yearly vignette" 43).
- Day 2 costs: Petrol €10, Hotel tonight €110, Day total €120 (fuel 10.46, no vignette). Petrol of both days: €16 on the
  page (€6 + €10; API 16.71). Day 3 has no drive leg.
- Day 1 plan: 13:00 "Explore Lucerne old town and Chapel Bridge"; 19:00 "Dinner and check-in in Lucerne".
- Day 2 plan: 08:30 "Depart Lucerne via A8 toward Interlaken, stopping at Brienzersee lakeside viewpoint / Drive the
  scenic A8 hugging the turquoise Brienzersee ..." (ringed); 16:00 "Arrive and settle in Grindelwald".
- "Good for the year": the page's own label "Swiss yearly vignette".
- Not used: the 16:00 text's "Eiger north face directly above the village" (our Grindelwald clips show the Wetterhorn, so
  the voice says "under the mountains"); day 3 "Drive to Grosse Scheidegg viewpoint and Rosenlaui" (that road is, as far
  as we know, closed to private cars beyond Grosse Scheidegg: a plan item to check in RoamGem); the tips line "Swiss
  vignette (€40)" (the bill says €43); the gems Museum Rietberg, Northface Trail (Mürren, another valley) and Aare Gorge.
- The story itself ("we", "we'd pay it again") is the narrator's; no review, quote or person is invented as real.
FOOTAGE (Pexels License: free, commercial use, no attribution required; checked frame by frame that each shows the place):
- iselt: Pexels 9113080 "Drone Footage of Iseltwald Castle on Lake" (SwissHumanity Stories): the Seeburg on its
  peninsula at Iseltwald, turquoise Lake Brienz, unmistakable.
- drive: Pexels 35585195 (khezez): anonymous car interior, no road or place (same clip as stories 9 and 10).
- luc1: Pexels 39351568 "Chapel Bridge in Lucerne Captured on a Clear Day" (Stephan Leuzinger): Kapellbrücke, the
  Wasserturm and the old town front.  luc2: Pexels 28847119 "Captivating View of Chapel Bridge in Lucerne" (Stephan
  Leuzinger): the Wasserturm and the bridge with its flower boxes.
- grw1: Pexels 34963042 "Breathtaking Alpine Scenery in Grindelwald" (A R): Grindelwald's meadows and chalets under the
  Wetterhorn.  grw2: Pexels 37818006 "Scenic View of Swiss Alps in Grindelwald" and grw3: Pexels 38766739 "Scenic View of
  Grindelwald Village and Alps" (Marlon Castor): Grindelwald's main street with the Wetterhorn.
- People in the shots are tiny or passers-by, never shown as "us". Ambience: filtered noise made in storykit. Music:
  Mixkit 184 (Mixkit Stock Music Free License; the bed of the best-converting ad, story 4).

  /tmp/claude-0/tts/bin/python productions/roamgem_reels/story11_lucerne_grindelwald.py [a|b]
Screens first: node productions/roamgem_reels/story_capture.cjs /tmp/claude-0/story/s11/cap productions/roamgem_reels/specs/story11_cap.json
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from storykit import Story  # noqa: E402

PX = "https://videos.pexels.com/video-files/{}/{}.mp4"
SPEC = {
    "slug": "story11_lucerne_grindelwald",
    "work": "/tmp/claude-0/story/s11",
    "trip": "https://roamgem.com/trips/cmy1kahzb007ihjnd6259k4ei",
    "hooks": [
        "In Switzerland, a sticker cost us more than our petrol.",
        "Zurich to the Alps: €16 of petrol, €43 for a sticker.",
        "Our Swiss road trip's biggest bill wasn't petrol. It was a sticker.",
        "The petrol to Lucerne: six euros. The sticker: forty-three.",
        "Seven times the petrol, for one little sticker. Here's what it got us.",
    ],
    "hook_pick": 0,
    "clips": {
        "iselt": {"file_url": PX.format(9113080, "9113080-uhd_2560_1440_30fps")},
        "drive": {"file_url": PX.format(35585195, "15079198_1080_1920_30fps"), "vertical": True},
        "luc1": {"file_url": PX.format(39351568, "16749897_1440_2560_30fps"), "vertical": True},
        "luc2": {"file_url": PX.format(28847119, "12493887_1080_1920_60fps"), "vertical": True},
        "grw1": {"file_url": PX.format(34963042, "14811182_1440_2560_30fps"), "vertical": True},
        "grw2": {"file_url": PX.format(37818006, "16041942_1440_1948_30fps")},
        "grw3": {"file_url": PX.format(38766739, "16471585_1440_2124_30fps")},
    },
    "music": {"file": "184.mp3", "url": "https://assets.mixkit.co/music/184/184.mp3", "start": 0.0},
    # Kokoro's English reading -> the Swiss German sounds (filled in from voice_log.txt)
    "phonemes": {"zjˈʊɹɪk": "zˈʊɹɪk", "ɡɹˈaɪndɛlwəld": "ɡɹˈɪndəlvˌɑːlt", "bɹˈiːnzɚsˌiː": "bɹiːˈɛntsɚzˌeː"},
    "end_line": "Plan yours free",
    "b_max_lines": 2,  # B captions: at most two lines (Jarne's approved story style)
    "beats": [
        {"key": "h1", "say": "In Switzerland, | a sticker cost us more | than our petrol.", "lead": 0.1, "pause": 0.3, "cut": True, "amb": "wind", "breath": 0.22,
         "hook": [["A sticker cost us more than our petrol.", "white", "serif"]], "hook_secs": 99,
         "shot": {"kind": "clip", "clip": "iselt", "start": 0.0, "x": 0.62, "push": 0.03, "tag": "LAKE BRIENZ · SWITZERLAND"}},
        {"key": "h2", "say": "Forty-three euros, | against sixteen.", "lead": 0.05, "pause": 0.7, "cut": True, "amb": "wind", "breath": 0.22,
         "hook": [["A sticker cost us more than our petrol.", "white", "serif"], ["€43 vs. €16.", "gold", "italic"]],
         "shot": {"kind": "clip", "follow": True, "push": 0.03, "tag": "LAKE BRIENZ · SWITZERLAND"}},
        {"key": "s1", "say": "Zurich to Grindelwald, | with a night in Lucerne.", "pause": 0.4, "amb": "road",
         "cap_b": "Zurich to Grindelwald, a night in Lucerne.",
         "shot": {"kind": "clip", "clip": "drive", "start": 1.2, "push": 0.04}},
        {"key": "s2", "say": "RoamGem had the Swiss vignette | on day one's bill. | Our petrol that day: six euros.", "pause": 0.3, "amb": "road",
         "cap_b": "Day 1's bill: the vignette €43, petrol €6.",
         "shot": {"kind": "app", "page": "cap/day1_full.png", "boxes": "cap/day1_boxes.json", "bg_clip": "iselt", "bg_at": 3.0,
                  "from": "vign+-60", "to": "vign+10", "move": 0.5, "caption": "Day 1 of our trip: the costs",
                  "rings": [["vign", 0.3, {"w": 294, "pad": 6}], ["petrol", 0.72, {"w": 294, "pad": 6}]]}},
        {"key": "s3", "say": "Day one ended in Lucerne, | on the Chapel Bridge.", "pause": 0.4, "amb": "wind", "cut": True,
         "cap_b": "Day 1 ended in Lucerne, on the Chapel Bridge.",
         "shot": {"kind": "clip", "clip": "luc1", "start": 1.0, "push": 0.04, "tag": "LUCERNE · SWITZERLAND"}},
        {"key": "s4", "say": "Day two, | the plan took the motorway | along the Brienzersee.", "pause": 0.3, "amb": "road", "cut": True,
         "cap_b": "Day 2: the motorway along the Brienzersee.",
         "shot": {"kind": "app", "page": "cap/day2_full.png", "boxes": "cap/day2_boxes.json", "bg_clip": "iselt", "bg_at": 3.0,
                  "from": "brienz+20", "to": "brienz+130", "move": 0.5, "caption": "Day 2, the plan: along the lake",
                  "rings": [["brienz", 0.35, {"x": 22, "w": 316, "y": 4142, "h": 282}]]}},
        {"key": "s5", "say": "Turquoise water, | right beside the road.", "pause": 0.5, "amb": "wind",
         "cap_b": "Turquoise water, right beside the road.",
         "shot": {"kind": "clip", "clip": "iselt", "start": 7.5, "x": 0.45, "push": 0.04, "tag": "ISELTWALD · LAKE BRIENZ"}},
        {"key": "s6", "say": "By four, | Grindelwald, | under the mountains.", "pause": 0.5, "amb": "wind", "cut": True,
         "cap_b": "By 16:00: Grindelwald, under the mountains.",
         "shot": {"kind": "clip", "clip": "grw1", "start": 0.2, "push": 0.04, "tag": "GRINDELWALD · SWITZERLAND"}},
        {"key": "s7", "say": "Forty-three euros, once, | and it's good for the year. | We'd pay it again.", "pause": 0.7, "amb": "wind",
         "cap_b": "€43 once, good for the year. We'd pay it again.",
         "shot": {"kind": "clip", "clip": "grw3", "start": 0.0, "x": 0.5, "push": 0.04}},
        {"key": "e", "say": "Plan yours free, at RoamGem dot com.", "pause": 1.2, "amb": "wind", "end": True,
         "shot": {"kind": "clip", "clip": "luc2", "start": 0.5, "push": 0.04}},
    ],
}

if __name__ == "__main__":
    what = tuple(a for a in sys.argv[1:] if a in ("a", "b")) or ("a", "b")
    Story(SPEC).run(what)
