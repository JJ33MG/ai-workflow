"""The Black Box Files 13: British Airways Flight 2276 (Boeing 777-236ER G-VIIO, 8 September 2015, Las Vegas McCarran,
runway 7L). Facts: NTSB Aviation Investigation Final Report DCA15FA185 (published 19 June 2018), read in full; references
per fact in research/ba_2276.md. Times are Pacific daylight time as in the report. The report names no crew, so the
script names no one. Quotes are as printed in the report's CVR excerpts."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bbkit import *
from scenes_ba2276 import side_roll, runway_roll, speed_graph, fire_top, engine_section, disk, striations, window, cabin_stand, stopwatch, exits, trucks, checklist

DIR = "/tmp/claude-0/blackbox/ep13"
SERIES = "THE BLACK BOX FILES"

LINES = [
    ("n1", "Las Vegas. The eighth of September, two thousand and fifteen. Thirty-nine degrees in the shade."),
    ("n2", "A British Airways Boeing 777 is racing down the runway, bound for London. One hundred and seventy people on board."),
    ("n3", "At seventy-seven knots, there is a bang. The left engine has burst apart. And its fuel line has been torn open."),
    ("n4", "The aircraft stops. Outside, the fire grows. Inside, the passengers are told: remain in your seats."),
    ("n5", "This is the story of British Airways Flight twenty-two seventy-six."),
    # 1 Las Vegas to Gatwick
    ("a1", "The aircraft was a Boeing 777, delivered to British Airways in nineteen ninety-nine. It had two General Electric GE90 engines."),
    ("a2", "On board: one hundred and fifty-seven passengers. Ten flight attendants. And three pilots."),
    ("a3", "The captain, sixty-three, had joined British Airways in nineteen seventy-three. Thirty thousand hours. He had never had an engine fire, except in the simulator."),
    ("a4", "Beside him, a first officer of thirty. And behind them, on the jump seat, a relief pilot, there because the flight to London was a long one."),
    ("a5", "They left the gate ten minutes early. The captain taxied to runway seven left, and lined up at a taxiway called A8, with almost twelve thousand feet of runway ahead."),
    # 2 Seventy-seven knots
    ("b1", "Twelve and a half minutes past four. Take-off power. The aircraft starts to roll."),
    ("b2", "Nine and a half seconds later, the cockpit voice recorder picks up a bang. The aircraft swerves to the left. A voice from the warning system: engine fail."),
    ("b3", "Within two seconds, the captain calls: stop."),
    ("b4", "The speed was seventy-seven knots. The decision speed, the last moment to choose to stop, was one hundred and forty-nine. There was plenty of runway left. The decision, the investigators said, was timely."),
    ("b5", "The captain pulls the thrust levers back. But below eighty knots, the 777's auto-throttle tries to push them forward again, to take-off power. The first officer switches it off."),
    ("b6", "The fire bell rings. Fifteen and a half seconds after the bang, the aircraft stands still, less than nine hundred feet from where the engine failed."),
    # 3 Fire
    ("c1", "Inside the left engine, a disk in the compressor had broken apart. The pieces tore through the engine casing, and pulled the main fuel line off the engine's fuel pump."),
    ("c2", "The fuel kept coming, and it ran onto the runway. Under the left wing, it caught fire."),
    ("c3", "The captain calls for the engine fire checklist. The relief pilot tells the cabin: please remain in your seats and await further instructions. The captain calls mayday."),
    ("c4", "The first officer cuts off the fuel to the left engine. Twenty-eight seconds after the failure. By then, about ninety-seven gallons of fuel had poured onto the runway."),
    ("c5", "He fires the first extinguisher bottle into the engine. Then the second, early. The fire warning light goes out."),
    ("c6", "But the fire was no longer only in the engine. It was burning on the runway, under the wing, next to the fuselage."),
    # 4 Remain seated
    ("d1", "In the cabin, passengers are already standing up. At door two left, a flight attendant sees smoke pouring from the engine, and then flames. Passengers shout: we need to get off."),
    ("d2", "She picks up the phone to the cockpit. The call is not answered. The pilots, the report says, were focused on the engine, and on whether to evacuate."),
    ("d3", "In the cockpit, the relief pilot had seen a large shadow above the fuselage. He goes back to look."),
    ("d4", "Through a cabin window, he sees black smoke with an orange glow. And the window glass is changing. A network of fine cracks is spreading through it."),
    ("d5", "The captain: I think there's too much fire. I think we've got to get out. The first officer: the fire light says it's gone out. The captain: no, we've got to evacuate."),
    ("d6", "The relief pilot comes back: on fire. Need to evacuate. Right hand side."),
    ("d7", "One minute and sixteen seconds after the aircraft stopped, the captain announces: this is an emergency. Evacuate. Evacuate."),
    # 5 Two doors
    ("e1", "A 777 has eight doors. Before opening one, a flight attendant must check that it is safe outside."),
    ("e2", "Door one left opens. Five passengers slide out. Then flames appear on the runway, and the door is blocked."),
    ("e3", "Doors two left, two right and three left: fire and smoke. They stay closed."),
    ("e4", "Three right and four right open, but their slides are blown sideways, twisting in the air. Something is blowing on them."),
    ("e5", "The right engine is still running. Shutting down both engines was step two of the evacuation checklist. The captain did it from memory, and missed it."),
    ("e6", "Forty-three seconds after the evacuation call, the relief pilot notices: shut the other engine down."),
    ("e7", "So everyone goes through two doors. At one right, the flight attendant sees thick black smoke, but no flames. She opens it. At four left, the passengers just keep coming and coming."),
    ("e8", "The last person leaves the aircraft two minutes and thirty-two seconds after the call to evacuate."),
    # 6 The fire crews
    ("f1", "The airport's fire station is about six hundred metres away. The first truck arrives one minute and fifty-nine seconds after the mayday, and sprays foam on the left engine."),
    ("f2", "Two more trucks follow. Just under five minutes after the engine failed, the fire is out."),
    ("f3", "A flight attendant slipped at the bottom of a slide, wet with foam, and broke her arm and a vertebra. Nineteen passengers had minor injuries."),
    ("f4", "The fire had burned through the paint on the side of the fuselage, and crazed thirteen windows. Inside, the wall at seat eleven A was blistered and charred."),
    # 7 A crack nobody looked for
    ("g1", "The engine went to General Electric, in Ohio. The broken disk was stage eight of the high-pressure compressor: a disk of nickel alloy, spinning at full power on every take-off."),
    ("g2", "On its back face, in the thinnest part of the disk, about three millimetres thick, a crack had started."),
    ("g3", "Under the electron microscope, the crack showed fine lines. One line for every flight. About five thousand four hundred of them."),
    ("g4", "Heat, oxygen, and long minutes at full power had made the metal brittle along its grains. A known kind of fatigue. But not here: G-E had never seen it in this part of the engine."),
    ("g5", "G-E had calculated that a crack there should take about twenty-nine thousand eight hundred flights to start. This one started after roughly six thousand. Five times sooner. Why, was never found."),
    ("g6", "And no one had looked. This part of the disk was not on any inspection list."),
    ("g7", "In two thousand and eight, the disk was taken apart and inspected. The crack was probably already more than a millimetre long: big enough to find, if anyone had checked there."),
    ("g8", "In two thousand and fourteen, it was around five millimetres. But that time, the compressor was not taken apart."),
    # 8 What changed
    ("h1", "G-E now inspects this part of the disk, at every level, from the single part to the finished engine. Ultrasonic checks were ordered for engines already flying."),
    ("h2", "The engine fire checklist had been written for a fire in the air. On the ground, it said nothing about shutting down the other engine."),
    ("h3", "After this, and a similar engine fire on the ground in Chicago a year later, the N-T-S-B asked for separate checklists for an engine fire on the ground."),
    ("h4", "And the investigators singled out the relief pilot. He looked, he reported, and he saw the engine that was still running. He played, they wrote, an important role in the safety of everyone on board."),
    # closing
    ("i1", "Two seconds to decide to stop. One minute and sixteen seconds to decide to leave. Two doors out of eight."),
    ("i2", "One hundred and seventy people got off a burning aircraft on a runway in the desert. Everyone survived."),
]

SHOTS = [
    (["n1"], 0.4, side_roll("8 SEPTEMBER 2015 · LAS VEGAS · 39°C", bang_at=7.5)),
    (["n2"], 0.4, runway_roll("BA 2276 · LAS VEGAS TO LONDON GATWICK", run_s=30.0)),
    (["n3"], 0.8, side_roll("16:12:51 LOCAL · ILLUSTRATION", bang_at=1.6)),
    (["n4"], 0.8, fire_top("RUNWAY 7L · 16:13 LOCAL (ILLUSTRATION)", grow_s=4.0)),
    (["n5"], 2.0, title(SERIES, "British Airways 2276", "Boeing 777 · Las Vegas · 2015")),
    ([], 2.2, chapter(1, "Las Vegas to Gatwick")),
    (["a1"], 0.5, card("G-VIIO · BOEING 777-236ER", "Two GE90 engines", ["Built 1998 · delivered to British Airways 1999", "General Electric GE90-85BG11 · rated 85,000 lb each"])),
    (["a2"], 0.6, bars("ON BOARD · 170 PEOPLE", [("Passengers", 157, LINE), ("Flight attendants", 10, AMBER), ("Pilots", 3, AMBER)], unit="", fmt="{}")),
    (["a3"], 0.5, card("THE CAPTAIN", "30,000 hours", ["With British Airways since 1973 · 12,000 h on the 777", "Never an engine fire, except in the simulator"])),
    (["a4"], 0.5, card("THE COCKPIT", "Three pilots", ["Captain: flying", "First officer, 30: monitoring", "Relief pilot, on the jump seat behind them"])),
    (["a5"], 0.8, card("15:55 LOCAL", "Ten minutes early", ["Off the gate at 15:55 · scheduled 16:05", "Runway 7L from taxiway A8: 11,850 ft ahead"])),
    ([], 2.2, chapter(2, "Seventy-seven knots")),
    (["b1", "b2"], 0.8, runway_roll("RUNWAY 7L · 16:12:42 TO 16:13:07 LOCAL", run_s=11.0)),
    (["b3"], 0.6, big_number("CAPTAIN", "\"STOP\"", ["within 2 seconds of the bang"], col=RED)),
    (["b4"], 0.8, speed_graph("GROUND SPEED · NTSB DCA15FA185 (ILLUSTRATION)", show_s=9.0)),
    (["b5"], 0.6, card("BELOW 80 KNOTS", "The thrust levers move", ["The auto-throttle tries to set take-off power again", "The first officer disconnects it"], col=AMBER)),
    (["b6"], 0.8, big_number("16:13:07 · STOPPED", "15.5 seconds", ["after the bang · 897 ft from the failure"], col=AMBER)),
    ([], 2.2, chapter(3, "Fire")),
    (["c1"], 1.0, engine_section("GE90 · LEFT ENGINE (ILLUSTRATION)", burst=True, fuel=True)),
    (["c2"], 0.6, fire_top("UNDER THE LEFT WING (ILLUSTRATION)", grow_s=5.0)),
    (["c3"], 0.6, timeline("THE COCKPIT · LOCAL TIME", [("16:12:58", "Engine fire checklist"), ("16:13:07", "Checklist, again"), ("16:13:19", "\"Remain in your seats\""), ("16:13:20", "MAYDAY")])),
    (["c4"], 0.8, fire_top("FUEL CUT OFF · 16:13:20", counter=True, grow_s=6.0)),
    (["c5"], 0.6, card("16:13:27 AND 16:13:42", "Two bottles", ["First extinguisher bottle into the engine", "Second, 15 s later: early, to save time", "\"fire's now gone out\": the warning light"], col=AMBER)),
    (["c6"], 0.8, fire_top("OUTSIDE THE ENGINE (ILLUSTRATION)", crazed=True)),
    ([], 2.2, chapter(4, "Remain seated")),
    (["d1"], 0.8, cabin_stand("THE CABIN (ILLUSTRATION)", pa="Passengers: \"we need to get off\"")),
    (["d2"], 0.6, card("16:13:50", "An unanswered call", ["Cabin interphone to the cockpit", "Crew focused on the engine and the decision"])),
    (["d3", "d4"], 1.0, window("THROUGH A CABIN WINDOW (ILLUSTRATION)", craze_at=4.0)),
    (["d5"], 0.6, quote("CVR · 16:14:07", "I think there's too much fire. I think we've got to get out.", "the captain · then: \"no, we've got to evacuate\"")),
    (["d6"], 0.6, quote("CVR · 16:14:22 · RELIEF PILOT", "on fire need to evacuate. Right hand side.", "as printed in the report")),
    (["d7"], 0.8, stopwatch("FROM THE STOP TO \"EVACUATE\"", [(0, "Stopped · fire checklist"), (12, "\"Remain in your seats\""), (13, "Fuel cut off · mayday"), (40, "Relief pilot goes to look"), (60, "\"too much fire\""), (76, "\"Evacuate. Evacuate.\"")])),
    ([], 2.2, chapter(5, "Two doors")),
    (["e1", "e2", "e3", "e4"], 0.6, exits("EIGHT DOORS (ILLUSTRATION)", flow=False, at={"1L": 7, "2L": 13, "2R": 13.4, "3L": 13.8, "3R": 18, "4R": 18.4, "1R": 999, "4L": 999})),
    (["e5", "e6"], 0.8, fire_top("43 SECONDS AFTER \"EVACUATE\"", right_running=True)),
    (["e7"], 0.6, exits("1R AND 4L (ILLUSTRATION)", flow=True)),
    (["e8"], 0.6, big_number("16:16:55 · LAST ONE OUT", "2 min 32 s", ["after the call to evacuate · 55 % of seats filled"], col=GREEN)),
    ([], 2.2, chapter(6, "The fire crews")),
    (["f1", "f2"], 0.6, trucks("CLARK COUNTY FIRE DEPARTMENT · AIRPORT STATION", run_s=7.0)),
    (["f3"], 0.6, bars("INJURIES · 170 ON BOARD", [("Serious", 1, RED), ("Minor", 19, AMBER), ("None", 150, GREEN)], unit="", fmt="{}")),
    (["f4"], 0.6, card("THE DAMAGE", "Burned from the outside", ["Left engine, inner left wing, both sides of the fuselage", "13 crazed windows · wall at seat 11A charred", "Repaired: flying again in March 2016"])),
    ([], 2.2, chapter(7, "A crack nobody looked for")),
    (["g1"], 0.6, engine_section("HIGH-PRESSURE COMPRESSOR · STAGE 8", label="nickel alloy · full power on every take-off")),
    (["g2"], 0.6, disk("STAGE 8 DISK (ILLUSTRATION)", crack=0.15, marks=False)),
    (["g3"], 0.8, striations("UNDER THE ELECTRON MICROSCOPE")),
    (["g4"], 0.6, card("SUSTAINED-PEAK LOW-CYCLE FATIGUE", "Brittle along the grains", ["Heat + oxygen + long holds at full power", "Never seen by GE in this part of the disk"], col=AMBER)),
    (["g5"], 0.8, bars("WHEN SHOULD A CRACK START THERE? (FLIGHTS)", [("GE's worst-case estimate", 29800, GREEN), ("This crack started at about", 6000, RED)], unit="", fmt="{:,}")),
    (["g6", "g7", "g8"], 0.8, disk("THE CRACK, SHOP VISIT BY SHOP VISIT")),
    ([], 2.2, chapter(8, "What changed")),
    (["h1"], 0.6, card("GE · FAA", "Look at the web", ["Inspections at part, rotor, module and engine level", "Ultrasonic checks: AD 2015-27-01, AD 2016-13-05"], col=GREEN)),
    (["h2"], 0.8, checklist("ENGINE FIRE CHECKLIST · BRITISH AIRWAYS B777 QRH (2012)")),
    (["h3"], 0.6, card("NTSB · 6 FEBRUARY 2018", "A checklist for the ground", ["A-18-6 to the FAA · A-18-10 to Boeing", "After American Airlines 383, Chicago, October 2016"], col=GREEN)),
    (["h4"], 0.8, quote("NTSB · ANALYSIS", "the relief pilot played an important role in ensuring the safety of the airplane occupants.", "DCA15FA185 Final")),
    (["i1"], 0.6, timeline("BA 2276 · LOCAL TIME", [("16:12:51", "Bang · 77 kt"), ("16:13:07", "Stopped"), ("16:14:23", "Evacuate"), ("16:16:55", "Last one out"), ("16:17:44", "Fire out")])),
    (["i2"], 0.8, big_number("170 PEOPLE", "All survived", ["1 seriously injured · 19 slightly"], col=GREEN)),
    ([], 1.5, title(SERIES, "British Airways 2276", "Boeing 777 · Las Vegas · 2015")),
    ([], 5.0, sources(["NTSB Aviation Investigation Final Report DCA15FA185: British Airways 2276, Boeing 777-236ER G-VIIO, Las Vegas, 8 September 2015 (published 19 June 2018)",
                       "Times: Pacific daylight time, as in the report. Quotes: as printed in the report.",
                       "Drawings are illustrations, not to scale."])),
]

_AT = {k: i for i, (keys, _, _) in enumerate(SHOTS) for k in keys}

def cues(st, total):
    I = lambda k: st[_AT[k]]
    return [(sfx("spool"), I("n1"), 0.4), (sfx("hit"), I("n3") + 1.6, 0.9), (sfx("chime"), I("n4"), 0.4), (sfx("hit"), I("n5"), 0.7),
            (sfx("cabin"), I("a2"), 0.3), (sfx("spool"), I("b1"), 0.5), (sfx("hit"), I("b1") + 5.5, 0.9), (sfx("chime"), I("b6"), 0.5),
            (sfx("hit"), I("c1") + 1.0, 0.7), (sfx("wind"), I("c2"), 0.4), (sfx("chime"), I("c3"), 0.4), (sfx("wind"), I("c6"), 0.4),
            (sfx("cabin"), I("d1"), 0.4), (sfx("chime"), I("d2"), 0.4), (sfx("wind"), I("d3"), 0.4), (sfx("hit"), I("d7") + 7.5, 0.8),
            (sfx("wind"), I("e4"), 0.5), (sfx("spool"), I("e5"), 0.4), (sfx("cabin"), I("e7"), 0.4), (sfx("wind"), I("f1"), 0.3),
            (sfx("hit"), I("g5"), 0.5), (sfx("hit"), st[-1], 0.6)]

from bbkit import shot_of
SHORTS = [{"title": "Fire outside. \"Remain in your seats.\"", "a": shot_of(SHOTS, "d3"), "b": shot_of(SHOTS, "d7"),
           "intro": ["September twenty fifteen, Las Vegas. A British Airways Boeing 777 with one hundred and seventy people on board is on its take-off run, when its left engine bursts apart.",
                     "The crew stop on the runway, and tell everyone to stay in their seats. Outside, fuel is burning."],
           "outro": "Eight doors. Fire on one side, a running engine on the other. How many would open?"}]

if __name__ == "__main__":
    render(DIR, LINES, SHOTS, cues, f"{DIR}/blackbox_13_ba_2276.mp4", short=SHORTS)
