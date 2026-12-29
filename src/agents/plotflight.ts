// PlotFlight agent (25 Dec): its own outreach stream from hello@plotflight.com (lib/plotOutreach.ts says why it is apart
// from Crash Explainer's). It writes nothing itself: Claude enters and reads every draft; this only paces and reads.
import { urgent, toDigest } from "../lib/notify.js";
import { mailboxRound, sendPlotTick } from "../lib/plotSending.js";
import { mailEvents } from "../plotflightHost.js";
import type { AgentDefinition } from "./types.js";

export const plotflightAgent: AgentDefinition = {
  id: "plotflight",
  name: "PlotFlight",
  phase: 5,
  businessId: "plotflight",
  description: "Verstuurt de nagelezen mails van PlotFlight aan grondmakelaars en makelaars, traag opgewarmd en alleen in hun werkuren, en leest de inbox van hello@plotflight.com. Uit tot de mailbox, het postadres en de schakelaar er zijn.",
  dependsOn: [],
  handlers: {
    send_tick: async (_p, { log }) => {
      const r = await sendPlotTick({ notify: (t) => urgent(t, { kind: "plotflight_send_pause" }) });
      if (r.sent) await log.info(`PlotFlight: ${r.sent} mail verstuurd`);
      return r;
    },
    read_inbox: async (_p, { log }) => {
      const r = await mailboxRound({ digest: (t) => toDigest("focus", t, { kind: "plotflight_inbox" }) });
      if (r.error) await log.warn(`PlotFlight-inbox: ${r.error}`);
      const m = await mailEvents().catch((e: Error) => ({ checked: 0, problems: [] as string[], reason: e.message }));
      for (const p of m.problems) { await log.warn(`PlotFlight: klantmail niet aangekomen: ${p}`); await toDigest("focus", `PlotFlight: klantmail niet aangekomen: ${p}`, { kind: "plotflight_mail" }); }
      return r;
    },
  },
  taskInfo: {
    send_tick: "Verstuurt hoogstens één nagelezen mail per ronde, binnen de opwarmcurve en de werkuren van de ontvanger; niets zolang er één blokkering openstaat.",
    read_inbox: "Test de mailbox, verwerkt bounces en afmeldingen en toont elk antwoord en elk onbekend bericht op de PlotFlight-pagina.",
  },
  chatTasks: [],
  maxAttempts: { send_tick: 1, read_inbox: 1 },
};
