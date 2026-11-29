import { moneyChart } from "./charts.js";
import { AGENT_LABEL, STAGE, act, notStarted, api, empty, eur, fill, h, kpi, money, openSection, stamp, state, statusPill, table, ago } from "./core.js";
import { openChat } from "./chat.js";
import { targetLabel } from "./overview.js";

/** Product states as shown on the dashboard. */
const PRODUCT_STATUS = {
  draft: "concept",
  uploaded: "geüpload",
  active: "live",
  failed: "mislukt",
  drawing: "wordt getekend",
  ready: "klaar om te uploaden",
  published: "gepubliceerd",
  ended: "beëindigd",
  rejected: "afgekeurd",
  removed: "verwijderd op Etsy",
};

let selected = null;
const details = new Map(); // business id → detail payload

export function openBusiness(id) {
  selected = id;
  openSection("businesses");
  renderBusinesses(state.data);
}

export function renderBusinesses(d) {
  if (!d) return;
  if (!selected || !d.businesses.some((b) => b.id === selected)) selected = d.businesses[0]?.id;
  fill(
    "business-picker",
    d.businesses.map((b) =>
      h(
        "button",
        { class: "picker-btn", "aria-pressed": String(b.id === selected), onclick: () => openBusiness(b.id) },
        h("span", { class: `picker-dot s-${STAGE[b.stage].status}`, "aria-hidden": "true" }),
        b.name,
      ),
    ),
  );
  const b = d.businesses.find((x) => x.id === selected);
  if (!b) return;
  renderDetail(d, b, details.get(b.id));
  if (!notStarted(b)) {
    api(`/api/businesses/${b.id}`)
      .then((detail) => {
        details.set(b.id, detail);
        if (selected === b.id) renderDetail(state.data, b, detail);
      })
      .catch(() => {});
  }
}

function renderDetail(d, b, detail) {
  const stage = STAGE[b.stage];
  const team = d.agents.filter((a) => a.businessId === b.id);
  const problems = d.problems.filter((p) => team.some((a) => a.id === p.agentId));

  const head = h(
    "div",
    { class: "panel biz-head" },
    h(
      "div",
      { class: "biz-head-top" },
      h("div", {}, h("div", { class: "biz-kind" }, `${b.kind} · Fase ${b.phase} · ${b.channels.join(", ")}`), h("h1", {}, b.name)),
      statusPill(stage.status, stage.label),
    ),
    h("p", {}, b.description),
    notStarted(b) &&
      h(
        "div",
        { class: "plan-box" },
        h("strong", {}, "Plan: "),
        b.plan,
        h(
          "div",
          { class: "muted" },
          b.stage === "parked"
            ? "Voorlopig geparkeerd; komt terug zodra de simpelere bedrijven verdienen."
            : `${targetLabel(b)}. Start in fase ${b.phase}, zodra de bedrijven ervoor verdienen.`,
        ),
      ),
  );
  if (notStarted(b)) {
    fill("business-detail", head);
    return;
  }

  const [lo, hi] = b.targetCents;
  const kpis = h(
    "div",
    { class: "kpis" },
    kpi("Omzet deze maand", eur(b.revenueMonth), `${eur(b.revenueToday)} vandaag · ${b.salesMonth} verkoop/verkopen`),
    kpi("Kosten deze maand", eur(b.costsMonth), detail ? costLine(detail.costsByCategory) : ""),
    kpi("Winst deze maand", eur(b.profitMonth), hi ? targetLabel(b) : "", hi ? { pct: (b.profitMonth / lo) * 100 } : null),
    kpi("Producten", String(b.products.total), Object.entries(b.products.byStatus).map(([k, v]) => `${v} ${PRODUCT_STATUS[k] ?? k}`).join(" · ") || "Nog geen"),
  );

  const teamPanel = h(
    "div",
    { class: "panel" },
    h("h2", {}, "Team"),
    team.map((a) =>
      h(
        "div",
        { class: "agent-row" },
        h("div", {}, h("strong", {}, a.name), h("div", { class: "biz" }, a.description)),
        h("div", { class: "agent-row-right" }, statusPill(a.severity, AGENT_LABEL[a.health]), h("button", { class: "btn btn-sm", onclick: () => openChat(a.id) }, "Chat")),
        a.health !== "ok" && h("div", { class: "reason" }, a.reason),
      ),
    ),
    problems.length > 0 &&
      h(
        "div",
        { class: "plan-box s-error-box" },
        `${problems.length} open probleem/problemen: `,
        problems.map((p) => p.type).join(", "),
        " ",
        h("button", { class: "link-btn", onclick: () => openSection("problems") }, "Bekijk problemen →"),
      ),
  );

  const chartPanel = h("div", { class: "panel" }, h("h2", {}, "Omzet en kosten, laatste 30 dagen"), detail ? moneyChart(detail.series) : empty("Laden…"));

  const productsPanel = h(
    "div",
    { class: "panel" },
    h("h2", {}, `Producten (${detail?.products.length ?? b.products.total})`),
    !detail
      ? empty("Laden…")
      : detail.products.length === 0
        ? empty("Nog geen producten. De agent maakt ze volgens schema, of vraag het in Chat.")
        : h(
            "div",
            { class: "products" },
            [...detail.products].sort((x, y) => Number(y.status === "uploaded") - Number(x.status === "uploaded")).map((p) =>
              h(
                "div",
                { class: "product" },
                h("div", { class: "product-img" }, p.image ? h("img", { src: p.image, alt: `Design: ${p.title}`, loading: "lazy" }) : h("span", { class: "muted" }, "Geen afbeelding")),
                h("div", { class: "product-body" }, h("div", { class: "product-title" }, p.title), p.detail && h("div", { class: "muted" }, p.detail)),
                h(
                  "div",
                  { class: "product-foot" },
                  h("span", { class: `chip chip-${p.status}` }, PRODUCT_STATUS[p.status] ?? p.status),
                  h("span", {}, money(p.priceCents, p.currency)),
                  h("span", { class: "muted" }, `${p.salesCount} verkocht`),
                ),
                b.id === "etsy-pod" &&
                  p.status === "uploaded" &&
                  h(
                    "div",
                    { class: "row-actions product-actions" },
                    h("button", { class: "btn btn-sm btn-primary", onclick: (e) => act(e.currentTarget, `/api/listings/${p.id}/publish`) }, "Publiceren"),
                    h("button", { class: "btn btn-sm", onclick: (e) => act(e.currentTarget, `/api/listings/${p.id}/reject`) }, "Afkeuren"),
                  ),
              ),
            ),
          ),
  );

  const salesPanel = h(
    "div",
    { class: "panel" },
    h("h2", {}, "Laatste verkopen"),
    !detail
      ? empty("Laden…")
      : detail.sales.length === 0
        ? empty("Nog geen verkopen.")
        : table(
            ["Wanneer", "Bestelling", "Aantal", "Bedrag"],
            detail.sales.map((s) =>
              h("tr", {}, h("td", { class: "nowrap", title: stamp(s.occurredAt) }, ago(s.occurredAt)), h("td", {}, `${s.source} #${s.externalId}`), h("td", { class: "num" }, s.items || "—"), h("td", { class: "num" }, money(s.amountCents, s.currency))),
            ),
          ),
  );

  fill("business-detail", head, kpis, routifyPanel(b, detail), copyTradePanel(b), marketingPanel(detail), h("div", { class: "grid-2" }, chartPanel, teamPanel), productsPanel, salesPanel);
}

/** Marketing play states and verdicts as shown on the dashboard. */
const PLAY_STATUS = {
  proposed: ["wordt uitgevoerd", ""],
  running: ["loopt", "uploaded"],
  todo: ["voor jou", "todo"],
  measured: ["gemeten", "active"],
  skipped: ["overgeslagen", ""],
  failed: ["mislukt", "failed"],
};
const VERDICT = { worked: "werkt", no_effect: "geen effect", worse: "slechter, teruggedraaid", unclear: "nog onduidelijk" };

function marketingPanel(detail) {
  const m = detail?.marketing;
  const s = m?.strategy;
  const todos = (m?.plays ?? []).filter((p) => p.status === "todo");
  const others = (m?.plays ?? []).filter((p) => p.status !== "todo");
  return h(
    "div",
    { class: "panel" },
    h(
      "div",
      { class: "panel-head-row" },
      h("h2", {}, "Marketing"),
      h("button", { class: "btn btn-sm", onclick: () => openChat("marketing") }, "Chat met de marketing-agent"),
    ),
    !detail
      ? empty("Laden…")
      : !s
        ? empty("Nog geen strategie. De marketing-agent maakt er elke maandag om 09:00 een, of vraag het in Chat.")
        : h(
            "div",
            { class: "strategy" },
            h("p", {}, s.summary),
            s.focus.length > 0 && h("div", {}, h("strong", {}, "Focus: "), s.focus.join(" · ")),
            s.channels.length > 0 &&
              h("div", { class: "muted" }, "Kanalen: ", s.channels.map((c) => `${c.name} (${c.when === "now" ? "nu" : "later"}: ${c.role})`).join(" · ")),
            h("div", { class: "muted" }, `Bijgewerkt ${ago(s.updatedAt)}`),
          ),
    (m?.campaigns ?? []).length > 0 &&
      h(
        "div",
        { class: "todos" },
        h("h3", {}, "Lopende campagnes"),
        m.campaigns.map((c) => h("div", { class: "plan-box" }, h("strong", {}, `${c.name} (t/m ${c.until})`), h("div", { class: "muted" }, c.direction))),
      ),
    todos.length > 0 &&
      h(
        "div",
        { class: "todos" },
        h("h3", {}, `Voor jou (${todos.length})`),
        todos.map((p) =>
          h(
            "div",
            { class: "plan-box todo" },
            h("strong", {}, p.title),
            h("div", { class: "muted" }, p.why),
            p.instructions && h("div", { class: "instructions" }, p.instructions),
            h(
              "div",
              { class: "row-actions" },
              h("button", { class: "btn btn-sm btn-primary", onclick: (e) => act(e.currentTarget, `/api/marketing/plays/${p.id}`, { action: "done" }) }, "Gedaan"),
              h("button", { class: "btn btn-sm", onclick: (e) => act(e.currentTarget, `/api/marketing/plays/${p.id}`, { action: "skip" }) }, "Overslaan"),
            ),
          ),
        ),
      ),
    others.length > 0 &&
      table(
        ["Actie", "Status", "Resultaat"],
        others.map((p) => {
          const [label, chip] = PLAY_STATUS[p.status] ?? [p.status, ""];
          const result = p.verdict ? `${VERDICT[p.verdict] ?? p.verdict}${p.liftPct != null ? ` (${p.liftPct > 0 ? "+" : ""}${p.liftPct}%)` : ""}` : "—";
          return h(
            "tr",
            {},
            h("td", {}, h("div", {}, p.title, p.copied ? h("span", { class: "muted" }, " · overgenomen van een ander bedrijf") : null), h("div", { class: "muted" }, p.note ?? p.why)),
            h("td", { class: "nowrap" }, h("span", { class: `chip ${chip ? `chip-${chip}` : ""}` }, label)),
            h("td", {}, result),
          );
        }),
      ),
  );
}

function costLine(byCategory) {
  const names = { claude_api: "Claude", etsy_fee: "Etsy-kosten", printful: "Printful", ads: "Advertenties" };
  const parts = Object.entries(byCategory)
    .sort((a, b) => b[1] - a[1])
    .map(([k, v]) => `${names[k] ?? k} ${eur(v)}`);
  return parts.join(" · ") || "Nog geen kosten";
}

/** Routify's own numbers (users, trips, Plus, affiliate clicks), read daily by the Routify agent. */
const signedEur = (x) => (x == null ? "–" : `${x >= 0 ? "+" : "−"}${eur(Math.abs(x) * 100)}`);
const pctTxt = (x) => (x == null ? "–" : `${x >= 0 ? "+" : ""}${(x * 100).toFixed(1).replace(".", ",")}%`);

/** Copy-trade paper test: each strategy, the latest paper trades, and "what if we had copied every trade". */
function copyTradePanel(b) {
  if (b.id !== "copy-trade") return null;
  const panel = h("div", { class: "panel" }, h("h2", {}, "Copy-trade op papier"), empty("Laden…"));
  api("/api/copytrade")
    .then((r) => {
      const w = r.whatIfAll;
      panel.replaceChildren(
        h("h2", {}, `Copy-trade op papier · dag ${r.day} van ${r.days}`),
        h("p", { class: "muted" }, `Gestart op ${r.startedOn}. ${r.feed.total} trades uit de FOMO-feed ontvangen (${r.feed.last24h} in 24 uur). Elke papieren trade is €10, met 3% kosten bij kopen en bij verkopen. Er gaat geen echt geld in.`),
        h("h3", {}, "Strategieën"),
        table(
          ["Strategie", "Trades", "Open", "Resultaat", "Rendement", "Winnend", "Beste", "Slechtste"],
          r.strategies.map((s) =>
            h("tr", {}, h("td", {}, s.label), h("td", {}, String(s.trades)), h("td", {}, String(s.open)), h("td", {}, signedEur(s.totalEur)), h("td", {}, pctTxt(s.pct)),
              h("td", {}, s.winRate == null ? "–" : `${Math.round(s.winRate * 100)}%`), h("td", {}, s.best ? `${s.best.token} ${signedEur(s.best.eur)}` : "–"),
              h("td", {}, s.worst ? `${s.worst.token} ${signedEur(s.worst.eur)}` : "–")),
          ),
        ),
        h("p", { class: "muted" }, `Ter vergelijking: SOL vasthouden sinds de start ${pctTxt(r.solPct)}.`),
        h("h3", {}, "Wat als we álle trades hadden gekopieerd?"),
        h("p", {}, `${w.trades} trades van €10 (samen €${w.stakedEur}): ${w.closed} verkocht, ${w.open} nog open. Resultaat: ${signedEur(w.totalEur)} ` +
          `(${signedEur(w.realizedEur)} gerealiseerd, ${signedEur(w.unrealizedEur)} op papier voor de open trades).` +
          (w.winRate == null ? "" : ` ${Math.round(w.winRate * 100)}% van de verkochte trades was winst.`) + (w.unpriced ? ` ${w.unpriced} open trades konden niet geprijsd worden.` : "")),
        w.best.length ? h("p", { class: "muted" }, `Beste: ${w.best.map((x) => `${x.token} van ${x.handle} ${signedEur(x.eur)}`).join(" · ")}. Slechtste: ${w.worst.map((x) => `${x.token} van ${x.handle} ${signedEur(x.eur)}`).join(" · ")}.`) : null,
        h("h3", {}, "Laatste papieren trades"),
        r.recent.length
          ? table(
              ["Wanneer", "Trader", "Coin", "Strategie", "Status", "Resultaat"],
              r.recent.map((p) =>
                h("tr", {}, h("td", {}, ago(p.openedAt)), h("td", {}, p.handle), h("td", {}, `${p.token} (${p.chain})`), h("td", {}, p.strategy),
                  h("td", {}, p.closedAt ? `verkocht (${p.exitReason})` : "open"), h("td", {}, signedEur(p.eur))),
              ),
            )
          : empty("Nog geen papieren trades: de gevolgde traders hebben nog niets gekocht."),
      );
    })
    .catch((e) => panel.replaceChildren(h("h2", {}, "Copy-trade op papier"), empty(`Kon de cijfers niet laden: ${e.message}`)));
  return panel;
}

function routifyPanel(b, detail) {
  if (b.id !== "roadgem") return null;
  const r = detail?.routify;
  if (!detail) return h("div", { class: "panel" }, h("h2", {}, "RoamGem-app"), empty("Laden…"));
  if (!r) return h("div", { class: "panel" }, h("h2", {}, "RoamGem-app"), empty("Nog geen cijfers. Zet ROUTIFY_URL en ROUTIFY_STATS_TOKEN in Railway; de agent leest ze elke ochtend om 08:10."));
  const partners = Object.entries(r.affiliateClicks.byPartner).map(([k, v]) => `${v} ${k}`).join(" · ") || "Nog geen";
  return h(
    "div",
    { class: "panel" },
    h("h2", {}, "RoamGem-app"),
    h(
      "div",
      { class: "kpis" },
      kpi("Gebruikers", String(r.users.total), `${r.users.last7d} nieuw deze week`),
      kpi("Trips", String(r.trips.total), `${r.trips.last7d} deze week`),
      kpi("Plus-leden", String(r.plus), "€9 per maand"),
      kpi("Affiliate-kliks", String(r.affiliateClicks.last7d), partners),
    ),
    h("div", { class: "muted" }, `Bijgewerkt ${ago(r.generatedAt)} · gems: ${r.community.approved} officieel, ${r.community.pending} wachten`),
  );
}
