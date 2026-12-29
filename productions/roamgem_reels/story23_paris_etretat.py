"""RoamGem STORY reel 23 (29 Dec, RoamGem 61): "Everyone goes to Paris. 207 km away is this."
-- Paris -> Étretat (Normandy, France) by car, told as one traveller's story (storykit.py says why).

WHY THIS ANGLE (numbers 29 Dec): the "Everyone goes to X. N km away is this." shape did 626 (Hallstatt), 165 (Braies); a famous name
plus a true number wins. This one shows the plan of the day and the costs with the night (Jarne, 28 Dec: every reason, not only tolls).

NOT SAID ON PURPOSE: the trip's own gem of day 1, L'Œil du Panda (4.8 by 800), is a small cave in the cliff edge. A town order of 28
April 2025 forbids the cliff edge and some of these spots (web search 29 Dec: avygeo.com, altituderando.com); whether this cave is on
the list was not clear, so we never send people there. The gem's name and photo are kept out of every app shot, and the story says to
stay back from the edge. (RoamGem no longer offers it: OFF_LIMITS in its gemFilter.ts, 29 Dec.)

HOOKS (5; none used before):
  1. "Everyone goes to Paris. 207 km away is this."   <- PICK
  2. "Under three hours from Paris, the land just stops."
  3. "One day out of Paris: €74, and these cliffs."
  4. "Leave Paris at eight. Stand here by half past five."
  5. "We gave up one day in Paris. We got this."
FACTS (trip planned on roamgem.com on 29 Dec 2026 as any visitor, x-rg-internal: 1, page + API read 29 Dec):
- Trip https://roamgem.com/trips/cmy864z8c007o4jhf1nai2lih {Paris, France -> Étretat, France, 15-17 Jun 2027, car, 2 travellers}:
  2 days, 207 km, 2 h 48 (day 1 "Paris to Étretat"; the 207 km is by road).
- "Costs today", day 1: Petrol €24, Tolls €14, Campsite tonight €35, Day total €74 (estimate; food not included).
- Day 1 plan: 08:00 Depart Paris; 13:00 "Explore Rouen's historic old town and have lunch"; 17:30 "Arrive in Étretat and walk the
  famous clifftop paths", "golden light on the iconic chalk arches and sea stacks".
OUR OWN: "stay well back from the edge" (the town order above; 5 metres is the distance those pages name).
- The story itself ("we") is the narrator's; no review, quote or person is invented as real.
FOOTAGE (Pixabay Content License, fetched through the Brain's own Pixabay API key, POST /api/stock/videos; places named in the clips'
own tags and checked by frames): paris 215421 (Yago_Trillo, Eiffel Tower and the Seine); needle 88511, arch 88507, bay 88508, top
88509 (Étretat: the Porte d'Aval arch and the Aiguille). Not used: 26603 (tagged Étretat, but its green cliff does not match).
Music: Mixkit 188 (Mixkit Stock Music Free License). Ambience: filtered noise made in storykit.

  /tmp/claude-0/tts/bin/python productions/roamgem_reels/story23_paris_etretat.py [a|b]
Screens first: node productions/roamgem_reels/story_capture.cjs /tmp/claude-0/rg_story23/cap productions/roamgem_reels/specs/story23_cap.json
"""
import os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from storykit import Story  # noqa: E402

PB = "https://ai-workflow-production-4c95.up.railway.app/files/stock/pixabay-{}.mp4"
TAG = "ÉTRETAT · NORMANDY"
D1 = {"kind": "app", "page": "cap/day1_full.png", "boxes": "cap/day1_boxes.json", "bg_clip": "arch", "bg_at": 6.0, "bg_x": 0.8}
SPEC = {
    "slug": "story23_paris_etretat",
    "work": "/tmp/claude-0/rg_story23",
    "trip": "https://roamgem.com/trips/cmy864z8c007o4jhf1nai2lih",
    "hooks": [
        "Everyone goes to Paris. 207 km away is this.",
        "Under three hours from Paris, the land just stops.",
        "One day out of Paris: €74, and these cliffs.",
        "Leave Paris at eight. Stand here by half past five.",
        "We gave up one day in Paris. We got this.",
    ],
    "hook_pick": 0,
    "clips": {k: {"file_url": PB.format(i)} for k, i in (("paris", 215421), ("needle", 88511), ("arch", 88507), ("bay", 88508), ("top", 88509))},
    "music": {"file": "188.mp3", "url": "https://assets.mixkit.co/music/188/188.mp3", "start": 0.0},
    # Kokoro's English reading -> the French sounds
    "phonemes": {"ɪtɹˈɛɾæt": "ˌeɪtɹətˈɑː", "ɹˈaʊən": "ɹuːˈɑːn"},
    "end_line": "Plan yours free",
    "b_max_lines": 2,
    "beats": [
        {"key": "h1", "say": "Everyone goes to Paris.", "lead": 0.1, "pause": 0.25, "cut": True, "amb": "wind", "breath": 0.08,
         "hook": [["Everyone goes to Paris.", "white", "serif"]], "hook_secs": 99,
         "shot": {"kind": "clip", "clip": "paris", "start": 1.0, "x": 0.3, "push": 0.04, "tag": "PARIS · FRANCE"}},
        {"key": "h2", "say": "Two hundred and seven kilometres away | is this.", "lead": 0.05, "pause": 1.2, "cut": True, "amb": "falls", "breath": 0.1,
         "hook": [["207 km away is this.", "gold", "serif"]], "hook_secs": 99,
         "shot": {"kind": "clip", "clip": "needle", "start": 2.0, "x": 0.42, "push": 0.0}},
        {"key": "s1", "say": "Étretat, in Normandy. | White cliffs, | straight out of the sea.", "pause": 0.45, "amb": "falls", "cut": True,
         "cap_b": "White cliffs, straight out of the sea.",
         "shot": {"kind": "clip", "clip": "arch", "start": 2.0, "x": 0.88, "push": 0.04, "tag": TAG}},
        {"key": "s2", "say": "RoamGem counted the road | and the campsite: | seventy-four euros.", "pause": 0.45, "amb": "road", "cut": True,
         "cap_b": "Petrol, tolls, campsite: about €74.",
         "shot": {**D1, "from": "costs+165", "to": "costs+215", "move": 0.5, "caption": "Day 1 of our trip: the costs",
                  "rings": [["total", 0.5, {"x": 26, "w": 308, "pad": 3}]]}},
        {"key": "s3", "say": "And it planned the day. | Lunch in Rouen, on the way.", "pause": 0.35, "amb": "road", "cut": True,
         "cap_b": "Lunch in Rouen, on the way.",
         "shot": {**D1, "from": "rouen+20", "to": "rouen+60", "move": 0.4, "caption": "Day 1 of our trip: the plan",
                  "rings": [["rouen", 0.5, {"x": 26, "w": 308, "pad": 3}]]}},
        {"key": "s4", "say": "Half past five: | the clifftop, | in the evening light.", "pause": 0.4, "amb": "wind",
         "cap_b": "Half past five: the clifftop.",
         "shot": {**D1, "from": "arrive+-40", "to": "arrive+60", "move": 0.4, "caption": "Day 1 of our trip: the plan",
                  "rings": [["arrive", 0.05, {"x": 26, "w": 308, "pad": 3}]]}},
        {"key": "s5", "say": "Stay on the path, | well back from the edge.", "pause": 0.5, "amb": "wind", "cut": True,
         "cap_b": "Stay on the path, back from the edge.",
         "shot": {"kind": "clip", "clip": "top", "start": 26.0, "x": 0.5, "push": 0.03, "tag": TAG}},
        {"key": "s6", "say": "The view | is just as good from there.", "pause": 0.9, "amb": "falls", "cut": True,
         "cap_b": "The view is just as good from there.",
         "shot": {"kind": "clip", "clip": "bay", "start": 13.6, "x": 0.25, "push": 0.05}},
        {"key": "e", "say": "Plan yours free, at RoamGem dot com.", "pause": 1.2, "amb": "falls", "end": True,
         "shot": {"kind": "clip", "clip": "top", "start": 6.0, "x": 0.72, "push": 0.03}},
    ],
}

def calm(st):
    """The sunlit needle is nearly pure white, right behind the gold hook: its highlights come down so every letter reads."""
    p = st.clip_path("needle"); done = p.replace(".mp4", ".calmed")
    if os.path.exists(done): return
    tmp = p + ".tmp.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", "28", "-i", p, "-an", "-crf", "15", "-vf", "curves=all='0/0 0.5/0.47 0.75/0.6 1/0.7'", tmp], check=True)
    os.replace(tmp, p); open(done, "w").close()


if __name__ == "__main__":
    what = tuple(a for a in sys.argv[1:] if a in ("a", "b")) or ("a", "b")
    story = Story(SPEC); calm(story); story.run(what)
