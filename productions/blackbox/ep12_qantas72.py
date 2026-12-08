"""The Black Box Files 12: Qantas Flight 72 (Airbus A330-303 VH-QPA, 7 October 2008, 154 km west of Learmonth, WA).
Facts: ATSB Aviation Occurrence Investigation AO-2008-070 Final (December 2011): executive summary and part 1. References
per fact in research/qantas_72.md. Times are UTC as in the report; local time is UTC+8. The report names no crew, so
the script names no one. No cockpit words are quoted (none were read word for word). Avoided: individual injuries,
any claim that the naval station near Learmonth caused it (the report found it unlikely)."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bbkit import *
from scenes_qf72 import pitch_down, cabin, adirus, aoa_spikes, ecam, dips, orbits, ocean_map

DIR = "/tmp/claude-0/blackbox/ep12"
SERIES = "THE BLACK BOX FILES"

LINES = [
    ("n1", "The seventh of October, two thousand and eight. Over the Indian Ocean, off the coast of Western Australia."),
    ("n2", "Qantas Flight seventy-two, an Airbus A330 from Singapore to Perth, cruises at thirty-seven thousand feet. Three hundred and fifteen people on board."),
    ("n3", "The weather is clear. There is no turbulence. Many passengers have their seat belts open."),
    ("n4", "Then, with no warning, the aircraft pushes its own nose down. Hard. Anyone not strapped in is thrown against the ceiling."),
    ("n5", "The pilots are holding the controls. For two seconds, the aircraft does not listen."),
    ("n6", "This is the story of Qantas Flight seventy-two."),
    # 1 Singapore to Perth
    ("a1", "It left Singapore at nine thirty-two in the morning, local time. Three hundred and three passengers, nine cabin crew, and three pilots: a captain, a first officer, and a second officer for the long flight."),
    ("a2", "The aircraft was an Airbus A330. Fly by wire: the pilots' side-sticks talk to flight computers, and the computers move the control surfaces."),
    ("a3", "To fly, those computers need to know the aircraft's speed, its height, and its angle of attack: how steeply the wing meets the air."),
    ("a4", "That information comes from three identical units, called ADIRUs. Three, so that if one goes wrong, the other two can outvote it."),
    ("a5", "About three hours into the flight, the first officer went for a rest. The second officer took the right-hand seat."),
    # 2 thirty-seven thousand feet
    ("b1", "Twenty to five, U-T-C. One of the three units, ADIRU number one, starts sending wrong numbers. Not all the time. In sudden spikes."),
    ("b2", "Two seconds later, the autopilot switches itself off. The captain takes over by hand."),
    ("b3", "Then the warning screen fills up. Message after message, each with its own chime. Stall warnings. Overspeed warnings. All of them brief, and all of them false."),
    ("b4", "On the captain's screen, the speed and the height are jumping around. The first officer's screen and the backup instruments are steady. So the captain flies on those."),
    ("b5", "Not one of the messages asks for urgent action. Not one says anything is wrong with the flight controls. But the captain does not trust what he is seeing, and asks for the first officer to come back."),
    # 3 nose down
    ("c1", "Twelve forty-two, local time. The second officer is on the cabin phone, asking for the first officer. And the aircraft pitches nose down."),
    ("c2", "Abrupt, the pilots said, but smooth. Not like turbulence. Eight point four degrees nose down."),
    ("c3", "The captain pulls back on his side-stick at once. For about two seconds, nothing happens. Then the aircraft answers, and he brings it back up."),
    ("c4", "In those two seconds, it falls a hundred and fifty feet. Six hundred and ninety, before it is back at thirty-seven thousand."),
    ("c5", "In the cabin, the aircraft drops away from under anyone who is not strapped in. Minus zero point eight g at the centre of the aircraft. At the back, probably more."),
    ("c6", "People hit the ceiling, and fall. Overhead panels break. The second officer switches the seat belt signs on, and tells everyone to sit down and fasten them, now."),
    # 4 again
    ("d1", "In the cockpit, the pilots work through the messages. Switch here. Computer off and on again. The messages come back."),
    ("d2", "Twelve forty-five. A second pitch-down. Less severe this time: three and a half degrees. Again, for two seconds, the controls do not respond. Four hundred feet."),
    ("d3", "Now the messages scroll faster than they can be read. The alarms cannot be silenced. The crew later called them a significant source of distraction."),
    ("d4", "The captain tells the passengers: we have flight control problems. Stay seated, with your seat belts fastened."),
    ("d5", "He switches off the auto-thrust too, and flies the rest of the way entirely by hand, on the backup instruments."),
    # 5 Learmonth
    ("e1", "The first officer is back in his seat. They decide: land, as soon as possible. Another pitch-down could come at any moment."),
    ("e2", "The nearest airport that can take an A330 is Learmonth, a small airfield on the coast, about a hundred and fifty kilometres away."),
    ("e3", "They call a PAN: flight control computer problems, injuries on board. Then the reports from the cabin come in. Several serious injuries. They declare a MAYDAY."),
    ("e4", "By satellite phone, they call the airline's engineers in Sydney. ADIRU one, the engineers say, seems to be behind it all. But they cannot make it stop."),
    ("e5", "The GPS approach will not load. The cabin pressure has to be controlled by hand. The automatic brakes are out."),
    ("e6", "The captain loses height in wide, slow circles, carefully, in case it happens again."),
    ("e7", "At one thirty-two in the afternoon, local time, Qantas seventy-two lands at Learmonth."),
    # 6 one unit of three
    ("f1", "Twelve people were seriously injured. More than a hundred others, slightly. No one died."),
    ("f2", "At least sixty passengers had been sitting with their seat belts open. They, and anyone out of their seat, were hurt far more often, and far worse."),
    ("f3", "The Australian Transport Safety Bureau investigated for three years. Its report runs to over three hundred pages."),
    ("f4", "The unit at the centre of it was ADIRU number one. Now and then, it mixed up its own data: the value of one measurement, sent out under the label of another."),
    ("f5", "So a number that meant something else arrived at the flight computers as angle of attack. Huge. And labelled as valid."),
    ("f6", "Why the unit did this was never found. A software bug, heat, vibration, radio interference, a nearby naval transmitter: all found unlikely."),
    ("f7", "One possibility could not be ruled out: a particle from space, striking a chip inside it. There was not enough evidence either way."),
    ("f8", "The same unit had done it once before, in two thousand and six, on the same aircraft. In over a hundred and twenty-eight million hours of use, this failure was seen three times."),
    # 7 one point two seconds
    ("g1", "But one unit sending spikes should not be able to push an aircraft's nose down. That is what the other two are for."),
    ("g2", "The flight computers had a rule. If one unit's angle of attack suddenly disagrees with the others, ignore it, and hold the last good value, for one point two seconds."),
    ("g3", "It worked, almost always. But if a second spike arrived exactly one point two seconds after the first, it slipped through."),
    ("g4", "That morning, it did. The computers believed the aircraft's nose was dangerously high, and pushed it down."),
    ("g5", "In over twenty-eight million flight hours on these aircraft, it was the only known time this had moved a flight path."),
    ("g6", "The design had been reviewed, analysed, tested and simulated. None of it had found this."),
    # 8 what changed
    ("h1", "The crew's response, the bureau found, was timely and appropriate."),
    ("h2", "Airbus gave pilots a procedure for this failure, and then rewrote how its flight computers handle angle of attack and the other data from these units."),
    ("h3", "As a result, the report says, passengers, crew and operators can be confident that the same type of accident will not reoccur."),
    ("h4", "The unit's maker improved its built-in tests, to catch the failure if it ever happens in another unit."),
    ("h5", "And one lesson is for everyone who flies. When you are in your seat, keep your seat belt fastened. Even when the sign is off. Even when the sky is clear."),
    # closing
    ("i1", "One unit out of three. Two spikes, one point two seconds apart. Two seconds when the aircraft would not listen."),
    ("i2", "And a crew who flew three hundred and fifteen people, by hand, to a small airfield on the coast. Everyone on board survived."),
]

SHOTS = [
    (["n1"], 0.6, date_card("7 OCTOBER 2008", "Indian Ocean · off Western Australia")),
    (["n2"], 0.5, ocean_map("QF72 · SINGAPORE TO PERTH", progress_s=4.0)),
    (["n3"], 0.5, card("12:40 LOCAL TIME · 37,000 FT", "A calm sky", ["Fine and clear · no turbulence", "Seat belt sign off"])),
    (["n4"], 0.8, pitch_down("12:42:27 LOCAL (ILLUSTRATION)")),
    (["n5"], 0.8, big_number("THE CONTROLS", "2 seconds", ["the side-stick pulled back · no response"], col=RED)),
    (["n6"], 2.0, title(SERIES, "Qantas 72", "Airbus A330 · Singapore to Perth · 2008")),
    ([], 2.2, chapter(1, "Singapore to Perth")),
    (["a1"], 0.5, card("VH-QPA · AIRBUS A330-303", "315 on board", ["303 passengers · 9 cabin crew", "3 pilots: captain, first officer, second officer"])),
    (["a2"], 0.5, card("FLY BY WIRE", "Side-stick → computer → surfaces", ["The flight control primary computers (FCPC, 'PRIM')", "decide how the elevators move"])),
    (["a3"], 0.6, card("WHAT THE COMPUTERS NEED", "Air data", ["Airspeed · altitude", "Angle of attack: how steeply the wing meets the air"], col=AMBER)),
    (["a4"], 0.8, adirus("THREE FOR SAFETY", bad=False, label="three identical units, so two can outvote one")),
    (["a5"], 0.5, card("04:39 UTC", "A rest break", ["The first officer goes to rest", "The second officer takes the right seat"])),
    ([], 2.2, chapter(2, "37,000 feet")),
    (["b1"], 0.8, adirus("04:40:26 UTC · ADIRU 1", bad=True, label="ADIRU 1 starts sending spikes")),
    (["b2"], 0.5, card("04:40:28 UTC", "Autopilot off", ["It disconnects by itself", "The captain flies by hand"], col=AMBER)),
    (["b3"], 1.0, ecam("THE WARNING SCREEN (ECAM) · ILLUSTRATION")),
    (["b4"], 0.6, card("CAPTAIN'S DISPLAY", "Jumping numbers", ["Airspeed and altitude fluctuating", "First officer's display and standby: steady"])),
    (["b5"], 0.6, card("NONE OF THE MESSAGES", "Asked for urgent action", ["None pointed to the flight controls", "The captain calls the first officer back"])),
    ([], 2.2, chapter(3, "Nose down")),
    (["c1"], 0.8, pitch_down("12:42:27 LOCAL · FIRST PITCH-DOWN (ILLUSTRATION)")),
    (["c2"], 0.6, big_number("MAXIMUM", "8.4° nose down", ["\"very abrupt, but smooth\" · not turbulence"], col=RED)),
    (["c3"], 0.6, big_number("SIDE-STICK BACK", "≈ 2 s", ["before the aircraft responds"], col=AMBER)),
    (["c4"], 0.8, dips("ALTITUDE (ILLUSTRATION)", first=True)),
    (["c5", "c6"], 1.0, cabin("THE CABIN (ILLUSTRATION)")),
    ([], 2.2, chapter(4, "Again")),
    (["d1"], 0.8, ecam("CHECKLISTS THAT DO NOT HELP")),
    (["d2"], 0.8, dips("12:45:08 LOCAL · SECOND PITCH-DOWN", first=False)),
    (["d3"], 0.8, ecam("SCROLLING · ALARMS THAT COULD NOT BE SILENCED")),
    (["d4"], 0.6, card("12:46 LOCAL · PA", "\"Remain seated\"", ["Flight control problems", "Seat belts fastened"])),
    (["d5"], 0.6, card("FOR THE REST OF THE FLIGHT", "By hand", ["No autopilot · no auto-thrust", "Standby instruments · trim by hand"], col=AMBER)),
    ([], 2.2, chapter(5, "Learmonth")),
    (["e1"], 0.5, card("12:47 LOCAL", "Land as soon as possible", ["Another pitch-down could come", "The first officer is back"])),
    (["e2"], 0.8, ocean_map("THE NEAREST SUITABLE AIRPORT", progress_s=0.1)),
    (["e3"], 0.6, timeline("THE CALLS · UTC", [("04:49:05", "PAN"), ("04:54:25", "MAYDAY"), ("04:56:05", "Satellite phone to Sydney")])),
    (["e4"], 0.6, adirus("THE ENGINEERS IN SYDNEY", bad=True, label="\"ADIRU 1\" is common to the faults")),
    (["e5"], 0.6, card("ON THE WAY DOWN", "More faults", ["No GPS approach", "Cabin pressure by hand", "No autobrake"], col=AMBER)),
    (["e6"], 1.0, orbits("DESCENT TO LEARMONTH (ILLUSTRATION)")),
    (["e7"], 0.8, big_number("13:32 LOCAL · RUNWAY 36", "Learmonth", ["on the ground"], col=GREEN)),
    ([], 2.2, chapter(6, "One unit of three")),
    (["f1"], 0.8, bars("INJURIES · 315 ON BOARD (ATSB 1.2)", [("Serious", 12, RED), ("Minor", 107, AMBER), ("None / unknown", 196, GREEN)], unit="people", fmt="{}")),
    (["f2"], 0.8, cabin("SEAT BELTS")),
    (["f3"], 0.5, card("ATSB AO-2008-070", "Three years", ["Final report: December 2011", "313 pages"])),
    (["f4", "f5"], 0.8, adirus("THE DATA-SPIKE FAILURE (ILLUSTRATION)", bad=True, label="one value, sent under another's label")),
    (["f6"], 0.6, card("WHY? (ATSB)", "Found unlikely", ["Software bug · corruption · hardware fault", "Heat or vibration · interference · the naval station"])),
    (["f7"], 0.6, card("NOT RULED OUT", "A particle from space", ["A single event effect on a chip", "Insufficient evidence either way"], col=AMBER)),
    (["f8"], 0.6, big_number("SEEN IN 128 MILLION UNIT HOURS", "3 times", ["2006 and 2008 on this aircraft · Dec 2008 on another"], col=AMBER)),
    ([], 2.2, chapter(7, "1.2 seconds")),
    (["g1"], 0.6, adirus("TWO SHOULD OUTVOTE ONE", bad=True, label="so how did one unit get through?")),
    (["g2", "g3"], 1.2, aoa_spikes("THE COMPUTERS' RULE (ILLUSTRATION)")),
    (["g4"], 0.6, card("12:42 LOCAL", "Nose down", ["The computers saw a dangerous angle of attack", "and pitched the aircraft down"], col=RED)),
    (["g5"], 0.6, big_number("A330 / A340", "28 million hours", ["the only known time it moved a flight path"])),
    (["g6"], 0.6, card("1991-1992", "Designed with care", ["Peer reviews · safety assessment", "Tests and simulations · none found it"])),
    ([], 2.2, chapter(8, "What changed")),
    (["h1"], 0.6, quote("ATSB · EXECUTIVE SUMMARY", "The flight crew's responses to the emergency were timely and appropriate.", "AO-2008-070 Final")),
    (["h2"], 0.6, card("AIRBUS", "A new rule", ["First: a crew procedure for this failure", "Then: redesigned processing of angle of attack and other ADIRU data"], col=GREEN)),
    (["h3"], 0.8, quote("ATSB · EXECUTIVE SUMMARY", "passengers, crew and operators can be confident that the same type of accident will not reoccur.", "AO-2008-070 Final")),
    (["h4"], 0.5, card("THE UNIT'S MAKER", "Better self-tests", ["Built-in tests modified", "to catch the failure in another unit"])),
    (["h5"], 1.0, cabin("FOR EVERYONE WHO FLIES")),
    (["i1"], 0.6, timeline("QF72 · UTC", [("04:40:26", "ADIRU 1 spikes"), ("04:42:27", "1st pitch-down"), ("04:45:08", "2nd pitch-down"), ("04:54:25", "MAYDAY"), ("05:32", "Learmonth")])),
    (["i2"], 0.8, big_number("315 PEOPLE", "All survived", ["12 seriously injured · no one died"], col=GREEN)),
    ([], 1.5, title(SERIES, "Qantas 72", "Airbus A330 · Singapore to Perth · 2008")),
    ([], 5.0, sources(["Australian Transport Safety Bureau, Aviation Occurrence Investigation AO-2008-070 Final: In-flight upset, 154 km west of Learmonth, WA, 7 October 2008, VH-QPA, Airbus A330-303 (December 2011)",
                       "Times: UTC as in the report; local time is UTC + 8.",
                       "Drawings are illustrations, not to scale."])),
]

_AT = {k: i for i, (keys, _, _) in enumerate(SHOTS) for k in keys}

def cues(st, total):
    I = lambda k: st[_AT[k]]
    return [(sfx("cabin"), I("n1"), 0.3), (sfx("hit"), I("n4") + 1.0, 0.8), (sfx("hit"), I("n6"), 0.7),
            (sfx("chime"), I("b2"), 0.5), (sfx("chime"), I("b3"), 0.5), (sfx("chime"), I("b3") + 2.0, 0.5), (sfx("chime"), I("b3") + 4.0, 0.5),
            (sfx("hit"), I("c1") + 2.0, 0.9), (sfx("cabin"), I("c5"), 0.4), (sfx("chime"), I("d1"), 0.4),
            (sfx("hit"), I("d2") + 1.0, 0.7), (sfx("chime"), I("d3"), 0.5), (sfx("chime"), I("d3") + 1.5, 0.5),
            (sfx("wind"), I("e6"), 0.4), (sfx("spool"), I("e7"), 0.4), (sfx("hit"), I("g4"), 0.6), (sfx("hit"), st[-1], 0.6)]

from bbkit import shot_of
SHORTS = [{"title": "The plane pushed its own nose down.", "a": shot_of(SHOTS, "c1"), "b": shot_of(SHOTS, "c4"),
           "intro": ["October two thousand and eight. A Qantas Airbus A330 with three hundred and fifteen people on board cruises at thirty-seven thousand feet, in a clear sky.",
                     "Then its own flight computers push the nose down."],
           "outro": "The computers had done it once. Would they do it again, before the crew could land?"}]

if __name__ == "__main__":
    render(DIR, LINES, SHOTS, cues, f"{DIR}/blackbox_12_qantas_72.mp4", short=SHORTS)
