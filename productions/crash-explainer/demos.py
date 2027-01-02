"""The portfolio demos of Crash Explainer (15 Dec; demos 3 and 4 added on 16 Dec at Jarne's request). Generic, invented intersections and facts: no real case, no real
place, no real people. Speeds and times are the "supplied facts" of a made-up file, shown as the client would give them.

  python3 productions/crash-explainer/demos.py [left_turn|rear_end|sideswipe|stop_sign ...]   # renders to productions/crash-explainer/demos/
"""
import math, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from crashkit import ASPHALT, HALF, LANE, WHITE, YELLOW, Moto, Path, Semi, Vehicle, contact_on_side, overlap  # noqa: E402

BLUE, ORANGE, GREY = (64, 132, 230), (240, 140, 40), (130, 136, 146)
MPH = 0.44704


def left_turn():
    """Left-turn failure to yield: V2 (southbound) turns left across the path of V1 (northbound, green light, 35 mph)."""
    x1 = LANE / 2                                         # V1: northbound inner lane
    R = 9.0; cx, cy = -LANE / 2 + R, R - LANE / 2           # V2's turn: southbound inner lane into eastbound inner lane
    p2 = Path((-LANE / 2, 260)).line(-LANE / 2, cy).arc(cx, cy, R, math.pi, 1.5 * math.pi).line(220, cy - R).done()
    s_turn = p2.s_of(-LANE / 2, cy)
    s2, front_y = contact_on_side(p2, 1.9, x1, behind=0.35, lo=s_turn + 2, hi=s_turn + R * math.pi / 2)
    p1 = Path((x1, -260)).line(x1, 200).done()
    s1 = p1.s_of(x1, front_y - 2.3)
    v1 = Vehicle("V1", "Sedan", BLUE, p1, 35 * MPH, [(-0.9, -6.5)], s1,
                 post={"v": (1.3, 3.6), "spin": -14, "T": 1.3})
    v2 = Vehicle("V2", "SUV", ORANGE, p2, 25 * MPH, [(-5.2, -2.4), (-2.6, 0.35)], s2, width=1.9, length=4.8,
                 post={"v": (3.6, 5.0), "spin": 55, "T": 1.5})
    v1.desc, v1.tag_offset, v1.tag3d = "Northbound · green · straight", (26, 10), (20, -10)
    v2.desc, v2.tag_offset, v2.tag3d = "Southbound · green ball · left turn", (-190, -60), (-200, -80)
    return {
        "title_lines": ["Left-turn failure to yield"], "subtitle": "Demo 1 · T-bone at a signalized intersection",
        "cars": [v1, v2], "contact": (x1, front_y), "scale": 13.0, "center": (2.0, -8.0),
        "t_start": -5.0, "t_end": 2.5, "replay": (-2.5, 1.5), "obl": (-3.5, 2.5),
        "camera": ((-20.0, -27.0, 13.0), (2.5, -1.0, 0.0), 1450),
        "streets": [("MAIN ST", (HALF + 7.0, 20.0), 90), ("OAK AVE", (-40.0, -HALF - 6.0), 0)],
        "signals": [{"at": (HALF + 5.5, -HALF - 6.5), "state": "green", "label": "NB"}, {"at": (-HALF - 5.5, HALF + 6.5), "state": "green", "label": "SB"}],
        "events": [(-5.0, "V1 northbound at 35 mph; signal green for both directions"),
                   (-2.6, "V2 begins its left turn at about 12 mph"),
                   (-0.9, "V1 driver reacts and brakes"),
                   (0.0, f"Contact: V1 front into V2 passenger side, V1 at {round(v1.v_impact / MPH)} mph"),
                   (1.5, "Both vehicles at rest")],
        "facts": ["V1: sedan, northbound, 35 mph, green signal", "V2: SUV, southbound, left turn, green ball (no arrow)",
                  "V1 brakes 0.9 s before contact", "Dry road, daylight · positions from the (invented) police diagram"],
    }


def rear_end():
    """Rear-end at a red light: V2 stopped at the stop bar, V1 (40 mph) brakes late and hits it."""
    x = LANE / 2; stop_y = -HALF - 3.8
    v2_y = stop_y - 1.0 - 2.3
    p = Path((x, -300)).line(x, 200).done()
    v2 = Vehicle("V2", "Hatchback", ORANGE, p, 0.0, [], p.s_of(x, v2_y), post={"v": (0.0, 6.0), "spin": 0, "T": 0.9})
    # the pickup is longer: put its front bumper on V2's rear bumper
    v1 = Vehicle("V1", "Pickup", BLUE, p, 40 * MPH, [(-1.1, -7.0)], p.s_of(x, v2_y - 2.3 - 2.7), length=5.4, width=2.0,
                 post={"v": (0.0, 2.6), "spin": 2, "T": 0.8})
    cross = Vehicle("", "", GREY, Path((-260, -LANE / 2)).line(260, -LANE / 2).done(), 30 * MPH, [], 300.0, post={"v": (13.4, 0.0), "spin": 0, "T": 60})
    cross2 = Vehicle("", "", GREY, Path((260, LANE / 2)).line(-260, LANE / 2).done(), 28 * MPH, [], 290.0, post={"v": (-12.5, 0.0), "spin": 0, "T": 60})
    v1.cabin = (0.12, 0.42)   # a pickup: cab forward, open bed behind
    v1.desc, v1.tag_offset, v1.tag3d = "Northbound · red signal ahead", (26, 10), (70, 10)
    v2.desc, v2.tag_offset, v2.tag3d = "Northbound · stopped at red", (-170, -46), (-60, -90)
    def ns(t): return "red"
    def ew(t): return "green"
    return {
        "title_lines": ["Rear-end at a red light"], "subtitle": "Demo 2 · Following vehicle fails to stop",
        "cars": [cross, cross2, v1, v2], "contact": (x, v2_y - 2.3), "scale": 12.0, "center": (2.0, -26.0),
        "t_start": -5.0, "t_end": 2.0, "replay": (-2.0, 1.2), "obl": (-2.0, 2.0),
        "camera": ((-16.0, -66.0, 14.0), (2.0, -20.0, 0.0), 1700),
        "streets": [("ELM ST", (HALF + 7.0, -50.0), 90), ("RIVER RD", (-40.0, -HALF - 6.0), 0)],
        "signals": [{"at": (HALF + 5.5, -HALF - 6.5), "state": ns, "label": "NB"}, {"at": (-HALF - 5.5, -HALF - 6.5), "state": ew, "label": "EB"}],
        "events": [(-5.0, "V2 stopped at the stop bar (NB signal red); V1 approaching at 40 mph"),
                   (-1.1, "V1 driver brakes"),
                   (0.0, f"Contact: V1 front into V2 rear, V1 at {round(v1.v_impact / MPH)} mph"),
                   (1.0, "V2 pushed about 9 ft forward; both at rest")],
        "facts": ["V2: hatchback, stopped at red signal (northbound)", "V1: pickup, northbound, 40 mph",
                  "V1 brakes 1.1 s before contact", "Dry road, daylight · cross traffic on green"],
    }


SHOULDER, GRASS, GRAVEL = (66, 70, 76), (44, 62, 46), (84, 82, 76)


def highway_prims(L=700):
    """A divided highway running north-south: three northbound lanes (x 0 to 10.8 m) with shoulders, a grass median and
    the southbound carriageway; dashed lane lines (3 m paint, 9 m gap), solid edge lines (yellow left, white right)."""
    w = 3 * LANE
    pr = [("poly", [(-1.2, -L), (w + 3.0, -L), (w + 3.0, L), (-1.2, L)], SHOULDER),
          ("poly", [(0, -L), (w, -L), (w, L), (0, L)], ASPHALT),
          ("poly", [(-9.0 - w - 3.0, -L), (-9.0, -L), (-9.0, L), (-9.0 - w - 3.0, L)], SHOULDER),
          ("poly", [(-10.2 - w, -L), (-10.2, -L), (-10.2, L), (-10.2 - w, L)], ASPHALT),
          ("seg", 0.15, -L, 0.15, L, 0.15, YELLOW), ("seg", w - 0.15, -L, w - 0.15, L, 0.15, WHITE),
          ("seg", -10.35, -L, -10.35, L, 0.15, YELLOW), ("seg", -10.05 - w, -L, -10.05 - w, L, 0.15, WHITE)]
    for y in range(-L, L, 12):
        for x in (LANE, 2 * LANE, -10.2 - LANE, -10.2 - 2 * LANE):
            pr.append(("seg", x, y, x, y + 3, 0.15, WHITE))
    return pr


def sideswipe():
    """Highway lane-change sideswipe: V2 (left lane, 70 mph) passes V1 (centre lane, 65 mph) and moves right into the
    centre lane before it is clear of V1, without signalling (per the invented witness statement)."""
    x1, x2 = 1.5 * LANE, 0.5 * LANE              # centre and left lane of the northbound carriageway
    y_lc0, y_lc1 = -95.0, 10.0                    # where V2's lane change starts and would end
    p2 = Path((x2, -700)).line(x2, y_lc0).shift_to(x1, y_lc1).line(x1, 700).done()
    p1 = Path((x1, -700)).line(x1, 700).done()
    w2, l2 = 1.95, 5.0
    # contact: V2's right rear corner reaches V1's left side (x1 - half V1's width)
    def right_x(s):
        x, y, h = p2.at(s); f, n = (math.cos(h), math.sin(h)), (math.sin(h), -math.cos(h))
        return max(x + f[0] * a + n[0] * w2 / 2 for a in (l2 / 2, -l2 / 2))
    edge = x1 - 1.85 / 2 + 0.05
    lo, hi = p2.s_of(x2, y_lc0), p2.s_of(x1, y_lc1)
    for _ in range(60):
        m = (lo + hi) / 2
        if right_x(m) < edge: lo = m
        else: hi = m
    s2 = lo
    x, y, h = p2.at(s2)
    rear_y = y - l2 / 2 * math.sin(h)
    s1 = p1.s_of(x1, rear_y + 1.1 - 2.3)          # V1's front-left corner 1.1 m past V2's rear corner
    v1 = Vehicle("V1", "Sedan", BLUE, p1, 65 * MPH, [(-0.5, -5.5)], s1, t0=-14.0,
                 post={"v": (3.2, 25.5), "spin": -6, "T": 4.0})
    v2 = Vehicle("V2", "Pickup", ORANGE, p2, 70 * MPH, [], s2, width=w2, length=l2, t0=-14.0,
                 post={"v": (-1.2, 30.5), "spin": 4, "T": 4.4})
    v2.cabin = (0.12, 0.42)
    t_lc = next(t for t, s, _ in v2.tab if p2.at(s)[0] > x2 + 0.05)
    v1.desc, v1.tag_offset, v1.tag3d = "Northbound · center lane", (60, 10), (40, 10)
    v2.desc, v2.tag_offset, v2.tag3d = "Northbound · left lane, moving right", (-190, -60), (-200, -60)
    follow = lambda t: v1.state(min(t, 4.0))[1]
    return {
        "title_lines": ["Lane-change sideswipe"], "subtitle": "Demo 3 · Highway, three lanes northbound",
        "cars": [v1, v2], "contact": (edge, rear_y + 0.6), "scale": 19.0, "center": lambda t: (3.0, follow(t) + 4.0),
        "t_start": -5.0, "t_end": 4.5, "replay": (-2.5, 1.0), "obl": (-2.5, 2.5),
        "camera": lambda t: ((15.0, follow(t) - 30.0, 11.0), (3.5, follow(t) + 6.0, 0.0), 1500),
        "prims": highway_prims(), "big": 900,
        "streets": [(f"HIGHWAY · NORTHBOUND", (16.5, y), 90) for y in range(-160, 200, 45)],
        "signals": [],
        "events": [(-5.0, "V1 in the center lane at 65 mph; V2 in the left lane at 70 mph, passing"),
                   (round(t_lc, 1), "V2 starts moving into the center lane, no turn signal"),
                   (-0.5, "V1 driver brakes"),
                   (0.0, f"Contact: V2 right rear into V1 left front, V1 at {round(v1.v_impact / MPH)} mph"),
                   (4.0, "Both vehicles stopped, V1 on the right shoulder")],
        "facts": ["V1: sedan, center lane, 65 mph (cruise control)", "V2: pickup, left lane, 70 mph, no turn signal (witness)",
                  "V1 brakes 0.5 s before contact", "Dry road, daylight · positions from the (invented) police report"],
    }


def tee_prims(L=420):
    """A rural T-junction: County road east-west (one lane each way), Mill Lane joining from the south with a stop sign
    and stop line for northbound traffic; gravel shoulders, no sidewalks."""
    h = LANE
    pr = [("poly", [(-L, -h - 1.4), (L, -h - 1.4), (L, h + 1.4), (-L, h + 1.4)], GRAVEL),
          ("poly", [(-h - 1.2, -L), (h + 1.2, -L), (h + 1.2, -h), (-h - 1.2, -h)], GRAVEL),
          ("poly", [(-L, -h), (L, -h), (L, h), (-L, h)], ASPHALT),
          ("poly", [(-h, -L), (h, -L), (h, -h + 0.1), (-h, -h + 0.1)], ASPHALT),
          # main road: double yellow centre line, white edge lines (broken at the junction)
          ("seg", -L, 0.12, L, 0.12, 0.12, YELLOW), ("seg", -L, -0.12, L, -0.12, 0.12, YELLOW),
          ("seg", -L, h - 0.15, L, h - 0.15, 0.15, WHITE),
          ("seg", -L, -h + 0.15, -h - 2.0, -h + 0.15, 0.15, WHITE), ("seg", h + 2.0, -h + 0.15, L, -h + 0.15, 0.15, WHITE),
          # side road: centre line and the stop line across the northbound lane
          ("seg", 0.12, -L, 0.12, -h - 2.0, 0.12, YELLOW), ("seg", -0.12, -L, -0.12, -h - 2.0, 0.12, YELLOW),
          ("seg", -h + 0.15, -L, -h + 0.15, -h - 2.0, 0.15, WHITE), ("seg", h - 0.15, -L, h - 0.15, -h - 2.0, 0.15, WHITE),
          ("seg", 0.25, -h - 2.0, h, -h - 2.0, 0.5, WHITE)]
    return pr


def stop_sign():
    """Stop-sign violation at a T-junction: V2 rolls through the stop sign on Mill Lane, turning left, into the path of
    V1 eastbound on the County road at 45 mph."""
    h, R = LANE, 5.4
    x2 = 0.5 * LANE; y1 = -0.5 * LANE              # V2 northbound on the side road; V1 eastbound lane
    cy = 0.5 * LANE - R                             # V2's left turn ends in the westbound lane (y = +1.8)
    p2 = Path((x2, -300)).line(x2, cy).arc(x2 - R, cy, R, 0.0, 0.5 * math.pi).line(-300, 0.5 * LANE).done()
    w2, behind = 1.85, 0.4
    def left_y(s):        # the point on V2's left side, a little behind its centre
        x, y, hd = p2.at(s); f, n = (math.cos(hd), math.sin(hd)), (math.sin(hd), -math.cos(hd))
        return x - behind * f[0] - w2 / 2 * n[0], y - behind * f[1] - w2 / 2 * n[1]
    lo, hi = p2.s_of(x2, -h - 6), p2.s_of(x2 - R, 0.5 * LANE)
    for _ in range(60):
        m = (lo + hi) / 2
        if left_y(m)[1] < y1: lo = m
        else: hi = m
    s2 = lo; cx_, cy_ = left_y(s2)
    p1 = Path((-300, y1)).line(300, y1).done()
    s1 = p1.s_of(cx_ - 2.3, y1)
    v1 = Vehicle("V1", "Sedan", BLUE, p1, 45 * MPH, [(-0.8, -7.0)], s1,
                 post={"v": (5.5, 0.8), "spin": 5, "T": 1.3})
    v2 = Vehicle("V2", "Minivan", ORANGE, p2, 22 * MPH, [(-5.0, -1.75), (-1.6, 1.4)], s2, width=w2, length=5.0,
                 post={"v": (8.5, 2.2), "spin": 40, "T": 1.6})
    # when V2's front crosses the stop line, and how fast it is then (the film says it, from the same numbers)
    stop_y = -h - 2.0
    t_line, v_line = next((t, v) for t, s, v in v2.tab if p2.at(s)[1] + 2.5 >= stop_y)
    v1.desc, v1.tag_offset, v1.tag3d = "Eastbound · County road", (-60, 30), (-180, 0)
    v2.desc, v2.tag_offset, v2.tag3d = "Northbound · stop sign · left turn", (30, 10), (40, -50)
    return {
        "title_lines": ["Rolling through a stop sign"], "subtitle": "Demo 4 · Left turn out of a T-intersection",
        "cars": [v1, v2], "contact": (cx_, y1), "scale": 16.0, "center": (-12.0, -7.0),
        "t_start": -5.0, "t_end": 2.5, "replay": (-2.5, 1.5), "obl": (-3.0, 2.5),
        "camera": ((-13.0, -33.0, 12.0), (-1.0, -1.0, 0.0), 1700),
        "prims": tee_prims(), "big": 500,
        "signs": [{"at": (h + 2.2, -h - 3.2)}],
        "streets": [("COUNTY RD 9", (-30.0, h + 4.0), 0), ("MILL LN", (-h - 4.0, -22.0), 90)],
        "signals": [],
        "events": [(-5.0, "V2 northbound on Mill Ln at 22 mph, stop sign ahead; V1 eastbound at 45 mph"),
                   (round(t_line, 1), f"V2 passes the stop line at {round(v_line / MPH)} mph without stopping"),
                   (-0.8, "V1 driver brakes"),
                   (0.0, f"Contact: V1 front into V2 driver side, V1 at {round(v1.v_impact / MPH)} mph"),
                   (1.5, "Both vehicles at rest")],
        "facts": ["V1: sedan, eastbound on County Rd 9, 45 mph, no stop sign", "V2: minivan, northbound on Mill Ln, stop sign, turning left",
                  "V2 slows but does not stop; V1 brakes 0.8 s before contact", "Dry road, daylight · positions from the (invented) police diagram"],
    }


def truck_turn():
    """Wide right turn (30 Dec): V2, a tractor-trailer in the left northbound lane, turns right at the light; its trailer
    cuts the corner and closes on V1, a sedan beside it in the right lane."""
    xt, x1, R = LANE / 2, 1.5 * LANE, 12.0
    p2 = Path((xt, -260)).line(xt, -LANE / 2 - R).arc(xt + R, -LANE / 2 - R, R, math.pi, 0.5 * math.pi).line(240, -LANE / 2).done()
    p1 = Path((x1, -260)).line(x1, 200).done()
    y1 = -14.6                                            # V1's centre at contact: its front just past the stop bar
    drive = [(-6.4, -2.2), (-2.75, 0.0)]                  # the truck slows from 25 mph to about 7 mph before the turn
    s1 = p1.s_of(x1, y1)
    v1 = Vehicle("V1", "Sedan", BLUE, p1, 20 * MPH, [(-6.0, -1.0), (-1.3, -2.0)], s1, post={"v": (0.95, 0.25), "spin": -5, "T": 1.3})
    probe = Semi("V2", "Tractor-trailer", ORANGE, p2, 25 * MPH, drive, p2.s_of(xt, -LANE / 2 - R))
    s2 = next(s for s in (p2.s_of(xt, -LANE / 2 - R) + i * 0.02 for i in range(2000))
              if overlap(box_of(probe, s), v1.corners(0.0)))
    v2 = Semi("V2", "Tractor-trailer", ORANGE, p2, 25 * MPH, drive, s2, roll=0.9)
    v1.desc, v1.tag_offset, v1.tag3d = "Northbound · right lane", (40, 10), (60, 20)
    v2.desc, v2.tag_offset, v2.tag3d = "Left lane · turning right", (-250, -60), (-60, -110)
    t_turn = next(t for t, s, _ in v2.tab if s >= p2.s_of(xt, -LANE / 2 - R))
    cx, cy, _, _ = v1.corners(0.0)[0] + v1.corners(0.0)[0]
    return {
        "title_lines": ["Truck right turn,", "car alongside"], "subtitle": "Demo 5 · Tractor-trailer from the left lane",
        "cars": [v1, v2], "contact": (cx, cy), "scale": 13.0, "center": (6.0, -23.0),
        "t_start": -6.0, "t_end": 2.5, "replay": (-2.5, 1.5), "obl": (-2.6, 2.0),
        "camera": ((27.0, -37.0, 15.0), (5.0, -10.0, 0.0), 1350),
        "streets": [("MARKET ST", (-HALF - 6.0, -47.0), 90), ("2ND AVE", (-32.0, -HALF - 6.0), 0)],
        "signals": [{"at": (HALF + 6.5, HALF + 2.5), "state": "green", "label": "NB"}],
        "events": [(-6.0, "Both northbound on green: V2 in the left lane, V1 beside its trailer in the right lane"),
                   (round(t_turn, 1), f"V2 starts its right turn from the left lane at {round(next(v for t, s, v in v2.tab if t >= t_turn) / MPH)} mph"),
                   (-1.3, "V1 driver brakes harder"),
                   (0.0, f"Contact: V2 trailer side into V1 left front, V1 at {round(v1.v_impact / MPH)} mph"),
                   (1.3, "Both vehicles at rest, V1 against the curb")],
        "facts": ["V1: sedan, northbound, right lane, green signal", "V2: tractor with a 53 ft trailer, left lane, turning right",
                  "Lanes, speeds and braking as stated in the (invented) report", "Dry road, daylight · the trailer follows the tractor, inside its path"],
    }


def motorcycle():
    """Left turn across a motorcycle (2 Jan): V2 turns left on a green ball; V3, a van waiting to turn left in the inner
    northbound lane, stands between V2 and the motorcycle V1 in the lane beside it. The sequence stops at the contact."""
    x1, R = 1.5 * LANE, 9.0; cx, cy = -LANE / 2 + R, R - LANE / 2
    p2 = Path((-LANE / 2, 260)).line(-LANE / 2, cy).arc(cx, cy, R, math.pi, 1.5 * math.pi).line(220, cy - R).done()
    p1 = Path((x1, -260)).line(x1, 200).done()
    p3 = Path((LANE / 2, -260)).line(LANE / 2, 200).done()
    s_turn = p2.s_of(-LANE / 2, cy)
    v1 = Moto("V1", "Motorcycle", BLUE, p1, 35 * MPH, [(-0.8, -6.0)], p1.s_of(x1, -40))
    drive = [(-5.2, -2.3), (-2.9, 0.3)]
    def at(s2, y): return (Vehicle("V2", "SUV", ORANGE, p2, 25 * MPH, drive, s2, width=1.9, length=4.8).corners(0.0),
                           Moto("V1", "Motorcycle", BLUE, p1, 35 * MPH, [], p1.s_of(x1, y)).corners(0.0))
    s2 = p2.s_of(cx, cy - R) - 0.6                        # V2 is nearly through its turn, across the motorcycle's lane
    y1 = next(y for y in (-16 + i * 0.02 for i in range(900)) if overlap(*at(s2, y)))
    v1 = Moto("V1", "Motorcycle", BLUE, p1, 35 * MPH, [(-0.8, -6.0)], p1.s_of(x1, y1))
    v2 = Vehicle("V2", "SUV", ORANGE, p2, 25 * MPH, drive, s2, width=1.9, length=4.8)
    v3 = Vehicle("V3", "Van", GREY, p3, 0.0, [], p3.s_of(LANE / 2, -HALF - 4.6 - 2.8), length=5.6, width=2.05, stopped=True)
    v3.cabin = (-0.06, 0.8)
    v1.desc, v1.tag_offset, v1.tag3d = "Northbound · green · straight", (30, 10), (-165, 15)
    v2.desc, v2.tag_offset, v2.tag3d = "Southbound · green ball · left turn", (40, -50), (-90, -90)
    v3.desc, v3.tag_offset, v3.tag3d = "Northbound · waiting to turn left", (-210, 10), (-190, -50)
    t_turn = next(t for t, s, _ in v2.tab if s >= s_turn)
    return {
        "title_lines": ["Left turn across", "a motorcycle"], "subtitle": "Demo 6 · A waiting van between the two",
        "cars": [v1, v2, v3], "contact": (x1, y1 + 1.1), "scale": 16.5, "center": (3.0, -9.5), "stop_at": 0.0,
        "t_start": -5.0, "t_end": 1.5, "replay": (-3.0, 0.8), "obl": (-3.2, 1.2),
        "camera": ((23.0, -37.0, 17.0), (3.2, -10.5, 0.0), 1380),
        "streets": [("RIVER RD", (-HALF - 6.0, -30.0), 90), ("ELM ST", (-27.0, -HALF - 6.0), 0)],
        "signals": [{"at": (HALF + 6.5, HALF + 2.5), "state": "green", "label": "NB"}, {"at": (-HALF - 5.5, HALF + 6.5), "state": "green", "label": "SB"}],
        "events": [(-5.0, "V1 northbound in the right lane at 35 mph; V3 waits in the left lane to turn"),
                   (round(t_turn, 1), f"V2 begins its left turn at {round(next(v for t, s, v in v2.tab if t >= t_turn) / MPH)} mph; V3 stands between V2 and V1"),
                   (-0.8, "V1 rider reacts and brakes"),
                   (0.0, f"Contact: V1 front into V2 passenger side at {round(v1.v_impact / MPH)} mph. The sequence stops here")],
        "facts": ["V1: motorcycle, northbound, right lane, 35 mph, green signal", "V2: SUV, southbound, left turn, green ball (no arrow)",
                  "V3: van, stopped, waiting to turn left", "V1 brakes 0.8 s before contact · dry road, daylight", "What happens to the rider is never shown"],
    }


def box_of(semi, s):
    from crashkit import box
    return box(*semi.trailer_at(s), semi.NOSE, semi.TAIL, 2.6)


SCENARIOS = {"motorcycle": motorcycle, "truck_turn": truck_turn, "left_turn": left_turn, "rear_end": rear_end, "sideswipe": sideswipe, "stop_sign": stop_sign}

if __name__ == "__main__":
    from crashkit import render
    out = os.path.join(HERE, "demos"); os.makedirs(out, exist_ok=True)
    for name in (sys.argv[1:] or list(SCENARIOS)):
        print(name, render(name, os.path.join(out, f"crash_explainer_demo_{name}.mp4")))
