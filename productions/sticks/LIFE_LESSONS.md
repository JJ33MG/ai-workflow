# The Sticks: life lessons (season 3)

Jarne, 29 Dec 2026: better-dressed stick figures, text bars on top, slightly 3D, better arms; and life lessons in a family
instead of a family story line. Anyone may be the one who gets it wrong: Mum, Dad, the child, Grandma, the dog.
Approved by Jarne on 29 Dec 2026 ("this is the style I want"). Made: `s3e1_sorry.py` (Mum, the spoon), `s3e2_potato.py` (Dad, the drawing),
`s3e3_watch.py` (Finn, Grandpa's watch), `s3e4_homework.py` (Biscuit, and Finn's old fibs), `s3e5_goal.py` (Mum, the filmed goal),
`s3e6_cheat.py` (Dad, the paper crown), `s3e7_hate.py` (Finn, the crusts).

## Format
1. **35-55 seconds**, 1080x1920, 30 fps, 10-13 shots.
2. **One lesson, one small moment, one object.** The object carries the feeling (a spoon, a phone, a drawing) and comes back
   at the end with its meaning turned round.
3. **Somebody we love gets it wrong**, for a reason the viewer sees and the child does not. Nobody is a villain.
4. **Hook in the first second**: the event, as a concrete line in Finn's words. Write five, pick one, use it as the title.
   No title card, no logo (LEARNINGS.md: Shorts without a card had a median of 691 views, with one 57).
5. **Show, then say it once.** The lesson is one plain line of a child, never advice ("I didn't know grown-ups say sorry too").
   After that line no more explaining: a small joke ends it.
6. **Mirror ending**: the last shot repeats the first with the roles swapped. It makes the viewer smile and the loop natural.
7. Lines of at most 8 words, with real pauses. At least two shots without words.
8. No laugh track and no music (as in the earlier seasons); rain, metal, footsteps, shaped noise.
9. Our own family, our own stories. Never another channel's characters, script, layout or music.

## Style bible (kit2.py, sets2.py)
- **Figure**: round shaded head, black limbs, real clothes on top (sleeves with cuffs, folds inside the elbow, pockets,
  buttons, trousers with a shadow side). Finn yellow shirt with a star, Mum green cardigan, Dad orange, Mia purple.
- **Arms and legs** are two bones with an elbow or knee, solved to a target. `wLx/wLy` + `wL=1` pins a hand to a spot in
  the world (floor, table, somebody's shoulder); `Lx/Ly` moves it with the body. `eL/eR` is the side of the elbow and glides.
- **Movement** is springs, not straight tweens: it starts late, overshoots a little, settles. Body first, arm next, hand last.
- **Hands**: rest, open, fist, point. A prop belongs to `held`, so it turns with the hand.
- **Face**: brows carry the feeling, the eyes look at the subject BEFORE the body turns, blinks are automatic
  (`blink=False` in a fright). Mouths follow the loudness and brightness of the real voice track.
- **Depth**: wall, furniture, actors and foreground move at different speeds; one light over the whole picture (warm pool, plum
  shade), soft contact shadows, slight paper grain. Kitchen warm, outside blue, under the table dark with a warm pool.
- **Camera**: never still, but slow. A spring glide inside a shot, or a hard cut with `cuts=[(t, {...})]`. Never glide past a
  headless body: cut instead.
- **Text bar**: cream note, speaker's colour on the left, the speaker's own small head talking along; y 205-420, at most two
  lines. Nothing important behind it and nothing important below y 1500 (YouTube's title).

- **Together**: `embrace(c, t, big, small)` draws a hug in the order in which arms cross; `kneel(face)` brings a grown-up down to a
  child. Recipe in s3e2 `s12`: arms wide, two real steps, lean in, a squeeze (`creases`), a few pats. `joy=1` = eyes shut with
  laughing, `tongue=1` = working hard. Both must be in the actor's `start` to be used in a key.
- **Holding paper**: elbow DOWN for an arm that reaches sideways (`eL=-1` on the left, `eR=1` on the right), else it covers the paper.
- **Grandpa** (`"grandpa"`, Mum's dad): burgundy cardigan, bow tie, round glasses, white tufts and moustache, a stoop that follows
  `turn`. Voice `("bm_lewis", 1.0, .97)`, lines at .90-.94: the only one of five free voices whose five test lines were all
  recognised word for word by an offline speech recogniser. Sitting on the sofa: `sofa_gr` in s3e3.
- **Steps**: `walk(p, x0, stride)` as `post` gives real steps to anybody whose `x` moves. A big hand in an insert: `hand(..., k, ol)`
  with ol ~ 10 / k. A worn thing goes well up the forearm (`worn` in s3e3), or the fist covers it. Hold a watch by its strap.
- **Biscuit**: `dog` sits, `dog_stand` stands and walks (`moved` = distance so far, `go` 0-1, `head` 0-1 down, `stretch`), `dog_sleep` in a
  `dog_bed`. All of them chew (`chew`, `puff`) and hold something in the teeth: `hold=lambda c: mouth_sheet(c, t, sheet_home, gone)`.
- **Blinks** never fall on a spoken line: `calm` moves them to just after it (automatic for everybody; the dog: `blinks=dog_blinks(T)`).
- **A look back**: `memory(c, "MON")` last in `draw`: cream photo edge and a leaf of the calendar, readable without sound.
- **Places**: Grandpa's workshop by day and night (`workshop(..., night=True)`), kitchen, under the table, street, living room (`living`, with `wall=` for frames), hallway (`hallway`). Things: `paper`
  with a drawing, `paper_ball`, `frame`, `crayon_box`, `basket`, `mug`, `car`, `watch`, `floor_watch`, `pocket` (stretches with its weight),
  `torch`, homework (`sheet_home`, `sheet_blank`, `scrap`, `paper_hat`), Dad's `sheet_list`, `cake_plate`, `cream` (cake on a face), `birdhouse`, `splash(..., hit=x)` (stops on whoever stands at x).
- **Football pitch** (`pitch(..., sun=False)` = overcast second day, `coat=COAT` on Mum shows it is another day): `goal(c, hit, u)` (the net bulges
  at `hit`), `football`, `keeper` (sits with a daisy), `far_kid`. **Phone**: `phone` (back with a star, or a live `screen`), `thumb`, `handbag`
  (back first, then `front=True` over what goes in). `sockL/sockR=1` = a foot without its shoe. `defer="LR"` = draw both arms later.
- **Snakes and ladders** (s3e6): `games_table` with `board(c, ON_TABLE)` between two players, `board(c, UP_CLOSE)` for a close-up, `sq(n)` and `snake_at(u)`
  give points on the board, `at(quad, point)` puts them on the screen, `pawn` has the player's own head, `die`. `crown` / `wear_crown(c, h, slip)`.
  `living_night` = the living room with only the lamp on. Two players at a table fit at a zoom of at most 1.24. Dad's hand on his own
  forehead: `eL=-1`, else the arm hides his face.
- **Bedroom and lunch** (in s3e7_hate.py): `bedroom` with `bed` (stand on it at y 1306: Finn is then as tall as Dad), `with pyjamas():` round a draw,
  `worktop` (bodies first, then the top, then the arms), `morning`, `canteen`, `bread_insert`, `sandwich`, `crust`, `lunchbox`, `sheet_note`, `leash`, `muddy`.
  Eating: `chew` in `post`, `cheek` after draw, `spring=CALM`. **Hand to the mouth of a grown-up**: `eR=-1` (elbow down); both of Finn's hands on his mouth: `eL=-1, eR=1`.
- **Raised arms of a grown-up**: `eL=-1, eR=1` with hands at +-165,-115. The other elbow side lays the arm across the face (only Finn's short arms
  can take it). **Arms hanging down**: Finn's hands at +-62,166; at 126 he stands with his hands on his hips.
- **Friendly brows**: `bi` about .7-.8 with a smile. `bi` .2-.3 with a high `bo` looks sly.

## Checklist (everything twice)
- [ ] Hook line is the event, in the first second; five hooks written in the episode's docstring
- [ ] Contact sheet (1 frame a second) read by somebody who does not know the story: is it clear?
- [ ] Every shot at full size: spelling, hands holding their prop, bar covers no head, no bun, no prop
- [ ] At least three rows of 8 consecutive frames at the big gestures: no popping elbow, no loose hand, feet on the floor
- [ ] A hand on somebody else shows its own sleeve (otherwise it reads as that person's own hand)
- [ ] No half-closed eyes in a fright
- [ ] Lip sync measured: mouth area against loudness, best match at lag 0
- [ ] -18 to -11 LUFS, true peak <= -1 dBTP, no tone of 0.6 s (`longestTone` in src/lib/videoCheck.ts)
- [ ] Description: exactly 3 hashtags, no link to RoamGem

## Running
Needs the TTS environment (productions/tts), ffmpeg, `skia-python` and its system library libEGL (`apt-get install libegl1`).

    python s3e1_sorry.py sheet out.jpg 0 1.2 5        # stills at these seconds (3 or fewer = large)
    python s3e1_sorry.py out.mp4                      # full render, 2 processes; also writes out.srt

A new episode = LINES (voice), one function per shot, SHOTS (order and air). Copy s3e1_sorry.py.

## Twenty ideas (none repeats an episode of season 1 or 2)
| # | Who gets it wrong | Title (= first line) | Moment | Lesson, shown |
|---|---|---|---|---|
| 1 | Dad | Dad said "in a minute" eleven times. | Finn counts them on the fridge; Dad finds the tally, then Finn says "in a minute" back | A minute is long when you are small |
| 2 | Mum | Mum missed my goal. She was filming it. (MADE, s3e5) | The phone shows only grass; next match the phone stays in her bag | Look with your eyes |
| 3 | Dad | MADE (s3e6, title "Dad cheated. So I won."): Dad cheated at snakes and ladders. | He lets Finn win, Finn notices and is hurt; they play again for real and Finn loses, happily | Being taken seriously beats winning |
| 4 | Finn | I told Dad I hated him. (MADE, s3e7) | He still cuts the crusts off next morning; Finn puts a note in Dad's lunch | Love does not stop when you are angry |
| 5 | Grandma | Grandma called me by Dad's name. | Finn corrects her, sees her face, next time he just answers | Sometimes kind is better than right |
| 6 | Dog | Biscuit ate my homework. Really. (MADE, s3e4) | Nobody believes him because of an old fib; the evidence comes out of the dog bed | Trust is slow to earn back |
| 7 | Mum | Mum threw away my best stone. | To her a stone, to him the day at the sea; she searches the bin with a torch | Small things can be big |
| 8 | Dad | Dad wouldn't ask for directions. | Forty minutes round the same roundabout; Finn asks a lady with a dog | Asking for help is quick |
| 9 | Mia | My sister read my diary out loud. | She stops laughing at the page about her; she gives him her own diary to read | You owe the same courage back |
| 10 | Finn | I broke Grandpa's watch. (MADE, s3e3) | He hides it for a week; Grandpa says it had stopped years ago | The secret weighed more than the watch |
| 11 | Mum | Mum said she was fine. | She says it to the shelf, the bill, the phone; Finn falls and says "I'm fine" in her voice | Children copy how you hide it |
| 12 | Dad | MADE (s3e2, the drawing is of Dad): Dad laughed at my drawing. | He thought the horse was a potato; the "potato" ends up framed at his work | Ask what it is before you laugh |
| 13 | Dog | Biscuit growled at me. | Finn pulled him from his basket; next day Finn sits beside it and waits | Everybody has a "no" |
| 14 | Grandma | Grandma's soup was terrible. | Everyone lies, so she makes it every Sunday; Finn says it kindly and they cook together | Honest can be gentle |
| 15 | Finn | I didn't invite Leo. | "There wasn't room"; there is an empty chair at the table; they carry him a slice of cake | Leaving someone out is a thing you do |
| 16 | Mum | Mum did my school project. | It wins; Finn stands beside a prize that isn't his; his own crooked volcano erupts at home | Help is not doing it for them |
| 17 | Dad | Dad shouted at a man in a car. | The man is Finn's new teacher; Dad walks up at the school gate and says sorry first | You never know who it is |
| 18 | Mia | Mia said crying is for babies. | Finn holds it in all day; at night he hears her through the wall and brings Biscuit | Everybody cries somewhere |
| 19 | Finn | I wanted Leo's bike. | He borrows Leo's life for an afternoon: big house, nobody home | You only see the bike |
| 20 | Everyone | We all said "not me". | Mud on the sofa; one after another they have mud on their shoes, the dog is clean | Say "me" first |

Existing topics, do not repeat: Dad's lost job, dinner, my hero, sleepover, Mum can't sleep, Dad early, five minutes late, crush,
heartbreak, tooth, Grandma's visit, power cut, balloon, lost in the shop, bike lesson, school play, swallowed gum, Mum's present, sick
dog, 47 photos, Dad's cake, broken mug, first school day, haircut, missed midnight, Dad at 5 AM.

**The family (fixed, 29 Dec):** Finn is six and tells every story; Mia is his older sister; Mum; Dad (Rob); Grandpa; Biscuit the dog.

**What the numbers say (30 Dec, 02:25; views of the whole life of a Short, so newer ones are still growing; small sample, a hint and no proof):**
- Above 500: "Mum cried more than me on my first day of school." 1,212 after 31 hours, "Dad let go of my bike. He didn't tell me." 1,040, "I swallowed my gum" 691, "I spent all my money on Mum's present." 539. Three of these four show love between the child and ONE parent, with a small turn that somebody kept quiet.
- Under 60: "We took 47 photos for one family picture." 18, "I forgot my one line in the school play" 21, "I got lost in the supermarket" 57: the whole family or the child alone, embarrassment instead of closeness.
- So: put one parent (or Grandpa) and the child in the title, and the thing nobody said. Test it on the next six and compare at 48 hours.
- The first Short in the new style (S3E1, online 29 Dec 19:45) showed 0 views after 6 hours; it is public. Judge at 48 hours (31 Dec 19:45), not before.

**Read again 31 Dec, 02:23 Prague (channel 7,693 views, 9 subscribers):**
- Past 48 hours: "Mum cried more than me on my first day of school." 1,220 views, 27 likes, 60% watched on average, 96% of views from the Shorts
  feed. It had 1,212 at 31 hours, so it stopped growing within the first day and a half. One video, no rule yet.
- NOT at 48 hours, so no conclusion: S3E2 "Dad laughed at my drawing." (`direct`) 1,027 views and 7 likes after 6.6 hours; S3E1 "Mum shouted at me.
  About a spoon." (`story`) 2 views after 30.6 hours, although public. Both are the new style, so the style alone does not explain the gap.
  Read S3E1 on 31 Dec after 19:45 and S3E2 on 1 Jan after 19:45.

**Read again 1 Jan 2027, 02:25 Prague (YouTube Data API, all still public):**
- At 48 hours or later: S3E1 "Mum shouted at me. About a spoon." 2 views after 55 hours, no traffic source at all: the Shorts feed never
  tried it, so this says nothing about its opening. Leave it out of the test below and say so.
- Not at 48 hours yet: S3E2 "Dad laughed at my drawing." 1,054 after 31 hours (1,027 of those in the first 6.6), "I missed midnight. So my
  family did it again." 1,018 views, 13 likes and a comment after 6.6 hours. "Mum cried more than me" stands still at 1,225.
- Four Shorts stop at 1,018-1,225 (bike, school, drawing, midnight): the feed seems to give about a thousand views in the first hours and then
  stops. To get past that, more people must watch to the end: "Mum cried" holds 60%, the bike 44%. So keep them short (about 40 s), put
  the twist in the last three seconds and let the last shot run into the first. S3E6 is built that way; compare its share watched.

**Read again 2 Jan 2027, 02:16 Prague (channel 9,947 views, 12 subscribers):**
- Past 48 hours: S3E2 "Dad laughed at my drawing." (`direct`) 1,191 views, 11 likes after 54 hours, 96% from the Shorts feed. First valid
  reading of the test. S3E1 (`story`) has 4 views after 78 hours and stays out of it.
- After 6.5 hours: S3E4 "Biscuit ate my homework. Really." (`direct`) 1,087 views, 3 likes. "I missed midnight" is at 1,035 after 30 hours.
- Five Shorts now stop between 1,035 and about 1,230. The first batch of about a thousand comes by itself; likes differ a lot (27 and 13 for the
  tender family ones, 3 for the dog joke), so a warm moment between two people beats a joke. A hint, no proof.

## Running test: which opening works (30 Dec to 5 Feb 2027, decided in the Overleg of 29 Dec)
- New episodes alternate. **Even numbers open direct**: the event itself happens on screen in second one (it falls, breaks, is
  found) with at most five words. **Odd numbers open as a story**: Finn's line about the event ("Mum said sorry. To me."), the
  event is seen by second 3. Lesson, length (35-55 s) and upload time (19:45) stay the same.
- The rule "hook in the first second" holds for both. Write `opening: direct` or `opening: story` in the episode's docstring
  and in the library note.
- Compare the median views at 48 hours, at least 5 episodes of each, before choosing. Subscribers are only a second look: they
  cannot be tied to one opening.
