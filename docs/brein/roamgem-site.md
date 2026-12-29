---
title: "RoamGem: de site en de planner"
business: [roadgem]
tags: [roamgem, site, landing]
updated: 2026-12-29
---

# RoamGem: de site en de planner

Zie ook: [[roamgem-ads-videos]], [[kosten-planner]], [[klanten]], [[leren-overleg]]

RoamGem's code has its own rules in the repository roadgem (CLAUDE.md there): read both before touching the site.

## Regels

- Ads land on their trip (Jarne, 24 Dec, "doe alles maar ja" on marketing points 1 and 3; 6.4% CTR but ~1% of 224 visits planned a trip): each story ad links to the READY trip of its video, https://roamgem.com/trips/<tripId>?from_ad=<ad name> (`AdPlan.tripId`, `adLandingUrl(plan, name)` in `src/lib/roamgemAdsPlan.ts`; the trip ids in docs/roamgem-ads-plans-23dec.json, the same as RoamGem's `AD_TRIPS` for /go/<slug>); RoamGem shows "This is the trip from the video" with "Plan your own version". The planner and our trip pages are both our own landing (`isOwnLanding`): a link mismatch between them (also on the retargeting ad, which copies story-dolomites) is reported and fixed by `routify:ads_links`, never paused. Moving the live ads needs the plans merged into `roamgem.ads.videos` and one `routify:ads_links` run (new creatives, Meta re-reviews). New approved ads join the running test (Jarne, 24 Dec, "Ja, dat is goed. Doe maar." on RoamGem 48-50 story-bohinj, story-grindelwald, story-gordes, same €8/day and €168) via POST `/api/roamgem/ads/videos/add` (appends to `roamgem.ads.videos`, refuses a name already there; `appendChosenVideos`) and POST `/api/roamgem/ads/add` (task `routify:ads_add`, `addMissingAds`: only the missing ads, by name, in the existing ad set, switched on only while the test runs; never the campaign, ad set, budget, cap, targeting or existing ads; then `ads_verify`), not `ads_start` (which re-sends ACTIVE to the campaign and every ad).
