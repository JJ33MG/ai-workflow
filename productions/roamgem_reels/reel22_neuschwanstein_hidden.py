"""RoamGem reel 22 (13 Dec): famous or hidden? Neuschwanstein (the format that leads the channel: "Famous or hidden?" 280
views, see LEARNINGS.md). Opening test day 4: this reel opens on the red title card; reel 23 opens on its moving shot.

A real RoamGem trip planned on 13 Dec: Innsbruck to Füssen by car in 3 days (15-17 Jun 2027, hotels), trip
cmxlb24710070aotm6mpyje0v. Stops Innsbruck, Mittenwald, Füssen; nights Mittenwald and Füssen (2 nights). Highlight in
the trip: "Neuschwanstein Castle perched above alpine forests".
Costs from the trip (prices of 2026-11-22): day 1 fuel €4.71, day 2 fuel €8.38 + Austrian 10-day vignette €12.80
(costs/tables.ts AT); no tolls. Fuel €13.09; 2 hotel nights at the app's average €110 = €220; whole trip €245.89 (the
trip's totalCost 246; Jarne's rule: a trip price always includes the nights).
Gem as the app shows it: Aussichtsplattform Höllkopf (day 2, 4.9, 187 Google reviews, Am Plansee, Gemeinde Reutte;
photo from Google Maps), 10.0 km in a straight line from Neuschwanstein Castle (47.5576, 10.7498) by the coordinates
RoamGem gives.
Feature: the photo challenge (en.json pm.challengeTitle "Photo challenge, 50 points", pm.challengeNote "A normal photo
here is 10 points. The challenge counts only when you are at the gem."; board.prize "The best explorer of each month
wins a year of RoamGem Plus.").
Footage: Pixabay (Pixabay Content License). Labelled only where the tags name the place: Neuschwanstein 299717
(tags Neuschwanstein), Innsbruck 320199 (tags innsbruck), Mittenwald 84917 (tags Mittenwald). Unlabelled: alpine
valleys 56592, 127117."""
import os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
from reelkit import LOG_FIX, encode_narrated, narrate_lines, render_frames, still

C = "/tmp/claude-0/reel/clips"
G = "/tmp/claude-0/reel/gems22"
WORK = "/tmp/claude-0/reel/work_reel22"
STOPS = [("Innsbruck", 47.2692, 11.4041, "down"), ("Mittenwald", 47.4411, 11.2634, "left"), ("Füssen", 47.5711, 10.702, "up")]

LINES = [
    # Kokoro reads "Neuschwanstein" as "new-shwan-stine"; the spelling below gives "noy-shwan-stine".
    ("h", "Noyshwan stine. Or a lookout just ten kilometres away?"),
    ("m", "A real RoamGem trip: Innsbruck to Füssen, in three days."),
    ("s", "Day one starts in Innsbruck."),
    ("k", "Then over the border to Mittenwald."),
    ("r", "Fuel, the Austrian vignette and two hotel nights: the whole trip, about two hundred and forty-six euros."),
    ("f", "Day two: Noyshwan stine. The fairytale castle everyone has seen."),
    ("g", "But the same day, RoamGem found this lookout. Four point nine stars, from only a hundred and eighty-seven reviews."),
    ("p", "And at the gem, take its photo challenge. Fifty points, but only when you're really there."),
    ("x", "Famous or hidden? Which one would you pick?"),
    ("e", "RoamGem. Coming soon."),
]

def gem_photo():
    """The portrait photo cropped to the polaroid's shape around the peak and its reflection."""
    im = Image.open(f"{G}/g1.jpg").convert("RGB")
    return im.crop((0, 300, im.width, 300 + int(im.width * 680 / 800)))

def shots(d):
    pad = 0.45
    return [
        (d["h"] + pad + 0.6, "title", {"photo": still(f"{C}/299717.mp4", 3), "top": "NEUSCHWANSTEIN", "bottom": "OR HIDDEN?"}),
        (d["m"] + pad, "map", {"places": STOPS, "upto": 2, "title": "3 DAYS", "final": True, "by": "car"}),
        (d["s"] + pad + 0.3, "clip", {"src": f"{C}/320199.mp4", "start": 2, "x": 0.6, "fix": LOG_FIX, "label": "Day 1 | Innsbruck"}),
        (d["k"] + pad + 0.3, "clip", {"src": f"{C}/84917.mp4", "start": 20, "x": 0.5, "label": "Day 1 | Mittenwald"}),
        (d["r"] + pad + 0.6, "receipt", {"title": "INNSBRUCK TO FÜSSEN", "rows": [("Fuel", "€13.09"), ("Vignette Austria", "€12.80"), ("2 hotel nights", "€220")], "total": "€245.89", "note": "Estimates · hotel €110 a night, the app's average"}),
        (d["f"] + pad, "clip", {"src": f"{C}/299717.mp4", "start": 2, "x": 0.5, "label": "Day 2 | Neuschwanstein"}),
        (d["g"] + pad + 0.6, "gem", {"photo": gem_photo(), "name": "Aussichtsplattform Höllkopf", "rating": "★ 4.9 · 187 Google reviews", "credit": "Photo: Google Maps", "n": 1, "heading": "HIDDEN · 10 KM AWAY"}),
        (d["p"] + pad + 0.6, "list", {"title": "PHOTO CHALLENGE", "rows": [("Challenge at the gem", "50 points"), ("A normal photo here", "10 points")], "note": "The challenge counts only\nwhen you are at the gem"}),
        (d["x"] + pad, "clips", {"list": [(f"{C}/56592.mp4", 2), (f"{C}/127117.mp4", 8)]}),
        (d["e"] + pad + 1.2, "end", {}),
    ]

if __name__ == "__main__":
    dur = narrate_lines(LINES, WORK)
    plan = shots(dur)
    frames, total = render_frames(plan, WORK)
    t, voice = 0.0, []
    for (k, _), (secs, _, _) in zip(LINES, plan):
        voice.append((f"{WORK}/{k}.mp3", t + (0.1 if k == "h" else 0.25))); t += secs
    dst = "/home/user/roamgem-social/roamgem_reel22_neuschwanstein_hidden.mp4"
    encode_narrated(frames, total, voice, dst)
    # videoCheck wants true peak <= -1 dBTP: the AAC encode overshot to -0.4, so limit the sound again (video copied).
    tmp = dst[:-4] + "_tp.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", dst, "-c:v", "copy", "-af", "alimiter=limit=0.72:level=false:attack=2:release=50",
                    "-c:a", "aac", "-b:a", "192k", "-aac_pns", "0", "-aac_tns", "0", tmp], check=True)
    os.replace(tmp, dst)
    print(f"{total:.1f} s -> {dst}")
