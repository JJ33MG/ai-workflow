"""Hears each narration line back with Whisper base.en (sherpa-onnx, offline) and names the words it misses.  asr.py voice|mix"""
import sys, json, re, glob, os; sys.path.insert(0, "/tmp/claude-0/be/asrm/lib")
import sherpa_onnx, subprocess, numpy as np
D = "/tmp/claude-0/be/"; m = glob.glob(D + "asrm/sherpa*/")[0]; g = lambda p: glob.glob(m + p)[0]; f = D + ("vo/vo.wav" if sys.argv[1] == "voice" else "mix.wav")
rec = sherpa_onnx.OfflineRecognizer.from_whisper(encoder=g("*encoder*"), decoder=g("*decoder*"), tokens=g("*tokens*"), num_threads=2); W = lambda s: re.findall(r"[a-z']+", s.lower()); T = H = 0
for l in json.load(open(D + "vo/vo.json"))["lines"]:
    x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-ss", str(max(0, l["start"] - .1)), "-t", str(l["end"] - l["start"] + .2), "-i", f, "-ar", "16000", "-ac", "1", "-f", "f32le", "-"], capture_output=True).stdout, np.float32)
    s = rec.create_stream(); s.accept_waveform(16000, x); rec.decode_stream(s); h = W(s.result.text); r = W(l["text"]); q = [w for w in r if w not in h]; T += len(r); H += len(r) - len(q)
    if q: print(l["key"], "missed", q, "| heard:", s.result.text)
print(sys.argv[1], H, "/", T)
