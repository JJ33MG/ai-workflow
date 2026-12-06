"""First two TROLLHEIM: GNOMES clips (6 Dec), from the campaign's own B-roll (Drive footage folder, B-roll_3 min.mp4),
in its video types 2 (Found The Game) and 3 (One Cool Thing), with the doc's own text lines."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from clipkit import render

SRC = "/tmp/claude-0/clip/src/troll-broll3.mp4"
OUT = "/home/user/roamgem-social/clipping"
os.makedirs(OUT, exist_ok=True)
render(SRC, [(91.0, 96.5), (98.6, 102.0)], ["POV", "you just found the game where even the mushrooms are taller than you"], f"{OUT}/trollheim_found_mushrooms.mp4")
render(SRC, [(104.8, 107.2), (119.95, 124.6)], ["POV", "you bought the game just to fly on a leaf"], f"{OUT}/trollheim_leaf.mp4", speed=1.2)
print("ok")
