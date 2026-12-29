---
title: "What If"
business: [whatif]
tags: [youtube, what if]
updated: 2026-12-29
---

# What If

Zie ook: [[youtube]]

## Regels

- What If long videos (Jarne, 21 Dec: "elke week één lange what-if-compilatie met alles wat we deze week besproken hebben"): every week one 16:9 compilation of that week's What If Shorts (chapters, thumbnail, sources), for watch hours and higher pay per view; every new Short ends with a subscribe nudge. What If uploads 2 a day at the old fixed hours, 12:45 and 17:30 Prague (Jarne, 25 Dec, after the six Shorts since 23 Dec fell from ~1,000 to 150-470 views: "misschien is het goed om even terug naar het oude upload-ding te gaan; er worden nu 3 of 4 per dag geüpload en daarvoor was het minder, maar ze pakken nu niet meer zoveel views"): no third slot, no rotating hours and no upload-hour tests on What If until he says otherwise (`UPLOAD_SLOTS.whatif`, `slotsNow` in `src/agents/youtubeUpload.ts`; `compactPlan` re-slots uploads planned on a dropped slot). Before 25 Dec: 3 uploads a day (12:45, 17:30, 20:30 Prague; Jarne 21 Dec: "vanaf nu ook 3 uploaden per dag"; since 23 Dec the What If-optimalisatie rotates each of the 3 over its band's candidate hours until 6 Shorts per hour are measured at 48 h, then keeps the winner: `src/lib/whatifOptimiser.ts`, `src/agents/whatifOptimiser.ts`, docs/youtube-waarom-whatif-dec-2026.md (c)) and until 30 Dec about 40 new Shorts (5 a night; then back to 3 a night).
- What If gets its own professional look (Jarne, 29 Dec: "of we What If niet een beetje beter kunnen maken, visueel … niet hetzelfde als The Sticks, maar gewoon wel even professioneel"): own identity, same calculated facts and voice; first one proof to Jarne, then compared with the old look in views at 48 h, since it is our strongest channel. Approved (Jarne, 29 Dec, on the proof "What if the Moon stopped moving and fell to Earth?": "Ja, maak het vanaf nu in deze stijl voor wat if"): every new What If Short uses productions/whatif/kit2.py + worlds.py; its library note starts with "Nieuwe stijl" and such a Short goes before the old ones in the queue (`goesFirst`, src/lib/postSlot.ts).
- What If: only the new style (Jarne, 29 Dec: "begin maar gewoon direct met de nieuwe stijl te uploaden, je mag de rest echt gewoon allemaal schrappen … maak gewoon al 5-6 video's in dezelfde stijl"): the 12 old waiting ones left the queue, the old-style week compilation included (kept in productions/whatif/geschrapt_29dec_avond.json); the weekly long video goes on with new-style Shorts.
