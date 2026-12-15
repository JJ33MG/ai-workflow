// The swing test on paper (Jarne, 15 Dec): a second, separate paper strategy next to the learning trader, with the same
// coins, data, costs and self-improvement, on daily candles (2 weeks to 12 months, an exit plan per position, realised
// profits partly into BTC). Paper only: nothing here can place an order or move money; Jarne decides about real money.
import { swingFailed, SWING_ID } from "./swingActivity.js";
import { runSwingLevers, runSwingRetro } from "./swingLearn.js";
import { swingDaily } from "./swingPaper.js";
import type { AgentDefinition, TaskHandler } from "./types.js";

const tracked = (job: string, fn: TaskHandler): TaskHandler => async (p, ctx) => {
  try {
    return await fn(p, ctx);
  } catch (err) {
    await swingFailed(job, (err as Error).message, ctx.taskId).catch(() => undefined);
    throw err;
  }
};

export const swingAgent: AgentDefinition = {
  id: SWING_ID,
  name: "Swing (papier)",
  phase: 1,
  businessId: "copy-trade",
  description:
    "Tweede papieren strategie naast de lerende trader: dezelfde Hyperliquid-coins en kosten, maar op dagkaarsen (2 weken tot 12 maanden). Elke positie krijgt bij de instap een verkoopplan, " +
    "gerealiseerde winst gaat deels naar BTC, en hij verbetert zichzelf op dezelfde manier (hefbomen op een walk-forward-terugblik, post-mortem, lessen). Nooit echt geld.",
  dependsOn: ["database"],
  handlers: {
    swing_daily: tracked("swing_daily", async (_p, ctx) => swingDaily({ taskId: ctx.taskId })),
    swing_levers: tracked("swing_levers", async (_p, ctx) => runSwingLevers({ taskId: ctx.taskId })),
    swing_retro: tracked("swing_retro", async (_p, ctx) => runSwingRetro({ taskId: ctx.taskId })),
  },
  taskInfo: {
    swing_daily: "Elke nacht (03:21) na de dagelijkse slotkoers: dagkaarsen van de Hyperliquid-coins bijwerken (gratis), de nieuwe dag beslissen op papier (instappen op de opening met een verkoopplan, stops, winstname, tijdstop, winst deels naar BTC), de waarde bewaren, de regels opnieuw afspelen op de geschiedenis, en één regel in het ochtendoverzicht met de swing-test, de lerende trader en BTC",
    swing_levers: "Elke zondag (04:21, na de hefbomen van de lerende trader): elke hefboom van de swing-test (gemiddelden, uitbraak, stop, meeschuivende stop, winstname, tijdstop, risico, posities, winst naar BTC, filters) testen op 18 maanden dagkaarsen; alleen een waarde die op de nieuwste zes maanden beter is na kosten, niet dieper daalt, genoeg trades heeft, in 2 van de 3 delen voor ligt en geen toeval is, wordt gebruikt; na 4 slechtere weken terug",
    swing_retro: "Elke zondag (04:41): post-mortem van de gesloten swing-trades (hoeveel R, hoeveel teruggegeven, welk deel van het verkoopplan verkocht) en de lessen testen op nieuwere trades (behouden of schrappen)",
  },
  chatTasks: ["swing_daily", "swing_levers", "swing_retro"],
  maxAttempts: { swing_daily: 2, swing_levers: 1, swing_retro: 1 },
};
