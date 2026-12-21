"""RoamGem PILOT 2 (21 Dec 2026): "How to skip the tolls" -- a real question with a real, step-by-step answer.
Jarne on the v3 pilot (Croatia tolls): the voice never explained HOW you avoid the tolls, and it was not about the page.
This pilot answers HOW, turn by turn, on a real map with RoamGem's own two roads for one real trip, and then shows the
real trip page where RoamGem gives the same answer by itself.

Hook first: 5 candidates (CLAUDE.md "Hook first"):
 1. "How to drive Zagreb to Split without paying a single toll."  (clear promise, but generic; no number)
 2. "Zagreb to Split: the toll-free road is 35 km shorter."  <- PICKED: a surprising, concrete number that raises
    the question "then why does everyone pay?"; the answer (time) comes only at the end.
 3. "One turn after Udbina saves you €19." (strong, but €19 is our per-day split of the app's €27, not shown in the app)
 4. "Everyone takes the A1 to Split. You don't have to." (stakes, no number)
 5. "€27 back on Zagreb to Split: here's the exact route." (number, but the saving alone is what Jarne found flat)

Facts, only from RoamGem (read 21 Dec 2026):
- Trip cmxxgbyzl0004jjh8e0vmgscx (GET https://roamgem.com/api/trips/<id>; planned with POST /api/trips/generate on
  21 Dec for reel40: Zagreb -> Split, 3 days 8-10 Jun 2027, car, hotels, 2 travellers). Stops Zagreb, Plitvice Lakes,
  Split. planner.legs (fastest): 132 km 2.0 h, 262 km 2.8 h = 394 km. planner.alt (tollFree true): 135 km 2.4 h,
  224 km 3.3 h = 359 km. costs.cheaper: saves 27, extraHours 0.9, extraKm -35. The trip page (free visitor) shows the
  gold chip "Skip the toll roads and save about €27 / About 50 min longer. / Plus finds the cheapest route and switches
  your trip to it in one tap." (CheaperRoute.tsx rounds 0.9 h to whole ten minutes -> 50 min). Toll estimate: Croatia
  €0.06 per km on the fastest road (backend/src/costs/tables.ts), all of it an estimate.
- The HOW is read from the two encoded polylines RoamGem stored (planner.route, planner.alt.route) against OpenStreetMap
  road numbers and places (OpenFreeMap vector tiles, 14 Dec 2026 planet): fastest = D1 out of Zagreb, A1 motorway from
  Lučko to Karlovac, D1 to Plitvice; day 2 D1 to just past Udbina, D522 to the A1, A1 to Dugopolje, into Split.
  Toll-free = from Zagreb south on the county roads 1037/3106/D36 through Pisarovina, back on the D1 at Cerovac
  Vukmanićki (south of Karlovac), the same D1 to Plitvice; day 2 the D1 on through Gračac and Knin, then D33/local
  roads and the D56 through Muć, past Klis into Split. The two roads part 10 km out of Zagreb and just south of
  Udbina (44.507 N, 15.751 E).
Not said: per-day savings (not shown by the app), road quality beyond "slower roads".
"""
import json, os, re, shutil, subprocess, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))


def arg(name, default=None):
    a = sys.argv
    return a[a.index(name) + 1] if name in a and a.index(name) + 1 < len(a) else default


# Daily use (mix v4, 21 Dec): every topic-specific value lives in a JSON spec (specs/pilot2_skip_tolls.json = this pilot).
SPEC_PATH = arg("--spec", os.path.join(HERE, "specs", "pilot2_skip_tolls.json"))
SPEC = json.load(open(SPEC_PATH))
WORK = SPEC["work"]
WEB, VOICE = f"{WORK}/web", f"{WORK}/voice"
OUT = arg("--out", "/home/user/roamgem-social")
NAME = f"{SPEC.get('out_prefix', 'pilot2')}_{{v}}_{SPEC['slug']}"
TRIP = SPEC["trip_id"]
FPS = 30
MUSIC = SPEC["music"] if os.path.isabs(SPEC["music"]) else os.path.join(WORK, SPEC["music"])
BEBAS = "/usr/share/fonts/opentype/bebas-neue/BebasNeue-Bold.otf"
INTER = "/usr/share/fonts/opentype/inter/Inter-{}.otf"
NODE = {**os.environ, "NODE_PATH": "/opt/node-tools/node_modules"}

assert len(SPEC["hooks"]) == 5, "write 5 hook candidates and pick the strongest"
LINES = [tuple(x) for x in SPEC["lines"]]
assert {"r", "app", "e"} <= {k for k, _ in LINES}, "lines need r (the catch), app (the trip page) and e (the question)"
os.makedirs(WORK, exist_ok=True); json.dump(LINES, open(f"{WORK}/lines.json", "w"))  # read by pilot2_voice.py (TTS venv)
GAPS = SPEC["gaps"]
END = 1.6  # end card


def timeline():
    d = json.load(open(f"{VOICE}/durations.json"))
    st, t = {}, 0.05
    for k, _ in LINES:
        st[k] = t; t += d[k] + GAPS[k]
    return d, st


def point_at(line, km):
    for x, y, c, _ in line:
        if c >= km: return [x, y]
    return line[-1][:2]


def resolver(d, st):
    """Times in the spec: a number, or an expression over the lines (<key>, <key>.dur, <key>.end) and the spec's vars."""
    env = {}
    for k in st: env[k], env[f"{k}.dur"], env[f"{k}.end"] = st[k], d[k], st[k] + d[k]
    def ev(x):
        if isinstance(x, (int, float)): return float(x)
        expr = re.sub(r"[A-Za-z_][A-Za-z0-9_]*(?:\.(?:dur|end))?", lambda m: repr(env[m.group(0)]), x)
        if not re.fullmatch(r"[0-9.+\-*/() e]+", expr): raise ValueError(f"bad time expression: {x}")
        return float(eval(expr, {"__builtins__": {}}))
    for k, v in SPEC.get("vars", {}).items(): env[k] = ev(v)
    return ev


def stage_timeline(d, st):
    R = json.load(open(f"{WEB}/routes.json"))
    ev = resolver(d, st)
    S = SPEC["stage"]
    at = lambda a: point_at(R[a["route"]], a["km"]) if isinstance(a, dict) else a
    tl = {
        "drift": S.get("drift", True),
        "draw": [ev(x) for x in S["draw"]],
        "panel": ev(S["panel"]),
        "extra": ev(S["extra"]),
        "views": S["views"],
        "cams": [{**c, "t": ev(c["t"]), **({"move": ev(c["move"])} if "move" in c else {})} for c in S["cams"]],
        "caps": [{**c, "t": ev(c["t"]), **({"subs": [[ev(a), b] for a, b in c["subs"]]} if "subs" in c else {})} for c in S["caps"]],
        "marks": [{**m, "t": ev(m["t"]), **({"until": ev(m["until"])} if "until" in m else {}), "at": at(m["at"])} for m in S["marks"]],
        "panel_text": SPEC["panel"],
    }
    json.dump(tl, open(f"{WEB}/timeline.json", "w"), indent=1)
    return tl


def prep():
    """A new topic: the trip from roamgem.com, RoamGem's two roads, the voice, and the real trip page (chip + still)."""
    import urllib.request
    os.makedirs(WEB, exist_ok=True)
    trip = f"{WORK}/trip.json"
    if not os.path.exists(trip):
        with urllib.request.urlopen(f"https://roamgem.com/api/trips/{TRIP}", timeout=60) as r: open(trip, "wb").write(r.read())
    subprocess.run([sys.executable, f"{HERE}/pilot2_routes.py", trip, f"{WEB}/routes.json"], check=True)
    for f in ("maplibre-gl.js", "maplibre-gl.css"):
        if not os.path.exists(f"{WEB}/{f}"):
            urllib.request.urlretrieve(f"https://unpkg.com/maplibre-gl@4.7.1/dist/{f}", f"{WEB}/{f}")
    json.dump(SPEC.get("phonemes", {}), open(f"{WORK}/phonemes.json", "w"), ensure_ascii=False)
    subprocess.run(["/tmp/claude-0/tts/bin/python", f"{HERE}/pilot2_voice.py", f"{WORK}/lines.json", VOICE, f"{WORK}/phonemes.json"], check=True)
    subprocess.run(["node", f"{HERE}/pilot2_app.cjs", TRIP, f"{WORK}/app"], check=True, env=NODE)


def serve():
    for f in ("pilot2_stage.html",):
        shutil.copy(f"{HERE}/{f}", f"{WEB}/index.html")
    return subprocess.Popen([sys.executable, "-m", "http.server", "8765", "-d", WEB], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def capture_map(t0, t1, out):
    srv = serve()
    try:
        subprocess.run(["node", f"{HERE}/pilot2_capture.cjs", "http://localhost:8765/index.html", out, str(t0), str(t1)], check=True, env=NODE)
    finally:
        srv.terminate()


W, H = 1080, 1920
YELLOW, DARK = (255, 210, 63), (12, 12, 16)


def ease(x): x = max(0.0, min(1.0, x)); return x * x * (3 - 2 * x)
def F(path, size): return ImageFont.truetype(path, size)


def caption(im, kicker, head, y=14):  # over the site's header bar, so the page's map and chip stay clear
    """The same caption look as the map stage: yellow kicker, big white Bebas line, on a dark rounded box."""
    d = ImageDraw.Draw(im, "RGBA")
    fk, fh = F(INTER.format("Bold"), 30), F(BEBAS, 104)
    words, lines = head.split(" "), [""]  # split on plain spaces only: "35\u00a0KM" stays together
    for w in words:
        if fh.getlength((lines[-1] + " " + w).strip()) > W - 160: lines.append(w)
        else: lines[-1] = (lines[-1] + " " + w).strip()
    kh = 56 if kicker else 0
    box_h = 40 + kh + 98 * len(lines) + 24
    d.rounded_rectangle((20, y, W - 20, y + box_h), 32, fill=(12, 12, 16, 255))
    yy = y + 30
    if kicker:
        kw = fk.getlength(kicker) + 36
        d.rounded_rectangle(((W - kw) / 2, yy, (W + kw) / 2, yy + 46), 12, fill=YELLOW)
        d.text((W / 2, yy + 23), kicker, font=fk, fill=DARK, anchor="mm"); yy += kh
    for ln in lines:
        d.text((W / 2, yy + 52), ln, font=fh, fill="white", anchor="mm"); yy += 98


def app_frame(hi, chip, u, last_map, cap):
    """The real trip page (hi = dsf-5 screenshot, 1800x3200), a slow push to the toll chip, the rest dimmed, a tap."""
    s = hi.width / 360  # px per CSS px in the still
    cx_c, cy_c = (chip["x"] + chip["w"] / 2) * s, (chip["y"] + chip["h"] / 2) * s
    k = ease((u - 0.6) / 1.2)
    z = 1 + 0.03 * k  # the chip is nearly page-wide: no more zoom than this or its edge leaves the frame
    cw, ch = hi.width / z, hi.height / z
    cx = min(max(hi.width / 2 + (cx_c - hi.width / 2) * k, cw / 2), hi.width - cw / 2)
    cy = min(max(hi.height / 2 + (cy_c - hi.height / 2) * k, ch / 2), hi.height - ch / 2)
    box = (cx - cw / 2, cy - ch / 2, cx + cw / 2, cy + ch / 2)
    im = hi.crop(tuple(int(v) for v in box)).resize((W, H), Image.LANCZOS).convert("RGB")
    sc = W / cw
    rx0, ry0 = (chip["x"] * s - box[0]) * sc, (chip["y"] * s - box[1]) * sc
    rx1, ry1 = rx0 + chip["w"] * s * sc, ry0 + chip["h"] * s * sc
    dim = ease((u - 0.5) / 0.4)
    if dim > 0:
        mask = Image.new("L", (W, H), int(115 * dim))
        ImageDraw.Draw(mask).rounded_rectangle((rx0, ry0, rx1, ry1), 40, fill=0)
        im = Image.composite(Image.new("RGB", (W, H), DARK), im, mask)
        ImageDraw.Draw(im).rounded_rectangle((rx0 - 6, ry0 - 6, rx1 + 6, ry1 + 6), 46, outline=(255, 255, 255), width=int(6 * dim) or 1)
    tap = u - 1.0
    if 0 <= tap < 0.7:  # a finger tap on "save about €27"
        d = ImageDraw.Draw(im, "RGBA")
        px, py = rx0 + (rx1 - rx0) * 0.33, ry0 + (ry1 - ry0) * 0.24
        r, a = 34 + 80 * tap, 1 - tap / 0.7
        d.ellipse((px - r, py - r, px + r, py + r), outline=(12, 12, 16, int(230 * a)), width=9)
        d.ellipse((px - 30, py - 30, px + 30, py + 30), fill=(12, 12, 16, int(150 * a)), outline=(255, 255, 255, int(255 * a)), width=5)
    caption(im, *cap)
    if u < 0.3 and last_map is not None:  # cross-fade in from the map
        im = Image.blend(last_map, im, ease(u / 0.3))
    return im


def end_frame(u):
    im = Image.new("RGB", (W, H), DARK)
    d = ImageDraw.Draw(im)
    a = ease(u / 0.25)
    f1, f2, f3 = F(BEBAS, int(150 + 20 * a)), F(INTER.format("Black"), 54), F(INTER.format("Bold"), 30)
    d.text((W / 2, 820), "roamgem.com", font=f1, fill="white", anchor="mm")
    pw = f2.getlength("PLAN YOURS FREE") + 90
    d.rounded_rectangle(((W - pw) / 2, 940, (W + pw) / 2, 1050), 55, fill=YELLOW)
    d.text((W / 2, 995), "PLAN YOURS FREE", font=f2, fill=DARK, anchor="mm")
    d.text((W / 2, 1130), SPEC["end_note"], font=f3, fill=(170, 170, 176), anchor="mm")
    return im


def compose(d, st):
    """All frames into WORK/frames: the map stage frames, then the trip page, then the end card."""
    fr = f"{WORK}/frames"
    shutil.rmtree(fr, ignore_errors=True); os.makedirs(fr)
    n_map = round(st["app"] * FPS)
    for n in range(n_map):
        os.link(f"{WORK}/mapframes/{n:05d}.jpg", f"{fr}/{n:05d}.jpg")
    hi = Image.open(f"{WORK}/app/hi.png").convert("RGB")
    chip = json.load(open(f"{WORK}/app/chip.json"))
    last = Image.open(f"{WORK}/mapframes/{n_map - 1:05d}.jpg").convert("RGB")
    app_end = st["e"] + d["e"] + 0.35
    n = n_map
    while n / FPS < app_end:
        t = n / FPS
        cap = tuple(SPEC["app_caps"][0] if t < st["e"] else SPEC["app_caps"][1])
        app_frame(hi, chip, t - st["app"], last, cap).save(f"{fr}/{n:05d}.jpg", quality=93); n += 1
    e0 = n
    while (n - e0) / FPS < END:
        end_frame((n - e0) / FPS).save(f"{fr}/{n:05d}.jpg", quality=93); n += 1
    return n / FPS


def loudnorm(src, out, extra=None):
    """Two-pass EBU R128 to -14 LUFS, true peak -1.5 dBTP."""
    tgt = "I=-14:TP=-1.5:LRA=11"
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", src, "-af", f"loudnorm={tgt}:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
    m = json.loads(r[r.rindex("{"):r.rindex("}") + 1])
    af = f"loudnorm={tgt}:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true,aresample=48000"
    # then a true-peak safety limiter (loudnorm falls back to dynamic mode on peaky music and can overshoot)
    af += ",lowpass=f=16500,alimiter=limit=0.7:level=false:attack=1:release=50"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", src, "-af", af, "-c:a", "pcm_s16le", out], check=True)


def audio(d, st, total, voice):
    music = MUSIC
    mix = f"{WORK}/mix_{'a' if voice else 'b'}.wav"
    fade = f"afade=t=out:st={total - 1.2:.2f}:d=1.2"
    if voice:
        ins, parts = ["-i", music], []
        for i, (k, _) in enumerate(LINES):
            ins += ["-i", f"{VOICE}/{k}.mp3"]
            ms = int(st[k] * 1000)
            parts.append(f"[{i + 1}]adelay={ms}|{ms},volume=1.0[v{i}]")
        vs = "".join(f"[v{i}]" for i in range(len(LINES)))
        fc = (";".join(parts) + f";{vs}amix=inputs={len(LINES)}:normalize=0[vo];"
              f"[0]atrim=0:{total:.2f},volume=0.13,{fade}[m];[vo][m]amix=inputs=2:normalize=0,atrim=0:{total:.2f}[out]")
    else:
        ins, fc = ["-i", music], f"[0]atrim=0:{total:.2f},afade=t=in:d=0.05,{fade}[out]"
    subprocess.run(["ffmpeg", "-y", "-v", "error", *ins, "-filter_complex", fc, "-map", "[out]", "-ac", "2", "-ar", "48000", f"{mix}.raw.wav"], check=True)
    loudnorm(f"{mix}.raw.wav", mix)
    return mix


def encode(total, mix, out):
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-framerate", str(FPS), "-i", f"{WORK}/frames/%05d.jpg", "-i", mix,
                    "-c:v", "libx264", "-preset", "slow", "-crf", "19", "-pix_fmt", "yuv420p", "-profile:v", "high",
                    "-c:a", "aac", "-b:a", "256k", "-t", f"{total:.3f}", "-movflags", "+faststart", out], check=True)


def thumbnail(src_frame, out):
    """The overview with both roads, the saving and the time (a real frame), with the hook on top."""
    im = Image.open(src_frame).convert("RGB")
    d = ImageDraw.Draw(im)
    for y in range(0, 470):  # cover the frame's own caption, fading into the map
        d.line((0, y, W, y), fill=DARK) if y < 410 else None
    band = Image.new("RGB", (W, 60), DARK); m = Image.linear_gradient("L").resize((W, 60)).transpose(Image.FLIP_TOP_BOTTOM)
    im.paste(band, (0, 410), m)
    caption(im, SPEC["thumb"]["kicker"], SPEC["thumb"]["head"], y=60)
    im.save(out, quality=92)


if __name__ == "__main__":
    pos = [a for i, a in enumerate(sys.argv[1:], 1) if not a.startswith("--") and sys.argv[i - 1] not in ("--spec", "--out")]
    what = pos[0] if pos else "all"
    if what == "prep":
        prep()
    d, st = timeline()
    stage_timeline(d, st)
    if what == "test":
        capture_map(float(sys.argv[2]), float(sys.argv[3]), f"{WORK}/test")
    if what in ("all", "map"):
        capture_map(0, st["app"], f"{WORK}/mapframes")
    if what in ("all", "compose"):
        total = compose(d, st)
        os.makedirs(OUT, exist_ok=True)
        for v, slug in (("a", True), ("b", False)):
            out = f"{OUT}/{NAME.format(v=v)}.mp4"
            encode(total, audio(d, st, total, slug), out)
            thumbnail(f"{WORK}/frames/{round(resolver(d, st)(SPEC['thumb']['at']) * FPS):05d}.jpg", out[:-4] + ".jpg")
            print(out, round(total, 2))
    print(json.dumps({k: round(v, 2) for k, v in st.items()}))
