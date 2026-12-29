"""Thumbnail (1280x720), captions (.srt)."""
import film as F, cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont
O = "/tmp/claude-0/s/653606993107/scratchpad/bad-endings/"
im = Image.open(F.D + "img/thumb.jpg").convert("RGB").resize((1280, 720), Image.LANCZOS); a = np.asarray(im).astype(np.float32)
hsv = cv2.cvtColor(np.asarray(im), cv2.COLOR_RGB2HSV).astype(np.float32); hsv[..., 1] *= 1.08; hsv[..., 2] *= 1.07; im = Image.fromarray(cv2.cvtColor(hsv.clip(0, 255).astype(np.uint8), cv2.COLOR_HSV2RGB))
d = ImageDraw.Draw(im); T = ["LIVE", "FOREVER?"]
for t, y, w in ((T[0], 34, 300), (T[1], 250, 440)):
    z = 40
    while ImageFont.truetype(F.BB, z).getlength(t) < w: z += 2
    f = ImageFont.truetype(F.BB, z); b = d.textbbox((0, 0), t, font=f); d.text((40 - b[0], y - b[1]), t, font=f, fill=(255, 214, 84) if t == "FOREVER?" else (255, 255, 255), stroke_width=12, stroke_fill=(22, 6, 18)); print(t, z, b)
im.save(O + "thumbnail.jpg", quality=93); p = Image.new("RGB", (900, 420), "white"); p.paste(im.resize((640, 360)), (0, 0)); p.paste(im.resize((160, 90), Image.LANCZOS), (690, 40)); p.save(F.D + "x.jpg")
ts = lambda x: f"{int(x // 3600):02d}:{int(x // 60) % 60:02d}:{int(x) % 60:02d},{int(round(x % 1 * 1000)) % 1000:03d}"
L = F.VO["lines"]; open(O + "bad-endings-1-qin-shi-huang.srt", "w").write("\n".join(f"{i + 1}\n{ts(l['start'])} --> {ts(min(l['end'] + .25, L[i + 1]['start'] - .02 if i + 1 < len(L) else 99))}\n{l['text']}\n" for i, l in enumerate(L)))
