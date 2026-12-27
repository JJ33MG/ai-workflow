"""RoamGem STORY reel 19 (27 Dec, RoamGem 57): "Dubrovnik to Budva: part of the road is water." -- a useful surprise about a
named route, told as one traveller's story (storykit.py says why). Made for the library (autopost after the checks);
never posted from here. The first RoamGem story in Montenegro.

WHY THIS ANGLE (numbers 27 Dec): "Zagreb to Split: the toll-free road is 35 km shorter." is the best RoamGem Short ever
(983 views in 17 h): the route first, then one true thing nobody expects, then HOW. No petrol, toll or sticker.

ROUTE (27 Dec; two trips planned live, x-rg-internal: 1):
- Athens -> Nafplio (cmy5ba35900eupvohtoy12e4n): 140 km, the toll-free road is 40 km LONGER and 1.7 h slower: no surprise.
- Dubrovnik -> Budva (cmy5bch3q00lepvohbj4q8lkx): USED.

HOOKS (5; none used before; the pick is the first thing heard and read):
  1. "Dubrovnik to Budva: part of the road is water."   <- PICK: route first, short, true, and the picture under it is the
     strait itself.
  2. "Dubrovnik to Budva is 92 km. Our car took a boat."
  3. "We were driving to Budva. Then the plan said: ferry."
  4. "There's a gap in the road from Dubrovnik to Budva."
  5. "Dubrovnik to Budva: you don't have to drive around the bay."
STORY: problem (we thought we had to drive all the way round the bay) -> turn (RoamGem's day 1 says it takes a ferry) ->
how (where it crosses) -> the honest catch (it skips Perast and its islands) -> calm reward (evening in Budva).

FACTS (trip planned on roamgem.com on 27 Dec 2026 as any visitor, no account; page + API read 27 Dec):
- Trip https://roamgem.com/trips/cmy5bch3q00lepvohbj4q8lkx (POST /api/trips/generate {Dubrovnik, Croatia -> Budva, Montenegro,
  15-17 Jun 2027, budget 1500, own car, hotel, 2 travellers}): "Dubrovnik to Budva", 2 days, 92 km, 2 h 36.
- Day 1: "Drive 92 km", "Time 2 h 36" (ringed). planner.legs[0]: km 92, hours 2.6, ferries 1.
- Day 1, under "Costs today": "This day takes a ferry. Ferry fares are not included in this estimate; book ahead in
  summer." (ringed) -> "The fare is extra."
- Day 1, 18:00 "Arrive and settle in Budva" -> "By evening, we were in Budva."
- WHERE it crosses: the page does not name the crossing. Our own reading of the trip's route line (planner.route): it leaves
  land at 42.4669, 18.6751 (Kamenari) and lands at 42.4662, 18.6852 (Lepetane), 0.83 km -> "less than a kilometre of water".
- "It skips Perast": the same route line never comes closer than 2.5 km to Perast (42.4866, 18.6997). Our own map check.
- Not used: the page's tip "Stop at Kotor Old Town ... directly on route" (the route line passes 4.2 km from it).
- The story itself ("we") is the narrator's; no review, quote or person is invented as real.
FOOTAGE (Pexels License: free, commercial use, no attribution required; checked frame by frame):
- dubrovnik: Pexels 4531053 "Drone Footage of a Historic Town by the Sea" (Luciann Photography): the old port, the walls and
  Fort Revelin, Lokrum side; page text names Dubrovnik.
- bay / strait / isles / shore: Pexels 13761318 "Aerial Footage of a Sea and Mountains" (page text: Montenegro): the Bay of
  Kotor from above Perast, with the two islets (St George with its cypresses, Our Lady of the Rocks with its church), Stoliv
  under Mount Vrmac, and the Verige strait with Lepetane and Tivat's bay behind it. Five crops of the same 4K clip (CROPS).
- budva, roofs: Pexels 25252817 and 25252819 "Budva old town, seen from a drone" 2 and 3 (vertical).
- No ferry clip: the car ferry found on Pexels (10211498) is another country, so it is not used.
- Ambience: filtered noise made in storykit. Music: Mixkit 676 (Mixkit Stock Music Free License).

  /tmp/claude-0/tts/bin/python productions/roamgem_reels/story19_dubrovnik_budva_ferry.py [a|b]
Screens first: node productions/roamgem_reels/story_capture.cjs /tmp/claude-0/rg_story19/cap productions/roamgem_reels/specs/story19_cap.json
"""
import os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from storykit import Story  # noqa: E402

WORK = "/tmp/claude-0/rg_story19"
PX = "https://videos.pexels.com/video-files/{}/{}.mp4"
BAY = PX.format(13761318, "13761318-uhd_3840_2160_30fps")
# name: (start, seconds, crop w:h:x:y of the 4K frame), each scaled to 1080x1920
CROPS = {
    "bay": (0, 12, "1012:1800:2100:300"),
    "shore": (0, 12, "1215:2160:500:0"),
    "strait": (9, 6, "760:1350:2320:760"),
    "gap": (15.5, 6.4, "600:1066:2420:960"),
    "isles": (3, 12, "640:1138:2010:930"),
}
KOTOR = "BAY OF KOTOR · MONTENEGRO"
HOOK1 = ["Dubrovnik to Budva:", "white", "serif"]
APP = {"kind": "app", "page": "cap/day1_full.png", "boxes": "cap/day1_boxes.json", "bg_clip": "bay", "bg_at": 2.0, "bg_x": 0.5}
SPEC = {
    "slug": "story19_dubrovnik_budva_ferry",
    "work": WORK,
    "trip": "https://roamgem.com/trips/cmy5bch3q00lepvohbj4q8lkx",
    "hooks": [
        "Dubrovnik to Budva: part of the road is water.",
        "Dubrovnik to Budva is 92 km. Our car took a boat.",
        "We were driving to Budva. Then the plan said: ferry.",
        "There's a gap in the road from Dubrovnik to Budva.",
        "Dubrovnik to Budva: you don't have to drive around the bay.",
    ],
    "hook_pick": 0,
    "clips": {
        "dubrovnik": {"file_url": PX.format(4531053, "4531053-uhd_3840_2160_30fps")},
        "bay": {"file_url": BAY}, "shore": {"file_url": BAY}, "strait": {"file_url": BAY}, "gap": {"file_url": BAY}, "isles": {"file_url": BAY},
        "budva": {"file_url": PX.format(25252817, "11900252_1080_1920_30fps"), "vertical": True},
        "roofs": {"file_url": PX.format(25252819, "11900248_1080_1920_30fps"), "vertical": True},
    },
    "music": {"file": "676.mp3", "url": "https://assets.mixkit.co/music/676/676.mp3", "start": 0.0},
    # Kokoro's English reading -> the local sounds
    "phonemes": {"bˈʌdvə": "bˈuːdvə", "duːbɹˈɑːvnɪk": "dˈuːbɹɔːvnɪk", "keɪmnˈɑːɹɹi": "kˌɑːmɛnˈɑːɹi", "lˈɛpɪtˌeɪn": "lˌɛpɛtˈɑːnɛ", "pˈɛɹæst": "pˈɛɹɑːst"},
    "end_line": "Plan yours free",
    "b_max_lines": 2,
    "beats": [
        {"key": "h1", "say": "Dubrovnik to Budva.", "lead": 0.1, "pause": 0.2, "cut": True, "amb": "town",
         "hook": [HOOK1], "hook_secs": 99,
         "shot": {"kind": "clip", "clip": "dubrovnik", "start": 1.0, "x": 0.3, "push": 0.03, "tag": "DUBROVNIK · CROATIA"}},
        {"key": "h2", "say": "Part of the road | is water.", "lead": 0.05, "pause": 1.0, "cut": True, "amb": "wind", "breath": 0.12,
         "hook": [HOOK1, ["part of the road is water.", "gold", "italic"]],
         "shot": {"kind": "clip", "clip": "bay", "start": 0.5, "push": 0.05, "tag": KOTOR}},
        {"key": "s1", "say": "We thought we had to drive | all the way round this bay.", "pause": 0.5, "amb": "wind", "cut": True,
         "cap_b": "We thought we'd drive all the way round.",
         "shot": {"kind": "clip", "clip": "shore", "start": 2.0, "push": 0.05, "tag": KOTOR}},
        {"key": "s2", "say": "Then RoamGem planned it. | Ninety-two kilometres, | two hours thirty-six.", "pause": 0.3, "amb": "town",
         "cap_b": "Our plan: 92 km, 2 h 36.",
         "shot": {**APP, "from": "driveLine+-330", "to": "driveLine+-230", "move": 0.4, "caption": "Day 1 of our trip: Dubrovnik to Budva",
                  "rings": [["driveLine", 0.42, {"x": 33, "y": 1788, "w": 294, "h": 80, "pad": 4}]]}},
        {"key": "s3", "say": "And one small line: | this day takes a ferry. | The fare is extra.", "pause": 0.5, "amb": "town", "cut": True,
         "cap_b": "One small line: a ferry. The fare is extra.",
         "shot": {**APP, "from": "driveLine+70", "to": "ferry+20", "move": 0.35, "caption": "Day 1, under “Costs today”",
                  "rings": [["ferry", 0.35, {"pad": 5}]]}},
        {"key": "s4", "say": "It crosses here, | in this strait: | Kamenari | to Lepetane.", "pause": 0.4, "amb": "wind", "cut": True,
         "cap_b": "It crosses here: Kamenari to Lepetane.",
         "shot": {"kind": "clip", "clip": "strait", "start": 0.5, "push": 0.08, "tag": "VERIGE STRAIT · BAY OF KOTOR"}},
        {"key": "s4b", "say": "Less than a kilometre | of water.", "pause": 0.6, "amb": "wind", "breath": 0.15, "cut": True,
         "cap_b": "Less than 1 km of water.",
         "shot": {"kind": "clip", "clip": "gap", "start": 0.5, "push": 0.05}},
        {"key": "s5", "say": "The catch? | You skip Perast, | and its two little islands.", "pause": 0.5, "amb": "wind", "cut": True,
         "cap_b": "The catch? You skip Perast's islands.",
         "shot": {"kind": "clip", "clip": "isles", "start": 0.5, "push": 0.08, "tag": "THE ISLANDS OF PERAST"}},
        {"key": "s6", "say": "So we saved those | for the way home.", "pause": 0.45, "amb": "wind", "breath": 0.15,
         "cap_b": "We saved those for the way home.",
         "shot": {"kind": "clip", "follow": True, "push": 0.04}},
        {"key": "s7", "say": "By evening, | we were in Budva.", "pause": 0.9, "amb": "town", "cut": True,
         "cap_b": "By evening, we were in Budva.",
         "shot": {"kind": "clip", "clip": "budva", "start": 2.0, "push": 0.04, "tag": "BUDVA OLD TOWN · MONTENEGRO"}},
        {"key": "e", "say": "Plan yours free, at RoamGem dot com.", "pause": 1.2, "amb": "town", "end": True,
         "shot": {"kind": "clip", "clip": "roofs", "start": 3.0, "push": 0.04}},
    ],
}


def clips():
    """The crops of the 4K bay clip (the wide frame is half sky; each crop shows what its line is about)."""
    raw = os.path.join(WORK, "bay_raw.mp4")
    os.makedirs(os.path.join(WORK, "clips"), exist_ok=True)
    for name, (at, secs, crop) in CROPS.items():
        dst = os.path.join(WORK, "clips", name + ".mp4")
        if os.path.exists(dst): continue
        if not os.path.exists(raw): subprocess.run(["curl", "-sL", "-m", "300", "-o", raw, BAY], check=True)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(at), "-i", raw, "-t", str(secs), "-an", "-crf", "16", "-vf",
                        f"crop={crop},scale=1080:1920:flags=lanczos,unsharp=5:5:0.5,eq=contrast=1.08:saturation=1.12:gamma=1.14", dst], check=True)
    if os.path.exists(raw): os.remove(raw)


if __name__ == "__main__":
    clips()
    what = tuple(a for a in sys.argv[1:] if a in ("a", "b")) or ("a", "b")
    Story(SPEC).run(what)
