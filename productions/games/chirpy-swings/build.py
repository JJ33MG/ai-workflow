"""Build the CrazyGames package: one self-contained index.html (fonts inlined, no network), CG flag on
(nothing saved, best score for the session only), plus CREDITS.txt, zipped as chirpy-swings.zip. Usage: python3 build.py"""
import base64, re, zipfile, pathlib
here = pathlib.Path(__file__).parent
src = (here / "index.html").read_text()
FS = "/tmp/claude-0/fs/"
faces = ""
for fam, d, w in [("Baloo 2", "fontsource-baloo-2-5.3.1/package/files/baloo-2", 600), ("Baloo 2", "fontsource-baloo-2-5.3.1/package/files/baloo-2", 800),
                  ("Nunito", "fontsource-nunito-5.3.1/package/files/nunito", 600), ("Nunito", "fontsource-nunito-5.3.1/package/files/nunito", 800)]:
    b = base64.b64encode(open(f"{FS}{d}-latin-{w}-normal.woff2", "rb").read()).decode()
    faces += f"@font-face{{font-family:'{fam}';font-weight:{w};font-style:normal;font-display:swap;src:url(data:font/woff2;base64,{b}) format('woff2')}}\n"
title = re.search(r"<title>.*?</title>", src).group(0)
body = re.sub(r"<title>.*?</title>\n", "", src)
body = re.sub(r'<meta name="claude:[^>]*>\n', "", body)
body = re.sub(r'<link rel="preconnect"[^>]*>\n', "", body)
body = re.sub(r'<link rel="stylesheet" href="https://fonts.googleapis.com[^>]*>\n', "", body)
assert body.count("const CG = false;") == 1
body = body.replace("const CG = false;", "const CG = true;")
assert "googleapis" not in body and "http" not in body.replace("http://www.w3.org", "")
i = body.index("<style>") + len("<style>")
body = body[:i] + "\n" + faces + body[i:]
j = body.index("</style>") + len("</style>")
out = ('<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
       + title + "\n" + body[:j] + "\n</head>\n<body>\n" + body[j:] + "\n</body>\n</html>\n")
(here / "build").mkdir(exist_ok=True)
(here / "build/index.html").write_text(out)
(here / "build/CREDITS.txt").write_text("Chirpy Swings: code, drawings and sounds made for this game (sounds are synthesised live with WebAudio).\nFonts: Baloo 2 and Nunito (SIL Open Font License 1.1), via Fontsource.\nNo other third-party code or assets.\n")
with zipfile.ZipFile(here / "chirpy-swings.zip", "w", zipfile.ZIP_DEFLATED) as z:
    z.write(here / "build/index.html", "index.html"); z.write(here / "build/CREDITS.txt", "CREDITS.txt")
print("index.html", len(out) // 1024, "KB; zip", (here / "chirpy-swings.zip").stat().st_size // 1024, "KB")
