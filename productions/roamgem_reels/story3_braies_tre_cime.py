"""RoamGem STORY reel 3 (22 Dec, for the paid Meta test): "Everyone stops at Lago di Braies. Our plan had one more stop."
-- famous Dolomites lake -> the gem RoamGem added that same day, told as one traveller's story (storykit.py says why).
Not uploaded, not in the library: for Jarne's yes before the campaign (CLAUDE.md "Ad videos first").

HOOKS (5; never one used before; the pick is the first thing heard and read, over moving Braies footage from frame 0):
  1. "Everyone stops at Lago di Braies. Our plan had one more stop."   <- PICK: the famous name in the first four words,
     a person ("our plan"), and an open question (which stop?) that only the Tre Cime payoff answers.
  2. "We almost left the Dolomites with only the Lago di Braies photo."
  3. "The lake was the postcard. The three peaks were the day."
  4. "Lago di Braies at one. The Tre Cime trail by evening. One app planned both."
  5. "Our app looked at Lago di Braies and said: keep driving."
STORY: problem (Braies is the photo everyone already has) -> turn (RoamGem's day 1 had one gem: the trail to the Tre Cime,
4.9 from 207 Google reviewers) -> payoff (the three peaks in and out of the clouds) -> soft close.

FACTS (all from RoamGem; trip planned on roamgem.com on 22 Dec as any visitor, no account, page + API read 22 Dec):
- Trip https://roamgem.com/trips/cmxz19dw0003xb39s6h7btl0g (GET https://roamgem.com/api/trips/cmxz19dw0003xb39s6h7btl0g;
  POST /api/trips/generate {Innsbruck -> Cortina d'Ampezzo, 15-17 Jun 2027, car, hotel, 2 travellers}):
  "Innsbruck to Cortina d'Ampezzo", car, 2 days, 164 km, 2 h 42; whole trip €151 (estimate).
- Day 1, "The day", 13:00 "Scenic stop at Lago di Braies (Pragser Wildsee) and drive via Dobbiaco toward Cortina".
- Day 1 gem (timeline "Gem: Tre Cime di Lavaredo - partenza del sentiero, Hike · Rated 4.9 on Google"; card "Real place,
  rated 4.9 by 207 Google reviewers"); the gem is the trailhead pin, so the video says "the trail to the Tre Cime".
- Not said: distances or times between the lake and the trail (the app shows none), crowd numbers, the private toll road
  to the trailhead.
- The story itself ("we", "this was the day") is the narrator's; no review, quote or person is invented as real.
FOOTAGE (Pexels License: free, commercial use, no attribution required; checked frame by frame that each shows the place):
- braies_a: Pexels 27425128 (Attila Pergel), location Lake Braies; the Seekofel wall over the lake, autumn larches.
- braies_b: Pexels 27425171 (Attila Pergel), location Lake Braies; the same Seekofel wall mirrored in the lake.
- drive: Pexels 35585195 "Sunlit interior of a car steering wheel view" (khezez): anonymous car interior, no road or place.
- trecime_b: Pexels 15708462 "Low Clouds over the Three Peaks of Lavaredo", trecime_c: Pexels 15708465 "The Three Peaks
  of Lavaredo under a Cloudy Sky" (both Zlatin Georgiev): the three north faces of the Tre Cime di Lavaredo, unmistakable.
  A 9:16 crop cut the group in half, so both run whole at 70% height over a blurred copy (storykit clip "fit").
- Ambience: filtered noise made in storykit (no outside source). Music: Mixkit 443 (Mixkit Stock Music Free License).

  /tmp/claude-0/tts/bin/python productions/roamgem_reels/story3_braies_tre_cime.py [a|b]
Screens first: node productions/roamgem_reels/story_capture.cjs /tmp/claude-0/story/s3/cap productions/roamgem_reels/specs/story3_cap.json
"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from storykit import Story  # noqa: E402

PX = "https://videos.pexels.com/video-files/{}/{}.mp4"
SPEC = {
    "slug": "story3_braies_tre_cime",
    "work": "/tmp/claude-0/story/s3",
    "trip": "https://roamgem.com/trips/cmxz19dw0003xb39s6h7btl0g",
    "hooks": [
        "Everyone stops at Lago di Braies. Our plan had one more stop.",
        "We almost left the Dolomites with only the Lago di Braies photo.",
        "The lake was the postcard. The three peaks were the day.",
        "Lago di Braies at one. The Tre Cime trail by evening. One app planned both.",
        "Our app looked at Lago di Braies and said: keep driving.",
    ],
    "hook_pick": 0,
    "clips": {
        "braies_a": {"file_url": PX.format(27425128, "12140270_1440_2560_30fps"), "vertical": True},
        "braies_b": {"file_url": PX.format(27425171, "12140310_1440_2560_30fps"), "vertical": True},
        "drive": {"file_url": PX.format(35585195, "15079198_1080_1920_30fps"), "vertical": True},
        # the three towers are wider than a 9:16 crop: shown whole at 70% of the frame height (storykit "fit")
        "trecime_b": {"file_url": PX.format(15708462, "15708462-uhd_2560_1440_24fps"), "fit": 0.7},
        "trecime_c": {"file_url": PX.format(15708465, "15708465-uhd_2560_1440_24fps"), "fit": 0.7},
    },
    "music": {"file": "443.mp3", "url": "https://assets.mixkit.co/music/443/443.mp3", "start": 0.0},
    # Kokoro's English reading -> the Italian sounds
    "phonemes": {"lˈeɪɡoʊ di bɹˈeɪəz": "lˈɑːɡoʊ di bɹˈɑːjɛs", "tɹˈiː sˈaɪm": "tɹˈeɪ tʃˈiːmeɪ"},
    "end_line": "Plan yours free",
    "b_max_lines": 2,  # B captions: at most two lines (Jarne's approved story style)
    "beats": [
        {"key": "h1", "say": "Everyone stops at Lago di Braies.", "lead": 0.1, "pause": 0.3, "cut": True, "amb": "wind",
         "hook": [["Everyone stops at Lago di Braies.", "white", "serif"]], "hook_secs": 99,
         "shot": {"kind": "clip", "clip": "braies_a", "start": 0.0, "push": 0.03, "tag": "LAGO DI BRAIES · ITALY"}},
        {"key": "h2", "say": "Our plan had one more stop.", "lead": 0.05, "pause": 0.7, "cut": True, "amb": "wind",
         "hook": [["Everyone stops at Lago di Braies.", "white", "serif"], ["Our plan had one more stop.", "gold", "italic"]],
         "shot": {"kind": "clip", "follow": True, "push": 0.03, "tag": "LAGO DI BRAIES · ITALY"}},
        {"key": "s1", "say": "The lake is beautiful. | And everyone you know | has that photo.", "pause": 0.5, "amb": "wind",
         "cap_b": "Everyone has that photo.",
         "shot": {"kind": "clip", "clip": "braies_b", "start": 0.5, "push": 0.04}},
        {"key": "s2", "say": "RoamGem had one more stop | for that same day.", "pause": 0.4, "amb": "wind",
         "cap_b": "RoamGem had one more stop that day.",
         "shot": {"kind": "app", "page": "cap/day1_full.png", "boxes": "cap/day1_boxes.json", "bg_clip": "braies_b", "bg_at": 6.0,
                  "from": "daytitle+150", "to": "tlGem+10", "move": 0.5, "caption": "Day 1 of our trip: Innsbruck to Cortina",
                  "rings": [["tlGem", 0.55, {"x": 22, "w": 316, "h": 128}]]}},
        {"key": "s3", "say": "The trail to the Tre Cime. | Rated four point nine, | by over two hundred people on Google.", "pause": 0.5, "amb": "wind", "cut": True,
         "cap_b": "Tre Cime trail: 4.9 stars, 207 reviews.",
         "shot": {"kind": "app", "page": "cap/day1_full.png", "boxes": "cap/day1_boxes.json", "bg_clip": "braies_b", "bg_at": 6.0,
                  "from": "cardGem+-150", "to": "cardGem+-90", "move": 0.6, "caption": "The gem it found, checked on Google",
                  "rings": [["cardRated", 0.3, {"pad": 3}]]}},
        {"key": "s4", "say": "So after the lake, | we kept driving.", "pause": 0.5, "amb": "road",
         "cap_b": "So after the lake, we kept driving.",
         "shot": {"kind": "clip", "clip": "drive", "start": 1.2, "push": 0.04}},
        {"key": "s5", "say": "And there they were. | Three peaks, | in and out of the clouds.", "pause": 0.9, "amb": "wind",
         "cap_b": "Three peaks, in and out of the clouds.",
         "shot": {"kind": "clip", "clip": "trecime_b", "start": 0.0, "x": 0.4, "push": 0.04, "tag": "TRE CIME DI LAVAREDO · ITALY"}},
        {"key": "s6", "say": "The lake was the postcard. | This was the day.", "pause": 0.8, "amb": "wind",
         "cap_b": "The lake was the photo. This was the day.",
         "shot": {"kind": "clip", "clip": "trecime_c", "start": 0.0, "x": 0.2, "push": 0.04}},
        {"key": "e", "say": "Plan yours free, at RoamGem dot com.", "pause": 1.4, "amb": "wind", "end": True,
         "shot": {"kind": "clip", "follow": True, "push": 0.04}},
    ],
}

if __name__ == "__main__":
    what = tuple(a for a in sys.argv[1:] if a in ("a", "b")) or ("a", "b")
    Story(SPEC).run(what)
