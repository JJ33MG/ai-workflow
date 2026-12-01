"""The Black Box Files 1: The Gimli Glider (Air Canada 143, 23 July 1983).
Facts: Final Report of the Board of Inquiry (G. H. Lockwood, April 1985, Government of Canada); summaries on
Wikipedia ("Gimli Glider"), AOPA Pilot (July 2000) and code7700.com. Nothing invented: where a detail was not
sure (exact times, distances), the script leaves it out."""
import math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bbkit import *

DIR = "/tmp/claude-0/blackbox/ep01"
TAG = "AIR CANADA 143 · 23 JULY 1983"
SERIES = "THE BLACK BOX FILES"

LINES = [
    ("n1", "July the twenty-third, nineteen eighty-three. Forty-one thousand feet above northern Ontario."),
    ("n2", "Air Canada Flight 143. A brand-new Boeing 767, with sixty-one passengers and eight crew, on its way to Edmonton."),
    ("n3", "Then a warning tone fills the cockpit. Low fuel pressure. Left engine."),
    ("n4", "Then the right. And then, a silence no airline pilot ever wants to hear. Both engines have stopped."),
    ("n5", "According to the flight computer, there was plenty of fuel on board. The flight computer was wrong."),
    ("n6", "Because somewhere between Montreal and this cockpit, one small number had slipped through. One point seven seven."),
    ("n7", "Pounds had become kilograms. And Flight 143 had taken off with less than half the fuel it needed."),
    ("n8", "What happened next is one of the most remarkable landings in aviation history. On an old air force runway that, that very evening, was full of families watching a car race."),
    ("n9", "This is the story of the Gimli Glider."),
    # 1 a brand-new aeroplane
    ("b1", "In nineteen eighty-three, the Boeing 767 was the newest airliner in Air Canada's fleet. Twelve had been ordered. Only four had been delivered."),
    ("b2", "It was a new kind of aeroplane. A so-called glass cockpit, where screens and computers replaced many of the old dials."),
    ("b3", "And it was different in one more way. Canada was moving to the metric system. So unlike every other aircraft in the fleet, the 767 measured its fuel in kilograms, not pounds."),
    ("b4", "Everywhere else, Air Canada still worked in pounds. And the fuel itself was sold by the litre. Three units, for one tank of fuel."),
    # 2 blank gauges
    ("c1", "On the morning of the twenty-third of July, the aircraft that would fly as Flight 143 had a fault. The processor behind its fuel gauges had a channel that did not work."),
    ("c2", "In the cockpit, that meant the fuel gauges were blank."),
    ("c3", "Under the airline's rules, the aircraft could only fly like that if the fuel was checked by hand. With drip sticks under the wings, a little like the dipstick in a car."),
    ("c4", "Somewhere along the way, a misunderstanding took hold. Captain Bob Pearson understood that the aircraft had already been flying like this, and that it was allowed. The inquiry later found that taking off with blank fuel gauges was not allowed, and called it a significant cause of the accident."),
    # 3 one point seven seven
    ("d1", "In Montreal, ground crew and pilots worked out the fuel together. The flight plan said they needed twenty-two thousand three hundred kilograms to reach Edmonton."),
    ("d2", "The drip sticks showed seven thousand six hundred and eighty-two litres already in the tanks. To compare that with the flight plan, they had to turn litres into kilograms."),
    ("d3", "The number they were given was one point seven seven. It was the right number for every other aircraft in the fleet. Because one point seven seven turns litres into pounds. Not kilograms."),
    ("d4", "So seven thousand six hundred and eighty-two litres became thirteen thousand five hundred and ninety-seven. Everyone believed those were kilograms. They were pounds."),
    ("d5", "Working from that number, they asked for just under five thousand litres more. The right amount was about twenty thousand."),
    ("d6", "In Ottawa, during a short stop, the check was done again. The same factor gave the same kind of answer. And because it was the answer everyone expected, nobody was alarmed."),
    ("d7", "Flight 143 left Ottawa believing it carried more than twenty thousand kilograms of fuel. It carried less than half of that."),
    # 4 forty-one thousand feet
    ("e1", "On board: sixty-one passengers and eight crew. In the cockpit, Captain Robert Pearson and First Officer Maurice Quintal."),
    ("e2", "Over Red Lake, in northern Ontario, a warning sounded. Low fuel pressure on the left side. The pilots thought a fuel pump had failed, and turned towards Winnipeg."),
    ("e3", "Then the left engine stopped. And then the right."),
    ("e4", "In a 767, the engines also make the electricity. When they went quiet, most of the screens in the glass cockpit went dark."),
    ("e5", "A small propeller, the ram air turbine, dropped out of the belly into the wind. It gave the pilots just enough hydraulic power to move the controls."),
    ("e6", "They were now flying a glider. A very heavy one."),
    # 5 the glider pilot
    ("f1", "There was no checklist for losing both engines. Nobody had expected it to happen."),
    ("f2", "But Captain Pearson was also an experienced glider pilot. He looked for the speed at which the aircraft would glide the furthest, and settled on just over two hundred knots."),
    ("f3", "Winnipeg was too far. They would not make it."),
    ("f4", "First Officer Quintal knew another place. Years before, he had served at an air force station near Lake Winnipeg. Gimli."),
    ("f5", "What nobody in the cockpit knew, was that the old base had become a motor racing park. And that on this summer evening, there was a race on, with families along the strip."),
    # 6 gimli
    ("g1", "Without engines, the landing gear had to fall into place by its own weight. The main wheels locked. The nose wheel did not."),
    ("g2", "And they were too high. Too high to land, and too fast to simply dive."),
    ("g3", "So Pearson did something airline pilots almost never do in a jet. A forward slip. He crossed the controls and turned the aircraft partly sideways into the airflow, so it would lose height quickly without gaining speed."),
    ("g4", "On the ground, people saw a huge jet coming straight at them. Completely silent."),
    ("g5", "The main wheels touched down. Pearson braked hard. The nose wheel collapsed, and the nose of the aircraft scraped along the runway in a shower of sparks."),
    ("g6", "It stopped before it reached the people on the strip."),
    ("g7", "A small fire in the nose was put out with hand-held extinguishers. Some passengers were hurt on the steep escape slides at the back. But nobody was seriously injured. All sixty-nine people on board survived."),
    # 7 the inquiry
    ("h1", "The Board of Inquiry published its report in April nineteen eighty-five."),
    ("h2", "It found that the wrong fuel calculation was the shared responsibility of the flight crew and the maintenance staff, especially in Montreal. That the aircraft should never have taken off with blank fuel gauges. And that Air Canada had not made clear who was responsible for calculating the fuel in a situation like this."),
    ("h3", "But the crew was also praised. Pearson and Quintal later received a diploma for outstanding airmanship."),
    ("h4", "And the aircraft? It was repaired, and flew for Air Canada for another twenty-five years, until it was retired in two thousand and eight. Its nickname stayed with it. The Gimli Glider."),
    # close
    ("i1", "Nobody on Flight 143 did anything wildly reckless. A faulty processor. A new aeroplane. A new system of measurement. And a number that was right everywhere else. Small things, each one easy to miss."),
    ("i2", "And when they all lined up, it was a glider pilot's instinct, and a memory of an old air force base, that brought sixty-nine people home."),
    ("i3", "This has been The Black Box Files."),
]

CANADA = {
    "places": {"Montreal": (1700, 760), "Ottawa": (1610, 790), "Red Lake": (1000, 560), "Winnipeg": (800, 680), "Gimli": (812, 600), "Edmonton": (330, 470)},
    "water": [[(1010, 120), (1240, 90), (1330, 230), (1250, 420), (1090, 430), (980, 300)], [(1150, 640), (1300, 610), (1360, 680), (1220, 720)], [(780, 470), (830, 450), (850, 560), (800, 590)]],
    "labels": [((1120, 260), "Hudson Bay"), ((1170, 740), "Lake Superior"), ((660, 420), "Lake Winnipeg")],
}

# ---------- scenes only this episode needs ----------
def glass_cockpit(dark=False):
    def draw(d, t):
        grid(d); stamp(d, "BOEING 767 · GLASS COCKPIT")
        off = dark and t > 0.8
        for i in range(6):
            x = 230 + i * 250 + (60 if i >= 3 else 0); y = 360
            d.rounded_rectangle([Q(x, y), Q(x + 200, y + 200)], radius=int(10 * S), outline=LINE, width=int(3 * S), fill=(6, 8, 12) if off and i != 2 else (24, 40, 60))
            if not (off and i != 2):
                for k in range(4): d.line([Q(x + 30, y + 50 + k * 35), Q(x + 170 - k * 25, y + 50 + k * 35)], fill=GREEN if i % 2 else AMBER, width=int(4 * S))
        d.text(Q(960, 700), "screens on · standby instruments" if not off else "most screens dark", font=font("Medium", 36), fill=DIM, anchor="mm")
    return draw

def blank_gauges(d, t):
    grid(d); stamp(d, "FUEL QUANTITY · CAPTAIN'S PANEL")
    for i, name in enumerate(("LEFT", "CENTER", "RIGHT")):
        x = 420 + i * 420
        d.rounded_rectangle([Q(x - 160, 380), Q(x + 160, 620)], radius=int(12 * S), outline=LINE, width=int(4 * S), fill=(6, 8, 12))
        if int(t * 2) % 2 == 0: d.text(Q(x, 500), "- - -", font=font("Bold", 80, mono=True), fill=DIM, anchor="mm")
        d.text(Q(x, 660), name, font=font("Bold", 30, mono=True), fill=DIM, anchor="mm")
    d.text(Q(960, 820), "kg", font=font("Bold", 40, mono=True), fill=AMBER, anchor="mm")

def dripstick(d, t):
    grid(d); stamp(d, "FUEL MEASURING STICK · UNDER THE WING")
    d.polygon([Q(300, 420), Q(1600, 360), Q(1620, 440), Q(320, 500)], outline=LINE, fill=(26, 34, 50))
    d.text(Q(960, 330), "wing tank", font=font("Medium", 32), fill=DIM, anchor="mm")
    k = ease(t / 2.0); x = 960
    d.rectangle([Q(x - 10, 470), Q(x + 10, 470 + 330 * k)], fill=AMBER)
    for i in range(10): d.line([Q(x + 14, 480 + i * 32), Q(x + 34, 480 + i * 32)], fill=AMBER, width=int(2 * S))
    if t > 2.2:
        d.text(Q(x + 60, 700), "cm  →  litres (table)", font=font("Bold", 40, mono=True), fill=LINE)
        d.text(Q(x + 60, 770), "litres  →  kilograms (?)", font=font("Bold", 40, mono=True), fill=AMBER)

def calc(d, t):
    grid(d); stamp(d, "MONTREAL · THE CALCULATION")
    rows = [("7,682 L × 1.77", "= 13,597", LINE), ("believed:", "13,597 kg", AMBER), ("actually:", "13,597 lb ≈ 6,180 kg", RED)]
    for i, (a, b, col) in enumerate(rows):
        if t > i * 1.6:
            d.text(Q(360, 330 + i * 160), a, font=font("Bold", 64, mono=True), fill=LINE)
            d.text(Q(1060, 330 + i * 160), b, font=font("Bold", 64, mono=True), fill=col)

def rat(d, t):
    grid(d); stamp(d, "RAM AIR TURBINE")
    plane_side(d, 960, 470, s=1.4)
    k = ease(t / 1.5); x, y = 1000, 530 + 110 * k
    d.line([Q(x, 520), Q(x, y)], fill=AMBER, width=int(5 * S))
    a = t * 20
    for j in range(2):
        dx = 50 * math.cos(a + j * math.pi); dy = 12 * math.sin(a + j * math.pi)
        d.line([Q(x - dx, y - dy), Q(x + dx, y + dy)], fill=AMBER, width=int(6 * S))
    d.text(Q(960, 900), "wind-driven · just enough hydraulic power for the controls", font=font("Medium", 34), fill=DIM, anchor="mm")

def gear(d, t):
    grid(d); stamp(d, "LANDING GEAR · GRAVITY DROP")
    plane_side(d, 960, 430, s=1.4)
    k = ease(t / 1.5)
    for gx in (-40, 40):  # main gear, locked
        x = 960 + gx * 1.4
        d.line([Q(x, 470), Q(x, 470 + 120 * k)], fill=GREEN, width=int(6 * S)); d.ellipse([Q(x - 24, 470 + 120 * k - 10), Q(x + 24, 470 + 120 * k + 38)], outline=GREEN, width=int(5 * S))
    x = 960 + 360 * 1.4  # nose gear, not locked
    swing = 70 * k * (0.6 + 0.4 * math.sin(t * 4))
    d.line([Q(x, 470), Q(x - swing * 0.6, 470 + swing)], fill=RED, width=int(6 * S))
    d.text(Q(560, 820), "main wheels: locked", font=font("Bold", 36, mono=True), fill=GREEN, anchor="mm")
    d.text(Q(1380, 820), "nose wheel: not locked", font=font("Bold", 36, mono=True), fill=RED, anchor="mm")

def slip(d, t):
    grid(d); stamp(d, "FORWARD SLIP · SEEN FROM ABOVE")
    d.line([Q(300, 540), Q(1620, 540)], fill=DIM, width=int(3 * S)); d.polygon([Q(1620, 520), Q(1660, 540), Q(1620, 560)], fill=DIM)
    d.text(Q(1500, 590), "direction of travel", font=font("Medium", 28), fill=DIM, anchor="mm")
    ang = math.radians(-28 * ease(t / 1.5)); cx, cy = 960, 540
    def r(x, y): return Q(cx + x * math.cos(ang) - y * math.sin(ang), cy + x * math.sin(ang) + y * math.cos(ang))
    body = [(-260, -24), (230, -24), (300, 0), (230, 24), (-260, 24)]
    d.polygon([r(*p) for p in body], outline=LINE, fill=BG)
    d.polygon([r(-20, -24), r(60, -24), r(-40, -300), r(-90, -300)], outline=LINE, fill=BG)
    d.polygon([r(-20, 24), r(60, 24), r(-40, 300), r(-90, 300)], outline=LINE, fill=BG)
    d.polygon([r(-250, -24), r(-210, -24), r(-260, -110), r(-290, -110)], outline=LINE, fill=BG)
    d.polygon([r(-250, 24), r(-210, 24), r(-260, 110), r(-290, 110)], outline=LINE, fill=BG)
    if t > 1.6:
        d.text(Q(960, 880), "the side of the aircraft brakes against the air: down fast, without speeding up", font=font("Medium", 32), fill=AMBER, anchor="mm")

def runway(approach=0.0, landed=False, sparks=False):
    def draw(d, t):
        grid(d); stamp(d, "GIMLI · FORMER RCAF STATION · 23 JULY 1983, EVENING")
        d.polygon([Q(820, 300), Q(1100, 300), Q(1500, 1080), Q(420, 1080)], fill=(40, 44, 52), outline=LINE)
        for i in range(12): d.line([Q(W / 2 - 10, 320 + i * 62), Q(W / 2 - 10, 346 + i * 62)], fill=PAPER, width=int(4 * S))
        for x, y in ((760, 820), (900, 900), (1120, 760), (1180, 960), (700, 980), (1000, 700)):
            d.rounded_rectangle([Q(x, y), Q(x + 70, y + 30)], radius=int(8 * S), fill=(200, 80, 70), outline=LINE)
        for x, y in ((600, 700), (620, 715), (1320, 690), (1340, 700), (1360, 720), (560, 860)):
            d.ellipse([Q(x - 7, y - 26), Q(x + 7, y - 12)], fill=PAPER); d.line([Q(x, y - 12), Q(x, y + 14)], fill=PAPER, width=int(3 * S))
        if not landed:
            k = ease((t + approach) / 6.0)
            plane_side(d, 300 + 600 * k, 160 + 80 * k, s=0.35 + 0.15 * k)
        else:
            k = ease(t / 3.0)
            plane_side(d, 700 + 200 * k, 560, s=0.55, nose_down=6)
            if sparks and t < 3.0:
                for i in range(14):
                    a = (i * 0.7 + t * 9) % 6.28; r = 30 + (i * 13 + t * 120) % 60
                    sx = 700 + 200 * k + 0.55 * 430 + r * math.cos(a) * -1; sy = 600 + r * math.sin(a) * 0.4
                    d.line([Q(sx, sy), Q(sx - 14, sy + 4)], fill=AMBER, width=int(3 * S))
    return draw

def career(d, t):
    timeline("C-GAUN", [("1983", "Glides to Gimli"), ("1983", "Repaired, back in service"), ("1983–2008", "25 years with Air Canada"), ("2008", "Retired")])(d, t)

SHOTS = [
    (["n1"], 0.6, date_card("23 JULY 1983", "41,000 ft · northern Ontario")),
    (["n2"], 0.5, plane_card("C-GAUN · BOEING 767-233 · FL410", "61 passengers · 8 crew")),
    (["n3"], 0.4, gauges("EICAS · ENGINE INDICATION", ["L ENG N1", "R ENG N1"], [1.0, None], warn=["L FUEL PRESS", "R FUEL PRESS"])),
    (["n4"], 1.6, gauges("EICAS · ENGINE INDICATION", ["L ENG N1", "R ENG N1"], [-5, 0.8], warn=["L FUEL PRESS", "R FUEL PRESS"])),
    (["n5"], 0.6, bars("FUEL ON BOARD · DEPARTING OTTAWA", [("What the crew believed", 20400, LINE), ("What was actually in the tanks", 9250, RED)])),
    (["n6"], 0.8, big_number("CONVERSION FACTOR USED", "1.77")),
    (["n7"], 0.8, big_number("CONVERSION FACTOR USED", "1.77", ["1 litre = 1.77 lb   ·   1 litre ≈ 0.80 kg", "the 767 counted its fuel in kilograms"])),
    (["n8"], 0.8, split(3.2, route_map(TAG, CANADA["places"], ["Ottawa", "Red Lake"], glide=("Red Lake", "Gimli"), water=CANADA["water"], labels=CANADA["labels"], progress_s=0.1, glide_s=3.0), runway())),
    (["n9"], 2.0, title(SERIES, "The Gimli Glider", "Air Canada Flight 143 · 1983")),
    ([], 2.2, chapter(1, "A brand-new aeroplane")),
    (["b1"], 0.5, plane_card("AIR CANADA · BOEING 767-233", "12 ordered · 4 delivered")),
    (["b2"], 0.5, glass_cockpit()),
    (["b3"], 0.5, card("AIR CANADA FLEET · 1983", "Kilograms, not pounds", ["Boeing 767: fuel weight in kilograms", "Every other aircraft in the fleet: pounds"])),
    (["b4"], 0.6, card("AIR CANADA FLEET · 1983", "Three units, one tank", ["Fuel bought and pumped in litres", "767 gauges and paperwork in kilograms", "The rest of the fleet in pounds"])),
    ([], 2.2, chapter(2, "Blank gauges")),
    (["c1"], 0.5, card("FUEL QUANTITY INDICATING SYSTEM", "A faulty processor", ["One of its two channels did not work"])),
    (["c2"], 0.6, blank_gauges),
    (["c3"], 0.6, dripstick),
    (["c4"], 0.8, card("MINIMUM EQUIPMENT LIST", "Allowed to fly?", ["The captain understood: it had flown like this, and that was allowed", "The inquiry: taking off with blank gauges was not allowed", "\"A significant cause of the accident\""])),
    ([], 2.2, chapter(3, "One point seven seven")),
    (["d1"], 0.5, big_number("FLIGHT PLAN · MONTREAL TO EDMONTON", "22,300 kg", ["minimum fuel required"])),
    (["d2"], 0.5, big_number("DRIP STICK READING · MONTREAL", "7,682 L", ["already in the tanks"], col=LINE)),
    (["d3"], 0.6, big_number("CONVERSION FACTOR SUPPLIED", "1.77", ["1.77 turns litres into POUNDS", "the 767 needed kilograms: about 0.80"])),
    (["d4"], 0.8, calc),
    (["d5"], 0.6, bars("LITRES TO ADD IN MONTREAL", [("What they asked for", 4916, RED), ("What was needed", 20088, LINE)], unit="L")),
    (["d6"], 0.6, card("OTTAWA · SHORT STOP", "Checked again", ["Same factor, same kind of answer", "It was what everyone expected to see", "So nobody was alarmed"])),
    (["d7"], 0.8, bars("FUEL ON BOARD · DEPARTING OTTAWA", [("What the crew believed", 20400, LINE), ("What was actually in the tanks", 9250, RED)])),
    ([], 2.2, chapter(4, "Forty-one thousand feet")),
    (["e1"], 0.5, plane_card("AIR CANADA 143 · OTTAWA TO EDMONTON", "Captain Robert Pearson · First Officer Maurice Quintal")),
    (["e2"], 0.6, route_map(TAG, CANADA["places"], ["Montreal", "Ottawa", "Red Lake"], glide=("Red Lake", "Winnipeg"), water=CANADA["water"], labels=CANADA["labels"], progress_s=4.0, glide_s=3.0)),
    (["e3"], 1.4, gauges("EICAS · ENGINE INDICATION", ["L ENG N1", "R ENG N1"], [0.6, 2.4], warn=["L ENG OUT", "R ENG OUT"])),
    (["e4"], 0.6, glass_cockpit(dark=True)),
    (["e5"], 0.6, rat),
    (["e6"], 1.2, plane_card("NO ENGINES", "a glider")),
    ([], 2.2, chapter(5, "The glider pilot")),
    (["f1"], 0.5, card("QUICK REFERENCE HANDBOOK", "No checklist", ["Losing both engines: not in the book"])),
    (["f2"], 0.6, big_number("BEST GLIDE SPEED", "200+ kt", ["just over two hundred knots"])),
    (["f3"], 0.5, route_map(TAG, CANADA["places"], ["Ottawa", "Red Lake"], glide=("Red Lake", "Winnipeg"), water=CANADA["water"], labels=CANADA["labels"], progress_s=0.1, glide_s=2.0)),
    (["f4"], 0.6, route_map(TAG, CANADA["places"], ["Ottawa", "Red Lake"], glide=("Red Lake", "Gimli"), water=CANADA["water"], labels=CANADA["labels"], progress_s=0.1, glide_s=4.0)),
    (["f5"], 0.8, runway()),
    ([], 2.2, chapter(6, "Gimli")),
    (["g1"], 0.6, gear),
    (["g2"], 0.5, altitude("DESCENT TO GIMLI (ILLUSTRATION)", [(0, 41000), (4, 33000), (8, 25000), (12, 16000), (15, 9000), (17, 4000), (18, 0)], marks=[(15, "too high, too fast")])),
    (["g3"], 0.8, slip),
    (["g4"], 0.6, runway(approach=2.0)),
    (["g5"], 0.6, runway(landed=True, sparks=True)),
    (["g6"], 0.6, runway(landed=True)),
    (["g7"], 0.8, card("GIMLI · THAT EVENING", "All 69 survived", ["A small fire in the nose: put out with hand-held extinguishers", "Minor injuries on the steep rear escape slides", "Nobody seriously injured"])),
    ([], 2.2, chapter(7, "The inquiry")),
    (["h1"], 0.5, date_card("APRIL 1985", "Final Report of the Board of Inquiry")),
    (["h2"], 0.8, card("BOARD OF INQUIRY · FINDINGS", "What went wrong", ["Fuel miscalculated: flight crew and maintenance staff, especially in Montreal", "Taking off with blank fuel gauges was not allowed", "Air Canada never made clear who calculates fuel in this situation"])),
    (["h3"], 0.6, card("FAI DIPLOMA", "Outstanding airmanship", ["Captain Robert Pearson", "First Officer Maurice Quintal"])),
    (["h4"], 0.8, career),
    (["i1"], 0.6, card("THE BLACK BOX FILES", "Small things", ["A faulty processor", "A new aeroplane", "A new unit of measurement", "A number that was right everywhere else"])),
    (["i2"], 0.6, plane_card("C-GAUN", "69 people home")),
    (["i3"], 1.5, title(SERIES, "The Gimli Glider", "Air Canada Flight 143 · 1983")),
    ([], 5.0, sources(["Final Report of the Board of Inquiry, Air Canada Boeing 767 C-GAUN, Gimli, 23 July 1983 (G. H. Lockwood, April 1985)", "AOPA Pilot, 'The Gimli Glider' (July 2000)", "Wikipedia, 'Gimli Glider' · code7700.com, Air Canada 143 case study", "Drawings are illustrations, not to scale."])),
]

def cues(st, total):
    return [(sfx("cabin"), st[1], 0.3), (sfx("chime"), st[2] + 1.0, 0.6), (sfx("chime"), st[3] + 0.8, 0.6), (sfx("spool"), st[3] + 0.8, 0.6),
            (sfx("wind"), st[7], 0.4), (sfx("hit"), st[8], 0.7), (sfx("chime"), st[29] + 1.5, 0.6), (sfx("spool"), st[30] + 0.6, 0.6),
            (sfx("wind"), st[33], 0.35), (sfx("wind"), st[44], 0.4), (sfx("hit"), st[45] + 1.5, 0.6), (sfx("hit"), st[55], 0.6)]

if __name__ == "__main__":
    render(DIR, LINES, SHOTS, cues, f"{DIR}/blackbox_01_gimli_glider.mp4", short=("Both engines stopped at 41,000 ft", 0, 7))
