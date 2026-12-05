"""RoamGem reel 2 (5 Dec, after Jarne's notes on reel 1): an autumn road trip through the Alps, one consistent look.
Footage: Pixabay (Pixabay Content License): a driving series by one creator, 386843, 386846, 387326 (alpine road, larches,
autumn); aerial roads 57993, 57997, 106072; Passo Giau 11948 (the only place labelled, from the clip's own tags).
The map is a suggested route, not a trip someone made. Music: Mixkit (Mixkit Stock Music Free License), three versions to
choose from; the cuts fall on the beat of each track."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from reelkit import render_frames, encode_with_music, still

C = "/tmp/claude-0/reel/clips"
M = "/tmp/claude-0/reel/music"
STOPS = [("Innsbruck", 47.269, 11.404, "right"), ("Brenner Pass", 47.003, 11.506, "right"), ("Brixen", 46.715, 11.656, "right"),
         ("Passo Giau", 46.483, 12.054, "down"), ("Cortina", 46.537, 12.136, "right")]

def shots(beat):
    two, four = 2 * beat, 4 * beat
    if beat < 0.6: two, four = 4 * beat, 6 * beat  # fast tracks: hold each picture for more beats
    return [
        (four, "title", {"photo": still(f"{C}/387326.mp4", 2), "top": "ALPS", "bottom": "ROADTRIP"}),
        (four, "clip", {"src": f"{C}/386843.mp4", "start": 0.5, "label": "Day 1 | on the road"}),
        (two, "clip", {"src": f"{C}/106072.mp4", "start": 4}),
        (two, "map", {"places": STOPS, "upto": 2, "title": "ALPS"}),
        (four, "clip", {"src": f"{C}/386846.mp4", "start": 1}),
        (two, "clip", {"src": f"{C}/57993.mp4", "start": 1}),
        (two, "polaroid", {"photo": still(f"{C}/387326.mp4", 9), "caption": "golden larches"}),
        (two, "map", {"places": STOPS, "upto": 3, "title": "ALPS"}),
        (four, "clip", {"src": f"{C}/11948.mp4", "start": 2, "label": "Day 2 | Passo Giau"}),
        (four, "clip", {"src": f"{C}/387326.mp4", "start": 3}),
        (two, "clip", {"src": f"{C}/57997.mp4", "start": 1}),
        (four, "map", {"places": STOPS, "upto": 4, "final": True, "title": "ALPS"}),
        (four, "end", {}),
    ]

VERSIONS = [("A_acoustic", f"{M}/897.mp3", 76, 2.0), ("B_indie", f"{M}/1000.mp3", 123, 4.0), ("C_cinematic", f"{M}/671.mp3", 78, 14.0)]

if __name__ == "__main__":
    out = "/tmp/claude-0/reel"
    for name, track, bpm, start in VERSIONS:
        work = f"{out}/work_{name}"
        frames, total = render_frames(shots(60 / bpm), work)
        dst = f"{out}/roamgem_reel02_alps_{name}.mp4"
        encode_with_music(frames, total, track, start, dst)
        print(f"{name}: {total:.1f} s -> {dst}")
