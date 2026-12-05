"""RoamGem reel 3 (5 Dec, Jarne: "A is best, but not only nature: towns, castles, pretty houses, a bit of everything").
Route (a suggestion): Hallstatt, Innsbruck, Ladis, Vöran, Passo Giau, Cortina. Footage: Pixabay (Pixabay Content License):
Hallstatt 181518/181377, Innsbruck 320197 (paraglider; filmed flat, so given contrast back), Ladis with its castle 262519, Vöran 17227, Passo Giau 11948 (each named in the
clip's own tags, so labelled); unlabelled: castle in the mist 122406, autumn village 387208, the driving series
386843/386846/387326. Music: Mixkit 135, "music 5" Jarne chose (Mixkit Stock Music Free License), cut on its beat."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from reelkit import LOG_FIX, render_frames, encode_with_music, still

C = "/tmp/claude-0/reel/clips"
STOPS = [("Hallstatt", 47.562, 13.649, "down"), ("Innsbruck", 47.269, 11.404, "up"), ("Ladis", 47.075, 10.648, "down"),
         ("Vöran", 46.606, 11.226, "down"), ("Passo Giau", 46.483, 12.054, "down"), ("Cortina", 46.537, 12.136, "up")]
BPM, TRACK, START = 92, "/tmp/claude-0/reel/music/135.mp3", 20.0  # 5 Dec: Jarne found 897 irritating; music 5 (Mixkit 135)

def shots(b):
    two, four = 2 * b, 4 * b
    return [
        (four, "title", {"photo": still(f"{C}/181377.mp4", 3), "top": "ALPS", "bottom": "ROADTRIP"}),
        (four, "clip", {"src": f"{C}/181518.mp4", "start": 1, "label": "Day 1 | Hallstatt"}),
        (two, "polaroid", {"photo": still(f"{C}/181377.mp4", 6), "caption": "lakeside houses"}),
        (two, "map", {"places": STOPS, "upto": 1, "title": "ALPS"}),
        (four, "clip", {"src": f"{C}/386843.mp4", "start": 0.5}),
        (four, "clip", {"src": f"{C}/320197.mp4", "start": 2, "label": "Day 2 | Innsbruck", "fix": LOG_FIX}),
        (four, "clip", {"src": f"{C}/262519.mp4", "start": 1, "label": "Day 3 | Ladis, Tyrol"}),
        (two, "clip", {"src": f"{C}/122406.mp4", "start": 4}),
        (two, "map", {"places": STOPS, "upto": 3, "title": "ALPS"}),
        (two, "clip", {"src": f"{C}/386846.mp4", "start": 1}),
        (four, "clip", {"src": f"{C}/17227.mp4", "start": 2, "label": "Day 4 | Vöran, South Tyrol"}),
        (two, "clip", {"src": f"{C}/387208.mp4", "start": 1}),
        (four, "clip", {"src": f"{C}/11948.mp4", "start": 2, "label": "Day 5 | Passo Giau"}),
        (two, "clip", {"src": f"{C}/387326.mp4", "start": 3}),
        (four, "map", {"places": STOPS, "upto": 5, "final": True, "title": "ALPS"}),
        (four, "end", {}),
    ]

if __name__ == "__main__":
    work = "/tmp/claude-0/reel/work_reel03"
    frames, total = render_frames(shots(60 / BPM), work)
    dst = "/home/user/roamgem-social/roamgem_reel03_alps.mp4"
    encode_with_music(frames, total, TRACK, START, dst)
    print(f"{total:.1f} s -> {dst}")
