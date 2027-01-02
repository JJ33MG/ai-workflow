# Tom & Nina ("31 tabs"): the RoamGem series

Jarne, 29 Dec 2026, on the first one (Venice to Lake Bled): "In deze aard moeten we blijven verder maken. En gewoon altijd onze
positieve kanten tonen van RoadGem." Every RoamGem Short is in this kind from now on. Two friends make the same trip: Tom plans it in
31 browser tabs, Nina in RoamGem. Tom is funny, never stupid or pitiful; Nina never gloats. They are drawings and a sketch, never
real customers, and never the family of The Sticks. (The older story reels: SERIES.md.)

## What stays and what changes
| Always the same (the viewer knows us in a second) | New in every episode |
|---|---|
| Tom (orange hoodie, round glasses, one stiff hair), Nina (red jacket, sunglasses on her head) | the place and the world (sea, forest, town, road) |
| type, colours, captions on top, place label, sticker outline | the disaster in Tom's version |
| real page of a really planned trip, never a made-up screen | the RoamGem reasons that win |
| "Tom closes the laptop" → "Restore 31 tabs?" → "Don't, Tom." | camera and pace |
| end card "Plan yours free, roamgem.com", "Know a Tom? Send him this." | metre, tempo and instruments of the music |

## Rules
1. **The trip comes first.** Plan it live (as our own traffic), read the page, then write. What a free visitor does not SEE on the page, we do not
   say: the trip's data also holds `notes` and `tips` ("Check tide tables", "Book tickets online") that no page shows. Check on the page, not in the API.
   **A film never suggests RoamGem knows something it does not** (a tide, a queue, a free parking space). Let Nina do that part herself and say so
   (episode 2: "And the tide? She looked that up herself.").
2. **Every fact has a second source**, or it is said as "RoamGem's plan". Sources disagree? Leave the number out (episode 2: how long the
   Mont is an island: "an hour" in one official place, "a few hours" in two others, so the film says neither).
3. **At least two reasons to use RoamGem** per episode; tolls or costs in at most one of four.
4. **Free is free, paid is paid.** Free: the whole trip without account or card, day by day and by the hour, cost per day, the best gem of
   each day with its Google rating, places to sleep with rating, changing the plan, opening a day in Google Maps or Waze, warnings
   (low-emission and ZTL zones), sending the trip. Paid (Trip pass, Plus): all gems, filters, the cheapest toll-free route, PDF. Never show
   the locked gems as if a visitor gets them; the card we show is the open gem of that day.
5. **30-38 seconds.** Famous place in the first line; the first joke before second 5, a real turn before second 11 (viewers leave at 11-16 s).
6. No jokes about victims, other visitors, a people or a real business. No planning time ("in 30 seconds"). No live claim for a date
   (tide, traffic, queue, price) that RoamGem does not know.
7. Photos on our page (gems, hotels) are Google's: not in the film. Cut the card below the photo or cover it (`bedPic`); draw the place ourselves.
8. Lines of at most about 9 words. Tom's line is the reverse of Nina's ("dinner by the water" / "a parking space. It's in Naples.").

## Make one, step by step
`T=productions/roamgem_reels/tabs`, `W` = a new work folder outside the repo with `cap/ c2/ assets/ bg/ vo/`.
1. **Trip**: `python3 $T/plan_trip.py $W/trip.json "Naples, Italy" "Amalfi, Italy" 3 2027-06-08 2027-06-11 hotel` → trip id.
2. **Page**: `NODE_PATH=/opt/node-tools/node_modules node $T/capture.cjs $W/cap ama <id> 3` → the page per day (3x) and its texts with positions.
   Read all days. List: hours, open gem per day, places to sleep, warnings. Check each fact you want elsewhere.
3. **Script**: `epN.json` (`voice`: key, text, mood, pause after, speed, optional spoken spelling). Five hooks, take the strongest, it is the title.
   Keys `e1` `e3` `z1` are the fixed ending. Check names with the voice's own phonemes (`voicekit._kokoro().tokenizer.phonemize(text, "en-gb")`):
   "Mon San Mishell", "Noyshvanstyne" (a dash or a loose "sht" is spelled out letter by letter).
   Voice: `/tmp/claude-0/tts/bin/python $T/vo2.py $W N` (any python with Kokoro, see voicekit.py). Too long? Drop a line, do not speed up.
4. **Footage**: only clips on the Brain's own storage (`/files/stock/pixabay-<id>.mp4`). Search the stock tool with `{"save": false}`, then save
   ONLY the chosen clips through `"ids"` (a broad search that saves filled the disk on 29 Dec). No Pexels scraping. Note the ids in `epN.js`.
   Is the clip really that place? If not sure, do not put the place's name on it.
5. **Cards and frames**: add a case to `shots.sh`, run `bash $T/shots.sh $W N`, look at every card (no half line of text at the bottom).
6. **Pictures**: `epN.js` sets `EP = {bg, img, flash, cap, build()}`; a scene is `scene(start, async (t, u) => …)`, t = film time, u = scene time.
   Ready to use: `kit.js` (person, tab, laptop, phoneProp, car, cow), `common.js` (bg, pageCard, phoneScreen, ring, finger, stars, place, tabStorm,
   popup, reachArm, endWords), `props.js` (sea, sand, deckChair, gull, rampart, chateau, carTop, carFront, busFront, ztl, tree, clock, back2,
   paintedHouse, waterfall, bedPic; since episode 5 camperFront, camperSide, barrier, measure, marmot, peaks, firs, tentPic; since 6 domino, lakes, church; since 7 skyG, sunset, dusk, bridge, booth, stamper, cableCar, lookout;
   since 8 palm, motel, gator, swamp, ruin, humps, giants; since 9 shuttle, rails, wheelProp, noCars; since 10 snowPeaks, hairpins, snowman, snowfall, bobble). New things go in `props.js` for the next episode. Captions: `*gold*`, `|word` starts a new row;
   A = the spoken words, B = shorter and readable without sound.
7. **Stills first**: `EP=N node $T/render.cjs $W a out_dir 0.1,2,4.5,…` for A and B; look at them side by side before any full render.
8. **Sound**: `epN_sound.py` on `band.py` (our own instruments and effects, nothing to clear). Music out where a joke lands (`quiet`).
   Voice at least 9 dB above the bed (it prints this per line).
9. **Render** one at a time (about 6 minutes each): `EP=N node $T/render.cjs $W a $W/sil_a.mp4`, then `python3 $T/epN_sound.py $W a $W/sil_a.mp4 out_A.mp4`; the same with b.
10. **Captions file**: `python3 $T/srt.py $W out_A.srt` (for A on YouTube).
11. **Check**: `bash $T/check.sh out_A.mp4 sheet.jpg` and the list below. Then clean up `bg/`, `c2/` and the silent films.

A = with voice (YouTube), B = captions and louder music, no voice (Instagram, Facebook).

## Checklist (everything twice)
- [ ] The trip page opens, and every number, hour and rating on screen and in the voice stands on it
- [ ] Second source per fact in the note; unconfirmed facts are out or named
- [ ] Nothing paid shown as free; no planning time; no claim for a date
- [ ] First line = famous place + something wrong; joke before second 5; two reasons to use RoamGem
- [ ] Contact sheet clear without sound; essentials not in the lowest 400 px or the right 120 px
- [ ] After a rest day the dates and costs move, the gems do NOT (30 Dec): never show the gem of a moved day
- [ ] The plan's own text agrees with its own route (31 Dec: "lunch in Neum" while the route takes the bridge); if not, plan again and report the mistake
- [ ] No half line of text in a card, no caption with one lonely word on a row
- [ ] 1080x1920, 30 fps, 30-38 s, -14 LUFS, peak at most -1 dBTP, no tone of 0.6 s or longer (a `ding` is too long: use `short(ding(..))`)
- [ ] Different world, camera, pace and music from the last three
- [ ] Somebody listened to the names in the voice

## Text with the upload
Title = the hook. Description, in this order:
```
Plan yours free: roamgem.com/plan
The trip in this video: roamgem.com/trips/<id>
<2-3 lines: what is in the plan, with the hours or the gem>
<one honest line: Tom and Nina are a sketch; what to check yourself>
#three #hashtags #exactly
```
Links in a Shorts description are not clickable; the link in the channel's profile is.

**The note for the library holds every fact of the title, the description AND the social caption with its source** (the automatic text check reads only
the note), also "free without an account" (planning works without signing in and one trip is kept free), and further: the trip link, what is a joke,
the clip ids, the five hooks and which one was used. With every episode also hand over the social caption (Instagram, Facebook) and the YouTube tags.

## Used
| Ep | Trip | Title (hook) | Tom's disaster | Reasons shown | World, camera, music |
|---|---|---|---|---|---|
| 1 | Venice → Lake Bled `cmy8ve5rq0049snwjtd0tik5r` | Tom has 31 tabs open for Lake Bled. Nina has one. | two tabs disagree at a fork, sold-out hotel, #REF! in his sheet | every day planned, free gem, three places to sleep, cost of the day, the hour for the boat | mountains and lake |
| 2 | Paris → Mont-Saint-Michel `cmy8xcil5003r4jad8f07xour` | Tom read 31 tabs about Mont-Saint-Michel. Not one about the tide. | the sea takes his deck chair; five times round a roundabout | hour by hour, free gem on day 1, a day for the old walls | wide, calm sky and rising water; waltz |
| 3 | Munich → Neuschwanstein `cmy8xh0if00494jad0seh4lvj` | Tom is at Neuschwanstein. His ticket is in tab 23. | queues for the toilets; sleeps under two tabs | hour + ticket link, free gem, three places to sleep | forest and castle, upward and a whip pan; Bavarian march |
| 4 | Naples → Amalfi `cmy8xjyeq00614jad365gilog` | Tom has been in Amalfi for 3 hours. He's still in the car. | the coach, the ZTL camera, a parking space in Naples | hour by hour, ZTL warning, free gem | blue coast, locked windscreen against wide views, a clock; tarantella |
| 5 | Innsbruck → Cortina, campervan `cmy9lj3tj001411wwf53dawsg` | Tom's Dolomites campervan is 3 metres high. The car park isn't. | a barrier of 2.1 m, air out of the tyres (2.98 m), the pass in reverse, a night under the barrier | planned for a campervan, a campsite with rating every night, day by day | pale peaks, up and down, evening and night; whistled western |
| 6 | Zagreb → Split `cmy9ljh9b001711ww36ogum26` | Tom added one night at Plitvice Lakes. 31 tabs fell over. | 31 tabs as dominoes, at the hotel a day late | one tap adds a day and the dates move along, the cost too, free gem | terraced lakes and a boardwalk, sideways; pizzicato and mallets |
| 7 | Split → Dubrovnik `cmyb115rl003dfyytkbf40ksb` | Tom's map to Dubrovnik is missing a bridge. | a map from 2019, another country, two border posts that stamp his tabs, the sunset in his mirror | the route on the page's own map, hour by hour on two days, free gem | one long sunset and a white bridge; pulls back, from above, along the bridge; mandolins in 3+3+2, a stamp as drum |
| 8 | Edinburgh → Inverness `cmyb108aj0023fyytdqwvpv7x` | Tom booked a hotel near Loch Ness. It's in Florida. | the wrong Inverness; an alligator he takes for Nessie | three places to sleep with ratings, hour by hour, free gem | grey Highlands against candy-coloured Florida; fog that lifts, waterline, up the trees; jig on a reed and a ukulele |
| 9 | Geneva → Zermatt `cmycgdcmp000816m4gp3x410w` | You can't drive to Zermatt. Nobody told Tom. | a no-cars sign, the car on the roof of the train, a steering wheel in the coach, level 2 of the car park | the hour that says where to park and which train, three hotels with ratings, free gem | white peaks, a red and white train, along the rails; brass oompah on the rhythm of the wheels |
| 10 | Merano → Como, Stelvio `cmycgrv9y00rdpchtio3c8ixo` | The Stelvio Pass is closed in April. Tom went anyway. | an avalanche, an ice scraper against the mountain, hairpin 2 of 48, dinner with a snowman | the page warns that the road is closed on your dates, a way round, free gem, a boat on day 3 | white and blue against a warm lake; up the wall of snow; waltz on plucks with sleigh bells, mandolin for Nina |
| 11 | Zadar → Split, by way of Krka `cmydvwyhz003f10sb1j6h52me` | Tom brought an inflatable duck to Krka. Swimming is banned at the falls. | the sign lands next to him, a tab from July 2016, the duck floats off to the sea | hour by hour on two days (boardwalks, then the sandy beach), three places to sleep with ratings | emerald water and a yellow duck; drifts downstream with it; calypso on marimba plucks, the duck squeaks |

## Open ideas (plan the trip first; drop the idea if the page does not carry it)
- **Lofoten, next in line**: "Tom is waiting for the sunset in Lofoten. It's June." (midnight sun). The plan of 2 Jan (`cmydvwyng003p10sb09mytyda`, Narvik to Reine by Svolvær and
  Henningsvær, 4 days from 14 June) has on day 4, 19:00 "Dinner and midnight sun at Reine harbour", but its day 1 was never written: retry that day or plan again once the planner works,
  and check the dates of the midnight sun in Reine in a second source first.
- (Scotland went to episode 8, Split to Dubrovnik to episode 7.) "Move tonight's stop" on the trip page is still unused as a reason, in any country.
- **Slovenia or Austria in the rain**: Tom's 31 tabs all say sunshine. Check first what the page says about weather, and never promise a forecast.
- **Paris by car**: Tom has a table for eight and no way in (low-emission zone). Reason: warnings on the page. Read the page's own text first.
- **Prague to Dresden with children**: the back seat asks "are we there yet?" on every tab. Reasons: stops near the route, games for the road.
- **Lisbon to Algarve by electric car**: Tom's cable is 2 metres short. Reason: planned for an EV. Check first what the page says about charging.
- **Tom tries it**: Tom plans his first RoamGem trip, and closes 31 tabs for real. Keep it for episode 9-12, when viewers know the joke.
- **Hallstatt**: the village has more visitors than parking spaces; Tom circles the lake. Hallstatt did 631 views in the old style. Read first what the page says about where to park.
- **Trolltunga or Preikestolen in sandals**: Tom's tab says "short walk". Reason: the hour-by-hour day. Check first what the page says about the hike, and its length in a second source.
- **Send this to your Tom**: Nina e-mails Tom the trip; he opens it in 31 tabs. Reason: share the trip.
- A short address per film (`roamgem.com/go/<slug>`) is easier to say and to remember than a trip id; it needs a small change on the site.

## What we do not know yet
2 Jan, 04:41: YouTube: 1 Lake Bled 14 (82 h), 2 Mont-Saint-Michel 13 (58 h), 3 Neuschwanstein 15 (65 h), 4 Amalfi 64 (41 h), 5 Dolomites 23 (34 h), 6 Plitvice 35 (17 h), 7 Dubrovnik **120** (9 h).
The best of the series names a famous place and one concrete thing that is wrong there ("is missing a bridge"), no tabs. Episode 11 follows that. Still far below the best old stories; verdict 4 Jan.
1 Jan, 04:41: YouTube views so far: 1 Lake Bled 14 (57 h), 2 Mont-Saint-Michel 12 (33 h), 3 Neuschwanstein 15 (40 h), 4 Amalfi 49 (17 h), 5 Dolomites 12 (9 h). The best old stories: Zagreb to Split
without tolls 1,125, Hallstatt 631, Garda 296. Those titles are a famous place plus one concrete surprise, without "Tom" as the first word. Episodes 9 and 10 open that way (the place first, Tom second). Verdict on the whole format: 4 Jan.
31 Dec: at equal age (9 to 33 hours) episodes 1-3 have 8 to 14 views on YouTube, the old stories 19 to 983 (LEARNINGS.md); none is 48 hours old yet, look again on 2 Jan.
31 Dec, 18:41: episode 1 (48 h) 16 views on YouTube, 2 (23 h) 12, 3 (30 h) 15; episode 4 already 38 after 7 h. Episodes 1-3 joke about
tabs in the title or first lines, episode 4 opens with the place and what goes wrong there. On Facebook the format reaches as many people as the old stories
(62, 198, 222, 106 against 149-284). So for new episodes: no "tabs" in the title or the first two lines; open with the famous place and
the concrete thing that goes wrong; the 31 tabs come after that. Not proven yet (one episode against three): episodes 5, 7 and 8 open that way, 6 does
not. Compare at 48 hours on 4 Jan and decide then.
Which hook and which reason work: fill in the views and the average time watched at 48 hours per episode here, and let that choose the next one.
