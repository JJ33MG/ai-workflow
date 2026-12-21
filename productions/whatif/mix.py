"""The What If sound mix, shared by every episode (Jarne, 12 Dec: "the whole time a beeping, like a phone ringing; the music
is much too loud, you can't always hear the voice").

The beep was sfx_chime: a pure ~385 Hz sine of one second with a hard start and stop, played on every number. It is gone,
and so is every other tonal effect (the drone hum): only a soft, low-passed whoosh (wind) and a low thud (hit) remain.

Mix rule (EBU R128 per stem, then one master gain of about +2.5 dB):
  voice    compressed (3:1), set to -16 LUFS  -> about -13.5 LUFS in the final file, always on top
  music    low-passed at 7 kHz, set to -25 LUFS, ducked under the voice (sidechain, ~5-7 dB)
           -> about -28 to -31 LUFS in the final file: 15-17 dB under the voice
  effects  whoosh / thud only, low-passed at 3.5 kHz, -32 LUFS -> about -29.5 LUFS where they sound
  master   -14 LUFS integrated, true peak <= -1.5 dBTP (static gain + 4x oversampled limiter at -2 dBFS;
           AAC without PNS/TNS, which made +2 dBTP overshoots on whooshes)

Every episode calls render(); `--audio-only` re-mixes the sound and puts it under the existing video stream unchanged
(no frames drawn), so the timing and the captions (.srt) stay exactly as they were.
"""
import json, os, re, subprocess, sys

SFX = "/home/user/ai-workflow/productions/blackbox/sfx/sfx_{}.mp3"
VOICE_LUFS, MUSIC_LUFS, FX_LUFS, MASTER_LUFS, MASTER_TP = -16.0, -25.0, -32.0, -14.0, -1.5
LIMIT_DB = -2.0              # sample-peak ceiling at 4x oversampling, leaves room for the AAC encode
MUSIC_LOWPASS, FX_LOWPASS = 7000, 3500
VOICE_COMP = "acompressor=threshold=0.125:ratio=3:attack=5:release=120:knee=3"   # evens the voice so the limiter barely works
DUCK = "sidechaincompress=threshold=0.03:ratio=3:attack=20:release=450:knee=4"     # music dips ~5-7 dB while he speaks
AAC = ["-c:a", "aac", "-b:a", "192k", "-aac_pns", "0", "-aac_tns", "0", "-ar", "48000"]
ALLOWED_FX = {"wind", "hit"}  # non-tonal only; a chime, drone, ping or generated sine is never mixed in again
AUDIO_ONLY = "--audio-only" in sys.argv


def _ff(*args):
    subprocess.run(["ffmpeg", "-y", "-v", "error", *args], check=True)


def loudness(path):
    """Integrated loudness (LUFS) and true peak (dBTP) of a file."""
    err = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-af", "loudnorm=print_format=json", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    j = json.loads(err[err.rindex("{"):err.rindex("}") + 1])
    return float(j["input_i"]), float(j["input_tp"])


def check_fx(fx):
    """Only whooshes and thuds: a chime, drone, ping, jet whine or generated tone is refused, never mixed in again."""
    bad = sorted({f[0] for f in fx} - ALLOWED_FX)
    if bad: raise ValueError(f"tonal sound effects are not allowed in What If (12 Dec): {bad}; use only {sorted(ALLOWED_FX)}")
    return fx


def _gain(path, target):
    i, _ = loudness(path)
    return 0.0 if i == float("-inf") or i < -69 else target - i


def mix(voice, fx, music, total, out_wav, work):
    """voice: [(file, start s)], fx: [(name, start s, volume, length s)], music: file. Writes out_wav (48 kHz stereo)
    and returns the measured numbers of the final mix and of each stem inside it."""
    os.makedirs(work, exist_ok=True)
    T = f"{total:.3f}"
    # 1. raw stems, each exactly `total` long
    ins, flt = [], []
    for j, (p, at) in enumerate(voice):
        ins += ["-i", p]; flt.append(f"[{j}:a]aresample=48000,aformat=channel_layouts=stereo,adelay={int(at * 1000)}:all=1[v{j}]")
    flt.append("".join(f"[v{j}]" for j in range(len(voice))) + f"amix=inputs={len(voice)}:normalize=0,{VOICE_COMP},apad,atrim=0:{T}[a]")
    _ff(*ins, "-filter_complex", ";".join(flt), "-map", "[a]", f"{work}/voice.wav")
    fx = check_fx(fx); ins, flt = [], []
    for j, (name, at, vol, ln) in enumerate(fx):
        ins += ["-i", SFX.format(name)]
        flt.append(f"[{j}:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:{ln},afade=t=in:d=0.08,afade=t=out:st={max(0, ln - 0.4)}:d=0.4,"
                   f"lowpass=f={FX_LOWPASS},volume={vol},adelay={int(at * 1000)}:all=1[w{j}]")
    if fx:
        flt.append("".join(f"[w{j}]" for j in range(len(fx))) + f"amix=inputs={len(fx)}:normalize=0,apad,atrim=0:{T}[a]")
        _ff(*ins, "-filter_complex", ";".join(flt), "-map", "[a]", f"{work}/fx.wav")
    else:
        _ff("-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo", "-t", T, f"{work}/fx.wav")
    _ff("-stream_loop", "-1", "-i", music, "-af", f"aresample=48000,aformat=channel_layouts=stereo,atrim=0:{T},highpass=f=40,"
        f"lowpass=f={MUSIC_LOWPASS},afade=t=in:d=0.5,afade=t=out:st={total - 1.5:.3f}:d=1.5", "-t", T, f"{work}/music.wav")
    gv, gm, gf = _gain(f"{work}/voice.wav", VOICE_LUFS), _gain(f"{work}/music.wav", MUSIC_LUFS), _gain(f"{work}/fx.wav", FX_LUFS)
    # 2. balance: voice on top, music ducked under it, quiet effects
    bus = (f"[0:a]volume={gv:.2f}dB,asplit=3[vo][vk][vs];[1:a]volume={gm:.2f}dB[m];[m][vk]{DUCK},asplit[md][ms];"
           f"[2:a]volume={gf:.2f}dB,asplit[fo][fs];[vo][md][fo]amix=inputs=3:normalize=0[a]")
    stems = ["-i", f"{work}/voice.wav", "-i", f"{work}/music.wav", "-i", f"{work}/fx.wav"]
    _ff(*stems, "-filter_complex", bus, "-map", "[a]", f"{work}/bus.wav", "-map", "[vs]", f"{work}/s_voice.wav",
        "-map", "[ms]", f"{work}/s_music.wav", "-map", "[fs]", f"{work}/s_fx.wav")
    # 3. master: static gain to -14 LUFS, oversampled limiter, back to 48 kHz; correct the gain once or twice
    g = MASTER_LUFS - loudness(f"{work}/bus.wav")[0]
    for _ in range(4):
        _ff("-i", f"{work}/bus.wav", "-af", f"volume={g:.2f}dB,aresample=192000,alimiter=limit={10 ** (LIMIT_DB / 20):.4f}:attack=2:release=60:level=0,"
            "aresample=48000", "-c:a", "pcm_s16le", out_wav)
        i, tp = loudness(out_wav)
        if abs(i - MASTER_LUFS) <= 0.2 and tp <= MASTER_TP: break
        g += MASTER_LUFS - i
        if tp > MASTER_TP: g -= 0.1
    st = {k: round(loudness(f"{work}/s_{k}.wav")[0] + g, 1) for k in ("voice", "music", "fx")}
    return {"lufs": round(i, 1), "tp": round(tp, 1), "gain_db": round(g, 1), "voice_lufs": st["voice"], "music_lufs": st["music"],
            "fx_lufs": st["fx"], "fx": len(fx)}


# Subscribe nudge (Jarne, 21 Dec): every NEW Short ends with it, spoken and on screen, right after "Which what if next?".
# Use OUTRO = with_subscribe("Assumptions: ... Which what if next?") so it is the last spoken sentence (and the last
# caption), and draw_subscribe(d, W, y, font) on the outro card. Old episodes are not re-rendered.
SUBSCRIBE_LINE = "Subscribe for tomorrow's what if."
SUBSCRIBE_CARD = "SUBSCRIBE for tomorrow's what if"
MAX_SHORT_SECONDS = 70.0


def with_subscribe(outro):
    """The episode's closing voice line with the subscribe nudge as its last sentence (once)."""
    outro = outro.rstrip()
    return outro if outro.endswith(SUBSCRIBE_LINE) else f"{outro} {SUBSCRIBE_LINE}"


def draw_subscribe(d, w, y, font, size=46):
    """The on-screen nudge: a red pill centred at height y. `font(weight, size)` is the episode's Inter loader."""
    f = font("ExtraBold", size); tw = d.textlength(SUBSCRIBE_CARD, font=f)
    while tw > w - 160 and size > 28: size -= 2; f = font("ExtraBold", size); tw = d.textlength(SUBSCRIBE_CARD, font=f)
    d.rounded_rectangle([w / 2 - tw / 2 - 36, y - size, w / 2 + tw / 2 + 36, y + size], radius=size, fill=(230, 33, 23))
    d.text((w / 2, y), SUBSCRIBE_CARD, font=f, fill=(255, 255, 255), anchor="mm")


def video_arg(default):
    return sys.argv[sys.argv.index("--video") + 1] if "--video" in sys.argv else default


def render(D, voice, fx, music, total, out_mp4, fps=30):
    """Mixes the sound and writes the episode: from the frames in D/f, or with --audio-only under the existing video
    stream of --video (default: out_mp4 itself), copied untouched."""
    work = f"{D}/mixwork"; wav = f"{D}/audio.wav"
    if total > MAX_SHORT_SECONDS + 0.5:
        print(f"WARNING: {total:.1f} s is longer than {MAX_SHORT_SECONDS:.0f} s; a What If Short stays at 45-70 s (shorten a line)", flush=True)
    m = mix(voice, fx, music, total, wav, work)
    if AUDIO_ONLY:
        src = video_arg(out_mp4); tmp = out_mp4 + ".new.mp4"
        _ff("-i", src, "-i", wav, "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", *AAC, "-t", f"{total:.3f}", "-movflags", "+faststart", tmp)
        os.replace(tmp, out_mp4)
    else:
        _ff("-framerate", str(fps), "-i", f"{D}/f/%05d.jpg", "-i", wav, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "21",
            "-preset", "veryfast", *AAC, "-shortest", "-movflags", "+faststart", out_mp4)
    if not os.environ.get("KEEP_STEMS"): subprocess.run(["rm", "-rf", work])
    m["file"] = out_mp4; m["file_lufs"], m["file_tp"] = (round(x, 1) for x in loudness(out_mp4))
    print("mix", json.dumps(m))
    if m["file_tp"] > MASTER_TP or abs(m["file_lufs"] - MASTER_LUFS) > 0.5: raise SystemExit(f"loudness off in {out_mp4}: {m}")
    return m
