"""RoamGem STORY reel 21 (28 Dec, RoamGem 59): "Everyone goes to Vik for Iceland's black beach. 7.5 km away is this."
-- Reykjavik -> Vik (Iceland, south coast) by car in 2 days, told as one traveller's story (storykit.py says why). Rendered and
checked; not posted from here. The first RoamGem story in Iceland.

WHY THIS ANGLE (numbers 28 Dec): "Everyone goes to Hallstatt. 11 km away is this." did 583 views in a day: a famous named
place, a true number, and "this" on screen the moment it is said.

ROUTE BY FOOTAGE (28 Dec; one trip planned live, x-rg-internal: 1): Reykjavik -> Vik (cmy6qo9nu002vhhpoghxyty73): USED, its
one open gem of day 2 has two unmistakable Pexels videos. Meteora: only photos found on Pexels, so not planned.

HOOKS (5; none used before; the pick is the first thing heard and read, over moving footage of each place from frame 0):
  1. "Everyone goes to Vik for Iceland's black beach. 7.5 km away is this."   <- PICK: country and place named, true number,
     and the picture changes on "this".
  2. "Iceland's black beach has a neighbour. Only 72 people reviewed it."
  3. "Driving to Vik? Turn off just before it. This is why."
  4. "Reykjavik to Vik: this beach is on the way, and it doesn't end."
  5. "We drove to Vik for the black beach. We found a longer one first."
STORY: problem (the plan was a waterfall, then Vik) -> turn (RoamGem's day 2 has a gem between Selfoss and Vik) -> how (the
road it is on) -> payoff (the view) -> honest catch (nesting season) -> Vik in the evening -> soft close.

FACTS (from RoamGem; trip planned on roamgem.com on 28 Dec 2026 as any visitor, no account, page + API read 28 Dec):
- Trip https://roamgem.com/trips/cmy6qo9nu002vhhpoghxyty73 (POST /api/trips/generate {Reykjavik, Iceland -> Vik, Iceland,
  15-17 Jun 2027, budget 1500, car, 2 travellers}): 2 days, 184 km (55 + 129).
- Day 2 "Selfoss to Vik", 129 km, 1 h 42. Under "The drive": Start Selfoss, Gem The Endless Black Beach, End Vik (ringed).
- Day 2 "Gems on the way": The Endless Black Beach, "Real place, rated 4.9 by 72 Google reviewers" (ringed), Dyrhólavegur.
- Day 2 plan: 12:00 Skógafoss, 17:00 "Arrive and settle in Vik".
- 7.5 km = STRAIGHT LINE from the trip's Vik stop (63.4186, -19.0050) to the gem (63.4080686, -19.1544549): 7.53 km. Said on
  screen ("in a straight line from Vik"). By road it is further: the trip's route line passes the gem at 2.8 km, and from that
  point it is 12.6 km to Vik.
OUR OWN, not named by RoamGem: "from the cliffs at Dyrhólaey" (Dyrhólavegur is the road to that headland; the gem's Google photo
and clip endB are taken from its edge) and the nesting-season closure (web search 28 Dec: guidetoiceland.is, icelandmonitor.mbl.is
2018, adventures.is; dates differ per source, so none is given).
- The story itself ("we") is the narrator's; no review, quote or person is invented as real.
FOOTAGE (Pexels License: free, commercial use, no attribution required; checked by frames):
- endA, endB: Jonathan Schmer 11919314 "A Black Sand Beach in Iceland" and 11919257 "High Angle View a Black Sand Beach in
  Iceland". The pages say only "Iceland"; proof of the place: the same view as the gem's own Google photo on the trip page
  (straight black beach to the horizon, sea left, brown plain with pools right, the cliff edge in front).
- vik, stacks: Edgaras Mascinskas 17706153 "Black Sand Beach Iceland Drone": Vik's bay with the Reynisdrangar sea stacks and
  Reynisfjall, unmistakable (from 18 s; at 12-17 s the stacks with the Dyrhólaey headland behind them).
- skoga: Eugenio Manghi 20218339 "Skogafoss - Iceland 2" (named).
- Ambience: filtered noise made in storykit. Music: Mixkit 188 (Mixkit Stock Music Free License).

  /tmp/claude-0/tts/bin/python productions/roamgem_reels/story21_vik_endless_beach.py [a|b]
Screens first: node productions/roamgem_reels/story_capture.cjs /tmp/claude-0/rg_story21/cap productions/roamgem_reels/specs/story21_cap.json
"""
import os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from storykit import Story  # noqa: E402

PX = "https://videos.pexels.com/video-files/{}/{}.mp4"
VIK = PX.format(17706153, "17706153-hd_2048_1080_30fps")
VIK_TAG, END_TAG = "VIK · ICELAND", "THE ENDLESS BLACK BEACH · ICELAND"
HOOK1 = ["Everyone goes to Vik for Iceland's black beach.", "white", "serif"]
APP = {"kind": "app", "page": "cap/day2_full.png", "boxes": "cap/day2_boxes.json", "bg_clip": "endB", "bg_at": 2.0, "bg_x": 0.6}
WORK = "/tmp/claude-0/rg_story21"
SPEC = {
    "slug": "story21_vik_endless_beach",
    "work": WORK,
    "trip": "https://roamgem.com/trips/cmy6qo9nu002vhhpoghxyty73",
    "hooks": [
        "Everyone goes to Vik for Iceland's black beach. 7.5 km away is this.",
        "Iceland's black beach has a neighbour. Only 72 people reviewed it.",
        "Driving to Vik? Turn off just before it. This is why.",
        "Reykjavik to Vik: this beach is on the way, and it doesn't end.",
        "We drove to Vik for the black beach. We found a longer one first.",
    ],
    "hook_pick": 0,
    "clips": {
        "vik": {"file_url": VIK}, "vikpan": {"file_url": VIK, "vertical": True},
        "endA": {"file_url": PX.format(11919314, "11919314-hd_1920_1080_24fps")},
        "endB": {"file_url": PX.format(11919257, "11919257-hd_1920_1080_24fps")},
        "skoga": {"file_url": PX.format(20218339, "20218339-uhd_2560_1440_25fps")},
    },
    "music": {"file": "188.mp3", "url": "https://assets.mixkit.co/music/188/188.mp3", "start": 0.0},
    # Kokoro's English reading -> the local sounds
    "phonemes": {"vˈɪk": "vˈiːk", "skˈɑːɡɐfˌɑːs": "skˈoʊɡɐfˌɔːs", "dˈɪrhəlˌiːi": "dˈɪɹhoʊlˌaɪ", "dˈɪrhəlˌeɪvɡɚ": "dˈɪɹhoʊlɐvˌeɪɡʊɹ"},
    "end_line": "Plan yours free",
    "b_max_lines": 2,
    "beats": [
        {"key": "h1", "say": "Everyone goes to Vik | for Iceland's black beach.", "lead": 0.1, "pause": 0.2, "cut": True, "amb": "wind", "breath": 0.08,
         "hook": [HOOK1], "hook_secs": 99,
         "shot": {"kind": "clip", "clip": "vikpan", "start": 0.0, "push": 0.0, "tag": VIK_TAG}},
        {"key": "h2", "say": "Seven and a half kilometres away | is this.", "lead": 0.05, "pause": 1.0, "cut": True, "amb": "falls", "breath": 0.1,
         "hook": [["7.5 km away is this.", "gold", "serif"]],
         "shot": {"kind": "clip", "clip": "endA", "start": 0.2, "x": 0.7, "push": 0.04, "tag": "7.5 KM IN A STRAIGHT LINE FROM VIK"}},
        {"key": "s1", "say": "Our plan was Skógafoss, | then Vik.", "pause": 0.45, "amb": "falls", "cut": True,
         "cap_b": "Our plan was Skógafoss, then Vik.",
         "shot": {"kind": "clip", "clip": "skoga", "start": 0.5, "x": 0.46, "push": 0.05, "tag": "SKÓGAFOSS · ICELAND"}},
        {"key": "s2", "say": "Then RoamGem found a gem | between Selfoss and Vik.", "pause": 0.5, "amb": "wind",
         "cap_b": "RoamGem found a gem before Vik.",
         "shot": {**APP, "from": "driveLine+250", "to": "gem+40", "move": 0.4, "caption": "Day 2 of our trip: Selfoss to Vik",
                  "rings": [["gem", 0.42, {"y": 2246, "h": 53, "pad": 3}]]}},
        {"key": "s3", "say": "The Endless Black Beach. | Four point nine, | from only seventy-two reviews.", "pause": 0.5, "amb": "wind", "cut": True,
         "cap_b": "4.9, from only 72 reviews.",
         "shot": {**APP, "from": "rating+-120", "to": "rating+-70", "move": 0.4, "caption": "Day 2, under “Gems on the way”",
                  "rings": [["rating", 0.4, {"x": 46, "w": 266, "pad": 3}]]}},
        {"key": "s4", "say": "Before Vik, | turn off at Dyrhólavegur, | and look down from the cliffs.", "pause": 0.4, "amb": "wind", "cut": True,
         "cap_b": "Turn off at Dyrhólavegur.",
         "shot": {"kind": "clip", "clip": "endB", "start": 0.0, "x": 0.6, "push": 0.05, "tag": END_TAG}},
        {"key": "s5", "say": "Black sand, | white surf, | and no end in sight.", "pause": 0.6, "amb": "falls",
         "cap_b": "Black sand. No end in sight.",
         "shot": {"kind": "clip", "clip": "endA", "start": 3.4, "x": 0.86, "push": 0.06}},
        {"key": "s6", "say": "In nesting season it can close, | so check before you go.", "pause": 0.45, "amb": "wind", "cut": True,
         "cap_b": "Nesting season? It can close.",
         "shot": {"kind": "clip", "clip": "vik", "start": 11.6, "x": 0.5, "push": 0.04}},
        {"key": "s7", "say": "By evening, | we were in Vik.", "pause": 0.8, "amb": "wind", "cut": True,
         "cap_b": "By evening, we were in Vik.",
         "shot": {"kind": "clip", "clip": "vik", "start": 24.0, "x": 0.6, "push": 0.04, "tag": VIK_TAG}},
        {"key": "e", "say": "Plan yours free, at RoamGem dot com.", "pause": 1.2, "amb": "wind", "end": True,
         "shot": {"kind": "clip", "clip": "endB", "start": 3.4, "x": 0.68, "push": 0.04}},
    ],
}


def clips(st):
    """The hook's pan over Vik's bay (black beach -> the sea stacks), and the two gem clips with their shadows opened up (the
    black sand is almost pure black in the source, so its texture was lost on a phone; endA's green cast in the shadows is taken out)."""
    d = os.path.join(WORK, "clips"); pan = os.path.join(d, "vikpan.mp4")
    if not os.path.exists(pan):
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", "17.8", "-t", "4", "-i", st.clip_path("vik"), "-an", "-crf", "15", "-vf",
                        "scale=-2:1920:flags=lanczos,crop=1080:1920:'(iw-1080)*(0.70-0.33*min(t/3.4,1))':0,unsharp=5:5:0.4", pan], check=True)
    for k in ("endA", "endB"):
        done = os.path.join(d, k + ".lifted")
        if os.path.exists(done): continue
        p = st.clip_path(k); tmp = p + ".tmp.mp4"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", p, "-an", "-crf", "15", "-vf", "eq=gamma=1.35:saturation=1.05," + ("colorbalance=rs=0.07:gs=-0.07:bs=0.0," if k == "endA" else "") + "unsharp=5:5:0.5", tmp], check=True)
        os.replace(tmp, p); open(done, "w").close()


if __name__ == "__main__":
    what = tuple(a for a in sys.argv[1:] if a in ("a", "b")) or ("a", "b")
    story = Story(SPEC); clips(story); story.run(what)
