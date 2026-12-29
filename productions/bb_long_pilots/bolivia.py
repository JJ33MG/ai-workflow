"""Proof 1: Why Does Bolivia Have a Navy but No Sea? python bolivia.py render | still <seconds...>"""
import sys
from engine import *
T = json.load(open(B + "bolivia/timeline.json")); LINES, TOTAL = T["lines"], T["total"]; S = {l["key"]: l["start"] for l in LINES}; E_ = {l["key"]: l["end"] for l in LINES}
M = PaperMap("bol"); PAR = "Bolivian Navy on parade, 2008"
def lake_map(t, u):
    im, at = M.view((-66, -17, 27), (-68.6, -16.2, 13), u); fr = im("bol_now")
    fr = label(fr, "PACIFIC\nOCEAN", at(-75.4, -19.2), 40, (170, 194, 200), "ital", halo=None); fr = label(fr, "BOLIVIA", at(-64.6, -17.2), 66)
    x, y = at(-69.2, -15.8); fr = label(fr, "Lake Titicaca", (x - 100, y - 70), 44, age=t - .1, anchor="rm"); return label(fr, "3,812 m above sea level", (x - 100, y - 24), 30, f="SemiBold", age=t - .1, anchor="rm")
def coast(t, u):
    im, at = M.view((-66.5, -19.6, 26), (-68.6, -21.4, 15), u); k = ease((t - (S["b2"] + 2.75 - C0)) / .8); fr = im("bol_before")
    if k > 0: fr = Image.blend(fr, im("bol_after"), k)
    fr = label(fr, "PACIFIC\nOCEAN", at(-73.6, -21.2), 46, (170, 194, 200), "ital", halo=None)
    fr = label(fr, "BOLIVIA", at(-64.4, -18.4), 70); fr = label(fr, "PERU", at(-70.9, -16.2), 44, (92, 82, 66)); fr = label(fr, "CHILE", at(-69.7, -24.75), 42, (96, 26, 20))
    fr = dot(fr, at(-70.4, -23.65), t - .5); x, y = at(-70.4, -23.65); fr = label(fr, "Antofagasta", (x - 32, y), 38, (250, 240, 220), anchor="rm", age=t - .5, halo=(30, 48, 58))
    if k < 1 and t > .9: x, y = at(-69.0, -22.6); fr = label(fr, "Bolivian coast", (x, y - 4), 40, (92, 48, 8), "ital", age=t - .9)
    if k > .5: x, y = at(-69.0, -22.6); fr = label(fr, "taken by Chile\n1879", (x + 6, y - 4), 34, (255, 240, 220), "serif", age=(k - .5) * .7, halo=(120, 34, 26))
    return note(fr, "Borders before and after 1879, simplified")
C0 = S["b2"] - .25
def dates(t, u):
    fr = Image.new("RGB", (W, H), (22, 21, 19)); im = load("b_ejercito", "bw"); w, h = 820, 560
    def pane(im, x, f, e, cap):
        q = crop_to(im, f, 1 - .06 * u, w, h); lay = Image.new("RGB", (W, H)); lay.paste(q, (x, 130)); m = Image.new("L", (W, H)); ImageDraw.Draw(m).rectangle([x, 130, x + w - 1, 130 + h - 1], fill=int(255 * ease(e / .4))); fr.paste(lay, (0, 0), m)
        if e > .3: ImageDraw.Draw(fr).text((x + 14, 130 + h - 14), cap, font=font("Medium", 24), fill=CREAM, anchor="ls", stroke_width=3, stroke_fill=(20, 20, 18))
    pane(im, 100, (.5, .5), t + .3, "Chilean troops in Antofagasta, 1879"); t5 = t - (S["b5"] - D0)
    if t5 > -.1: pane(load("b_officers"), 1000, (.45, .55), t5 + .1, "Bolivian naval officers, 2008")
    d = ImageDraw.Draw(fr); y = 800; x0, x1 = 510, 1410
    fr = words(fr, "1879", (x0, 900), 112, RED, anchor="mm", age=t - .9, shadow=False); fr = words(fr, "the coast is lost", (x0, 988), 38, CREAM, "Medium", "mm", t - 1.1, False)
    fr = words(fr, "1963", (x1, 900), 112, GOLD, anchor="mm", age=t5 - 1.4, shadow=False); fr = words(fr, "the navy is founded", (x1, 988), 38, CREAM, "Medium", "mm", t5 - 1.6, False)
    d = ImageDraw.Draw(fr); t6 = t - (S["b6"] - D0); g = ease((t6 + .2) / 1.2)
    d.ellipse([x0 - 12, y - 12, x0 + 12, y + 12], fill=RED)
    if t5 > 1.2: d.ellipse([x1 - 12, y - 12, x1 + 12, y + 12], fill=GOLD)
    if g > 0: d.line([x0 + 20, y, lerp(x0 + 20, x1 - 20, g), y], fill=CREAM, width=5); fr = words(fr, f"{round(84 * g)} years", (960, 900), 92, CREAM, anchor="mm", age=t6 + .1, shadow=False)
    return fr
def crop_to(im, f, z, w, h):
    s = min(im.width / w, im.height / h) * z; cw, ch = w * s, h * s; x = min(max(f[0] * im.width - cw / 2, 0), im.width - cw); y = min(max(f[1] * im.height - ch / 2, 0), im.height - ch)
    return im.transform((w, h), Image.AFFINE, (s, 0, x, 0, s, y), Image.BICUBIC)
D0 = S["b4"] - .15
P = portrait("b_paz", "bw", 1, .74)
def paz(t, u):
    fr = P(t, u); x = 130; fr = words(fr, "Víctor Paz Estenssoro", (x, 330), 76, age=t - 1.7); fr = words(fr, "President of Bolivia", (x, 412), 40, GOLD, "Medium", age=t - 1.9)
    fr = words(fr, "Supreme Decree 06339", (x, 590), 56, age=t - 3.6); fr = words(fr, "4 January 1963", (x, 664), 56, GOLD, age=t - 3.8); return words(fr, "creates the “River and Lake Force”", (x, 738), 38, CREAM, "Medium", age=t - 4.2)
OF = photo("b_officers", (.42, .56, .78), (.48, .52, .98), credit=PAR)
DZ = portrait("b_daza", None, 1, .73)
def daza(t, u):
    fr = DZ(t, u); fr = words(fr, "10 centavos", (130, 470), 138, GOLD, age=t - 1.3); fr = words(fr, "on every quintal of nitrate, an old unit of weight", (134, 580), 38, CREAM, "Medium", age=t - 1.7); return note(fr, "Hilarión Daza, president of Bolivia in 1878")
AN = photo("b_antof", (.40, .60, .95), (.62, .46, .66), "bw", "The nitrate port of Antofagasta, engraving from a photograph")
def nitr(t, u): return words(AN(t, u), "1878", (1790, 130), 110, GOLD, anchor="rm", age=t - .2)
def treaty(t, u):
    im, at = M.view((-69.2, -23.4, 11), (-69.6, -23.5, 7.5), u); fr = im("bol_before"); fr = dot(fr, at(-70.4, -23.65), t); x, y = at(-70.4, -23.65); fr = label(fr, "Antofagasta", (x - 34, y), 44, (250, 240, 220), anchor="rm", halo=(30, 48, 58))
    fr = label(fr, "BOLIVIA", at(-68.35, -22.55), 60); fr = label(fr, "CHILE", at(-69.45, -24.75), 56, (96, 26, 20)); X, Y = at(-70.2, -24.0)
    fr = label(fr, "24° south: the border", (at(-72.2, -24)[0], Y + 44), 34, (222, 226, 220), "ital", halo=None); ImageDraw.Draw(fr).line([at(-73.6, -24)[0], Y, X - 12, Y], fill=(200, 210, 206), width=3)
    q = Image.new("RGBA", fr.size); a = ease((t - .9) / .35); ImageDraw.Draw(q).rectangle([90, 90, 940, 290], fill=(20, 20, 18, int(225 * a))); fr = Image.alpha_composite(fr.convert("RGBA"), q).convert("RGB")
    fr = words(fr, "The company's argument", (130, 142), 34, GOLD, "SemiBold", age=t - .95, shadow=False); return words(fr, "Treaty of 1874: no higher taxes\non Chilean firms for 25 years", (130, 222), 46, age=t - 1.05, shadow=False)
A2 = photo("b_antof", (.72, .62, .62), (.76, .72, .46), "bw")
def band(fr, a):
    """Dark fade at the bottom, so gold text reads on a busy engraving."""
    m = Image.new("L", (1, H)); m.putdata([int(225 * a * ease((y - 600) / 260)) for y in range(H)]); fr = fr.copy(); fr.paste((14, 13, 11), (0, 0, W, H), m.resize((W, H))); return fr
def auction(t, u): fr = band(A2(t, u), ease((t - 1.7) / .4)); fr = words(fr, "AUCTION", (130, 780), 62, CREAM, "Bold", age=t - 1.9, track=4); return words(fr, "14 February 1879", (126, 890), 128, GOLD, age=t - 2.7)
LA = photo("b_landing", (.36, .52, .92), (.36, .56, .66), "bw", "Chilean troops in the nitrate company's yard after the landing, 1879")
EJ = photo("b_ejercito", (.30, .70, .60), (.45, .62, .80), "bw", "Chilean troops in Antofagasta, 1879")
def lost(t, u):
    im, at = M.view((-68.4, -21.6, 14), (-65.5, -18.2, 28), u); fr = im("bol_after"); fr = label(fr, "BOLIVIA", at(-64.2, -17.6), 70); fr = label(fr, "CHILE", at(-69.4, -25.4), 44, (96, 26, 20)); fr = label(fr, "PERU", at(-72.6, -13.6), 44, (92, 82, 66))
    x, y = at(-69.1, -22.6); return label(fr, "10 centavos?", (at(-71.6, -22.6)[0], y), 58, GOLD, "ital", anchor="rm", age=t - .6, halo=(30, 48, 58))
SHOTS = [(0, photo("b_marines", (.62, .60, .80), (.56, .55, .98), credit=PAR)),
 (1.72, photo("b_patrol", (.50, .50, .98), (.56, .45, .84), credit="A navy patrol boat, carried through the streets, 2008"), "cut"),
 (S["a3"] - .15, photo("b_copa", (.5, .48, 1), (.56, .42, .72), credit="Navy base on Lake Titicaca")), (S["a3"] + 1.55, lake_map),
 (C0, coast), (D0, dates), (S["c1"] - .2, paz), (S["c2"] - .1, OF), (S["d1"] - .15, daza), (S["d2"] - .15, nitr), (S["d3"] - .1, treaty), (S["d5"] - .1, auction),
 (S["d6"] - .05, LA, "cut"), (S["d6"] + 1.75, EJ), (S["e1"] - .15, lost), (S["e2"] - .1, photo("b_diver", (.45, .45, .95), (.46, .36, .62), credit="Navy diving school, Lake Titicaca")), (S["e2"] + 1.7, photo("b_marines", (.70, .66, .62), (.52, .55, .95), credit=PAR))]
if __name__ == "__main__":
    if sys.argv[1] == "render": render("bolivia", "bolivia", "/tmp/claude-0/s/653606993107/scratchpad/bb-long-1-bolivia.mp4", PROD + "/earthsim/data/music/188.mp3", [("hit", S["d6"] - .1, 1, .8), ("wind", C0, .6, 1.2)])
    else: still("bolivia", [float(x) for x in sys.argv[3:]], sys.argv[2])
