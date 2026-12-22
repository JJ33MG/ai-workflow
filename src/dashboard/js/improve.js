// The Verbeterlijst (Jarne, 17 Dec: "improve yourself, don't ask"): what the Brain found about itself, ranked by expected
// revenue, with who may fix it ("zelf" without Jarne, or "Jarne" with the rule that keeps it for him) and what Jarne said
// before. Counts for this week; the improver's own scoreboard sits under it (renderLearning("self-improve")).
import { $, ago, api, empty, fill, h } from "./core.js";
import { updatedAt } from "./freshness.js";

const IMPACT = { high: "hoog", medium: "middel", low: "laag" };
const STATUS = { open: "open", doing: "bezig", done: "opgelost", dropped: "geschrapt" };
const SOURCE = { seo: "SEO", proposal: "voorstel", experiment: "test", failure: "taak faalt", check: "controle", live: "dashboard", kpi: "KPI", idealab: "ideeënlab", crash: "Crash Explainer", posting: "plaatsen", trader: "papieren trader" };
let loaded = 0;

function itemPanel(i) {
  const prec = Array.isArray(i.precedent) ? i.precedent : [];
  return h("div", { class: "panel" },
    h("p", { class: "flush" },
      h("strong", {}, `${i.rank}. ${i.title}`), " ",
      h("span", { class: `status s-${i.autonomy === "zelf" ? "ok" : "warn"}` }, i.autonomy === "zelf" ? "zelf" : "Jarne"), " ",
      h("span", { class: "muted" }, `· omzet ${IMPACT[i.impact] ?? i.impact} · ${SOURCE[i.source] ?? i.source} · ${STATUS[i.status] ?? i.status}${i.businessId ? ` · ${i.businessId}` : ""} · sinds ${ago(i.firstSeen)}`)),
    h("p", { class: "flush" }, i.problem),
    h("p", { class: "flush muted" }, `Oplossing: ${i.fix}`),
    h("p", { class: "flush muted" }, `Waarom ${IMPACT[i.impact] ?? i.impact}: ${i.impactWhy}. Regel: ${i.rule}`),
    i.statusNote ? h("p", { class: "flush muted" }, `Stand: ${i.statusNote}`) : null,
    prec.length ? h("details", {}, h("summary", {}, `Wat zei Jarne al? (${prec.length})`),
      h("ul", {}, prec.map((p) => h("li", {}, `${p.date ?? "?"} · ${p.source}: ${p.quote}`)))) : null,
    i.link ? h("p", { class: "flush" }, h("a", { href: i.link, target: "_blank", rel: "noopener" }, "Openen")) : null);
}

export async function renderImprove(force = false) {
  if (!$("improve-body")) return;
  if (!force && Date.now() - loaded < 60_000) return;
  loaded = Date.now();
  try {
    const d = await api("/api/self-improve");
    const c = d.counts;
    const head = h("div", { class: "panel" },
      h("p", { class: "flush" }, h("strong", {}, `${c.open} open`), ` (${c.openZelf} zelf, ${c.openJarne} voor Jarne, ${c.doing} bezig) · ${c.doneThisWeek} opgelost deze week · ${c.newThisWeek} nieuw deze week`),
      h("p", { class: "flush muted" }, `Laatste controle: ${updatedAt(d.lastScan, new Date(), 9 * 60).text} (05:43, 12:43 en 20:43). ${d.howTo}`));
    const top = d.open.slice(0, 10);
    const closed = d.closed.length
      ? h("details", { class: "panel" }, h("summary", {}, `Onlangs gesloten (${d.closed.length})`),
        h("ul", {}, d.closed.map((i) => h("li", {}, `${STATUS[i.status] ?? i.status}: ${i.title} `, h("span", { class: "muted" }, `· ${i.statusNote ?? ""} · ${ago(i.doneAt ?? i.updatedAt)}`)))))
      : null;
    fill("improve-body", head, top.length ? top.map(itemPanel) : empty("Niets open: de Brain vond niets om te verbeteren."),
      d.open.length > 10 ? h("p", { class: "muted" }, `En nog ${d.open.length - 10} lager op de lijst.`) : null, closed);
  } catch (e) {
    fill("improve-body", empty(`Kon de Verbeterlijst niet laden: ${e.message}`));
  }
}
