"""The Black Box Files 9: Air France Flight 358 (Airbus A340-313 F-GLZQ, 2 August 2005, Toronto Pearson).
Facts: Transportation Safety Board of Canada, Aviation Investigation Report A05H0002, "Runway Overrun and Fire, Air France
Airbus A340-313 F-GLZQ, Toronto/Lester B. Pearson International Airport, Ontario, 02 August 2005" (released 12 Dec 2007):
https://www.tsb.gc.ca/eng/rapports-reports/aviation/2005/a05h0002/a05h0002.html
References per fact are in research/air_france_358.md (whole report read). The report prints no cockpit dialogue, so the
script has none; the PA lines are verbatim from the report. Times are Toronto local (EDT, UTC-4). The report names no one.
Avoided (not supported by the report): "evacuated in 90 seconds", lightning hitting the aircraft, windshear, the airport
being closed, "300 m past the runway", "only minor injuries", "all slides worked"."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bbkit import *
from scenes_af358 import storm, overrun, exits, ravine_fire, RAIN

DIR = "/tmp/claude-0/blackbox/ep09"
TAG = "AIR FRANCE 358 · 2 AUGUST 2005"
SERIES = "THE BLACK BOX FILES"

# L1 L2 L3 L4 / R1 R2 R3 R4 (TSB 1.15.4-1.15.5)
DOORS = ["used", "jump", "no", "no", "used", "used", "jump", "used"]

LINES = [
    ("n1", "Tuesday the second of August, two thousand and five. Toronto. Two minutes past four in the afternoon. A thunderstorm over the airport."),
    ("n2", "Air France Flight three five eight, an Airbus A340 from Paris, comes in to land in heavy rain. Three hundred and nine people on board."),
    ("n3", "It touches down far along the runway. It cannot stop. At about eighty knots, it runs off the end, and down into a ravine."),
    ("n4", "Fire breaks out on the left side. Smoke fills the cabin."),
    ("n5", "In a little more than two minutes, every one of the three hundred and nine people is out."),
    ("n6", "This is the story of Air France Flight three five eight."),
    # 1 the flight
    ("a1", "The aircraft was an Airbus A340, three hundred series, registration Foxtrot Golf Lima Zulu Quebec. Four engines. Built in nineteen ninety-nine."),
    ("a2", "On board: two hundred and ninety-seven passengers, among them eight children and three infants. Twelve crew: two pilots, and ten cabin crew."),
    ("a3", "The captain had more than fifteen thousand flying hours. The first officer, who would fly the landing, had started at Air France in the cabin, as a flight attendant, and had become a chief purser before he became a pilot."),
    ("a4", "Thunderstorms were forecast for Toronto. So in Paris, they loaded three extra tonnes of fuel, for twenty-three more minutes of holding."),
    ("a5", "They took off from Charles de Gaulle at five to two in the afternoon, Paris time."),
    # 2 the storm
    ("b1", "Over Toronto, a line of thunderstorms built up through the afternoon. Tops to forty-four thousand feet."),
    ("b2", "Lightning hit the airport's own equipment. The landing system for one runway went out. Then the glide slope of another. Then the wind display in the tower."),
    ("b3", "The airport put out a lightning red alert. Ground crews came off the apron. The report is clear about what that meant: a red alert is not an airport closure. Aircraft kept landing."),
    ("b4", "Other aircraft landed on runway two four left nine, six, four and two minutes before Flight three five eight."),
    ("b5", "Four minutes before landing, the crew were told: braking action poor. The tower's wind instruments out. Lightning all around the airport."),
    ("b6", "Runway two four left was the shortest at the airport. Nine thousand feet. Two thousand seven hundred and forty-three metres. It was not grooved. And it was disappearing under the rain."),
    # 3 the landing
    ("c1", "At about three hundred feet, the wind turned. What had been a crosswind became a tailwind of about ten knots."),
    ("c2", "The first officer had added thrust when the speed dropped. With the tailwind, the aircraft drifted above the glide path. It crossed the runway threshold about forty feet too high."),
    ("c3", "Then the rain. More than a millimetre and a half per minute. Through the windscreen, the runway almost disappeared. Five seconds before touchdown, nine lightning strikes hit the ground off the end of the runway, within about one second."),
    ("c4", "Near the threshold, the crew believed a go-around was no longer possible. There were thunderstorms on the go-around path too. They continued."),
    ("c5", "At one minute past four, Flight three five eight touched down. About three thousand eight hundred feet down a nine-thousand-foot runway. About five thousand one hundred feet left to stop."),
    ("c6", "Maximum braking. But the thrust reversers came late. Idle reverse, twelve point eight seconds after touchdown. Full reverse, sixteen point four. The flight manual assumes five."),
    ("c7", "Airbus later calculated what that landing would have needed: more than six thousand six hundred feet. There were five thousand one hundred."),
    ("c8", "Twenty-six seconds after touchdown, at about eighty knots, Flight three five eight ran off the end of runway two four left."),
    # 4 the ravine
    ("d1", "It crossed a grass slope, a road, and knocked down an approach light tower. Then it went down into the ravine of Etobicoke Creek."),
    ("d2", "It was bounced violently, with at least three heavy impacts. The captain's seat broke loose."),
    ("d3", "It stopped. Outside, on the left, there was already fire. Fuel had started leaking after the aircraft crossed the road."),
    ("d4", "In the cabin, the chief purser did not yet know about the fire. He made the first announcement."),
    ("d5", "Seconds later, from the back of the aircraft, another voice."),
    ("d6", "The captain pressed the evacuation signal. Nothing happened. After three announcements, the public address system died."),
    # 5 eight doors
    ("e1", "The A340 has eight doors. Each with a slide. That afternoon, they did not all work."),
    ("e2", "Door L2 had opened by itself, while the aircraft was still moving. Its slide never came out. At least sixteen passengers jumped from it, three metres to the ground."),
    ("e3", "Doors L3 and L4 could not be used. The fire was there. At R3 the slide was torn and deflated. At L1, it was half inflated and folded in two."),
    ("e4", "So the cabin crew sent people to the other side. About two thirds of all passengers left through one door: R4 at the back. Two crew had to push it open together."),
    ("e5", "The crew shouted: leave your luggage. Even so, about half of the passengers who answered the safety board's survey tried to take their bags."),
    ("e6", "Outside, in the pouring rain, people climbed the side of the ravine. One passenger with a broken leg was carried up on a board."),
    ("e7", "The first officer went back through the smoke with a flashlight, searching the cabin and every toilet. Then he jumped from a half-inflated slide. He was the last person out."),
    # 6 the fire
    ("f1", "The airport firefighters had watched the landing from their station. They were already on their way. The first truck was there within a minute of the alarm."),
    ("f2", "The rain diluted their foam. The nearest hydrants were a kilometre away. Inside the wreck, oxygen bottles exploded. One bottle top was found eighty-four metres away, across the creek."),
    ("f3", "There was no fire in the cabin during the evacuation. The fuselage was engulfed shortly after it was empty. The aircraft burned."),
    ("f4", "Twelve people were seriously injured. Two of them crew, who kept doing their jobs anyway. No one died."),
    # 7 the report
    ("g1", "The Transportation Safety Board of Canada published its report in December two thousand and seven."),
    ("g2", "It found no fault with the aircraft. The brakes worked. There was no windshear. There is no indication that the aircraft was struck by lightning."),
    ("g3", "It found a crew that landed in the middle of a severe thunderstorm, with no rule at Air France about how far to stay from one. A long touchdown. Late reversers. A runway with no margin left once the tailwind came."),
    ("g4", "And beyond the end of the runway, a ravine. The board asked for a three-hundred-metre safety area at the end of every major runway in Canada, or a system that stops aircraft just as well."),
    ("g5", "Air France changed its rules. Now either pilot can call a go-around. And the board asked that every safety briefing tell passengers to leave their bags behind."),
    ("g6", "About the cabin crew, it wrote: with few exceptions, their performance was exemplary and professional."),
    # closing
    ("h1", "A runway under water. Twenty-six seconds. Four working doors. Ten cabin crew."),
    ("h2", "All three hundred and nine people climbed out of that ravine alive."),
]

def rain_runway(d, t):
    """From the cockpit: rain on the windscreen and the runway lights barely visible."""
    grid(d); stamp(d, "APPROACHING THE THRESHOLD (ILLUSTRATION)")
    d.polygon([Q(160, 200), Q(1760, 200), Q(1700, 900), Q(220, 900)], fill=(20, 26, 38), outline=DIM, width=int(4 * S))
    vis = max(0.15, 1.0 - t / 4.0)
    for i in range(8):
        y = 560 + i * 40; w = 60 + i * 80
        d.line([Q(960 - w, y), Q(960 + w, y)], fill=fade(AMBER, vis * 0.8), width=int(3 * S))
    for i in range(220):
        x = 220 + (i * 131) % 1480; y = 220 + ((i * 53 + t * 260) % 660)
        d.line([Q(x, y), Q(x + 6, y + 26)], fill=RAIN, width=int(2 * S))

def pa(tag, text, who):
    return quote(tag, text, who)

SHOTS = [
    (["n1"], 0.6, date_card("2 AUGUST 2005", "Toronto · 16:02 local time · thunderstorm")),
    (["n2"], 0.5, storm("16:01 · RUNWAY 24L · HEAVY RAIN")),
    (["n3"], 0.8, overrun("RUNWAY 24L", 9000, 3800, "80 kt", unit="ft", show_s=4.0)),
    (["n4"], 0.6, ravine_fire("ETOBICOKE CREEK RAVINE")),
    (["n5"], 0.8, big_number("ON BOARD · 309 PEOPLE", "All got out", ["in a little more than two minutes"], col=GREEN)),
    (["n6"], 2.0, title(SERIES, "Air France 358", "Airbus A340 · Paris to Toronto · 2005")),
    ([], 2.2, chapter(1, "Paris to Toronto")),
    (["a1"], 0.5, plane_card("F-GLZQ · AIRBUS A340-313 · 4 × CFM56-5C4", "built 1999")),
    (["a2"], 0.5, bars("ON BOARD · 309", [("Passengers", 297, LINE), ("Cabin crew", 10, AMBER), ("Pilots", 2, AMBER)], unit="")),
    (["a3"], 0.6, card("THE FLIGHT DECK", "Two pilots", ["Captain · 15,411 hours", "First officer · 4,834 hours · pilot flying", "He began at Air France as cabin crew, then chief purser"])),
    (["a4"], 0.5, big_number("EXTRA FUEL FOR THE STORMS", "3 tonnes", ["23 more minutes of holding"], col=LINE)),
    (["a5"], 0.5, card("11:53 UTC", "Take-off", ["Paris-Charles de Gaulle", "To Toronto Pearson"])),
    ([], 2.2, chapter(2, "The storm")),
    (["b1"], 0.6, storm("15:13 LOCAL · LINE OF THUNDERSTORMS · TOPS 44,000 FT")),
    (["b2"], 0.6, card("LIGHTNING ON THE AIRPORT", "Knocked out", ["14:56 · landing system, runway 24R", "15:13 · glide slope, runway 23", "15:54 · the tower's wind display"], col=AMBER)),
    (["b3"], 0.8, quote("TSB REPORT 1.7.10", "A red alert is not an airport closure.", "ground crews off the apron, aircraft still landing")),
    (["b4"], 0.6, timeline("RUNWAY 24L · LANDINGS BEFORE FLIGHT 358", [("−9 min", "Landing"), ("−6 min", "Landing"), ("−4 min", "Landing"), ("−2 min", "Landing"), ("16:01", "Flight 358")])),
    (["b5"], 0.6, card("15:58 LOCAL · TO THE CREW", "Four minutes out", ["Braking action: poor", "Tower wind instruments: out", "Lightning all around the airport"], col=RED)),
    (["b6"], 0.6, bars("RUNWAY LENGTHS AT PEARSON", [("Runway 24L", 9000, AMBER), ("The longest", 11120, DIM)], unit="ft")),
    ([], 2.2, chapter(3, "Committed")),
    (["c1"], 0.6, card("ABOUT 300 FT", "The wind turns", ["Crosswind becomes a tailwind", "About 10 knots behind them"], col=AMBER)),
    (["c2"], 0.6, big_number("OVER THE THRESHOLD", "+40 ft", ["above the normal crossing height"], col=AMBER)),
    (["c3"], 0.8, rain_runway),
    (["c4"], 0.6, quote("TSB · FINDINGS 3.1", "the crew members became committed to the landing", "and believed their go-around option no longer existed")),
    (["c5"], 0.8, overrun("16:01:53 LOCAL · TOUCHDOWN", 9000, 3800, None, unit="ft", show_s=1.0)),
    (["c6"], 0.8, bars("THRUST REVERSERS AFTER TOUCHDOWN", [("Flight manual assumes", 5.1, LINE), ("Idle reverse", 12.8, AMBER), ("Full reverse", 16.4, RED)], unit="s", fmt="{}")),
    (["c7"], 0.6, bars("DISTANCE TO STOP (AIRBUS CALCULATION)", [("Needed, as flown", 6674, RED), ("Left after touchdown", 5100, LINE)], unit="ft")),
    (["c8"], 0.8, overrun("16:02:19 LOCAL · OFF THE END", 9000, 3800, "80 kt", unit="ft", show_s=4.0)),
    ([], 2.2, chapter(4, "The ravine")),
    (["d1"], 0.6, ravine_fire("ETOBICOKE CREEK (ILLUSTRATION)")),
    (["d2"], 0.6, big_number("THE IMPACTS", "≥ 16 g", ["likely, vertical · the seats were designed for 5.7 g"], col=RED)),
    (["d3"], 0.6, ravine_fire("FIRE ON THE LEFT SIDE")),
    (["d4"], 1.0, pa("PA · THE CHIEF PURSER", "Everything is OK - remain seated, the crew will look after you.", "TSB report 1.15.3")),
    (["d5"], 1.0, pa("PA · THE AFT PURSER (IN FRENCH)", "Door 4 left, I see flames, fire. I am evacuating door 4 right - I am evacuating.", "TSB report 1.18.8")),
    (["d6"], 0.6, card("THE COCKPIT", "No power", ["EVAC signal: nothing happened", "Public address: dead after three announcements", "No power for the radios"], col=RED)),
    ([], 2.2, chapter(5, "Eight doors")),
    (["e1"], 0.6, exits("EIGHT FLOOR-LEVEL EXITS", ["unknown"] * 8)),
    (["e2"], 0.6, exits("DOOR L2 · OPENED WHILE STILL MOVING", ["unknown", "jump", "unknown", "unknown", "unknown", "unknown", "unknown", "unknown"], note="L2: no slide · at least 16 jumped about 3 m")),
    (["e3"], 0.8, exits("THE SLIDES", ["used", "jump", "no", "no", "unknown", "unknown", "jump", "unknown"], note="L3, L4: fire · R3: torn · L1: half inflated, folded")),
    (["e4"], 0.6, exits("ABOUT TWO THIRDS OUT THROUGH R4", DOORS, note="green: slide used · amber: used without a working slide · red: not usable")),
    (["e5"], 0.8, quote("THE CABIN CREW", "LAISSEZ VOS BAGAGES / LEAVE YOUR LUGGAGE", "49% of survey answers: tried to take carry-on bags")),
    (["e6"], 0.6, card("OUTSIDE", "Up the slope", ["Heavy rain", "A passenger with a broken leg carried up on a backboard"])),
    (["e7"], 0.8, card("THE FIRST OFFICER", "Last out", ["Searched the cabin and toilets with a flashlight", "Jumped from the L1 slide, the last person out"], col=GREEN)),
    ([], 2.2, chapter(6, "Fire")),
    (["f1"], 0.6, big_number("FIRST FIRE TRUCK", "< 1 min", ["after the alarm · they had watched the landing"], col=LINE)),
    (["f2"], 0.6, card("FIREFIGHTING", "Against the rain", ["Foam diluted by the downpour", "Hydrants 1 km away", "A bottle top blown 84 m across the creek"], col=AMBER)),
    (["f3"], 0.6, quote("TSB REPORT 1.15.3", "There was no fire in the cabin during the evacuation.", "the aircraft was later destroyed by fire")),
    (["f4"], 0.8, big_number("ON BOARD · 309 PEOPLE", "No one died", ["12 seriously injured, 2 of them crew"], col=GREEN)),
    ([], 2.2, chapter(7, "What changed")),
    (["g1"], 0.6, card("TSB · A05H0002", "Final report", ["Released 12 December 2007", "153 pages"])),
    (["g2"], 0.8, quote("TSB · OTHER FINDINGS", "There is no indication that the aircraft was struck by lightning.", "no fault found with brakes or systems · no windshear")),
    (["g3"], 0.8, card("TSB · CAUSES AND CONTRIBUTING FACTORS", "No margin", ["Approach in a severe, changing thunderstorm", "Long touchdown: 3,800 ft down the runway", "Reversers late · tailwind on a flooded runway"], col=RED)),
    (["g4"], 0.8, quote("TSB RECOMMENDATION A07-06", "a 300 m runway end safety area (RESA) or a means of stopping aircraft that provides an equivalent level of safety", "for all Code 4 runways")),
    (["g5"], 0.6, card("AFTERWARDS", "What changed", ["Air France: either pilot can call a go-around", "TSB: briefings must say leave your bags behind"])),
    (["g6"], 0.8, quote("TSB REPORT 2.6.1", "With few exceptions, the performance of the cabin crew was exemplary and professional", "the ten cabin crew")),
    (["h1"], 0.6, timeline("AIR FRANCE 358 · TORONTO LOCAL TIME", [("12:20", "Red alert"), ("15:58", "Braking poor"), ("16:01:53", "Touchdown"), ("16:02:19", "Off the end"), ("16:02:45", "Crash alarm"), ("+2 min", "All out")])),
    (["h2"], 0.8, plane_card("F-GLZQ", "309 people out")),
    ([], 1.5, title(SERIES, "Air France 358", "Airbus A340 · Paris to Toronto · 2005")),
    ([], 5.0, sources(["Transportation Safety Board of Canada, Aviation Investigation Report A05H0002: Runway Overrun and Fire, Air France Airbus A340-313 F-GLZQ, Toronto/Lester B. Pearson International Airport, 02 August 2005 (released 12 December 2007)",
                       "PA quotes: as printed in the report. Times are Toronto local (EDT).",
                       "Drawings are illustrations, not to scale."])),
]

_AT = {k: i for i, (keys, _, _) in enumerate(SHOTS) for k in keys}

def cues(st, total):
    I = lambda k: st[_AT[k]]
    return [(sfx("cabin"), I("n1"), 0.3), (sfx("wind"), I("n2"), 0.5), (sfx("hit"), I("n3") + 3.5, 0.8), (sfx("hit"), I("n6"), 0.7),
            (sfx("cabin"), I("a5"), 0.3), (sfx("wind"), I("b1"), 0.5), (sfx("chime"), I("b5"), 0.5), (sfx("wind"), I("c3"), 0.6),
            (sfx("hit"), I("c5") + 0.6, 0.6), (sfx("hit"), I("c8") + 3.5, 0.8), (sfx("hit"), I("d2"), 0.7), (sfx("chime"), I("d4"), 0.5),
            (sfx("chime"), I("d5"), 0.5), (sfx("hit"), I("f4"), 0.5), (sfx("hit"), st[-1], 0.6)]

from bbkit import shot_of
SHORTS = [{"title": "Off the end of the runway. Into a ravine.", "a": shot_of(SHOTS, "n3"), "b": shot_of(SHOTS, "n4"),
           "intro": ["August two thousand and five. An Air France A340 with three hundred and nine people on board comes in to land in Toronto, in a thunderstorm."],
           "outro": "Fire outside, smoke inside, three hundred and nine people. How many would get out?"},
          {"title": "\"Everything is OK. Remain seated.\"", "a": shot_of(SHOTS, "d3"), "b": shot_of(SHOTS, "e2"),
           "intro": ["August two thousand and five. An Air France A340 with three hundred and nine people on board has just run off the end of the runway in Toronto, and down into a ravine.",
                     "The aircraft has stopped. Now everyone has to get out."],
           "outro": "Would everyone get out before the fire reached them?"}]

if __name__ == "__main__":
    render(DIR, LINES, SHOTS, cues, f"{DIR}/blackbox_09_air_france_358.mp4", short=SHORTS)
