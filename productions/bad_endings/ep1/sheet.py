"""Sprites from the painted model sheets: the flat ground (and a white sticker rim) is keyed away, every item becomes its own RGBA."""
import os, functools, numpy as np, cv2
I_ = "/tmp/claude-0/s/653606993107/scratchpad/bad-endings-ep1/img/"
PEEL = {"q_prop": 9, "PROP-SKULL": 8, "PROP-HORSE2": 5, "PROP-CART": 3, "q_carts": 5, "DOC2": 4, "SOL2": 3, "TOWN2": 3, "COURT2": 3}; HOLES = ("q_prop", "q_carts", "Q-FACE", "q_huh", "B-BODY", "B-RIDE", "B-YOUNG", "B-SWIM", "B-SON", "SOL2b", "SOL3", "SALADIN", "EXPED", "SOL1", "SOL2", "PROP-HORSE1"); GROUND = ("B-BODY", "B-SON", "PROP-HORSE1", "SOL3"); SPLIT = {"SOL3": 455}
KEEP = {"B-BODY": [(540, 345, 760, 395)], "SALADIN": [(150, 395, 230, 480)], "B-SON": [(490, 450, 800, 665)], "SOL3": [(1050, 110, 1170, 210)], "SOL2": [(0, 0, 1280, 260)], "PROP-HORSE1": [(1100, 230, 1230, 345)]}   # pale parts that belong to the figure
DROP = {"SOL2": [(110, 500, 320, 660)], "B-SWIM": [(230, 240, 335, 400), (735, 180, 830, 360)], "B-RIDE": [(915, 255, 1010, 325), (470, 470, 570, 540), (430, 195, 490, 260), (730, 200, 800, 260)], "EXPED": [(785, 530, 850, 670)]}   # white pockets between arms and legs
@functools.lru_cache(None)
def items(n, join=9, small=900, peel=0, holes=False):
    peel = PEEL.get(n, 0); holes = n in HOLES
    im = cv2.imread(f"{I_}{n}.jpg"); lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB).astype(np.float32); e = np.r_[lab[:6].reshape(-1, 3), lab[-6:].reshape(-1, 3)]; bg = np.median(e, 0)
    near = (np.abs(lab - bg) * (.55, 1.6, 1.6)).sum(2) < 11; pale = (lab[..., 0] > bg[0] - 6) & (np.abs(lab[..., 1:] - 128).sum(2) < 14); free = (near | pale).astype(np.uint8)
    _, L = cv2.connectedComponents(free, connectivity=4); edge = np.unique(np.r_[L[0], L[-1], L[:, 0], L[:, -1]]); out = np.isin(L, edge[edge > 0]) & (free > 0); fg = (~out).astype(np.uint8)
    if peel: fg = cv2.erode(fg, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * peel + 1,) * 2))
    if n in SPLIT: fg[:, SPLIT[n] - 2:SPLIT[n] + 3] = 0
    if n in GROUND:                                                          # the painted grey puddle under the feet: pale, colourless, reaching the outside
        q = im.astype(np.int32); dull_ = ((q.max(2) - q.min(2) < 34) & (q.max(2) > 118) & (q[..., 0] >= q[..., 2] - 6) & (fg > 0)).astype(np.uint8); k, J, st, ce = cv2.connectedComponentsWithStats(cv2.morphologyEx(dull_, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)), connectivity=4); near_ = cv2.dilate((fg == 0).astype(np.uint8), np.ones((9, 9), np.uint8)) > 0
        for i in range(1, k):
            m = J == i; x, y, w, h, a_ = st[i]
            if a_ > 60 and w > 2.2 * h and (m & near_).any() and not any(q0 <= ce[i][0] <= q2 and q1 <= ce[i][1] <= q3 for q0, q1, q2, q3 in KEEP.get(n, ())): fg[cv2.dilate(m.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0] = 0
    if holes:
        k, J, st, ce_ = cv2.connectedComponentsWithStats(((near | pale) & (fg > 0)).astype(np.uint8), connectivity=4); dull = [i for i in range(1, k) if st[i, 4] > 25 and not (n == "q_prop" and 680 < ce_[i][0] < 790) and np.abs(lab[J == i].mean(0) - bg).max() < 9 and not any(a_ <= ce_[i][0] <= c_ and b_ <= ce_[i][1] <= d_ for a_, b_, c_, d_ in KEEP.get(n, ()))]; dull += [i for i in range(1, k) if st[i, 4] > 25 and any(a_ <= ce_[i][0] <= c_ and b_ <= ce_[i][1] <= d_ for a_, b_, c_, d_ in DROP.get(n, ()))]; fg[np.isin(J, dull)] = 0
    fg = cv2.morphologyEx(fg, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)); k, G, st, ce = cv2.connectedComponentsWithStats(cv2.dilate(fg, np.ones((join, join), np.uint8))); o = []
    for i in range(1, k):
        m = (G == i) & (fg > 0)
        if m.sum() < small: continue
        x, y, w, h = cv2.boundingRect(m.astype(np.uint8)); p = 4; x0, y0, x1, y1 = max(0, x - p), max(0, y - p), min(1280, x + w + p), min(720, y + h + p)
        a = cv2.GaussianBlur(cv2.erode(m[y0:y1, x0:x1].astype(np.uint8) * 255, np.ones((2, 2), np.uint8)), (0, 0), .8); o.append((x0, y0, np.dstack([im[y0:y1, x0:x1, ::-1], a])))
    H = [q[2].shape[0] for q in o]; row = np.median(H) * .8 if H else 1; o.sort(key=lambda q: q[0] + q[2].shape[1] / 2); cy = lambda q: q[1] + q[2].shape[0] / 2; ys = sorted({round(cy(q)) for q in o}); rows = []
    for y in ys:
        if not rows or y - rows[-1] > row * .55 and len(o) > 5: rows.append(y)
    o.sort(key=lambda q: (min(range(len(rows)), key=lambda j: abs(rows[j] - cy(q))), q[0])); return [q[2] for q in o]
if __name__ == "__main__":
    import sys; R = []
    for n in sys.argv[1:]:
        c = np.zeros((230, 1900, 3), np.uint8); c[:] = (90, 40, 120); x = 5
        for i, s in enumerate(items(n)):
            k = min(1.5, 200 / s.shape[0], 260 / s.shape[1]); q = cv2.resize(s, None, fx=k, fy=k, interpolation=cv2.INTER_AREA); h, w = q.shape[:2]
            if x + w > 1890: break
            a = q[..., 3:] / 255.; c[25:25 + h, x:x + w] = c[25:25 + h, x:x + w] * (1 - a) + q[..., 2::-1] * a; cv2.putText(c, str(i), (x, 20), 0, .6, (255, 255, 255), 2); x += w + 8
        cv2.putText(c, n, (1750, 220), 0, .6, (0, 255, 255), 2); R.append(c)
    cv2.imwrite("c.jpg", np.vstack(R), [1, 85])
