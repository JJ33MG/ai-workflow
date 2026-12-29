"""History's Bad Endings: pictures and image-to-video shots through the Brain's capped Imagine routes.
  python3 gen.py img name "prompt" [ref-name]     python3 gen.py vid name "prompt" image-name seconds
Every call is logged with its cost in ledger.jsonl; LIMIT is this proof's own ceiling (US cents), below the server's cap."""
import json, os, subprocess, sys, time
B = "https://ai-workflow-production-4c95.up.railway.app"
HERE = os.path.dirname(os.path.abspath(__file__)); W = "/tmp/claude-0/be/"; LED = os.path.join(HERE, "ledger.jsonl"); LIMIT = 170
ST = ("Expressive painted editorial cartoon, bold dark ink outlines, rich gouache colour, dramatic warm rim light, deep plum and "
      "burgundy shadows, gold accents, no text, no letters, no blood. ")
def call(m, p, body=None):
    c = ["curl", "-s", "-m", "240", "-X", m, B + p] + (["-H", "content-type: application/json", "-d", json.dumps(body)] if body else [])
    o = subprocess.run(c, capture_output=True, text=True).stdout
    try: return json.loads(o)
    except Exception: return {"error": o[:300]}
def led(): return [json.loads(l) for l in open(LED)] if os.path.exists(LED) else []
def spent(): return sum(r["cents"] for r in led())
def url(n): return [r["url"] for r in led() if r["name"] == n and r.get("url")][-1]
def log(**r): open(LED, "a").write(json.dumps(r) + "\n")
def guard(c):
    s = call("GET", "/api/imagine/spend")
    if spent() + c > LIMIT or s.get("spentTodayCents", 999) + c > s.get("capCents", 0): sys.exit(f"STOP mine {spent()} server {s}")
def img(n, prompt, ref=None, aspect="16:9"):
    guard(2.2); b = dict(prompt=ST + prompt, n=1, aspectRatio=aspect, agentId="marketing", businessId="black-box-files", note="bad endings " + n)
    if ref: b["imageUrl"] = url(ref)
    j = call("POST", "/api/imagine/image", b)
    if "urls" not in j: print(n, "ERR", j); return
    log(name=n, kind="img", cents=j["costCents"], url=j["urls"][0], prompt=prompt, ref=ref)
    subprocess.run(["curl", "-s", "-o", f"{W}img/{n}.jpg", j["urls"][0]], check=True); print(n, j["costCents"], flush=True)
def vid(n, prompt, im, sec):
    sec = int(sec); guard(sec * 3 + 1)
    j = call("POST", "/api/imagine/video", dict(prompt=prompt, imageUrl=url(im), duration=sec, resolution="720p", aspectRatio="16:9", agentId="marketing", businessId="black-box-files", note="bad endings " + n))
    if "requestId" not in j: print(n, "ERR", j); return
    log(name=n, kind="vid-start", cents=j["estimateCents"], id=j["requestId"], prompt=prompt, img=im, sec=sec); t = time.time()
    while time.time() - t < 600:
        time.sleep(6); s = call("GET", "/api/imagine/video/" + j["requestId"])
        if s.get("status") == "done":
            log(name=n, kind="vid", cents=round(s["costCents"] - j["estimateCents"], 4), url=s["url"], id=j["requestId"])
            subprocess.run(["curl", "-s", "-o", f"{W}vid/{n}.mp4", s["url"]], check=True); print(n, s["costCents"], flush=True); return
        if s.get("status") == "failed": print(n, "FAILED", s, flush=True); return
if __name__ == "__main__":
    {"img": img, "vid": vid}[sys.argv[1]](*sys.argv[2:])
