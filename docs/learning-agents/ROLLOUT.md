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

Already learning on their own machinery (not moved, they work): the learning trader (`learner*`, copy-trade, paper
only), the idea lab (`scout`), the Datawinkel agent (`datawinkel`). Skipped: stopped or parked businesses (Etsy POD and
digital, eBay, dropshipping, Kleurboeken).

## Order and per agent

### 1. YouTube channels: What If, The Sticks, RoamGem YouTube (agent `marketing`, businesses `whatif`, `cartoon-content`, `routify`/`roadgem`)

- KPIs: views on day 1 per Short, % watched (`avgPercent`), Shorts-feed share, subscribers gained per week, uploads per
  week; for long videos (Black Box) average view duration and minutes watched.
- Data: `youtube.stats` (views, day/week growth, watch time, traffic sources per video), the video library and its
  upload kits, `productions/LEARNINGS.md`.
- Research daily: hooks and formats that grow small faceless channels in the channel's niche (science what-ifs,
  animated family shorts, aviation documentaries), title lengths, Shorts-to-subscriber conversion, posting rhythm.
- Experiments within the rules: opening A/B (first second), title length, question vs statement, video length, posting
  time; all organic, posts still go through `videoCheck` and the autonomy toggle.
- Why first: the most data per day (every video is a data point within 24 h) and the autonomy rules already cover posting.

### 2. Clipping (agent `clipping`, business `clipping`)

- KPIs: verified views per clip, clips that reach a campaign's payout threshold, € earned per clip, campaign approval rate.
- Data: clip uploads and their YouTube/Instagram views (`youtube.stats`, `social.stats`), Content Rewards submissions.
- Research daily: which campaigns pay most per 1,000 views right now, which clip openings and lengths get pushed by the
  Shorts and Reels feeds, campaign rule changes.
- Experiments: moment selection (reaction vs punchline), caption style, length, posting moment within the 3 daily slots;
  never the same clip twice and always within the campaign's rules.

### 3. Crash Explainer (agent `crash-explainer`)

- KPIs: reply rate, positive reply rate, bounce and complaint rate (must stay low), orders per 100 e-mails, € per order.
- Data: `CrashEmail`, send events per mailbox, `CrashOrder`.
- Research daily: how US/UK personal-injury firms buy demonstrative evidence, pricing of competitors, deliverability
  rules (Gmail/Yahoo bulk-sender rules), legal limits per country (the country table stays the hard rule).
- Experiments: subject line and first line variants, demo choice, send window; only inside the warm-up curve, the
  country table and the bounce/complaint pauses. No change to volume without Jarne.

### 4. Beleggingsradar (agent `invest`, business `beleggen`)

- KPIs: report accuracy (did the top picks beat the broad ETF over 4/12 weeks, on paper), hit rate of alerts, false alarms.
- Data: the weekly radar scans and alerts it already stores, SEC/Yahoo prices.
- Research daily: factor evidence (growth, quality, insider buying) from studies with sources.
- Experiments: scoring weights tested out of sample on paper only. It never buys; no advice.

### 5. CEO and Debug (agents `ceo`, `debug`)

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
