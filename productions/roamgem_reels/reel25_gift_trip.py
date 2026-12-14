"""RoamGem reel 25 = "RoamGem 23" (14 Dec): give a road trip as a gift. Christmas hook, a yes/no question everyone has an
answer to: "Would you give someone a road trip for Christmas?" Opening test day 5 (14 Dec): this reel opens on THE RED
TITLE CARD (A ROAD TRIP / FOR CHRISTMAS?); the other reel today (RoamGem 22) opens on a moving shot.

The gift, as the app really offers it (checked 14 Dec in roadgem and in the live bundle on roamgem.com, index-rnzA2YJB.js):
- frontend/src/i18n/en.json "gift.*": page "Give a road trip" (footer link, route /gift); two gifts: "A Trip pass"
  ("Everything Plus gives, for one road trip of their choice.") and "A year of Plus" ("Unlimited trips, every gem, the
  cheapest route and the PDF, for a whole year."); How it works: "You pay once; no subscription starts." / "You get a
  voucher with a code to print or send." / "They log in at roamgem.com and redeem the code."; the voucher: "Gift
  voucher", optional For / From / a short message, "Code", "Redeem at roamgem.com/gift after logging in."
- Prices: frontend/src/hooks/usePurchaseEvent.ts PRICE_EUR giftTripPass 4.99, giftPlusYear 35 (GiftPage.tsx shows
  "€4.99" and "€35", the year as a whole number); backend/src/utils/gifts.ts GIFT_CENTS = TRIP_PASS_CENTS 499 and
  PLUS_YEARLY_CENTS 3500 (billing.ts), VAT included, paid once through Stripe (mode 'payment').
- Code format RG-XXXX-XXXX (gifts.ts newGiftCode; the app's own placeholder "RG-XXXX-XXXX" is drawn on the voucher).
- Redeem (gifts.ts redeemGift): a year of Plus adds a year; a Trip pass becomes a credit, spent with "Use my gift Trip
  pass on this trip" (TripResultsPage). Legal: unredeemed vouchers can be returned within 14 days (en.json legal plus5).
The gift is the planning (Plus / the Trip pass), not the trip itself: the voice-over says the road is paid on the road.

Real RoamGem trip planned 14 Dec: Lucerne to Montreux by car in 3 days (19-21 Dec 2026, hotels), trip
cmxmql6t400dn5aocxo2t360j. Stops Lucerne, Gruyères, Montreux; nights Gruyères and Montreux; 215 km; Switzerland only.
Days: 1 Lucerne Christmas market, Fribourg, Gruyères (castle); 2 Château de Gruyères, Lac de la Gruyère, Charmey,
Château-d'Oex, Montreux Christmas market; 3 Château de Chillon, Montreux.
Costs from the trip (prices of 2026-11-22): fuel €20.80 + €5.05 = €25.85, Swiss yearly vignette €43, no tolls, 2 hotel
nights at the app's average €110 = €220; whole trip €288.85 (the trip's totalCost 289). No borders crossed.
Gems as the app shows them on the free view: Verenaschlucht (day 1, 4.8, 1,326 Google reviews), Chaplin's World (day 2,
4.8, 10,385; not shown), Quais de Montreux (day 3, 4.8, 739). Photos from Google Maps (the app's credit API has none).
Footage: Pixabay (Pixabay Content License). Labelled only where the tags name the place: Lucerne 309705 (Chapel Bridge),
38805 (Lucerne old town), Lake Lucerne 229465, Lake Geneva 177988. Unlabelled: snowy forest road 325502, chestnut stall
388470 (no place named; never labelled as Montreux)."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image, ImageDraw
import reelkit
from reelkit import (CREAM, GREEN, INK, INTER, BEBAS, RED, W, H, WHITE, ease, encode_narrated, font, narrate_lines,
                     render_frames, still)

C = "/tmp/claude-0/reel/clips"
G = "/tmp/claude-0/reel/gems25"
WORK = "/tmp/claude-0/reel/work_reel25"
STOPS = [("Lucerne", 47.0502, 8.3093, "up"), ("Gruyères", 46.5844, 7.0787, "right"), ("Montreux", 46.4312, 6.9107, "down")]
MUTED = (110, 105, 95)

def wrap(d, text, f, width):
    out, line = [], ""
    for w in text.split():
        t = (line + " " + w).strip()
        if d.textlength(t, font=f) > width and line: out.append(line); line = w
        else: line = t
    return out + [line]

def gifts_card(t):
    """The two gifts as the gift page shows them: name, price, the app's own description; the second lands later."""
    im = Image.new("RGB", (W, H), CREAM); d = ImageDraw.Draw(im)
    d.text((W // 2, 300), "GIVE A ROAD TRIP", font=font(BEBAS, 130), fill=RED, anchor="mm")
    rows = [("A Trip pass", "€4.99", "Everything Plus gives, for one road trip of their choice.", 0.2),
            ("A year of Plus", "€35", "Unlimited trips, every gem, the cheapest route and the PDF, for a whole year.", 2.6)]
    for i, (name, price, desc, at) in enumerate(rows):
        k = ease((t - at) / 0.4)
        if k <= 0: continue
        y = 470 + i * 560 + int(80 * (1 - k))
        d.rounded_rectangle([90, y, W - 90, y + 500], radius=28, fill=WHITE, outline=INK if i == 0 or t > at else (205, 190, 165), width=4)
        d.text((150, y + 80), name, font=font(INTER.format("SemiBold"), 60), fill=INK, anchor="lm")
        d.text((150, y + 205), price, font=font(INTER.format("Bold"), 110), fill=RED, anchor="lm")
        f = font(INTER.format("Medium"), 42)
        for j, ln in enumerate(wrap(d, desc, f, W - 300)):
            d.text((150, y + 320 + j * 56), ln, font=f, fill=MUTED, anchor="lm")
    d.text((W // 2, 1640), "You pay once; no subscription starts.", font=font(INTER.format("Medium"), 42), fill=INK, anchor="mm")
    return im

def voucher_card(t):
    """The printable voucher's layout (GiftVoucherPage): a drawing, with the app's placeholder code, no invented names."""
    im = Image.new("RGB", (W, H), GREEN); d = ImageDraw.Draw(im)
    d.text((W // 2, 280), "GIFT VOUCHER", font=font(BEBAS, 140), fill=CREAM, anchor="mm")
    k = ease(t / 0.5)
    v = Image.new("RGB", (900, 1000), CREAM); vd = ImageDraw.Draw(v)
    vd.rectangle([6, 6, 893, 993], outline=INK, width=6)
    vd.text((60, 80), "RoamGem · Gift voucher", font=font(INTER.format("Medium"), 38), fill=MUTED, anchor="lm")
    vd.text((60, 200), "A Trip pass", font=font(INTER.format("Bold"), 96), fill=INK, anchor="lm")
    f = font(INTER.format("Medium"), 44)
    for j, ln in enumerate(wrap(vd, "Everything Plus gives, for one road trip of their choice.", f, 780)):
        vd.text((60, 320 + j * 60), ln, font=f, fill=INK, anchor="lm")
    for x in range(60, 840, 30): vd.line([(x, 520), (x + 15, 520)], fill=(170, 160, 140), width=4)
    vd.text((60, 600), "Code", font=font(INTER.format("Medium"), 38), fill=MUTED, anchor="lm")
    vd.text((60, 700), "RG-XXXX-XXXX", font=font(INTER.format("SemiBold"), 84), fill=INK, anchor="lm")
    f2 = font(INTER.format("Medium"), 38)
    for j, ln in enumerate(wrap(vd, "Redeem at roamgem.com/gift after logging in.", f2, 780)):
        vd.text((60, 830 + j * 52), ln, font=f2, fill=MUTED, anchor="lm")
    vr = v.convert("RGBA").rotate(-3 * (1 - 0.6 * k), expand=True, resample=Image.BICUBIC)
    im.paste(vr, ((W - vr.width) // 2, int(420 + 140 * (1 - k))), vr)
    d.text((W // 2, 1600), "Print it, or send the link.", font=font(INTER.format("Medium"), 46), fill=CREAM, anchor="mm")
    return im

# This reel's own cards ride on the kit's "passport" slot (as reel23 does).
_orig_passport = reelkit.passport_card
def _card(photo, name, line, t):
    if line == "gifts": return gifts_card(t)
    if line == "voucher": return voucher_card(t)
    return _orig_passport(photo, name, line, t)
reelkit.passport_card = _card

LINES = [
    ("h", "Would you give someone a road trip for Christmas?"),
    ("a", "On RoamGem, you can. A Trip pass, four ninety-nine. Or a year of Plus, thirty-five euros."),
    ("v", "Pay once. They get a voucher with a code."),
    ("m", "A real trip to plan with it: Lucerne to Montreux, three days."),
    ("d1", "Day one: Lucerne's Christmas market."),
    ("g1", "And a gorge RoamGem found on the way."),
    ("gr", "The night in Gruyères, the village with its castle."),
    ("d2", "Then Lake Geneva, and Montreux's Christmas market."),
    ("g3", "Day three: Chillon Castle, and the lakeside quays."),
    ("c", "The road itself: fuel, vignette, two hotel nights. About two hundred and eighty-nine euros."),
    ("x", "So: would you give a road trip?"),
    ("e", "RoamGem. Coming soon."),
]

def shots(d):
    pad = 0.3
    return [
        (d["h"] + pad + 0.5, "title", {"photo": still(f"{C}/388470.mp4", 5), "top": "A ROAD TRIP", "bottom": "FOR CHRISTMAS?"}),
        (d["a"] + pad + 0.9, "passport", {"photo": None, "name": "", "line": "gifts"}),
        (d["v"] + pad + 0.6, "passport", {"photo": None, "name": "", "line": "voucher"}),
        (d["m"] + pad, "map", {"places": STOPS, "upto": 2, "title": "3 DAYS", "final": True, "by": "car"}),
        (d["d1"] + pad + 0.3, "clips", {"list": [(f"{C}/309705.mp4", 2), (f"{C}/38805.mp4", 9)], "label": "Day 1 | Lucerne"}),
        (d["g1"] + pad + 0.4, "gem", {"photo": Image.open(f"{G}/g1.jpg").convert("RGB"), "name": "Verenaschlucht", "rating": "★ 4.8 · 1,326 Google reviews", "credit": "Photo: Google Maps", "n": 1, "heading": "GEM · DAY 1"}),
        (d["gr"] + pad + 0.3, "clip", {"src": f"{C}/325502.mp4", "start": 3}),
        (d["d2"] + pad + 0.4, "clips", {"list": [(f"{C}/177988.mp4", 0.5), (f"{C}/388470.mp4", 1)]}),
        (d["g3"] + pad + 0.4, "gem", {"photo": Image.open(f"{G}/g3.jpg").convert("RGB"), "name": "Quais de Montreux", "rating": "★ 4.8 · 739 Google reviews", "credit": "Photo: Google Maps", "n": 2, "heading": "GEM · DAY 3"}),
        (d["c"] + pad + 0.7, "receipt", {"title": "THE ROAD ITSELF", "rows": [("Fuel", "€26"), ("Swiss vignette", "€43"), ("2 hotel nights", "€220")], "total": "€289", "note": "Estimates · hotel nights at the app's average €110"}),
        (d["x"] + pad + 0.6, "clip", {"src": f"{C}/229465.mp4", "start": 2, "hook": ["WOULD YOU", "GIVE IT?"], "label": "Lake Lucerne"}),
        (d["e"] + pad + 1.1, "end", {}),
    ]

if __name__ == "__main__":
    dur = narrate_lines(LINES, WORK)
    plan = shots(dur)
    frames, total = render_frames(plan, WORK)
    t, voice = 0.0, []
    for (k, _), (secs, _, _) in zip(LINES, plan):
        voice.append((f"{WORK}/{k}.mp3", t + (0.1 if k == "h" else 0.25))); t += secs
    dst = "/home/user/roamgem-social/roamgem_reel25_gift_trip.mp4"
    encode_narrated(frames, total, voice, dst)  # runs productions/master.py: -14 LUFS, <= -1.5 dBTP
    print(f"{total:.1f} s -> {dst}")
