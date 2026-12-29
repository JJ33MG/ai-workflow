"""RoamGem STORY reel 22 (29 Dec, RoamGem 60): "Everyone goes to Santorini. 2.5 hours from Thessaloniki is this."
-- Thessaloniki -> Kalabaka (Meteora, Greece) by car in 2 days, told as one traveller's story (storykit.py says why).

WHY THIS ANGLE (numbers 29 Dec): "Everyone goes to Hallstatt. 11 km away is this." 626 views in a day and a half; a famous name, a
true number, and "this" on screen the moment it is said. New since 28 Dec (Jarne: show every reason to use RoamGem, not only the
tolls): one story shows the drive, the costs with the night, a gem and the plan of day 2.

ROUTE BY FOOTAGE (29 Dec; three trips planned live, x-rg-internal: 1, 15-17 Jun 2027, car, 2 travellers):
- Thessaloniki -> Kalabaka (cmy864ylh004k4jhfemgbofhg): USED: an open gem of day 1 is a viewpoint, rated 4.9 by 150.
- Paris -> Étretat (cmy864z8c007o4jhf1nai2lih): 207 km, gem L'Œil du Panda 4.8 by 800; five named Pixabay clips: a next story.
- Strasbourg -> Colmar (cmy86515g007r4jhfsoljtjeb): 73 km, day 2 starts in Eguisheim; two named Pixabay clips.

HOOKS (5; none used before):
  1. "Everyone goes to Santorini. 2.5 hours from Thessaloniki is this."   <- PICK: a name everybody knows, a true number, and the
     picture changes on "this".
  2. "We skipped the Greek islands and drove inland. Look."
  3. "In Greece, monasteries stand on towers of rock. You can drive there."
  4. "Two days in Greece, €70 for two. This was the view."
  5. "This Greek viewpoint has 150 reviews. It should have thousands."
FACTS (trip planned on roamgem.com on 29 Dec 2026 as any visitor, page + API read 29 Dec):
- Trip https://roamgem.com/trips/cmy864ylh004k4jhfemgbofhg: 2 days, 227 km, 2 h 30 (day 1 "Thessaloniki to Kalabaka").
- "Costs today", day 1: Petrol €26, Tolls €9, Campsite tonight €35, Day total €70 (estimate); whole trip €70; food not included.
- Day 1 "Gems on the way": Viewpoint Meteora, "Real place, rated 4.9 by 150 Google reviewers".
- Day 2: 09:00 "Explore the Meteora Monasteries" ("the iconic rock-top monasteries"), 13:30 "Hike the Meteora Scenic Trails"
  ("footpaths between the rocks"), 19:30 dinner in Kalabaka.
- The story itself ("we") is the narrator's; no review, quote or person is invented as real. "Everyone goes to Santorini" is a
  manner of speaking. No line says a clip was filmed from the viewpoint.
FOOTAGE (Pixabay Content License: free, commercial use; fetched through the Brain's own Pixabay API key, POST /api/stock/videos;
places named in the clips' own tags and checked by frames): santo 64731 (dimim, Santorini), mon 161009 and cliff 161010 (monastery,
Meteora, Kalabaka), towers 222631 (Meteora), sunset 926 (Meteora; only the parts without people).
Music: Mixkit 184 (Mixkit Stock Music Free License). Ambience: filtered noise made in storykit.

  /tmp/claude-0/tts/bin/python productions/roamgem_reels/story22_meteora_viewpoint.py [a|b]
Screens first: node productions/roamgem_reels/story_capture.cjs /tmp/claude-0/rg_story22/cap productions/roamgem_reels/specs/story22_cap.json
"""
import os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from storykit import Story  # noqa: E402

PB = "https://ai-workflow-production-4c95.up.railway.app/files/stock/pixabay-{}.mp4"
TAG = "METEORA · GREECE"
D1 = {"kind": "app", "page": "cap/day1_full.png", "boxes": "cap/day1_boxes.json", "bg_clip": "towers", "bg_at": 3.0, "bg_x": 0.6}
D2 = {"kind": "app", "page": "cap/day2_full.png", "boxes": "cap/day2_boxes.json", "bg_clip": "towers", "bg_at": 8.0, "bg_x": 0.6}
SPEC = {
    "slug": "story22_meteora_viewpoint",
    "work": "/tmp/claude-0/rg_story22",
    "trip": "https://roamgem.com/trips/cmy864ylh004k4jhfemgbofhg",
    "hooks": [
        "Everyone goes to Santorini. 2.5 hours from Thessaloniki is this.",
        "We skipped the Greek islands and drove inland. Look.",
        "In Greece, monasteries stand on towers of rock. You can drive there.",
        "Two days in Greece, €70 for two. This was the view.",
        "This Greek viewpoint has 150 reviews. It should have thousands.",
    ],
    "hook_pick": 0,
    # the monastery on its rock is wider than a 9:16 crop: shown whole (storykit "fit")
    "clips": {k: {"file_url": PB.format(i), **o} for k, i, o in (("santo", 64731, {}), ("mon", 161009, {"fit": 0.72}), ("cliff", 161010, {"fit": 0.84}),
                                                                 ("towers", 222631, {}), ("sunset", 926, {}))},
    "music": {"file": "184.mp3", "url": "https://assets.mixkit.co/music/184/184.mp3", "start": 0.0},
    # Kokoro's English reading -> the local sounds
    "phonemes": {"mˈiːɾɪˌɔːɹə": "mɛtˈɛoʊɹə", "θˈɛsɐlˌɑːnɪki": "θˌɛsɐlənˈiːki"},
    "end_line": "Plan yours free",
    "b_max_lines": 2,
    "beats": [
        {"key": "h1", "say": "Everyone goes to Santorini.", "lead": 0.1, "pause": 0.2, "cut": True, "amb": "wind", "breath": 0.08,
         "hook": [["Everyone goes to Santorini.", "white", "serif"]], "hook_secs": 99,
         "shot": {"kind": "clip", "clip": "santo", "start": 0.5, "x": 0.18, "push": 0.04, "tag": "SANTORINI · GREECE"}},
        {"key": "h2", "say": "Two and a half hours from Thessaloniki | is this.", "lead": 0.05, "pause": 1.1, "cut": True, "amb": "wind", "breath": 0.1,
         "hook": [["2.5 hours from Thessaloniki is this.", "gold", "serif"]], "hook_secs": 99,
         "shot": {"kind": "clip", "clip": "mon", "start": 13.0, "x": 0.4, "push": 0.05}},
        {"key": "s1", "say": "Meteora. | Monasteries, on top of towers of rock.", "pause": 0.45, "amb": "wind", "cut": True,
         "cap_b": "Monasteries, on top of towers of rock.",
         "shot": {"kind": "clip", "clip": "cliff", "start": 0.0, "x": 0.1, "push": 0.05, "tag": TAG}},
        {"key": "s2", "say": "RoamGem counted the drive for us: | petrol, tolls and a campsite, | about seventy euros.", "pause": 0.45, "amb": "road", "cut": True,
         "cap_b": "Petrol, tolls, campsite: about €70.",
         "shot": {**D1, "from": "costs+-60", "to": "costs+90", "move": 0.5, "caption": "Day 1 of our trip: the costs",
                  "rings": [["total", 0.62, {"x": 26, "w": 308, "pad": 3}]]}},
        {"key": "s3", "say": "It found a viewpoint, too. | Four point nine, | from only a hundred and fifty reviews.", "pause": 0.5, "amb": "wind", "cut": True,
         "cap_b": "A viewpoint: 4.9, only 150 reviews.",
         "shot": {**D1, "from": "rating+-170", "to": "rating+-90", "move": 0.4, "caption": "Day 1, under “Gems on the way”",
                  "rings": [["rating", 0.45, {"x": 46, "w": 266, "pad": 3}]]}},
        {"key": "s4", "say": "Day two was planned, hour by hour. | The monasteries first.", "pause": 0.4, "amb": "wind", "cut": True,
         "cap_b": "Day 2: the monasteries first.",
         "shot": {**D2, "from": "mon+40", "to": "mon+130", "move": 0.5, "caption": "Day 2 of our trip: the plan",
                  "rings": [["mon", 0.35, {"x": 26, "w": 308, "pad": 3}]]}},
        {"key": "s5", "say": "Then the footpaths, | in between the rocks.", "pause": 0.5, "amb": "wind", "cut": True,
         "cap_b": "Then the paths between the rocks.",
         "shot": {"kind": "clip", "clip": "towers", "start": 2.6, "x": 0.29, "push": 0.05, "tag": TAG}},
        {"key": "s6", "say": "And in the evening, | just this.", "pause": 1.2, "amb": "wind", "cut": True,
         "cap_b": "And in the evening, just this.",
         "shot": {"kind": "clip", "clip": "sunset", "start": 0.1, "x": 0.35, "push": 0.05}},
        {"key": "e", "say": "Plan yours free, at RoamGem dot com.", "pause": 1.2, "amb": "wind", "end": True,
         "shot": {"kind": "clip", "clip": "mon", "start": 17.5, "x": 0.42, "push": 0.04}},
    ],
}

def lift(st):
    """The two monastery clips are flat and dark (drone log look): shadows opened, a little contrast and colour back."""
    for k in ("mon", "cliff"):
        p = st.clip_path(k); done = p.replace(".mp4", ".lifted")
        if os.path.exists(done): continue
        tmp = p + ".tmp.mp4"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", p, "-an", "-crf", "15", "-vf", "eq=gamma=1.28:contrast=1.14:saturation=1.3,unsharp=5:5:0.5", tmp], check=True)
        os.replace(tmp, p); open(done, "w").close()


def sunset(st):
    """The three seconds of evening light in clip 926, slowed down, so the shot lasts as long as its line."""
    p = os.path.join(SPEC["work"], "clips", "sunset.mp4")
    if os.path.exists(p): return
    src = st.clip_path("sunset"); raw = src + ".raw.mp4"; os.replace(src, raw)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", "31.72", "-t", "2.95", "-i", raw, "-an", "-crf", "15",
                    "-vf", "setpts=1.6*PTS,minterpolate=fps=30:mi_mode=blend", p], check=True)


if __name__ == "__main__":
    what = tuple(a for a in sys.argv[1:] if a in ("a", "b")) or ("a", "b")
    story = Story(SPEC); sunset(story); lift(story); story.run(what)
