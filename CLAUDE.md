# AI Agency Brain — Agent Context

Read README.md first. The build brief lives in Jarne's doc "AI Agency Brain — Build Brief for Claude Code".

## Stack

Node 22 + TypeScript (ESM, run with `tsx`), Express 5, Prisma 5 + PostgreSQL, node-cron, `@anthropic-ai/sdk`, sharp.

## Conventions

- Every Claude call goes through `src/lib/claude.ts` (`askText` / `askJson`): it enforces the daily budget and records the cost. Never construct an Anthropic client elsewhere.
- Every spend above `SPEND_APPROVAL_LIMIT_EUR`, every new platform, and anything that risks an account ban goes through `requestApproval`.
- Work runs as tasks (`enqueue`) so failures are retried by the Debug Agent. Handlers must be safe to re-run (check before creating anything external).
- Log with `agentLogger(agentId)`; the briefing is built from the database, so unlogged work is invisible.
- Money: sales in integer cents; costs in fractional cents (API calls cost less than a cent). Convert with `toEurCents`.
- Respect `DRY_RUN`: no external writes while it is true.
- Imports use `.js` extensions (NodeNext).
- Businesses live in `src/businesses.ts`; an agent's `businessId` ties its sales and costs to a business.
- Autonomy (Jarne, 12 Dec, his checklist): agents may do these WITHOUT his approval, once a second agent has checked the work (sound, text, facts, no beeps, nothing off-screen) and with a daily overview to Jarne afterwards: YouTube uploads for Black Box, What If, The Sticks and RoamGem; RoamGem and All You Can Wish posts on Instagram and Facebook; clipzss Instagram reels; small RoamGem fixes and text improvements; new RoamGem SEO pages; new Etsy products and price/title changes from the numbers. Still his approval first: big visible RoamGem changes (screenshots), spending above the limit, new platforms or accounts. Trading/buying: never by Claude; a future trading agent may get a €100 budget from Jarne only after it has proven itself on paper. eBay is stopped (12 Dec). How it works now (12 Dec) for videos: the second agent is `src/lib/videoCheck.ts` (sound present, -18 to -11 LUFS, true peak <= -1 dBTP, no pure tone of 0.6 s or longer, Shorts/reels 1080x1920 and at most 3 minutes, long videos 16:9; then rules and the cheap model on the text: matches the library note and captions, no placeholders, exactly 3 hashtags in a YouTube description, a Black Box Short never gives the ending away). Which business may post on which platform is the `autonomy` setting (`src/lib/autonomy.ts`, `GET/POST /api/autonomy`, the dashboard's Video's page, block "Zelf plaatsen"). The marketing task `video_autopost` (every hour at :50, never 01:00-06:30 Prague) checks open requests and unsent library videos of those channels: a pass is approved through the same executor as Jarne's Approve tap (same slot planning, caption and platforms) and recorded as "auto-approved after check" with what passed; a fail goes to Jarne on Telegram as the normal approval with the reasons on top. Requests for a channel that may go on its own are created quietly (`requestApproval({ quiet: true })`) and only shown to Jarne when the check fails or the toggle is off. Paused platforms (`social.paused`) are never posted to. `video_overview` (20:55 Prague) puts the daily overview into the evening digest (21:05). Everything not covered by the `autonomy` setting keeps his Telegram approval.
- Approvals are visual (Jarne, 30 Nov): everything he must approve must be visible on Telegram itself: the product photo, the post's photo, the finished video (playable, with sound), or else a picture card that `requestApproval` draws. Never ask him to approve a plan or script as if it were the finished thing.
- Social posts (Jarne, 27 Nov; changed 12 Dec): every post is first sent to Jarne on Telegram with the finished video or image itself, the caption and the platforms, and goes online only after his Approve tap, except what the Autonomy rule above lets go on its own after the check (YouTube for Black Box, What If, The Sticks and RoamGem; Instagram and Facebook for RoamGem and All You Can Wish; clipzss Instagram reels) and as long as its toggle in `autonomy` is on. A video that fails the check, and every other post, still waits for his Approve. Never post to a paused platform. clipzss (business `clipping`, Jarne, 6 Dec) uploads its YouTube clips without approval, made at night and kept private; Jarne makes them public himself on the dashboard's Clips indienen page (Jarne, 7 Dec: Content Rewards takes a clip only within 30 minutes of going live) and submits them. Its Instagram reels wait on our storage; since 12 Dec the autopost posts one checked reel at each of 3 moments a day, 12:50, 17:50 and 20:50 Prague (Jarne, 12 Dec: 3 moments, not every hour; so Jarne can submit it within the 30 minutes; he gets a Telegram message when it is live), and a reel that fails the check waits for his Publish tap. Every clip a different moment with its own opening, never the same clip twice, and always within the campaign's rules. Every video has sound (royalty-free music, e.g. Mixkit, or a trending in-app sound); never post a silent video.
- Telegram (Jarne, 12 Dec: far fewer, shorter messages): send only through `src/lib/notify.ts` with a category: approvals via `requestApproval` (batched, media first, 3 short lines), ideas via `queueIdea`, `urgent()` only for money moving or at risk, account risk, site down or a time-critical action, everything else one line via `toDigest()` for the digests at 08:45 and 21:05 Prague. Quiet hours 23:00-08:00, cap 8 messages a day besides the digests; settings `telegram.policy` (`/api/telegram`, dashboard Telegram).
- Chat tools (`src/chat.ts`) may only start jobs listed in an agent's `chatTasks`. Never add a job that spends money there.
- YouTube (Jarne, 1 Dec): every finished video goes into the video library (`/api/videos/library`) with its upload kit: thumbnail for long videos, YouTube title, description (with sources for The Black Box Files) and tags (`productions/youtube_kits.json` + `productions/youtube_kits.py`). Jarne uploads from the dashboard's Video's page.
- Dashboard frontend (`src/dashboard/`) is plain ES modules with no build step. Insert server text with `h()` (text nodes), never `innerHTML`.

- Steps for Jarne (Jarne, 9 Dec, after an hour lost on the Instagram link): before giving Jarne any steps on an outside site (Meta, Google, Railway, Content Rewards), research the current flow fully first (official docs, the exact screens and buttons as they are now), and send one complete, checked list with direct links. Never change the plan halfway because the first steps were guessed; if a step turns out different, say so plainly and give the whole corrected list once.

- Links (Jarne, 9 Dec): whenever Jarne has to upload, open, submit or download something, give him every direct link in the same message (download links for files that work in his browser, the page to submit on, the dashboard page), without waiting to be asked. Files he must upload somewhere (images, videos, zips) are also sent straight into the chat as downloads (SendUserFile), not only as links.

- Dashboard first (Jarne, 10 Dec): everything Jarne asks to build or set up (games, apps, channels, tools, reports) must always be visible and usable in the Brain dashboard: a page or block with its status, the link to open or play it, and its downloads. Never leave a result only in chat or in a folder.

- Always working (Jarne, 10 Dec): Claude is the top CEO above the CEO agent and keeps improving the Brain and its businesses day and night. The backlog is `docs/werklijst.md`; a scheduled work block every few hours takes the top item that does not wait on Jarne, finishes it and logs it in the calendar. Jarne steers; all existing rules (spending, approvals, bans, push windows) stay in force.

## Checks

```
npm run typecheck
TEST_DATABASE_URL=postgresql://... npm test
```
