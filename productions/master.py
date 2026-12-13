"""The last step of every video render (13 Dec): a loudness master on the finished mp4, so it passes the second agent.

`src/lib/videoCheck.ts` lets a video go online on its own only with integrated loudness between -18 and -11 LUFS and a
true peak of at most -1 dBTP. RoamGem's `encode_narrated` normalised the voice to -1.5 dBTP and then added the music bed
on top (and the AAC encode overshoots a little more): RoamGem 8-19 came out at -0.6 to 0.0 dBTP. Black Box and The Sticks
had no master at all (-19 to -20 LUFS, peaks up to +0.5 dBTP).

master() fixes the sound of a finished file the same way productions/whatif/mix.py masters What If: one static gain to
-14 LUFS, a 4x oversampled limiter at -2 dBFS, AAC without PNS/TNS (they made overshoots), then it measures the result with
the same ffmpeg loudnorm reading videoCheck uses and corrects the gain, until it is at -14 LUFS and <= -1.5 dBTP. The
video stream is copied untouched (no re-encode), so timing, frames and captions stay exactly as they were.

  python3 productions/master.py in.mp4 [out.mp4] [--bitrate 128k]   # in place without out.mp4; prints the numbers as JSON
"""
import json, os, subprocess, sys

TARGET_LUFS, TARGET_TP = -14.0, -1.5
CHECK_MIN_LUFS, CHECK_MAX_LUFS, CHECK_MAX_TP = -18.0, -11.0, -1.0   # LIMITS in src/lib/videoCheck.ts
LIMIT_DB = -2.0                                                       # sample-peak ceiling at 4x oversampling
AAC = ["-c:a", "aac", "-aac_pns", "0", "-aac_tns", "0", "-ar", "48000"]
BITRATE = "192k"   # a 14-minute film can use 128k to stay under the 45 MB upload limit


def loudness(path):
    """Integrated loudness (LUFS) and true peak (dBTP), measured exactly like measureLoudness() in videoCheck.ts."""
    err = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-vn", "-af", "loudnorm=print_format=json", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    j = json.loads(err[err.rindex("{"):err.rindex("}") + 1])
    return float(j["input_i"]), float(j["input_tp"])


def passes(lufs, tp):
    """True when the numbers pass the sound part of the video check."""
    return CHECK_MIN_LUFS <= lufs <= CHECK_MAX_LUFS and tp <= CHECK_MAX_TP


def _encode(src, dst, gain_db, limit_db, bitrate=BITRATE):
    af = (f"volume={gain_db:.2f}dB,aresample=192000,alimiter=limit={10 ** (limit_db / 20):.4f}:attack=2:release=60:level=0,"
          "aresample=48000")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", src, "-map", "0:v:0", "-map", "0:a:0", "-c:v", "copy", "-af", af, *AAC, "-b:a", bitrate,
                    "-map_metadata", "0", "-movflags", "+faststart", dst], check=True)


def master(src, dst=None, lufs=TARGET_LUFS, tp=TARGET_TP, tries=6, bitrate=BITRATE):
    """Masters the sound of src to `lufs` LUFS / <= `tp` dBTP, video copied. Writes dst (default: src, replaced only when
    the result passes). Returns the numbers before and after; raises when the file is silent or cannot be brought within
    the video check's limits."""
    dst = dst or src
    i0, tp0 = loudness(src)
    if i0 < -69: raise ValueError(f"{src}: no sound to master ({i0} LUFS)")
    tmp = dst + ".master.mp4"
    g, limit = lufs - i0, LIMIT_DB
    try:
        for _ in range(tries):
            _encode(src, tmp, g, limit, bitrate)
            i, t = loudness(tmp)
            if abs(i - lufs) <= 0.3 and t <= tp: break
            g += lufs - i
            if t > tp: limit -= 0.5     # the limiter could not hold it: lower the ceiling a little
        if not passes(i, t): raise ValueError(f"{src}: still {i} LUFS / {t} dBTP after mastering")
        os.replace(tmp, dst)
    finally:
        if os.path.exists(tmp): os.remove(tmp)
    return {"file": dst, "before_lufs": i0, "before_tp": tp0, "lufs": i, "tp": t, "gain_db": round(g, 2), "limit_db": limit}


if __name__ == "__main__":
    args, br = sys.argv[1:], BITRATE
    if "--bitrate" in args: k = args.index("--bitrate"); br = args[k + 1]; del args[k:k + 2]
    if not args: raise SystemExit(__doc__)
    print(json.dumps(master(args[0], args[1] if len(args) > 1 else None, bitrate=br)))
