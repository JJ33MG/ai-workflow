---
title: "Beleggen en papierhandel"
business: [beleggen, copy-trade]
tags: [beleggen, etf, trader]
updated: 2027-01-02
---

# Beleggen en papierhandel

Zie ook: [[leren-overleg]]

## Regels

- New investment agent (Jarne, 2 Jan: "Ik weet dat ik al een beleggingsagent heb, maar ik wil dat je die eigenlijk compleet verwijdert en een nieuwe maakt met de prompt die ik hier heb doorgestuurd"): the old investor, crypto report and robo are gone; agent `belegger` (Global Investment Intelligence) replaces them, his full assignment is in `docs/beleggen/opdracht-1-master.md` and `opdracht-2-aanbevelingen.md`. His situation first: no personal advice before the eight needed answers are there (form on the page Beleggen). Every figure with source, period and day; facts, estimates and forecasts apart; code counts the points, a model only reads and words; a company gets "kopen overwegen" only after the committee argued for and against. It never buys or sells; real money is his decision. His own amounts stay in the database: never in a model prompt, a log, a message or the repo. Belgian citizenship is never taken as Belgian tax residency; a local tax adviser checks before a sale or a move. How it works: `src/agents/wealth.ts`, `src/lib/wealth*.ts`, `src/integrations/markets.ts`, `src/wealthRoutes.ts`, page `src/dashboard/js/wealth.js`; prices 08:27, 13:27 and 18:27, companies Saturday 04:47, a report on the 1st at 07:37, rounds every 20 minutes for at most €0.30 a day; first research rebuilt with `src/scripts/wealthBuild.ts`.
- Trader research (Jarne, 16 Dec): the learning trader has its own research budget of €1 a day (within the daily Claude budget) to search the web every hour for new sources and signals and cross-check every finding against at least one other source before it becomes a lesson or a paper trade; free sources run as often as useful. It keeps improving itself all the time: learn from mistakes, but never by taking less risk on principle: calculated risk, size by edge and conviction (a very strong, well-evidenced bet may take a large share of the €100 paper portfolio). Paper only; it never trades real money.
- Trader mistakes (Jarne, 21 Dec, after 5 identical BROK buys in one second and no sale after an X scam warning: "onderzoek waarom; alles altijd dubbel checken; het mag een keer fout zitten, maar dan moet je daaruit leren"; "begin terug met de €80 die we nog hebben"): the paper trader never opens the same coin twice, double-checks every entry (safety + fresh scam warnings), exits on credible scam evidence, never lets dead positions block new trades, and turns every loss into a recorded lesson. It keeps trading on paper with what is left; standing still is a failure too.
- Copy traders: choose them on the past, judge them on what came after (Jarne, 29 Dec: "een groep van 5 of 6 traders … die wel echt winstgevend kunnen zijn voor ons, als wij gewoon die kunnen volgen"): paper only. Our own proof why: 23 Hyperliquid traders picked on their last 90 days showed +€1,441 in the backtest over those same days and −€20 over 1,629 paper trades afterwards. So a trader counts only on a period that was not used to choose them. Everyone is compared with everyone one by one over the same months, as one leaderboard, not in groups (Jarne, 29 Dec: "iedereen moet tegen elkaar 1 keer staan … een soort van leaderboard").
