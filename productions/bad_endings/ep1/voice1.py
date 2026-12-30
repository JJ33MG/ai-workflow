"""Narration of episode 1 from the script file, one wav per section, pauses x1.25 to match the pace of the approved proof (safe to re-run: every reading is cached).  voice1.py script.txt outdir [sections]"""
import sys, json, re; sys.path.insert(0, "/home/user/ai-workflow/productions")
import voicekit as V
SLOW = .93          # the proof speaks 167 words a minute; at 1.0 this script came out at 172-186
PACE = dict(O=1.02, V=.96, F=.95, C=.985)     # sections that came out outside 165-172 words a minute (measure.py)
SAY = [("Qin Shi Huang", "Chin Shir Huang"), ("B C", "B.C."), ("Caen", "Kahn"), ("Rouen", "Roo-on"), ("Tyre", "tire")]
def read(f):
    S = {}; k = None
    for l in open(f):
        if l.startswith("== "): k = l[3]; S[k] = []
        elif "|" in l and l[0] != "#":
            m, p, t, a, v = l.rstrip("\n").split("|"); S[k].append(dict(key=f"{k}{len(S[k]) + 1:03d}", mood=m, pause=float(p), text=t, assets=a.split(","), see=v))
    return S
def spoken(t):
    for a, b in SAY: t = re.sub(rf"\b{re.escape(a)}\b", b, t)
    return t
if __name__ == "__main__":
    f, o = sys.argv[1:3]; S = read(f)
    for k in (sys.argv[3] if len(sys.argv) > 3 else "".join(S)):
        r = V.narrate([dict(key=l["key"], text=l["text"], say=spoken(l["text"]), mood=l["mood"], speed=round(V.MOODS[l["mood"]][0] * SLOW * PACE.get(k, 1.), 3), pause=round(l["pause"] * 1.25, 3)) for l in S[k]], f"{o}/vo_{k}.wav", cache=f"{o}/cache")
        print(k, r["total"], flush=True)
