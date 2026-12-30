"""The painted sick bed has flat black sides: put the blurred bedroom there.   run once"""
import cv2, numpy as np, os, shutil
W = "/tmp/claude-0/s/653606993107/scratchpad/bad-endings-ep1/img/"; b = (cv2.GaussianBlur(cv2.imread(W + "P-BEDROOM.jpg"), (0, 0), 7) * .55).astype(np.float32)
for n in ("C-BEDW", "C-BEDS"):
    if not os.path.exists(W + "old/" + n + ".jpg"): shutil.copy(W + n + ".jpg", W + "old/")
    im = cv2.imread(W + "old/" + n + ".jpg"); d = cv2.morphologyEx((im.max(2) < 22).astype(np.uint8), cv2.MORPH_OPEN, np.ones((25, 25), np.uint8)); k, J = cv2.connectedComponents(d); e = np.unique(np.r_[J[:, 0], J[:, -1]]); m = np.isin(J, e[e > 0]).astype(np.uint8); m = cv2.erode(m, np.ones((5, 5), np.uint8)); m[:, 0:8] = m[:, 8:9]; m[:, -8:] = m[:, -9:-8]; m[:8] = m[8]; m[-8:] = m[-9]
    a = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.2)[..., None]; cv2.imwrite(W + n + ".jpg", (im * (1 - a) + b * a).astype(np.uint8), [1, 95]); print(n, m.mean())
