"""The Black Box Files 7: KLM Flight 867 (Boeing 747-400 PH-BFC, 15 December 1989, Redoubt Volcano, Alaska).
Facts (references per fact in research/klm_867.md):
- NTSB final report ANC90FA020 (brief format, 1992): https://data.ntsb.gov/carol-repgen/api/Aviation/ReportMain/GenerateNewestReport/5278/pdf
- Przedpelski (GE) & Casadevall (USGS), 1994, "Impact of volcanic ash from 15 December 1989 Redoubt Volcano eruption on
  GE CF6-80C2 turbofan engines", USGS Bulletin 2047, p.129-135: https://avo.alaska.edu/pdfs/B2047_p129to135.pdf
- USGS Fact Sheet 030-97, "Volcanic Ash - Danger to Aircraft in the North Pacific": https://pubs.usgs.gov/fs/fs030-97/
- US Senate hearing S. Hrg. 109-521 (16 March 2006), printed transcript of the radio calls.
- Anchorage Daily News, 16 Dec 1989 (captain's name; passengers); UAF Geophysical Institute, 2019 (the fax; AVO budget).
Where sources disagree the script uses the GE/USGS engine analysis and the NTSB: engines ran down about a minute after
climb power, at about 27,900 ft; engines 1 and 2 back at 17,200 ft, 3 and 4 at 13,300 ft at 11:55. It gives no single
"minutes without engines" number (sources say 4, 5, 8 or 12). The radio transcript does not say which pilot spoke.
Not used (not in any source read): the aircraft's name, St Elmo's fire on this flight. Times are Alaska Standard Time."""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bbkit import *
from scenes_klm867 import volcano, in_ash, engine_cut, ASH

DIR = "/tmp/claude-0/blackbox/ep07"
TAG = "KLM 867 · 15 DECEMBER 1989"
SERIES = "THE BLACK BOX FILES"

LINES = [
    ("n1", "Friday the fifteenth of December, nineteen eighty-nine. Above Alaska. Twelve minutes to twelve in the morning."),
    ("n2", "KLM Flight eight six seven, a Boeing seven forty-seven, from Amsterdam, descending towards Anchorage. Two hundred and forty-five people on board."),
    ("n3", "Ahead of them, a cloud. The crew tell the controller it looks just a little browner than a normal cloud."),
    ("n4", "It is not a normal cloud. It is ash, from a volcano a hundred and fifty miles away."),
    ("n5", "About a minute later, all four engines stop."),
    ("n6", "Over snow-covered mountains, the jumbo jet begins to fall, in silence."),
    ("n7", "This is the story of KLM Flight eight six seven."),
    # 1 the volcano
    ("a1", "Redoubt is a volcano in Alaska, about a hundred miles south-west of Anchorage."),
    ("a2", "On the fourteenth of December, after less than a day of earthquakes, it exploded. The next day, there were three more ash-rich explosions."),
    ("a3", "The big one that morning began at a quarter past ten. It lasted about an hour, and threw ash up to about forty thousand feet. Strong winds high up carried it away from the volcano."),
    ("a4", "Volcanic ash is not soft like smoke. It is tiny pieces of rock and glass. And at the right height, it looks just like an ordinary cloud. On radar, it hardly shows at all."),
    # 2 the flight
    ("b1", "The aircraft was a Boeing seven forty-seven, four hundred series, registration Papa Hotel Bravo Foxtrot Charlie, with four General Electric engines."),
    ("b2", "It had come from Amsterdam. Anchorage was a scheduled stop, on the way to Tokyo."),
    ("b3", "On board: two hundred and thirty-one passengers, and fourteen crew. The captain was Karl van der Elst, fifty-one years old, with thirteen thousand flying hours."),
    ("b4", "Before they left, the crew had been told about an eruption, about a hundred miles south-west of Anchorage. On the way, they heard about another one."),
    ("b5", "Air traffic control cleared them to descend, and sent them on a heading around the last known position of the ash."),
    ("b6", "But nobody knew exactly where the cloud was now. The forecast said it would drift north at sixty knots. It was moving at about a hundred and twenty."),
    # 3 into the cloud
    ("c1", "At about twenty-five thousand feet, the controller asked a question."),
    ("c2", "And the crew answered."),
    ("c3", "At eleven forty-six, they flew into it. The cockpit filled with something like smoke, and a strong smell of sulphur. The crew put on their oxygen masks."),
    ("c4", "To get out, they did what any pilot would do. Full power, and climb."),
    ("c5", "On the radio, the crew sounded calm."),
    ("c6", "About a minute later, at almost twenty-eight thousand feet, the engines began to run down. One and three first. Then two and four."),
    # 4 the fall
    ("d1", "All four engines. In the cockpit, the electrical power was interrupted. All four generators dropped off line. The airspeed indicators failed. The flight data recorder stopped."),
    ("d2", "Then a fire warning: the forward cargo hold. The captain judged it was false. He was right. The ash itself had set off the smoke detector."),
    ("d3", "On the radio, the controller heard this."),
    ("d4", "A passenger later remembered: the air went dark through the window, the engines stopped, and the lights went out. And then we just fell."),
    ("d5", "Below them were the Talkeetna Mountains. Seven to eleven thousand feet high, covered in snow."),
    ("d6", "The crew had already started the restart procedure. Fuel off. Then try to start the engines again, one by one. Each attempt took up to a minute."),
    # 5 the restarts
    ("e1", "One attempt after another. The aircraft kept falling."),
    ("e2", "At seventeen thousand two hundred feet, engines one and two came back."),
    ("e3", "The others still would not start. Eight, nine attempts."),
    ("e4", "At five to twelve, at thirteen thousand three hundred feet, engines three and four came back. All four engines were running again."),
    ("e5", "They had fallen more than fourteen thousand feet. A scientist from the US Geological Survey later told the US Senate that the engines came back with only one or two minutes left before impact."),
    ("e6", "The windscreen had been scoured by the ash, and their view through it was restricted. They flew on to Anchorage, with fire engines waiting beside the runway."),
    ("e7", "The jumbo touched down cleanly, and taxied to the terminal. Two hundred and thirty-one passengers. Fourteen crew. No injuries."),
    # 6 glass
    ("f1", "Why did all four engines stop? General Electric took the engines apart, together with the US Geological Survey."),
    ("f2", "Inside a jet engine, the air is burned with fuel, at temperatures far above the melting point of volcanic ash."),
    ("f3", "So the ash melted in the fire. Behind the flame it cooled again, and set as glass, on the vanes that guide the hot gas into the turbine."),
    ("f4", "The glass blocked about eight percent of the way through. Enough to make the compressors stall. The engines did not overheat. They choked."),
    ("f5", "And the full power for the climb made it worse. More power, a hotter fire, more melted ash. At idle, the fire would have stayed below the melting point."),
    ("f6", "Why did they start again? With the fuel off, the engines cooled. The glass went brittle, cracked, and broke away. Even after landing, about forty percent of the vanes were still coated."),
    ("f7", "The engine analysis credits the decisive and skilful actions of the crew."),
    # 7 the report
    ("g1", "The aircraft was repaired. All four engines were replaced. The bill: about eighty million dollars."),
    ("g2", "The National Transportation Safety Board named the probable cause: an inadvertent encounter with volcanic ash, and compressor stalling of all engines."),
    ("g3", "And one factor. The lack of available information about the ash cloud, to everyone involved."),
    ("g4", "The volcano observatory had sent out a warning. On a fax. The Dutch pilots never saw it."),
    ("g5", "Afterwards, the observatory's budget went from half a million dollars a year to six million. It developed a colour code for volcanoes, for pilots, during this very eruption."),
    ("g6", "In nineteen ninety-one, the Geological Survey brought the world together for the first symposium on volcanic ash and aviation safety. Today, nine centres around the world watch for ash and warn aircraft. One of them is in Anchorage."),
    ("g7", "And pilots are now taught the opposite of instinct. In ash: power back to idle, and turn out of the cloud."),
    # closing
    ("h1", "A cloud a little browner than normal. Four engines filled with glass. And a crew who kept trying, all the way down."),
    ("h2", "All two hundred and forty-five people walked off the aircraft in Anchorage."),
]

ALASKA = {
    "places": {"Redoubt": (520, 820), "Anchorage": (1100, 620), "Ash encounter": (1180, 300), "Anchorage ": (1100, 620)},
    "water": [[(300, 1080), (700, 640), (1000, 600), (1060, 640), (900, 760), (780, 1080)]],
    "land": [],
    "labels": [((700, 900), "Cook Inlet"), ((1300, 180), "Talkeetna Mountains"), ((300, 700), "Alaska Range")],
}

def alaska(route, glide=None, progress_s=5.0, glide_s=3.0, tag="SOUTHERN ALASKA (ILLUSTRATION)"):
    return route_map(tag, ALASKA["places"], route, glide=glide, water=ALASKA["water"], labels=ALASKA["labels"], progress_s=progress_s, glide_s=glide_s)

def ash_drift(d, t):
    """The forecast against reality: the ash drifting at 60 knots on paper, at about 120 in the sky."""
    grid(d); stamp(d, "THE ASH CLOUD · FORECAST AND REALITY")
    x0 = 300
    for i, (label, kt, col) in enumerate((("forecast: 60 kt", 60, DIM), ("satellite: about 120 kt", 120, AMBER))):
        y = 400 + i * 260
        x = x0 + min(1300, kt * 9 * ease(t / 4.0))
        for j in range(6):
            d.ellipse([Q(x - 140 + j * 40, y - 60 + (j % 2) * 30), Q(x + j * 40, y + 40 + (j % 2) * 30)], fill=fade(ASH, 0.7))
        d.text(Q(x0, y - 120), label, font=font("Bold", 38, mono=True), fill=col)
    d.text(Q(960, 960), "radar: ash visible only 5–10 minutes after an eruption", font=font("SemiBold", 32), fill=DIM, anchor="mm")

def restarts(d, t):
    """Four engines with their restart attempts ticking up; 1 and 2 light at 17,200 ft, 3 and 4 at 13,300 ft."""
    grid(d); stamp(d, "RESTART ATTEMPTS (GE / USGS ANALYSIS)")
    rows = [("ENG 1", 6, 17200), ("ENG 2", 6, 17200), ("ENG 3", 9, 13300), ("ENG 4", 9, 13300)]
    for i, (name, n, alt) in enumerate(rows):
        y = 260 + i * 170
        d.text(Q(200, y), name, font=font("Bold", 44, mono=True), fill=LINE)
        shown = min(n, int(t / 0.7) + 1)
        for k in range(shown):
            lit = k == n - 1
            d.ellipse([Q(480 + k * 90, y - 10), Q(540 + k * 90, y + 50)], fill=GREEN if lit else DIM)
        if shown == n:
            d.text(Q(1400, y + 20), f"running · {alt:,} ft", font=font("Bold", 36, mono=True), fill=GREEN, anchor="lm")
    d.text(Q(960, 960), "attempts are approximate: five or six, eight or nine", font=font("Medium", 28), fill=DIM, anchor="mm")

def windscreen(d, t):
    """The sandblasted windscreen: a frosted pane the crew could hardly see through."""
    grid(d); stamp(d, "THE WINDSCREEN AFTER THE ASH")
    d.polygon([Q(560, 260), Q(1360, 260), Q(1460, 820), Q(460, 820)], outline=LINE, fill=(30, 36, 50), width=int(5 * S))
    k = ease(t / 3.0)
    rnd = random.Random(7)  # the same speckles every frame
    for i in range(1400):
        x = rnd.uniform(600, 1320); y = rnd.uniform(285, 800)
        if x > 1320 - 720 * k:
            d.ellipse([Q(x - 3, y - 3), Q(x + 3, y + 3)], fill=fade(PAPER, 0.6))
    d.text(Q(960, 900), "eroded by the ash: windscreen, windows, wings, engine nacelles", font=font("SemiBold", 30), fill=DIM, anchor="mm")

SHOTS = [
    (["n1"], 0.6, date_card("15 DECEMBER 1989", "Alaska · 11:48 local time")),
    (["n2"], 0.5, plane_card("BOEING 747-400 · 245 ON BOARD", "Amsterdam to Anchorage")),
    (["n3"], 0.8, quote("RADIO · ANCHORAGE CENTER", "it's just cloudy it could be ashes. it's just a little browner than the normal cloud.", "KLM 867")),
    (["n4"], 0.6, volcano("REDOUBT VOLCANO · ABOUT 150 MILES AWAY")),
    (["n5"], 1.0, gauges("ENGINE INDICATION", ["ENG 1", "ENG 2", "ENG 3", "ENG 4"], [0.4, 1.4, 0.6, 1.6], warn=["RUN DOWN"] * 4, value=95)),
    (["n6"], 0.8, altitude("ALTITUDE (ILLUSTRATION)", [(0, 27900), (2, 22000), (4, 17200), (6, 14000), (7, 13300), (9, 13300)], marks=[(4, "17,200 ft · engines 1 and 2"), (7, "13,300 ft · engines 3 and 4")])),
    (["n7"], 2.0, title(SERIES, "KLM 867", "Boeing 747-400 · Amsterdam to Anchorage · 1989")),
    ([], 2.2, chapter(1, "The volcano")),
    (["a1"], 0.5, alaska(["Redoubt", "Anchorage"], progress_s=3.0)),
    (["a2"], 0.6, timeline("REDOUBT · DECEMBER 1989", [("14 Dec 09:47", "First explosion"), ("15 Dec", "Three more ash-rich explosions"), ("15 Dec 10:15", "The big one, about an hour"), ("15 Dec 11:46", "KLM 867 in the ash")])),
    (["a3"], 0.8, volcano("15 DECEMBER · 10:15 · ASH TO ABOUT 40,000 FT")),
    (["a4"], 0.6, card("VOLCANIC ASH", "Not smoke", ["Tiny pieces of rock and glass", "Looks like an ordinary cloud", "On radar: hardly visible"], col=AMBER)),
    ([], 2.2, chapter(2, "The flight")),
    (["b1"], 0.5, plane_card("PH-BFC · BOEING 747-400 · 4 × GE CF6-80C2", "KLM Royal Dutch Airlines")),
    (["b2"], 0.5, card("KLM 867", "Amsterdam – Anchorage – Tokyo", ["Anchorage: a scheduled stop", "Some passengers got off there"])),
    (["b3"], 0.6, card("ON BOARD · 245", "Passengers and crew", ["231 passengers · 14 crew", "Captain Karl van der Elst, 51 · 13,000 hours", "Name: Anchorage Daily News, 16 Dec 1989"])),
    (["b4"], 0.6, card("BEFORE AND DURING THE FLIGHT", "Warned", ["Before takeoff: an eruption about 100 miles SW of Anchorage", "En route: told of another eruption"])),
    (["b5"], 0.6, alaska(["Anchorage", "Ash encounter"], progress_s=3.0)),
    (["b6"], 0.8, ash_drift),
    ([], 2.2, chapter(3, "A little browner than normal")),
    (["c1"], 0.4, quote("RADIO · AT FLIGHT LEVEL 250", "do you have good sight on the ash plume at this time?", "Anchorage Center")),
    (["c2"], 1.0, quote("RADIO", "yea, it's just cloudy it could be ashes. it's just a little browner than the normal cloud.", "KLM 867")),
    (["c3"], 0.6, in_ash("11:46 · ABOUT 25,000 FT")),
    (["c4"], 0.6, card("THE INSTINCT", "Climb out", ["Maximum power", "Climb back up, out of the cloud"], col=AMBER)),
    (["c5"], 1.0, quote("RADIO", "climbing to flight level 390, we're in a black cloud, heading 130.", "KLM 867")),
    (["c6"], 0.8, gauges("ABOUT 27,900 FT", ["ENG 1", "ENG 2", "ENG 3", "ENG 4"], [0.4, 2.2, 0.6, 2.4], warn=["RUN DOWN"] * 4, value=95)),
    ([], 2.2, chapter(4, "In a fall")),
    (["d1"], 0.6, card("11:48 · THE COCKPIT", "Dark", ["All four generators off line", "Airspeed indication lost", "Flight data recorder: 2 min 5 s with no power"], col=RED)),
    (["d2"], 0.6, quote("WARNING", "CARGO FIRE FWD", "set off by the ash in the smoke detector: false")),
    (["d3"], 1.4, quote("RADIO · ANCHORAGE CENTER", "KLM 867 we have flame out all engines and we are descending now! ... we are in a fall!", "KLM 867")),
    (["d4"], 0.8, quote("A PASSENGER", "the air went dark through the window, and the engines stopped, and the lights went out.", "Tilly Barella, to the Anchorage Times")),
    (["d5"], 0.6, alaska(["Anchorage", "Ash encounter"], progress_s=0.1, tag="BELOW: THE TALKEETNA MOUNTAINS · 7,000–11,000 FT")),
    (["d6"], 0.6, card("THE RESTART", "One by one", ["Fuel levers off", "Start again: 30 to 60 seconds per attempt"])),
    ([], 2.2, chapter(5, "Try again")),
    (["e1"], 0.6, restarts),
    (["e2"], 0.6, restarts),
    (["e3"], 0.6, restarts),
    (["e4"], 0.6, big_number("11:55 · 13,300 FT", "4 of 4 running", ["engines 3 and 4 restarted"], col=GREEN)),
    (["e5"], 0.8, bars("THE FALL", [("Engines ran down", 27900, LINE), ("Engines 1 and 2 back", 17200, AMBER), ("Engines 3 and 4 back", 13300, GREEN)], unit="ft")),
    (["e6"], 0.6, windscreen),
    (["e7"], 0.8, big_number("ON BOARD · 245 PEOPLE", "No injuries", ["231 passengers · 14 crew"], col=GREEN)),
    ([], 2.2, chapter(6, "Glass")),
    (["f1"], 0.6, card("GENERAL ELECTRIC AND USGS", "Taking the engines apart", ["Engine 1 opened at Schiphol", "Engines 1 and 2 inspected at Anchorage"])),
    (["f2"], 0.6, engine_cut("INSIDE A CF6-80C2 (ILLUSTRATION)", melt=False)),
    (["f3"], 0.8, engine_cut("INSIDE A CF6-80C2 (ILLUSTRATION)")),
    (["f4"], 0.8, big_number("TURBINE NOZZLE GUIDE VANES", "≈ 8% blocked", ["enough for the compressors to stall"], col=AMBER)),
    (["f5"], 0.8, card("THE TRAP", "More power, more glass", ["Climb power: a hotter fire, more ash melted", "At idle: below the melting point of the ash"], col=RED)),
    (["f6"], 0.8, card("THE ESCAPE", "Cold glass breaks", ["Fuel off: the engines cooled", "The glass went brittle and broke away", "After landing: about 40% of vanes still coated"], col=GREEN)),
    (["f7"], 0.8, quote("GE / USGS ANALYSIS, 1994", "decisive and skillful actions of the crew", "USGS Bulletin 2047")),
    ([], 2.2, chapter(7, "What changed")),
    (["g1"], 0.6, big_number("THE REPAIR", "≈ $80 million", ["all four engines replaced"], col=AMBER)),
    (["g2"], 0.8, quote("NTSB · PROBABLE CAUSE", "inadvertent encounter with volcanic ash cloud ... and subsequent compressor stalling of all engines", "NTSB ANC90FA020")),
    (["g3"], 0.8, quote("NTSB · FACTOR", "the lack of available information about the ash cloud to all personnel involved", "NTSB ANC90FA020")),
    (["g4"], 0.6, card("THE WARNING", "A fax", ["The volcano observatory had sent a warning", "The Dutch pilots did not see it"], col=AMBER)),
    (["g5"], 0.6, bars("ALASKA VOLCANO OBSERVATORY · BUDGET PER YEAR", [("Before", 0.5, DIM), ("After KLM 867", 6, LINE)], unit="million $", fmt="{}")),
    (["g6"], 0.8, card("ASH AND AVIATION", "Watching the sky", ["1991: first international symposium (USGS)", "Today: 9 Volcanic Ash Advisory Centres", "One of them in Anchorage"])),
    (["g7"], 0.8, card("IN ASH, TODAY", "Against instinct", ["Power back to idle", "Turn out of the cloud", "Restart the engines at once"], col=GREEN)),
    (["h1"], 0.6, timeline("KLM 867 · ALASKA STANDARD TIME", [("10:15", "Redoubt erupts"), ("11:40", "Descent"), ("11:46", "Into the ash"), ("11:48", "All engines out"), ("11:55", "All four back"), ("later", "Anchorage")])),
    (["h2"], 0.8, plane_card("PH-BFC", "245 people home")),
    ([], 1.5, title(SERIES, "KLM 867", "Boeing 747-400 · Amsterdam to Anchorage · 1989")),
    ([], 6.0, sources(["NTSB final report ANC90FA020 (1992) · Przedpelski & Casadevall, USGS Bulletin 2047 (1994), on the GE CF6-80C2 engines",
                       "USGS Fact Sheet 030-97 · US Senate hearing S. Hrg. 109-521 (2006), radio transcript and USGS testimony",
                       "Anchorage Daily News, 16 Dec 1989 · UAF Geophysical Institute (2019) · Times: Alaska Standard Time. Drawings are illustrations."])),
]

_AT = {k: i for i, (keys, _, _) in enumerate(SHOTS) for k in keys}

def cues(st, total):
    I = lambda k: st[_AT[k]]
    return [(sfx("cabin"), I("n1"), 0.3), (sfx("wind"), I("n4"), 0.4), (sfx("spool"), I("n5") + 0.4, 0.7), (sfx("wind"), I("n6"), 0.5),
            (sfx("hit"), I("n7"), 0.7), (sfx("cabin"), I("b2"), 0.3), (sfx("wind"), I("c3"), 0.5), (sfx("spool"), I("c6") + 0.4, 0.7),
            (sfx("chime"), I("d2"), 0.6), (sfx("wind"), I("d3"), 0.5), (sfx("spool"), I("e2"), 0.5), (sfx("spool"), I("e4"), 0.6),
            (sfx("hit"), I("e7"), 0.5), (sfx("hit"), I("f4"), 0.5), (sfx("hit"), st[-1], 0.6)]

from bbkit import shot_of
SHORTS = [{"title": "All four engines stopped. Over Alaska.", "a": shot_of(SHOTS, "n3"), "b": shot_of(SHOTS, "n6"),
           "intro": ["December nineteen eighty-nine. A KLM Boeing seven forty-seven with two hundred and forty-five people on board is descending towards Anchorage, Alaska."],
           "outro": "Two hundred and forty-five people, four silent engines, and mountains below. What could the crew still do?"},
          {"title": "Why ash turns jet engines into glass.", "a": shot_of(SHOTS, "f2"), "b": shot_of(SHOTS, "f5"),
           "intro": ["December nineteen eighty-nine. A KLM Boeing seven forty-seven flies into a cloud of volcanic ash over Alaska.",
                     "About a minute later, all four engines stop. Here is why."],
           "outro": "So how do you get four engines full of glass running again, with the mountains coming closer?"}]

if __name__ == "__main__":
    render(DIR, LINES, SHOTS, cues, f"{DIR}/blackbox_07_klm_867.mp4", short=SHORTS)
