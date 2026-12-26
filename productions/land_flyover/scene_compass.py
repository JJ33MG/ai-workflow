"""The camera's compass side, as film_v2.shots() means it, in the angle scene_v2.html uses.

film_v2.shots() gives `az` as the compass side the camera stands on (0 = north of the lot, 90 = east), and says shots B
and E have north up. scene_v2.html counts the angle from the south and the other way round (0 = south, 90 = east, 180 =
north). So "north up" came out south up, turned half round from the map on the sheet, and the nearest town of the opening
lay behind the camera instead of ahead. true_compass() wraps film_v2.shots() and hands the scene 180 - compass.
nl_order.py and nc_order.py use it; the Texas and Flemish films made before 26 Dec have it the old way.
"""


def true_compass(shots, turn=None):
    """`turn`: degrees (clockwise, compass) added to a shot, e.g. {'D': 90}: over flat land any side is as good, so a
    side can be chosen where the text does not lie on a farmyard.
    On a mountain side (a fifth of the lot's radius of relief or more) shot D does not go round to the back: from behind
    the crest the lot hides and the shaded face fills the frame. It stands 30-42 degrees beside shot C instead, a little steeper."""
    def f(ms, fmt, radius_m, tex_m, outer_m, built, town_xy=None, low_xy=None, relief_m=0.0, *a, **k):
        out = shots(ms, fmt, radius_m, tex_m, outer_m, built, town_xy, low_xy, relief_m, *a, **k)
        by = {s['id']: s for s in out}
        if relief_m >= 0.2 * radius_m and 'C' in by and 'D' in by:
            by['D']['a']['az'], by['D']['b']['az'] = by['C']['a']['az'] - 30, by['C']['a']['az'] - 42
            for e in (by['D']['a'], by['D']['b']):
                e['pitch'] = round(e['pitch'] + 6, 2)          # keeps most of the shaded valley behind the crest out of the frame
        for s in out:
            for e in (s['a'], s['b']):
                e['az'] = round(180 - e['az'] - (turn or {}).get(s['id'], 0), 2)
        return out
    f.compass = True
    return f
