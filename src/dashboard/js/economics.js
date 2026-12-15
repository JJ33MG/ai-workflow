// "Kosten vs. opbrengst" (backlog, 12 Dec): per business, per week (Prague) what it cost and what it brought in, with
// the verdict over the last 4 complete weeks. GET /api/economics/weekly?weeks=8; server text only through h().
// The Brain never stops a business on this; a stop candidate is a line in the Monday morning digest and Jarne decides.
import { api, eur, empty, fill, h, liveStatus, state, statusPill, table } from "./core.js";

export const VERDICT = {
  verdient: { status: "ok", label: "Verdient" },
  investering: { status: "off", label: "Investering" },
  verlies: { status: "warn", label: "Verlies" },
  stopkandidaat: { status: "error", label: "Stopkandidaat" },
  stil: { status: "off", label: "Stil" },
  algemeen: { status: "off", label: "Algemeen" },
  gestopt: { status: "off", label: "Gestopt" },
  geparkeerd: { status: "off", label: "Geparkeerd" },
};
/** Jarne stopped or parked it (15 Dec): already decided, so not in the stop-candidate count. */
const decided = (b) => b.verdict === "gestopt" || b.verdict === "geparkeerd";
const GROUPS = [["claude", "Claude API"], ["grok", "xAI / Grok"], ["imagine", "Beelden en video (imagine)"], ["other", "Overig"]];
const weekLabel = (w) => {
  const d = new Date(`${w.monday}T12:00:00Z`);
  return `wk ${Number(w.key.slice(6))} (${d.toLocaleDateString("nl-BE", { day: "numeric", month: "short", timeZone: "UTC" })})${w.complete ? "" : " · loopt"}`;
};
// A stopped business stays in the table while it has numbers in the shown weeks (its history), else only in the line below.
const active = (b) => b.totals.costs > 0 || b.totals.revenue > 0 || (b.verdict !== "stil" && !decided(b));

function cell(c) {
  if (!c.costs.total && !c.revenue) return h("td", { class: "num muted" }, "–");
  return h("td", { class: "num nowrap" },
    h("strong", {}, eur(c.net)),
    h("div", { class: "muted" }, `k ${eur(c.costs.total)}${c.revenue ? ` · o ${eur(c.revenue)}` : ""}`));
}

/** What the business is now (derived, lib/liveStatus.ts), under its name. */
function nowLine(id) {
  const b = state.data?.businesses?.find((x) => x.id === id);
  return b ? h("div", { class: "muted" }, `Nu: ${liveStatus(b).label}`) : null;
}

/** The page's blocks for one report from the server (exported for the test). */
export function economicsView(d) {
  const shown = d.businesses.filter(active);
  const quiet = d.businesses.filter((b) => !active(b) && !decided(b));
  const off = d.businesses.filter((b) => !active(b) && decided(b));
  const stop = d.businesses.filter((b) => b.verdict === "stopkandidaat");
  const sum = (f) => d.businesses.reduce((n, b) => n + f(b), 0);
  return [
    h("div", { class: "panel" },
      h("h2", { class: "flush" }, "Laatste 4 volle weken"),
      h("p", {},
        h("strong", {}, eur(sum((b) => b.last4.costs))), " kosten · ", h("strong", {}, eur(sum((b) => b.last4.revenue))), " opbrengst · ",
        h("strong", {}, eur(sum((b) => b.last4.net))), " netto",
        stop.length ? ` · ${stop.length} stopkandidaat${stop.length > 1 ? "en" : ""}: ${stop.map((b) => b.name).join(", ")}` : " · geen stopkandidaten"),
      h("p", { class: "muted flush" },
        `Oordeel over ${d.verdictWeeks.join(", ")}. Verdient: netto meer dan €0. Investering: kost geld maar is pas gestart (minder dan 30 dagen) of zit in de lancering. ` +
        "Stopkandidaat: elke week kosten en €0 opbrengst. Gestopt of geparkeerd: door jou beslist, nooit een stopkandidaat; de cijfers blijven zichtbaar. Verlies: kost meer dan het opbrengt, maar niet elke week of met wat opbrengst. " +
        "Alleen bedragen die echt geboekt zijn; kosten van de agents voor het hele bedrijf (marketing, CEO, scout …) staan onder Algemeen. " +
        "De Brain stopt niets zelf: een stopkandidaat komt maandag als één regel in het ochtendoverzicht en jij beslist.")),
    h("div", { class: "panel" },
      h("h2", { class: "flush" }, "Netto per week"),
      h("p", { class: "muted flush" }, "Per week: netto, met daaronder k = kosten en o = opbrengst. Weken lopen van maandag tot zondag (Praagse tijd)."),
      shown.length
        ? table(["Bedrijf", ...d.weeks.map(weekLabel), "Totaal", "Oordeel"],
          shown.map((b) => h("tr", {},
            h("td", {}, h("strong", {}, b.name), nowLine(b.id)),
            ...b.weeks.map(cell),
            h("td", { class: "num nowrap" }, h("strong", {}, eur(b.totals.net)), h("div", { class: "muted" }, `k ${eur(b.totals.costs)} · o ${eur(b.totals.revenue)}`)),
            h("td", {}, statusPill(VERDICT[b.verdict]?.status ?? "off", VERDICT[b.verdict]?.label ?? b.verdict), h("div", { class: "muted" }, b.reason)))))
        : empty("Nog geen kosten of opbrengst geboekt in deze weken."),
      quiet.length ? h("p", { class: "muted" }, `Zonder kosten of opbrengst: ${quiet.map((b) => b.name).join(", ")}.`) : null,
      off.length ? h("p", { class: "muted" }, `Gestopt of geparkeerd, zonder kosten in deze weken: ${off.map((b) => `${b.name} (${b.reason})`).join("; ")}.`) : null),
    h("div", { class: "panel" },
      h("h2", { class: "flush" }, `Kosten per soort (${d.weeks.length} weken)`),
      shown.length
        ? table(["Bedrijf", ...GROUPS.map(([, l]) => l), "Totaal"],
          shown.map((b) => h("tr", {},
            h("td", {}, b.name),
            ...GROUPS.map(([k]) => h("td", { class: "num" }, eur(b.weeks.reduce((n, w) => n + w.costs[k], 0)))),
            h("td", { class: "num" }, h("strong", {}, eur(b.totals.costs))))))
        : empty("Nog geen kosten geboekt.")),
  ];
}

export async function renderEconomics() {
  const root = document.getElementById("economics-body");
  if (!root) return;
  try {
    fill(root, economicsView(await api("/api/economics/weekly?weeks=8")));
  } catch (err) {
    fill(root, empty(`Kosten vs. opbrengst laden mislukt: ${err.message}`));
  }
}
