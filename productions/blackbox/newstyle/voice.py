import sys, os, json, subprocess
sys.path.insert(0, "/home/user/ai-workflow/productions/tts")
from say import say
D = sys.argv[1]  # the work dir holding lines.json
LINES = json.load(open(os.path.join(D, "lines.json")))
out = {}
for k, t in LINES:
    p = f"{D}/tts/{k}.mp3"
    if not os.path.exists(p): say(t, "bm_george", p, speed=1.0)
    d = float(subprocess.run(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",p],capture_output=True,text=True).stdout)
    out[k] = d
json.dump(out, open(f"{D}/tts/durs.json","w"), indent=1); print(out, sum(out.values()))
