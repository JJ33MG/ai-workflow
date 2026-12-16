"""Puts each video's YouTube kit (thumbnail, title, description, tags, captions) into the Brain's video library. Run: python3 youtube_kits.py"""
import json, os, urllib.request
B = "https://ai-workflow-production-4c95.up.railway.app"
HERE = os.path.dirname(os.path.abspath(__file__))

def call(path, data=None, ctype="application/json"):
    req = urllib.request.Request(B + path, data=data, headers={"Content-Type": ctype} if data is not None else {}, method="POST" if data is not None else "GET")
    with urllib.request.urlopen(req, timeout=120) as r: return json.load(r)

lib = call("/api/videos/library")
for kit in json.load(open(os.path.join(HERE, "youtube_kits.json"))):
    # "The Sticks S1E1" must not match "The Sticks S1E12": the next character may not be a digit.
    v = next((x for x in lib if x["title"].startswith(kit["match"]) and not x["title"][len(kit["match"]):][:1].isdigit()), None)
    if not v: print("niet gevonden:", kit["match"]); continue
    if v.get("postedUrl") and kit["match"] not in os.environ.get("FORCE", ""): continue  # already on YouTube (FORCE="match" to update it anyway)
    body = {k: kit[k] for k in ("ytTitle", "ytDescription", "ytTags")}
    for k in ("thumbUrl", "captionsUrl"):  # 16 Dec: kits may carry an already uploaded thumbnail or captions file
        if kit.get(k): body[k] = kit[k]
    if kit.get("thumb"):
        body["thumbUrl"] = call("/api/videos/thumb", open(os.path.join(HERE, kit["thumb"]), "rb").read(), "image/jpeg")["url"]
    # Captions once per video (2 Dec): the script as .srt, sent to YouTube with the upload.
    if kit.get("captions") and not v.get("captionsUrl"):
        body["captionsUrl"] = call("/api/videos/captions", open(os.path.join(HERE, kit["captions"]), "rb").read(), "application/x-subrip")["url"]
    body["videoUrl"] = v["videoUrl"]
    print(kit["match"], call("/api/videos/library/kit", json.dumps(body).encode()))
