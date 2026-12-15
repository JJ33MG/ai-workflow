"""The two portfolio demos of Crash Explainer (15 Dec). Generic, invented intersections and facts: no real case, no real
place, no real people. Speeds and times are the "supplied facts" of a made-up file, shown as the client would give them.

  python3 productions/crash-explainer/demos.py [left_turn|rear_end ...]   # renders to productions/crash-explainer/demos/
"""
import math, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from crashkit import HALF, LANE, Path, Vehicle, contact_on_side  # noqa: E402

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
        "title_lines": ["Left-turn failure to yield"], "subtitle": "Demo 1 · T-bone at a signalised intersection",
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
                   (1.0, "V2 pushed about 3 m forward; both at rest")],
        "facts": ["V2: hatchback, stopped at red signal (northbound)", "V1: pickup, northbound, 40 mph",
                  "V1 brakes 1.1 s before contact", "Dry road, daylight · cross traffic on green"],
    }


SCENARIOS = {"left_turn": left_turn, "rear_end": rear_end}

if __name__ == "__main__":
    from crashkit import render
    out = os.path.join(HERE, "demos"); os.makedirs(out, exist_ok=True)
    for name in (sys.argv[1:] or list(SCENARIOS)):
        print(name, render(name, os.path.join(out, f"crash_explainer_demo_{name}.mp4")))
