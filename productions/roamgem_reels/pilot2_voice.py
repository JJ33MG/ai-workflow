"""Pilot 2 helper: the What If voice (Kokoro am_michael) with place names fixed in phonemes. Run with the TTS venv:
/tmp/claude-0/tts/bin/python pilot2_voice.py <lines.json> <out_dir>   ->  writes <key>.mp3 + durations.json"""
import json, os, subprocess, sys

sys.path.insert(0, "/tmp/claude-0/tts")
VOICE, SPEED = "am_michael", 1.12
# Kokoro's English reading of Croatian names, and the Croatian sounds instead.
FIXES = {
    "plˈɪtvɪs": "plˈɪtviːtsɛ", "lˈʌtʃkoʊ": "lˈuːtʃkɔ", "pˈɪsɐɹˌɑːvɪnə": "pˌiːsɑːɹˈɔːviːnɑː", "ʌdbˈiːnə": "ˈuːdbiːnɑː",
    "ɡɹˈætʃæk": "ɡɹˈɑːtʃɑːts", "mˈʌk": "mˈuːtʃ", "klˈaɪz": "klˈiːs", "nˈɪn": "knˈiːn", "kˈɑːɹləvˌæk": "kˈɑːɹlɔvɑːts",
}


def main(lines_path, out):
    import soundfile as sf
    from kokoro_onnx.tokenizer import Tokenizer
    from say import kokoro
    os.makedirs(out, exist_ok=True)
    tok, durs = Tokenizer(), {}
    for k, text in json.load(open(lines_path)):
        mp3 = f"{out}/{k}.mp3"
        ph = tok.phonemize(text, "en-us")
        for a, b in FIXES.items(): ph = ph.replace(a, b)
        samples, sr = kokoro().create(ph, voice=VOICE, speed=SPEED, is_phonemes=True)
        sf.write(mp3[:-4] + ".wav", samples, sr)
        # Trim the model's leading/trailing silence so lines follow each other tightly.
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", mp3[:-4] + ".wav", "-af",
                        "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse",
                        "-b:a", "192k", mp3], check=True)
        durs[k] = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", mp3]))
        print(k, round(durs[k], 2), ph)
    json.dump(durs, open(f"{out}/durations.json", "w"), indent=1)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
