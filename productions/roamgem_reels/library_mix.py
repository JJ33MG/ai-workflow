"""RoamGem mix v4 (21 Dec): puts one finished video into the Brain's library, both versions in ONE entry:
version A (voice) is the entry's own file and goes to YouTube; version B (no voice, big captions + music) is its `social`
file and goes to Instagram + Facebook (the autopost checks each file and posts it itself; nothing is posted here).

  python3 productions/roamgem_reels/library_mix.py productions/roamgem_reels/kits/roamgem39.json [more.json ...]

A kit file: {"n": 39, "hook": "...", "a": "/home/user/roamgem-social/..._a_....mp4", "b": "..._b_....mp4",
"thumb": "...jpg", "captions": optional .srt, "note": "content + sources", "ytDescription": "... exactly 3 hashtags",
"ytTags": "...", "socialCaption": "...", "socialSound": "..."}. The title becomes "RoamGem n: <hook> (m:ss)" (A's length),
the YouTube title is the hook. Safe to re-run: a video already in the library is not uploaded again (found by its
"RoamGem n:" title), its kit is set again (not once it is online). The uploaded addresses are written back into the kit
file (videoUrl, socialUrl, thumbUrl, captionsUrl), so a re-run never uploads twice."""
import json, os, subprocess, sys, urllib.request

B = os.environ.get("BRAIN_URL", "https://ai-workflow-production-4c95.up.railway.app")


def call(path, data=None, ctype="application/json"):
    req = urllib.request.Request(B + path, data=data, headers={"Content-Type": ctype} if data is not None else {},
                                 method="POST" if data is not None else "GET")
    with urllib.request.urlopen(req, timeout=300) as r: return json.load(r)


def length(mp4):
    s = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", mp4]))
    s = int(round(s))
    return f"{s // 60}:{s % 60:02d}"


def hashtags(s): return sum(1 for w in s.split() if w.startswith("#") and len(w) > 1)


def one(path):
    kit = json.load(open(path))
    assert hashtags(kit["ytDescription"]) == 3, f"{path}: the YouTube description needs exactly 3 hashtags"
    for k in ("a", "b", "thumb"): assert os.path.exists(kit[k]), f"{path}: {kit[k]} is missing"
    title = f"RoamGem {kit['n']}: {kit['hook']} ({length(kit['a'])})"
    lib = call("/api/videos/library")
    v = next((x for x in lib if x["title"].startswith(f"RoamGem {kit['n']}:")), None)
    if v and v["title"] != title: raise SystemExit(f"RoamGem {kit['n']} is already another video: {v['title']}")
    if v and v.get("postedUrl"): print(title, "is online already; nothing changed"); return
    if not kit.get("videoUrl"):
        kit["videoUrl"] = v["videoUrl"] if v else call("/api/videos/upload", open(kit["a"], "rb").read(), "video/mp4")["url"]
    if not kit.get("socialUrl"):
        kit["socialUrl"] = call("/api/videos/upload", open(kit["b"], "rb").read(), "video/mp4")["url"]
    if not kit.get("thumbUrl"):
        kit["thumbUrl"] = call("/api/videos/thumb", open(kit["thumb"], "rb").read(), "image/jpeg")["url"]
    if kit.get("captions") and not kit.get("captionsUrl"):
        kit["captionsUrl"] = call("/api/videos/captions", open(kit["captions"], "rb").read(), "application/x-subrip")["url"]
    json.dump(kit, open(path, "w"), ensure_ascii=False, indent=1)
    if not v:
        call("/api/videos/library", json.dumps({"business": "routify", "title": title, "videoUrl": kit["videoUrl"], "note": kit["note"]}).encode())
    body = {"videoUrl": kit["videoUrl"], "ytTitle": kit["hook"], "ytDescription": kit["ytDescription"], "ytTags": kit["ytTags"],
            "thumbUrl": kit["thumbUrl"], "note": kit["note"],
            "social": {"videoUrl": kit["socialUrl"], "caption": kit["socialCaption"], "sound": kit["socialSound"]}}
    if kit.get("captionsUrl"): body["captionsUrl"] = kit["captionsUrl"]
    call("/api/videos/library/kit", json.dumps(body).encode())
    now = next(x for x in call("/api/videos/library") if x["videoUrl"] == kit["videoUrl"])
    print(title, "| A:", kit["videoUrl"], "| B:", kit["socialUrl"],
          "| B stored:" , "yes" if (now.get("social") or {}).get("videoUrl") == kit["socialUrl"] else "NO (server without the social field yet: run again after the deploy)")


if __name__ == "__main__":
    for p in sys.argv[1:]: one(p)
