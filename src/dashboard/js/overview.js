import { taskRunsChart } from "./charts.js";
import { AGENT_LABEL, STATUS, inactive, liveStatus, notStarted, planNote, shortDay, splitBusinesses, act, ago, empty, eur, fill, h, kpi, money, openSection, statusPill } from "./core.js";
import { openChat } from "./chat.js";
import { openBusiness } from "./businesses.js";

export function renderCheck(c) {
  return h(
    "div",
    { class: "check" },
    h("div", {}, statusPill(c.status, c.label)),
    h("div", { class: "detail" }, c.detail),
    c.fix && c.status !== "ok" && h("div", { class: "fix" }, `→ ${c.fix}`),
  );
}

export function targetLabel(b) {
  const [lo, hi] = b.targetCents;
  return hi ? `Doel ${eur(lo, 0)}–${eur(hi, 0)} per maand` : "Nog geen omzetdoel";
}

/** The plan as context under the facts: dated, and left out once the facts are newer. */
export function noteLine(b, cls = "biz-note") {
  const n = planNote(b);
  if (!n) return null;
  return h("p", { class: cls }, h("span", { class: "muted" }, n.date ? `Plan (${shortDay(n.date)}): ` : "Plan: "), n.text);
}

export function businessCard(b) {
  const st = liveStatus(b);
  const [, hi] = b.targetCents;
  const pct = hi ? (b.revenueMonth / (b.targetCents[0] || hi)) * 100 : 0;
  return h(
    "button",
    { class: `biz-card stage-${b.stage}`, onclick: () => openBusiness(b.id) },
    h("div", { class: "biz-card-head" }, h("span", { class: "biz-kind" }, `${b.kind} · Fase ${b.phase}`), statusPill(st.status, st.label)),
    h("strong", { class: "biz-name" }, b.name),
    h("p", { class: "biz-live" }, st.detail || st.label),
    inactive(b) || st.closed
      ? null
      : notStarted(b)
      ? noteLine(b)
      : h(
          "div",
          { class: "biz-figures" },
          h("div", {}, h("span", { class: "label" }, "Omzet deze maand"), h("b", {}, eur(b.revenueMonth))),
          h("div", {}, h("span", { class: "label" }, "Winst"), h("b", {}, eur(b.profitMonth))),
          h("div", {}, h("span", { class: "label" }, "Producten"), h("b", {}, b.products.total)),
        ),
    hi > 0 &&
      !notStarted(b) &&
      !inactive(b) &&
      h("div", { class: "meter", "aria-label": "Voortgang naar doel" }, h("span", { style: `width:${Math.min(100, pct)}%` })),
    h(
      "div",
      { class: "biz-foot" },
      h("span", {}, targetLabel(b)),
      b.openProblems > 0 && h("span", { class: "problem-chip" }, `${b.openProblems} probleem${b.openProblems > 1 ? "en" : ""}`),
    ),
  );
}

export function renderOverview(d) {
  const banner = document.getElementById("banner");
  banner.className = `banner s-${d.overall.status}`;
  fill(
    banner,
    h("span", { class: `status s-${d.overall.status}` }, h("span", { class: "dot", "aria-hidden": "true" }, STATUS[d.overall.status].icon)),
    h(
      "div",
      {},
      h("h1", {}, d.overall.headline),
      d.overall.items.length
        ? h("ul", {}, d.overall.items.map((i) => h("li", {}, i)))
        : h("div", { class: "muted" }, d.overall.status === "ok" ? "Alle bedrijven, agents en koppelingen werken." : "Zie de waarschuwingen bij Systemen en Agents."),
    ),
    d.overall.status !== "ok" &&
      h("button", { class: "btn btn-sm banner-btn", onclick: () => openSection("problems") }, "Bekijk problemen"),
  );

  const m = d.money;
  const goalPct = (m.netMonth / m.goalMonth) * 100;
  const apiPct = (m.apiSpentToday / m.apiCapToday) * 100;
  const needsYou = d.problems.filter((p) => p.state === "needs-you").length;
  fill(
    "kpis",
    kpi("Omzet deze maand", eur(m.revenueMonth), `${eur(m.revenueToday)} vandaag`),
    kpi("Kosten deze maand", eur(m.costsMonth), `${eur(m.overheadMonth)} algemene kosten`),
    kpi("Netto richting €10.000", eur(m.netMonth), `${Math.max(0, goalPct).toFixed(1)}% van het maanddoel`, { pct: goalPct }),
    kpi("Claude-budget vandaag", `${Math.round(apiPct)}%`, `${eur(m.apiSpentToday)} van ${eur(m.apiCapToday)}`, {
      pct: apiPct,
      cls: apiPct >= 100 ? "error" : apiPct >= 80 ? "warn" : "",
    }),
    kpi("Open problemen", String(d.problems.length), needsYou ? `${needsYou} wachten op jou` : d.problems.length ? "Worden automatisch opnieuw geprobeerd" : "Geen"),
  );

  // Jarne, 15 Dec: what runs first; stopped and parked businesses folded away below, with why and since when.
  const { active, inactive: off } = splitBusinesses(d.businesses);
  // Blocks that only serve one business (data-business="…" in index.html) show only while it is active.
  for (const el of document.querySelectorAll("[data-business]")) {
    const b = d.businesses.find((x) => x.id === el.dataset.business);
    el.hidden = !b || inactive(b);
  }
  fill(
    "overview-businesses",
    active.map(businessCard),
    off.length > 0 &&
      h("details", { class: "biz-stopped" }, h("summary", {}, `Gestopt / geparkeerd (${off.length})`), h("div", { class: "biz-grid" }, off.map(businessCard))),
  );
  // Integrations that are no longer needed (their business stopped) go last.
  fill("checks", [...d.checks.filter((c) => !c.retired), ...d.checks.filter((c) => c.retired)].map(renderCheck));
  fill(
    "agent-summary",
    d.agents.map((a) =>
      h(
        "div",
        { class: "agent-row" },
        h(
          "div",
          {},
          h("button", { class: "link-btn", onclick: () => openSection("agents", `agent-${a.id}`) }, a.name),
          h("div", { class: "biz" }, a.business),
        ),
        h("div", { class: "agent-row-right" }, statusPill(a.severity, AGENT_LABEL[a.health]), h("button", { class: "btn btn-sm", onclick: () => openChat(a.id) }, "Chat")),
        a.health !== "ok" && h("div", { class: "reason" }, a.reason, a.error ? `: ${a.error}` : ""),
      ),
    ),
  );
  fill("chart", taskRunsChart(d.chart));
  const publish = d.approvals.filter((a) => a.kind === "etsy_publish");
  fill(
    "approvals",
    publish.length > 1 &&
      h(
        "div",
        { class: "approval" },
        h("strong", {}, `${publish.length} keer "listings publiceren" wachten`),
        h("div", { class: "details" }, "Keur ze in één keer goed. Listings die al live staan worden overgeslagen."),
        h(
          "div",
          { class: "actions" },
          h(
            "button",
            { class: "btn btn-primary btn-sm", onclick: (e) => act(e.currentTarget, "/api/approvals-all/etsy_publish", null, `Alle ${publish.length} publicatie-aanvragen goedkeuren?`) },
            "Alles publiceren",
          ),
        ),
      ),
    d.approvals.length === 0
      ? empty("Er wacht niets op een beslissing.", true)
      : d.approvals.map((a) => {
          const amount = a.amountCents != null ? ` · ${money(a.amountCents, a.currency)}` : "";
          return h(
            "div",
            { class: "approval" },
            h("strong", {}, a.title),
            h("div", { class: "details" }, a.details, amount, ` · gevraagd ${ago(a.createdAt)}`),
            h(
              "div",
              { class: "actions" },
              h("button", { class: "btn btn-primary btn-sm", onclick: (e) => act(e.currentTarget, `/api/approvals/${a.id}/approve`, null, `"${a.title}"${amount} goedkeuren?`) }, "Goedkeuren"),
              h("button", { class: "btn btn-sm btn-danger", onclick: (e) => act(e.currentTarget, `/api/approvals/${a.id}/reject`) }, "Afwijzen"),
            ),
          );
        }),
  );
}
