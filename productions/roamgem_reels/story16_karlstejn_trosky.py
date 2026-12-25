"""RoamGem STORY reel 16 (25 Dec, RoamGem 54): "Ten days of Czech motorway cost us €13. Our whole drive: 96 minutes."
-- Karlštejn -> Trosky Castle (Bohemian Paradise) by car, told as one traveller's story (storykit.py says why). Made for
the library (autopost after the checks); never posted from here. The first RoamGem story in Czechia.

WHY THIS ANGLE (LEARNINGS 24-25 Dec): the cost stories take 84% of the ad spend, and "petrol against the sticker" has
been used twice (story10 Bohinj, story11 Switzerland). This one opens on a cost against a TIME, both on the trip page:
the bill's line "Czech 10-day vignette €13" against the drive line "129 km · 1 h 36". Ten days bought, 96 minutes
driven. The payoff is what stands at both ends of those 96 minutes: two castles.

ROUTE (25 Dec, by footage first; the site's visitor limit of 6 trips an hour was shared with the other helpers, so two
trips were planned, x-rg-internal: 1):
- Prague -> Český Krumlov (the assigned first candidate) was NOT planned or used: no Pexels VIDEO of Český Krumlov,
  Hluboká, Holašovice or Telč could be found by web search (photos only; pexels.com itself is not searchable from this
  machine), so there was nothing to verify by frames.
- Prague -> Telč (cmy2hr3kr016511ahs7fixpw3): 158 km, petrol 15.41, Czech 10-day vignette 12.5; no footage. Not used.
- Karlštejn -> Trosky Castle (cmy2hxpqt01af11ahxn8jcwyf): USED. Pexels has unmistakable aerial video of both castles.

HOOKS (5; none used before; the pick is the first thing heard and read, over Karlštejn from frame 0):
  1. "Ten days of Czech motorway cost us €13. Our whole drive: 96 minutes."   <- PICK: a cost against a time, both on
     the page, a small absurdity anyone who has bought a vignette knows, and not the petrol-vs-sticker shape again.
  2. "Two Czech castles, 129 km apart. The motorway sticker cost as much as the petrol."
  3. "We bought ten days of Czech motorway to drive between two castles."
  4. "€13 of petrol, €13 for a sticker: our road between two Czech castles."
  5. "Czechia's motorway sticker lasts ten days. We needed one afternoon."
STORY: problem (ten days of motorway bought for a 96-minute drive) -> turn (RoamGem had it on the day's bill before we
left: petrol €13, the 10-day vignette €13) -> payoff (by five, Trosky: two towers on a volcanic rock; day two, climb
them) -> soft close (ten days paid, 96 minutes used, two castles).

FACTS (all from RoamGem; trip planned on roamgem.com on 25 Dec 2026 as any visitor, no account, page + API read 25 Dec):
- Trip https://roamgem.com/trips/cmy2hxpqt01af11ahxn8jcwyf (GET https://roamgem.com/api/trips/cmy2hxpqt01af11ahxn8jcwyf;
  POST /api/trips/generate {Karlštejn, Czechia -> Trosky Castle, Czechia, 15-17 Jun 2027, budget 1500, own car, hotel,
  2 travellers}): "Karlštejn to Trosky Castle", car, 2 days, Drive 129 km, Whole trip €135, 6 checked gems.
- Day 1 "The drive": "129 km · 1 h 36" (API legs[0] km 129, hours 1.6) = the 96 minutes. Start Karlštejn, gem
  Besedické skály, Tonight Trosky Castle.
- Day 1 "Costs today": Petrol €13, Czech 10-day vignette €13, Hotel tonight €110, Day total €135 (API fuel 12.58,
  vignette "Czech 10-day vignette" 12.5, tolls 0, costs.cheaper null). Both ringed; the app beat opens on the drive
  line "129 km · 1 h 36" and scrolls down to the bill. The page rounds 12.5 to €13, and
  the video says what the page shows.
- Day 1 plan 17:00 "Arrive and explore Trosky Castle ruins at sunset / ... the iconic twin-tower basalt rock castle
  glowing in evening light." -> "By five, Trosky. Two towers on a volcanic rock." (no sunset is claimed: the footage
  is daylight.)
- Day 2 plan 09:00 "Visit Trosky Castle ruins / Climb the twin volcanic basalt towers of Trosky Castle for sweeping
  views over Bohemian Paradise." (ringed) -> "Day two, the plan said: climb them."
- Not used: day 1's 08:00 "Depart Karlštejn and visit Křivoklát Castle en route" (Křivoklát lies west of Karlštejn,
  the other way from Trosky, as far as we know: plan text to check in RoamGem); the page's "About 60 km a day" for a
  trip with one 129 km drive; the gems Besedické skály and Lion's view; Hrubá Skála.
- No claim about Czech vignette rules beyond this bill (other vignette lengths exist; none is mentioned).
- The story itself ("we", "we paid it") is the narrator's; no review, quote or person is invented as real.
FOOTAGE (Pexels License: free, commercial use, no attribution required; checked frame by frame that each shows the place):
- karl: Pexels 6362644 "Aerial View of a Castle in the Mountain" (page text: "Drone footage of Karlštejn Castle in
  stunning autumn scenery"): the Great Tower, the Marian Tower and the Imperial Palace stepping down the ridge above
  the village road. Unmistakable. Autumn trees: no season is named in the video.
- trosky: Pexels 7057687 "Aerial Footage of Trosky Castle": the two basalt plugs with the towers Baba and Panna over
  the fields of Bohemian Paradise. Unmistakable. Bare trees, blue sky.
- drive: Pexels 35585195 (khezez): anonymous car interior, no road or place (same clip as stories 9-11, 15).
- Ambience: filtered noise made in storykit. Music: Mixkit 184 (Mixkit Stock Music Free License; the bed of the
  best-converting ad, story 4).

  /tmp/claude-0/tts/bin/python productions/roamgem_reels/story16_karlstejn_trosky.py [a|b]
Screens first: node productions/roamgem_reels/story_capture.cjs /tmp/claude-0/rg_story16/cap productions/roamgem_reels/specs/story16_cap.json
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from storykit import Story  # noqa: E402

PX = "https://videos.pexels.com/video-files/{}/{}.mp4"
ROW = {"w": 294, "pad": 6}  # a whole bill row (label to amount), clear of the phone edge
SPEC = {
    "slug": "story16_karlstejn_trosky",
    "work": "/tmp/claude-0/rg_story16",
    "trip": "https://roamgem.com/trips/cmy2hxpqt01af11ahxn8jcwyf",
    "hooks": [
        "Ten days of Czech motorway cost us €13. Our whole drive: 96 minutes.",
        "Two Czech castles, 129 km apart. The motorway sticker cost as much as the petrol.",
        "We bought ten days of Czech motorway to drive between two castles.",
        "€13 of petrol, €13 for a sticker: our road between two Czech castles.",
        "Czechia's motorway sticker lasts ten days. We needed one afternoon.",
    ],
    "hook_pick": 0,
    "clips": {
        "karl": {"file_url": PX.format(6362644, "6362644-uhd_3840_2160_25fps")},
        "trosky": {"file_url": PX.format(7057687, "7057687-uhd_3840_2160_25fps")},
        "drive": {"file_url": PX.format(35585195, "15079198_1080_1920_30fps"), "vertical": True},
    },
    "music": {"file": "184.mp3", "url": "https://assets.mixkit.co/music/184/184.mp3", "start": 0.0},
    # Kokoro's English guess -> the Czech names (KARL-shtine, TROSS-kee)
    "phonemes": {"kˈɑːɹlʃtɛdʒən": "kˈɑːɹlʃtaɪn", "tɹˈɑːski": "tɹˈɔski"},
    "end_line": "Plan yours free",
    "b_max_lines": 2,  # B captions: at most two lines (Jarne's approved story style)
    "beats": [
        {"key": "h1", "say": "Ten days of Czech motorway | cost us thirteen euros.", "lead": 0.1, "pause": 0.25, "cut": True, "amb": "wind", "breath": 0.2,
         "hook": [["Ten days of Czech motorway: €13.", "white", "serif"]], "hook_secs": 99,
         "shot": {"kind": "clip", "clip": "karl", "start": 0.0, "x": 0.6, "push": 0.03, "tag": "KARLŠTEJN CASTLE · CZECHIA"}},
        {"key": "h2", "say": "Our whole drive? | Ninety-six minutes.", "lead": 0.05, "pause": 0.7, "cut": True, "amb": "wind",
         "hook": [["Ten days of Czech motorway: €13.", "white", "serif"], ["Our whole drive: 96 minutes.", "gold", "italic"]],
         "shot": {"kind": "clip", "clip": "karl", "start": 5.0, "x": 0.62, "push": 0.03, "tag": "KARLŠTEJN CASTLE · CZECHIA"}},
        {"key": "s1", "say": "Karlštejn to Trosky. | Two castles, | a hundred and twenty-nine kilometres apart.", "pause": 0.4, "amb": "road",
         "cap_b": "Karlštejn to Trosky: two castles, 129 km.",
         "shot": {"kind": "clip", "clip": "drive", "start": 1.2, "push": 0.04}},
        {"key": "s2", "say": "RoamGem had it on the day's bill. | Petrol, thirteen euros. | The ten-day vignette, | thirteen more.", "pause": 0.3, "amb": "road",
         "cap_b": "Petrol €13. The 10-day vignette: €13.",
         "shot": {"kind": "app", "page": "cap/day1_full.png", "boxes": "cap/day1_boxes.json", "bg_clip": "karl", "bg_at": 3.0, "bg_x": 0.6,
                  "from": "theDrive+130", "to": "petrol+40", "move": 0.4, "caption": "Day 1 of our trip: the drive and the costs",
                  "rings": [["petrol", 0.45, ROW], ["vignette", 0.68, ROW]]}},
        {"key": "s3", "say": "By five, | Trosky. | Two towers | on a volcanic rock.", "pause": 0.5, "amb": "wind", "cut": True,
         "cap_b": "By five: Trosky. Two towers on one rock.",
         "shot": {"kind": "clip", "clip": "trosky", "start": 0.5, "x": 0.53, "zoom0": 1.2, "cy": 0.62, "push": 0.04, "tag": "TROSKY CASTLE · BOHEMIAN PARADISE"}},
        {"key": "s4", "say": "Day two, | the plan said: | climb them.", "pause": 0.3, "amb": "road", "cut": True,
         "cap_b": "Day 2, the plan: climb the twin towers.",
         "shot": {"kind": "app", "page": "cap/day2_full.png", "boxes": "cap/day2_boxes.json", "bg_clip": "trosky", "bg_at": 3.0, "bg_x": 0.48,
                  "from": "trosky+120", "to": "trosky+130", "move": 0.5, "caption": "Day 2, the plan: Trosky Castle",
                  "rings": [["trosky", 0.3, {"x": 30, "w": 302, "y": 3884, "h": 180}]]}},
        {"key": "s5", "say": "Ten days of motorway, paid. | Ninety-six minutes, used. | And two castles.", "pause": 0.7, "amb": "wind", "cut": True,
         "cap_b": "Paid: ten days. Used: 96 minutes.",
         "shot": {"kind": "clip", "clip": "trosky", "start": 7.5, "x": 0.49, "zoom0": 1.22, "cy": 0.62, "push": 0.04}},
        {"key": "e", "say": "Plan yours free, at RoamGem dot com.", "pause": 1.2, "amb": "wind", "end": True,
         "shot": {"kind": "clip", "clip": "karl", "start": 9.8, "x": 0.63, "push": 0.04}},
    ],
}

if __name__ == "__main__":
    what = tuple(a for a in sys.argv[1:] if a in ("a", "b")) or ("a", "b")
    Story(SPEC).run(what)
