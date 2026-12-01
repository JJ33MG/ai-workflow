"""The Black Box Files 2: British Airways Flight 9 (City of Edinburgh, 24 June 1982).
Facts: Wikipedia "British Airways Flight 009" and the sources it cites (Macarthur Job, Air Disaster Vol. 2, 1994;
Nicholas Faith, Black Box, 1998; Stanley Stewart, Emergency, 2002; London Gazette 49375; Telegraph and Times obituaries,
2024); BBC News Magazine, "When volcanic ash stopped a Jumbo at 37,000ft" (15 April 2010, interview with Capt Moody);
BBC News, "The captain who glided jumbo jet to safety through an erupting volcano" (24 June 2026; Moody's announcement
quoted word for word as here); Smithsonian Global Volcanism Program, SEAN Bulletin 7:6 (June 1982), Galunggung;
WMO Knowledge Hub, "Aviation hazards: volcanic ash clouds and gases" (International Airways Volcano Watch, 9 VAACs).
URLs: https://en.wikipedia.org/wiki/British_Airways_Flight_009 · http://news.bbc.co.uk/1/hi/magazine/8622099.stm ·
https://www.bbc.com/news/articles/cm2jzyn29vro · https://volcano.si.edu/showreport.cfm?doi=10.5479/si.GVP.SEAN198206-263140 ·
https://community.wmo.int/site/knowledge-hub/programmes-and-initiatives/aviation/aviation-hazards-volcanic-ash-clouds-and-gases
Nothing invented: where sources differ (length of the glide: 13, about 15 or 16 minutes; exact restart height; the number
of passengers) the script stays general. No Indonesian or UK investigation report was found online."""
import math, os, random, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bbkit import *

DIR = "/tmp/claude-0/blackbox/ep02"
TAG = "BRITISH AIRWAYS 9 · 24 JUNE 1982"
SERIES = "THE BLACK BOX FILES"
ENG = ["ENG 1", "ENG 2", "ENG 3", "ENG 4"]
ICE = (150, 190, 255)

LINES = [
    ("n1", "June the twenty-fourth, nineteen eighty-two. Thirty-seven thousand feet above the Indian Ocean, south of Java."),
    ("n2", "British Airways Flight 9. A Boeing 747, the City of Edinburgh, with two hundred and sixty-three people on board, on its way to Perth."),
    ("n3", "It is a calm night. The weather radar shows nothing at all."),
    ("n4", "Then a strange light begins to dance across the windscreen. A thin haze drifts into the cabin. And the engines start to glow from the inside."),
    ("n5", "Engine number four fails. Then number two. Then, almost together, numbers one and three."),
    ("n6", "Within a few minutes, one of the largest airliners in the world has become a glider."),
    ("n7", "Below them, the sea. Ahead, the mountains of Java. And nobody on board knows why it is happening."),
    ("n8", "What the captain told his passengers next has become one of the most famous announcements in aviation."),
    ("n9", "This is the story of British Airways Flight 9."),
    # 1 the long way round
    ("a1", "In nineteen eighty-two, Flight 9 was one of the longest routes British Airways flew. London to Auckland, with stops in Bombay, Kuala Lumpur, Perth and Melbourne."),
    ("a2", "Many passengers had been on board since London. In Kuala Lumpur, a fresh crew took over for the five-hour leg to Perth."),
    ("a3", "In command was Captain Eric Moody, forty-one years old. With him, Senior First Officer Roger Greaves, and Senior Engineer Officer Barry Townley-Freeman."),
    ("a4", "The forecast was good. They expected a quiet night across the Indian Ocean."),
    ("a5", "What nobody on board knew, was that a volcano on Java, called Galunggung, had been erupting on and off since April. On the ground, its eruptions had already destroyed villages, and driven tens of thousands of people from their homes."),
    ("a6", "That evening it erupted again. And the wind carried its ash high into the night sky, out over the sea, and across their path."),
    # 2 st elmo's fire
    ("b1", "Shortly before nine in the evening, local time, Captain Moody left the flight deck for a short break. He was soon called back."),
    ("b2", "Climbing the stairs of the jumbo, he saw puffs of what looked like smoke coming from the vents in the floor. And there was an acrid smell."),
    ("b3", "On the flight deck, the windscreen was alive with light. St. Elmo's fire. A discharge of static electricity."),
    ("b4", "Pilots see it now and then, in high, wispy cloud. But this, Moody said later, was more than they had ever seen before."),
    ("b5", "The weather radar showed clear skies. As a precaution, the crew switched on engine anti-ice, and the seat belt signs."),
    ("b6", "In the cabin, the haze grew thicker. At first, people took it for cigarette smoke. Then it began to smell of sulphur."),
    ("b7", "Passengers at the windows saw the engines lit up from within, with light shining forward through the fan blades."),
    # 3 all four engines
    ("c1", "Then engine number four surged, and flamed out. The crew ran the shutdown drill."),
    ("c2", "Less than a minute later, engine number two went. And then, within seconds, engines one and three."),
    ("c3", "All four engines had stopped. There was no fire, and no warning that made any sense. Nobody could tell them why."),
    ("c4", "Captain Moody needed time to think. He let the autopilot hold a gentle descent, and asked his first officer to send a mayday."),
    ("c5", "From thirty-seven thousand feet, the crew worked out that they could glide for about twenty-three minutes."),
    ("c6", "In Jakarta, the mayday was misunderstood at first, as if only one engine had failed. A Garuda Indonesia flight nearby relayed the message, before the controllers understood."),
    ("c7", "On the flight deck, the crew worked through the restart drill. Again, and again. Nothing happened."),
    # 4 a small problem
    ("d1", "Without engines, the cabin was slowly losing pressure. The oxygen masks dropped from the ceiling."),
    ("d2", "On the flight deck, First Officer Greaves's mask was broken. Its tube had come apart."),
    ("d3", "So Moody took the aircraft down quickly, towards air thick enough to breathe."),
    ("d4", "And then he picked up the microphone."),
    ("d5", "Ladies and gentlemen, this is your captain speaking. We have a small problem. All four engines have stopped. We are doing our damnedest to get them going again. I trust you are not in too much distress."),
    ("d6", "It has been called a masterpiece of understatement. And in the cabin, the crew kept people calm."),
    ("d7", "But some passengers quietly wrote notes to their families. Just in case."),
    # 5 the line at twelve thousand feet
    ("e1", "Java's south coast is lined with mountains. To cross them safely, the aircraft needed at least eleven and a half thousand feet."),
    ("e2", "So the crew drew a line. If the engines had not restarted by about twelve thousand feet, they would turn back out to sea, and try to put the 747 down on the water."),
    ("e3", "There were procedures for that. But nobody had ever ditched a Boeing 747."),
    ("e4", "The altimeter kept unwinding. Thirty thousand. Twenty thousand. Fifteen thousand."),
    ("e5", "And then, on yet another attempt, engine number four came back to life."),
    ("e6", "Moody used its power to slow the descent. Then engine three started. Then, one and two."),
    ("e7", "After roughly a quarter of an hour without power, Flight 9 had all four engines again. In Moody's own words, they had glided from thirty-seven thousand feet to twelve thousand."),
    # 6 landing blind
    ("f1", "The crew climbed to clear the mountains, and turned towards Halim airport in Jakarta."),
    ("f2", "Then the strange light came back on the windscreen. Engine number two began to surge, and had to be shut down again. The crew descended, and held twelve thousand feet."),
    ("f3", "Flight 9 would land on three engines."),
    ("f4", "But the ash had sandblasted the windscreen. Even though the night was clear, the pilots could hardly see through it."),
    ("f5", "And the vertical guidance of the landing system was not working. So First Officer Greaves called out how high they should be at each step of the distance to the runway. A glide path, built by hand."),
    ("f6", "Moody flew the approach almost entirely on instruments, with the runway lights just visible through a small strip of the windscreen."),
    ("f7", "Flight 9 touched down safely in Jakarta. On the ground, the glare of the floodlights turned the scoured glass opaque. They could not even taxi."),
    ("f8", "All two hundred and sixty-three people on board survived."),
    ("f9", "When they finally stepped off, the flight engineer knelt at the bottom of the steps, and kissed the ground. Moody asked him why. The Pope does it, he said. To which Moody replied: He flies Alitalia."),
    ("f10", "At home in England, the phone rang for Moody's wife, Pat. He told her they had had a bit of a whoopsie. But they were all safe."),
    # 7 what the ash had done
    ("g1", "It took about two days to confirm the cause. Volcanic ash, from Mount Galunggung."),
    ("g2", "Weather radar is built to find moisture. A dry ash cloud gives it almost nothing to see. And at night, neither could the crew."),
    ("g3", "Inside the engines, the ash had melted in the heat, and stuck to the inside. Choked of air, the engines flamed out."),
    ("g4", "But as the aircraft glided down, out of the cloud, the engines cooled. The melted ash hardened, and enough of it broke away for air to flow again."),
    ("g5", "The damage was severe. The tips of turbine blades had been ground away. But City of Edinburgh was repaired, and flew again."),
    ("g6", "The airspace around the volcano was closed for a few days, and then reopened. Nineteen days later, a Singapore Airlines 747 flew into ash from the same volcano. Three of its four engines stalled. It too landed safely in Jakarta."),
    ("g7", "After that, air routes were moved away from Galunggung. And the aviation world, with the meteorologists, built a global warning system. Today it is called the International Airways Volcano Watch."),
    ("g8", "Nine Volcanic Ash Advisory Centres now watch the skies for ash, all around the world."),
    # close
    ("i1", "Captain Moody received the Queen's Commendation for Valuable Service in the Air. The crew were also given medals by the British Air Line Pilots' Association."),
    ("i2", "Passengers and crew formed the Galunggung Gliding Club, and met for reunions for years. Two passengers, seated one row apart that night, later married."),
    ("i3", "Eric Moody stayed with British Airways until he retired in nineteen ninety-six. British Airways gave him the control column of City of Edinburgh as a keepsake. He died in two thousand and twenty-four, at the age of eighty-two."),
    ("i4", "So what made the difference that night? A crew that kept working the drill, over and over. A line drawn in advance, at twelve thousand feet. And a captain who chose calm words over frightening ones."),
    ("i5", "And there was luck. The glide carried them out of the cloud, into clean air. What the world learned that night became a warning system, so that no crew would have to count on that luck again."),
    ("i6", "Two hundred and sixty-three people came home. It had all begun with a small problem."),
    ("i7", "This has been The Black Box Files."),
]

# ---------- maps (lon/lat projected onto the 1920x1080 canvas; schematic) ----------
def J(lon, lat): return (120 + (lon - 98) * 93, 120 + (4 - lat) * 60)  # Java region, 98E-116E, 4N-11S
def WLD(lon, lat): return (60 + (lon + 10) * 9.2, 60 + (60 - lat) * 8.6)  # London to Auckland
def poly(f, pts): return [f(*p) for p in pts]

MALAYA = [(100.3, 6.5), (102.5, 6.0), (103.5, 4.0), (104.3, 1.4), (103.4, 1.3), (101.3, 2.8), (100.3, 4.5)]
SUMATRA = [(95.3, 5.6), (97.5, 5.2), (100.4, 2.2), (103.7, -1.0), (106.0, -3.0), (106.0, -5.8), (104.5, -5.9), (102.3, -4.0), (100.4, -1.0), (98.6, 1.7), (95.2, 3.0)]
JAVA = [(105.2, -6.8), (106.0, -5.9), (106.9, -6.0), (108.3, -6.2), (110.4, -6.9), (112.7, -6.9), (114.4, -7.7), (114.4, -8.7), (112.0, -8.3), (110.0, -8.1), (108.2, -7.8), (106.4, -7.4), (105.3, -6.9)]
BORNEO = [(108.8, 1.5), (109.6, -1.0), (110.5, -3.0), (114.5, -3.5), (116.5, -2.0), (117.5, 1.0), (116.0, 4.0), (113.0, 3.0), (110.0, 1.8)]
SEA = [[(0, 0), (1920, 0), (1920, 1080), (0, 1080)]]
JAVA_MAP = {
    "places": {"Kuala Lumpur": J(101.7, 3.1), "Jakarta": J(106.85, -6.2), "Galunggung": J(108.07, -7.25), "BA 9 · 37,000 ft": J(106.5, -8.9)},
    "land": [poly(J, MALAYA), poly(J, SUMATRA), poly(J, JAVA), poly(J, BORNEO)],
    "labels": [(J(99.0, -8.5), "INDIAN OCEAN"), (J(109.5, -4.8), "JAVA SEA"), (J(100.2, 0.4), "SUMATRA"), (J(110.6, -7.5), "JAVA"), (J(112.0, 0.5), "BORNEO"), (J(104.5, -10.3), "towards Perth ↓")],
}
AFRICA = [(-17, 21), (-5, 36), (10, 37), (32, 31), (43, 12), (51, 11), (40, -15), (35, -25), (20, -35), (12, -17), (9, 4), (-8, 4), (-17, 14)]
EURASIA = [(-10, 36), (-9, 44), (-5, 48), (0, 50), (5, 54), (10, 58), (30, 60), (60, 60), (100, 60), (140, 60), (141, 45), (122, 30), (120, 22), (108, 21), (106, 10), (100, 13),
           (103, 1.5), (98, 8), (98, 16), (92, 22), (88, 22), (80, 15), (77, 8), (72, 21), (66, 25), (57, 25), (56, 27), (50, 30), (48, 29), (52, 24), (59, 22), (52, 15), (43, 13),
           (35, 28), (32, 31), (20, 32), (10, 37), (-5, 36)]
BRITAIN = [(-5.7, 50), (1.7, 51), (1.7, 53), (-3, 58.6), (-6, 57), (-5, 54), (-3, 53.5), (-5, 51.7)]
AUSTRALIA = [(114, -22), (114, -34), (118, -35), (123, -34), (131, -31.5), (138, -35), (141, -38), (146, -39), (150, -37.5), (153, -28), (153, -25), (146, -19), (142, -10.7),
             (141, -17), (136, -12), (130, -12), (126, -14), (122, -17)]
NZ_N = [(172.7, -34.4), (176, -37.5), (178.5, -37.7), (177, -39.5), (175, -41.5), (174.6, -39), (173.8, -39.2), (174.6, -37)]
NZ_S = [(172.7, -40.5), (174.3, -41.7), (173, -43.6), (171, -45), (169, -46.6), (166.5, -46), (168, -44), (171, -42)]
WORLD = {
    "places": {"London": WLD(-0.45, 51.5), "Bombay": WLD(72.9, 19.1), "Kuala Lumpur": WLD(101.7, 3.1), "Perth": WLD(115.9, -32), "Melbourne": WLD(145, -37.8), "Auckland": WLD(174.8, -36.9)},
    "land": [poly(WLD, p) for p in (AFRICA, EURASIA, BRITAIN, AUSTRALIA, NZ_N, NZ_S, SUMATRA, JAVA, BORNEO)],
    "labels": [(WLD(70, -10), "INDIAN OCEAN"), (WLD(15, 50), "EUROPE"), (WLD(122, -25), "AUSTRALIA")],
}
ROUTE = ["London", "Bombay", "Kuala Lumpur", "Perth", "Melbourne", "Auckland"]

def java_map(route, glide=None, progress_s=4.0, glide_s=3.0):
    return route_map(TAG, JAVA_MAP["places"], route, glide=glide, land=JAVA_MAP["land"], water=SEA, labels=JAVA_MAP["labels"], progress_s=progress_s, glide_s=glide_s)

# ---------- scenes only this episode needs ----------
def night(d):
    d.rectangle([Q(0, 0), Q(W, H)], fill=(6, 8, 14))
    rnd = random.Random(7)
    for _ in range(120):
        x, y = rnd.uniform(0, W), rnd.uniform(0, H)
        d.ellipse([Q(x - 1.5, y - 1.5), Q(x + 1.5, y + 1.5)], fill=(70, 80, 100))

PANES = ([(420, 300), (930, 260), (930, 700), (470, 740)], [(990, 260), (1500, 300), (1450, 740), (990, 700)])
INSIDE = ((480, 920), (1000, 1440))  # x range safely inside each pane, y 310..690

def windscreen_frame(d, fill):
    for p in PANES: d.polygon([Q(*q) for q in p], fill=fill, outline=LINE)
    for p in PANES: d.line([Q(*q) for q in p + [p[0]]], fill=LINE, width=int(6 * S))
    d.line([Q(300, 800), Q(1620, 800)], fill=DIM, width=int(4 * S))  # glareshield

def elmo(d, t):
    """St. Elmo's fire: flickering static discharge on the windscreen."""
    night(d); stamp(d, "FLIGHT DECK · 37,000 FT · NIGHT")
    windscreen_frame(d, (8, 12, 24))
    rnd = random.Random(int(t * 12))
    for x0, x1 in INSIDE:
        for _ in range(9):
            x, y = rnd.uniform(x0, x1), rnd.uniform(320, 680)
            pts = [(x, y)]
            for _ in range(6):
                x = min(x1, max(x0, x + rnd.uniform(-40, 40))); y = min(690, max(310, y + rnd.uniform(-35, 35)))
                pts.append((x, y))
            col = ICE if rnd.random() > 0.3 else (230, 240, 255)
            d.line([Q(*p) for p in pts], fill=col, width=int(2 * S))
        for _ in range(25):
            x, y = rnd.uniform(x0, x1), rnd.uniform(315, 685)
            d.ellipse([Q(x - 3, y - 3), Q(x + 3, y + 3)], fill=ICE)
    d.text(Q(960, 900), "St. Elmo's fire: static electricity on the windscreen", font=font("Medium", 36), fill=DIM, anchor="mm")

def radar(d, t):
    """A weather radar sector that sweeps and finds nothing."""
    grid(d); stamp(d, "WEATHER RADAR")
    cx, cy, r = 960, 860, 560
    d.pieslice([Q(cx - r, cy - r), Q(cx + r, cy + r)], 200, 340, fill=(6, 18, 12), outline=GREEN, width=int(3 * S))
    for k in (0.33, 0.66):
        rr = r * k; d.arc([Q(cx - rr, cy - rr), Q(cx + rr, cy + rr)], 200, 340, fill=(40, 90, 60), width=int(2 * S))
    a = math.radians(200 + 140 * (0.5 + 0.5 * math.sin(t * 1.4)))
    d.line([Q(cx, cy), Q(cx + r * math.cos(a), cy + r * math.sin(a))], fill=GREEN, width=int(4 * S))
    d.text(Q(960, 930), "NO WEATHER RETURNS", font=font("Bold", 40, mono=True), fill=GREEN, anchor="mm")

def engine_glow(d, t):
    """An engine seen from the front, glowing from inside, light through the fan blades."""
    night(d); stamp(d, "ROLLS-ROYCE RB211 · SEEN FROM THE CABIN")
    cx, cy = 960, 500
    k = 0.65 + 0.35 * math.sin(t * 7) * math.sin(t * 2.3)
    for i in range(14):
        r = 330 - i * 18; a = (i / 14) * k
        col = tuple(int(c * a + b * (1 - a)) for c, b in zip((150, 200, 255), (6, 8, 14)))
        d.ellipse([Q(cx - r, cy - r), Q(cx + r, cy + r)], fill=col)
    d.ellipse([Q(cx - 230, cy - 230), Q(cx + 230, cy + 230)], outline=LINE, width=int(6 * S))
    rot = t * 0.4  # the stroboscopic look: blades seem to turn slowly
    for b in range(22):
        a = rot + b * 2 * math.pi / 22
        d.line([Q(cx + 50 * math.cos(a), cy + 50 * math.sin(a)), Q(cx + 220 * math.cos(a + 0.25), cy + 220 * math.sin(a + 0.25))], fill=(20, 26, 40), width=int(9 * S))
    d.ellipse([Q(cx - 50, cy - 50), Q(cx + 50, cy + 50)], fill=(20, 26, 40), outline=LINE, width=int(3 * S))
    d.text(Q(960, 900), "lit up from within, with light shining forward through the fan", font=font("Medium", 34), fill=DIM, anchor="mm")

def ash_night(d, t):
    """The 747 flying into a cloud of ash it cannot see."""
    night(d); stamp(d, "VOLCANIC ASH · INVISIBLE IN THE DARK")
    rnd = random.Random(3)
    for _ in range(700):
        x0, y = rnd.uniform(0, 2100), rnd.uniform(200, 900); sp = rnd.uniform(60, 160)
        x = (x0 - t * sp) % 2100 - 90
        g = rnd.randint(55, 95)
        d.ellipse([Q(x - 2.5, y - 2.5), Q(x + 2.5, y + 2.5)], fill=(g, g, g + 5))
    plane_side(d, 900 + 15 * math.sin(t * 0.7), 540, s=0.9)
    d.text(Q(960, 980), "a dry cloud of volcanic ash, carried out over the sea", font=font("Medium", 34), fill=DIM, anchor="mm")

def dial(d, cx, cy, r, n, label, col, note=None):
    d.arc([Q(cx - r, cy - r), Q(cx + r, cy + r)], 150, 390, fill=DIM, width=int(10 * S))
    if n > 0.01: d.arc([Q(cx - r, cy - r), Q(cx + r, cy + r)], 150, 150 + 240 * n * 0.92, fill=col, width=int(10 * S))
    d.text(Q(cx, cy), f"{int(92 * n)}%", font=font("Bold", int(64 * r / 200), mono=True), fill=col, anchor="mm")
    d.text(Q(cx, cy + r * 0.6), label, font=font("Bold", 22, mono=True), fill=DIM, anchor="mm")
    if note: d.text(Q(cx, cy - r - 50), note, font=font("Bold", 26, mono=True), fill=AMBER, anchor="mm")

def restart_gauges(on_at, dead=()):
    """The reverse of gauges(): dials spool up at their on_at second (None = stays dead)."""
    def draw(d, t):
        grid(d); stamp(d, "ENGINE INDICATION · RELIGHT")
        gap = 400
        for i, name in enumerate(ENG):
            cx = 160 + gap * (i + 0.5); on = on_at[i]
            n = 0.0 if on is None or t < on else min(1.0, (t - on) / 2.5)
            note = "RELIGHT" if on is not None and t >= on and int(t * 3) % 2 == 0 else ("SHUT DOWN" if i in dead else None)
            dial(d, cx, 540, 150, n, name, GREEN if n > 0.2 else RED, note)
    return draw

def masks(d, t):
    """Cabin cross-section: oxygen masks drop from the ceiling."""
    grid(d); stamp(d, "CABIN · PRESSURE FALLING")
    d.ellipse([Q(560, 160), Q(1360, 960)], outline=LINE, width=int(4 * S))
    d.line([Q(600, 360), Q(1320, 360)], fill=DIM, width=int(3 * S))  # ceiling panels
    d.line([Q(620, 780), Q(1300, 780)], fill=LINE, width=int(4 * S))  # floor
    k = ease(t / 1.2)
    for i, x in enumerate((680, 760, 840, 1080, 1160, 1240)):
        d.rounded_rectangle([Q(x - 32, 620), Q(x + 32, 780)], radius=int(10 * S), outline=LINE, width=int(3 * S))
        sw = 10 * math.sin(t * 3 + i) * (1 - min(1, t / 4))
        ex, ey = x + sw, 370 + 170 * k
        d.line([Q(x, 362), Q(ex, ey)], fill=DIM, width=int(2 * S))
        d.ellipse([Q(ex - 18, ey), Q(ex + 18, ey + 30)], fill=AMBER)
    d.text(Q(960, 1010), "no engines, no pressurisation: oxygen masks drop", font=font("Medium", 34), fill=DIM, anchor="mm")

def ditch_line(d, t):
    """Cross-section: the sea, Java's mountains, and the height at which they would turn back."""
    grid(d); stamp(d, "THE DECISION · ILLUSTRATION, NOT TO SCALE")
    Y = lambda ft: 880 - ft / 40000 * 640
    d.rectangle([Q(220, 880), Q(1120, 960)], fill=WATER, outline=LAND)
    d.text(Q(400, 920), "INDIAN OCEAN", font=font("Bold", 24, mono=True), fill=DIM, anchor="mm")
    d.polygon([Q(1120, 960), Q(1120, 880), Q(1260, Y(6000)), Q(1360, Y(9500)), Q(1450, Y(7000)), Q(1560, Y(10000)), Q(1680, Y(6500)), Q(1780, Y(8000)), Q(1800, 960)],
              fill=(26, 34, 50), outline=LAND)
    d.text(Q(1460, 830), "Java's mountains", font=font("SemiBold", 28), fill=LINE, anchor="mm")
    d.text(Q(1460, 868), "≥ 11,500 ft needed to cross", font=font("Medium", 24), fill=LINE, anchor="mm")
    y12 = Y(12000)
    for x in range(220, 1800, 40): d.line([Q(x, y12), Q(x + 22, y12)], fill=RED, width=int(3 * S))
    d.text(Q(1040, y12 - 44), "≈ 12,000 ft: no engines by here → turn back to sea", font=font("SemiBold", 28), fill=RED)
    d.text(Q(200, Y(37000)), "37,000", font=font("Bold", 24, mono=True), fill=DIM, anchor="rm")
    d.text(Q(200, y12), "12,000", font=font("Bold", 24, mono=True), fill=DIM, anchor="rm")
    k = ease(t / 5.0); x0, y0, x1, y1 = 260, Y(37000), 1000, Y(12600)
    x, y = x0 + (x1 - x0) * k, y0 + (y1 - y0) * k
    d.line([Q(x0, y0), Q(x, y)], fill=AMBER, width=int(4 * S))
    d.polygon([Q(x - 14, y - 8), Q(x + 16, y), Q(x - 14, y + 8)], fill=AMBER)

def altimeter(d, t):
    """Altitude digits unwinding from 30,000 to 15,000 ft, with a needle."""
    grid(d); stamp(d, "ALTITUDE · NO ENGINES")
    ft = 30000 - 15000 * ease(t / 4.0)
    d.text(Q(1180, 470), f"{int(ft // 100 * 100):,}", font=font("ExtraBold", 190, mono=True), fill=PAPER, anchor="mm")
    d.text(Q(1180, 640), "feet, and falling", font=font("Medium", 40), fill=DIM, anchor="mm")
    cx, cy, r = 470, 540, 230
    d.ellipse([Q(cx - r, cy - r), Q(cx + r, cy + r)], outline=LINE, width=int(5 * S))
    for i in range(10):
        a = math.radians(-90 + i * 36)
        d.line([Q(cx + (r - 30) * math.cos(a), cy + (r - 30) * math.sin(a)), Q(cx + r * math.cos(a), cy + r * math.sin(a))], fill=LINE, width=int(3 * S))
        d.text(Q(cx + (r - 60) * math.cos(a), cy + (r - 60) * math.sin(a)), str(i), font=font("Bold", 30, mono=True), fill=DIM, anchor="mm")
    a = math.radians(-90 + (ft % 1000) / 1000 * 360)
    d.line([Q(cx, cy), Q(cx + (r - 40) * math.cos(a), cy + (r - 40) * math.sin(a))], fill=AMBER, width=int(6 * S))
    d.ellipse([Q(cx - 12, cy - 12), Q(cx + 12, cy + 12)], fill=AMBER)

def sandblasted(d, t):
    """The scoured windscreen: frosted almost everywhere, a narrow clearer strip with the runway lights."""
    night(d); stamp(d, "HALIM, JAKARTA · FINAL APPROACH")
    windscreen_frame(d, (64, 66, 74))
    rnd = random.Random(5)
    for x0, x1 in INSIDE:
        for _ in range(1500):
            x, y = rnd.uniform(x0, x1), rnd.uniform(310, 690)
            g = rnd.randint(85, 150)
            d.ellipse([Q(x - 2, y - 2), Q(x + 2, y + 2)], fill=(g, g, g + 6))
    sx0, sx1, sy0, sy1 = 520, 880, 600, 660  # the small strip that is still clear
    d.rectangle([Q(sx0, sy0), Q(sx1, sy1)], fill=(8, 12, 24))
    k = ease(t / 6.0); spread = 40 + 120 * k
    for i in range(8):
        f = i / 7
        for side in (-1, 1):
            x = 700 + side * (6 + spread * f * 0.6); y = sy0 + 12 + 40 * f
            if sx0 < x < sx1: d.ellipse([Q(x - 4, y - 4), Q(x + 4, y + 4)], fill=AMBER)
    for p in PANES: d.line([Q(*q) for q in p + [p[0]]], fill=LINE, width=int(6 * S))
    d.text(Q(960, 900), "sandblasted by the ash: only a small strip still clear", font=font("Medium", 36), fill=DIM, anchor="mm")

def handmade_glidepath(d, t):
    """Distance checks along the approach, each one with the height to be at."""
    grid(d); stamp(d, "APPROACH · NO VERTICAL GUIDANCE (ILLUSTRATION)")
    d.line([Q(200, 860), Q(1760, 860)], fill=DIM, width=int(3 * S))
    d.rectangle([Q(1500, 852), Q(1760, 868)], fill=LINE)
    d.text(Q(1630, 900), "runway", font=font("Medium", 28), fill=DIM, anchor="mm")
    x0, y0, x1, y1 = 240, 360, 1500, 860
    for x in range(x0, x1, 40):
        f = (x - x0) / (x1 - x0); g = (x + 22 - x0) / (x1 - x0)
        d.line([Q(x, y0 + (y1 - y0) * f), Q(x + 22, y0 + (y1 - y0) * g)], fill=DIM, width=int(2 * S))
    k = ease(t / 6.0); px, py = x0 + (x1 - x0) * k, y0 + (y1 - y0) * k
    for i in range(6):
        cx = x0 + 60 + i * 220; f = (cx - x0) / (x1 - x0); cy = y0 + (y1 - y0) * f
        passed = px >= cx
        d.line([Q(cx, 860), Q(cx, cy)], fill=GREEN if passed else (40, 48, 64), width=int(2 * S))
        d.ellipse([Q(cx - 9, cy - 9), Q(cx + 9, cy + 9)], fill=GREEN if passed else DIM)
        d.text(Q(cx, 890), "distance", font=font("Bold", 18, mono=True), fill=DIM, anchor="mm")
        if passed: d.text(Q(cx + 14, cy - 34), "height ✓", font=font("Bold", 22, mono=True), fill=GREEN)
    d.polygon([Q(px - 16, py - 12), Q(px + 18, py + 4), Q(px - 10, py + 12)], fill=AMBER)
    d.text(Q(960, 230), "First Officer Greaves: at this distance, this height", font=font("SemiBold", 36), fill=LINE, anchor="mm")

def ash_engine(cooling=False):
    """Schematic engine core: ash melts and sticks (hot) / hardens and breaks away (cooling)."""
    def draw(d, t):
        grid(d); stamp(d, "INSIDE THE ENGINE · SCHEMATIC")
        top, bot = 420, 660
        d.rectangle([Q(300, top), Q(1620, bot)], outline=LINE, width=int(4 * S))
        for x, name in ((550, "compressor"), (1000, "combustion"), (1410, "turbine")):
            d.text(Q(x, top - 40), name, font=font("Medium", 30), fill=DIM, anchor="mm")
        d.line([Q(800, top), Q(800, bot)], fill=DIM, width=int(2 * S)); d.line([Q(1200, top), Q(1200, bot)], fill=DIM, width=int(2 * S))
        rnd = random.Random(9)
        if not cooling:
            th = 8 + 22 * ease(t / 5.0)
            d.rectangle([Q(800, top + 3), Q(1620, top + 3 + th)], fill=(200, 110, 40)); d.rectangle([Q(800, bot - 3 - th), Q(1620, bot - 3)], fill=(200, 110, 40))
            for _ in range(90):
                x0, y = rnd.uniform(0, 1320), rnd.uniform(top + 40, bot - 40); sp = rnd.uniform(150, 260)
                x = 300 + (x0 + t * sp) % 1320
                col = (110, 110, 115) if x < 800 else AMBER
                d.ellipse([Q(x - 4, y - 4), Q(x + 4, y + 4)], fill=col)
            d.text(Q(960, 800), "the ash melts in the heat and sticks inside", font=font("Medium", 36), fill=AMBER, anchor="mm")
        else:
            th = 30
            for x in range(800, 1620, 40):
                drop = max(0.0, t - rnd.uniform(0.3, 4.0)) * 60
                if drop < 160:
                    d.rectangle([Q(x + drop * 1.5, top + 3 + drop * 0.4), Q(x + 34 + drop * 1.5, top + 3 + th + drop * 0.4)], fill=(120, 120, 128))
                    d.rectangle([Q(x + drop * 1.5, bot - 3 - th - drop * 0.4), Q(x + 34 + drop * 1.5, bot - 3 - drop * 0.4)], fill=(120, 120, 128))
            d.text(Q(960, 800), "cooling in the glide, it hardens and breaks away", font=font("Medium", 36), fill=LINE, anchor="mm")
    return draw

def journey(d, t):
    timeline("FLIGHT 9 · LONDON TO AUCKLAND", [("LHR", "London Heathrow"), ("BOM", "Bombay"), ("KUL", "Kuala Lumpur: new crew"), ("PER", "Perth"), ("MEL", "Melbourne"), ("AKL", "Auckland")])(d, t)

def aftermath(d, t):
    timeline("GALUNGGUNG · 1982", [("5 APR", "Eruptions begin"), ("24 JUN", "BA 9 loses all four engines"), ("2 DAYS", "Ash confirmed as the cause"), ("DAYS", "Airspace closed, then reopened"), ("13 JUL", "Singapore Airlines 747"), ("THEN", "Routes moved away")])(d, t)

def moody_life(d, t):
    timeline("CAPTAIN ERIC MOODY", [("1982", "Flight 9"), ("1983", "Queen's Commendation"), ("1996", "Retires from BA, keeps the yoke"), ("2024", "Dies, aged 82")])(d, t)

SHOTS = [
    (["n1"], 0.6, date_card("24 JUNE 1982", "37,000 ft · Indian Ocean, south of Java")),
    (["n2"], 0.5, plane_card("G-BDXH · BOEING 747-236B · CITY OF EDINBURGH", "263 people on board · bound for Perth", engines=4)),
    (["n3"], 0.4, radar),
    (["n4"], 0.6, split(3.4, elmo, engine_glow)),
    (["n5"], 1.6, gauges("ENGINE INDICATION", ENG, [2.6, 1.6, 2.8, 0.6], warn=["FLAMEOUT"] * 4)),
    (["n6"], 0.8, plane_card("NO ENGINES · 37,000 FT", "a glider")),
    (["n7"], 0.8, java_map(["Kuala Lumpur", "BA 9 · 37,000 ft"], progress_s=0.1)),
    (["n8"], 1.0, quote("THE ANNOUNCEMENT", "\"We have a small problem.\"", "Captain Eric Moody")),
    (["n9"], 2.0, title(SERIES, "British Airways Flight 9", "The night all four engines stopped · 1982")),
    ([], 2.2, chapter(1, "The long way round")),
    (["a1"], 0.6, route_map("BRITISH AIRWAYS FLIGHT 9 · 1982", WORLD["places"], ROUTE, land=WORLD["land"], water=SEA, labels=WORLD["labels"], progress_s=7.0)),
    (["a2"], 0.5, journey),
    (["a3"], 0.6, card("THE FLIGHT DECK · FROM KUALA LUMPUR", "The crew", ["Captain Eric Moody, 41", "Senior First Officer Roger Greaves", "Senior Engineer Officer Barry Townley-Freeman"])),
    (["a4"], 0.5, java_map(["Kuala Lumpur", "BA 9 · 37,000 ft"], progress_s=4.0)),
    (["a5"], 0.6, big_number("MOUNT GALUNGGUNG · WEST JAVA", "Since April", ["explosive eruptions, on and off"], col=RED)),
    (["a6"], 0.6, ash_night),
    ([], 2.2, chapter(2, "St. Elmo's fire")),
    (["b1"], 0.5, date_card("20:40 · JAKARTA TIME", "shortly before nine in the evening")),
    (["b2"], 0.5, card("UPPER DECK STAIRS", "Something is wrong", ["Puffs of 'smoke' from the floor vents", "An acrid smell"])),
    (["b3"], 0.6, elmo),
    (["b4"], 0.5, quote("CAPTAIN ERIC MOODY · BBC, 2010", "It developed into something more than we'd ever seen before.", "Captain Eric Moody")),
    (["b5"], 0.5, radar),
    (["b6"], 0.5, card("PASSENGER CABIN", "A haze", ["First taken for cigarette smoke", "Growing thicker", "A smell of sulphur"])),
    (["b7"], 0.8, engine_glow),
    ([], 2.2, chapter(3, "All four engines")),
    (["c1"], 0.6, gauges("ENGINE INDICATION", ENG, [None, None, None, 0.8], warn=["", "", "", "ENG 4 FLAMEOUT"])),
    (["c2"], 1.4, gauges("ENGINE INDICATION", ENG, [2.6, 0.6, 2.8, -5], warn=["FLAMEOUT"] * 4)),
    (["c3"], 1.0, big_number("ENGINES RUNNING", "0", ["out of four", "no fire · no warning that made sense"], col=RED)),
    (["c4"], 0.5, plane_card("AUTOPILOT · GENTLE DESCENT", "mayday, mayday, mayday", engines=4)),
    (["c5"], 0.6, big_number("GLIDE FROM 37,000 FT", "≈ 23 min", ["the crew's estimate"])),
    (["c6"], 0.6, card("JAKARTA AREA CONTROL", "Misunderstood", ["Heard as: only engine number four had failed", "A nearby Garuda Indonesia flight relayed the call"])),
    (["c7"], 0.8, gauges("RESTART DRILL", ENG, [-5, -5, -5, -5], warn=["NO RELIGHT"] * 4)),
    ([], 2.2, chapter(4, "A small problem")),
    (["d1"], 0.5, masks),
    (["d2"], 0.5, card("FLIGHT DECK", "A broken mask", ["First Officer Greaves: the tube had come apart"])),
    (["d3"], 0.5, altitude("RAPID DESCENT (ILLUSTRATION)", [(0, 37000), (2, 35500), (4, 32000), (6, 27000), (8, 21500)], marks=[(4, "down, towards breathable air")])),
    (["d4"], 0.6, plane_card("PASSENGER ADDRESS", "the captain picks up the microphone", engines=4)),
    (["d5"], 1.4, quote("BRITISH AIRWAYS 9 · PASSENGER ANNOUNCEMENT", "We have a small problem. All four engines have stopped.", "Captain Eric Moody")),
    (["d6"], 0.5, card("THE CABIN", "\"A masterpiece of understatement\"", ["The cabin crew kept people calm"])),
    (["d7"], 1.0, card("THE CABIN", "Just in case", ["Some passengers wrote notes to their families"])),
    ([], 2.2, chapter(5, "Twelve thousand feet")),
    (["e1"], 0.5, java_map(["Kuala Lumpur", "BA 9 · 37,000 ft"], glide=("BA 9 · 37,000 ft", "Jakarta"), progress_s=0.1, glide_s=4.0)),
    (["e2"], 0.6, ditch_line),
    (["e3"], 0.6, card("DITCHING", "Never tried", ["Procedures existed", "No Boeing 747 had ever ditched"])),
    (["e4"], 0.6, altimeter),
    (["e5"], 0.6, restart_gauges([None, None, None, 0.8])),
    (["e6"], 0.6, restart_gauges([3.2, 3.8, 1.8, -5])),
    (["e7"], 0.8, altitude("THE GLIDE (ILLUSTRATION)", [(0, 37000), (3, 33000), (6, 27000), (9, 20000), (11, 16000), (13, 13000), (14, 12000), (16, 12400)],
                         marks=[(0, "all four engines stop"), (13.5, "engine 4 restarts")])),
    ([], 2.2, chapter(6, "Landing blind")),
    (["f1"], 0.5, java_map(["BA 9 · 37,000 ft", "Jakarta"], progress_s=3.0)),
    (["f2"], 0.8, split(3.0, elmo, gauges("ENGINE INDICATION", ENG, [None, 0.6, None, None], warn=["", "ENG 2 SURGE", "", ""]))),
    (["f3"], 0.6, big_number("APPROACH TO JAKARTA", "3 of 4", ["engines running"], col=LINE)),
    (["f4"], 0.6, sandblasted),
    (["f5"], 0.8, handmade_glidepath),
    (["f6"], 0.6, sandblasted),
    (["f7"], 0.6, card("HALIM PERDANAKUSUMA, JAKARTA", "Down safely", ["Floodlight glare: the windscreen turned opaque", "Too blind even to taxi"])),
    (["f8"], 1.4, big_number("BRITISH AIRWAYS 9", "263", ["people on board", "all survived"], col=GREEN)),
    (["f9", "f10"], 0.8, card("JAKARTA · THAT NIGHT", "Afterwards", ["The flight engineer kisses the ground: 'The Pope does it'", "Moody: 'He flies Alitalia'", "A call home: 'a bit of a whoopsie', but all safe"])),
    ([], 2.2, chapter(7, "What the ash had done")),
    (["g1"], 0.5, big_number("THE CAUSE", "Volcanic ash", ["from Mount Galunggung"], col=RED)),
    (["g2"], 0.6, radar),
    (["g3"], 0.6, ash_engine()),
    (["g4"], 0.8, ash_engine(cooling=True)),
    (["g5"], 0.5, card("ENGINE INSPECTION", "Sandblasted", ["Turbine blade tips ground away", "Windscreen scoured", "The aircraft was repaired, and flew again"])),
    (["g6"], 0.6, aftermath),
    (["g7"], 0.6, card("ICAO · WMO", "International Airways Volcano Watch", ["Volcano observers, meteorologists and air traffic control", "Warnings to pilots", "Routes around the ash"])),
    (["g8"], 0.8, big_number("VOLCANIC ASH ADVISORY CENTRES", "9", ["watching the skies worldwide", "Anchorage · Buenos Aires · Darwin · London · Montreal · Tokyo · Toulouse · Washington · Wellington"], col=LINE)),
    (["i1"], 0.6, card("AWARDS", "Recognised", ["Captain Moody: Queen's Commendation for Valuable Service in the Air", "Crew: medals from the British Air Line Pilots' Association"])),
    (["i2"], 0.6, card("AFTERWARDS", "The Galunggung Gliding Club", ["Reunions of passengers and crew", "Two passengers, one row apart, later married"])),
    (["i3"], 0.6, moody_life),
    (["i4"], 0.6, card("THE BLACK BOX FILES", "What made the difference", ["A crew that kept working the drill", "A line drawn in advance: 12,000 ft", "Calm words in the cabin"])),
    (["i5"], 0.6, java_map(["BA 9 · 37,000 ft", "Jakarta"], progress_s=4.0)),
    (["i6"], 0.8, plane_card("G-BDXH · CITY OF EDINBURGH", "263 people home", engines=4)),
    (["i7"], 1.5, title(SERIES, "British Airways Flight 9", "The night all four engines stopped · 1982")),
    ([], 5.0, sources(["Wikipedia, 'British Airways Flight 009', and its sources (M. Job, Air Disaster Vol. 2; N. Faith, Black Box; London Gazette 49375)",
                       "BBC News, 'When volcanic ash stopped a Jumbo at 37,000ft' (2010) · BBC News, 'The captain who glided jumbo jet to safety' (2026)",
                       "Smithsonian Global Volcanism Program, Galunggung report, June 1982 · WMO, 'Aviation hazards: volcanic ash clouds and gases'",
                       "Drawings are illustrations, not to scale."])),
]

def cues(st, total):
    return [(sfx("cabin"), st[1], 0.3), (sfx("chime"), st[3] + 3.4, 0.4), (sfx("chime"), st[4] + 0.6, 0.6), (sfx("spool"), st[4] + 0.6, 0.6),
            (sfx("wind"), st[5], 0.4), (sfx("hit"), st[8], 0.7), (sfx("cabin"), st[11], 0.25), (sfx("wind"), st[15], 0.3),
            (sfx("chime"), st[25] + 0.8, 0.6), (sfx("spool"), st[25] + 0.8, 0.6), (sfx("spool"), st[26] + 0.6, 0.6), (sfx("wind"), st[28], 0.4),
            (sfx("cabin"), st[33], 0.3), (sfx("chime"), st[33] + 0.3, 0.5), (sfx("wind"), st[44], 0.4), (sfx("spool"), st[45] + 0.8, 0.6),
            (sfx("spool"), st[46] + 1.8, 0.5), (sfx("chime"), st[50] + 3.6, 0.5), (sfx("wind"), st[53], 0.3), (sfx("hit"), st[55] + 0.5, 0.6), (sfx("hit"), st[73], 0.6)]

if __name__ == "__main__":
    render(DIR, LINES, SHOTS, cues, f"{DIR}/blackbox_02_ba9.mp4", short=("All four engines stopped at 37,000 ft", 0, 7))
