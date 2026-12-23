import { moneyChart } from "./charts.js";
import { AGENT_LABEL, act, fold, inactive, liveStatus, notStarted, splitBusinesses, api, empty, eur, fill, h, kpi, money, openSection, stamp, state, statusPill, table, ago } from "./core.js";
import { openChat } from "./chat.js";
import { freshLine } from "./freshness.js";
import { roamgemTiles } from "./roamgemReal.js";
import { copyTradeBody } from "./copytrade.js";
import { noteLine, targetLabel } from "./overview.js";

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
  const { active, inactive: off } = splitBusinesses(d.businesses);
  if (!selected || !d.businesses.some((b) => b.id === selected)) selected = (active[0] ?? d.businesses[0])?.id;
  const button = (b) =>
    h(
      "button",
      { class: "picker-btn", "aria-pressed": String(b.id === selected), onclick: () => openBusiness(b.id) },
      h("span", { class: `picker-dot s-${liveStatus(b).status}`, "aria-hidden": "true" }),
      b.name,
    );
  // Jarne, 15 Dec: active businesses first; the stopped and parked ones folded away (open when one of them is chosen).
  fill(
    "business-picker",
    active.map(button),
    off.length > 0 &&
      h("details", { class: "picker-stopped", open: off.some((b) => b.id === selected) }, h("summary", {}, `Gestopt / geparkeerd (${off.length})`), h("div", { class: "picker" }, off.map(button))),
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
  const st = liveStatus(b);
  const team = d.agents.filter((a) => a.businessId === b.id);
  const problems = d.problems.filter((p) => team.some((a) => a.id === p.agentId));

  const head = h(
    "div",
    { class: "panel biz-head" },
    h(
      "div",
      { class: "biz-head-top" },
      h("div", {}, h("div", { class: "biz-kind" }, `${b.kind} · Fase ${b.phase} · ${b.channels.join(", ")}`), h("h1", {}, b.name)),
      statusPill(st.status, st.label),
    ),
    h("p", {}, b.description),
    // What it is now, from the data (lib/liveStatus.ts): the facts first, the hand-written plan only as dated context.
    !inactive(b) && h("div", { class: "live-box" }, h("strong", {}, `${st.label}: `), st.detail, b.live?.facts?.length ? h("ul", { class: "live-facts" }, b.live.facts.map((f) => h("li", {}, f))) : null),
    b.links?.length ? h("p", {}, ...b.links.flatMap((l, i) => [i ? " · " : "", h("a", { href: l.url, target: "_blank", rel: "noopener" }, `${l.label} ↗`)])) : null,
    inactive(b) &&
      h("div", { class: "plan-box" }, h("strong", {}, `${st.label}: `), b.statusLine || "door Jarne.", !notStarted(b) && h("div", { class: "muted" }, "De cijfers en producten hieronder blijven als geschiedenis.")),
    notStarted(b) &&
      !inactive(b) &&
      h(
        "div",
        { class: "plan-box" },
        noteLine(b, "flush"),
        h(
          "div",
          { class: "muted" },
          `${targetLabel(b)}. Start in fase ${b.phase}, zodra de bedrijven ervoor verdienen.`,
        ),
      ),
    !notStarted(b) && !inactive(b) && noteLine(b, "plan-box"),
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
                  !inactive(b) &&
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

  // Jarne, 16 Dec: the summary (status, figures) first; the long parts folded (the page was ~25,000 px on a phone).
  const productCount = detail?.products.length ?? b.products.total;
  const unhealthy = team.filter((a) => a.health !== "ok").length;
  fill(
    "business-detail",
    head,
    kpis,
    routifyPanel(b, detail),
    copyTradePanel(b),
    h(
      "div",
      { class: "fold-list" },
      fold(`biz-${b.id}-team`, "Team en omzet per dag", `${team.length} agent${team.length === 1 ? "" : "s"}${unhealthy ? ` · ${unhealthy} niet in orde` : " · alles in orde"}${problems.length ? ` · ${problems.length} probleem` : ""}`, h("div", { class: "grid-2" }, chartPanel, teamPanel)),
      detail?.marketing ? fold(`biz-${b.id}-marketing`, "Marketing", `${(detail.marketing.plays ?? []).filter((p) => p.status === "todo").length} voorstel(len) open`, marketingPanel(detail)) : null,
      productCount ? fold(`biz-${b.id}-products`, "Producten", `${productCount} product${productCount === 1 ? "" : "en"}`, productsPanel) : null,
      fold(`biz-${b.id}-sales`, "Laatste verkopen", detail ? `${detail.sales.length} getoond · ${b.salesMonth} deze maand` : "laden…", salesPanel),
    ),
  );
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
/** The copy-trade panel on the business page; the full view (with reports) is the Copy-trade tab. */
function copyTradePanel(b) {
  if (b.id !== "copy-trade") return null;
  const panel = h("div", { class: "panel" }, h("h2", {}, "Copy-trade op papier"), empty("Laden…"));
  api("/api/copytrade").then((r) => panel.replaceChildren(...copyTradeBody(r))).catch((e) => panel.replaceChildren(h("h2", {}, "Copy-trade op papier"), empty(`Kon de cijfers niet laden: ${e.message}`)));
  return panel;
}

function routifyPanel(b, detail) {
  if (b.id !== "roadgem") return null;
  const r = detail?.routify;
  if (!detail) return h("div", { class: "panel" }, h("h2", {}, "RoamGem-app"), empty("Laden…"));
  if (!r) return h("div", { class: "panel" }, h("h2", {}, "RoamGem-app"), empty("Nog geen cijfers. Zet ROUTIFY_URL en ROUTIFY_STATS_TOKEN in Railway; de agent leest ze elk uur om :10."));
  const partners = Object.entries(r.affiliateClicks.byPartner).map(([k, v]) => `${v} ${k}`).join(" · ") || "Nog geen";
  return h(
    "div",
    { class: "panel" },
    h("h2", {}, "RoamGem-app"),
    h(
      "div",
      { class: "kpis" },
      // 23 Dec (Jarne: "deze cijfers kloppen toch niet?"): real customers only; team, test and own traffic small beside.
      ...roamgemTiles(r).slice(0, 3).map((t) => kpi(t.label, t.value, t.sub)),
      kpi("Affiliate-kliks", String(r.affiliateClicks.last7d), partners),
    ),
    ...roamgemTiles(r).filter((t) => t.note).map((t) => h("div", { class: "muted" }, `${t.label}: ${t.note}.`)),
    h("div", { class: "muted" }, `${freshLine(r.generatedAt, detail.freshness?.["roamgem-stats"], new Date(), 15).text.replace(/^b/, "B")} (elke 10 minuten en als je kijkt) · gems: ${r.community.approved} officieel, ${r.community.pending} wachten`),
  );
}
