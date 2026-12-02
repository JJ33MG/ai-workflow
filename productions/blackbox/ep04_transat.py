"""The Black Box Files 4: Air Transat Flight 236 (Airbus A330-243 C-GITS, 24 August 2001).
Facts: GPIAA (Portugal) final report 22/ACCID/GPIAA/2001, "All Engines-out Landing Due to Fuel Exhaustion, Air
Transat, Airbus A330-243 marks C-GITS, Lajes, Azores, Portugal, 24 August 2001" (read at
https://www.fss.aero/accident-reports/dvdfiles/PT/2001-08-24-PT.pdf). Section references per fact are in
research/air_transat_236.md. Crew names: The Globe and Mail (the report names no one). The C$250,000 fine: CBC and
The Globe and Mail. Times are UTC as in the report (the Azores were on UTC that night).
Where the report contradicts itself (glide distance 65 vs 78 NM, injury counts) the script uses the main text
(65 NM; 2 serious injuries, both passengers, from the injury table) and says "about". Nothing invented."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bbkit import *

DIR = "/tmp/claude-0/blackbox/ep04"
TAG = "AIR TRANSAT 236 · 24 AUGUST 2001"
SERIES = "THE BLACK BOX FILES"

LINES = [
    ("n1", "The twenty-fourth of August, two thousand and one. Thirty-nine thousand feet above the Atlantic Ocean, in the middle of the night."),
    ("n2", "Air Transat Flight two three six. An Airbus A330, from Toronto to Lisbon, with two hundred and ninety-three passengers and thirteen crew."),
    ("n3", "At thirteen minutes past six, the right engine stops. Thirteen minutes later, the left engine stops too."),
    ("n4", "The nearest runway is on a small island in the Azores. About sixty-five nautical miles away."),
    ("n5", "There is no fuel left on board. Not a little. None."),
    ("n6", "How does a two-year-old airliner run dry over the middle of the ocean? It started a week earlier, with one wrong part, in a maintenance hangar."),
    ("n7", "This is the story of Air Transat Flight two three six."),
    # 1 the loaned engine
    ("a1", "The aircraft was an Airbus A330, registration Charlie Golf India Tango Sierra. Built in nineteen ninety-nine, with two Rolls-Royce Trent engines."),
    ("a2", "Between the seventeenth and the nineteenth of August, mechanics found metal chips in the oil of the right engine. The engine came off, and a loaned Rolls-Royce engine went on."),
    ("a3", "The loaned engine was an older build. And on that older build, the hydraulic pump from the old engine would not fit next to the fuel tube."),
    ("a4", "There was a service bulletin that explained exactly what to do. The lead technician tried to read it. But a network fault blocked his access. So he relied on verbal advice."),
    ("a5", "He fitted a newer fuel tube next to an older hydraulic line. Two parts that were never meant to sit side by side."),
    ("a6", "They did not fit. The two tubes touched. Later, the laboratory found score marks on the fuel tube, consistent with a blunt instrument, such as a screwdriver, used to force them apart."),
    ("a7", "The engine flew sixty-seven and a half hours like that. Touching. Vibrating. Until the fuel tube cracked. An L-shaped crack, about eighty millimetres long."),
    # 2 the leak nobody saw
    ("b1", "Flight two three six left Toronto in the evening of the twenty-third of August, local time. Fifty-two minutes past midnight, Universal time."),
    ("b2", "It carried forty-six point nine tonnes of fuel. That included five and a half tonnes extra, carried on purpose, to save money on the next leg."),
    ("b3", "In the cockpit: a captain of forty-eight, with sixteen thousand eight hundred flying hours. And a first officer of twenty-eight, with four thousand eight hundred."),
    ("b4", "Their names were Robert Piché and Dirk de Jager."),
    ("b5", "At four thirty-eight, over the Atlantic, the cracked tube gave way. Fuel began to pour out of the right engine. At its worst, about thirteen tonnes an hour."),
    ("b6", "Nothing in the cockpit said: leak. There was no clear warning for that."),
    ("b7", "At five minutes past five, the crew noticed odd oil readings on the right engine. They did not know the reason. The leaking fuel was cooling the oil."),
    ("b8", "Before anyone understood what was happening, more than six tonnes of fuel had already gone."),
    # 3 crossfeed
    ("c1", "At five thirty-three, a message: fuel imbalance. The right wing had much less fuel than the left."),
    ("c2", "The crew ran the procedure for an imbalance, from memory. At five thirty-six, they opened the crossfeed, to move fuel from the left side to the right."),
    ("c3", "That is the logical thing to do, when the problem is an imbalance. But the problem was a leak."),
    ("c4", "Now the left tanks were feeding the leak in the right engine. Fuel from both wings was flowing out into the night."),
    ("c5", "At five forty-five, the fuel on board was below what they needed to reach Lisbon. The crew turned for Lajes, an air base on the island of Terceira, in the Azores."),
    ("c6", "The investigators later worked out two other endings. If the crew had done nothing at all, and left the crossfeed closed, they would have reached Lajes with almost four tonnes of fuel."),
    ("c7", "If they had run the fuel leak procedure at five forty-five, they would have landed with more than five tonnes."),
    ("c8", "The report calls not running the fuel leak procedure the key factor that led to the fuel exhaustion."),
    # 4 both engines
    ("d1", "At one minute past six, the captain ordered the cabin to be prepared. For a ditching. In the ocean."),
    ("d2", "At six thirteen, at thirty-nine thousand feet, about a hundred and fifty miles from Lajes, the right engine flamed out."),
    ("d3", "At six twenty-three, a mayday."),
    ("d4", "At six twenty-six, at about thirty-four thousand five hundred feet, the left engine flamed out too. About sixty-five nautical miles from Lajes."),
    ("d5", "The cabin lights went out. About five minutes later, the oxygen masks dropped."),
    ("d6", "An Airbus A330 with three hundred and six people on board was now a glider. A very heavy one."),
    ("d7", "The flight recorders lost their power too. The last nineteen minutes of the flight were never recorded."),
    # 5 the glide
    ("e1", "The captain had never received formal training on gliding approaches. Airline pilots are not trained to glide a wide-body jet to a runway."),
    ("e2", "There would be one approach. No go-around. No second try."),
    ("e3", "Around six thirty-eight, eight nautical miles from the runway, they were at about thirteen thousand feet. Too high."),
    ("e4", "So the captain flew a full three-hundred-and-sixty-degree turn, and then a series of S-turns, to lose height without losing the runway."),
    ("e5", "Runway three three, at Lajes. Ten thousand feet long. In the dark."),
    # 6 Lajes
    ("f1", "At six forty-five, they crossed the threshold at about two hundred knots. Far faster than a normal landing."),
    ("f2", "The aircraft touched down hard, about a thousand feet along the runway, and bounced."),
    ("f3", "With no engines, there was no anti-skid. The wheels locked. The tyres were worn down to the bearings, and one wheel came off."),
    ("f4", "It stopped seven thousand six hundred feet down the runway. Small fires broke out at the left landing gear. By six fifty-four, they were all out."),
    ("f5", "The evacuation took about ninety seconds. One exit jammed, after opening only twenty to twenty-five centimetres."),
    ("f6", "Two passengers were seriously injured in the evacuation. Nobody died."),
    ("f7", "From the second flameout to the runway, the glide had lasted about nineteen minutes."),
    # 7 the report
    ("g1", "Portugal's air accident investigators did not name one single cause. They listed causes and contributing factors."),
    ("g2", "It began in maintenance. An engine in an unexpected configuration. Verbal advice, instead of the service bulletin. And two tubes that touched. The report calls the fracture of the fuel tube the initiating event."),
    ("g3", "It continued in the cockpit. The crew did not correctly evaluate the situation before taking action. And by running the imbalance procedure, fuel from the left tanks was fed to the leak in the right engine."),
    ("g4", "But the same report found that the captain's skill averted a catastrophic accident. And that the first officer gave full and effective support."),
    ("g5", "Afterwards, Airbus added an alert for when the fuel used and the fuel on board no longer add up, and revised its fuel leak procedure. Air Transat added fuel leak scenarios to its simulator training."),
    ("g6", "And Transport Canada fined Air Transat two hundred and fifty thousand dollars. A Canadian record at the time."),
    # closing
    ("h1", "One wrong part. One leak with no warning. One checklist, run from memory."),
    ("h2", "And one very long glide, at night, over the ocean, to a runway on an island."),
    ("h3", "Three hundred and six people walked away."),
]

ATLANTIC = {
    "places": {"Toronto": (170, 330), "Lisbon": (1720, 470), "Lajes": (1300, 510), "Right engine out": (880, 430), "Left engine out": (1090, 468)},
    "land": [
        [(0, 120), (330, 150), (420, 300), (360, 480), (240, 620), (60, 700), (0, 700)],  # North America
        [(1640, 260), (1760, 250), (1860, 330), (1870, 620), (1700, 640), (1650, 520), (1690, 420)],  # Iberia
        [(1290, 500), (1310, 500), (1312, 518), (1288, 518)], [(1220, 520), (1236, 520), (1236, 532), (1220, 532)], [(1370, 540), (1386, 540), (1386, 552), (1370, 552)],
    ],
    "labels": [((700, 760), "Atlantic Ocean"), ((1250, 560), "Azores")],
}

def atlantic(route, glide=None, progress_s=6.0, glide_s=4.0):
    return route_map(TAG, ATLANTIC["places"], route, glide=glide, land=ATLANTIC["land"], labels=ATLANTIC["labels"], progress_s=progress_s, glide_s=glide_s)

# ---------- scenes only this episode needs ----------
def fuel_tube(cracked=False, leak=False):
    """The right engine's fuel tube and the older hydraulic line beside it: forced together, rubbing, then the crack."""
    def draw(d, t):
        grid(d); stamp(d, "RIGHT ENGINE · FUEL AND HYDRAULIC LINES (ILLUSTRATION)")
        shake = 4 * math.sin(t * 40) if (cracked or leak) else 0
        d.rounded_rectangle([Q(260, 360), Q(1660, 430)], radius=int(30 * S), outline=AMBER, width=int(8 * S))
        d.text(Q(260, 320), "fuel tube (newer part)", font=font("SemiBold", 32), fill=AMBER)
        d.rounded_rectangle([Q(260, 470 + shake), Q(1660, 540 + shake)], radius=int(30 * S), outline=LINE, width=int(8 * S))
        d.text(Q(260, 580), "hydraulic line (older part)", font=font("SemiBold", 32), fill=LINE)
        cx = 960
        d.ellipse([Q(cx - 60, 400), Q(cx + 60, 500)], outline=RED, width=int(5 * S))
        d.text(Q(cx, 660), "the two touch here", font=font("Bold", 34, mono=True), fill=RED, anchor="mm")
        if cracked:
            d.line([Q(cx - 40, 420), Q(cx, 420), Q(cx, 380)], fill=RED, width=int(6 * S))
            d.text(Q(cx + 220, 300), "crack: about 80 mm, L-shaped", font=font("Bold", 34, mono=True), fill=RED, anchor="mm")
        if leak:
            for i in range(14):
                y = 440 + ((t * 300 + i * 53) % 420)
                x = cx - 20 + 30 * math.sin(i)
                d.ellipse([Q(x - 6, y - 10), Q(x + 6, y + 10)], fill=AMBER)
    return draw

def crossfeed(open_=False):
    """Two wings: the crossfeed valve opens and the left tanks feed the leaking right engine."""
    def draw(d, t):
        grid(d); stamp(d, "FUEL SYSTEM · SIMPLIFIED")
        d.polygon([Q(960, 200), Q(1000, 260), Q(1000, 880), Q(960, 940), Q(920, 880), Q(920, 260)], outline=LINE, fill=BG)
        for side in (-1, 1):
            d.polygon([Q(960 + side * 40, 480), Q(960 + side * 760, 600), Q(960 + side * 760, 660), Q(960 + side * 40, 620)], outline=LINE, fill=BG)
            ex = 960 + side * 380
            d.rounded_rectangle([Q(ex - 70, 660), Q(ex + 70, 760)], radius=int(20 * S), outline=LINE, width=int(5 * S))
            d.text(Q(ex, 800), "LEFT ENGINE" if side < 0 else "RIGHT ENGINE", font=font("Bold", 28, mono=True), fill=DIM, anchor="mm")
            d.text(Q(960 + side * 560, 530), "LEFT TANKS" if side < 0 else "RIGHT TANKS", font=font("Bold", 28, mono=True), fill=DIM, anchor="mm")
        # the leak under the right engine
        for i in range(10):
            y = 780 + ((t * 260 + i * 31) % 220)
            d.ellipse([Q(1340 - 6 + 10 * math.sin(i), y - 9), Q(1340 + 6 + 10 * math.sin(i), y + 9)], fill=AMBER)
        d.text(Q(1340, 1030), "LEAK", font=font("Bold", 30, mono=True), fill=RED, anchor="mm")
        v = ease((t - 0.8) / 0.8) if open_ else 0
        d.ellipse([Q(940, 560), Q(980, 600)], fill=RED if open_ and t > 0.8 else DIM)
        d.text(Q(960, 520), "CROSSFEED " + ("OPEN" if open_ and t > 0.8 else "CLOSED"), font=font("Bold", 30, mono=True), fill=RED if open_ and t > 0.8 else LINE, anchor="mm")
        if v > 0:  # fuel moving from the left to the leaking right engine
            for i in range(8):
                k = ((t * 0.5 + i / 8) % 1.0)
                x = 400 + (1340 - 400) * k; y = 600 + 60 * math.sin(math.pi * k)
                d.ellipse([Q(x - 8, y - 8), Q(x + 8, y + 8)], fill=AMBER)
    return draw

def runway_stop(d, t):
    """Runway 33 at Lajes, 10,000 ft: touchdown at about 1,030 ft, a bounce, stopped at 7,600 ft."""
    grid(d); stamp(d, "LAJES · RUNWAY 33 · 10,000 FT")
    x0, x1, y = 160, 1760, 560
    d.rectangle([Q(x0, y - 70), Q(x1, y + 70)], fill=(40, 44, 56), outline=LINE, width=int(3 * S))
    for x in range(x0 + 60, x1, 120): d.rectangle([Q(x, y - 4), Q(x + 60, y + 4)], fill=DIM)
    X = lambda ft: x0 + (x1 - x0) * ft / 10000
    for ft in (0, 2500, 5000, 7500, 10000):
        d.text(Q(X(ft), y + 110), f"{ft:,} ft", font=font("Bold", 24, mono=True), fill=DIM, anchor="mm")
    k = ease(t / 4.0)
    pos = 7600 * k
    d.line([Q(X(1030), y - 140), Q(X(1030), y + 80)], fill=AMBER, width=int(3 * S))
    d.text(Q(X(1030), y - 170), "hard touchdown, bounce", font=font("SemiBold", 28), fill=AMBER, anchor="mm")
    if k > 0.99:
        d.line([Q(X(7600), y - 140), Q(X(7600), y + 80)], fill=GREEN, width=int(3 * S))
        d.text(Q(X(7600), y - 170), "stopped: 7,600 ft", font=font("SemiBold", 28), fill=GREEN, anchor="mm")
    plane_side(d, X(pos), y - 20, s=0.35)

FLIGHT = [("00:52", "Takeoff, Toronto"), ("04:38", "Leak starts"), ("05:33", "Fuel imbalance message"), ("05:36", "Crossfeed opened"),
          ("05:45", "Diversion to Lajes"), ("06:13", "Right engine out"), ("06:26", "Left engine out"), ("06:45", "Landing at Lajes")]

SHOTS = [
    (["n1"], 0.6, date_card("24 AUGUST 2001", "39,000 ft · over the Atlantic · night")),
    (["n2"], 0.5, atlantic(["Toronto", "Right engine out"], progress_s=4.0)),
    (["n3"], 1.4, gauges("ENGINE INDICATION", ["L ENG N1", "R ENG N1"], [2.4, 0.6], warn=["L ENG FLAMEOUT", "R ENG FLAMEOUT"])),
    (["n4"], 0.6, atlantic(["Toronto", "Right engine out", "Left engine out"], glide=("Left engine out", "Lajes"), progress_s=0.1, glide_s=3.0)),
    (["n5"], 0.8, big_number("FUEL ON BOARD · 06:26", "0 kg", ["both engines starved"], col=RED)),
    (["n6"], 0.8, fuel_tube(cracked=True)),
    (["n7"], 2.0, title(SERIES, "Air Transat 236", "Airbus A330 · Toronto to Lisbon · 2001")),
    ([], 2.2, chapter(1, "A loaned engine")),
    (["a1"], 0.5, plane_card("C-GITS · AIRBUS A330-243 · 2 × ROLLS-ROYCE TRENT 772B", "built 1999")),
    (["a2"], 0.6, card("17–19 AUGUST 2001", "An engine swap", ["Metal chips found in the right engine's oil", "The engine comes off", "A loaned Rolls-Royce engine goes on"])),
    (["a3"], 0.6, card("THE LOANED ENGINE", "An older build", ["Built before Service Bulletin RB.211-29-C625", "The old hydraulic pump would not fit next to the fuel tube"])),
    (["a4"], 0.6, card("THE HANGAR", "Verbal advice", ["The service bulletin explained what to do", "A network fault blocked access to it", "The lead technician relied on verbal advice"], col=AMBER)),
    (["a5"], 0.5, fuel_tube()),
    (["a6"], 0.8, quote("GPIAA · LABORATORY FINDINGS", "a blunt instrument, such as a screwdriver", "score marks on the fuel tube")),
    (["a7"], 0.8, fuel_tube(cracked=True)),
    ([], 2.2, chapter(2, "A leak nobody saw")),
    (["b1"], 0.5, atlantic(["Toronto", "Right engine out"], progress_s=5.0)),
    (["b2"], 0.6, bars("FUEL AT TAKEOFF · TORONTO", [("On board", 46900, LINE), ("Of which: extra, to save money", 5500, AMBER)])),
    (["b3"], 0.5, card("FLIGHT CREW", "On the flight deck", ["Captain, 48 · 16,800 hours · 796 on the A330", "First officer, 28 · 4,800 hours · 386 on the A330"])),
    (["b4"], 0.5, card("FLIGHT CREW", "Robert Piché · Dirk de Jager", ["Names from The Globe and Mail; the report names no one"])),
    (["b5"], 0.8, fuel_tube(cracked=True, leak=True)),
    (["b6"], 0.6, card("THE COCKPIT", "No warning", ["No alert said: fuel leak", "Only the fuel numbers, slowly wrong"], col=RED)),
    (["b7"], 0.6, card("05:03 UTC", "Odd oil readings", ["Right engine: oil indications out of the ordinary", "The reason: leaking fuel was cooling the oil"])),
    (["b8"], 0.6, big_number("BEFORE THE CREW NOTICED", "> 6 t", ["of fuel already gone"], col=AMBER)),
    ([], 2.2, chapter(3, "Crossfeed")),
    (["c1"], 0.6, card("05:33 UTC", "FUEL IMBALANCE", ["Right wing: much less fuel than the left"], col=AMBER)),
    (["c2"], 1.0, crossfeed(open_=True)),
    (["c3"], 0.6, card("THE CHOICE", "An imbalance, or a leak?", ["Imbalance: open the crossfeed", "Leak: keep the fuel away from it"])),
    (["c4"], 0.8, crossfeed(open_=True)),
    (["c5"], 0.6, atlantic(["Toronto", "Right engine out"], glide=("Right engine out", "Lajes"), progress_s=0.1, glide_s=3.0)),
    (["c6"], 0.6, bars("FUEL AT LAJES · THREE ENDINGS", [("Fuel leak procedure at 05:45", 5136, GREEN), ("Doing nothing at all", 3854, LINE), ("What happened", 0, RED)])),
    (["c7"], 0.6, bars("FUEL AT LAJES · THREE ENDINGS", [("Fuel leak procedure at 05:45", 5136, GREEN), ("Doing nothing at all", 3854, LINE), ("What happened", 0, RED)])),
    (["c8"], 0.8, quote("GPIAA · FINDINGS", "the key factor that led to the fuel exhaustion", "not actioning the FUEL LEAK procedure")),
    ([], 2.2, chapter(4, "Both engines")),
    (["d1"], 0.6, card("06:01 UTC · THE CABIN", "Prepare for ditching", ["The captain orders the cabin prepared", "For a landing on the ocean"], col=AMBER)),
    (["d2"], 1.0, gauges("ENGINE INDICATION · 06:13", ["L ENG N1", "R ENG N1"], [None, 0.6], warn=["", "R ENG FLAMEOUT"])),
    (["d3"], 0.6, big_number("06:23 UTC", "MAYDAY", [], col=RED)),
    (["d4"], 1.0, gauges("ENGINE INDICATION · 06:26", ["L ENG N1", "R ENG N1"], [0.6, -5], warn=["L ENG FLAMEOUT", "R ENG FLAMEOUT"])),
    (["d5"], 0.6, card("THE CABIN", "Dark", ["Cabin lights out", "About five minutes later: oxygen masks drop"], col=RED)),
    (["d6"], 0.6, plane_card("AIR TRANSAT 236 · NO ENGINES", "306 people on board")),
    (["d7"], 0.6, card("FLIGHT RECORDERS", "No power", ["The last 19 minutes were never recorded"])),
    ([], 2.2, chapter(5, "The glide")),
    (["e1"], 0.6, card("THE CAPTAIN", "Never trained for this", ["No formal training on gliding approaches"])),
    (["e2"], 0.6, big_number("ONE APPROACH", "No second try", [], col=AMBER)),
    (["e3"], 0.8, altitude("GLIDE TO LAJES (ILLUSTRATION)", [(0, 39000), (13, 34500), (25, 13000), (29, 6000), (32, 0)], marks=[(0, "right engine out"), (13, "left engine out"), (25, "8 NM out, too high")])),
    (["e4"], 0.8, altitude("GLIDE TO LAJES (ILLUSTRATION)", [(0, 39000), (13, 34500), (25, 13000), (29, 6000), (32, 0)], marks=[(25, "360° turn, then S-turns"), (32, "runway 33")])),
    (["e5"], 0.6, big_number("LAJES · TERCEIRA · AZORES", "Runway 33", ["10,000 ft · at night"], col=LINE)),
    ([], 2.2, chapter(6, "Lajes")),
    (["f1"], 0.6, big_number("OVER THE THRESHOLD · 06:45", "~200 kt", ["far faster than a normal landing"], col=AMBER)),
    (["f2"], 1.0, runway_stop),
    (["f3"], 0.6, card("NO ENGINES · NO ANTI-SKID", "Locked wheels", ["Tyres worn down to the bearings", "One wheel came off"], col=RED)),
    (["f4"], 0.6, runway_stop),
    (["f5"], 0.6, card("THE EVACUATION", "About 90 seconds", ["One exit jammed at 20–25 cm"])),
    (["f6"], 0.6, card("INJURIES", "Nobody died", ["Two passengers seriously injured, in the evacuation"])),
    (["f7"], 0.8, big_number("ON BOARD · 306 PEOPLE", "All 306 survived", ["293 passengers · 13 crew"], col=GREEN)),
    ([], 2.2, chapter(7, "The investigation")),
    (["g1"], 0.6, date_card("GPIAA · PORTUGAL", "Final report 22/ACCID/GPIAA/2001")),
    (["g2"], 0.8, card("GPIAA · MAINTENANCE", "Where it began", ["An engine in an unexpected configuration", "Verbal advice instead of the service bulletin", "Two tubes that touched: the initiating event"])),
    (["g3"], 0.8, card("GPIAA · THE COCKPIT", "Where it continued", ["The situation not correctly evaluated before acting", "The imbalance procedure, run from memory", "Fuel from the left tanks fed to the leak"])),
    (["g4"], 0.8, quote("GPIAA · FINDINGS", "averted a catastrophic accident", "the captain's skill")),
    (["g5"], 0.8, card("WHAT CHANGED", "After 236", ["Airbus: an alert when fuel used and fuel on board disagree", "Airbus: a revised FUEL LEAK procedure", "Air Transat: fuel leak scenarios in the simulator"])),
    (["g6"], 0.6, big_number("TRANSPORT CANADA", "C$250,000", ["fine for Air Transat · a Canadian record at the time"], col=LINE)),
    (["h1"], 0.6, timeline("AIR TRANSAT 236 · UTC", FLIGHT)),
    (["h2"], 0.6, atlantic(["Toronto", "Right engine out", "Left engine out"], glide=("Left engine out", "Lajes"), progress_s=2.0, glide_s=3.0)),
    (["h3"], 0.8, plane_card("C-GITS", "306 people home")),
    ([], 1.5, title(SERIES, "Air Transat 236", "Airbus A330 · Toronto to Lisbon · 2001")),
    ([], 5.0, sources(["GPIAA (Portugal) final report 22/ACCID/GPIAA/2001: All Engines-out Landing Due to Fuel Exhaustion, Air Transat A330-243 C-GITS, Lajes, Azores, 24 August 2001",
                       "Crew names: The Globe and Mail · Fine: CBC and The Globe and Mail",
                       "Times are UTC, as in the report. Drawings are illustrations, not to scale."])),
]

_AT = {k: i for i, (keys, _, _) in enumerate(SHOTS) for k in keys}

def cues(st, total):
    I = lambda k: st[_AT[k]]
    return [(sfx("cabin"), I("n1"), 0.3), (sfx("spool"), I("n3") + 0.6, 0.6), (sfx("spool"), I("n3") + 2.4, 0.6), (sfx("wind"), I("n4"), 0.35),
            (sfx("hit"), I("n7"), 0.7), (sfx("cabin"), I("b1"), 0.3), (sfx("chime"), I("c1") + 0.3, 0.5), (sfx("chime"), I("d1") + 0.3, 0.5),
            (sfx("spool"), I("d2") + 0.6, 0.6), (sfx("chime"), I("d3"), 0.6), (sfx("spool"), I("d4") + 0.6, 0.6), (sfx("wind"), I("d5"), 0.4),
            (sfx("wind"), I("e3"), 0.35), (sfx("hit"), I("f2") + 0.8, 0.8), (sfx("hit"), I("f7"), 0.5), (sfx("hit"), st[-1], 0.6)]

if __name__ == "__main__":
    render(DIR, LINES, SHOTS, cues, f"{DIR}/blackbox_04_air_transat_236.mp4", short=("Both engines stopped over the Atlantic", 0, 5))
