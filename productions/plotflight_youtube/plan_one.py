"""Hand ONE finished PlotFlight video to the autopost, then switch posting by itself off again.
    python3 plan_one.py "Meteor Crater" ig           show which file it would plan
    python3 plan_one.py "Meteor Crater" ig --go      plan it (waits past the hourly autopost at :50)
Instagram takes the next 12:15 or 19:45, YouTube the next free 21:00. The files come from the video library."""
import argparse, datetime, json, time, urllib.request
B = "https://ai-workflow-production-4c95.up.railway.app"
P = {"yt": "youtube", "ig": "instagram"}

def call(p, d=None):
    r = urllib.request.Request(B + p, data=json.dumps(d).encode() if d is not None else None, headers={"Content-Type": "application/json"})
    return json.load(urllib.request.urlopen(r, timeout=90))

def find(items, name, where):
    hits = [v for v in items if v.get("business") == "plotflight" and name.lower() in v.get("title", "").lower()]
    if len(hits) != 1: raise SystemExit(f"{len(hits)} videos match {name!r}: {[v['title'] for v in hits]}")
    v = hits[0]; url = v["videoUrl"] if where == "yt" else (v.get("social") or {}).get("videoUrl")
    if not url: raise SystemExit(f"{v['title']} has no Instagram file")
    return v["title"], url

def main():
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument("name"); a.add_argument("where", choices=P); a.add_argument("--go", action="store_true"); a = a.parse_args()
    lib = call("/api/videos/library"); title, url = find(lib if isinstance(lib, list) else lib.get("videos") or lib["items"], a.name, a.where)
    print(title, url)
    if not a.go: return
    while 46 <= datetime.datetime.now().minute <= 52: time.sleep(5)
    platform = P[a.where]; start = datetime.datetime.now(datetime.timezone.utc).isoformat()
    try:
        call("/api/autonomy", {"business": "plotflight", "platform": platform, "on": True})
        call("/api/agents/marketing/tasks", {"type": "video_autopost", "payload": {"videoUrl": url}}); time.sleep(60)
        for l in call("/api/logs?agent=marketing")[:15]:
            if l["createdAt"] >= start[:19]: print(l["createdAt"], l["level"], l["message"][:300])
    finally:
        call("/api/autonomy", {"business": "plotflight", "platform": platform, "on": False})
    print("posting by itself:", call("/api/autonomy")["settings"].get("plotflight"))
    for v in call("/api/videos/approved"):
        if v.get("business") == "plotflight" and not v.get("postedAt"): print("instagram", v.get("plannedAt"), v["title"])
    for q in call("/api/videos/upload-queue"):
        if q["business"] == "plotflight": [print("youtube", i["at"], i["title"]) for i in q["items"] if i["state"] == "planned"]

if __name__ == "__main__": main()
