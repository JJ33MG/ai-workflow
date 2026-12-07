"""The Black Box Files 8: British Airways Flight 38 (Boeing 777-236ER G-YMMM, 17 January 2008, London Heathrow).
Facts: AAIB Aircraft Accident Report 1/2010 (EW/C2008/01/01), "Report on the accident to Boeing 777-236ER, G-YMMM, at
London Heathrow Airport on 17 January 2008", published 9 February 2010:
https://www.gov.uk/aaib-reports/1-2010-boeing-777-236er-g-ymmm-17-january-2008
References per fact are in research/british_airways_38.md. Read: synopsis and sections 1.1 to 1.11 (the flight, crew,
aircraft, fuel system, weather, recorders). Sections 1.12 to 4 could not be reached from this session (gov.uk blocked),
so the script uses only the synopsis for cause and recommendations, and says nothing about the later heat exchanger
redesign, airworthiness directive numbers, minor-injury counts or the effect of the flap 25 selection.
Times are UTC, which is UK local time in January. The report names no one; crew names are left out.
The engines never stopped: they "rolled back" to thrust above idle but below what was asked; the script says so."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bbkit import *
from scenes_ba38 import fuel_path, thermometer, short_final, ICE

DIR = "/tmp/claude-0/blackbox/ep08"
TAG = "BRITISH AIRWAYS 38 · 17 JANUARY 2008"
SERIES = "THE BLACK BOX FILES"

LINES = [
    ("n1", "Thursday the seventeenth of January, two thousand and eight. London Heathrow. Twenty to one in the afternoon. A mild day, ten degrees."),
    ("n2", "British Airways Flight thirty-eight, a Boeing seven seven seven, is on final approach after ten and a half hours from Beijing. One hundred and fifty-two people on board."),
    ("n3", "At about seven hundred feet, with less than a minute to go, the right engine stops giving the thrust it is asked for. Seven seconds later, the left engine does the same."),
    ("n4", "The thrust levers go fully forward. Nothing comes."),
    ("n5", "Fifty-seven seconds after the first engine rolled back, the aircraft hits the grass, three hundred and thirty metres short of the runway."),
    ("n6", "Everyone on board would survive."),
    ("n7", "This is the story of British Airways Flight thirty-eight."),
    # 1 Beijing
    ("a1", "The aircraft was a Boeing seven seven seven, two hundred extended range, registration Golf Yankee Mike Mike Mike. Built in two thousand and one. Two Rolls-Royce Trent eight hundred engines."),
    ("a2", "In the cockpit: a commander, a senior co-pilot, and a second co-pilot, so that each of them could rest on the long flight. Between them, more than twenty-six thousand flying hours."),
    ("a3", "In Beijing, it was filled with seventy-one thousand kilograms of jet fuel. The fuel went in at five degrees."),
    ("a4", "The flight plan warned of extreme cold on the route. The crew briefed that they would keep an eye on the fuel temperature."),
    ("a5", "At ten past two in the morning, UK time, Flight thirty-eight took off from Beijing."),
    # 2 the cold
    ("b1", "The route went north-west, past Mongolia, over Siberia, across the Ural mountains, towards Scandinavia."),
    ("b2", "High over Russia, the air outside was minus seventy-three degrees. The Met Office later called that unusually low compared to the average. But not exceptional."),
    ("b3", "The fuel in the wings cooled with it. Minus twenty-two. Then minus thirty-four, its lowest, for about eighty minutes."),
    ("b4", "That was still above the temperature at which jet fuel freezes. The low fuel temperature warning never came on."),
    ("b5", "But all jet fuel contains a tiny amount of water. Naturally. And in that cold, the water can turn to ice."),
    ("b6", "For hours, the engines ran at a low, steady fuel flow. Around seven thousand pounds an hour each. Slowly enough, the investigators concluded, for ice to form and stick inside the fuel system."),
    # 3 the approach
    ("c1", "Just after midday, they began the descent to London. A short hold. Then the approach to runway two seven left."),
    ("c2", "The air was gusty. The autothrottle pushed the engines up and down to hold the speed. For the first time in ten hours, the engines asked for a lot of fuel at once: more than twelve thousand pounds an hour."),
    ("c3", "Every drop of fuel passes through a fuel-oil heat exchanger. Hot engine oil warms the fuel as it flows through more than a thousand small tubes."),
    ("c4", "Then the ice that had built up inside the fuel system let go. It reached the face of the heat exchanger, and blocked the fuel."),
    ("c5", "Twenty-six seconds after the highest fuel flow, at about seven hundred and twenty feet, the right engine rolled back. Seven seconds later, the left."),
    ("c6", "The engines did not stop. They kept running, above idle, but far below the thrust the computers were asking for. The fuel valves were wide open. The fuel was not coming."),
    # 4 fifty seconds
    ("d1", "At about eight hundred feet, the co-pilot had taken control, as briefed. At five hundred feet, Heathrow cleared them to land."),
    ("d2", "Thirty-four seconds before touchdown, at four hundred and thirty feet, the commander and the co-pilot exchanged two words."),
    ("d3", "Seconds later, the co-pilot noticed the speed."),
    ("d4", "The thrust levers were pulled back, and pushed fully forward again. No change. The autopilot kept holding the glide path, raising the nose higher and higher as the speed fell."),
    ("d5", "At about two hundred and forty feet, a warning: airspeed low. In an attempt to reduce drag, the commander moved the flaps from thirty to twenty-five."),
    ("d6", "At two hundred feet the speed was one hundred and eight knots. The stall speed was one hundred and four. The stick shaker started. The co-pilot pushed the nose down."),
    ("d7", "Seconds from the ground, the commander made a mayday call. Three seconds later, they hit."),
    # 5 the grass
    ("e1", "Flight thirty-eight came down on the grass, inside the airport, three hundred and thirty metres short of the runway. A hundred and ten metres inside the perimeter fence."),
    ("e2", "It hit the ground at about fourteen hundred feet per minute. Two point nine G. The nose gear and both main gears collapsed. The right main gear broke away."),
    ("e3", "The aircraft slid on, and came to rest on the paved area before the runway."),
    ("e4", "Fuel was pouring from the engines. Oxygen was leaking from broken bottles. But there was no fire."),
    ("e5", "The commander called the evacuation. By mistake, it went out on the tower frequency. The tower told him. He made the call again, to the cabin."),
    ("e6", "The fire service was on the scene one minute and forty-three seconds after the crash message. Everyone left by the slides. Every slide worked."),
    ("e7", "One passenger had a broken leg, from parts of the right main gear that came through the cabin floor. No one died."),
    # 6 the investigation
    ("f1", "The Air Accidents Investigation Branch spent two years on Flight thirty-eight. Its final report came out in February twenty ten."),
    ("f2", "The engines had not failed. The reduction in thrust was due to restricted fuel flow to both engines."),
    ("f3", "Its first causal factor: accreted ice from within the fuel system released, causing a restriction to the engine fuel flow at the face of the heat exchanger, on both engines."),
    ("f4", "The ice had formed from water that occurs naturally in fuel, during a long time at low fuel flow, with fuel temperatures in what the report calls the sticky range."),
    ("f5", "And the heat exchanger, although it met every certification rule, could be blocked by soft ice in high concentration, with fuel below minus ten degrees and the engine above idle."),
    ("f6", "The rules did not cover it, the report says, because the risk was unrecognised at that time."),
    ("f7", "It was not the last time. On the twenty-eighth of November two thousand and eight, another Boeing seven seven seven had an engine roll back in flight. The report made eighteen safety recommendations."),
    # closing
    ("h1", "Ten hours in the cold. A little ice in the fuel. Fifty-seven seconds."),
    ("h2", "And a crew that kept the aircraft flying, all the way to the grass. All one hundred and fifty-two people walked away."),
]

# The last approach in screen pixels: a normal glide that sags and ends on the grass short of runway 27L.
GLIDE = [(80, 260), (300, 340), (520, 420), (700, 490), (860, 570), (980, 650), (1060, 730), (1110, 790), (1140, 820)]

def route(d, t):
    """Beijing to London over Mongolia, Siberia and the Urals (illustration), with the cold region marked."""
    grid(d); stamp(d, "BEIJING TO LONDON (ILLUSTRATION)")
    pts = [(1720, 760), (1560, 560), (1260, 360), (900, 280), (600, 300), (320, 420), (200, 560)]
    names = {0: "Beijing", 2: "Siberia", 3: "Ural mountains", 5: "Scandinavia", 6: "London"}
    d.ellipse([Q(560, 180), Q(1100, 420)], fill=(22, 34, 52), outline=ICE, width=int(2 * S))
    d.text(Q(830, 150), "as low as −74 °C", font=font("Bold", 30, mono=True), fill=ICE, anchor="mm")
    u = ease(t / 6.0); n = len(pts) - 1; cur = pts[0]
    for i in range(n):
        k = max(0.0, min(1.0, u * n - i))
        if k <= 0: break
        a, b = pts[i], pts[i + 1]; cur = (a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k)
        d.line([Q(*a), Q(*cur)], fill=AMBER, width=int(4 * S))
    for i, name in names.items():
        x, y = pts[i]
        d.ellipse([Q(x - 7, y - 7), Q(x + 7, y + 7)], fill=LINE)
        d.text(Q(x + 14, y + 10), name, font=font("SemiBold", 26), fill=LINE)
    d.polygon([Q(cur[0] - 12, cur[1] - 6), Q(cur[0] + 14, cur[1]), Q(cur[0] - 12, cur[1] + 6)], fill=AMBER)

def fuel_flow(d, t):
    """Fuel flow per engine: hours of low flow, then the surges on the approach."""
    grid(d); stamp(d, "FUEL FLOW PER ENGINE (ILLUSTRATION OF THE RECORDED PATTERN)")
    X = lambda h: 220 + 1440 * h / 10.6; Y = lambda pph: 860 - 560 * pph / 13000
    d.line([Q(220, 860), Q(1680, 860)], fill=DIM, width=int(3 * S))
    for v in (0, 4000, 8000, 12000):
        d.text(Q(200, Y(v)), f"{v:,}", font=font("Bold", 22, mono=True), fill=DIM, anchor="rm")
    pts = [(0, 11000), (0.3, 8000), (2.5, 7000), (6, 7000), (8.5, 7100), (9.9, 1250), (10.3, 7000), (10.4, 12288), (10.45, 8000), (10.55, 5000)]
    u = ease(t / 5.0)
    shown = [p for p in pts if p[0] <= 10.6 * u]
    if len(shown) >= 2: d.line([Q(X(h), Y(f)) for h, f in shown], fill=AMBER, width=int(5 * S))
    d.text(Q(X(5), Y(7000) - 40), "about 7,000 pph for hours", font=font("SemiBold", 30), fill=LINE, anchor="mm")
    if u > 0.98:
        d.text(Q(X(10.4) - 20, Y(12288) - 30), "12,288 pph", font=font("Bold", 30, mono=True), fill=RED, anchor="rm")
    d.text(Q(960, 930), "hours of flight", font=font("Medium", 26), fill=DIM, anchor="mm")

def levers(d, t):
    """Two thrust levers fully forward, and two thrust readings that stay low."""
    grid(d); stamp(d, "THRUST LEVERS: FULLY FORWARD")
    for i, x in enumerate((760, 1160)):
        d.rounded_rectangle([Q(x - 40, 300), Q(x + 40, 820)], radius=int(20 * S), outline=DIM, width=int(3 * S))
        k = ease(t / 1.5)
        y = 760 - 400 * k
        d.rectangle([Q(x - 70, y - 30), Q(x + 70, y + 30)], fill=LINE)
        d.text(Q(x, 880), ["LEFT", "RIGHT"][i], font=font("Bold", 30, mono=True), fill=DIM, anchor="mm")
        d.text(Q(x, 250), "1.02 EPR" if i == 0 else "1.03 EPR", font=font("Bold", 34, mono=True), fill=RED, anchor="mm")

SHOTS = [
    (["n1"], 0.6, date_card("17 JANUARY 2008", "London Heathrow · 12:40 · 10 °C")),
    (["n2"], 0.5, plane_card("BOEING 777-236ER · 152 ON BOARD", "Beijing to London")),
    (["n3"], 0.8, gauges("ENGINE THRUST · ABOUT 720 FT (ILLUSTRATION)", ["LEFT", "RIGHT"], [2.0, 0.4], warn=["ROLLED BACK", "ROLLED BACK"], value=90, floor=0.4)),
    (["n4"], 0.8, levers),
    (["n5"], 0.8, short_final("FINAL APPROACH · RUNWAY 27L (ILLUSTRATION)", GLIDE, touchdown_label="≈ 330 m short")),
    (["n6"], 0.6, big_number("ON BOARD · 152 PEOPLE", "All survived", [], col=GREEN)),
    (["n7"], 2.0, title(SERIES, "British Airways 38", "Boeing 777 · Beijing to London · 2008")),
    ([], 2.2, chapter(1, "Beijing")),
    (["a1"], 0.5, plane_card("G-YMMM · BOEING 777-236ER · 2 × ROLLS-ROYCE TRENT 895", "built 2001")),
    (["a2"], 0.6, card("THE FLIGHT DECK", "Three pilots", ["Commander, 43 · 12,700 hours", "Senior co-pilot, 41 · 9,000 hours", "Co-pilot, 35 · 5,000 hours, for in-flight rest"])),
    (["a3"], 0.5, big_number("FUEL LOADED IN BEIJING", "71,401 kg", ["Jet A-1, at 5 °C"], col=LINE)),
    (["a4"], 0.6, card("THE FLIGHT PLAN", "'Extreme Cold'", ["Predicted on the route", "The crew briefed: watch the fuel temperature"], col=ICE)),
    (["a5"], 0.5, card("02:09 UTC", "Take-off", ["Beijing", "Fuel temperature: −2 °C"])),
    ([], 2.2, chapter(2, "The cold")),
    (["b1"], 0.6, route),
    (["b2"], 0.8, quote("MET OFFICE, IN THE AAIB REPORT", "unusually low compared to the average but not exceptional", "outside air: −73 °C")),
    (["b3"], 0.6, thermometer("FUEL TEMPERATURE · LEFT MAIN TANK", [("at take-off", -2), ("04:36 UTC", -22), ("09:30 UTC, lowest, about 80 min", -34)])),
    (["b4"], 0.6, card("ON THE FLIGHT DECK", "No warning", ["The low fuel temperature warning never came on", "The fuel never got close to freezing"])),
    (["b5"], 0.6, card("JET FUEL", "A little water", ["Water occurs naturally in fuel", "In the cold, it can become ice"], col=ICE)),
    (["b6"], 0.8, fuel_flow),
    ([], 2.2, chapter(3, "The approach")),
    (["c1"], 0.5, card("12:02 UTC", "Descent", ["A short hold at Lambourne", "Approach to runway 27L"])),
    (["c2"], 0.8, fuel_flow),
    (["c3"], 0.6, fuel_path("FUEL-OIL HEAT EXCHANGER · OVER 1,000 SMALL TUBES (ILLUSTRATION)", ice=0.0)),
    (["c4"], 0.8, fuel_path("ICE AT THE FACE OF THE HEAT EXCHANGER (ILLUSTRATION)", ice=1.0)),
    (["c5"], 0.8, gauges("ENGINE THRUST · 720 FT AND 620 FT (ILLUSTRATION)", ["LEFT", "RIGHT"], [2.4, 0.4], warn=["ROLLED BACK", "ROLLED BACK"], value=90, floor=0.4)),
    (["c6"], 0.8, levers),
    ([], 2.2, chapter(4, "Fifty-seven seconds")),
    (["d1"], 0.6, card("ABOUT 800 FT", "Co-pilot flying", ["As briefed", "500 ft: cleared to land"])),
    (["d2"], 0.8, quote("COCKPIT VOICE RECORDER · 430 FT · 133 KT", "stable.  just.", "commander and co-pilot")),
    (["d3"], 1.2, quote("COCKPIT VOICE RECORDER", "what's happened to the speed ... yeah but look ... what's going on", "the co-pilot")),
    (["d4"], 0.6, short_final("AUTOPILOT HOLDS THE GLIDE PATH (ILLUSTRATION)", GLIDE[:6], touchdown_label="")),
    (["d5"], 0.6, card("ABOUT 240 FT · 'AIRSPEED LOW'", "Flap 30 to 25", ["The commander's aim: reduce drag", "Report: 1.1"], col=AMBER)),
    (["d6"], 0.6, bars("AIRSPEED AT 200 FT", [("Flight 38", 108, AMBER), ("Stall speed at flap 30", 104, RED)], unit="kt")),
    (["d7"], 1.0, big_number("THE LAST SECONDS", "MAYDAY", ["impact three seconds later"], col=RED)),
    ([], 2.2, chapter(5, "The grass")),
    (["e1"], 0.8, short_final("12:42:09 UTC · TOUCHDOWN (ILLUSTRATION)", GLIDE, touchdown_label="≈ 330 m short · 110 m inside the fence")),
    (["e2"], 0.6, big_number("IMPACT", "2.9 g", ["about 1,400 ft per minute · right main gear broke away"], col=RED)),
    (["e3"], 0.6, card("AFTER THE IMPACT", "Stopped", ["On the paved undershoot of runway 27L", "Nose gear and both main gears collapsed"])),
    (["e4"], 0.6, card("ON THE GROUND", "No fire", ["Fuel leaking from the engines", "Oxygen leaking from broken bottles"], col=GREEN)),
    (["e5"], 0.6, card("THE EVACUATION CALL", "Wrong channel", ["First sent on the Heathrow Tower frequency", "Repeated on the cabin PA"], col=AMBER)),
    (["e6"], 0.8, big_number("FIRE SERVICE ON SCENE", "1 min 43 s", ["every slide worked"], col=LINE)),
    (["e7"], 0.8, big_number("ON BOARD · 152 PEOPLE", "No one died", ["1 seriously injured: a broken leg"], col=GREEN)),
    ([], 2.2, chapter(6, "The investigation")),
    (["f1"], 0.6, card("AAIB · REPORT 1/2010", "Final report", ["Published 9 February 2010", "Two interim reports and two special bulletins before it"])),
    (["f2"], 0.8, quote("AAIB · SYNOPSIS", "the reduction in thrust was due to restricted fuel flow to both engines", "AAR 1/2010")),
    (["f3"], 1.0, fuel_path("CAUSAL FACTOR 1 · ICE RELEASED (ILLUSTRATION)", ice=1.0, release_at=0.1)),
    (["f4"], 0.8, quote("AAIB · CAUSAL FACTOR 2", "low fuel flows over a long period ... the 'sticky range'", "AAR 1/2010")),
    (["f5"], 0.8, quote("AAIB · CAUSAL FACTOR 3", "soft ice in a high concentration, with a fuel temperature that is below -10°C", "and a fuel flow above flight idle")),
    (["f6"], 0.8, quote("AAIB · CAUSAL FACTOR 4", "the risk was unrecognised at that time", "about the certification rules")),
    (["f7"], 0.8, card("AFTER FLIGHT 38", "Not the last", ["28 Nov 2008: another Boeing 777 engine rolled back in flight", "18 safety recommendations"])),
    (["h1"], 0.6, timeline("BRITISH AIRWAYS 38 · UTC", [("02:09", "Beijing"), ("09:30", "Fuel −34 °C"), ("12:02", "Descent"), ("12:41", "Thrust lost"), ("12:42:09", "The grass"), ("+1:43", "Fire service")])),
    (["h2"], 0.8, plane_card("G-YMMM", "152 people home")),
    ([], 1.5, title(SERIES, "British Airways 38", "Boeing 777 · Beijing to London · 2008")),
    ([], 5.0, sources(["AAIB Aircraft Accident Report 1/2010 (EW/C2008/01/01): Report on the accident to Boeing 777-236ER, G-YMMM, at London Heathrow Airport on 17 January 2008 (published 9 February 2010)",
                       "Cockpit quotes: cockpit voice recorder, as printed in the report. Times are UTC (UK local time in January).",
                       "Drawings are illustrations, not to scale."])),
]

_AT = {k: i for i, (keys, _, _) in enumerate(SHOTS) for k in keys}

def cues(st, total):
    I = lambda k: st[_AT[k]]
    return [(sfx("cabin"), I("n1"), 0.3), (sfx("spool"), I("n3") + 0.4, 0.6), (sfx("wind"), I("n4"), 0.4), (sfx("hit"), I("n5") + 6.0, 0.8),
            (sfx("hit"), I("n7"), 0.7), (sfx("cabin"), I("a5"), 0.3), (sfx("wind"), I("b2"), 0.4), (sfx("spool"), I("c5") + 0.4, 0.6),
            (sfx("chime"), I("d5"), 0.6), (sfx("wind"), I("d6"), 0.5), (sfx("hit"), I("d7") + 2.0, 0.8), (sfx("hit"), I("e7"), 0.5), (sfx("hit"), st[-1], 0.6)]

from bbkit import shot_of
SHORTS = [{"title": "Both engines lost thrust. 720 feet above London.", "a": shot_of(SHOTS, "n3"), "b": shot_of(SHOTS, "n5"),
           "intro": ["January two thousand and eight. A British Airways Boeing seven seven seven with one hundred and fifty-two people on board is less than a minute from landing at London Heathrow."],
           "outro": "A Boeing seven seven seven on the grass at Heathrow. Why did both engines fail at the same moment?"},
          {"title": "Ice in the fuel. Both engines. 152 people.", "a": shot_of(SHOTS, "c2"), "b": shot_of(SHOTS, "c5"),
           "intro": ["January two thousand and eight. A British Airways Boeing seven seven seven, with one hundred and fifty-two people on board, is about to land at London Heathrow after ten hours from Beijing.",
                     "Then, less than a minute from the runway, both engines lose power. This is what was happening inside them."],
           "outro": "Seven hundred feet above the ground, and the thrust will not come. What could the pilots do?"}]

if __name__ == "__main__":
    render(DIR, LINES, SHOTS, cues, f"{DIR}/blackbox_08_ba38.mp4", short=SHORTS)
