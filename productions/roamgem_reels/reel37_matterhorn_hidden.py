"""RoamGem reel 37 = "RoamGem 35" (20 Dec): famous or hidden? The Matterhorn (Switzerland), the format that leads the
channel ("Famous or hidden?" 280 views). Short on purpose (20 Dec numbers: the 59-61 s reels since 17 Dec collapsed to
2-27 views; the best are 25-34 s), so 30-38 s, one gem, one short feature line. Opening: the red title card (the
default from 17 Dec, SERIES.md): MATTERHORN / OR HIDDEN? over a still of Pixabay 270940 (tagged matterhorn, zermatt),
and the first spoken words are the same question. End card "PLAN YOURS FREE · roamgem.com" (reelkit END_LIVE).

A real RoamGem trip planned on 20 Dec: "Geneva, Switzerland" to "Zermatt, Switzerland" by car in 3 days (14-16 June
2027, hotels, 2 travellers), trip cmxvb4lit007euiz2sl7367qk (POST roamgem.com/api/trips/generate; GET /api/trips/<id>
read 20 Dec). Stops Geneva (46.2044, 6.1432), Sion (46.2318, 7.3601), Zermatt (46.0207, 7.7491); 236 km, Switzerland
only. Itinerary as the app wrote it: day 1 Geneva along Lake Geneva, Chillon Castle and Montreux, evening Sion; day 2
Leuk, the Mattertal, "park at the Matterhorn Terminal in Täsch and take the shuttle train into the car-free village"
of Zermatt; day 3 Gornergrat and Zermatt.
Costs from the trip (prices of 2026-11-22): leg 1 Geneva-Sion fuel €19.24 + Swiss yearly vignette €43 = €62.24 with the
warning "Switzerland: vehicles over 3.5 t pay a heavy-vehicle charge instead of the vignette."; leg 2 Sion-Zermatt fuel
€9.14; tolls €0. Fuel €28.38, vignette €43, 2 hotel nights at the app's average €110 = €220; whole trip €291.38 (the
trip's totalCost 291; Jarne's rule: the price includes the nights). Same vignette in tables.ts (vignettes.CH = { label:
'Swiss yearly vignette', price: 43 }) and https://roamgem.com/api/road-costs/country/switzerland (read 20 Dec:
vignette 43, tollPerKm 0).
Gem as the app shows it (day 2): Matterhorn Glacier Trail, Zermatt, hike, ★ 4.9, 107 Google reviews ("Rated 4.9 by 107
Google reviewers."), 45.9733, 7.7043 (6.3 km in a straight line from the Zermatt stop; not said in the reel). Photo:
Google Maps via RoamGem's /api/photos (the Matterhorn above the trail), no credit name known (/api/photos/credit: "No
credit known"), so "Photo: Google Maps". Other gems on the trip: Bisse du Torrent Neuf (day 1, 4.8 / 1,192), Charles
Kuonen Suspension Bridge (day 3, 4.8 / 1,170); more locked for the free plan.
Feature (not in a reel before): Keep this trip (en.json keep.*: "Email me this trip"; "We only use your address to send
this link, and we do not keep it."; "Save it in a free account to find it again on any device."; KeepTrip.tsx on the
trip page).
Footage (Pixabay Content License): 270940 (tags matterhorn, zermatt: the peak in cloud; title still and "Day 2 |
Matterhorn"), 25213 (tags Matterhorn: the peak over pines, blue sky; closing shot and the thumbnail,
roamgem_reel37_matterhorn_hidden_thumb.jpg)."""
import os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
from reelkit import BED_TRACK, END_LIVE, FPS, master, narrate_lines, render_frames, speak_fixed, still, write_srt

C = "/tmp/claude-0/reel/clips"
G = "/tmp/claude-0/reel/gems37"
WORK = "/tmp/claude-0/reel/work_reel37"
STOPS = [("Geneva", 46.2044, 6.1432, "down"), ("Sion", 46.2318, 7.3601, "up"), ("Zermatt", 46.0207, 7.7491, "down")]

LINES = [
    ("h", "The Matterhorn. Or a trail with a hundred and seven reviews?"),
    ("m", "A real RoamGem trip: Geneva to Zermatt."),
    ("f", "The peak everyone has seen."),
    ("g", "But RoamGem found the Matterhorn Glacier Trail. Four point nine stars."),
    ("v", "Like the plan? RoamGem emails you the trip."),
    ("r", "Fuel, the vignette and two hotel nights: about two hundred and ninety-one euros."),
    ("x", "Famous or hidden?"),
    ("e", "RoamGem. Plan yours free."),
]
FIXES = {}  # Kokoro says Matterhorn, Zermatt (ZUR-mat, the English way) and Geneva well


def encode_narrated(frames, total, voice, out_mp4, bed=BED_TRACK, bed_start=20.0):
    """reelkit.encode_narrated with one change (20 Dec): the voice and the bed are mixed with duration=longest.
    With ffmpeg 6.1, reelkit's duration=first (voice first, after loudnorm) ended the mix at 32.7 s, before the last
    line: "RoamGem. Plan yours free." and the bed were gone and the last 4 s were silent (silencedetect)."""
    inputs = ["-framerate", str(FPS), "-i", f"{frames}/%05d.jpg", "-ss", str(bed_start), "-t", f"{total:.2f}", "-i", bed]
    filt = [f"[1:a]loudnorm=I=-30:TP=-6,afade=t=in:d=0.6,afade=t=out:st={total - 1.5:.2f}:d=1.5[bed]"]
    for j, (src, at) in enumerate(voice):
        inputs += ["-i", src]; ms = int(at * 1000)
        filt.append(f"[{j + 2}:a]adelay={ms}|{ms},volume=1.0[v{j}]")
    filt.append("".join(f"[v{j}]" for j in range(len(voice))) + f"amix=inputs={len(voice)}:normalize=0,loudnorm=I=-15:TP=-1.5[vo]")
    filt.append("[vo][bed]amix=inputs=2:normalize=0:duration=longest,apad,atrim=0:" + f"{total:.2f}" + "[a]")
    subprocess.run(["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", ";".join(filt), "-map", "0:v", "-map", "[a]",
                    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "23", "-maxrate", "9M", "-bufsize", "18M", "-preset", "medium",
                    "-c:a", "aac", "-b:a", "192k", out_mp4], check=True)
    return master(out_mp4)


def shots(d):
    pad = 0.25
    return [
        (d["h"] + pad + 0.4, "title", {"photo": still(f"{C}/270940.mp4", 4.0), "top": "MATTERHORN", "bottom": "OR HIDDEN?"}),
        (d["m"] + pad, "map", {"places": STOPS, "upto": 2, "title": "3 DAYS", "final": True, "by": "car"}),
        (d["f"] + pad + 0.4, "clip", {"src": f"{C}/270940.mp4", "start": 1.0, "x": 0.45, "label": "Day 2 | Matterhorn"}),
        (d["g"] + pad + 0.6, "gem", {"photo": Image.open(f"{G}/g1.jpg").convert("RGB"), "name": "Matterhorn Glacier Trail", "rating": "★ 4.9 · 107 Google reviews", "credit": "Photo: Google Maps", "n": 1, "heading": "HIDDEN · ONLY 107 REVIEWS"}),
        (d["v"] + pad + 0.9, "list", {"title": "KEEP THIS TRIP", "rows": [("Email me this trip", "the link in your inbox"), ("Save it free", "find it again on any device")], "note": "We only use your address to send this link,\nand we do not keep it."}),
        (d["r"] + pad + 0.7, "receipt", {"title": "GENEVA TO ZERMATT", "rows": [("Fuel", "€28.38"), ("Swiss vignette", "€43"), ("2 hotel nights", "€220")], "total": "€291.38", "note": "Estimates · hotel €110 a night, the app's average"}),
        (d["x"] + pad + 0.4, "clips", {"list": [(f"{C}/25213.mp4", 6.0)]}),
        (d["e"] + pad + 1.1, "end", {"tagline": END_LIVE}),
    ]


if __name__ == "__main__":
    speak_fixed(LINES, FIXES, WORK)
    dur = narrate_lines(LINES, WORK)
    plan = shots(dur)
    frames, total = render_frames(plan, WORK)
    t, voice, starts = 0.0, [], []
    for (k, _), (secs, _, _) in zip(LINES, plan):
        at = t + (0.1 if k == "h" else 0.25)
        voice.append((f"{WORK}/{k}.mp3", at)); starts.append(at); t += secs
    dst = "/home/user/roamgem-social/roamgem_reel37_matterhorn_hidden.mp4"
    encode_narrated(frames, total, voice, dst)  # runs productions/master.py: -14 LUFS, <= -1.5 dBTP
    write_srt(LINES, starts, dur, dst[:-4] + ".srt")
    print(f"{total:.1f} s -> {dst}")
