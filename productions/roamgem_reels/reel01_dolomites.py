"""RoamGem reel 1 (sample, 5 Dec): Dolomites roadtrip. Footage: Pixabay (Pixabay Content License), clips 278548 (Seceda),
11948/11947 (Passo Giau), 57374, 3885, 32577 (Trentino), 57993. Places are labelled only where the clip's own tags name them.
The route is a suggestion drawn on the map, not a trip someone made. Cut on 100 bpm (one beat = 0.6 s)."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from reelkit import render, still

C = "/tmp/claude-0/reel/clips"
STOPS = [("Bolzano", 46.498, 11.354, "down"), ("Seceda", 46.600, 11.725, "up"),
         ("Passo Giau", 46.483, 12.054, "down"), ("Cortina", 46.537, 12.136, "up")]
B = 0.6  # one beat

SHOTS = [
    (4 * B, "title", {"photo": still(f"{C}/11947.mp4", 4), "top": "DOLOMITES", "bottom": "ROADTRIP"}),
    (4 * B, "clip", {"src": f"{C}/57993.mp4", "start": 2}),
    (2 * B, "map", {"places": STOPS, "upto": 1}),
    (4 * B, "clip", {"src": f"{C}/278548.mp4", "start": 1, "label": "Day 1 | Seceda"}),
    (2 * B, "map", {"places": STOPS, "upto": 2}),
    (4 * B, "clip", {"src": f"{C}/3885.mp4", "start": 3}),
    (3 * B, "polaroid", {"photo": still(f"{C}/57374.mp4", 5), "caption": "above the clouds"}),
    (2 * B, "map", {"places": STOPS, "upto": 2}),
    (4 * B, "clip", {"src": f"{C}/11948.mp4", "start": 2, "label": "Day 2 | Passo Giau"}),
    (4 * B, "clip", {"src": f"{C}/11947.mp4", "start": 6}),
    (4 * B, "clip", {"src": f"{C}/32577.mp4", "start": 2}),
    (3 * B, "map", {"places": STOPS, "upto": 3, "final": True}),
    (5 * B, "end", {}),
]

if __name__ == "__main__":
    out = "/tmp/claude-0/reel/roamgem_reel01_dolomites.mp4"
    print(f"{render(SHOTS, out, '/tmp/claude-0/reel/work'):.1f} s -> {out}")
