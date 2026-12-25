# Every agent learns: rollout plan

Jarne, 15 Dec: "Al mijn agents moeten op dezelfde manier als de handelsagent werken, om zichzelf constant te proberen
verbeteren." The shared machinery is `src/lib/learningLoop.ts` (evidence bank, experiments with Jarne's approval, lessons
with hard rules from code, versioned guidance and documents, scoreboard, per-agent daily cap). The first agent on it is
the RoamGem growth strategist (`src/agents/roamgemGrowth.ts`, dashboard page RoamGem, block "Groeistrategie").

How an agent joins (about half a day each, with tests):

1. A `LoopAgent` (id, business, `about`, KPIs, 8-12 research lenses, hard lessons) registered with `registerLoopAgent`.
2. A `*_metrics` function that turns numbers the Brain already stores into KPI values (no new external calls), recorded
   daily with `recordMetrics`.
3. Three schedule entries: daily (metrics, `advanceExperiments`, `runLoopResearch`), proposals at most twice a week
   (`runLoopProposals`), weekly `runLoopRetro` with one `toDigest` line.
4. The dashboard block `renderLearning(agentId, container)` on the agent's own page.

Rules that hold for every agent: cap €0.15/day by default (max €0.50, setting `learn.<agent>.settings`); learning never
spends or posts; a paid test is a proposal with an exact budget that Jarne approves and turns on himself; proposals go
through `requestApproval` (at most 2 a week); hard rules come from code and the retro can never loosen them.

## Onboarded

| Agent | Since | Jobs (Prague) | Dashboard |
|---|---|---|---|
| `roamgem-growth` (RoamGem growth strategist) | 15 Dec | `growth_daily` 05:23, `growth_propose` Mon+Thu 06:13, `growth_retro` Sun 06:33 | RoamGem, block "Groeistrategie" |
| `yt-whatif` (What If-coach, business `whatif`) | 15 Dec | `coach_daily` 04:03, `coach_propose` Tue+Fri 04:08, `coach_retro` Sun 04:13 | Cijfers per video, "Leren per kanaal" |
| `yt-sticks` (The Sticks-coach, business `cartoon-content`) | 15 Dec | `coach_daily` 04:28, `coach_propose` Tue+Fri 04:33, `coach_retro` Sun 04:48 | Cijfers per video, "Leren per kanaal" |
| `yt-roamgem` (RoamGem YouTube-coach, business `roadgem`) | 15 Dec | `coach_daily` 04:53, `coach_propose` Tue+Fri 04:58, `coach_retro` Sun 05:03 | Cijfers per video, "Leren per kanaal" |
| `crash-explainer` (its own agent, handlers `learn_*`) | 15 Dec | `learn_daily` 03:03, `learn_propose` Tue+Fri 03:08, `learn_retro` Sun 03:13 | Crash Explainer, "Leert elke nacht" |
| `mkt-apify-store` (Marketing & SEO Datawinkel, Store listings) | 15 Dec | `mkt_daily` 02:03, `mkt_propose` Wed+Sat 02:33, `mkt_retro` Sun 03:18 | Marketing & SEO; Datawinkel page |
| `mkt-crash-explainer` (Marketing & SEO Crash Explainer, crashexplainer.com) | 15 Dec | `mkt_daily` 02:08, `mkt_propose` Wed+Sat 02:38, `mkt_retro` Sun 03:23 | Marketing & SEO; Crash Explainer page |
| `mkt-roadgem` (Marketing & SEO RoamGem, roamgem.com) | 15 Dec | `mkt_daily` 02:13, `mkt_propose` Wed+Sat 02:43, `mkt_retro` Sun 03:28 | Marketing & SEO; RoamGem page, "Website & SEO" |
| `clipping` (clipzss, its own agent, handlers `learn_*`) | 16 Dec | `learn_daily` 02:18, `learn_propose` Tue+Fri 02:23, `learn_retro` Sun 02:28 | Clips indienen, "Leert elke nacht" |
| `invest` (Beleggingsradar crypto, its own agent, handlers `learn_*`; paper only) | 16 Dec | `learn_daily` 05:08, `learn_propose` Wed+Sat 05:13, `learn_retro` Sun 05:18 | Beleggen, "Leert elke nacht (op papier)" |
| `ceo` (CEO-agent, its own agent, handlers `learn_*`; internal tests only) | 16 Dec | `learn_daily` 03:38, `learn_propose` Mon+Thu 03:44, `learn_retro` Sun 03:48 | Agents, "CEO en Debug leren elke nacht" |
| `debug` (Debug-agent, its own agent, handlers `learn_*`; internal tests only) | 16 Dec | `learn_daily` 03:53, `learn_propose` Mon+Thu 03:58, `learn_retro` Sun 04:18 | Agents, "CEO en Debug leren elke nacht" |

What the later agents added to the shared machinery:

- Paper studies (`src/lib/paperStudy.ts`): split our own rows (videos, e-mails) in two by one feature, a winner only with
  enough rows per side and a clear gap; kept as a versioned doc `study` (shown in every block that has one, with segment
  tables) and turned into lesson signals in the Sunday retro, only when there is new data that week (2+ new videos, 20+
  new e-mails), so a lesson is kept only after it held in two separate weeks.
- `ownCostsOnly` on a `LoopAgent`: the daily cap counts only the loop's own calls (`<id>_…`), for an agent that also
  spends on its normal work under the same id (Crash Explainer's drafting).
- `learningOnly` on an `AgentDefinition` (the YouTube coaches): the derived business status (`lib/liveStatus.ts`) ignores
  it, so a channel does not show as running because its coach learned, nor as paused because its coach is off.
  (`roamgem-growth` does not set it yet; RoamGem's status comes from its launch line first, so it makes no difference now.)
- `renderLearningGroup(prefix, target)` in `src/dashboard/js/learning.js`: one block per learning agent whose id starts
  with the prefix, from the API list, so a new channel coach (e.g. Black Box) shows up without dashboard edits.

Notes per agent: the YouTube coaches read only `youtube.stats` (KPIs: views last day, views per new video, % watched,
watch time, Shorts-feed share, subscribers, uploads per week) and the video library (ready videos as the next choices);
they never upload or post. Crash Explainer reads `CrashEmail`, `CrashSendEvent` and `CrashOrder` (orders matched by the
firm's e-mail domain); its hard rules block any test on volume, warm-up, new countries or deceptive subjects; it never
sends, drafts or changes settings. Clipping (`src/lib/clipLearning.ts`, `src/agents/clipLearning.ts`) reads only what the clipping agent
stores: `clipping.posted` (campaign, platform, live, submitted), the video library note (footage window = length, video
type = opening), `youtube.stats` (clipzss channel, matched by video id) and `social.stats` (its reels, matched by
permalink). KPIs: clips made, % live, % submitted, median views per live clip, clips past 1,000 views, views per day;
the paper study splits by hook (question, length), clip length, podcast vs gameplay, live during the US day and platform,
with tables and lessons per campaign, opening type and platform. Hard rules: no reposts or breaking a brief, never more
clips per day or posting moments, no bought views; it never makes, posts, publishes or submits. Not measured yet: € per
clip and the campaign approval rate (Content Rewards payouts are not stored).
Beleggingsradar (`src/lib/investLearning.ts`, `src/agents/investLearning.ts`) reads its own daily `CryptoSnapshot`s and
the stored `CryptoCandle`s. KPIs: top 5 vs BTC after 7 and 30 days (signalCheck), the score's top vs bottom fifth, and
paper weights vs live. The score is split in its 7 parts (`scoreWith`; live weights give exactly the live score); the
paper study asks which signals predicted a coin beating BTC; every night 15 weight variants (each part left out or
doubled) are tested on 2 years of prices, weekly, first half to choose and second half to check. A proposal is chosen by
code (better in both halves, +0.5 %-point a week in the second), then the critic, then the hard gates; approved, only the
versioned `weights` doc (the paper score) changes for 28 days, measured as `paper_vs_live_7d` on the next reports; a
dropped test puts the earlier weights back. Never the live score, the report, the backtest or a holding; hard rules block
any buy/sell/order/leverage wording and any claim of certainty. The radar's stock part (SEC/Yahoo) is not on the loop yet.
CEO and Debug (`src/lib/opsLearning.ts`, `src/agents/opsLearning.ts`) read only what the Brain stores. Debug: the task table;
an incident is a task that failed at least once (failed or escalated now, done after a retry, dismissed with an error),
never a task cut off by a deploy (error starting "onderbroken door een deploy", see `SCHEDULED_TICKS` in `lib/tasks.ts`);
time to fix = the retry that succeeded, the first later done run of the same agent:type, or the dismissal. KPIs: incidents
(7 d), median hours to fix (14 d), open incidents, % saved by a retry, escalated, repeated patterns. CEO: the Telegram log
(`telegramEvents()` in `lib/notify.ts`, kept 7 days, so the 6 full days before today) against the policy's daily cap,
messages folded by the cap, approvals answered (% of those asked 1-8 days ago), median hours to answer, approvals waiting
48 h+. The daily step is a post-mortem: the same agent:type failing 2+ times in 7 days (Debug; the CEO only its own tasks),
the cap reached on 2+ days, or an approval kind left waiting 48 h+ twice (CEO) is one lesson candidate, voted only when the
pattern has a new incident (setting `learn.<id>.postmortem`), so a re-run never votes twice; the tables are its `study` doc.
Research only on Wednesday (one lens). Tests are internal proposals (retry policy, digest ordering, alert thresholds); an
approved one is implemented by a work block. Hard rules block hiding or auto-dismissing errors, more retries of tasks that
order, pay, post or mail, a higher budget, skipping approvals, more Telegram messages or the quiet hours, and more
"urgent". Their own cost only (`ownCostsOnly`): the briefing focus and the escalation diagnosis were renamed
(`briefing_focus`, `escalation_diagnosis`) so they no longer share the loop's `ceo_`/`debug_` prefix. The CEO keeps no role
tags in the Overleg; Debug has the role `ops`. Not measured yet: "digest lines Jarne acted on" (the digest has no per-line
feedback).
Not yet: The Black Box Files (one more `COACH_CHANNELS` entry once wanted), and a positive-reply KPI for Crash Explainer (replies are not labelled while `aiReplies` is off).

Marketing & SEO per business (Jarne, 15 Dec: "really important for all my businesses"; `src/lib/siteMarketing.ts`,
`src/lib/siteAudit.ts`, `src/lib/siteFetch.ts`, `src/agents/siteMarketing.ts`, API `src/marketingRoutes.ts`, dashboard
`src/dashboard/js/marketing.js`):

- One strategist per business with a `site` in `src/businesses.ts` (`{ kind: "website" | "store-listing", url, moneyPaths?,
  owner?, pages? }`), plus the games business once `productions/games/games.json` names a `publicUrl`. Agent id
  `mkt-<business>`, its night slot from `MKT_HOME` or, for a new business, the first minutes no other scheduled job starts in
  (`marketingSchedule(sites, others)`, 25 Dec), so a new business with a site needs no other edit. Stopped or parked businesses keep their agent and history; the business gate
  pauses them. YouTube channels keep their coaches.
- Evidence for free, no accounts: robots.txt, the sitemap (max 5 files, 5 MB), a stable sample of 25 pages (home, money
  pages, an even spread; `?lang=` copies skipped) and up to 40 internal links checked, every request on the business's
  own host only (`redirect: "manual"`, same-host redirects, 15 s timeout, byte caps). Per page: title, meta description,
  one h1, canonical, lang, hreflang (multilingual sites), viewport, JSON-LD valid, text in the HTML, a link to a money
  page, alt texts, weight, og:title, duplicate titles/descriptions. The Datawinkel: our public Actors from Apify's public
  API (no key; private ones skipped) with our own README (keywords from the strategy, example output, use cases, AI
  agents, price). KPIs: SEO score, % pages with all basics, broken links, sitemap pages, % with a money link, site
  issues; plus the business's own numbers copied from the agent that measures them (RoamGem users/trips/Plus from
  `roamgem-growth`, Crash Explainer replies/orders from `crash-explainer`; Apify users/runs from the API). The audit is a
  versioned doc `seo` (new version only when it changed).
- Strategy: a versioned doc `strategy` per agent (buyers, where they look, positioning, channels ranked, target queries,
  page ideas, technical, next steps, sources only from the evidence bank). First version by the cheap model; then only the
  Sunday retro revises it, and only when the strategy critic passes it. RoamGem's strategy stays with `roamgem-growth`
  (`SHARED_STRATEGY`): `mkt-roadgem` shows and uses it and only adds the site and SEO work, so no two agents write a
  RoamGem strategy.
- Proposals (Wed+Sat, max 3 a run, 6 a week; setting `mkt.<agent>.proposals`): exact texts, gates in code (own host,
  title 20-65, description 70-160, known KPI, no duplicate, hard rules: no link schemes, tricks, fake reviews; Crash
  Explainer never "forensic"), then the critic. Small RoamGem texts and new RoamGem SEO pages are approved "after check"
  (Autonomy rule) and go into the evening digest; the rest is ONE `requestApproval` per run (kind `site_marketing_batch`;
  his tap approves the batch, a rejection becomes a signal against the lesson). Approved proposals wait in
  `GET /api/marketing/queue` for the work blocks, which implement them (with the second-agent check for the autonomous
  ones) and call `POST /api/marketing/proposals/:id/done`. The agent never edits a site, posts or spends.
- Retro (Sun): a done proposal is measured after 7 days (KPI average since vs the 7 days before, kept at +5%); at most
  one signal per lesson per retro, so a lesson is kept only after real results in two separate weeks.
- Jarne's to-do (derived): per website a proposal to connect Google Search Console or Bing Webmaster Tools (free) for
  real ranking data; it disappears once `GOOGLE_SEARCH_CONSOLE_KEY` or `BING_WEBMASTER_API_KEY` exists. Reading them is
  not built yet (a new platform is Jarne's call).

Already learning on their own machinery (not moved, they work): the learning trader (`learner*`, copy-trade, paper
only), the idea lab (`scout`), the Datawinkel agent (`datawinkel`). Skipped: stopped or parked businesses (Etsy POD and
digital, eBay, dropshipping, Kleurboeken).

## Order and per agent

### 1. YouTube channels: What If, The Sticks, RoamGem YouTube (onboarded 15 Dec as `yt-whatif`, `yt-sticks`, `yt-roamgem`)

- KPIs: views on day 1 per Short, % watched (`avgPercent`), Shorts-feed share, subscribers gained per week, uploads per
  week; for long videos (Black Box) average view duration and minutes watched.
- Data: `youtube.stats` (views, day/week growth, watch time, traffic sources per video), the video library and its
  upload kits, `productions/LEARNINGS.md`.
- Research daily: hooks and formats that grow small faceless channels in the channel's niche (science what-ifs,
  animated family shorts, aviation documentaries), title lengths, Shorts-to-subscriber conversion, posting rhythm.
- Experiments within the rules: opening A/B (first second), title length, question vs statement, video length, posting
  time; all organic, posts still go through `videoCheck` and the autonomy toggle.
- Why first: the most data per day (every video is a data point within 24 h) and the autonomy rules already cover posting.

### 2. Clipping (agent `clipping`, business `clipping`; onboarded 16 Dec)

- KPIs: verified views per clip, clips that reach a campaign's payout threshold, € earned per clip, campaign approval rate.
- Data: clip uploads and their YouTube/Instagram views (`youtube.stats`, `social.stats`), Content Rewards submissions.
- Research daily: which campaigns pay most per 1,000 views right now, which clip openings and lengths get pushed by the
  Shorts and Reels feeds, campaign rule changes.
- Experiments: moment selection (reaction vs punchline), caption style, length, posting moment within the 3 daily slots;
  never the same clip twice and always within the campaign's rules.

### 3. Crash Explainer (agent `crash-explainer`; onboarded 15 Dec)

- KPIs: reply rate, positive reply rate, bounce and complaint rate (must stay low), orders per 100 e-mails, € per order.
- Data: `CrashEmail`, send events per mailbox, `CrashOrder`.
- Research daily: how US/UK personal-injury firms buy demonstrative evidence, pricing of competitors, deliverability
  rules (Gmail/Yahoo bulk-sender rules), legal limits per country (the country table stays the hard rule).
- Experiments: subject line and first line variants, demo choice, send window; only inside the warm-up curve, the
  country table and the bounce/complaint pauses. No change to volume without Jarne.

### 4. Beleggingsradar (agent `invest`, business `beleggen`; crypto onboarded 16 Dec, paper only)

- KPIs: report accuracy (did the top picks beat the broad ETF over 4/12 weeks, on paper), hit rate of alerts, false alarms.
- Data: the weekly radar scans and alerts it already stores, SEC/Yahoo prices.
- Research daily: factor evidence (growth, quality, insider buying) from studies with sources.
- Experiments: scoring weights tested out of sample on paper only. It never buys; no advice.

### 5. CEO and Debug (agents `ceo`, `debug`; onboarded 16 Dec)

- KPIs: incidents per week, time to fix, tasks retried vs failed, Telegram messages per day vs the cap, digest lines
  Jarne acted on.
- Data: task table, logs, `telegram` history, approvals.
- Research daily: little; mostly retro on own incidents (post-mortems), with a lesson per repeated failure.
- Experiments: retry policies, digest ordering, alert thresholds; internal only.

### 6. RoamGem app agent (agent `routify`) and Browsergames (business `games`, no agent yet)

- RoamGem app: users, trips, Plus, affiliate clicks per partner; research on affiliate partners and onboarding; tests on
  small text fixes (already allowed under Autonomy). Shares the scoreboard of `roamgem-growth`.
- Games: once a game is in Full Launch on CrazyGames: plays, retention, ad revenue per game; research on what CrazyGames
  promotes; tests on level design and thumbnails.

## Open points

- Each agent's KPIs are only as good as the stored stats: RoamGem does not yet report where a sign-up came from, so the
  growth agent can see views and users but not the link between them (asked as an open question in its strategy).
- Paid tests need Jarne to report the real spend (dashboard button "Gestart" stores the cost) until an ads API is read.
