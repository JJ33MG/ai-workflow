"""Thin client for the Brain's Grok Imagine endpoints (images, image edits from one reference, short video shots).
Every call is logged with its cost to <work>/imagine_log.jsonl; the daily cap is enforced by the server.
  python3 imagine.py image <name> "<prompt>" [--ref URL] [--n 2] [--ar 16:9]
  python3 imagine.py video <name> "<prompt>" --ref URL [--sec 6] [--res 720p]
  python3 imagine.py spend"""
import json, os, subprocess, sys, time

B = "https://ai-workflow-production-4c95.up.railway.app"
D = os.environ.get("KIDS_V2_DIR", "/tmp/claude-0/kids_v2")


def call(method, path, body=None, timeout=240):
    cmd = ["curl", "-s", "-m", str(timeout), "-X", method, B + path]
    if body is not None: cmd += ["-H", "content-type: application/json", "-d", json.dumps(body)]
    out = subprocess.run(cmd, capture_output=True, text=True).stdout
    try: return json.loads(out)
    except Exception: return {"error": out[:300]}


def log(rec):
    with open(os.path.join(D, "imagine_log.jsonl"), "a") as f: f.write(json.dumps(rec) + "\n")


def spend():
    return call("GET", "/api/imagine/spend")


def image(name, prompt, ref=None, n=1, ar="16:9"):
    body = {"prompt": prompt, "n": n, "aspectRatio": ar, "agentId": "marketing", "businessId": "roamgem", "note": f"gem team v2 {name}"}
    if ref: body["imageUrl"] = ref
    j = call("POST", "/api/imagine/image", body)
    if "urls" not in j: print(name, "ERR", j); return []
    paths = []
    for i, u in enumerate(j["urls"]):
        p = os.path.join(D, "img", f"{name}_{i}.{u.rsplit('.', 1)[-1]}")
        subprocess.run(["curl", "-s", "-o", p, u], check=True); paths.append(p)
        log({"kind": "image", "name": f"{name}_{i}", "url": u, "ref": ref, "prompt": prompt})
    log({"kind": "cost", "name": name, "cents": j["costCents"]})
    print(name, j["costCents"], *paths)
    return paths


def video(name, prompt, ref, sec=6, res="720p", ar="16:9"):
    j = call("POST", "/api/imagine/video", {"prompt": prompt, "imageUrl": ref, "duration": sec, "resolution": res, "aspectRatio": ar,
                                            "agentId": "marketing", "businessId": "roamgem", "note": f"gem team v2 {name}"})
    if "requestId" not in j: print(name, "ERR", j); return None
    rid = j["requestId"]; log({"kind": "video_start", "name": name, "rid": rid, "est": j["estimateCents"], "prompt": prompt, "ref": ref})
    for _ in range(120):
        time.sleep(10)
        s = call("GET", f"/api/imagine/video/{rid}")
        if s.get("status") == "done":
            p = os.path.join(D, "vid", f"{name}.mp4"); subprocess.run(["curl", "-s", "-o", p, s["url"]], check=True)
            log({"kind": "video", "name": name, "url": s["url"], "cents": s.get("costCents")}); print(name, s.get("costCents"), p); return p
        if s.get("status") == "failed" or "error" in s: print(name, "FAILED", s); return None
    print(name, "TIMEOUT", rid); return None


if __name__ == "__main__":
    a = sys.argv[1:]
    opt = lambda k, d=None: a[a.index(k) + 1] if k in a else d
    if a[0] == "spend": print(spend())
    elif a[0] == "image": image(a[1], a[2], opt("--ref"), int(opt("--n", 1)), opt("--ar", "16:9"))
    elif a[0] == "video": video(a[1], a[2], opt("--ref"), int(opt("--sec", 6)), opt("--res", "720p"))
