"""Puts the finished films of kits.json with their thumbnail and texts into the Brain's video library, in the planned order.
python3 library.py          only shows what it would do
python3 library.py --go     does it (safe to run again: a film that is there keeps its place). A film goes online only once the
                            channel is renamed and "Zelf plaatsen" is on for PlotFlight, or after the owner's own tap."""
import json, sys, urllib.request
from pathlib import Path
B = "https://ai-workflow-production-4c95.up.railway.app"
HERE = Path(__file__).parent

def call(path, data=None, ctype="application/json"):
    if isinstance(data, dict): data = json.dumps(data).encode()
    req = urllib.request.Request(B + path, data=data, headers={"Content-Type": ctype} if data is not None else {})
    with urllib.request.urlopen(req, timeout=120) as r: return json.load(r)

go = "--go" in sys.argv
have = {v["videoUrl"]: v for v in call("/api/videos/library")}
for u in json.loads((HERE / "kits.json").read_text())["uploads"]:
    if not u["videoUrl"]: print("nog te maken:", u["title"]); continue
    old = have.get(u["videoUrl"])
    if old and (old.get("postedUrl") or old.get("ytTitle")): print("staat er al:", u["title"]); continue
    print("zetten:" if go else "zou zetten:", u["title"], "|", u["ytTitle"])
    if not go: continue
    if not old: call("/api/videos/library", {k: u[k] for k in ("business", "title", "videoUrl", "note")})
    kit = {k: u[k] for k in ("videoUrl", "ytTitle", "ytDescription", "ytTags")}
    if u["thumb"]: kit["thumbUrl"] = call("/api/videos/thumb", (HERE / u["thumb"]).read_bytes(), "image/jpeg")["url"]
    call("/api/videos/library/kit", kit)
