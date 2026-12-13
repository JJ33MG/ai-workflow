#!/usr/bin/env python3
"""Rebuilds the video library notes of What If and RoamGem videos from their real source material (13 Dec).

The note is the video check's source of facts (src/lib/videoCheck.ts compares the YouTube title, description and
tags to the note + the spoken captions). Until 13 Dec the library cut every note at 500 characters, so the check
rejected numbers that were in the calculations but not in the cut note. This puts the full material back, up to
NOTE_MAX (8000) characters, and says where every part comes from. Nothing is written by hand here: every line is
copied from files in the repo (or the episode's own full library note kept in its work folder), so no fact is added.

What If n: the episode script productions/whatif/epNN_*.py (its docstring, the hook, outro and assumptions line, and
  the on-screen labels of its STAGES), the physics_*.py it imports (docstring with the sources, the two methods from
  the comments of its __main__, and the output of running it), and, when present, the full library note written with
  the video (/tmp/claude-0/whatifNN/lib.json; only used when the library's cut note is the start of it).
RoamGem n: the row of productions/roamgem_reels/SERIES.md, the reel script's docstring (trip id, route, costs, gems),
  its spoken lines and the on-screen texts of its shots, and the app texts it explains from roadgem's en.json.

Usage (from the repo root):
  python3 productions/library_notes.py                 # dry run: lengths and a preview of each note
  python3 productions/library_notes.py --show "What If 19"
  ADMIN_TOKEN=... python3 productions/library_notes.py --apply [--only "RoamGem 21"]
Only unposted library entries (postedUrl empty) of whatif and routify are touched, and only their note.
"""
import argparse, ast, glob, json, os, re, subprocess, sys, types, importlib, urllib.request

BASE = os.environ.get("BRAIN_URL", "https://ai-workflow-production-4c95.up.railway.app")
HERE = os.path.dirname(os.path.abspath(__file__))
WHATIF = os.path.join(HERE, "whatif")
REELS = os.path.join(HERE, "roamgem_reels")
EN_JSON = os.environ.get("ROAMGEM_EN_JSON", "/home/user/roadgem/frontend/src/i18n/en.json")
SCRATCH = "/tmp/claude-0"
NOTE_MAX = 8000

# The app texts each RoamGem reel explains (keys in roadgem frontend/src/i18n/en.json; a trailing * takes the group).
REEL_KEYS = {
    "reel10": ["vehicle.car", "vehicle.ev", "vehicle.campervan", "vehicle.caravan", "costs.fuel.ev", "home2.vehicle_ev",
               "home2.vehicle_caravan", "filter.ev_charging", "home2.costsLead"],
    "reel11": ["costWarning.FR", "costWarning.DE", "home2.costsLead"],
    "reel14": ["home2.checksTitle", "home2.checksTitleAccent", "home2.check1Title", "home2.check1Body", "home2.check2Title",
               "home2.check2Body", "home2.check3Title", "home2.check3Body"],
    "reel15": ["stayCard.choose", "trip.moveStop", "trip.pricesNote"],
    "reel16": ["road.howTo", "road.imHere", "road.collected"],
    "reel17": ["cheaper.skip", "cheaper.longer", "cheaper.plusNote", "home2.tollChip", "costWarning.IT"],
    "reel18": ["trip.walks"],
    "reel19": ["vehicle.campervan", "vehicle.rental_campervan", "rental.needCamper", "rental.titleCamper", "rental.sizes",
               "rental.option.van", "rental.option.vanBody", "rental.option.camper", "rental.option.camperBody",
               "rental.option.motorhome", "rental.option.motorhomeBody", "rental.priceOnSite", "costWarning.DE", "costWarning.FR"],
    "reel20": ["trip.startDay", "trip.openInMaps", "pricing.free5"],
    "reel21": ["vehicle.ev", "filter.ev_charging", "costs.fuel.ev", "home2.vehicle_ev", "costWarning.DE"],
    "reel22": ["pm.challengeTitle", "pm.challengeNote", "ex.prize"],
    "reel23": ["trip.postPhoto", "pm.challengeTitle", "pm.challengeNote", "pm.take", "pm.didChallenge", "ex.prize", "ex.points"],
}


def clean(s):
    return re.sub(r"[ \t]*\n[ \t]*", " ", s or "").strip()


def docstring(path):
    return ast.get_docstring(ast.parse(open(path, encoding="utf8").read())) or ""


# ---------- What If ----------

def episode_constants(ep_path):
    """Imports the episode script with its sound modules stubbed (nothing renders) and returns its text constants."""
    class Stub(types.ModuleType):
        def __getattr__(self, k):
            return lambda *a, **kw: None
    saved = {n: sys.modules.get(n) for n in ("say", "mix", "kokoro_onnx")}
    for n in saved:
        sys.modules[n] = Stub(n)
    sys.path.insert(0, WHATIF)
    try:
        m = importlib.import_module(os.path.basename(ep_path)[:-3])
    finally:
        sys.path.remove(WHATIF)
        for n, v in saved.items():
            if v is None:
                sys.modules.pop(n, None)
            else:
                sys.modules[n] = v
    out = {}
    for k in ("HOOK", "OUTRO", "ASSUME"):
        if isinstance(getattr(m, k, None), str):
            out[k] = getattr(m, k)
    labels = []

    def walk(o):
        if isinstance(o, str):
            s = o.strip()
            if 1 < len(s) <= 90 and not s.startswith("/") and re.search(r"[\w]", s) and s not in labels:
                labels.append(s)
        elif isinstance(o, (list, tuple)):
            for x in o:
                walk(x)
    for k, v in vars(m).items():
        if k.isupper() and k not in ("D", "F", "C", "G", "WORK", "VOICE") and isinstance(v, (list, tuple)) and len(v) < 200:
            walk(v)
    out["labels"] = labels
    return out


def physics_part(name):
    path = os.path.join(WHATIF, f"{name}.py")
    src = open(path, encoding="utf8").read()
    main = src.split('if __name__ == "__main__":', 1)[1] if '__name__ == "__main__"' in src else ""
    methods = [clean(l.strip()[1:]) for l in main.splitlines() if l.strip().startswith("#")]
    # the input values as the code holds them (e.g. a salinity of 34.65), with their comments
    consts = [re.sub(r"\s+", " ", l.strip())[:170] for l in src.split('if __name__ == "__main__":', 1)[0].splitlines()
              if re.match(r"^[A-Z][A-Z0-9_]*(\s*,\s*[A-Z][A-Z0-9_]*)*\s*=\s*[-+(\d.]", l)]
    run = subprocess.run([sys.executable, path], cwd=WHATIF, capture_output=True, text=True, timeout=300)
    return {"doc": docstring(path), "methods": methods, "consts": consts, "output": run.stdout.strip()}


def whatif_note(n, current_note):
    ep = glob.glob(os.path.join(WHATIF, f"ep{n:02d}_*.py"))[0]
    src = open(ep, encoding="utf8").read()
    physics = sorted(set(re.findall(r"^from (physics\w*) import", src, re.M)), key=lambda p: src.index(p))
    parts = [f"What If {n}. Every fact below is copied from the repo: productions/whatif/{os.path.basename(ep)} and "
             + ", ".join(f"{p}.py" for p in physics) + " (calculation output: the physics file run on 13 Dec 2026)."]
    # the full note written with the video, when the library's cut note is the start of it
    for f in (f"{SCRATCH}/whatif{n}/lib.json", f"{SCRATCH}/whatif{n}/lib_body.json", f"{SCRATCH}/whatif{n}/body.json"):
        try:
            full = json.load(open(f)).get("note", "")
        except Exception:
            continue
        if full and current_note and full.startswith(current_note[:400]):
            parts.append("PRODUCTION NOTE (written with the video from the same files): " + full)
            break
    parts.append(f"EPISODE ({os.path.basename(ep)}): " + clean(docstring(ep)))
    c = episode_constants(ep)
    for k, label in (("HOOK", "Hook"), ("ASSUME", "Assumptions on screen"), ("OUTRO", "Outro")):
        if c.get(k):
            parts.append(f"{label}: {c[k]}")
    if c["labels"]:
        parts.append((3, "ON SCREEN (labels and comparisons of the script's stages): " + " | ".join(c["labels"])))
    for i, p in enumerate(physics):
        ph = physics_part(p)
        # the episode's own physics file first; a helper it borrows from (e.g. the tunnel fall) is cut first when long
        lo = 0 if i == 0 else 3
        parts.append((1 + lo, f"SOURCES AND VALUES ({p}.py docstring): " + clean(ph["doc"])))
        if ph["methods"]:
            parts.append((2 + lo, f"METHODS ({p}.py, each number two ways): " + " / ".join(ph["methods"])))
        if ph["consts"]:
            parts.append((2 + lo, f"INPUT VALUES ({p}.py): " + " / ".join(ph["consts"])))
        parts.append((1 + lo, f"CALCULATION OUTPUT (python3 {p}.py; first value method 1, value after | or in brackets method 2):\n" + ph["output"]))
    return parts


# ---------- RoamGem ----------

def series_rows():
    rows = {}
    for line in open(os.path.join(REELS, "SERIES.md"), encoding="utf8"):
        m = re.match(r"\|\s*(\d+)\s*\|(.*)\|\s*(reel\d+_\w+\.py)\s*\|\s*$", line)
        if m:
            cells = [x.strip() for x in m.group(2).split("|")]
            rows[int(m.group(1))] = {"file": m.group(3), "reel": cells[0], "feature": cells[-1] if len(cells) > 1 else ""}
    return rows


def literal_texts(node):
    """The texts and numbers of a literal (dict values, tuples, lists); names and calls are skipped."""
    out = []
    if isinstance(node, ast.Constant) and isinstance(node.value, (str, int, float)) and not isinstance(node.value, bool):
        v = node.value
        if isinstance(v, str):
            v = v.replace("\n", " ").strip()
            if v and not v.startswith("/"):
                out.append(v)
        else:
            out.append(f"{v:g}" if isinstance(v, float) else str(v))
    elif isinstance(node, (ast.Tuple, ast.List)):
        inner = [t for e in node.elts for t in literal_texts(e)]
        if inner:
            out.append("(" + ", ".join(inner) + ")" if len(inner) > 1 else inner[0])
    elif isinstance(node, ast.JoinedStr):
        pass  # file paths and the like
    return out


SHOT_KEYS = ("top", "bottom", "title", "rows", "note", "label", "name", "rating", "credit", "heading", "by", "question",
             "lines", "text", "sub", "items", "left", "right", "caption", "answer", "places")


def reel_parts(path):
    tree = ast.parse(open(path, encoding="utf8").read())
    lines, shots, stops = [], [], ""
    for node in tree.body:
        if isinstance(node, ast.Assign) and isinstance(node.targets[0], ast.Name):
            name = node.targets[0].id
            if name == "LINES" and isinstance(node.value, ast.List):
                for e in node.value.elts:
                    if isinstance(e, ast.Tuple) and isinstance(e.elts[-1], ast.Constant):
                        lines.append(e.elts[-1].value)
            if name == "STOPS":
                names = [e.elts[0].value for e in node.value.elts if isinstance(e, ast.Tuple) and isinstance(e.elts[0], ast.Constant)]
                stops = " → ".join(names)
        if isinstance(node, ast.FunctionDef) and node.name == "shots":
            for d in ast.walk(node):
                if isinstance(d, ast.Dict):
                    bits = []
                    for k, v in zip(d.keys, d.values):
                        if isinstance(k, ast.Constant) and k.value in SHOT_KEYS and k.value != "places":
                            t = literal_texts(v)
                            if t:
                                bits.append(f"{k.value}: " + "; ".join(t))
                    if bits:
                        shots.append(", ".join(bits))
    return lines, shots, stops


def en_texts(keys):
    d = json.load(open(EN_JSON, encoding="utf8"))
    out = []
    for key in keys:
        o = d
        for p in key.split("."):
            o = o.get(p) if isinstance(o, dict) else None
        if isinstance(o, str):
            out.append(f'{key} "{o}"')
    return out


def roamgem_note(n):
    row = series_rows().get(n)
    if not row:
        raise SystemExit(f"RoamGem {n}: no row in SERIES.md")
    path = os.path.join(REELS, row["file"])
    reel = row["file"].split("_")[0]
    lines, shots, stops = reel_parts(path)
    parts = [f"RoamGem {n} = {reel} (productions/roamgem_reels/{row['file']}). Every fact below is copied from that "
             "script, SERIES.md and roadgem's frontend/src/i18n/en.json; trip data as the script's docstring records it "
             "from the real trip on roamgem.com."]
    parts.append(f"SERIES.md row {n}: {row['reel']}. Feature: {row['feature']}")
    parts.append(f"REEL SCRIPT ({row['file']} docstring): " + clean(docstring(path)))
    if stops:
        parts.append(f"Map stops: {stops}")
    if lines:
        parts.append("SPOKEN (voice-over lines, in order): " + " ".join(lines))
    if shots:
        parts.append("ON SCREEN (texts and numbers of the shots, in order): " + " | ".join(shots))
    app = en_texts(REEL_KEYS.get(reel, []))
    if app:
        parts.append("APP TEXTS (roadgem frontend/src/i18n/en.json): " + "; ".join(app))
    parts.append("Rule (SERIES.md, Jarne 5 Dec): a trip price always includes the nights, at the app's averages "
                 "(hotel €110, campsite €35 for campervan/caravan). Footage: Pixabay (Pixabay Content License).")
    return parts


# ---------- assemble ----------

def fit(parts):
    """Joins the parts; over NOTE_MAX, the least important parts (highest priority number) are shortened first.
    A part is a string (priority 1) or (priority, text); the first part (the header) is never cut."""
    parts = [p if isinstance(p, tuple) else (1, p) for p in parts]
    texts = [t for _, t in parts]
    total = lambda: len("\n\n".join(texts))
    for prio in sorted({p for p, _ in parts[1:]}, reverse=True):
        while total() > NOTE_MAX:
            idx = [i for i in range(1, len(parts)) if parts[i][0] == prio and not texts[i].endswith(" […]")]
            if not idx:
                break
            i = max(idx, key=lambda j: len(texts[j]))
            keep = max(150, len(texts[i]) - (total() - NOTE_MAX) - 10)
            texts[i] = texts[i][:keep].rstrip() + " […]"
    return "\n\n".join(texts)[:NOTE_MAX]


def build(entry):
    m = re.match(r"(What If|RoamGem) (\d+):", entry["title"])
    if not m:
        return None
    n = int(m.group(2))
    parts = whatif_note(n, entry.get("note") or "") if m.group(1) == "What If" else roamgem_note(n)
    return fit(parts)


def library():
    with urllib.request.urlopen(f"{BASE}/api/videos/library", timeout=60) as r:
        return json.load(r)


def post_note(video_url, note, token):
    req = urllib.request.Request(f"{BASE}/api/videos/library/kit", method="POST",
                                 data=json.dumps({"videoUrl": video_url, "note": note}).encode(),
                                 headers={"Content-Type": "application/json", "Authorization": f"Bearer {token}"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--apply", action="store_true")
    ap.add_argument("--only", help='library title prefix, e.g. "What If 19"')
    ap.add_argument("--show", help="print the full note of this title prefix")
    ap.add_argument("--out", help="write {videoUrl: note} as JSON here")
    a = ap.parse_args()
    lib = [v for v in library() if v.get("business") in ("whatif", "routify") and not v.get("postedUrl")]
    token = os.environ.get("ADMIN_TOKEN", "")
    if a.apply and not token:
        raise SystemExit("ADMIN_TOKEN is needed for --apply")
    notes = {}
    for v in lib:
        key = a.only or a.show
        if key and not v["title"].startswith(key + ":"):
            continue
        note = build(v)
        if note is None:
            continue
        notes[v["videoUrl"]] = note
        old = len(v.get("note") or "")
        if a.show:
            print(note)
            continue
        status = ""
        if a.apply:
            status = " updated" if post_note(v["videoUrl"], note, token).get("updated") else " NOT updated"
        print(f"{v['title']}: {old} -> {len(note)}{status}")
    if a.out:
        json.dump(notes, open(a.out, "w"), ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
