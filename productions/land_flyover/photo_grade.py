"""Photographic finish for a rendered aerial still: makes draped imagery read as a photo, not as a 3D render.

    python3 photo_grade.py in.png out.jpg [--haze-top 0.25] [--quality 92]

What it does, in this order (all gentle, nothing is added to the picture and nothing is sharpened):
  1. lens softness: a sub-pixel blur, so a single texel of the photo never shows as a hard block
  2. saturation down, greens and blue-greens (grass, trees, water) more than the rest
  3. split tone: slightly cool shadows, slightly warm highlights
  4. a soft S-curve on the brightness with a raised black point (from the air nothing is pure black)
  5. optional haze toward the top of the frame (only for views with far ground or a horizon; the renderer already
     adds real distance haze, this only helps it)
  6. a soft vignette
  7. fine film grain (fixed seed: the same input always gives the same output)
"""
import argparse

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

LUM = np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
DEFAULTS = dict(soften=0.65, sat=0.80, green_sat=0.72, curve=0.22, black=0.035, white=0.975, split=0.022,
                haze_top=0.0, haze_from=0.55, haze_color=(0.80, 0.83, 0.86), vignette=0.13, grain=0.013, seed=7)


def _lum(a):
    return a @ LUM


def soften(a, sigma):
    return a if sigma <= 0 else gaussian_filter(a, sigma=(sigma, sigma, 0), mode='nearest')


def desaturate(a, sat, green_sat):
    """Chroma scaled by `sat`; pixels whose hue is green to blue-green get `green_sat` on top, weighted by how
    green they are, so soil, rock and roofs keep their colour."""
    y = _lum(a)[..., None]
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    greenness = np.clip((g - np.maximum(r, b * 0.9)) / (np.maximum(g, 1e-3)) * 4.0, 0, 1)       # 0 neutral .. 1 clearly green
    k = sat * (1 - greenness * (1 - green_sat))
    return y + (a - y) * k[..., None]


def tone(a, curve, black, white):
    """S-curve on luminance only (hue and chroma ratios stay), between a raised black and a lowered white."""
    y = _lum(a)
    s = y * y * (3 - 2 * y)
    y2 = y + (s - y) * curve
    y2 = black + y2 * (white - black)
    out = a * (y2 / np.maximum(y, 0.05))[..., None]
    return out + (y2 - _lum(out))[..., None]        # the darkest pixels are lifted as grey rather than multiplied


def split_tone(a, amount):
    y = _lum(a)[..., None]
    cool = np.array([-0.6, 0.0, 1.0], dtype=np.float32) * amount
    warm = np.array([1.0, 0.35, -0.8], dtype=np.float32) * amount
    return a + cool * (1 - y) ** 2 + warm * y ** 2


def haze(a, top, start, color):
    """Haze that grows from `start` (fraction of the height, from the top = 0) up to the top edge."""
    if top <= 0:
        return a
    h = a.shape[0]
    t = np.clip((start - (np.arange(h, dtype=np.float32) + 0.5) / h) / max(start, 1e-6), 0, 1)
    w = (t * t * (3 - 2 * t) * top)[:, None, None]
    return a * (1 - w) + np.array(color, dtype=np.float32) * w


def vignette(a, amount):
    if amount <= 0:
        return a
    h, w = a.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.hypot((xx - (w - 1) / 2) / (w / 2), (yy - (h - 1) / 2) / (h / 2)) / np.sqrt(2)      # 0 centre .. 1 corner
    return a * (1 - amount * np.clip((d - 0.35) / 0.65, 0, 1) ** 2)[..., None]


def grain(a, amount, seed):
    """Fine monochrome grain, strongest in the midtones, a touch softer than one pixel."""
    if amount <= 0:
        return a
    n = np.random.default_rng(seed).standard_normal(a.shape[:2]).astype(np.float32)
    n = gaussian_filter(n, 0.55); n /= n.std()
    y = np.clip(_lum(a), 0, 1)
    return a + (n * amount * (0.45 + 2.2 * y * (1 - y)))[..., None]


def grade(a, **kw):
    """a: float32 RGB 0..1, returns float32 RGB 0..1 of the same shape."""
    o = dict(DEFAULTS, **kw)
    a = np.asarray(a, dtype=np.float32)
    a = soften(a, o['soften'])
    a = desaturate(a, o['sat'], o['green_sat'])
    a = split_tone(a, o['split'])
    a = tone(np.clip(a, 0, 1), o['curve'], o['black'], o['white'])
    a = haze(a, o['haze_top'], o['haze_from'], o['haze_color'])
    a = vignette(a, o['vignette'])
    a = grain(a, o['grain'], o['seed'])
    return np.clip(a, 0, 1).astype(np.float32)


def grade_file(src, dst, quality=92, **kw):
    a = np.asarray(Image.open(src).convert('RGB'), dtype=np.float32) / 255
    out = Image.fromarray((grade(a, **kw) * 255 + 0.5).astype(np.uint8))
    out.save(dst, quality=quality, subsampling=0, optimize=True) if dst.lower().endswith(('.jpg', '.jpeg')) else out.save(dst)


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('src'); ap.add_argument('dst'); ap.add_argument('--quality', type=int, default=92)
    for k, v in DEFAULTS.items():
        if not isinstance(v, tuple):
            ap.add_argument('--' + k.replace('_', '-'), type=type(v), default=v)
    a = vars(ap.parse_args())
    grade_file(a.pop('src'), a.pop('dst'), a.pop('quality'), **a)
