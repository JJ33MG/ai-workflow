"""Puts the two Crash Explainer demos on the Brain's video server and on the offer page (15 Dec).

Uploads each mp4 (POST /api/videos/upload), then stores the public URLs in the Crash Explainer settings
(POST /api/crash-explainer/settings, field `demos`), so /crash-explainer and the dashboard page play them.
Not put in the YouTube video library: these are portfolio pieces for lawyers, not channel videos.

  ADMIN_TOKEN=... python3 productions/crash-explainer/upload.py      # BRAIN_URL defaults to production
"""
import json, os, sys, urllib.request

BASE = os.environ.get("BRAIN_URL", "https://ai-workflow-production-4c95.up.railway.app").rstrip("/")
HERE = os.path.dirname(os.path.abspath(__file__))
DEMOS = [("Demo 1 · Left-turn failure to yield (T-bone)", "crash_explainer_demo_left_turn.mp4"),
         ("Demo 2 · Rear-end at a red light", "crash_explainer_demo_rear_end.mp4")]


def call(path, data, ctype, token):
    req = urllib.request.Request(f"{BASE}{path}", data=data, method="POST", headers={"content-type": ctype, "authorization": f"Bearer {token}"})
    with urllib.request.urlopen(req, timeout=300) as r:
        return json.loads(r.read())


def main():
    token = os.environ.get("ADMIN_TOKEN", "")
    if not token: sys.exit("ADMIN_TOKEN is needed")
    demos = []
    for title, name in DEMOS:
        with open(os.path.join(HERE, "demos", name), "rb") as f:
            url = call("/api/videos/upload", f.read(), "video/mp4", token)["url"]
        print(title, url)
        demos.append({"title": title, "url": url})
    print(call("/api/crash-explainer/settings", json.dumps({"demos": demos}).encode(), "application/json", token)["message"])


if __name__ == "__main__":
    main()
