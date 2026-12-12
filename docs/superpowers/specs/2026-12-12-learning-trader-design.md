# Learning trader — design (approved by Jarne, 12 Dec 2026)

## Why
Jarne wants a trading agent that learns to *think*, not one that blindly copies traders. After two weeks of paper
copy-trading no strategy beats holding BTC after costs (memecoin copying: 18% winners; Hyperliquid winners: −0.2%).
He wants an agent that works day and night, studies every winner and loser, finds out *why*, keeps only lessons that
hold up, and judges each new trade itself. Same for investing (stocks, crypto). Goal: once proven, he gives it €100.

## Goals
- A trade journal: every trade the agent follows or skips, with everything known at entry (coin type, age, liquidity,
  buyers, trader and their form, market context: BTC trend, fear/greed, volatility, time of day, news) and the outcome
  (win/loss, size, duration).
- Continuous work: collecting data and scoring trades around the clock; post-mortems every night (biggest winners,
  biggest losers, random sample), written from the data of that moment, ending in candidate lessons.
- Lessons are only kept when they hold on trades the agent had not seen yet (out-of-sample, walk-forward). Lessons that
  stop holding are dropped. The "brain" is the list of lessons that hold, with their numbers.
- Its own judgment per new trade: score 0–100 from a model trained on all past trades plus the tested lessons →
  enter / skip / doubt, with a one-line reason. On paper it follows only its own decisions.
- Investing: every stock and crypto call (daily advice: buy gradually / wait / not) is reviewed afterwards the same way;
  lessons go into the same brain. Stocks and crypto are updated every day (no more weekly radar).
- Scoreboard, updated daily on the Beleggen page: its own decisions vs blind copying vs holding BTC, after costs, with
  number of trades and the lessons added/dropped; a visible activity feed ("what it is doing now").

## Readiness rule (Jarne's words)
The agent is ready for the €100 when, **three weeks in a row**, its own paper decisions (after costs) had a higher
weekly return than holding BTC that week. The Brain then tells Jarne with the numbers; Jarne decides and funds it.
Until then: paper only. Claude never trades or buys; the live start is Jarne's action.

## Non-goals / anti-goals
- No live trading before the readiness rule is met and Jarne funds it.
- No "explanations" kept as lessons without out-of-sample confirmation (story-telling on noise is the main failure).
- No spending above the daily Claude budget: heavy work is computation; Claude writes post-mortems a few times a day
  with the cheap model.

## Approach
Build on what exists (src/lib/copytrade*.ts, exitSim, marketContext, crypto signals/backtest, radar): add a journal
table, a nightly post-mortem task, a lesson store with walk-forward tests, a scoring model (simple, explainable:
logistic regression / rule scores), a decision step in the paper trader, a weekly-vs-BTC scoreboard and the readiness
check, daily stock radar, and a dashboard section.

## Paper portfolio of €100 (approved by Jarne, 12 Dec 2026)
Starts with €100 on paper at deploy (the first quarter-hourly mark) and follows only the trader's own "instappen".
- Rules (`src/lib/paperPortfolio.ts`): stake by score (60 → €2, +€1 per 10 points, at most €5 and 5% of the equity),
  at most 5 open, no new trades after −€10 in a Prague day, one position per coin. Costs: Hyperliquid 0.1% each way;
  a Solana coin pays half of Jupiter's quoted buy-and-sell round trip plus 1% each way; otherwise 3% each way.
- Safety per coin (`src/lib/tokenSafety.ts`): GoPlus (EVM) and RugCheck's full report (Solana), free and keyless, stored
  as features at entry; never enter on a honeypot, sell tax above 10%, an active mint authority on Solana, an owner who
  can change balances, or top-10 holders above 80%.
- Late entry and confirmation: DexScreener's 1h/6h change before our entry (`voorloop`, `voorloop6u`) and the good
  wallets that bought the coin within 30 minutes (`goedekopers`), as features for the model and the lesson search.
- Exits (`src/lib/paperExits.ts`, `src/agents/paperExitStudy.ts`): with the trader, half at +100% (Hyperliquid +10%)
  then with the trader, the ladder with a 30% (3%) trailing stop, a trailing stop alone, 24 hours. Replayed every morning
  on the journal's closed trades on hourly candles (Hyperliquid, GeckoTerminal), after costs; per source the best on the
  older two thirds is used only when it also beats selling with the trader on the newest third.
- Tables `PaperTrade`, `PaperEquity` (hourly), `PaperDay`; jobs `paper_mark` (every quarter hour), `paper_exits`
  (06:47), `paper_daily` (21:05, one Dutch Telegram message); dashboard block at the top of Beleggen and Copy-trade.
- Never live: no live-trading code path is called; Jupiter is asked for a quote only.
