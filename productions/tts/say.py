"""Free voice (Kokoro, Apache 2.0) to mp3. Optional pitch shift for a child's voice, duration kept."""
import subprocess, sys, soundfile as sf
from kokoro_onnx import Kokoro
_k = None
def kokoro():
    global _k
    if _k is None: _k = Kokoro('/tmp/claude-0/tts/models/kokoro-v1.0.onnx', '/tmp/claude-0/tts/models/voices-v1.0.bin')
    return _k
def say(text, voice, out_mp3, speed=1.0, pitch=1.0, lang="en-us"):
    samples, sr = kokoro().create(text, voice=voice, speed=speed, lang=lang)
    wav = out_mp3[:-4] + ".wav"; sf.write(wav, samples, sr)
    af = f"asetrate={int(sr*pitch)},aresample={sr},atempo={1/pitch:.4f}" if pitch != 1.0 else "anull"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", wav, "-af", af, "-b:a", "160k", out_mp3], check=True)
