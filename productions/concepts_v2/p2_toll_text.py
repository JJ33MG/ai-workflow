"""Proof 2 (concept "Scam Autopsy": one real scam taken apart on screen, the tells ringed, what to do).
The "unpaid toll" text. 45-55 s Short, voice af_bella, Mixkit 288.

Facts (sources in docs/youtube-concepts-dec-2026-v2.md, section "Proof videos"):
- The FBI warned about "unpaid toll" smishing texts in April 2024 (IC3 public service announcement), the FTC in January
  2025 (consumer alert); the texts use nearly identical wording and similar small amounts (NPR 13 Mar 2025; FOX, FBI quotes).
- What to do (FTC): don't click; contact the tolling agency through a number or site you look up yourself; report it with
  the phone's "report junk" or forward it to 7726 (SPAM).
- The pay page asks for card details: the point of the scam is your card (FTC alert, NPR).
The message on screen is a made-up example in the typical wording; the link is masked so it points to no real site.
"""
import os, sys
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import W, H, font, ease, ramp, lerp, mixc, build  # noqa: E402

NAME = "p2_toll_text"
BG = (16, 16, 20)
INK, MUTE, RED, YEL, GREEN, BLUE = (245, 245, 248), (150, 150, 165), (255, 64, 64), (255, 214, 10), (60, 210, 120), (10, 132, 255)
SENDER = "+63 912 •••• 4471"
MSG = ["E-ZPass Notice: You have an unpaid", "toll balance of $6.99. Pay by 11:59 PM", "today to avoid a $50 late fee and", "suspension of your license:",
       "https://ezpass-toll•••.xyz/pay"]

BEATS = [
    {"key": "hook", "say": "This text is fake. And three details give it away in five seconds.", "pause": 0.3},
    {"key": "t1", "say": "One. Look who sent it. A random phone number, sometimes from abroad. Not the toll agency."},
    {"key": "t2", "say": "Two. The link. It's not the agency's real website, just a name made to look close."},
    {"key": "t3", "say": "Three. The pressure. A tiny amount, a deadline tonight, and a scary fee. Small enough to just pay. That's the trick."},
    {"key": "click", "say": "Tap it, and you land on a pay page that wants your card number. That's what they're after."},
    {"key": "do", "say": "Instead: don't tap. Check your toll account by typing the address yourself. Forward the text to seven seven two six. That spells spam. Then delete it."},
    {"key": "fbi", "say": "The FBI warned about this exact text in 2024. The FTC, again in 2025.", "pause": 0.3},
    {"key": "outro", "say": "Follow Scam Autopsy, and spot the next one first.", "pause": 0.2, "tail": 0.9},
]

PX0, PY0, PX1, PY1 = 90, 250, W - 90, 1450   # the phone


def phone_frame(d):
    d.rounded_rectangle([PX0 - 14, PY0 - 14, PX1 + 14, PY1 + 14], radius=90, fill=(60, 60, 70))
    d.rounded_rectangle([PX0, PY0, PX1, PY1], radius=78, fill=(0, 0, 0))
    d.rounded_rectangle([W / 2 - 90, PY0 + 22, W / 2 + 90, PY0 + 64], radius=21, fill=(24, 24, 28))
    d.text((PX0 + 70, PY0 + 44), "9:41", font=font("SemiBold", 34), fill=INK, anchor="lm")


def sms(d, hi=None, glow=0.0):
    """The Messages screen with the scam text. hi = which tell to ring ('sender' | 'link' | 'pressure')."""
    phone_frame(d)
    d.line([(PX0, PY0 + 250), (PX1, PY0 + 250)], fill=(40, 40, 46), width=2)
    d.ellipse([W / 2 - 50, PY0 + 90, W / 2 + 50, PY0 + 190], fill=(110, 110, 120))
    d.text((W / 2, PY0 + 140), "?", font=font("Bold", 56), fill=INK, anchor="mm")
    d.text((W / 2, PY0 + 222), SENDER, font=font("Medium", 32), fill=INK, anchor="mm")
    d.text((W / 2, PY0 + 290), "Text Message · Today 2:14 PM", font=font("Medium", 26), fill=MUTE, anchor="mm")
    bx0, by0 = PX0 + 40, PY0 + 340
    f = font("Regular", 36)
    lh = 52
    d.rounded_rectangle([bx0, by0, PX1 - 90, by0 + 40 + lh * len(MSG)], radius=34, fill=(38, 38, 42))
    for i, line in enumerate(MSG):
        col = BLUE if line.startswith("https") else INK
        d.text((bx0 + 30, by0 + 20 + lh * i), line, font=f, fill=col)
        if line.startswith("https"):
            tw = d.textlength(line, font=f); d.line([(bx0 + 30, by0 + 64 + lh * i), (bx0 + 30 + tw, by0 + 64 + lh * i)], fill=BLUE, width=2)
    boxes = {"sender": (W / 2 - 230, PY0 + 196, W / 2 + 230, PY0 + 250),
             "link": (bx0 + 18, by0 + 14 + lh * 4, bx0 + 600, by0 + 74 + lh * 4),
             "pressure": (bx0 + 18, by0 + 14, PX1 - 100, by0 + 20 + lh * 4)}
    if hi:
        x0, y0, x1, y1 = boxes[hi]; g = 8 + 6 * glow
        d.rounded_rectangle([x0 - g, y0 - g, x1 + g, y1 + g], radius=24, outline=RED, width=8)
    return boxes


def tag(d, n, text, y):
    d.ellipse([110, y - 52, 214, y + 52], fill=RED)
    d.text((162, y), str(n), font=font("Black", 64), fill=INK, anchor="mm")
    d.text((246, y), text, font=font("ExtraBold", 58), fill=INK, anchor="lm")


def draw(key, u, tl, t):
    img = Image.new("RGB", (W, H), BG); d = ImageDraw.Draw(img)
    pulse = 0.5 + 0.5 * ((tl * 2) % 1.0)
    if key == "hook":
        sms(d)
        a = ramp(tl, 0.0, 0.25)
        d.rounded_rectangle([W / 2 - 230, 90, W / 2 + 230, 210], radius=26, fill=mixc(BG, RED, a))
        d.text((W / 2, 150), "FAKE", font=font("Black", 92), fill=mixc(BG, INK, a), anchor="mm")
    elif key in ("t1", "t2", "t3"):
        hi = {"t1": "sender", "t2": "link", "t3": "pressure"}[key]
        sms(d, hi, pulse)
        n = {"t1": 1, "t2": 2, "t3": 3}[key]
        label = {"t1": "the sender", "t2": "the link", "t3": "the pressure"}[key]
        tag(d, n, label, 150)
        if key == "t2" and tl > 1.6:
            d.rounded_rectangle([140, 1180, W - 140, 1380], radius=26, fill=(30, 30, 36), outline=YEL, width=4)
            d.text((W / 2, 1240), "the real toll site?", font=font("Medium", 36), fill=MUTE, anchor="mm")
            d.text((W / 2, 1310), "look it up yourself", font=font("Bold", 46), fill=YEL, anchor="mm")
        if key == "t3":
            for i, (w, at) in enumerate([("$6.99", 1.6), ("11:59 PM", 2.6), ("$50 fee", 3.6)]):
                a = ramp(tl, at, at + 0.3)
                if a > 0:
                    x = 220 + i * 320
                    d.rounded_rectangle([x - 140, 1220, x + 140, 1330], radius=24, fill=mixc(BG, YEL, a))
                    d.text((x, 1275), w, font=font("Black", 48), fill=(20, 20, 20), anchor="mm")
    elif key == "click":
        phone_frame(d)
        d.rounded_rectangle([PX0 + 30, PY0 + 110, PX1 - 30, PY0 + 180], radius=20, fill=(40, 40, 46))
        d.text((W / 2, PY0 + 145), "ezpass-toll•••.xyz", font=font("Medium", 32), fill=MUTE, anchor="mm")
        d.rectangle([PX0 + 30, PY0 + 210, PX1 - 30, PY0 + 330], fill=(120, 30, 160))
        d.text((W / 2, PY0 + 270), "Pay Toll Balance  $6.99", font=font("Bold", 46), fill=INK, anchor="mm")
        fields = ["Full name", "Address", "Card number", "Expiry          CVV"]
        for i, fl in enumerate(fields):
            y = PY0 + 380 + i * 150
            d.text((PX0 + 70, y), fl, font=font("Medium", 30), fill=MUTE)
            col = RED if fl == "Card number" and tl > 2.2 else (90, 90, 100)
            d.rounded_rectangle([PX0 + 60, y + 44, PX1 - 60, y + 118], radius=14, outline=col, width=6 if col == RED else 3)
        if tl > 2.2:
            d.text((W / 2, PY0 + 1050), "-> straight to the scammers", font=font("ExtraBold", 50), fill=RED, anchor="mm")
    elif key == "do":
        steps = [("Don't tap the link", 0.2), ("Type your toll site yourself", 1.4), ("Forward to 7726 (SPAM)", 3.2), ("Delete it", 5.6)]
        d.text((W / 2, 260), "WHAT TO DO", font=font("Black", 84), fill=GREEN, anchor="mm")
        for i, (s, at) in enumerate(steps):
            a = ramp(tl, at, at + 0.35)
            if a <= 0: continue
            y = 470 + i * 230
            d.rounded_rectangle([90, y - 85, W - 90, y + 85], radius=34, fill=mixc(BG, (26, 40, 32), a), outline=mixc(BG, GREEN, a), width=5)
            d.ellipse([130, y - 50, 230, y + 50], fill=mixc(BG, GREEN, a))
            d.text((180, y), str(i + 1), font=font("Black", 56), fill=BG, anchor="mm")
            d.text((270, y), s, font=font("Bold", 50), fill=mixc(BG, INK, a), anchor="lm")
        if tl > 3.4:
            k = ramp(tl, 3.4, 4.0)
            d.text((W / 2, 1420), "7 7 2 6  =  S P A M", font=font("ExtraBold", 64, mono=True), fill=mixc(BG, YEL, k), anchor="mm")
    elif key == "fbi":
        for i, (who, when, at) in enumerate([("FBI", "public warning · April 2024", 0.1), ("FTC", "consumer alert · January 2025", 2.0)]):
            a = ramp(tl, at, at + 0.4)
            y = 600 + i * 400
            d.rounded_rectangle([110, y - 150, W - 110, y + 150], radius=34, fill=mixc(BG, (28, 30, 44), a), outline=mixc(BG, (120, 140, 220), a), width=4)
            d.text((W / 2, y - 40), who, font=font("Black", 120), fill=mixc(BG, INK, a), anchor="mm")
            d.text((W / 2, y + 80), when, font=font("SemiBold", 40), fill=mixc(BG, MUTE, a), anchor="mm")
        d.text((W / 2, 230), "same text, same trick", font=font("ExtraBold", 56), fill=YEL, anchor="mm")
    elif key == "outro":
        a = ramp(tl, 0.0, 0.6)
        d.text((W / 2, 640), "SCAM", font=font("Black", 170), fill=mixc(BG, INK, a), anchor="mm")
        d.text((W / 2, 810), "AUTOPSY", font=font("Black", 170), fill=mixc(BG, RED, a), anchor="mm")
        d.text((W / 2, 960), "one scam, taken apart", font=font("Medium", 42), fill=mixc(BG, MUTE, a), anchor="mm")
        if tl > 1.0:
            d.rounded_rectangle([W / 2 - 220, 1100, W / 2 + 220, 1200], radius=50, fill=(230, 33, 23))
            d.text((W / 2, 1150), "FOLLOW", font=font("ExtraBold", 54), fill=INK, anchor="mm")
    return img


if __name__ == "__main__":
    build(NAME, BEATS, draw, voice="af_bella", speed=1.04, music="288")
