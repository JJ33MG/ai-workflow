"""RoamGem STORY reels (pilot, 22 Dec): one traveller's first-person road-trip story instead of a voice over numbers.

Why (Jarne, 22 Dec, on the mix-v4 reels: correct, but "zonder ziel"; agreed diagnosis: no human, no story, a TTS voice
over screen recordings and numbers): a 30-45 s story with a small arc. The problem (the postcard everyone has, the toll
bill), the turn (RoamGem showed something), the payoff (the real place, a quiet moment), a soft close (plan yours free).
- Real footage of the real places (Pexels, checked per clip that it shows that place), real driving (an anonymous car
  interior, never a road passed off as a named one), slow push-ins, dissolves, a warm film grade, ambient sound under the
  music (road rumble, wind, falling water; made here from filtered noise, so no outside source).
- The app appears as the helper, briefly but concretely: the live roamgem.com trip page (story_capture.cjs) in a phone,
  the exact line it found ringed.
- Voice (version A): Kokoro af_heart, the warmest Kokoro voice (graded A by Kokoro's authors, every other voice B- or
  lower; the daily reels use am_michael, C+), read slower (0.92) in short phrases with real pauses between them, place
  names spoken from fixed phonemes. Version B: no voice, big story captions word by word (Instagram/Facebook).
- Every fact said or shown comes from a real trip on the live roamgem.com (the spec's "facts", logged in the run).

A story is a spec (a dict in story1_*.py / story2_*.py): clips, beats (one spoken line each, its shot and captions), the
5 hooks, music and phoneme fixes. Run the story script; it fetches the clips (videos.pexels.com) and fonts (Google Fonts,
OFL) into its work folder when missing, speaks, renders A and B, masters them (-14 LUFS, <= -1.5 dBTP) and writes a
contact sheet. Run with /tmp/claude-0/tts/bin/python (PIL, numpy, kokoro_onnx).
"""
import json, os, shutil, subprocess, sys, urllib.request
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, ".."))
from reelkit import INTER, W, H, FPS, ease  # noqa: E402
from master import master, loudness  # noqa: E402

WHITE, GOLD, INK = (255, 255, 255), (255, 206, 112), (18, 20, 22)
TTS = "/tmp/claude-0/tts"
VOICE, SPEED = "af_heart", 0.92
SR = 48000
FONTS = {  # Fraunces (SIL Open Font License), Google Fonts; Caladea (on the machine) if they cannot be fetched
    "serif": ("Fraunces-600.ttf", "https://fonts.gstatic.com/s/fraunces/v40/6NUh8FyLNQOQZAnv9bYEvDiIdE9Ea92uemAk_WBq8U_9v0c2Wa0K7iN7hzFUPJH58nib1603gg7S2nfgRYIcaRyjDg.ttf", "/usr/share/fonts/truetype/crosextra/Caladea-Bold.ttf"),
    "italic": ("Fraunces-Italic600.ttf", "https://fonts.gstatic.com/s/fraunces/v40/6NVf8FyLNQOQZAnv9ZwNjucMHVn85Ni7emAe9lKqZTnbB-gzTK0K1ChJdt9vIVYX9G37lvd9sPEKsxx664UJf1iVSv7W.ttf", "/usr/share/fonts/truetype/crosextra/Caladea-BoldItalic.ttf"),
}
# One warm film look for every clip: a little contrast, warm highlights, soft vignette, fine grain.
GRADE = ("eq=contrast=1.05:saturation=0.96:gamma=0.98,colorbalance=rs=0.02:bs=-0.03:rm=0.02:bm=-0.02:rh=0.04:bh=-0.03,"
         "vignette=PI/5.5,noise=alls=5:allf=t")
XFADE = 0.4  # dissolve between shots (seconds)

_fonts, _img = {}, {}


class Story:
    def __init__(self, spec):
        self.s = spec
        self.work = spec["work"]
        self.out = spec.get("out", os.path.join(HERE, "out"))
        os.makedirs(self.work, exist_ok=True); os.makedirs(self.out, exist_ok=True)
        assert len(spec["hooks"]) == 5, "write 5 hook candidates and pick the strongest (CLAUDE.md Hook first)"

    # ---------- assets ----------
    def font(self, kind, size):
        k = (kind, size)
        if k not in _fonts:
            name, url, fallback = FONTS[kind] if kind in FONTS else (None, None, kind)
            path = fallback
            if name:
                local = os.path.join(self.work, "fonts", name)
                if not os.path.exists(local):
                    try:
                        os.makedirs(os.path.dirname(local), exist_ok=True); urllib.request.urlretrieve(url, local)
                    except Exception as e:  # noqa: BLE001
                        print("font fallback:", name, e)
                path = local if os.path.exists(local) else fallback
            _fonts[k] = ImageFont.truetype(path, size)
        return _fonts[k]

    def inter(self, weight, size): return self.font(INTER.format(weight), size)

    def clip_path(self, key):
        c = self.s["clips"][key]
        p = os.path.join(self.work, "clips", f"{key}.mp4")
        if not os.path.exists(p):
            os.makedirs(os.path.dirname(p), exist_ok=True)
            subprocess.run(["curl", "-sL", "-m", "300", "-o", p, c["file_url"]], check=True)
        return p

    def frames(self, key, start, secs, x):
        """secs seconds of clip `key` from `start`, cropped to 9:16 at x (0 left .. 1 right), graded, as 1080x1920 jpgs."""
        fit_tag = f"_fit{self.s['clips'][key]['fit']}" if self.s["clips"][key].get("fit") else ""
        d = os.path.join(self.work, "frames", f"{key}_{start:.2f}_{secs:.2f}_{x:.2f}{fit_tag}")
        if not os.path.isdir(d) or not os.listdir(d):
            os.makedirs(d, exist_ok=True)
            vf = f"fps={FPS},scale=-2:{H}:flags=lanczos,crop={W}:{H}:(iw-{W})*{x}:0,{GRADE}"
            if self.s["clips"][key].get("vertical"):
                vf = f"fps={FPS},scale={W}:-2:flags=lanczos,crop={W}:{H}:0:(ih-{H})*{x},{GRADE}"
            fit = self.s["clips"][key].get("fit")
            if fit:
                # a landmark wider than a 9:16 crop (the three Tre Cime towers): the clip at `fit` x the frame height,
                # so the whole group stays in, over a blurred, darkened copy of itself that fills the rest of the frame
                h2 = int(H * fit) // 2 * 2
                vf = (f"fps={FPS},split[a][b];[a]scale=-2:{H}:flags=lanczos,crop={W}:{H}:(iw-{W})*{x}:0,boxblur=40:2,eq=brightness=-0.08[bg];"
                      f"[b]scale=-2:{h2}:flags=lanczos,crop={W}:{h2}:(iw-{W})*{x}:0[fg];[bg][fg]overlay=0:{(H - h2) // 2},{GRADE}")
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{start:.3f}", "-t", f"{secs + 0.2:.3f}", "-i", self.clip_path(key),
                            "-vf", vf, "-q:v", "3", f"{d}/%05d.jpg"], check=True)
        fs = sorted(os.path.join(d, f) for f in os.listdir(d))
        assert len(fs) >= int(secs * FPS) - 1, f"clip {key} too short for {secs:.2f} s from {start}: {len(fs)} frames"
        return fs

    def page(self, path):
        if path not in _img: _img[path] = Image.open(path).convert("RGB")
        return _img[path]

    # ---------- voice ----------
    def speak(self):
        """Each beat's line as a wav (Kokoro af_heart from phonemes, place names fixed); returns {key: seconds}."""
        sys.path.insert(0, TTS)
        import soundfile as sf
        from kokoro_onnx.tokenizer import Tokenizer
        from say import kokoro
        tok, vo = Tokenizer(), os.path.join(self.work, "vo"); os.makedirs(vo, exist_ok=True)
        durs, log = {}, []
        for b in self.s["beats"]:
            if not b.get("say"): continue
            k, wav = b["key"], os.path.join(vo, b["key"] + ".wav")
            # " | " in a line = a breath: each part is spoken on its own and joined with a short silence (Kokoro
            # reads "..." and commas almost without a pause, which made the delivery sound rushed and flat)
            parts = [x.strip() for x in b["say"].split("|") if x.strip()]
            phs = []
            for part in parts:
                ph = tok.phonemize(part, "en-us")
                for a, r in self.s.get("phonemes", {}).items(): ph = ph.replace(a, r)
                phs.append(ph)
            ph = " | ".join(phs)
            meta = wav + ".json"
            if not (os.path.exists(wav) and os.path.exists(meta) and json.load(open(meta)) == [ph, VOICE, b.get("speed", SPEED)]):
                pieces = []
                for j, one in enumerate(phs):
                    samples, sr = kokoro().create(one, voice=VOICE, speed=b.get("speed", SPEED), is_phonemes=True)
                    raw = f"{wav}.{j}.raw.wav"; trimmed = f"{wav}.{j}.wav"; sf.write(raw, samples, sr)
                    # trim the model's own leading/trailing silence, then resample to 48 kHz
                    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", raw, "-af",
                                    "silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse",
                                    "-ar", str(SR), "-ac", "1", trimmed], check=True)
                    x, _ = sf.read(trimmed); pieces.append(x)
                    if j < len(phs) - 1: pieces.append(np.zeros(int(b.get("breath", 0.34) * SR)))
                sf.write(wav, np.concatenate(pieces).astype(np.float32), SR)
                json.dump([ph, VOICE, b.get("speed", SPEED)], open(meta, "w"))
            durs[k] = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", wav]))
            log.append(f"{k} {durs[k]:.2f}s {ph}")
        open(os.path.join(self.work, "voice_log.txt"), "w").write("\n".join(log) + "\n")
        return durs

    def timeline(self):
        """Beat start/length: the spoken line + its pause (version A and B share it, so both cut the same)."""
        durs = self.speak()
        t, out = 0.0, []
        for b in self.s["beats"]:
            lead = b.get("lead", 0.15)
            secs = b.get("secs") or (lead + durs.get(b["key"], 0) + b.get("pause", 0.6))
            b = dict(b, text=" ".join(x.strip() for x in b.get("say", "").split("|")).strip(), start=t, secs=secs, vo_at=t + lead, vo_secs=durs.get(b["key"], 0), shot=dict(b["shot"]))
            if b["shot"].get("follow"):  # the same clip runs on from where the previous beat left it
                prev = out[-1]["shot"]; b["shot"].update(clip=prev["clip"], x=prev.get("x", 0.5), start=prev.get("start", 0) + out[-1]["secs"])
            out.append(b)
            t += secs
        return out, t

    # ---------- drawing ----------
    def text(self, im, xy, txt, f, fill=WHITE, anchor="mm", alpha=1.0, shadow=0.75, blur=10):
        """Text with a soft dark shadow, readable on any footage. The shadow is blurred only around the text (fast)."""
        if alpha <= 0: return im
        d0 = ImageDraw.Draw(Image.new("RGB", (8, 8)))
        x0, y0, x1, y1 = d0.textbbox(xy, txt, font=f, anchor=anchor)
        pad = blur * 3 + 8
        bx0, by0 = max(0, int(x0) - pad), max(0, int(y0) - pad)
        bx1, by1 = min(im.width, int(x1) + pad + 4), min(im.height, int(y1) + pad + 6)
        if bx1 <= bx0 or by1 <= by0: return im
        im = im.convert("RGBA")
        sh = Image.new("RGBA", (bx1 - bx0, by1 - by0), (0, 0, 0, 0))
        ImageDraw.Draw(sh).text((xy[0] - bx0 + 2, xy[1] - by0 + 4), txt, font=f, fill=(0, 0, 0, int(255 * shadow * alpha)), anchor=anchor)
        im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(blur)), (bx0, by0))
        ImageDraw.Draw(im).text(xy, txt, font=f, fill=fill + (int(255 * alpha),), anchor=anchor)
        return im.convert("RGB")

    def wrap(self, txt, f, max_w=900):
        """Lines no wider than max_w, balanced: the same number of lines as a greedy wrap, but as even as possible, so a
        caption never ends on one lonely word ("...this was the / day.")."""
        d = ImageDraw.Draw(Image.new("RGB", (8, 8)))

        def greedy(width):
            lines, cur = [], ""
            for w_ in txt.split():
                nxt = (cur + " " + w_).strip()
                if d.textlength(nxt, font=f) <= width or not cur: cur = nxt
                else: lines.append(cur); cur = w_
            if cur: lines.append(cur)
            return lines

        lines = greedy(max_w)
        lo, hi = 1, max_w  # the narrowest width that still gives the same number of lines
        while lo < hi:
            mid = (lo + hi) // 2
            if len(greedy(mid)) <= len(lines) and all(d.textlength(ln, font=f) <= mid + 1 for ln in greedy(mid)): hi = mid
            else: lo = mid + 1
        lines = greedy(lo)
        for ln in lines: assert d.textlength(ln, font=f) <= max_w + 1, f"caption wider than the frame: {ln!r}"
        return lines

    def place_tag(self, im, label, t):
        """Small location label top-left with a pin dot, fades in: only on footage checked to show that place."""
        a = ease((t - 0.3) / 0.5)
        if a <= 0: return im
        f = self.inter("SemiBold", 34)
        im = im.convert("RGBA"); d = ImageDraw.Draw(im)
        x, y = 70, 150
        d.ellipse([x, y - 9, x + 18, y + 9], fill=GOLD + (int(255 * a),))
        return self.text(im.convert("RGB"), (x + 34, y), label, f, anchor="lm", alpha=a, shadow=0.9, blur=6)

    def credit(self, im, txt):
        return self.text(im, (W - 40, H - 52), txt, self.inter("Medium", 24), anchor="rm", alpha=0.85, shadow=0.9, blur=4)

    def caption_a(self, im, txt, t, secs):
        """Version A (voice): the line as a quiet subtitle, Fraunces italic, low on the frame."""
        if not txt: return im
        a = min(ease(t / 0.25), ease((secs - t) / 0.2))
        f = self.font("italic", 56)
        lines = self.wrap(txt, f, 900)
        y0 = 1500 - (len(lines) - 1) * 36
        for j, ln in enumerate(lines):
            im = self.text(im, (W // 2, y0 + j * 72), ln, f, alpha=a, shadow=0.85, blur=8)
        return im

    def caption_b(self, im, txt, t, secs, y=1240, size=84, max_lines=4):
        """Version B (no voice): the story in big words that appear one by one, Fraunces italic."""
        if not txt: return im
        f = self.font("italic", size)
        lines = self.wrap(txt, f, 920)
        max_lines = min(max_lines, self.s.get("b_max_lines", max_lines))  # the ad reels: at most 2 lines everywhere
        assert len(lines) <= max_lines, f"B caption too long for its place: {txt!r}"
        words = [(j, w_) for j, ln in enumerate(lines) for w_ in ln.split()]
        per = min(0.16, 0.6 * secs / max(1, len(words)))
        out_a = ease((secs - t) / 0.2)
        d = ImageDraw.Draw(Image.new("RGB", (8, 8)))
        y0 = y - (len(lines) - 1) * int(size * 0.62)
        n = 0
        for j, ln in enumerate(lines):
            x = W // 2 - d.textlength(ln, font=f) / 2
            for w_ in ln.split():
                a = min(ease((t - n * per) / 0.22), out_a)
                im = self.text(im, (int(x), y0 + j * int(size * 1.24)), w_, f, anchor="lm", alpha=a, shadow=0.9, blur=10)
                x += d.textlength(w_ + " ", font=f); n += 1
        return im

    def hook_text(self, im, rows, t, secs):
        """The hook, big and serif, high on the frame, from frame 0 (no fade in on the first row)."""
        a_out = ease((secs - t) / 0.25) if secs else 1
        y = 330
        for j, (txt, col, kind) in enumerate(rows):
            size = 104 if kind == "serif" else 92
            if kind == "italic":  # the answer line stays on one line when it can at 80 px or more, else 92 px on two lines
                fits = [z for z in range(92, 79, -4) if len(self.wrap(txt, self.font(kind, z), 940)) == 1]
                size = fits[0] if fits else 92
            f = self.font(kind, size)
            for ln in self.wrap(txt, f, 940):
                a = min(1.0 if j == 0 else ease((t - 0.25 * j) / 0.25), a_out)
                im = self.text(im, (W // 2, y), ln, f, fill=GOLD if col == "gold" else WHITE, alpha=a, shadow=0.9, blur=12)
                y += int(size * 1.14)
        return im

    # ---------- the app in a phone ----------
    PX0, PY0, PW, PH = 100, 430, 880, 1240

    def phone(self, bg, page, cy, z=1.0):
        """The live page (1080 px wide capture) seen through a phone panel, centred on page y `cy`, zoom z."""
        PX0, PY0, PW, PH = self.PX0, self.PY0, self.PW, self.PH
        sw = 1080 / z; sh = sw * PH / PW
        x0 = (1080 - sw) / 2; y0 = max(0, min(page.height - sh, cy - sh / 2))
        crop = page.crop((int(x0), int(y0), int(x0 + sw), int(y0 + sh))).resize((PW, PH), Image.LANCZOS)
        im = bg.convert("RGBA")
        shd = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        ImageDraw.Draw(shd).rounded_rectangle([PX0 - 4, PY0 + 16, PX0 + PW + 4, PY0 + PH + 30], radius=64, fill=(0, 0, 0, 160))
        im = Image.alpha_composite(im, shd.filter(ImageFilter.GaussianBlur(26)))
        m = Image.new("L", (PW, PH), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, PW, PH], radius=56, fill=255)
        im.paste(crop, (PX0, PY0), m)
        ImageDraw.Draw(im).rounded_rectangle([PX0, PY0, PX0 + PW, PY0 + PH], radius=56, outline=(255, 255, 255, 110), width=5)
        return im.convert("RGB"), (x0, y0, sw, sh)

    def to_screen(self, view, px, py):
        x0, y0, sw, sh = view
        return self.PX0 + (px - x0) * self.PW / sw, self.PY0 + (py - y0) * self.PH / sh

    def ring(self, im, view, box, t, t0, pad=14, color=GOLD):
        """A gold rounded highlight around a part of the page (box in CSS px of the capture), growing in at t0."""
        if t < t0 or box is None: return im
        k = ease((t - t0) / 0.3)
        a = self.to_screen(view, box["x"] * 3 - pad * 3, box["y"] * 3 - pad * 2)
        b = self.to_screen(view, (box["x"] + box["w"]) * 3 + pad * 3, (box["y"] + box["h"]) * 3 + pad * 2)
        g = 26 * (1 - k)
        x0, x1 = max(self.PX0 + 12, a[0] - g), min(self.PX0 + self.PW - 12, b[0] + g)
        im = im.convert("RGBA"); d = ImageDraw.Draw(im)
        d.rounded_rectangle([x0, a[1] - g, x1, b[1] + g], radius=24, outline=tuple(color) + (int(255 * k),), width=9)
        return im.convert("RGB")

    def bg_from(self, clip_key, at, x):
        k = ("bg", clip_key, at)
        if k not in _img:
            fr = self.frames(clip_key, at, 0.2, x)[0]
            b = Image.open(fr).convert("RGB").filter(ImageFilter.GaussianBlur(36))
            _img[k] = Image.blend(b, Image.new("RGB", (W, H), (10, 12, 14)), 0.45)
        return _img[k]

    # ---------- shots ----------
    def shot(self, b, t, version):
        sh = b["shot"]
        if sh["kind"] in ("clip", "photo"):
            if sh["kind"] == "clip":
                fr = self.frames(sh["clip"], sh.get("start", 0), b["secs"] + XFADE, sh.get("x", 0.5))
                im = Image.open(fr[min(int(t * FPS), len(fr) - 1)]).convert("RGB")
            else:  # a still (only where no video exists): fitted, then the same slow push-in
                key = ("photo", sh["file"])
                if key not in _img: _img[key] = ImageOps.fit(Image.open(os.path.join(self.work, sh["file"])).convert("RGB"), (W, H), centering=(sh.get("x", 0.5), 0.5))
                im = _img[key]
            # a slow push-in, linear (no easing pump); zoom0 crops in from the start (e.g. to keep a logo out of frame)
            z = sh.get("zoom0", 1.0) + sh.get("push", 0.05) * (t / (b["secs"] + XFADE))
            if z > 1.0005:
                w, h = W / z, H / z; cx, cy = W / 2, H * sh.get("cy", 0.5)
                x0 = max(0, min(W - w, cx - w / 2)); y0 = max(0, min(H - h, cy - h / 2))
                im = im.resize((W, H), Image.BICUBIC, box=(x0, y0, x0 + w, y0 + h))
            if sh.get("tag"): im = self.place_tag(im, sh["tag"], t)
            if sh.get("credit"): im = self.credit(im, sh["credit"])
        else:  # app
            page = self.page(os.path.join(self.work, sh["page"]))
            boxes = json.load(open(os.path.join(self.work, sh["boxes"])))
            bg = self.bg_from(sh["bg_clip"], sh.get("bg_at", 1.0), sh.get("bg_x", 0.5))
            y_from = self.ypos(sh["from"], boxes); y_to = self.ypos(sh["to"], boxes)
            k = ease((t - 0.15) / max(0.3, b["secs"] * sh.get("move", 0.45)))
            im, view = self.phone(bg, page, y_from + (y_to - y_from) * k, z=sh.get("zoom", 1.06))
            for r in sh.get("rings", []):
                # r = (box name, when (share of the beat), override); the override may also set "pad" and "color" (a ring
                # must never sit on top of page text: on the gold toll chip a gold ring hid a line, so that one is white
                # and goes around the whole chip)
                box = dict(boxes[r[0]]); box.update(r[2] if len(r) > 2 else {})
                im = self.ring(im, view, box, t, b["secs"] * r[1], pad=box.get("pad", 14), color=box.get("color", GOLD))
            cap = sh.get("caption")
            if cap:
                f = self.inter("SemiBold", 46)
                rows = self.wrap(cap, f, 900)
                for j, ln in enumerate(rows):
                    im = self.text(im, (W // 2, 250 + j * 60), ln, f, fill=WHITE, alpha=ease(t / 0.25), shadow=0.8, blur=6)
                im = self.text(im, (W // 2, 250 + 60 * len(rows) + 4), "roamgem.com · a real trip, as any visitor sees it",
                               self.inter("Medium", 30), fill=(225, 225, 225), alpha=ease(t / 0.25), shadow=0.8, blur=5)
        # captions
        if b.get("hook"):
            im = self.hook_text(im, b["hook"], t + b.get("hook_t0", 0), b.get("hook_secs", b["secs"]))
        if b.get("end"):
            im = self.end_text(im, t)
        if version == "a" and sh["kind"] in ("clip", "photo") and not b.get("hook") and not b.get("end"):
            im = self.caption_a(im, b.get("cap_a", b["text"]), t - b.get("lead", 0.15), b["vo_secs"] + 0.35)
        if version == "b" and not b.get("hook") and not b.get("end"):
            if sh["kind"] in ("clip", "photo"): im = self.caption_b(im, b.get("cap_b", b["text"]), t, b["secs"])
            else: im = self.caption_b(im, b.get("cap_b", b["text"]), t, b["secs"], y=1782, size=58, max_lines=2)  # under the phone
        return im

    def ypos(self, spec, boxes):
        """A page y (capture px, 3x) from a number or "<box>+<css offset>"."""
        if isinstance(spec, (int, float)): return spec
        name, _, off = spec.partition("+")
        return (boxes[name]["y"] + float(off or 0)) * 3

    def end_text(self, im, t):
        a = ease((t - 0.2) / 0.5)
        im = Image.blend(im, Image.new("RGB", (W, H), (0, 0, 0)), 0.28 * a)
        im = self.text(im, (W // 2, 820), self.s.get("end_line", "Plan yours free"), self.font("italic", 96), alpha=a)
        im = self.text(im, (W // 2, 960), "roamgem.com", self.inter("Bold", 76), fill=GOLD, alpha=ease((t - 0.5) / 0.5))
        return im

    # ---------- render ----------
    def render(self, version, plan, total):
        d = os.path.join(self.work, f"render_{version}"); os.makedirs(d, exist_ok=True)
        for f in os.listdir(d): os.remove(os.path.join(d, f))
        n_total = int(round(total * FPS))
        for n in range(n_total):
            tt = n / FPS
            i = max(j for j, b in enumerate(plan) if b["start"] <= tt + 1e-6)
            b = plan[i]; t = tt - b["start"]
            im = self.shot(b, t, version)
            # dissolve from the previous shot over the first XFADE s (the previous clip keeps running)
            if i > 0 and t < XFADE and not b.get("cut"):
                p = plan[i - 1]
                prev = self.shot(p, p["secs"] + t, version) if p["shot"]["kind"] != "app" else self.shot(p, p["secs"] - 0.01, version)
                im = Image.blend(prev, im, ease(t / XFADE))
            if tt > total - 0.6:  # fade to black at the very end
                im = Image.blend(im, Image.new("RGB", (W, H), (0, 0, 0)), ease((tt - (total - 0.6)) / 0.6))
            im.save(f"{d}/{n:05d}.jpg", quality=92)
        return d

    # ---------- sound ----------
    def ambience(self, plan, total):
        """Ambient bed made from filtered noise (no outside source): road rumble in the car, wind at the lakes, falling water."""
        rng = np.random.default_rng(7)
        n = int(total * SR) + SR
        out = np.zeros(n)

        def shaped(kind, m):
            x = rng.standard_normal(m)
            X = np.fft.rfft(x); f = np.fft.rfftfreq(m, 1 / SR)
            if kind == "road":   # low rumble with a little tyre hiss
                g = 1 / (1 + (f / 90) ** 2) + 0.05 / (1 + ((f - 1200) / 600) ** 2)
            elif kind == "falls":  # broad, steady rush of water
                g = (f > 150) / np.sqrt(np.maximum(f, 150) / 150) * (1 / (1 + (f / 6000) ** 2))
            elif kind == "wind":  # soft air, slowly breathing
                g = 1 / (1 + ((f - 380) / 260) ** 2)
            elif kind == "town":  # distant air and a low hum of a place
                g = 0.6 / (1 + ((f - 300) / 300) ** 2) + 0.2 / (1 + (f / 120) ** 2)
            else:
                return np.zeros(m)
            y = np.fft.irfft(X * g, m)
            y /= (np.sqrt((y ** 2).mean()) + 1e-9)
            if kind in ("wind", "town"):
                tt = np.arange(m) / SR
                y *= 0.65 + 0.35 * np.sin(2 * np.pi * 0.11 * tt + rng.uniform(0, 6)) ** 2
            return y

        levels = {"road": 0.06, "falls": 0.07, "wind": 0.05, "town": 0.035}
        for b in plan:
            kind = b.get("amb")
            if not kind: continue
            a = int(max(0, b["start"] - XFADE) * SR); m = int((b["secs"] + 2 * XFADE) * SR)
            y = shaped(kind, m) * levels[kind]
            fade = np.minimum(1, np.minimum(np.arange(m), m - np.arange(m)) / (0.5 * SR))
            out[a:a + m] += (y * fade)[: max(0, min(m, n - a))]
        import soundfile as sf
        p = os.path.join(self.work, "ambience.wav"); sf.write(p, out[: int(total * SR)].astype(np.float32), SR)
        return p

    def mix(self, version, plan, total, video_dir, dst):
        amb = self.ambience(plan, total)
        music = os.path.join(self.work, "music", self.s["music"]["file"])
        if not os.path.exists(music):
            os.makedirs(os.path.dirname(music), exist_ok=True)
            subprocess.run(["curl", "-sL", "-m", "120", "-o", music, self.s["music"]["url"]], check=True)
        mstart = self.s["music"].get("start", 0.0)
        inputs = ["-framerate", str(FPS), "-i", f"{video_dir}/%05d.jpg", "-ss", f"{mstart:.2f}", "-t", f"{total:.2f}", "-i", music, "-i", amb]
        filt = []
        if version == "a":
            # music sits low under the voice and dips a little more while she speaks (sidechain)
            filt.append(f"[1:a]aresample={SR},loudnorm=I=-27:TP=-8,afade=t=in:d=1.2,afade=t=out:st={total - 2.2:.2f}:d=2.2[mus]")
            vo = [b for b in plan if b.get("say")]
            for j, b in enumerate(vo):
                inputs += ["-i", os.path.join(self.work, "vo", b["key"] + ".wav")]
                ms = int(b["vo_at"] * 1000)
                filt.append(f"[{3 + j}:a]adelay={ms}|{ms}[v{j}]")
            filt.append("".join(f"[v{j}]" for j in range(len(vo))) + f"amix=inputs={len(vo)}:normalize=0,apad,atrim=0:{total:.2f},"
                        "highpass=f=70,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120,loudnorm=I=-16:TP=-3[vo]")
            filt.append("[vo]asplit=2[vo1][vosc]")
            filt.append("[mus][vosc]sidechaincompress=threshold=0.03:ratio=4:attack=40:release=500[musd]")
            filt.append("[2:a]volume=1.0[amb]")
            filt.append(f"[vo1][musd][amb]amix=inputs=3:normalize=0:duration=longest,atrim=0:{total:.2f}[a]")
        else:
            filt.append(f"[1:a]aresample={SR},loudnorm=I=-17:TP=-3,afade=t=in:d=0.8,afade=t=out:st={total - 2.2:.2f}:d=2.2[mus]")
            filt.append("[2:a]volume=1.4[amb]")
            filt.append(f"[mus][amb]amix=inputs=2:normalize=0:duration=longest,atrim=0:{total:.2f}[a]")
        subprocess.run(["ffmpeg", "-v", "error", "-y", *inputs, "-filter_complex", ";".join(filt), "-map", "0:v", "-map", "[a]",
                        "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-maxrate", "10M", "-bufsize", "20M", "-preset", "medium",
                        "-r", str(FPS), "-c:a", "aac", "-b:a", "192k", "-ar", str(SR), "-shortest", dst], check=True)
        return master(dst)

    def srt(self, plan, path):
        def ts(s):
            ms = int(round(s * 1000)); return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"
        rows = [(b["vo_at"], b["vo_at"] + b["vo_secs"], b["text"]) for b in plan if b.get("say")]
        open(path, "w").write("\n".join(f"{i}\n{ts(a)} --> {ts(z)}\n{t}\n" for i, (a, z, t) in enumerate(rows, 1)))

    def sheet(self, mp4s, path, every=2.0):
        """Contact sheet: a frame every `every` seconds of each version, side by side rows, time stamps on top."""
        rows = []
        for mp4 in mp4s:
            dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", mp4]))
            tmp = path + f".{os.path.basename(mp4)}.d"; os.makedirs(tmp, exist_ok=True)
            for f in os.listdir(tmp): os.remove(os.path.join(tmp, f))
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", mp4, "-vf", f"fps=1/{every},scale=216:384", f"{tmp}/%03d.jpg"], check=True)
            ims = [Image.open(os.path.join(tmp, f)).convert("RGB") for f in sorted(os.listdir(tmp))]
            row = Image.new("RGB", (len(ims) * 222, 420), (20, 20, 20)); d = ImageDraw.Draw(row)
            d.text((6, 4), os.path.basename(mp4) + f"  {dur:.1f}s", fill=WHITE, font=self.inter("Medium", 20))
            for j, im in enumerate(ims):
                row.paste(im, (j * 222, 32)); d.text((j * 222 + 4, 396), f"{j * every:.0f}s", fill=GOLD, font=self.inter("Medium", 18))
            rows.append(row)
            shutil.rmtree(tmp, ignore_errors=True)
        wmax = max(r.width for r in rows)
        out = Image.new("RGB", (wmax, sum(r.height for r in rows)), (20, 20, 20)); y = 0
        for r in rows: out.paste(r, (0, y)); y += r.height
        out.save(path, quality=88)
        return path

    def run(self, what=("a", "b")):
        plan, total = self.timeline()
        print(f"{self.s['slug']}: {total:.1f} s, {len(plan)} beats")
        json.dump([{k: v for k, v in b.items()} for b in plan], open(os.path.join(self.work, "plan.json"), "w"), indent=1, default=str)
        res = {}
        for v in what:
            frames = self.render(v, plan, total)
            dst = os.path.join(self.out, f"{self.s['slug']}_{v}.mp4")
            res[v] = {"file": dst, "master": self.mix(v, plan, total, frames, dst)}
            if v == "a": self.srt(plan, dst[:-4] + ".srt")
            res[v]["lufs_tp"] = loudness(dst)
            print(v, res[v])
        mp4s = [res[v]["file"] for v in what]
        res["sheet"] = self.sheet(mp4s, os.path.join(self.out, f"{self.s['slug']}_sheet.jpg"))
        json.dump(res, open(os.path.join(self.out, f"{self.s['slug']}_result.json"), "w"), indent=1, default=str)
        return res
