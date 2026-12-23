"""Pilot 2 "Wild Logic" (Black Box theme pilot, 23 Dec 2026): an animal "why" story told from the animal's side, backed
by a real study, answer saved for the end. Own painted storybook look (Grok Imagine stills, animated locally).

Title / hook (picked): "Scientists caught seven crows while wearing this mask. Years later, crows that were never
caught... still screamed at it."
Hook candidates (CLAUDE.md "Hook first"):
  1. Scientists caught seven crows while wearing this mask. Years later, crows that were never caught still screamed at it.  <- picked
  2. You are a crow. And you never forget a face.
  3. Why do crows hold a grudge against one human face?
  4. Seven crows were caught once. The whole city's crows remembered.
  5. This mask made a whole campus of crows furious, for seventeen years.
YouTube title: "Why Crows Never Forget Your Face"

Facts (two sources each, checked 23 Dec 2026 by web search):
- Early 2006, John Marzluff's team (University of Washington, Seattle) wore a rubber caveman mask while trapping and
  banding seven crows on campus (AAAS member spotlight "Scientist John Marzluff knows fears crow"; Audubon "Meet the Bird
  Brainiacs: American Crow" 2016; dawn.com/AFP; scienceblog "crows caveman mask memory 17 years").
- A neutral mask (a Dick Cheney mask) was ignored; the caveman mask was scolded and mobbed, by crows that were never
  caught too (Audubon; NPR 2019/2020; Marzluff et al. 2010, Animal Behaviour, "Lasting recognition of threatening people by
  wild American crows": recognition lasted at least 2.7 years).
- Share of crows scolding the mask: ~30% after 1.25 years, ~66% after almost 3 years (CBC 2010 report of the paper;
  UW / scienceblog coverage). -> "two out of three".
- Crows learn dangerous faces socially, from parents and flock (Cornell, Marzluff & Pecoraro 2012, Proc. R. Soc. B
  "Social learning spreads knowledge about dangerous humans among American crows"; Audubon: most scolding birds were not
  born at the time).
- September 2023 walk in the mask: no crow scolded; it took about 17 years to fade (scienceblog "crows caveman mask memory
  17 years"; Scholastic Science World "Angry birds" 2025).
"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import render

SPEC = {
    "name": "wild_logic", "series": "Wild Logic", "voice": "af_heart", "speed": 1.0,
    "music": os.path.join(os.path.dirname(os.path.abspath(__file__)), "work", "music", "m871.mp3"),
    "lines": [
        {"text": "Scientists caught seven crows while wearing this mask. Years later, crows that were never caught... still screamed at it.",
         "shots": [("wl01_mask", {"move": "in", "focus": (0.45, 0.5)})], "tag": "7 CROWS"},
        {"text": "Seattle, two thousand and six. You're a crow on the University of Washington campus.",
         "shots": [("wl03_campus", {"move": "right"}), ("wl02_eye", {"move": "in"})], "tag": "2006"},
        {"text": "A figure with a rubbery caveman face fires a net. Seven of your flock are caught, banded, and let go.",
         "shots": [("wl04_net", {"move": "in", "flash": 1, "shake": 0.6}), ("wl05_band", {"move": "out"})]},
        {"text": "Nobody is hurt. But you saw that face.",
         "shots": [("wl02_eye", {"move": "in", "focus": (0.5, 0.35)})]},
        {"text": "Later, a man walks past in a different mask. You ignore him.",
         "shots": [("wl06_neutral", {"move": "up"})]},
        {"text": "Then the caveman comes back... and the whole flock explodes. Scolding. Diving. Following him across campus.",
         "shots": [("wl01_mask", {"move": "in"}), ("wl07_mob", {"move": "in", "flash": 1, "shake": 1.0})]},
        {"text": "Within about three years, two out of three crows that saw the mask joined in. Most of them were never caught.",
         "shots": [("wl09_wires", {"move": "down"})], "tag": "2 IN 3 CROWS"},
        {"text": "Why? For a crow, one dangerous human is a real threat. Young crows watch their parents and flock mob that face, and they learn it for good. A warning, passed on.",
         "shots": [("wl08_chick", {"move": "in"}), ("wl02_eye", {"move": "out"})]},
        {"text": "The grudge lasted. Researchers kept walking in that mask for seventeen years before the scolding finally faded.",
         "shots": [("wl10_late", {"move": "in"})], "tag": "17 YEARS"},
        {"text": "What animal should I explain next?",
         "shots": [("wl01_mask", {"move": "out"})]},
    ],
}

if __name__ == "__main__":
    print(render(SPEC))
