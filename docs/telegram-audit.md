# Telegram audit (12 Dec)

Jarne asked for far fewer messages, short ones, and more overview. This is what the Brain sent before the change, where it
came from, and where it goes now (`src/lib/notify.ts`).

## How the numbers were found

There was no record of sent Telegram messages: `notify()` sent and forgot, and `ChatMessage` holds only the dashboard chat.
The counts below come from production (https://ai-workflow-production-4c95.up.railway.app, read on 12 Dec 18:00):

- `/api/logs?agent=…` (last 100 log lines per agent; marketing covers 8–12 Dec, clipping only 12 Dec, the others 1–2 weeks):
  every sender writes a log line next to its message ("Morning briefing sent", "Scout: 3 idee(ën)", "Op YouTube (…)",
  "Instagram-reel online", "Zelf plaatsen: … naar Jarne", …);
- `/api/approvals` (13 pending: 10 YouTube videos, 3 Facebook/Instagram posts; details median 957, max 1,238 characters);
- `/api/briefing/preview` (the morning briefing: 7,051 characters, 64 lines);
- `/api/copytrade/reports/…` (the evening copy-trade report: 5,831 characters, sent as 2 messages);
- `/api/invest/crypto/notes` (the 08:41 crypto note: 1,776–2,462 characters);
- the schedule (`src/scheduler.ts`) for what runs daily or weekly.

From now on every message is recorded (setting rows `tg.log.*`, shown on the dashboard page Telegram), so the next audit
can count exactly.

## Before: every kind of message

| # | Kind | Sender | When (Prague) | Typical length | Per day |
|---|------|--------|---------------|----------------|---------|
| 1 | Morning briefing | `agents/ceo.ts` briefing | 07:00 | ~7,000 chars, 64 lines | 1 |
| 2 | Scout ideas: header + 3 ideas | `agents/scout.ts` | 08:00 | header 1 line; ideas ~900–1,500 chars each, with sources | 4 |
| 3 | Crypto report | `agents/investCrypto.ts` crypto_daily | 08:13 | ~1,500–2,000 chars | 1 |
| 4 | Crypto research note | `POST /api/invest/crypto/notes` (outside routine) | ~08:41 | 1,800–2,500 chars | 1 |
| 5 | Crypto backtest | `agents/investCrypto.ts` | Sun 08:37 | ~1,500 chars | 0.14 |
| 6 | Stock radar (top 5 US + EU with reasons and risks) | `agents/invest.ts` radar_scan | weekdays 18:07 | ~2,500 chars | 0.7 |
| 7 | Stock alerts for holdings | `agents/invest.ts` radar_alerts | weekdays 08:13 | short; only with notes | ~0 |
| 8 | Content Rewards campaigns + buttons | `lib/crScout.ts` via clip_scout | 08:45 | ~800 chars, 6 buttons | 0.5–1 |
| 9 | clipzss "clips ready" | `agents/clipping.ts` clip_digest | 18:31 | ~300 chars | 1 |
| 10 | Reel live, submit within 30 min | `agents/clipping.ts` publishInstagramClip | on Publish / autopost | ~150 chars | 1–16 (16 on 12 Dec, Publish all) |
| 11 | Reel failed | same | on failure | ~150 chars | rare |
| 12 | "Op YouTube gezet" per upload | `agents/youtubeUpload.ts` | each upload | 250–400 chars | 3–12 (avg ~7) |
| 13 | Videos found on the channels | `agents/youtubeUpload.ts` sync | 6-hourly | ~200 chars | ~0.2 |
| 14 | Approval: media + "Jouw akkoord nodig" with full details | `lib/approvals.ts` announce (autopost, meta_posts, agents) | any time | photo/video + 800–1,200 chars | 2 messages each; 12 Dec: 19 videos sent back by the autopost check |
| 15 | "gaat niet vanzelf online" note (seen approvals) | `lib/autopost.ts` | hourly at :50 | 200–400 chars | part of #14 |
| 16 | "Clip gaat niet vanzelf op Instagram" | `lib/autopost.ts` | hourly 12–22 | 200–300 chars | rare |
| 17 | Video autopost overview | `lib/autopost.ts` video_overview | 20:15 | 800–1,500 chars | 1 |
| 18 | Copy-trade paper report | `agents/copytrade.ts` report | 20:00 | ~5,800 chars (2 messages) | 2 |
| 19 | €100 paper portfolio | `agents/paperPortfolio.ts` paper_daily | 21:05 | ~400 chars | 1 (since 12 Dec) |
| 20 | Video publish failed (Instagram/Facebook) | `lib/socialVideo.ts` | on failure | 500–700 chars | ~0.5 |
| 21 | Tasks failing 3× + Claude diagnosis | `agents/debug.ts` | every 30 min | 400–1,000 chars | ~0.3 |
| 22 | RoamGem viral playbook / video scripts | `agents/routify.ts` | Mon 07:40 / Mon-Wed-Fri 09:20 | 300–700 chars | 0.6 |
| 23 | Marketing weekly review | `agents/marketing.ts` | Mon 09:00 | ~500 chars | 0.14 |
| 24 | RoamGem feedback / server error | `POST /api/routify/event` | on event | 100–1,500 chars | rare |
| 25 | Railway deploy failed / crash | `POST /hooks/railway/:secret` | on event | ~150 chars | rare |
| 26 | Live copy-trade buy/sell (Solana, Hyperliquid) | `agents/copytradeLive.ts`, `copytradeHl.ts` | on trade | ~120 chars | 0 in the logs of 29 Nov–12 Dec |
| 27 | Learner "3 weeks better than BTC" | `agents/learnerScoreboard.ts` | once | ~500 chars | once |
| 28 | Printify setup | `agents/printifyFlow.ts` | once | ~800 chars | once |
| 29 | Replies to his commands and taps | `lib/telegram.ts` polling, `commands.ts` | on his action | `/status` 7,000 chars; approve reply 100–400 | on demand |

**Total before:** about 30–40 unsolicited messages on a normal day, most of them several hundred to 7,000 characters.
On 12 Dec, with the autopost and Publish all: about 60 (16 reel messages, ~25–38 for the 19 videos the check sent back,
the 2-part copy-trade report, the briefing, 4 Scout messages, and the rest).

## After: where each kind goes now

| Category | What | How |
|----------|------|-----|
| Approval | #14 (every approval) | Queued; the `ceo:telegram_tick` (every 5 min) sends them: one approval = its photo/video/card with 3 short lines and the buttons in one message; several = one album + one message with numbered lines and ✅/❌ per item. An approval with several pictures (products, before/after) goes alone. Full details on the dashboard (Beslissingen, "ℹ️ Meer"). |
| Idea | #2 | One message per idea, 5 lines (💡 title, Wat, Verdienen, Kost, Risico) with 👍 Ja / 👎 Nee / 🕐 Later. No header. The Scout prompt asks for short fields. |
| Urgent | #10, #11, #25, #26 | Sent at once, also at night, one or two lines. Reels going live together within a minute become one message. |
| Morning digest 08:45 | #1 (one focus sentence), #3, #4, #5, #7, #8 | One short line each, grouped per business. |
| Evening digest 21:05 | #6, #9, #17 (now 20:55), #18, #19 (now 20:58), #27 | One short line each. |
| Next digest | #12, #13, #15, #16, #20, #21, #22, #23, #24, #28 | One short line each. |
| Reply | #29 | Still at once; `/status` and `/brief` now answer with the digest as it would look now; approve/reject replies are one or two lines; `/approvals` and "📥 Toon wat wacht" show the waiting approvals visually. |

Rules on top: quiet hours 23:00–08:00 (only urgent; approvals and ideas wait for the first tick after 08:00); at most 8
separate messages a day besides the digests (urgent always goes but counts; above the cap approvals and ideas fold into the
next digest, which shows "(+N in het overzicht)", "🟡 N wachten op jouw akkoord" and a "📥 Toon wat wacht" button).
Settings: `telegram.policy` (`GET/POST /api/telegram`, dashboard page Telegram).

**Estimated after:** 2 digests + at most 8 other messages (typically: 1–2 approval batches in the morning, 3 ideas,
2–4 approval batches in the afternoon) + reels going live beyond the cap. A normal day: about 8–12 messages, every one
short; a heavy day with many reels: up to ~15. The remaining big source is the clipzss rule (one checked reel per hour
12:00–22:00, each must be submitted within 30 minutes); bundling reels into 2–3 fixed posting slots would cut that to
2–3 messages, but changes when reels go live, so that is Jarne's call.
