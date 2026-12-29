# Wild Logic: making an episode

The Black Box Files YouTube channel runs **Wild Logic**: animal "why" Shorts (45-60 s, aim 45-55 s, 1080x1920) with a crystal-clear,
step-by-step explanation. Chosen by Jarne on 23 Dec 2026 after the v2 proof ("begin maar met zo video's te uploaden op de
blackbox, om te zien hoe dat loopt; we geven het 3 weken"): a test until 14 Jan 2027. Episode 1 is the approved proof
(`wild_logic_v2.py`, ported to `episodes/wl01_crows.json`).

One episode = one JSON file in `episodes/` + one command. The engine is `wildlogic_ep.py` (it draws everything in the
look of the v2 proof with `kit.py`; Kokoro voice, What If sound mix).

```
cd productions/bb_pilots
python3 wildlogic_ep.py episodes/wl02_<slug>.json check     # rules only, free: fix every line it prints
python3 wildlogic_ep.py episodes/wl02_<slug>.json images    # reused stills download, new ones are made (Grok, one at a time)
python3 wildlogic_ep.py episodes/wl02_<slug>.json timing    # voice only: prints each line's time; must be 45-60 s, hook <= 3.5 s, <= 2.6 words/s
python3 wildlogic_ep.py episodes/wl02_<slug>.json render    # out/wild_logic_02_<slug>.mp4, _sheet.jpg, captions/<name>.srt
python3 wildlogic_ep.py episodes/wl02_<slug>.json publish   # Brain library + upload kit (youtube_kits.json + youtube_kits.py)
python3 wildlogic_ep.py episodes/wl02_<slug>.json republish # a remake: the old row leaves the library with its planned slot, the new one is published
```

`publish` never uploads to YouTube. The library row goes through the autopost (`video_autopost`, videoCheck + the
`autonomy` toggle for black-box-files); Claude still looks at the sheet and a few frames before the video counts as checked
(CLAUDE.md "Autonomy widened" (c)). `render` refuses a Short outside 45-60 s, a narrator Short faster than 2.6 words/s, a hook over 3.5 s, wrong size, loudness
outside -15..-13 LUFS or true peak above -1 dBTP, and re-encodes until the file fits the 46 MB upload limit.

Needs: the Kokoro TTS venv at `/tmp/claude-0/tts` (as for What If), ffmpeg, Inter (`fonts-inter`), Python with Pillow +
numpy. Fraunces is in `fonts/`. Music comes from Mixkit by id (`"music": 871`, Mixkit Stock Music Free License).

## The animal tells its own story (Jarne, 24 Dec)

Jarne: "voor de dierenverhalen, zou het niet beter zijn dat we een stem hebben die past bij het dier, dat het zogezegd
het dier is dat uitlegt, de fun fact over zichzelf; dat kan sowieso een grappige stem zijn, altijd een ander stemmetje,
zodat de mensen intrigued zijn; en met bepaalde accenten voor de ene en de andere, te zien waar ze vandaan komen".

- Every episode has a `narrator` {voice, pitch, speed, accentNote}: the animal speaks in the **first person** ("I", "we",
  "my flock"), with its own slightly funny voice and an accent that fits where it lives. A new animal gets a voice of its
  own: never the same voice + pitch as the previous episode.
- The hook may be a striking first-person line ("Hey. Yeah, you. I remember your face."). One or two dry jokes in
  character are welcome ("Rude.", "Ghastly things."), never at the cost of a step.
- All clarity rules below stay exactly the same (one idea per sentence, definition card, step diagram, analogy, number
  graphic, why-chain, recap); the facts and their 2 sources do not change. Steps may stay third person ("One. The masked
  man catches seven crows."). `check` wants at least 40% of the other lines in the first person and the animal speaking
  as itself within the first 3 lines.
- Last line: `Which animal should talk next?` (instead of "What animal should I explain next?").
- **Clear before funny** (Jarne, 24 Dec, on the first crow remake in am_puck pitched 1.12: "de kraai-video ... mag nog
  versimpeld uitgelegd worden; als hij praat, klinkt het onduidelijk"): **no pitch shift above 1.03, speed <= 1.0,
  clarity before character; sentences <= 10 words.** Pick the clearest voice of the accent, not the funniest; the
  character comes from the wording ("Hey. Yeah, you.", "Rude.", "Ghastly things."), never from pitch. Fewer facts: the
  core story only (who did what -> what the animal did -> how it spread -> why it helps), no side numbers. A short pause
  after each step (`pause` on a line, seconds after it; default 0.16, steps 0.5-0.6). At most 2.6 words per second over
  the whole Short. `check` enforces pitch, speed and the 10 words, `render` the pace; the zebra file is `legacy`
  (made before this rule: speed 1.15, lines up to 12 words; Jarne understood it fine, it stays the reference voice).
- Choosing the voice: render the same 2-4 lines (or the whole script) with each candidate at pitch 1.0 and compare how
  many words a speech recogniser gets back, clean and with noise added (24 Dec: pocketsphinx, whose English model ships
  in its pip wheel; no Whisper model is reachable here). For the crow: am_puck 1.12/1.05 kept 58% clean and 13% with
  noise; am_liam 0.9 84% and 56%; am_adam 82%/55%, am_eric 86%/44%, am_michael 76%/30%, am_fenrir 78%/40%.
- Voice: Kokoro with `lang="en-us"` (English words); the voice gives the accent. Pitch 1.0 (at most 1.03; the engine
  still refuses outside 0.85-1.2), speed 0.85-1.0 (legacy files up to 1.15). `render` checks every voice line: with a local Whisper model (`WHISPER_MODEL` =
  a faster-whisper folder) it transcribes each line back and needs >= 80% of the words; without one (Hugging Face is not
  reachable here) a proxy: 3.0-7.0 syllables/s and no gap over 0.75 s inside a line. Listen to the hook yourself.
- Kokoro has no African, Australian, Arabic or Russian English voice: pick the nearest fun voice and say so in
  `accentNote` (e.g. the zebra is a British "safari documentary" gentleman).

| where the animal lives | voices (Kokoro) | pitch for character | used |
| --- | --- | --- | --- |
| where the animal lives | voices (Kokoro), clearest first | pitch / speed | used |
| --- | --- | --- | --- |
| North America | am_liam, am_adam, am_eric, am_michael, am_fenrir, af_heart, af_bella, af_nicole | 1.0 / 0.9 | WL1 crow (remake 24 Dec): am_liam 1.0, speed 0.9. Not am_puck pitched 1.12: unclear (Jarne). WL7 opossum: af_heart 1.0, speed 0.9 |
| Britain / Europe default, Africa (safari narrator), Australia (nearest) | bm_lewis, bm_george, bm_daniel, bm_fable, bf_emma, bf_alice | 1.0 / 0.9-1.0 | WL2 zebra: bm_lewis 1.0, speed 1.15 (legacy; the clarity reference) |
| Spain, Mexico, South America (Spanish) | em_alex, ef_dora | 1.0 / 0.9-1.0 | (lynx sample) |
| France | ff_siwis | 1.0 / 0.9-1.0 | (frog sample) |
| Italy, the Alps | im_nicola, if_sara | 1.0 / 0.9-1.0 | WL5 ibex: im_nicola 1.0, speed 0.9 (marmot sample) |
| Brazil, the Amazon | pm_alex, pf_dora | 1.0 / 0.9-1.0 | WL6 toucan: pm_alex 1.0, speed 0.9 |
| India | hm_omega, hm_psi, hf_alpha, hf_beta | 1.0 / 0.9-1.0 | |
| Japan | jm_kumo, jf_alpha, jf_nezumi | 1.0 / 0.9-1.0 | (macaque sample) |
| China | zm_yunjian, zm_yunxi, zf_xiaoxiao, zf_xiaoyi | 1.0 / 0.9-1.0 | |

No pitch for character any more: a big or slow animal gets a deeper voice of its accent, a small quick one a lighter
voice, both at pitch 1.0 (at most 1.03). Samples Jarne heard on 24 Dec: crow am_puck 1.12 (then judged unclear), zebra
bm_lewis, lynx Spanish, marmot Italian, macaque Japanese, toucan Brazilian, frog French; a sample at a pitch above 1.03
has to be rendered again at 1.0 before an episode uses it.

## Topic rules

1. **True and checkable.** Every claim in the script is a fact in `facts` with **2 different sources** (a paper, a
   university or museum page, a serious science outlet; never a content farm or another Short). Numbers exactly as the
   sources give them, rounded honestly ("about 2 in 3"). No "scientists say" without a named study.
2. **An animal behaviour with a clear "why".** The answer is a mechanism you can draw in 3-5 steps (how it works) and a
   cause -> effect chain (why it helps the animal). Not just a fun fact list.
3. **A strong hook.** A concrete, surprising moment or fact that raises a question in the first 1-3 seconds, with the
   strongest picture. Write 5 candidates in `hooks`; the first is the one used and line 1 of the script is its start.
4. **One topic per Short, never repeated.** Check `episodes/` before choosing. Good shape: an experiment or field moment
   (who, where, when) -> the question -> the mechanism -> the number -> the why.
5. **Safe for the channel.** No gore, no animals hurt on screen, no advice that could harm people or pets.

## Clear explanation (CLAUDE.md, Jarne 23 Dec: "het moet heel duidelijk worden uitgelegd")

A 12-year-old must get it on first watch. The checker enforces the shape; the writing is on you:

- One idea per sentence (max 10 words with a narrator; old third-person files 18), each sentence its own line and caption. Cause, then effect, in plain words.
- Every term gets a **definition** card before it is used again (`definition`: TERM, 2-3 short rows, what it is for).
- The mechanism as a **numbered step diagram** (`steps`, 3-5 steps), one line per step: "One. ...", "Two. ...".
- One **everyday analogy** (`analogy` field + a line that says it; the `chat` card fits most, or a `compare`).
- A **number graphic** where a number matters (`bars`: label, value 0-1, big text, small text).
- The **why** as a cause -> effect chain (`chain`, 3 boxes).
- The key point **repeated once at the end** over the full step diagram (`["dia", "steps", "recap"]` + `banner`).
- Last line exactly: `Which animal should talk next?` with a narrator (old third-person files: `What animal should I explain
  next?`); the engine adds "SUBSCRIBE: A NEW ANIMAL EVERY DAY" on screen.
- A new picture or graphic every 2-3 s; `tag` puts a big number on screen for a key line (e.g. "7 CROWS").

## The episode file

See `episodes/wl01_crows.json` for a complete example. Fields:

| field | what |
| --- | --- |
| `n`, `slug`, `title` | episode number, file slug, library title ("Wild Logic n: title (m:ss)" is made from it) |
| `checked` | date the facts were checked |
| `hooks` | 5 hook candidates, the picked one first (the hook log goes into the library note) |
| `ytTitle` | the YouTube title: the hook question or strongest title, ending in ` #shorts` (max 100 characters) |
| `description` | the YouTube description body: hook, the steps, the number, the why. No `#` in it |
| `hashtags` | exactly 3, e.g. `["animals", "science", "octopus"]` (added at the end with the sources and the subscribe line) |
| `tags` | YouTube tags, comma separated |
| `facts` | `[{text, sources: [two or more]}]`; the sources also go into the description |
| `analogy` | the everyday analogy in words |
| `narrator` | `{voice, pitch, speed, accentNote}`: the animal's own voice (see the table above); sets voice/speed/pitch |
| `voice`, `speed`, `music` | only without `narrator` (old files): default `am_fenrir`, `1.0`; Mixkit `871` |
| `backdrop` | the still blurred behind the diagrams |
| `images` | NEW stills only: `{name: prompt}` (prompt without style: the painted style is added). Max 12 |
| `icons` | `{key: [still, [x0, y0, x1, y1]]}` round crops used in diagrams (box optional: centre crop) |
| `diagrams` | `{name: {type, ...}}`: `compare` {header, items[{icon, label, color, sub}]}, `definition` {term, rows, result, bg}, `steps` {header, recapHeader, banner, steps[{icon, label}]}, `chat` {header, title, messages[{text, side, icon}]}, `bars` {header, bars[{label, value, big, small}]}, `chain` {header, boxes[[big, small, color]]} |
| `lines` | `[{say, cap, shots, tag}]`: `say` is spoken, `cap` is the caption (`*gold words*`), `shots` = `["img", still, {move: in/out/up/down/left/right, focus: [x, y], flash, shake}]` or `["dia", diagram, arg]` |

### Stills: reuse first, at most ~12 new per Short

`stills.json` lists every still ever made (name, URL on our storage, prompt). Reuse any that fits (a crow on a wire, a
forest at dawn, a researcher with a notebook); `images` holds only new ones. Each new still is one request to
`POST /api/imagine/image` (n = 1, 9:16, ~2 US cents), **one at a time**, with the daily Imagine cap of $2.50 shared by all
channels (`GET /api/imagine/spend`): when it is reached, `images` stops and the episode waits a day. Name stills
`wlNN_<what>` so they stay findable. Never ask for text in a picture: every letter on screen is ours.

## Upload kit rules (checked by `check` and by `src/lib/videoCheck.ts`)

- `ytTitle` ends with ` #shorts`; library title `Wild Logic n: <title> (m:ss)` (the kit matches on `Wild Logic n:`).
- Description: the explanation in plain text, `Sources: ...` (every fact's sources), `Wild Logic, episode n. Which animal
  should talk next? Subscribe for a new animal every day.`, then **exactly 3 hashtags**. No placeholders.
- Avoid "survived"/"survivor" in title and description (videoCheck's Black Box rule; "survives" is fine).
- Captions: `captions/wild_logic_NN_slug.srt` (the caption text per sentence, exact timing from the voice clips).
- The library note carries the hook log, the full script, every fact with its sources and the tech numbers; videoCheck's
  model compares the kit against it, so a number in the description that is not in a fact fails the check.

## Nightly job (one Short a night)

1. Pick a topic by the rules above; research it (2 sources per fact) and write `episodes/wlNN_<slug>.json`.
2. `check` until clean, then `images`, `timing` (adjust lines to 45-60 s, aim 45-55 s, <= 2.6 words/s), `render`.
3. Look at `out/<name>_sheet.jpg` and a few frames (text readable, nothing cut off, the diagram matches the line).
4. `publish`, then commit the episode file, `stills.json`, the captions and `youtube_kits.json`.
