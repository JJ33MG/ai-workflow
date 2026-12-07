"""The Black Box Files 10: SAS Flight 751 (McDonnell Douglas DC-9-81 / MD-81 OY-KHO, 27 December 1991, Gottröra, Sweden).
Facts: Statens haverikommission (SHK, Swedish Board of Accident Investigation), Report C 1993:57, "Air Traffic Accident on
27 December 1991 at Gottröra, AB county", Case L-124/91 (dated 20 October 1993), English translation:
https://www.faa.gov/sites/faa.gov/files/2022-11/SAS751_Acc_Report_English.pdf
References per fact are in research/sas_751.md (whole report read, appendices included). Times are Swedish normal time
(SNT = UTC+1), as in the report body. Spoken quotes are the report's own English (SHK 1.1, 2.1.3); none invented.
The report body names no crew, so the script names no one. Avoided (not supported by the report): crew first names,
"only minor injuries" (8 were seriously injured), an evacuation time, the year of the Finnair event (the report gives two)."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bbkit import *
from scenes_sas751 import (md81_card, wing_ice, ice_into_engines, surge_bars, field, cold_tanks, hand_check, throttles,
                           glide_map, cloud_break, tree_profile, exits_top, ICE)

DIR = "/tmp/claude-0/blackbox/ep10"
SERIES = "THE BLACK BOX FILES"

LINES = [
    ("n1", 'The twenty-seventh of December, nineteen ninety-one. Stockholm Arlanda. Eight forty-seven in the morning, in light snow.'),
    ("n2", "Scandinavian Airlines Flight seven five one to Copenhagen lifts off, with one hundred and twenty-nine people on board."),
    ("n3", "As it leaves the ground, three passengers see ice coming off the top of the wings."),
    ("n4", "Seventy-eight seconds after take-off, both engines have destroyed themselves."),
    ("n5", 'Just over four minutes after take-off, it lies in a snowy field, in three pieces. All one hundred and twenty-nine people on board survive.'),
    ("n6", "This is the story of Scandinavian Airlines Flight seven five one."),
    # 1 a cold night
    ("a1", 'The aircraft was a McDonnell Douglas MD-81, less than a year old. Two engines, mounted on the rear of the fuselage.'),
    ("a2", 'The evening before, it had flown in from Zurich: an hour and forty minutes at cruising height, in air between minus fifty-three and minus sixty-two degrees.'),
    ("a3", 'It landed with about two and a half tonnes of fuel in each wing tank. Deeply chilled fuel, enough to chill the upper surface of the wings.'),
    ("a4", 'On this type, the inner part of those tanks lies almost exactly in front of the engine air intakes.'),
    ("a5", 'That night there was snow and rain, just above zero. For clear ice, the report says, the conditions were almost optimal.'),
    ("a6", 'At about two in the morning, a technician noticed ice on top of the wings. No instruction obliged him to pass that on.'),
    # 2 it's perfect now
    ("b1", "At about half past seven, the mechanic preparing the aircraft saw frost under the wings. So he checked the top."),
    ("b2", 'He climbed a ladder, put one knee on the wing, and felt the front of the left wing with his hand. Slush. No ice.'),
    ("b3", 'But the ice was further back, where he could not reach. To check there, he would have had to go out onto a slippery wing.'),
    ("b4", 'The aircraft was de-iced with eight hundred and fifty litres of hot fluid. Nobody had discussed clear ice. Afterwards, nobody checked for it.'),
    ("b6", "During engine start, the captain asked if they had got it good and clean. The mechanic: Yes, there was a lot of ice and snow. Now it's fine. It's perfect now."),
    # 3 twenty-five seconds
    ("c1", 'Eight forty-seven. Runway zero eight. A rolling take-off, with the autothrottle engaged.'),
    ("c2", 'The nose comes up. The captain hears a noise he cannot identify. Three passengers see ice coming off the wings.'),
    ("c3", 'The clear ice is swallowed by both engines. The fan blades are dented at their tips.'),
    ("c4", 'Twenty-five seconds after rotation, in cloud, the right engine surges. Bangs. Vibration. Jerks like repeated heavy braking.'),
    ("c5", "The first officer: think it's a compressor stall."),
    ("c7", 'The instruments are hard to read. The captain pulls the right throttle back. A little. A surge normally stops if power is reduced enough. This one goes on.'),
    # 4 a system nobody knew
    ("d1", 'What nobody in the cockpit knew: one second after the first surge, an automatic system had switched itself on.'),
    ("d2", 'Automatic Thrust Restoration. A-T-R. Built to raise thrust automatically after an engine failure. With no warning light of its own.'),
    ("d3", 'But the autothrottle moves both levers together. So it raised the power on both engines, including the surging one. And as they climbed, the levers kept creeping forward.'),
    ("d4", "The captain's pull left the right lever only three percent below where it started. As soon as he let go, it moved forward again."),
    ("d5", 'Within the airline, nobody knew about this system. The pilots had never been trained on it.'),
    ("d6", 'Sixty-four seconds after rotation, the left engine starts to surge too. The pilots never realise.'),
    ("d7", 'Fifty-one seconds after its first surge, the right engine fails. Two seconds later, the left. Seventy-eight seconds after take-off. No thrust at all.'),
    ("d9", 'Then a fire warning, left engine. The first officer fires the extinguisher. The warning stops.'),
    ("d10", "In a simulator trial, simply reaching the first action in the checklist took about as long as that morning's surging took to destroy both engines."),
    # 5 look straight ahead
    ("e1", 'At the back, an off-duty captain has recognised the surging. A cabin attendant calls the cockpit. No answer.'),
    ("e2", "In seat two C sits another of the airline's captains, in uniform. Through the open cockpit door, he sees what is happening, and goes forward to help."),
    ("e3", 'He is handed the checklist, and starts the auxiliary power unit.'),
    ("e4", "The captain's own screens go dark. He flies on a small backup instrument. And behind him, the assisting captain, again and again: look straight ahead."),
    ("e5", 'The first officer tells Stockholm they have engine problems and need to return. Control gives a right turn back. The captain keeps gliding north.'),
    ("e6", 'He calls: prepare for on ground emergency. In the cabin, the purser: keep your seat belts fastened. Keep calm.'),
    ("e7", 'Still in cloud, the assisting captain lowers the flaps, bit by bit.'),
    ("e8", "The captain: flaps. The answer: yes, we have flaps, we have flaps. Look straight ahead. Look straight ahead."),
    # 6 the field
    ("f1", 'No engines. At about three hundred metres, they come out of the cloud.'),
    ("f2", 'A large field to the right is out of reach. One lies ahead. The captain turns right, to avoid houses.'),
    ("f3", 'Seventeen seconds to go. Shall we get the wheels down? Yes. Gear down, gear down.'),
    ("f4", 'In the cabin: bend down, hold your knees.'),
    ("f5", "At fifty-six metres, the first officer calls Stockholm: we are crashing to the ground now."),
    ("f6", 'Seven seconds later, tall conifers tear off most of the right wing.'),
    ("f7", 'It hits the sloping ground tail first, slides about a hundred and ten metres over the frozen field, and stops.'),
    ("f8", 'Three pieces. Fuel spread across the snow. No fire. All one hundred and twenty-nine people alive.'),
    # 7 everyone out
    ("g1", "Under the guidance of the cabin crew, the aircraft is evacuated quickly, and without panic."),
    ("g2", 'Three of the eight emergency exits cannot be used. But the breaks in the fuselage are new ways out. About half of those who get out unaided use them.'),
    ("g3", 'One passenger is trapped, and is freed later by rescuers. Apart from four people, everyone gets out by themselves.'),
    ("g4", 'In the front of the cabin, the investigators found, the brace position cut the load on the spine from thirteen and a half kilonewtons to about two.'),
    ("g5", "Eight people are seriously injured. One passenger is left with a disabling back injury. Eighty-four have minor injuries. No one dies."),
    ("g6", "At five past nine, a passenger phoned the emergency number from a nearby cottage. A police helicopter found the site by the aircraft's emergency beacon."),
    # 8 the report
    ("h2", 'The Swedish Board of Accident Investigation found it beyond all doubt: clear ice had come off the wings at lift-off, into the engines.'),
    ("h3", 'The problem was not new. An airline bulletin had called clear ice on this type the greatest current threat to flight safety.'),
    ("h4", 'Eighteen minutes later, another MD-81, de-iced by the same personnel, left for Oslo. There, both wings were found partly covered in clear ice.'),
    ("h5", "The cause: the airline's instructions and routines were inadequate to ensure clear ice was removed before take-off."),
    ("h6", 'Contributory: the pilots were not trained to identify and eliminate surging. And A-T-R raised the power without their knowledge.'),
    ("h7", 'With power reduced on the right engine and held on the left, the board wrote, the aircraft could probably have returned to land.'),
    ("h8", 'The American safety board said the crew should have used the checklist. But: there is no doubt the flight crew did an outstanding job in landing the airplane once it lost all power.'),
    ("h9", 'Afterwards, the airline ordered a hands-on check of the upper wings before every departure. And pilots were told: in a surge on take-off, first disconnect the autothrottle.'),
    # closing
    ("i1", "Ice that nobody could reach. A system nobody knew. Two engines gone in seventy-eight seconds."),
    ("i2", "And a field, just ahead, below the cloud. All one hundred and twenty-nine people on board survived."),
]

SHOTS = [
    (["n1"], 0.6, date_card("27 DECEMBER 1991", "Stockholm-Arlanda · 08:47 · light snow")),
    (["n2"], 0.5, md81_card("SK 751 · ARLANDA TO COPENHAGEN", "129 on board")),
    (["n3"], 0.6, ice_into_engines("LIFTOFF · 08:47:07")),
    (["n4"], 0.6, big_number("BOTH ENGINES", "78 seconds", ["from rotation to no thrust at all"], col=RED)),
    (["n5"], 0.8, field("GOTTRÖRA · AB COUNTY", pieces=1.0)),
    (["n6"], 2.0, title(SERIES, "SAS 751", "MD-81 · Stockholm to Copenhagen · 1991")),
    ([], 2.2, chapter(1, "A cold night")),
    (["a1"], 0.5, md81_card("OY-KHO · McDONNELL DOUGLAS DC-9-81 (MD-81) · 2 × JT8D-217C", "delivered 10 April 1991 · 1,608 hours")),
    (["a2"], 0.5, card("26 DECEMBER · ZURICH TO STOCKHOLM", "A cold flight", ["About 1 h 40 min at cruising height", "Outside air: −53 to −62 °C"])),
    (["a3"], 0.6, big_number("LEFT IN EACH WING TANK", "≈ 2,550 kg", ["about 60% of the tank · enough to chill the upper wing"], col=(120, 170, 220))),
    (["a4"], 0.8, cold_tanks("WHY THE MD-80 (ILLUSTRATION)")),
    (["a5"], 0.6, card("THE NIGHT AT ARLANDA", "Snow and rain", ["Temperature from +1 °C slowly down to 0 °C", "Conditions for clear ice: \"almost optimal\" (SHK 2.4.1)"])),
    (["a6"], 0.6, card("ABOUT 02:00", "Ice on the wings", ["A technician notes ice on the upper wing surface", "No instruction to report it to the morning shift"], col=ICE)),
    ([], 2.2, chapter(2, "It's perfect now")),
    (["b1"], 0.5, card("ABOUT 07:30", "The morning check", ["Frost on the underside of the wings", "So the mechanic checks the top"])),
    (["b2"], 0.8, hand_check("THE HAND CHECK · LEFT WING")),
    (["b3"], 0.6, wing_ice("THE ICE HE COULD NOT REACH (ILLUSTRATION)", label="clear ice further back, on a slippery wing")),
    (["b4"], 0.6, card("ABOUT 08:30 · DE-ICING", "850 litres", ["Type I fluid at about 85 °C", "\"There had been no discussion of clear ice\"", "No check for clear ice afterwards"])),
    (["b6"], 1.2, quote("THE MECHANIC, TO THE CAPTAIN", "Yes, there was a lot of ice and snow, now it's fine. it's perfect now", "SHK report 1.1")),
    ([], 2.2, chapter(3, "Twenty-five seconds")),
    (["c1"], 0.5, card("08:47 · RUNWAY 08", "Take-off", ["Rolling take-off", "Autothrottle engaged"])),
    (["c2"], 0.6, card("08:47:07 · ROTATION", "A low hum", ["The captain hears a noise he cannot identify", "Three passengers see ice come off the wings"], col=AMBER)),
    (["c3"], 0.8, ice_into_engines("ICE INTO BOTH ENGINES (ILLUSTRATION)")),
    (["c4"], 0.8, surge_bars("+25 s · 1,124 FT · IN CLOUD · RIGHT ENGINE SURGES", [("RIGHT ENGINE", RED), ("LEFT ENGINE", LINE)])),
    (["c5"], 0.6, quote("THE FIRST OFFICER", "... think it's a compressor stall", "SHK report 1.1")),
    (["c7"], 0.6, card("+43 s · ABOUT 2,000 FT", "A small cut", ["Right engine EPR 1.904 → 1.870", "The surging goes on"], col=AMBER)),
    ([], 2.2, chapter(4, "A system nobody knew")),
    (["d1"], 0.6, big_number("ONE SECOND AFTER THE FIRST SURGE", "ATR", ["Automatic Thrust Restoration switches on"], col=AMBER)),
    (["d2"], 0.6, card("ATR (SHK 1.6.4.5)", "Built for engine failure", ["Certified in March 1983", "Raises thrust automatically", "No indicator lamp of its own"])),
    (["d3", "d4"], 0.8, throttles("THE THROTTLE LEVERS (ILLUSTRATION)")),
    (["d5"], 0.8, quote("SHK REPORT 1.6.4.5", "there was within SAS no knowledge of the ATR at the time of the accident", "not in the pilots' training or documents")),
    (["d6"], 0.6, surge_bars("+64 s · LEFT ENGINE SURGES TOO", [("RIGHT ENGINE", RED), ("LEFT ENGINE", RED)])),
    (["d7"], 0.8, timeline("SECONDS AFTER ROTATION", [("0", "Rotation"), ("+25", "Right engine surges"), ("+26", "ATR on"), ("+64", "Left engine surges"), ("+76", "Right engine fails"), ("+78", "Left engine fails")])),
    (["d9"], 0.6, card("+91 s · FIRE WARNING", "Left engine", ["Fuel from a cracked pipe weld", "First officer fires the extinguisher", "Warning stops after 26 s"], col=RED)),
    (["d10"], 0.8, quote("SHK REPORT 2.1.1", "simply getting to the first action in the checklist takes about the time that elapsed from the start of the surging until both engines had broken up", "a simulator trial")),
    ([], 2.2, chapter(5, "Look straight ahead")),
    (["e1"], 0.6, card("IN THE CABIN", "\"The right engine is stalling\"", ["An off-duty captain at the back recognises the surging", "The interphone call to the cockpit goes unanswered"])),
    (["e2"], 0.6, card("SEAT 2C", "A third pilot", ["A uniformed SAS captain, travelling as a passenger", "The cockpit door is open · he goes forward"], col=GREEN)),
    (["e3"], 0.6, card("THREE PILOTS", "Sharing the work", ["He gets the emergency checklist", "He starts the APU: power back 53 s after the engines stop"])),
    (["e4"], 1.0, quote("THE ASSISTING CAPTAIN, AGAIN AND AGAIN", "Look straight ahead", "first heard 2 min 2 s after rotation · SHK 1.1")),
    (["e5"], 0.6, glide_map("THE FLIGHT PATH · SCHEMATIC")),
    (["e6"], 0.8, quote("THE PURSER, OVER THE PA", "Keep your seat belts fastened, keep calm", "after the captain's \"Prepare for on ground emergency\"")),
    (["e7"], 0.6, card("ABOUT 420 M ABOVE THE GROUND", "Flaps, in cloud", ["Extended gradually at about 165 kt", "Fully out about 30 s later, at about 300 m"])),
    (["e8"], 1.0, quote("ABOUT 340 M", "Yes, we have flaps, we have flaps, look straight ahead, look straight ahead!", "the assisting captain · SHK 1.1")),
    ([], 2.2, chapter(6, "The field")),
    (["f1"], 0.6, cloud_break("OUT OF THE CLOUD · 300-250 M (ILLUSTRATION)")),
    (["f2"], 0.8, cloud_break("ABOUT 25° RIGHT, TO AVOID HOUSES")),
    (["f3"], 1.0, quote("17 SECONDS BEFORE IMPACT", "Shall we get the wheels down? - Yes, gear down, gear down.", "first officer · assisting captain")),
    (["f4"], 0.8, quote("THE PURSER", "Bend down, hold your knees", "about 20 seconds before the crash")),
    (["f5"], 1.0, quote("56 M · TO STOCKHOLM CONTROL", "and Stockholm SK 751 we are crashing to the ground now.", "the first officer · SHK 1.1")),
    (["f6", "f7"], 0.8, tree_profile("4 MIN 7 S AFTER ROTATION · GOTTRÖRA", show_s=14.0)),
    (["f8"], 1.0, field("THREE PIECES · NO FIRE", pieces=1.0)),
    ([], 2.2, chapter(7, "Everyone out")),
    (["g1"], 0.6, quote("SHK REPORT 1.15.1", "evacuated quickly and without panic breaking out", "under the guidance of the four cabin crew")),
    (["g2"], 0.8, exits_top("8 EXITS · 3 COULD NOT BE USED", note="green: used · amber: open, slide failed · red: could not be used", breaks=True)),
    (["g3"], 0.6, card("GETTING OUT", "All but four", ["One passenger trapped, freed later by rescuers", "Slides used as somewhere to lie down"])),
    (["g4"], 0.8, bars("SPINAL LOAD, FRONT OF THE CABIN (MIRA STUDY)", [("Brace position", 2.24, GREEN), ("Sitting normally", 13.5, RED)], unit="kN", fmt="{}")),
    (["g5"], 0.8, big_number("ON BOARD · 129 PEOPLE", "No one died", ["8 seriously injured · 84 slightly · 37 unhurt"], col=GREEN)),
    (["g6"], 0.6, timeline("FINDING THEM · LOCAL TIME", [("08:50", "Alarm"), ("09:05", "Call from a cottage"), ("09:15", "Helicopter finds the site"), ("09:22", "Helicopter lands"), ("09:25", "Fire crews arrive")])),
    ([], 2.2, chapter(8, "What changed")),
    (["h2"], 0.8, quote("SHK REPORT 2.4.1", "beyond all doubt that clear ice loosened from the wings in connection with the aircraft's liftoff", "and was ingested by the engines")),
    (["h3"], 0.8, quote("SAS BULLETIN, DECEMBER 1988", "the greatest current threat to flight safety", "about clear ice on this aircraft type · SHK 1.17.3.2")),
    (["h4"], 0.6, bars("SK 483 · 18 MINUTES LATER · CLEAR ICE FOUND IN OSLO", [("Left wing", 20, AMBER), ("Right wing", 30, AMBER)], unit="% covered", fmt="{}")),
    (["h5"], 0.8, card("SHK 3.2 · CAUSE", "Inadequate routines", ["Instructions and routines did not ensure clear ice was removed", "Took off with clear ice · ingested at liftoff · surges destroyed the engines"], col=RED)),
    (["h6"], 0.8, card("SHK 3.2 · CONTRIBUTORY", "Two more", ["Pilots not trained to identify and eliminate surging", "ATR, unknown within SAS, raised power unnoticed"], col=AMBER)),
    (["h7"], 0.6, card("SHK 2.3.4", "It could have flown back", ["Right engine: power reduced enough", "Left engine: power held", "\"The aircraft would then have been able to return\""], col=GREEN)),
    (["h8"], 1.0, quote("NTSB COMMENTS · APPENDIX 6", "There is no doubt that the flightcrew did an outstanding job in landing the airplane once it lost all power.", "while finding the crew's surge response contributory")),
    (["h9"], 0.6, card("AFTERWARDS", "What changed", ["SAS: hands-on check of the upper wing, every departure", "FAA AD 92-10-13: warn about ATR; in a surge, disengage the autothrottle first", "FAA AD 92-03-02: tuft markers made mandatory"])),
    (["i1"], 0.6, timeline("SK 751 · LOCAL TIME (SNT)", [("02:00", "Ice seen on wings"), ("07:30", "Hand check"), ("08:30", "De-icing"), ("08:47:07", "Rotation"), ("+78 s", "Both engines out"), ("+4:07", "The field")])),
    (["i2"], 0.8, md81_card("OY-KHO", "129 people · all survived")),
    ([], 1.5, title(SERIES, "SAS 751", "MD-81 · Stockholm to Copenhagen · 1991")),
    ([], 5.0, sources(["Statens haverikommission (SHK, Swedish Board of Accident Investigation), Report C 1993:57: Air Traffic Accident on 27 December 1991 at Gottröra, AB county, Case L-124/91 (20 October 1993), English translation, with appendices",
                       "Quotes: as printed in the report (English text). Times are Swedish local time (SNT).",
                       "Drawings are illustrations, not to scale."])),
]

_AT = {k: i for i, (keys, _, _) in enumerate(SHOTS) for k in keys}

def cues(st, total):
    I = lambda k: st[_AT[k]]
    return [(sfx("cabin"), I("n1"), 0.3), (sfx("spool"), I("n2"), 0.4), (sfx("hit"), I("n4"), 0.7), (sfx("hit"), I("n6"), 0.7),
            (sfx("wind"), I("a5"), 0.4), (sfx("cabin"), I("b4"), 0.3), (sfx("spool"), I("c1"), 0.5), (sfx("hit"), I("c4") + 0.8, 0.6),
            (sfx("hit"), I("d6") + 0.8, 0.6), (sfx("hit"), I("d7") + 6.0, 0.8), (sfx("chime"), I("d9"), 0.5), (sfx("wind"), I("e4"), 0.5),
            (sfx("chime"), I("e6"), 0.5), (sfx("wind"), I("f1"), 0.6), (sfx("chime"), I("f4"), 0.4), (sfx("hit"), I("f6") + 6.0, 0.9),
            (sfx("hit"), I("g5"), 0.5), (sfx("hit"), st[-1], 0.6)]

from bbkit import shot_of
SHORTS = [{"title": "No engines. Out of the cloud at 300 metres.", "a": shot_of(SHOTS, "f1"), "b": shot_of(SHOTS, "f7"),
           "intro": ["December nineteen ninety-one. A Scandinavian Airlines jet takes off from Stockholm with one hundred and twenty-nine people on board.",
                     "Ice from its own wings goes into both engines. Seventy-eight seconds after take-off, both engines are destroyed."],
           "outro": "Three pieces, and fuel all over the snow. Did anyone survive?"}]

if __name__ == "__main__":
    render(DIR, LINES, SHOTS, cues, f"{DIR}/blackbox_10_sas_751.mp4", short=SHORTS)
