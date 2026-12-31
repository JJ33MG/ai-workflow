// PlotFlight agent (25 Dec): its own outreach stream from hello@plotflight.com (lib/plotOutreach.ts says why it is apart
// from Crash Explainer's). At night it finds prospects and prepares drafts (lib/plotFeed.ts, 29 Dec); Claude reads every
// draft before it may leave, this only finds, paces and reads the inbox.
import { urgent, toDigest } from "../lib/notify.js";
import { beEstateFirms, findProspects, usLandFirms } from "../lib/plotFeed.js";
import { mailboxRound, sendPlotTick } from "../lib/plotSending.js";
import { mailEvents } from "../plotflightHost.js";
import { housePhotosTick } from "../plotflightPhotoRoutes.js";
import type { AgentDefinition } from "./types.js";

export const plotflightAgent: AgentDefinition = {
  id: "plotflight",
  name: "PlotFlight",
  phase: 5,
  businessId: "plotflight",
  description: "Zoekt 's nachts grondmakelaars met een kavel zonder video, verstuurt de nagelezen mails van PlotFlight aan grondmakelaars en makelaars, traag opgewarmd en alleen in hun werkuren, en leest de inbox van hello@plotflight.com. Uit tot de mailbox, het postadres en de schakelaar er zijn.",
  dependsOn: [],
  handlers: {
    send_tick: async (_p, { log }) => {
      const r = await sendPlotTick({ notify: (t) => urgent(t, { kind: "plotflight_send_pause" }) });
      if (r.sent) await log.info(`PlotFlight: ${r.sent} mail verstuurd`);
      return r;
    },
    house_photos: async () => housePhotosTick(),
    find_prospects: async (p, { log, signal }) => {
      const max = Number((p as { max?: unknown } | null)?.max);
      const be = (p as { country?: unknown } | null)?.country === "BE";   // Flanders, on request until its first mails were read
      const r = await findProspects({ firms: be ? beEstateFirms() : usLandFirms(), country: be ? "BE" : "US", max: Number.isFinite(max) && max > 0 ? max : undefined, signal });
      const drops = Object.entries(r.drops).sort((a, b) => b[1] - a[1]).map(([why, n]) => `${why} ${n}`).join(", ");
      const down = Object.entries(r.down).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([why, n]) => `${why} ${n}`).join(", ");
      await log.info(`PlotFlight-zoeker${be ? " (Vlaanderen)" : ""}: ${r.added} van ${r.target} concepten klaargezet, ${r.checked} sites bekeken, €${(r.costCents / 100).toFixed(3)}${r.stopped ? `; gestopt: ${r.stopped}` : ""}${drops ? `; afgevallen: ${drops}` : ""}${down ? `; geen antwoord door: ${down}` : ""}`);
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
    find_prospects: "Zoekt op werkdagen 's nachts grondmakelaars (OpenStreetMap, daarna alleen hun eigen site) met een actuele kavel zonder video en zet bewezen concepten klaar voor anderhalve verzenddag; keurt niets goed en verstuurt niets.",
    house_photos: "Woningfilm: bevestigt een bestelling waarvan de klant de pagina te vroeg sloot, en wist foto's die 48 uur niet afgemaakt zijn of 60 dagen geleden geleverd.",
    send_tick: "Verstuurt hoogstens één nagelezen mail per ronde, binnen de opwarmcurve en de werkuren van de ontvanger; niets zolang er één blokkering openstaat.",
    read_inbox: "Test de mailbox, verwerkt bounces en afmeldingen en toont elk antwoord en elk onbekend bericht op de PlotFlight-pagina.",
  },
  chatTasks: [],
  maxAttempts: { find_prospects: 1, send_tick: 1, read_inbox: 1, house_photos: 2 },
};
