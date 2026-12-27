"""The Grand Canyon as a small height map, ray-marched once (What If 67). Not a survey: a made-up stretch with the real
order of rock layers (NPS: Kaibab, Toroweap, Coconino, Hermit, Supai, Redwall, Muav, Bright Angel, Tapeats, Vishnu) and
the real cliff-and-slope steps, closed at both ends like a bathtub, about 2.7 times as deep as real for its width (NPS: about 1 mile deep, 10 miles wide).
Writes canyon.npz: for every pixel the lit colour (2x and 1x), distance and height of the rock it sees, plus the
height-volume curve, so the water surface for any share of the volume can be put in exactly (episode script).
Run with the system python (needs scipy): python3 canyon_terrain.py OUTDIR"""
import sys
import numpy as np
from scipy.ndimage import zoom, gaussian_filter, map_coordinates, maximum_filter1d

W, H, HOR, F, CAMZ = 1080, 1400, 60, 1000.0, 3.3     # picture size, horizon row, focal length (px), camera above the rim
X0, X1, Y0, Y1, RES = -30.0, 30.0, 0.0, 60.0, 0.03   # the map in km
DEEP = 3.5                                             # canyon depth in map units (z = 0 rim, -DEEP river)
rng = np.random.default_rng(67)

def noise(shape, cell):
    n = (int(shape[0] / cell) + 3, int(shape[1] / cell) + 3)
    a = rng.random(n).astype(np.float32) * 2 - 1
    z = zoom(a, (shape[0] / (n[0] - 2), shape[1] / (n[1] - 2)), order=3)
    return z[:shape[0], :shape[1]]

def build():
    ny, nx = int((Y1 - Y0) / RES), int((X1 - X0) / RES)
    y, x = np.meshgrid(np.linspace(Y0, Y1, ny, dtype=np.float32), np.linspace(X0, X1, nx, dtype=np.float32), indexing="ij")
    k = 1 / RES
    big, mid, small, tiny = noise(x.shape, 6 * k), noise(x.shape, 2.2 * k), noise(x.shape, 0.8 * k), noise(x.shape, 0.25 * k)
    ridge = 1 - np.abs(noise(x.shape, 3.4 * k)) * 2          # side canyons and buttes
    ridge2 = 1 - np.abs(noise(x.shape, 1.3 * k)) * 2
    c = 1.7 * np.sin(y / 4.2 + 0.4) + 0.9 * np.sin(y / 1.9)
    s = np.abs(x - c) / (8.6 + 0.9 * big)
    s = np.maximum(s, np.clip((7.1 + 0.35 * mid - y) / 3.0, 0, 3))      # the near rim and the far end close the bathtub
    s = np.maximum(s, np.clip((y - 33) / 9, 0, 3))
    amp = np.clip(s * 2.2, 0, 1) * np.clip((1.75 - s) * 1.6, 0, 1)
    amp = amp * np.clip((y - 5.2) / 2.5, 0, 1)                  # no gullies in the near rim, where he stands
    s = s - amp * (0.30 * ridge + 0.13 * ridge2 - 0.12) + amp * (0.16 * mid + 0.07 * small) + 0.012 * tiny
    # (distance from the river, height share): cliffs are steep pieces, shales are slopes, the Tonto platform is the bench
    P = [(0, 0), (0.035, 0.0), (0.12, 0.20), (0.13, 0.245), (0.30, 0.275), (0.40, 0.36), (0.425, 0.40), (0.44, 0.52), (0.50, 0.545),
         (0.515, 0.60), (0.555, 0.615), (0.57, 0.67), (0.61, 0.685), (0.625, 0.735), (0.70, 0.785), (0.715, 0.875), (0.78, 0.915),
         (0.795, 0.985), (0.88, 1.0), (9, 1.0)]
    h = np.interp(s, [p[0] for p in P], [p[1] for p in P]).astype(np.float32)
    z = (h - 1) * DEEP + 0.018 * tiny + 0.03 * small * (h > 0.99)
    return x, y, z.astype(np.float32), h, small, tiny

#        top share, colour      (from the river up)
ROCKS = [(0.20, (92, 66, 66)), (0.245, (142, 92, 62)), (0.36, (150, 134, 92)), (0.40, (176, 130, 90)), (0.52, (190, 78, 48)),
         (0.60, (204, 100, 62)), (0.67, (184, 74, 46)), (0.735, (212, 112, 70)), (0.785, (168, 62, 42)), (0.875, (236, 204, 160)),
         (0.915, (206, 156, 112)), (0.99, (232, 212, 178)), (2, (188, 158, 108))]

def colours(h, small, tiny, yy):
    bush = noise(h.shape, 0.09 / RES)
    hh = h + 0.006 * small
    out = np.zeros(h.shape + (3,), np.float32); lo = -1.0
    for top, c in ROCKS:
        m = (hh > lo) & (hh <= top); out[m] = c; lo = top
    band = 1 + 0.10 * np.sin(hh * 210) + 0.06 * np.sin(hh * 487 + 1) + 0.05 * tiny
    out *= np.where(h < 0.99, band, 1 + 0.06 * small + 0.05 * tiny)[..., None]
    scrub = (h > 0.985) & (bush + 0.25 * small > 0.42) & (yy > 6)   # juniper on the rim
    out[scrub] = (104, 118, 66)
    return out

def light(z):
    gy, gx = np.gradient(z, RES)
    n = np.sqrt(gx * gx + gy * gy + 1)
    L = np.array([-0.62, -0.42, 0.66]); L /= np.linalg.norm(L)
    lam = np.clip((-gx * L[0] - gy * L[1] + L[2]) / n, 0, 1)
    sh = np.zeros(z.shape, np.float32); st = 0.06; top = z.copy()
    for i in range(1, 70):                                   # cast shadows: step towards the sun
        dx, dy = int(round(i * st * L[0] / RES)), int(round(i * st * L[1] / RES)); up = i * st * L[2]
        r = np.roll(np.roll(z, -dy, 0), -dx, 1) - up
        sh = np.maximum(sh, np.clip((r - z) / 0.10, 0, 1))
    ao = np.clip(1 - (gaussian_filter(z, 0.5 / RES) - z) * 0.28, 0.62, 1.12)
    return (0.50 + 0.80 * lam * (1 - 0.72 * sh)) * ao

def march(z, ss):
    px = (np.arange(W * ss) + 0.5) / ss; py = (np.arange(H * ss) + 0.5) / ss
    dx = ((px - W / 2) / F)[None, :].astype(np.float32); dz = (-(py - HOR) / F)[:, None].astype(np.float32)
    dx, dz = np.broadcast_arrays(dx, dz); shp = dx.shape
    t = np.full(shp, np.inf, np.float32); prev = np.zeros(shp, np.float32)
    dist = 1.0; live = np.ones(shp, bool)
    def hz(tt, m):
        ix = ((dx[m] * tt - X0) / RES); iy = ((tt - Y0) / RES)
        ix = np.clip(ix, 0, z.shape[1] - 1.01); iy = np.clip(iy, 0, z.shape[0] - 1.01)
        i, j = iy.astype(np.int32), ix.astype(np.int32); a, b = iy - i, ix - j
        return (z[i, j] * (1 - a) + z[i + 1, j] * a) * (1 - b) + (z[i, j + 1] * (1 - a) + z[i + 1, j + 1] * a) * b
    idx = np.nonzero(live.ravel())[0]; dxf, dzf = dx.ravel(), dz.ravel(); tf = t.ravel()
    last = 1.0
    while dist < 58 and len(idx):
        tt = np.full(len(idx), dist, np.float32)
        ix = np.clip((dxf[idx] * tt - X0) / RES, 0, z.shape[1] - 2); iy = min((dist - Y0) / RES, z.shape[0] - 2)
        i = int(iy); a = iy - i; j = ix.astype(np.int32); b = ix - j
        g = (z[i, j] * (1 - a) + z[i + 1, j] * a) * (1 - b) + (z[i, j + 1] * (1 - a) + z[i + 1, j + 1] * a) * b
        hit = CAMZ + dzf[idx] * dist <= g
        tf[idx[hit]] = dist if not hit.any() else (last + dist) / 2
        idx = idx[~hit]; last = dist; dist += max(0.008, dist * 0.0014)
    return dx, dz, tf.reshape(shp)

def shade(z, col, lit, dx, dz, t):
    m = np.isfinite(t); out = np.zeros(t.shape + (3,), np.float32)
    ix, iy = (dx[m] * t[m] - X0) / RES, (t[m] - Y0) / RES
    c = np.stack([map_coordinates(col[..., k] * lit, [iy, ix], order=1, mode="nearest") for k in range(3)], 1)
    haze = (1 - np.exp(-np.clip(t[m] - 8, 0, None) / 48))[:, None]
    out[m] = c * (1 - haze) + np.array([186, 206, 236], np.float32) * haze
    return out, m

if __name__ == "__main__":
    D = sys.argv[1]
    x, y, z, h, small, tiny = build()
    col, lit = colours(h, small, tiny, y), light(z)
    if "--draft" in sys.argv:
        from PIL import Image
        dx, dz, t = march(z, 1); rgb, m = shade(z, col, lit, dx, dz, t); rgb[~m] = (180, 212, 255)
        Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)).save(f"{D}/draft.jpg"); sys.exit()
    dx, dz, t = march(z, 2); rgb, m = shade(z, col, lit, dx, dz, t)
    big = np.dstack([np.clip(rgb, 0, 255), m * 255.0]).astype(np.uint8)
    dx1, dz1, t1 = march(z, 1)
    basin = (z < -0.05) & (y > 3) & (y < 45) & (np.abs(x) < 14)
    lv = np.linspace(-DEEP, -0.05, 400)                      # the height-volume curve of this very terrain
    zz = np.sort(z[basin]); cs = np.cumsum(zz); n = np.searchsorted(zz, lv)
    vol = np.array([l * k - (cs[k - 1] if k else 0) for l, k in zip(lv, n)]); vol = np.clip(vol / vol[-1], 0, 1)
    np.savez(f"{D}/canyon.npz", big=big, t=t1.astype(np.float32), z=(CAMZ + dz1 * np.where(np.isfinite(t1), t1, 0)).astype(np.float32), lv=lv, vol=vol)
    from PIL import Image
    im = Image.fromarray(big); bg = Image.new("RGB", im.size, (180, 212, 255)); bg.paste(im, (0, 0), im); bg.resize((W, H), Image.LANCZOS).save(f"{D}/canyon.jpg")
    print("level at 35%:", np.interp(0.347, vol, lv) / DEEP + 1)
