"""RoamGem reel 26 = "RoamGem 24" (15 Dec): famous or hidden? Pena Palace, Sintra (the format that leads the channel:
"Famous or hidden?" 280 views, see LEARNINGS.md). A new country for the series (Portugal). Opening test (15 Dec): this
reel opens on the red title card (PENA PALACE / OR HIDDEN?, with a still of Pena Palace from Pixabay 344373); the other
reel today opens on a moving shot. LEARNINGS 15 Dec: the Shorts feed brings ~95% of the views, so the first second is
the question itself: the card and the first spoken words are the famous name.

A real RoamGem trip planned on 15 Dec: Lisbon to Sintra by car in 3 days (15-17 Jun 2027, hotels, 2 travellers), trip
cmxo5zkt700p55aoc9mn26i43 (POST roamgem.com/api/trips/generate; GET /api/trips/<id> read 15 Dec). Stops Lisbon
(38.7169, -9.1399), Sintra (38.7978, -9.39); 30 km, Portugal only. Itinerary as the app wrote it: day 1 morning "Depart
Lisbon and drive scenic EN9 road through the Serra de Sintra foothills", evening "Check in and dinner in Sintra
village"; day 2 morning "Explore Pena Palace and its romantic hilltop gardens" (Palácio da Pena, Sintra). Highlight
"Pena Palace perched dramatically above Sintra's forests".
Costs from the trip (prices of 2026-11-22): fuel €3.41, Portuguese tolls €2.10 (day total €5.51); no vignettes, no
border crossed, no warnings; 2 hotel nights at the app's average €110 = €220; whole trip €225.51 (the trip's
totalCost 226; Jarne's rule: a trip price always includes the nights).
Gem as the app shows it: Azenhas do Mar Viewpoint (day 1, 4.8, 2,096 Google reviews, R. Dr. António Brandão de
Vasconcelos 40, Colares; photo from Google Maps), 7.8 km in a straight line from the trip's Sintra stop by the
coordinates RoamGem gives (38.8397, -9.4628). For scale, from the same trip: Cape Roca 4.8 / 72,089 reviews (day 2),
Initiation Well 4.7 / 20,595 (day 3).
Feature: rate a gem after the visit (en.json rating.beenThere "Been there? Rate it", rating.recommend "Recommend",
rating.notWorth "Not worth it", rating.noteLabel "A short note for other travellers (optional)", rating.notePlaceholder
"Parking, best time, anything that helps", rating.noNames "Others see the totals and checked notes, never your name.",
rating.summary "{count} travellers: {pct}% recommend"; backend community/ratings.ts: you can rate once the gem's day on
your trip has come or you checked in at it; totals from 3 ratings, MIN_RATINGS = 3). Not used in a reel before.
Footage: Pixabay (Pixabay Content License). Labelled only where the tags name the place: Lisbon 205184 (tags lisbon),
Sintra 344385 (tags Sintra), Pena Palace 175868 (tags Pena Palace, Sintra), red-card still 344373 (tags Pena Palace).
Unlabelled at the end: Pena Palace in the mist 344387, Portugal's Atlantic coast 174472."""
import os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image
from reelkit import VOICE, encode_narrated, narrate_lines, render_frames, still

C = "/tmp/claude-0/reel/clips"
G = "/tmp/claude-0/reel/gems26"
WORK = "/tmp/claude-0/reel/work_reel26"
STOPS = [("Lisbon", 38.7169, -9.1399, "down"), ("Sintra", 38.7978, -9.39, "up")]

LINES = [
    ("h", "Pena Palace. Or a cliff village eight kilometres away?"),
    ("m", "A real RoamGem trip: Lisbon to Sintra, three days."),
    ("s", "Day one starts in Lisbon."),
    ("k", "By evening, Sintra."),
    ("r", "Fuel, tolls and two hotel nights: the whole trip, about two hundred and twenty-six euros."),
    ("f", "Day two: Pena Palace. The palace everyone has seen."),
    ("g", "But on day one, RoamGem found Azenhas do Mar. Four point eight stars, about two thousand reviews. Nearby Cape Roca has seventy-two thousand."),
    ("p", "Been there? Rate it: recommend, or not worth it. Others see the totals, never your name."),
    ("x", "Famous or hidden? Which one would you pick?"),
    ("e", "RoamGem. Coming soon."),
]
# Kokoro reads "Azenhas" as "AY-zen-haz" and "Pena" as "PEE-na"; spoken from phonemes with the Portuguese sound.
PHONEME_FIX = {"ˈeɪzənhəz": "ɐzˈeɪnjəʃ", "pˈiːnə": "pˈeɪnə"}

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
        (d["h"] + pad + 0.6, "title", {"photo": still(f"{C}/344373.mp4", 2), "top": "PENA PALACE", "bottom": "OR HIDDEN?"}),
        (d["m"] + pad, "map", {"places": STOPS, "upto": 1, "title": "3 DAYS", "final": True, "by": "car"}),
        (d["s"] + pad + 0.3, "clip", {"src": f"{C}/205184.mp4", "start": 4, "x": 0.45, "label": "Day 1 | Lisbon"}),
        (d["k"] + pad + 0.4, "clip", {"src": f"{C}/344385.mp4", "start": 6, "x": 0.55, "label": "Day 1 | Sintra"}),
        (d["r"] + pad + 0.6, "receipt", {"title": "LISBON TO SINTRA", "rows": [("Fuel", "€3.41"), ("Tolls Portugal", "€2.10"), ("2 hotel nights", "€220")], "total": "€225.51", "note": "Estimates · hotel €110 a night, the app's average"}),
        (d["f"] + pad + 0.3, "clip", {"src": f"{C}/175868.mp4", "start": 3, "x": 0.5, "label": "Day 2 | Pena Palace"}),
        (d["g"] + pad + 0.6, "gem", {"photo": Image.open(f"{G}/g1.jpg").convert("RGB"), "name": "Azenhas do Mar Viewpoint", "rating": "★ 4.8 · 2,096 Google reviews", "credit": "Photo: Google Maps", "n": 1, "heading": "HIDDEN · 8 KM FROM SINTRA"}),
        (d["p"] + pad + 0.8, "list", {"title": "BEEN THERE? RATE IT", "rows": [("Recommend", "or Not worth it"), ("A short note", "Parking, best time, anything that helps"), ("Others see the totals", "never your name")], "note": "Once the gem's day on your trip\nhas come, rate it"}),
        (d["x"] + pad, "clips", {"list": [(f"{C}/344387.mp4", 3), (f"{C}/174472.mp4", 4)]}),
        (d["e"] + pad + 1.2, "end", {}),
    ]

def srt(plan, starts, dur, path):
    """Captions: each spoken line from its start to its end."""
    def ts(s):
        ms = int(round(s * 1000)); return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"
    out = []
    for i, ((k, text), at) in enumerate(zip(LINES, starts), 1):
        out.append(f"{i}\n{ts(at)} --> {ts(at + dur[k])}\n{text}\n")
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
    dst = "/home/user/roamgem-social/roamgem_reel26_pena_hidden.mp4"
    encode_narrated(frames, total, voice, dst)
    srt(plan, starts, dur, dst[:-4] + ".srt")
    print(f"{total:.1f} s -> {dst}")
