"""Paid pictures of episode 1, through the Brain's capped image route only.  python3 gen1.py name [name ...] | all | money
Own ledger (ledger1.jsonl, US cents) with the approved total as ceiling; the server's daily cap is read first and never passed."""
import json, os, subprocess, sys, time, concurrent.futures as cf, threading
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); import gen as G
from prompts1 import P
H = os.path.dirname(os.path.abspath(__file__)); LED = H + "/ledger1.jsonl"; W = "/tmp/claude-0/s/653606993107/scratchpad/bad-endings-ep1/img/"; LIMIT = 430; DAY = 238; LOCK = threading.Lock()
def led(): return [json.loads(l) for l in open(LED)] if os.path.exists(LED) else []
def spent(): return round(sum(r["cents"] for r in led()), 2)
def url(n):
    u = [r["url"] for r in led() if r["name"] == n and r.get("url")]; return u[-1] if u else G.url(n)
SHEET = ("Model sheet for a cut-out animation film: every item complete, clearly separated with wide empty gaps, nothing touching or overlapping, on one completely plain flat solid light grey background, "
         "no floor, no shadows on the background, no glow, thick closed dark ink outline round every item, no white sticker border, painted gouache shading with highlights. ")
def one(n):
    kind, ref, text = P[n]; s = G.call("GET", "/api/imagine/spend")
    if spent() + 2.2 > LIMIT or s.get("spentTodayCents", 999) + 9 > min(DAY, s.get("capCents", 0)): print(n, "STOP", spent(), s); return
    st = G.ST.replace("dramatic warm rim light, deep plum and burgundy shadows, gold accents, ", "") + SHEET if kind == "sheet" else G.ST
    b = dict(prompt=st + text, n=1, aspectRatio="16:9", agentId="marketing", businessId="black-box-files", note="bad endings ep1 " + n)
    if ref: b["imageUrl"] = url(ref)
    j = G.call("POST", "/api/imagine/image", b)
    if "urls" not in j: print(n, "ERR", str(j)[:300], flush=True); return
    with LOCK: open(LED, "a").write(json.dumps(dict(name=n, kind="img", cents=j["costCents"], url=j["urls"][0], prompt=text, ref=ref)) + "\n")
    subprocess.run(["curl", "-s", "-m", "90", "-o", f"{W}{n}.jpg", j["urls"][0]], check=True); print(n, j["costCents"], flush=True)
if __name__ == "__main__":
    a = sys.argv[1:]
    if a == ["money"]: print("episode", spent(), G.call("GET", "/api/imagine/spend")); sys.exit()
    if a == ["all"]: a = [k for k in P if not any(r["name"] == k for r in led())]
    list(cf.ThreadPoolExecutor(3).map(one, a)); print("episode so far", spent())
