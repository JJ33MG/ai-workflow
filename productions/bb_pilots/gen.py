"""Grok Imagine stills for the Black Box theme pilots (23 Dec): one request at a time, n=1, 9:16, skipped when the file
exists, every call logged with its cost to work/imagine_log.jsonl. The server enforces the daily cap.
  python3 gen.py <shots.json> [name ...]"""
import json, os, subprocess, sys

B = "https://ai-workflow-production-4c95.up.railway.app"
HERE = os.path.dirname(os.path.abspath(__file__))
IMG = os.path.join(HERE, "work", "img")
STYLE = ("Painted storybook illustration, rich gouache and oil brushwork, visible paper texture, warm cinematic rim light, "
         "deep shadows, muted teal and amber palette, vertical 9:16 composition, absolutely no text, no letters, no logos, "
         "no watermark. ")


def call(method, path, body=None, timeout=240):
    cmd = ["curl", "-s", "-m", str(timeout), "-X", method, B + path]
    if body is not None: cmd += ["-H", "content-type: application/json", "-d", json.dumps(body)]
    out = subprocess.run(cmd, capture_output=True, text=True).stdout
    try: return json.loads(out)
    except Exception: return {"error": out[:300]}


def main():
    shots = json.load(open(sys.argv[1])); only = set(sys.argv[2:])
    os.makedirs(IMG, exist_ok=True)
    for name, prompt in shots.items():
        if only and name not in only: continue
        if any(f.startswith(name + ".") for f in os.listdir(IMG)): continue
        sp = call("GET", "/api/imagine/spend")
        if sp.get("spentTodayCents", 999) + 2 > sp.get("capCents", 0): print("CAP reached", sp); break
        j = call("POST", "/api/imagine/image", {"prompt": STYLE + prompt, "n": 1, "aspectRatio": "9:16", "agentId": "marketing",
                                                "businessId": "black-box-files", "note": f"bb theme pilot {name}"})
        if "urls" not in j: print(name, "ERR", j); break
        u = j["urls"][0]; p = os.path.join(IMG, f"{name}.{u.rsplit('.', 1)[-1]}")
        subprocess.run(["curl", "-s", "-o", p, u], check=True)
        with open(os.path.join(HERE, "work", "imagine_log.jsonl"), "a") as f:
            f.write(json.dumps({"name": name, "url": u, "cents": j.get("costCents"), "prompt": prompt}) + "\n")
        print(name, j.get("costCents"), p, flush=True)


if __name__ == "__main__":
    main()
