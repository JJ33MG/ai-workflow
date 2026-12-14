"""RoamGem reel 24 = "RoamGem 22" (14 Dec): famous or hidden? Manarola, in the Cinque Terre (the format that leads the
channel: "Famous or hidden?" 280 views, see LEARNINGS.md). Opening test day 5: this reel opens on its most striking
moving shot (Manarola on its cliff, Pixabay 225415) with the question big over it; the other reel today opens on the red
title card.

A real RoamGem trip planned on 14 Dec: Milan to the Cinque Terre by car in 3 days (15-17 Jun 2027, hotels), trip
cmxmql7hu00dp5aocbjs1cf5n. Stops Milan, Cinque Terre; 227 km, 3.1 h, Italy only. Itinerary as the app wrote it: day 1
"Depart Milan and drive towards the Ligurian coast via A7 motorway" ... "Arrive in Cinque Terre and check into hotel
in Monterosso al Mare"; day 2 afternoon "Explore Manarola and swim at the rocky cove".
Costs from the trip (prices of 2026-11-22): fuel €26.56, Italian tolls €13.62 (day total €40.18); no vignettes; warning
"Italy: old town centres are ZTL zones; driving in brings a fine."; 2 hotel nights at the app's average €110 = €220;
whole trip €260.18 (the trip's totalCost 260; Jarne's rule: a trip price always includes the nights).
Gem as the app shows it: Monesteroli (day 3, hike, 4.8, 331 Google reviews, Parco Nazionale delle Cinque Terre,
Sentiero 4d, La Spezia; photo from Google Maps), 5.3 km in a straight line from the trip's Manarola viewpoint gem
(44.1075, 9.7254) by the coordinates RoamGem gives. (The trip's other gems: Manarola viewpoint 4.9 / 1,747 reviews,
Grotta di Lord Byron 4.8 / 1,565.)
Feature: Copy this trip (en.json trip.copyTrip "Copy this trip"; TripResultsPage: shown to someone who opened a trip
that is not theirs, "someone who opened a shared trip makes it their own to change it"; backend routes/tripCopy.ts
copies the days, stops and gems into a new trip with its own edit key, the original is not changed; pricing.free4
"Change the plan: move a night, add a rest day").
Footage: Pixabay (Pixabay Content License). Labelled only where the tags name the place: Manarola 225415, 116089
(tags manarola), Milan 41342 (tags Milan, Duomo), Cinque Terre 114900 (tags Cinque Terre). Unlabelled at the end:
Vernazza 346327, Cinque Terre coast 248434."""
import os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
from reelkit import VOICE, encode_narrated, narrate_lines, render_frames

C = "/tmp/claude-0/reel/clips"
G = "/tmp/claude-0/reel/gems24"
WORK = "/tmp/claude-0/reel/work_reel24"
STOPS = [("Milan", 45.4654, 9.1859, "up"), ("Cinque Terre", 44.1461, 9.6439, "down")]

LINES = [
    ("h", "Manarola. Or a hike five kilometres away, with only three hundred and thirty-one reviews?"),
    # Kokoro reads "Cinque Terre" as "sink tear"; this spelling gives "chink-weh terr-eh".
    ("m", "A real RoamGem trip: Milan to the Chinkweh Terreh, three days."),
    ("s", "Day one starts in Milan."),
    ("k", "By evening, the coast."),
    ("r", "Fuel, tolls and two hotel nights: the whole trip, about two hundred and sixty euros."),
    ("f", "Day two: Manarola, the village everyone has seen."),
    ("g", "But on day three, RoamGem found Monesteroli. Four point eight stars, from only three hundred and thirty-one reviews."),
    ("p", "Got a friend's trip? Tap Copy this trip, and it's yours to change."),
    ("x", "Famous or hidden? Which one would you pick?"),
    ("e", "RoamGem. Coming soon."),
]
# What the captions show (the real spelling of what is said).
CAPTIONS = {"m": "A real RoamGem trip: Milan to the Cinque Terre, three days."}
# Kokoro reads "Monesteroli" as "MOHN-ster-ah-lee"; these lines are spoken from phonemes with the Italian stress.
PHONEME_FIX = {"mˈoʊnstɚɹˌɑːli": "mˌoʊnɛstɛɹˈoʊli"}

def speak_fixed(work):
    """Lines with a name Kokoro gets wrong: phonemize, fix the name, speak the phonemes (same voice and speed)."""
    sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "tts"))
    import soundfile as sf
    from kokoro_onnx.tokenizer import Tokenizer
    from say import kokoro
    os.makedirs(work, exist_ok=True)
    tok = Tokenizer()
    for k, text in LINES:
        ph = tok.phonemize(text, "en-us")
        if not any(a in ph for a in PHONEME_FIX): continue
        mp3 = f"{work}/{k}.mp3"
        if os.path.exists(mp3): continue
        for a, b in PHONEME_FIX.items(): ph = ph.replace(a, b)
        samples, sr = kokoro().create(ph, voice=VOICE[0], speed=VOICE[1], is_phonemes=True)
        sf.write(mp3[:-4] + ".wav", samples, sr)
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", mp3[:-4] + ".wav", "-b:a", "160k", mp3], check=True)

def shots(d):
    pad = 0.45
    return [
        (d["h"] + pad + 0.9, "clip", {"src": f"{C}/225415.mp4", "start": 0.3, "x": 0.5, "hook": ["MANAROLA", "OR HIDDEN?"]}),
        (d["m"] + pad, "map", {"places": STOPS, "upto": 1, "title": "3 DAYS", "final": True, "by": "car"}),
        (d["s"] + pad + 0.3, "clip", {"src": f"{C}/41342.mp4", "start": 0.5, "x": 0.5, "label": "Day 1 | Milan"}),
        (d["k"] + pad + 0.4, "clip", {"src": f"{C}/114900.mp4", "start": 2, "x": 0.4, "label": "Day 1 | Cinque Terre"}),
        (d["r"] + pad + 0.6, "receipt", {"title": "MILAN TO CINQUE TERRE", "rows": [("Fuel", "€26.56"), ("Tolls Italy", "€13.62"), ("2 hotel nights", "€220")], "total": "€260.18", "note": "Estimates · hotel €110 a night, the app's average"}),
        (d["f"] + pad + 0.3, "clip", {"src": f"{C}/116089.mp4", "start": 1, "x": 0.45, "label": "Day 2 | Manarola"}),
        (d["g"] + pad + 0.6, "gem", {"photo": Image.open(f"{G}/g3.jpg").convert("RGB"), "name": "Monesteroli", "rating": "★ 4.8 · 331 Google reviews", "credit": "Photo: Google Maps", "n": 1, "heading": "HIDDEN · 5 KM AWAY"}),
        (d["p"] + pad + 1.0, "list", {"title": "COPY THIS TRIP", "rows": [("A friend's trip link", "Open the trip they planned"), ("Copy this trip", "Now it is yours to change"), ("Move a night, add a rest day", "Their trip stays as it was")], "note": "The same days, stops and gems,\nin a trip of your own"}),
        (d["x"] + pad, "clips", {"list": [(f"{C}/346327.mp4", 1), (f"{C}/248434.mp4", 1)]}),
        (d["e"] + pad + 1.2, "end", {}),
    ]

def srt(plan, starts, dur, path):
    """Captions: each spoken line from its start to its end, with the real spelling."""
    def ts(s):
        ms = int(round(s * 1000)); return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"
    out = []
    for i, ((k, text), at) in enumerate(zip(LINES, starts), 1):
        out.append(f"{i}\n{ts(at)} --> {ts(at + dur[k])}\n{CAPTIONS.get(k, text)}\n")
    open(path, "w").write("\n".join(out))

if __name__ == "__main__":
    speak_fixed(WORK)
    dur = narrate_lines(LINES, WORK)
    plan = shots(dur)
    frames, total = render_frames(plan, WORK)
    t, voice, starts = 0.0, [], []
    for (k, _), (secs, _, _) in zip(LINES, plan):
        at = t + (0.1 if k == "h" else 0.25)
        voice.append((f"{WORK}/{k}.mp3", at)); starts.append(at); t += secs
    dst = "/home/user/roamgem-social/roamgem_reel24_manarola_hidden.mp4"
    encode_narrated(frames, total, voice, dst)
    srt(plan, starts, dur, dst[:-4] + ".srt")
    print(f"{total:.1f} s -> {dst}")
