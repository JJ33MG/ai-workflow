"""The Black Box Files 15: Air Canada Flight 759 (Airbus A320-211 C-FKCK), 7 July 2017, San Francisco: cleared to land on
runway 28R, lined up with parallel taxiway C, where four airliners waited to take off. Facts: NTSB Aircraft Incident
Report NTSB/AIR-18/01 (adopted 25 September 2018); references per fact in research/air_canada_759.md. Times are
Pacific daylight time as in the report. The report names no one, so the script names no one. Nobody was hurt.
Made on 10 Dec 2026 instead of Air France 66, whose BEA report could not be reached from this session."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bbkit import *
from scenes_ac759 import night_view, sfo_map, atis, release, radnav, body_clock, radio, profile, closeup, assc, cvr_loop, route, GREEN_LT, CYAN

DIR = "/tmp/claude-0/blackbox/ep15"
SERIES = "THE BLACK BOX FILES"

LINES = [
    ("n1", "San Francisco, just before midnight. An Air Canada Airbus A320, with a hundred and forty people on board, is cleared to land on runway two eight right."),
    ("n2", "Ahead of the pilots, a straight line of lights. They are lined up with it. But it is not the runway."),
    ("n3", "It is a taxiway. And on it, four airliners are waiting to take off, full of passengers."),
    ("n4", "This is the story of Air Canada Flight seven fifty-nine."),
    # 1 A late flight
    ("a1", "Seventh of July, twenty seventeen. Flight seven fifty-nine is due to fly from Toronto to San Francisco that evening. But the aircraft arrives late, and it pushes back half an hour behind schedule."),
    ("a2", "The captain, fifty-six, with about twenty thousand flying hours, is a reserve pilot, called in that day. The first officer, forty-two, has about ten thousand. They have never flown together before."),
    ("a3", "In their papers is a notice: at San Francisco, runway two eight left closes at eleven that night, for construction work. The captain later said they did not give it much weight: they expected to land before then."),
    ("a4", "In fact, the flight had been planned to land at three minutes past eleven. Three minutes after the closure. And now it was running about fifty minutes late."),
    ("a5", "Midway across the continent, they fly through thunderstorms. Just after, both pilots start to feel tired."),
    # 2 A dark runway
    ("b1", "San Francisco has two parallel runways for landing to the west: two eight left, and two eight right. On the right side of two eight right runs a long taxiway, called C."),
    ("b2", "That night, two eight left is closed. Its lights are switched off. Twenty-eight portable light plants stand around the construction work, and a flashing white X marks each end."),
    ("b3", "The captain had been to San Francisco many times. He had never seen two eight left dark."),
    ("b4", "Before the descent, the crew prints the airport's latest information. Fourteen lines, all capitals, all in the same type. The closure is there: at the end of line eight, and the start of line nine. Both pilots remember reading it. Neither remembers that line."),
    ("b6", "And one more step is missed. This approach asks the pilots to tune the instrument landing system by hand, as a backup that shows the runway's centre line. It was the only approach in Air Canada's A320 database that needed it."),
    ("b7", "The first officer does not enter the frequency. The captain does not check it. Without it, nothing in the cockpit will show them they are off to one side."),
    # 3 Lined up
    ("c1", "At eleven fifty-one, the tower clears Air Canada seven fifty-nine to land on runway two eight right."),
    ("c2", "In San Francisco it is almost midnight. On the crew's Toronto body clock, it is almost three in the morning. The captain has been awake for more than nineteen hours."),
    ("c3", "The captain flies by hand. At about eleven hundred feet, three and a half nautical miles out, the approach calls for a fourteen-degree turn to the right, onto the final line. He makes the turn. And lines up with taxiway C."),
    ("c4", "The first officer is looking down, inside the cockpit, setting the missed approach and the runway heading. He has trouble finding the heading on the chart."),
    ("c5", "Outside, the picture fits what the captain expects. Two lines of lights. The right-hand one must be two eight right. And on it, a straight row of lights, like a centre line: the lights of four airliners, waiting nose to tail on taxiway C."),
    ("c6", "The taxiway's lights were green, not white. But in the dark, the row of aircraft lights looked like a runway. The crew that landed four minutes earlier had wondered too."),
    ("c7", "Still, something bothers the captain: there seem to be lights on the runway. He asks the first officer to check with the tower."),
    # 4 Where is that guy going?
    ("d1", "Three hundred feet above the bay. The first officer calls the tower: we see some lights on the runway there, across the runway. Can you confirm we're cleared to land?"),
    ("d2", "The controller checks the runway and his screens. Confirmed cleared to land runway two eight right. There's no one on runway two eight right but you."),
    ("d3", "He was right: there was no one on runway two eight right. The airliners were on the taxiway. And that is where Air Canada was heading."),
    ("d4", "In the tower that night, one controller was working every position alone. On his display, the Air Canada tag sat just right of the runway centre line: normal for this approach. The system had no alert for a plane lined up with a taxiway."),
    ("d5", "On the ground, the captain of the first airliner in line, United Flight one, a Boeing seven eight seven, has seen the landing lights coming straight at him. He expected them to turn toward the runway. They don't."),
    ("d5b", "On the tower frequency: where is that guy going? Then: he's on the taxiway."),
    ("d6", "The Air Canada jet crosses the seawall at a hundred and fifty feet, and passes over United one at about one hundred feet."),
    ("d7", "The crew of the second airliner, a Philippine Airlines A340, switch on their lights, so that the pilots above will see them."),
    # 5 Sixty feet
    ("e1", "In the A320, things were not adding up, the captain said later. At eighty-nine feet, he pushes the thrust levers forward. Go around. At the same moment, the first officer calls for it too."),
    ("e2", "But an airliner does not climb at once. For three more seconds it sinks, and flies on about seven hundred feet. Its lowest point: about sixty feet above the ground. Right over the Philippine Airlines A340."),
    ("e3", "The A340 stands fifty-five feet tall. From an airport security camera, investigators measured the gap between the Air Canada fuselage and the top of its tail: about thirteen and a half feet. Somewhere between ten and twenty."),
    ("e4", "Then the A320 climbs. A second later, the tower calls: go around. It passes over the third airliner at two hundred feet, the fourth at two hundred and fifty."),
    ("e5", "Neither Air Canada pilot saw any aircraft on the taxiway."),
    ("e6", "On the second approach, the first officer asks whether they should set the landing system frequency. The captain agrees. At eleven minutes past midnight, Air Canada seven fifty-nine lands on runway two eight right."),
    # 6 The missing recording
    ("f1", "The crew did not report what happened until the next day. The captain said he was very tired, and it was very late. They believed they had gone around at about four hundred feet."),
    ("f2", "The aircraft kept flying. Its cockpit voice recorder keeps only the last two hours. By the time senior Air Canada officials understood how serious the night had been, the jet had flown about forty more hours. The voices from that approach were gone."),
    ("f3", "One member of the safety board wrote: over one thousand people were at imminent risk of serious injury or death."),
    # 7 What changed
    ("g1", "In September twenty eighteen, the National Transportation Safety Board published its report."),
    ("g2", "The probable cause: the crew mistook taxiway C for the runway, because they were not aware the parallel runway was closed. Contributing: the missing backup frequency, expectation, fatigue, breakdowns in teamwork in the cockpit, and the way Air Canada presented the approach and the notices."),
    ("g3", "The board asked Honeywell to run the flight through a cockpit warning system the A320 did not have. At two hundred and thirty-five feet, it would have called: caution, taxiway. Before the tower had even answered."),
    ("g4", "Among the board's seven recommendations: cockpit warnings when an aircraft is not lined up with a runway, tower alerts for an aircraft heading for a taxiway, closed-runway markers that pilots will notice, and in Canada, fatigue rules for pilots on reserve."),
    ("g5", "Air Canada changed this approach, so that crews follow electronic guidance to the centre line, and trained its pilots on San Francisco. And the tower was told to turn the approach lights up a step whenever the parallel runway is closed."),
    ("i1", "A closed runway. A line missed in fourteen. A frequency never entered. And four rows of lights that looked like a runway."),
    ("i2", "Sixty feet above the ground, a hundred and forty people on board, and four airliners full of people below. The go-around came just in time. Nobody was hurt."),
]

SHOTS = [
    (["n1"], 0.4, night_view("7 JULY 2017 · SAN FRANCISCO · 23:56 (ILLUSTRATION)", -9000, -4500, 560, 310, 12.8, clock=(55 * 60 + 25, 1.0), note="Air Canada 759 · Airbus A320 · 140 on board")),
    (["n2"], 0.3, night_view("LINED UP WITH THE LIGHTS (ILLUSTRATION)", -4500, -2500, 310, 220, 7.0, labels=False, note="cleared to land on runway 28R")),
    (["n3"], 0.6, night_view("TAXIWAY C (ILLUSTRATION)", -2500, -800, 220, 160, 7.0, labels=True)),
    (["n4"], 2.0, title(SERIES, "Air Canada 759", "Airbus A320 · San Francisco · 2017")),
    ([], 2.2, chapter(1, "A late flight")),
    (["a1"], 0.4, route("TORONTO TO SAN FRANCISCO · 7 JULY 2017", run_s=12.0)),
    (["a2"], 0.5, card("THE COCKPIT", "Two pilots, first time together", ["Captain, 56: about 20,000 hours · a reserve pilot, called in that day", "First officer, 42: about 10,000 hours", "The captain flies; the first officer monitors"])),
    (["a3"], 0.5, release("FLIGHT RELEASE · NOTAM")),
    (["a4"], 0.5, big_number("PLANNED LANDING 23:03", "+3 minutes", ["after the closure of runway 28L at 23:00", "and now about 50 minutes late"], col=AMBER)),
    (["a5"], 0.5, route("ABOUT 21:45 PDT", run_s=1.0)),
    ([], 2.2, chapter(2, "A dark runway")),
    (["b1"], 0.5, sfo_map("SAN FRANCISCO INTERNATIONAL · FROM ABOVE", "queue", run_s=6.0)),
    (["b2", "b3"], 0.6, sfo_map("RUNWAY 28L · CLOSED FROM 23:00", "closed")),
    (["b4"], 0.6, atis("ATIS QUEBEC · ACARS PRINTOUT · 23:21", run_s=4.0, mark_at=9.0)),
    (["b6", "b7"], 0.6, radnav("MCDU · RADIO NAV PAGE (ILLUSTRATION)")),
    ([], 2.2, chapter(3, "Lined up")),
    (["c1"], 0.4, card("23:51:11", "\"Cleared to land, runway 28R\"", ["11.5 nm out · 3,500 ft", "Gear down 23:52:46 · autopilot off 23:53:28"], col=PAPER)),
    (["c2"], 0.5, body_clock("FATIGUE · NTSB 2.3.3")),
    (["c3"], 0.6, sfo_map("23:54:28 · THE FINAL TURN (ILLUSTRATION)", "turn", run_s=10.0)),
    (["c4"], 0.5, card("THE FIRST OFFICER", "Head down", ["Setting the missed approach altitude and heading", "Setting the runway heading the captain asked for", "Hard to find on the chart · set at 23:55:00"], col=AMBER)),
    (["c5"], 0.6, night_view("WHAT THE CAPTAIN EXPECTED (ILLUSTRATION)", -5000, -4200, 330, 300, 12.0, labels=True)),
    (["c6"], 0.5, card("4 MINUTES EARLIER · DELTA 521", "They wondered too", ["Lights on taxiway C looked like a runway's", "They checked their electronic guidance", "And saw the painted \"28R\" at about 300 ft"])),
    (["c7"], 0.4, night_view("\"LIGHTS ON THE RUNWAY\" (ILLUSTRATION)", -4600, -4050, 320, 300, 7.0)),
    ([], 2.2, chapter(4, "Where is that guy going?")),
    (["d4"], 0.6, assc("SFO TOWER · AIRPORT SURFACE DISPLAY", run_s=9.0)),
    (["d1"], 0.3, radio("TOWER FREQUENCY · 23:55:45", [(3.5, "AIR CANADA 759", "23:55:45 · 300 ft", "Just want to confirm, this is Air Canada seven five nine, we see some lights on the runway there, across the runway. Can you confirm we're cleared to land?", AMBER)])),
    (["d2"], 1.0, radio("TOWER FREQUENCY · 23:55:52", [(0.0, "AIR CANADA 759", "23:55:45 · 300 ft", "Just want to confirm, this is Air Canada seven five nine, we see some lights on the runway there, across the runway. Can you confirm we're cleared to land?", AMBER),
                                                        (3.2, "TOWER", "23:55:52 · 200 ft", "Air Canada seven five nine confirmed cleared to land runway two eight right. There's no one on runway two eight right but you.", LINE)])),
    (["d3"], 0.5, sfo_map("23:55:52 (ILLUSTRATION)", "track", run_s=60.0, r_from=-2300)),
    (["d5"], 0.4, sfo_map("TAXIWAY C · UNITED 1 FIRST IN LINE", "queue", run_s=6.0)),
    (["d5b"], 1.2, radio("TOWER FREQUENCY · 23:55:59", [(1.5, "UNITED 1 · BOEING 787", "23:55:59", "Where is that guy going?", GREEN_LT), (3.9, "UNITED 1", "23:56:03", "He's on the taxiway.", GREEN_LT)])),
    (["d6", "d7"], 0.6, night_view("23:56:03 · OVER UNITED 1 (ILLUSTRATION)", -900, 600, 160, 96, 17.0, pal_at=12.0, xshow=True)),
    ([], 2.2, chapter(5, "Sixty feet")),
    (["e1"], 0.5, night_view("23:56:05 · GO-AROUND (ILLUSTRATION)", 700, 1150, 92, 64, 12.0, pal_at=0.0, climb_at=6.0)),
    (["e2"], 0.5, profile("THE LAST 7,500 FT · NTSB TABLE 1", run_s=10.0)),
    (["e3"], 0.8, closeup("PAL115 · AIRBUS A340 · NTSB FIGURE 8", run_s=15.0)),
    (["e4"], 0.6, profile("23:56:08 TO 23:56:12", still=True)),
    (["e5"], 0.6, big_number("BOTH PILOTS, TO INVESTIGATORS", "0 aircraft seen", ["on the taxiway below them"], col=AMBER)),
    (["e6"], 0.6, card("SECOND APPROACH", "ILS frequency set", ["The first officer asks · the captain agrees", "Landed on runway 28R at about 00:11, 8 July"], col=GREEN)),
    ([], 2.2, chapter(6, "The missing recording")),
    (["f1"], 0.5, card("THE NEXT DAY", "\"Very tired\" · \"very late\"", ["The crew reported it the next day", "They thought the go-around began at about 400 ft", "The NTSB was told on 9 July"], col=AMBER)),
    (["f2"], 0.6, cvr_loop("COCKPIT VOICE RECORDER · 2-HOUR LOOP", run_s=14.0)),
    (["f3"], 1.0, quote("NTSB · MEMBER STATEMENT, 4 OCT 2018", "Over 1000 people were at imminent risk of serious injury or death.", "Member Earl F. Weener, concurring statement")),
    ([], 2.2, chapter(7, "What changed")),
    (["g1"], 0.4, big_number("NTSB/AIR-18/01", "25 Sept 2018", ["Aircraft Incident Report: Taxiway Overflight"], col=PAPER)),
    (["g2"], 0.6, card("PROBABLE CAUSE", "Taxiway C taken for the runway", ["Unaware the parallel runway 28L was closed", "Contributing: no backup ILS, expectation, fatigue", "Cockpit teamwork breakdowns; how charts and notices were shown"], col=AMBER)),
    (["g3"], 0.6, profile("HONEYWELL SIMULATION FOR THE NTSB", still=True, egpws=True)),
    (["g4"], 0.6, card("7 RECOMMENDATIONS · A-18-23 TO A-18-29", "To the FAA and Transport Canada", ["Cockpit alert: not lined up with a runway", "Tower alert: an aircraft heading for a taxiway", "Closed-runway markers pilots will notice", "Clearer notices · fatigue rules for reserve pilots"])),
    (["g5"], 0.6, card("AFTERWARDS", "Changes", ["Air Canada: electronic guidance to the centre line at SFO", "Air Canada: SFO training · notes on digital releases", "SFO tower: approach lights up a step if 28L is closed"], col=GREEN)),
    (["i1"], 0.8, timeline("7 JULY 2017 · PDT", [("23:00", "28L closes"), ("23:21", "ATIS: line 8"), ("23:54:28", "Turn onto C"), ("23:55:45", "\"Lights on the runway\""), ("23:56:05", "Go-around, 89 ft"), ("00:11", "Lands on 28R")])),
    (["i2"], 1.5, big_number("AIR CANADA 759", "60 feet", ["140 on board · four airliners below · nobody hurt"], col=GREEN)),
    ([], 1.5, title(SERIES, "Air Canada 759", "Airbus A320 · San Francisco · 2017")),
    ([], 5.0, sources(["NTSB/AIR-18/01, Taxiway Overflight, Air Canada Flight 759, A320-211 C-FKCK, San Francisco, 7 July 2017 (adopted 25 Sept 2018)",
                       "Times: Pacific daylight time, as in the report. Quotes: as printed in the report.",
                       "Drawings are illustrations; distances across the airfield are not to scale."])),
]

_AT = {k: i for i, (keys, _, _) in enumerate(SHOTS) for k in keys}

def cues(st, total):
    I = lambda k: st[_AT[k]]
    return [(sfx("wind"), I("n1"), 0.3), (sfx("spool"), I("n2"), 0.3), (sfx("hit"), I("n3") + 0.4, 0.6), (sfx("hit"), I("n4"), 0.6),
            (sfx("spool"), I("a1"), 0.3), (sfx("wind"), I("a5"), 0.4), (sfx("chime"), I("b4"), 0.4), (sfx("chime"), I("b6"), 0.3),
            (sfx("chime"), I("c1"), 0.4), (sfx("wind"), I("c3"), 0.3), (sfx("wind"), I("c7"), 0.3),
            (sfx("chime"), I("d1") + 3.5, 0.4), (sfx("chime"), I("d2") + 3.2, 0.4), (sfx("chime"), I("d5b") + 1.5, 0.5), (sfx("wind"), I("d6"), 0.4),
            (sfx("spool"), I("e1") + 2.6, 0.6), (sfx("wind"), I("e1"), 0.4), (sfx("hit"), I("e3") + 3.8, 0.6),
            (sfx("cabin"), I("e6"), 0.3), (sfx("hit"), I("f3"), 0.5), (sfx("hit"), st[-1], 0.6)]

SHORTS = [{"title": "Lined up with a taxiway full of jets. 140 on board.", "a": shot_of(SHOTS, "d1"), "b": shot_of(SHOTS, "d6"),
           "intro": ["July twenty seventeen, just before midnight, San Francisco. An Air Canada A320 with a hundred and forty people on board is cleared to land.",
                     "But the pilots have lined up with the taxiway next to the runway. Four airliners are waiting on it, full of passengers."],
           "outro": "A hundred feet above the first jet, and still coming down. Would they see it in time?"}]

if __name__ == "__main__":
    render(DIR, LINES, SHOTS, cues, f"{DIR}/blackbox_15_air_canada_759.mp4", short=SHORTS)
