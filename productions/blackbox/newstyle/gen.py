# Usage: NEWSTYLE_DIR=<work dir> python3 gen.py shots.json all
"""Generate stills through the Brain's /api/imagine/image. Usage: gen.py shots.json name [name...] (or 'all')."""
import json, sys, os, urllib.request, subprocess
B = "https://ai-workflow-production-4c95.up.railway.app"
D = os.environ.get("NEWSTYLE_DIR", "/tmp/claude-0/blackbox/newstyle_hudson")  # work dir: img/, vid/, tts/, frames/, lines.json, music.mp3
shots = json.load(open(sys.argv[1]))
names = sys.argv[2:]
log = os.path.join(D, "gen_log.jsonl")
for s in shots:
    if names != ["all"] and s["name"] not in names: continue
    out = os.path.join(D, "img", s["name"] + ".jpg")
    if os.path.exists(out) and "--force" not in sys.argv: continue
    body = {"prompt": s["prompt"], "aspectRatio": s.get("ar", "9:16"), "note": f"hudson sample {s['name']}", "agentId": "marketing"}
    if s.get("ref"): body["imageUrl"] = s["ref"]
    r = subprocess.run(["curl", "-s", "-m", "180", "-X", "POST", B + "/api/imagine/image", "-H", "content-type: application/json", "-d", json.dumps(body)], capture_output=True, text=True)
    try: j = json.loads(r.stdout)
    except Exception: print(s["name"], "BAD", r.stdout[:300]); continue
    if "urls" not in j: print(s["name"], "ERR", j); continue
    subprocess.run(["curl", "-s", "-o", out, j["urls"][0]], check=True)
    open(log, "a").write(json.dumps({"name": s["name"], "url": j["urls"][0], "cost": j["costCents"]}) + "\n")
    print(s["name"], j["urls"][0], j["costCents"])
