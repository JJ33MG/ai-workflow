"""Stand-ins for pictures that are not bought yet, so that every scene already runs: a labelled dummy per sheet item, a dimmed room per set.
Used only while img/NAME.jpg is missing; the film itself is never rendered with them (act3/act4 `ready` says what is missing)."""
import os, functools, numpy as np, cv2
import act as A
from act import F, Pad, I_
from kit import *
import sheet
FACE = dict(C="C-FACE", W="W-FACE")
BOX = {"C-HANDS": (260, 200), "COURT3:5": (150, 170), "COURT3:6": (240, 150), "C-YOUNG:1": (520, 170), "C-YOUNG:3": (320, 300), "C-YOUNG:4": (300, 320), "C-YOUNG:5": (240, 260), "C-PRIEST:0": (300, 320), "C-PRIEST:3": (320, 320), "C-NIGHT:2": (420, 400), "C-BROTHER:1": (420, 460),
       "W-RIDE": (480, 420), "W-BED": (560, 330), "W-PROPS": (420, 220), "W-PROPS:5": (150, 300), "W-PEOPLE:0": (300, 340), "W-PEOPLE:1": (420, 420), "W-PEOPLE:4": (420, 300), "W-BODY:4": (420, 460)}
MISSING = set()
@functools.lru_cache(None)
def dummy(n, i):
    MISSING.add(n); w, h = BOX.get(f"{n}:{i}", BOX.get(n, (230, 460))); p = Pad(w, h, 1); c = ((84, 96, 150), (150, 84, 60), (70, 120, 84), (140, 110, 60), (110, 70, 130), (90, 120, 130), (130, 60, 80))[i % 7]
    p.shape([(8, h * .34), (w * .3, h * .24), (w * .7, h * .24), (w - 8, h * .34), (w * .84, h - 6), (w * .16, h - 6)], c, 5); p.shape(ell(w / 2, h * .17, min(w, h) * .19, h * .16), (226, 180, 140), 5); p.text(w / 2, h * .52, n, max(16, int(w * .13)), (255, 255, 255)); p.text(w / 2, h * .70, str(i + 1), 60, (255, 230, 120)); return p.out()
class Items:
    def __init__(s, n): s.n = n
    def __getitem__(s, i): return dummy(s.n, i)
_items = sheet.items
def items(n, *a, **k): return _items(n, *a, **k) if os.path.exists(f"{I_}{n}.jpg") else Items(n)
_img = F.img
SETS = {"C-OAK": "P-ROADS", "C-CLOCK": "P-BEDROOM", "C-HERO": "P-GARDEN", "W-HERO": "P-HARBOUR", "T-ALEX": "L-STAGE2"}
@functools.lru_cache(None)
def scene(n):
    MISSING.add(n); im = cv2.imread(f"{I_}{SETS.get(n, 'P-BEDROOM')}.jpg"); im = (im * .55).astype(np.uint8); cv2.putText(im, n, (470, 90), 0, 1.6, (0, 255, 255), 4); return im
def img(p):
    if "/" not in str(p) and str(p)[:2] in ("C-", "W-", "T-"): p = f"{I_}{p}.jpg"
    n = os.path.basename(str(p)).replace(".jpg", ""); return scene(n) if str(p).startswith(I_) and not os.path.exists(str(p)) else _img(p)
F.img = img; A.items = items
