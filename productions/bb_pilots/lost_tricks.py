"""Pilot 1 "Lost Tricks" (Black Box theme pilot, 23 Dec 2026): one true, strange old practice told as a small story,
with the real science saved for the end. Own painted storybook look (Grok Imagine stills, animated locally).

Title / hook (picked): "This glass weighs as much as two cars. And it's floating... on liquid metal."
Hook candidates (CLAUDE.md "Hook first"):
  1. This glass weighs as much as two cars. And it's floating... on liquid metal.   <- picked (concrete, visual, a question)
  2. Lighthouse keepers spun tonnes of glass with one hand. The secret was poison.
  3. Why did lighthouses keep a bath of mercury at the very top?
  4. Every night, a keeper climbed up to a pool of poison. On purpose.
  5. The brightest lights at sea floated on liquid metal.
YouTube title: "Why Lighthouse Lenses Floated on Liquid Metal"

Facts (each from two sources, checked 23 Dec 2026 by web search):
- Large rotating lighthouse lenses were floated on a bath of mercury from the 1890s (tested in France, La Teignouse 1892 /
  Cape La Heve 1893; Scotland 1898). uslhs.org "Lens Rotation"; arhfoundation.org "history of rotating light mechanisms";
  pharology rotation page.
- Lens weights: "up to two and a half tonnes" (chinookobserver.com) and "a 4,100-kg lens floating on mercury" (stle.org,
  TLT April 2015) -> "as much as two cars" (2.5-4 t).
- Before mercury, friction and weak clockwork gave ~1 revolution in 8 minutes (uslhs.org lens rotation); with the float, a
  clockwork driven by a falling weight that the keeper wound by hand turned it (uslhs.org rotation clockworks,
  staugustinelighthouse.org clockwork mechanism).
- Mercury density 13.5 g/cm3 = 13.5x water (standard physics).
- Keepers cleaned/strained the mercury and were exposed to its vapour; a 1988 study measured mercury in a B.C. lighthouse's
  air (PubMed 3338435; ATSDR Split Rock Lighthouse health assessment 2009; hakaimagazine "The Dark Side of Lighthouses").
  Claim kept modest: exposure, not "madness" (the madness link is not proven).
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import render

SPEC = {
    "name": "lost_tricks", "series": "Lost Tricks", "voice": "af_heart", "speed": 1.0,
    "music": os.path.join(os.path.dirname(os.path.abspath(__file__)), "work", "music", "m127.mp3"),
    "lines": [
        {"text": "This glass weighs as much as two cars. And it's floating... on liquid metal.",
         "shots": [("lt01_lens", {"move": "in", "rays": (0.5, 0.52)})], "tag": "≈ 3 TONNES"},
        {"text": "France, the eighteen-nineties. A storm is coming, and the keeper climbs his tower.",
         "shots": [("lt02_storm", {"move": "in", "rain": 1, "focus": (0.55, 0.3)}), ("lt03_keeper", {"move": "up"})], "tag": "1890s"},
        {"text": "Out at sea, ships need to know which lighthouse they're looking at. So every light flashes its own pattern... and the huge lens has to turn.",
         "shots": [("lt04_ship", {"move": "left", "rain": 1}), ("lt01_lens", {"move": "out", "rays": (0.5, 0.52)})]},
        {"text": "But on rollers and gears, tonnes of glass barely moved. Some lenses took eight minutes for a single turn.",
         "shots": [("lt05_gears", {"move": "in", "shake": 0.4})], "tag": "1 TURN = 8 MIN"},
        {"text": "So engineers tried something strange. They set the whole lens on a float... in a ring of liquid mercury.",
         "shots": [("lt06_trough", {"move": "in", "shimmer": 1}), ("lt07_mercury", {"move": "down", "shimmer": 1})]},
        {"text": "Now a falling weight, wound up by hand like a grandfather clock, could spin it many times faster.",
         "shots": [("lt08_clockwork", {"move": "down"}), ("lt02_storm", {"move": "out", "rain": 1})]},
        {"text": "Why mercury? It's thirteen and a half times denser than water. It pushes up so hard that a thin ring of it holds tonnes of glass, with almost no friction.",
         "shots": [("lt07_mercury", {"move": "in", "shimmer": 1}), ("lt06_trough", {"move": "out", "shimmer": 1})], "tag": "13.5× DENSER THAN WATER"},
        {"text": "The catch? Keepers cleaned that mercury by hand... and breathed its vapour, night after night.",
         "shots": [("lt09_vapour", {"move": "in", "vapour": 1})]},
        {"text": "Today, small electric lamps do the job. Which lost trick should I tell you next?",
         "shots": [("lt10_led", {"move": "out"})]},
    ],
}

if __name__ == "__main__":
    print(render(SPEC))
