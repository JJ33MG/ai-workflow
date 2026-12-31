import { current } from "./archive.js";
import { AGENT_LABEL, act, ago, eur, fill, h, openSection, statusPill, table, until } from "./core.js";
import { openChat } from "./chat.js";

export function renderAgents(d) {
  const here = current(d).agents, ids = new Set(here.map((a) => a.id));
  const old = d.agents.filter((a) => !ids.has(a.id));
  fill("agents", here.map(agentCard), old.length > 0 && h("details", { class: "biz-stopped" }, h("summary", {}, `Archief: agents van gestopte bedrijven (${old.length})`), old.map(agentCard)));
}

function agentCard(a) {
  return h(
    "article",
    { class: "panel agent-card", id: `agent-${a.id}` },
    h(
      "header",
      {},
      h("div", {}, h("h2", { class: "flush" }, a.name), h("div", { class: "business" }, `Werkt voor: ${a.business} · Fase ${a.phase}`)),
      h(
        "div",
        { class: "agent-head-actions" },
        statusPill(a.severity, AGENT_LABEL[a.health]),
        h("button", { class: "btn btn-primary btn-sm", onclick: () => openChat(a.id) }, "Chat"),
        h(
          "button",
          {
            class: "btn btn-sm",
            onclick: (e) =>
              act(e.currentTarget, `/api/agents/${a.id}/${a.enabled ? "pause" : "resume"}`, null, a.enabled ? `${a.name} pauzeren? De geplande taken worden dan overgeslagen.` : null),
          },
          a.enabled ? "Pauzeren" : "Hervatten",
        ),
      ),
    ),
    h("p", { class: "desc" }, a.description),
    h(
      "div",
      { class: `reason-box s-${a.severity}` },
      h("strong", {}, `${AGENT_LABEL[a.health]}: `),
      a.reason,
      a.error && h("code", { class: "error-text" }, a.error),
      a.guide &&
        h(
          "div",
          {},
          a.guide.id === "unknown" ? "" : `Waarschijnlijke oorzaak: ${a.guide.title}. `,
          h("button", { class: "link-btn", onclick: () => openSection("problems") }, "Bekijk de oplossing →"),
        ),
    ),
    h(
      "div",
      { class: "facts" },
      h("span", {}, "Laatst gedraaid ", h("b", {}, ago(a.lastRunAt))),
      h("span", {}, "Gelukt (24u) ", h("b", {}, a.stats.done24h)),
      h("span", {}, "Mislukt (24u) ", h("b", {}, a.stats.failed24h)),
      h("span", {}, "In wachtrij ", h("b", {}, a.stats.open)),
      h("span", {}, "Kosten deze maand ", h("b", {}, eur(a.stats.costMonth))),
    ),
    h("div", { class: "deps" }, h("span", { class: "muted" }, "Heeft nodig:"), a.dependsOn.map((dep) => statusPill(dep.status, dep.label))),
    table(
      ["Wat hij kan", "Wanneer", "Laatst gelukt", "Volgende keer", ""],
      a.tasks.map((t) =>
        h(
          "tr",
          {},
          h("td", {}, h("div", {}, t.description), h("code", { class: "muted" }, t.type)),
          h("td", { class: "nowrap" }, t.schedule),
          h("td", { class: `nowrap ${t.stale ? "stale" : ""}` }, ago(t.lastSuccessAt), t.stale ? " · te laat" : ""),
          h("td", { class: "nowrap" }, t.nextRunAt ? until(t.nextRunAt) : "—"),
          h("td", {}, h("button", { class: "btn btn-sm", onclick: (e) => act(e.currentTarget, `/api/agents/${a.id}/tasks`, { type: t.type }) }, "Nu starten")),
        ),
      ),
    ),
  );
}
