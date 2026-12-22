"""The Black Box Files 16: FedEx Flight 1432 (Boeing 767-300F N297FE) and Southwest Airlines Flight 708 (Boeing 737-700
N7827A), 4 February 2023, Austin-Bergstrom, runway 18L, freezing fog: the 767 cleared to land, the 737 cleared to take
off from the same runway, stopped on it for a 19-second engine run-up nobody in the tower could see. Facts: NTSB Aviation
Investigation Report AIR-24-02 (6 June 2024); references per fact in research/fedex_1432_southwest_708.md. Times are
central standard time as in the report. The report names no one, so the script names no one. Nobody was hurt.
Hook first (Jarne, 21 Dec): the film opens on the hook line over the pilots' view into the fog, no title card first."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bbkit import *
from scenes_aus import (fog_view, approach_map, tower_view, rvr, ready_chart, runup, side_scale, climbout, versus_length, cvr_two,
                        tcas, route_map_aus, fog_card, cat3_side, radio, SWA_C, FDX_C)

DIR = "/tmp/claude-0/blackbox/ep16"
SERIES = "THE BLACK BOX FILES"
HOOK = "Cleared to land. A 737 with 128 people on the runway."

LINES = [
    ("n1", "Cleared to land. And on the runway: a 737, with a hundred and twenty-eight people."),
    ("n2", "Austin, Texas, before dawn, in freezing fog. A FedEx Boeing 767 is coming down to runway one eight left, flown by the autopilot, cleared to land."),
    ("n3", "On that same runway, a Southwest jet has stopped. Nobody can see it. Not the controller in the tower. Not the FedEx pilots."),
    ("n4", "This is the story of FedEx flight fourteen thirty-two, and Southwest flight seven oh eight."),
    # 1 Freezing fog
    ("a1", "Fourth of February, twenty twenty-three. FedEx fourteen thirty-two is a cargo flight from Memphis, with three pilots on board: two flying, and one riding along in the jumpseat. It is the first arrival of the day at Austin."),
    ("a2", "Southwest seven oh eight is about to leave Austin for Cancún, Mexico. Five crew, and a hundred and twenty-three passengers."),
    ("a3", "At eighteen minutes past six, the airport's weather report reads: wind calm, visibility a quarter of a mile, freezing fog. Minus one degree. Sunrise is more than an hour away."),
    ("a4", "In fog like this, everyone works with runway visual range: how far down the runway you can see, measured by sensors along it. For FedEx: six hundred feet at the midpoint."),
    ("a5", "The control tower stands three thousand seven hundred feet from the end of runway one eight left. This morning, the controller cannot see that end of the runway at all."),
    ("a6", "And Austin's tower has no ground radar: no screen that shows where aircraft are on the taxiways and runways. In fog, the controller knows only what the pilots tell him."),
        # 2 We're ready
    ("b1", "Six thirty-four. The FedEx crew call in: established on a category three approach to one eight left. An approach for the worst visibility, flown by the autopilot all the way to the landing. The controller clears them to land."),
    ("b2", "Six thirty-eight and forty-seven seconds. Southwest calls: we're short of one eight left. We're ready."),
    ("b3", "The controller takes it to mean: waiting at the edge of the runway, ready to go. In fact, the 737 is still on taxiway B, about five hundred and fifty feet from the hold-short line. FedEx is four point four miles out."),
    ("b4", "Why did he assume it? Southwest, he told investigators, was the most ready carrier at Austin. When they call ready, they're actually holding short and they're ready. You give them the traffic and they go."),
    ("b5", "But that morning's data tell a different story. Of the nine departures before, only two had been at the hold-short line when they called. The others were two hundred to a thousand feet away."),
    ("b6", "Eleven seconds later, the controller clears Southwest for takeoff, and adds: traffic, a FedEx 767 on a three-mile final. It is actually three point nine miles out. The FedEx pilots hear it."),
    ("b7", "The rule is simple. When a departing aircraft starts its takeoff roll, the arriving one must still be at least two miles from the runway. Otherwise, one of them has to wait."),
    ("b8", "Six thirty-nine and twenty-nine. The FedEx pilots are worried about the Southwest jet. They ask: confirm, we're cleared to land? Cleared to land, the controller says. A 737 will be departing prior to your arrival."),
    ("b9", "At that moment, the 737 is just reaching the runway. FedEx is two point six miles out. Less than a minute away."),
    # 3 Nineteen seconds
    ("c1", "Six thirty-nine and fifty-five. Southwest lines up on the centre line. And stops."),
    ("c2", "In freezing fog, Southwest's manual calls for an engine run-up before takeoff: hold the brakes, bring the engines up to at least seventy percent, and make sure they run smoothly. A thirty-second run-up is highly recommended."),
    ("c3", "Nobody tells the controller. And in the fog, he cannot see it."),
    ("c4", "For nineteen seconds, the 737 stands still, while its engines come up from thirty-seven to fifty-six percent. And FedEx keeps coming: eight thousand feet away when Southwest stopped. Three thousand four hundred feet away when it began to roll."),
    ("c5", "When it stopped, the gap was already one and a half miles. Less than the two the rule demands."),
    ("c6", "Six forty and ten seconds. The controller asks: Southwest, confirm on the roll? The captain answers: rollin' now. The 737 is still at the runway's end."),
    ("c7", "The FedEx jet is three hundred feet up, less than a mile out. When the pilots hear the word now, they get worried. The captain later said: visibility, zero."),
    ("c8", "In the tower, the controller listens for engines starting a takeoff. In low visibility, he said, that is what he does. He hears nothing."),
    # 4 One white light
    ("d1", "The FedEx first officer is the pilot monitoring. His job is to watch the instruments. But he is worried about the Southwest jet. So he looks outside."),
    ("d2", "About a hundred and fifty feet above the ground, he sees it. Ahead, on the runway: a left white position light. Then a silhouette."),
    ("d3", "The captain, beside him, sees nothing but fog. But when the first officer calls go around, he goes."),
    ("d4", "Six forty and twenty-eight seconds. FedEx crosses the end of the runway. The 737 is nine hundred feet ahead, accelerating."),
    ("d5", "One second later, the throttles go forward. The 767 is seventy feet up. Its lowest point is just thirteen feet higher than the top of the 737's tail."),
    ("d6", "And a big jet does not climb at once. For two and a half more seconds, the 767 keeps sinking. Toward a runway with a 737 on it."),
    ("d7", "Its lowest point: thirty-one feet above the runway. Now lower than the top of the Southwest tail, four hundred and eighty feet ahead."),
    ("d8", "The first officer keys the radio: Southwest abort. Three seconds later: FedEx is on the go."),
    # 5 A hundred and fifty feet
    ("e1", "In the 737, the pilots hear the calls between eighty knots and their decision speed. The captain does not hear abort, and the tower says nothing. The takeoff goes on."),
    ("e2", "Six forty and thirty-seven seconds. The jets are at their closest: the 767 climbing through a hundred and ninety feet, just behind and above the 737, which is racing down the runway at a hundred knots."),
    ("e3", "Between the 737's tail and the 767's fuselage: a hundred and fifty to a hundred and seventy feet. Less than the length of the FedEx jet itself."),
    ("e4", "The tower, hearing abort, tells Southwest: turn right when able. Southwest: negative. They are still rolling down the runway."),
    ("e5", "Six forty and fifty seconds. Southwest lifts off, five thousand feet down the runway. FedEx is five hundred feet above it."),
    ("e6", "Both crews now see a traffic alert. The Southwest first officer flattens his climb, from fourteen hundred to five hundred feet a minute."),
    ("e7", "FedEx passes the far end of the runway at fourteen hundred and twenty feet, and turns left. Southwest turns right, and flies on to Cancún."),
        ("e9", "About twenty-five minutes later, FedEx flies another category three approach, and lands on runway one eight left."),
    # 6 Recorded over
    ("f1", "Both cockpit voice recorders kept only the last two hours. Southwest flew two and a half hours to Cancún. FedEx kept its engines running in Austin, then flew back to Memphis. Both recordings were gone."),
    ("f2", "So how the first officer called the go-around, nobody will ever hear. The board asked, again, for twenty-five-hour recorders."),
    # 7 What changed
    ("g1", "In June twenty twenty-four, the National Transportation Safety Board published its report."),
    ("g2", "The probable cause: the controller's incorrect assumption that Southwest would be gone before FedEx arrived. Contributing: his expectation, not knowing where the 737 was, and no training at the tower in low-visibility operations."),
    ("g3", "Also contributing: the Southwest crew, who did not tell the controller they needed time on the runway. And the FAA, for not requiring ground surveillance at Austin, or alerts in the cockpit."),
    ("g4", "The controller said he definitely could have held Southwest: there was no pressure to expedite. And ground radar was the one thing that could have helped. You can see where the plane is, as opposed to making an educated guess."),
    ("g5", "The board found that the quick reaction of the FedEx first officer, and the quick response of the captain, avoided a potential runway collision."),
    ("g6", "Four days later, the tower's manager wrote to his staff: remember that everything slows down during low visibility operations."),
    ("g7", "Austin was picked as one of the first four airports for a new FAA display that shows controllers the aircraft on the ground. The board asked for such a system at every airport without one, and for warnings in the cockpit."),
    ("i1", "A morning of fog. A call of ready, five hundred and fifty feet early. Nineteen seconds standing still. And one white light, seen by the one pilot who looked outside."),
    ("i2", "A hundred and fifty feet apart, a hundred and thirty-one people on two jets. Nobody was hurt."),
]

SHOTS = [
    (["n1"], 0.3, fog_view("4 FEB 2023 · AUSTIN · RUNWAY 18L (ILLUSTRATION)", 139, 142.5, 5.0, hook=True)),
    (["n2"], 0.3, cat3_side("FEDEX 1432 · BOEING 767-300 · FREEZING FOG", dur=10.0)),
    (["n3"], 0.4, approach_map("06:39:55 · AS THE NTSB RECONSTRUCTED IT", 113, 118, 6.0)),
    (["n4"], 2.0, title(SERIES, "FedEx 1432 · Southwest 708", "Boeing 767 and 737 · Austin · 2023")),
    ([], 2.2, chapter(1, "Freezing fog")),
    (["a1"], 0.4, route_map_aus("4 FEBRUARY 2023", run_s=9.0)),
    (["a2"], 0.4, card("SOUTHWEST 708 · BOEING 737-700", "Austin to Cancún", ["2 pilots · 3 cabin crew · 123 passengers", "De-iced before taxiing", "The first officer flies the takeoff"], col=SWA_C)),
    (["a3"], 0.5, fog_card("AUS WEATHER · 06:18 CST")),
    (["a4"], 0.6, rvr("RUNWAY VISUAL RANGE")),
    (["a5"], 0.5, tower_view("AUS TOWER CAB · BEFORE DAWN (ILLUSTRATION)", dur=10.0)),
    (["a6"], 0.5, card("THE TOWER THAT MORNING", "No ground radar", ["No surface detection (like ASDE-X) at Austin", "In fog: only what pilots report", "One controller on both runways, one supervisor", "10 departures since 05:48"], col=PAPER)),
    ([], 2.2, chapter(2, "We're ready")),
    (["b1"], 0.4, card("06:34:02 · FEDEX 1432 CALLS THE TOWER", "Cleared to land", ["Established on the category III approach, runway 18L", "Autopilot and autoland, down to the runway", "RVR given: 1,400 / 600 / 1,800 ft", "The first arrival at Austin that day"], col=FDX_C)),
    (["b2"], 0.4, radio("TOWER FREQUENCY · 06:38:47", [(2.0, "SOUTHWEST 708", "06:38:47", "We're short of one eight left… we're ready.", SWA_C)])),
    (["b3"], 0.5, approach_map("06:38:47 · ADS-B POSITIONS · NTSB FIGURE 1", 47, 56, 10.0)),
    (["b4"], 0.8, quote("THE CONTROLLER, TO INVESTIGATORS", "When they call ready… they're actually holding short and they're ready.", "NTSB AIR-24-02, p. 17 · \"the most ready carrier\"")),
    (["b5"], 0.6, ready_chart("THE MORNING'S DEPARTURES · NTSB TABLE 2")),
    (["b6"], 0.5, approach_map("06:38:58 · TAKEOFF CLEARANCE", 56, 75, 12.0)),
    (["b7"], 0.6, big_number("FAA ORDER 7110.65 · 5-8-4", "2 miles", ["the arrival's minimum distance when the departure starts to roll"], col=RED)),
    (["b8"], 0.4, radio("TOWER FREQUENCY · 06:39:29", [(2.5, "FEDEX 1432", "06:39:29 · paraphrase", "Confirm we are cleared to land, one eight left?", FDX_C),
                                                        (6.5, "TOWER", "before 06:39:40", "Cleared to land… a 737 \"departing prior to your arrival.\"", LINE)])),
    (["b9"], 0.5, approach_map("06:39:29 TO 06:39:44", 86, 104, 9.0)),
    ([], 2.2, chapter(3, "Nineteen seconds")),
    (["c1"], 0.4, approach_map("06:39:55 · LINED UP", 104, 116, 5.0)),
    (["c2"], 0.5, card("SOUTHWEST 737 MANUAL · ENGINE RUN-UP", "At 3°C or colder, with anti-ice", ["Static run-up to at least 70% N1 before the roll", "\"A 30-second run-up is highly recommended whenever possible\"", "Too congested? Then take off normally"], col=SWA_C)),
    (["c3"], 0.3, tower_view("AUS TOWER CAB · 06:40 (ILLUSTRATION)", dur=5.0)),
    (["c4"], 0.6, runup("06:39:55 · 19 SECONDS ON THE RUNWAY", run_s=15.0)),
    (["c5"], 0.6, approach_map("06:39:55 TO 06:40:10", 115, 130, 7.0)),
    (["c6"], 0.6, radio("TOWER FREQUENCY · 06:40:10", [(1.5, "TOWER", "06:40:10 · paraphrase", "Southwest, confirm \"on the roll\"?", LINE), (4.5, "SOUTHWEST 708", "06:40:13 · still at the threshold", "Rollin' now.", SWA_C)])),
    (["c7"], 0.5, fog_view("FEDEX 1432 · 06:40:10 · 0.8 MILES OUT (ILLUSTRATION)", 129, 136, 10.0)),
    (["c8"], 0.5, tower_view("AUS TOWER CAB · 06:40:15 (ILLUSTRATION)", dur=6.0)),
    ([], 2.2, chapter(4, "One white light")),
    (["d1"], 0.3, fog_view("FEDEX 1432 · THE FIRST OFFICER LOOKS OUT (ILLUSTRATION)", 138, 144, 8.0)),
    (["d2"], 0.8, fog_view("ABOUT 150 FT · \"LEFT WHITE POSITION LIGHT\" (ILLUSTRATION)", 144, 147.5, 9.0, sil=True)),
    (["d3"], 0.4, fog_view("\"GO AROUND\" (ILLUSTRATION)", 147.5, 148.6, 5.0, sil=True)),
    (["d4", "d5", "d6", "d7"], 0.8, side_scale("06:40:28 · TRUE SCALE · SLOW MOTION", 147.6, 152.3, [(0, 147.7), (1.5, 148.0), (10.8, 149.0), (24.3, 149.8), (35.8, 151.5), (46, 152.3)])),
    (["d8"], 0.8, radio("TOWER FREQUENCY · 06:40:31", [(1.5, "FEDEX 1432", "06:40:31 · 31 ft", "Southwest abort.", FDX_C), (4.0, "FEDEX 1432", "06:40:34", "FedEx is on the go.", FDX_C)])),
    ([], 2.2, chapter(5, "A hundred and fifty feet")),
    (["e1"], 0.5, card("IN THE 737 · ABOUT 80 KNOTS TO V1", "The takeoff goes on", ["Both pilots heard the calls between 80 kt and V1", "The captain did not hear \"abort\"", "No instruction from the tower", "\"no parameters\" for a high-speed rejection"], col=SWA_C)),
    (["e2", "e3"], 0.6, side_scale("06:40:37 · CLOSEST POINT · TRUE SCALE", 152.3, 157.4, [(0, 152.3), (5.0, 157.0), (32, 157.4)])),
    ([], 0.3, versus_length("150 TO 170 FT · NTSB P. 28")),
    (["e4"], 0.6, radio("TOWER FREQUENCY · 06:40:44", [(1.5, "TOWER", "06:40:44 · paraphrase", "Southwest, turn right when able.", LINE), (3.8, "SOUTHWEST 708", "still on the runway", "Negative.", SWA_C)])),
    (["e5"], 0.4, climbout("06:40:50 · LIFTOFF", 146, 172, run_s=8.0)),
    (["e6"], 0.5, tcas("ABOUT 06:41:03 · TRAFFIC ADVISORY")),
    (["e7"], 0.5, climbout("06:41:07 · THE FAR END", 146, 187, run_s=0.5)),
    (["e9"], 0.5, card("07:05 CST", "Second approach", ["Category III again, runway 18L", "Landed without further incident", "Southwest: on to Cancún"], col=GREEN)),
    ([], 2.2, chapter(6, "Recorded over")),
    (["f1"], 0.6, cvr_two("COCKPIT VOICE RECORDERS · 2-HOUR LOOPS")),
    (["f2"], 0.6, card("NTSB · REITERATED", "25-hour voice recorders", ["A-18-30: new airplanes", "A-24-9: retrofit existing ones", "How the go-around was called: never heard"], col=AMBER)),
    ([], 2.2, chapter(7, "What changed")),
    (["g1"], 0.4, big_number("AVIATION INVESTIGATION REPORT", "AIR-24-02", ["6 June 2024 · Runway Incursion and Overflight"], col=PAPER)),
    (["g2"], 0.6, card("PROBABLE CAUSE", "The controller's assumption", ["That Southwest would depart before FedEx arrived", "His expectation bias", "No awareness of where the 737 was", "No low-visibility training at the tower"], col=AMBER)),
    (["g3"], 0.6, card("ALSO CONTRIBUTING", "The crew and the FAA", ["SWA crew: did not say they needed time on the runway", "FAA: no surface detection required at Austin", "FAA: no direct alerting for flight crews"], col=AMBER)),
    (["g4"], 0.8, quote("THE CONTROLLER, TO INVESTIGATORS", "You can see where the plane is… as opposed to making an educated guess.", "on ground radar · NTSB AIR-24-02, p. 17")),
    (["g5"], 0.8, quote("NTSB FINDING 7", "The quick reaction of the FedEx first officer… avoided a potential runway collision", "with the quick response of the FedEx captain")),
    (["g6"], 0.6, card("AUS TOWER · 8 AND 24 FEB 2023", "Memos", ["\"Remember that everything slows down during low visibility operations.\"", "24 Feb: below 3°C or freezing fog, expect a 30-second run-up on the runway"], col=GREEN)),
    (["g7"], 0.6, card("AFTERWARDS · 7 NEW RECOMMENDATIONS", "Surface awareness", ["Austin: among the first 4 airports for the FAA's ADS-B surface display", "Surface detection at airports without it", "Pilots: say when you need time on the runway", "Cockpit alerts for runway traffic (reiterated)"], col=GREEN)),
    (["i1"], 0.8, timeline("4 FEBRUARY 2023 · CST", [("06:38:47", "\"We're ready\" · 550 ft out"), ("06:38:58", "Cleared for takeoff"), ("06:39:55", "Stopped · run-up"), ("06:40:13", "\"Rollin' now\""), ("06:40:29", "Go-around · 70 ft"), ("06:40:37", "150-170 ft apart")])),
    (["i2"], 1.5, big_number("FEDEX 1432 · SOUTHWEST 708", "150 feet", ["131 people on two jets · nobody hurt"], col=GREEN)),
    ([], 1.5, title(SERIES, "FedEx 1432 · Southwest 708", "Boeing 767 and 737 · Austin · 2023")),
    ([], 5.0, sources(["NTSB report AIR-24-02 (6 June 2024): Runway Incursion and Overflight, Southwest 708 (737-700) and FedEx 1432 (767-300), Austin, 4 Feb 2023",
                       "NTSB news release, 6 June 2024 · public docket DCA23FA149",
                       "Times: central standard time, as in the report. Quotes: as printed in the report.",
                       "Drawings are illustrations; positions from the NTSB's ADS-B study (GPS ±65 ft)."])),
]

_AT = {k: i for i, (keys, _, _) in enumerate(SHOTS) for k in keys}

def cues(st, total):
    I = lambda k: st[_AT[k]]
    return [(sfx("wind"), 0.0, 0.35), (sfx("hit"), I("n1") + 0.4, 0.5), (sfx("wind"), I("n2"), 0.3), (sfx("hit"), I("n4"), 0.6),
            (sfx("wind"), I("a3"), 0.4), (sfx("wind"), I("a5"), 0.3), (sfx("cabin"), I("a2"), 0.25),
            (sfx("hit"), I("b3") + 0.5, 0.4), (sfx("spool"), I("c1") + 2.0, 0.3), (sfx("spool"), I("c4") + 0.5, 0.5), (sfx("spool"), I("c4") + 9.0, 0.4),
            (sfx("hit"), I("c6") + 4.5, 0.5), (sfx("wind"), I("c7"), 0.4), (sfx("wind"), I("d1"), 0.4), (sfx("hit"), I("d2") + 3.0, 0.6),
            (sfx("spool"), I("d3") + 1.5, 0.6), (sfx("spool"), I("d4") + 10.8, 0.6), (sfx("hit"), I("d4") + 35.8, 0.6), (sfx("hit"), I("d8") + 1.5, 0.6),
            (sfx("spool"), I("e2"), 0.5), (sfx("hit"), I("e3"), 0.5), (sfx("spool"), I("e5"), 0.5), (sfx("wind"), I("e7"), 0.3),
            (sfx("hit"), I("f1") + 6.0, 0.4), (sfx("hit"), I("g5"), 0.5), (sfx("hit"), st[-1], 0.6)]

SHORTS = [{"title": HOOK, "a": shot_of(SHOTS, "d1"), "b": shot_of(SHOTS, "d8"),
           "intro": ["Cleared to land. And on the runway: a 737, with a hundred and twenty-eight people.",
                     "Austin, Texas, February twenty twenty-three, freezing fog. A FedEx 767 is landing on autopilot. Nobody in the tower can see the Southwest jet, stopped on the same runway."],
           "outro": "Lower than the 737's tail, four hundred and eighty feet behind it, and the 737 still rolling. How close would they come?"}]

if __name__ == "__main__":
    render(DIR, LINES, SHOTS, cues, f"{DIR}/blackbox_16_fedex_1432_southwest_708.mp4", short=SHORTS)
