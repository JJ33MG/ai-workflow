// The learning trader (Jarne, 12 Dec): it journals every signal, studies its winners and losers, keeps only lessons that
// hold on later trades, judges each new signal itself and trades only its own decisions, on paper. Never with money:
// the €100 start is Jarne's decision once it beat BTC three weeks in a row.
// Design: docs/superpowers/specs/2026-12-12-learning-trader-design.md
import { LEARNER_ID, failed } from "./learnerActivity.js";
import { retrain } from "./learnerBrain.js";
import { runPostmortem } from "./learnerPostmortem.js";
import { runScoreboard } from "./learnerScoreboard.js";
import { reviewAdvice } from "./learnerInvest.js";
import { runRetroStudy } from "./learnerRetro.js";
import { collectFast, collectNews, collectResearch, collectSocial, collectX } from "./learnerSources.js";
import { paperDaily, paperMark } from "./paperPortfolio.js";
import { GECKO_PAUSE_MS, HL_PAUSE_MS, runPaperExitStudy } from "./paperExitStudy.js";
import { runLevers } from "./learnerLevers.js";
import { runMethods } from "./learnerMethods.js";
import { runResearch } from "./learnerResearch.js";
import { markTimeMachine, runTimeMachineStudy } from "./timeMachine.js";
import type { AgentDefinition, TaskHandler } from "./types.js";

/** Every job: a failure leaves the activity feed with what went wrong instead of "busy" forever. */
const tracked = (job: string, fn: TaskHandler): TaskHandler => async (p, ctx) => {
  try {
    return await fn(p, ctx);
  } catch (err) {
    await failed(job, (err as Error).message, ctx.taskId).catch(() => undefined);
    throw err;
  }
};

export const learnerAgent: AgentDefinition = {
  id: LEARNER_ID,
  name: "Lerende trader (papier)",
  phase: 1,
  businessId: "copy-trade",
  description:
    "Houdt een dagboek bij van elk signaal (gevolgd of niet) met wat er op dat moment bekend was, bekijkt elke nacht de grootste winnaars en verliezers, " +
    "bewaart alleen lessen die op latere trades standhouden, geeft elk nieuw signaal een score en volgt op papier alleen zijn eigen oordeel. Nooit echt geld.",
  dependsOn: ["database", "claude"],
  handlers: {
    postmortem: tracked("post-mortem", async (_p, ctx) => runPostmortem({ taskId: ctx.taskId })),
    postmortem_light: tracked("post-mortem", async (_p, ctx) => runPostmortem({ light: true, taskId: ctx.taskId })),
    retrain: tracked("hertrainen", async (_p, ctx) => retrain({ taskId: ctx.taskId })),
    scoreboard: tracked("scorebord", async (_p, ctx) => runScoreboard({ taskId: ctx.taskId })),
    advice_review: tracked("adviezen nakijken", async (_p, ctx) => reviewAdvice({ taskId: ctx.taskId })),
    // Outside information (Jarne, 12 Dec): free public sources, no key, no money.
    sources_fast: async (_p, ctx) => collectFast({ taskId: ctx.taskId }),
    sources_news: async (_p, ctx) => collectNews({ taskId: ctx.taskId }),
    sources_social: async (_p, ctx) => collectSocial({ taskId: ctx.taskId }),
    // Dormant without XAI_API_KEY; at most €0.35 a day (src/integrations/grokX.ts).
    sources_x: async (_p, ctx) => collectX({ taskId: ctx.taskId }),
    sources_research: async (_p, ctx) => collectResearch({ taskId: ctx.taskId }),
    // 16 Dec (Jarne approved €1 a day): its own web research every hour, cross-checked by two sources, capped per day.
    research_web: async (_p, ctx) => runResearch({ taskId: ctx.taskId }),
    // 16 Dec: the mini-brain: one new method a day, 7 days on paper next to the current setup (no Claude calls).
    methods: tracked("nieuwe methodes", async (_p, ctx) => runMethods({ taskId: ctx.taskId })),
    retro: tracked("retro-studie", async (_p, ctx) => runRetroStudy({ taskId: ctx.taskId })),
    // 12 Dec: the paper portfolio of €100 (paper only, never live).
    paper_mark: tracked("papieren portefeuille bijwerken", async () => paperMark()),
    paper_daily: tracked("dagbericht papieren portefeuille", async (_p, ctx) => paperDaily({ taskId: ctx.taskId })),
    paper_exits: tracked("verkoopmanieren testen", async (_p, ctx) => runPaperExitStudy({ taskId: ctx.taskId, pauseMs: GECKO_PAUSE_MS, hlPauseMs: HL_PAUSE_MS })),
    // 14 Dec: the self-improvement loop over every lever (paper only, no Claude or Grok calls).
    levers: tracked("hefbomen testen", async (_p, ctx) => runLevers({ taskId: ctx.taskId })),
    // 16 Dec: the time machine (observe only, paper): odds and a risk-based size next to every new paper entry, and the
    // weekly study of whether high odds really did better. Reads public candles; never decides, sizes or places a trade.
    timemachine: tracked("tijdmachine", async () => markTimeMachine({ pauseMs: 1_500 })),
    timemachine_study: tracked("tijdmachine-studie", async (_p, ctx) => runTimeMachineStudy({ taskId: ctx.taskId })),
  },
  taskInfo: {
    postmortem: "Elke nacht (03:31) de grootste winnaars, verliezers en een steekproef van de laatste 24 uur bekijken: waarom won of verloor elke trade, plus het slechtste moment van de eigen keuzes (7 en 30 dagen: waarom) en de overgeslagen trades die boven +50% sloten (waarom gemist), en kandidaat-lessen die daarna op nieuwe trades getest worden",
    postmortem_light: "Elke middag (15:31) een lichtere post-mortem van de laatste 12 uur",
    retrain: "Om de 4 uur: oudere trades bijhalen, de lessen opnieuw zoeken en testen op trades die ze niet zagen, en het model opnieuw trainen (walk-forward)",
    scoreboard: "Elke nacht (00:21) het weekscorebord: eigen oordeel tegen alles kopiëren en BTC per week; na 3 weken op rij beter dan BTC één bericht aan Jarne (hij beslist over de €100)",
    advice_review: "Elke ochtend (09:41) de crypto- en aandelenadviezen van 1 en 4 weken geleden nakijken tegen BTC en de wereld-ETF, en de beleggingslessen opnieuw testen",
    sources_fast: "Elke 5 minuten gratis buiteninformatie bewaren: trending coins en de hele markt (CoinGecko), boosts en profielen (DexScreener); elk signaal krijgt alleen wat vóór de instap bekend was",
    sources_news: "Elk kwartier de koppen van CoinDesk, Cointelegraph, The Block en Decrypt: welke coins genoemd worden en de toon (positief/negatief)",
    sources_social: "Elk uur vermeldingen van coins op Reddit (r/CryptoCurrency, r/SolanaMemeCoins, r/CryptoMoonShots) en in openbare Telegram-kanalen uit de instelling (standaard geen)",
    sources_x: "Alleen met een xAI-sleutel, standaard 3× per dag (02:14, 10:14, 18:14; instelling learner.grok): één Grok-vraag met X en het hele web over de laatste 8 uur. Eerst waarschuwingen (rug, scam, hack, …) en webnieuws over de open papieren posities en de coins met \"instappen\" of \"twijfel\" van de laatste 24 uur, dan de belangrijkste vermeldingen door bekende accounts (hoogstens 15, met likes en of het betaald lijkt). Hoogstens €0,35 per dag samen met de onderzoeksvraag",
    sources_research: "Alleen met een xAI-sleutel, standaard 1× per dag om 12:31: Grok zoekt op X en het web wat nieuw en nuttig is voor een lerende memecoin-trader (wat pumps, rugs en dumps voorafgaat, wanneer verkopen, nieuwe gratis databronnen). Ideeën alleen ter beoordeling; wat bij een bestaand kenmerk past, wordt een kandidaat-les die de walk-forward-test pas na vandaag beoordeelt. Alleen als er binnen de daglimiet ruimte blijft voor de marktvragen",
    research_web: "Elk uur van 07:27 tot 23:27 (Praag) eigen webonderzoek met een eigen daglimiet van hoogstens €1 (instelling learner.research, binnen het dagbudget van de Brain): één gerichte vraag over wat de trader nu het minst zeker weet (open papieren posities, de sterkste nieuwe signalen, een les bijna beslist, of nieuwe gratis bronnen en methodes). Een bevinding telt alleen als twee onafhankelijke websites hetzelfde zeggen (beide links bewaard); met één bron blijft ze \"onbevestigd\" en wordt nooit een les, kenmerk of papieren trade. Bevestigde bevindingen gaan als kenmerk \"onderzoek\" en eventueel als kandidaat-les naar de trader en in Overleg naar de collega's (markten, trading)",
    methods: "Elke ochtend (08:37) het mini-brein: één nieuwe methode (uit bevestigd onderzoek, van collega's in Overleg of uit eigen gaten) 7 dagen op papier naast de huidige aanpak, op signalen die ze nog niet zag; behouden als ze na kosten beter doet, anders losgelaten. Een behouden methode gaat als kandidaat-les in de walk-forward-test. Methodes kiezen alleen welke signalen, nooit de inzet: een grote, goed onderbouwde papieren inzet blijft mogelijk",
    retro: "Elke nacht (02:51) de retro-studie: overgeslagen winnaars boven +50% naast overgeslagen verliezers van 30 dagen, wat toen bekend was tegen wat pas nu bekend is (DexScreener); alleen wat toen bekend was gaat als kandidaat-les naar de test",
    paper_mark: "Elk kwartier de papieren portefeuille van €100 bijwerken: open posities prijzen, verkopen volgens de gekozen verkoopmanier (of met de trader) en de waarde van het uur bewaren",
    paper_daily: "Elke avond om 20:58: de dag van de papieren portefeuille bewaren (dashboard) en één regel in het avondoverzicht (21:05): waarde, resultaat van vandaag, open posities, tegen BTC",
    paper_exits: "Elke ochtend (06:47) manieren van verkopen testen op de gesloten trades van het dagboek (na kosten, op de nieuwste trades nagekeken) en per bron de beste kiezen voor de papieren portefeuille",
    levers: "Elke nacht (03:51) zichzelf verbeteren: de laatste 45 dagen van het dagboek opnieuw afspelen door de regels van de papieren portefeuille voor elke kandidaat-waarde van elke hefboom (instapscore, inzet, posities, dagverlies, trades per dag, verkoopmanier per bron, winst nemen, stop-loss, houdtijd, bronnen, marktfilter, coin-veiligheid) en een kleine willekeurige zoektocht naar combinaties. Een waarde wordt alleen vervangen als ze op het nieuwste derde, dat de keuze niet zag, meer oplevert na kosten, niet dieper daalt, minstens 30 trades heeft en geen toeval is; hoogstens 1 wijziging per nacht en 1 per hefboom per week, na een slechtere week automatisch terug. Alleen papier; een regel in het ochtendoverzicht als er iets veranderde",
    timemachine: "Elk half uur de tijdmachine (alleen kijken, papier): voor elke nieuwe papieren trade (patronen, Hyperliquid, lerende trader, papieren portefeuille, swing) de eigen koersgeschiedenis van vóór de instap 2.000 keer opnieuw afspelen: kans op winstdoel eerst, op de stop eerst of geen van beide, en de inzet die bij de stop precies het vaste papieren budget (standaard €5) zou verliezen, binnen de bestaande grenzen. Verandert niets aan welke trades genomen worden",
    timemachine_study: "Elke zondag (04:23): deden trades met een hoge gesimuleerde kans op het winstdoel het echt beter (winstkans, gemiddeld resultaat na kosten) dan die met een lage kans? Gaat als bewijs naar de post-mortem, de swing-retro en de patronen-uitleg; verandert niets vanzelf",
  },
  chatTasks: ["postmortem", "retrain", "scoreboard", "advice_review", "retro", "paper_mark", "paper_exits", "levers", "timemachine", "timemachine_study"],
  maxAttempts: { postmortem: 1, postmortem_light: 1, retrain: 2, scoreboard: 2, advice_review: 2, sources_fast: 1, sources_news: 1, sources_social: 1, sources_x: 1, sources_research: 1, research_web: 1, methods: 1, retro: 2, paper_mark: 1, paper_daily: 2, paper_exits: 1, levers: 1, timemachine: 1, timemachine_study: 1 },
};
