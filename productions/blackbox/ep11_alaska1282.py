"""The Black Box Files 11: Alaska Airlines Flight 1282 (Boeing 737-9 N704AL, 5 January 2024, Portland, Oregon).
Facts: NTSB Aviation Investigation Report AIR-25-04 (DCA24MA063), "In-Flight Separation of Left Mid Exit Door Plug,
Alaska Airlines Flight 1282, Boeing 737-9, N704AL, Portland, Oregon, January 5, 2024" (June 24, 2025):
https://www.ntsb.gov/investigations/AccidentReports/Reports/AIR2504.pdf
References per fact are in research/alaska_1282.md (whole report read). The CVR was overwritten, so there is no cockpit
dialogue; the few quoted words come from crew interviews and the factory tracker as printed in the report. Times are PST.
The report names no crew, passenger or factory worker, so neither does this script. The cause is in the report's words.
Avoided (not supported by the report): "the door blew off", "Spirit left the bolts out", "the move crew closed it",
a phone or the plug's landing place, "16,000 ft" for the moment of the bang, the AUTO FAIL lights as a missed warning."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bbkit import *
from scenes_as1282 import (seat_map, plug, fuselage, plug_side, climb, deck_door, masks, bolt_hole, photo_18_39,
                           barriers, enhancement, gap)

DIR = "/tmp/claude-0/blackbox/ep11"
TAG = "ALASKA AIRLINES 1282 · 5 JANUARY 2024"
SERIES = "THE BLACK BOX FILES"

LINES = [
    ("n1", "The fifth of January, two thousand and twenty-four. Portland, Oregon. A little after five in the evening, Alaska Airlines Flight twelve eighty-two takes off for Ontario, California."),
    ("n2", "Six minutes later, climbing through about fourteen thousand eight hundred feet, there is a loud bang."),
    ("n3", "Next to row twenty-six, a piece of the fuselage is gone. Where it was, there is a hole."),
    ("n4", "Air rushes out. The oxygen masks drop. The cockpit door bursts open."),
    ("n5", "Fourteen minutes later, the aircraft is back on the ground in Portland. Everyone on board is alive."),
    ("n6", "This is the story of Alaska Airlines Flight twelve eighty-two. And of four bolts that were not there."),
    # 1 a new aeroplane
    ("a1", 'The aircraft: a Boeing 737-9, from the 737 MAX family. Registration November seven zero four Alpha Lima.'),
    ("a2", 'It was almost new. Alaska Airlines took delivery from Boeing on the thirty-first of October, two thousand and twenty-three.'),
    ("a3", 'Behind the wing, on each side, the 737-9 has an opening for an extra emergency exit. This aircraft did not need it, so the opening was closed with a plug: a panel with a window in it. From inside, you cannot see where it is.'),
    ("a4", "Twelve stops, six on each side, keep the plug from moving outwards. To open it, you first lift it up, off those stops. And to keep it from lifting, there are four bolts. Two near the top. Two near the bottom."),
    ("a5", "Even one of the lower bolts alone would have kept the plug from moving up. That evening, none of the four was there."),
    ("a6", 'On board: two pilots, four flight attendants, and one hundred and seventy-one passengers, including three small children on laps.'),
    # 2 the bang
    ("b2", "At twelve minutes and thirty-three seconds past five, the cabin pressure drops. The cabin altitude warning sounds. One second later, the master caution."),
    ("b3", "The captain heard a loud bang. His ears popped, his head was pushed forward, and his headset was pushed nearly off. The first officer's headset blew off. And the cockpit door blew open."),
    ("b4", "The captain later called it an explosive experience. The first officer said: it was chaos."),
    ("b5", 'That door is designed to open in a rapid decompression. Neither the pilots nor the flight attendants knew.'),
    ("b6", 'It hit a flight attendant who had just stood up. She sat back down and fought to close it.'),
    ("b7", 'In the cabin, every oxygen mask dropped. The rushing air was so loud that the crew could barely hear each other.'),
    # 3 row 26
    ("c1", 'At row twenty-six, on the left, the plug had moved up, off its stops, and out into the air. The tray table and headrest of seat twenty-six A went with it.'),
    ("c3", 'Passengers later said a fifteen-year-old boy in seat twenty-five A had his shirt pulled off his body.'),
    ("c4", "Flight attendants moved down the cabin on portable oxygen. In the aisle, a mother, standing and very upset, told one of them she thought her son had blown out of the airplane."),
    ("c5", "Next to the hole, five seats were empty. The flight attendants believed passengers had been lost."),
    ("c6", "They had not. The boy had moved to another seat. The flight attendants only learned that after landing."),
    ("c7", 'And seats twenty-six A and B, right next to the plug? Two passengers had checked in for them, but arrived at the airport late, and were rebooked.'),
    # 4 the way back
    ("d1", 'In the cockpit, both pilots put on their oxygen masks, from memory. The first officer declared an emergency. The captain took the autopilot off and started down.'),
    ("d2", 'About a minute after the bang, at sixteen thousand three hundred and twenty feet, the climb stopped. Before five-seventeen, they were below ten thousand feet.'),
    ("d4", 'Over the interphone, the captain heard the flight attendants talking about a hole. He tried again and again to reach them. In the noise, neither side was sure the other could hear.'),
    ("d5", 'Later, the pilots took their masks off to use their headsets, and heard a loud squeal. On the 737 MAX, the mask microphone stays on until a reset switch is pressed. So the masks went back on, to the end.'),
    ("d7", "At twenty-six minutes and forty-six seconds past five, Flight twelve eighty-two landed in Portland. Fourteen minutes after the plug left the aircraft."),
    ("d9", 'No evacuation was needed. Seven passengers and one flight attendant had minor injuries. No one was taken to hospital.'),
    # 5 the plug
    ("e1", "The plug was found. The four bolts never were."),
    ("e2", 'Around the bolt holes, investigators found no marks. No deformation. Paint undisturbed. The four bolts were missing before the plug ever moved.'),
    ("e4", "On the plug were parallel dark lines of dust, dirt and petroleum jelly. Flight after flight, the plug had crept upwards, by fractions of an inch. On the accident flight, it reached the point where the stops no longer held it."),
    ("e5", 'Unbolted, the right-hand plug of the same aircraft stayed put. It took two people, and more than a hundred and fifty pounds, to lift it. But vibration in flight could make the sixty-three-pound plug act as if it weighed twenty-five.'),
    ("e6", 'The small gap that grew beneath the plug, the report says, would not have been readily detectable on a routine walkaround.'),
    # 6 the factory
    ("f1", "The plug was made by Spirit AeroSystems in Malaysia, in March two thousand and twenty-three. In July, at Spirit's factory in Wichita, Kansas, it was fitted to the fuselage, and closed with all four bolts."),
    ("f2", "On the first of September, at Boeing's 737 factory in Renton, Washington, five damaged rivets were found in the frame just forward of the left plug. They had been put in by a Spirit supplier, so Spirit's people would redo them."),
    ("f3", "On the sixth, a Spirit contract mechanic stamped the rivets as replaced. Boeing's inspectors wrote that they were not. They had been, quote, just painted over."),
    ("f4", "To replace the rivets properly, someone had to get behind them. That meant opening the plug. And opening the plug meant taking out the four bolts."),
    ("f5", "Under Boeing's process, that needed a removal record: every step to put it back, and an inspector's signature at the end."),
    ("f6", "On the seventeenth of September, a note in Boeing's tracking system said exactly that."),
    ("f7", "The only door team member experienced in opening a plug was on leave. That day, and the next."),
    ("f8", "At seven the next morning, the tracker said: door is being opened by mechanic. By late that morning, the plug was open. No removal record was ever found."),
    ("f9", 'Who opened it? Of everyone who gave statements or was interviewed, no one said they knew.'),
    ("f10", "On the nineteenth, after the rivet work, the plug was closed, on the second shift, when no door team members were on duty. At about twenty to seven that evening, a photo in a text message showed it: closed. And in the three places you could see, no bolts."),
    ("f11", 'The next day, an inspector signed off the rivet job. She checked the paperwork, not the aeroplane. Nothing said the plug had ever been opened.'),
    ("f12", "On the thirty-first of October, the aircraft was delivered. After one hundred and fifty-four flights, the plug was gone."),
    # 7 why
    ("g1", "The National Transportation Safety Board published its report in June two thousand and twenty-five."),
    ("g2", "Boeing's instruction for part removals was more than fifty pages long, with more exceptions than directions. The report says it lacked clarity, conciseness, and ease of use."),
    ("g3", 'Training for rare jobs, like opening a plug, happened on the job. Unstructured. Undocumented. And many new hires had no manufacturing experience.'),
    ("g4", "The report lists the defences that failed, one after another. Until the holes lined up."),
    ("g5", "The FAA had seen problems with Boeing's removal process for years. Its oversight systems could not track them as one recurring problem."),
    ("g6", "The probable cause, in the report's own words: the in-flight separation of the left mid exit door plug, due to Boeing Commercial Airplanes' failure to provide adequate training, guidance, and oversight necessary to ensure that manufacturing personnel could consistently and correctly comply with its parts removal process."),
    ("g7", "Contributing: the FAA's ineffective compliance enforcement surveillance and audit planning activities."),
    ("g8", "The board found no fault with Alaska Airlines' maintenance, and called the crew's decision to descend and return timely and appropriate."),
    # 8 what changed
    ("h1", 'The day after, the FAA grounded one hundred and seventy-one Boeing 737-9s until their plugs were inspected. Every plug inspected had all four bolts in place.'),
    ("h2", 'Boeing and Spirit designed retention devices that stop a plug rising even without its bolts, and lanyards that keep a removed bolt hanging in sight.'),
    ("h3", 'Boeing rewrote its removal instruction. Alaska Airlines added hands-on oxygen mask training for its pilots.'),
    ("h4", "The cockpit voice recorder kept only two hours. No one pulled its circuit breaker in time, and the accident flight was recorded over. The board repeated its call for twenty-five-hour recorders."),
    ("h5", 'And the board repeated its advice: a child under two is safest in its own seat, in a child restraint.'),
    # closing
    ("i1", "A new aeroplane. Four bolts that were never put back. Two empty seats in row twenty-six."),
    ("i2", "One hundred and seventy-seven people took off from Portland that evening. All of them landed safely back in Portland."),
]

SEATS5 = ("25A", "25B", "25C", "26A", "26B")
BARRIERS = ["Less experienced workforce", "Expert on leave, no door team on shift", "Removal guide too complex", "Unstructured training",
            "No removal record", "No inspection of the closure"]

SHOTS = [
    (["n1"], 0.6, date_card("5 JANUARY 2024", "Portland, Oregon · about 17:07 Pacific time")),
    (["n2"], 0.5, climb("17:12:33 PST · CLIMBING THROUGH ABOUT 14,830 FT", upto=0.29)),
    (["n3"], 0.6, fuselage("LEFT SIDE · ROW 26", hole=True)),
    (["n4"], 0.6, masks("THE CABIN (ILLUSTRATION)")),
    (["n5"], 0.8, big_number("ON BOARD · 177 PEOPLE", "All alive", ["back on the ground 14 minutes later"], col=GREEN)),
    (["n6"], 2.0, title(SERIES, "Alaska 1282", "Boeing 737-9 · Portland · 2024")),
    ([], 2.2, chapter(1, "A new aeroplane")),
    (["a1"], 0.5, plane_card("N704AL · BOEING 737-9 (737 MAX) · 2 × CFM LEAP-1B28", "178 passenger seats")),
    (["a2"], 0.5, card("NEW FROM THE FACTORY", "Almost new", ["Delivered to Alaska Airlines 31 Oct 2023", "In service 11 Nov 2023", "510 hours · 154 cycles by 5 Jan 2024"])),
    (["a3"], 0.6, fuselage("MID EXIT DOOR PLUG · ONE ON EACH SIDE", note="about 29 in wide × 59 in high · a full-size window in it")),
    (["a4"], 0.8, plug("THE LEFT PLUG FROM INSIDE (ILLUSTRATION)", bolts=True)),
    (["a5"], 0.8, plug("THE ACCIDENT FLIGHT", bolts=False)),
    (["a6"], 0.5, bars("ON BOARD · 177 (SUM OF THE REPORT'S FIGURES)", [("Passengers", 171, LINE), ("Flight attendants", 4, AMBER), ("Pilots", 2, AMBER)], unit="")),
    ([], 2.2, chapter(2, "14,830 feet")),
    (["b2"], 0.8, climb("17:12:33 PST · CABIN ALTITUDE WARNING", upto=0.3)),
    (["b3"], 0.6, card("THE FLIGHT DECK", "A loud bang", ["Ears popped · head pushed forward", "First officer's headset blown off", "The flight deck door blew open"], col=RED)),
    (["b4"], 0.9, quote("THE PILOTS, IN INTERVIEWS (NTSB 1.1)", "\"an explosive experience\" / \"it was chaos\"", "captain / first officer")),
    (["b5"], 0.6, deck_door("THE FLIGHT DECK DOOR (ILLUSTRATION)")),
    (["b6"], 0.5, card("FLIGHT ATTENDANT D", "Hit by the door", ["Had just stood to unlock the forward lavatory", "Bruised right arm and knee", "Sat down and fought to close the door"], col=AMBER)),
    (["b7"], 0.6, masks("EVERY MASK DEPLOYED")),
    ([], 2.2, chapter(3, "Row 26")),
    (["c1"], 0.6, seat_map("ROW 26 · LEFT SIDE (ILLUSTRATION)", hole=True)),
    (["c3"], 0.8, card("PASSENGER ACCOUNTS (NTSB 1.9)", "Pulled out of the hole", ["25A: a 15-year-old's shirt pulled off his body", "Heard by others: a laptop, car keys, a phone", "27A: both shoes and his left sock"])),
    (["c4"], 0.8, quote("NTSB 1.1 · A PASSENGER, TO FLIGHT ATTENDANT D", "she thought her son (age 15) \"blew out\" of the airplane", "standing in the aisle, very upset")),
    (["c5"], 0.8, seat_map("FIVE EMPTY SEATS NEXT TO THE HOLE", hole=True, empty=SEATS5, note="amber: empty when the flight attendants arrived")),
    (["c6"], 0.6, big_number("THE BOY", "He had moved seats", ["the flight attendants learned it after landing"], col=GREEN)),
    (["c7"], 0.9, seat_map("26A AND 26B · CHECKED IN, ARRIVED LATE", hole=True, empty=("26A", "26B"), note="two passengers rebooked onto a later flight")),
    ([], 2.2, chapter(4, "Back to Portland")),
    (["d1"], 0.6, card("MEMORY ITEMS", "Masks on", ["Oxygen masks first, from memory", "Checklist card missing from its holder", "Read from the handbook instead"])),
    (["d2"], 0.6, climb("17:13:41 · PEAK 16,320 FT · 17:17:00 BELOW 10,000 FT", upto=0.51)),
    (["d4"], 0.6, card("THE INTERPHONE", "Neither side sure", ["Captain heard the attendants talk of a \"hole\"", "He called them again and again", "Flight attendant A heard only \"very faint\" audio"], col=AMBER)),
    (["d5"], 0.8, card("737 MAX OXYGEN MASK", "A loud squeal", ["Mask off: the mask microphone stays on", "Needs a TEST/RESET press to switch back", "So the masks went back on, to the end"])),
    (["d7"], 0.6, climb("17:26:46 PST · LANDED RUNWAY 28L", upto=1.0)),
    (["d9"], 0.8, big_number("INJURIES (NTSB 1.2)", "8 minor", ["7 passengers, 1 flight attendant · no one to hospital", "the three lap-held children unhurt"], col=GREEN)),
    ([], 2.2, chapter(5, "Four bolts")),
    (["e1"], 0.8, plug("RECOVERED: THE PLUG · NOT FOUND: THE FOUR BOLTS", bolts=False)),
    (["e2"], 0.6, bolt_hole("NTSB MATERIALS LABORATORY (ILLUSTRATION)")),
    (["e4"], 0.8, plug_side("STOP PIN AND STOP PAD · SECTION (ILLUSTRATION)", creep_s=7.0, rise=80, note="each dark line: a little higher")),
    (["e5"], 0.8, bars("THE PLUG'S WEIGHT", [("At 1 g", 63, LINE), ("Lowest estimate in flight", 25, AMBER), ("Force to lift the unbolted right plug", 150, RED)], unit="lb")),
    (["e6"], 0.6, gap("THE UNBOLTED RIGHT PLUG · LOWER EDGE")),
    ([], 2.2, chapter(6, "Renton, September 2023")),
    (["f1"], 0.6, timeline("THE PLUG · SPIRIT AEROSYSTEMS", [("24 Mar", "Made in Malaysia"), ("10 May", "To Wichita"), ("18 Jul", "Installed"), ("28 Jul", "Closed, 4 bolts in"), ("20 Aug", "Shipped to Boeing")])),
    (["f2"], 0.6, card("1 SEP 2023 · BOEING RENTON", "Five damaged rivets", ["In the frame forward of the left plug", "Installed by a Spirit supplier", "Spirit to redo them; Boeing to give access"], col=AMBER)),
    (["f3"], 0.8, quote("NTSB 1.11.2.1.2 · 6 SEP 2023", "\"just painted over.\"", "Boeing quality inspectors, on the rivets stamped as replaced")),
    (["f4"], 0.6, plug("TO REACH THE RIVETS: OPEN THE PLUG", bolts=False, lift=40)),
    (["f5"], 0.6, card("BOEING PROCESS", "A removal record", ["Records that an accepted installation was disturbed", "Lists every step to restore it", "Ends with a quality inspector's signoff"])),
    (["f6"], 1.0, quote("TRACKER · 17 SEP 2023 · 18:15", "\"If removal needed, a removal needs to [be] written first.\"", "a Boeing senior manager, with the door manager")),
    (["f7"], 0.5, card("18-19 SEP 2023", "The expert was away", ["The only door team member used to opening plugs", "On leave both days", "No one on duty had ever opened one"], col=AMBER)),
    (["f8"], 1.0, quote("TRACKER · 18 SEP 2023 · 07:00", "\"door is being opened by mechanic.\"", "no removal record was ever found")),
    (["f9"], 0.6, big_number("WHO OPENED IT?", "No one said", ["statements from Boeing and Spirit staff · 17 interviews"], col=AMBER)),
    (["f10"], 0.9, photo_18_39("19 SEP 2023 · SECOND SHIFT · NO DOOR TEAM ON DUTY")),
    (["f11"], 0.6, card("20 SEP 2023", "Signed off", ["The inspector checked the paperwork, not the aeroplane", "No removal record: nothing said the plug was opened", "Wall panels already back over it"], col=RED)),
    (["f12"], 0.6, timeline("N704AL", [("19 Sep 23", "Plug closed, no bolts"), ("20 Sep 23", "Signed off"), ("31 Oct 23", "Delivered"), ("11 Nov 23", "In service"), ("5 Jan 24", "Plug gone")])),
    ([], 2.2, chapter(7, "Why")),
    (["g1"], 0.5, card("NTSB · AIR-25-04", "Final report", ["Investigation DCA24MA063", "Adopted 24 June 2025", "19 new recommendations"])),
    (["g2"], 0.8, quote("NTSB FINDING 15", "lacked clarity, conciseness, and ease of use", "Boeing's 50-plus-page removal instruction, revised 11 times in 10 years")),
    (["g3"], 0.8, card("NTSB FINDINGS 16 AND 20", "Training and experience", ["On-the-job training: unstructured, undocumented", "Many new hires with no manufacturing experience", "No assessment of the risk of that change"], col=AMBER)),
    (["g4"], 1.6, barriers("THE DEFENCES THAT FAILED (NTSB 2.4.3)", BARRIERS)),
    (["g5"], 0.6, card("NTSB FINDING 23", "The regulator", ["16 compliance issues with the removal process, 2018-2023", "None in the 68 FAA audit findings at Renton, 2022-23", "Records kept only 5 years"], col=AMBER)),
    (["g6"], 1.0, quote("NTSB 3.2 · PROBABLE CAUSE", "Boeing's failure to provide adequate training, guidance, and oversight", "so staff could consistently and correctly comply with its parts removal process")),
    (["g7"], 0.8, quote("NTSB 3.2 · CONTRIBUTING", "the FAA's ineffective compliance enforcement surveillance and audit planning activities", "Federal Aviation Administration")),
    (["g8"], 0.8, card("NTSB FINDINGS 2, 6 AND 9", "The crews", ["No Alaska maintenance opened the plug", "Descend and return: \"timely and appropriate\"", "Cabin crew kept passengers safe, incl. 4 children alone"], col=GREEN)),
    ([], 2.2, chapter(8, "What changed")),
    (["h1"], 0.8, big_number("FAA EMERGENCY AD 2024-02-51 · 6 JAN 2024", "171 aircraft", ["737-9s with plugs grounded until inspected", "every plug inspected: engaged, all four bolts in"], col=LINE)),
    (["h2"], 0.8, enhancement("DESIGN ENHANCEMENT (ILLUSTRATION)")),
    (["h3"], 0.6, card("AFTERWARDS", "What changed", ["Boeing: removal instruction rewritten, training required", "Only trained staff can start a removal record", "Alaska: hands-on oxygen mask training for pilots"])),
    (["h4"], 0.8, bars("COCKPIT VOICE RECORDER", [("Kept on N704AL", 2, RED), ("Recommended by the NTSB", 25, LINE)], unit="hours", fmt="{}")),
    (["h5"], 0.8, quote("NTSB · CHILD RESTRAINT SYSTEMS", "the potential for severe injury or death exists", "for children under 2 not secured in a child restraint")),
    (["i1"], 0.6, timeline("ALASKA 1282 · PACIFIC TIME", [("17:07", "Take-off"), ("17:12:33", "Bang"), ("17:13:41", "16,320 ft"), ("17:17:00", "Below 10,000"), ("17:26:46", "Landed")])),
    (["i2"], 0.8, plane_card("N704AL", "177 on board · all safe")),
    ([], 1.5, title(SERIES, "Alaska 1282", "Boeing 737-9 · Portland · 2024")),
    ([], 5.0, sources(["NTSB report AIR-25-04 (DCA24MA063, 24 June 2025): In-Flight Separation of Left Mid Exit Door Plug, Alaska Airlines Flight 1282, Boeing 737-9, N704AL",
                       "Quotes as printed in the report. No cockpit audio survived.",
                       "Times are Pacific (PST). 177 on board: sum of the report's figures.",
                       "Drawings are illustrations, not to scale."])),
]

_AT = {k: i for i, (keys, _, _) in enumerate(SHOTS) for k in keys}

def cues(st, total):
    I = lambda k: st[_AT[k]]
    return [(sfx("cabin"), I("n1"), 0.3), (sfx("hit"), I("n2") + 2.5, 0.8), (sfx("wind"), I("n3"), 0.6), (sfx("wind"), I("n4"), 0.5), (sfx("hit"), I("n6"), 0.7),
            (sfx("cabin"), I("a1"), 0.3), (sfx("spool"), I("a6"), 0.3), (sfx("hit"), I("b2") + 0.5, 0.8), (sfx("chime"), I("b2") + 1.5, 0.5),
            (sfx("wind"), I("b3"), 0.6), (sfx("wind"), I("b7"), 0.5), (sfx("wind"), I("c1"), 0.6), (sfx("wind"), I("c5"), 0.4),
            (sfx("hit"), I("c7") + 4.0, 0.5), (sfx("chime"), I("d4"), 0.4), (sfx("hit"), I("d7") + 2.0, 0.5), (sfx("hit"), I("e1"), 0.6),
            (sfx("chime"), I("f6"), 0.4), (sfx("chime"), I("f8"), 0.4), (sfx("hit"), I("f10") + 2.5, 0.6), (sfx("hit"), I("g6"), 0.5),
            (sfx("hit"), st[-1], 0.6)]

from bbkit import shot_of
SHORTS = [{"title": "Five empty seats next to the hole", "a": shot_of(SHOTS, "c1"), "b": shot_of(SHOTS, "c5"),
           "intro": ["January twenty twenty-four. An almost new Alaska Airlines Boeing seven thirty-seven is climbing out of Portland, Oregon, with one hundred and seventy-seven people on board.",
                     "At almost fifteen thousand feet, a panel in the side of the cabin blows out."],
           "outro": "Had passengers really been lost?"}]

if __name__ == "__main__":
    render(DIR, LINES, SHOTS, cues, f"{DIR}/blackbox_11_alaska_1282.mp4", short=SHORTS)
