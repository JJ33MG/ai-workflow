"""The Black Box Files 3: British Airways Flight 5390 (BAC One-Eleven G-BJRT, 10 June 1990).
Facts: AAIB Aircraft Accident Report 1/92, "Report on the accident to BAC One-Eleven, G-BJRT over Didcot,
Oxfordshire on 10 June 1990" (Air Accidents Investigation Branch, February 1992):
https://assets.publishing.service.gov.uk/media/5422faa7e5274a131400078d/1-1992_G-BJRT_2_.pdf
(index page https://www.gov.uk/aaib-reports/1-1992-bac-one-eleven-g-bjrt-10-june-1990).
Crew names, Ogden's account and Lancaster's return to flying: Wikipedia "British Airways Flight 5390"
(https://en.wikipedia.org/wiki/British_Airways_Flight_5390) and the interview with Nigel Ogden,
"This is your captain screaming", The Sydney Morning Herald, 5 February 2005
(https://www.smh.com.au/world/this-is-your-captain-screaming-20050205-gdkmtm.html). Case study: code7700.com.
Times in the report are UTC; the narration uses local time (BST, UTC+1). Nothing invented: where a detail was
not sure (who exactly held the captain when, the awards to individual cabin crew, the exact descent profile),
the script leaves it out or says it generally. The co-pilot's name is spelled Atchison in most press reports
(Wikipedia currently has Aitchison)."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bbkit import *

DIR = "/tmp/claude-0/blackbox/ep03"
TAG = "BRITISH AIRWAYS 5390 · 10 JUNE 1990"
SERIES = "THE BLACK BOX FILES"

LINES = [
    ("n1", "Sunday the tenth of June, nineteen ninety. Seventeen thousand feet above Oxfordshire, and still climbing."),
    ("n2", "British Airways Flight fifty-three ninety. A BAC One-Eleven, on its way from Birmingham to Málaga, with eighty-one passengers and six crew."),
    ("n3", "In the cabin, the crew are preparing to serve a meal and drinks. In the cockpit, both pilots have released their shoulder harnesses."),
    ("n4", "Then there is a loud bang. And the cabin fills with mist."),
    ("n5", "The captain's windscreen has gone. And the captain has gone with it. Halfway out of the aircraft."),
    ("n6", "Behind it lies a job done two nights earlier, by one man, working alone, with a handful of bolts that looked right. And were not."),
    ("n7", "What happened next depended on a co-pilot flying alone, and a cabin crew who refused to let go."),
    ("n8", "This is the story of British Airways Flight fifty-three ninety."),
    # 1 the night shift
    ("a1", "The aircraft was a BAC One-Eleven, built in nineteen seventy-one. Registration: Golf Bravo Juliet Romeo Tango."),
    ("a2", "On the night of the eighth of June, it stood in a maintenance bay at Birmingham Airport, nose to the hangar doors. Its left windscreen, the captain's, was due to be replaced."),
    ("a3", "The night shift was short of staff. The shift maintenance manager sent his two airframe engineers to fix a leak on another aircraft, and decided to change the windscreen himself."),
    ("a4", "He was an experienced engineer. Ten years in the Royal Air Force, twenty-three with British Airways, and a record his employer called exemplary."),
    ("a5", "But this was his first night shift in about five weeks. That evening, he had slept for an hour and a half."),
    ("a6", "He had changed this kind of windscreen around six times before. He glanced at the maintenance manual. It confirmed what he already believed. A straightforward job."),
    # 2 the bolts
    ("b1", "The windscreen was held in place by ninety small bolts. Some of the old ones were damaged or corroded, so he decided to replace them all."),
    ("b2", "He took one of the old bolts to the stores and found its part number. A two-eleven, seven D."),
    ("b3", "The stores supervisor, who had been in the job for sixteen years, told him that this windscreen was fitted with a different bolt. A two-eleven, eight D. He did not press the point."),
    ("b4", "The engineer decided that, since seven Ds had come out, seven Ds would go back in."),
    ("b5", "What nobody knew was that the old windscreen, fitted four years earlier, had itself been held mostly by the wrong bolts. Each one a tenth of an inch too short."),
    ("b6", "There were not enough of them in the store. So he drove across the airfield to another carousel of drawers, under the International Pier. Nobody staffed it."),
    ("b7", "The labels on the drawers were old and faded. The light was poor. He needed reading glasses for small print, and he was not wearing them."),
    ("b8", "He did not use the labels. Instead, he held the old bolt against the new ones, and matched them by eye and by touch."),
    ("b9", "The bolts he took were eight Cs. The same thread. Almost the same length. But about twenty-six thousandths of an inch thinner. Less than a millimetre."),
    # 3 twenty-seven hours
    ("c1", "Back at the aircraft, he fitted the new windscreen, which weighed sixty pounds, with eighty-four of the new bolts. And, along one corner, six of the old, short ones."),
    ("c2", "The work platform was in the wrong place. To reach most of the bolts, he had to stretch across the nose of the aircraft, outside its safety rail."),
    ("c3", "He held the torque screwdriver in one hand, and kept the bit in its socket with the other. That hand covered what was happening at the bolt."),
    ("c4", "On the thinner bolts, the thread was not gripping properly. It was slipping in the nut. To him, it felt like the tool reaching its setting."),
    ("c5", "There was one more clue. A thinner bolt sits lower in its countersunk hole, and leaves a gap around its head. Next to correctly sized bolts, the difference went unnoticed."),
    ("c6", "And then nobody checked. A windscreen change was not classed as a vital point. So no second inspection was required. He signed the work off himself."),
    ("c7", "There was one last detail. This windscreen was fitted from the outside. In flight, the pressure in the cabin pushes outwards. So the only thing holding it in were the bolts."),
    ("c8", "The aircraft did not fly again for twenty-seven hours. The first real test of that windscreen would come with passengers on board."),
    # 4 seventeen thousand three hundred feet
    ("d1", "On Sunday morning, Flight fifty-three ninety took off from Birmingham at twenty past eight, local time."),
    ("d2", "In command was Captain Tim Lancaster, forty-two, with more than eleven thousand flying hours. Beside him, co-pilot Alastair Atchison, thirty-nine."),
    ("d3", "Atchison flew the take-off, then handed control to the captain. With the climb under way, both pilots released their shoulder harnesses. The captain loosened his lap strap."),
    ("d4", "As the aircraft climbed, the difference in pressure between the cabin and the thin air outside kept growing. And all of it pressed on the bolts."),
    ("d5", "Thirteen minutes after take-off, over Didcot, they were climbing through seventeen thousand three hundred feet."),
    ("d6", "There was a loud bang. The left windscreen blew out of its frame."),
    ("d7", "Captain Lancaster was pulled from his seat and through the opening. His upper body was outside the aircraft. His legs were caught inside, against the controls."),
    ("d8", "The flight deck door was blown in, and landed across the radio and navigation console. The control column was knocked, the autopilot disconnected, and the aircraft pitched nose-down and rolled."),
    ("d9", "Steward Nigel Ogden had been just outside the door. He rushed in, and grabbed the captain around the waist."),
    ("d10", "Behind him, the purser cleared away the broken door. The other two cabin crew told the passengers to fasten their seat belts, reassured them, and took up their emergency positions."),
    # 5 holding on
    ("e1", "Co-pilot Atchison was now flying alone, in a cockpit full of roaring wind. He regained control, and began a rapid descent."),
    ("e2", "He re-engaged the autopilot and made a distress call. But the noise was so loud that he could not hear the reply."),
    ("e3", "It took time to establish two-way contact. At first, the controller did not know what kind of emergency this was."),
    ("e4", "Behind him, Ogden held on. His arms were losing their strength, hurt by the cold and by the window frame."),
    ("e5", "Another steward, Simon Rogers, took over. He strapped himself into the jump seat and held the captain by the ankles. Before he could, the captain slipped another six to eight inches out of the frame."),
    ("e6", "Those holding him feared he had already died. When someone said they might have to let him go, Ogden refused. And if they let go, he could also have struck the wing or an engine."),
    ("e7", "So they held on."),
    # 6 southampton
    ("f1", "Once the radio contact was re-established, air traffic control helped Atchison divert to Southampton."),
    ("f2", "At ten thousand feet he slowed the aircraft to about a hundred and fifty knots. He checked that the runway was long enough, and lined up visually on runway zero two."),
    ("f3", "At five to nine, local time, twenty-two minutes after the bang over Didcot, the One-Eleven touched down, and stopped on the runway."),
    ("f4", "Captain Lancaster had stayed half outside the aircraft for the whole descent and landing. As the passengers left by the front and rear stairs, fire crews brought him back inside."),
    ("f5", "He was taken to Southampton General Hospital, with fractures in his right arm and wrist, a broken left thumb, bruising, frostbite and shock. He was alive."),
    ("f6", "Nigel Ogden's arms were bruised and frostbitten from holding on. Nobody else on board was hurt. All eighty-seven people survived."),
    ("f7", "Within five months, Tim Lancaster was flying again."),
    # 7 the investigation
    ("g1", "Police found the windscreen near the village of Cholsey, not far from Didcot, together with many of its bolts."),
    ("g2", "The Air Accidents Investigation Branch published its report in February nineteen ninety-two."),
    ("g3", "Of the ninety bolts, eighty-four were too thin. The other six were the right thickness, but a tenth of an inch too short. Not one was the bolt the design called for."),
    ("g4", "The report described a series of poor work practices, poor judgements and perceptual errors. The parts catalogue that showed the right bolt was not used. Nor was the stores computer. The bolts were matched by eye and by touch."),
    ("g5", "But the investigators did not stop at one man. A safety-critical job had been done by one person, who alone was responsible for its quality. And it was not tested until the aircraft was in the air, with passengers on board."),
    ("g6", "His managers had never seen how he really worked, because nobody directly watched the working practices of shift maintenance managers."),
    ("g7", "The report made eight safety recommendations. Among them: the regulator should look again at engineers certifying their own work on safety-critical tasks. And engineers who need glasses should wear them on the job."),
    ("g8", "After the accident, British Airways checked the windscreen bolts across its One-Eleven fleet. Two more aircraft were found with short bolts."),
    ("g9", "Alastair Atchison and members of the cabin crew received the Queen's Commendation for Valuable Service in the Air. In nineteen ninety-two, Atchison was also given the Polaris Award for airmanship."),
    # close
    ("h1", "Flight fifty-three ninety did not come down to one dramatic mistake. A tired engineer at the end of a first night shift. A dim store. Faded labels. And a bolt that looked almost exactly right."),
    ("h2", "And around them, a system with no second pair of eyes to catch the difference. Less than a millimetre."),
    ("h3", "When it failed, it was a co-pilot flying alone, and a cabin crew who would not let go, who brought all eighty-seven people home."),
    ("h4", "This has been The Black Box Files."),
]

# ---------- southern England, schematic (lon/lat projected onto the 1920x1080 canvas) ----------
def P(lon, lat): return (round(960 + (lon + 1.3) * 215), round(540 - (lat - 51.7) * 345))

_GB = [(-3.0, 53.75), (-3.0, 53.4), (-3.5, 53.32), (-3.83, 53.33), (-4.3, 53.42), (-4.6, 53.3), (-4.4, 53.15), (-4.76, 52.79), (-4.4, 52.88),
       (-4.13, 52.92), (-4.06, 52.72), (-4.08, 52.41), (-4.66, 52.1), (-5.3, 51.88), (-5.05, 51.7), (-4.7, 51.67), (-4.4, 51.75), (-4.2, 51.57),
       (-3.94, 51.62), (-3.7, 51.48), (-3.17, 51.47), (-2.95, 51.55), (-2.6, 51.62), (-2.7, 51.5), (-2.98, 51.35), (-3.47, 51.21), (-4.12, 51.21),
       (-4.53, 51.02), (-4.55, 50.83), (-4.94, 50.55), (-5.08, 50.42), (-5.48, 50.21), (-5.71, 50.07), (-5.2, 49.96), (-5.07, 50.15), (-4.14, 50.37),
       (-3.64, 50.22), (-3.53, 50.46), (-3.4, 50.62), (-2.94, 50.72), (-2.45, 50.61), (-1.95, 50.6), (-1.98, 50.7), (-1.55, 50.75), (-1.4, 50.9),
       (-1.3, 50.83), (-1.1, 50.79), (-0.79, 50.73), (-0.14, 50.82), (0.25, 50.74), (0.58, 50.85), (0.97, 50.91), (1.18, 51.08), (1.38, 51.15),
       (1.45, 51.38), (1.03, 51.36), (0.6, 51.45), (0.71, 51.53), (0.95, 51.6), (1.15, 51.79), (1.35, 51.96), (1.57, 52.08), (1.76, 52.48),
       (1.73, 52.6), (1.3, 52.93), (0.5, 52.95), (0.3, 52.8), (0.0, 52.88), (0.34, 53.14), (0.25, 53.45), (0.2, 53.75)]
_WIGHT = [(-1.57, 50.67), (-1.3, 50.77), (-1.07, 50.68), (-1.18, 50.58), (-1.3, 50.58), (-1.5, 50.65)]
_FRANCE = [(1.6, 49.9), (1.58, 50.4), (1.6, 50.73), (1.85, 50.95), (2.5, 51.08), (3.4, 51.35), (3.4, 49.9)]
ENGLAND = {
    "places": {"Birmingham": P(-1.75, 52.45), "Didcot": P(-1.24, 51.61), "Southampton": P(-1.36, 50.95)},
    "land": [[P(*q) for q in poly] for poly in (_GB, _WIGHT, _FRANCE)],
    "labels": [(P(-4.1, 52.25), "Wales"), (P(-0.6, 52.3), "England"), (P(-0.5, 50.45), "English Channel"), (P(-4.6, 51.35), "Bristol Channel"),
               (P(2.0, 50.55), "France"), (P(-0.02, 51.6), "London")],
}

def england(route, glide=None, progress_s=6.0, glide_s=4.0, malaga=False, cholsey=False):
    base = route_map(TAG, ENGLAND["places"], route, glide=glide, land=ENGLAND["land"], labels=ENGLAND["labels"], progress_s=progress_s, glide_s=glide_s)
    def draw(d, t):
        base(d, t)
        stamp(d, TAG)  # the land polygon covers the stamp drawn by route_map
        lx, ly = P(-0.12, 51.51); d.ellipse([Q(lx - 5, ly - 5), Q(lx + 5, ly + 5)], fill=DIM)
        if malaga:  # the planned route continues south-west, off the map
            x0, y0 = ENGLAND["places"]["Southampton"]
            for i in range(8):
                a = i / 8; b = a + 0.06
                d.line([Q(x0 - 260 * a, y0 + 300 * a), Q(x0 - 260 * b, y0 + 300 * b)], fill=DIM, width=int(3 * S))
            d.text(Q(x0 - 250, y0 + 200), "planned: on to Málaga", font=font("Medium", 24), fill=DIM, anchor="rm")
        if cholsey:
            x, y = P(-1.16, 51.57)
            k = ease(t / 1.0)
            d.ellipse([Q(x - 30 * k, y - 30 * k), Q(x + 30 * k, y + 30 * k)], outline=RED, width=int(3 * S))
            if t > 1.0: d.text(Q(x - 46, y + 40), "Cholsey: windscreen found", font=font("SemiBold", 26), fill=RED, anchor="rm")
    return draw

# ---------- scenes only this episode needs ----------
def _bolt(d, cx, top, dia, length, col, k=600):
    """A countersunk bolt in side view, head up. dia and length in inches, k pixels per inch. Thread pitch 1/32 in."""
    w, L = dia * k, length * k; hw, hh = w * 1.9, w * 0.55
    head = [(cx - hw / 2, top), (cx + hw / 2, top), (cx + w / 2, top + hh), (cx - w / 2, top + hh)]
    d.polygon([Q(*p) for p in head], fill=BG); d.line([Q(*p) for p in head + [head[0]]], fill=col, width=int(3 * S))
    d.rectangle([Q(cx - w / 2, top + hh), Q(cx + w / 2, top + L)], outline=col, width=int(3 * S))
    y = top + hh + 8; step = k / 32
    while y < top + L - 6:
        d.line([Q(cx - w / 2, y), Q(cx + w / 2, y + step * 0.6)], fill=col, width=int(2 * S)); y += step

def bolts(which=("8D", "8C", "7D")):
    spec = {"8D": (0.190, 0.8, GREEN, "A211-8D", "the bolt the design called for"),
            "8C": (0.164, 0.75, RED, "A211-8C", "84 fitted · about 0.026 in thinner"),
            "7D": (0.190, 0.7, AMBER, "A211-7D", "6 fitted · 0.1 in too short")}
    def draw(d, t):
        grid(d); stamp(d, "WINDSCREEN BOLTS · G-BJRT")
        n = len(which); gap = 1500 / n
        for i, key in enumerate(which):
            if t < i * 0.9: continue
            dia, length, col, name, sub = spec[key]
            cx = 210 + gap * (i + 0.5)
            _bolt(d, cx, 200, dia, length, col)
            d.text(Q(cx, 790), name, font=font("Bold", 40, mono=True), fill=col, anchor="mm")
            d.text(Q(cx, 850), sub, font=font("Medium", 30), fill=LINE, anchor="mm")
        d.text(Q(960, 960), "drawn larger than life · same scale for all", font=font("Medium", 26), fill=DIM, anchor="mm")
    return draw

def carousel(d, t):
    grid(d); stamp(d, "INTERNATIONAL PIER · UNSTAFFED CAROUSEL · NIGHT")
    d.rectangle([Q(300, 180), Q(1100, 860)], outline=LINE, width=int(3 * S), fill=(18, 22, 32))
    names = ["A211-5C", "A211-6C", "A211-7C", "A211-8C", "A211-9C", "A211-5D", "A211-6D", "A211-7D", "A211-8D", "A211-9D", "AN960-10", "AN960-8",
             "MS24693", "NAS1149", "A102-8", "A102-10", "A211-10C", "A211-10D", "SP-37", "SP-42"]
    pull = ease((t - 1.2) / 0.8)
    for i, name in enumerate(names):
        r, c = divmod(i, 4)
        x, y = 330 + c * 190, 210 + r * 128
        dx = 40 * pull if i == 3 else 0
        d.rectangle([Q(x + dx, y), Q(x + 170 + dx, y + 105)], outline=DIM if i != 3 or t < 1.2 else AMBER, width=int(2 * S), fill=BG)
        d.text(Q(x + 85 + dx, y + 52), name, font=font("Bold", 18, mono=True), fill=fade(DIM, 0.45), anchor="mm")
    # the light comes from behind him: a dim cone
    d.polygon([Q(1700, 120), Q(1100, 380), Q(1100, 700)], outline=fade(AMBER, 0.25))
    d.text(Q(1700, 90), "light source", font=font("Medium", 24), fill=DIM, anchor="mm")
    if t > 2.2:
        d.text(Q(1450, 470), "old bolt", font=font("SemiBold", 28), fill=AMBER, anchor="mm")
        d.text(Q(1650, 470), "new bolt", font=font("SemiBold", 28), fill=LINE, anchor="mm")
        _bolt(d, 1450, 520, 0.190, 0.7, AMBER, k=330); _bolt(d, 1650, 520, 0.164, 0.75, LINE, k=330)
        d.text(Q(1550, 820), "matched by eye and by touch", font=font("Medium", 28), fill=LINE, anchor="mm")

def countersink(d, t):
    grid(d); stamp(d, "COUNTERSUNK BOLT HEADS · CROSS-SECTION")
    for i, (w, col, txt) in enumerate(((114, GREEN, "correct bolt: head sits flush"), (98, RED, "thinner bolt: sits lower, gap around the head"))):
        cx = 560 + i * 800
        if i == 1 and t < 1.2: continue
        d.rectangle([Q(cx - 330, 420), Q(cx + 330, 560)], fill=(26, 34, 50), outline=LINE, width=int(2 * S))  # windscreen edge
        d.polygon([Q(cx - 110, 420), Q(cx + 110, 420), Q(cx + 57, 470), Q(cx - 57, 470)], fill=BG)            # the countersink
        d.rectangle([Q(cx - 57, 470), Q(cx + 57, 560)], fill=BG)
        d.rectangle([Q(cx - 120, 580), Q(cx + 120, 640)], outline=DIM, width=int(3 * S))                      # anchor nut
        d.text(Q(cx + 140, 610), "nut", font=font("Medium", 24), fill=DIM, anchor="lm")
        sink = 0 if i == 0 else 22  # the smaller head drops deeper into the cone
        hw = 110 * w / 114
        head = [(cx - hw, 420 + sink), (cx + hw, 420 + sink), (cx + w / 2, 420 + sink + w * 0.55 * 0.8), (cx - w / 2, 420 + sink + w * 0.55 * 0.8)]
        d.polygon([Q(*p) for p in head], fill=fade(col, 0.4), outline=col)
        d.rectangle([Q(cx - w / 2, head[2][1]), Q(cx + w / 2, 650)], fill=fade(col, 0.4), outline=col)
        if i == 1:
            d.line([Q(cx - 110, 410), Q(cx - hw, 410)], fill=AMBER, width=int(3 * S)); d.line([Q(cx + hw, 410), Q(cx + 110, 410)], fill=AMBER, width=int(3 * S))
        d.text(Q(cx, 760), txt, font=font("SemiBold", 32), fill=col, anchor="mm")
    if t > 2.4: d.text(Q(960, 900), "the gap went unnoticed", font=font("Bold", 38, mono=True), fill=AMBER, anchor="mm")

def flight_deck(state="fitted"):
    """The front glazing as seen from the flight deck, so the captain's (left) windscreen is on the left."""
    def mirror(poly): return [(1920 - x, y) for x, y in poly]
    lmain = [(560, 290), (930, 260), (930, 640), (590, 650)]
    ldv = [(230, 340), (520, 300), (550, 650), (270, 660)]
    def perim(poly, n):
        pts, segs = [], list(zip(poly, poly[1:] + poly[:1]))
        lens = [math.dist(a, b) for a, b in segs]; tot = sum(lens)
        for i in range(n):
            s = tot * i / n
            for (a, b), l in zip(segs, lens):
                if s <= l: pts.append((a[0] + (b[0] - a[0]) * s / l, a[1] + (b[1] - a[1]) * s / l)); break
                s -= l
        return pts
    def draw(d, t):
        grid(d); stamp(d, "BAC ONE-ELEVEN · FLIGHT DECK GLAZING · SEEN FROM INSIDE")
        for poly in (ldv, mirror(ldv), mirror(lmain)):
            d.polygon([Q(*p) for p in poly], fill=(24, 40, 60), outline=LINE)
        gone = state == "gone" and t > 0.6
        if gone:
            d.polygon([Q(*p) for p in lmain], fill=(6, 8, 12), outline=RED)
            for i in range(9):
                y = 320 + i * 36; x = 930 - ((t * 700 + i * 97) % 380)
                d.line([Q(x, y), Q(x - 60, y + 4)], fill=fade(LINE, 0.6), width=int(2 * S))
            d.text(Q(745, 790), "left windscreen: gone", font=font("Bold", 34, mono=True), fill=RED, anchor="mm")
        else:
            d.polygon([Q(*p) for p in lmain], fill=(24, 40, 60), outline=AMBER if state != "fitted" else LINE)
            pts = perim(lmain, 90)
            for j, (x, y) in enumerate(pts):
                if state == "bolts" and t < j * 0.03: continue
                col = LINE if state == "fitted" else (AMBER if j >= 84 else RED)
                d.ellipse([Q(x - 5, y - 5), Q(x + 5, y + 5)], fill=col)
            if state != "fitted": d.text(Q(745, 790), "84 too thin · 6 too short", font=font("Bold", 34, mono=True), fill=AMBER, anchor="mm")
        d.rectangle([Q(930, 260), Q(990, 650)], fill=(40, 48, 64), outline=LINE)   # centre post
        d.line([Q(150, 720), Q(1770, 720)], fill=DIM, width=int(4 * S))             # glareshield
        d.text(Q(745, 690), "captain (left)", font=font("Medium", 26), fill=LINE, anchor="mm")
        d.text(Q(1175, 690), "co-pilot (right)", font=font("Medium", 26), fill=DIM, anchor="mm")
        d.text(Q(400, 270), "side window", font=font("Medium", 24), fill=DIM, anchor="mm")
        if state == "fitted": d.text(Q(745, 790), "90 bolts around the edge", font=font("Bold", 34, mono=True), fill=LINE, anchor="mm")
    return draw

def pressure(d, t):
    grid(d); stamp(d, "TWO WAYS TO FIT A WINDOW · CROSS-SECTION")
    pulse = 20 * math.sin(t * 4)
    for i, (title_, plug) in enumerate((("BAC One-Eleven: fitted from outside", False), ("plug type: fitted from inside", True))):
        if i == 1 and t < 2.0: continue
        ox = i * 900
        fx = ox + 500   # the fuselage frame: two stubs with the opening between them
        d.rectangle([Q(fx, 300), Q(fx + 40, 440)], fill=(60, 70, 90), outline=LINE); d.rectangle([Q(fx, 640), Q(fx + 40, 780)], fill=(60, 70, 90), outline=LINE)
        px = fx - 44 if plug else fx + 40
        d.rectangle([Q(px, 340), Q(px + 44, 740)], fill=(24, 40, 60), outline=AMBER)
        if not plug:
            for y in (370, 710): d.line([Q(fx - 20, y), Q(px + 60, y)], fill=RED, width=int(5 * S))
        for y in (440, 540, 640):  # cabin pressure arrows
            x1 = (px - 10) if plug else (fx + 30)
            d.line([Q(ox + 230 + pulse, y), Q(x1 - 30, y)], fill=AMBER, width=int(5 * S))
            d.polygon([Q(x1 - 30, y - 14), Q(x1, y), Q(x1 - 30, y + 14)], fill=AMBER)
        d.text(Q(ox + 260, 250), "CABIN", font=font("Bold", 28, mono=True), fill=DIM, anchor="mm")
        d.text(Q(fx + 210, 250), "OUTSIDE", font=font("Bold", 28, mono=True), fill=DIM, anchor="mm")
        d.text(Q(ox + 480, 860), title_, font=font("SemiBold", 32), fill=LINE, anchor="mm")
        d.text(Q(ox + 480, 915), "pressure pushes it off · only the bolts hold it" if not plug else "pressure pushes it onto the frame",
               font=font("Medium", 28), fill=RED if not plug else GREEN, anchor="mm")

def platform(d, t):
    grid(d); stamp(d, "G-BJRT · NO 2 BAY · NIGHT 8/9 JUNE 1990")
    d.rectangle([Q(1480, 120), Q(1880, 140)], fill=DIM); d.text(Q(1680, 170), "hangar doors", font=font("Medium", 24), fill=DIM, anchor="mm")
    plane_side(d, 760, 560, s=1.6)
    nose_win = (760 + 375 * 1.6, 560 - 24 * 1.6)
    d.rectangle([Q(1560, 560), Q(1760, 900)], outline=LINE, width=int(3 * S))          # the safety raiser, standing too far back
    d.line([Q(1560, 500), Q(1760, 500)], fill=LINE, width=int(3 * S))
    for x in (1560, 1760): d.line([Q(x, 500), Q(x, 560)], fill=LINE, width=int(3 * S))
    d.text(Q(1660, 940), "work platform", font=font("Medium", 26), fill=LINE, anchor="mm")
    k = ease((t - 0.8) / 1.2)
    if k > 0:
        ex, ey = 1600 + (nose_win[0] - 1600) * k, 520 + (nose_win[1] - 520) * k
        d.line([Q(1600, 520), Q(ex, ey)], fill=AMBER, width=int(4 * S))
        d.ellipse([Q(nose_win[0] - 26, nose_win[1] - 26), Q(nose_win[0] + 26, nose_win[1] + 26)], outline=AMBER, width=int(3 * S))
    if t > 2.0: d.text(Q(1120, 300), "stretching across the nose, outside the safety rail", font=font("SemiBold", 32), fill=AMBER, anchor="mm")

def holding(d, t):
    grid(d); stamp(d, "FLIGHT DECK · DURING THE DESCENT (DIAGRAM)")
    plane_side(d, 320, 600, s=3.0)
    wx, wy = 320 + 378 * 3.0, 600 - 22 * 3.0
    d.ellipse([Q(wx - 50, wy - 40), Q(wx + 50, wy + 40)], outline=RED, width=int(4 * S))
    for i in range(7):  # the slipstream over the roof
        y = 400 + i * 22; x = 1500 - ((t * 600 + i * 131) % 700)
        d.line([Q(x, y), Q(x - 90, y + 3)], fill=fade(LINE, 0.5), width=int(2 * S))
    marks = [((wx, wy), "1", "Captain: upper body outside, legs held inside"), ((1320, 600), "2", "Stewards: holding on, one strapped into the jump seat"),
             ((1430, 620), "3", "Co-pilot: flying alone")]
    for i, ((x, y), n, txt) in enumerate(marks):
        if t < 0.6 + i * 1.0: continue
        d.ellipse([Q(x - 20, y - 20), Q(x + 20, y + 20)], fill=AMBER)
        d.text(Q(x, y), n, font=font("Bold", 24, mono=True), fill=BG, anchor="mm")
        d.text(Q(140, 820 + i * 58), f"{n}  {txt}", font=font("SemiBold", 34), fill=LINE)

def southampton(landed=False):
    def draw(d, t):
        grid(d); stamp(d, "SOUTHAMPTON · RUNWAY 02 · 08:55 LOCAL")
        d.polygon([Q(860, 300), Q(1060, 300), Q(1400, 1080), Q(520, 1080)], fill=(40, 44, 52), outline=LINE)
        for i in range(10): d.line([Q(W / 2, 320 + i * 66), Q(W / 2, 346 + i * 66)], fill=PAPER, width=int(4 * S))
        d.text(Q(960, 1000), "02", font=font("Bold", 70, mono=True), fill=PAPER, anchor="mm")
        if not landed:
            k = ease(t / 5.0)
            plane_side(d, 300 + 560 * k, 150 + 160 * k, s=0.35 + 0.2 * k)
        else:
            plane_side(d, 960, 520, s=0.55)
            k = ease(t / 3.0)
            for i, (x0, y0) in enumerate(((200, 900), (1720, 860), (260, 700))):
                x = x0 + (( 820 if x0 < 960 else 1100) - x0) * k; y = y0 + (640 - y0) * k
                d.rounded_rectangle([Q(x - 40, y - 18), Q(x + 40, y + 18)], radius=int(6 * S), fill=(200, 60, 50), outline=LINE)
            if t > 1.5: d.text(Q(960, 230), "fire crews bring the captain back inside", font=font("SemiBold", 34), fill=AMBER, anchor="mm")
    return draw

def descent(d, t):
    altitude("FLIGHT 5390 · ALTITUDE (ILLUSTRATION)", [(0, 0), (3, 5000), (7, 10000), (10, 14000), (13, 17300), (14, 15500), (16, 11000), (24, 10000), (30, 5000), (35, 0)],
             marks=[(13, "windscreen lost · 17,300 ft"), (35, "Southampton")])(d, t)

def bolt_count(d, t):
    bars("THE 90 WINDSCREEN BOLTS · AAIB", [("Too thin (A211-8C)", 84, RED), ("Right thickness, too short (A211-7D)", 6, AMBER), ("As specified (A211-8D)", 0, GREEN)], unit="bolts", fmt="{}")(d, t)

ONE_DAY = [("8/9 JUNE", "Windscreen changed on the night shift"), ("27 HOURS", "Aircraft does not fly"), ("08:20", "Take-off from Birmingham"),
           ("08:33", "Windscreen blows out over Didcot"), ("08:55", "Lands at Southampton")]

SHOTS = [
    (["n1"], 0.6, date_card("10 JUNE 1990", "17,000 ft · over Oxfordshire")),
    (["n2"], 0.5, england(["Birmingham", "Didcot"], progress_s=4.0, malaga=True)),
    (["n3"], 0.5, plane_card("G-BJRT · BAC ONE-ELEVEN 528FL · CLIMBING", "81 passengers · 6 crew")),
    (["n4"], 1.2, flight_deck("gone")),
    (["n5"], 0.8, big_number("FLIGHT DECK · LEFT SIDE", "17,300 ft", ["the captain's windscreen is gone"], col=RED)),
    (["n6"], 0.8, bolts(("8D", "8C"))),
    (["n7"], 0.8, holding),
    (["n8"], 2.0, title(SERIES, "British Airways 5390", "BAC One-Eleven · Birmingham to Málaga · 1990")),
    ([], 2.2, chapter(1, "The night shift")),
    (["a1"], 0.5, plane_card("G-BJRT · BAC ONE-ELEVEN 528FL", "built 1971 · 'County of South Glamorgan'")),
    (["a2"], 0.5, date_card("8/9 JUNE 1990", "Birmingham Airport · the night shift")),
    (["a3"], 0.6, card("BIRMINGHAM · NIGHT SHIFT", "Short of staff", ["Two airframe engineers: sent to a water leak on another aircraft", "The windscreen: the shift maintenance manager does it himself"])),
    (["a4"], 0.5, card("THE ENGINEER", "Experienced", ["10 years in the RAF", "23 years with British Airways", "A record called exemplary"])),
    (["a5"], 0.6, big_number("BEFORE THE SHIFT", "1½ hours", ["of sleep that evening", "his first night shift in about five weeks"], col=LINE)),
    (["a6"], 0.6, card("MAINTENANCE MANUAL", "A straightforward job", ["About six windscreen changes before", "A brief glance at the manual"])),
    ([], 2.2, chapter(2, "The bolts")),
    (["b1"], 0.5, flight_deck("fitted")),
    (["b2"], 0.5, big_number("STORES COMPUTER · THE OLD BOLT", "A211-7D", ["part number of the bolt he took out"], col=LINE)),
    (["b3"], 0.6, card("STORES · BIRMINGHAM", "A warning", ["The stores supervisor, 16 years in the job:", "this windscreen takes A211-8D bolts", "He did not press the point"])),
    (["b4"], 0.5, card("THE DECISION", "Like for like", ["Seven Ds came out", "So seven Ds would go back in"])),
    (["b5"], 0.6, bolts(("8D", "7D"))),
    (["b6"], 0.6, carousel),
    (["b7"], 0.6, card("INTERNATIONAL PIER CAROUSEL", "In the dark", ["Old, faded labels", "Poor light", "Reading glasses: not worn"])),
    (["b8"], 0.6, carousel),
    (["b9"], 0.6, split(4.0, bolts(("8D", "8C")), big_number("THE DIFFERENCE IN DIAMETER", "0.026 in", ["about 0.66 mm", "same thread · almost the same length"]))),
    ([], 2.2, chapter(3, "Twenty-seven hours")),
    (["c1"], 0.6, flight_deck("bolts")),
    (["c2"], 0.6, platform),
    (["c3"], 0.6, card("TORQUE SCREWDRIVER", "One hand on the tool, one on the bit", ["The bit kept falling out of its socket", "His hand covered what the bolt was doing"])),
    (["c4"], 0.6, card("WHAT HE FELT", "Slipping, not gripping", ["Thin bolt in the nut: the thread slips", "It felt like the tool reaching its setting"], col=RED)),
    (["c5"], 0.6, countersink),
    (["c6"], 0.6, card("SIGN-OFF", "No second check", ["Windscreen change: not a 'vital point'", "No duplicate inspection required", "Certified by the same man who did it"])),
    (["c7"], 0.8, pressure),
    (["c8"], 0.8, timeline("G-BJRT · LOCAL TIME", ONE_DAY, upto=2)),
    ([], 2.2, chapter(4, "Seventeen thousand three hundred feet")),
    (["d1"], 0.5, england(["Birmingham", "Didcot"], progress_s=5.0)),
    (["d2"], 0.5, card("FLIGHT CREW", "On the flight deck", ["Captain Tim Lancaster, 42 · 11,050 hours", "Co-pilot Alastair Atchison, 39 · 7,500 hours"])),
    (["d3"], 0.5, card("CLIMBING OUT", "Harnesses off", ["Both pilots release their shoulder harnesses", "The captain loosens his lap strap"])),
    (["d4"], 0.6, pressure),
    (["d5"], 0.6, descent),
    (["d6"], 1.0, flight_deck("gone")),
    (["d7"], 0.8, holding),
    (["d8"], 0.6, card("FLIGHT DECK · SECONDS LATER", "Chaos", ["Door blown in, across the radio console", "Autopilot disconnected", "Nose down, rolling"], col=RED)),
    (["d9"], 0.5, plane_card("BA 5390 · 17,300 FT", "Steward Nigel Ogden holds on")),
    (["d10"], 0.6, card("THE CABIN", "Four cabin crew", ["Purser: clears the broken door", "Two crew: seat belts, reassurance, emergency positions", "One steward: holding the captain"])),
    ([], 2.2, chapter(5, "Holding on")),
    (["e1"], 0.6, descent),
    (["e2"], 0.6, card("RADIO", "Distress call", ["Autopilot re-engaged", "Distress call sent on the frequency in use", "The reply: lost in the noise of the wind"])),
    (["e3"], 0.6, card("LONDON AIR TRAFFIC CONTROL", "What is the emergency?", ["Two-way contact: delayed", "The controller did not know at first what had happened"])),
    (["e4"], 0.6, holding),
    (["e5"], 0.8, card("THE JUMP SEAT", "A second pair of hands", ["Simon Rogers straps into the jump seat", "He holds the captain by the ankles", "The captain had slipped another 6 to 8 inches"])),
    (["e6"], 0.8, quote("NIGEL OGDEN · RECALLED IN 2005", "I'll never do that.", "on the suggestion that they let the captain go")),
    (["e7"], 1.6, holding),
    ([], 2.2, chapter(6, "Southampton")),
    (["f1"], 0.6, england(["Birmingham", "Didcot"], glide=("Didcot", "Southampton"), progress_s=0.1, glide_s=4.0)),
    (["f2"], 0.6, big_number("SLOWING DOWN", "150 kt", ["at about 10,000 ft · then runway 02, visual"], col=LINE)),
    (["f3"], 0.8, split(3.0, southampton(), southampton(landed=True))),
    (["f4"], 0.6, southampton(landed=True)),
    (["f5"], 0.6, card("SOUTHAMPTON GENERAL HOSPITAL", "Captain Tim Lancaster", ["Fractures: right arm and wrist, left thumb", "Bruising, frostbite and shock", "Alive"])),
    (["f6"], 0.8, big_number("ON BOARD · 87 PEOPLE", "All 87 survived", ["81 passengers · 6 crew"], col=GREEN)),
    (["f7"], 0.8, plane_card("CAPTAIN TIM LANCASTER", "flying again within five months")),
    ([], 2.2, chapter(7, "The investigation")),
    (["g1"], 0.6, england(["Birmingham", "Didcot"], progress_s=0.1, cholsey=True)),
    (["g2"], 0.5, date_card("FEBRUARY 1992", "AAIB Aircraft Accident Report 1/92")),
    (["g3"], 0.8, bolt_count),
    (["g4"], 0.8, card("AAIB · ENGINEERING FACTORS", "A chain of shortcuts", ["Parts catalogue: not used", "Stores computer: not used", "Bolts matched by eye and by touch", "Warnings and clues: missed"])),
    (["g5"], 0.8, card("AAIB · CAUSAL FACTORS", "One person, no backstop", ["A safety-critical task, done and certified by one individual", "Not tested until the aircraft flew with passengers"])),
    (["g6"], 0.6, card("AAIB · CAUSAL FACTORS", "Nobody watching", ["Local management and quality audits never directly", "observed how shift maintenance managers worked"])),
    (["g7"], 0.8, card("AAIB · 8 SAFETY RECOMMENDATIONS", "What should change", ["Review self-certification of safety-critical tasks", "Engineers who need glasses should wear them", "Review British Airways' quality monitoring"])),
    (["g8"], 0.6, card("BRITISH AIRWAYS · FLEET CHECK", "Not the only one", ["Every fourth windscreen bolt checked on all One-Elevens", "Two aircraft found with short bolts"])),
    (["g9"], 0.6, card("RECOGNITION", "For the crew", ["Queen's Commendation for Valuable Service in the Air", "Polaris Award 1992: Alastair Atchison"])),
    (["h1"], 0.6, card("THE BLACK BOX FILES", "Small things", ["A first night shift", "A dim store, faded labels", "A bolt that looked almost exactly right"])),
    (["h2"], 0.8, split(3.0, bolts(("8D", "8C")), big_number("NO SECOND PAIR OF EYES", "< 1 mm", ["the difference nobody caught"]))),
    (["h3"], 0.6, plane_card("G-BJRT", "87 people home")),
    (["h4"], 1.5, title(SERIES, "British Airways 5390", "BAC One-Eleven · Birmingham to Málaga · 1990")),
    ([], 5.0, sources(["AAIB Aircraft Accident Report 1/92: BAC One-Eleven G-BJRT over Didcot, Oxfordshire, 10 June 1990 (February 1992)",
                       "Wikipedia, 'British Airways Flight 5390' · code7700.com, BA 5390 case study",
                       "Nigel Ogden interview, 'This is your captain screaming', Sydney Morning Herald (5 Feb 2005)",
                       "Times are local (BST). Drawings are illustrations, not to scale."])),
]

_AT = {k: i for i, (keys, _, _) in enumerate(SHOTS) for k in keys}

def cues(st, total):
    I = lambda k: st[_AT[k]]
    return [(sfx("cabin"), I("n2"), 0.3), (sfx("hit"), I("n4"), 0.7), (sfx("wind"), I("n4") + 0.3, 0.5), (sfx("wind"), I("n7"), 0.35),
            (sfx("hit"), I("n8"), 0.7), (sfx("cabin"), I("d1"), 0.3), (sfx("hit"), I("d6"), 0.8), (sfx("wind"), I("d6") + 0.3, 0.5),
            (sfx("wind"), I("d8"), 0.4), (sfx("chime"), I("e2") + 0.5, 0.5), (sfx("wind"), I("e4"), 0.4), (sfx("wind"), I("e7"), 0.35),
            (sfx("spool"), I("f3") + 2.5, 0.6), (sfx("hit"), st[-1], 0.6)]

if __name__ == "__main__":
    render(DIR, LINES, SHOTS, cues, f"{DIR}/blackbox_03_ba5390.mp4", short=("His windscreen blew out at 17,300 ft", 0, 6))
