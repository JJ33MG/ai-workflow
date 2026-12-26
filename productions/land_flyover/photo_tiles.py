"""Cutting the near photo out of a coarser one, for the tiles prep.py mosaics.

prep.py lays every tile into every texture level, whichever is ready last on top, so a coarse tile may not cover the
ground of the fine one. It used to be painted black there (prep.py takes black for no data), but the resampling mixed the
first black pixels with the photo: a dark hairline round the near photo, seen in the films as a thin black line across the
fields 650 m from the lot. cut_out() returns the pieces around the fine photo instead, so there is no black to mix.
"""
import math


def cut_out(a, bbox, inner, lap=3):
    """`a` (bands, rows, cols) covering `bbox` (x0, y0, x1, y1), without what lies inside `inner`, as up to four
    rectangles [(array, bbox)]. The pieces reach `lap` pixels into `inner`, so nothing is missing between them."""
    h, w = a.shape[1:]
    res = (bbox[2] - bbox[0]) / w
    c0 = min(max(math.ceil((inner[0] - bbox[0]) / res) + lap, 0), w); c1 = min(max(math.floor((inner[2] - bbox[0]) / res) - lap, 0), w)
    r0 = min(max(math.ceil((bbox[3] - inner[3]) / res) + lap, 0), h); r1 = min(max(math.floor((bbox[3] - inner[1]) / res) - lap, 0), h)
    if c1 <= c0 or r1 <= r0:
        return [(a, tuple(bbox))]
    out = []
    for x0, x1, y0, y1 in ((0, w, 0, r0), (0, w, r1, h), (0, c0, max(r0 - lap, 0), min(r1 + lap, h)), (c1, w, max(r0 - lap, 0), min(r1 + lap, h))):
        if x1 - x0 > 1 and y1 - y0 > 1:
            out.append((a[:, y0:y1, x0:x1], (bbox[0] + x0 * res, bbox[3] - y1 * res, bbox[0] + x1 * res, bbox[3] - y0 * res)))
    return out
