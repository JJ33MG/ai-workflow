"""Build The Sticks: Tiny Town into one self-contained build/index.html (fonts and scripts inlined, no network at
runtime), the file the dashboard's Games page plays. Usage: python3 build.py"""
import base64, pathlib, re

here = pathlib.Path(__file__).parent
html = (here / "index.html").read_text()

def font(m):
    data = base64.b64encode((here / m.group(1)).read_bytes()).decode()
    return f"url(data:font/woff2;base64,{data})"

html = re.sub(r"url\((fonts/[^)]+\.woff2)\)", font, html)

def script(m):
    code = (here / m.group(1)).read_text()
    assert "</script" not in code
    return f"<script>\n{code}\n</script>"

html = re.sub(r'<script src="(src/[^"]+\.js)"></script>', script, html)
assert "src=\"src/" not in html and "fonts/" not in html
assert not re.search(r"https?://(?!www\.w3\.org)", html), "no network at runtime"
(here / "build").mkdir(exist_ok=True)
(here / "build/index.html").write_text(html)
(here / "build/CREDITS.txt").write_text(
    "The Sticks: Tiny Town. Code, drawings and sounds made for this game (drawn on canvas, sounds synthesised live with WebAudio).\n"
    "Font: Fredoka (SIL Open Font License 1.1), via Fontsource. No other third-party code or assets.\n")
print("build/index.html", len(html) // 1024, "KB")
