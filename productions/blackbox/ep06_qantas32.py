"""The Black Box Files 6: Qantas Flight 32 (Airbus A380-842 VH-OQA, 4 November 2010).
Facts: ATSB Transport Safety Report AO-2010-089, "In-flight uncontained engine failure overhead Batam Island, Indonesia,
4 November 2010, VH-OQA, Airbus A380-842", final, 27 June 2013: https://www.atsb.gov.au/investigations/ao-2010-089
(read from the FAA's copy: https://www.faa.gov/sites/faa.gov/files/QantasA380_Accident_Report.pdf).
Section references per fact are in research/qantas_32.md. The report gives times in UTC; the script says Singapore
local time (UTC+8). The report names no one; the captain's name is from ABC Four Corners (2011/2020). No cockpit audio of
the failure exists (the recorder was overwritten), so there are no cockpit quotes from it; the ECAM lines are verbatim
from the report's appendix A. The report gives no count of ECAM messages, so the script gives none, and no approach speed."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bbkit import *
from scenes_qf32 import a380_scene, ecam, runway, engine_foam

DIR = "/tmp/claude-0/blackbox/ep06"
TAG = "QANTAS 32 · 4 NOVEMBER 2010"
SERIES = "THE BLACK BOX FILES"

LINES = [
    ("n1", "Thursday the fourth of November, twenty ten. Singapore. Ten o'clock in the morning."),
    ("n2", "Qantas Flight thirty-two to Sydney. An Airbus A380, the biggest passenger aircraft in the world. Four hundred and sixty-nine people on board."),
    ("n3", "Four minutes after takeoff, climbing through seven thousand feet over the Indonesian island of Batam, the crew hear two loud bangs, almost at the same moment."),
    ("n4", "Inside the number two engine, a turbine disc has burst. Pieces of it have gone straight through the wing."),
    ("n5", "The screens fill with warnings. Fuel is pouring out. Hydraulics, electrics, brakes. One system after another."),
    ("n6", "Nearly two hours later, they would be back on the ground in Singapore. Every one of them unhurt."),
    ("n7", "This is the story of Qantas Flight thirty-two."),
    # 1 the biggest airliner
    ("a1", "The aircraft was an Airbus A380, registration Victor Hotel Oscar Quebec Alpha. Built in France in two thousand and eight. Four Rolls-Royce Trent nine hundred engines."),
    ("a2", "The engines are numbered from left to right. Number two is the inner engine on the left wing."),
    ("a3", "That morning there were five pilots in the cockpit. The captain and first officer. A second officer, for the long flight. And two check captains: one being trained to check other pilots, and one supervising him."),
    ("a4", "Together they had more than seventy thousand flying hours. The captain was Richard de Crespigny."),
    ("a5", "In the cabin: twenty-four cabin crew, and four hundred and forty passengers."),
    ("a6", "At three minutes to ten, local time, Flight thirty-two lifted off from Changi Airport."),
    # 2 the bang
    ("b1", "What nobody on board could see: deep inside the number two engine, a small oil pipe had a crack."),
    ("b2", "The oil sprayed into air that was hotter than three hundred and sixty degrees. Hot enough for the oil to light by itself. About a minute before the bangs, a fire started inside the engine."),
    ("b3", "The fire burned through the arm that holds one of the turbine discs. The disc came free from its shaft. With nothing holding it back, it spun faster and faster."),
    ("b4", "Four seconds later, at one minute past ten, it burst."),
    ("b5", "The disc broke into three large pieces. One went through the front of the left wing, through a fuel tank, and out through the top of the wing. Another went through the belly of the aircraft."),
    ("b6", "On Batam Island below, pieces fell over an area of about one and a half square kilometres, and damaged buildings. Nobody on the ground was confirmed hurt."),
    # 3 the warnings
    ("c1", "On the flight deck, the first warning came three seconds before the burst. Then they came all at once."),
    ("c2", "The investigators listed the messages. Slats. Hydraulics. Fuel jettison. Flight controls. The report does not give a number. It calls it a multitude."),
    ("c3", "The pieces of the disc had cut about six hundred and fifty wires. The green hydraulic system was gone. The slats on the front of the wings were gone. The automatic thrust, gone. The brakes on the left wing, gone."),
    ("c4", "And fuel was leaking from the left wing. About five thousand kilograms of it before they landed."),
    ("c5", "At two minutes past ten, the crew called Singapore. Not a mayday, but a pan. Then they shut down the number two engine, and fired its extinguishers. They never got a confirmation. Of the two bottles, only one had worked. The wires to the other were cut."),
    ("c6", "They asked for somewhere to hold, close to Singapore. And they started to work through the list."),
    # 4 holding
    ("d1", "For more than an hour, at seven thousand four hundred feet, the aircraft flew in circles off the coast. Nine orbits."),
    ("d2", "Five pilots read each message, did each action, and checked what still worked. The first pass through the warnings alone took about fifty minutes."),
    ("d3", "In the cabin, the customer service manager went to every crew station in person, to tell the cabin crew what was going on."),
    ("d4", "Then came the hardest question. Could they stop on the runway?"),
    ("d5", "The aircraft was far too heavy to land. Fuel jettison did not work. It would touch down at four hundred and thirty-one tonnes. Forty-one tonnes over its maximum landing weight."),
    ("d6", "No slats. Reduced brakes. Only one engine that could give reverse thrust. They entered all of it into the landing calculator. The answer came back: no result."),
    ("d7", "The runway was too short. They checked the numbers, and entered the real weight. This time the answer was: possible. With a hundred metres to spare."),
    # 5 the landing
    ("e1", "At about half past eleven, they turned back towards Singapore. The landing gear would not come down normally. It came down by gravity."),
    ("e2", "On the way down, a warning sounded: speed, speed, speed. The aircraft was close to its slowest safe speed. The autopilot dropped out, and the captain flew the rest of the approach by hand."),
    ("e3", "At thirteen minutes to twelve, Flight thirty-two touched down on runway two zero centre. Four thousand metres long."),
    ("e4", "Reverse thrust on one engine. Manual braking. The first part of the deceleration, the crew said, felt slow."),
    ("e5", "The aircraft stopped about a hundred and fifty metres from the end of the runway."),
    # 6 the engine that would not stop
    ("f1", "They were down. But it was not over. Fuel was still leaking. The brakes on the left side were nine hundred degrees, and climbing."),
    ("f2", "The crew shut down the engines. Three and four stopped. Number one did not. Its fuel valves had lost their wiring. It kept running."),
    ("f3", "They tried the master switch. The fire button. The fire bottles. Circuit breakers. Engineers came, and tried everything they knew. The engine kept running."),
    ("f4", "So the passengers stayed on board, with the doors closed, until it was safe. About fifty minutes after landing, they began to leave by stairs. One door. One hour."),
    ("f5", "In the end, the fire service pumped water, and then foam, into the engine's intake. Three hours after landing, the number one engine finally stopped. The airline's word for it: drown."),
    ("f6", "Four hundred and forty passengers. Twenty-nine crew. There were no reported injuries."),
    # 7 the report
    ("g1", "The Australian Transport Safety Bureau published its final report in June twenty thirteen."),
    ("g2", "The oil pipe was made with a counter bore that was out of line. The wall of the pipe should have been at least zero point eight two millimetres thick. In one place, it was zero point three five."),
    ("g3", "Over time, a fatigue crack grew in that thin wall, until the oil came through."),
    ("g4", "The report also found a culture at the engine maker's factory, where it was considered acceptable not to declare small mistakes."),
    ("g5", "Rolls-Royce removed forty engines from service, worldwide. Five of them from Qantas. And within a month, every Trent nine hundred had new software, to shut the engine down before a disc can overspeed."),
    ("g6", "About the crew, the report was clear. They managed the event as a competent team."),
    ("g7", "And the aircraft? Despite all that damage, it was capable of continued safe flight and landing."),
    # closing
    ("h1", "Five pilots. Twenty-four cabin crew. An hour of checklists. And a wall of metal a third of a millimetre thin."),
    ("h2", "All four hundred and sixty-nine people walked down the stairs in Singapore."),
]

ECAM_FIRST = [("ENG 2 TURBINE OVHT", RED), ("F/CTL SLAT SYS 1+2 FAULT", AMBER), ("HYD G RSVR PRESS LO", AMBER),
              ("FUEL JETTISON VLV NOT CLOSED", AMBER), ("F/CTL ALTN LAW (PROT LOST)", AMBER)]

SINGAPORE = {
    "places": {"Changi": (980, 420), "Burst (Batam)": (760, 700), "Holding": (1260, 300), "Changi ": (980, 420)},
    "water": [[(0, 520), (1920, 470), (1920, 1080), (0, 1080)]],
    "land": [[(0, 180), (1920, 140), (1920, 460), (1300, 470), (980, 460), (500, 500), (0, 510)],
             [(560, 660), (900, 640), (960, 760), (620, 800)], [(1180, 620), (1600, 600), (1680, 760), (1220, 780)]],
    "labels": [((140, 260), "Singapore and Malaysia"), ((600, 820), "Batam"), ((1280, 800), "Bintan")],
}

def singapore(route, glide=None, progress_s=5.0, glide_s=3.0):
    return route_map("SINGAPORE STRAIT (ILLUSTRATION)", SINGAPORE["places"], route, glide=glide, land=SINGAPORE["land"],
                     water=SINGAPORE["water"], labels=SINGAPORE["labels"], progress_s=progress_s, glide_s=glide_s)

def orbits(d, t):
    """Holding: nine circles drawn one after another north of Bintan."""
    grid(d); stamp(d, "HOLDING · 7,400 FT · NINE ORBITS")
    n = min(9, int(t / 0.6) + 1)
    for i in range(n):
        cx = 760 + i * 50
        d.ellipse([Q(cx - 220, 340), Q(cx + 220, 740)], outline=AMBER if i == n - 1 else DIM, width=int(3 * S))
    d.text(Q(960, 900), f"orbit {n} of 9", font=font("Bold", 40, mono=True), fill=LINE, anchor="mm")

def disc(d, t):
    """The IP turbine disc coming free: it spins faster, then breaks into three pieces."""
    grid(d); stamp(d, "INTERMEDIATE PRESSURE TURBINE DISC (ILLUSTRATION)")
    cx, cy, r = 960, 500, 230
    spin = t * (2 + t * 3)
    if t < 3.0:
        d.ellipse([Q(cx - r, cy - r), Q(cx + r, cy + r)], outline=LINE, width=int(6 * S))
        d.ellipse([Q(cx - 60, cy - 60), Q(cx + 60, cy + 60)], outline=DIM, width=int(4 * S))
        for k in range(36):
            a = spin + k * math.pi / 18
            d.line([Q(cx + r * math.cos(a), cy + r * math.sin(a)), Q(cx + (r + 40) * math.cos(a), cy + (r + 40) * math.sin(a))], fill=LINE, width=int(4 * S))
        d.text(Q(cx, cy + 360), "free of its shaft: speeding up", font=font("Bold", 36, mono=True), fill=AMBER, anchor="mm")
    else:
        k = ease((t - 3.0) / 1.0) * 150  # small enough that every piece stays in the frame
        for j in range(3):
            a = math.radians(j * 120 + 30)
            ox, oy = cx + k * math.cos(a), cy + k * math.sin(a)
            d.pieslice([Q(ox - r, oy - r), Q(ox + r, oy + r)], j * 120 + 5, j * 120 + 115, outline=RED, width=int(6 * S))
        d.text(Q(cx, cy + 470), "burst: three large pieces", font=font("Bold", 36, mono=True), fill=RED, anchor="mm")

def oil_fire(d, t):
    """The oil feed stub pipe: oil through the crack into very hot air, lighting by itself."""
    grid(d); stamp(d, "HP/IP BUFFER SPACE · 365–375 °C (ILLUSTRATION)")
    d.rectangle([Q(300, 500), Q(1100, 560)], outline=LINE, width=int(5 * S))
    d.text(Q(700, 460), "oil feed stub pipe", font=font("SemiBold", 34), fill=LINE, anchor="mm")
    d.line([Q(860, 500), Q(880, 560)], fill=RED, width=int(4 * S))
    for i in range(14):
        u = (t * 0.8 + i / 14) % 1.0
        x = 880 + 500 * u; y = 560 + 120 * u + 40 * math.sin(i)
        d.ellipse([Q(x - 7, y - 7), Q(x + 7, y + 7)], fill=AMBER)
    if t > 1.5:
        for i in range(7):
            fx = 1250 + i * 60; fl = 60 + 40 * math.sin(t * 8 + i)
            d.polygon([Q(fx, 760), Q(fx + 28, 760 - fl * 2), Q(fx + 56, 760)], fill=RED)
        d.text(Q(1450, 860), "oil lights by itself above about 280 °C", font=font("Bold", 30, mono=True), fill=AMBER, anchor="mm")

def lost(d, t):
    """The systems the damage took away, crossed out one by one."""
    grid(d); stamp(d, "WHAT THE DEBRIS CUT · ABOUT 650 WIRES")
    items = ["Green hydraulic system", "Leading-edge slats", "Autothrust", "Left wing brakes", "Fuel jettison", "One of four AC electrical systems", "Normal landing gear extension"]
    for i, it in enumerate(items):
        y = 230 + i * 100
        d.text(Q(300, y), it, font=font("SemiBold", 46), fill=LINE)
        if t > 0.6 + i * 0.6:
            w = d.textlength(it, font=font("SemiBold", 46))
            d.line([Q(290, y + 30), (Q(300, 0)[0] + w + 10 * S, Q(0, y + 30)[1])], fill=RED, width=int(5 * S))

def calculator(d, t):
    """The landing calculator: first 'no result', then 'landing feasible, 100 m to spare'."""
    grid(d); stamp(d, "LANDING PERFORMANCE (ILLUSTRATION)")
    d.rounded_rectangle([Q(560, 220), Q(1360, 860)], radius=int(24 * S), fill=(6, 8, 12), outline=DIM, width=int(4 * S))
    rows = [("WEIGHT", "431,712 kg"), ("MAX LANDING", "391,000 kg"), ("INOP SYSTEMS", "9"), ("RUNWAY 20C", "4,000 m")]
    for i, (a, b) in enumerate(rows):
        d.text(Q(620, 290 + i * 70), a, font=font("Bold", 32, mono=True), fill=DIM)
        d.text(Q(1300, 290 + i * 70), b, font=font("Bold", 32, mono=True), fill=LINE, anchor="ra")
    if t > 1.2:
        ok = t > 4.0
        d.text(Q(960, 680), "LANDING FEASIBLE" if ok else "NO RESULT", font=font("ExtraBold", 64, mono=True), fill=GREEN if ok else RED, anchor="mm")
        if ok: d.text(Q(960, 770), "margin: 100 m", font=font("Bold", 40, mono=True), fill=GREEN, anchor="mm")

SHOTS = [
    (["n1"], 0.6, date_card("4 NOVEMBER 2010", "Singapore · 10:00 local time")),
    (["n2"], 0.5, plane_card("AIRBUS A380-842 · 469 ON BOARD", "Singapore to Sydney", engines=2)),
    (["n3"], 0.6, a380_scene("10:01 · CLIMBING THROUGH 7,000 FT · OVER BATAM", hit_at=5.5)),
    (["n4"], 0.6, a380_scene("No. 2 ENGINE", hit_at=0.0, label="debris through the left wing")),
    (["n5"], 0.8, ecam("10:01 LOCAL", ECAM_FIRST, per=0.7)),
    (["n6"], 0.8, singapore(["Changi", "Burst (Batam)", "Holding", "Changi "], progress_s=4.5)),
    (["n7"], 2.0, title(SERIES, "Qantas 32", "Airbus A380 · Singapore to Sydney · 2010")),
    ([], 2.2, chapter(1, "The biggest airliner")),
    (["a1"], 0.5, a380_scene("VH-OQA · AIRBUS A380-842 · 4 × ROLLS-ROYCE TRENT 972-84", label="built 2008")),
    (["a2"], 0.6, a380_scene("ENGINES 1–4, LEFT TO RIGHT", hit_at=None, label="No. 2: inner left")),
    (["a3"], 0.6, card("THE FLIGHT DECK", "Five pilots", ["Captain · First officer", "Second officer, for crew relief", "Check captain under training", "Supervising check captain"])),
    (["a4"], 0.6, big_number("FLYING HOURS, ALL FIVE TOGETHER", "72,411 h", ["captain: Richard de Crespigny (name: ABC; the report names no one)"], col=LINE)),
    (["a5"], 0.5, bars("ON BOARD · 469", [("Passengers", 440, LINE), ("Cabin crew", 24, AMBER), ("Flight crew", 5, AMBER)], unit="")),
    (["a6"], 0.6, card("09:56:47 LOCAL", "Airborne", ["Changi Airport, runway 20C", "Bound for Sydney"])),
    ([], 2.2, chapter(2, "Two loud bangs")),
    (["b1"], 0.6, oil_fire),
    (["b2"], 0.8, oil_fire),
    (["b3"], 0.4, disc),
    (["b4"], 1.0, quote("10:01:11 LOCAL · THE CREW'S ACCOUNT", "two, almost coincident 'loud bangs'", "ATSB report, section 1.1")),
    (["b5"], 0.8, a380_scene("UNCONTAINED ENGINE FAILURE", hit_at=0.0, leak_at=2.0, label="one piece: through the fuel tank")),
    (["b6"], 0.8, singapore(["Changi", "Burst (Batam)"], progress_s=3.0)),
    ([], 2.2, chapter(3, "A multitude of warnings")),
    (["c1"], 0.6, ecam("10:01:08 LOCAL · FIRST MESSAGE", ECAM_FIRST[:1], per=5)),
    (["c2"], 0.8, ecam("ECAM MESSAGES · ATSB APPENDIX A", ECAM_FIRST, per=0.9)),
    (["c3"], 0.8, lost),
    (["c4"], 0.6, a380_scene("FUEL FROM THE LEFT WING", hit_at=0.0, leak_at=0.0, label="about 5,000 kg lost in flight")),
    (["c5"], 0.8, card("10:02 LOCAL", "PAN, not mayday", ["No. 2 engine shut down", "Extinguisher bottles fired: no confirmation", "Only one of the two had worked: wiring cut"], col=AMBER)),
    (["c6"], 0.6, singapore(["Changi", "Burst (Batam)", "Holding"], progress_s=3.0)),
    ([], 2.2, chapter(4, "Can we stop?")),
    (["d1"], 0.6, orbits),
    (["d2"], 0.6, big_number("FIRST PASS THROUGH THE WARNINGS", "≈ 50 min", ["five pilots, one message at a time"], col=LINE)),
    (["d3"], 0.6, card("THE CABIN", "In person", ["The customer service manager briefed every crew station", "440 passengers kept informed"])),
    (["d4"], 0.8, quote("THE QUESTION", "can we stop on the runway?", "the crew's problem")),
    (["d5"], 0.6, bars("LANDING WEIGHT", [("Maximum landing weight", 391000, LINE), ("Flight 32 at touchdown", 431712, RED)], unit="kg")),
    (["d6"], 0.6, calculator),
    (["d7"], 0.8, calculator),
    ([], 2.2, chapter(5, "Runway two zero centre")),
    (["e1"], 0.6, card("11:37 LOCAL", "Gear down", ["Normal extension lost", "Down by gravity: the emergency procedure"])),
    (["e2"], 0.8, quote("11:45:36 LOCAL · 1,000 FT", "speed speed speed", "low-energy alert")),
    (["e3"], 0.6, runway("11:46:47 LOCAL · TOUCHDOWN · RUNWAY 20C", 4000, 3850, 150, labels=("", "left over"))),
    (["e4"], 0.6, card("THE ROLLOUT", "Slow", ["Reverse thrust: No. 3 engine only", "Manual braking · no slats · reduced spoilers"])),
    (["e5"], 0.8, big_number("STOPPED FROM THE RUNWAY END", "≈ 150 m", ["the calculator had predicted 100 m to spare"], col=GREEN)),
    ([], 2.2, chapter(6, "The engine that would not stop")),
    (["f1"], 0.6, big_number("LEFT BODY GEAR BRAKES", "900 °C", ["and rising"], col=RED)),
    (["f2"], 0.6, gauges("ENGINES AFTER LANDING", ["ENG 1", "ENG 3", "ENG 4"], [None, 1.0, 1.4], warn=["", "OFF", "OFF"], value=20)),
    (["f3"], 0.6, card("No. 1 ENGINE", "Still running", ["Master switch · fire push button · fire bottles", "Circuit breakers · fuel transfer valves", "Engineers on the ground"], col=AMBER)),
    (["f4"], 0.6, card("DISEMBARKING", "By stairs", ["Doors kept closed until it was safe", "Started about 50 minutes after landing", "One door, about one hour"])),
    (["f5"], 0.8, engine_foam("14:53 LOCAL · ABOUT 3 HOURS AFTER LANDING")),
    (["f6"], 0.8, big_number("ON BOARD · 469 PEOPLE", "No injuries", ["440 passengers · 29 crew"], col=GREEN)),
    ([], 2.2, chapter(7, "The investigation")),
    (["g1"], 0.6, card("ATSB · AO-2010-089", "Final report", ["Published 27 June 2013", "302 pages"])),
    (["g2"], 0.8, bars("OIL FEED STUB PIPE · WALL THICKNESS", [("Design, nominal", 0.91, LINE), ("Minimum allowed", 0.82, DIM), ("Thinnest point, failed pipe", 0.35, RED)], unit="mm", fmt="{}")),
    (["g3"], 0.6, quote("ATSB · CONTRIBUTING FACTOR", "a fatigue crack had developed in the thin-wall section of the oil feed stub pipe", "ATSB 6.1")),
    (["g4"], 0.8, quote("ATSB · CONTRIBUTING FACTOR", "it was considered acceptable to not declare ... minor non-conformances", "about the engine maker's Hucknall facility")),
    (["g5"], 0.6, card("SAFETY ACTIONS", "What changed", ["Rolls-Royce removed 40 engines worldwide, 5 from Qantas", "New software by 6 Dec 2010: shuts the engine down before a disc overspeeds", "EASA emergency airworthiness directive, 10 Nov 2010"])),
    (["g6"], 0.8, quote("ATSB · FINDINGS", "The flight and cabin crew managed the event as a competent team", "ATSB 6.3")),
    (["g7"], 0.8, quote("ATSB · FINDINGS", "the aircraft was capable of continued safe flight and landing", "ATSB 6.3")),
    (["h1"], 0.6, timeline("QANTAS 32 · SINGAPORE LOCAL TIME", [("09:56", "Takeoff"), ("10:01", "Disc burst"), ("10:02", "PAN call"), ("10:18", "Holding"), ("11:46", "Touchdown"), ("12:39", "Stairs"), ("14:53", "No. 1 stops")])),
    (["h2"], 0.8, plane_card("VH-OQA", "469 people home")),
    ([], 1.5, title(SERIES, "Qantas 32", "Airbus A380 · Singapore to Sydney · 2010")),
    ([], 5.0, sources(["ATSB Transport Safety Report AO-2010-089: In-flight uncontained engine failure overhead Batam Island, Indonesia, 4 November 2010, VH-OQA, Airbus A380-842 (final, 27 June 2013)",
                       "Captain's name: ABC Four Corners (2011). ECAM lines: ATSB appendix A.",
                       "Times are Singapore local time (UTC+8). Drawings are illustrations, not to scale."])),
]

_AT = {k: i for i, (keys, _, _) in enumerate(SHOTS) for k in keys}

def cues(st, total):
    I = lambda k: st[_AT[k]]
    return [(sfx("cabin"), I("n1"), 0.3), (sfx("hit"), I("n3") + 5.5, 0.9), (sfx("chime"), I("n5"), 0.5), (sfx("wind"), I("n6"), 0.3),
            (sfx("hit"), I("n7"), 0.7), (sfx("cabin"), I("a6"), 0.3), (sfx("spool"), I("b3"), 0.6), (sfx("hit"), I("b4"), 0.9),
            (sfx("chime"), I("c1"), 0.5), (sfx("chime"), I("c2") + 1.0, 0.4), (sfx("wind"), I("d1"), 0.3), (sfx("hit"), I("d6") + 1.5, 0.6),
            (sfx("chime"), I("e2"), 0.6), (sfx("hit"), I("e3") + 0.5, 0.7), (sfx("spool"), I("f2"), 0.5), (sfx("hit"), I("f6"), 0.5), (sfx("hit"), st[-1], 0.6)]

from bbkit import shot_of
SHORTS = [("A turbine disc burst. 469 people on board.", 0, 6),  # online since 7 Dec: kept as it is
          # 7 Dec (Jarne): set the scene first, end on a question, never give the ending away
          {"title": "The engine that would not stop.", "a": shot_of(SHOTS, "f1"), "b": shot_of(SHOTS, "f4"),
           "intro": ["November twenty ten. A Qantas A380 with four hundred and sixty-nine people on board has just made an emergency landing in Singapore, after one of its engines burst apart.",
                     "They are on the ground. They are safe. Or so it seems."],
           "outro": "So how do you stop an engine that will not stop?"}]

if __name__ == "__main__":
    render(DIR, LINES, SHOTS, cues, f"{DIR}/blackbox_06_qantas_32.mp4", short=SHORTS)
