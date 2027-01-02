"""Puts the Crash Explainer demos on the Brain's video server and on the offer page (15 Dec; 4 demos since 16 Dec).

A demo already in the settings (same title) keeps its URL and is not uploaded again; a new one is uploaded
(POST /api/videos/upload). Then the full list, each with its poster (site-v2/media/demo-*.webp, made by posters.py), is
stored in the Crash Explainer settings (POST /api/crash-explainer/settings, field `demos`), so /crash-explainer and the
dashboard page play them. Not put in the YouTube video library: these are portfolio pieces for lawyers, not channel videos.

  ADMIN_TOKEN=... python3 productions/crash-explainer/upload.py      # BRAIN_URL defaults to production
"""
import json, os, sys, urllib.request

BASE = os.environ.get("BRAIN_URL", "https://ai-workflow-production-4c95.up.railway.app").rstrip("/")
HERE = os.path.dirname(os.path.abspath(__file__))
# title on the page, file in demos/, poster in site-v2/media/
DEMOS = [("Demo 1 · Left-turn failure to yield (T-bone)", "crash_explainer_demo_left_turn.mp4", "demo-left-turn.webp"),
         ("Demo 2 · Rear-end at a red light", "crash_explainer_demo_rear_end.mp4", "demo-rear-end.webp"),
         ("Demo 3 · Highway lane-change sideswipe", "crash_explainer_demo_sideswipe.mp4", "demo-sideswipe.webp"),
         ("Demo 4 · Rolling through a stop sign", "crash_explainer_demo_stop_sign.mp4", "demo-stop-sign.webp"),
         ("Demo 5 · Truck right turn, car alongside", "crash_explainer_demo_truck_turn.mp4", "demo-truck-turn.webp"),
         ("Demo 6 · Left turn across a motorcycle", "crash_explainer_demo_motorcycle.mp4", "demo-motorcycle.webp")]


def call(path, data=None, ctype="application/json", token=""):
    req = urllib.request.Request(f"{BASE}{path}", data=data, method="POST" if data is not None else "GET",
                                 headers={"content-type": ctype, "authorization": f"Bearer {token}"})
    with urllib.request.urlopen(req, timeout=300) as r:
        return json.loads(r.read())


def main():
    token = os.environ.get("ADMIN_TOKEN", "")
    if not token: sys.exit("ADMIN_TOKEN is needed")
    have = {d["title"]: d["url"] for d in call("/api/crash-explainer", token=token)["settings"]["demos"]}
    demos = []
    for title, name, poster in DEMOS:
        url = have.get(title)
        if not url:
            with open(os.path.join(HERE, "demos", name), "rb") as f:
                url = call("/api/videos/upload", f.read(), "video/mp4", token)["url"]
        print(title, url)
        demos.append({"title": title, "url": url, "poster": poster})
    print(call("/api/crash-explainer/settings", json.dumps({"demos": demos}).encode(), "application/json", token)["message"])


if __name__ == "__main__":
    main()
