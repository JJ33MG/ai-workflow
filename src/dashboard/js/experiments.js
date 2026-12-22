// Experimenten (Jarne, 22 Dec: "eigenlijk wil ik dat die agents constant zelf aan het experimenteren zijn"): per learning
// agent the test that runs now (lever, variant, number, baseline, end date, who carries it out), what finished this week
// with the numbers and whether its lesson was kept or dropped, and what waits for Jarne. Data: GET /api/experiments.
import { $, api, empty, fill, h } from "./core.js";
import { updatedAt } from "./freshness.js";

let loaded = 0;
const fmt = (n) => (n == null ? "?" : Math.round(n * 100) / 100);
const day = (d) => (d ? String(d).slice(0, 10) : "?");

function runningLine(e) {
  const who = e.execution === "auto" ? "de code voert hem zelf uit" : e.applied ? "werkblok voerde hem uit" : "handmatige hefboom nodig (Verbeterlijst)";
  return h("li", {},
    h("strong", {}, e.title), " ",
    h("span", { class: `status s-${e.execution === "auto" || e.applied ? "ok" : "warn"}` }, e.leverLabel ?? "vrije test"),
    h("span", { class: "muted" }, ` · ${e.metricLabel}: basislijn ${fmt(e.baseline)}, doel +${fmt(e.minLiftPct)}% · tot ${day(e.endsAt)} · ${who}${e.autonomous ? "" : " · goedgekeurd door Jarne"}`),
    e.variants?.length ? h("div", { class: "muted" }, `Variant: ${e.variants.join(" | ")}`) : null,
    e.hypothesis ? h("div", { class: "muted" }, `Hypothese: ${e.hypothesis}`) : null);
}

function finishedLine(e) {
  const lesson = e.lesson ? `les ${e.lesson.status === "kept" ? "behouden" : e.lesson.status === "dropped" ? "geschrapt" : "kandidaat"}: ${e.lesson.rule}` : "geen les";
  return h("li", {},
    h("span", { class: `status s-${e.status === "kept" ? "ok" : "warn"}` }, e.status === "kept" ? "behouden" : "niet behouden"), " ",
    h("strong", {}, e.title),
    h("span", { class: "muted" }, ` · ${e.metricLabel}: ${fmt(e.baseline)} → ${fmt(e.result)}${e.liftPct != null ? ` (${e.liftPct > 0 ? "+" : ""}${e.liftPct}%)` : ""} · ${e.verdict ?? ""} · ${lesson}`));
}

function agentPanel(a) {
  return h("div", { class: "panel" },
    h("h2", { class: "flush" }, a.agent.name),
    a.running.length ? h("ul", {}, a.running.map(runningLine)) : h("p", { class: "flush muted" }, "Geen test bezig: de volgende dagelijkse ronde ontwerpt en start er zelf een."),
    a.finished.length ? h("details", {}, h("summary", {}, `Klaar deze week (${a.finished.length})`), h("ul", {}, a.finished.map(finishedLine))) : null,
    a.waitingForJarne.length ? h("p", { class: "flush muted" }, `Wacht op jou: ${a.waitingForJarne.map((e) => e.title).join("; ")}`) : null);
}

export async function renderExperiments(force = false) {
  if (!$("experiments-body")) return;
  if (!force && Date.now() - loaded < 60_000) return;
  loaded = Date.now();
  try {
    const d = await api("/api/experiments");
    const c = d.counts;
    const head = h("div", { class: "panel" },
      h("p", { class: "flush" }, h("strong", {}, `${c.running} test(s) bezig bij ${c.withRunning} van ${c.agents} agents`),
        ` · ${c.manual} wachten op een werkblok · ${c.finished} klaar deze week (${c.kept} behouden)`),
      h("p", { class: "flush muted" }, `${updatedAt(d.at).text}. Elke agent houdt altijd één test lopend en start hem zelf; alleen geld boven de limiet, advertenties, een bedrijf of kanaal stoppen en echt handelen wachten op jou.`));
    const order = [...d.agents].sort((x, y) => (y.running.length + y.finished.length) - (x.running.length + x.finished.length));
    fill("experiments-body", head, order.length ? order.map(agentPanel) : empty("Nog geen lerende agents."));
  } catch (e) {
    fill("experiments-body", empty(`Kon de experimenten niet laden: ${e.message}`));
  }
}

/** One line for other pages (Agents, Vandaag): how many tests run, with a link to the page. */
export async function renderExperimentsLink(boxId) {
  if (!$(boxId)) return;
  try {
    const d = await api("/api/experiments");
    fill(boxId, h("p", { class: "flush" }, h("a", { href: "#experiments" }, "Experimenten"),
      ` · ${d.counts.running} bezig bij ${d.counts.withRunning} van ${d.counts.agents} agents · ${d.counts.finished} klaar deze week · ${updatedAt(d.at).text}`));
  } catch {
    fill(boxId);
  }
}
