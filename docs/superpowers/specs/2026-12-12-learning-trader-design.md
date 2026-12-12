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
