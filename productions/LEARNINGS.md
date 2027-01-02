# What the numbers teach us (read before making any video)

Jarne, 7 Dec: "Pas de volgende video's altijd aan de cijfers aan." Every production run reads this file first, looks at
the latest numbers (`GET https://ai-workflow-production-4c95.up.railway.app/api/youtube/stats`: views, growth, and per
video `avgSeconds` / `avgPercent` from YouTube Analytics, which lag 1-2 days) and adds what it learns here, with the
numbers and the date. Rules below beat habit; facts and honesty rules (CLAUDE.md, official sources) beat everything.

## All channels

- **The first second decides.** A Short opens on a concrete, tense image and a clear sentence (see "How a Short is built"): a fact that puts people on the
  edge of their seat, and that tells the viewer where they are. No slow build-up, no logo, no vague "at night…" opening.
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

## The blueprint (Jarne, 7 Dec: "goed om als blueprint te gebruiken om YouTube een succes te maken")

From a video on the new rules for faceless channels. How they apply here:

1. **Be unique or be ignored.** YouTube pushes mass-produced, repetitive ("inauthentic") content down and can stop
   paying for it. Every video needs its own drawings, its own research and a recognisable personality: a point of
   view, the same voice, colours and format per channel. Never a template filled with new words.
2. **Make it for the TV, not only the phone.** More YouTube is now watched on TVs: long videos must look good full
   screen at 1080p (sharp drawings, no tiny text, no empty frames).
3. **Go long.** Documentary-style long videos (8+ minutes, so mid-roll ads fit) earn more and are what TV viewers
   choose. Shorts are the door; the long video is the house.
4. **Don't copy your own niche.** Borrow ideas that already work from other niches (a thumbnail style, a format, a
   kind of topic), not the 16th copy of the same aviation video.
5. **Build a show, not a channel.** Same format every time, so a viewer knows what they get and comes back: The Black
   Box Files and The Sticks are shows; keep their look, voice and structure the same.
6. **Go global.** YouTube can dub videos automatically and titles and descriptions can be translated. Faceless
   stories translate well.
7. **AI for quality, not quantity.** Fewer, better videos beat many weak ones. Spend effort on the script, the
   pictures, the voice and the edit.
8. **Tags hardly matter.** YouTube reads what is said and shown and watches whether people stay. Effort goes into the
   video itself (captions do help: YouTube reads them).

## The Black Box Files

- **How a Short is built (Jarne, 7 Dec, after watching two: "het begin is heel verwarrend")**:
  1. Set the scene first, in one or two tense sentences: when, which aircraft, how many people, what goes wrong.
     A viewer who knows nothing must understand where they are. (Use the `intro` of a Short in `bbkit`.)
  2. Then the strongest moment, briefly explained: give something away, so it is worth watching.
  3. End on a question (`outro`), then "Full story on our channel". Never give the ending away: no "everyone
     survived", no "this is the story of".
  This beats "start in the middle of the moment": tense, but clear.

- Shorts carry the channel (7 Dec: 335, 117, 36 views) while long videos stay low (1-17). Every episode gets at least
  one Short about its single most dramatic moment, built as above.
- Hashtags: `#aviation #aviationsafety #<airline>`.
- 8 Dec, watch time of the long videos (YouTube Analytics): US Airways 1549, 7:00 long, 58% watched; Air Transat
  9:32, 30%; Gimli 8:52, 23%; British Airways 5390, 12:13, 17%. The shortest held best and the longest worst. Few
  views so far, so a hint, not a rule: aim for 8-9 minutes (enough for mid-roll ads), cut anything that only repeats.
- 8 Dec, Shorts: "Both engines lost at 2,818 ft. Over New York." 97% watched; "A turbine disc burst. 469 people on
  board." now 443 views. A concrete number plus a place in the first line keeps working.
- 9 Dec, watch time of the long videos, corrected: British Airways 9 (11:13) now shows 37% watched, 4:08 on average:
  the most minutes per viewer of any long video, more than US Airways 1549 (7:00, 58%, 4:01). Air Transat 9:32 2:50,
  Gimli 8:52 2:00, BA 5390 12:13 2:07. So length alone is not what loses people: viewers stay about 2-4 minutes, and
  the two that held longest both open on the big moment in the first seconds ("All four engines stopped", "No
  engines"). Keep 8-10 minutes, but put the most dramatic picture and sentence in the first 10 seconds and get to the
  incident itself before minute 2. Still few views (7-17 each), so a hint.
- 9 Dec, Shorts: "A turbine disc burst. 469 people on board." keeps growing (727 views, 52% watched); the newest
  Shorts with a vaguer first line ("The engine that would not stop.", 9 views) start slower. What happened + how many
  people + where, in the title and the first spoken line.

- 10 Dec (stats read 9 Dec 23:41 UTC): the four Shorts posted on 9 Dec (10:00, 13:30, 17:00, 21:30) have 0-1 views each
  after 2-14 hours ("Ice in the fuel. Both engines. 152 people.", "Both engines lost thrust. 720 feet above London.",
  "Off the end of the runway. Into a ravine.", "Why volcanic ash turns jet engines into glass."), while one Short a day
  on 5-6 Dec reached 116-727. Their first lines follow the rules, so the likely difference is the volume: four Black Box
  Shorts in one day compete with each other. A hint (analytics lag 1-2 days, check again on 11 Dec): spread Shorts,
  at most one or two per day per channel. Long KLM 867 (8:25): 8 views in its first day.
- 10 Dec 22:20 (stats read 21:18 UTC): confirmed. The 9 Dec Shorts are still at 1 view each after 24-36 hours, and the
  three 10 Dec Shorts (10:00, 13:30, 17:00 UTC) sit at 0. Every Black Box Short since 8 Dec opens on engines ("Both
  engines...", "All four engines..."), so YouTube may also be reading the channel as repetitive. Same pattern on clipzss:
  the first Trollheim clips (6-7 Dec) reached 120-220 views, the many posted since 0-14. RoamGem's 2 a day with
  different questions keeps 79-280. Advice: Black Box 1 Short a day (keep 4 a day in stock), and vary the hook away from
  engines (fire, weather, a crew decision, a passenger).
- 11 Dec (stats read 10 Dec 23:41 UTC): the 9 Dec Shorts finally moved after about 1.5 days: "Why volcanic ash..." 12,
  "Both engines lost thrust. 720 feet above London." 11, "Ice in the fuel..." 5, "Off the end of the runway..." 1. So
  judge a Short after 2 days, not after a few hours. Of the 10 Dec Shorts, the only one that does not open on engines or
  a failure, the cabin line "\"Everything is OK. Remain seated.\"", leads with 6 views in about 14 hours; the three posted
  later that day sit at 0-1. A first, small sign for people-and-crew hooks; check again on 12-13 Dec. Long KLM 867
  (8:25): 16 views, 1:41 average (20%).
- Topic queue (11 Dec): the remaining planned topics could not be made. Delta 4819 (Toronto 2025): TSB has no final
  report yet (page updated 12 Feb 2026: still in analysis; only a preliminary report). Air France 66 (bea.aero),
  Qantas 1 (ATSB and its ASN copy) and Emirates 521 (gcaa.gov.ae) are refused by the session's network. Reports that
  can be read from here: NTSB (ntsb.gov) and AAIB reports stored on assets.publishing.service.gov.uk (newer ones; older
  AAIB PDFs on assets.digital.cabinet-office.gov.uk are refused).
- 22 Dec (stats read 22 Dec 00:41 UTC; channel 34 videos, 1,245 views, 2 subscribers): the long videos since 11 Dec stay
  at 2-12 views, and the two newest that have analytics hold almost nobody: Air Canada 759 (10:02) 2 views, 23 s average
  (4%); Japan Airlines 516 (10:17) 2 views, 0 s. Both open on a calm scene-setting sentence ("San Francisco, just before
  midnight…", "Tokyo, Haneda Airport…"), while the long videos that held best open on the event itself (US Airways 1549
  53%, BA 9 37%). The only Short posted since 10 Dec, "An A350 hit a plane on the runway in Tokyo. 379 on board." (17
  Dec), has 53 views at 21%: the best Black Box Short since 9 Dec, again an event plus a number of people. So (with
  Jarne's "Hook first" rule of 21 Dec): from episode 16 the long video's first spoken line is the hook itself, with the
  date and place only in the second line; the Short's intro starts with the same hook line.
- **Hook log** (Jarne, 21 Dec: log which hook each video got, so the numbers show what works). Per video: hook (= title),
  first spoken line, opening picture.
  - Ep 16 FedEx 1432 / Southwest 708 (22 Dec), long and Short: "Cleared to land. A 737 with 128 people on the runway."
    Spoken: "Cleared to land. And on the runway: a 737, with a hundred and twenty-eight people." Picture: the FedEx
    pilots' view into the freezing fog, runway lights, the hidden 737 marked. Candidates were: (1) this one;
    (2) "31 feet above the runway, and a 737 still rolling ahead."; (3) "The tower couldn't see the runway. Two jets
    were using it."; (4) "One white light in the fog, 150 feet above the runway."; (5) "A 767 and a 737, cleared for
    the same runway, in fog." Picked (1): the conflict is clear in one line without any aviation knowledge (landing,
    something on the runway), it has a number of people (the 9 Dec rule) and it gives no ending; (2) needs the
    situation first, (3) and (5) have no number, (4) is vague without context. "31 ft" went on the thumbnail instead.

## Wild Logic

Animal "why" Shorts on the Black Box channel (3-week test until 14 Jan 2027).
- 24 Dec (stats read 24 Dec 00:41 UTC; channel 35 videos, 1,270 views, 2 subscribers): no Wild Logic Short is live yet
  (newest upload is still the aviation Short of 22 Dec, 16 views), so there are no Wild Logic numbers to learn from yet.
- 25 Dec (stats read 25 Dec 00:41 UTC; channel 1,279 views, 2 subscribers): the first Wild Logic Short is live, the
  zebra (ep 2, public since 24 Dec 17:00 UTC): 2 views, 0 likes in its first 7.7 hours, no traffic sources yet. The 36
  aviation videos are private now, so the zebra is the channel's only public video. Too early and too small to
  judge a hook; the crow (ep 1 remake) is in the library but not posted yet. Read again when 3+ Shorts are 48 h old.
- **Hook log.** Ep 2 zebras (24 Dec): "Scientists dressed horses in zebra-striped coats." (spoken line 1, 2.8 s);
  picture: a brown horse in a zebra-striped coat with flies around it. Candidates: (1) this one; (2) "Flies land on
  zebras less than a quarter as often as on horses. Why?"; (3) "Zebra stripes are a terrible runway, for flies.";
  (4) "This horse is wearing a zebra costume. Watch the flies."; (5) "Why do zebras have stripes? Ask a horse fly."
  Picked (1): a strange, concrete image that raises the question at once, and the picture shows it; (2) is a number
  without a picture, (3) and (5) are clever but abstract, (4) needs the viewer to wait.
- **Hook log.** Ep 3 pufferfish (25 Dec): "I am a tiny fish. I built this." (spoken line 1, 2.3 s); picture: the
  2 m sand circle from above with the tiny fish in its centre. Candidates: (1) this one; (2) "People diving in Japan
  found giant shapes in the sand. I made them."; (3) "I am twelve centimetres long. My nest is two metres wide.";
  (4) "It took me nine days. No hands. Only fins."; (5) "Why would a tiny fish build a giant sand circle?". Picked
  (1): 8 short words, first person, and the picture carries the size contrast; (3) is numbers before a picture.
- **Japanese voices (25 Dec, ep 3).** Read back with pocketsphinx at speed 0.9, pitch 1.0: jm_kumo kept 73% of the
  words (55% with noise), jf_gongitsune 75%/56%, the reference bm_lewis 78%/59% on the same script; jf_nezumi 52%,
  jf_tebukuro 43%, jf_alpha 24% are unusable. jm_kumo blurs l/r and f words: "circle" came back as "so-called" 5 of
  5 times (bm_lewis: 1 miss), "divers", "ditches", "fins", "funnel" were lost too. Fix that worked: write those
  words out of the spoken script (nest, people diving, lines, tiny streets) and keep them for title and description.
  For a non-native Kokoro voice, test the key noun of the episode first and choose the script's words by the voice.
- 26 Dec (stats read 26 Dec 00:41 UTC; 3 subscribers, was 2): pufferfish (ep 3, public 25 Dec 17:00 UTC) 22 views and
  1 like in its first 7.7 hours; zebra (ep 2, public 24 Dec 17:00 UTC) 4 views, 0 likes in 31.7 hours, and only 2 at the
  same 7.7-hour age. So "I am a tiny fish. I built this." started 11x higher than the horse-coat hook, but on 22 against
  2 views that is no proof: hook, voice, title and the channel's age all differ, and there is no retention or traffic
  source yet. The crow (ep 1 remake) is still not posted. Judge hooks only from 3+ Shorts that are 48 h old.
- **Hook log.** Ep 4 burrowing owl (26 Dec): "My front door is covered in poop." (spoken line 1, 1.9 s); picture: the
  owl beside its hole with cow dung all around. Candidates: (1) this one; (2) "I am an owl. I decorate my home with cow
  poop."; (3) "Other owls hunt for dinner. My dinner walks in."; (4) "This owl brings cow poop home. Every beetle knows
  why."; (5) "Why would an owl put cow poop at its front door?". Picked (1): 7 plain words, first person, a strange
  picture that asks "why?" (same shape as ep 3).
- **Spanish voice (26 Dec, ep 4).** em_alex at pitch 1.0, speed 0.88: pocketsphinx got 89% of the final script's words
  back (most misses are sound-alikes: beetles/Beatles, cow/cal, four/for). It runs "poop around" and "my bait is poop"
  together (heard "put to the round", "school"): keep "poop" at the end of a phrase or before a clear consonant. ef_dora
  scored the same 80% on the first draft but blurred "owl" and "beetles".
- **Bars.** A bar of value 1.0 pushes its number against the header; use at most 0.88 and scale the others with it.
- 27 Dec (stats read 27 Dec 00:41 UTC): crow (ep 1, public 26 Dec 17:00 UTC) 2 views and 1 like in 7.7 hours; pufferfish
  (ep 3) 22 views after 31.7 hours, so nothing new after its first hours; zebra (ep 2) 5 views after 55.7 hours, 52%
  watched (31 of 60 s). YouTube hardly shows the channel yet: with 2-22 views no hook can be judged. The zebra is the
  first Short with a retention number.
- **Hook log.** Ep 5 ibex (27 Dec): "I climbed this wall just to lick it." (spoken line 1, 2.1 s); picture: an ibex
  licking salt off a stone wall, then four tiny ibex high on the dam. Candidates: (1) this one; (2) "This goat is standing
  on a dam. It came to lick it."; (3) "My favourite snack is a wall."; (4) "This wall is fifty meters high. I eat
  here."; (5) "Why would a goat climb a dam?". Picked (1): 8 plain words, first person, the picture shows it at once.
- **Italian voice (27 Dec, ep 5).** im_nicola at pitch 1.0, speed 0.9: pocketsphinx got 76% of the words back, the same as
  the reference bm_lewis on the same script; if_sara 66%. "an ibex, a wild" and "hoof" came back wrong with every voice:
  say "I am a wild goat. My name is ibex." and "my foot".
- 28 Dec (stats read 28 Dec 00:41 UTC): owl (ep 4, public 27 Dec 17:00 UTC) 7 views and 2 likes in 7.7 hours; crow (ep 1)
  5 views after 31.7 hours; pufferfish (ep 3) still 22 after 55.7 hours, now with a retention number: 61% watched (35 of 59 s);
  zebra (ep 2) 5 views, 41% (24 of 60 s). The first-person story holds longer than the zebra's, but on 22 against 5 views.
  First 7.7 hours so far: 2, 22, 2, 7. The channel is hardly shown yet; the views, not the hooks, are the bottleneck.
- **Hook log.** Ep 6 toucan (28 Dec): "I cool my body with my giant beak." (spoken line 1, 2.3 s); picture: the toucan
  through a heat camera, beak glowing yellow, body dark purple. Candidates: (1) this one; (2) "My beak is a radiator. Look at
  it glow."; (3) "Birds cannot sweat. So I use my nose."; (4) "Scientists pointed a heat camera at my beak. It lit up.";
  (5) "Why does a toucan have such a giant beak?" (the YouTube title). Picked (1): plain words, first person, strange claim,
  and the picture proves it at once.
- **Brazilian voice (28 Dec, ep 6).** pm_alex at pitch 1.0, speed 0.9: pocketsphinx got 76% of the words back, the
  reference bm_lewis 77% on the same script, pf_dora 74%. "beak" and "toucan" came back wrong with every voice, so the
  picture and caption must carry them.
- **Diagram pictures.** Grok paints a "heat camera" view as a normal painting. `wl06_art.py` recolours a still into real
  heat-camera colours and draws the blood vessels locally, for free. Leave room beside the subject: the hook zoom crops ~8%.
- 29 Dec (stats read 29 Dec 00:41 UTC): pufferfish 22 views (61% watched), crow 8 (108% watched, on 5 Shorts-feed views),
  owl 8, zebra 5 (35% watched), ibex 1 after 7.7 h. The two Shorts of 24-25 Dec stopped growing after day one; the feed
  hardly shows the channel yet, so the numbers judge distribution, not hooks. What little there is favours a short
  first-person line that contradicts the picture ("I am a tiny fish. I built this."); the zebra, a third-person hook with
  the fastest voice, was left soonest.
- **Hook log.** Ep 7 opossum (29 Dec): "I am not dead. I am just scared." (spoken line 1, 2.0 s); picture: an opossum
  flat on its back, tongue out. Candidates: (1) this one; (2) "My body is off. My brain is wide awake."; (3) "I play
  dead, and I cannot stop it."; (4) "A dog found me. My body switched itself off."; (5) "Why do opossums play dead?".
  Picked (1): 8 words, first person, and it contradicts the picture. Voice af_heart 1.0 / 0.9, the first female voice.
- Stills: "lying on its side playing dead" gave an animal that looked awake (and once two tails); "flat on its back,
  belly up, paws limp in the air, exactly one tail" worked at once.

## The Sticks

- Recognisable moments from real family life hold people: "The First Sleepover" 60% watched, "Mum Can't Sleep" most
  views; generic everyday ones less ("What's for Dinner?" 22%). Pick moments every parent or child has lived.
- Finn's delivery must sound like a real child talking: short sentences, a pause where a kid thinks, now and then
  "um", the stress on the word that matters, speed changes per line. Same voice (Jarne, 7 Dec: keep the voice for now).
- Titles: hook first, e.g. "Dad lost his job. Only the 6-year-old said it."
- 14 Dec 2026, why "My tooth fell out on school photo day" (ep 10, posted Thu 11 Dec 18:45 UTC) broke out (stats read
  13 Dec 23:41 UTC). Views: tooth 1,249; the other 11 from 17 to 221, median 58 (Mum Can't Sleep 221, Grandma 194 in
  29 h, Heartbreak 164, Sleepover 152, Power cut 76 in 5 h, Dad's Early 58, Dad lost his job 55, What's for Dinner 46,
  Crush 32, Five Minutes Late 25, My Hero 17). Likes 6 (0.5%), channel has 1 subscriber, so every view is feed or search.
  The tooth Short was still growing on day 3 (+358 in the last 24 h, about 890 before that); every other Short got
  almost all its views on day 1 (the day after, 0-1), so it was pushed again by YouTube, not by us.
  What did NOT cause it (identical on all 12): format (vertical 1080x1920 Shorts, 62-76 s; tooth 70 s), the first
  3 seconds (frames at 0/1/2/3 s: the same cream "The Sticks / Episode N" title card for 2 s, then the scene with the
  first line as a caption), posting time (ep 7-12 all daily at 18:45 UTC), description template and hashtags
  (#familycartoon #animation #shorts), no custom thumbnail (Shorts). Not retention either: tooth 21 s average, 31%
  watched, below the median 42%; the best kept were Mum Can't Sleep 77% and Sleepover 60%. (A pushed Short reaches
  colder viewers, which pulls its average down.)
  What IS different: the topic and the title. It is the only episode about a milestone of the child himself that every
  viewer lived as a child (a loose tooth, the tooth fairy, a school photo with a gap), with a bad-timing twist ("on
  school photo day"). The others are about adults (a job, sleepless mum, dad's pride) or a teenager (crush). The title
  is plain first person, 8 words, concrete objects, no cliffhanger sentence pattern. It also carries words people
  search for (lost tooth, tooth fairy, school photo, in title and tags), which may explain the late, slow-burning
  growth better than the feed alone. Its first spoken line was still the abstract moral ("When a kid loses something
  small..."), so it won despite a weak opening line.
  Honest limits: 12 Shorts and 1 hit. The Shorts feed tests every Short on a small group and widens it when early
  swipes beat a threshold; one outlier can be luck. Hook titles alone did not help (ep 7 55, ep 8 32). The data can
  show what was the same (almost everything, which makes topic/title the likely cause) but cannot prove it; the API
  has no traffic sources, so we cannot tell Shorts feed from search. To know: add `insightTrafficSourceType` per video
  to the stats task, and judge the rules below on the next 6 episodes (a hit is 3x the median, about 175+ views).
  Rules for the next episodes:
  1. Topic: a childhood milestone or small disaster everybody had as a kid, seen through Finn (first tooth, haircut,
     getting lost, bike, school play). Parents can be in it, but the moment belongs to the child.
  2. Title: "My/I + concrete thing + bad timing or twist", at most 8 words, plain words, no episode number, no
     "Except once."-style riddle. Example pattern: "My tooth fell out on school photo day".
  3. Name the searched words (tooth fairy, first day of school, lost in the supermarket) in title, first line and tags.
  4. First spoken line = the event itself, not the moral ("My tooth fell out. In my toast. On photo day.").
  5. Test dropping the 2 s title card: start on the scene with the line on screen at 0 s (never tested; all 12 had it).
  6. Keep the rest the same (70 s or shorter, 18:45 UTC daily, same template) so the next results are comparable.
  Five next episodes in the same pattern (not in IDEAS_season2.md):
  1. "My balloon flew away on my birthday" (Finn's red balloon goes up at his party; Dad drives around "looking" and
     comes back with one that is "the same one, it came back down"; Finn: grown-ups lie a little so we can be happy).
  2. "I got lost in the supermarket. They said my name." (Finn follows the wrong trolley; his name on the speaker;
     Mum, running, still holding the bananas; Finn: being found is the best feeling in the world.)
  3. "Dad let go of my bike. He didn't tell me." (Learning to ride without stabilisers; Finn rides alone for the whole
     street before he notices; Dad crying behind his sunglasses; Finn: you can do things before you know you can.)
  4. "I forgot my one line in the school play" (Finn is a tree with one line; silence; Grandma in the front row says
     it for him; Finn: a family remembers your lines for you.)
  5. "I swallowed my gum. I thought I had seven years left." (Mia told him gum stays seven years; Finn says goodbye
     to Biscuit and gives away his toys; Mum explains at bedtime; Finn: big sisters know everything, except that.)
- 14 Dec 2026, made: those five as S2E1-S2E5 (`productions/sticks/s2e1_balloon.py` ... `s2e5_gum.py`; library "The Sticks
  S2E<n>: ...", YouTube title = the hook title above). Opening A/B test (rule 5), the only planned difference:
  **no title card, scene at 0 s: S2E1 balloon (69 s), S2E3 bike (57 s), S2E5 gum (57 s)**; **title card kept: S2E2
  supermarket (60 s), S2E4 school play (59 s)**. Without a card, `sticks_kit.build` shows the first line's caption from
  frame 0 and plays no sting (the sting would sit on the first words); with a card nothing changed. Judge after 2 days per
  group: views, avgPercent, and whether a card-less one is a hit (3x the median, about 175+). Three against two Shorts is a
  hint, not proof; also compare with the tooth Short (card, 1,249). Two other things differ from season 1, both for all
  five, so they do not disturb the A/B: Finn's and the narrator's lines are now spoken in chunks with pauses and speed
  changes (`say_natural`, via `build(natural=...)`; first real use since 7 Dec; captions = the spoken words), and the
  title lengths. Jarne's approved titles are used as written, though only S2E1 (7 words) keeps the 8-word rule: S2E4 9,
  S2E2 and S2E3 10, S2E5 11 words. If the short title wins regardless of opening, that is a second hint.
- 16 Dec 2026, made: S2E6-S2E8 from IDEAS_season2.md (`s2e6_present.py`, `s2e7_biscuit.py`, `s2e8_photo.py`): "I spent all
  my money on Mum's present." (Christmas, 56 s), "Biscuit was sick and nobody said it." (68 s), "We took 47 photos for one
  family picture." (63 s). Only S2E1 had numbers by then, so the opening A/B test goes on, alternating to make it four
  against four: **S2E7 starts on the scene; S2E6 and S2E8 keep the card** (no card: 1, 3, 5, 7; card: 2, 4, 6, 8).
- 16 Dec 2026, the second agent's text check (`videoCheck.ts`) failed S2E2 and S2E3 (and first S2E6 and S2E8) on the
  description template itself: "New episode every day" and the tag "stick figure animation" were "not in the sources"
  (the library note), and a tag the story does not support ("pocket money") too. Those videos then wait for Jarne's
  Approve instead of going out on their own. Fix: the library note of a Sticks episode ends with one line about the
  channel ("drawn as simple stick figures (stick figure animation), and a new episode goes out every day"), and tags
  only name what is in the episode. With that, all three passed.
- 16 Dec 2026, made: S2E9 and S2E10 from IDEAS_season2.md (`s2e9_cake.py`, `s2e10_mug.py`): "We made Dad a birthday cake.
  Secretly." (65 s) and "I broke Mum's favourite mug and blamed the dog." (66 s). The opening A/B test keeps alternating:
  **S2E9 starts on the scene, S2E10 keeps the card** (no card: 1, 3, 5, 7, 9; card: 2, 4, 6, 8, 10). Sound effects the kit
  lacks (a pan falling, a mug breaking) are made as short bursts of filtered noise with a fast fade, never a tone; the
  video check's tone meter stays at 0.3-0.45 s on both (limit 0.6). Both passed the second agent's check first time.
- **27 Dec 2026, the opening A/B test is decided: never a title card again.** Views read 27 Dec (each at least 3 days old):
  no card, scene at 0 s: S2E1 780, S2E3 1,038, S2E5 691, S2E7 361, S2E9 224 (median 691); with the 2 s card: S2E2 57,
  S2E4 21, S2E6 539, S2E8 18, S2E10 93 (median 57). Four of the five card episodes are below every card-less one. Five
  against five on different topics is not a proof, but it alternated day by day, so the calendar does not explain it.
- Best topics of season 2: a small childhood moment with a parent (bike 1,038, balloon 780, gum 691). The "Day 1 of ..."
  format test (209 views, 66% watched, 2 days) did not beat normal card-less episodes: Scripts 2 and 3 are not made.
- 27 Dec 2026, the channel stood still for 2 days because the library was empty and no scheduled job makes Sticks
  episodes. Made: S2E11 first day of school (56 s) and S2E12 the haircut (61 s), both without a card. Pace from now: a
  new episode every two or three days from the work blocks; the description says "New episodes every week".
- 28 Dec 2026, made for New Year: S2E13 "I missed midnight. So my family did it again." (63 s, no card, one repeated countdown
  as the payoff), planned for 30 Dec 19:45. The first episode tied to a date since S2E6 (Christmas present, 539 with a card):
  compare after 48 h with the median 691 of the card-less ones.

## RoamGem
- 1 Jan 2027, 04:41 (YouTube): Tom & Nina is clearly lower than the old stories so far: episode 1 has 14 views after 57 h (52% watched), 2 has 12 after 33 h, 3 has 15 after 40 h, 4 has 49
  after 17 h, 5 has 12 after 9 h; the old stories: Zagreb to Split toll-free 1,125 (64% watched), Hallstatt 631 (44%), Garda 296 (44%), Vienna castle 206 (28%), Ronda 28. The winners' titles are a famous place
  plus one concrete surprise. From episode 9 on the place comes first and Tom second. Compare at 48 h on 4 Jan; still low = propose the old style again.
- RULE from 29 Dec 2026 (Jarne: "niet alleen naar de tolls kijken, maar gewoon alles"; "dat moet ook consistent blijven gebeuren"): two uploads a day stay
  (12:15 and 19:45). Of every 4 new stories at most ONE is about tolls or costs; the others lead with another reason: the day-by-day plan, a hidden place near a
  famous one, where you sleep, help on the road, what goes wrong without a plan. Each story shows at least two reasons to use RoamGem, by something that happens.
  First line = a famous name or route plus one concrete surprise. When the all-benefits proof of 29 Dec has Jarne's yes, one of the 4 uses that format.

- 8 Dec: on YouTube the short scenic Alps intro (33 s) leads with 231 views; the Christmas markets trip 86; Garda
  costs 41. On Instagram it is the other way round: the cost question ("What does a drive to Lake Garda really cost?")
  114 views, the others 3-7. So: a scenic trip with a cost question as the hook works for both; keep reels short.
- 9 Dec 2026, YouTube: "Famous or hidden?" (51 s) 280 views in its first day, the most of any RoamGem video (Alps intro
  236 in 3 days, Christmas markets 121, Garda costs 103); "Tuscany with kids" (1:11, posted the same day) only 18. So the
  short question with a famous place against a hidden one wins; long ready-made trips start slow. Do more famous-vs-hidden
  (today: Mont-Saint-Michel against a spot 5 km away with 217 reviews), put the famous name and a concrete number in the
  first line, keep reels around 60 s or less. Instagram numbers could not be read (Meta error on the account) and
  Facebook shows no views yet; watch-time only for the Alps intro (14 s, 45%).
- 9 Dec evening (Jarne: "the first ones looked better from the first second"): views now Famous or hidden? 280, Alps 238,
  Vignette in Austria? 165 (under 1 day), Christmas markets 134, Garda costs 113, Tuscany with kids 43. The first second is
  the same red title card with one polaroid on every reel, so the difference is the topic: a short question anyone has an
  opinion on (famous or hidden, do I need a vignette) or a big famous area wins; a narrow audience ("with kids") or a long
  specific route loses. Rules from now: every day at least one of the two reels is famous-vs-hidden or a short yes/no
  question; titles stay short. Opening test for one week: one reel opens on the red card, the other on its most striking
  moving shot with the question big over it; compare views and watch time per opening and write the result here.
- 10 Dec 2026 (stats read 9 Dec 23:41 UTC): the yes/no questions are the fastest starters: "Do you need a vignette in
  Switzerland?" 203 views about 5 hours after posting, "...in Austria?" 188 in about 12 hours, against "Famous or hidden?"
  280 in its first 1.5 days and "Tuscany with kids" 66 in a day. Watch time (only the older reels have it): Christmas
  markets 23 s average (30%), Garda costs 18 s (28%), Alps intro 13 s (41%): people leave in the first 15-25 s, so the
  question and its answer come early. Today: one famous-vs-hidden (Lake Bled) and one yes/no question (tolls in
  Italy). Opening test day 1: RoamGem 14 (Lake Bled) opens on the moving shot with the question over it, RoamGem 15 (tolls)
  on the red card. Instagram still unreadable (Meta error), Facebook reels show no views (reach 0).
- 11 Dec 2026 (stats read 10 Dec 23:41 UTC): the views stop after the first day. The yes/no questions barely moved in
  24 hours (Switzerland 203 -> 203, Austria 188 -> 190), Famous or hidden? stays at 280, Alps 238; only Tuscany with kids
  still crept up (66 -> 82). So a Short gets almost all its views on day 1: the hook and the first second decide it, not
  time. Watch time now also for the first reels: Famous or hidden? 15 s average (30% of 51 s), Tuscany with kids 8 s (12%
  of 71 s, the worst): the long, narrow-audience title also loses people fastest. RoamGem 14 and 15 (opening test day 1)
  were not on YouTube yet, so the opening test has no numbers. Instagram still unreadable, Facebook reach 0. Today, to
  keep the test fair, the formats swap openings: famous-vs-hidden (Hallstatt) on the red card, the yes/no question
  ("Is a campervan cheaper than a hotel?") on the moving shot; both kept to 53 and 68 s.
- 12 Dec 2026 (stats read 11 Dec 23:41 UTC): still only 7 RoamGem videos on YouTube (the last posted 9 Dec), so
  RoamGem 8-17 wait in the library and the opening test (RoamGem 14-17) still has no numbers. The 7 barely moved in a
  day (Switzerland 203 -> 204, Austria 190 -> 192, Tuscany 82, Famous or hidden? 280, Alps 238, Christmas 136, Garda
  115): views come on day 1 only, confirmed. Watch time now for the two yes/no questions: Switzerland 12 s average
  (47% of 27 s), Austria 6 s (25% of 26 s); Famous or hidden? 15 s (30%), Tuscany 13 s (19%). The shortest reel with
  the answer in the first seconds keeps people longest, so today's yes/no reel says "Only a little" in its second
  line. Facebook reach 0-1 on all 8 posts, Instagram still unreadable (Meta 400 on the account). Today: famous-vs-hidden
  (Dubrovnik, gem with 157 reviews 18 km away) on the moving shot, yes/no ("Is an electric car cheaper on a road
  trip?") on the red card, both 61 s; two new countries (Croatia, Czechia). To get opening-test numbers at all, the
  library backlog (RoamGem 8-19) has to be posted; the test week should count from the first posted test reel.

- 13 Dec 2026 (stats read 12 Dec 23:41 UTC): posting resumed: "A week of Norway's fjords by campervan" (posted 12 Dec)
  130 views on day 1, about half of Famous or hidden? (280) and the Switzerland question (205), so a long ready-made
  trip as hook still trails the short question formats. Old ones still flat (Austria 192, Alps 240, Christmas 136).
  Today: one Famous or hidden? (RoamGem 20, red card) and one short question (RoamGem 21, photo challenges, moving shot).

- 15 Dec 2026 (stats 14-15 Dec): the yes/no vignette question wins again: "Do you need a vignette to drive in Norway?" 237 views (Switzerland 204), Famous or hidden? Neuschwanstein 142. Traffic sources now show the Shorts feed brings 95% of the views (Switzerland: SHORTS 95%, search 4%), so the first second decides everything. Early numbers for 14 Dec are low (Ronda photo question 20, electric 28) but not a full day yet. Today: one Famous or hidden? and one country yes/no question.

- 16 Dec 2026 (stats read 15 Dec 23:41 UTC; 14 RoamGem videos on YouTube, 1,874 views, 0 subscribers; Instagram and
  Facebook: nothing posted since 9 Dec, Facebook reach still 0). OPENING TEST RESULT (10-16 Dec, see SERIES.md): only 5
  of the 14 test reels are on YouTube yet. Red card: Neuschwanstein or hidden? (RoamGem 20) 156 views in ~53 h, 17 s
  average (31% of 57 s); Is an electric car cheaper? (RoamGem 19) 60 in ~29 h. Moving shot + question: Dubrovnik or
  hidden? (RoamGem 18) 91 in its first ~12.5 h; Ronda, your photo: top or below? (RoamGem 21) 22 in ~36 h; Is a
  campervan cheaper than a hotel? (RoamGem 17) 2 in its first ~5 h. Same format side by side: famous-vs-hidden red 156
  vs moving 91 (half a day, so about level); questions red 60 vs moving 22. Average of the ones older than 12 h: red
  card 108, moving shot 57. No watch time yet for the 4 newest. Verdict: the moving shot did NOT beat the red card;
  the red card is at least as good, and the topic still decides far more than the opening (the plain country vignette
  questions, all red card, 194-237). Rule from now: the red card stays the default (famous name or the question huge
  on it, first spoken words the same); a moving shot + question only when that shot IS the famous place and striking
  from frame 0. Re-check when RoamGem 22-27 are posted (the sample is 5 reels). Today: RoamGem 26 Eilean Donan or
  hidden? (red card, gem with 30 reviews) and RoamGem 27 Vignette in Germany? (moving shot, the last test day), both
  59-61 s; from 17 Dec RoamGem is live, so the end card says "Plan yours free" instead of "Coming soon".

- 20 Dec 2026 (stats read 20 Dec 03:50 UTC; 22 RoamGem videos, 2,398 views, 0 subscribers): since 17 Dec views
  collapsed for every format. Posted 17-19 Dec, all 59-61 s: Würzburg to Füssen 27 views (16% watched), Mont-Saint-Michel
  or hidden? 10 (16%), Manarola or hidden? 15, a road trip for Christmas? 15, Pena Palace or hidden? 12, Vignette in
  Hungary? 2 (9 h). Before 17 Dec the same formats did 98-280. The best ever were short: Vignette in Austria? (25 s) 199,
  Switzerland? (27 s) 207 with 51% watched, Norway? (34 s) 239; at 59-61 s only 16-29% is watched. The topic did not
  change, the length did (plus the "Plan yours free" end card from 17 Dec). Hypothesis: the long version loses the Shorts
  feed after the first test viewers. Test from 20 Dec: both daily reels 30-38 s again (one feature line, one gem, short
  price card), red title card, short question title. Compare after 3 days (23 Dec) against the 59-61 s reels.

- 21 Dec 2026, FULL ANALYSIS + FORMAT v3 (Jarne: "far too few views for such an interesting topic; the videos are not
  put together well enough, maybe the hook isn't good enough"). Stats read 21 Dec 11:41 UTC (25 RoamGem videos, 2,514
  views, 0 subscribers; What If 16 Shorts, 10,479 views). Per video (length, views, avg seconds watched, avg % watched):
  | Video | s | views | avg s | avg % | opening |
  |---|---|---|---|---|---|
  | Famous or hidden? (Cologne) | 51 | 280 | 15 | 30 | red card |
  | Alps intro | 33 | 240 | 13 | 41 | red card |
  | Vignette in Norway? | 34 | 239 | 14 | 43 | red card |
  | Vignette in Switzerland? | 27 | 208 | 13 | 49 | red card |
  | Vignette in Austria? | 26 | 199 | 8 | 32 | red card |
  | Tolls in Italy? | 67 | 176 | 19 | 29 | red card |
  | Neuschwanstein or a lookout? | 57 | 156 | 15 | 28 | red card |
  | Lake Bled or a waterfall? | 54 | 141 | 21 | 40 | moving shot |
  | Dubrovnik or a lookout? | 62 | 102 | 19 | 32 | moving shot |
  | Electric cheaper? | 62 | 61 | 51 | 82 | red card |
  | Würzburg to Füssen (17 Dec) | 62 | 28 | 13 | 22 | red card |
  | Mont-Saint-Michel, or a spot 5 km away with only 217 reviews? | 59 | 9 | 9 | 16 | red card |
  | Manarola / Christmas gift / Pena (18-19 Dec) | 56-57 | 16-18 | 12-22 | 23-40 | red/moving |
  | Vignette in Hungary? / Germany? (19-20 Dec) | 50-61 | 9-34 | - | - | moving shot |
  | Eilean Donan (20 Dec) / Slovenia (21 Dec, hours) | 60-65 | 35 / 1 | - | - | red card |
  Numbers: before 17 Dec the 4 reels of 35 s or less averaged 222 views (all 199+), the longer ones a median of 126;
  correlation length-views -0.61. After 17 Dec (all 50-65 s) the median fell from 148 to 17. People watch 8-22 s
  WHATEVER the length (only "Electric cheaper?" held 51 s), so every extra second lowers the % watched; RoamGem's
  median is 30% watched, What If's 57%, and What If's Shorts of 62-68 s that reach 1,000-1,350 views hold 74-113%
  (they loop). Shorts feed brings 84-100% of RoamGem's views, so the first second decides.
  Watched side by side (frames every 0.25 s of the first 3 s and contact sheets of the 4 best, 4 worst and 3 What If):
  every RoamGem reel opens on the SAME still red card (a photo lands in 0.5 s, then nothing moves until ~2.5 s; pixel
  change in the first 3 s 1.3-1.6 against 3-11 for footage); it answers its own question by second 2-4 ("Yes, about
  13 euros"), and then shows 20-55 s of things the viewer did not ask for: a different trip on a cream map, an app
  feature card, a polaroid, a receipt, and a 2-3 s green end card that looks like an ad and kills the loop. What If
  shows the full question with an event about to happen in frame 0 (a spoon falling, a walker on a road to the Moon),
  then a NEW BIGGER NUMBER every ~4 s, never answers early, and ends on "which what if next?" over the opening image.
  DIAGNOSIS (most likely first): (1) the question is answered by second 4, so nothing is left to wait for and people
  leave at 8-22 s; (2) the rest is padding with an ad (feature + "Plan yours free" end card), so the longer the reel the
  lower the % watched, and since 17 Dec every reel is 50-65 s; (3) a static, identical first frame on all 35 reels (no
  motion, no event, no number) loses the swipe in the first second; (4) the hook line is a generic question without
  stakes; (5) after 8 weak Shorts in a row the channel's test audiences shrink (YouTube tests each Short on a small seed
  audience first and widens only on good "viewed vs swiped away"; benchmark 70%+ viewed = expands, under 30% stalls:
  everpop.app/blog/youtube-shorts-viewed-vs-swiped-away-fix, vidiq.com/blog/post/youtube-shorts-algorithm, 2026).
  Our API has no "viewed vs swiped away" yet; it is the number to add next.
  FORMAT v3 (from 22 Dec, pilot RoamGem 38 = reel40, "Pay Croatia's tolls, or save €27?"):
  - Hook first (Jarne, 21 Dec): write 5 candidate hooks, pick the one with a CONCRETE NUMBER and an OPEN CHOICE whose
    answer comes only at the end; it is the first spoken line (from 0.05 s), the text on screen (3 short lines) and the
    YouTube title. Log the 5 candidates and the pick in the script docstring and SERIES.md.
  - Frame 0 moves: real footage of the country (a car on a road, the famous place itself), never the red card, a logo
    or a still. The red title card is retired as an opening (it stays for the thumbnail look).
  - One growing number: after a one-line answer, the real trip's bill counts up on screen (fuel + tolls per day, + €110
    per hotel night) while the red route draws itself over the footage (reelkit `route_on`, `bill_panel`, `pop_tag`,
    `count_to`, shot kind "layer"). Every 3-4 s something new lands (a stop, an amount, the gem).
  - One real place, full screen with a slow push-in (`ken_burns`), name + Google score + credit, the bill still on top.
    No polaroid frame, no separate feature card (the bill IS the feature: real costs per day with the nights).
  - The ending answers the hook and asks the viewer ("Which would you take?"), then the end card PLAN YOURS FREE ·
    roamgem.com for 1.5-2 s only. 25-32 s in total, lines 0.12 s apart (no half-second pads); the same voice
    (am_santa) read at reelkit SPEED_V3 = 1.15 instead of 0.9 (at 0.9 the pilot's hook took 4.6 s and the reel 37 s).
  - Text big enough to read on a phone: numbers 190 px+, tags 54-72 px, small print only for "Estimates".
  Measure: compare RoamGem 38 and the next v3 reels after 48 h and 7 days with the 34-37 s v2 reels (RoamGem 34-37):
  views, avg % watched (goal 60%+), and viewed vs swiped away once readable.

- 22 Dec 2026, STORY PILOTS (not posted; for Jarne to judge). Jarne on the mix-v4 reels: correct, but "zonder ziel";
  agreed diagnosis: no human and no story, a TTS voice over screen recordings and numbers. New style
  (`storykit.py`, `story1_hallstatt_gosausee.py`, `story2_split_old_road.py`): one traveller's first-person story
  ("we"), 37-39 s, with an arc (problem, turn, payoff, soft close), real Pexels footage of the real places (checked per
  clip; an anonymous car interior for driving, never a road passed off as a named one), dissolves and slow push-ins, a
  warm grade, ambient sound under the music, the live roamgem.com trip page in a phone for 2-3 short beats (the exact
  line ringed), the warmest Kokoro voice (af_heart, 0.92, short phrases with real breaths between them) for A, big
  serif story captions word by word for B. Hook log: story 1 "We came for Hallstatt. We stayed for a lake 11 km away."
  (candidates: Everyone takes this photo in Hallstatt. We almost did too. · Hallstatt was the plan. Eleven kilometres
  away was the moment. · The quietest morning of our trip was eleven kilometres from Hallstatt. · We drove to Hallstatt
  for the postcard. RoamGem had other plans.); story 2 "Skipping the tolls to Split saved us about €27. That wasn't the
  best part." (candidates: Zagreb to Split: the road without tolls was 35 km shorter. · The motorway to Split is
  faster. We're glad we didn't take it. · We let an app choose our road to Split. It picked the old one. · Halfway to
  Split, our app said: sleep at Plitvice.). Lessons from making them: a ring on the gold toll chip hid a line of its
  text (rings never sit on page text); Pexels pages often name no place, so a clip is used for a place only when its
  frames match that place unmistakably (the Gosausee clips by the Dachstein and the Gosaukamm, against the gem's own
  Google photo); a clip with an identifiable person is cropped so the person never appears as "our" traveller.
- 22 Dec 2026, STORY REELS 3-5 (for the paid Meta test after Jarne's yes to the style; not posted). story3 Braies -> Tre
  Cime trail (hook "Everyone stops at Lago di Braies. Our plan had one more stop."), story4 Munich -> Ortisei without the
  vignette (hook "We skipped the vignette to the Dolomites. It cost us forty minutes."), story5 Lisbon -> Lagos as a
  whole day (hook "Lisbon to Lagos is three hours of motorway. We made it a whole day."); 34-37 s, app 9.6-10.4 s.
  Lessons from making them: (1) pick the route by the footage first: plan 3-4 candidate trips as a visitor (they take
  15-25 s each), then keep the one whose gem or plan stop has verifiable Pexels video (Furka, Mittenwald, Ponta da
  Piedade had photos only in search; a Pexels video page's "More like this" links find the place's other clips);
  (2) a landmark wider than a 9:16 crop (the three Tre Cime towers, Silves castle) is cut in half by the crop: storykit
  clip "fit" shows it whole at ~70% height over a blurred copy of itself; (3) B captions are at most 2 lines
  (`b_max_lines`) and wrap balanced, so no line ends on one lonely word; (4) a gold ring right under the gem's name
  touches the name: give the rating ring `pad: 3`; on the yellow toll chip a purple ring (brand accent) shows, a white
  one barely did; (5) a line must match its shot: "as the light went gold" over a midday aerial was rewritten; (6) the
  plan text can contradict the route: Munich -> Como's plan says Brenner and Riva while the route and costs go through
  Switzerland (Swiss vignette, Saxer Lücke gem), so that trip was not used (a RoamGem bug to fix).
- 23 Dec 2026 (night, stats 00:41 UTC): the old RoamGem YouTube videos are private since the reset (27 videos, 2,544 views
  in total, the last ones 5-39 views), so YouTube has no numbers for the story style yet. Meta campaign roamgem-test-jan
  (5 story ads) is live since 22 Dec evening but still in review/learning: 6 impressions, 0 clicks, EUR 0 spent, 14
  visits from the ad links (likely Meta's link check). Nothing to learn per ad yet; first real read after 2-3 days of
  spend. Tonight 4 new story routes in regions with no RoamGem video (south Spain, Provence, central Europe, one more).
- 24 Dec 2026 (ads read 03:50 UTC): of the 5 story ads, story-dolomites (the "pay the vignette or not" trade-off) took €7.99 of the spend and brought 116 tracked visits and the only 2 real trips; hallstatt €2 / 44 visits / 0 trips; lagos, braies, split barely served. Meta puts the money on the trade-off hook, and it converts. So tonight's 4 stories (48-51) each open on a concrete money/time trade-off from the trip page (Slovenian vignette at Bled, Swiss vignette, French tolls vs. small roads, and one more).
- 25 Dec 2026 (ads read 03:47 UTC, day 4: EUR 21.84 spent, 4,393 impressions, 379 link clicks, CTR 8.6%, CPC EUR 0.06,
  565 tracked visits, 3 trips, 0 sign-ups, 0 purchases). Per ad: story-dolomites EUR 9.27, 119 clicks, CTR 6.6%, 151
  visits, all 3 trips; story-grindelwald (new 24 Dec, "a sticker cost us more than our petrol") EUR 9.14, 204 clicks,
  CTR 11.5%, CPC EUR 0.04, 212 visits, 0 trips; hallstatt EUR 2.94, 45 clicks, 0 trips; split, lagos, braies, bohinj,
  gordes under EUR 0.30 each (Meta barely serves them). So the cost trade-off hook wins the click twice (vignette
  stories take 84% of the spend), and the sharper one ("cost more than our petrol") clicks almost twice as well, but
  clicks are not trips: since 24 Dec the ads land on the ready trip, so "trips" only counts people who plan their own.
  YouTube: the RoamGem channel still shows 0 views (27 old videos private; the story uploads were blocked until the
  slot fix of 24 Dec, first upload 25 Dec 12:15), so no YouTube read yet. Tonight's 4 stories (51-54) keep the
  trade-off opening with a surprising comparison of two costs from the trip page, in regions with no RoamGem video:
  Tuscany (Val d'Orcia), Romania (Transfagarasan), Scotland (Glencoe), Czechia (Cesky Krumlov).
- 26 Dec 2026 (stats 03:48 UTC): the first two story reels on YouTube beat the old formats clearly: "I let an app plan my
  trip to Cinque Terre. Look what it found." 135 views in 17 h, "Everyone goes to Lago di Braies. 11 km away is this."
  107 in 9 h, against 5-39 for the vignette/toll shorts of 19-22 Dec. Both openings are about the DISCOVERY, not a price:
  make more of those two hooks, fewer about petrol, toll and stickers. Ads day 4: story-grindelwald 510 clicks, 0 trips
  (EUR 16.42); story-dolomites 119 clicks, 3 trips (EUR 9.27): the price hook gets clicks, not planners. 13 stories wait
  in the library, so 2 a night instead of 4 until fewer than 8 wait.
- 27 Dec 2026 (stats 03:41 UTC; the channel has 4 public videos, 1,529 views in all): "Zagreb to Split: the toll-free
  road is 35 km shorter." 983 views in 17 h, the best RoamGem Short ever; "I let an app plan my trip to Lake Garda. Look
  what it found." 276 in 9 h; "Everyone goes to Lago di Braies. 11 km away is this." 147 in 33 h; Cinque Terre 136 in
  41 h (1 new that day). So the split is not "price against discovery": a road video works when the first words name the
  route and give one useful surprise (shorter AND free); the old "Do you need a vignette in X?" stayed at 5-39. Likes and
  watched share are still empty, so this is reach, not proof that people stay. 12 stories wait: 2 tonight (56, 57).
  Hook log: 56 "Everyone goes to Lofoten for this view. Look what's on the way." (Reine, then Ramberg Beach); 57
  "Dubrovnik to Budva: part of the road is water." (the Kamenari-Lepetane ferry). Making them: Pexels VIDEO pages open
  with WebFetch and their "More like this" links find a place's clips better than a search; a clip without a place name
  is proven by its skyline against a named clip and the gem's own Google photo; the trip API's per-leg `ferries`,
  `roads` and route line are a good source of true surprises about a road.
  Video check: every claim in the YouTube description must also stand in the kit's note with its source, also a small one
  ("the trail is steep", "124 km on day 1" while the note only gave a trip total): 56 was held twice for that.
- 28 Dec 2026 (stats 03:41 UTC; 6 public videos, YouTube counts 1,585 views in all but the videos add up to more): "Everyone goes
  to Hallstatt. 11 km away is this." 583 views and 5 likes on its first day, "Zagreb to Split: the toll-free road is 35 km
  shorter." 1,000 (stopped growing: +17 in a day), Lake Garda 281, Braies 165, Cinque Terre 140, "Our plan to the Verdon had one
  stop. It was a road." 84. A famous name or a named route plus a number wins; a vague riddle (Verdon) loses. The same "11 km away
  is this" shape did 583 and 165, so the place matters as much as the sentence. Ads (read 03:32 UTC): EUR 35.70, 982 clicks, CTR
  11.5%, 1,160 tracked visits, still 3 trips, 0 sign-ups, 0 purchases; Meta stopped them because a payment failed. Grindelwald has
  803 of the clicks and 0 trips; all 3 trips came from Dolomites (151 visits). 12 stories wait (planned to 2 Jan): 2 tonight,
  58 (a route surprise) and 59 (a discovery).
  Hook log: 58 "Copenhagen to Malmö: first under the sea, then over it." (tunnel, island, bridge; the crossing is our own drawing,
  to scale, because no clip names the tunnel); 59 "Everyone goes to Vik for Iceland's black beach. 7.5 km away is this." (The
  Endless Black Beach, a straight-line distance, said on screen). Making them: a gem's own Google photo on the trip page proves a clip
  whose page only says "Iceland"; the map at the top of the trip page is a strong app shot when the route is the surprise; a hook
  that builds over several shots needs hook_secs 99 on every hook beat; text in a drawn clip goes on after the film grade.
- 29 Dec 2026 (stats 03:41 UTC; 2,351 views, 1 subscriber): "Zagreb to Split" 1,066 (52% watched), "Everyone goes to Hallstatt. 11 km
  away is this." 626 (6 likes), Lake Garda 294 (39%), "An hour from Vienna, a castle once held a king. Our plan said: climb it." 191 in
  9 h, Braies 163 (43%), Cinque Terre 141 (45%), Verdon 111, "Ronda" 19 in 16 h. Same picture as yesterday, now with watched share: the
  winner is also the one people watch longest, and it names its route and a number in the first words. Vague or slow openings stay
  under 200. Ads: nothing new, Meta still holds the account for a failed payment (EUR 35.70, 982 clicks, 3 trips, 0 purchases).
  12 stories wait (planned to 3 Jan), so 2 tonight: 60 and 61.
  Hook log: 60 "Everyone goes to Santorini. 2.5 hours from Thessaloniki is this." (Meteora); 61 "Everyone goes to Paris. 207 km away
  is this." (Étretat). Both show the costs with the night AND the plan by the hour (Jarne, 28 Dec: not only tolls). Of the
  last seven stories five open with "Everyone goes to" (55, 56, 59, 60, 61): the next two take another shape (a named route plus a
  surprise), or the format wears out.
  Making them: footage now comes from Pixabay through the Brain's own API (POST /api/stock/videos), its tags name the place. Look at the
  reveal in the real 9:16 crop first: roofs do not say "on top of a rock", so the monastery runs whole ("fit" 0.72); flat drone
  clips need their shadows opened; gold text on white chalk needs the highlights brought down.
  Check a gem before telling people to go there: the Étretat trip offered "L'Œil du Panda", a cave in a cliff edge the town closed in
  2025. It is out of the story, and RoamGem no longer offers it (gemFilter.ts, OFF_LIMITS).
- 31 Dec 2026 (stats read 31 Dec 03:41 UTC; 12 public videos, 2,762 views, 1 subscriber), Tom and Nina against the old videos at EQUAL age.
  **The 48-hour question is still open**: no episode is 48 hours old yet (Lake Bled 31 Dec 18:46 UTC, Neuschwanstein 1 Jan 11:16, Mont-Saint-Michel 1 Jan 18:47).
  So far they do clearly WORSE on YouTube: Bled 14 views at 33 h, Neuschwanstein 14 at 16 h (1 like), Mont-Saint-Michel 8 at 9 h. Old stories: Garda 276 and Vienna's
  castle 191 at 9 h, Braies 107 at 9 h and 147 at 33 h, Zagreb to Split 983 and Cinque Terre 135 at 17 h; only Ronda (19 at 16 h) was as low. Facebook reach is about level for
  two of the three: Neuschwanstein 222 at 16 h, Mont 196 at 9 h, Bled 61 at 33 h, old stories 148-284. Instagram 114, 5 and 11, old 16-111. A hint, not proof: three episodes,
  the holiday week, and no watched-share numbers for them yet. Next look: 2 Jan, all three past 48 h. If they stay under 50 views while the watched share is good, the feed
  does not show them (first frame and title to test: a real photo of the place against the drawing); if the share is low, the opening is the problem.
  Episodes 7 (Dubrovnik) and 8 (Loch Ness) therefore put the turn earlier (second 3) in a short second sentence.
  Read the trip before using it, again: the first Split to Dubrovnik plan told of a stop in Neum in Bosnia while its own route takes the bridge; the Scottish one names the
  Forth Road Bridge while cars take the Queensferry Crossing. Neither line is in a film.

## What If

**Until 5 Jan (29 Dec):** the median fell from 1,093 views (18 to 23 Dec) to 353 (23 to 27 Dec), cause unknown. So no
labelled tests (openings, subscribe line, length): every new Short uses the exact format of 18-22 Dec, 2 a day at the
fixed hours. Goal: median above 800 after 48 hours. Then test one thing at a time again.

- 23 Dec (stats 00:41 UTC): 21 Shorts + 1 compilation, 12,669 views, 9 subscribers. Every Short since 18 Dec lands at
  986-1,378 views (ice melted 1,147, Mariana Trench 1,068, sand at 99% c 986 after 7 h); the 15-min compilation has 0 views
  after 1 day (long form gets no feed test yet). The floor holds whatever the topic, so tonight runs the optimiser's 5 test
  arms (ep 51-55: short <=45 s, choice ending, hook without "what if", disappears, body) to find what lifts above ~1,200.
- 22 Dec (What If-optimalisatie): before writing new What If Shorts, read `GET /api/whatif/optimiser` → `brief`: keep its
  `keep` choices (hook, topic, target length `lengthSeconds`, end question) and make the `next` Shorts as listed, with
  their exact `Test: …` line in the library note, so every test arm reaches 6 Shorts at 48 h. Upload hours are set by
  the rotation (never move them by hand). Never conclude from fewer than 6 Shorts per group.
- 21 Dec (stats 02:30 UTC): 16 Shorts, 7,896 views, 5 subscribers. Since 18 Dec every Short lands at 934-1,340 views whatever the topic (neutron teaspoon 1,197, walk to the Moon 1,340, nearest star 1,297, ant size 1,193), so the channel now gets a steady test in the Shorts feed; the older ones stayed at 250-330. Keep 2-3 a day and the same style; the topic matters less than keeping the pace.
- 20 Dec: the video check held back What If 40 and 41 because their descriptions had numbers the sources line did not back (a 30% reflection with no source; 22 dB where only spreading gave 22 and absorption gave 17). Rule: every number in a description is either computed in the script or named in the Sources line, and where two numbers exist (with and without air) say which is which.
- 9 Dec: no What If channel in `/api/youtube/stats` yet, so no numbers; episodes 1-3 wait in the library. Once it has
  views, compare the first spoken line (ep 1 "twice as fast every second", ep 2 "ten times higher every time", ep 3
  "the Moon twice as close, again and again") and how much of each Short is watched, and write it here.
- 11 Dec (stats read 02:30 UTC): still 0 videos on the What If channel, 15 Shorts in stock (ep 1-15). YouTube Analytics
  for its Google project (565549122974) answers 403 "API not used in project or disabled": enable the YouTube Analytics
  API there, or watch time will never show for What If. Planned 2 a day from 12 Dec (calendar), not 3: Black Box showed
  that several Shorts a day on a young channel stay at 0-1 views (see 10 Dec above).
- 12 Dec, Jarne watched them: "the whole time a beeping sound, like a phone ringing: not good. And the sound is too loud:
  the voice is perfect, but the music is much too loud, you can't always hear the voice." The beep was `sfx_chime`: a
  pure ~385 Hz sine of 1 s with a hard start and stop, played on every number (1-3 times per step, 6-12 s of beep per
  Short in ep 3-18). Old mix: music only ~11 dB under the voice, plus chimes, then a dynamic loudnorm (-14.2 to -16.2
  LUFS). All 18 remixed (sound only, same video stream and timing, captions unchanged).
  Mix rule from now on, in `productions/whatif/mix.py` (every episode calls `render()`; `--audio-only` remixes under the
  existing video): no chime, drone, ping, jet whine or generated tone ever (`mix.py` refuses any effect but `wind` and
  `hit`); voice compressed 3:1 and on top (about -13.5 LUFS in the file); music low-passed at 7 kHz and ducked under the
  voice, about -28 to -31 LUFS (15-17 dB under the voice, 18-24 dB under it while he speaks); effects low-passed,
  about -29.5 LUFS; master -14.1 LUFS, true peak -1.5 to -1.9 dBTP. The native AAC encoder's PNS made +2 dBTP
  overshoots on whooshes: encode with `-aac_pns 0 -aac_tns 0`.

- 14 Dec 2026 (stats 13 Dec 23:41 UTC): first real numbers. What If 2 ("a ball dropped 10x higher every time", posted 13 Dec 16:30) 166 views on day 1; What If 1 (posted earlier) 0. Until 13 Dec almost nothing went out because library notes were cut at 500 characters and the auto-check rejected the descriptions; fixed 13 Dec, so the next days give the first fair comparison between topics.

- 16 Dec (ep28-30): Kokoro am_michael at speed 1.15 fits about 12-15 words per step; 7 steps of ~20 words ran 77-83 s, so keep secondary numbers on the cards only and do not say them. The twist "it wouldn't even notice" (ocean) ended stronger than the biggest number. Near a tipping point (ground at 99.5% of escape speed) results swing with small inputs: say the robust version aloud ("almost twice as far as the Moon") and keep the sensitivity in the note. Equator scenes need the view from above the North Pole. Check the contact sheet at full scale: the small one missed a label hidden under a figure.

- 20 Dec (stats 19 Dec 23:41 UTC, 14 Shorts live, 3 subscribers, 5,669 views): the channel took off on 18-19 Dec. The four Shorts of 18-19 Dec got 850-1,190 views within 1-2 days (neutron-star teaspoon 1,190, walk to the Moon 1,139, everyone jumps 1,080, coin from the Space Station 847), against 130-370 for 13-17 Dec, except "Earth twice as wide" (1,252, 51% watched). They share a hook with one everyday thing against something enormous (a teaspoon, a walk, a jump, a coin), so new questions start from a small familiar action or object at a giant scale (ep40 a shout, ep41 sunlight, ep42 a coin from the Burj Khalifa). Watched share (avgPercent) is not yet in for 18-19 Dec; the best so far are the Moon disappearing (113%, replays) and the Sun disappearing (95%): the "it vanishes" twist keeps people to the end.
- 24 Dec 2026 (stats 03:00 UTC): What If at 15,976 views and 10 subscribers (23 Dec: 12,669 / 9). Night of 24 Dec made ep 56-60 as labelled tests to fill the gaps in W1/W2/W4/W5/W6: 56 W4 short (gravity off, 45 s), 57 W2 body + W6 choice (cells in a line), 58 W1 claim opening without "What if" (rice per day), 59 W5 no subscribe line (Moon falls), 60 W4 short + W6 choice (heartbeats as steps). Judge them at 48 h against the 12:45/17:30 averages.
- 25 Dec 2026 (stats 01:41 UTC): 28 Shorts + 1 compilation, 18,023 views, 11 subscribers (24 Dec: 15,976 / 10). The
  floor broke on 23 Dec: every Short from 18 Dec up to 23 Dec 11:45 UTC landed at 1,010-1,379, but the six after it are
  far lower at the same or older age: lightning 386 (35 h), Milky Way 340 (31 h), Everest stairs 469 (28 h), ray of
  light 217 (13 h), Sun as a basketball 270 (10 h), car straight up 156 (7 h). What changed on 23 Dec: the hour
  rotation started (15:30, 22:00, 23:30 Prague instead of 17:30/20:30), a 4th upload went out that day, three of the
  six have a two-part title ("...? How long ...?"), and it is Christmas for a US audience (86%). One cause cannot be
  picked from six Shorts: the optimiser judges slots at 6 per group. Watch W3's stop rule (3 days under 800 on
  average = back to 2 a day, decision 29 Dec) and keep titles to ONE question. Night of 25 Dec made ep 61-65 on the
  optimiser's five arms: 61 short <=45 s (gold in one cube), 62 choice ending (every road in one line), 63 opening
  without "What if" (weight of a cloud), 64 disappears (oceans leave their salt), 65 body (body heat vs the Sun).
- 26 Dec 2026 (stats 00:41 UTC): first day back at 2 a day on fixed hours (25 Dec). 12:45 DNA in one line 481 views after
  ~13 h, 17:30 Earth as a basketball 158 after ~8 h. Before that, 22 Dec 1,024-1,149 per Short, 23-24 Dec (3-4 a day)
  206-542 with one 1,012 (12:45). Too early to say the views recover: compare the 48 h numbers of 25-28 Dec on 30 Dec.
  Both basketball-scale Shorts (Sun 292, Earth 158) are the weakest of their day: no third one. Ep 66 = the <= 45 s test.
- 27 Dec 2026 (stats 01:41 UTC; 19,833 views, 12 subscribers): second day back at 2 a day.
  25 Dec: DNA in one line 542 (38 h), Earth as a basketball 245 (33 h). 26 Dec: Earth as a black hole 272 (14 h), passenger
  jet to the Sun 754 in only 9 h, the best start since 23 Dec. One good start is no recovery yet; compare at 48 h on 30 Dec.
  "Jet to the Sun" is again an everyday thing against an enormous distance, like "walk to the Moon" (1,350). 34 Shorts
  wait (planned to 12 Jan), so one new one tonight: ep 67, a garden hose against the Grand Canyon (<= 45 s test).
- 28 Dec 2026 (stats 01:41 UTC; 21,090 views, 13 subscribers): third day back at 2 a day on fixed hours.
  25 Dec: DNA in one line 569 (58% watched), Earth as a basketball 257 (40%). 26 Dec: Earth as a black hole 322, passenger
  jet to the Sun 921 after 33 h. 27 Dec: dig to the centre with a shovel 418 after 14 h, drink the whole ocean 227 after 9 h.
  Against 223-545 on 23-24 Dec (3-4 a day; one tunnel at 1,015) and 1,024-1,379 before 23 Dec: a partial recovery at most.
  The spread is by topic (227-921 on the same two hours), so the hour or the number a day is not the whole story. An
  everyday thing against an enormous distance wins again; an abstract swap (Earth as a ball or a black hole) does not. Compare at 48 h on 30 Dec.
  33 Shorts wait, so one new one: ep 68, toy bricks to the Moon (choice ending; planned 13 Jan 17:30).
- 29 Dec 2026 (stats 01:41 UTC; 21,938 views, 13 subscribers): fourth day back at 2 a day on fixed hours. The seven Shorts
  since 25 Dec: DNA 572 (86 h), Earth basketball 257 (81 h), black hole 335 (62 h), jet to the Sun 940 (57 h), dig to the
  centre 494 (38 h), drink the ocean 256 (33 h), one-hour day 135 (9 h). The four past 48 h average 526, against 446 for the
  seven of 23-24 Dec (3-4 a day) and 1,010-1,379 before that: hardly a recovery. They stop growing after a day and a half,
  so the feed tests each one once and stops. Holiday week (US audience) still mixed in: judge again after 5 Jan.
  33 Shorts wait, so one new one: ep 69, the empty space in your body disappears (test topic=verdwijnt; the two
  "disappears" Shorts have the best watched share, Moon 113% and Sun 95%).
  Rendering: a killed Pool leaves a half-written jpg that KEEP=1 then skips; delete frames without the FFD9 end first.

## clipzss

- (To fill in: which campaigns and openings get views. 7 Dec: first clips 66-174 views in a day.)

## Thumbnails (29 Dec 2026, for every long video, every channel)
From 20 real thumbnails of young channels that took off (2-3 elements, 0-5 words, dark ground with a bright subject); what they do, not proof of cause. Mark an AI-made or metaphorical picture as such in the kit note.
1. One idea a stranger gets in one second.
2. One subject, about 40-60% of the picture.
3. 0-3 words, huge; try it without words first.
4. The title says the topic, the image shows the consequence or the absurd part; no repeated words.
5. Subject lighter or more colourful than its background, with a clear edge.
6. At most three main colours, one accent for the word or object that matters.
7. A face with a clear emotion or gaze, or an object that is plainly "wrong".
8. Bottom-right corner free for the duration.
9. Look at it at 168x94 between 8 competitors; not readable = redo.
10. Look at it at 100%: hands, edges, ears, letters, flags, maps.
11. Everything shown or claimed is in the video, preferably in the first minute; two sources per fact.
12. Real person = real, openly licensed photo with credit; make 2-3 clearly different versions and compare them.
- 30 Dec 2026 (stats 03:25 Prague), baseline before the new style: the 11 old-style What If Shorts posted 23-27 Dec, all older than 48 hours, have a median of 335 lifetime views (lowest 224, highest 940: "passenger jet to the Sun"). These are lifetime views, not views at exactly 48 hours, so slightly in favour of the old style. The new style starts 30 Dec 12:45 (Moon falls to Earth); compare the first six at 48 hours each (complete on 3 Jan 17:30 slot), not one video.
- 31 Dec 2026 (stats 02:41-03:24 Prague), new style against old style at EQUAL age: no new-style Short is 48 hours old yet, so the 48-hour question is still open (Moon reaches it 1 Jan 12:45, Air 1 Jan 17:30, the first six on 3 Jan). At 6 hours: Moon 962 and Air 701 views, against a median of 245 for the 15 old-style Shorts posted 23 Dec 16:30 - 29 Dec (lowest 118, highest 581), so both beat all 15. BUT the six old-style Shorts of 21 Dec 12:45 - 23 Dec 12:45 with a 6-hour figure had 973-1,117, so the new ones only reach the level the channel had before it dropped on 23 Dec. Two videos are a hint, not proof: the channel may also just be getting its reach back (the last old-style Short, the elevator to the Moon of 29 Dec, already went from 444 at 6 hours to 944 at 24 hours). At 1 hour: Moon 164, Air 398 (old, same 15: 40-206). Most views come in the first 6 hours: from 6 to 48 hours the old ones of 23-28 Dec grew by a median of 53%.
- 1 Jan 2027 (stats 03:25 Prague), new What If style, views so far: Moon fell 1,006 (about 39 h online), air disappeared 774 (34 h), Saturn 738 (10 h), gravity off 330 (15 h). None is 48 hours old yet, so the 48-hour question stays open until 3 Jan. So far against the old style: three of four are above the old median of 335 lifetime views, gravity just below it at 15 h. But the best old one of the last days (elevator to the Moon, 1,022) is level with the best new one, so the new look has not broken through the ceiling of about 1,000 yet; the subject (something huge in the sky) seems to matter at least as much. Watched share of the new ones is not in yet.
- 2 Jan 2027 (stats 03:30 Prague), new What If style, views so far: Moon fell 1,030 (64 h online), air disappeared 793 (59 h),
  gravity off 345 (40 h), Saturn 754 (35 h), wave in New York 609 (15 h), Yellowstone 443 (11 h). The two that passed 48 hours
  are both far above the old median of 335, but a good old one (elevator to the Moon) also reached 1,024, so the best has not
  risen; the weak ones got better. Views come almost all on the first day (Moon +24 on day 3). The pattern over six: something
  huge that comes at you (Moon, Saturn, wave) does 2-3 times as well as something taken away from your street (gravity).
  Verdict stays for 3 Jan 17:30, when all but the last two are past 48 hours.
- 2 Jan 2027 (RoamGem, YouTube read 04:41 Prague): "Tom's map to Dubrovnik is missing a bridge." 120 views after 9 h, the best Tom and Nina so far; Plitvice 35 (17 h), Dolomites
  23 (34 h), Amalfi 64 (41 h), the three with tabs in the title or first lines 13 to 15 after 58 to 82 h. Old stories for comparison: Zagreb to Split 1,134, Hallstatt 631. Opening with
  the place and one concrete fault keeps winning inside the series; one video is no proof yet. Check a rule in the park's own rules page too: Krka bans swimming at the falls, but
  names marked swimming areas elsewhere, so "at the falls" and never "in Krka".
