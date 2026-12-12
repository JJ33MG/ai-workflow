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
- Autonomy (Jarne, 12 Dec, his checklist): agents may do these WITHOUT his approval, once a second agent has checked the work (sound, text, facts, no beeps, nothing off-screen) and with a daily overview to Jarne afterwards: YouTube uploads for Black Box, What If, The Sticks and RoamGem; RoamGem and All You Can Wish posts on Instagram and Facebook; clipzss Instagram reels; small RoamGem fixes and text improvements; new RoamGem SEO pages; new Etsy products and price/title changes from the numbers. Still his approval first: big visible RoamGem changes (screenshots), spending above the limit, new platforms or accounts. Trading/buying: never by Claude; a future trading agent may get a €100 budget from Jarne only after it has proven itself on paper. eBay is stopped (12 Dec). Until the auto-check is built, the Telegram approval stays in place.
- Approvals are visual (Jarne, 30 Nov): everything he must approve must be visible on Telegram itself: the product photo, the post's photo, the finished video (playable, with sound), or else a picture card that `requestApproval` draws. Never ask him to approve a plan or script as if it were the finished thing.
- Social posts (Jarne, 27 Nov): every post for every platform, also once automated, is first sent to Jarne on Telegram with the finished video or image itself, the caption and the platforms, and goes online only after his Approve tap. Never post without that approval. One exception (Jarne, 6 Dec): the clipping channel clipzss (business `clipping`) uploads its clips without approval, made at night and kept private; Jarne makes them public himself on the dashboard's Clips indienen page (Jarne, 7 Dec: Content Rewards takes a clip only within 30 minutes of going live) and submits them; every clip a different moment with its own opening, never the same clip twice, and always within the campaign's rules. Every video has sound (royalty-free music, e.g. Mixkit, or a trending in-app sound); never post a silent video.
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
