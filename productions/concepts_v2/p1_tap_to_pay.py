"""Proof 1 (concept "Hidden Machinery": what really happens behind an everyday moment, step by step, drawn).
"When you pay with your phone, the shop never sees your card number." 45-55 s Short, voice af_heart, Mixkit 963.

Facts (sources in docs/youtube-concepts-dec-2026-v2.md, section "Proof videos"):
- Phone wallets (Apple Pay, Google Wallet, Samsung Pay) pay with an EMVCo token instead of the card number (PAN); the PCI
  Council: the PAN "is replaced with a surrogate value called a token" (Wikipedia "Tokenization (data security)").
- The card/phone makes an "application cryptogram" for each payment (EMV; Wikipedia "EMV").
- NFC works over 4 cm or less (Wikipedia "Near-field communication", TechRadar); the reader's field powers a passive card.
- Route: terminal -> acquirer (the shop's bank) -> card network -> issuer (your bank), which answers with a response code
  and its own cryptogram (Wikipedia "EMV"); the network's token service swaps the token back (EMVCo tokenization).
- VisaNet processed 257.5 billion transactions in 2025 (Visa annual report via Wikipedia "Visa Inc."):
  257.5e9 / 31,536,000 s = 8,165 a second on average.
- US interchange "averages approximately 2% of transaction value" (Wikipedia "Interchange fee"): 2% of $5 = 10 cents,
  paid by the shop's side to the card's issuer (your bank).
The card numbers on screen are made up (4000 test-style numbers), never a real card.
"""
import math, os, random, sys
from PIL import Image, ImageDraw, ImageFilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import W, H, font, ease, ramp, lerp, mixc, build  # noqa: E402

NAME = "p1_tap_to_pay"
BG1, BG2 = (9, 14, 32), (22, 30, 64)
INK, MUTE, CYAN, GOLD, RED, GREEN = (240, 244, 255), (140, 152, 190), (80, 220, 255), (255, 206, 84), (255, 82, 82), (64, 220, 140)
REAL = "4000 1234 5678 9010"
TOKEN = "4895 3372 0016 5521"
PER_SEC = 257.5e9 / (365 * 86400)

BEATS = [
    {"key": "hook", "say": "When you pay with your phone, the shop never sees your card number.", "pause": 0.3},
    {"key": "token", "say": "Your phone sends a stand-in. A token. A different number that only works from this phone."},
    {"key": "crypt", "say": "Plus a one-time code made for this exact payment. Copy it, and it's useless."},
    {"key": "field", "say": "All of it jumps across a radio field that reaches about four centimetres."},
    {"key": "route", "say": "The terminal sends it to the shop's bank, then to the card network, like Visa or Mastercard."},
    {"key": "swap", "say": "There, the token is swapped back to your real card, and your own bank is asked."},
    {"key": "bank", "say": "Your bank checks the code and your money, and answers. Yes, or no. The answer races back."},
    {"key": "scale", "say": "Visa alone handled two hundred fifty-seven billion of these in 2025. About eight thousand every second."},
    {"key": "fee", "say": "And the trip isn't free. In the US, the bank's cut averages about two percent. On a five dollar coffee, ten cents, paid by the shop, to your bank.", "pause": 0.5},
    {"key": "outro", "say": "Follow for what really happens behind the things you do every day.", "pause": 0.2, "tail": 0.9},
]

_bg = None


def bg():
    global _bg
    if _bg is None:
        _bg = Image.new("RGB", (W, H)); d = ImageDraw.Draw(_bg)
        for y in range(H): d.line([(0, y), (W, y)], fill=mixc(BG1, BG2, y / H))
        for x in range(0, W, 60): d.line([(x, 0), (x, H)], fill=(26, 34, 70))
        for y in range(0, H, 60): d.line([(0, y), (W, y)], fill=(26, 34, 70))
    return _bg.copy()


def phone(d, cx, cy, s=1.0, screen=None):
    w, h = 300 * s, 600 * s
    d.rounded_rectangle([cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], radius=46 * s, fill=(30, 34, 44), outline=(120, 130, 160), width=int(5 * s))
    d.rounded_rectangle([cx - w / 2 + 14 * s, cy - h / 2 + 14 * s, cx + w / 2 - 14 * s, cy + h / 2 - 14 * s], radius=34 * s, fill=(14, 18, 30))
    d.rounded_rectangle([cx - 40 * s, cy - h / 2 + 26 * s, cx + 40 * s, cy - h / 2 + 46 * s], radius=10 * s, fill=(30, 34, 44))
    # wallet card on the screen
    cw, ch = w - 70 * s, (w - 70 * s) * 0.63
    d.rounded_rectangle([cx - cw / 2, cy - ch / 2 - 40 * s, cx + cw / 2, cy + ch / 2 - 40 * s], radius=18 * s, fill=(70, 60, 200))
    d.rounded_rectangle([cx - cw / 2 + 20 * s, cy - ch / 2 - 10 * s, cx - cw / 2 + 70 * s, cy - ch / 2 + 26 * s], radius=6 * s, fill=GOLD)
    d.text((cx, cy + 110 * s), screen or "Hold near reader", font=font("SemiBold", int(24 * s)), fill=MUTE, anchor="mm")


def terminal(d, cx, cy, s=1.0, lit=0.0):
    d.rounded_rectangle([cx - 170 * s, cy - 130 * s, cx + 170 * s, cy + 130 * s], radius=30 * s, fill=(44, 48, 60), outline=(110, 118, 140), width=4)
    d.rounded_rectangle([cx - 130 * s, cy - 95 * s, cx + 130 * s, cy + 20 * s], radius=14 * s, fill=mixc((20, 24, 32), (20, 80, 60), lit))
    d.text((cx, cy - 38 * s), "$5.00" if lit < 0.5 else "APPROVED", font=font("Bold", int(40 * s)), fill=mixc(INK, GREEN, lit), anchor="mm")
    for k in range(4):
        d.arc([cx - (30 + 22 * k) * s, cy + 40 * s, cx + (30 + 22 * k) * s, cy + (80 + 44 * k) * s], 220, 320, fill=MUTE, width=3)


def numline(d, y, label, num, col, size=66, strike=0.0, alpha=1.0):
    f = font("Bold", size, mono=True)
    c = mixc(BG1, col, alpha)
    d.text((W / 2, y - 70), label, font=font("SemiBold", 34), fill=mixc(BG1, MUTE, alpha), anchor="mm")
    d.text((W / 2, y), num, font=f, fill=c, anchor="mm")
    if strike > 0:
        tw = d.textlength(num, font=f); x0 = W / 2 - tw / 2 - 10
        d.line([(x0, y), (x0 + (tw + 20) * strike, y)], fill=RED, width=10)


def title(d, txt, y=170, col=INK, size=60):
    d.text((W / 2, y), txt, font=font("ExtraBold", size), fill=col, anchor="mm")


NODES = [("Terminal", "in the shop"), ("Shop's bank", "acquirer"), ("Card network", "Visa / Mastercard"), ("Your bank", "issuer")]
NY = [430, 720, 1010, 1300]


def route(d, lit_upto, packet=None, packet_label="", back=False, swap=0.0, answer=False):
    for i in range(3):
        d.line([(W / 2, NY[i] + 70), (W / 2, NY[i + 1] - 70)], fill=(70, 82, 130), width=8)
    for i, (a, b) in enumerate(NODES):
        on = i <= lit_upto
        col = CYAN if on else (70, 82, 130)
        d.rounded_rectangle([W / 2 - 230, NY[i] - 66, W / 2 + 230, NY[i] + 66], radius=28, fill=(18, 26, 56), outline=col, width=5)
        d.text((W / 2, NY[i] - 14), a, font=font("Bold", 50), fill=INK if on else MUTE, anchor="mm")
        d.text((W / 2, NY[i] + 34), b, font=font("Medium", 30), fill=MUTE, anchor="mm")
    if packet is not None:
        y = packet
        col = GREEN if back else GOLD
        d.line([(W / 2 + 230, y), (W / 2 + 262, y)], fill=col, width=6)
        d.rounded_rectangle([W / 2 + 262, y - 40, W / 2 + 510, y + 40], radius=20, fill=col)
        d.text((W / 2 + 386, y), packet_label, font=font("Bold", 30), fill=(10, 14, 30), anchor="mm")


def draw(key, u, tl, t):
    img = bg(); d = ImageDraw.Draw(img)
    if key == "hook":
        # phone slides in to the terminal; the real card number is struck out the moment it taps
        k = ramp(tl, 0.0, 0.9)
        terminal(d, W / 2, 1250, 1.2, lit=0.0)
        phone(d, W / 2, lerp(650, 830, k), 0.95)
        numline(d, 230, "your card number", REAL, INK, strike=ramp(tl, 1.2, 1.9))
        if tl > 1.9:
            d.text((W / 2, 330), "NEVER SENT", font=font("Black", 64), fill=RED, anchor="mm")
    elif key == "token":
        a = ramp(tl, 0.2, 0.8)
        numline(d, 300, "your card number (stays on the phone)", REAL, MUTE, size=54, strike=1.0)
        numline(d, 560, "what the phone sends: a TOKEN", TOKEN, GOLD, alpha=a)
        phone(d, W / 2, 1060, 0.8, screen="Token for this phone")
        if tl > 2.6:
            d.rounded_rectangle([170, 1330, W - 170, 1430], radius=26, outline=GOLD, width=4)
            d.text((W / 2, 1380), "works only from this phone", font=font("SemiBold", 40), fill=GOLD, anchor="mm")
    elif key == "crypt":
        rnd = random.Random(int(t * 6))
        code = " ".join("".join(rnd.choice("0123456789ABCDEF") for _ in range(4)) for _ in range(4))
        fixed = "7A1C 3E08 B4D2 115F"
        settle = ramp(tl, 0.3, 1.2)
        numline(d, 330, "+ one-time code (cryptogram)", fixed if settle >= 1 else code, CYAN)
        d.text((W / 2, 450), "made for THIS payment: $5.00, now, this shop", font=font("Medium", 34), fill=MUTE, anchor="mm")
        # a thief copies it and replays it
        c = ramp(tl, 2.4, 3.0)
        if c > 0:
            d.rounded_rectangle([140, 640, W - 140, 1000], radius=30, fill=(40, 20, 30), outline=RED, width=5)
            d.text((W / 2, 720), "copied & used again:", font=font("SemiBold", 40), fill=INK, anchor="mm")
            d.text((W / 2, 810), fixed, font=font("Bold", 56, mono=True), fill=mixc(BG1, INK, c), anchor="mm")
            if tl > 3.3:
                d.text((W / 2, 920), "DECLINED", font=font("Black", 80), fill=RED, anchor="mm")
    elif key == "field":
        terminal(d, W / 2, 1120, 1.3, 0.0)
        py = 640
        phone(d, W / 2, py - 60, 0.8)
        for k in range(5):
            r = ((tl * 160 + k * 70) % 350)
            a = 1 - r / 350
            d.ellipse([W / 2 - r * 1.5, 960 - r * 0.5, W / 2 + r * 1.5, 960 + r * 0.5], outline=mixc(BG1, CYAN, a), width=5)
        # ruler: 4 cm
        g = ramp(tl, 0.8, 1.6)
        if g > 0:
            x = W / 2 + 300
            d.line([(x, 860), (x, 860 + 120 * g)], fill=GOLD, width=8)
            d.line([(x - 26, 860), (x + 26, 860)], fill=GOLD, width=8)
            if g >= 1: d.line([(x - 26, 980), (x + 26, 980)], fill=GOLD, width=8)
            d.text((x + 40, 920), "~4 cm", font=font("Black", 64), fill=GOLD, anchor="lm")
        title(d, "radio field: 13.56 MHz", 240, MUTE, 44)
    elif key == "route":
        lit = 0 if tl < 1.4 else (1 if tl < 2.6 else 2)
        p = NY[0] + (NY[2] - NY[0]) * ramp(tl, 0.8, 3.4)
        route(d, lit, p, "token + code")
        title(d, "the trip", 230, MUTE, 46)
    elif key == "swap":
        s = ramp(tl, 0.6, 1.4)
        p = NY[2] if tl < 1.6 else lerp(NY[2], NY[3], ramp(tl, 1.6, 3.0))
        route(d, 2 if tl < 2.6 else 3, p, "token" if s < 0.5 else "real card")
        d.text((W / 2 - 250, NY[2]), "swap", font=font("Black", 40), fill=mixc(BG1, GOLD, s), anchor="rm")
        title(d, "token -> your real card", 230, GOLD, 50)
    elif key == "bank":
        checks = [("code", 0.4), ("money", 1.3)]
        route(d, 3, lerp(NY[3], NY[0], ramp(tl, 3.0, 4.6)) if tl > 2.6 else NY[3], "YES", back=tl > 2.6)
        for i, (lab, at) in enumerate(checks):
            if tl > at:
                d.text((W / 2 - 250, NY[3] - 30 + i * 60), f"{lab}: OK", font=font("Bold", 40), fill=GREEN, anchor="rm")
        title(d, "your bank decides", 230, GREEN, 50)
    elif key == "scale":
        rnd = random.Random(7)
        n = int(min(1, tl / 4.5) * 900)
        for i in range(n):
            x, y = rnd.uniform(60, W - 60), rnd.uniform(520, 1340)
            r = 7
            d.ellipse([x - r, y - r, x + r, y + r], fill=GREEN if rnd.random() < 0.97 else RED)
        c = ramp(tl, 0.0, 2.6)
        d.rounded_rectangle([90, 220, W - 90, 470], radius=30, fill=(12, 18, 40), outline=CYAN, width=4)
        d.text((W / 2, 300), f"{257.5 * c:.1f} billion", font=font("Black", 92), fill=INK, anchor="mm")
        d.text((W / 2, 400), "payments on Visa's network, 2025", font=font("Medium", 36), fill=MUTE, anchor="mm")
        if tl > 2.8:
            d.text((W / 2, 1430), f"≈ {PER_SEC:,.0f} every second", font=font("Black", 76), fill=GOLD, anchor="mm")
    elif key == "fee":
        # $5.00 coffee, 2% = 10 cents slides off to "your bank"
        cup_y = 700
        d.rounded_rectangle([W / 2 - 150, cup_y - 160, W / 2 + 150, cup_y + 160], radius=30, fill=(236, 230, 220))
        d.rectangle([W / 2 - 150, cup_y - 160, W / 2 + 150, cup_y - 110], fill=(120, 80, 50))
        d.arc([W / 2 + 110, cup_y - 80, W / 2 + 230, cup_y + 60], 270, 90, fill=(236, 230, 220), width=26)
        d.text((W / 2, cup_y + 20), "$5.00", font=font("Black", 80), fill=(60, 40, 30), anchor="mm")
        g = ramp(tl, 3.2, 4.2)
        if tl > 2.0:
            d.text((W / 2, 280), "US average bank cut: ~2%", font=font("Bold", 50), fill=INK, anchor="mm")
        if g > 0:
            cx, cy = lerp(W / 2, W / 2, g), lerp(cup_y + 200, 1240, g)
            d.ellipse([cx - 80, cy - 80, cx + 80, cy + 80], fill=GOLD, outline=(200, 150, 40), width=6)
            d.text((cx, cy), "10¢", font=font("Black", 60), fill=(60, 40, 10), anchor="mm")
        if tl > 5.0:
            d.text((W / 2, 1400), "shop  ->  your bank", font=font("Bold", 52), fill=GOLD, anchor="mm")
    elif key == "outro":
        a = ramp(tl, 0.0, 0.6)
        d.text((W / 2, 620), "HIDDEN", font=font("Black", 140), fill=mixc(BG1, INK, a), anchor="mm")
        d.text((W / 2, 770), "MACHINERY", font=font("Black", 140), fill=mixc(BG1, CYAN, a), anchor="mm")
        d.text((W / 2, 920), "what really happens behind everyday things", font=font("Medium", 38), fill=mixc(BG1, MUTE, a), anchor="mm")
        if tl > 1.0:
            d.rounded_rectangle([W / 2 - 220, 1080, W / 2 + 220, 1180], radius=50, fill=(230, 33, 23))
            d.text((W / 2, 1130), "FOLLOW", font=font("ExtraBold", 54), fill=(255, 255, 255), anchor="mm")
    return img


if __name__ == "__main__":
    build(NAME, BEATS, draw, voice="af_heart", speed=1.02, music="963")
