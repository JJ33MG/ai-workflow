// Dichter bij de eerste euro (Jarne, 29 Dec): the shared scoreboard on top of Vandaag. One line per business: yes or no,
// where its chain from visitor to euro breaks and what happens now; the whole chain, the agents' answers and the topics
// YouTube and SEO share are folded under it. Data: GET /api/money-chain. Server text goes in through h() only.
import { api, h } from "./core.js";
import { freshLine } from "./freshness.js";
import { openBusiness } from "./businesses.js";
import { orderChains } from "./euroOrder.js";

let data = null, at = 0, loading = null;
const FRESH_MS = 5 * 60_000;
const nl = (v) => (v == null ? "niet gemeten" : v.toLocaleString("nl-BE"));

export function loadEuro(done, force = false) {
  if (loading || (!force && Date.now() - at < FRESH_MS)) return loading;
  loading = api("/api/money-chain").then((r) => { data = r; }).catch((err) => { data = data ? { ...data, error: err.message } : { error: err.message }; })
    .finally(() => { at = Date.now(); loading = null; done(); });
  return loading;
}

const steps = (c) => h("ol", { class: "euro-steps" }, c.steps.map((s) => h("li", { class: s.key === c.breakAt ? "is-break" : "" }, h("strong", {}, nl(s.value)), ` ${s.label}`)));

function row(c) {
  return h("li", { class: `euro-row${c.closer ? " is-closer" : ""}` },
    h("button", { type: "button", class: "today-signal", onclick: () => openBusiness(c.businessId) },
      h("span", { class: "today-signal-name" }, c.name, h("span", { class: `euro-tag ${c.closer ? "yes" : "no"}` }, c.noEuro ? "op papier" : c.closer ? "ja, dichterbij" : "nee")),
      h("span", { class: "today-signal-line" }, c.closer ? c.what : c.breakLine),
      c.fixLine ? h("span", { class: "euro-fix" }, `Nu: ${c.fixLine}`) : null));
}

function detail(c) {
  return h("div", { class: "euro-detail" }, h("h3", {}, c.name),
    h("p", { class: "muted flush" }, `Bezoek uit: ${c.source}. Landt op: ${c.landing}. Volgende stap: ${c.next}. De euro: ${c.euro}.`),
    steps(c), c.leakLine ? h("p", { class: "flush" }, c.leakLine) : null,
    c.feeds?.length ? h("p", { class: "muted flush" }, c.feeds.map((f) => `${f.label}: ${nl(f.value)}`).join(" · ")) : null);
}

export function euroBlock(d = data) {
  if (!d) return null;
  const list = orderChains(d.chains ?? []);
  return h("section", { class: "today-block today-euro", "aria-labelledby": "today-euro-h" },
    h("h2", { id: "today-euro-h" }, "Dichter bij de eerste euro?"),
    d.error ? h("p", { class: "muted" }, `Kon niet laden: ${d.error}`) : null,
    d.headline ? h("p", { class: "euro-headline" }, d.headline) : null,
    h("ul", { class: "today-signals euro-list" }, list.map(row)),
    list.length ? h("details", {}, h("summary", {}, "De hele weg van bezoeker naar euro, per bedrijf"), list.filter((c) => !c.noEuro).map(detail)) : null,
    d.agents?.length ? h("details", {}, h("summary", {}, `Wat elke agent antwoordt (${d.agents.filter((a) => a.closer).length} van ${d.agents.length}: ja)`),
      h("ul", { class: "euro-agents" }, d.agents.map((a) => h("li", {}, h("strong", {}, `${a.name}: ${a.closer ? "ja" : "nee"}`), `, ${a.what}`)))) : null,
    d.topics?.length ? h("details", {}, h("summary", {}, `Onderwerpen die YouTube en SEO aan elkaar doorgeven (${d.topics.length})`),
      h("ul", { class: "euro-agents" }, d.topics.map((t) => h("li", {}, h("strong", {}, `${t.topic}: ${t.want === "cost-page" ? "kostenpagina maken" : "Short maken"}`), `. ${t.why}`)))) : null,
    d.at ? h("p", { class: "muted today-note" }, `${freshLine(d.at, null, new Date(), 90).text}${d.comparedWith ? ` · vergeleken met ${d.comparedWith}` : ""}`) : null);
}
