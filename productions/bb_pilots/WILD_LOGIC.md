# Wild Logic: making an episode

The Black Box Files YouTube channel runs **Wild Logic**: animal "why" Shorts (50-60 s, 1080x1920) with a crystal-clear,
step-by-step explanation. Chosen by Jarne on 23 Dec 2026 after the v2 proof ("begin maar met zo video's te uploaden op de
blackbox, om te zien hoe dat loopt; we geven het 3 weken"): a test until 14 Jan 2027. Episode 1 is the approved proof
(`wild_logic_v2.py`, ported to `episodes/wl01_crows.json`).

One episode = one JSON file in `episodes/` + one command. The engine is `wildlogic_ep.py` (it draws everything in the
look of the v2 proof with `kit.py`; Kokoro voice, What If sound mix).

```
cd productions/bb_pilots
python3 wildlogic_ep.py episodes/wl02_<slug>.json check     # rules only, free: fix every line it prints
python3 wildlogic_ep.py episodes/wl02_<slug>.json images    # reused stills download, new ones are made (Grok, one at a time)
python3 wildlogic_ep.py episodes/wl02_<slug>.json timing    # voice only: prints each line's time; must be 50-60 s, hook <= 3.5 s
python3 wildlogic_ep.py episodes/wl02_<slug>.json render    # out/wild_logic_02_<slug>.mp4, _sheet.jpg, captions/<name>.srt
python3 wildlogic_ep.py episodes/wl02_<slug>.json publish   # Brain library + upload kit (youtube_kits.json + youtube_kits.py)
```

`publish` never uploads to YouTube. The library row goes through the autopost (`video_autopost`, videoCheck + the
`autonomy` toggle for black-box-files); Claude still looks at the sheet and a few frames before the video counts as checked
(CLAUDE.md "Autonomy widened" (c)). `render` refuses a Short outside 50-60 s, a hook over 3.5 s, wrong size, loudness
outside -15..-13 LUFS or true peak above -1 dBTP, and re-encodes until the file fits the 46 MB upload limit.

Needs: the Kokoro TTS venv at `/tmp/claude-0/tts` (as for What If), ffmpeg, Inter (`fonts-inter`), Python with Pillow +
numpy. Fraunces is in `fonts/`. Music comes from Mixkit by id (`"music": 871`, Mixkit Stock Music Free License).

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

- One idea per sentence (max 18 words), each sentence its own line and caption. Cause, then effect, in plain words.
- Every term gets a **definition** card before it is used again (`definition`: TERM, 2-3 short rows, what it is for).
- The mechanism as a **numbered step diagram** (`steps`, 3-5 steps), one line per step: "One. ...", "Two. ...".
- One **everyday analogy** (`analogy` field + a line that says it; the `chat` card fits most, or a `compare`).
- A **number graphic** where a number matters (`bars`: label, value 0-1, big text, small text).
- The **why** as a cause -> effect chain (`chain`, 3 boxes).
- The key point **repeated once at the end** over the full step diagram (`["dia", "steps", "recap"]` + `banner`).
- Last line exactly: `What animal should I explain next?` (the engine adds "SUBSCRIBE: A NEW ANIMAL EVERY DAY" on screen).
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
| `voice`, `speed`, `music` | default `am_fenrir`, `1.0`, Mixkit `871` |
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
- Description: the explanation in plain text, `Sources: ...` (every fact's sources), `Wild Logic, episode n. What animal
  should I explain next? Subscribe for a new animal every day.`, then **exactly 3 hashtags**. No placeholders.
- Avoid "survived"/"survivor" in title and description (videoCheck's Black Box rule; "survives" is fine).
- Captions: `captions/wild_logic_NN_slug.srt` (the caption text per sentence, exact timing from the voice clips).
- The library note carries the hook log, the full script, every fact with its sources and the tech numbers; videoCheck's
  model compares the kit against it, so a number in the description that is not in a fact fails the check.

## Nightly job (one Short a night)

1. Pick a topic by the rules above; research it (2 sources per fact) and write `episodes/wlNN_<slug>.json`.
2. `check` until clean, then `images`, `timing` (adjust lines to 50-60 s), `render`.
3. Look at `out/<name>_sheet.jpg` and a few frames (text readable, nothing cut off, the diagram matches the line).
4. `publish`, then commit the episode file, `stills.json`, the captions and `youtube_kits.json`.
