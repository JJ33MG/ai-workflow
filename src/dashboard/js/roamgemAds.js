// The RoamGem ads test on the RoamGem page (22 Dec, Jarne: "€8 per dag", 21 days, €168): spend against the budget,
// results from RoamGem itself, cost per trip, the stop rules and "bijgewerkt om". adsModel is pure (tested); adsBlock
// draws it with h() only (server text as text nodes).
import { act, h, kpi, table } from "./core.js";
import { updatedAt } from "./freshness.js";

const eur = (x) => (x == null ? "–" : `€${Number(x).toFixed(2).replace(".", ",")}`);

const RULE_TEXT = [
  "Advertentie uit na €15 met een link-CTR onder 0,6%",
  "Advertentieset uit na €40 met 0 trips",
  "Hele test pauzeren als een trip op dag 10 meer dan €6 kost",
  "Melding als een dag meer dan 1,75× het dagbudget kost",
];

/** What the block shows, from the watcher's state (GET /api/roamgem/ads, or dashboard.routify.ads). */
export function adsModel(s, now = new Date()) {
  const budget = s?.totalBudgetEur ?? 168;
  const daily = s?.settings?.dailyEur ?? 8;
  const days = s?.settings?.days ?? 21;
  const fresh = updatedAt(s?.checkedAt || null, now, 10 * 60);
  if (!s || s.status === "waiting") {
    return { state: "waiting", headline: s?.note || "wacht op Jarne: Meta Pixel en advertentieaccount", budgetLine: `Budget: ${eur(daily)} per dag, ${days} dagen, samen ${eur(budget)} (harde rem: de campagnelimiet bij Meta, die de Brain zet)`, fresh: fresh.text, kpis: [], rules: RULE_TEXT.map((t) => ({ text: t, open: null })), ads: [], findings: [] };
  }
  if (s.status === "no_access" || s.status === "no_campaign") {
    return { state: s.status, headline: s.note || (s.status === "no_access" ? "Geen toegang tot de advertentiecijfers" : "Nog geen uitgaven in de testcampagne"), budgetLine: `Budget: ${eur(daily)} per dag, ${days} dagen, samen ${eur(budget)}`, fresh: fresh.text, kpis: [], rules: RULE_TEXT.map((t) => ({ text: t, open: null })), ads: [], findings: [] };
  }
  const pct = budget > 0 ? Math.min(100, Math.round((s.spendEur / budget) * 100)) : 0;
  const open = (rule) => (s.findings ?? []).some((f) => f.rule === rule);
  return {
    state: "ok",
    headline: `Dag ${s.day ?? "?"} van ${days}: ${eur(s.spendEur)} van ${eur(budget)} uitgegeven (${pct}%)`,
    budgetLine: `Vandaag ${eur(s.todayEur)} van ${eur(daily)} · harde rem: campagnelimiet ${eur(budget)} bij Meta`,
    pct,
    fresh: fresh.text,
    kpis: [
      ["Uitgegeven", eur(s.spendEur), `van ${eur(budget)}`],
      ["Trips (RoamGem)", String(s.results?.trips ?? 0), s.costPerTripEur != null ? `${eur(s.costPerTripEur)} per trip` : "nog geen trip"],
      ["Aanmeldingen", String(s.results?.signups ?? 0), `${s.results?.visits ?? 0} bezoeken`],
      ["Aankopen", String(s.results?.purchases ?? 0), eur((s.results?.revenueCents ?? 0) / 100)],
      ["Link-kliks", String(s.linkClicks ?? 0), `CTR ${s.ctrPct ?? "–"}% · CPC ${eur(s.cpcEur)}`],
      ["Vertoningen", String(s.impressions ?? 0), ""],
    ],
    rules: [
      { text: RULE_TEXT[0], open: open("ad_ctr") },
      { text: RULE_TEXT[1], open: open("adset_no_trips") },
      { text: RULE_TEXT[2], open: open("test_cost_per_trip") },
      { text: RULE_TEXT[3], open: open("day_overspend") },
    ],
    ads: (s.ads ?? []).map((a) => ({
      name: a.name,
      set: a.adsetName,
      spend: eur(a.spendEur),
      ctr: a.ctrPct == null ? "–" : `${a.ctrPct}%`,
      cpc: eur(a.cpcEur),
      trips: String(a.trips),
      perTrip: eur(a.costPerTripEur),
      status: a.status ?? "",
    })),
    findings: (s.findings ?? []).map((f) => f.action),
  };
}

/**
 * The manager's part (22 Dec, agents/roamgemAdsManager.ts): what the Brain did with the campaign and which button fits.
 * "Start de test" is the one action (Jarne approved the €168 on 22 Dec, so no approval card); "Pauzeer" stops it all.
 */
export function setupModel(setup) {
  const st = setup?.status ?? "idle";
  const ads = Object.keys(setup?.ads ?? {}).length;
  const text = {
    idle: "Klaar voor de start. Eén klik op Start de test: de Brain maakt de campagne roamgem-test-jan (€8 per dag, harde limiet €168), één advertentie per mixvideo (RoamGem 39-43) en zet ze aan.",
    building: "Bezig met opbouwen (Meta verwerkt de video's, een paar minuten).",
    active: `Loopt: ${ads} advertentie${ads === 1 ? "" : "s"}. De Brain zet een verliezende advertentie zelf uit en verhoogt nooit budget of limiet.`,
    paused: "Gepauzeerd. Start de test zet hem weer aan (wat een stopregel uitzette, blijft uit).",
    blocked: `Niet gestart: ${setup?.note ?? "onbekende fout"}`,
    dry_run: setup?.note ?? "DRY_RUN: niets naar Meta gestuurd",
  }[st] ?? st;
  return {
    status: st,
    text,
    canStart: st !== "active" && st !== "building",
    canPause: st === "active" || st === "building",
    paused: (setup?.paused ?? []).slice(0, 5).map((p) => `${(p.at ?? "").slice(0, 10)}: ${p.reason}`),
  };
}

export function adsBlock(s, now = new Date()) {
  const m = adsModel(s, now);
  const sm = setupModel(s?.setup);
  const buttons = [];
  if (sm.canStart) buttons.push(h("button", { class: "btn btn-sm btn-primary", onclick: (e) => act(e.currentTarget, "/api/roamgem/ads/start", null, "De reclametest starten: €8 per dag, maximaal €168 in totaal?") }, "Start de test"));
  if (sm.canPause) buttons.push(h("button", { class: "btn btn-sm", onclick: (e) => act(e.currentTarget, "/api/roamgem/ads/pause", null, "De hele reclametest pauzeren?") }, "Pauzeer"));
  return h(
    "div",
    { class: "panel" },
    h("h2", {}, "Reclametest Instagram + Facebook (€8 per dag, 21 dagen)"),
    h("p", { class: m.state === "ok" ? "" : "muted" }, h("strong", {}, m.headline)),
    h("p", { class: "muted flush" }, `${m.budgetLine} · ${m.fresh} (3× per dag)`),
    h("p", { class: sm.status === "blocked" ? "live-note" : "" }, sm.text),
    buttons.length ? h("div", { class: "actions" }, buttons) : null,
    sm.paused.length ? h("div", {}, h("strong", {}, "Zelf uitgezet: "), h("ul", {}, sm.paused.map((t) => h("li", {}, t)))) : null,
    m.state === "ok" ? h("div", { class: "meter", role: "meter", "aria-valuenow": m.pct, "aria-valuemin": 0, "aria-valuemax": 100, "aria-label": "Budget gebruikt" }, h("span", { style: `width:${m.pct}%` })) : null,
    m.kpis.length ? h("div", { class: "kpis" }, m.kpis.map(([l, v, sub]) => kpi(l, v, sub))) : null,
    m.findings.length ? h("div", { class: "live-note" }, h("strong", {}, "Nu doen: "), h("ul", {}, m.findings.map((f) => h("li", {}, f)))) : null,
    h("h3", {}, "Stopregels"),
    h("ul", {}, m.rules.map((r) => h("li", {}, `${r.open === true ? "⚠️ " : r.open === false ? "✓ " : ""}${r.text}`))),
    m.ads.length
      ? table(["Advertentie", "Set", "Uitgegeven", "Link-CTR", "CPC", "Trips", "Per trip", "Status"], m.ads.map((a) => h("tr", {}, [a.name, a.set, a.spend, a.ctr, a.cpc, a.trips, a.perTrip, a.status].map((t) => h("td", {}, t)))))
      : null,
  );
}
