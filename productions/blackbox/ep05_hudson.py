"""The Black Box Files 5: US Airways Flight 1549 (Airbus A320-214 N106US, 15 January 2009).
Facts: NTSB Aircraft Accident Report NTSB/AAR-10/03, "Loss of Thrust in Both Engines After Encountering a Flock of
Birds and Subsequent Ditching on the Hudson River" (adopted May 4, 2010):
https://www.ntsb.gov/investigations/AccidentReports/Reports/AAR1003.pdf. Cockpit quotes are verbatim from the CVR
transcript in the report's appendix B. Section references per fact are in research/us_airways_1549.md.
Crew names: Smithsonian National Air and Space Museum and the Congressional Record (2009); the report names no one.
Times are local (EST), as in the report. The popular "208 seconds" is not in the report; its own timestamps give
about 212 seconds from the strike to the water, so the script says "about three and a half minutes"."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bbkit import *

DIR = "/tmp/claude-0/blackbox/ep05"
TAG = "US AIRWAYS 1549 · 15 JANUARY 2009"
SERIES = "THE BLACK BOX FILES"

LINES = [
    ("n1", "Thursday the fifteenth of January, two thousand and nine. New York. Twenty-five past three in the afternoon. Minus six degrees."),
    ("n2", "US Airways Flight fifteen forty-nine. An Airbus A320, from LaGuardia to Charlotte, with one hundred and fifty passengers and five crew."),
    ("n3", "About two minutes after takeoff, at about two thousand eight hundred feet, the captain says one word."),
    ("n4", "Birds."),
    ("n5", "Both engines lose almost all their thrust. Below them: the most crowded city in America. And a river."),
    ("n6", "Three and a half minutes later, they would be in that river. Every one of them alive."),
    ("n7", "This is the story of US Airways Flight fifteen forty-nine."),
    # 1 a routine departure
    ("a1", "The aircraft was an Airbus A320, registration November one zero six Uniform Sierra. Delivered new in nineteen ninety-nine, with two CFM56 engines."),
    ("a2", "In the cockpit: a captain of fifty-seven, a former Air Force fighter pilot, with almost twenty thousand flying hours. And a first officer of forty-nine, with more than fifteen thousand."),
    ("a3", "But the first officer had only thirty-seven hours on the A320. And this was the first trip the two of them had ever flown together."),
    ("a4", "Their names were Chesley Sullenberger, and Jeffrey Skiles. In the cabin: three flight attendants. Sheila Dail, Donna Dent, and Doreen Welsh."),
    ("a5", "At three twenty-four, they were cleared for takeoff from runway four. The first officer was flying."),
    ("a6", "Less than two minutes later, the captain looked out of the window."),
    # 2 birds
    ("b1", "Then, at three twenty-seven and ten seconds."),
    ("b2", "Four and a half miles from LaGuardia, at two thousand eight hundred and eighteen feet above the ground, the aircraft flew into a flock of Canada geese."),
    ("b3", "Thumps. Shuddering. And then the engines rolling back."),
    ("b4", "Each engine had swallowed at least two geese, of about eight pounds each. The engines had been certified with a bird of four pounds."),
    ("b5", "About ten seconds after the strike, the captain started the auxiliary power unit. It kept the aircraft's flight protections working all the way down."),
    ("b6", "Then he took control."),
    # 3 nowhere to land
    ("c1", "The aircraft climbed on its momentum to about three thousand and sixty feet. Then it began to come down."),
    ("c2", "The captain called the departure controller."),
    ("c3", "But the controller never heard the word mayday. Another transmission blocked it. And in the stress, the captain had said fifteen thirty-nine instead of fifteen forty-nine."),
    ("c4", "The controller offered him a runway back at LaGuardia. The captain gave his answer."),
    ("c5", "He asked about Teterboro, a small airport across the river, in New Jersey."),
    ("c6", "Less than forty seconds later, the captain made the decision."),
    # 4 brace for impact
    ("d1", "In the cabin, the passengers had heard the bangs and felt the silence. Then the captain spoke to them. Five words."),
    ("d2", "The three flight attendants took charge of the cabin, and got the passengers ready for the impact."),
    ("d3", "In the cockpit, the two pilots worked the problem together. There was no checklist written for losing both engines this low. The board would later ask for one."),
    ("d4", "About twenty-five seconds before the water, the captain asked one more question."),
    ("d5", "Airspeed at touchdown: about a hundred and twenty-five knots. Sinking at twelve and a half feet per second."),
    # 5 the Hudson
    ("e1", "At three thirty and forty-three seconds, Flight fifteen forty-nine touched down on the Hudson River, off Weehawken, New Jersey."),
    ("e2", "From the strike to the water: about three and a half minutes."),
    ("e3", "The water was five degrees Celsius. Forty-one Fahrenheit. And the aircraft floated."),
    ("e4", "Fifteen seconds after touchdown, the first exit was open. At the front, the slide rafts came out."),
    ("e5", "A floor beam had pierced the cabin floor at the back, and gashed a flight attendant's leg."),
    ("e6", "Four minutes after the ditching, the first ferry was alongside. Seven New York Waterway ferries came. And boats from the fire department and the Coast Guard."),
    ("e7", "Only two of the hundred and fifty-five people on board had put on a life vest before the impact."),
    ("e8", "Five people were seriously injured. Nobody died."),
    # 6 the report
    ("f1", "The National Transportation Safety Board published its report in May twenty ten. It names the probable cause plainly."),
    ("f2", "Could they have made it back to LaGuardia? In the simulator, pilots who turned back at once, the instant the birds hit, sometimes made a runway. Eight times out of fifteen."),
    ("f3", "But with a realistic delay of thirty-five seconds, to understand what had happened and decide, the one attempt failed."),
    ("f4", "The board found that the decision to ditch on the Hudson provided the highest probability that the accident would be survivable."),
    ("f5", "It also named what helped: the crew's decisions and teamwork, the flight attendants, the slide rafts the aircraft happened to carry, and how close the rescuers were."),
    ("f6", "The board made thirty-four new safety recommendations. Among them: a checklist and training for losing both engines at low altitude. Tougher bird tests for engines. And ditching training for pilots."),
    # closing
    ("h1", "Two pilots on their first trip together. Three flight attendants. Seven ferries. A cold river in the middle of a city."),
    ("h2", "And a decision made in seconds, that turned out to be the right one."),
    ("h3", "All one hundred and fifty-five people went home."),
]

NEW_YORK = {
    "places": {"LaGuardia": (1360, 560), "Bird strike": (1180, 330), "Teterboro": (720, 250), "Hudson (ditching)": (880, 650)},
    "water": [[(820, 0), (930, 0), (940, 300), (920, 600), (900, 900), (860, 1080), (760, 1080), (800, 700), (830, 300)],
              [(1250, 600), (1500, 590), (1520, 640), (1260, 650)]],
    "land": [],
    "labels": [((945, 120), "Hudson River"), ((560, 160), "New Jersey"), ((1040, 820), "Manhattan"), ((1400, 440), "Queens")],
}

def new_york(route, glide=None, progress_s=6.0, glide_s=4.0):
    return route_map(TAG, NEW_YORK["places"], route, glide=glide, water=NEW_YORK["water"], labels=NEW_YORK["labels"], progress_s=progress_s, glide_s=glide_s)

# ---------- scenes only this episode needs ----------
def geese(d, t):
    """A flock of geese crossing the climb (illustration)."""
    grid(d); stamp(d, "15:27:10 · 2,818 FT ABOVE THE GROUND")
    plane_side(d, 560, 600, s=0.9, nose_down=-0.08)
    for i in range(14):
        bx = 1700 - ((t * 260 + i * 97) % 1300); by = 420 + 120 * math.sin(i * 1.7) + 12 * math.sin(t * 6 + i)
        d.line([Q(bx - 26, by - 10), Q(bx, by), Q(bx + 26, by - 10)], fill=PAPER, width=int(4 * S))

def river(d, t):
    """Touchdown on the Hudson: the aircraft on the water, rafts at the front doors, ferries coming."""
    grid(d); stamp(d, "15:30:43 · HUDSON RIVER · OFF WEEHAWKEN")
    d.rectangle([Q(0, 640), Q(W, H)], fill=WATER)
    for k in range(8): d.line([Q(100 + k * 230, 700 + (k % 3) * 60), Q(200 + k * 230, 700 + (k % 3) * 60)], fill=LAND, width=int(3 * S))
    plane_side(d, 900, 600, s=1.1)
    for x in (560, 720):  # slide rafts at the front
        d.rounded_rectangle([Q(x - 60, 650), Q(x + 60, 690)], radius=int(16 * S), fill=AMBER)
    k = ease(t / 4.0)
    for i in range(3):
        fx = 1900 - 380 * k - i * 160; fy = 760 + i * 80
        d.polygon([Q(fx - 90, fy), Q(fx + 90, fy), Q(fx + 70, fy + 36), Q(fx - 70, fy + 36)], fill=LINE)
        d.rectangle([Q(fx - 50, fy - 34), Q(fx + 40, fy)], fill=DIM)

BIRD_LB = [("Bird used to certify the engine", 4, LINE), ("One Canada goose (about)", 8, RED)]

SHOTS = [
    (["n1"], 0.6, date_card("15 JANUARY 2009", "New York · 15:25 · −6 °C")),
    (["n2"], 0.5, new_york(["LaGuardia", "Bird strike"], progress_s=4.0)),
    (["n3"], 0.4, geese),
    (["n4"], 1.2, quote("COCKPIT VOICE RECORDER · 15:27:10", "birds.", "the captain")),
    (["n5"], 1.0, gauges("ENGINE INDICATION", ["ENG 1 N1", "ENG 2 N1"], [0.4, 0.6], warn=["ROLLING BACK", "ROLLING BACK"])),
    (["n6"], 0.8, new_york(["LaGuardia", "Bird strike"], glide=("Bird strike", "Hudson (ditching)"), progress_s=0.1, glide_s=4.0)),
    (["n7"], 2.0, title(SERIES, "US Airways 1549", "Airbus A320 · LaGuardia to Charlotte · 2009")),
    ([], 2.2, chapter(1, "A routine departure")),
    (["a1"], 0.5, plane_card("N106US · AIRBUS A320-214 · 2 × CFM56-5B4/P", "delivered new in 1999")),
    (["a2"], 0.6, card("FLIGHT CREW", "On the flight deck", ["Captain, 57 · ex-US Air Force F-4 pilot · 19,663 hours", "First officer, 49 · 15,643 hours"])),
    (["a3"], 0.6, card("FLIGHT CREW", "First trip together", ["First officer: 37 hours on the A320", "The first trip the two had flown together"], col=AMBER)),
    (["a4"], 0.6, card("THE CREW", "Five people", ["Captain Chesley Sullenberger · First officer Jeffrey Skiles", "Flight attendants Sheila Dail, Donna Dent, Doreen Welsh", "Names: Smithsonian, Congressional Record; the report names no one"])),
    (["a5"], 0.5, card("15:24:54", "Cleared for takeoff", ["LaGuardia, runway 4", "The first officer is flying"])),
    (["a6"], 0.8, quote("COCKPIT VOICE RECORDER · 15:26:37", "uh what a view of the Hudson today.", "the captain")),
    ([], 2.2, chapter(2, "Birds")),
    (["b1"], 0.4, big_number("15:27:10", "birds.", ["the captain"], col=RED)),
    (["b2"], 0.8, geese),
    (["b3"], 0.8, gauges("ENGINE INDICATION", ["ENG 1 N1", "ENG 2 N1"], [0.4, 0.6], warn=["ROLLING BACK", "ROLLING BACK"])),
    (["b4"], 0.8, bars("THE BIRD TEST AND THE REAL BIRDS", BIRD_LB, unit="lb")),
    (["b5"], 0.6, quote("COCKPIT VOICE RECORDER · 15:27:21", "I'm starting the APU.", "the captain")),
    (["b6"], 0.8, quote("COCKPIT VOICE RECORDER · 15:27:23", "my aircraft.  your aircraft.", "captain and first officer")),
    ([], 2.2, chapter(3, "Nowhere to land")),
    (["c1"], 0.6, altitude("ALTITUDE (ILLUSTRATION)", [(0, 2818), (0.32, 3060), (1.0, 2200), (2.0, 1200), (3.0, 400), (3.53, 0)], marks=[(0.32, "about 3,060 ft"), (3.53, "the Hudson")])),
    (["c2"], 1.2, quote("15:27:33 · TO NEW YORK DEPARTURE", "mayday mayday mayday... we've lost thrust in both engines, we're turning back towards LaGuardia.", "the captain")),
    (["c3"], 0.6, card("AIR TRAFFIC CONTROL", "Not heard", ["The word mayday: blocked by another transmission", "Callsign said: fifteen thirty-nine, not forty-nine"])),
    (["c4"], 1.0, quote("15:28:11", "we're unable. we may end up in the Hudson.", "the captain")),
    (["c5"], 1.0, split(3.2, new_york(["LaGuardia", "Bird strike"], glide=("Bird strike", "Teterboro"), progress_s=0.1, glide_s=2.5),
                        quote("15:28:50", "I'm not sure we can make any runway... anything in New Jersey maybe Teterboro?", "the captain"))),
    (["c6"], 1.0, quote("15:29:28", "we're gonna be in the Hudson.", "the captain")),
    ([], 2.2, chapter(4, "Brace for impact")),
    (["d1"], 1.0, quote("15:29:11 · PASSENGER ADDRESS", "this is the Captain brace for impact.", "to the cabin")),
    (["d2"], 0.6, card("THE CABIN", "Three flight attendants", ["Getting 150 passengers ready for the impact"])),
    (["d3"], 0.6, card("THE COCKPIT", "No checklist for this", ["Nothing written for losing both engines this low", "The NTSB later recommended one"])),
    (["d4"], 1.0, quote("ABOUT 15:30:20", "got any ideas?  actually not.", "captain and first officer")),
    (["d5"], 0.6, big_number("TOUCHDOWN", "125 kt", ["sinking at 12.5 ft per second"], col=LINE)),
    ([], 2.2, chapter(5, "The Hudson")),
    (["e1"], 1.0, river),
    (["e2"], 0.8, big_number("FROM THE STRIKE TO THE WATER", "≈ 3½ min", ["15:27:11 → 15:30:43"], col=AMBER)),
    (["e3"], 0.6, big_number("THE WATER", "5 °C", ["41 °F · the air: −6 °C"], col=LINE)),
    (["e4"], 0.6, river),
    (["e5"], 0.6, card("THE BACK OF THE CABIN", "Damage", ["A floor beam pierced the cabin floor", "A flight attendant's leg was gashed"], col=RED)),
    (["e6"], 0.8, card("15:34:40 · THE RESCUE", "Boats", ["7 NY Waterway ferries", "1 fire department boat · 2 Coast Guard boats", "The first ferry: four minutes after the ditching"])),
    (["e7"], 0.6, big_number("LIFE VESTS PUT ON BEFORE IMPACT", "2 of 155", [], col=AMBER)),
    (["e8"], 0.8, big_number("ON BOARD · 155 PEOPLE", "All 155 survived", ["150 passengers · 5 crew · 5 seriously injured"], col=GREEN)),
    ([], 2.2, chapter(6, "The investigation")),
    (["f1"], 0.8, quote("NTSB · PROBABLE CAUSE", "the ingestion of large birds into each engine", "NTSB/AAR-10/03 · May 2010")),
    (["f2"], 0.8, bars("SIMULATOR · BACK TO LAGUARDIA", [("Immediate turn: runs that made a runway", 8, LINE), ("Immediate turn: all runs", 15, DIM)], unit="runs")),
    (["f3"], 0.6, card("SIMULATOR · A REALISTIC DELAY", "35 seconds", ["Time to understand and decide", "The one attempt with that delay: failed"], col=RED)),
    (["f4"], 0.8, quote("NTSB · FINDINGS", "the highest probability that the accident would be survivable", "the decision to ditch on the Hudson")),
    (["f5"], 0.8, card("NTSB · WHAT HELPED", "Survival", ["The crew's decisions and teamwork", "The flight attendants", "Slide rafts the aircraft happened to carry", "Rescuers close by"])),
    (["f6"], 0.8, card("NTSB · 34 RECOMMENDATIONS", "What should change", ["Checklist and training: both engines lost at low altitude", "Tougher bird-ingestion tests for engines", "Ditching training for pilots"])),
    (["h1"], 0.6, timeline("US AIRWAYS 1549 · LOCAL TIME", [("15:24", "Takeoff"), ("15:27:10", "Birds"), ("15:27:33", "Mayday"), ("15:28:11", "We're unable"), ("15:29:11", "Brace for impact"), ("15:30:43", "The Hudson"), ("15:34:40", "First ferry")])),
    (["h2"], 0.6, new_york(["LaGuardia", "Bird strike"], glide=("Bird strike", "Hudson (ditching)"), progress_s=2.0, glide_s=3.0)),
    (["h3"], 0.8, plane_card("N106US", "155 people home")),
    ([], 1.5, title(SERIES, "US Airways 1549", "Airbus A320 · LaGuardia to Charlotte · 2009")),
    ([], 5.0, sources(["NTSB Aircraft Accident Report NTSB/AAR-10/03: Loss of Thrust in Both Engines After Encountering a Flock of Birds and Subsequent Ditching on the Hudson River (May 4, 2010)",
                       "Cockpit quotes: CVR transcript, NTSB/AAR-10/03 appendix B · Crew names: Smithsonian NASM, Congressional Record (2009)",
                       "Times are local (EST). Drawings are illustrations, not to scale."])),
]

_AT = {k: i for i, (keys, _, _) in enumerate(SHOTS) for k in keys}

def cues(st, total):
    I = lambda k: st[_AT[k]]
    return [(sfx("cabin"), I("n1"), 0.3), (sfx("hit"), I("n4"), 0.7), (sfx("spool"), I("n5") + 0.4, 0.6), (sfx("wind"), I("n6"), 0.35),
            (sfx("hit"), I("n7"), 0.7), (sfx("cabin"), I("a5"), 0.3), (sfx("hit"), I("b1"), 0.8), (sfx("spool"), I("b3") + 0.4, 0.6),
            (sfx("chime"), I("d1"), 0.5), (sfx("wind"), I("d4"), 0.4), (sfx("hit"), I("e1") + 0.3, 0.8), (sfx("hit"), I("e8"), 0.5), (sfx("hit"), st[-1], 0.6)]

if __name__ == "__main__":
    render(DIR, LINES, SHOTS, cues, f"{DIR}/blackbox_05_us_airways_1549.mp4", short=("Both engines lost at 2,818 ft. Over New York.", 0, 6))
