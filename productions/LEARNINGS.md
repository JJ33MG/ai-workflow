# What the numbers teach us (read before making any video)

Jarne, 7 Dec: "Pas de volgende video's altijd aan de cijfers aan." Every production run reads this file first, looks at
the latest numbers (`GET https://ai-workflow-production-4c95.up.railway.app/api/youtube/stats`: views, growth, and per
video `avgSeconds` / `avgPercent` from YouTube Analytics, which lag 1-2 days) and adds what it learns here, with the
numbers and the date. Rules below beat habit; facts and honesty rules (CLAUDE.md, official sources) beat everything.

## All channels

- **The first second decides.** A Short opens on a concrete, tense image and sentence: a fact that puts people on the
  edge of their seat. No calm scene-setting, no logo, no "at night…" build-up.
  - 7 Dec: "Both engines stopped over the Atlantic." 158% watched (people rewatch); "All four engines stopped. At
    night. Over the ocean." 8% watched: almost everyone swiped away.
- **Title = the hook, not the label.** Lead with the situation that makes you want to know more. No episode numbers in
  the title (they suggest you need earlier episodes); series name and number go in the description.
- **Thumbnail (long videos) = style B** (`productions/blackbox/thumbs_v2.py`, chosen by Jarne 7 Dec): one huge number
  or short fact that adds to the title instead of repeating it, one word, one short line, small drawing. Never give the
  ending away on the thumbnail (no "everyone survived").
- **Description:** first line is the hook again in other words; chapters for long videos (`CHAPTERS_ONLY=1`); exactly 3
  hashtags at the end (they show above the title).
- **Shorts send viewers to the long video:** keep "Full story on the channel." in a Short's description; the Brain
  swaps in the real link (`fullStoryLink`).

## The Black Box Files

- Shorts carry the channel (7 Dec: 335, 117, 36 views) while long videos stay low (1-17). Every episode gets at least
  one Short cut from its single most dramatic moment, starting in the middle of it.
- Hashtags: `#aviation #aviationsafety #<airline>`.

## The Sticks

- Recognisable moments from real family life hold people: "The First Sleepover" 60% watched, "Mum Can't Sleep" most
  views; generic everyday ones less ("What's for Dinner?" 22%). Pick moments every parent or child has lived.
- Finn's delivery must sound like a real child talking: short sentences, a pause where a kid thinks, now and then
  "um", the stress on the word that matters, speed changes per line. Same voice (Jarne, 7 Dec: keep the voice for now).
- Titles: hook first, e.g. "Dad lost his job. Only the 6-year-old said it."

## RoamGem

- (To fill in once Analytics has numbers for the reels; 7 Dec: the Alps intro, 33 s, got 230 views in its first day.)

## clipzss

- (To fill in: which campaigns and openings get views. 7 Dec: first clips 66-174 views in a day.)
