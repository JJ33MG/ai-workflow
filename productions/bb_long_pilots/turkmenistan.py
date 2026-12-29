"""Proof 2: The Dictator Who Renamed the Months. python turkmenistan.py render | still <out> <seconds...>"""
import sys
from engine import *
T = json.load(open(B + "turkmenistan/timeline.json")); LINES, TOTAL = T["lines"], T["total"]; S = {l["key"]: l["start"] for l in LINES}
M = PaperMap("tkm"); PAPER = (244, 238, 226)
# month: (Turkmen name 2002-2008, what it stood for, first weekday of 2003 (Mon = 0), days)
MON = [("January", "Türkmenbaşy", "himself", 2, 31), ("February", "Baýdak", "the flag", 5, 28), ("March", "Nowruz", "spring new year", 5, 31), ("April", "Gurbansoltan", "his mother", 1, 30),
 ("May", "Magtymguly", "a poet", 3, 31), ("June", "Oguz", "a legendary ancestor", 6, 30), ("July", "Gorkut", "an epic hero", 1, 31), ("August", "Alp Arslan", "a sultan", 4, 31),
 ("September", "Ruhnama", "his own book", 0, 30), ("October", "Garaşsyzlyk", "independence", 2, 31), ("November", "Sanjar", "a sultan", 5, 30), ("December", "Bitaraplyk", "neutrality", 0, 31)]
def sheet(k, w, t_new, big=True):
    """One paper calendar page; t_new = seconds since the new name was printed over the old one (< 0: not yet)."""
    en, tk, what, wd, n = MON[k]; h = round(w * 1.12); im = Image.new("RGB", (w, h), PAPER); d = ImageDraw.Draw(im); u = w / 700; band = round(205 * u); d.rectangle([0, 0, w, band], fill=(34, 104, 74))
    a = ease(t_new / .35); f1 = font("serif", round(80 * u)); 
    if a < .5: d.text((w / 2, band / 2), en, font=f1, fill=tuple(int(lerp(255, c, 2 * a)) for c in (34, 104, 74)), anchor="mm")
    a = max(0, 2 * a - 1)
    if a > 0:
        s = round(84 * u)
        while d.textlength(tk, font=font("serif", s)) > w * .88: s -= 1
        c = tuple(int(lerp(g, q, a)) for g, q in zip((34, 104, 74), GOLD)); d.text((w / 2, band * .43), tk, font=font("serif", s), fill=c, anchor="mm"); d.text((w / 2, band * .82), en, font=font("Medium", round(30 * u)), fill=tuple(int(lerp(g, 235, a)) for g in (34, 104, 74)), anchor="mm")
    for i, c in enumerate("MTWTFSS"): d.text((w * (.11 + .13 * i), band + 48 * u), c, font=font("Bold", round(28 * u)), fill=(150, 130, 108), anchor="mm")
    for q in range(n):
        c, r = (wd + q) % 7, (wd + q) // 7; d.text((w * (.11 + .13 * c), band + (112 + 80 * r) * u), str(q + 1), font=font("Medium", round(38 * u)), fill=(178, 60, 46) if c == 6 else (52, 48, 42), anchor="mm")
    return im
def place(fr, im, x, y, rot=0.):
    """Paper on the table: soft shadow, a touch of tilt."""
    r = im.convert("RGBA").rotate(rot, Image.BICUBIC, expand=True); a = r.split()[3]; ov = Image.new("RGBA", fr.size); sh = Image.new("RGBA", r.size, (0, 0, 0, 0)); sh.putalpha(a.point(lambda v: int(v * .6))); X, Y = int(x - r.width / 2), int(y - r.height / 2)
    ov.paste(sh, (X + 10, Y + 16)); ov = ov.filter(ImageFilter.GaussianBlur(14)); ov.alpha_composite(r, (max(0, X), max(0, Y))); return Image.alpha_composite(fr.convert("RGBA"), ov).convert("RGB")
FA = photo("t_2002", (.10, .36, 1.0), (.12, .35, .94))
def face(k, t_new, z=0):
    """His photo beside a calendar page. k = None: the pages riffle through the year, each name replaced in turn."""
    def f(t, u):
        p, tn = (k, t - t_new) if k is not None else ((int(t / .52)) % 12, t % .52 - .16)
        im = load("t_2002"); hh = 1190 + z + 50 * u; s = im.width / (hh * im.width / im.height); w = im.width / s
        key = "facebg"
        if key not in _ph_: q = im.resize((W, round(im.height * W / im.width))).crop((0, 300, W, 1380)).filter(ImageFilter.GaussianBlur(40)); _ph_[key] = ImageEnhance.Brightness(q).enhance(.42)
        fr = _ph_[key].copy(); lay = im.transform((W, H), Image.AFFINE, (s, 0, -(W - w - 40) * s, 0, s, 30 * s), Image.BICUBIC); m = Image.new("L", (W, 1), 0); x0 = int(W - w - 40)
        for i in range(W): m.putpixel((i, 0), int(255 * ease((i - x0 - 6) / 220) * ease((x0 + w - 6 - i) / 120)))
        fr.paste(lay, (0, 0), m.resize((W, H))); return vignette(place(fr, sheet(p, 800, tn), 545, 540, (-1.6, .9, -.4, 1.3)[p % 4] + .6 * u))
    return f
_ph_ = {}
def year(fr, t, new, hot=(), dim=False, mean=None, x0=0, w=W):
    """Twelve small pages; new(k) = time the new name lands; mean(k) = time its meaning is written under it."""
    d = ImageDraw.Draw(fr); cw, ch, gx, gy = 410, 286, 40, 38; X0 = (W - 4 * cw - 3 * gx) / 2; Y0 = (H - 3 * ch - 2 * gy) / 2
    for k, (en, tk, what, _, _) in enumerate(MON):
        x, y = X0 + (k % 4) * (cw + gx), Y0 + (k // 4) * (ch + gy); a = ease((t - new(k)) / .3); on = (k in hot) or not dim; band = (34, 104, 74) if on else (70, 82, 76); body = PAPER if on else (150, 146, 138)
        d.rectangle([x + 6, y + 9, x + cw + 6, y + ch + 9], fill=(10, 10, 9)); d.rectangle([x, y, x + cw, y + ch], fill=body); d.rectangle([x, y, x + cw, y + 92], fill=band)
        s = 46
        while d.textlength(tk, font=font("serif", s)) > cw - 40: s -= 1
        nm, f, c = (tk, font("serif", s), GOLD) if a > .5 else (en, font("serif", 46), (255, 255, 255)); c = tuple(int(lerp(b, q, abs(2 * a - 1))) for b, q in zip(band, c)); d.text((x + cw / 2, y + 45), nm, font=f, fill=c, anchor="mm")
        m = mean(k) if mean else None
        if m is not None and t > m:
            q = ease((t - m) / .3); s = 44
            while d.textlength(what, font=font("ital", s)) > cw - 36: s -= 1
            c = tuple(int(lerp(b, g, q)) for b, g in zip(body, (178, 60, 46) if k in (0, 3, 8) else (44, 40, 34))); d.text((x + cw / 2, y + 170), what, font=font("ital", s), fill=c, anchor="mm"); d.text((x + cw / 2, y + 244), en, font=font("Medium", 24), fill=(128, 118, 104), anchor="mm")
        else:
            for r in range(4):
                for c in range(7): d.rectangle([x + 38 + c * 50, y + 118 + r * 40, x + 38 + c * 50 + 30, y + 118 + r * 40 + 20], fill=(222, 212, 194) if on else (136, 132, 124))
    return fr
def table(): return Image.new("RGB", (W, H), (38, 33, 28))
def zoom(fr, z): return crop(fr, W / 2, H / 2, W / z)
def ego(t, u): return zoom(year(table(), t, lambda k: -9, hot=(0, 3), dim=t > .9, mean=lambda k: 1.0 if k in (0, 3) else None), 1 + .04 * u)
def lesson(t, u): return zoom(year(table(), t, lambda k: -9, mean=lambda k: .1 + .14 * k), 1.0 + .04 * u)
def yes(t, u): return zoom(year(table(), t, lambda k: .05 + .1 * k), 1.04 - .03 * u)
def tkm(t, u):
    im, at = M.view((60, 44, 80), (59.5, 39.6, 30), u); fr = im("tkm_alone"); fr = label(fr, "TURKMENISTAN", at(59.2, 39.7), 46, age=t - .3); fr = label(fr, "IRAN", at(55.5, 34.6), 40, (110, 98, 80)); return label(fr, "CASPIAN\nSEA", at(50.9, 41.6), 26, (180, 204, 210), "ital", halo=None)
def ussr(t, u):
    im, at = M.view((66, 52, 100), (60, 43.5, 48), u); fr = im("tkm_ussr"); fr = label(fr, "SOVIET UNION", at(70, 53.5), 80, (255, 242, 224), halo=(120, 40, 30)); return label(fr, "Turkmenistan", at(59.4, 39.4), 46, (255, 246, 226), age=t - .8, halo=(110, 36, 28))
def split(t, u):
    im, at = M.view((60, 43.5, 48), (59.6, 41, 36), u); fr = Image.blend(im("tkm_ussr"), im("tkm_alone"), ease((t - .1) / 1.0)); fr = label(fr, "TURKMENISTAN", at(59.3, 39.5), 44, age=t - .7); return words(fr, "1991", (130, 170), 130, GOLD, age=t - .3)
BOSS = photo("t_98a", (.13, .50, .62), (.12, .47, .46), "bw", "Saparmurat Niyazov, photographed in 1998")
def boss(t, u):
    fr = BOSS(t, u); q = Image.new("RGBA", fr.size); ImageDraw.Draw(q).rectangle([960, 340, 1730, 680], fill=(20, 20, 18, int(215 * ease((t - .4) / .3)))); fr = Image.alpha_composite(fr.convert("RGBA"), q).convert("RGB")
    fr = words(fr, "First Secretary", (1010, 420), 78, age=t - .5); fr = words(fr, "Communist Party of Turkmenistan", (1012, 502), 38, CREAM, "Medium", age=t - .7); return words(fr, "1985 – 1991", (1010, 600), 78, GOLD, age=t - .9)
def note_(t, u):
    im = load("t_note96"); e = u; fr = crop(im, lerp(.52, .74, ease(u)) * im.width, lerp(.24, .235, u) * im.height, lerp(.96, .50, ease(u)) * im.width); return note(vignette(fr), "10,000 manat banknote, 1996")
AR = portrait("t_arch3", None, 1, .72, "The Arch of Neutrality, Ashgabat, 2019")
def sun(t, u): fr = AR(t, u); fr = words(fr, "The statue turned", (130, 470), 84, age=t - .2); return words(fr, "with the sun", (130, 570), 84, GOLD, age=t - .7)
def named(P, a, b, c):
    def f(t, u): fr = P(t, u); fr = words(fr, a, (150, 420), 44, CREAM, "Medium", age=t - .05); fr = words(fr, b, (146, 510), 112, GOLD, age=t - .15); return words(fr, c, (150, 610), 52, CREAM, "ital", age=t - .3)
    return f
if not os.path.exists(B + "img/t_flagcrop.png"):
    q = Image.open(B + "img/t_98a.jpg"); w, h = q.size; q.crop((int(.262 * w), 0, int(.458 * w), int(.60 * h))).filter(ImageFilter.GaussianBlur(.8)).save(B + "img/t_flagcrop.png")
flag = named(portrait("t_flagcrop", None, 1, .73, "The flag of Turkmenistan, 1998"), "February", "Baýdak", "“the flag”")
poet = named(portrait("t_stamp59", None, 1, .73, "Magtymguly on a Soviet stamp, 1959"), "May", "Magtymguly", "a poet of the 1700s")
def sultans(t, u):
    fr = table(); 
    for n, x, cap, sub, dt in (("t_alp", 520, "Alp Arslan", "ruled 1063 – 1072", 0), ("t_sanjar", 1400, "Sultan Sanjar", "his tomb at Merv; ruled 1118 – 1157", 1.0)):
        im = load(n); q = ease((t - dt + .3) / .4); w, h = 700, 780; s = max(w / im.width, h / im.height) * (1 + .05 * u); cw, ch = w / s, h / s; p = im.transform((w, h), Image.AFFINE, (1 / s, 0, (im.width - cw) / 2, 0, 1 / s, (im.height - ch) * .4), Image.BICUBIC)
        if q > 0: fr = Image.blend(fr, place(fr, p, x, 440), q)
        fr = words(fr, cap, (x, 890), 58, GOLD, anchor="mm", age=t - dt - .1, shadow=False); fr = words(fr, sub, (x, 955), 34, CREAM, "Medium", "mm", t - dt - .2, False)
    return fr
def council(t, u):
    fr = photo("t_view", (.5, .52, .98), (.5, .46, .70), credit="Ashgabat, the capital, photographed in 2018")(t, u); fr = words(fr, "August 2002", (130, 200), 120, GOLD, age=t - .15); return words(fr, "The People's Council (Halk Maslahaty)", (134, 308), 46, CREAM, "SemiBold", age=t - 2.0)
SHOTS = [(0, face(None, 0)), (S["a2"] - .1, face(0, 1.0, 130), "cut"), (S["a3"] - .1, face(3, 1.0, 230), "cut"), (S["a4"] - .12, photo("t_98a", (.22, .46, .66), (.20, .46, .54), credit="Saparmurat Niyazov, 1998")), (S["a4"] + 1.9, tkm),
 (S["b1"] - .1, note_), (S["b2"] - .1, photo("t_arch2", (.5, .52, 1), (.52, .15, .74), credit="The Arch of Neutrality, Ashgabat, 2022")), (S["b3"] - .1, sun),
 (S["b4"] - .1, ego), (S["c1"] - .1, flag), (S["c2"] - .1, poet), (S["c3"] - .1, sultans), (S["d1"] - .1, lesson),
 (S["d2"] - .1, ussr), (S["d2"] + 4.05, boss), (S["d4"] - .1, photo("t_egemen", (.42, .45, .95), (.66, .30, .50), credit="Niyazov (centre) with the leaders of other new republics, about 1991")), (S["d4"] + 2.5, split),
 (S["e1"] - .1, council), (S["e2"] - .1, yes), (S["f1"] - .1, photo("t_ruhmon", (.52, .48, .98), (.53, .40, .66), credit="A monument to Niyazov's own book, the Ruhnama, Ashgabat")), (S["f2"] - .1, photo("t_hazar", (.80, .48, .52), (.66, .52, .86), credit="Statue of Niyazov in Hazar, 2018"))]
if __name__ == "__main__":
    if sys.argv[1] == "render": render("turkmenistan", "turkmenistan", "/tmp/claude-0/s/653606993107/scratchpad/bb-long-2-turkmenistan.mp4", PROD + "/earthsim/data/music/184.mp3", [("wind", S["b4"] - .3, .6, 1.2), ("wind", S["d2"] - .3, .6, 1.2), ("hit", S["e2"] - .05, .8, .8)])
    else: still("turkmenistan", [float(x) for x in sys.argv[3:]], sys.argv[2])
