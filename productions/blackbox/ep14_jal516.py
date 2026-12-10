"""The Black Box Files 14: Japan Airlines Flight 516 (Airbus A350-941 JA13XJ) and Japan Coast Guard JA722A (DHC-8-315),
2 January 2024, Tokyo Haneda, runway 34R. Facts: JTSB Aircraft Accident Investigation Interim Report of 25 December 2024
(the final report was not yet published when this was made); references per fact in research/jal_516.md. Times are
Japan Standard Time as in the report. The report names no one, so the script names no one. Everyone on board the A350
survived; five of the six Coast Guard crew lost their lives: told plainly and with respect, without detail."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bbkit import *
from scenes_jal516 import approach, rear_lights, airport, radio, taps, lanes, collision, nose, doors, slide, evac_clock, japan, two_planes, memorial

DIR = "/tmp/claude-0/blackbox/ep14"
SERIES = "THE BLACK BOX FILES"

LINES = [
    ("n1", "Tokyo, Haneda Airport. The second of January, twenty twenty-four. It is dark: the sun set an hour ago, and there is no moon."),
    ("n2", "A Japan Airlines Airbus A350 is landing on runway thirty-four right. Three hundred and seventy-nine people on board."),
    ("n3", "The main wheels touch the runway. And in the landing lights, a small aircraft appears. Standing on the runway, right in front of them."),
    ("n4", "A moment later, the impact. The A350 races on down the runway, on fire. And its brakes and its steering no longer respond."),
    ("n5", "This is the story of Japan Airlines Flight five-sixteen."),
    # 1 Two flights
    ("a1", "Flight five-sixteen had left Sapporo at twenty-seven minutes past four in the afternoon, bound for Tokyo. The aircraft: an Airbus A350, two years old."),
    ("a3", "On board: three hundred and sixty-seven passengers, among them forty-two children and eight infants. Nine cabin crew. And three pilots."),
    ("a4", "A first officer in training was flying, from the right seat. The captain supervised him from the left. Behind them sat a safety pilot."),
    ("b1", "The day before, on New Year's Day, a major earthquake had struck the Noto Peninsula, on the other side of Japan."),
    ("b2", "The Japan Coast Guard sent aircraft to help. That evening, one of them, a Dash 8 turboprop with six crew, was to fly relief supplies to Niigata."),
    ("b4", "Things ran late. The supplies arrived late, and the aircraft's auxiliary power unit kept stopping. The take-off slot moved back to seventeen twenty-five."),
    ("b5", "The captain, the investigators write, wanted to hurry as much as possible. At seventeen thirty-two, in the dark, the Dash 8 began to taxi."),
    # 2 Number one
    ("c1", "In the tower, one controller handled runway thirty-four right. The plan: let Japan Airlines land, then send the Dash 8 off before the next arrival, entering the runway part-way along, from a taxiway called C five."),
    ("c3", "At seventeen forty-four and fifty-six seconds, Japan Airlines is cleared to land. Fourteen seconds later, the Dash 8 calls the same controller. It has just switched frequency. It did not hear that clearance."),
    ("c5", "The controller answers: J-A seven two two A, Tokyo Tower, good evening. Number one. Taxi to holding point C five."),
    ("c6", "Number one meant: first in line to take off. Holding point meant: stop before the runway, and wait."),
    ("c7", "The first officer reads it back correctly. The captain repeats: number one. C five. No problem."),
    ("c8", "Then the captain calls for the before take-off checklist: a checklist this crew runs once they have been cleared onto the runway."),
    ("c9", "Later, the captain told investigators what he remembered hearing: runway thirty-four right, line up and wait. You are number one. That is not on the recording."),
    ("c10", "The red stop bar lights that can mark where to stop were out of service for construction work. And in clear weather, like that night, they are normally not used."),
    ("c11", "At seventeen forty-six and thirteen seconds, the Dash 8 crosses the holding line, turns onto the runway, lines up, and stops."),
    # 3 Forty seconds
    ("d1", "It stands on the runway, about five hundred and sixty metres from its end, facing the same way as the landing traffic. For forty seconds."),
    ("d2", "In the tower, a screen of the airport's surface picks it up: the runway turns yellow. The warning stays on for sixty-eight seconds."),
    ("d3", "But it makes no sound. The controllers did not trust it: it often warned when nothing was wrong. And there were no rules or training for it."),
    ("d5", "The tower controller is watching the A350, to clear the Dash 8 the moment it passes. When a radar controller asks what is happening with Japan Airlines, the tower does not understand the question."),
    ("d7", "On the A350, the approach is stable. Below five hundred feet, the voice recorder picks up no conversation between the pilots."),
    ("d8", "What could they have seen? Investigators parked the same type of Dash 8 at night, with no moon. From behind, only three lights show: two white tail lights, and a white strobe."),
    ("d9", "In a simulator, those lights sat almost exactly in line with the row of white lights in the runway's centre line, a hundred and fifty metres past where the A350 aimed to touch down."),
    ("d10", "The automatic callouts count down the height. One hundred. Fifty. Forty. Thirty. Twenty."),
    # 4 Impact
    ("e1", "The main wheels touch down. At almost the same moment, a small aircraft appears in the landing lights, right in front of them."),
    ("e2", "The A350 is doing one hundred and twenty knots. Its nose is still in the air."),
    ("e3", "Its nose strikes the Dash 8's tail, its engines the Dash 8's wings. The airliner rides up over the smaller aircraft. A large fire breaks out."),
    ("e4", "On the Dash 8, the captain escaped through the hatch above the cockpit, badly burned, and searched for the others. He could not find them."),
    ("e5", "The five other crew members of the Dash 8 lost their lives. They had been on their way to bring help to the victims of the earthquake."),
    # 5 No brakes, no steering
    ("f1", "On the A350, the cockpit and the cabin held. But under the cockpit floor, the sensors of the brake and rudder pedals, and junctions of electrical wiring, were smashed."),
    ("f2", "The captain takes control. He brakes, but the aircraft does not slow down as it should. He steers. Nothing responds."),
    ("f3", "For about fourteen hundred metres, the A350 runs on down the runway, burning underneath. Then it drifts right, across the grass, and its nose gear digs into the ground."),
    ("f4", "Forty-seven seconds after the impact, it stops."),
    ("f5", "On the voice recorder, the captain asks: we stopped, right? The trainee: there was a small plane."),
    ("f6", "Then the recorder goes silent. Only the batteries are left. The cockpit lights, the radios, the public address and the intercom are dead."),
    ("f7", "The crew shut down both engines with the checklist. The left one stops. The right one keeps running. Nothing in the cockpit tells them."),
    # 6 Three doors
    ("g1", "The captain decides at once: evacuate. With no alarm and no public address, he shouts the order."),
    ("g2", "An A350 has eight doors. At five of them, the crew see fire outside. At the rear right, sparks are flying past as well. Those five doors stay shut."),
    ("g3", "Smoke starts to rise through the floor near the third doors. Slowly, it gets thicker."),
    ("g4", "At the front, about three minutes after the stop, the two forward doors open, and the slides inflate. Passengers start to leave."),
    ("g5", "But at the back, the flight attendants have heard nothing. They cannot leave their doors, in case someone opens one into the fire. They shout to each other across the cabin."),
    ("g6", "The smoke is now thick. With no instruction, the flight attendant at the rear left door decides on her own. She checks outside: no fire, no fuel, room for the slide. She opens it."),
    ("g7", "The aircraft is tilted forward, so the slide is steep: about forty-eight degrees, instead of thirty-four. She tells passengers: sit down and slide."),
    ("g9", "The captain walks back through the smoke, finds passengers still waiting by their seats, and sends them out. At seventeen fifty-eight, nobody is left inside. He leaves last."),
    ("g10", "About three hundred and forty people left through the front doors, twenty to thirty through the rear one. Then the fire broke into the cabin."),
    # 7 The investigation
    ("h1", "That evening, in the terminal, it was confirmed: every passenger on the A350 was safe. One had broken a rib on the steep rear slide; four had minor injuries."),
    ("h3", "In its interim report, the Japan Transport Safety Board names three things that together led to the collision. The Dash 8 crew understood they were cleared onto the runway. The tower did not notice it there. And the A350 crew did not see it until just before the impact."),
    ("h4", "At the time of this video, the final report, with the causes, has not been published."),
    ("i1", "A misunderstood instruction. A silent warning on a screen. Three white lights among the runway lights."),
    ("i2", "On the Coast Guard aircraft, five of the six crew did not come home. On the A350, three hundred and seventy-nine people got out of a burning aircraft through three doors. Everyone on board survived."),
]

SHOTS = [
    (["n1"], 0.4, approach("2 JANUARY 2024 · TOKYO HANEDA · 17:47 (ILLUSTRATION)", 1000, 700, 9.0, hud=True)),
    (["n2"], 0.3, approach("JAL 516 · A350 · RUNWAY 34R", 700, 330, 8.0, note="JAL 516 · Airbus A350 · 379 on board")),
    (["n3"], 0.4, approach("17:47:26 · TOUCHDOWN (ILLUSTRATION)", 220, 45, 7.0, reveal=True)),
    (["n4"], 0.8, collision("17:47:27 · ILLUSTRATION", imp=1.0)),
    (["n5"], 2.0, title(SERIES, "Japan Airlines 516", "Airbus A350 · Tokyo Haneda · 2024")),
    ([], 2.2, chapter(1, "Two flights")),
    (["a1"], 0.4, japan("NEW CHITOSE TO HANEDA", jal=True, run_s=6.0)),
    (["a3"], 0.5, bars("JAL 516 · 379 ON BOARD", [("Passengers (incl. 42 children, 8 infants)", 367, LINE), ("Cabin crew", 9, AMBER), ("Pilots", 3, AMBER)], unit="", fmt="{}")),
    (["a4"], 0.5, card("THE COCKPIT", "Three pilots", ["Right seat, flying: a first officer in training", "Left seat: the captain, supervising", "Observer seat: the safety pilot, watching radio and flight"])),
    (["b1"], 0.4, japan("1 JANUARY 2024 · 16:10", jal=False, quake=True)),
    (["b2"], 0.4, japan("JAPAN COAST GUARD · JA722A", jal=False, quake=True, coast=True)),
    (["b4"], 0.5, timeline("2 JANUARY · HANEDA AIR STATION", [("14:55", "Order: relief supplies to Niigata"), ("~15:55", "Supplies arrive late"), ("16:32", "Towed out: APU stops"), ("16:43", "APU stops again"), ("17:25", "New take-off slot")])),
    (["b5"], 0.6, big_number("17:32", "Taxi", ["six crew · relief supplies on board", "\"wanted to hurry as much as possible\" (JTSB)"], col=AMBER)),
    ([], 2.2, chapter(2, "Number one")),
    (["c1"], 0.6, airport("RUNWAY 34R · TAXIWAY C (ILLUSTRATION)", "taxi", run_s=12.0)),
    (["c3"], 0.6, lanes("THREE CLOCKS · JST", upto=17 * 3600 + 45 * 60 + 10)),
    (["c5", "c6"], 0.6, radio("TOWER EAST TO JA722A · 17:45:14")),
    (["c7"], 0.6, quote("CVR · 17:45:18", "To holding point C5, JA722A. Number one, thank you.", "the first officer · then the captain: \"Number one.\" \"C5.\" \"No problem.\"")),
    (["c8"], 0.6, card("17:45:25", "Before take-off checklist", ["The captain calls for it", "In this crew's procedures: done after clearance onto the runway", "17:45:41: anti-collision lights to white"], col=AMBER)),
    (["c9"], 0.8, radio("WHAT WAS SAID · WHAT WAS REMEMBERED")),
    (["c10", "c11"], 0.6, airport("17:46:13 TO 17:46:46 (ILLUSTRATION)", "enter", run_s=10.0)),
    ([], 2.2, chapter(3, "Forty seconds")),
    (["d1"], 0.6, big_number("17:46:47 TO 17:47:27", "40 seconds", ["stopped on runway 34R · about 560 m from its end"], col=AMBER)),
    (["d2", "d3"], 0.6, taps("TOKYO TOWER · RUNWAY OCCUPANCY WARNING", run_s=9.0)),
    (["d5"], 0.8, lanes("THREE CLOCKS · JST", run_s=11.0)),
    (["d7"], 0.6, approach("JAL 516 · FINAL APPROACH (ILLUSTRATION)", 1100, 750, 11.0, hud=True)),
    (["d8"], 0.8, rear_lights("DHC-8-315 FROM BEHIND · NIGHT (JTSB TEST, 29 JAN 2024)")),
    (["d9"], 0.8, approach("RUNWAY 34R · ABOUT 700 M OUT (ILLUSTRATION)", 760, 560, 14.0, labels=True)),
    (["d10"], 0.4, approach("RADIO ALTITUDE CALLOUTS (ILLUSTRATION)", 600, 170, 7.0, callouts=[(2.6, "100"), (3.7, "50"), (4.4, "40"), (5.1, "30"), (5.8, "20")])),
    ([], 2.2, chapter(4, "Impact")),
    (["e1"], 0.4, approach("17:47:26 (ILLUSTRATION)", 220, 45, 6.5, reveal=True)),
    (["e2", "e3"], 0.8, collision("17:47:27 · ILLUSTRATION, NOT TO SCALE", imp=6.0)),
    (["e4"], 0.6, card("JA722A", "The captain got out", ["Escaped through the hatch above the cockpit", "Badly burned · searched for the others", "Found by airport firefighters at 18:29"], col=AMBER)),
    (["e5"], 2.5, memorial("JA722A · JAPAN COAST GUARD")),
    ([], 2.2, chapter(5, "No brakes, no steering")),
    (["f1"], 0.8, nose("A350 NOSE · AVIONICS BAY (ILLUSTRATION)")),
    (["f2"], 0.5, card("17:47:33", "\"I have control.\"", ["Brakes: the aircraft does not slow as it should", "Steering and rudder pedals: no response"], col=RED)),
    (["f3", "f4"], 0.8, airport("RUNWAY 34R · 17:47:27 TO 17:48:14 (ILLUSTRATION)", "slide", run_s=12.0)),
    (["f5"], 0.6, quote("CVR · 17:48:15", "We stopped, right? / There was a small plane.", "the captain, then the trainee")),
    (["f6"], 0.5, card("AFTER THE STOP", "Batteries only", ["Cockpit lights out · voice recorder stops", "Radio, public address, intercom: dead", "Cabin: emergency lights only"], col=AMBER)),
    (["f7"], 0.6, doors("BOTH ENGINES SHUT DOWN? (ILLUSTRATION)", at={"2L": 99, "2R": 99, "3L": 99, "3R": 99, "4R": 99}, flow=False)),
    ([], 2.2, chapter(6, "Three doors")),
    (["g1"], 0.5, card("17:48:14 · STOPPED", "\"Evacuate!\"", ["No evacuation alarm · no public address", "The captain shouts the order to the front"], col=RED)),
    (["g2"], 0.6, doors("EIGHT DOORS (ILLUSTRATION)", at={"2L": 4.0, "2R": 4.6, "3L": 5.2, "3R": 5.8, "4R": 6.6}, flow=False)),
    (["g3"], 0.6, doors("SMOKE FROM THE FLOOR, NEAR DOORS 3", at={"2L": 0, "2R": 0, "3L": 0, "3R": 0, "4R": 0}, smoke=1.0, flow=False)),
    (["g4"], 0.6, doors("17:51:30 · L1 AND R1 OPEN", at={"2L": 0, "2R": 0, "3L": 0, "3R": 0, "4R": 0, "1L": 1.5, "1R": 1.8}, smoke=1.4)),
    (["g5"], 0.6, card("THE BACK OF THE CABIN", "No word from the front", ["Intercom dead · no instruction", "Crew stay at the doors with fire, to keep them shut", "They shout to each other across the cabin"], col=AMBER)),
    (["g6"], 0.6, doors("ABOUT 17:55 · DOOR L4", at={"2L": 0, "2R": 0, "3L": 0, "3R": 0, "4R": 0, "1L": 0, "1R": 0, "4L": 10.0}, smoke=2.0)),
    (["g7"], 0.8, slide("DOOR L4 · JTSB FIGURE 53-2")),
    (["g9"], 0.6, evac_clock("SINCE THE STOP · 17:48:14", [(0, "17:48:14", "Stopped", LINE), (196, "17:51:30", "L1 and R1 open", GREEN), (406, "~17:55", "L4 opens", GREEN), (586, "17:58", "Captain leaves, last", AMBER)], 600, run_s=9.0)),
    (["g10"], 0.8, bars("WHO LEFT WHERE (ABOUT)", [("L1 and R1, at the front", 345, GREEN), ("L4, at the back", 25, GREEN)], unit="people", fmt="~{}")),
    ([], 2.2, chapter(7, "The investigation")),
    (["h1"], 0.6, big_number("20:45 · IN THE TERMINAL", "All 367 safe", ["1 broken rib (the L4 slide) · 4 minor injuries"], col=GREEN)),
    (["h3"], 0.8, card("JTSB INTERIM REPORT · 25 DEC 2024", "Three things together", ["The Dash 8 understood it was cleared onto the runway", "The tower did not notice it there", "The A350 did not see it until just before the impact"], col=AMBER)),
    (["h4"], 0.6, card("THE INVESTIGATION", "Not finished", ["The causes come in the final report", "This video: the interim report's facts"])),
    (["i1"], 0.8, timeline("2 JANUARY 2024 · JST", [("17:45:14", "\"Holding point C5\""), ("17:46:13", "Across the line"), ("17:46:20", "Silent warning"), ("17:47:27", "Impact"), ("17:48:14", "Stopped"), ("17:58", "Last one out")])),
    (["i2"], 1.5, big_number("JAL 516", "379 out", ["through three doors · in memory of the five Coast Guard crew"], col=GREEN)),
    ([], 1.5, title(SERIES, "Japan Airlines 516", "Airbus A350 · Tokyo Haneda · 2024")),
    ([], 5.0, sources(["JTSB, Aircraft Accident Investigation Interim Report: JA722A (DHC-8-315) / JA13XJ (A350-941), Haneda, 2 January 2024, published 25 December 2024",
                       "Times: Japan Standard Time, as in the report. Quotes: as printed in its English edition.",
                       "Drawings are illustrations, not to scale."])),
]

_AT = {k: i for i, (keys, _, _) in enumerate(SHOTS) for k in keys}

def cues(st, total):
    I = lambda k: st[_AT[k]]
    return [(sfx("wind"), I("n1"), 0.3), (sfx("spool"), I("n2"), 0.3), (sfx("hit"), I("n4") + 1.2, 0.9), (sfx("wind"), I("n4") + 1.5, 0.4), (sfx("hit"), I("n5"), 0.6),
            (sfx("spool"), I("b5"), 0.4), (sfx("chime"), I("c5"), 0.4), (sfx("chime"), I("c9"), 0.3), (sfx("spool"), I("c10"), 0.3),
            (sfx("chime"), I("d2"), 0.4), (sfx("wind"), I("d7"), 0.3), (sfx("wind"), I("d10"), 0.4),
            (sfx("hit"), I("e2") + 6.2, 0.9), (sfx("wind"), I("e2") + 6.5, 0.4), (sfx("hit"), I("f3") + 8.0, 0.6), (sfx("hit"), I("f4"), 0.5),
            (sfx("cabin"), I("g1"), 0.4), (sfx("wind"), I("g3"), 0.4), (sfx("cabin"), I("g4"), 0.4), (sfx("wind"), I("g6"), 0.4), (sfx("hit"), st[-1], 0.6)]

SHORTS = [{"title": "An A350 hit a plane on the runway in Tokyo. 379 on board.", "a": shot_of(SHOTS, "g1"), "b": shot_of(SHOTS, "g6"),
           "intro": ["January twenty twenty-four, Tokyo Haneda. A Japan Airlines A350 with three hundred and seventy-nine people on board hits another aircraft as it lands.",
                     "It slides off the runway on fire, and stops in the grass. Inside, the public address and the intercom are dead."],
           "outro": "Smoke in the cabin. Five doors on fire. No way to give the order. Would everyone get out in time?"}]

if __name__ == "__main__":
    render(DIR, LINES, SHOTS, cues, f"{DIR}/blackbox_14_japan_airlines_516.mp4", short=SHORTS)
