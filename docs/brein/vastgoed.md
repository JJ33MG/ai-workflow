---
title: "Vastgoedagent (European Real Estate Intelligence)"
business: [beleggen]
tags: [vastgoed, beleggen, onderzoek]
updated: 2027-01-02
---

# Vastgoedagent (European Real Estate Intelligence)

Zie ook: [[beleggen]], [[kosten-planner]], [[dashboard-todo]]

## Regels

- Real estate agent, the assignment (Jarne, 1 Jan, two long texts kept word for word in `docs/vastgoed/opdracht-1-master.md` and `docs/vastgoed/opdracht-2-configuratie.md`: "Het is de bedoeling dus dat we een agent beginnen maken. Alle instructies staan hierin, gelieve het te volgen en geen fouten te maken"): research in English, everything he reads in Dutch. Nothing invented: every number with its source, period and the day it was read; asking price is not a sold price, advertised rent is not received rent; two sources that contradict each other are both shown and the more cautious one counts; too little known means no score. Code calculates and scores (weights of his text: net rent 20, rise 15, value 15, rent demand 10, economy 10, financing 10, risk 10, tax 5, exit 5), never a model. Never a gross yield as the return, never a loan abroad taken for granted. First countries (phase 1), then cities, then homes; all phases are built without asking in between (2 Jan, below). Before sums about his own money it asks him his cash, income, loans, reserves, tax residence and wished debt.
- Always running, for a decision later (Jarne, 1 Jan: "dan maak ik gewoon een nieuw blad voor deze agent. Het is eigenlijk gewoon iets dat constant moet aan het lopen zijn. Constant zichzelf slimmer maakt, zijn eigen data ook bijhoudt … dat kan binnen 6 maanden zijn, dat kan binnen een jaar zijn, dat kan binnen 3 jaar zijn. Dat ik wel gewoon echt al een goede beslissing kan maken"): agent `vastgoed`, page Proeven → Vastgoed. Every 20 minutes it looks whether its money of the day (€0.30) has room for a round: the weakest number that weighs most is looked up by two searches that do not know each other; every fifth round reads what changed in tax, rent and loan rules of a country on top, and looks the numbers it touches up again. Every Saturday 05:27 all official tables (Eurostat, ECB, World Bank, OECD; free), a new ranking and why countries moved, and a test backwards of which signs really came before rising prices. Table `EstateFact` is only added to, never changed or emptied; `EstateSnapshot` keeps every ranking. It never contacts a seller, signs, pays or buys; real money is his decision.
- Phase 2, the cities, is allowed (Jarne, 2 Jan, on the question whether the cities in the ten chosen countries may start: "Ik begin maar aan fase 2"): 71 cities in Ireland, Lithuania, Cyprus, Poland, Croatia, the United Kingdom, Bulgaria, Romania, Portugal and Italy, the 20 points of his text per city, a ranking of 30.
- Build both agents whole, no questions per phase (Jarne, 2 Jan: "Vraag mij niet meer welke fases te doen. Bouw het maar gewoon gans. Net zoals dat je de real estate agent gans moet bouwen en de beleggingsagent. Gewoon allebei gans bouwen. Mij niet meer vragen"): every phase of his assignment is built one after the other without his yes in between, and he hears about it when it works. This replaces "the next phase only after his yes". Still his: buying, investing real money, contacting a seller, and spending above €20.
